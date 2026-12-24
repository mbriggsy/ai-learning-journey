import { describe, expect, it } from 'vitest'
import {
  composeSidesMedicareResidual,
  composeSidesStateNote,
  composeVerdictMedicareResidual,
  composeVerdictStateNote,
  composeRothOmissionsNote,
  marketplaceDiscountShown,
  composeControlHealthOmissionsNote,
} from '../stateTaxDisclosure'
import { copy, slots } from '../copy'
import { runOutShare } from '../runOutShare'
import { lintCopy } from '../copyGuard'

/*
 * The S5 disclosure composition — the honesty decision (which state clause each home shows) lives
 * in the pure chrome seam and is tested HERE (insight 048), never in a render path. Six homes (the
 * sixth — the verdict's standalone note for the no-residual household — since Card 4, 2026-09-11),
 * each gated INDEPENDENTLY on the producer's-output predicate (insight 078). The predicate itself
 * (which run is priced) is tested in intakeMap.test (spineStatePriced/dateStatePriced/
 * pricedStateForRun). The HARD LAWS: keep the unpriced words verbatim; the affirmation ships as an
 * affirm+narrowed-residual SET (never affirm-alone); name the STATE, never a rate (§V hawk veto).
 */

describe('S5 — composeVerdictMedicareResidual (the verdict home, clause swaps in place)', () => {
  it('UNPRICED (undefined) is the shipped monolith, VERBATIM — a non-priced/elsewhere/unbuilt/degenerate household reads today’s words', () => {
    expect(composeVerdictMedicareResidual(undefined, false, false)).toBe(copy.verdictMedicareResidual)
  })

  it('a plan that counts no long-term care cost says so last, once, priced or not', () => {
    for (const s of [undefined, 'NC', 'PA', 'FL'] as const) {
      expect(composeVerdictMedicareResidual(s, true, false)).toBe(`${composeVerdictMedicareResidual(s, false, false)} B9 counts no long-term care cost.`)
    }
  })

  it('the split cannot drift from the monolith: verdictMedicareResidual starts with the lead and ends with the tail', () => {
    // Single-source drift guard — the priced compose builds `lead + affirm + tail`, so if either
    // endpoint diverged from the verbatim monolith, the priced households would read a different
    // lead/tail than the unpriced ones. (The composeMedicareExtras split-part precedent.)
    expect(copy.verdictMedicareResidual.startsWith(copy.verdictResidualLead)).toBe(true)
    expect(copy.verdictMedicareResidual.endsWith(copy.verdictResidualTail)).toBe(true)
    expect(copy.verdictMedicareResidual, 'and nothing rides between them: the Lead, the unpriced clause, the Tail — whole').toBe(`${copy.verdictResidualLead} ${copy.verdictStateUnpricedNote.slice(0, -1)}${copy.verdictResidualTail}`)
  })

  it('each PRICED state NAMES the state, affirms it is COUNTED on top of the spending, and drops the unpriced "doesn’t work out your state’s income tax" clause', () => {
    const nc = composeVerdictMedicareResidual('NC', false, false)
    expect(nc).toContain('North Carolina')
    expect(nc).toContain('income tax on top of your spending')
    expect(nc, 'the unpriced "doesn’t work out your state’s income tax" clause dies for a priced household').not.toContain('doesn’t work out your state’s income tax')

    const pa = composeVerdictMedicareResidual('PA', false, false)
    expect(pa).toContain('Pennsylvania')
    expect(pa, 'PA is honest about its near-zero reality').toContain('most retirement income is untaxed there')
    expect(pa).not.toContain('doesn’t work out your state’s income tax')

    const fl = composeVerdictMedicareResidual('FL', false, false)
    expect(fl, 'FL names the genuinely-zero fact').toContain('Florida has no state income tax')
    expect(fl).not.toContain('doesn’t work out your state’s income tax')
  })

  it('the answer carries Medicare and the state tax ON TOP of the spending, and the list of what Medicare’s premiums are never follows "your spending" (there it read as part of the spending)', () => {
    expect(copy.verdictMedicarePriced).toBe(
      'Medicare’s premiums are Part B, any income surcharge, and a drug plan, Medigap or Medicare Advantage. B9 adds them on top of your spending, for the two of you.',
    )
    expect(copy.verdictResidualStateNC).toBe('B9 adds your North Carolina income tax on top of your spending')
    // Pennsylvania: "on top" first, in the North Carolina clause's own words; then its size; then the one tax B9 doesn't work
    // out there, the tax on pay (`statePayTaxException`). Kept to three lines of Comparisons' notes column (`rc-screens.spec.ts`, `?seed=pa`).
    expect(copy.verdictResidualStatePA).toBe(
      'B9 adds your Pennsylvania income tax on top of your spending. It’s usually small: most retirement income is untaxed there. B9 leaves out the tax on pay',
    )
    expect(copy.verdictResidualStatePA).toContain(copy.verdictResidualStateNC.replace('North Carolina', 'Pennsylvania'))
    // The residual's lead ("Medicare" scopes it; the drift pin above carries it into the monolith).
    expect(copy.verdictResidualLead).toBe('B9 doesn’t add a Part A premium, which few people pay. If you pay one, it belongs in “Retirement expenses”.')
    // The composed residual reads one sentence per fact: the clause, then the Tail’s period graft.
    expect(composeVerdictMedicareResidual('PA', false, false)).toContain('B9 leaves out the tax on pay. B9 raises the premiums beyond Part B each year, faster than other prices.')
  })

  it('the affirmation NEVER renders alone — every priced variant ships WITH the narrowed residual (the still-flat clause)', () => {
    for (const s of ['NC', 'PA', 'FL'] as const) {
      const out = composeVerdictMedicareResidual(s, false, false)
      expect(out, `${s} ships the residual sibling`).toContain(copy.verdictResidualTail.trim())
      expect(out, `${s} ships the lead`).toContain(copy.verdictResidualLead)
    }
  })

  it('NEVER an optimization claim (§V/S2.8): no priced variant claims the recommendation was state-optimized, and none quotes a rate (hawk veto)', () => {
    for (const s of [undefined, 'NC', 'PA', 'FL'] as const) {
      const out = composeVerdictMedicareResidual(s, false, false)
      expect(out.toLowerCase(), `${s}: no optimization language`).not.toMatch(/optimi|optimal|state-optimi/)
      // The verdict surface is free-numeral gated; the composed residual quotes the STATE, never a
      // rate — a stray digit would be a rate/dollar leak (the hawk veto's exact target).
      expect(lintCopy(out, ['free-numeral']), `${s}: no bare numeral (no rate/dollar quote)`).toEqual([])
      expect(lintCopy(out, ['false-certainty', 'advice-verb', 'superlative']), `${s}: verdict voice holds`).toEqual([])
    }
  })
})

describe('S5 — the omission-list homes (state-tax item drops when priced, gated independently)', () => {
  it('composeRothOmissionsNote: priced DROPS the state-tax item; unpriced keeps today’s words verbatim', () => {
    expect(composeRothOmissionsNote(false, false, false)).toBe(copy.rothOmissionsNote)
    const priced = composeRothOmissionsNote(true, false, false)!
    expect(priced, 'the run prices state tax ⇒ it is no longer "not counted"').not.toContain('state income tax')
    expect(priced, 'the pre-65 item STAYS for an age-mixed non-ACA household').toContain('your health costs before 65')
    expect(priced, 'its one item takes "that", never a dangling "each"').toContain('That could move these figures')
    // 'roth' prefix ⇒ require-hedge-swept: the priced variant still wears its hedge.
    expect(lintCopy(priced, ['require-hedge'])).toEqual([])
  })

  // O9 (closed 2026-07-17, rode the O14 sweep): the age arm of the pre-65 axis — an all-65+
  // household has no pre-65 years, so the "pre-65 health-plan side effects" item drops; the
  // state axis composes independently. The FALSE arm of the age axis is the conservative default
  // (an unknown age keeps a clause — the caller's predicate, medicareOnlyPriced, is false there).
  it('composeRothOmissionsNote all-65+ axis: the pre-65 item drops; the state-priced arm has nothing left, so it composes no note', () => {
    const all65Unpriced = composeRothOmissionsNote(false, true, false)!
    expect(all65Unpriced).toBe(copy.rothOmissionsNoteAll65)
    expect(all65Unpriced, 'state-tax item STAYS while unpriced').toContain('state income tax')
    expect(all65Unpriced, 'the pre-65 clause dies for an all-65+ household').not.toContain('before 65')
    expect(all65Unpriced, 'the single-item variant reads "it", never a dangling "each"').not.toContain('each')
    expect(lintCopy(all65Unpriced, ['require-hedge'])).toEqual([])

    // Both axes drop their items, and the surtax that was the last one is counted since the surtax build's U3/U5.
    expect(composeRothOmissionsNote(true, true, false), 'nothing left to name ⇒ no note, never an empty "Not counted here:"').toBeNull()
  })

  // O16 (council 2026-07-17, wf_fd7f75cb-916 — the hawk-shaped middle state): an ACA-priced run
  // makes the blanket "pre-65 health-plan side effects — not counted" claim FALSE (the engine
  // prices the conversion→MAGI→discount coupling in both preview arms), so the clause NARROWS to
  // the true residual — plan cost-sharing — and the note AFFIRMS the discount coupling is in.
  // Routing this household to the All65 words instead was VETOED: it would silently drop the
  // cost-sharing omission (one-way optimistic on the conversion delta).
  it('composeRothOmissionsNote ACA-priced axis: the blanket pre-65 claim dies, cost-sharing named, the discount affirmed in', () => {
    const acaUnpricedState = composeRothOmissionsNote(false, false, true)!
    expect(acaUnpricedState).toBe(copy.rothOmissionsNoteAcaPriced)
    expect(acaUnpricedState, 'the blanket claim is gone').not.toContain('health costs before 65')
    expect(acaUnpricedState, 'the TRUE residual is named (never silently dropped — the veto)').toContain('help with copays and deductibles')
    // The register's *The rules line's door lands on the comparison…* (f): each clause says which way it leans.
    // b9-34's Caddie card: the omission is a cost of converting the numbers leave out, so the truth is WORSE than shown
    // ("look better than shown", the funding note's phrase for an upside, said the reverse); past the cliff the discount ends.
    expect(acaUnpricedState, 'the residual names its direction').toContain('So converting could turn out worse than shown')
    expect(acaUnpricedState, 'the affirmation says what a conversion does to the discount').toContain('how a conversion’s extra income can shrink or end it')
    expect(acaUnpricedState, 'the affirmation names the priced coupling').toContain('These figures do count the marketplace discount')
    expect(acaUnpricedState, 'state-tax item STAYS while unpriced').toContain('state income tax')

    const acaPricedState = composeRothOmissionsNote(true, false, true)!
    expect(acaPricedState).toBe(copy.rothOmissionsNoteStatePricedAcaPriced)
    expect(acaPricedState).not.toContain('state income tax')
    expect(acaPricedState).toContain('help with copays and deductibles')
    expect(acaPricedState).toContain('So converting could turn out worse than shown')
    expect(acaPricedState).toContain('These figures do count the marketplace discount')

    for (const v of [acaUnpricedState, acaPricedState]) {
      expect(lintCopy(v, ['require-hedge'])).toEqual([])
      expect(lintCopy(v, ['false-certainty', 'advice-verb', 'superlative'])).toEqual([])
    }
  })

  // The register's *The rules line's pre-walk found five things…* (e): the affirmation names the discount in the numbers.
  it('every note naming the copay help says the truth runs WORSE than shown, never the funding note’s "better than shown" (b9-34’s Caddie card)', () => {
    const notes = (Object.values(copy) as unknown[]).filter((v): v is string => typeof v === 'string' && v.includes('help with copays and deductibles, which'))
    expect(notes.length, 'the eight ACA-priced Roth notes').toBe(8)
    for (const v of notes) {
      expect(v).toContain('which a conversion’s extra income can cost you. So converting could turn out worse than shown.')
      expect(v).not.toContain('better than shown')
      expect(v).toContain('can shrink or end it')
    }
  })

  it('composeRothOmissionsNote ACA-priced arms name the discount: the bigger one where both sides assume it, each side’s where they differ', () => {
    for (const statePriced of [false, true]) {
      const current = composeRothOmissionsNote(statePriced, false, true, 'current')!
      expect(current, 'current law on both sides keeps today’s words').toBe(composeRothOmissionsNote(statePriced, false, true))
      const bigger = composeRothOmissionsNote(statePriced, false, true, 'bigger')!
      expect(bigger).toContain('These figures do count the bigger marketplace discount your plan assumes')
      expect(composeRothOmissionsNote(statePriced, false, true, 'each-plan-bigger')!).toContain('This what-if uses current law’s discount. Your plan uses the bigger one.')
      expect(composeRothOmissionsNote(statePriced, false, true, 'each-what-if-bigger')!).toContain('This what-if uses the bigger discount. Your plan uses current law’s.')
      for (const d of ['bigger', 'each-plan-bigger', 'each-what-if-bigger'] as const) {
        const v = composeRothOmissionsNote(statePriced, false, true, d)!
        expect(v.startsWith(current.slice(0, current.indexOf(' These figures do count')))).toBe(true)
        expect(v.includes('state income tax'), 'the state-tax item follows the priced state alone').toBe(!statePriced)
        expect(lintCopy(v, ['require-hedge'])).toEqual([])
        expect(lintCopy(v, ['false-certainty', 'advice-verb', 'superlative'])).toEqual([])
      }
      // An all-65+ household has no marketplace years: the discount axis never reaches its words.
      expect(composeRothOmissionsNote(statePriced, true, true, 'bigger')).toBe(composeRothOmissionsNote(statePriced, true, true))
    }
    expect(marketplaceDiscountShown(false, false)).toBe('current')
    expect(marketplaceDiscountShown(true, true)).toBe('bigger')
    expect(marketplaceDiscountShown(true, false)).toBe('each-plan-bigger')
    expect(marketplaceDiscountShown(false, true)).toBe('each-what-if-bigger')
  })

  // The copay clause's D7 gate (the register's *The 2026-10-06 pre-land read's other pre-existing findings…*, its D7 bullet):
  // where the runs without a conversion keep every marketplace year above where the help ends in the steady market and the
  // rough one, what the tool knows follows the clause; the clause stays, since in a few of the many futures a year dips
  // under the line (b9-36's Caddie card: 27 of 2,000 on healthnc). Anything else keeps the words as shipped.
  it('composeRothOmissionsNote’s copay axis: "above" adds what the tool knows right after the clause, which stays; "maybe" keeps every arm as shipped', () => {
    const DISCOUNTS = ['current', 'bigger', 'each-plan-bigger', 'each-what-if-bigger'] as const
    const clause = 'help with copays and deductibles, which a conversion’s extra income can cost you. So converting could turn out worse than shown.'
    for (const statePriced of [false, true]) {
      for (const d of DISCOUNTS) {
        const shipped = composeRothOmissionsNote(statePriced, false, true, d)!
        expect(composeRothOmissionsNote(statePriced, false, true, d, 'maybe'), 'the default is the clause as shipped').toBe(shipped)
        expect(shipped, '[test setup] every ACA-priced arm carries the clause').toContain(clause)
        const above = composeRothOmissionsNote(statePriced, false, true, d, 'above')!
        expect(above, `what the tool knows follows the clause directly (${d})`).toContain(`${clause} ${copy.rothCopayHelpTooHigh}`)
        expect(above.split(copy.rothCopayHelpTooHigh).length - 1, 'once').toBe(1)
        expect(above.replace(` ${copy.rothCopayHelpTooHigh}`, ''), 'nothing else moves: the clause, the state-tax item and the discount as shipped').toBe(shipped)
        expect(lintCopy(above, ['require-hedge'])).toEqual([])
        expect(lintCopy(above, ['false-certainty', 'advice-verb', 'superlative', 'catastrophe'])).toEqual([])
      }
      // No marketplace years (all 65+), or none priced: the axis never reaches the words.
      expect(composeRothOmissionsNote(statePriced, true, true, 'current', 'above')).toBe(composeRothOmissionsNote(statePriced, true, true))
      expect(composeRothOmissionsNote(statePriced, false, false, 'current', 'above')).toBe(composeRothOmissionsNote(statePriced, false, false))
    }
    // The direction in words (b9-36's Caddie card: b9-35's "sit above where that help starts" read as "we qualify" to every
    // seat). The help ends at the line as income rises, so a sentence about it never says it "starts" there.
    expect(copy.rothCopayHelpTooHigh).toContain('too high for help with copays and deductibles')
    expect(copy.rothCopayHelpTooHigh).not.toMatch(/help starts/)
  })

  // Its D7 depth (b9-40): where the many-futures run without the conversion is in, how often the dip happens joins right
  // after the sentence it counts, in the share-of-futures words; the count of none reads as a bound, never "no future".
  it('composeRothOmissionsNote’s counted "above": the share joins right after the "too high" sentence, once, and nothing else moves', () => {
    const DISCOUNTS = ['current', 'bigger', 'each-plan-bigger', 'each-what-if-bigger'] as const
    for (const statePriced of [false, true]) {
      for (const d of DISCOUNTS) {
        const above = composeRothOmissionsNote(statePriced, false, true, d, 'above')!
        for (const share of [runOutShare(27, 2_000).words, runOutShare(0, 2_000).words]) {
          const counted = composeRothOmissionsNote(statePriced, false, true, d, { kind: 'above', share })!
          const joined = `${copy.rothCopayHelpTooHigh} ${slots.rothCopayHelpShare(share)}`
          expect(counted, `the count follows the sentence it counts (${d}, ${share})`).toContain(joined)
          expect(counted.split(slots.rothCopayHelpShare(share)).length - 1, 'once').toBe(1)
          expect(counted.replace(` ${slots.rothCopayHelpShare(share)}`, ''), 'nothing else moves').toBe(above)
          expect(lintCopy(counted, ['false-certainty', 'advice-verb', 'superlative', 'catastrophe'])).toEqual([])
        }
      }
    }
    // healthnc's own count (b9-36: 27 of 2,000) in the app's share words, and none as a bound.
    expect(slots.rothCopayHelpShare(runOutShare(27, 2_000).words)).toBe('That dip happens in about 1 of 100 futures.')
    expect(slots.rothCopayHelpShare(runOutShare(0, 2_000).words)).toBe('That dip happens in fewer than 1 of 100 futures.')
  })

  it('no arm of the Roth family names the surtax (counted since the surtax build’s U3)', () => {
    for (const statePriced of [false, true]) for (const all65 of [false, true]) for (const aca of [false, true]) {
      expect(composeRothOmissionsNote(statePriced, all65, aca) ?? '').not.toContain('net-investment-income tax')
    }
  })

  it('composeRothOmissionsNote precedence: age WINS over ACA (an all-65+ run has no ACA years — the composer makes the structural fact explicit)', () => {
    expect(composeRothOmissionsNote(false, true, true)).toBe(copy.rothOmissionsNoteAll65)
    expect(composeRothOmissionsNote(true, true, true)).toBeNull()
  })

  it('composeControlHealthOmissionsNote: priced DROPS the state-tax item; the rest of the list STAYS; unpriced verbatim', () => {
    expect(composeControlHealthOmissionsNote(false)).toBe(copy.controlHealthOmissionsNote)
    const priced = composeControlHealthOmissionsNote(true)
    expect(priced).not.toContain('income tax')
    expect(priced, 'the surtax is counted since the surtax build’s U3, so neither list names it').not.toContain('net-investment-income tax')
    expect(composeControlHealthOmissionsNote(false)).not.toContain('net-investment-income tax')
    expect(priced, 'the cost-sharing/top-ups/recheck items stay').toContain('Copays and deductibles differ from plan to plan')
    expect(priced).toContain('Some states add their own help with premiums')
    expect(priced).toContain('stops working or passes, you can ask Medicare to set the surcharge from newer income')
    // NEITHER list may claim the benchmark premium is uncounted — it is the §36B PTC basis
    // (`taxOverlay.ts:388`) and `slidingScalePtc` computes the credit FROM it. This arm pinned the
    // FALSE claim until 2026-08-03, which is how it survived; it now pins the correction on both
    // arms so a re-add goes red rather than green.
    for (const v of [composeControlHealthOmissionsNote(false), priced]) {
      expect(v, 'the benchmark IS priced — never list it as "not counted"').not.toContain('benchmark')
    }
    // 'control' prefix ⇒ require-hedge-swept: keeps "could change what you pay".
    expect(lintCopy(priced, ['require-hedge'])).toEqual([])
  })
})

// ===========================================================================
// Card 4 (the four-faces Caddie walk, 2026-09-11) — the verdict's STANDALONE state note. The
// verdict's only state clause lived inside `verdictMedicareResidual`, which both routes render only
// for the all-65+ no-door household (showMedicarePricedNote) — so every household with a pre-65
// member (the working date households, the spine's `health` seed) met NO state clause on its
// verdict, priced or unpriced. The composer decouples the clause: exactly ONE state clause on
// every verdict — inside the residual where the residual renders, standalone where it does not.
// ===========================================================================
describe('Retirement expenses from the first of two stops (spending by year)', () => {
  it('Pennsylvania’s clause says when its tax on pay is counted, in both homes; the other states’ words stand', () => {
    for (const words of [composeVerdictMedicareResidual('PA', false, true), composeVerdictStateNote('PA', false, false, true)!]) {
      expect(words).toContain('B9 adds your Pennsylvania income tax on top of your spending. It adds the tax on pay only once the first of you stops. ')
      expect(words).not.toContain('leaves out the tax on pay')
    }
    for (const s of ['NC', 'FL', undefined] as const) expect(composeVerdictStateNote(s, false, false, true)).toBe(composeVerdictStateNote(s, false, false, false))
  })

  it('two plans side by side: one clause where both say the same, each named where they differ', () => {
    const sides = (a: boolean, b: boolean) => [{ name: 'Your plan', spendsFirst: a }, { name: 'New what-if', spendsFirst: b }]
    expect(composeSidesStateNote('PA', true, sides(true, true))).toBe(composeVerdictStateNote('PA', false, true, true))
    expect(composeSidesStateNote('NC', true, sides(false, true))).toBe(composeVerdictStateNote('NC', false, true, false))
    expect(composeSidesStateNote('PA', true, sides(false, true))).toBe(
      'Your plan: B9 adds your Pennsylvania income tax on top of your spending. It’s usually small: most retirement income is untaxed there. B9 leaves out the tax on pay. New what-if: B9 adds your Pennsylvania income tax on top of your spending. It adds the tax on pay only once the first of you stops. Health Care lists what else B9 leaves out.',
    )
    expect(composeSidesStateNote('PA', false, sides(true, false))!.match(/B9 counts no long-term care cost/g), 'said once').toHaveLength(1)
    const residual = composeSidesMedicareResidual('PA', false, sides(true, false))
    expect(residual.startsWith(`Your plan: ${composeVerdictMedicareResidual('PA', false, true)}`)).toBe(true)
    expect(residual.endsWith('New what-if: B9 adds your Pennsylvania income tax on top of your spending. It’s usually small: most retirement income is untaxed there. B9 leaves out the tax on pay.')).toBe(true)
    expect(composeSidesMedicareResidual('PA', true, sides(true, true))).toBe(composeVerdictMedicareResidual('PA', true, true))
  })
})

describe('Card 4 — composeVerdictStateNote (the standalone state clause for the no-residual household)', () => {
  it('WITHHELD (null) when the residual renders — the all-65+ household reads its clause INSIDE the residual, never twice', () => {
    expect(composeVerdictStateNote(undefined, true, false, false)).toBeNull()
    expect(composeVerdictStateNote('NC', true, false, false)).toBeNull()
    expect(composeVerdictStateNote('PA', true, false, false)).toBeNull()
    expect(composeVerdictStateNote('FL', true, false, false)).toBeNull()
  })

  it('UNPRICED + no residual: the monolith’s own two state sentences, VERBATIM (drift-pin: the standalone words are a substring of the shipped residual)', () => {
    const note = composeVerdictStateNote(undefined, false, true, false)
    expect(note).toBe(copy.verdictStateUnpricedNote)
    expect(composeVerdictStateNote(undefined, false, false, false), 'no care cost: said last').toBe(`${copy.verdictStateUnpricedNote} B9 counts no long-term care cost.`)
    expect(
      copy.verdictMedicareResidual,
      'the standalone words are lifted from the residual, never re-typed',
    ).toContain(copy.verdictStateUnpricedNote)
    expect(note).toContain('doesn’t work out your state’s income tax')
    expect(note).toContain('a real yearly bill')
  })

  it('PRICED + no residual: NAMES the state with the SAME affirmation the residual uses, and ships WITH the door-pointing residual — never affirm-alone', () => {
    const nc = composeVerdictStateNote('NC', false, false, false)!
    expect(nc).toContain(copy.verdictResidualStateNC)
    expect(nc.endsWith(copy.careVerdictDoorTailBlank), 'the affirmation never renders alone').toBe(true)
    expect(nc).not.toContain('doesn’t work out your state’s income tax')
    const pa = composeVerdictStateNote('PA', false, false, false)!
    expect(pa).toContain(copy.verdictResidualStatePA)
    expect(pa.endsWith(copy.careVerdictDoorTailBlank)).toBe(true)
    const fl = composeVerdictStateNote('FL', false, false, false)!
    expect(fl).toContain(copy.verdictResidualStateFL)
    expect(fl.endsWith(copy.careVerdictDoorTailBlank)).toBe(true)
    // The tail says no care cost is counted only where none is: a plan that counts one reads the plain tail.
    expect(composeVerdictStateNote('FL', false, true, false)).toBe(`${copy.verdictResidualStateFL}${copy.verdictStatePricedDoorTail}`)
  })

  it('a priced state whose run had no tax to work out: only the no-care sentence, or nothing', () => {
    expect(composeVerdictStateNote('not-run', false, false, false)).toBe(copy.careVerdictNone)
    expect(composeVerdictStateNote('not-run', false, true, false)).toBeNull()
    expect(composeVerdictStateNote('not-run', true, false, false)).toBeNull()
    expect(composeSidesStateNote('not-run', false, [{ name: 'Your plan', spendsFirst: true }, { name: 'New what-if', spendsFirst: false }])).toBe(copy.careVerdictNone)
  })

  it('every composition is a SINGLE state clause (the matrix law: one, never two, and none only where no tax was run), holds the verdict voice, and quotes no rate', () => {
    const STATE_CLAUSE = /doesn’t work out your state’s income tax|income tax on top of your spending|no state income tax/g
    for (const pricedState of [undefined, 'NC', 'PA', 'FL'] as const) for (const care of [false, true]) {
      const note = composeVerdictStateNote(pricedState, false, care, false)!
      expect(note.match(STATE_CLAUSE)?.length, `${String(pricedState)}: one clause`).toBe(1)
      expect(
        lintCopy(note, ['false-certainty', 'advice-verb', 'superlative', 'free-numeral']),
        `${String(pricedState)}: the verdict voice (no numeral — never a rate)`,
      ).toEqual([])
    }
  })
})