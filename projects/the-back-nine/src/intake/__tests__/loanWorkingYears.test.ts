/**
 * Gap 4's U12 (R8, R10; KTD8, KTD12; `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`): a loan in the
 * working years, from the draft. Each loan's end or early payoff is a money-picture event read off THAT loan's own
 * schedule (`workingYearDraftEvents`), named by its index in the draft's list; a loan on a date-route plan ends in its
 * own calendar year on every stop the date search tests; and the money picture of the working-year loan seed
 * (`dateloan`) is shown, its loan a line of its own in every working year.
 *
 * ORACLES ARE EXTERNALLY DERIVED (DND 012): the loans' dollars are textbook figures worked by the closed form
 * B(1 + i)^n − P((1 + i)^n − 1)/i ($0.282281 left after the car loan's 60th payment of $579.98; AE3's $1.582572 after
 * 360 of $1,798.65), and the deflator is (1 + cpi)^n by `Math.pow`, each rate read from the constants (the producer runs
 * `cpiGrowth`'s product of yearly steps). Never the walk, never the producer.
 */
import { describe, it, expect } from 'vitest'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { medicareCostTrend } from '@engine/constants'
import { simulate, steadyFuture } from '@engine/simulate'
import type { LoanRecord } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS, SEED_BUILD_YEAR } from '@ui/devSeeds'
import { buildDateInput, missingRequiredFacts, workingYearDraftEvents, workingYearLedgerForRun } from '../intakeMap'

const TREND = medicareCostTrend.value
const TABLE_EDGE = TREND.anchorYear + TREND.premiums.length

/** Prices' growth from the 2026 build year to `calendar`, by the closed form. */
function oracleDeflator(calendar: number): number {
  const near = Math.max(0, Math.min(calendar, TABLE_EDGE) - 2026)
  const ultimate = Math.max(0, calendar - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg, near) * Math.pow(1 + TREND.cpiUltimate, ultimate)
}

const close = (actual: number, expected: number, label: string): void => {
  expect(Math.abs(actual - expected) / expected, label).toBeLessThan(1e-12)
}

const LOAN_SEED: ScenarioDraft = DEV_SEEDS.dateloan
const CAR: LoanRecord = LOAN_SEED.loans![0]!
/** The car loan's 12 payments a year, and its 2030: the 60th payment carries the $0.282281 left after it. */
const CAR_YEARLY = 12 * 579.98
const CAR_2030 = CAR_YEARLY + 0.282281
/** AE3: $300,000 at 6%, $1,798.65 a month, read January 2026 (the mortgage seed's loan). */
const AE3: LoanRecord = DEV_SEEDS.mortgage.loans![0]!
const AE3_YEARLY = 12 * 1_798.65

/** The loan seed with no loan: `dip`'s household and its own W, everything else the same. */
const withoutLoans = (d: ScenarioDraft): ScenarioDraft => {
  const { loans: _drop, ...rest } = d
  return rest
}

describe('the seed and the constants are the ones the hand figures assume', () => {
  it('the car loan read in January 2026: $30,000 at 6%, $579.98 a month, both people’s; prices 2.41 % through 2035', () => {
    expect(SEED_BUILD_YEAR).toBe(2026)
    expect([LOAN_SEED.startCalendarYear, CAR.balance, CAR.interestRate, CAR.monthlyPayment, CAR.balanceYear, CAR.balanceMonth, CAR.owner, CAR.name]).toEqual([
      2026, 30_000, 0.06, 579.98, 2026, 1, 'both', 'Car loan',
    ])
    expect([TREND.anchorYear, TABLE_EDGE, TREND.cpiNearTermAvg]).toEqual([2026, 2035, 0.0241])
    // The closed form: 30,000 × 1.005^60 − 579.98 × (1.005^60 − 1) / 0.005 ≈ $0.2823 left after the 60th payment, under 1%
    // of the payment, so the 60th pays it (KTD7) and December 2030 is the last payment.
    const left = 30_000 * Math.pow(1.005, 60) - 579.98 * ((Math.pow(1.005, 60) - 1) / 0.005)
    expect(Math.abs(left - 0.282281)).toBeLessThan(1e-6)
  })
})

describe('each loan’s end is a money-picture event read off its own schedule (KTD12)', () => {
  const H = 40

  it('no loans (the absent branch, first): no loan event, and the loan seed’s other events are the loanless twin’s', () => {
    expect(workingYearDraftEvents(withoutLoans(LOAN_SEED), H).some((e) => 'loan' in e)).toBe(false)
    expect(workingYearDraftEvents(LOAN_SEED, H).filter((e) => !('loan' in e))).toEqual(workingYearDraftEvents(withoutLoans(LOAN_SEED), H))
  })

  it('a loan paid on schedule names `loanEnds` the year after its last payment: the car loan’s 2030 → 2031 (sim year 5); AE3’s 2055 → 2056', () => {
    expect(workingYearDraftEvents(LOAN_SEED, H).filter((e) => 'loan' in e)).toEqual([{ yearsIn: 5, code: 'loanEnds', loan: 0 }])
    expect(workingYearDraftEvents({ ...LOAN_SEED, loans: [AE3] }, H).filter((e) => 'loan' in e)).toEqual([{ yearsIn: 30, code: 'loanEnds', loan: 0 }])
  })

  it('an early payoff names `loanPaidOff` in its own year, and no `loanEnds` after it: the car loan paid off in 2029 → sim year 3; AE4’s 2036 → 10', () => {
    expect(workingYearDraftEvents({ ...LOAN_SEED, loans: [{ ...CAR, payoffYear: 2029 }] }, H).filter((e) => 'loan' in e)).toEqual([
      { yearsIn: 3, code: 'loanPaidOff', loan: 0 },
    ])
    expect(workingYearDraftEvents({ ...LOAN_SEED, loans: [{ ...AE3, payoffYear: 2036 }] }, H).filter((e) => 'loan' in e)).toEqual([
      { yearsIn: 10, code: 'loanPaidOff', loan: 0 },
    ])
  })

  it('a payoff year past the natural payoff is the payments alone (the drawer’s refusal), so it names the natural end', () => {
    expect(workingYearDraftEvents({ ...LOAN_SEED, loans: [{ ...CAR, payoffYear: 2033 }] }, H).filter((e) => 'loan' in e)).toEqual([
      { yearsIn: 5, code: 'loanEnds', loan: 0 },
    ])
  })

  it('a loan paid off before the plan’s first year names nothing; each loan names its own index, in the list’s order', () => {
    // $5,000 at 0% read in January 2020, $500 a month: ten payments, all in 2020.
    const old: LoanRecord = { ...CAR, id: 'loan-old', name: 'Old loan', balance: 5_000, balanceYear: 2020, interestRate: 0, monthlyPayment: 500 }
    expect(workingYearDraftEvents({ ...LOAN_SEED, loans: [old] }, H).filter((e) => 'loan' in e)).toEqual([])
    expect(workingYearDraftEvents({ ...LOAN_SEED, loans: [old, { ...AE3, payoffYear: 2036 }, CAR] }, H).filter((e) => 'loan' in e)).toEqual([
      { yearsIn: 10, code: 'loanPaidOff', loan: 1 },
      { yearsIn: 5, code: 'loanEnds', loan: 2 },
    ])
  })
})

describe('a loan on a date-route plan ends in its own calendar year on every stop (R7, KTD8)', () => {
  // `date`'s working household with AE3's loan: its series is by calendar year, so stop 0 and stop 5 carry the same one.
  const d: ScenarioDraft = { ...DEV_SEEDS.date, loans: [AE3] }

  it('AE3 at stops 0 and 5: the same series, $21,583.80 ÷ prices’ growth each year, 2055 carrying the $1.58 left over, nothing from 2056', () => {
    const input = buildDateInput(d)
    if (input === null) throw new Error('[test setup] a date-route draft')
    const atStop = (y: number) => buildCandidateParams(input, y, 1).loanPaymentsReal!
    const [s0, s5] = [atStop(0), atStop(5)]
    expect(s5).toEqual(s0)
    expect(s0[0]).toBe(AE3_YEARLY)
    for (const t of [1, 4, 5, 9, 28]) close(s0[t]!, AE3_YEARLY / oracleDeflator(2026 + t), `sim year ${t}`)
    expect(Math.abs(s0[29]! - (AE3_YEARLY + 1.582572) / oracleDeflator(2055))).toBeLessThan(1e-5)
    expect(s0.slice(30).every((x) => x === 0)).toBe(true)
  })

  it('at stop 5 the engine charges each year’s figure: a working year on its pay check beside W, a retired year inside spending', () => {
    const params = { ...buildCandidateParams(buildDateInput(d)!, 5, 1), paths: 1 }
    const series = params.loanPaymentsReal!
    const out = simulate(params, d.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    const rows = out.distribution.ledgerRows!
    const working = rows.filter((r) => r.workingYear !== undefined)
    expect(working.map((r) => r.t), 'Alex works through 2030').toEqual([0, 1, 2, 3, 4])
    for (const r of working) {
      expect(r.workingYear!.loanPayments, `t ${r.t}`).toBe(series[r.t])
      expect(r.loanPayments, `t ${r.t}`).toBe(series[r.t])
      expect(r.spending, `t ${r.t}: W plus the loan`).toBe(r.workingYear!.workingYearCost + series[r.t]!)
    }
    for (const r of rows.filter((x) => x.workingYear === undefined && !x.ranOut && (series[x.t] ?? 0) > 0)) {
      expect(r.loanPayments, `t ${r.t}`).toBe(series[r.t])
    }
  })
})

describe('the working-year loan seed’s money picture (R10, KTD8)', () => {
  it('is shown, not unknown: the seed is fact-complete and its window-top run draws a picture', () => {
    expect(missingRequiredFacts(LOAN_SEED)).toEqual([])
    expect(workingYearLedgerForRun(LOAN_SEED)).not.toBe('unknown')
  })

  it('every working year’s cash is the loanless twin’s less that year’s loan, exactly; from 2031 the two are the same', () => {
    const withLoan = workingYearLedgerForRun(LOAN_SEED)
    const without = workingYearLedgerForRun(withoutLoans(LOAN_SEED))
    if (withLoan === 'unknown' || without === 'unknown') throw new Error('[test setup] both draw a picture')
    expect(withLoan.workingYears).toHaveLength(DATE_OFFSET_WINDOW_TOP)
    // The loan's real charge by year: the textbook dollars over prices' growth (2026 itself undeflated).
    const loanAt = (t: number): number => (t === 0 ? CAR_YEARLY : (t < 4 ? CAR_YEARLY : CAR_2030) / oracleDeflator(2026 + t))
    const series = buildCandidateParams(buildDateInput(LOAN_SEED)!, DATE_OFFSET_WINDOW_TOP, 1).loanPaymentsReal!
    for (let t = 0; t < 5; t++) {
      if (t === 0) expect(series[0]).toBe(CAR_YEARLY)
      else expect(Math.abs(series[t]! - loanAt(t)) / loanAt(t), `sim year ${t}`).toBeLessThan(1e-9)
      expect(withLoan.workingYears[t]!.cash, `sim year ${t}`).toBe(without.workingYears[t]!.cash - series[t]!)
    }
    for (let t = 5; t < DATE_OFFSET_WINDOW_TOP; t++) expect(withLoan.workingYears[t]!.cash, `sim year ${t}`).toBe(without.workingYears[t]!.cash)
    // Year 0's own line is the loan, and every other line is the twin's.
    expect(withLoan.year0.goingOut.loanPayments?.exact).toBe(CAR_YEARLY)
    expect('loanPayments' in without.year0.goingOut).toBe(false)
    const { loanPayments: _l, ...rest } = withLoan.year0.goingOut
    expect(Object.keys(rest)).toEqual(Object.keys(without.year0.goingOut))
    for (const k of ['payrollTax', 'taxOnOutsideIncome', 'ownDeposits', 'workingYearCost'] as const) {
      expect(rest[k].exact, k).toBe(without.year0.goingOut[k].exact)
    }
  })

  it('a loan that starts later names its start, then the year with more payments; one that starts in January names one year', () => {
    const later: LoanRecord = { ...CAR, id: 'loan-later', name: 'Next car', balanceYear: 2028, balanceMonth: 9, startsThen: true }
    const starts = (loan: LoanRecord) => {
      const ledger = workingYearLedgerForRun({ ...LOAN_SEED, loans: [CAR, loan] })
      if (ledger === 'unknown') throw new Error('[test setup] a picture')
      return ledger.laterYears.filter((y) => y.events.some((e) => e.code === 'loanStarts' && e.loan === 1)).map((y) => y.calendarYear)
    }
    expect(starts(later)).toEqual([2028, 2029])
    expect(starts({ ...later, balanceMonth: 1 })).toEqual([2028])
    expect(starts({ ...later, balanceYear: 2026 }), 'the first year is year 0’s own picture').toEqual([2027])
    expect(starts({ ...later, payoffYear: 2029 }), 'the payoff names 2029').toEqual([2028])
    expect(starts({ ...later, payoffYear: 2028 }), 'borrowed and paid off in one year').toEqual([])
  })

  it('2031 (sim year 5) names the car loan’s end, the year after its last payment; nothing else in the window names it', () => {
    const ledger = workingYearLedgerForRun(LOAN_SEED)
    if (ledger === 'unknown') throw new Error('[test setup] a picture')
    const named = ledger.laterYears.filter((y) => y.events.some((e) => e.code === 'loanEnds' || e.code === 'loanPaidOff'))
    expect(named.map((y) => [y.yearsIn, y.calendarYear])).toEqual([[5, 2031]])
    expect(named[0]!.events).toContainEqual({ code: 'loanEnds', loan: 0 })
  })
})
