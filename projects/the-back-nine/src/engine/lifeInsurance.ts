/**
 * Life insurance (`docs/plans/features/life-insurance.md`): a policy on either of the two of them, paid to the other one at
 * the first death. `SimulationParams.lifeInsurance` holds the contract.
 *
 * One pure function, the care home sale's twin (`careHomeSaleItem`, `longTermCare.ts`): from the policies and one future's
 * death years, the one-time money it brings. It draws no random number, so paired futures stay paired, and a run with no
 * policy never calls it.
 */
import type { LifeInsuranceParams, LifePolicyParams, OneTimeInflowParams, PersonInputs } from '@shared/model'

/**
 * Whether a policy still ran when its owner died. A person is alive in sim year `t` while `t < death`, so the last year they
 * lived is `death - 1`, and that is the year the policy had to reach. One that ends at age A covers the years they are
 * younger than A, so it pays a death offset up to the year they turn A. Cover from a job covers the years they work: up to
 * their own stop in this run, or to the end of the main job where a smaller one follows it (`PersonInputs.laterPay`).
 */
function ranAtDeath(policy: LifePolicyParams, person: PersonInputs, death: number): boolean {
  if (policy.ends === 'never') return true
  const endAge = policy.ends === 'work' ? (person.laterPay?.fromAge ?? person.retirementAge) : policy.ends.age
  return person.currentAge + death <= endAge
}

/**
 * The payout on one timeline: a one-time item dated in the first year the other one is on their own, or `undefined` where
 * none comes (both died in one year, no policy on the first to die, or one that had ended). Only the first death pays. A
 * policy pays the dollars printed on it, whatever prices did, so the amount is divided by that year's price level.
 */
export function lifePayoutItem(life: LifeInsuranceParams, people: readonly PersonInputs[], deathOffsets: readonly number[], startCalendarYear: number): OneTimeInflowParams | undefined {
  const [a = 0, b = 0] = deathOffsets
  if (a === b) return undefined
  const first = a < b ? 0 : 1
  const death = Math.min(a, b)
  const policy = life.policies[first]
  const person = people[first]
  const deflator = life.deflatorByYear[death]
  if (policy === null || policy === undefined || person === undefined || deflator === undefined || !ranAtDeath(policy, person, death)) return undefined
  return { year: startCalendarYear + death, cashReal: policy.amountDollars / deflator }
}

/** The item that holds the payout's place in a future where it never comes: $0, so every future's list has one order and a
 *  row's place always names the same money (`LedgerYearRow.oneTimeInByItem`). */
export const noPayoutItem = (startCalendarYear: number): OneTimeInflowParams => ({ year: startCalendarYear, cashReal: 0 })
