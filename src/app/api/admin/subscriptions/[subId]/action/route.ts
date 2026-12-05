import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, verifyAdminRequest } from "@/lib/auth/verifyRequest";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  resetXuiClientTraffic,
  updateXuiClient,
  XuiApiError,
} from "@/lib/xui";
import type { FirestoreTimestamp, Subscription } from "@/types";

const paramsSchema = z.object({
  subId: z.string().trim().min(1),
});

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggleEnable"),
    enable: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("extendDays"),
    days: z.number().int().min(1).max(3650),
  }),
  z.object({
    action: z.literal("addGB"),
    gb: z.number().positive().max(10000),
  }),
  z.object({
    action: z.literal("resetTraffic"),
  }),
]);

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

export async function POST(
  request: Request,
  context: { params: Promise<{ subId: string }> }
) {
  try {
    await verifyAdminRequest(request);

    const rawParams = await context.params;
    const parsedParams = paramsSchema.safeParse(rawParams);
    if (!parsedParams.success) {
      return NextResponse.json(
        { error: "Invalid subscription ID." },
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

    const parsedBody = actionSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        {
          error:
            parsedBody.error.issues[0]?.message || "Invalid action payload.",
        },
        { status: 400 }
      );
    }

    const { subId } = parsedParams.data;
    const payload = parsedBody.data;
    const db = getAdminDb();
    const subRef = db.collection("subscriptions").doc(subId);
    const subDoc = await subRef.get();

    if (!subDoc.exists) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }

    const sub = subDoc.data() as Omit<Subscription, "id">;
    const now = Date.now();
    const updates: Partial<Subscription> = { updatedAt: now };

    switch (payload.action) {
      case "toggleEnable": {
        const nextEnable =
          payload.enable !== undefined
            ? payload.enable
            : sub.status !== "active";
        await updateXuiClient(sub.xuiClientEmail, { enable: nextEnable });
        updates.status = nextEnable ? "active" : "disabled";
        break;
      }

      case "extendDays": {
        const currentExpiryMs = toMillis(sub.expiresAt);
        const newExpiryMs =
          Math.max(currentExpiryMs, now) + payload.days * MS_PER_DAY;
        await updateXuiClient(sub.xuiClientEmail, {
          expiryTime: newExpiryMs,
          enable: true,
        });
        updates.expiresAt = newExpiryMs;
        updates.durationDays = sub.durationDays + payload.days;
        updates.status = "active";
        break;
      }

      case "addGB": {
        if (sub.gbLimit === 0) {
          return NextResponse.json(
            { error: "Subscription already has unlimited data." },
            { status: 400 }
          );
        }
        const nextGbLimit = Number((sub.gbLimit + payload.gb).toFixed(2));
        const nextTotalBytes = Math.round(nextGbLimit * BYTES_PER_GB);
        await updateXuiClient(sub.xuiClientEmail, {
          totalGB: nextTotalBytes,
        });
        updates.gbLimit = nextGbLimit;
        break;
      }

      case "resetTraffic": {
        await resetXuiClientTraffic(sub.xuiClientEmail);
        break;
      }
    }

    await subRef.update(updates);

    return NextResponse.json({
      success: true,
      subId,
      action: payload.action,
      updates,
    });
  } catch (error) {
    if (error instanceof AuthError || error instanceof XuiApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to execute subscription action." },
      { status: 500 }
    );
  }
}
