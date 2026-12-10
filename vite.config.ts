import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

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
  plugins: [react(), tailwindcss(), hashedAssetsOnly()],
  server: { port: 5183, strictPort: true },
  preview: { port: 5184, strictPort: true },
  // Unit tests cover pure logic, markup and config files, so they run in plain Node.
  test: { environment: "node", include: ["tests/**/*.test.{ts,tsx}"] },
});
