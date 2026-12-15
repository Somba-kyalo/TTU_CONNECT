from rest_framework import serializers

from apps.notifications.models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(source="actor.username", read_only=True, default=None)
    actor_full_name = serializers.CharField(source="actor.profile.full_name", read_only=True, default=None)

    class Meta:
        model = Notification
        fields = (
            "id",
            "notification_type",
            "title",
            "message",
            "actor_username",
            "actor_full_name",
            "target_type",
            "target_id",
            "is_read",
            "created_at",
        )
        read_only_fields = fields
