/**
 * U14 S1 — the shared candidate enumerator.
 *
 * The expected dollars are HAND-COMPOSED from the canonical constants read via their
 * accessors (DND-012 — never from the enumerator's own output): in the SS-free worlds the
 * rail maps are LINEAR, so each anchor is exact arithmetic in the comment; the SS-coupled
 * IRMAA arm is pinned by the JUST-UNDER LAW instead (metric(a) ≤ rail < metric(a+2) — the
 * property the whole grid exists to satisfy), because its exact dollar rides the Pub-915
 * inclusion ramp the engine owns.
 */
import { describe, it, expect } from 'vitest'
import { DRAWDOWN_POLICIES } from '@shared/model'
import {
  age65AdditionMFJ,
  age65AdditionMFJ2027,
  cpiUAugustWindows,
  irmaa,
  medicareCostTrend,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  seniorBonus,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
  type OrdinaryBracket,
} from '@engine/constants'
import { acaMagiAtFill, irmaaMagiAtFill, taxableIncomeAtFill, type CommittedYearIncome } from '@engine/magiLandscape'
import {
  anchoredConversionAmounts,
  applyCandidate,
  enumerateCandidates,
  solverCandidateId,
  CONVENTIONAL_POLICY,
  SEARCHED_POLICIES,
  type CandidateStrategy,
  type AnchoredRail,
  type ConversionAnchorContext,
} from '../candidates'
import type { RothConversionAmountPlan, SimulationParams } from '@shared/model'
import { cumulativePriceIndex } from '@engine/priceIndex'
import { irmaaScheduleAsCompared, irmaaTierApplies } from '@engine/healthOverlay'

/** A post-sunset (2030), under-65, SS-free MFJ skeleton — every rail map is LINEAR here:
 *  no senior bonus (count65 0 AND calendar past 2028), no Pub-915 coupling (ssBenefit 0). */
/** A chained-indexed federal figure in `year`, in 2026 dollars, by hand: 2026 reads its 2026 print; 2027 its 2027 print
 *  over one year of prices (the Trustees' 2.41%); each later year keeps 0.28% less than the one before. */
const law = (year: number, printed2026: number, printed2027: number): number =>
  year < 2027 ? printed2026 : (printed2027 / 1.0241) * 0.9972 ** (year - 2027)

const finiteTops = (table: readonly OrdinaryBracket[]): number[] => table.flatMap((b) => (b.upTo === null ? [] : [b.upTo]))
const EDGES_2026 = finiteTops(ordinaryBracketsMFJ.value)
const EDGES_2027 = finiteTops(ordinaryBracketsMFJ2027.value)
/** The joint standard deduction, and the top of the `i`-th joint band, in `year`. */
const deductionIn = (year: number): number => law(year, standardDeductionMFJ.value, standardDeductionMFJ2027.value)
const edgeIn = (i: number, year: number): number => law(year, EDGES_2026[i]!, EDGES_2027[i]!)

const linearWorld: CommittedYearIncome = {
  rmd: 0,
  conversion: 0,
  ongoingTaxable: 50_000,
  ssBenefit: 0,
  filing: 'mfj',
  count65: 0,
  calendarYear: 2030,
  priceShift: 0,
}

const anchorWith = (over: Partial<ConversionAnchorContext>): ConversionAnchorContext => ({
  committed: linearWorld,
  acaCliffMagi: null,
  irmaa: null,
  pretaxAvailableAtStart: 10_000_000,
  rmdAtStart: 0,
  ...over,
})

/** THE AIM a MAGI year's anchors are sized to (gap 6's U5, council wf_db3f07a5-428), hand-composed in the statute's form
 *  (DND 012 — never the enumerator's output, never `medicareTierAim`): bill y + 1's MFJ line, the one printed the
 *  November of y — its statutory amount times the 12-month CPI-U factor (each realized window's published months,
 *  summed here, through August 2026, then one READ Trustees year per August past it; the top tier frozen through bill
 *  2027, then from August 2026), the factor carried to four places, rounded to $1,000 on the SINGLE line after; a bill
 *  at or before 2026 is the pinned line — over the MAGI year's level (clamped to 1 before 2026); an INCLUSIVE line's
 *  last safe dollar is one NOMINAL dollar under it. */
const aimOf = (tierIdx: number, y: number): number => {
  const t = irmaa.value.tiers[tierIdx]!
  const r = medicareCostTrend.value.cpiNearTermAvg
  const mean = (augustYear: number): number => {
    const months = cpiUAugustWindows.value.find((w) => w.augustYear === augustYear)!.septemberToAugust.filter((v): v is number => v !== null)
    return months.reduce((sum, v) => sum + v, 0) / months.length
  }
  const projected = (1 + r) ** Math.max(0, y - 2026) // Augusts past August 2026 up to August y
  const factor = t.lineIndexing === 'frozen-then-cpi' ? (y + 1 <= 2027 ? 1 : projected) : (mean(2026) / mean(2018)) * projected
  const nominalSingle =
    y + 1 <= 2026 ? t.singleMagiThreshold : Math.round((t.statuteSingleAmount * (Math.round(factor * 10_000) / 10_000)) / 1_000) * 1_000
  const level = (1 + r) ** Math.max(0, y - 2026)
  const line = ((t.mfjMagiThreshold / t.singleMagiThreshold) * nominalSingle) / level
  return t.lowerBoundInclusive ? line - 1 / level : line
}

describe('the searched-policy axis (supersession item 8)', () => {
  it('searches the FOUR named policies — custom stays the out-of-grid labeled baseline', () => {
    expect(SEARCHED_POLICIES).toEqual(['proportional', 'taxable-first', 'pre-tax-first', 'bracket-fill'])
    // Derived from the shipped 5-wide tuple, never re-typed:
    expect(DRAWDOWN_POLICIES).toHaveLength(5)
    expect(CONVENTIONAL_POLICY).toBe('taxable-first')
  })
})

describe('anchoredConversionAmounts — the cliff-anchored grid', () => {
  it('ACA cliff (linear world): amount = cliffMagi − baseline EXACTLY (hand arithmetic: 100k − 50k = 50k)', () => {
    // ACA-MAGI baseline = rmd 0 + conversion 0 + ongoing 50,000 + ss 0 = 50,000.
    const amounts = anchoredConversionAmounts(anchorWith({ acaCliffMagi: 100_000 }))
    const aca = amounts.filter((a) => a.rail.kind === 'aca-cliff')
    // No window rides ⇒ the skeleton's year alone binds, and a one-year rail adds no crossing.
    expect(aca).toEqual([{ amountReal: 50_000, rail: { kind: 'aca-cliff', magi: 100_000, calendarYear: 2030, firstCrossingYear: null } }])
  })

  it('incomes typed to the cent whose re-sum lands one float step past the limit: the anchor is the whole dollar under it, never a refused window', () => {
    // 2026's whole-dollar limit with a baseline whose cents sum to a whole dollar: limit − baseline rounds a hair over a
    // whole dollar, so its floor re-sums to $84,600 + 1.455e-11, and the window walk refused it as an enumerator bug (the
    // register's Tier 1 *The bracket-fill order's marketplace-limit rail fills income exactly ON the limit…*, its anchor).
    for (const [ongoing, ss, expected] of [
      [55_603.29, 2_734.71, 26_261],
      [45_868.04, 6_589.96, 32_141],
      [9_565.79, 865.21, 74_168],
    ] as const) {
      const committed: CommittedYearIncome = { ...linearWorld, ongoingTaxable: ongoing, ssBenefit: ss, calendarYear: 2026, priceShift: 0 }
      const aca = anchoredConversionAmounts(anchorWith({ committed, acaCliffMagi: 84_600 })).filter((a) => a.rail.kind === 'aca-cliff')
      expect(aca.map((a) => a.amountReal), `${ongoing} + ${ss}`).toEqual([expected])
      expect(acaMagiAtFill({ ...committed, conversion: expected }, 0)).toBeLessThanOrEqual(84_600)
      expect(acaMagiAtFill({ ...committed, conversion: expected + 1 }, 0)).toBeGreaterThan(84_600)
    }
  })

  it('a committed-over household yields NO ACA anchor (nothing discretionary fits under the cliff)', () => {
    const over: CommittedYearIncome = { ...linearWorld, ongoingTaxable: 120_000 }
    const amounts = anchoredConversionAmounts(anchorWith({ committed: over, acaCliffMagi: 100_000 }))
    expect(amounts.some((a) => a.rail.kind === 'aca-cliff')).toBe(false)
  })

  it('IRMAA steps (linear world, MAGI year 2030): one anchor per line above baseline, each = the largest whole dollar with 50,000 + amount ≤ the AIM (bill 2031’s line, printed the November of 2030), the rail naming bill 2032’s line', () => {
    // ssBenefit 0 ⇒ IRMAA-MAGI = ordinary = ongoing 50,000 + amount (no inclusion ramp). The lines are
    // hand-composed per §1395r(i)(5), the Augusts COUNTED (insight 138 — never a quotient of the index's
    // clamped levels): nominal(2032) = round1000(the statute's amount × the factor to four places), the factor
    // 1.3224 (CMS's 2027 table, August 2018 to August 2026; 1 for the top) × (1 + r)⁵, the five Augusts to 2031 —
    // joint by the pinned ratio, over the MAGI year's price level index(2030); an INCLUSIVE line's last
    // safe MAGI is one NOMINAL dollar under it. The rate and the level are READ; the algebra is typed here.
    const schedule = irmaa.value
    const r = medicareCostTrend.value.cpiNearTermAvg
    const level = cumulativePriceIndex(2030, 0)
    const amounts = anchoredConversionAmounts(anchorWith({ irmaa: { schedule, billedYears: [linearWorld] } }))
    const steps = amounts.filter((a) => a.rail.kind === 'irmaa-step')
    const expected = schedule.tiers.map((_, k) => Math.floor(aimOf(k, 2030) - 50_000)).filter((a) => a >= 1)
    expect(steps.map((s) => s.amountReal)).toEqual(expected)
    // The rail still NAMES bill 2032's line, and its aim sits under it. (2026's rounded line compounded six Augusts
    // agreed there at 3.2 % a year; at 2.41 % it lands $1,000 to $2,000 low, so the line is worked from the statute.)
    steps.forEach((s, k) => {
      const t = schedule.tiers[k]!
      const factor = (t.lineIndexing === 'frozen-then-cpi' ? 1 : 1.3224) * (1 + r) ** (2031 - 2026)
      const nominalSingle = Math.round((t.statuteSingleAmount * (Math.round(factor * 10_000) / 10_000)) / 1_000) * 1_000
      const line = (nominalSingle * (t.mfjMagiThreshold / t.singleMagiThreshold)) / level
      if (s.rail.kind !== 'irmaa-step') throw new Error('irmaa-step only')
      expect(s.rail.threshold, `tier ${k + 1}`).toBeCloseTo(line, 6)
      expect(s.rail.aim, `tier ${k + 1}`).toBeCloseTo(aimOf(k, 2030), 6)
      expect(s.rail.aim, `tier ${k + 1}`).toBeLessThan(line)
    })
    // …tiers 1–4 sit ABOVE the pinned-2026-line anchor (the price gap the frame closes); the top tier, frozen through bill
    // 2027 and re-indexed from August 2026, sits within its $1,000 rounding of its pinned line ($750,039 in 2030).
    steps.slice(0, 4).forEach((s, k) => expect(s.amountReal).toBeGreaterThan(schedule.tiers[k]!.mfjMagiThreshold - 50_000))
  })

  it('the TOP IRMAA anchor lands one whole dollar UNDER the statute’s inclusive line — never ON it (§1395r(i)(3)(C): "at least $500,000", 150 % joint)', () => {
    // Typed from the statute (DND-012), not the table: the joint top line is 1.5 × $500,000. MAGI year
    // 2024 → bill 2026: the identity frame (the IRMAA metric here reads no calendar-year figure).
    const topLine = 1.5 * 500_000
    const identityWorld: CommittedYearIncome = { ...linearWorld, calendarYear: 2024 }
    const amounts = anchoredConversionAmounts(anchorWith({ committed: identityWorld, irmaa: { schedule: irmaa.value, billedYears: [identityWorld] } }))
    const top = amounts.filter((a) => a.rail.kind === 'irmaa-step').at(-1)!
    // The rail still NAMES the line; a one-year billed window binds in its own year, so the amount holds across it.
    // MAGI 2024's aim is bill 2025's line, before the schedule's own year: the pinned line (the plan's aged-plant frame), so the aim IS the line here.
    expect(top.rail).toEqual({ kind: 'irmaa-step', threshold: topLine, aim: topLine - 1, magiYear: 2024, firstCrossingMagiYear: null })
    expect(top.amountReal).toBe(topLine - 1 - 50_000) // linear world: IRMAA-MAGI = 50,000 + amount
  })

  it('the JUST-UNDER LAW holds on every anchor, including the SS-coupled IRMAA ramp (the grid’s defining property)', () => {
    // A COUPLED world: ssBenefit 40k drives the Pub-915 inclusion, so the exact dollar is the
    // engine's own piecewise ramp — the property, not a re-derived dollar, is the pin.
    const coupled: CommittedYearIncome = { ...linearWorld, ssBenefit: 40_000, ongoingTaxable: 30_000 }
    const anchor = anchorWith({ committed: coupled, acaCliffMagi: 120_000, irmaa: { schedule: irmaa.value, billedYears: [coupled] } })
    // RAIL CENSUS BEFORE THE LOOP (the c5e27180 shape, aimed at this arm's real hazard) — both
    // assertions below live INSIDE the loop. The list cannot go EMPTY in THIS world (the
    // bracket-edge branch of `anchoredConversionAmounts` is unguarded AND this household's $11,806
    // taxable baseline in 2030 sits under every finite edge — a baseline in the open top band would yield
    // none, and a sub-$1 amount is dropped), so the danger is not zero iterations: it is an anchor
    // set that silently LOSES A WHOLE RAIL, keeps iterating over the rails it still has, and reports
    // GREEN with this arm's titular subject — the SS-COUPLED IRMAA ramp — never touched. The SHIPPED
    // caller sets the IRMAA context for real — `solveAnchor.deriveConversionAnchor` builds it for any
    // healthcare-priced household with someone Medicare-enrolled at a billed window year, driven live
    // by `solveDispatch` — so this loss reaches the PRODUCT, not just the suite; the sibling arms are
    // strictly weaker predicates (ascending / deduped / integer) which all survive a missing rail. So
    // census the three INDEPENDENT branches (ACA, IRMAA, bracket) by KIND, with counts read from the
    // canonical year-keyed tables rather than from the enumerator under test.
    const anchors = anchoredConversionAmounts(anchor)
    const kinds = anchors.map((a) => a.rail.kind)
    const edgeCount = EDGES_2027.length
    expect(
      anchors.length,
      'every rail is enumerated: 1 ACA cliff + one per IRMAA tier + one per finite bracket edge',
    ).toBeGreaterThanOrEqual(1 + irmaa.value.tiers.length + edgeCount)
    expect(kinds.filter((k) => k === 'aca-cliff'), 'the ACA-cliff rail is represented').toHaveLength(1)
    expect(
      kinds.filter((k) => k === 'irmaa-step'),
      'the SS-COUPLED IRMAA rail — this arm’s titular subject — is represented on EVERY tier (all mfj thresholds sit above the $43,953 coupled IRMAA-MAGI baseline)',
    ).toHaveLength(irmaa.value.tiers.length)
    expect(
      kinds.filter((k) => k === 'bracket-edge'),
      'the bracket-edge rail is represented on every finite edge above the $11,806 taxable baseline',
    ).toHaveLength(edgeCount)
    // AND the Pub-915 coupling is genuinely in its SLOPED region on at least one anchor. TRUTH OF
    // THIS WORLD, recorded so the title is not read as more than it proves: every IRMAA anchor here
    // (≥ 154,000) sits ABOVE the 85%-cap knee (a ≈ 23,585), where the inclusion is FLAT (slope 1);
    // the 1.85 ramp is ridden by the SMALLEST anchor — the 10% top ($25,600 in 2027's table, $24,788 in 2030, in 2026
    // dollars) at 7,017. Measured through the SHIPPED producer, never re-derived arithmetic. (By hand in 2030: §86's lines
    // are $29,092 and $40,002, the provisional income $50,000, $13,953 of the benefit taxed, the deduction $32,147.)
    const magiAt = (a: number): number =>
      irmaaMagiAtFill({ ...coupled, conversion: coupled.conversion + a }, 0)
    const smallest = anchors[0]!.amountReal
    expect(
      magiAt(smallest + 1) - magiAt(smallest),
      'at least one anchor rides the SLOPED Pub-915 inclusion (slope > 1), not the post-85%-cap flat (slope exactly 1)',
    ).toBeGreaterThan(1.5)
    for (const { amountReal, rail } of anchors) {
      const at = (a: number): number => {
        const c = { ...coupled, conversion: coupled.conversion + a }
        if (rail.kind === 'aca-cliff') return acaMagiAtFill(c, 0)
        if (rail.kind === 'irmaa-step') return irmaaMagiAtFill(c, 0)
        return taxableIncomeAtFill(c, 0)
      }
      // A Medicare anchor is just under its AIM (gap 6's U5: the line already printed), which sits at or under its line.
      const railValue = rail.kind === 'aca-cliff' ? rail.magi : rail.kind === 'irmaa-step' ? rail.aim : rail.edge
      if (rail.kind === 'irmaa-step') expect(rail.aim, 'the aim never sits above the line').toBeLessThanOrEqual(rail.threshold)
      expect(at(amountReal), `${rail.kind} anchor ${amountReal} sits at-or-under its rail`).toBeLessThanOrEqual(railValue)
      expect(at(amountReal + 2), `${rail.kind} anchor ${amountReal}+2 crosses (just-under, not merely under)`).toBeGreaterThan(railValue)
    }
  })

  it('bracket edges (linear world, 2030): amount = the year’s edge + its SD − ongoing, to the whole dollar under (hand arithmetic per edge)', () => {
    // taxable(a) = max(0, ongoing + a − SD) ⇒ the anchor for edge e is e + SD − 50,000, both 2027's prints at what 2030
    // keeps of them: the 10% top's is (25,600 + 33,200) / 1.0241 × 0.9972³ − 50,000 = $6,935.32.
    const amounts = anchoredConversionAmounts(anchorWith({}))
    const brackets = amounts.filter((a) => a.rail.kind === 'bracket-edge')
    const expected = EDGES_2027.map((_, i) => Math.floor(edgeIn(i, 2030) + deductionIn(2030) - 50_000)).filter((a) => a >= 1)
    expect(expected[0]).toBe(6_935)
    expect(brackets.map((b) => b.amountReal)).toEqual(expected)
  })

  it('amounts are ascending, whole-dollar, and deduplicated', () => {
    const anchor = anchorWith({ acaCliffMagi: 100_000, irmaa: { schedule: irmaa.value, billedYears: [linearWorld] } })
    const amounts = anchoredConversionAmounts(anchor).map((a) => a.amountReal)
    expect(amounts).toEqual([...amounts].sort((x, y) => x - y))
    expect(new Set(amounts).size).toBe(amounts.length)
    expect(amounts.every((a) => Number.isInteger(a) && a >= 1)).toBe(true)
  })
})

describe('the IRMAA window — one flat amount repeats across years whose lines AND income MOVE (the Tier 1 year-0 anchors entry)', () => {
  // A candidate converts ONE real amount every year of the pre-RMD window (`applyCandidate` expands it
  // flat), but each year's MAGI meets its OWN bill's lines in its own price frame — lines that move with
  // the $1,000 rounding and the Trustees path's near-term → ultimate edge — ON TOP OF that year's own
  // committed income (Social Security arrives at a claim age). An anchor judged on year 0's lines and
  // income alone crosses its own tier in any year whose line sits lower or whose income sits higher —
  // the label lies there (council wf_71f675da-8cf).
  const world2026: CommittedYearIncome = { ...linearWorld, calendarYear: 2026 } // ss 0 ⇒ IRMAA-MAGI = 50,000 + amount
  /** Every year from..to at `frame`'s committed income — only the calendar (the lines) moves. */
  const framesOf = (frame: CommittedYearIncome, from: number, to: number): [CommittedYearIncome, ...CommittedYearIncome[]] => {
    const frames: CommittedYearIncome[] = []
    for (let y = from; y <= to; y++) frames.push({ ...frame, calendarYear: y })
    return frames as [CommittedYearIncome, ...CommittedYearIncome[]]
  }
  const irmaaPoints = (anchor: ConversionAnchorContext) =>
    anchoredConversionAmounts(anchor).flatMap((a) => (a.rail.kind === 'irmaa-step' ? [{ amountReal: a.amountReal, rail: a.rail }] : []))
  /** Hand-composed MFJ lines from the statute + the READ Trustees rate (DND 012 — never the enumerator's
   *  output), in the statute's form (gap 6's U5 step (2), §1395r(i)(5)): tiers 1–4 are their statutory amounts
   *  indexed from the 12-month CPI-U average ending August 2018, the top ("at least $500,000", 150 % joint,
   *  §1395r(i)(3)(C)) from August 2026 after its freeze through bill 2027 (§1395r(i)(5)(C)); the factor carried to
   *  four places, each rounded to $1,000 on the SINGLE line AFTER the increase; a MAGI year y bills in y + 2, so its
   *  line carries CPI to August of y + 1 — realized through August 2026 (each window's published months, summed
   *  here), then one Trustees year per August past it; a bill year at or before 2026 is the pinned line; in real
   *  dollars it sits over the MAGI year's level (1 + r)^(y − 2026); an INCLUSIVE line's last safe MAGI is one
   *  NOMINAL dollar under it. The premise: every rate read here is the near-term average (asserted in the first arm). */
  const r = medicareCostTrend.value.cpiNearTermAvg
  const windowMean = (augustYear: number): number => {
    const months = cpiUAugustWindows.value.find((w) => w.augustYear === augustYear)!.septemberToAugust.filter((v): v is number => v !== null)
    return months.reduce((sum, v) => sum + v, 0) / months.length
  }
  const realizedSince2018 = windowMean(2026) / windowMean(2018)
  const lineOf = (tierIdx: number, y: number): { line: number; lastSafe: number } => {
    const t = irmaa.value.tiers[tierIdx]!
    const projected = (1 + r) ** (y + 1 - 2026) // Augusts past the newest realized window
    const factor = t.lineIndexing === 'frozen-then-cpi' ? (y + 2 <= 2027 ? 1 : projected) : realizedSince2018 * projected
    const nominalSingle =
      y + 2 <= 2026 ? t.singleMagiThreshold : Math.round((t.statuteSingleAmount * (Math.round(factor * 10_000) / 10_000)) / 1_000) * 1_000
    const level = (1 + r) ** (y - 2026)
    const line = ((t.mfjMagiThreshold / t.singleMagiThreshold) * nominalSingle) / level
    return { line, lastSafe: t.lowerBoundInclusive ? line - 1 / level : line }
  }
  const TOP = irmaa.value.tiers.length - 1

  it('THE WITNESS (the top tier — F12-invariant): a 2026 start billed 2026–2030 keeps the first-year point AND gains one that stays under the top AIM in EVERY billed year', () => {
    const trend = medicareCostTrend.value
    expect(trend.anchorYear).toBe(2026)
    expect(trend.anchorYear + trend.premiums.length).toBeGreaterThanOrEqual(2031)
    expect(irmaa.value.tiers[TOP]!.singleMagiThreshold).toBe(500_000) // typed from the statute
    let minYear = 2026
    for (let y = 2027; y <= 2030; y++) if (aimOf(TOP, y) < aimOf(TOP, minYear)) minYear = y
    // NON-VACUITY (the b9-10 landmine — a price fix can make a witness vacuous): the window's lowest top
    // AIM is NOT year 0's, so the year-0 amount passes a later year's aim inside this window. Since gap 6's U5 it
    // crosses no LINE there (each later line sits a printed year above its aim), so its firstCrossingMagiYear is null,
    // and the window point is emitted on the aim alone (railAcrossWindow's first-year hold reads the aim).
    expect(minYear).not.toBe(2026)
    const yearZeroAmount = Math.floor(aimOf(TOP, 2026) - 50_000)
    expect(50_000 + yearZeroAmount, 'the year-0 amount passes the window’s lowest aim').toBeGreaterThan(aimOf(TOP, minYear))
    let firstCross: number | null = null
    for (let y = 2027; y <= 2030 && firstCross === null; y++) if (50_000 + yearZeroAmount >= lineOf(TOP, y).line) firstCross = y

    const points = irmaaPoints(anchorWith({ committed: world2026, irmaa: { schedule: irmaa.value, billedYears: framesOf(world2026, 2026, 2030) } }))
    const topPoints = points.filter((p) => p.rail.threshold > 700_000) // MFJ tier 4 sits near 434k, the top near 768k
    expect(topPoints).toHaveLength(2)
    const [windowPoint, firstYear] = topPoints // ascending: the window's lower line is the smaller amount
    // The first-year point is KEPT (the register's ⚑ NEGATIVE) and says where it stops holding.
    expect(firstYear!.amountReal).toBe(yearZeroAmount)
    expect(firstYear!.rail.magiYear).toBe(2026)
    expect(firstYear!.rail.firstCrossingMagiYear).toBe(firstCross)
    expect(firstYear!.rail.threshold).toBeCloseTo(lineOf(TOP, 2026).line, 6)
    // The window point binds in the window's lowest-aim year and adds no crossing in any billed year.
    expect(windowPoint!.amountReal).toBe(Math.floor(aimOf(TOP, minYear) - 50_000))
    expect(windowPoint!.rail.magiYear).toBe(minYear)
    expect(windowPoint!.rail.firstCrossingMagiYear).toBeNull()
    expect(windowPoint!.rail.threshold).toBeCloseTo(lineOf(TOP, minYear).line, 6)
  })

  it('THE INCOME WITNESS (the council’s frame hit): Social Security arriving mid-window moves the window point by 85 % of the benefit — never judged on year 0’s income', () => {
    // `retired`’s shape in the linear world: no other income, Social Security 0 in 2026, $30,000 from
    // 2027 (one spouse claims), $54,000 from 2028 (both). Above the §86 thresholds the inclusion is capped
    // at 85 % of the benefit (26 U.S.C. §86(a)(2)) — the premise, checked by hand: provisional income
    // (the conversion + half the benefit) sits far over the $44,000 base amount wherever an IRMAA line
    // binds, so the taxable part is 0.85 × SS in every such year (a deflating threshold only lowers it).
    const ss = (y: number): number => (y === 2026 ? 0 : y === 2027 ? 30_000 : 54_000)
    const noIncome: CommittedYearIncome = { ...world2026, ongoingTaxable: 0 }
    const frames = [2026, 2027, 2028, 2029, 2030].map((y) => ({ ...noIncome, calendarYear: y, priceShift: 0, ssBenefit: ss(y) })) as [
      CommittedYearIncome,
      ...CommittedYearIncome[],
    ]
    const TIER1 = 0
    let tight = 2026
    const roomOf = (y: number): number => aimOf(TIER1, y) - 0.85 * ss(y)
    for (let y = 2027; y <= 2030; y++) {
      // Sufficient for the cap: provisional income − the $44,000 MFJ adjusted base (§86(c)(2)) ≥ the
      // benefit ⇒ 0.85 × (PI − base) ≥ 0.85 × SS, so the 85 % term is the smaller one.
      expect(roomOf(y) + 0.5 * ss(y) - 44_000, `§86 premise (${y})`).toBeGreaterThanOrEqual(ss(y))
      if (roomOf(y) < roomOf(tight)) tight = y
    }
    expect(tight).toBeGreaterThanOrEqual(2028) // a year both benefits ride — never year 0's frame
    const points = irmaaPoints(anchorWith({ committed: frames[0], irmaa: { schedule: irmaa.value, billedYears: frames } }))
    const tier1 = points.filter((p) => p.rail.threshold < 250_000)
    expect(tier1).toHaveLength(2)
    const [windowPoint, firstYear] = tier1
    // Year 0 (no benefit yet) sits right at the aim (CMS's printed 2027 line); one spouse's claim puts it over 2027's LINE.
    expect(firstYear!.amountReal).toBe(Math.floor(aimOf(TIER1, 2026)))
    expect(firstYear!.amountReal).toBe(224_000)
    expect(firstYear!.rail.firstCrossingMagiYear).toBe(2027)
    // The window point is the tightest year's room: its aim less 85 % of both benefits.
    expect(windowPoint!.amountReal).toBe(Math.floor(roomOf(tight)))
    expect(windowPoint!.rail.magiYear).toBe(tight)
    expect(windowPoint!.rail.firstCrossingMagiYear).toBeNull()
    // 85 % of both benefits ($45,900) less the aim's rise from 2026 to the tight year.
    expect(firstYear!.amountReal - windowPoint!.amountReal).toBe(Math.floor(aimOf(TIER1, 2026)) - Math.floor(roomOf(tight)))
    expect(firstYear!.amountReal - windowPoint!.amountReal).toBeGreaterThan(44_000)
  })

  it('firstCrossingMagiYear is exactly the first billed year the amount adds a crossing — read through the BILL’s own predicate, on the SS-coupled ramp', () => {
    // 2026–2033: the aims of tiers 3, 4 and the top each dip under 2026's inside the window, so both
    // kinds of point exist. The bill's predicate (`irmaaTierApplies` on the schedule AS COMPARED for each
    // year, at that year's IRMAA-MAGI) is the judge — the enumerator and the bill must agree about which
    // dollar crosses.
    // Social Security ($40,000) arrives in 2028, so a first-year point sized before it crosses later: since gap 6's U5 a
    // constant income never crosses a line its aim sits a printed year under, which would leave the crossing arm vacuous.
    const coupled: CommittedYearIncome = { ...world2026, ssBenefit: 40_000, ongoingTaxable: 30_000 }
    const frames = framesOf(coupled, 2026, 2033).map((f) => (f.calendarYear < 2028 ? { ...f, ssBenefit: 0 } : f)) as [
      CommittedYearIncome,
      ...CommittedYearIncome[],
    ]
    const points = irmaaPoints(anchorWith({ committed: frames[0], irmaa: { schedule: irmaa.value, billedYears: frames } }))
    const magiAt = (f: CommittedYearIncome, a: number): number => irmaaMagiAtFill({ ...f, conversion: a }, 0)
    let held = 0
    let crossed = 0
    for (const { amountReal, rail } of points) {
      const binding = irmaaScheduleAsCompared(irmaa.value, rail.magiYear, 0)
      const tierIdx = binding.tiers.findIndex((t) => t.mfjMagiThreshold === rail.threshold)
      expect(tierIdx, `the rail names a line of its binding year (${rail.magiYear})`).toBeGreaterThanOrEqual(0)
      const tierAt = (f: CommittedYearIncome) => irmaaScheduleAsCompared(irmaa.value, f.calendarYear, 0).tiers[tierIdx]!
      const firstCross = frames.find((f) => !irmaaTierApplies(magiAt(f, 0), tierAt(f), 'mfj') && irmaaTierApplies(magiAt(f, amountReal), tierAt(f), 'mfj'))
      expect(rail.firstCrossingMagiYear, `amount ${amountReal} (tier ${tierIdx + 1})`).toBe(firstCross?.calendarYear ?? null)
      // Just-under in its binding year: two more dollars pass that year's AIM (gap 6's U5), at or under its line.
      const bindingFrame = frames.find((f) => f.calendarYear === rail.magiYear)!
      expect(magiAt(bindingFrame, amountReal), `amount ${amountReal} (tier ${tierIdx + 1}) at or under its aim`).toBeLessThanOrEqual(rail.aim)
      expect(magiAt(bindingFrame, amountReal + 2)).toBeGreaterThan(rail.aim)
      expect(rail.aim).toBeLessThanOrEqual(rail.threshold)
      if (rail.firstCrossingMagiYear === null) held++
      else crossed++
    }
    expect(crossed, 'a first-year point that crosses exists (non-vacuous)').toBeGreaterThan(0)
    expect(held, 'every tier keeps a point that holds across the window').toBe(irmaa.value.tiers.length)
  })

  it('NO SILENT VANISH: a tier committed income already crosses in one billed year still anchors on the years it does not', () => {
    // 2026's committed income ($240,000) is over tier 1's line; 2027–2028's ($50,000) is far under it. A
    // walk keyed on the first year's baseline would drop tier 1 for the whole window — a quietly narrower
    // grid (burned/062). The crossing the baseline already makes is excluded, never the tier.
    const frames: [CommittedYearIncome, ...CommittedYearIncome[]] = [
      { ...world2026, ongoingTaxable: 240_000 },
      { ...world2026, calendarYear: 2027 },
      { ...world2026, calendarYear: 2028 },
    ]
    const points = irmaaPoints(anchorWith({ committed: frames[0], irmaa: { schedule: irmaa.value, billedYears: frames } }))
    const tier1 = points.filter((p) => p.rail.threshold < 250_000)
    expect(tier1).toHaveLength(1) // no first-year point (its year is already over); the window point stands
    const tight = aimOf(0, 2027) < aimOf(0, 2028) ? 2027 : 2028
    expect(tier1[0]!.rail.magiYear).toBe(tight)
    expect(tier1[0]!.amountReal).toBe(Math.floor(aimOf(0, tight) - 50_000))
    expect(tier1[0]!.rail.firstCrossingMagiYear).toBeNull()
  })

  it('a window whose aims never bind tighter than year 0 adds NOTHING — the grid is the first-year walk exactly', () => {
    // MAGI 2027–2028, the income $1,000 lower in 2028: every tier's 2028 room sits at or above 2027's (computed below), so
    // each first-year point already holds. (At a constant income no two years running in the printed table serve: the lines
    // round to $1,000, so some tier's next aim always dips, tier 2's by $943 here.)
    const world2027: CommittedYearIncome = { ...world2026, calendarYear: 2027 }, world2028 = { ...world2027, calendarYear: 2028, ongoingTaxable: 49_000 }
    for (let i = 0; i < irmaa.value.tiers.length; i++) expect(aimOf(i, 2028) - 49_000, `tier ${i + 1}`).toBeGreaterThanOrEqual(aimOf(i, 2027) - 50_000)
    expect(aimOf(1, 2028), 'the dip the lower income covers').toBeLessThan(aimOf(1, 2027))
    const one = irmaaPoints(anchorWith({ committed: world2027, irmaa: { schedule: irmaa.value, billedYears: [world2027] } }))
    const two = irmaaPoints(anchorWith({ committed: world2027, irmaa: { schedule: irmaa.value, billedYears: [world2027, world2028] } }))
    expect(two).toEqual(one)
    expect(two).toHaveLength(irmaa.value.tiers.length)
    expect(two.every((p) => p.rail.firstCrossingMagiYear === null && p.rail.magiYear === 2027)).toBe(true)
  })

  it('MID-WINDOW ENROLLMENT: year 0 is not billed ⇒ every point binds in a billed year, and the first BILLED year keeps its own point', () => {
    // A household first enrolled mid-window (the verify pass's missed scope): only 2029–2031's MAGI is
    // billed. Year 0's lines are not a surcharge this household pays, so nothing anchors to them.
    const frames = framesOf(world2026, 2029, 2031)
    const points = irmaaPoints(anchorWith({ committed: world2026, irmaa: { schedule: irmaa.value, billedYears: frames } }))
    const years = frames.map((f) => f.calendarYear)
    for (const { rail } of points) expect(years).toContain(rail.magiYear)
    // Per tier: the first BILLED year's point (2029), plus a holding window point exactly when its amount passes a later
    // billed year's AIM (gap 6's U5: the first-year hold reads the aim; a crossing still reads the line).
    for (let i = 0; i < irmaa.value.tiers.length; i++) {
      const ofTier = points.filter((p) => Math.abs(p.rail.threshold - lineOf(i, p.rail.magiYear).line) < 1e-6)
      const first = ofTier.find((p) => p.rail.magiYear === 2029)
      expect(first, `tier ${i + 1} keeps its first-billed-year point`).toBeDefined()
      expect(first!.amountReal).toBe(Math.floor(aimOf(i, 2029) - 50_000))
      const passesALaterAim = [2030, 2031].some((y) => 50_000 + first!.amountReal > aimOf(i, y))
      if (!passesALaterAim) expect(ofTier, `tier ${i + 1}`).toHaveLength(1)
      else {
        expect(ofTier, `tier ${i + 1}`).toHaveLength(2)
        expect(ofTier.find((p) => p !== first)!.rail.firstCrossingMagiYear).toBeNull()
      }
    }
  })

  it('the billed-year frames are a contract, checked loud: non-empty, ascending, never before the anchor, one filing, conversion 0, the anchor’s own year IS the anchor', () => {
    const at = (frames: CommittedYearIncome[]) => () =>
      anchoredConversionAmounts(
        anchorWith({ committed: world2026, irmaa: { schedule: irmaa.value, billedYears: frames as [CommittedYearIncome, ...CommittedYearIncome[]] } }),
      )
    const y = (calendarYear: number, over: Partial<CommittedYearIncome> = {}): CommittedYearIncome => ({ ...world2026, calendarYear, ...over })
    expect(at([])).toThrow(/billedYears/)
    expect(at([y(2026.5)])).toThrow(/billedYears/)
    expect(at([y(2027), y(2026)])).toThrow(/ascending/)
    expect(at([y(2026), y(2026)])).toThrow(/ascending/)
    expect(at([y(2025), y(2026)])).toThrow(/before the anchor/)
    expect(at([y(2026), y(2027, { filing: 'single' })])).toThrow(/filing/)
    expect(at([y(2026), y(2027, { conversion: 1 })])).toThrow(/conversion 0/)
    expect(at([y(2026), y(2027, { ssBenefit: Number.NaN })])).toThrow(/finite/)
    expect(at([y(2026, { ssBenefit: 1 }), y(2027)])).toThrow(/anchor skeleton/)
    expect(at([y(2026), y(2027)])).not.toThrow()
  })
})

describe('the ACA-cliff and bracket-edge window — one flat amount meets a different frame each year (the b9-5 sibling of the IRMAA window)', () => {
  // The register's Tier 1 *The solver's ACA-cliff and bracket-edge anchors sit under their rail only in
  // YEAR 0's committed frame…*: a candidate converts ONE amount every window year, but the deduction stack
  // shrinks when the OBBBA senior bonus ends after 2028, and Social Security arrives at a claim age (85 %
  // of it into taxable income above the §86 thresholds, ALL of it into ACA-MAGI). Every expected dollar
  // below is typed from the statute + the READ constants (DND 012 — never the enumerator's output).
  const add65In = (year: number): number => law(year, age65AdditionMFJ.value, age65AdditionMFJ2027.value)
  const sb = seniorBonus.value
  /** The finite joint bands, by index: the two printed tables carry the same six. */
  const bands = EDGES_2027.map((_, i) => i)
  /** Every year from..to at `frame`'s committed income, `over(y)` patching a year. */
  const yearsOf = (
    frame: CommittedYearIncome,
    from: number,
    to: number,
    over: (y: number) => Partial<CommittedYearIncome> = () => ({}),
  ): [CommittedYearIncome, ...CommittedYearIncome[]] => {
    const out: CommittedYearIncome[] = []
    for (let y = from; y <= to; y++) out.push({ ...frame, calendarYear: y, ...over(y) })
    return out as [CommittedYearIncome, ...CommittedYearIncome[]]
  }
  const withWindow = (years: [CommittedYearIncome, ...CommittedYearIncome[]], acaPricedYears: number[] = [], acaCliffMagi: number | null = null) =>
    anchorWith({ committed: years[0], acaCliffMagi, window: { years, acaPricedYears } })
  /** The points on one band's top, named by the band's index: each rail carries the top of its own binding year. */
  const onEdge = (rail: AnchoredRail, band: number): rail is Extract<AnchoredRail, { kind: 'bracket-edge' }> =>
    rail.kind === 'bracket-edge' && Math.abs(rail.edge - edgeIn(band, rail.calendarYear)) < 1e-6
  const edgePoints = (anchor: ConversionAnchorContext, band: number) =>
    anchoredConversionAmounts(anchor).flatMap((a) => (onEdge(a.rail, band) ? [{ amountReal: a.amountReal, rail: a.rail }] : []))

  it('THE BONUS WITNESS: a both-65+ couple 2026–2030 keeps the first-year point (the bonus’s room, which 2027’s wider printed table still holds, crossing in 2028) AND gains the point that holds in every year, 2030’s (the bonus is gone and the edge is at its lowest)', () => {
    // Taxable = ongoing + a − (SD + 2 × the 65+ addition + 2 × the per-person bonus), the bonus being the
    // statute's NOMINAL $6,000 deflated by the year's price level inside 2025–2028 and 0 from 2029. At the
    // first edge the MAGI sits far under the phase-out start (checked), so the bonus is whole. 2027 reads its own printed
    // table: the edge, the SD and the additions, 25,600 + 33,200 + 3,400 over one year of prices, rise by $436.26 in 2026
    // dollars while the deflated bonus loses $282.39, so the room rises $153.86 and 2026's point still holds there. After
    // 2027 each keeps 0.9972 of the year before's value and the bonus keeps shrinking, so 2028's room is $291.95 short of
    // 2026's, and after the bonus ends the last year leaves the least room.
    const through = seniorBonus.sunsetAfter!
    expect(through).toBe(2028) // P.L. 119-21: the bonus ends after tax year 2028
    const bonus = (y: number): number => (y <= through ? (2 * sb.perPerson65Plus) / cumulativePriceIndex(y, 0) : 0)
    const room = (y: number): number => edgeIn(0, y) + deductionIn(y) + 2 * add65In(y) + bonus(y) - 50_000
    expect([2026, 2027, 2028, 2029, 2030].map((y) => Math.floor(room(y)))).toEqual([22_300, 22_453, 22_008, 10_396, 10_227])
    expect(50_000 + room(2026), 'premise: MAGI under the phase-out start — the bonus is whole').toBeLessThan(sb.phaseOutStart.mfj / cumulativePriceIndex(2026, 0))
    expect(cumulativePriceIndex(2027, 0), 'premise: the price level rises in 2027, so the nominal bonus shrinks in real dollars').toBeGreaterThan(1)
    const both65: CommittedYearIncome = { ...linearWorld, count65: 2, calendarYear: 2026 }
    const points = edgePoints(withWindow(yearsOf(both65, 2026, 2030)), 0)
    expect(points).toHaveLength(2)
    const [windowPoint, firstYear] = points // ascending: the bonus-free years leave less room
    expect(firstYear!.amountReal).toBe(Math.floor(room(2026)))
    expect(firstYear!.rail).toEqual({ kind: 'bracket-edge', edge: EDGES_2026[0]!, calendarYear: 2026, firstCrossingYear: 2028 })
    expect(windowPoint!.amountReal).toBe(Math.floor(room(2030)))
    expect(windowPoint!.rail).toMatchObject({ kind: 'bracket-edge', calendarYear: 2030, firstCrossingYear: null })
    expect(firstYear!.amountReal - windowPoint!.amountReal, 'the two points sit at least the whole bonus apart').toBeGreaterThan(2 * sb.perPerson65Plus)
  })

  it('THE INCOME WITNESS: Social Security arriving mid-window moves the window point by 85 % of the benefit — never judged on year 0’s income', () => {
    // Post-sunset, under 65 (no bonus, no 65+ addition): taxable = a + taxableSS − SD. At the SECOND edge
    // the provisional income sits far over the §86 MFJ adjusted base (checked), so the taxable part is the
    // 85 % cap, 0.85 × SS (26 U.S.C. §86(a)(2); a deflating threshold only lowers it).
    const ss = (y: number): number => (y === 2030 ? 0 : y === 2031 ? 30_000 : 54_000)
    const room = (y: number): number => edgeIn(1, y) + deductionIn(y) - 0.85 * ss(y)
    for (const y of [2031, 2032, 2033]) {
      expect(room(y) + 0.5 * ss(y) - 44_000, `§86 premise (${y}): PI − the adjusted base ≥ the benefit`).toBeGreaterThanOrEqual(ss(y))
    }
    const noIncome: CommittedYearIncome = { ...linearWorld, ongoingTaxable: 0 }
    const points = edgePoints(withWindow(yearsOf(noIncome, 2030, 2033, (y) => ({ ssBenefit: ss(y) }))), 1)
    expect(points).toHaveLength(2)
    const [windowPoint, firstYear] = points
    expect(firstYear!.amountReal).toBe(Math.floor(room(2030)))
    expect(firstYear!.rail).toMatchObject({ calendarYear: 2030, firstCrossingYear: 2031 })
    expect(windowPoint!.amountReal).toBe(Math.floor(room(2033))) // both benefits ride from 2032, and the edge is lowest in the last year
    expect(windowPoint!.rail).toMatchObject({ calendarYear: 2033, firstCrossingYear: null })
  })

  it('THE ACA WITNESS: the cliff binds only in the years the engine PRICES under it — Social Security moves it by the WHOLE benefit, an unpriced year never binds', () => {
    // ACA-MAGI = ongoing + a + the whole benefit (no Pub-915 coupling), against ONE cliff dollar.
    const cliff = 100_000
    const ss = (y: number): number => [0, 10_000, 20_000, 60_000][y - 2030]!
    const frames = yearsOf({ ...linearWorld, ssBenefit: 0 }, 2030, 2033, (y) => ({ ssBenefit: ss(y) }))
    // 2033 is NOT priced (say, both on Medicare): its $60,000 of benefit must not bind the cliff anywhere.
    const aca = anchoredConversionAmounts(withWindow(frames, [2030, 2031, 2032], cliff)).filter((a) => a.rail.kind === 'aca-cliff')
    expect(aca).toEqual([
      { amountReal: cliff - 50_000 - 20_000, rail: { kind: 'aca-cliff', magi: cliff, calendarYear: 2032, firstCrossingYear: null } },
      { amountReal: cliff - 50_000, rail: { kind: 'aca-cliff', magi: cliff, calendarYear: 2030, firstCrossingYear: 2031 } },
    ])
    // Year 0 UNPRICED, a later year priced: no first-year point (year 0 owes no premium), the priced year's own.
    const later = anchoredConversionAmounts(withWindow(frames, [2032], cliff)).filter((a) => a.rail.kind === 'aca-cliff')
    expect(later).toEqual([{ amountReal: cliff - 50_000 - 20_000, rail: { kind: 'aca-cliff', magi: cliff, calendarYear: 2032, firstCrossingYear: null } }])
  })

  it('NO SILENT VANISH: an edge year 0’s income already passes still anchors on the years it does not — including edges BELOW year 0’s baseline', () => {
    // 2030's committed income ($200,000) is over the first two edges; 2031–2032's ($50,000) is under both.
    const frames = yearsOf(linearWorld, 2030, 2032, (y) => (y === 2030 ? { ongoingTaxable: 200_000 } : {}))
    for (const i of [0, 1]) {
      const edge = `the ${EDGES_2027[i]} edge`
      expect(200_000 - deductionIn(2030), `premise: year 0 is already over ${edge}`).toBeGreaterThan(edgeIn(i, 2030))
      const points = edgePoints(withWindow(frames), i)
      expect(points, edge).toHaveLength(1)
      // 2032's, the lower of the two years the income sits under.
      expect(points[0]!.amountReal, edge).toBe(Math.floor(edgeIn(i, 2032) + deductionIn(2032) - 50_000))
      expect(points[0]!.rail, edge).toMatchObject({ calendarYear: 2032, firstCrossingYear: null })
    }
  })

  it('a window whose frames never bind tighter than year 0 adds NOTHING — the grid is the first-year walk exactly', () => {
    // Past 2027 the tops and the deduction fall 0.28% a year, at most $2,242 here (the 35% top's, with the deduction, into
    // 2031), so income that falls $3,000 a year leaves every later year more room.
    const falling = (y: number): Partial<CommittedYearIncome> => ({ ongoingTaxable: 50_000 - 3_000 * (y - 2030) })
    const one = anchoredConversionAmounts(withWindow([linearWorld]))
    const three = anchoredConversionAmounts(withWindow(yearsOf(linearWorld, 2030, 2032, falling)))
    expect(three).toEqual(one)
    // …and an ABSENT window (the U14 oracle fixtures) is that same walk.
    expect(anchoredConversionAmounts(anchorWith({}))).toEqual(one)
  })

  it('steady income: every edge keeps its first-year point and gains one that holds to the last year, when the edge is lowest', () => {
    const steady = withWindow(yearsOf(linearWorld, 2030, 2032))
    for (const i of bands) {
      const at = (y: number): number => Math.floor(edgeIn(i, y) + deductionIn(y) - 50_000)
      expect(edgePoints(steady, i).map((p) => [p.amountReal, p.rail.calendarYear, p.rail.firstCrossingYear]), `edge ${EDGES_2027[i]}`).toEqual(
        [[at(2032), 2032, null], [at(2030), 2030, 2031]].filter(([amount]) => (amount as number) >= 1),
      )
    }
  })

  it('steady income from 2026: 2027’s printed table lifts every edge above 2026’s, so a first-year point holds through 2029 and first crosses in 2030; a window that ends by 2029 adds no point', () => {
    // Under 65, no benefit: the room is the edge plus the deduction less the $50,000. By hand, in 2026 dollars, the 10%
    // band: 24,800 + 32,200 = 57,000 in 2026; (25,600 + 33,200) / 1.0241 = 57,416.27 in 2027, then × 0.9972 a year:
    // 57,255.50, 57,095.19 and, in 2030, 56,935.32, the first year under 57,000.
    expect([2026, 2027, 2028, 2029, 2030].map((y) => Number((edgeIn(0, y) + deductionIn(y)).toFixed(2)))).toEqual([57_000, 57_416.27, 57_255.5, 57_095.19, 56_935.32])
    const from2026: CommittedYearIncome = { ...linearWorld, calendarYear: 2026 }
    for (const i of bands) {
      const at = (y: number): number => Math.floor(edgeIn(i, y) + deductionIn(y) - 50_000)
      for (const y of [2027, 2028, 2029]) expect(at(y), `premise: ${y} leaves the ${EDGES_2026[i]} band more room than 2026`).toBeGreaterThan(at(2026))
      expect(at(2030), 'premise: 2030 leaves less').toBeLessThan(at(2026))
      const read = (to: number) => edgePoints(withWindow(yearsOf(from2026, 2026, to)), i).map((p) => [p.amountReal, p.rail.calendarYear, p.rail.firstCrossingYear])
      expect(read(2029), `edge ${EDGES_2026[i]}, 2026 to 2029`).toEqual([[at(2026), 2026, null]])
      expect(read(2030), `edge ${EDGES_2026[i]}, 2026 to 2030`).toEqual([[at(2030), 2030, null], [at(2026), 2026, 2030]])
    }
  })

  it('firstCrossingYear is exactly the first window year the amount adds a crossing, and every point is just-under in its binding year — on the SS-coupled ramp, every edge', () => {
    const coupled: CommittedYearIncome = { ...linearWorld, count65: 2, calendarYear: 2026, priceShift: 0, ssBenefit: 0, ongoingTaxable: 30_000 }
    const frames = yearsOf(coupled, 2026, 2031, (y) => ({ ssBenefit: y < 2028 ? 0 : 40_000 }))
    const taxableAt = (f: CommittedYearIncome, a: number): number => taxableIncomeAtFill({ ...f, conversion: a }, 0)
    let held = 0
    let crossed = 0
    for (const { amountReal, rail } of anchoredConversionAmounts(withWindow(frames))) {
      if (rail.kind !== 'bracket-edge') continue
      const band = bands.find((i) => onEdge(rail, i))
      if (band === undefined) throw new Error(`no band's top is ${rail.edge} in ${rail.calendarYear}`)
      const topIn = (f: CommittedYearIncome): number => edgeIn(band, f.calendarYear) // the band's top that year
      const firstCross = frames.find((f) => taxableAt(f, 0) <= topIn(f) && taxableAt(f, amountReal) > topIn(f))
      expect(rail.firstCrossingYear, `amount ${amountReal} (edge ${rail.edge})`).toBe(firstCross?.calendarYear ?? null)
      const binding = frames.find((f) => f.calendarYear === rail.calendarYear)!
      expect(taxableAt(binding, amountReal), 'at-or-under in its binding year').toBeLessThanOrEqual(rail.edge)
      expect(taxableAt(binding, amountReal + 2), 'just-under: two more dollars cross').toBeGreaterThan(rail.edge)
      if (rail.firstCrossingYear === null) held++
      else crossed++
    }
    expect(crossed, 'a first-year point that crosses exists (non-vacuous)').toBeGreaterThan(0)
    expect(held, 'every edge keeps a point that holds across the window').toBe(bands.length)
  })

  it('THE HOME-SALE WITNESS (gap 5’s U9): a sale year’s gain moves the ACA cliff by the whole slice and no bracket edge; frames that disagree on carrying it are refused', () => {
    // Linear world (2030–2032, under 65, no benefit): a $100,000 slice in 2031, 0 in the other frames (one run carries it
    // on every frame). ACA-MAGI = 50,000 + a + the gain, against one $200,000 cliff priced every year; taxable income =
    // 50,000 + a − SD with the gain stacked above it, so every edge point is the no-sale window's.
    const gainOf = (y: number): number => (y === 2031 ? 100_000 : 0)
    const withSale = yearsOf({ ...linearWorld, committedGain: 0 }, 2030, 2032, (y) => ({ committedGain: gainOf(y) }))
    const noSale = yearsOf(linearWorld, 2030, 2032)
    const cliff = 200_000
    const aca = anchoredConversionAmounts(withWindow(withSale, [2030, 2031, 2032], cliff)).filter((a) => a.rail.kind === 'aca-cliff')
    expect(aca).toEqual([
      { amountReal: cliff - 50_000 - 100_000, rail: { kind: 'aca-cliff', magi: cliff, calendarYear: 2031, firstCrossingYear: null } },
      { amountReal: cliff - 50_000, rail: { kind: 'aca-cliff', magi: cliff, calendarYear: 2030, firstCrossingYear: 2031 } },
    ])
    for (const i of bands) expect(edgePoints(withWindow(withSale), i), `edge ${EDGES_2027[i]}`).toEqual(edgePoints(withWindow(noSale), i))
    // One run's frames: the gain on every frame or none; year 0's frame is the skeleton; finite ≥ 0.
    const { committedGain: _dropped, ...bare } = withSale[2]!
    expect(() => anchoredConversionAmounts(withWindow([withSale[0], withSale[1]!, bare]))).toThrow(/disagree on whether a committed long-term gain \(a home sale's or the yield's\) rides/)
    expect(() => anchoredConversionAmounts(anchorWith({ committed: withSale[0], window: { years: [{ ...withSale[0], committedGain: 1 }, ...withSale.slice(1)], acaPricedYears: [] } }))).toThrow(
      /anchor skeleton/,
    )
    expect(() => anchoredConversionAmounts(withWindow([withSale[0], { ...withSale[1]!, committedGain: -1 }, withSale[2]!]))).toThrow(/committedGain must be finite/)
  })

  it('THE TAX-FREE WITNESS (the yearly yield build’s U4, KTD8): year 0’s tax-free interest rides every frame as a skeleton, moves the ACA cliff by itself and no bracket edge; frames that disagree on carrying it are refused', () => {
    // The linear world (2030–2032, under 65, no benefit) with $3,000 of tax-free interest on every frame: ACA-MAGI =
    // 50,000 + a + 3,000 against a $200,000 cliff, so the cliff's amount is $3,000 lower; taxable income never reads it.
    const withTaxFree = yearsOf({ ...linearWorld, committedTaxFree: 3_000 }, 2030, 2032)
    const without = yearsOf(linearWorld, 2030, 2032)
    const cliff = 200_000
    const acaOf = (years: [CommittedYearIncome, ...CommittedYearIncome[]]) =>
      anchoredConversionAmounts(withWindow(years, [2030, 2031, 2032], cliff)).filter((a) => a.rail.kind === 'aca-cliff')
    expect(acaOf(withTaxFree).map((a) => a.amountReal)).toEqual(acaOf(without).map((a) => a.amountReal - 3_000))
    for (const i of bands) expect(edgePoints(withWindow(withTaxFree), i), `edge ${EDGES_2027[i]}`).toEqual(edgePoints(withWindow(without), i))
    // One run's frames: present on every frame or none, year 0's frame the skeleton, finite and above $0 when present.
    const { committedTaxFree: _dropped, ...bare } = withTaxFree[2]!
    expect(() => anchoredConversionAmounts(withWindow([withTaxFree[0], withTaxFree[1]!, bare]))).toThrow(/disagree on whether tax-free interest rides/)
    expect(() => anchoredConversionAmounts(anchorWith({ committed: withTaxFree[0], window: { years: [{ ...withTaxFree[0], committedTaxFree: 1 }, ...withTaxFree.slice(1)], acaPricedYears: [] } }))).toThrow(/anchor skeleton/)
    expect(() => anchoredConversionAmounts(withWindow([withTaxFree[0], { ...withTaxFree[1]!, committedTaxFree: Number.NaN }, withTaxFree[2]!]))).toThrow(/committedTaxFree must be finite > 0/)
  })

  it('THE YIELD-ORDINARY WITNESS (the register’s Tier 1 *The solver’s marketplace anchor is judged in the rail module’s order of addition…*): the yield’s ordinary part rides its own field, every bracket edge reads it exactly as when it was folded into the ongoing income, the cliff moves by it; frames that disagree on carrying it are refused', () => {
    // The linear world with $3,600 of interest beside $50,000 of pension: the bracket edges and the cliff read $53,600 of
    // ongoing income, so every edge point is the folded frame's bit for bit, and the cliff's amount is $3,600 lower.
    const apart = yearsOf({ ...linearWorld, committedYieldOrdinary: 3_600 }, 2030, 2032)
    const folded = yearsOf({ ...linearWorld, ongoingTaxable: 53_600 }, 2030, 2032)
    const without = yearsOf(linearWorld, 2030, 2032)
    const cliff = 200_000
    const acaOf = (years: [CommittedYearIncome, ...CommittedYearIncome[]]) =>
      anchoredConversionAmounts(withWindow(years, [2030, 2031, 2032], cliff)).filter((a) => a.rail.kind === 'aca-cliff')
    expect(acaOf(apart).map((a) => a.amountReal)).toEqual(acaOf(without).map((a) => a.amountReal - 3_600))
    for (const i of bands) expect(edgePoints(withWindow(apart), i), `edge ${EDGES_2027[i]}`).toEqual(edgePoints(withWindow(folded), i))
    // One run's frames: present on every frame or none, year 0's frame the skeleton, finite and at least $0 when present.
    const { committedYieldOrdinary: _dropped, ...bare } = apart[2]!
    expect(() => anchoredConversionAmounts(withWindow([apart[0], apart[1]!, bare]))).toThrow(/disagree on whether the yield's ordinary part rides/)
    expect(() => anchoredConversionAmounts(anchorWith({ committed: apart[0], window: { years: [{ ...apart[0], committedYieldOrdinary: 1 }, ...apart.slice(1)], acaPricedYears: [] } }))).toThrow(/anchor skeleton/)
    expect(() => anchoredConversionAmounts(withWindow([apart[0], { ...apart[1]!, committedYieldOrdinary: Number.NaN }, apart[2]!]))).toThrow(/committedYieldOrdinary must be finite/)
  })

  it('the window is a contract, checked loud: starts AT the skeleton, ascending, priced years a subset, a cliff dollar iff a priced year', () => {
    const y = (calendarYear: number, over: Partial<CommittedYearIncome> = {}): CommittedYearIncome => ({ ...linearWorld, calendarYear, ...over })
    const at = (years: CommittedYearIncome[], priced: number[] = [], cliff: number | null = null) => () =>
      anchoredConversionAmounts(anchorWith({ acaCliffMagi: cliff, window: { years: years as [CommittedYearIncome, ...CommittedYearIncome[]], acaPricedYears: priced } }))
    expect(at([])).toThrow(/window\.years is empty/)
    expect(at([y(2031)])).toThrow(/not at the anchor skeleton/)
    expect(at([y(2030), y(2030)])).toThrow(/ascending/)
    expect(at([y(2030, { ongoingTaxable: 1 })])).toThrow(/anchor skeleton/)
    expect(at([y(2030), y(2031, { conversion: 1 })])).toThrow(/conversion 0/)
    expect(at([y(2030), y(2031)], [2032], 100_000)).toThrow(/not a window year/)
    expect(at([y(2030), y(2031)], [2031, 2030], 100_000)).toThrow(/ascending/)
    expect(at([y(2030), y(2031)], [2031], null)).toThrow(/present iff/)
    expect(at([y(2030), y(2031)], [], 100_000)).toThrow(/present iff/)
    expect(at([y(2030), y(2031)], [2031], 100_000)).not.toThrow()
  })
})

describe('enumerateCandidates — the full set + the RMD-first legality filter', () => {
  const window = { startYearOffset: 4, years: 4 }

  it('the conventional-order / conversion-0 baseline is ALWAYS present (case (v)’s requirement)', () => {
    const { candidates } = enumerateCandidates({ anchor: anchorWith({}), window })
    const baseline = candidates.filter(
      (c) => c.provenance === 'conventional-baseline' && c.policy === CONVENTIONAL_POLICY && c.conversion === null,
    )
    expect(baseline).toHaveLength(1)
  })

  it('K = 4 policies × (1 + feasible amounts), and every grid conversion carries its window + rail', () => {
    const anchor = anchorWith({ acaCliffMagi: 100_000 })
    const { candidates } = enumerateCandidates({ anchor, window })
    const nAmounts = anchoredConversionAmounts(anchor).length
    expect(candidates).toHaveLength(4 * (1 + nAmounts))
    for (const c of candidates) {
      if (c.conversion !== null) {
        expect(c.conversion.startYearOffset).toBe(4)
        expect(c.conversion.years).toBe(4)
        expect(c.anchoredRail).toBeDefined()
      }
    }
  })

  it('an over-headroom amount is REJECTED with the sentinel — recorded, never silently scored (insight 027)', () => {
    // Headroom = pretaxAvailable 30,000 − rmd 10,000 = 20,000; the 50,000 ACA anchor exceeds it.
    const anchor = anchorWith({ acaCliffMagi: 100_000, pretaxAvailableAtStart: 30_000, rmdAtStart: 10_000 })
    const { candidates, rejected } = enumerateCandidates({ anchor, window })
    expect(rejected).toContainEqual({
      amountReal: 50_000,
      rail: { kind: 'aca-cliff', magi: 100_000, calendarYear: 2030, firstCrossingYear: null },
      reason: 'exceeds-post-rmd-headroom',
      headroomReal: 20_000,
    })
    expect(candidates.some((c) => (c.conversion as RothConversionAmountPlan | null)?.annualAmountReal === 50_000)).toBe(false)
    // The conversion-0 arms survive the filter (a legality filter never removes the baseline).
    expect(candidates.filter((c) => c.conversion === null)).toHaveLength(4)
  })

  it('the user baseline is out-of-grid and labeled; the custom⟺order biconditional is enforced', () => {
    const { candidates } = enumerateCandidates({
      anchor: anchorWith({}),
      window,
      userBaseline: { policy: 'custom', drawdownOrder: ['roth', 'pretax', 'taxable'] },
    })
    const user = candidates.filter((c) => c.provenance === 'user-baseline')
    expect(user).toEqual([
      { policy: 'custom', conversion: null, provenance: 'user-baseline', drawdownOrder: ['roth', 'pretax', 'taxable'] },
    ])
    expect(() =>
      enumerateCandidates({ anchor: anchorWith({}), window, userBaseline: { policy: 'custom' } }),
    ).toThrow(/biconditional/)
    expect(() =>
      enumerateCandidates({
        anchor: anchorWith({}),
        window,
        userBaseline: { policy: 'proportional', drawdownOrder: ['roth', 'pretax', 'taxable'] },
      }),
    ).toThrow(/biconditional/)
  })

  it('window + anchor domain guards fail loud (insight 010 — finiteness first, integers only)', () => {
    expect(() => enumerateCandidates({ anchor: anchorWith({}), window: { startYearOffset: -1, years: 4 } })).toThrow()
    expect(() => enumerateCandidates({ anchor: anchorWith({}), window: { startYearOffset: 0, years: 0 } })).toThrow()
    expect(() =>
      enumerateCandidates({ anchor: anchorWith({ pretaxAvailableAtStart: Number.NaN }), window }),
    ).toThrow(/finite/)
    expect(() => enumerateCandidates({ anchor: anchorWith({ rmdAtStart: Number.NaN }), window })).toThrow(/finite/)
  })
})

describe('applyCandidate — the shared apply seam (the buildArmParams discipline)', () => {
  const base: SimulationParams = {
    initialPortfolio: 1000,
    annualSpendingReal: 40,
    stockWeight: 0.5,
    people: [
      { sex: 'male', currentAge: 65, birthYear: 1961, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 65 },
    ],
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
    paths: 100,
    maxHorizonYears: 30,
    longevityMode: 'fixed-horizon',
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2026,
      buckets: { taxable: 0, pretax: 1000, roth: 0 },
      filing: 'mfj',
      conversions: [5, 5, 5], // the base's own schedule — a candidate must STRIP it
    },
  }

  it('a conversion candidate carries EXACTLY its own plan (base conversions stripped), expanded to absolute years', () => {
    const out = applyCandidate(base, {
      policy: 'bracket-fill',
      conversion: { annualAmountReal: 20_000, startYearOffset: 2, years: 2 },
      provenance: 'grid',
    })
    expect(out.drawdownPolicy).toBe('bracket-fill')
    expect(out.overlay?.conversions).toEqual([0, 0, 20_000, 20_000])
  })

  it('the conversion-0 arm is genuinely conversion-FREE (absence — the reduce-to-spine signal, never a zero-fill)', () => {
    const out = applyCandidate(base, { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' })
    expect(out.overlay).toBeDefined()
    expect('conversions' in out.overlay!).toBe(false)
  })

  it('every field the candidate does not name is the base’s byte-for-byte, and DRAW DIMENSIONS never move (the S3 CRN premise)', () => {
    const out = applyCandidate(base, {
      policy: 'pre-tax-first',
      conversion: { annualAmountReal: 10_000, startYearOffset: 0, years: 1 },
      provenance: 'grid',
    })
    expect(out.paths).toBe(base.paths)
    expect(out.maxHorizonYears).toBe(base.maxHorizonYears)
    expect(out.people).toBe(base.people) // reference-equal — never rebuilt
    expect(out.market).toBe(base.market)
    expect(out.overlay?.buckets).toBe(base.overlay!.buckets)
  })

  it('drawdownOrder rides ONLY a custom candidate; a base order is stripped for named-policy candidates', () => {
    const basedOrder: SimulationParams = { ...base, drawdownPolicy: 'custom', drawdownOrder: ['roth', 'pretax', 'taxable'] }
    const named = applyCandidate(basedOrder, { policy: 'proportional', conversion: null, provenance: 'grid' })
    expect('drawdownOrder' in named).toBe(false)
    const custom = applyCandidate(base, {
      policy: 'custom',
      conversion: null,
      provenance: 'user-baseline',
      drawdownOrder: ['roth', 'pretax', 'taxable'],
    })
    expect(custom.drawdownOrder).toEqual(['roth', 'pretax', 'taxable'])
  })

  it('a conversion candidate on an overlay-less base fails loud (tax must be ON to price a conversion)', () => {
    const { overlay: _o, ...spineBase } = base
    expect(() =>
      applyCandidate(spineBase, { policy: 'proportional', conversion: { annualAmountReal: 1, startYearOffset: 0, years: 1 }, provenance: 'grid' }),
    ).toThrow(/overlay/)
  })

  it('a window entirely past the horizon fails LOUD (U14 fold) — never a silent conversion-0 twin under a conversion-bearing id', () => {
    // expandRothConversion returns undefined at startYearOffset ≥ horizon; the old spread
    // silently dropped the key, scoring this candidate byte-identical to the conversion-0 arm.
    expect(() =>
      applyCandidate(base, {
        policy: 'bracket-fill',
        conversion: { annualAmountReal: 20_000, startYearOffset: base.maxHorizonYears, years: 2 },
        provenance: 'grid',
      }),
    ).toThrow(/entirely past the .*horizon/)
    // The boundary CONTROL: the last in-horizon year is legal and expands (fail-loud is not over-broad).
    const lastYear = applyCandidate(base, {
      policy: 'bracket-fill',
      conversion: { annualAmountReal: 20_000, startYearOffset: base.maxHorizonYears - 1, years: 2 },
      provenance: 'grid',
    })
    expect(lastYear.overlay?.conversions).toHaveLength(base.maxHorizonYears)
    expect(lastYear.overlay?.conversions?.[base.maxHorizonYears - 1]).toBe(20_000)
  })
})

describe('solverCandidateId — provenance-widened + injective (U15 §S0.4)', () => {
  it('the three provenance arms give DISTINCT ids for the SAME policy:amount', () => {
    const grid: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'grid' }
    const conventional: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
    const userBaseline: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'user-baseline' }
    expect(solverCandidateId(grid)).toBe('grid:taxable-first:0')
    expect(solverCandidateId(conventional)).toBe('conventional:taxable-first:0')
    expect(solverCandidateId(userBaseline)).toBe('baseline:taxable-first:0')
    expect(new Set([grid, conventional, userBaseline].map(solverCandidateId)).size).toBe(3)
  })

  it('resolves the MODAL collision: a non-custom userBaseline no longer aliases the conventional taxable-first:0', () => {
    // The fold's named gap: when the user's CURRENT strategy IS the common default (taxable-first),
    // the injected userBaseline and the enumerator's conventional baseline both minted `taxable-first:0`.
    const { candidates } = enumerateCandidates({
      anchor: {
        committed: { rmd: 0, conversion: 0, ongoingTaxable: 0, ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear: 2026, priceShift: 0 },
        acaCliffMagi: null,
        irmaa: null,
        pretaxAvailableAtStart: 400_000,
        rmdAtStart: 0,
      },
      window: { startYearOffset: 0, years: 1 },
      userBaseline: { policy: 'taxable-first' },
    })
    const ids = candidates.map(solverCandidateId)
    // Injective by construction: the WHOLE enumerated set has no duplicate id.
    expect(new Set(ids).size).toBe(ids.length)
    // Both taxable-first:0 candidates exist, now DISTINCTLY (the two real points, different jobs).
    expect(ids).toContain('conventional:taxable-first:0')
    expect(ids).toContain('baseline:taxable-first:0')
  })

  it('a conversion arm carries its whole-dollar amount in the id', () => {
    const c: CandidateStrategy = {
      policy: 'taxable-first',
      conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 },
      provenance: 'grid',
    }
    expect(solverCandidateId(c)).toBe('grid:taxable-first:20000')
  })
})
