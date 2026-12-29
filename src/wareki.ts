import { type CalendarDate, type DateInput, realDate, toCalendarDate, toKey } from "./calendar.ts";
import { ERAS, type Era } from "./eras.ts";

/**
 * Options of {@link toWareki}.
 */
export interface ToWarekiOptions {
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
 * toWareki("2019-05-01")      // "令和元"
 * toWareki("2018-01-01")      // "平成30"
 * toWareki("1868-01-24")      // "1868"
 * toWareki("2019-02-29")      // undefined
 * toWareki("2018-01-01", { unit: true })  // "平成30年"
 * ```
 */
export function toWareki(value?: DateInput, opts: ToWarekiOptions = {}): string | undefined {
  const date = toCalendarDate(value);
  if (date === undefined) {
    return undefined;
  }
  const parts = partsOf(date);
  const year = parts ? `${parts.era.name}${parts.year === 1 ? "元" : parts.year}` : `${date.year}`;
  return opts.unit === true ? `${year}年` : year;
}

/**
 * Result of {@link fromWareki}: a calendar date, or only a year if the text has no month and day.
 *
 * Checking `month !== undefined` narrows it to a {@link CalendarDate}.
 */
export type GregorianDate =
  | CalendarDate
  | { readonly year: number; readonly month?: undefined; readonly day?: undefined };

/** Era name, era year and optionally month and day, such as `令和元`, `平成30年` or `平成30年1月8日` */
const WAREKI = /^(..)(元|\d+)(?:年(?:(\d{1,2})月(\d{1,2})日)?)?$/;

/**
 * Converts a Japanese era year or date to the Gregorian calendar: the inverse of {@link toWareki}.
 *
 * Full-width digits and the single-character era names (`㍻`) are accepted. Months and days are
 * always Gregorian, also before 1873, when Japan still used a lunisolar calendar.
 *
 * For Temporal, pass the resulting date to `Temporal.PlainDate.from`.
 *
 * @param text - The era year (`"平成30"`, `"平成30年"`) or date (`"平成30年1月8日"`)
 * @param opts - With `as: "date"`, returns a `Date` at midnight in the runtime's local time, or
 *   `undefined` if the text has no month and day
 * @returns The Gregorian year or date. `undefined` if the text has another form, or if the era has
 *   no such year or day (`"昭和65年"`, `"平成31年5月1日"`)
 *
 * @example
 * ```ts
 * fromWareki("平成30年")       // { year: 2018 }
 * fromWareki("令和元年5月1日")  // { year: 2019, month: 5, day: 1 }
 * fromWareki("平成31年5月1日")  // undefined (Reiwa had started)
 * fromWareki("令和元年5月1日", { as: "date" })  // new Date(2019, 4, 1)
 * ```
 */
export function fromWareki(text: string, opts: { as: "date" }): Date | undefined;
export function fromWareki(text: string, opts?: { as?: undefined }): GregorianDate | undefined;
export function fromWareki(
  text: string,
  opts: { as?: "date" | undefined } = {},
): GregorianDate | Date | undefined {
  const result = parseWareki(text);
  if (opts.as !== "date") {
    return result;
  }
  return result?.month === undefined
    ? undefined
    : new Date(result.year, result.month - 1, result.day);
}

function parseWareki(text: string): GregorianDate | undefined {
  const match = WAREKI.exec(text.normalize("NFKC"));
  if (match === null) {
    return undefined;
  }
  const [, name, eraYear, month, day] = match;
  const era = ERAS.find((candidate) => candidate.name === name);
  if (era === undefined) {
    return undefined;
  }
  const year = era.start.year + (eraYear === "元" ? 1 : Number(eraYear)) - 1;
  if (month !== undefined) {
    return dateInEra(era, year, Number(month), Number(day));
  }
  // An era that has any day of a year has its first or last day (`yearOfEra_eq_some_iff` in Lean)
  return (dateInEra(era, year, 1, 1) ?? dateInEra(era, year, 12, 31)) && { year };
}

/** The date if it exists and belongs to the era (`dateOfEra` in Lean) */
function dateInEra(era: Era, year: number, month: number, day: number): CalendarDate | undefined {
  const date = realDate(year, month, day);
  return date && partsOf(date)?.era === era ? date : undefined;
}
