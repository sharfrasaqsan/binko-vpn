"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

const WHATSAPP_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim() || "";
const TELEGRAM_URL = process.env.NEXT_PUBLIC_TELEGRAM_URL?.trim() || "";

export default function SupportFab() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const hasWhatsApp = Boolean(WHATSAPP_URL);
  const hasTelegram = Boolean(TELEGRAM_URL);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (!hasWhatsApp && !hasTelegram) {
    return null;
  }

  const handleClick = () => {
    if (hasWhatsApp && !hasTelegram) {
      window.open(WHATSAPP_URL, "_blank", "noopener,noreferrer");
      return;
    }
    if (!hasWhatsApp && hasTelegram) {
      window.open(TELEGRAM_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setOpen((prev) => !prev);
  };

  return (
    <div ref={containerRef} className="fixed right-6 bottom-6 z-40">
      {open && (
        <div className="mb-3 w-56 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xl">
          {hasWhatsApp && (
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-[var(--bg-inset)]"
            >
              <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  WhatsApp Support
                </p>
                <p className="text-xs text-[var(--text-muted)]">Fast reply</p>
              </div>
            </a>
          )}
          {hasTelegram && (
            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-[var(--bg-inset)]"
            >
              <Send className="h-4 w-4 text-[var(--accent)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Telegram Support
                </p>
                <p className="text-xs text-[var(--text-muted)]">@binkovpn</p>
              </div>
            </a>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        aria-label="Contact support"
        aria-expanded={open}
        title="Need help? Chat with Binko Support"
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--bg-surface)] px-4 py-2.5 text-[var(--text-primary)] shadow-lg transition-colors hover:bg-[var(--bg-inset)]"
      >
        {open ? (
          <X className="h-4 w-4 text-[var(--accent)]" />
        ) : (
          <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
        )}
        <span className="font-mono-num text-xs font-bold tracking-[0.04em]">
          SUPPORT
        </span>
      </button>
    </div>
  );
}
