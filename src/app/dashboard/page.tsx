import type { Metadata } from "next";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import LockPersonRoundedIcon from "@mui/icons-material/LockPersonRounded";

export const metadata: Metadata = {
  title: "Dashboard & Login",
  description: "Access your Binko VPN subscription, usage stats, and device configurations.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardPage() {
  return (
    <Container
      maxWidth="sm"
      sx={{
        py: { xs: 8, md: 12 },
        flex: 1,
        display: "flex",
        alignItems: "center",
      }}
    >
      <Card sx={{ width: "100%", p: { xs: 2, md: 3 } }}>
        <CardContent>
          <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center" }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 3,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "rgba(56, 189, 248, 0.12)",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                color: "primary.main",
              }}
            >
              <LockPersonRoundedIcon fontSize="large" />
            </Box>

            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              Binko Member Portal
            </Typography>

            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ lineHeight: 1.65 }}
            >
              Sign in to manage your active VPN subscription, view live
              bandwidth usage, and download WireGuard or VLESS QR configs.
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ width: "100%", pt: 1 }}
            >
              <Link href="/pricing" style={{ flex: 1 }}>
                <Button variant="contained" color="primary" fullWidth>
                  Explore Plans
                </Button>
              </Link>
              <Link href="/guide" style={{ flex: 1 }}>
                <Button variant="outlined" color="inherit" fullWidth>
                  Setup Guide
                </Button>
              </Link>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}
