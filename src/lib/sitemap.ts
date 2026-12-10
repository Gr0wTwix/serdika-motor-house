import { INVENTORY_HREF, SELL_HREF, vehicleHref } from "./routes";

/** Every indexable page: home, inventory, sell or trade, and one per car. */
export const sitemapPaths = (vehicleSlugs: string[]) => ["/", INVENTORY_HREF, SELL_HREF, ...vehicleSlugs.map(vehicleHref)];

const xmlEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** sitemap.xml for the given origin (no trailing slash). Written at build time by vite.config.ts. */
export function buildSitemap(origin: string, vehicleSlugs: string[]): string {
  const urls = sitemapPaths(vehicleSlugs).map((path) => `  <url><loc>${xmlEscape(origin + path)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}
