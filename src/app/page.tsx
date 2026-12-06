import Link from "next/link";
import { ArrowRight } from "lucide-react";
import FaqAccordion from "@/components/FaqAccordion";
import PackageStore from "@/components/PackageStore";
import { HOME_FAQS } from "@/lib/data/faqs";
import { getActivePackages } from "@/lib/data/packages";
import {
  JsonLd,
  buildFaqSchema,
  buildServiceOfferSchema,
} from "@/lib/seo";

const TELEMETRY_STRIP = [
  { value: "99.9%", label: "Uptime SLA" },
  { value: "10 Gbps", label: "Singapore Backbone" },
  { value: "VLESS", label: "Reality Stealth" },
  { value: "0 Logs", label: "Strict Zero-Log Policy" },
];

const MARQUEE_ITEMS = [
  "LKR BANK TRANSFER",
  "SLT / DIALOG / HUTCH / AIRTEL READY",
  "INSTANT QR ACTIVATION",
  "ANDROID · iOS · WINDOWS · MAC",
  "WHATSAPP SUPPORT",
];

const ARCHITECTURE_PILLARS = [
  {
    num: "01",
    title: "Live Usage Telemetry",
    description:
      "Track exact upload, download, remaining GB, and expiry countdowns in real time from your member cockpit.",
  },
  {
    num: "02",
    title: "Reality DPI Camouflage",
    description:
      "XTLS-Vision over port 443 masks VPN handshakes as standard TLS traffic to bypass ISP throttling cleanly.",
  },
  {
    num: "03",
    title: "Auto-Updating Sub Links",
    description:
      "Import once via QR code or subscription URL—renewals extend your existing config without re-importing.",
  },
  {
    num: "04",
    title: "Fast Bank Verification",
    description:
      "Transfer in LKR with a 6-character remark code, upload your slip, and get provisioned in minutes.",
  },
];

const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Pick Your Plan",
    detail: "Select your Sri Lankan ISP, data tier, and validity period.",
  },
  {
    step: "02",
    title: "Bank Transfer & Upload Slip",
    detail: "Include the 6-char remark code and attach your receipt.",
  },
  {
    step: "03",
    title: "Scan QR & Connect",
    detail: "Import into v2rayNG, Streisand, or Hiddify and go live.",
  },
];

const COMPARISON_ROWS = [
  {
    metric: "Stealth / Port 443",
    binko: "VLESS + Reality (XTLS-Vision on Port 443)",
    legacy: "Detectable OpenVPN / WireGuard UDP ports",
  },
  {
    metric: "Sri Lanka → Singapore Latency",
    binko: "Sub-40ms direct SG edge peering",
    legacy: "120–250ms congested shared hops",
  },
  {
    metric: "Live GB Visibility",
    binko: "Real-time Download, Upload & Days Left",
    legacy: "No live node usage telemetry",
  },
  {
    metric: "Local LKR Bank Transfer",
    binko: "Direct LKR transfer, no USD card needed",
    legacy: "USD credit card & auto-renew traps",
  },
];

export default async function HomePage() {
  const packages = await getActivePackages();

  return (
    <div>
      <JsonLd data={buildServiceOfferSchema(packages)} />
      <JsonLd data={buildFaqSchema(HOME_FAQS)} />

      {/* BAND 1: Asymmetric Split Hero */}
      <section className="relative overflow-hidden py-16 md:py-24">
        <div className="bg-tech-grid pointer-events-none absolute inset-0" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Column */}
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5">
                <span className="pulse-dot" />
                <span className="font-mono-num text-[11px] font-semibold tracking-[0.06em] text-[var(--text-muted)]">
                  VLESS + REALITY · SINGAPORE BACKBONE
                </span>
              </div>

              <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl lg:text-[56px]">
                Fast, Stealth VLESS VPN{" "}
                <span className="text-[var(--accent)]">
                  Built for Sri Lanka.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
                Engineered for SLT, Dialog, Hutch, Airtel, and Mobitel with live
                GB telemetry and instant LKR bank transfer activation.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] dark:text-[#041F15]"
                >
                  <span>Explore Plans</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/guide"
                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Setup Guide
                </Link>
              </div>
            </div>

            {/* Right Column: Binko Telemetry Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
                {/* Header */}
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      ACTIVE NODE
                    </p>
                    <p className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      SG-REALITY-01
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1">
                    <span className="pulse-dot" />
                    <span className="font-mono-num text-[11px] font-bold text-[var(--accent)]">
                      CONNECTED
                    </span>
                  </div>
                </div>

                {/* Bandwidth Counter + Progress Bar */}
                <div className="mb-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
                  <div className="mb-2 flex items-baseline justify-between">
                    <span className="text-xs text-[var(--text-muted)]">
                      Bandwidth Consumed
                    </span>
                    <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      18.4 / 100.0 GB
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: "18.4%" }}
                    />
                  </div>
                </div>

                {/* 3-Column Mini Telemetry */}
                <div className="mb-5 grid grid-cols-3 gap-2.5">
                  {[
                    { label: "DOWNLOAD", value: "↓ 15.2 GB" },
                    { label: "UPLOAD", value: "↑ 3.2 GB" },
                    { label: "REMAINING", value: "24 Days Left" },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2.5"
                    >
                      <p className="font-mono-num mb-1 text-[10px] text-[var(--text-muted)]">
                        {metric.label}
                      </p>
                      <p className="font-mono-num text-xs font-bold text-[var(--text-primary)] sm:text-[13px]">
                        {metric.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    PORT :443 · XTLS-VISION
                  </span>
                  <span className="font-mono-num text-[11px] font-bold text-[var(--accent)]">
                    32 ms
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: 4-Column Infrastructure Telemetry Strip */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
          {TELEMETRY_STRIP.map((item, idx) => (
            <div
              key={item.label}
              className={`border-[var(--border-subtle)] px-6 py-6 sm:px-8 ${
                idx % 2 === 0 ? "border-r" : "border-r-0 md:border-r"
              } ${idx < 2 ? "border-b md:border-b-0" : ""} ${
                idx === 3 ? "md:border-r-0" : ""
              }`}
            >
              <p className="font-mono-num text-2xl font-bold text-[var(--accent)] sm:text-3xl">
                {item.value}
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* BAND 3: Trust Marquee Ribbon */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-3.5">
        <div className="binko-marquee">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              className="binko-marquee-track"
              aria-hidden={dup === 1 ? "true" : undefined}
            >
              {MARQUEE_ITEMS.map((text) => (
                <div
                  key={`${dup}-${text}`}
                  className="flex items-center gap-6 px-6"
                >
                  <span className="font-mono-num whitespace-nowrap text-xs font-semibold tracking-[0.08em] text-[var(--text-muted)]">
                    {text}
                  </span>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* BAND 4: Live Packages Storefront */}
      <section
        id="plans"
        className="border-b border-[var(--border-subtle)] py-16 md:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <p className="font-mono-num mb-2 text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
              01 / PLANS
            </p>
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
              ISP-Optimized LKR Plans
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base text-[var(--text-muted)]">
              Pick your carrier, choose a monthly data tier, and pay via LKR
              bank transfer.
            </p>
          </div>

          <PackageStore packages={packages} />
        </div>
      </section>

      {/* BAND 5: Numbered Infrastructure Architecture + 3-Step Onboarding */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="font-mono-num mb-2 text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
              02 / ARCHITECTURE
            </p>
            <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-4xl">
              Engineered for Reliability
            </h2>
          </div>

          {/* 4-Column Bordered Architecture Grid */}
          <div className="mb-10 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {ARCHITECTURE_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.num}
                  className={`border-[var(--border-subtle)] p-6 sm:p-7 ${
                    idx % 2 === 0 ? "sm:border-r" : "sm:border-r-0 lg:border-r"
                  } ${idx < 3 ? "border-b lg:border-b-0" : ""} ${
                    idx === 2 ? "sm:border-b-0" : ""
                  } ${idx === 3 ? "lg:border-r-0" : ""}`}
                >
                  <p className="font-mono-num mb-3 text-xs font-bold text-[var(--accent)]">
                    {pillar.num}
                  </p>
                  <h3 className="font-display mb-2 text-lg font-semibold text-[var(--text-primary)]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 3-Step Horizontal Onboarding Flow */}
          <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {ONBOARDING_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5"
              >
                <span className="font-mono-num shrink-0 rounded-md border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
                  {item.step}
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* AEO Comparison Table */}
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] px-5 py-3">
              <p className="font-mono-num text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                INFRASTRUCTURE BENCHMARK // SRI LANKA ROUTING
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-5 py-3">Capability</th>
                    <th className="px-5 py-3 text-[var(--accent)]">
                      Binko (VLESS + Reality)
                    </th>
                    <th className="px-5 py-3">Standard Free / Legacy VPNs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.metric}>
                      <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                        {row.metric}
                      </td>
                      <td className="px-5 py-3.5 font-mono-num text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {row.binko}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[var(--text-muted)]">
                        {row.legacy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 6: 2-Column FAQ Section */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <p className="font-mono-num text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
                03 / FAQ
              </p>
              <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)]">
                Common Questions
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                Need help picking a plan or importing your subscription link?
                Check our step-by-step setup guide.
              </p>
              <Link
                href="/guide"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span>Open Setup Guide</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="lg:col-span-8">
              <FaqAccordion />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
