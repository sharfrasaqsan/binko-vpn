"use client";

import Link from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ReplayRoundedIcon from "@mui/icons-material/ReplayRounded";
import type { FirestoreTimestamp, Order, OrderStatus } from "@/types";

interface OrdersSectionProps {
  orders: Order[];
}

function formatOrderDate(value: FirestoreTimestamp | undefined): string {
  let ms = 0;
  if (typeof value === "number") ms = value;
  else if (typeof value === "string") ms = Date.parse(value) || 0;
  else if (value instanceof Date) ms = value.getTime();
  else if (value && typeof value === "object" && "toDate" in value) {
    ms = value.toDate().getTime();
  }

  if (!ms) return "Just now";
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getOrderChipProps(status: OrderStatus): {
  label: string;
  color: "warning" | "success" | "error" | "default";
} {
  switch (status) {
    case "approved":
      return { label: "Approved", color: "success" };
    case "rejected":
      return { label: "Rejected", color: "error" };
    case "pending":
    case "processing":
    default:
      return { label: "Pending Verification", color: "warning" };
  }
}

export default function OrdersSection({ orders }: OrdersSectionProps) {
  if (orders.length === 0) {
    return null;
  }

  return (
    <Box sx={{ mt: 5 }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>
        My Orders &amp; Payments
      </Typography>

      <Card>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          {orders.map((order, idx) => {
            const chip = getOrderChipProps(order.status);

            return (
              <Box key={order.id}>
                {idx > 0 && <Divider />}
                <Box sx={{ p: { xs: 2.5, sm: 3 } }}>
                  <Stack
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1.5}
                    sx={{
                      justifyContent: "space-between",
                      alignItems: { xs: "flex-start", sm: "center" },
                    }}
                  >
                    <Box>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", flexWrap: "wrap" }}
                      >
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          {order.packageSnapshot?.name || "VPN Plan"}
                        </Typography>
                        <Chip
                          label={
                            order.orderType === "renewal" ? "Renewal" : "New"
                          }
                          size="small"
                          variant="outlined"
                          sx={{ height: 22, fontSize: "0.72rem" }}
                        />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        Submitted {formatOrderDate(order.createdAt)} • LKR{" "}
                        {order.amountLkr.toLocaleString("en-US")}
                        {order.bankReference
                          ? ` • Ref: ${order.bankReference}`
                          : ""}
                      </Typography>
                    </Box>

                    <Chip
                      label={chip.label}
                      color={chip.color}
                      size="small"
                    />
                  </Stack>

                  {order.status === "rejected" && (
                    <Alert
                      severity="error"
                      sx={{ mt: 2 }}
                      action={
                        <Link
                          href={
                            order.orderType === "renewal" &&
                            order.targetSubscriptionId
                              ? `/checkout/${order.packageId}?renew=${encodeURIComponent(
                                  order.targetSubscriptionId
                                )}`
                              : `/checkout/${order.packageId}`
                          }
                        >
                          <Button
                            size="small"
                            color="inherit"
                            startIcon={<ReplayRoundedIcon fontSize="small" />}
                            sx={{ fontWeight: 700 }}
                          >
                            Try Again
                          </Button>
                        </Link>
                      }
                    >
                      <strong>Reason:</strong>{" "}
                      {order.rejectionReason ||
                        "Unable to verify bank receipt. Please re-submit a clear slip."}
                    </Alert>
                  )}
                </Box>
              </Box>
            );
          })}
        </CardContent>
      </Card>
    </Box>
  );
}
