/**
 * The many-futures answer's words: the lines for the store's current answer (the shell's live region, Cash Flows'
 * intro box, a page's waiting words and Tax Strategies' fallback through `pinnedPageWords`, and the shell's failure
 * page), and the forms a host reserves room for. None of these hosts has a ring of its own.
 *
 * On a plan that holds a spending style the words are the headline composer's (`../headlineWords.ts`): the count or the date
 * with the style, the one without it, and the price. The price and the spoken string are required fields, so a line can't be
 * built without saying whether it owes one.
 */
import { composeDateSplit } from '../dateSplit'
import { dateOddsText } from '../dateOdds'
import { floorLineText, heroLead } from '../dateHero'
import { headlineReserve, headlineWords, notesUnderDate, type HeadlineContext, type HeadlineWords } from '../headlineWords'
import { outcomeWord } from '../outcomeStates'
import { verdictReadingText } from '../verdictSentence'
import { planClockAnchor } from '../bandAnnotations'
import { copy, slots } from '../copy'
import { lastYearTried } from '@engine/dateSearch'
import { offsetHasPassed } from '@viz/curveMarks'
import { missingFactsView, type PageWords } from '../missingFactDoors'
import { blockedLeadFor, missingFactLines } from '@intake/missingFacts'
import { missingRequiredFacts, type MissingFact } from '@intake/intakeMap'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import type { OutcomeState } from '@shared/model'
import { hostReadingFor } from './whatIfRun'

/** The states an answer's lead can give, and each one's word on a plan that holds no spending style. */
type ReadState = Exclude<OutcomeState, 'indeterminate'>
const READ_STATES: Readonly<Record<ReadState, true>> = { 'on-track': true, borderline: true, 'off-track': true, 'over-funded': true, 'already-failing': true }
const enteredWord = (state: ReadState): string => outcomeWord(state, 'as-entered')!

interface PinnedLines {
  readonly lead: string
  /** What the household's spending style costs, where the lead's count is read with it and owes one (S1): its own line right
   *  after the lead. Null everywhere else. */
  readonly price: string | null
  /** The answer as the shell's live region says it: the lead, and the price with it. */
  readonly spoken: string
  readonly second?: string
  readonly status?: string
  /** The fallback alone: the facts its second line names, for the hosts that draw their doors (`pinnedPageWords`
   *  below: Cash Flows' box and the pages with no answer). The strings above stay the form every other host prints. */
  readonly facts?: readonly MissingFact[]
}

/** A date lead with the date's odds in brackets, right after the sentence that names the date: at the lead's end, or, on a
 *  plan whose year has come, before the sentence that says so. */
const leadWithOdds = (lead: string, odds: string): string => {
  const end = lead.indexOf('. ')
  return end === -1 ? `${lead} (${odds})` : `${lead.slice(0, end)} (${odds})${lead.slice(end)}`
}

/** A lead that owes no price, spoken as it prints. */
const unpriced = (lead: string) => ({ lead, price: null, spoken: lead }) as const

type Answered = Pick<PinnedLines, 'lead' | 'price' | 'spoken' | 'second'>

/** These hosts, as the composer knows them: no ring of their own, so the full voice, on the plan's own clock. */
const pinnedAt = (planClockYears: number): HeadlineContext => ({ host: { kind: 'ringless' }, planClockYears })

/** The composer's words in this box's lines: the lead, its price, and under a date its notes.
 *  `essentials`: the essentials' date line these hosts print beside today's date, where a budget parts the two. */
function pinnedWords(w: HeadlineWords<Answered>, essentials: string | undefined): Answered {
  if (w.kind === 'today') return w.words
  if (w.kind === 'entered') {
    const second = w.essentials ?? essentials
    return { lead: w.lead, price: null, spoken: w.spoken, ...(second !== undefined ? { second } : {}) }
  }
  const notes = notesUnderDate(w, essentials === undefined ? [] : [essentials])
  return { lead: w.ruledLead, price: w.price, spoken: w.spoken, ...(notes !== null ? { second: notes } : {}) }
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
  if (answer.kind === 'pending') return unpriced(copy.workbenchPinnedWorking)
  if (answer.kind === 'date' && answer.outcome.kind === 'dates') {
    const { floor, lifestyle, windowTopYears } = answer.outcome
    const anchor = planClockAnchor(answer.draft.startCalendarYear, wallCalendarYear)
    const split = composeDateSplit(floor, lifestyle)
    const hero = split.kind === 'single' ? split.track : split.lifestyle
    const lead = heroLead(hero, windowTopYears, anchor, snapshot.refiguring)
    const second = split.kind === 'split' ? floorLineText(split, windowTopYears, anchor, snapshot.refiguring) : undefined
    const own = { ...unpriced(hero.kind === 'no-date-in-window' || hero.kind === 'at-typed-stop' ? lead : leadWithOdds(lead, dateOddsText(hero.grade.quantizedLowerBound))), ...(second !== undefined ? { second } : {}) }
    const words = pinnedWords(headlineWords(hostReadingFor(answer), pinnedAt(anchor.yearsSincePlanBuilt), own), second)
    return { ...words, ...(status !== undefined ? { status } : {}) }
  }
  if (answer.kind === 'headline') {
    const state = answer.result.headline.outcomeState
    // Indeterminate is an answer with no reading yet, said in the ring's own words (never "isn't ready" over rows).
    const own = unpriced(state === 'indeterminate' ? copy.snapshotRingNoReading : slots.plainLead(enteredWord(state), verdictReadingText(state, answer.result.headline.xOfTen.value)))
    const words = pinnedWords(headlineWords(hostReadingFor(answer), pinnedAt(0), own), undefined)
    return { ...words, ...(status !== undefined ? { status } : {}) }
  }
  if (answer.kind === 'compute-error') return unpriced(copy.answerError)
  // The fallback (`selectElevatedAnswer`'s: idle, missing facts, a date search that named what it lacks): the facts the
  // answer waits for, by name (plan 4.0: a fact cleared leaves each screen naming what it waits for, not blank).
  const facts = missingRequiredFacts(snapshot.draft)
  const lines = missingFactLines(facts)
  const second = [lines.stillNeeded, lines.cannotPrice].filter((l): l is string => l !== null).join(' ')
  return { ...unpriced(blockedLeadFor(facts)), ...(second !== '' ? { second } : {}), facts }
}

/** The pinned words as a page with no answer prints them (Health Care, Stress Test, Social Security, Tax → Calibration,
 *  Tax Strategies' held Find): the lead, its price and its second line as one run of words, and,
 *  where that sentence is the fallback's
 *  naming facts, the same facts with their doors (`missingFactDoors.ts`), read off the live draft the doors open on. */
export function pinnedPageWords(snapshot: MemoryModelSnapshot, wallCalendarYear: number, readOnly: boolean): PageWords {
  const lines = pinnedLines(snapshot, wallCalendarYear)
  const words = [lines.lead, lines.price, lines.second].filter((l) => l !== null && l !== undefined).join(' ')
  return lines.facts !== undefined && lines.facts.length > 0 ? { words, missing: missingFactsView(lines.facts, snapshot.draft, readOnly) } : { words }
}

/** The forms the box can take before its next answer lands, beside the current one (the hidden copy holds the tallest).
 *  The date route: a lead with no date (settled, and while worked out again) and a dated lead at the
 *  last year B9 tries with the ceiling's odds (and, on a plan opened after its build year, the dated lead's "about now" and
 *  "that year has passed" forms: the U8 review's F8c); a second line as each no-date floor line and a dated floor line at the
 *  same year (and its aged forms). The spine: each verdict word with its reading. On a plan whose answer reads its spending
 *  style, either route: the composer's own lead at its widest figures, its price only where this answer owes one, and the
 *  notes under a date only where this answer prints some, so no line is held blank. Where they typed when they stop: each
 *  verdict word over that stop's odds, and the essentials' odds there, no form of a date. Exported for its tests. */
export function reserveForms(
  snapshot: MemoryModelSnapshot,
  wallCalendarYear: number,
): { readonly leads: readonly string[]; readonly prices: readonly string[]; readonly seconds: readonly string[] } {
  const { answer } = snapshot
  if (answer.kind === 'date' && answer.outcome.kind === 'dates') {
    const top = answer.outcome.windowTopYears
    const anchor = planClockAnchor(answer.draft.startCalendarYear, wallCalendarYear)
    const ahead = Math.max(1, top - anchor.yearsSincePlanBuilt)
    const topYear = lastYearTried(anchor.startCalendarYear, top)
    const { lifestyle } = answer.outcome
    const typed = lifestyle.kind === 'at-typed-stop' ? lifestyle.atStop.offsetYears : null
    const passed = typed !== null && offsetHasPassed(typed, anchor.yearsSincePlanBuilt) ? anchor.startCalendarYear + typed : null
    const seconds = typed !== null ? [slots.typedEssentials(slots.withOddsAtCeiling()), slots.typedEssentials(slots.withOdds(slots.xOfTen(9)))] : [
      slots.dateFloorNotWithinEither(topYear),
      slots.dateFloorNotWithin(topYear),
      slots.dateFloorNotWithinRefiguring(topYear),
      slots.dateFloorCoveredAnchored(topYear, slots.dateFloorOdds(10), true),
      slots.dateFloorCoveredAnchored(topYear, slots.dateFloorOdds(9), true),
      ...(anchor.yearsSincePlanBuilt > 0
        ? [
            slots.dateFloorCoveredPast(topYear, slots.dateFloorOdds(10), true),
            slots.dateFloorCoveredNow(topYear, slots.dateFloorOdds(10), true),
          ]
        : []),
    ]
    const leads = typed !== null ? (Object.keys(READ_STATES) as ReadState[]).map((state) => slots.typedLead(enteredWord(state), slots.withOddsAtCeiling(), passed)) : [
      slots.noDateInWindow(topYear),
      slots.noDateInWindowRefiguring(topYear),
      leadWithOdds(slots.dateInYearsAnchored(ahead, topYear), slots.withOddsAtCeiling()),
      leadWithOdds(slots.dateInYearsAnchored(ahead, topYear), slots.withOdds(slots.xOfTen(9))),
      ...(anchor.yearsSincePlanBuilt > 0
        ? [leadWithOdds(slots.dateInYearsPast(topYear), slots.withOddsAtCeiling()), leadWithOdds(slots.dateInYearsNow(topYear), slots.withOddsAtCeiling())]
        : []),
    ]
    const reading = hostReadingFor(answer)
    const held = (own: { readonly lead?: string }) => headlineReserve(reading, pinnedAt(anchor.yearsSincePlanBuilt), own)
    const w = held({})
    if (w.kind === 'today') return { leads, prices: [], seconds }
    // The style not worked out: today's forms, each with the composer's sentence after it. The essentials' date alone: the
    // composer's one lead.
    if (w.kind === 'entered') return { leads: [...new Set(leads.flatMap((lead) => ((h) => (h.kind === 'entered' ? [h.lead] : []))(held({ lead }))))], prices: [], seconds }
    const split = composeDateSplit(answer.outcome.floor, answer.outcome.lifestyle).kind === 'split'
    const notes = (split ? seconds : [null]).map((line) => notesUnderDate({ ...w, essentials: null }, line === null ? [] : [line]))
    return { leads: [w.ruledLead], prices: w.price === null ? [] : [w.price], seconds: notes.filter((line) => line !== null) }
  }
  if (answer.kind === 'headline') {
    const w = headlineReserve(hostReadingFor(answer), pinnedAt(0), {})
    if (w.kind === 'today') return { leads: (Object.keys(READ_STATES) as ReadState[]).map((state) => slots.plainLead(enteredWord(state), verdictReadingText(state, 9))), prices: [], seconds: [] }
    if (w.kind === 'entered') return { leads: [w.lead], prices: [], seconds: [] }
    return { leads: [w.ruledLead], prices: w.price === null ? [] : [w.price], seconds: [] }
  }
  return { leads: [], prices: [], seconds: [] }
}
