import "server-only";

import { cacheLife } from "next/cache";
import { DEFAULT_CARRIER_PACKAGES } from "@/lib/catalog";
import { getAdminDb } from "@/lib/firebase/admin";
import type { VpnPackage } from "@/types";

const FIRESTORE_TIMEOUT_MS = 5_000;

/**
 * Fetches active VPN packages from Firestore ordered by `sortOrder`.
 * Excludes any Sri Lankan IP packages and falls back to DEFAULT_CARRIER_PACKAGES
 * if Firestore is not yet seeded or times out.
 */
export async function getActivePackages(): Promise<VpnPackage[]> {
  "use cache";
  cacheLife("minutes");

  try {
    const db = getAdminDb();
    const queryPromise = db
      .collection("packages")
      .where("active", "==", true)
      .get();

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(
        () => reject(new Error("Firestore packages query timed out")),
        FIRESTORE_TIMEOUT_MS
      );
    });

    const snapshot = await Promise.race([queryPromise, timeoutPromise]);

    const packages: VpnPackage[] = snapshot.docs.map((doc) => {
      const { updatedAt: rawUpdatedAt, ...rest } = doc.data() as Omit<
        VpnPackage,
        "id"
      > & {
        updatedAt?: { toMillis?: () => number } | number | string;
      };
      const serializedUpdatedAt =
        typeof rawUpdatedAt === "number" || typeof rawUpdatedAt === "string"
          ? rawUpdatedAt
          : rawUpdatedAt &&
            typeof rawUpdatedAt === "object" &&
            typeof rawUpdatedAt.toMillis === "function"
          ? rawUpdatedAt.toMillis()
          : undefined;

      return {
        ...rest,
        id: doc.id,
        ...(serializedUpdatedAt !== undefined
          ? { updatedAt: serializedUpdatedAt }
          : {}),
      };
    });

    if (packages.length === 0) {
      return DEFAULT_CARRIER_PACKAGES;
    }

    packages.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return packages;
  } catch {
    return DEFAULT_CARRIER_PACKAGES;
  }
}
