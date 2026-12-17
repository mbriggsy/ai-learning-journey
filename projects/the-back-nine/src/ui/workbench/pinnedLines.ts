/**
 * The many-futures answer's words: the lines for the store's current answer (the shell's live region, Cash Flows'
 * intro box, a page's waiting words and Tax Strategies' fallback through `pinnedPageWords`, and the shell's failure
 * page), and the forms a host reserves room for. Moved out of the room's `PinnedAnswer.tsx` by Act 6's RC0; the interim pages' intro box that drew
 * it left with RC13b.
 */
import { composeDateSplit } from '../dateSplit'
import { dateOddsText } from '../dateOdds'
import { floorLineText, heroLead } from '../dateHero'
import { outcomeWord } from '../outcomeStates'
import { verdictReadingText } from '../verdictSentence'
import { planClockAnchor } from '../bandAnnotations'
import { copy, slots } from '../copy'
import { missingFactsView, type PageWords } from '../missingFactDoors'
import { blockedLeadFor, missingFactLines } from '@intake/missingFacts'
import { missingRequiredFacts, type MissingFact } from '@intake/intakeMap'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import type { OutcomeState } from '@shared/model'
import { dateLeadAsEntered, leadAsEntered, leadReserveAsEntered, planRuleLower } from '../screens/retirement/probabilityView'
import { planRuleName } from '../spendingStyleName'

/** The states an answer's lead can give, and each one's word: the lead here reads the plan as entered. */
type ReadState = Exclude<OutcomeState, 'indeterminate'>
const READ_STATES: Readonly<Record<ReadState, true>> = { 'on-track': true, borderline: true, 'off-track': true, 'over-funded': true, 'already-failing': true }
const enteredWord = (state: ReadState): string => outcomeWord(state, 'as-entered')!

interface PinnedLines {
  readonly lead: string
  readonly second?: string
  readonly status?: string
  /** The fallback alone: the facts its second line names, for the hosts that draw their doors (`pinnedPageWords`
   *  below: Cash Flows' box and the pages with no answer). The strings above stay the form every other host prints. */
  readonly facts?: readonly MissingFact[]
}

/** The pinned box's words for the store's current answer. Exported for its tests. */
export function pinnedLines(snapshot: MemoryModelSnapshot, wallCalendarYear: number): PinnedLines {
  const { answer } = snapshot
  // The status beside the label: worked out again, else a provisional answer says so (the hero's own tag), on either
  // route. A split date's second line is its floor line, so the tag never rides there (the U8 review's C NEW-1).
  const resolved = answer.kind === 'date' || answer.kind === 'headline'
  const status = snapshot.refiguring
    ? copy.workbenchPinnedRefiguring
    : resolved && answer.tier === 'provisional'
      ? copy.answerProvisionalTag
      : undefined
  if (answer.kind === 'pending') return { lead: copy.workbenchPinnedWorking }
  if (answer.kind === 'date' && answer.outcome.kind === 'dates') {
    const { floor, lifestyle, windowTopYears } = answer.outcome
    const anchor = planClockAnchor(answer.draft.startCalendarYear, wallCalendarYear)
    const split = composeDateSplit(floor, lifestyle)
    const hero = split.kind === 'single' ? split.track : split.lifestyle
    const lead = heroLead(hero, windowTopYears, anchor, snapshot.refiguring)
    const odds = hero.kind === 'no-date-in-window' ? '' : ` (${dateOddsText(hero.grade.quantizedLowerBound)})`
    const second = split.kind === 'split' ? floorLineText(split, windowTopYears, anchor, snapshot.refiguring) : undefined
    // R23 (gap 9's U9, D3): on a plan that holds a style, the Analysis tabs' own date lead tail, from the one composer.
    return { lead: dateLeadAsEntered(`${lead}${odds}`, answer), ...(second !== undefined ? { second } : {}), ...(status !== undefined ? { status } : {}) }
  }
  if (answer.kind === 'headline') {
    const state = answer.result.headline.outcomeState
    // Indeterminate is an answer with no reading yet, said in the ring's own words (never "isn't ready" over rows).
    // R23 (gap 9's U9, D3): on a plan that holds a style, the Analysis tabs' own as-entered lead, from the one composer
    // (with the rule's count and grade where the headline's own run reads that count lower).
    const rule = planRuleName(answer.draft)
    const reading = state === 'indeterminate' ? null : { word: enteredWord(state), text: verdictReadingText(state, answer.result.headline.xOfTen.value) }
    const lead = reading === null ? copy.snapshotRingNoReading : rule === null ? `${reading.word}: ${reading.text}` : leadAsEntered(reading.word, reading.text, rule, planRuleLower(answer))
    return { lead, ...(status !== undefined ? { status } : {}) }
  }
  if (answer.kind === 'compute-error') return { lead: copy.answerError }
  // The fallback (`selectElevatedAnswer`'s: idle, missing facts, a date search that named what it lacks): the facts the
  // answer waits for, by name (plan 4.0: a fact cleared leaves each screen naming what it waits for, not blank).
  const facts = missingRequiredFacts(snapshot.draft)
  const lines = missingFactLines(facts)
  const second = [lines.stillNeeded, lines.cannotPrice].filter((l): l is string => l !== null).join(' ')
  return { lead: blockedLeadFor(facts), ...(second !== '' ? { second } : {}), facts }
}

/** The pinned words as a page with no answer prints them (Health Care, Stress Test, Social Security, Tax → Calibration,
 *  Tax Strategies' held Find): the lead and its second line as one sentence, and, where that sentence is the fallback's
 *  naming facts, the same facts with their doors (`missingFactDoors.ts`), read off the live draft the doors open on. */
export function pinnedPageWords(snapshot: MemoryModelSnapshot, wallCalendarYear: number, readOnly: boolean): PageWords {
  const lines = pinnedLines(snapshot, wallCalendarYear)
  const words = lines.second !== undefined ? `${lines.lead} ${lines.second}` : lines.lead
  return lines.facts !== undefined && lines.facts.length > 0 ? { words, missing: missingFactsView(lines.facts, snapshot.draft, readOnly) } : { words }
}

/** The forms the box can take before its next answer lands, beside the current one (the hidden copy holds the tallest).
 *  The date route: a lead with no date in the window (settled, and while worked out again) and a dated lead at the
 *  window's top with the ceiling's odds (and, on a plan opened after its build year, the dated lead's "now" and "come
 *  and gone" forms: the U8 review's F8c); a second line as each no-date floor line and a dated floor line at the
 *  window's top (and its aged forms). The spine: each verdict word with its reading. Exported for its tests. */
export function reserveForms(snapshot: MemoryModelSnapshot, wallCalendarYear: number): { readonly leads: readonly string[]; readonly seconds: readonly string[] } {
  const { answer } = snapshot
  if (answer.kind === 'date' && answer.outcome.kind === 'dates') {
    const top = answer.outcome.windowTopYears
    const anchor = planClockAnchor(answer.draft.startCalendarYear, wallCalendarYear)
    const ahead = Math.max(1, top - anchor.yearsSincePlanBuilt)
    const topYear = anchor.startCalendarYear + top
    const styled = (l: string): string => dateLeadAsEntered(l, answer)
    return {
      leads: [
        slots.noDateInWindow(top),
        slots.noDateInWindowRefiguring(top),
        `${slots.dateInYearsAnchored(ahead, topYear)} (${slots.withOddsAtCeiling()})`,
        `${slots.dateInYearsAnchored(ahead, topYear)} (${slots.withOdds(slots.xOfTen(9))})`,
        ...(anchor.yearsSincePlanBuilt > 0
          ? [`${slots.dateInYearsPast(topYear)} (${slots.withOddsAtCeiling()})`, `${slots.dateInYearsNow(topYear)} (${slots.withOddsAtCeiling()})`]
          : []),
      ].map(styled),
      seconds: [
        slots.dateFloorNotWithinEither(top),
        slots.dateFloorNotWithin(top),
        slots.dateFloorNotWithinRefiguring(top),
        slots.dateFloorCoveredAnchored(ahead, topYear, slots.withOddsAtCeiling(), true),
        slots.dateFloorCoveredAnchored(ahead, topYear, slots.withOdds(slots.xOfTen(9)), true),
        ...(anchor.yearsSincePlanBuilt > 0
          ? [
              slots.dateFloorCoveredPast(topYear, slots.withOddsAtCeiling(), true),
              slots.dateFloorCoveredNow(topYear, slots.withOddsAtCeiling(), true),
            ]
          : []),
      ],
    }
  }
  if (answer.kind === 'headline') {
    const states = Object.keys(READ_STATES) as ReadState[]
    // A styled plan's lead takes the as-entered form the Analysis tabs hold (one helper), so the box never grows at a landing.
    const rule = planRuleName(answer.draft)
    return {
      leads: states.map((state) => (rule === null ? `${enteredWord(state)}: ${verdictReadingText(state, 9)}` : leadReserveAsEntered(state, enteredWord(state), verdictReadingText(state, 9), rule))),
      seconds: [],
    }
  }
  return { leads: [], seconds: [] }
}
