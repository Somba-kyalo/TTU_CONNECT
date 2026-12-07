"""Core identity, multi-university tenant, and cryptographic token models."""

import hashlib
import secrets
import uuid
from datetime import timedelta

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import RegexValidator
from django.db import models, transaction
from django.utils import timezone


username_validator = RegexValidator(
    regex=r"^[a-z0-9_]{3,30}$",
    message="Username must be 3-30 lowercase letters, numbers, or underscores.",
)


class University(models.Model):
    """Represents a supported university tenant (initially Taita Taveta University)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    short_code = models.CharField(max_length=20, unique=True)
    slug = models.SlugField(max_length=50, unique=True)
    student_email_domains = models.JSONField(default=list)
    lecturer_email_domains = models.JSONField(default=list)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Universities"
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.short_code})"

    @staticmethod
    def _extract_domain(email: str) -> str:
        if "@" not in email:
            return ""
        return email.strip().rsplit("@", 1)[-1].lower()

    def is_valid_student_email(self, email: str) -> bool:
        domain = self._extract_domain(email)
        return domain in [d.lower() for d in (self.student_email_domains or [])]

    def is_valid_lecturer_email(self, email: str) -> bool:
        domain = self._extract_domain(email)
        return domain in [d.lower() for d in (self.lecturer_email_domains or [])]

    def classify_email_account_type(self, email: str) -> str | None:
        if self.is_valid_student_email(email):
            return AccountTrack.STUDENT
        if self.is_valid_lecturer_email(email):
            return AccountTrack.LECTURER
        return None


class UserRole(models.TextChoices):
    STUDENT = "STUDENT", "Student"
    LECTURER = "LECTURER", "Lecturer"
    GROUP_LEADER = "GROUP_LEADER", "Group Leader"
    MODERATOR = "MODERATOR", "Moderator"
    ADMIN = "ADMIN", "Administrator"


class AccountTrack(models.TextChoices):
    STUDENT = "STUDENT", "Student"
    LECTURER = "LECTURER", "Lecturer"


class UserManager(BaseUserManager):
    """Custom manager using normalized lowercase email as the unique login identifier."""

    def create_user(self, email: str, username: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        if not username:
            raise ValueError("A username is required.")

        normalized_email = self.normalize_email(email).strip().lower()
        normalized_username = username.strip().lower()

        university = extra_fields.get("university")
        if university is None:
            university = University.objects.filter(is_active=True).first()
            if university is None:
                raise ValueError("No active University record exists.")
            extra_fields["university"] = university

        user = self.model(
            email=normalized_email,
            username=normalized_username,
            **extra_fields,
        )
        user.set_password(password)
        user.full_clean(exclude=["password"])
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, username: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_email_verified", True)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("role", UserRole.ADMIN)
        extra_fields.setdefault("intended_account_type", AccountTrack.LECTURER)

        if extra_fields.get("university") is None:
            university, _ = University.objects.get_or_create(
                short_code="TTU",
                defaults={
                    "name": "Taita Taveta University",
                    "slug": "ttu",
                    "student_email_domains": ["students.ttu.ac.ke"],
                    "lecturer_email_domains": ["ttu.ac.ke"],
                },
            )
            extra_fields["university"] = university

        if not extra_fields.get("is_staff"):
            raise ValueError("Superuser must have is_staff=True.")
        if not extra_fields.get("is_superuser"):
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email=email, username=username, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Primary platform user account scoped to a University."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    university = models.ForeignKey(University, on_delete=models.PROTECT, related_name="users")
    email = models.EmailField(unique=True, db_index=True)
    username = models.CharField(
        max_length=30,
        unique=True,
        db_index=True,
        validators=[username_validator],
    )
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.STUDENT,
        db_index=True,
    )
    intended_account_type = models.CharField(
        max_length=20,
        choices=AccountTrack.choices,
        default=AccountTrack.STUDENT,
    )
    is_email_verified = models.BooleanField(default=False, db_index=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        ordering = ["-date_joined"]
        indexes = [
            models.Index(fields=["university", "role"]),
        ]

    def __str__(self) -> str:
        return f"{self.username} <{self.email}>"


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


class HashedOneTimeToken(models.Model):
    """Abstract single-use expiring token storing only a SHA-256 digest."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        abstract = True
        ordering = ["-created_at"]

    @classmethod
    def issue_for_user(cls, user: User, expiry_hours: int) -> tuple["HashedOneTimeToken", str]:
        with transaction.atomic():
            # Invalidate any earlier unused tokens for this user
            cls.objects.filter(user=user, used_at__isnull=True).update(used_at=timezone.now())
            raw_token = secrets.token_urlsafe(32)
            instance = cls.objects.create(
                user=user,
                token_hash=hash_token(raw_token),
                expires_at=timezone.now() + timedelta(hours=expiry_hours),
            )
            return instance, raw_token

    @classmethod
    def consume(cls, raw_token: str) -> "HashedOneTimeToken":
        digest = hash_token(raw_token.strip())
        now = timezone.now()
        with transaction.atomic():
            token_obj = cls.objects.select_for_update().select_related("user").filter(token_hash=digest).first()
            if token_obj is None:
                raise ValueError("Invalid token.")
            if token_obj.used_at is not None:
                raise ValueError("This token has already been used.")
            if token_obj.expires_at <= now:
                raise ValueError("This token has expired.")
            token_obj.used_at = now
            token_obj.save(update_fields=["used_at"])
            return token_obj


class EmailVerificationToken(HashedOneTimeToken):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="email_verification_tokens")


class PasswordResetToken(HashedOneTimeToken):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="password_reset_tokens")
