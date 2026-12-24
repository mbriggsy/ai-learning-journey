/**
 * When retirement spending starts (the spending-by-year build, feature 2; `docs/plans/features/spending-by-year-build-spec.md`):
 * two stops, and the household's Retirement expenses from the first of them.
 *
 * The household is `laterStop.test.ts`'s: Alex, 57 in 2026, earns $75,000, then $20,000 at a smaller job for 4 years; Sam, 60,
 * earns $35,000. They both work in years 0 to 2, the years between are 3 to 6, and nobody works from year 7. A working year
 * costs $60,000; a retirement year $70,000. ORACLES: every dollar is the arithmetic in its comment (DND 012). Payroll tax on
 * $20,000 is 7.65% (26 U.S.C. §3101), $1,530; $20,000 of pay is under the 2026 joint standard deduction, so it owes no federal
 * income tax; Pennsylvania's flat rate is 3.07% of gross pay (72 P.S. §7302, 61 Pa. Code §101.6).
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams, type DateSearchInput } from '@engine/dateSearch'
import { earningsTestSchedule } from '@engine/earningsTest'
import { pretaxPremiumTermsOf } from '@engine/pretaxPremium'
import { cashTermsForYear, personOffsetsFor, priceShiftOfRun, simulate, steadyFuture, validateParams } from '@engine/simulate'
import { ledgerRowCashIn, ledgerRowCashOut } from '@engine/sequencing'
import type { WorkingYearCashLines } from '@engine/taxOverlay'
import { validationMarket } from '@engine/reference/methodology'
import type { AccumulationParams, LaterStop, PersonInputs, SimulationParams } from '@shared/model'

const H = 40
const flat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
const cents = (x: number): number => Math.round(x * 100)
const ALEX: PersonInputs = { sex: 'female', currentAge: 57, birthYear: 1969, retirementAge: 58, earnedIncomeReal: 75_000, pia: 0, socialSecurityClaimAge: 67 }
const SAM: PersonInputs = { sex: 'male', currentAge: 60, birthYear: 1966, retirementAge: 61, earnedIncomeReal: 35_000, pia: 0, socialSecurityClaimAge: 67 }
const FIRST: LaterStop = { personIndex: 0, years: 4, payReal: 20_000, coversBoth: true, spendingStarts: 'first-stop' }
const { spendingStarts: _asked, ...UNANSWERED } = FIRST

const base: SimulationParams = {
  initialPortfolio: 3_000_000,
  annualSpendingReal: 70_000,
  stockWeight: 0.6,
  people: [ALEX, SAM],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: validationMarket.value,
  paths: 1,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 0, pretax: 0, roth: 3_000_000 },
    filing: 'mfj',
    healthcareEnabled: true,
    enrolledPremium: flat(8, 24_000),
    slcsp: flat(8, 24_000),
    accumulation: { contributionsByPerson: [{ pretax: flat(H, 8_000) }, {}] },
  },
}
const inputWith = (laterStop: LaterStop, over: Partial<SimulationParams> = {}, premiums?: number): DateSearchInput => ({
  params: { ...base, ...over },
  workingYearIrmaaMagiByPerson: [75_000, 35_000],
  workingYearInvestmentByPerson: [0, 0],
  workingYearCostReal: 60_000,
  employerHsaByPerson: [flat(H, 0), flat(H, 0)],
  ...(premiums !== undefined ? { workingYearPremiumsReal: premiums } : {}),
  laterStop,
})
const candidate = (later: LaterStop, over: Partial<SimulationParams> = {}, premiums?: number, stop = 3): SimulationParams => {
  const c = buildCandidateParams(inputWith(later, over, premiums), stop, 1)
  expect(validateParams(c)).toBeNull()
  return c
}
/** Each working year's composed check, by sim year. */
const checks = (p: SimulationParams): ReadonlyMap<number, WorkingYearCashLines> => {
  const years = new Map<number, WorkingYearCashLines>()
  const o = simulate(p, 7, { _workingYearProbe: { checkComposed: (t, _f, lines) => years.set(t, lines) } })
  if (o.indeterminate || o.infeasible) throw new Error(o.reason)
  return years
}
const cashAt = (p: SimulationParams, t: number, deaths: readonly number[] = [H, H]) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(p.people)
  const schedule = earningsTestSchedule({ people: p.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H, priceShift: priceShiftOfRun(p), startCalendarYear: p.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(p) })
  return cashTermsForYear(t, p, offsets, deaths, higherClaimOffset, schedule)
}
const inPA = { ...base.overlay!, retirementState: 'PA' as const }

describe('a year between the two stops', () => {
  it('costs the retirement spending in place of the working-year cost: 20,000 − 1,530 − 70,000 is $51,530 short, where 60,000 left it $41,530 short', () => {
    const early = checks(candidate(FIRST))
    const late = checks(candidate(UNANSWERED))
    expect([...early.keys()].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6])
    for (const t of [3, 4, 5, 6]) {
      expect(early.get(t)!.workingYearCost).toBe(70_000)
      expect(cents(early.get(t)!.shortfall)).toBe(5_153_000)
      expect(cents(late.get(t)!.shortfall)).toBe(4_153_000)
      // Pay, payroll tax, the outside income's tax and the deposits are untouched.
      for (const k of ['pay', 'taxOnOutsideIncome', 'ownDeposits'] as const) expect(early.get(t)![k]).toBe(late.get(t)![k])
    }
    for (const t of [0, 1, 2]) expect(early.get(t), 'before the first stop nothing moves').toEqual(late.get(t))
  })

  it('a retirement figure under the working-year cost asks for less: 20,000 − 1,530 − 50,000 is $31,530 short', () => {
    expect(cents(checks(candidate(FIRST, { annualSpendingReal: 50_000 })).get(4)!.shortfall)).toBe(3_153_000)
  })

  it('the later job’s premiums are added while its plan covers them both, and never where marketplace cover is charged instead', () => {
    expect(checks(candidate(FIRST, {}, 6_000)).get(4)!.workingYearCost).toBe(76_000)
    const bare = candidate({ ...FIRST, coversBoth: false }, {}, 6_000)
    expect(bare.overlay!.accumulation!.retirementSpending).toEqual({ fromYear: 3 })
    expect(bare.overlay!.enrolledPremium![3]).toBe(24_000)
    expect(checks(bare).get(4)!.workingYearCost).toBe(70_000)
  })

  it('charges the year’s medical growth, as any year of retirement spending does', () => {
    const grown = candidate(FIRST, { medicalGrowthReal: Array.from({ length: H }, (_, t) => t * 100) })
    expect([2, 3, 6].map((t) => checks(grown).get(t)!.workingYearCost)).toEqual([60_000, 70_300, 70_600])
  })

  it('long-term care’s box stops them once they have started, though one of the two still works; unanswered, the working year keeps its cost', () => {
    // Sam dies in year 4 and Alex in year 7, after 2 years in a care home (years 5 and 6), still at the smaller job.
    // $4,000 of the spending is medical. Alone, retirement spending is $4,000 + 0.75 × $66,000 = $53,500.
    const CARE = { longTermCare: [{ years: 2, costByYearReal: flat(H, 50_000) }, null], survivorOopMedicalReal: 4_000, purchasesReal: Array.from({ length: H }, (_, t) => (t === 6 ? 30_000 : 0)) }
    const boxed = { ...CARE, careHome: { inCareHome: [true, false], stopLiving: { heldMedicalReal: 4_000 } } }
    const cost = (later: LaterStop, over: Partial<SimulationParams>) => [4, 5, 6].map((t) => cashAt(candidate(later, over), t, [7, 4]).workingYearCheck!.workingYearCost)
    expect(cost(FIRST, CARE)).toEqual([53_500, 53_500, 53_500])
    expect(cost(FIRST, boxed)).toEqual([53_500, 4_000, 4_000])
    // The care cost and the purchase are lines of their own, and both go on.
    const y = cashAt(candidate(FIRST, boxed), 6, [7, 4]).workingYearCheck!
    expect([y.careCost, y.purchaseCost]).toEqual([50_000, 30_000])
    // Not answered: they start at the last stop, so these years cost what a working year does: $4,000 + 0.75 × $56,000.
    expect(cost(UNANSWERED, boxed)).toEqual([46_000, 46_000, 46_000])
    // From the last stop on, either answer: Alex lives to year 10, in care from year 8.
    for (const later of [FIRST, UNANSWERED] as readonly LaterStop[]) expect([7, 8].map((t) => cashAt(candidate(later, boxed), t, [10, 4]).spendingReal), String(later.spendingStarts)).toEqual([53_500, 54_000])
  })

  it('a loan, a care cost and a purchase stay their own lines beside it', () => {
    const p = candidate(FIRST, {
      loanPaymentsReal: flat(H, 9_000),
      purchasesReal: Array.from({ length: H }, (_, t) => (t === 4 ? 31_000 : 0)),
      oneOffPurchasesReal: Array.from({ length: H }, (_, t) => (t === 4 ? 31_000 : 0)),
    })
    const y = checks(p).get(4)!
    expect([y.workingYearCost, y.loanPayments, y.purchaseCost]).toEqual([70_000, 9_000, 31_000])
    expect(cents(y.shortfall)).toBe(9_153_000) // 51,530 + 9,000 + 31,000
    // Money in less money out balances in every year of the table, and the first year nobody works draws the same spending.
    const o = simulate(p, 7, { namedFuture: steadyFuture(p), ledgerRows: true })
    if (o.indeterminate || o.infeasible) throw new Error(o.reason)
    const rows = o.distribution.ledgerRows!
    expect([3, 4, 6, 7].map((t) => rows[t]!.spending)).toEqual([79_000, 110_000, 79_000, 79_000])
    for (const r of rows.filter((x) => !x.ranOut)) expect(Math.abs(ledgerRowCashIn(r) - ledgerRowCashOut(r)! - r.incomeNotKept), `year ${r.t}`).toBeLessThan(2)
  })
})

describe('the budget’s years count from the first stop', () => {
  // $40,000 every year and $10,000 in the first two years of retirement spending alone.
  const budget = { sticky: flat(H, 0), scalableEssentials: flat(H, 40_000), discretionary: Array.from({ length: H }, (_, k) => (k < 2 ? 10_000 : 0)) }
  const costs = (later: LaterStop) => {
    const p = candidate(later, { budget, annualSpendingReal: 50_000 })
    return [2, 3, 4, 5, 6, 7, 8, 9].map((t) => checks(p).get(t)?.workingYearCost ?? cashAt(p, t).spendingReal)
  }
  it('a line for two years is charged in years 3 and 4 and never again; from the second stop it is years 7 and 8', () => {
    expect(costs(FIRST)).toEqual([60_000, 50_000, 50_000, 40_000, 40_000, 40_000, 40_000, 40_000])
    expect(costs(UNANSWERED)).toEqual([60_000, 60_000, 60_000, 60_000, 60_000, 50_000, 50_000, 40_000])
  })
  it('the check that the essentials hold the medical an HSA may pay counts from the same year', () => {
    // $5,000 of medical from the second stop (year 7). The essentials drop to 0 from their fifth year on: with spending from
    // year 3 that is year 7 itself; from the second stop, year 7 is their first year and only year 11 fails.
    const thin = { ...budget, scalableEssentials: Array.from({ length: H }, (_, k) => (k < 4 ? 40_000 : 0)) }
    const refusal = (later: LaterStop) =>
      validateParams(buildCandidateParams(inputWith(later, { budget: thin, annualSpendingReal: 50_000, overlay: { ...base.overlay!, oopMedical: flat(H, 5_000) } }), 3, 1))
    expect(refusal(FIRST)).toMatch(/at sim-year 7 /)
    expect(refusal(UNANSWERED)).toMatch(/at sim-year 11 /)
  })
})

describe('a death between the stops', () => {
  it('the later worker’s: from then the survivor draws 0.75 × 70,000, on the years already counted', () => {
    expect(cashAt(candidate(FIRST), 5, [5, H]).net).toBe(52_500)
  })
  it('the one who stopped: the worker’s year costs 0.75 × 70,000 plus the premiums whole', () => {
    expect(cashAt(candidate(FIRST, {}, 6_000), 5, [H, 5]).workingYearCheck!.workingYearCost).toBe(58_500)
  })
})

describe('Pennsylvania’s tax on pay', () => {
  it('is charged on gross pay in a year between, and stays in the household’s own figure before it', () => {
    const y = checks(candidate(FIRST, { overlay: inPA }))
    expect(y.get(2)!.taxOnOutsideIncomeParts.state).toBe(0)
    expect(cents(y.get(4)!.taxOnOutsideIncomeParts.state)).toBe(61_400) // 3.07% × 20,000
    expect(cents(y.get(4)!.shortfall)).toBe(5_214_400) // 51,530 + 614
    expect(checks(candidate(UNANSWERED, { overlay: inPA })).get(4)!.taxOnOutsideIncomeParts.state).toBe(0)
  })
  it('gross: the same job’s $8,000 pre-tax deposit stays in, 3.07% × 75,000 = 2,302.50', () => {
    const { payReal: _pay, ...same } = FIRST
    expect(cents(checks(candidate(same, { overlay: inPA })).get(4)!.taxOnOutsideIncomeParts.state)).toBe(230_250)
  })
  it('no other state’s check carries the pay twice', () => {
    for (const state of ['NC', 'FL'] as const) {
      const overlay = { ...base.overlay!, retirementState: state }
      expect(checks(candidate(FIRST, { overlay })).get(4)!.taxOnOutsideIncome, state).toBe(checks(candidate(UNANSWERED, { overlay })).get(4)!.taxOnOutsideIncome)
    }
  })
})

/** Alex's plan at work takes $6,000 of the premiums from each year's pay before tax (26 U.S.C. §§106, 125, 3121(a)(5)(G)). */
describe('health premiums taken from pay before tax', () => {
  const { payReal: _pay, ...same } = FIRST
  const { spendingStarts: _ask, ...sameUnanswered } = same
  const withPart = (later: LaterStop, over: Partial<SimulationParams> = {}): SimulationParams => {
    const c = buildCandidateParams({ ...inputWith(later, over, 6_000), pretaxPremiumByPerson: [flat(H, 6_000), flat(H, 0)] }, 3, 1)
    expect(validateParams(c)).toBeNull()
    return c
  }
  const taxedPay = (p: SimulationParams, t: number, deaths?: readonly number[]) => {
    const y = cashAt(p, t, deaths)
    return { base: cents(y.workingYearOutside!.ordinaryBase), payroll: y.workingYearCheck!.payrollWagesByPerson!.map(cents), pay: y.workingYearCheck!.wagesByPerson, cost: y.workingYearCheck!.workingYearCost }
  }
  it('a year after one of them dies charges 0.75 of the cost, so 0.75 of the premium, and spares that much pay: 75,000 − 8,000 − 4,500', () => {
    expect(taxedPay(withPart(sameUnanswered), 1, [H, 1])).toEqual({ base: 6_250_000, payroll: [7_050_000, 0], pay: [75_000, 0], cost: 45_000 })
  })
  it('a year between two stops holds the premiums whole after a death, so the part too: 75,000 − 8,000 − 6,000 beside 0.75 × 70,000 + 6,000', () => {
    expect(taxedPay(withPart(same), 5, [H, 5])).toEqual({ base: 6_100_000, payroll: [6_900_000, 0], pay: [75_000, 0], cost: 58_500 })
  })
  it('Pennsylvania leaves it out too: 3.07% × 69,000 = 2,118.30', () => {
    expect(cents(checks(withPart(same, { overlay: inPA })).get(4)!.taxOnOutsideIncomeParts.state)).toBe(211_830)
  })
  it('a smaller job after the main one takes none: its $20,000 owes $1,530 of payroll tax and $614 to Pennsylvania', () => {
    const y = checks(withPart(FIRST, { overlay: inPA })).get(4)!
    expect([cents(y.payroll.total), cents(y.taxOnOutsideIncomeParts.state)]).toEqual([153_000, 61_400])
  })
})

describe('the key', () => {
  it('a first stop today starts it in year 0; unanswered, the candidate has no such key', () => {
    const today = candidate(FIRST, {}, undefined, 0)
    expect(today.overlay!.accumulation!.retirementSpending).toEqual({ fromYear: 0 })
    expect(checks(today).get(0)!.workingYearCost).toBe(70_000)
    expect('retirementSpending' in candidate(UNANSWERED).overlay!.accumulation!).toBe(false)
  })
  it('is refused without a working-year cost, off a whole year, or with a premium that is not above $0', () => {
    const c = candidate(FIRST)
    const withKey = (over: Partial<AccumulationParams>) => validateParams({ ...c, overlay: { ...c.overlay!, accumulation: { ...c.overlay!.accumulation!, ...over } } })
    const { workingYearCostReal: _w, employerHsaByPerson: _h, ...noCost } = c.overlay!.accumulation!
    expect(validateParams({ ...c, overlay: { ...c.overlay!, accumulation: noCost } })).toMatch(/rides only with workingYearCostReal/)
    for (const fromYear of [-1, 2.5, Number.NaN]) expect(withKey({ retirementSpending: { fromYear } })).toMatch(/fromYear invalid/)
    for (const premiumsReal of [0, -1, Number.NaN]) expect(withKey({ retirementSpending: { fromYear: 3, premiumsReal } })).toMatch(/premiumsReal invalid/)
  })
})
