// Visit slots must follow the opening hours in src/data/site.ts.
import { describe, expect, it } from "vitest";
import { site } from "../src/data/site";
import { hoursFor, hoursLabel, visitSlotsFor } from "../src/lib/visit";

const MONDAY = "2026-12-14";
const SATURDAY = "2026-12-12";
const SUNDAY = "2026-12-13";
const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

describe("visitSlotsFor", () => {
  it("offers every slot on a weekday (09:00 – 18:30)", () => {
    expect(visitSlotsFor(MONDAY)).toEqual(["09:30", "11:00", "13:30", "15:00", "16:30"]);
  });

  it("offers only slots inside Saturday's shorter hours (10:00 – 16:00)", () => {
    expect(visitSlotsFor(SATURDAY)).toEqual(["11:00", "13:30", "15:00"]);
  });

  it("never offers a slot that starts before opening or ends after closing, on any day with fixed hours", () => {
    for (let d = 1; d <= 28; d++) {
      const date = `2027-02-${String(d).padStart(2, "0")}`;
      const h = hoursFor(date);
      if (!h || !h.open || !h.close) continue;
      for (const slot of visitSlotsFor(date)) {
        expect(minutes(slot), `${date} ${slot}`).toBeGreaterThanOrEqual(minutes(h.open));
        expect(minutes(slot) + site.visitMinutes, `${date} ${slot}`).toBeLessThanOrEqual(minutes(h.close));
      }
    }
  });

  it("keeps every slot available on a by-appointment day (Sunday), where there is no fixed closing time", () => {
    expect(hoursFor(SUNDAY)).toMatchObject({ open: null, close: null });
    expect(visitSlotsFor(SUNDAY)).toEqual(site.visitSlots);
  });

  it("lists every slot while no valid date is chosen yet", () => {
    expect(visitSlotsFor("")).toEqual(site.visitSlots);
    expect(visitSlotsFor("not-a-date")).toEqual(site.visitSlots);
    expect(visitSlotsFor("2026-02-31")).toEqual(site.visitSlots);
  });

  it("offers nothing on a day the showroom is closed", () => {
    const closedSundays = site.hours.filter((h) => !h.weekdays.includes(0));
    expect(visitSlotsFor(SUNDAY, closedSundays)).toEqual([]);
  });
});

describe("hoursFor", () => {
  it("finds the opening hours of a date by its weekday", () => {
    expect(hoursFor(MONDAY)).toMatchObject({ open: "09:00", close: "18:30" });
    expect(hoursFor(SATURDAY)).toMatchObject({ open: "10:00", close: "16:00" });
    expect(hoursFor("")).toBeUndefined();
  });

  it("covers all seven weekdays exactly once in the site data", () => {
    expect(site.hours.flatMap((h) => h.weekdays).sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe("hoursLabel", () => {
  it("shows the times as the site prints them", () => {
    expect(site.hours.map(hoursLabel)).toEqual(["09:00 – 18:30", "10:00 – 16:00", "By appointment"]);
  });
});
