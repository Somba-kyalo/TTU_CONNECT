from django.urls import path

from apps.academics.views import (
    CourseListView,
    DepartmentListView,
    SchoolListView,
    UniversityListView,
)

urlpatterns = [
    path("universities/", UniversityListView.as_view(), name="university-list"),
    path("schools/", SchoolListView.as_view(), name="school-list"),
    path("departments/", DepartmentListView.as_view(), name="department-list"),
    path("courses/", CourseListView.as_view(), name="course-list"),
]
