import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { AuthError, verifyAdminRequest } from "@/lib/auth/verifyRequest";
import { getAdminDb } from "@/lib/firebase/admin";
import { createXuiClient, updateXuiClient, XuiApiError } from "@/lib/xui";
import type { FirestoreTimestamp, Order, Subscription } from "@/types";

const paramsSchema = z.object({
  orderId: z.string().trim().min(1),
});

const BYTES_PER_GB = 1024 ** 3;
const MS_PER_DAY = 86_400_000;

function toMillis(value: FirestoreTimestamp | undefined): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Date.parse(value) || 0;
  if (value instanceof Date) return value.getTime();
  if (value && typeof value === "object" && "toDate" in value) {
    return value.toDate().getTime();
  }
  return 0;
}

class ConflictError extends Error {
  readonly status: number;
  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const admin = await verifyAdminRequest(request);
    const rawParams = await context.params;
    const parsedParams = paramsSchema.safeParse(rawParams);

    if (!parsedParams.success) {
      return NextResponse.json(
        { error: "Invalid order ID." },
        { status: 400 }
      );
    }

    const { orderId } = parsedParams.data;
    const db = getAdminDb();
    const orderRef = db.collection("orders").doc(orderId);

    // Atomically lock the pending order to prevent duplicate 3X-UI provisioning
    const order = await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        throw new ConflictError("Order not found.", 404);
      }

      const data = snap.data() as Omit<Order, "id">;
      if (data.status !== "pending") {
        throw new ConflictError(
          `Order cannot be approved (current status: ${data.status}).`,
          409
        );
      }

      tx.update(orderRef, { status: "processing" });
      return { ...data, id: snap.id } as Order;
    });

    try {
      const snap = order.packageSnapshot;
      const now = Date.now();
      let subscriptionId: string;

      if (order.orderType === "new") {
        const clientEmail = `binko_${order.userId.slice(0, 6)}_${orderId.slice(
          0,
          8
        )}`;
        const xuiResult = await createXuiClient({
          clientEmail,
          gbLimit: snap.gbLimit,
          durationDays: snap.durationDays,
          deviceLimit: snap.deviceLimit,
          inboundIds: snap.inboundIds,
        });

        const subRef = db.collection("subscriptions").doc();
        const newSub: Omit<Subscription, "id"> = {
          userId: order.userId,
          packageName: snap.name,
          status: "active",
          xuiClientEmail: clientEmail,
          xuiUuid: xuiResult.uuid,
          xuiSubId: xuiResult.subId,
          vlessLink: xuiResult.vlessLink,
          subscriptionUrl: xuiResult.subscriptionUrl,
          gbLimit: snap.gbLimit,
          durationDays: snap.durationDays,
          expiresAt: xuiResult.expiresAt,
          createdAt: now,
          updatedAt: now,
        };

        await subRef.set(newSub);
        subscriptionId = subRef.id;
      } else {
        if (!order.targetSubscriptionId) {
          throw new ConflictError(
            "Renewal order is missing targetSubscriptionId.",
            400
          );
        }

        const subRef = db
          .collection("subscriptions")
          .doc(order.targetSubscriptionId);
        const subDoc = await subRef.get();
        if (!subDoc.exists) {
          throw new ConflictError("Target subscription not found.", 404);
        }

        const existingSub = subDoc.data() as Omit<Subscription, "id">;
        const currentExpiryMs = toMillis(existingSub.expiresAt);
        const newExpiryMs =
          Math.max(currentExpiryMs, now) + snap.durationDays * MS_PER_DAY;
        const totalBytes =
          snap.gbLimit > 0 ? Math.round(snap.gbLimit * BYTES_PER_GB) : 0;

        await updateXuiClient(existingSub.xuiClientEmail, {
          expiryTime: newExpiryMs,
          totalGB: totalBytes,
          enable: true,
          limitIp: snap.deviceLimit,
        });

        await subRef.update({
          status: "active",
          packageName: snap.name,
          gbLimit: snap.gbLimit,
          durationDays: snap.durationDays,
          expiresAt: newExpiryMs,
          updatedAt: now,
        });

        subscriptionId = subDoc.id;
      }

      await orderRef.update({
        status: "approved",
        reviewedAt: FieldValue.serverTimestamp(),
        reviewedBy: admin.uid,
      });

      return NextResponse.json({
        success: true,
        orderId,
        subscriptionId,
      });
    } catch (innerError) {
      // Revert lock back to pending so the admin can retry safely
      await orderRef.update({ status: "pending" }).catch(() => undefined);
      throw innerError;
    }
  } catch (error) {
    if (error instanceof AuthError || error instanceof ConflictError || error instanceof XuiApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to approve order." },
      { status: 500 }
    );
  }
}
