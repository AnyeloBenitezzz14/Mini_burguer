import path from "node:path"
import { defineConfig } from "vitest/config"

// Tests run without the Figma Make plugins of vite.config.ts (they only matter in the dev server and the build)
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { include: ["src/**/*.test.{ts,tsx}"], environment: "node" },
})
