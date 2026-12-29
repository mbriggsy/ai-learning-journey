/**
 * Where a death before 65 meets the rest of the plan, through the app's own route (`buildDateInput`, then one tested stop): a cost that
 * comes every few years, a spending style's first year, what investing costs, a home sale, a purchase, a loan, the plan moved to 2027 and
 * the plan for the one who is left. Each future's deaths are forced by its lifespan scores; every expected figure is worked by hand.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { survivalToYear } from '@engine/longevity'
import { buildDraws, personOffsetsFor, ruleSurvivorPlanByYear, simulate, steadyFuture, type SimOutput } from '@engine/simulate'
import type { OverlayParams, PersonInputs, SimulationParams, SpendingRule } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { planForOne } from '@intake/planForOne'
import { writeConfirmedWorkingYearCost } from '@intake/workingYearQuote'
import { DEV_SEEDS } from '@ui/devSeeds'
import { movedToYear } from '@ui/planMove'

const LATE = 32
/** The score that ends this life `offset` years from now: halfway between the odds of reaching that year and the year before it. */
const scoreFor = (p: Pick<PersonInputs, 'sex' | 'currentAge'>, offset: number): number => (survivalToYear(p, offset - 1) + survivalToYear(p, offset)) / 2
const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution
}
/** The year table of one future in the steady market, stopping `stop` years from now, with these deaths. */
function rowsOf(params: SimulationParams, deaths: readonly number[]) {
  const future = { ...steadyFuture(params), longevityU: params.people.map((p, i) => scoreFor(p, deaths[i]!)) }
  const rows = dist(simulate(params, 7, { namedFuture: future, ledgerRows: true, healthReadout: true })).ledgerRows!
  deaths.forEach((d, i) => expect(rows.findIndex((r) => !r.alive[i]!), `[premise] person ${i} is gone from year ${d}`).toBe(d < rows.length ? d : -1))
  return rows
}
const paramsAt = (d: ScenarioDraft, stop: number): SimulationParams => buildCandidateParams(buildDateInput(d)!, stop, 1)
const yearsOf = (d: ScenarioDraft, stop: number, deaths: readonly number[]) => rowsOf(paramsAt(d, stop), deaths)

/** `daterepeat`'s couple, both 57, with only Alex at work, and the $40,000 car every 8 years from the first year nobody works. */
const onePayCar: ScenarioDraft = (() => {
  const d = DEV_SEEDS.daterepeat as ScenarioDraft
  return writeConfirmedWorkingYearCost({
    ...d,
    people: [d.people[0], { ...d.people[1]!, workStatus: 'retired', retirementAge: 57, earnedIncomeReal: 0 }],
    health: { ...d.health, employerPlanCoversRetiredMember: true },
    budget: d.budget!.map((l) => (l.id === 'line-car' ? { ...l, everyYears: 8 } : l)),
  })
})()

it('a cost that comes every 8 years counts from the last worker’s death, and is charged once, not in every year until the planned stop', () => {
  // Alex dies in year 2, six years before the planned stop. The car is a transport line, so one person pays 75% of it: $30,000.
  const rows = yearsOf(onePayCar, 8, [2, LATE])
  const without = yearsOf({ ...onePayCar, budget: onePayCar.budget!.filter((l) => l.id !== 'line-car'), annualSpendingReal: onePayCar.annualSpendingReal! - 40_000 }, 8, [2, LATE])
  const car = rows.map((r, t) => Math.round(r.spending! - without[t]!.spending!))
  expect(car.slice(2, 20)).toEqual([30_000, 0, 0, 0, 0, 0, 0, 0, 30_000, 0, 0, 0, 0, 0, 0, 0, 30_000, 0])
})

it('the plan’s figure for one person counts its years from the planned stop, though Alex is the only one at work', () => {
  // By the lines: Home $20,000 whole, and three quarters of Living's $16,000, of the first four years' $42,000 of travel, and of the car.
  const params = paramsAt(onePayCar, 8)
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  const { workingYearCostReal: _w, ...accumulation } = params.overlay!.accumulation!
  const plan = ruleSurvivorPlanByYear({ ...params, spendingRule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }, overlay: { ...params.overlay!, accumulation } }, { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }, offsets, higherClaimOffset, 18)
  expect(plan.survivorPlanLivingByYear.slice(8, 18).map(Math.round)).toEqual([93_500, 63_500, 63_500, 63_500, 32_000, 32_000, 32_000, 32_000, 62_000, 32_000])
})

describe('a death in the first year of a spending style, with a market drop in that year', () => {
  // Alex, 55, works to 60 and dies in year 2; Sam, 57, has stopped. $1,000,000 of Roth money, half in stocks, 0% returns, no cost while
  // Alex works. Stocks fall 40% as year 2 opens: 500,000 × 0.6 + 500,000 = 800,000. Sam spends the same $40,000 alone (a 100% share).
  //   GUARDRAILS: the start share is 40,000 ÷ 1,000,000 = 4%, over the savings before the drop. Year 2 draws 40,000, and
  //   (40,000 ÷ 800,000) ÷ 4% = 1.25 is past 1.2: a cut, so 36,000 from year 3. Then 0.9 × 960,000 ÷ 760,000 = 1.137: no second cut.
  //   FLOOR AND CEILING: year 2 spends the plan; year 3 is 760,000 ÷ 960,000 = 0.79, held at the lower limit, 85%: 34,000.
  const person = (over: Partial<PersonInputs>): PersonInputs => ({ sex: 'female', currentAge: 55, birthYear: 1971, retirementAge: 60, earnedIncomeReal: 90_000, pia: 0, socialSecurityClaimAge: 67, ...over })
  const params = (spendingRule: SpendingRule): SimulationParams => ({
    initialPortfolio: 1_000_000,
    annualSpendingReal: 40_000,
    stockWeight: 0.5,
    people: [person({}), person({ sex: 'male', currentAge: 57, birthYear: 1969, retirementAge: 57, earnedIncomeReal: 0 })],
    survivorSpendingRatio: 1,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 1,
    maxHorizonYears: 8,
    longevityMode: 'sampled',
    stockShocks: [{ year: 2, drop: 0.4 }],
    overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 0, roth: 1_000_000 }, filing: 'mfj', accumulation: { contributionsByPerson: [{}, {}] } } as unknown as OverlayParams,
    spendingRule: { ...spendingRule, holdFigureReal: 20_000 },
  })
  const shares = (rule: SpendingRule): readonly number[] => {
    const p = params(rule)
    const future = { ...steadyFuture(p), longevityU: [scoreFor(p.people[0]!, 2), scoreFor(p.people[1]!, 30)] }
    const reading = dist(simulate(p, 7, { namedFuture: future })).rule
    if (reading === undefined || 'unread' in reading) throw new Error('[test] the run reads its style')
    return reading.medianRatioByYear.map((x) => (x === null ? -1 : Math.round(x * 1e6) / 1e6))
  }
  it.each<[string, SpendingRule, readonly number[]]>([
    ['Guardrails', { style: 'guardrails', cutBeforeAge: 80, raiseBeforeAge: 80, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: false, startingRate: 'calculated' }, [1, 0.9, 0.9]],
    ['Floor and Ceiling', { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }, [1, 0.85, 0.85]],
  ])('%s starts at the death, on the savings before the drop', (_name, rule, expected) => {
    expect(shares(rule).slice(2, 5)).toEqual(expected)
  })
})

it('what investing costs goes on coming off growth after a death, in the same proportion every year', () => {
  const d = DEV_SEEDS.dateloan as ScenarioDraft
  const [free, paid] = [undefined, 1].map((investingCostPct) => yearsOf({ ...d, ...(investingCostPct !== undefined ? { investingCostPct } : {}) }, 5, [2, LATE]))
  // Growth is about 1% lower, and by the same share whoever is living.
  const kept = free!.slice(0, 12).map((r, t) => paid![t]!.growthScale / r.growthScale)
  for (const [t, x] of kept.entries()) {
    expect(x, `year ${t}`).toBeCloseTo(kept[0]!, 12)
    expect(x).toBeCloseTo(0.99, 2)
  }
  expect(free!.slice(0, 12).map((r, t) => paid![t]!.spending! - r.spending!)).toEqual(new Array(12).fill(0))
})

describe('a sale, a purchase and a loan after an early death', () => {
  const base = DEV_SEEDS.dateloan as ScenarioDraft
  const START = base.startCalendarYear

  it('a home sold after the year of the death leaves out $250,000 of its gain, not $500,000', () => {
    const d: ScenarioDraft = { ...base, oneTimeInflows: [{ id: 'sale', kind: 'homeSale', name: 'Selling the house', year: START + 3, amountReal: 450_000, soldForReal: 1_100_000, paidDollars: 250_000, mainHome: true }] }
    const gain = (deaths: readonly number[]): number => yearsOf(d, 5, deaths)[3]!.homeSaleTaxedGain!
    // Person 0 gone from year 3 filed jointly for year 2, so the one left has the couple's exclusion for one more year (26 U.S.C. §121(b)(4)).
    expect(gain([3, LATE])).toBeCloseTo(gain([LATE, LATE]), 6)
    // $250,000 of 2029's dollars, with prices up 2.41% and then 2.4% twice: ÷ (1.0241 × 1.024 × 1.024) = $232,805.
    expect((gain([2, LATE]) - gain([LATE, LATE])) / 1_000).toBeCloseTo(232.805, 0)
  })

  it('a purchase and a loan payment stay whole for the one left, and each is charged in its own calendar year', () => {
    const d: ScenarioDraft = { ...base, purchases: [{ id: 'roof', name: 'Roof', year: START + 3, amount: 20_000 }] }
    const [alone, both] = [yearsOf(d, 5, [1, 2]), yearsOf(d, 5, [LATE, LATE])]
    expect(alone.length, '[premise] both gone by year 2').toBe(2)
    const left = yearsOf(d, 5, [2, LATE])
    expect(left.slice(0, 7).map((r) => r.purchaseCost ?? 0)).toEqual([0, 0, 0, 20_000, 0, 0, 0])
    expect(left.slice(0, 7).map((r) => r.loanPayments)).toEqual(both.slice(0, 7).map((r) => r.loanPayments))
    expect(left[3]!.loanPayments, '[non-vacuity] the loan still runs').toBeGreaterThan(6_000)
  })
})

describe('cover before Medicare for the one left', () => {
  /** Alex 58 and working, Sam 60 and stopped, Alex's plan at work covering both until the stop in 2032. */
  const d = DEV_SEEDS.date as ScenarioDraft
  /** The federal age curve (CMS, 45 CFR 147.102(e)), typed from its table. A year is priced at the age on its January 1, one under the
   *  age reached in it. */
  const CURVE: Readonly<Record<number, number>> = { 60: 2.714, 61: 2.81, 62: 2.873, 63: 2.952 }

  it('Alex dies in 2029: Sam, 63, buys cover for 2029 and 2030, at Sam’s own part of the couple’s price, then Medicare starts', () => {
    const own = rowsOf(paramsAt(d, 6), [3, LATE])
    expect(own.slice(0, 7).map((r) => r.premiums.acaNet > 0)).toEqual([false, false, false, true, true, false, false])
    // The couple's whole price in those years, from the same plan stopping now.
    const couple = paramsAt(d, 0).overlay!.enrolledPremium!
    for (const [t, alex, sam] of [[3, 60, 62], [4, 61, 63]] as const) {
      const part = couple[t]! * (CURVE[sam]! / (CURVE[alex]! + CURVE[sam]!))
      // All of it: Sam draws pre-tax money, over the income limit for the discount.
      expect(own[t]!.premiums.acaNet, `year ${t}`).toBeCloseTo(part, 2)
      expect(own[t]!.premiumsByPerson.map((p) => p.acaNet > 0)).toEqual([false, true])
    }
  })

  it('the plan moved to 2027: each a year older, the same death in 2029 opens the same two years of cover, and 2028 can have one of them alone', () => {
    const moved = movedToYear(d, 2027, 'pick-up')
    expect(moved.people.map((p) => p.currentAge)).toEqual([59, 61])
    const params = paramsAt(moved, 5)
    const rows = rowsOf(params, [2, LATE])
    expect(rows.flatMap((r) => (r.premiums.acaNet > 0 ? [2027 + r.t] : []))).toEqual([2029, 2030])
    expect(rowsOf(params, [1, LATE]).flatMap((r) => (r.premiums.acaNet > 0 ? [2027 + r.t] : []))).toEqual([2028, 2029, 2030])
  })

  it('every pair of early deaths runs and adds up, on every kind of cover, with the health readout on', () => {
    const runs: readonly (readonly [string, SimulationParams])[] = [
      ...(['date', 'datesolo', 'datetwostops', 'birthmonth'] as const).map((k) => [k, paramsAt(DEV_SEEDS[k] as ScenarioDraft, 4)] as const),
      ...(['health', 'healthcobra', 'birthmonthhealth', 'moved65'] as const).map((k) => [k, { ...buildSpineParams(DEV_SEEDS[k] as ScenarioDraft)!, paths: 1 }] as const),
    ]
    let charged = 0
    for (const [name, params] of runs) {
      for (const a of [1, 2, 4, 6, LATE]) {
        for (const b of [1, 3, 5, LATE]) {
          for (const r of rowsOf(params, [a, b])) {
            const parts = r.premiumsByPerson.reduce((sum, p) => sum + p.acaNet, 0)
            expect(parts, `${name} ${a}/${b} year ${r.t}`).toBeCloseTo(r.premiums.acaNet, 6)
            r.premiumsByPerson.forEach((p, i) => { if (!r.alive[i]) expect(p.acaNet + p.medicare, `${name} ${a}/${b} year ${r.t}: nobody who has died pays`).toBe(0) })
            if (parts > 0 && r.alive.includes(false)) charged++
          }
        }
      }
    }
    expect(charged, '[non-vacuity] years where the one left buys cover').toBeGreaterThan(100)
  })
})

it('the plan for the one who is left: one life, no lists of its own, and a year before 65 is a year it can end', () => {
  const marked = planForOne({ ...(DEV_SEEDS.date as ScenarioDraft), passed: { personIndex: 1, year: 2025, started: false } })
  expect(marked.people.map((p) => p.currentAge)).toEqual([58])
  // One person's own marketplace prices, which the marked plan asks for again.
  const d = writeConfirmedWorkingYearCost({ ...marked, health: { ...marked.health, enrolledPremiumMonthlyToday: 530, slcspMonthlyToday: 480 } })
  const params = buildCandidateParams(buildDateInput(d)!, 4, 4_000)
  expect(params.overlay!.coverByFuture, 'nobody is left to price cover for').toBeUndefined()
  const run = dist(simulate(params, 7))
  expect(run.depletionYears.every(Number.isFinite)).toBe(true)
  // The table's own odds for a woman of 58 to miss 65, over the draws the run makes.
  const early = buildDraws(7, params.paths, params.maxHorizonYears, 1).longevityU.filter(([u]) => u! >= survivalToYear(params.people[0]!, 7)).length / params.paths
  expect(early).toBeGreaterThan(0.03)
  expect(early).toBeLessThan(0.08)
})
