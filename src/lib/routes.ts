/**
 * The site's addresses. Pages are selected by query string (see router.ts):
 *   /                    home
 *   /?page=inventory     inventory
 *   /?page=sell          sell or trade
 *   /?vehicle=<slug>     vehicle detail
 *   /?page=saved         cars the visitor saved (kept in their browser)
 *   /?page=compare&cars=<slug>,<slug>   side-by-side comparison of two or three cars
 * This file does not touch the browser, so the build can use it too (sitemap).
 */
export const INVENTORY_HREF = "/?page=inventory";
export const SELL_HREF = "/?page=sell";
export const vehicleHref = (slug: string) => `/?vehicle=${encodeURIComponent(slug)}`;
export const SAVED_HREF = "/?page=saved";

/** Most cars that can be compared at once: three columns still fit a phone with sideways scroll. */
export const COMPARE_MAX = 3;
export const compareHref = (slugs: readonly string[]) =>
  slugs.length ? `/?page=compare&cars=${slugs.map(encodeURIComponent).join(",")}` : "/?page=compare";

/** The cars named in a compare address: known cars only, no repeats, at most COMPARE_MAX. */
export function parseCompare(search: string, isVehicle: (slug: string) => boolean): string[] {
  const cars: string[] = [];
  for (const part of (new URLSearchParams(search).get("cars") ?? "").split(",")) {
    const slug = part.trim();
    if (slug && isVehicle(slug) && !cars.includes(slug) && cars.length < COMPARE_MAX) cars.push(slug);
  }
  return cars;
}

/**
 * The one address a page should be known by, for the canonical link and the sitemap.
 * Filters, sort order and unknown parameters are dropped: a filtered inventory is still the inventory.
 * Returns null for pages that should not be indexed: a car that is not listed, and the saved and
 * compare pages, whose content belongs to one visitor.
 */
export function canonicalPath(search: string, isVehicle: (slug: string) => boolean): string | null {
  const params = new URLSearchParams(search);
  const vehicle = params.get("vehicle");
  if (vehicle) return isVehicle(vehicle) ? vehicleHref(vehicle) : null;
  const page = params.get("page");
  if (page === "inventory") return INVENTORY_HREF;
  if (page === "sell") return SELL_HREF;
  if (page === "saved" || page === "compare") return null;
  return "/";
}
