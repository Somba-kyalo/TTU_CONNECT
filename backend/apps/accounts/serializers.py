"""Serializers for authentication, registration, verification, and password resets."""

from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed

from apps.accounts.emails import send_verification_email
from apps.accounts.models import (
    AccountTrack,
    EmailVerificationToken,
    University,
    User,
    UserRole,
)
from apps.administration.services import create_notification, record_audit_log
from apps.notifications.models import NotificationType
from apps.profiles.models import Profile


class RegisterSerializer(serializers.Serializer):
    university_code = serializers.CharField(max_length=20, required=False, default="TTU")
    account_type = serializers.ChoiceField(choices=AccountTrack.choices, default=AccountTrack.STUDENT)
    email = serializers.EmailField()
    username = serializers.CharField(min_length=3, max_length=30)
    full_name = serializers.CharField(min_length=2, max_length=120)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, min_length=8)

    def validate_username(self, value: str) -> str:
        normalized = value.strip().lower()
        if not normalized.replace("_", "").isalnum():
            raise serializers.ValidationError("Username may only contain letters, numbers, and underscores.")
        if User.objects.filter(username=normalized).exists():
            raise serializers.ValidationError("This username is already taken.")
        return normalized

    def validate_email(self, value: str) -> str:
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("An account with this university email already exists.")
        return normalized

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})

        university = University.objects.filter(
            short_code__iexact=attrs["university_code"].strip(),
            is_active=True,
        ).first()
        if university is None:
            raise serializers.ValidationError({"university_code": "Selected university is not active."})

        email = attrs["email"]
        account_type = attrs["account_type"]

        if account_type == AccountTrack.STUDENT and not university.is_valid_student_email(email):
            allowed = ", ".join(f"@{d}" for d in university.student_email_domains)
            raise serializers.ValidationError(
                {"email": f"Students must register using an official university student email ({allowed})."}
            )
        if account_type == AccountTrack.LECTURER and not university.is_valid_lecturer_email(email):
            allowed = ", ".join(f"@{d}" for d in university.lecturer_email_domains)
            raise serializers.ValidationError(
                {"email": f"Lecturers must register using an official university staff email ({allowed})."}
            )

        candidate_user = User(
            university=university,
            email=email,
            username=attrs["username"],
        )
        validate_password(attrs["password"], user=candidate_user)

        attrs["university"] = university
        return attrs

    def create(self, validated_data):
        request = self.context.get("request")
        university = validated_data["university"]
        account_type = validated_data["account_type"]

        with transaction.atomic():
            # Always default to STUDENT role; lecturer role requires explicit Admin approval.
            user = User.objects.create_user(
                university=university,
                email=validated_data["email"],
                username=validated_data["username"],
                password=validated_data["password"],
                role=UserRole.STUDENT,
                intended_account_type=account_type,
                is_email_verified=False,
            )
            Profile.objects.create(
                user=user,
                full_name=validated_data["full_name"].strip(),
            )
            _, raw_token = EmailVerificationToken.issue_for_user(
                user=user,
                expiry_hours=settings.EMAIL_VERIFICATION_EXPIRY_HOURS,
            )
            create_notification(
                recipient=user,
                notification_type=NotificationType.SYSTEM,
                title="Welcome to TTU CONNECT",
                message=(
                    "Your account has been created. Complete your academic profile"
                    + (" and submit lecturer verification for administrator review." if account_type == AccountTrack.LECTURER else ".")
                ),
            )
            record_audit_log(
                action="USER_REGISTERED",
                actor=user,
                target_type="User",
                target_id=user.id,
                metadata={"account_type": account_type, "university": university.short_code},
                request=request,
            )

        send_verification_email(user, raw_token)
        return user


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.CharField()


class ResendVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        request = self.context.get("request")
        email = attrs["email"].strip().lower()
        password = attrs["password"]

        user = authenticate(request=request, username=email, password=password)
        if user is None:
            record_audit_log(
                action="LOGIN_FAILED",
                target_type="User",
                metadata={"email": email},
                request=request,
            )
            raise AuthenticationFailed("Invalid email or password.")

        if not user.is_active:
            raise AuthenticationFailed("This account has been deactivated. Contact an administrator.")

        if not user.is_email_verified:
            raise AuthenticationFailed(
                {"detail": "Please verify your university email before signing in.", "code": "email_not_verified"}
            )

        attrs["user"] = user
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, min_length=8)

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        validate_password(attrs["new_password"])
        return attrs


class CurrentUserSerializer(serializers.ModelSerializer):
    university = serializers.SerializerMethodField()
    profile = serializers.SerializerMethodField()
    unread_notifications_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "username",
            "role",
            "intended_account_type",
            "is_email_verified",
            "date_joined",
            "university",
            "profile",
            "unread_notifications_count",
        )

    def get_university(self, obj: User) -> dict:
        return {
            "id": str(obj.university.id),
            "name": obj.university.name,
            "short_code": obj.university.short_code,
            "slug": obj.university.slug,
        }

    def get_profile(self, obj: User) -> dict | None:
        profile = getattr(obj, "profile", None)
        if profile is None:
            return None
        request = self.context.get("request")
        avatar_url = None
        if profile.avatar:
            avatar_url = request.build_absolute_uri(profile.avatar.url) if request else profile.avatar.url
        return {
            "id": str(profile.id),
            "full_name": profile.full_name,
            "avatar_url": avatar_url,
            "bio": profile.bio,
            "department_id": str(profile.department_id) if profile.department_id else None,
            "department_name": profile.department.name if profile.department else None,
            "course_id": str(profile.course_id) if profile.course_id else None,
            "course_name": profile.course.name if profile.course else None,
            "academic_year": profile.academic_year,
            "semester": profile.semester,
            "registration_number": profile.registration_number,
            "staff_number": profile.staff_number,
            "academic_title": profile.academic_title,
            "office_location": profile.office_location,
            "is_lecturer_verified": profile.is_lecturer_verified,
            "is_onboarding_complete": profile.is_onboarding_complete,
        }

    def get_unread_notifications_count(self, obj: User) -> int:
        return obj.notifications.filter(is_read=False).count()
