/**
 * Higher inflation in the engine (the engine-stresses plan's U6, R4, KTD6): one shift s added to the Trustees price path's
 * rate in every calendar year after the plan's build year (after the anchor year for a plan built in or before it), read
 * by every figure the law fixes in dollars. Every oracle here is the
 * CLOSED FORM (`Math.pow` over the near-term and ultimate rates, each plus s), never the engine's own running product
 * (DND 012), and every frozen figure's expected value is its statute dollar amount over that closed-form level.
 *
 * What moves: the §86 lines, the senior bonus, the 3.8% surtax's line, the 0.9% tax's line, North Carolina's deduction, the
 * poverty row, the Medicare surcharge lines' price frame and the taxable basis' yearly step. What the law indexes (the
 * brackets, the standard deduction, the wage base) moves once and only once: a row printed for a year after the plan's
 * first year is in that year's dollars, so the extra inflation up to it lowers it, and it loses nothing more after. The
 * same row in a plan built in its own year holds, and so do Medicare's Part B and Part D paths (KTD6.5).
 */
import { describe, expect, it } from 'vitest'
import {
  additionalMedicareTax,
  irmaa,
  medicareCostTrend,
  niit,
  oasdiRate,
  oasdiWageBase2027,
  ordinaryBracketsMFJ2027,
  seniorBonus,
  ssProvisionalThresholds,
  standardDeductionMFJ2027,
} from '@engine/constants'
import { federalPovertyGuidelinesByCoverageYear } from '@engine/constants/health'
import { stateRateForYear, stateStandardDeductionFor } from '@engine/constants/stateTax'
import { cpiGrowth, cumulativePriceIndex, framePriceStep, priceShiftFor, type PriceShift } from '@engine/priceIndex'
import { acaTableForCoverageYear, fplForHousehold, irmaaScheduleAsCompared, slidingScalePtc } from '@engine/healthOverlay'
import { netInvestmentIncomeTaxLine, ordinaryIncomeTax, seniorBonusFor, taxableSocialSecurity } from '@engine/taxCore'
import { stateIncomeTax, type StateTaxYearContext } from '@engine/stateTax'
import { payrollTaxForYear } from '@engine/payrollTax'
import { bracketEdgeFillHeadroom, type CommittedYearIncome } from '@engine/magiLandscape'
import { ENGINE_MAX_INFLATION_SHIFT, priceShiftOfRun, simulate, validateParams, type SimOutput } from '@engine/simulate'
import { runTaxAwareDecumulation, type TaxOverlayConfig } from '@engine/taxOverlay'
import { buildSpineParams } from '@intake/intakeMap'
import { nominalDeflator } from '@intake/priceFrame'
import { DEV_SEEDS } from '@ui/devSeeds'

const TREND = medicareCostTrend.value
const ANCHOR = TREND.anchorYear
const TABLE_EDGE = ANCHOR + TREND.premiums.length
const S = 0.01
/** The shift of a plan built in the anchor year: S points from the first year after it. */
const SHIFT = priceShiftFor(S, ANCHOR, undefined)

/** The closed-form level at shift `s`: near-term years then ultimate years, each rate plus s, by Math.pow. */
function level(calendarYear: number, s: number): number {
  if (calendarYear <= ANCHOR) return 1
  const near = Math.min(calendarYear, TABLE_EDGE) - ANCHOR
  const ultimate = Math.max(0, calendarYear - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg + s, near) * Math.pow(1 + TREND.cpiUltimate + s, ultimate)
}

describe('the price path under a shift', () => {
  it('on a plan built in the anchor year: adds s to every year after the anchor, never to the anchor’s own step, and is the identity at and before it', () => {
    for (const y of [ANCHOR + 1, ANCHOR + 5, TABLE_EDGE, TABLE_EDGE + 1, ANCHOR + 40]) {
      expect(cumulativePriceIndex(y, SHIFT), `year ${y}`).toBeCloseTo(level(y, S), 9)
    }
    expect(cumulativePriceIndex(ANCHOR, SHIFT)).toBe(1)
    expect(cumulativePriceIndex(ANCHOR - 3, SHIFT)).toBe(1)
    // The step INTO the anchor year is the price rise already behind the household: unshifted.
    expect(cpiGrowth(ANCHOR - 1, ANCHOR, SHIFT)).toBe(cpiGrowth(ANCHOR - 1, ANCHOR, 0))
    expect(cpiGrowth(ANCHOR, ANCHOR + 1, SHIFT)).toBeCloseTo(1 + TREND.cpiNearTermAvg + S, 12)
  })

  it('keys its memo on the shift: unshifted, shifted, then unshifted again, each reads its own closed form', () => {
    const y = ANCHOR + 14
    const a = cumulativePriceIndex(y, 0)
    const b = cumulativePriceIndex(y, SHIFT)
    const c = cumulativePriceIndex(y, 0)
    expect(a).toBeCloseTo(level(y, 0), 9)
    expect(b).toBeCloseTo(level(y, S), 9)
    expect(c).toBe(a)
    expect(b).toBeGreaterThan(a * 1.1)
  })

  it('refuses a shift that is not a finite number (insight 010)', () => {
    expect(() => cumulativePriceIndex(ANCHOR + 3, { points: Number.NaN, after: ANCHOR })).toThrow(/finite/)
    expect(() => cpiGrowth(ANCHOR, ANCHOR + 3, { points: Number.POSITIVE_INFINITY, after: ANCHOR })).toThrow(/finite/)
  })
})

describe('every frozen figure moves by its closed form', () => {
  it('the §86 lines: the year-2040 inclusion is the worksheet on $32,000 / $44,000 over the shifted level', () => {
    const y = 2040
    const L = level(y, S)
    const { fiftyPctOver, eightyFivePctOver } = ssProvisionalThresholds.value.mfj
    const base1 = fiftyPctOver / L
    const base2 = eightyFivePctOver / L
    // A provisional income between the two first lines: inside the SHIFTED 50% band, below the law's first line.
    const lawBase1 = fiftyPctOver / level(y, 0)
    const ss = 20_000
    const other = (base1 + lawBase1) / 2 - ss / 2
    expect(other + ss / 2).toBeLessThan(lawBase1)
    expect(other + ss / 2).toBeLessThan(base2)
    expect(taxableSocialSecurity(other, ss, 'mfj', y, SHIFT)).toBeCloseTo(0.5 * (other + ss / 2 - base1), 6)
    expect(taxableSocialSecurity(other, ss, 'mfj', y, 0)).toBe(0)
  })

  it('the senior bonus in 2027: $6,000 and the $150,000 phase-out start both over the shifted level', () => {
    const L = 1 + TREND.cpiNearTermAvg + S
    const sb = seniorBonus.value
    const magi = 160_000
    const expected = Math.max(0, sb.perPerson65Plus / L - sb.phaseOutRatePerDollar * Math.max(0, magi - sb.phaseOutStart.mfj / L))
    expect(seniorBonusFor('mfj', 1, magi, 2027, SHIFT)).toBeCloseTo(expected, 6)
    expect(seniorBonusFor('mfj', 1, magi, 2027, SHIFT)).toBeLessThan(seniorBonusFor('mfj', 1, magi, 2027, 0))
  })

  it('the 3.8% surtax’s line and the 0.9% tax’s line, each over the shifted level; the 2027 wage base over its one shifted year; the payroll rates hold', () => {
    const y = 2035
    const L = level(y, S)
    expect(netInvestmentIncomeTaxLine('mfj', y, SHIFT)).toBeCloseTo(niit.value.thresholdMfj / L, 6)
    const wages = [300_000]
    const shifted = payrollTaxForYear(wages, 'mfj', y, SHIFT)
    const law = payrollTaxForYear(wages, 'mfj', y, 0)
    expect(shifted.additionalMedicare).toBeCloseTo(additionalMedicareTax.value.rate * (300_000 - additionalMedicareTax.value.thresholdMfj / L), 6)
    // The wage base is 2027's printed row, held flat after 2027: only the year from 2026 to 2027 is between it and the plan.
    const base = oasdiWageBase2027.value
    expect(law.socialSecurity).toBeCloseTo((oasdiRate.value * base) / 1.0241, 6)
    expect(shifted.socialSecurity).toBeCloseTo((oasdiRate.value * base) / (1.0241 + S), 6)
    expect(shifted.medicare).toBe(law.medicare)
    // The plan's own year reads its own row, and a plan built in 2027 reads 2027's row as printed: neither moves.
    expect(payrollTaxForYear(wages, 'mfj', 2026, SHIFT).socialSecurity).toBe(payrollTaxForYear(wages, 'mfj', 2026, 0).socialSecurity)
    const built2027 = payrollTaxForYear(wages, 'mfj', y, priceShiftFor(S, 2027, undefined)).socialSecurity
    expect(built2027).toBe(payrollTaxForYear(wages, 'mfj', y, priceShiftFor(undefined, 2027, undefined)).socialSecurity)
    expect(built2027).toBeCloseTo(oasdiRate.value * base, 6)
  })

  it('North Carolina’s deduction over the shifted level; the rate holds', () => {
    const y = 2035
    const L = level(y, S)
    const ctx = (priceShift: PriceShift): StateTaxYearContext => ({
      state: 'NC',
      filing: 'mfj',
      calendarYear: y,
      priceShift,
      pretaxDistribution: 80_000,
      conversion: 0,
      ongoingTaxable: 0,
      realizedGain: 0,
      ssBenefitTaxable: 0,
      minLivingAge: 70,
    })
    const expected = (80_000 - stateStandardDeductionFor('NC', 'mfj') / L) * stateRateForYear('NC', y)
    expect(stateIncomeTax(ctx(SHIFT))).toBeCloseTo(expected, 6)
    expect(stateIncomeTax(ctx(SHIFT))).toBeGreaterThan(stateIncomeTax(ctx(0)))
  })

  it('the poverty row: a published row is a fixed nominal figure over its coverage year’s shifted level, held there past the newest row', () => {
    const newest = federalPovertyGuidelinesByCoverageYear[federalPovertyGuidelinesByCoverageYear.length - 1]!
    const g = newest.entry.value
    const expected = (g.base + g.perAdditionalPerson) / level(newest.coverageYear, S)
    expect(fplForHousehold(2, newest.coverageYear, SHIFT)).toBeCloseTo(expected, 6)
    expect(fplForHousehold(2, newest.coverageYear + 13, SHIFT)).toBe(fplForHousehold(2, newest.coverageYear, SHIFT))
  })

  it('the Medicare surcharge top line: frozen through 2027, then indexed by the shifted CPI-U, in the MAGI year’s shifted frame', () => {
    const top = irmaa.value.tiers.length - 1
    const statute = irmaa.value.tiers[top]!.statuteSingleAmount
    // MAGI year Y meets bill Y + 2's line: the statute amount times the CPI-U growth from August 2026 (the freeze's base,
    // the newest realized window) to August of the bill year before, carried to whole basis points, rounded to $1,000.
    const line = (magiYear: number, s: number): number => {
      const bill = magiYear + irmaa.value.magiLookbackYears
      const growth = Math.pow(1 + TREND.cpiNearTermAvg + s, bill - 1 - 2026)
      const nominal = Math.round((statute * Math.round(10_000 * growth)) / 10_000_000) * 1_000
      return nominal / level(magiYear, s)
    }
    for (const magiYear of [2026, 2027, 2028]) {
      // Unshifted, shifted, unshifted again: the memo keyed on the shift, each its own closed form.
      const a = irmaaScheduleAsCompared(irmaa.value, magiYear, 0).tiers[top]!.singleMagiThreshold
      const b = irmaaScheduleAsCompared(irmaa.value, magiYear, SHIFT).tiers[top]!.singleMagiThreshold
      const c = irmaaScheduleAsCompared(irmaa.value, magiYear, 0).tiers[top]!.singleMagiThreshold
      expect(a, `MAGI ${magiYear}, law`).toBeCloseTo(line(magiYear, 0), 6)
      expect(b, `MAGI ${magiYear}, shifted`).toBeCloseTo(line(magiYear, S), 6)
      expect(c).toBe(a)
    }
    // Non-vacuous: the shift moves the line (the indexed nominal rises, and the MAGI year's level rises with it).
    expect(irmaaScheduleAsCompared(irmaa.value, 2026, SHIFT).tiers[top]!.singleMagiThreshold).not.toBe(
      irmaaScheduleAsCompared(irmaa.value, 2026, 0).tiers[top]!.singleMagiThreshold,
    )
  })

  it('the taxable basis’ yearly step is the shifted price rise into the next year (from the build year on)', () => {
    expect(framePriceStep(ANCHOR, ANCHOR, SHIFT)).toBeCloseTo(1 + TREND.cpiNearTermAvg + S, 12)
    expect(framePriceStep(ANCHOR, TABLE_EDGE + 5, SHIFT)).toBeCloseTo(1 + TREND.cpiUltimate + S, 12)
    expect(framePriceStep(ANCHOR + 2, ANCHOR, SHIFT)).toBe(1)
  })
})

describe('a plan built after the anchor year: its dollars are its own build year’s, and the shift starts after that year', () => {
  // The household typed its figures in its build year's dollars, so the level is 1 there and counts from it (`priceIndex.ts`'
  // header, THE FRAME). The price rise into that year is already behind the household, so the shift starts in the year
  // after, where intake's figures start too (`priceFrameBase`). Every oracle is the closed form.
  const BUILT = ANCHOR + 1
  const LATE = priceShiftFor(S, BUILT, undefined)
  /** The same plan's own run, with no stress: its frame alone. */
  const LATE_OWN = priceShiftFor(undefined, BUILT, undefined)
  const rateOf = (year: number): number => (year <= TABLE_EDGE ? TREND.cpiNearTermAvg : TREND.cpiUltimate)
  /** The closed-form level of `year` on a plan built in `built` (at or after the anchor): 1 through the build year, whose
   *  dollars the plan is in, then each later year's rate plus s. */
  function lateLevel(year: number, s: number, built: number): number {
    if (year <= built) return 1
    const near = Math.max(0, Math.min(year, TABLE_EDGE) - Math.min(built, TABLE_EDGE))
    const ultimate = Math.max(0, year - Math.max(built, TABLE_EDGE))
    return Math.pow(1 + TREND.cpiNearTermAvg + s, near) * Math.pow(1 + TREND.cpiUltimate + s, ultimate)
  }

  it('the level through the build year is 1 to the bit, with the shift and without it, and every later year adds s', () => {
    for (const y of [ANCHOR - 2, ANCHOR, BUILT]) {
      expect(cumulativePriceIndex(y, LATE), `year ${y}`).toBe(1)
      expect(cumulativePriceIndex(y, LATE_OWN), `year ${y}, no stress`).toBe(1)
    }
    for (const y of [BUILT + 1, BUILT + 5, TABLE_EDGE, TABLE_EDGE + 1, ANCHOR + 40]) {
      expect(cumulativePriceIndex(y, LATE), `year ${y}`).toBeCloseTo(lateLevel(y, S, BUILT), 9)
      expect(cumulativePriceIndex(y, LATE_OWN), `year ${y}, no stress`).toBeCloseTo(lateLevel(y, 0, BUILT), 9)
    }
    // The step into the build year is behind the household; the step out of it is the first one shifted.
    expect(cpiGrowth(ANCHOR, BUILT, LATE)).toBe(cpiGrowth(ANCHOR, BUILT, 0))
    expect(cpiGrowth(BUILT, BUILT + 1, LATE)).toBeCloseTo(1 + rateOf(BUILT + 1) + S, 12)
    // A plan built past the printed table's edge: the same rule on the ultimate rate.
    const far = TABLE_EDGE + 3
    const FAR = priceShiftFor(S, far, undefined)
    expect(cumulativePriceIndex(far, FAR)).toBe(1)
    expect(cumulativePriceIndex(far + 4, FAR)).toBeCloseTo(lateLevel(far + 4, S, far), 9)
  })

  it('the poverty row of the build year is the row as printed, so an income just under it stays under the marketplace’s floor on the stressed run', () => {
    // A plan built in the newest published row's coverage year (the year after the anchor today; the arm follows the table).
    const newest = federalPovertyGuidelinesByCoverageYear[federalPovertyGuidelinesByCoverageYear.length - 1]!
    const built = newest.coverageYear
    expect(built, 'the newest published row is read in a year after the anchor').toBeGreaterThan(ANCHOR)
    const late = priceShiftFor(S, built, undefined)
    const own = priceShiftFor(undefined, built, undefined)
    const g = newest.entry.value
    const printedRow = g.base + g.perAdditionalPerson // the 2-person row, printed in the build year's own dollars
    expect(fplForHousehold(2, built, late)).toBe(printedRow)
    expect(fplForHousehold(2, built, own)).toBe(printedRow)
    // Past the newest row its value holds, so the whole plan reads the printed row: the guidelines are republished with prices.
    expect(fplForHousehold(2, built + 9, late)).toBe(printedRow)
    expect(fplForHousehold(2, built + 9, own)).toBe(printedRow)
    // The case the review named: a pre-65 year kept 1% under the poverty line draws no credit (the 100% floor). A row read one
    // shifted year low (about 2.9% at 3 points) would sit under that income and hand the stressed run a credit the plan's
    // own run never gets: the stress reading cheaper than the plan.
    const top = priceShiftFor(ENGINE_MAX_INFLATION_SHIFT, built, undefined)
    const income = 0.99 * printedRow
    const table = acaTableForCoverageYear(false, built)
    const slcsp = 24_000
    expect(slidingScalePtc(income, slcsp, fplForHousehold(2, built, own), table), 'the plan’s own run: under the floor').toBe(0)
    expect(slidingScalePtc(income, slcsp, fplForHousehold(2, built, top), table), 'the stressed run: under the floor too').toBe(0)
    // Non-vacuous: the same income is over the row read one shifted year low (the law's step into the build year, over that
    // step shifted), and draws a credit there.
    const oneShiftedYearLow = (printedRow * level(built, 0)) / level(built, ENGINE_MAX_INFLATION_SHIFT)
    expect(slidingScalePtc(income, slcsp, oneShiftedYearLow, table)).toBeGreaterThan(0)
  })

  it('the engine’s frozen lines lose value with intake’s figures: the level of a year is intake’s shifted deflator from the build year', () => {
    for (const built of [ANCHOR - 6, ANCHOR - 2, ANCHOR, ANCHOR + 1, ANCHOR + 2, TABLE_EDGE + 2]) {
      const shift = priceShiftFor(S, built, undefined)
      const base = Math.max(built, ANCHOR) // counted by hand: no year through B′ carries the shift
      expect(cumulativePriceIndex(base, shift), `built ${built}: the build year’s level`).toBe(1)
      let steps = 1
      let oracle = 1
      for (let t = 1; t <= 40; t++) {
        steps *= framePriceStep(built, built + t - 1, shift)
        const year = built + t // the year the step just carried prices INTO
        if (year > base) oracle *= 1 + rateOf(year) + S
        expect(steps, `built ${built}, t=${t}: the basis’ running product`).toBeCloseTo(oracle, 9)
        expect(nominalDeflator(built, t, shift), `built ${built}, t=${t}: intake’s deflator`).toBeCloseTo(oracle, 9)
        if (year > base) {
          expect(cumulativePriceIndex(year, shift), `built ${built}, t=${t}: the level`).toBeCloseTo(oracle, 9)
        }
      }
    }
  })

  it('keys its memo on the year the shift starts after as well as its points', () => {
    const y = ANCHOR + 14
    const a = cumulativePriceIndex(y, SHIFT)
    const b = cumulativePriceIndex(y, LATE)
    const c = cumulativePriceIndex(y, SHIFT)
    expect(c).toBe(a)
    // The anchor-year plan counts one step more, the shifted step into the late plan's build year.
    expect(b).toBeCloseTo(a / (1 + TREND.cpiNearTermAvg + S), 9)
    expect(b).toBeLessThan(a)
    // A value built by hand with the same two numbers reads the same level.
    expect(cumulativePriceIndex(y, { points: S, after: BUILT })).toBe(b)
  })

  it('the Medicare surcharge lines’ memo is keyed on the year the shift starts after too: two plans built in different years never read each other’s line', () => {
    const top = irmaa.value.tiers.length - 1
    const statute = irmaa.value.tiers[top]!.statuteSingleAmount
    const magiYear = ANCHOR + 4
    const read = (shift: PriceShift): number => irmaaScheduleAsCompared(irmaa.value, magiYear, shift).tiers[top]!.singleMagiThreshold
    const a = read(SHIFT)
    const b = read(LATE)
    const c = read(SHIFT)
    expect(c).toBe(a)
    expect(b).not.toBe(a)
    // The late plan's own closed form: the statute amount by the CPI-U growth from August 2026 to August of the bill year
    // before (the law's step into the build year, then shifted ones), to whole basis points, rounded to $1,000, in the MAGI
    // year's own level.
    const bill = magiYear + irmaa.value.magiLookbackYears
    const augustGrowth = level(BUILT, 0) * lateLevel(bill - 1, S, BUILT)
    const nominal = Math.round((statute * Math.round(10_000 * augustGrowth)) / 10_000_000) * 1_000
    expect(b).toBeCloseTo(nominal / lateLevel(magiYear, S, BUILT), 6)
  })

  it('priceShiftOfRun: a run’s params give the frame of the plan’s own build year (0 in the anchor year), with the shift where they carry one, and refuse a shift with no overlay', () => {
    const base = buildSpineParams(DEV_SEEDS.retired)!
    expect(base.overlay!.startCalendarYear, 'the seeds are built in the anchor year').toBe(ANCHOR)
    expect(priceShiftOfRun(base)).toBe(0)
    expect(priceShiftOfRun({ ...base, inflationShift: S })).toBe(SHIFT)
    expect(priceShiftOfRun({ ...base, inflationShift: S, overlay: { ...base.overlay!, startCalendarYear: BUILT } })).toBe(LATE)
    expect(priceShiftOfRun({ ...base, overlay: { ...base.overlay!, startCalendarYear: BUILT } })).toBe(LATE_OWN)
    const { overlay: _overlay, ...blind } = base
    expect(priceShiftOfRun(blind), 'no overlay, no shift: no calendar to price by').toBe(0)
    expect(() => priceShiftOfRun({ ...blind, inflationShift: S })).toThrow(/tax overlay/)
  })

  it('priceShiftFor: no shift is 0 on a plan built in or before the anchor year and the build year’s own frame on a later one, a shift on the first starts after the anchor, and a hand-built start before it is refused', () => {
    expect(priceShiftFor(undefined, ANCHOR, undefined)).toBe(0)
    expect(priceShiftFor(0, ANCHOR - 6, undefined)).toBe(0)
    expect(LATE_OWN).toEqual({ points: 0, after: BUILT })
    expect(priceShiftFor(0, BUILT, undefined)).toBe(LATE_OWN)
    expect(LATE).toEqual({ points: S, after: BUILT })
    // An aged plant (built 2020 or 2024) and a plan built in the anchor year carry the one value they always read.
    expect(priceShiftFor(S, ANCHOR - 6, undefined)).toBe(SHIFT)
    expect(priceShiftFor(S, ANCHOR - 2, undefined)).toBe(SHIFT)
    expect(SHIFT).toEqual({ points: S, after: ANCHOR })
    expect(() => priceShiftFor(S, 2027.5, undefined)).toThrow(/integer build year/)
    expect(() => cumulativePriceIndex(ANCHOR + 3, { points: S, after: ANCHOR - 1 })).toThrow(/at or past the anchor year/)
    expect(() => cpiGrowth(ANCHOR, ANCHOR + 3, { points: S, after: 2027.5 })).toThrow(/at or past the anchor year/)
  })

  it('the run builds its shift from the plan’s own build year: year 0 of a plan built the year after the anchor is taxed as the plan’s own run, and year 1 is not', () => {
    // A couple of 70-year-olds with a benefit inside the §86 phase-in and a pre-tax draw: the §86 lines and the senior bonus
    // both read the year's price level. Year 0 is the build year, where the level is 1 whatever the shift.
    const built: TaxOverlayConfig = {
      taxEnabled: true,
      rmdEnabled: false,
      household: { startCalendarYear: BUILT, filing: 'mfj', owner: { birthYear: BUILT - 70 }, spouse: { birthYear: BUILT - 70 } },
    }
    const run = (years: number, inflationShift?: number) =>
      runTaxAwareDecumulation(
        { taxable: 0, pretax: 2_000_000, roth: 0 },
        new Array<number>(years).fill(0.04),
        new Array<number>(years).fill(0.01),
        new Array<number>(years).fill(60_000),
        0.6,
        'proportional',
        built,
        { ssBenefits: new Array<number>(years).fill(40_000), ...(inflationShift !== undefined ? { inflationShift } : {}) },
      )
    const law0 = run(1)
    const shifted0 = run(1, ENGINE_MAX_INFLATION_SHIFT)
    expect(law0.totalTaxPaidReal, 'the household pays tax in year 0').toBeGreaterThan(1_000)
    expect(shifted0.totalTaxPaidReal).toBe(law0.totalTaxPaidReal)
    expect(shifted0.finalBuckets).toEqual(law0.finalBuckets)
    // Non-vacuous: the second year is after the build year, and the shifted lines tax it harder.
    expect(run(2, ENGINE_MAX_INFLATION_SHIFT).totalTaxPaidReal).toBeGreaterThan(run(2).totalTaxPaidReal + 1)
  })
})

describe('what the law indexes loses only the extra inflation before its row was printed', () => {
  /** $140,000 of ordinary income, joint, nobody 65: 10%, 12% and 22% by hand, each printed 2027 dollar worth `per`. */
  const handTax = (per: number): number => {
    const [ten, twelve, twentyTwo] = ordinaryBracketsMFJ2027.value
    const taxable = 140_000 - standardDeductionMFJ2027.value * per
    const [top10, top12] = [ten!.upTo! * per, twelve!.upTo! * per]
    expect(taxable).toBeGreaterThan(top12)
    expect(taxable).toBeLessThan(twentyTwo!.upTo! * per)
    return 0.1 * top10 + 0.12 * (top12 - top10) + 0.22 * (taxable - top12)
  }

  it('a plan built in 2026: 2026’s tax holds; from 2027 the 2027 brackets and deduction are lower by one shifted year, and no lower for the years after', () => {
    expect(ordinaryIncomeTax(140_000, 'mfj', 0, 2026, SHIFT)).toBe(ordinaryIncomeTax(140_000, 'mfj', 0, 2026, 0))
    for (const y of [2027, 2035, 2060]) {
      const kept = 0.9972 ** (y - 2027)
      expect(ordinaryIncomeTax(140_000, 'mfj', 0, y, 0), `year ${y}`).toBeCloseTo(handTax(kept / 1.0241), 6)
      expect(ordinaryIncomeTax(140_000, 'mfj', 0, y, SHIFT), `year ${y}`).toBeCloseTo(handTax(kept / (1.0241 + S)), 6)
      expect(handTax(kept / (1.0241 + S))).toBeGreaterThan(handTax(kept / 1.0241) + 100)
    }
  })

  it('a plan built in 2027 reads the 2027 row in its own dollars: ordinary tax with no senior bonus is the same at any shift', () => {
    const plain = priceShiftFor(undefined, 2027, undefined)
    for (const y of [2027, 2035, 2060]) {
      expect(ordinaryIncomeTax(140_000, 'mfj', 0, y, priceShiftFor(S, 2027, undefined))).toBe(ordinaryIncomeTax(140_000, 'mfj', 0, y, plain))
      expect(ordinaryIncomeTax(140_000, 'mfj', 0, y, plain)).toBeCloseTo(handTax(0.9972 ** (y - 2027)), 6)
    }
  })
})

describe('the rails aim at the shifted lines', () => {
  it('the bracket-edge fill leaves less room in 2027 under the shift: more of the benefit is taxed and the senior bonus is smaller', () => {
    const committed = (priceShift: PriceShift): CommittedYearIncome => ({
      rmd: 0,
      conversion: 0,
      ongoingTaxable: 20_000,
      ssBenefit: 40_000,
      filing: 'mfj',
      count65: 2,
      calendarYear: 2027,
      priceShift,
    })
    const law = bracketEdgeFillHeadroom(committed(0))
    const shifted = bracketEdgeFillHeadroom(committed(SHIFT))
    expect(shifted).toBeLessThan(law)
  })
})

describe('validateParams (R16): each refusal planted once', () => {
  const base = buildSpineParams(DEV_SEEDS.retired)!
  it('accepts a shift above 0 and at most the engine’s bound on a tax-on run', () => {
    expect(base.overlay?.taxEnabled).toBe(true)
    expect(validateParams({ ...base, inflationShift: 0.01 })).toBeNull()
    expect(validateParams({ ...base, inflationShift: ENGINE_MAX_INFLATION_SHIFT })).toBeNull()
  })
  it('refuses a non-finite shift, one at or below 0, one past the bound, and one on a tax-blind run', () => {
    expect(validateParams({ ...base, inflationShift: Number.NaN })).toMatch(/finite/)
    expect(validateParams({ ...base, inflationShift: 0 })).toMatch(/above 0/)
    expect(validateParams({ ...base, inflationShift: -0.01 })).toMatch(/above 0/)
    expect(validateParams({ ...base, inflationShift: ENGINE_MAX_INFLATION_SHIFT + 0.001 })).toMatch(/proven to converge/)
    const { overlay: _overlay, ...blind } = base
    expect(validateParams({ ...blind, inflationShift: 0.01 })).toMatch(/tax overlay/)
  })
})

describe('simulate carries the shift into the tax loop (the whole-file review: no arm ran it through simulate)', () => {
  // The market is held fixed here, so the only difference is the engine's own shift readers: every frozen line read lower
  // in today's dollars (more of the benefit taxed, the surtax and the Medicare surcharge lines nearer, the basis rising
  // slower). Without the hand-off to the loop the shifted run would be the plain run, byte for byte, and the stress would
  // keep only its market edit (the rosy side, up to about 2 points of the count at 3 points of inflation).
  it('`retired` at the top shift: some path ends lower than the same run with no shift', () => {
    const plan = buildSpineParams(DEV_SEEDS.retired)!
    expect(plan.overlay?.taxEnabled, 'the plan prices tax').toBe(true)
    const small = { ...plan, paths: 200 }
    const ends = (o: SimOutput) => {
      if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
      return o.distribution.terminalValuesReal
    }
    const before = ends(simulate(small, 11))
    const after = ends(simulate({ ...small, inflationShift: ENGINE_MAX_INFLATION_SHIFT }, 11))
    expect(after).toHaveLength(before.length)
    expect(after.some((v, i) => v < before[i]! - 1)).toBe(true)
  })
})
