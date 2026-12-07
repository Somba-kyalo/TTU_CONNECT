"""Academic catalog models: Schools, Departments, and Courses."""

import uuid

from django.db import models

from apps.accounts.models import University


class School(models.Model):
    """University school or faculty (e.g., School of Engineering & Technology)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    university = models.ForeignKey(University, on_delete=models.PROTECT, related_name="schools")
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=20)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["university", "code"], name="uniq_school_university_code"),
        ]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class Department(models.Model):
    """Academic department within a School."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    school = models.ForeignKey(School, on_delete=models.PROTECT, related_name="departments")
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=20)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["school", "code"], name="uniq_department_school_code"),
        ]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class CourseLevel(models.TextChoices):
    CERTIFICATE = "CERTIFICATE", "Certificate"
    DIPLOMA = "DIPLOMA", "Diploma"
    BACHELORS = "BACHELORS", "Bachelor's Degree"
    MASTERS = "MASTERS", "Master's Degree"
    PHD = "PHD", "Doctorate (PhD)"


class Course(models.Model):
    """Degree or diploma programme offered by a Department."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    department = models.ForeignKey(Department, on_delete=models.PROTECT, related_name="courses")
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=30)
    level = models.CharField(max_length=20, choices=CourseLevel.choices, default=CourseLevel.BACHELORS)
    duration_years = models.PositiveSmallIntegerField(default=4)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(fields=["department", "code"], name="uniq_course_department_code"),
        ]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"
