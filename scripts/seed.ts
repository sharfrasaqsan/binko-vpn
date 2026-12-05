import dotenv from "dotenv";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import type { BankDetails, VpnPackage } from "../src/types";

dotenv.config({ path: ".env.local" });
dotenv.config();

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

const STARTER_PACKAGES: Array<Omit<VpnPackage, "id"> & { id: string }> = [
  {
    id: "starter-50gb",
    name: "Starter 50GB",
    description: "Reliable everyday privacy for browsing, messaging, and light streaming.",
    priceLkr: 750,
    gbLimit: 50,
    durationDays: 30,
    deviceLimit: 2,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 1,
  },
  {
    id: "pro-150gb",
    name: "Pro 150GB",
    description: "High-speed low-latency routing for HD streaming, remote work, and gaming.",
    priceLkr: 1450,
    gbLimit: 150,
    durationDays: 30,
    deviceLimit: 4,
    inboundIds: [1],
    active: true,
    popular: true,
    sortOrder: 2,
  },
  {
    id: "power-300gb",
    name: "Power 300GB",
    description: "Heavy-duty bandwidth for 4K streaming, large downloads, and multi-device households.",
    priceLkr: 2450,
    gbLimit: 300,
    durationDays: 30,
    deviceLimit: 6,
    inboundIds: [1],
    active: true,
    popular: false,
    sortOrder: 3,
  },
];

const PLACEHOLDER_BANK_DETAILS: BankDetails = {
  bankName: "Commercial Bank of Ceylon",
  accountName: "Binko Digital Services",
  accountNumber: "8001234567",
  branch: "Colombo Main Branch",
  instructions:
    "Transfer the exact package amount in LKR, include your registered email or order reference in the bank remarks, and upload a clear photo or PDF of the receipt.",
};

async function seed() {
  const db = initAdminFirestore();

  console.log("Seeding starter VPN packages...");
  for (const pkg of STARTER_PACKAGES) {
    const ref = db.collection("packages").doc(pkg.id);
    const existing = await ref.get();
    if (!existing.exists) {
      await ref.set(pkg);
      console.log(`  + Created package: ${pkg.name} (${pkg.id})`);
    } else {
      console.log(`  = Skipped existing package: ${pkg.id}`);
    }
  }

  console.log("Seeding bank transfer details...");
  const bankRef = db.collection("settings").doc("bankDetails");
  const existingBank = await bankRef.get();
  if (!existingBank.exists) {
    await bankRef.set(PLACEHOLDER_BANK_DETAILS);
    console.log("  + Created settings/bankDetails");
  } else {
    console.log("  = Skipped existing settings/bankDetails");
  }

  console.log("Seed complete.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
