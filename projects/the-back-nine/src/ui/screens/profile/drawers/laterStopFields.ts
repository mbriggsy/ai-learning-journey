/**
 * src/ui/screens/profile/drawers/laterStopFields.ts: the pure half of two drawers (the separate-stops build's U4): who keeps
 * working after the first stop, and the 59½ rule. A half-answered later stop is refused on Save, field by field, so a saved
 * one is always whole.
 */
import { LATER_STOP_YEARS_MAX, LATER_STOP_YEARS_MIN, laterStopYearsInRange } from '@shared/incomeBounds'
import type { LaterStop } from '@shared/model'
import { withoutLaterStop } from '@intake/laterStop'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'

type Built<K extends string> = { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<K> }

export interface LaterStopForm {
  /** Who keeps working: a person, or nobody (they stop in the same year, the plan with no answer saved). */
  readonly who: 'nobody' | 0 | 1
  readonly years: number | undefined
  readonly job: 'same' | 'smaller' | undefined
  readonly pay: number | undefined
  readonly covers: boolean | undefined
}
export type LaterStopField = keyof LaterStopForm

export function laterStopFormFrom(d: ScenarioDraft): LaterStopForm {
  const s = d.laterStop
  if (s === undefined) return { who: 'nobody', years: undefined, job: undefined, pay: undefined, covers: undefined }
  return { who: s.personIndex, years: s.years, job: s.payReal === undefined ? 'same' : 'smaller', pay: s.payReal, covers: s.coversBoth }
}

export function buildLaterStop(d: ScenarioDraft, seed: LaterStopForm, form: LaterStopForm): Built<LaterStopField> {
  if ((Object.keys(form) as LaterStopField[]).every((k) => form[k] === seed[k])) return { ok: true, draft: d }
  if (form.who === 'nobody') return { ok: true, draft: withoutLaterStop(d) }
  const { who, years, job, pay, covers } = form
  const fields: { -readonly [K in LaterStopField]?: string } = {}
  if (years === undefined || !laterStopYearsInRange(years)) fields.years = slots.laterStopYearsRange(LATER_STOP_YEARS_MIN.value, LATER_STOP_YEARS_MAX.value)
  if (job === undefined) fields.job = copy.laterStopJobNeeded
  if (job === 'smaller' && (pay === undefined || pay <= 0)) fields.pay = copy.laterStopPayNeeded
  if (covers === undefined) fields.covers = copy.laterStopCoversNeeded
  if (years === undefined || covers === undefined || Object.keys(fields).length > 0) return { ok: false, fields }
  const laterStop: LaterStop = { personIndex: who, years, ...(job === 'smaller' && pay !== undefined ? { payReal: pay } : {}), coversBoth: covers }
  return { ok: true, draft: { ...d, laterStop } }
}

export interface HoldForm {
  readonly held: boolean
}
export type HoldField = keyof HoldForm

export const holdFormFrom = (d: ScenarioDraft): HoldForm => ({ held: d.retirementAccountsHeld === true })

export function buildHold(d: ScenarioDraft, seed: HoldForm, form: HoldForm): Built<HoldField> {
  if (form.held === seed.held) return { ok: true, draft: d }
  if (form.held) return { ok: true, draft: { ...d, retirementAccountsHeld: true } }
  const { retirementAccountsHeld: _gone, ...rest } = d
  return { ok: true, draft: rest }
}
