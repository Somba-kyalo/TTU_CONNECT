"""Views for X-style academic social feed, interactions, bookmarks, and follow graph."""

from django.db.models import Count, Exists, ExpressionWrapper, F, IntegerField, OuterRef, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, parsers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User, UserRole
from apps.accounts.permissions import IsVerifiedUser
from apps.administration.services import record_audit_log
from apps.social.models import Bookmark, Follow, Hashtag, Post, PostLike
from apps.social.serializers import (
    HashtagSerializer,
    PostCreateSerializer,
    PostSerializer,
    SuggestedUserSerializer,
)
from apps.social.services import (
    toggle_follow,
    toggle_post_bookmark,
    toggle_post_like,
    toggle_post_repost,
)


def annotate_post_queryset(qs, user: User):
    liked_subq = PostLike.objects.filter(user=user, post_id=OuterRef("pk"))
    bookmarked_subq = Bookmark.objects.filter(user=user, post_id=OuterRef("pk"))
    reposted_subq = Post.objects.filter(author=user, repost_of_id=OuterRef("pk"), is_deleted=False)
    return qs.select_related(
        "author__profile__department",
        "department",
        "repost_of__author__profile__department",
        "quoted_post__author__profile__department",
    ).prefetch_related(
        "attachments",
        "hashtags",
        "repost_of__attachments",
        "repost_of__hashtags",
        "quoted_post__attachments",
        "quoted_post__hashtags",
    ).annotate(
        is_liked=Exists(liked_subq),
        is_bookmarked=Exists(bookmarked_subq),
        is_reposted=Exists(reposted_subq),
    )


class PostFeedListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsVerifiedUser,)
    parser_classes = (parsers.JSONParser, parsers.MultiPartParser, parsers.FormParser)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return PostCreateSerializer
        return PostSerializer

    def get_queryset(self):
        user = self.request.user
        feed_mode = self.request.query_params.get("feed", "latest").lower()
        hashtag = self.request.query_params.get("hashtag", "").strip().lstrip("#").lower()
        author_username = self.request.query_params.get("author", "").strip().lower()
        query = self.request.query_params.get("q", "").strip()

        qs = Post.objects.filter(is_deleted=False, parent_post__isnull=True)

        if feed_mode == "following":
            followed_ids = Follow.objects.filter(follower=user).values_list("following_id", flat=True)
            qs = qs.filter(Q(author_id__in=followed_ids) | Q(author=user))
        elif feed_mode == "trending":
            qs = qs.annotate(
                engagement_score=ExpressionWrapper(
                    F("likes_count") * 2 + F("replies_count") * 3 + F("reposts_count") * 3,
                    output_field=IntegerField(),
                )
            ).order_by("-engagement_score", "-created_at")

        if hashtag:
            qs = qs.filter(hashtags__name=hashtag)
        if author_username:
            qs = qs.filter(author__username=author_username)
        if query:
            qs = qs.filter(
                Q(content__icontains=query)
                | Q(code_snippet__icontains=query)
                | Q(author__username__icontains=query)
                | Q(author__profile__full_name__icontains=query)
                | Q(hashtags__name__icontains=query.lstrip("#").lower())
            ).distinct()

        return annotate_post_queryset(qs, user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = serializer.save()
        hydrated = annotate_post_queryset(Post.objects.filter(id=post.id), request.user).get()
        return Response(
            PostSerializer(hydrated, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class PostDetailView(APIView):
    permission_classes = (IsVerifiedUser,)

    def get(self, request, pk):
        post = get_object_or_404(
            annotate_post_queryset(Post.objects.filter(is_deleted=False), request.user),
            id=pk,
        )
        return Response(PostSerializer(post, context={"request": request}).data)

    def delete(self, request, pk):
        post = get_object_or_404(Post, id=pk, is_deleted=False)
        is_mod = request.user.role in {UserRole.MODERATOR, UserRole.ADMIN}
        if post.author_id != request.user.id and not is_mod:
            return Response({"detail": "You do not have permission to delete this post."}, status=status.HTTP_403_FORBIDDEN)

        post.is_deleted = True
        post.save(update_fields=["is_deleted", "updated_at"])
        if post.parent_post_id:
            Post.objects.filter(id=post.parent_post_id, replies_count__gt=0).update(
                replies_count=F("replies_count") - 1
            )
        if post.repost_of_id:
            Post.objects.filter(id=post.repost_of_id, reposts_count__gt=0).update(
                reposts_count=F("reposts_count") - 1
            )

        record_audit_log(
            action="POST_DELETED",
            actor=request.user,
            target_type="Post",
            target_id=post.id,
            request=request,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class PostRepliesListView(generics.ListAPIView):
    permission_classes = (IsVerifiedUser,)
    serializer_class = PostSerializer

    def get_queryset(self):
        parent = get_object_or_404(Post, id=self.kwargs["pk"], is_deleted=False)
        qs = Post.objects.filter(parent_post=parent, is_deleted=False).order_by("created_at")
        return annotate_post_queryset(qs, self.request.user)


class PostLikeToggleView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, pk):
        post = get_object_or_404(Post, id=pk, is_deleted=False)
        liked, likes_count = toggle_post_like(request.user, post)
        return Response({"is_liked": liked, "likes_count": likes_count})


class PostRepostToggleView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, pk):
        post = get_object_or_404(Post, id=pk, is_deleted=False)
        reposted, reposts_count = toggle_post_repost(request.user, post)
        return Response({"is_reposted": reposted, "reposts_count": reposts_count})


class PostBookmarkToggleView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, pk):
        post = get_object_or_404(Post, id=pk, is_deleted=False)
        bookmarked, bookmarks_count = toggle_post_bookmark(request.user, post)
        return Response({"is_bookmarked": bookmarked, "bookmarks_count": bookmarks_count})


class BookmarkListView(generics.ListAPIView):
    permission_classes = (IsVerifiedUser,)
    serializer_class = PostSerializer

    def get_queryset(self):
        bookmarked_post_ids = Bookmark.objects.filter(user=self.request.user).values_list("post_id", flat=True)
        qs = Post.objects.filter(id__in=bookmarked_post_ids, is_deleted=False).order_by("-created_at")
        return annotate_post_queryset(qs, self.request.user)


class FollowToggleView(APIView):
    permission_classes = (IsVerifiedUser,)

    def post(self, request, username: str):
        target = get_object_or_404(
            User,
            username=username.strip().lower(),
            is_active=True,
            is_email_verified=True,
        )
        try:
            is_following, followers_count = toggle_follow(request.user, target)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"is_following": is_following, "followers_count": followers_count})


class TrendingTopicsView(generics.ListAPIView):
    permission_classes = (IsVerifiedUser,)
    serializer_class = HashtagSerializer
    pagination_class = None

    def get_queryset(self):
        return Hashtag.objects.filter(usage_count__gt=0).order_by("-usage_count", "name")[:10]


class SuggestedUsersView(generics.ListAPIView):
    permission_classes = (IsVerifiedUser,)
    serializer_class = SuggestedUserSerializer
    pagination_class = None

    def get_queryset(self):
        user = self.request.user
        followed_subq = Follow.objects.filter(follower=user, following_id=OuterRef("pk"))
        qs = (
            User.objects.filter(is_active=True, is_email_verified=True)
            .exclude(id=user.id)
            .select_related("profile__department", "profile__course")
            .annotate(
                is_following=Exists(followed_subq),
                followers_count=Count("follower_relations", distinct=True),
            )
            .order_by("is_following", "-profile__is_lecturer_verified", "-followers_count")
        )
        query = self.request.query_params.get("q", "").strip()
        if query:
            qs = qs.filter(
                Q(username__icontains=query) | Q(profile__full_name__icontains=query)
            )
        return qs[:12]
