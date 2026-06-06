import { NextRequest, NextResponse } from "next/server";
import { getBusy } from "@/lib/google";
import { buildSlots, ZONE } from "@/lib/slots";
import { DateTime } from "luxon";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-webhook-secret") !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const args = body.args ?? body;

    const startDate: string =
      args.start_date ?? DateTime.now().setZone(ZONE).toISODate()!;
    const days: number = args.days ?? 7;

    const rangeStart = DateTime.fromISO(startDate, { zone: ZONE })
      .startOf("day")
      .toISO()!;
    const rangeEnd = DateTime.fromISO(startDate, { zone: ZONE })
      .plus({ days })
      .endOf("day")
      .toISO()!;

    const busy = await getBusy(rangeStart, rangeEnd);
    const slots = buildSlots(startDate, days, busy).slice(0, 6);

    return NextResponse.json({ available: slots.length > 0, slots });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
