import type { Metadata } from "next";
import GuideContent from "@/components/GuideContent";
import { GUIDE_TROUBLESHOOTING_FAQS } from "@/lib/data/faqs";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildHowToSchema,
} from "@/lib/seo";

export const metadata: Metadata = {
  title: "60-Second Setup Guide — Android, iOS, Windows & macOS",
  description:
    "Step-by-step visual guide to install Hiddify, v2rayNG, or Streisand and connect your Binko VLESS + Reality VPN in under 60 seconds.",
  alternates: {
    canonical: "/guide",
  },
};

const GUIDE_HOWTO_STEPS = [
  {
    name: "Install a VLESS + Reality Client (Android)",
    text: "Download Hiddify or v2rayNG from Google Play on Android.",
    image: "/images/guide/android-step-1-install.png",
  },
  {
    name: "Copy Your Binko Subscription Link or QR Code",
    text: "Open your Binko Dashboard and tap Copy Subscription Link or Show QR Code.",
    image: "/images/guide/binko-dashboard-copy.png",
  },
  {
    name: "Import Profile into Android Client",
    text: "Open Hiddify or v2rayNG, tap + and import from clipboard or scan the QR code.",
    image: "/images/guide/android-step-2-import.png",
  },
  {
    name: "Tap Connect on Android",
    text: "Select your Singapore Reality profile and tap the connect toggle.",
    image: "/images/guide/android-step-3-connect.png",
  },
  {
    name: "Install Streisand or Hiddify on iOS",
    text: "Download Streisand or Hiddify from the Apple App Store on iPhone or iPad.",
    image: "/images/guide/ios-step-1-install.png",
  },
  {
    name: "Import Subscription on iPhone or iPad",
    text: "Paste your Binko Subscription URL or scan the Dashboard QR code inside Streisand.",
    image: "/images/guide/ios-step-2-import.png",
  },
  {
    name: "Connect on iOS",
    text: "Allow the VPN configuration prompt and toggle the connection switch on.",
    image: "/images/guide/ios-step-3-connect.png",
  },
  {
    name: "Install Hiddify or v2rayN on Windows / macOS",
    text: "Download the Hiddify or v2rayN desktop app for Windows or macOS.",
    image: "/images/guide/desktop-step-1-install.png",
  },
  {
    name: "Add Subscription Profile on Desktop",
    text: "Click New Profile -> Add from Clipboard with your copied Binko Subscription Link.",
    image: "/images/guide/desktop-step-2-import.png",
  },
  {
    name: "Connect Desktop Tunnel",
    text: "Click the main Connect button to route traffic through Singapore Port 443.",
    image: "/images/guide/desktop-step-3-connect.png",
  },
];

export default function GuidePage() {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Setup Guide", url: "/guide" },
        ])}
      />
      <JsonLd
        data={buildHowToSchema({
          name: "How to Set Up Binko VLESS + Reality VPN",
          description:
            "Connect your Binko VPN subscription on Android, iOS, Windows, and macOS in under 60 seconds.",
          totalTime: "PT1M",
          steps: GUIDE_HOWTO_STEPS,
        })}
      />
      <JsonLd data={buildFaqSchema(GUIDE_TROUBLESHOOTING_FAQS)} />
      <GuideContent />
    </>
  );
}
