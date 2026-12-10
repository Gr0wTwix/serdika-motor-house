import type { Category, Fuel } from "../data/types";
import { categories, makes, vehicles } from "../data/vehicles";
import { formatKm, formatPrice } from "./format";

/** Inventory filters: reading them from the URL, writing them back, applying and describing them. */

export type SortKey = "featured" | "price-asc" | "price-desc" | "year-desc" | "km-asc";

export interface Filters {
  category: "all" | Category;
  make: string; // "" = any
  fuel: "" | Fuel;
  /** Maximum price in EUR; 0 = any */
  priceMax: number;
  /** Earliest model year; 0 = any */
  yearMin: number;
  /** Maximum mileage in km; 0 = any */
  kmMax: number;
  sort: SortKey;
}

export const defaultFilters: Filters = { category: "all", make: "", fuel: "", priceMax: 0, yearMin: 0, kmMax: 0, sort: "featured" };

const SORT_IDS: SortKey[] = ["featured", "price-asc", "price-desc", "year-desc", "km-asc"];
const CATEGORY_IDS = categories.map((c) => c.id);

/** Fuel types present in the inventory, in the order they first appear. */
export const fuels = Array.from(new Set(vehicles.map((v) => v.fuel)));

/** Reads filters from the inventory URL, e.g. /?page=inventory&make=BMW&price=100000 */
export function filtersFromSearch(search: string): Filters {
  const p = new URLSearchParams(search);
  const num = (k: string) => {
    const n = Number(p.get(k));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
  };
  const cat = p.get("type") ?? "all";
  const make = p.get("make") ?? "";
  const fuel = p.get("fuel") ?? "";
  const sort = (p.get("sort") ?? "featured") as SortKey;
  return {
    category: (CATEGORY_IDS as string[]).includes(cat) ? (cat as Filters["category"]) : "all",
    make: makes.includes(make) ? make : "",
    fuel: (fuels as string[]).includes(fuel) ? (fuel as Fuel) : "",
    priceMax: num("price"),
    yearMin: num("year"),
    kmMax: num("km"),
    sort: SORT_IDS.includes(sort) ? sort : "featured",
  };
}

/** Writes filters to an inventory query string; defaults are left out so URLs stay short. */
export function filtersToSearch(f: Filters): string {
  const p = new URLSearchParams({ page: "inventory" });
  if (f.category !== "all") p.set("type", f.category);
  if (f.make) p.set("make", f.make);
  if (f.fuel) p.set("fuel", f.fuel);
  if (f.priceMax) p.set("price", String(f.priceMax));
  if (f.yearMin) p.set("year", String(f.yearMin));
  if (f.kmMax) p.set("km", String(f.kmMax));
  if (f.sort !== "featured") p.set("sort", f.sort);
  return "?" + p.toString();
}

/** One removable chip per active filter. */
export function activeChips(f: Filters): { key: keyof Filters; label: string }[] {
  const chips: { key: keyof Filters; label: string }[] = [];
  if (f.category !== "all") chips.push({ key: "category", label: categories.find((c) => c.id === f.category)?.label ?? f.category });
  if (f.make) chips.push({ key: "make", label: f.make });
  if (f.fuel) chips.push({ key: "fuel", label: f.fuel });
  if (f.priceMax) chips.push({ key: "priceMax", label: `Up to ${formatPrice(f.priceMax)}` });
  if (f.yearMin) chips.push({ key: "yearMin", label: `${f.yearMin} or newer` });
  if (f.kmMax) chips.push({ key: "kmMax", label: `Under ${formatKm(f.kmMax)}` });
  return chips;
}

/** Turns the current filters into a ready-to-send "find me a car" request. */
export function describeSearch(f: Filters): string {
  const type = f.category === "suv" ? "SUV" : f.category === "sports" ? "sports car or GT" : f.category === "saloon" ? "saloon or estate" : f.make ? "" : "car";
  const fuel = f.fuel ? `${f.fuel === "Electric" ? "an electric" : `a ${f.fuel.toLowerCase()}`} ` : "a ";
  let text = `I'm looking for ${fuel}${f.make ? `${f.make} ` : ""}${type}`.trimEnd().replace(/^I'm looking for a (SUV|[aeiou])/i, "I'm looking for an $1");
  const extra = [
    f.priceMax && `with a budget of up to ${formatPrice(f.priceMax)}`,
    f.yearMin && `${f.yearMin} or newer`,
    f.kmMax && `under ${formatKm(f.kmMax)}`,
  ].filter(Boolean);
  if (extra.length) text += `, ${extra.join(", ")}`;
  return `${text}.`;
}

export function applyFilters(f: Filters) {
  const list = vehicles.filter(
    (v) =>
      (f.category === "all" || v.category === f.category) &&
      (!f.make || v.make === f.make) &&
      (!f.fuel || v.fuel === f.fuel) &&
      (!f.priceMax || v.price <= f.priceMax) &&
      (!f.yearMin || v.year >= f.yearMin) &&
      (!f.kmMax || v.mileageKm <= f.kmMax),
  );
  const sorted = [...list];
  switch (f.sort) {
    case "price-asc": sorted.sort((a, b) => a.price - b.price); break;
    case "price-desc": sorted.sort((a, b) => b.price - a.price); break;
    case "year-desc": sorted.sort((a, b) => b.year - a.year); break;
    case "km-asc": sorted.sort((a, b) => a.mileageKm - b.mileageKm); break;
    // Default: featured cars already lead the home page, so the full list opens with the rest of the stock.
    default: sorted.sort((a, b) => Number(!!a.featured) - Number(!!b.featured));
  }
  return sorted;
}
