/**
 * src/ui/screens/profile/drawers/incomeFields.ts: Income's person drawers, their pure half (Act 6 · RC13a): a working
 * person's Salary, each person's Social Security, and a working person's investment income while working. Each writes
 * the draft the way the walk's own step writes it (`questions.tsx`'s income, Social Security and working-income steps)
 * and only the fields the form changed from its seed (`familyFields.ts`'s header).
 */
import { personField, type FieldPath } from '@intake/sanity'
import { writeWorkingYearInvestment } from '@intake/steps'
import type { SpendEntryPeriod } from '@shared/model'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import type { FieldErrors } from './drawerSave'
import { copy } from '../../../copy'

type Built<K extends string> = { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<K> }

function withPerson(d: ScenarioDraft, i: 0 | 1, patch: Partial<PersonDraft>): ScenarioDraft {
  const people: [PersonDraft, PersonDraft] = [d.people[0], d.people[1]!]
  people[i] = { ...people[i], ...patch }
  return { ...d, people }
}

/** How one of a person's yearly figures is shown (schema version 23): 'month' beside a figure, else the key gone. */
function withShown(d: ScenarioDraft, i: 0 | 1, field: 'payPeriod' | 'workInvestPeriod', period: SpendEntryPeriod, hasFigure: boolean): ScenarioDraft {
  const { [field]: _was, ...person } = d.people[i]!
  const people: [PersonDraft, PersonDraft] = [d.people[0], d.people[1]!]
  people[i] = period === 'month' && hasFigure ? { ...person, [field]: 'month' } : person
  return { ...d, people }
}

// ── Salary: the income step's one figure, `earnedIncomeReal`, the year's however its box shows it ───────────────────

export interface SalaryForm {
  readonly pay: number | undefined
  readonly period: SpendEntryPeriod
}
export type SalaryField = 'pay'

/** Pay starts by the year (his sit-down's note 37). */
export const salaryFormFrom = (d: ScenarioDraft, i: 0 | 1): SalaryForm => ({ pay: d.people[i]!.earnedIncomeReal, period: d.people[i]!.payPeriod ?? 'year' })

export function buildSalary(d: ScenarioDraft, i: 0 | 1, seed: SalaryForm, form: SalaryForm): Built<SalaryField> {
  if (form.pay === seed.pay && form.period === seed.period) return { ok: true, draft: d }
  return { ok: true, draft: withShown(withPerson(d, i, { earnedIncomeReal: form.pay }), i, 'payPeriod', form.period, form.pay !== undefined) }
}

// ── Social Security: the statement's MONTHLY figure (stored ×12 as `pia`) and the AGE it starts, stored as typed
//    (it asked for the year until 2026-12-19; the figure above it speaks in ages) ─────────────────────────────────

export interface SocialSecurityForm {
  /** The monthly figure at full retirement age (the stored yearly `pia` ÷ 12). */
  readonly monthly: number | undefined
  /** The age it starts, 62 to 70 (the stored `socialSecurityClaimAge`). */
  readonly claimAge: number | undefined
  /** How much less Social Security pays, a whole percent (the stored `socialSecurityCutPct`): one figure for both people,
   *  in either one's drawer. Blank, or a typed 0, is no cut. */
  readonly cut: number | undefined
}
export type SocialSecurityField = 'monthly' | 'claimAge' | 'cut'

export function socialSecurityFormFrom(d: ScenarioDraft, i: 0 | 1): SocialSecurityForm {
  const p = d.people[i]!
  return {
    monthly: p.pia === undefined ? undefined : p.pia / 12,
    claimAge: p.socialSecurityClaimAge,
    cut: d.socialSecurityCutPct,
  }
}

export function buildSocialSecurity(d: ScenarioDraft, i: 0 | 1, seed: SocialSecurityForm, form: SocialSecurityForm): Built<SocialSecurityField> {
  if (form.cut !== undefined && (!Number.isInteger(form.cut) || form.cut < 0 || form.cut > 100)) return { ok: false, fields: { cut: copy.errSsCutRange } }
  let next = d
  if (form.cut !== seed.cut) {
    const { socialSecurityCutPct: _was, ...rest } = next
    next = form.cut === undefined || form.cut === 0 ? rest : { ...rest, socialSecurityCutPct: form.cut }
  }
  if (form.monthly !== seed.monthly) next = withPerson(next, i, { pia: form.monthly === undefined ? undefined : form.monthly * 12 })
  if (form.claimAge !== seed.claimAge) next = withPerson(next, i, { socialSecurityClaimAge: form.claimAge })
  return { ok: true, draft: next }
}

/** The rules this drawer owns: the statement figure's 12× guard (`pia-over-ceiling`) and the claim window. */
export function ownSocialSecurityField(i: 0 | 1): (field: FieldPath) => SocialSecurityField | null {
  return (field) => (field === personField(i, 'pia') ? 'monthly' : field === personField(i, 'socialSecurityClaimAge') ? 'claimAge' : null)
}

// ── Investment income while working: the working-income step's one write (`writeWorkingYearInvestment`) ──────────────

/** His sit-down's note 24: a Yes or No first. No stores 0, the answered none; Yes opens the amount. A stored 0 reopens on
 *  No, a figure above 0 on Yes, a blank on neither. */
export type WorkInvestPick = 'no' | 'yes'

export interface WorkInvestForm {
  readonly amount: number | undefined
  /** Absent means the pick follows the amount (the builders' tests, the walk's parity). */
  readonly pick?: WorkInvestPick | null
  /** How the amount, always the year's, is shown. */
  readonly period: SpendEntryPeriod
}
export type WorkInvestField = 'amount'

export const workInvestPickOf = (amount: number | undefined): WorkInvestPick | null => (amount === undefined ? null : amount === 0 ? 'no' : 'yes')

export const workInvestFormFrom = (d: ScenarioDraft, i: 0 | 1): WorkInvestForm => {
  const amount = d.health.workingYearInvestmentByPerson?.[i]
  return { amount, pick: workInvestPickOf(amount), period: d.people[i]!.workInvestPeriod ?? 'year' }
}

/** Yes with no amount is refused on the box: written through, a blank would quietly un-answer a saved No. */
export function buildWorkInvest(d: ScenarioDraft, i: 0 | 1, seed: WorkInvestForm, form: WorkInvestForm): Built<WorkInvestField> {
  if (form.pick === 'yes' && form.amount === undefined) return { ok: false, fields: { amount: copy.errWorkInvestYesBlank } }
  if (form.amount === seed.amount && form.period === seed.period) return { ok: true, draft: d }
  const next = form.amount === seed.amount ? d : writeWorkingYearInvestment(d, i, form.amount)
  return { ok: true, draft: withShown(next, i, 'workInvestPeriod', form.period, form.amount !== undefined && form.amount > 0) }
}
