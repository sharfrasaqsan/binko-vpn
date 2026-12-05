import Link from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DevicesRoundedIcon from "@mui/icons-material/DevicesRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import StorageRoundedIcon from "@mui/icons-material/StorageRounded";
import type { VpnPackage } from "@/types";

interface PackageGridProps {
  packages: VpnPackage[];
  renewSubscriptionId?: string;
}

function formatLkr(amount: number): string {
  return `LKR ${amount.toLocaleString("en-US")}`;
}

export default function PackageGrid({
  packages,
  renewSubscriptionId,
}: PackageGridProps) {
  if (packages.length === 0) {
    return (
      <Card sx={{ p: 4, textAlign: "center" }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
          Plans are being updated
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Please check back shortly or contact Binko Support via WhatsApp or
          Telegram for instant activation.
        </Typography>
        <Link href="/guide">
          <Button variant="outlined" color="inherit">
            View Setup Guide
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <Grid container spacing={3} sx={{ alignItems: "stretch" }}>
      {packages.map((pkg) => (
        <Grid key={pkg.id} size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              position: "relative",
              borderColor: pkg.popular
                ? "rgba(56, 189, 248, 0.55)"
                : "rgba(148, 163, 184, 0.14)",
              boxShadow: pkg.popular
                ? "0 0 40px rgba(56, 189, 248, 0.12)"
                : "none",
              "&:hover": {
                borderColor: "rgba(56, 189, 248, 0.5)",
                transform: "translateY(-2px)",
              },
            }}
          >
            <CardContent
              sx={{
                p: { xs: 3, sm: 4 },
                flex: 1,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 1,
                  gap: 1,
                }}
              >
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {pkg.name}
                </Typography>
                {pkg.popular && (
                  <Chip
                    label="Most Popular"
                    size="small"
                    color="primary"
                    sx={{ fontWeight: 700 }}
                  />
                )}
              </Stack>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ minHeight: 42 }}
              >
                {pkg.description}
              </Typography>

              <Box sx={{ my: 3 }}>
                <Typography variant="h3" component="span" sx={{ fontWeight: 800 }}>
                  {formatLkr(pkg.priceLkr)}
                </Typography>
                <Typography
                  variant="body2"
                  component="span"
                  color="text.secondary"
                  sx={{ ml: 0.75 }}
                >
                  / {pkg.durationDays} days
                </Typography>
              </Box>

              <Stack spacing={1.5} sx={{ mb: 4, flex: 1 }}>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                  <StorageRoundedIcon
                    sx={{ fontSize: 18, color: "primary.main" }}
                  />
                  <Typography variant="body2" color="text.primary">
                    {pkg.gbLimit === 0
                      ? "Unlimited High-Speed Data"
                      : `${pkg.gbLimit} GB High-Speed Data`}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                  <ScheduleRoundedIcon
                    sx={{ fontSize: 18, color: "primary.main" }}
                  />
                  <Typography variant="body2" color="text.primary">
                    Valid for {pkg.durationDays} Days
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                  <DevicesRoundedIcon
                    sx={{ fontSize: 18, color: "primary.main" }}
                  />
                  <Typography variant="body2" color="text.primary">
                    Up to {pkg.deviceLimit}{" "}
                    {pkg.deviceLimit === 1 ? "Device" : "Devices"}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                  <CheckCircleRoundedIcon
                    sx={{ fontSize: 18, color: "primary.main" }}
                  />
                  <Typography variant="body2" color="text.primary">
                    VLESS + Reality &amp; Singapore Nodes
                  </Typography>
                </Stack>
              </Stack>

              <Link
                href={
                  renewSubscriptionId
                    ? `/checkout/${pkg.id}?renew=${encodeURIComponent(
                        renewSubscriptionId
                      )}`
                    : `/checkout/${pkg.id}`
                }
                style={{ width: "100%" }}
              >
                <Button
                  variant={pkg.popular ? "contained" : "outlined"}
                  color={pkg.popular ? "primary" : "inherit"}
                  fullWidth
                  size="large"
                >
                  {renewSubscriptionId ? "Select for Renewal" : "Buy Now"}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
