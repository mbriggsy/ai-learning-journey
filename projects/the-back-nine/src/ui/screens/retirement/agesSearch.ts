/**
 * src/ui/screens/retirement/agesSearch.ts: Retirement → Social Security's search over every starting age (the record:
 * docs/plans/features/best-claim-ages.md). Pure but for the pool it is handed: the pairs, their runs, the choice and the
 * figures. It decides; `socialSecurityView.ts` puts it in words, `useAgesSearch.ts` starts and stops it.
 *
 * THE PAIRS. Every whole age from 62 to 70 each person can still choose (`claimPeople`'s `chooser`), each a bundle of
 * `claim-age` levers on the plan, built by the what-if runner the page's fixed choices use, with the spending style left out
 * (ranking ages under a style rewards the ones that force more cuts). An age is never moved inside a run.
 *
 * PAIRS LEFT OUT ({@link leftOutReason}): where the engine counts a spousal add-on wrong, a pair would rank too low or too
 * high. It cuts the add-on by the age the lower earner started their OWN benefit, even where the add-on starts later, with
 * the higher earner's; the law cuts it by the age the add-on itself starts (42 U.S.C. §402(q)(1) and (q)(3)): too low. And it
 * pays the whole add-on beside the lower earner's delayed credits, which the law takes off it (§402(k)(3)(A)): too high. And
 * a spouse with no benefit of their own cannot start before the other person has. None of these is tried; the page says how
 * many. The register's *A spousal add-on is counted at the wrong age…* has the engine's fix.
 *
 * THE RANKING IS FULL SPENDING, on every plan. Where the page's own counts are the essentials' (a plan dated on them alone)
 * the ranking still is not: D1 (`docs/product.md`) never ranks on the essentials.
 *
 * TWO SETS OF FUTURES. The top of 81 is partly luck, so the pair is chosen on a set of its own (`deriveSeedB`) and counted
 * again on the plan's own futures, where it must still be ahead. (`heldOutSeed.ts` words its law the other way round, choose
 * on the first set and show on the second; what matters is that the two sets differ, and here the plan's own is the one every
 * other figure on the page is read from.)
 */
import { workingTieTolerance } from '@engine/constants'
import { fraMonthsForBirthYear } from '@engine/constants/socialSecurity'
import { DATE_SEARCH_PATHS } from '@engine/dateSearch'
import { fromWire, type EngineWire } from '@engine/engineWire'
import { householdBenefits, survivorBenefitAnnual, type BenefitPerson } from '@engine/socialSecurityBenefit'
import { deriveSeedB } from '@engine/validation/heldOutSeed'
import { isDateRoute } from '@intake/intakeMap'
import { SS_CLAIM_MAX, SS_CLAIM_MIN } from '@intake/sanity'
import { countedPia } from '@intake/benefitCut'
import { NEVER_DEPLETED, planAsEntered, type WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { EngineRunRequest } from '@store/runLanes'
import type { RunPool } from '@store/runPool'
import { readingCount } from '../../readingCount'
import { planReadingFor, whatIfReading, whatIfRunFor, type WhatIfRun } from '../../workbench/whatIfRun'
import { claimPeople, lastIndexOf, lifetimeTotal, ranOutBefore, snapToGrain, yearly, type ClaimPerson } from './socialSecurityView'

/** The first look's futures for every pair, and the full count's (the date search's own final tier). */
export const FIRST_LOOK_PATHS = 2_000
export const FULL_PATHS = DATE_SEARCH_PATHS.final
/** How many standard errors past the give a pair may trail at the first look and still be counted in full. */
const FIRST_LOOK_ERRORS = 3

export type Ages = readonly number[]
const keyOf = (ages: Ages): string => ages.join(',')

// ── The pairs ───────────────────────────────────────────────────────────────────────────────────────────────────

/** Why a pair is not tried (the header): the engine counts its spousal benefit too low or too high, or it can't be chosen in
 *  law. */
export type LeftOutReason = 'spousal-counted-low' | 'spousal-counted-high' | 'spousal-only'

export interface LeftOut {
  readonly reason: LeftOutReason
  /** The lower earner, whose spousal benefit it is. */
  readonly personIndex: number
  readonly pairs: number
}

export interface AgePairs {
  readonly plan: Ages
  /** Each person's ages tried, lowest first: one age where they have no choice. */
  readonly choices: readonly Ages[]
  /** Every pair tried, the plan's own among them, the first person's lowest age first. */
  readonly pairs: readonly Ages[]
  /** One entry a reason: a couple can have both a pair counted too low and one counted too high. */
  readonly leftOut: readonly LeftOut[]
}

export type AgePairsState =
  | ({ readonly kind: 'pairs' } & AgePairs)
  /** The plan's own pair is one B9 leaves out, so there is nothing sound to hold the others against. */
  | { readonly kind: 'plan-left-out'; readonly reason: LeftOutReason; readonly personIndex: number }
  /** No age left to choose. */
  | { readonly kind: 'none' }

/** The household at these ages, as the engine's benefit rules read a person: the plan's own cut and birth months inside. */
const benefitPeople = (draft: ScenarioDraft, ages: Ages): BenefitPerson[] =>
  draft.people.map((p, i) => ({ piaAnnual: countedPia(draft, p.pia ?? 0), claimAge: ages[i]!, birthYear: p.birthYear!, ...(p.birthMonth === undefined ? {} : { birthMonth: p.birthMonth }) }))

/** Why a couple's ages are left out, or null. Who starts first is read by the year: two starts in one calendar year count as
 *  together, so an add-on that waits some months inside that year is counted a little low, never high. */
export function leftOutReason(draft: ScenarioDraft, people: readonly ClaimPerson[], ages: Ages): Omit<LeftOut, 'pairs'> | null {
  if (people.length !== 2) return null
  const pias = people.map((p) => countedPia(draft, draft.people[p.index]!.pia ?? 0))
  const lower = pias[0]! < pias[1]! ? 0 : 1
  const benefits = householdBenefits(benefitPeople(draft, ages))
  const startsIn = (i: number): number => ages[i]! - people[i]!.currentAge
  if (benefits[lower]!.spousalExcessAnnual <= 0) return null
  const startsFirst = startsIn(lower) < startsIn(1 - lower)
  if (pias[lower] === 0) return startsFirst ? { reason: 'spousal-only', personIndex: lower } : null
  const pastFull = ages[lower]! * 12 - fraMonthsForBirthYear(people[lower]!.birthYear, 'retirement')
  if (pastFull > 0) return { reason: 'spousal-counted-high', personIndex: lower }
  return pastFull < 0 && startsFirst ? { reason: 'spousal-counted-low', personIndex: lower } : null
}

/** Every pair of ages the household can still choose. `planClockYears`: the plan's age in years, so on a plan opened in a later
 *  year than its first no age already passed is tried, and someone whose own age has come keeps it. */
export function agePairs(draft: ScenarioDraft, planClockYears = 0): AgePairsState {
  const people = claimPeople(draft)
  // (`applyBundle` moves no age already reached, so a first check that comes next January keeps its age too.)
  const chooses = (p: ClaimPerson): boolean => p.chooser && p.planAge > p.currentAge + planClockYears
  if (!people.some(chooses)) return { kind: 'none' }
  const plan = people.map((p) => p.planAge)
  const own = leftOutReason(draft, people, plan)
  if (own !== null) return { kind: 'plan-left-out', reason: own.reason, personIndex: own.personIndex }
  const choices = people.map((p) => {
    const first = Math.max(SS_CLAIM_MIN, p.currentAge + planClockYears)
    return chooses(p) ? Array.from({ length: SS_CLAIM_MAX - first + 1 }, (_, k) => first + k) : [p.planAge]
  })
  const all = choices.reduce<number[][]>((heads, ages) => heads.flatMap((head) => ages.map((a) => [...head, a])), [[]])
  const leftOut: LeftOut[] = []
  const pairs = all.filter((ages) => {
    const why = leftOutReason(draft, people, ages)
    if (why === null) return true
    const at = leftOut.findIndex((l) => l.reason === why.reason)
    if (at === -1) leftOut.push({ ...why, pairs: 1 })
    else leftOut[at] = { ...leftOut[at]!, pairs: leftOut[at]!.pairs + 1 }
    return false
  })
  return pairs.length < 2 ? { kind: 'none' } : { kind: 'pairs', plan, choices, pairs, leftOut }
}

/** The levers that take the plan to these ages (empty: the plan itself). */
export function agesBundle(plan: Ages, ages: Ages): readonly WhatIfLeverV6[] {
  return ages.flatMap((claimAge, personIndex) => (claimAge === plan[personIndex] ? [] : [{ kind: 'claim-age' as const, personIndex, claimAge }]))
}

// ── The choice ──────────────────────────────────────────────────────────────────────────────────────────────────

/** One pair's count on one set of futures: which futures its money lasts in. */
export interface Lasting {
  readonly paths: number
  readonly count: number
  /** 1 where the money lasts, by future. */
  readonly futures: Uint8Array
}

/** A pair's lifetime Social Security in the steady market, at its printed grain; null where its money ran out there. */
export type Lifetime = number | null

/** The give in whole futures: 1 in 400, that many behind is in and one more is out (`workingTieTolerance`). */
const giveOf = (paths: number): number => workingTieTolerance(paths) * paths

/** The pairs worth a full count: every one that could still be within the give of the top, by the futures where only one of
 *  the two lasts (both ran on the same futures, so the rest cancel). The plan's own always is. */
export function firstLookKeeps(counts: readonly Lasting[], planAt: number): readonly number[] {
  const best = counts.reduce((b, c) => (c.count > b.count ? c : b))
  return counts.flatMap((c, i) => {
    let apart = 0
    for (let k = 0; k < c.futures.length; k += 1) if (c.futures[k] !== best.futures[k]) apart += 1
    const within = best.count - c.count <= giveOf(c.paths) + FIRST_LOOK_ERRORS * Math.sqrt(Math.max(1, apart))
    return within || i === planAt ? [i] : []
  })
}

export interface Counted {
  readonly ages: Ages
  readonly count: number
  readonly lifetime: Lifetime
}

const movedYears = (plan: Ages, ages: Ages): number => ages.reduce((sum, a, i) => sum + Math.abs(a - plan[i]!), 0)

/** Orders pairs that tie: fewer years moved from the plan's ages, then the lower ages. One plan, one answer. */
const tieBreak = (plan: Ages) => (a: { readonly ages: Ages }, b: { readonly ages: Ages }): number => {
  const moved = movedYears(plan, a.ages) - movedYears(plan, b.ages)
  if (moved !== 0) return moved
  for (let i = 0; i < a.ages.length; i += 1) if (a.ages[i] !== b.ages[i]) return a.ages[i]! - b.ages[i]!
  return 0
}

/** More lifetime dollars first; a pair with no total after every pair with one. */
const byDollars = (a: Lifetime, b: Lifetime): number => (b ?? Number.NEGATIVE_INFINITY) === (a ?? Number.NEGATIVE_INFINITY) ? 0 : (b ?? Number.NEGATIVE_INFINITY) > (a ?? Number.NEGATIVE_INFINITY) ? 1 : -1

/**
 * The pair to hold against the plan, or null: nothing beats the plan's own ages by more than the give. Someone still working:
 * of the pairs within the give of the top that also beat the plan by more than the give, the one that pays the most lifetime
 * Social Security. All retired: the top itself, dollars breaking an exact tie only (D1: a retired plan never gives up odds
 * for dollars).
 */
export function choosePair(counted: readonly Counted[], plan: Ages, paths: number, working: boolean): { readonly pick: Counted; readonly top: Counted } | null {
  const own = counted.find((c) => keyOf(c.ages) === keyOf(plan))
  if (own === undefined) throw new Error('[agesSearch] the plan’s own ages were not counted')
  const give = giveOf(paths)
  const most = Math.max(...counted.map((c) => c.count))
  if (most - own.count <= give) return null
  const order = (a: Counted, b: Counted): number => byDollars(a.lifetime, b.lifetime) || b.count - a.count || tieBreak(plan)(a, b)
  const top = counted.filter((c) => c.count === most).sort(order)[0]!
  if (!working) return { pick: top, top }
  const pick = counted.filter((c) => most - c.count <= give && c.count - own.count > give).sort(order)[0]!
  return { pick, top }
}

// ── The search ──────────────────────────────────────────────────────────────────────────────────────────────────

/** One pair as the result shows it: counted in full on the plan's own futures. */
export interface AgesShown {
  readonly ages: Ages
  readonly lasting: number
  readonly lifetime: Lifetime
  /** What Social Security pays each person a year on their own ({@link onYourOwn}); empty for one person. */
  readonly alone: readonly number[]
}

export interface AgesResult {
  readonly tried: number
  readonly choices: AgePairs['choices']
  readonly leftOut: AgePairs['leftOut']
  /** The futures every count shown is out of. */
  readonly paths: number
  readonly working: boolean
  readonly plan: AgesShown
  /** The pair B9 names, or null: the plan's ages stand. */
  readonly found: AgesShown | null
  /** They stand though a pair was ahead on the first set of futures: the plan's own futures did not bear it out, at the full
   *  count or at the size its bar would print. */
  readonly aheadOnce: boolean
  /** Someone still working, and another pair was counted in more futures than the one named, by the give or less. */
  readonly topAges: Ages | null
  /** The pair that pays the most lifetime Social Security, where it is neither of the two above. */
  readonly mostPaid: AgesShown | null
  /** Which pair pays the most lifetime Social Security. `none`: some pair's money ran out in the steady market, so it has no
   *  total and none can be said to pay the most. */
  readonly mostPaidIs: 'found' | 'plan' | 'other' | 'none'
}

export interface AgesProgress {
  /** Pairs through the first look, then pairs counted again in full. */
  readonly stage: 'first-look' | 'full-count'
  readonly done: number
  readonly of: number
}

/**
 * What Social Security pays each person a year on their own, once both had started and the one left is past full retirement
 * age: the larger of their own benefit and the survivor benefit on the other's record (`survivorYearBenefit`'s own rule,
 * `benefitYear.ts`), before anything pay held back is credited.
 */
export function onYourOwn(draft: ScenarioDraft, ages: Ages): readonly number[] {
  if (draft.people.length !== 2) return []
  const people = benefitPeople(draft, ages)
  const own = householdBenefits(people)
  return people.map((p, i) => {
    const pastFull = Math.ceil(fraMonthsForBirthYear(p.birthYear, 'survivor') / 12)
    return Math.max(own[i]!.ownAnnual, survivorBenefitAnnual(people[1 - i]!, p.birthYear, pastFull))
  })
}

const refuse = (what: string): never => {
  throw new Error(`[agesSearch] ${what}`)
}

/** Which futures a run's money lasts in, with full spending. A run with no reading ends the search: an unread run's share is
 *  a stand-in 0, never a pair that lasts in none. */
function lastingOf(wire: EngineWire): Lasting {
  if (wire.kind !== 'resolved') return refuse(wire.reason)
  if (wire.headline.outcomeState === 'indeterminate') return refuse('a run gave no reading')
  const futures = Uint8Array.from(wire.depletionYears, (y) => (y === NEVER_DEPLETED ? 1 : 0))
  return { paths: futures.length, count: futures.reduce((sum, f) => sum + f, 0), futures }
}

export interface AgesSearchInput {
  readonly answer: Extract<ModelAnswer, { kind: 'headline' | 'date' }>
  readonly seed: number
  readonly balancesYear: number
  readonly planClockYears: number
}

/** The whole search, on a pool its caller owns and closes. Rejects where the pool closed or any run gave no reading: there is
 *  no half answer. The same plan gives the same result whatever the pool's size. */
export async function searchAges({ answer, seed, balancesYear, planClockYears }: AgesSearchInput, pool: RunPool, onProgress: (p: AgesProgress) => void): Promise<AgesResult> {
  const { draft } = answer
  const state = agePairs(draft, planClockYears)
  if (state.kind !== 'pairs') return refuse('there is no pair to try')
  const { pairs, plan } = state
  const working = isDateRoute(draft)
  const planAt = pairs.findIndex((a) => keyOf(a) === keyOf(plan))
  const built = new Map<number, Extract<WhatIfRun, { kind: 'run' }>>()
  const runOf = (i: number): Extract<WhatIfRun, { kind: 'run' }> => {
    const known = built.get(i)
    if (known !== undefined) return known
    const run = whatIfRunFor(answer, seed, agesBundle(plan, pairs[i]!), balancesYear, false)
    if (run.kind !== 'run') return refuse(`a pair could not be run (${run.kind})`)
    built.set(i, run)
    return run
  }
  /** A pair's many futures at another size or set: the plan's own run in every other way, with nothing extra observed. */
  const many = (i: number, paths: number, onSeed: number) => (): EngineRunRequest => ({ params: { ...planAsEntered(runOf(i).many.params), paths }, seed: onSeed })
  const steady = (i: number) => (): EngineRunRequest => {
    const view = runOf(i).views.steady
    return view.kind === 'refused' ? refuse('the steady market could not be run') : view.request
  }
  const lifetimeOf = (i: number) => (wire: EngineWire): Lifetime => {
    if (wire.kind !== 'resolved' || wire.ledgerRows === undefined || wire.ledgerRows.length === 0) return refuse('a pair gave no yearly figures')
    const { meta } = runOf(i)
    const rows = wire.ledgerRows
    return ranOutBefore(meta, rows) !== null ? null : snapToGrain(lifetimeTotal(yearly(rows, lastIndexOf(meta, rows))))
  }

  const setB = deriveSeedB(seed)
  // The first look: every pair, its lifetime total beside it.
  onProgress({ stage: 'first-look', done: 0, of: pairs.length })
  const looks = await pool.run(pairs.map((_, i) => many(i, FIRST_LOOK_PATHS, setB)), lastingOf, (done) => onProgress({ stage: 'first-look', done, of: pairs.length }))
  const lifetimes = await pool.run(pairs.map((_, i) => steady(i)), (wire, i) => lifetimeOf(i)(wire))
  // The full count, on the same set.
  const kept = firstLookKeeps(looks, planAt)
  onProgress({ stage: 'full-count', done: 0, of: kept.length })
  const full = await pool.run(kept.map((i) => many(i, FULL_PATHS, setB)), (wire) => lastingOf(wire).count, (done) => onProgress({ stage: 'full-count', done, of: kept.length }))
  const chosen = choosePair(kept.map((i, k) => ({ ages: pairs[i]!, count: full[k]!, lifetime: lifetimes[i]! })), plan, FULL_PATHS, working)

  // Again on the plan's own futures: every pair the result shows, and the pick as the page itself will run it.
  const at = (ages: Ages): number => pairs.findIndex((a) => keyOf(a) === keyOf(ages))
  const mostDollars = Math.max(...lifetimes.map((l) => l ?? Number.NEGATIVE_INFINITY))
  const payers = lifetimes.includes(null) ? [] : pairs.flatMap((ages, i) => (lifetimes[i] === mostDollars ? [{ ages, i }] : [])).sort(tieBreak(plan))
  const pickAt = chosen === null ? null : at(chosen.pick.ages)
  const payerAt = payers.find((p) => p.i === pickAt)?.i ?? payers.find((p) => p.i === planAt)?.i ?? payers[0]?.i ?? null
  const show = [...new Set([planAt, ...(pickAt === null ? [] : [pickAt]), ...(payerAt === null ? [] : [payerAt])])]
  const ownCounts = await pool.run(show.map((i) => many(i, FULL_PATHS, seed)), (wire) => lastingOf(wire).count)
  const shown = (i: number): AgesShown => ({ ages: pairs[i]!, lasting: ownCounts[show.indexOf(i)]!, lifetime: lifetimes[i]!, alone: onYourOwn(draft, pairs[i]!) })
  const planShown = shown(planAt)
  let found: AgesShown | null = null
  if (pickAt !== null) {
    const pick = shown(pickAt)
    if (pick.lasting - planShown.lasting > giveOf(FULL_PATHS) && !(await printsLower(answer, runOf(pickAt), pool))) found = pick
  }
  const mostPaidIs = payerAt === null ? 'none' : payerAt === planAt ? 'plan' : found !== null && payerAt === pickAt ? 'found' : 'other'
  return {
    tried: pairs.length,
    choices: state.choices,
    leftOut: state.leftOut,
    paths: FULL_PATHS,
    working,
    plan: planShown,
    found,
    aheadOnce: chosen !== null && found === null,
    topAges: found !== null && chosen !== null && keyOf(chosen.top.ages) !== keyOf(chosen.pick.ages) ? chosen.top.ages : null,
    mostPaid: mostPaidIs === 'other' ? shown(payerAt!) : null,
    mostPaidIs,
  }
}

/** Would the pick's own bar print a lower count than the plan's? The page runs it at the plan's own size, so B9 looks first. */
async function printsLower(answer: AgesSearchInput['answer'], run: Extract<WhatIfRun, { kind: 'run' }>, pool: RunPool): Promise<boolean> {
  const [reading] = await pool.run([() => run.many], (wire) => {
    const got = fromWire(wire)
    return got.ok ? whatIfReading(got.result, run.track, run.offsetYears) : refuse(got.reason)
  })
  const own = planReadingFor(answer)
  const [a, b] = [reading ? readingCount(reading) : null, own === null ? null : readingCount(own)]
  return a === null || b === null || a.n < b.n
}
