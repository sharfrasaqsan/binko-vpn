"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, X } from "lucide-react";
import BinkoLogo from "@/components/BinkoLogo";
import { getFriendlyAuthError, useAuth } from "@/context/AuthContext";

function GoogleGlyph() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.5 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.18 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.03C.37 7.5 0 8.99 0 11.68s.37 4.18 1.03 5.5l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.14 15.3 0 12 0 7.21 0 3.04 2.82 1.03 6.18l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}

export default function LoginForm() {
  const { user, loading, signInWithEmail, signInWithGoogle, resetPassword } =
    useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget =
    searchParams.get("next") || searchParams.get("redirect") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetStatus, setResetStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [resetSending, setResetSending] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(redirectTarget);
    }
  }, [loading, user, router, redirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      router.replace(redirectTarget);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace(redirectTarget);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus(null);

    if (
      !resetEmail.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())
    ) {
      setResetStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setResetSending(true);
    try {
      await resetPassword(resetEmail);
      setResetStatus({
        type: "success",
        text: "Password reset email sent. Check your inbox (and spam folder).",
      });
    } catch (err) {
      setResetStatus({
        type: "error",
        text: getFriendlyAuthError(err),
      });
    } finally {
      setResetSending(false);
    }
  };

  return (
    <div className="grid flex-1 grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Panel (Desktop) */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 lg:flex">
        <div className="bg-tech-grid pointer-events-none absolute inset-0" />

        <div className="relative z-10">
          <BinkoLogo size={34} withWordmark showVpnBadge />
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1">
            <span className="pulse-dot" />
            <span className="font-mono-num text-[11px] font-semibold tracking-[0.06em] text-[var(--text-muted)]">
              MEMBER PORTAL
            </span>
          </div>

          <h2 className="font-display text-4xl font-bold leading-tight tracking-[-0.03em] text-[var(--text-primary)]">
            Your private Singapore tunnel, always in sight.
          </h2>

          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Monitor live GB usage, copy your subscription URL or QR code, and
            renew in seconds via LKR bank transfer.
          </p>

          <div className="space-y-2.5 pt-2">
            {[
              "VLESS + Reality Stealth",
              "Real-Time GB Telemetry",
              "Instant QR Provisioning",
            ].map((spec) => (
              <div key={spec} className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                <span className="font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                  {spec}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="font-mono-num relative z-10 text-xs text-[var(--text-muted)]">
          PORT :443 · STRICT ZERO-LOG POLICY
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
          <div className="mb-6 flex justify-center lg:hidden">
            <BinkoLogo size={30} withWordmark showVpnBadge />
          </div>

          <div className="mb-6 text-center lg:text-left">
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              Welcome Back
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Sign in to manage your Binko VPN subscription
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-[var(--danger)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-emerald-500"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-[var(--text-muted)]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetStatus(null);
                    setResetOpen(true);
                  }}
                  className="cursor-pointer text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-emerald-500"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 inline-flex cursor-pointer items-center px-3 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? "Signing in..." : "Sign In"}</span>
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
              OR
            </span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={submitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GoogleGlyph />
            <span>Continue with Google</span>
          </button>

          <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-semibold text-[var(--accent)] hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>

      {/* Password Reset Modal */}
      {resetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setResetOpen(false)}
          />
          <form
            onSubmit={handleResetSubmit}
            noValidate
            className="relative z-10 w-full max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Reset Password
              </h2>
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                aria-label="Close reset dialog"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-inset)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-[var(--text-muted)]">
              Enter your account email and we&apos;ll send you a password reset
              link.
            </p>

            {resetStatus && (
              <div
                className={`mb-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  resetStatus.type === "success"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--accent)]"
                    : "border-red-500/40 bg-red-500/10 text-[var(--danger)]"
                }`}
              >
                {resetStatus.type === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{resetStatus.text}</span>
              </div>
            )}

            <input
              type="email"
              required
              autoFocus
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              disabled={resetSending}
              placeholder="you@example.com"
              className="mb-4 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-emerald-500"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetOpen(false)}
                className="cursor-pointer rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={resetSending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {resetSending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{resetSending ? "Sending..." : "Send Reset Link"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
