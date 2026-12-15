import React, { useState } from "react";
import { Code2, ImagePlus, Link2, Megaphone, Send, X } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { PostItem, PostType } from "../types/api";

interface PostComposerProps {
  parentPostId?: string;
  quotedPost?: PostItem | null;
  placeholder?: string;
  onPostCreated: (post: PostItem) => void;
  onCancelQuote?: () => void;
}

export function PostComposer({
  parentPostId,
  quotedPost = null,
  placeholder = "Share an academic insight, coding tip, #Python question, or @mention a classmate...",
  onPostCreated,
  onCancelQuote,
}: PostComposerProps) {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<PostType>("TEXT");
  const [showCode, setShowCode] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("python");
  const [showLink, setShowLink] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAnnounce =
    !parentPostId &&
    ((user?.role === "LECTURER" && user?.profile?.is_lecturer_verified) || user?.role === "ADMIN");

  const handleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).slice(0, 4);
    setImages(selected);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      const resolvedType: PostType =
        postType === "ANNOUNCEMENT" ? "ANNOUNCEMENT" : showCode && codeSnippet.trim() ? "CODE" : "TEXT";

      formData.append("post_type", resolvedType);
      formData.append("content", content);
      if (showCode && codeSnippet.trim()) {
        formData.append("code_snippet", codeSnippet);
        formData.append("code_language", codeLanguage);
      }
      if (showLink && linkUrl.trim()) {
        formData.append("link_url", linkUrl.trim());
      }
      if (parentPostId) {
        formData.append("parent_post", parentPostId);
      }
      if (quotedPost) {
        formData.append("quoted_post", quotedPost.id);
      }
      images.forEach((img) => formData.append("images", img));

      const created = await apiFetch<PostItem>("/social/posts/", {
        method: "POST",
        body: formData,
      });

      setContent("");
      setCodeSnippet("");
      setShowCode(false);
      setLinkUrl("");
      setShowLink(false);
      setImages([]);
      setPostType("TEXT");
      onPostCreated(created);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to publish post."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-ttu-border bg-white p-4">
      {error && (
        <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
          {error}
        </div>
      )}

      <textarea
        rows={parentPostId ? 2 : 3}
        maxLength={2000}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-none rounded-lg border border-ttu-border bg-ttu-canvas/50 p-3 text-sm text-ttu-ink outline-none focus:border-ttu-green focus:bg-white"
      />

      {showCode && (
        <div className="mt-3 rounded-lg border border-ttu-border bg-ttu-canvas p-3">
          <div className="mb-2 flex items-center justify-between">
            <select
              value={codeLanguage}
              onChange={(e) => setCodeLanguage(e.target.value)}
              className="rounded-md border border-ttu-border bg-white px-2 py-1 text-xs font-medium"
            >
              <option value="python">Python</option>
              <option value="typescript">TypeScript</option>
              <option value="javascript">JavaScript</option>
              <option value="sql">SQL</option>
              <option value="bash">Bash</option>
              <option value="java">Java</option>
              <option value="cpp">C++</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setShowCode(false);
                setCodeSnippet("");
              }}
              className="text-xs text-ttu-muted hover:text-ttu-ink"
            >
              Remove code
            </button>
          </div>
          <textarea
            rows={4}
            value={codeSnippet}
            onChange={(e) => setCodeSnippet(e.target.value)}
            placeholder="Paste code snippet or terminal error..."
            className="w-full rounded-md border border-ttu-border bg-white p-2 font-mono text-xs outline-none focus:border-ttu-green"
          />
        </div>
      )}

      {showLink && (
        <div className="mt-3 flex items-center gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://docs.djangoproject.com/..."
            className="flex-1 rounded-lg border border-ttu-border px-3 py-1.5 text-xs outline-none focus:border-ttu-blue"
          />
          <button
            type="button"
            onClick={() => {
              setShowLink(false);
              setLinkUrl("");
            }}
            className="text-xs text-ttu-muted hover:text-ttu-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {images.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {images.map((file, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="flex items-center gap-1.5 rounded-md border border-ttu-border bg-ttu-canvas px-2 py-1 text-xs"
            >
              <span className="max-w-[140px] truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                className="text-ttu-muted hover:text-ttu-red"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {quotedPost && (
        <div className="mt-3 rounded-lg border border-ttu-border bg-ttu-canvas p-3 text-xs">
          <div className="flex items-center justify-between text-ttu-muted">
            <span>Quoting @{quotedPost.author.username}</span>
            {onCancelQuote && (
              <button type="button" onClick={onCancelQuote} className="hover:text-ttu-ink">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-ttu-ink">{quotedPost.content || quotedPost.code_snippet}</p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ttu-border pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink">
            <ImagePlus className="h-4 w-4 text-ttu-green" />
            <span>Image</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={handleImagesChange}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowCode((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
              showCode
                ? "bg-ttu-greenSoft text-ttu-greenDark"
                : "text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
            }`}
          >
            <Code2 className="h-4 w-4 text-ttu-blue" />
            <span>Code</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLink((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
              showLink
                ? "bg-ttu-blueSoft text-ttu-blueDark"
                : "text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>Link</span>
          </button>

          {canAnnounce && (
            <button
              type="button"
              onClick={() =>
                setPostType((prev) => (prev === "ANNOUNCEMENT" ? "TEXT" : "ANNOUNCEMENT"))
              }
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                postType === "ANNOUNCEMENT"
                  ? "bg-ttu-goldSoft text-ttu-gold"
                  : "text-ttu-muted hover:bg-ttu-canvas hover:text-ttu-ink"
              }`}
            >
              <Megaphone className="h-4 w-4" />
              <span>Announcement</span>
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-lg bg-ttu-green px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-ttu-greenDark disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{submitting ? "Posting..." : parentPostId ? "Reply" : "Post"}</span>
        </button>
      </div>
    </form>
  );
}
