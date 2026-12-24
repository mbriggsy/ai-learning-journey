/**
 * src/ui/screens/retirement/Confidence.tsx: the Confidence tab's panel (plan docs/plans/6-rightcapital-ui-plan.md, RC7;
 * ref 2.9; `rc-analysis/confidence-tab-retirement-analysis__…png`, `FRAME_confidence-legend-toggled-median-only.png`).
 * Draws `confidenceView.ts`'s view and decides nothing.
 *
 * LAYOUT, as RightCapital draws it: the chart's title centred over the fan, the fan full width with its legend under it
 * (each tier toggles; with the ranges hidden the axis zooms to the median, `fanOptions.ts`). B9 adds, under the fan on
 * the retired route, the small run-out chart on the same age axis (its plot margins handed over from the fan as it
 * draws, so a year sits under the same year; until the fan has drawn once the run-out chart's seat is held empty), and
 * the key-metric column beside the charts, stacked under them below the 68rem seam. No
 * ACTION ITEMS handle on this tab: the fan reads your plan only (a what-if run carries no fan), so a what-if edited here
 * would change nothing on it.
 *
 * Both charts ride Highcharts' lazy chunk (Snapshot's rule): jsdom and the shell's other pages never evaluate it.
 */
import { lazy, Suspense, useCallback, useState } from 'react'
import type { PlotBox } from '@viz/charts/fanOptions'
import { ChartTitle, useCompact } from '../../kit'
import { copy } from '../../copy'
import type { ConfidenceView } from './confidenceView'
import { ChartBoundary } from '../ChartBoundary'
import { FanPremiseLine } from '../FanPremiseLine'

const FanChart = lazy(() => import('@viz/charts/FanChart').then((m) => ({ default: m.FanChart })))
const RunOutChart = lazy(() => import('@viz/charts/RunOutChart').then((m) => ({ default: m.RunOutChart })))

/** The fan's height in CSS px, and the run-out chart's (the one frame at his window, measured on `retired`). */
export const CONFIDENCE_FAN_HEIGHT = 270
export const CONFIDENCE_RUN_OUT_HEIGHT = 110
/** The same two at his window while someone works: the headline above and the note under the fan take the rest of the
 *  frame (measured on the working seeds, `dateguardrails` the tallest). */
export const CONFIDENCE_WORKING_COMPACT = { fan: 214, runOut: 86 } as const
/** The fan at his window while it is in future dollars, by route: the lines under it take the difference. While someone works
 *  there is none to give (at 150 the labels stood on each other), so the page scrolls a little instead. */
export const CONFIDENCE_FUTURE_COMPACT_FAN = { headline: 208, date: CONFIDENCE_WORKING_COMPACT.fan } as const

const TITLE = [{ id: 'fan', label: copy.confidenceChartTitle }] as const

function Notes({ view, onReconfirm }: { readonly view: ConfidenceView; readonly onReconfirm?: (() => void) | undefined }) {
  const lead = view.kind === 'chart' && view.runOut !== undefined
  return (
    <div className="flex flex-col gap-3 text-left compact:gap-2" data-metrics="">
      {view.kind === 'chart' && view.premise !== undefined ? <FanPremiseLine premise={view.premise} {...(onReconfirm !== undefined ? { onReconfirm } : {})} /> : null}
      {view.metrics.map((line, i) => (
        <p key={line} className={i === 0 && lead ? 'text-body font-semibold text-stone-900' : 'text-label text-stone-600'} data-metric="">
          {line}
        </p>
      ))}
      {view.footnotes.map((n) => (
        <p key={n} className="text-label text-stone-600" data-footnote="">
          {n}
        </p>
      ))}
    </div>
  )
}

export function ConfidencePanel({ view, onReconfirm }: { readonly view: ConfidenceView; readonly onReconfirm?: (() => void) | undefined }) {
  const compact = useCompact()
  const tight = compact && view.kind === 'chart' && view.route === 'date'
  const turned = compact && view.kind === 'chart' && view.dollarLines !== undefined
  const fanHeight = turned ? CONFIDENCE_FUTURE_COMPACT_FAN[view.route] : tight ? CONFIDENCE_WORKING_COMPACT.fan : CONFIDENCE_FAN_HEIGHT
  const runOutHeight = tight ? CONFIDENCE_WORKING_COMPACT.runOut : CONFIDENCE_RUN_OUT_HEIGHT
  const [box, setBox] = useState<PlotBox | null>(null)
  const onPlotBox = useCallback((next: PlotBox) => setBox((prev) => (prev !== null && prev.left === next.left && prev.right === next.right ? prev : next)), [])
  return (
    <div className="flex flex-col gap-4 compact:gap-2" data-confidence={view.kind === 'chart' ? view.route : 'words'}>
      <div className="flex justify-center">
        <ChartTitle items={TITLE} value="fan" onValueChange={() => undefined} />
      </div>
      {/* The key-metric column widens from 3 in 10 to 2 in 5 where it carries the charts' basis line (`split`, a plan
          with a spending style); the chart stays the wider. The comparing tabs' own give goes to 3 in 5. */}
      <div className={`flex flex-col gap-8 laptop:grid laptop:items-start laptop:gap-10 ${view.kind === 'chart' && view.split === 'notes' ? 'laptop:grid-cols-[3fr_2fr]' : 'laptop:grid-cols-[7fr_3fr]'}`}>
        <div className="flex min-w-0 flex-col gap-2 compact:gap-1">
          {view.kind === 'chart' ? (
            <>
              <div role="group" aria-label={view.title} className="min-w-0" data-fan="">
                <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
                  <Suspense fallback={<div aria-hidden="true" style={{ height: fanHeight }} />}>
                    <FanChart key={fanHeight} fan={view.fan} moments={view.moments} labels={view.labels} height={fanHeight} onPlotBox={onPlotBox} />
                  </Suspense>
                </ChartBoundary>
              </div>
              {view.dollarLines !== undefined ? (
                <p className="text-label text-stone-600" data-fan-dollars="">
                  {view.dollarLines.join(' ')}
                </p>
              ) : null}
              {view.runOut !== undefined ? (
                <div className="flex min-w-0 flex-col gap-1" data-runout-card="">
                  <p className="text-label font-semibold text-stone-900" data-runout-title="">
                    {view.runOut.title}
                  </p>
                  <div className="min-w-0" data-runout="">
                    <ChartBoundary fallback={<p className="text-body text-stone-600">{copy.chartLoadFailed}</p>}>
                      {box !== null ? (
                        <Suspense fallback={<div aria-hidden="true" style={{ height: runOutHeight }} />}>
                          <RunOutChart key={runOutHeight} points={view.runOut.points} labels={view.runOut.labels} height={runOutHeight} box={box} />
                        </Suspense>
                      ) : (
                        // The seat held until the fan reports where its years sit, so nothing below moves when it lands.
                        <div aria-hidden="true" style={{ height: runOutHeight }} />
                      )}
                    </ChartBoundary>
                  </div>
                </div>
              ) : null}
              {view.trackNote !== undefined ? (
                <p className="text-label text-stone-600" data-fan-track="">
                  {view.trackNote}
                </p>
              ) : null}
            </>
          ) : (
            <p className="py-8 text-body text-stone-600" data-confidence-words="">
              {view.words}
            </p>
          )}
        </div>
        <Notes view={view} onReconfirm={onReconfirm} />
      </div>
    </div>
  )
}
