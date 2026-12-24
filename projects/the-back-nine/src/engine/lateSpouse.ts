/**
 * The one of a couple who is left, planning on (`SimulationParams.lateSpouse`): a run of ONE person with the other's Social
 * Security record beside it. `params.people` is one person everywhere, so filing, headcounts, ages and lifespans are one
 * person's with no code here. Only a Social Security call meets two people, and this module builds that pair.
 *
 * Nothing here works out a benefit: the pair goes to the couple's own rules (`survivorYearBenefit`, `earningsTestSchedule`),
 * so the two can never drift apart. PURE.
 */
import { fraMonthsForBirthYear, delayedRetirementCredit } from '@engine/constants'
import { bothAliveYearBenefit, survivorYearBenefit, type PersonOffsets, type SurvivorYearBenefit } from '@engine/benefitYear'
import type { PretaxPremiumTerms } from '@engine/pretaxPremium'
import { realizedClaimAgeAtDeath } from '@engine/socialSecurityBenefit'
import { SURVIVAL_MAX_AGE } from '@engine/reference/mortality'
import type { LateSpouseParams, PersonInputs, SimulationParams } from '@shared/model'

/** The aged survivor benefit's first age (42 U.S.C. §402(e)(1)(B)). */
const SURVIVOR_FIRST_AGE = 60

/** The age their own benefit started. Someone who never started it has the credits up to the whole age they had reached by
 *  the January of the year they passed, 70 at most, and a passing before full retirement age leaves the full benefit whole. */
const realizedStartAge = (late: LateSpouseParams): number =>
  late.startedAge ?? realizedClaimAgeAtDeath(delayedRetirementCredit.value.throughAge, late.birthYear, late.passedYear - late.birthYear - 1)

/** The first sim year the survivor rules read their record: the year after they passed, as in a couple's run. A passing in
 *  the plan's own first year gives 1, so that year pays nothing on their record: the month isn't known, and a whole year of it
 *  would count months before the passing. Where the start of the survivor benefit is named, that age places it and not the
 *  passing, so the December before the plan is a survivor's month too (at most -1): else the pay test would read the first
 *  January as a benefit begun at a death. The one exception is that same first year, with a start age already reached in it. */
const lateDeathOffset = (late: LateSpouseParams, leftAge: number, startCalendarYear: number): number => {
  const yearAfter = late.passedYear + 1 - startCalendarYear
  return late.survivorStartAge === undefined || (yearAfter > 0 && late.survivorStartAge <= leftAge) ? yearAfter : Math.min(-1, yearAfter)
}

/** What a Social Security call takes, index-aligned. */
interface SocialSecurityPeople {
  readonly people: readonly PersonInputs[]
  readonly offsets: readonly PersonOffsets[]
  readonly deathOffsets: readonly number[]
  /** The premiums the pay test leaves out of pay, where the call carries them. */
  readonly pretaxPremium?: PretaxPremiumTerms | undefined
}

/**
 * The people a Social Security call reads: `path` itself, the same object, on a run with no `lateSpouse`; else the one left
 * first and the other second, every other field of `path` kept. The other one has no pay, no stop to come and no benefit of
 * their own to compose: their record alone is read. A year after a death shrinks a couple's working-year cost and the premiums
 * inside it; this passing is behind the plan, whose costs are one person's already, so the premiums stay whole.
 */
export function withLateSpouse<T extends SocialSecurityPeople>(params: SimulationParams, path: T): T {
  const late = params.lateSpouse
  if (late === undefined) return path
  const left = path.people[0]
  const leftOffsets = path.offsets[0]
  const overlay = params.overlay
  if (left === undefined || leftOffsets === undefined || path.people.length !== 1 || overlay === undefined) {
    throw new Error('[lateSpouse] the key rides only a run of one person with a calendar (validateParams refuses any other)')
  }
  const deathOffset = lateDeathOffset(late, left.currentAge, overlay.startCalendarYear)
  const claimAge = realizedStartAge(late)
  // Placed so that their age at `deathOffset` is the age they reached in the year they passed.
  const currentAge = late.passedYear - late.birthYear - deathOffset
  const other: PersonInputs = {
    sex: left.sex, // never read: no lifespan is drawn for them
    currentAge,
    birthYear: late.birthYear,
    ...(late.birthMonth === undefined ? {} : { birthMonth: late.birthMonth }),
    retirementAge: currentAge + deathOffset,
    earnedIncomeReal: 0,
    pia: late.pia,
    socialSecurityClaimAge: claimAge,
  }
  const otherOffsets: PersonOffsets = { retire: deathOffset, claim: claimAge - currentAge, earnedIncomeReal: 0, socialSecurityReal: 0, spousalExcessAnnual: 0 }
  return {
    ...path,
    people: [left, other],
    offsets: [late.survivorStartAge === undefined ? leftOffsets : { ...leftOffsets, survivorStartAge: late.survivorStartAge }, otherOffsets],
    deathOffsets: [path.deathOffsets[0]!, deathOffset],
    ...(path.pretaxPremium === undefined ? {} : { pretaxPremium: { ...path.pretaxPremium, survivorShare: 1 } }),
  }
}

/** Sim year `t`'s Social Security for the one left, with nothing held back for pay: the couple's own survivor year, or, in a
 *  year before it (a passing in the plan's own first year), their own benefit alone. `path` is {@link withLateSpouse}'s. */
export function lateSpouseYear(t: number, path: SocialSecurityPeople): { readonly paid: number; readonly survivorYear?: SurvivorYearBenefit } {
  const left = path.offsets[0]!
  if (t < path.deathOffsets[1]!) return { paid: bothAliveYearBenefit(t, left, left.claim).own }
  const survivorYear = survivorYearBenefit(t, path.people, path.offsets, path.deathOffsets)
  return survivorYear === undefined ? { paid: 0 } : { paid: survivorYear.paid, survivorYear }
}

/** Why a run's `lateSpouse` can't be computed, or null when it is well formed or absent (`validateParams`' arm). */
export function lateSpouseRefusal(params: SimulationParams, finiteNonNeg: (x: number) => boolean): string | null {
  const late = params.lateSpouse
  if (late === undefined) return null
  if (typeof late !== 'object' || late === null) return 'lateSpouse invalid (absent, or their record)'
  const left = params.people[0]
  if (params.people.length !== 1 || left === undefined) return 'lateSpouse is for a run of one person only'
  const overlay = params.overlay
  if (overlay === undefined) return 'lateSpouse needs the tax overlay (it carries the plan’s first calendar year)'
  // The solver's frames read the filing as entered, so a couple's here would put one person on a couple's brackets.
  if (overlay.filing !== 'single') return 'lateSpouse needs overlay filing single'
  if (!finiteNonNeg(late.pia)) return 'lateSpouse.pia invalid'
  if (!Number.isInteger(late.birthYear) || late.birthYear < 1900 || late.birthYear > 2200) return 'lateSpouse.birthYear invalid (finite integer year)'
  if (late.birthMonth !== undefined && (!Number.isInteger(late.birthMonth) || late.birthMonth < 1 || late.birthMonth > 12))
    return 'lateSpouse.birthMonth invalid (a whole number, 1 to 12)'
  if (!Number.isInteger(late.passedYear) || late.passedYear <= late.birthYear || late.passedYear > overlay.startCalendarYear)
    return 'lateSpouse.passedYear invalid (a whole year, no later than the plan’s first)'
  if (late.startedAge !== undefined && (!Number.isInteger(late.startedAge) || late.startedAge < 62 || late.startedAge > 70 || late.startedAge > late.passedYear - late.birthYear))
    return 'lateSpouse.startedAge invalid (a whole age, 62 to 70, that they reached; absent when they never started)'
  const drc = delayedRetirementCredit.value
  if (late.birthYear < drc.bornFromYear && realizedStartAge(late) * 12 > fraMonthsForBirthYear(late.birthYear, 'retirement'))
    return `lateSpouse waited past full retirement age, and B9 holds that credit only for births from ${drc.bornFromYear}`
  const start = late.survivorStartAge
  if (start !== undefined && (!Number.isInteger(start) || start < SURVIVOR_FIRST_AGE || start > SURVIVAL_MAX_AGE || start < late.passedYear - left.birthYear - 1))
    return 'lateSpouse.survivorStartAge invalid (a whole age from 60, and not before the passing)'
  return null
}
