/*
 * src/ui/verdictSentence.ts — the ONE verdict-sentence composer (U12 ultramode).
 *
 * The sticky-triple → sentence composition (verdict word + the "X of 10" reading + the
 * $/month clause) previously lived in TWO places — ConfidenceStatement's hero lockup and
 * the AssumptionPanel's echo — and the count half had ALREADY diverged: the hero read the
 * over-funded ceiling through `slots.xOfTenAtCeiling()` ("better than 9 of 10", the
 * 10-of-10 honesty clamp called BY NAME) while the echo rendered `slots.xOfTen(9)` ("9 of
 * 10") for the identical triple — two readings of one answer in one flow. Worse, the
 * duplicated clause ternary was a latent OPTIMISTIC-desync hazard: a future wording change
 * landing in only one copy would show a rosier clause inside the escape hatch than on the
 * hero. One composer makes that desync unrepresentable — BOTH surfaces call it.
 *
 * Takes the display TUPLE rather than a DollarAdjustment so the sticky DISPLAY triple and the
 * raw reading compose through ONE clause path (U12 C2). The tuple carries no solved figure:
 * beside the entered spend, the only figure the clause quotes is the spend lane's REAL one, gated
 * in by `spendClauseFor` (the proxy `perMonthDollar` it once carried was deleted in phase C).
 */
import type { DollarAdjustment, OutcomeState } from '@shared/model'
import { slots, type VerdictRules } from './copy'
import { formatPerMonth, formatSolvedSpend } from './money'
import type { SpendAnswer } from '@store/memoryModel'
import type { SpendSolveUnsizedReason } from '@engine/spendSolve'
import type { FirstYearEnding, FirstYearRepeat } from '@intake/budgetForm'
import type { LoansBesideSpending } from '@intake/loanSchedule'
import { outcomeWord, type ReadWith } from './outcomeStates'

/** The displayed verdict tuple — structurally satisfied by the store's `DisplayTriple` (`rawDisplayed`) and
 *  by a raw-result fallback assembled from `Headline` + `DollarAdjustment`. */
export interface VerdictDisplay {
  readonly outcomeState: OutcomeState
  readonly xOfTen: number
  /** The entered spend per month the clause quotes — a fact of the run, adopted unheld on every
   *  resolve, so hero and echo quote the spend of the run whose verdict they show. Unsized ⇒ it is
   *  the clause's ONLY figure; pending ⇒ the lead sentence alone quotes it; sized ⇒ it stands beside
   *  spendSolve's verified F (`spendClauseFor`). Never a delta's base — no delta is rendered. */
  readonly spendPerMonthReal: number
  readonly direction: DollarAdjustment['direction']
}

export interface VerdictReading {
  /** The verdict WORD ("On track", "Well on track", …). */
  readonly word: string
  /** The count reading — `xOfTenAtCeiling()` for over-funded (the 10-of-10 honesty clamp,
   *  called BY NAME — never the magic `xOfTen(10)`), the plain `xOfTen(n)` slot otherwise. */
  readonly reading: string
  /** The magnitude clause, keyed off the engine DIRECTION (never re-derived here). */
  readonly clause: string
}

/** What the magnitude clause knows about the REAL spend figure (the spend lane):
 *  - `undefined` — the lane never answered this verdict (idle, a held word, a mismatched direction):
 *                  the shipped figure-less sentence ("… can't say how much …");
 *  - `pending`   — the solve is in flight: the first sentence ALONE (the tail would read falsely final);
 *  - `unsized`   — the lane RAN and could not size, and says WHY: two reasons deny the room the
 *                  shipped sentence claims (`within-a-step`, `survivor-short` — the register's Tier 0
 *                  room sentence) and get their own forms; every other reason keeps the shipped tail;
 *  - `sized`     — the verified figure F, a run AT F passed and a run at F + one step failed. */
export type SpendClause =
  | { readonly kind: 'pending' }
  | { readonly kind: 'unsized'; readonly reason: SpendSolveUnsizedReason }
  | { readonly kind: 'sized'; readonly monthlyReal: number; readonly failedAtMonthlyReal: number }

/** THE GATE between the spend lane and the sentence (council wf_faa1af2d-052). A figure rides ONLY
 *  when the SHOWN verdict is the RAW verdict (the sticky seam may hold a previous state for a frame of
 *  hysteresis — a figure solved for the raw state beside a held word would be the mixed-pair sin) and
 *  the solve's direction is the shown direction. Anything else is unsized. */
export function spendClauseFor(
  spend: SpendAnswer | undefined,
  shown: VerdictDisplay,
  rawOutcomeState: OutcomeState,
): SpendClause | undefined {
  if (spend === undefined || shown.outcomeState !== rawOutcomeState) return undefined
  if (shown.direction !== 'room' && shown.direction !== 'trim') return undefined
  if (spend.kind === 'pending') return { kind: 'pending' }
  if (spend.kind === 'resolved' && spend.outcome.kind === 'sized' && spend.outcome.direction === shown.direction) {
    const o = spend.outcome
    const step = o.failedAtMonthlyReal - o.monthlyReal
    // The formatter's contract (money.ts formatSolvedSpend — a POSITIVE multiple of the step) checked
    // HERE, in the gate, so render can never throw: the solve guarantees it (`below-grid`), and an
    // outcome that breaks it anyway is unsized, never a crash (the ultramode review's F1, 2026-09-26 —
    // a $0 trim reached render and the error boundary replaced the whole app).
    if (!(o.monthlyReal > 0 && step > 0 && Number.isInteger(o.monthlyReal / step))) return undefined
    return { kind: 'sized', monthlyReal: o.monthlyReal, failedAtMonthlyReal: o.failedAtMonthlyReal }
  }
  // An unsized outcome for THIS verdict carries its reason (it has no direction of its own: the
  // lane's direction is the entered spend's reading, which the shown ≡ raw check above pins).
  if (spend.kind === 'resolved' && spend.outcome.kind === 'unsized') return { kind: 'unsized', reason: spend.outcome.reason }
  return undefined
}

/** The SIZED sentence's widest plausible form, for the pending clause to RESERVE its height (insight
 *  035 — the `.ladder-readout` precedent: a line that grows under the reader must hold its box so the
 *  band below never jumps when the figure lands). The figure is the widest the solve can return on
 *  this side: the room cap (3× the entered spend) for room, the entered spend itself for trim. Null
 *  for a direction that is never sized. Presentation only — never rendered visibly, never announced. `rules`: the
 *  plan's rules at the head where a side on screen runs others, the same argument the shown clause takes (council
 *  wf_22c66859-ea9): a reserve without it is shorter than the landed scoped clause, and the difference line, the health
 *  line and the R13 caveat move when the figure lands. */
export function reserveClauseFor(
  shown: VerdictDisplay,
  firstYear?: FirstYearRepeat | null,
  rules?: VerdictRules,
  loans?: LoansBesideSpending | null,
  rule?: string,
  ending?: FirstYearEnding | null,
  styleRead = false,
  care = false,
  purchases = false,
): string | null {
  const entered = formatPerMonth(shown.spendPerMonthReal)
  const grid = (m: number) => formatPerMonth(Math.floor(m / 100) * 100)
  // The first-year words and the loans ride the reserve too, so the landed clause still fits the box (gap 4's U15, U13);
  // so does the plan's rule, where it holds one (U10's walk, B-W2), and a line that ends (U10's small read, P-H2).
  const q = qualifierWords(firstYear, loans, ending, care, purchases)
  if (shown.direction === 'room') return slots.verdictRoomSized(entered, grid(shown.spendPerMonthReal * 3), q, rules, rule)
  if (shown.direction === 'trim') return slots.verdictTrimSized(entered, grid(shown.spendPerMonthReal), q, rules, rule, styleRead)
  return null
}

/** The words right after "$X a month" when that spend is the first year's with a repeat in it (gap 4's U15): "in your
 *  first year, including … every 5 years"; or with a line in it that ends before the plan's last year (U10's small read, P-H2:
 *  "…which ends after 2034"), after the repeat's words where both are. Empty with neither, which leaves every clause as it was. */
function firstYearWords(firstYear: FirstYearRepeat | null | undefined, ending: FirstYearEnding | null | undefined): string {
  const repeat = firstYear === null || firstYear === undefined ? '' : slots.verdictFirstYear(firstYear.name, firstYear.amount, firstYear.everyYears, firstYear.more)
  const ends = ending === null || ending === undefined ? '' : slots.verdictFirstYearEnds(ending.name, ending.amount, ending.lastYear, ending.more, repeat !== '')
  return repeat + ends
}

/** Everything said right after "$X a month": the first-year words, then the loan payments that come on top of the figure
 *  (gap 4's U13, R12: the spend never holds a loan, so a sentence quoting it names them, with their last year), then a
 *  long-term care cost (`care`, `planCountsCare`), charged on top of it as the loans are, then the
 *  purchases still to pay for (`purchases`, `purchasesToCome`), as one list. Empty with none of these, which leaves every clause as it was. */
function qualifierWords(firstYear: FirstYearRepeat | null | undefined, loans: LoansBesideSpending | null | undefined, ending: FirstYearEnding | null | undefined, care: boolean, purchases: boolean): string {
  const l = loans === null || loans === undefined ? '' : slots.verdictLoans(loans.lastYear)
  const c = care ? slots.careVerdictOnTop(l !== '', purchases) : ''
  return firstYearWords(firstYear, ending) + l + c + (purchases ? slots.purchasesVerdictOnTop(l + c !== '') : '')
}

/** The verdict's second line — the dollar grammar. Every $/month enters through a slot
 *  pre-formatted, so the rendered clause carries no hardcoded numeral (copyGuard slot-discipline).
 *  Room AND trim always quote the ENTERED spend (the run's own); what follows depends on `spend`
 *  (the spend lane, spendSolve.ts — the only figure the clause ever sizes): unsized ⇒ the entered
 *  spend ONLY, the size named as unworked (council 2026-09-25; room 2026-09-26) — except the two
 *  room reasons that DENY room (`within-a-step`, `survivor-short`), whose forms claim none; pending ⇒ the lead
 *  sentence alone (the unworked tail would read falsely final); sized ⇒ the entered spend + the
 *  verified F — room names its edge, trim does not (its tail CUT on Briggsy's ruling 2026-10-14,
 *  `verdictTrimSized`). The engine's `perMonthReal` renders nowhere and rides no display tuple (phase C
 *  deleted the sticky copy): an unsolved heuristic — the trim over-cut ~2× on the `retired` frame and
 *  read as sufficiency (Briggsy's cold read, E17); the room oversold `surplus` onto borderline.
 *  `rules` (council wf_22c66859-ea9): where a side on screen runs subsidy rules other than the plan's, every room and
 *  trim form that claims room or a target names the plan's rules at its head; survivor-short only denies room and takes
 *  none (as ruled: on a current-law plan its denial may not hold under the bigger discount, but it errs toward less
 *  room, never more; `copy.ts`'s verdict-grammar header). Absent, every form is as it was. `outcomeState`: the hold clause
 *  alone reads it, since both a borderline plan and an on-track one reach it. */
function magnitudeClause(
  outcomeState: OutcomeState,
  direction: DollarAdjustment['direction'],
  spendPerMonthReal: number,
  spend: SpendClause | undefined,
  firstYear: FirstYearRepeat | null | undefined,
  rules: VerdictRules | undefined,
  loans: LoansBesideSpending | null | undefined,
  rule: string | undefined,
  ending: FirstYearEnding | null | undefined,
  styleRead: boolean,
  care: boolean,
  purchases: boolean,
): string {
  const entered = formatPerMonth(spendPerMonthReal)
  // Room and trim quote the entered spend, so each says, right after it, when it is the first year's with a repeat inside
  // (gap 4's U15) or a line that ends (U10's small read, P-H2) and the loans that come on top of it (U13); the hold and
  // rethink clauses quote no figure.
  const q = qualifierWords(firstYear, loans, ending, care, purchases)
  const solved = spend?.kind === 'sized' ? formatSolvedSpend(spend.monthlyReal, spend.failedAtMonthlyReal - spend.monthlyReal) : null
  switch (direction) {
    case 'room':
      if (solved !== null) return slots.verdictRoomSized(entered, solved, q, rules, rule)
      if (spend?.kind === 'pending') return slots.verdictRoomLead(entered, q, rules, rule)
      // The lane ran both sides and found no room to quote: never "room to spend more" (the Tier 0).
      if (spend?.kind === 'unsized' && spend.reason === 'within-a-step') return slots.verdictRoomWithinStep(entered, q, rules, rule)
      if (spend?.kind === 'unsized' && spend.reason === 'survivor-short') return slots.verdictRoomSurvivorShort(entered, q, rule)
      return slots.verdictRoomClause(entered, q, rules, rule)
    case 'trim':
      if (solved !== null) return slots.verdictTrimSized(entered, solved, q, rules, rule, styleRead)
      return spend?.kind === 'pending' ? slots.verdictTrimLead(entered, q, rules, rule) : slots.verdictTrimClause(entered, q, rules, rule)
    case 'on-the-line':
      return slots.verdictHoldClause(outcomeState, rule === undefined ? 'none' : styleRead ? { without: rule } : 'as-entered')
    case 'rethink':
      // already-failing (0 of 10, unfundable from the start): the engine drops the figure — no single
      // trim is a solve — so the clause is figure-less + lever-agnostic. (Council 2026-06-29.)
      return slots.verdictRethinkClause()
  }
}

/** The count READING alone — the over-funded ceiling BY NAME (`xOfTenAtCeiling`, never the
 *  magic `xOfTen(10)`), the plain count otherwise. The ONE home for the state→reading branch:
 *  the hero + panel echo consume it through {@link composeVerdictReading}, and the provisional
 *  AnswerStrip calls it directly (the strip renders no clause, so composing the full triple
 *  there would fabricate arguments — council 2026-07-18 Q4a: the strip was the un-folded
 *  sibling of the U12 echo desync, reading "9 of 10" where the hero read the ceiling). */
export function verdictReadingText(outcomeState: OutcomeState, xOfTen: number): string {
  return outcomeState === 'over-funded' ? slots.xOfTenAtCeiling() : slots.xOfTen(xOfTen)
}

/** Compose the rendered verdict sentence pieces for a displayed triple. Returns `null` only
 *  for `indeterminate` (not a verdict — the surface shows its own incompleteness copy; the
 *  sixth-state asymmetry, outcomeStates.ts). `readWith`: was the triple read with a spending style, which decides the top
 *  word (`outcomeWord`). `rules`: the plan's subsidy rules, passed only where a side on screen runs
 *  others ({@link magnitudeClause}). `rule`: the plan's spending rule's name where it holds a style (U10's walk, B-W2 and
 *  C-W7): the clause, the plan's reading with spending as entered, says so at its head; absent, every form as it was.
 *  `ending`: a line in the quoted first-year spend that ends before the plan's last year (U10's small read, P-H2,
 *  `firstYearEndingOf`); absent or null, every form as it was. `styleRead`: that style was worked out, so the ring the
 *  clause stands beside reads it, and the hold and the sized trim name the plan without it ("Without Guardrails, your plan
 *  is under the on-track line."). */
export function composeVerdictReading(
  shown: VerdictDisplay,
  readWith: ReadWith,
  spend?: SpendClause,
  firstYear?: FirstYearRepeat | null,
  rules?: VerdictRules,
  loans?: LoansBesideSpending | null,
  rule?: string,
  ending?: FirstYearEnding | null,
  styleRead = false,
  care = false,
  purchases = false,
): VerdictReading | null {
  const word = outcomeWord(shown.outcomeState, readWith)
  if (word === null) return null
  return {
    word,
    reading: verdictReadingText(shown.outcomeState, shown.xOfTen),
    clause: magnitudeClause(shown.outcomeState, shown.direction, shown.spendPerMonthReal, spend, firstYear, rules, loans, rule, ending, styleRead, care, purchases),
  }
}
