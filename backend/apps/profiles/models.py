"""User academic and personal profile models."""

import uuid
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.academics.models import Course, Department


def avatar_upload_path(instance: "Profile", filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".png"
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".png"
    return f"avatars/{instance.user_id}/{uuid.uuid4().hex}{ext}"


class Profile(models.Model):
    """Stores mutable academic and display details separated from auth User."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    full_name = models.CharField(max_length=120)
    avatar = models.ImageField(upload_to=avatar_upload_path, null=True, blank=True)
    bio = models.TextField(max_length=500, blank=True)
    department = models.ForeignKey(
        Department,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="profiles",
    )
    course = models.ForeignKey(
        Course,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="profiles",
    )
    academic_year = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(6)],
    )
    semester = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(3)],
    )
    registration_number = models.CharField(max_length=50, blank=True)
    staff_number = models.CharField(max_length=50, blank=True)
    academic_title = models.CharField(max_length=80, blank=True)
    office_location = models.CharField(max_length=120, blank=True)
    is_lecturer_verified = models.BooleanField(default=False, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["full_name"]

    def __str__(self) -> str:
        return f"{self.full_name} (@{self.user.username})"

    def clean(self) -> None:
        if self.course_id and self.department_id:
            if self.course.department_id != self.department_id:
                raise ValidationError({"course": "Selected course does not belong to the selected department."})
        elif self.course_id and not self.department_id:
            self.department = self.course.department

    @property
    def is_onboarding_complete(self) -> bool:
        if self.user.intended_account_type == "LECTURER":
            return bool(self.full_name and self.department_id)
        return bool(self.full_name and self.department_id and self.course_id and self.academic_year and self.semester)
