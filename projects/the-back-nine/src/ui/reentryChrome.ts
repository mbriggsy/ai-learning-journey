/**
 * P3·U13 — the re-entry gate's pure composition (insight 048: the honesty-critical
 * decisions live in a testable seam, never inline in the component).
 *
 * Composes the balance-confirm read-back + the staleness note lines from the RAW-decoded
 * persisted scenario and the unlock-time staleness report. The read-back is the VAULT's
 * OWN figures read back per engine bucket (the KIND_TO_BUCKET map — the same grouping the
 * plan computes on, so the confirm can never disagree with the answer it fronts) plus the
 * Social Security fold-in ("are these still your benefit amounts?" — user-entered, so a
 * confirm, never a vintage clock).
 *
 * THE CONFIRM IS A PROMPT, NEVER AN ATTESTATION (council constraint (c)): nothing composed
 * here is stored, stamped, or later displayed as "confirmed on DATE" — a reflexive tap must
 * not be laundered into a freshness claim (R19).
 */
import { priceFrameOf } from '@intake/ownRates'
import { keptAfterLoans, salePaidLoans } from '@intake/saleCosts'
import type { CurrentScenario, OneTimeInflow } from '@shared/model'
import { livingOf } from '@shared/passed'
import { KIND_TO_BUCKET, type KindBucket, type MissingFact } from '@intake/intakeMap'
import { blockedLeadFor, missingFactLines } from '@intake/missingFacts'
import type { WorkingYearCostStaleLine } from '@intake/workingYearLeftOver'
import { balancesSaveYear, type OneTimeFlagKind, type StalenessReport } from '@store/staleness'
import type { PricingFamily } from '@engine/pricingVersion'
import { copy, slots, type CopyKey } from './copy'
import { notePartsText, type GateDoor, type NoteParts } from './noteParts'

/** Each engine-pricing family's phrase in the ONE method line — exhaustive by type, so a family the
 *  ledger can declare can never be named with no words. */
const PRICING_FAMILY_PHRASE: Readonly<Record<PricingFamily, CopyKey>> = {
  tax: 'stalenessPricingTax',
  stateTax: 'stalenessPricingStateTax',
  contributions: 'stalenessPricingContributions',
  aca: 'stalenessPricingAca',
  spending: 'stalenessPricingSpending',
  socialSecurity: 'stalenessPricingSocialSecurity',
  cash: 'stalenessPricingCash',
  lifespans: 'stalenessPricingLifespans',
  medicare: 'stalenessPricingMedicare',
}

/** "a" · "a and b" · "a, b and c". The spending phrase ends on an "if" clause, so a comma closes it before "and": without
 *  one, "if one of you is on your own and your Medicare costs" reads as one condition. */
const joinPhrases = (phrases: readonly string[]): string =>
  phrases.length <= 1
    ? (phrases[0] ?? '')
    : `${phrases.slice(0, -1).join(', ')}${phrases.at(-2) === copy.stalenessPricingSpending ? ',' : ''} and ${phrases[phrases.length - 1]}`

/** The same families in the plain list the method line takes where those phrases are too many. */
const PRICING_FAMILY_SHORT: Readonly<Record<PricingFamily, CopyKey>> = {
  tax: 'stalenessMethodTax',
  stateTax: 'stalenessMethodStateTax',
  contributions: 'stalenessMethodContributions',
  aca: 'stalenessMethodAca',
  spending: 'stalenessMethodSpending',
  socialSecurity: 'stalenessMethodSocialSecurity',
  cash: 'stalenessMethodCash',
  lifespans: 'stalenessMethodLifespans',
  medicare: 'stalenessMethodMedicare',
}

/** The words the method line's first sentence has left for its families under the 20-word rule: it opens on nine. */
const PRICING_ROOM = 11

/** The ONE method line, its families in the order they arrive (`PRICING_FAMILY_ORDER`, Medicare last). */
function pricingLine(families: readonly PricingFamily[]): string {
  const phrases = joinPhrases(families.map((f) => copy[PRICING_FAMILY_PHRASE[f]]))
  return phrases.split(' ').length <= PRICING_ROOM
    ? slots.stalenessPricing(phrases, families.includes('medicare'))
    : slots.stalenessPricingMany(joinPhrases(families.map((f) => copy[PRICING_FAMILY_SHORT[f]])))
}

const formatDollar = (v: number): string => Math.round(v).toLocaleString('en-US')

/** R15's line at the gate for each flag kind (gap 5's U10 and its review, wf_efe2d165-3c0; `OneTimeFlagKind` in
 *  `src/store/staleness.ts` says what each means). Exhaustive (insight 147). A home sale's lines never say to delete it:
 *  that would drop a tax still owed and take it off the list the two-year rule reads, both rosy. One the plan can't hold once it
 *  moves takes `slots.stalenessSaleBeforePlanLine` in place of these. */
const ONE_TIME_GATE_LINE: Readonly<
  Record<OneTimeFlagKind, (item: OneTimeInflow, saveYear: number, inSaveYear: boolean) => string>
> = {
  gift: (item, saveYear, inSaveYear) => slots.stalenessOneTimeLine(item.name, formatDollar(item.amountReal), item.year, saveYear, inSaveYear),
  'sale-open': (item, saveYear, inSaveYear) =>
    inSaveYear
      ? slots.stalenessSaleOpenInYearLine(item.name, formatDollar(item.amountReal), item.year)
      : slots.stalenessSaleOpenBeforeLine(item.name, formatDollar(item.amountReal), item.year, saveYear),
  // A sale counting $0 kept: "closed" only when the household said so (a sale saved open with $0 kept never closed here).
  'sale-tax': (item, saveYear) =>
    item.kind === 'homeSale' && item.closed === true
      ? slots.stalenessOneTimeClosedLine(item.name, item.year, saveYear)
      : slots.stalenessSaleKeptNoneLine(item.name, item.year, saveYear),
}

export interface ReentryRow {
  /** The row's label (already-resolved copy — bucket name or the person's own name). */
  readonly label: string
  /** The formatted figure ("$412,000" / "$2,000 a month"). */
  readonly value: string
}

export interface ReentryView {
  /** The intro's copy key — ROUTE-TRUE (Caddie card #1, pilot-cleared 2026-07-10): an
   *  all-retired household has no paychecks, so "Markets and paychecks move" was the spouse
   *  walker's primary stumble; the retired arm speaks "benefit checks" instead. Decided HERE
   *  (the pure seam, insight 048) off the SAME all-retired predicate the note lines use. */
  readonly introKey: 'reentryIntro' | 'reentryIntroRetired' | 'reentryIntroOwed' | 'reentryIntroOwedRetired'
  /** A plan that owes a fact shows no answer behind the gate: the pages' own lead and their "Still needed" /
   *  "B9 can’t count this yet" lines, printed before the intro (the shared producers; insight 111). Empty
   *  where an answer can show. */
  readonly owedLines: readonly string[]
  /** The two buttons that leave the gate name what is behind it: "my answer", or "my plan" while a fact is owed. */
  readonly affirmLabel: string
  readonly continueLabel: string
  /** Per-bucket balances, PRESENT buckets only (an empty bucket is noise, not a row). */
  readonly balanceRows: readonly ReentryRow[]
  /** The Social Security fold-in rows (one per person with a benefit entered). */
  readonly benefitRows: readonly ReentryRow[]
  /** The calm note lines, in push order — the named fired clocks (app default, tax, state tax,
   *  ACA, Medicare), then the engine-pricing ledger (`report.pricing`: the ONE named method line,
   *  its nameless twin, the Medicare-spending re-confirm), then the contribution clock
   *  (`stalenessDate`), the working-years clock (`stalenessWorkingYears`), the ONE nameless
   *  reference-tables line, the stale-W line (the caller's W-step sentence framed by
   *  `stalenessPayCheckGateLead`, or the `stalenessWorkingYearCost` fallback when none is handed
   *  over) — or, in its place, the typed-below line (U11 walk 6's R1: a fresh typed W below today's
   *  quote, {@link ReentryTypedBelow}), the moved left-over line (build 2's R12: `stalenessLeftOverNote` and the caller's
   *  sentence — or, where a tax, state-tax or working-years line fired, the caller's clause on the
   *  FIRST of them instead, and no line of its own; or, where none fired and the typed-below line is drawn, that line's
   *  own clause: {@link LeftOverHost}), and one budget line per boundary year (empty = nothing to flag). */
  readonly noteLines: readonly ReentryNoteLine[]
  /** Build 2's clause host, decided ONCE, here (obligation (f)): did a tax, state-tax or working-years
   *  line fire — the three lines that carry a moved left over as a clause? The Result reads THIS for its
   *  hero's rules note, never `rulesMoved` (which also fires on the ACA, Medicare, contribution and
   *  app-default clocks, none of which carries it). Independent of whether the left over moved at unlock:
   *  the Result re-reads the live draft, so a left over that moves in the session rides the same host. */
  readonly leftOverClauseHost: boolean
  /** W's door (council `wf_22858e04-f7a` (2)): `section.reentry-door`, the next sibling after the gate's buttons — its
   *  heading, the scope sentence the affirm button is described by, and the route — or `null`: W is neither stale nor
   *  typed below today's quote (U11 walk 6's R1, the update act's door), no sentence was handed over, or the tab cannot
   *  save (a read-only tab has no buttons to route through). */
  readonly door: GateDoor | null
  /** The "~N years since your save" line, or null (absent savedAt / under a year —
   *  SUPPRESSED, never fabricated). */
  readonly elapsedLine: string | null
}

/** Each grouping's read-back label, in the read-back's order (pre-tax, Roth, taxable, HSA, inherited IRAs): the rows walk these keys in
 *  this order. Keyed by the engine's grouping vocabulary, so a grouping added to `KIND_BUCKETS` fails to compile here
 *  until it is named (the Act 5 plan's KTD20; the hand-typed list this replaced would have left its balances unread). */
const BUCKET_LABEL_KEY: Readonly<Record<KindBucket, CopyKey>> = {
  pretax: 'reentryBucketPretax',
  roth: 'reentryBucketRoth',
  taxable: 'reentryBucketTaxable',
  hsa: 'reentryBucketHsa',
  inherited: 'reentryBucketInherited',
}
const READBACK_ORDER = Object.keys(BUCKET_LABEL_KEY) as KindBucket[]

/** The gate's KTD21 sentence, composed by the caller from the HYDRATED draft this report describes
 *  (`workingYearCostStaleLine`: the W step's own note, `workingYearCostStaleNote`, plus build 2's R12
 *  dollars clause and, where the spending rose, what a check at the quote adds, for a "saved" answer waiting
 *  on W — this seam never re-derives the quote): `line` is that line's parts; `door` is the gate's door under its
 *  buttons (`workingYearCostStaleDoor`'s `gate`: the heading, the scope sentence, the route; council
 *  `wf_22858e04-f7a`); and `canChange` is whether the answer will offer the door to change it (a tab that can save)
 *  — the door rides only then. `null` where W is not stale. REQUIRED, never
 *  optional-with-a-default: a caller that forgets it must fail to compile, never fall back to the figure-less line
 *  in silence. */
export interface ReentryPayCheckStale {
  // The stale line's own type, not `Omit<NoteParts, 'door'>`: that Omit over the union accepts `runs`, which
  // `composeReentry` never copies (build 2's whole-file review, round 1, M4).
  readonly line: WorkingYearCostStaleLine
  readonly door: GateDoor
  readonly canChange: boolean
}

/** A gate note line: plain text, or W's stale line as parts (`NotePartsBlock` draws it as a block). `text` is
 *  the parts joined — the block's words in reading order, and its React key (`ReEntry.tsx` keys each note by its
 *  text). */
export type ReentryNoteLine = string | { readonly text: string; readonly parts: NoteParts }

/** The gate's moved left-over sentences (build 2's R12 and KTD9), composed by the caller from the
 *  HYDRATED draft this report describes, both off ONE value of the moved core
 *  (`workingYearLeftOverMoved`): `text` — the line's sentence after `stalenessLeftOverNote`, naming the
 *  stored and the live year-0 figure; `clause` — the same two figures as the clause a fired tax,
 *  state-tax or working-years line carries instead; `canChange` — whether the answer will offer the door
 *  to change it (a tab that can save: the `ReentryPayCheckStale` door law), which adds the door sentence
 *  to the line (never to a hosted clause, whose host line names no door). This seam never reads the
 *  answer and never re-derives either figure. `null` where the left over has not moved.
 *
 *  UNLIKE the W line it has NO figure-less fallback: the report calling the left over moved while
 *  the caller hands no sentence is a wiring fault, and it THROWS. A silent drop would be the silent
 *  stale the house refuses, and a figure-less line would hide the fault behind words written for no
 *  household. WHERE THE THROW LANDS: the one product caller is `IntakeApp`'s hydrate effect, whose
 *  bare catch turns it into the restore-failed face ("That didn’t work. Try again.", the error text
 *  discarded), and every reload re-derives the same report and throws again: the household cannot
 *  open its plan. So the throw must be unreachable BY CONSTRUCTION, never by the caller's care: the
 *  go-live's moved predicate and this sentence both read ONE core over the draft, the way
 *  `isWorkingYearCostStale` and `workingYearCostStaleSentence` both read `workingYearCostStaleness`
 *  (`src/intake/workingYearQuote.ts`); `IntakeApp` computes the core once and builds the fact and these
 *  sentences from that one value. */
export interface ReentryLeftOverStale {
  readonly text: string
  readonly clause: string
  readonly canChange: boolean
}

/** The gate's typed-below line (U11 walk 6's R1), composed by the caller from the HYDRATED draft
 *  (`workingYearCostTypedBelowComposed` on the gate: a fresh TYPED W below today's quote, which the report never
 *  calls stale — a typed figure is never staled on a quote, KTD10 — so this is the only way the gate hears it):
 *  `compose` — the line as parts (the whole-window rebuild's KTD6: one span folds into its opening, a plain note drawn as
 *  its old paragraph; two or more draw one labelled part per run), for whether THIS seam assigned it the moved left
 *  over's clause, and whether it carried it — a closure over the caller's one hydrated draft, so the caller never decides
 *  the host (the walk-9 form council's call (1a), insight 081); `door` — the update act's door under the buttons
 *  (`workingYearCostTypedBelowDoor`), in both forms: `plain`, and `carryingMoved`, whose scope sentence names the moved
 *  fact's noun too; `canChange` — the tab can save (the door rides only then, the {@link ReentryPayCheckStale} door
 *  law). `null` where no fresh typed figure sits below the quote, or the run reads no W. No report fact goes with it: it
 *  is an answer read against today's quote, never a clock, so it feeds neither `anyStale` nor `rulesMoved`. */
export interface ReentryTypedBelow {
  readonly compose: (carriesMoved: boolean) => { readonly parts: NoteParts; readonly carriedMoved: boolean }
  readonly door: { readonly plain: GateDoor; readonly carryingMoved: GateDoor }
  readonly canChange: boolean
}

/** Where the moved left over's fact is said on the gate (the walk-9 form council `wf_9f28e691-1dc`, call (1a);
 *  `docs/plans/features/typed-below-walk9-form-build-spec.md`), decided ONCE, here, from the report and the lines drawn —
 *  an exhaustive Record keys every choice made by it (insight 147):
 *  · `rulesLine` — a tax, state-tax or working-years line fired: the clause rides the first of them (the Result reads
 *    the same decision as `leftOverClauseHost`);
 *  · `typedBelowLine` — no rules line fired, and the typed-below line DRAWN carried the clause (read off the line itself,
 *    never off a branch test): the clause after its counts sentence, no moved note, and its door's scope sentence naming
 *    the fact's noun;
 *  · `ownNote` — neither: the moved note of its own, its lead, its sentence and its door sentence, unchanged (register (r)
 *    stays U12's). Also wherever the typed-below line was offered the clause and was never drawn (W's stale line outranks
 *    it) or was drawn without it: never silence. */
type LeftOverHost = 'rulesLine' | 'typedBelowLine' | 'ownNote'

/** The gate's answer sentences, ONE required named object (build 2's KTD9 one seam down): `costStale` and
 *  `leftOverStale` are read only where the report's fact of the same name is set
 *  (`report.workingYear.costStale`, `report.workingYear.leftOverStale`); `typedBelow` has no fact (see
 *  {@link ReentryTypedBelow}) and is read where W's line is not. Never adjacent positional parameters: a
 *  {@link ReentryPayCheckStale} is assignable to a {@link ReentryLeftOverStale}, so a swapped pair
 *  would compile clean and drop the W sentence for its fallback. Every field REQUIRED, never
 *  optional-with-a-default: a caller that forgets one must fail to compile. */
export interface ReentryAnswerSentences {
  readonly costStale: ReentryPayCheckStale | null
  readonly leftOverStale: ReentryLeftOverStale | null
  readonly typedBelow: ReentryTypedBelow | null
}

export function composeReentry(
  scenario: CurrentScenario,
  report: StalenessReport,
  sentences: ReentryAnswerSentences,
  /** `missingRequiredFacts` of the hydrated draft: not empty, the plan shows no answer once the gate is left. REQUIRED,
   *  like the sentences: a caller that forgets it must fail to compile, never read as "nothing owed". */
  owed: readonly MissingFact[],
  /** The plan's first year once this gate's Update button has moved it; its own first year where that button moves nothing. */
  firstYear: number = scenario.startCalendarYear,
): ReentryView {
  const { costStale: payCheckStale, leftOverStale, typedBelow } = sentences
  // The intro's register (Caddie card #1). It USED to double as the blend note's route-true
  // wording selector; U17 §S4 made the blend clock nameless on both routes, so this predicate
  // now has exactly one consumer (insight 087 — the comment is swept with the code it described).
  const passed = scenario.passed
  const allRetired = livingOf(scenario).every((p) => p.workStatus === 'retired')

  // ── the per-bucket read-back ─────────────────────────────────────────────────────────
  const sums: Record<KindBucket, number> = {
    pretax: 0,
    roth: 0,
    taxable: 0,
    hsa: 0,
    inherited: 0,
  }
  // A saved plan always holds every balance (the codec requires it).
  for (const a of scenario.enteredAccounts) sums[KIND_TO_BUCKET[a.kind]] += a.valueToday ?? 0
  const balanceRows = READBACK_ORDER.flatMap((bucket) =>
    scenario.enteredAccounts.some((a) => KIND_TO_BUCKET[a.kind] === bucket)
      ? [{ label: copy[BUCKET_LABEL_KEY[bucket]], value: `$${formatDollar(sums[bucket])}` }]
      : [],
  )

  // ── the Social Security fold-in ──────────────────────────────────────────────────────
  // `pia` is the persisted ANNUAL real benefit (stored ×12 from the monthly entry) — read
  // back monthly, the frame the statement and the intake asked in.
  // A name saved blank reads "You" or "Your spouse", as on every page. With one of them passed, the one left is "You" in either
  // place, and the other one's figure stays: the survivor benefit rests on it.
  const labelOf = (name: string, i: number): string =>
    passed === undefined ? name.trim() || (i === 0 ? copy.personYou : copy.personSpouse) : i === passed.personIndex ? name.trim() || copy.personSpouse : copy.personYou
  const benefits = scenario.people.flatMap((p, i) =>
    p.pia > 0 ? [{ label: labelOf(p.name, i), value: slots.reentryBenefitMonthly(formatDollar(p.pia / 12)) }] : [],
  )
  // The figures stay as entered; the household's own cut to them is read back beside them.
  const cut = scenario.socialSecurityCutPct
  const benefitRows = benefits.length > 0 && cut !== undefined ? [...benefits, { label: copy.ssCutRow, value: slots.ssCutValue(cut) }] : benefits

  // ── the staleness note lines (U17 §S4 — the three-way, rendered) ────────────────────
  // EVERY named line below rides a predicate `deriveStaleness` has already EXPOSURE-GATED: the
  // clock fired AND the run this report describes actually priced the thing that moved. The
  // silenced bucket reaches no line at all, and the unattributed bucket speaks exactly once,
  // namelessly, at the end. Nothing here re-derives a gate — a second copy of the decision is
  // precisely the drift the split was written to kill.
  const noteLines: ReentryNoteLine[] = []
  // Build 2's clause host (R12, KTD9): the index of the FIRST fired tax, state-tax or working-years line, in
  // push order — the one line a moved left over rides as a clause. No other rules line may host it.
  let clauseHost: number | undefined
  const pushHost = (line: string): void => {
    clauseHost ??= noteLines.length
    noteLines.push(line)
  }
  if (report.spine.appDefaultMoved) {
    // With one of them passed, the share steps down only the cards typed for two and not saved again since.
    const works = passed !== undefined && scenario.people[1 - passed.personIndex]?.workStatus === 'working'
    if (passed === undefined) noteLines.push(copy.stalenessAppDefault)
    else if (passed.savedSince?.retirement === undefined || (works && passed.savedSince?.working === undefined)) noteLines.push(copy.reentryShareMovedOne)
  }
  if (report.controls.taxMoved) pushHost(copy.stalenessTax)
  // S4/S5.4 — the state-tax clock's own line (fires only for a household whose RUN priced a
  // state whose own profile drifted; `deriveStaleness` gates on the injected producer's-output
  // priced state, so a non-priced/'elsewhere'/degenerate-overlay vault never reaches this).
  // Its OWN line, never aliased onto stalenessTax.
  if (report.controls.stateTaxMoved) pushHost(copy.stalenessStateTax)
  // The two healthcare families, each on its own exposure read (insight 086: this is the
  // re-point of the former single `stalenessHealthcare` push, landed in the same commit as the
  // key split). A household exposed to both gets both lines — each is true on its own terms,
  // and a clock that dates BOTH tables (`coverage-year`) raises only the families the run
  // actually priced. THE STRUCTURAL PROMISE these two lines carry: `deriveStaleness` derives
  // both booleans from the same clock→family mapping that bucketed the clock, so a named clock
  // ALWAYS has a line here — `rulesMoved` can never fire an alarm nothing is allowed to explain.
  if (report.healthcare.acaMoved) noteLines.push(copy.stalenessAca)
  if (report.healthcare.medicareMoved) noteLines.push(copy.stalenessMedicare)
  // The price path's own reader outside health (gap 4's leftover (c)): a spending line at its own rate, re-priced by a
  // new edition of the trend table. Off the same mapping, so a named `part-b-trend` on a run with no Medicare has a line.
  if (report.healthcare.ratedSpendingMoved) noteLines.push(copy.stalenessRatedSpending)
  // THE ENGINE'S OWN METHOD (the ledger — `report.pricing`, already exposure-gated upstream): ONE
  // named line over every exposed family (the calm-not-dashboard fold: a line per family would stack
  // up to five sentences on the gate), then at most one nameless twin, then the conditional spending
  // re-confirm. Each is pushed at most once and each text is distinct, so the text-keyed notes
  // (`ReEntry.tsx`) never collide. None of them rides `rulesMoved`.
  if (report.pricing.namedFamilies.length > 0) {
    noteLines.push(pricingLine(report.pricing.namedFamilies))
  }
  if (report.pricing.hedged) noteLines.push(copy.stalenessPricingHedged)
  if (report.pricing.reconfirmMedicareSpending) noteLines.push(copy.stalenessReconfirmMedicareSpending)
  // The contribution clock only, twice-gated upstream: route (this household HAS a date, so the
  // "behind your date" wording is true) and exposure (their run actually prices a contribution
  // stream). (The blend clause left this line — it aggregates or goes silent now.)
  if (report.date.contributionMoved) noteLines.push(copy.stalenessDate)
  // The pay check's U13 clock — the working-years table (payroll tax, the earnings test) — the last
  // NAMED rules line, beside its date-surface sibling. Exposure-gated upstream: the run carries W,
  // the table's one reader, so "the rules for your working years" is true of every household that hears it.
  if (report.workingYear.vintageMoved) pushHost(copy.stalenessWorkingYears)
  // THE AGGREGATE, pushed AT MOST ONCE — `ReEntry.tsx:136-140` keys each note <p> by its own TEXT,
  // so a second push of the same sentence would collide on the React key. One `if` over the
  // whole bucket is the structural guarantee (never a per-clock loop over `.clocks`).
  if (report.unattributed.moved) noteLines.push(copy.stalenessReferenceTables)
  // The pay check's KTD21 — the household's own W answer no longer matches the spending or state it
  // was given against. Not a rules line (it rides `anyStale` only), so it sits with the input
  // re-confirms, before the budget lines. This seam takes no draft and never re-derives the quote:
  // the caller hands it W's one stale line (the W step's own sentence: both figures, the cause, which way
  // it leans — b9-7's U10 Caddie card; plus build 2's dollars clause for a "saved" answer waiting on W,
  // `workingYearCostStaleLine`), and the static figure-less line is only the fallback for a report that
  // calls W stale with no sentence beside it.
  // As parts (council `wf_22858e04-f7a`): the gate's lead and the line's opening, then its labelled segments, drawn as a
  // block in the story column; its door is the view's own field, drawn under the buttons, and only where the tab can save.
  let door: GateDoor | null = null
  // The moved left over's host (call (1a)). The fact without its sentence is the wiring fault `ReentryLeftOverStale`
  // names, whichever host would have said it. A fired rules line hosts it; otherwise the typed-below line is OFFERED it,
  // and whether that line hosts it is read off what was actually drawn (`typedBelowCarried`, below) — never off a second
  // copy of the branch test, which could drift from the branch and leave the fact assigned to a line never drawn (the
  // insight-081 fork). Wherever the line did not carry it, its own note says it: never silence.
  if (report.workingYear.leftOverStale && leftOverStale === null) {
    throw new Error(
      'composeReentry: the report says the left over moved, but no left-over sentence was passed; the caller reads both off one draft',
    )
  }
  let leftOverHost: LeftOverHost | null = !report.workingYear.leftOverStale ? null : clauseHost !== undefined ? 'rulesLine' : 'typedBelowLine'
  let typedBelowCarried = false
  // A PLAN THAT OWES A FACT SHOWS NO ANSWER (the register's *While a fact is still owed…*). W's stale line and the
  // typed-below line both speak of "your answer" ("Your answer still uses…", "…so your answer can look better than it
  // really is"), and the pages draw neither without an answer (`answerNotes.ts` builds a standing line only from an
  // answered draft). So the gate draws neither, and no door; both return with the answer's own standing line once the
  // fact is given. (The staleness report still fires them: an owed plan's exposure is 'unknown', never 'unpriced'.)
  const answerIsOwed = owed.length > 0
  if (answerIsOwed) {
    // nothing: see above
  } else if (report.workingYear.costStale) {
    if (payCheckStale === null) {
      noteLines.push(copy.stalenessWorkingYearCost)
    } else {
      // The survivor part (the walk-8 form spec's U4) rides as the block's closing paragraph; the gate's door is its own
      // section under the buttons, so nothing follows it here.
      const parts: NoteParts = {
        opening: `${copy.stalenessPayCheckGateLead} ${payCheckStale.line.opening}`,
        segments: payCheckStale.line.segments,
        door: null,
        ...(payCheckStale.line.closing === undefined ? {} : { closing: payCheckStale.line.closing }),
      }
      noteLines.push({ text: notePartsText(parts), parts })
      if (payCheckStale.canChange) door = payCheckStale.door
    }
  } else if (typedBelow !== null) {
    // U11 walk 6's R1: a fresh TYPED W below today's quote, in W's place, with the update act's door. The caller builds
    // it only on a fresh W, so it never meets W's stale line; were both handed over, W's line would win, as it does on
    // the Result — the one standing slot there reads them in this order. As parts, the way W's line is pushed (the
    // whole-window rebuild's KTD6): a one-span line is a plain note, drawn as its old paragraph; two or more spans, a block.
    // It is offered the moved clause where no rules line hosts it (call (1a)), and its door names the fact exactly where
    // the line drawn carried it.
    const line = typedBelow.compose(leftOverHost === 'typedBelowLine')
    typedBelowCarried = leftOverHost === 'typedBelowLine' && line.carriedMoved
    noteLines.push({ text: notePartsText(line.parts), parts: line.parts })
    if (typedBelow.canChange) door = typedBelowCarried ? typedBelow.door.carryingMoved : typedBelow.door.plain
  }
  // The fallback (call (1a)): the fact was offered to the typed-below line, and that line was never drawn (W's stale line
  // drawn in its place, or none handed over) or was drawn without the clause, so the fact takes its own note.
  if (leftOverHost === 'typedBelowLine' && !typedBelowCarried) leftOverHost = 'ownNote'
  // Build 2's moved left over (R12): the household's own "saved" answer no longer matches today's
  // year-0 figure. An answer fact like the W line above, never a rules line (it rides `anyStale`
  // only). The report decides, never the caller: a sentence handed over with the fact unset renders
  // nothing (the exposure conjunct may have silenced it), and the fact set with no sentence threw
  // above. ONE CAUSE, ONE LINE (insight 101), its host decided once above: where a tax, state-tax or
  // working-years line fired, the two figures ride the first of them as a clause; where the
  // typed-below line carried them, they are said there; otherwise its own line. A hosted clause adds
  // no door sentence, because its host line names no door (the typed-below line's door names the
  // fact in its scope sentence instead).
  if (leftOverHost !== null && leftOverStale !== null) {
    const sentences = leftOverStale
    const place: Readonly<Record<LeftOverHost, () => void>> = {
      rulesLine: () => {
        // Unreachable without an index: `rulesLine` is chosen exactly where `pushHost` set one.
        if (clauseHost === undefined) throw new Error('composeReentry: the clause host is a fired rules line')
        const host = noteLines[clauseHost]
        // Unreachable: only `pushHost` sets the index, and it pushes the plain rules lines.
        if (typeof host !== 'string') throw new Error('composeReentry: the clause host is a plain rules line')
        noteLines[clauseHost] = `${host} ${sentences.clause}`
      },
      typedBelowLine: () => {},
      ownNote: () => {
        noteLines.push([copy.stalenessLeftOverNote, sentences.text, ...(sentences.canChange ? [copy.stalenessLeftOverGateDoor] : [])].join(' '))
      },
    }
    place[leftOverHost]()
  }
  // One line per boundary YEAR: the copy quotes only the calendar year, so two lines
  // sharing an endYear would render byte-identical sentences (and collide on the render
  // key) — the year carries the whole message once.
  const seenBoundaryYears = new Set<number>()
  for (const line of report.budget.expiredLines) {
    if (seenBoundaryYears.has(line.endCalendarYear)) continue
    seenBoundaryYears.add(line.endCalendarYear)
    noteLines.push(slots.stalenessBudgetLine(line.endCalendarYear))
  }
  // Gap 5's U4 (R15): one line per flagged item dated in or before the year the balances were saved, beside the budget
  // re-confirms (an input re-confirm, counted in `anyStale` by the report), in its flag kind's words (U10). Named with its
  // year (and its amount where it counts money), so two items never read alike; an identical sentence is said once.
  // A home sale from before the first year Update gives the plan takes its own line instead, flagged or not: no year of that plan
  // can hold it, closed or open.
  const saveYear = balancesSaveYear(scenario)
  const leftBehind = (item: OneTimeInflow): boolean => item.kind === 'homeSale' && item.year < firstYear
  const seenOneTime = new Set<string>()
  const pushOneTime = (line: string): void => {
    if (seenOneTime.has(line)) return
    seenOneTime.add(line)
    noteLines.push(line)
  }
  for (const item of scenario.oneTimeInflows ?? []) {
    if (item.kind === 'homeSale' && leftBehind(item)) pushOneTime(slots.stalenessSaleBeforePlanLine(item.name, item.year, firstYear, item.closed === true, firstYear > scenario.startCalendarYear))
  }
  for (const flagged of report.oneTimeMoney.atOrBeforeSave) {
    const item = scenario.oneTimeInflows?.[flagged.index]
    if (item === undefined || leftBehind(item)) continue
    // A sale names what it leaves once it has paid its loans, as its card does.
    const shown = item.kind === 'homeSale' ? { ...item, amountReal: keptAfterLoans(item, salePaidLoans(scenario, priceFrameOf(scenario))) } : item
    pushOneTime(ONE_TIME_GATE_LINE[flagged.flag](shown, saveYear, flagged.inSaveYear))
  }

  // ── the wall-time line (suppressed, never fabricated) ────────────────────────────────
  // Round-half, floor-GATED (Caddie O6, 2026-07-10): a bare floor read a 700-day save as
  // "about a year ago" — systematic ROSIER-direction rounding on a staleness disclosure
  // (the one line whose whole job is "your save is older than you think"). Round-half keeps
  // "about" honest within ±half a year in BOTH directions; the <365-day gate is unchanged
  // (under a year stays suppressed — never fabricated up to "a year ago" by the rounding).
  const years =
    report.elapsed === null || report.elapsed.days < 365
      ? 0
      : Math.round(report.elapsed.days / 365)
  const elapsedLine = years >= 1 ? slots.reentryElapsedYears(years) : null

  // ── a plan that owes a fact: the pages' own lines for it, from their producers ─────────
  // The lead is setup's, beside buttons that do not give the fact ("needs more from you" reads wrong there, the
  // stepper's own ruling, `stepperView.ts`); where no entry can finish the answer, the withheld lead.
  const owedFacts = missingFactLines(owed)
  const owedLead = blockedLeadFor(owed) === copy.answerWithheldLead ? copy.answerWithheldLead : copy.setupMissingLead
  const owedLines = answerIsOwed ? [owedLead, ...[owedFacts.stillNeeded, owedFacts.cannotPrice].filter((l): l is string => l !== null)] : []

  return {
    introKey: answerIsOwed ? (allRetired ? 'reentryIntroOwedRetired' : 'reentryIntroOwed') : allRetired ? 'reentryIntroRetired' : 'reentryIntro',
    owedLines,
    affirmLabel: answerIsOwed ? copy.reentryAffirmCtaPlan : copy.reentryAffirmCta,
    continueLabel: answerIsOwed ? copy.reentryContinueCtaPlan : copy.reentryContinueCta,
    balanceRows,
    benefitRows,
    noteLines,
    elapsedLine,
    leftOverClauseHost: clauseHost !== undefined,
    // Never set while a fact is owed (above): its route names a door "on your answer", and there is no answer page.
    door,
  }
}
