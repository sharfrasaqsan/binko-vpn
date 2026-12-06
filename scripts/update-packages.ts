import dotenv from "dotenv";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { DEFAULT_CARRIER_PACKAGES } from "../src/lib/catalog";

dotenv.config({ path: ".env.local" });
dotenv.config();

function getDefaultInboundIds(): number[] {
  const raw = process.env.XUI_DEFAULT_INBOUND_IDS?.trim();
  if (!raw) return [1];
  const parsed = raw
    .split(",")
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0);
  return parsed.length > 0 ? parsed : [1];
}

function initAdminFirestore() {
  if (getApps().length === 0) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "Missing FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY in environment."
      );
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  return getFirestore();
}

async function syncPackages() {
  const db = initAdminFirestore();
  const packagesCol = db.collection("packages");
  const existingSnap = await packagesCol.get();

  const existingById = new Map<
    string,
    { inboundIds?: number[]; active?: boolean }
  >();
  for (const docSnap of existingSnap.docs) {
    const data = docSnap.data() as {
      inboundIds?: number[];
      active?: boolean;
    };
    existingById.set(docSnap.id, data);
  }

  const fallbackInbounds = getDefaultInboundIds();
  const targetIds = new Set(DEFAULT_CARRIER_PACKAGES.map((p) => p.id));

  let createdCount = 0;
  let updatedCount = 0;
  let deactivatedCount = 0;

  for (const pkg of DEFAULT_CARRIER_PACKAGES) {
    const existing = existingById.get(pkg.id);
    const preservedInbounds =
      existing?.inboundIds && existing.inboundIds.length > 0
        ? existing.inboundIds
        : pkg.inboundIds.length > 0
        ? pkg.inboundIds
        : fallbackInbounds;

    await packagesCol.doc(pkg.id).set(
      {
        ...pkg,
        inboundIds: preservedInbounds,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    if (existing) {
      updatedCount += 1;
      console.log(`  ~ Updated: ${pkg.id} (inbounds: [${preservedInbounds.join(", ")}])`);
    } else {
      createdCount += 1;
      console.log(`  + Created: ${pkg.id} (inbounds: [${preservedInbounds.join(", ")}])`);
    }
  }

  for (const [docId, data] of existingById.entries()) {
    if (!targetIds.has(docId) && data.active !== false) {
      await packagesCol.doc(docId).set(
        {
          active: false,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      deactivatedCount += 1;
      console.log(`  - Soft-deactivated legacy package: ${docId}`);
    }
  }

  console.log("\n=== Firestore Packages Sync Summary ===");
  console.log(`  Created:     ${createdCount}`);
  console.log(`  Updated:     ${updatedCount}`);
  console.log(`  Deactivated: ${deactivatedCount}`);
  console.log(`  Total Active Catalog: ${DEFAULT_CARRIER_PACKAGES.length}`);
}

syncPackages().catch((err) => {
  console.error("Package sync failed:", err);
  process.exit(1);
});
