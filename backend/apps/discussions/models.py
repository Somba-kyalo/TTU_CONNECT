"""Academic Q&A knowledge base models with privacy-safe anonymous posting."""

import uuid
from pathlib import Path

from django.conf import settings
from django.db import models

from apps.academics.models import Course, Department
from apps.social.models import Hashtag


def question_attachment_upload_path(instance: "QuestionAttachment", filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".png"
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        ext = ".png"
    return f"questions/{instance.question_id}/{uuid.uuid4().hex}{ext}"


class QuestionCategory(models.TextChoices):
    PROGRAMMING_ERROR = "PROGRAMMING_ERROR", "Programming Error"
    CONCEPT = "CONCEPT", "Concept Explanation"
    ASSIGNMENT_HELP = "ASSIGNMENT_HELP", "Coursework Guidance"
    NETWORKING_LAB = "NETWORKING_LAB", "Networking & Systems"
    EXAM_REVISION = "EXAM_REVISION", "Exam & CAT Revision"
    GENERAL = "GENERAL", "General Academic"


class Question(models.Model):
    """Academic question supporting code snippets, error traces, screenshots, and anonymity."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="questions",
    )
    title = models.CharField(max_length=220)
    body = models.TextField(max_length=6000)
    code_snippet = models.TextField(max_length=10000, blank=True)
    code_language = models.CharField(max_length=40, blank=True)
    error_trace = models.TextField(max_length=5000, blank=True)
    category = models.CharField(
        max_length=30,
        choices=QuestionCategory.choices,
        default=QuestionCategory.GENERAL,
        db_index=True,
    )
    department = models.ForeignKey(
        Department,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="questions",
    )
    course = models.ForeignKey(
        Course,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="questions",
    )
    hashtags = models.ManyToManyField(Hashtag, blank=True, related_name="questions")
    is_anonymous = models.BooleanField(default=False, db_index=True)
    accepted_answer = models.ForeignKey(
        "Answer",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    is_resolved = models.BooleanField(default=False, db_index=True)
    answers_count = models.PositiveIntegerField(default=0)
    views_count = models.PositiveIntegerField(default=0)
    is_deleted = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["is_deleted", "is_resolved", "-created_at"]),
            models.Index(fields=["category", "-created_at"]),
        ]

    def __str__(self) -> str:
        return self.title


class QuestionAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="attachments")
    image = models.ImageField(upload_to=question_attachment_upload_path)
    created_at = models.DateTimeField(auto_now_add=True)


class Answer(models.Model):
    """Answer to an academic question, with upvoting and acceptance support."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="answers")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="answers",
    )
    body = models.TextField(max_length=6000)
    code_snippet = models.TextField(max_length=10000, blank=True)
    code_language = models.CharField(max_length=40, blank=True)
    is_anonymous = models.BooleanField(default=False)
    upvotes_count = models.PositiveIntegerField(default=0, db_index=True)
    is_accepted = models.BooleanField(default=False, db_index=True)
    is_deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_accepted", "-upvotes_count", "created_at"]

    def __str__(self) -> str:
        return f"Answer({self.id}) on {self.question_id}"


class AnswerUpvote(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="answer_upvotes",
    )
    answer = models.ForeignKey(Answer, on_delete=models.CASCADE, related_name="upvotes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "answer"], name="uniq_answer_upvote"),
        ]


class AnswerComment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    answer = models.ForeignKey(Answer, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="answer_comments",
    )
    body = models.TextField(max_length=1000)
    is_anonymous = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
