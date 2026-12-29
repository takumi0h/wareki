import { Temporal } from "temporal-polyfill/full";
import { describe, expect, test } from "vitest";
import { toCalendarDate } from "../src/calendar.ts";
import { fromWareki, toWareki } from "../src/index.ts";

describe("Temporal input", () => {
  test("Temporal.PlainDate", () => {
    expect(toWareki(Temporal.PlainDate.from("2019-04-30"))).toBe("平成31");
    expect(toWareki(Temporal.PlainDate.from("2019-05-01"))).toBe("令和元");
    expect(toWareki(Temporal.PlainDate.from("1868-01-24"), { unit: true })).toBe("1868年");
  });

  test("Temporal.PlainDateTime ignores the time of day", () => {
    expect(toWareki(Temporal.PlainDateTime.from("2019-04-30T23:59:59.999"))).toBe("平成31");
  });

  test("Temporal.ZonedDateTime uses the date in its own time zone", () => {
    const instant = Temporal.Instant.from("2019-04-30T15:00:00Z");
    expect(toWareki(instant.toZonedDateTimeISO("Asia/Tokyo"))).toBe("令和元");
    expect(toWareki(instant.toZonedDateTimeISO("UTC"))).toBe("平成31");
  });

  test("Temporal.Instant uses the runtime's local time", () => {
    for (const hour of [0, 6, 12, 18]) {
      const instant = Temporal.Instant.from(`2019-05-01T${String(hour).padStart(2, "0")}:00:00Z`);
      expect(toWareki(instant)).toBe(toWareki(new Date(instant.epochMilliseconds)));
    }
    const localMidnight = Temporal.PlainDate.from("2019-05-01")
      .toZonedDateTime(Temporal.Now.timeZoneId())
      .toInstant();
    expect(toWareki(localMidnight)).toBe("令和元");
    expect(toWareki(localMidnight.subtract({ nanoseconds: 1 }))).toBe("平成31");
  });

  test("non-ISO calendars are converted to ISO", () => {
    const japanese = Temporal.PlainDate.from("2019-05-01").withCalendar("japanese");
    expect(japanese.year).toBe(2019);
    expect(japanese.eraYear).toBe(1);
    expect(toWareki(japanese)).toBe("令和元");
    const hebrew = Temporal.PlainDate.from("1989-01-07").withCalendar("hebrew");
    expect(toWareki(hebrew)).toBe("昭和64");
  });
});

test("a date from fromWareki converts to Temporal.PlainDate", () => {
  const date = fromWareki("令和元年5月1日");
  expect(date?.month !== undefined && Temporal.PlainDate.from(date).toString()).toBe("2019-05-01");
});

describe("plain date objects", () => {
  test("valid objects", () => {
    expect(toWareki({ year: 1989, month: 1, day: 8 })).toBe("平成元");
    expect(toCalendarDate({ year: 2019, month: 5, day: 1, calendarId: "iso8601" })).toEqual({
      year: 2019,
      month: 5,
      day: 1,
    });
  });

  test.each([
    { year: 2019, month: 0, day: 1 },
    { year: 2019, month: 13, day: 1 },
    { year: 2019, month: 5, day: 0 },
    { year: 2019, month: 5, day: 32 },
    { year: 2019, month: 2, day: 29 },
    { year: 2019, month: 6, day: 31 },
    { year: 2019.5, month: 5, day: 1 },
    { year: Number.NaN, month: 5, day: 1 },
    { year: 2019, month: 5, day: 1, calendarId: "japanese" },
  ])("invalid object %o", (value) => {
    expect(toWareki(value)).toBeUndefined();
  });
});
