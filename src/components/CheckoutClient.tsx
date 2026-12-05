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
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AccountBalanceRoundedIcon from "@mui/icons-material/AccountBalanceRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useAuth } from "@/context/AuthContext";
import {
  DATA_TIERS,
  DEFAULT_CARRIER_PACKAGES,
  calculatePlanPrice,
} from "@/lib/catalog";
import { getFirebaseDb, getFirebaseStorage } from "@/lib/firebase/client";
import type { BankDetails, VpnPackage } from "@/types";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

function generateRemarkCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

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

  const gbParam = searchParams.get("gb");
  const monthsParam = Number(searchParams.get("months") || "1");
  const selectedMonths: 1 | 2 | 3 =
    monthsParam === 2 || monthsParam === 3 ? monthsParam : 1;

  const [remarkCode] = useState<string>(() => generateRemarkCode());
  const [pkg, setPkg] = useState<VpnPackage | null>(null);
  const [bankDetails, setBankDetails] = useState<BankDetails | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      const qs = searchParams.toString();
      const nextUrl = qs
        ? `/checkout/${packageId}?${qs}`
        : `/checkout/${packageId}`;
      router.replace(`/login?next=${encodeURIComponent(nextUrl)}`);
    }
  }, [authLoading, user, router, packageId, searchParams]);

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

        let resolvedPkg: VpnPackage | null = null;
        if (pkgSnap.exists()) {
          resolvedPkg = {
            ...(pkgSnap.data() as Omit<VpnPackage, "id">),
            id: pkgSnap.id,
          };
        } else {
          resolvedPkg =
            DEFAULT_CARRIER_PACKAGES.find((p) => p.id === packageId) ?? null;
        }

        if (!resolvedPkg) {
          setLoadError("Selected VPN package was not found.");
          setDataLoading(false);
          return;
        }

        if (!resolvedPkg.active) {
          setLoadError("This package is currently unavailable.");
          setDataLoading(false);
          return;
        }

        setPkg(resolvedPkg);
        setBankDetails(
          bankSnap.exists()
            ? (bankSnap.data() as BankDetails)
            : {
                bankName: "Sampath Bank",
                accountName: "Binko Digital Services",
                accountNumber: "102655299527",
                branch: "Colombo Main Branch",
                instructions:
                  "Put ONLY the 6-character transfer remark code in your bank transfer remark.",
              }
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

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Compute effective GB, days, and total LKR based on selected tier & months
  const parsedGb =
    gbParam !== null ? Number(gbParam) : pkg?.gbLimit ?? 100;
  const matchedTier = DATA_TIERS.find((t) => t.gbLimit === parsedGb);
  const monthlyPrice = matchedTier
    ? matchedTier.priceLkr
    : pkg?.priceLkr ?? 200;
  const pricing = calculatePlanPrice(monthlyPrice, selectedMonths);
  const effectiveGbLimit = parsedGb === 0 ? 0 : parsedGb * selectedMonths;
  const effectiveDays = selectedMonths * 30;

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

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopyToast(`${label} copied`);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !pkg) return;

    if (!file) {
      setSubmitError("Please upload your payment receipt before placing the order.");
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
          priceLkr: pricing.total,
          gbLimit: effectiveGbLimit,
          durationDays: effectiveDays,
          deviceLimit: pkg.deviceLimit,
          inboundIds: pkg.inboundIds,
        },
        orderType: isRenewal ? "renewal" : "new",
        ...(isRenewal && renewSubId ? { targetSubscriptionId: renewSubId } : {}),
        amountLkr: pricing.total,
        bankReference: remarkCode,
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
          Preparing payment details...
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
                Back to Store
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
                Order Placed — Pending Verification
              </Typography>

              <Typography variant="body1" color="text.secondary">
                Order <strong>#{submittedOrderId.slice(0, 8)}</strong> (Remark:{" "}
                <strong>{remarkCode}</strong>) for <strong>{pkg.name}</strong>{" "}
                has been submitted. Once verified, your VPN link will appear
                automatically in your Dashboard.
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
                    Setup Guide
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
    <Container maxWidth="md" sx={{ py: { xs: 5, md: 8 } }}>
      <Stack spacing={1} sx={{ mb: 3 }}>
        <Typography
          variant="overline"
          sx={{ color: "primary.main", fontWeight: 700, letterSpacing: 1.5 }}
        >
          COMPLETE PAYMENT
        </Typography>
        <Typography variant="h2" sx={{ fontSize: { xs: "1.8rem", md: "2.35rem" } }}>
          Bank Transfer Checkout
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {/* Order Summary */}
        <Grid size={{ xs: 12, md: 5 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack
                direction="row"
                sx={{
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Order Summary
                </Typography>
                <Chip
                  label={isRenewal ? "Renewal" : "New VPN"}
                  size="small"
                  color={isRenewal ? "secondary" : "primary"}
                  variant="outlined"
                />
              </Stack>

              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {pkg.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {parsedGb === 0 ? "UNLIMITED GB" : `${parsedGb} GB/mo`} •{" "}
                {selectedMonths} {selectedMonths === 1 ? "month" : "months"} (
                {effectiveDays} days)
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={1}>
                <Stack
                  direction="row"
                  sx={{ justifyContent: "space-between", alignItems: "center" }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Total Data
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {effectiveGbLimit === 0
                      ? "Unlimited"
                      : `${effectiveGbLimit} GB`}
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    pt: 1,
                  }}
                >
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    Total
                  </Typography>
                  <Typography
                    variant="h4"
                    color="primary.main"
                    sx={{ fontWeight: 800 }}
                  >
                    {pricing.total} LKR
                  </Typography>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Steps 1, 2 & Proof Upload */}
        <Grid size={{ xs: 12, md: 7 }}>
          <Stack spacing={2.5}>
            {/* Step 1: Transfer Remark Code */}
            <Card
              sx={{
                borderColor: "rgba(245, 158, 11, 0.45)",
                bgcolor: "rgba(245, 158, 11, 0.06)",
              }}
            >
              <CardContent sx={{ p: 2.75 }}>
                <Typography
                  variant="caption"
                  sx={{
                    color: "warning.main",
                    fontWeight: 800,
                    letterSpacing: 1,
                    display: "block",
                    mb: 1,
                  }}
                >
                  STEP 1 • PUT THIS IN THE TRANSFER REMARK
                </Typography>

                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1,
                  }}
                >
                  <Typography
                    variant="h4"
                    sx={{ fontWeight: 800, letterSpacing: 2 }}
                  >
                    {remarkCode}
                  </Typography>

                  <Button
                    variant="outlined"
                    color="warning"
                    size="small"
                    startIcon={<ContentCopyRoundedIcon fontSize="small" />}
                    onClick={() => void copyText(remarkCode, "Remark code")}
                  >
                    Copy
                  </Button>
                </Stack>

                <Typography variant="caption" color="text.secondary">
                  Only this code. Do not write &ldquo;vpn&rdquo; or anything
                  else so we can match your payment fast.
                </Typography>
              </CardContent>
            </Card>

            {/* Step 2: Send to This Account */}
            <Card>
              <CardContent sx={{ p: 2.75 }}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center", mb: 2 }}
                >
                  <AccountBalanceRoundedIcon color="primary" fontSize="small" />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 800, letterSpacing: 1 }}
                  >
                    STEP 2 • SEND TO THIS ACCOUNT
                  </Typography>
                </Stack>

                {bankDetails && (
                  <Stack spacing={1.5}>
                    {[
                      {
                        label: "Bank",
                        value: bankDetails.bankName,
                      },
                      {
                        label: "Account name",
                        value: bankDetails.accountName,
                      },
                      {
                        label: "Account number",
                        value: bankDetails.accountNumber,
                        highlight: true,
                      },
                      {
                        label: "Branch",
                        value: bankDetails.branch || "Main Branch",
                      },
                      {
                        label: "Amount to send",
                        value: `${pricing.total} LKR`,
                        copyValue: String(pricing.total),
                        highlight: true,
                      },
                    ].map((row) => (
                      <Stack
                        key={row.label}
                        direction="row"
                        sx={{
                          justifyContent: "space-between",
                          alignItems: "center",
                          py: 0.5,
                          borderBottom: "1px solid",
                          borderColor: "divider",
                        }}
                      >
                        <Typography variant="body2" color="text.secondary">
                          {row.label}
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ alignItems: "center" }}
                        >
                          <Typography
                            variant="body2"
                            color={
                              row.highlight ? "primary.main" : "text.primary"
                            }
                            sx={{ fontWeight: 700 }}
                          >
                            {row.value}
                          </Typography>
                          <Tooltip title={`Copy ${row.label.toLowerCase()}`}>
                            <IconButton
                              size="small"
                              aria-label={`Copy ${row.label}`}
                              onClick={() =>
                                void copyText(
                                  row.copyValue ?? row.value,
                                  row.label
                                )
                              }
                            >
                              <ContentCopyRoundedIcon sx={{ fontSize: 15 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>

            {/* Step 3: Payment Proof Upload */}
            <Card>
              <CardContent sx={{ p: 2.75 }}>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{
                    fontWeight: 800,
                    letterSpacing: 1,
                    display: "block",
                    mb: 2,
                  }}
                >
                  PAYMENT PROOF
                </Typography>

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
                          p: 3.5,
                          borderRadius: 2.5,
                          border: "2px dashed",
                          borderColor: isDragging ? "primary.main" : "divider",
                          bgcolor: isDragging
                            ? "rgba(56, 189, 248, 0.08)"
                            : "background.default",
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
                          sx={{ fontSize: 36, color: "primary.main", mb: 1 }}
                        />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          Add your payment screenshot
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          PNG, JPG, WEBP or PDF up to 5 MB • tap to browse
                        </Typography>
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2.5,
                          border: "1px solid rgba(56, 189, 248, 0.3)",
                          bgcolor: "background.default",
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
                              maxHeight: 240,
                              objectFit: "contain",
                              borderRadius: 1.5,
                              bgcolor: "background.paper",
                            }}
                          />
                        )}
                      </Box>
                    )}

                    <Stack direction="row" spacing={1.5}>
                      <Link href="/pricing">
                        <Button
                          variant="outlined"
                          color="inherit"
                          startIcon={<ArrowBackRoundedIcon fontSize="small" />}
                        >
                          Back
                        </Button>
                      </Link>
                      <Button
                        type="submit"
                        variant="contained"
                        color="primary"
                        size="large"
                        fullWidth
                        endIcon={<ArrowForwardRoundedIcon fontSize="small" />}
                        disabled={submitting || !file}
                      >
                        {submitting ? "Placing order..." : "Place order"}
                      </Button>
                    </Stack>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>

      <Snackbar
        open={Boolean(copyToast)}
        autoHideDuration={2500}
        onClose={() => setCopyToast(null)}
        message={copyToast ?? ""}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Container>
  );
}
