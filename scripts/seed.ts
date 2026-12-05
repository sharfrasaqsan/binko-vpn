import dotenv from "dotenv";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { DEFAULT_CARRIER_PACKAGES } from "../src/lib/catalog";
import type { BankDetails } from "../src/types";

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

const PLACEHOLDER_BANK_DETAILS: BankDetails = {
  bankName: "Sampath Bank",
  accountName: "Binko Digital Services",
  accountNumber: "102655299527",
  branch: "Colombo Main Branch",
  instructions:
    "Put ONLY the 6-character transfer remark code in your bank transfer remark so we can verify your payment faster, then upload your receipt screenshot or PDF.",
};

async function seed() {
  const db = initAdminFirestore();

  console.log("Seeding Binko ISP packages (excluding Sri Lankan IP)...");
  for (const pkg of DEFAULT_CARRIER_PACKAGES) {
    const ref = db.collection("packages").doc(pkg.id);
    await ref.set(pkg, { merge: true });
    console.log(`  + Synced package: ${pkg.name} (${pkg.id})`);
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
