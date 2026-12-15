"""Serializers for Q&A knowledge base with strict anonymous identity protection."""

from django.conf import settings
from django.db import transaction
from django.db.models import F
from rest_framework import serializers

from apps.accounts.validators import validate_uploaded_image
from apps.administration.services import create_notification
from apps.discussions.models import (
    Answer,
    AnswerComment,
    Question,
    QuestionAttachment,
)
from apps.notifications.models import NotificationType
from apps.social.serializers import AuthorBriefSerializer
from apps.social.services import sync_hashtags


def serialize_safe_author(obj, request) -> dict:
    if getattr(obj, "is_anonymous", False):
        return {
            "id": None,
            "username": None,
            "full_name": "Anonymous Scholar",
            "avatar_url": None,
            "role": None,
            "is_lecturer_verified": False,
            "department_name": None,
            "is_anonymous": True,
        }
    data = AuthorBriefSerializer(obj.author, context={"request": request}).data
    data["is_anonymous"] = False
    return data


class QuestionAttachmentSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = QuestionAttachment
        fields = ("id", "image_url")

    def get_image_url(self, obj: QuestionAttachment) -> str | None:
        if not obj.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url


class AnswerCommentSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = AnswerComment
        fields = ("id", "answer", "author", "body", "is_anonymous", "is_owner", "created_at")
        read_only_fields = ("id", "answer", "author", "is_owner", "created_at")

    def get_author(self, obj: AnswerComment) -> dict:
        return serialize_safe_author(obj, self.context.get("request"))

    def get_is_owner(self, obj: AnswerComment) -> bool:
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.author_id == request.user.id)


class AnswerSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    comments = AnswerCommentSerializer(many=True, read_only=True)
    is_upvoted = serializers.BooleanField(read_only=True, default=False)
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Answer
        fields = (
            "id",
            "question",
            "author",
            "body",
            "code_snippet",
            "code_language",
            "is_anonymous",
            "upvotes_count",
            "is_upvoted",
            "is_accepted",
            "is_owner",
            "comments",
            "created_at",
        )
        read_only_fields = ("id", "question", "author", "upvotes_count", "is_accepted", "created_at")

    def get_author(self, obj: Answer) -> dict:
        return serialize_safe_author(obj, self.context.get("request"))

    def get_is_owner(self, obj: Answer) -> bool:
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.author_id == request.user.id)


class AnswerCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Answer
        fields = ("body", "code_snippet", "code_language", "is_anonymous")

    def create(self, validated_data):
        request = self.context["request"]
        question: Question = self.context["question"]
        user = request.user

        with transaction.atomic():
            answer = Answer.objects.create(question=question, author=user, **validated_data)
            Question.objects.filter(id=question.id).update(answers_count=F("answers_count") + 1)

            notif_actor = None if answer.is_anonymous else user
            actor_label = "An anonymous scholar" if answer.is_anonymous else f"@{user.username}"
            create_notification(
                recipient=question.author,
                actor=notif_actor,
                notification_type=NotificationType.ANSWER,
                title=f"{actor_label} answered your question",
                message=question.title[:120],
                target_type="Question",
                target_id=question.id,
            )

        return answer


class QuestionSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    attachments = QuestionAttachmentSerializer(many=True, read_only=True)
    hashtags = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    department_name = serializers.CharField(source="department.name", read_only=True, default=None)
    course_name = serializers.CharField(source="course.name", read_only=True, default=None)
    course_code = serializers.CharField(source="course.code", read_only=True, default=None)
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = (
            "id",
            "author",
            "title",
            "body",
            "code_snippet",
            "code_language",
            "error_trace",
            "category",
            "department",
            "department_name",
            "course",
            "course_name",
            "course_code",
            "hashtags",
            "attachments",
            "is_anonymous",
            "accepted_answer",
            "is_resolved",
            "answers_count",
            "views_count",
            "is_owner",
            "created_at",
            "updated_at",
        )

    def get_author(self, obj: Question) -> dict:
        return serialize_safe_author(obj, self.context.get("request"))

    def get_is_owner(self, obj: Question) -> bool:
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.author_id == request.user.id)


class QuestionCreateSerializer(serializers.ModelSerializer):
    images = serializers.ListField(
        child=serializers.ImageField(),
        required=False,
        write_only=True,
        max_length=4,
    )

    class Meta:
        model = Question
        fields = (
            "title",
            "body",
            "code_snippet",
            "code_language",
            "error_trace",
            "category",
            "department",
            "course",
            "is_anonymous",
            "images",
        )

    def validate_images(self, files):
        max_bytes = max(settings.MAX_AVATAR_SIZE_BYTES, 4 * 1024 * 1024)
        for img in files:
            validate_uploaded_image(img, max_size_bytes=max_bytes, label="Error screenshot")
        return files

    def validate(self, attrs):
        department = attrs.get("department")
        course = attrs.get("course")
        if course and department and course.department_id != department.id:
            raise serializers.ValidationError({"course": "Selected course does not belong to this department."})
        if course and not department:
            attrs["department"] = course.department
        return attrs

    def create(self, validated_data):
        user = self.context["request"].user
        images = validated_data.pop("images", [])

        with transaction.atomic():
            question = Question.objects.create(author=user, **validated_data)
            for img in images:
                QuestionAttachment.objects.create(question=question, image=img)
            sync_hashtags(question, f"{question.title}\n{question.body}\n{question.error_trace}")

        return question
