import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { site } from "./src/data/site";
import { vehicles } from "./src/data/vehicles";
import { buildSitemap } from "./src/lib/sitemap";

/** Writes dist/sitemap.xml from the inventory, so a new car is listed without editing a second file. */
function sitemap(): Plugin {
  return {
    name: "serdika:sitemap",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: buildSitemap(site.url, vehicles.map((v) => v.slug)) });
    },
  };
}

/**
 * vercel.json caches /assets/* for a year as "immutable". That is only safe while every file there
 * has a content hash in its name, so the build stops if one does not.
 */
function hashedAssetsOnly(): Plugin {
  return {
    name: "serdika:hashed-assets-only",
    apply: "build",
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (fileName.startsWith("assets/") && !/-[A-Za-z0-9_-]{8}\.[a-z0-9]+$/.test(fileName)) {
          this.error(`${fileName} has no content hash in its name but would be cached for a year (see vercel.json).`);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), sitemap(), hashedAssetsOnly()],
  server: { port: 5183, strictPort: true },
  preview: { port: 5184, strictPort: true },
  build: {
    // 404.html is a second, script-free page: Vercel serves it for unknown addresses.
    rollupOptions: { input: { main: "index.html", "not-found": "404.html" } },
  },
  // Unit tests cover pure logic, markup and config files, so they run in plain Node.
  test: { environment: "node", include: ["tests/**/*.test.{ts,tsx}"] },
});
