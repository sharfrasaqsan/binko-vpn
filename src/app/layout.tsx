import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import ThemeProvider from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SupportFab from "@/components/SupportFab";
import PwaRegister from "@/components/PwaRegister";
import InstallPwaBanner from "@/components/InstallPwaBanner";
import {
  JsonLd,
  SITE_URL,
  buildOrganizationSchema,
  buildWebsiteSchema,
} from "@/lib/seo";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
    url: SITE_URL,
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
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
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
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased">
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [buildOrganizationSchema(), buildWebsiteSchema()],
          }}
        />
        <ThemeProvider>
          <AuthProvider>
            <Suspense fallback={<div className="h-[68px]" />}>
              <Navbar />
            </Suspense>
            <main className="flex flex-1 flex-col">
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
