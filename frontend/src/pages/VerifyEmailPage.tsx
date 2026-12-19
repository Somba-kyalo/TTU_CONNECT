import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, MailCheck } from "lucide-react";
import { apiFetch, extractErrorMessage } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") || "";

  const [token, setToken] = useState(initialToken);
  const [resendEmail, setResendEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "verifying" | "verified" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const verify = async (rawToken: string) => {
    setStatus("verifying");
    setMessage(null);
    try {
      const res = await apiFetch<{ detail: string }>("/auth/verify-email/", {
        method: "POST",
        skipAuthRefresh: true,
        skipAuthorization: true,
        body: JSON.stringify({ token: rawToken }),
      });
      setStatus("verified");
      setMessage(res.detail);
    } catch (err) {
      setStatus("error");
      setMessage(extractErrorMessage(err, "Email verification failed."));
    }
  };

  useEffect(() => {
    if (initialToken) {
      void verify(initialToken);
    }
  }, [initialToken]);

  const handleManualVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (token.trim()) void verify(token.trim());
  };

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResendMessage(null);
    try {
      const res = await apiFetch<{ detail: string }>(
        "/auth/resend-verification/",
        {
          method: "POST",
          skipAuthRefresh: true,
          skipAuthorization: true,
          body: JSON.stringify({ email: resendEmail }),
        },
      );
      setResendMessage(res.detail);
    } catch (err) {
      setResendMessage(extractErrorMessage(err, "Unable to resend verification email."));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ttu-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-ttu-border bg-white p-6 sm:p-8">
        <Link to="/" className="inline-block">
          <BrandLogo />
        </Link>

        <h1 className="mt-6 text-xl font-bold text-ttu-ink">University Email Verification</h1>

        {status === "verifying" && (
          <div className="mt-4 rounded-lg border border-ttu-border bg-ttu-canvas p-4 text-sm text-ttu-muted">
            Verifying your email token...
          </div>
        )}

        {status === "verified" && (
          <div className="mt-4 space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-ttu-green/30 bg-ttu-greenSoft p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ttu-greenDark" />
              <div className="text-sm text-ttu-ink">{message}</div>
            </div>
            <Link
              to="/login"
              className="block w-full rounded-lg bg-ttu-green px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-ttu-greenDark"
            >
              Continue to Sign in
            </Link>
          </div>
        )}

        {status !== "verified" && (
          <>
            {status === "error" && message && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
                {message}
              </div>
            )}

            <form onSubmit={handleManualVerify} className="mt-5 space-y-3">
              <label className="block text-xs font-medium text-ttu-ink">Verification Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste token from your verification email"
                className="w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ttu-green px-4 py-2 text-sm font-semibold text-white hover:bg-ttu-greenDark"
              >
                <MailCheck className="h-4 w-4" />
                Verify Email
              </button>
            </form>

            <div className="mt-6 border-t border-ttu-border pt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ttu-muted">
                Need a fresh link?
              </h2>
              <form onSubmit={handleResend} className="mt-2 flex gap-2">
                <input
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="you@students.ttu.ac.ke"
                  className="flex-1 rounded-lg border border-ttu-border px-3 py-2 text-xs outline-none focus:border-ttu-blue"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-ttu-blue/40 bg-ttu-blueSoft px-3 py-2 text-xs font-semibold text-ttu-blueDark hover:bg-ttu-blue/15"
                >
                  Resend
                </button>
              </form>
              {resendMessage && <p className="mt-2 text-xs text-ttu-muted">{resendMessage}</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
