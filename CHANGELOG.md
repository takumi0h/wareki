# Changelog

## 2.0.0

### Major Changes

- [#877](https://github.com/takumi0h/wareki/pull/877) [`c6513aa`](https://github.com/takumi0h/wareki/commit/c6513aac5efcec083a15013b4f9fae28446f424a) Thanks [@takumi0h](https://github.com/takumi0h)! - Convert in both directions, accept Temporal, and only accept dates that exist

  **Breaking changes**

  - ESM-only. CommonJS code can still `require("wareki")`; the function is the `default` property, as before
  - Requires Node.js 22.12 or later
  - The result is always a string, or `undefined` for an invalid date. Before Meiji it is the Gregorian year as a string (`"1868"` instead of `1868`), and invalid input returns `undefined` instead of `NaN`
  - Only dates that exist are accepted. `"2019-02-29"` and `"2019-04-31"` return `undefined` instead of rolling over into the next month

  **New**

  - `toWareki` is the new name of the conversion. `wareki` and the default export remain as aliases
  - `toWareki` option `format`: `"date"` (`"令和元年5月1日"`) or a pattern of Unicode date fields (`"GGGGGy.M.d"` for `"R1.5.1"`)
  - `fromWareki` converts era years, months and dates back to the Gregorian calendar: `"平成30年"`, `"令和元年5月"`, `"令和元年5月1日"`, `"R1.5.1"`. With `{ as: "date" }` it returns a `Date`
  - `toWarekiYears` lists the era years of a Gregorian year: `2019` gives `["平成31", "令和元"]`
  - `toWarekiParts` returns the era and the era year, and `ERAS` lists the eras
  - `Date`, `Temporal.PlainDate`, `PlainDateTime`, `ZonedDateTime`, `Instant` and plain `{ year, month, day }` objects are accepted
  - TypeScript types for every input and result

  **Fixes**

  - Era boundaries no longer depend on the time zone. East of UTC, such as in Japan, `wareki(new Date(2019, 4, 1))` and `wareki("2019/05/01")` used to return `"平成31"`
  - `"YYYY-MM-DD"` is always the literal date, and `"YYYY-MM"` and `"YYYY"` are the first day of the month or year

  **Internal**

  - The conversion rules are specified and proved in Lean 4, and the TypeScript code is tested against the specification
  - New toolchain: pnpm, tsdown, TypeScript 7, Vitest, oxlint and oxfmt, with mutation and property-based tests in five time zones
