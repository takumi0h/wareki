# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Lean 4 による変換仕様の形式化と証明（`lean/`）。元号判定の正しさ・一意性・網羅性・単調性、元号年の性質などを証明
- Lean の参照実装から生成したテストベクタによる TypeScript 実装の適合テスト
- `toWarekiParts`, `findEra`, `toCalendarDate`, `ERAS` と型 `Era`, `EraCode`, `CalendarDate`, `WarekiParts` を公開
- 複数タイムゾーンでのテスト
- ESM + CommonJS dual output support
- TypeScript type exports (`Options`, `WarekiResult`, `DateInput`)
- Named export `wareki` (default export preserved)
- Date object input support
- JSDoc documentation
- GitHub Actions CI with matrix testing (Node.js 22, 24, 26) and a Lean proof-check job
- Codecov coverage reporting
- Pre-commit hooks with Husky + lint-staged

### Changed

- 内部構成を `calendar` / `eras` / `wareki` モジュールに分割し、日付を暦日（年・月・日）として比較するよう整理
- ビルドを `tsc` 2 構成から tsdown（ESM `lib/index.js` + CJS `lib/index.cjs` + 型定義、publint チェック付き）に変更
- TypeScript 7、Vitest 5、oxlint / oxfmt、lint-staged 17、pnpm 12 に更新
- 必要な Node.js を 22.12 以上に変更
- Migrated from npm to pnpm
- Replaced CircleCI with GitHub Actions
- Replaced ESLint + Prettier with oxlint + oxfmt
- Updated TypeScript target to ES2022

### Fixed

- 改元日の判定が実行環境のタイムゾーンに依存していた問題を修正。`"YYYY-MM-DD"` は常に書かれた日付どおり、`Date`・タイムスタンプは年と同じくローカル時刻の日付で判定する
  （例: 以前は日本時間など UTC より東のタイムゾーンで `wareki(new Date(2019, 4, 1))` や `wareki("2019/05/01")` が「平成31」になっていた）
- 有効でなかった `oxfmt.toml` を `.oxfmtrc.json` に置き換え

### Removed

- `tsconfig.esm.json` / `tsconfig.cjs.json`（tsdown に統合）
- Babel configuration (unused)
- TSLint configuration (deprecated)
- Renovate configuration (using Dependabot)
