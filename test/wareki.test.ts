import { describe, expect, test } from "vitest";
import defaultExport, {
  type DateInput,
  ERAS,
  findEra,
  type Options,
  toCalendarDate,
  toWarekiParts,
  wareki,
  type WarekiResult,
} from "../src/index.ts";

describe("wareki", () => {
  test("returns era year", () => {
    expect(wareki("2018-01-01")).toBe("平成30");
    expect(wareki("2018/01/01")).toBe("平成30");
    expect(wareki("2018-1-1")).toBe("平成30");
    expect(wareki("2018/01/1")).toBe("平成30");
    expect(wareki(new Date(2018, 0, 1).getTime())).toBe("平成30");
  });

  test.each([
    ["1868-01-24", 1868],
    ["1868-01-25", "明治元"],
    ["1912-07-29", "明治45"],
    ["1912-07-30", "大正元"],
    ["1926-12-24", "大正15"],
    ["1926-12-25", "昭和元"],
    ["1989-01-07", "昭和64"],
    ["1989-01-08", "平成元"],
    ["2019-04-30", "平成31"],
    ["2019-05-01", "令和元"],
    ["2020-01-01", "令和2"],
  ])("era boundary %s -> %s", (input, expected) => {
    expect(wareki(input)).toBe(expected);
  });

  test("timestamps are interpreted in local time", () => {
    expect(wareki(new Date(1970, 0, 1).getTime())).toBe("昭和45");
    expect(wareki(new Date(2019, 3, 30, 23, 59, 59))).toBe("平成31");
    expect(wareki(new Date(2019, 4, 1, 0, 0, 0))).toBe("令和元");
  });

  test.each([
    ["2019-02-28", "平成31"],
    ["2019-02-29", NaN],
    ["2020-02-29", "令和2"],
    ["1900-02-29", NaN],
    ["2000-02-29", "平成12"],
    ["2019-04-30", "平成31"],
    ["2019-04-31", NaN],
    ["2019-12-31", "令和元"],
    ["2019-12-32", NaN],
    ["2019-00-10", NaN],
    ["2019-13-01", NaN],
    ["x2019-05-01", NaN],
    ["2019-05-01x", NaN],
  ])("only dates that exist: %s -> %s", (input, expected) => {
    expect(wareki(input)).toBe(expected);
  });

  test("plain objects must be dates that exist", () => {
    expect(wareki({ year: 2019, month: 2, day: 29 })).toBe(NaN);
    expect(wareki({ year: 2020, month: 2, day: 29 })).toBe("令和2");
    expect(wareki({ year: 2019, month: 6, day: 31 })).toBe(NaN);
    expect(wareki({ year: 2019, month: 7, day: 31 })).toBe("令和元");
  });

  test("invalid date returns NaN", () => {
    expect(wareki("invalid")).toBe(NaN);
    expect(wareki("20180101")).toBe(NaN);
    expect(wareki("2018年1月1日")).toBe(NaN);
    expect(wareki("")).toBe(NaN);
    expect(wareki(new Date(NaN))).toBe(NaN);
  });

  test("with unit option", () => {
    expect(wareki("1868-01-24", { unit: true })).toBe("1868年");
    expect(wareki("1868-01-24", { unit: false })).toBe(1868);
    expect(wareki("2018-01-01", { unit: true })).toBe("平成30年");
    expect(wareki("2019-05-01", { unit: true })).toBe("令和元年");
    expect(wareki("2018-01-01", { unit: false })).toBe("平成30");
    expect(wareki("2018-01-01", {})).toBe("平成30");
    expect(wareki("2018-01-01", { unit: undefined })).toBe("平成30");
  });

  test("current date when no argument", () => {
    expect(wareki()).toMatch(/^令和\d+$/);
    expect(wareki(undefined)).toMatch(/^令和\d+$/);
  });

  test("Date object input", () => {
    expect(wareki(new Date(2019, 4, 1))).toBe("令和元");
    expect(wareki(new Date(2018, 0, 1))).toBe("平成30");
  });

  test("far past and future", () => {
    expect(wareki("2030-01-01")).toBe("令和12");
    expect(wareki("2100-01-01")).toBe("令和82");
    expect(wareki("1800-01-01")).toBe(1800);
    expect(wareki("1000-01-01")).toBe(1000);
  });

  test("named and default exports are the same function", () => {
    expect(defaultExport).toBe(wareki);
  });

  test("exported types", () => {
    const opts: Options = { unit: true };
    const input: DateInput = "2018-01-01";
    const result: WarekiResult = wareki(input, opts);
    expect(result).toBe("平成30年");
  });
});

describe("toCalendarDate", () => {
  test("date-only ISO strings are taken literally", () => {
    expect(toCalendarDate("2019-05-01")).toEqual({ year: 2019, month: 5, day: 1 });
  });

  test("other inputs use local time", () => {
    expect(toCalendarDate(new Date(2019, 4, 1, 23, 59))).toEqual({ year: 2019, month: 5, day: 1 });
    expect(toCalendarDate("2019/05/01")).toEqual({ year: 2019, month: 5, day: 1 });
  });

  test("invalid input", () => {
    expect(toCalendarDate("invalid")).toBeUndefined();
  });
});

describe("findEra / toWarekiParts", () => {
  test("ERAS is sorted newest first and immutable", () => {
    const keys = ERAS.map(({ start }) => start.year * 10000 + start.month * 100 + start.day);
    expect(keys.every((key, i) => i === 0 || (keys[i - 1] ?? 0) > key)).toBe(true);
    expect(Object.isFrozen(ERAS)).toBe(true);
    expect(ERAS.every((era) => Object.isFrozen(era) && Object.isFrozen(era.start))).toBe(true);
  });

  test("ERAS contents", () => {
    expect(ERAS.map(({ code, name, start }) => [code, name, start])).toEqual([
      ["reiwa", "令和", { year: 2019, month: 5, day: 1 }],
      ["heisei", "平成", { year: 1989, month: 1, day: 8 }],
      ["showa", "昭和", { year: 1926, month: 12, day: 25 }],
      ["taisho", "大正", { year: 1912, month: 7, day: 30 }],
      ["meiji", "明治", { year: 1868, month: 1, day: 25 }],
    ]);
  });

  test("findEra", () => {
    expect(findEra({ year: 1989, month: 1, day: 7 })?.code).toBe("showa");
    expect(findEra({ year: 1989, month: 1, day: 8 })?.code).toBe("heisei");
    expect(findEra({ year: 1868, month: 1, day: 24 })).toBeUndefined();
  });

  test("toWarekiParts", () => {
    expect(toWarekiParts("2019-05-01")).toMatchObject({ era: { code: "reiwa" }, year: 1 });
    expect(toWarekiParts("2018-01-01")).toMatchObject({ era: { name: "平成" }, year: 30 });
    expect(toWarekiParts("1868-01-24")).toBeUndefined();
    expect(toWarekiParts("invalid")).toBeUndefined();
  });
});
