"""Authentication and identity views."""

from django.conf import settings
from django.db import transaction
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.accounts.emails import send_password_reset_email, send_verification_email
from apps.accounts.models import EmailVerificationToken, PasswordResetToken, User
from apps.accounts.permissions import IsVerifiedUser
from apps.accounts.serializers import (
    CurrentUserSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    ResendVerificationSerializer,
    VerifyEmailSerializer,
)
from apps.accounts.throttles import AuthBurstThrottle
from apps.administration.services import record_audit_log


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    max_age = int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds())
    response.set_cookie(
        key=settings.AUTH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        path=settings.AUTH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.AUTH_COOKIE_NAME,
        path=settings.AUTH_COOKIE_PATH,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )


class RegisterView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_classes = (AuthBurstThrottle,)

    def post(self, request):
        serializer = RegisterSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "detail": "Registration successful. Check your university email to verify your account.",
                "email": user.email,
                "account_type": user.intended_account_type,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_classes = (AuthBurstThrottle,)

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                token_obj = EmailVerificationToken.consume(serializer.validated_data["token"])
                user = token_obj.user
                user.is_email_verified = True
                user.save(update_fields=["is_email_verified"])
                record_audit_log(
                    action="EMAIL_VERIFIED",
                    actor=user,
                    target_type="User",
                    target_id=user.id,
                    request=request,
                )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"detail": "Email verified successfully. You may now sign in."})


class ResendVerificationView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_classes = (AuthBurstThrottle,)

    def post(self, request):
        serializer = ResendVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()

        user = User.objects.filter(email=email, is_active=True).first()
        if user is not None and not user.is_email_verified:
            _, raw_token = EmailVerificationToken.issue_for_user(
                user=user,
                expiry_hours=settings.EMAIL_VERIFICATION_EXPIRY_HOURS,
            )
            send_verification_email(user, raw_token)
            record_audit_log(
                action="VERIFICATION_EMAIL_RESENT",
                actor=user,
                target_type="User",
                target_id=user.id,
                request=request,
            )

        return Response(
            {"detail": "If an unverified account matches that email, a new verification link has been sent."}
        )


class LoginView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_classes = (AuthBurstThrottle,)

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]

        refresh = RefreshToken.for_user(user)
        access = str(refresh.access_token)

        record_audit_log(
            action="USER_LOGIN",
            actor=user,
            target_type="User",
            target_id=user.id,
            request=request,
        )

        user_data = CurrentUserSerializer(user, context={"request": request}).data
        response = Response({"access": access, "user": user_data}, status=status.HTTP_200_OK)
        _set_refresh_cookie(response, str(refresh))
        return response


class RefreshTokenView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.AUTH_COOKIE_NAME) or request.data.get("refresh")
        if not raw_refresh:
            return Response({"detail": "Refresh token missing."}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            old_refresh = RefreshToken(raw_refresh)
            user_id = old_refresh.get("user_id")
            user = User.objects.select_related("university", "profile__department", "profile__course").filter(
                id=user_id,
                is_active=True,
                is_email_verified=True,
            ).first()
            if user is None:
                return Response({"detail": "User account unavailable."}, status=status.HTTP_401_UNAUTHORIZED)

            # Rotate & blacklist previous refresh token
            old_refresh.blacklist()
            new_refresh = RefreshToken.for_user(user)
            response = Response({"access": str(new_refresh.access_token)}, status=status.HTTP_200_OK)
            _set_refresh_cookie(response, str(new_refresh))
            return response
        except TokenError:
            response = Response({"detail": "Invalid or expired refresh token."}, status=status.HTTP_401_UNAUTHORIZED)
            _clear_refresh_cookie(response)
            return response


class LogoutView(APIView):
    permission_classes = (permissions.AllowAny,)

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.AUTH_COOKIE_NAME) or request.data.get("refresh")
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except TokenError:
                pass

        if request.user and request.user.is_authenticated:
            record_audit_log(
                action="USER_LOGOUT",
                actor=request.user,
                target_type="User",
                target_id=request.user.id,
                request=request,
            )

        response = Response({"detail": "Logged out successfully."}, status=status.HTTP_200_OK)
        _clear_refresh_cookie(response)
        return response


class PasswordResetRequestView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_classes = (AuthBurstThrottle,)

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"].strip().lower()

        user = User.objects.filter(email=email, is_active=True).first()
        if user is not None:
            _, raw_token = PasswordResetToken.issue_for_user(
                user=user,
                expiry_hours=settings.PASSWORD_RESET_EXPIRY_HOURS,
            )
            send_password_reset_email(user, raw_token)
            record_audit_log(
                action="PASSWORD_RESET_REQUESTED",
                actor=user,
                target_type="User",
                target_id=user.id,
                request=request,
            )

        return Response(
            {"detail": "If an account exists with that email, password reset instructions have been sent."}
        )


class PasswordResetConfirmView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_classes = (AuthBurstThrottle,)

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                token_obj = PasswordResetToken.consume(serializer.validated_data["token"])
                user = token_obj.user
                user.set_password(serializer.validated_data["new_password"])
                user.save(update_fields=["password"])
                record_audit_log(
                    action="PASSWORD_RESET_COMPLETED",
                    actor=user,
                    target_type="User",
                    target_id=user.id,
                    request=request,
                )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"detail": "Password has been reset successfully. You may now sign in."})


class CurrentUserView(APIView):
    permission_classes = (IsVerifiedUser,)

    def get(self, request):
        user = User.objects.select_related(
            "university",
            "profile__department",
            "profile__course",
        ).get(id=request.user.id)
        serializer = CurrentUserSerializer(user, context={"request": request})
        return Response(serializer.data)
