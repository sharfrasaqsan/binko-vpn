"use client";

import { useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AutorenewRoundedIcon from "@mui/icons-material/AutorenewRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import QrCode2RoundedIcon from "@mui/icons-material/QrCode2Rounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import QrCodeModal from "@/components/QrCodeModal";
import type { EnrichedSubscription } from "@/app/api/subscriptions/me/route";
import type { FirestoreTimestamp } from "@/types";

interface SubscriptionCardProps {
  subscription: EnrichedSubscription;
  onCopy: (text: string, label: string) => void;
}

const MS_PER_DAY = 86_400_000;

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

function formatBytesToDisplay(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / 1024 ** 2;
  return `${mb.toFixed(1)} MB`;
}

function formatExpiryCountdown(
  expiryMs: number,
  nowMs: number
): {
  daysRemaining: number;
  countdownText: string;
  formattedDate: string;
} {
  if (expiryMs <= 0) {
    return {
      daysRemaining: 999,
      countdownText: "No expiry set",
      formattedDate: "—",
    };
  }

  const diffMs = expiryMs - nowMs;
  const daysRemaining = Math.ceil(diffMs / MS_PER_DAY);
  const formattedDate = new Date(expiryMs).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  if (diffMs <= 0) {
    const daysAgo = Math.abs(Math.floor(diffMs / MS_PER_DAY));
    return {
      daysRemaining: 0,
      countdownText:
        daysAgo <= 0 ? "Expired today" : `Expired ${daysAgo} day${daysAgo === 1 ? "" : "s"} ago`,
      formattedDate,
    };
  }

  if (daysRemaining === 1) {
    return {
      daysRemaining: 1,
      countdownText: "1 day remaining",
      formattedDate,
    };
  }

  return {
    daysRemaining,
    countdownText: `${daysRemaining} days remaining`,
    formattedDate,
  };
}

export default function SubscriptionCard({
  subscription,
  onCopy,
}: SubscriptionCardProps) {
  const [qrOpen, setQrOpen] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const live = subscription.liveStats;
  const expiryMs =
    live?.expiryTime && live.expiryTime > 0
      ? live.expiryTime
      : toMillis(subscription.expiresAt);

  const { daysRemaining, countdownText, formattedDate } =
    formatExpiryCountdown(expiryMs, nowMs);

  const isDisabled =
    subscription.status === "disabled" || (live ? !live.enabled : false);
  const isExpired =
    subscription.status === "expired" ||
    (live ? live.isExpired : expiryMs > 0 && expiryMs < nowMs);

  const totalGB = live ? live.totalGB : subscription.gbLimit;
  const usedGB = live ? live.usedGB : 0;
  const remainingGB =
    live && totalGB > 0
      ? live.remainingGB
      : totalGB > 0
      ? Math.max(0, totalGB - usedGB)
      : null;
  const usagePercent =
    live && totalGB > 0
      ? live.usagePercent
      : totalGB > 0
      ? Math.min(100, (usedGB / totalGB) * 100)
      : 0;

  const isExhausted = totalGB > 0 && remainingGB !== null && remainingGB <= 0;
  const isExpiringSoon = !isExpired && !isDisabled && daysRemaining <= 3;
  const isRunningLow =
    !isExpired &&
    !isDisabled &&
    !isExhausted &&
    (usagePercent >= 80 || daysRemaining <= 3);

  let statusLabel = "Active";
  let statusColor: "success" | "warning" | "error" | "default" = "success";

  if (isDisabled) {
    statusLabel = "Disabled";
    statusColor = "default";
  } else if (isExpired) {
    statusLabel = "Expired";
    statusColor = "error";
  } else if (isExpiringSoon) {
    statusLabel = "Expiring Soon";
    statusColor = "warning";
  }

  const renewHref = `/pricing?renew=${encodeURIComponent(subscription.id)}`;

  return (
    <>
      <Card
        sx={{
          borderColor:
            isExpired || isExhausted
              ? "rgba(239, 68, 68, 0.4)"
              : isRunningLow
              ? "rgba(245, 158, 11, 0.45)"
              : "rgba(56, 189, 248, 0.25)",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          {/* Header Row */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", sm: "center" },
              mb: 2.5,
            }}
          >
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {subscription.packageName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Client ID: {subscription.xuiClientEmail}
              </Typography>
            </Box>

            <Chip label={statusLabel} color={statusColor} size="small" />
          </Stack>

          {/* Smart Warning Banners */}
          {(isExpired || isExhausted) && (
            <Alert
              severity="error"
              sx={{ mb: 2.5 }}
              action={
                <Link href={renewHref}>
                  <Button color="inherit" size="small" sx={{ fontWeight: 700 }}>
                    Renew Now
                  </Button>
                </Link>
              }
            >
              {isExpired
                ? "Your VPN subscription has expired. Renew now to restore access."
                : "Your data allowance is exhausted. Renew now to top up your quota."}
            </Alert>
          )}

          {isRunningLow && (
            <Alert
              severity="warning"
              sx={{ mb: 2.5 }}
              action={
                <Link href={renewHref}>
                  <Button color="inherit" size="small" sx={{ fontWeight: 700 }}>
                    Renew
                  </Button>
                </Link>
              }
            >
              Running low — Renew now to avoid interruption.
            </Alert>
          )}

          {!subscription.liveStatsAvailable && (
            <Alert severity="info" sx={{ mb: 2.5 }}>
              Live usage stats are temporarily unavailable. Showing cached plan
              details.
            </Alert>
          )}

          {/* Usage & Expiry Grid */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  mb: 1,
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Data Usage
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {totalGB === 0
                    ? `${usedGB} GB / Unlimited`
                    : `${usedGB} GB / ${totalGB} GB`}
                </Typography>
              </Stack>

              <LinearProgress
                variant="determinate"
                value={totalGB === 0 ? 15 : usagePercent}
                color={
                  isExhausted
                    ? "error"
                    : usagePercent >= 80
                    ? "warning"
                    : "primary"
                }
                sx={{
                  height: 10,
                  borderRadius: 5,
                  bgcolor: "rgba(148, 163, 184, 0.14)",
                }}
              />

              <Stack
                direction="row"
                spacing={2}
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                  mt: 1.25,
                  flexWrap: "wrap",
                }}
              >
                <Stack direction="row" spacing={2}>
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: "center" }}
                  >
                    <ArrowUpwardRoundedIcon
                      sx={{ fontSize: 15, color: "primary.main" }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      Up: {formatBytesToDisplay(live?.upBytes ?? 0)}
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: "center" }}
                  >
                    <ArrowDownwardRoundedIcon
                      sx={{ fontSize: 15, color: "secondary.light" }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      Down: {formatBytesToDisplay(live?.downBytes ?? 0)}
                    </Typography>
                  </Stack>
                </Stack>

                <Typography variant="caption" color="text.secondary">
                  {totalGB === 0
                    ? "Unlimited remaining"
                    : `${remainingGB ?? 0} GB remaining`}
                </Typography>
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }}>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  bgcolor: "background.default",
                  border: "1px solid",
                  borderColor: "divider",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  Subscription Expiry
                </Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mt: 0.25 }}>
                  {countdownText}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Expires on {formattedDate}
                </Typography>
              </Box>
            </Grid>
          </Grid>

          <Divider sx={{ mb: 2.5 }} />

          {/* Easy Connection Tools */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            sx={{ flexWrap: "wrap" }}
          >
            <Button
              variant="contained"
              color="primary"
              startIcon={<ContentCopyRoundedIcon fontSize="small" />}
              disabled={!subscription.subscriptionUrl}
              onClick={() =>
                onCopy(subscription.subscriptionUrl, "Subscription link")
              }
            >
              Copy Subscription Link
            </Button>

            <Button
              variant="outlined"
              color="inherit"
              startIcon={<ContentCopyRoundedIcon fontSize="small" />}
              disabled={!subscription.vlessLink}
              onClick={() => onCopy(subscription.vlessLink, "VLESS link")}
            >
              Copy VLESS Link
            </Button>

            <Button
              variant="outlined"
              color="primary"
              startIcon={<QrCode2RoundedIcon fontSize="small" />}
              disabled={
                !subscription.subscriptionUrl && !subscription.vlessLink
              }
              onClick={() => setQrOpen(true)}
            >
              Show QR Code
            </Button>

            <Link href={renewHref}>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<AutorenewRoundedIcon fontSize="small" />}
                fullWidth
              >
                Renew Plan
              </Button>
            </Link>
          </Stack>

          <Box sx={{ mt: 2 }}>
            <Typography
              component={Link}
              href="/guide"
              variant="caption"
              color="primary.main"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                "&:hover": { textDecoration: "underline" },
              }}
            >
              <HelpOutlineRoundedIcon sx={{ fontSize: 15 }} />
              Need help connecting? View Setup Guide
            </Typography>
          </Box>
        </CardContent>
      </Card>

      <QrCodeModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        packageName={subscription.packageName}
        subscriptionUrl={subscription.subscriptionUrl}
        vlessLink={subscription.vlessLink}
        onCopy={onCopy}
      />
    </>
  );
}
