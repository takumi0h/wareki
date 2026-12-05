/**
 * A calendar date (year, month, day) with no time of day or time zone.
 *
 * Same model as `CalendarDate` in the formal specification (`lean/Wareki/Basic.lean`).
 */
export interface CalendarDate {
  readonly year: number;
  /** 1–12 */
  readonly month: number;
  /** 1–31 */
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

/**
 * Date-only ISO 8601 strings (including extended years such as `+002019-05-01`), which the `Date`
 * parser interprets as UTC
 */
// Stryker disable next-line Regex: dropping `^` only matters east of UTC (e.g. " 2019-05-01" is
// parsed as local midnight), which the TZ=Asia/Tokyo Vitest project checks but Stryker's
// single west-of-UTC time zone cannot.
const ISO_DATE_ONLY = /^(?:\d{4}|[+-]\d{6})-\d{2}-\d{2}$/;

/**
 * Converts the input to a calendar date. Returns `undefined` for an invalid date.
 *
 * - `"YYYY-MM-DD"` is taken as the literal date (independent of the runtime time zone)
 * - Temporal objects and other {@link DateLike} objects use their own (ISO) date
 * - Anything else (`Date`, timestamps, instants, other strings) uses the date in the runtime's
 *   local time
 */
export function toCalendarDate(value: DateInput = Date.now()): CalendarDate | undefined {
  if (value instanceof Date) {
    return fromDate(value, false);
  }
  switch (typeof value) {
    case "object":
      return isDateLike(value)
        ? fromDateLike(value)
        : fromDate(new Date(value.epochMilliseconds), false);
    case "string":
      return fromDate(new Date(value), ISO_DATE_ONLY.test(value));
    default:
      return fromDate(new Date(value), false);
  }
}

function fromDate(date: Date, utc: boolean): CalendarDate | undefined {
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return utc
    ? { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
    : { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

const isDateLike = (value: DateLike | InstantLike): value is DateLike => "year" in value;

const isIntegerIn = (n: number, min: number, max: number): boolean =>
  Number.isInteger(n) && n >= min && n <= max;

function fromDateLike(value: DateLike): CalendarDate | undefined {
  let iso = value;
  if (value.calendarId !== undefined && value.calendarId !== "iso8601") {
    if (value.withCalendar === undefined) {
      return undefined;
    }
    iso = value.withCalendar("iso8601");
  }
  const { year, month, day } = iso;
  // Same bounds as `CalendarDate.Valid` in `lean/Wareki/Basic.lean`
  return Number.isSafeInteger(year) && isIntegerIn(month, 1, 12) && isIntegerIn(day, 1, 31)
    ? { year, month, day }
    : undefined;
}
