"use client";

import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import IosShareIcon from "@mui/icons-material/IosShare";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "binko_pwa_banner_dismissed";

export default function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;

    if (isStandalone) return;

    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);

    if (isIos && isSafari) {
      const frame = window.requestAnimationFrame(() => {
        setShowIosHint(true);
        setDismissed(false);
      });
      return () => window.cancelAnimationFrame(frame);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  if (dismissed || (!deferredPrompt && !showIosHint)) {
    return null;
  }

  return (
    <Box
      sx={{
        position: "fixed",
        bottom: { xs: 84, sm: 24 },
        left: { xs: 16, sm: 24 },
        right: { xs: 16, sm: "auto" },
        zIndex: (theme) => theme.zIndex.snackbar,
        maxWidth: { sm: 380 },
      }}
    >
      <Paper
        elevation={8}
        sx={{
          p: 2,
          bgcolor: "rgba(17, 24, 39, 0.94)",
          backdropFilter: "blur(14px)",
          border: "1px solid rgba(56, 189, 248, 0.28)",
          borderRadius: 3,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                "linear-gradient(135deg, rgba(56,189,248,0.2), rgba(99,102,241,0.2))",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              color: "primary.main",
            }}
          >
            {showIosHint ? (
              <IosShareIcon fontSize="small" />
            ) : (
              <DownloadRoundedIcon fontSize="small" />
            )}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" color="text.primary" sx={{ fontWeight: 700 }}>
              Install Binko App
            </Typography>
            {showIosHint ? (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.25 }}
              >
                Tap <strong>Share</strong> in Safari and choose{" "}
                <strong>Add to Home Screen</strong> for quick access.
              </Typography>
            ) : (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: "block", mt: 0.25 }}
              >
                Add Binko to your device for instant server status &amp; one-tap
                access.
              </Typography>
            )}

            {deferredPrompt && (
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Button
                  size="small"
                  variant="contained"
                  color="primary"
                  onClick={handleInstall}
                  sx={{ py: 0.5, px: 1.75, fontSize: "0.78rem" }}
                >
                  Install
                </Button>
                <Button
                  size="small"
                  variant="text"
                  color="inherit"
                  onClick={handleDismiss}
                  sx={{ py: 0.5, px: 1.25, fontSize: "0.78rem", color: "text.secondary" }}
                >
                  Not now
                </Button>
              </Stack>
            )}
          </Box>

          <IconButton
            size="small"
            aria-label="Dismiss install banner"
            onClick={handleDismiss}
            sx={{ color: "text.secondary", mt: -0.5, mr: -0.5 }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Paper>
    </Box>
  );
}
