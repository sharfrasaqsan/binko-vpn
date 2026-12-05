"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import { QRCodeSVG } from "qrcode.react";

interface QrCodeModalProps {
  open: boolean;
  onClose: () => void;
  packageName: string;
  subscriptionUrl: string;
  vlessLink: string;
  onCopy: (text: string, label: string) => void;
}

export default function QrCodeModal({
  open,
  onClose,
  packageName,
  subscriptionUrl,
  vlessLink,
  onCopy,
}: QrCodeModalProps) {
  const [mode, setMode] = useState<"sub" | "vless">(
    subscriptionUrl ? "sub" : "vless"
  );

  const activeValue =
    mode === "sub"
      ? subscriptionUrl || vlessLink
      : vlessLink || subscriptionUrl;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, textAlign: "center" }}>
        {packageName} — Scan to Connect
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2.5} sx={{ alignItems: "center" }}>
          <ToggleButtonGroup
            value={mode}
            exclusive
            onChange={(_, val) => {
              if (val) setMode(val);
            }}
            size="small"
            fullWidth
            sx={{
              bgcolor: "background.default",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              p: 0.5,
              "& .MuiToggleButton-root": {
                border: "none",
                borderRadius: 1.5,
                textTransform: "none",
                fontWeight: 600,
                color: "text.secondary",
                "&.Mui-selected": {
                  bgcolor: "rgba(56, 189, 248, 0.16)",
                  color: "primary.main",
                },
              },
            }}
          >
            <ToggleButton value="sub" disabled={!subscriptionUrl}>
              Subscription Link QR
            </ToggleButton>
            <ToggleButton value="vless" disabled={!vlessLink}>
              Direct VLESS QR
            </ToggleButton>
          </ToggleButtonGroup>

          <Box
            sx={{
              p: 2.5,
              bgcolor: "#FFFFFF",
              borderRadius: 3,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
            }}
          >
            {activeValue ? (
              <QRCodeSVG
                value={activeValue}
                size={220}
                bgColor="#FFFFFF"
                fgColor="#090D16"
                level="M"
              />
            ) : (
              <Typography variant="body2" color="#090D16">
                No link available
              </Typography>
            )}
          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ textAlign: "center" }}
          >
            Open v2rayNG, Hiddify, Streisand, or FoXray and scan this QR code to
            import your configuration.
          </Typography>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: "space-between" }}>
        <Button
          size="small"
          variant="outlined"
          color="primary"
          startIcon={<ContentCopyRoundedIcon fontSize="small" />}
          disabled={!activeValue}
          onClick={() =>
            onCopy(
              activeValue,
              mode === "sub" ? "Subscription link" : "VLESS link"
            )
          }
        >
          Copy {mode === "sub" ? "Subscription" : "VLESS"}
        </Button>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
