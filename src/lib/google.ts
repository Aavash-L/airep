import { google } from "googleapis";

const rawKey = process.env.GOOGLE_PRIVATE_KEY_B64
  ? Buffer.from(process.env.GOOGLE_PRIVATE_KEY_B64, "base64").toString("utf8")
  : (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

const auth = new google.auth.JWT({
  email: process.env.GOOGLE_CLIENT_EMAIL,
  key: rawKey,
  scopes: ["https://www.googleapis.com/auth/calendar"],
});

const calendar = google.calendar({ version: "v3", auth });
const CAL_ID = process.env.GOOGLE_CALENDAR_ID!;

export type Busy = { start: string; end: string };

export async function getBusy(timeMin: string, timeMax: string): Promise<Busy[]> {
  const res = await calendar.freebusy.query({
    requestBody: { timeMin, timeMax, items: [{ id: CAL_ID }] },
  });
  return (res.data.calendars?.[CAL_ID]?.busy as Busy[]) ?? [];
}

export async function createEvent(args: {
  summary: string;
  description: string;
  startISO: string;
  endISO: string;
  timeZone: string;
}) {
  return calendar.events.insert({
    calendarId: CAL_ID,
    requestBody: {
      summary: args.summary,
      description: args.description,
      start: { dateTime: args.startISO, timeZone: args.timeZone },
      end: { dateTime: args.endISO, timeZone: args.timeZone },
    },
  });
}
