import Wareki.Basic

/-!
# Proofs of properties of the wareki conversion
-/

namespace Wareki

/-! ## Dates and keys -/

/-- For valid dates, key order coincides with chronological order,
so eras can be looked up by comparing keys. -/
theorem key_le_iff_lexLe {a b : CalendarDate} (ha : a.Valid) (hb : b.Valid) :
    a.key ≤ b.key ↔ a.LexLe b := by
  unfold CalendarDate.Valid at ha hb
  unfold CalendarDate.key CalendarDate.LexLe
  omega

/-- For valid dates, equal keys mean equal dates. -/
theorem key_inj {a b : CalendarDate} (ha : a.Valid) (hb : b.Valid) (h : a.key = b.key) :
    a = b := by
  obtain ⟨y₁, m₁, d₁⟩ := a
  obtain ⟨y₂, m₂, d₂⟩ := b
  simp only [CalendarDate.Valid, CalendarDate.key] at ha hb h
  simp only [CalendarDate.mk.injEq]
  omega

/-- Every era start date is a valid date -/
theorem start_valid (e : Era) : e.start.Valid := by
  unfold CalendarDate.Valid
  cases e <;> decide

/-- An era's span begins on its start date -/
theorem inRange_start (e : Era) : e.InRange e.start.key := by
  cases e <;> simp only [Era.InRange] <;> decide

/-! ## Correctness of era lookup -/

theorem eraOfKey_of_inRange {e : Era} {k : Int} (h : e.InRange k) : eraOfKey k = some e := by
  cases e <;> simp only [Era.InRange] at h <;> unfold eraOfKey <;> (repeat' split) <;>
    first | rfl | (simp only [Era.start, CalendarDate.key] at *; omega)

theorem inRange_of_eraOfKey {e : Era} {k : Int} (h : eraOfKey k = some e) : e.InRange k := by
  unfold eraOfKey at h
  repeat' split at h
  all_goals cases h
  all_goals (simp only [Era.InRange]; omega)

/-- **Correctness**: `eraOfKey` returns `e` exactly when the key lies within `e`'s span. -/
theorem eraOfKey_eq_some_iff (k : Int) (e : Era) : eraOfKey k = some e ↔ e.InRange k :=
  ⟨inRange_of_eraOfKey, eraOfKey_of_inRange⟩

/-- There is no era exactly before Meiji. -/
theorem eraOfKey_eq_none_iff (k : Int) : eraOfKey k = none ↔ k < Era.meiji.start.key := by
  unfold eraOfKey
  constructor
  · intro h
    repeat' split at h
    all_goals (first | omega | cases h)
  · intro h
    repeat' split
    all_goals (first | rfl | (simp only [Era.start, CalendarDate.key] at *; omega))

/-- **Uniqueness**: era spans do not overlap. -/
theorem inRange_unique {e₁ e₂ : Era} {k : Int} (h₁ : e₁.InRange k) (h₂ : e₂.InRange k) :
    e₁ = e₂ :=
  Option.some.inj ((eraOfKey_of_inRange h₁).symm.trans (eraOfKey_of_inRange h₂))

/-- **Exhaustiveness**: every day from Meiji on lies in some era's span. -/
theorem exists_inRange {k : Int} (h : Era.meiji.start.key ≤ k) : ∃ e : Era, e.InRange k := by
  cases hk : eraOfKey k with
  | none =>
    have := (eraOfKey_eq_none_iff k).mp hk
    omega
  | some e => exact ⟨e, inRange_of_eraOfKey hk⟩

/-- `eraOf` returns the newest era that started on or before the date. -/
theorem eraOf_eq_some_iff (d : CalendarDate) (e : Era) :
    eraOf d = some e ↔
      e.start.key ≤ d.key ∧ ∀ e' : Era, e'.start.key ≤ d.key → e'.ord ≤ e.ord := by
  unfold eraOf
  rw [eraOfKey_eq_some_iff]
  constructor
  · intro h
    refine ⟨?_, fun e' h' => ?_⟩
    · cases e <;> simp only [Era.InRange, Era.start, CalendarDate.key] at h ⊢ <;> omega
    · cases e <;> cases e' <;>
        simp only [Era.InRange, Era.ord, Era.start, CalendarDate.key] at h h' ⊢ <;> omega
  · intro ⟨h, h'⟩
    -- Turn the implications into disjunctions so that omega can use them
    have later : ∀ e' : Era, ¬(e'.start.key ≤ d.key) ∨ e'.ord ≤ e.ord := fun e' =>
      if hc : e'.start.key ≤ d.key then Or.inr (h' e' hc) else Or.inl hc
    have ht := later .taisho
    have hs := later .showa
    have hh := later .heisei
    have hr := later .reiwa
    cases e <;>
      simp only [Era.InRange, Era.ord, Era.start, CalendarDate.key] at h ht hs hh hr ⊢ <;> omega

/-- An era's start date belongs to that era. -/
theorem eraOf_start (e : Era) : eraOf e.start = some e :=
  eraOfKey_of_inRange (inRange_start e)

/-- **Monotonicity**: eras never go backwards in time. -/
theorem eraOfKey_mono {k₁ k₂ : Int} {e₁ e₂ : Era} (hk : k₁ ≤ k₂)
    (h₁ : eraOfKey k₁ = some e₁) (h₂ : eraOfKey k₂ = some e₂) : e₁.ord ≤ e₂.ord := by
  have r₁ := inRange_of_eraOfKey h₁
  have r₂ := inRange_of_eraOfKey h₂
  cases e₁ <;> cases e₂ <;>
    simp only [Era.InRange, Era.ord, Era.start, CalendarDate.key] at r₁ r₂ ⊢ <;> omega

theorem eraOf_mono {d₁ d₂ : CalendarDate} {e₁ e₂ : Era} (hd : d₁.key ≤ d₂.key)
    (h₁ : eraOf d₁ = some e₁) (h₂ : eraOf d₂ = some e₂) : e₁.ord ≤ e₂.ord :=
  eraOfKey_mono hd h₁ h₂

/-! ## Era years -/

/-- For a valid date the era year is at least 1 (never year 0 or negative). -/
theorem one_le_eraYear {d : CalendarDate} {e : Era} (hd : d.Valid) (h : eraOf d = some e) :
    1 ≤ eraYear e d := by
  have hr := inRange_of_eraOfKey h
  unfold CalendarDate.Valid at hd
  unfold eraYear
  cases e <;> simp only [Era.InRange, Era.start, CalendarDate.key] at hr ⊢ <;> omega

/-- The era year is 1 (written "元") exactly in the year the era started. -/
theorem eraYear_eq_one_iff (e : Era) (d : CalendarDate) :
    eraYear e d = 1 ↔ d.year = e.start.year := by
  unfold eraYear
  omega

/-! ## Formatting -/

theorem render_of_none {d : CalendarDate} (h : eraOf d = none) : render d = toString d.year := by
  simp [render, h]

theorem render_first_year {d : CalendarDate} {e : Era} (h : eraOf d = some e)
    (hy : d.year = e.start.year) : render d = e.name ++ "元" := by
  have h1 : eraYear e d = 1 := (eraYear_eq_one_iff e d).mpr hy
  simp [render, h, h1, yearLabel]

theorem render_later_year {d : CalendarDate} {e : Era} (h : eraOf d = some e)
    (hy : d.year ≠ e.start.year) : render d = e.name ++ toString (eraYear e d) := by
  have h1 : eraYear e d ≠ 1 := fun h' => hy ((eraYear_eq_one_iff e d).mp h')
  simp [render, h, h1, yearLabel]

/-! ## Dates that exist -/

theorem daysInMonth_le_31 (y m : Int) : daysInMonth y m ≤ 31 := by
  unfold daysInMonth
  repeat' split
  all_goals omega

/-- A date that exists is valid, so every theorem about valid dates applies to it. -/
theorem CalendarDate.valid_of_isReal {d : CalendarDate} (h : d.isReal = true) : d.Valid := by
  unfold CalendarDate.isReal at h
  simp only [decide_eq_true_eq] at h
  have := daysInMonth_le_31 d.year d.month
  unfold CalendarDate.Valid
  omega

/-- February 29 exists exactly in leap years. -/
theorem feb29_isReal (y : Int) : (CalendarDate.mk y 2 29).isReal = isLeapYear y := by
  unfold CalendarDate.isReal daysInMonth
  cases h : isLeapYear y <;> simp

theorem renderInput_of_isReal {d : CalendarDate} (h : d.isReal = true) :
    renderInput d = some (render d) := by
  simp [renderInput, h]

theorem renderInput_of_not_isReal {d : CalendarDate} (h : d.isReal = false) :
    renderInput d = none := by
  simp [renderInput, h]

example : (CalendarDate.mk 2019 2 29).isReal = false := by decide
example : (CalendarDate.mk 2020 2 29).isReal = true := by decide
example : (CalendarDate.mk 1900 2 29).isReal = false := by decide
example : (CalendarDate.mk 2000 2 29).isReal = true := by decide
example : (CalendarDate.mk 2019 4 31).isReal = false := by decide

/-! ## Conversion back to the Gregorian calendar -/

/-- **Inverse**: `dateOfEra` returns exactly the existing date with that era, era year, month
and day. -/
theorem dateOfEra_eq_some_iff (e : Era) (n m d : Int) (date : CalendarDate) :
    dateOfEra e n m d = some date ↔
      date.isReal = true ∧ eraOf date = some e ∧ eraYear e date = n ∧
        date.month = m ∧ date.day = d := by
  unfold dateOfEra
  constructor
  · intro h
    simp only [Option.ite_none_right_eq_some, Option.some.injEq] at h
    obtain ⟨⟨hr, he⟩, rfl⟩ := h
    refine ⟨hr, he, ?_, rfl, rfl⟩
    simp only [eraYear, gregorianYear]
    omega
  · rintro ⟨hr, he, rfl, rfl, rfl⟩
    have hy : gregorianYear e (eraYear e date) = date.year := by
      unfold gregorianYear eraYear
      omega
    simp [hy, hr, he]

/-- **Inverse**: `yearOfEra` returns a year exactly when some existing date in it has that era
and era year, so checking the first and last day of the year is enough. -/
theorem yearOfEra_eq_some_iff (e : Era) (n y : Int) :
    yearOfEra e n = some y ↔
      ∃ date : CalendarDate, date.isReal = true ∧ date.year = y ∧ eraOf date = some e ∧
        eraYear e date = n := by
  unfold yearOfEra
  constructor
  · intro h
    simp only [Option.ite_none_right_eq_some, Option.some.injEq] at h
    obtain ⟨he | he, rfl⟩ := h
    · refine ⟨_, ?_, rfl, he, ?_⟩
      · simp [CalendarDate.isReal, daysInMonth]
      · simp only [eraYear, gregorianYear]
        omega
    · refine ⟨_, ?_, rfl, he, ?_⟩
      · simp [CalendarDate.isReal, daysInMonth]
      · simp only [eraYear, gregorianYear]
        omega
  · rintro ⟨date, hr, rfl, he, rfl⟩
    have hy : gregorianYear e (eraYear e date) = date.year := by
      unfold gregorianYear eraYear
      omega
    have hv := CalendarDate.valid_of_isReal hr
    unfold CalendarDate.Valid at hv
    have h : eraOf ⟨date.year, 1, 1⟩ = some e ∨ eraOf ⟨date.year, 12, 31⟩ = some e := by
      unfold eraOf at he ⊢
      rw [eraOfKey_eq_some_iff] at he ⊢
      rw [eraOfKey_eq_some_iff]
      cases e <;> simp only [Era.InRange, Era.start, CalendarDate.key] at he ⊢ <;> omega
    simp [hy, h]

theorem le_daysInMonth (y m : Int) : 28 ≤ daysInMonth y m := by
  unfold daysInMonth
  repeat' split
  all_goals omega

/-- **Inverse**: `monthOfEra` returns a year exactly when some existing date in that month has that
era and era year, so checking the first and last day of the month is enough. -/
theorem monthOfEra_eq_some_iff (e : Era) (n m y : Int) :
    monthOfEra e n m = some y ↔
      ∃ date : CalendarDate, date.isReal = true ∧ date.year = y ∧ date.month = m ∧
        eraOf date = some e ∧ eraYear e date = n := by
  unfold monthOfEra
  simp only [Option.isSome_iff_exists, dateOfEra_eq_some_iff, Option.ite_none_right_eq_some,
    Option.some.injEq]
  constructor
  · rintro ⟨⟨date, hr, he, hn, hm, _⟩ | ⟨date, hr, he, hn, hm, _⟩, rfl⟩ <;>
      exact ⟨date, hr, by simp only [eraYear, gregorianYear] at hn ⊢; omega, hm, he, hn⟩
  · rintro ⟨date, hr, rfl, rfl, he, rfl⟩
    have hy : gregorianYear e (eraYear e date) = date.year := by
      unfold gregorianYear eraYear
      omega
    refine ⟨?_, hy⟩
    rw [hy]
    have h28 := le_daysInMonth date.year date.month
    have h31 := daysInMonth_le_31 date.year date.month
    have hd := hr
    simp only [CalendarDate.isReal, decide_eq_true_eq] at hd
    have h : eraOf ⟨date.year, date.month, 1⟩ = some e ∨
        eraOf ⟨date.year, date.month, daysInMonth date.year date.month⟩ = some e := by
      unfold eraOf at he ⊢
      rw [eraOfKey_eq_some_iff] at he ⊢
      rw [eraOfKey_eq_some_iff]
      cases e <;> simp only [Era.InRange, Era.start, CalendarDate.key] at he ⊢ <;> omega
    refine h.imp
      (fun h => ⟨⟨date.year, date.month, 1⟩, ?_, h, rfl, rfl, rfl⟩)
      (fun h => ⟨⟨date.year, date.month, daysInMonth date.year date.month⟩, ?_, h, rfl, rfl, rfl⟩) <;>
      · simp only [CalendarDate.isReal, decide_eq_true_eq]
        omega

/-! ## Concrete examples around era boundaries

The formatted strings are checked against the TypeScript implementation through the test
vectors printed by `Main.lean`. -/

example : eraOf ⟨1868, 1, 24⟩ = none := by decide
example : eraOf ⟨1868, 1, 25⟩ = some .meiji := by decide
example : eraOf ⟨1912, 7, 29⟩ = some .meiji ∧ eraYear .meiji ⟨1912, 7, 29⟩ = 45 := by decide
example : eraOf ⟨1912, 7, 30⟩ = some .taisho := by decide
example : eraOf ⟨1926, 12, 24⟩ = some .taisho ∧ eraYear .taisho ⟨1926, 12, 24⟩ = 15 := by decide
example : eraOf ⟨1926, 12, 25⟩ = some .showa := by decide
example : eraOf ⟨1989, 1, 7⟩ = some .showa ∧ eraYear .showa ⟨1989, 1, 7⟩ = 64 := by decide
example : eraOf ⟨1989, 1, 8⟩ = some .heisei := by decide
example : eraOf ⟨2019, 4, 30⟩ = some .heisei ∧ eraYear .heisei ⟨2019, 4, 30⟩ = 31 := by decide
example : eraOf ⟨2019, 5, 1⟩ = some .reiwa := by decide

end Wareki
