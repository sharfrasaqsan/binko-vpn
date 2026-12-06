"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, QrCode, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";

interface QrCodeModalProps {
  open: boolean;
  onClose: () => void;
  packageName: string;
  subscriptionUrl: string;
  vlessLink: string;
  onCopy: (text: string, label: string) => void;
}

export default function QrCodeModal({
  open,
  onClose,
  packageName,
  subscriptionUrl,
  vlessLink,
  onCopy,
}: QrCodeModalProps) {
  const [mode, setMode] = useState<"sub" | "vless">("sub");

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeValue = mode === "sub" ? subscriptionUrl : vlessLink;
  const activeLabel =
    mode === "sub" ? "Subscription Link" : "Direct VLESS Link";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[var(--accent)]" />
              <span className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Quick Connect QR
              </span>
            </div>
            <h2
              id="qr-modal-title"
              className="truncate font-display text-lg font-bold text-[var(--text-primary)]"
            >
              {packageName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div
          className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1"
          role="tablist"
          aria-label="QR Code Mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "sub"}
            onClick={() => setMode("sub")}
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              mode === "sub"
                ? "bg-emerald-500 text-zinc-950"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            Subscription Link
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "vless"}
            onClick={() => setMode("vless")}
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              mode === "vless"
                ? "bg-emerald-500 text-zinc-950"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            Direct VLESS
          </button>
        </div>

        {/* QR Code Frame */}
        <div className="mb-3 flex flex-col items-center">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            {activeValue ? (
              <QRCodeSVG
                value={activeValue}
                size={220}
                bgColor="#FFFFFF"
                fgColor="#09090B"
                level="M"
              />
            ) : (
              <div className="flex h-[220px] w-[220px] items-center justify-center text-xs text-zinc-500">
                Link unavailable
              </div>
            )}
          </div>
        </div>

        <p className="mb-4 text-center text-xs leading-relaxed text-[var(--text-muted)]">
          {mode === "sub"
            ? "Recommended: scan in Hiddify or v2rayNG so your app can auto-update server configs."
            : "Direct VLESS URI for manual import into compatible Xray/VLESS clients."}
        </p>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!activeValue}
            onClick={() => onCopy(activeValue, activeLabel)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="h-4 w-4" />
            Copy {mode === "sub" ? "Subscription" : "VLESS"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
