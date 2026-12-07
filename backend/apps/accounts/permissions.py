"""Role-based access control permissions for TTU CONNECT."""

from rest_framework.permissions import BasePermission

from apps.accounts.models import UserRole


class IsVerifiedUser(BasePermission):
    """Requires an authenticated, active user with a verified university email."""

    message = "Email verification is required to access this resource."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.is_email_verified
        )


class IsAdminRole(BasePermission):
    """Restricts access strictly to verified administrators."""

    message = "Administrator privileges are required."

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.is_email_verified
            and (user.role == UserRole.ADMIN or user.is_superuser)
        )


class IsVerifiedLecturer(BasePermission):
    """Restricts access to lecturers explicitly verified by an administrator."""

    message = "Verified lecturer privileges are required."

    def has_permission(self, request, view) -> bool:
        user = request.user
        if not (user and user.is_authenticated and user.is_active and user.is_email_verified):
            return False
        if user.role != UserRole.LECTURER:
            return False
        profile = getattr(user, "profile", None)
        return bool(profile and profile.is_lecturer_verified)
