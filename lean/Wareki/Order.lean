import Mathlib.Order.Monotone.Basic
import Mathlib.Order.WithBot
import Wareki.Proofs

/-!
# Eras as an order (Mathlib)

`eraOfKey_mono` in `Wareki.Proofs` states monotonicity by hand. With Mathlib's order library the
same fact becomes `Monotone` for a map into `WithBot Era`, where `⊥` stands for "before Meiji".
-/

namespace Wareki

theorem Era.ord_injective : Function.Injective Era.ord := by
  intro a b h
  cases a <;> cases b <;> simp_all [Era.ord]

/-- Eras ordered chronologically -/
instance : PartialOrder Era := PartialOrder.lift Era.ord Era.ord_injective

theorem Era.le_iff_ord_le {a b : Era} : a ≤ b ↔ a.ord ≤ b.ord := Iff.rfl

/-- Era lookup into `WithBot Era`: `⊥` before Meiji -/
def eraOfKey' (k : Int) : WithBot Era := eraOfKey k

/-- **Monotonicity** in Mathlib's terms: later dates never have an earlier era. -/
theorem eraOfKey'_monotone : Monotone eraOfKey' := by
  intro a b hab
  unfold eraOfKey'
  cases ha : eraOfKey a with
  | none => exact bot_le
  | some e₁ =>
    cases hb : eraOfKey b with
    | none =>
      exfalso
      have h₁ := inRange_of_eraOfKey ha
      have h₂ := (eraOfKey_eq_none_iff b).mp hb
      cases e₁ <;> simp only [Era.InRange, Era.start, CalendarDate.key] at h₁ h₂ <;> omega
    | some e₂ => exact WithBot.coe_le_coe.mpr (eraOfKey_mono hab ha hb)

end Wareki
