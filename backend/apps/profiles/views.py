"""Profile views for authenticated users."""

from django.shortcuts import get_object_or_404
from rest_framework import parsers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsVerifiedUser
from apps.administration.services import record_audit_log
from apps.profiles.models import Profile
from apps.profiles.serializers import (
    ProfileSerializer,
    ProfileUpdateSerializer,
    PublicProfileSerializer,
)


class MyProfileView(APIView):
    permission_classes = (IsVerifiedUser,)
    parser_classes = (parsers.JSONParser, parsers.MultiPartParser, parsers.FormParser)

    def _get_profile(self, user):
        profile, _ = Profile.objects.select_related(
            "user__university",
            "department__school",
            "course",
        ).get_or_create(user=user, defaults={"full_name": user.username})
        return profile

    def get(self, request):
        profile = self._get_profile(request.user)
        serializer = ProfileSerializer(profile, context={"request": request})
        return Response(serializer.data)

    def patch(self, request):
        profile = self._get_profile(request.user)
        serializer = ProfileUpdateSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        record_audit_log(
            action="PROFILE_UPDATED",
            actor=request.user,
            target_type="Profile",
            target_id=profile.id,
            request=request,
        )
        profile.refresh_from_db()
        return Response(
            ProfileSerializer(profile, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class PublicProfileView(APIView):
    permission_classes = (IsVerifiedUser,)

    def get(self, request, username: str):
        profile = get_object_or_404(
            Profile.objects.select_related("user__university", "department__school", "course"),
            user__username=username.strip().lower(),
            user__is_active=True,
            user__is_email_verified=True,
        )
        serializer = PublicProfileSerializer(profile, context={"request": request})
        return Response(serializer.data)
