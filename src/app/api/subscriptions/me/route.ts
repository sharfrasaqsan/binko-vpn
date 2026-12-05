import { NextResponse } from "next/server";
import { AuthError, verifyRequest } from "@/lib/auth/verifyRequest";
import { getAdminDb } from "@/lib/firebase/admin";
import { getXuiClientTraffic, type XuiClientTraffic } from "@/lib/xui";
import type { FirestoreTimestamp, Subscription } from "@/types";

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

export interface EnrichedSubscription extends Subscription {
  liveStatsAvailable: boolean;
  liveStats: XuiClientTraffic | null;
}

export async function GET(request: Request) {
  try {
    const user = await verifyRequest(request);
    const db = getAdminDb();

    const snapshot = await db
      .collection("subscriptions")
      .where("userId", "==", user.uid)
      .get();

    const subscriptions: Subscription[] = snapshot.docs.map((doc) => ({
      ...(doc.data() as Omit<Subscription, "id">),
      id: doc.id,
    }));

    subscriptions.sort(
      (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)
    );

    const enriched: EnrichedSubscription[] = await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          const liveStats = await getXuiClientTraffic(sub.xuiClientEmail);
          return {
            ...sub,
            liveStatsAvailable: true,
            liveStats,
          };
        } catch {
          return {
            ...sub,
            liveStatsAvailable: false,
            liveStats: null,
          };
        }
      })
    );

    return NextResponse.json({ subscriptions: enriched });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to load subscriptions." },
      { status: 500 }
    );
  }
}
