"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import GppBadRoundedIcon from "@mui/icons-material/GppBadRounded";
import { useAuth } from "@/context/AuthContext";

interface AdminRouteProps {
  children: ReactNode;
}

export default function AdminRoute({ children }: AdminRouteProps) {
  const { user, profile, loading, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const redirect = encodeURIComponent(pathname || "/admin");
      router.replace(`/login?redirect=${redirect}`);
    }
  }, [loading, user, router, pathname]);

  if (loading || !user || !profile) {
    return (
      <Box
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "55vh",
          gap: 2,
        }}
      >
        <CircularProgress color="primary" size={36} />
        <Typography variant="body2" color="text.secondary">
          Checking administrator permissions...
        </Typography>
      </Box>
    );
  }

  if (!isAdmin) {
    return (
      <Container
        maxWidth="sm"
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          py: 8,
        }}
      >
        <Card sx={{ width: "100%", p: 2 }}>
          <CardContent>
            <Stack spacing={2} sx={{ alignItems: "center", textAlign: "center" }}>
              <GppBadRoundedIcon color="error" sx={{ fontSize: 48 }} />
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Admin Access Required
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Your account does not have administrator privileges to view this
                page.
              </Typography>
              <Button
                component={Link}
                href="/dashboard"
                variant="contained"
                color="primary"
              >
                Return to Dashboard
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return <>{children}</>;
}
