/**
 * U16 §S1 — the live solve anchor deriver (`solver/solveAnchor.ts`): the `SimulationParams →
 * ConversionAnchorContext → CandidateSet` path that was the recorded blocker (no shipped producer
 * derived the anchor from live params). These prove the year-0 committed skeleton + the income rails
 * are SOURCE-BOUND to the same shipped seams the engine's own year-0 iteration reads — the ONE LAW.
 *
 * Committed-income expectations are INDEPENDENT (DND 012): ages/claim-ages are chosen so SS, RMD, and
 * ongoing-taxable land on plainly-derivable values (a factor-1 claim, a pre-RMD age, no income). The
 * rail assertions are WIRING checks (anchor.rail === the shipped rail function's own output) — that the
 * anchor CALLS `cliffMagiFor`/`irmaa`/`selectRmdDivisor`, never a re-typed threshold.
 */
import { describe, expect, it } from 'vitest'
import { expandRothConversion, rothStretches, type RothConversionAmountPlan, type SimulationParams } from '@shared/model'
import { committedIncomeForYear, deriveConversionAnchor, conversionWindowFor, enumerateSolveCandidates, workingWindowsFor } from '../solveAnchor'
import { applyCandidate, sameDecumulationPlan, solverCandidateId } from '../candidates'
import { cliffMagiFor, taxableIncomeAtFill } from '@engine/magiLandscape'
import { acaTableForCoverageYear, fplForHousehold } from '@engine/healthOverlay'
import {
  age65AdditionMFJ,
  age65AdditionMFJ2027,
  irmaa,
  medicareCostTrend,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  seniorBonus,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
} from '@engine/constants'
import { cumulativePriceIndex, priceShiftFor } from '@engine/priceIndex'
import { selectRmdDivisor } from '@engine/rmd'
import { simulate, steadyFuture } from '@engine/simulate'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput } from '@intake/intakeMap'
import type { SettledYearReading } from '@engine/taxOverlay'
import type { CandidateStrategy } from '../candidates'
import { DEV_SEEDS } from '../../../ui/devSeeds'

const MARKET = {
  stock: { mean: 0.04, stdDev: 0.12 },
  bond: { mean: 0.015, stdDev: 0.05 },
  inflation: { mean: 0.03, stdDev: 0.041 },
  stockBondCorrelation: 0,
  space: 'simple' as const,
  returnsAreReal: true,
}

/** A retired couple, startYear 2027 so the entered ages equal `startCalendarYear − birthYear`. */
function baseRetired(over?: {
  readonly people?: SimulationParams['people']
  readonly overlay?: Partial<NonNullable<SimulationParams['overlay']>>
}): SimulationParams {
  return {
    initialPortfolio: 900_000,
    annualSpendingReal: 70_000,
    stockWeight: 0.5,
    people: over?.people ?? [
      // Alex: 67, claims AT FRA-67 (born 1960 ⇒ FRA 67) ⇒ own factor 1 ⇒ ownAnnual = PIA exactly.
      { sex: 'female', currentAge: 67, birthYear: 1960, retirementAge: 65, earnedIncomeReal: 0, pia: 30_000, socialSecurityClaimAge: 67 },
      // Sam: 62, has NOT claimed (62 < 67) ⇒ contributes 0 own + 0 spousal-excess (gate not open).
      { sex: 'male', currentAge: 62, birthYear: 1965, retirementAge: 60, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 },
    ],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: MARKET,
    paths: 256,
    maxHorizonYears: 40,
    longevityMode: 'sampled',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2027,
      buckets: { taxable: 200_000, pretax: 600_000, roth: 100_000 },
      pretaxByPerson: [600_000, 0],
      initialTaxableBasis: 150_000,
      filing: 'mfj',
      ...over?.overlay,
    },
  }
}

/** A chained-indexed federal figure in `year`, in the 2026 dollars of a plan built in 2026, by hand: 2026 reads its 2026
 *  print; 2027 its 2027 print over one year of prices (the Trustees' 2.41%); each later year keeps 0.28% less than the one
 *  before. */
const law = (year: number, printed2026: number, printed2027: number): number =>
  year < 2027 ? printed2026 : (printed2027 / 1.0241) * 0.9972 ** (year - 2027)

describe('deriveConversionAnchor — the year-0 committed skeleton (source-bound, DND 012)', () => {
  it('derives committed income from params: factor-1 SS, no RMD (pre-75), no income', () => {
    const anchor = deriveConversionAnchor(baseRetired())
    expect(anchor).not.toBeNull()
    if (anchor === null) throw new Error('unreachable')
    // Alex claimed at FRA-67 ⇒ ownAnnual = PIA = 30,000 exactly; Sam unclaimed ⇒ 0; Alex is the higher
    // earner ⇒ her own spousal excess is 0. Independent of the SS sub-engine's internals.
    expect(anchor.committed.ssBenefit).toBe(30_000)
    expect(anchor.committed.rmd).toBe(0) // 67 / 62 both below their birth-year RMD start age
    expect(anchor.rmdAtStart).toBe(0)
    expect(anchor.committed.ongoingTaxable).toBe(0) // no income streams
    expect(anchor.committed.conversion).toBe(0) // the baseline skeleton
    expect(anchor.committed.filing).toBe('mfj')
    expect(anchor.committed.count65).toBe(1) // Alex 67 ≥ 65; Sam 62 < 65
    expect(anchor.committed.calendarYear).toBe(2027)
    expect(anchor.pretaxAvailableAtStart).toBe(600_000) // overlay.buckets.pretax
  })

  it('the yearly yield (KTD8): year 0’s frame carries the entered taxable balance times the pool profile, and EVERY window frame carries the same terms (a skeleton)', () => {
    // $200,000 of taxable money at 0.75% ordinary, 1.25% qualified, 0.25% distributions, 0.375% tax-free (AE4's rates):
    // $1,500 of interest on `committedYieldOrdinary` (apart from the ongoing income, which stays the streams' $0), $3,000 of
    // long-term income on `committedGain`, $750 on `committedTaxFree`.
    const rates = { ordinary: 0.0075, qualified: 0.0125, capitalGainDistributions: 0.0025, taxFree: 0.00375 }
    const anchor = deriveConversionAnchor(baseRetired({ overlay: { taxableYield: { pool: rates, built: rates } } }))!
    expect(anchor.committed.ongoingTaxable).toBe(0)
    expect(anchor.committed.committedYieldOrdinary!).toBeCloseTo(1_500, 9)
    expect(anchor.committed.committedGain!).toBeCloseTo(3_000, 9)
    expect(anchor.committed.committedTaxFree!).toBeCloseTo(750, 9)
    const [first, ...later] = anchor.window!.years
    expect(first).toBe(anchor.committed)
    expect(later.length, 'premise: a multi-year window (Alex 67, RMD at 75)').toBeGreaterThan(2)
    for (const f of later) {
      expect(f.ongoingTaxable, `${f.calendarYear}`).toBe(anchor.committed.ongoingTaxable)
      expect(f.committedYieldOrdinary, `${f.calendarYear}`).toBe(anchor.committed.committedYieldOrdinary)
      expect(f.committedGain, `${f.calendarYear}`).toBe(anchor.committed.committedGain)
      expect(f.committedTaxFree, `${f.calendarYear}`).toBe(anchor.committed.committedTaxFree)
    }
    // No profile (a hand-built run), or one with no taxable money: no yield term on any frame — the literal frames.
    const bare = deriveConversionAnchor(baseRetired())!
    const noTaxable = deriveConversionAnchor(
      baseRetired({ overlay: { buckets: { taxable: 0, pretax: 800_000, roth: 100_000 }, taxableYield: { pool: rates, built: rates } } }),
    )!
    for (const a of [bare, noTaxable]) {
      for (const f of a.window!.years) {
        expect('committedGain' in f).toBe(false)
        expect('committedTaxFree' in f).toBe(false)
        expect('committedYieldOrdinary' in f).toBe(false)
        expect(f.ongoingTaxable).toBe(0)
      }
    }
  })

  it('returns null for a tax-blind spine (no overlay — nothing to sequence)', () => {
    const { overlay: _drop, ...spine } = baseRetired()
    void _drop
    expect(deriveConversionAnchor(spine as SimulationParams)).toBeNull()
  })

  it('RMD at year 0 is source-bound to @engine/rmd (past the start age ⇒ pool ÷ the shipped divisor)', () => {
    // Alex 79 (born 1948, RMD start 72), sole pre-tax holder; Sam 74. rmd = pretaxByPerson ÷ the SAME
    // divisor selector the engine uses (>10yr gap here is false ⇒ ULT) — a WIRING assertion.
    const base = baseRetired({
      people: [
        { sex: 'female', currentAge: 79, birthYear: 1948, retirementAge: 65, earnedIncomeReal: 0, pia: 30_000, socialSecurityClaimAge: 70 },
        { sex: 'male', currentAge: 74, birthYear: 1953, retirementAge: 63, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 70 },
      ],
      overlay: { pretaxByPerson: [600_000, 0] },
    })
    const anchor = deriveConversionAnchor(base)!
    const expected = 600_000 / selectRmdDivisor(79, 74)
    expect(anchor.rmdAtStart).toBeCloseTo(expected, 6)
    expect(anchor.committed.rmd).toBeCloseTo(expected, 6)
  })
})

describe('deriveConversionAnchor — the income rails (the exact engine pricing predicates)', () => {
  it('ACA-cliff rail: active for a pre-65 member with a priced premium ⇒ cliffMagiFor(activeTable, fpl(2))', () => {
    const base = baseRetired({
      people: [
        { sex: 'female', currentAge: 60, birthYear: 1967, retirementAge: 58, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 },
        { sex: 'male', currentAge: 62, birthYear: 1965, retirementAge: 60, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67 },
      ],
      overlay: {
        healthcareEnabled: true,
        enrolledPremium: new Array<number>(40).fill(14_400),
        slcsp: new Array<number>(40).fill(13_200),
      },
    })
    const anchor = deriveConversionAnchor(base)!
    // Both pre-65, standard (non-enhanced) regime ⇒ the cliff exists; wired to the shipped rail. Year 0 is 2027, so the
    // limit is coverage 2027's (gap 6's U12): 4 × $21,640 (HHS 2026, two people) = $86,560, as printed, because the plan's
    // dollars are 2027's own — typed from the published figures, never the helper.
    expect(anchor.acaCliffMagi).toBeCloseTo(86_560, 6)
    expect(anchor.acaCliffMagi).toBe(cliffMagiFor(acaTableForCoverageYear(false, 2027), fplForHousehold(2, 2027, priceShiftFor(undefined, 2027, undefined))))
  })

  it('IRMAA rail: active (the shipped schedule) for EVERY window MAGI year whose bill lands inside the horizon with someone enrolled', () => {
    // Alex 67 is enrolled at every bill; the window is the pre-RMD runway (8 years, 2027–2034), and every
    // bill (k + 2 ≤ 9) sits inside the 40-year horizon ⇒ all eight MAGI years are billed.
    const base = baseRetired({ overlay: { healthcareEnabled: true } })
    const anchor = deriveConversionAnchor(base)!
    expect(anchor.irmaa?.schedule).toBe(irmaa.value)
    const frames = anchor.irmaa!.billedYears
    expect(frames.map((f) => f.calendarYear)).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034])
    // EACH billed year carries ITS OWN committed income (the council's frame hit, wf_71f675da-8cf): Alex
    // (67, FRA 67 ⇒ factor 1) draws his $30,000 PIA from year 0 ($2,500.00 a month); Sam (62) claims at 67
    // ⇒ from 2032 her own $20,000 PIA — $1,666.66… a month, dime-floored by SSA to $1,666.60 (POMS RS
    // 00615.101) ⇒ $19,999.20 a year (her spousal half of Alex's, $15,000, is under it ⇒ no excess).
    // Hand-derived from the claim ages and the dime rule, never from the SS sub-engine.
    const both = 30_000 + 19_999.2 // the engine's person order: Alex, then Sam
    expect(frames.map((f) => f.ssBenefit)).toEqual([30_000, 30_000, 30_000, 30_000, 30_000, both, both, both])
    expect(frames.map((f) => f.count65)).toEqual([1, 1, 1, 2, 2, 2, 2, 2]) // Sam turns 65 in 2030
    expect(frames.every((f) => f.rmd === 0 && f.ongoingTaxable === 0 && f.conversion === 0 && f.filing === 'mfj')).toBe(true)
    expect(frames[0]).toEqual(anchor.committed) // the anchor's own year IS the anchor skeleton
    expect(anchor.acaCliffMagi).toBeNull() // no enrolled premium / no pre-65 member
  })

  it('THE RETIRED WITNESS (the council’s frame hit, DND 012): Social Security from 2027 moves the tier-1 window point ~$45k under the first-year point — both sized to the AIM (gap 6’s U5), the crossings read on the line', () => {
    // `retired`’s household (devSeeds): Alex 66 (born 1960, PIA $30,000) and Sam 65 (born 1961, PIA
    // $24,000), both claiming at 67 — FRA for both, so factor 1: $0 in 2026, $30,000 in 2027 (Alex), $54,000
    // from 2028 (Sam's spousal half, $15,000, is under her own). The window: the first RMD age is 75
    // (SECURE 2.0, born 1960+) ⇒ 75 − 66 = 9 years, 2026–2034.
    const base = baseRetired({
      people: [
        { sex: 'male', currentAge: 66, birthYear: 1960, retirementAge: 65, earnedIncomeReal: 0, pia: 30_000, socialSecurityClaimAge: 67 },
        { sex: 'female', currentAge: 65, birthYear: 1961, retirementAge: 63, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67 },
      ],
      overlay: {
        startCalendarYear: 2026,
        healthcareEnabled: true,
        buckets: { taxable: 0, pretax: 1_120_000, roth: 0 },
        pretaxByPerson: [1_120_000, 0],
      },
    })
    expect(conversionWindowFor(base)).toEqual({ startYearOffset: 0, years: 9 })
    const ss = (y: number): number => (y === 2026 ? 0 : y === 2027 ? 30_000 : 54_000)
    expect(deriveConversionAnchor(base)!.irmaa!.billedYears.map((f) => f.ssBenefit)).toEqual(
      [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034].map(ss),
    )
    // Tier 1's MFJ line per the statute's algebra (§1395r(i)(3)(C): 2× the single line; (i)(5): $85,000 × CPI from
    // August 2018 to August of bill − 1, to four places, rounded to $1,000 on the single line) over the MAGI
    // year's level: CMS's 1.3224 through August 2026, then the Trustees rate (READ) per August after it; the
    // algebra is typed here (every year here sits inside the rate's table).
    const r = medicareCostTrend.value.cpiNearTermAvg
    const bill1 = (augusts: number): number =>
      2 * Math.round((85_000 * Math.round(10_000 * 1.3224 * (1 + r) ** augusts)) / 10_000 / 1_000) * 1_000
    const line1 = (y: number): number => bill1(y + 1 - 2026) / (1 + r) ** (y - 2026)
    // THE AIM (gap 6's U5): bill y + 1's line, the one printed the November of y, over the same year's level — one
    // August fewer. MAGI 2026's is CMS's printed 2027 line, $224,000.
    const aim1 = (y: number): number => bill1(y - 2026) / (1 + r) ** (y - 2026)
    expect(aim1(2034)).toBeCloseTo(224_817.43, 2) // 2 × $136,000 ÷ 1.0241⁸
    expect(aim1(2026)).toBe(224_000)
    // Above the §86 base the inclusion is capped at 85 % (§86(a)(2)) — IRMAA-MAGI = conversion + 0.85 × SS.
    const room = (y: number): number => aim1(y) - 0.85 * ss(y)
    let tight = 2026
    for (let y = 2027; y <= 2034; y++) {
      // Sufficient for the cap: provisional income − the $44,000 MFJ adjusted base (§86(c)(2)) ≥ the benefit.
      expect(room(y) + 0.5 * ss(y) - 44_000, `§86 premise (${y})`).toBeGreaterThanOrEqual(ss(y))
      if (room(y) < room(tight)) tight = y
    }
    expect(tight).toBe(2034) // the window's lowest tier-1 aim, with both benefits riding
    expect(Math.floor(room(tight))).toBeGreaterThan(178_000) // 224,817.43 − 0.85 × 54,000 = 178,917.43
    expect(Math.floor(room(tight))).toBeLessThan(179_000)
    const rails = enumerateSolveCandidates(base)!.candidates.flatMap((c) =>
      c.anchoredRail?.kind === 'irmaa-step' && c.anchoredRail.threshold < 250_000 && c.policy === 'proportional'
        ? [{ amount: (c.conversion as RothConversionAmountPlan).annualAmountReal, rail: c.anchoredRail }]
        : [],
    )
    expect(rails).toHaveLength(2)
    const firstYear = rails.find((x) => x.rail.magiYear === 2026)!
    const windowPt = rails.find((x) => x.rail.magiYear === tight)!
    expect(firstYear.amount).toBe(Math.floor(aim1(2026))) // $224,000: no benefit in 2026…
    expect(firstYear.rail.aim).toBeCloseTo(aim1(2026), 6)
    expect(firstYear.rail.threshold, 'the rail still names the line').toBeCloseTo(line1(2026), 6)
    expect(224_000 + 0.85 * ss(2027), 'Alex’s claim carries it over 2027’s LINE').toBeGreaterThan(line1(2027))
    expect(firstYear.rail.firstCrossingMagiYear).toBe(2027) // …the crossing read on the line, the bill's own predicate
    expect(windowPt.amount).toBe(Math.floor(room(tight)))
    expect(windowPt.rail.firstCrossingMagiYear).toBeNull()
  })

  it('THE RETIRED BRACKET WITNESS (b9-5, DND 012): the senior bonus ends after 2028 and Social Security arrives in 2027 — the 24,800 and 100,800 edges keep their first-year points and gain the points that hold', () => {
    // The same `retired` household as above (start 2026, both 65+ ⇒ two 65+ additions and, through 2028,
    // two OBBBA bonuses; SS $0 / $30,000 / $54,000; no other income). Taxable = a + taxable SS − the stack:
    // SD + 2 × the 65+ addition + 2 × the per-person bonus (the statute's nominal $6,000 deflated by the
    // year's level, 2025–2028 only). Every figure READ from the constants, 2026's from its own table and each later year's
    // from 2027's; the algebra typed here.
    const base = baseRetired({
      people: [
        { sex: 'male', currentAge: 66, birthYear: 1960, retirementAge: 65, earnedIncomeReal: 0, pia: 30_000, socialSecurityClaimAge: 67 },
        { sex: 'female', currentAge: 65, birthYear: 1961, retirementAge: 63, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67 },
      ],
      overlay: { startCalendarYear: 2026, buckets: { taxable: 0, pretax: 1_120_000, roth: 0 }, pretaxByPerson: [1_120_000, 0] },
    })
    const anchor = deriveConversionAnchor(base)!
    expect(anchor.window!.years.map((f) => f.calendarYear)).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034])
    expect(anchor.window!.years[0]).toBe(anchor.committed) // the skeleton IS the window's first frame
    const ss = (y: number): number => (y === 2026 ? 0 : y === 2027 ? 30_000 : 54_000)
    expect(anchor.window!.years.map((f) => f.ssBenefit)).toEqual(anchor.window!.years.map((f) => ss(f.calendarYear)))
    expect(cumulativePriceIndex(2026, 0)).toBe(1) // the anchor year: the bonus is its nominal figure
    const stack = (y: number): number =>
      law(y, standardDeductionMFJ.value + 2 * age65AdditionMFJ.value, standardDeductionMFJ2027.value + 2 * age65AdditionMFJ2027.value) +
      (y <= seniorBonus.sunsetAfter! ? (2 * seniorBonus.value.perPerson65Plus) / cumulativePriceIndex(y, 0) : 0)
    // The 10% and the 12% top, each named by its band: the top of that band in a year's own table.
    const topOf = (band: 0 | 1) => (y: number): number => law(y, ordinaryBracketsMFJ.value[band]!.upTo!, ordinaryBracketsMFJ2027.value[band]!.upTo!)
    const [e1, e2] = [topOf(0), topOf(1)]
    const points = (edge: (y: number) => number) =>
      enumerateSolveCandidates(base)!.candidates.flatMap((c) =>
        c.anchoredRail?.kind === 'bracket-edge' && Math.abs(c.anchoredRail.edge - edge(c.anchoredRail.calendarYear)) < 1e-6 && c.policy === 'proportional'
          ? [{ amount: (c.conversion as RothConversionAmountPlan).annualAmountReal, rail: c.anchoredRail }]
          : [],
      )
    // THE FIRST-YEAR POINTS (no benefit in 2026): edge + the 2026 stack — the register's 72,300 / 148,300 —
    // MAGI under the bonus's phase-out start, so the bonus is whole; Alex's claim puts both over in 2027.
    for (const e of [e1, e2]) {
      const first = points(e).find((p) => p.rail.calendarYear === 2026)!
      expect(first.amount, `edge ${e(2026)}`).toBe(Math.floor(e(2026) + stack(2026)))
      expect(first.amount, 'premise: under the phase-out start').toBeLessThan(seniorBonus.value.phaseOutStart.mfj)
      expect(first.rail.firstCrossingYear, `edge ${e(2026)}`).toBe(2027)
    }
    expect(points(e1).find((p) => p.rail.calendarYear === 2026)!.amount).toBe(72_300)
    expect(points(e2).find((p) => p.rail.calendarYear === 2026)!.amount).toBe(148_300)
    // THE 100,800 WINDOW POINT: above the §86 base the inclusion is the 85 % cap (premise checked), so each
    // year's room is edge + stack(y) − 0.85 × SS(y); from 2029 (no bonus, both benefits) it falls with the edge and the
    // deduction, so the least is the window's last year.
    const room = (y: number): number => e2(y) + stack(y) - 0.85 * ss(y)
    let tight = 2026
    for (let y = 2027; y <= 2034; y++) {
      expect(room(y) + 0.5 * ss(y) - 44_000, `§86 premise (${y})`).toBeGreaterThanOrEqual(ss(y))
      if (room(y) < room(tight)) tight = y
    }
    expect(tight).toBe(2034)
    const windowPt = points(e2).find((p) => p.rail.firstCrossingYear === null)!
    expect(windowPt.amount).toBe(Math.floor(room(tight))) // the hand figure below, $59,530 under the first-year point
    expect(windowPt.amount).toBe(88_770) // (104,050 + 33,200 + 3,400) / 1.0241 × 0.9972⁷ − 0.85 × 54,000 = 88,770.74
    expect(windowPt.rail.calendarYear).toBe(tight)
    // THE 24,800 WINDOW POINT rides the Pub-915 RAMP (its provisional income is under the 85 % cap), so its
    // exact dollar is the engine's: pinned by the JUST-UNDER LAW in its binding year and HOLDING in every
    // window year, through the shipped metric.
    const low = points(e1).find((p) => p.rail.firstCrossingYear === null)!
    const taxableAt = (y: number, a: number): number =>
      taxableIncomeAtFill({ ...anchor.window!.years.find((f) => f.calendarYear === y)!, conversion: a }, 0)
    for (const f of anchor.window!.years) expect(taxableAt(f.calendarYear, low.amount), `holds in ${f.calendarYear}`).toBeLessThanOrEqual(e1(f.calendarYear))
    expect(taxableAt(low.rail.calendarYear, low.amount + 2)).toBeGreaterThan(e1(low.rail.calendarYear))
    expect(low.amount).toBeLessThan(72_300 - 30_000) // the senior bonus AND the benefits, both off the table
  })

  it('ACA-cliff rail across the window: priced in each year by the engine’s own predicate — a living pre-65 member + a premium THAT year — and Social Security inside the priced years binds a window point', () => {
    // Born 1967 / 1965, start 2027: the elder turns 65 in 2030, the younger in 2032 ⇒ a pre-65 member
    // lives 2027–2031. The window runs to the first RMD age (the elder's 75 ⇒ 13 years, 2027–2039).
    const base = baseRetired({
      people: [
        { sex: 'female', currentAge: 60, birthYear: 1967, retirementAge: 58, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 },
        // The elder claims at 63 (2028) — a benefit arriving INSIDE the priced years.
        { sex: 'male', currentAge: 62, birthYear: 1965, retirementAge: 60, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 63 },
      ],
      overlay: {
        healthcareEnabled: true,
        enrolledPremium: new Array<number>(40).fill(14_400),
        slcsp: new Array<number>(40).fill(13_200),
        pretaxByPerson: [300_000, 300_000],
      },
    })
    const anchor = deriveConversionAnchor(base)!
    // Every priced year (2027 to 2031) reads coverage 2027's limit: 2027's own row, held flat in real dollars past it
    // (gap 6's U12) — 4 × $21,640 = $86,560, typed from the published figures; the plan's dollars are 2027's own.
    const cliff = 4 * 21_640
    expect(anchor.acaCliffMagi).toBeCloseTo(cliff, 6)
    expect(anchor.window!.years).toHaveLength(13)
    expect(anchor.window!.acaPricedYears).toEqual([2027, 2028, 2029, 2030, 2031])
    expect(anchor.window!.acaCliffMagiByPricedYear).toHaveLength(5)
    for (const limit of anchor.window!.acaCliffMagiByPricedYear!) expect(limit).toBe(anchor.acaCliffMagi)
    // ACA-MAGI is linear (the whole benefit, no Pub-915 coupling): each priced year's room is the cliff less
    // that year's committed ACA-MAGI — here the benefit alone. WIRING: the frames are the engine's seam.
    const priced = anchor.window!.years.filter((f) => anchor.window!.acaPricedYears.includes(f.calendarYear))
    expect(priced[0]!.ssBenefit).toBe(0)
    expect(priced[1]!.ssBenefit).toBeGreaterThan(0) // the elder's claim lands in 2028
    const aca = enumerateSolveCandidates(base)!.candidates.flatMap((c) =>
      c.anchoredRail?.kind === 'aca-cliff' && c.policy === 'proportional' ? [{ amount: (c.conversion as RothConversionAmountPlan).annualAmountReal, rail: c.anchoredRail }] : [],
    )
    expect(aca).toHaveLength(2)
    const first = aca.find((p) => p.rail.calendarYear === 2027)!
    expect(first.amount).toBe(cliff) // $86,560
    expect(first.rail.firstCrossingYear).toBe(2028)
    const maxBenefit = Math.max(...priced.map((f) => f.ssBenefit))
    const windowPt = aca.find((p) => p.rail.firstCrossingYear === null)!
    expect(windowPt.amount).toBe(Math.floor(cliff - maxBenefit))
    // No year after 2031 binds it: the 2032+ benefits are the younger's own claim — unpriced years.
    expect(windowPt.rail.calendarYear).toBeLessThanOrEqual(2031)
  })

  it('committedIncomeForYear carries the run’s price frame: the plan’s own build year (2027 here), the stress’s shift from it, and 0 for a plan built in 2026', () => {
    const base = baseRetired()
    expect(committedIncomeForYear(base, 0).priceShift).toBe(priceShiftFor(undefined, 2027, undefined))
    expect(committedIncomeForYear(base, 3).priceShift).toEqual({ points: 0, after: 2027 })
    expect(committedIncomeForYear({ ...base, overlay: { ...base.overlay!, startCalendarYear: 2026 } }, 0).priceShift).toBe(0)
    expect(committedIncomeForYear({ ...base, inflationShift: 0.02 }, 0).priceShift).toBe(priceShiftFor(0.02, 2027, undefined))
    expect(committedIncomeForYear({ ...base, inflationShift: 0.02 }, 3).priceShift).toEqual({ points: 0.02, after: 2027 })
  })

  it('committedIncomeForYear refuses an RMD year and a year off the horizon — the window never reaches one', () => {
    const base = baseRetired() // Alex 67 (born 1960) reaches 75 in sim year 8
    expect(() => committedIncomeForYear(base, 8)).toThrow(/RMD start age/)
    expect(() => committedIncomeForYear(base, 7)).not.toThrow()
    expect(() => committedIncomeForYear(base, 40)).toThrow(/horizon/)
    expect(() => committedIncomeForYear(base, -1)).toThrow(/horizon/)
  })

  it('IRMAA rail, MID-WINDOW ENROLLMENT (the verify pass’s missed scope): both 60 at start ⇒ billed from the year a bill first meets someone at 65', () => {
    // Both born 1967, start 2027: the window runs to the first RMD age (75 ⇒ 15 years, 2027–2041); a MAGI
    // year y bills in y + 2, and someone is 65 at that bill from y = 2030 (1967 + 65 − 2). The old gate
    // read year 0's bill alone (nobody 65 in 2029) and dropped the whole IRMAA walk — for the 12 years
    // that DO bill.
    const base = baseRetired({
      people: [
        { sex: 'female', currentAge: 60, birthYear: 1967, retirementAge: 58, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 },
        { sex: 'male', currentAge: 60, birthYear: 1967, retirementAge: 58, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67 },
      ],
      overlay: { healthcareEnabled: true, pretaxByPerson: [300_000, 300_000] },
    })
    expect(conversionWindowFor(base)).toEqual({ startYearOffset: 0, years: 15 })
    const anchor = deriveConversionAnchor(base)!
    const frames = anchor.irmaa!.billedYears
    expect(frames.map((f) => f.calendarYear)).toEqual([2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039, 2040, 2041])
    // Both claim at 67 (2034): her own $20,000 PIA, dime-floored monthly to $1,666.60 ⇒ $19,999.20 (POMS
    // RS 00615.101; her spousal half, $12,000, is under it), + the higher earner's $24,000 ($2,000.00 a
    // month, exact) — nothing before 2034.
    const both = 19_999.2 + 24_000 // the engine's person order: her, then him
    expect(frames.map((f) => f.ssBenefit)).toEqual([0, 0, 0, 0, both, both, both, both, both, both, both, both])
    // …and the live roster now carries IRMAA-anchored conversions, every one binding in a billed year, and
    // at least one per roster that adds no crossing in any billed year.
    const set = enumerateSolveCandidates(base)!
    const irmaaRails = set.candidates.flatMap((c) => (c.anchoredRail?.kind === 'irmaa-step' ? [c.anchoredRail] : []))
    expect(irmaaRails.length).toBeGreaterThan(0)
    expect(irmaaRails.every((r) => r.magiYear >= 2030)).toBe(true)
    expect(irmaaRails.some((r) => r.firstCrossingMagiYear === null)).toBe(true)
  })

  it('IRMAA rail: a bill past the horizon is NOT billed — the window is clamped to the horizon and so is the list', () => {
    // A 5-year horizon clamps the 8-year runway to 5 (2027–2031); a bill k + 2 must sit under 5 ⇒ k ≤ 2.
    const base = { ...baseRetired({ overlay: { healthcareEnabled: true } }), maxHorizonYears: 5 }
    const anchor = deriveConversionAnchor(base)!
    expect(anchor.irmaa?.billedYears.map((f) => f.calendarYear)).toEqual([2027, 2028, 2029])
  })

  it('IRMAA rail: null when no window year is billed (nobody reaches 65 at a bill inside the horizon)', () => {
    const base = {
      ...baseRetired({
        people: [
          { sex: 'female', currentAge: 50, birthYear: 1977, retirementAge: 50, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 },
          { sex: 'male', currentAge: 50, birthYear: 1977, retirementAge: 50, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67 },
        ],
        overlay: { healthcareEnabled: true, pretaxByPerson: [300_000, 300_000] },
      }),
      maxHorizonYears: 10,
    }
    expect(deriveConversionAnchor(base)!.irmaa).toBeNull()
  })

  it('both rails null when healthcare is not priced (bracket-edge is still always enumerated)', () => {
    const anchor = deriveConversionAnchor(baseRetired())!
    expect(anchor.acaCliffMagi).toBeNull()
    expect(anchor.irmaa).toBeNull()
    // The window still rides (the bracket edges read it); no year prices ACA.
    expect(anchor.window!.acaPricedYears).toEqual([])
    expect(anchor.window!.years[0]).toBe(anchor.committed)
  })
})

describe('enumerateSolveCandidates — a valid live roster', () => {
  it('produces the conventional baseline + ≥1 anchored conversion + the user baseline', () => {
    const set = enumerateSolveCandidates(baseRetired())
    expect(set).not.toBeNull()
    if (set === null) throw new Error('unreachable')
    expect(set.candidates.some((c) => c.provenance === 'conventional-baseline')).toBe(true)
    expect(set.candidates.some((c) => c.conversion !== null)).toBe(true) // bracket-edge headroom exists
    expect(set.candidates.some((c) => c.provenance === 'user-baseline')).toBe(true)
  })

  // ── THE BASELINE ARM IS THE HOUSEHOLD'S OWN PLAN (the 2026-08-03 calm-but-wrong fix) ───────────
  //
  // The surface calls this arm "your plan today" in four shipped strings. Until this fix the injected
  // baseline was minted `conversion: null` unconditionally — there was no field in which a conversion
  // could even be expressed — so a household running the shipped Roth lever was measured against
  // their order with their conversion DELETED. These pin both halves of the repair, and the first is
  // the whole claim in one line: applying the baseline candidate must land back on the household's
  // own spine params, byte-for-byte.
  it("the user baseline REDUCES TO THE SPINE — applying it reproduces the household's own params exactly", () => {
    const plan = { annualAmountReal: 40_000, startYearOffset: 0, years: 5 }
    const base = baseRetired({ overlay: { conversions: expandRothConversion(plan, 40) } })
    const set = enumerateSolveCandidates(base, plan)
    if (set === null) throw new Error('unreachable')
    const user = set.candidates.find((c) => c.provenance === 'user-baseline')
    if (user === undefined) throw new Error('the user baseline is injected unconditionally')

    // (a) the plan RIDES the candidate — not `null`, and not a re-anchored grid amount.
    expect(user.conversion).toEqual(plan)
    // (b) …and it survives the shared apply seam as the household's own schedule. `toEqual(base)` is
    //     the load-bearing assertion: the arm on screen beside "your plan today" IS today's plan.
    //     (`drawdownPolicy` already matches; `applyCandidate` strips-then-re-expands the conversions.)
    expect(applyCandidate(base, user)).toEqual(base)
  })

  it('a household running NO conversion keeps the conversion-0 arm — absence, never a zero-fill', () => {
    const base = baseRetired()
    const set = enumerateSolveCandidates(base, undefined)
    if (set === null) throw new Error('unreachable')
    const user = set.candidates.find((c) => c.provenance === 'user-baseline')!
    expect(user.conversion).toBeNull()
    // Reduce-to-spine holds on this side too, and `conversions` is ABSENT rather than an all-zero
    // vector (the presence-keyed reduce-to-spine signal, model.ts's expander contract).
    const applied = applyCandidate(base, user)
    expect(applied).toEqual(base)
    expect('conversions' in applied.overlay!).toBe(false)
  })

  it('a plan entirely past the horizon is DROPPED — the same decision `intakeMap` makes, so no throw', () => {
    // `expandRothConversion` returns undefined for a window past the horizon, so `buildOverlay` writes
    // no `conversions` key at all. The seam must mirror that: carrying the plan here would hand
    // `applyCandidate` a conversion it refuses by contract (a loud throw on a live solve).
    const pastHorizon = { annualAmountReal: 40_000, startYearOffset: 40, years: 5 }
    expect(expandRothConversion(pastHorizon, 40)).toBeUndefined()
    const base = baseRetired() // no `conversions` on the overlay — exactly what buildOverlay produces
    const set = enumerateSolveCandidates(base, pastHorizon)
    if (set === null) throw new Error('unreachable')
    const user = set.candidates.find((c) => c.provenance === 'user-baseline')!
    expect(user.conversion).toBeNull()
    expect(() => applyCandidate(base, user)).not.toThrow()
  })

  it('the baseline arm is now IDENTIFIABLE by amount — the candidate id stops being always `:0`', () => {
    // `solverCandidateId` is `provenance:policy:amount`, and the run fingerprint serializes the
    // candidate's full fields. A converting baseline that still minted `:0` would collide in id with
    // the conversion-free arm it is no longer equivalent to.
    const plan = { annualAmountReal: 40_000, startYearOffset: 0, years: 5 }
    const base = baseRetired({ overlay: { conversions: expandRothConversion(plan, 40) } })
    const user = enumerateSolveCandidates(base, plan)!.candidates.find((c) => c.provenance === 'user-baseline')!
    expect(solverCandidateId(user)).toBe('baseline:proportional:40000')
    // …and it is NOT the same plan as its conversion-free twin (what `noChange` reads).
    const bare = enumerateSolveCandidates(baseRetired())!.candidates.find((c) => c.provenance === 'user-baseline')!
    expect(sameDecumulationPlan(user, bare)).toBe(false)
  })

  it('the pre-RMD conversion window: years = min runway to the first RMD start age, clamped ≥ 1', () => {
    // Alex 67 (RMD 75) ⇒ 8; Sam 62 (RMD 75) ⇒ 13 ⇒ min 8.
    expect(conversionWindowFor(baseRetired())).toEqual({ startYearOffset: 0, years: 8 })
    // A post-RMD household clamps to a 1-year window (still legal + headroom-filtered).
    const old = baseRetired({
      people: [
        { sex: 'female', currentAge: 79, birthYear: 1948, retirementAge: 65, earnedIncomeReal: 0, pia: 30_000, socialSecurityClaimAge: 70 },
        { sex: 'male', currentAge: 78, birthYear: 1949, retirementAge: 63, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 70 },
      ],
    })
    expect(conversionWindowFor(old)).toEqual({ startYearOffset: 0, years: 1 })
  })
})

/**
 * With someone still working the search opens at the year work stops, on the date search's own candidate at that year.
 * The figures are worked from the made-up households' entered facts; every plan here is built in 2026.
 */
describe('enumerateSolveCandidates — someone still working', () => {
  const atStop = (draft: (typeof DEV_SEEDS)['dip'], firstStop: number): SimulationParams => buildCandidateParams(buildDateInput(draft)!, firstStop, 256)

  it('searches two windows, from the stop and from the year both are 65, each to the first required withdrawal', () => {
    // Born 1966 and 1968: the younger is 65 in 2033 (year 7), the older must start withdrawals at 75, in 2041 (year 15).
    const base = atStop(DEV_SEEDS.datesavedfourbuckets, 5)
    expect(workingWindowsFor(base, 5)).toEqual([
      { startYearOffset: 5, years: 10 },
      { startYearOffset: 7, years: 8 },
    ])
    const { candidates } = enumerateSolveCandidates(base, undefined, 5)!
    const grid = candidates.flatMap((c) => (c.anchoredRail !== undefined && c.conversion !== null ? rothStretches(c.conversion) : []))
    expect(new Set(grid.map((c) => `${c.startYearOffset}+${c.years}`))).toEqual(new Set(['5+10', '7+8']))
    const ids = candidates.map(solverCandidateId)
    expect(new Set(ids).size, 'no two plans share an id').toBe(ids.length)
    expect(ids.length).toBeLessThanOrEqual(101)
    // The most that stays in the 12% band through 2040, the last year of both windows: the year's 12% top, deduction and two
    // age-65 additions less 85% of their $52,100 of Social Security. Only the start year tells the two plans apart.
    // 2027's print, in 2026 dollars: (104,050 + 33,200 + 3,400) / 1.0241 × 0.9972¹³ − 44,285 = 88,139.05.
    const most = Math.floor(((104_050 + 33_200 + 2 * 1_700) / 1.0241) * 0.9972 ** 13 - 0.85 * 52_100)
    expect(most).toBe(88_139)
    expect(ids).toEqual(expect.arrayContaining([`grid:bracket-fill:${most}@5`, `grid:bracket-fill:${most}@7`]))
  })

  it('counts the pay of the one who keeps a smaller job after the first stop', () => {
    // The main jobs end in year 4; one of them works three more years at $15,000, beside $10,000 of investment income.
    const base = atStop(DEV_SEEDS.datetwostops, 4)
    const [window] = workingWindowsFor(base, 4)
    const anchor = deriveConversionAnchor(base, window)!
    expect(anchor.window!.years.slice(0, 4).map((f) => f.ongoingTaxable)).toEqual([25_000, 25_000, 25_000, 0])
    // 2030, both 61: 2027's $25,600 of taxable income to fill plus its $33,200 deduction, both over one year of prices and
    // at what 2030 keeps of them (0.9972³), less the $25,000 they bring in: 56,935.32 − 25,000 = $31,935.
    const firstYear = enumerateSolveCandidates(base, undefined, 4)!.candidates.find(
      (c) => c.anchoredRail?.kind === 'bracket-edge' && Math.abs(c.anchoredRail.edge - (25_600 / 1.0241) * 0.9972 ** 3) < 1e-6 && c.anchoredRail.calendarYear === 2030,
    )
    expect(firstYear?.conversion).toEqual({ annualAmountReal: 31_935, startYearOffset: 4, years: 14 })
  })

  it('bills Medicare from the year cover at work ends, not from 65, for the one who works past it', () => {
    // Sam is 65 in 2029 and works on until 2033, five years past the first stop; Alex is 65 in 2034. So the first Medicare
    // bill is 2033's, set by 2031's income. By age alone it would be 2030's, set by the window's first year, 2028.
    const [alex, sam] = DEV_SEEDS.dip.people
    const older = { ...sam!, birthYear: 1964, currentAge: 62 }
    const base = atStop({ ...DEV_SEEDS.dip, people: [alex!, older], laterStop: { personIndex: 1, years: 5, coversBoth: true } }, 2)
    const [window] = workingWindowsFor(base, 2)
    expect(deriveConversionAnchor(base, window)!.irmaa!.billedYears[0].calendarYear).toBe(2031)
  })

  it('has one window when both are 65 by the stop, and none once required withdrawals have begun', () => {
    expect(workingWindowsFor(atStop(DEV_SEEDS.date65, 4), 4)).toEqual([{ startYearOffset: 4, years: 5 }])
    expect(workingWindowsFor(atStop(DEV_SEEDS.date65, 9), 9)).toEqual([])
  })
})

describe('the marketplace anchor lands at or under the limit in the RUN’s own sum (the register’s Tier 1 *The solver’s marketplace anchor is judged in the rail module’s order of addition…*)', () => {
  // A couple of 62 and 60 in 2026 under taxable-first, taxable money at its basis (a draw realizes no gain), the elder
  // claiming at 62, and incomes in fractions of a dollar whose 2026 sum is a whole dollar: limit − baseline is a whole
  // dollar, so the anchor lands EXACTLY on 2026's $84,600 in its own sum. The run re-adds the parts in its own order (the
  // gain before Social Security, a yield's ordinary part after the ongoing income), and these three households landed
  // one float step over ($84,600 + 1.455e-11): the raw compare charged the year's whole $24,000 premium. Found by a sweep
  // through these same calls (24 of 3,000 with a sale, 3 of 500 with a yield alone, 5 of 3,000 with both).
  const H = 12
  const flat = (v: number) => new Array<number>(H).fill(v)
  const LIMIT_2026 = 84_600
  type Rates = { ordinary: number; qualified: number; capitalGainDistributions: number; taxFree: number }
  const household = (ongoing: number, pia: number, saleGain: number, rates?: Rates): SimulationParams => ({
    initialPortfolio: 3_400_000,
    annualSpendingReal: 30_000,
    stockWeight: 0.5,
    people: [
      { sex: 'female', currentAge: 62, birthYear: 1964, retirementAge: 60, earnedIncomeReal: 0, pia, socialSecurityClaimAge: 62 },
      { sex: 'male', currentAge: 60, birthYear: 1966, retirementAge: 60, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 67 },
    ],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'taxable-first',
    market: MARKET,
    paths: 1,
    maxHorizonYears: H,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2026,
      buckets: { taxable: 400_000, pretax: 2_000_000, roth: 1_000_000 },
      pretaxByPerson: [1_000_000, 1_000_000],
      initialTaxableBasis: 400_000,
      filing: 'mfj',
      healthcareEnabled: true,
      enrolledPremium: flat(24_000),
      slcsp: flat(22_000),
      income: { incomeByPerson: [{ grossFull: flat(ongoing), taxableFull: flat(ongoing) }, {}] },
      ...(rates !== undefined ? { taxableYield: { pool: rates, built: rates } } : {}),
      // A 2026 sale whose taxed gain is `saleGain` (no exclusion: sold for that much over what was paid).
      ...(saleGain > 0
        ? { oneTimeInflows: [{ year: 2026, cashReal: 0, homeSale: { soldForReal: 300_000 + saleGain, paidDollars: 300_000, excludable: false, deflator: 1 } }] }
        : {}),
    },
  })
  /** Year 0 as the run settles it, the candidate applied, on the steady future (2026's income is path-free). */
  const settled2026 = (base: SimulationParams, c: CandidateStrategy): SettledYearReading => {
    const settled: SettledYearReading[] = []
    const applied = applyCandidate(base, c)
    const out = simulate(applied, 1, { namedFuture: steadyFuture(applied), ledgerRows: true, _workingYearProbe: { yearSettled: (t, r) => (settled[t] = r) } })
    if ('indeterminate' in out && out.indeterminate) throw new Error(`unexpected indeterminate: ${out.reason}`)
    return settled[0]!
  }
  const byOne = (c: CandidateStrategy): CandidateStrategy => {
    const plan = c.conversion as RothConversionAmountPlan
    return { ...c, conversion: { ...plan, annualAmountReal: plan.annualAmountReal + 1 } }
  }
  for (const [label, ongoing, pia, saleGain, rates] of [
    ['a home sale', 35_446.07, 18_050.97, 14_912.13, undefined],
    ['a yield', 33_554.4, 21_674.37, 0, { ordinary: 0.0099, qualified: 0.0006, capitalGainDistributions: 0.0012, taxFree: 0.0004 }],
    ['a home sale and a yield', 34_162.4, 11_491.89, 9_822, { ordinary: 0.0181, qualified: 0.0001, capitalGainDistributions: 0.002, taxFree: 0.0003 }],
  ] as const) {
    it(`${label}: the 2026 anchor keeps the year's discount, and one dollar more loses it`, () => {
      const base = household(ongoing, pia, saleGain, rates)
      const anchored = enumerateSolveCandidates(base)!.candidates.filter(
        (c) => c.policy === 'taxable-first' && c.anchoredRail?.kind === 'aca-cliff' && c.anchoredRail.calendarYear === 2026,
      )
      expect(anchored.length, 'premise: 2026 carries a marketplace anchor').toBeGreaterThan(0)
      for (const c of anchored) {
        const at = settled2026(base, c)
        expect(at.acaOverLimit, `${(c.conversion as RothConversionAmountPlan).annualAmountReal}`).toBe(false)
        expect(at.acaIncome).toBeLessThanOrEqual(LIMIT_2026)
        expect(settled2026(base, byOne(c)).acaOverLimit, 'the anchor is still the largest whole dollar').toBe(true)
      }
    })
  }
})
