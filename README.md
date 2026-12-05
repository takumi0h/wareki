# wareki

西暦の日付を和暦（明治・大正・昭和・平成・令和）に変換します。

## Installation

```sh
npm install wareki
```

## Usage

```js
import wareki from "wareki";

wareki("1989-01-07");
// -> "昭和64"
wareki("1989-01-08");
// -> "平成元"
wareki("2018-08-01", { unit: true });
// -> "平成30年"
wareki("2019-05-01");
// -> "令和元"
wareki("1868-01-24");
// -> 1868（明治より前は西暦の数値）
wareki("invalid");
// -> NaN
```

引数を省略すると現在日時を変換します。

### 日付の解釈

- `"YYYY-MM-DD"` 形式の文字列は、書かれた暦日そのものとして扱います（実行環境のタイムゾーンに依存しません）。
- `Date`・タイムスタンプ・その他の文字列は、実行環境のローカル時刻での日付を使います。

### その他の API

```ts
import { toWarekiParts, findEra, ERAS } from "wareki";

toWarekiParts("2019-05-01");
// -> { era: { code: "reiwa", name: "令和", start: { year: 2019, month: 5, day: 1 } }, year: 1 }

findEra({ year: 1989, month: 1, day: 7 })?.name;
// -> "昭和"

ERAS.map((era) => era.name);
// -> ["令和", "平成", "昭和", "大正", "明治"]
```

## 形式検証（Lean 4）

[`lean/`](./lean) に変換仕様の Lean 4 モデルと証明があります。

| 定理                                    | 内容                                                                       |
| --------------------------------------- | -------------------------------------------------------------------------- |
| `key_le_iff_lexLe`                      | 比較用キー `year * 10000 + month * 100 + day` の大小が暦日の前後と一致する |
| `eraOfKey_eq_some_iff`                  | 元号判定は「改元日 ≤ 日付 < 次の改元日」と同値（正しさ）                   |
| `eraOfKey_eq_none_iff`                  | 元号が無いのは明治改元より前の日付だけ                                     |
| `inRange_unique` / `exists_inRange`     | 各元号の期間は重ならず、明治以降を隙間なく覆う                             |
| `eraOf_eq_some_iff`                     | 判定結果は「改元日がその日以前である最も新しい元号」                       |
| `eraOf_mono`                            | 日付が進むと元号は戻らない                                                 |
| `one_le_eraYear` / `eraYear_eq_one_iff` | 元号年は 1 以上で、1（元年）になるのは改元の年だけ                         |
| `render_first_year` ほか                | 表記（「元」年の扱い、明治以前は西暦）の性質                               |

TypeScript 実装との対応は、Lean の参照実装が出力するテストベクタ（`lean/vectors.json`、約 3,000 件）で検査しています。

```sh
# 証明のチェック（elan が必要）
pnpm proof
# テストベクタの再生成
pnpm proof:vectors
```

## Development

```sh
pnpm install
pnpm test          # vitest
pnpm check         # 型検査 (TypeScript 7)
pnpm lint          # oxlint
pnpm format        # oxfmt
pnpm build         # tsdown（ESM + CJS + 型定義）
```
