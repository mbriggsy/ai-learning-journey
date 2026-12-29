/**
 * What `earlyDeathMeets.test.ts` and `earlyDeathJoins.test.ts` share: a run of one future with its deaths forced, through the app's own
 * route, and the two couples both files read. Not a test itself.
 */
import { expect } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { survivalToYear } from '@engine/longevity'
import { simulate, steadyFuture, type SimOutput } from '@engine/simulate'
import type { OverlayParams, PersonInputs, SimulationParams, SpendingRule } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildDateInput } from '@intake/intakeMap'
import { writeConfirmedWorkingYearCost } from '@intake/workingYearQuote'
import { DEV_SEEDS } from '@ui/devSeeds'

export const LATE = 32
/** The score that ends this life `offset` years from now: halfway between the odds of reaching that year and the year before it. */
const scoreFor = (p: Pick<PersonInputs, 'sex' | 'currentAge'>, offset: number): number => (survivalToYear(p, offset - 1) + survivalToYear(p, offset)) / 2
/** The steady market, with these deaths. */
const futureOf = (params: SimulationParams, deaths: readonly number[]) => ({ ...steadyFuture(params), longevityU: params.people.map((p, i) => scoreFor(p, deaths[i]!)) })
export const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution
}
/** One future in the steady market with these deaths: its year table, and the years after the money runs out where it does. */
export function runOf(params: SimulationParams, deaths: readonly number[]) {
  const run = dist(simulate(params, 7, { namedFuture: futureOf(params, deaths), ledgerRows: true, healthReadout: true }))
  const rows = run.ledgerRows!
  deaths.forEach((d, i) => expect(rows.findIndex((r) => !r.alive[i]!), `[premise] person ${i} is gone from year ${d}`).toBe(d < rows.length ? d : -1))
  return { rows, after: run.ledgerAfterRunOut }
}
export const rowsOf = (params: SimulationParams, deaths: readonly number[]) => runOf(params, deaths).rows
export const paramsAt = (d: ScenarioDraft, stop: number): SimulationParams => buildCandidateParams(buildDateInput(d)!, stop, 1)
/** The year table of one future, stopping `stop` years from now, with these deaths. */
export const yearsOf = (d: ScenarioDraft, stop: number, deaths: readonly number[]) => rowsOf(paramsAt(d, stop), deaths)

/** `daterepeat`'s couple, both 57, with only Alex at work, and the $40,000 car every 8 years from the first year nobody works. */
export const onePayCar: ScenarioDraft = (() => {
  const d = DEV_SEEDS.daterepeat as ScenarioDraft
  return writeConfirmedWorkingYearCost({
    ...d,
    people: [d.people[0], { ...d.people[1]!, workStatus: 'retired', retirementAge: 57, earnedIncomeReal: 0 }],
    health: { ...d.health, employerPlanCoversRetiredMember: true },
    budget: d.budget!.map((l) => (l.id === 'line-car' ? { ...l, everyYears: 8 } : l)),
  })
})()

/** Alex, 55, and Sam, 57 and stopped, with `savings` of Roth money, half in stocks, 0% returns and $40,000 a year of spending, for one
 *  person as for two. Alex stops at `alexStops`. */
export function flatCouple(spendingRule: SpendingRule, savings: number, alexStops: number, over: Partial<SimulationParams> = {}): SimulationParams {
  const person = (p: Partial<PersonInputs>): PersonInputs => ({ sex: 'female', currentAge: 55, birthYear: 1971, retirementAge: alexStops, earnedIncomeReal: alexStops > 55 ? 90_000 : 0, pia: 0, socialSecurityClaimAge: 67, ...p })
  return {
    initialPortfolio: savings,
    annualSpendingReal: 40_000,
    stockWeight: 0.5,
    people: [person({}), person({ sex: 'male', currentAge: 57, birthYear: 1969, retirementAge: 57, earnedIncomeReal: 0 })],
    survivorSpendingRatio: 1,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 1,
    maxHorizonYears: 8,
    longevityMode: 'sampled',
    overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 0, roth: savings }, filing: 'mfj', accumulation: { contributionsByPerson: [{}, {}] } } as unknown as OverlayParams,
    spendingRule: { ...spendingRule, holdFigureReal: 20_000 },
    ...over,
  }
}
/** Each year's living spending as a share of the plan's, with the style and these deaths; -1 in a year with none. */
export function sharesOf(params: SimulationParams, deaths: readonly number[]): readonly number[] {
  const reading = dist(simulate(params, 7, { namedFuture: futureOf(params, deaths) })).rule
  if (reading === undefined || 'unread' in reading) throw new Error('[test] the run reads its style')
  return reading.medianRatioByYear.map((x) => (x === null ? -1 : Math.round(x * 1e6) / 1e6))
}
/** Guardrails with a calculated start, and Floor and Ceiling at 15% and 20%. */
export const GUARDRAILS: SpendingRule = { style: 'guardrails', cutBeforeAge: 80, raiseBeforeAge: 80, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: false, startingRate: 'calculated' }
export const FLOOR_AND_CEILING: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }
