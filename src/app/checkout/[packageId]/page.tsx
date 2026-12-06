import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import CheckoutClient from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Bank Transfer Checkout",
  description: "Complete your Binko VPN order via bank transfer.",
  robots: {
    index: false,
    follow: false,
  },
};

async function CheckoutLoader({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  const { packageId } = await params;
  return <CheckoutClient packageId={packageId} />;
}

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] flex-1 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
        </div>
      }
    >
      <CheckoutLoader params={params} />
    </Suspense>
  );
}
