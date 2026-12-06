import Link from "next/link";
import BinkoLogo from "@/components/BinkoLogo";

const WHATSAPP_URL = process.env.NEXT_PUBLIC_WHATSAPP_URL?.trim() || "";
const TELEGRAM_URL = process.env.NEXT_PUBLIC_TELEGRAM_URL?.trim() || "";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Column 1: Brand & Status */}
          <div className="md:col-span-5">
            <div className="mb-3">
              <BinkoLogo size={28} withWordmark showVpnBadge />
            </div>
            <p className="mb-5 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
              Unthrottled VLESS + Reality infrastructure engineered for Sri
              Lankan ISPs with low-latency Singapore routing and strict zero-log
              privacy.
            </p>
            <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
              <span className="pulse-dot" />
              <span className="font-mono-num text-[11px] font-semibold text-[var(--text-muted)]">
                SG-REALITY-01 · OPERATIONAL
              </span>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="md:col-span-3">
            <p className="font-mono-num mb-4 text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)]">
              NAVIGATION
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link
                  href="/"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  Plans &amp; Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/guide"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  Setup Guide
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  Member Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Protocol & Support */}
          <div className="md:col-span-4">
            <p className="font-mono-num mb-4 text-[11px] font-bold tracking-[0.08em] text-[var(--text-muted)]">
              INFRASTRUCTURE &amp; SUPPORT
            </p>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>Protocol: VLESS + XTLS-Vision</li>
              <li>Payments: LKR Bank Transfer</li>
              {WHATSAPP_URL && (
                <li>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--accent)]"
                  >
                    WhatsApp Support →
                  </a>
                </li>
              )}
              {TELEGRAM_URL && (
                <li>
                  <a
                    href={TELEGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[var(--accent)]"
                  >
                    Telegram Support →
                  </a>
                </li>
              )}
              {!WHATSAPP_URL && !TELEGRAM_URL && (
                <li>
                  <Link
                    href="/guide"
                    className="transition-colors hover:text-[var(--accent)]"
                  >
                    Connection Help →
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="my-8 border-t border-[var(--border-subtle)]" />

        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-[var(--text-muted)]">
            © 2026 Binko (binko.com.lk). All rights reserved.
          </p>
          <p className="font-mono-num text-xs text-[var(--text-muted)]">
            PORT :443 · ZERO-LOG POLICY
          </p>
        </div>
      </div>
    </footer>
  );
}
