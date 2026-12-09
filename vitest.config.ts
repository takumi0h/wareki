import { defineConfig, type ViteUserConfig } from "vitest/config";

/** Every test runs in each of these time zones (UTC±0, east, west and the extremes ±14/−11) */
const TIME_ZONES = [
  "UTC",
  "Asia/Tokyo",
  "America/Los_Angeles",
  "Pacific/Kiritimati",
  "Pacific/Pago_Pago",
];

const config: ViteUserConfig = defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Child processes, so that each project's TZ takes effect
    pool: "forks",
    projects: TIME_ZONES.map((tz) => ({
      extends: true,
      test: { name: `TZ=${tz}`, env: { TZ: tz } },
    })),
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.ts"],
      thresholds: { 100: true },
    },
  },
});

export default config;
