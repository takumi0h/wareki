import { type CalendarDate, type DateInput, realDate, toCalendarDate, toKey } from "./calendar.ts";
import { ERAS, type Era } from "./eras.ts";

/**
 * Options of {@link toWareki}.
 */
export interface ToWarekiOptions {
  /** Append "年" (year) to an era year. Ignored with `format: "date"` */
  unit?: boolean | undefined;
  /** `"date"` adds the month and day: `"令和元年5月1日"`. The default is `"year"`: `"令和元"` */
  format?: "year" | "date" | undefined;
  /** Write the era as a letter, and dates with dots: `"R1"`, `"R1.5.1"` */
  short?: boolean | undefined;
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
export function partsOf(date: CalendarDate): WarekiParts | undefined {
  const key = toKey(date);
  const era = ERAS.find(({ start }) => toKey(start) <= key);
  return era && { era, year: date.year - era.start.year + 1 };
}

/**
 * Converts a Gregorian date to a Japanese era year (wareki).
 *
 * @param value - The date to convert (ISO string, timestamp, `Date` or Temporal object). Defaults to now
 * @param opts - The form of the result
 * @returns The era year or date, with the Gregorian year before Meiji. `undefined` for an invalid date
 *
 * @example
 * ```ts
 * toWareki("2019-05-01")      // "令和元"
 * toWareki("2018-01-01")      // "平成30"
 * toWareki("1868-01-24")      // "1868"
 * toWareki("2019-02-29")      // undefined
 * toWareki("2018-01-01", { unit: true })                   // "平成30年"
 * toWareki("2019-05-01", { format: "date" })               // "令和元年5月1日"
 * toWareki("2019-05-01", { format: "date", short: true })  // "R1.5.1"
 * ```
 */
export function toWareki(value?: DateInput, opts: ToWarekiOptions = {}): string | undefined {
  const date = toCalendarDate(value);
  if (date === undefined) {
    return undefined;
  }
  const parts = partsOf(date);
  const year = parts ? eraYearLabel(parts, opts) : `${date.year}`;
  if (opts.format === "date") {
    return opts.short === true
      ? `${year}.${date.month}.${date.day}`
      : `${year}年${date.month}月${date.day}日`;
  }
  return withUnit(year, opts);
}

/**
 * Lists the era years of a Gregorian year, oldest first: two in a year in which the era changed.
 *
 * @param year - The Gregorian year
 * @param opts - The form of the results, as for {@link toWareki}
 * @returns The era years. Empty before Meiji and for a number that is not a year
 *
 * @example
 * ```ts
 * toWarekiYears(2018)  // ["平成30"]
 * toWarekiYears(2019)  // ["平成31", "令和元"]
 * ```
 */
export function toWarekiYears(
  year: number,
  opts: Pick<ToWarekiOptions, "unit" | "short"> = {},
): string[] {
  // No era began and ended within one year, so the first and last day have every era of the year
  const [first, last] = [realDate(year, 1, 1), realDate(year, 12, 31)].map(
    (date) => date && partsOf(date),
  );
  return [first?.era === last?.era ? undefined : first, last]
    .filter((parts) => parts !== undefined)
    .map((parts) => withUnit(eraYearLabel(parts, opts), opts));
}

/** The letter that stands for an era, such as `R` for Reiwa */
export const eraLetter = ({ code }: Era): string => code.charAt(0).toUpperCase();

const eraYearLabel = ({ era, year }: WarekiParts, { short }: ToWarekiOptions): string =>
  short === true ? `${eraLetter(era)}${year}` : `${era.name}${year === 1 ? "元" : year}`;

const withUnit = (year: string, { unit }: ToWarekiOptions): string =>
  unit === true ? `${year}年` : year;
