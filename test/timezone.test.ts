import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { wareki } from "../src/index.ts";

// Era boundaries must not depend on the runtime time zone
describe.each([
  "UTC",
  "Asia/Tokyo",
  "America/Los_Angeles",
  "Pacific/Kiritimati",
  "Pacific/Pago_Pago",
])("TZ=%s", (tz) => {
  let original: string | undefined;
  beforeEach(() => {
    original = process.env.TZ;
    process.env.TZ = tz;
  });
  afterEach(() => {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });

  test("date-only strings", () => {
    expect(wareki("2019-04-30")).toBe("平成31");
    expect(wareki("2019-05-01")).toBe("令和元");
    expect(wareki("1989-01-07")).toBe("昭和64");
    expect(wareki("1989-01-08")).toBe("平成元");
  });

  test("local Date objects", () => {
    expect(wareki(new Date(2019, 3, 30, 23, 59, 59, 999))).toBe("平成31");
    expect(wareki(new Date(2019, 4, 1))).toBe("令和元");
  });
});
