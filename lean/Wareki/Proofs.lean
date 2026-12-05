import Wareki.Basic

/-!
# 和暦変換の性質の証明
-/

namespace Wareki

/-! ## 暦日とキー -/

/-- 妥当な暦日では、キーの大小と暦日の辞書式順序が一致する。
したがって元号判定をキーの比較で行ってよい。 -/
theorem key_le_iff_lexLe {a b : CalendarDate} (ha : a.Valid) (hb : b.Valid) :
    a.key ≤ b.key ↔ a.LexLe b := by
  unfold CalendarDate.Valid at ha hb
  unfold CalendarDate.key CalendarDate.LexLe
  constructor
  · intro h
    omega
  · intro h
    omega

/-- 妥当な暦日では、キーが等しいことと暦日が等しいことは同値。 -/
theorem key_inj {a b : CalendarDate} (ha : a.Valid) (hb : b.Valid) (h : a.key = b.key) :
    a = b := by
  obtain ⟨y₁, m₁, d₁⟩ := a
  obtain ⟨y₂, m₂, d₂⟩ := b
  simp only [CalendarDate.Valid, CalendarDate.key] at ha hb h
  simp only [CalendarDate.mk.injEq]
  omega

/-- 改元日はすべて妥当な暦日 -/
theorem start_valid (e : Era) : e.start.Valid := by
  unfold CalendarDate.Valid
  cases e <;> decide

/-- 元号の期間は改元日から始まる -/
theorem inRange_start (e : Era) : e.InRange e.start.key := by
  cases e <;> simp only [Era.InRange] <;> decide

/-! ## 元号判定の正しさ -/

theorem eraOfKey_of_inRange {e : Era} {k : Int} (h : e.InRange k) : eraOfKey k = some e := by
  cases e <;> simp only [Era.InRange] at h <;> unfold eraOfKey <;> (repeat' split) <;>
    first | rfl | omega

theorem inRange_of_eraOfKey {e : Era} {k : Int} (h : eraOfKey k = some e) : e.InRange k := by
  unfold eraOfKey at h
  repeat' split at h
  all_goals cases h
  all_goals (simp only [Era.InRange]; omega)

/-- **正しさ**: `eraOfKey` が元号 `e` を返すのは、キーが `e` の期間内にあるときに限る。 -/
theorem eraOfKey_eq_some_iff (k : Int) (e : Era) : eraOfKey k = some e ↔ e.InRange k :=
  ⟨inRange_of_eraOfKey, eraOfKey_of_inRange⟩

/-- 明治より前でだけ元号が無い。 -/
theorem eraOfKey_eq_none_iff (k : Int) : eraOfKey k = none ↔ k < 18680125 := by
  unfold eraOfKey
  constructor
  · intro h
    repeat' split at h
    all_goals (first | omega | cases h)
  · intro h
    repeat' split
    all_goals (first | rfl | omega)

/-- **一意性**: 元号の期間は互いに重ならない。 -/
theorem inRange_unique {e₁ e₂ : Era} {k : Int} (h₁ : e₁.InRange k) (h₂ : e₂.InRange k) :
    e₁ = e₂ :=
  Option.some.inj ((eraOfKey_of_inRange h₁).symm.trans (eraOfKey_of_inRange h₂))

/-- **網羅性**: 明治以降のどの日もいずれかの元号の期間に入る。 -/
theorem exists_inRange {k : Int} (h : 18680125 ≤ k) : ∃ e : Era, e.InRange k := by
  cases hk : eraOfKey k with
  | none =>
    have := (eraOfKey_eq_none_iff k).mp hk
    omega
  | some e => exact ⟨e, inRange_of_eraOfKey hk⟩

/-- `eraOf` は「改元日がその日以前である元号のうち最も新しいもの」を返す。 -/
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
    -- 含意を選言に直して omega で扱えるようにする
    have later : ∀ e' : Era, ¬(e'.start.key ≤ d.key) ∨ e'.ord ≤ e.ord := fun e' =>
      if hc : e'.start.key ≤ d.key then Or.inr (h' e' hc) else Or.inl hc
    have ht := later .taisho
    have hs := later .showa
    have hh := later .heisei
    have hr := later .reiwa
    cases e <;>
      simp only [Era.InRange, Era.ord, Era.start, CalendarDate.key] at h ht hs hh hr ⊢ <;> omega

/-- 改元日にはその元号になる。 -/
theorem eraOf_start (e : Era) : eraOf e.start = some e :=
  eraOfKey_of_inRange (inRange_start e)

/-- **単調性**: 時間が進むと元号は戻らない。 -/
theorem eraOfKey_mono {k₁ k₂ : Int} {e₁ e₂ : Era} (hk : k₁ ≤ k₂)
    (h₁ : eraOfKey k₁ = some e₁) (h₂ : eraOfKey k₂ = some e₂) : e₁.ord ≤ e₂.ord := by
  have r₁ := inRange_of_eraOfKey h₁
  have r₂ := inRange_of_eraOfKey h₂
  cases e₁ <;> cases e₂ <;> simp only [Era.InRange, Era.ord] at r₁ r₂ ⊢ <;> omega

theorem eraOf_mono {d₁ d₂ : CalendarDate} {e₁ e₂ : Era} (hd : d₁.key ≤ d₂.key)
    (h₁ : eraOf d₁ = some e₁) (h₂ : eraOf d₂ = some e₂) : e₁.ord ≤ e₂.ord :=
  eraOfKey_mono hd h₁ h₂

/-! ## 元号年 -/

/-- 妥当な暦日なら元号年は 1 以上（「0 年」や負の年は出ない）。 -/
theorem one_le_eraYear {d : CalendarDate} {e : Era} (hd : d.Valid) (h : eraOf d = some e) :
    1 ≤ eraYear e d := by
  have hr := inRange_of_eraOfKey h
  unfold CalendarDate.Valid at hd
  unfold eraYear
  cases e <;> simp only [Era.InRange, Era.start, CalendarDate.key] at hr ⊢ <;> omega

/-- 元号年が 1（元年）なのは改元の年に限る。 -/
theorem eraYear_eq_one_iff (e : Era) (d : CalendarDate) :
    eraYear e d = 1 ↔ d.year = e.start.year := by
  unfold eraYear
  omega

/-! ## 表記 -/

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

/-! ## 改元日前後の具体例

表記文字列そのものは `Main.lean` が出力するテストベクタで TypeScript 実装と突き合わせる。 -/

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
