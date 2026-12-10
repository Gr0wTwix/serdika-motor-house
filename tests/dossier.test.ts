// The sample inspection, service history and warranty generated for each demo car.
import { describe, expect, it } from "vitest";
import { getDossier } from "../src/data/dossier";
import type { Vehicle } from "../src/data/types";
import { getVehicle, vehicles } from "../src/data/vehicles";

const NOW = new Date(2026, 10, 1);
const car = (slug: string) => getVehicle(slug)!;
const when = (date: string) => Number(date.slice(3)) * 12 + Number(date.slice(0, 2)); // "MM/YYYY" -> months

describe("getDossier", () => {
  it("is stable: the same car gives the same dossier on every visit", () => {
    for (const v of vehicles) expect(getDossier(v)).toEqual(getDossier(v));
  });

  it("does not depend on today's date unless one is passed in", () => {
    expect(getDossier(car("porsche-911-gt3-2018"))).toEqual(getDossier(car("porsche-911-gt3-2018"), NOW));
  });

  it("gives different cars different sample values", () => {
    const results = new Set(vehicles.map((v) => JSON.stringify(getDossier(v).inspection)));
    expect(results.size).toBeGreaterThan(vehicles.length / 2);
  });

  it("lists six inspection areas, each Passed or Noted with a result", () => {
    for (const v of vehicles) {
      const { inspection } = getDossier(v);
      expect(inspection).toHaveLength(6);
      for (const it of inspection) {
        expect(["good", "note"]).toContain(it.status);
        expect(it.result.length).toBeGreaterThan(10);
      }
      expect(new Set(inspection.map((i) => i.area)).size).toBe(6);
    }
  });

  it("checks the battery on electric cars and the engine on the rest", () => {
    const areas = (v: Vehicle) => getDossier(v).inspection.map((i) => i.area);
    for (const v of vehicles) {
      expect(areas(v).includes("High-voltage battery")).toBe(v.fuel === "Electric");
      expect(areas(v).includes("Engine and gearbox")).toBe(v.fuel !== "Electric");
    }
  });

  it("marks tyres and brakes as Noted only below the thresholds it prints", () => {
    for (const v of vehicles) {
      const { inspection } = getDossier(v);
      const tyres = inspection.find((i) => i.area === "Tyres")!;
      const brakes = inspection.find((i) => i.area === "Brakes")!;
      expect(tyres.status, v.slug).toBe(parseFloat(tyres.result) >= 6 ? "good" : "note");
      expect(brakes.status, v.slug).toBe(Number(/Pads (\d+)%/.exec(brakes.result)![1]) >= 70 ? "good" : "note");
    }
  });

  it("writes one to six services, newest first, never above the car's mileage", () => {
    for (const v of vehicles) {
      const { history } = getDossier(v, NOW);
      expect(history.length, v.slug).toBeGreaterThanOrEqual(1);
      expect(history.length, v.slug).toBeLessThanOrEqual(6);
      const km = history.map((h) => h.km);
      expect(km, v.slug).toEqual([...km].sort((a, b) => b - a));
      expect(new Set(km).size, v.slug).toBe(km.length);
      expect(km[0]!, v.slug).toBeLessThanOrEqual(v.mileageKm);
      for (const h of history) expect(h.date, v.slug).toMatch(/^(0[1-9]|1[0-2])\/20\d\d$/);
    }
  });

  it("dates every service between the car's model year and the report year", () => {
    for (const v of vehicles) {
      for (const h of getDossier(v, NOW).history) {
        const year = Number(h.date.slice(3));
        expect(year, `${v.slug} ${h.date}`).toBeGreaterThanOrEqual(v.year);
        expect(year, `${v.slug} ${h.date}`).toBeLessThanOrEqual(NOW.getFullYear());
      }
    }
  });

  it("keeps the service dates in order, newest first", () => {
    for (const v of vehicles) {
      const months = getDossier(v, NOW).history.map((h) => when(h.date));
      expect(months, v.slug).toEqual([...months].sort((a, b) => b - a));
    }
  });

  it("uses spark plugs for petrol, a fuel filter for diesel and brake fluid on sports cars", () => {
    const work = (slug: string) => getDossier(car(slug)).history.map((h) => h.work).join(" | ");
    expect(work("porsche-911-gt3-2018")).toContain("spark plugs, brake fluid");
    expect(work("bmw-x7-xdrive40d-2024") + work("toyota-land-cruiser-200-2020")).toContain("fuel filter");
    expect(work("porsche-taycan-2022")).toContain("battery health check");
    expect(work("porsche-taycan-2022")).not.toContain("oil");
  });

  it("shows the factory warranty while it runs (3 years, Toyota 5) and the dealer warranty after", () => {
    expect(getDossier(car("bmw-x7-xdrive40d-2024"), NOW).warranty.title).toBe("Manufacturer warranty until 2027");
    expect(getDossier(car("porsche-911-gt3-2018"), NOW).warranty.title).toBe("12-month dealer warranty included");
    const toyota = { ...car("toyota-land-cruiser-200-2020"), year: 2023 };
    expect(getDossier(toyota, NOW).warranty.title).toBe("Manufacturer warranty until 2028");
    expect(getDossier({ ...toyota, make: "BMW" }, NOW).warranty.title).toBe("12-month dealer warranty included");
  });

  it("offers the same nine photo views for every car", () => {
    expect(getDossier(vehicles[0]!).photoSet).toHaveLength(9);
  });
});
