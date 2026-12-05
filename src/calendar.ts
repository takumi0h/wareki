/**
 * 暦日（年・月・日）。タイムゾーンや時刻を持たない純粋な日付。
 *
 * 形式証明（`lean/Wareki/Basic.lean` の `CalendarDate`）と同じモデル。
 */
export interface CalendarDate {
  readonly year: number;
  /** 1–12 */
  readonly month: number;
  /** 1–31 */
  readonly day: number;
}

/**
 * 日付入力型
 */
export type DateInput = string | number | Date | undefined;

/**
 * 暦日を辞書式順序を保つ整数キー `year * 10000 + month * 100 + day` に変換する。
 *
 * 月が 1–12、日が 1–31 の範囲にあるとき、キーの大小と暦日の前後が一致する
 * （`lean/Wareki/Proofs.lean` の `key_le_iff_lexLe`）。
 */
export const toKey = ({ year, month, day }: CalendarDate): number =>
  year * 10000 + month * 100 + day;

/** `Date` の文字列パーサが UTC として解釈する日付のみの ISO 8601 形式 */
const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 入力を暦日に変換する。無効な日付の場合は `undefined`。
 *
 * - `"YYYY-MM-DD"` は書かれた日付そのものとして扱う（実行環境のタイムゾーンに依存しない）
 * - それ以外（`Date`・タイムスタンプ・その他の文字列）は実行環境のローカル時刻の日付を使う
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
