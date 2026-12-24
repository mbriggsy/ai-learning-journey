/**
 * src/ui/screens/profile/drawers/laterStopFields.ts: the pure half of two drawers (the separate-stops build's U4): who keeps
 * working after the first stop, and the 59½ rule. A half-answered later stop is refused on Save, field by field, so a saved
 * one is always whole.
 */
import { LATER_STOP_YEARS_MAX, LATER_STOP_YEARS_MIN, laterStopYearsInRange } from '@shared/incomeBounds'
import type { LaterStopV23, SpendEntryPeriod, SpendingStart } from '@shared/model'
import { withoutLaterStop } from '@intake/laterStop'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'

type Built<K extends string> = { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<K> }

export interface LaterStopForm {
  /** Who keeps working: a person, nobody (their answer: they stop in the same year), or not answered yet, which runs as
   *  nobody and is never shown as their answer (his sit-down's note 37). */
  readonly who: 'nobody' | 0 | 1 | undefined
  readonly years: number | undefined
  readonly job: 'same' | 'smaller' | undefined
  /** The year's pay, however its box shows it (`payPeriod`). */
  readonly pay: number | undefined
  readonly payPeriod: SpendEntryPeriod
  readonly covers: boolean | undefined
  /** When their Retirement expenses start, or not answered yet: never owed, and then it runs as the second stop. */
  readonly spending: SpendingStart | undefined
}
export type LaterStopField = keyof LaterStopForm

export function laterStopFormFrom(d: ScenarioDraft): LaterStopForm {
  const s = d.laterStop
  if (s === undefined) return { who: d.stopTogether === true ? 'nobody' : undefined, years: undefined, job: undefined, pay: undefined, payPeriod: 'year', covers: undefined, spending: undefined }
  return { who: s.personIndex, years: s.years, job: s.payReal === undefined ? 'same' : 'smaller', pay: s.payReal, payPeriod: s.payPeriod ?? 'year', covers: s.coversBoth, spending: s.spendingStarts }
}

export function buildLaterStop(d: ScenarioDraft, seed: LaterStopForm, form: LaterStopForm): Built<LaterStopField> {
  if ((Object.keys(form) as LaterStopField[]).every((k) => form[k] === seed[k])) return { ok: true, draft: d }
  if (form.who === undefined) return { ok: true, draft: d }
  if (form.who === 'nobody') return { ok: true, draft: { ...withoutLaterStop(d), stopTogether: true } }
  const { who, years, job, pay, payPeriod, covers, spending } = form
  const fields: { -readonly [K in LaterStopField]?: string } = {}
  if (years === undefined || !laterStopYearsInRange(years)) fields.years = slots.laterStopYearsRange(LATER_STOP_YEARS_MIN.value, LATER_STOP_YEARS_MAX.value)
  if (job === undefined) fields.job = copy.laterStopJobNeeded
  if (job === 'smaller' && (pay === undefined || pay <= 0)) fields.pay = copy.laterStopPayNeeded
  if (covers === undefined) fields.covers = copy.laterStopCoversNeeded
  if (years === undefined || covers === undefined || Object.keys(fields).length > 0) return { ok: false, fields }
  const smaller = job === 'smaller' && pay !== undefined ? { payReal: pay, ...(payPeriod === 'month' ? { payPeriod: 'month' as const } : {}) } : {}
  const laterStop: LaterStopV23 = { personIndex: who, years, ...smaller, coversBoth: covers, ...(spending !== undefined ? { spendingStarts: spending } : {}) }
  return { ok: true, draft: { ...withoutLaterStop(d), laterStop } }
}

export interface HoldForm {
  readonly held: boolean
}
export type HoldField = keyof HoldForm

/** Income's "Income you don't spend" (lane G): the one drawer whose answer can be cleared again, since blank is a state the
 *  plan runs on. */
export type RetiredIncomeForm = { readonly left: ScenarioDraft['retiredIncomeLeft'] }
export type RetiredIncomeField = 'left'
export function buildRetiredIncome(d: ScenarioDraft, seed: RetiredIncomeForm, form: RetiredIncomeForm): Built<RetiredIncomeField> {
  if (form.left === seed.left) return { ok: true, draft: d }
  const { retiredIncomeLeft: _gone, ...rest } = d
  return { ok: true, draft: form.left === undefined ? rest : { ...rest, retiredIncomeLeft: form.left } }
}

export const holdFormFrom = (d: ScenarioDraft): HoldForm => ({ held: d.retirementAccountsHeld === true })

export function buildHold(d: ScenarioDraft, seed: HoldForm, form: HoldForm): Built<HoldField> {
  if (form.held === seed.held) return { ok: true, draft: d }
  if (form.held) return { ok: true, draft: { ...d, retirementAccountsHeld: true } }
  const { retirementAccountsHeld: _gone, ...rest } = d
  return { ok: true, draft: rest }
}
