"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";
import PowerSettingsNewRoundedIcon from "@mui/icons-material/PowerSettingsNewRounded";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import type { FirestoreTimestamp, Subscription } from "@/types";

interface AdminSubscriptionsTabProps {
  subscriptions: Subscription[];
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

function formatExpiry(value: FirestoreTimestamp | undefined): string {
  let ms = 0;
  if (typeof value === "number") ms = value;
  else if (typeof value === "string") ms = Date.parse(value) || 0;
  else if (value instanceof Date) ms = value.getTime();
  else if (value && typeof value === "object" && "toDate" in value) {
    ms = value.toDate().getTime();
  }
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function AdminSubscriptionsTab({
  subscriptions,
  getIdToken,
  onRefresh,
  onToast,
}: AdminSubscriptionsTabProps) {
  const [search, setSearch] = useState("");
  const [busySubId, setBusySubId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = subscriptions.filter((sub) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      sub.xuiClientEmail.toLowerCase().includes(q) ||
      sub.packageName.toLowerCase().includes(q) ||
      sub.userId.toLowerCase().includes(q)
    );
  });

  const runAction = async (
    subId: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setBusySubId(subId);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/subscriptions/${subId}/action`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Action failed.");
      }
      onToast(successMsg);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusySubId(null);
    }
  };

  return (
    <Box>
      <TextField
        label="Search by client ID, package, or user UID"
        size="small"
        fullWidth
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3 }}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {filtered.length === 0 ? (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="body1" color="text.secondary">
            No subscriptions found.
          </Typography>
        </Card>
      ) : (
        <Stack spacing={2}>
          {filtered.map((sub) => {
            const isBusy = busySubId === sub.id;
            const isActive = sub.status === "active";

            return (
              <Card key={sub.id}>
                <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                  <Stack
                    direction={{ xs: "column", md: "row" }}
                    spacing={2}
                    sx={{
                      justifyContent: "space-between",
                      alignItems: { xs: "flex-start", md: "center" },
                    }}
                  >
                    <Box>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.5 }}
                      >
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {sub.packageName}
                        </Typography>
                        <Chip
                          label={sub.status.toUpperCase()}
                          size="small"
                          color={
                            sub.status === "active"
                              ? "success"
                              : sub.status === "expired"
                              ? "error"
                              : "default"
                          }
                        />
                      </Stack>

                      <Typography variant="body2" color="text.secondary">
                        Client: <strong>{sub.xuiClientEmail}</strong> •{" "}
                        {sub.gbLimit === 0 ? "Unlimited" : `${sub.gbLimit} GB`}{" "}
                        • Expires {formatExpiry(sub.expiresAt)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        User UID: {sub.userId}
                      </Typography>
                    </Box>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexWrap: "wrap", gap: 1 }}
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        color={isActive ? "warning" : "success"}
                        startIcon={
                          <PowerSettingsNewRoundedIcon fontSize="small" />
                        }
                        disabled={isBusy}
                        onClick={() =>
                          void runAction(
                            sub.id,
                            { action: "toggleEnable", enable: !isActive },
                            isActive
                              ? "Subscription disabled."
                              : "Subscription enabled."
                          )
                        }
                      >
                        {isActive ? "Disable" : "Enable"}
                      </Button>

                      <Button
                        size="small"
                        variant="outlined"
                        color="primary"
                        startIcon={<ScheduleRoundedIcon fontSize="small" />}
                        disabled={isBusy}
                        onClick={() =>
                          void runAction(
                            sub.id,
                            { action: "extendDays", days: 30 },
                            "Extended expiry by 30 days."
                          )
                        }
                      >
                        +30 Days
                      </Button>

                      {sub.gbLimit > 0 && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={
                            <AddCircleOutlineRoundedIcon fontSize="small" />
                          }
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(
                              sub.id,
                              { action: "addGB", gb: 50 },
                              "Added 50 GB quota."
                            )
                          }
                        >
                          +50 GB
                        </Button>
                      )}

                      <Button
                        size="small"
                        variant="outlined"
                        color="inherit"
                        startIcon={<RestartAltRoundedIcon fontSize="small" />}
                        disabled={isBusy}
                        onClick={() =>
                          void runAction(
                            sub.id,
                            { action: "resetTraffic" },
                            "Traffic counter reset on 3X-UI."
                          )
                        }
                      >
                        Reset Traffic
                      </Button>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
