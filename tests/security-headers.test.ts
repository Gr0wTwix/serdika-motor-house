// The site's security and cache headers (vercel.json), and the rules in the page code that keep
// the strict Content Security Policy possible: no inline scripts or styles, no third-party hosts.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const dir = (path: string) => new URL(path, root).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const files = (d: string): string[] =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

interface Rule { source: string; headers: { key: string; value: string }[] }
const cfg = JSON.parse(read("vercel.json")) as { headers: Rule[] };
const rule = (source: string) => cfg.headers.find((r) => r.source === source);
const all = new Map((rule("/(.*)")?.headers ?? []).map((x) => [x.key.toLowerCase(), x.value]));
const csp = Object.fromEntries(
  (all.get("content-security-policy") ?? "")
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const [k, ...v] = d.split(/\s+/);
      return [k, v];
    }),
) as Record<string, string[]>;

describe("vercel.json: security headers on every path", () => {
  it("forbids framing, sniffing and needless browser features", () => {
    expect(all.get("x-frame-options")).toBe("DENY");
    expect(all.get("x-content-type-options")).toBe("nosniff");
    expect(all.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(all.get("cross-origin-opener-policy")).toBe("same-origin");
    for (const feature of ["camera", "microphone", "geolocation", "payment", "usb", "interest-cohort", "browsing-topics"])
      expect(all.get("permissions-policy")).toContain(`${feature}=()`);
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("runs only its own scripts and styles, with no inline or eval exceptions", () => {
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["script-src"]).toEqual(["'self'"]);
    expect(csp["style-src"]).toEqual(["'self'"]);
    expect(csp["connect-src"]).toEqual(["'self'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["base-uri"]).toEqual(["'self'"]);
    expect(csp["form-action"]).toEqual(["'self'"]);
    for (const [k, v] of Object.entries(csp)) expect(v.join(" "), k).not.toMatch(/unsafe-inline|unsafe-eval|http:|\*/);
  });

  it("loads fonts only from the site itself and photos only from Unsplash", () => {
    expect(csp["font-src"]).toEqual(["'self'"]);
    expect(csp["img-src"]).toEqual(["'self'", "data:", "https://images.unsplash.com"]);
    expect(JSON.stringify(cfg)).not.toMatch(/googleapis|gstatic/);
  });
});

describe("vercel.json: caching", () => {
  it("caches fingerprinted build files for a year, and nothing else", () => {
    const cached = cfg.headers.filter((r) => r.headers.some((h) => h.key.toLowerCase() === "cache-control"));
    expect(cached.map((r) => r.source)).toEqual(["/assets/(.*)"]);
    expect(cached[0]!.headers).toEqual([{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]);
  });

  it("keeps files with fixed names out of /assets (they would be stuck in caches for a year)", () => {
    // Vite writes its hashed files to dist/assets; anything in public/ keeps its name.
    expect(existsSync(new URL("public/assets", root))).toBe(false);
    const longCache = new RegExp(`^${rule("/assets/(.*)")!.source}$`);
    for (const f of files(dir("public"))) {
      const served = "/" + f.slice(dir("public").length).replace(/\\/g, "/").replace(/^\//, "");
      expect(longCache.test(served), served).toBe(false);
    }
  });
});

describe("the page code", () => {
  const pages = ["index.html", "404.html"];

  it.each(pages)("%s has no inline scripts, inline styles or event handlers", (page) => {
    const html = read(page);
    expect(html).not.toMatch(/<script(?![^>]*\bsrc="\/)/); // only scripts from the site itself
    expect(html).not.toMatch(/<style[\s>]/);
    expect(html).not.toMatch(/\sstyle\s*=/);
    expect(html).not.toMatch(/\son[a-z]+\s*=\s*["']/);
  });

  it.each(pages)("%s loads nothing from a host the policy does not allow", (page) => {
    const hosts = [...read(page).matchAll(/<(?:link|script|img|source|iframe)\b[^>]*?\b(?:href|src|imagesrcset)="(https?:\/\/[^/"\s]+)/g)].map((m) => m[1]);
    for (const host of hosts) expect(host).toBe("https://images.unsplash.com");
  });

  it("does not mention Google Fonts anywhere (fonts are bundled)", () => {
    const sources = [...files(dir("src")), ...files(dir("public")), dir("index.html"), dir("404.html")].filter((f) => /\.(tsx?|css|html|txt|svg|json)$/.test(f));
    for (const f of sources) expect(readFileSync(f, "utf8"), f).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  });

  it("declares both typefaces from files in the bundle", () => {
    const css = read("src/index.css");
    const faces = [...css.matchAll(/@font-face\s*{[^}]*}/g)].map((m) => m[0]);
    expect(faces.map((f) => /font-family:\s*"([^"]+)"/.exec(f)?.[1]).sort()).toEqual(["Inter Tight", "Manrope"]);
    for (const face of faces) {
      expect(face).toMatch(/url\("@fontsource-variable\/[a-z-]+\/files\/[a-z-]+-latin-wght-normal\.woff2"\)/);
      expect(face).toMatch(/font-display:\s*swap/);
      expect(face).not.toMatch(/https?:/);
    }
  });

  it("never writes raw HTML or evaluates strings", () => {
    for (const f of files(dir("src")).filter((x) => /\.tsx?$/.test(x)))
      expect(readFileSync(f, "utf8"), f).not.toMatch(/dangerouslySetInnerHTML|\.innerHTML\b|\beval\(|new Function\(/);
  });
});
