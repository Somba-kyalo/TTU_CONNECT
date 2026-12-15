import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { PostCard } from "../components/PostCard";
import type { PaginatedResponse, PostItem } from "../types/api";

export function BookmarksPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiFetch<PaginatedResponse<PostItem>>("/social/bookmarks/");
        if (active) setPosts(res.results);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell title="Saved Bookmarks" subtitle="Posts you privately bookmarked for later study">
      {loading ? (
        <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
          Loading bookmarks...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
          You have not bookmarked any posts yet.
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onUpdate={(updated) => {
                if (!updated.is_bookmarked) {
                  setPosts((prev) => prev.filter((p) => p.id !== updated.id));
                } else {
                  setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
                }
              }}
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}
