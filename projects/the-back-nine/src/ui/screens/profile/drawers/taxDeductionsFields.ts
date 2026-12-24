/**
 * src/ui/screens/profile/drawers/taxDeductionsFields.ts: the pure half of Income's Tax deductions drawer (lane tax-b5). One
 * box today: the loss carried into the plan's first year. The year is saved beside the figure, so a plan whose first year
 * moves on never uses up a figure from an older return (`src/intake/lossCarryover.ts`).
 */
import { lossFromAnotherYear } from '@intake/lossCarryover'
import type { ScenarioDraft } from '@store/memoryModel'
import type { FieldErrors } from './drawerSave'

export interface TaxDeductionsForm {
  readonly loss: number | undefined
}
export type TaxDeductionsField = keyof TaxDeductionsForm

/** A figure for another year opens the box blank: it answers another year's question, and the drawer quotes it above. */
export const taxDeductionsFormFrom = (d: ScenarioDraft): TaxDeductionsForm => ({ loss: lossFromAnotherYear(d) ? undefined : d.lossCarryover?.amount })

/** Cleared, the box removes the key (not answered); a typed 0 is kept as his answer. An untouched box changes nothing, so an
 *  older year's figure stays until a newer one takes its place. */
export function buildTaxDeductions(
  d: ScenarioDraft,
  seed: TaxDeductionsForm,
  form: TaxDeductionsForm,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<TaxDeductionsField> } {
  if (form.loss === seed.loss) return { ok: true, draft: d }
  const { lossCarryover: _gone, ...rest } = d
  return { ok: true, draft: form.loss === undefined ? rest : { ...rest, lossCarryover: { amount: form.loss, year: d.startCalendarYear } } }
}

/** No walk rule names this card's fields: the box refuses what isn't a dollar amount by itself. */
export const ownTaxDeductionsField = (): TaxDeductionsField | null => null
