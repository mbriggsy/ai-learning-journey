/**
 * src/ui/screens/profile/drawers/taxDeductionsFields.ts: the pure half of Income's Tax deductions drawer (lane tax-b5): the
 * loss carried into the plan's first year, and what their tax return may deduct. The loss's year is saved beside the figure,
 * so a plan whose first year moves on never uses up a figure from an older return (`src/intake/lossCarryover.ts`). What
 * counts is decided once, in `src/intake/taxDeductions.ts`.
 */
import { lossFromAnotherYear } from '@intake/lossCarryover'
import { countedDeductions, iraShares } from '@intake/taxDeductions'
import { accountSources } from '@intake/intakeMap'
import { planCountsCare } from '@intake/longTermCare'
import type { DeductibleCost, LoanRecord, TaxDeductions } from '@shared/model'
import { bufferMoved } from '@intake/unsavedBuffer'
import type { ScenarioDraft } from '@store/memoryModel'
import { runsOn } from '../forOne'
import type { FieldErrors } from './drawerSave'

export interface TaxDeductionsForm {
  readonly loss: number | undefined
  readonly propertyTax: number | undefined
  /** Whether their expenses hold it; undefined while not answered. */
  readonly propertyTaxIn: boolean | undefined
  readonly giving: number | undefined
  readonly givingIn: boolean | undefined
  /** The home's loans, in the plan's order; a loan since deleted is gone from it. */
  readonly homeLoanIds: readonly string[]
  readonly medical: boolean
  readonly care: boolean
  readonly fromIra: boolean
}
export type TaxDeductionsField = keyof TaxDeductionsForm

/** A loss for another year opens its box blank: it answers another year's question, and the drawer quotes it above. */
export const taxDeductionsFormFrom = (d: ScenarioDraft): TaxDeductionsForm => {
  const said = d.taxDeductions
  return {
    loss: lossFromAnotherYear(d) ? undefined : d.lossCarryover?.amount,
    propertyTax: said?.propertyTax?.amount,
    propertyTaxIn: said?.propertyTax?.inExpenses,
    giving: said?.giving?.amount,
    givingIn: said?.giving?.inExpenses,
    homeLoanIds: countedDeductions(d).homeLoans.map((l) => l.id),
    medical: said?.medical === true,
    care: said?.care === true,
    fromIra: said?.giving?.fromIra === true,
  }
}

/** What the drawer asks: a question about something the plan lacks is never drawn. */
export interface TaxDeductionsAsks {
  /** Each cost's "in your expenses?" waits for a figure above $0. */
  readonly propertyTaxIn: boolean
  readonly givingIn: boolean
  readonly loans: readonly LoanRecord[]
  readonly care: boolean
  readonly fromIra: boolean
  /** Someone's pre-tax money is in an IRA today, so giving can come from one. */
  readonly hasIra: boolean
  /** An HSA pays part of the medical costs, and that part is no deduction. */
  readonly hasHsa: boolean
}

/** Whether someone's pre-tax money is in an IRA today: without one the run sends no giving from it. */
export const holdsIra = (d: ScenarioDraft): boolean => iraShares(accountSources(d).pretaxByPerson).some((share) => share > 0)

export function taxDeductionsAsks(d: ScenarioDraft, form: TaxDeductionsForm): TaxDeductionsAsks {
  const giving = (form.giving ?? 0) > 0
  // What the plan holds is what the run reads: with one of them passed, only the one left can need care.
  const run = runsOn(d)
  return {
    propertyTaxIn: (form.propertyTax ?? 0) > 0,
    givingIn: giving,
    loans: d.loans ?? [],
    care: form.medical && planCountsCare(run.longTermCareByPerson),
    fromIra: giving,
    hasIra: holdsIra(run),
    hasHsa: accountSources(run).hsa.length > 0,
  }
}

/** A cost with its answer; a cleared box has no answer to keep. */
const costFrom = (amount: number | undefined, inExpenses: boolean | undefined): DeductibleCost | undefined =>
  amount === undefined ? undefined : { amount, ...(inExpenses !== undefined ? { inExpenses } : {}) }

/** The saved record, one key per answer; undefined when nothing is answered. */
function deductionsFrom(form: TaxDeductionsForm): TaxDeductions | undefined {
  const propertyTax = costFrom(form.propertyTax, form.propertyTaxIn)
  const giving = costFrom(form.giving, form.givingIn)
  const said: TaxDeductions = {
    ...(propertyTax !== undefined ? { propertyTax } : {}),
    ...(giving !== undefined ? { giving: { ...giving, ...(form.fromIra && giving.amount > 0 ? { fromIra: true as const } : {}) } } : {}),
    ...(form.homeLoanIds.length > 0 ? { homeLoanIds: form.homeLoanIds } : {}),
    ...(form.medical ? { medical: true as const } : {}),
    ...(form.medical && form.care ? { care: true as const } : {}),
  }
  return Object.keys(said).length > 0 ? said : undefined
}

/** Cleared, a box removes its key (not answered); a typed 0 is kept as his answer. An untouched half changes nothing, so an
 *  older year's loss stays until a newer one takes its place. */
export function buildTaxDeductions(
  d: ScenarioDraft,
  seed: TaxDeductionsForm,
  form: TaxDeductionsForm,
): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<TaxDeductionsField> } {
  let draft = d
  if (form.loss !== seed.loss) {
    const { lossCarryover: _gone, ...rest } = draft
    draft = form.loss === undefined ? rest : { ...rest, lossCarryover: { amount: form.loss, year: d.startCalendarYear } }
  }
  if (bufferMoved({ ...form, loss: undefined }, { ...seed, loss: undefined })) {
    const { taxDeductions: _gone, ...rest } = draft
    const said = deductionsFrom(form)
    draft = said === undefined ? rest : { ...rest, taxDeductions: said }
  }
  return { ok: true, draft }
}

/** No walk rule names this card's fields: each box refuses what isn't a dollar amount by itself. */
export const ownTaxDeductionsField = (): TaxDeductionsField | null => null
