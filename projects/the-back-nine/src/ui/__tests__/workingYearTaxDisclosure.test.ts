import { describe, it, expect } from 'vitest'
import { copy } from '@ui/copy'
import { METHODOLOGY_DISCLOSURES, methodologyLines, requiredSeats } from '@ui/assumptionRegistry'
import { lintCopy } from '@ui/copyGuard'
import { HAWK_BAN } from './hawkBan'
import { LEFT_OVER_SHOWN_STATES, type LeftOverShownState } from '@intake/workingYearLeftOverState'
import { prepareWorkingYearFloor, workingYearFederalCharge } from '@engine/taxOverlay'
import { ordinaryPlusCapitalGainsTax } from '@engine/taxCore'

/*
 * The working-year tax disclosure row (R13 — the working-year tax floor, 2026-10-20,
 * `docs/plans/features/working-year-tax-floor-build-spec.md` U7; council wf_ef6cf7c5-a2b, 7/10): the
 * sixth METHODOLOGY_DISCLOSURES row, which tells the household how a §7-clamped working year's
 * entered investment income is priced (the costliest of three readings — `taxOverlay.ts`'s
 * `prepareWorkingYearFloor` / `workingYearFederalCharge`) and what is left out. The council made the
 * row the PRICE of option (A): the engine change and these words ship in one commit, or neither.
 *
 * The words are PLAIN by his ruling (2026-10-20, on the first Caddie walk's draft — "I feel like I need
 * a PHD or lawyer with me to read our own verbiage"): three short paragraphs — the lead, the
 * costliest-of-a-few-ways rule, what is left out. Since 2026-12-23 the default arm's lead says only that the
 * row moves nothing: its one reader is an all-retired household, whose plan has no working year.
 *
 * The pins:
 *  - CENSUS: the registry carries exactly six rows, in order, each on its own seat (`seat === id`,
 *    the way the five before it pick theirs), and the R7 seat walk (`requiredSeats()`, rendered by
 *    `assumptionPanel.test.tsx`'s completeness arm) demands this row's seat;
 *  - BANNED (the Hawk's narrowed ban): no string the row renders says "conservative", "worst case" or
 *    "only later" — the floor's own simplifications are regime-conditional (KTD4), so the row says
 *    HOW they price, never which way. The sweep reads the row's strings THROUGH the registry entry,
 *    so a line added to it later is swept with no edit here; a planted corpus proves each pattern bites;
 *  - R13 COVERAGE: each point the row owes is still present (LEXEME DISCIPLINE, stated honestly: these
 *    patterns pin the OBLIGATION, deliberately loose; a reword that keeps the point updates its
 *    pattern, one that drops the point reds here). HIS NIIT clause (`recDiscNiit`, 2026-10-05), once pinned
 *    here verbatim, left with the surtax build's U5: U3 charges the surtax, so the row no longer names it;
 *  - REFERENT: the row's floor claims are TRUE of the shipped floor, on figures derived by hand from
 *    Rev. Proc. 2025-32 (DND 012 — never computed by the function under test): "a few ways, and uses
 *    the highest" (the charge IS the costliest reading); "Your real tax could still be higher or
 *    lower" (a 20/80 split costs MORE than the charge, and an all-gains household is charged MORE than
 *    its real tax — both directions, so the sentence is a fact, never decoration); and savings paying
 *    only the tax "on top of your pay and investment income" (with no portfolio income the charge is
 *    T(0, ss), here 0, whatever B and I are).
 */

const entry = METHODOLOGY_DISCLOSURES.find((m) => m.id === 'working-year-tax')

/** Every string the row renders — its name and each line, read THROUGH the registry entry — and the two paragraphs the pay
 *  check's arm prints under its own lead (the default arm, nobody working, is its lead alone since 2026-12-23). */
function rowStrings(): readonly string[] {
  if (entry === undefined) throw new Error('[test setup] no working-year-tax row in METHODOLOGY_DISCLOSURES')
  return [copy[entry.nameKey], ...entry.lineKeys.map((k) => copy[k]), copy.assumptionWorkingYearTaxReadings, copy.assumptionWorkingYearTaxOmissions]
}

/** The Hawk's narrowed ban — the ONE lexicon and its planted corpus (`hawkBan.ts`), shared with the copy
 *  guard's sweep over every new pay-check string. */
const BANNED = HAWK_BAN

describe('the working-year tax disclosure row (R13 — the working-year tax floor, 2026-10-20)', () => {
  it('CENSUS — seven methodology rows, in order, each on its own seat, and the R7 seat walk demands the new one', () => {
    expect(METHODOLOGY_DISCLOSURES.map((m) => m.id)).toEqual([
      'market',
      'longevity',
      'social-security-cut',
      'survivor-ss',
      'outlive-order',
      'conversion-tax',
      'working-year-tax',
    ])
    for (const m of METHODOLOGY_DISCLOSURES) {
      expect(m.seat, `${m.id} sits on its own seat (seat === id)`).toBe(m.id)
    }
    expect(requiredSeats(), 'the completeness walk renders-or-reds this seat').toContain('working-year-tax')
    expect(entry?.nameKey).toBe('assumptionWorkingYearTaxName')
    // With nobody working the row is its lead alone: the two paragraphs under it describe a working year (2026-12-23).
    expect(entry?.lineKeys).toEqual(['assumptionWorkingYearTaxValue'])
  })

  it('BANNED — no string the row renders says "conservative", "worst case" or "only later" (the Hawk’s narrowed ban)', () => {
    const strings = rowStrings()
    expect(strings.length, 'the sweep reads a non-empty row (an empty loop proves nothing)').toBe(4)
    for (const s of strings) {
      for (const b of BANNED) expect(s, `the row says "${b.word}": "${s}"`).not.toMatch(b.re)
    }
  })

  it('BANNED is non-vacuous — every pattern catches its planted corpus', () => {
    for (const b of BANNED) {
      expect(b.mustCatch.length, `${b.word} owns at least one sample`).toBeGreaterThan(0)
      for (const sample of b.mustCatch) expect(sample, `${b.word} must catch: "${sample}"`).toMatch(b.re)
    }
  })

  it('the row keeps the house voice — typographic apostrophes, and clean on the three universal gates', () => {
    for (const s of rowStrings()) {
      expect(s, `a straight apostrophe in "${s}" (the catalog writes ’)`).not.toMatch(/'/)
      expect(lintCopy(s, ['false-certainty', 'advice-verb', 'survival-claim']), s).toEqual([])
    }
  })

  it('R13 COVERAGE — every point the row owes is still said', () => {
    const value = copy.assumptionWorkingYearTaxValue
    const check = copy.assumptionWorkingYearCheckValue
    const readings = copy.assumptionWorkingYearTaxReadings
    const out = copy.assumptionWorkingYearTaxOmissions
    // The default arm's one reader is an all-retired household: no working year, so nothing to say but that. (The
    // clamp's old one-way cost, pay never checked, is no plan's since W is owed before any answer shows; the pay
    // check's own line says what a short year does.)
    expect(value).toBe('Neither of you works now, so your plan has no working year. This row changes nothing in your answer.')
    // What savings still produces in those years — taxable income, never "money out" (a conversion
    // moves money inside savings) — its tax figured ON TOP of pay + investment income (KTD1) and paid
    // from savings. In the pay check's lead, the arm every working household reads.
    expect(check).toMatch(/add taxable income: a conversion, a required or set withdrawal, interest, dividends, or money drawn for Medicare/i)
    expect(check).toMatch(/on top of your pay and investment income[^.]*draws the tax from your savings/i)
    // No known tax character, so the costliest of a few ways — which can still sit above or below the
    // household's real tax (the REFERENT arms below prove both directions).
    // The U6 fix round (M34): the unknown split is named as the typed working-year figure's, and a brokerage account's split
    // is its forms' or the estimate's, never part of the guess.
    // Scoped by its own words: the unknown split is a working year's alone (the floor is a working-year term).
    expect(readings).toMatch(/^In a working year, B9 doesn’t ask how your “Other interest and dividends” are taxed/)
    expect(readings).toMatch(/For a brokerage or bank account, B9 uses its 1099 forms or its own estimate instead/)
    expect(readings).toMatch(/a few ways, and uses the highest/i)
    expect(readings).toMatch(/your real tax could still be higher or lower/i)
    // Investment income counts only for a working member; a retired member's is never asked for.
    expect(out).toMatch(/only for whoever still works/i)
    expect(out).toMatch(/doesn’t ask for them once someone has stopped/i)
    // HIS NIIT clause (recDiscNiit, 2026-10-05) left with the surtax build's U5 (the surtax is charged): the Omissions
    // paragraph names no surtax.
    expect(out).toBe('B9 counts your “Other interest and dividends” in a working year only for whoever still works. It doesn’t ask for them once someone has stopped.')
  })

  // Rev. Proc. 2025-32 (irs.gov/pub/irs-drop/rp-25-32.pdf, read 2026-10-20), MFJ: §4.01 Table 1 — 10 %
  // of taxable income to $24,800, 12 % to $100,800, 22 % above (to $211,400); §4.14(1) standard
  // deduction $32,200; §4.03 the 0 % / 15 % capital-gain edge at $98,900. Nobody 65, no Social
  // Security, calendar 2026 (indexed figures ⇒ flat in real dollars; nothing frozen-nominal is read).
  // The household: pay B = $42,200 ($10,000 taxable after the deduction), entered investment income
  // I = $100,000, and a $10,000 Roth conversion as the year's portfolio income.
  //   I left out:    taxable 10,000 → 20,000, all at 10 %                                      = 1,000
  //   I ordinary:    taxable 110,000 → 120,000, all at 22 % (above 100,800)                    = 2,200
  //   I as gains:    ordinary taxable 10,000 → 20,000 at 10 % = 1,000; the gains sat at
  //                  10,000–110,000 (11,100 above the 98,900 edge, at 15 %) and now sit at
  //                  20,000–120,000 (21,100 above it): 10,000 more at 15 % = 1,500             = 2,500
  //   20/80 split:   $20,000 ordinary + $80,000 gains — ordinary taxable 30,000 → 40,000, all at
  //                  12 % = 1,200; the gains sat at 30,000–110,000 (11,100 above the edge) and
  //                  now sit at 40,000–120,000 (21,100 above it): 10,000 more at 15 % = 1,500    = 2,700
  // So the floor charges the costliest pure reading, $2,500 (the gains reading), and the split costs
  // $2,700 — more than any of the three: the conversion's 12 % ordinary rate (above the $24,800
  // bracket edge the pure-gains base sits under) AND its full 15 % gain push at once.
  const B = 42_200
  const I = 100_000
  const X = 10_000
  const floor = () =>
    prepareWorkingYearFloor(
      { ordinaryBase: B, investmentIncome: I, ordinaryBaseInvestment: 0 },
      { ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear: 2026, priceShift: 0, minLivingAge: 50 },
    )

  it('REFERENT — "a few ways, and uses the highest": the floor charges the costliest pure reading, whichever wins (hand-derived, DND 012)', () => {
    const charged = workingYearFederalCharge(floor(), X, 0, 0, 0, undefined).tax
    expect(charged, 'the gains reading — the costliest of 1,000 / 2,200 / 2,500').toBeCloseTo(2_500, 6)
    // A second household where the ORDINARY reading wins, so no single fixed reading passes both
    // (the handoff's ordinary-wins witness, re-derived here from the same Table 1): pay $150,000
    // ($117,800 taxable), I = $80,000, a $34,000 conversion.
    //   I left out:  117,800 → 151,800, all at 22 %                                    = 7,480
    //   I ordinary:  197,800 → 231,800 — 13,600 at 22 % to 211,400, 20,400 at 24 %
    //                (2,992 + 4,896)                                                    = 7,888
    //   I as gains:  ordinary 117,800 → 151,800 at 22 % (7,480); the base already sits above the
    //                98,900 edge, so every gain dollar was at 15 % before and after       = 7,480
    // The 3.8% surtax (the surtax build's U3), by Form 8960: with the conversion, the ordinary and gains
    // readings put MAGI (line 13) at $264,000, $14,000 over the $250,000 line (lines 14, 15), and the
    // $80,000 of I is line 12, so line 16 is $14,000 and line 17 $532 — on both readings, never on the
    // excluded one (I is out of MAGI and investment income there: $184,000). The base alone ($230,000)
    // is under the line, so the whole $532 is the conversion's increment: 7,888 + 532 = 8,420 on the
    // ordinary reading, 7,480 + 532 = 8,012 on the gains reading, 7,480 excluded.
    const ordinaryWins = prepareWorkingYearFloor(
      { ordinaryBase: 150_000, investmentIncome: 80_000, ordinaryBaseInvestment: 0 },
      { ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear: 2026, priceShift: 0, minLivingAge: 50 },
    )
    expect(
      workingYearFederalCharge(ordinaryWins, 34_000, 0, 0, 0, undefined).tax,
      'the ordinary reading — the costliest of 7,480 / 8,420 / 8,012',
    ).toBeCloseTo(8_420, 6)
  })

  it('REFERENT — "your real tax could still be higher or lower": a 20/80 split costs MORE than the charge, an all-gains household LESS (hand-derived)', () => {
    // HIGHER: the 20/80 split above costs more than the max the floor charges.
    const charged = workingYearFederalCharge(floor(), X, 0, 0, 0, undefined).tax
    const ordinaryPart = 20_000
    const gainPart = I - ordinaryPart
    // All of I is investment income whatever its character (MAGI $152,000 here: under the line, no surtax).
    const split =
      ordinaryPlusCapitalGainsTax(B + ordinaryPart + X, gainPart, I, 'mfj', 0, 2026, 0, undefined) -
      ordinaryPlusCapitalGainsTax(B + ordinaryPart, gainPart, I, 'mfj', 0, 2026, 0, undefined)
    expect(split, 'the 20/80 split’s increment, by hand').toBeCloseTo(2_700, 6)
    expect(split, 'a mixed character costs more than the max the floor charges — "higher" is true').toBeGreaterThan(charged)
    // LOWER: the ordinary-wins household of the arm above is charged $8,420, but if its $80,000 were
    // really all gains its real increment is $8,012 (its "I as gains" line, by hand from Table 1 and
    // Form 8960: $7,480 plus the conversion's $532 of surtax).
    const ordinaryWins = prepareWorkingYearFloor(
      { ordinaryBase: 150_000, investmentIncome: 80_000, ordinaryBaseInvestment: 0 },
      { ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear: 2026, priceShift: 0, minLivingAge: 50 },
    )
    const allGains =
      ordinaryPlusCapitalGainsTax(150_000 + 34_000, 80_000, 80_000, 'mfj', 0, 2026, 0, undefined) -
      ordinaryPlusCapitalGainsTax(150_000, 80_000, 80_000, 'mfj', 0, 2026, 0, undefined)
    expect(allGains, 'the all-gains real increment, by hand').toBeCloseTo(8_012, 6)
    expect(allGains, 'a pure character the max did not pick costs less than the charge — "lower" is true').toBeLessThan(
      workingYearFederalCharge(ordinaryWins, 34_000, 0, 0, 0, undefined).tax,
    )
  })

  it('REFERENT — savings pays only what comes "on top of your pay and investment income": with no portfolio income the charge is T(0, ss) — here 0 — whatever B and I are', () => {
    // The pay and the investment income carry real tax by themselves (the ordinary reading alone is
    // $13,624 by Table 1), and none of it is portfolio-funded: R3's NEGATIVE, as the row words it.
    expect(workingYearFederalCharge(floor(), 0, 0, 0, 0, undefined).tax).toBe(0)
  })
})

/*
 * The pay check's arm of the same row (U9, R17 — `docs/plans/features/working-year-pay-check-build-spec.md`).
 * A household whose run carries W reads `workingCostLineKeys` instead of `lineKeys`, through the ONE
 * selector the panel calls (`methodologyLines`, insight 086). The arm itself is the built run's
 * (`AssumptionPanel.methodologyArmFor`, pinned in `assumptionPanel.test.tsx`). The W-absent arm is
 * today's row VERBATIM (KTD22), which is why every pin above stays unedited.
 */
describe('the pay check’s arm of the working-year row (U9, R17)', () => {
  // The pinned order, typed by hand: the rewrite, the two unchanged paragraphs, then one key per open
  // gap — looks better than it really is (K1–K5), either way (K6–K8), build 2's left-over line (no lean;
  // it replaced K9 — here the unanswered household's), then a little worse (K10–K13, K15).
  const W_ARM: readonly string[] = [
    'assumptionWorkingYearCheckValue',
    'assumptionWorkingYearTaxReadings',
    'assumptionWorkingYearTaxOmissions',
    'assumptionWorkingYearCheckEarlyCharge',
    'assumptionWorkingYearCheckSelfEmployed',
    'assumptionWorkingYearCheckIraDeduction',
    'assumptionWorkingYearCheckRothCatchUp',
    'assumptionWorkingYearCheckFullYearClaim',
    'assumptionWorkingYearCheckSurvivorYear',
    'assumptionWorkingYearCheckSteadyPay',
    'assumptionWorkingYearCheckWorkState',
    'assumptionWorkingYearCheckWageFigures',
    'assumptionWorkingYearCheckLeftOverAbsent',
    'assumptionWorkingYearCheckBirthMonth',
    'assumptionWorkingYearCheckPreTaxBenefits',
    'assumptionWorkingYearCheckNoSocialSecurityJob',
    'assumptionWorkingYearCheckEarlierHeldBack',
    'assumptionWorkingYearCheckSpouseMedicare',
  ]
  const row = (): NonNullable<typeof entry> => {
    if (entry === undefined) throw new Error('[test setup] no working-year-tax row in METHODOLOGY_DISCLOSURES')
    return entry
  }
  const wArmStrings = (): readonly string[] => [copy[row().nameKey], ...methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update', 'free').map((k) => copy[k])]

  /** Build 2's left-over family, typed by hand: each shown state's own line (KTD11) — "waiting on W" in the act's
   *  verb since U11 walk 5's (bn), one line per act (the update act's here; `LEFT_OVER_LINE_CONFIRM` below). */
  const LEFT_OVER_LINE: Readonly<Record<LeftOverShownState, string>> = {
    'not-asked': 'assumptionWorkingYearCheckLeftOverNotAsked',
    'waiting-on-w': 'assumptionWorkingYearCheckLeftOverWaitingUpdate',
    absent: 'assumptionWorkingYearCheckLeftOverAbsent',
    saved: 'assumptionWorkingYearCheckLeftOverSaved',
    'saved-moved': 'assumptionWorkingYearCheckLeftOverSavedMoved',
    spent: 'assumptionWorkingYearCheckLeftOverSpent',
    'not-sure': 'assumptionWorkingYearCheckLeftOverNotSure',
  }
  const LEFT_OVER_LINE_CONFIRM: Readonly<Record<LeftOverShownState, string>> = {
    ...LEFT_OVER_LINE,
    'waiting-on-w': 'assumptionWorkingYearCheckLeftOverWaitingConfirm',
  }
  // U11 walk 6's R3, B only: no "until" where updating carries nothing either — split by year 0's sign at the quote
  // since U11 walk 7's R5 (it comes up short, or exactly $0).
  const LEFT_OVER_LINE_SHORT: Readonly<Record<LeftOverShownState, string>> = {
    ...LEFT_OVER_LINE,
    'waiting-on-w': 'assumptionWorkingYearCheckLeftOverWaitingUpdateShort',
  }
  const LEFT_OVER_LINE_NONE: Readonly<Record<LeftOverShownState, string>> = {
    ...LEFT_OVER_LINE,
    'waiting-on-w': 'assumptionWorkingYearCheckLeftOverWaitingUpdateNone',
  }
  // U11 walk 8's W8-R10 (a), C only: a later working year short at the quote (the walk-8 form spec's U4).
  const LEFT_OVER_LINE_LATER_SHORT: Readonly<Record<LeftOverShownState, string>> = {
    ...LEFT_OVER_LINE,
    'waiting-on-w': 'assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort',
  }

  it('the W-absent arm is today’s row, verbatim (KTD22) — under every reading and every left-over state', () => {
    for (const s of LEFT_OVER_SHOWN_STATES) {
      expect(methodologyLines(row(), 'default', 'agi-derived', s, 'update', 'free'), s).toEqual(['assumptionWorkingYearTaxValue'])
    }
  })

  it('the W arm renders the rewrite, the two unchanged paragraphs, then every gap key in the pinned order', () => {
    expect(methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update', 'free')).toEqual(W_ARM)
  })

  it('with every birth month in, the two lines that ask for one go, and the survivor year’s line stays', () => {
    const lines = methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update', 'free', false, 'in')
    expect(lines).toEqual(W_ARM.filter((k) => k !== 'assumptionWorkingYearCheckFullYearClaim' && k !== 'assumptionWorkingYearCheckBirthMonth'))
    expect(lines).toContain('assumptionWorkingYearCheckSurvivorYear')
  })

  it('BUILD 2: the W arm lists no K9; each of the seven shown states reads its OWN static line, in K9’s old slot, and only that one', () => {
    expect(copy).not.toHaveProperty('assumptionWorkingYearCheckLeftOver')
    const k9Slot = W_ARM.indexOf('assumptionWorkingYearCheckLeftOverAbsent')
    expect(k9Slot, 'between the either-way group and the a-little-worse group').toBe(W_ARM.indexOf('assumptionWorkingYearCheckWageFigures') + 1)
    for (const [act, lines] of [['update', LEFT_OVER_LINE], ['updateShort', LEFT_OVER_LINE_SHORT], ['updateNone', LEFT_OVER_LINE_NONE], ['updateLaterShort', LEFT_OVER_LINE_LATER_SHORT], ['confirmOrChange', LEFT_OVER_LINE_CONFIRM]] as const) {
      for (const s of LEFT_OVER_SHOWN_STATES) {
        const expected = W_ARM.map((k, i) => (i === k9Slot ? lines[s] : k))
        expect(methodologyLines(row(), 'workingCost', 'agi-derived', s, act, 'free'), `${s} (${act})`).toEqual(expected)
      }
    }
    expect(new Set(Object.values(LEFT_OVER_LINE)).size, 'seven distinct lines').toBe(7)
    expect(LEFT_OVER_LINE_CONFIRM['waiting-on-w'], 'the act changes only the waiting line').not.toBe(LEFT_OVER_LINE['waiting-on-w'])
    expect(
      new Set([LEFT_OVER_LINE, LEFT_OVER_LINE_SHORT, LEFT_OVER_LINE_NONE, LEFT_OVER_LINE_LATER_SHORT, LEFT_OVER_LINE_CONFIRM].map((l) => l['waiting-on-w'])).size,
      'five waiting forms',
    ).toBe(5)
    // W8-R10 (b): its referents named in words; build 2's R14 holds it static, with no dollars and no direction.
    // U11 walk 9's R9 (1)–(2): reworded in place, R14 holding — the figure and the act named (no "it"), the cost once and
    // then "that cost", what updating counts, and no answer noun beside the list's "the answer".
    expect(copy.assumptionWorkingYearCheckLeftOverWaitingUpdateShort, 'B’s form: no "until", and why updating brings nothing back').toBe(
      '“Expenses while you work” needs an update. B9 adds no money left over from pay to your savings. Updating your figure to what your spending figures come to, or more, won’t change that. At that cost your first working year comes up short. Updating does count the shortfall of each working year that comes up short at that cost.',
    )
    expect(copy.assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort, 'C’s form: the later short years named, no dollars, no direction').toBe(
      'Until you update “Expenses while you work”, B9 adds no money left over from pay to your savings. Updating your figure to what your spending figures come to also counts any shortfall in each later working year.',
    )
    for (const k of ['assumptionWorkingYearCheckLeftOverWaitingUpdateShort', 'assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort', 'assumptionWorkingYearCheckLeftOverWaitingUpdateNone'] as const) {
      expect(copy[k], `${k}: walk 9's R9, no pronoun "it" and no answer noun`).not.toMatch(/\b(it|its)\b|\banswer\b/i)
    }
    for (const k of ['assumptionWorkingYearCheckLeftOverWaitingUpdateShort', 'assumptionWorkingYearCheckLeftOverWaitingUpdateLaterShort'] as const) {
      expect(copy[k].replace(/\bB9\b/g, ''), `${k}: R14, no dollars (the app’s own name aside)`).not.toMatch(/\$|\d/)
    }
    expect(copy.assumptionWorkingYearCheckLeftOverWaitingUpdateNone, 'B at exactly $0: the old words, the update clause B’s').toBe(
      '“Expenses while you work” needs an update. B9 adds no money left over from pay to your savings. Updating your figure to what your spending figures come to, or more, won’t change that. At that cost your first working year has nothing left over.',
    )
    // The selector without the shown state fails to compile (KTD11: REQUIRED, never defaulted).
    // Compile-time arms only, never called (the selector reads the act's Record, which an absent argument cannot index).
    const _compileOnly = (): void => {
      // @ts-expect-error — the fourth and fifth arguments are required
      methodologyLines(row(), 'workingCost', 'agi-derived')
      // @ts-expect-error — the act is required too
      methodologyLines(row(), 'workingCost', 'agi-derived', 'absent')
      // @ts-expect-error — and so is whether an early draw can happen
      methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update')
    }
    void _compileOnly
  })

  it('BUILD 2: no left-over line carries a dollar figure or a digit, and none names a lean (R14, R16)', () => {
    for (const k of new Set([...Object.values(LEFT_OVER_LINE), ...Object.values(LEFT_OVER_LINE_CONFIRM)])) {
      const s = copy[k as keyof typeof copy]
      // The app's own name carries a digit, and it is the word list's name for the app (as the copy guard reads it).
      expect(s.replaceAll('B9', 'the app'), k).not.toMatch(/\$|\d/)
      expect(lintCopy(s, ['free-numeral']), k).toEqual([])
      expect(s, k).not.toMatch(/better|worse|either way|earlier|conservativ/i)
    }
    // KTD11's two fixed frames: "saved" states the at-most-year-0 frame; "not asked" says nothing is added
    // where the first working year has none.
    expect(copy.assumptionWorkingYearCheckLeftOverSaved).toMatch(/No year adds more than your first working year has left over\. That amount is before any purchase that does not come every year\./)
    // U11 walk 7's R8 (a): never "figure" for the left over, beside "your figure for a working year" (the cap read as W).
    for (const k of ['assumptionWorkingYearCheckLeftOverSaved', 'assumptionWorkingYearCheckLeftOverSavedMoved'] as const) {
      expect(copy[k], k).not.toMatch(/working year’s figure|two figures/)
    }
    // …and its positive twin on the moved line (the round review's L3 F9: only the saved line had one).
    expect(copy.assumptionWorkingYearCheckLeftOverSavedMoved).toMatch(/the smaller of the two amounts, then and now\./)
    expect(copy.assumptionWorkingYearCheckLeftOverNotAsked).toMatch(/only when two things are true\. Your first working year has some/)
  })

  it('U11 walk 8’s W8-R5 (b): the two "saved" lines name what was saved — "all the money left over in a working year", never the bare "all of it", which had no referent in the sheet — typed by hand', () => {
    expect(copy.assumptionWorkingYearCheckLeftOverSaved).toBe(
      'You said you save all the money left over in a working year. So B9 adds it to your savings in each working year while you’re both living. No year adds more than your first working year has left over. That amount is before any purchase that does not come every year. If “Expenses while you work” is too low, B9 adds money you won’t really have.',
    )
    expect(copy.assumptionWorkingYearCheckLeftOverSavedMoved).toBe(
      'You said you save all the money left over in a working year. Since then, what your first working year has left over has changed. So each working year adds at most the smaller of the two amounts, then and now. If “Expenses while you work” is too low, B9 adds money you won’t really have.',
    )
  })

  it('K7 (the state tax on pay) is ONE sentence per reading: either way under NC, the rosy group under FL, PA and an unpriced state', () => {
    // FL charges a working year no state tax, the least any work state can: only flattering. PA and an
    // unpriced state charge none on pay at all — it counts only where the household added it to W.
    const k7 = 'assumptionWorkingYearCheckWorkState'
    const noTax = 'assumptionWorkingYearCheckWorkStateNoTax'
    const inW = 'assumptionWorkingYearCheckStateTaxInW'
    // The rosy two sit after K5, in the "looks better" group; NC's either-way sentence sits after K6.
    const at = (key: string): readonly string[] => [...W_ARM.slice(0, 9), key, ...W_ARM.slice(9).filter((k) => k !== k7)]
    expect(methodologyLines(row(), 'workingCost', 'none', 'absent', 'update', 'free')).toEqual(at(noTax))
    expect(methodologyLines(row(), 'workingCost', 'class-based', 'absent', 'update', 'free')).toEqual(at(inW))
    expect(methodologyLines(row(), 'workingCost', 'unpriced', 'absent', 'update', 'free')).toEqual(at(inW))
    // Retirement expenses from the first of two stops: what the years between charge, and until when the figure holds that tax.
    const first = (reading: 'agi-derived' | 'none' | 'class-based' | 'unpriced') => methodologyLines(row(), 'workingCost', reading, 'absent', 'update', 'free', true)
    const [lead, ...rest] = at('assumptionWorkingYearCheckStatePayFirst')
    expect(first('class-based')).toEqual([lead, 'assumptionWorkingYearCheckFirstStop', ...rest])
    const bare = methodologyLines(row(), 'workingCost', 'none', 'absent', 'update', 'free', 'no-premiums')
    expect(bare).toContain('assumptionWorkingYearCheckNoLaterPremiums')
    expect(bare).not.toContain('assumptionWorkingYearCheckSpouseMedicare')
    expect(first('unpriced')).not.toContain('assumptionWorkingYearCheckNoLaterPremiums')
    expect(first('unpriced')).toContain('assumptionWorkingYearCheckStateTaxFirst')
    expect(first('none')).toContain(noTax)
    expect(first('agi-derived')).toContain(k7)
    for (const reading of ['none', 'class-based', 'unpriced'] as const) {
      const text = copy[methodologyLines(row(), 'workingCost', reading, 'absent', 'update', 'free')[9] as keyof typeof copy]
      expect(text, reading).toMatch(/your answer looks better than it really is/)
      expect(text, reading).not.toMatch(/either way/)
    }
    // Today's row never carried any of them, under any reading.
    for (const reading of ['agi-derived', 'none', 'unpriced', 'class-based'] as const) {
      for (const k of [k7, noTax, inW]) expect(methodologyLines(row(), 'default', reading, 'absent', 'update', 'free')).not.toContain(k)
    }
  })

  it('a row with no W arm reads its own lines on both arms', () => {
    for (const m of METHODOLOGY_DISCLOSURES.filter((x) => x.id !== 'working-year-tax')) {
      expect(m.workingCostLineKeys, `${m.id} carries no W arm`).toBeUndefined()
      expect(methodologyLines(m, 'workingCost', 'agi-derived', 'saved', 'update', 'free')).toEqual(m.lineKeys)
    }
  })

  it('the W arm names no surtax: it is charged since the surtax build’s U3, and Tax Assumptions’ own row says how (U5)', () => {
    expect(wArmStrings().filter((s) => /surtax/i.test(s))).toHaveLength(0)
  })

  it('BANNED and the house voice hold on every W-arm string', () => {
    const strings = [
      ...wArmStrings(),
      copy.assumptionWorkingYearCheckWorkStateNoTax,
      copy.assumptionWorkingYearCheckStateTaxInW,
      ...Object.values(LEFT_OVER_LINE)
        .filter((k) => k !== 'assumptionWorkingYearCheckLeftOverAbsent')
        .map((k) => copy[k as keyof typeof copy]),
    ]
    expect(strings.length, 'the sweep reads the whole W arm (the name, eighteen lines, the two other K7 readings, the six other left-over states)').toBe(27)
    for (const s of strings) {
      for (const b of BANNED) expect(s, `the W arm says "${b.word}": "${s}"`).not.toMatch(b.re)
      expect(s, `a straight apostrophe in "${s}" (the catalog writes ’)`).not.toMatch(/'/)
      expect(lintCopy(s, ['false-certainty', 'advice-verb', 'survival-claim']), s).toEqual([])
    }
  })

  it('the lead says what comes in, everything that goes out (loan payments among it, gap 4’s U12), and where a short year’s rest comes from', () => {
    const lead = copy.assumptionWorkingYearCheckValue
    expect(lead).toMatch(/adds up your pay, the Social Security you’re paid and any other income\./)
    expect(lead).toMatch(/takes out payroll tax, income tax, your deposits, loan payments, long-term care, purchases and “Expenses while you work”\. The income tax is on all that income and your investment income\./)
    expect(lead).toMatch(/comes up short, B9 draws the rest from your savings/)
  })

  it('each gap key names its lean, read BY KEY: better than real (K1–K5), either way (K6–K8), a little worse (K10–K13, K15)', () => {
    const better = [
      'assumptionWorkingYearCheckEarlyCharge',
      'assumptionWorkingYearCheckSelfEmployed',
      'assumptionWorkingYearCheckIraDeduction',
      'assumptionWorkingYearCheckRothCatchUp',
      'assumptionWorkingYearCheckFullYearClaim',
      'assumptionWorkingYearCheckSurvivorYear',
    ] as const
    const worse = [
      'assumptionWorkingYearCheckBirthMonth',
      'assumptionWorkingYearCheckPreTaxBenefits',
      'assumptionWorkingYearCheckNoSocialSecurityJob',
      'assumptionWorkingYearCheckEarlierHeldBack',
      'assumptionWorkingYearCheckSpouseMedicare',
    ] as const
    for (const k of better) expect(copy[k], k).toMatch(/better than (it|they) really (is|are)/)
    expect(copy.assumptionWorkingYearCheckSteadyPay).toMatch(/better than it really is\. If it rises, your answer can look a little better or a little worse/)
    expect(copy.assumptionWorkingYearCheckWorkState).toMatch(/either way/)
    expect(copy.assumptionWorkingYearCheckWageFigures).toMatch(/taxed a little low\. [^.]*holds back a little more of an early benefit/)
    for (const k of worse) {
      expect(copy[k], k).toMatch(/a little worse than (it|they) really (is|are)|look a little low/)
      expect(copy[k], k).not.toMatch(/better than/)
    }
    // A plan that entered its premiums taken before tax reads its own line in the same place, on the same side.
    const entered = 'assumptionWorkingYearCheckPreTaxBenefitsEntered'
    expect(methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update', 'free', false, 'blank', true)).toEqual(
      methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update', 'free').map((k) => (k === 'assumptionWorkingYearCheckPreTaxBenefits' ? entered : k)),
    )
    expect(copy[entered]).toMatch(/a little worse than it really is/)
    // Every gap key of the arm is in exactly one group, or the left-over family (which names no lean).
    const grouped = new Set<string>([
      ...better,
      'assumptionWorkingYearCheckSteadyPay',
      'assumptionWorkingYearCheckWorkState',
      'assumptionWorkingYearCheckWageFigures',
      ...worse,
      'assumptionWorkingYearCheckLeftOverAbsent',
    ])
    expect(methodologyLines(row(), 'workingCost', 'agi-derived', 'absent', 'update', 'free').slice(3).filter((k) => !grouped.has(k))).toEqual([])
  })
})
