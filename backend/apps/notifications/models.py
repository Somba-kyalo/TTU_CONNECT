"""Notification infrastructure for TTU CONNECT (Stage 1 + Stage 2 social/Q&A events)."""

import uuid

from django.conf import settings
from django.db import models


class NotificationType(models.TextChoices):
    SYSTEM = "SYSTEM", "System"
    VERIFICATION = "VERIFICATION", "Verification"
    ROLE_CHANGE = "ROLE_CHANGE", "Role Change"
    SECURITY = "SECURITY", "Security"
    LIKE = "LIKE", "Post Like"
    REPLY = "REPLY", "Post Reply"
    REPOST = "REPOST", "Repost"
    MENTION = "MENTION", "Mention"
    FOLLOW = "FOLLOW", "New Follower"
    ANSWER = "ANSWER", "Question Answer"
    ANSWER_ACCEPTED = "ANSWER_ACCEPTED", "Accepted Answer"


class Notification(models.Model):
    """Persistent user notification with optional actor and target routing."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="triggered_notifications",
    )
    notification_type = models.CharField(
        max_length=24,
        choices=NotificationType.choices,
        default=NotificationType.SYSTEM,
    )
    title = models.CharField(max_length=160)
    message = models.TextField()
    target_type = models.CharField(max_length=40, blank=True)
    target_id = models.CharField(max_length=64, blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read", "-created_at"]),
        ]

    def __str__(self) -> str:
        return f"[{self.notification_type}] {self.title} -> {self.recipient.username}"
