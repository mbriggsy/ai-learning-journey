/**
 * healthSheetChrome (P3·U11) — the Healthcare sheet's PURE honesty seam (insight 048: every
 * decision the sheet renders is drivable here, planted-fail style).
 *
 * Hand-derived expectations (DND 012): household-of-2 FPL 21,150 ⇒ cliff 84,600; MFJ standard
 * deduction 32,200 (no 65+ member at the anchor) ⇒ taxable(60,000) = 27,800 ⇒ the 12% band;
 * the flat 9.96% top applicable band ⇒ drag 0.0996 on a $12,000 benchmark with PTC unexhausted
 * ⇒ shadow ≈ 22¢; headroom 84,600 − 66,600 = 18,000.
 */
import { describe, it, expect } from 'vitest'
import {
  acaAnchor,
  composeHealthSheet,
  composeMedicareExtrasTypicalNote,
  conversionCounterRequest,
  conversionCounterYears,
  withoutConversionYears,
  federalConversionMarginal,
  medicareAnchor,
  medicareEraYear,
  showMedicarePricedNote,
  quotableYears,
  stateConversionMarginal,
  withYieldEstimate,
  type ConversionCounter,
} from '../healthSheetChrome'
import { copy, slots } from '../copy'
import {
  epochDayFromIsoDate,
  evaluateAcaFreshnessClause,
  acaCheckOverdue,
} from '@engine/validation/oracleToken'
import { acaEnhancedSubsidyStatus } from '@engine/constants/health'
import { solverAcaFreshnessWindowDays } from '@engine/constants/solver'
import type { HealthReadout, HealthReadoutYear, MedicareExtrasEntryV3 } from '@shared/model'
import { DEV_SEEDS } from '../devSeeds'
import { buildSpineParams } from '@intake/intakeMap'
import { yieldEstimateFlags } from '../yieldEstimateFlag'

/** The injected clock, expressed RELATIVE to the live record rather than as a literal date —
 *  a re-verify moves `verifiedOn` roughly monthly and must never churn this file (nor tempt
 *  anyone into bumping a date they did not think about). These are test INPUTS, never the
 *  assertion, so deriving them from the producer is not the insight-081 tautology. */
const CHECKED_ON = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn)
const WINDOW = solverAcaFreshnessWindowDays.value
const FRESH = CHECKED_ON + 1
const AT_WINDOW = CHECKED_ON + WINDOW
const OVERDUE = CHECKED_ON + WINDOW + 1

/**
 * The formatted verified date the status slots interpolate.
 *
 * ⚠️ DELIBERATELY A SECOND IMPLEMENTATION — never an import of `healthSheetChrome`'s own
 * `verifiedOnFormatted`. The header above draws exactly this line: deriving an INPUT from the
 * producer is fine, deriving the EXPECTATION from it is the insight-081 tautology. Written
 * independently, this still reds if the sheet changes `dateStyle` or reads a different date,
 * while surviving a re-verify that only moves the day.
 *
 * ⏰ WHY IT EXISTS (2026-08-02): this was the literal `'July 26, 2026'`, typed SEVEN times here
 * and once in `src/intake/__tests__/healthcareSheet.test.tsx`. So a CORRECT ACA re-verify — which
 * `aca-last-verified.json`'s own `howToClear` requires roughly monthly, and which moves
 * `verifiedOn` by construction — turned six arms RED, and the cheapest way back to green was to
 * not move the date at all. That is the one thing `howToClear` explicitly forbids ("Do NOT just
 * bump the date"). A gate that punishes the honest action is worse than no gate: it does not fail
 * safe, it lobbies. Both files already stated this law in their own headers and broke it nine
 * lines later.
 */
const VERIFIED_ON_LONG = ((): string => {
  const [y, m, d] = acaEnhancedSubsidyStatus.value.verifiedOn.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date(y!, m! - 1, d!))
})()

const year = (over: Partial<HealthReadoutYear>): HealthReadoutYear => ({
  yearsFromNow: 1,
  acaNetPremiumP50: 0,
  medicareBaseP50: 0,
  irmaaSurchargeP50: 0,
  medicareExtrasP50: 0,
  // The wire's enrolled count (council 2026-09-13) — every Medicare arm sets it EXPLICITLY: the
  // sheet's enrollment frame reads this, never the draft's ages, so a fixture that forgets it
  // composes a nobody-enrolled year (a base bill with 0 enrolled is impossible on the real wire).
  medicareEnrolledP50: 0,
  acaMagiP50: 0,
  irmaaMagiP50: 0,
  // The anchor year's Social Security (0 — nobody has claimed): the conversion tile's federal
  // term reads the bare bracket until an arm sets it.
  ssBenefitP50: 0,
  taxPaidP50: 0,
  conversionP50: 0,
  overCliffFraction: 0,
  acaPricedFraction: 0,
  cohortFraction: 1,
  ...over,
})

const draft = (
  over: { enhanced?: true; ages?: readonly number[]; slcsp?: number; startYear?: number; extras?: readonly MedicareExtrasEntryV3[] } = {},
) => ({
  filing: 'mfj' as const,
  // The sunset unit (C4): the anchor's calendar year = startCalendarYear + yearsIn windows
  // the senior bonus out of the shadow-rate stack past 2028. 2026 = the in-window anchor
  // every pre-unit expectation was derived at; the readout crossing arm overrides it.
  startCalendarYear: over.startYear ?? 2026,
  ...(over.enhanced ? { enhancedSubsidies: true as const } : {}),
  people: (over.ages ?? [60, 60]).map((a) => ({ currentAge: a })),
  health: { slcspMonthlyToday: over.slcsp ?? 1_000 },
  ...(over.extras ? { medicareExtrasByPerson: over.extras } : {}),
})

/** Both answered "about nothing beyond Part B" — the one answer under which the ruled none form is TRUE
 *  (Briggsy 2026-10-16: "you answered about nothing for them, so the lines below add none"). A draft with
 *  no answers funds the TYPICAL for each person (`resolveMedicareExtrasMonthly`), so a $0 readout beside it
 *  is the pointer face, never the none face. */
const NONE_BOTH: readonly MedicareExtrasEntryV3[] = [{ kind: 'none' }, { kind: 'none' }]
/** A tiny entry beside an "about nothing": the median rounds to $0 at the $100 grain, yet a line below
 *  prints a dollar — "add none" would be false there. */
const TINY: readonly MedicareExtrasEntryV3[] = [{ kind: 'entered', monthly: 2 }, { kind: 'none' }]

describe('the anchors + the thin-cohort withdrawal', () => {
  it('quotableYears drops thin-cohort years (the band’s own COHORT_FADE.full discipline)', () => {
    const readout: HealthReadout = {
      byYear: [year({ yearsFromNow: 1 }), year({ yearsFromNow: 2, cohortFraction: 0.4 })],
    }
    expect(quotableYears(readout).map((y) => y.yearsFromNow)).toEqual([1])
  })

  it('acaAnchor = the first quotable MOSTLY-priced year; medicareAnchor = the first with a real base bill', () => {
    const readout: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, acaPricedFraction: 0.2 }), // a minority-priced year is no anchor
        year({ yearsFromNow: 2, acaPricedFraction: 0.9, acaNetPremiumP50: 9_950 }),
        year({ yearsFromNow: 3, medicareBaseP50: 4_870 }),
      ],
    }
    expect(acaAnchor(readout)?.yearsFromNow).toBe(2)
    expect(medicareAnchor(readout)?.yearsFromNow).toBe(3)
  })
})

/** The fact under test, by id — the stepped-readout shape (cold-read 2026-07-03). */
const factOf = (view: ReturnType<typeof composeHealthSheet>, id: string) =>
  view.facts.find((f) => f.id === id)

describe('composeHealthSheet', () => {
  it('with NO series (the date route / pre-resolve) it composes the dated status line alone', () => {
    const view = composeHealthSheet(undefined, draft(), FRESH, undefined)
    // NON-VACUITY RECEIPT for the derivation above, and the reason it is not a weaker predicate
    // than the literal it replaced: the expectation must still be a HUMANE LONG date. A `dateStyle`
    // slip renders "Aug 2, 2026" (`medium`) or "8/2/26" (`short`), and a lazy "fix" to this file
    // would interpolate the raw ISO "2026-08-02" — the full month name kills all three, so the
    // format stays pinned exactly as tightly as the hardcoded string pinned it.
    expect(
      VERIFIED_ON_LONG,
      'the dated status line speaks a full-month-name long date; medium/short/ISO must all fail here',
    ).toMatch(
      /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4}$/,
    )
    expect(view.statusLine).toBe(slots.acaCostStatus(VERIFIED_ON_LONG))
    expect(view.facts).toEqual([])
  })

  it('an APPLIED enhanced regime swaps the status note to the what-if variant and drops every cliff line (no cliff exists)', () => {
    const readout: HealthReadout = {
      byYear: [
        year({
          yearsFromNow: 1,
          acaPricedFraction: 1,
          acaNetPremiumP50: 8_000,
          acaMagiP50: 66_600,
          irmaaMagiP50: 60_000,
          overCliffFraction: 0.3,
        }),
      ],
    }
    const view = composeHealthSheet(readout, draft({ enhanced: true }), FRESH, undefined)
    expect(view.statusLine).toBe(slots.acaCostStatusEnhanced(VERIFIED_ON_LONG))
    expect(factOf(view, 'discount')).toBeUndefined() // no cliff exists → no discount fact at all
    expect(factOf(view, 'coverage')).toBeDefined() // the cost fact still quotes — only the cliff vanished
  })

  // ── the OVERDUE status line ────────────────────────────────────────────────────────────────
  // Past the re-verify window the recommendation beside this sheet already refuses to rank
  // ("past their re-check date"). This line used to go on speaking as though the check were
  // current — the sheet that EXPLAINS the model was the one surface not repeating the warning.
  it('PAST the re-verify window both status notes swap to their overdue variants (the sheet stops speaking as though the check were current)', () => {
    expect(composeHealthSheet(undefined, draft(), OVERDUE, undefined).statusLine).toBe(
      slots.acaCostStatusOverdue(VERIFIED_ON_LONG),
    )
    expect(composeHealthSheet(undefined, draft({ enhanced: true }), OVERDUE, undefined).statusLine).toBe(
      slots.acaCostStatusEnhancedOverdue(VERIFIED_ON_LONG),
    )
    // The figures are NOT disowned — the line still names the regime it priced under.
    expect(composeHealthSheet(undefined, draft(), OVERDUE, undefined).statusLine).toContain('ends above an income limit')
  })

  it('the boundary is STRICT: exactly at the window still reads fresh, one day later reads overdue', () => {
    // Insight 029's class — the input has to ROUTE DIFFERENTLY, so the arm must straddle the
    // exact edge. `>= WINDOW` would pass every test that only probed CHECKED_ON+WINDOW+1.
    expect(composeHealthSheet(undefined, draft(), AT_WINDOW, undefined).statusLine).toBe(
      slots.acaCostStatus(VERIFIED_ON_LONG),
    )
    expect(composeHealthSheet(undefined, draft(), AT_WINDOW + 1, undefined).statusLine).toBe(
      slots.acaCostStatusOverdue(VERIFIED_ON_LONG),
    )
  })

  it('THE BIND: the sheet and the token never disagree about the same fact — one calendar, two consumers', () => {
    // The defect this closes was not a wrong string; it was TWO surfaces reading one record with
    // only one of them owning a calendar. Pin the biconditional across the edge, so a future
    // change to either side's window fails HERE rather than shipping a calm sheet beside a
    // refusing recommendation.
    const acaRun = {
      overlay: { enrolledPremium: [12_000] },
    } as unknown as Parameters<typeof evaluateAcaFreshnessClause>[0]

    for (const today of [FRESH, AT_WINDOW - 1, AT_WINDOW, AT_WINDOW + 1, OVERDUE + 400]) {
      const tokenRefuses = evaluateAcaFreshnessClause(acaRun, today) !== null
      const sheetSaysOverdue =
        composeHealthSheet(undefined, draft(), today, undefined).statusLine ===
        slots.acaCostStatusOverdue(VERIFIED_ON_LONG)
      expect(sheetSaysOverdue, `today=${today}: sheet and token must agree`).toBe(tokenRefuses)
      expect(acaCheckOverdue(today), `today=${today}: the shared predicate is the one source`).toBe(
        tokenRefuses,
      )
    }
  })

  it('the reverted regime composes every ACA line with the hand-derived figures (cost / cliff odds / 22¢ shadow / 18,000 headroom)', () => {
    const readout: HealthReadout = {
      byYear: [
        year({
          yearsFromNow: 1,
          acaPricedFraction: 1,
          acaNetPremiumP50: 9_950,
          acaMagiP50: 66_600,
          irmaaMagiP50: 60_000,
          overCliffFraction: 0.31,
        }),
      ],
    }
    const view = composeHealthSheet(readout, draft(), FRESH, undefined)
    // The coverage fact: figure anchor + the source-named sentence (9,950 humane-rounds).
    expect(factOf(view, 'coverage')).toEqual({
      id: 'coverage',
      eyebrow: copy.healthFactCoverage,
      figure: slots.healthFigPerYear('10,000'),
      lines: [slots.acaCostNet('10,000', 2026)],
    })
    // The discount fact folds context THEN odds (the odds sentence leans on the named line).
    expect(factOf(view, 'discount')).toEqual({
      id: 'discount',
      eyebrow: copy.healthFactDiscount,
      figure: slots.healthFigRoom('18,000'), // 84,600 − 66,600
      lines: [
        slots.shadowRateHeadroom(2026, '66,600', '84,600', '18,000'),
        slots.acaCostCliff(3), // 0.31 → 3 of 10
      ],
    })
    // taxable = 60,000 − 32,200 = 27,800 → 12% band; drag = 9.96% (flat top band, PTC live) → 22¢.
    expect(factOf(view, 'conversion')).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigCents(22),
      lines: [slots.shadowRateLine(22)],
    })
  })

  it('the shadow rate CROSSES the senior-bonus sunset with the engine (C4, council 2026-07-09): the same anchor reads 12¢ at a 2028 calendar and 22¢ at 2029', () => {
    // The year is the ISOLATED variable: identical household (61 + 63 ⇒ count65 = 1 at the
    // yearsIn-3 anchor), identical anchor MAGI 138,000, drag zeroed (slcsp 0) — only the
    // startCalendarYear moves the anchor across the boundary. Hand-derived (DND/012):
    // Both years read the 2027 table (33,200 + 1,700 for the one 65+; the 12% top 104,050) in 2026's dollars, less the law's
    // slower index: × 0.9972 ÷ 1.0241 in 2028, × 0.9972² ÷ 1.0241 in 2029.
    //   2025 + 3 = 2028 (in-window):  D = 33,983 + the frozen $6,000 bonus ÷ 1.0241² (5,721) = 39,704 ⇒ taxable 98,296
    //     ⇒ the 12% band (≤ 101,317) ⇒ 12¢.
    //   2026 + 3 = 2029 (post-sunset): D = 33,888 ⇒ taxable 104,112 ⇒ the 22% band (past 101,033) ⇒ 22¢.
    // A readout that ignored the calendar would quote 12¢ against an engine pricing 22% —
    // the single-producer drift C4 exists to forbid.
    const readout: HealthReadout = {
      byYear: [
        year({
          yearsFromNow: 4,
          acaPricedFraction: 1,
          acaNetPremiumP50: 9_000,
          acaMagiP50: 80_000,
          irmaaMagiP50: 138_000,
        }),
      ],
    }
    const at2028 = composeHealthSheet(readout, draft({ ages: [61, 63], slcsp: 0, startYear: 2025 }), FRESH, undefined)
    const at2029 = composeHealthSheet(readout, draft({ ages: [61, 63], slcsp: 0, startYear: 2026 }), FRESH, undefined)
    expect(factOf(at2028, 'conversion')?.figure).toBe(slots.healthFigCents(12))
    expect(factOf(at2029, 'conversion')?.figure).toBe(slots.healthFigCents(22))
  })

  it('a PAST-the-line anchor names the household’s own income and how far past the line it sits, then the odds (the U6 card’s M3: before it the page’s only income figure was the Medicare years’ lower one)', () => {
    const readout: HealthReadout = {
      byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 20_000, acaMagiP50: 90_000, irmaaMagiP50: 85_000, overCliffFraction: 0.62 })],
    }
    const discount = factOf(composeHealthSheet(readout, draft(), FRESH, undefined), 'discount')
    expect(discount?.figure).toBe(slots.healthFigPast('5,400')) // 90,000 − 84,600
    expect(discount?.lines).toEqual([slots.shadowRateOverLine(2026, '90,000', '84,600', '5,400'), slots.acaCostCliff(6)])
  })

  it('an anchor AT the line to the dollar (no room, not past) keeps the odds line with the cutoff dollar INLINE (no headroom sentence precedes it in that branch — audit 2026-07-03)', () => {
    const readout: HealthReadout = {
      byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 9_000, acaMagiP50: 84_600, irmaaMagiP50: 80_000, overCliffFraction: 0.62 })],
    }
    const discount = factOf(composeHealthSheet(readout, draft(), FRESH, undefined), 'discount')
    expect(discount?.figure).toBeUndefined()
    expect(discount?.lines).toEqual([slots.acaCostCliffOverCliff(6, '84,600')])
  })

  it('the CEILING over-cliff frequency renders the VALENCE-NEUTRAL "more than 9 of 10" — never the good-news "better than", never a stacked "about", never "10 of 10" (council 2026-07-18 Q3, the hawk’s veto: a ≥0.95 over-cliff household must never read its vanishing discount as reassurance)', () => {
    // Below-cliff anchor (headroom branch): the cliffLine rides acaCostCliff at worstOfTen = 10.
    const headroomReadout: HealthReadout = {
      byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 12_000, acaMagiP50: 66_600, irmaaMagiP50: 60_000, overCliffFraction: 0.97 })],
    }
    const headroomLines = factOf(composeHealthSheet(headroomReadout, draft(), FRESH, undefined), 'discount')?.lines ?? []
    const cliffLine = headroomLines[headroomLines.length - 1]!
    expect(cliffLine).toBe(slots.acaCostCliff(10))
    expect(cliffLine).toContain('in more than 9 of 10 futures')
    expect(cliffLine).not.toContain('better than')
    expect(cliffLine).not.toContain('about more than')
    expect(cliffLine).not.toContain('10 of 10')

    // Past-the-line anchor: its odds line, after the income sentence, rides the same adverse ceiling; and the at-the-line
    // inline-cutoff sibling too.
    const overReadout: HealthReadout = {
      byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 20_000, acaMagiP50: 90_000, irmaaMagiP50: 85_000, overCliffFraction: 0.96 })],
    }
    const pastLine = factOf(composeHealthSheet(overReadout, draft(), FRESH, undefined), 'discount')?.lines[1]
    expect(pastLine).toBe(slots.acaCostCliff(10))
    const atReadout: HealthReadout = {
      byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 9_000, acaMagiP50: 84_600, irmaaMagiP50: 80_000, overCliffFraction: 0.96 })],
    }
    const overLine = factOf(composeHealthSheet(atReadout, draft(), FRESH, undefined), 'discount')?.lines[0]
    expect(overLine).toBe(slots.acaCostCliffOverCliff(10, '84,600'))
    expect(overLine).toContain('in more than 9 of 10 futures')
    expect(overLine).not.toContain('better than')
    expect(overLine).not.toContain('about more than')
  })

  it('a sub-1-of-10 worst cliff fraction folds NO odds sentence into the discount fact (nothing honest to quote at the frame’s grain)', () => {
    const readout: HealthReadout = {
      byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 9_000, acaMagiP50: 50_000, irmaaMagiP50: 45_000, overCliffFraction: 0.04 })],
    }
    const discount = factOf(composeHealthSheet(readout, draft(), FRESH, undefined), 'discount')
    expect(discount?.lines).toHaveLength(1) // the context sentence alone — no odds line
    expect(discount?.lines[0]).toBe(slots.shadowRateHeadroom(2026, '50,000', '84,600', '34,600'))
  })

  it('the Medicare anchor composes the story + the era’s first year (dated, "start at") + the base-rate line + the singular extras carve-out (none priced → “about nothing”) + the next-step fact (tier-1 MFJ at a 150,000 anchor: step ~1,214 [101.21×12 — the 2028 bill’s price], headroom 80,000 under the line THAT year’s income meets)', () => {
    // Row 3 is the 2028 BILL the step card prices (council wf_5bb94d33-81d: its two-of-you fork reads the bill's own row).
    const readout: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 }),
        year({ yearsFromNow: 2, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 }),
        year({ yearsFromNow: 3, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 }),
      ],
    }
    const view = composeHealthSheet(readout, draft({ ages: [66, 66], extras: NONE_BOTH }), FRESH, undefined)
    // The Medicare fact: story + the anchor (base 4,870 + surcharge 0 → '4,900') as the two-of-you era's
    // FIRST year (row 1 = calendar 2026, distance 0 → "Around 2026") + the base-rate line + his trend clause
    // (an unsurcharged first year) + the singular extras carve-out (this fixture prices none → "about nothing").
    expect(factOf(view, 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareBoth,
      figure: slots.healthFigPerYear('4,900'),
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('4,900', 0, 2026),
        copy.irmaaStepOnRampBase,
        copy.irmaaStepTrendNoteOne,
        copy.irmaaStepExtrasNoneOne,
      ],
    })
    // THE PRICE FRAME (insight 134's clock): row 1's MAGI is sim-year 0's, calendar 2026, so it meets the
    // 2028 bill's lines in 2026 dollars — tier-1 MFJ = 2 × round1000(85,000 × 1.3224 × 1.0241 = 115,116) = 230,000 (the
    // statute's base, August 2018's CPI-U to August 2026's, then ONE August at 2.41 % — insight 138; index(2026) = 1;
    // the 2026-pinned 218,000 is two years of CPI LOW, 1c97f55d's 224,000 one). The anchor
    // income QUOTED (150,000); 230,000 − 150,000 = 80,000; both 66 → the two-of-you arm at the ×2
    // household figure, priced at the bill that income meets (2028 — V.E2 224.5 / V.E4 16.3 over 1.0241²: tier 1
    // = 85.67 + 15.54 = 101.21/mo per person): 101.21 × 12 × 2 = 2,429.0 → '2,400'.
    expect(factOf(view, 'step')).toEqual({
      id: 'step',
      eyebrow: copy.healthFactStep,
      figure: slots.healthFigStepAdd('2,400'),
      lines: [slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', true)],
    })
  })

  it('a LATER year whose middle path pays a surcharge (a home sale’s gain) is named under the room: the income year it looks back to with that year’s income, the bill year, its surcharge, and how many later years pay one too; a surcharge under $50 rounds to none and adds nothing (U11’s Caddie pre-walk)', () => {
    const anchor = year({ yearsFromNow: 1, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 })
    const later = (k: number, surcharge: number, magi = 150_000) =>
      year({ yearsFromNow: k, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: magi, irmaaSurchargeP50: surcharge })
    const room = slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', true)
    // Every set carries row 3, the 2028 bill the step card prices (surcharge 0, so never one of the later surcharged bills).
    const linesOf = (byYear: HealthReadoutYear[]) =>
      factOf(composeHealthSheet({ byYear: [...byYear, later(3, 0)].sort((a, b) => a.yearsFromNow - b.yearsFromNow) }, draft({ ages: [66, 66], extras: NONE_BOTH }), FRESH, undefined), 'step')?.lines
    // Row 7 is calendar 2032 (2026 + 7 − 1); the look-back constant (2) puts its income in row 5, calendar 2030, whose
    // median income (622,545 → '622,500') is quoted. 16,949 → '16,900'.
    expect(linesOf([anchor, later(2, 0), later(5, 0, 622_545), later(7, 16_949), later(8, 49)])).toEqual([room, slots.irmaaStepCrossedLater(2030, { formatted: '622,500', entered: false }, 2032, '16,900', 0)])
    expect(linesOf([anchor, later(5, 0, 622_545), later(7, 16_949), later(9, 3_100), later(12, 3_100)])).toEqual([room, slots.irmaaStepCrossedLater(2030, { formatted: '622,500', entered: false }, 2032, '16,900', 2)])
    // The income row missing from the readout: the year is named without a figure.
    expect(linesOf([anchor, later(7, 16_949)])).toEqual([room, slots.irmaaStepCrossedLater(2030, null, 2032, '16,900', 0)])
    expect(slots.irmaaStepCrossedLater(2030, { formatted: '622,500', entered: false }, 2032, '16,900', 1)).toContain('. One later year carries one too.')
    // None later: the room stands alone, as before.
    expect(linesOf([anchor, later(2, 0), later(8, 49)])).toEqual([room])
  })

  it('a bill judged on income the household ENTERED (before the plan) is credited to them, in their own figure, never to the plan: a 2025 spike surcharges the 2027 bill (council wf_5bb94d33-81d, the Hawk’s veto: kept after the anchor, so this bill is named)', () => {
    // Row 2 is the 2027 bill, sim-year 1, which the engine judges on `irmaaMagiSeed[1]`, the income entered for 2025
    // ("one year back"); its readout row (2025) does not exist, so the figure is the household's: $300,000 exactly.
    const rows = [1, 2, 3].map((k) =>
      year({ yearsFromNow: k, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000, irmaaSurchargeP50: k === 2 ? 2_391 : 0 }),
    )
    const d = { ...draft({ ages: [66, 66], extras: NONE_BOTH }), health: { slcspMonthlyToday: 1_000, irmaaMagiSeed: [80_000, 300_000] } }
    const lines = factOf(composeHealthSheet({ byYear: rows }, d, FRESH, undefined), 'step')!.lines
    expect(lines).toEqual([
      slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', true),
      slots.irmaaStepCrossedLater(2025, { formatted: '300,000', entered: true }, 2027, '2,400', 0),
    ])
    expect(lines[1]).toBe('You entered $300,000 of income for 2025. Medicare looks back to it, so your 2027 bills carry a surcharge of about $2,400.')
    expect(lines[1], 'never the plan’s, for a year before it').not.toContain('B9 expects')
    // No entered figure reachable (a draft without the seed): the year alone, credited to no one.
    const bare = factOf(composeHealthSheet({ byYear: rows }, draft({ ages: [66, 66], extras: NONE_BOTH }), FRESH, undefined), 'step')!.lines
    expect(bare[1]).toBe(slots.irmaaStepCrossedLater(2025, null, 2027, '2,400', 0))
    expect(bare[1]).not.toContain('B9 expects')
  })

  it('Medicare NEXT year (the anchor in the plan’s second year, 64/62): the printed year is clamped to the plan’s first (2026, never the entered 2025), the bill it meets is 2028, not the anchor’s 2027, and the fork reads that bill’s row (the review of wf_5bb94d33-81d: the one branch where the bill’s year and the anchor’s differ)', () => {
    // Row 2 (2027) is the anchor: its bill reads the income entered for 2025 (`irmaaMagiSeed[1]`), which the household can
    // no longer change, so the card prints 2026, whose income meets the 2028 bill: the line 230,000 (2026's), the room
    // 230,000 − 150,000 = 80,000, priced at the 2028 bill (101.21 × 12 = 1,214 → '1,200'; × 2 → '2,400'), one enrolled at
    // that bill's row (row 3) → the each-of-you arm. The bill's sentence names 2028, never the anchor's 2027.
    const rows = [
      year({ yearsFromNow: 1, irmaaMagiP50: 150_000 }),
      year({ yearsFromNow: 2, medicareBaseP50: 2_435, medicareEnrolledP50: 1, irmaaMagiP50: 150_000 }),
      year({ yearsFromNow: 3, medicareBaseP50: 2_435, medicareEnrolledP50: 1, irmaaMagiP50: 150_000 }),
    ]
    const step = factOf(composeHealthSheet({ byYear: rows }, draft({ ages: [64, 62] }), FRESH, undefined), 'step')!
    expect(step.lines).toEqual([slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', false, 2028)])
    expect(step.lines[0]).toMatch(/^Medicare’s premium bill in 2028 looks back to 2026’s income\. /)
    expect(step.figure).toBe('+~$1,200 a year each')
  })

  it('ONE spouse enrolled at the anchor quotes the per-person figure on the each-of-you arm (never a flat ×2)', () => {
    const readout: HealthReadout = {
      byYear: [year({ yearsFromNow: 1, medicareBaseP50: 2_435, medicareEnrolledP50: 1, irmaaMagiP50: 150_000 })],
    }
    const view = composeHealthSheet(readout, draft({ ages: [66, 62] }), FRESH, undefined)
    // ONE enrolled on the wire: per-person 101.21 × 12 = 1,214 → '1,200' (the 2028 bill), bothEnrolled=false (the 2026-MAGI line 230,000).
    expect(factOf(view, 'step')?.lines).toEqual([
      slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', false),
    ])
  })

  it('a middle path already paying surcharge composes the SURCHARGED one-figure card (total = base + surcharge, the split quoted on its own line)', () => {
    const readout: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, medicareBaseP50: 4_870, irmaaSurchargeP50: 2_400, medicareEnrolledP50: 2, irmaaMagiP50: 230_000 }),
      ],
    }
    const view = composeHealthSheet(readout, draft({ ages: [66, 66], extras: NONE_BOTH }), FRESH, undefined)
    // 4,870 + 2,400 = 7,270 → '7,300' starts the era; the surcharge itself quoted at '2,400' on the
    // single-year surcharge line (the no-era arm's own form — one figure, so "Of the ~$X"). The WHOLE fact,
    // not only its lines (review wf_0f6a7da2-fb1: a base-only hero ~$4,900 over "start at about ~$7,300",
    // or an eyebrow keyed on the surcharge, stayed green while only `.lines` was pinned — every unsurcharged
    // fixture has base == total). No trend clause: a surcharged first year can be the era's DEAREST.
    expect(factOf(view, 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareBoth,
      figure: slots.healthFigPerYear('7,300'),
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('7,300', 0, 2026),
        slots.irmaaStepSurchargeOf('7,300', '2,400'),
        copy.irmaaStepExtrasNoneOne,
      ],
    })
  })
})

describe('the two-figure premium card — the era-loud frame (council 2026-09-13; the 2026-09-13 sheets walk’s Card 8)', () => {
  /** `?seed=healthnc` as the app’s own pipeline renders it (measured 2026-09-13 through the real
   *  engine, on that date's price path — `healthSheetSeedGate.test.ts` pins today's run; these rows are
   *  this fixture's own inputs): a 61/59 household — the anchor is yearsFromNow 5 with ONE enrolled (base 2,703), the
   *  first all-enrolled quotable year is 7 (base 5,765 — the base TRENDS up across the on-ramp, so a
   *  flat ×2 = 5,406 is the WRONG number). The wire’s enrolled count is what the sheet reads; the ages
   *  are only the household’s count here. */
  const healthncReadout = (): HealthReadout => ({
    byYear: [
      // Row 3 (calendar 2028): the income the 2030 bill, the anchor's, looks back to (the register's Tier 0 *The step card's
      // headroom is measured on the anchor year's OWN income…*; 66,080 is the seed gate's own row-3 reading of 2026-09-27,
      // the same vintage as row 4's 66,138: the fixture's frame, never re-typed from today's run).
      year({ yearsFromNow: 3, irmaaMagiP50: 66_080 }),
      year({ yearsFromNow: 4, irmaaMagiP50: 66_138 }),
      year({ yearsFromNow: 5, medicareBaseP50: 2_703, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, irmaaMagiP50: 46_020 }),
      year({ yearsFromNow: 6, medicareBaseP50: 2_789, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, irmaaMagiP50: 46_819 }),
      year({ yearsFromNow: 7, medicareBaseP50: 5_765, medicareEnrolledP50: 2, medicareExtrasP50: 5_856, irmaaMagiP50: 41_372 }),
      year({ yearsFromNow: 8, medicareBaseP50: 6_037, medicareEnrolledP50: 2, medicareExtrasP50: 5_856, irmaaMagiP50: 42_442 }),
    ],
  })

  it('healthnc: the LOUD figure is the first all-enrolled year’s total (5,765 → 5,800); the one-enrollee on-ramp is quoted SECOND with its two-year span; neither year surcharged; the extras SPOKEN per quoted year (5,900 once both are on it, 2,900 while one is) — and the step card still reads the UNMOVED anchor (one enrolled → the each-of-you arm)', () => {
    const view = composeHealthSheet(healthncReadout(), draft({ ages: [61, 59] }), FRESH, undefined)
    expect(factOf(view, 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareBoth, // the hero's frame: this figure prices the years BOTH are on it
      figure: slots.healthFigPerYear('5,800'),
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('5,800', 6, 2032),
        slots.irmaaStepOnRampSpan(2, '2,700', 4, 2030),
        copy.irmaaStepEraTrendNote,
        copy.irmaaStepBothBase,
        slots.irmaaStepExtrasAddBoth('5,900', '2,900'),
      ],
    })
    // The anchor is UNMOVED (row 5, calendar 2030, insight 134's clock — the on-ramp line's own 2030), and the step card
    // prints the income ITS bill looks back to (council wf_5bb94d33-81d): 2030 − the look-back = 2028, row 3. Its line:
    // bill 2030 carries THREE Augusts past August 2026's 1.3224 (counted — insight 138) = 2 × round1000(85,000 × 1.3224 ×
    // 1.0241³ = 120,728) = 242,000 nominal, over index(2028) = 1.0241² = 1.048781 → 230,744 → '230,700'; '230,700' less
    // 66,080 → '66,100' = '164,600'. (The anchor's own frame would read 2030's 46,020 under 2032's 230,921: '184,900', ~$20,000
    // more room than the 2030 bill's income has.) ONE enrolled on the wire at the 2030 BILL's row → the each-of-you arm,
    // priced at the 2030 bill (past the IRA §11201 Part D reset: V.E2 255.5 / V.E4 51.7, Part B's tier 1 81.2 × 255.5 over
    // the 2026 standard premium = 102.25, so 153.95 over 1.0241⁴ = 139.96/mo) × 12 = 1,680 → '1,700'; × 2 = 3,359 → '3,400'. The bill's
    // sentence opens the card: 2028 comes before the first Medicare year.
    expect(factOf(view, 'step')).toEqual({
      id: 'step',
      eyebrow: copy.healthFactStep,
      figure: slots.healthFigStepAddEach('1,700'),
      lines: [slots.irmaaStepNext(2028, '230,700', '66,100', '164,600', '1,700', '3,400', false, 2030)],
    })
    // The shipped sentence is GONE from this household: no line quotes the one-enrollee year as the era.
    expect(factOf(view, 'medicare')!.lines).not.toContain(slots.irmaaStepNowBase('2,700'))
  })

  it('medicareEraYear: the first QUOTABLE year everyone is enrolled — a thin-cohort all-enrolled year is withdrawn, the anchor itself when everyone is enrolled from the first billed year, null when never reached', () => {
    expect(medicareEraYear(healthncReadout(), 2)?.yearsFromNow).toBe(7)
    const thin: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 5, medicareBaseP50: 2_703, medicareEnrolledP50: 1 }),
        year({ yearsFromNow: 7, medicareBaseP50: 5_765, medicareEnrolledP50: 2, cohortFraction: 0.4 }),
      ],
    }
    expect(medicareEraYear(thin, 2)).toBeNull()
    const both: HealthReadout = { byYear: [year({ yearsFromNow: 1, medicareBaseP50: 4_870, medicareEnrolledP50: 2 })] }
    expect(medicareEraYear(both, 2)).toBe(medicareAnchor(both))
  })

  it('the on-ramp span reads "for about a year" (run) at one year and a count word above it; ten and up stay digits; the unit "a year" rides every figure', () => {
    expect(slots.irmaaStepOnRampSpan(1, '2,700', 4, 2030)).toContain('for about a year, only one of you')
    expect(slots.irmaaStepOnRampSpan(1, '2,700', 4, 2030)).toContain('run about $2,700 a year')
    expect(slots.irmaaStepOnRampSpan(3, '2,700', 4, 2030)).toContain('for about three years')
    expect(slots.irmaaStepOnRampSpan(25, '2,700', 4, 2030)).toContain('for about 25 years')
    expect(slots.irmaaStepOnRampSpan(25, '2,700', 4, 2030)).toContain('start at about $2,700 a year')
  })

  it('both eras are DATED from the wire (the Caddie read 2026-09-14) AND paired with their CALENDAR year (Briggsy’s eye 2026-09-24, "years out — from what?"): "about N years from now, around YYYY"; "starting now" at an anchor of zero; "a year from now" at one, never "one years"; a distance ≤ 0 keeps the year alone', () => {
    expect(slots.irmaaStepEraStart('8,100', 25, 2051)).toMatch(/^About 25 years from now, around 2051, you’re both on Medicare/)
    expect(slots.irmaaStepEraStart('5,800', 6, 2032)).toMatch(/^About six years from now, around 2032, /)
    expect(slots.irmaaStepEraStart('5,800', 1, 2027)).toMatch(/^About a year from now, around 2027, /)
    expect(slots.irmaaStepEraStart('5,800', 0, 2026), 'an aged vault whose era has arrived keeps the year alone').toMatch(/^Around 2026, you’re both on Medicare/)
    expect(slots.irmaaStepOnRampSpan(21, '2,700', 4, 2030)).toMatch(/^Before that, for about 21 years, only one of you is on Medicare\. Those years start about four years from now, around 2030\. /)
    expect(slots.irmaaStepOnRampSpan(6, '2,700', 0, 2026)).toMatch(/^Before that, for about six years, only one of you is on Medicare\. Those years start now\. /)
    expect(slots.irmaaStepOnRampSpan(2, '2,700', 1, 2027)).toMatch(/^Before that, for about two years, only one of you is on Medicare\. Those years start about a year from now, around 2027\. /)
    // The composer feeds the wire's own rows: on the healthnc fixture the era is row 7, the anchor row 5 — spoken as
    // sim-years 6 / 4 (row k = the END of sim-year k−1, the C4 clock the step card dates by) with 2032 / 2030.
    const f = factOf(composeHealthSheet(healthncReadout(), draft({ ages: [61, 59] }), FRESH, undefined), 'medicare')!
    expect(f.lines[1]).toMatch(/^About six years from now, around 2032, /)
    expect(f.lines[2]).toMatch(/^Before that, for about two years, only one of you is on Medicare\. Those years start about four years from now, around 2030\. /)
  })

  it('the each-of-you arm carries BOTH counts and its hero wears its unit (the Caddie read 2026-09-14): one enrolled at the bill → "+~$1,700 a year each" over a sentence that ALSO quotes the two-of-you figure under the era; the two-of-you arm is byte-untouched', () => {
    const one = factOf(composeHealthSheet(healthncReadout(), draft({ ages: [61, 59] }), FRESH, undefined), 'step')!
    expect(one.figure).toBe('+~$1,700 a year each')
    // The 2030 bill (the income 2028's): 139.96 × 12 = 1,680 → '1,700'; ×2 = 3,359 → '3,400'.
    expect(one.lines[0]).toContain('add about $1,700 a year for each of you on Medicare.')
    expect(one.lines[0]).toContain('While you’re both on it, that’s about $3,400 a year.')
    // FORMATTED ONCE from the product, never 2 × the rounded figure — the seeds' bill years round the same
    // either way, so the witness rides an aged vault (plan started 2024 → MAGI 2024 → the 2026 bill, the
    // anchor's 95.7): 95.7 × 12 = 1,148.4 → '1,100'; ×2 = 2,296.8 → '2,300', where 2 × '1,100' reads 2,200.
    const aged: HealthReadout = { byYear: [year({ yearsFromNow: 1, medicareBaseP50: 2_435, medicareEnrolledP50: 1, irmaaMagiP50: 150_000 })] }
    expect(factOf(composeHealthSheet(aged, draft({ ages: [66, 62], startYear: 2024 }), FRESH, undefined), 'step')!.lines[0]).toContain(
      'add about $1,100 a year for each of you on Medicare. While you’re both on it, that’s about $2,300 a year.',
    )
    // Row 3 is the 2028 bill the crossing is priced on: the two-of-you fork reads it (council wf_5bb94d33-81d).
    const two: HealthReadout = {
      byYear: [1, 2, 3].map((k) => year({ yearsFromNow: k, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 })),
    }
    const both = factOf(composeHealthSheet(two, draft({ ages: [66, 66] }), FRESH, undefined), 'step')!
    expect(both.figure).toBe('+~$2,400 a year')
    expect(both.lines[0]).toMatch(/for the two of you\.$/)
    expect(both.lines[0]).not.toContain('each')
  })

  /** A three-year readout: the anchor at 1 with ONE enrolled, the era at 3 with two (span 2). */
  const twoFigure = (anchor: Partial<HealthReadoutYear>, era: Partial<HealthReadoutYear>): HealthReadout => ({
    byYear: [
      year({ yearsFromNow: 1, medicareBaseP50: 2_700, medicareEnrolledP50: 1, medicareExtrasP50: 2_900, irmaaMagiP50: 150_000, ...anchor }),
      year({ yearsFromNow: 2, medicareBaseP50: 2_700, medicareEnrolledP50: 1, medicareExtrasP50: 2_900, irmaaMagiP50: 150_000 }),
      year({ yearsFromNow: 3, medicareBaseP50: 5_800, medicareEnrolledP50: 2, medicareExtrasP50: 5_900, irmaaMagiP50: 150_000, ...era }),
    ],
  })
  const medicareFact = (r: HealthReadout) => factOf(composeHealthSheet(r, draft({ ages: [64, 62] }), FRESH, undefined), 'medicare')!

  it('the surcharge binds PER QUOTED YEAR — on-ramp only: the on-ramp figure INCLUDES its surcharge, the line re-quotes it and names the era figure as base', () => {
    const f = medicareFact(twoFigure({ irmaaSurchargeP50: 800 }, {}))
    expect(f.figure).toBe(slots.healthFigPerYear('5,800'))
    expect(f.lines[2]).toBe(slots.irmaaStepOnRampSpan(2, '3,500', 0, 2026))
    expect(f.lines[3]).toBe(copy.irmaaStepEraTrendNote)
    expect(f.lines[4]).toBe(slots.irmaaStepSurchargeOnRampOnly('3,500', '800', '5,800'))
  })
  it('… era only: the LOUD figure carries the surcharge and the line says so', () => {
    const f = medicareFact(twoFigure({}, { irmaaSurchargeP50: 1_600 }))
    expect(f.figure).toBe(slots.healthFigPerYear('7,400'))
    expect(f.lines[1]).toBe(slots.irmaaStepEraStart('7,400', 2, 2028))
    expect(f.lines[4]).toBe(slots.irmaaStepSurchargeEraOnly('7,400', '1,600', '2,700'))
  })
  it('… both', () => {
    const f = medicareFact(twoFigure({ irmaaSurchargeP50: 800 }, { irmaaSurchargeP50: 1_600 }))
    expect(f.lines[4]).toBe(slots.irmaaStepSurchargeBoth('3,500', '800', '7,400', '1,600'))
  })
  it('… neither (the one-line form); and the extras carve-out credits the couple’s own answer when both of you answered about nothing — ONE extras line, never a second', () => {
    const f = factOf(
      composeHealthSheet(twoFigure({ medicareExtrasP50: 0 }, { medicareExtrasP50: 0 }), draft({ ages: [64, 62], extras: NONE_BOTH }), FRESH, undefined),
      'medicare',
    )!
    expect(f.lines[4]).toBe(copy.irmaaStepBothBase)
    expect(f.lines[5]).toBe(copy.irmaaStepExtrasNone)
    // Six since 2026-09-24 (the ONE basis clause after the on-ramp line); the LAW this pins is the extras
    // carve-out being ONE line, never a second — the count is the as-built shape, not the rule.
    expect(f.lines).toHaveLength(6)
  })

  it('the extras carve-out binds PER QUOTED YEAR (review 2026-09-13 late): two figures when the years differ, one when they agree, the "nothing while only one of you is" arm when the on-ramp prices none — never one year’s extras spoken over both', () => {
    // The fixture’s default: on-ramp 2,900 (one enrolled), era 5,900 (two) — the engine charges extras per enrolled person.
    expect(medicareFact(twoFigure({}, {})).lines[5]).toBe(slots.irmaaStepExtrasAddBoth('5,900', '2,900'))
    // Equal at the $100 grain → the single-figure plural line.
    expect(medicareFact(twoFigure({ medicareExtrasP50: 5_900 }, {})).lines[5]).toBe(slots.irmaaStepExtrasAdd('5,900'))
    // The on-ramp prices none (the first-enrolled spouse affirmed zero), the era does.
    expect(medicareFact(twoFigure({ medicareExtrasP50: 0 }, {})).lines[5]).toBe(slots.irmaaStepExtrasAddEraOnly('5,900'))
  })

  it('NO era year (never reached inside the quotable window): the on-ramp figure with its frame stated, his trend clause (an unsurcharged first year — one figure, "start at" alone read as WHEN), the extras spoken, the era NOT invented', () => {
    const readout: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 5, medicareBaseP50: 2_703, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, irmaaMagiP50: 46_020 }),
        year({ yearsFromNow: 6, medicareBaseP50: 2_789, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, irmaaMagiP50: 46_819 }),
      ],
    }
    expect(factOf(composeHealthSheet(readout, draft({ ages: [61, 59] }), FRESH, undefined), 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareOne, // ONE figure, the years one of you is on it — the eyebrow says so
      figure: slots.healthFigPerYear('2,700'),
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepOnRampOpen('2,700'),
        copy.irmaaStepOnRampBase,
        copy.irmaaStepTrendNoteOne,
        slots.irmaaStepExtrasAddOne('2,900'),
        copy.irmaaStepNoEraYear,
      ],
    })
  })
  it('NO era year, surcharged on-ramp: the single-year surcharge line re-quotes the on-ramp figure, and NO trend clause (a surcharged first year can be the dearest)', () => {
    const readout: HealthReadout = {
      byYear: [year({ yearsFromNow: 5, medicareBaseP50: 2_703, irmaaSurchargeP50: 800, medicareEnrolledP50: 1, irmaaMagiP50: 230_000 })],
    }
    const f = factOf(composeHealthSheet(readout, draft({ ages: [61, 59], extras: NONE_BOTH }), FRESH, undefined), 'medicare')!
    expect(f.lines[1]).toBe(slots.irmaaStepOnRampOpen('3,500'))
    expect(f.lines[2]).toBe(slots.irmaaStepSurchargeOf('3,500', '800'))
    expect(f.lines[3]).toBe(copy.irmaaStepExtrasNoneOne) // ONE figure on this card — the singular none form
    expect(f.lines[4]).toBe(copy.irmaaStepNoEraYear)
    expect(f.lines).not.toContain(copy.irmaaStepTrendNoteOne)
  })

  it('planted-fail: the none form credits the couple’s answer ONLY when every person priced $0 (Briggsy, 2026-10-16) — a $0 median beside anyone priced above $0 (the later-enrolling spouse on a wide-gap no-era card, a tiny entry) points at the lines instead', () => {
    // The no-era anchor year bills ONLY the first enrollee: their "about nothing" zeroes the median while the
    // other spouse's line below prints a real figure — "the lines below add none" would be contradicted there.
    const noEra: HealthReadout = {
      byYear: [year({ yearsFromNow: 5, medicareBaseP50: 2_703, medicareEnrolledP50: 1, medicareExtrasP50: 0, irmaaMagiP50: 46_020 })],
    }
    const extrasLine = (extras?: readonly MedicareExtrasEntryV3[]) =>
      factOf(composeHealthSheet(noEra, draft({ ages: [61, 38], ...(extras ? { extras } : {}) }), FRESH, undefined), 'medicare')!.lines[4]
    const others: readonly MedicareExtrasEntryV3[] = [
      { kind: 'typical', adoptionVintage: '2026' },
      { kind: 'unanswered' },
      { kind: 'entered', monthly: 300 },
    ]
    for (const other of others) {
      expect(extrasLine([{ kind: 'none' }, other]), `none + ${other.kind}`).toBe(copy.medicareExtrasPointerOne)
    }
    expect(extrasLine(undefined), 'never asked ⇒ the typical funds both (DEFENSIVE: the run would price the typical, so the real wire never pairs this draft with a $0 median)').toBe(copy.medicareExtrasPointerOne)
    expect(extrasLine(TINY), 'a tiny entry ⇒ a line below prints a dollar').toBe(copy.medicareExtrasPointerOne)
    // Both answered nothing — or typed $0 — ⇒ his ruled sentence, true by construction.
    expect(extrasLine(NONE_BOTH)).toBe(copy.irmaaStepExtrasNoneOne)
    expect(extrasLine([{ kind: 'entered', monthly: 0 }, { kind: 'none' }])).toBe(copy.irmaaStepExtrasNoneOne)
    // The plural (era) arm: both quoted years round to $0 on a tiny entry, yet a line below prints a dollar.
    const era = (extras: readonly MedicareExtrasEntryV3[]) =>
      factOf(composeHealthSheet(twoFigure({ medicareExtrasP50: 0 }, { medicareExtrasP50: 0 }), draft({ ages: [64, 62], extras }), FRESH, undefined), 'medicare')!
        .lines[5]
    expect(era(TINY)).toBe(copy.medicareExtrasPointer)
    expect(era(NONE_BOTH)).toBe(copy.irmaaStepExtrasNone)
    // …and the era-only arm ("…and nothing while only one of you is"): a $0 on-ramp beside a TINY entry is not
    // "nothing" — the pointer; an on-ramp enrollee who answered none keeps the era-only sentence.
    const eraOnly = (extras: readonly MedicareExtrasEntryV3[]) =>
      factOf(composeHealthSheet(twoFigure({ medicareExtrasP50: 0 }, {}), draft({ ages: [64, 62], extras }), FRESH, undefined), 'medicare')!.lines[5]
    expect(eraOnly([{ kind: 'entered', monthly: 2 }, { kind: 'unanswered' }])).toBe(copy.medicareExtrasPointer)
    expect(eraOnly([{ kind: 'none' }, { kind: 'unanswered' }])).toBe(slots.irmaaStepExtrasAddEraOnly('5,900'))
  })

  it('DEGENERATE arms (the era IS the anchor — an all-65+ household like `retired`, a pre-65 couple who reach 65 the same year like `healthss`, a one-person household) keep the one-figure hero and SPEAK the extras with the singular carve-out — the no-era arm’s own law, one law for every arm (the register’s Tier 0 *The Medicare premium card on a couple who reach 65 the same year drops the drug-and-supplement line…*); a household of two or more frames that figure as the era’s FIRST year, dated and "start at" (the register’s Tier 0 *The one-figure Medicare card quotes the cheapest Medicare year as every year…*)', () => {
    const bothAt = (medicareExtrasP50: number): HealthReadout => ({
      byYear: [year({ yearsFromNow: 1, medicareBaseP50: 4_870, medicareEnrolledP50: 2, medicareExtrasP50, irmaaMagiP50: 90_129 })],
    })
    const bothFact = factOf(composeHealthSheet(bothAt(5_856), draft({ ages: [66, 65] }), FRESH, undefined), 'medicare')!
    // The frame word AGREES with the sentence beneath ("while you're both on …" — the 2026-09-13 late council:
    // never a third frame); the figure stays the anchor year's — the fix is the frame, never a different number.
    expect(bothFact.eyebrow).toBe(copy.healthFactMedicareBoth)
    expect(bothFact.figure).toBe(slots.healthFigPerYear('4,900')) // ⚑ the extras are SPOKEN, never folded into the hero
    expect(bothFact.lines).toEqual([
      copy.irmaaStepStory,
      slots.irmaaStepEraStart('4,900', 0, 2026),
      copy.irmaaStepOnRampBase,
      copy.irmaaStepTrendNoteOne, // his trend clause (2026-10-16) on an unsurcharged first year
      slots.irmaaStepExtrasAddOne('5,900'), // 5,856 → the $100 grain
    ])
    // The same card pricing NO extras says so — the singular "about nothing" form, never silence.
    expect(factOf(composeHealthSheet(bothAt(0), draft({ ages: [66, 65], extras: NONE_BOTH }), FRESH, undefined), 'medicare')!.lines).toEqual([
      copy.irmaaStepStory,
      slots.irmaaStepEraStart('4,900', 0, 2026),
      copy.irmaaStepOnRampBase,
      copy.irmaaStepTrendNoteOne,
      copy.irmaaStepExtrasNoneOne,
    ])
    // The $100 grain's tie, pinned on BOTH sides (the no-era arm's own `roundDollar` predicate): $49 rounds to
    // $0 → the $0 arm (a tiny entry, so the POINTER form — never "add none"); $50 rounds to $100 → spoken. A threshold moved either way (raw `> 0`, `>= 100`,
    // `> 50`) reds one of the two.
    expect(factOf(composeHealthSheet(bothAt(49), draft({ ages: [66, 65], extras: TINY }), FRESH, undefined), 'medicare')!.lines[4]).toBe(
      copy.medicareExtrasPointerOne,
    )
    expect(factOf(composeHealthSheet(bothAt(50), draft({ ages: [66, 65] }), FRESH, undefined), 'medicare')!.lines[4]).toBe(
      slots.irmaaStepExtrasAddOne('100'),
    )
    // THE SAME-YEAR COUPLE (`healthss`'s shape — both 62, the first bill in their 65th-birthday year, row 4 =
    // calendar 2029): the anchor is IN THE FUTURE, so the frame carries its distance and its year. The
    // pre-fix "In your plan's Medicare years … about" sentence quoted this cheapest year as every year.
    const sameYear: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, irmaaMagiP50: 54_669 }),
        year({ yearsFromNow: 4, medicareBaseP50: 5_208, medicareEnrolledP50: 2, medicareExtrasP50: 5_856, irmaaMagiP50: 50_000 }),
        year({ yearsFromNow: 5, medicareBaseP50: 5_300, medicareEnrolledP50: 2, medicareExtrasP50: 5_856, irmaaMagiP50: 50_000 }),
      ],
    }
    const ss = factOf(composeHealthSheet(sameYear, draft({ ages: [62, 62] }), FRESH, undefined), 'medicare')!
    expect(ss.eyebrow).toBe(copy.healthFactMedicareBoth)
    expect(ss.figure).toBe(slots.healthFigPerYear('5,200'))
    expect(ss.lines).toEqual([
      copy.irmaaStepStory,
      slots.irmaaStepEraStart('5,200', 3, 2029),
      copy.irmaaStepOnRampBase,
      copy.irmaaStepTrendNoteOne,
      slots.irmaaStepExtrasAddOne('5,900'),
    ])
    expect(ss.lines[1]).toMatch(/^About three years from now, around 2029, you’re both on Medicare\. .* start at about \$5,200 a year/)
    expect(ss.lines).not.toContain(slots.irmaaStepNowBase('5,200'))
    // The plan clock (2026-09-24): an aged vault counts from TODAY — two years in, the same row is a year out;
    // four years in, the first bill has arrived and the year stands alone. The calendar year never moves.
    expect(factOf(composeHealthSheet(sameYear, draft({ ages: [62, 62] }), FRESH, undefined, 2), 'medicare')!.lines[1]).toBe(
      slots.irmaaStepEraStart('5,200', 1, 2029),
    )
    expect(factOf(composeHealthSheet(sameYear, draft({ ages: [62, 62] }), FRESH, undefined, 4), 'medicare')!.lines[1]).toMatch(
      /^Around 2029, you’re both on Medicare/,
    )
    // The WORDS, not only the slot: the singular presupposition is why these strings exist ("Neither figure"
    // presupposed a second figure the reader could not find — review 2026-09-13 late). Both slots are the
    // composer's own producers, so a slot-built expectation cannot see a reworded string; these can.
    expect(copy.irmaaStepExtrasNoneOne).toBe(
      'That figure doesn’t count premiums beyond Part B: a drug plan, Medigap or Medicare Advantage. You told B9 those would cost nothing, or almost nothing, so the lines below add none.',
    )
    expect(copy.irmaaStepExtrasNone).toBe(
      'Neither figure counts premiums beyond Part B: a drug plan, Medigap or Medicare Advantage. You told B9 those would cost nothing, or almost nothing, so the lines below add none.',
    )
    expect(copy.medicareExtrasPointerOne).toBe(
      'That figure doesn’t count premiums beyond Part B: a drug plan, Medigap or Medicare Advantage. The lines below give the amount for each of you.',
    )
    expect(copy.medicareExtrasPointer).toBe(
      'Neither figure counts premiums beyond Part B: a drug plan, Medigap or Medicare Advantage. The lines below give the amount for each of you.',
    )
    expect(slots.irmaaStepExtrasAddOne('5,900')).toBe(
      'That figure doesn’t count premiums beyond Part B: a drug plan, Medigap or Medicare Advantage. The lines below add those, starting at about $5,900 a year.',
    )
    // A surcharged anchor quotes its split on the single-year surcharge line (the no-era arm's own form),
    // the carve-out after it — and NO trend clause: a look-back surcharge can make the first year the era's
    // DEAREST (a big conversion at 63–64 bills at 65), where "keep rising" would point the wrong way.
    const surcharged: HealthReadout = {
      byYear: [year({ yearsFromNow: 1, medicareBaseP50: 4_870, irmaaSurchargeP50: 2_400, medicareEnrolledP50: 2, medicareExtrasP50: 5_856, irmaaMagiP50: 230_000 })],
    }
    expect(factOf(composeHealthSheet(surcharged, draft({ ages: [66, 66] }), FRESH, undefined), 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicareBoth,
      figure: slots.healthFigPerYear('7,300'), // base + surcharge — never the base alone under a "start at ~$7,300"
      lines: [
        copy.irmaaStepStory,
        slots.irmaaStepEraStart('7,300', 0, 2026),
        slots.irmaaStepSurchargeOf('7,300', '2,400'),
        slots.irmaaStepExtrasAddOne('5,900'),
      ],
    })
    // One person entered, one enrolled → the era is the anchor by count; ONE person's extras. The intake never
    // mints this household (`people: [{}, {}]` at birth, the steps write a two-tuple), so it keeps the
    // pre-build sentence: "while you're both on Medicare" would be false for one person, and its own dated
    // words were never ruled (the register entry's prescription (2) — unreachable, so none are owed).
    const solo: HealthReadout = {
      byYear: [year({ yearsFromNow: 1, medicareBaseP50: 2_435, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, irmaaMagiP50: 90_000 })],
    }
    const soloFact = factOf(composeHealthSheet(solo, draft({ ages: [66] }), FRESH, undefined), 'medicare')!
    expect(soloFact.eyebrow).toBe(copy.healthFactMedicare)
    expect(soloFact.lines).toEqual([
      copy.irmaaStepStory,
      slots.irmaaStepNowBase('2,400'),
      slots.irmaaStepExtrasAddOne('2,900'),
    ])
    // …and its SURCHARGED form keeps the surcharged sentence (the one-person arm is now the only consumer of
    // `irmaaStepNowSurcharged` — review wf_0f6a7da2-fb1: no other fixture asserted it positively). 2,435 + 1,200.
    const soloSurcharged: HealthReadout = {
      byYear: [year({ yearsFromNow: 1, medicareBaseP50: 2_435, irmaaSurchargeP50: 1_200, medicareEnrolledP50: 1, irmaaMagiP50: 230_000 })],
    }
    expect(factOf(composeHealthSheet(soloSurcharged, draft({ ages: [66], extras: [{ kind: 'none' }] }), FRESH, undefined), 'medicare')).toEqual({
      id: 'medicare',
      eyebrow: copy.healthFactMedicare,
      figure: slots.healthFigPerYear('3,600'),
      lines: [copy.irmaaStepStory, slots.irmaaStepNowSurcharged('3,600', '1,200'), copy.irmaaStepExtrasNoneOne],
    })
  })

  it('equal ROUNDED totals with a DIFFERENT split are NOT degenerate (review 2026-09-13 late — a BLOCKER: the collapse spoke the anchor’s one-enrollee surcharge under the multi-year frame, a surcharge the era years never pay): the era arm composes, the on-ramp’s surcharge bound by FRAME, the era’s base rate named', () => {
    // One enrollee + a look-back surcharge (2,700 + 3,100) collides at the $100 grain with two at base (5,800).
    const equal: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, medicareBaseP50: 2_700, irmaaSurchargeP50: 3_100, medicareEnrolledP50: 1, irmaaMagiP50: 230_000 }),
        year({ yearsFromNow: 3, medicareBaseP50: 5_800, medicareEnrolledP50: 2, irmaaMagiP50: 90_000 }),
      ],
    }
    const f = factOf(composeHealthSheet(equal, draft({ ages: [64, 62], extras: NONE_BOTH }), FRESH, undefined), 'medicare')!
    expect(f.figure).toBe(slots.healthFigPerYear('5,800'))
    expect(f.lines).toEqual([
      copy.irmaaStepStory,
      slots.irmaaStepEraStart('5,800', 2, 2028),
      slots.irmaaStepOnRampSpan(2, '5,800', 0, 2026),
      copy.irmaaStepEraTrendNote,
      slots.irmaaStepSurchargeOnRampOnly('5,800', '3,100', '5,800'),
      copy.irmaaStepExtrasNone,
    ])
    // The two frames share one figure, so the surcharge line must bind by FRAME — it names both.
    expect(f.lines[4]).toMatch(/only one of you is on Medicare/)
    expect(f.lines[4]).toMatch(/while you’re both on it/)
    // The shipped one-figure surcharged sentence never spans the era on this household.
    expect(f.lines).not.toContain(slots.irmaaStepNowSurcharged('5,800', '3,100'))
  })

  it('the step card’s two-of-you fork reads the WIRE, never the draft’s ages (a mutant restoring the age proxy reds both halves)', () => {
    // Ages say one enrolled (66/62); the wire says two at the 2028 bill (row 3, the bill the crossing is priced on) → the
    // two-of-you arm at the ×2 figure (the 2026-MAGI line 230,000).
    const wireTwo: HealthReadout = {
      byYear: [1, 2, 3].map((k) => year({ yearsFromNow: k, medicareBaseP50: 4_870, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 })),
    }
    expect(factOf(composeHealthSheet(wireTwo, draft({ ages: [66, 62] }), FRESH, undefined), 'step')!.lines).toEqual([
      slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', true),
    ])
    // Ages say both enrolled (66/66); the wire says one (a still-working spouse — onset-aware) → each-of-you.
    const wireOne: HealthReadout = {
      byYear: [1, 2, 3].map((k) => year({ yearsFromNow: k, medicareBaseP50: 2_435, medicareEnrolledP50: 1, irmaaMagiP50: 150_000 })),
    }
    expect(factOf(composeHealthSheet(wireOne, draft({ ages: [66, 66] }), FRESH, undefined), 'step')!.lines).toEqual([
      slots.irmaaStepNext(2026, '230,000', '150,000', '80,000', '1,200', '2,400', false),
    ])
  })

  it('the era lines count from TODAY on an aged vault (the plan clock, 2026-09-24): `sincePlanBuilt` shrinks the distance and keeps the calendar year; once the era has arrived the year stands alone', () => {
    // The fresh session is the byte-identity (sincePlanBuilt 0 — every arm above). Two calendar years
    // into the plan the same rows are two years nearer; six years in, the era (2032) has arrived and
    // the on-ramp (2030) is behind us — the composer says "Around 2032" / "starting now", never a
    // negative distance and never a moved year.
    const two = factOf(composeHealthSheet(healthncReadout(), draft({ ages: [61, 59] }), FRESH, undefined, 2), 'medicare')!
    expect(two.lines[1]).toBe(slots.irmaaStepEraStart('5,800', 4, 2032))
    expect(two.lines[1]).toMatch(/^About four years from now, around 2032, /)
    expect(two.lines[2]).toBe(slots.irmaaStepOnRampSpan(2, '2,700', 2, 2030))
    expect(two.lines[2]).toMatch(/^Before that, for about two years, only one of you is on Medicare\. Those years start about two years from now, around 2030\. /)
    const six = factOf(composeHealthSheet(healthncReadout(), draft({ ages: [61, 59] }), FRESH, undefined, 6), 'medicare')!
    expect(six.lines[1]).toBe(slots.irmaaStepEraStart('5,800', 0, 2032))
    expect(six.lines[1]).toMatch(/^Around 2032, you’re both on Medicare/)
    expect(six.lines[2]).toBe(slots.irmaaStepOnRampSpan(2, '2,700', -2, 2030))
    expect(six.lines[2]).toMatch(/^Before that, for about two years, only one of you is on Medicare\. Those years start now\. /)
  })

  it('the step card’s year counts from TODAY too (the register’s Tier 0 *The Medicare step card dates its years on the plan clock…*): reopened two years in, 2028 is still ahead, unmoved; three years in, the card prints 2029’s income and the 2031 bill it meets, never a year already lived', () => {
    const stepAt = (since: number) => factOf(composeHealthSheet(healthncReadout(), draft({ ages: [61, 59] }), FRESH, undefined, since), 'step')!
    expect(stepAt(2).lines).toEqual(stepAt(0).lines)
    // 2029 (row 4, 66,138 → '66,100') under 2029's line: 2 × round1000(85,000 × 1.3224 × 1.0241⁴ = 123,638) ÷ 1.0241³ = 230,900 →
    // '230,900', so '164,800' of room; priced at the 2031 bill (V.E2 272.1 / V.E4 53.5: 81.2 × 272.1 over the 2026 standard premium = 108.89, so
    // 162.39 over 1.0241⁵ = 144.16/mo) × 12 = 1,730 → '1,700', × 2 = 3,460 → '3,500'; one enrolled at the 2031 bill (row 6).
    expect(stepAt(3).lines).toEqual([slots.irmaaStepNext(2029, '230,900', '66,100', '164,800', '1,700', '3,500', false, 2031)])
    expect(stepAt(3).lines.join(' ')).not.toContain('2028')
  })

  it('the basis clause carries no figure, no percentage, no arrow (the register’s negatives — a rate is the casino tell the calm lane hunts) and wears a catalog hedge', () => {
    // The irmaaStep* family is hedge-swept, not numeral-swept, so "about 3% a year" would pass every
    // universal gate — this arm is the only thing that reds it (a 2026-09-24 mutant survived without it).
    expect(copy.irmaaStepEraTrendNote).not.toMatch(/[\d%→↑↓]/)
    expect(copy.irmaaStepEraTrendNote).toMatch(/\b(likely|tends?|often|usually|could|may|might)\b/)
    // It renders on the era-loud arm only, after the on-ramp line (both figures in view).
    const f = medicareFact(twoFigure({}, {}))
    expect(f.lines[3]).toBe(copy.irmaaStepEraTrendNote)
    expect(f.lines[2]).toMatch(/^Before that, /)
    // The ONE-figure cards' clause is the pair note's FIRST sentence, VERBATIM — the
    // pair's second clause ("…than the earlier years when only one of you is") is false on one figure — and it
    // keeps the same negatives: no figure, no percentage, no arrow, a catalog hedge.
    expect(copy.irmaaStepTrendNoteOne).toBe('Even in today’s dollars, each person’s Part B premium is likely to keep rising.')
    expect(copy.irmaaStepEraTrendNote.startsWith(copy.irmaaStepTrendNoteOne)).toBe(true)
    expect(copy.irmaaStepTrendNoteOne).not.toMatch(/[\d%→↑↓]/)
    expect(copy.irmaaStepTrendNoteOne).toMatch(/\b(likely|tends?|often|usually|could|may|might)\b/)
    // The era arm never wears it (it has the whole pair sentence), and neither clause appears twice on a card.
    expect(f.lines).not.toContain(copy.irmaaStepTrendNoteOne)
  })
})

// ─── the conversion tile counts the RUN's priced state ───────────────────────────────────────────
// The register's Tier 0 "The health sheet's "about 22¢ all told" leaves out the North Carolina tax the
// run itself charges": "all told — the tax on it, plus the discount lost" was federal + drag only, while
// the run charged NC on every converted dollar and the sheet's "Not counted here" list had dropped state
// tax. The figure moves; the words stay. Every expectation below is hand-derived (DND 012) from the
// statute rows — NC (S.L. 2026-41 § 44.1(a)): 3.99 % in 2026, 3.49 % in 2027–2029, over a $25,500 MFJ
// standard deduction (G.S. 105-153.5(a)(1); the price index is 1 in 2026); PA: 3.07 % flat, the
// conversion exempt once every member has reached 59½ (the engine's integer proxy: 60); FL: $0 — never
// read back from `stateIncomeTax` or the composer's own formula.
describe('the conversion tile counts the RUN’s priced state (the register’s Tier 0 "about 22¢ all told")', () => {
  /** The shared ACA fixture (the hand-derived 22¢ arm above): AGI 60,000 − 32,200 = 27,800 taxable
   *  → the 12 % band; MAGI 66,600 ÷ 21,150 = 3.15 × FPL → the flat 9.96 % band, PTC live on a $12,000
   *  benchmark (12,000 − 0.0996 × 66,600 = 5,367 > 0) → drag 9.96¢. Federal + drag = 21.96 → 22¢. */
  const anchorAt = (yearsFromNow: number, irmaaMagiP50 = 60_000): HealthReadout => ({
    byYear: [
      year({ yearsFromNow, acaPricedFraction: 1, acaNetPremiumP50: 9_950, acaMagiP50: 66_600, irmaaMagiP50, overCliffFraction: 0.31 }),
    ],
  })
  const cents = (view: ReturnType<typeof composeHealthSheet>) => factOf(view, 'conversion')

  it('NC: the 2026 anchor adds 3.99¢ — 12 + 9.96 + 3.99 = 25.95 → 26¢, figure AND sentence (the words unchanged, only the numeral moves)', () => {
    expect(cents(composeHealthSheet(anchorAt(1), draft(), FRESH, 'NC'))).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigCents(26),
      lines: [slots.shadowRateLine(26)],
    })
  })

  it('NC: the rate is read at the ANCHOR’s calendar year — a 2027 anchor adds the stepped-down 3.49¢: 12 + 17.85 + 3.49 = 33.34 → 33¢ on a plan built in 2027 (a 2026-rate read would say 34)', () => {
    // Since gap 6's U12 a 2027 anchor also reads 2027's marketplace frame: the 2026 HHS guidelines, F = $21,640. A plan built
    // in 2027 is in 2027's dollars, so it meets them as printed, and Rev. Proc. 2026-26's 2.0–2.5 × FPL row (6.78 → 8.66 %,
    // linear: (−0.74 + 3.76 × m ÷ F) % of m). At a MAGI of 53,000 (2.449 × F; 54,000 is 2.495 × F, one band) the drag
    // across the $1,000 probe is −0.0074 + 0.0376 × 107,000 ÷ F = 17.85¢, the PTC live on the $12,000 benchmark (4,667 at
    // 54,000). AGI 60,000 keeps the federal 12 % (Rev. Proc. 2026-35 as printed: 60,000 − 33,200 = 26,800, past the 10 % band's
    // 25,600). So 12 + 17.85 + 3.49 = 33.34 → 33, and a 2026 NC rate would add 3.99: 33.84 → 34
    // (the flat-band 66,600 fixture no longer splits them: 25.71 and 26.21 both read 26).
    const at2027 = (yearsFromNow: number): HealthReadout => ({
      byYear: [year({ yearsFromNow, acaPricedFraction: 1, acaNetPremiumP50: 9_950, acaMagiP50: 53_000, irmaaMagiP50: 60_000, overCliffFraction: 0.31 })],
    })
    expect(cents(composeHealthSheet(at2027(1), draft({ startYear: 2027 }), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(33))
    // …and through the yearsIn clock: a 2026 plan whose anchor is year 2 (calendar 2027). Its $53,000 is 2026's dollars, so F
    // is $21,640 ÷ 1.0241 ≈ 21,130.75 and the same MAGI sits in the 2.5–3.0 row (8.66 → 10.22 %: 2.508 × F, 54,000 is 2.556):
    // the drag is 0.0086 + 0.0312 × 107,000 ÷ F = 16.66¢, so 12 + 16.66 + 3.49 = 32.15 → 32 (a 2026 rate: 32.65 → 33).
    expect(cents(composeHealthSheet(at2027(2), draft(), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(32))
  })

  it('the discount at stake is figured on the benchmark’s price in the anchor’s own year, never today’s quote: 12 + 10.41 = 22¢', () => {
    // Both 60 in 2026, a $700 benchmark, the anchor 2029. By hand: 700 × 12 = 8,400, up the age curve from 59 (2.603) to 62
    // (2.873), each year's age on January 1, and by premium growth (703 ÷ 624 ÷ 1.0241 × 1.022² = 1.14903) ≈ 10,653. The household's share is 10.22% ×
    // 1.0094² = 10.413% of 82,000 ≈ 8,539 (3.88 of the poverty line, the flat band), so ≈ 2,110 of discount is left to
    // lose, at 10.41¢ a dollar. Today's 8,400 sits under the share: no discount, and the tile would read 12¢.
    const at2029: HealthReadout = {
      byYear: [year({ yearsFromNow: 4, acaPricedFraction: 1, acaNetPremiumP50: 9_950, acaMagiP50: 82_000, irmaaMagiP50: 60_000, overCliffFraction: 0.31 })],
    }
    expect(cents(composeHealthSheet(at2029, draft({ slcsp: 700 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(22))
  })

  it('NC: an AGI under NC’s standard deduction pays no NC tax on that dollar — 24,000 < 25,500 → +0: taxable 0 → the 10 % band, 10 + 9.96 = 19.96 → 20¢, priced or not', () => {
    const low = anchorAt(1, 24_000)
    expect(cents(composeHealthSheet(low, draft(), FRESH, undefined))?.figure).toBe(slots.healthFigCents(20))
    expect(cents(composeHealthSheet(low, draft(), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(20))
  })

  it('NC: the state base starts from AGI, never the federal TAXABLE figure — a 50,000 AGI is 17,800 federally taxable (the 10 % band, under NC’s $25,500 deduction) yet NC taxes 50,000 − 25,500: 10 + 9.96 + 3.99 = 23.95 → 24¢ (a taxable-figure base would say 20)', () => {
    expect(cents(composeHealthSheet(anchorAt(1, 50_000), draft(), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(24))
    expect(cents(composeHealthSheet(anchorAt(1, 50_000), draft(), FRESH, undefined))?.figure).toBe(slots.healthFigCents(20))
  })

  it('NC: the deduction EDGE, to the dollar — an AGI $500 under NC’s $25,500 deduction adds nothing on the next dollar (10 + 9.96 = 19.96 → 20¢; a coarse $1,000 probe would cross the edge and say 22), and the first dollar past it is taxed (+3.99: 23.95 → 24¢)', () => {
    expect(cents(composeHealthSheet(anchorAt(1, 25_000), draft(), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(20))
    expect(cents(composeHealthSheet(anchorAt(1, 25_500), draft(), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(24))
  })

  it('PA: both sides of the qualified-age gate — a member under 59½ at the anchor is TAXED (+3.07¢: 21.96 + 3.07 = 25.03 → 25¢); every member 60+ is exempt (22¢); the gate rides the anchor’s yearsIn clock; an unknown age is taxed (the conservative arm)', () => {
    // [61, 59] at a year-0 anchor: min 59 < 59½ → the conversion is PA-taxable.
    expect(cents(composeHealthSheet(anchorAt(1), draft({ ages: [61, 59] }), FRESH, 'PA'))?.figure).toBe(slots.healthFigCents(25))
    // [61, 60]: every member at the qualified age → exempt → the federal + drag figure.
    expect(cents(composeHealthSheet(anchorAt(1), draft({ ages: [61, 60] }), FRESH, 'PA'))?.figure).toBe(slots.healthFigCents(22))
    // [61, 59] at a year-1 anchor: the younger member is 60 THERE → exempt. Today's age would say taxed.
    expect(cents(composeHealthSheet(anchorAt(2), draft({ ages: [61, 59] }), FRESH, 'PA'))?.figure).toBe(slots.healthFigCents(22))
    // An unknown age never earns the exemption (the overstating direction — never the rosy one).
    const unknownAge = { ...draft(), people: [{ currentAge: 61 }, {}] }
    expect(cents(composeHealthSheet(anchorAt(1), unknownAge, FRESH, 'PA'))?.figure).toBe(slots.healthFigCents(25))
  })

  it('FL: a priced $0 state reads byte-identical to an unpriced household (22¢ — the constitutional $0 adds nothing)', () => {
    const fl = composeHealthSheet(anchorAt(1), draft(), FRESH, 'FL')
    expect(fl).toEqual(composeHealthSheet(anchorAt(1), draft(), FRESH, undefined))
    expect(cents(fl)?.figure).toBe(slots.healthFigCents(22))
  })

  it('the cents round ONCE, over the whole sum — a sliding-band drag makes a split rounding visible: 12 + 17.13 + 3.49 (NC 2027) = 32.62 → 33¢, where rounding federal + drag and the state apart says 29 + 3 = 32', () => {
    // Hand-derived (DND 012) from 2027's marketplace frame (gap 6's U12): Rev. Proc. 2026-26's 2.5–3.0 × FPL row
    // (8.66 → 10.22 %, linear) over the 2026 HHS guidelines, F = $21,640 as printed (the plan is built in 2027, so it is in
    // 2027's dollars). At a MAGI of m the contribution is (0.0086 + 0.0312 × m ÷ F) × m, so across the drag probe's $1,000
    // step 55,916 → 56,916 (2.584 → 2.630 × F, one band) it rises 0.0086 + 0.0312 × 112,832 ÷ F = 17.13¢ a dollar, the PTC
    // live on the $12,000 benchmark (5,160 at 56,916) and under the $86,560 limit. The AGI stays 60,000 (the 12 % band),
    // so the unpriced figure is 12 + 17.13 = 29.13 → 29¢. ($55,916 is the $54,600 this fixture typed in 2026's dollars,
    // × 1.0241: at a bare $54,600 the sum is 28.75 + 3.49 = 32.24, where both ways of rounding say 32.)
    const sliding: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, acaPricedFraction: 1, acaNetPremiumP50: 9_950, acaMagiP50: 55_916, irmaaMagiP50: 60_000, overCliffFraction: 0.31 }),
      ],
    }
    expect(cents(composeHealthSheet(sliding, draft({ startYear: 2027 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(29))
    expect(cents(composeHealthSheet(sliding, draft({ startYear: 2027 }), FRESH, 'NC'))?.figure).toBe(slots.healthFigCents(33))
  })

  it('UNPRICED: no priced state ⇒ the pre-change federal + drag figure, byte-identical (22¢ — the arm above this block pinned it before the state term existed); the state term is a literal 0, never a computed one', () => {
    expect(cents(composeHealthSheet(anchorAt(1), draft(), FRESH, undefined))).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigCents(22),
      lines: [slots.shadowRateLine(22)],
    })
    expect(Object.is(stateConversionMarginal({ state: undefined, filing: 'mfj', calendarYear: 2026, agi: 60_000, minLivingAge: 60, priceShift: 0, items: undefined }), 0)).toBe(true)
  })
})

// ─── the conversion tile prices the Social Security a converted dollar pulls into tax ────────────
// The register's Tier 0 "The health sheet's conversion tile prices the federal tax at the bare bracket
// rate — a household drawing Social Security before 65 reads "about 22¢ all told" where the run charges
// about 32¢". The run taxes the benefit through IRS Pub 915 Worksheet 1, so a converted dollar with
// provisional income in the 50 % / 85 % phase adds $0.50 / $0.85 of taxable benefit too. Every
// expectation below is hand-derived (DND 012) from the statute, never read back from `taxCore` or the
// composer: the §86 MFJ lines $32,000 / $44,000 (frozen — the price index is 1 in 2026); the 2026 MFJ
// brackets (10 % to $24,800, 12 % to $100,800, 22 % to $211,400) over the $32,200 standard deduction
// (+ $1,650 per 65+ filer); the OBBBA senior bonus, $6,000 per 65+ filer less 6 % of MAGI over
// $150,000, 2025–2028 only (Schedule 1-A). `slcsp: 0` isolates the federal term (no benchmark, no drag).
describe('the conversion tile prices the Social Security a converted dollar pulls into tax (the register’s Tier 0 "the bare bracket rate")', () => {
  /** One ACA-priced anchor year carrying an AGI, an ACA MAGI and the year's Social Security. */
  const withBenefit = (agi: number, acaMagi: number, ssBenefit: number): HealthReadout => ({
    byYear: [
      year({ yearsFromNow: 1, acaPricedFraction: 1, acaNetPremiumP50: 9_950, acaMagiP50: acaMagi, irmaaMagiP50: agi, ssBenefitP50: ssBenefit, overCliffFraction: 0.31 }),
    ],
  })
  const cents = (view: ReturnType<typeof composeHealthSheet>) => factOf(view, 'conversion')

  it('the 85 % phase (the register’s worked example): $40,000 of benefit over $40,000 of other income — provisional 60,000 → taxable benefit 6,000 + 0.85 × 16,000 = 19,600 → AGI 59,600, 27,400 taxable (12 %); one more dollar adds 1.85 taxable → 22.2¢, + the 9.96¢ drag (MAGI 80,000 = 3.78 × FPL, PTC live: 12,000 − 7,968 > 0) = 32.16 → 32¢, figure AND sentence (the bare bracket said 22)', () => {
    expect(cents(composeHealthSheet(withBenefit(59_600, 80_000, 40_000), draft({ ages: [62, 62] }), FRESH, undefined))).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigCents(32),
      lines: [slots.shadowRateLine(32)],
    })
    expect(federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 59_600, ssBenefit: 40_000, investmentIncome: 0, taxFreeInterest: 0, itemized: undefined, priceShift: 0 })).toBeCloseTo(0.222, 9)
  })

  it('an itemizing year reads its own deduction: $60,000 of medical costs on $100,000 deducts $52,500, and one more dollar of income takes 7.5¢ off it, so 12% of $1.075', () => {
    const itemized = { propertyTax: 0, stateTax: 0, homeInterest: 0, giving: 0, medical: 60_000 }
    expect(federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 100_000, ssBenefit: 0, investmentIncome: 0, taxFreeInterest: 0, itemized, priceShift: 0 })).toBeCloseTo(0.129, 9)
  })

  it('the 50 % phase, $500 under the 85 % line — $20,000 of benefit over $33,500: provisional 43,500 → taxable benefit min(10,000, 0.5 × 11,500) = 5,750 → AGI 39,250, 7,050 taxable (10 %); one more dollar adds 1.5 → 15¢ (the bare bracket said 10; a $1,000 probe would cross into the 85 % phase and say 17)', () => {
    expect(cents(composeHealthSheet(withBenefit(39_250, 53_500, 20_000), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(15))
    expect(federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 39_250, ssBenefit: 20_000, investmentIncome: 0, taxFreeInterest: 0, itemized: undefined, priceShift: 0 })).toBeCloseTo(0.15, 9)
  })

  it('past the 85 %-of-benefit cap the benefit adds nothing — $20,000 over $60,000: provisional 70,000 → min(0.85 × 20,000, 6,000 + 0.85 × 26,000) = 17,000, the cap → AGI 77,000, 44,800 taxable (12 %) → 12¢, the bare bracket (an "85 % phase ⇒ × 1.85" shortcut would say 22)', () => {
    expect(cents(composeHealthSheet(withBenefit(77_000, 80_000, 20_000), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(12))
  })

  it('a SHELTERED anchor keeps the tile’s convention — $30,000 over $20,000: provisional 35,000 → taxable benefit 1,500 → AGI 21,500, under the 32,200 deduction: the run charges no federal tax on the next dollar; the tile reads the first bracket, 10¢, as it always has (multiplying that rate by the live 1.5 slope would say 15)', () => {
    expect(cents(composeHealthSheet(withBenefit(21_500, 50_000, 30_000), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(10))
  })

  it('the senior bonus’s phase-out adds its slope with NO benefit — one 65+ filer at AGI 170,000 in 2026: the deduction 32,200 + 1,650 + (6,000 − 0.06 × 20,000) = 38,650 shrinks 6¢ per dollar → 131,350 taxable (22 %) × 1.06 = 23.32 → 23¢ (over the cliff, no drag); in 2029, past the bonus’s sunset, the bare 22¢', () => {
    const highAgi = withBenefit(170_000, 170_000, 0)
    expect(cents(composeHealthSheet(highAgi, draft({ ages: [66, 62] }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(23))
    expect(cents(composeHealthSheet(highAgi, draft({ ages: [66, 62], startYear: 2029 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(22))
  })

  it('incoherent medians never throw or read NaN — a $200,000 benefit whose own taxable floor (provisional 100,000 at zero other income → 6,000 + 0.85 × 56,000 = 53,600) exceeds the 40,000 AGI clamps the other income at 0, where the benefit is in the 85 % phase: 7,800 taxable (10 %) × 1.85 = 0.185', () => {
    expect(federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 40_000, ssBenefit: 200_000, investmentIncome: 0, taxFreeInterest: 0, itemized: undefined, priceShift: 0 })).toBeCloseTo(0.185, 9)
  })

  it('TAX-FREE INTEREST (the yearly yield build’s KTD13): it sits in §86’s provisional beside the other income, so the 50 % arm’s $20,000 benefit at AGI 39,250 with $10,000 of it reads the 85 % phase — 10 % × 1.85 = 18.5¢, where none reads 15¢', () => {
    // By hand (Pub 915 Worksheet 1, line 4 tax-exempt interest): other income O with O + taxable(O + 10,000) = 39,250 —
    // in the 85 % phase, O + 6,000 + 0.85 × (O + 10,000 + 10,000 − 44,000) = 39,250 → 1.85 O = 53,650 → O = 29,000;
    // provisional 49,000 > 44,000, taxable benefit 6,000 + 0.85 × 5,000 = 10,250 (under the 17,000 cap); AGI 39,250
    // (the interest is not in it), 7,050 taxable (10 %) → one more dollar adds 1.85 AGI dollars → 18.5¢.
    expect(federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 39_250, ssBenefit: 20_000, investmentIncome: 0, taxFreeInterest: 10_000, itemized: undefined, priceShift: 0 })).toBeCloseTo(0.185, 9)
  })

  it('the tile reads the anchor’s AGI median where tax-free interest rode, never the Medicare income (which holds the interest), and hands its tax-free median to the provisional; with none it reads the Medicare income as before', () => {
    const tile = (over: Partial<HealthReadoutYear>) =>
      cents(composeHealthSheet({ byYear: [year({ yearsFromNow: 1, acaPricedFraction: 1, acaNetPremiumP50: 9_950, overCliffFraction: 0, ...over })] }, draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))?.figure
    // (1) WHICH income: no benefit, AGI 52,000 and $10,000 of tax-free interest, so the Medicare income is 62,000. By
    // hand: 52,000 − 32,200 = 19,800 taxable, the 10 % band → 10¢; the Medicare income read as AGI would put 29,800 in
    // the 12 % band → 12¢.
    expect(tile({ acaMagiP50: 62_000, irmaaMagiP50: 62_000, agiP50: 52_000, taxFreeInterestP50: 10_000, ssBenefitP50: 0 })).toBe(slots.healthFigCents(10))
    // (2) The interest reaches the provisional: the arm above's AGI 39,250, a $20,000 benefit and $10,000 of interest —
    // the 85 % phase (18.5¢, the producer's figure) where the same AGI with no interest reads the 50 % phase (15¢).
    const withInterest = federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 39_250, ssBenefit: 20_000, investmentIncome: 0, taxFreeInterest: 10_000, itemized: undefined, priceShift: 0 })
    expect(withInterest).toBeCloseTo(0.185, 9)
    expect(tile({ acaMagiP50: 59_000, irmaaMagiP50: 49_250, agiP50: 39_250, taxFreeInterestP50: 10_000, ssBenefitP50: 20_000 })).toBe(
      slots.healthFigCents(Math.round(withInterest * 100)),
    )
    // No tax-free interest rode (no AGI median on the wire): the Medicare income IS the AGI, read as before (15¢).
    expect(cents(composeHealthSheet(withBenefit(39_250, 53_500, 20_000), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))?.figure).toBe(slots.healthFigCents(15))
  })

  it('NO BENEFIT ⇒ the bare bracket, byte-identical: both slopes add an exact 0 (12 % at AGI 60,000 — Object.is, never a near-equal), and the household above every one of these arms still reads 22¢', () => {
    expect(Object.is(federalConversionMarginal({ filing: 'mfj', calendarYear: 2026, count65: 0, agi: 60_000, ssBenefit: 0, investmentIncome: 0, taxFreeInterest: 0, itemized: undefined, priceShift: 0 }), 0.12)).toBe(true)
    expect(cents(composeHealthSheet(withBenefit(60_000, 66_600, 0), draft(), FRESH, undefined))?.figure).toBe(slots.healthFigCents(22))
  })
})

describe('the conversion tile counts the 3.8% surtax a converted dollar adds (the surtax build’s U4, AE9)', () => {
  // By hand (Pub 915 and Form 8960, never the engine's formulas), 2026, joint, nobody 65: $200,000 of benefit over
  // $120,000 of other income — provisional 220,000 → taxable benefit 0.85 × (220,000 − 44,000) + 6,000 = 155,600,
  // under the 0.85 × 200,000 = 170,000 cap (the 85% phase) → AGI 275,600; 243,400 taxable past the 32,200
  // deduction (24%: 211,400–403,550). One more dollar adds 1.85 AGI dollars → 0.24 × 1.85 = 44.4¢. The line is the
  // statute's $250,000 in 2026 (the price index's anchor), so the income past it is 25,600.
  const AGI = 275_600
  const BENEFIT = 200_000
  const at = (investmentIncome: number) => ({ filing: 'mfj' as const, calendarYear: 2026, count65: 0, agi: AGI, ssBenefit: BENEFIT, investmentIncome, taxFreeInterest: 0, itemized: undefined, priceShift: 0 as const })
  const withIncome = (investmentIncomeP50: number | undefined): HealthReadout => ({
    byYear: [
      year({
        yearsFromNow: 1, acaPricedFraction: 1, acaNetPremiumP50: 15_000, acaMagiP50: AGI + (BENEFIT - 155_600), irmaaMagiP50: AGI, ssBenefitP50: BENEFIT, overCliffFraction: 1,
        ...(investmentIncomeP50 === undefined ? {} : { investmentIncomeP50 }),
      }),
    ],
  })
  const conversion = (view: ReturnType<typeof composeHealthSheet>) => factOf(view, 'conversion')?.figure

  it('the income past the line is the smaller side ($25,600 under $50,000 of investment income): the tile adds 3.8¢ on each of the 1.85 AGI dollars, 0.038 × 1.85 = 7.03¢ → 51.43¢, 51¢ on the tile where it read 44¢', () => {
    expect(federalConversionMarginal(at(0))).toBeCloseTo(0.444, 9)
    expect(federalConversionMarginal(at(50_000)) - federalConversionMarginal(at(0))).toBeCloseTo(0.038 * 1.85, 9)
    expect(conversion(composeHealthSheet(withIncome(undefined), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))).toBe(slots.healthFigCents(44))
    expect(conversion(composeHealthSheet(withIncome(50_000), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))).toBe(slots.healthFigCents(51))
  })

  it('investment income the smaller side ($10,000 under the $25,600 past the line): the surtax is already all of it, so the dollar adds nothing — the figure is the surtax-free one bit for bit', () => {
    expect(Object.is(federalConversionMarginal(at(10_000)), federalConversionMarginal(at(0)))).toBe(true)
    expect(conversion(composeHealthSheet(withIncome(10_000), draft({ ages: [62, 62], slcsp: 0 }), FRESH, undefined))).toBe(slots.healthFigCents(44))
  })

  it('under the line the surtax adds nothing however much investment income there is: the 85% phase arm (AGI 59,600) reads its 22.2¢ bit for bit with $90,000 of it', () => {
    const under = { filing: 'mfj' as const, calendarYear: 2026, count65: 0, agi: 59_600, ssBenefit: 40_000, taxFreeInterest: 0, itemized: undefined, priceShift: 0 as const }
    expect(Object.is(federalConversionMarginal({ ...under, investmentIncome: 90_000 }), federalConversionMarginal({ ...under, investmentIncome: 0 }))).toBe(true)
  })
})

describe('showMedicarePricedNote — the route-aware priced-Medicare disclosure seam (insight 080)', () => {
  it('shows the priced-in disclosure exactly when the run PRICED Medicare AND no Healthcare door is reached', () => {
    // Priced + no door (the all-65+ household, spine or date route): its ONLY Medicare surface.
    expect(showMedicarePricedNote({ medicarePriced: true, reachesHealthDoor: false })).toBe(true)
    // Priced + a door (the ACA-priced household): Retirement → Health Care carries the affirmation, the residual and
    // its own omissions list (healthCareView.ts, since RC10) — no verdict duplicate.
    expect(showMedicarePricedNote({ medicarePriced: true, reachesHealthDoor: true })).toBe(false)
    // Not priced ⇒ nothing to affirm (both door arms).
    expect(showMedicarePricedNote({ medicarePriced: false, reachesHealthDoor: false })).toBe(false)
    expect(showMedicarePricedNote({ medicarePriced: false, reachesHealthDoor: true })).toBe(false)
  })

  it('is STRUCTURALLY age-free — the seam takes PRICING FACTS, so no age can re-key it (the insight-080 fix)', () => {
    // The age-mutation witness is TYPE-LEVEL: there is no `people[]`/age parameter to mutate. Passing
    // one is a compile error (excess-property check) — the predecessor `medicareUnpriced(people)`
    // keyed off exactly this and silently lied once dateSearch became a second producer of the flag.
    // @ts-expect-error — an age/people[] input is UNREPRESENTABLE on the pricing-fact seam
    showMedicarePricedNote({ medicarePriced: true, reachesHealthDoor: false, people: [{ currentAge: 40 }] })
    // Behavioral arm: the decision depends ONLY on the pricing facts — identical for every household
    // that shares them, whatever the ages behind the run.
    expect(showMedicarePricedNote({ medicarePriced: true, reachesHealthDoor: false })).toBe(true)
  })
})

// ===========================================================================
// composeMedicareExtrasTypicalNote — the F5 population-A HERO appendix (the
// extras ultramode review's one confirmed finding, 2026-07-12: the door half
// had end-to-end proof, the hero composer's arm selection had none). The live
// producer chain is transitively pinned by the fit gate (?vault=stale's
// row-gap 2px holds only under :has(.cs-medicare-residual--typical), stamped
// off this composer's output) — these arms pin the SELECTION logic itself.
// ===========================================================================
describe('composeMedicareExtrasTypicalNote — the hero on-typical appendix (F5, population A)', () => {
  const person = (
    who: string,
    provenance: 'entered' | 'affirmed-zero' | 'typical',
    monthly: number,
  ) => ({ who, provenance, monthly })

  it('a NULL view (no Medicare-bearing overlay) makes NO claim', () => {
    expect(composeMedicareExtrasTypicalNote(null)).toBeUndefined()
  })

  it('an entered/affirmed household needs NO typical caveat', () => {
    expect(
      composeMedicareExtrasTypicalNote([person('Pat', 'entered', 220), person('Sam', 'affirmed-zero', 0)]),
    ).toBeUndefined()
  })

  it('ONE on-typical person is named — and it is the TYPICAL person, never positionally person 1', () => {
    // The who-correctness trap: person 2 rides the typical, person 1 entered — the sentence
    // must name Sam with Sam's OWN figure (typicals[0] AFTER the filter, not view[0]).
    expect(
      composeMedicareExtrasTypicalNote([person('Pat', 'entered', 220), person('Sam', 'typical', 187)]),
    ).toBe(slots.medicareExtrasTypicalOne('Sam', '187'))
  })

  it('BOTH on-typical collapses to ONE sentence (the triple-note anaphora lesson, U13)', () => {
    expect(
      composeMedicareExtrasTypicalNote([person('Pat', 'typical', 203), person('Sam', 'typical', 203)]),
    ).toBe(slots.medicareExtrasTypicalBoth('203'))
  })

  it('the figure rides the humane thousands format (1250 → "1,250")', () => {
    expect(
      composeMedicareExtrasTypicalNote([person('Pat', 'typical', 1_250)]),
    ).toBe(slots.medicareExtrasTypicalOne('Pat', '1,250'))
  })
})

// ===========================================================================
// The extra-coverage sentence's two homes (it said the premiums were held flat until 2026-12-19). The engine grows the
// extras each year, and the sentence says that growth is an estimate. The all-65+ verdict says so in
// `verdictResidualTail`; since Act 6 · RC10 Retirement → Health Care prints that residual for every household it charts
// (`healthCareView.test.ts` pins it there), in place of the old sheet's own line. The words stay one.
// ===========================================================================
describe('the extra-coverage growth sentence (F5)', () => {
  it('the words are HIS, lifted from the verdict tail — the two homes can never diverge (drift-pin)', () => {
    expect(copy.verdictResidualTail).toBe(`. ${copy.medicareExtrasSheetHeldFlat}`)
  })
})

/**
 * THE ESTIMATE LINE (the yearly yield build's KTD11, AE15): the marketplace fact in both its arms (the room under the
 * cliff, the over-cliff reading) and the Medicare step card carry it where an entered brokerage account rests on the
 * estimated yield; no other fact does, and none carries it where there is no such account. Since the U6 fix round (M10) a
 * typed account keeps a source line in the same place, naming its forms.
 */
describe('the estimate line on the readouts that measure the room to a line (KTD11, AE15)', () => {
  const health = DEV_SEEDS.health
  const flags = yieldEstimateFlags(health, false)
  const typed = {
    ...health,
    enteredAccounts: health.enteredAccounts.map((a) =>
      a.kind === 'brokerage'
        ? { ...a, yieldForm: { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 400_000 } }
        : a,
    ),
  }
  const room: HealthReadout = { byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 12_000, acaMagiP50: 66_600, irmaaMagiP50: 60_000, overCliffFraction: 0.31 })] }
  const over: HealthReadout = { byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 20_000, acaMagiP50: 90_000, irmaaMagiP50: 85_000, overCliffFraction: 0.62 })] }
  const step: HealthReadout = { byYear: [year({ yearsFromNow: 1, medicareBaseP50: 4_900, medicareEnrolledP50: 2, irmaaMagiP50: 150_000 })] }

  it('[non-vacuity] the health seed’s brokerage account rests on the estimate, and the three fixtures draw their facts', () => {
    expect(flags.length).toBe(1)
    expect(factOf(composeHealthSheet(room, draft(), FRESH, undefined), 'discount')?.figure).toBeDefined()
    expect(factOf(composeHealthSheet(over, draft(), FRESH, undefined), 'discount')?.figure).toBe(slots.healthFigPast('5,400'))
    expect(factOf(composeHealthSheet(step, draft({ ages: [66, 66] }), FRESH, undefined), 'step')).toBeDefined()
  })

  it('the room arm, the over-cliff arm and the step card each carry the line; every other fact and the status line are unchanged', () => {
    for (const [readout, ages, id] of [[room, [60, 60], 'discount'], [over, [60, 60], 'discount'], [step, [66, 66], 'step']] as const) {
      const sheet = composeHealthSheet(readout, draft({ ages }), FRESH, undefined)
      const flagged = withYieldEstimate(sheet, flags)
      expect(factOf(flagged, id)).toEqual({ ...factOf(sheet, id), estimate: flags })
      expect(flagged.statusLine).toBe(sheet.statusLine)
      for (const f of flagged.facts.filter((x) => x.id !== id)) expect(f, f.id).toEqual(factOf(sheet, f.id))
    }
  })

  it('a household whose brokerage account is typed keeps a source line in the same facts (M10), naming its forms; one with none gets no line', () => {
    const typedFlags = yieldEstimateFlags(typed, false)
    expect(typedFlags.map((f) => [f.source, f.add?.link])).toEqual([['typed', copy.yieldTypedChange]])
    expect(typedFlags[0]!.line).toMatch(/^This counts the 2025 1099 forms of \S+ brokerage account\. That’s about \$[\d,]+ a year in interest and dividends at today’s balance\.$/)
    for (const [readout, ages, id] of [[room, [60, 60], 'discount'], [over, [60, 60], 'discount'], [step, [66, 66], 'step']] as const) {
      const sheet = composeHealthSheet(readout, draft({ ages }), FRESH, undefined)
      expect(factOf(withYieldEstimate(sheet, typedFlags), id)).toEqual({ ...factOf(sheet, id), estimate: typedFlags })
    }
    expect(yieldEstimateFlags({ ...health, enteredAccounts: health.enteredAccounts.filter((a) => a.kind !== 'brokerage') }, false)).toEqual([])
    const sheet = composeHealthSheet(room, draft(), FRESH, undefined)
    expect(withYieldEstimate(sheet, [])).toBe(sheet)
  })
})

/** THE CONVERSION THAT TAKES ITS YEAR PAST THE LINE (the Tier 0 26¢ entry's 2026-12-03 bullet; the yearly yield build's U6
 *  card, M1 and M17). Every figure below is the fixture's own arithmetic, never the composer's: the planned year pays
 *  $5,400 of tax and the full $20,000 premium on $90,000 of income; the run without its $20,000 conversion pays $2,400 and
 *  $9,700 on $65,000 (under the $84,600 line), so the conversion costs $3,000 + $10,300 = $13,300 that year. */
describe('the conversion tile past the line (M1)', () => {
  const past = (over: Partial<HealthReadoutYear> = {}): HealthReadout => ({
    byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 20_000, acaMagiP50: 90_000, irmaaMagiP50: 85_000, overCliffFraction: 1, taxPaidP50: 5_400, conversionP50: 20_000, ...over })],
  })
  const without = (over: Partial<HealthReadoutYear> = {}): HealthReadout => ({
    byYear: [year({ acaPricedFraction: 1, acaNetPremiumP50: 9_700, acaMagiP50: 65_000, irmaaMagiP50: 60_000, overCliffFraction: 0, taxPaidP50: 2_400, conversionP50: 0, ...over })],
  })
  const tile = (readout: HealthReadout, counter: ConversionCounter) => factOf(composeHealthSheet(readout, draft(), FRESH, undefined, 0, counter), 'conversion')
  // The tax alone on the fixture's anchor: AGI 85,000 − 32,200 = 52,800 taxable, the 12 % band, no benefit, no surtax.
  const taxOnly = { id: 'conversion', eyebrow: copy.healthFactConversion, figure: slots.healthFigCents(12), lines: [slots.shadowRateTaxOnly(12)] }

  it('the household’s own conversion takes the year past the line: the conversion priced as a block, in dollars, with its year', () => {
    expect(tile(past(), { kind: 'ready', readout: without() })).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigBlock('13,300', '20,000'),
      lines: [slots.shadowRateBlock('20,000', 2026, '13,300', '3,000', '10,300')],
    })
  })

  it('past the line without its conversion too: the measured tax, in words that say no discount is left to lose; with no conversion that year, the tax alone; never "plus the discount lost"', () => {
    // The run measures 5,400 − 2,400 = 3,000 of tax and no discount (the full price both ways): the block, never a ¢ figure
    // (the U8 review's round 2: the per-dollar figure is the anchor's next dollar, never a price on what the run measured).
    // Past the line without the conversion in every future too (10 of 10): round 2's fixture left the run's count at 0
    // beside a middle future past the line, which only its middle-future rule could read as past anyway; the past-anyway
    // words now need the run's own count at 10 of 10 (the round-3 harm gate).
    const v = tile(past(), { kind: 'ready', readout: without({ acaMagiP50: 85_000, acaNetPremiumP50: 20_000, overCliffFraction: 1 }) })
    expect(v).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigBlock('3,000', '20,000'),
      lines: [slots.shadowRateBlockNone('20,000', 'in 2026', false, '3,000', '3,000', null, undefined, true)],
    })
    expect(v?.lines).toEqual([
      `${INTRO} Your plan converts about $20,000 in 2026. In the middle future, that year is over the discount’s limit even without its conversion. So there’s no discount left to lose. That conversion could mean about $3,000 more income tax.`,
    ])
    expect(tile(past({ conversionP50: 0 }), { kind: 'none' })).toEqual(taxOnly)
  })

  it('while the second run works, or where it could not be had, words and no figure: never the marginal reading the block replaces (fail closed)', () => {
    expect(tile(past(), { kind: 'working' })).toEqual({ id: 'conversion', eyebrow: copy.healthFactConversion, lines: [slots.healthConversionWorking(2026)] })
    const unworked = { id: 'conversion', eyebrow: copy.healthFactConversion, lines: [slots.healthConversionUnworked(2026)] }
    expect(tile(past(), { kind: 'failed' })).toEqual(unworked)
    expect(tile(past(), { kind: 'none' })).toEqual(unworked)
    expect(tile(past(), { kind: 'ready', readout: undefined })).toEqual(unworked)
    expect(tile(past(), { kind: 'ready', readout: { byYear: [] } })).toEqual(unworked)
    // A second run that still converts as much (it took nothing out) prices nothing.
    expect(tile(past(), { kind: 'ready', readout: without({ conversionP50: 20_000 }) })).toEqual(unworked)
  })

  it('under the line the marginal tile is unchanged: the drag is right inside the room, whatever the counter holds', () => {
    const under = past({ acaMagiP50: 66_600, acaNetPremiumP50: 12_000 })
    expect(tile(under, { kind: 'none' })?.lines).toEqual(tile(under, { kind: 'ready', readout: without() })?.lines)
    expect(tile(under, { kind: 'none' })?.lines[0]).toContain('plus the discount you lose')
  })

  it('the coverage line says "the full price" where the middle path is past the line (M17), and "after the discount" under it', () => {
    expect(factOf(composeHealthSheet(past(), draft(), FRESH, undefined), 'coverage')?.lines).toEqual([slots.acaCostNetFull('20,000', 2026)])
    expect(factOf(composeHealthSheet(without(), draft(), FRESH, undefined), 'coverage')?.lines).toEqual([slots.acaCostNet('9,700', 2026)])
    // His sit-down's note 26: where the plan's price is B9's own, the page says so, and never that he entered it.
    const picked = { ...draft(), retirementState: 'NC' as const, people: [{ currentAge: 60 }, { currentAge: 60 }], health: { marketplaceArea: '37119' } }
    expect(factOf(composeHealthSheet(without(), picked, FRESH, undefined), 'coverage')?.lines).toEqual([slots.acaCostNet('9,700', 2026), 'That cost starts from B9’s price for Mecklenburg County.'])
  })

  it('the printed parts always add to the printed total: each part is rounded to the $100 grain before it is summed', () => {
    // 2,940 + 10,340 = 13,280 would print ~$13,300 beside parts of ~$2,900 and ~$10,300.
    expect(tile(past({ taxPaidP50: 5_340, acaNetPremiumP50: 20_040 }), { kind: 'ready', readout: without() })).toEqual({
      id: 'conversion',
      eyebrow: copy.healthFactConversion,
      figure: slots.healthFigBlock('13,200', '20,000'),
      lines: [slots.shadowRateBlock('20,000', 2026, '13,200', '2,900', '10,300')],
    })
  })

  // THE PLAN CONVERTS IN MORE THAN ONE MARKETPLACE YEAR (the U6 re-walk, b9-7): `health` converts $20,000 a year in 2026 to
  // 2029, each year past the line with its conversion and under without them; the one-year block priced 2026's alone. Its
  // review (F1, F2): the run is owed wherever ANY marketplace conversion year sits past the line, not the anchor alone.
  /** Four marketplace years converting $20,000 each, past the line with the conversions (the full price rising $500 a year). */
  const fourWith = (over: (t: number) => Partial<HealthReadoutYear> = () => ({})): HealthReadout => ({
    byYear: [0, 1, 2, 3].map((t) =>
      year({ yearsFromNow: t + 1, acaPricedFraction: 1, acaNetPremiumP50: 20_000 + 500 * t, acaMagiP50: 90_000, irmaaMagiP50: 85_000, overCliffFraction: 1, taxPaidP50: 5_400, conversionP50: 20_000, ...over(t) }),
    ),
  })
  /** The same four years with every conversion taken out: under the line, the discount back. */
  const fourWithout = (over: (t: number) => Partial<HealthReadoutYear> = () => ({})): HealthReadout => ({
    byYear: [0, 1, 2, 3].map((t) =>
      year({ yearsFromNow: t + 1, acaPricedFraction: 1, acaNetPremiumP50: 9_700, acaMagiP50: 65_000, irmaaMagiP50: 60_000, overCliffFraction: 0, taxPaidP50: 2_400, conversionP50: 0, ...over(t) }),
    ),
  })
  const fact = (...lines: string[]) => ({ id: 'conversion', eyebrow: copy.healthFactConversion, lines })
  const block = (cost: string, converted: string, ...lines: string[]) => ({ ...fact(...lines), figure: slots.healthFigBlock(cost, converted) })
  /** A later year under the line with its conversion: its discount part is the drag inside the room (10,700 − 9,700). */
  const under = { acaMagiP50: 80_000, acaNetPremiumP50: 10_700, overCliffFraction: 0 }

  it('every year’s conversion takes that year past the line: the four years priced together, the first year’s share kept', () => {
    // Each year 3,000 of tax; discounts 10,300 + 10,800 + 11,300 + 11,800 = 44,200; 56,200 on 80,000 converted.
    expect(tile(fourWith(), { kind: 'ready', readout: fourWithout() })).toEqual(
      block('56,200', '80,000', slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '56,200', '12,000', '44,200', 2026, '13,300')),
    )
  })

  it('a crossing year that crosses in fewer than 9.5 of 10 futures adds the odds line; at 9.5 or more it does not', () => {
    const shaky = fourWith((t) => (t > 0 ? { overCliffFraction: 0.6 } : {}))
    expect(tile(shaky, { kind: 'ready', readout: fourWithout() })?.lines).toEqual([
      slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '56,200', '12,000', '44,200', 2026, '13,300'),
      slots.healthConversionCrossOdds(true),
    ])
    expect(tile(fourWith((t) => ({ overCliffFraction: t > 0 ? 0.95 : 1 })), { kind: 'ready', readout: fourWithout() })?.lines, '9.5 of 10 rounds to 10').toHaveLength(1)
    expect(tile(past({ overCliffFraction: 0.7 }), { kind: 'ready', readout: without() })?.lines, 'one year').toEqual([
      slots.shadowRateBlock('20,000', 2026, '13,300', '3,000', '10,300'),
      slots.healthConversionCrossOdds(false),
    ])
  })

  it('only some years’ conversions cross: the same sum, the crossing years named, never "each year’s whole discount"', () => {
    // 2029 under the line with its conversion: discounts 10,300 + 10,800 + 11,300 + 1,000 = 33,400; 45,400.
    expect(tile(fourWith((t) => (t === 3 ? under : {})), { kind: 'ready', readout: fourWithout() })).toEqual(
      block('45,400', '80,000', slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2026 to 2028', false, '45,400', '12,000', '33,400')),
    )
    // Only 2026 crosses: discounts 10,300 + 1,000 × 3 = 13,300; 25,300.
    expect(tile(fourWith((t) => (t > 0 ? under : {})), { kind: 'ready', readout: fourWithout() })).toEqual(
      block('25,300', '80,000', slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2026', true, '25,300', '12,000', '13,300')),
    )
    // 2028 past the line even without its conversion (no discount to lose): the crossing years 2026, 2027 and 2029.
    expect(tile(fourWith(), { kind: 'ready', readout: fourWithout((t) => (t === 2 ? { acaMagiP50: 86_000, acaNetPremiumP50: 21_000 } : {})) })).toEqual(
      block('44,900', '80,000', slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2026, 2027 and 2029', false, '44,900', '12,000', '32,900')),
    )
  })

  it('the first year past the line without its conversion, the later years crossing: those years priced, never the tax-alone tile (the review’s F1)', () => {
    // 2026 past either way (its discount part 0); 10,800 + 11,300 + 11,800 = 33,900; 45,900.
    const firstPastAnyway = fourWithout((t) => (t === 0 ? { acaMagiP50: 85_000, acaNetPremiumP50: 20_000 } : {}))
    expect(tile(fourWith(), { kind: 'ready', readout: firstPastAnyway })).toEqual(
      block('45,900', '80,000', slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2027 to 2029', false, '45,900', '12,000', '33,900')),
    )
  })

  it('conversions that start a year after the anchor, crossing: the block, never the marginal tile (the review’s F2)', () => {
    const lateStart = fourWith((t) => (t === 0 ? { conversionP50: 0, acaMagiP50: 66_600, acaNetPremiumP50: 12_000, overCliffFraction: 0 } : {}))
    // 2027 to 2029: 9,000 of tax; 10,800 + 11,300 + 11,800 = 33,900; 42,900 on 60,000; 2027 alone 13,800.
    expect(tile(lateStart, { kind: 'ready', readout: fourWithout() })).toEqual(
      block('42,900', '60,000', slots.shadowRateBlockYears('60,000', 'from 2027 to 2029', '42,900', '9,000', '33,900', 2027, '13,800')),
    )
    expect(tile(lateStart, { kind: 'working' })).toEqual(fact(slots.healthConversionWorkingYears('from 2027 to 2029')))
  })

  it('every year past the line even without its conversion: the measured tax in the past-anyway words, never the per-dollar figure; a measured discount is named, never said away', () => {
    // The full price both ways in each year (no discount to lose): 3,000 of tax a year, 12,000 on 80,000. Past the line in
    // every future without the conversions too (round 2's fixture left the run's count at 0 beside a middle future past
    // the line; the past-anyway words now need it at 10 of 10, the round-3 harm gate).
    const fullPrice = fourWithout((t) => ({ acaMagiP50: 86_000, acaNetPremiumP50: 20_000 + 500 * t, overCliffFraction: 1 }))
    expect(tile(fourWith(), { kind: 'ready', readout: fullPrice })).toEqual(
      block('12,000', '80,000', slots.shadowRateBlockNone('80,000', 'from 2026 to 2029', true, '12,000', '12,000', null, undefined, true)),
    )
    // Each year past the line both ways in every future, but the run measures a premium difference (0 + 500 + 1,000 +
    // 1,500): the discount part named, and never "no discount left to lose" beside it (the count at 10 of 10, so only the
    // measured discount keeps the past-anyway words off).
    const v = tile(fourWith(), { kind: 'ready', readout: fourWithout(() => ({ acaMagiP50: 86_000, acaNetPremiumP50: 20_000, overCliffFraction: 1 })) })
    expect(v).toEqual(block('15,000', '80,000', slots.shadowRateBlockNone('80,000', 'from 2026 to 2029', true, '15,000', '12,000', '3,000')))
    expect(v?.lines.join(' ')).not.toMatch(/no discount left to lose/)
  })

  // THE U8 REVIEW (the yearly yield build's whole-file review): an anchor past the line ON ITS OWN, the plan's later
  // conversions under it, read "no discount left to lose" at the anchor's drag-free 12¢ while each of those years lost
  // about 10¢ a dollar; and the block left out the Medicare income surcharge its own conversions raise two years on.
  /** 2026 past the line either way (a one-time income: $130,000 of ACA income with, $112,000 without), converting `first`
   *  ($15,000, or none); 2027 to 2029 converting $15,000 each UNDER the line ($80,000 with, $62,000 without). Each year's
   *  conversion adds $2,400 of tax; under the line it loses $1,800 of discount (11,500 − 9,700), past it none. */
  const spikeWith = (first = 15_000, over: (t: number) => Partial<HealthReadoutYear> = () => ({})): HealthReadout => ({
    byYear: [0, 1, 2, 3].map((t) =>
      year({
        yearsFromNow: t + 1,
        acaPricedFraction: 1,
        ...(t === 0
          ? { acaMagiP50: 130_000, irmaaMagiP50: 125_000, acaNetPremiumP50: 20_000, overCliffFraction: 1, taxPaidP50: 20_000, conversionP50: first }
          : { acaMagiP50: 80_000, irmaaMagiP50: 75_000, acaNetPremiumP50: 11_500, overCliffFraction: 0, taxPaidP50: 7_000, conversionP50: 15_000 }),
        ...over(t),
      }),
    ),
  })
  /** The same four years with the conversions taken out (2026's row is unread where 2026 converts nothing). */
  const spikeWithout = (): HealthReadout => ({
    byYear: [0, 1, 2, 3].map((t) =>
      year({
        yearsFromNow: t + 1,
        acaPricedFraction: 1,
        ...(t === 0
          ? { acaMagiP50: 112_000, irmaaMagiP50: 107_000, acaNetPremiumP50: 20_000, overCliffFraction: 1, taxPaidP50: 17_600 }
          : { acaMagiP50: 62_000, irmaaMagiP50: 57_000, acaNetPremiumP50: 9_700, overCliffFraction: 0, taxPaidP50: 4_600 }),
      }),
    ),
  })
  /** `r` carried on to row `through` (the later rows off the marketplace, converting nothing), with each listed row's
   *  Medicare income surcharge set (row → dollars a year). */
  const billedOn = (r: HealthReadout, bills: Readonly<Record<number, number>>, through: number): HealthReadout => ({
    byYear: Array.from({ length: through }, (_, i) => {
      const row = r.byYear.find((y) => y.yearsFromNow === i + 1) ?? year({ yearsFromNow: i + 1 })
      return { ...row, irmaaSurchargeP50: bills[i + 1] ?? row.irmaaSurchargeP50 }
    }),
  })
  const INTRO = 'A Roth conversion counts as income, and more income means a smaller marketplace discount.'

  it('the anchor past the line either way, the later conversions under it: the measured sum in the no-crossing words, never the tax-alone tile', () => {
    // Tax 2,400 × 4 = 9,600; discount 0 + 1,800 × 3 = 5,400; 15,000 on 60,000.
    const v = tile(spikeWith(), { kind: 'ready', readout: spikeWithout() })
    expect(v).toEqual(block('15,000', '60,000', slots.shadowRateBlockNone('60,000', 'from 2026 to 2029', true, '15,000', '9,600', '5,400')))
    // The words as a reader meets them (a slot-built expectation cannot catch a reworded slot).
    expect(v?.lines).toEqual([
      `${INTRO} Your plan converts about $60,000 in all from 2026 to 2029. In the middle future, none of those conversions takes its year over the discount’s limit. Those conversions could cost about $15,000 in all. That’s about $9,600 more income tax and about $5,400 of lost discount.`,
    ])
    expect(v?.lines.join(' ')).not.toMatch(/no discount left to lose|would stay under/)
  })

  it('the anchor past the line with no conversion, the conversions from 2027 under it: the run is owed now, and the block prices them', () => {
    const late = spikeWith(0)
    // 2027 to 2029: tax 7,200; discount 5,400; 12,600 on 45,000.
    expect(tile(late, { kind: 'ready', readout: spikeWithout() })).toEqual(
      block('12,600', '45,000', slots.shadowRateBlockNone('45,000', 'from 2027 to 2029', true, '12,600', '7,200', '5,400')),
    )
    // Owed, so never the per-dollar figure while it works or where it could not be had (fail closed).
    expect(tile(late, { kind: 'working' })).toEqual(fact(slots.healthConversionWorkingYears('from 2027 to 2029')))
    expect(tile(late, { kind: 'none' })).toEqual(fact(slots.healthConversionUnworkedYears('from 2027 to 2029')))
    // Conversions too small to cost $100 in all ($10 of tax and $10 of discount a year): nothing priced, the could-not words.
    const tiny = spikeWith(0, (t) => (t > 0 ? { conversionP50: 100, acaMagiP50: 62_100, taxPaidP50: 4_610, acaNetPremiumP50: 9_710 } : {}))
    expect(tile(tiny, { kind: 'ready', readout: spikeWithout() })).toEqual(fact(slots.healthConversionUnworkedYears('from 2027 to 2029')))
    // One conversion year: the one-year words.
    const one: HealthReadout = { byYear: late.byYear.slice(0, 2) }
    const v = tile(one, { kind: 'ready', readout: { byYear: spikeWithout().byYear.slice(0, 2) } })
    expect(v).toEqual(block('4,200', '15,000', slots.shadowRateBlockNone('15,000', 'in 2027', false, '4,200', '2,400', '1,800')))
    expect(v?.lines).toEqual([
      `${INTRO} Your plan converts about $15,000 in 2027. In the middle future, that conversion doesn’t take the year over the discount’s limit. That conversion could cost about $4,200 in all. That’s about $2,400 more income tax and about $1,800 of lost discount.`,
    ])
  })

  /** 2026 under the line with no conversion (the anchor: its drag is live, 22¢ all told); 2027 to 2029 converting $15,000
   *  each, past the line with their conversions AND without them in the middle future ($110,000 / $92,000), each adding
   *  $3,300 of tax; past it in `withShare` of the futures with their conversions and `withoutShare` without them (each
   *  year's count; every future by default, or `withoutShare` per year). */
  const pastAnyway = (
    withShare = 1,
    withoutShare: number | ((t: number) => number) = 1,
  ): { readonly w: HealthReadout; readonly wo: HealthReadout } => {
    const base = { acaPricedFraction: 1, acaMagiP50: 66_600, irmaaMagiP50: 60_000, acaNetPremiumP50: 12_000, overCliffFraction: 0 }
    const shareWithout = (t: number) => (typeof withoutShare === 'number' ? withoutShare : withoutShare(t))
    const rows = (t: number, w: boolean) =>
      year({
        yearsFromNow: t + 1,
        ...(t === 0
          ? base
          : {
              acaPricedFraction: 1,
              acaMagiP50: w ? 110_000 : 92_000,
              irmaaMagiP50: w ? 105_000 : 87_000,
              acaNetPremiumP50: 20_000,
              overCliffFraction: w ? withShare : shareWithout(t),
              taxPaidP50: w ? 9_000 : 5_700,
              conversionP50: w ? 15_000 : 0,
            }),
      })
    return { w: { byYear: [0, 1, 2, 3].map((t) => rows(t, true)) }, wo: { byYear: [0, 1, 2, 3].map((t) => rows(t, false)) } }
  }

  it('every conversion year past the line without its conversion too, the anchor under it: the measured tax in the past-anyway words, never the anchor’s per-dollar figure', () => {
    const { w, wo } = pastAnyway()
    // The anchor's own next dollar: 12% federal + 9.96¢ of drag, 22¢ all told; its tax alone would read 12¢. Neither is
    // the price of 2027 to 2029's conversions, which the run measures at 3,300 a year (22¢ a dollar at their income).
    expect(tile({ byYear: w.byYear.slice(0, 1) }, { kind: 'none' }), '[non-vacuity] the anchor alone').toEqual({ ...fact(slots.shadowRateLine(22)), figure: slots.healthFigCents(22) })
    // 3,300 × 3 = 9,900 of tax; no discount (the full price both ways); 9,900 on 45,000.
    const v = tile(w, { kind: 'ready', readout: wo })
    expect(v).toEqual(block('9,900', '45,000', slots.shadowRateBlockNone('45,000', 'from 2027 to 2029', true, '9,900', '9,900', null, undefined, true)))
    expect(v?.lines).toEqual([
      `${INTRO} Your plan converts about $45,000 in all from 2027 to 2029. In the middle future, those years are over the discount’s limit even without their conversions. So there’s no discount left to lose. Those conversions could mean about $9,900 more income tax.`,
    ])
    // Past the line in every future both ways (10 of 10 with and without): no odds line.
    expect(v?.lines, 'no odds line').toHaveLength(1)
    // "No discount left to lose" is a certainty, so it needs EVERY future past the line without the conversions, never the
    // odds lines' 9.5-of-10 rounding (the U8 gate's last pass: `health` with a $2.1M brokerage read it at 0.98 while about
    // 2 of 100 futures lost a year's whole discount). At 0.95 and 0.98 the plain words carry the middle future's tax, and
    // the share rounds to 10 of 10, so no odds line (the crossing arm's own rule).
    for (const share of [0.95, 0.98]) {
      const nearly = pastAnyway(1, share)
      expect(tile(nearly.w, { kind: 'ready', readout: nearly.wo })?.lines, `${share} without is not every future`).toEqual([
        `${INTRO} Your plan converts about $45,000 in all from 2027 to 2029. In the middle future, none of those conversions takes its year over the discount’s limit. Those conversions could mean about $9,900 more income tax.`,
      ])
    }
    // Round 2 pinned these words, with no odds line, at 6 of 10 futures past the line WITH the conversions and 10 of 10
    // without (a world where a conversion lowers its year's income): it chose the words from the middle future alone and
    // keyed the odds line on years under the line without their conversion. The round-3 harm gate showed that rule rosy,
    // and the next test pins its replacement.
  })

  // THE ROUND-3 HARM GATE: the past-anyway words were chosen from the middle future alone, and the odds line keyed on years
  // under the line without their conversion. Where those years sit past the line in the middle future both ways but in
  // only 5 to 9 of 10 futures without their conversions, the tile read "no discount left to lose" at the tax alone, with
  // no odds line, while in the other futures each conversion took its year past the line and cost the whole discount
  // (reproduced through the engine on the health seed: past the line in 60 to 63 % of futures without the conversions,
  // 93 to 100 % with them). `plainNone`: the plain no-crossing words on `pastAnyway`'s years, the tax part alone, and the
  // odds line.
  const plainNone = block('9,900', '45,000', slots.shadowRateBlockNone('45,000', 'from 2027 to 2029', true, '9,900', '9,900', null), slots.healthConversionNoneOdds(true))

  it('years past the line both ways in the middle future but not in every future without their conversions: the plain no-crossing words, the tax part and the odds line; never "no discount left to lose"', () => {
    // Past the line in every future with their conversions, in 5 (or 6) of 10 without them.
    for (const withoutShare of [0.5, 0.6]) {
      const { w, wo } = pastAnyway(1, withoutShare)
      const v = tile(w, { kind: 'ready', readout: wo })
      expect(v, `${withoutShare} without`).toEqual(plainNone)
      expect(v?.lines.join(' ')).not.toMatch(/no discount left to lose/)
    }
    // The words as a reader meets them (a slot-built expectation cannot catch a reworded slot).
    const half = pastAnyway(1, 0.5)
    expect(tile(half.w, { kind: 'ready', readout: half.wo })?.lines).toEqual([
      `${INTRO} Your plan converts about $45,000 in all from 2027 to 2029. In the middle future, none of those conversions takes its year over the discount’s limit. Those conversions could mean about $9,900 more income tax.`,
      'That’s the middle future, year by year. The counts under the chart show how often each year’s income goes over the limit. In a future where a year does, its conversion can cost much more.',
    ])
    // One year of the three short of every future (2028 at 6 of 10 without): the past-anyway words need every year.
    const oneShort = pastAnyway(1, (t) => (t === 2 ? 0.6 : 1))
    expect(tile(oneShort.w, { kind: 'ready', readout: oneShort.wo }), 'one year short').toEqual(plainNone)
  })

  it('one conversion year past the line both ways in the middle future, in 5 of 10 futures without its conversion: the one-year plain words and odds line', () => {
    const single = tile(past(), { kind: 'ready', readout: without({ acaMagiP50: 85_000, acaNetPremiumP50: 20_000, overCliffFraction: 0.5 }) })
    expect(single).toEqual(
      block('3,000', '20,000', slots.shadowRateBlockNone('20,000', 'in 2026', false, '3,000', '3,000', null), slots.healthConversionNoneOdds(false)),
    )
    expect(single?.lines).toEqual([
      `${INTRO} Your plan converts about $20,000 in 2026. In the middle future, that conversion doesn’t take the year over the discount’s limit. That conversion could mean about $3,000 more income tax.`,
      'That’s the middle future. The counts under the chart show how often that year’s income goes over the limit. In a future where it does, the conversion can cost much more.',
    ])
  })

  it('years past the line both ways in the middle future, in 6 of 10 futures with their conversions and 6 of 10 without: the plain words and the odds line', () => {
    const both = pastAnyway(0.6, 0.6)
    const c = tile(both.w, { kind: 'ready', readout: both.wo })
    expect(c).toEqual(plainNone)
    expect(c?.lines.join(' ')).not.toMatch(/no discount left to lose/)
  })

  it('a Medicare income surcharge the conversions raise: its own part, with the years it is billed; the parts add to the total and the figure', () => {
    const s = (amountFormatted: string, billedSpan: string) => ({ amountFormatted, billedSpan })
    // One year crossing, billed two years on (2028): 3,000 + 10,300 + 2,400 = 15,700.
    const one = tile(billedOn(past(), { 3: 2_400 }, 3), { kind: 'ready', readout: billedOn(without(), {}, 3) })
    expect(one).toEqual(block('15,700', '20,000', slots.shadowRateBlock('20,000', 2026, '15,700', '3,000', '10,300', s('2,400', 'in 2028'))))
    expect(one?.lines).toEqual([
      `${INTRO} Your plan converts about $20,000 in 2026, and that takes the year over the discount’s limit. Without it, the year would stay under. That conversion could cost about $15,700 in all. In 2026, that’s about $3,000 more income tax and the year’s whole discount, about $10,300. The rest, about $2,400, is a rise in Medicare’s income surcharge, billed in 2028.`,
    ])
    // Four years crossing, billed 2028 to 2031 (the last conversion year + the look-back): 12,000 + 44,200 + 2,400 = 58,600.
    const bills = { 3: 600, 4: 600, 5: 600, 6: 600 }
    const four = tile(billedOn(fourWith(), bills, 6), { kind: 'ready', readout: billedOn(fourWithout(), {}, 6) })
    expect(four).toEqual(
      block('58,600', '80,000', slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '58,600', '12,000', '44,200', 2026, '13,300', s('2,400', 'from 2028 to 2031'))),
    )
    expect(four?.lines).toEqual([
      `${INTRO} Your plan converts about $80,000 in all from 2026 to 2029. In the middle future, each year’s conversion takes that year over the discount’s limit. Without it, the year would stay under. Those conversions could cost about $58,600 in all. From 2026 to 2029, that’s about $12,000 more income tax and about $44,200 of lost discount. The rest, about $2,400, is a rise in Medicare’s income surcharge, billed from 2028 to 2031. In 2026 alone, the conversion could cost about $13,300, tax and lost discount together.`,
    ])
    // Some years crossing (2029 under): 12,000 + 33,400 + 2,400 = 47,800.
    expect(tile(billedOn(fourWith((t) => (t === 3 ? under : {})), bills, 6), { kind: 'ready', readout: billedOn(fourWithout(), {}, 6) })).toEqual(
      block('47,800', '80,000', slots.shadowRateBlockYearsSome('80,000', 'from 2026 to 2029', '2026 to 2028', false, '47,800', '12,000', '33,400', s('2,400', 'from 2028 to 2031'))),
    )
    // A row past the look-back window (2032, row 7) is never counted.
    expect(tile(billedOn(fourWith(), { ...bills, 7: 900 }, 7), { kind: 'ready', readout: billedOn(fourWithout(), {}, 7) })?.figure).toBe(slots.healthFigBlock('58,600', '80,000'))
  })

  it('the no-crossing words carry the surcharge too, in both their forms', () => {
    const s = (amountFormatted: string, billedSpan: string) => ({ amountFormatted, billedSpan })
    // The anchor past either way, later years under, billed 2028 and 2029: 9,600 + 5,400 + 2,400 = 17,400.
    const v = tile(billedOn(spikeWith(), { 3: 1_200, 4: 1_200 }, 6), { kind: 'ready', readout: billedOn(spikeWithout(), {}, 6) })
    expect(v).toEqual(block('17,400', '60,000', slots.shadowRateBlockNone('60,000', 'from 2026 to 2029', true, '17,400', '9,600', '5,400', s('2,400', 'in 2028 and 2029'))))
    expect(v?.lines).toEqual([
      `${INTRO} Your plan converts about $60,000 in all from 2026 to 2029. In the middle future, none of those conversions takes its year over the discount’s limit. Those conversions could cost about $17,400 in all. From 2026 to 2029, that’s about $9,600 more income tax and about $5,400 of lost discount. The rest, about $2,400, is a rise in Medicare’s income surcharge, billed in 2028 and 2029.`,
    ])
    // Every year past without its conversion, a surcharge billed in 2029: the past-anyway words, the discount part left out.
    const { w, wo } = pastAnyway()
    const p = tile(billedOn(w, { 4: 1_500 }, 6), { kind: 'ready', readout: billedOn(wo, {}, 6) })
    expect(p).toEqual(block('11,400', '45,000', slots.shadowRateBlockNone('45,000', 'from 2027 to 2029', true, '11,400', '9,900', null, s('1,500', 'in 2029'), true)))
    expect(p?.lines).toEqual([
      `${INTRO} Your plan converts about $45,000 in all from 2027 to 2029. In the middle future, those years are over the discount’s limit even without their conversions. So there’s no discount left to lose. Those conversions could cost about $11,400 in all. From 2027 to 2029, that’s about $9,900 more income tax. The rest, about $1,500, is a rise in Medicare’s income surcharge, billed in 2029.`,
    ])
  })

  it('a window where one year’s surcharge rises and another’s falls: only the rise is counted, so the years named carry the amount named', () => {
    // 2028 +2,400 with the conversions; 2029 −2,300 (a knock-on saving, left out): 9,600 + 5,400 + 2,400 = 17,400, never
    // "~$100 … billed in 2028" (the sum netted).
    const v = tile(billedOn(spikeWith(), { 3: 2_400 }, 6), { kind: 'ready', readout: billedOn(spikeWithout(), { 4: 2_300 }, 6) })
    expect(v).toEqual(block('17,400', '60,000', slots.shadowRateBlockNone('60,000', 'from 2026 to 2029', true, '17,400', '9,600', '5,400', { amountFormatted: '2,400', billedSpan: 'in 2028' })))
    expect(v?.lines[0]).toContain('Those conversions could cost about $17,400 in all. From 2026 to 2029, that’s about $9,600 more income tax and about $5,400 of lost discount. The rest, about $2,400, is a rise in Medicare’s income surcharge, billed in 2028.')
  })

  it('no year crosses, but a year under the line without its conversion tips past it in 1 to 9 of 10 futures: the odds line that points the other way', () => {
    // 2027 to 2029 under the line in the middle future, past it in 4 of 10 futures with their conversions.
    const shaky = spikeWith(15_000, (t) => (t > 0 ? { overCliffFraction: 0.4 } : {}))
    const v = tile(shaky, { kind: 'ready', readout: spikeWithout() })
    expect(v).toEqual(block('15,000', '60,000', slots.shadowRateBlockNone('60,000', 'from 2026 to 2029', true, '15,000', '9,600', '5,400'), slots.healthConversionNoneOdds(true)))
    expect(v?.lines[1]).toBe(
      'That’s the middle future, year by year. The counts under the chart show how often each year’s income goes over the limit. In a future where a year does, its conversion can cost much more.',
    )
    // One conversion year (2027, from 2026's anchor past the line with none): the one-year words.
    const one: HealthReadout = { byYear: spikeWith(0, (t) => (t > 0 ? { overCliffFraction: 0.4 } : {})).byYear.slice(0, 2) }
    expect(tile(one, { kind: 'ready', readout: { byYear: spikeWithout().byYear.slice(0, 2) } })?.lines[1]).toBe(
      'That’s the middle future. The counts under the chart show how often that year’s income goes over the limit. In a future where it does, the conversion can cost much more.',
    )
    // At 0 of 10 (the fixtures above) and at 10 of 10, no line.
    expect(tile(spikeWith(), { kind: 'ready', readout: spikeWithout() })?.lines, '0 of 10').toHaveLength(1)
    expect(tile(spikeWith(15_000, (t) => (t > 0 ? { overCliffFraction: 0.95 } : {})), { kind: 'ready', readout: spikeWithout() })?.lines, '9.5 of 10 rounds to 10').toHaveLength(1)
  })

  it('a surcharge that rounds to $0, or one the conversions lower (a knock-on saving), is left out: the words are the ones before it, byte for byte', () => {
    const before = block('56,200', '80,000', slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '56,200', '12,000', '44,200', 2026, '13,300'))
    expect(tile(billedOn(fourWith(), { 6: 40 }, 6), { kind: 'ready', readout: billedOn(fourWithout(), {}, 6) }), '$40 rounds to $0').toEqual(before)
    expect(tile(billedOn(fourWith(), {}, 6), { kind: 'ready', readout: billedOn(fourWithout(), { 4: 1_200 }, 6) }), 'a lower surcharge').toEqual(before)
    expect(tile(billedOn(spikeWith(), { 5: 40 }, 6), { kind: 'ready', readout: billedOn(spikeWithout(), {}, 6) })?.lines[0], 'the no-crossing arm').toBe(
      slots.shadowRateBlockNone('60,000', 'from 2026 to 2029', true, '15,000', '9,600', '5,400'),
    )
    // The words the slots spoke before the surcharge, as literals (a slot-built expectation cannot see a reworded slot).
    expect(slots.shadowRateBlock('20,000', 2026, '13,300', '3,000', '10,300')).toBe(
      `${INTRO} Your plan converts about $20,000 in 2026, and that takes the year over the discount’s limit. Without it, the year would stay under. That conversion could cost about $13,300 in all. That’s about $3,000 more income tax, and the year’s whole discount, about $10,300.`,
    )
    expect(slots.shadowRateBlockYears('80,000', 'from 2026 to 2029', '54,900', '11,200', '43,700', 2026, '13,300')).toBe(
      `${INTRO} Your plan converts about $80,000 in all from 2026 to 2029. In the middle future, each year’s conversion takes that year over the discount’s limit. Without it, the year would stay under. Those conversions could cost about $54,900 in all. That’s about $11,200 more income tax and about $43,700 of lost discount. In 2026 alone, the conversion could cost about $13,300, tax and lost discount together.`,
    )
    expect(slots.shadowRateBlockYearsSome('60,000', 'from 2026 to 2028', '2028', true, '29,100', '12,700', '16,400')).toBe(
      `${INTRO} Your plan converts about $60,000 in all from 2026 to 2028. In the middle future, the conversion for 2028 takes that year over the discount’s limit. Without it, that year would stay under. Those conversions could cost about $29,100 in all. That’s about $12,700 more income tax and about $16,400 of lost discount.`,
    )
  })

  it('more than one year: the working and could-not words name the span; a later year the run lacks, left converting, or with a negative part prices nothing (fail closed)', () => {
    expect(tile(fourWith(), { kind: 'working' })).toEqual(fact(slots.healthConversionWorkingYears('from 2026 to 2029')))
    const unworked = fact(slots.healthConversionUnworkedYears('from 2026 to 2029'))
    expect(tile(fourWith(), { kind: 'failed' })).toEqual(unworked)
    expect(tile(fourWith(), { kind: 'none' })).toEqual(unworked)
    expect(tile(fourWith(), { kind: 'ready', readout: { byYear: fourWithout().byYear.slice(0, 3) } }), 'the run lacks 2029').toEqual(unworked)
    expect(tile(fourWith(), { kind: 'ready', readout: fourWithout((t) => (t === 2 ? { conversionP50: 20_000 } : {})) }), '2028 left converting').toEqual(unworked)
    expect(tile(fourWith(), { kind: 'ready', readout: fourWithout((t) => (t === 3 ? { taxPaidP50: 6_000 } : {})) }), '2029’s tax lower with its conversion').toEqual(unworked)
    expect(tile(fourWith(), { kind: 'ready', readout: fourWithout((t) => (t === 1 ? { acaNetPremiumP50: 25_000 } : {})) }), '2027’s premium lower with it').toEqual(unworked)
  })

  it('conversionCounterYears asks the second run wherever any marketplace conversion year is past the line, and names every one of them', () => {
    expect(conversionCounterYears(past(), undefined, 2026, 0)).toEqual([0])
    expect(conversionCounterYears(past({ yearsFromNow: 3 }), undefined, 2026, 0), 'row 3 is sim-year 2').toEqual([2])
    expect(conversionCounterYears(fourWith(), undefined, 2026, 0), 'all four').toEqual([0, 1, 2, 3])
    expect(conversionCounterYears(fourWith((t) => (t === 0 ? { conversionP50: 0, acaMagiP50: 66_600 } : {})), undefined, 2026, 0), 'conversions from 2027 (F2)').toEqual([1, 2, 3])
    expect(conversionCounterYears(fourWith((t) => (t === 0 ? { acaMagiP50: 66_600 } : {})), undefined, 2026, 0), 'the anchor under, later years past').toEqual([0, 1, 2, 3])
    expect(conversionCounterYears(fourWith((t) => (t === 3 ? { conversionP50: 0 } : {})), undefined, 2026, 0), 'no conversion in 2029').toEqual([0, 1, 2])
    expect(conversionCounterYears(fourWith((t) => (t === 2 ? { acaPricedFraction: 0.3 } : {})), undefined, 2026, 0), 'not a marketplace year for most futures').toEqual([0, 1, 3])
    expect(conversionCounterYears(fourWith((t) => (t === 3 ? { cohortFraction: 0.4 } : {})), undefined, 2026, 0), 'a thin cohort is not quotable').toEqual([0, 1, 2])
    // Each year AT its own line (gap 6's U12: 2026 reads $84,600; 2027 on reads 4 × $21,640 = $86,560 nominal ÷ 2027's
    // price level, 1.0241 — about $84,523.00, held flat in real dollars past 2027). $84,600 in 2027 to 2029 is now past it.
    const LINE_2027 = (4 * 21_640) / 1.0241
    expect(conversionCounterYears(fourWith((t) => ({ acaMagiP50: t === 0 ? 84_600 : LINE_2027 })), undefined, 2026, 0), 'every year at its own line, none past it').toBeNull()
    expect(conversionCounterYears(fourWith(() => ({ acaMagiP50: 84_600 })), undefined, 2026, 0), '$84,600 is past 2027’s lower line').toEqual([0, 1, 2, 3])
    expect(conversionCounterYears(past({ conversionP50: 0 }), undefined, 2026, 0), 'no conversion at all').toBeNull()
    expect(conversionCounterYears(past(), true, 2026, 0), 'an applied enhanced regime has no cliff').toBeNull()
    expect(conversionCounterYears(undefined, undefined, 2026, 0)).toBeNull()
    // The U8 review: an anchor past the line on its own owes the run too, wherever the plan converts in a marketplace year.
    expect(conversionCounterYears(spikeWith(0), undefined, 2026, 0), 'the anchor past with no conversion, the conversions from 2027 under').toEqual([1, 2, 3])
    expect(conversionCounterYears(spikeWith(), undefined, 2026, 0), 'the anchor past either way, converting too').toEqual([0, 1, 2, 3])
    expect(conversionCounterYears(spikeWith(0, (t) => (t > 0 ? { conversionP50: 0 } : {})), undefined, 2026, 0), 'the anchor past, no conversion at all').toBeNull()
    expect(conversionCounterYears(spikeWith(0, (t) => (t === 0 ? { acaMagiP50: 84_600 } : {})), undefined, 2026, 0), 'the anchor at the line, the conversions under').toBeNull()
  })

  it('conversionCounterRequest takes out EVERY marketplace year’s conversion and nothing else, on the answer’s own seed, observing the readout alone', () => {
    const d = DEV_SEEDS.health
    const planned = buildSpineParams(d)!.overlay!.conversions!
    expect(planned, '[non-vacuity] the health seed converts $20,000 in each of its first four years').toEqual([20_000, 20_000, 20_000, 20_000])
    // The seed the committed run was made on (its `result.seed`), set apart from the draft's so the test can tell them apart.
    const runSeed = d.seed! + 1
    const req = conversionCounterRequest(d, fourWith(), runSeed)!
    expect(req.params.overlay!.conversions).toEqual([0, 0, 0, 0])
    expect({ ...req.params, overlay: { ...req.params.overlay!, conversions: planned } }).toEqual(buildSpineParams(d))
    expect(req.seed, 'the run’s own seed, never the draft’s').toBe(runSeed)
    expect(req.options).toEqual({ healthReadout: true })
    // The readout's years decide: a plan the readout says converts in 2026 alone, or from 2027.
    expect(conversionCounterRequest(d, past(), runSeed)!.params.overlay!.conversions).toEqual([0, 20_000, 20_000, 20_000])
    expect(conversionCounterRequest(d, fourWith((t) => (t === 0 ? { conversionP50: 0, acaMagiP50: 66_600 } : {})), runSeed)!.params.overlay!.conversions).toEqual([20_000, 0, 0, 0])
    expect(conversionCounterRequest(d, past({ conversionP50: 0 }), runSeed), 'none owed').toBeNull()
    // A readout year the draft does not convert in (a stale answer): no run, never a cut of the wrong years.
    expect(conversionCounterRequest(d, past({ yearsFromNow: 6 }), runSeed), 'sim-year 5 holds no conversion').toBeNull()
  })

  it('gap 6’s U2: the strip reads a line target as converting and zeroes it in the marketplace years exactly as an amount, keeping the other years’ line', () => {
    const params = buildSpineParams(DEV_SEEDS.health)!
    const fill = { line: 'marketplace-limit' } as const
    const lined = { ...params, overlay: { ...params.overlay!, conversions: [fill, fill, fill, fill, fill, fill] } }
    const stripped = withoutConversionYears(lined, [0, 1, 2])!
    expect(stripped.overlay!.conversions).toEqual([0, 0, 0, fill, fill, fill])
    expect({ ...stripped, overlay: { ...stripped.overlay!, conversions: lined.overlay.conversions } }, 'nothing else moves').toEqual(lined)
    // A mixed vector (an amount year beside a line year) strips both the same way.
    const mixed = { ...params, overlay: { ...params.overlay!, conversions: [20_000, fill, 0] } }
    expect(withoutConversionYears(mixed, [0, 1])!.overlay!.conversions).toEqual([0, 0, 0])
    // A year with no request (an amount of $0, or no entry) owes no run: null, as for an amount plan.
    expect(withoutConversionYears(mixed, [1, 2])).toBeNull()
    expect(withoutConversionYears(mixed, [1, 3])).toBeNull()
  })

  it('a first answer’s draft carries no seed yet (captured before it is minted): the request is built on the run’s seed all the same (the U8 review)', () => {
    const d = DEV_SEEDS.health
    const runSeed = d.seed! + 1
    const seedless = conversionCounterRequest({ ...d, seed: undefined }, fourWith(), runSeed)
    expect(seedless, 'never null for want of the draft’s seed (Health Care read “couldn’t be worked out”)').not.toBeNull()
    expect(seedless).toEqual(conversionCounterRequest(d, fourWith(), runSeed))
    expect(seedless!.seed).toBe(runSeed)
  })
})

describe('the mixed years: the marketplace limit, not the Medicare step, is the line a one-enrollee year meets first (council wf_cab79ec0-d53, 2026-12-07, 8/10)', () => {
  /** `?seed=healthnc` rows 1 to 8 as the app's own pipeline renders them at db1a8f8 (the 2,000-path dev run the seed gate
   *  pins; re-run `healthSheetSeedGate.test.ts` to re-derive, never hand-edit): 2026 to 2029 marketplace years past the
   *  limit; 2030 and 2031 MIXED (one enrolled, every future still priced on the marketplace), whose marketplace income
   *  (`acaMagiP50`) and Medicare income (`irmaaMagiP50`) differ in 2031 by the untaxed Social Security share, and differ
   *  from 2032 on (both enrolled, no marketplace). The council's red-first fixture: the old one carried no mixed year. */
  const mixedRows = (over: Partial<Record<3 | 4 | 5 | 6, Partial<HealthReadoutYear>>> = {}): HealthReadout => ({
    byYear: [
      year({ yearsFromNow: 1, acaPricedFraction: 1, acaMagiP50: 92_261, irmaaMagiP50: 92_261, acaNetPremiumP50: 19_200, overCliffFraction: 1, conversionP50: 20_000 }),
      year({ yearsFromNow: 2, acaPricedFraction: 1, acaMagiP50: 92_018, irmaaMagiP50: 92_018, acaNetPremiumP50: 19_400, overCliffFraction: 0.71, conversionP50: 20_000 }),
      year({ yearsFromNow: 3, acaPricedFraction: 1, acaMagiP50: 92_175, irmaaMagiP50: 92_175, acaNetPremiumP50: 19_600, overCliffFraction: 0.65, conversionP50: 20_000, ...over[3] }),
      year({ yearsFromNow: 4, acaPricedFraction: 1, acaMagiP50: 92_056, irmaaMagiP50: 92_056, acaNetPremiumP50: 19_800, overCliffFraction: 0.61, conversionP50: 20_000, ...over[4] }),
      year({ yearsFromNow: 5, acaPricedFraction: 1, acaMagiP50: 66_976, irmaaMagiP50: 66_976, medicareBaseP50: 2_703, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, overCliffFraction: 0.09, ...over[5] }),
      year({ yearsFromNow: 6, acaPricedFraction: 1, acaMagiP50: 67_268, irmaaMagiP50: 67_207, medicareBaseP50: 2_789, medicareEnrolledP50: 1, medicareExtrasP50: 2_928, overCliffFraction: 0.13, ...over[6] }),
      year({ yearsFromNow: 7, acaMagiP50: 79_763, irmaaMagiP50: 75_563, medicareBaseP50: 5_765, medicareEnrolledP50: 2, medicareExtrasP50: 5_856 }),
      year({ yearsFromNow: 8, acaMagiP50: 80_062, irmaaMagiP50: 75_862, medicareBaseP50: 6_037, medicareEnrolledP50: 2, medicareExtrasP50: 5_856 }),
    ],
  })
  const sheet = (r: HealthReadout, enhanced?: true) => composeHealthSheet(r, draft({ ages: [61, 59], ...(enhanced ? { enhanced } : {}) }), FRESH, undefined)

  it('RED FIRST: the step card never prints a room under the surcharge line for a year the marketplace limit binds (healthnc 2030 read ~$165,700 there; the limit leaves ~$17,500): the limit leads, in dollars, and the dated line, its price and the each-of-you fork stay', () => {
    const step = factOf(sheet(mixedRows()), 'step')!
    // The PRINTED year is 2028, the income the 2030 bill (the anchor's) looks back to (council wf_5bb94d33-81d), a
    // marketplace year: its own coverage-year limit for two ('84,500'), and its OWN odds, 0.65 past → about 7 in 10 (the
    // anchor row's 0.09 would print none: a guard keyed on the anchor row reds here). The line is 2028's (230,744 →
    // '230,700'), the price the 2030 bill's (139.96 × 12 → '1,700'), the fork the 2030 bill's row (one enrolled), and the
    // bill's sentence sits just before the Medicare surcharge line.
    expect(step.lines).toEqual([slots.irmaaStepNextLimitFirst(2028, '84,500', 7, false, '230,700', '1,700', '3,400', false, 2030)])
    expect(step.lines[0]).not.toContain('under it')
    expect(step.lines[0]).toMatch(/already over it\. Medicare’s premium bill in 2030 looks back to 2028’s income\. The next Medicare surcharge line for 2028’s income is higher, about/)
    expect(step.figure).toBe('+~$1,700 a year each')
  })

  it('the mixed card prints the year with the LEAST room in its own frame (2031: its marketplace income against its own limit), never the first year, the Medicare income, or the marketplace anchor; its hero wears the year; then that year’s odds and the gap guard', () => {
    expect(factOf(sheet(mixedRows()), 'mixed')).toEqual({
      id: 'mixed',
      eyebrow: copy.healthFactMixed,
      // 84,500 − 67,300 = 17,200 (2030 leaves 17,500; the Medicare income 67,207 would print 17,300).
      figure: slots.healthFigRoomIn('17,200', 2031),
      lines: [
        slots.acaCostMixedRoom('in 2030 and 2031', true, 2031, '67,300', '84,500', '17,200'),
        slots.acaCostMixedOdds(2031, 1),
        copy.calibrationGapGuard,
      ],
    })
  })

  it('the least-room year follows the rows (a perturbation): made tightest, 2030 is printed; the step card, whose income year is 2028, does not point to it', () => {
    const view = sheet(mixedRows({ 5: { acaMagiP50: 68_000, irmaaMagiP50: 68_000 } }))
    expect(factOf(view, 'mixed')!.figure).toBe(slots.healthFigRoomIn('16,500', 2030))
    expect(factOf(view, 'mixed')!.lines[0]).toBe(slots.acaCostMixedRoom('in 2030 and 2031', true, 2030, '68,000', '84,500', '16,500'))
    expect(factOf(view, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2028, '84,500', 7, false, '230,700', '1,700', '3,400', false, 2030))
  })

  it('the step card points to the mixed card where its printed year IS the mixed card’s year: a Medicare anchor in the plan’s first year (65/63), whose printed year is the anchor itself (never before the plan), so no bill sentence', () => {
    // 2026 and 2027 mixed (one enrolled, every future still on the marketplace), 2028 both enrolled. 2026's limit for two is
    // the 2025 guidelines' (4 × 21,150 = 84,600); 2026 is made the tighter year (84,600 − 70,000 = 14,600 against 2027's
    // ~17,500), so the mixed card prints 2026, and so does the step card. The bill is 2028 (row 3, both enrolled → the
    // two-of-you arm), priced at its own scales (101.21 × 12 × 2 = 2,429 → '2,400'); the line 2026's (230,000).
    const r: HealthReadout = {
      byYear: [
        year({ yearsFromNow: 1, acaPricedFraction: 1, acaMagiP50: 70_000, irmaaMagiP50: 70_000, medicareBaseP50: 2_435, medicareEnrolledP50: 1, overCliffFraction: 0.09 }),
        year({ yearsFromNow: 2, acaPricedFraction: 1, acaMagiP50: 67_000, irmaaMagiP50: 67_000, medicareBaseP50: 2_435, medicareEnrolledP50: 1, overCliffFraction: 0.1 }),
        year({ yearsFromNow: 3, acaMagiP50: 75_000, irmaaMagiP50: 75_000, medicareBaseP50: 4_870, medicareEnrolledP50: 2 }),
      ],
    }
    const view = composeHealthSheet(r, draft({ ages: [65, 63] }), FRESH, undefined)
    expect(factOf(view, 'mixed')!.figure).toBe(slots.healthFigRoomIn('14,600', 2026))
    expect(factOf(view, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2026, '84,600', null, true, '230,000', '1,200', '2,400', true))
  })

  it('a mixed year most futures are already past: no room and no hero, the stretch counted; the step card adds its own year’s odds only where that year is past', () => {
    const later = sheet(mixedRows({ 6: { overCliffFraction: 0.6 } }))
    expect(factOf(later, 'mixed')).toEqual({
      id: 'mixed',
      eyebrow: copy.healthFactMixed,
      lines: [slots.acaCostMixedPast('in 2030 and 2031', true, '84,500', '84,500', 1, 2)],
    })
    expect(factOf(later, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2028, '84,500', 7, false, '230,700', '1,700', '3,400', false, 2030))
    // The odds are the PRINTED year's own (2028): a calm 2028 prints none, even under an anchor year most futures are past.
    const printedCalm = sheet(mixedRows({ 3: { overCliffFraction: 0.3 }, 5: { overCliffFraction: 0.6 } }))
    expect(factOf(printedCalm, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2028, '84,500', null, false, '230,700', '1,700', '3,400', false, 2030))
  })

  it('a middle income past the limit while fewer than half the priced futures are (the two medians sit on different populations): no room is printed, and no count claims a majority', () => {
    const over = sheet(mixedRows({ 6: { acaMagiP50: 85_000, overCliffFraction: 0.45 } }))
    expect(factOf(over, 'mixed')).toEqual({
      id: 'mixed',
      eyebrow: copy.healthFactMixed,
      lines: [slots.acaCostMixedPast('in 2030 and 2031', true, '84,500', '84,500', 0, 2)],
    })
  })

  it('read off the wire, never the ages or the enrolled count: one enrolled with no marketplace pricing (employer cover) is no mixed year and the step card keeps its room; a thin-cohort mixed year is not quoted', () => {
    const employer = sheet(mixedRows({ 5: { acaPricedFraction: 0 }, 6: { acaPricedFraction: 0 } }))
    expect(factOf(employer, 'mixed')).toBeUndefined()
    // The step card's guard reads the PRINTED year (2028), still a marketplace year here, so the limit leads; a guard keyed
    // on the anchor row (2030, employer cover) would print the room under the surcharge line over a marketplace year.
    expect(factOf(employer, 'step')!.lines[0]).toBe(slots.irmaaStepNextLimitFirst(2028, '84,500', 7, false, '230,700', '1,700', '3,400', false, 2030))
    // Employer cover from 2028 on: the printed year is priced on no marketplace, so the card keeps its room (230,700 less
    // 92,175 → '92,200' = '138,500').
    const covered = sheet(mixedRows({ 3: { acaPricedFraction: 0 }, 4: { acaPricedFraction: 0 }, 5: { acaPricedFraction: 0 }, 6: { acaPricedFraction: 0 } }))
    expect(factOf(covered, 'step')!.lines[0]).toBe(slots.irmaaStepNext(2028, '230,700', '92,200', '138,500', '1,700', '3,400', false, 2030))
    const thin = sheet(mixedRows({ 6: { cohortFraction: 0.4 } }))
    expect(factOf(thin, 'mixed')!.figure).toBe(slots.healthFigRoomIn('17,500', 2030))
  })

  it('under an applied enhanced regime there is no limit: no mixed card, and in the printed year (2028), a marketplace year, the step card withholds its room and the shrinking discount leads (the step-card Caddie card, b9-cloud-28, ⚑ HOLDS); a printed year most futures no longer price on the marketplace keeps its room, with the guard after it', () => {
    const view = sheet(mixedRows(), true)
    expect(factOf(view, 'mixed')).toBeUndefined()
    const step = factOf(view, 'step')!.lines[0]!
    expect(step).toBe(slots.irmaaStepNextDiscountShrinks(2028, '230,700', '1,700', '3,400', false, 2030))
    expect(step).not.toContain('under it')
    expect(step).toMatch(/^In 2028, at least one of you still buys marketplace cover in most futures\. The bigger discount here is a what-if, not current law\. More income that year makes it smaller, and enough income can end it\. Medicare’s premium bill in 2030 looks back to 2028’s income\. The next Medicare surcharge line for 2028’s income is about \$230,700\. /)
    // 2028 priced on the marketplace in fewer than half the futures: no marketplace year, so the room prints, and the guard
    // follows it in the same pair of sentences (a room is income, not an amount to convert).
    const off = factOf(sheet(mixedRows({ 3: { acaPricedFraction: 0.4 } }), true), 'step')!.lines[0]!
    expect(off).toBe(slots.irmaaStepNext(2028, '230,700', '92,200', '138,500', '1,700', '3,400', false, 2030))
    expect(off, 'the words typed by hand').toContain('The next Medicare surcharge line for 2028’s income is about $230,700. B9 expects')
    expect(off).toContain(`about $138,500 under it. ${copy.calibrationGapGuard} Crossing that line`)
  })

  it('the discount card’s odds stay "before Medicare": a mixed year’s worse odds never raise them, and its limit never prints as a later year’s', () => {
    const r = mixedRows({ 5: { overCliffFraction: 0.95 } })
    const calm: HealthReadout = { byYear: r.byYear.map((y) => (y.yearsFromNow <= 4 ? { ...y, overCliffFraction: 0.3 } : y)) }
    const discount = factOf(sheet(calm), 'discount')!
    expect(discount.lines).toContain(slots.acaCostCliff(3))
    expect(discount.lines.join(' ')).not.toContain('more than 9 of 10')
  })
})
