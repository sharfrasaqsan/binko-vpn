import { Suspense } from "react";
import type { Metadata } from "next";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import AdminClient from "@/components/AdminClient";

export const metadata: Metadata = {
  title: "Admin Console",
  description: "Binko VPN order verification, subscription, and package management.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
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
      <AdminClient />
    </Suspense>
  );
}
