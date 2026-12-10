import { site } from "../data/site";
import type { OpeningHours } from "../data/types";

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Weekday (0 = Sunday … 6 = Saturday) of a "YYYY-MM-DD" date, or null if it is not a real date. */
function weekdayOf(dateISO: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateISO);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  // Date rolls impossible days over (31 February becomes 3 March): treat those as no date.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date.getUTCDay();
}

/** True for a real calendar date written as "YYYY-MM-DD". */
export const isDate = (dateISO: string) => weekdayOf(dateISO) !== null;

/** The opening-hours row for a "YYYY-MM-DD" date; undefined for no date or a day that is not listed. */
export function hoursFor(dateISO: string, hours: OpeningHours[] = site.hours): OpeningHours | undefined {
  const day = weekdayOf(dateISO);
  return day === null ? undefined : hours.find((h) => h.weekdays.includes(day));
}

export const isByAppointment = (h: OpeningHours) => h.open === null || h.close === null;

/** The times as printed on the site: "09:00 – 18:30" or "By appointment". */
export const hoursLabel = (h: OpeningHours) => (h.open === null || h.close === null ? "By appointment" : `${h.open} – ${h.close}`);

/**
 * Appointment times the visit form offers for a date.
 * - Fixed hours: the slots that start at or after opening and end by closing time.
 * - By appointment: every slot (there is no fixed window; the dealership confirms the time).
 * - A day that is not listed: none.
 * - No valid date yet: every slot, so the list is not empty before a date is chosen.
 */
export function visitSlotsFor(
  dateISO: string,
  hours: OpeningHours[] = site.hours,
  slots: string[] = site.visitSlots,
  visitMinutes: number = site.visitMinutes,
): string[] {
  if (weekdayOf(dateISO) === null) return slots;
  const h = hoursFor(dateISO, hours);
  if (!h) return [];
  if (h.open === null || h.close === null) return slots;
  const [open, close] = [minutes(h.open), minutes(h.close)];
  return slots.filter((s) => minutes(s) >= open && minutes(s) + visitMinutes <= close);
}
