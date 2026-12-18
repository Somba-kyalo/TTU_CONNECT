"""Serializers for social posts, attachments, hashtags, and user discovery."""

from django.conf import settings
from django.db import transaction
from django.db.models import F
from rest_framework import serializers

from apps.accounts.models import User, UserRole
from apps.accounts.validators import validate_uploaded_image
from apps.administration.services import create_notification
from apps.notifications.models import NotificationType
from apps.social.models import (
    AcademicResource,
    Hashtag,
    PeerGroup,
    PeerGroupMembership,
    Post,
    PostAttachment,
    PostType,
    PrivateMessage,
    ProjectShowcase,
)
from apps.social.services import sync_post_hashtags_and_mentions


class AuthorBriefSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="profile.full_name", read_only=True)
    avatar_url = serializers.SerializerMethodField()
    is_lecturer_verified = serializers.BooleanField(source="profile.is_lecturer_verified", read_only=True)
    department_name = serializers.CharField(source="profile.department.name", read_only=True, default=None)

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "full_name",
            "avatar_url",
            "role",
            "is_lecturer_verified",
            "department_name",
        )

    def get_avatar_url(self, obj: User) -> str | None:
        profile = getattr(obj, "profile", None)
        if not profile or not profile.avatar:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(profile.avatar.url) if request else profile.avatar.url


class PostAttachmentSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = PostAttachment
        fields = ("id", "image_url", "caption")

    def get_image_url(self, obj: PostAttachment) -> str | None:
        if not obj.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url


class EmbeddedPostSerializer(serializers.ModelSerializer):
    author = AuthorBriefSerializer(read_only=True)
    attachments = PostAttachmentSerializer(many=True, read_only=True)
    hashtags = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")

    class Meta:
        model = Post
        fields = (
            "id",
            "author",
            "post_type",
            "content",
            "code_snippet",
            "code_language",
            "link_url",
            "attachments",
            "hashtags",
            "likes_count",
            "replies_count",
            "reposts_count",
            "bookmarks_count",
            "created_at",
        )


class PostSerializer(serializers.ModelSerializer):
    author = AuthorBriefSerializer(read_only=True)
    attachments = PostAttachmentSerializer(many=True, read_only=True)
    hashtags = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    department_name = serializers.CharField(source="department.name", read_only=True, default=None)
    repost_of = EmbeddedPostSerializer(read_only=True)
    quoted_post = EmbeddedPostSerializer(read_only=True)
    is_liked = serializers.BooleanField(read_only=True, default=False)
    is_bookmarked = serializers.BooleanField(read_only=True, default=False)
    is_reposted = serializers.BooleanField(read_only=True, default=False)
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = (
            "id",
            "author",
            "post_type",
            "content",
            "code_snippet",
            "code_language",
            "link_url",
            "department",
            "department_name",
            "parent_post",
            "repost_of",
            "quoted_post",
            "hashtags",
            "attachments",
            "likes_count",
            "replies_count",
            "reposts_count",
            "bookmarks_count",
            "is_liked",
            "is_bookmarked",
            "is_reposted",
            "is_owner",
            "created_at",
        )

    def get_is_owner(self, obj: Post) -> bool:
        request = self.context.get("request")
        return bool(request and request.user.is_authenticated and obj.author_id == request.user.id)


class PostCreateSerializer(serializers.ModelSerializer):
    images = serializers.ListField(
        child=serializers.ImageField(),
        required=False,
        write_only=True,
        max_length=4,
    )

    class Meta:
        model = Post
        fields = (
            "post_type",
            "content",
            "code_snippet",
            "code_language",
            "link_url",
            "department",
            "parent_post",
            "quoted_post",
            "images",
        )

    def validate_images(self, files):
        max_bytes = max(settings.MAX_AVATAR_SIZE_BYTES, 4 * 1024 * 1024)
        for img in files:
            validate_uploaded_image(img, max_size_bytes=max_bytes, label="Post image")
        return files

    def validate(self, attrs):
        request = self.context["request"]
        user = request.user
        post_type = attrs.get("post_type", PostType.TEXT)

        if post_type == PostType.ANNOUNCEMENT:
            is_verified_lecturer = (
                user.role == UserRole.LECTURER
                and getattr(user, "profile", None) is not None
                and user.profile.is_lecturer_verified
            )
            if not (is_verified_lecturer or user.role == UserRole.ADMIN):
                raise serializers.ValidationError(
                    {"post_type": "Only verified lecturers or administrators can publish announcements."}
                )

        parent_post = attrs.get("parent_post")
        if parent_post and parent_post.is_deleted:
            raise serializers.ValidationError({"parent_post": "Cannot reply to a deleted post."})

        quoted_post = attrs.get("quoted_post")
        if quoted_post and quoted_post.is_deleted:
            raise serializers.ValidationError({"quoted_post": "Cannot quote a deleted post."})

        has_body = any(
            [
                (attrs.get("content") or "").strip(),
                (attrs.get("code_snippet") or "").strip(),
                bool(attrs.get("images")),
                bool(quoted_post),
                bool(attrs.get("link_url")),
            ]
        )
        if not has_body:
            raise serializers.ValidationError("Post cannot be empty.")

        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        user = request.user
        images = validated_data.pop("images", [])

        with transaction.atomic():
            post = Post.objects.create(author=user, **validated_data)
            for img in images:
                PostAttachment.objects.create(post=post, image=img)

            if post.parent_post_id:
                Post.objects.filter(id=post.parent_post_id).update(replies_count=F("replies_count") + 1)
                create_notification(
                    recipient=post.parent_post.author,
                    actor=user,
                    notification_type=NotificationType.REPLY,
                    title=f"@{user.username} replied to your post",
                    message=(post.content[:120] or "Replied to your post."),
                    target_type="Post",
                    target_id=post.parent_post_id,
                )

            if post.quoted_post_id:
                Post.objects.filter(id=post.quoted_post_id).update(reposts_count=F("reposts_count") + 1)
                create_notification(
                    recipient=post.quoted_post.author,
                    actor=user,
                    notification_type=NotificationType.REPOST,
                    title=f"@{user.username} quoted your post",
                    message=(post.content[:120] or "Added commentary to your post."),
                    target_type="Post",
                    target_id=post.id,
                )

            sync_post_hashtags_and_mentions(post, user)

        return post


class HashtagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hashtag
        fields = ("id", "name", "usage_count")


class SuggestedUserSerializer(AuthorBriefSerializer):
    bio = serializers.CharField(source="profile.bio", read_only=True)
    course_name = serializers.CharField(source="profile.course.name", read_only=True, default=None)
    is_following = serializers.BooleanField(read_only=True, default=False)
    followers_count = serializers.IntegerField(read_only=True, default=0)

    class Meta(AuthorBriefSerializer.Meta):
        fields = AuthorBriefSerializer.Meta.fields + (
            "bio",
            "course_name",
            "is_following",
            "followers_count",
        )


class PeerGroupSerializer(serializers.ModelSerializer):
    owner = AuthorBriefSerializer(read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True, default=None)
    members_count = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = PeerGroup
        fields = (
            "id", "name", "description", "course", "course_name", "owner",
            "is_private", "members_count", "is_member", "is_owner", "created_at",
        )
        read_only_fields = ("owner", "created_at")

    def get_members_count(self, obj):
        return obj.memberships.count()

    def get_is_member(self, obj):
        request = self.context.get("request")
        return bool(request and obj.memberships.filter(user=request.user).exists())

    def get_is_owner(self, obj):
        request = self.context.get("request")
        return bool(request and obj.owner_id == request.user.id)


class PeerGroupCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PeerGroup
        fields = ("name", "description", "course", "is_private")


class AcademicResourceSerializer(serializers.ModelSerializer):
    owner = AuthorBriefSerializer(read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True, default=None)
    file_url = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = AcademicResource
        fields = (
            "id", "owner", "course", "course_name", "title", "description",
            "resource_type", "file", "file_url", "link_url", "downloads_count",
            "is_owner", "created_at",
        )
        read_only_fields = ("owner", "downloads_count", "created_at")

    def get_file_url(self, obj):
        if not obj.file:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.file.url) if request else obj.file.url

    def get_is_owner(self, obj):
        request = self.context.get("request")
        return bool(request and obj.owner_id == request.user.id)

    def validate(self, attrs):
        if not attrs.get("file") and not (attrs.get("link_url") or "").strip():
            raise serializers.ValidationError("Provide a file or a resource link.")
        return attrs


class PrivateMessageSerializer(serializers.ModelSerializer):
    sender = AuthorBriefSerializer(read_only=True)
    recipient = AuthorBriefSerializer(read_only=True)

    class Meta:
        model = PrivateMessage
        fields = ("id", "sender", "recipient", "body", "is_read", "created_at")
        read_only_fields = ("sender", "recipient", "is_read", "created_at")


class ProjectShowcaseSerializer(serializers.ModelSerializer):
    owner = AuthorBriefSerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = ProjectShowcase
        fields = (
            "id", "owner", "title", "description", "technologies", "project_url",
            "repository_url", "image", "image_url", "is_owner", "created_at", "updated_at",
        )
        read_only_fields = ("owner", "created_at", "updated_at")

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.image.url) if request else obj.image.url

    def get_is_owner(self, obj):
        request = self.context.get("request")
        return bool(request and obj.owner_id == request.user.id)
