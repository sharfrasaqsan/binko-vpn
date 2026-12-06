"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, ShieldAlert, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  DATA_TIERS,
  DURATION_OPTIONS,
  calculatePlanPrice,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { CarrierName, VpnPackage } from "@/types";

const CARRIERS: CarrierName[] = ["SLT", "Airtel", "Dialog", "Hutch", "Mobitel"];

interface PackageStoreProps {
  packages: VpnPackage[];
  renewSubscriptionId?: string;
}

export default function PackageStore({
  packages,
  renewSubscriptionId,
}: PackageStoreProps) {
  const router = useRouter();
  const { isAdmin } = useAuth();
  const [selectedCarrier, setSelectedCarrier] = useState<CarrierName>("SLT");
  const [activePkg, setActivePkg] = useState<VpnPackage | null>(null);
  const [selectedGb, setSelectedGb] = useState<number>(100);
  const [selectedMonths, setSelectedMonths] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    if (!activePkg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePkg(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePkg]);

  const visiblePackages = useMemo(() => {
    const byCarrier = packages.filter((p) => p.carrier === selectedCarrier);
    if (byCarrier.length > 0) return byCarrier;
    return packages;
  }, [packages, selectedCarrier]);

  const currentTier =
    DATA_TIERS.find((t) => t.gbLimit === selectedGb) ?? DATA_TIERS[0];
  const pricing = calculatePlanPrice(currentTier.priceLkr, selectedMonths);

  const handleOpenModal = (pkg: VpnPackage) => {
    if (isAdmin) return;
    setActivePkg(pkg);
    setSelectedGb(pkg.gbLimit || 100);
    setSelectedMonths(1);
  };

  const handleProceed = () => {
    if (!activePkg) return;
    const params = new URLSearchParams({
      gb: String(selectedGb),
      months: String(selectedMonths),
    });
    if (renewSubscriptionId) {
      params.set("renew", renewSubscriptionId);
    }
    router.push(`/checkout/${activePkg.id}?${params.toString()}`);
  };

  return (
    <div>
      {isAdmin && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
            <span>
              <strong>Admin Management Mode:</strong> Purchasing is disabled for
              admin accounts.
            </span>
          </div>
          <Link
            href="/admin"
            className="font-mono-num rounded-md border border-amber-500/40 bg-amber-500/15 px-3 py-1 font-semibold hover:bg-amber-500/25"
          >
            Go to Admin Console →
          </Link>
        </div>
      )}

      {/* Segmented Carrier Filter Bar */}
      <div className="mb-10 flex justify-center">
        <div
          role="tablist"
          aria-label="Select ISP Carrier"
          className="inline-flex flex-wrap justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {CARRIERS.map((carrier) => {
            const isSelected = selectedCarrier === carrier;
            return (
              <button
                key={carrier}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCarrier(carrier)}
                className={cn(
                  "cursor-pointer rounded-lg px-4 py-2 text-sm transition-colors",
                  isSelected
                    ? "bg-emerald-500 font-semibold text-zinc-950"
                    : "font-medium text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                )}
              >
                {carrier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spec-Sheet Pricing Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visiblePackages.map((pkg) => {
          const carrier = pkg.carrier ?? "SLT";
          const protocolLabel = pkg.inboundIds?.includes(2)
            ? "VLESS :8443"
            : "VLESS :443";
          const quotaLabel =
            pkg.gbLimit === 0 ? "UNLIMITED" : `${pkg.gbLimit} GB`;
          const highlightsText =
            pkg.highlights && pkg.highlights.length > 0
              ? pkg.highlights.slice(0, 3).join(" · ")
              : pkg.description;

          return (
            <div
              key={pkg.id}
              className={cn(
                "flex flex-col justify-between rounded-xl border bg-[var(--bg-surface)] p-5 transition-colors",
                pkg.popular
                  ? "border-emerald-500/60 border-t-2 border-t-emerald-500 hover:border-emerald-500"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
              )}
            >
              <div>
                {/* Top Row: IN STOCK + Optional POPULAR */}
                <div className="mb-4 flex min-h-[24px] items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="pulse-dot" />
                    <span className="font-mono-num text-[11px] font-bold tracking-[0.06em] text-[var(--accent)]">
                      IN STOCK
                    </span>
                  </div>

                  {pkg.popular && (
                    <span className="font-mono-num rounded-md border border-amber-500/45 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--warning)]">
                      POPULAR
                    </span>
                  )}
                </div>

                {/* Header: Title + Mono Subtitle */}
                <div className="mb-5">
                  <h3 className="font-display min-h-[44px] text-lg font-bold leading-snug text-[var(--text-primary)]">
                    {pkg.name}
                  </h3>
                  <p className="font-mono-num mt-1.5 text-[11px] tracking-[0.04em] text-[var(--text-muted)]">
                    {carrier.toUpperCase()} · {pkg.serverLabel || "SG SERVER"} ·{" "}
                    {pkg.p2pRestricted === false ? "P2P OK" : "NO TORRENT"}
                  </p>
                </div>

                {/* 2x2 Inset Spec Grid */}
                <div className="mb-4 grid grid-cols-2 gap-2.5">
                  {[
                    { label: "DATA QUOTA", value: quotaLabel },
                    { label: "VALIDITY", value: `${pkg.durationDays} Days` },
                    { label: "DEVICES", value: `${pkg.deviceLimit} Devices` },
                    { label: "PROTOCOL", value: protocolLabel },
                  ].map((spec) => (
                    <div
                      key={spec.label}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3"
                    >
                      <p className="font-mono-num mb-0.5 text-[10px] tracking-[0.06em] text-[var(--text-muted)]">
                        {spec.label}
                      </p>
                      <p className="font-mono-num text-[13px] font-bold text-[var(--text-primary)]">
                        {spec.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Tight Muted Perks Footer */}
                <p className="mb-5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  {highlightsText}
                </p>
              </div>

              {/* Bottom Action Row */}
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <div className="mb-3.5 flex items-baseline justify-between">
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    STARTS AT
                  </span>
                  <div>
                    <span className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                      LKR {pkg.priceLkr.toLocaleString("en-US")}
                    </span>
                    <span className="font-mono-num ml-1 text-xs text-[var(--text-muted)]">
                      / {pkg.durationDays}d
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isAdmin}
                  onClick={() => handleOpenModal(pkg)}
                  className={cn(
                    "inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors",
                    isAdmin
                      ? "cursor-not-allowed border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] opacity-60"
                      : pkg.popular
                      ? "cursor-pointer bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      : "cursor-pointer border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-emerald-500 hover:bg-emerald-500 hover:text-zinc-950"
                  )}
                >
                  <span>
                    {isAdmin
                      ? "Admin View Only"
                      : renewSubscriptionId
                      ? "Renew with Plan"
                      : "Order Plan"}
                  </span>
                  {!isAdmin && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configure Plan Modal */}
      {activePkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="configure-plan-title"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setActivePkg(null)}
          />

          <div className="relative z-10 w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3
                id="configure-plan-title"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                Configure Plan
              </h3>
              <button
                type="button"
                onClick={() => setActivePkg(null)}
                aria-label="Close package modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Summary */}
              <div>
                <p className="font-display text-base font-bold text-[var(--text-primary)]">
                  {activePkg.name}
                </p>
                <p className="font-mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {activePkg.carrier || "Binko"} ·{" "}
                  {activePkg.serverLabel || "SG SERVER"} ·{" "}
                  {activePkg.durationDays}D BASE
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 text-[var(--warning)]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span className="font-mono-num text-[11px] font-bold">
                    NO TORRENT / P2P RESTRICTED
                  </span>
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)]" />

              {/* Data Tier Selector */}
              <div>
                <label
                  htmlFor="data-tier-select"
                  className="font-mono-num mb-2 block text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)]"
                >
                  DATA PACKAGE
                </label>
                <select
                  id="data-tier-select"
                  value={selectedGb}
                  onChange={(e) => setSelectedGb(Number(e.target.value))}
                  className="font-mono-num w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2.5 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {DATA_TIERS.map((tier) => (
                    <option key={tier.gbLimit} value={tier.gbLimit}>
                      {tier.label} — LKR {tier.priceLkr}
                    </option>
                  ))}
                </select>
              </div>

              {/* Duration Selector */}
              <div>
                <p className="font-mono-num mb-2 text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)]">
                  DURATION
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {DURATION_OPTIONS.map((opt) => {
                    const calc = calculatePlanPrice(
                      currentTier.priceLkr,
                      opt.months
                    );
                    const isSelected = selectedMonths === opt.months;
                    return (
                      <button
                        key={opt.months}
                        type="button"
                        onClick={() => setSelectedMonths(opt.months)}
                        className={cn(
                          "cursor-pointer rounded-lg border p-2.5 text-left transition-colors",
                          isSelected
                            ? "border-[var(--accent)] bg-emerald-500/10"
                            : "border-[var(--border-subtle)] bg-[var(--bg-inset)] hover:border-[var(--border-hover)]"
                        )}
                      >
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {opt.label}
                        </p>
                        <p className="font-mono-num mt-0.5 text-xs text-[var(--text-muted)]">
                          LKR {calc.total}
                        </p>
                        <p
                          className={cn(
                            "font-mono-num mt-1 text-[10px]",
                            opt.discountPercent > 0
                              ? "font-bold text-[var(--accent)]"
                              : "text-[var(--text-muted)]"
                          )}
                        >
                          {opt.discountPercent > 0
                            ? `-${opt.discountPercent}% · SAVE ${calc.discount}`
                            : `${opt.days} DAYS`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)]" />

              {/* Total */}
              <div className="flex items-baseline justify-between">
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  TOTAL
                </span>
                <div>
                  <span className="font-mono-num text-3xl font-bold text-[var(--accent)]">
                    {pricing.total}
                  </span>
                  <span className="font-mono-num ml-1.5 text-xs text-[var(--text-muted)]">
                    LKR
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceed}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
              >
                <span>Proceed to Payment</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
