import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "~": path.resolve(import.meta.dirname, "./convex"),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: [
        "favicon.svg",
        "apple-touch-icon.png",
        "safari-pinned-tab.svg",
        "icon-192.png",
        "icon-512.png",
      ],
      manifest: false,
      workbox: {
        navigateFallback: "/index.html",
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2,webmanifest}"],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // Inline the host list: Workbox serializes this function into sw.js.
            urlPattern: ({ url }) =>
              [
                "convex.cloud",
                "convex.site",
                "github.com",
                "githubusercontent.com",
                "nr-data.net",
                "newrelic.com",
                "js-agent.newrelic.com",
                "vercel-insights.com",
                "vercel-analytics.com",
              ].some(
                (host) =>
                  url.hostname === host || url.hostname.endsWith(`.${host}`),
              ),
            handler: "NetworkOnly",
          },
        ],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  test: {
    // Playwright specs live under e2e/; Vitest must not load them (same *.spec.ts pattern).
    exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**"],
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      reporter: ["text", "html", "lcov", "json-summary"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "**/*.d.ts",
        "**/*.test.{ts,tsx}",
        "**/*.spec.{ts,tsx}",
        "**/node_modules/**",
        "**/dist/**",
        "convex/**",
        "coverage/**",
      ],
    },
  },
});
