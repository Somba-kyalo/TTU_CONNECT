"""Serializers for public academic catalog endpoints."""

from rest_framework import serializers

from apps.academics.models import Course, Department, School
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
