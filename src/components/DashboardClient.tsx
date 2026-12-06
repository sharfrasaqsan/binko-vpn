"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, getDocs, query, where } from "firebase/firestore";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  LayoutDashboard,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Wifi,
  X,
} from "lucide-react";
import { getFirebaseDb } from "@/lib/firebase/client";
import { cn } from "@/lib/cn";
import { useAuth } from "@/context/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import SubscriptionCard from "@/components/SubscriptionCard";
import OrdersSection from "@/components/OrdersSection";
import type { EnrichedSubscription } from "@/app/api/subscriptions/me/route";
import type { FirestoreTimestamp, Order } from "@/types";

function toOrderMillis(ts: FirestoreTimestamp | Date | null | undefined): number {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (typeof ts === "string") return Date.parse(ts) || 0;
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === "object" && "toDate" in ts && typeof ts.toDate === "function") {
    return ts.toDate().getTime();
  }
  if (typeof ts === "object" && "seconds" in ts && typeof ts.seconds === "number") {
    return ts.seconds * 1000;
  }
  return 0;
}

type DashboardTab = "overview" | "vpns" | "invoices";

function DashboardInner() {
  const router = useRouter();
  const { user, profile, isAdmin, getIdToken } = useAuth();
  const [subscriptions, setSubscriptions] = useState<EnrichedSubscription[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({ message, type });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 3000);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isAdmin) {
      router.replace("/admin");
    }
  }, [isAdmin, router]);

  useEffect(() => {
    if (!user || isAdmin) return;
    let cancelled = false;

    async function load() {
      try {
        const token = await getIdToken();
        if (!token) {
          throw new Error("Authentication token unavailable.");
        }

        const db = getFirebaseDb();
        const [subRes, orderSnap] = await Promise.all([
          fetch("/api/subscriptions/me", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          getDocs(
            query(collection(db, "orders"), where("userId", "==", user!.uid))
          ),
        ]);

        if (!subRes.ok) {
          const body = await subRes.json().catch(() => ({}));
          throw new Error(body.error || "Failed to load subscriptions.");
        }

        const subData = await subRes.json();
        const loadedSubs: EnrichedSubscription[] = Array.isArray(
          subData.subscriptions
        )
          ? subData.subscriptions
          : [];

        const loadedOrders: Order[] = orderSnap.docs.map((doc) => ({
          ...(doc.data() as Omit<Order, "id">),
          id: doc.id,
        }));

        loadedOrders.sort(
          (a, b) => toOrderMillis(b.createdAt) - toOrderMillis(a.createdAt)
        );

        if (!cancelled) {
          setSubscriptions(loadedSubs);
          setOrders(loadedOrders);
          setError(null);
          setLastSyncedAt(
            new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin, getIdToken, refreshKey]);

  if (isAdmin) {
    return (
      <div className="flex min-h-[55vh] w-full flex-1 flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
        <p className="font-mono-num text-xs tracking-[0.06em] text-[var(--text-muted)]">
          REDIRECTING TO ADMIN CONSOLE...
        </p>
      </div>
    );
  }

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard`, "success");
    } catch {
      showToast(`Failed to copy ${label}`, "error");
    }
  };

  const activeCount = subscriptions.filter((s) => s.status === "active").length;
  const pendingOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "processing"
  );
  const displayName =
    profile?.displayName || user?.email?.split("@")[0] || "Operator";

  const showVpns = activeTab === "overview" || activeTab === "vpns";
  const showInvoices = activeTab === "overview" || activeTab === "invoices";

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Compact Operational Header */}
      <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {activeCount} Active {activeCount === 1 ? "Plan" : "Plans"}
            </span>
            {pendingOrders.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                <Clock className="h-3 w-3" />
                {pendingOrders.length} Pending{" "}
                {pendingOrders.length === 1 ? "Order" : "Orders"}
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Welcome back, {displayName}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Manage your active VPN tunnels, data telemetry, and bank transfer invoices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {lastSyncedAt && (
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              Last synced {lastSyncedAt}
            </span>
          )}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5 text-[var(--accent)]",
                (refreshing || loading) && "animate-spin"
              )}
            />
            {refreshing ? "Syncing..." : "Refresh Telemetry"}
          </button>
        </div>
      </header>

      {/* Mobile Tab Switcher */}
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 lg:hidden">
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "vpns", label: `My VPNs (${subscriptions.length})` },
            { id: "invoices", label: `Orders (${orders.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              activeTab === tab.id
                ? "bg-emerald-500 text-zinc-950"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[248px_1fr]">
        {/* Left Sidebar */}
        <aside className="hidden space-y-4 lg:block">
          <nav
            aria-label="Dashboard sections"
            className="space-y-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2"
          >
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                activeTab === "overview"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              Overview
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("vpns")}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                activeTab === "vpns"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Wifi className="h-4 w-4" />
                My VPNs
              </span>
              <span className="font-mono-num text-xs">
                {subscriptions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("invoices")}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                activeTab === "invoices"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <CreditCard className="h-4 w-4" />
                Invoices & Orders
              </span>
              <span className="font-mono-num text-xs">{orders.length}</span>
            </button>

            {isAdmin && (
              <Link
                href="/admin"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-amber-600 transition-colors hover:bg-amber-500/10 dark:text-amber-400"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Console
              </Link>
            )}
          </nav>

          {/* Account Overview Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Account Overview
            </h2>
            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-[var(--text-muted)]">Email</span>
                <p className="truncate font-medium text-[var(--text-primary)]">
                  {user?.email || "—"}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                <span className="text-[var(--text-muted)]">Role</span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase text-[var(--text-primary)]">
                  {profile?.role || "customer"}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Links Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Quick Links
            </h2>
            <div className="space-y-2 text-xs font-medium">
              {!isAdmin && (
                <Link
                  href="/pricing"
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                >
                  <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Buy New VPN Plan
                </Link>
              )}
              <Link
                href="/guide"
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                Setup Guide
              </Link>
              <a
                href="https://wa.me/94770000000"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[var(--accent)]" />
                WhatsApp Support
              </a>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 space-y-8">
          {isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
              <span>
                <strong>Management Account:</strong> Admin accounts are for
                management only and cannot purchase VPN plans.
              </span>
              <Link
                href="/admin"
                className="font-mono-num rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-semibold hover:bg-amber-500/25"
              >
                Open Admin Console →
              </Link>
            </div>
          )}

          {error && (
            <div className="rounded-xl border-l-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Loading Skeletons */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="space-y-2">
                      <div className="h-4 w-24 rounded bg-[var(--bg-inset)]" />
                      <div className="h-6 w-48 rounded bg-[var(--bg-inset)]" />
                    </div>
                    <div className="h-9 w-28 rounded-xl bg-[var(--bg-inset)]" />
                  </div>
                  <div className="h-28 rounded-xl bg-[var(--bg-inset)]" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Subscriptions Section */}
              {showVpns && (
                <section aria-labelledby="subscriptions-heading">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-[var(--accent)]" />
                      <h2
                        id="subscriptions-heading"
                        className="font-display text-lg font-bold text-[var(--text-primary)]"
                      >
                        Active VPN Tunnels
                      </h2>
                    </div>
                    {!isAdmin && (
                      <Link
                        href="/pricing"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        New Plan
                      </Link>
                    )}
                  </div>

                  {subscriptions.length === 0 ? (
                    <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                      <div className="bg-tech-grid pointer-events-none absolute inset-0" />
                      <div className="relative z-10 mx-auto max-w-md">
                        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-[var(--accent)]">
                          <Shield className="h-6 w-6" />
                        </div>
                        <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                          No Active VPN Subscriptions
                        </h3>
                        <p className="mt-2 text-sm text-[var(--text-muted)]">
                          Deploy your high-speed Singapore VLESS tunnel in minutes.
                          Select a package to get started.
                        </p>

                        {pendingOrders.length > 0 && (
                          <div className="mt-5 rounded-xl border-l-2 border-amber-500 bg-amber-500/10 p-3.5 text-left text-xs text-amber-800 dark:text-amber-300">
                            <p className="font-semibold">
                              Pending Bank Transfer Detected
                            </p>
                            <p className="mt-1 opacity-90">
                              We are reviewing your payment slip for{" "}
                              <span className="font-semibold">
                                {pendingOrders[0].packageSnapshot?.name ||
                                  "your VPN plan"}
                              </span>
                              . Your tunnel will activate here automatically once
                              approved.
                            </p>
                          </div>
                        )}

                        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                          <Link
                            href="/pricing"
                            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
                          >
                            Browse VPN Plans
                          </Link>
                          <Link
                            href="/guide"
                            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
                          >
                            Read Setup Guide
                          </Link>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {subscriptions.map((sub) => (
                        <SubscriptionCard
                          key={sub.id}
                          subscription={sub}
                          onCopy={handleCopy}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Orders & Invoices Section */}
              {showInvoices && (
                <section aria-labelledby="orders-heading">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-[var(--accent)]" />
                      <h2
                        id="orders-heading"
                        className="font-display text-lg font-bold text-[var(--text-primary)]"
                      >
                        Order & Invoice History
                      </h2>
                    </div>
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      {orders.length} total
                    </span>
                  </div>
                  <OrdersSection orders={orders} />
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Auto-dismissing Tailwind Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-xl backdrop-blur-md",
            toast.type === "success"
              ? "border-emerald-500/40 bg-zinc-950/95 text-emerald-400"
              : "border-red-500/40 bg-zinc-950/95 text-red-400"
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-0.5 text-zinc-400 hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function DashboardClient() {
  return (
    <ProtectedRoute>
      <DashboardInner />
    </ProtectedRoute>
  );
}
