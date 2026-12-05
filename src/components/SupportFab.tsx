"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tooltip from "@mui/material/Tooltip";
import ChatRoundedIcon from "@mui/icons-material/ChatRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

const WHATSAPP_URL =
  process.env.NEXT_PUBLIC_WHATSAPP_URL !== undefined
    ? process.env.NEXT_PUBLIC_WHATSAPP_URL
    : "https://wa.me/94770000000";

const TELEGRAM_URL =
  process.env.NEXT_PUBLIC_TELEGRAM_URL !== undefined
    ? process.env.NEXT_PUBLIC_TELEGRAM_URL
    : "https://t.me/binkovpn";

export default function SupportFab() {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const hasWhatsApp = Boolean(WHATSAPP_URL);
  const hasTelegram = Boolean(TELEGRAM_URL);

  if (!hasWhatsApp && !hasTelegram) {
    return null;
  }

  const open = Boolean(anchorEl);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (hasWhatsApp && !hasTelegram) {
      window.open(WHATSAPP_URL, "_blank", "noopener,noreferrer");
      return;
    }
    if (!hasWhatsApp && hasTelegram) {
      window.open(TELEGRAM_URL, "_blank", "noopener,noreferrer");
      return;
    }
    setAnchorEl(anchorEl ? null : event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <Box
      sx={{
        position: "fixed",
        bottom: 24,
        right: 24,
        zIndex: (theme) => theme.zIndex.speedDial,
      }}
    >
      <Tooltip title="Need help? Chat with Binko Support" placement="left">
        <Fab
          color="primary"
          aria-label="Contact support"
          aria-expanded={open ? "true" : undefined}
          onClick={handleClick}
          sx={{
            background: "linear-gradient(135deg, #38BDF8 0%, #6366F1 100%)",
            color: "#090D16",
            boxShadow: "0 10px 28px rgba(56, 189, 248, 0.3)",
            "&:hover": {
              background: "linear-gradient(135deg, #7DD3FC 0%, #818CF8 100%)",
            },
          }}
        >
          {open ? <CloseRoundedIcon /> : <ChatRoundedIcon />}
        </Fab>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        transformOrigin={{ vertical: "bottom", horizontal: "right" }}
        slotProps={{
          paper: {
            sx: {
              mb: 1.5,
              minWidth: 210,
              bgcolor: "#111827",
              border: "1px solid rgba(56, 189, 248, 0.24)",
              borderRadius: 2.5,
            },
          },
        }}
      >
        {hasWhatsApp && (
          <MenuItem
            component="a"
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleClose}
          >
            <ListItemIcon>
              <WhatsAppIcon sx={{ color: "#25D366" }} fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="WhatsApp Support"
              secondary="Fast reply"
              slotProps={{ secondary: { variant: "caption" } }}
            />
          </MenuItem>
        )}

        {hasTelegram && (
          <MenuItem
            component="a"
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleClose}
          >
            <ListItemIcon>
              <SendRoundedIcon sx={{ color: "#38BDF8" }} fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Telegram Support"
              secondary="@binkovpn"
              slotProps={{ secondary: { variant: "caption" } }}
            />
          </MenuItem>
        )}
      </Menu>
    </Box>
  );
}
