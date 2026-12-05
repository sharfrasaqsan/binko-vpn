import { Suspense } from "react";
import type { Metadata } from "next";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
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
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "60vh",
          }}
        >
          <CircularProgress color="primary" size={34} />
        </Box>
      }
    >
      <CheckoutLoader params={params} />
    </Suspense>
  );
}
