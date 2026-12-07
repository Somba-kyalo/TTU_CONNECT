"""Production settings for TTU CONNECT."""

import os

from django.core.exceptions import ImproperlyConfigured

from .base import *  # noqa: F401, F403

DEBUG = False

if not os.getenv("DJANGO_SECRET_KEY") or SECRET_KEY == "insecure-dev-only-change-before-production":
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be set to a strong value in production.")

if not os.getenv("DATABASE_URL"):
    raise ImproperlyConfigured("DATABASE_URL must be configured in production.")

MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")  # noqa: F405

SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
AUTH_COOKIE_SECURE = True
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
X_FRAME_OPTIONS = "DENY"
