from django.contrib import admin

from apps.administration.models import AuditLog, LecturerVerificationRequest


@admin.register(LecturerVerificationRequest)
class LecturerVerificationRequestAdmin(admin.ModelAdmin):
    list_display = ("user", "department", "staff_number", "status", "reviewed_by", "created_at")
    list_filter = ("status", "department")
    search_fields = ("user__email", "staff_number")


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("action", "actor", "target_type", "target_id", "ip_address", "created_at")
    list_filter = ("action", "target_type")
    search_fields = ("action", "actor__email", "target_id")
    readonly_fields = ("actor", "action", "target_type", "target_id", "metadata", "ip_address", "user_agent", "created_at")
