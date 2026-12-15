"""Shared secure file and image validation helpers."""

from io import BytesIO

from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


def validate_uploaded_image(uploaded_file, *, max_size_bytes: int, label: str = "Image"):
    """Validate uploaded image size, integrity via Pillow, and allowed formats."""
    if uploaded_file is None:
        return uploaded_file

    if uploaded_file.size > max_size_bytes:
        max_mb = max(1, max_size_bytes // (1024 * 1024))
        raise serializers.ValidationError(f"{label} must be {max_mb} MB or smaller.")

    raw_bytes = uploaded_file.read()
    uploaded_file.seek(0)
    try:
        with Image.open(BytesIO(raw_bytes)) as img:
            img.verify()
            img_format = (img.format or "").upper()
    except (UnidentifiedImageError, OSError):
        raise serializers.ValidationError("Uploaded file is not a valid image.")

    if img_format not in ALLOWED_IMAGE_FORMATS:
        raise serializers.ValidationError("Only JPEG, PNG, and WEBP images are allowed.")

    return uploaded_file
