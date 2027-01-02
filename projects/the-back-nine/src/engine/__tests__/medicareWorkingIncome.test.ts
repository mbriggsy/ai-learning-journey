/**
 * The income Medicare's surcharge reads for a working year (2026-12-24).
 *
 * BY HAND (DND 012), from the law: the bill of year Y reads the income of Y − 2, adjusted gross income plus tax-exempt interest
 * (42 U.S.C. §1395r(i)(4)). A 401(k) deposit made before tax is not in gross income (26 U.S.C. §402(e)(3)), nor is a health
 * premium paid through the plan at work (§§106, 125). A Roth deposit is (§402A(a)).
 *
 * THE FIRST JOINT LINE FOR THE 2028 BILL, set against 2026's income: 2 × $85,000 rises with the CPI-U from August 2018 (§1395r(i)(5)).
 * The factor 1.3224 gives CMS's printed 2027 lines: 2 × $112,000 = $224,000; one more year of prices at about 2.4% puts the single
 * line at $115,000, the joint one near $230,000. The couples sit well clear on each side: $236,000 of pay is over it, and the
 * $30,000 that comes off before tax leaves $206,000, under it.
 * THE FIRST STEP IN 2026: $81.20 (Part B) + $14.50 (Part D) a month each, $2,296.80 a year for two. Later years cost a little
 * more in today's dollars, so a 2028 bill for two is over that, and under the second step's $5,769.60.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams, type DateSearchInput } from '@engine/dateSearch'
import { medicareIncomeOverride, simulate, steadyFuture, validateParams } from '@engine/simulate'
import { sampleDeathYearOffset } from '@engine/longevity'
import { validationMarket } from '@engine/reference/methodology'
import { committedIncomeForYear } from '@engine/solver/solveAnchor'
import type { LaterStop, PersonContributionStreams, PersonInputs, SimulationParams } from '@shared/model'

type SimulateOptions = NonNullable<Parameters<typeof simulate>[2]>

const H = 30
const flat = (v: number): number[] => Array.from({ length: H }, () => v)
const person = (sex: PersonInputs['sex'], currentAge: number, pay: number): PersonInputs => ({
  sex,
  currentAge,
  birthYear: 2026 - currentAge,
  retirementAge: pay > 0 ? currentAge + 1 : currentAge,
  earnedIncomeReal: pay,
  pia: 0,
  socialSecurityClaimAge: 70,
})

interface Household {
  readonly people: readonly PersonInputs[]
  readonly deposits: readonly PersonContributionStreams[]
  readonly premiums?: readonly number[]
  readonly laterStop?: LaterStop
}
const inputOf = (h: Household): DateSearchInput => {
  const params: SimulationParams = {
    initialPortfolio: 3_000_000,
    annualSpendingReal: 60_000,
    stockWeight: 0.6,
    people: h.people,
    survivorSpendingRatio: 0.75,
    // Roth first, so no draw is income beside the pay.
    drawdownPolicy: 'custom',
    drawdownOrder: ['roth', 'taxable', 'pretax'],
    market: validationMarket.value,
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2026,
      buckets: { taxable: 0, pretax: 1_000_000, roth: 2_000_000 },
      filing: 'mfj',
      healthcareEnabled: true,
      irmaaMagiSeed: [100_000, 100_000],
      enrolledPremium: flat(12_000),
      slcsp: flat(12_000),
      accumulation: { contributionsByPerson: h.deposits },
    },
  }
  return {
    params,
    workingYearIrmaaMagiByPerson: h.people.map((p) => p.earnedIncomeReal),
    workingYearInvestmentByPerson: h.people.map(() => 0),
    workingYearCostReal: 60_000,
    employerHsaByPerson: h.people.map(() => flat(0)),
    ...(h.premiums !== undefined ? { pretaxPremiumByPerson: h.premiums.map(flat) } : {}),
    ...(h.laterStop !== undefined ? { laterStop: h.laterStop } : {}),
  }
}

/** Each year's recorded Medicare income and its surcharge, on the steady future, with the first stop `stop` years out. */
const read = (h: Household, stop: number) => {
  const params = buildCandidateParams(inputOf(h), stop, 1)
  expect(validateParams(params)).toBeNull()
  const income: number[] = []
  const options: SimulateOptions = {
    namedFuture: steadyFuture(params),
    healthReadout: true,
    ledgerRows: true,
    _workingYearProbe: { irmaaMagiRecorded: (t, m) => (income[t] = m) },
  }
  const o = simulate(params, 1, options)
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  const rows = o.distribution.ledgerRows!
  return { income, rows, surcharge: rows.map((r) => r.premiums.irmaaSurcharge), out: o.distribution }
}

// 64 and 64 in 2026, both working, stop at the start of 2027: on Medicare from 2027, and the 2028 bill reads 2026's pay.
const BOTH = [person('female', 64, 236_000), person('male', 64, 0)]
const PRETAX = [{ pretax: flat(30_000) }, {}]
const ROTH = [{ roth: flat(30_000) }, {}]

describe('a couple over the first line on whole pay, and under it after what comes off before tax', () => {
  it('$30,000 into a 401(k) before tax: 2026 counts $206,000, and the 2028 bill has no surcharge', () => {
    const r = read({ people: BOTH, deposits: PRETAX }, 1)
    expect(r.income[0]).toBeCloseTo(206_000, 6)
    expect(r.surcharge[2]).toBe(0)
  })

  it('the same dollars as Roth deposits: nothing comes off, $236,000 counts, and two people pay the first step', () => {
    const r = read({ people: BOTH, deposits: ROTH }, 1)
    expect(r.income[0]).toBe(236_000)
    expect(r.surcharge[2]!).toBeGreaterThan(2_296.8)
    expect(r.surcharge[2]!).toBeLessThan(5_769.6)
  })

  it('the same through health premiums taken before tax, alone and beside a deposit', () => {
    expect(read({ people: BOTH, deposits: [{}, {}], premiums: [30_000, 0] }, 1).income[0]).toBeCloseTo(206_000, 6)
    const both = read({ people: BOTH, deposits: [{ pretax: flat(20_000) }, {}], premiums: [10_000, 0] }, 1)
    expect(both.income[0]).toBeCloseTo(206_000, 6)
    expect(both.surcharge[2]).toBe(0)
  })

  it('deposits above the pay count $0 for that worker, never below it', () => {
    const r = read({ people: [person('female', 64, 236_000), person('male', 64, 10_000)], deposits: [{}, { pretax: flat(15_000) }] }, 1)
    expect(r.income[0]).toBeCloseTo(236_000, 6)
  })
})

describe('whose pay, in which year', () => {
  it('one on Medicare while the other works: every bill that reads a year worked reads that pay less the deposits', () => {
    // 68 and retired beside 60, who works to the start of 2030.
    const people = [person('male', 68, 0), person('female', 60, 236_000)]
    const less = read({ people, deposits: [{}, { pretax: flat(30_000) }] }, 4)
    const whole = read({ people, deposits: [{}, { roth: flat(30_000) }] }, 4)
    for (const t of [0, 1, 2, 3]) expect(less.income[t]! - whole.income[t]!, `202${6 + t}`).toBeCloseTo(-30_000, 4)
    // The 2028 to 2030 bills: the worker turns 65 in 2031.
    for (const t of [2, 3, 4]) {
      expect(less.surcharge[t], `202${6 + t}`).toBe(0)
      // One person on Medicare, one step: over $1,148.40.
      expect(whole.surcharge[t]!, `202${6 + t}`).toBeGreaterThan(1_148.4)
    }
  })

  it('two who stop in different years: each year takes off only the deposits of whoever works in it', () => {
    const people = [person('female', 62, 150_000), person('male', 63, 80_000)]
    const h: Household = { people, deposits: [{ pretax: flat(24_000) }, { pretax: flat(11_000) }], laterStop: { personIndex: 0, years: 2, coversBoth: true } }
    const r = read(h, 2)
    // 230,000 − 35,000 while both work; 150,000 − 24,000 while one does. No year draws taxable income beside the pay.
    expect(r.income.slice(0, 4).map((x) => Math.round(x))).toEqual([195_000, 195_000, 126_000, 126_000])
  })

  it('the solver’s year frame reads the same pay as that year’s tax', () => {
    const people = [person('female', 62, 150_000), person('male', 63, 80_000)]
    const h: Household = { people, deposits: [{ pretax: flat(24_000) }, { pretax: flat(11_000) }], premiums: [6_000, 0], laterStop: { personIndex: 0, years: 2, coversBoth: true } }
    const params = buildCandidateParams(inputOf(h), 2, 1)
    expect([0, 2, 4].map((t) => committedIncomeForYear(params, t).ongoingTaxable)).toEqual([189_000, 120_000, 0])
    // Stops in July and in April: 6 months of 80,000 − 11,000 beside the 120,000, then 3 months of 120,000.
    const byMonth = buildCandidateParams({ ...inputOf(h), stopYearMonthsByPerson: [3, 6] }, 2, 1)
    expect([0, 2, 4, 5].map((t) => committedIncomeForYear(byMonth, t).ongoingTaxable)).toEqual([189_000, 154_500, 30_000, 0])
  })
})

describe('a household with nothing taken off before tax', () => {
  it('hands the run its entered list itself, and an entered figure under the pay stops at $0', () => {
    const entered = [236_000, 236_000]
    expect(medicareIncomeOverride(entered, undefined)).toBe(entered)
    expect(medicareIncomeOverride(entered, [30_000, 0])).toEqual([206_000, 236_000])
    expect(medicareIncomeOverride([10_000], [30_000])).toEqual([0])
  })

  it('on a path where the worker has died, that year keeps the entered figure: the bill can only read too much', () => {
    const params: SimulationParams = { ...buildCandidateParams(inputOf({ people: BOTH, deposits: PRETAX }), 6, 1), longevityMode: 'sampled' }
    // The worker dies as year 2 opens; the other one lives on.
    const dies = Array.from({ length: 2_000 }, (_, k) => (k + 0.5) / 2_000).find((u) => sampleDeathYearOffset({ sex: 'female', currentAge: 64 }, u) === 2)!
    const income: number[] = []
    const o = simulate(params, 1, { namedFuture: { ...steadyFuture(params), longevityU: [dies, 0.9] }, _workingYearProbe: { irmaaMagiRecorded: (t, m) => (income[t] = m) } })
    if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
    expect(income[1]).toBeCloseTo(206_000, 6)
    expect(income[2]!).toBeGreaterThanOrEqual(236_000)
  })
})
