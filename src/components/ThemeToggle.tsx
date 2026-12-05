"use client";

import { useSyncExternalStore } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import { useColorScheme } from "@mui/material/styles";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";

const emptySubscribe = () => () => {};

export default function ThemeToggle() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { mode, systemMode, setMode } = useColorScheme();

  if (!isClient || !mode) {
    return (
      <Box
        sx={{
          width: 38,
          height: 38,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
        }}
      />
    );
  }

  const resolvedMode = mode === "system" ? systemMode : mode;
  const isDark = resolvedMode !== "light";

  const handleToggle = () => {
    setMode(isDark ? "light" : "dark");
  };

  return (
    <Tooltip title={isDark ? "Switch to light mode" : "Switch to dark mode"}>
      <IconButton
        onClick={handleToggle}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        sx={{
          color: "text.secondary",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
          width: 38,
          height: 38,
          "&:hover": {
            color: "primary.main",
            borderColor: "primary.main",
          },
        }}
      >
        {isDark ? (
          <LightModeRoundedIcon fontSize="small" />
        ) : (
          <DarkModeRoundedIcon fontSize="small" />
        )}
      </IconButton>
    </Tooltip>
  );
}
