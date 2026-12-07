import React, { useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch, extractErrorMessage } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ detail: string }>("/auth/password-reset/request/", {
        method: "POST",
        skipAuthRefresh: true,
        body: JSON.stringify({ email }),
      });
      setMessage(res.detail);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ttu-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-ttu-border bg-white p-6 sm:p-8">
        <Link to="/" className="inline-block">
          <BrandLogo />
        </Link>
        <h1 className="mt-6 text-xl font-bold text-ttu-ink">Reset your password</h1>
        <p className="mt-1 text-xs text-ttu-muted">
          Enter your university email and we will send a reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-lg border border-ttu-green/30 bg-ttu-greenSoft px-3 py-2 text-xs text-ttu-greenDark">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ttu-ink">University Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-ttu-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-ttu-greenDark disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ttu-muted">
          Remembered your password?{" "}
          <Link to="/login" className="font-semibold text-ttu-blueDark hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
