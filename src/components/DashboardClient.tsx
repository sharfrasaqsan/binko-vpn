"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Drawer from "@mui/material/Drawer";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import DevicesRoundedIcon from "@mui/icons-material/DevicesRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import StorefrontRoundedIcon from "@mui/icons-material/StorefrontRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import VpnKeyRoundedIcon from "@mui/icons-material/VpnKeyRounded";
import { collection, getDocs, query, where } from "firebase/firestore";
import type { EnrichedSubscription } from "@/app/api/subscriptions/me/route";
import BinkoLogo from "@/components/BinkoLogo";
import OrdersSection from "@/components/OrdersSection";
import ProtectedRoute from "@/components/ProtectedRoute";
import SubscriptionCard from "@/components/SubscriptionCard";
import { useAuth } from "@/context/AuthContext";
import { getFirebaseDb } from "@/lib/firebase/client";
import type { FirestoreTimestamp, Order } from "@/types";

type DashboardSection = "overview" | "vpns" | "invoices";

function toOrderMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

function DashboardInner() {
  const { user, profile, isAdmin, getIdToken } = useAuth();
  const [section, setSection] = useState<DashboardSection>("overview");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [subscriptions, setSubscriptions] = useState<EnrichedSubscription[]>(
    []
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const load = async () => {
      try {
        const token = await getIdToken();
        const db = getFirebaseDb();

        const [subsRes, ordersSnap] = await Promise.all([
          fetch("/api/subscriptions/me", {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            cache: "no-store",
          }),
          getDocs(
            query(collection(db, "orders"), where("userId", "==", user.uid))
          ),
        ]);

        if (!active) return;

        if (!subsRes.ok) {
          throw new Error("Could not fetch subscription details.");
        }

        const subsJson = (await subsRes.json()) as {
          subscriptions?: EnrichedSubscription[];
        };
        setSubscriptions(subsJson.subscriptions ?? []);

        const userOrders: Order[] = ordersSnap.docs.map((docSnap) => ({
          ...(docSnap.data() as Omit<Order, "id">),
          id: docSnap.id,
        }));
        userOrders.sort(
          (a, b) => toOrderMillis(b.createdAt) - toOrderMillis(a.createdAt)
        );
        setOrders(userOrders);
        setError(null);
      } catch {
        if (active) {
          setError(
            "Unable to load your latest subscription data. Please try refreshing."
          );
        }
      } finally {
        if (active) {
          setLoadingData(false);
          setRefreshing(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [user, getIdToken, refreshKey]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToastMessage(`${label} copied to clipboard`);
    } catch {
      setToastMessage(`Failed to copy ${label}`);
    }
  };

  const pendingOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "processing"
  );

  const sidebarContent = (
    <Box
      sx={{
        p: 2.5,
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* Portal User Badge */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: "center",
          pb: 2.5,
          mb: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <BinkoLogo size={36} />
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 800 }}>
              BINKO
            </Typography>
            <VerifiedRoundedIcon sx={{ fontSize: 16, color: "primary.main" }} />
          </Stack>
          <Typography variant="caption" color="text.secondary" noWrap>
            {isAdmin ? "Administrator" : "Member Portal"}
          </Typography>
        </Box>
      </Stack>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 700, letterSpacing: 1, px: 1.5, mb: 0.75 }}
      >
        MAIN
      </Typography>

      <List dense disablePadding sx={{ mb: 3 }}>
        {[
          {
            id: "overview" as const,
            label: "Dashboard",
            icon: <DashboardRoundedIcon fontSize="small" />,
          },
          {
            id: "vpns" as const,
            label: `My VPNs (${subscriptions.length})`,
            icon: <ShieldRoundedIcon fontSize="small" />,
          },
          {
            id: "invoices" as const,
            label: `My Orders (${orders.length})`,
            icon: <ReceiptLongRoundedIcon fontSize="small" />,
          },
        ].map((item) => (
          <ListItem key={item.id} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              selected={section === item.id}
              onClick={() => {
                setSection(item.id);
                setMobileNavOpen(false);
              }}
              sx={{
                borderRadius: 2,
                "&.Mui-selected": {
                  bgcolor: "rgba(56, 189, 248, 0.14)",
                  color: "primary.main",
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                slotProps={{
                  primary: {
                    sx: {
                      fontWeight: section === item.id ? 700 : 500,
                      fontSize: "0.88rem",
                    },
                  },
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}

        <ListItem disablePadding sx={{ mb: 0.5 }}>
          <ListItemButton
            component={Link}
            href="/pricing"
            sx={{ borderRadius: 2 }}
          >
            <ListItemIcon sx={{ minWidth: 34 }}>
              <StorefrontRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Buy VPN / Store"
              slotProps={{ primary: { sx: { fontSize: "0.88rem" } } }}
            />
          </ListItemButton>
        </ListItem>
      </List>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontWeight: 700, letterSpacing: 1, px: 1.5, mb: 0.75 }}
      >
        SUPPORT &amp; HELP
      </Typography>

      <List dense disablePadding>
        <ListItem disablePadding sx={{ mb: 0.5 }}>
          <ListItemButton
            component={Link}
            href="/guide"
            sx={{ borderRadius: 2 }}
          >
            <ListItemIcon sx={{ minWidth: 34 }}>
              <DevicesRoundedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Tutorials & Apps"
              slotProps={{ primary: { sx: { fontSize: "0.88rem" } } }}
            />
          </ListItemButton>
        </ListItem>

        {isAdmin && (
          <ListItem disablePadding>
            <ListItemButton
              component={Link}
              href="/admin"
              sx={{ borderRadius: 2 }}
            >
              <ListItemIcon sx={{ minWidth: 34, color: "secondary.main" }}>
                <VpnKeyRoundedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary="Admin Console"
                slotProps={{
                  primary: {
                    sx: { fontSize: "0.88rem", fontWeight: 700 },
                  },
                }}
              />
            </ListItemButton>
          </ListItem>
        )}
      </List>
    </Box>
  );

  return (
    <Box
      sx={{
        flex: 1,
        display: "flex",
        backgroundImage:
          "linear-gradient(to right, rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.04) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
    >
      {/* Desktop Sidebar */}
      <Box
        component="aside"
        sx={{
          width: 260,
          flexShrink: 0,
          display: { xs: "none", md: "block" },
          borderRight: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
        }}
      >
        {sidebarContent}
      </Box>

      {/* Mobile Sidebar Drawer */}
      <Drawer
        anchor="left"
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        slotProps={{
          paper: {
            sx: { width: 260, bgcolor: "background.paper" },
          },
        }}
      >
        {sidebarContent}
      </Drawer>

      {/* Main Portal Content */}
      <Box sx={{ flex: 1, minWidth: 0, p: { xs: 2.5, sm: 4, lg: 5 } }}>
        <Box sx={{ maxWidth: 960, mx: "auto" }}>
          {/* Top Bar */}
          <Stack
            direction="row"
            spacing={2}
            sx={{
              justifyContent: "space-between",
              alignItems: "center",
              mb: 4,
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <IconButton
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open dashboard menu"
                sx={{
                  display: { xs: "inline-flex", md: "none" },
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                }}
              >
                <MenuRoundedIcon fontSize="small" />
              </IconButton>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                {section === "overview"
                  ? "Dashboard"
                  : section === "vpns"
                  ? "My VPNs"
                  : "My Orders"}
              </Typography>
            </Stack>

            <Button
              variant="outlined"
              color="inherit"
              size="small"
              startIcon={<RefreshRoundedIcon fontSize="small" />}
              disabled={loadingData || refreshing}
              onClick={handleManualRefresh}
            >
              {refreshing ? "Refreshing..." : "Refresh Usage"}
            </Button>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Active VPNs or Empty State */}
          {(section === "overview" || section === "vpns") && (
            <>
              {loadingData ? (
                <Card sx={{ p: 3.5, mb: 4 }}>
                  <Skeleton variant="text" width="45%" height={36} />
                  <Skeleton
                    variant="text"
                    width="30%"
                    height={20}
                    sx={{ mb: 2 }}
                  />
                  <Skeleton variant="rounded" height={72} sx={{ mb: 2.5 }} />
                  <Stack direction="row" spacing={1.5}>
                    <Skeleton variant="rounded" width={180} height={40} />
                    <Skeleton variant="rounded" width={140} height={40} />
                  </Stack>
                </Card>
              ) : subscriptions.length > 0 ? (
                <Stack spacing={3} sx={{ mb: 4 }}>
                  {subscriptions.map((sub) => (
                    <SubscriptionCard
                      key={sub.id}
                      subscription={sub}
                      onCopy={handleCopy}
                    />
                  ))}
                </Stack>
              ) : (
                <Card
                  sx={{
                    p: { xs: 3, sm: 5 },
                    mb: 4,
                    textAlign: "center",
                    borderStyle: "dashed",
                  }}
                >
                  <CardContent>
                    <Stack spacing={2} sx={{ alignItems: "center" }}>
                      <Box
                        sx={{
                          width: 58,
                          height: 58,
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: "rgba(56, 189, 248, 0.12)",
                          color: "primary.main",
                        }}
                      >
                        {pendingOrders.length > 0 ? (
                          <HourglassTopRoundedIcon fontSize="large" />
                        ) : (
                          <ShieldRoundedIcon fontSize="large" />
                        )}
                      </Box>

                      {pendingOrders.length > 0 ? (
                        <>
                          <Typography variant="h5" sx={{ fontWeight: 800 }}>
                            Payment Slip Under Verification
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ maxWidth: 460 }}
                          >
                            Your order for{" "}
                            <strong>
                              {pendingOrders[0].packageSnapshot?.name ||
                                "your VPN plan"}
                            </strong>{" "}
                            (Remark:{" "}
                            <strong>
                              {pendingOrders[0].bankReference || "—"}
                            </strong>
                            ) is being verified. Your VPN config will appear
                            here once approved.
                          </Typography>
                        </>
                      ) : (
                        <>
                          <Typography variant="h5" sx={{ fontWeight: 800 }}>
                            No Active VPN Plans
                          </Typography>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ maxWidth: 440 }}
                          >
                            You don&apos;t have any active subscriptions yet.
                          </Typography>
                        </>
                      )}

                      <Link href="/pricing">
                        <Button
                          variant="contained"
                          color="primary"
                          size="large"
                          startIcon={<StorefrontRoundedIcon fontSize="small" />}
                          endIcon={
                            <ArrowForwardRoundedIcon fontSize="small" />
                          }
                        >
                          Buy VPN on Binko Store
                        </Button>
                      </Link>
                    </Stack>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Account Overview & Quick Links (matching dashboard layout) */}
          {section === "overview" && (
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", mb: 2.5 }}
                    >
                      <PersonOutlineRoundedIcon
                        color="primary"
                        fontSize="small"
                      />
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Account Overview
                      </Typography>
                    </Stack>

                    <Grid container spacing={2.5}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ letterSpacing: 0.6 }}
                        >
                          FULL NAME
                        </Typography>
                        <Typography variant="body1" sx={{ fontWeight: 700 }}>
                          {profile?.displayName || "Binko Member"}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ letterSpacing: 0.6 }}
                        >
                          ACCOUNT STATUS
                        </Typography>
                        <Box sx={{ mt: 0.25 }}>
                          <Chip
                            label={isAdmin ? "Admin" : "Verified Member"}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        </Box>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ letterSpacing: 0.6 }}
                        >
                          EMAIL
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {user?.email || "—"}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ letterSpacing: 0.6 }}
                        >
                          WHATSAPP / PHONE
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {profile?.phone || "—"}
                        </Typography>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 12, lg: 4 }}>
                <Card sx={{ height: "100%" }}>
                  <CardContent sx={{ p: 3 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{
                        fontWeight: 700,
                        letterSpacing: 1,
                        display: "block",
                        mb: 2,
                      }}
                    >
                      QUICK LINKS
                    </Typography>

                    <Stack spacing={1.25}>
                      <Button
                        component={Link}
                        href="/guide"
                        color="inherit"
                        fullWidth
                        endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                        sx={{
                          justifyContent: "space-between",
                          px: 1.5,
                          py: 1,
                          bgcolor: "background.default",
                          border: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <DevicesRoundedIcon
                            fontSize="small"
                            color="primary"
                          />
                          <span>Download VPN Apps</span>
                        </Stack>
                      </Button>

                      <Button
                        component={Link}
                        href="/pricing"
                        color="inherit"
                        fullWidth
                        endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                        sx={{
                          justifyContent: "space-between",
                          px: 1.5,
                          py: 1,
                          bgcolor: "background.default",
                          border: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <StorefrontRoundedIcon
                            fontSize="small"
                            color="primary"
                          />
                          <span>Browse ISP Plans</span>
                        </Stack>
                      </Button>

                      <Button
                        color="inherit"
                        fullWidth
                        onClick={() => setSection("invoices")}
                        endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                        sx={{
                          justifyContent: "space-between",
                          px: 1.5,
                          py: 1,
                          bgcolor: "background.default",
                          border: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <ReceiptLongRoundedIcon
                            fontSize="small"
                            color="primary"
                          />
                          <span>My Orders ({orders.length})</span>
                        </Stack>
                      </Button>

                      <Button
                        component={Link}
                        href="/guide"
                        color="inherit"
                        fullWidth
                        endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                        sx={{
                          justifyContent: "space-between",
                          px: 1.5,
                          py: 1,
                          bgcolor: "background.default",
                          border: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <HelpOutlineRoundedIcon
                            fontSize="small"
                            color="primary"
                          />
                          <span>Setup Tutorials</span>
                        </Stack>
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* Orders & Payments History */}
          {(section === "overview" || section === "invoices") &&
            !loadingData && <OrdersSection orders={orders} />}
        </Box>
      </Box>

      <Snackbar
        open={Boolean(toastMessage)}
        autoHideDuration={2500}
        onClose={() => setToastMessage(null)}
        message={toastMessage ?? ""}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Box>
  );
}

export default function DashboardClient() {
  return (
    <ProtectedRoute>
      <DashboardInner />
    </ProtectedRoute>
  );
}
