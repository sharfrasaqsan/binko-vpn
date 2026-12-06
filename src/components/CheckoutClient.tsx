"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Landmark,
  Loader2,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useAuth } from "@/context/AuthContext";
import {
  DATA_TIERS,
  DEFAULT_CARRIER_PACKAGES,
  calculatePlanPrice,
} from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { getFirebaseDb, getFirebaseStorage } from "@/lib/firebase/client";
import type { BankDetails, VpnPackage } from "@/types";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

function generateRemarkCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getFileExtension(file: File): string {
  switch (file.type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default: {
      const parts = file.name.split(".");
      return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "bin";
    }
  }
}

interface CheckoutClientProps {
  packageId: string;
}

export default function CheckoutClient({ packageId }: CheckoutClientProps) {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const renewSubId = searchParams.get("renew")?.trim() || undefined;
  const isRenewal = Boolean(renewSubId);

  const gbParam = searchParams.get("gb");
  const monthsParam = Number(searchParams.get("months") || "1");
  const selectedMonths: 1 | 2 | 3 =
    monthsParam === 2 || monthsParam === 3 ? monthsParam : 1;

  const [remarkCode] = useState<string>(() => generateRemarkCode());
  const [overrideGb, setOverrideGb] = useState<number | null>(null);
  const [bankReferenceNote, setBankReferenceNote] = useState("");
  const [pkg, setPkg] = useState<VpnPackage | null>(null);
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      const qs = searchParams.toString();
      const nextUrl = qs
        ? `/checkout/${packageId}?${qs}`
        : `/checkout/${packageId}`;
      router.replace(`/login?next=${encodeURIComponent(nextUrl)}`);
    }
  }, [authLoading, user, router, packageId, searchParams]);

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const loadCheckoutData = async () => {
      try {
        const db = getFirebaseDb();
        const [pkgSnap, bankSnap] = await Promise.all([
          getDoc(doc(db, "packages", packageId)),
          getDoc(doc(db, "settings", "bankDetails")),
        ]);

        if (!active) return;

        let resolvedPkg: VpnPackage | null = null;
        if (pkgSnap.exists()) {
          resolvedPkg = {
            ...(pkgSnap.data() as Omit<VpnPackage, "id">),
            id: pkgSnap.id,
          };
        } else {
          resolvedPkg =
            DEFAULT_CARRIER_PACKAGES.find((p) => p.id === packageId) ?? null;
        }

        if (!resolvedPkg) {
          setLoadError("Selected VPN package was not found.");
          setDataLoading(false);
          return;
        }

        if (!resolvedPkg.active) {
          setLoadError("This package is currently unavailable.");
          setDataLoading(false);
          return;
        }

        setPkg(resolvedPkg);
        setBankDetails(
          bankSnap.exists()
            ? (bankSnap.data() as BankDetails)
            : {
                bankName: "Sampath Bank",
                accountName: "Binko Digital Services",
                accountNumber: "102655299527",
                branch: "Colombo Main Branch",
                instructions:
                  "Put ONLY the 6-character transfer remark code in your bank transfer remark.",
              }
        );
      } catch {
        if (active) {
          setLoadError("Unable to load checkout details. Please try again.");
        }
      } finally {
        if (active) {
          setDataLoading(false);
        }
      }
    };

    void loadCheckoutData();
    return () => {
      active = false;
    };
  }, [authLoading, user, packageId]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!copyToast) return;
    const timer = window.setTimeout(() => {
      setCopyToast(null);
      setCopiedKey(null);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [copyToast]);

  const availableTiers = pkg?.pricingTiers?.length
    ? pkg.pricingTiers
    : DATA_TIERS;
  const parsedGb =
    overrideGb ??
    (gbParam !== null ? Number(gbParam) : pkg?.recommendedTierGb ?? pkg?.gbLimit ?? 50);
  const matchedTier =
    availableTiers.find((t) => t.gbLimit === parsedGb) ?? availableTiers[0];
  const monthlyPrice = matchedTier
    ? matchedTier.priceLkr
    : pkg?.priceLkr ?? 200;
  const pricing = calculatePlanPrice(monthlyPrice, selectedMonths);
  const effectiveGbLimit = parsedGb === 0 ? 0 : parsedGb * selectedMonths;
  const effectiveDays = selectedMonths * 30;

  const handleSelectedFile = (candidate: File | null) => {
    setSubmitError(null);
    if (!candidate) return;

    if (!ALLOWED_MIME_TYPES.includes(candidate.type)) {
      setSubmitError(
        "Unsupported file type. Please upload a JPG, PNG, WEBP image or PDF."
      );
      return;
    }

    if (candidate.size >= MAX_FILE_SIZE_BYTES) {
      setSubmitError("File is too large. Maximum allowed size is 5 MB.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFile(candidate);
    if (candidate.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(candidate));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleClearFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const copyText = async (value: string, label: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setCopyToast(`${label} copied`);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !pkg || isAdmin) return;

    if (!file) {
      setSubmitError(
        "Please upload your payment receipt before submitting your order."
      );
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const db = getFirebaseDb();
      const storage = getFirebaseStorage();

      const orderRef = doc(collection(db, "orders"));
      const orderId = orderRef.id;
      const ext = getFileExtension(file);
      const slipStoragePath = `slips/${user.uid}/${orderId}.${ext}`;
      const storageRef = ref(storage, slipStoragePath);

      await uploadBytes(storageRef, file, { contentType: file.type });
      const slipUrl = await getDownloadURL(storageRef);

      const finalReference = bankReferenceNote.trim()
        ? `${remarkCode} (${bankReferenceNote.trim()})`
        : remarkCode;

      await setDoc(orderRef, {
        id: orderId,
        userId: user.uid,
        userEmail: user.email || "",
        packageId: pkg.id,
        packageSnapshot: {
          name: pkg.name,
          priceLkr: pricing.total,
          gbLimit: effectiveGbLimit,
          durationDays: effectiveDays,
          deviceLimit: pkg.deviceLimit,
          inboundIds: pkg.inboundIds,
        },
        orderType: isRenewal ? "renewal" : "new",
        ...(isRenewal && renewSubId ? { targetSubscriptionId: renewSubId } : {}),
        amountLkr: pricing.total,
        bankReference: finalReference,
        slipUrl,
        slipStoragePath,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setSubmittedOrderId(orderId);
    } catch {
      setSubmitError(
        "Failed to upload payment slip. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user || dataLoading) {
    return (
      <div className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
        <p className="font-mono-num text-xs tracking-[0.06em] text-[var(--text-muted)]">
          PREPARING CHECKOUT INVOICE...
        </p>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-16">
        <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md border border-amber-500/35 bg-amber-500/10 text-amber-500">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Management Account Only
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Admin accounts are restricted to order verification, subscription
            management, and settings. Purchasing VPN plans is disabled.
          </p>
          <Link
            href="/admin"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            Open Admin Console
          </Link>
        </div>
      </div>
    );
  }

  if (loadError || !pkg) {
    return (
      <div className="mx-auto w-full max-w-md px-4 py-16">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Package Unavailable
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {loadError || "Unable to find the requested package."}
          </p>
          <Link
            href="/pricing"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  if (submittedOrderId) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-16 md:py-24">
        <div className="rounded-xl border border-emerald-500/40 bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/12 text-[var(--accent)]">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <p className="font-mono-num mb-2 text-xs font-bold tracking-[0.08em] text-[var(--accent)]">
            ORDER #{submittedOrderId.slice(0, 8).toUpperCase()}
          </p>

          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Payment Slip Submitted — Pending Verification
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
            Your order for{" "}
            <strong className="text-[var(--text-primary)]">{pkg.name}</strong>{" "}
            (Remark:{" "}
            <span className="font-mono-num font-bold text-[var(--text-primary)]">
              {remarkCode}
            </span>
            ) has been received. Once verified, your VPN link and QR code will
            appear automatically in your Dashboard.
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
            >
              Go to Dashboard
            </Link>
            <Link
              href="/guide"
              className="inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-6 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              Setup Guide
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono-num mb-1 text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
            BANK TRANSFER CHECKOUT
          </p>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Complete Payment
          </h1>
        </div>

        <Link
          href="/pricing"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Plans</span>
        </Link>
      </div>

      {/* 2-Column Invoice Layout */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Step 01 & Step 02 */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 01: Bank Transfer Details */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2.5">
              <Landmark className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="font-mono-num text-xs font-bold tracking-[0.08em] text-[var(--text-primary)]">
                STEP 01 — BANK TRANSFER DETAILS
              </h2>
            </div>

            {/* Remark Code Highlight */}
            <div className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/8 p-4">
              <p className="font-mono-num mb-1.5 text-[11px] font-bold tracking-[0.08em] text-[var(--warning)]">
                PUT THIS CODE IN TRANSFER REMARK
              </p>
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono-num text-2xl font-bold tracking-[0.16em] text-[var(--text-primary)]">
                  {remarkCode}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(remarkCode, "Remark code", "remark")
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-[var(--warning)] transition-colors hover:bg-amber-500/25"
                >
                  {copiedKey === "remark" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                Only this code—do not write &ldquo;vpn&rdquo; or unrelated notes
                so we can verify faster.
              </p>
            </div>

            {/* Account Rows */}
            {bankDetails && (
              <div className="space-y-2.5">
                {[
                  { key: "bank", label: "Bank Name", value: bankDetails.bankName },
                  {
                    key: "accountName",
                    label: "Account Name",
                    value: bankDetails.accountName,
                  },
                  {
                    key: "branch",
                    label: "Branch",
                    value: bankDetails.branch || "Main Branch",
                  },
                  {
                    key: "accountNumber",
                    label: "Account Number",
                    value: bankDetails.accountNumber,
                    highlight: true,
                  },
                  {
                    key: "amount",
                    label: "Exact Amount",
                    value: `LKR ${pricing.total.toLocaleString("en-US")}`,
                    copyValue: String(pricing.total),
                    highlight: true,
                  },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-3"
                  >
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "font-mono-num text-sm font-bold",
                          row.highlight
                            ? "text-[var(--accent)]"
                            : "text-[var(--text-primary)]"
                        )}
                      >
                        {row.value}
                      </span>
                      <button
                        type="button"
                        aria-label={`Copy ${row.label}`}
                        onClick={() =>
                          void copyText(
                            row.copyValue ?? row.value,
                            row.label,
                            row.key
                          )
                        }
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {copiedKey === row.key ? (
                          <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Step 02: Upload Payment Slip */}
          <form
            id="checkout-slip-form"
            onSubmit={handleSubmit}
            noValidate
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <UploadCloud className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="font-mono-num text-xs font-bold tracking-[0.08em] text-[var(--text-primary)]">
                STEP 02 — UPLOAD PAYMENT SLIP
              </h2>
            </div>

            {submitError && (
              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-[var(--danger)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              hidden
              onChange={(e) =>
                handleSelectedFile(e.target.files?.[0] ?? null)
              }
            />

            {!file ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleSelectedFile(e.dataTransfer.files?.[0] ?? null);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                  isDragging
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-[var(--border-hover)] bg-[var(--bg-inset)] hover:border-emerald-500"
                )}
              >
                <UploadCloud className="mb-3 h-9 w-9 text-[var(--accent)]" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Drag &amp; drop payment slip here, or click to browse
                </p>
                <p className="font-mono-num mt-1 text-[11px] text-[var(--text-muted)]">
                  JPG, PNG, WEBP, OR PDF · MAX 5 MB
                </p>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-dashed border-emerald-500/60 bg-[var(--bg-inset)] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {!previewUrl && (
                      <FileText className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {file.name}
                      </p>
                      <p className="font-mono-num text-xs text-[var(--text-muted)]">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearFile}
                    disabled={submitting}
                    aria-label="Remove selected slip"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Payment slip preview"
                    className="mt-3 max-h-60 w-full rounded-lg bg-[var(--bg-surface)] object-contain"
                  />
                )}
              </div>
            )}

            <div className="mt-4">
              <label
                htmlFor="bank-ref-note"
                className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]"
              >
                Bank Reference / Remarks (Optional)
              </label>
              <input
                id="bank-ref-note"
                type="text"
                value={bankReferenceNote}
                onChange={(e) => setBankReferenceNote(e.target.value)}
                disabled={submitting}
                placeholder="e.g., Online transfer ref #88421"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none transition-colors focus:border-emerald-500"
              />
            </div>
          </form>
        </div>

        {/* Right Column: Sticky Digital Receipt Summary */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono-num text-xs font-bold tracking-[0.08em] text-[var(--text-muted)]">
                ORDER RECEIPT
              </span>
              <span
                className={cn(
                  "font-mono-num rounded-md border px-2 py-0.5 text-[11px] font-bold",
                  isRenewal
                    ? "border-amber-500/40 bg-amber-500/10 text-[var(--warning)]"
                    : "border-emerald-500/40 bg-emerald-500/10 text-[var(--accent)]"
                )}
              >
                {isRenewal ? "RENEWAL" : "NEW"}
              </span>
            </div>

            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {pkg.name}
            </h2>
            <p className="font-mono-num mt-1 text-xs text-[var(--text-muted)]">
              {pkg.carrier || "Binko"} · {pkg.serverLabel || "SG SERVER"}
            </p>

            {/* Tier Selector on Checkout */}
            <div className="mt-4">
              <label
                htmlFor="checkout-tier-select"
                className="font-mono-num mb-1.5 block text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)]"
              >
                SELECTED GB TIER
              </label>
              <select
                id="checkout-tier-select"
                value={parsedGb}
                disabled={submitting}
                onChange={(e) => setOverrideGb(Number(e.target.value))}
                className="font-mono-num w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              >
                {availableTiers.map((tier) => {
                  const isRec = pkg.recommendedTierGb === tier.gbLimit;
                  return (
                    <option key={tier.gbLimit} value={tier.gbLimit}>
                      {tier.label} — LKR {tier.priceLkr}
                      {isRec ? " (Recommended)" : ""}
                    </option>
                  );
                })}
              </select>
              {pkg.ispActivationNote && (
                <p className="mt-2 rounded-lg border-l-2 border-amber-500 bg-amber-500/10 px-3 py-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                  {pkg.ispActivationNote}
                </p>
              )}
            </div>

            <div className="my-5 space-y-2.5 border-y border-dashed border-[var(--border-subtle)] py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Data Quota</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {effectiveGbLimit === 0
                    ? "UNLIMITED"
                    : `${effectiveGbLimit} GB`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Validity</span>
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                  {effectiveDays} Days
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-muted)]">Remark Code</span>
                <span className="font-mono-num font-bold text-[var(--warning)]">
                  {remarkCode}
                </span>
              </div>
            </div>

            <div className="mb-5 flex items-baseline justify-between">
              <span className="text-sm font-semibold text-[var(--text-muted)]">
                Total Payable
              </span>
              <span className="font-mono-num text-2xl font-bold text-[var(--accent)]">
                LKR {pricing.total.toLocaleString("en-US")}
              </span>
            </div>

            <button
              type="submit"
              form="checkout-slip-form"
              disabled={submitting || !file}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {submitting
                  ? "Uploading & Submitting..."
                  : "Submit Payment Slip"}
              </span>
            </button>

            <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
              Verification typically completes within 5–30 minutes during active
              hours.
            </p>
          </div>
        </div>
      </div>

      {/* Lightweight Copy Toast */}
      {copyToast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-emerald-500/40 bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--accent)] shadow-xl">
          {copyToast}
        </div>
      )}
    </div>
  );
}
