"""Serializers for administration, lecturer verification, and audit logs."""

from rest_framework import serializers

from apps.academics.models import Course, Department, School
from apps.accounts.models import User, UserRole
from apps.administration.models import (
    AuditLog,
    LecturerVerificationRequest,
    VerificationStatus,
)


class LecturerVerificationSubmitSerializer(serializers.ModelSerializer):
    class Meta:
        model = LecturerVerificationRequest
        fields = ("department", "staff_number", "academic_title", "qualification_note")

    def validate_staff_number(self, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError("Please provide your official university staff number.")
        return cleaned

    def validate(self, attrs):
        user = self.context["request"].user
        if not user.university.is_valid_lecturer_email(user.email):
            allowed = ", ".join(f"@{d}" for d in user.university.lecturer_email_domains)
            raise serializers.ValidationError(
                f"Lecturer verification requires an official staff email ({allowed})."
            )
        if user.role == UserRole.LECTURER and getattr(user, "profile", None) and user.profile.is_lecturer_verified:
            raise serializers.ValidationError("Your lecturer account is already verified.")
        if LecturerVerificationRequest.objects.filter(user=user, status=VerificationStatus.PENDING).exists():
            raise serializers.ValidationError("You already have a lecturer verification request pending review.")
        return attrs


class LecturerVerificationSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_username = serializers.CharField(source="user.username", read_only=True)
    user_full_name = serializers.CharField(source="user.profile.full_name", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)
    reviewed_by_email = serializers.EmailField(source="reviewed_by.email", read_only=True, default=None)

    class Meta:
        model = LecturerVerificationRequest
        fields = (
            "id",
            "user",
            "user_email",
            "user_username",
            "user_full_name",
            "department",
            "department_name",
            "staff_number",
            "academic_title",
            "qualification_note",
            "status",
            "reviewed_by",
            "reviewed_by_email",
            "reviewed_at",
            "rejection_reason",
            "created_at",
        )
        read_only_fields = fields


class LecturerVerificationReviewSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["APPROVE", "REJECT"])
    rejection_reason = serializers.CharField(required=False, allow_blank=True, max_length=500)

    def validate(self, attrs):
        if attrs["decision"] == "REJECT" and not attrs.get("rejection_reason", "").strip():
            raise serializers.ValidationError(
                {"rejection_reason": "Please provide a clear reason when rejecting a verification request."}
            )
        return attrs


class AdminUserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="profile.full_name", read_only=True)
    department_name = serializers.CharField(source="profile.department.name", read_only=True, default=None)
    is_lecturer_verified = serializers.BooleanField(source="profile.is_lecturer_verified", read_only=True)
    university_code = serializers.CharField(source="university.short_code", read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "username",
            "full_name",
            "role",
            "intended_account_type",
            "is_email_verified",
            "is_active",
            "is_lecturer_verified",
            "department_name",
            "university_code",
            "date_joined",
            "last_login",
        )
        read_only_fields = fields


class AdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("role", "is_active")

    def validate(self, attrs):
        actor = self.context["request"].user
        target = self.instance
        if target.id == actor.id:
            if attrs.get("is_active") is False:
                raise serializers.ValidationError({"is_active": "Administrators cannot deactivate their own account."})
            if "role" in attrs and attrs["role"] != UserRole.ADMIN:
                raise serializers.ValidationError({"role": "Administrators cannot remove their own admin role."})
        return attrs


class AdminSchoolSerializer(serializers.ModelSerializer):
    class Meta:
        model = School
        fields = ("id", "university", "name", "code", "description", "is_active", "created_at")
        read_only_fields = ("id", "created_at")


class AdminDepartmentSerializer(serializers.ModelSerializer):
    school_name = serializers.CharField(source="school.name", read_only=True)

    class Meta:
        model = Department
        fields = ("id", "school", "school_name", "name", "code", "description", "is_active", "created_at")
        read_only_fields = ("id", "created_at")


class AdminCourseSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True)

    class Meta:
        model = Course
        fields = (
            "id",
            "department",
            "department_name",
            "name",
            "code",
            "level",
            "duration_years",
            "is_active",
            "created_at",
        )
        read_only_fields = ("id", "created_at")


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True, default=None)
    actor_username = serializers.CharField(source="actor.username", read_only=True, default=None)

    class Meta:
        model = AuditLog
        fields = (
            "id",
            "actor",
            "actor_email",
            "actor_username",
            "action",
            "target_type",
            "target_id",
            "metadata",
            "ip_address",
            "created_at",
        )
        read_only_fields = fields
