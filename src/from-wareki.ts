import { type CalendarDate, daysInMonth, realDate, toKey } from "./calendar.ts";
import { type Era, ERAS } from "./eras.ts";
import { eraLetter, partsOf } from "./wareki.ts";

/**
 * Result of {@link fromWareki}: a calendar date, or only the year (and month) if the text has no day.
 *
 * Checking `day !== undefined` narrows it to a {@link CalendarDate}.
 */
export type GregorianDate =
  | CalendarDate
  | { readonly year: number; readonly month: number; readonly day?: undefined }
  | { readonly year: number; readonly month?: undefined; readonly day?: undefined };

/** Options of {@link fromWareki}, except for `as` */
interface ParseOptions {
  /**
   * Also accept years and days after the end of the era, such as `平成32年` (2020) in documents
   * written before the era changed. Days before the start of the era are still invalid.
   */
  allowPastEnd?: boolean | undefined;
}

/**
 * Era name or letter and era year, optionally with a month and day: `令和元`, `平成30年1月`,
 * `平成30年1月8日`, `H30`, `H30.1.8`
 */
const WAREKI =
  /^([MTSHR]|\D\D)(元|\d+)(?:年(?:(\d{1,2})月(?:(\d{1,2})日)?)?|([./-])(\d{1,2})(?:\5(\d{1,2}))?)?$/;

/**
 * Converts a Japanese era year, month or date to the Gregorian calendar: the inverse of `toWareki`.
 *
 * Eras can be written as a letter (`H30.1.8`, `H30/1/8`, `H30-1-8`). Full-width characters and the
 * single-character era names (`㍻`) are accepted. Months and days are always Gregorian, also before
 * 1873, when Japan still used a lunisolar calendar.
 *
 * For Temporal, pass the resulting date to `Temporal.PlainDate.from`.
 *
 * @param text - The era year (`"平成30年"`), month (`"平成30年1月"`) or date (`"平成30年1月8日"`)
 * @param opts - With `as: "date"`, returns a `Date` at midnight in the runtime's local time, or
 *   `undefined` if the text has no day. With `allowPastEnd: true`, accepts years and days after the
 *   end of the era
 * @returns The Gregorian year, month or date. `undefined` if the text has another form, or if the
 *   era has no such year, month or day (`"昭和65年"`, `"平成31年5月1日"`)
 *
 * @example
 * ```ts
 * fromWareki("平成30年")       // { year: 2018 }
 * fromWareki("令和元年5月1日")  // { year: 2019, month: 5, day: 1 }
 * fromWareki("R1.5.1")         // { year: 2019, month: 5, day: 1 }
 * fromWareki("平成31年5月1日")  // undefined (Reiwa had started)
 * fromWareki("平成32年", { allowPastEnd: true })  // { year: 2020 }
 * fromWareki("令和元年5月1日", { as: "date" })     // new Date(2019, 4, 1)
 * ```
 */
export function fromWareki(text: string, opts: ParseOptions & { as: "date" }): Date | undefined;
export function fromWareki(
  text: string,
  opts?: ParseOptions & { as?: undefined },
): GregorianDate | undefined;
export function fromWareki(
  text: string,
  opts: ParseOptions & { as?: "date" | undefined } = {},
): GregorianDate | Date | undefined {
  const result = parseWareki(text, opts.allowPastEnd === true);
  if (opts.as !== "date") {
    return result;
  }
  return result?.day === undefined
    ? undefined
    : new Date(result.year, result.month - 1, result.day);
}

function parseWareki(text: string, allowPastEnd: boolean): GregorianDate | undefined {
  const match = WAREKI.exec(text.normalize("NFKC"));
  if (match === null) {
    return undefined;
  }
  const [, name, eraYear, kanjiMonth, kanjiDay, , shortMonth, shortDay] = match;
  const era = ERAS.find((candidate) => candidate.name === name || eraLetter(candidate) === name);
  if (era === undefined) {
    return undefined;
  }
  const year = era.start.year + (eraYear === "元" ? 1 : Number(eraYear)) - 1;
  const month = toNumber(kanjiMonth ?? shortMonth);
  const day = toNumber(kanjiDay ?? shortDay);

  // An era that has any day of a year or month has its first or last day
  // (`yearOfEra_eq_some_iff` and `monthOfEra_eq_some_iff` in Lean)
  const lastMonth = month ?? 12;
  const first = realDate(year, month ?? 1, day ?? 1);
  const last = realDate(year, lastMonth, day ?? daysInMonth(year, lastMonth));
  if (![first, last].some((date) => date !== undefined && isInEra(era, date, allowPastEnd))) {
    return undefined;
  }
  if (month === undefined) {
    return { year };
  }
  return day === undefined ? { year, month } : { year, month, day };
}

const toNumber = (digits: string | undefined): number | undefined =>
  digits === undefined ? undefined : Number(digits);

const isInEra = (era: Era, date: CalendarDate, allowPastEnd: boolean): boolean =>
  allowPastEnd ? toKey(era.start) <= toKey(date) : partsOf(date)?.era === era;
