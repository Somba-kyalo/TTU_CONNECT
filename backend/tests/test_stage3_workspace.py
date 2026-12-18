import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.accounts.models import AccountTrack, University, User, UserRole
from apps.academics.models import Course
from apps.profiles.models import Profile


@pytest.fixture
def stage3_users(db):
    call_command("seed_ttu")
    university = University.objects.get(short_code="TTU")
    course = Course.objects.get(code="BIT")

    alice = User.objects.create_user(
        university=university,
        email="alice.stage3@students.ttu.ac.ke",
        username="alice_stage3",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    Profile.objects.create(user=alice, full_name="Alice Stage3", course=course)

    bob = User.objects.create_user(
        university=university,
        email="bob.stage3@students.ttu.ac.ke",
        username="bob_stage3",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    Profile.objects.create(user=bob, full_name="Bob Stage3", course=course)
    return alice, bob


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_stage3_resource_group_project_and_message_workflows(stage3_users):
    alice, bob = stage3_users
    alice_client = authenticated_client(alice)
    bob_client = authenticated_client(bob)

    resource = alice_client.post(
        "/api/v1/social/resources/",
        {"title": "Django Notes", "description": "Lecture notes", "resource_type": "NOTES", "link_url": "https://example.com/notes"},
        format="json",
    )
    assert resource.status_code == 201

    group = alice_client.post(
        "/api/v1/social/groups/",
        {"name": "BIT Study Circle", "description": "Weekly coding sessions", "is_private": False},
        format="json",
    )
    assert group.status_code == 201

    join = bob_client.post(f"/api/v1/social/groups/{group.data['id']}/join/")
    assert join.status_code == 200
    assert join.data["is_member"] is True

    project = alice_client.post(
        "/api/v1/social/projects/",
        {
            "title": "Campus Navigator",
            "description": "A TTU campus navigation project",
            "technologies": "Django, React",
            "project_url": "",
            "repository_url": "",
        },
        format="json",
    )
    assert project.status_code == 201

    sent = alice_client.post(
        "/api/v1/social/messages/",
        {"recipient_username": "bob_stage3", "body": "Want to study Django tonight?"},
        format="json",
    )
    assert sent.status_code == 201

    conversation = bob_client.get("/api/v1/social/messages/?with=alice_stage3")
    assert conversation.status_code == 200
    assert conversation.data["count"] == 1
    assert conversation.data["results"][0]["body"] == "Want to study Django tonight?"
