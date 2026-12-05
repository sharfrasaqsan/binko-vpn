import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import DevicesRoundedIcon from "@mui/icons-material/DevicesRounded";
import QueryStatsRoundedIcon from "@mui/icons-material/QueryStatsRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import VpnLockRoundedIcon from "@mui/icons-material/VpnLockRounded";
import FaqAccordion from "@/components/FaqAccordion";
import PackageGrid from "@/components/PackageGrid";
import { getActivePackages } from "@/lib/data/packages";

const FEATURES = [
  {
    icon: <BoltRoundedIcon sx={{ color: "#38BDF8" }} />,
    title: "High-Speed Singapore Nodes",
    description:
      "Direct APAC peering delivers ultra-low latency and consistent gigabit throughput for 4K streaming, remote work, and gaming.",
  },
  {
    icon: <VpnLockRoundedIcon sx={{ color: "#6366F1" }} />,
    title: "VLESS + Reality Stealth Encryption",
    description:
      "Modern TLS-grade stealth transport masks VPN signatures to bypass aggressive ISP throttling and restrictive networks.",
  },
  {
    icon: <DevicesRoundedIcon sx={{ color: "#38BDF8" }} />,
    title: "Works on Android, iOS, Windows & Mac",
    description:
      "Import your personal subscription link or scan a QR code in under 60 seconds using v2rayNG, Hiddify, Streisand, or v2rayN.",
  },
  {
    icon: <QueryStatsRoundedIcon sx={{ color: "#6366F1" }} />,
    title: "Instant Usage Tracking",
    description:
      "Check live bandwidth consumption, remaining GB, and expiry dates anytime right from your Binko Dashboard.",
  },
];

const STATS = [
  { value: "10 Gbps", label: "Singapore uplink capacity" },
  { value: "< 35 ms", label: "Regional APAC latency" },
  { value: "0", label: "Activity or DNS logs stored" },
  { value: "60 sec", label: "QR-code device setup" },
];

export default async function HomePage() {
  const packages = await getActivePackages();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://binko.com.lk"
  ).replace(/\/$/, "");

  const lowestPrice =
    packages.length > 0
      ? Math.min(...packages.map((p) => p.priceLkr))
      : 750;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Binko VPN",
    applicationCategory: "SecurityApplication",
    operatingSystem: "Android, iOS, Windows, macOS",
    url: siteUrl,
    description:
      "Fast, private, reliable VPN access powered by VLESS + Reality stealth encryption and high-speed Singapore nodes.",
    offers: {
      "@type": "Offer",
      priceCurrency: "LKR",
      price: lowestPrice,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <Box>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero Section */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          pt: { xs: 8, md: 13 },
          pb: { xs: 8, md: 12 },
          background:
            "radial-gradient(circle at 20% 15%, rgba(56, 189, 248, 0.14), transparent 42%), radial-gradient(circle at 80% 10%, rgba(99, 102, 241, 0.14), transparent 42%)",
        }}
      >
        <Container maxWidth="lg">
          <Stack spacing={3.5} sx={{ alignItems: "center", textAlign: "center" }}>
            <Chip
              icon={<ShieldRoundedIcon sx={{ fontSize: 16 }} />}
              label="VLESS + Reality • High-Speed Singapore Nodes"
              variant="outlined"
              sx={{
                borderColor: "rgba(56, 189, 248, 0.35)",
                bgcolor: "rgba(56, 189, 248, 0.08)",
                color: "primary.light",
                px: 1,
              }}
            />

            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: "2.35rem", sm: "3.35rem", md: "4.1rem" },
                lineHeight: 1.08,
                maxWidth: 840,
              }}
            >
              Fast, Private, Reliable{" "}
              <Box
                component="span"
                sx={{
                  background: "linear-gradient(135deg, #38BDF8 0%, #818CF8 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                VPN Access
              </Box>
            </Typography>

            <Typography
              variant="h6"
              color="text.secondary"
              sx={{
                maxWidth: 640,
                fontWeight: 400,
                lineHeight: 1.65,
                fontSize: { xs: "1rem", md: "1.15rem" },
              }}
            >
              Binko routes your connection through ultra-low-latency Singapore
              edge servers with VLESS + Reality stealth encryption—keeping your
              traffic private and unthrottled on every device.
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ pt: 1 }}
            >
              <Link href="/pricing">
                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  sx={{ px: 3.5, py: 1.4, fontSize: "1rem" }}
                >
                  View Plans
                </Button>
              </Link>
              <Link href="/guide">
                <Button
                  variant="outlined"
                  color="inherit"
                  size="large"
                  sx={{ px: 3.5, py: 1.4, fontSize: "1rem" }}
                >
                  How to Connect
                </Button>
              </Link>
            </Stack>
          </Stack>

          {/* Key Metrics Strip */}
          <Grid container spacing={2.5} sx={{ mt: { xs: 6, md: 9 } }}>
            {STATS.map((stat) => (
              <Grid key={stat.label} size={{ xs: 6, md: 3 }}>
                <Card
                  sx={{
                    height: "100%",
                    bgcolor: "rgba(17, 24, 39, 0.72)",
                    backdropFilter: "blur(10px)",
                  }}
                >
                  <CardContent sx={{ textAlign: "center", py: 3 }}>
                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 800,
                        background:
                          "linear-gradient(135deg, #38BDF8 0%, #818CF8 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }}
                    >
                      {stat.value}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.75 }}
                    >
                      {stat.label}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Features Grid */}
      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 10 } }}>
        <Stack spacing={1.5} sx={{ textAlign: "center", alignItems: "center", mb: 6 }}>
          <Typography
            variant="overline"
            sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
          >
            WHY BINKO
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: "1.9rem", md: "2.5rem" } }}>
            Built for Speed, Stealth &amp; Simplicity
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ maxWidth: 560 }}
          >
            Modern VLESS + Reality infrastructure engineered for reliable daily
            use without bloated apps.
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          {FEATURES.map((feature) => (
            <Grid key={feature.title} size={{ xs: 12, sm: 6 }}>
              <Card
                sx={{
                  height: "100%",
                  "&:hover": {
                    borderColor: "rgba(56, 189, 248, 0.4)",
                    transform: "translateY(-2px)",
                  },
                }}
              >
                <CardContent sx={{ p: 3.5 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: "rgba(56, 189, 248, 0.08)",
                      border: "1px solid rgba(56, 189, 248, 0.2)",
                      mb: 2.25,
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" gutterBottom>
                    {feature.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ lineHeight: 1.65 }}
                  >
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Live Pricing Section */}
      <Box
        id="plans"
        sx={{
          py: { xs: 7, md: 10 },
          borderTop: "1px solid rgba(148, 163, 184, 0.1)",
          borderBottom: "1px solid rgba(148, 163, 184, 0.1)",
          bgcolor: "rgba(17, 24, 39, 0.35)",
        }}
      >
        <Container maxWidth="lg">
          <Stack
            spacing={1.5}
            sx={{ textAlign: "center", alignItems: "center", mb: 6 }}
          >
            <Typography
              variant="overline"
              sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
            >
              PLANS &amp; PRICING
            </Typography>
            <Typography
              variant="h2"
              sx={{ fontSize: { xs: "1.9rem", md: "2.5rem" } }}
            >
              Simple LKR Plans, Instant Setup
            </Typography>
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ maxWidth: 560 }}
            >
              Pay easily via local bank transfer and receive your VPN
              subscription link right in your dashboard.
            </Typography>
          </Stack>

          <PackageGrid packages={packages} />
        </Container>
      </Box>

      {/* FAQ Section */}
      <Container maxWidth="md" sx={{ py: { xs: 7, md: 10 } }}>
        <Stack spacing={1.5} sx={{ textAlign: "center", alignItems: "center", mb: 5 }}>
          <Typography
            variant="overline"
            sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
          >
            FAQ
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: "1.9rem", md: "2.4rem" } }}>
            Frequently Asked Questions
          </Typography>
        </Stack>

        <FaqAccordion />
      </Container>
    </Box>
  );
}
