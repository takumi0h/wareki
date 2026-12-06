import Wareki.Basic

/-!
Prints the conformance test vectors (`vectors.json`) for the TypeScript implementation.

    lake exe gen-vectors > vectors.json
-/

open Wareki

def pad (n : Int) (width : Nat) : String :=
  let s := toString n
  "".pushn '0' (width - s.length) ++ s

/-- Days checked in every year: era start dates and the days before them, year start and end,
month ends, and days that only exist in some years or never (`null`) -/
def sampleDays : List (Int × Int) :=
  [(1, 1), (1, 7), (1, 8), (1, 24), (1, 25), (2, 28), (2, 29), (2, 30), (4, 30), (4, 31),
    (5, 1), (6, 31), (7, 29), (7, 30), (12, 24), (12, 25), (12, 31)]

def dates : List CalendarDate :=
  (List.range 251).flatMap fun i =>
    sampleDays.map fun (m, d) => ({ year := ((1850 + i : Nat) : Int), month := m, day := d } : CalendarDate)

def main : IO Unit := do
  let rows := dates.map fun d =>
    let expected := match renderInput d with
      | some s => s!"\"{s}\""
      | none => "null"
    s!"  [\"{pad d.year 4}-{pad d.month 2}-{pad d.day 2}\", {expected}]"
  IO.println ("[\n" ++ ",\n".intercalate rows ++ "\n]")
