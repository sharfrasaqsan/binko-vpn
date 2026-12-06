"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ExternalLink,
  Laptop,
  Plus,
  QrCode,
  Smartphone,
  TabletSmartphone,
  X,
} from "lucide-react";
import { GUIDE_TROUBLESHOOTING_FAQS } from "@/lib/data/faqs";
import GuideImageLightbox from "@/components/GuideImageLightbox";
import { cn } from "@/lib/cn";

interface GuideStep {
  num: string;
  title: string;
  summary: string;
  checklist: string[];
  imageSrc: string;
  imageAlt: string;
  imageCaption: string;
  imageVariant: "phone" | "desktop";
}

interface PlatformGuide {
  id: "android" | "ios" | "desktop";
  label: string;
  icon: React.ReactNode;
  clients: Array<{ name: string; url: string }>;
  steps: GuideStep[];
  tip: string;
}

const PLATFORMS: PlatformGuide[] = [
  {
    id: "android",
    label: "Android",
    icon: <Smartphone className="h-4 w-4" />,
    clients: [
      {
        name: "Hiddify (Google Play)",
        url: "https://play.google.com/store/apps/details?id=app.hiddify.com",
      },
      {
        name: "v2rayNG (Google Play)",
        url: "https://play.google.com/store/apps/details?id=com.v2ray.ang",
      },
    ],
    steps: [
      {
        num: "01",
        title: "Install Hiddify or v2rayNG",
        summary:
          "Download an official VLESS + Reality client from Google Play Store.",
        checklist: [
          "Tap Install on Hiddify (recommended) or v2rayNG.",
          "Open the app and allow notification permissions when prompted.",
        ],
        imageSrc: "/images/guide/android-step-1-install.png",
        imageAlt: "Installing Hiddify or v2rayNG on Android Google Play",
        imageCaption: "Android Step 01 — Install Hiddify or v2rayNG",
        imageVariant: "phone",
      },
      {
        num: "02",
        title: "Copy Link or Open QR in Binko",
        summary:
          "Sign in to your Binko Dashboard to grab your personal configuration.",
        checklist: [
          "Tap 'Copy Subscription Link' (recommended) for auto-updating servers.",
          "Or tap 'Show QR Code' if scanning from another screen.",
        ],
        imageSrc: "/images/guide/binko-dashboard-copy.png",
        imageAlt:
          "Binko Member Dashboard showing Copy Subscription Link and Show QR Code buttons",
        imageCaption: "Step 02 — Copy Subscription Link from Binko Dashboard",
        imageVariant: "desktop",
      },
      {
        num: "03",
        title: "Import from Clipboard or Scan QR",
        summary:
          "Add your Binko subscription profile inside Hiddify or v2rayNG.",
        checklist: [
          "In Hiddify: tap '+' → 'Add from Clipboard'.",
          "In v2rayNG: tap '+' → 'Import config from Clipboard' or 'Scan QR Code'.",
        ],
        imageSrc: "/images/guide/android-step-2-import.png",
        imageAlt: "Importing Binko subscription URL on Android VPN client",
        imageCaption: "Android Step 03 — Add from Clipboard or Scan QR",
        imageVariant: "phone",
      },
      {
        num: "04",
        title: "Tap Connect & Verify",
        summary: "Select the SG-REALITY-01 node and start your encrypted tunnel.",
        checklist: [
          "Approve the Android VPN connection request.",
          "Tap the large Connect button and verify the green Connected badge.",
        ],
        imageSrc: "/images/guide/android-step-3-connect.png",
        imageAlt: "Android VPN connected to Binko SG-REALITY-01 server",
        imageCaption: "Android Step 04 — Connected to SG-REALITY-01",
        imageVariant: "phone",
      },
    ],
    tip: "Use 'Copy Subscription Link' instead of a single VLESS string so you can tap 'Update Subscription' anytime to refresh servers after renewals.",
  },
  {
    id: "ios",
    label: "iPhone / iPad",
    icon: <TabletSmartphone className="h-4 w-4" />,
    clients: [
      {
        name: "Streisand (App Store)",
        url: "https://apps.apple.com/app/streisand/id6450534064",
      },
      {
        name: "FoXray (App Store)",
        url: "https://apps.apple.com/app/foxray/id6448898396",
      },
    ],
    steps: [
      {
        num: "01",
        title: "Install Streisand or FoXray",
        summary: "Download Streisand (recommended) or FoXray from the iOS App Store.",
        checklist: [
          "Tap Get in the Apple App Store to install Streisand.",
          "Open the app once installation finishes.",
        ],
        imageSrc: "/images/guide/ios-step-1-install.png",
        imageAlt: "Installing Streisand VPN client on iPhone App Store",
        imageCaption: "iOS Step 01 — Install Streisand from App Store",
        imageVariant: "phone",
      },
      {
        num: "02",
        title: "Copy Link or Open QR in Binko",
        summary:
          "Open your Binko Dashboard in Safari and copy your subscription URL.",
        checklist: [
          "Tap 'Copy Subscription Link' (or 'Show QR Code').",
          "Keep the link in your iPhone clipboard.",
        ],
        imageSrc: "/images/guide/binko-dashboard-copy.png",
        imageAlt:
          "Binko Member Dashboard showing Copy Subscription Link and Show QR Code buttons",
        imageCaption: "Step 02 — Copy Subscription Link from Binko Dashboard",
        imageVariant: "desktop",
      },
      {
        num: "03",
        title: "Import from Clipboard or Scan QR",
        summary: "Load your Binko profile into Streisand or FoXray.",
        checklist: [
          "In Streisand: tap '+' → 'Import from Clipboard' or 'Scan QR Code'.",
          "In FoXray: tap the Subscription '+' icon and paste the URL.",
        ],
        imageSrc: "/images/guide/ios-step-2-import.png",
        imageAlt: "Importing Binko profile into Streisand on iOS",
        imageCaption: "iOS Step 03 — Import from Clipboard",
        imageVariant: "phone",
      },
      {
        num: "04",
        title: "Allow VPN & Toggle On",
        summary: "Grant iOS Network Extension permission and connect.",
        checklist: [
          "Approve 'Add VPN Configurations' using Face ID or Passcode.",
          "Toggle the connection switch on and verify the VPN icon in status bar.",
        ],
        imageSrc: "/images/guide/ios-step-3-connect.png",
        imageAlt: "iPhone connected to Binko VPN in Streisand",
        imageCaption: "iOS Step 04 — VPN Connected",
        imageVariant: "phone",
      },
    ],
    tip: "Streisand supports both Subscription URLs and automatic latency testing across all imported Singapore nodes.",
  },
  {
    id: "desktop",
    label: "Windows / macOS",
    icon: <Laptop className="h-4 w-4" />,
    clients: [
      {
        name: "Hiddify (Windows & macOS)",
        url: "https://github.com/hiddify/hiddify-app/releases/latest",
      },
      {
        name: "v2rayN (Windows & macOS)",
        url: "https://github.com/2dust/v2rayN/releases/latest",
      },
    ],
    steps: [
      {
        num: "01",
        title: "Install Hiddify or v2rayN",
        summary:
          "Download the latest official release for Windows 10/11 or macOS.",
        checklist: [
          "Download Hiddify (recommended) or v2rayN from official GitHub releases.",
          "Run the installer and launch the desktop app.",
        ],
        imageSrc: "/images/guide/desktop-step-1-install.png",
        imageAlt: "Downloading Hiddify or v2rayN desktop VPN client",
        imageCaption: "Desktop Step 01 — Install Hiddify / v2rayN",
        imageVariant: "desktop",
      },
      {
        num: "02",
        title: "Copy Link in Binko Dashboard",
        summary: "Grab your personal subscription link from your member portal.",
        checklist: [
          "Click 'Copy Subscription Link' on your active Binko VPN card.",
          "Your subscription URL is now ready in your clipboard.",
        ],
        imageSrc: "/images/guide/binko-dashboard-copy.png",
        imageAlt:
          "Binko Member Dashboard showing Copy Subscription Link and Show QR Code buttons",
        imageCaption: "Step 02 — Copy Subscription Link from Binko Dashboard",
        imageVariant: "desktop",
      },
      {
        num: "03",
        title: "New Profile → Add from Clipboard",
        summary: "Import your Binko servers into the desktop client.",
        checklist: [
          "In Hiddify: click 'New Profile' → 'Add from Clipboard'.",
          "In v2rayN: press Ctrl+V (or Cmd+V) on the main server list.",
        ],
        imageSrc: "/images/guide/desktop-step-2-import.png",
        imageAlt: "Adding Binko profile from clipboard in Hiddify Desktop",
        imageCaption: "Desktop Step 03 — New Profile → Add from Clipboard",
        imageVariant: "desktop",
      },
      {
        num: "04",
        title: "Enable System Proxy / TUN & Connect",
        summary: "Activate full-system routing and connect to SG-REALITY-01.",
        checklist: [
          "Enable System Proxy (or TUN Mode for games and desktop apps).",
          "Click the Connect button and verify active traffic.",
        ],
        imageSrc: "/images/guide/desktop-step-3-connect.png",
        imageAlt: "Hiddify Desktop connected with TUN mode enabled",
        imageCaption: "Desktop Step 04 — Connected with TUN Mode",
        imageVariant: "desktop",
      },
    ],
    tip: "For desktop apps or games that bypass browser proxy settings, switch Hiddify from System Proxy to TUN Mode.",
  },
];

const APP_MATRIX = [
  {
    platform: "Android",
    app: "Hiddify / v2rayNG",
    importMethod: "Add from Clipboard or Scan QR",
    downloadLabel: "Google Play",
    downloadUrl: "https://play.google.com/store/apps/details?id=app.hiddify.com",
  },
  {
    platform: "iPhone & iPad",
    app: "Streisand / FoXray",
    importMethod: "Import from Clipboard or Scan QR",
    downloadLabel: "App Store",
    downloadUrl: "https://apps.apple.com/app/streisand/id6450534064",
  },
  {
    platform: "Windows & macOS",
    app: "Hiddify / v2rayN",
    importMethod: "New Profile → Add from Clipboard",
    downloadLabel: "GitHub Releases",
    downloadUrl: "https://github.com/hiddify/hiddify-app/releases/latest",
  },
];

const TROUBLESHOOTING = GUIDE_TROUBLESHOOTING_FAQS.map((item) => ({
  q: item.question,
  a: item.answer,
}));

export default function GuideContent() {
  const [tab, setTab] = useState<number>(0);
  const [openFaq, setOpenFaq] = useState<number | false>(0);
  const current = PLATFORMS[tab];

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Header */}
      <div className="mb-8 text-center">
        <p className="font-mono-num mb-2.5 text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
          SETUP GUIDE
        </p>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
          Connect in Under 60 Seconds
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-[var(--text-muted)]">
          Follow the visual steps below for Android, iPhone, Windows, or macOS
          to activate your encrypted Binko tunnel.
        </p>
      </div>

      {/* Quick Start AEO Box */}
      <div className="mb-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <p className="font-mono-num mb-3 text-[11px] font-bold tracking-[0.08em] text-[var(--accent)]">
          QUICK START SUMMARY
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "1. Copy Subscription Link or QR from Binko Dashboard",
            "2. Install Hiddify / v2rayNG / Streisand",
            "3. Import from Clipboard or Scan QR",
            "4. Tap Connect",
          ].map((stepText) => (
            <div
              key={stepText}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[var(--text-primary)]"
            >
              {stepText}
            </div>
          ))}
        </div>
      </div>

      {/* Recommended Apps Matrix Table */}
      <div className="mb-12 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-3.5">
          <p className="font-mono-num text-xs font-bold tracking-[0.08em] text-[var(--text-muted)]">
            RECOMMENDED OFFICIAL CLIENTS
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-inset)] text-xs text-[var(--text-muted)]">
                <th className="font-mono-num px-5 py-3 font-semibold">
                  PLATFORM
                </th>
                <th className="font-mono-num px-5 py-3 font-semibold">
                  RECOMMENDED APP
                </th>
                <th className="font-mono-num px-5 py-3 font-semibold">
                  IMPORT METHOD
                </th>
                <th className="font-mono-num px-5 py-3 text-right font-semibold">
                  OFFICIAL LINK
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {APP_MATRIX.map((row) => (
                <tr key={row.platform}>
                  <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">
                    {row.platform}
                  </td>
                  <td className="px-5 py-3.5 text-[var(--text-muted)]">
                    {row.app}
                  </td>
                  <td className="font-mono-num px-5 py-3.5 text-xs text-[var(--text-muted)]">
                    {row.importMethod}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <a
                      href={row.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
                    >
                      <span>{row.downloadLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Segmented OS Tabs */}
      <div className="mb-8 flex justify-center">
        <div
          role="tablist"
          aria-label="Select device platform"
          className="inline-flex flex-wrap justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          {PLATFORMS.map((platform, idx) => {
            const isSelected = tab === idx;
            return (
              <button
                key={platform.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setTab(idx)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm transition-colors",
                  isSelected
                    ? "bg-emerald-500 font-semibold text-zinc-950"
                    : "font-medium text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                )}
              >
                {platform.icon}
                <span>{platform.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Official Client Buttons for Selected Tab */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
        <span className="font-mono-num text-xs font-bold tracking-[0.06em] text-[var(--text-muted)]">
          DOWNLOAD FOR {current.label.toUpperCase()}
        </span>
        <div className="flex flex-wrap gap-2.5">
          {current.clients.map((client) => (
            <a
              key={client.name}
              href={client.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <span>{client.name}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ))}
        </div>
      </div>

      {/* 4 Visual Step Cards */}
      <div className="space-y-5">
        {current.steps.map((step) => (
          <div
            key={`${current.id}-${step.num}`}
            className="grid grid-cols-1 items-center gap-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7 md:grid-cols-12"
          >
            {/* Left: Instructions */}
            <div className="space-y-3 md:col-span-7">
              <span className="font-mono-num inline-block rounded-md border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
                STEP {step.num}
              </span>

              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {step.title}
              </h2>

              <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                {step.summary}
              </p>

              <ul className="space-y-2 pt-1">
                {step.checklist.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[var(--text-primary)]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Device-Framed Screenshot Lightbox */}
            <div className="md:col-span-5">
              <GuideImageLightbox
                src={step.imageSrc}
                alt={step.imageAlt}
                caption={step.imageCaption}
                variant={step.imageVariant}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Pro Tip Callout */}
      <div className="mt-8 flex items-start gap-3.5 rounded-r-xl border border-[var(--border-subtle)] border-l-2 border-l-emerald-500 bg-[var(--bg-inset)] p-5">
        <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
        <div>
          <p className="font-mono-num mb-1 text-xs font-bold tracking-[0.06em] text-[var(--accent)]">
            PRO TIP: USE SUBSCRIPTION LINK
          </p>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {current.tip}
          </p>
        </div>
      </div>

      {/* 4-Item Troubleshooting Accordion */}
      <div className="mt-14">
        <div className="mb-5">
          <p className="font-mono-num mb-1.5 text-xs font-bold tracking-[0.1em] text-[var(--accent)]">
            TROUBLESHOOTING
          </p>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Quick Fixes &amp; Tips
          </h2>
        </div>

        <div className="space-y-3">
          {TROUBLESHOOTING.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className={cn(
                  "overflow-hidden rounded-xl border bg-[var(--bg-surface)] transition-colors",
                  isOpen
                    ? "border-[var(--accent)]"
                    : "border-[var(--border-subtle)] hover:border-[var(--border-hover)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? false : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {item.q}
                  </span>
                  {isOpen ? (
                    <X className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  ) : (
                    <Plus className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 text-sm leading-relaxed text-[var(--text-muted)]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Conversion Strip */}
      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Ready to connect?
          </h3>
          <p className="text-sm text-[var(--text-muted)]">
            Open your Dashboard to copy your Subscription Link or pick an ISP
            plan.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/pricing"
            className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            View Plans
          </Link>
        </div>
      </div>
    </div>
  );
}
