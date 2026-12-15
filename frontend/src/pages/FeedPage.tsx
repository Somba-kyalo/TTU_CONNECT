import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { PostCard } from "../components/PostCard";
import { PostComposer } from "../components/PostComposer";
import type { PaginatedResponse, PostItem } from "../types/api";

type FeedTab = "latest" | "following" | "trending";

export function FeedPage() {
  const [tab, setTab] = useState<FeedTab>("latest");
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [quotedPost, setQuotedPost] = useState<PostItem | null>(null);

  const loadPosts = async (feedMode: FeedTab, targetPage: number, append = false) => {
    setLoading(true);
    try {
      const res = await apiFetch<PaginatedResponse<PostItem>>(
        `/social/posts/?feed=${feedMode}&page=${targetPage}`
      );
      setPosts((prev) => (append ? [...prev, ...res.results] : res.results));
      setHasMore(Boolean(res.next));
      setPage(targetPage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPosts(tab, 1, false);
  }, [tab]);

  const handleCreated = (created: PostItem) => {
    setPosts((prev) => [created, ...prev]);
    setQuotedPost(null);
  };

  const handleUpdate = (updated: PostItem) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDelete = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <AppShell
      title="Academic Feed"
      subtitle="Share code, discuss coursework, follow lecturers, and learn with TTU peers"
    >
      <div className="space-y-4">
        <PostComposer
          quotedPost={quotedPost}
          onCancelQuote={() => setQuotedPost(null)}
          onPostCreated={handleCreated}
        />

        {/* Feed Mode Tabs */}
        <div className="flex gap-2 border-b border-ttu-border pb-3">
          {(
            [
              ["latest", "Latest"],
              ["following", "Following"],
              ["trending", "Trending"],
            ] as [FeedTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-ttu-green text-white"
                  : "border border-ttu-border bg-white text-ttu-muted hover:text-ttu-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && posts.length === 0 ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            Loading timeline...
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            {tab === "following"
              ? "No posts yet from people you follow. Follow classmates or lecturers from Explore!"
              : "No posts yet. Be the first to share an academic insight or #Python tip!"}
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
                onQuote={(p) => {
                  setQuotedPost(p);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ))}

            {hasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void loadPosts(tab, page + 1, true)}
                  className="rounded-lg border border-ttu-border bg-white px-5 py-2 text-xs font-semibold text-ttu-ink hover:bg-ttu-canvas disabled:opacity-50"
                >
                  {loading ? "Loading..." : "Load more posts"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
