"""Tests for Stage 1 profiles, image validation, lecturer verification, and Admin RBAC."""

from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from apps.academics.models import Course, Department, School
from apps.accounts.models import AccountTrack, University, User, UserRole
from apps.administration.models import AuditLog, LecturerVerificationRequest, VerificationStatus
from apps.profiles.models import Profile


@pytest.fixture
def seeded_env(db):
    call_command("seed_ttu")
    ttu = University.objects.get(short_code="TTU")
    dept = Department.objects.get(code="DIC")
    course = Course.objects.get(code="BIT")

    student = User.objects.create_user(
        university=ttu,
        email="student1@students.ttu.ac.ke",
        username="student1",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    Profile.objects.create(user=student, full_name="Student One")

    lecturer_candidate = User.objects.create_user(
        university=ttu,
        email="lecturer1@ttu.ac.ke",
        username="lecturer1",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.LECTURER,
        is_email_verified=True,
    )
    Profile.objects.create(user=lecturer_candidate, full_name="Dr. Lecturer One")

    admin_user = User.objects.create_superuser(
        university=ttu,
        email="admin@ttu.ac.ke",
        username="ttu_admin",
        password="AdminPassword!123",
    )
    Profile.objects.create(user=admin_user, full_name="TTU Admin")

    return {
        "ttu": ttu,
        "dept": dept,
        "course": course,
        "student": student,
        "lecturer": lecturer_candidate,
        "admin": admin_user,
    }


def _make_png_upload(name="avatar.png"):
    buf = BytesIO()
    Image.new("RGB", (64, 64), color=(0, 171, 50)).save(buf, format="PNG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/png")


@pytest.mark.django_db
def test_profile_update_avatar_and_privacy(seeded_env):
    client = APIClient()
    client.force_authenticate(user=seeded_env["student"])

    res = client.patch(
        reverse("profile-me"),
        {
            "full_name": "Student One Updated",
            "department": str(seeded_env["dept"].id),
            "course": str(seeded_env["course"].id),
            "academic_year": 3,
            "semester": 2,
            "registration_number": "TTU/BIT/001/2024",
            "is_lecturer_verified": True,  # Attempt privilege escalation: must be ignored
            "avatar": _make_png_upload(),
        },
        format="multipart",
    )
    assert res.status_code == 200
    assert res.data["full_name"] == "Student One Updated"
    assert res.data["is_lecturer_verified"] is False
    assert res.data["avatar_url"] is not None

    # Invalid file disguised as PNG must be rejected
    bad_file = SimpleUploadedFile("fake.png", b"not-an-image", content_type="image/png")
    bad_res = client.patch(reverse("profile-me"), {"avatar": bad_file}, format="multipart")
    assert bad_res.status_code == 400

    # Public profile of another user must NOT expose email or registration_number
    client.force_authenticate(user=seeded_env["lecturer"])
    pub_res = client.get(reverse("profile-public", kwargs={"username": "student1"}))
    assert pub_res.status_code == 200
    assert "email" not in pub_res.data
    assert "registration_number" not in pub_res.data


@pytest.mark.django_db
def test_lecturer_verification_and_admin_rbac(seeded_env):
    student_client = APIClient()
    student_client.force_authenticate(user=seeded_env["student"])

    # Student cannot submit lecturer verification (@students.ttu.ac.ke rejected)
    bad_submit = student_client.post(
        reverse("lecturer-verification-me"),
        {
            "department": str(seeded_env["dept"].id),
            "staff_number": "TTU-STF-001",
        },
        format="json",
    )
    assert bad_submit.status_code == 400

    # Student cannot access admin stats or audit logs
    assert student_client.get(reverse("admin-stats")).status_code == 403
    assert student_client.get(reverse("admin-audit-logs")).status_code == 403

    # Lecturer candidate submits verification
    lect_client = APIClient()
    lect_client.force_authenticate(user=seeded_env["lecturer"])
    submit_res = lect_client.post(
        reverse("lecturer-verification-me"),
        {
            "department": str(seeded_env["dept"].id),
            "staff_number": "TTU-LEC-204",
            "academic_title": "Lecturer",
            "qualification_note": "MSc Computer Science",
        },
        format="json",
    )
    assert submit_res.status_code == 201
    req_id = submit_res.data["id"]

    # Admin approves verification
    admin_client = APIClient()
    admin_client.force_authenticate(user=seeded_env["admin"])
    review_res = admin_client.post(
        reverse("admin-lecturer-verification-review", kwargs={"pk": req_id}),
        {"decision": "APPROVE"},
        format="json",
    )
    assert review_res.status_code == 200
    assert review_res.data["status"] == VerificationStatus.APPROVED

    seeded_env["lecturer"].refresh_from_db()
    seeded_env["lecturer"].profile.refresh_from_db()
    assert seeded_env["lecturer"].role == UserRole.LECTURER
    assert seeded_env["lecturer"].profile.is_lecturer_verified is True

    # Audit log recorded
    assert AuditLog.objects.filter(action="LECTURER_VERIFICATION_APPROVED").exists()

    # Admin can create a new school
    school_res = admin_client.post(
        reverse("admin-schools-list"),
        {
            "university": str(seeded_env["ttu"].id),
            "name": "School of Education",
            "code": "SOE",
        },
        format="json",
    )
    assert school_res.status_code == 201
    assert School.objects.filter(code="SOE").exists()
