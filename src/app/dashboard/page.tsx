import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import DashboardClient from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[55vh] w-full flex-1 items-center justify-center px-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-sm text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>Loading telemetry dashboard...</span>
          </div>
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
