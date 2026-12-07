import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiFetch, extractErrorMessage } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ detail: string }>("/auth/password-reset/confirm/", {
        method: "POST",
        skipAuthRefresh: true,
        body: JSON.stringify({
          token,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      setSuccess(res.detail);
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
        <h1 className="mt-6 text-xl font-bold text-ttu-ink">Set a new password</h1>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
            {error}
          </div>
        )}
        {success ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-ttu-green/30 bg-ttu-greenSoft px-3 py-2 text-xs text-ttu-greenDark">
              {success}
            </div>
            <Link
              to="/login"
              className="block w-full rounded-lg bg-ttu-green px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-ttu-greenDark"
            >
              Sign in with new password
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-ttu-ink">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ttu-ink">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ttu-ink">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ttu-border px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-ttu-green px-4 py-2.5 text-sm font-semibold text-white hover:bg-ttu-greenDark disabled:opacity-60"
            >
              {submitting ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
