from django.contrib import admin

from apps.discussions.models import Answer, AnswerComment, AnswerUpvote, Question, QuestionAttachment


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "is_anonymous", "is_resolved", "answers_count", "created_at")
    list_filter = ("category", "is_anonymous", "is_resolved", "is_deleted")
    search_fields = ("title", "body", "error_trace")


@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = ("id", "question", "is_accepted", "upvotes_count", "is_anonymous", "created_at")
    list_filter = ("is_accepted", "is_anonymous")


admin.site.register(QuestionAttachment)
admin.site.register(AnswerUpvote)
admin.site.register(AnswerComment)
