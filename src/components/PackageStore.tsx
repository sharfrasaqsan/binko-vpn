"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Check,
  Gauge,
  LogIn,
  Server,
  ShieldAlert,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  DATA_TIERS,
  DURATION_OPTIONS,
  ISP_ORDER,
  calculatePlanPrice,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { CarrierName, VpnPackage } from "@/types";

const CARRIERS: CarrierName[] = ISP_ORDER;

const CARRIER_BANNER_SRC: Record<CarrierName, string> = {
  SLT: "/images/carriers/slt-banner-v2.jpg",
  Airtel: "/images/carriers/airtel-banner-v2.jpg",
  Dialog: "/images/carriers/dialog-banner-v2.jpg",
  Hutch: "/images/carriers/hutch-banner-v2.jpg",
  Mobitel: "/images/carriers/mobitel-banner-v2.jpg",
};

const CARRIER_LOGO_SRC: Record<CarrierName, string> = {
  SLT: "/images/carriers/logos/slt-v2.png",
  Airtel: "/images/carriers/logos/airtel.svg",
  Dialog: "/images/carriers/logos/dialog.svg",
  Hutch: "/images/carriers/logos/hutch.svg",
  Mobitel: "/images/carriers/logos/mobitel-v2.png",
};

function CarrierEmblem({
  carrier,
  size = 20,
}: {
  carrier: CarrierName;
  size?: number;
}) {
  return (
    <Image
      src={CARRIER_LOGO_SRC[carrier]}
      alt={`${carrier} logo`}
      width={size}
      height={size}
      className="h-auto w-auto max-h-full max-w-full object-contain"
      style={{ width: size, height: size }}
    />
  );
}

interface PackageStoreProps {
  packages: VpnPackage[];
  renewSubscriptionId?: string;
}

export default function PackageStore({
  packages,
  renewSubscriptionId,
}: PackageStoreProps) {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [selectedCarrier, setSelectedCarrier] = useState<CarrierName>(
    ISP_ORDER[0]
  );
  const [activePkg, setActivePkg] = useState<VpnPackage | null>(null);
  const [selectedGb, setSelectedGb] = useState<number>(50);
  const [selectedMonths, setSelectedMonths] = useState<1 | 2 | 3>(1);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  useBodyScrollLock(Boolean(activePkg));

  useEffect(() => {
    if (!activePkg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showAuthPrompt) {
          setShowAuthPrompt(false);
        } else {
          setActivePkg(null);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePkg, showAuthPrompt]);

  const visiblePackages = useMemo(() => {
    const byCarrier = packages.filter((p) => p.carrier === selectedCarrier);
    if (byCarrier.length > 0) return byCarrier;
    return packages;
  }, [packages, selectedCarrier]);

  const activeTiers = activePkg?.pricingTiers?.length
    ? activePkg.pricingTiers
    : DATA_TIERS;
  const currentTier =
    activeTiers.find((t) => t.gbLimit === selectedGb) ?? activeTiers[0];
  const pricing = calculatePlanPrice(currentTier.priceLkr, selectedMonths);

  const handleOpenModal = (pkg: VpnPackage) => {
    if (isAdmin) return;
    setShowAuthPrompt(false);
    setActivePkg(pkg);
    setSelectedGb(pkg.recommendedTierGb ?? pkg.gbLimit ?? 50);
    setSelectedMonths(1);
  };

  const getCheckoutUrl = () => {
    if (!activePkg) return "/pricing";
    const params = new URLSearchParams({
      gb: String(selectedGb),
      months: String(selectedMonths),
    });
    if (renewSubscriptionId) {
      params.set("renew", renewSubscriptionId);
    }
    return `/checkout/${activePkg.id}?${params.toString()}`;
  };

  const handleProceed = () => {
    if (!activePkg || isAdmin) return;
    if (!user) {
      setShowAuthPrompt(true);
      return;
    }
    router.push(getCheckoutUrl());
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
          className="inline-flex flex-wrap justify-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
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
                  "inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-sm transition-colors",
                  isSelected
                    ? "border border-[var(--border-hover)] bg-[var(--bg-inset)] font-semibold text-[var(--text-primary)] shadow-sm"
                    : "border border-transparent font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center">
                  <CarrierEmblem carrier={carrier} size={18} />
                </span>
                <span>{carrier}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spec-Sheet Pricing Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visiblePackages.map((pkg) => {
          const carrier = pkg.carrier ?? "SLT";
          const bannerSrc = CARRIER_BANNER_SRC[carrier];
          const badgeLabel =
            pkg.badge || (pkg.popular ? "Popular" : undefined);
          const validityLabel =
            pkg.durationDays === 30
              ? "1 Month"
              : `${pkg.durationDays} Days`;
          const filteredHighlights = (pkg.highlights ?? []).filter(
            (item) => !item.toLowerCase().includes("unlimited device login")
          );
          const highlightsList =
            filteredHighlights.length > 0
              ? filteredHighlights.slice(0, 4)
              : [
                  pkg.gbLimit === 0 ? "Unlimited Data" : `${pkg.gbLimit} GB Data`,
                  "VLESS + Reality",
                  "SG Edge Node",
                ];

          return (
            <div
              key={pkg.id}
              className={cn(
                "flex flex-col justify-between overflow-hidden rounded-2xl border bg-[var(--bg-surface)] transition-colors",
                pkg.popular
                  ? "border-emerald-500/50 hover:border-emerald-500"
                  : "border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
              )}
            >
              <div>
                {/* Top Carrier Banner */}
                <div className="relative h-24 w-full overflow-hidden bg-zinc-950">
                  <Image
                    src={bannerSrc}
                    alt={`${carrier} network banner`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-[var(--bg-surface)]/25 to-transparent" />

                  <div className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-700/70 bg-zinc-950/80 px-2.5 py-1 backdrop-blur-sm">
                    <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="font-mono-num text-[10px] font-bold tracking-wider text-zinc-100">
                      ACTIVE
                    </span>
                  </div>
                </div>

                {/* Overlapping Carrier Emblem + Header */}
                <div className="px-5 pb-4">
                  <div className="relative z-10 -mt-7 mb-3 flex items-end justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-md">
                      <CarrierEmblem carrier={carrier} size={34} />
                    </div>

                    {badgeLabel && (
                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                        {badgeLabel}
                      </span>
                    )}
                  </div>

                  <p className="font-mono-num text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {carrier}
                  </p>
                  <h3 className="font-display mt-0.5 min-h-[40px] text-base font-bold leading-snug text-[var(--text-primary)]">
                    {pkg.name}
                  </h3>

                  {/* 3-Row Spec Table */}
                  <div className="mt-3 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] text-xs">
                    <div className="flex items-center justify-between py-2">
                      <span className="flex items-center gap-2 text-[var(--text-muted)]">
                        <Server className="h-3.5 w-3.5" />
                        Server
                      </span>
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {pkg.serverLabel || "SG SERVER"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="flex items-center gap-2 text-[var(--text-muted)]">
                        <Gauge className="h-3.5 w-3.5" />
                        Validity
                      </span>
                      <span className="font-mono-num font-bold text-[var(--text-primary)]">
                        {validityLabel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="flex items-center gap-2 text-[var(--text-muted)]">
                        <Ban className="h-3.5 w-3.5" />
                        P2P / Torrent
                      </span>
                      <span
                        className={cn(
                          "font-mono-num font-bold",
                          pkg.p2pRestricted === false
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {pkg.p2pRestricted === false
                          ? "Allowed"
                          : "Restricted"}
                      </span>
                    </div>
                  </div>

                  {/* 2-Column Highlight Pills */}
                  <div className="mt-3.5 grid grid-cols-2 gap-1.5">
                    {highlightsList.map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-1.5 text-[11px] text-[var(--text-muted)]"
                      >
                        <Check className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                        <span className="truncate">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Price & Action Row */}
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-4">
                <div>
                  <span className="font-mono-num block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    FROM
                  </span>
                  <span className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                    LKR {pkg.priceLkr.toLocaleString("en-US")}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isAdmin}
                  onClick={() => handleOpenModal(pkg)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                    isAdmin
                      ? "cursor-not-allowed border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] opacity-60"
                      : "cursor-pointer bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                  )}
                >
                  <span>
                    {isAdmin
                      ? "Admin View"
                      : renewSubscriptionId
                      ? "Renew Now"
                      : "Buy Now"}
                  </span>
                  {!isAdmin && <ArrowRight className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Select Package Modal */}
      {activePkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="configure-plan-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => {
              setShowAuthPrompt(false);
              setActivePkg(null);
            }}
          />

          <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3
                id="configure-plan-title"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                Select Package
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAuthPrompt(false);
                  setActivePkg(null);
                }}
                aria-label="Close package modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Carrier + Title + Specs */}
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
                    {activePkg.carrier || "Binko"}
                  </span>
                  <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {activePkg.name}
                  </p>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2.5 text-[var(--text-muted)]">
                    <Server className="h-4 w-4 shrink-0" />
                    <span className="font-mono-num uppercase">
                      {activePkg.serverLabel || "SG SERVER"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[var(--text-muted)]">
                    <Gauge className="h-4 w-4 shrink-0" />
                    <span>
                      {selectedMonths}{" "}
                      {selectedMonths === 1 ? "Month" : "Months"}
                    </span>
                  </div>
                  {activePkg.p2pRestricted !== false && (
                    <div className="flex items-center gap-2.5 font-semibold text-[var(--text-primary)]">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" />
                      <span>No Torrent</span>
                    </div>
                  )}
                </div>

                {activePkg.highlights && activePkg.highlights.length > 0 && (
                  <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-muted)]">
                    {activePkg.highlights
                      .filter(
                        (item) =>
                          !item.toLowerCase().includes("unlimited device login")
                      )
                      .slice(0, 4)
                      .map((item) => (
                        <li key={item} className="flex items-center gap-2.5">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-primary)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                  </ul>
                )}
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
                  className="font-mono-num w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {activeTiers.map((tier) => {
                    const isRec = activePkg.recommendedTierGb === tier.gbLimit;
                    return (
                      <option key={tier.gbLimit} value={tier.gbLimit}>
                        {tier.label} — LKR {tier.priceLkr}
                        {isRec ? " (Recommended)" : ""}
                      </option>
                    );
                  })}
                </select>
                {activePkg.ispActivationNote && (
                  <p className="mt-2 rounded-lg border-l-2 border-amber-500 bg-amber-500/10 px-3 py-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                    {activePkg.ispActivationNote}
                  </p>
                )}
              </div>

              {/* Duration Selector */}
              <div>
                <p className="font-mono-num mb-2 text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)]">
                  HOW LONG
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
                          "cursor-pointer rounded-xl border p-2.5 text-left transition-colors",
                          isSelected
                            ? "border-[var(--text-primary)] bg-[var(--bg-inset)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-inset)]/60 hover:border-[var(--border-hover)]"
                        )}
                      >
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {opt.label.toLowerCase()}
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
                            ? `-${opt.discountPercent}% · save ${calc.discount}`
                            : `${opt.days} days`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--border-subtle)]" />

              {/* Subtotal & Total */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Subtotal</span>
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {pricing.subtotal} LKR
                  </span>
                </div>
                {pricing.discount > 0 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--accent)]">
                      Discount (-{pricing.discountPercent}%)
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--accent)]">
                      -{pricing.discount} LKR
                    </span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-[var(--border-subtle)] pt-2.5">
                  <span className="font-mono-num text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                    TOTAL
                  </span>
                  <div>
                    <span className="font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                      {pricing.total}
                    </span>
                    <span className="font-mono-num ml-1.5 text-xs text-[var(--text-muted)]">
                      LKR
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleProceed}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <span>Proceed to Payment</span>
              </button>
            </div>
          </div>

          {/* Sign in to continue prompt */}
          {showAuthPrompt && (
            <div
              className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              onClick={() => setShowAuthPrompt(false)}
            >
              <div
                className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)]">
                  <LogIn className="h-4 w-4" />
                </div>

                <h4 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Sign in to continue
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  Please login or create an account to proceed with your
                  purchase. This helps us track your orders and provide better
                  support.
                </p>

                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = encodeURIComponent(getCheckoutUrl());
                      router.push(`/login?next=${next}`);
                    }}
                    className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    Login / Sign Up
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAuthPrompt(false)}
                    className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
