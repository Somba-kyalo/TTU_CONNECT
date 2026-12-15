import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowBigUp, CheckCircle2, Shield } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import type { AnswerCommentItem, AnswerItem, PaginatedResponse, QuestionItem } from "../types/api";

export function QuestionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [question, setQuestion] = useState<QuestionItem | null>(null);
  const [answers, setAnswers] = useState<AnswerItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [answerBody, setAnswerBody] = useState("");
  const [answerCode, setAnswerCode] = useState("");
  const [answerLang, setAnswerLang] = useState("python");
  const [answerAnon, setAnswerAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const [qRes, aRes] = await Promise.all([
          apiFetch<QuestionItem>(`/discussions/questions/${id}/`),
          apiFetch<PaginatedResponse<AnswerItem>>(`/discussions/questions/${id}/answers/`),
        ]);
        if (!active) return;
        setQuestion(qRes);
        setAnswers(aRes.results);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setError(null);
    setSubmitting(true);
    try {
      const created = await apiFetch<AnswerItem>(`/discussions/questions/${id}/answers/`, {
        method: "POST",
        body: JSON.stringify({
          body: answerBody,
          code_snippet: answerCode,
          code_language: answerCode.trim() ? answerLang : "",
          is_anonymous: answerAnon,
        }),
      });
      setAnswers((prev) => [...prev, created]);
      setAnswerBody("");
      setAnswerCode("");
      setAnswerAnon(false);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to submit answer."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (answerId: string) => {
    const res = await apiFetch<{ is_upvoted: boolean; upvotes_count: number }>(
      `/discussions/answers/${answerId}/upvote/`,
      { method: "POST" }
    );
    setAnswers((prev) =>
      prev.map((a) =>
        a.id === answerId
          ? { ...a, is_upvoted: res.is_upvoted, upvotes_count: res.upvotes_count }
          : a
      )
    );
  };

  const handleAcceptAnswer = async (answerId: string) => {
    if (!question) return;
    await apiFetch(`/discussions/questions/${question.id}/accept-answer/`, {
      method: "POST",
      body: JSON.stringify({ answer_id: answerId }),
    });
    setQuestion({ ...question, is_resolved: true, accepted_answer: answerId });
    setAnswers((prev) =>
      prev.map((a) => ({ ...a, is_accepted: a.id === answerId }))
    );
  };

  const handleAddComment = async (answerId: string) => {
    const body = (commentDrafts[answerId] || "").trim();
    if (!body) return;
    const created = await apiFetch<AnswerCommentItem>(`/discussions/answers/${answerId}/comments/`, {
      method: "POST",
      body: JSON.stringify({ body, is_anonymous: false }),
    });
    setAnswers((prev) =>
      prev.map((a) => (a.id === answerId ? { ...a, comments: [...a.comments, created] } : a))
    );
    setCommentDrafts((prev) => ({ ...prev, [answerId]: "" }));
  };

  const canAccept = Boolean(question && (question.is_owner || user?.role === "ADMIN"));

  return (
    <AppShell title="Question & Solutions" subtitle="Academic Q&A discussion">
      <div className="space-y-5">
        <Link
          to="/qa"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ttu-blueDark hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Q&amp;A Forum
        </Link>

        {loading || !question ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            Loading question...
          </div>
        ) : (
          <>
            <article className="rounded-xl border border-ttu-border bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {question.is_resolved ? (
                  <StatusBadge variant="green">
                    <CheckCircle2 className="h-3 w-3" /> Solved
                  </StatusBadge>
                ) : (
                  <StatusBadge variant="gold">Open</StatusBadge>
                )}
                <StatusBadge variant="blue">{question.category.replace("_", " ")}</StatusBadge>
                {question.department_name && (
                  <StatusBadge variant="neutral">{question.department_name}</StatusBadge>
                )}
                {question.course_code && (
                  <StatusBadge variant="neutral">{question.course_code}</StatusBadge>
                )}
              </div>

              <h2 className="text-lg font-bold text-ttu-ink">{question.title}</h2>
              <div className="text-xs text-ttu-muted">
                Asked by{" "}
                <strong className="text-ttu-ink">
                  {question.is_anonymous ? "Anonymous Scholar" : question.author.full_name}
                </strong>{" "}
                • {new Date(question.created_at).toLocaleString()} • {question.views_count} views
              </div>

              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ttu-ink">
                {question.body}
              </p>

              {question.code_snippet && (
                <div className="overflow-hidden rounded-lg border border-ttu-border bg-[#18231D] text-white">
                  <div className="border-b border-white/10 px-3 py-1 text-[11px] text-white/70">
                    {question.code_language || "code"}
                  </div>
                  <pre className="overflow-x-auto p-3 font-mono text-xs">
                    <code>{question.code_snippet}</code>
                  </pre>
                </div>
              )}

              {question.error_trace && (
                <div className="overflow-hidden rounded-lg border border-red-200 bg-red-50">
                  <div className="border-b border-red-200 px-3 py-1 text-[11px] font-semibold text-ttu-red">
                    Error Trace
                  </div>
                  <pre className="overflow-x-auto p-3 font-mono text-xs text-ttu-red">
                    <code>{question.error_trace}</code>
                  </pre>
                </div>
              )}

              {question.attachments.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {question.attachments.map((att) => (
                    <a key={att.id} href={att.image_url} target="_blank" rel="noreferrer">
                      <img
                        src={att.image_url}
                        alt="Error screenshot"
                        className="max-h-72 w-full rounded-lg border border-ttu-border object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}
            </article>

            {/* Answers */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-ttu-muted">
                Answers ({answers.length})
              </h3>

              {answers.map((ans) => (
                <div
                  key={ans.id}
                  className={`rounded-xl border bg-white p-5 ${
                    ans.is_accepted ? "border-ttu-green ring-1 ring-ttu-green/30" : "border-ttu-border"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-ttu-ink">
                        {ans.is_anonymous ? "Anonymous Scholar" : ans.author.full_name}
                      </span>
                      {ans.author.is_lecturer_verified && (
                        <StatusBadge variant="blue">Verified Lecturer</StatusBadge>
                      )}
                      {ans.is_accepted && (
                        <StatusBadge variant="green">
                          <CheckCircle2 className="h-3 w-3" /> Accepted Answer
                        </StatusBadge>
                      )}
                      <span className="text-ttu-muted">
                        {new Date(ans.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleUpvote(ans.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          ans.is_upvoted
                            ? "border-ttu-green bg-ttu-greenSoft text-ttu-greenDark"
                            : "border-ttu-border bg-white text-ttu-ink hover:bg-ttu-canvas"
                        }`}
                      >
                        <ArrowBigUp className="h-4 w-4" />
                        <span>{ans.upvotes_count}</span>
                      </button>

                      {canAccept && !ans.is_accepted && (
                        <button
                          type="button"
                          onClick={() => void handleAcceptAnswer(ans.id)}
                          className="rounded-lg bg-ttu-green px-3 py-1 text-xs font-semibold text-white hover:bg-ttu-greenDark"
                        >
                          Accept Answer
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ttu-ink">
                    {ans.body}
                  </p>

                  {ans.code_snippet && (
                    <div className="mt-3 overflow-hidden rounded-lg border border-ttu-border bg-[#18231D] text-white">
                      <div className="border-b border-white/10 px-3 py-1 text-[11px] text-white/70">
                        {ans.code_language || "code"}
                      </div>
                      <pre className="overflow-x-auto p-3 font-mono text-xs">
                        <code>{ans.code_snippet}</code>
                      </pre>
                    </div>
                  )}

                  {/* Comments */}
                  <div className="mt-4 border-t border-ttu-border pt-3 space-y-2">
                    {ans.comments.map((c) => (
                      <div key={c.id} className="text-xs text-ttu-muted">
                        <strong className="text-ttu-ink">
                          {c.is_anonymous ? "Anonymous" : c.author.full_name}:
                        </strong>{" "}
                        {c.body}
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={commentDrafts[ans.id] || ""}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [ans.id]: e.target.value }))
                        }
                        placeholder="Add a comment on this answer..."
                        className="flex-1 rounded-lg border border-ttu-border px-3 py-1.5 text-xs outline-none focus:border-ttu-blue"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddComment(ans.id)}
                        className="rounded-lg border border-ttu-border px-3 py-1.5 text-xs font-semibold text-ttu-ink hover:bg-ttu-canvas"
                      >
                        Comment
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* Submit Answer */}
            <form
              onSubmit={handleSubmitAnswer}
              className="rounded-xl border border-ttu-border bg-white p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-ttu-ink">Your Answer</h3>
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
                  {error}
                </div>
              )}
              <textarea
                rows={4}
                required
                value={answerBody}
                onChange={(e) => setAnswerBody(e.target.value)}
                placeholder="Write a clear explanation or solution..."
                className="w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-ttu-ink">Code Solution (Optional)</label>
                  <select
                    value={answerLang}
                    onChange={(e) => setAnswerLang(e.target.value)}
                    className="rounded border border-ttu-border bg-white px-2 py-0.5 text-[11px]"
                  >
                    <option value="python">Python</option>
                    <option value="typescript">TypeScript</option>
                    <option value="javascript">JavaScript</option>
                    <option value="sql">SQL</option>
                    <option value="bash">Bash</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  value={answerCode}
                  onChange={(e) => setAnswerCode(e.target.value)}
                  placeholder="Optional code snippet..."
                  className="w-full rounded-lg border border-ttu-border p-2 font-mono text-xs outline-none focus:border-ttu-green"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ttu-ink">
                  <input
                    type="checkbox"
                    checked={answerAnon}
                    onChange={(e) => setAnswerAnon(e.target.checked)}
                    className="h-4 w-4 rounded border-ttu-border text-ttu-green"
                  />
                  <Shield className="h-3.5 w-3.5 text-ttu-blue" />
                  <span>Post answer anonymously</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-ttu-green px-5 py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark disabled:opacity-60"
                >
                  {submitting ? "Posting..." : "Post Answer"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </AppShell>
  );
}
