"""Root URL configuration for TTU CONNECT."""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView


def health_check(_request):
    return JsonResponse(
        {
            "status": "ok",
            "service": "ttu-connect-api",
            "api_version": "1.0.0",
            "mobile_ready": True,
        }
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="health-check"),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/academics/", include("apps.academics.urls")),
    path("api/v1/profiles/", include("apps.profiles.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/administration/", include("apps.administration.urls")),
    path("api/v1/social/", include("apps.social.urls")),
    path("api/v1/discussions/", include("apps.discussions.urls")),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="api-schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="api-schema"), name="api-docs"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
