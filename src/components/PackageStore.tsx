"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DnsRoundedIcon from "@mui/icons-material/DnsRounded";
import PublicOffRoundedIcon from "@mui/icons-material/PublicOffRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import {
  CARRIER_META,
  DATA_TIERS,
  DURATION_OPTIONS,
  calculatePlanPrice,
} from "@/lib/catalog";
import type { CarrierName, VpnPackage } from "@/types";

const CARRIERS: CarrierName[] = ["SLT", "Airtel", "Dialog", "Hutch", "Mobitel"];

interface PackageStoreProps {
  packages: VpnPackage[];
  renewSubscriptionId?: string;
}

export default function PackageStore({
  packages,
  renewSubscriptionId,
}: PackageStoreProps) {
  const router = useRouter();
  const [selectedCarrier, setSelectedCarrier] = useState<CarrierName>("SLT");
  const [activePkg, setActivePkg] = useState<VpnPackage | null>(null);
  const [selectedGb, setSelectedGb] = useState<number>(100);
  const [selectedMonths, setSelectedMonths] = useState<1 | 2 | 3>(1);

  const visiblePackages = useMemo(() => {
    const byCarrier = packages.filter((p) => p.carrier === selectedCarrier);
    if (byCarrier.length > 0) return byCarrier;
    return packages;
  }, [packages, selectedCarrier]);

  const currentTier =
    DATA_TIERS.find((t) => t.gbLimit === selectedGb) ?? DATA_TIERS[0];
  const pricing = calculatePlanPrice(currentTier.priceLkr, selectedMonths);

  const handleOpenModal = (pkg: VpnPackage) => {
    setActivePkg(pkg);
    setSelectedGb(pkg.gbLimit || 100);
    setSelectedMonths(1);
  };

  const handleProceed = () => {
    if (!activePkg) return;
    const params = new URLSearchParams({
      gb: String(selectedGb),
      months: String(selectedMonths),
    });
    if (renewSubscriptionId) {
      params.set("renew", renewSubscriptionId);
    }
    router.push(`/checkout/${activePkg.id}?${params.toString()}`);
  };

  return (
    <Box>
      {/* Carrier Pill Selector */}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 1,
          mb: 4.5,
        }}
      >
        <Box
          sx={{
            display: "inline-flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 0.75,
            p: 0.75,
            borderRadius: 999,
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          {CARRIERS.map((carrier) => {
            const meta = CARRIER_META[carrier];
            const isSelected = selectedCarrier === carrier;
            return (
              <Button
                key={carrier}
                onClick={() => setSelectedCarrier(carrier)}
                size="small"
                sx={{
                  borderRadius: 999,
                  px: 2.25,
                  py: 0.8,
                  color: isSelected ? "text.primary" : "text.secondary",
                  bgcolor: isSelected ? meta.glow : "transparent",
                  border: "1px solid",
                  borderColor: isSelected ? meta.accent : "transparent",
                  fontWeight: isSelected ? 700 : 600,
                  gap: 1,
                  "&:hover": {
                    bgcolor: meta.glow,
                    color: "text.primary",
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: meta.accent,
                  }}
                />
                {meta.label}
              </Button>
            );
          })}
        </Box>
      </Stack>

      {/* Carrier Package Cards */}
      <Grid container spacing={3} sx={{ alignItems: "stretch" }}>
        {visiblePackages.map((pkg) => {
          const carrier = pkg.carrier ?? "SLT";
          const meta = CARRIER_META[carrier];
          const badgeLabel = pkg.badge || (pkg.popular ? "Popular" : undefined);

          return (
            <Grid key={pkg.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Card
                sx={{
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden",
                  position: "relative",
                  borderColor: pkg.popular ? meta.accent : "divider",
                  "&:hover": {
                    borderColor: meta.accent,
                    transform: "translateY(-3px)",
                    boxShadow: `0 12px 32px ${meta.glow}`,
                  },
                }}
              >
                {/* Carrier Gradient Header Banner */}
                <Box
                  sx={{
                    px: 2.5,
                    py: 2,
                    background: `linear-gradient(135deg, ${meta.glow} 0%, transparent 75%)`,
                    borderBottom: "1px solid",
                    borderColor: "divider",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Box
                    sx={{
                      px: 1.5,
                      py: 0.6,
                      borderRadius: 2,
                      bgcolor: "background.default",
                      border: "1px solid",
                      borderColor: meta.accent,
                      fontWeight: 800,
                      fontSize: "0.78rem",
                      letterSpacing: 0.5,
                      color: meta.accent,
                    }}
                  >
                    {carrier.toUpperCase()}
                  </Box>

                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    {badgeLabel && (
                      <Chip
                        label={badgeLabel}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ height: 22, fontSize: "0.7rem" }}
                      />
                    )}
                    <Chip
                      label="ACTIVE"
                      size="small"
                      sx={{
                        height: 22,
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        bgcolor: "rgba(16, 185, 129, 0.14)",
                        color: "#10B981",
                        border: "1px solid rgba(16, 185, 129, 0.35)",
                      }}
                    />
                  </Stack>
                </Box>

                <CardContent
                  sx={{
                    p: 2.75,
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 800, mb: 1.75, minHeight: 48 }}
                  >
                    {pkg.name}
                  </Typography>

                  {/* Spec rows */}
                  <Stack spacing={1} sx={{ mb: 2.25 }}>
                    <Stack
                      direction="row"
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: "center", color: "text.secondary" }}
                      >
                        <DnsRoundedIcon sx={{ fontSize: 15 }} />
                        <Typography variant="caption">Server</Typography>
                      </Stack>
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>
                        {pkg.serverLabel || "SG SERVER"}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: "center", color: "text.secondary" }}
                      >
                        <ScheduleRoundedIcon sx={{ fontSize: 15 }} />
                        <Typography variant="caption">Validity</Typography>
                      </Stack>
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>
                        1 Month
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: "center", color: "text.secondary" }}
                      >
                        <PublicOffRoundedIcon sx={{ fontSize: 15 }} />
                        <Typography variant="caption">P2P / Torrent</Typography>
                      </Stack>
                      <Typography
                        variant="caption"
                        sx={{ fontWeight: 700, color: "warning.main" }}
                      >
                        {pkg.p2pRestricted === false ? "Allowed" : "Restricted"}
                      </Typography>
                    </Stack>
                  </Stack>

                  {/* Feature Pills */}
                  <Grid container spacing={1} sx={{ mb: 3, flex: 1 }}>
                    {(pkg.highlights && pkg.highlights.length > 0
                      ? pkg.highlights
                      : ["No Speed Limit", "Unlimited Device Login"]
                    ).map((item) => (
                      <Grid key={item} size={{ xs: 12, sm: 6 }}>
                        <Box
                          sx={{
                            px: 1.25,
                            py: 0.75,
                            borderRadius: 1.5,
                            bgcolor: "background.default",
                            border: "1px solid",
                            borderColor: "divider",
                            display: "flex",
                            alignItems: "center",
                            gap: 0.75,
                            height: "100%",
                          }}
                        >
                          <CheckRoundedIcon
                            sx={{
                              fontSize: 14,
                              color: "success.main",
                              flexShrink: 0,
                            }}
                          />
                          <Typography
                            variant="caption"
                            noWrap
                            title={item}
                            sx={{ fontSize: "0.72rem" }}
                          >
                            {item}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>

                  <Divider sx={{ mb: 2 }} />

                  {/* Price & Buy Now */}
                  <Stack
                    direction="row"
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: "block",
                          fontSize: "0.65rem",
                          letterSpacing: 0.8,
                        }}
                      >
                        FROM
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        LKR {pkg.priceLkr}
                      </Typography>
                    </Box>

                    <Button
                      variant="contained"
                      color="primary"
                      endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                      onClick={() => handleOpenModal(pkg)}
                      sx={{ px: 2.25 }}
                    >
                      {renewSubscriptionId ? "Renew" : "Buy Now"}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Select Package & Duration Modal */}
      <Dialog
        open={Boolean(activePkg)}
        onClose={() => setActivePkg(null)}
        maxWidth="xs"
        fullWidth
      >
        {activePkg && (
          <>
            <DialogTitle
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontWeight: 800,
                pb: 1,
              }}
            >
              Select Package
              <IconButton
                size="small"
                onClick={() => setActivePkg(null)}
                aria-label="Close package modal"
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </DialogTitle>

            <DialogContent>
              <Stack spacing={2.5} sx={{ pt: 1 }}>
                {/* Package Summary */}
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {activePkg.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {activePkg.carrier || "Binko"} •{" "}
                    {activePkg.serverLabel || "SG SERVER"} • 1 Month Base
                  </Typography>

                  <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: "center" }}>
                    <WarningAmberRoundedIcon
                      sx={{ fontSize: 16, color: "warning.main" }}
                    />
                    <Typography variant="caption" color="warning.main" sx={{ fontWeight: 700 }}>
                      No Torrent
                    </Typography>
                  </Stack>

                  <Stack spacing={0.5} sx={{ mt: 1.5 }}>
                    {(activePkg.highlights || []).map((h) => (
                      <Typography
                        key={h}
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block" }}
                      >
                        • {h}
                      </Typography>
                    ))}
                  </Stack>
                </Box>

                <Divider />

                {/* Data Package Selector */}
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 700, letterSpacing: 0.8, display: "block", mb: 1 }}
                  >
                    DATA PACKAGE
                  </Typography>
                  <FormControl fullWidth size="small">
                    <Select
                      value={selectedGb}
                      onChange={(e) => setSelectedGb(Number(e.target.value))}
                    >
                      {DATA_TIERS.map((tier) => (
                        <MenuItem key={tier.gbLimit} value={tier.gbLimit}>
                          <Stack
                            direction="row"
                            sx={{
                              width: "100%",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {tier.label}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              LKR {tier.priceLkr}
                            </Typography>
                          </Stack>
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>

                {/* Duration Selector */}
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 700, letterSpacing: 0.8, display: "block", mb: 1 }}
                  >
                    HOW LONG
                  </Typography>
                  <Grid container spacing={1}>
                    {DURATION_OPTIONS.map((opt) => {
                      const calc = calculatePlanPrice(
                        currentTier.priceLkr,
                        opt.months
                      );
                      const isSelected = selectedMonths === opt.months;
                      return (
                        <Grid key={opt.months} size={{ xs: 4 }}>
                          <Box
                            onClick={() => setSelectedMonths(opt.months)}
                            sx={{
                              p: 1.25,
                              borderRadius: 2,
                              border: "1.5px solid",
                              borderColor: isSelected
                                ? "primary.main"
                                : "divider",
                              bgcolor: isSelected
                                ? "rgba(56, 189, 248, 0.08)"
                                : "background.default",
                              cursor: "pointer",
                              height: "100%",
                            }}
                          >
                            <Typography
                              variant="caption"
                              sx={{ fontWeight: 700, display: "block" }}
                            >
                              {opt.label}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "block" }}
                            >
                              LKR {calc.total}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{
                                fontSize: "0.68rem",
                                color:
                                  opt.discountPercent > 0
                                    ? "success.main"
                                    : "text.secondary",
                                fontWeight: opt.discountPercent > 0 ? 700 : 400,
                              }}
                            >
                              {opt.discountPercent > 0
                                ? `-${opt.discountPercent}% • save ${calc.discount}`
                                : `${opt.days} days`}
                            </Typography>
                          </Box>
                        </Grid>
                      );
                    })}
                  </Grid>
                </Box>

                <Divider />

                {/* Total Breakdown */}
                <Stack spacing={0.75}>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: "space-between", alignItems: "center" }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Subtotal
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {pricing.total} LKR
                    </Typography>
                  </Stack>
                  <Stack
                    direction="row"
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "baseline",
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      TOTAL
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 800 }}>
                      {pricing.total}{" "}
                      <Typography
                        component="span"
                        variant="caption"
                        color="text.secondary"
                      >
                        LKR
                      </Typography>
                    </Typography>
                  </Stack>
                </Stack>

                <Button
                  variant="contained"
                  color="primary"
                  size="large"
                  fullWidth
                  onClick={handleProceed}
                >
                  Proceed to Payment
                </Button>
              </Stack>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Box>
  );
}
