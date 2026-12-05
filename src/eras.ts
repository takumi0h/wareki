import type { CalendarDate } from "./calendar.ts";

export type EraCode = "meiji" | "taisho" | "showa" | "heisei" | "reiwa";

/**
 * 元号
 */
export interface Era {
  readonly code: EraCode;
  readonly name: string;
  /** 改元日（この日から当該元号） */
  readonly start: CalendarDate;
}

const era = (code: EraCode, name: string, year: number, month: number, day: number): Era =>
  Object.freeze({ code, name, start: Object.freeze({ year, month, day }) });

/**
 * 明治以降の元号。改元日の新しい順。
 *
 * 並び順と改元日は `lean/Wareki/Basic.lean` の `Era.start` と一致させること。
 */
export const ERAS: readonly Era[] = Object.freeze([
  era("reiwa", "令和", 2019, 5, 1),
  era("heisei", "平成", 1989, 1, 8),
  era("showa", "昭和", 1926, 12, 25),
  era("taisho", "大正", 1912, 7, 30),
  era("meiji", "明治", 1868, 1, 25),
]);
