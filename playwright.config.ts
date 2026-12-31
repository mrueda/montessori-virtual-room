import { defineConfig, devices } from "@playwright/test";
import { readFileSync } from "node:fs";

// Test the exact build, including its Pages subpath, rather than a dev-server fallback.
const html = readFileSync("dist/index.html", "utf8");
const entry = html.match(/src="([^"]*\/assets\/[^"]+\.js)"/)?.[1];
if (!entry || !entry.startsWith("/")) {
  throw new Error("Build the application before running browser tests.");
}
const basePath = `${entry.split("/assets/")[0]}/`;
const baseURL = process.env.APP_URL ?? `http://127.0.0.1:4173${basePath}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 45_000,
  globalTimeout: 30 * 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    reducedMotion: "reduce",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
  // SwiftShader renders on the CPU. Keep the CSS viewports and touch input
  // while limiting the number of pixels drawn for these interaction tests.
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        deviceScaleFactor: 0.5,
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "tablet",
      use: {
        ...devices["iPad Mini"],
        browserName: "chromium",
        deviceScaleFactor: 0.5,
      },
    },
    {
      name: "phone",
      use: {
        ...devices["Pixel 7"],
        deviceScaleFactor: 0.5,
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  webServer: process.env.APP_URL
    ? undefined
    : {
        command: `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base=${basePath}`,
        url: baseURL,
        reuseExistingServer: false,
      },
});
