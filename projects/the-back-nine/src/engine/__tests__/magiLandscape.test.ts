/**
 * magiLandscape (P3·U11) — the rail-headroom translators + the readout geometry.
 *
 * EXTERNALLY-DERIVED FIXTURES (DND 012): every expected number below is hand-computed from
 * the PUBLISHED figures the constants pin (2025 HHS FPL base 15,650 + 5,500/person; the
 * 400%-FPL cliff = 4.0 × household FPL; Pub 915 MFJ thresholds 32k/44k with the 85% cap;
 * the 2026 CMS IRMAA tiers; Rev. Proc. 2025-32's 2026 and Rev. Proc. 2026-35's 2027 brackets + deductions; OBBBA senior bonus
 * 6,000/person phasing at 0.06 over 150k MFJ / 75k single) — never by running the module's
 * own formula back at itself.
 */
import { describe, it, expect } from 'vitest'
import {
  acaMagiAtFill,
  irmaaMagiAtFill,
  taxableIncomeAtFill,
  acaCliffFillHeadroom,
  acaCliffFillLanded,
  irmaaStepFillHeadroom,
  bracketEdgeFillHeadroom,
  cliffMagiFor,
  nextIrmaaStepLine,
  nextIrmaaStep,
  marginalOrdinaryRate,
  nextBracketEdgeAbove,
  subsidyLossPerDollar,
  bracketTopLineValue,
  medicareLineValue,
  marketplaceLimitLineValue,
  lineValueFor,
  lineAim,
  bracketTopFillRoom,
  medicareLineFillRoom,
  lineFillRoom,
  irmaaTierStepLine,
  medicareTierAim,
  medicareLineTierIndex,
  type CommittedYearIncome,
  type LineFrame,
} from '../magiLandscape'
import { acaTableForCoverageYear, fplForHousehold, irmaaScheduleAsCompared, irmaaTierSurchargeMonthly, IRMAA_ANCHOR_SCALES } from '../healthOverlay'
import { acaApplicablePercentage, acaApplicablePercentageEnhanced, irmaa, medicareCostTrend } from '@engine/constants'
import { overlayYearContext, type Household, type HouseholdYear } from '@engine/taxOverlay'
import { priceShiftFor } from '@engine/priceIndex'
import { bracketsFor } from '@engine/taxCore'
import { CONVERSION_LINES, isMedicareLine } from '@shared/model'

const MFJ = 'mfj' as const
const SINGLE = 'single' as const

// The IRMAA tier positions are READ from the canonical table (the single-source gate forbids
// re-typing a pinned dated figure, even here) — the hand-derived arithmetic below derives the
// EXPECTED headrooms/deltas FROM these anchors by an independent path (DND 012).
const TIER1_MFJ = irmaa.value.tiers[0]!.mfjMagiThreshold // 218,000 (2026 CMS)
const TIER2_MFJ = irmaa.value.tiers[1]!.mfjMagiThreshold // 274,000
const TIER1_SINGLE = irmaa.value.tiers[0]!.singleMagiThreshold // 109,000

// THE PRICE FRAME (2026-09-26): every tier reader takes the schedule AS COMPARED for its MAGI year.
// `ID` is the identity frame (MAGI 2024 → bill 2026, the pinned lines) for the readout-geometry arms;
// a rail fixture passes its OWN year (`cmp(c)`). The ctx default MAGI year 2026 bills in 2028. Tier 1 by the
// statute's form (§1395r(i)(5)(A)+(B)), Augusts counted by hand (insight 138): $85,000 × the CPI-U rise since August 2018
// (1.3224 to August 2026, CMS's 2027 table) × one Trustees year per later August, to four places, then rounded to $1,000.
// Bill 2028 has ONE: 85,000 × 1.3543 = $115,000, $230,000 joint, at r = 2.41 % (compounding 2026's line misses: $228,000).
const ID = irmaaScheduleAsCompared(irmaa.value, 2024, 0)
const cmp = (c: CommittedYearIncome) => irmaaScheduleAsCompared(irmaa.value, c.calendarYear, 0)
const CPI = medicareCostTrend.value.cpiNearTermAvg
const round1000 = (x: number) => Math.round(x / 1_000) * 1_000
const tier1Single = (projectedAugusts: number) => round1000((85_000 * Math.round(10_000 * 1.3224 * (1 + CPI) ** projectedAugusts)) / 10_000)
const TIER1_MFJ_BILL2028 = 2 * tier1Single(1)
// Gap 6's U5 (the published-line aim): MAGI 2026's aim is bill 2027's line, CMS's printed table ("2027 Medicare Parts A
// & B Premiums and Deductibles", read 2026-12-04): $112,000 single, $224,000 joint — typed from CMS, never the engine.
const AIM_TIER1_MFJ_2026 = 224_000

const ctx = (over: Partial<CommittedYearIncome>): CommittedYearIncome => ({
  rmd: 0,
  conversion: 0,
  ongoingTaxable: 0,
  ssBenefit: 0,
  filing: MFJ,
  count65: 0,
  // In-window default (the sunset unit): every hand-derived fixture in this file was derived
  // WITH the senior bonus priced, so they anchor 2026. Sunset-year arms override explicitly.
  calendarYear: 2026,
  priceShift: 0,
  ...over,
})

// Hand-derived: household-of-2 FPL = 15,650 + 5,500 = 21,150; cliff = 4.0 × 21,150 = 84,600.
const FPL_2 = 21_150
const CLIFF_2 = 84_600

describe('the fill-model metrics', () => {
  it('acaMagiAtFill counts the FULL SS benefit and is linear above the RMD (fill below the forced RMD is free)', () => {
    const c = ctx({ rmd: 10_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    // f = 0 and f = rmd read identically — the RMD is distributed regardless.
    expect(acaMagiAtFill(c, 0)).toBe(65_000)
    expect(acaMagiAtFill(c, 10_000)).toBe(65_000)
    // one dollar above the RMD adds exactly one ACA-MAGI dollar (full-SS add-back has no phase-in).
    expect(acaMagiAtFill(c, 10_001)).toBe(65_001)
  })

  it('irmaaMagiAtFill counts only the Pub-915 TAXABLE SS portion (hand-worked worksheet: 40k benefit, 140k other → 34,000 taxable, the 85% cap binds)', () => {
    const c = ctx({ rmd: 40_000, conversion: 100_000, ssBenefit: 40_000 })
    // provisional = 140,000 + 20,000 = 160,000 > 44,000 ⇒ min(0.85×40,000, 6,000 + 0.85×116,000) = 34,000.
    expect(irmaaMagiAtFill(c, 0)).toBe(174_000)
    // ACA-MAGI on the same context counts the full benefit: 140,000 + 40,000.
    expect(acaMagiAtFill(c, 0)).toBe(180_000)
  })

  it('taxableIncomeAtFill nets the full deduction stack (single 65+: 16,100 + 2,050 + 6,000 = 24,150 shelters the first 24,150)', () => {
    const c = ctx({ filing: SINGLE, count65: 1 })
    expect(taxableIncomeAtFill(c, 24_150)).toBe(0)
    expect(taxableIncomeAtFill(c, 24_151)).toBeCloseTo(1, 6)
  })
})

describe('acaCliffFillHeadroom (closed form — the linear full-SS metric)', () => {
  it('household-of-2 hand fixture: K = 84,600 − 20,000 − 5,000 − 30,000 = 29,600, and the fill lands EXACTLY on the (inclusive) cliff', () => {
    const c = ctx({ rmd: 10_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    const h = acaCliffFillHeadroom(c, CLIFF_2)
    expect(h).toBe(29_600)
    expect(acaMagiAtFill(c, h)).toBe(CLIFF_2) // exactly-at-400% is eligible (IRC §36B inclusive)
  })

  it('committed income alone over the cliff ⇒ the RMD, the free fill (conversion 30k + SS 60k already exceed K): a draw ceiling, never $0, which would refuse the RMD’s own cash', () => {
    expect(acaCliffFillHeadroom(ctx({ rmd: 10_000, conversion: 30_000, ssBenefit: 60_000 }), CLIFF_2)).toBe(10_000)
    expect(acaCliffFillHeadroom(ctx({ rmd: 0, conversion: 30_000, ssBenefit: 60_000 }), CLIFF_2)).toBe(0) // no RMD, no free fill
  })

  it('an RMD larger than the room ⇒ the RMD (the forced distribution eats the headroom; a fill up to it adds no income)', () => {
    const c = ctx({ rmd: 35_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    expect(acaCliffFillHeadroom(c, CLIFF_2)).toBe(35_000)
    expect(acaMagiAtFill(c, 0)).toBe(90_000) // baseline is genuinely over — consistent
    expect(acaMagiAtFill(c, 35_000)).toBe(acaMagiAtFill(c, 0)) // and the RMD's own fill adds nothing to it
  })

  it('acaCliffFillLanded: a judge that lands the closed form at or under keeps K bit for bit; one a float step over lands the fill at or under in the JUDGE’s sum; an RMD over by dust alone gives the RMD (its free fill)', () => {
    const c = ctx({ rmd: 10_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    expect(acaCliffFillLanded(c, CLIFF_2, (f) => acaMagiAtFill(c, f))).toBe(29_600)
    // A judge that re-sums one float step higher than the closed form (the solve's other order of addition).
    const step = 84_600 * Number.EPSILON
    const high = (f: number): number => acaMagiAtFill(c, f) + step
    const f = acaCliffFillLanded(c, CLIFF_2, high)
    expect(high(f)).toBeLessThanOrEqual(CLIFF_2)
    expect(f).toBeLessThan(29_600)
    expect(f).toBeGreaterThan(29_600 - 1e-9)
    // The RMD's own fill is over in the judge's sum: nothing a fill does can bring the year down.
    const atRmd = ctx({ rmd: 29_600, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    expect(acaCliffFillLanded(atRmd, CLIFF_2, (g) => acaMagiAtFill(atRmd, g) + step)).toBe(29_600)
    // And a committed-over year lands on its RMD in any judge's sum.
    const over = ctx({ rmd: 35_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    expect(acaCliffFillLanded(over, CLIFF_2, (g) => acaMagiAtFill(over, g))).toBe(35_000)
  })

  it('cliffMagiFor derives the cliff from the ACTIVE table (84,600 reverted; null enhanced — no cliff exists)', () => {
    expect(cliffMagiFor(acaApplicablePercentage.value, fplForHousehold(2, 2026, 0))).toBe(CLIFF_2)
    expect(cliffMagiFor(acaApplicablePercentageEnhanced.value, fplForHousehold(2, 2026, 0))).toBeNull()
  })
})

describe('irmaaStepFillHeadroom (bisection over the Pub-915-coupled metric)', () => {
  it('hand fixture (85% cap bound), MAGI year 2026: baseline 174,000 → the AIM, CMS’s printed 2027 tier-1 MFJ line (224,000, bill 2027, printed the November of 2026) → headroom = 40,000 (rmd) + 50,000 = 90,000; the line that income meets (bill 2028, 230,000) sits $6,000 above', () => {
    expect(TIER1_MFJ_BILL2028).toBe(230_000)
    const c = ctx({ rmd: 40_000, conversion: 100_000, ssBenefit: 40_000 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(h).toBeCloseTo(40_000 + (AIM_TIER1_MFJ_2026 - 174_000), 3)
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(AIM_TIER1_MFJ_2026, 3) // landing AT the printed exclusive line is safe
    expect(irmaaTierStepLine(cmp(c), 0, MFJ).lastSafeMagi, 'the line the bill reads is unmoved').toBeCloseTo(TIER1_MFJ_BILL2028, 6)
  })

  it('a far MAGI year (2030 → bill 2032): the line is round1000($85,000 × 1.3224 × (1 + r)⁵) ÷ index(2030) — five projected Augusts over four years of price level — and the rail stops at bill 2031’s, one August fewer', () => {
    const level = (y: number) => (1 + CPI) ** (y - 2026)
    const augusts = 2032 - 1 - 2026
    const line = (2 * tier1Single(augusts)) / level(2030)
    expect(line).toBeCloseTo(230_921.44, 1) // 2 × 127,000 ÷ 1.0241⁴
    const c = ctx({ conversion: 150_000, calendarYear: 2030 })
    expect(irmaaTierStepLine(cmp(c), 0, MFJ).lastSafeMagi, 'the line the bill reads').toBeCloseTo(line, 3)
    expect(line).toBeGreaterThan(TIER1_MFJ)
    // The AIM (gap 6's U5): bill 2031's line over 2030's level. The statute's form, counted by hand: $85,000 × the CPI-U
    // factor from August 2018 to August 2030 — 1.3224 realized to August 2026 (CMS's 2027 table), × four projected
    // Augusts at the Trustees' rate, = 1.4546 to four places — rounded after: $124,000 single, $248,000 joint.
    const factor = Math.round(10_000 * 1.3224 * (1 + CPI) ** 4) / 10_000
    expect(factor).toBe(1.4546)
    const aim = (2 * round1000(85_000 * factor)) / level(2030)
    expect(aim).toBeCloseTo(225_466.6, 1) // 2 × 124,000 ÷ 1.0241⁴
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(aim, 3)
  })

  it('the rail REFUSES a schedule compared for another MAGI year (a desynced clock fails loud, never a silent frame)', () => {
    const c = ctx({ conversion: 150_000, calendarYear: 2030 })
    expect(() => irmaaStepFillHeadroom(c, ID)).toThrow(/MAGI year/)
  })

  it('both Medicare rails REFUSE a schedule compared in another frame: a plan built in another year, a stress copy, or one shift’s points under another first year', () => {
    // Income of MAGI year 2030 each time, so the year guard passes and only the frame differs. The same nominal line sits a
    // price rise apart between the frames (2030's line over four years of prices, or three), so a mix would be silent.
    const frames = [0, priceShiftFor(undefined, 2027, undefined), priceShiftFor(0.02, 2026, undefined), priceShiftFor(0.02, 2027, undefined)] as const
    expect(new Set(frames).size, 'premise: four distinct frames').toBe(4)
    for (const own of frames) {
      const c = ctx({ conversion: 150_000, calendarYear: 2030, priceShift: own })
      for (const other of frames) {
        const schedule = irmaaScheduleAsCompared(irmaa.value, 2030, other)
        const label = `${JSON.stringify(own)} income, ${JSON.stringify(other)} schedule`
        if (other === own) {
          expect(irmaaStepFillHeadroom(c, schedule), label).toBeGreaterThan(0)
          expect(medicareLineFillRoom(c, 'medicare-1', schedule), label).toBeGreaterThan(0)
        } else {
          expect(() => irmaaStepFillHeadroom(c, schedule), label).toThrow(/irmaaStepFillHeadroom: the schedule is compared in the frame/)
          expect(() => medicareLineFillRoom(c, 'medicare-1', schedule), label).toThrow(/medicareLineFillRoom: the schedule is compared in the frame/)
        }
      }
    }
  })

  it('baseline above the frozen top tier ⇒ +Infinity (no next step — the rail does not bind)', () => {
    const c = ctx({ conversion: 800_000 })
    expect(irmaaStepFillHeadroom(c, cmp(c))).toBe(Number.POSITIVE_INFINITY)
  })

  it('the TOP tier’s line is INCLUSIVE ("at least" — §1395r(i)(3)(C)(i)(III)): the rail stops one whole dollar UNDER it, and the landed MAGI bills tier 4, not the 85 % tier', () => {
    // The joint top line typed from the statute (150 % of $500,000 — DND-012), never read from the table.
    const topLine = 1.5 * 500_000
    // SS-free, no RMD: IRMAA-MAGI = conversion + fill, a slope-1 line — baseline 600,000 sits in tier 4.
    // MAGI year 2024 → bill 2026: the identity frame, so the line IS the statute's $750,000.
    const c = ctx({ conversion: 600_000, calendarYear: 2024 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(h).toBeCloseTo(topLine - 1 - 600_000, 3)
    expect(irmaaMagiAtFill(c, h)).toBeLessThanOrEqual(topLine - 1)
    // The bill at the landed MAGI is still tier 4 — the rail's promise ("still under the step") is true.
    expect(irmaaTierSurchargeMonthly(irmaaMagiAtFill(c, h), MFJ, cmp(c), IRMAA_ANCHOR_SCALES)).toBe(
      irmaaTierSurchargeMonthly(irmaaMagiAtFill(c, 0), MFJ, cmp(c), IRMAA_ANCHOR_SCALES),
    )
  })

  it('the top line at MAGI 2026: the line it meets is RE-INDEXED (bill 2028: 1.5 × round1000(500,000 × (1 + r)) = $768,000), but the AIM is bill 2027’s, still frozen (§1395r(i)(5)(C): 1.5 × $500,000 = $750,000) — the rail stops one NOMINAL dollar under the aim', () => {
    const topLine = 1.5 * round1000(500_000 * (1 + CPI))
    expect(topLine).toBe(768_000)
    const c = ctx({ conversion: 600_000 })
    expect(irmaaTierStepLine(cmp(c), 4, MFJ).threshold, 'the line the bill reads').toBeCloseTo(topLine, 6)
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(1.5 * 500_000 - 1, 3) // index(2026) = 1: one nominal dollar is one real dollar
  })

  it('baseline exactly AT the aim ⇒ only the free below-RMD zone remains (the aim is the last safe dollar of an exclusive line)', () => {
    // ord(0) = the aim exactly (CMS's printed 2027 tier-1 joint line), with no SS.
    const c = ctx({ rmd: 18_000, conversion: AIM_TIER1_MFJ_2026 - 18_000 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    // fill below the forced RMD adds no MAGI — the headroom is exactly that free zone.
    expect(h).toBeCloseTo(18_000, 3)
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(AIM_TIER1_MFJ_2026, 3)
  })

  it('baseline between the aim and the line (KTD7) ⇒ the rail stops at the free below-RMD zone, the same as AT the aim: no added income, never a fill toward the line, never $0', () => {
    // ord(0) = the bill-2028 line itself: $6,000 past the aim, still under the line the bill reads.
    const c = ctx({ rmd: 18_000, conversion: TIER1_MFJ_BILL2028 - 18_000 })
    // The rail is the bracket-fill order's pre-tax DRAW ceiling: $0 would refuse to spend the RMD's own cash and sell
    // the taxable account instead, whose gains raise the year over the line (b9-15, fillToLine.pbt's counterexample).
    expect(irmaaStepFillHeadroom(c, cmp(c))).toBe(18_000)
    expect(irmaaMagiAtFill(c, 18_000), 'the free zone adds nothing').toBe(irmaaMagiAtFill(c, 0))
    // The conversion room stays $0 (a conversion adds income one for one; the line search floors room − RMD at 0).
    expect(medicareLineFillRoom(c, 'medicare-1', cmp(c))).toBe(0)
  })
})

describe('bracketEdgeFillHeadroom (bisection through the deduction stack)', () => {
  it('sheltered single 65+ hand fixture: D = 24,150 flat below the phase-out, edge 12,400 ⇒ headroom 36,550', () => {
    const c = ctx({ filing: SINGLE, count65: 1 })
    const h = bracketEdgeFillHeadroom(c)
    expect(h).toBeCloseTo(36_550, 3)
    expect(taxableIncomeAtFill(c, h)).toBeCloseTo(12_400, 3)
  })

  it('phase-out-band MFJ hand fixture: taxable = 1.12·AGI − 65,500 in the senior-bonus band (EACH spouse’s $6,000 phases separately — Schedule 1-A) ⇒ AGI* = 276,900/1.12, headroom = AGI* − 160,000', () => {
    const c = ctx({ ongoingTaxable: 160_000, count65: 2 })
    // IRS Schedule 1-A lines 32–37: line 35 = 6,000 − 0.06 × (MAGI − 150,000), entered once PER spouse.
    // baseline: D(160,000) = 35,500 + 2 × (6,000 − 0.06×10,000) = 46,300 → taxable 113,700 → next edge 211,400.
    // In the band: taxable = AGI − 35,500 − 2(6,000 − 0.06(AGI − 150,000)) = 1.12·AGI − 65,500.
    // (Until 2026-09-25 the pooled one-$12,000 reading: 1.06·AGI − 56,500, AGI* = 267,900/1.06 — rosy.)
    expect(taxableIncomeAtFill(c, 0)).toBe(113_700)
    const agiStar = 276_900 / 1.12 // ≈ 247,232.14
    expect(6_000 - 0.06 * (agiStar - 150_000), 'each spouse’s bonus is still live at the edge (the band algebra holds)').toBeGreaterThan(0)
    const h = bracketEdgeFillHeadroom(c)
    expect(h).toBeCloseTo(agiStar - 160_000, 2)
    expect(taxableIncomeAtFill(c, h)).toBeCloseTo(211_400, 2)
  })

  it('baseline in the open top band ⇒ +Infinity', () => {
    expect(bracketEdgeFillHeadroom(ctx({ conversion: 900_000 }))).toBe(Number.POSITIVE_INFINITY)
  })
})

describe('a home sale’s committed gain (gap 5’s U9, KTD8): every MAGI read, never the ordinary income the bracket edge compares', () => {
  it('the metrics: ACA-MAGI adds the gain whole; IRMAA-MAGI adds it and the §86 share it pulls in; ordinary taxable income takes only the §86 share', () => {
    // 2026, MFJ, under 65, a $20,000 pension and $30,000 of Social Security. Without the gain: provisional 20,000 +
    // 15,000 = 35,000, $3,000 into the 50 % band ⇒ 1,500 of SS taxed. With a $100,000 gain: provisional 135,000 ⇒ the
    // 85 % cap, 25,500 taxed. Taxable income at fill 0 is the ORDINARY part only: 20,000 + 25,500 − 32,200 = 13,300 (the
    // gain stacks on top in the cap-gains worksheet, never in the ordinary brackets).
    const c = ctx({ ongoingTaxable: 20_000, ssBenefit: 30_000 })
    const g = { ...c, committedGain: 100_000 }
    expect(acaMagiAtFill(c, 0)).toBe(50_000)
    expect(acaMagiAtFill(g, 0)).toBe(150_000)
    expect(irmaaMagiAtFill(c, 0)).toBe(21_500)
    expect(irmaaMagiAtFill(g, 0)).toBe(145_500)
    expect(taxableIncomeAtFill(c, 0)).toBe(0) // 21,500 under the 32,200 deduction
    expect(taxableIncomeAtFill(g, 0)).toBe(13_300)
  })

  it('the deduction reads the gain-inclusive MAGI: a both-65+ couple’s senior bonuses phase out on the gain though the gain is no ordinary income', () => {
    // 2026, both 65+, $100,000 of ordinary income: D = 32,200 + 2 × 1,650 + 2 × 6,000 = 47,500 at MAGI 100,000 ⇒ taxable
    // 52,500. A $200,000 gain puts MAGI at 300,000, past $250,000 where each bonus is gone ⇒ D = 35,500 ⇒ taxable 64,500.
    const c = ctx({ ongoingTaxable: 100_000, count65: 2 })
    expect(taxableIncomeAtFill(c, 0)).toBe(52_500)
    expect(taxableIncomeAtFill({ ...c, committedGain: 200_000 }, 0)).toBe(64_500)
  })

  it('the bracket edge: the same headroom with and without the gain where neither the bonus nor §86 can move (2029, under 65, no benefit)', () => {
    const c = ctx({ ongoingTaxable: 50_000, calendarYear: 2029 })
    expect(bracketEdgeFillHeadroom({ ...c, committedGain: 250_000 })).toBe(bracketEdgeFillHeadroom(c))
  })

  it('the bracket edge moves through the senior-bonus phase-out: the headroom falls by exactly the two bonuses the gain phases out', () => {
    // From the arm above: without the gain taxable(f) = 52,500 + f while MAGI stays under the $150,000 phase-out start,
    // so the 100,800 edge is met at f = 48,300 (MAGI 148,300). With the $200,000 gain the bonus is gone at every fill:
    // taxable(f) = 64,500 + f ⇒ f = 36,300. 12,000 apart.
    const c = ctx({ ongoingTaxable: 100_000, count65: 2 })
    expect(bracketEdgeFillHeadroom(c)).toBeCloseTo(48_300, 3)
    expect(bracketEdgeFillHeadroom({ ...c, committedGain: 200_000 })).toBeCloseTo(36_300, 3)
  })

  it('the bracket edge moves through the §86 share: the gain pulls the benefit to its cap, and the headroom shrinks to the room the capped share leaves', () => {
    // 2026, MFJ, under 65, $20,000 pension, $40,000 benefit. Without the gain: from f = 4,000 the provisional is past
    // 44,000 and taxable(f) = 20,000 + f + 6,000 + 0.85 (f − 4,000) − 32,200 = 1.85 f − 9,600, so the 24,800 edge is met
    // at f = 34,400 / 1.85 ≈ 18,594.59 (the share still under its 34,000 cap there). With a $100,000 gain the share sits
    // at the 85 % cap (34,000) from f = 0: taxable(f) = 20,000 + f + 34,000 − 32,200 = 21,800 + f ⇒ f = 3,000.
    const c = ctx({ ongoingTaxable: 20_000, ssBenefit: 40_000 })
    expect(bracketEdgeFillHeadroom(c)).toBeCloseTo(34_400 / 1.85, 3)
    expect(bracketEdgeFillHeadroom({ ...c, committedGain: 100_000 })).toBeCloseTo(3_000, 3)
  })

  it('the ACA cliff sits lower by the gain: K = cliff − conversion − other income − Social Security − the gain (29,600 − 10,000)', () => {
    const c = ctx({ rmd: 10_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    const g = { ...c, committedGain: 10_000 }
    expect(acaCliffFillHeadroom(g, CLIFF_2)).toBe(19_600)
    expect(acaMagiAtFill(g, 19_600)).toBe(CLIFF_2)
    // Committed income over the cliff once the gain lands: an RMD of $25,000 beside a $10,000 gain leaves no room past
    // the RMD's own free fill.
    expect(acaCliffFillHeadroom({ ...g, rmd: 25_000 }, CLIFF_2)).toBe(25_000)
  })

  it('the IRMAA step sits lower by the gain (no benefit, so the metric shifts by the gain exactly)', () => {
    const c = ctx({ conversion: 150_000, calendarYear: 2030 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    const g = { ...c, committedGain: 20_000 }
    expect(irmaaStepFillHeadroom(g, cmp(g))).toBeCloseTo(h - 20_000, 3)
  })
})

describe('the yearly yield’s committed parts (the yearly yield build’s U4, KTD8): the ordinary part on the bracket edge, tax-free interest on the health rails only', () => {
  it('the ordinary yield lowers the room under the bracket edge one for one: $50,000 of pension leaves 24,800 − 17,800 = 7,000; $3,600 of interest beside it, 3,400', () => {
    // 2026, MFJ, under 65, no benefit: taxable at fill 0 = 50,000 − 32,200 = 17,800, the 10 % edge at 24,800. The yield's
    // ordinary part rides `ongoingTaxable` (KTD8), so 53,600 − 32,200 = 21,400 ⇒ 3,400 of room.
    const c = ctx({ ongoingTaxable: 50_000 })
    expect(bracketEdgeFillHeadroom(c)).toBeCloseTo(7_000, 3)
    expect(bracketEdgeFillHeadroom({ ...c, ongoingTaxable: 50_000 + 3_600 })).toBeCloseTo(3_400, 3)
  })

  it('tax-free interest with no benefit: both health incomes rise by it, the bracket edge’s room and taxable income are unmoved bit for bit, and the cliff’s closed form stops that many dollars sooner', () => {
    const c = ctx({ rmd: 10_000, conversion: 20_000, ongoingTaxable: 5_000 })
    const t = { ...c, committedTaxFree: 1_800 }
    expect(acaMagiAtFill(t, 7_000)).toBe(acaMagiAtFill(c, 7_000) + 1_800)
    expect(irmaaMagiAtFill(t, 7_000)).toBe(irmaaMagiAtFill(c, 7_000) + 1_800)
    expect(Object.is(taxableIncomeAtFill(t, 7_000), taxableIncomeAtFill(c, 7_000))).toBe(true)
    expect(Object.is(bracketEdgeFillHeadroom(t), bracketEdgeFillHeadroom(c))).toBe(true)
    // K = cliff − conversion − other income − 0 benefit − the interest: (84,600 − 20,000 − 5,000) − 1,800 = 57,800.
    expect(acaCliffFillHeadroom(c, CLIFF_2)).toBe(59_600)
    expect(acaCliffFillHeadroom(t, CLIFF_2)).toBe(57_800)
  })

  it('tax-free interest beside a benefit: it lifts §86’s provisional, so the taxable share — and with it IRMAA-MAGI and the bracket room — moves by Pub 915’s figure, never by the interest itself', () => {
    // 2026, MFJ, under 65, a $20,000 pension and $40,000 of Social Security. Pub 915 Worksheet 1 at fill 0: line 6 =
    // 20,000 + 20,000 = 40,000 ⇒ 0.5 × 8,000 = 4,000 taxable. With $1,800 of tax-exempt interest on line 4: 41,800 ⇒
    // 0.5 × 9,800 = 4,900. IRMAA-MAGI: 24,000 → 20,000 + 4,900 + 1,800 = 26,700; ACA-MAGI: 60,000 → 61,800.
    const c = ctx({ ongoingTaxable: 20_000, ssBenefit: 40_000 })
    const t = { ...c, committedTaxFree: 1_800 }
    expect(irmaaMagiAtFill(c, 0)).toBe(24_000)
    expect(irmaaMagiAtFill(t, 0)).toBe(26_700)
    expect(acaMagiAtFill(t, 0)).toBe(61_800)
    // At a fill of $50,000 both provisionals are past the 85 % cap (34,000 taxed either way): AGI, and so taxable
    // income, are the same with and without the interest — 70,000 + 34,000 − 32,200 = 71,800.
    expect(taxableIncomeAtFill(c, 50_000)).toBe(71_800)
    expect(taxableIncomeAtFill(t, 50_000)).toBe(71_800)
    // Below the cap the interest pulls the share in sooner, so the room under the 10 % edge shrinks.
    expect(bracketEdgeFillHeadroom(t)).toBeLessThan(bracketEdgeFillHeadroom(c))
  })

  it('a long-term yield beside a sale’s slice rides `committedGain` summed: every MAGI read, never the bracket edge’s ordinary income', () => {
    const c = ctx({ ongoingTaxable: 50_000, calendarYear: 2029 })
    expect(bracketEdgeFillHeadroom({ ...c, committedGain: 7_200 + 0 })).toBe(bracketEdgeFillHeadroom(c))
    expect(acaMagiAtFill({ ...c, committedGain: 7_200 }, 0)).toBe(50_000 + 7_200)
  })
})

describe('the readout geometry', () => {
  it('nextIrmaaStepLine: an EXCLUSIVE line — at-line returns it (the next dollar crosses), lastSafeMagi IS the line; above it, the next tier; above the top, null', () => {
    expect(nextIrmaaStepLine(TIER1_MFJ - 1, MFJ, ID)).toEqual({ threshold: TIER1_MFJ, lastSafeMagi: TIER1_MFJ })
    expect(nextIrmaaStepLine(TIER1_MFJ, MFJ, ID)).toEqual({ threshold: TIER1_MFJ, lastSafeMagi: TIER1_MFJ })
    expect(nextIrmaaStepLine(TIER1_MFJ + 1, MFJ, ID)?.threshold).toBe(TIER2_MFJ)
    expect(nextIrmaaStepLine(800_000, MFJ, ID)).toBeNull()
    expect(nextIrmaaStepLine(TIER1_SINGLE - 1, SINGLE, ID)?.threshold).toBe(TIER1_SINGLE)
  })

  it('nextIrmaaStepLine: the INCLUSIVE top line — the threshold stays the statute’s line (the words quote it), lastSafeMagi is one whole dollar under it, and ON the line the step has already fired (null)', () => {
    const topLine = 1.5 * 500_000 // §1395r(i)(3)(C)(ii): 150 % of $500,000 for a joint return (DND-012)
    expect(nextIrmaaStepLine(600_000, MFJ, ID)).toEqual({ threshold: topLine, lastSafeMagi: topLine - 1 })
    expect(nextIrmaaStepLine(topLine - 1, MFJ, ID)).toEqual({ threshold: topLine, lastSafeMagi: topLine - 1 })
    expect(nextIrmaaStepLine(topLine, MFJ, ID)).toBeNull()
    expect(nextIrmaaStepLine(500_000, SINGLE, ID)).toBeNull()
  })

  it('nextIrmaaStep toward the inclusive top line: the readout names the statute’s line and prices the crossing ON it (tier 4 → 5: 578.0 − 529.6 = 48.4/mo)', () => {
    const topLine = 1.5 * 500_000
    const step = nextIrmaaStep(600_000, MFJ, ID, IRMAA_ANCHOR_SCALES)
    expect(step?.threshold).toBe(topLine)
    expect(step?.surchargeDeltaMonthlyPerPerson).toBeCloseTo(48.4, 6) // hand-differenced from the CMS 2026 releases
  })

  it('nextIrmaaStep prices the crossing through the ONE canonical tier lookup (tier-1 entry 95.7/mo; tier-1→2 delta 144.7/mo)', () => {
    expect(nextIrmaaStep(100_000, MFJ, ID, IRMAA_ANCHOR_SCALES)).toEqual({
      threshold: TIER1_MFJ,
      surchargeDeltaMonthlyPerPerson: 95.7, // tier-1 Part B + Part D surcharges, hand-summed from the CMS releases
    })
    const step2 = nextIrmaaStep(TIER1_MFJ + 1, MFJ, ID, IRMAA_ANCHOR_SCALES)
    expect(step2?.threshold).toBe(TIER2_MFJ)
    expect(step2?.surchargeDeltaMonthlyPerPerson).toBeCloseTo(144.7, 6) // tier-2 minus tier-1 combined surcharges, hand-differenced from the CMS releases
    expect(nextIrmaaStep(800_000, MFJ, ID, IRMAA_ANCHOR_SCALES)).toBeNull()
  })

  it('nextIrmaaStep prices the crossing at the scales it is GIVEN — the bill year’s, never the anchor’s by default (the register’s Tier 0 step-card crossing price)', () => {
    // A hand-built scale set (Part B ×2, Part D tier k ×(k + 3)) so each program’s share is visible.
    const scales = { partB: 2, partDByTier: [3, 4, 5, 6, 7] }
    const [t1, t2] = irmaa.value.tiers
    // tier 0 → 1: the whole tier-1 surcharge at the given scales (read, never re-typed — DND-012).
    expect(nextIrmaaStep(100_000, MFJ, ID, scales)?.surchargeDeltaMonthlyPerPerson).toBeCloseTo(
      t1!.partBSurchargeMonthly * 2 + t1!.partDSurchargeMonthly * 3,
      9,
    )
    // tier 1 → 2: tier 2 at its OWN Part D scale minus tier 1 at its own — the per-tier Part D reset
    // the scalar design could not represent.
    expect(nextIrmaaStep(TIER1_MFJ + 1, MFJ, ID, scales)?.surchargeDeltaMonthlyPerPerson).toBeCloseTo(
      (t2!.partBSurchargeMonthly * 2 + t2!.partDSurchargeMonthly * 4) - (t1!.partBSurchargeMonthly * 2 + t1!.partDSurchargeMonthly * 3),
      9,
    )
  })

  it('marginalOrdinaryRate reads the band the NEXT dollar lands in (exactly-at-edge → the next band)', () => {
    expect(marginalOrdinaryRate(0, MFJ, 2026, 0)).toBe(0.1)
    expect(marginalOrdinaryRate(24_799, MFJ, 2026, 0)).toBe(0.1)
    expect(marginalOrdinaryRate(24_800, MFJ, 2026, 0)).toBe(0.12)
    expect(marginalOrdinaryRate(800_000, MFJ, 2026, 0)).toBe(0.37)
    expect(marginalOrdinaryRate(12_400, SINGLE, 2026, 0)).toBe(0.12)
  })

  it('nextBracketEdgeAbove: the current band ceiling, or null in the open top band', () => {
    expect(nextBracketEdgeAbove(0, MFJ, 2026, 0)).toBe(24_800)
    expect(nextBracketEdgeAbove(113_100, MFJ, 2026, 0)).toBe(211_400)
    expect(nextBracketEdgeAbove(800_000, MFJ, 2026, 0)).toBeNull()
  })

  it('subsidyLossPerDollar in the flat 9.96% top band: each MAGI dollar costs 9.96¢ of PTC (hand: PTC drops 99.6 over a 1,000 step)', () => {
    // magi 80,000 → 3.78×FPL; magi 81,000 → 3.83×FPL: both inside the flat 3.0–4.0 band.
    expect(subsidyLossPerDollar(80_000, 12_000, FPL_2, acaApplicablePercentage.value)).toBeCloseTo(0.0996, 6)
  })

  it('subsidyLossPerDollar floors at 0 once the credit is exhausted (nothing left to lose)', () => {
    // Tiny benchmark: the contribution share exceeds the SLCSP at both probe points → PTC 0 → 0.
    expect(subsidyLossPerDollar(80_000, 1_000, FPL_2, acaApplicablePercentage.value)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// Gap 6's U1 (`docs/plans/features/fill-to-a-line-build-spec.md` KTD4, KTD6, KTD7): each line's value in a year's own
// frame, the aim at cushion 0, and the committed-frame room to a CHOSEN line. Expected figures typed from the published
// schedules (Rev. Proc. 2025-32's 2026 brackets, Rev. Proc. 2026-35's 2027 ones and $33,200 joint standard deduction, HHS's 2025 poverty guidelines,
// §1395r(i)'s indexing), never by running the helpers' own formula back at themselves (DND 012).
// ---------------------------------------------------------------------------
describe('gap 6 · the lines a conversion fills to: lineValueFor, lineAim, the room to a chosen line', () => {
  const STD_MFJ_2027 = 33_200 // Rev. Proc. 2026-35 §3.15(1)
  const frameOf = (over: Partial<LineFrame> = {}): LineFrame => ({
    calendarYear: 2026,
    priceShift: 0,
    filing: MFJ,
    irmaaSchedule: irmaaScheduleAsCompared(irmaa.value, 2030, 0),
    acaTable: acaApplicablePercentage.value,
    livingCount: 2,
    ...over,
  })

  it('a bracket top is the top of its rate band in the filing column: the 22% top is $211,400 joint and $105,700 single, bracketsFor’s own edges', () => {
    expect(bracketTopLineValue('bracket-22', MFJ, 2026, 0)).toBe(211_400)
    expect(bracketTopLineValue('bracket-22', SINGLE, 2026, 0)).toBe(105_700)
    expect(bracketTopLineValue('bracket-12', MFJ, 2026, 0)).toBe(100_800)
    expect(bracketTopLineValue('bracket-22', MFJ, 2026, 0)).toBe(bracketsFor(MFJ, 2026, 0)[2]!.upTo)
    expect(bracketTopLineValue('bracket-22', SINGLE, 2026, 0)).toBe(bracketsFor(SINGLE, 2026, 0)[2]!.upTo)
  })

  it('the 22% top in its year’s own frame: joint in 2027 and in the death year (the decedent is still on that year’s living set), single the year after', () => {
    const h: Household = { startCalendarYear: 2027, filing: MFJ, owner: { birthYear: 1962 }, spouse: { birthYear: 1964 } }
    // Year 1 (2028) is the spouse's death year: simulate keeps a person on the living set while t < their death offset,
    // so 2028 files jointly (§6013(a)(2)) and the owner files single from 2029 (no surviving-spouse rates: no child).
    const years: HouseholdYear[] = [{ living: [h.owner, h.spouse!] }, { living: [h.owner, h.spouse!] }, { living: [h.owner] }]
    const frame = priceShiftFor(undefined, h.startCalendarYear, undefined)
    const top22 = (t: number) => bracketTopLineValue('bracket-22', overlayYearContext(h, years, t, frame).filing, 2027 + t, frame)
    expect(overlayYearContext(h, years, 0, frame).calendarYear).toBe(2027)
    // The plan's dollars are 2027's, so its first year reads 2027's printed top as it stands (Rev. Proc. 2026-35: $218,250
    // joint, $109,125 single). The law raises the tops 0.28% a year slower than prices, so each later year keeps 0.9972 of
    // the one before.
    expect(top22(0)).toBe(218_250)
    expect(top22(1)).toBeCloseTo(218_250 * 0.9972, 6)
    expect(top22(2)).toBeCloseTo(109_125 * 0.9972 ** 2, 6)
  })

  it('the room to a CHOSEN bracket top from a year in the 12% band is the 22% top’s room, never the 12% top’s (the next-edge rail’s)', () => {
    // Joint, nobody 65, in 2027, in 2026 dollars: the deduction and both tops are 2027's prints over one year of prices
    // (1.0241), so taxable = 100,000 + f − 32,418.71, about 67,581 at f = 0 (the 12% band).
    const c = ctx({ ongoingTaxable: 100_000, calendarYear: 2027 })
    expect(taxableIncomeAtFill(c, 0)).toBeCloseTo(100_000 - STD_MFJ_2027 / 1.0241, 6)
    const room22 = (218_250 + STD_MFJ_2027) / 1.0241 - 100_000 // 145,532.66
    const room12 = (104_050 + STD_MFJ_2027) / 1.0241 - 100_000 // 34,020.12
    expect(bracketTopFillRoom(c, 'bracket-22')).toBeCloseTo(room22, 3)
    expect(bracketTopFillRoom(c, 'bracket-12')).toBeCloseTo(room12, 3)
    expect(bracketEdgeFillHeadroom(c), 'the next-edge rail stops at the 12% top').toBeCloseTo(room12, 3)
    expect(lineFillRoom(c, 'bracket-22', frameOf({ irmaaSchedule: irmaaScheduleAsCompared(irmaa.value, 2027, 0) }))).toBeCloseTo(room22, 3)
  })

  it('the room to a CHOSEN Medicare line from below tier 1 is tier 2’s room, never tier 1’s (the next-step rail’s)', () => {
    // Income year 2024 meets the pinned 2026 lines (the identity frame); no Social Security, so IRMAA income = 100,000 + f.
    // Tiers 1 and 2 are EXCLUSIVE lines ("more than"), so each last safe dollar is the line itself.
    const c = ctx({ conversion: 100_000, calendarYear: 2024 })
    expect(medicareLineFillRoom(c, 'medicare-2', cmp(c))).toBeCloseTo(TIER2_MFJ - 100_000, 3)
    expect(medicareLineFillRoom(c, 'medicare-1', cmp(c))).toBeCloseTo(TIER1_MFJ - 100_000, 3)
    expect(irmaaStepFillHeadroom(c, cmp(c)), 'the next-step rail stops at tier 1').toBeCloseTo(TIER1_MFJ - 100_000, 3)
    expect(lineFillRoom(c, 'medicare-2', frameOf({ irmaaSchedule: cmp(c) }))).toBeCloseTo(TIER2_MFJ - 100_000, 3)
    expect(() => medicareLineFillRoom(c, 'medicare-2', irmaaScheduleAsCompared(irmaa.value, 2030, 0)), 'a desynced clock').toThrow(/MAGI year/)
  })

  it('committed income already over the chosen line gets an explicit $0 (KTD7), never a negative room', () => {
    expect(bracketTopFillRoom(ctx({ ongoingTaxable: 300_000 }), 'bracket-22')).toBe(0)
    const over = ctx({ conversion: TIER1_MFJ + 1, calendarYear: 2024 })
    expect(medicareLineFillRoom(over, 'medicare-1', cmp(over))).toBe(0)
    const pastLimit = ctx({ conversion: CLIFF_2 + 1 })
    expect(lineFillRoom(pastLimit, 'marketplace-limit', frameOf({ irmaaSchedule: cmp(pastLimit) }))).toBe(0)
  })

  it('the Medicare helper: tier 1’s last safe dollar for income year 2030 is round1000($85,000 × 1.3224 × (1 + r)⁵) ÷ index(2030), joint and single, irmaaTierStepLine’s own figure', () => {
    // Bill 2032 carries five Augusts of CPI past the realized August 2026 (§1395r(i)(5)(A)+(B)); the 2030 price level is four
    // years of the Trustees’ rate. Tier 1 is EXCLUSIVE, so its last safe dollar is the line itself.
    const level2030 = (1 + CPI) ** 4
    const single = tier1Single(5) / level2030
    const joint = (2 * tier1Single(5)) / level2030
    const s2030 = irmaaScheduleAsCompared(irmaa.value, 2030, 0)
    expect(medicareLineValue('medicare-1', s2030, MFJ)).toBeCloseTo(joint, 6)
    expect(medicareLineValue('medicare-1', s2030, SINGLE)).toBeCloseTo(single, 6)
    expect(medicareLineValue('medicare-1', s2030, MFJ)).toBe(irmaaTierStepLine(s2030, 0, MFJ).lastSafeMagi)
    expect(medicareLineValue('medicare-1', s2030, SINGLE)).toBe(irmaaTierStepLine(s2030, 0, SINGLE).lastSafeMagi)
  })

  it('the marketplace helper: 400% of the poverty line for two living ($84,600) and for one ($62,600) in coverage 2026; none under rules with no limit or with healthcare off', () => {
    // HHS 2025: $15,650 for one, $5,500 per added person; × 4.0 (§36B(c)(1)(A)).
    expect(marketplaceLimitLineValue(acaApplicablePercentage.value, 2, 2026, 0)).toBe(CLIFF_2)
    expect(marketplaceLimitLineValue(acaApplicablePercentage.value, 1, 2026, 0)).toBe(62_600)
    expect(marketplaceLimitLineValue(acaApplicablePercentageEnhanced.value, 2, 2026, 0)).toBeNull()
    expect(lineValueFor('marketplace-limit', frameOf({ acaTable: undefined }))).toBeNull()
    expect(lineValueFor('marketplace-limit', frameOf({ livingCount: 1 }))).toBe(62_600)
  })

  it('the marketplace helper reads the frame’s own coverage year (gap 6’s U12): 2027 and later read the 2026 guidelines in 2026 dollars', () => {
    // HHS 2026: $15,960 for one, $5,680 per added person; × 4.0 = $86,560 for two, $63,840 for one, nominal 2027 dollars,
    // ÷ 2027's price level (one year of the Trustees' 2.41%). A year past the newest row holds it in real dollars.
    const level2027 = 1 + 0.0241
    for (const calendarYear of [2027, 2033]) {
      const frame = frameOf({ calendarYear, acaTable: acaTableForCoverageYear(false, calendarYear) })
      expect(lineValueFor('marketplace-limit', frame), `${calendarYear}`).toBeCloseTo(86_560 / level2027, 6)
      expect(lineValueFor('marketplace-limit', { ...frame, livingCount: 1 }), `${calendarYear}`).toBeCloseTo(63_840 / level2027, 6)
    }
  })

  it('lineAim is each bracket top’s and the marketplace limit’s own value (published before the year’s conversion, KTD7), and on a Medicare line the published-line aim, under its value (U5)', () => {
    for (const filing of [MFJ, SINGLE]) {
      const frame = frameOf({ filing })
      for (const line of CONVERSION_LINES) {
        if (isMedicareLine(line)) {
          expect(lineAim(line, frame), `${line} ${filing}`).toBe(medicareTierAim(frame.irmaaSchedule, medicareLineTierIndex(line), filing))
          expect(lineAim(line, frame)!, `${line} ${filing} sits under its line`).toBeLessThan(lineValueFor(line, frame)!)
        } else {
          expect(lineAim(line, frame), `${line} ${filing}`).toBe(lineValueFor(line, frame))
        }
      }
    }
    // The frame's schedule is MAGI 2030's: the first joint line's aim is bill 2031's (the far-year fixture above).
    expect(lineAim('medicare-1', frameOf())).toBeCloseTo(225_466.6, 1)
  })

  it('lineFillRoom refuses a frame from another filing (one year’s frame)', () => {
    expect(() => lineFillRoom(ctx({}), 'bracket-22', frameOf({ filing: SINGLE }))).toThrow(/the frame files single, the committed income mfj/)
  })
})
