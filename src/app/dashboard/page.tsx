import { Suspense } from "react";
import type { Metadata } from "next";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import DashboardClient from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Manage your Binko VPN subscriptions, check live bandwidth usage, and copy your QR or VLESS connection links.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <Box
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "55vh",
          }}
        >
          <CircularProgress color="primary" size={34} />
        </Box>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
