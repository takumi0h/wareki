import { type CalendarDate, type DateInput, toCalendarDate, toKey } from "./calendar.ts";
import { ERAS, type Era } from "./eras.ts";

/**
 * Conversion options.
 */
export interface Options {
  /** Append "年" (year) to the result */
  unit?: boolean | undefined;
}

/**
 * A date split into era and era year.
 */
export interface WarekiParts {
  readonly era: Era;
  /** Year within the era (the first year is 1) */
  readonly year: number;
}

/**
 * Splits a date into its era and era year. Returns `undefined` for an invalid date or a date before Meiji.
 *
 * @example
 * ```ts
 * toWarekiParts("2019-05-01") // { era: { code: "reiwa", name: "令和", ... }, year: 1 }
 * ```
 */
export function toWarekiParts(value?: DateInput): WarekiParts | undefined {
  const date = toCalendarDate(value);
  return date && partsOf(date);
}

/**
 * Era and era year of a calendar date (`eraOf` and `eraYear` in Lean), or `undefined` before Meiji.
 *
 * The era is the newest one that started on or before `date`
 * (`eraOf_eq_some_iff` in `lean/Wareki/Proofs.lean`).
 */
function partsOf(date: CalendarDate): WarekiParts | undefined {
  const key = toKey(date);
  const era = ERAS.find(({ start }) => toKey(start) <= key);
  return era && { era, year: date.year - era.start.year + 1 };
}

/**
 * Converts a Gregorian date to a Japanese era year (wareki).
 *
 * @param value - The date to convert (ISO string, timestamp, `Date` or Temporal object). Defaults to now
 * @param opts - Options
 * @returns The era year, or the Gregorian year before Meiji. `undefined` for an invalid date
 *
 * @example
 * ```ts
 * wareki("2019-05-01")      // "令和元"
 * wareki("2018-01-01")      // "平成30"
 * wareki("1868-01-24")      // "1868"
 * wareki("2019-02-29")      // undefined
 * wareki("2018-01-01", { unit: true })  // "平成30年"
 * ```
 */
export function wareki(value?: DateInput, opts: Options = {}): string | undefined {
  const date = toCalendarDate(value);
  if (date === undefined) {
    return undefined;
  }
  const parts = partsOf(date);
  const year = parts ? `${parts.era.name}${parts.year === 1 ? "元" : parts.year}` : `${date.year}`;
  return opts.unit === true ? `${year}年` : year;
}
