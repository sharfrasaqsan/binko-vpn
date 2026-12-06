"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Copy,
  HelpCircle,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/cn";
import QrCodeModal from "@/components/QrCodeModal";
import type { EnrichedSubscription } from "@/app/api/subscriptions/me/route";
import type { FirestoreTimestamp } from "@/types";

interface SubscriptionCardProps {
  subscription: EnrichedSubscription;
  onCopy: (text: string, label: string) => void;
}

const BYTES_PER_GB = 1024 ** 3;
const MS_PER_DAY = 86_400_000;

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().getTime();
  }
  if (
    value &&
    typeof value === "object" &&
    "seconds" in value &&
    typeof value.seconds === "number"
  ) {
    return value.seconds * 1000;
  }
  return 0;
}

function formatGb(bytes: number): string {
  const gb = bytes / BYTES_PER_GB;
  if (gb < 0.01 && bytes > 0) return "<0.01 GB";
  return `${gb.toFixed(2)} GB`;
}

function formatExpiry(
  expiryMs: number,
  nowMs: number
): { label: string; daysRemaining: number; isExpired: boolean; dateStr: string } {
  if (!expiryMs || expiryMs <= 0) {
    return {
      label: "No Expiry",
      daysRemaining: 999,
      isExpired: false,
      dateStr: "Never",
    };
  }

  const diff = expiryMs - nowMs;
  const dateStr = new Date(expiryMs).toLocaleDateString();

  if (diff <= 0) {
    return {
      label: "Expired",
      daysRemaining: 0,
      isExpired: true,
      dateStr,
    };
  }

  const days = Math.ceil(diff / MS_PER_DAY);
  if (days <= 1) {
    const hours = Math.max(1, Math.ceil(diff / 3_600_000));
    return {
      label: `${hours}h left`,
      daysRemaining: 1,
      isExpired: false,
      dateStr,
    };
  }

  return {
    label: `${days}d left`,
    daysRemaining: days,
    isExpired: false,
    dateStr,
  };
}

export default function SubscriptionCard({
  subscription,
  onCopy,
}: SubscriptionCardProps) {
  const [qrOpen, setQrOpen] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const live = subscription.liveStatsAvailable ? subscription.liveStats : null;

  const totalGB = live ? live.totalGB : subscription.gbLimit;
  const usedGB = live ? live.usedGB : 0;
  const isUnlimited = totalGB === 0;

  const usagePercent = isUnlimited
    ? 0
    : live
    ? Math.min(100, Math.max(0, live.usagePercent))
    : 0;

  const expiryMs =
    live && live.expiryTime > 0
      ? live.expiryTime
      : toMillis(subscription.expiresAt);
  const expiry = formatExpiry(expiryMs, nowMs);

  const isDisabled =
    subscription.status !== "active" || (live !== null && !live.enabled);
  const isDataExhausted = !isUnlimited && usagePercent >= 100;
  const isCritical = isDisabled || expiry.isExpired || isDataExhausted;
  const isHighUsage = !isUnlimited && usagePercent >= 80 && !isDataExhausted;
  const isExpiringSoon = !expiry.isExpired && expiry.daysRemaining <= 3;

  const renewHref = `/pricing?renew=${encodeURIComponent(subscription.id)}`;

  const progressColor =
    usagePercent >= 95
      ? "bg-red-500"
      : usagePercent >= 80
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <>
      <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--border-hover)]">
        {/* Card Header */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              {isCritical ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  {expiry.isExpired
                    ? "EXPIRED"
                    : isDataExhausted
                    ? "DATA DEPLETED"
                    : "SUSPENDED"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono-num text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  ACTIVE
                </span>
              )}

              {live ? (
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 font-mono-num text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Live Telemetry
                </span>
              ) : (
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono-num text-[10px] font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Cached
                </span>
              )}
            </div>

            <h3 className="font-display text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {subscription.packageName}
            </h3>
            <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
              Client: {subscription.xuiClientEmail}
            </p>
          </div>

          <Link
            href={renewHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-emerald-500/40 hover:text-[var(--accent)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Renew Plan
          </Link>
        </div>

        {/* Smart Warning / Error Banners */}
        {isCritical && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border-l-2 border-red-500 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <div>
              <p className="font-semibold">
                {expiry.isExpired
                  ? "This subscription has expired."
                  : isDataExhausted
                  ? "Your monthly data quota has been reached."
                  : "This subscription is currently inactive."}
              </p>
              <p className="mt-0.5 text-red-600/90 dark:text-red-300/80">
                Renew now to restore high-speed VPN connectivity immediately.
              </p>
            </div>
          </div>
        )}

        {!isCritical && (isHighUsage || isExpiringSoon) && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border-l-2 border-amber-500 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div>
              <p className="font-semibold">
                {isHighUsage
                  ? `Data usage at ${usagePercent.toFixed(1)}%`
                  : `Expiring soon (${expiry.label})`}
              </p>
              <p className="mt-0.5 opacity-90">
                Renew early to keep your existing subscription URL without interruption.
              </p>
            </div>
          </div>
        )}

        {!subscription.liveStatsAvailable && (
          <div className="mb-4 rounded-xl border-l-2 border-amber-500 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-700 dark:text-amber-300">
            Live node telemetry is temporarily unavailable; displaying cached plan details.
          </div>
        )}

        {/* Hero Telemetry Panel */}
        <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Data Consumption
              </span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="font-mono-num text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {live ? `${usedGB.toFixed(2)} GB` : "—"}
                </span>
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  / {isUnlimited ? "Unlimited" : `${totalGB} GB`}
                </span>
              </div>
            </div>

            <span
              className={cn(
                "font-mono-num text-sm font-bold",
                isUnlimited
                  ? "text-emerald-600 dark:text-emerald-400"
                  : usagePercent >= 95
                  ? "text-red-600 dark:text-red-400"
                  : usagePercent >= 80
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400"
              )}
            >
              {isUnlimited ? "UNLIMITED" : `${usagePercent.toFixed(1)}%`}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isUnlimited ? "w-full bg-emerald-500/70" : progressColor
              )}
              style={
                isUnlimited
                  ? undefined
                  : { width: `${Math.min(100, Math.max(2, usagePercent))}%` }
              }
            />
          </div>

          {/* 3-Column Telemetry Footer */}
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3">
            <div>
              <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <ArrowDown className="h-3 w-3 text-emerald-500" />
                <span>Download</span>
              </div>
              <p className="mt-0.5 font-mono-num text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                {live ? formatGb(live.downBytes) : "—"}
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <ArrowUp className="h-3 w-3 text-amber-500" />
                <span>Upload</span>
              </div>
              <p className="mt-0.5 font-mono-num text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                {live ? formatGb(live.upBytes) : "—"}
              </p>
            </div>

            <div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Expires In
              </div>
              <p
                className={cn(
                  "mt-0.5 font-mono-num text-xs font-semibold sm:text-sm",
                  expiry.isExpired
                    ? "text-red-600 dark:text-red-400"
                    : expiry.daysRemaining <= 3
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-[var(--text-primary)]"
                )}
                title={expiry.dateStr}
              >
                {expiry.label}
              </p>
            </div>
          </div>
        </div>

        {/* Connection Action Dock */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            disabled={!subscription.subscriptionUrl}
            onClick={() =>
              onCopy(subscription.subscriptionUrl, "Subscription Link")
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Subscription Link
          </button>

          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
          >
            <QrCode className="h-3.5 w-3.5 text-[var(--accent)]" />
            Show QR Code
          </button>

          <button
            type="button"
            disabled={!subscription.vlessLink}
            onClick={() => onCopy(subscription.vlessLink, "Direct VLESS Link")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy VLESS
          </button>

          <Link
            href="/guide"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent px-3.5 py-2.5 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Setup Guide →
          </Link>
        </div>
      </article>

      <QrCodeModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        packageName={subscription.packageName}
        subscriptionUrl={subscription.subscriptionUrl}
        vlessLink={subscription.vlessLink}
        onCopy={onCopy}
      />
    </>
  );
}
