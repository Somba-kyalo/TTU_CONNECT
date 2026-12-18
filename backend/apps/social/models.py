"""Models for the X-style academic social feed, interactions, hashtags, and follow graph."""

import uuid
from pathlib import Path

from django.conf import settings
from django.db import models
from django.db.models import F, Q

from apps.academics.models import Department


def post_attachment_upload_path(instance: "PostAttachment", filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".png"
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".png"
    return f"posts/{instance.post_id}/{uuid.uuid4().hex}{ext}"


def resource_upload_path(instance: "AcademicResource", filename: str) -> str:
    return f"resources/{instance.owner_id}/{uuid.uuid4().hex}/{filename}"


def project_attachment_upload_path(instance: "ProjectShowcase", filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".jpg"
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".jpg"
    return f"projects/{instance.owner_id}/{uuid.uuid4().hex}{ext}"


class Follow(models.Model):
    """Directed follow relationship between verified TTU CONNECT users."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    follower = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="following_relations",
    )
    following = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="follower_relations",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["follower", "following"], name="uniq_follow_pair"),
            models.CheckConstraint(condition=~Q(follower=F("following")), name="chk_no_self_follow"),
        ]
        indexes = [
            models.Index(fields=["follower", "-created_at"]),
            models.Index(fields=["following", "-created_at"]),
        ]

    def __str__(self) -> str:
        return f"{self.follower.username} -> {self.following.username}"


class Hashtag(models.Model):
    """Normalized academic hashtag (e.g., python, django, cybersecurity)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=64, unique=True, db_index=True)
    usage_count = models.PositiveIntegerField(default=0, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-usage_count", "name"]

    def __str__(self) -> str:
        return f"#{self.name}"


class PostType(models.TextChoices):
    TEXT = "TEXT", "Post"
    CODE = "CODE", "Code Snippet"
    QUESTION_SHARE = "QUESTION_SHARE", "Academic Question"
    ANNOUNCEMENT = "ANNOUNCEMENT", "Announcement"


class Post(models.Model):
    """Social timeline post supporting replies, pure reposts, quote reposts, code, and links."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="posts",
    )
    post_type = models.CharField(
        max_length=20,
        choices=PostType.choices,
        default=PostType.TEXT,
        db_index=True,
    )
    content = models.TextField(max_length=2000, blank=True)
    code_snippet = models.TextField(max_length=8000, blank=True)
    code_language = models.CharField(max_length=40, blank=True)
    link_url = models.URLField(blank=True)
    department = models.ForeignKey(
        Department,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="posts",
    )
    parent_post = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="replies",
    )
    repost_of = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="reposts",
    )
    quoted_post = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="quote_reposts",
    )
    hashtags = models.ManyToManyField(Hashtag, blank=True, related_name="posts")
    mentioned_users = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        blank=True,
        related_name="mentioned_in_posts",
    )
    likes_count = models.PositiveIntegerField(default=0)
    replies_count = models.PositiveIntegerField(default=0)
    reposts_count = models.PositiveIntegerField(default=0)
    bookmarks_count = models.PositiveIntegerField(default=0)
    is_deleted = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["author", "repost_of"],
                condition=Q(repost_of__isnull=False, is_deleted=False),
                name="uniq_active_repost_per_user",
            ),
        ]
        indexes = [
            models.Index(fields=["is_deleted", "-created_at"]),
            models.Index(fields=["parent_post", "created_at"]),
        ]

    def __str__(self) -> str:
        return f"Post({self.id}) by @{self.author.username}"


class PostAttachment(models.Model):
    """Image or error screenshot attached to a social post."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="attachments")
    image = models.ImageField(upload_to=post_attachment_upload_path)
    caption = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class PostLike(models.Model):
    """Unique like relationship per user and post."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="post_likes",
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="likes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "post"], name="uniq_post_like"),
        ]


class Bookmark(models.Model):
    """Private saved post bookmark."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookmarks",
    )
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="bookmarks")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "post"], name="uniq_post_bookmark"),
        ]


class PeerGroup(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=120)
    description = models.TextField(max_length=1000)
    course = models.ForeignKey(
        "academics.Course",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="peer_groups",
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="owned_peer_groups",
    )
    is_private = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class PeerGroupMembership(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group = models.ForeignKey(PeerGroup, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="peer_group_memberships",
    )
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["group", "user"], name="uniq_peer_group_member"),
        ]


class AcademicResource(models.Model):
    class ResourceType(models.TextChoices):
        NOTES = "NOTES", "Lecture Notes"
        PAST_PAPER = "PAST_PAPER", "Past Paper"
        ASSIGNMENT = "ASSIGNMENT", "Assignment"
        VIDEO = "VIDEO", "Video"
        LINK = "LINK", "Link"
        OTHER = "OTHER", "Other"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="academic_resources",
    )
    course = models.ForeignKey(
        "academics.Course",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="academic_resources",
    )
    title = models.CharField(max_length=180)
    description = models.TextField(max_length=2000, blank=True)
    resource_type = models.CharField(
        max_length=20,
        choices=ResourceType.choices,
        default=ResourceType.NOTES,
    )
    file = models.FileField(upload_to=resource_upload_path, blank=True)
    link_url = models.URLField(blank=True)
    downloads_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return self.title


class PrivateMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sent_messages",
    )
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="received_messages",
    )
    body = models.TextField(max_length=5000)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["sender", "recipient", "-created_at"]),
            models.Index(fields=["recipient", "is_read", "-created_at"]),
        ]


class ProjectShowcase(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="projects",
    )
    title = models.CharField(max_length=180)
    description = models.TextField(max_length=3000)
    technologies = models.CharField(max_length=300, blank=True)
    project_url = models.URLField(blank=True)
    repository_url = models.URLField(blank=True)
    image = models.ImageField(upload_to=project_attachment_upload_path, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
