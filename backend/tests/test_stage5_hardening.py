import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from apps.accounts.models import AccountTrack, University, User, UserRole
from apps.social.models import PeerGroup, PeerGroupMembership


@pytest.fixture
def stage5_users(db):
    call_command("seed_ttu")
    university = University.objects.get(short_code="TTU")
    owner = User.objects.create_user(
        university=university,
        email="owner.stage5@students.ttu.ac.ke",
        username="owner_stage5",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    outsider = User.objects.create_user(
        university=university,
        email="outsider.stage5@students.ttu.ac.ke",
        username="outsider_stage5",
        password="StrongPassword!123",
        role=UserRole.STUDENT,
        intended_account_type=AccountTrack.STUDENT,
        is_email_verified=True,
    )
    private_group = PeerGroup.objects.create(
        name="Private Stage 5 Group",
        description="Invitation only",
        owner=owner,
        is_private=True,
    )
    PeerGroupMembership.objects.create(group=private_group, user=owner)
    return owner, outsider, private_group


def client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_private_group_cannot_be_listed_or_joined_by_outsider(stage5_users):
    owner, outsider, private_group = stage5_users
    assert owner.is_email_verified
    outsider_client = client_for(outsider)

    listing = outsider_client.get("/api/v1/social/groups/")
    assert listing.status_code == 200
    assert str(private_group.id) not in [item["id"] for item in listing.data["results"]]

    join = outsider_client.post(f"/api/v1/social/groups/{private_group.id}/join/")
    assert join.status_code == 403
