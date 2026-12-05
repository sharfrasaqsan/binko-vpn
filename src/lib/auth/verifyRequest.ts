import "server-only";

import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import type { UserRole, VerifiedUser } from "@/types";

export class AuthError extends Error {
  readonly status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

/**
 * Extracts and verifies the Firebase ID token from `Authorization: Bearer <token>`,
 * then loads the authoritative user role from Firestore (`users/{uid}`).
 * Never trusts user IDs or roles supplied in request bodies.
 */
export async function verifyRequest(request: Request): Promise<VerifiedUser> {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new AuthError("Missing or malformed Authorization header.", 401);
  }

  const idToken = authHeader.slice("Bearer ".length).trim();
  if (!idToken) {
    throw new AuthError("Missing Firebase ID token.", 401);
  }

  let decoded;
  try {
    decoded = await getAdminAuth().verifyIdToken(idToken);
  } catch {
    throw new AuthError("Invalid or expired authentication token.", 401);
  }

  const userDoc = await getAdminDb().collection("users").doc(decoded.uid).get();
  const data = userDoc.data();
  const role: UserRole = data?.role === "admin" ? "admin" : "user";

  return {
    uid: decoded.uid,
    email: decoded.email || (typeof data?.email === "string" ? data.email : ""),
    role,
  };
}

/**
 * Verifies the request and ensures the authenticated user has `role === "admin"`.
 */
export async function verifyAdminRequest(
  request: Request
): Promise<VerifiedUser> {
  const verified = await verifyRequest(request);
  if (verified.role !== "admin") {
    throw new AuthError("Administrator access required.", 403);
  }
  return verified;
}
