import { type CalendarDate, type DateInput, realDate, toCalendarDate, toKey } from "./calendar.ts";
import { ERAS, type Era } from "./eras.ts";

/**
 * Options of {@link toWareki}.
 */
export interface ToWarekiOptions {
  /** Append "年" (year) to the year. Only for `format: "year"`, the default */
  unit?: boolean | undefined;
  /**
   * - `"year"` (default): `"令和元"`
   * - `"date"`: `"令和元年5月1日"`
   * - A template, such as `"{e}{y}.{m}.{d}"` for `"R1.5.1"`:
   *   - `{era}`: `令和`, `{e}`: `R` (both empty before Meiji)
   *   - `{year}`: `元`, `2`, …, `{y}`: `1`, `2`, …, `{yy}`: `01`, `02`, …
   *   - `{m}`, `{d}`: `5`, `1`, `{mm}`, `{dd}`: `05`, `01`
   *
   *   Other text, including unknown names in braces, is kept as it is.
   */
  format?: "year" | "date" | `${string}{${string}` | undefined;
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
 * toWareki("2018-01-01", { unit: true })               // "平成30年"
 * toWareki("2019-05-01", { format: "date" })           // "令和元年5月1日"
 * toWareki("2019-05-01", { format: "{e}{y}.{m}.{d}" })  // "R1.5.1"
 * ```
 */
export function toWareki(value?: DateInput, opts: ToWarekiOptions = {}): string | undefined {
  const date = toCalendarDate(value);
  return date && render(date, templateOf(opts));
}

function templateOf({ format = "year", unit }: ToWarekiOptions): string {
  if (format === "year") {
    return unit === true ? "{era}{year}年" : "{era}{year}";
  }
  return format === "date" ? "{era}{year}年{m}月{d}日" : format;
}

function render(date: CalendarDate, template: string): string {
  const parts = partsOf(date);
  const year = `${parts?.year ?? date.year}`;
  const month = `${date.month}`;
  const day = `${date.day}`;
  const values = new Map([
    ["{era}", parts?.era.name ?? ""],
    ["{e}", parts ? eraLetter(parts.era) : ""],
    ["{year}", parts?.year === 1 ? "元" : year],
    ["{y}", year],
    ["{yy}", year.padStart(2, "0")],
    ["{m}", month],
    ["{mm}", month.padStart(2, "0")],
    ["{d}", day],
    ["{dd}", day.padStart(2, "0")],
  ]);
  return template.replace(/\{\w+\}/g, (name) => values.get(name) ?? name);
}

/**
 * Lists the era years of a Gregorian year, oldest first: two in a year in which the era changed.
 *
 * @param year - The Gregorian year
 * @param opts - With `unit: true`, appends "年" (year)
 * @returns The era years. Empty before Meiji and for a number that is not a year
 *
 * @example
 * ```ts
 * toWarekiYears(2018)  // ["平成30"]
 * toWarekiYears(2019)  // ["平成31", "令和元"]
 * ```
 */
export function toWarekiYears(year: number, opts: Pick<ToWarekiOptions, "unit"> = {}): string[] {
  // No era began and ended within one year, so the first and last day have every era of the year
  const eraYears = [realDate(year, 1, 1), realDate(year, 12, 31)].flatMap((date) =>
    date && partsOf(date) ? [render(date, templateOf(opts))] : [],
  );
  return [...new Set(eraYears)];
}

/** The letter that stands for an era, such as `R` for Reiwa */
export const eraLetter = ({ code }: Era): string => code.charAt(0).toUpperCase();
