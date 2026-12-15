"""Automated tests for Stage 2: Social feed, interactions, Q&A, and anonymous security."""

from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.urls import reverse
from PIL import Image
from rest_framework.test import APIClient

from apps.academics.models import Course, Department
from apps.accounts.models import AccountTrack, University, User, UserRole
from apps.administration.models import AuditLog
from apps.notifications.models import Notification, NotificationType
from apps.profiles.models import Profile


@pytest.fixture
def social_users(db):
    call_command("seed_ttu")
    ttu = University.objects.get(short_code="TTU")
    dept = Department.objects.get(code="DIC")
    course = Course.objects.get(code="BIT")

    alice = User.objects.create_user(
        university=ttu,
        email="alice@students.ttu.ac.ke",
        username="alice_dev",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    Profile.objects.create(user=alice, full_name="Alice Dev", department=dept, course=course)

    bob = User.objects.create_user(
        university=ttu,
        email="bob@students.ttu.ac.ke",
        username="bob_sec",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    Profile.objects.create(user=bob, full_name="Bob Sec", department=dept, course=course)

    lecturer = User.objects.create_user(
        university=ttu,
        email="prof@ttu.ac.ke",
        username="prof_kamau",
        password="StrongPassword!123",
        role=UserRole.LECTURER,
        intended_account_type=AccountTrack.LECTURER,
        is_email_verified=True,
    )
    Profile.objects.create(
        user=lecturer,
        full_name="Prof. Kamau",
        department=dept,
        is_lecturer_verified=True,
    )

    mod = User.objects.create_user(
        university=ttu,
        email="mod@ttu.ac.ke",
        username="ttu_mod",
        password="StrongPassword!123",
        role=UserRole.MODERATOR,
        intended_account_type=AccountTrack.LECTURER,
        is_email_verified=True,
    )
    Profile.objects.create(user=mod, full_name="TTU Moderator")

    return {
        "dept": dept,
        "course": course,
        "alice": alice,
        "bob": bob,
        "lecturer": lecturer,
        "mod": mod,
    }


def _make_png(name="err.png"):
    buf = BytesIO()
    Image.new("RGB", (40, 40), color=(0, 174, 235)).save(buf, format="PNG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/png")


@pytest.mark.django_db
def test_social_post_hashtags_mentions_interactions_and_follow(social_users):
    alice_client = APIClient()
    alice_client.force_authenticate(user=social_users["alice"])
    bob_client = APIClient()
    bob_client.force_authenticate(user=social_users["bob"])

    # Student cannot post ANNOUNCEMENT
    bad_announce = alice_client.post(
        reverse("social-post-list"),
        {"post_type": "ANNOUNCEMENT", "content": "Fake announcement"},
        format="json",
    )
    assert bad_announce.status_code == 400

    # Alice posts code snippet with #Python #Django and @bob_sec mention + image
    post_res = alice_client.post(
        reverse("social-post-list"),
        {
            "post_type": "CODE",
            "content": "Need help with #Python and #Django ORM migrations @bob_sec",
            "code_snippet": "python manage.py makemigrations",
            "code_language": "bash",
            "images": [_make_png()],
        },
        format="multipart",
    )
    assert post_res.status_code == 201
    post_id = post_res.data["id"]
    assert set(post_res.data["hashtags"]) == {"python", "django"}
    assert len(post_res.data["attachments"]) == 1

    # Bob received MENTION notification
    assert Notification.objects.filter(
        recipient=social_users["bob"],
        notification_type=NotificationType.MENTION,
    ).exists()

    # Bob follows Alice; cannot self-follow
    self_follow = bob_client.post(reverse("social-follow-toggle", kwargs={"username": "bob_sec"}))
    assert self_follow.status_code == 400

    follow_res = bob_client.post(reverse("social-follow-toggle", kwargs={"username": "alice_dev"}))
    assert follow_res.status_code == 200
    assert follow_res.data["is_following"] is True

    # Bob likes, reposts, bookmarks, replies, and quote-reposts (toggles prevent duplicates)
    like1 = bob_client.post(reverse("social-post-like", kwargs={"pk": post_id}))
    assert like1.status_code == 200
    assert like1.data == {"is_liked": True, "likes_count": 1}

    # Calling like again unlikes rather than creating duplicate like
    like2 = bob_client.post(reverse("social-post-like", kwargs={"pk": post_id}))
    assert like2.data == {"is_liked": False, "likes_count": 0}
    bob_client.post(reverse("social-post-like", kwargs={"pk": post_id}))

    repost1 = bob_client.post(reverse("social-post-repost", kwargs={"pk": post_id}))
    assert repost1.data == {"is_reposted": True, "reposts_count": 1}

    bm_res = bob_client.post(reverse("social-post-bookmark", kwargs={"pk": post_id}))
    assert bm_res.data == {"is_bookmarked": True, "bookmarks_count": 1}

    bm_list = bob_client.get(reverse("social-bookmarks"))
    assert bm_list.status_code == 200
    assert len(bm_list.data["results"]) == 1

    # Reply
    reply_res = bob_client.post(
        reverse("social-post-list"),
        {"content": "Try checking INSTALLED_APPS!", "parent_post": post_id},
        format="json",
    )
    assert reply_res.status_code == 201

    # Quote repost
    quote_res = bob_client.post(
        reverse("social-post-list"),
        {"content": "Great tip for BIT Year 2!", "quoted_post": post_id},
        format="json",
    )
    assert quote_res.status_code == 201
    assert quote_res.data["quoted_post"]["id"] == post_id

    # Following feed & trending hashtags work
    following_feed = bob_client.get(reverse("social-post-list"), {"feed": "following"})
    assert following_feed.status_code == 200
    assert following_feed.data["count"] >= 2

    trending = bob_client.get(reverse("social-trending"))
    assert trending.status_code == 200
    assert any(t["name"] == "python" for t in trending.data)


@pytest.mark.django_db
def test_qa_workflow_and_anonymous_security(social_users):
    alice_client = APIClient()
    alice_client.force_authenticate(user=social_users["alice"])
    bob_client = APIClient()
    bob_client.force_authenticate(user=social_users["bob"])
    mod_client = APIClient()
    mod_client.force_authenticate(user=social_users["mod"])

    # Alice asks an ANONYMOUS programming error question
    q_res = alice_client.post(
        reverse("qa-question-list"),
        {
            "title": "PostgreSQL IntegrityError on Django migration #Django",
            "body": "Getting duplicate key value violates unique constraint.",
            "code_snippet": "class User(AbstractBaseUser): ...",
            "code_language": "python",
            "error_trace": "psycopg.errors.UniqueViolation",
            "category": "PROGRAMMING_ERROR",
            "department": str(social_users["dept"].id),
            "course": str(social_users["course"].id),
            "is_anonymous": True,
        },
        format="json",
    )
    assert q_res.status_code == 201
    q_id = q_res.data["id"]

    # Bob fetches the question: Alice's identity MUST NOT be exposed!
    bob_q = bob_client.get(reverse("qa-question-detail", kwargs={"pk": q_id}))
    assert bob_q.status_code == 200
    assert bob_q.data["author"]["username"] is None
    assert bob_q.data["author"]["id"] is None
    assert bob_q.data["author"]["full_name"] == "Anonymous Scholar"
    assert "alice_dev" not in str(bob_q.data)

    # Ordinary user cannot access moderation identity endpoint
    assert bob_client.get(reverse("qa-moderation-author", kwargs={"pk": q_id})).status_code == 403

    # Moderator CAN inspect identity for abuse handling, and it writes an AuditLog
    mod_res = mod_client.get(reverse("qa-moderation-author", kwargs={"pk": q_id}))
    assert mod_res.status_code == 200
    assert mod_res.data["author_username"] == "alice_dev"
    assert AuditLog.objects.filter(action="ANONYMOUS_AUTHOR_INSPECTED").exists()

    # Bob answers, comments, and Alice upvotes & accepts answer
    ans_res = bob_client.post(
        reverse("qa-question-answers", kwargs={"pk": q_id}),
        {"body": "Reset migrations or check unique constraints on existing rows.", "is_anonymous": False},
        format="json",
    )
    assert ans_res.status_code == 201
    ans_id = ans_res.data["id"]

    upv_res = alice_client.post(reverse("qa-answer-upvote", kwargs={"pk": ans_id}))
    assert upv_res.data == {"is_upvoted": True, "upvotes_count": 1}

    cmt_res = alice_client.post(
        reverse("qa-answer-comments", kwargs={"pk": ans_id}),
        {"body": "Thank you, checking now!", "is_anonymous": True},
        format="json",
    )
    assert cmt_res.status_code == 201
    assert cmt_res.data["author"]["username"] is None

    # Bob cannot accept an answer on Alice's question
    bad_accept = bob_client.post(
        reverse("qa-accept-answer", kwargs={"pk": q_id}),
        {"answer_id": ans_id},
        format="json",
    )
    assert bad_accept.status_code == 403

    # Alice (owner, even though anonymous!) accepts the answer
    accept_res = alice_client.post(
        reverse("qa-accept-answer", kwargs={"pk": q_id}),
        {"answer_id": ans_id},
        format="json",
    )
    assert accept_res.status_code == 200
    assert accept_res.data["is_resolved"] is True

    # Search solved questions
    search_res = bob_client.get(reverse("qa-question-list"), {"status": "resolved", "q": "IntegrityError"})
    assert search_res.status_code == 200
    assert search_res.data["count"] == 1
