/**
 * src/ui/screens/retirement/Comparisons.tsx: Retirement → Analysis → Comparisons, the panel (plan RC17; ref 2.10).
 * Draws `comparisonsView.ts`'s view inside the shared frame (`AnalysisRunsFrame.tsx`): the two sides as overlapping
 * areas over the years, or their two bars as retirement begins on one scale (insight 169). The charts ride Highcharts'
 * lazy chunk.
 */
import { lazy, Suspense, type ReactNode } from 'react'
import { useWide } from '../../kit'
import { copy } from '../../copy'
import { verdictDescribedBy } from '../../disclaimerId'
import { ChartBoundary } from '../ChartBoundary'
import { chartWords } from '../dashboard/snapshotView'
import type { AnalysisFuture } from './analysisRuns'
import { AnalysisRunsFrame, RUNS_CHART_HEIGHT, RUNS_PHONE_HEIGHT } from './AnalysisRunsFrame'
import type { ComparisonsChart, ComparisonsView } from './comparisonsView'

const PairAreas = lazy(() => import('@viz/charts/YearAreas').then((m) => ({ default: m.PairAreas })))
const KindBars = lazy(() => import('@viz/charts/KindBars').then((m) => ({ default: m.KindBars })))

/** The heights a seat can reserve, each its chart's real size in px (the Analysis charts at his window and on the phone,
 *  `AnalysisRunsFrame`'s `RUNS_*_HEIGHT`; Floor and Ceiling's chart on the phone, `RetirementDetails`' `LIMITS_PHONE_HEIGHT`, and
 *  at his window on a still-working plan `LIMITS_WORKING_HEIGHT`; the income donuts', `INCOME_DONUT_*`). */
export type SeatHeight = 236 | 268 | 280 | 360 | 156 | 140
const SEAT_RESERVE: Readonly<Record<SeatHeight, string>> = { 236: 'h-[236px]', 268: 'h-[268px]', 280: 'h-[280px]', 360: 'h-[360px]', 156: 'h-[156px]', 140: 'h-[140px]' }

/** A chart's seat: named, tied to the R13 caveat (the page's figures name it, plan 4.0), a fallback if it fails to load.
 *  `height`: the chart's real height, held while its code loads (map gap 9's U8, the plan's step 7), so a cold load moves
 *  nothing under it; a seat that names none keeps the old fixed box. */
export function ChartSeat({ title, height, children }: { readonly title: string; readonly height?: SeatHeight; readonly children: ReactNode }) {
  return (
    <div role="group" aria-label={title} aria-describedby={verdictDescribedBy()} className="min-w-0" data-analysis-seat="">
      <ChartLoad {...(height !== undefined ? { height } : {})}>{children}</ChartLoad>
    </div>
  )
}

/** A chart's loading and its fallback, inside whatever seat names it: the chart's own height while its code loads. */
export function ChartLoad({ height, children }: { readonly height?: SeatHeight; readonly children: ReactNode }) {
  return (
    <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
      <Suspense fallback={<div aria-hidden="true" className={height !== undefined ? SEAT_RESERVE[height] : 'min-h-60'} data-seat-reserve="" />}>{children}</Suspense>
    </ChartBoundary>
  )
}

export function ComparisonsPanel({
  view,
  onChart,
  future,
  onFuture,
  caveat,
}: {
  readonly view: ComparisonsView
  readonly onChart: (c: ComparisonsChart) => void
  readonly future: AnalysisFuture
  readonly onFuture: (f: AnalysisFuture) => void
  /** The page's one R13 caveat (`Analysis.tsx`), carried under the chart by the frame. */
  readonly caveat: ReactNode
}) {
  const wide = useWide()
  const height = wide ? RUNS_CHART_HEIGHT : RUNS_PHONE_HEIGHT
  const body =
    view.kind === 'pair' ? (
      <ChartSeat title={view.title} height={height}>
        <PairAreas
          chartId="cmp-pair"
          series={view.series}
          lattice={view.lattice}
          axisDollar={view.axisDollar}
          figure={view.figure}
          pointWords={view.pointWords}
          axisTitle={view.axisTitle}
          axisOffset={view.axisOffset}
          words={{ ...chartWords(view.title), description: view.metric }}
          height={height}
        />
      </ChartSeat>
    ) : view.kind === 'bars' ? (
      <ChartSeat title={view.title} height={height}>
        <KindBars
          chartId="cmp-bars"
          className="b9-kinds b9-sides"
          bars={view.bars}
          ticks={view.ticks}
          words={{ ...chartWords(view.title), description: view.metric }}
          height={height}
        />
      </ChartSeat>
    ) : null
  return (
    <AnalysisRunsFrame
      tab="comparisons"
      charts={view.charts}
      chart={view.chart}
      onChart={onChart}
      future={future}
      onFuture={onFuture}
      caveat={caveat}
      body={body}
      {...(view.kind === 'words' ? { words: view.words } : {})}
      {...(view.kind === 'pair' && view.lead !== undefined ? { lead: view.lead } : {})}
      {...(view.split !== undefined ? { split: view.split } : {})}
      metrics={view.kind === 'words' ? [] : [view.metric]}
      notes={view.kind === 'words' ? [] : view.notes}
      {...(view.caption !== undefined ? { caption: view.caption } : {})}
      updating={view.kind === 'words' ? false : view.updating}
    />
  )
}
