import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { wareki } from "../src/index.ts";

/**
 * Lean の参照実装 (`lean/Wareki/Basic.lean` の `render`) が生成したテストベクタ。
 * `pnpm proof:vectors` で再生成する。
 */
const vectors: [date: string, expected: string][] = JSON.parse(
  readFileSync(new URL("../lean/vectors.json", import.meta.url), "utf8"),
);

describe("conformance with the Lean specification", () => {
  test("vectors are present", () => {
    expect(vectors.length).toBeGreaterThan(1000);
  });

  test.each(vectors)("%s -> %s", (date, expected) => {
    expect(String(wareki(date))).toBe(expected);
  });
});
