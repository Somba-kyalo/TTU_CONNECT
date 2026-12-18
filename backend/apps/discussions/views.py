"""Views for Academic Q&A Knowledge Base and audited moderation."""

from django.db import transaction
from django.db.models import Exists, F, OuterRef, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, parsers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import UserRole
from apps.accounts.permissions import IsVerifiedUser
from apps.accounts.throttles import ContentCreateThrottle
from apps.administration.services import create_notification, record_audit_log
from apps.discussions.models import Answer, AnswerComment, AnswerUpvote, Question
from apps.discussions.serializers import (
    AnswerCommentSerializer,
    AnswerCreateSerializer,
    AnswerSerializer,
    QuestionCreateSerializer,
    QuestionSerializer,
)
from apps.notifications.models import NotificationType


def hydrate_question_qs():
    return Question.objects.filter(is_deleted=False).select_related(
        "author__profile__department",
        "department",
        "course",
    ).prefetch_related("attachments", "hashtags")


def hydrate_answer_qs(user):
    upvoted_subq = AnswerUpvote.objects.filter(user=user, answer_id=OuterRef("pk"))
    return (
        Answer.objects.filter(is_deleted=False)
        .select_related("author__profile__department")
        .prefetch_related("comments__author__profile__department")
        .annotate(is_upvoted=Exists(upvoted_subq))
    )


class QuestionListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsVerifiedUser,)
    throttle_classes = (ContentCreateThrottle,)
    parser_classes = (parsers.JSONParser, parsers.MultiPartParser, parsers.FormParser)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return QuestionCreateSerializer
        return QuestionSerializer

    def get_queryset(self):
        qs = hydrate_question_qs()
        category = self.request.query_params.get("category", "").strip()
        department = self.request.query_params.get("department", "").strip()
        course = self.request.query_params.get("course", "").strip()
        status_filter = self.request.query_params.get("status", "").strip().lower()
        hashtag = self.request.query_params.get("hashtag", "").strip().lstrip("#").lower()
        query = self.request.query_params.get("q", "").strip()

        if category:
            qs = qs.filter(category=category)
        if department:
            qs = qs.filter(department_id=department)
        if course:
            qs = qs.filter(course_id=course)
        if status_filter == "resolved":
            qs = qs.filter(is_resolved=True)
        elif status_filter == "unsolved":
            qs = qs.filter(is_resolved=False)
        if hashtag:
            qs = qs.filter(hashtags__name=hashtag)
        if query:
            qs = qs.filter(
                Q(title__icontains=query)
                | Q(body__icontains=query)
                | Q(code_snippet__icontains=query)
                | Q(error_trace__icontains=query)
                | Q(hashtags__name__icontains=query.lstrip("#").lower())
            ).distinct()
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        question = serializer.save()
        hydrated = hydrate_question_qs().get(id=question.id)
        return Response(
            QuestionSerializer(hydrated, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class QuestionDetailView(APIView):
    permission_classes = (IsVerifiedUser,)

    def get(self, request, pk):
        Question.objects.filter(id=pk, is_deleted=False).update(views_count=F("views_count") + 1)
        question = get_object_or_404(hydrate_question_qs(), id=pk)
        return Response(QuestionSerializer(question, context={"request": request}).data)

    def delete(self, request, pk):
        question = get_object_or_404(Question, id=pk, is_deleted=False)
        is_mod = request.user.role in {UserRole.MODERATOR, UserRole.ADMIN}
        if question.author_id != request.user.id and not is_mod:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
        question.is_deleted = True
        question.save(update_fields=["is_deleted", "updated_at"])
        record_audit_log(
            action="QUESTION_DELETED",
            actor=request.user,
            target_type="Question",
            target_id=question.id,
            request=request,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class QuestionAnswersView(generics.ListCreateAPIView):
    permission_classes = (IsVerifiedUser,)
    throttle_classes = (ContentCreateThrottle,)

    def _get_question(self):
        return get_object_or_404(Question, id=self.kwargs["pk"], is_deleted=False)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AnswerCreateSerializer
        return AnswerSerializer

    def get_queryset(self):
        question = self._get_question()
        return hydrate_answer_qs(self.request.user).filter(question=question)

    def create(self, request, *args, **kwargs):
        question = self._get_question()
        serializer = AnswerCreateSerializer(
            data=request.data,
            context={"request": request, "question": question},
        )
        serializer.is_valid(raise_exception=True)
        answer = serializer.save()
        hydrated = hydrate_answer_qs(request.user).get(id=answer.id)
        return Response(
            AnswerSerializer(hydrated, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class AnswerUpvoteToggleView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, pk):
        with transaction.atomic():
            answer = get_object_or_404(Answer.objects.select_for_update(), id=pk, is_deleted=False)
            upvote, created = AnswerUpvote.objects.get_or_create(user=request.user, answer=answer)
            if created:
                Answer.objects.filter(id=answer.id).update(upvotes_count=F("upvotes_count") + 1)
                upvoted = True
            else:
                upvote.delete()
                Answer.objects.filter(id=answer.id, upvotes_count__gt=0).update(
                    upvotes_count=F("upvotes_count") - 1
                )
                upvoted = False
            answer.refresh_from_db(fields=["upvotes_count"])
        return Response({"is_upvoted": upvoted, "upvotes_count": answer.upvotes_count})


class AcceptAnswerView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, pk):
        answer_id = request.data.get("answer_id")
        if not answer_id:
            return Response({"answer_id": "answer_id is required."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            question = get_object_or_404(Question.objects.select_for_update(), id=pk, is_deleted=False)
            if question.author_id != request.user.id and request.user.role != UserRole.ADMIN:
                return Response(
                    {"detail": "Only the question author can accept an answer."},
                    status=status.HTTP_403_FORBIDDEN,
                )
            answer = get_object_or_404(
                Answer.objects.select_for_update(),
                id=answer_id,
                question=question,
                is_deleted=False,
            )
            Answer.objects.filter(question=question, is_accepted=True).update(is_accepted=False)
            answer.is_accepted = True
            answer.save(update_fields=["is_accepted", "updated_at"])

            question.accepted_answer = answer
            question.is_resolved = True
            question.save(update_fields=["accepted_answer", "is_resolved", "updated_at"])

            notif_actor = None if question.is_anonymous else request.user
            create_notification(
                recipient=answer.author,
                actor=notif_actor,
                notification_type=NotificationType.ANSWER_ACCEPTED,
                title="Your answer was marked as accepted",
                message=question.title[:120],
                target_type="Question",
                target_id=question.id,
            )

        return Response(
            {
                "question_id": str(question.id),
                "accepted_answer_id": str(answer.id),
                "is_resolved": True,
            }
        )


class AnswerCommentCreateView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, pk):
        answer = get_object_or_404(Answer, id=pk, is_deleted=False)
        serializer = AnswerCommentSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(answer=answer, author=request.user)
        return Response(
            AnswerCommentSerializer(comment, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class ModerationAnonymousQuestionAuthorView(APIView):
    """Restricted moderation endpoint for investigating abuse on anonymous posts."""

    permission_classes = (IsVerifiedUser,)

    def get(self, request, pk):
        if request.user.role not in {UserRole.MODERATOR, UserRole.ADMIN}:
            return Response(
                {"detail": "Moderator or Administrator privileges are required."},
                status=status.HTTP_403_FORBIDDEN,
            )
        question = get_object_or_404(Question.objects.select_related("author__profile"), id=pk)
        record_audit_log(
            action="ANONYMOUS_AUTHOR_INSPECTED",
            actor=request.user,
            target_type="Question",
            target_id=question.id,
            request=request,
        )
        return Response(
            {
                "question_id": str(question.id),
                "author_id": str(question.author_id),
                "author_email": question.author.email,
                "author_username": question.author.username,
            }
        )
