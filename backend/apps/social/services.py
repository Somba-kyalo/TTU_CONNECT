"""Domain services for social feed parsing, atomic counters, and interaction toggles."""

import re

from django.db import transaction
from django.db.models import F

from apps.accounts.models import User
from apps.administration.services import create_notification
from apps.notifications.models import NotificationType
from apps.social.models import Bookmark, Follow, Hashtag, Post, PostLike

HASHTAG_RE = re.compile(r"#([A-Za-z0-9_]{2,50})")
MENTION_RE = re.compile(r"(?<![A-Za-z0-9_])@([a-z0-9_]{3,30})")


def extract_hashtags(text: str) -> list[str]:
    seen = []
    for match in HASHTAG_RE.findall(text or ""):
        tag = match.lower()
        if tag not in seen:
            seen.append(tag)
    return seen


def extract_mentions(text: str) -> list[str]:
    seen = []
    for match in MENTION_RE.findall((text or "").lower()):
        if match not in seen:
            seen.append(match)
    return seen


def sync_hashtags(instance, text: str) -> list[Hashtag]:
    names = extract_hashtags(text)
    if not names:
        return []
    tag_objs: list[Hashtag] = []
    for name in names:
        tag, _ = Hashtag.objects.get_or_create(name=name)
        Hashtag.objects.filter(id=tag.id).update(usage_count=F("usage_count") + 1)
        tag_objs.append(tag)
    instance.hashtags.add(*tag_objs)
    return tag_objs


def sync_post_hashtags_and_mentions(post: Post, actor: User) -> None:
    combined_text = f"{post.content}\n{post.code_snippet}"
    sync_hashtags(post, combined_text)

    mention_usernames = extract_mentions(post.content)
    if not mention_usernames:
        return

    mentioned = list(
        User.objects.filter(
            username__in=mention_usernames,
            is_active=True,
            is_email_verified=True,
        )
    )
    if mentioned:
        post.mentioned_users.add(*mentioned)
        for target_user in mentioned:
            create_notification(
                recipient=target_user,
                actor=actor,
                notification_type=NotificationType.MENTION,
                title=f"@{actor.username} mentioned you",
                message=(post.content[:140] + ("..." if len(post.content) > 140 else "")) or "Mentioned you in a post.",
                target_type="Post",
                target_id=post.id,
            )


def toggle_post_like(user: User, post: Post) -> tuple[bool, int]:
    with transaction.atomic():
        locked_post = Post.objects.select_for_update().get(id=post.id, is_deleted=False)
        like_obj, created = PostLike.objects.get_or_create(user=user, post=locked_post)
        if created:
            Post.objects.filter(id=locked_post.id).update(likes_count=F("likes_count") + 1)
            liked = True
            create_notification(
                recipient=locked_post.author,
                actor=user,
                notification_type=NotificationType.LIKE,
                title=f"@{user.username} liked your post",
                message=(locked_post.content[:120] or "Liked your academic post."),
                target_type="Post",
                target_id=locked_post.id,
            )
        else:
            like_obj.delete()
            Post.objects.filter(id=locked_post.id, likes_count__gt=0).update(likes_count=F("likes_count") - 1)
            liked = False
        locked_post.refresh_from_db(fields=["likes_count"])
        return liked, locked_post.likes_count


def toggle_post_bookmark(user: User, post: Post) -> tuple[bool, int]:
    with transaction.atomic():
        locked_post = Post.objects.select_for_update().get(id=post.id, is_deleted=False)
        bookmark_obj, created = Bookmark.objects.get_or_create(user=user, post=locked_post)
        if created:
            Post.objects.filter(id=locked_post.id).update(bookmarks_count=F("bookmarks_count") + 1)
            bookmarked = True
        else:
            bookmark_obj.delete()
            Post.objects.filter(id=locked_post.id, bookmarks_count__gt=0).update(
                bookmarks_count=F("bookmarks_count") - 1
            )
            bookmarked = False
        locked_post.refresh_from_db(fields=["bookmarks_count"])
        return bookmarked, locked_post.bookmarks_count


def toggle_post_repost(user: User, post: Post) -> tuple[bool, int]:
    # Reposting a pure repost always targets the canonical original post
    target_id = post.repost_of_id or post.id
    with transaction.atomic():
        target = Post.objects.select_for_update().get(id=target_id, is_deleted=False)
        existing = Post.objects.filter(author=user, repost_of=target, is_deleted=False).first()
        if existing:
            existing.delete()
            Post.objects.filter(id=target.id, reposts_count__gt=0).update(reposts_count=F("reposts_count") - 1)
            reposted = False
        else:
            Post.objects.create(author=user, repost_of=target, content="")
            Post.objects.filter(id=target.id).update(reposts_count=F("reposts_count") + 1)
            reposted = True
            create_notification(
                recipient=target.author,
                actor=user,
                notification_type=NotificationType.REPOST,
                title=f"@{user.username} reposted your post",
                message=(target.content[:120] or "Shared your post with their followers."),
                target_type="Post",
                target_id=target.id,
            )
        target.refresh_from_db(fields=["reposts_count"])
        return reposted, target.reposts_count


def toggle_follow(follower: User, target_user: User) -> tuple[bool, int]:
    if follower.id == target_user.id:
        raise ValueError("You cannot follow yourself.")
    with transaction.atomic():
        follow_obj, created = Follow.objects.get_or_create(follower=follower, following=target_user)
        if created:
            following = True
            create_notification(
                recipient=target_user,
                actor=follower,
                notification_type=NotificationType.FOLLOW,
                title=f"@{follower.username} started following you",
                message="You have a new follower on TTU CONNECT.",
                target_type="Profile",
                target_id=follower.username,
            )
        else:
            follow_obj.delete()
            following = False
        followers_count = Follow.objects.filter(following=target_user).count()
        return following, followers_count
