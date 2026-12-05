import { expect, test } from "vitest";
import { wareki } from "../src/index.ts";

// Runs once per time zone (see `TIME_ZONES` in vitest.config.ts)

test("runs in the configured time zone", () => {
  expect(process.env.TZ).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
});

test("date-only strings do not depend on the time zone", () => {
  expect(wareki("2019-04-30")).toBe("平成31");
  expect(wareki("2019-05-01")).toBe("令和元");
  expect(wareki("1989-01-07")).toBe("昭和64");
  expect(wareki("1989-01-08")).toBe("平成元");
});

test("extended-year date-only strings are also taken literally", () => {
  expect(wareki("+002019-04-30")).toBe("平成31");
  expect(wareki("+002019-05-01")).toBe("令和元");
});

test("date-time strings without an offset are local times", () => {
  expect(wareki("2019-04-30T23:30")).toBe("平成31");
  expect(wareki("2019-05-01T00:30")).toBe("令和元");
});

test("strings that the Date parser reads as local time", () => {
  expect(wareki(" 2019-05-01")).toBe("令和元");
  expect(wareki("Tue 2019-04-30")).toBe("平成31");
});

test("timestamps use the local date", () => {
  expect(wareki(new Date(2019, 3, 30, 23, 0).getTime())).toBe("平成31");
  expect(wareki(new Date(2019, 4, 1, 1, 0).getTime())).toBe("令和元");
});

test("local Date objects use their local date", () => {
  expect(wareki(new Date(2019, 3, 30, 23, 59, 59, 999))).toBe("平成31");
  expect(wareki(new Date(2019, 4, 1))).toBe("令和元");
});
