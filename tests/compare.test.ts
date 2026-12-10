// Compare: addresses, reading the cars from the URL, and the rows of the comparison table.
import { describe, expect, it } from "vitest";
import { getVehicle, vehicles } from "../src/data/vehicles";
import { compareRows } from "../src/lib/compare";
import { canonicalPath, COMPARE_MAX, compareHref, parseCompare, SAVED_HREF } from "../src/lib/routes";
import { sitemapPaths } from "../src/lib/sitemap";

const isVehicle = (slug: string) => !!getVehicle(slug);
const car = (slug: string) => getVehicle(slug)!;
const plain = (s: string) => s.replace(/\u00a0/g, " ");

describe("compare addresses", () => {
  it("allows three cars", () => {
    expect(COMPARE_MAX).toBe(3);
  });

  it("writes the chosen cars into a readable address", () => {
    expect(compareHref(["bmw-m3-2017", "audi-r8-v10-2018"])).toBe("/?page=compare&cars=bmw-m3-2017,audi-r8-v10-2018");
    expect(compareHref([])).toBe("/?page=compare");
  });

  it("reads them back in the same order", () => {
    const slugs = ["bmw-m3-2017", "audi-r8-v10-2018", "porsche-taycan-2022"];
    expect(parseCompare(compareHref(slugs).slice(1), isVehicle)).toEqual(slugs);
    expect(parseCompare("?page=compare&cars=bmw-m3-2017%2Caudi-r8-v10-2018", isVehicle)).toEqual(slugs.slice(0, 2));
  });

  it("ignores unknown cars, repeats, empty entries and anything past the third", () => {
    expect(parseCompare("?page=compare&cars=bmw-m3-2017,,nope,bmw-m3-2017, audi-r8-v10-2018 ", isVehicle)).toEqual(["bmw-m3-2017", "audi-r8-v10-2018"]);
    const four = "?page=compare&cars=bmw-m3-2017,audi-r8-v10-2018,porsche-taycan-2022,range-rover-2020";
    expect(parseCompare(four, isVehicle)).toEqual(["bmw-m3-2017", "audi-r8-v10-2018", "porsche-taycan-2022"]);
    expect(parseCompare("?page=compare", isVehicle)).toEqual([]);
    expect(parseCompare("", isVehicle)).toEqual([]);
  });
});

describe("saved and compare pages stay out of search engines", () => {
  it("have no canonical address (the router then marks them noindex)", () => {
    expect(canonicalPath(SAVED_HREF.slice(1), isVehicle)).toBeNull();
    expect(canonicalPath(compareHref(["bmw-m3-2017", "audi-r8-v10-2018"]).slice(1), isVehicle)).toBeNull();
    expect(canonicalPath("?page=compare", isVehicle)).toBeNull();
  });

  it("are not in the sitemap", () => {
    const paths = sitemapPaths(vehicles.map((v) => v.slug)).join("\n");
    expect(paths).not.toMatch(/page=(saved|compare)/);
  });
});

describe("compareRows", () => {
  const rows = compareRows([car("bmw-m3-2017"), car("audi-r8-v10-2018"), car("porsche-taycan-2022")]);
  const row = (label: string) => rows.find((r) => r.label === label)!;

  it("has one value per car in every row, in the order given", () => {
    for (const r of rows) expect(r.values, r.label).toHaveLength(3);
    expect(row("Year").values).toEqual(["2017", "2018", "2022"]);
    expect(row("Price").values.map(plain)).toEqual(["44 900 €", "114 000 €", "74 900 €"]);
    expect(row("Mileage").values.map(plain)).toEqual(["63 100 km", "24 900 km", "27 600 km"]);
    expect(row("Fuel").values).toEqual(["Petrol", "Petrol", "Electric"]);
    expect(row("Power").values[0]).toMatch(/^\d+ PS$/);
  });

  it("covers the facts a buyer compares", () => {
    expect(rows.map((r) => r.label)).toEqual([
      "Price", "Year", "Mileage", "Fuel", "Gearbox", "Body style", "Engine", "Power", "Drivetrain", "Acceleration", "Exterior", "Interior", "Previous owners",
    ]);
  });

  it("marks a row as different only when the cars do not all share the value", () => {
    expect(row("Fuel").differs).toBe(true);
    const twins = compareRows([car("bmw-m3-2017"), { ...car("bmw-m3-2017"), price: 45900 }]);
    expect(twins.filter((r) => r.differs).map((r) => r.label)).toEqual(["Price"]);
  });

  it("marks nothing as different for a single car", () => {
    expect(compareRows([car("bmw-m3-2017")]).some((r) => r.differs)).toBe(false);
    expect(compareRows([])).toEqual([]);
  });
});
