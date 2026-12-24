/*
 * src/ui/stateTaxDisclosure.ts — the S5 state-tax disclosure composition (the state-tax unit).
 *
 * PURE chrome (insight 048): the honesty decision — which state clause a household reads — lives
 * HERE and is tested HERE, never in a render path. Every consumer (the verdict hero, the Roth
 * lever, the Health Care page, the recommendation's R7 disclosure rail) reads a
 * boolean/`PricedState` off the ONE producer's-output predicate (`pricedStateForRun`, intakeMap; `stateTaxForRun` adds "not run" to it)
 * and calls a compose function below — so the disclosure homes swap their state clause by the SAME
 * rule (insight 078 — a defect-class sweep by meaning, not by string), each gated independently at
 * its own home.
 *
 * SIX HOMES. The build spec's S5 section (state-tax-build-spec.md, rewritten 2026-09-06 to name the first
 * five; it pinned "×4 homes" until then) — the four composed
 * below plus the spend-help branch (`spendStatePriced`, intakeMap.ts:1731). The SIXTH is the verdict's
 * STANDALONE state note ({@link composeVerdictStateNote}, Card 4 of the 2026-09-11 four-faces Caddie
 * walk): home #1 renders only for the all-65+ no-door household, so every pre-65 household's verdict
 * carried NO state clause on either route until it. The RECOMMENDATION surface's
 * disclosure rail is the FIFTH, and it was born unguarded: `recDiscStateTax` shipped as the only
 * household-DEPENDENT builder with no condition, so an NC household read "this compares federal tax
 * only" three inches under a spine that had just named their state. Before the 2026-08-02 NC lift no
 * priced-state household could reach a committed recommendation, so it had never co-rendered — the
 * contradiction was newly reachable, not a regression.
 *
 * THE MONOLITHIC-STRING TRAP (the spec's named landmine): the state-tax mention was embedded
 * mid-sentence (`verdictMedicareResidual`) and mid-comma-list (`rothOmissionsNote`,
 * `controlHealthOmissionsNote`). A static string can't drop one clause — so the copy is SPLIT into
 * clause-parts and RE-COMPOSED here. The UNPRICED composition is byte-identical to the shipped
 * monolith (a stateTaxDisclosure.test drift-pin proves it), so a non-priced / 'elsewhere' / unbuilt-state
 * household reads today's words verbatim, then the no-care sentence where its plan counts no long-term care cost.
 *
 * NEVER AN OPTIMIZATION CLAIM (§V / S2.8 twin constraint): the affirmation says the state tax is
 * COUNTED in the answer, on top of the spending (an outcome fact), never that the recommendation
 * was state-OPTIMIZED — the bracket-fill rails stay FEDERAL in v1, provably neutral for a
 * flat-or-zero roster. The caveat becomes mandatory the moment a graduated state joins the roster.
 */

import type { PricedState } from '@engine/constants/stateTax'
import type { RunStateTax } from '@intake/intakeMap'
import { copy, slots } from './copy'

/** The verdict residual (the all-65+/Medicare hero's subordinate line), composed with the
 *  household's state-tax clause SWAPPED in place. `undefined` (not priced / 'elsewhere' / unbuilt /
 *  degenerate-overlay) ⇒ the shipped monolith VERBATIM. A `PricedState` ⇒ the outcome-scoped
 *  affirmation naming the state + the narrowed residual (the `…Tail` premiums-flat clause) — an
 *  affirm+narrowed-residual SET, never affirm-alone. `saysNoCare`: the plan counts no long-term care cost and this home
 *  says so (Health Care passes false: its own care line sits beside this one). `spendsFirst` (`spendsFromFirstStop`): from
 *  the first of two stops the run prices Pennsylvania's tax on pay, so its clause says when. Same paragraph, wrap-driven
 *  height only. */
export function composeVerdictMedicareResidual(pricedState: PricedState | undefined, saysNoCare: boolean, spendsFirst: boolean): string {
  // Said last, after either composition: the largest cost the answer leaves out, on a plan that counts none.
  const care = saysNoCare ? ` ${copy.careVerdictNone}` : ''
  if (pricedState === undefined) return `${copy.verdictMedicareResidual}${care}`
  // EXHAUSTIVE by construction (the ultramode review fold, 2026-07-15): a catch-all arm would
  // silently dress a FUTURE priced state (SC) in Florida's "no state income tax" words — the
  // calm-but-wrong sentence for a state that DOES tax. Widening PricedState fails tsc here
  // until the new state's own affirmation ships.
  const affirm = ((): string => {
    switch (pricedState) {
      case 'NC':
        return copy.verdictResidualStateNC
      case 'PA':
        return spendsFirst ? copy.verdictResidualStatePAFirst : copy.verdictResidualStatePA
      case 'FL':
        return copy.verdictResidualStateFL
      default: {
        const never: never = pricedState
        throw new Error(`unhandled priced state ${String(never)}`)
      }
    }
  })()
  return `${copy.verdictResidualLead} ${affirm}${copy.verdictResidualTail}${care}`
}

/** The verdict's STANDALONE state clause (Card 4, the four-faces Caddie walk 2026-09-11) — the
 *  household whose Medicare residual is WITHHELD. Home #1 above is rendered by both verdict surfaces
 *  ONLY under `medicarePricedNote` (the all-65+ no-door household — `showMedicarePricedNote`), and
 *  it carried the verdict's ONLY state clause. So every household with a pre-65 member (the working
 *  date households, the spine's ACA-priced `health` seed) met NO state clause on its verdict, priced
 *  or unpriced — on both routes. This composer decouples the clause from the residual:
 *
 *    - `residualCarriesClause` (the residual renders) ⇒ `null`: the clause is already inside the
 *      residual — nothing renders twice (the all-65+ frames the fit law is tuned to are untouched).
 *    - `'not-run'` (`stateTaxForRun`: B9 prices the state, and this plan's run had no tax to work out) ⇒ only the no-care
 *      sentence, or `null`: neither "B9 doesn’t work out your state’s income tax" nor "B9 adds it" is true of it.
 *    - unpriced ⇒ the monolith's own two state sentences VERBATIM, then the no-care sentence unless `countsCare` (`verdictStateUnpricedNote`; the
 *      test pins it as a substring of the residual, so the two homes cannot drift apart).
 *    - priced ⇒ the SAME affirmation home #1 uses + a narrowing tail (the composer's law: never
 *      affirm-alone). The all-65+ Tail narrows Medicare extras; this household reads that on the
 *      Health Care page (the residual's held-flat sentence + its unpriced list; the Healthcare sheet
 *      until RC10) — so the tail points there, by the page's name. `countsCare` (`planCountsCare` on the plan the
 *      answer ran on): a plan with no long-term care cost says so in the tail.
 *
 *  THE LAW this encodes (the route × cohort × pricing matrix, pinned in ConfidenceStatement.test +
 *  FuckOffDate.test): exactly ONE state clause on every verdict, never two, and none only for `'not-run'`. EXHAUSTIVE by
 *  construction, for the reason {@link composeVerdictMedicareResidual} is. */
export function composeVerdictStateNote(
  pricedState: RunStateTax,
  residualCarriesClause: boolean,
  countsCare: boolean,
  spendsFirst: boolean,
): string | null {
  if (residualCarriesClause) return null
  if (pricedState === 'not-run') return countsCare ? null : copy.careVerdictNone
  if (pricedState === undefined) return countsCare ? copy.verdictStateUnpricedNote : `${copy.verdictStateUnpricedNote} ${copy.careVerdictNone}`
  const affirm = ((): string => {
    switch (pricedState) {
      case 'NC':
        return copy.verdictResidualStateNC
      case 'PA':
        return spendsFirst ? copy.verdictResidualStatePAFirst : copy.verdictResidualStatePA
      case 'FL':
        return copy.verdictResidualStateFL
      default: {
        const never: never = pricedState
        throw new Error(`unhandled priced state ${String(never)}`)
      }
    }
  })()
  return `${affirm}${countsCare ? copy.verdictStatePricedDoorTail : copy.careVerdictDoorTailBlank}`
}

/** One plan's name, and whether its Retirement expenses start at the first of two stops: a what-if can change it. */
export interface StateNoteSide {
  readonly name: string
  readonly spendsFirst: boolean
}

/** Two sides whose state clauses differ. Pennsylvania's alone turns on when Retirement expenses start. */
const sidesDiffer = (pricedState: RunStateTax, sides: readonly StateNoteSide[]): boolean =>
  pricedState === 'PA' && sides.some((s) => s.spendsFirst !== sides[0]!.spendsFirst)
const namedPA = (s: StateNoteSide): string => slots.cashFlowsSideNote(s.name, s.spendsFirst ? copy.verdictResidualStatePAFirst : copy.verdictResidualStatePA)

/** The state clause under one plan's figures or under two side by side: where the two differ, each names its side, and what
 *  B9 leaves out is said once after them. */
export function composeSidesStateNote(pricedState: RunStateTax, countsCare: boolean, sides: readonly StateNoteSide[]): string | null {
  if (!sidesDiffer(pricedState, sides)) return composeVerdictStateNote(pricedState, false, countsCare, sides[0]?.spendsFirst === true)
  return `${sides.map(namedPA).join('. ')}${countsCare ? copy.verdictStatePricedDoorTail : copy.careVerdictDoorTailBlank}`
}

/** The Medicare residual under two sides: the first side's, and where the state clauses differ, the other's clause after it. */
export function composeSidesMedicareResidual(pricedState: PricedState | undefined, saysNoCare: boolean, sides: readonly StateNoteSide[]): string {
  const residual = composeVerdictMedicareResidual(pricedState, saysNoCare, sides[0]?.spendsFirst === true)
  if (!sidesDiffer(pricedState, sides)) return residual
  return [slots.cashFlowsSideNote(sides[0]!.name, residual), ...sides.slice(1).map((s) => `${namedPA(s)}.`)].join(' ')
}

/** The Winner card's and the Summary's state clause. Where the state-tax note has already said the state is not priced
 *  (`speaksState`), the clause stays out and only its no-care sentence is left to say. */
export function composeStrategyStateNote(pricedState: PricedState | undefined, speaksState: boolean, countsCare: boolean, spendsFirst: boolean): string | null {
  if (!speaksState) return composeVerdictStateNote(pricedState, false, countsCare, spendsFirst)
  return countsCare ? null : copy.careVerdictNone
}

/** Which marketplace discount the numbers beside the Roth row carry (the register's *The rules line's pre-walk found five
 *  things…* (e)): current law's on both sides, the bigger one on both (the plan assumes it and the what-if keeps it), or
 *  each side its own where the what-if tries the other rules. */
export type MarketplaceDiscountShown = 'current' | 'bigger' | 'each-plan-bigger' | 'each-what-if-bigger'

/** Whether a conversion's extra income could cost the household help with copays and deductibles: `'above'` where the
 *  runs without a conversion keep every marketplace year above where that help ends in the steady market and the rough
 *  one (`copayHelpReach` in `trayView.ts`), else `'maybe'` (a year at or under the line, or a run not in hand). Either
 *  way the clause stands: `'above'` adds what the tool knows after it. */
export type CopayHelpReach = 'maybe' | 'above'

/** `'above'` with how often the help comes within reach (the copay gate's D7 depth): `share` is the plan's own futures,
 *  run without its conversion, that have a marketplace year within reach of the help (the health readout's
 *  `copayHelpFraction`), in the share-of-futures words (`runOutShare`: "about 1 of 100 futures", "fewer
 *  than 1 of 100 futures", never "no future"). */
export interface CopayHelpCounted {
  readonly kind: 'above'
  readonly share: string
}

/** What the tool knows about the copay clause: a reach, or `'above'` with its count. */
export type CopayHelp = CopayHelpReach | CopayHelpCounted

/** The end of the copay clause every ACA-priced arm carries, after which `'above'` puts `copy.rothCopayHelpTooHigh`. */
const COPAY_CLAUSE_END = 'So converting could turn out worse than shown.'

/** The discount each side runs under: the plan's own rules, and the what-if's (its subsidy-rules lever, else the plan's). */
export function marketplaceDiscountShown(planBigger: boolean, whatIfBigger: boolean): MarketplaceDiscountShown {
  if (planBigger === whatIfBigger) return planBigger ? 'bigger' : 'current'
  return planBigger ? 'each-plan-bigger' : 'each-what-if-bigger'
}

/** The Roth lever's omissions note (home #2): the state-tax item drops for a priced household,
 *  and the pre-65 clause rides a THREE-state axis (O9 closed 2026-07-17; O16 council
 *  2026-07-17, wf_fd7f75cb-916 — the hawk's veto shaped the middle state):
 *
 *    - `nothingBefore65`: a conversion can change no health cost before 65, so the clause DROPS. Two ways: all-65+
 *      (`medicareOnlyPriced(draft)`, draft ages; an unknown age is FALSE, conservatively keeping a clause), or a run that
 *      charges cover before 65 with nobody on the marketplace discount (`noDiscountInRun`: every premium is a full price).
 *    - ACA-priced run (`acaPriced` — `acaPricedForRun`, the producer's-output read, insight
 *      080/081): the blanket "pre-65 health-plan side effects" clause is FALSE (the engine
 *      prices the conversion→MAGI→discount coupling in both preview arms), so the variant
 *      NARROWS it to the true residual — plan cost-sharing — and affirms the discount coupling
 *      is in. Routing this household to the All65 words instead was VETOED: it would silently
 *      drop the cost-sharing omission, the one-way-optimistic direction on the conversion delta
 *      (converting past an income line can forfeit cost-sharing help the tool never models).
 *    - pre-65, no ACA priced: the original clause stays — it is true there (no health model).
 *
 *  Age wins over ACA by construction (an all-65+ run builds no quote stream, so `acaPriced` is
 *  false for it — the guard order below just makes the precedence explicit). Static catalog keys so
 *  every arm rides the require-hedge sweep. `null` for an arm with nothing left to name: the
 *  state-priced all-65+ household, whose only item was the net-investment-income tax until the surtax
 *  build's U5 (its caller renders no note, never an empty "Not counted here:"). */
export function composeRothOmissionsNote(
  statePriced: boolean,
  nothingBefore65: boolean,
  acaPriced: boolean,
  discount: MarketplaceDiscountShown = 'current',
  copayHelp: CopayHelp = 'maybe',
): string | null {
  if (nothingBefore65) {
    return statePriced ? null : copy.rothOmissionsNoteAll65
  }
  if (acaPriced) {
    const note = acaPricedArm(statePriced, discount)
    if (copayHelp === 'maybe') return note
    // The copay clause's D7 gate: the runs without a conversion keep every marketplace year above where the help ends in
    // the steady market and the rough one, so what the tool knows follows the clause it scopes (never in its place: in a
    // few of the many futures a year dips under the line, and there the clause holds; b9-36's Caddie card). Its D7 depth:
    // where the many-futures run without the conversion is in, how often that dip happens joins after it.
    if (!note.includes(COPAY_CLAUSE_END)) throw new Error(`[composeRothOmissionsNote] the copay clause no longer ends "${COPAY_CLAUSE_END}" (${discount})`)
    const known = typeof copayHelp === 'object' ? `${copy.rothCopayHelpTooHigh} ${slots.rothCopayHelpShare(copayHelp.share)}` : copy.rothCopayHelpTooHigh
    return note.replace(COPAY_CLAUSE_END, () => `${COPAY_CLAUSE_END} ${known}`)
  }
  return statePriced ? copy.rothOmissionsNoteStatePriced : copy.rothOmissionsNote
}

/** The ACA-priced arm of the Roth omissions note by the discount the numbers carry (each a static key the hedge sweep reads). */
function acaPricedArm(statePriced: boolean, discount: MarketplaceDiscountShown): string {
  switch (discount) {
    case 'current':
      return statePriced ? copy.rothOmissionsNoteStatePricedAcaPriced : copy.rothOmissionsNoteAcaPriced
    case 'bigger':
      return statePriced ? copy.rothOmissionsNoteStatePricedAcaPricedBigger : copy.rothOmissionsNoteAcaPricedBigger
    case 'each-plan-bigger':
      return statePriced ? copy.rothOmissionsNoteStatePricedAcaPricedEachPlanBigger : copy.rothOmissionsNoteAcaPricedEachPlanBigger
    case 'each-what-if-bigger':
      return statePriced ? copy.rothOmissionsNoteStatePricedAcaPricedEachWhatIfBigger : copy.rothOmissionsNoteAcaPricedEachWhatIfBigger
  }
}

/** The Health Care page's omissions note (home #3; the Healthcare door sheet's until RC10): the state-tax item drops when priced,
 *  gated INDEPENDENTLY of the verdict + Roth homes (insight 078 — different population, own
 *  chrome). */
export function composeControlHealthOmissionsNote(statePriced: boolean): string {
  return statePriced ? copy.controlHealthOmissionsNoteStatePriced : copy.controlHealthOmissionsNote
}

/** The recommendation surface's state-tax disclosure (home #5): the shipped scope note, or `null`
 *  when THIS run priced the household's state. A DROP, not a swap — matching homes #2/#3 (both
 *  omission LISTS, as the R7 disclosure rail is) rather than home #1's affirm+narrow, so it needs no
 *  new copy and no new require-hedge sweep. `recDiscStateTax` says an unpriced state's income tax is
 *  "left out of this comparison" (HIS words, 2026-10-05 — it said "compares federal tax only" until
 *  pay-less-tax ranked on all-in cost); for a priced household `lifetimeTaxPaidReal` carries the state
 *  layer — and on pay-less-tax reaches the hero through the all-in cost's income-tax addend
 *  (`lifetimeAllInCostPerPath`; the logic here is unchanged) — so the sentence is simply false there
 *  and the honest move is to stop saying it.
 *
 *  EXHAUSTIVE by construction, for the reason {@link composeVerdictMedicareResidual} is: the drop is
 *  honest only because the v1 roster is FLAT-or-zero, which makes the federal-only bracket-fill rails
 *  provably neutral — no state term can move the optimal fill point when the state rate is the same
 *  on every marginal dollar. A GRADUATED state (SC) joining `PricedState` breaks that proof and owes
 *  a replacement caveat naming the residual, NOT this silence. Widening `PricedState` fails tsc here
 *  until someone answers that.
 *
 *  ⚠️ KNOWN RESIDUAL, deliberately not covered here: neutrality is CROSS-SECTIONAL. NC's flat rate
 *  STEPS DOWN by schedule (3.49 → 3.24 → 2.99), so converting later is cheaper in state tax — a
 *  TIMING signal the federal-only rails cannot see. That is a ranking gap, not a disclosure gap, and
 *  a scope note has never been the honest instrument for a mis-ranking (oracleToken.ts:113-134).
 *  Filed in the register; do not "fix" it by restoring this sentence. */
export function composeRecStateTaxDisclosure(pricedState: PricedState | undefined): string | null {
  if (pricedState === undefined) return copy.recDiscStateTax
  switch (pricedState) {
    case 'NC':
    case 'PA':
    case 'FL':
      return null
    default: {
      const never: never = pricedState
      throw new Error(`unhandled priced state ${String(never)}`)
    }
  }
}
