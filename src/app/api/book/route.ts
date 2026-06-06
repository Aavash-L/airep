import { NextRequest, NextResponse } from "next/server";
import { createEvent } from "@/lib/google";
import { endISOfor, ZONE } from "@/lib/slots";
import { DateTime } from "luxon";

async function notifyOffice(subject: string, text: string) {
  if (!process.env.RESEND_API_KEY || !process.env.OFFICE_EMAIL) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || "onboarding@resend.dev",
      to: process.env.OFFICE_EMAIL,
      subject,
      text,
    }),
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  if (req.headers.get("x-webhook-secret") !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const a = body.args ?? body;

    for (const f of ["first_name", "last_name", "phone", "start_time"]) {
      if (!a[f]) return NextResponse.json({ error: `missing ${f}` }, { status: 400 });
    }

    const startISO = a.start_time;
    const endISO = endISOfor(startISO);
    const name = `${a.first_name} ${a.last_name}`;
    const reason = a.reason || "Appointment";

    await createEvent({
      summary: `${reason} — ${name}`,
      description:
        `Patient: ${name}\n` +
        `Phone: ${a.phone}\n` +
        (a.email ? `Email: ${a.email}\n` : "") +
        `Reason: ${reason}\n` +
        `Booked by AI receptionist.`,
      startISO,
      endISO,
      timeZone: ZONE,
    });

    const spoken = DateTime.fromISO(startISO)
      .setZone(ZONE)
      .toFormat("cccc, LLLL d 'at' h:mm a");

    await notifyOffice(
      `New booking: ${name} — ${spoken}`,
      `${name} (${a.phone}) booked "${reason}" for ${spoken}.\nEnter into Dentrix.`
    );

    return NextResponse.json({ booked: true, when: spoken });
  } catch (e: any) {
    return NextResponse.json({ booked: false, error: e.message }, { status: 500 });
  }
}
