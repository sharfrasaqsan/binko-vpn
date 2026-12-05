import "server-only";

import { getAdminDb } from "@/lib/firebase/admin";
import type { VpnPackage } from "@/types";

/**
 * Fetches active VPN packages from Firestore ordered by `sortOrder`.
 * Returns an empty array if Firebase Admin is not configured or unreachable.
 */
export async function getActivePackages(): Promise<VpnPackage[]> {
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
