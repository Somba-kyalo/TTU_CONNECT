import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Eye, HelpCircle, MessageSquare, Plus, Search, Shield } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { AppShell } from "../components/AppShell";
import { StatusBadge } from "../components/StatusBadge";
import type { Course, Department, PaginatedResponse, QuestionCategory, QuestionItem } from "../types/api";

const CATEGORIES: { value: QuestionCategory; label: string }[] = [
  { value: "PROGRAMMING_ERROR", label: "Programming Error" },
  { value: "CONCEPT", label: "Concept Explanation" },
  { value: "ASSIGNMENT_HELP", label: "Coursework Guidance" },
  { value: "NETWORKING_LAB", label: "Networking & Systems" },
  { value: "EXAM_REVISION", label: "Exam & CAT Revision" },
  { value: "GENERAL", label: "General Academic" },
];

export function QAForumPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "resolved" | "unsolved">("");
  const [categoryFilter, setCategoryFilter] = useState("");

  // Ask question drawer/form
  const [showAsk, setShowAsk] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<QuestionCategory>("PROGRAMMING_ERROR");
  const [departmentId, setDepartmentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("python");
  const [errorTrace, setErrorTrace] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (categoryFilter) params.set("category", categoryFilter);

      const res = await apiFetch<PaginatedResponse<QuestionItem>>(
        `/discussions/questions/?${params.toString()}`
      );
      setQuestions(res.results);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQuestions();
  }, [statusFilter, categoryFilter]);

  useEffect(() => {
    (async () => {
      const [depts, crs] = await Promise.all([
        apiFetch<Department[]>("/academics/departments/"),
        apiFetch<Course[]>("/academics/courses/"),
      ]);
      setDepartments(depts);
      setCourses(crs);
    })();
  }, []);

  const filteredCourses = departmentId
    ? courses.filter((c) => c.department === departmentId)
    : courses;

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("body", body);
      formData.append("category", category);
      formData.append("is_anonymous", String(isAnonymous));
      if (departmentId) formData.append("department", departmentId);
      if (courseId) formData.append("course", courseId);
      if (codeSnippet.trim()) {
        formData.append("code_snippet", codeSnippet);
        formData.append("code_language", codeLanguage);
      }
      if (errorTrace.trim()) formData.append("error_trace", errorTrace);
      images.forEach((f) => formData.append("images", f));

      const created = await apiFetch<QuestionItem>("/discussions/questions/", {
        method: "POST",
        body: formData,
      });
      setQuestions((prev) => [created, ...prev]);
      setShowAsk(false);
      setTitle("");
      setBody("");
      setCodeSnippet("");
      setErrorTrace("");
      setImages([]);
      setIsAnonymous(false);
    } catch (err) {
      setFormError(extractErrorMessage(err, "Unable to post question."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Academic Q&A Knowledge Base"
      subtitle="Ask coursework questions, share programming errors, and find verified accepted solutions"
    >
      <div className="space-y-4">
        {/* Search & Ask CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadQuestions();
            }}
            className="flex flex-1 gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ttu-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search solved errors, stack traces, or concepts..."
                className="w-full rounded-lg border border-ttu-border bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-ttu-green"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-ttu-border bg-white px-3.5 py-2 text-xs font-semibold text-ttu-ink hover:bg-ttu-canvas"
            >
              Search
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShowAsk((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-ttu-green px-4 py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark"
          >
            <Plus className="h-4 w-4" />
            {showAsk ? "Close Form" : "Ask Question"}
          </button>
        </div>

        {/* Ask Question Form */}
        {showAsk && (
          <form
            onSubmit={handleAskSubmit}
            className="rounded-xl border border-ttu-green/35 bg-white p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-ttu-ink">Ask an Academic Question</h2>
            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-ttu-ink">Question Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Why does Django throw IntegrityError on unique email migration?"
                className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as QuestionCategory)}
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-2.5 py-2 text-xs"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => {
                    setDepartmentId(e.target.value);
                    setCourseId("");
                  }}
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-2.5 py-2 text-xs"
                >
                  <option value="">Optional</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Course</label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-2.5 py-2 text-xs"
                >
                  <option value="">Optional</option>
                  {filteredCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ttu-ink">
                Details (include #hashtags like #Python #Django)
              </label>
              <textarea
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Explain what you tried, expected behavior, and what happened..."
                className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-ttu-ink">Code Snippet (Optional)</label>
                  <select
                    value={codeLanguage}
                    onChange={(e) => setCodeLanguage(e.target.value)}
                    className="rounded border border-ttu-border bg-white px-2 py-0.5 text-[11px]"
                  >
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="sql">SQL</option>
                    <option value="bash">Bash</option>
                    <option value="cpp">C++</option>
                  </select>
                </div>
                <textarea
                  rows={4}
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder="Paste relevant code..."
                  className="mt-1 w-full rounded-lg border border-ttu-border p-2 font-mono text-xs outline-none focus:border-ttu-green"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ttu-ink">Error / Stack Trace (Optional)</label>
                <textarea
                  rows={4}
                  value={errorTrace}
                  onChange={(e) => setErrorTrace(e.target.value)}
                  placeholder="Paste terminal traceback or compiler error..."
                  className="mt-1 w-full rounded-lg border border-ttu-border p-2 font-mono text-xs outline-none focus:border-ttu-green"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ttu-border pt-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ttu-ink">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="h-4 w-4 rounded border-ttu-border text-ttu-green focus:ring-ttu-green"
                  />
                  <Shield className="h-3.5 w-3.5 text-ttu-blue" />
                  <span>Ask anonymously (identity hidden from peers)</span>
                </label>

                <label className="cursor-pointer rounded-md border border-ttu-border px-2.5 py-1 text-xs font-medium hover:bg-ttu-canvas">
                  Attach error screenshots ({images.length}/4)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => setImages(Array.from(e.target.files || []).slice(0, 4))}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-ttu-green px-5 py-2 text-xs font-semibold text-white hover:bg-ttu-greenDark disabled:opacity-60"
              >
                {submitting ? "Publishing..." : "Publish Question"}
              </button>
            </div>
          </form>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-ttu-border pb-3">
          {(
            [
              ["", "All"],
              ["unsolved", "Unsolved"],
              ["resolved", "Solved"],
            ] as ["" | "resolved" | "unsolved", string][]
          ).map(([val, label]) => (
            <button
              key={val || "all"}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                statusFilter === val
                  ? "bg-ttu-green text-white"
                  : "border border-ttu-border bg-white text-ttu-muted hover:text-ttu-ink"
              }`}
            >
              {label}
            </button>
          ))}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="ml-auto rounded-lg border border-ttu-border bg-white px-3 py-1.5 text-xs"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {/* Questions List */}
        {loading ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            Loading questions...
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-xl border border-ttu-border bg-white p-8 text-center text-xs text-ttu-muted">
            No matching questions found. Ask one above to start the knowledge base!
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((q) => (
              <Link
                key={q.id}
                to={`/qa/${q.id}`}
                className="block rounded-xl border border-ttu-border bg-white p-4 transition hover:border-ttu-green/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {q.is_resolved ? (
                      <StatusBadge variant="green">
                        <CheckCircle2 className="h-3 w-3" /> Solved
                      </StatusBadge>
                    ) : (
                      <StatusBadge variant="gold">
                        <HelpCircle className="h-3 w-3" /> Open
                      </StatusBadge>
                    )}
                    <StatusBadge variant="blue">{q.category.replace("_", " ")}</StatusBadge>
                    {q.course_code && <StatusBadge variant="neutral">{q.course_code}</StatusBadge>}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-ttu-muted">
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" /> {q.answers_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {q.views_count}
                    </span>
                  </div>
                </div>

                <h3 className="mt-2 text-sm font-bold text-ttu-ink">{q.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-ttu-muted">{q.body}</p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ttu-muted">
                  <span>
                    Asked by{" "}
                    <strong className="text-ttu-ink">
                      {q.is_anonymous ? "Anonymous Scholar" : q.author.full_name}
                    </strong>
                  </span>
                  <span>{new Date(q.created_at).toLocaleString()}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
