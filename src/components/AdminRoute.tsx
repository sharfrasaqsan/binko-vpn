"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface AdminRouteProps {
  children: ReactNode;
}

export default function AdminRoute({ children }: AdminRouteProps) {
  const { user, profile, loading, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const next = encodeURIComponent(pathname || "/admin");
      router.replace(`/login?next=${next}`);
    }
  }, [loading, user, router, pathname]);

  if (loading || !user || !profile) {
    return (
      <div className="flex min-h-[55vh] flex-1 flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
        <p className="font-mono-num text-xs tracking-[0.06em] text-[var(--text-muted)]">
          CHECKING ADMIN PERMISSIONS...
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-16">
        <div className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-500/35 bg-red-500/10 text-[var(--danger)]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Admin Access Required
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Your account does not have administrator privileges to view this
            page.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-[#041F15]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
