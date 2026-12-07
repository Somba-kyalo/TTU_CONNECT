"""Lecturer verification workflow and immutable audit logging models."""

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q

from apps.academics.models import Department


class VerificationStatus(models.TextChoices):
    PENDING = "PENDING", "Pending Review"
    APPROVED = "APPROVED", "Approved"
    REJECTED = "REJECTED", "Rejected"


class LecturerVerificationRequest(models.Model):
    """Tracks requests by @ttu.ac.ke accounts to receive verified LECTURER privileges."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="lecturer_verification_requests",
    )
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name="lecturer_verification_requests",
    )
    staff_number = models.CharField(max_length=50)
    academic_title = models.CharField(max_length=80, blank=True)
    qualification_note = models.TextField(max_length=1000, blank=True)
    status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="reviewed_lecturer_requests",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(status="PENDING"),
                name="uniq_pending_lecturer_verification_per_user",
            )
        ]

    def __str__(self) -> str:
        return f"LecturerVerification({self.user.email}, {self.status})"


class AuditLog(models.Model):
    """Append-only security and administrative audit trail."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=80, db_index=True)
    target_type = models.CharField(max_length=80, blank=True)
    target_id = models.CharField(max_length=80, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        actor_label = self.actor.email if self.actor else "anonymous/system"
        return f"{self.action} by {actor_label} @ {self.created_at:%Y-%m-%d %H:%M}"
