/**
 * src/ui/screens/retirement/confidenceView.ts: Retirement → Analysis → Confidence's one pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC7; ref 2.9; `rc-analysis/confidence-tab-retirement-analysis__…png`,
 * `FRAME_confidence-legend-toggled-median-only.png`). `Confidence.tsx` draws what this returns and decides nothing: every
 * honesty decision of the tab lives here (insight 048: a rule inline in a render is untested). The page's title, intro,
 * states and R13 caveat are Probability's (`probabilityView.ts`): the two tabs are one page, one answer.
 *
 * THE FAN. "Your plan’s range of savings": the plan's own fan full size, the same chart and the same words as Snapshot's
 * card (`fanLabels`, `fanOptions.ts`), already cut where the cohort thins (`answerView.ts`'s `spineBand` and `dateBand`,
 * the cut kept: plan 4.0's disclosure map), with its named moments (`deriveSpineBandAnnotations`, or on the working route
 * `deriveDateBandAnnotations`, which carries the stop-year marker at the band's `offsetYears`; an aged plan's "Plan start"
 * and "Today"). It reads the plan only: a what-if run carries no fan, so the title names your plan and takes no picker.
 *
 * THE RUN-OUT SHARE (retired route only). Under the fan, on its time axis (the first person's age or the calendar year,
 * the Display drawer's choice, `src/ui/displaySettings.ts`; its words say "age" or "year" with it), how many futures in every 100 have run out of
 * money by each year: the count of `distribution.depletionYears` that are real depletions (`isDepleted`: the
 * never-depleted sentinel never counts) and fell in a year before that one, over every path the run made. A path that
 * depletes in simulated year d is at $0 at the end of that year, which the fan's grid calls `yearsFromNow` d + 1
 * (`decumulation.ts`, `simulate.ts`'s fan fold), so by year x the run-out count is the depletions with d < x. Over the
 * plan's whole horizon that is every depletion, so its share is exactly 1 − `survivalFraction`. The words are
 * "about N of 100 futures" from a WHOLE-COUNT rounding of count × 100 ÷ paths (integer arithmetic first, so a share that
 * sits on .5 rounds the same on every engine), with the edges worded apart (`runOutShare`): fewer than 1 of 100 (rounds
 * below 1, none run out included: a sample's zero is a bound, never "no future", the false certainty the 10-of-10 clamp
 * refuses; never "0 of 100"), more than 99 of 100 (rounds to 100 while some future holds), every future. Never a
 * percent, never the X-of-10 slots (a 3% share would round to a false "0 of 10").
 *
 * THE KEY-METRIC COLUMN. Retired: the share by the last year the fan draws (the age the "Plan ends" moment names) and
 * the share over the whole plan (with no spending style, the one the ring's count reads), then the page's notes as Probability carries them (the
 * Medicare affirmation, the state clause) and its footnotes. Working: the same two lines at the
 * fan's own stop year (the finish plan's step 6), on whichever spending the fan draws, then the same notes. On an aged plan (the fan draws "Plan
 * start") the column carries the premise (`fanPremise`) first, with its door to the balances drawer where the tab can write.
 *
 * UNDER THE FAN, on the working route: the track note (`bandTrackNote`), whose world the range prices. In future dollars, on
 * either route: the lines that say so (`fanInFutureDollars`), there and not in the column, which has no room at his window.
 *
 * A PLAN THAT HOLDS A SPENDING STYLE (R23; U11 round 1, D2): both charts are drawn without it, as every chart of your
 * plan's own years is, and the shared lead over the tabs speaks of the count only. All retired, the share by the last year
 * drawn says so before its count, as the run-out chart's title and name do, and the column says it of both charts after
 * their own lines ("These charts…"). The whole plan's share is the one figure here read both ways: with the style, on the
 * count of run-outs the lead reads (`SpendingRuleFacts.runOuts`), and without it, in one sentence
 * (`slots.styledRunOutsWhole`), wherever anyone runs out either way; a style not worked out leaves the share without it. Still working, the fan's own note says it, with the year work stops there, so the column says
 * nothing of it. On either route the column takes a wider share, 2 in 5 (`split` 'notes'; the chart keeps 3; the
 * comparing tabs' give, `planStyleSplit`, goes to 3 in 5): measured at his window, the narrow column put the caveat at
 * 762.9 of 731 on `floorceiling` with that line, the wide one at 681.8 (`budgetguardrails`, the tightest, at 730.3).
 */
import { ownRatesLineOf } from '../../ownRatesLine'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import { isDepleted, type BandFan } from '@shared/model'
import type { XAnnotation } from '@viz/bandData'
import type { FanLabels } from '@viz/charts/fanOptions'
import type { RunOutLabels, RunOutPoint } from '@viz/charts/runOutOptions'
import type { AnswerNotes } from '../../answerNotes'
import { selectElevatedAnswer } from '../../answerView'
import { secondAge, answerBeforeMove } from '../../bandAnnotations'
import { copy, slots } from '../../copy'
import type { TimeAxis } from '../../displaySettings'
import { bandTrackNote, fanInFutureDollars, fanNoDateWords, fanPremise, type FanPremise } from '../../fanNotes'
import { runOutShare } from '../../runOutShare'
import { hostReadingFor } from '../../workbench/whatIfRun'
import { planRuleName } from '../../spendingStyleName'
import { chartWords, fanLabels } from '../dashboard/snapshotView'

// ── The run-out share ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * The run-out count by each year on the fan's grid, 0 through `lastYear`: `counts[x]` is the paths whose depletion year
 * is a real one (the sentinel never counts) and earlier than x. Non-decreasing by construction.
 */
export function runOutCounts(depletionYears: readonly number[], lastYear: number): readonly number[] {
  const byYear = new Array<number>(lastYear + 1).fill(0)
  for (const d of depletionYears) if (isDepleted(d) && d + 1 <= lastYear) byYear[d + 1]!++
  for (let x = 1; x <= lastYear; x++) byYear[x]! += byYear[x - 1]!
  return byYear
}

// ── The view ────────────────────────────────────────────────────────────────────────────────────────────────────

export interface RunOutView {
  /** Printed over the chart (it names the chart's one series and its axis). */
  readonly title: string
  readonly points: readonly RunOutPoint[]
  readonly labels: RunOutLabels
}

export type ConfidenceView =
  | {
      readonly kind: 'chart'
      readonly route: 'headline' | 'date'
      readonly title: string
      readonly fan: BandFan
      readonly moments: readonly XAnnotation[]
      readonly labels: FanLabels
      /** The fan's own run's run-outs; absent only where that run carries none. */
      readonly runOut?: RunOutView
      /** Working route only: whose world the range prices (`bandTrackNote`), under the fan. */
      readonly trackNote?: string
      /** Present while the fan is in future dollars: the lines that say so and what that means, under the fan. */
      readonly dollarLines?: readonly string[]
      /** An aged plan: the modelled years' premise and its door (`fanPremise`), heading the key-metric column. */
      readonly premise?: FanPremise
      readonly metrics: readonly string[]
      readonly footnotes: readonly string[]
      /** The key-metric column at 2 in 5 (from 3 in 10; the chart stays the wider), where your plan holds a spending
       *  style (the header). */
      readonly split?: 'notes'
    }
  | {
      /** No fan to draw (no invested money, no date in the window, no answer yet): the words in its place. */
      readonly kind: 'words'
      readonly title: string
      readonly words: string
      readonly metrics: readonly string[]
      readonly footnotes: readonly string[]
    }

export interface ConfidenceInput {
  readonly snapshot: MemoryModelSnapshot
  readonly notes: AnswerNotes
  readonly onRetry: () => void
  /** A read-only tab: the premise carries no door. */
  readonly readOnly: boolean
  /** The Display drawer's time axis (`displaySettings.ts`): both charts' x axis on the first person's age or the year. */
  readonly timeAxis: TimeAxis
  /** The drawer's future dollars: the fan turns, and nothing else here holds a figure of a year (`fanInFutureDollars`).
   *  Absent, today's. */
  readonly futureDollars?: boolean
}

/** The run-out chart's view and the two metric sentences, from a retired run. */
function retiredRunOut(
  depletionYears: readonly number[],
  lastDrawn: number,
  ageA: number,
  ageB: number,
  labels: FanLabels,
  timeAxis: TimeAxis,
  /** The spending style your plan holds, which the count leaves out; null with none. */
  rule: string | null,
  /** How many of the plan's futures run out with that style; null where it was not read, or there is none. */
  styled: { readonly runOuts: number; readonly futures: number } | null,
): { readonly view: RunOutView; readonly lines: readonly string[] } | null {
  const paths = depletionYears.length
  if (paths === 0 || lastDrawn < 1) return null
  const counts = runOutCounts(depletionYears, lastDrawn)
  const points: RunOutPoint[] = counts.map((count, x) => {
    const share = runOutShare(count, paths)
    return {
      x,
      per100: (count * 100) / paths,
      tip: [labels.agesAt(x), slots.confidenceRunOutTip(share.words)].join('<br>'),
      sentence: slots.confidenceRunOutPoint(labels.agesAt(x), share.words),
    }
  })
  const atEnd = runOutShare(counts[lastDrawn]!, paths)
  const wholeCount = depletionYears.filter(isDepleted).length
  const whole = runOutShare(wholeCount, paths)
  // One question, one answer: where the charts reach the plan's end their last point IS the whole plan's share and is
  // said once; where they stop short (the cohort cut) the whole plan's share names its span, never a second answer.
  const sameSpan = counts[lastDrawn] === wholeCount
  // The same share with the style beside it, wherever anyone runs out either way.
  const both = rule === null || styled === null || (wholeCount === 0 && styled.runOuts === 0) ? null : slots.styledRunOutsWhole(rule, runOutShare(styled.runOuts, styled.futures), whole)
  const years = timeAxis === 'years'
  const named = (words: string): string => (rule === null ? words : slots.confidenceRunOutWithout(words, rule))
  return {
    view: {
      title: named(slots.confidenceRunOutTitle(years ? 'year' : 'age')),
      points,
      labels: {
        yTick: (n) => String(n),
        tickAt: labels.tickAt,
        description: slots.confidenceRunOutDescription(years ? 'year' : 'age'),
        words: chartWords(named(years ? copy.confidenceRunOutNameYear : copy.confidenceRunOutName)),
      },
    },
    lines: sameSpan
      ? [both ?? slots.confidenceRunOutWhole(whole.words, whole.plural, rule, Number.isNaN(ageB))]
      : [
          slots.confidenceRunOutBy(ageA + lastDrawn, ageB + lastDrawn, atEnd.words, atEnd.plural, rule),
          slots.confidenceRunOutWholePast(ageA + lastDrawn, ageB + lastDrawn, whole.words, whole.plural, rule, both),
        ],
  }
}

/** The line saying why the charts stop short of the plan, where the drawn fan ends before the engine's (the cohort
 *  cut, `truncateFanAtThinCohort`): the right-hand moment then says "Range ends", never "Plan ends". `charts`: how
 *  many the tab draws (U11 round 2's C5). */
function cutNote(raw: BandFan | undefined, lastDrawn: number, ageA: number, ageB: number, charts: 1 | 2): readonly string[] {
  const rawLast = raw?.byYear[raw.byYear.length - 1]?.yearsFromNow
  return rawLast !== undefined && lastDrawn < rawLast ? [slots.confidenceCutNote(ageA + lastDrawn, ageB + lastDrawn, charts)] : []
}

export function confidenceView({ snapshot, notes, onRetry, readOnly, timeAxis, futureDollars = false }: ConfidenceInput): ConfidenceView {
  const title = copy.confidenceChartTitle
  // The page's notes, as Probability's key-metric column carries them; its footnote row likewise.
  const noteLines: string[] = []
  const rates = snapshot.answer.kind === 'headline' || snapshot.answer.kind === 'date' ? ownRatesLineOf(snapshot.answer.draft) : null
  if (rates !== null) noteLines.push(rates)
  if (notes.medicarePriced !== null) noteLines.push(notes.medicarePriced.affirmation)
  if (notes.stateNote !== null) noteLines.push(notes.stateNote)
  const footnotes: string[] = []
  if (notes.medicarePriced !== null) footnotes.push(notes.medicarePriced.residual)
  if (notes.medicarePricedNote && notes.medicareExtrasTypicalNote !== undefined) footnotes.push(notes.medicareExtrasTypicalNote)

  const words = (w: string): ConfidenceView => ({ kind: 'words', title, words: w, metrics: noteLines, footnotes })
  const answer = snapshot.answer
  if (answer.kind !== 'headline' && answer.kind !== 'date') return words(copy.snapshotFanWaiting)
  const draft = answer.draft
  const ageA = draft.people[0]?.currentAge
  const ageB = secondAge(draft)
  const elevated = selectElevatedAnswer(snapshot, onRetry, notes.planClock)
  // Your plan's spending style, where it holds one (R23; the header says what it changes here).
  const rule = planRuleName(draft)
  const split = rule === null ? {} : { split: 'notes' as const }
  const premiseFor = (moments: readonly XAnnotation[]): { premise?: FanPremise } => {
    const premise = answerBeforeMove(snapshot) ? null : fanPremise(moments, notes.agedBalancesYear, notes.planClock.startCalendarYear, readOnly)
    return premise === null ? {} : { premise }
  }
  const drawn = (fan: BandFan): { fan: BandFan; dollarLines?: readonly string[] } => {
    if (!futureDollars) return { fan }
    const turned = fanInFutureDollars(fan, draft)
    return { fan: turned.fan, dollarLines: [copy.displayFanHere, ...turned.lines] }
  }

  if (elevated.kind === 'spine' && elevated.view.kind === 'reading' && answer.kind === 'headline') {
    const fan = elevated.view.band
    const moments = elevated.view.bandAnnotations
    if (fan === undefined || moments === undefined || ageA === undefined || ageB === undefined) return words(copy.snapshotFanNone)
    const labels = fanLabels(draft, ageA, ageB, timeAxis, futureDollars)
    const lastDrawn = fan.byYear[fan.byYear.length - 1]!.yearsFromNow
    const headline = hostReadingFor(answer)
    const run = retiredRunOut(answer.result.distribution.depletionYears, lastDrawn, ageA, ageB, labels, timeAxis, rule, headline.kind === 'retired' ? headline.facts : null)
    const charts = run !== null ? 2 : 1
    const cut = cutNote(answer.result.distribution.bandFan, lastDrawn, ageA, ageB, charts)
    const basis = rule === null ? [] : [charts === 2 ? slots.confidenceStylePlan(rule) : slots.analysisStylePlan(rule)]
    return {
      kind: 'chart',
      route: 'headline',
      title,
      ...drawn(fan),
      moments,
      labels,
      ...(run !== null ? { runOut: run.view } : {}),
      ...premiseFor(moments),
      // Where the run-out lines speak in two, the second already says why the charts stop; where they speak in one (no
      // future runs out past the cut, so the last point IS the whole plan's share) or not at all, the cut line follows.
      metrics: [...(run !== null ? run.lines : []), ...(run === null || run.lines.length < 2 ? cut : []), ...basis, ...noteLines],
      footnotes,
      ...split,
    }
  }
  if (elevated.kind === 'date' && elevated.view.kind === 'dates') {
    const v = elevated.view
    const noDate = v.floor.kind === 'no-date-in-window' && v.lifestyle.kind === 'no-date-in-window'
    const fan = v.band?.fan
    const moments = v.bandAnnotations
    if (fan === undefined || moments === undefined || ageA === undefined || ageB === undefined) return words(noDate ? fanNoDateWords(v) : copy.snapshotFanNone)
    const trackNote = bandTrackNote(v, futureDollars)
    const labels = fanLabels(draft, ageA, ageB, timeAxis, futureDollars)
    const lastDrawn = fan.byYear[fan.byYear.length - 1]!.yearsFromNow
    const outcome = answer.kind === 'date' && answer.outcome.kind === 'dates' ? answer.outcome : undefined
    // The fan's own run, so both charts are one stop year and one spending. A style's own date can be another year, so its
    // count never joins this one in a sentence: with a style held, the words say the count is without it.
    const at = outcome?.atDate
    const run = at === undefined ? null : retiredRunOut(at.depletionYears, lastDrawn, ageA, ageB, labels, timeAxis, rule, null)
    const cut = cutNote(outcome?.band?.fan, lastDrawn, ageA, ageB, run !== null ? 2 : 1)
    return {
      kind: 'chart',
      route: 'date',
      title,
      ...drawn(fan),
      moments,
      labels,
      ...(run !== null ? { runOut: run.view } : {}),
      ...(trackNote !== null ? { trackNote } : {}),
      ...premiseFor(moments),
      metrics: [
        ...(run !== null ? run.lines : []),
        ...(run !== null && at?.track === 'floor' ? [copy.confidenceRunOutEssentials] : []),
        ...(run === null || run.lines.length < 2 ? cut : []),
        ...noteLines,
      ],
      footnotes,
      ...split,
    }
  }
  return words(copy.snapshotFanWaiting)
}
