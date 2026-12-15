from django.urls import path

from apps.discussions.views import (
    AcceptAnswerView,
    AnswerCommentCreateView,
    AnswerUpvoteToggleView,
    ModerationAnonymousQuestionAuthorView,
    QuestionAnswersView,
    QuestionDetailView,
    QuestionListCreateView,
)

urlpatterns = [
    path("questions/", QuestionListCreateView.as_view(), name="qa-question-list"),
    path("questions/<uuid:pk>/", QuestionDetailView.as_view(), name="qa-question-detail"),
    path("questions/<uuid:pk>/answers/", QuestionAnswersView.as_view(), name="qa-question-answers"),
    path("questions/<uuid:pk>/accept-answer/", AcceptAnswerView.as_view(), name="qa-accept-answer"),
    path("answers/<uuid:pk>/upvote/", AnswerUpvoteToggleView.as_view(), name="qa-answer-upvote"),
    path("answers/<uuid:pk>/comments/", AnswerCommentCreateView.as_view(), name="qa-answer-comments"),
    path(
        "moderation/questions/<uuid:pk>/author/",
        ModerationAnonymousQuestionAuthorView.as_view(),
        name="qa-moderation-author",
    ),
]
