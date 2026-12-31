import { describe, expect, test } from "vitest";
import defaultExport, {
  ERAS,
  fromWareki,
  toWarekiParts,
  toWarekiYears,
  toWareki,
} from "../src/index.ts";
import * as api from "../src/index.ts";

describe("toWareki", () => {
  test("returns era year", () => {
    expect(toWareki("2018-01-01")).toBe("平成30");
    expect(toWareki("2018/01/01")).toBe("平成30");
    expect(toWareki("2018-1-1")).toBe("平成30");
    expect(toWareki("2018/01/1")).toBe("平成30");
    expect(toWareki(new Date(2018, 0, 1).getTime())).toBe("平成30");
  });

  test.each([
    ["1868-01-24", "1868"],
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
    expect(toWareki(input)).toBe(expected);
  });

  test.each([
    ["2019-02-29", undefined],
    ["2020-02-29", "令和2"],
    ["1900-02-29", undefined],
    ["2000-02-29", "平成12"],
    ["2019-04-31", undefined],
    ["2019-12-32", undefined],
    ["2019-00-10", undefined],
    ["2019-13-01", undefined],
    ["x2019-05-01", undefined],
    ["2019-05-01x", undefined],
  ])("only dates that exist: %s -> %s", (input, expected) => {
    expect(toWareki(input)).toBe(expected);
  });

  test("invalid date returns undefined", () => {
    expect(toWareki("invalid")).toBeUndefined();
    expect(toWareki("20180101")).toBeUndefined();
    expect(toWareki("2018年1月1日")).toBeUndefined();
    expect(toWareki("")).toBeUndefined();
    expect(toWareki(new Date(NaN))).toBeUndefined();
  });

  test("with unit option", () => {
    expect(toWareki("1868-01-24", { unit: true })).toBe("1868年");
    expect(toWareki("1868-01-24", { unit: false })).toBe("1868");
    expect(toWareki("2018-01-01", { unit: true })).toBe("平成30年");
    expect(toWareki("2019-05-01", { unit: true })).toBe("令和元年");
    expect(toWareki("2018-01-01", { unit: false })).toBe("平成30");
    expect(toWareki("2018-01-01", {})).toBe("平成30");
    expect(toWareki("2018-01-01", { unit: undefined })).toBe("平成30");
  });

  test.each([
    ["2019-05-01", "令和元年5月1日", "R1.5.1", "R01/05/01"],
    ["2019-04-30", "平成31年4月30日", "H31.4.30", "H31/04/30"],
    ["1989-01-07", "昭和64年1月7日", "S64.1.7", "S64/01/07"],
    ["1926-12-24", "大正15年12月24日", "T15.12.24", "T15/12/24"],
    ["1912-07-29", "明治45年7月29日", "M45.7.29", "M45/07/29"],
    ["1868-01-24", "1868年1月24日", "1868.1.24", "1868/01/24"],
    ["invalid", undefined, undefined, undefined],
  ])("date format and patterns: %s", (input, date, short, padded) => {
    expect(toWareki(input, { format: "date" })).toBe(date);
    expect(toWareki(input, { format: "date", unit: true })).toBe(date);
    expect(toWareki(input, { format: "GGGGGy.M.d" })).toBe(short);
    expect(toWareki(input, { format: "GGGGGyy/MM/dd" })).toBe(padded);
  });

  test.each([
    ["Gyo", "令和元年"],
    ["G GG GGG GGGG GGGGG", "令和 令和 令和 令和 R"],
    ["Gy年M月d日", "令和1年5月1日"],
    ["GGGGGG yyy MMM ddd", "GGGGGG yyy MMM ddd"],
    ["m D e Y ({[$&", "m D e Y ({[$&"],
    ["'Gy' y", "Gy 1"],
    ["y''d", "1'1"],
    ["'M''d' d", "M'd 1"],
    ["y 'M", "1 '5"],
    ["", ""],
  ])("pattern %s", (format, expected) => {
    expect(toWareki("2019-05-01", { format })).toBe(expected);
    expect(toWareki("2019-05-01", { format, unit: true })).toBe(expected);
  });

  test("yo is a number after the first year and before Meiji", () => {
    expect(toWareki("2020-05-01", { format: "Gyo" })).toBe("令和2年");
    expect(toWareki("1868-01-24", { format: "Gyo" })).toBe("1868年");
    expect(toWareki("0001-01-01", { format: "Gyo" })).toBe("1年");
  });

  test("the default format is year", () => {
    expect(toWareki("2018-01-01", { format: "year" })).toBe("平成30");
    expect(toWareki("2018-01-01", { format: "year", unit: true })).toBe("平成30年");
  });

  test("current date when no argument", () => {
    expect(toWareki()).toMatch(/^令和\d+$/);
    expect(toWareki(undefined)).toMatch(/^令和\d+$/);
  });

  test("far past and future", () => {
    expect(toWareki("2030-01-01")).toBe("令和12");
    expect(toWareki("2100-01-01")).toBe("令和82");
    expect(toWareki("1800-01-01")).toBe("1800");
    expect(toWareki("1000-01-01")).toBe("1000");
  });

  test("wareki and the default export are aliases of toWareki", () => {
    expect(api.wareki).toBe(toWareki);
    expect(defaultExport).toBe(toWareki);
  });

  test("public runtime API", () => {
    expect(new Set(Object.keys(api))).toEqual(
      new Set([
        "ERAS",
        "default",
        "fromWareki",
        "toWareki",
        "toWarekiParts",
        "toWarekiYears",
        "wareki",
      ]),
    );
  });
});

describe("ERAS", () => {
  test("is immutable", () => {
    expect(Object.isFrozen(ERAS)).toBe(true);
    expect(ERAS.every((era) => Object.isFrozen(era) && Object.isFrozen(era.start))).toBe(true);
  });

  test("lists every era since Meiji, newest first", () => {
    expect(ERAS.map(({ code, name, start }) => [code, name, start])).toEqual([
      ["reiwa", "令和", { year: 2019, month: 5, day: 1 }],
      ["heisei", "平成", { year: 1989, month: 1, day: 8 }],
      ["showa", "昭和", { year: 1926, month: 12, day: 25 }],
      ["taisho", "大正", { year: 1912, month: 7, day: 30 }],
      ["meiji", "明治", { year: 1868, month: 1, day: 25 }],
    ]);
  });
});

test("toWarekiParts", () => {
  expect(toWarekiParts("2019-05-01")).toMatchObject({ era: { code: "reiwa" }, year: 1 });
  expect(toWarekiParts("2018-01-01")).toMatchObject({ era: { name: "平成" }, year: 30 });
  expect(toWarekiParts("1868-01-24")).toBeUndefined();
  expect(toWarekiParts("invalid")).toBeUndefined();
});

describe("fromWareki", () => {
  test.each([
    ["令和元", 2019],
    ["令和元年", 2019],
    ["令和1年", 2019],
    ["平成30", 2018],
    ["平成31年", 2019],
    ["昭和64年", 1989],
    ["大正15年", 1926],
    ["明治元年", 1868],
    ["平成３０年", 2018],
    ["㍻30年", 2018],
  ])("year: %s -> %i", (text, year) => {
    expect(fromWareki(text)).toEqual({ year });
  });

  test.each([
    ["令和元年5月1日", { year: 2019, month: 5, day: 1 }],
    ["平成31年4月30日", { year: 2019, month: 4, day: 30 }],
    ["昭和64年1月7日", { year: 1989, month: 1, day: 7 }],
    ["平成元年01月08日", { year: 1989, month: 1, day: 8 }],
    ["昭和元年12月25日", { year: 1926, month: 12, day: 25 }],
    ["令和２年２月２９日", { year: 2020, month: 2, day: 29 }],
  ])("date: %s", (text, date) => {
    expect(fromWareki(text)).toEqual(date);
  });

  test.each(["平成0年", "平成32年", "昭和65年", "大正16年", "明治46年", `令和${"9".repeat(20)}年`])(
    "the era has no such year: %s",
    (text) => {
      expect(fromWareki(text)).toBeUndefined();
    },
  );

  test.each([
    "令和元年4月30日",
    "平成31年5月1日",
    "明治元年1月24日",
    "平成31年2月29日",
    "令和2年13月1日",
  ])("the era has no such day: %s", (text) => {
    expect(fromWareki(text)).toBeUndefined();
  });

  test.each([
    "",
    "2019",
    "1868",
    "令和",
    "令和年",
    "慶応3年",
    "令和元年5",
    "令和元年5月1日1",
    "A1",
    "r1.5.1",
    "R",
    "R1.",
    "R1.5/1",
    "R1.5.1.1",
    "R1.005",
    "R1.5.001",
    "R1,5,1",
    "令和元年5月1",
    "令和元5月1日",
    "令和元年元月1日",
    "令和元年005月1日",
    "令和元年5月001日",
    "令和-1年",
    "令和1.5年",
    "x令和元年",
    "令和元年x",
  ])("not an era year or date: %j", (text) => {
    expect(fromWareki(text)).toBeUndefined();
  });

  test("as: date returns local midnight", () => {
    const date = fromWareki("令和元年5月1日", { as: "date" });
    expect(date).toEqual(new Date(2019, 4, 1));
    expect(toWareki(date)).toBe("令和元");
  });

  test.each(["平成30年", "平成31年5月1日", "invalid"])("as: date has no result for %s", (text) => {
    expect(fromWareki(text, { as: "date" })).toBeUndefined();
  });
});

describe("fromWareki: months and era letters", () => {
  test.each([
    ["令和元年5月", { year: 2019, month: 5 }],
    ["平成31年4月", { year: 2019, month: 4 }],
    ["平成元年1月", { year: 1989, month: 1 }],
    ["昭和64年1月", { year: 1989, month: 1 }],
    ["R1.5", { year: 2019, month: 5 }],
    ["R1", { year: 2019 }],
    ["R12.5.1", { year: 2030, month: 5, day: 1 }],
    ["R1.5.1", { year: 2019, month: 5, day: 1 }],
    ["H30/01/08", { year: 2018, month: 1, day: 8 }],
    ["S64-1-7", { year: 1989, month: 1, day: 7 }],
    ["T15年12月24日", { year: 1926, month: 12, day: 24 }],
    ["M元年", { year: 1868 }],
    ["Ｈ３０．１．８", { year: 2018, month: 1, day: 8 }],
    ["令和1.5.1", { year: 2019, month: 5, day: 1 }],
  ])("%s", (text, expected) => {
    expect(fromWareki(text)).toStrictEqual(expected);
  });

  test.each(["令和元年4月", "平成31年5月", "昭和64年2月", "令和2年13月", "R1.0", "S65", "H31.5.1"])(
    "the era has no such period: %s",
    (text) => {
      expect(fromWareki(text)).toBeUndefined();
    },
  );

  test("a month has no Date", () => {
    expect(fromWareki("令和元年5月", { as: "date" })).toBeUndefined();
  });
});

describe("toWarekiYears", () => {
  test.each([
    [1867, []],
    [1868, ["明治元"]],
    [1912, ["明治45", "大正元"]],
    [1926, ["大正15", "昭和元"]],
    [1989, ["昭和64", "平成元"]],
    [2018, ["平成30"]],
    [2019, ["平成31", "令和元"]],
    [2019.5, []],
    [Number.NaN, []],
  ])("%d", (year, expected) => {
    expect(toWarekiYears(year)).toEqual(expected);
  });

  test("with unit", () => {
    expect(toWarekiYears(2019, { unit: true })).toEqual(["平成31年", "令和元年"]);
  });
});
