import { defineConfig } from "@playwright/test";

export default defineConfig({
  testMatch: "**/tests/*.spec.js",
  use: {
    baseURL: "http://127.0.0.1:4197",
    channel: process.platform === "win32" ? "msedge" : undefined,
    viewport: { width: 360, height: 800 },
    isMobile: true, hasTouch: true
  },
  webServer: {
    timeout: 600000,
    command: "npm run preview -- --host 127.0.0.1 --port 4197 --strictPort",
    url: "http://127.0.0.1:4197"
  }
});
