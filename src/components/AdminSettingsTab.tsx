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
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import SaveRoundedIcon from "@mui/icons-material/SaveRounded";
import {
  collection,
  deleteDoc,
  doc,
  setDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import type { BankDetails, VpnPackage } from "@/types";

interface AdminSettingsTabProps {
  packages: VpnPackage[];
  initialBankDetails: BankDetails | null;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

interface PackageFormState {
  id?: string;
  name: string;
  description: string;
  priceLkr: string;
  gbLimit: string;
  durationDays: string;
  deviceLimit: string;
  inboundIds: string;
  sortOrder: string;
  active: boolean;
  popular: boolean;
}

const EMPTY_PKG_FORM: PackageFormState = {
  name: "",
  description: "",
  priceLkr: "1450",
  gbLimit: "150",
  durationDays: "30",
  deviceLimit: "4",
  inboundIds: "1,2",
  sortOrder: "1",
  active: true,
  popular: false,
};

export default function AdminSettingsTab({
  packages,
  initialBankDetails,
  onRefresh,
  onToast,
}: AdminSettingsTabProps) {
  const [pkgDialogOpen, setPkgDialogOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState<PackageFormState>(EMPTY_PKG_FORM);
  const [pkgSaving, setPkgSaving] = useState(false);
  const [pkgError, setPkgError] = useState<string | null>(null);

  const [bankForm, setBankForm] = useState<BankDetails>(
    initialBankDetails ?? {
      bankName: "",
      accountName: "",
      accountNumber: "",
      branch: "",
      instructions: "",
    }
  );
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);

  const openNewPackage = () => {
    setPkgError(null);
    setPkgForm({
      ...EMPTY_PKG_FORM,
      sortOrder: String(packages.length + 1),
    });
    setPkgDialogOpen(true);
  };

  const openEditPackage = (pkg: VpnPackage) => {
    setPkgError(null);
    setPkgForm({
      id: pkg.id,
      name: pkg.name,
      description: pkg.description,
      priceLkr: String(pkg.priceLkr),
      gbLimit: String(pkg.gbLimit),
      durationDays: String(pkg.durationDays),
      deviceLimit: String(pkg.deviceLimit),
      inboundIds: (pkg.inboundIds || [1]).join(","),
      sortOrder: String(pkg.sortOrder ?? 1),
      active: pkg.active,
      popular: pkg.popular,
    });
    setPkgDialogOpen(true);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setPkgError(null);

    const priceLkr = Number(pkgForm.priceLkr);
    const gbLimit = Number(pkgForm.gbLimit);
    const durationDays = Number(pkgForm.durationDays);
    const deviceLimit = Number(pkgForm.deviceLimit);
    const sortOrder = Number(pkgForm.sortOrder);
    const inboundIds = pkgForm.inboundIds
      .split(",")
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);

    if (!pkgForm.name.trim()) {
      setPkgError("Package name is required.");
      return;
    }
    if (!Number.isFinite(priceLkr) || priceLkr <= 0) {
      setPkgError("Price (LKR) must be a positive number.");
      return;
    }
    if (!Number.isFinite(gbLimit) || gbLimit < 0) {
      setPkgError("GB Limit must be 0 (unlimited) or a positive number.");
      return;
    }
    if (!Number.isFinite(durationDays) || durationDays <= 0) {
      setPkgError("Duration days must be a positive number.");
      return;
    }
    if (!Number.isFinite(deviceLimit) || deviceLimit <= 0) {
      setPkgError("Device limit must be at least 1.");
      return;
    }

    setPkgSaving(true);
    try {
      const db = getFirebaseDb();
      const targetRef = pkgForm.id
        ? doc(db, "packages", pkgForm.id)
        : doc(collection(db, "packages"));

      const payload: VpnPackage = {
        id: targetRef.id,
        name: pkgForm.name.trim(),
        description: pkgForm.description.trim(),
        priceLkr,
        gbLimit,
        durationDays,
        deviceLimit,
        inboundIds: inboundIds.length > 0 ? inboundIds : [1],
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 1,
        active: pkgForm.active,
        popular: pkgForm.popular,
      };

      await setDoc(targetRef, payload, { merge: true });
      setPkgDialogOpen(false);
      onToast(pkgForm.id ? "Package updated." : "Package created.");
      await onRefresh();
    } catch {
      setPkgError("Failed to save package.");
    } finally {
      setPkgSaving(false);
    }
  };

  const handleDeletePackage = async (pkg: VpnPackage) => {
    try {
      const db = getFirebaseDb();
      await deleteDoc(doc(db, "packages", pkg.id));
      onToast(`Deleted ${pkg.name}.`);
      await onRefresh();
    } catch {
      onToast("Failed to delete package.");
    }
  };

  const handleSaveBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankError(null);

    if (
      !bankForm.bankName.trim() ||
      !bankForm.accountName.trim() ||
      !bankForm.accountNumber.trim()
    ) {
      setBankError("Bank Name, Account Name, and Account Number are required.");
      return;
    }

    setBankSaving(true);
    try {
      const db = getFirebaseDb();
      await setDoc(doc(db, "settings", "bankDetails"), {
        bankName: bankForm.bankName.trim(),
        accountName: bankForm.accountName.trim(),
        accountNumber: bankForm.accountNumber.trim(),
        branch: bankForm.branch.trim(),
        instructions: bankForm.instructions.trim(),
      });
      onToast("Bank transfer details saved.");
      await onRefresh();
    } catch {
      setBankError("Failed to save bank details.");
    } finally {
      setBankSaving(false);
    }
  };

  return (
    <Stack spacing={5}>
      {/* Packages Manager */}
      <Box>
        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            alignItems: "center",
            mb: 2.5,
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 800 }}>
            VPN Packages
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddRoundedIcon />}
            onClick={openNewPackage}
          >
            Add Package
          </Button>
        </Stack>

        <Grid container spacing={2}>
          {packages.map((pkg) => (
            <Grid key={pkg.id} size={{ xs: 12, md: 4 }}>
              <Card sx={{ height: "100%" }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack
                    direction="row"
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      mb: 1,
                    }}
                  >
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {pkg.name}
                      </Typography>
                      <Typography
                        variant="subtitle2"
                        color="primary.main"
                        sx={{ fontWeight: 800 }}
                      >
                        LKR {pkg.priceLkr.toLocaleString("en-US")}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={0.5}>
                      <IconButton
                        size="small"
                        aria-label={`Edit ${pkg.name}`}
                        onClick={() => openEditPackage(pkg)}
                      >
                        <EditRoundedIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Delete ${pkg.name}`}
                        onClick={() => void handleDeletePackage(pkg)}
                      >
                        <DeleteOutlineRoundedIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: "block", mb: 1.5 }}
                  >
                    {pkg.gbLimit === 0 ? "Unlimited" : `${pkg.gbLimit} GB`} •{" "}
                    {pkg.durationDays} days • {pkg.deviceLimit} devices •
                    Inbounds: [{(pkg.inboundIds || [1]).join(", ")}]
                  </Typography>

                  <Stack direction="row" spacing={1}>
                    <Chip
                      label={pkg.active ? "Active" : "Hidden"}
                      size="small"
                      color={pkg.active ? "success" : "default"}
                    />
                    {pkg.popular && (
                      <Chip label="Popular" size="small" color="primary" />
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* Bank Transfer Details */}
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 800, mb: 2 }}>
          Bank Transfer Details
        </Typography>

        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
            {bankError && (
              <Alert severity="error" sx={{ mb: 2.5 }}>
                {bankError}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSaveBankDetails} noValidate>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Bank Name"
                    fullWidth
                    required
                    value={bankForm.bankName}
                    onChange={(e) =>
                      setBankForm((prev) => ({
                        ...prev,
                        bankName: e.target.value,
                      }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Branch"
                    fullWidth
                    value={bankForm.branch}
                    onChange={(e) =>
                      setBankForm((prev) => ({
                        ...prev,
                        branch: e.target.value,
                      }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Account Name"
                    fullWidth
                    required
                    value={bankForm.accountName}
                    onChange={(e) =>
                      setBankForm((prev) => ({
                        ...prev,
                        accountName: e.target.value,
                      }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Account Number"
                    fullWidth
                    required
                    value={bankForm.accountNumber}
                    onChange={(e) =>
                      setBankForm((prev) => ({
                        ...prev,
                        accountNumber: e.target.value,
                      }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Customer Transfer Instructions"
                    fullWidth
                    multiline
                    rows={3}
                    value={bankForm.instructions}
                    onChange={(e) =>
                      setBankForm((prev) => ({
                        ...prev,
                        instructions: e.target.value,
                      }))
                    }
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    startIcon={<SaveRoundedIcon />}
                    disabled={bankSaving}
                  >
                    {bankSaving ? "Saving..." : "Save Bank Details"}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </CardContent>
        </Card>
      </Box>

      {/* Add/Edit Package Dialog */}
      <Dialog
        open={pkgDialogOpen}
        onClose={() => setPkgDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <Box component="form" onSubmit={handleSavePackage} noValidate>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {pkgForm.id ? "Edit VPN Package" : "Create VPN Package"}
          </DialogTitle>
          <DialogContent>
            {pkgError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {pkgError}
              </Alert>
            )}

            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  label="Package Name"
                  fullWidth
                  required
                  value={pkgForm.name}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, name: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Sort Order"
                  type="number"
                  fullWidth
                  value={pkgForm.sortOrder}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, sortOrder: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  label="Description"
                  fullWidth
                  value={pkgForm.description}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, description: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField
                  label="Price (LKR)"
                  type="number"
                  fullWidth
                  required
                  value={pkgForm.priceLkr}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, priceLkr: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField
                  label="GB Limit (0 = Unlim.)"
                  type="number"
                  fullWidth
                  required
                  value={pkgForm.gbLimit}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, gbLimit: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 4 }}>
                <TextField
                  label="Duration (Days)"
                  type="number"
                  fullWidth
                  required
                  value={pkgForm.durationDays}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, durationDays: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 6 }}>
                <TextField
                  label="Device Limit"
                  type="number"
                  fullWidth
                  required
                  value={pkgForm.deviceLimit}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, deviceLimit: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="3X-UI Inbound IDs (comma-sep)"
                  fullWidth
                  value={pkgForm.inboundIds}
                  onChange={(e) =>
                    setPkgForm((p) => ({ ...p, inboundIds: e.target.value }))
                  }
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Stack direction="row" spacing={3}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={pkgForm.active}
                        onChange={(e) =>
                          setPkgForm((p) => ({ ...p, active: e.target.checked }))
                        }
                      />
                    }
                    label="Active (Visible)"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={pkgForm.popular}
                        onChange={(e) =>
                          setPkgForm((p) => ({
                            ...p,
                            popular: e.target.checked,
                          }))
                        }
                      />
                    }
                    label="Highlight as Popular"
                  />
                </Stack>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              type="button"
              color="inherit"
              onClick={() => setPkgDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={pkgSaving}
            >
              {pkgSaving ? "Saving..." : "Save Package"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
