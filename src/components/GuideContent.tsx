"use client";

import { useState } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AndroidRoundedIcon from "@mui/icons-material/AndroidRounded";
import AppleIcon from "@mui/icons-material/Apple";
import LaptopMacRoundedIcon from "@mui/icons-material/LaptopMacRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import QrCode2RoundedIcon from "@mui/icons-material/QrCode2Rounded";

interface PlatformGuide {
  id: string;
  label: string;
  icon: React.ReactElement;
  clients: Array<{ name: string; url: string }>;
  steps: string[];
  tip: string;
}

const PLATFORMS: PlatformGuide[] = [
  {
    id: "android",
    label: "Android",
    icon: <AndroidRoundedIcon fontSize="small" />,
    clients: [
      {
        name: "v2rayNG (Google Play)",
        url: "https://play.google.com/store/apps/details?id=com.v2ray.ang",
      },
      {
        name: "Hiddify (Google Play)",
        url: "https://play.google.com/store/apps/details?id=app.hiddify.com",
      },
    ],
    steps: [
      "Install v2rayNG or Hiddify from Google Play using the official links above.",
      "Open your Binko Dashboard and copy your Subscription URL (or display the QR code on another screen).",
      "In v2rayNG, tap '+' → 'Import config from QRcode' or 'Import config from Clipboard'. In Hiddify, tap '+' → 'Add from Clipboard'.",
      "Tap the newly imported Singapore profile and press the Connect button at the bottom.",
    ],
    tip: "Using the Subscription URL lets you tap 'Update Subscription' anytime to refresh servers automatically.",
  },
  {
    id: "ios",
    label: "iPhone & iPad",
    icon: <AppleIcon fontSize="small" />,
    clients: [
      {
        name: "Streisand (App Store)",
        url: "https://apps.apple.com/app/streisand/id6450534064",
      },
      {
        name: "FoXray (App Store)",
        url: "https://apps.apple.com/app/foxray/id6448898396",
      },
    ],
    steps: [
      "Download Streisand or FoXray from the iOS App Store.",
      "Sign in to your Binko Dashboard in Safari and copy your Subscription URL or tap 'Show QR Code'.",
      "In Streisand, tap '+' → 'Import from Clipboard' or 'Scan QR Code' (in FoXray, tap the subscription '+' icon).",
      "Approve the iOS VPN configuration prompt (Face ID / Passcode) and toggle the connection on.",
    ],
    tip: "Streisand supports both single VLESS links and full Subscription URLs with automatic latency testing.",
  },
  {
    id: "desktop",
    label: "Windows / macOS",
    icon: <LaptopMacRoundedIcon fontSize="small" />,
    clients: [
      {
        name: "Hiddify (Windows & macOS)",
        url: "https://github.com/hiddify/hiddify-app/releases/latest",
      },
      {
        name: "v2rayN (Windows & macOS)",
        url: "https://github.com/2dust/v2rayN/releases/latest",
      },
    ],
    steps: [
      "Download and install the latest official Hiddify or v2rayN release for Windows or macOS.",
      "Open your Binko Dashboard and click 'Copy Subscription URL' (or 'Copy VLESS Link').",
      "In Hiddify, click 'New Profile' → 'Add from Clipboard'. In v2rayN, press Ctrl+V (or Cmd+V) on the main window.",
      "Select the imported Binko profile, enable System Proxy (or TUN mode for full-device routing), and click Connect.",
    ],
    tip: "For gaming or desktop apps that ignore system proxy settings, enable TUN / VPN mode inside Hiddify.",
  },
];

export default function GuideContent() {
  const [tab, setTab] = useState(0);
  const current = PLATFORMS[tab];

  return (
    <Container maxWidth="md" sx={{ py: { xs: 7, md: 10 } }}>
      <Stack
        spacing={2}
        sx={{ textAlign: "center", alignItems: "center", mb: 5 }}
      >
        <Typography
          variant="overline"
          sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
        >
          SETUP GUIDE
        </Typography>
        <Typography
          variant="h1"
          sx={{ fontSize: { xs: "2.1rem", md: "2.85rem" } }}
        >
          Connect in Under 60 Seconds
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 560 }}>
          Choose your device below, install an official client, and import your
          Binko Subscription URL or QR code.
        </Typography>
      </Stack>

      <Card>
        <Box sx={{ borderBottom: "1px solid rgba(148, 163, 184, 0.14)" }}>
          <Tabs
            value={tab}
            onChange={(_, newValue: number) => setTab(newValue)}
            variant="fullWidth"
            textColor="primary"
            indicatorColor="primary"
          >
            {PLATFORMS.map((platform) => (
              <Tab
                key={platform.id}
                icon={platform.icon}
                iconPosition="start"
                label={platform.label}
                sx={{ textTransform: "none", fontWeight: 600, minHeight: 58 }}
              />
            ))}
          </Tabs>
        </Box>

        <CardContent sx={{ p: { xs: 3, md: 4.5 } }}>
          <Typography
            variant="overline"
            color="primary.main"
            sx={{ fontWeight: 700 }}
          >
            OFFICIAL RECOMMENDED APPS
          </Typography>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ mt: 1, mb: 3.5 }}
          >
            {current.clients.map((client) => (
              <Button
                key={client.name}
                component="a"
                href={client.url}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                color="primary"
                endIcon={<OpenInNewRoundedIcon fontSize="small" />}
              >
                {client.name}
              </Button>
            ))}
          </Stack>

          <Stack spacing={2.25}>
            {current.steps.map((step, index) => (
              <Stack
                key={step}
                direction="row"
                spacing={2}
                sx={{ alignItems: "flex-start" }}
              >
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: "rgba(56, 189, 248, 0.14)",
                    border: "1px solid rgba(56, 189, 248, 0.35)",
                    color: "primary.main",
                    fontWeight: 700,
                    fontSize: "0.85rem",
                  }}
                >
                  {index + 1}
                </Box>
                <Typography
                  variant="body1"
                  color="text.primary"
                  sx={{ pt: 0.25, lineHeight: 1.6 }}
                >
                  {step}
                </Typography>
              </Stack>
            ))}
          </Stack>

          <Box
            sx={{
              mt: 3.5,
              p: 2,
              borderRadius: 2.5,
              bgcolor: "rgba(56, 189, 248, 0.06)",
              border: "1px solid rgba(56, 189, 248, 0.2)",
              display: "flex",
              alignItems: "flex-start",
              gap: 1.5,
            }}
          >
            <QrCode2RoundedIcon
              sx={{ color: "primary.main", mt: 0.25, flexShrink: 0 }}
            />
            <Box>
              <Chip
                label="Pro Tip"
                size="small"
                color="primary"
                variant="outlined"
                sx={{ mb: 0.75, height: 22 }}
              />
              <Typography variant="body2" color="text.secondary">
                {current.tip}
              </Typography>
            </Box>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{
              mt: 4,
              pt: 3,
              borderTop: "1px solid rgba(148, 163, 184, 0.14)",
            }}
          >
            <Link href="/dashboard">
              <Button variant="contained" color="primary">
                Open Dashboard for QR &amp; Link
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outlined" color="inherit">
                View Plans
              </Button>
            </Link>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  );
}
