/**
 * magiLandscape (P3·U11) — the rail-headroom translators + the readout geometry.
 *
 * EXTERNALLY-DERIVED FIXTURES (DND 012): every expected number below is hand-computed from
 * the PUBLISHED figures the constants pin (2025 HHS FPL base 15,650 + 5,500/person; the
 * 400%-FPL cliff = 4.0 × household FPL; Pub 915 MFJ thresholds 32k/44k with the 85% cap;
 * the 2026 CMS IRMAA tiers; Rev. Proc. 2025-32 brackets + deductions; OBBBA senior bonus
 * 6,000/person phasing at 0.06 over 150k MFJ / 75k single) — never by running the module's
 * own formula back at itself.
 */
import { describe, it, expect } from 'vitest'
import {
  acaMagiAtFill,
  irmaaMagiAtFill,
  taxableIncomeAtFill,
  acaCliffFillHeadroom,
  irmaaStepFillHeadroom,
  bracketEdgeFillHeadroom,
  cliffMagiFor,
  nextIrmaaStepLine,
  nextIrmaaStep,
  marginalOrdinaryRate,
  nextBracketEdgeAbove,
  subsidyLossPerDollar,
  type CommittedYearIncome,
} from '../magiLandscape'
import { fplForHousehold, irmaaScheduleAsCompared, irmaaTierSurchargeMonthly, IRMAA_ANCHOR_SCALES } from '../healthOverlay'
import { acaApplicablePercentage, acaApplicablePercentageEnhanced, irmaa, medicareCostTrend } from '@engine/constants'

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
// a rail fixture passes its OWN year (`cmp(c)`). The ctx default MAGI year 2026 bills in 2028, whose
// tiers-1–4 lines carry TWO Augusts of CPI past the pinned ones (their base is August 2025; bill 2028's
// line carries August 2027 — COUNTED from the statute, never read off the index, insight 138) — hand-
// derived here from the READ Trustees rate: tier 1 MFJ = 2 × round1000(109,000 × (1 + r)²) = 232,000 at
// r = 3.2 % (§1395r(i)(5)(A)+(B)).
const ID = irmaaScheduleAsCompared(irmaa.value, 2024)
const cmp = (c: CommittedYearIncome) => irmaaScheduleAsCompared(irmaa.value, c.calendarYear)
const CPI = medicareCostTrend.value.cpiNearTermAvg
const round1000 = (x: number) => Math.round(x / 1_000) * 1_000
const TIER1_MFJ_BILL2028 = 2 * round1000(TIER1_SINGLE * (1 + CPI) ** 2)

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

  it('committed income alone over the cliff ⇒ 0 (conversion 30k + SS 60k already exceed K)', () => {
    expect(acaCliffFillHeadroom(ctx({ rmd: 10_000, conversion: 30_000, ssBenefit: 60_000 }), CLIFF_2)).toBe(0)
  })

  it('an RMD larger than the room ⇒ 0 (the forced distribution eats the headroom before any discretionary fill)', () => {
    const c = ctx({ rmd: 35_000, conversion: 20_000, ongoingTaxable: 5_000, ssBenefit: 30_000 })
    expect(acaCliffFillHeadroom(c, CLIFF_2)).toBe(0)
    expect(acaMagiAtFill(c, 0)).toBe(90_000) // baseline is genuinely over — consistent
  })

  it('cliffMagiFor derives the cliff from the ACTIVE table (84,600 reverted; null enhanced — no cliff exists)', () => {
    expect(cliffMagiFor(acaApplicablePercentage.value, fplForHousehold(2))).toBe(CLIFF_2)
    expect(cliffMagiFor(acaApplicablePercentageEnhanced.value, fplForHousehold(2))).toBeNull()
  })
})

describe('irmaaStepFillHeadroom (bisection over the Pub-915-coupled metric)', () => {
  it('hand fixture (85% cap bound), MAGI year 2026 → bill 2028: baseline 174,000 → the 2028 tier-1 MFJ line (232,000) → headroom = 40,000 (rmd) + 58,000 = 98,000 (the anchor frame gave 84,000, the one-CPI-year-low frame 90,000 — the price gap)', () => {
    expect(TIER1_MFJ_BILL2028).toBe(232_000)
    const c = ctx({ rmd: 40_000, conversion: 100_000, ssBenefit: 40_000 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(h).toBeCloseTo(40_000 + (TIER1_MFJ_BILL2028 - 174_000), 3)
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(TIER1_MFJ_BILL2028, 3) // landing AT an exclusive line is safe
  })

  it('a far MAGI year (2030 → bill 2032): the rail stops at round1000(line × (1 + r)⁶) ÷ index(2030) — six Augusts past the August-2025 base over four years of price level: about two years of CPI above the pinned line', () => {
    const level = (y: number) => (1 + CPI) ** (y - 2026)
    const augusts = 2032 - 1 - 2025
    const line = (2 * round1000(TIER1_SINGLE * (1 + CPI) ** augusts)) / level(2030)
    expect(line).toBeCloseTo(232_747.56, 1) // 2 × 132,000 ÷ 1.032⁴
    const c = ctx({ conversion: 150_000, calendarYear: 2030 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(line, 3)
    expect(line).toBeGreaterThan(TIER1_MFJ)
  })

  it('the rail REFUSES a schedule compared for another MAGI year (a desynced clock fails loud, never a silent frame)', () => {
    const c = ctx({ conversion: 150_000, calendarYear: 2030 })
    expect(() => irmaaStepFillHeadroom(c, ID)).toThrow(/MAGI year/)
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

  it('the RE-INDEXED top line (MAGI 2026 → bill 2028: 1.5 × round1000(500,000 × (1 + r)) = $774,000): the rail stops one NOMINAL dollar under it', () => {
    const topLine = 1.5 * round1000(500_000 * (1 + CPI))
    expect(topLine).toBe(774_000)
    const c = ctx({ conversion: 600_000 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(topLine - 1, 3) // index(2026) = 1: one nominal dollar is one real dollar
  })

  it('baseline exactly AT a threshold ⇒ only the free below-RMD zone remains (crossing fires strictly above)', () => {
    // ord(0) = the 2028 tier-1 line exactly, with no SS: baseline sits exactly on the first MFJ line.
    const c = ctx({ rmd: 18_000, conversion: TIER1_MFJ_BILL2028 - 18_000 })
    const h = irmaaStepFillHeadroom(c, cmp(c))
    // fill below the forced RMD adds no MAGI — the headroom is exactly that free zone.
    expect(h).toBeCloseTo(18_000, 3)
    expect(irmaaMagiAtFill(c, h)).toBeCloseTo(TIER1_MFJ_BILL2028, 3)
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
    // Committed income over the cliff once the gain lands: an RMD of $25,000 beside a $10,000 gain leaves nothing.
    expect(acaCliffFillHeadroom({ ...g, rmd: 25_000 }, CLIFF_2)).toBe(0)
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
    expect(marginalOrdinaryRate(0, MFJ)).toBe(0.1)
    expect(marginalOrdinaryRate(24_799, MFJ)).toBe(0.1)
    expect(marginalOrdinaryRate(24_800, MFJ)).toBe(0.12)
    expect(marginalOrdinaryRate(800_000, MFJ)).toBe(0.37)
    expect(marginalOrdinaryRate(12_400, SINGLE)).toBe(0.12)
  })

  it('nextBracketEdgeAbove: the current band ceiling, or null in the open top band', () => {
    expect(nextBracketEdgeAbove(0, MFJ)).toBe(24_800)
    expect(nextBracketEdgeAbove(113_100, MFJ)).toBe(211_400)
    expect(nextBracketEdgeAbove(800_000, MFJ)).toBeNull()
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
