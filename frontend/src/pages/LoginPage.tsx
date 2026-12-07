import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, extractErrorMessage } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === "ADMIN") {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      if (err instanceof ApiError && err.data && err.data.code === "email_not_verified") {
        setNeedsVerification(true);
      }
      setError(extractErrorMessage(err, "Unable to sign in. Check your email and password."));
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

        <h1 className="mt-6 text-xl font-bold text-ttu-ink">Sign in to TTU CONNECT</h1>
        <p className="mt-1 text-xs text-ttu-muted">
          Use your verified Taita Taveta University email and password.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-ttu-red">
            <p>{error}</p>
            {needsVerification && (
              <Link
                to="/verify-email"
                className="mt-1 inline-block font-semibold text-ttu-blueDark underline"
              >
                Verify or resend verification link
              </Link>
            )}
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
              placeholder="name@students.ttu.ac.ke"
              className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-ttu-ink">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-ttu-blueDark hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-ttu-border bg-white px-3 py-2 text-sm outline-none focus:border-ttu-green"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-ttu-green px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ttu-greenDark disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ttu-muted">
          New to TTU CONNECT?{" "}
          <Link to="/register" className="font-semibold text-ttu-blueDark hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
