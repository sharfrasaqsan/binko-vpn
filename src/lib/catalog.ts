import type { CarrierName, PricingTier, VpnPackage } from "@/types";

export type DataTier = PricingTier;

export interface DurationOption {
  months: 1 | 2 | 3;
  days: number;
  label: string;
  discountPercent: number;
}

export const ISP_ORDER: CarrierName[] = [
  "Dialog",
  "SLT",
  "Hutch",
  "Airtel",
  "Mobitel",
];

export const DATA_TIERS: DataTier[] = [
  { gbLimit: 50, label: "50 GB", priceLkr: 200 },
  { gbLimit: 150, label: "150 GB", priceLkr: 250 },
  { gbLimit: 0, label: "UNLIMITED GB", priceLkr: 600 },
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
  Dialog: {
    label: "Dialog",
    accent: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.16)",
  },
  SLT: {
    label: "SLT",
    accent: "#10B981",
    glow: "rgba(16, 185, 129, 0.16)",
  },
  Hutch: {
    label: "Hutch",
    accent: "#F97316",
    glow: "rgba(249, 115, 22, 0.16)",
  },
  Airtel: {
    label: "Airtel",
    accent: "#EF4444",
    glow: "rgba(239, 68, 68, 0.16)",
  },
  Mobitel: {
    label: "Mobitel",
    accent: "#10B981",
    glow: "rgba(16, 185, 129, 0.16)",
  },
};

/**
 * Complete 11-package Binko ISP catalog ordered by ISP_ORDER:
 * Dialog -> SLT -> Hutch -> Airtel -> Mobitel
 */
export const DEFAULT_CARRIER_PACKAGES: VpnPackage[] = [
  // 1-3: Dialog
  {
    id: "dialog-zoom-router",
    name: "DIALOG ZOOM 298/724 (ROUTER)",
    description:
      "Best matched with Dialog Home Broadband Work & Learn Plus Rs. 298 / Rs. 724 packs.",
    carrier: "Dialog",
    badge: "Popular",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 150,
    ispActivationNote:
      "Best matched with Dialog Home Broadband Work & Learn Plus Rs. 298 / Rs. 724 packs.",
    highlights: [
      "Router Package",
      "Works with Rs. 298 & Rs. 724 packs",
      "Dialog Router — No Speed Limit",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 1,
  },
  {
    id: "dialog-sim-video-conf",
    name: "DIALOG SIM VIDEO CONFERENCING 224/724",
    description:
      "Dialog Rs. 224 pack includes 25 GB (30 days); 50 GB tier covers 1–2 activations.",
    carrier: "Dialog",
    badge: "New",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 50,
    ispActivationNote:
      "Dialog Rs. 224 pack includes 25 GB (30 days); 50 GB tier covers 1–2 activations.",
    highlights: [
      "SIM Package (Rs. 224 / Rs. 724)",
      "Works with 724 Video Conferencing",
      "No Speed Limit (Test First)",
      "Can Get ISP Speed Limit",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 2,
  },
  {
    id: "dialog-tiktok-sim",
    name: "DIALOG TIKTOK 297/997 (MOBILE SIM)",
    description:
      "Works with Dialog TikTok Rs. 297 & Rs. 997 packs (2 Mbps speed cap on mobile SIM).",
    carrier: "Dialog",
    badge: "New",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 0,
    ispActivationNote:
      "Works with Dialog TikTok Rs. 297 & Rs. 997 packs (2 Mbps speed cap on mobile SIM).",
    highlights: [
      "Router / Mobile Package",
      "Works with Rs. 297 & Rs. 997 packs",
      "Dialog SIM — 2 Mbps",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 3,
  },

  // 4-6: SLT
  {
    id: "slt-netflix",
    name: "SLT NETFLIX (Fibre, 4G, ADSL)",
    description:
      "Built for SLT Rs. 1,990 Unlimited Entertainment (Netflix) add-on — Unlimited GB tier recommended.",
    carrier: "SLT",
    badge: "Popular",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 0,
    ispActivationNote:
      "Built for SLT Rs. 1,990 Unlimited Entertainment (Netflix) add-on — Unlimited GB tier recommended.",
    highlights: [
      "Works with Rs. 1,990 Netflix package",
      "SLT Fibre / 4G / ADSL",
      "No Speed Limit",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 4,
  },
  {
    id: "slt-zoom",
    name: "SLT ZOOM (Fibre, 4G, ADSL)",
    description:
      "Matches SLT Meet Lite (30 GB, Rs. 195), Meet Max (100 GB, Rs. 490), and Flash 5/10.",
    carrier: "SLT",
    badge: "",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 150,
    ispActivationNote:
      "Matches SLT Meet Lite (30 GB, Rs. 195), Meet Max (100 GB, Rs. 490), and Flash 5/10.",
    highlights: [
      "No Speed Limit",
      "Works with Meet Lite (30GB) & Meet Max (100GB)",
      "Works with Flash 5/10",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 5,
  },
  {
    id: "slt-zoom-prepaid-235",
    name: "SLT ZOOM PREPAID 235",
    description:
      "For SLT 4G Prepaid Rs. 235 package only — 50 GB tier recommended.",
    carrier: "SLT",
    badge: "",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 50,
    ispActivationNote:
      "For SLT 4G Prepaid Rs. 235 package only — 50 GB tier recommended.",
    highlights: [
      "No Speed Limit",
      "SLT 4G Prepaid Only",
      "Works with Rs. 235 Package",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 6,
  },

  // 7: Hutch
  {
    id: "hutch-zoom",
    name: "HUTCH ZOOM 224/494/794",
    description:
      "Rs. 224 reload gives 30 GB (no speed limit); Rs. 494 / Rs. 794 carry a 2 Mbps cap.",
    carrier: "Hutch",
    badge: "Popular",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 50,
    ispActivationNote:
      "Rs. 224 reload gives 30 GB (no speed limit); Rs. 494 / Rs. 794 carry a 2 Mbps cap.",
    highlights: [
      "Renewable",
      "Rs. 224 (No Speed Limit, 30GB limit)",
      "Rs. 494 / 794 (Speed Limit 2 Mbps)",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 7,
  },

  // 8-10: Airtel
  {
    id: "airtel-tiktok",
    name: "AIRTEL TIKTOK 297/997",
    description:
      "Matches Airtel Rs. 297 (7d Unlimited) & Rs. 997 Unlimited TikTok packs.",
    carrier: "Airtel",
    badge: "Popular",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 0,
    ispActivationNote:
      "Matches Airtel Rs. 297 (7d Unlimited) & Rs. 997 Unlimited TikTok packs.",
    highlights: [
      "No Speed Limit",
      "Renewable",
      "Works with Rs. 297 / Rs. 997 packs",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [2],
    active: true,
    popular: true,
    sortOrder: 8,
  },
  {
    id: "airtel-zoom-215",
    name: "AIRTEL ZOOM 215",
    description:
      "Works with Airtel Rs. 215 Zoom package — 50 GB tier covers standard monthly usage.",
    carrier: "Airtel",
    badge: "Best Value",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 50,
    ispActivationNote:
      "Works with Airtel Rs. 215 Zoom package — 50 GB tier covers standard monthly usage.",
    highlights: [
      "No Speed Limit",
      "Renewable",
      "Works with Rs. 215 Zoom pack",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [2],
    active: true,
    popular: false,
    sortOrder: 9,
  },
  {
    id: "airtel-youtube",
    name: "AIRTEL 135/260 YOUTUBE",
    description: "Works with Airtel Rs. 135 / Rs. 260 YouTube packages.",
    carrier: "Airtel",
    badge: "",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 50,
    ispActivationNote: "Works with Airtel Rs. 135 / Rs. 260 YouTube packages.",
    highlights: [
      "No Speed Limit",
      "Works for Rs. 135 / Rs. 260 package",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [2],
    active: true,
    popular: false,
    sortOrder: 10,
  },

  // 11: Mobitel
  {
    id: "mobitel-zoom",
    name: "MOBITEL ZOOM (Android Only, IP Hunt Needed)",
    description:
      "Android only; requires IP Hunt and follows Mobitel Zoom package GB cap.",
    carrier: "Mobitel",
    badge: "Popular",
    serverLabel: "SG SERVER",
    validityLabel: "1 Month",
    p2pRestricted: true,
    recommendedTierGb: 50,
    ispActivationNote:
      "Android only; requires IP Hunt and follows Mobitel Zoom package GB cap.",
    highlights: [
      "No Speed Limit",
      "ISP GB Limit Applies",
      "Need to IP Hunt (Android Only)",
    ],
    pricingTiers: DATA_TIERS,
    priceLkr: 200,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 0,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 11,
  },
];
