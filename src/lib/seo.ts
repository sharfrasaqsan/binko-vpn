import { createElement } from "react";
import type { VpnPackage } from "@/types";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://purchase-binko.com.lk"
).replace(/\/$/, "");

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const SERVICE_ID = `${SITE_URL}/#vpn-service`;

export interface FaqItem {
  question: string;
  answer: string;
}

export interface HowToStepInput {
  name: string;
  text: string;
  image?: string;
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildOrganizationSchema() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Binko VPN",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/icons/icon-512.svg`,
    },
    areaServed: {
      "@type": "Country",
      name: "Sri Lanka",
    },
  };
}

export function buildWebsiteSchema() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: "Binko VPN",
    url: SITE_URL,
    publisher: {
      "@id": ORG_ID,
    },
  };
}

export function buildServiceOfferSchema(packages: VpnPackage[]) {
  const active = packages.filter((p) => p.active);
  const prices = active.map((p) => p.priceLkr).filter((n) => n > 0);
  const lowPrice = prices.length > 0 ? Math.min(...prices) : 200;
  const highPrice = prices.length > 0 ? Math.max(...prices) : 3500;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": SERVICE_ID,
    name: "Binko VPN — VLESS + Reality Subscription",
    description:
      "Fast, stealth VLESS + Reality VPN built for Sri Lanka (SLT, Dialog, Mobitel, Hutch, Airtel) with Singapore 10 Gbps edge nodes, live GB telemetry, and local LKR bank transfer activation.",
    brand: {
      "@id": ORG_ID,
    },
    category: "SecurityApplication",
    offers:
      active.length > 0
        ? active.map((pkg) => ({
            "@type": "Offer",
            name: pkg.name,
            description:
              pkg.description ||
              `${pkg.gbLimit === 0 ? "Unlimited" : `${pkg.gbLimit} GB`} · ${pkg.durationDays} days · ${pkg.deviceLimit} devices`,
            priceCurrency: "LKR",
            price: pkg.priceLkr,
            availability: "https://schema.org/InStock",
            url: `${SITE_URL}/pricing`,
          }))
        : [
            {
              "@type": "AggregateOffer",
              priceCurrency: "LKR",
              lowPrice,
              highPrice,
              availability: "https://schema.org/InStock",
              url: `${SITE_URL}/pricing`,
            },
          ],
  };
}

export function buildFaqSchema(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildHowToSchema({
  name,
  description,
  totalTime,
  steps,
}: {
  name: string;
  description: string;
  totalTime: string;
  steps: HowToStepInput[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    totalTime,
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.image
        ? {
            image: step.image.startsWith("http")
              ? step.image
              : `${SITE_URL}${step.image}`,
          }
        : {}),
    })),
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
    })),
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return createElement("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: json },
  });
}
