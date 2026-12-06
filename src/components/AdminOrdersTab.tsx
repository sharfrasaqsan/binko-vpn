"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Receipt,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { FirestoreTimestamp, Order, OrderStatus } from "@/types";

interface AdminOrdersTabProps {
  orders: Order[];
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const QUICK_REJECTION_REASONS = [
  "Payment slip image is blurry or unreadable.",
  "Transferred amount does not match the plan price.",
  "Bank reference or remark code is missing or invalid.",
  "Duplicate payment slip already used.",
];

function formatDate(value: FirestoreTimestamp | undefined): string {
  let ms = 0;
  if (typeof value === "number") ms = value;
  else if (typeof value === "string") ms = Date.parse(value) || 0;
  else if (value instanceof Date) ms = value.getTime();
  else if (value && typeof value === "object" && "toDate" in value) {
    ms = value.toDate().getTime();
  }
  if (!ms) return "Just now";
  return new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusBadge(status: OrderStatus): { label: string; classes: string } {
  switch (status) {
    case "approved":
      return {
        label: "APPROVED",
        classes:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      };
    case "rejected":
      return {
        label: "REJECTED",
        classes:
          "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
      };
    case "processing":
      return {
        label: "PROCESSING",
        classes:
          "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      };
    case "pending":
    default:
      return {
        label: "PENDING",
        classes:
          "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      };
  }
}

export default function AdminOrdersTab({
  orders,
  getIdToken,
  onRefresh,
  onToast,
}: AdminOrdersTabProps) {
  const [filter, setFilter] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [search, setSearch] = useState("");
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  useBodyScrollLock(Boolean(slipOrder));

  useEffect(() => {
    if (!slipOrder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyOrderId) {
        setSlipOrder(null);
        setRejectMode(false);
        setRejectionReason("");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slipOrder, busyOrderId]);

  const filtered = orders.filter((o) => {
    if (filter !== "all" && o.status !== filter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.userEmail.toLowerCase().includes(q) ||
      (o.bankReference || "").toLowerCase().includes(q) ||
      (o.packageSnapshot?.name || "").toLowerCase().includes(q)
    );
  });

  const openSlipModal = (order: Order, startInRejectMode = false) => {
    setError(null);
    setSlipOrder(order);
    setRejectMode(startInRejectMode);
    setRejectionReason("");
  };

  const closeSlipModal = () => {
    if (busyOrderId) return;
    setSlipOrder(null);
    setRejectMode(false);
    setRejectionReason("");
  };

  const handleApprove = async (orderId: string) => {
    if (busyOrderId) return;
    setBusyOrderId(orderId);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders/${orderId}/approve`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to approve order.");
      }
      setSlipOrder(null);
      setRejectMode(false);
      onToast("Order approved and VPN activated!");
      await onRefresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to approve order."
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slipOrder || busyOrderId) return;
    if (!rejectionReason.trim()) {
      setError("Please select or enter a rejection reason.");
      return;
    }

    setBusyOrderId(slipOrder.id);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders/${slipOrder.id}/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ rejectionReason: rejectionReason.trim() }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to reject order.");
      }
      setSlipOrder(null);
      setRejectMode(false);
      setRejectionReason("");
      onToast("Order rejected.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject order.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const isPdfSlip = (order: Order) =>
    order.slipStoragePath?.toLowerCase().endsWith(".pdf") ||
    order.slipUrl?.toLowerCase().includes(".pdf");

  const pendingCount = orders.filter((o) => o.status === "pending").length;

  return (
    <div className="space-y-4">
      {/* Toolbar: Filter Pills + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-fit flex-wrap items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {(
            [
              { key: "pending", label: `Pending (${pendingCount})` },
              {
                key: "approved",
                label: `Approved (${orders.filter((o) => o.status === "approved").length})`,
              },
              {
                key: "rejected",
                label: `Rejected (${orders.filter((o) => o.status === "rejected").length})`,
              },
              { key: "all", label: `All (${orders.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={cn(
                "rounded-sm px-3 py-1.5 font-mono-num text-xs font-semibold transition-colors",
                filter === item.key
                  ? "bg-emerald-500 text-zinc-950"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email, ref, or plan..."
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

      {filter === "pending" && pendingCount > 0 && (
        <p className="rounded-md border-l-2 border-amber-500 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300">
          Click <strong>Review Slip</strong> to verify the bank receipt and
          LKR amount, then approve to activate the customer&apos;s VPN
          automatically.
        </p>
      )}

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
            No {filter === "all" ? "" : filter} orders match your search.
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
                    <th className="px-4 py-3">Plan & Amount</th>
                    <th className="px-4 py-3">Bank Ref & Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((order) => {
                    const badge = statusBadge(order.status);
                    const isBusy = busyOrderId === order.id;

                    return (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-[var(--bg-inset)]/60"
                      >
                        <td className="px-4 py-3 align-top">
                          <p className="font-medium text-[var(--text-primary)]">
                            {order.userEmail}
                          </p>
                          {order.status === "rejected" &&
                            order.rejectionReason && (
                              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                Reason: {order.rejectionReason}
                              </p>
                            )}
                        </td>

                        <td className="px-4 py-3 align-top">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {order.packageSnapshot?.name || "VPN Package"}
                            </span>
                            <span
                              className={cn(
                                "rounded-sm border px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase",
                                order.orderType === "renewal"
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]"
                              )}
                            >
                              {order.orderType === "renewal" ? "RENEWAL" : "NEW"}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            LKR {order.amountLkr.toLocaleString("en-US")}
                          </p>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <p className="font-mono-num text-xs font-semibold text-[var(--text-primary)]">
                            {order.bankReference || "—"}
                          </p>
                          <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                            {formatDate(order.createdAt)}
                          </p>
                        </td>

                        <td className="px-4 py-3 align-top">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono-num text-[10px] font-semibold tracking-wider",
                              badge.classes
                            )}
                          >
                            {badge.label}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openSlipModal(order, false)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
                            >
                              <Receipt className="h-3.5 w-3.5 text-[var(--accent)]" />
                              Review Slip
                            </button>

                            {order.status === "pending" && (
                              <button
                                type="button"
                                disabled={Boolean(busyOrderId)}
                                onClick={() => void handleApprove(order.id)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                {isBusy ? "Working..." : "Approve"}
                              </button>
                            )}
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
            {filtered.map((order) => {
              const badge = statusBadge(order.status);
              const isBusy = busyOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-semibold text-[var(--text-primary)]">
                          {order.packageSnapshot?.name || "VPN Package"}
                        </h3>
                        <span
                          className={cn(
                            "rounded-sm border px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase",
                            order.orderType === "renewal"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]"
                          )}
                        >
                          {order.orderType === "renewal" ? "RENEWAL" : "NEW"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs font-medium text-[var(--text-primary)]">
                        {order.userEmail}
                      </p>
                      <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                        {formatDate(order.createdAt)} · Ref:{" "}
                        {order.bankReference || "—"}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 rounded-sm border px-2 py-0.5 font-mono-num text-[10px] font-semibold tracking-wider",
                        badge.classes
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="text-xs text-[var(--text-muted)]">
                      Amount
                    </span>
                    <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      LKR {order.amountLkr.toLocaleString("en-US")}
                    </span>
                  </div>

                  {order.status === "rejected" && order.rejectionReason && (
                    <div className="mt-2.5 rounded-md border-l-2 border-red-500 bg-red-500/10 px-3 py-1.5 text-xs text-red-600 dark:text-red-300">
                      {order.rejectionReason}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openSlipModal(order, false)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <Receipt className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Review Slip
                    </button>

                    {order.status === "pending" && (
                      <button
                        type="button"
                        disabled={Boolean(busyOrderId)}
                        onClick={() => void handleApprove(order.id)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {isBusy ? "Working..." : "Approve"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Slip Review Lightbox Modal */}
      {slipOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="slip-modal-title"
          onClick={closeSlipModal}
        >
          <div
            className="grid max-h-[92vh] w-full max-w-4xl grid-cols-1 overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl lg:grid-cols-[1.25fr_1fr]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left: Slip Preview */}
            <div className="flex flex-col items-center justify-center border-b border-[var(--border-subtle)] bg-zinc-950 p-4 lg:border-b-0 lg:border-r">
              {isPdfSlip(slipOrder) ? (
                <div className="flex w-full flex-col items-center gap-3">
                  <iframe
                    src={slipOrder.slipUrl}
                    title="Payment slip PDF preview"
                    className="h-[340px] w-full rounded-md border border-zinc-800 bg-white lg:h-[460px]"
                  />
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    <span>PDF Receipt Preview</span>
                  </div>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slipOrder.slipUrl}
                  alt="Bank transfer slip"
                  className="max-h-[380px] w-full rounded-md object-contain lg:max-h-[500px]"
                />
              )}

              <a
                href={slipOrder.slipUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Original in New Tab
              </a>
            </div>

            {/* Right: Order Details & Controls */}
            <div className="flex flex-col justify-between overflow-y-auto p-5">
              <div>
                <div className="mb-4 flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                      Order Verification
                    </span>
                    <h2
                      id="slip-modal-title"
                      className="font-display text-lg font-bold text-[var(--text-primary)]"
                    >
                      {slipOrder.packageSnapshot?.name || "VPN Package"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(busyOrderId)}
                    onClick={closeSlipModal}
                    aria-label="Close slip modal"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <dl className="space-y-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Customer</dt>
                    <dd className="truncate font-semibold text-[var(--text-primary)]">
                      {slipOrder.userEmail}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Order Type</dt>
                    <dd className="font-mono-num font-semibold uppercase text-[var(--text-primary)]">
                      {slipOrder.orderType === "renewal" ? "RENEWAL" : "NEW"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Bank Ref</dt>
                    <dd className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {slipOrder.bankReference || "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                    <dt className="text-[var(--text-muted)]">Expected Amount</dt>
                    <dd className="font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                      LKR {slipOrder.amountLkr.toLocaleString("en-US")}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--text-muted)]">Submitted</dt>
                    <dd className="font-mono-num text-[var(--text-muted)]">
                      {formatDate(slipOrder.createdAt)}
                    </dd>
                  </div>
                </dl>

                {rejectMode && slipOrder.status === "pending" && (
                  <form
                    onSubmit={handleRejectSubmit}
                    noValidate
                    className="mt-4 space-y-3 rounded-md border border-red-500/30 bg-red-500/5 p-3.5"
                  >
                    <label
                      htmlFor="rejection-reason-input"
                      className="block text-xs font-semibold text-red-600 dark:text-red-400"
                    >
                      Select or type a rejection reason:
                    </label>

                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_REJECTION_REASONS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRejectionReason(preset)}
                          className="rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-left text-[11px] text-[var(--text-muted)] hover:border-red-500/40 hover:text-[var(--text-primary)]"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <textarea
                      id="rejection-reason-input"
                      rows={2}
                      required
                      autoFocus
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Or type a custom reason..."
                      className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-red-500 focus:outline-none"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={Boolean(busyOrderId)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-red-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busyOrderId === slipOrder.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Confirm Reject
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyOrderId)}
                        onClick={() => setRejectMode(false)}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Footer Controls */}
              <div className="mt-5 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-4">
                {slipOrder.status === "pending" && !rejectMode && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busyOrderId)}
                      onClick={() => void handleApprove(slipOrder.id)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busyOrderId === slipOrder.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      {busyOrderId === slipOrder.id
                        ? "Activating VPN..."
                        : "Approve & Activate VPN"}
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyOrderId)}
                      onClick={() => setRejectMode(true)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  disabled={Boolean(busyOrderId)}
                  onClick={closeSlipModal}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
