import { google } from "googleapis";
import { DateTime } from "luxon";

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
const ZONE = "America/New_York";

export type Busy = { start: string; end: string };

const digits = (s: string) => (s || "").replace(/\D/g, "");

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

export type FoundAppt = {
  event_id: string;
  startISO: string;
  spoken: string;
  summary: string;
};

export async function findUpcomingByPhone(phone: string): Promise<FoundAppt[]> {
  const key = digits(phone);
  const res = await calendar.events.list({
    calendarId: CAL_ID,
    q: key,
    timeMin: new Date().toISOString(),
    singleEvents: true,
    orderBy: "startTime",
    maxResults: 5,
  });
  const items = res.data.items ?? [];
  return items
    .filter((e) => digits(e.description || "").includes(key))
    .map((e) => {
      const startISO = e.start?.dateTime || e.start?.date || "";
      return {
        event_id: e.id || "",
        startISO,
        spoken: startISO
          ? DateTime.fromISO(startISO).setZone(ZONE).toFormat("cccc, LLLL d 'at' h:mm a")
          : "",
        summary: e.summary || "Appointment",
      };
    });
}

export async function rescheduleEvent(eventId: string, startISO: string, endISO: string) {
  return calendar.events.patch({
    calendarId: CAL_ID,
    eventId,
    requestBody: {
      start: { dateTime: startISO, timeZone: ZONE },
      end: { dateTime: endISO, timeZone: ZONE },
    },
  });
}

export async function cancelEvent(eventId: string) {
  return calendar.events.delete({ calendarId: CAL_ID, eventId });
}
