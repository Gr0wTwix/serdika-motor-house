// Sitemap, canonical URLs, robots.txt and link-preview tags.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { site } from "../src/data/site";
import { getVehicle, vehicles } from "../src/data/vehicles";
import { canonicalPath, INVENTORY_HREF, SELL_HREF, vehicleHref } from "../src/lib/routes";
import { buildSitemap, sitemapPaths } from "../src/lib/sitemap";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const isVehicle = (slug: string) => !!getVehicle(slug);
const meta = (html: string, key: string) =>
  new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]*)"`).exec(html)?.[1];

describe("canonicalPath", () => {
  it("is the page itself for the four kinds of page", () => {
    expect(canonicalPath("", isVehicle)).toBe("/");
    expect(canonicalPath("?page=inventory", isVehicle)).toBe(INVENTORY_HREF);
    expect(canonicalPath("?page=sell", isVehicle)).toBe(SELL_HREF);
    expect(canonicalPath("?vehicle=bmw-m3-2017", isVehicle)).toBe("/?vehicle=bmw-m3-2017");
  });

  it("drops filters, sort order and tracking parameters, so one page has one address", () => {
    expect(canonicalPath("?page=inventory&make=BMW&price=100000&sort=price-asc", isVehicle)).toBe(INVENTORY_HREF);
    expect(canonicalPath("?utm_source=newsletter", isVehicle)).toBe("/");
    expect(canonicalPath("?vehicle=bmw-m3-2017&ref=home", isVehicle)).toBe("/?vehicle=bmw-m3-2017");
    expect(canonicalPath("?page=unknown", isVehicle)).toBe("/");
  });

  it("has no canonical address for a car that is not listed", () => {
    expect(canonicalPath("?vehicle=sold-long-ago", isVehicle)).toBeNull();
  });
});

describe("sitemap", () => {
  const paths = sitemapPaths(vehicles.map((v) => v.slug));
  const xml = buildSitemap(site.url, vehicles.map((v) => v.slug));
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);

  it("lists home, inventory, sell and every car once", () => {
    expect(paths).toEqual(["/", INVENTORY_HREF, SELL_HREF, ...vehicles.map((v) => vehicleHref(v.slug))]);
    expect(new Set(paths).size).toBe(3 + vehicles.length);
  });

  it("lists only addresses that are their own canonical", () => {
    for (const path of paths) expect(canonicalPath(path.slice(1), isVehicle), path).toBe(path);
  });

  it("writes absolute https addresses on the site's own origin, as valid XML", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true);
    expect(xml.trimEnd().endsWith("</urlset>")).toBe(true);
    expect(locs).toEqual(paths.map((p) => site.url + p));
    for (const loc of locs) expect(loc).toMatch(/^https:\/\/[a-z0-9.-]+\/(\?[a-z]+=[a-z0-9-]+)?$/);
  });

  it("escapes characters that are special in XML", () => {
    const odd = buildSitemap("https://example.test", ["a&b", "<c>"]);
    expect(odd).toContain("<loc>https://example.test/?vehicle=a%26b</loc>");
    expect(odd).not.toMatch(/<loc>[^<]*[<&](?!amp;)[^<]*<\/loc>/);
  });
});

describe("robots.txt", () => {
  const robots = read("public/robots.txt");

  it("has one group for all crawlers, blocks nothing and points to the sitemap", () => {
    expect(robots.match(/^User-agent:/gim)).toHaveLength(1);
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).not.toMatch(/^Disallow: \/.*$/m);
    expect(robots).toMatch(new RegExp(`^Sitemap: ${site.url}/sitemap\\.xml$`, "m"));
  });
});

describe("index.html: link previews", () => {
  const html = read("index.html");

  it("has a 1200×630 preview image on the site's own address", () => {
    expect(meta(html, "og:image")).toBe(`${site.url}/og.png`);
    expect(meta(html, "og:image:width")).toBe("1200");
    expect(meta(html, "og:image:height")).toBe("630");
    expect(meta(html, "og:image:alt")).toBeTruthy();
    expect(meta(html, "twitter:card")).toBe("summary_large_image");
    expect(meta(html, "og:url")).toBe(`${site.url}/`);
  });

  it("ships that image as a real 1200×630 PNG", () => {
    expect(existsSync(new URL("public/og.png", root))).toBe(true);
    const png = readFileSync(new URL("public/og.png", root));
    expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it("leaves the canonical link to the router, which sets it per page", () => {
    // Every page is served from this one file, so a fixed canonical here would call each car page
    // a copy of the home page. src/lib/router.ts adds the tag for the page being shown.
    expect(html).not.toMatch(/rel="canonical"/);
  });
});

describe("404.html", () => {
  const html = read("404.html");

  it("is kept out of search results and links back into the site", () => {
    expect(html).toMatch(/<meta name="robots" content="noindex"/);
    expect(html).toMatch(/<a\b[^>]*href="\/"/);
    expect(html).toMatch(/<a\b[^>]*href="\/\?page=inventory"/);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
  });
});
