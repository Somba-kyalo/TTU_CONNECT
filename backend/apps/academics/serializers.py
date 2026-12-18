"""Serializers for public academic catalog endpoints."""

from rest_framework import serializers

from apps.academics.models import (
    AcademicCalendarEvent,
    Announcement,
    Course,
    Department,
    OfficeHour,
    School,
)
from apps.accounts.models import University


class UniversitySerializer(serializers.ModelSerializer):
    class Meta:
        model = University
        fields = (
            "id",
            "name",
            "short_code",
            "slug",
            "student_email_domains",
            "lecturer_email_domains",
        )


class SchoolSerializer(serializers.ModelSerializer):
    class Meta:
        model = School
        fields = ("id", "university", "name", "code", "description", "is_active")


class DepartmentSerializer(serializers.ModelSerializer):
    school_name = serializers.CharField(source="school.name", read_only=True)
    school_code = serializers.CharField(source="school.code", read_only=True)

    class Meta:
        model = Department
        fields = ("id", "school", "school_name", "school_code", "name", "code", "description", "is_active")


class CourseSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True)
    department_code = serializers.CharField(source="department.code", read_only=True)

    class Meta:
        model = Course
        fields = (
            "id",
            "department",
            "department_name",
            "department_code",
            "name",
            "code",
            "level",
            "duration_years",
            "is_active",
        )


class AnnouncementSerializer(serializers.ModelSerializer):
    lecturer_username = serializers.CharField(source="lecturer.username", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True)

    class Meta:
        model = Announcement
        fields = (
            "id",
            "lecturer",
            "lecturer_username",
            "department",
            "department_name",
            "course",
            "course_name",
            "title",
            "body",
            "priority",
            "is_published",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("lecturer", "created_at", "updated_at")


class OfficeHourSerializer(serializers.ModelSerializer):
    lecturer_username = serializers.CharField(source="lecturer.username", read_only=True)
    department_name = serializers.CharField(source="department.name", read_only=True)
    course_name = serializers.CharField(source="course.name", read_only=True)

    class Meta:
        model = OfficeHour
        fields = (
            "id",
            "lecturer",
            "lecturer_username",
            "department",
            "department_name",
            "course",
            "course_name",
            "weekday",
            "start_time",
            "end_time",
            "location",
            "notes",
            "is_active",
            "created_at",
        )
        read_only_fields = ("lecturer", "created_at")

    def validate(self, attrs):
        start_time = attrs.get("start_time", getattr(self.instance, "start_time", None))
        end_time = attrs.get("end_time", getattr(self.instance, "end_time", None))
        if start_time is not None and end_time is not None and end_time <= start_time:
            raise serializers.ValidationError({"end_time": "End time must be after start time."})
        return attrs


class AcademicCalendarEventSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.name", read_only=True)

    class Meta:
        model = AcademicCalendarEvent
        fields = (
            "id",
            "title",
            "event_type",
            "course",
            "course_name",
            "starts_at",
            "ends_at",
            "location",
            "notes",
            "is_completed",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")

    def validate(self, attrs):
        starts_at = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        ends_at = attrs.get("ends_at", getattr(self.instance, "ends_at", None))
        if starts_at is not None and ends_at is not None and ends_at <= starts_at:
            raise serializers.ValidationError({"ends_at": "End date/time must be after start date/time."})
        return attrs
