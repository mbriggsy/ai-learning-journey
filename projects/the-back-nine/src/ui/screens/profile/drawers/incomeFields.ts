/**
 * src/ui/screens/profile/drawers/incomeFields.ts: Income's person drawers, their pure half (Act 6 · RC13a): a working
 * person's Salary, each person's Social Security, and a working person's investment income while working. Each writes
 * the draft the way the walk's own step writes it (`questions.tsx`'s income, Social Security and working-income steps)
 * and only the fields the form changed from its seed (`familyFields.ts`'s header).
 */
import { laterJobNow } from '@intake/laterStop'
import { personField, type FieldPath } from '@intake/sanity'
import { writeWorkingYearInvestment } from '@intake/steps'
import { canonicalIdentityToken, type SpendEntryPeriod } from '@shared/model'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { lateIn, runsOn } from '../forOne'
import type { FieldErrors } from './drawerSave'
import { payStepErrors, payStepRows, payStepsOf, type PayStepRow } from './payStepFields'
import { copy, slots } from '../../../copy'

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

// ── Salary: the income step's `earnedIncomeReal`, the year's however its box shows it, and its changes from later years ───────────────────

export interface SalaryForm {
  readonly pay: number | undefined
  readonly period: SpendEntryPeriod
  /** The pay from a later year on, as typed (`payStepFields.ts`). */
  readonly steps: readonly PayStepRow[]
}
export type SalaryField = 'pay' | 'steps'

/** Pay starts by the year (his sit-down's note 37). */
export const salaryFormFrom = (d: ScenarioDraft, i: 0 | 1): SalaryForm => ({
  pay: d.people[i]!.earnedIncomeReal,
  period: d.people[i]!.payPeriod ?? 'year',
  steps: payStepRows(d.people[i]!.paySteps),
})

/** Today's pay and the changes to it: a change alone is saved too, and the last one deleted takes the list with it. New pay for someone
 *  already on the smaller job they entered is that job's, the one the run counts. */
export function buildSalary(d: ScenarioDraft, i: 0 | 1, seed: SalaryForm, form: SalaryForm): Built<SalaryField> {
  const stepsMoved = canonicalIdentityToken(form.steps) !== canonicalIdentityToken(seed.steps)
  if (form.pay === seed.pay && form.period === seed.period && !stepsMoved) return { ok: true, draft: d }
  if (stepsMoved || form.period !== seed.period) {
    const refused = Object.values(payStepErrors(d, form.steps, form.period))[0]
    if (refused !== undefined) return { ok: false, fields: { steps: (refused.year ?? refused.pay)! } }
  }
  const { paySteps: _was, ...person } = d.people[i]!
  const paySteps = payStepsOf(form.steps)
  const people: [PersonDraft, PersonDraft] = [d.people[0], d.people[1]!]
  people[i] = { ...person, earnedIncomeReal: form.pay, ...(paySteps !== undefined ? { paySteps } : {}) }
  const next = withShown({ ...d, people }, i, 'payPeriod', form.period, form.pay !== undefined || paySteps !== undefined)
  if (form.pay === seed.pay || form.pay === undefined || form.pay <= 0 || d.laterStop === undefined || laterJobNow(d, i)?.payReal === undefined) return { ok: true, draft: next }
  return { ok: true, draft: { ...next, laterStop: { ...d.laterStop, payReal: form.pay } } }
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

/** The age the one who passed reached in that year, where person `i` is that one and their birth year is known. */
const lateReached = (d: ScenarioDraft, i: 0 | 1): number | undefined => {
  const born = d.people[i]!.birthYear
  return d.passed === undefined || i !== lateIn(d) || born === undefined ? undefined : d.passed.year - born
}

/** Does this person's drawer ask the start age. The living's always does. In the record of the one who passed it is the age they
 *  started, asked only where the mark says they had and holds no age of its own: Family asks the rest (`asksStartedAge`). */
export function asksStartAge(d: ScenarioDraft, i: 0 | 1): boolean {
  if (d.passed === undefined || i !== lateIn(d)) return true
  if (!d.passed.started || d.passed.startedAge !== undefined) return false
  const typed = d.people[i]!.socialSecurityClaimAge
  const reached = lateReached(d, i)
  return typed === undefined || reached === undefined || typed <= reached
}

export function buildSocialSecurity(d: ScenarioDraft, i: 0 | 1, seed: SocialSecurityForm, form: SocialSecurityForm): Built<SocialSecurityField> {
  if (form.cut !== undefined && (!Number.isInteger(form.cut) || form.cut < 0 || form.cut > 100)) return { ok: false, fields: { cut: copy.errSsCutRange } }
  // An age they never reached is no record: the run would take 62 in its place.
  const reached = lateReached(d, i)
  if (reached !== undefined && reached >= 62 && form.claimAge !== undefined && form.claimAge !== seed.claimAge && form.claimAge > reached) {
    return { ok: false, fields: { claimAge: slots.passedStartedAgeRange(Math.min(70, reached)) } }
  }
  let next = d
  if (form.cut !== seed.cut) {
    const { socialSecurityCutPct: _was, ...rest } = next
    next = form.cut === undefined || form.cut === 0 ? rest : { ...rest, socialSecurityCutPct: form.cut }
  }
  if (form.monthly !== seed.monthly) next = withPerson(next, i, { pia: form.monthly === undefined ? undefined : form.monthly * 12 })
  if (form.claimAge !== seed.claimAge) next = withPerson(next, i, { socialSecurityClaimAge: form.claimAge })
  return { ok: true, draft: next }
}

/** The rules this drawer owns: the statement figure's 12× guard (`pia-over-ceiling`) and the claim window, where the drawer asks
 *  the age ({@link asksStartAge}). */
export function ownSocialSecurityField(i: 0 | 1, asksAge = true): (field: FieldPath) => SocialSecurityField | null {
  return (field) => (field === personField(i, 'pia') ? 'monthly' : asksAge && field === personField(i, 'socialSecurityClaimAge') ? 'claimAge' : null)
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

/** What the run adds to person `i`'s own figure each year: the one stored for the one who passed (`planForOne.ts`). $0 for a couple. */
export function lateWorkInvest(d: ScenarioDraft, i: 0 | 1): number {
  const invest = d.health.workingYearInvestmentByPerson
  if (lateIn(d) === null || invest === undefined) return 0
  const noneOfOwn = { ...d, health: { ...d.health, workingYearInvestmentByPerson: invest.map((v, j) => (j === i ? 0 : v)) } }
  return runsOn(noneOfOwn).health.workingYearInvestmentByPerson?.[0] ?? 0
}

/** The one writer zeroes a stopped person's figure. The one who passed keeps theirs as stored: the run still counts it. */
export function writeOwnWorkInvest(d: ScenarioDraft, i: 0 | 1, amount: number | undefined): ScenarioDraft {
  const next = writeWorkingYearInvestment(d, i, amount)
  const late = lateIn(d)
  const was = d.health.workingYearInvestmentByPerson
  if (late === null || late === i || was === undefined) return next
  return { ...next, health: { ...next.health, workingYearInvestmentByPerson: next.health.workingYearInvestmentByPerson!.map((v, j) => (j === late ? was[late] : v)) } }
}

/** Yes with no amount is refused on the box: written through, a blank would quietly un-answer a saved No. */
export function buildWorkInvest(d: ScenarioDraft, i: 0 | 1, seed: WorkInvestForm, form: WorkInvestForm): Built<WorkInvestField> {
  if (form.pick === 'yes' && form.amount === undefined) return { ok: false, fields: { amount: copy.errWorkInvestYesBlank } }
  if (form.amount === seed.amount && form.period === seed.period) return { ok: true, draft: d }
  const next = form.amount === seed.amount ? d : writeOwnWorkInvest(d, i, form.amount)
  return { ok: true, draft: withShown(next, i, 'workInvestPeriod', form.period, form.amount !== undefined && form.amount > 0) }
}
