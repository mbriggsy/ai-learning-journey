/**
 * src/intake/lifeInsurance.ts: life insurance's crossing from the saved answer to the engine (`docs/plans/features/
 * life-insurance.md`), and the readers the card and the drawer share. The engine's rule, which future is paid, lives in
 * `src/engine/lifeInsurance.ts`.
 */
import { SURVIVAL_BASE_AGE } from '@engine/reference/mortality'
import type { PriceShift } from '@engine/priceIndex'
import type { LifePolicy, LifePolicyParams, SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { nominalDeflator } from './priceFrame'

type LifeDraft = Pick<ScenarioDraft, 'lifeInsuranceByPerson'>

/** Whether the run counts any policy: one on either of them that pays the other. */
export const countsLifeInsurance = (d: LifeDraft): boolean => (d.lifeInsuranceByPerson ?? []).some((p) => p !== null && p.paysOther)

/** Why a policy that would pay the other one never does in this plan, or null where it can: it has already ended, or it
 *  ends at 65 or before, and B9's life tables hold no death before 65. Cover from a job ends in each tested year of its
 *  own, so only a person who no longer works has an answer here. */
export function neverPaysWhy(policy: Pick<LifePolicy, 'ends' | 'endsAtAge'>, person: ScenarioDraft['people'][number]): 'ended' | 'before-65' | 'stopped' | null {
  if (policy.ends === 'work') return person.workStatus === 'retired' ? 'stopped' : null
  if (policy.ends === 'never' || policy.endsAtAge === undefined || person.currentAge === undefined) return null
  if (policy.endsAtAge <= person.currentAge) return 'ended'
  return policy.endsAtAge <= SURVIVAL_BASE_AGE ? 'before-65' : null
}

/** The policies as the engine's key, PRESENCE-KEYED: no key where none pays the other one. The amount is the dollars printed
 *  on the policy, so its divisor is a fixed payment's, at the build's `priceShift`. */
export function lifeInsuranceParams(d: LifeDraft & Pick<ScenarioDraft, 'startCalendarYear'>, horizonYears: number, priceShift: PriceShift): Pick<SimulationParams, 'lifeInsurance'> | Record<string, never> {
  if (!countsLifeInsurance(d)) return {}
  const policies = d.lifeInsuranceByPerson!.map((p): LifePolicyParams | null =>
    p === null || !p.paysOther ? null : { amountDollars: p.amount, ends: p.ends === 'age' ? { age: p.endsAtAge! } : p.ends },
  )
  return { lifeInsurance: { policies, deflatorByYear: Array.from({ length: horizonYears }, (_, t) => nominalDeflator(d.startCalendarYear, t, priceShift)) } }
}
