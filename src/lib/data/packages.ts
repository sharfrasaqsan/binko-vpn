import "server-only";

import { cacheLife } from "next/cache";
import { getAdminDb } from "@/lib/firebase/admin";
import type { VpnPackage } from "@/types";

/**
 * Fetches active VPN packages from Firestore ordered by `sortOrder`.
 * Cached via Next.js Cache Components (`"use cache"`) for fast FCP and SEO.
 * Returns an empty array if Firebase Admin is not configured or unreachable.
 */
export async function getActivePackages(): Promise<VpnPackage[]> {
  "use cache";
  cacheLife("minutes");

  try {
    const db = getAdminDb();
    const snapshot = await db
      .collection("packages")
      .where("active", "==", true)
      .get();

    const packages: VpnPackage[] = snapshot.docs.map((doc) => ({
      ...(doc.data() as Omit<VpnPackage, "id">),
      id: doc.id,
    }));

    packages.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return packages;
  } catch {
    return [];
  }
}
