import { DateTime, Interval } from "luxon";
import type { Busy } from "./google";

export const ZONE = "America/New_York";
export const OPEN_HOUR = 9;       // 9:00 AM
export const CLOSE_HOUR = 17.5;   // 5:30 PM (last 30-min slot starts 5:00)
export const SLOT_MINUTES = 30;
const OPEN_DAYS = [1, 2, 3, 4];   // Mon–Thu

export type OpenSlot = { startISO: string; spoken: string };

export function buildSlots(
  startDate: string,
  days: number,
  busy: Busy[]
): OpenSlot[] {
  const busyIntervals = busy.map((b) =>
    Interval.fromDateTimes(DateTime.fromISO(b.start), DateTime.fromISO(b.end))
  );
  const now = DateTime.now().setZone(ZONE);
  const out: OpenSlot[] = [];

  let day = DateTime.fromISO(startDate, { zone: ZONE }).startOf("day");
  for (let d = 0; d < days; d++, day = day.plus({ days: 1 })) {
    if (!OPEN_DAYS.includes(day.weekday)) continue;

    for (let h = OPEN_HOUR * 60; h < CLOSE_HOUR * 60; h += SLOT_MINUTES) {
      const start = day.plus({ minutes: h });
      const end = start.plus({ minutes: SLOT_MINUTES });
      if (start <= now) continue;

      const slotInt = Interval.fromDateTimes(start, end);
      const conflict = busyIntervals.some((b) => b.overlaps(slotInt));
      if (conflict) continue;

      out.push({
        startISO: start.toISO()!,
        spoken: start.toFormat("cccc, LLLL d 'at' h:mm a"),
      });
    }
  }
  return out;
}

export function endISOfor(startISO: string): string {
  return DateTime.fromISO(startISO).plus({ minutes: SLOT_MINUTES }).toISO()!;
}
