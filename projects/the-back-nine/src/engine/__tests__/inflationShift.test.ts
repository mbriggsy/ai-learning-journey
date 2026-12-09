/**
 * Higher inflation in the engine (the engine-stresses plan's U6, R4, KTD6): one shift s added to the Trustees price path's
 * rate in every calendar year after the anchor, read by every figure the law fixes in dollars. Every oracle here is the
 * CLOSED FORM (`Math.pow` over the near-term and ultimate rates, each plus s), never the engine's own running product
 * (DND 012), and every frozen figure's expected value is its statute dollar amount over that closed-form level.
 *
 * What moves: the §86 lines, the senior bonus, the 3.8% surtax's line, the 0.9% tax's line, North Carolina's deduction, the
 * poverty row, the Medicare surcharge lines' price frame and the taxable basis' yearly step. What holds: everything the law
 * indexes (the brackets and the standard deduction, the wage base) and Medicare's Part B and Part D paths (KTD6.5).
 */
import { describe, expect, it } from 'vitest'
import { additionalMedicareTax, irmaa, medicareCostTrend, niit, seniorBonus, ssProvisionalThresholds } from '@engine/constants'
import { federalPovertyGuidelinesByCoverageYear } from '@engine/constants/health'
import { stateRateForYear, stateStandardDeductionFor } from '@engine/constants/stateTax'
import { cpiGrowth, cumulativePriceIndex, framePriceStep } from '@engine/priceIndex'
import { fplForHousehold, irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { netInvestmentIncomeTaxLine, ordinaryIncomeTax, seniorBonusFor, taxableSocialSecurity } from '@engine/taxCore'
import { stateIncomeTax, type StateTaxYearContext } from '@engine/stateTax'
import { payrollTaxForYear } from '@engine/payrollTax'
import { bracketEdgeFillHeadroom, type CommittedYearIncome } from '@engine/magiLandscape'
import { ENGINE_MAX_INFLATION_SHIFT, simulate, validateParams, type SimOutput } from '@engine/simulate'
import { buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'

const TREND = medicareCostTrend.value
const ANCHOR = TREND.anchorYear
const TABLE_EDGE = ANCHOR + TREND.premiums.length
const S = 0.01

/** The closed-form level at shift `s`: near-term years then ultimate years, each rate plus s, by Math.pow. */
function level(calendarYear: number, s: number): number {
  if (calendarYear <= ANCHOR) return 1
  const near = Math.min(calendarYear, TABLE_EDGE) - ANCHOR
  const ultimate = Math.max(0, calendarYear - TABLE_EDGE)
  return Math.pow(1 + TREND.cpiNearTermAvg + s, near) * Math.pow(1 + TREND.cpiUltimate + s, ultimate)
}

describe('the price path under a shift', () => {
  it('adds s to every year after the anchor, never to the anchor’s own step, and is the identity at and before it', () => {
    for (const y of [ANCHOR + 1, ANCHOR + 5, TABLE_EDGE, TABLE_EDGE + 1, ANCHOR + 40]) {
      expect(cumulativePriceIndex(y, S), `year ${y}`).toBeCloseTo(level(y, S), 9)
    }
    expect(cumulativePriceIndex(ANCHOR, S)).toBe(1)
    expect(cumulativePriceIndex(ANCHOR - 3, S)).toBe(1)
    // The step INTO the anchor year is the price rise already behind the household: unshifted.
    expect(cpiGrowth(ANCHOR - 1, ANCHOR, S)).toBe(cpiGrowth(ANCHOR - 1, ANCHOR, 0))
    expect(cpiGrowth(ANCHOR, ANCHOR + 1, S)).toBeCloseTo(1 + TREND.cpiNearTermAvg + S, 12)
  })

  it('keys its memo on the shift: unshifted, shifted, then unshifted again, each reads its own closed form', () => {
    const y = ANCHOR + 14
    const a = cumulativePriceIndex(y, 0)
    const b = cumulativePriceIndex(y, S)
    const c = cumulativePriceIndex(y, 0)
    expect(a).toBeCloseTo(level(y, 0), 9)
    expect(b).toBeCloseTo(level(y, S), 9)
    expect(c).toBe(a)
    expect(b).toBeGreaterThan(a * 1.1)
  })

  it('refuses a shift that is not a finite number (insight 010)', () => {
    expect(() => cumulativePriceIndex(ANCHOR + 3, Number.NaN)).toThrow(/finite/)
    expect(() => cpiGrowth(ANCHOR, ANCHOR + 3, Number.POSITIVE_INFINITY)).toThrow(/finite/)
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
    expect(taxableSocialSecurity(other, ss, 'mfj', y, S)).toBeCloseTo(0.5 * (other + ss / 2 - base1), 6)
    expect(taxableSocialSecurity(other, ss, 'mfj', y, 0)).toBe(0)
  })

  it('the senior bonus in 2027: $6,000 and the $150,000 phase-out start both over the shifted level', () => {
    const L = 1 + TREND.cpiNearTermAvg + S
    const sb = seniorBonus.value
    const magi = 160_000
    const expected = Math.max(0, sb.perPerson65Plus / L - sb.phaseOutRatePerDollar * Math.max(0, magi - sb.phaseOutStart.mfj / L))
    expect(seniorBonusFor('mfj', 1, magi, 2027, S)).toBeCloseTo(expected, 6)
    expect(seniorBonusFor('mfj', 1, magi, 2027, S)).toBeLessThan(seniorBonusFor('mfj', 1, magi, 2027, 0))
  })

  it('the 3.8% surtax’s line and the 0.9% tax’s line, each over the shifted level; the wage base and the payroll rates hold', () => {
    const y = 2035
    const L = level(y, S)
    expect(netInvestmentIncomeTaxLine('mfj', y, S)).toBeCloseTo(niit.value.thresholdMfj / L, 6)
    const wages = [300_000]
    const shifted = payrollTaxForYear(wages, 'mfj', y, S)
    const law = payrollTaxForYear(wages, 'mfj', y, 0)
    expect(shifted.additionalMedicare).toBeCloseTo(additionalMedicareTax.value.rate * (300_000 - additionalMedicareTax.value.thresholdMfj / L), 6)
    expect(shifted.socialSecurity).toBe(law.socialSecurity)
    expect(shifted.medicare).toBe(law.medicare)
  })

  it('North Carolina’s deduction over the shifted level; the rate holds', () => {
    const y = 2035
    const L = level(y, S)
    const ctx = (priceShift: number): StateTaxYearContext => ({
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
    expect(stateIncomeTax(ctx(S))).toBeCloseTo(expected, 6)
    expect(stateIncomeTax(ctx(S))).toBeGreaterThan(stateIncomeTax(ctx(0)))
  })

  it('the poverty row: a published row is a fixed nominal figure over its coverage year’s shifted level, held there past the newest row', () => {
    const newest = federalPovertyGuidelinesByCoverageYear[federalPovertyGuidelinesByCoverageYear.length - 1]!
    const g = newest.entry.value
    const expected = (g.base + g.perAdditionalPerson) / level(newest.coverageYear, S)
    expect(fplForHousehold(2, newest.coverageYear, S)).toBeCloseTo(expected, 6)
    expect(fplForHousehold(2, newest.coverageYear + 13, S)).toBe(fplForHousehold(2, newest.coverageYear, S))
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
      const b = irmaaScheduleAsCompared(irmaa.value, magiYear, S).tiers[top]!.singleMagiThreshold
      const c = irmaaScheduleAsCompared(irmaa.value, magiYear, 0).tiers[top]!.singleMagiThreshold
      expect(a, `MAGI ${magiYear}, law`).toBeCloseTo(line(magiYear, 0), 6)
      expect(b, `MAGI ${magiYear}, shifted`).toBeCloseTo(line(magiYear, S), 6)
      expect(c).toBe(a)
    }
    // Non-vacuous: the shift moves the line (the indexed nominal rises, and the MAGI year's level rises with it).
    expect(irmaaScheduleAsCompared(irmaa.value, 2026, S).tiers[top]!.singleMagiThreshold).not.toBe(
      irmaaScheduleAsCompared(irmaa.value, 2026, 0).tiers[top]!.singleMagiThreshold,
    )
  })

  it('the taxable basis’ yearly step is the shifted price rise into the next year (from the build year on)', () => {
    expect(framePriceStep(ANCHOR, ANCHOR, S)).toBeCloseTo(1 + TREND.cpiNearTermAvg + S, 12)
    expect(framePriceStep(ANCHOR, TABLE_EDGE + 5, S)).toBeCloseTo(1 + TREND.cpiUltimate + S, 12)
    expect(framePriceStep(ANCHOR + 2, ANCHOR, S)).toBe(1)
  })
})

describe('what the law indexes holds', () => {
  it('the brackets and the standard deduction: ordinary tax with no senior bonus is the same at any shift', () => {
    for (const y of [2026, 2035, 2060]) expect(ordinaryIncomeTax(140_000, 'mfj', 0, y, S)).toBe(ordinaryIncomeTax(140_000, 'mfj', 0, y, 0))
  })
})

describe('the rails aim at the shifted lines', () => {
  it('the bracket-edge fill leaves less room in 2027 under the shift: more of the benefit is taxed and the senior bonus is smaller', () => {
    const committed = (priceShift: number): CommittedYearIncome => ({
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
    const shifted = bracketEdgeFillHeadroom(committed(S))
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
