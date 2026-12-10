import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5183, strictPort: true },
  preview: { port: 5184, strictPort: true },
  // Unit tests cover pure logic and config files only, so they run in plain Node.
  test: { environment: "node", include: ["tests/**/*.test.{ts,tsx}"] },
});
