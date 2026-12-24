/**
 * The working-year credit, dark — build 2's U4 (`docs/plans/features/working-year-surplus-build-spec.md`: R8–R11;
 * KTD2–KTD5, KTD12). A run that carries the saved left over S credits each clamped working year in which everyone
 * is alive
 *   credit_t = min(cash_t, grain(cash_t), grain(cash_0 on this path), S)        (skipped at or below 0)
 * to the taxable account at year end: `stepYear`'s contribution argument, the taxable fold after the growth scale,
 * the basis at full value, and both arms of the knife-edge branch. "grain" is the money picture's printed bottom
 * line (`moneyGrain.ts`).
 *
 * Every expected figure is typed here by hand (DND 012), never read back from the engine. The direct-call
 * household is the pay check's one earner (`workingYearCheck.test.ts`): single, 2026, $40,000 of pay, a $6,000
 * pre-tax deferral, no Social Security, no state. By hand (Rev. Proc. 2025-32: deduction $16,100; 10 % to
 * $12,400, 12 % to $50,400; 26 U.S.C. §3101's 6.2 % + 1.45 %): B = 34,000, the tax on the outside income $1,900,
 * payroll $3,060, so
 *   cash = 40,000 − 3,060 − 1,900 − 6,000 − W = 29,040 − W          in 2026.
 * 2027 has its own printed table (Rev. Proc. 2026-35: deduction $16,600, 10 % to $12,800), worth 1 ÷ 1.0241 of that in 2026
 * dollars, a little more than 2026's; after it each keeps 0.9972 of the year before's value. So the same pay owes $1,884.90
 * in 2027 and $1,891.05 in 2028, and the cash is 29,055.10 − W, then 29,048.95 − W (`cashBeforeW`).
 * With net 0, no Social Security and no healthcare, a credited year draws nothing (gross $0), so each year's
 * growth is the shared factor w·(1 + r_s) + (1 − w)·(1 + r_b) on every bucket.
 */
import { describe, it, expect } from 'vitest'
import { simulate, ENGINE_MAX_DOLLAR, type SimOutput } from '@engine/simulate'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, runDateSearch } from '@engine/dateSearch'
import {
  runTaxAwareDecumulation,
  type TaxOverlayConfig,
  type TaxYearInputs,
  type WorkingYearCheckTerms,
  type WorkingYearProbe,
} from '@engine/taxOverlay'
import { totalAcrossBuckets, type AccountBuckets } from '@engine/sequencing'
import { workingYearBottomLine, workingYearCredit } from '@engine/moneyGrain'
import { validationMarket } from '@engine/reference/methodology'
import { medicareCostTrend } from '@engine/constants'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput } from '@intake/intakeMap'
import { workingYearTypedBelowWindow } from '@intake/workingYearLeftOver'
import { writeConfirmedWorkingYearCost } from '@intake/workingYearQuote'
import type { ScenarioDraft } from '@store/memoryModel'
import { TYPED_BELOW_WITNESSES, type TypedBelowWitness } from '../../intake/__tests__/typedBelowWitnesses'
import type { CompiledBudget, DrawdownPolicy, PersonInputs, SimulationParams } from '@shared/model'

const flat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
/** A printed tax figure in 2026 dollars, `t` years after 2026, by hand: 2026's own in 2026; from 2027 the 2027 table's (Rev.
 *  Proc. 2026-35), brought back one year of prices (the Trustees' 2.41 %) and keeping 0.9972 of the year before's value. */
const law = (printed2026: number, printed2027: number, t: number): number => (t === 0 ? printed2026 : (printed2027 / 1.0241) * 0.9972 ** (t - 1))
/** The one earner's cash before W, `t` years after 2026, by hand: the tax on B = 34,000 is 10 % of that year's first band
 *  and 12 % of the rest past that year's deduction. */
const cashBeforeW = (t: number): number => {
  const firstBand = law(12_400, 12_800, t)
  return 40_000 - 3_060 - (0.1 * firstBand + 0.12 * (34_000 - law(16_100, 16_600, t) - firstBand)) - 6_000
}
const dist = (o: SimOutput) => {
  if (o.indeterminate) throw new Error(`unexpected indeterminate: ${o.reason}`)
  if (o.infeasible) throw new Error(`unexpected infeasible: ${o.reason}`)
  return o.distribution
}

// ===========================================================================
// THE DIRECT-CALL HARNESS — runTaxAwareDecumulation with a hand-built check stream.
// ===========================================================================
/** The yearly yield build's commit A (KTD1): at each funded year's end the taxable basis is divided by the price rise
 *  into the next year. Every year these runs reach (2026 → 2029) sits inside the Trustees' printed table, so each step
 *  is 1 + the near-term average, typed from the table's own rate, never the engine's step. A basis the household paid
 *  in 2026 dollars is worth that over P in 2027's, over P² in 2028's. */
const P = 1 + medicareCostTrend.value.cpiNearTermAvg
const CONFIG: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'single', owner: { birthYear: 1976 } } }
const OUTSIDE = { ordinaryBase: 34_000, investmentIncome: 0, ordinaryBaseInvestment: 0 }
const DEPOSIT = { taxableByPerson: [0], pretaxByPerson: [6_000], rothByPerson: [0], hsaByPerson: [0] }
/** The same $6,000 split half into taxable (build 2's whole-file review, round 1, F5): a taxable deposit beside the
 *  credit, which no other arm puts there. The check's terms stay hand-fed (`ownDeposits` 6,000), so the cash is still
 *  29,040 − W. */
const SPLIT = { taxableByPerson: [3_000], pretaxByPerson: [3_000], rothByPerson: [0], hsaByPerson: [0] }
const terms = (W: number, allAlive = true, loan?: number, care?: number): WorkingYearCheckTerms => ({
  wagesByPerson: [40_000],
  ongoingGross: 0,
  ownDeposits: 6_000,
  workingYearCost: W,
  ...(loan !== undefined ? { loanPayments: loan } : {}),
  ...(care !== undefined ? { careCost: care } : {}),
  ongoingTaxable: 0,
  investmentIncome: 0,
  allAlive,
})
interface Plan {
  /** W in each checked year (years 0..n − 1); `after` unchecked years follow. */
  readonly Ws: readonly number[]
  /** Gap 4's U12: each checked year's loan line (absent where undefined). */
  readonly loans?: readonly (number | undefined)[]
  /** Build 1: each year's long-term care line. */
  readonly cares?: readonly (number | undefined)[]
  readonly after?: number
  readonly saved?: number
  readonly allAlive?: readonly boolean[]
  readonly basis?: number
  readonly deposits?: boolean
  /** Each checked year's deposits by bucket ({@link DEPOSIT} where absent). */
  readonly deposit?: typeof DEPOSIT
  readonly probe?: WorkingYearProbe
}
const inputsOf = (p: Plan): TaxYearInputs => {
  const after = p.after ?? 0
  return {
    contributions: p.deposits === false ? [] : p.Ws.map(() => p.deposit ?? DEPOSIT),
    bridgeYearMask: [...p.Ws.map(() => true), ...flat(after, 0).map(() => false)],
    workingYearOutsideIncome: p.Ws.map(() => OUTSIDE),
    workingYearCheck: p.Ws.map((W, t) => terms(W, p.allAlive?.[t] ?? true, p.loans?.[t], p.cares?.[t])),
    ...(p.basis !== undefined ? { initialTaxableBasis: p.basis } : {}),
    ...(p.saved !== undefined ? { workingYearLeftOverSavedReal: p.saved } : {}),
    ...(p.probe !== undefined ? { _workingYearProbe: p.probe } : {}),
  }
}
interface Market {
  readonly buckets: AccountBuckets
  readonly stock: readonly number[]
  readonly bond: readonly number[]
  readonly net: readonly number[]
  readonly policy?: DrawdownPolicy
  readonly w?: number
}
const run = (m: Market, p: Plan) =>
  runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, m.w ?? 0.5, m.policy ?? 'pre-tax-first', CONFIG, inputsOf(p))
/** The credits the year loop composed, in call order (the probe-only callback, before any depletion forfeit). */
const creditsOf = (m: Market, p: Plan): number[] => {
  const credits: number[] = []
  run(m, { ...p, probe: { creditComposed: (_t, c) => credits.push(c) } })
  return credits
}
/** One year at +5 % stocks / +2 % bonds and w = 0.5: every bucket grows by 1.035. */
const ONE_YEAR = { stock: [0.05], bond: [0.02], net: [0] }

describe('R8–R9 on a direct overlay call: where the credit lands, and how much', () => {
  it('DESTINATION (KTD3): into an EMPTY taxable bucket — taxable and basis take exactly the credit; pre-tax, Roth and HSA move by 0', () => {
    // W = $25,000 ⇒ cash 4,040; S = 10,000 ⇒ credit 4,040. Without: pre-tax 500,000 × 1.035 + 6,000 = 523,500;
    // Roth 50,000 × 1.035 = 51,750; taxable 0; terminal 550,000 × 1.035 + 6,000 = 575,250. With: taxable
    // 4,040, basis 4,040, terminal 579,290. A credit folded BEFORE the scale would read 4,040 × 1.035 =
    // 4,181.40; a scale that included it would move pre-tax and Roth. The basis then takes the year's price step:
    // 4,040 ÷ P in 2027's prices (commit A).
    const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 50_000 } }
    const without = run(m, { Ws: [25_000] })
    const got = run(m, { Ws: [25_000], saved: 10_000 })
    expect(without.finalBuckets.taxable).toBeCloseTo(0, 9)
    expect(got.finalBuckets.taxable).toBeCloseTo(4_040, 6)
    expect(got.finalTaxableBasis).toBeCloseTo(4_040 / P, 6)
    expect(got.finalBuckets.pretax).toBeCloseTo(523_500, 6)
    expect(got.finalBuckets.roth).toBeCloseTo(51_750, 6)
    expect(got.finalBuckets.pretax - without.finalBuckets.pretax).toBe(0)
    expect(got.finalBuckets.roth - without.finalBuckets.roth).toBe(0)
    expect((got.finalBuckets.hsa ?? 0) - (without.finalBuckets.hsa ?? 0)).toBe(0)
    expect(got.finalTaxableBasis - without.finalTaxableBasis).toBeCloseTo(4_040 / P, 6)
    expect(without.terminalReal).toBeCloseTo(575_250, 6)
    expect(got.terminalReal).toBeCloseTo(579_290, 6)
    expect(Math.abs(totalAcrossBuckets(got.finalBuckets) - got.terminalReal)).toBeLessThan(1e-6)
  })

  it('DESTINATION into an OPEN taxable bucket: $100,000 at basis $60,000 ends $107,540 at basis $64,040, which is $64,040 ÷ P in the next year’s prices', () => {
    // Taxable 100,000 × 1.035 + 4,040 = 107,540; basis 60,000 + 4,040 (growth never touches basis), then the year's
    // price step (commit A): 64,040 ÷ P; without the credit 60,000 ÷ P. Pre-tax
    // 400,000 × 1.035 + 6,000 = 420,000 and Roth 51,750, both unmoved by the credit.
    const m = { ...ONE_YEAR, buckets: { taxable: 100_000, pretax: 400_000, roth: 50_000 } }
    const without = run(m, { Ws: [25_000], basis: 60_000 })
    const got = run(m, { Ws: [25_000], basis: 60_000, saved: 10_000 })
    expect(got.finalBuckets.taxable).toBeCloseTo(107_540, 6)
    expect(got.finalTaxableBasis).toBeCloseTo(64_040 / P, 6)
    expect(got.finalBuckets.pretax).toBeCloseTo(420_000, 6)
    expect(got.finalBuckets.pretax - without.finalBuckets.pretax).toBe(0)
    expect(got.finalBuckets.roth - without.finalBuckets.roth).toBe(0)
    expect(without.finalTaxableBasis).toBeCloseTo(60_000 / P, 6)
  })

  it('DESTINATION into an OPEN taxable bucket BESIDE A TAXABLE DEPOSIT: the credited fold keeps the deposit — $110,540 at basis $67,040 ÷ P', () => {
    // F5: taxable 100,000 × 1.035 + 3,000 deposit + 4,040 credit = 110,540 (without the credit 106,500; a credited fold
    // that drops the deposit reads 107,540); pre-tax 400,000 × 1.035 + 3,000 = 417,000; basis 60,000 + 3,000 + 4,040 =
    // 67,040, then the year's price step.
    const m = { ...ONE_YEAR, buckets: { taxable: 100_000, pretax: 400_000, roth: 50_000 } }
    const without = run(m, { Ws: [25_000], basis: 60_000, deposit: SPLIT })
    const got = run(m, { Ws: [25_000], basis: 60_000, deposit: SPLIT, saved: 10_000 })
    expect(without.finalBuckets.taxable).toBeCloseTo(106_500, 6)
    expect(got.finalBuckets.taxable).toBeCloseTo(110_540, 6)
    expect(got.finalBuckets.pretax).toBeCloseTo(417_000, 6)
    expect(got.finalTaxableBasis).toBeCloseTo(67_040 / P, 6)
    expect(Math.abs(totalAcrossBuckets(got.finalBuckets) - got.terminalReal)).toBeLessThan(1e-6)
  })

  it('BASIS THROUGH A DRAW: year 1 draws $2,000 from taxable, and the credited basis falls pro rata, each year’s end taking its price step', () => {
    // Year 0 (checked, +5 % / +2 %): taxable 10,000 × 1.035 + 4,040 = 14,390, basis 5,000 + 4,040 = 9,040, then the
    // step into 2027: 9,040 ÷ P. Year 1 (unchecked, 0 % / 0 %, net $2,000, taxable-first): the gain realized is
    // 2,000 × (1 − (9,040 ÷ P) / 14,390), about $784, under the standard deduction, so the tax is $0 and the draw is
    // $2,000; basis (9,040 ÷ P) × 12,390 / 14,390, then the step into 2028: 9,040 × 12,390 / 14,390 ÷ P²
    // (7,783.5719… ÷ P², where it read 7,783.5719… before commit A); taxable 12,390.
    const m: Market = { buckets: { taxable: 10_000, pretax: 500_000, roth: 0 }, stock: [0.05, 0], bond: [0.02, 0], net: [0, 2_000], policy: 'taxable-first' }
    const got = run(m, { Ws: [25_000], after: 1, basis: 5_000, saved: 10_000 })
    expect(got.finalTaxableBasis).toBeCloseTo((9_040 * 12_390) / 14_390 / (P * P), 6)
    expect(got.finalBuckets.taxable).toBeCloseTo(12_390, 6)
  })

  it('TAXABLE PROJECTION: on a path that never draws taxable, taxable moves by the credits grown and basis by their sum, each year’s end stepped', () => {
    // W 25,000 / 20,000 / 24,900 ⇒ cash 4,040 / 9,055.10 / 4,148.95; S = 20,000, year 0's 4,040 caps all three.
    // Growth 1.035, then 0.5 × 1.10 + 0.5 × 1.00 = 1.05, then 1.00. Taxable: 4,040 × 1.05 × 1.00 + 4,040 × 1.00
    // + 4,040 = 12,322. Basis: each credit at full value, then every later year-end step (commit A):
    // 4,040 ÷ P³ + 4,040 ÷ P² + 4,040 ÷ P (3 × 4,040 = 12,120 before commit A).
    const m: Market = { buckets: { taxable: 0, pretax: 500_000, roth: 0 }, stock: [0.05, 0.1, 0], bond: [0.02, 0, 0], net: [0, 0, 0] }
    const without = run(m, { Ws: [25_000, 20_000, 24_900] })
    const got = run(m, { Ws: [25_000, 20_000, 24_900], saved: 20_000 })
    expect(got.finalBuckets.taxable - without.finalBuckets.taxable).toBeCloseTo(12_322, 6)
    expect(got.finalTaxableBasis - without.finalTaxableBasis).toBeCloseTo(4_040 / P ** 3 + 4_040 / P ** 2 + 4_040 / P, 6)
    expect(got.finalBuckets.pretax - without.finalBuckets.pretax).toBe(0)
  })

  // W 25,000 / 20,000 / 27,404 ⇒ cash 4,040 / 9,055.10 / 1,644.95; year 0's printed figure is 4,040.
  const THREE: Market = { buckets: { taxable: 0, pretax: 500_000, roth: 0 }, stock: [0.05, 0.05, 0.05], bond: [0.02, 0.02, 0.02], net: [0, 0, 0] }
  const WS = [25_000, 20_000, 27_404]

  it('THE CAP BINDS: S = $3,000 credits 3,000 where the cash is above it, and the cash on the printed grain (1,644) where it is below', () => {
    expect(creditsOf(THREE, { Ws: WS, saved: 3_000 })).toEqual([3_000, 3_000, 1_644])
  })

  it('LIVE BELOW STORED: S = $6,000 above the run’s own year-0 figure credits at most that figure ($4,040) in every year', () => {
    const credits = creditsOf(THREE, { Ws: WS, saved: 6_000 })
    expect(credits[0]).toBeCloseTo(4_040, 6)
    expect(credits.slice(1)).toEqual([4_040, 1_644])
  })

  it('YEAR 0’S FIGURE IS ITS PRINT (KTD4): a year-0 cash of $1,644.95 caps every later year at the $1,644 it prints, never the float', () => {
    // W 27,395.05 / 20,000 / 25,000 ⇒ cash 1,644.95 (prints $1,644) / 9,055.10 / 4,048.95; S = 6,000 sits above all of
    // year 0. By R8 every year credits min(cash, its print, 1,644, 6,000) = 1,644. A cap read off year 0's raw
    // cash would credit 1,644.95 in years 1 and 2: above the figure the household was shown (the Phase A review).
    expect(creditsOf(THREE, { Ws: [27_395.05, 20_000, 25_000], saved: 6_000 })).toEqual([1_644, 1_644, 1_644])
  })

  // A CREDITED year that also draws taxable: nothing in the year's own gross-up reads the credit, and the credit's
  // basis joins after the year's pro-rata reduction (the Phase A review: no test had a credited year that drew).
  // Year 0 is checked with W = 25,000 (cash 4,040; S = 10,000 credits 4,040), taxable-first, one year at 1.035.
  const DRAWS = (net: number): Market => ({ ...ONE_YEAR, net: [net], buckets: { taxable: 100_000, pretax: 400_000, roth: 0 }, policy: 'taxable-first' })
  const grossOf = (m: Market, p: Plan): number => {
    const gross: number[] = []
    run(m, { ...p, probe: { checkDrawn: (_t, d) => gross.push(d.grossWithdrawal) } })
    return gross[0]!
  }

  it('SAME-YEAR DRAW, TAXED: a credited year drawing $60,000 of pure gain grosses up exactly as without the figure — $65,020.59', () => {
    // Basis $0, so every dollar drawn is a long-term gain. By hand (Rev. Proc. 2025-32, single 2026: deduction
    // $16,100, the 0 % gains rate to $49,450 of taxable income, then 15 %): the ordinary base is 34,000 − 16,100
    // = 17,900, so the gross G solves G = 60,000 + 0.15 × (17,900 + G − 49,450): 0.85 G = 55,267.50, G =
    // 65,020.5882…. A gross-up that read the credit's basis would shelter part of the gain and draw less (rosy).
    const without = grossOf(DRAWS(60_000), { Ws: [25_000], basis: 0 })
    const got = grossOf(DRAWS(60_000), { Ws: [25_000], basis: 0, saved: 10_000 })
    expect(got).toBeCloseTo(65_020.5882, 4)
    expect(Object.is(got, without)).toBe(true)
  })

  it('SAME-YEAR DRAW, BASIS: a credited year drawing $20,000 from $100,000 at basis $50,000 ends at basis $44,040 (÷ P into the next year) and taxable $86,840', () => {
    // The gain realized is 20,000 × (1 − 50,000 / 100,000) = 10,000, and 17,900 + 10,000 sits under the 0 % line,
    // so the draw is $20,000 untaxed. Basis: 50,000 × (1 − 20,000 / 100,000) + 4,040 = 44,040 — the reduction's
    // denominator is the draw-time balance, and the credit joins after it at full value; the year's price step then
    // takes the whole of it, 44,040 ÷ P (commit A). Taxable: (100,000 −
    // 20,000) × 1.035 + 4,040 = 86,840. Without the figure: 40,000 and 82,800.
    const without = run(DRAWS(20_000), { Ws: [25_000], basis: 50_000 })
    const got = run(DRAWS(20_000), { Ws: [25_000], basis: 50_000, saved: 10_000 })
    expect(grossOf(DRAWS(20_000), { Ws: [25_000], basis: 50_000, saved: 10_000 })).toBeCloseTo(20_000, 6)
    expect(got.finalTaxableBasis).toBeCloseTo(44_040 / P, 6)
    expect(got.finalBuckets.taxable).toBeCloseTo(86_840, 6)
    expect(without.finalTaxableBasis).toBeCloseTo(40_000 / P, 6)
    expect(without.finalBuckets.taxable).toBeCloseTo(82_800, 6)
    expect(got.finalBuckets.pretax - without.finalBuckets.pretax).toBe(0)
  })

  it('THE GRAIN: a cash of $1,644.996 credits 1,644.996, never the 1,645 it prints; a cash of 40¢ credits nothing', () => {
    // W = 27,395.004 ⇒ cash 1,644.996, which prints $1,645 (164,499.6 cents rounds to 164,500): R8's min with the
    // raw cash keeps the credit at the float.
    const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 0 } }
    const [credit] = creditsOf(m, { Ws: [27_395.004], saved: 10_000 })
    expect(credit).toBeCloseTo(1_644.996, 9)
    expect(credit).toBeLessThan(1_645)
    // W = 29,039.60 ⇒ cash 0.40, which prints $0: nothing is credited, and the run is the run without the figure.
    expect(creditsOf(m, { Ws: [29_039.6], saved: 10_000 })).toEqual([0])
    expect(run(m, { Ws: [29_039.6], saved: 10_000 })).toEqual(run(m, { Ws: [29_039.6] }))
  })

  it('A LOAN (gap 4’s U12): the credit never counts money paid to the lender — a $3,000 loan line leaves cash 1,040 and credits 1,040, and year 0’s print caps a later loan-free year', () => {
    // W = 25,000 ⇒ cash 4,040 before the loan; with a $3,000 loan line, 4,040 − 3,000 = 1,040, which prints $1,040. S =
    // 10,000 credits min(1,040, 1,040, 1,040, 10,000) = 1,040 — never the 4,040 the year has before the lender is paid.
    // Year 1 has no loan (cash 4,055.10), but year 0's print, $1,040, caps it.
    const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 0 } }
    expect(creditsOf(m, { Ws: [25_000], saved: 10_000 })[0], 'the control, no loan').toBeCloseTo(4_040, 6)
    expect(creditsOf(m, { Ws: [25_000], loans: [3_000], saved: 10_000 })[0]).toBeCloseTo(1_040, 6)
    const two: Market = { buckets: { taxable: 0, pretax: 500_000, roth: 0 }, stock: [0.05, 0.05], bond: [0.02, 0.02], net: [0, 0] }
    expect(creditsOf(two, { Ws: [25_000, 25_000], loans: [3_000, undefined], saved: 10_000 }).map((c) => Math.round(c * 100))).toEqual([104_000, 104_000])
  })

  it('A LOAN, THE BACKSTOP: a present loan line is finite and above $0 (a NaN would zero the shortfall; a $0 is a second OFF shape)', () => {
    const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 0 } }
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -1, 0]) {
      expect(() => run(m, { Ws: [25_000], loans: [bad] }), String(bad)).toThrow(/workingYearCheck entries/)
    }
    expect(() => run(m, { Ws: [25_000], loans: [0.01] }), 'a cent is a loan').not.toThrow()
  })

  it('LONG-TERM CARE, THE BACKSTOP: a present care line is finite and above $0, the loan line’s rule', () => {
    const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 0 } }
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -1, 0]) {
      expect(() => run(m, { Ws: [25_000], cares: [bad] }), String(bad)).toThrow(/workingYearCheck entries/)
    }
    expect(() => run(m, { Ws: [25_000], cares: [0.01] }), 'a cent is a care cost').not.toThrow()
  })

  it('SURVIVOR (KTD5): a year whose terms say not everyone is alive credits 0, and such a run is the run without the figure', () => {
    const two: Market = { buckets: { taxable: 0, pretax: 500_000, roth: 0 }, stock: [0.05, 0.05], bond: [0.02, 0.02], net: [0, 0] }
    const credits = creditsOf(two, { Ws: [25_000, 25_000], allAlive: [true, false], saved: 10_000 })
    expect(credits[0]).toBeCloseTo(4_040, 6)
    expect(credits[1]).toBe(0)
    const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 0 } }
    expect(run(m, { Ws: [25_000], allAlive: [false], saved: 10_000 })).toEqual(run(m, { Ws: [25_000], allAlive: [false] }))
  })

  it('THE SURVIVOR PART’S TRIPWIRE: the rule credits 0 in a year someone is dead, whatever the positive cash (the typed-below line’s survivor part’s X rests on it)', () => {
    // The typed-below line's survivor part (`docs/plans/features/typed-below-survivor-path-build-spec.md`, KTD4, U5; its
    // form the walk-8 form council's KD7) bounds how much less is in savings at the spending in a survivor working year by
    // X, the difference of the two survivor charges, and nothing more, ONLY because a death credits nothing on either
    // answer. The presence companion (insight 029): with everyone alive the same call credits the cash, so each 0 below
    // is the death's alone.
    expect(workingYearCredit(4_040, 16_985, 10_000, true), 'alive, the same cash credits').toBe(4_040)
    for (const cash of [0.01, 4_040, 16_985, 1e9]) {
      expect(
        workingYearCredit(cash, 16_985, 10_000, false),
        `a survivor year with cash ${cash} credits 0: the typed-below survivor part's bound (X, \`TypedBelowSurvivor.most\`) rests on a death crediting nothing — any rule that credits a survivor year must change the survivor part's words and X with it (docs/landmines.md)`,
      ).toBe(0)
    }
  })

  it('SHORT YEAR: a year short $5,944.90 draws its shortfall exactly as without the figure and credits nothing; a short year 0 credits nothing ever', () => {
    const two: Market = { buckets: { taxable: 0, pretax: 500_000, roth: 0 }, stock: [0.05, 0.05], bond: [0.02, 0.02], net: [0, 0] }
    const drawnOf = (saved?: number) => {
      const drawn: { t: number; shortfall: number; fundingNet: number; grossWithdrawal: number }[] = []
      const credits: number[] = []
      run(two, { Ws: [25_000, 35_000], ...(saved !== undefined ? { saved } : {}), probe: { checkDrawn: (t, d) => drawn.push({ t, ...d }), creditComposed: (_t, c) => credits.push(c) } })
      return { drawn, credits }
    }
    const withFigure = drawnOf(10_000)
    const without = drawnOf()
    const y1 = withFigure.drawn.find((d) => d.t === 1)!
    const y1Without = without.drawn.find((d) => d.t === 1)!
    // Year 1 (2027) at W = 35,000: cash 29,055.098135 − 35,000 = −5,944.901865.
    expect(35_000 - cashBeforeW(1), 'the hand figure').toBeCloseTo(5_944.901865, 6)
    expect(y1.shortfall).toBeCloseTo(5_944.901865, 6)
    expect(Object.is(y1.shortfall, y1Without.shortfall)).toBe(true)
    expect(Object.is(y1.fundingNet, y1Without.fundingNet)).toBe(true)
    expect(Object.is(y1.grossWithdrawal, y1Without.grossWithdrawal)).toBe(true)
    expect(withFigure.credits[1]).toBe(0)
    // Short in year 0 (cash −5,960 prints "Short $5,960"): its own figure caps every year below $1.
    expect(run(two, { Ws: [35_000, 25_000], saved: 10_000 })).toEqual(run(two, { Ws: [35_000, 25_000] }))
  })

  it('DEPLETED YEAR: a year that depletes forfeits its credit — the run ends as the run without the figure, though the credit was composed', () => {
    // A direct caller's $5,000 need on a $1,000 pool: year 0 depletes. The credit (4,040) is composed first.
    const m: Market = { buckets: { taxable: 0, pretax: 1_000, roth: 0 }, stock: [0.05], bond: [0.02], net: [5_000] }
    const credits = creditsOf(m, { Ws: [25_000], saved: 10_000 })
    expect(credits[0]).toBeCloseTo(4_040, 6)
    const got = run(m, { Ws: [25_000], saved: 10_000 })
    expect(got.depletionYear).toBe(0)
    expect(got.terminalReal).toBe(0)
    expect(got).toEqual(run(m, { Ws: [25_000] }))
  })

  describe('THE KNIFE-EDGE (KTD3, site 4): the post-draw ledger reads 0 while stepYear’s state stays positive', () => {
    // The plant: a Roth-only pool T and a stock weight w where w·T + (1 − w)·T lands one float step ABOVE T (the
    // state the overlay builds, `{ stock: w·T, bond: (1 − w)·T }`), with a need of exactly T. The draw takes the
    // whole ledger (T − T = 0, the knife-edge branch) while stepYear sees a positive remainder, so it credits
    // the year's inflow into the state and the branch must build fresh buckets holding it.
    let plant: { T: number; w: number } | undefined
    for (const T of [1_000.1, 12_345.67, 99_999.99]) {
      for (const w of [0.3, 0.35, 0.45, 0.55, 0.6, 0.65, 0.7]) {
        if (plant === undefined && w * T + (1 - w) * T > T) plant = { T, w }
      }
    }
    const knife = (p: Plan) => {
      const { T, w } = plant!
      const drawn: number[] = []
      const got = runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: T }, [0.05], [0.02], [T], w, 'pre-tax-first', CONFIG, inputsOf({ ...p, probe: { checkDrawn: (_t, d) => drawn.push(d.grossWithdrawal) } }))
      return { got, drawn }
    }

    it('the plant holds: the state sits above the ledger, and the year draws exactly the ledger (the Roth draw is untaxed)', () => {
      expect(plant).toBeDefined()
      const { got, drawn } = knife({ Ws: [25_000], saved: 10_000 })
      expect(Object.is(drawn[0], plant!.T)).toBe(true)
      expect(got.depletionYear).not.toBe(0)
    })

    it('with a deposit that year: fresh buckets hold the credit in taxable beside the deposit, and the basis is the taxable inflow, then the year’s price step', () => {
      const { got } = knife({ Ws: [25_000], saved: 10_000 })
      expect(got.finalBuckets.taxable).toBeCloseTo(4_040, 6)
      expect(got.finalBuckets.pretax).toBe(6_000)
      expect(got.finalBuckets.roth).toBe(0)
      expect(got.finalTaxableBasis).toBeCloseTo(4_040 / P, 6)
      const { got: without } = knife({ Ws: [25_000] })
      expect(without.finalBuckets.taxable).toBe(0)
      expect(without.finalTaxableBasis).toBe(0)
    })

    it('with a taxable deposit that year: fresh buckets hold the credit and the taxable deposit together, $7,040 at basis $7,040 ÷ P', () => {
      // F5: 3,000 deposit + 4,040 credit = 7,040 in taxable; pre-tax holds its 3,000.
      const { got } = knife({ Ws: [25_000], saved: 10_000, deposit: SPLIT })
      expect(got.finalBuckets.taxable).toBeCloseTo(7_040, 6)
      expect(got.finalBuckets.pretax).toBe(3_000)
      expect(got.finalBuckets.roth).toBe(0)
      expect(got.finalTaxableBasis).toBeCloseTo(7_040 / P, 6)
    })

    it('with no deposit that year: fresh buckets hold the credit alone', () => {
      const { got } = knife({ Ws: [25_000], saved: 10_000, deposits: false })
      expect(got.finalBuckets.taxable).toBeCloseTo(4_040, 6)
      expect(got.finalBuckets.pretax).toBe(0)
      expect(got.finalBuckets.roth).toBe(0)
      expect(got.finalBuckets.hsa ?? 0).toBe(0)
      expect(got.finalTaxableBasis).toBeCloseTo(4_040 / P, 6)
      const { got: without } = knife({ Ws: [25_000], deposits: false })
      expect(totalAcrossBuckets(without.finalBuckets)).toBe(0)
    })
  })
})

// ===========================================================================
// THROUGH simulate — both tracks, and the date route's own households.
// ===========================================================================
const EARNER: PersonInputs = {
  sex: 'female', currentAge: 50, birthYear: 1976, retirementAge: 53,
  earnedIncomeReal: 40_000, pia: 0, socialSecurityClaimAge: 67,
}
/** A $100 loan from 2027 on, so each later year's own cash sits under 2026's $4,040 and no later credit is 2026's cap. */
const LATER_LOAN = { loanPaymentsReal: [0, 100, 100] }
const earnerParams = (W: number, saved: number | undefined, budget?: CompiledBudget): SimulationParams => ({
  initialPortfolio: 500_000,
  annualSpendingReal: budget ? budget.sticky[0]! + budget.scalableEssentials[0]! + budget.discretionary[0]! : 30_000,
  stockWeight: 0.5,
  people: [EARNER],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'pre-tax-first',
  market: validationMarket.value,
  paths: 2,
  maxHorizonYears: 3,
  longevityMode: 'fixed-horizon',
  ...(budget ? { budget } : {}),
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 0, pretax: 500_000, roth: 0 },
    filing: 'single',
    healthcareEnabled: true,
    accumulation: {
      contributionsByPerson: [{ pretax: flat(3, 6_000) }],
      workingYearCostReal: W,
      ...(saved !== undefined ? { workingYearLeftOverSavedReal: saved } : {}),
    },
  },
})

describe('through simulate', () => {
  it('BOTH TRACKS (R9): a budget run’s full and floor passes credit the same figure in each working year of every path: $4,040, then $3,955 and $3,948 with a $100 loan from 2027', () => {
    const budget: CompiledBudget = { sticky: [20_000], scalableEssentials: [5_000], discretionary: [5_000] }
    const credits: { t: number; credit: number }[] = []
    const d = dist(simulate({ ...earnerParams(25_000, 5_000, budget), ...LATER_LOAN }, 7, { _workingYearProbe: { creditComposed: (t, credit) => credits.push({ t, credit }) } }))
    expect(d.floor, 'the budget ran its essentials pass').toBeDefined()
    // Per path: the full pass's three years, then the floor pass's three.
    expect(credits.map((c) => c.t)).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2])
    // W = 25,000: cash 4,040, then 4,055.10 and 4,048.95 less the $100 loan, each crediting the whole dollar it prints (R8).
    expect([0, 1, 2].map((t) => Math.round((cashBeforeW(t) - 25_000 - LATER_LOAN.loanPaymentsReal[t]!) * 100) / 100), 'the hand cash').toEqual([4_040, 3_955.1, 3_948.95])
    for (const { t, credit } of credits) expect(credit, `t=${t}`).toBeCloseTo([4_040, 3_955, 3_948][t]!, 6)
    for (const p of [0, 1]) {
      const full = credits.slice(6 * p, 6 * p + 3).map((c) => c.credit)
      const floor = credits.slice(6 * p + 3, 6 * p + 6).map((c) => c.credit)
      expect(floor).toEqual(full)
    }
  })

  it('a carried figure moves the run (the presence companion of every absent-is-HEAD pin): every path ends with the three credits in taxable', () => {
    // Pre-tax-first never draws taxable here, so the terminal basis is the three credits, each stepped at every later
    // year's end (commit A): 4,040 ÷ P³ + 3,955 ÷ P² + 3,948 ÷ P (the printed cash of each year, as in the arm above).
    const without = dist(simulate({ ...earnerParams(25_000, undefined), ...LATER_LOAN }, 7))
    const got = dist(simulate({ ...earnerParams(25_000, 5_000), ...LATER_LOAN }, 7))
    expect(without.taxAware!.terminalTaxableReal.every((x) => x === 0)).toBe(true)
    expect(without.taxAware!.terminalTaxableBasisReal.every((x) => x === 0)).toBe(true)
    for (const b of got.taxAware!.terminalTaxableBasisReal) expect(b).toBeCloseTo(4_040 / P ** 3 + 3_955 / P ** 2 + 3_948 / P, 6)
    expect(got.taxAware!.terminalTaxableReal.every((x) => x > 0)).toBe(true)
  })

  it('a figure carried without W, or not a whole dollar, is refused calmly (validateParams), never run', () => {
    const p = earnerParams(25_000, 5_000)
    const { workingYearCostReal: _w, ...noW } = p.overlay!.accumulation!
    const out = simulate({ ...p, overlay: { ...p.overlay!, accumulation: noW } }, 7)
    expect(out.indeterminate === true && out.reason).toContain('workingYearLeftOverSavedReal rides only with workingYearCostReal')
    const half = simulate(earnerParams(25_000, 1.5), 7)
    expect(half.indeterminate === true && half.reason).toContain('workingYearLeftOverSavedReal invalid')
  })
})

describe('the date route’s own households (KTD12)', () => {
  const runOn = (key: 'date' | 'datenc' | 'datelateleftover', saved: number | undefined, offset: number, paths: number, horizon?: number) => {
    const d = DEV_SEEDS[key]
    const input = buildDateInput(d)
    if (input === null) throw new Error(`${key}: the seed builds a date input`)
    const candidate = buildCandidateParams(saved === undefined ? input : { ...input, workingYearLeftOverSavedReal: saved }, offset, paths)
    return dist(simulate(horizon === undefined ? candidate : { ...candidate, maxHorizonYears: horizon }, d.seed!))
  }

  it('YEAR 0, EXTERNALLY DERIVED (DND 012): the end-of-year-0 total moves by the hand-derived Left over to the cent, on every path', () => {
    // `date` (U10's hand check, `b9-build2-surplus\tools\year0check.mts`): pay 150,000 − payroll 11,475 − the tax
    // on the outside income 17,540 − deposits 20,000 − W 84,000 = $16,985.00. `datenc`: 120,000 − 9,180 −
    // 11,175.05 − 20,000 − 78,000 = $1,644.95, which prints $1,644 — so the printed grain binds: 1,644.00, never
    // 1,644.95. Everyone is alive in year 0, and a credit earns nothing in its arrival year, so nothing else moves.
    for (const [key, expected] of [['date', 16_985], ['datenc', 1_644]] as const) {
      const without = runOn(key, undefined, 9, 200, 1).terminalValuesReal
      const got = runOn(key, 1_000_000, 9, 200, 1).terminalValuesReal
      expect(got.length, key).toBe(200)
      for (let p = 0; p < got.length; p++) expect(Math.abs(got[p]! - without[p]! - expected), `${key} path ${p}`).toBeLessThan(0.005)
    }
  })

  it('OFFSET 0 (U1’s A2): a carried figure on the Y = 0 candidate — its check stream present and empty — is the run without it', { timeout: 60_000 }, () => {
    expect(runOn('date', 16_985, 0, 100)).toEqual(runOn('date', undefined, 0, 100))
  })

  it('THE LATER LEFT OVER (U15): `datelateleftover` at ENGINE_MAX_DOLLAR credits nothing — its short year 0 caps every year — and is the uncarried run', { timeout: 60_000 }, () => {
    // Year 0 prints "Short $7,695", so year 0's figure is below $1 and R8's min is at most that on every path;
    // its later years' left over (from Alex's claim at 67) is the filed D7 gap, never credited here.
    expect(runOn('datelateleftover', ENGINE_MAX_DOLLAR, DATE_OFFSET_WINDOW_TOP, 100)).toEqual(runOn('datelateleftover', undefined, DATE_OFFSET_WINDOW_TOP, 100))
    // Non-vacuity: the figure really reached the overlay — every checked year composed a credit, and each is 0.
    const d = DEV_SEEDS.datelateleftover
    const credits: number[] = []
    const carried = buildCandidateParams({ ...buildDateInput(d)!, workingYearLeftOverSavedReal: ENGINE_MAX_DOLLAR }, DATE_OFFSET_WINDOW_TOP, 20)
    dist(simulate(carried, d.seed!, { _workingYearProbe: { creditComposed: (_t, c) => credits.push(c) } }))
    expect(credits.length).toBeGreaterThan(0)
    expect(credits.every((c) => c === 0)).toBe(true)
  })

  it('SURVIVOR THROUGH THE RUN (KTD5): on `date` at the window top with sampled deaths, a survivor working year credits 0 and a both-alive one credits R8', { timeout: 120_000 }, () => {
    // The Phase A review's producer pin: `simulate` must carry `cashTermsForYear`'s own everyone-alive boolean, so
    // a hard-coded `allAlive: true` (crediting every survivor year — the rosy worst) reds here. The witness is
    // independent of that boolean: the year's floor files jointly exactly while both spouses live (a couple's
    // `householdYears`), and R8 is applied by hand to each year's composed cash on the printed grain.
    const d = DEV_SEEDS.date
    const S = 16_985
    const params = buildCandidateParams({ ...buildDateInput(d)!, workingYearLeftOverSavedReal: S }, DATE_OFFSET_WINDOW_TOP, 300)
    expect(params.longevityMode, 'deaths are drawn').toBe('sampled')
    expect(params.people.length, 'a couple').toBe(2)
    const years: { t: number; joint: boolean; cash: number; year0: number; credit?: number }[] = []
    let year0 = Number.NaN
    dist(
      simulate(params, d.seed!, {
        _workingYearProbe: {
          checkComposed: (t, floor, lines) => {
            if (t === 0) year0 = workingYearBottomLine(lines.cash)
            years.push({ t, joint: floor.filing === 'mfj', cash: lines.cash, year0 })
          },
          creditComposed: (t, credit) => {
            const last = years[years.length - 1]!
            if (last.t !== t || last.credit !== undefined) throw new Error(`a credit for year ${t} arrived without its own check`)
            last.credit = credit
          },
        },
      }),
    )
    const r8 = (y: (typeof years)[number]) => Math.min(y.cash, workingYearBottomLine(y.cash), y.year0, S)
    const survivor = years.filter((y) => !y.joint)
    // Non-vacuity: survivor working years occur, and some would credit money if the gate were open.
    expect(survivor.length, 'survivor working years occur').toBeGreaterThan(0)
    expect(survivor.some((y) => r8(y) > 0), 'some survivor year has a left over an open gate would credit').toBe(true)
    for (const y of survivor) expect(y.credit, `a survivor year ${y.t} credits 0`).toBe(0)
    for (const y of years.filter((x) => x.joint)) {
      const expected = r8(y) > 0 ? r8(y) : 0
      expect(Object.is(y.credit, expected), `a both-alive year ${y.t} credits ${expected}, got ${y.credit}`).toBe(true)
    }
  })
})

// ===========================================================================
// THE OVERLAY'S BACKSTOP (R11, KTD5) — direct callers.
// ===========================================================================
describe('the overlay backstop for the saved left over', () => {
  const m = { ...ONE_YEAR, buckets: { taxable: 0, pretax: 500_000, roth: 0 } }
  it('a figure with NO check stream throws; an empty supplied stream (an offset-0 candidate) is inert', () => {
    expect(() => runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, 0.5, 'pre-tax-first', CONFIG, { contributions: [], workingYearLeftOverSavedReal: 10_000 })).toThrow(
      /needs a workingYearCheck stream/,
    )
    const empty: TaxYearInputs = { contributions: [], bridgeYearMask: [false], workingYearOutsideIncome: [], workingYearCheck: [] }
    expect(runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, 0.5, 'pre-tax-first', CONFIG, { ...empty, workingYearLeftOverSavedReal: 10_000 })).toEqual(
      runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, 0.5, 'pre-tax-first', CONFIG, empty),
    )
  })

  it('a figure that is not a whole dollar from 1 to the engine cap throws', () => {
    for (const x of [0, 1.5, Number.NaN, 1e12 + 1]) expect(() => run(m, { Ws: [25_000], saved: x }), `${x}`).toThrow(/whole dollar from 1 to the engine cap/)
  })

  it('a check stream with entries but none for year 0 throws (year 0’s figure caps every year)', () => {
    const two = { buckets: m.buckets, stock: [0.05, 0.05], bond: [0.02, 0.02], net: [0, 0] }
    const inputs: TaxYearInputs = {
      contributions: [DEPOSIT, DEPOSIT],
      bridgeYearMask: [false, true],
      workingYearOutsideIncome: [undefined, OUTSIDE],
      workingYearCheck: [undefined, terms(25_000)],
      workingYearLeftOverSavedReal: 10_000,
    }
    expect(() => runTaxAwareDecumulation(two.buckets, two.stock, two.bond, two.net, 0.5, 'pre-tax-first', CONFIG, inputs)).toThrow(/none for year 0/)
  })

  it('check terms whose `allAlive` is not a boolean throw, with or without the figure', () => {
    const bad = { ...terms(25_000), allAlive: 1 as unknown as boolean }
    const inputs = (saved?: number): TaxYearInputs => ({ ...inputsOf({ Ws: [25_000], ...(saved !== undefined ? { saved } : {}) }), workingYearCheck: [bad] })
    expect(() => runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, 0.5, 'pre-tax-first', CONFIG, inputs(10_000))).toThrow(/allAlive/)
    expect(() => runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, 0.5, 'pre-tax-first', CONFIG, inputs())).toThrow(/allAlive/)
    const { allAlive: _drop, ...missing } = terms(25_000)
    expect(() =>
      runTaxAwareDecumulation(m.buckets, m.stock, m.bond, m.net, 0.5, 'pre-tax-first', CONFIG, { ...inputsOf({ Ws: [25_000] }), workingYearCheck: [missing as WorkingYearCheckTerms] }),
    ).toThrow(/allAlive/)
  })
})

// ===========================================================================
// THE TYPED-BELOW LINE'S WHOLE-WINDOW READ AGAINST THE OVERLAY (the rebuild's U3; council `wf_f74697d1-f2e`'s E3).
// ===========================================================================
// Intake's read (`workingYearTypedBelowWindow`) credits each answer through the overlay's own rule (`workingYearCredit`),
// once per working year of the money picture. Here each of those credits is checked against the overlay itself: the run
// the picture describes (the window-top candidate, nobody dying), with the typed figure, and again with W confirmed at
// the quote (the "Yes" tap's own write), each credit read off `creditComposed`, `Object.is`. A read that retyped the cap,
// dropped the stored figure, or credited an answer its run does not carry fails here.
describe('the typed-below line’s whole-window read against the overlay’s own credits (the rebuild’s U3, E3)', () => {
  /** Every credit the overlay composes on THIS draft's run, by year, on every path (each path lives to the horizon, so
   *  every path's working years are the picture's). */
  const overlayCredits = (d: ScenarioDraft, offset = DATE_OFFSET_WINDOW_TOP): number[][] => {
    const input = buildDateInput(d)
    if (input === null) throw new Error('[test setup] the witness builds a date input')
    const params = { ...buildCandidateParams(input, offset, 20), longevityMode: 'fixed-horizon' as const }
    const byYear: number[][] = []
    dist(simulate(params, d.seed!, { _workingYearProbe: { creditComposed: (t, c) => (byYear[t] ??= []).push(c) } }))
    return byYear
  }
  const readOf = (key: TypedBelowWitness) => {
    const read = workingYearTypedBelowWindow(TYPED_BELOW_WITNESSES[key])
    if (read === null || read.kind !== 'read') throw new Error(`[test setup] ${key} reads the window`)
    return read
  }

  // A (2033–2035, where x_t read nothing), TM (2029–2035), the drift household, $7,916.67 a month, the whole household
  // (the one witness whose stored figure caps the quote answer: a cap read without it credits $20,985 there, against
  // the overlay's $16,985), and the two households built for walk 8, each through the engine's own gates (insight 085).
  it.each(['a', 'tm', 'drift', 'cMonth791667', 'whole', 'pension', 'crowned'] as const)(
    '%s: every year’s credit, for this answer and for the answer at the quote, is the overlay’s own',
    { timeout: 60_000 },
    (key) => {
      const d = TYPED_BELOW_WITNESSES[key]
      const read = readOf(key)
      const atTyped = overlayCredits(d)
      const atQuote = overlayCredits(writeConfirmedWorkingYearCost(d))
      expect(atTyped.length, `${key}: the typed run composes a credit in every working year`).toBe(read.years.length)
      expect(atQuote.length, `${key}: so does the run at the quote (its answer is carried there)`).toBe(read.years.length)
      read.years.forEach((y, t) => {
        for (const c of atTyped[t]!) expect(Object.is(y.credit, c), `${key} ${y.calendarYear}: ${y.credit} against the overlay’s ${c}`).toBe(true)
        for (const c of atQuote[t]!) expect(Object.is(y.creditAtQuote, c), `${key} ${y.calendarYear} at the quote: ${y.creditAtQuote} against ${c}`).toBe(true)
      })
    },
  )

  it('where year 0 at the quote is below $1 (C at $110,985, B retyped), the run at the quote carries no answer and composes no credit, and the read credits that answer nothing in every year', { timeout: 60_000 }, () => {
    for (const key of ['c110985', 'bRetyped'] as const) {
      const d = TYPED_BELOW_WITNESSES[key]
      expect(buildDateInput(writeConfirmedWorkingYearCost(d))?.workingYearLeftOverSavedReal, `${key}: nothing is carried at the quote`).toBeUndefined()
      expect(overlayCredits(writeConfirmedWorkingYearCost(d)), `${key}: no credit composed at the quote`).toEqual([])
      const read = readOf(key)
      expect(read.years.every((y) => y.creditAtQuote === 0), key).toBe(true)
      const atTyped = overlayCredits(d)
      read.years.forEach((y, t) => {
        for (const c of atTyped[t]!) expect(Object.is(y.credit, c), `${key} ${y.calendarYear}`).toBe(true)
      })
    }
  })

  // KD3's claim on a witness: every "at most" figure is true past the crown, where the crowned plan credits nothing. The
  // crowns are the date search's own, run here at both tiers through the app's call (`runDateSearch` on
  // `buildDateInput`, as `devSeeds.test.ts`'s crown arms do), never typed from a probe: the whole-file review's round 1
  // (findings #2 and #8) found the seed's defining fact held only by two typed constants, so a drift in the search left
  // "the stop falls before the span" comparing a constant with a constant.
  it('the crowned household: both tiers crown a stop before its 2033–2035 span, which the read still names; the candidate at the final crown credits at most each span’s figure in every year it works, and nothing past its stop', { timeout: 240_000 }, async () => {
    const d = TYPED_BELOW_WITNESSES.crowned
    const input = buildDateInput(d)
    if (input === null || d.seed === undefined) throw new Error('[test setup] the crowned household builds a date input and carries a seed')
    const read = readOf('crowned')
    const lastSpan = read.spans[read.spans.length - 1]!
    expect([lastSpan.firstYear, lastSpan.lastYear], 'the read names 2033–2035').toEqual([2033, 2035])
    let finalCrown: number | null = null
    for (const tier of ['provisional', 'final'] as const) {
      const out = await runDateSearch(input, d.seed, { tier })
      expect(out.kind, `${tier}: a dates outcome`).toBe('dates')
      if (out.kind !== 'dates') return
      // The kinds before the narrowing guard (insight 029): a track that crowned nothing would skip every pin below.
      expect(out.floor.kind, `${tier}: the floor crowns a confirmed date`).toBe('confirmed-date')
      expect(out.lifestyle.kind, `${tier}: the lifestyle track crowns a confirmed date`).toBe('confirmed-date')
      if (!('offsetYears' in out.floor) || !('offsetYears' in out.lifestyle)) return
      // At Alex's $1,720,000 (`CROWNED_401K`) both tracks crown offset 7 on both tiers (the provisional on the 0.85 bar with
      // no margin, the final at 0.86): the household works 2026 through 2032, so the read's 2033–2035 span lies wholly
      // past the date.
      expect(out.floor.offsetYears, `${tier}: the floor's crown`).toBe(7)
      expect(out.lifestyle.offsetYears, `${tier}: the lifestyle track's crown`).toBe(7)
      expect(2026 + out.lifestyle.offsetYears, `${tier}: the stop falls before the span`).toBeLessThanOrEqual(lastSpan.firstYear)
      if (tier === 'final') finalCrown = out.lifestyle.offsetYears
    }
    if (finalCrown === null) throw new Error('[test setup] the final tier crowned')
    // The candidate is built from the offset the final tier RETURNED, so a crown that moves moves the check with it.
    const candidate = overlayCredits(d, finalCrown)
    expect(candidate.length, 'no working year past the stop composes a credit').toBe(finalCrown)
    candidate.forEach((credits, t) => {
      const year = 2026 + t
      const span = read.spans.find((s) => s.firstYear <= year && year <= s.lastYear)!
      if (!('credit' in span)) throw new Error('[test setup] every span of the crowned household names this answer’s credit')
      const atMost = span.credit.most
      for (const c of credits) expect(c, `${year}: at most $${atMost}`).toBeLessThanOrEqual(atMost)
    })
  })
})
