/**
 * Property-based tests: the theorems proved in `lean/Wareki/Proofs.lean`, checked against the
 * TypeScript implementation on random inputs.
 */
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { toCalendarDate, toKey as key } from "../src/calendar.ts";
import {
  type CalendarDate,
  ERAS,
  type Era,
  fromWareki,
  toWarekiParts,
  toWarekiYears,
  toWareki,
} from "../src/index.ts";

const MEIJI_START = key(ERAS.at(-1)!.start);

const eraOf = (date: CalendarDate): Era | undefined => toWarekiParts(date)?.era;

const pad = (n: number, width: number): string => String(n).padStart(width, "0");

const iso = ({ year, month, day }: CalendarDate): string =>
  `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;

/** Chronological position of an era (`Era.ord` in Lean): Meiji = 0, …, Reiwa = 4 */
const ord = (era: Era): number => ERAS.length - 1 - ERAS.indexOf(era);

/** `CalendarDate.Valid` in Lean */
const validDate = (minYear = -9999, maxYear = 9999): fc.Arbitrary<CalendarDate> =>
  fc.record({
    year: fc.integer({ min: minYear, max: maxYear }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 31 }),
  });

/** Mostly dates around the Meiji–Reiwa range, sometimes far away */
const anyDate = fc.oneof({ weight: 4, arbitrary: validDate(1850, 2100) }, validDate());

/** Days in a month, computed with `Date` independently of the implementation */
const daysInMonthOracle = (year: number, month: number): number => {
  const date = new Date(0);
  date.setUTCFullYear(year, month, 0); // day 0 of the next month = last day of this month
  return date.getUTCDate();
};

/** Whether the date exists (`CalendarDate.isReal` in Lean) */
const exists = ({ year, month, day }: CalendarDate): boolean =>
  day <= daysInMonthOracle(year, month);

/** Like {@link anyDate}, but only dates that exist */
const realDate = anyDate.filter(exists);

const lexLe = (a: CalendarDate, b: CalendarDate): boolean =>
  a.year < b.year ||
  (a.year === b.year && (a.month < b.month || (a.month === b.month && a.day <= b.day)));

describe("properties proved in Lean", () => {
  test("key_le_iff_lexLe: key order is chronological order", () => {
    fc.assert(fc.property(anyDate, anyDate, (a, b) => key(a) <= key(b) === lexLe(a, b)));
  });

  test("eraOfKey_eq_none_iff: no era exactly before Meiji", () => {
    fc.assert(
      fc.property(realDate, (date) => (eraOf(date) === undefined) === key(date) < MEIJI_START),
    );
  });

  test("eraOf_eq_some_iff: the newest era that started on or before the date", () => {
    fc.assert(
      fc.property(realDate, (date) => {
        const era = eraOf(date);
        fc.pre(era !== undefined);
        expect(key(era.start)).toBeLessThanOrEqual(key(date));
        const started = ERAS.filter((other) => key(other.start) <= key(date));
        expect(Math.max(...started.map(ord))).toBe(ord(era));
      }),
    );
  });

  test("eraOf_mono: eras never go backwards", () => {
    fc.assert(
      fc.property(realDate, realDate, (a, b) => {
        const [earlier, later] = key(a) <= key(b) ? [a, b] : [b, a];
        const e1 = eraOf(earlier);
        const e2 = eraOf(later);
        fc.pre(e1 !== undefined && e2 !== undefined);
        expect(ord(e1)).toBeLessThanOrEqual(ord(e2));
      }),
    );
  });

  test("one_le_eraYear / eraYear_eq_one_iff", () => {
    fc.assert(
      fc.property(realDate, (date) => {
        const parts = toWarekiParts(date);
        fc.pre(parts !== undefined);
        expect(parts.year).toBeGreaterThanOrEqual(1);
        expect(parts.year === 1).toBe(date.year === parts.era.start.year);
      }),
    );
  });

  test("renderInput: render for dates that exist, undefined otherwise", () => {
    fc.assert(
      fc.property(anyDate, (date) => {
        const parts = toWarekiParts(date);
        const rendered = parts
          ? `${parts.era.name}${parts.year === 1 ? "元" : parts.year}`
          : String(date.year);
        expect(toWareki(date)).toBe(exists(date) ? rendered : undefined);
      }),
    );
  });
});

describe("fromWareki is the inverse of wareki", () => {
  test("yearOfEra_eq_some_iff: era years convert back to the year", () => {
    fc.assert(
      fc.property(realDate, fc.boolean(), (date, unit) => {
        fc.pre(key(date) >= MEIJI_START);
        expect(fromWareki(toWareki(date, { unit })!)).toEqual({ year: date.year });
      }),
    );
  });

  test("dateOfEra_eq_some_iff: exactly the dates of the era convert back", () => {
    fc.assert(
      fc.property(anyDate, fc.constantFrom(...ERAS), (date, era) => {
        const eraYear = date.year - era.start.year + 1;
        const belongs = exists(date) && eraOf(date) === era;
        expect(fromWareki(`${era.name}${eraYear}年${date.month}月${date.day}日`)).toEqual(
          belongs ? date : undefined,
        );
      }),
    );
  });
});

describe("round trips of every format", () => {
  test("dates", () => {
    fc.assert(
      fc.property(
        realDate,
        fc.constantFrom("date", "{e}{y}.{m}.{d}", "{era}{yy}/{mm}/{dd}"),
        (date, format) => {
          fc.pre(key(date) >= MEIJI_START);
          expect(fromWareki(toWareki(date, { format })!)).toEqual(date);
        },
      ),
    );
  });

  test("monthOfEra_eq_some_iff: a month is valid exactly if a day of it is in the era", () => {
    const month = fc.integer({ min: 1, max: 12 });
    fc.assert(
      fc.property(
        fc.integer({ min: 1868, max: 2100 }),
        month,
        fc.constantFrom(...ERAS),
        (y, m, era) => {
          const days = Array.from({ length: daysInMonthOracle(y, m) }, (_, i) => i + 1);
          const belongs = days.some((day) => eraOf({ year: y, month: m, day }) === era);
          expect(fromWareki(`${era.name}${y - era.start.year + 1}年${m}月`)).toEqual(
            belongs ? { year: y, month: m } : undefined,
          );
        },
      ),
    );
  });

  test("toWarekiYears lists exactly the era years that convert back to the year", () => {
    fc.assert(
      fc.property(fc.integer({ min: 1800, max: 2100 }), (year) => {
        const all = ERAS.map(({ name, start }) => {
          const n = year - start.year + 1;
          return `${name}${n === 1 ? "元" : n}`;
        });
        const expected = all.filter((text) => fromWareki(text) !== undefined);
        expect(new Set(toWarekiYears(year))).toEqual(new Set(expected));
      }),
    );
  });
});

describe("agreement between input forms", () => {
  test("ISO strings and plain objects agree", () => {
    fc.assert(
      fc.property(validDate(1000, 9999), (date) => {
        expect(toCalendarDate(iso(date))).toEqual(exists(date) ? date : undefined);
        expect(toWareki(iso(date))).toBe(toWareki(date));
      }),
    );
  });

  test("Date objects use their local date", () => {
    fc.assert(
      fc.property(fc.date({ noInvalidDate: true }), (date) => {
        const local = { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
        expect(toCalendarDate(date)).toEqual(local);
      }),
    );
  });
});

describe("agreement with ICU's Japanese calendar (Intl)", () => {
  // ICU starts Meiji in 1868-10-23 and switched to the Gregorian calendar in 1873,
  // so the two only agree from 1873 on.
  const format = new Intl.DateTimeFormat("ja-JP-u-ca-japanese", {
    era: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  test("era and era year", () => {
    fc.assert(
      fc.property(
        fc.date({
          min: new Date("1873-01-01T00:00:00Z"),
          max: new Date("2100-12-31T00:00:00Z"),
          noInvalidDate: true,
        }),
        (date) => {
          const parts = format.formatToParts(date);
          const icu = parts
            .filter(({ type }) => type === "era" || type === "year")
            .map(({ value }) => value)
            .join("");
          const ours = toWareki({
            year: date.getUTCFullYear(),
            month: date.getUTCMonth() + 1,
            day: date.getUTCDate(),
          });
          expect(ours).toBe(icu);
        },
      ),
      { numRuns: 1000 },
    );
  });
});
