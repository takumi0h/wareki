import Plausible
import Wareki.Basic

/-!
# Property-based tests with Plausible

Plausible looks for counter-examples on random inputs. Unlike the theorems in `Wareki.Proofs`,
a passing check is evidence, not a proof; it is useful for trying out a conjecture before
proving it, or for properties that are not worth a proof.

Each check is wrapped in `#guard_msgs`, so `lake test` fails if the expected result changes.
-/

open Wareki Plausible

/-- A `Valid` date in 1850–2100 built from three arbitrary naturals (it may not exist) -/
def sample (i m d : Nat) : CalendarDate :=
  ⟨((1850 + i % 251 : Nat) : Int), ((m % 12 + 1 : Nat) : Int), ((d % 31 + 1 : Nat) : Int)⟩

/-- Fixed seed so that the results are reproducible -/
def cfg : Configuration := { numInst := 1000, maxSize := 300, randomSeed := some 42 }

/-- The leap-year rule repeats every 400 years. -/
def leapCycle (y : Int) : Bool :=
  isLeapYear y == isLeapYear (y + 400)

/-- A year has 365 days, or 366 in a leap year. -/
def yearLength (y : Int) : Bool :=
  ((List.range 12).map fun m => daysInMonth y ((m + 1 : Nat) : Int)).foldl (· + ·) 0 ==
    if isLeapYear y then 366 else 365

/-- `renderInput` gives `"NaN"` exactly for dates that do not exist. -/
def nanIffNotReal (i m d : Nat) : Bool :=
  let date := sample i m d
  (renderInput date == "NaN") == !date.isReal

/-- The day after the last day of a month does not exist. -/
def pastMonthEnd (i m : Nat) : Bool :=
  let date := sample i m 0
  !(CalendarDate.isReal ⟨date.year, date.month, daysInMonth date.year date.month + 1⟩)

/-- info: Unable to find a counter-example -/
#guard_msgs in
#eval Testable.check (∀ y : Int, leapCycle y = true) cfg

/-- info: Unable to find a counter-example -/
#guard_msgs in
#eval Testable.check (∀ y : Int, yearLength y = true) cfg

/-- info: Unable to find a counter-example -/
#guard_msgs in
#eval Testable.check (∀ i m d : Nat, nanIffNotReal i m d = true) cfg

/-- info: Unable to find a counter-example -/
#guard_msgs in
#eval Testable.check (∀ i m : Nat, pastMonthEnd i m = true) cfg

/-- Conjecture: no era lasts more than 64 years (Shōwa, the longest so far).
It is false: Reiwa 65 is 2083, and Plausible finds such a date. -/
def atMost64Years (i m d : Nat) : Bool :=
  let date := sample i m d
  match eraOf date with
  | some e => decide (eraYear e date ≤ 64)
  | none => true

/-- error: Found a counter-example! -/
#guard_msgs in
#eval Testable.check (∀ i m d : Nat, atMost64Years i m d = true) { cfg with quiet := true }
