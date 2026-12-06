"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Package,
  RefreshCw,
  ShieldCheck,
  Users,
  Wifi,
  X,
} from "lucide-react";
import AdminBankTab from "@/components/AdminBankTab";
import AdminOrdersTab from "@/components/AdminOrdersTab";
import AdminPlansTab from "@/components/AdminPlansTab";
import AdminRoute from "@/components/AdminRoute";
import AdminSubscriptionsTab from "@/components/AdminSubscriptionsTab";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { getFirebaseDb } from "@/lib/firebase/client";
import type {
  BankDetails,
  FirestoreTimestamp,
  Order,
  Subscription,
  UserProfile,
  VpnPackage,
} from "@/types";

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

function AdminInner() {
  const { isAdmin, getIdToken } = useAuth();
  const [tab, setTab] = useState<0 | 1 | 2 | 3>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [packages, setPackages] = useState<VpnPackage[]>([]);
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);
  const [usersCount, setUsersCount] = useState<number>(0);
  const [userEmailMap, setUserEmailMap] = useState<Record<string, string>>({});

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;

    const loadAll = async () => {
      try {
        const db = getFirebaseDb();
        const [ordersSnap, subsSnap, pkgsSnap, bankSnap, usersSnap] =
          await Promise.all([
            getDocs(collection(db, "orders")),
            getDocs(collection(db, "subscriptions")),
            getDocs(collection(db, "packages")),
            getDoc(doc(db, "settings", "bankDetails")),
            getDocs(collection(db, "users")),
          ]);

        if (!active) return;

        const loadedOrders: Order[] = ordersSnap.docs.map((d) => ({
          ...(d.data() as Omit<Order, "id">),
          id: d.id,
        }));
        loadedOrders.sort(
          (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
        );

        const loadedSubs: Subscription[] = subsSnap.docs.map((d) => ({
          ...(d.data() as Omit<Subscription, "id">),
          id: d.id,
        }));
        loadedSubs.sort(
          (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
        );

        const loadedPkgs: VpnPackage[] = pkgsSnap.docs.map((d) => ({
          ...(d.data() as Omit<VpnPackage, "id">),
          id: d.id,
        }));
        loadedPkgs.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

        const emailMap: Record<string, string> = {};
        for (const uDoc of usersSnap.docs) {
          const data = uDoc.data() as Partial<UserProfile>;
          if (data.email) {
            emailMap[uDoc.id] = data.email;
          }
        }
        for (const ord of loadedOrders) {
          if (ord.userId && ord.userEmail && !emailMap[ord.userId]) {
            emailMap[ord.userId] = ord.userEmail;
          }
        }

        setOrders(loadedOrders);
        setSubscriptions(loadedSubs);
        setPackages(loadedPkgs);
        setBankDetails(
          bankSnap.exists() ? (bankSnap.data() as BankDetails) : null
        );
        setUsersCount(usersSnap.size);
        setUserEmailMap(emailMap);
        setError(null);
      } catch {
        if (active) {
          setError("Failed to load admin data from Firestore.");
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadAll();
    return () => {
      active = false;
    };
  }, [isAdmin, refreshKey]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
  };

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === "pending").length,
    [orders]
  );
  const activeSubsCount = useMemo(
    () => subscriptions.filter((s) => s.status === "active").length,
    [subscriptions]
  );
  const totalApprovedRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status === "approved")
        .reduce((sum, o) => sum + (Number(o.amountLkr) || 0), 0),
    [orders]
  );

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <header className="mb-6 flex flex-col gap-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            <span className="font-mono-num text-[11px] font-semibold uppercase tracking-widest text-[var(--accent)]">
              MANAGEMENT CONSOLE
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Admin Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Approve bank transfers, manage active VPN users, and update plans or
            bank details.
          </p>
        </div>

        <button
          type="button"
          disabled={loading || refreshing}
          onClick={() => void handleRefresh()}
          className="inline-flex items-center justify-center gap-2 self-start rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            className={cn(
              "h-3.5 w-3.5 text-[var(--accent)]",
              (refreshing || loading) && "animate-spin"
            )}
          />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {/* 4-Column Summary Strip */}
      <section
        aria-label="Admin Summary"
        className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <button
          type="button"
          onClick={() => setTab(0)}
          className={cn(
            "rounded-md border bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--border-hover)]",
            pendingCount > 0
              ? "border-amber-500/40 bg-amber-500/5"
              : "border-[var(--border-subtle)]"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Pending Orders
            </span>
            <Clock
              className={cn(
                "h-4 w-4",
                pendingCount > 0
                  ? "text-amber-500"
                  : "text-[var(--text-muted)]"
              )}
            />
          </div>
          <p
            className={cn(
              "mt-2 font-mono-num text-2xl font-bold tracking-tight",
              pendingCount > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-[var(--text-primary)]"
            )}
          >
            {loading ? "—" : pendingCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab(1)}
          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--border-hover)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Active VPNs
            </span>
            <Activity className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {loading ? "—" : activeSubsCount}
          </p>
        </button>

        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Registered Users
            </span>
            <Users className="h-4 w-4 text-[var(--text-muted)]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {loading ? "—" : usersCount}
          </p>
        </div>

        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              Approved Revenue
            </span>
            <DollarSign className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {loading
              ? "—"
              : `LKR ${totalApprovedRevenue.toLocaleString("en-US")}`}
          </p>
        </div>
      </section>

      {error && (
        <div className="mb-5 rounded-md border-l-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Mobile Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mb-5 grid grid-cols-4 gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 0}
          onClick={() => setTab(0)}
          className={cn(
            "inline-flex items-center justify-center gap-1 rounded-sm px-2 py-2 text-xs font-semibold transition-colors",
            tab === 0
              ? "bg-emerald-500 text-zinc-950"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <span>Orders</span>
          {pendingCount > 0 && (
            <span className="font-mono-num text-[10px]">({pendingCount})</span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 1}
          onClick={() => setTab(1)}
          className={cn(
            "inline-flex items-center justify-center gap-1 rounded-sm px-2 py-2 text-xs font-semibold transition-colors",
            tab === 1
              ? "bg-emerald-500 text-zinc-950"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <span>VPNs</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 2}
          onClick={() => setTab(2)}
          className={cn(
            "inline-flex items-center justify-center gap-1 rounded-sm px-2 py-2 text-xs font-semibold transition-colors",
            tab === 2
              ? "bg-emerald-500 text-zinc-950"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <span>Plans</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 3}
          onClick={() => setTab(3)}
          className={cn(
            "inline-flex items-center justify-center gap-1 rounded-sm px-2 py-2 text-xs font-semibold transition-colors",
            tab === 3
              ? "bg-emerald-500 text-zinc-950"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          )}
        >
          <span>Bank</span>
        </button>
      </div>

      {/* 2-Column Admin Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[248px_1fr]">
        {/* Left Sidebar */}
        <aside className="hidden space-y-4 lg:block">
          <nav
            aria-label="Admin sections"
            className="space-y-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2"
          >
            <button
              type="button"
              onClick={() => setTab(0)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors",
                tab === 0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <CreditCard className="h-4 w-4" />
                Orders
              </span>
              {pendingCount > 0 ? (
                <span className="rounded-sm border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  {pendingCount} waiting
                </span>
              ) : (
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  {orders.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab(1)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors",
                tab === 1
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Wifi className="h-4 w-4" />
                Active VPNs
              </span>
              <span className="font-mono-num text-xs">
                {subscriptions.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab(2)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors",
                tab === 2
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Package className="h-4 w-4" />
                Plans
              </span>
              <span className="font-mono-num text-xs">{packages.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab(3)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-sm font-medium transition-colors",
                tab === 3
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Building2 className="h-4 w-4" />
                Bank Details
              </span>
            </button>
          </nav>

          {/* Sidebar Info Card */}
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              System Overview
            </h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Total Orders</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {loading ? "—" : orders.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Active Plans</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {loading
                    ? "—"
                    : packages.filter((p) => p.active).length}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                <span className="text-[var(--text-muted)]">Access Mode</span>
                <span className="rounded-sm border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-400">
                  Admin Only
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="min-w-0">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : (
            <>
              {tab === 0 && (
                <AdminOrdersTab
                  orders={orders}
                  getIdToken={getIdToken}
                  onRefresh={handleRefresh}
                  onToast={showToast}
                />
              )}
              {tab === 1 && (
                <AdminSubscriptionsTab
                  subscriptions={subscriptions}
                  userEmailMap={userEmailMap}
                  getIdToken={getIdToken}
                  onRefresh={handleRefresh}
                  onToast={showToast}
                />
              )}
              {tab === 2 && (
                <AdminPlansTab
                  packages={packages}
                  getIdToken={getIdToken}
                  onRefresh={handleRefresh}
                  onToast={showToast}
                />
              )}
              {tab === 3 && (
                <AdminBankTab
                  initialBankDetails={bankDetails}
                  onRefresh={handleRefresh}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Auto-dismissing Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-md border border-emerald-500/40 bg-zinc-950/95 px-4 py-3 text-sm font-medium text-emerald-400 shadow-xl backdrop-blur-md"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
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

export default function AdminClient() {
  return (
    <AdminRoute>
      <AdminInner />
    </AdminRoute>
  );
}
