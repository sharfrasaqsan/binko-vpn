"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import GoogleIcon from "@mui/icons-material/Google";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import { getFriendlyAuthError, useAuth } from "@/context/AuthContext";

export default function LoginForm() {
  const { user, loading, signInWithEmail, signInWithGoogle, resetPassword } =
    useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget =
    searchParams.get("next") || searchParams.get("redirect") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetStatus, setResetStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [resetSending, setResetSending] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(redirectTarget);
    }
  }, [loading, user, router, redirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      router.replace(redirectTarget);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace(redirectTarget);
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus(null);

    if (
      !resetEmail.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resetEmail.trim())
    ) {
      setResetStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setResetSending(true);
    try {
      await resetPassword(resetEmail);
      setResetStatus({
        type: "success",
        text: "Password reset email sent. Check your inbox (and spam folder).",
      });
    } catch (err) {
      setResetStatus({
        type: "error",
        text: getFriendlyAuthError(err),
      });
    } finally {
      setResetSending(false);
    }
  };

  return (
    <Container
      maxWidth="xs"
      sx={{
        py: { xs: 6, md: 10 },
        flex: 1,
        display: "flex",
        alignItems: "center",
      }}
    >
      <Card sx={{ width: "100%" }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={1} sx={{ mb: 3, textAlign: "center" }}>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              Welcome Back
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sign in to manage your Binko VPN subscription
            </Typography>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={2}>
              <TextField
                label="Email Address"
                type="email"
                fullWidth
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                slotProps={{ inputLabel: { shrink: true } }}
              />

              <TextField
                label="Password"
                type={showPassword ? "text" : "password"}
                fullWidth
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                slotProps={{
                  inputLabel: { shrink: true },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="Toggle password visibility"
                          onClick={() => setShowPassword((prev) => !prev)}
                          edge="end"
                          size="small"
                        >
                          {showPassword ? (
                            <VisibilityOffRoundedIcon fontSize="small" />
                          ) : (
                            <VisibilityRoundedIcon fontSize="small" />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={() => {
                    setResetEmail(email);
                    setResetStatus(null);
                    setResetOpen(true);
                  }}
                  sx={{ p: 0, minWidth: 0, fontSize: "0.82rem" }}
                >
                  Forgot password?
                </Button>
              </Box>

              <Button
                type="submit"
                variant="contained"
                color="primary"
                size="large"
                fullWidth
                disabled={submitting}
              >
                {submitting ? "Signing in..." : "Sign In"}
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ my: 2.5 }}>
            <Typography variant="caption" color="text.secondary">
              OR
            </Typography>
          </Divider>

          <Button
            variant="outlined"
            color="inherit"
            size="large"
            fullWidth
            startIcon={<GoogleIcon />}
            onClick={handleGoogleLogin}
            disabled={submitting}
          >
            Continue with Google
          </Button>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 3, textAlign: "center" }}
          >
            Don&apos;t have an account?{" "}
            <Typography
              component={Link}
              href="/register"
              variant="body2"
              color="primary.main"
              sx={{ fontWeight: 700 }}
            >
              Create one
            </Typography>
          </Typography>
        </CardContent>
      </Card>

      {/* Password Reset Dialog */}
      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <Box component="form" onSubmit={handleResetSubmit} noValidate>
          <DialogTitle sx={{ fontWeight: 700 }}>Reset Password</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Enter your account email and we&apos;ll send you a password reset
              link.
            </Typography>
            {resetStatus && (
              <Alert severity={resetStatus.type} sx={{ mb: 2 }}>
                {resetStatus.text}
              </Alert>
            )}
            <TextField
              label="Email Address"
              type="email"
              fullWidth
              required
              autoFocus
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              disabled={resetSending}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              type="button"
              color="inherit"
              onClick={() => setResetOpen(false)}
            >
              Close
            </Button>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={resetSending}
            >
              {resetSending ? "Sending..." : "Send Reset Link"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Container>
  );
}
