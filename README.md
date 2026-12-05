# wareki

Converts Gregorian dates to Japanese era years (wareki): Meiji, Taisho, Showa, Heisei and Reiwa.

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
// -> 1868 (before Meiji, the Gregorian year as a number)
wareki("invalid");
// -> NaN
```

Called without arguments, it converts the current date.

### How dates are interpreted

- `"YYYY-MM-DD"` strings are taken as the literal calendar date, independent of the runtime time zone.
- `Temporal.PlainDate`, `Temporal.PlainDateTime` and `Temporal.ZonedDateTime` use their own date
  (a `ZonedDateTime` in its own time zone). Non-ISO calendars are converted to ISO.
  Plain `{ year, month, day }` objects work the same way.
- `Date` objects, timestamps, `Temporal.Instant` and other strings use the date in the runtime's local time.

```js
wareki(Temporal.PlainDate.from("2019-05-01"));
// -> "令和元"
wareki(Temporal.Instant.from("2019-04-30T15:00:00Z").toZonedDateTimeISO("Asia/Tokyo"));
// -> "令和元"
```

### Other APIs

```ts
import { toWarekiParts, findEra, ERAS } from "wareki";

toWarekiParts("2019-05-01");
// -> { era: { code: "reiwa", name: "令和", start: { year: 2019, month: 5, day: 1 } }, year: 1 }

findEra({ year: 1989, month: 1, day: 7 })?.name;
// -> "昭和"

ERAS.map((era) => era.name);
// -> ["令和", "平成", "昭和", "大正", "明治"]
```

## Formal verification (Lean 4)

[`lean/`](./lean) contains a Lean 4 model of the conversion and proofs of its properties.

| Theorem                                 | Statement                                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `key_le_iff_lexLe`                      | Comparing keys `year * 10000 + month * 100 + day` is the same as comparing dates chronologically |
| `eraOfKey_eq_some_iff`                  | Era lookup returns an era exactly when `start ≤ date < next era's start` (correctness)           |
| `eraOfKey_eq_none_iff`                  | There is no era only for dates before the start of Meiji                                         |
| `inRange_unique` / `exists_inRange`     | Era spans do not overlap and cover every day from Meiji on                                       |
| `eraOf_eq_some_iff`                     | The result is the newest era that started on or before the date                                  |
| `eraOf_mono`                            | Eras never go backwards as dates advance                                                         |
| `one_le_eraYear` / `eraYear_eq_one_iff` | The era year is at least 1, and is 1 ("元") only in the year the era started                     |
| `render_first_year` and others          | Properties of the formatted output ("元" for the first year, Gregorian year before Meiji)        |

The TypeScript implementation is checked against test vectors (`lean/vectors.json`, about 3,000 cases) printed by the Lean reference implementation.

```sh
# Check the proofs (requires elan)
pnpm proof
# Regenerate the test vectors
pnpm proof:vectors
```

## Development

```sh
pnpm install
pnpm test          # vitest
pnpm check         # type check (TypeScript 7)
pnpm lint          # oxlint
pnpm format        # oxfmt
pnpm build         # tsdown (ESM + CJS + type declarations)
```
