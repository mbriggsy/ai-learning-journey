/**
 * magiLandscape — structural properties (fast-check). The targeted DND-012 fixtures live in
 * magiLandscape.test.ts; these pin the invariants the headroom translation RESTS on: metric
 * monotonicity in the fill, and headroom soundness (the returned fill never crosses its rail,
 * and one more dollar always would — the ceiling is tight, not merely safe).
 */
import { describe, it } from 'vitest'
import fc from 'fast-check'
import {
  acaMagiAtFill,
  irmaaMagiAtFill,
  taxableIncomeAtFill,
  acaCliffFillHeadroom,
  irmaaStepFillHeadroom,
  bracketEdgeFillHeadroom,
  nextIrmaaStepLine,
  nextBracketEdgeAbove,
  medicareTierAim,
  type CommittedYearIncome,
} from '../magiLandscape'
import { irmaa } from '@engine/constants'
import { irmaaScheduleAsCompared, irmaaTierSurchargeMonthly, IRMAA_ANCHOR_SCALES } from '../healthOverlay'

const ctxArb: fc.Arbitrary<CommittedYearIncome> = fc.record({
  rmd: fc.integer({ min: 0, max: 300_000 }),
  conversion: fc.integer({ min: 0, max: 500_000 }),
  ongoingTaxable: fc.integer({ min: 0, max: 300_000 }),
  ssBenefit: fc.integer({ min: 0, max: 120_000 }),
  filing: fc.constantFrom<'mfj' | 'single'>('mfj', 'single'),
  count65: fc.integer({ min: 0, max: 2 }),
  // The sunset unit: sample calendar years SPANNING the senior bonus's 2025–2028 window
  // (both edges + outside on both sides), so every property below is pinned in bonus-priced
  // AND bonus-sunset years alike — the ratified "holds every year" arm.
  calendarYear: fc.integer({ min: 2023, max: 2036 }),
  priceShift: fc.constant(0),
})

const fillArb = fc.integer({ min: 0, max: 1_000_000 })

describe('magiLandscape — properties', () => {
  it('all three fill metrics are monotone non-decreasing in the fill', () => {
    fc.assert(
      fc.property(ctxArb, fillArb, fc.integer({ min: 0, max: 200_000 }), (c, f, bump) => {
        return (
          acaMagiAtFill(c, f + bump) >= acaMagiAtFill(c, f) &&
          irmaaMagiAtFill(c, f + bump) >= irmaaMagiAtFill(c, f) &&
          taxableIncomeAtFill(c, f + bump) >= taxableIncomeAtFill(c, f)
        )
      }),
    )
  })

  it('ACA headroom soundness: the returned fill sits at-or-under the cliff, and (when clamped by committed income) the baseline is genuinely over; a baseline already over gets only the free below-RMD fill (no added income, never $0: it is a draw ceiling)', () => {
    fc.assert(
      fc.property(ctxArb, fc.integer({ min: 10_000, max: 200_000 }), (c, cliff) => {
        const h = acaCliffFillHeadroom(c, cliff)
        // Committed income alone over the cliff: the RMD's own fill, which adds nothing (the register's Tier 1 *…gives a
        // $0 draw ceiling when the RMD alone is over the limit…*).
        if (acaMagiAtFill(c, 0) > cliff) return h === c.rmd && acaMagiAtFill(c, h) === acaMagiAtFill(c, 0)
        // Sound AND tight (the IRMAA/bracket siblings' clause): the fill holds the cliff and
        // one more dollar always crosses it — the ceiling is the LARGEST safe fill, not
        // merely a safe one (ultramode 2026-07-03 closed this asymmetry).
        if (h > 0) return acaMagiAtFill(c, h) <= cliff && acaMagiAtFill(c, h + 1) > cliff
        // h === 0: either the committed baseline is already over, or the room is exactly zero.
        return acaMagiAtFill(c, 0) >= cliff || acaMagiAtFill(c, 1) > cliff
      }),
    )
  })

  it('IRMAA headroom soundness: the landed MAGI BILLS the baseline’s tier (judged by the billing walk itself, never the rail helper), sits at or under the step’s AIM (gap 6’s U5: the line already printed), and one more dollar always passes the aim (tight, not merely safe); a baseline already past the aim gets only the free below-RMD zone (no added income, never $0: it is a draw ceiling)', () => {
    // Each draw's lines are the ones ITS MAGI year meets (ctxArb spans 2023–2036 — the identity frame
    // and a dozen price-moved ones).
    const cmp = (c: CommittedYearIncome) => irmaaScheduleAsCompared(irmaa.value, c.calendarYear, 0)
    const bill = (m: number, c: CommittedYearIncome) => irmaaTierSurchargeMonthly(m, c.filing, cmp(c), IRMAA_ANCHOR_SCALES)
    fc.assert(
      fc.property(ctxArb, (c) => {
        const baseline = irmaaMagiAtFill(c, 0)
        const step = nextIrmaaStepLine(baseline, c.filing, cmp(c))
        const h = irmaaStepFillHeadroom(c, cmp(c))
        if (step === null) return h === Number.POSITIVE_INFINITY
        const tier = cmp(c).tiers.findIndex((t) => (c.filing === 'mfj' ? t.mfjMagiThreshold : t.singleMagiThreshold) === step.threshold)
        const aim = medicareTierAim(cmp(c), tier, c.filing)
        if (!(aim <= step.lastSafeMagi)) return false // the aim never sits above the line
        // KTD7: between the aim and the line, the free below-RMD zone and no more (b9-15: never $0, which would refuse the
        // RMD's own cash as a draw and sell taxable gains over the line).
        if (baseline > aim) return h === c.rmd && irmaaMagiAtFill(c, h) === baseline
        // Sound: the fill holds the step — the BILL at the landed MAGI is the baseline's bill (an inclusive
        // line landed ON would bill the next tier: the 2026-09-26 top-tier defect)…
        if (bill(irmaaMagiAtFill(c, h), c) !== bill(baseline, c)) return false
        if (!(irmaaMagiAtFill(c, h) <= aim + 1e-3)) return false
        // …and tight: the metric's slope is ≥ 1 above the free below-RMD zone, so +$1 passes the aim.
        return irmaaMagiAtFill(c, h + 1) > aim - 1e-3
      }),
      { numRuns: 200 },
    )
  })

  it('bracket-edge headroom soundness: holds the edge, and one more dollar crosses it', () => {
    fc.assert(
      fc.property(ctxArb, (c) => {
        const baseline = taxableIncomeAtFill(c, 0)
        const edge = nextBracketEdgeAbove(baseline, c.filing, c.calendarYear, c.priceShift)
        const h = bracketEdgeFillHeadroom(c)
        if (edge === null) return h === Number.POSITIVE_INFINITY
        if (!(taxableIncomeAtFill(c, h) <= edge + 1e-3)) return false
        return taxableIncomeAtFill(c, h + 1) > edge - 1e-3
      }),
      { numRuns: 200 },
    )
  })
})
