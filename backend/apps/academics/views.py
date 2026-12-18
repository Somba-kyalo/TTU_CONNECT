"""Academic catalog and Stage 4 academic services views."""

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academics.models import (
    AcademicCalendarEvent,
    Announcement,
    Course,
    Department,
    OfficeHour,
    School,
    StudyAssistantLog,
)
from apps.academics.serializers import (
    CourseSerializer,
    DepartmentSerializer,
    AcademicCalendarEventSerializer,
    AnnouncementSerializer,
    OfficeHourSerializer,
    SchoolSerializer,
    UniversitySerializer,
)
from apps.accounts.models import University
from apps.accounts.permissions import IsVerifiedLecturer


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


class AnnouncementListCreateView(generics.ListCreateAPIView):
    serializer_class = AnnouncementSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return (IsVerifiedLecturer(),)
        return (permissions.IsAuthenticated(),)

    def get_queryset(self):
        qs = Announcement.objects.filter(is_published=True).select_related(
            "lecturer",
            "department",
            "course",
        )
        department_id = self.request.query_params.get("department")
        course_id = self.request.query_params.get("course")
        if department_id:
            qs = qs.filter(department_id=department_id)
        if course_id:
            qs = qs.filter(course_id=course_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(lecturer=self.request.user)


class OfficeHourListCreateView(generics.ListCreateAPIView):
    serializer_class = OfficeHourSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return (IsVerifiedLecturer(),)
        return (permissions.IsAuthenticated(),)

    def get_queryset(self):
        qs = OfficeHour.objects.filter(is_active=True).select_related(
            "lecturer",
            "department",
            "course",
        )
        lecturer_id = self.request.query_params.get("lecturer")
        department_id = self.request.query_params.get("department")
        if lecturer_id:
            qs = qs.filter(lecturer_id=lecturer_id)
        if department_id:
            qs = qs.filter(department_id=department_id)
        return qs

    def perform_create(self, serializer):
        serializer.save(lecturer=self.request.user)


class AcademicCalendarEventListCreateView(generics.ListCreateAPIView):
    serializer_class = AcademicCalendarEventSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return AcademicCalendarEvent.objects.filter(owner=self.request.user).select_related(
            "course",
        )

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class AcademicCalendarEventDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AcademicCalendarEventSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return AcademicCalendarEvent.objects.filter(owner=self.request.user).select_related("course")


class StudyAssistantView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        prompt = str(request.data.get("prompt", "")).strip()
        if not prompt:
            return Response({"prompt": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        if len(prompt) > 5000:
            return Response(
                {"prompt": ["Keep the prompt under 5000 characters."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        lowered = prompt.lower()
        code_markers = (
            "error",
            "exception",
            "traceback",
            "bug",
            "debug",
            "syntax",
            "function",
            "def ",
            "class ",
            "django",
            "python",
            "javascript",
            "java",
            "code",
        )
        is_debug = any(marker in lowered for marker in code_markers)

        if is_debug:
            response_type = StudyAssistantLog.ResponseType.DEBUG
            response = (
                "Debugging plan:\n"
                "1. Identify the exact failing line and preserve the full error message.\n"
                "2. State the expected behaviour and compare it with the observed behaviour.\n"
                "3. Reproduce the issue with the smallest input or test case.\n"
                "4. Inspect variables and assumptions immediately before the failure.\n"
                "5. Apply one focused change, run a regression test, and keep a clear rollback point."
            )
        else:
            response_type = StudyAssistantLog.ResponseType.STUDY
            response = (
                "Study plan:\n"
                "1. Break the topic into 3-5 small concepts and define each in your own words.\n"
                "2. Create a short worked example for the hardest concept.\n"
                "3. Recall the answer without notes, then check gaps.\n"
                "4. Attempt one practice question and explain your steps aloud.\n"
                "5. Finish with a 10-minute review and a list of questions for your lecturer."
            )

        log = StudyAssistantLog.objects.create(
            user=request.user,
            prompt=prompt,
            response=response,
            response_type=response_type,
        )
        return Response(
            {
                "id": str(log.id),
                "prompt": prompt,
                "response": response,
                "response_type": response_type,
                "created_at": log.created_at.isoformat(),
            },
            status=status.HTTP_200_OK,
        )


class StudyAssistantHistoryView(generics.ListAPIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return StudyAssistantLog.objects.filter(user=self.request.user)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()[:20]
        return Response(
            [
                {
                    "id": str(item.id),
                    "prompt": item.prompt,
                    "response": item.response,
                    "response_type": item.response_type,
                    "created_at": item.created_at.isoformat(),
                }
                for item in queryset
            ]
        )
