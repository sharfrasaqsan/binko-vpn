import type { CarrierName, VpnPackage } from "@/types";

export interface DataTier {
  gbLimit: number; // 0 = Unlimited
  label: string;
  priceLkr: number;
}

export interface DurationOption {
  months: 1 | 2 | 3;
  days: number;
  label: string;
  discountPercent: number;
}

export const DATA_TIERS: DataTier[] = [
  { gbLimit: 100, label: "100 GB", priceLkr: 200 },
  { gbLimit: 150, label: "150 GB", priceLkr: 250 },
  { gbLimit: 200, label: "200 GB", priceLkr: 300 },
  { gbLimit: 250, label: "250 GB", priceLkr: 350 },
  { gbLimit: 300, label: "300 GB", priceLkr: 400 },
  { gbLimit: 400, label: "400 GB", priceLkr: 500 },
  { gbLimit: 500, label: "500 GB", priceLkr: 600 },
  { gbLimit: 0, label: "UNLIMITED GB", priceLkr: 800 },
];

export const DURATION_OPTIONS: DurationOption[] = [
  { months: 1, days: 30, label: "1 month", discountPercent: 0 },
  { months: 2, days: 60, label: "2 months", discountPercent: 10 },
  { months: 3, days: 90, label: "3 months", discountPercent: 20 },
];

export function calculatePlanPrice(
  baseMonthlyLkr: number,
  months: 1 | 2 | 3
): { subtotal: number; discount: number; total: number; discountPercent: number } {
  const option =
    DURATION_OPTIONS.find((d) => d.months === months) ?? DURATION_OPTIONS[0];
  const subtotal = baseMonthlyLkr * option.months;
  const discount = Math.round((subtotal * option.discountPercent) / 100);
  return {
    subtotal,
    discount,
    total: subtotal - discount,
    discountPercent: option.discountPercent,
  };
}

export const CARRIER_META: Record<
  CarrierName,
  { label: string; accent: string; glow: string }
> = {
  SLT: {
    label: "SLT",
    accent: "#38BDF8",
    glow: "rgba(56, 189, 248, 0.16)",
  },
  Airtel: {
    label: "Airtel",
    accent: "#EF4444",
    glow: "rgba(239, 68, 68, 0.16)",
  },
  Dialog: {
    label: "Dialog",
    accent: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.16)",
  },
  Hutch: {
    label: "Hutch",
    accent: "#F97316",
    glow: "rgba(249, 115, 22, 0.16)",
  },
  Mobitel: {
    label: "Mobitel",
    accent: "#10B981",
    glow: "rgba(16, 185, 129, 0.16)",
  },
};

/**
 * Default Binko ISP package catalog (excludes Sri Lankan IP packages).
 * Used as fallback if Firestore is empty and for `npm run seed`.
 */
export const DEFAULT_CARRIER_PACKAGES: VpnPackage[] = [
  // SLT
  {
    id: "slt-zoom",
    name: "SLT ZOOM (Fibre, 4G, ADSL)",
    description: "Optimized for SLT Fibre, 4G, and ADSL Zoom/Meet packages.",
    carrier: "SLT",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit",
      "Works with Meet Lite/Max",
      "Works with Flash 5/10",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 1,
  },
  {
    id: "slt-netflix",
    name: "SLT NETFLIX (Fibre, 4G, ADSL)",
    description: "Works seamlessly with SLT 1990 Netflix & Fibre/4G plans.",
    carrier: "SLT",
    badge: "Popular",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "Works with 1990 Netflix package",
      "No Speed Limit",
      "SLT Fiber / 4G",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 2,
  },
  {
    id: "slt-zoom-prepaid-235",
    name: "SLT ZOOM PREPAID 235",
    description: "Tailored for SLT 4G Prepaid 235 Zoom package.",
    carrier: "SLT",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit",
      "SLT 4G Prepaid only",
      "235 package",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 3,
  },

  // Airtel
  {
    id: "airtel-tiktok-297",
    name: "AIRTEL TIKTOK 297/997",
    description: "High-speed tunnel for Airtel 297 and 997 TikTok packages.",
    carrier: "Airtel",
    badge: "Popular",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit",
      "Renewable",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [2],
    active: true,
    popular: true,
    sortOrder: 4,
  },
  {
    id: "airtel-youtube-135",
    name: "AIRTEL 135/260 YOUTUBE",
    description: "Dedicated routing for Airtel 135/260 YouTube packages.",
    carrier: "Airtel",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit",
      "Works for 260/135 package",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [2],
    active: true,
    popular: false,
    sortOrder: 5,
  },
  {
    id: "airtel-zoom-215",
    name: "AIRTEL ZOOM 215",
    description: "Reliable low-latency routing for Airtel Zoom 215.",
    carrier: "Airtel",
    badge: "Best Value",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit",
      "Renewable",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [2],
    active: true,
    popular: false,
    sortOrder: 6,
  },

  // Dialog
  {
    id: "dialog-sim-224",
    name: "DIALOG SIM VIDEO CONFERENCING 224/724",
    description: "Optimized for Dialog SIM 224 & 724 video conferencing.",
    carrier: "Dialog",
    badge: "New",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit (Test first)",
      "Sim Package",
      "Works 724 Video Conferencing",
      "Can get speed limit",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 7,
  },
  {
    id: "dialog-zoom-router",
    name: "DIALOG ZOOM 298/724 (ROUTER)",
    description: "Best for Dialog Home Broadband routers on 298/724 plans.",
    carrier: "Dialog",
    badge: "Popular",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "Router Package",
      "Works with 298 and 724 pack...",
      "Dialog router - No Speed Limit",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 8,
  },
  {
    id: "dialog-tiktok-mobile",
    name: "DIALOG TIKTOK 297/997 (MOBILE SIM)",
    description: "Supports Dialog 297/997 mobile SIM & router packages.",
    carrier: "Dialog",
    badge: "New",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "Router/Mobile Package",
      "Works with 297, 997 package",
      "Dialog Sim - 2 mbps",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 9,
  },

  // Hutch
  {
    id: "hutch-zoom-224",
    name: "HUTCH ZOOM 224/494/794",
    description: "Works across Hutch 224, 494, and 794 Zoom packages.",
    carrier: "Hutch",
    badge: "Popular",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "Renewable",
      "224 (no speed limit, 30gb limit)",
      "474/794 speed limit 2mbps",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 10,
  },

  // Mobitel
  {
    id: "mobitel-zoom",
    name: "MOBITEL ZOOM (Android Only, IP Hunt Needed)",
    description: "Android-compatible Mobitel Zoom config with IP hunt.",
    carrier: "Mobitel",
    badge: "Popular",
    serverLabel: "SG SERVER",
    p2pRestricted: true,
    highlights: [
      "No Speed Limit",
      "GB limit",
      "Need to IP Hunt",
      "Unlimited Device Login",
    ],
    priceLkr: 200,
    gbLimit: 100,
    durationDays: 30,
    deviceLimit: 5,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 11,
  },
];
