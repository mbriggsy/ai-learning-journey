/**
 * src/ui/screens/retirement/AnalysisRunsFrame.tsx: the one panel body Analysis's Comparisons, Savings and Retirement
 * Details tabs share (plan docs/plans/6-rightcapital-ui-plan.md, RC17; ref 2.10 to 2.12;
 * `rc-analysis/comparisons-tab-retirement-analysis__…10-46-33.png`, `FRAME_comparisons-return-scenario-dropdown-bad-decade.png`).
 *
 * LAYOUT, as RightCapital draws it: the chart's own title centred, a menu of the tab's charts (`ChartTitle`); the future
 * select at the top right (Steady or Rough market, Tax Strategies' own `FutureSelect`); then the chart on the left at
 * about 60% and the key-metric column beside it (the figures in words, then the notes; `split` gives the column the
 * wider share where the notes outrun the chart), stacked under it below the laptop seam. Analysis's frame adds the
 * ACTION ITEMS handle under the panel. A run in flight fades the chart under "Loading…" with its picture kept
 * (`LoadingVeil`). Draws what it is handed and decides nothing.
 *
 * THE R13 CAVEAT rides here, as Confidence's panel carries it (`Analysis.tsx` hands it in), never under the whole grid
 * (the register's *Three "middle" end balances…*, b9-36's measured rung): at the laptop seam and up the grid has two rows,
 * the chart in the first, the key-metric column down both, the caveat in the second under the chart. The notes column
 * sets the panel's height on the tight tabs (Comparisons on `dateshort`: 727.2 of his 731 before the rung), and under
 * the whole grid every note line moved the caveat and the handle; beside the chart it frees about 52 px (674.6), room
 * for one more line of why. The caveat stays last in the DOM, so it still closes the reading for a screen reader (the
 * columns stack in that order below the seam), and in the words branch it closes the words column. Inside the veil it
 * dims while a run refigures, with the rest of the panel.
 */
import { useId, type ReactNode } from 'react'
import { ChartTitle, LoadingVeil } from '../../kit'
import { copy } from '../../copy'
import { verdictDescribedBy } from '../../disclaimerId'
import { FutureSelect } from '../tax/Comparison'
import type { AnalysisFuture } from './analysisRuns'

/** The chart's height in CSS px at his window (one frame down to the handle, plan RC17's fit decision: at 250 the date
 *  route's three-line intro put the handle 4 px past his window on `dip`) and on the phone. */
export const RUNS_CHART_HEIGHT = 236
export const RUNS_PHONE_HEIGHT = 280

export interface AnalysisRunsFrameProps<Id extends string> {
  /** `comparisons`, `savings` or `retirement-details`: the e2e and look hooks. */
  readonly tab: string
  readonly charts: readonly { readonly id: Id; readonly label: string }[]
  readonly chart: Id
  readonly onChart: (chart: Id) => void
  readonly future: AnalysisFuture
  readonly onFuture: (future: AnalysisFuture) => void
  /** The chart, or null where words stand in its place. */
  readonly body: ReactNode | null
  /** The words in the chart's place (rows working out, withheld). */
  readonly words?: string
  readonly metrics: readonly string[]
  readonly notes: readonly string[]
  /** Which future the chart is drawn in, as the notes print it (the view's `caption`, `futureCaption`): the note that
   *  prints it carries an id and the Market picker is described by it (the council of 2026-12-14's item 3; the words
   *  swap with the picker, with no live region). Unmarked where the notes do not print it. */
  readonly caption?: string
  /** A pair that differs in its spending style and another lever (measured ruling 3's C part, b9-100): the line that says
   *  both sides are drawn with spending as entered, FIRST in the key-metric column, before any dollar comparison. */
  readonly lead?: string
  readonly updating: boolean
  /** The laptop split: the chart at about 60% beside the key-metric column (`chart`, the default), or the column wider
   *  (`notes`), for a chart whose notes outrun its height and would push the caveat past his window (Retirement Details'
   *  spending comparison: its notes set the row's height beside a 236 px chart; milestone 4's review, round 2, R2R1). */
  readonly split?: 'chart' | 'notes'
  /** `below` (map gap 9's U8, the Guardrails pair): the body takes the panel's whole width (two charts side by side, each
   *  with its own notes under its plot), and the key metrics and notes follow under it, then the caveat. `beside` (the
   *  default) is every other chart's layout, untouched. */
  readonly layout?: 'beside' | 'below'
  /** A paragraph across the panel over the chart AND its key-metric column (`beside` only; Floor and Ceiling's lead, U11's
   *  B12): in the chart's column a still-working plan's lead took about seven lines and ended the chart at 754.8 and 775.1
   *  of his 731 px (`dateguardrails` on Floor and Ceiling, b9-105); across the panel it takes about four. First in the DOM,
   *  so the reading order is the one it had inside the body. */
  readonly above?: ReactNode
  /** The R13 caveat (`Analysis.tsx`'s one `Caveat`): under the chart, last in the DOM. */
  readonly caveat: ReactNode
}

export function AnalysisRunsFrame<Id extends string>({ tab, charts, chart, onChart, future, onFuture, body, words, metrics, notes, caption, lead, updating, split = 'chart', layout = 'beside', above, caveat }: AnalysisRunsFrameProps<Id>) {
  const captionId = `${useId()}-future`
  const described = caption !== undefined && notes.includes(caption)
  // A note as the frame prints it: the future's caption carries the id the Market picker points at.
  const note = (n: string) => (
    <p key={n} {...(described && n === caption ? { id: captionId } : {})} className="text-label text-stone-600" data-analysis-note="">
      {n}
    </p>
  )
  // The pair's style line, first in the column: a note's look, before the metric it qualifies.
  const leadLine =
    lead === undefined ? null : (
      <p className="text-label text-stone-600" data-analysis-note="" data-analysis-scope-lead="">
        {lead}
      </p>
    )
  return (
    <div className="flex flex-col gap-4 compact:gap-3" data-analysis-panel={tab} data-analysis-chart={chart}>
      <div className="flex flex-col items-center gap-3 laptop:grid laptop:grid-cols-[1fr_auto_1fr]">
        <span aria-hidden="true" className="hidden laptop:block" />
        <div className="flex justify-center text-center">
          <ChartTitle items={charts} value={chart} onValueChange={onChart} />
        </div>
        <div className="flex justify-center laptop:justify-end">
          <FutureSelect value={future} onValueChange={onFuture} {...(described ? { describedBy: captionId } : {})} />
        </div>
      </div>
      {body === null ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center" data-analysis-words="">
          {/* The words stand for the chart's reading, so they name the R13 caveat as the chart would (plan 4.0). */}
          <p className="text-body text-stone-900" aria-describedby={verdictDescribedBy()}>
            {words}
          </p>
          {notes.map(note)}
        </div>
      ) : layout === 'below' ? (
        <LoadingVeil loading={updating} label={copy.analysisRunsWaiting}>
          {/* The body across the panel (its two charts side by side at the seam and up), then the key metrics and the notes,
              then the caveat, in reading order at every width. */}
          <div className="flex flex-col gap-6 compact:gap-4">
            <div className="min-w-0" data-analysis-body="">
              {body}
            </div>
            <div className="flex flex-col gap-2 text-left compact:gap-1.5" data-metrics="">
              {leadLine}
              {metrics.map((m) => (
                <p key={m} className="text-body text-stone-900" data-analysis-metric="">
                  {m}
                </p>
              ))}
              {notes.map(note)}
            </div>
            <div className="min-w-0">{caveat}</div>
          </div>
        </LoadingVeil>
      ) : (
        <LoadingVeil loading={updating} label={copy.analysisRunsWaiting}>
          {above !== undefined ? <div className="mb-3 compact:mb-2">{above}</div> : null}
          {/* Two rows at the seam and up: the chart's own, then one that grows to the notes' height (the notes column
              spans both), its top holding the caveat under the chart. Explicit cells, so the DOM keeps reading order. */}
          <div
            className={`flex flex-col gap-6 laptop:grid laptop:grid-rows-[auto_1fr] laptop:gap-x-10 laptop:gap-y-0 ${split === 'notes' ? 'laptop:grid-cols-[2fr_3fr]' : 'laptop:grid-cols-[3fr_2fr]'}`}
          >
            <div className="min-w-0 laptop:col-start-1 laptop:row-start-1" data-analysis-body="">
              {body}
            </div>
            {/* The paragraphs' gap is 6 px at his window, 8 px elsewhere: the 8 px that buys Comparisons' bold metric its
                fourth line, the whole plan's run-out share (`slots.cmpSteadyLow`; 726.9 of 731 on the ten tightest seeds, b9-63). */}
            <div className="flex flex-col gap-2 text-left laptop:col-start-2 laptop:row-span-2 laptop:row-start-1 laptop:self-center compact:gap-1.5" data-metrics="">
              {leadLine}
              {metrics.map((m) => (
                <p key={m} className="text-body text-stone-900" data-analysis-metric="">
                  {m}
                </p>
              ))}
              {notes.map(note)}
            </div>
            <div className="min-w-0 laptop:col-start-1 laptop:row-start-2 laptop:mt-6 laptop:self-start compact:mt-3">{caveat}</div>
          </div>
        </LoadingVeil>
      )}
      {/* The words branch: the caveat under the words, full width, where PageFrame's slot put it (24 px, 12 px compact). */}
      {body === null ? <div className="mt-2 compact:mt-0">{caveat}</div> : null}
    </div>
  )
}
