import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "../api/client";
import { AppShell } from "../components/AppShell";
import { PostCard } from "../components/PostCard";
import { PostComposer } from "../components/PostComposer";
import type { PaginatedResponse, PostItem } from "../types/api";

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<PostItem | null>(null);
  const [replies, setReplies] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [postRes, repliesRes] = await Promise.all([
          apiFetch<PostItem>(`/social/posts/${id}/`),
          apiFetch<PaginatedResponse<PostItem>>(`/social/posts/${id}/replies/`),
        ]);
        if (!active) return;
        setPost(postRes);
        setReplies(repliesRes.results);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <AppShell title="Thread" subtitle="Academic discussion & replies">
      <div className="space-y-4">
        <Link
          to="/feed"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ttu-blueDark hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to feed
        </Link>

        {loading || !post ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            Loading thread...
          </div>
        ) : (
          <>
            <PostCard
              post={post}
              onUpdate={(updated) => setPost(updated)}
              onDelete={() => navigate("/feed")}
            />

            <PostComposer
              parentPostId={post.id}
              placeholder="Write your reply..."
              onPostCreated={(reply) => {
                setReplies((prev) => [...prev, reply]);
                setPost((prev) => (prev ? { ...prev, replies_count: prev.replies_count + 1 } : prev));
              }}
            />

            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-ttu-muted">
                Replies ({replies.length})
              </h2>
              {replies.length === 0 ? (
                <div className="rounded-xl border border-ttu-border bg-white p-6 text-center text-xs text-ttu-muted">
                  No replies yet.
                </div>
              ) : (
                replies.map((reply) => (
                  <PostCard
                    key={reply.id}
                    post={reply}
                    onUpdate={(updated) =>
                      setReplies((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
                    }
                    onDelete={(delId) => setReplies((prev) => prev.filter((r) => r.id !== delId))}
                  />
                ))
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
