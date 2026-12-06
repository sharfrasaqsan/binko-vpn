"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { collection, deleteDoc, doc, setDoc } from "firebase/firestore";
import { DEFAULT_CARRIER_PACKAGES, DATA_TIERS, ISP_ORDER } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { getFirebaseDb } from "@/lib/firebase/client";
import type { CarrierName, VpnPackage } from "@/types";

interface AdminPlansTabProps {
  packages: VpnPackage[];
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const CARRIERS: CarrierName[] = ISP_ORDER;

interface PackageFormState {
  id?: string;
  name: string;
  carrier: CarrierName;
  badge: string;
  serverLabel: string;
  description: string;
  highlights: string;
  recommendedTierGb: "50" | "150" | "0";
  ispActivationNote: string;
  tier50Price: string;
  tier150Price: string;
  tierUnlimitedPrice: string;
  priceLkr: string;
  gbLimit: string;
  durationDays: string;
  deviceLimit: string;
  inboundIds: string;
  sortOrder: string;
  active: boolean;
  popular: boolean;
  p2pRestricted: boolean;
}

const EMPTY_PKG_FORM: PackageFormState = {
  name: "",
  carrier: ISP_ORDER[0],
  badge: "",
  serverLabel: "SG SERVER",
  description: "",
  highlights: "",
  recommendedTierGb: "50",
  ispActivationNote: "",
  tier50Price: "200",
  tier150Price: "250",
  tierUnlimitedPrice: "600",
  priceLkr: "200",
  gbLimit: "50",
  durationDays: "30",
  deviceLimit: "0",
  inboundIds: "1",
  sortOrder: "1",
  active: true,
  popular: false,
  p2pRestricted: true,
};

const inputCls =
  "w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none";

const labelCls =
  "mb-1.5 block text-xs font-semibold text-[var(--text-muted)]";

export default function AdminPlansTab({
  packages,
  getIdToken,
  onRefresh,
  onToast,
}: AdminPlansTabProps) {
  const [carrierFilter, setCarrierFilter] = useState<"ALL" | CarrierName>("ALL");
  const [showArchived, setShowArchived] = useState(false);
  const [pkgDialogOpen, setPkgDialogOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState<PackageFormState>(EMPTY_PKG_FORM);
  const [pkgSaving, setPkgSaving] = useState(false);
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [syncingDefaults, setSyncingDefaults] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VpnPackage | null>(null);
  const [deleting, setDeleting] = useState(false);

  useBodyScrollLock(pkgDialogOpen || Boolean(deleteTarget));

  useEffect(() => {
    if (!pkgDialogOpen && !deleteTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pkgSaving && !deleting) {
        setPkgDialogOpen(false);
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pkgDialogOpen, pkgSaving, deleteTarget, deleting]);

  const revalidatePublicPlans = async () => {
    try {
      const token = await getIdToken();
      await fetch("/api/admin/packages/revalidate", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      // Non-blocking revalidation fallback
    }
  };

  const openNewPackage = () => {
    setPkgError(null);
    setPkgForm({
      ...EMPTY_PKG_FORM,
      carrier: carrierFilter === "ALL" ? ISP_ORDER[0] : carrierFilter,
      sortOrder: String(packages.length + 1),
    });
    setPkgDialogOpen(true);
  };

  const openEditPackage = (pkg: VpnPackage) => {
    setPkgError(null);
    const tiers = pkg.pricingTiers?.length ? pkg.pricingTiers : DATA_TIERS;
    const t50 = tiers.find((t) => t.gbLimit === 50)?.priceLkr ?? 200;
    const t150 = tiers.find((t) => t.gbLimit === 150)?.priceLkr ?? 250;
    const t0 = tiers.find((t) => t.gbLimit === 0)?.priceLkr ?? 600;
    setPkgForm({
      id: pkg.id,
      name: pkg.name,
      carrier: pkg.carrier ?? ISP_ORDER[0],
      badge: pkg.badge ?? "",
      serverLabel: pkg.serverLabel ?? "SG SERVER",
      description: pkg.description ?? "",
      highlights: (pkg.highlights ?? []).join("\n"),
      recommendedTierGb: String(pkg.recommendedTierGb ?? 50) as "50" | "150" | "0",
      ispActivationNote: pkg.ispActivationNote ?? "",
      tier50Price: String(t50),
      tier150Price: String(t150),
      tierUnlimitedPrice: String(t0),
      priceLkr: String(pkg.priceLkr),
      gbLimit: String(pkg.gbLimit),
      durationDays: String(pkg.durationDays),
      deviceLimit: String(pkg.deviceLimit),
      inboundIds: (pkg.inboundIds || [1]).join(","),
      sortOrder: String(pkg.sortOrder ?? 1),
      active: pkg.active,
      popular: pkg.popular,
      p2pRestricted: pkg.p2pRestricted ?? true,
    });
    setPkgDialogOpen(true);
  };

  const handleSyncDefaultPlans = async () => {
    if (syncingDefaults) return;
    setSyncingDefaults(true);
    try {
      const db = getFirebaseDb();
      await Promise.all(
        DEFAULT_CARRIER_PACKAGES.map((pkg) =>
          setDoc(doc(db, "packages", pkg.id), pkg, { merge: true })
        )
      );
      await revalidatePublicPlans();
      onToast(
        `Synced ${DEFAULT_CARRIER_PACKAGES.length} default ISP plans with public store.`
      );
      await onRefresh();
    } catch {
      onToast("Failed to sync default plans.");
    } finally {
      setSyncingDefaults(false);
    }
  };

  const handleQuickToggle = async (
    pkg: VpnPackage,
    field: "active" | "popular"
  ) => {
    if (togglingId) return;
    setTogglingId(`${pkg.id}-${field}`);
    try {
      const db = getFirebaseDb();
      await setDoc(
        doc(db, "packages", pkg.id),
        { [field]: !pkg[field] },
        { merge: true }
      );
      await revalidatePublicPlans();
      onToast(
        `${pkg.name} marked as ${
          field === "active"
            ? !pkg.active
              ? "Visible"
              : "Hidden"
            : !pkg.popular
            ? "Popular"
            : "Standard"
        }.`
      );
      await onRefresh();
    } catch {
      onToast("Failed to update plan setting.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setPkgError(null);

    const priceLkr = Number(pkgForm.priceLkr);
    const gbLimit = Number(pkgForm.gbLimit);
    const durationDays = Number(pkgForm.durationDays);
    const deviceLimit = Number(pkgForm.deviceLimit);
    const sortOrder = Number(pkgForm.sortOrder);
    const inboundIds = pkgForm.inboundIds
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
    const highlights = pkgForm.highlights
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (!pkgForm.name.trim()) {
      setPkgError("Plan name is required.");
      return;
    }
    if (!Number.isFinite(priceLkr) || priceLkr <= 0) {
      setPkgError("Price (LKR) must be a positive number.");
      return;
    }
    if (!Number.isFinite(gbLimit) || gbLimit < 0) {
      setPkgError("GB Limit must be 0 (unlimited) or a positive number.");
      return;
    }
    if (!Number.isFinite(durationDays) || durationDays <= 0) {
      setPkgError("Duration days must be a positive number.");
      return;
    }
    if (!Number.isFinite(deviceLimit) || deviceLimit < 0) {
      setPkgError("Device limit must be 0 (unlimited) or a positive number.");
      return;
    }

    const tier50Price = Number(pkgForm.tier50Price) || 200;
    const tier150Price = Number(pkgForm.tier150Price) || 250;
    const tierUnlimitedPrice = Number(pkgForm.tierUnlimitedPrice) || 600;
    const recGb = Number(pkgForm.recommendedTierGb) as 50 | 150 | 0;

    setPkgSaving(true);
    try {
      const db = getFirebaseDb();
      const targetRef = pkgForm.id
        ? doc(db, "packages", pkgForm.id)
        : doc(collection(db, "packages"));

      const payload: VpnPackage = {
        id: targetRef.id,
        name: pkgForm.name.trim(),
        carrier: pkgForm.carrier,
        badge: pkgForm.badge.trim(),
        serverLabel: pkgForm.serverLabel.trim() || "SG SERVER",
        validityLabel: durationDays === 30 ? "1 Month" : `${durationDays} Days`,
        description: pkgForm.description.trim(),
        highlights,
        recommendedTierGb: recGb,
        ispActivationNote: pkgForm.ispActivationNote.trim(),
        pricingTiers: [
          { gbLimit: 50, label: "50 GB", priceLkr: tier50Price },
          { gbLimit: 150, label: "150 GB", priceLkr: tier150Price },
          { gbLimit: 0, label: "UNLIMITED GB", priceLkr: tierUnlimitedPrice },
        ],
        priceLkr,
        gbLimit,
        durationDays,
        deviceLimit,
        inboundIds: inboundIds.length > 0 ? inboundIds : [1],
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 1,
        active: pkgForm.active,
        popular: pkgForm.popular,
        p2pRestricted: pkgForm.p2pRestricted,
      };

      await setDoc(targetRef, payload, { merge: true });
      await revalidatePublicPlans();
      setPkgDialogOpen(false);
      onToast(pkgForm.id ? "Plan updated & synced." : "Plan created & synced.");
      await onRefresh();
    } catch {
      setPkgError("Failed to save plan.");
    } finally {
      setPkgSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const db = getFirebaseDb();
      await deleteDoc(doc(db, "packages", deleteTarget.id));
      await revalidatePublicPlans();
      onToast(`Deleted ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch {
      onToast("Failed to delete plan.");
    } finally {
      setDeleting(false);
    }
  };

  const activeOrVisiblePackages = showArchived
    ? packages
    : packages.filter((p) => p.active || Boolean(p.carrier));

  const visiblePackages =
    carrierFilter === "ALL"
      ? activeOrVisiblePackages
      : activeOrVisiblePackages.filter((p) => p.carrier === carrierFilter);

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              VPN Plans
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            These exact plans are shown on the public Store & Pricing pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingDefaults}
            onClick={() => void handleSyncDefaultPlans()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", syncingDefaults && "animate-spin")}
            />
            {syncingDefaults ? "Syncing..." : "Sync Default Plans"}
          </button>

          <button
            type="button"
            onClick={openNewPackage}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Plan
          </button>
        </div>
      </div>

      {/* Carrier Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex w-fit flex-wrap items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setCarrierFilter("ALL")}
            className={cn(
              "rounded-sm px-3 py-1.5 font-mono-num text-xs font-semibold transition-colors",
              carrierFilter === "ALL"
                ? "bg-emerald-500 text-zinc-950"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            All ({activeOrVisiblePackages.length})
          </button>
          {CARRIERS.map((carrier) => {
            const count = activeOrVisiblePackages.filter(
              (p) => p.carrier === carrier
            ).length;
            return (
              <button
                key={carrier}
                type="button"
                onClick={() => setCarrierFilter(carrier)}
                className={cn(
                  "rounded-sm px-3 py-1.5 font-mono-num text-xs font-semibold transition-colors",
                  carrierFilter === carrier
                    ? "bg-emerald-500 text-zinc-950"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                {carrier} ({count})
              </button>
            );
          })}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-[var(--border-subtle)] accent-emerald-500"
          />
          Show Archived
        </label>
      </div>

      {packages.length === 0 ? (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-6 text-center">
          <p className="font-display text-base font-bold text-[var(--text-primary)]">
            No Plans Saved in Database Yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Public pages are currently showing the 11 fallback carrier plans.
            Click below to import them into your database so Admin and Public
            plans stay 100% synced.
          </p>
          <button
            type="button"
            disabled={syncingDefaults}
            onClick={() => void handleSyncDefaultPlans()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", syncingDefaults && "animate-spin")}
            />
            Import Default 11 Carrier Plans
          </button>
        </div>
      ) : visiblePackages.length === 0 ? (
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No plans found for {carrierFilter}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {visiblePackages.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-hover)]"
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    {pkg.carrier && (
                      <span className="mb-1 inline-block rounded-sm border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        {pkg.carrier}
                      </span>
                    )}
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {pkg.name}
                    </h3>
                    <p className="mt-0.5 font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      LKR {pkg.priceLkr.toLocaleString("en-US")}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPackage(pkg)}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${pkg.name}`}
                      onClick={() => setDeleteTarget(pkg)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-500/25 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <p className="mb-1 font-mono-num text-xs text-[var(--text-primary)]">
                  {pkg.gbLimit === 0 ? "Unlimited" : `${pkg.gbLimit} GB`} ·{" "}
                  {pkg.durationDays} days ·{" "}
                  {pkg.deviceLimit === 0
                    ? "Unlimited devices"
                    : `${pkg.deviceLimit} devices`}
                </p>
                <p className="mb-3 font-mono-num text-[11px] text-[var(--text-muted)]">
                  Server IDs: {(pkg.inboundIds || [1]).join(", ")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  disabled={Boolean(togglingId)}
                  onClick={() => void handleQuickToggle(pkg, "active")}
                  className={cn(
                    "rounded-sm border px-2.5 py-0.5 font-mono-num text-[11px] font-semibold transition-colors",
                    pkg.active
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]"
                  )}
                >
                  {pkg.active ? "VISIBLE" : "HIDDEN"}
                </button>

                <button
                  type="button"
                  disabled={Boolean(togglingId)}
                  onClick={() => void handleQuickToggle(pkg, "popular")}
                  className={cn(
                    "rounded-sm border px-2.5 py-0.5 font-mono-num text-[11px] font-semibold transition-colors",
                    pkg.popular
                      ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]"
                  )}
                >
                  {pkg.popular ? "POPULAR" : "STANDARD"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Plan Modal */}
      {pkgDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-modal-title"
          onClick={() => !pkgSaving && setPkgDialogOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2
                id="pkg-modal-title"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                {pkgForm.id ? "Edit VPN Plan" : "Create VPN Plan"}
              </h2>
              <button
                type="button"
                disabled={pkgSaving}
                onClick={() => setPkgDialogOpen(false)}
                aria-label="Close plan modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pkgError && (
              <div className="mb-4 rounded-md border-l-2 border-red-500 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
                {pkgError}
              </div>
            )}

            <form onSubmit={handleSavePackage} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="pkg-name" className={labelCls}>
                    Plan Name *
                  </label>
                  <input
                    id="pkg-name"
                    type="text"
                    required
                    value={pkgForm.name}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="pkg-carrier" className={labelCls}>
                    Carrier *
                  </label>
                  <select
                    id="pkg-carrier"
                    value={pkgForm.carrier}
                    onChange={(e) =>
                      setPkgForm((p) => ({
                        ...p,
                        carrier: e.target.value as CarrierName,
                      }))
                    }
                    className={inputCls}
                  >
                    {CARRIERS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="pkg-badge" className={labelCls}>
                    Badge (optional)
                  </label>
                  <input
                    id="pkg-badge"
                    type="text"
                    placeholder="e.g. Popular, New"
                    value={pkgForm.badge}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, badge: e.target.value }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="pkg-server-label" className={labelCls}>
                    Server Label
                  </label>
                  <input
                    id="pkg-server-label"
                    type="text"
                    value={pkgForm.serverLabel}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, serverLabel: e.target.value }))
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="pkg-sort" className={labelCls}>
                    Sort Order
                  </label>
                  <input
                    id="pkg-sort"
                    type="number"
                    value={pkgForm.sortOrder}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, sortOrder: e.target.value }))
                    }
                    className={cn(inputCls, "font-mono-num")}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pkg-desc" className={labelCls}>
                  Description
                </label>
                <input
                  id="pkg-desc"
                  type="text"
                  value={pkgForm.description}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="pkg-highlights" className={labelCls}>
                  Highlights (one per line)
                </label>
                <textarea
                  id="pkg-highlights"
                  rows={2}
                  placeholder="No Speed Limit&#10;Renewable"
                  value={pkgForm.highlights}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, highlights: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="pkg-price" className={labelCls}>
                    Price (LKR) *
                  </label>
                  <input
                    id="pkg-price"
                    type="number"
                    required
                    value={pkgForm.priceLkr}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, priceLkr: e.target.value }))
                    }
                    className={cn(inputCls, "font-mono-num")}
                  />
                </div>
                <div>
                  <label htmlFor="pkg-gb" className={labelCls}>
                    GB (0 = Unlim.) *
                  </label>
                  <input
                    id="pkg-gb"
                    type="number"
                    required
                    value={pkgForm.gbLimit}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, gbLimit: e.target.value }))
                    }
                    className={cn(inputCls, "font-mono-num")}
                  />
                </div>
                <div>
                  <label htmlFor="pkg-days" className={labelCls}>
                    Days *
                  </label>
                  <input
                    id="pkg-days"
                    type="number"
                    required
                    value={pkgForm.durationDays}
                    onChange={(e) =>
                      setPkgForm((p) => ({
                        ...p,
                        durationDays: e.target.value,
                      }))
                    }
                    className={cn(inputCls, "font-mono-num")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pkg-rec-tier" className={labelCls}>
                    Recommended Tier
                  </label>
                  <select
                    id="pkg-rec-tier"
                    value={pkgForm.recommendedTierGb}
                    onChange={(e) =>
                      setPkgForm((p) => ({
                        ...p,
                        recommendedTierGb: e.target.value as "50" | "150" | "0",
                      }))
                    }
                    className={inputCls}
                  >
                    <option value="50">50 GB (Standard)</option>
                    <option value="150">150 GB (Router / Heavy)</option>
                    <option value="0">Unlimited GB</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pkg-activation-note" className={labelCls}>
                    ISP Activation Note
                  </label>
                  <input
                    id="pkg-activation-note"
                    type="text"
                    placeholder="e.g., Matches Rs. 224 25GB pack"
                    value={pkgForm.ispActivationNote}
                    onChange={(e) =>
                      setPkgForm((p) => ({
                        ...p,
                        ispActivationNote: e.target.value,
                      }))
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <p className={labelCls}>3-Tier Pricing (LKR)</p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="pkg-t50" className="mb-1 block text-[11px] text-[var(--text-muted)]">
                      50 GB Price
                    </label>
                    <input
                      id="pkg-t50"
                      type="number"
                      value={pkgForm.tier50Price}
                      onChange={(e) =>
                        setPkgForm((p) => ({ ...p, tier50Price: e.target.value }))
                      }
                      className={cn(inputCls, "font-mono-num")}
                    />
                  </div>
                  <div>
                    <label htmlFor="pkg-t150" className="mb-1 block text-[11px] text-[var(--text-muted)]">
                      150 GB Price
                    </label>
                    <input
                      id="pkg-t150"
                      type="number"
                      value={pkgForm.tier150Price}
                      onChange={(e) =>
                        setPkgForm((p) => ({ ...p, tier150Price: e.target.value }))
                      }
                      className={cn(inputCls, "font-mono-num")}
                    />
                  </div>
                  <div>
                    <label htmlFor="pkg-t0" className="mb-1 block text-[11px] text-[var(--text-muted)]">
                      Unlimited Price
                    </label>
                    <input
                      id="pkg-t0"
                      type="number"
                      value={pkgForm.tierUnlimitedPrice}
                      onChange={(e) =>
                        setPkgForm((p) => ({
                          ...p,
                          tierUnlimitedPrice: e.target.value,
                        }))
                      }
                      className={cn(inputCls, "font-mono-num")}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pkg-devices" className={labelCls}>
                    Device Limit (0 = Unlim.) *
                  </label>
                  <input
                    id="pkg-devices"
                    type="number"
                    required
                    value={pkgForm.deviceLimit}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, deviceLimit: e.target.value }))
                    }
                    className={cn(inputCls, "font-mono-num")}
                  />
                </div>
                <div>
                  <label htmlFor="pkg-inbounds" className={labelCls}>
                    Server Inbound IDs (comma-sep)
                  </label>
                  <input
                    id="pkg-inbounds"
                    type="text"
                    value={pkgForm.inboundIds}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, inboundIds: e.target.value }))
                    }
                    className={cn(inputCls, "font-mono-num")}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={pkgForm.active}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, active: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[var(--border-subtle)] accent-emerald-500"
                  />
                  Visible on Store
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={pkgForm.popular}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, popular: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[var(--border-subtle)] accent-emerald-500"
                  />
                  Popular
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={pkgForm.p2pRestricted}
                    onChange={(e) =>
                      setPkgForm((p) => ({
                        ...p,
                        p2pRestricted: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[var(--border-subtle)] accent-emerald-500"
                  />
                  No Torrent / P2P
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  disabled={pkgSaving}
                  onClick={() => setPkgDialogOpen(false)}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pkgSaving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
                >
                  {pkgSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {pkgSaving ? "Saving..." : "Save Plan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Plan Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pkg-delete-title"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="pkg-delete-title"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Delete Plan?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Are you sure you want to permanently delete{" "}
              <strong className="text-[var(--text-primary)]">
                {deleteTarget.name}
              </strong>
              ? Existing customer subscriptions will not be affected.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-md bg-red-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-600 disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
