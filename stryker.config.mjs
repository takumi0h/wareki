// @ts-check
// The Vitest runner runs tests in-process, where a per-project TZ does not take effect. Run every
// mutant in one time zone west of UTC instead, so that mixing up UTC and local dates is detected.
// Child processes inherit this.
process.env.TZ = "America/Los_Angeles";

/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
const config = {
  testRunner: "vitest",
  plugins: ["@stryker-mutator/vitest-runner"],
  mutate: ["src/**/*.ts"],
  coverageAnalysis: "perTest",
  reporters: ["clear-text", "progress", "html"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  thresholds: { high: 100, low: 95, break: 100 },
  tempDirName: ".stryker-tmp",
  // Stryker rewrites the tsconfig with the TypeScript JS API, which TypeScript 7 no longer has.
  // That rewrite is only needed for project references, so point it at a file that does not exist.
  tsconfigFile: "tsconfig.stryker-skip.json",
};

export default config;
