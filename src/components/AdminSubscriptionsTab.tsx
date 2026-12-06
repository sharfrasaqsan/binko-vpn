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

function formatExpiry(value: FirestoreTimestamp | undefined): string {
  let ms = 0;
  if (typeof value === "number") ms = value;
  else if (typeof value === "string") ms = Date.parse(value) || 0;
  else if (value instanceof Date) ms = value.getTime();
  else if (value && typeof value === "object" && "toDate" in value) {
    ms = value.toDate().getTime();
  }
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function AdminSubscriptionsTab({
  subscriptions,
  userEmailMap = {},
  getIdToken,
  onRefresh,
  onToast,
}: AdminSubscriptionsTabProps) {
  const [search, setSearch] = useState("");
  const [busySubId, setBusySubId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] =
    useState<PendingConfirmAction | null>(null);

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

  const openConfirm = (sub: Subscription, type: "toggle" | "days" | "gb" | "reset") => {
    const isActive = sub.status === "active";
    if (type === "toggle") {
      setConfirmAction({
        sub,
        title: isActive ? "Disable Subscription" : "Enable Subscription",
        description: `${
          isActive ? "Disable" : "Enable"
        } tunnel access for ${sub.xuiClientEmail} on 3X-UI?`,
        confirmLabel: isActive ? "Disable Tunnel" : "Enable Tunnel",
        tone: isActive ? "amber" : "emerald",
        payload: { action: "toggleEnable", enable: !isActive },
        successMsg: isActive
          ? "Subscription disabled."
          : "Subscription enabled.",
      });
    } else if (type === "days") {
      setConfirmAction({
        sub,
        title: "Extend Expiry (+30 Days)",
        description: `Add 30 days to ${sub.xuiClientEmail} (${sub.packageName})?`,
        confirmLabel: "Add +30 Days",
        tone: "emerald",
        payload: { action: "extendDays", days: 30 },
        successMsg: "Extended expiry by 30 days.",
      });
    } else if (type === "gb") {
      setConfirmAction({
        sub,
        title: "Add Data Quota (+50 GB)",
        description: `Increase data quota by 50 GB for ${sub.xuiClientEmail}?`,
        confirmLabel: "Add +50 GB",
        tone: "emerald",
        payload: { action: "addGB", gb: 50 },
        successMsg: "Added 50 GB quota.",
      });
    } else {
      setConfirmAction({
        sub,
        title: "Reset Traffic Counter",
        description: `Reset 3X-UI traffic usage counter to 0 GB for ${sub.xuiClientEmail}?`,
        confirmLabel: "Reset Traffic",
        tone: "red",
        payload: { action: "resetTraffic" },
        successMsg: "Traffic counter reset on 3X-UI.",
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by user email, xuiClientEmail, package, or UID..."
          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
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
            No subscriptions found.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Dense Table */}
          <div className="hidden overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-4 py-3">User / Client</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Quota</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((sub) => {
                    const isBusy = busySubId === sub.id;
                    const isActive = sub.status === "active";
                    const userEmail = userEmailMap[sub.userId];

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
                            {sub.xuiClientEmail}
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top font-semibold text-[var(--text-primary)]">
                          {sub.packageName}
                        </td>
                        <td className="px-4 py-3 align-top font-mono-num text-xs text-[var(--text-primary)]">
                          {sub.gbLimit === 0 ? "Unlimited" : `${sub.gbLimit} GB`}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider",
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
                        <td className="px-4 py-3 align-top font-mono-num text-xs text-[var(--text-muted)]">
                          {formatExpiry(sub.expiresAt)}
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
                              {isActive ? "Toggle Off" : "Toggle On"}
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(busySubId)}
                              onClick={() => openConfirm(sub, "days")}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
                            >
                              <CalendarPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                              +Days
                            </button>

                            {sub.gbLimit > 0 && (
                              <button
                                type="button"
                                disabled={Boolean(busySubId)}
                                onClick={() => openConfirm(sub, "gb")}
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
                              >
                                <HardDrive className="h-3.5 w-3.5 text-[var(--accent)]" />
                                +GB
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
                              Reset Traffic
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
                        {sub.xuiClientEmail}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase",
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
                    <span>Exp: {formatExpiry(sub.expiresAt)}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busySubId)}
                      onClick={() => openConfirm(sub, "toggle")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {isActive ? "Toggle Off" : "Toggle On"}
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
                      Reset Traffic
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
