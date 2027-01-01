# wareki

Converts between Gregorian dates and Japanese era years (wareki): Meiji, Taisho, Showa, Heisei and Reiwa.

## Installation

```sh
npm install wareki
```

## Usage

```js
import { fromWareki, toWareki } from "wareki";

toWareki("2019-05-01");
// -> "令和元"
toWareki("2019-05-01", { format: "date" });
// -> "令和元年5月1日"

fromWareki("令和元年5月1日");
// -> { year: 2019, month: 5, day: 1 }
```

The package is ESM-only. On Node.js 22.12+ it can also be loaded with `require()`:
`const { toWareki } = require("wareki")`.

## API

| Function                          | Converts                                             |
| --------------------------------- | ---------------------------------------------------- |
| [`toWareki`](#towareki)           | A date to an era year or date                        |
| [`fromWareki`](#fromwareki)       | An era year, month or date to the Gregorian calendar |
| [`toWarekiYears`](#towarekiyears) | A Gregorian year to its era years                    |
| [`toWarekiParts`](#towarekiparts) | A date to its era and era year                       |
| [`ERAS`](#eras)                   | The list of eras                                     |

Invalid input gives `undefined`, or an empty array from `toWarekiYears`.

### `toWareki`

`toWareki(date?, options?)` converts a [date](#accepted-dates), by default the current one.
`wareki` and the default export are aliases.

```js
toWareki("1989-01-07");
// -> "昭和64"
toWareki("1989-01-08");
// -> "平成元"
toWareki("2018-08-01", { unit: true });
// -> "平成30年"
toWareki("1868-01-24");
// -> "1868" (before Meiji, the Gregorian year)
toWareki("invalid");
// -> undefined
```

`format` adds the month and day, or takes a pattern of [Unicode date fields](https://unicode.org/reports/tr35/tr35-dates.html#Date_Field_Symbol_Table), as in date-fns and Luxon:

```js
toWareki("2019-05-01", { format: "date" });
// -> "令和元年5月1日"
toWareki("2019-05-01", { format: "GGGGGy.M.d" });
// -> "R1.5.1"
toWareki("2019-05-01", { format: "Gyy年MM月dd日" });
// -> "令和01年05月01日"
```

| Field          | Result                                                                          |
| -------------- | ------------------------------------------------------------------------------- |
| `G`, `GGGGG`   | `令和`, `R` (both empty before Meiji)                                           |
| `y`, `yy`      | Era year: `1`, `01`                                                             |
| `yo`           | Era year with `年`: `元年`, `2年` (not in Unicode; from date-fns and Moment.js) |
| `M`, `MM`      | Month: `5`, `05`                                                                |
| `d`, `dd`      | Day: `1`, `01`                                                                  |
| `'text'`, `''` | The text as it is, a single quote                                               |

### `fromWareki`

`fromWareki(text, options?)` converts an era year, month or date back.

```js
fromWareki("平成30年"); // also "平成30", "平成３０年" and "㍻30年"
// -> { year: 2018 }
fromWareki("令和元年5月1日");
// -> { year: 2019, month: 5, day: 1 }
fromWareki("令和元年5月");
// -> { year: 2019, month: 5 }
fromWareki("R1.5.1"); // also "R1/5/1" and "R1-5-1"
// -> { year: 2019, month: 5, day: 1 }
fromWareki("昭和65年");
// -> undefined (Showa ended in its 64th year)
fromWareki("平成31年5月1日");
// -> undefined (Reiwa had started)
```

With `{ as: "date" }` it returns a `Date` at midnight in the runtime's local time, or `undefined` if there is
no day. For Temporal, pass the plain date to `Temporal.PlainDate.from`:

```js
fromWareki("令和元年5月1日", { as: "date" });
// -> new Date(2019, 4, 1)
Temporal.PlainDate.from(fromWareki("令和元年5月1日"));
// -> 2019-05-01
```

Months and days are always Gregorian. Japan used a lunisolar calendar until the end of 1872 (Meiji 5),
so dates in documents from before then need a separate conversion.

### `toWarekiYears`

`toWarekiYears(year, options?)` lists the era years of a Gregorian year: two in a year in which the era changed.

```js
toWarekiYears(2018);
// -> ["平成30"]
toWarekiYears(2019, { unit: true });
// -> ["平成31年", "令和元年"]
```

### `toWarekiParts`

`toWarekiParts(date?)` returns the era and the era year of a [date](#accepted-dates), or `undefined` before Meiji.

```js
toWarekiParts("2019-05-01");
// -> { era: { code: "reiwa", name: "令和", start: { year: 2019, month: 5, day: 1 } }, year: 1 }
```

### `ERAS`

The eras since Meiji, newest first. Each has the same form as `era` above.

```js
ERAS.map((era) => era.name);
// -> ["令和", "平成", "昭和", "大正", "明治"]
```

### Accepted dates

`toWareki` and `toWarekiParts` accept:

- `"YYYY-MM-DD"` strings are taken as the literal calendar date, independent of the runtime time zone.
  Only dates that exist are accepted: `toWareki("2019-02-29")` is `undefined`.
  `"YYYY-MM"` and `"YYYY"` are the first day of the month or year.
- `Temporal.PlainDate`, `Temporal.PlainDateTime` and `Temporal.ZonedDateTime` use their own date
  (a `ZonedDateTime` in its own time zone). Non-ISO calendars are converted to ISO.
  Plain `{ year, month, day }` objects work the same way.
- `Date` objects, timestamps, `Temporal.Instant` and other strings use the date in the runtime's local time.
- A number is a timestamp, not a year: `toWareki(2019)` is a moment around 1970-01-01. Use `toWarekiYears(2019)` for a year.

```js
toWareki(Temporal.PlainDate.from("2019-05-01"));
// -> "令和元"
toWareki(Temporal.Instant.from("2019-04-30T15:00:00Z").toZonedDateTimeISO("Asia/Tokyo"));
// -> "令和元"
```

## Formal verification (Lean 4)

[`lean/`](./lean) contains a Lean 4 model of the conversion and proofs of its properties.

| Theorem                                                                      | Statement                                                                                        |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `key_le_iff_lexLe`                                                           | Comparing keys `year * 10000 + month * 100 + day` is the same as comparing dates chronologically |
| `eraOfKey_eq_some_iff`                                                       | Era lookup returns an era exactly when `start ≤ date < next era's start` (correctness)           |
| `eraOfKey_eq_none_iff`                                                       | There is no era only for dates before the start of Meiji                                         |
| `inRange_unique` / `exists_inRange`                                          | Era spans do not overlap and cover every day from Meiji on                                       |
| `eraOf_eq_some_iff`                                                          | The result is the newest era that started on or before the date                                  |
| `eraOf_mono`                                                                 | Eras never go backwards as dates advance                                                         |
| `one_le_eraYear` / `eraYear_eq_one_iff`                                      | The era year is at least 1, and is 1 ("元") only in the year the era started                     |
| `render_first_year` and others                                               | Properties of the formatted output ("元" for the first year, Gregorian year before Meiji)        |
| `dateOfEra_eq_some_iff` / `monthOfEra_eq_some_iff` / `yearOfEra_eq_some_iff` | Converting back returns exactly the dates, months and years that have that era and era year      |

`lean/WarekiTest` adds property-based checks with [Plausible](https://github.com/leanprover-community/plausible), run by `lake test`,
including a conjecture it refutes (no era lasts more than 64 years; Reiwa 65 is 2083).

The TypeScript implementation is checked against test vectors (`lean/vectors.json`, about 4,300 cases, including days that do not exist) printed by the Lean reference implementation.

```sh
# Check the proofs (requires elan; Mathlib's cache: cd lean && lake exe cache get)
pnpm proof
# Plausible checks
cd lean && lake test
# Regenerate the test vectors
pnpm proof:vectors
```

## Development

```sh
pnpm install
pnpm test          # Vitest: unit and property-based (fast-check) tests, in 5 time zones
pnpm test:mutation # mutator mutation testing (no surviving mutant allowed)
pnpm check         # type check (TypeScript 7), including the type tests
pnpm lint          # oxlint, including type-aware rules (tsgolint)
pnpm format        # oxfmt
pnpm build         # tsdown (ESM + type declarations), checked by publint and arethetypeswrong
```

### Testing strategy

- **Formal proofs** (`lean/`): the conversion rules are proved correct in Lean 4.
- **Conformance vectors** (`test/vectors.test.ts`): the TypeScript code is compared with the Lean reference implementation.
- **Property-based tests** (`test/properties.test.ts`): the Lean theorems are checked against the TypeScript code on random inputs with [fast-check](https://fast-check.dev/), and the results are compared with ICU's Japanese calendar (`Intl`).
- **Time zones**: every test runs in UTC, Asia/Tokyo, America/Los_Angeles, Pacific/Kiritimati (UTC+14) and Pacific/Pago_Pago (UTC−11) as separate Vitest projects.
- **Type tests** (`test/*.test-d.ts`): the public types are checked with `expectTypeOf` by `pnpm check`.
- **Mutation testing**: [mutator](https://github.com/mizchi/mutator) changes the source in small ways and checks that some test fails for each change.

pnpm refuses to install package versions published less than a day ago (`minimumReleaseAge`), and Dependabot waits for the same period.

## Releasing

Releases are automated with [Changesets](https://github.com/changesets/changesets) and published with
[npm trusted publishing](https://docs.npmjs.com/trusted-publishers) from GitHub Actions, so there is no
npm token anywhere and every version carries a
[provenance attestation](https://docs.npmjs.com/generating-provenance-statements).

1. In a pull request that changes the package, run `pnpm changeset`, pick the bump and describe the change. This adds a file to `.changeset/`.
2. When it is merged, the release workflow (`.github/workflows/release.yml`) opens or updates a "chore: release" pull request that bumps `package.json` and writes `CHANGELOG.md`.
3. Merging that pull request [stages](https://docs.npmjs.com/staged-publishing) the version on npm once CI passes on `main`, tags `vX.Y.Z` and creates a GitHub release. The version cannot be installed yet.
4. A maintainer reviews the version under **Staged Packages** on npmjs.com and approves it with 2FA. This publishes it.

If a staged version is rejected, delete its tag and GitHub release: they were created in step 3.
Nothing is published until step 4. `pnpm changeset status` shows what the next release will be.

One-time setup on npmjs.com, by a maintainer of the `wareki` package: in the package's **Settings → Trusted Publisher**,
choose GitHub Actions with owner `takumi0h`, repository `wareki` and workflow `release.yml`, and leave
`npm publish` unchecked under the allowed actions, so that every version needs an approval. The maintainer needs 2FA on npm.
The repository also needs **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests**.
