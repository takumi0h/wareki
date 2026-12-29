/-!
# Specification of the wareki conversion

Reference model of the TypeScript implementation (`src/`).

* `CalendarDate`: a calendar date without a time zone (`src/calendar.ts`)
* `Era` / `Era.start`: eras and their start dates (`src/eras.ts`)
* `eraOf`: the era a date belongs to (`partsOf` in `src/wareki.ts`)
* `render`: the formatted era year (`toWareki` in `src/wareki.ts`, with `unit: false`)
* `dateOfEra` / `monthOfEra` / `yearOfEra`: the inverse, from an era year to a date, month or year
  (`fromWareki` in `src/from-wareki.ts`)
-/

namespace Wareki

/-- A calendar date -/
structure CalendarDate where
  year : Int
  month : Int
  day : Int
  deriving Repr, DecidableEq

/-- The month is in 1–12 and the day in 1–31 -/
def CalendarDate.Valid (d : CalendarDate) : Prop :=
  1 ≤ d.month ∧ d.month ≤ 12 ∧ 1 ≤ d.day ∧ d.day ≤ 31

/-- Leap year in the proleptic Gregorian calendar -/
def isLeapYear (y : Int) : Bool :=
  (y % 4 == 0 && y % 100 != 0) || y % 400 == 0

/-- Number of days in a month -/
def daysInMonth (y m : Int) : Int :=
  if m = 2 then (if isLeapYear y then 29 else 28)
  else if m = 4 ∨ m = 6 ∨ m = 9 ∨ m = 11 then 30
  else 31

/-- The date exists in the proleptic Gregorian calendar (stronger than `Valid`) -/
def CalendarDate.isReal (d : CalendarDate) : Bool :=
  decide (1 ≤ d.month ∧ d.month ≤ 12 ∧ 1 ≤ d.day ∧ d.day ≤ daysInMonth d.year d.month)

/-- Lexicographic (chronological) order on dates -/
def CalendarDate.LexLe (a b : CalendarDate) : Prop :=
  a.year < b.year ∨ (a.year = b.year ∧ (a.month < b.month ∨ (a.month = b.month ∧ a.day ≤ b.day)))

/-- Integer key used for comparison (`toKey` in `src/calendar.ts`) -/
def CalendarDate.key (d : CalendarDate) : Int :=
  d.year * 10000 + d.month * 100 + d.day

/-- Eras since Meiji, oldest first -/
inductive Era where
  | meiji
  | taisho
  | showa
  | heisei
  | reiwa
  deriving Repr, DecidableEq

/-- Position in chronological order -/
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

/-- First day of the era -/
def Era.start : Era → CalendarDate
  | .meiji => ⟨1868, 1, 25⟩
  | .taisho => ⟨1912, 7, 30⟩
  | .showa => ⟨1926, 12, 25⟩
  | .heisei => ⟨1989, 1, 8⟩
  | .reiwa => ⟨2019, 5, 1⟩

/-- The span of an era: the half-open key interval `[start, next era start)` -/
def Era.InRange : Era → Int → Prop
  | .meiji, k => Era.meiji.start.key ≤ k ∧ k < Era.taisho.start.key
  | .taisho, k => Era.taisho.start.key ≤ k ∧ k < Era.showa.start.key
  | .showa, k => Era.showa.start.key ≤ k ∧ k < Era.heisei.start.key
  | .heisei, k => Era.heisei.start.key ≤ k ∧ k < Era.reiwa.start.key
  | .reiwa, k => Era.reiwa.start.key ≤ k

/-- The era of a key: the first era, newest first, whose start key is `≤` the key. -/
def eraOfKey (k : Int) : Option Era :=
  if Era.reiwa.start.key ≤ k then some .reiwa
  else if Era.heisei.start.key ≤ k then some .heisei
  else if Era.showa.start.key ≤ k then some .showa
  else if Era.taisho.start.key ≤ k then some .taisho
  else if Era.meiji.start.key ≤ k then some .meiji
  else none

/-- The era a date belongs to -/
def eraOf (d : CalendarDate) : Option Era :=
  eraOfKey d.key

/-- Year within the era (the first year is 1) -/
def eraYear (e : Era) (d : CalendarDate) : Int :=
  d.year - e.start.year + 1

/-- Year label: the first year is written "元" -/
def yearLabel (n : Int) : String :=
  if n = 1 then "元" else toString n

/-- The formatted era year; the Gregorian year before Meiji. -/
def render (d : CalendarDate) : String :=
  match eraOf d with
  | some e => e.name ++ yearLabel (eraYear e d)
  | none => toString d.year

/-- The result for any input: `render` for dates that exist, `none` otherwise
(`toWareki(…)` in TypeScript, where `none` is `undefined`). -/
def renderInput (d : CalendarDate) : Option String :=
  if d.isReal then some (render d) else none

/-- Gregorian year of year `n` of an era, the inverse of `eraYear` -/
def gregorianYear (e : Era) (n : Int) : Int :=
  e.start.year + n - 1

/-- The date with the given era year, month and day, if it exists and belongs to the era -/
def dateOfEra (e : Era) (n m d : Int) : Option CalendarDate :=
  let date : CalendarDate := ⟨gregorianYear e n, m, d⟩
  if date.isReal = true ∧ eraOf date = some e then some date else none

/-- The Gregorian year of a month of an era year, if its first or last day belongs to the era -/
def monthOfEra (e : Era) (n m : Int) : Option Int :=
  let y := gregorianYear e n
  if (dateOfEra e n m 1).isSome = true ∨ (dateOfEra e n m (daysInMonth y m)).isSome = true
  then some y else none

/-- The Gregorian year of an era year, if its first or last day belongs to the era -/
def yearOfEra (e : Era) (n : Int) : Option Int :=
  let y := gregorianYear e n
  if eraOf ⟨y, 1, 1⟩ = some e ∨ eraOf ⟨y, 12, 31⟩ = some e then some y else none

end Wareki
