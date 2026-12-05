import { Suspense } from "react";
import type { Metadata } from "next";
import Alert from "@mui/material/Alert";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import PackageStore from "@/components/PackageStore";
import { getActivePackages } from "@/lib/data/packages";
import type { VpnPackage } from "@/types";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Explore Binko VPN LKR plans with high-speed Singapore nodes, VLESS + Reality encryption, and instant bank transfer activation.",
  alternates: {
    canonical: "/pricing",
  },
};

async function PricingPackagesSection({
  packages,
  searchParams,
}: {
  packages: VpnPackage[];
  searchParams: Promise<{ renew?: string }>;
}) {
  const resolved = await searchParams;
  const renewId = resolved.renew?.trim() || undefined;

  return (
    <>
      {renewId && (
        <Alert severity="info" sx={{ mb: 4 }}>
          Renewing your existing VPN subscription — select a plan below to
          extend your expiry and refresh your data quota while keeping the same
          VPN link.
        </Alert>
      )}
      <PackageStore packages={packages} renewSubscriptionId={renewId} />
    </>
  );
}

export default async function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ renew?: string }>;
}) {
  const packages = await getActivePackages();

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
      <Stack
        spacing={2}
        sx={{ alignItems: "center", textAlign: "center", mb: 6 }}
      >
        <Typography
          variant="overline"
          sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
        >
          TRANSPARENT LKR PRICING
        </Typography>
        <Typography
          variant="h1"
          sx={{ fontSize: { xs: "2.1rem", md: "3rem" } }}
        >
          Choose Your Binko Plan
        </Typography>
        <Typography
          variant="body1"
          color="text.secondary"
          sx={{ maxWidth: 560 }}
        >
          Pay once via bank transfer—no auto-renew surprises. Renew anytime with
          one click while keeping the same VPN link.
        </Typography>
      </Stack>

      <Suspense fallback={<PackageStore packages={packages} />}>
        <PricingPackagesSection
          packages={packages}
          searchParams={searchParams}
        />
      </Suspense>
    </Container>
  );
}
