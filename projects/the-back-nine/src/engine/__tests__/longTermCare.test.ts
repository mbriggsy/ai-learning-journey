/**
 * Long-term care (the build menu's Build 1, 2026-12-23): a person's care cost is charged in the last years of that
 * person's life, on each timeline's own death years.
 *
 * The engine is handed one entry per person, `longTermCare` (intake builds each cost series, `careCostSeries`). A year
 * the run draws for adds the cost to the full spend and the essentials alike, outside the survivor share. A working
 * year with W carries it as its own pay-check line; one with no W charges none of it (the loans' rule). Absent, nothing
 * moves. Every expected figure here is worked by hand in its comment (DND 012), never read back from the engine.
 */
import { describe, it, expect } from 'vitest'
import { cashTermsForYear, personOffsetsFor, simulate, survivorSpendingBasis, validateParams } from '@engine/simulate'
import { careCostForYear, careCostSeries } from '@engine/longTermCare'
import { earningsTestSchedule } from '@engine/earningsTest'
import type { PersonOffsets } from '@engine/benefitYear'
import type { CareCostForPerson, MarketAssumptions, OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

const H = 30

const retiree = (over: Partial<PersonInputs> = {}): PersonInputs => ({
  sex: 'male',
  currentAge: 70,
  birthYear: 1956,
  retirementAge: 65,
  earnedIncomeReal: 0,
  pia: 0,
  socialSecurityClaimAge: 65,
  ...over,
})

/** No growth and no spread: every future is the same, so a balance can be added up by hand. */
const market: MarketAssumptions = {
  stock: { mean: 0, stdDev: 0 },
  bond: { mean: 0, stdDev: 0 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0,
  space: 'simple',
  returnsAreReal: true,
}

const flat = (v: number): number[] => new Array<number>(H).fill(v)
/** A hand-typed cost that names its own year: $50,000 plus $100 for each sim year, so a wrong year reads wrong. */
const BY_YEAR: readonly number[] = Array.from({ length: H }, (_, t) => 50_000 + 100 * t)
const care = (years: number, costByYearReal: readonly number[] = BY_YEAR): CareCostForPerson => ({ years, costByYearReal })

const paramsWith = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 2_000_000,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: [retiree(), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market,
  paths: 10,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  longTermCare: [care(2), null],
  ...over,
})

const offsetsOf = (people: readonly PersonInputs[]): PersonOffsets[] =>
  people.map((p) => ({
    retire: p.retirementAge - p.currentAge,
    claim: p.socialSecurityClaimAge - p.currentAge,
    earnedIncomeReal: p.earnedIncomeReal,
    socialSecurityReal: 0,
    spousalExcessAnnual: 0,
  }))

/** A worker of 60 stopping at 64 (sim years 0 to 3 are working years) beside a retired spouse of 68. */
const WORKER = retiree({ currentAge: 60, birthYear: 1966, retirementAge: 64, earnedIncomeReal: 90_000, socialSecurityClaimAge: 67 })
const SPOUSE = retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })
const workingOverlay = (W?: number): OverlayParams =>
  ({
    taxEnabled: false,
    rmdEnabled: false,
    startCalendarYear: 2026,
    buckets: { taxable: 1_000_000, pretax: 0, roth: 0 },
    filing: 'mfj',
    accumulation: { contributionsByPerson: [{}, {}], ...(W !== undefined ? { workingYearCostReal: W } : {}) },
  }) as unknown as OverlayParams
const wTermsAt = (t: number, params: SimulationParams, deaths: readonly number[]) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  const schedule = earningsTestSchedule({ people: params.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H, priceShift: 0, startCalendarYear: 2026, pretaxPremium: undefined })
  return cashTermsForYear(t, params, offsets, deaths, higherClaimOffset, schedule)
}

describe('the cost series grows above prices at the one sourced rate', () => {
  it('$80,080 today is $80,992.91 a year later and $112,515.55 after 30 years (1.14% a year; hand arithmetic)', () => {
    // 80,080 × 1.0114 = 80,992.912. 1.0114^30 = 1.405039, and 80,080 × 1.405039 = 112,515.5.
    const series = careCostSeries(80_080, 31)
    expect(series).toHaveLength(31)
    expect(series[0]).toBe(80_080)
    expect(series[1]!).toBeCloseTo(80_992.912, 6)
    expect(series[30]!).toBeCloseTo(112_515.55, 1)
  })
})

describe('which years are care years, on one timeline', () => {
  it('two years of care before a death in year 10 are years 8 and 9, each at its own figure', () => {
    const list = [care(2)]
    expect([7, 8, 9, 10].map((t) => careCostForYear(list, t, [10]))).toEqual([0, 50_800, 50_900, 0])
  })

  it('a life shorter than the care starts it today: death in year 1 with three years of care charges year 0 only', () => {
    const list = [care(3)]
    expect([0, 1, 2].map((t) => careCostForYear(list, t, [1]))).toEqual([50_000, 0, 0])
  })

  it('two people in care in one year are both charged', () => {
    // Deaths in years 10 and 11, two years each: person 0 in years 8 and 9, person 1 in years 9 and 10.
    const list = [care(2), care(2, flat(30_000))]
    expect([8, 9, 10, 11].map((t) => careCostForYear(list, t, [10, 11]))).toEqual([50_800, 50_900 + 30_000, 30_000, 0])
  })

  it('care comes after the first death too, and a person with none is skipped', () => {
    // Person 0 has no care cost and is gone from year 3. Person 1 has two years before a death in year 20.
    const list = [null, care(2)]
    expect([2, 3, 17, 18, 19, 20].map((t) => careCostForYear(list, t, [3, 20]))).toEqual([0, 0, 0, 51_800, 51_900, 0])
  })
})

describe('a retired year charges it on both tracks, outside the survivor share', () => {
  it('a care year adds the cost to the full spend and the essentials alike, and the portfolio funds it', () => {
    const params = paramsWith()
    // Person 0 dies in year 10: years 8 and 9 are care years. $40,000 of spending + $50,800 = $90,800 in year 8.
    const cash = cashTermsForYear(8, params, offsetsOf(params.people), [10, 50], 0)
    expect([cash.spendingReal, cash.essentialsSpendingReal, cash.careReal, cash.net, cash.netFloor]).toEqual([90_800, 90_800, 50_800, 90_800, 90_800])
  })

  it('a year before the care years is the plan with no care cost, field for field', () => {
    const params = paramsWith()
    const { longTermCare: _drop, ...without } = params
    const o = offsetsOf(params.people)
    expect(cashTermsForYear(7, params, o, [10, 50], 0)).toEqual(cashTermsForYear(7, without, o, [10, 50], 0))
  })

  it('a survivor in care pays the cost whole: 0.75 × $40,000 + $51,900 = $81,900, never 0.75 of the sum', () => {
    // Person 0 is gone from year 3. Person 1 dies in year 20 with two years of care: year 19 costs $51,900.
    const params = paramsWith({ longTermCare: [null, care(2)] })
    const cash = cashTermsForYear(19, params, offsetsOf(params.people), [3, 20], 0)
    expect([cash.spendingReal, cash.careReal]).toEqual([81_900, 51_900])
  })

  it('absent, the cash terms are the earlier ones exactly', () => {
    const { longTermCare: _drop, ...without } = paramsWith()
    expect('longTermCare' in without).toBe(false)
    const cash = cashTermsForYear(8, without, offsetsOf(without.people), [10, 50], 0)
    expect([cash.spendingReal, cash.essentialsSpendingReal, cash.careReal]).toEqual([40_000, 40_000, 0])
  })
})

describe('a working year charges it as its own pay-check line', () => {
  // The spouse (member 1) dies in year 3 with two years of care: sim years 1 and 2, while the worker still works.
  const DEATHS = [50, 3]
  const working = (W?: number): SimulationParams => paramsWith({ people: [WORKER, SPOUSE], overlay: workingOverlay(W), longTermCare: [null, care(2)] })

  it('with W, the year’s $50,200 rides the check beside W, outside both spends', () => {
    const terms = wTermsAt(2, working(30_000), DEATHS)
    expect([terms.workingYearCheck!.workingYearCost, terms.workingYearCheck!.careCost]).toEqual([30_000, 50_200])
    expect([terms.careReal, terms.spendingReal, terms.net, terms.netFloor]).toEqual([50_200, 40_000, 0, 0])
  })

  it('a working year that is not a care year carries no care key: one OFF shape', () => {
    const terms = wTermsAt(0, working(30_000), DEATHS)
    expect('careCost' in terms.workingYearCheck!).toBe(false)
    expect(terms.careReal).toBe(0)
  })

  it('with no W, a working year charges none of it (the loans’ rule), and the first retired care year draws for it', () => {
    const params = working()
    const o = offsetsOf(params.people)
    const clampedYear = cashTermsForYear(2, params, o, DEATHS, 0)
    expect(clampedYear.workingYearCheck, 'no W, no pay check to carry it').toBeUndefined()
    expect([clampedYear.careReal, clampedYear.net]).toEqual([0, 0])
    // The worker stops at sim year 4. A death in year 6 puts care in years 4 and 5: $40,000 + $50,400 in year 4.
    const retired = cashTermsForYear(4, params, o, [50, 6], 0)
    expect([retired.careReal, retired.spendingReal]).toEqual([50_400, 90_400])
  })
})

describe('the whole run pays for it (a balance added up outside the engine)', () => {
  it('two years of care at the end of a 30-year plan leave exactly the two years’ cost less', () => {
    // No growth, no income, one future. `fixed-horizon` ends both lives at year 30, so person 0's care years are 28
    // and 29. Spending: 30 × $40,000 = $1,200,000. Care: $52,800 + $52,900 = $105,700.
    // What is left: $2,000,000 − $1,200,000 − $105,700 = $694,300. With no care cost: $800,000.
    const withCare = simulate(paramsWith(), 7)
    const { longTermCare: _drop, ...without } = paramsWith()
    const plain = simulate(without, 7)
    if (withCare.indeterminate || withCare.infeasible || plain.indeterminate || plain.infeasible) throw new Error('a run was refused')
    for (const left of plain.distribution.terminalValuesReal) expect(left).toBeCloseTo(800_000, 6)
    for (const left of withCare.distribution.terminalValuesReal) expect(left).toBeCloseTo(694_300, 6)
  })

  it('a plan that cannot pay for the care runs out, where the same plan with no care cost lasts', () => {
    // $1,250,000 pays 28 years of $40,000 ($1,120,000) and leaves $130,000. Year 28 costs $40,000 + $80,000, and year
    // 29 the same: the money ends in year 29. With no care cost the plan ends with $50,000.
    const params = paramsWith({ initialPortfolio: 1_250_000, longTermCare: [care(2, flat(80_000)), null] })
    const { longTermCare: _drop, ...without } = params
    const short = simulate(params, 7)
    const plain = simulate(without, 7)
    if (short.indeterminate || short.infeasible || plain.indeterminate || plain.infeasible) throw new Error('a run was refused')
    expect(plain.distribution.survivalFraction).toBe(1)
    expect(short.distribution.survivalFraction).toBe(0)
  })
})

describe('the survivor card’s basis leaves it out', () => {
  it('its timelines end a life at year 0 or 1, and no care cost reaches the living figure', () => {
    const params = paramsWith({ longTermCare: [care(10), care(10)] })
    const { longTermCare: _drop, ...without } = params
    const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
    expect(survivorSpendingBasis(params, offsets, higherClaimOffset, H)).toEqual(survivorSpendingBasis(without, offsets, higherClaimOffset, H))
  })
})

describe('validateParams refuses a malformed care cost', () => {
  it('a well-formed one passes, for one person or both', () => {
    expect(validateParams(paramsWith())).toBeNull()
    expect(validateParams(paramsWith({ longTermCare: [care(1), care(10, flat(0))] }))).toBeNull()
  })

  it('names what is wrong', () => {
    const holed = [...BY_YEAR]
    delete holed[7]
    const cases: readonly [string, unknown, RegExp][] = [
      ['not a list', { years: 2 }, /one entry per person/],
      ['one entry for two people', [care(2)], /one entry per person/],
      ['all null (a second OFF shape)', [null, null], /must be absent/],
      ['zero years', [care(0), null], /longTermCare\[0\]\.years/],
      ['eleven years', [null, care(11)], /longTermCare\[1\]\.years/],
      ['half a year', [care(1.5), null], /longTermCare\[0\]\.years/],
      ['a short series', [care(2, BY_YEAR.slice(0, H - 1)), null], /costByYearReal\[29\]/],
      ['a hole', [care(2, holed), null], /costByYearReal\[7\]/],
      ['NaN', [care(2, BY_YEAR.map((x, t) => (t === 3 ? Number.NaN : x))), null], /costByYearReal\[3\]/],
      ['a negative', [care(2, BY_YEAR.map((x, t) => (t === 5 ? -1 : x))), null], /costByYearReal\[5\]/],
    ]
    for (const [name, value, reason] of cases) expect(validateParams(paramsWith({ longTermCare: value as never })), name).toMatch(reason)
  })
})
