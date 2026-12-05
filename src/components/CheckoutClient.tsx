"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useAuth } from "@/context/AuthContext";
import { getFirebaseDb, getFirebaseStorage } from "@/lib/firebase/client";
import type { BankDetails, VpnPackage } from "@/types";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

function getFileExtension(file: File): string {
  switch (file.type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "application/pdf":
      return "pdf";
    default: {
      const parts = file.name.split(".");
      return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "bin";
    }
  }
}

interface CheckoutClientProps {
  packageId: string;
}

export default function CheckoutClient({ packageId }: CheckoutClientProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const renewSubId = searchParams.get("renew")?.trim() || undefined;
  const isRenewal = Boolean(renewSubId);

  const [pkg, setPkg] = useState<VpnPackage | null>(null);
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [bankReference, setBankReference] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const [copyToastOpen, setCopyToastOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Redirect unauthenticated users to /login?next=/checkout/[packageId]
  useEffect(() => {
    if (!authLoading && !user) {
      const nextUrl = renewSubId
        ? `/checkout/${packageId}?renew=${encodeURIComponent(renewSubId)}`
        : `/checkout/${packageId}`;
      router.replace(`/login?next=${encodeURIComponent(nextUrl)}`);
    }
  }, [authLoading, user, router, packageId, renewSubId]);

  // Load package and bank details from Firestore
  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const loadCheckoutData = async () => {
      try {
        const db = getFirebaseDb();
        const [pkgSnap, bankSnap] = await Promise.all([
          getDoc(doc(db, "packages", packageId)),
          getDoc(doc(db, "settings", "bankDetails")),
        ]);

        if (!active) return;

        if (!pkgSnap.exists()) {
          setLoadError("Selected VPN package was not found.");
          setDataLoading(false);
          return;
        }

        const pkgData = {
          ...(pkgSnap.data() as Omit<VpnPackage, "id">),
          id: pkgSnap.id,
        };

        if (!pkgData.active) {
          setLoadError("This package is currently unavailable.");
          setDataLoading(false);
          return;
        }

        setPkg(pkgData);
        setBankDetails(
          bankSnap.exists() ? (bankSnap.data() as BankDetails) : null
        );
      } catch {
        if (active) {
          setLoadError("Unable to load checkout details. Please try again.");
        }
      } finally {
        if (active) {
          setDataLoading(false);
        }
      }
    };

    void loadCheckoutData();
    return () => {
      active = false;
    };
  }, [authLoading, user, packageId]);

  // Clean up object URL on unmount or file change
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectedFile = (candidate: File | null) => {
    setSubmitError(null);
    if (!candidate) return;

    if (!ALLOWED_MIME_TYPES.includes(candidate.type)) {
      setSubmitError(
        "Unsupported file type. Please upload a JPG, PNG, WEBP image or PDF."
      );
      return;
    }

    if (candidate.size >= MAX_FILE_SIZE_BYTES) {
      setSubmitError("File is too large. Maximum allowed size is 5 MB.");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFile(candidate);
    if (candidate.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(candidate));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleClearFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCopyAccount = async () => {
    if (!bankDetails?.accountNumber) return;
    try {
      await navigator.clipboard.writeText(bankDetails.accountNumber);
      setCopyToastOpen(true);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !pkg) return;

    if (!file) {
      setSubmitError("Please upload your bank transfer slip before submitting.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const db = getFirebaseDb();
      const storage = getFirebaseStorage();

      const orderRef = doc(collection(db, "orders"));
      const orderId = orderRef.id;
      const ext = getFileExtension(file);
      const slipStoragePath = `slips/${user.uid}/${orderId}.${ext}`;
      const storageRef = ref(storage, slipStoragePath);

      await uploadBytes(storageRef, file, { contentType: file.type });
      const slipUrl = await getDownloadURL(storageRef);

      await setDoc(orderRef, {
        id: orderId,
        userId: user.uid,
        userEmail: user.email || "",
        packageId: pkg.id,
        packageSnapshot: {
          name: pkg.name,
          priceLkr: pkg.priceLkr,
          gbLimit: pkg.gbLimit,
          durationDays: pkg.durationDays,
          deviceLimit: pkg.deviceLimit,
          inboundIds: pkg.inboundIds,
        },
        orderType: isRenewal ? "renewal" : "new",
        ...(isRenewal && renewSubId ? { targetSubscriptionId: renewSubId } : {}),
        amountLkr: pkg.priceLkr,
        ...(bankReference.trim() ? { bankReference: bankReference.trim() } : {}),
        slipUrl,
        slipStoragePath,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      setSubmittedOrderId(orderId);
    } catch {
      setSubmitError(
        "Failed to upload payment slip. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !user || dataLoading) {
    return (
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "60vh",
          gap: 2,
        }}
      >
        <CircularProgress color="primary" size={36} />
        <Typography variant="body2" color="text.secondary">
          Loading checkout...
        </Typography>
      </Box>
    );
  }

  if (loadError || !pkg) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Card sx={{ p: 3, textAlign: "center" }}>
          <CardContent>
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1.5 }}>
              Package Unavailable
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              {loadError || "Unable to find the requested package."}
            </Typography>
            <Link href="/pricing">
              <Button variant="contained" color="primary">
                Back to Pricing
              </Button>
            </Link>
          </CardContent>
        </Card>
      </Container>
    );
  }

  if (submittedOrderId) {
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 7, md: 10 } }}>
        <Card
          sx={{
            p: { xs: 2, sm: 4 },
            textAlign: "center",
            borderColor: "rgba(16, 185, 129, 0.35)",
          }}
        >
          <CardContent>
            <Stack spacing={2.5} sx={{ alignItems: "center" }}>
              <Box
                sx={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: "rgba(16, 185, 129, 0.14)",
                  color: "success.main",
                }}
              >
                <CheckCircleRoundedIcon sx={{ fontSize: 38 }} />
              </Box>

              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                Payment Slip Submitted — Pending Verification
              </Typography>

              <Typography variant="body1" color="text.secondary">
                Your order (<strong>#{submittedOrderId.slice(0, 8)}</strong>)
                for <strong>{pkg.name}</strong> has been received. Once our team
                verifies your transfer, your VPN link will appear automatically
                in your Dashboard.
              </Typography>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ pt: 1, width: "100%", justifyContent: "center" }}
              >
                <Link href="/dashboard">
                  <Button variant="contained" color="primary" size="large">
                    Go to Dashboard
                  </Button>
                </Link>
                <Link href="/guide">
                  <Button variant="outlined" color="inherit" size="large">
                    Read Setup Guide
                  </Button>
                </Link>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 6, md: 9 } }}>
      <Stack spacing={1} sx={{ mb: 4 }}>
        <Typography
          variant="overline"
          sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
        >
          BANK TRANSFER CHECKOUT
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: "1.85rem", md: "2.4rem" } }}>
          Complete Your Order
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {/* Step 1: Order Summary */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Card sx={{ height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack
                direction="row"
                spacing={1.25}
                sx={{ alignItems: "center", mb: 2 }}
              >
                <ReceiptLongRoundedIcon color="primary" />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  1. Order Summary
                </Typography>
              </Stack>

              <Stack spacing={1.75}>
                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Order Type
                  </Typography>
                  <Chip
                    label={isRenewal ? "Renewal" : "New VPN Link"}
                    size="small"
                    color={isRenewal ? "secondary" : "primary"}
                    variant="outlined"
                  />
                </Stack>

                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Package
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {pkg.name}
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Data Allowance
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {pkg.gbLimit === 0 ? "Unlimited" : `${pkg.gbLimit} GB`}
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Validity
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {pkg.durationDays} Days
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Device Limit
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {pkg.deviceLimit}{" "}
                    {pkg.deviceLimit === 1 ? "Device" : "Devices"}
                  </Typography>
                </Stack>

                <Divider sx={{ my: 1 }} />

                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "baseline" }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    Total Due
                  </Typography>
                  <Typography
                    variant="h5"
                    color="primary.main"
                    sx={{ fontWeight: 800 }}
                  >
                    LKR {pkg.priceLkr.toLocaleString("en-US")}
                  </Typography>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Steps 2 & 3: Bank Details + Slip Upload */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={3}>
            {/* Step 2: Bank Transfer Details */}
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  spacing={1.25}
                  sx={{ alignItems: "center", mb: 2 }}
                >
                  <AccountBalanceRoundedIcon color="primary" />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    2. Bank Transfer Details
                  </Typography>
                </Stack>

                {bankDetails ? (
                  <Stack spacing={1.5}>
                    <Grid container spacing={1.5}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          Bank Name
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {bankDetails.bankName}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          Branch
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {bankDetails.branch}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          Account Name
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {bankDetails.accountName}
                        </Typography>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <Typography variant="caption" color="text.secondary">
                          Account Number
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: "center" }}
                        >
                          <Typography
                            variant="body1"
                            color="primary.main"
                            sx={{ fontWeight: 800, letterSpacing: 0.5 }}
                          >
                            {bankDetails.accountNumber}
                          </Typography>
                          <Tooltip title="Copy account number">
                            <IconButton
                              size="small"
                              onClick={handleCopyAccount}
                              aria-label="Copy account number"
                              sx={{ color: "primary.main" }}
                            >
                              <ContentCopyRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </Grid>
                    </Grid>

                    {bankDetails.instructions && (
                      <Alert severity="info" sx={{ mt: 1 }}>
                        {bankDetails.instructions}
                      </Alert>
                    )}
                  </Stack>
                ) : (
                  <Alert severity="warning">
                    Bank details have not been configured yet. Please contact
                    support via WhatsApp or Telegram.
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Step 3: Upload Payment Slip */}
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Stack
                  direction="row"
                  spacing={1.25}
                  sx={{ alignItems: "center", mb: 2 }}
                >
                  <CloudUploadRoundedIcon color="primary" />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    3. Upload Payment Slip
                  </Typography>
                </Stack>

                {submitError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {submitError}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit} noValidate>
                  <Stack spacing={2.5}>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                      hidden
                      onChange={(e) =>
                        handleSelectedFile(e.target.files?.[0] ?? null)
                      }
                    />

                    {!file ? (
                      <Box
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          handleSelectedFile(
                            e.dataTransfer.files?.[0] ?? null
                          );
                        }}
                        sx={{
                          p: 4,
                          borderRadius: 2.5,
                          border: "2px dashed",
                          borderColor: isDragging
                            ? "primary.main"
                            : "rgba(148, 163, 184, 0.28)",
                          bgcolor: isDragging
                            ? "rgba(56, 189, 248, 0.08)"
                            : "rgba(9, 13, 22, 0.55)",
                          textAlign: "center",
                          cursor: "pointer",
                          transition: "border-color 0.2s, background-color 0.2s",
                          "&:hover": {
                            borderColor: "primary.main",
                            bgcolor: "rgba(56, 189, 248, 0.05)",
                          },
                        }}
                      >
                        <CloudUploadRoundedIcon
                          sx={{ fontSize: 40, color: "primary.main", mb: 1 }}
                        />
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          Drag &amp; drop receipt here, or click to browse
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Supports JPG, PNG, WEBP, or PDF up to 5 MB
                        </Typography>
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2.5,
                          border: "1px solid rgba(56, 189, 248, 0.3)",
                          bgcolor: "rgba(9, 13, 22, 0.65)",
                        }}
                      >
                        <Stack
                          direction="row"
                          sx={{
                            justifyContent: "space-between",
                            alignItems: "center",
                            mb: previewUrl ? 1.5 : 0,
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={1.25}
                            sx={{ alignItems: "center", minWidth: 0 }}
                          >
                            {!previewUrl && (
                              <PictureAsPdfRoundedIcon color="primary" />
                            )}
                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                noWrap
                                sx={{ fontWeight: 600 }}
                              >
                                {file.name}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {(file.size / 1024 / 1024).toFixed(2)} MB
                              </Typography>
                            </Box>
                          </Stack>

                          <IconButton
                            size="small"
                            onClick={handleClearFile}
                            aria-label="Remove selected slip"
                            disabled={submitting}
                          >
                            <DeleteOutlineRoundedIcon fontSize="small" />
                          </IconButton>
                        </Stack>

                        {previewUrl && (
                          <Box
                            component="img"
                            src={previewUrl}
                            alt="Payment slip preview"
                            sx={{
                              width: "100%",
                              maxHeight: 260,
                              objectFit: "contain",
                              borderRadius: 1.5,
                              bgcolor: "#090D16",
                            }}
                          />
                        )}
                      </Box>
                    )}

                    <TextField
                      label="Bank Reference / Remarks (Optional)"
                      placeholder="e.g., Transfer ref #123456 or your name"
                      fullWidth
                      value={bankReference}
                      onChange={(e) => setBankReference(e.target.value)}
                      disabled={submitting}
                    />

                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      size="large"
                      fullWidth
                      disabled={submitting || !file}
                    >
                      {submitting
                        ? "Uploading & Submitting..."
                        : "Submit Payment Slip"}
                    </Button>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>

      <Snackbar
        open={copyToastOpen}
        autoHideDuration={2500}
        onClose={() => setCopyToastOpen(false)}
        message="Account number copied to clipboard"
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Container>
  );
}
