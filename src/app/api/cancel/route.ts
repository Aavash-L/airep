import { NextRequest, NextResponse } from "next/server";
import { cancelEvent } from "@/lib/google";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-webhook-secret") !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const a = body.args ?? body;
    if (!a.event_id)
      return NextResponse.json({ error: "missing event_id" }, { status: 400 });

    await cancelEvent(a.event_id);
    return NextResponse.json({ canceled: true });
  } catch (e: any) {
    return NextResponse.json({ canceled: false, error: e.message }, { status: 500 });
  }
}
