"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Skeleton from "@mui/material/Skeleton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import AdminOrdersTab from "@/components/AdminOrdersTab";
import AdminRoute from "@/components/AdminRoute";
import AdminSettingsTab from "@/components/AdminSettingsTab";
import AdminSubscriptionsTab from "@/components/AdminSubscriptionsTab";
import { useAuth } from "@/context/AuthContext";
import { getFirebaseDb } from "@/lib/firebase/client";
import type {
  BankDetails,
  FirestoreTimestamp,
  Order,
  Subscription,
  VpnPackage,
} from "@/types";

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

function AdminInner() {
  const { isAdmin, getIdToken } = useAuth();
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [orders, setOrders] = useState<Order[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [packages, setPackages] = useState<VpnPackage[]>([]);
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;

    const loadAll = async () => {
      try {
        const db = getFirebaseDb();
        const [ordersSnap, subsSnap, pkgsSnap, bankSnap] = await Promise.all([
          getDocs(collection(db, "orders")),
          getDocs(collection(db, "subscriptions")),
          getDocs(collection(db, "packages")),
          getDoc(doc(db, "settings", "bankDetails")),
        ]);

        if (!active) return;

        const loadedOrders: Order[] = ordersSnap.docs.map((d) => ({
          ...(d.data() as Omit<Order, "id">),
          id: d.id,
        }));
        loadedOrders.sort(
          (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
        );

        const loadedSubs: Subscription[] = subsSnap.docs.map((d) => ({
          ...(d.data() as Omit<Subscription, "id">),
          id: d.id,
        }));
        loadedSubs.sort(
          (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
        );

        const loadedPkgs: VpnPackage[] = pkgsSnap.docs.map((d) => ({
          ...(d.data() as Omit<VpnPackage, "id">),
          id: d.id,
        }));
        loadedPkgs.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

        setOrders(loadedOrders);
        setSubscriptions(loadedSubs);
        setPackages(loadedPkgs);
        setBankDetails(
          bankSnap.exists() ? (bankSnap.data() as BankDetails) : null
        );
        setError(null);
      } catch {
        if (active) {
          setError("Failed to load admin data from Firestore.");
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadAll();
    return () => {
      active = false;
    };
  }, [isAdmin, refreshKey]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
  };

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const activeSubsCount = subscriptions.filter(
    (s) => s.status === "active"
  ).length;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 }, flex: 1 }}>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          mb: 4,
        }}
      >
        <Box>
          <Typography
            variant="overline"
            sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
          >
            ADMINISTRATION
          </Typography>
          <Typography variant="h3" sx={{ fontSize: { xs: "1.8rem", md: "2.3rem" } }}>
            Binko Admin Console
          </Typography>
        </Box>

        <Button
          variant="outlined"
          color="inherit"
          startIcon={<RefreshRoundedIcon fontSize="small" />}
          disabled={loading || refreshing}
          onClick={() => void handleRefresh()}
        >
          {refreshing ? "Refreshing..." : "Refresh Data"}
        </Button>
      </Stack>

      {/* Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent sx={{ py: 2.5 }}>
              <Typography variant="caption" color="text.secondary">
                Pending Orders
              </Typography>
              <Typography
                variant="h4"
                color={pendingCount > 0 ? "warning.main" : "text.primary"}
                sx={{ fontWeight: 800 }}
              >
                {loading ? "—" : pendingCount}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent sx={{ py: 2.5 }}>
              <Typography variant="caption" color="text.secondary">
                Active Subscriptions
              </Typography>
              <Typography
                variant="h4"
                color="primary.main"
                sx={{ fontWeight: 800 }}
              >
                {loading ? "—" : activeSubsCount}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card>
            <CardContent sx={{ py: 2.5 }}>
              <Typography variant="caption" color="text.secondary">
                VPN Packages
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                {loading ? "—" : packages.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Navigation Tabs */}
      <Box sx={{ borderBottom: "1px solid", borderColor: "divider", mb: 3 }}>
        <Tabs
          value={tab}
          onChange={(_, val: number) => setTab(val)}
          textColor="primary"
          indicatorColor="primary"
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab
            label={`Orders Queue${pendingCount > 0 ? ` (${pendingCount})` : ""}`}
            sx={{ textTransform: "none", fontWeight: 700 }}
          />
          <Tab
            label={`Subscriptions (${subscriptions.length})`}
            sx={{ textTransform: "none", fontWeight: 700 }}
          />
          <Tab
            label="Packages & Bank Details"
            sx={{ textTransform: "none", fontWeight: 700 }}
          />
        </Tabs>
      </Box>

      {loading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={100} />
          <Skeleton variant="rounded" height={100} />
        </Stack>
      ) : (
        <>
          {tab === 0 && (
            <AdminOrdersTab
              orders={orders}
              getIdToken={getIdToken}
              onRefresh={handleRefresh}
              onToast={(msg) => setToast(msg)}
            />
          )}
          {tab === 1 && (
            <AdminSubscriptionsTab
              subscriptions={subscriptions}
              getIdToken={getIdToken}
              onRefresh={handleRefresh}
              onToast={(msg) => setToast(msg)}
            />
          )}
          {tab === 2 && (
            <AdminSettingsTab
              packages={packages}
              initialBankDetails={bankDetails}
              onRefresh={handleRefresh}
              onToast={(msg) => setToast(msg)}
            />
          )}
        </>
      )}

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={() => setToast(null)}
        message={toast ?? ""}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Container>
  );
}

export default function AdminClient() {
  return (
    <AdminRoute>
      <AdminInner />
    </AdminRoute>
  );
}
