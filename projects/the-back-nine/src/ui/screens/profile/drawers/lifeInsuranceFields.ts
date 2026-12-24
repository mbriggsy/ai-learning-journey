/**
 * src/ui/screens/profile/drawers/lifeInsuranceFields.ts: the pure half of Goals' Life insurance drawer
 * (`docs/plans/features/life-insurance.md`). One section per person: when the policy ends (or no policy), the dollars printed
 * on it, and whether the other one gets the money. A half-entered policy is refused on Save, so a saved one is always whole.
 */
import { laterStopFor } from '@intake/laterStop'
import { neverPaysWhy } from '@intake/lifeInsurance'
import { LIFE_POLICY_AGE_MAX, type LifePolicy, type LifePolicyEnds } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { tablePerson } from '../../../workbench/tableRun'
import type { FieldErrors } from './drawerSave'

export type LifePick = 'none' | LifePolicyEnds

export interface LifePolicyForm {
  readonly pick: LifePick
  readonly amount: number | undefined
  readonly endsAtAge: number | undefined
  readonly paysOther: boolean | undefined
}
export interface LifeForm {
  readonly people: readonly [LifePolicyForm, LifePolicyForm]
}
export type LifeField = `${'pick' | 'amount' | 'age' | 'pays'}${0 | 1}`

const NO_POLICY: LifePolicyForm = { pick: 'none', amount: undefined, endsAtAge: undefined, paysOther: undefined }

export function lifeFormFrom(d: ScenarioDraft): LifeForm {
  const one = (i: 0 | 1): LifePolicyForm => {
    const p = d.lifeInsuranceByPerson?.[i]
    return p == null ? NO_POLICY : { pick: p.ends, amount: p.amount, endsAtAge: p.endsAtAge, paysOther: p.paysOther }
  }
  return { people: [one(0), one(1)] }
}

/** The choices for one person. Cover from a job is offered to someone who works, and kept in view where it is already the
 *  answer. */
export function lifePicks(d: ScenarioDraft, i: 0 | 1, picked: LifePick): readonly { readonly value: LifePick; readonly label: string }[] {
  const { mid, you } = tablePerson(d, i, 0, 0)
  return [
    { value: 'none', label: copy.lifePolicyNone },
    { value: 'never', label: copy.lifePolicyNever },
    { value: 'age', label: copy.lifePolicyAge },
    ...(d.people[i]!.workStatus === 'working' || picked === 'work' ? [{ value: 'work' as const, label: slots.lifeWorkEnd(mid, you) }] : []),
  ]
}

/** The ages a policy can end at: any after theirs today, to the last age in the life tables. */
export const lifeAges = (d: ScenarioDraft, i: 0 | 1): { readonly first: number; readonly last: number } => ({ first: (d.people[i]!.currentAge ?? 0) + 1, last: LIFE_POLICY_AGE_MAX })

/** What a policy does not do in this plan, under its boxes (`whose` null) or on the card (its owner, "Sam\u2019s"). */
export function lifePolicyNotes(d: ScenarioDraft, i: 0 | 1, p: Pick<LifePolicy, 'ends' | 'endsAtAge'> & { readonly paysOther: boolean | undefined }, whose: string | null): readonly string[] {
  if (p.paysOther === false) return [whose === null ? copy.lifePaysSomeoneElse : slots.lifePaysSomeoneElseOf(whose)]
  const { mid, you } = tablePerson(d, i, 0, 0)
  const why = neverPaysWhy(p, d.people[i]!)
  if (why !== null) return [slots.lifeNeverPays(why, whose, mid, you)]
  if (p.ends !== 'work') return []
  const smaller = smallerJobAfter(d, i)
  return [...(smaller ? [slots.lifeWorkMainJob(whose)] : []), ...((d.people[i]!.currentAge ?? 65) < 65 ? [slots.lifeWorkBefore65(whose, mid, you, smaller)] : [])]
}

/** The card's notes, both policies': each one's own, but the fact that nobody passes before 65 said once where it stops both. */
export function lifeCardNotes(d: ScenarioDraft): readonly string[] {
  const policies = d.lifeInsuranceByPerson
  if (policies === undefined) return [copy.lifeCardBlankNote]
  const each = ([0, 1] as const).flatMap((i) => {
    const p = policies[i]
    if (p == null) return []
    const { possessive, mid, you } = tablePerson(d, i, 0, 0)
    const ages = p.paysOther && neverPaysWhy(p, d.people[i]!) === 'before-65'
    const job = p.paysOther && p.ends === 'work' && d.people[i]!.workStatus !== 'retired' && (d.people[i]!.currentAge ?? 65) < 65
    const smaller = smallerJobAfter(d, i)
    const after65 = ages ? [slots.lifeCardEndsBy65(possessive)] : [...(smaller ? [slots.lifeWorkMainJob(possessive)] : []), slots.lifeCardWorkBy65(possessive, mid, you, smaller)]
    return [{ ages, before65: ages || job, own: lifePolicyNotes(d, i, p, possessive), after65 }]
  })
  if (each.length < 2 || !each.every((e) => e.before65)) return each.flatMap((e) => e.own)
  return each.every((e) => e.ages) ? [copy.lifeCardBefore65Both] : [copy.lifeCardBefore65, ...each.flatMap((e) => e.after65)]
}

/** With one of the two passed no policy pays anyone in the run, so the drawer asks nothing: what it says in place of the boxes, in
 *  the card's own words. The policies stay stored. */
export function lifeLinesForOne(d: ScenarioDraft, late: 0 | 1): readonly string[] {
  const lates = d.lifeInsuranceByPerson?.[late] != null
  const own = d.lifeInsuranceByPerson?.[late === 0 ? 1 : 0] != null
  return [
    ...(lates ? [slots.lifeLateNotCounted(tablePerson(d, late, 0, 0).possessive)] : []),
    ...(own ? [copy.lifeOwnNotCounted] : lates ? [] : [copy.lifeNoneOne]),
    ...(lates ? [] : [copy.lifeStillToComeOne]),
  ]
}

/** Whether a smaller job follows this person's main one: cover from a job ends with the main one. */
function smallerJobAfter(d: ScenarioDraft, i: 0 | 1): boolean {
  const later = laterStopFor(d)
  return later?.personIndex === i && later.payReal !== undefined
}

export function buildLife(d: ScenarioDraft, form: LifeForm): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<LifeField> } {
  const fields: Partial<Record<LifeField, string>> = {}
  const saved = lifeFormFrom(d)
  const policies = ([0, 1] as const).map((i): LifePolicy | null => {
    const p = form.people[i]!
    if (p.pick === 'none') return null
    if (p.amount === undefined || !(p.amount > 0)) fields[`amount${i}`] = copy.lifeAmountNeeded
    const { first, last } = lifeAges(d, i)
    // An age he saved before a birthday passed it stays: the policy has ended, and the card says so.
    const kept = saved.people[i]!.pick === 'age' && saved.people[i]!.endsAtAge === p.endsAtAge
    if (p.pick === 'age' && (p.endsAtAge === undefined || (!kept && (p.endsAtAge < first || p.endsAtAge > last)))) fields[`age${i}`] = slots.lifeAgeRange(first, last)
    if (p.paysOther === undefined) fields[`pays${i}`] = copy.lifePaysNeeded
    return { amount: p.amount ?? 0, ends: p.pick, ...(p.pick === 'age' ? { endsAtAge: p.endsAtAge ?? 0 } : {}), paysOther: p.paysOther === true }
  })
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  const { lifeInsuranceByPerson: _before, ...rest } = d
  return { ok: true, draft: policies.every((p) => p === null) ? rest : { ...rest, lifeInsuranceByPerson: policies } }
}
