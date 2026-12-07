from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.administration.views import (
    AdminAuditLogListView,
    AdminCourseViewSet,
    AdminDepartmentViewSet,
    AdminLecturerVerificationListView,
    AdminLecturerVerificationReviewView,
    AdminSchoolViewSet,
    AdminStatsView,
    AdminUserDetailView,
    AdminUserListView,
    MyLecturerVerificationView,
)

router = DefaultRouter()
router.register("schools", AdminSchoolViewSet, basename="admin-schools")
router.register("departments", AdminDepartmentViewSet, basename="admin-departments")
router.register("courses", AdminCourseViewSet, basename="admin-courses")

urlpatterns = [
    path("lecturer-verifications/me/", MyLecturerVerificationView.as_view(), name="lecturer-verification-me"),
    path("stats/", AdminStatsView.as_view(), name="admin-stats"),
    path("users/", AdminUserListView.as_view(), name="admin-users"),
    path("users/<uuid:pk>/", AdminUserDetailView.as_view(), name="admin-user-detail"),
    path(
        "lecturer-verifications/",
        AdminLecturerVerificationListView.as_view(),
        name="admin-lecturer-verifications",
    ),
    path(
        "lecturer-verifications/<uuid:pk>/review/",
        AdminLecturerVerificationReviewView.as_view(),
        name="admin-lecturer-verification-review",
    ),
    path("audit-logs/", AdminAuditLogListView.as_view(), name="admin-audit-logs"),
    path("", include(router.urls)),
]
