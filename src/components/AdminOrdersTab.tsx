"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import ReceiptRoundedIcon from "@mui/icons-material/ReceiptRounded";
import type { FirestoreTimestamp, Order, OrderStatus } from "@/types";

interface AdminOrdersTabProps {
  orders: Order[];
  getIdToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

function formatDate(value: FirestoreTimestamp | undefined): string {
  let ms = 0;
  if (typeof value === "number") ms = value;
  else if (typeof value === "string") ms = Date.parse(value) || 0;
  else if (value instanceof Date) ms = value.getTime();
  else if (value && typeof value === "object" && "toDate" in value) {
    ms = value.toDate().getTime();
  }
  if (!ms) return "Just now";
  return new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusChip(status: OrderStatus): {
  label: string;
  color: "warning" | "success" | "error" | "info";
} {
  switch (status) {
    case "approved":
      return { label: "Approved", color: "success" };
    case "rejected":
      return { label: "Rejected", color: "error" };
    case "processing":
      return { label: "Processing", color: "info" };
    case "pending":
    default:
      return { label: "Pending", color: "warning" };
  }
}

export default function AdminOrdersTab({
  orders,
  getIdToken,
  onRefresh,
  onToast,
}: AdminOrdersTabProps) {
  const [filter, setFilter] = useState<"pending" | "all" | "approved" | "rejected">(
    "pending"
  );
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [slipOrder, setSlipOrder] = useState<Order | null>(null);
  const [rejectOrder, setRejectOrder] = useState<Order | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const filtered = orders.filter((o) =>
    filter === "all" ? true : o.status === filter
  );

  const handleApprove = async (orderId: string) => {
    setBusyOrderId(orderId);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders/${orderId}/approve`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to approve order.");
      }
      onToast("Order approved and VPN provisioned!");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve order.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectOrder) return;
    if (!rejectionReason.trim()) {
      setError("Please provide a rejection reason.");
      return;
    }

    setBusyOrderId(rejectOrder.id);
    setError(null);
    try {
      const token = await getIdToken();
      const res = await fetch(`/api/admin/orders/${rejectOrder.id}/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ rejectionReason: rejectionReason.trim() }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "Failed to reject order.");
      }
      setRejectOrder(null);
      setRejectionReason("");
      onToast("Order rejected.");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject order.");
    } finally {
      setBusyOrderId(null);
    }
  };

  const isPdfSlip = (order: Order) =>
    order.slipStoragePath?.toLowerCase().endsWith(".pdf") ||
    order.slipUrl?.toLowerCase().includes(".pdf");

  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: "wrap", gap: 1 }}>
        {(["pending", "all", "approved", "rejected"] as const).map((key) => (
          <Chip
            key={key}
            label={
              key === "pending"
                ? `Pending (${orders.filter((o) => o.status === "pending").length})`
                : key.charAt(0).toUpperCase() + key.slice(1)
            }
            color={filter === key ? "primary" : "default"}
            variant={filter === key ? "filled" : "outlined"}
            onClick={() => setFilter(key)}
            clickable
          />
        ))}
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {filtered.length === 0 ? (
        <Card sx={{ p: 4, textAlign: "center" }}>
          <Typography variant="body1" color="text.secondary">
            No {filter === "all" ? "" : filter} orders found.
          </Typography>
        </Card>
      ) : (
        <Stack spacing={2}>
          {filtered.map((order) => {
            const statusChip = getStatusChip(order.status);
            const isBusy = busyOrderId === order.id;

            return (
              <Card key={order.id}>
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
                          {order.packageSnapshot?.name || "VPN Package"}
                        </Typography>
                        <Chip
                          label={statusChip.label}
                          color={statusChip.color}
                          size="small"
                        />
                        <Chip
                          label={
                            order.orderType === "renewal" ? "Renewal" : "New Link"
                          }
                          size="small"
                          variant="outlined"
                        />
                      </Stack>

                      <Typography variant="body2" color="text.secondary">
                        <strong>{order.userEmail}</strong> • LKR{" "}
                        {order.amountLkr.toLocaleString("en-US")} •{" "}
                        {formatDate(order.createdAt)}
                      </Typography>

                      {order.bankReference && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: "block", mt: 0.5 }}
                        >
                          Bank Ref: <strong>{order.bankReference}</strong>
                        </Typography>
                      )}

                      {order.status === "rejected" && order.rejectionReason && (
                        <Typography
                          variant="caption"
                          color="error.main"
                          sx={{ display: "block", mt: 0.5 }}
                        >
                          Rejection Reason: {order.rejectionReason}
                        </Typography>
                      )}
                    </Box>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexWrap: "wrap", gap: 1 }}
                    >
                      <Button
                        size="small"
                        variant="outlined"
                        color="inherit"
                        startIcon={<ReceiptRoundedIcon fontSize="small" />}
                        onClick={() => setSlipOrder(order)}
                      >
                        View Slip
                      </Button>

                      {order.status === "pending" && (
                        <>
                          <Button
                            size="small"
                            variant="contained"
                            color="primary"
                            startIcon={
                              <CheckCircleRoundedIcon fontSize="small" />
                            }
                            disabled={isBusy}
                            onClick={() => void handleApprove(order.id)}
                          >
                            {isBusy ? "Working..." : "Approve"}
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<CancelRoundedIcon fontSize="small" />}
                            disabled={isBusy}
                            onClick={() => {
                              setRejectOrder(order);
                              setRejectionReason("");
                            }}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}

      {/* View Slip Modal */}
      <Dialog
        open={Boolean(slipOrder)}
        onClose={() => setSlipOrder(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          Payment Slip — {slipOrder?.userEmail}
        </DialogTitle>
        <Divider />
        <DialogContent>
          {slipOrder && (
            <Stack spacing={2} sx={{ alignItems: "center" }}>
              {isPdfSlip(slipOrder) ? (
                <Alert severity="info" sx={{ width: "100%" }}>
                  This receipt is a PDF document. Click below to open it in a
                  new tab.
                </Alert>
              ) : (
                <Box
                  component="img"
                  src={slipOrder.slipUrl}
                  alt="Bank transfer slip"
                  sx={{
                    width: "100%",
                    maxHeight: 460,
                    objectFit: "contain",
                    borderRadius: 2,
                    bgcolor: "background.default",
                  }}
                />
              )}
              <Button
                component="a"
                href={slipOrder.slipUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                endIcon={<OpenInNewRoundedIcon fontSize="small" />}
              >
                Open Original Slip
              </Button>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setSlipOrder(null)} color="inherit">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Reason Modal */}
      <Dialog
        open={Boolean(rejectOrder)}
        onClose={() => setRejectOrder(null)}
        maxWidth="xs"
        fullWidth
      >
        <Box component="form" onSubmit={handleRejectSubmit} noValidate>
          <DialogTitle sx={{ fontWeight: 700 }}>Reject Order</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enter a clear reason for rejecting{" "}
              <strong>{rejectOrder?.userEmail}</strong>&apos;s slip. This will
              be visible to the customer.
            </Typography>
            <TextField
              label="Rejection Reason"
              fullWidth
              required
              multiline
              rows={3}
              autoFocus
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Slip is blurry or amount does not match LKR 1,450."
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              type="button"
              color="inherit"
              onClick={() => setRejectOrder(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="error"
              disabled={Boolean(busyOrderId)}
            >
              Confirm Reject
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
