"""Transactional email helpers for verification and password resets."""

from django.conf import settings
from django.core.mail import send_mail

from apps.accounts.models import User


def send_verification_email(user: User, raw_token: str) -> None:
    verify_url = f"{settings.FRONTEND_URL}/verify-email?token={raw_token}"
    subject = "Verify your TTU CONNECT university email"
    body = (
        f"Hello {user.username},\n\n"
        f"Welcome to TTU CONNECT ({user.university.name}).\n"
        f"Please verify your university email address by opening the link below:\n\n"
        f"{verify_url}\n\n"
        f"This link expires in {settings.EMAIL_VERIFICATION_EXPIRY_HOURS} hours.\n"
        f"If you did not create this account, you can safely ignore this email.\n"
    )
    send_mail(
        subject=subject,
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def send_password_reset_email(user: User, raw_token: str) -> None:
    reset_url = f"{settings.FRONTEND_URL}/reset-password?token={raw_token}"
    subject = "Reset your TTU CONNECT password"
    body = (
        f"Hello {user.username},\n\n"
        f"We received a request to reset your TTU CONNECT password.\n"
        f"Use the link below to set a new password:\n\n"
        f"{reset_url}\n\n"
        f"This link expires in {settings.PASSWORD_RESET_EXPIRY_HOURS} hours.\n"
        f"If you did not request a password reset, please ignore this email.\n"
    )
    send_mail(
        subject=subject,
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
