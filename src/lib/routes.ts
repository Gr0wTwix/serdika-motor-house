/**
 * The site's addresses. Pages are selected by query string (see router.ts):
 *   /                    home
 *   /?page=inventory     inventory
 *   /?page=sell          sell or trade
 *   /?vehicle=<slug>     vehicle detail
 * This file does not touch the browser, so the build can use it too (sitemap).
 */
export const INVENTORY_HREF = "/?page=inventory";
export const SELL_HREF = "/?page=sell";
export const vehicleHref = (slug: string) => `/?vehicle=${encodeURIComponent(slug)}`;

/**
 * The one address a page should be known by, for the canonical link and the sitemap.
 * Filters, sort order and unknown parameters are dropped: a filtered inventory is still the inventory.
 * Returns null for a car that is not listed, which has no address worth indexing.
 */
export function canonicalPath(search: string, isVehicle: (slug: string) => boolean): string | null {
  const params = new URLSearchParams(search);
  const vehicle = params.get("vehicle");
  if (vehicle) return isVehicle(vehicle) ? vehicleHref(vehicle) : null;
  const page = params.get("page");
  if (page === "inventory") return INVENTORY_HREF;
  if (page === "sell") return SELL_HREF;
  return "/";
}
