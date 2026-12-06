import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import AdminClient from "@/components/AdminClient";

export const metadata: Metadata = {
  title: "Admin Console",
  description:
    "Binko VPN order verification, subscription, and package management.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[55vh] flex-1 items-center justify-center px-4">
          <div className="flex items-center gap-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3 text-sm text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
            <span>Loading admin console...</span>
          </div>
        </div>
      }
    >
      <AdminClient />
    </Suspense>
  );
}
