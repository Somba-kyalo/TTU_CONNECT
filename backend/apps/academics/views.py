"""Read-only academic catalog views."""

from rest_framework import generics, permissions

from apps.academics.models import Course, Department, School
from apps.academics.serializers import (
    CourseSerializer,
    DepartmentSerializer,
    SchoolSerializer,
    UniversitySerializer,
)
from apps.accounts.models import University


class UniversityListView(generics.ListAPIView):
    permission_classes = (permissions.AllowAny,)
    serializer_class = UniversitySerializer
    pagination_class = None

    def get_queryset(self):
        return University.objects.filter(is_active=True)


class SchoolListView(generics.ListAPIView):
    permission_classes = (permissions.AllowAny,)
    serializer_class = SchoolSerializer
    pagination_class = None

    def get_queryset(self):
        qs = School.objects.filter(is_active=True).select_related("university")
        university_id = self.request.query_params.get("university")
        if university_id:
            qs = qs.filter(university_id=university_id)
        return qs


class DepartmentListView(generics.ListAPIView):
    permission_classes = (permissions.AllowAny,)
    serializer_class = DepartmentSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Department.objects.filter(is_active=True).select_related("school")
        school_id = self.request.query_params.get("school")
        if school_id:
            qs = qs.filter(school_id=school_id)
        return qs


class CourseListView(generics.ListAPIView):
    permission_classes = (permissions.AllowAny,)
    serializer_class = CourseSerializer
    pagination_class = None

    def get_queryset(self):
        qs = Course.objects.filter(is_active=True).select_related("department")
        department_id = self.request.query_params.get("department")
        if department_id:
            qs = qs.filter(department_id=department_id)
        return qs
