import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { PostCard } from "../components/PostCard";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { PaginatedResponse, PostItem, PublicProfile, SuggestedUserItem } from "../types/api";

export function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!username) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [profRes, postsRes, sugRes] = await Promise.all([
          apiFetch<PublicProfile>(`/profiles/${username}/`),
          apiFetch<PaginatedResponse<PostItem>>(`/social/posts/?author=${encodeURIComponent(username)}`),
          apiFetch<SuggestedUserItem[]>(`/social/suggestions/?q=${encodeURIComponent(username)}`),
        ]);
        if (!active) return;
        setProfile(profRes);
        setPosts(postsRes.results);
        const matched = sugRes.find((u) => u.username === profRes.username);
        if (matched) {
          setIsFollowing(matched.is_following);
          setFollowersCount(matched.followers_count);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [username]);

  const handleFollowToggle = async () => {
    if (!profile) return;
    const res = await apiFetch<{ is_following: boolean; followers_count: number }>(
      `/social/users/${profile.username}/follow/`,
      { method: "POST" }
    );
    setIsFollowing(res.is_following);
    setFollowersCount(res.followers_count);
  };

  return (
    <AppShell
      title={profile ? profile.full_name : "Scholar Profile"}
      subtitle={profile ? `@${profile.username} • ${profile.university_name}` : undefined}
    >
      {loading || !profile ? (
        <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
          Loading profile...
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-ttu-border bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="h-16 w-16 rounded-full object-cover ring-2 ring-ttu-green/30"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-ttu-greenSoft text-lg font-bold text-ttu-greenDark">
                    {profile.full_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-ttu-ink">{profile.full_name}</h2>
                    <StatusBadge variant={profile.role === "LECTURER" ? "blue" : "green"}>
                      {profile.role}
                    </StatusBadge>
                    {profile.is_lecturer_verified && (
                      <StatusBadge variant="blue">Verified Lecturer</StatusBadge>
                    )}
                  </div>
                  <div className="text-xs text-ttu-muted">@{profile.username}</div>
                  {followersCount !== null && (
                    <div className="mt-1 text-xs font-medium text-ttu-ink">
                      {followersCount} {followersCount === 1 ? "follower" : "followers"}
                    </div>
                  )}
                </div>
              </div>

              {user?.username !== profile.username && (
                <button
                  type="button"
                  onClick={() => void handleFollowToggle()}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    isFollowing
                      ? "border border-ttu-border bg-ttu-canvas text-ttu-ink"
                      : "bg-ttu-green text-white hover:bg-ttu-greenDark"
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {isFollowing ? "Following" : "Follow"}
                </button>
              )}
            </div>

            {profile.bio && <p className="mt-4 text-sm text-ttu-ink">{profile.bio}</p>}

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-ttu-border pt-3 text-xs text-ttu-muted">
              {profile.department_name && <span>Department: {profile.department_name}</span>}
              {profile.course_name && <span>Course: {profile.course_name}</span>}
              {profile.academic_year && <span>Year {profile.academic_year}</span>}
              {profile.office_location && <span>Office: {profile.office_location}</span>}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-ttu-muted">
              Posts ({posts.length})
            </h3>
            {posts.length === 0 ? (
              <div className="rounded-xl border border-ttu-border bg-white p-6 text-center text-xs text-ttu-muted">
                No posts yet.
              </div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onUpdate={(updated) =>
                    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                  }
                  onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
                />
              ))
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
