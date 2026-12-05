"use client";

import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: "class",
  },
  defaultColorScheme: "dark",
  colorSchemes: {
    dark: {
      palette: {
        primary: {
          main: "#38BDF8",
          light: "#7DD3FC",
          dark: "#0284C7",
          contrastText: "#090D16",
        },
        secondary: {
          main: "#6366F1",
          light: "#818CF8",
          dark: "#4F46E5",
          contrastText: "#F8FAFC",
        },
        background: {
          default: "#090D16",
          paper: "#111827",
        },
        text: {
          primary: "#F8FAFC",
          secondary: "#94A3B8",
        },
        divider: "rgba(148, 163, 184, 0.14)",
        success: {
          main: "#10B981",
        },
        warning: {
          main: "#F59E0B",
        },
        error: {
          main: "#EF4444",
        },
      },
    },
    light: {
      palette: {
        primary: {
          main: "#0284C7",
          light: "#38BDF8",
          dark: "#0369A1",
          contrastText: "#FFFFFF",
        },
        secondary: {
          main: "#4F46E5",
          light: "#6366F1",
          dark: "#4338CA",
          contrastText: "#FFFFFF",
        },
        background: {
          default: "#F8FAFC",
          paper: "#FFFFFF",
        },
        text: {
          primary: "#0F172A",
          secondary: "#475569",
        },
        divider: "rgba(15, 23, 42, 0.1)",
        success: {
          main: "#059669",
        },
        warning: {
          main: "#D97706",
        },
        error: {
          main: "#DC2626",
        },
      },
    },
  },
  typography: {
    fontFamily:
      'var(--font-plus-jakarta-sans), "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h1: {
      fontWeight: 800,
      letterSpacing: "-0.03em",
    },
    h2: {
      fontWeight: 700,
      letterSpacing: "-0.025em",
    },
    h3: {
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.015em",
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
    button: {
      fontWeight: 600,
      textTransform: "none",
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          paddingInline: 20,
          paddingBlock: 10,
          boxShadow: "none",
          "&:hover": {
            boxShadow: "none",
          },
        },
        contained: {
          "&.MuiButton-containedPrimary": {
            background: "linear-gradient(135deg, #0EA5E9 0%, #6366F1 100%)",
            color: "#FFFFFF",
            fontWeight: 700,
            "&:hover": {
              background: "linear-gradient(135deg, #38BDF8 0%, #818CF8 100%)",
            },
          },
        },
        outlined: {
          borderColor: "var(--mui-palette-divider)",
          "&:hover": {
            borderColor: "var(--mui-palette-primary-main)",
            backgroundColor: "rgba(56, 189, 248, 0.08)",
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          border: "1px solid var(--mui-palette-divider)",
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
          border: "1px solid var(--mui-palette-divider)",
          transition: "border-color 0.2s ease, transform 0.2s ease",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        input: {
          "&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus": {
            WebkitBoxShadow:
              "0 0 0 100px var(--mui-palette-background-paper) inset",
            WebkitTextFillColor: "var(--mui-palette-text-primary)",
            caretColor: "var(--mui-palette-text-primary)",
            borderRadius: "inherit",
            transition: "background-color 5000s ease-in-out 0s",
          },
        },
      },
    },
  },
});

export default theme;
