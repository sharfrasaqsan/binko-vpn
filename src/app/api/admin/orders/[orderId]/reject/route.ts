import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { AuthError, verifyAdminRequest } from "@/lib/auth/verifyRequest";
import { getAdminDb } from "@/lib/firebase/admin";
import type { Order } from "@/types";

const paramsSchema = z.object({
  orderId: z.string().trim().min(1),
});

const bodySchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(1, "Rejection reason is required.")
    .max(500, "Rejection reason must be 500 characters or fewer."),
});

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

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsedBody = bodySchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        {
          error:
            parsedBody.error.issues[0]?.message || "Invalid request payload.",
        },
        { status: 400 }
      );
    }

    const { orderId } = parsedParams.data;
    const { rejectionReason } = parsedBody.data;
    const db = getAdminDb();
    const orderRef = db.collection("orders").doc(orderId);

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        throw new ConflictError("Order not found.", 404);
      }

      const data = snap.data() as Omit<Order, "id">;
      if (data.status !== "pending") {
        throw new ConflictError(
          `Order cannot be rejected (current status: ${data.status}).`,
          409
        );
      }

      tx.update(orderRef, {
        status: "rejected",
        rejectionReason,
        reviewedAt: FieldValue.serverTimestamp(),
        reviewedBy: admin.uid,
      });
    });

    return NextResponse.json({
      success: true,
      orderId,
      status: "rejected",
    });
  } catch (error) {
    if (error instanceof AuthError || error instanceof ConflictError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to reject order." },
      { status: 500 }
    );
  }
}
