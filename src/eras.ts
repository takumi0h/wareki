import type { CalendarDate } from "./calendar.ts";

export type EraCode = "meiji" | "taisho" | "showa" | "heisei" | "reiwa";

/**
 * A Japanese era.
 */
export interface Era {
  readonly code: EraCode;
  readonly name: string;
  /** First day of the era */
  readonly start: CalendarDate;
}

const era = (code: EraCode, name: string, year: number, month: number, day: number): Era =>
  Object.freeze({ code, name, start: Object.freeze({ year, month, day }) });

/**
 * Eras since Meiji, newest first.
 *
 * The order and start dates must match `Era.start` in `lean/Wareki/Basic.lean`.
 */
export const ERAS: readonly Era[] = Object.freeze([
  era("reiwa", "令和", 2019, 5, 1),
  era("heisei", "平成", 1989, 1, 8),
  era("showa", "昭和", 1926, 12, 25),
  era("taisho", "大正", 1912, 7, 30),
  era("meiji", "明治", 1868, 1, 25),
]);
