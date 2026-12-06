"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Loader2,
  Package,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { collection, deleteDoc, doc, setDoc } from "firebase/firestore";
import { cn } from "@/lib/cn";
import { getFirebaseDb } from "@/lib/firebase/client";
import type { BankDetails, VpnPackage } from "@/types";

interface AdminSettingsTabProps {
  packages: VpnPackage[];
  initialBankDetails: BankDetails | null;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

interface PackageFormState {
  id?: string;
  name: string;
  description: string;
  priceLkr: string;
  gbLimit: string;
  durationDays: string;
  deviceLimit: string;
  inboundIds: string;
  sortOrder: string;
  active: boolean;
  popular: boolean;
}

const EMPTY_PKG_FORM: PackageFormState = {
  name: "",
  description: "",
  priceLkr: "1450",
  gbLimit: "150",
  durationDays: "30",
  deviceLimit: "4",
  inboundIds: "1,2",
  sortOrder: "1",
  active: true,
  popular: false,
};

const inputCls =
  "w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none";

const labelCls =
  "mb-1.5 block text-xs font-semibold text-[var(--text-muted)]";

export default function AdminSettingsTab({
  packages,
  initialBankDetails,
  onRefresh,
  onToast,
}: AdminSettingsTabProps) {
  const [pkgDialogOpen, setPkgDialogOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState<PackageFormState>(EMPTY_PKG_FORM);
  const [pkgSaving, setPkgSaving] = useState(false);
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VpnPackage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [bankForm, setBankForm] = useState<BankDetails>(
    initialBankDetails ?? {
      bankName: "",
      accountName: "",
      accountNumber: "",
      branch: "",
      instructions: "",
    }
  );
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);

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

  const openNewPackage = () => {
    setPkgError(null);
    setPkgForm({
      ...EMPTY_PKG_FORM,
      sortOrder: String(packages.length + 1),
    });
    setPkgDialogOpen(true);
  };

  const openEditPackage = (pkg: VpnPackage) => {
    setPkgError(null);
    setPkgForm({
      id: pkg.id,
      name: pkg.name,
      description: pkg.description,
      priceLkr: String(pkg.priceLkr),
      gbLimit: String(pkg.gbLimit),
      durationDays: String(pkg.durationDays),
      deviceLimit: String(pkg.deviceLimit),
      inboundIds: (pkg.inboundIds || [1]).join(","),
      sortOrder: String(pkg.sortOrder ?? 1),
      active: pkg.active,
      popular: pkg.popular,
    });
    setPkgDialogOpen(true);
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
    if (!Number.isFinite(deviceLimit) || deviceLimit <= 0) {
      setPkgError("Device limit must be at least 1.");
      return;
    }

    setPkgSaving(true);
    try {
      const db = getFirebaseDb();
      const targetRef = pkgForm.id
        ? doc(db, "packages", pkgForm.id)
        : doc(collection(db, "packages"));

      const payload: VpnPackage = {
        id: targetRef.id,
        name: pkgForm.name.trim(),
        description: pkgForm.description.trim(),
        priceLkr,
        gbLimit,
        durationDays,
        deviceLimit,
        inboundIds: inboundIds.length > 0 ? inboundIds : [1],
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 1,
        active: pkgForm.active,
        popular: pkgForm.popular,
      };

      await setDoc(targetRef, payload, { merge: true });
      setPkgDialogOpen(false);
      onToast(pkgForm.id ? "Plan updated." : "Plan created.");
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
      onToast(`Deleted ${deleteTarget.name}.`);
      setDeleteTarget(null);
      await onRefresh();
    } catch {
      onToast("Failed to delete plan.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankError(null);

    if (
      !bankForm.bankName.trim() ||
      !bankForm.accountName.trim() ||
      !bankForm.accountNumber.trim()
    ) {
      setBankError("Bank Name, Account Name, and Account Number are required.");
      return;
    }

    setBankSaving(true);
    try {
      const db = getFirebaseDb();
      await setDoc(doc(db, "settings", "bankDetails"), {
        bankName: bankForm.bankName.trim(),
        accountName: bankForm.accountName.trim(),
        accountNumber: bankForm.accountNumber.trim(),
        branch: bankForm.branch.trim(),
        instructions: bankForm.instructions.trim(),
      });
      onToast("Bank transfer details saved.");
      await onRefresh();
    } catch {
      setBankError("Failed to save bank details.");
    } finally {
      setBankSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: VPN Plans */}
      <section aria-labelledby="packages-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[var(--accent)]" />
              <h2
                id="packages-heading"
                className="font-display text-lg font-bold text-[var(--text-primary)]"
              >
                VPN Plans
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Manage the plans shown on the Pricing page. Click Visible/Hidden
              to show or hide a plan.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewPackage}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Plan
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-hover)]"
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {pkg.name}
                    </h3>
                    <p className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      LKR {pkg.priceLkr.toLocaleString("en-US")}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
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
                      Delete
                    </button>
                  </div>
                </div>

                <p className="mb-1 font-mono-num text-xs text-[var(--text-primary)]">
                  {pkg.gbLimit === 0 ? "Unlimited" : `${pkg.gbLimit} GB`} ·{" "}
                  {pkg.durationDays} days · {pkg.deviceLimit} devices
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
      </section>

      {/* Section 2: Bank Transfer Details */}
      <section aria-labelledby="bank-heading">
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[var(--accent)]" />
            <h2
              id="bank-heading"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Bank Transfer Details
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            These bank details are shown to customers on the Checkout page.
          </p>
        </div>

        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
          {bankError && (
            <div className="mb-4 rounded-md border-l-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
              {bankError}
            </div>
          )}

          <form
            onSubmit={handleSaveBankDetails}
            noValidate
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bank-name" className={labelCls}>
                  Bank Name *
                </label>
                <input
                  id="bank-name"
                  type="text"
                  required
                  value={bankForm.bankName}
                  onChange={(e) =>
                    setBankForm((prev) => ({
                      ...prev,
                      bankName: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="bank-branch" className={labelCls}>
                  Branch
                </label>
                <input
                  id="bank-branch"
                  type="text"
                  value={bankForm.branch}
                  onChange={(e) =>
                    setBankForm((prev) => ({ ...prev, branch: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="bank-account-name" className={labelCls}>
                  Account Name *
                </label>
                <input
                  id="bank-account-name"
                  type="text"
                  required
                  value={bankForm.accountName}
                  onChange={(e) =>
                    setBankForm((prev) => ({
                      ...prev,
                      accountName: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="bank-account-number" className={labelCls}>
                  Account Number *
                </label>
                <input
                  id="bank-account-number"
                  type="text"
                  required
                  value={bankForm.accountNumber}
                  onChange={(e) =>
                    setBankForm((prev) => ({
                      ...prev,
                      accountNumber: e.target.value,
                    }))
                  }
                  className={cn(inputCls, "font-mono-num")}
                />
              </div>
            </div>

            <div>
              <label htmlFor="bank-instructions" className={labelCls}>
                Customer Transfer Instructions
              </label>
              <textarea
                id="bank-instructions"
                rows={3}
                value={bankForm.instructions}
                onChange={(e) =>
                  setBankForm((prev) => ({
                    ...prev,
                    instructions: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={bankSaving}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {bankSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {bankSaving ? "Saving..." : "Save Bank Details"}
            </button>
          </form>
        </div>
      </section>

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
                  <label htmlFor="pkg-devices" className={labelCls}>
                    Device Limit *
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

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={pkgForm.active}
                    onChange={(e) =>
                      setPkgForm((p) => ({ ...p, active: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-[var(--border-subtle)] accent-emerald-500"
                  />
                  Visible on Pricing Page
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
                  Highlight as Popular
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
