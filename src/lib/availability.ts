import type { Booking, Venue } from "./types";
import { addDays, fromMinutes, parseYmd, toMinutes } from "./date";

export function overlapCount(bookings: Booking[], venueId: string, date: string, start: string, end: string): number {
  const s = toMinutes(start);
  const e = toMinutes(end);
  return bookings.filter(
    (b) =>
      b.venueId === venueId &&
      b.date === date &&
      b.status !== "cancelled" &&
      toMinutes(b.start) < e &&
      toMinutes(b.end) > s,
  ).length;
}

export function openDates(venue: Venue, today: string, days = 28): string[] {
  const out: string[] = [];
  for (let i = venue.kind === "market" ? 1 : 0; i < days; i++) {
    const d = addDays(today, i);
    if (venue.openWeekdays.includes(parseYmd(d).getDay())) out.push(d);
  }
  return out;
}

export interface TimeSlot {
  start: string;
  end: string;
  available: boolean;
  remain: number;
}

/** 15分刻みの開始時刻一覧 */
export function quarterSlots(
  venue: Venue,
  bookings: Booking[],
  date: string,
  minutes: number,
  today: string,
  nowMinutes: number,
): TimeSlot[] {
  if (!venue.open || !venue.close) return [];
  const out: TimeSlot[] = [];
  const open = toMinutes(venue.open);
  const close = toMinutes(venue.close);
  for (let t = open; t + minutes <= close; t += 15) {
    const start = fromMinutes(t);
    const end = fromMinutes(t + minutes);
    const used = overlapCount(bookings, venue.id, date, start, end);
    const past = date === today && t <= nowMinutes + 30;
    out.push({ start, end, remain: venue.capacity - used, available: !past && used < venue.capacity });
  }
  return out;
}
