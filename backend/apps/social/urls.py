from django.urls import path

from apps.social.views import (
    BookmarkListView,
    FollowToggleView,
    PostBookmarkToggleView,
    PostDetailView,
    PostFeedListCreateView,
    PostLikeToggleView,
    PostRepliesListView,
    PostRepostToggleView,
    SuggestedUsersView,
    TrendingTopicsView,
)

urlpatterns = [
    path("posts/", PostFeedListCreateView.as_view(), name="social-post-list"),
    path("posts/<uuid:pk>/", PostDetailView.as_view(), name="social-post-detail"),
    path("posts/<uuid:pk>/replies/", PostRepliesListView.as_view(), name="social-post-replies"),
    path("posts/<uuid:pk>/like/", PostLikeToggleView.as_view(), name="social-post-like"),
    path("posts/<uuid:pk>/repost/", PostRepostToggleView.as_view(), name="social-post-repost"),
    path("posts/<uuid:pk>/bookmark/", PostBookmarkToggleView.as_view(), name="social-post-bookmark"),
    path("bookmarks/", BookmarkListView.as_view(), name="social-bookmarks"),
    path("users/<str:username>/follow/", FollowToggleView.as_view(), name="social-follow-toggle"),
    path("trending/", TrendingTopicsView.as_view(), name="social-trending"),
    path("suggestions/", SuggestedUsersView.as_view(), name="social-suggestions"),
]
