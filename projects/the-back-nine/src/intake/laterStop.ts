/**
 * src/intake/laterStop.ts: the two answers of the separate-stops build (`docs/plans/features/separate-stops-build-spec.md`,
 * U4) as the runs read them: who keeps working after the first stop, and the 59½ rule.
 *
 * The later stop is asked, shown and run only while BOTH people work: with one worker there is no first stop to work past.
 * A move to retired clears the saved answer (`familyFields.ts`), and this is the one read that decides whether it runs.
 *
 * And the stops they typed (`docs/plans/features/typed-stop-ages.md`), each an age or a month and year, and "the ages" below means
 * either: {@link typedStopsFor} alone turns them into stop years and months. With both in, they say who works longer and by how
 * much; the saved answer says the rest.
 */
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { isPricedState } from '@engine/constants/stateTax'
import { stateIncomeTax } from '@engine/stateTax'
import { budgetGoverns, isActiveAt } from '@budget/budgetModel'
import { LATER_STOP_YEARS_MAX } from '@shared/incomeBounds'
import type { EnteredAccount, LaterStop, LaterStopV23, PersonInputsV3, WhatIfLaterStopV24, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '@ui/copy'
import { priceFrameOf } from './ownRates'
import { pretaxPart, workingYearCostFigure, workingYearStateTaxReading } from './workingYearQuote'

export const bothWork = (d: Pick<ScenarioDraft, 'people' | 'passed'>): boolean =>
  d.passed === undefined && d.people.length === 2 && d.people.every((p) => p.workStatus === 'working')

/** When each of them stops, off what they typed. */
export interface TypedStops {
  /** Years from the plan's first year to the first stop: 0 or more. */
  readonly firstStop: number
  /** How many months of their stop year each person works, by person: 0 for a stop on January 1, and for anyone not working. */
  readonly monthsByPerson: readonly number[]
  /** Who stops last, and how many years after the first. Absent where they stop in one year, or one person works. */
  readonly later?: { readonly personIndex: 0 | 1; readonly years: number }
  /** Who typed a stop in a year before the plan's first: it runs as stopped on that January 1. */
  readonly passed: readonly number[]
}

type StopAges = Pick<ScenarioDraft, 'people' | 'passed' | 'startCalendarYear'>

/** The living people who still work: the ones who can type an age. */
export const workingPeople = (d: Pick<ScenarioDraft, 'people' | 'passed'>): readonly number[] => d.people.flatMap((p, i) => (p.workStatus === 'working' && !(d.people.length === 2 && d.passed?.personIndex === i) ? [i] : []))

/** Someone typed an age and someone else who works did not: both, or neither. */
export const stopAgeMissing = (d: StopAges): readonly number[] => {
  const working = workingPeople(d)
  const blank = working.filter((i) => d.people[i]!.plannedStop === undefined)
  return blank.length === working.length ? [] : blank
}

/** The calendar year a typed stop falls in: the one they typed, or the one they reach that age in. Undefined with no stop typed, or
 *  an age and no birth year. */
export function plannedStopYear(p: Partial<Pick<PersonInputsV3, 'plannedStop' | 'birthYear'>>): number | undefined {
  if (p.plannedStop === undefined) return undefined
  if ('year' in p.plannedStop) return p.plannedStop.year
  return p.birthYear === undefined ? undefined : p.birthYear + p.plannedStop.age
}

/** The first month with no pay in the year a typed stop falls in, 1 to 12: the one they typed, or the birthday's. January for an age
 *  with no birth month. */
export const firstMonthOff = (p: Partial<Pick<PersonInputsV3, 'plannedStop' | 'birthMonth'>>): number =>
  p.plannedStop !== undefined && 'month' in p.plannedStop ? p.plannedStop.month : (p.birthMonth ?? 1)

/**
 * The stops the typed ages give, or undefined where none is typed, one is still blank, or an age has no birth year to count from.
 * Work stops at the start of the month they typed, or at the birthday. The months of that year are the whole ones before it: none
 * for an age with no birth month. A stop typed by month reads nothing of the birth date.
 *
 * EACH STOP IS HELD TO THE PLAN'S FIRST YEAR BEFORE THE GAP IS TAKEN. Stops in 2031 and 2034 on a plan moved to 2033 are 0 and 1, so
 * the second is still 2034. The gap of the raw ages, 3, would move it to 2036: two more years of pay nobody typed.
 */
export function typedStopsFor(d: StopAges): TypedStops | undefined {
  const working = workingPeople(d)
  const years = d.people.map(plannedStopYear)
  if (working.length === 0 || working.some((i) => years[i] === undefined)) return undefined
  const raw = (i: number): number => years[i]! - d.startCalendarYear
  const passed = working.filter((i) => raw(i) < 0)
  const stops = working.map((i) => Math.max(0, raw(i)))
  const firstStop = Math.min(...stops)
  const last = Math.max(...stops)
  const monthsByPerson = d.people.map((p, i) => (working.includes(i) && !passed.includes(i) ? firstMonthOff(p) - 1 : 0))
  return { firstStop, monthsByPerson, ...(last > firstStop ? { later: { personIndex: working[stops.indexOf(last)] as 0 | 1, years: last - firstStop } } : {}), passed }
}

/**
 * The plan with the stops a what-if's two stop levers ask for (T17), for the copy it runs and for Apply alike: the first stop is the
 * lever's year, else the plan's; who works longer and by how much are the later-stop lever's, else the plan's. Both levers are read
 * at once, so their order never matters. The plan itself where no stop is entered: such a plan keeps its levers off its people.
 *
 * ONLY SOMEONE WHOSE STOP YEAR MOVES IS GIVEN A NEW STOP, said the way they entered it: that year's birthday, or the same month of
 * that year. The years compared are the ones the plan runs ({@link typedStopsFor}'s, held to its first year), so a stop already
 * passed stays passed. Written again in the plan's first year, it would hand back months of pay nobody entered.
 */
export function withStopsMoved(d: ScenarioDraft, firstStop: number | undefined, later: WhatIfLaterStopV24 | undefined): ScenarioDraft {
  const typed = typedStopsFor(d)
  if (typed === undefined) return d
  const first = firstStop ?? typed.firstStop
  const last = later === undefined ? typed.later : later.kind === 'together' ? undefined : later.laterStop
  const stopOf = (i: number, from: number, longer: Pick<LaterStop, 'personIndex' | 'years'> | undefined): number => from + (longer?.personIndex === i ? longer.years : 0)
  const moved = workingPeople(d).filter((i) => stopOf(i, first, last) !== stopOf(i, typed.firstStop, typed.later))
  if (moved.length === 0) return d
  const people = d.people.map((p, i) => {
    if (!moved.includes(i) || p.plannedStop === undefined) return p
    const year = d.startCalendarYear + stopOf(i, first, last)
    // A stop entered as an age has a birth year here, or there would be no stops to move.
    return { ...p, plannedStop: 'month' in p.plannedStop ? { year, month: p.plannedStop.month } : { age: year - p.birthYear! } }
  })
  return { ...d, people: people as unknown as ScenarioDraft['people'] }
}

/** The ages give one of them a later stop, and nothing saved says which job that is or whether its plan covers them both. Each
 *  default would be the rosy guess, so the plan waits for the answer. */
export function laterJobMissing(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): boolean {
  const later = typedStopsFor(d)?.later
  return later !== undefined && d.laterStop?.personIndex !== later.personIndex
}

/** The typed ages can't run yet: one of two is blank, the first stop is past the years B9 tries, the stops are too far apart, or the
 *  later job isn't answered. An edit on another card can do any of these, so it is a fact the plan waits for, never a refusal. */
export function stopAgesOwed(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): boolean {
  if (stopAgeMissing(d).length > 0 || laterJobMissing(d)) return true
  const typed = typedStopsFor(d)
  return typed !== undefined && (typed.firstStop > DATE_OFFSET_WINDOW_TOP || (typed.later?.years ?? 0) > LATER_STOP_YEARS_MAX.value)
}

/** The later stop as the plan has it, its display fields kept: the saved answer, its person and years the typed ages' own where
 *  both are in. Every reader of the draft's `laterStop` asks this, so none can show a gap the ages no longer give. */
export function laterStopSaved(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): LaterStopV23 | undefined {
  if (d.laterStop === undefined || !bothWork(d)) return undefined
  const typed = typedStopsFor(d)
  if (typed === undefined || (typed.later?.personIndex === d.laterStop.personIndex && typed.later.years === d.laterStop.years)) return d.laterStop
  return typed.later === undefined || laterJobMissing(d) ? undefined : { ...d.laterStop, years: typed.later.years }
}

/** The later stop this plan runs with, or undefined: they stop in the same year. How its pay is shown (`payPeriod`) is the
 *  card's alone, so it never reaches a run. Retirement expenses from the second stop is what an unanswered plan runs, so that
 *  answer is taken off too: the two runs are one, byte for byte. */
export function laterStopFor(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): LaterStop | undefined {
  const saved = laterStopSaved(d)
  if (saved === undefined) return undefined
  if (saved.payPeriod === undefined && saved.spendingStarts !== 'second-stop') return saved
  const { payPeriod: _shown, spendingStarts, ...run } = saved
  return spendingStarts === 'first-stop' ? { ...run, spendingStarts } : run
}

/** The first calendar year person `i`'s job pays nothing in, off the stops they entered; undefined with none in, since the run then
 *  tries many. A change of pay or of a deposit dated in that year or later never happens: the run's own rule (`depositsEnd` and
 *  `withPayStepsUntil`, `src/engine/dateSearch.ts`). Where a smaller job follows, the one who takes it leaves this one at the first
 *  stop, with the first stopper's months. */
export function jobOverFrom(d: StopAges & Pick<ScenarioDraft, 'laterStop'>, i: number): number | undefined {
  const typed = typedStopsFor(d)
  if (typed === undefined || !workingPeople(d).includes(i)) return undefined
  if (laterJobNow(d, i)?.payReal !== undefined) return d.startCalendarYear
  const worksOn = typed.later?.personIndex === i
  const smaller = worksOn && laterStopFor(d)?.payReal !== undefined
  const months = typed.monthsByPerson[smaller ? 1 - i : i]!
  return d.startCalendarYear + typed.firstStop + (worksOn && !smaller ? typed.later!.years : 0) + (months > 0 ? 1 : 0)
}

/**
 * Who is already on the later job: the first stop they entered has come, and this one's has not. Undefined with no stop entered, and
 * wherever the run takes the later stop itself ({@link laterStopFor}): this is the two plans that leave it none to take.
 *  - THE PLAN HAS MOVED TO THE LAST STOP'S YEAR. The stop that has passed is held to that year too, so the two read as one stop year.
 *    Two stops truly entered for one year are not this: nobody works past the other there.
 *  - THE FIRST TO STOP HAS PASSED AWAY, in the year of that stop or later. One person is left, and no first stop to work past.
 */
export function worksPastFirstStop(d: StopAges): 0 | 1 | undefined {
  const [a, b] = d.people.map((p) => (p.workStatus === 'working' ? plannedStopYear(p) : undefined))
  if (a === undefined || b === undefined || a === b) return undefined
  const on = a < b ? 1 : 0
  const [first, last, now] = [Math.min(a, b), Math.max(a, b), d.startCalendarYear]
  if (last < now) return undefined
  return (d.passed === undefined ? first < now && last === now : first <= now && d.passed.personIndex !== on) ? on : undefined
}

/** The saved answer about the later job person `i` is already on ({@link worksPastFirstStop}): its pay only where the answer names
 *  them. When Retirement expenses start is the household's, whoever it names. */
export function laterJobNow(d: StopAges & Pick<ScenarioDraft, 'laterStop'>, i: number): LaterStopV23 | undefined {
  const saved = d.laterStop
  const on = worksPastFirstStop(d)
  if (saved === undefined || on === undefined || on !== i) return undefined
  if (saved.personIndex === on) return saved
  const { payReal: _pay, payPeriod: _shown, ...rest } = saved
  return { ...rest, personIndex: on }
}

/** An account nothing goes into any more: its deposits, the match and the employer's HSA money gone, with their changes. */
export function withoutDeposits(a: EnteredAccount): EnteredAccount {
  const { annualContribution: _own, employerMatchAnnual: _match, hsaEmployerAnnual: _hsa, depositPeriod: _shown, depositSteps: _later, depositDeducted: _deducted, ...rest } = a
  return rest
}

/** The plan with no premium taken from person `i`'s pay before tax, on a finished working-year cost or a started one. */
export function withoutPretaxPremiums(d: ScenarioDraft, i: number): ScenarioDraft {
  const drop = <T extends { readonly pretaxPremiumsByPerson?: readonly number[] }>(w: T): T => {
    const { pretaxPremiumsByPerson: parts, ...rest } = w
    return parts === undefined ? w : ({ ...rest, ...pretaxPart(parts.map((x, j) => (j === i ? 0 : x))) } as T)
  }
  return {
    ...d,
    ...(d.workingYearCost?.kind === 'entered' ? { workingYearCost: drop(d.workingYearCost) } : {}),
    ...(d.workingYearCostStarted !== undefined ? { workingYearCostStarted: drop(d.workingYearCostStarted) } : {}),
  }
}

/** The plan with person `i` on the smaller job they entered, and off the main one: that job's pay, no change of pay, nothing going into
 *  their accounts, and no premium taken from pay before tax. What the run ends at the first stop (`depositsEnd` and `premiumsEnd`,
 *  `src/engine/dateSearch.ts`), written on a plan. The plan itself where the later job is the same one. */
export function onLaterJob(d: ScenarioDraft, i: number, job: Pick<LaterStopV23, 'payReal' | 'payPeriod'>): ScenarioDraft {
  const { payReal, payPeriod } = job
  if (payReal === undefined) return d
  const people = d.people.map((p, j) => {
    if (j !== i) return p
    const { paySteps: _steps, payPeriod: _shown, ...person } = p
    return { ...person, earnedIncomeReal: payReal, ...(payPeriod !== undefined ? { payPeriod } : {}) }
  })
  const enteredAccounts = d.enteredAccounts.map((a) => (a.ownerIndex === i ? withoutDeposits(a) : a))
  return withoutPretaxPremiums({ ...d, people: people as unknown as ScenarioDraft['people'], enteredAccounts }, i)
}

/** A year of Retirement expenses as one flat figure, the way a working year is charged: each line of their first year, one that
 *  repeats at its yearly average. A line for that year alone is left out: the run charges it whole at the stop. */
function retirementYearReal(d: ScenarioDraft): number {
  if (!budgetGoverns(d.budget)) return d.annualSpendingReal ?? 0
  const lines = d.budget.map((l) => (l.everyYears !== undefined ? (l.startYear < l.everyYears ? l.annualAmountReal / l.everyYears : 0) : isActiveAt(l, 0) && l.endYear !== 0 ? l.annualAmountReal : 0))
  return lines.reduce((sum, x) => sum + x, d.health.oopMedicalAnnual ?? 0)
}

/** The plan whose working year costs no less than its Retirement expenses, which started at the first stop: the health premiums
 *  entered on their own beside them, and the tax on pay of a state B9 charges it for only inside a working year's cost
 *  (Pennsylvania). */
function costsRetirementExpenses(d: ScenarioDraft, pay: number): ScenarioDraft {
  const w = d.workingYearCost
  if (w === undefined) return d
  const state = d.retirementState
  const taxOnPay =
    state !== undefined && isPricedState(state) && workingYearStateTaxReading(d) === 'class-based'
      ? stateIncomeTax({ state, filing: d.filing ?? 'mfj', calendarYear: d.startCalendarYear, priceShift: priceFrameOf(d), minLivingAge: 0, pretaxDistribution: 0, conversion: 0, ongoingTaxable: pay, realizedGain: 0, ssBenefitTaxable: 0 })
      : 0
  const least = retirementYearReal(d) + (w.kind === 'entered' ? (w.premiumsReal ?? 0) : 0) + taxOnPay
  if (least <= workingYearCostFigure(w)) return d
  if (w.kind === 'confirmed') return { ...d, workingYearCost: { kind: 'entered', amountReal: least, entryPeriod: 'year', stateTaxReading: w.stateTaxReading } }
  const { itemized: _lines, keptOverQuoteReal: _kept, ...bare } = w
  return { ...d, workingYearCost: { ...bare, amountReal: least } }
}

/**
 * The plan a still-working run is built from (`buildDateInputBeforeLeftOver`, `intakeMap.ts`): once the first of them has stopped, the
 * one who works on is on the later job they entered, never back on the main job's pay. THE SAME OBJECT wherever that isn't so, and
 * always with no stop entered.
 *
 * MADE FOR THE RUN ALONE, never saved and never handed to a page: the what-ifs and Apply move the stops of the plan as saved, so a
 * copy made any earlier would run one plan on the what-if and another after Apply.
 */
export function runAfterFirstStop(d: ScenarioDraft): ScenarioDraft {
  // A plan for the one left holds the answer only where this is so (`planForOne.ts`).
  const i = d.forOne !== undefined ? 0 : worksPastFirstStop(d)
  const job = i === undefined ? undefined : d.forOne !== undefined ? d.laterStop : laterJobNow(d, i)
  if (i === undefined || job === undefined || (job.payReal === undefined && job.spendingStarts !== 'first-stop')) return d
  const plan = withoutLaterStop(onLaterJob(d, i, job))
  return job.spendingStarts === 'first-stop' ? costsRetirementExpenses(plan, plan.people[i]!.earnedIncomeReal ?? 0) : plan
}

/** What a working year costs in the run, where its Retirement expenses started at the first stop and come to more than the figure the
 *  plan holds: for a line that names the year's cost. Undefined where the run charges the plan's own figure. `d`: the plan the run
 *  reads (`planForOne`). */
export function raisedWorkingCost(d: ScenarioDraft): number | undefined {
  const [held, run] = [d.workingYearCost, runAfterFirstStop(d).workingYearCost].map((w) => (w === undefined ? undefined : workingYearCostFigure(w)))
  return run !== held ? run : undefined
}

/** Whether the household said Retirement expenses start at the first of two stops, and that stop is ahead or has come: for the words
 *  on the two expense cards. A run asks {@link spendsFromFirstStop}. */
export function expensesFromFirstStop(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): boolean {
  const on = worksPastFirstStop(d)
  return spendsFromFirstStop(d) || (on !== undefined && laterJobNow(d, on)?.spendingStarts === 'first-stop')
}

/** Whether this plan's Retirement expenses start at the first of two stops (`LaterStop.spendingStarts`): the one read every
 *  sentence about which years they cover takes. */
export const spendsFromFirstStop = (d: StopAges & Pick<ScenarioDraft, 'laterStop'>): boolean => laterStopFor(d)?.spendingStarts === 'first-stop'

/** The same read for a what-if's copy, by the rule its later-stop lever is applied with (`whatIf.ts`): a lever that says
 *  nothing of when Retirement expenses start leaves the plan's answer standing. No such lever: the plan's own. */
export function spendsFromFirstStopUnder(d: StopAges & Pick<ScenarioDraft, 'laterStop'>, levers: readonly WhatIfLeverV6[]): boolean {
  const lever = levers.find((l) => l.kind === 'later-stop')
  if (lever?.kind !== 'later-stop') return spendsFromFirstStop(d)
  if (lever.choice.kind === 'together' || !bothWork(d)) return false
  return (lever.choice.laterStop.spendingStarts ?? d.laterStop?.spendingStarts) === 'first-stop'
}

/** Years from the first stop to the one a budget's own years count from: 0 where one stop, or spending from the first. For a
 *  page with only a draft; one with a run reads the run's own `retirementSpending`. */
export function yearsToSpending(d: StopAges & Pick<ScenarioDraft, 'laterStop'>): number {
  const later = laterStopFor(d)
  return later === undefined || later.spendingStarts === 'first-stop' ? 0 : later.years
}

/** The plan with the question of a later stop not answered: neither a later stop nor "neither of us" (`stopTogether`). */
export function withoutLaterStop(d: ScenarioDraft): ScenarioDraft {
  if (d.laterStop === undefined && d.stopTogether === undefined) return d
  const { laterStop: _gone, stopTogether: _answer, ...rest } = d
  return rest
}

/** The calendar year the 59½ rule opens this person's accounts: the year they turn 60, the run's own line (a whole age under
 *  59½ is held, `retirementHeldAt` in `src/engine/taxOverlay.ts`). Undefined once they are past it, or with no age known. */
export function retirementOpensIn(d: Pick<ScenarioDraft, 'people' | 'startCalendarYear'>, i: 0 | 1): number | undefined {
  const age = d.people[i]?.currentAge
  return age === undefined || age >= 60 ? undefined : d.startCalendarYear + 60 - age
}

/** Someone's accounts are still under the rule's age line (the year they turn 60), or an age isn't known yet. */
export const anyUnder60 = (d: Pick<ScenarioDraft, 'people'>): boolean => d.people.some((p) => p.currentAge === undefined || p.currentAge < 60)

const premiumsEnteredApart = (d: ScenarioDraft): number | undefined => (d.workingYearCost?.kind === 'entered' ? d.workingYearCost.premiumsReal : undefined)

/** Retirement expenses start at the first stop, the later job covers them both, and no premium was entered on its own: the
 *  years between charge none, which can only flatter the answer. */
export const laterPremiumsMissing = (d: ScenarioDraft): boolean =>
  spendsFromFirstStop(d) && laterStopSaved(d)?.coversBoth === true && premiumsEnteredApart(d) === undefined

/** Under “When the first of you stops”: what the years between charge, and the two things only the household can add. The later
 *  job's premiums come from the working-year answer, where they were entered on their own; with no cover for both, marketplace
 *  cover is charged instead and the note under that answer says so. `covers`: the drawer's own answer, saved or not. */
export function firstStopSpendingWords(d: ScenarioDraft, covers: boolean | undefined): string {
  const premiums = premiumsEnteredApart(d)
  return [
    copy.laterStopSpendFirstHelp,
    ...(covers !== true || premiums === 0 ? [] : [premiums === undefined ? copy.laterStopSpendPremiumsOut : copy.laterStopSpendPremiumsIn]),
    ...(workingYearStateTaxReading(d) === 'unpriced' ? [copy.laterStopSpendStateTax] : []),
    copy.laterStopSpendOtherTax,
    copy.laterStopSpendAddOnGoals,
  ].join(' ')
}
