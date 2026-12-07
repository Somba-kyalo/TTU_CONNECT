"""Basic notification infrastructure for TTU CONNECT."""

import uuid

from django.conf import settings
from django.db import models


class NotificationType(models.TextChoices):
    SYSTEM = "SYSTEM", "System"
    VERIFICATION = "VERIFICATION", "Verification"
    ROLE_CHANGE = "ROLE_CHANGE", "Role Change"
    SECURITY = "SECURITY", "Security"


class Notification(models.Model):
    """Persistent user notification (extended in Stages 2-4)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(
        max_length=20,
        choices=NotificationType.choices,
        default=NotificationType.SYSTEM,
    )
    title = models.CharField(max_length=160)
    message = models.TextField()
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read", "-created_at"]),
        ]

    def __str__(self) -> str:
        return f"[{self.notification_type}] {self.title} -> {self.recipient.username}"
