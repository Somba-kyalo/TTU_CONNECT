from django.contrib import admin

from apps.social.models import Bookmark, Follow, Hashtag, Post, PostAttachment, PostLike


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("id", "author", "post_type", "likes_count", "replies_count", "reposts_count", "is_deleted", "created_at")
    list_filter = ("post_type", "is_deleted")
    search_fields = ("content", "author__username", "author__email")


@admin.register(Hashtag)
class HashtagAdmin(admin.ModelAdmin):
    list_display = ("name", "usage_count", "created_at")
    search_fields = ("name",)


admin.site.register(Follow)
admin.site.register(PostAttachment)
admin.site.register(PostLike)
admin.site.register(Bookmark)
