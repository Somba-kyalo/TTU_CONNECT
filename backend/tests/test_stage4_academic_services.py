import pytest
from django.core.management import call_command
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient

from apps.accounts.models import AccountTrack, University, User, UserRole
from apps.academics.models import Course
from apps.profiles.models import Profile


@pytest.fixture
def stage4_users(db):
    call_command("seed_ttu")
    university = University.objects.get(short_code="TTU")
    course = Course.objects.get(code="BIT")

    lecturer = User.objects.create_user(
        university=university,
        email="lecturer.stage4@ttu.ac.ke",
        username="lecturer_stage4",
        password="StrongPassword!123",
        role=UserRole.LECTURER,
        intended_account_type=AccountTrack.LECTURER,
        is_email_verified=True,
    )
    Profile.objects.create(
        user=lecturer,
        full_name="Dr Stage Four",
        department=course.department,
        course=course,
        is_lecturer_verified=True,
    )

    student = User.objects.create_user(
        university=university,
        email="student.stage4@students.ttu.ac.ke",
        username="student_stage4",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    Profile.objects.create(
        user=student,
        full_name="Stage Four Student",
        department=course.department,
        course=course,
    )
    return lecturer, student, course


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_stage4_announcements_office_hours_planner_and_assistant(stage4_users):
    lecturer, student, course = stage4_users
    lecturer_client = authenticated_client(lecturer)
    student_client = authenticated_client(student)

    announcement = lecturer_client.post(
        "/api/v1/academics/announcements/",
        {
            "department": str(course.department_id),
            "course": str(course.id),
            "title": "Mid-semester lab",
            "body": "Bring your project repository.",
            "priority": "IMPORTANT",
        },
        format="json",
    )
    assert announcement.status_code == 201

    office_hours = lecturer_client.post(
        "/api/v1/academics/office-hours/",
        {
            "department": str(course.department_id),
            "course": str(course.id),
            "weekday": 0,
            "start_time": "14:00:00",
            "end_time": "15:30:00",
            "location": "ICT Lab 3",
            "notes": "Project consultation",
        },
        format="json",
    )
    assert office_hours.status_code == 201

    starts_at = timezone.now() + timedelta(days=1)
    event = student_client.post(
        "/api/v1/academics/calendar/",
        {
            "title": "Django revision",
            "event_type": "STUDY",
            "course": str(course.id),
            "starts_at": starts_at.isoformat(),
            "ends_at": (starts_at + timedelta(hours=2)).isoformat(),
            "location": "Library",
            "notes": "Revise models and migrations",
        },
        format="json",
    )
    assert event.status_code == 201

    assistant = student_client.post(
        "/api/v1/academics/assistant/",
        {"prompt": "My Python code has a NameError traceback. Help me debug it."},
        format="json",
    )
    assert assistant.status_code == 200
    assert assistant.data["response_type"] == "DEBUG"
    assert "Debugging plan" in assistant.data["response"]
