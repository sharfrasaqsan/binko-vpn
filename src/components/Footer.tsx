import Link from "next/link";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import BinkoLogo from "@/components/BinkoLogo";

export default function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        mt: "auto",
        borderTop: "1px solid",
        borderColor: "divider",
        bgcolor: "background.default",
        py: { xs: 5, md: 6 },
      }}
    >
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={4}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", md: "center" },
          }}
        >
          <Box sx={{ maxWidth: 380 }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", mb: 1.25 }}>
              <BinkoLogo size={28} />
              <Typography
                variant="h6"
                sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}
              >
                Binko VPN
              </Typography>
            </Stack>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ lineHeight: 1.65 }}
            >
              High-speed, zero-log private VPN engineered for low-latency
              streaming, gaming, and encrypted browsing across all your devices.
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={{ xs: 1.5, sm: 3.5 }}
            sx={{ color: "text.secondary" }}
          >
            <Link href="/">
              <Typography
                variant="body2"
                component="span"
                sx={{ "&:hover": { color: "primary.main" } }}
              >
                Home
              </Typography>
            </Link>
            <Link href="/pricing">
              <Typography
                variant="body2"
                component="span"
                sx={{ "&:hover": { color: "primary.main" } }}
              >
                Pricing
              </Typography>
            </Link>
            <Link href="/guide">
              <Typography
                variant="body2"
                component="span"
                sx={{ "&:hover": { color: "primary.main" } }}
              >
                Setup Guide
              </Typography>
            </Link>
            <Link href="/dashboard">
              <Typography
                variant="body2"
                component="span"
                sx={{ "&:hover": { color: "primary.main" } }}
              >
                Dashboard
              </Typography>
            </Link>
          </Stack>
        </Stack>

        <Divider sx={{ my: 3.5 }} />

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
          }}
        >
          <Typography variant="caption" color="text.secondary">
            © 2026 Binko (binko.com.lk). All rights reserved.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            WireGuard &amp; VLESS Reality • Strict Zero-Log Architecture
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
