"use client";

import { useEffect, useState } from "react";
import {
  CalendarPlus,
  HardDrive,
  Loader2,
  Power,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { FirestoreTimestamp, Subscription } from "@/types";

interface AdminSubscriptionsTabProps {
  subscriptions: Subscription[];
  userEmailMap?: Record<string, string>;
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

interface PendingConfirmAction {
  sub: Subscription;
  title: string;
  description: string;
  confirmLabel: string;
  tone: "emerald" | "amber" | "red";
  payload: Record<string, unknown>;
  successMsg: string;
}

const MS_PER_DAY = 86_400_000;

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

function formatExpiryInfo(
  value: FirestoreTimestamp | undefined,
  nowMs: number
): { date: string; remaining: string; expired: boolean } {
  const ms = toMillis(value);
  if (!ms) return { date: "—", remaining: "No expiry", expired: false };
  const date = new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const diff = ms - nowMs;
  if (diff <= 0) return { date, remaining: "Expired", expired: true };
  const days = Math.ceil(diff / MS_PER_DAY);
  return { date, remaining: `${days}d left`, expired: false };
}

export default function AdminSubscriptionsTab({
  subscriptions,
  userEmailMap = {},
  getIdToken,
  onRefresh,
  onToast,
}: AdminSubscriptionsTabProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [busySubId, setBusySubId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] =
    useState<PendingConfirmAction | null>(null);
  const [nowMs] = useState(() => Date.now());

  useBodyScrollLock(Boolean(confirmAction));

  useEffect(() => {
    if (!confirmAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busySubId) {
        setConfirmAction(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmAction, busySubId]);

  const filtered = subscriptions.filter((sub) => {
    if (statusFilter === "active" && sub.status !== "active") return false;
    if (statusFilter === "inactive" && sub.status === "active") return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    const userEmail = (userEmailMap[sub.userId] || "").toLowerCase();
    return (
      userEmail.includes(q) ||
      sub.xuiClientEmail.toLowerCase().includes(q) ||
      sub.packageName.toLowerCase().includes(q) ||
      sub.userId.toLowerCase().includes(q)
    );
  });

  const runAction = async (
    subId: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    if (busySubId) return;
    setBusySubId(subId);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/subscriptions/${subId}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Action failed.");
      }
      setConfirmAction(null);
      onToast(successMsg);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusySubId(null);
    }
  };

  const openConfirm = (
    sub: Subscription,
    type: "toggle" | "days" | "gb" | "reset"
  ) => {
    const isActive = sub.status === "active";
    const ownerLabel = userEmailMap[sub.userId] || sub.xuiClientEmail;

    if (type === "toggle") {
      setConfirmAction({
        sub,
        title: isActive ? "Pause VPN Access" : "Activate VPN Access",
        description: `${
          isActive ? "Pause" : "Re-activate"
        } VPN connection for ${ownerLabel}?`,
        confirmLabel: isActive ? "Pause VPN" : "Activate VPN",
        tone: isActive ? "amber" : "emerald",
        payload: { action: "toggleEnable", enable: !isActive },
        successMsg: isActive ? "VPN paused." : "VPN activated.",
      });
    } else if (type === "days") {
      setConfirmAction({
        sub,
        title: "Add +30 Days",
        description: `Extend expiry date by 30 days for ${ownerLabel} (${sub.packageName})?`,
        confirmLabel: "Add +30 Days",
        tone: "emerald",
        payload: { action: "extendDays", days: 30 },
        successMsg: "Added 30 days to expiry.",
      });
    } else if (type === "gb") {
      setConfirmAction({
        sub,
        title: "Add +50 GB Data",
        description: `Add 50 GB extra data quota for ${ownerLabel}?`,
        confirmLabel: "Add +50 GB",
        tone: "emerald",
        payload: { action: "addGB", gb: 50 },
        successMsg: "Added 50 GB data quota.",
      });
    } else {
      setConfirmAction({
        sub,
        title: "Reset Data Usage to 0 GB",
        description: `Reset used traffic back to 0 GB for ${ownerLabel}?`,
        confirmLabel: "Reset Usage",
        tone: "red",
        payload: { action: "resetTraffic" },
        successMsg: "Usage counter reset to 0 GB.",
      });
    }
  };

  const activeCount = subscriptions.filter((s) => s.status === "active").length;
  const inactiveCount = subscriptions.length - activeCount;

  return (
    <div className="space-y-4">
      {/* Toolbar: Status Filter + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-fit flex-wrap items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {(
            [
              { key: "all", label: `All (${subscriptions.length})` },
              { key: "active", label: `Active (${activeCount})` },
              { key: "inactive", label: `Expired / Paused (${inactiveCount})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={cn(
                "rounded-sm px-3 py-1.5 font-mono-num text-xs font-semibold transition-colors",
                statusFilter === item.key
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer email, VPN ID, or plan..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-md border-l-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="rounded p-1 hover:bg-red-500/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No VPN subscriptions match your filter.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Plan & Limit</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((sub) => {
                    const isBusy = busySubId === sub.id;
                    const isActive = sub.status === "active";
                    const userEmail = userEmailMap[sub.userId];
                    const expiry = formatExpiryInfo(sub.expiresAt, nowMs);

                    return (
                      <tr
                        key={sub.id}
                        className="transition-colors hover:bg-[var(--bg-inset)]/60"
                      >
                        <td className="px-4 py-3 align-top">
                          <p className="font-medium text-[var(--text-primary)]">
                            {userEmail || sub.userId}
                          </p>
                          <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                            VPN ID: {sub.xuiClientEmail}
                          </p>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <p className="font-semibold text-[var(--text-primary)]">
                            {sub.packageName}
                          </p>
                          <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                            {sub.gbLimit === 0
                              ? "Unlimited data"
                              : `${sub.gbLimit} GB limit`}
                          </p>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider",
                              isActive
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : sub.status === "expired"
                                ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
                                : "border-zinc-500/30 bg-zinc-500/10 text-[var(--text-muted)]"
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                isActive
                                  ? "bg-emerald-500"
                                  : sub.status === "expired"
                                  ? "bg-red-500"
                                  : "bg-zinc-500"
                              )}
                            />
                            {sub.status}
                          </span>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <p className="font-mono-num text-xs font-medium text-[var(--text-primary)]">
                            {expiry.date}
                          </p>
                          <p
                            className={cn(
                              "mt-0.5 font-mono-num text-xs",
                              expiry.expired
                                ? "text-red-500"
                                : "text-[var(--text-muted)]"
                            )}
                          >
                            {expiry.remaining}
                          </p>
                        </td>

                        <td className="px-4 py-3 text-right align-top">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(busySubId)}
                              onClick={() => openConfirm(sub, "toggle")}
                              className={cn(
                                "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50",
                                isActive
                                  ? "border-amber-500/30 bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-400"
                                  : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                              )}
                            >
                              <Power className="h-3.5 w-3.5" />
                              {isActive ? "Pause" : "Activate"}
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(busySubId)}
                              onClick={() => openConfirm(sub, "days")}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
                            >
                              <CalendarPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                              +30 Days
                            </button>

                            {sub.gbLimit > 0 && (
                              <button
                                type="button"
                                disabled={Boolean(busySubId)}
                                onClick={() => openConfirm(sub, "gb")}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
                              >
                                <HardDrive className="h-3.5 w-3.5 text-[var(--accent)]" />
                                +50 GB
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={Boolean(busySubId)}
                              onClick={() => openConfirm(sub, "reset")}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-red-500/40 hover:text-red-500 disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                              Reset Usage
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((sub) => {
              const isActive = sub.status === "active";
              const userEmail = userEmailMap[sub.userId];
              const expiry = formatExpiryInfo(sub.expiresAt, nowMs);

              return (
                <div
                  key={sub.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[var(--text-primary)]">
                        {sub.packageName}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[var(--text-primary)]">
                        {userEmail || sub.userId}
                      </p>
                      <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                        VPN ID: {sub.xuiClientEmail}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase",
                        isActive
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          isActive ? "bg-emerald-500" : "bg-red-500"
                        )}
                      />
                      {sub.status}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 font-mono-num text-xs text-[var(--text-muted)]">
                    <span>
                      {sub.gbLimit === 0 ? "Unlimited" : `${sub.gbLimit} GB`}
                    </span>
                    <span>
                      {expiry.date} ({expiry.remaining})
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busySubId)}
                      onClick={() => openConfirm(sub, "toggle")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {isActive ? "Pause" : "Activate"}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busySubId)}
                      onClick={() => openConfirm(sub, "days")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                      +30 Days
                    </button>
                    {sub.gbLimit > 0 && (
                      <button
                        type="button"
                        disabled={Boolean(busySubId)}
                        onClick={() => openConfirm(sub, "gb")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        <HardDrive className="h-3.5 w-3.5 text-[var(--accent)]" />
                        +50 GB
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={Boolean(busySubId)}
                      onClick={() => openConfirm(sub, "reset")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-muted)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset Usage
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sub-confirm-title"
          onClick={() => !busySubId && setConfirmAction(null)}
        >
          <div
            className="w-full max-w-sm rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <h2
                id="sub-confirm-title"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                {confirmAction.title}
              </h2>
              <button
                type="button"
                disabled={Boolean(busySubId)}
                onClick={() => setConfirmAction(null)}
                aria-label="Close confirmation dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-5 text-sm text-[var(--text-muted)]">
              {confirmAction.description}
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={Boolean(busySubId)}
                onClick={() => setConfirmAction(null)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busySubId)}
                onClick={() =>
                  void runAction(
                    confirmAction.sub.id,
                    confirmAction.payload,
                    confirmAction.successMsg
                  )
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50",
                  confirmAction.tone === "red"
                    ? "bg-red-500 text-white hover:bg-red-600"
                    : confirmAction.tone === "amber"
                    ? "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                    : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                )}
              >
                {busySubId === confirmAction.sub.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
