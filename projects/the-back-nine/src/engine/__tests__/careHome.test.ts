/**
 * Long-term care's box "Stop your retirement expenses" (`SimulationParams.careHome`): from the first
 * year in which everyone still living is in a care home, the living spending stops and the entered medical goes on.
 *
 * Every expected figure is added up by hand in its comment (DND 012), never read back from the engine. The made-up
 * couple spends $40,000 a year, $5,000 of it medical they pay themselves. A year of care costs $50,000 plus $100 for
 * each sim year, so a wrong year reads wrong.
 */
import { describe, it, expect } from 'vitest'
import { cashTermsForYear, personOffsetsFor, simulate, survivorSpendingBasis, validateParams, type SimOutput } from '@engine/simulate'
import { careHomeStart } from '@engine/longTermCare'
import { earningsTestSchedule } from '@engine/earningsTest'
import { RULE_EVENT, newRuleState, openRuleYear, reduceRuleFacts, settleRuleYear } from '@engine/spendingRule'
import {
  RULE_NO_VALUE,
  type CareCostForPerson,
  type CareHomeParams,
  type MarketAssumptions,
  type OverlayParams,
  type PersonInputs,
  type SimulationParams,
  type SpendingRule,
  type SpendingRuleYearTerms,
} from '@shared/model'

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
const FLAT: MarketAssumptions = {
  stock: { mean: 0, stdDev: 0 },
  bond: { mean: 0, stdDev: 0 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0,
  space: 'simple',
  returnsAreReal: true,
}
const BY_YEAR: readonly number[] = Array.from({ length: H }, (_, t) => 50_000 + 100 * t)
const flat = (v: number, n = H): number[] => new Array<number>(n).fill(v)
const care = (years: number): CareCostForPerson => ({ years, costByYearReal: BY_YEAR })
const box = (inCareHome: readonly boolean[]): CareHomeParams => ({ inCareHome, stopLiving: { heldMedicalReal: 5_000 } })

const paramsWith = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 2_000_000,
  annualSpendingReal: 40_000,
  survivorOopMedicalReal: 5_000,
  stockWeight: 0.5,
  people: [retiree(), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: FLAT,
  paths: 10,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  longTermCare: [care(2), care(3)],
  careHome: box([true, true]),
  ...over,
})
const termsAt = (t: number, params: SimulationParams, deaths: readonly number[]) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  const W = params.overlay?.accumulation?.workingYearCostReal !== undefined
  const schedule = W ? earningsTestSchedule({ people: params.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H, priceShift: 0, startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: undefined }) : undefined
  return cashTermsForYear(t, params, offsets, deaths, higherClaimOffset, schedule)
}
const spendAt = (t: number, params: SimulationParams, deaths: readonly number[]): number => termsAt(t, params, deaths).spendingReal
const dist = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(`[test] expected a resolved run: ${o.reason}`)
  return o.distribution
}

describe('the year care takes over', () => {
  it('is the first year in which everyone still living is in a care home', () => {
    const two = care(2)
    const three = care(3)
    // Both in a care home: person 0 from 18 to 19, person 1 from 18 to 20. Both are in care from year 18.
    expect(careHomeStart([two, three], [true, true], [20, 21])).toBe(18)
    // Person 1's care starts in year 24, after person 0 is gone: the year is 24.
    expect(careHomeStart([two, two], [true, true], [10, 26])).toBe(24)
    // Person 0 is at home until they die in year 10. Person 1 has been in care from year 8: the year is 10.
    expect(careHomeStart([null, three], [false, true], [10, 11])).toBe(10)
  })

  it('never comes where the last to die is at home: only the first to die in care, or home care only', () => {
    expect(careHomeStart([care(2), null], [true, false], [10, 50])).toBeUndefined()
    expect(careHomeStart([care(2), care(2)], [false, false], [10, 20])).toBeUndefined()
    // Person 1 has home care, so they are at home to the end.
    expect(careHomeStart([care(2), care(2)], [true, false], [10, 20])).toBeUndefined()
  })

  it('a life shorter than its care is in care from year 0', () => {
    expect(careHomeStart([care(10), care(10)], [true, true], [4, 3])).toBe(0)
    expect(careHomeStart([care(3)], [true], [2])).toBe(0)
  })
})

describe('what a stopped year costs', () => {
  it('both in a care home: the medical and the care, and nothing else', () => {
    const p = paramsWith()
    // Year 17: nobody is in care yet. Year 18: $5,000 + 2 × $51,800. Year 20: $5,000 + $52,000, person 1 alone.
    expect([17, 18, 19, 20].map((t) => spendAt(t, p, [20, 21]))).toEqual([40_000, 108_600, 5_000 + 2 * 51_900, 57_000])
    const y = termsAt(18, p, [20, 21])
    expect([y.essentialsSpendingReal, y.net, y.netFloor, y.careReal]).toEqual([108_600, 108_600, 108_600, 103_600])
  })

  it('one in a care home and one well: the expenses go on beside the care', () => {
    const p = paramsWith({ longTermCare: [care(2), null], careHome: box([true, false]) })
    expect([8, 9].map((t) => spendAt(t, p, [10, 29]))).toEqual([90_800, 90_900])
  })

  it('the survivor’s own care years stop the survivor’s share', () => {
    const p = paramsWith({ longTermCare: [null, care(2)], careHome: box([false, true]) })
    // Alone: $5,000 of medical whole, and 0.75 × $35,000 = $26,250. In care: $5,000 + $51,800.
    expect([17, 18].map((t) => spendAt(t, p, [3, 20]))).toEqual([31_250, 56_800])
  })

  it('medical’s growth and a loan go on, whole', () => {
    const p = paramsWith({ medicalGrowthReal: flat(700), loanPaymentsReal: flat(1_200) })
    expect(spendAt(18, p, [20, 21])).toBe(5_000 + 700 + 1_200 + 2 * 51_800)
  })

  it('a purchase dated after the stop is charged whole, on both tracks', () => {
    const p = paramsWith({ purchasesReal: Array.from({ length: H }, (_, t) => (t === 19 ? 30_000 : 0)) })
    // Year 18: $5,000 + 2 × $51,800. Year 19: $5,000 + 2 × $51,900 + $30,000.
    expect([18, 19].map((t) => spendAt(t, p, [20, 21]))).toEqual([108_600, 138_800])
    const y = termsAt(19, p, [20, 21])
    expect([y.essentialsSpendingReal, y.purchaseReal, y.net]).toEqual([138_800, 30_000, 138_800])
  })

  it('a year that costs less than the medical is never raised to it', () => {
    const p = paramsWith({ annualSpendingReal: 3_000 })
    expect(spendAt(18, p, [20, 21])).toBe(3_000 + 103_600)
  })

  it('a budget: every line stops, essential or not', () => {
    // Fixed $12,000 (the $5,000 of medical in it), other essentials $18,000, extras $10,000: $40,000 a year.
    const { survivorOopMedicalReal: _flatOnly, ...rest } = paramsWith()
    const p: SimulationParams = { ...rest, budget: { sticky: flat(12_000), scalableEssentials: flat(18_000), discretionary: flat(10_000) } }
    const before = termsAt(17, p, [20, 21])
    expect([before.spendingReal, before.essentialsSpendingReal]).toEqual([40_000, 30_000])
    const after = termsAt(18, p, [20, 21])
    expect([after.spendingReal, after.essentialsSpendingReal]).toEqual([108_600, 108_600])
  })

  it('a working year is untouched: it costs what they entered', () => {
    const worker = retiree({ currentAge: 60, birthYear: 1966, retirementAge: 64, earnedIncomeReal: 90_000, socialSecurityClaimAge: 67 })
    const overlay = {
      taxEnabled: false,
      rmdEnabled: false,
      startCalendarYear: 2026,
      buckets: { taxable: 1_000_000, pretax: 0, roth: 0 },
      filing: 'mfj',
      accumulation: { contributionsByPerson: [{}, {}], workingYearCostReal: 30_000 },
    } as unknown as OverlayParams
    const p = paramsWith({ people: [worker, retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })], overlay })
    const { careHome: _box, ...without } = p
    // Deaths in years 5 and 3: from year 3 the worker is alone and in care, and works through year 3. Year 4 is retired.
    expect(careHomeStart(p.longTermCare!, [true, true], [5, 3])).toBe(3)
    expect(termsAt(3, p, [5, 3])).toEqual(termsAt(3, without, [5, 3]))
    // One of the two: $5,000 of medical whole, then 0.75 × $25,000. The entered retirement spending stands unread at 0.75 too.
    expect([termsAt(3, p, [5, 3]).workingYearCheck?.workingYearCost, spendAt(3, p, [5, 3])]).toEqual([23_750, 31_250])
    // Year 4, no longer working and in care: $5,000 + $50,400.
    expect(spendAt(4, p, [5, 3])).toBe(55_400)
  })
})

describe('the whole run (a balance added up outside the engine)', () => {
  it('two stopped years leave $70,000 more than the same plan with the box off', () => {
    // Both lives end at year 30. Care: person 0 in 28 and 29 ($52,800 + $52,900), person 1 in 27, 28 and 29 ($52,700 +
    // $52,800 + $52,900): $264,100. Everyone is in care from year 28.
    // Box off: 30 × $40,000 = $1,200,000. $2,000,000 − $1,200,000 − $264,100 = $535,900.
    // Box on: 28 × $40,000 + 2 × $5,000 = $1,130,000. $2,000,000 − $1,130,000 − $264,100 = $605,900.
    const { careHome: _box, ...off } = paramsWith()
    for (const left of dist(simulate(off, 7)).terminalValuesReal) expect(left).toBeCloseTo(535_900, 6)
    for (const left of dist(simulate(paramsWith(), 7)).terminalValuesReal) expect(left).toBeCloseTo(605_900, 6)
  })
})

describe('beside a spending style', () => {
  const FLOOR_AND_CEILING: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2, holdFigureReal: 20_000 }
  const GUARDRAILS: SpendingRule = {
    style: 'guardrails',
    cutBeforeAge: 95,
    raiseBeforeAge: 95,
    cutTriggerShare: 0.2,
    raiseTriggerShare: 0.2,
    cutSize: 0.1,
    raiseSize: 0.1,
    skipInflationAfterLoss: false,
    startingRate: 'calculated',
    holdFigureReal: 20_000,
  }
  const readOf = (p: SimulationParams) => {
    const r = dist(simulate(p, 7)).rule
    if (r === undefined || 'unread' in r) throw new Error('[test] the rule reading is missing')
    return r
  }

  it('a stopped year hands the style nothing to move, and says why', () => {
    const terms = termsAt(18, paramsWith({ spendingRule: FLOOR_AND_CEILING }), [20, 21]).spendingRuleTerms
    expect(terms).toEqual({ netUnclamped: 108_600, living: 0, cuttable: 0, stoppedByCare: true })
    const before = termsAt(17, paramsWith({ spendingRule: FLOOR_AND_CEILING }), [20, 21]).spendingRuleTerms
    expect(before).toEqual({ netUnclamped: 40_000, living: 35_000, cuttable: 20_000 })
  })

  it('a stopped year is in no yearly middle and no count', () => {
    // Ten equal futures, everyone in care in years 28 and 29.
    for (const rule of [FLOOR_AND_CEILING, GUARDRAILS]) {
      const r = readOf(paramsWith({ spendingRule: rule }))
      expect(r.livingCountByYear.slice(0, H)).toEqual([...flat(10, 28), 0, 0])
      expect(r.medianRatioByYear.slice(28, H)).toEqual([RULE_NO_VALUE, RULE_NO_VALUE])
    }
  })

  it('futures that run out, in and out of care, still read: the counts fit', () => {
    const people = [retiree({ pia: 1_500 }), retiree({ sex: 'female', currentAge: 68, birthYear: 1958, pia: 900 })]
    const market: MarketAssumptions = { ...FLAT, stock: { mean: 0.05, stdDev: 0.17 }, bond: { mean: 0.018, stdDev: 0.06 }, stockBondCorrelation: 0.1 }
    const cost: CareCostForPerson = { years: 8, costByYearReal: flat(110_000, 50) }
    for (const rule of [FLOOR_AND_CEILING, GUARDRAILS]) {
      const p = paramsWith({ people, market, paths: 400, maxHorizonYears: 50, longevityMode: 'sampled', initialPortfolio: 700_000, longTermCare: [cost, cost], spendingRule: rule })
      const { careHome: _box, ...off } = p
      const on = dist(simulate(p, 7))
      const r = readOf(p)
      const without = readOf(off)
      expect(r.ranOutByYear.some((n) => n > 0), 'some futures run out').toBe(true)
      expect(r.livingCountByYear.some((n, t) => n < without.livingCountByYear[t]!), 'some years are left out').toBe(true)
      expect(r.livingCountByYear.every((n, t) => n <= without.livingCountByYear[t]!)).toBe(true)
      expect(() => reduceRuleFacts(r, [70, 68], on.depletionYears)).not.toThrow()
    }
  })

  it('Floor and Ceiling is at no limit in a stopped year, and is in the same year without the stop', () => {
    const eventsOf = (second: SpendingRuleYearTerms): number => {
      const state = newRuleState()
      const facts = { startYear: 0, firstDeathYear: undefined, firstPersonAge: 65, survivorAge: undefined, ranOutAsEnteredYear: undefined }
      const first: SpendingRuleYearTerms = { netUnclamped: 70_000, living: 70_000, cuttable: 20_000 }
      let events = 0
      for (const [t, opening, terms] of [[0, 2_000_000, first], [1, 1_000_000, second]] as const) {
        openRuleYear(state, FLOOR_AND_CEILING, facts, t, opening)
        events = settleRuleYear(state, FLOOR_AND_CEILING, facts, { t, opening, ruleDollars: 70_000, enteredDollars: 70_000, enteredCredits: 70_000, steadyGrowth: 1, terms, nextTerms: undefined, skipFactor: undefined })
      }
      return events
    }
    // Savings at half the steady path: the year stands at its lower limit. A year that is only $0 keeps today's reading.
    expect(eventsOf({ netUnclamped: 70_000, living: 70_000, cuttable: 20_000 })).toBe(RULE_EVENT.atLowerBound)
    expect(eventsOf({ netUnclamped: 0, living: 0, cuttable: 0 })).toBe(RULE_EVENT.atLowerBound)
    expect(eventsOf({ netUnclamped: 0, living: 0, cuttable: 0, stoppedByCare: true })).toBe(0)
  })

  it('the plan’s figures by year, worked out on made-up deaths, leave the box out', () => {
    const p = paramsWith({ spendingRule: FLOOR_AND_CEILING, longTermCare: [care(10), care(10)] })
    const { careHome: _box, ...off } = p
    const on = readOf(p)
    const without = readOf(off)
    expect(on.couplePlanLivingByYear).toEqual(without.couplePlanLivingByYear)
    expect(on.survivorPlanLivingByYear).toEqual(without.survivorPlanLivingByYear)
    expect(on.survivorLowerLimitByYear).toEqual(without.survivorLowerLimitByYear)
  })
})

describe('the survivor card’s basis leaves it out', () => {
  it('its timelines end a life at year 0 or 1, and the box never stops the figure it quotes', () => {
    const p = paramsWith({ longTermCare: [care(10), care(10)] })
    const { careHome: _box, ...off } = p
    const { offsets, higherClaimOffset } = personOffsetsFor(p.people)
    expect(survivorSpendingBasis(p, offsets, higherClaimOffset, H)).toEqual(survivorSpendingBasis(off, offsets, higherClaimOffset, H))
  })
})

describe('validateParams refuses a malformed box', () => {
  it('names what is wrong, and passes a whole one', () => {
    expect(validateParams(paramsWith())).toBeNull()
    const refused: readonly [string, Partial<Record<keyof SimulationParams, unknown>>, RegExp][] = [
      ['no box on (a second OFF shape)', { careHome: { inCareHome: [true, true] } }, /no box is on/],
      ['one flag for two people', { careHome: box([true]) }, /one true or false per person/],
      ['a flag that is not a boolean', { careHome: { ...box([true, true]), inCareHome: [1, true] } }, /one true or false per person/],
      ['nobody in a care home', { careHome: box([false, false]) }, /nobody is in a care home/],
      ['a flag on a person with no care', { longTermCare: [care(2), null] }, /inCareHome\[1\] invalid/],
      ['a bad medical figure', { careHome: { inCareHome: [true, true], stopLiving: { heldMedicalReal: Number.NaN } } }, /heldMedicalReal invalid/],
    ]
    for (const [name, over, reason] of refused) expect(validateParams(paramsWith(over as never)), name).toMatch(reason)
    const { longTermCare: _care, ...noCare } = paramsWith()
    expect(validateParams(noCare)).toMatch(/needs a long-term care cost/)
  })
})
