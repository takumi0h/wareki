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
   * - A pattern of Unicode (CLDR) date fields, as in date-fns and Luxon: `"GGGGGy.M.d"` is `"R1.5.1"`
   *   - `G`: `令和`, `GGGGG`: `R` (both empty before Meiji)
   *   - `y`: `1`, `yy`: `01`, `yo`: `元年`, `2年`, … (`yo` is from date-fns and Moment.js)
   *   - `M`: `5`, `MM`: `05`, `d`: `1`, `dd`: `01`
   *   - `'text'`: the text as it is, `''`: a single quote
   *
   *   Everything else is kept as it is.
   */
  // `string & {}` keeps the two names in editor completions
  format?: "year" | "date" | (string & {}) | undefined;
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
 * toWareki("2019-05-01", { format: "GGGGGy.M.d" })       // "R1.5.1"
 * ```
 */
export function toWareki(value?: DateInput, opts: ToWarekiOptions = {}): string | undefined {
  const date = toCalendarDate(value);
  return date && formatDate(date, opts);
}

function formatDate(date: CalendarDate, { format = "year", unit }: ToWarekiOptions): string {
  if (format === "year") {
    const year = applyPattern(date, "Gyo");
    return unit === true ? year : year.slice(0, -1); // without "年"
  }
  return applyPattern(date, format === "date" ? "GyoM月d日" : format);
}

function applyPattern(date: CalendarDate, pattern: string): string {
  const parts = partsOf(date);
  const name = parts?.era.name ?? "";
  const year = `${parts?.year ?? date.year}`;
  const month = `${date.month}`;
  const day = `${date.day}`;
  const fields = new Map([
    ["G", name],
    ["GG", name],
    ["GGG", name],
    ["GGGG", name],
    ["GGGGG", parts ? eraLetter(parts.era) : ""],
    ["y", year],
    ["yy", year.padStart(2, "0")],
    ["yo", parts?.year === 1 ? "元年" : `${year}年`],
    ["M", month],
    ["MM", month.padStart(2, "0")],
    ["d", day],
    ["dd", day.padStart(2, "0")],
    ["''", "'"],
  ]);
  return pattern.replace(/''|'((?:''|[^'])+)'|yo|([GyMd])\2*/g, (field, text?: string) =>
    text === undefined ? (fields.get(field) ?? field) : text.replaceAll("''", "'"),
  );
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
    date && partsOf(date) ? [formatDate(date, opts)] : [],
  );
  return [...new Set(eraYears)];
}

/** The letter that stands for an era, such as `R` for Reiwa */
export const eraLetter = ({ code }: Era): string => code.charAt(0).toUpperCase();
