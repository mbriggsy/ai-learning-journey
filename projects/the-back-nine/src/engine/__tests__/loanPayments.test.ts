/**
 * Gap 4's U6 and U12: a loan's payments charged in every year they run (R7, R8; KTD8;
 * `docs/plans/features/spending-line-repeat-and-rate-build-spec.md`).
 *
 * The engine is handed one series by sim year, `loanPaymentsReal` (intake builds it: each loan's schedule in its own
 * dollars, divided by the one price index; `src/intake/__tests__/loanPaymentsReal.test.ts`). A year the run draws for
 * adds it to the essentials as a sticky cost, on the full track and the floor track alike, never scaled by the survivor
 * share (a death never shrinks a loan). A clamped working year with W carries it on the pay check's terms as its own
 * line beside W (U12; the check's arithmetic is pinned in `workingYearCheck.test.ts`), and a clamped year with no W
 * charges none of it. The year-by-year table's row carries it as `loanPayments`, inside the row's `spending`, only in a
 * year a loan was charged.
 *
 * ORACLES: the series values are typed by hand; every expected dollar is the arithmetic in its comment (DND 012).
 */
import { describe, it, expect } from 'vitest'
import { cashTermsForYear, personOffsetsFor, simulate, steadyFuture, validateParams } from '@engine/simulate'
import { earningsTestSchedule } from '@engine/earningsTest'
import type { PersonOffsets } from '@engine/benefitYear'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import type { CompiledBudget, MarketAssumptions, OverlayParams, PersonInputs, SimulationParams } from '@shared/model'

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

const market: MarketAssumptions = {
  stock: { mean: 0, stdDev: 0 },
  bond: { mean: 0, stdDev: 0 },
  inflation: { mean: 0, stdDev: 0 },
  stockBondCorrelation: 0,
  space: 'simple',
  returnsAreReal: true,
}

/** A loan of $12,000 a year in years 0 to 9 and $6,000 in year 10, then nothing (hand-typed real dollars). */
const LOAN: readonly number[] = Array.from({ length: H }, (_, t) => (t < 10 ? 12_000 : t === 10 ? 6_000 : 0))

const paramsWith = (over: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 1_000_000,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: [retiree(), retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market,
  paths: 10,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  loanPaymentsReal: LOAN,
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

const ALIVE = [50, 50]
const FIRST_GONE_AT_3 = [3, 50]
const flat = (v: number): number[] => new Array<number>(H).fill(v)

/** A worker of 60 stopping at 64 (sim years 0 to 3 are working years) beside a retired spouse of 68. */
const WORKER = retiree({ currentAge: 60, birthYear: 1966, retirementAge: 64, earnedIncomeReal: 90_000, socialSecurityClaimAge: 67 })
const SPOUSE = retiree({ sex: 'female', currentAge: 68, birthYear: 1958 })
/** The accumulation construct (the §7 clamp's key), with W where given. The cash terms read no tax field. */
const workingOverlay = (W?: number): OverlayParams =>
  ({
    taxEnabled: false,
    rmdEnabled: false,
    startCalendarYear: 2026,
    buckets: { taxable: 1_000_000, pretax: 0, roth: 0 },
    filing: 'mfj',
    accumulation: { contributionsByPerson: [{}, {}], ...(W !== undefined ? { workingYearCostReal: W } : {}) },
  }) as unknown as OverlayParams
/** A W run's cash terms: W needs the path's earnings-test schedule (here neither member has a benefit to test). */
const wTermsAt = (t: number, params: SimulationParams, deaths: readonly number[] = ALIVE) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  const schedule = earningsTestSchedule({ people: params.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H, priceShift: 0, startCalendarYear: 2026, pretaxPremium: undefined })
  return cashTermsForYear(t, params, offsets, deaths, higherClaimOffset, schedule)
}

describe('a retired year charges the loan (gap 4’s U6, KTD8)', () => {
  it('adds the year’s payment to the full spend and the essentials alike, and the portfolio funds it', () => {
    const params = paramsWith()
    const cash = cashTermsForYear(4, params, offsetsOf(params.people), ALIVE, 0)
    // $40,000 of spending + $12,000 of loan = $52,000 on both tracks; no income, so the portfolio funds all of it.
    expect([cash.spendingReal, cash.essentialsSpendingReal, cash.loanReal, cash.net, cash.netFloor]).toEqual([52_000, 52_000, 12_000, 52_000, 52_000])
  })

  it('charges each year its own entry: year 10’s $6,000, and nothing once it is paid off', () => {
    const params = paramsWith()
    const o = offsetsOf(params.people)
    expect(cashTermsForYear(10, params, o, ALIVE, 0).spendingReal).toBe(46_000)
    expect(cashTermsForYear(11, params, o, ALIVE, 0).spendingReal).toBe(40_000)
    expect(cashTermsForYear(11, params, o, ALIVE, 0).loanReal).toBe(0)
  })

  it('AE5: a survivor year charges the same payment as a both-alive year; only the spending scales', () => {
    const params = paramsWith()
    const o = offsetsOf(params.people)
    const both = cashTermsForYear(5, params, o, ALIVE, 0)
    const survivor = cashTermsForYear(5, params, o, FIRST_GONE_AT_3, 0)
    expect(survivor.loanReal).toBe(both.loanReal)
    // Both alive: 40,000 + 12,000. Survivor: 0.75 × 40,000 + 12,000 = 30,000 + 12,000 = 42,000 (never 0.75 × 52,000).
    expect([both.spendingReal, survivor.spendingReal]).toEqual([52_000, 42_000])
  })

  it('on a budget, the payment joins the essentials outside the survivor share, on both tracks', () => {
    // Sticky 10, scalable essentials 20, discretionary 8, loan 12_000 in year 5; survivor r 0.75.
    const budget: CompiledBudget = { sticky: flat(10), scalableEssentials: flat(20), discretionary: flat(8) }
    const params = paramsWith({ budget, annualSpendingReal: 38 })
    const survivor = cashTermsForYear(5, params, offsetsOf(params.people), FIRST_GONE_AT_3, 0)
    // Essentials: 10 + 0.75 × 20 + 12,000 = 12,025. Full: 12,025 + 0.75 × 8 = 12,031.
    expect(survivor.essentialsSpendingReal).toBe(12_025)
    expect(survivor.spendingReal).toBe(12_031)
    expect(survivor.netFloor).toBe(12_025)
  })

  it('a clamped working year with no W charges none of it (R8: the household lives on salary, as before; Profile → Family\'s switch to working reaches one, the register\'s Tier 0 W entry owns the remedy)', () => {
    const params = paramsWith({ people: [WORKER, SPOUSE], overlay: workingOverlay() })
    const o = offsetsOf(params.people)
    const working = cashTermsForYear(2, params, o, ALIVE, 0)
    expect(working.workingYearOutside, 'the year is clamped').toBeDefined()
    expect(working.workingYearCheck, 'no W, no pay check to carry it').toBeUndefined()
    expect([working.loanReal, working.spendingReal, working.net]).toEqual([0, 40_000, 0])
    // The first retired year (sim year 4, the worker's 64th) draws for the payment again.
    const retired = cashTermsForYear(4, params, o, ALIVE, 0)
    expect(retired.workingYearOutside, 'the year is not clamped').toBeUndefined()
    expect([retired.loanReal, retired.spendingReal]).toEqual([12_000, 52_000])
  })

  it('absent, the cash terms are the earlier ones exactly (no key, no loan code)', () => {
    const { loanPaymentsReal: _drop, ...without } = paramsWith()
    expect('loanPaymentsReal' in without).toBe(false)
    const cash = cashTermsForYear(4, without, offsetsOf(without.people), ALIVE, 0)
    expect([cash.spendingReal, cash.essentialsSpendingReal, cash.loanReal]).toEqual([40_000, 40_000, 0])
  })
})

describe('a working year with W charges the loan as its own pay-check line (gap 4’s U12, KTD8)', () => {
  it('no loan series: the W year’s check carries no loan key (the absent branch, first)', () => {
    const { loanPaymentsReal: _drop, ...without } = paramsWith({ people: [WORKER, SPOUSE], overlay: workingOverlay(30_000) })
    const working = wTermsAt(2, without)
    expect(working.workingYearCheck, 'a W year carries the check').toBeDefined()
    expect('loanPayments' in working.workingYearCheck!).toBe(false)
    expect(working.loanReal).toBe(0)
  })

  it('a W year whose loan entry is $0 (paid off) carries no loan key either: one OFF shape', () => {
    const series = LOAN.map((x, t) => (t === 2 ? 0 : x))
    const working = wTermsAt(2, paramsWith({ people: [WORKER, SPOUSE], overlay: workingOverlay(30_000), loanPaymentsReal: series }))
    expect('loanPayments' in working.workingYearCheck!).toBe(false)
    expect(working.loanReal).toBe(0)
  })

  it('the year’s $12,000 rides the check beside W, outside both spends (the household lives on salary; the check charges it)', () => {
    const working = wTermsAt(2, paramsWith({ people: [WORKER, SPOUSE], overlay: workingOverlay(30_000) }))
    const check = working.workingYearCheck!
    expect([check.workingYearCost, check.loanPayments]).toEqual([30_000, 12_000])
    // The table reads the year's loan off `loanReal`; the spend the clamp zeroes is untouched: $40,000, net $0.
    expect([working.loanReal, working.spendingReal, working.essentialsSpendingReal, working.net, working.netFloor]).toEqual([12_000, 40_000, 40_000, 0, 0])
  })

  it('a survivor working year charges the loan whole: W_t is 0.75 × $30,000 = $22,500, the loan still $12,000 (R8)', () => {
    // The spouse (member 1) dies in sim year 1; the worker still works in year 2. No budget and no medical figure, so
    // the held share s is 0 and W_t = 0 + 0.75 × 30,000.
    const working = wTermsAt(2, paramsWith({ people: [WORKER, SPOUSE], overlay: workingOverlay(30_000) }), [50, 1])
    expect(working.workingYearCheck!.allAlive).toBe(false)
    expect([working.workingYearCheck!.workingYearCost, working.workingYearCheck!.loanPayments]).toEqual([22_500, 12_000])
  })
})

describe('validateParams holds the series to the horizon, finite and at least $0 (KTD8)', () => {
  it('accepts a full series, zeros included', () => {
    expect(validateParams(paramsWith())).toBeNull()
    expect(validateParams(paramsWith({ loanPaymentsReal: flat(0) }))).toBeNull()
  })

  it('refuses a short series, a hole, NaN, Infinity, a negative and a figure past the dollar domain, naming the year', () => {
    const at = (t: number, v: number): number[] => LOAN.map((x, i) => (i === t ? v : x))
    const holed = [...LOAN]
    delete holed[7]
    const cases: readonly [string, readonly number[], RegExp][] = [
      ['short', LOAN.slice(0, H - 1), /loanPaymentsReal\[29\]/],
      ['hole', holed, /loanPaymentsReal\[7\]/],
      ['NaN', at(3, Number.NaN), /loanPaymentsReal\[3\]/],
      ['Infinity', at(4, Number.POSITIVE_INFINITY), /loanPaymentsReal\[4\]/],
      ['negative', at(5, -1), /loanPaymentsReal\[5\]/],
      ['past the domain', at(6, 1e300), /loanPaymentsReal\[6\]/],
    ]
    for (const [name, series, reason] of cases) expect(validateParams(paramsWith({ loanPaymentsReal: series })), name).toMatch(reason)
  })

  const RULE = { style: 'guardrails', cutBeforeAge: 80, raiseBeforeAge: 80, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: false, startingRate: 'calculated', holdFigureReal: 20_000 } as const
  it('the payoffs inside it: a full series, never above its year, and only beside loan payments and Guardrails', () => {
    const early = LOAN.map((x, i) => (i === 2 ? x : 0))
    const styled = { loanPaymentsReal: LOAN, loanPayoffsReal: early, spendingRule: RULE }
    expect(validateParams(paramsWith(styled))).toBeNull()
    expect(validateParams(paramsWith({ ...styled, loanPayoffsReal: early.map((x, i) => (i === 2 ? x + 1 : 0)) }))).toMatch(/loanPayoffsReal\[2\]/)
    expect(validateParams(paramsWith({ ...styled, loanPayoffsReal: early.slice(0, 5) }))).toMatch(/loanPayoffsReal\[5\]/)
    expect(validateParams(paramsWith({ loanPaymentsReal: LOAN, loanPayoffsReal: early }))).toMatch(/only Guardrails/)
    expect(validateParams({ ...paramsWith(styled), loanPaymentsReal: undefined } as never)).toMatch(/beside loanPaymentsReal/)
  })
})

describe('the year-by-year table carries the payment inside spending (KTD8)', () => {
  /** A seed's table on the steady future: every market score 0, the middle lifespans. */
  const rowsOf = (draft: ScenarioDraft) => {
    const built = buildSpineParams(draft)
    if (built === null) throw new Error('a spine seed')
    const params = { ...built, paths: 1 } // a named future runs one path
    const out = simulate(params, draft.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    return { params, rows: out.distribution.ledgerRows! }
  }

  it('each charged year writes the series’ own figure, its spending includes it, and no row after the payoff carries the key', () => {
    // The mortgage seed with AE4's early payoff in 2036 (sim year 10), inside the steady future's lifetimes (the couple
    // of 66 and 65 outlives year 10 and dies before AE3's own 2055).
    const mortgage = DEV_SEEDS.mortgage
    const { params, rows } = rowsOf({ ...mortgage, loans: [{ ...mortgage.loans![0]!, payoffYear: mortgage.startCalendarYear + 10 }] })
    const series = params.loanPaymentsReal!
    expect(rows.length).toBeGreaterThan(11)
    for (const row of rows) {
      const due = series[row.t] ?? 0
      if (due > 0) {
        expect(row.loanPayments, `t ${row.t}`).toBe(due)
        // Budgetless: the year's spend is the household's figure (or the survivor's share of it) plus the payment.
        const share = row.alive.every(Boolean) ? params.annualSpendingReal : params.annualSpendingReal * params.survivorSpendingRatio
        expect(row.spending, `t ${row.t}`).toBe(share + due)
      } else {
        expect('loanPayments' in row, `t ${row.t}: nothing owed, no key`).toBe(false)
      }
    }
    // Years 0 to 9 pay the payments, year 10 the lump; none after.
    expect(rows.filter((r) => r.loanPayments !== undefined).map((r) => r.t)).toEqual(Array.from({ length: 11 }, (_, t) => t))
    expect(rows[10]!.loanPayments!, 'the lump is far above a year of payments').toBeGreaterThan(10 * rows[9]!.loanPayments!)
  })

  it('a plan with no loans writes no loanPayments key on any row', () => {
    const { rows } = rowsOf(DEV_SEEDS.retired)
    expect(rows.some((r) => 'loanPayments' in r)).toBe(false)
  })
})
