/**
 * Where a death before 65 meets what landed beside it: a loan nobody could pay off early, a home sale that pays its loan, the housing costs
 * typed on a sale, one stock's fall under a spending style, Social Security's and the Winner card's counts with a style, and all of a sale
 * in a plan moved to 2027. The same route and the same forced deaths as `earlyDeathMeets.test.ts`; every expected figure is worked by hand.
 *
 * TWO SUMS MOST OF THEM USE. Prices rise 2.41% a year through 2035 (the price index's own table), so a figure fixed in dollars is divided
 * by 1.0241 for each year after the first: 1.04878081 for two years, 1.07405643 for three. The loan is $300,000 at 6%, $1,798.65 a month,
 * read in January 2026: $21,583.80 a year, and after n payments it owes 300,000 × 1.005ⁿ − 1,798.65 × (1.005ⁿ − 1) ÷ 0.005, which is
 * $288,252.27 after 36 (the end of 2028) and $283,843.68 after 48 (the end of 2029).
 */
import { describe, expect, it } from 'vitest'
import { fromWire } from '@engine/engineWire'
import { runEngine } from '@engine/engineProtocol'
import { survivalToYear } from '@engine/longevity'
import { buildDraws, priceShiftOfRun } from '@engine/simulate'
import { NEVER_DEPLETED, type LoanRecord, type OneTimeHomeSale, type SimulationParams, type WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { EngineRunRequest } from '@store/runLanes'
import { loansPaidEarlyFor } from '@intake/intakeMap'
import { withSaleCosts } from '@intake/saleCosts'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { writeConfirmedWorkingYearCost } from '@intake/workingYearQuote'
import { DEV_SEEDS } from '@ui/devSeeds'
import { movedToYear } from '@ui/planMove'
import { claimReading, claimsSummaryView, claimStrategies, type ReadingState, type StrategyId } from '@ui/screens/retirement/socialSecurityView'
import type { RunRows } from '@ui/screens/retirement/cashFlowsView'
import { headlineAnswer } from '@ui/screens/tax/__tests__/fixtures'
import { styledCounts } from '@ui/screens/tax/strategiesView'
import { stressRunFor } from '@ui/workbench/stressRun'
import { answerKey } from '@ui/workbench/tableRun'
import { createCopySlot, hostReadingFor, whatIfRunFor, whatIfSlotView } from '@ui/workbench/whatIfRun'
import { FLOOR_AND_CEILING, flatCouple, GUARDRAILS, LATE, onePayCar, paramsAt, rowsOf, runOf, sharesOf, yearsOf } from './earlyDeathRuns'

/** Alex, 58, works for $150,000; Sam, 60, has stopped. $84,000 a year for two, so three quarters of it, $63,000, for one. */
const COUPLE = DEV_SEEDS.date as ScenarioDraft
const LOAN: LoanRecord = { ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: 2029 }
/** What the loan's payments come to in today's dollars, 2026 on: 21,583.80 ÷ 1.0241ⁿ. */
const PAYMENTS = [21_583.8, 21_075.87, 20_579.9, 20_095.59, 19_622.69, 19_160.91]
/** The house: $1,100,000 in 2029, bought for $250,000, $450,000 of it kept before the loan. */
const SALE: OneTimeHomeSale = { id: 'sale', kind: 'homeSale', name: 'Selling the house', year: 2029, amountReal: 450_000, soldForReal: 1_100_000, paidDollars: 250_000, mainHome: true }
const selling = (d: ScenarioDraft): ScenarioDraft => ({ ...d, oneTimeInflows: [SALE] })
/** $24,000 a year for this home through 2029, $14,000 for the next one from 2030. */
const housed = (d: ScenarioDraft): ScenarioDraft => withSaleCosts(d, SALE, { before: 24_000, after: 14_000 }, { before: 'This home', after: 'The next home' })
const reconfirmed = (d: ScenarioDraft): ScenarioDraft => writeConfirmedWorkingYearCost(d)
/** Every row's figure from `from`, to the cent. */
const expectEach = (got: readonly (number | undefined)[], want: readonly number[], what: string): void => {
  expect(got.length, what).toBe(want.length)
  want.forEach((x, i) => expect(got[i], `${what}, place ${i}`).toBeCloseTo(x, 1))
}

/** The couple with $50,000 of savings and a pension of Sam's, $45,000 a year. */
const THIN: ScenarioDraft = {
  ...COUPLE,
  enteredAccounts: [{ ...COUPLE.enteredAccounts[0]!, valueToday: 30_000, annualContribution: 0, employerMatchAnnual: 0 }, { ...COUPLE.enteredAccounts[1]!, valueToday: 20_000 }],
  incomeStreams: [{ type: 'pension', ownerIndex: 1, annualRealToday: 45_000, startAge: 60, colaMode: 'real-flat', survivorPct: 1, taxableFraction: 1 }],
  loans: [LOAN],
}

describe('a loan to be paid off early, one of the two gone first and the money out before that year', () => {
  // Alex dies in 2027, so Sam's own income is weighed: $45,000 and the survivor benefit, $21,160 at most, is under $67,000 a year.
  //   THE PAYOFF: 288,252.27 ÷ 1.07405643 = $268,377.20, over four times that. Nobody makes it, so the loan's own payments go on.
  //   THE PAYMENTS come first out of what tax and premiums leave of that income, so each is paid whole.
  const laterYears = (params: SimulationParams) => {
    const { rows, after } = runOf(params, [1, LATE])
    if (after === undefined || 'unread' in after) throw new Error('[premise] the money runs out')
    expect(rows.length, '[premise] out of money before 2029').toBeLessThan(4)
    return after.years.map((y) => {
      if (y.kind === 'working') throw new Error('[premise] nobody is at work')
      return { t: y.t, owed: y.loanOwed, paid: y.loanPaid, missed: y.payoffsMissed }
    })
  }
  const withPayoffs = (d: ScenarioDraft): SimulationParams => {
    const p = paramsAt(d, 6)
    return { ...p, ...loansPaidEarlyFor(d, p.maxHorizonYears, priceShiftOfRun(p)) }
  }
  const [y29, y30, y31] = [PAYMENTS[3]!, PAYMENTS[4]!, PAYMENTS[5]!]

  it('the payoff is missed in 2029, and the loan’s own payments go on from that year, each paid whole', () => {
    const d = reconfirmed(THIN)
    const years = laterYears(withPayoffs(d))
    expect(years.flatMap((y) => (y.missed !== undefined ? [[y.t, y.missed]] : []))).toEqual([[3, [LOAN.id]]])
    const from29 = years.filter((y) => y.t >= 3 && y.t <= 5)
    expectEach(from29.map((y) => y.owed), [y29, y30, y31], 'owed')
    expectEach(from29.map((y) => y.paid), [y29, y30, y31], 'paid')
    // Told nothing of the payoff, the table would owe all of it in 2029 and nothing after.
    const untold = laterYears(paramsAt(d, 6)).filter((y) => y.t >= 3 && y.t <= 5)
    expectEach(untold.map((y) => y.owed), [268_377.2, 0, 0], '[the fault] owed')
  })

  it('a plan with a spending style carries the payoff itself, and owes the same', () => {
    const d = reconfirmed({ ...THIN, holdFigureReal: 40_000, spendingStyle: guardrailsAtDefaults() })
    const params = paramsAt(d, 6)
    expect(params.spendingRule?.style).toBe('guardrails')
    expectEach(laterYears(params).filter((y) => y.t >= 3 && y.t <= 5).map((y) => y.owed), [y29, y30, y31], 'owed')
  })

  it('a home sale that was to pay it is dropped once the money is out, and the loan’s own payments go on', () => {
    const years = laterYears(withPayoffs(reconfirmed(selling(THIN))))
    expect(years.flatMap((y) => (y.missed !== undefined ? [y.t] : []))).toEqual([3])
    expectEach(years.filter((y) => y.t >= 3 && y.t <= 5).map((y) => y.owed), [y29, y30, y31], 'owed')
  })
})

describe('a home sale in 2029 that pays its loan, Alex gone before, that year or not at all', () => {
  const params = paramsAt(reconfirmed(selling({ ...COUPLE, loans: [LOAN] })), 6)
  const at = (deaths: readonly number[]) => {
    const rows = rowsOf(params, deaths)
    expect(rows.length, '[premise] the money lasts past 2031').toBeGreaterThan(6)
    return rows
  }

  it('the sale keeps the same dollars whoever is living, and the loan’s payments end with it', () => {
    // 450,000 − 283,843.68 ÷ 1.07405643 (= 264,272.57) = $185,727.43, after the year's own payments.
    for (const deaths of [[2, LATE], [3, LATE], [LATE, LATE]]) {
      const rows = at(deaths)
      expectEach(rows.slice(0, 6).map((r) => r.oneTimeIn ?? 0), [0, 0, 0, 185_727.43, 0, 0], 'the sale')
      expectEach(rows.slice(0, 6).map((r) => r.loanPayments ?? 0), [...PAYMENTS.slice(0, 4), 0, 0], 'the loan')
    }
  })

  it('the gain leaves out one person’s share from the second year after the death, and the couple’s until then', () => {
    // Paid and left out are both fixed dollars. One: 1,100,000 − (250,000 + 250,000) ÷ 1.07405643 = 634,475.11.
    // Both living, or Alex gone from 2029 itself: 1,100,000 − (250,000 + 500,000) ÷ 1.07405643 = 401,712.67.
    expect(at([2, LATE])[3]!.homeSaleTaxedGain).toBeCloseTo(634_475.11, 1)
    for (const deaths of [[3, LATE], [LATE, LATE]]) expect(at(deaths)[3]!.homeSaleTaxedGain).toBeCloseTo(401_712.67, 1)
  })

  it('Sam alone spends $63,000 and the loan’s payment whole', () => {
    expectEach(at([2, LATE]).slice(2, 5).map((r) => r.spending), [83_579.9, 83_095.59, 63_000], 'spending')
  })
})

describe('the housing costs typed on a sale, after an early death', () => {
  it('each home’s cost stays whole for the one left and in its own calendar years', () => {
    const params = paramsAt(reconfirmed(housed(selling(COUPLE))), 6)
    for (const deaths of [[2, LATE], [LATE, LATE]]) expect(rowsOf(params, deaths).slice(0, 6).map((r) => r.purchaseCost)).toEqual([24_000, 24_000, 24_000, 24_000, 14_000, 14_000])
    // 63,000 + 24,000, then + 14,000. At three quarters they would be 81,000 and 73,500.
    expectEach(rowsOf(params, [2, LATE]).slice(2, 5).map((r) => r.spending), [87_000, 87_000, 77_000], 'spending')
  })

  it('beside lines, the lines’ years count from the death and the homes’ from the calendar', () => {
    // One person's lines (`onePayCar`), from the death in 2028: Home 20,000 and three quarters of Living's 16,000, 32,000 a year; three
    // quarters of the first four years' 42,000 of travel, 31,500; and the car's 30,000 in the first year and the ninth.
    //   2028: 32,000 + 31,500 + 30,000 + 24,000 = 117,500.   2029: 63,500 + 24,000 = 87,500.   2030, 2031: 63,500 + 14,000 = 77,500.
    //   2032 to 2035: 32,000 + 14,000 = 46,000.   2036: 46,000 + 30,000 = 76,000.
    const rows = yearsOf(reconfirmed(housed(selling(onePayCar))), 8, [2, LATE])
    expectEach(rows.slice(2, 11).map((r) => r.spending), [117_500, 87_500, 77_500, 77_500, 46_000, 46_000, 46_000, 46_000, 76_000], 'spending')
  })
})

describe('one stock’s fall today, a spending style, and a death next year', () => {
  // `flatCouple`: 0% returns, $40,000 a year. Both have stopped, so the style starts today, on the savings before the fall.
  //   GUARDRAILS, 1,000,000 less 300,000. Year 0: 1,000,000 ÷ 700,000 = 1.43 > 1.2, a cut into year 1.
  //     Both living, year 1: 0.9 × 960,000 ÷ 660,000 = 1.31, a second cut. Year 2: 0.81 × 920,000 ÷ 624,000 = 1.19, none.
  //     Alex gone from year 1: it starts again on that year's 660,000 and keeps the cut. Year 2: 620,000 ÷ 624,000 = 0.99, none.
  //   FLOOR AND CEILING, 1,000,000 less 100,000: 860,000 ÷ 960,000 = 0.895833 from year 1, and it never starts again.
  const fell = (lost: number, alexStops = 55): readonly [SimulationParams, SimulationParams] => {
    const of = (rule: typeof GUARDRAILS) => flatCouple({ ...rule, lostTodayReal: lost }, 1_000_000 - lost, alexStops)
    return [of(GUARDRAILS), of(FLOOR_AND_CEILING)]
  }
  it('Guardrails cuts twice for two, and once where Alex is gone from year 1: it starts again there and keeps the cut', () => {
    const [guard] = fell(300_000)
    expect(sharesOf(guard, [30, 30]).slice(0, 4)).toEqual([1, 0.9, 0.81, 0.81])
    expect(sharesOf(guard, [1, 30]).slice(0, 4)).toEqual([1, 0.9, 0.9, 0.9])
  })

  it('Floor and Ceiling spends the same share with the death or without it', () => {
    const [, floor] = fell(100_000)
    for (const deaths of [[30, 30], [1, 30]]) expect(sharesOf(floor, deaths).slice(0, 4)).toEqual([1, 0.895833, 0.895833, 0.895833])
  })

  it('Alex still at work and gone from year 1: the style starts there, on what the fall left, and never cuts for it', () => {
    for (const params of fell(300_000, 60)) expect(sharesOf(params, [1, 30]).slice(1, 5)).toEqual([1, 1, 1, 1])
  })

  it('through Stress Test’s own run: the plan keeps the dollars lost and each future’s own cover, and reads the same cuts', () => {
    // Alex 61 and Sam 59, stopped. Their $1,950,000, $120,000 of a fund and $900,000 of one stock: $2,970,000, and $2,070,000 once it falls.
    //   Year 0: 2,970,000 ÷ 2,070,000 = 1.43, a cut, and the year lost money, so the raise for inflation is skipped too:
    //   0.9 ÷ 1.0241 = 0.878820 in year 1. Two living, year 1: both sides lose about $100,000 of bills and grow alike, so about
    //   0.88 × 2,870 ÷ 1,970 = 1.28, a second cut: 0.790938. Alex gone from year 1: it starts again there and keeps 0.878820.
    const base = DEV_SEEDS.health as ScenarioDraft
    const d: ScenarioDraft = {
      ...base,
      holdFigureReal: 30_000,
      spendingStyle: guardrailsAtDefaults(),
      enteredAccounts: [...base.enteredAccounts, { id: 'acct-z', ownerIndex: 0, kind: 'brokerage', valueToday: 1_020_000, basis: 510_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 120_000, basis: 60_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 900_000, basis: 450_000 }] }],
      tickerClassifications: { ...base.tickerClassifications, ZZZQX: { kind: 'simple', choice: 'stocks' } },
    }
    const run = stressRunFor(headlineAnswer(d), 1, { kind: 'unstressed', on: { bundle: [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' }], balancesYear: d.startCalendarYear } })
    if (run.kind !== 'run') throw new Error(`[test] ${run.kind}`)
    const { params } = run.many
    expect([params.initialPortfolio, params.spendingRule?.lostTodayReal]).toEqual([2_070_000, 900_000])
    expect(params.overlay!.coverByFuture, 'a death before 65 has cover lists of its own').toBeDefined()
    const one = { ...params, paths: 1 }
    expect(sharesOf(one, [LATE, LATE]).slice(0, 3)).toEqual([1, 0.87882, 0.790938])
    expect(sharesOf(one, [1, LATE]).slice(0, 3)).toEqual([1, 0.87882, 0.87882])
  })
})

describe('Social Security’s Summary and the Winner card, with a style and both under 65', () => {
  const draft: ScenarioDraft = { ...(DEV_SEEDS.health as ScenarioDraft), holdFigureReal: 40_000, spendingStyle: guardrailsAtDefaults() }
  const choices = claimStrategies(draft)
  if (choices.kind !== 'choices') throw new Error('[test] both can still choose')
  const YEAR = draft.startCalendarYear
  const runFor = (answer: ModelAnswer, bundle: readonly WhatIfLeverV6[]) => {
    const run = whatIfRunFor(answer, 1, bundle, YEAR, true)
    if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error(`[test] ${run.kind}`)
    return { ...run, steady: run.views.steady.request }
  }

  it('Alex dies at 63: Sam’s survivor benefit is the same in all three choices, and Sam’s own takes over at the age each names', () => {
    // Alex, 28,000 at 67; Sam, two years younger, 22,000 at 67. Every monthly amount is rounded down to the dime.
    //   ALEX AT 62 (the earliest choice): 30% less, 28,000 ÷ 12 × 0.7 = 1,633.33, so 1,633.30 a month, 19,599.60 for 2027 alone.
    //   SAM'S SURVIVOR BENEFIT starts at 61, 72 of the 84 months before 67: 28.5% × 72 ÷ 84 = 24.43% less than 2,333.30, so 1,763.30 a
    //   month, 21,159.60. Alex dies before 67, so a start planned for 67 or 70 earns nothing more. A start at 62 caps it at
    //   82.5% of 28,000, 23,100, which it is under.
    //   SAM'S OWN: 22,000 at 67 is 1,833.30 a month, 21,999.60; 24% more at 70 is 2,273.30, 27,279.60. At 62 it is 15,400, always less.
    const [none, own62, widow, own67, own70] = [0, 19_599.6, 21_159.6, 21_999.6, 27_279.6]
    const years = (n: number, x: number) => new Array<number>(n).fill(x)
    const want: Partial<Record<StrategyId, readonly number[]>> = {
      plan: [none, none, ...years(6, widow), ...years(5, own67)],
      earliest: [none, own62, ...years(11, widow)],
      seventy: [none, none, ...years(9, widow), ...years(2, own70)],
    }
    expect(choices.strategies.map((s) => [s.id, s.ages])).toEqual([['plan', [67, 67]], ['earliest', [62, 62]], ['seventy', [70, 70]]])
    for (const s of choices.strategies) {
      const rows = rowsOf(runFor(headlineAnswer(draft), s.bundle).steady.params, [2, LATE])
      expectEach(rows.slice(0, 13).map((r) => r.socialSecurity), want[s.id]!, s.id)
    }
  })

  it('2,000 futures, some with a death before 65: every choice’s count is read with the style, and so is the Winner card’s', { timeout: 120_000 }, async () => {
    const run = (req: EngineRunRequest) => {
      const out = fromWire(runEngine(req.params, req.seed, req.options))
      if (!out.ok) throw new Error(`[test] ${out.reason}`)
      return out.result
    }
    const lane = { request: async (req: EngineRunRequest) => ({ kind: 'ok' as const, value: run(req) }) }
    const own = runFor(headlineAnswer(draft), []).many
    expect(own.params.paths).toBe(2_000)
    // The futures the runs share: how many have one of the two gone before 65, by the life table.
    const [alex, sam] = own.params.people
    const early = buildDraws(own.seed, own.params.paths, own.params.maxHorizonYears, 2).longevityU.filter(([a, b]) => a! >= survivalToYear(alex!, 3) || b! >= survivalToYear(sam!, 5)).length
    expect(early, '[premise] futures with a death before 65').toBeGreaterThan(50)

    const answer = { ...headlineAnswer(draft), result: run(own) } as ModelAnswer
    const reading = hostReadingFor(answer)
    if (reading.kind !== 'retired' || answer.kind !== 'headline') throw new Error(`[test] the plan's own count reads its style: ${reading.kind}`)
    const viewOf = async (bundle: readonly WhatIfLeverV6[]) => {
      const slot = createCopySlot({ many: lane }, (a: ModelAnswer, seed, b: readonly WhatIfLeverV6[]) => whatIfRunFor(a, seed, b, YEAR, true))
      const landed = new Promise<void>((resolve) => slot.subscribe(() => slot.getSnapshot().many !== undefined && resolve()))
      slot.ask(answer, own.seed, bundle)
      await landed
      return whatIfSlotView(slot.getSnapshot())
    }
    const words = { refused: () => 'REFUSED', withheld: () => 'WITHHELD' }
    const readings: Partial<Record<StrategyId, ReadingState>> = {}
    const rows: Partial<Record<StrategyId, RunRows>> = {}
    for (const s of choices.strategies) {
      readings[s.id] = claimReading(await viewOf(s.bundle), { styled: true, aKey: answerKey(answer), refiguring: false }, words)
      expect(readings[s.id], s.id).toMatchObject({ kind: 'ready', styled: { kind: 'read' } })
      const { steady, meta } = runFor(answer, s.bundle)
      rows[s.id] = { kind: 'ready', rows: run(steady).distribution.ledgerRows!, after: null, meta, updating: false, answerKey: 'k1' }
    }
    const summary = claimsSummaryView({ notes: { choices, stateClause: null, planClockYears: 0, rule: 'Guardrails', styled: reading, ruleClause: null }, rows, readings })
    if (summary.kind !== 'bars') throw new Error(`[test] ${summary.kind}`)
    const winner = styledCounts(answer, reading, await viewOf([{ kind: 'withdrawal-order', policy: 'taxable-first' }])).table
    expect(winner.notes.join(' ')).not.toMatch(/couldn’t work out/)
    for (const r of [...summary.table!.rows, ...winner.rows]) {
      expect(r.with, r.id).toMatch(/\d of 10$/)
      expect(r.without, r.id).toMatch(/\d of 10$/)
      expect(r.cost, r.id).toMatch(/futures have a year below your plan/)
    }
    // Your plan's count without the style is the share of its futures the money lasts in, within the tenth the page prints.
    const lasts = answer.result.distribution.depletionYears.filter((y) => y === NEVER_DEPLETED).length / 2_000
    const printed = Number(/(\d) of 10$/.exec(summary.table!.rows[0]!.without)![1]) / 10
    expect(Math.abs(lasts - printed)).toBeLessThanOrEqual(0.1)
  })
})

describe('the sale, its loan and its housing costs in the plan moved to 2027', () => {
  // The same futures by the calendar: Alex gone from 2028, work planned to end in 2032. The moved plan's dollars are 2027's, so 2029 is two
  // years of prices away: ÷ 1.04878081.
  const d = reconfirmed(housed(selling({ ...COUPLE, loans: [LOAN] })))
  const moved = movedToYear(d, 2027, 'pick-up')
  const bothRuns = () => ({ own: yearsOf(d, 6, [2, LATE]), after: yearsOf(moved, 5, [1, LATE]) })

  it('every cost stands in the calendar year it had', () => {
    const { own, after } = bothRuns()
    expect([moved.startCalendarYear, ...moved.people.map((p) => p.currentAge)]).toEqual([2027, 59, 61])
    expect(own.slice(1, 6).map((r) => r.purchaseCost)).toEqual([24_000, 24_000, 24_000, 14_000, 14_000])
    expect(after.slice(0, 5).map((r) => r.purchaseCost)).toEqual([24_000, 24_000, 24_000, 14_000, 14_000])
    // 21,583.80 in 2027's own dollars, then a year and two years of prices.
    expectEach(after.slice(0, 5).map((r) => r.loanPayments ?? 0), [PAYMENTS[0]!, PAYMENTS[1]!, PAYMENTS[2]!, 0, 0], 'the loan')
  })

  it('2029: what the sale keeps, its gain and Sam’s spending, each in the dollars of the plan’s first year', () => {
    const { own, after } = bothRuns()
    // The sale: 450,000 − 283,843.68 ÷ 1.04878081 (= 270,641.54) = 179,358.46. The gain: 1,100,000 − 500,000 ÷ 1.04878081 = 623,255.96.
    // Sam: 63,000 + 20,579.90 + 24,000 = 107,579.90; unmoved, 63,000 + 20,095.59 + 24,000 = 107,095.59.
    expectEach([after[2]!.oneTimeIn, after[2]!.homeSaleTaxedGain, after[2]!.spending], [179_358.46, 623_255.96, 107_579.9], 'moved')
    expectEach([own[3]!.oneTimeIn, own[3]!.homeSaleTaxedGain, own[3]!.spending], [185_727.43, 634_475.11, 107_095.59], 'unmoved')
  })
})
