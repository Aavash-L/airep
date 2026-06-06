import { NextRequest, NextResponse } from "next/server";
import { findUpcomingByPhone } from "@/lib/google";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-webhook-secret") !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const a = body.args ?? body;
    if (!a.phone) return NextResponse.json({ error: "missing phone" }, { status: 400 });

    const appts = await findUpcomingByPhone(a.phone);
    return NextResponse.json({ found: appts.length > 0, appointments: appts });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
