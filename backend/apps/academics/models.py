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


class Announcement(models.Model):
    class Priority(models.TextChoices):
        NORMAL = "NORMAL", "Normal"
        IMPORTANT = "IMPORTANT", "Important"
        URGENT = "URGENT", "Urgent"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lecturer = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="academic_announcements",
    )
    department = models.ForeignKey(
        Department,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="announcements",
    )
    course = models.ForeignKey(
        Course,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="announcements",
    )
    title = models.CharField(max_length=180)
    body = models.TextField(max_length=5000)
    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.NORMAL,
        db_index=True,
    )
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return self.title


class OfficeHour(models.Model):
    class Weekday(models.IntegerChoices):
        MONDAY = 0, "Monday"
        TUESDAY = 1, "Tuesday"
        WEDNESDAY = 2, "Wednesday"
        THURSDAY = 3, "Thursday"
        FRIDAY = 4, "Friday"
        SATURDAY = 5, "Saturday"
        SUNDAY = 6, "Sunday"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lecturer = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="office_hours",
    )
    department = models.ForeignKey(
        Department,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="office_hours",
    )
    course = models.ForeignKey(
        Course,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="office_hours",
    )
    weekday = models.PositiveSmallIntegerField(choices=Weekday.choices)
    start_time = models.TimeField()
    end_time = models.TimeField()
    location = models.CharField(max_length=180)
    notes = models.TextField(max_length=1000, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["weekday", "start_time"]

    def clean(self):
        if self.end_time <= self.start_time:
            raise models.ValidationError({"end_time": "End time must be after start time."})


class AcademicCalendarEvent(models.Model):
    class EventType(models.TextChoices):
        CLASS = "CLASS", "Class"
        LAB = "LAB", "Lab"
        ASSIGNMENT = "ASSIGNMENT", "Assignment"
        EXAM = "EXAM", "Exam"
        STUDY = "STUDY", "Study Session"
        MEETING = "MEETING", "Meeting"
        OTHER = "OTHER", "Other"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="academic_calendar_events",
    )
    title = models.CharField(max_length=180)
    event_type = models.CharField(
        max_length=20,
        choices=EventType.choices,
        default=EventType.STUDY,
    )
    course = models.ForeignKey(
        Course,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="calendar_events",
    )
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    location = models.CharField(max_length=180, blank=True)
    notes = models.TextField(max_length=2000, blank=True)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at"]

    def clean(self):
        if self.ends_at <= self.starts_at:
            raise models.ValidationError({"ends_at": "End date/time must be after start date/time."})


class StudyAssistantLog(models.Model):
    class ResponseType(models.TextChoices):
        STUDY = "STUDY", "Study Guidance"
        DEBUG = "DEBUG", "Debugging Guidance"
        GENERAL = "GENERAL", "General"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="study_assistant_logs",
    )
    prompt = models.TextField(max_length=5000)
    response = models.TextField(max_length=10000)
    response_type = models.CharField(
        max_length=20,
        choices=ResponseType.choices,
        default=ResponseType.GENERAL,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
