import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  ExternalLink,
  Heart,
  MessageCircle,
  Quote,
  Repeat2,
  Share2,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { PostItem } from "../types/api";
import { StatusBadge } from "./StatusBadge";

interface PostCardProps {
  post: PostItem;
  onUpdate: (updated: PostItem) => void;
  onDelete?: (postId: string) => void;
  onQuote?: (post: PostItem) => void;
}

function renderRichContent(text: string) {
  const parts = text.split(/(#[A-Za-z0-9_]{2,50}|@[a-z0-9_]{3,30})/g);
  return parts.map((part, idx) => {
    if (part.startsWith("#") && part.length > 2) {
      const tag = part.slice(1).toLowerCase();
      return (
        <Link
          key={idx}
          to={`/explore?hashtag=${encodeURIComponent(tag)}`}
          className="font-medium text-ttu-blueDark hover:underline"
        >
          {part}
        </Link>
      );
    }
    if (part.startsWith("@") && part.length > 3) {
      const username = part.slice(1).toLowerCase();
      return (
        <Link
          key={idx}
          to={`/users/${encodeURIComponent(username)}`}
          className="font-medium text-ttu-greenDark hover:underline"
        >
          {part}
        </Link>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function PostCard({ post, onUpdate, onDelete, onQuote }: PostCardProps) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  // If this is a pure repost, display the embedded canonical post with a repost banner
  const isPureRepost = Boolean(post.repost_of);
  const display = post.repost_of ?? post;
  const targetId = display.id;

  const handleLike = async () => {
    const res = await apiFetch<{ is_liked: boolean; likes_count: number }>(
      `/social/posts/${targetId}/like/`,
      { method: "POST" }
    );
    if (post.repost_of) {
      onUpdate({
        ...post,
        is_liked: res.is_liked,
        repost_of: { ...post.repost_of, likes_count: res.likes_count },
      });
    } else {
      onUpdate({ ...post, is_liked: res.is_liked, likes_count: res.likes_count });
    }
  };

  const handleRepost = async () => {
    const res = await apiFetch<{ is_reposted: boolean; reposts_count: number }>(
      `/social/posts/${targetId}/repost/`,
      { method: "POST" }
    );
    if (post.repost_of) {
      onUpdate({
        ...post,
        is_reposted: res.is_reposted,
        repost_of: { ...post.repost_of, reposts_count: res.reposts_count },
      });
    } else {
      onUpdate({ ...post, is_reposted: res.is_reposted, reposts_count: res.reposts_count });
    }
  };

  const handleBookmark = async () => {
    const res = await apiFetch<{ is_bookmarked: boolean; bookmarks_count: number }>(
      `/social/posts/${targetId}/bookmark/`,
      { method: "POST" }
    );
    onUpdate({ ...post, is_bookmarked: res.is_bookmarked, bookmarks_count: res.bookmarks_count });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/posts/${targetId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleDelete = async () => {
    await apiFetch(`/social/posts/${post.id}/`, { method: "DELETE" });
    onDelete?.(post.id);
  };

  const canDelete =
    post.is_owner || user?.role === "ADMIN" || user?.role === "MODERATOR";

  return (
    <article className="rounded-xl border border-ttu-border bg-white p-4 transition-colors hover:border-ttu-green/35">
      {isPureRepost && (
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ttu-muted">
          <Repeat2 className="h-3.5 w-3.5 text-ttu-green" />
          <span>Reposted by @{post.author.username}</span>
        </div>
      )}

      <div className="flex items-start gap-3">
        <Link to={display.author.username ? `/users/${display.author.username}` : "#"} className="shrink-0">
          {display.author.avatar_url ? (
            <img
              src={display.author.avatar_url}
              alt={display.author.full_name}
              className="h-10 w-10 rounded-full object-cover ring-1 ring-ttu-border"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ttu-greenSoft text-xs font-bold text-ttu-greenDark">
              {display.author.full_name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Link
                to={display.author.username ? `/users/${display.author.username}` : "#"}
                className="font-semibold text-ttu-ink hover:underline"
              >
                {display.author.full_name}
              </Link>
              {display.author.is_lecturer_verified && (
                <StatusBadge variant="blue">Verified Lecturer</StatusBadge>
              )}
              {display.post_type === "ANNOUNCEMENT" && (
                <StatusBadge variant="gold">Announcement</StatusBadge>
              )}
              <span className="text-ttu-muted">@{display.author.username}</span>
              <span className="text-ttu-muted">•</span>
              <Link to={`/posts/${display.id}`} className="text-ttu-muted hover:underline">
                {new Date(display.created_at).toLocaleString()}
              </Link>
            </div>

            {canDelete && (
              <button
                type="button"
                onClick={() => void handleDelete()}
                title="Delete post"
                className="rounded-md p-1 text-ttu-muted hover:bg-red-50 hover:text-ttu-red"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {display.content && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ttu-ink">
              {renderRichContent(display.content)}
            </p>
          )}

          {display.code_snippet && (
            <div className="mt-2.5 overflow-hidden rounded-lg border border-ttu-border bg-[#18231D] text-white">
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-1 text-[11px] text-white/70">
                <span>{display.code_language || "code"}</span>
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
                <code>{display.code_snippet}</code>
              </pre>
            </div>
          )}

          {display.link_url && (
            <a
              href={display.link_url}
              target="_blank"
              rel="noreferrer"
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-ttu-border bg-ttu-canvas px-3 py-1.5 text-xs font-medium text-ttu-blueDark hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="max-w-xs truncate">{display.link_url}</span>
            </a>
          )}

          {display.attachments.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {display.attachments.map((att) => (
                <a key={att.id} href={att.image_url} target="_blank" rel="noreferrer">
                  <img
                    src={att.image_url}
                    alt={att.caption || "Post attachment"}
                    className="max-h-72 w-full rounded-lg border border-ttu-border object-cover"
                  />
                </a>
              ))}
            </div>
          )}

          {!isPureRepost && post.quoted_post && (
            <Link
              to={`/posts/${post.quoted_post.id}`}
              className="mt-3 block rounded-lg border border-ttu-border bg-ttu-canvas p-3 hover:border-ttu-blue/40"
            >
              <div className="text-xs font-semibold text-ttu-ink">
                {post.quoted_post.author.full_name}{" "}
                <span className="font-normal text-ttu-muted">@{post.quoted_post.author.username}</span>
              </div>
              <p className="mt-1 line-clamp-3 text-xs text-ttu-muted">
                {post.quoted_post.content || post.quoted_post.code_snippet}
              </p>
            </Link>
          )}

          {/* Action Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ttu-border pt-2.5 text-xs text-ttu-muted">
            <Link
              to={`/posts/${targetId}`}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-ttu-canvas hover:text-ttu-blueDark"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{display.replies_count}</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleRepost()}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-ttu-canvas ${
                post.is_reposted ? "font-semibold text-ttu-greenDark" : ""
              }`}
            >
              <Repeat2 className="h-3.5 w-3.5" />
              <span>{display.reposts_count}</span>
            </button>

            {onQuote && (
              <button
                type="button"
                onClick={() => onQuote(post)}
                title="Quote repost"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-ttu-canvas hover:text-ttu-blueDark"
              >
                <Quote className="h-3.5 w-3.5" />
                <span>Quote</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleLike()}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-ttu-canvas ${
                post.is_liked ? "font-semibold text-ttu-red" : ""
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${post.is_liked ? "fill-current" : ""}`} />
              <span>{display.likes_count}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleBookmark()}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-ttu-canvas ${
                post.is_bookmarked ? "font-semibold text-ttu-blueDark" : ""
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${post.is_bookmarked ? "fill-current" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-ttu-canvas hover:text-ttu-ink"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{copied ? "Copied!" : "Share"}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
