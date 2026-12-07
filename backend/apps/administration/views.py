"""Administration, lecturer verification, catalog management, and audit views."""

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import Course, Department, School
from apps.accounts.models import User, UserRole
from apps.accounts.permissions import IsAdminRole, IsVerifiedUser
from apps.administration.models import (
    AuditLog,
    LecturerVerificationRequest,
    VerificationStatus,
)
from apps.administration.serializers import (
    AdminCourseSerializer,
    AdminDepartmentSerializer,
    AdminSchoolSerializer,
    AdminUserSerializer,
    AdminUserUpdateSerializer,
    AuditLogSerializer,
    LecturerVerificationReviewSerializer,
    LecturerVerificationSerializer,
    LecturerVerificationSubmitSerializer,
)
from apps.administration.services import create_notification, record_audit_log
from apps.notifications.models import NotificationType


class MyLecturerVerificationView(APIView):
    permission_classes = (IsVerifiedUser,)

    def get(self, request):
        requests_qs = LecturerVerificationRequest.objects.filter(user=request.user).select_related(
            "department",
            "reviewed_by",
            "user__profile",
        )
        serializer = LecturerVerificationSerializer(requests_qs, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = LecturerVerificationSubmitSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        verification_req = serializer.save(user=request.user)

        record_audit_log(
            action="LECTURER_VERIFICATION_SUBMITTED",
            actor=request.user,
            target_type="LecturerVerificationRequest",
            target_id=verification_req.id,
            metadata={"staff_number": verification_req.staff_number},
            request=request,
        )
        return Response(
            LecturerVerificationSerializer(verification_req).data,
            status=status.HTTP_201_CREATED,
        )


class AdminStatsView(APIView):
    permission_classes = (IsAdminRole,)

    def get(self, request):
        return Response(
            {
                "total_users": User.objects.count(),
                "verified_users": User.objects.filter(is_email_verified=True).count(),
                "students_count": User.objects.filter(role=UserRole.STUDENT).count(),
                "verified_lecturers_count": User.objects.filter(
                    role=UserRole.LECTURER,
                    profile__is_lecturer_verified=True,
                ).count(),
                "pending_lecturer_verifications": LecturerVerificationRequest.objects.filter(
                    status=VerificationStatus.PENDING
                ).count(),
                "schools_count": School.objects.filter(is_active=True).count(),
                "departments_count": Department.objects.filter(is_active=True).count(),
                "courses_count": Course.objects.filter(is_active=True).count(),
                "audit_logs_count": AuditLog.objects.count(),
            }
        )


class AdminUserListView(generics.ListAPIView):
    permission_classes = (IsAdminRole,)
    serializer_class = AdminUserSerializer

    def get_queryset(self):
        qs = User.objects.select_related("university", "profile__department").order_by("-date_joined")
        role = self.request.query_params.get("role")
        query = self.request.query_params.get("q", "").strip()
        if role:
            qs = qs.filter(role=role)
        if query:
            qs = qs.filter(
                Q(email__icontains=query)
                | Q(username__icontains=query)
                | Q(profile__full_name__icontains=query)
            )
        return qs


class AdminUserDetailView(APIView):
    permission_classes = (IsAdminRole,)

    def patch(self, request, pk):
        target_user = get_object_or_404(User.objects.select_related("profile", "university"), id=pk)
        previous_role = target_user.role
        previous_active = target_user.is_active

        serializer = AdminUserUpdateSerializer(
            target_user,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            updated_user = serializer.save()
            profile = getattr(updated_user, "profile", None)
            if profile is not None:
                if updated_user.role == UserRole.LECTURER and not profile.is_lecturer_verified:
                    profile.is_lecturer_verified = True
                    profile.save(update_fields=["is_lecturer_verified"])
                elif previous_role == UserRole.LECTURER and updated_user.role != UserRole.LECTURER and profile.is_lecturer_verified:
                    profile.is_lecturer_verified = False
                    profile.save(update_fields=["is_lecturer_verified"])

            record_audit_log(
                action="ADMIN_USER_UPDATED",
                actor=request.user,
                target_type="User",
                target_id=updated_user.id,
                metadata={
                    "previous_role": previous_role,
                    "new_role": updated_user.role,
                    "previous_active": previous_active,
                    "new_active": updated_user.is_active,
                },
                request=request,
            )

            if previous_role != updated_user.role:
                create_notification(
                    recipient=updated_user,
                    notification_type=NotificationType.ROLE_CHANGE,
                    title="Account role updated",
                    message=f"An administrator updated your platform role to {updated_user.get_role_display()}.",
                )

        return Response(AdminUserSerializer(updated_user).data)


class AdminLecturerVerificationListView(generics.ListAPIView):
    permission_classes = (IsAdminRole,)
    serializer_class = LecturerVerificationSerializer

    def get_queryset(self):
        qs = LecturerVerificationRequest.objects.select_related(
            "user__profile",
            "department",
            "reviewed_by",
        )
        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)
        return qs


class AdminLecturerVerificationReviewView(APIView):
    permission_classes = (IsAdminRole,)

    def post(self, request, pk):
        verification_req = get_object_or_404(
            LecturerVerificationRequest.objects.select_related("user__profile", "department"),
            id=pk,
        )
        if verification_req.status != VerificationStatus.PENDING:
            return Response(
                {"detail": "This verification request has already been reviewed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = LecturerVerificationReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        decision = serializer.validated_data["decision"]
        reason = serializer.validated_data.get("rejection_reason", "").strip()

        with transaction.atomic():
            verification_req.reviewed_by = request.user
            verification_req.reviewed_at = timezone.now()

            target_user = verification_req.user
            profile = target_user.profile

            if decision == "APPROVE":
                verification_req.status = VerificationStatus.APPROVED
                verification_req.rejection_reason = ""
                verification_req.save(
                    update_fields=["status", "rejection_reason", "reviewed_by", "reviewed_at", "updated_at"]
                )
                target_user.role = UserRole.LECTURER
                target_user.save(update_fields=["role"])

                profile.is_lecturer_verified = True
                profile.department = verification_req.department
                profile.staff_number = verification_req.staff_number
                if verification_req.academic_title:
                    profile.academic_title = verification_req.academic_title
                profile.save(
                    update_fields=["is_lecturer_verified", "department", "staff_number", "academic_title", "updated_at"]
                )

                create_notification(
                    recipient=target_user,
                    notification_type=NotificationType.VERIFICATION,
                    title="Lecturer verification approved",
                    message="Your TTU lecturer account has been verified. Verified lecturer privileges are now active.",
                )
                audit_action = "LECTURER_VERIFICATION_APPROVED"
            else:
                verification_req.status = VerificationStatus.REJECTED
                verification_req.rejection_reason = reason
                verification_req.save(
                    update_fields=["status", "rejection_reason", "reviewed_by", "reviewed_at", "updated_at"]
                )
                create_notification(
                    recipient=target_user,
                    notification_type=NotificationType.VERIFICATION,
                    title="Lecturer verification rejected",
                    message=f"Your lecturer verification request was not approved: {reason}",
                )
                audit_action = "LECTURER_VERIFICATION_REJECTED"

            record_audit_log(
                action=audit_action,
                actor=request.user,
                target_type="LecturerVerificationRequest",
                target_id=verification_req.id,
                metadata={"target_user": target_user.email, "reason": reason},
                request=request,
            )

        return Response(LecturerVerificationSerializer(verification_req).data)


class AuditedCatalogViewSet(viewsets.ModelViewSet):
    permission_classes = (IsAdminRole,)

    def perform_create(self, serializer):
        obj = serializer.save()
        record_audit_log(
            action=f"ADMIN_{obj.__class__.__name__.upper()}_CREATED",
            actor=self.request.user,
            target_type=obj.__class__.__name__,
            target_id=obj.id,
            metadata={"name": getattr(obj, "name", str(obj))},
            request=self.request,
        )

    def perform_update(self, serializer):
        obj = serializer.save()
        record_audit_log(
            action=f"ADMIN_{obj.__class__.__name__.upper()}_UPDATED",
            actor=self.request.user,
            target_type=obj.__class__.__name__,
            target_id=obj.id,
            metadata={"name": getattr(obj, "name", str(obj))},
            request=self.request,
        )

    def perform_destroy(self, instance):
        obj_id = instance.id
        obj_name = instance.__class__.__name__
        label = getattr(instance, "name", str(instance))
        instance.delete()
        record_audit_log(
            action=f"ADMIN_{obj_name.upper()}_DELETED",
            actor=self.request.user,
            target_type=obj_name,
            target_id=obj_id,
            metadata={"name": label},
            request=self.request,
        )


class AdminSchoolViewSet(AuditedCatalogViewSet):
    queryset = School.objects.select_related("university").order_by("name")
    serializer_class = AdminSchoolSerializer


class AdminDepartmentViewSet(AuditedCatalogViewSet):
    queryset = Department.objects.select_related("school").order_by("name")
    serializer_class = AdminDepartmentSerializer


class AdminCourseViewSet(AuditedCatalogViewSet):
    queryset = Course.objects.select_related("department").order_by("name")
    serializer_class = AdminCourseSerializer


class AdminAuditLogListView(generics.ListAPIView):
    permission_classes = (IsAdminRole,)
    serializer_class = AuditLogSerializer

    def get_queryset(self):
        qs = AuditLog.objects.select_related("actor").order_by("-created_at")
        action = self.request.query_params.get("action")
        if action:
            qs = qs.filter(action=action)
        return qs
