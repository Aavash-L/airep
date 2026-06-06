import { NextRequest, NextResponse } from "next/server";
import { rescheduleEvent } from "@/lib/google";
import { endISOfor, ZONE } from "@/lib/slots";
import { DateTime } from "luxon";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-webhook-secret") !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const a = body.args ?? body;
    for (const f of ["event_id", "start_time"]) {
      if (!a[f]) return NextResponse.json({ error: `missing ${f}` }, { status: 400 });
    }

    await rescheduleEvent(a.event_id, a.start_time, endISOfor(a.start_time));
    const when = DateTime.fromISO(a.start_time)
      .setZone(ZONE)
      .toFormat("cccc, LLLL d 'at' h:mm a");

    return NextResponse.json({ rescheduled: true, when });
  } catch (e: any) {
    return NextResponse.json({ rescheduled: false, error: e.message }, { status: 500 });
  }
}
