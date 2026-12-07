from django.contrib import admin

from apps.academics.models import Course, Department, School


@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "university", "is_active")
    list_filter = ("university", "is_active")
    search_fields = ("code", "name")


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "school", "is_active")
    list_filter = ("school", "is_active")
    search_fields = ("code", "name")


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "level", "department", "duration_years", "is_active")
    list_filter = ("level", "department", "is_active")
    search_fields = ("code", "name")
