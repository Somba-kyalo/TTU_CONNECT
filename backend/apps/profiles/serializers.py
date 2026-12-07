"""Profile serializers with image validation and privacy isolation."""

from io import BytesIO

from django.conf import settings
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

from apps.profiles.models import Profile


class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    role = serializers.CharField(source="user.role", read_only=True)
    intended_account_type = serializers.CharField(source="user.intended_account_type", read_only=True)
    university_name = serializers.CharField(source="user.university.name", read_only=True)
    university_code = serializers.CharField(source="user.university.short_code", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)
    school_name = serializers.CharField(source="department.school.name", read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True)
    avatar_url = serializers.SerializerMethodField()
    is_onboarding_complete = serializers.BooleanField(read_only=True)

    class Meta:
        model = Profile
        fields = (
            "id",
            "username",
            "email",
            "role",
            "intended_account_type",
            "university_name",
            "university_code",
            "full_name",
            "avatar_url",
            "bio",
            "department",
            "department_name",
            "school_name",
            "course",
            "course_name",
            "academic_year",
            "semester",
            "registration_number",
            "staff_number",
            "academic_title",
            "office_location",
            "is_lecturer_verified",
            "is_onboarding_complete",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "is_lecturer_verified",
            "staff_number",
            "updated_at",
        )

    def get_avatar_url(self, obj: Profile) -> str | None:
        if not obj.avatar:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.avatar.url) if request else obj.avatar.url


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = (
            "full_name",
            "avatar",
            "bio",
            "department",
            "course",
            "academic_year",
            "semester",
            "registration_number",
            "academic_title",
            "office_location",
        )

    def validate_avatar(self, value):
        if value is None:
            return value
        if value.size > settings.MAX_AVATAR_SIZE_BYTES:
            max_mb = settings.MAX_AVATAR_SIZE_BYTES // (1024 * 1024)
            raise serializers.ValidationError(f"Profile photo must be {max_mb} MB or smaller.")

        raw_bytes = value.read()
        value.seek(0)
        try:
            with Image.open(BytesIO(raw_bytes)) as img:
                img.verify()
                img_format = (img.format or "").upper()
        except (UnidentifiedImageError, OSError):
            raise serializers.ValidationError("Uploaded file is not a valid image.")

        if img_format not in {"JPEG", "PNG", "WEBP"}:
            raise serializers.ValidationError("Only JPEG, PNG, and WEBP images are allowed.")

        return value

    def validate(self, attrs):
        department = attrs.get("department", getattr(self.instance, "department", None))
        course = attrs.get("course", getattr(self.instance, "course", None))

        if course and department and course.department_id != department.id:
            raise serializers.ValidationError(
                {"course": "Selected course does not belong to the chosen department."}
            )
        if course and department is None:
            attrs["department"] = course.department

        return attrs


class PublicProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    role = serializers.CharField(source="user.role", read_only=True)
    university_name = serializers.CharField(source="user.university.name", read_only=True)
    university_code = serializers.CharField(source="user.university.short_code", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)
    school_name = serializers.CharField(source="department.school.name", read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True)
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = (
            "username",
            "role",
            "university_name",
            "university_code",
            "full_name",
            "avatar_url",
            "bio",
            "department_name",
            "school_name",
            "course_name",
            "academic_year",
            "semester",
            "academic_title",
            "office_location",
            "is_lecturer_verified",
        )

    def get_avatar_url(self, obj: Profile) -> str | None:
        if not obj.avatar:
            return None
        request = self.context.get("request")
        return request.build_absolute_uri(obj.avatar.url) if request else obj.avatar.url
