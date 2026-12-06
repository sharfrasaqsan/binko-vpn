"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import type { FirestoreTimestamp, Order, OrderStatus } from "@/types";

interface OrdersSectionProps {
  orders: Order[];
}

function formatDate(ts: FirestoreTimestamp | Date | null | undefined): string {
  if (!ts) return "—";
  if (ts instanceof Date) return ts.toLocaleDateString();
  if (typeof ts === "object" && "toDate" in ts && typeof ts.toDate === "function") {
    return ts.toDate().toLocaleDateString();
  }
  if (typeof ts === "object" && "seconds" in ts && typeof ts.seconds === "number") {
    return new Date(ts.seconds * 1000).toLocaleDateString();
  }
  return "—";
}

function statusPillClasses(status: OrderStatus): {
  badge: string;
  label: string;
} {
  switch (status) {
    case "approved":
      return {
        badge:
          "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        label: "APPROVED",
      };
    case "rejected":
      return {
        badge: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
        label: "REJECTED",
      };
    case "processing":
      return {
        badge:
          "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        label: "PROCESSING",
      };
    case "pending":
    default:
      return {
        badge:
          "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
        label: "PENDING",
      };
  }
}

function getRetryHref(order: Order): string {
  return order.orderType === "renewal" && order.targetSubscriptionId
    ? `/checkout/${order.packageId}?renew=${encodeURIComponent(order.targetSubscriptionId)}`
    : `/checkout/${order.packageId}`;
}

export default function OrdersSection({ orders }: OrdersSectionProps) {
  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          No orders yet. Your bank transfer orders and renewal invoices will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Desktop 1px-bordered table */}
      <div className="hidden overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-4 py-3">Package</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {orders.map((order) => {
                const statusInfo = statusPillClasses(order.status);
                const retryHref = getRetryHref(order);

                return (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-[var(--bg-inset)]/60"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {order.packageSnapshot?.name || "VPN Package"}
                        </span>
                        {order.orderType === "renewal" && (
                          <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Renewal
                          </span>
                        )}
                      </div>
                      {order.status === "rejected" && order.rejectionReason && (
                        <div className="mt-2 rounded-lg border-l-2 border-red-500 bg-red-500/10 px-3 py-1.5 text-xs text-red-600 dark:text-red-300">
                          <span className="font-semibold">Rejected:</span>{" "}
                          {order.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono-num text-xs text-[var(--text-muted)]">
                      {order.bankReference || "—"}
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono-num font-semibold text-[var(--text-primary)]">
                      LKR {order.amountLkr.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono-num text-xs text-[var(--text-muted)]">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-num text-[11px] font-semibold tracking-wider",
                          statusInfo.badge
                        )}
                      >
                        {statusInfo.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      {order.status === "rejected" ? (
                        <Link
                          href={retryHref}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Try Again
                        </Link>
                      ) : (
                        <span className="font-mono-num text-xs text-[var(--text-muted)]">
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile stacked obsidian cards */}
      <div className="space-y-3 md:hidden">
        {orders.map((order) => {
          const statusInfo = statusPillClasses(order.status);
          const retryHref = getRetryHref(order);

          return (
            <div
              key={order.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[var(--text-primary)]">
                      {order.packageSnapshot?.name || "VPN Package"}
                    </h3>
                    {order.orderType === "renewal" && (
                      <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                        Renewal
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono-num text-xs text-[var(--text-muted)]">
                    {formatDate(order.createdAt)} · Ref: {order.bankReference || "—"}
                  </p>
                </div>

                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2.5 py-0.5 font-mono-num text-[10px] font-semibold tracking-wider",
                    statusInfo.badge
                  )}
                >
                  {statusInfo.label}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-xs text-[var(--text-muted)]">Amount</span>
                <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                  LKR {order.amountLkr.toLocaleString()}
                </span>
              </div>

              {order.status === "rejected" && (
                <div className="mt-3 space-y-2.5">
                  {order.rejectionReason && (
                    <div className="rounded-lg border-l-2 border-red-500 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                      <span className="font-semibold">Reason:</span>{" "}
                      {order.rejectionReason}
                    </div>
                  )}
                  <Link
                    href={retryHref}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Try Again
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
