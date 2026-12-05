/**
 * A calendar date (year, month, day) with no time of day or time zone.
 *
 * Same model as `CalendarDate` in the formal specification (`lean/Wareki/Basic.lean`).
 */
export interface CalendarDate {
  readonly year: number;
  /** 1–12 */
  readonly month: number;
  /** 1 to the number of days in the month */
  readonly day: number;
}

/**
 * An object with a calendar date, such as `Temporal.PlainDate`, `Temporal.PlainDateTime`,
 * `Temporal.ZonedDateTime` (its date in its own time zone) or a plain {@link CalendarDate}.
 *
 * Temporal objects in a non-ISO calendar are converted to ISO with `withCalendar`.
 */
export interface DateLike {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  /** Calendar of `year` / `month` / `day` (Temporal objects) */
  readonly calendarId?: string;
  withCalendar?(calendar: "iso8601"): DateLike;
}

/**
 * An exact instant, such as `Temporal.Instant`. Its date is taken in the runtime's local time.
 */
export interface InstantLike {
  readonly epochMilliseconds: number;
}

/**
 * Accepted date input.
 */
export type DateInput = string | number | Date | DateLike | InstantLike | undefined;

/**
 * Converts a calendar date to the order-preserving integer key `year * 10000 + month * 100 + day`.
 *
 * When the month is in 1–12 and the day in 1–31, comparing keys is the same as comparing
 * dates chronologically (`key_le_iff_lexLe` in `lean/Wareki/Proofs.lean`).
 */
export const toKey = ({ year, month, day }: CalendarDate): number =>
  year * 10000 + month * 100 + day;

/** Date-only ISO 8601 strings, including extended years such as `+002019-05-01` */
const ISO_DATE_ONLY = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})$/;

/**
 * Converts the input to a calendar date. Returns `undefined` for an invalid date.
 *
 * - `"YYYY-MM-DD"` is taken as the literal date (independent of the runtime time zone). A day that
 *   does not exist, such as `"2019-02-29"`, is invalid.
 * - Temporal objects and other {@link DateLike} objects use their own (ISO) date
 * - Anything else (`Date`, timestamps, instants, other strings) uses the date in the runtime's
 *   local time
 */
export function toCalendarDate(value: DateInput = Date.now()): CalendarDate | undefined {
  if (value instanceof Date) {
    return fromDate(value);
  }
  if (typeof value === "object") {
    return isDateLike(value) ? fromDateLike(value) : fromDate(new Date(value.epochMilliseconds));
  }
  // A number never matches
  const iso = ISO_DATE_ONLY.exec(String(value));
  return iso ? realDate(Number(iso[1]), Number(iso[2]), Number(iso[3])) : fromDate(new Date(value));
}

function fromDate(date: Date): CalendarDate | undefined {
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

const isDateLike = (value: DateLike | InstantLike): value is DateLike => "year" in value;

function fromDateLike(value: DateLike): CalendarDate | undefined {
  let iso = value;
  if (value.calendarId !== undefined && value.calendarId !== "iso8601") {
    if (value.withCalendar === undefined) {
      return undefined;
    }
    iso = value.withCalendar("iso8601");
  }
  return realDate(iso.year, iso.month, iso.day);
}

/** Leap year in the proleptic Gregorian calendar (`isLeapYear` in Lean) */
const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** `daysInMonth` in Lean */
function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

const isIntegerIn = (n: number, min: number, max: number): boolean =>
  Number.isInteger(n) && n >= min && n <= max;

/** The date if it exists (`CalendarDate.isReal` in Lean), otherwise `undefined` */
function realDate(year: number, month: number, day: number): CalendarDate | undefined {
  return Number.isSafeInteger(year) &&
    isIntegerIn(month, 1, 12) &&
    isIntegerIn(day, 1, daysInMonth(year, month))
    ? { year, month, day }
    : undefined;
}
