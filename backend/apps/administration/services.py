"""Shared audit logging and notification helper services."""

from typing import Any

from django.http import HttpRequest

from apps.administration.models import AuditLog
from apps.notifications.models import Notification, NotificationType


def get_client_ip(request: HttpRequest | None) -> str | None:
    if request is None:
        return None
    forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def record_audit_log(
    *,
    action: str,
    actor=None,
    target_type: str = "",
    target_id: Any = "",
    metadata: dict[str, Any] | None = None,
    request: HttpRequest | None = None,
) -> AuditLog:
    user_agent = ""
    if request is not None:
        user_agent = (request.META.get("HTTP_USER_AGENT") or "")[:255]
    return AuditLog.objects.create(
        actor=actor,
        action=action,
        target_type=target_type,
        target_id=str(target_id) if target_id else "",
        metadata=metadata or {},
        ip_address=get_client_ip(request),
        user_agent=user_agent,
    )


def create_notification(
    *,
    recipient,
    title: str,
    message: str,
    notification_type: str = NotificationType.SYSTEM,
    actor=None,
    target_type: str = "",
    target_id: Any = "",
) -> Notification | None:
    # Never notify a user about their own action
    if actor is not None and getattr(actor, "id", None) == getattr(recipient, "id", None):
        return None
    return Notification.objects.create(
        recipient=recipient,
        actor=actor,
        notification_type=notification_type,
        title=title,
        message=message,
        target_type=target_type,
        target_id=str(target_id) if target_id else "",
    )
