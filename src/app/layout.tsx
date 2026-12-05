import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import "./globals.css";
import ThemeProvider from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupportFab from "@/components/SupportFab";
import PwaRegister from "@/components/PwaRegister";
import InstallPwaBanner from "@/components/InstallPwaBanner";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://binko.com.lk"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Binko VPN — Fast, Private WireGuard & VLESS VPN",
    template: "%s | Binko VPN",
  },
  description:
    "Binko is a fast, private VPN service built on WireGuard and VLESS Reality with strict zero-log privacy, ultra-low latency routing, and instant multi-device setup.",
  keywords: [
    "Binko VPN",
    "fast VPN",
    "private VPN",
    "WireGuard VPN",
    "VLESS Reality",
    "Sri Lanka VPN",
    "zero-log VPN",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Binko VPN",
    title: "Binko VPN — Fast, Private WireGuard & VLESS VPN",
    description:
      "Ultra-low latency private VPN tunnels with strict zero-log architecture across iOS, Android, Windows, and macOS.",
    images: [
      {
        url: "/icons/icon-512.svg",
        width: 512,
        height: 512,
        alt: "Binko VPN",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Binko VPN — Fast, Private WireGuard & VLESS VPN",
    description:
      "Ultra-low latency private VPN tunnels with strict zero-log architecture.",
    images: ["/icons/icon-512.svg"],
  },
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Binko VPN",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090D16" },
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={plusJakartaSans.variable}
      suppressHydrationWarning
    >
      <body>
        <InitColorSchemeScript attribute="class" defaultMode="dark" />
        <ThemeProvider>
          <AuthProvider>
            <Suspense fallback={<div style={{ height: 72 }} />}>
              <Navbar />
            </Suspense>
            <main style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              {children}
            </main>
            <Footer />
            <SupportFab />
            <InstallPwaBanner />
            <PwaRegister />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
