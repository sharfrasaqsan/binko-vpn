import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { AuthError, verifyAdminRequest } from "@/lib/auth/verifyRequest";

export async function POST(request: Request) {
  try {
    await verifyAdminRequest(request);
    revalidatePath("/");
    revalidatePath("/pricing");
    return NextResponse.json({ revalidated: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to revalidate public plans." },
      { status: 500 }
    );
  }
}
