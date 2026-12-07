from django.contrib import admin

from apps.profiles.models import Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("full_name", "user", "department", "course", "academic_year", "is_lecturer_verified")
    list_filter = ("is_lecturer_verified", "academic_year", "department")
    search_fields = ("full_name", "user__email", "user__username")
