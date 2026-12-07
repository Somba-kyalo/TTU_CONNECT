import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Mail } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";
import type { AccountTrack } from "../types/api";

export function RegisterPage() {
  const [accountType, setAccountType] = useState<AccountTrack>("STUDENT");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ email: string }>("/auth/register/", {
        method: "POST",
        skipAuthRefresh: true,
        body: JSON.stringify({
          university_code: "TTU",
          account_type: accountType,
          full_name: fullName,
          username,
          email,
          password,
          confirm_password: confirmPassword,
        }),
      });
      setSuccessEmail(res.email);
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ttu-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-ttu-border bg-white p-6 sm:p-8">
        <Link to="/" className="inline-block">
          <BrandLogo />
        </Link>

        {successEmail ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-ttu-green/30 bg-ttu-greenSoft p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ttu-greenDark" />
              <div>
                <h2 className="text-sm font-semibold text-ttu-ink">Verify your university email</h2>
                <p className="mt-1 text-xs leading-relaxed text-ttu-muted">
                  We sent a verification link to <span className="font-semibold text-ttu-ink">{successEmail}</span>.
                  Open that link (or inspect the development console email output) to activate your account.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                to="/verify-email"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-ttu-green px-4 py-2 text-sm font-semibold text-white hover:bg-ttu-greenDark"
              >
                <Mail className="h-4 w-4" />
                Enter verification token
              </Link>
              <Link
                to="/login"
                className="inline-flex flex-1 items-center justify-center rounded-lg border border-ttu-border px-4 py-2 text-sm font-medium text-ttu-ink hover:bg-ttu-canvas"
              >
                Go to Sign in
              </Link>
            </div>
          </div>
        ) : (
          <>
            <h1 className="mt-6 text-xl font-bold text-ttu-ink">Create your TTU CONNECT account</h1>
            <p className="mt-1 text-xs text-ttu-muted">
              Registration is restricted to official Taita Taveta University email addresses.
            </p>

            {/* Account Track Toggle */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-lg border border-ttu-border bg-ttu-canvas p-1">
              <button
                type="button"
                onClick={() => setAccountType("STUDENT")}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  accountType === "STUDENT"
                    ? "bg-white text-ttu-greenDark ring-1 ring-ttu-border"
                    : "text-ttu-muted hover:text-ttu-ink"
                }`}
              >
                Student (@students.ttu.ac.ke)
              </button>
              <button
                type="button"
                onClick={() => setAccountType("LECTURER")}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  accountType === "LECTURER"
                    ? "bg-white text-ttu-blueDark ring-1 ring-ttu-border"
                    : "text-ttu-muted hover:text-ttu-ink"
                }`}
              >
                Lecturer (@ttu.ac.ke)
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-ttu-ink">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Samuel Kyalo"
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ttu-ink">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., samuel_ttu"
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                />
                <p className="mt-1 text-[11px] text-ttu-muted">
                  3–30 lowercase letters, numbers, or underscores.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-ttu-ink">University Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    accountType === "STUDENT" ? "name@students.ttu.ac.ke" : "name@ttu.ac.ke"
                  }
                  className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-ttu-ink">Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ttu-ink">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
                  />
                </div>
              </div>

              {accountType === "LECTURER" && (
                <div className="rounded-lg border border-ttu-blue/25 bg-ttu-blueSoft px-3 py-2 text-xs text-ttu-blueDark">
                  Lecturer accounts start with standard access until an Administrator verifies your staff credentials.
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-ttu-green px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ttu-greenDark disabled:opacity-60"
              >
                {submitting ? "Creating account..." : "Create Account"}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-ttu-muted">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-ttu-blueDark hover:underline">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
