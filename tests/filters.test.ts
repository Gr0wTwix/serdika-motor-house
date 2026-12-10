// Inventory filters: URL <-> filters, filtering and sorting, the "find me a car" sentence.
import { describe, expect, it } from "vitest";
import { vehicles } from "../src/data/vehicles";
import { activeChips, applyFilters, defaultFilters, describeSearch, filtersFromSearch, filtersToSearch, type Filters } from "../src/lib/filters";

const f = (over: Partial<Filters> = {}): Filters => ({ ...defaultFilters, ...over });
const slugs = (list: { slug: string }[]) => list.map((v) => v.slug);
/** Intl puts no-break spaces inside numbers and before the currency sign; compare as plain spaces. */
const plain = (s: string) => s.replace(/\u00a0/g, " ");

describe("filtersFromSearch", () => {
  it("gives the defaults for an empty or unrelated query string", () => {
    expect(filtersFromSearch("")).toEqual(defaultFilters);
    expect(filtersFromSearch("?page=inventory")).toEqual(defaultFilters);
    expect(filtersFromSearch("?utm_source=x")).toEqual(defaultFilters);
  });

  it("reads every filter", () => {
    expect(filtersFromSearch("?page=inventory&type=suv&make=BMW&fuel=Diesel&price=100000&year=2020&km=60000&sort=price-asc")).toEqual({
      category: "suv", make: "BMW", fuel: "Diesel", priceMax: 100000, yearMin: 2020, kmMax: 60000, sort: "price-asc",
    });
  });

  it("decodes makes with spaces and hyphens", () => {
    expect(filtersFromSearch("?make=Aston+Martin").make).toBe("Aston Martin");
    expect(filtersFromSearch("?make=Mercedes-Benz").make).toBe("Mercedes-Benz");
  });

  it("ignores values it does not know instead of passing them on", () => {
    expect(filtersFromSearch("?type=boat&make=Lada&fuel=Steam&sort=random")).toEqual(defaultFilters);
    expect(filtersFromSearch("?make=bmw").make).toBe(""); // makes are case-sensitive
    expect(filtersFromSearch("?make=%3Cscript%3E").make).toBe("");
  });

  it("treats missing, negative, zero and non-numeric numbers as 'any', and rounds decimals", () => {
    expect(filtersFromSearch("?price=-5&year=abc&km=0")).toEqual(defaultFilters);
    expect(filtersFromSearch("?price=Infinity").priceMax).toBe(0);
    expect(filtersFromSearch("?price=99999.6").priceMax).toBe(100000);
  });
});

describe("filtersToSearch", () => {
  it("leaves defaults out so the URL stays short", () => {
    expect(filtersToSearch(defaultFilters)).toBe("?page=inventory");
  });

  it("writes every active filter", () => {
    expect(filtersToSearch(f({ category: "saloon", make: "Aston Martin", fuel: "Petrol", priceMax: 150000, yearMin: 2018, kmMax: 40000, sort: "km-asc" }))).toBe(
      "?page=inventory&type=saloon&make=Aston+Martin&fuel=Petrol&price=150000&year=2018&km=40000&sort=km-asc",
    );
  });

  it("round-trips through the URL for every combination the controls can produce", () => {
    for (const category of ["all", "sports", "suv", "saloon"] as const)
      for (const make of ["", "BMW", "Aston Martin", "Mercedes-Benz"])
        for (const fuel of ["", "Petrol", "Diesel", "Electric"] as const)
          for (const sort of ["featured", "price-asc", "price-desc", "year-desc", "km-asc"] as const)
            for (const [priceMax, yearMin, kmMax] of [[0, 0, 0], [50000, 2014, 20000], [200000, 2024, 100000]] as const) {
              const filters = { category, make, fuel, priceMax, yearMin, kmMax, sort };
              expect(filtersFromSearch(filtersToSearch(filters))).toEqual(filters);
            }
  });
});

describe("applyFilters", () => {
  it("returns the whole inventory by default, featured cars last", () => {
    const all = applyFilters(defaultFilters);
    expect(all).toHaveLength(vehicles.length);
    expect(new Set(slugs(all))).toEqual(new Set(slugs(vehicles)));
    const firstFeatured = all.findIndex((v) => v.featured);
    expect(all.slice(firstFeatured).every((v) => v.featured)).toBe(true);
    expect(all.slice(0, firstFeatured).some((v) => v.featured)).toBe(false);
  });

  it("filters by category, make and fuel", () => {
    expect(applyFilters(f({ category: "suv" })).every((v) => v.category === "suv")).toBe(true);
    expect(applyFilters(f({ category: "suv" }))).toHaveLength(vehicles.filter((v) => v.category === "suv").length);
    expect(slugs(applyFilters(f({ make: "Aston Martin" }))).sort()).toEqual(["aston-martin-db12-2024", "aston-martin-vantage-2019"]);
    expect(slugs(applyFilters(f({ fuel: "Electric" })))).toEqual(["porsche-taycan-2022"]);
  });

  it("treats the price, year and mileage limits as inclusive", () => {
    expect(slugs(applyFilters(f({ priceMax: 44900 })))).toEqual(["bmw-m3-2017"]);
    expect(applyFilters(f({ priceMax: 44899 }))).toEqual([]);
    expect(applyFilters(f({ yearMin: 2024 })).map((v) => v.year)).toEqual([2024, 2024, 2024]);
    expect(slugs(applyFilters(f({ kmMax: 9800 })))).toEqual(["aston-martin-db12-2024"]);
    expect(applyFilters(f({ kmMax: 9799 }))).toEqual([]);
  });

  it("combines filters", () => {
    expect(slugs(applyFilters(f({ make: "Porsche", category: "suv" })))).toEqual(["porsche-cayenne-coupe-2021"]);
    expect(applyFilters(f({ make: "Toyota", fuel: "Electric" }))).toEqual([]);
  });

  it("sorts by price, year and mileage", () => {
    const prices = applyFilters(f({ sort: "price-asc" })).map((v) => v.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(prices[0]).toBe(44900);
    const desc = applyFilters(f({ sort: "price-desc" })).map((v) => v.price);
    expect(desc).toEqual([...prices].reverse());
    const years = applyFilters(f({ sort: "year-desc" })).map((v) => v.year);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    const km = applyFilters(f({ sort: "km-asc" })).map((v) => v.mileageKm);
    expect(km).toEqual([...km].sort((a, b) => a - b));
  });

  it("does not reorder the inventory data itself", () => {
    const before = slugs(vehicles);
    applyFilters(f({ sort: "price-desc" }));
    expect(slugs(vehicles)).toEqual(before);
  });
});

describe("describeSearch", () => {
  it.each([
    [{}, "I'm looking for a car."],
    [{ category: "suv" }, "I'm looking for an SUV."],
    [{ fuel: "Electric" }, "I'm looking for an electric car."],
    [{ fuel: "Diesel" }, "I'm looking for a diesel car."],
    [{ make: "Audi" }, "I'm looking for an Audi."],
    [{ make: "Porsche", category: "suv" }, "I'm looking for a Porsche SUV."],
    [{ category: "sports", fuel: "Petrol" }, "I'm looking for a petrol sports car or GT."],
    [
      { make: "BMW", fuel: "Diesel", category: "saloon", priceMax: 100000, yearMin: 2020, kmMax: 60000 },
      "I'm looking for a diesel BMW saloon or estate, with a budget of up to 100 000 €, 2020 or newer, under 60 000 km.",
    ],
  ] as [Partial<Filters>, string][])("%o", (over, sentence) => {
    expect(plain(describeSearch(f(over)))).toBe(sentence);
  });
});

describe("activeChips", () => {
  it("has no chips for the defaults, and none for the sort order", () => {
    expect(activeChips(defaultFilters)).toEqual([]);
    expect(activeChips(f({ sort: "price-asc" }))).toEqual([]);
  });

  it("has one chip per active filter, labelled as the visitor reads it", () => {
    const chips = activeChips(f({ category: "saloon", make: "BMW", fuel: "Diesel", priceMax: 75000, yearMin: 2018, kmMax: 40000 }));
    expect(chips.map((c) => [c.key, plain(c.label)])).toEqual([
      ["category", "Saloon & Estate"],
      ["make", "BMW"],
      ["fuel", "Diesel"],
      ["priceMax", "Up to 75 000 €"],
      ["yearMin", "2018 or newer"],
      ["kmMax", "Under 40 000 km"],
    ]);
  });
});
