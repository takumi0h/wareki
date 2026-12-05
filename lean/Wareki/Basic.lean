/-!
# 和暦変換の仕様

TypeScript 実装 (`src/`) の参照モデル。

* `CalendarDate` … タイムゾーンを持たない暦日（`src/calendar.ts`）
* `Era` / `Era.start` … 元号と改元日（`src/eras.ts`）
* `eraOf` … 暦日が属する元号（`src/wareki.ts` の `findEra`）
* `render` … 和暦表記（`src/wareki.ts` の `wareki`、`unit: false`）
-/

namespace Wareki

/-- 暦日 -/
structure CalendarDate where
  year : Int
  month : Int
  day : Int
  deriving Repr, DecidableEq

/-- 月が 1–12、日が 1–31 の範囲にあること -/
def CalendarDate.Valid (d : CalendarDate) : Prop :=
  1 ≤ d.month ∧ d.month ≤ 12 ∧ 1 ≤ d.day ∧ d.day ≤ 31

/-- 暦日の辞書式順序 -/
def CalendarDate.LexLe (a b : CalendarDate) : Prop :=
  a.year < b.year ∨ (a.year = b.year ∧ (a.month < b.month ∨ (a.month = b.month ∧ a.day ≤ b.day)))

/-- 比較用の整数キー（`src/calendar.ts` の `toKey`） -/
def CalendarDate.key (d : CalendarDate) : Int :=
  d.year * 10000 + d.month * 100 + d.day

/-- 明治以降の元号（古い順） -/
inductive Era where
  | meiji
  | taisho
  | showa
  | heisei
  | reiwa
  deriving Repr, DecidableEq

/-- 古い順の通し番号 -/
def Era.ord : Era → Nat
  | .meiji => 0
  | .taisho => 1
  | .showa => 2
  | .heisei => 3
  | .reiwa => 4

def Era.name : Era → String
  | .meiji => "明治"
  | .taisho => "大正"
  | .showa => "昭和"
  | .heisei => "平成"
  | .reiwa => "令和"

/-- 改元日 -/
def Era.start : Era → CalendarDate
  | .meiji => ⟨1868, 1, 25⟩
  | .taisho => ⟨1912, 7, 30⟩
  | .showa => ⟨1926, 12, 25⟩
  | .heisei => ⟨1989, 1, 8⟩
  | .reiwa => ⟨2019, 5, 1⟩

/-- 元号の期間（キー上の半開区間 `[改元日, 次の改元日)`） -/
def Era.InRange : Era → Int → Prop
  | .meiji, k => 18680125 ≤ k ∧ k < 19120730
  | .taisho, k => 19120730 ≤ k ∧ k < 19261225
  | .showa, k => 19261225 ≤ k ∧ k < 19890108
  | .heisei, k => 19890108 ≤ k ∧ k < 20190501
  | .reiwa, k => 20190501 ≤ k

/-- キーが属する元号。改元日の新しい順に「改元日 ≤ キー」となる最初の元号を探す。 -/
def eraOfKey (k : Int) : Option Era :=
  if 20190501 ≤ k then some .reiwa
  else if 19890108 ≤ k then some .heisei
  else if 19261225 ≤ k then some .showa
  else if 19120730 ≤ k then some .taisho
  else if 18680125 ≤ k then some .meiji
  else none

/-- 暦日が属する元号 -/
def eraOf (d : CalendarDate) : Option Era :=
  eraOfKey d.key

/-- 元号での年（元年が 1） -/
def eraYear (e : Era) (d : CalendarDate) : Int :=
  d.year - e.start.year + 1

/-- 年の表記。1 年は「元」 -/
def yearLabel (n : Int) : String :=
  if n = 1 then "元" else toString n

/-- 和暦表記。明治より前は西暦。 -/
def render (d : CalendarDate) : String :=
  match eraOf d with
  | some e => e.name ++ yearLabel (eraYear e d)
  | none => toString d.year

end Wareki
