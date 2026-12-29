/**
 * Gap 4's U6 (KTD3, KTD7, KTD8): the loans' series intake hands the engine, `SimulationParams.loanPaymentsReal`. Each
 * loan's schedule in its own fixed dollars by calendar year (`loanSchedule.ts`, U5), summed, then divided by the one price
 * index from the build year, so a payment that never changes in dollars shrinks in today's dollars and stops in its own
 * calendar year.
 *
 * ORACLES ARE EXTERNALLY DERIVED (DND 012): the deflator is the closed form (1 + cpi)^n by `Math.pow`, near-term years
 * then ultimate years, each rate read from the constants (the producer runs `cpiGrowth`'s product of yearly steps); the
 * schedule's dollars are AE3's and AE4's published and closed-form figures ($1,798.65 a month; $1.582572 left after
 * 360 payments; $251,057.433076 owed after 120), never the walk.
 */
import { describe, it, expect } from 'vitest'
import { medicareCostTrend } from '@engine/constants'
import { buildSpineParams, buildTableBase, loansPaidEarlyFor } from '@intake/intakeMap'
import { DEV_SEEDS, SEED_BUILD_YEAR } from '@ui/devSeeds'
import { tableRequestsOn } from '@ui/workbench/tableRun'
import type { LoanRecord } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

const TREND = medicareCostTrend.value
const TABLE_EDGE = TREND.anchorYear + TREND.premiums.length

/** Prices' growth from the 2026 build year to `calendar`, by the closed form, at `shift` points faster after the anchor. */
function oracleDeflator(calendar: number, shift = 0): number {
  const near = Math.max(0, Math.min(calendar, TABLE_EDGE) - 2026)
  const ultimate = Math.max(0, calendar - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg + shift, near) * Math.pow(1 + TREND.cpiUltimate + shift, ultimate)
}

const close = (actual: number, expected: number, label: string): void => {
  expect(Math.abs(actual - expected) / expected, label).toBeLessThan(1e-12)
}

/** AE3's yearly payments: 12 × $1,798.65. */
const YEARLY = 12 * 1_798.65

const MORTGAGE: ScenarioDraft = DEV_SEEDS.mortgage
const AE3_LOAN: LoanRecord = MORTGAGE.loans![0]!

const seriesOf = (d: ScenarioDraft): readonly number[] => {
  const params = buildSpineParams(d)
  if (params === null) throw new Error('[test setup] a spine draft')
  if (params.loanPaymentsReal === undefined) throw new Error('[test setup] no loan series')
  return params.loanPaymentsReal
}

describe('the loans’ series by sim year (gap 4’s U6)', () => {
  it('the seed and the constants are the ones the hand figures assume: AE3’s loan read in January 2026, 2.41 % through 2035, 2.4 % after', () => {
    expect(SEED_BUILD_YEAR).toBe(2026)
    expect([MORTGAGE.startCalendarYear, AE3_LOAN.balance, AE3_LOAN.interestRate, AE3_LOAN.monthlyPayment, AE3_LOAN.balanceYear, AE3_LOAN.balanceMonth]).toEqual([2026, 300_000, 0.06, 1_798.65, 2026, 1])
    expect([TREND.anchorYear, TABLE_EDGE, TREND.cpiNearTermAvg, TREND.cpiUltimate]).toEqual([2026, 2035, 0.0241, 0.024])
  })

  it('AE3: $21,583.80 a year in its own dollars from 2026 through 2054, each divided by prices’ growth since 2026; 2055 carries the $1.58 left over; nothing after', () => {
    const series = seriesOf(MORTGAGE)
    const params = buildSpineParams(MORTGAGE)!
    expect(series).toHaveLength(params.maxHorizonYears)
    // Year 0 is the build year: no deflation, the typed dollars exactly.
    expect(series[0]).toBe(YEARLY)
    for (let t = 1; t <= 28; t++) close(series[t]!, YEARLY / oracleDeflator(2026 + t), `sim year ${t}`)
    // 2036: 21,583.80 ÷ (1.0241^9 × 1.024), about $17,012.
    expect(Math.round(series[10]!)).toBe(Math.round(21_583.8 / (Math.pow(1.0241, 9) * 1.024)))
    // 2055, sim year 29: 12 payments, the last carrying the $1.582572 the 360th leaves (KTD7's leftover rule).
    expect(Math.abs(series[29]! - (YEARLY + 1.582572) / oracleDeflator(2055))).toBeLessThan(1e-5)
    for (let t = 30; t < series.length; t++) expect(series[t], `sim year ${t}`).toBe(0)
  })

  it('AE4: with an early payoff in 2036, 2026 to 2035 pay the payments, 2036 the $251,057.43 owed at its start, and nothing after', () => {
    const series = seriesOf({ ...MORTGAGE, loans: [{ ...AE3_LOAN, payoffYear: 2036 }] })
    for (let t = 0; t <= 9; t++) close(series[t]!, YEARLY / oracleDeflator(2026 + t), `sim year ${t}`)
    expect(Math.abs(series[10]! - 251_057.433076 / oracleDeflator(2036))).toBeLessThan(1e-5)
    for (let t = 11; t < series.length; t++) expect(series[t], `sim year ${t}`).toBe(0)
  })

  it('two loans are both counted: the mortgage and a $24,000 car loan at 0% paying $500 a month, whose payments stop after 2029 (none from 2030)', () => {
    const car: LoanRecord = { id: 'loan-car', name: 'Car loan', owner: 'first', balance: 24_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0, monthlyPayment: 500 }
    const series = seriesOf({ ...MORTGAGE, loans: [AE3_LOAN, car] })
    // The car's 48 payments run 2026 to 2029: $6,000 a year.
    for (let t = 0; t <= 3; t++) close(series[t]!, (YEARLY + 6_000) / oracleDeflator(2026 + t), `sim year ${t}`)
    for (let t = 4; t <= 28; t++) close(series[t]!, YEARLY / oracleDeflator(2026 + t), `sim year ${t}`)
  })

  it('an empty list builds params identical to no list (one OFF shape: no key)', () => {
    const empty = buildSpineParams({ ...MORTGAGE, loans: [] })
    expect(empty).not.toBeNull()
    expect('loanPaymentsReal' in empty!).toBe(false)
    expect(empty).toStrictEqual(buildSpineParams(DEV_SEEDS.retired))
  })

  it('higher inflation: a stress copy’s build divides the payment by the shifted price path, the plan’s own build by the law’s', () => {
    const S = 0.01
    const leftOver = { fromPlan: undefined }
    const law = buildTableBase(MORTGAGE, undefined, 'entered', { leftOver })
    const shifted = buildTableBase(MORTGAGE, undefined, 'entered', { leftOver, inflationShift: S })
    if (law.kind !== 'run' || shifted.kind !== 'run') throw new Error('[test setup] no run')
    const at = (t: number) => [law.params.loanPaymentsReal![t]!, shifted.params.loanPaymentsReal![t]!] as const
    // Year 0 is the anchor year itself, which no shift moves (insight 138's extension): the typed dollars on both.
    expect(at(0)).toEqual([YEARLY, YEARLY])
    for (const t of [1, 10, 20]) {
      const [lawCharge, shiftedCharge] = at(t)
      close(lawCharge, YEARLY / oracleDeflator(2026 + t), `law, sim year ${t}`)
      close(shiftedCharge, YEARLY / oracleDeflator(2026 + t, S), `shifted, sim year ${t}`)
      expect(shiftedCharge, `sim year ${t}: a fixed payment shrinks faster`).toBeLessThan(lawCharge)
    }
  })
})

describe('what a loan charges if nobody can make its early payoff (`loansPaidEarly`, docs/plans/features/unpaid-loan.md)', () => {
  const early = (payoffYear: number): ScenarioDraft => ({ ...MORTGAGE, loans: [{ ...AE3_LOAN, payoffYear }] })
  const H = 40

  it('AE4 paid off in 2036: the $251,057.43 in its own year, and beside it AE3’s own payments from 2036 to the last in 2055', () => {
    const [p, ...more] = loansPaidEarlyFor(early(2036), H, 0).loansPaidEarly!
    expect(more).toEqual([])
    expect([p!.at, 'bySale' in p!]).toEqual([10, false])
    expect(Math.abs(p!.chargedReal - 251_057.433076 / oracleDeflator(2036))).toBeLessThan(1e-5)
    expect(p!.usualReal).toHaveLength(H)
    for (let t = 0; t < 10; t++) expect(p!.usualReal[t], `sim year ${t}`).toBe(0)
    for (let t = 10; t <= 28; t++) close(p!.usualReal[t]!, YEARLY / oracleDeflator(2026 + t), `sim year ${t}`)
    expect(Math.abs(p!.usualReal[29]! - (YEARLY + 1.582572) / oracleDeflator(2055))).toBeLessThan(1e-5)
    for (let t = 30; t < H; t++) expect(p!.usualReal[t], `sim year ${t}`).toBe(0)
    // What is owed at the end of 2036, after 132 of 360 payments, by the closed form, and in 2055 nothing.
    const owedAfter = (n: number): number => 300_000 * 1.005 ** n - (1_798.65 * (1.005 ** n - 1)) / 0.005
    expect(Math.abs(p!.owedReal[10]! - owedAfter(132) / oracleDeflator(2036))).toBeLessThan(1e-4)
    expect([p!.owedReal[9], p!.owedReal[29], p!.creditReal[9], p!.creditReal[10]]).toEqual([0, 0, 0, 1])
    // $1 more paid at the end of 2036 has saved two years of interest by the end of 2038: 1.005^24, over two years of prices.
    close(p!.creditReal[12]!, 1.005 ** 24 / 1.024 ** 2, 'the credit two years on')
  })

  it('a part paid ends the loan when the balance it leaves is paid: the engine’s payments against the walk’s own from that balance', () => {
    // $100,000 more at the end of 2036: the rest is walked month by month from January 2037, apart from the engine's sum.
    const p = loansPaidEarlyFor(early(2036), H, 0).loansPaidEarly![0]!
    let owed = 300_000
    for (let m = 0; m < 132; m++) owed = owed * 1.005 - 1_798.65
    owed -= 100_000
    for (let t = 11; t < H; t++) {
      let paid = 0
      for (let m = 0; m < 12 && owed > 0; m++) {
        const pay = Math.min(1_798.65, owed * 1.005)
        owed = owed * 1.005 - pay
        paid += pay
      }
      const engine = Math.max(0, p.usualReal[t]! - Math.max(0, (100_000 / oracleDeflator(2036)) * p.creditReal[t]! - p.owedReal[t]!))
      // The last year alone differs, by the interest on the months it stops early: under 3% of a year's payments.
      expect(Math.abs(engine - paid / oracleDeflator(2026 + t)), `${2026 + t}`).toBeLessThan(paid > 0 && owed <= 0 ? 0.03 * YEARLY : 0.02)
    }
    expect(owed).toBe(0)
  })

  it('a home sale that pays it: the year charges the loan’s own twelve payments, and the entry says a sale pays it', () => {
    const sale = { id: 's', kind: 'homeSale' as const, name: 'Selling the house', year: 2036, amountReal: 400_000, soldForReal: 700_000, paidDollars: 300_000, mainHome: true }
    const [p] = loansPaidEarlyFor({ ...early(2036), oneTimeInflows: [sale] }, H, 0).loansPaidEarly!
    expect(p!.bySale).toBe(true)
    close(p!.chargedReal, YEARLY / oracleDeflator(2036), 'the year’s own payments')
  })

  it('no entry: no early payoff, one behind the plan’s first year, one past the run', () => {
    expect(loansPaidEarlyFor(MORTGAGE, H, 0)).toEqual({})
    expect(loansPaidEarlyFor({ ...early(2030), startCalendarYear: 2031 }, H, 0)).toEqual({})
    expect(loansPaidEarlyFor(early(2036), 10, 0)).toEqual({})
  })

  it('a plan with no style carries no key in its own run, and its year table does, in the table’s own price frame', () => {
    const d = early(2036)
    expect('loansPaidEarly' in buildSpineParams(d)!).toBe(false)
    for (const inflationShift of [undefined, 0.01]) {
      const base = buildTableBase(d, undefined, 'entered', inflationShift === undefined ? undefined : ({ inflationShift } as never))
      if (base.kind !== 'run') throw new Error(base.reason)
      const params = inflationShift === undefined ? base.params : { ...base.params, inflationShift }
      const { views } = tableRequestsOn(d, { ...base, params }, d)
      if (views.steady.kind !== 'run') throw new Error('[test setup] a steady table')
      const p = views.steady.request.params
      expect(p.loansPaidEarly![0]!.chargedReal, 'what the run charges that year').toBe(p.loanPaymentsReal![10])
      close(p.loansPaidEarly![0]!.usualReal[9 + 2]!, YEARLY / oracleDeflator(2037, inflationShift ?? 0), 'the year after')
    }
  })
})
