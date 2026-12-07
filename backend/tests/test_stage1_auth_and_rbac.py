"""Tests for Stage 1 registration, verification, auth cookies, password reset, and RBAC."""

import re

import pytest
from django.core import mail
from django.core.management import call_command
from django.urls import reverse
from rest_framework.test import APIClient

from apps.accounts.models import EmailVerificationToken, University, User, UserRole


@pytest.fixture
def ttu_university(db):
    call_command("seed_ttu")
    return University.objects.get(short_code="TTU")


@pytest.fixture
def api_client():
    return APIClient()


def _extract_token_from_email(body: str) -> str:
    match = re.search(r"token=([A-Za-z0-9_\-]+)", body)
    assert match is not None, f"Could not find token in email body: {body}"
    return match.group(1)


@pytest.mark.django_db
def test_student_registration_requires_student_domain(api_client, ttu_university):
    res = api_client.post(
        reverse("auth-register"),
        {
            "university_code": "TTU",
            "account_type": "STUDENT",
            "email": "student@gmail.com",
            "username": "sammy",
            "full_name": "Samuel Student",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
        },
        format="json",
    )
    assert res.status_code == 400
    assert "email" in res.data


@pytest.mark.django_db
def test_student_cannot_self_assign_admin_or_lecturer_role(api_client, ttu_university):
    res = api_client.post(
        reverse("auth-register"),
        {
            "university_code": "TTU",
            "account_type": "STUDENT",
            "email": "john.doe@students.ttu.ac.ke",
            "username": "johndoe",
            "full_name": "John Doe",
            "role": "ADMIN",
            "is_staff": True,
            "is_superuser": True,
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
        },
        format="json",
    )
    assert res.status_code == 201
    user = User.objects.get(email="john.doe@students.ttu.ac.ke")
    assert user.role == UserRole.STUDENT
    assert not user.is_staff
    assert not user.is_superuser
    assert not user.is_email_verified


@pytest.mark.django_db
def test_lecturer_candidate_starts_as_student_role_until_admin_approves(api_client, ttu_university):
    res = api_client.post(
        reverse("auth-register"),
        {
            "university_code": "TTU",
            "account_type": "LECTURER",
            "email": "dr.mwangi@ttu.ac.ke",
            "username": "drmwangi",
            "full_name": "Dr. Mwangi",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
        },
        format="json",
    )
    assert res.status_code == 201
    user = User.objects.get(email="dr.mwangi@ttu.ac.ke")
    assert user.intended_account_type == "LECTURER"
    assert user.role == UserRole.STUDENT
    assert not user.profile.is_lecturer_verified


@pytest.mark.django_db
def test_email_verification_and_login_refresh_logout_flow(api_client, ttu_university):
    mail.outbox.clear()
    res = api_client.post(
        reverse("auth-register"),
        {
            "account_type": "STUDENT",
            "email": "alice@students.ttu.ac.ke",
            "username": "alice_ttu",
            "full_name": "Alice Wanjiku",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
        },
        format="json",
    )
    assert res.status_code == 201
    assert len(mail.outbox) == 1
    token = _extract_token_from_email(mail.outbox[0].body)

    # Unverified user cannot log in
    blocked_login = api_client.post(
        reverse("auth-login"),
        {"email": "alice@students.ttu.ac.ke", "password": "StrongPassword!123"},
        format="json",
    )
    assert blocked_login.status_code == 401

    # Verify email
    verify_res = api_client.post(reverse("auth-verify-email"), {"token": token}, format="json")
    assert verify_res.status_code == 200

    # Token cannot be reused
    reuse_res = api_client.post(reverse("auth-verify-email"), {"token": token}, format="json")
    assert reuse_res.status_code == 400

    # Verified login succeeds and sets HttpOnly refresh cookie
    login_res = api_client.post(
        reverse("auth-login"),
        {"email": "alice@students.ttu.ac.ke", "password": "StrongPassword!123"},
        format="json",
    )
    assert login_res.status_code == 200
    assert "access" in login_res.data
    assert "ttu_refresh_token" in login_res.cookies
    assert login_res.cookies["ttu_refresh_token"]["httponly"]

    # Access /me/
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")
    me_res = api_client.get(reverse("auth-me"))
    assert me_res.status_code == 200
    assert me_res.data["email"] == "alice@students.ttu.ac.ke"

    # Refresh token rotation works via cookie
    refresh_res = api_client.post(reverse("auth-refresh"))
    assert refresh_res.status_code == 200
    assert "access" in refresh_res.data

    # Logout clears cookie & blacklists token
    logout_res = api_client.post(reverse("auth-logout"))
    assert logout_res.status_code == 200


@pytest.mark.django_db
def test_password_reset_flow(api_client, ttu_university):
    user = User.objects.create_user(
        university=ttu_university,
        email="bob@students.ttu.ac.ke",
        username="bob_ttu",
        password="OldPassword!123",
        is_email_verified=True,
    )
    mail.outbox.clear()
    req_res = api_client.post(
        reverse("auth-password-reset-request"),
        {"email": user.email},
        format="json",
    )
    assert req_res.status_code == 200
    assert len(mail.outbox) == 1
    token = _extract_token_from_email(mail.outbox[0].body)

    confirm_res = api_client.post(
        reverse("auth-password-reset-confirm"),
        {
            "token": token,
            "new_password": "NewStrongPassword!456",
            "confirm_password": "NewStrongPassword!456",
        },
        format="json",
    )
    assert confirm_res.status_code == 200

    # Old password fails; new password works
    bad_login = api_client.post(
        reverse("auth-login"),
        {"email": user.email, "password": "OldPassword!123"},
        format="json",
    )
    assert bad_login.status_code == 401

    good_login = api_client.post(
        reverse("auth-login"),
        {"email": user.email, "password": "NewStrongPassword!456"},
        format="json",
    )
    assert good_login.status_code == 200
