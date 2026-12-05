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
 * Accepted date input.
 */
export type DateInput = string | number | Date | undefined;

/**
 * Converts a calendar date to the order-preserving integer key `year * 10000 + month * 100 + day`.
 *
 * When the month is in 1–12 and the day in 1–31, comparing keys is the same as comparing
 * dates chronologically (`key_le_iff_lexLe` in `lean/Wareki/Proofs.lean`).
 */
export const toKey = ({ year, month, day }: CalendarDate): number =>
  year * 10000 + month * 100 + day;

/** Date-only ISO 8601 strings, which the `Date` parser interprets as UTC */
const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Converts the input to a calendar date. Returns `undefined` for an invalid date.
 *
 * - `"YYYY-MM-DD"` is taken as the literal date (independent of the runtime time zone)
 * - Anything else (`Date`, timestamps, other strings) uses the date in the runtime's local time
 */
export function toCalendarDate(value: DateInput = Date.now()): CalendarDate | undefined {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  if (typeof value === "string" && ISO_DATE_ONLY.test(value)) {
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  }
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}
