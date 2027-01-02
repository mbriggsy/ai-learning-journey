/**
 * Life insurance paid at the first death (`SimulationParams.lifeInsurance`). Every expected figure is worked by hand in its
 * comment (DND 012); one test holds a whole run to the gift the year loop already prices.
 */
import { describe, it, expect } from 'vitest'
import { simulate, validateParams, type SimOutput } from '@engine/simulate'
import { lifePayoutItem } from '@engine/lifeInsurance'
import { RULE_EVENT } from '@engine/spendingRule'
import { sampleDeathYearOffset, survivalToYear } from '@engine/longevity'
import type { LifePolicyParams, OneTimeInflowParams, OverlayParams, PersonInputs, SimulationParams, SpendingRule } from '@shared/model'

const H = 40
const START = 2026
const person = (over: Partial<PersonInputs> = {}): PersonInputs => ({
  sex: 'male',
  currentAge: 70,
  birthYear: 1956,
  retirementAge: 65,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 65,
  ...over,
})
const PEOPLE = [person(), person({ sex: 'female', currentAge: 68, birthYear: 1958 })]
/** Prices up one hundredth of today's level each year, so the divisor in year t is 1 + t/100. */
const PRICES: readonly number[] = Array.from({ length: H }, (_, t) => 1 + t / 100)
const policy = (over: Partial<LifePolicyParams> = {}): LifePolicyParams => ({ amountDollars: 500_000, ends: 'never', ...over })

describe('the payout one future gets', () => {
  const pays = (a: LifePolicyParams | null, b: LifePolicyParams | null, deaths: readonly number[], people = PEOPLE) => lifePayoutItem({ policies: [a, b], deflatorByYear: PRICES }, people, deaths, START)

  it('comes in the first year the other one is on their own, worth that year’s prices', () => {
    // Person 0 gone from year 25, 2051: $500,000 ÷ 1.25.
    expect(pays(policy(), null, [25, 30])).toEqual({ year: 2051, cashReal: 400_000 })
    expect(pays(null, policy({ amountDollars: 150_000 }), [30, 25])).toEqual({ year: 2051, cashReal: 120_000 })
  })

  it('never comes where the insured one is second to die, where both die in one year, or past the run', () => {
    expect(pays(policy(), null, [30, 25])).toBeUndefined()
    expect(pays(policy(), policy(), [25, 25])).toBeUndefined()
    expect(pays(policy(), null, [40, 45])).toBeUndefined()
  })

  it('with a policy on each, only the first death pays', () => {
    expect(pays(policy(), policy({ amountDollars: 150_000 }), [30, 25])).toEqual({ year: 2051, cashReal: 120_000 })
  })

  it('a policy that ends at 80 pays a man of 70 who lived his last year at 79, and not one who reached 80', () => {
    // 70 today, so he is 79 in year 9 and 80 in year 10. Gone from year 10: his last year was the policy's last.
    expect(pays(policy({ ends: { age: 80 } }), null, [10, 30])?.year).toBe(2036)
    expect(pays(policy({ ends: { age: 80 } }), null, [11, 30])).toBeUndefined()
  })

  it('cover from a job ends with their own stop in this run, or with the main job where a smaller one follows', () => {
    const stopsAt = (retirementAge: number, over: Partial<PersonInputs> = {}) => [person({ currentAge: 64, birthYear: 1962, earnedIncomeReal: 90_000, retirementAge, ...over }), PEOPLE[1]!]
    // 64 today and stopping at 67: at work in years 0, 1 and 2, so gone from year 3 still pays, and from year 4 does not.
    const job = policy({ ends: 'work' })
    expect([2, 3, 4].map((d) => pays(job, null, [d, 30], stopsAt(67)) !== undefined)).toEqual([true, true, false])
    // 5 months of work in the year they stop add nothing: a death in that year pays none, the careful side.
    expect([2, 3, 4].map((d) => pays(job, null, [d, 30], stopsAt(67, { stopYearMonths: 5 })) !== undefined)).toEqual([true, true, false])
    expect([2, 3, 4].map((d) => pays(job, null, [d, 30], stopsAt(68)) !== undefined)).toEqual([true, true, true])
    expect([2, 3].map((d) => pays(job, null, [d, 30], stopsAt(68, { laterPay: { fromAge: 66, payReal: 20_000 } })) !== undefined)).toEqual([true, false])
  })

  it('a policy that ends at 65 pays where its owner dies before then: from 50, next year at the earliest', () => {
    const young = [person({ currentAge: 50, birthYear: 1976 }), PEOPLE[1]!]
    const earliest = sampleDeathYearOffset({ sex: 'male', currentAge: 50 }, 0.999999999)
    expect(50 + earliest).toBe(51)
    expect(pays(policy({ ends: { age: 65 } }), null, [earliest, 60], young)?.year).toBe(START + 1)
    expect(pays(policy({ ends: { age: 65 } }), null, [16, 60], young), 'they pass at 66').toBeUndefined()
  })
})

const overlayWith = (taxable: number, over: Partial<OverlayParams> = {}): OverlayParams => ({
  taxEnabled: true,
  rmdEnabled: false,
  startCalendarYear: START,
  buckets: { taxable, pretax: 0, roth: 0 },
  initialTaxableBasis: taxable,
  filing: 'mfj',
  ...over,
})
/** No growth and no income, so a balance adds up by hand; lifespans are sampled, or set by {@link livesOf}. */
const paramsWith = (over: Partial<SimulationParams> = {}, savings = 1_000_000): SimulationParams => ({
  initialPortfolio: savings,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: PEOPLE,
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
  paths: 1,
  maxHorizonYears: H,
  longevityMode: 'sampled',
  lifeInsurance: { policies: [policy(), null], deflatorByYear: PRICES },
  overlay: overlayWith(savings),
  ...over,
})
const GUARDRAILS: SpendingRule = { style: 'guardrails', cutBeforeAge: 95, raiseBeforeAge: 95, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: false, startingRate: 'calculated', holdFigureReal: 20_000 }
/** One future with these two first years gone: each score is that year's own survival, which the sampler reads back. */
const livesOf = (people: readonly PersonInputs[], deaths: readonly [number, number]) => {
  const longevityU = people.map((p, i) => survivalToYear(p, deaths[i]!))
  people.forEach((p, i) => expect(sampleDeathYearOffset(p, longevityU[i]!)).toBe(deaths[i]))
  return { stockZ: new Array<number>(H).fill(0), bondZ: new Array<number>(H).fill(0), longevityU }
}
const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] expected a resolved run: ${o.reason}`)
  return o.distribution
}
const run = (p: SimulationParams, deaths: readonly [number, number]) => dist(simulate(p, 7, { namedFuture: livesOf(p.people, deaths), ledgerRows: true }))
const without = ({ lifeInsurance: _gone, ...rest }: SimulationParams): SimulationParams => rest

describe('the whole run (balances added up outside the engine)', () => {
  it('the money joins savings at the end of the first year alone', () => {
    // Ten years at $40,000 and ten at 75% of it: $1,000,000 − $400,000 − $300,000 = $300,000. Plus $500,000 ÷ 1.10.
    const plan = paramsWith()
    expect(run(without(plan), [10, 20]).terminalValuesReal[0]).toBeCloseTo(300_000, 4)
    const paid = run(plan, [10, 20])
    expect(paid.terminalValuesReal[0]).toBeCloseTo(300_000 + 500_000 / 1.1, 4)
    expect(paid.ledgerRows!.map((r) => r.oneTimeIn ?? 0).map((v, t) => (v > 0 ? t : -1)).filter((t) => t >= 0)).toEqual([10])
    // The insured one second to die: the run without a policy, to the last bit.
    expect(run(plan, [20, 10]).terminalValuesReal).toEqual(run(without(plan), [20, 10]).terminalValuesReal)
  })

  it('a future whose money runs out in that year never gets it, and one a year longer does', () => {
    // $420,000 pays ten years and leaves $20,000 for a first year alone that costs $30,000. $430,000 pays that year exactly.
    expect(run(paramsWith({}, 420_000), [10, 20]).depletionYears[0]).toBe(10)
    expect(run(paramsWith({}, 431_000), [10, 20]).survivalFraction).toBe(1)
  })

  it('is the gift typed for that year, field for field, rows included', () => {
    // A real household: growth, a pre-tax account, required withdrawals, Social Security, and money that earns once it lands.
    const market: SimulationParams['market'] = { stock: { mean: 0.06, stdDev: 0.17 }, bond: { mean: 0.02, stdDev: 0.06 }, inflation: { mean: 0.025, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true }
    const people = PEOPLE.map((p) => ({ ...p, pia: 24_000 }))
    const overlay = overlayWith(300_000, { rmdEnabled: true, buckets: { taxable: 300_000, pretax: 700_000, roth: 0 }, initialTaxableBasis: 200_000, oneTimeInflows: [{ year: 2030, cashReal: 25_000 }] })
    const plan = paramsWith({ market, people, overlay })
    const typed = (item: OneTimeInflowParams): SimulationParams => without({ ...plan, overlay: { ...overlay, oneTimeInflows: [...overlay.oneTimeInflows!, item] } })
    expect(run(plan, [12, 24])).toEqual(run(typed({ year: 2038, cashReal: 500_000 / 1.12 }), [12, 24]))
    expect(run(plan, [12, 24]).terminalValuesReal[0]!, '[non-vacuity] the money came').toBeGreaterThan(run(without(plan), [12, 24]).terminalValuesReal[0]! + 100_000)
    // Not income: in its own year every tax figure is the run without it.
    const at = (p: SimulationParams) => run(p, [12, 24]).ledgerRows![12]!
    const { oneTimeIn: _a, oneTimeInByItem: _b, ...rowWith } = at(plan) as unknown as Record<string, unknown>
    const { oneTimeIn: _c, oneTimeInByItem: _d, ...rowWithout } = at(without(plan)) as unknown as Record<string, unknown>
    const moved = Object.keys(rowWith).filter((k) => JSON.stringify(rowWith[k]) !== JSON.stringify(rowWithout[k]))
    expect(moved.filter((k) => /tax|magi|premium|social|income/i.test(k)), moved.join(', ')).toEqual([])
  })

  it('keeps its place beside a care sale: each names its own money in a future with both, with one, and with neither', () => {
    const care = { years: 2, costByYearReal: new Array<number>(H).fill(0) }
    const both = paramsWith({
      longTermCare: [null, care],
      careHome: { inCareHome: [false, true], homeSale: { soldForReal: 200_000, cashReal: 150_000, paidDollars: 200_000, excludable: true, deflatorByYear: PRICES } },
      overlay: overlayWith(1_000_000, { oneTimeInflows: [{ year: 2028, cashReal: 7_000 }] }),
    })
    const items = (deaths: readonly [number, number], t: number) => run(both, deaths).ledgerRows![t]!.oneTimeInByItem
    // Person 0 gone from year 10, person 1 from 20 and in care from 18: gift, payout, sale.
    expect(items([10, 20], 2)).toEqual([7_000, 0, 0])
    expect(items([10, 20], 10)).toEqual([0, 500_000 / 1.1, 0])
    expect(items([10, 20], 18)).toEqual([0, 0, 150_000])
    // Person 1 first: no payout, and the last to die is at home, so no sale. The payout's place stays, at $0.
    expect(items([20, 10], 2)).toEqual([7_000, 0])
    // Person 0 first, in the year the sale also falls.
    expect(items([18, 20], 18)).toEqual([0, 500_000 / 1.18, 150_000])
  })

  it('beside a home sale in the first year alone, with Guardrails starting over there: the share counts neither one', () => {
    // Two years at $40,000 leave $920,000. That year alone costs 75% of $40,000, so $30,000, and nothing in it is taxed but the sale:
    // the share Guardrails starts over from is 30,000 ÷ 920,000. Sold for $1,000,000, bought for $200,000 and $500,000 left out of tax:
    // $300,000 is taxed, so the year itself draws more. The $500,000 policy pays 500,000 ÷ 1.02 at the year's end.
    const sale: OneTimeInflowParams = { year: 2028, cashReal: 250_000, homeSale: { soldForReal: 1_000_000, paidDollars: 200_000, excludable: true, deflator: 1 } }
    const plan = paramsWith({ spendingRule: GUARDRAILS, overlay: overlayWith(1_000_000, { oneTimeInflows: [sale] }) })
    const rows = (p: SimulationParams) => dist(simulate(p, 7, { namedFuture: livesOf(p.people, [2, 20]), ledgerRows: true, ledgerTrack: 'rule' })).ledgerRows!
    const [paid, unpaid] = [rows(plan), rows(without(plan))]
    const year = paid[2]!
    expect(year.oneTimeInByItem).toEqual([250_000, 500_000 / 1.02])
    expect(year.homeSaleTaxedGain).toBeCloseTo(300_000, 4)
    expect(year.ruleYear!.events & RULE_EVENT.reset, '[non-vacuity] Guardrails starts over in this year').not.toBe(0)
    expect(year.ruleYear!.startingShare).toBeCloseTo(30_000 / 920_000, 9)
    expect(year.ruleYear!.startingShareWithout).toEqual(['homeSale'])
    expect(year.ruleYear!.watchedRate, '[non-vacuity] the sale’s tax is in the year’s own draw').toBeGreaterThan(30_000 / 920_000 + 0.01)
    // Without the policy the year reads the same share, and the next one opens with that much less.
    expect(unpaid[2]!.ruleYear!.startingShare).toBe(year.ruleYear!.startingShare)
    expect(paid[3]!.start.taxable - unpaid[3]!.start.taxable).toBeCloseTo(500_000 / 1.02, 4)
  })

  it('draws nothing: over many sampled futures only the ones where the insured one goes first move', () => {
    const plan = paramsWith({ paths: 400 }, 700_000)
    const off = dist(simulate(without(plan), 7))
    const on = dist(simulate(plan, 7))
    const moved = [...on.terminalValuesReal].filter((v, p) => v !== off.terminalValuesReal[p]).length
    expect(moved).toBeGreaterThan(100)
    expect(moved).toBeLessThan(400)
    ;[...on.terminalValuesReal].forEach((v, p) => expect(v).toBeGreaterThanOrEqual(off.terminalValuesReal[p]!))
    expect(on.survivalFraction).toBeGreaterThan(off.survivalFraction)
  })
})

it('validateParams passes a whole policy and names a malformed one', () => {
  expect(validateParams(paramsWith())).toBeNull()
  const life = (over: Partial<LifePolicyParams>): Partial<SimulationParams> => ({ lifeInsurance: { policies: [policy(over), null], deflatorByYear: PRICES } })
  const refused: readonly [string, Partial<SimulationParams>, RegExp][] = [
    ['tax off', { overlay: { ...overlayWith(1_000_000), taxEnabled: false } }, /needs taxEnabled/],
    ['one person', { people: [PEOPLE[0]!], overlay: overlayWith(1_000_000, { filing: 'single' }) }, /couple only/],
    ['no policy', { lifeInsurance: { policies: [null, null], deflatorByYear: PRICES } }, /must be absent/],
    ['a $0 policy', life({ amountDollars: 0 }), /amountDollars invalid/],
    ['no figure', life({ amountDollars: Number.NaN }), /amountDollars invalid/],
    ['a calendar year for an age', life({ ends: { age: 2045 } }), /ends invalid/],
    ['a short deflator list', { lifeInsurance: { policies: [policy(), null], deflatorByYear: [1] } }, /deflatorByYear invalid/],
  ]
  for (const [name, over, reason] of refused) expect(validateParams(paramsWith(over)), name).toMatch(reason)
})
