import { expect, test } from "vitest";
import { toWareki } from "../src/index.ts";

// Runs once per time zone (see `TIME_ZONES` in vitest.config.ts)

test("runs in the configured time zone", () => {
  expect(process.env.TZ).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
});

test("extended-year date-only strings are taken literally", () => {
  expect(toWareki("+002019-04-30")).toBe("平成31");
  expect(toWareki("+002019-05-01")).toBe("令和元");
});

test("years and months are their first day", () => {
  expect(toWareki("2019")).toBe("平成31");
  expect(toWareki("2019-05")).toBe("令和元");
  expect(toWareki("2019-05", { format: "date" })).toBe("令和元年5月1日");
  expect(toWareki("+002019-05")).toBe("令和元");
  expect(toWareki("2019-13")).toBeUndefined();
});

test("date-time strings without an offset are local times", () => {
  expect(toWareki("2019-04-30T23:30")).toBe("平成31");
  expect(toWareki("2019-05-01T00:30")).toBe("令和元");
});

test("strings that the Date parser reads as local time", () => {
  expect(toWareki(" 2019-05-01")).toBe("令和元");
  expect(toWareki("Tue 2019-04-30")).toBe("平成31");
});

test("timestamps use the local date", () => {
  expect(toWareki(new Date(1970, 0, 1).getTime())).toBe("昭和45"); // 0 in UTC
  expect(toWareki(new Date(2019, 3, 30, 23, 0).getTime())).toBe("平成31");
  expect(toWareki(new Date(2019, 4, 1, 1, 0).getTime())).toBe("令和元");
});

test("local Date objects use their local date", () => {
  expect(toWareki(new Date(2019, 3, 30, 23, 59, 59, 999))).toBe("平成31");
  expect(toWareki(new Date(2019, 4, 1))).toBe("令和元");
});
