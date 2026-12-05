import { defineConfig, type ViteUserConfig } from "vitest/config";

/** Every test runs in each of these time zones (UTC±0, east, west and the extremes ±14/−11) */
const TIME_ZONES = [
  "UTC",
  "Asia/Tokyo",
  "America/Los_Angeles",
  "Pacific/Kiritimati",
  "Pacific/Pago_Pago",
];

/** Stryker runs the tests against instrumented sources, which do not type-check (no "types" project) */
const underStryker = process.env.STRYKER_MUTATOR_WORKER !== undefined;

const config: ViteUserConfig = defineConfig({
  test: {
    // Child processes, so that each project's TZ takes effect
    pool: "forks",
    // Under Stryker, the process-wide TZ set in stryker.config.mjs is used instead
    ...(underStryker
      ? { include: ["test/**/*.test.ts"] }
      : {
          projects: [
            ...TIME_ZONES.map((tz) => ({
              extends: true,
              test: { name: `TZ=${tz}`, include: ["test/**/*.test.ts"], env: { TZ: tz } },
            })),
            {
              extends: true,
              test: {
                name: "types",
                include: [],
                typecheck: { enabled: true, only: true, include: ["test/**/*.test-d.ts"] },
              },
            },
          ],
        }),
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.ts"],
      thresholds: { 100: true },
    },
  },
});

export default config;
