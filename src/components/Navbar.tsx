"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import BinkoLogo from "@/components/BinkoLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/context/AuthContext";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Pricing", href: "/pricing" },
  { label: "Setup Guide", href: "/guide" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, isAdmin, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const toggleDrawer = (open: boolean) => () => {
    setDrawerOpen(open);
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    router.push("/");
  };

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "background.default",
          borderBottom: "1px solid",
          borderColor: "divider",
          backgroundImage: "none",
          color: "text.primary",
        }}
      >
        <Container maxWidth="lg">
          <Toolbar
            disableGutters
            sx={{
              minHeight: { xs: 64, md: 72 },
              justifyContent: "space-between",
            }}
          >
            {/* Brand Logo */}
            <Box
              component={Link}
              href="/"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1.25,
                textDecoration: "none",
              }}
            >
              <BinkoLogo size={32} />
              <Typography
                variant="h6"
                component="span"
                sx={{
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "text.primary",
                  fontSize: "1.25rem",
                }}
              >
                Binko
              </Typography>
            </Box>

            {/* Desktop Navigation */}
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", display: { xs: "none", md: "flex" } }}
            >
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Button
                    key={item.href}
                    component={Link}
                    href={item.href}
                    color="inherit"
                    sx={{
                      px: 2,
                      py: 1,
                      color: isActive ? "primary.main" : "text.secondary",
                      bgcolor: isActive
                        ? "rgba(56, 189, 248, 0.08)"
                        : "transparent",
                      "&:hover": {
                        color: "text.primary",
                        bgcolor: "rgba(148, 163, 184, 0.08)",
                      },
                    }}
                  >
                    {item.label}
                  </Button>
                );
              })}

              <Box
                sx={{ pl: 1, display: "flex", alignItems: "center", gap: 1 }}
              >
                <ThemeToggle />

                {!loading && isAdmin && (
                  <Button
                    component={Link}
                    href="/admin"
                    variant="outlined"
                    color="secondary"
                    startIcon={<AdminPanelSettingsRoundedIcon fontSize="small" />}
                    sx={{ py: 0.85, px: 1.75 }}
                  >
                    Admin
                  </Button>
                )}

                {loading || user ? (
                  <>
                    <Button
                      component={Link}
                      href="/dashboard"
                      variant="contained"
                      color="primary"
                      startIcon={<DashboardRoundedIcon fontSize="small" />}
                      sx={{ py: 0.9, px: 2.25 }}
                    >
                      Dashboard
                    </Button>
                    {!loading && user && (
                      <Tooltip title="Sign out">
                        <IconButton
                          onClick={handleLogout}
                          aria-label="Sign out"
                          sx={{
                            color: "text.secondary",
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 2,
                            width: 38,
                            height: 38,
                          }}
                        >
                          <LogoutRoundedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </>
                ) : (
                  <Button
                    component={Link}
                    href="/login"
                    variant="contained"
                    color="primary"
                    startIcon={<LoginRoundedIcon fontSize="small" />}
                    sx={{ py: 0.9, px: 2.25 }}
                  >
                    Sign In
                  </Button>
                )}
              </Box>
            </Stack>

            {/* Mobile Controls */}
            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                display: { xs: "flex", md: "none" },
              }}
            >
              <ThemeToggle />
              <IconButton
                aria-label="Open navigation menu"
                onClick={toggleDrawer(true)}
                sx={{
                  color: "text.primary",
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 2,
                  width: 38,
                  height: 38,
                }}
              >
                <MenuRoundedIcon />
              </IconButton>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={toggleDrawer(false)}
        slotProps={{
          paper: {
            sx: {
              width: 280,
              bgcolor: "background.default",
              borderLeft: "1px solid",
              borderColor: "divider",
            },
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 2.5,
            py: 2,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <BinkoLogo size={30} />
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Binko
            </Typography>
          </Stack>
          <IconButton
            aria-label="Close navigation menu"
            onClick={toggleDrawer(false)}
            sx={{ color: "text.secondary" }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </Box>

        <Divider />

        <List sx={{ px: 1.5, py: 2 }}>
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <ListItem key={item.href} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  component={Link}
                  href={item.href}
                  onClick={toggleDrawer(false)}
                  selected={isActive}
                  sx={{
                    borderRadius: 2,
                    "&.Mui-selected": {
                      bgcolor: "rgba(56, 189, 248, 0.12)",
                      color: "primary.main",
                    },
                  }}
                >
                  <ListItemText
                    primary={item.label}
                    slotProps={{
                      primary: { sx: { fontWeight: isActive ? 700 : 500 } },
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>

        <Stack spacing={1.25} sx={{ px: 2.5, pt: 1 }}>
          {!loading && isAdmin && (
            <Button
              component={Link}
              href="/admin"
              variant="outlined"
              color="secondary"
              fullWidth
              startIcon={<AdminPanelSettingsRoundedIcon fontSize="small" />}
              onClick={toggleDrawer(false)}
            >
              Admin Console
            </Button>
          )}
          {loading || user ? (
            <>
              <Button
                component={Link}
                href="/dashboard"
                variant="contained"
                color="primary"
                fullWidth
                startIcon={<DashboardRoundedIcon fontSize="small" />}
                onClick={toggleDrawer(false)}
              >
                Dashboard
              </Button>
              {!loading && user && (
                <Button
                  variant="outlined"
                  color="inherit"
                  fullWidth
                  startIcon={<LogoutRoundedIcon fontSize="small" />}
                  onClick={handleLogout}
                >
                  Sign Out
                </Button>
              )}
            </>
          ) : (
            <Button
              component={Link}
              href="/login"
              variant="contained"
              color="primary"
              fullWidth
              startIcon={<LoginRoundedIcon fontSize="small" />}
              onClick={toggleDrawer(false)}
            >
              Sign In
            </Button>
          )}
        </Stack>
      </Drawer>
    </>
  );
}
