import { type CalendarDate, type DateInput, toCalendarDate, toKey } from "./calendar.ts";
import { ERAS, type Era } from "./eras.ts";

/**
 * 和暦変換オプション
 */
export interface Options {
  /** 「年」を付加するかどうか */
  unit?: boolean | undefined;
}

/**
 * 和暦変換の結果型
 */
export type WarekiResult = string | number;

/**
 * 和暦の構成要素
 */
export interface WarekiParts {
  readonly era: Era;
  /** 元号での年（元年は 1） */
  readonly year: number;
}

/**
 * 暦日が属する元号を返す。明治より前なら `undefined`。
 *
 * 改元日が `date` 以前である元号のうち、最も新しいもの
 * （`lean/Wareki/Proofs.lean` の `eraOf_eq_some_iff`）。
 */
export function findEra(date: CalendarDate): Era | undefined {
  const key = toKey(date);
  return ERAS.find((era) => toKey(era.start) <= key);
}

/**
 * 日付を元号と元号年に分解する。無効な日付または明治より前なら `undefined`。
 *
 * @example
 * ```ts
 * toWarekiParts("2019-05-01") // { era: { code: "reiwa", name: "令和", ... }, year: 1 }
 * ```
 */
export function toWarekiParts(value?: DateInput): WarekiParts | undefined {
  const date = toCalendarDate(value);
  if (date === undefined) {
    return undefined;
  }
  const era = findEra(date);
  return era && { era, year: date.year - era.start.year + 1 };
}

/**
 * 西暦を日本の年号（和暦）に変換する
 *
 * @param value - 変換する日付（ISO文字列、タイムスタンプ、Dateオブジェクト）。省略時は現在時刻
 * @param opts - オプション設定
 * @returns 和暦表記の文字列。明治より前は西暦の数値（`unit` 指定時は文字列）。無効な日付の場合は `NaN`
 *
 * @example
 * ```ts
 * wareki("2019-05-01")      // "令和元"
 * wareki("2018-01-01")      // "平成30"
 * wareki("1868-01-24")      // 1868
 * wareki("2018-01-01", { unit: true })  // "平成30年"
 * ```
 */
export function wareki(value?: DateInput, opts: Options = {}): WarekiResult {
  const date = toCalendarDate(value);
  if (date === undefined) {
    return Number.NaN;
  }
  const suffix = opts.unit ? "年" : "";
  const era = findEra(date);
  if (era === undefined) {
    return suffix ? `${date.year}${suffix}` : date.year;
  }
  const eraYear = date.year - era.start.year + 1;
  return `${era.name}${eraYear === 1 ? "元" : eraYear}${suffix}`;
}
