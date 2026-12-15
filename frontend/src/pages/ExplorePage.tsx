import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Hash, Search, UserPlus } from "lucide-react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { PostCard } from "../components/PostCard";
import type { HashtagItem, PaginatedResponse, PostItem, SuggestedUserItem } from "../types/api";

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const activeHashtag = searchParams.get("hashtag") || "";

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [trending, setTrending] = useState<HashtagItem[]>([]);
  const [people, setPeople] = useState<SuggestedUserItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQueryInput(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      const params = new URLSearchParams();
      if (initialQuery) params.set("q", initialQuery);
      if (activeHashtag) params.set("hashtag", activeHashtag);

      const [postsRes, trendRes, peopleRes] = await Promise.all([
        apiFetch<PaginatedResponse<PostItem>>(`/social/posts/?${params.toString()}`),
        apiFetch<HashtagItem[]>("/social/trending/"),
        apiFetch<SuggestedUserItem[]>(
          `/social/suggestions/${initialQuery ? `?q=${encodeURIComponent(initialQuery)}` : ""}`
        ),
      ]);
      if (!active) return;
      setPosts(postsRes.results);
      setTrending(trendRes);
      setPeople(peopleRes);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [initialQuery, activeHashtag]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (queryInput.trim()) next.set("q", queryInput.trim());
    if (activeHashtag) next.set("hashtag", activeHashtag);
    setSearchParams(next);
  };

  const handleFollowToggle = async (username: string) => {
    const res = await apiFetch<{ is_following: boolean; followers_count: number }>(
      `/social/users/${username}/follow/`,
      { method: "POST" }
    );
    setPeople((prev) =>
      prev.map((u) =>
        u.username === username
          ? { ...u, is_following: res.is_following, followers_count: res.followers_count }
          : u
      )
    );
  };

  return (
    <AppShell
      title="Explore TTU CONNECT"
      subtitle="Search academic posts, hashtags, students, and verified lecturers"
    >
      <div className="space-y-5">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ttu-muted" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search keywords, #Python, @username, or code..."
              className="w-full rounded-lg border border-ttu-border bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-ttu-green"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark"
          >
            Search
          </button>
        </form>

        {/* Trending Hashtags */}
        {trending.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ttu-muted">Topics:</span>
            {activeHashtag && (
              <button
                type="button"
                onClick={() => setSearchParams(initialQuery ? { q: initialQuery } : {})}
                className="rounded-md border border-ttu-red/30 bg-red-50 px-2.5 py-1 text-xs font-medium text-ttu-red"
              >
                Clear #{activeHashtag}
              </button>
            )}
            {trending.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSearchParams({ hashtag: tag.name })}
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium ${
                  activeHashtag === tag.name
                    ? "border-ttu-green bg-ttu-greenSoft text-ttu-greenDark"
                    : "border-ttu-border bg-white text-ttu-ink hover:bg-ttu-canvas"
                }`}
              >
                <Hash className="h-3 w-3 text-ttu-green" />
                {tag.name}
                <span className="text-ttu-muted">({tag.usage_count})</span>
              </button>
            ))}
          </div>
        )}

        {/* Matching Scholars */}
        {people.length > 0 && (
          <section className="rounded-xl border border-ttu-border bg-white p-4">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-ttu-muted">
              Scholars &amp; Lecturers
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {people.slice(0, 4).map((person) => (
                <div
                  key={person.username}
                  className="flex items-center justify-between gap-2 rounded-lg border border-ttu-border bg-ttu-canvas/60 p-3"
                >
                  <Link to={`/users/${person.username}`} className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-ttu-ink">
                      {person.full_name}
                      {person.is_lecturer_verified && (
                        <span className="ml-1 text-ttu-blueDark">✓</span>
                      )}
                    </div>
                    <div className="truncate text-[11px] text-ttu-muted">
                      @{person.username} • {person.department_name || "TTU"}
                    </div>
                  </Link>
                  {person.username && (
                    <button
                      type="button"
                      onClick={() => void handleFollowToggle(person.username!)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        person.is_following
                          ? "border border-ttu-border bg-white text-ttu-ink"
                          : "bg-ttu-green text-white hover:bg-ttu-greenDark"
                      }`}
                    >
                      <UserPlus className="h-3 w-3" />
                      {person.is_following ? "Following" : "Follow"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Matching Posts */}
        {loading ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            Searching posts...
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            No matching posts found.
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onUpdate={(updated) =>
                  setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                }
                onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
