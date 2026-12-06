import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import PackageStore from "@/components/PackageStore";
import { getActivePackages } from "@/lib/data/packages";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildServiceOfferSchema,
} from "@/lib/seo";
import type { VpnPackage } from "@/types";

export const metadata: Metadata = {
  title: "LKR Pricing & Plans — VLESS + Reality VPN",
  description:
    "Compare Binko VPN LKR plans for SLT, Dialog, Mobitel, Hutch, and Airtel with 10 Gbps Singapore nodes, live GB telemetry, and instant bank transfer activation.",
  alternates: {
    canonical: "/pricing",
  },
};

const INCLUDED_SPECS = [
  "PORT 443 REALITY STEALTH",
  "AUTO-UPDATING SUB URL",
  "LIVE GB TELEMETRY",
  "DIRECT WHATSAPP / TG SUPPORT",
];

async function PricingPackagesSection({
  packages,
  searchParams,
}: {
  packages: VpnPackage[];
  searchParams: Promise<{ renew?: string }>;
}) {
  const resolved = await searchParams;
  const renewId = resolved.renew?.trim() || undefined;

  return (
    <>
      {renewId && (
        <div className="mb-8 flex items-start gap-3 rounded-xl border border-[var(--accent)]/40 bg-emerald-500/10 px-4 py-3.5 text-sm text-[var(--text-primary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <p>
            Renewing your existing VPN subscription — select a plan below to
            extend your expiry and refresh your data quota while keeping the
            same VPN link.
          </p>
        </div>
      )}
      <PackageStore packages={packages} renewSubscriptionId={renewId} />
    </>
  );
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ renew?: string }>;
}) {
  const packages = await getActivePackages();

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <JsonLd data={buildServiceOfferSchema(packages)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Pricing", url: "/pricing" },
        ])}
      />
      {/* Header */}
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <p className="font-mono-num mb-3 text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
          TRANSPARENT LKR PRICING
        </p>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
          Choose Your Binko Plan
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--text-muted)]">
          Pay once via local bank transfer—no auto-renew surprises. Renew
          anytime while keeping the exact same VPN link.
        </p>
      </div>

      {/* Included in Every Plan Strip */}
      <div className="mb-12 grid grid-cols-1 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-2 lg:grid-cols-4">
        {INCLUDED_SPECS.map((spec, idx) => (
          <div
            key={spec}
            className={`flex items-center gap-2.5 border-[var(--border-subtle)] px-4 py-3.5 ${
              idx % 2 === 0 ? "sm:border-r" : "sm:border-r-0 lg:border-r"
            } ${idx < 3 ? "border-b lg:border-b-0" : ""} ${
              idx === 2 ? "sm:border-b-0" : ""
            } ${idx === 3 ? "lg:border-r-0" : ""}`}
          >
            <span className="pulse-dot shrink-0" />
            <span className="font-mono-num text-[11px] font-semibold tracking-[0.04em] text-[var(--text-muted)]">
              {spec}
            </span>
          </div>
        ))}
      </div>

      <Suspense fallback={<PackageStore packages={packages} />}>
        <PricingPackagesSection
          packages={packages}
          searchParams={searchParams}
        />
      </Suspense>

      {/* Bottom Setup Guide Link */}
      <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-5 sm:flex-row">
        <div>
          <p className="font-display text-base font-bold text-[var(--text-primary)]">
            First time using VLESS or Reality?
          </p>
          <p className="text-sm text-[var(--text-muted)]">
            Read our 60-second setup instructions for Android, iPhone, Windows,
            and macOS.
          </p>
        </div>
        <Link
          href="/guide"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <span>Open Setup Guide</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
