from django.urls import path

from apps.academics.views import (
    AcademicCalendarEventDetailView,
    AcademicCalendarEventListCreateView,
    AnnouncementListCreateView,
    CourseListView,
    DepartmentListView,
    OfficeHourListCreateView,
    SchoolListView,
    StudyAssistantHistoryView,
    StudyAssistantView,
    UniversityListView,
)

urlpatterns = [
    path("universities/", UniversityListView.as_view(), name="university-list"),
    path("schools/", SchoolListView.as_view(), name="school-list"),
    path("departments/", DepartmentListView.as_view(), name="department-list"),
    path("courses/", CourseListView.as_view(), name="course-list"),
    path("announcements/", AnnouncementListCreateView.as_view(), name="stage4-announcements"),
    path("office-hours/", OfficeHourListCreateView.as_view(), name="stage4-office-hours"),
    path("calendar/", AcademicCalendarEventListCreateView.as_view(), name="stage4-calendar-list"),
    path("calendar/<uuid:pk>/", AcademicCalendarEventDetailView.as_view(), name="stage4-calendar-detail"),
    path("assistant/", StudyAssistantView.as_view(), name="stage4-assistant"),
    path("assistant/history/", StudyAssistantHistoryView.as_view(), name="stage4-assistant-history"),
]
