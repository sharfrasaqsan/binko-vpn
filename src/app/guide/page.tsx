import type { Metadata } from "next";
import GuideContent from "@/components/GuideContent";

export const metadata: Metadata = {
  title: "Setup Guide",
  description:
    "Step-by-step instructions to connect Binko VPN on iOS, Android, Windows, and macOS using WireGuard or VLESS Reality.",
  alternates: {
    canonical: "/guide",
  },
};

export default function GuidePage() {
  return <GuideContent />;
}
