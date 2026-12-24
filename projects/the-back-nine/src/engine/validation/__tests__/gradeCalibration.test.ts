/**
 * U14 S4 — grade calibration: "just do it" really is robust (real engine, 16k × 5-member
 * B-family), "coin-flip" really is a coin-flip, the conversion-near-tie DEMOTION fires on
 * the measured class (the council's Q3 amendment — the S4.3 proving case runs the REAL
 * engine), the min-B floor refuses, the display-tenth clause collapses sub-tenth wins, and
 * the named-driver probe finds a real ACA-regime driver and honestly says
 * `sampling-noise-near-tie` when no probe can flip the crown.
 */
import { describe, it, expect } from 'vitest'
import { NEVER_DEPLETED, type PersonInputs, type SimulationParams } from '@shared/model'
import { solverConversionNearTieDemotionSeMultiple } from '@engine/constants'
import type { CandidateStrategy } from '../../solver/candidates'
import type { CandidateOutcome } from '../evaluate'
import { caseAcaCliff, caseBracketFill, CASE_III_HEIR_BRACKET } from '../../reference/solver-cases'
import {
  assertNoConversionComparator,
  composeShapeDisclosure,
  displayTenth,
  gradeOnFamily,
  gradeRecommendation,
  namedDriverProbe,
  noConversionComparatorApplies,
  pairedDecisionDiffs,
  type NamedDriverProbe,
} from '../gradeCalibration'
// The measured near-tie class — ONE fixture home (nearTieInversion.ts; a re-typed twin is the
// 048 drift class): the Q4d world + its conversion pair, shared with the §S0.2 stress probe.
import { nearTieRunnerUp as conv0, nearTieWinner as conv30, q4dNearTieWorld as q4dWorld } from '../nearTieInversion'

// ---- The pure-seam batteries (insight 048) --------------------------------------------------

describe('displayTenth — the confidence pipeline mirror (quantize → 9-cap)', () => {
  it('pins the contract fixtures: the 9-cap covers everything from 0.85 up; tenths round on the quantized fraction', () => {
    expect(displayTenth(1)).toBe(9)
    expect(displayTenth(0.99)).toBe(9)
    expect(displayTenth(0.85)).toBe(9)
    expect(displayTenth(0.849)).toBe(9) // quantizes to 0.85 first — the confidence.test idiom
    expect(displayTenth(0.844)).toBe(8)
    expect(displayTenth(0.72)).toBe(7)
    expect(displayTenth(0)).toBe(0)
  })
})

// ---- pairedDecisionDiffs — the ONE winner-positive sign-convention home (§S5 fold) ----------
describe('pairedDecisionDiffs — the winner-positive orientation, numerically pinned (all three axes)', () => {
  const dummy: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'grid' }
  /** A synthetic scored outcome carrying only the fields the three decision axes read. */
  const scored = (over: {
    depletionYears?: readonly number[]
    tax?: readonly number[]
    premium?: readonly number[]
    medicare?: readonly number[]
    taxable?: readonly number[]
  }): CandidateOutcome => {
    const n = (over.tax ?? over.taxable ?? over.depletionYears ?? [0, 0]).length
    const zeros: readonly number[] = new Array(n).fill(0)
    return {
      kind: 'scored',
      candidate: dummy,
      score: { survival: 1, lifetimeTaxMeanReal: undefined, lifetimeAllInCostMeanReal: undefined, terminalGrossMeanReal: 0, afterTaxBequestMeanReal: undefined },
      distribution: {
        terminalValuesReal: zeros,
        depletionYears: over.depletionYears ?? new Array(n).fill(NEVER_DEPLETED),
        survivalFraction: 1,
        taxAware: {
          lifetimeTaxPaidReal: over.tax ?? zeros,
          terminalTaxableReal: over.taxable ?? zeros,
          terminalPretaxReal: zeros,
          terminalRothReal: zeros,
          terminalHsaReal: zeros,
          terminalTaxableBasisReal: zeros,
          lifetimeNetPremiumReal: over.premium ?? zeros,
          lifetimeMedicareCostReal: over.medicare ?? zeros,
        },
      },
    }
  }

  it('survival: winner survives every path, runner none ⇒ diffs all +1', () => {
    expect(pairedDecisionDiffs(scored({ depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED, NEVER_DEPLETED] }), scored({ depletionYears: [3, 5, 7] }), 'survival')).toEqual([1, 1, 1])
  })

  it('pay-less-tax: winner pays 100 LESS every path ⇒ diffs all +100 (winner-positive = runner − winner)', () => {
    // The killer for a sign flip in the pay-less-tax arm: reverse the subtraction and this reads −100.
    expect(pairedDecisionDiffs(scored({ tax: [200, 200, 200] }), scored({ tax: [300, 300, 300] }), 'pay-less-tax')).toEqual([100, 100, 100])
  })

  it('pay-less-tax ranks ALL-IN: winner 200 tax / 50 premium / 10 Medicare vs runner 300 / 0 / 0 ⇒ +40 per path, NOT the income-tax +100', () => {
    // All-in: runner 300 − winner 260 = +40 (build spec §5.2). A diff over lifetimeTaxPaidReal alone reads +100.
    const winner = scored({ tax: [200, 200, 200], premium: [50, 50, 50], medicare: [10, 10, 10] })
    const runner = scored({ tax: [300, 300, 300] })
    expect(pairedDecisionDiffs(winner, runner, 'pay-less-tax')).toEqual([40, 40, 40])
  })

  it('pay-less-tax ALL-IN, a MEDICARE-only variant: winner 200 tax + 120 Medicare vs runner 300 ⇒ −20 per path (the Medicare addend alone flips the sign)', () => {
    const winner = scored({ tax: [200, 200], medicare: [120, 120] })
    const runner = scored({ tax: [300, 300] })
    expect(pairedDecisionDiffs(winner, runner, 'pay-less-tax')).toEqual([-20, -20])
  })

  it('leave-more: winner leaves 200 MORE to heirs every path ⇒ diffs all +200 (winner-positive = winner − runner)', () => {
    // Taxable steps up (§1014 — no IRD discount), so a +200 taxable gap flows straight to the bequest.
    expect(pairedDecisionDiffs(scored({ taxable: [500, 500] }), scored({ taxable: [300, 300] }), 'leave-more', 0.25)).toEqual([200, 200])
  })

  it('leave-more with NO heir bracket REFUSES (burned/062 — no silent default)', () => {
    expect(() => pairedDecisionDiffs(scored({ taxable: [500] }), scored({ taxable: [300] }), 'leave-more')).toThrow(/heir bracket/)
  })

  it('an infeasible outcome never grades (the scored guard)', () => {
    const infeasible: CandidateOutcome = { kind: 'infeasible', candidate: dummy, reason: 'x', pathIndex: 0 }
    expect(() => pairedDecisionDiffs(infeasible, scored({ tax: [1] }), 'pay-less-tax')).toThrow(/SCORED/)
  })
})

/** A synthetic member: `ones` winner-only paths among `n`, CRN-paired diffs. */
const member = (ones: number, n: number): readonly number[] => [
  ...Array.from({ length: ones }, () => 1),
  ...Array.from({ length: n - ones }, () => 0),
]

describe('gradeOnFamily — the all-members rule, the demotion, the floor, the collapse', () => {
  const strong = Array.from({ length: 5 }, () => member(20, 200)) // margin 0.10 ≫ band

  it('a dominant advantage on EVERY member grades just-do-it', () => {
    const out = gradeOnFamily({ family: strong, statistic: 'survival', winnerHasConversion: false, runnerUpHasConversion: false, minPathsOverride: 100 })
    expect(out.grade).toBe('just-do-it')
    expect(out.memberMargins.every((m) => m.beyondBand)).toBe(true)
    expect(out.demotionFired).toBe(false)
  })

  it('ONE luck-flippable member forces the conservative coin-flip (grade stability is built in)', () => {
    const family = [...strong.slice(0, 4), member(0, 200)] // the fifth member: margin 0
    const out = gradeOnFamily({ family, statistic: 'survival', winnerHasConversion: false, runnerUpHasConversion: false, minPathsOverride: 100 })
    expect(out.grade).toBe('coin-flip')
    // Presence (insight 029): the members genuinely disagree — four beyond, one not.
    expect(out.memberMargins.filter((m) => m.beyondBand)).toHaveLength(4)
  })

  it('THE DEMOTION (Q3, the Q4d SE-multiple): a conversion winner beyond every band but inside the multiple grades coin-flip', () => {
    // The synthetic arithmetic: member(x, n) has margin x/n and SE ≈ √(p(1−p))/√n, so the
    // margin/SE ratio ≈ √x for small p. 30 winner-only paths of 2,000: margin 0.015, ratio
    // ≈ √30 ≈ 5.5 — beyond its ~1.96·SE band, INSIDE the calibrated 10·SE demotion width:
    // exactly the flattered near-tie regime.
    const nearTie = Array.from({ length: 5 }, () => member(30, 2_000))
    const demoted = gradeOnFamily({ family: nearTie, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: false, minPathsOverride: 100 })
    expect(demoted.memberMargins.every((m) => m.beyondBand), 'the bands are cleared — demotion is the ONLY reason').toBe(true)
    expect(demoted.demotionFired).toBe(true)
    expect(demoted.grade).toBe('coin-flip')
    // CONTROL 1: the SAME margins without a conversion winner grade just-do-it (the demotion
    // is conversion-specific — the flattered lever, never a blanket caution).
    const noConv = gradeOnFamily({ family: nearTie, statistic: 'survival', winnerHasConversion: false, runnerUpHasConversion: false, minPathsOverride: 100 })
    expect(noConv.grade).toBe('just-do-it')
    // CONTROL 2: a conversion winner CLEAR of the width still earns just-do-it (an upper edge
    // exists — a near-tie rule, not a conversion ban). 120 winner-paths: ratio ≈ √120 ≈ 11 > 10.
    const clear = Array.from({ length: 5 }, () => member(120, 2_000))
    const cleared = gradeOnFamily({ family: clear, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: false, minPathsOverride: 100 })
    expect(cleared.demotionFired).toBe(false)
    expect(cleared.grade).toBe('just-do-it')
    // The calibrated value itself is the measured-class derivation, not a sentinel (the Q4d
    // Medicare-bearing measurement: class max margin/SE ≈ 8.1 → 10 with headroom):
    expect(solverConversionNearTieDemotionSeMultiple.value).toBe(10)
  })

  it('the display-tenth clause: a cleared advantage whose tenths AGREE carries subTenthCollapse', () => {
    const out = gradeOnFamily({
      family: strong,
      statistic: 'survival',
      winnerHasConversion: false,
      runnerUpHasConversion: false,
      minPathsOverride: 100,
      displayReads: [
        { winnerSurvival: 0.83, runnerUpSurvival: 0.82 }, // both display 8 — the unchanged-looking win
        { winnerSurvival: 0.88, runnerUpSurvival: 0.84 },
        { winnerSurvival: 0.88, runnerUpSurvival: 0.84 },
        { winnerSurvival: 0.88, runnerUpSurvival: 0.84 },
        { winnerSurvival: 0.88, runnerUpSurvival: 0.84 },
      ],
    })
    expect(out.grade).toBe('just-do-it')
    expect(out.subTenthCollapse).toBe(true)
  })

  it('THE DEMOTION AXIS GUARD (U14 fold): a pay-less-tax conversion-winner near-tie REFUSES — the SE-multiple is calibrated on the survival axis only', () => {
    const dollarFamily = Array.from({ length: 5 }, () => Array.from({ length: 200 }, () => 1_200)) // tax-DOLLAR diffs
    expect(() =>
      gradeOnFamily({ family: dollarFamily, statistic: 'pay-less-tax', winnerHasConversion: true, runnerUpHasConversion: false, minPathsOverride: 100 }),
    ).toThrow(/SURVIVAL axis only/)
    // CONTROL: the same dollar family with a NON-conversion winner grades fine — the demotion
    // is not applicable, so no uncalibrated caution is being skipped.
    const out = gradeOnFamily({ family: dollarFamily, statistic: 'pay-less-tax', winnerHasConversion: false, runnerUpHasConversion: false, minPathsOverride: 100 })
    expect(out.grade).toBe('just-do-it')
    expect(out.demotionFired).toBe(false)
  })

  it('guards: family size, the min-B floor (the LIVE 16,000 floor with no override), NaN diffs', () => {
    expect(() =>
      gradeOnFamily({ family: strong.slice(0, 4), statistic: 'survival', winnerHasConversion: false, runnerUpHasConversion: false, minPathsOverride: 100 }),
    ).toThrow(/B-family/)
    expect(() =>
      gradeOnFamily({ family: Array.from({ length: 5 }, () => member(10, 250)), statistic: 'survival', winnerHasConversion: false, runnerUpHasConversion: false }),
    ).toThrow(/floor/)
    expect(() =>
      gradeOnFamily({
        family: [...strong.slice(0, 4), [Number.NaN, ...member(10, 199)]],
        statistic: 'survival',
        winnerHasConversion: false,
        runnerUpHasConversion: false,
        minPathsOverride: 100,
      }),
    ).toThrow(/non-finite/)
  })
})

// ---- Solver 18: the demotion also reads the best-ranked plan that converts nothing ----------
// Council wf_61a00a4d-cc4: `health`'s converting runner-up tied EXACTLY with a plan that converts nothing,
// so the runner-up-only demotion never looked at the plan the conversion question is about. The synthetic
// arithmetic is the closed form, independent of `memberMargin`'s loop: member(x, n) carries margin p = x/n
// and SE √(p(1−p)/(n−1)), so 30 of 2,000 reads p/SE ≈ 5.52 (beyond the 1.96 band, inside the 10× width)
// and 120 of 2,000 reads ≈ 11.30 (beyond both).
describe('gradeOnFamily — the no-conversion comparator (solver 18)', () => {
  const closedFormSe = (x: number, n: number): number => {
    const p = x / n
    return Math.sqrt((p * (1 - p)) / (n - 1))
  }
  const near = Array.from({ length: 5 }, () => member(30, 2_000)) // 5.52 SE: inside the 10× width
  const far = Array.from({ length: 5 }, () => member(120, 2_000)) // 11.30 SE: beyond it
  const k = solverConversionNearTieDemotionSeMultiple.value

  it('the fixture arithmetic: near sits inside the width and beyond its band, far beyond both (closed form)', () => {
    expect(0.015 / closedFormSe(30, 2_000)).toBeCloseTo(5.52, 2)
    expect(0.06 / closedFormSe(120, 2_000)).toBeCloseTo(11.3, 2)
    expect(k).toBe(10)
  })

  it('FIRES: winner and runner-up both convert, the pair far apart, a plan that converts nothing inside the width ⇒ coin-flip, demotionFired', () => {
    const out = gradeOnFamily({
      family: far,
      statistic: 'survival',
      winnerHasConversion: true,
      runnerUpHasConversion: true,
      noConversionFamily: near,
      minPathsOverride: 100,
    })
    expect(out.memberMargins.every((m) => m.beyondBand), 'the shown pair clears every band — the comparator is the ONLY reason').toBe(true)
    expect(out.demotionFired).toBe(true)
    expect(out.grade).toBe('coin-flip')
    // memberMargins stay the PAIR's (winner over runner-up), never the comparator's: the closed-form figures of `far`.
    for (const m of out.memberMargins) {
      expect(m.margin).toBeCloseTo(0.06, 12)
      expect(m.se).toBeCloseTo(closedFormSe(120, 2_000), 12)
    }
  })

  it('an EXACT tie with the plan that converts nothing (margin 0, SE 0 on every member) DEMOTES — `0 < 10 · 0` alone would not', () => {
    const zeros = Array.from({ length: 5 }, () => member(0, 2_000)) // every per-path difference 0
    const out = gradeOnFamily({
      family: far,
      statistic: 'survival',
      winnerHasConversion: true,
      runnerUpHasConversion: true,
      noConversionFamily: zeros,
      minPathsOverride: 100,
    })
    expect(out.demotionFired).toBe(true)
    expect(out.grade).toBe('coin-flip')
    // One exactly-tied member among far ones is enough too.
    const one = gradeOnFamily({ family: far, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: true, noConversionFamily: [...far.slice(0, 4), member(0, 2_000)], minPathsOverride: 100 })
    expect(one.grade).toBe('coin-flip')
  })

  it('ONE comparator member inside the width is enough (the per-member conservative form, like the runner-up rule)', () => {
    const out = gradeOnFamily({
      family: far,
      statistic: 'survival',
      winnerHasConversion: true,
      runnerUpHasConversion: true,
      noConversionFamily: [...far.slice(0, 4), member(30, 2_000)],
      minPathsOverride: 100,
    })
    expect(out.demotionFired).toBe(true)
    expect(out.grade).toBe('coin-flip')
  })

  it('HOLDS: the same with the plan that converts nothing far (beyond the width) ⇒ just-do-it', () => {
    const out = gradeOnFamily({
      family: far,
      statistic: 'survival',
      winnerHasConversion: true,
      runnerUpHasConversion: true,
      noConversionFamily: far,
      minPathsOverride: 100,
    })
    expect(out.demotionFired).toBe(false)
    expect(out.grade).toBe('just-do-it')
  })

  it('a comparator AHEAD of the winner on a member (a negative margin) fires — the demotion never needs the winner ahead of it', () => {
    const behind = Array.from({ length: 5 }, () => member(120, 2_000).map((d) => -d))
    const out = gradeOnFamily({
      family: far,
      statistic: 'survival',
      winnerHasConversion: true,
      runnerUpHasConversion: true,
      noConversionFamily: behind,
      minPathsOverride: 100,
    })
    expect(out.demotionFired).toBe(true)
    expect(out.grade).toBe('coin-flip')
  })

  it('NONE: no scored plan that converts nothing (no comparator family) ⇒ the runner-up-only rule: a converting pair inside the width is NOT demoted', () => {
    // Today's rule, pinned: the runner-up converts, so nothing demotes; the pair clears its bands ⇒ just-do-it.
    const out = gradeOnFamily({ family: near, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: true, minPathsOverride: 100 })
    expect(out).toEqual({
      grade: 'just-do-it',
      memberMargins: out.memberMargins,
      demotionFired: false,
      subTenthCollapse: false,
    })
    expect(out.memberMargins.every((m) => m.beyondBand)).toBe(true)
  })

  it('IDENTICAL: a runner-up that already converts nothing is the comparator — the pinned runner-up-only result, and a second family is refused', () => {
    const out = gradeOnFamily({ family: near, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: false, minPathsOverride: 100 })
    // The pre-change rule's result, pinned field by field from the closed form (not from a second call).
    expect(out.grade).toBe('coin-flip')
    expect(out.demotionFired).toBe(true)
    expect(out.subTenthCollapse).toBe(false)
    expect(out.memberMargins).toHaveLength(5)
    for (const m of out.memberMargins) {
      expect(m.margin).toBeCloseTo(0.015, 12)
      expect(m.se).toBeCloseTo(closedFormSe(30, 2_000), 12)
      expect(m.beyondBand).toBe(true)
      expect(m.paths).toBe(2_000)
    }
    // A comparator family where the runner-up converts nothing is a caller bug (both callers gate on the predicate).
    expect(() =>
      gradeOnFamily({ family: near, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: false, noConversionFamily: far, minPathsOverride: 100 }),
    ).toThrow(/cannot apply/)
  })

  it('DEMOTE-ONLY: a pair inside the noise stays coin-flip even when the plan that converts nothing reads far', () => {
    const family = [...far.slice(0, 4), member(0, 2_000)] // the fifth pair member: margin 0, inside its band
    const out = gradeOnFamily({
      family,
      statistic: 'survival',
      winnerHasConversion: true,
      runnerUpHasConversion: true,
      noConversionFamily: far,
      minPathsOverride: 100,
    })
    expect(out.grade).toBe('coin-flip')
    expect(out.demotionFired).toBe(false)
    expect(out.memberMargins.some((m) => !m.beyondBand)).toBe(true)
  })

  it('DOLLAR AXIS: the predicate is false on pay-less-tax and leave-more, a family handed there is refused, and the grade without one never throws', () => {
    expect(noConversionComparatorApplies('survival', true, true)).toBe(true)
    expect(noConversionComparatorApplies('pay-less-tax', true, true)).toBe(false)
    expect(noConversionComparatorApplies('leave-more', true, true)).toBe(false)
    expect(noConversionComparatorApplies('survival', true, false)).toBe(false) // the runner-up rule's case
    expect(noConversionComparatorApplies('survival', false, true)).toBe(false) // a winner that converts nothing
    const dollarFamily = Array.from({ length: 5 }, () => Array.from({ length: 200 }, () => 1_200))
    for (const statistic of ['pay-less-tax', 'leave-more'] as const) {
      const out = gradeOnFamily({ family: dollarFamily, statistic, winnerHasConversion: true, runnerUpHasConversion: true, minPathsOverride: 100 })
      expect(out.grade, statistic).toBe('just-do-it')
      expect(out.demotionFired, statistic).toBe(false)
      expect(() =>
        gradeOnFamily({ family: dollarFamily, statistic, winnerHasConversion: true, runnerUpHasConversion: true, noConversionFamily: dollarFamily, minPathsOverride: 100 }),
      ).toThrow(/cannot apply/)
    }
  })

  it('guards: a comparator family of another size is refused; a comparator that converts is refused', () => {
    expect(() =>
      gradeOnFamily({ family: far, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: true, noConversionFamily: near.slice(0, 4), minPathsOverride: 100 }),
    ).toThrow(/SAME member seeds/)
    expect(() => assertNoConversionComparator({ policy: 'proportional', conversion: { annualAmountReal: 1, startYearOffset: 0, years: 1 }, provenance: 'grid' })).toThrow(
      /converts nothing/,
    )
    expect(() => assertNoConversionComparator({ policy: 'proportional', conversion: null, provenance: 'grid' })).not.toThrow()
    expect(() => assertNoConversionComparator(undefined)).not.toThrow()
  })
})

// ---- The REAL-engine calibration arms (the probe world, 2026-07-18) -------------------------

const probePeople: readonly PersonInputs[] = [
  { sex: 'female', currentAge: 62, birthYear: 1964, retirementAge: 62, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 },
  { sex: 'male', currentAge: 62, birthYear: 1964, retirementAge: 62, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70 },
]

const probeWorld = (paths: number): SimulationParams => ({
  initialPortfolio: 700_000,
  annualSpendingReal: 52_000,
  stockWeight: 0.5,
  people: probePeople,
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'taxable-first',
  market: {
    stock: { mean: 0.04, stdDev: 0.12 },
    bond: { mean: 0.015, stdDev: 0.05 },
    inflation: { mean: 0.03, stdDev: 0.041 },
    stockBondCorrelation: 0,
    space: 'simple',
    returnsAreReal: true,
  },
  paths,
  maxHorizonYears: 14,
  longevityMode: 'fixed-horizon',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 250_000, pretax: 400_000, roth: 50_000 },
    initialTaxableBasis: 200_000,
    filing: 'mfj',
  },
})

// The Q4d calibration world + its conversion pair now import from nearTieInversion.ts (the one
// fixture home, above) — the near-tie proving case runs there; the pre-65 `probeWorld` stays for
// the known-robust + floor arms (no demotion involved there — the winner carries no conversion).

const conv250: CandidateStrategy = {
  policy: 'taxable-first',
  conversion: { annualAmountReal: 250_000, startYearOffset: 0, years: 1 },
  provenance: 'grid',
}

describe('gradeRecommendation — the real engine at the calibrated floor (16k × 5 members)', () => {
  it('KNOWN-ROBUST: a dominant no-conversion winner grades just-do-it (margins ~0.125 ≫ bands ~0.005, tenths differ)', () => {
    const out = gradeRecommendation({ base: probeWorld(16_000), winner: conv0, runnerUp: conv250, seedA: 0xca11b, statistic: 'survival' })
    expect(out.grade).toBe('just-do-it')
    expect(out.demotionFired).toBe(false)
    expect(out.subTenthCollapse).toBe(false)
    expect(out.memberMargins.every((m) => m.beyondBand && m.paths === 16_000)).toBe(true)
  }, 900_000)

  it('THE MEASURED NEAR-TIE (the Q4d proving case, real engine, MEDICARE-BEARING per the calibration ruling): the conversion winner clears every band yet sits inside the SE-multiple — DEMOTED to coin-flip', () => {
    // The Q4d calibration world (wf_c673339e-257, measured 2026-07-19 at 16k × 5): all-65+
    // MFJ, trended Part B + scaled IRMAA surcharges live, a 30k×3yr conversion winner over
    // conversion-0 — measured member margins 0.0021–0.0028 at margin/BAND ratios ≤ 3.2,
    // every member beyondBand (CRN resolves the margin; the demotion is the shape-residual
    // caution, never sampling noise).
    //
    // ⚠️ THE UNIT IS THE WHOLE CLAIM — this line said "margin/SE ratios ≤ 3.2" from its
    // authoring (ca41256f, 2026-07-19) until 2026-08-01, which contradicted solver.ts:103's
    // class-wide "max margin/SE ratio ≈ 8.1" written the SAME DAY. Both numbers were right;
    // one named the wrong denominator. `band = solverSelectionTieZ · se` (gradeCalibration.ts:142),
    // so the two ratios differ by exactly z = 1.96 and either reads as plausible in
    // prose. RE-MEASURED by running this very arm (2026-08-01, deterministic — seedA 0xca11b,
    // pure engine, ~15s; the 900_000 below is a hang guard, not a runtime):
    //   margin / se / band ⇒ margin/SE, margin/band
    //   0.0025625 / 0.00042801 / 0.00083890 ⇒ 5.99, 3.05
    //   0.0021250 / 0.00040471 / 0.00079323 ⇒ 5.25, 2.68
    //   0.0022500 / 0.00037459 / 0.00073420 ⇒ 6.01, 3.06   ← the class max on BOTH ratios
    //   0.0026875 / 0.00046304 / 0.00090756 ⇒ 5.80, 2.96
    //   0.0023750 / 0.00043262 / 0.00084793 ⇒ 5.49, 2.80
    // Max margin/band 3.05 ≤ 3.2 ✓; max margin/SE 6.01, nowhere near 3.2. The ratio pins
    // below make the mislabel unrepresentable — a prose-only number is what rotted here.
    // RE-MEASURED 2026-12-19 with the bracket tops' slower rise (ledger v27): margin/SE 7.56, 6.89, 6.18, 7.15, 5.95 and
    // margin/band 3.86, 3.51, 3.15, 3.65, 3.04 (5.93 to 4.65 and at most 3.16 just before it). The same world spending
    // $112,000, run once the same day, reads at most 8.20 SE: both sit under the multiple of 10.
    // RE-MEASURED 2026-12-23 with 2027's printed figures (ledger v30): margin/SE 7.70, 6.64, 6.94, 6.80, 5.40 and
    // margin/band 3.93, 3.39, 3.54, 3.47, 2.76. The $112,000 world, run the same day, reads at most 8.44 SE (margin/band
    // 4.31): both still sit under the multiple of 10. The two pins below moved from 3.9 to 3.95 with it.
    //
    // ⚑ SOLVER.TS IS VINDICATED, NOT IMPLICATED — do not "fix" it to these numbers. Its
    // range is CLASS-WIDE over two variants (spend 124k AND 112k); this arm drives the 124k
    // world only (nearTieInversion.ts:61) and 112k HAS NO FIXTURE anywhere in the repo, so
    // it can never be re-measured here. Its low SE 0.00037 is this world's measured minimum
    // (0.00037459), and its 8.1 closes on the 112k end (0.0041 / 0.00051 = 8.04; 4.15 × 1.96
    // = 8.13) — so "the multiple = 10 = the measured class + ~23% headroom" (solver.ts:104)
    // holds. Rewriting solver.ts to the five rows above would DELETE the class-wide record.
    //
    // The pre-flip Medicare-BLIND proving world (62yo, no healthcare, margins ~0.011 at
    // ratios ~12–14) now sits OUTSIDE the width — the re-calibration's point: the
    // Medicare-bearing class defines the demotion regime, per the U15 Q4d ruling.
    // ⚠️ That last ratio pair was NOT re-measured on 2026-08-01 (its world is pre-flip and
    // has no fixture reachable from here) and it was written in the same sentence as the
    // mislabel above — treat its denominator as UNVERIFIED, not as attested.
    const out = gradeRecommendation({ base: q4dWorld(16_000), winner: conv30, runnerUp: conv0, seedA: 0xca11b, statistic: 'survival' })
    expect(out.memberMargins.every((m) => m.beyondBand), 'CRN resolves the margin — demotion is the ONLY conservative force').toBe(true)
    // THE UNIT PINS — the comment's "≤ 3.2" is now load-bearing instead of decorative. The
    // defect these make unrepresentable is naming 3.2 as an SE ratio: the third assertion
    // fails the moment anyone does, because margin/SE cannot be ≤ 3.2 on this world.
    const maxOverBand = Math.max(...out.memberMargins.map((m) => m.margin / m.band))
    const maxOverSe = Math.max(...out.memberMargins.map((m) => m.margin / m.se))
    expect(maxOverBand, 'margin/BAND — the comment above names it (measured 3.93)').toBeLessThanOrEqual(3.95)
    expect(maxOverSe, 'margin/SE is z=1.96× larger — the band figure is NEVER an SE ratio (measured 7.70)').toBeGreaterThan(3.95)
    expect(maxOverSe, "and it stays under solver.ts:103's class-wide max margin/SE ≈ 8.1").toBeLessThanOrEqual(8.1)
    const k = solverConversionNearTieDemotionSeMultiple.value
    expect(
      out.memberMargins.some((m) => m.margin < k * m.se),
      'the measured class sits inside the calibrated width',
    ).toBe(true)
    expect(out.demotionFired).toBe(true)
    expect(out.grade).toBe('coin-flip')
  }, 900_000)

  it('SOLVER 18, the live binding: a converting runner-up far behind, the measured near-tie plan that converts nothing as the comparator — DEMOTED by the comparator alone', () => {
    // The `health` shape on the Q4d world: the shown pair is far apart (a one-year $250,000 conversion runs well
    // behind), so neither the bands nor the runner-up rule (it converts) can demote; conv0 is the measured near-tie
    // above (5.40–7.70 SE), so the comparator test is the ONLY reason the grade reads a close call.
    const runnerUp: CandidateStrategy = { ...conv250 }
    const out = gradeRecommendation({ base: q4dWorld(16_000), winner: conv30, runnerUp, seedA: 0xca11b, statistic: 'survival', noConversionComparator: conv0 })
    const k = solverConversionNearTieDemotionSeMultiple.value
    expect(out.memberMargins.every((m) => m.beyondBand && m.margin >= k * m.se), 'the pair clears its bands AND the width').toBe(true)
    expect(out.demotionFired).toBe(true)
    expect(out.grade).toBe('coin-flip')
  }, 900_000)

  it('the min-B floor REFUSES a thin family read (the grade must not itself be noise)', () => {
    expect(() =>
      gradeRecommendation({ base: probeWorld(500), winner: conv0, runnerUp: conv250, seedA: 0xca11b, statistic: 'survival' }),
    ).toThrow(/floor/)
  }, 240_000)

  it('the demotion-axis guard fires BEFORE the expensive family evaluation (a pay-less-tax conversion winner refuses instantly)', () => {
    expect(() =>
      gradeRecommendation({ base: probeWorld(16_000), winner: conv30, runnerUp: conv0, seedA: 0xca11b, statistic: 'pay-less-tax' }),
    ).toThrow(/SURVIVAL axis only/)
  })

  it('the leave-more statistic is honestly deferred to U15’s objective wiring (named throw, never a silent wrong grade)', () => {
    expect(() =>
      gradeRecommendation({
        base: probeWorld(16_000),
        winner: conv0,
        runnerUp: conv250,
        seedA: 1,
        statistic: 'leave-more' as never,
      }),
    ).toThrow(/U15|leave-more/)
  })
})

describe('the named-driver sensitivity probe (S4.2)', () => {
  it('a REAL ACA-regime driver: the cliff fixture’s crown flips under the enhanced-subsidies probe', () => {
    const out = namedDriverProbe({
      base: caseAcaCliff.buildBase(),
      candidates: caseAcaCliff.buildCandidates(),
      goal: 'leave-more',
      tieTolerance: 0,
      seed: caseAcaCliff.seed,
      heirBracket: CASE_III_HEIR_BRACKET,
    })
    expect(out.driver).toBe('aca-enhanced-subsidies')
  }, 120_000)

  it('a world no probe can flip carries the sampling-noise-near-tie SENTINEL — never a fabricated cause', () => {
    const out = namedDriverProbe({
      base: caseBracketFill.buildBase(), // healthcare OFF — the ACA probe declares itself inapplicable
      candidates: caseBracketFill.buildCandidates(),
      goal: 'leave-more',
      tieTolerance: 0,
      seed: caseBracketFill.seed,
      heirBracket: caseBracketFill.preconditions.heirBracket,
    })
    expect(out.driver).toBe('sampling-noise-near-tie')
  }, 120_000)

  // §S4.2 FOLD — the crown authority the probe measures against is the INJECTED (SHIPPED) selection,
  // never the raw rankCandidates argmax. solve.ts wires `crownFor` = runSearch→selectRecommendation
  // (shrinkage + the withhold arm) and `baselineCrown` = the shrunk winner's id. These two arms prove
  // the SAME probe world reads as a FLIP under the shipped authority yet as NO flip under the argmax
  // authority the fix removes — the discrimination is the whole point (a driver the user never sees).
  describe('the crown authority is the injected shipped selection, not the raw argmax', () => {
    const base = { id: 'base' } as unknown as SimulationParams
    const probedWorld = { id: 'probed' } as unknown as SimulationParams
    const probe: NamedDriverProbe = { name: 'regime-x', transform: () => probedWorld }

    it('names the driver when the SHIPPED (shrunk) crown flips — base crowns the prior, the probe world crowns a grid arm', () => {
      // crownFor is fully injected ⇒ `candidates` is never evaluated (no engine run needed).
      const shippedCrown = (p: SimulationParams): string =>
        p === probedWorld ? 'grid:proportional:0' : 'conventional:taxable-first:0'
      const out = namedDriverProbe({
        base,
        candidates: [],
        goal: 'pay-less-tax',
        tieTolerance: 0,
        seed: 1,
        probes: [probe],
        baselineCrown: 'conventional:taxable-first:0', // the SHIPPED (shrunk) winner id
        crownFor: shippedCrown,
      })
      expect(out.driver).toBe('regime-x')
    })

    it('the SAME probe world reads as NO flip under the raw-argmax authority (already crowns the grid arm on the base) — the sentinel the un-injected probe would report', () => {
      const argmaxCrown = (_p: SimulationParams): string => 'grid:proportional:0'
      const out = namedDriverProbe({
        base,
        candidates: [],
        goal: 'pay-less-tax',
        tieTolerance: 0,
        seed: 1,
        probes: [probe],
        baselineCrown: 'grid:proportional:0', // the raw-argmax baseline (the fix removes this authority)
        crownFor: argmaxCrown,
      })
      expect(out.driver).toBe('sampling-noise-near-tie')
    })
  })
})

describe('the substrate disclosure seam (S4.5, insight 048)', () => {
  it('composes the machine-readable directional-level flag from the pinning walk’s disclosed keys', () => {
    expect(composeShapeDisclosure(['methodology.survivorSpendingRatio', 'methodology.productionMarket'])).toEqual({
      directionalLevel: true,
      substrateKeys: ['methodology.productionMarket', 'methodology.survivorSpendingRatio'],
    })
    expect(composeShapeDisclosure([])).toEqual({ directionalLevel: false, substrateKeys: [] })
  })
})
