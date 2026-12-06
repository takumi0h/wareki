import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  outDir: "lib",
  platform: "neutral",
  target: "es2022",
  dts: true,
  sourcemap: true,
  publint: true,
  attw: { profile: "esm-only", level: "error" },
});

export default config;
