/**
 * src/ui/screens/retirement/RetirementDetails.tsx: Retirement → Analysis → Retirement Details, the panel (plan RC17;
 * ref 2.12). Draws `retirementDetailsView.ts`'s view inside the shared frame (`AnalysisRunsFrame.tsx`): a side's columns
 * over its retired years (income sources, the withdrawal rate, spending), the two sides' income donuts with each part's
 * share named in a key beside them (the slices carry no words of their own, so the key names every colour), or the
 * spending comparison's grouped bars. The charts ride Highcharts' lazy chunk.
 *
 * A SIDE'S RULE CHART (map gap 9's U8, `ruleChartView.ts`): Guardrails is two charts that always ship together, side by
 * side at the laptop seam and up and stacked below it in the same order, the rule's yearly check first: each chart its own
 * group with a visible heading, its plot a fixed height, its own sentences under it; the key metrics and the notes follow
 * under the pair (the frame's `below` layout). Floor and Ceiling is one chart in the frame's usual seat, its lead line
 * (what moves spending between the limits, U10's fix round) above it.
 */
import { lazy, type ReactNode } from 'react'
import { useWide } from '../../kit'
import { copy, slots } from '../../copy'
import { chartWords } from '../dashboard/snapshotView'
import { PATTERN_IDS, type PatternKind } from '@viz/charts/patterns'
import { RULE_CHECK_COLOR_INDEX } from '@viz/charts/ruleChartsOptions'
import type { AnalysisFuture } from './analysisRuns'
import { AnalysisRunsFrame, RUNS_CHART_HEIGHT, RUNS_PHONE_HEIGHT } from './AnalysisRunsFrame'
import { ChartLoad, ChartSeat, type SeatHeight } from './Comparisons'
import { cmpFigure } from './comparisonsView'
import type { RetirementDetailsChart, RetirementDetailsView } from './retirementDetailsView'

const YearBars = lazy(() => import('@viz/charts/YearBars').then((m) => ({ default: m.YearBars })))
const RuleCheckChart = lazy(() => import('@viz/charts/RuleCharts').then((m) => ({ default: m.RuleCheckChart })))
const RuleSpendChart = lazy(() => import('@viz/charts/RuleCharts').then((m) => ({ default: m.RuleSpendChart })))
const Donut = lazy(() => import('@viz/charts/InvestmentCharts').then((m) => ({ default: m.Donut })))
const GroupedBars = lazy(() => import('@viz/charts/GroupedBars').then((m) => ({ default: m.GroupedBars })))

export const INCOME_DONUT_SIZE = 156
export const INCOME_DONUT_PHONE = 140
/** Floor and Ceiling's chart (U8): its legend names four lines, two of them long ("Lower limit: 85% of spending as entered
 *  that year"). At the other charts' heights its plot kept about 70 px at his window, and on the phone its legend
 *  paged ("1/2", the upper limit cut in half: Highcharts gives a legend at most half the chart). Measured on `floorceiling`:
 *  at his window the handle sat at 672 of 731 at 236 px, so 280 fits; the phone takes 360. */
export const LIMITS_CHART_HEIGHT = 280
export const LIMITS_PHONE_HEIGHT = 360
/** The same chart at his window on a still-working plan (U11's B12, adv-charts [6]): its lead adds the date sentence (and in
 *  the rough market where history's drop falls), about 616 characters against the retired seed's 352. Measured b9-105 on
 *  `dateguardrails`' household on Floor and Ceiling (the `datefloorceiling` seed): with the lead in the chart's column the
 *  chart ended at 754.8 (steady) and 775.1 (rough) of 731; with the lead across the panel at 714.2 and 734.5. What the
 *  style costs is a line of its own under the date on this route, 24.3 px on every tab, so the chart gives up that much
 *  more: 702.5 and 722.8, measured on Windows. Council G's steady lead, the never-moves fact before it, ends the chart at
 *  722.8 in both futures (Windows, 2026-12-18). The phone scrolls, at its own height. */
export const LIMITS_WORKING_HEIGHT = 244
/** The Guardrails pair's two charts (round 2). Their lead paragraph sits above them, across the panel, so at his window
 *  the plots take the room the explainer took under them. The frame binds the lead and both PLOTS (U10's fix round,
 *  amended by measurement; the legends follow by scroll): with council G's longer leads both plots end at 591.9 to 681.1
 *  of 731 on the Guardrails seeds in both futures, the chart boxes at 719.9 to 809.1 (Windows, 2026-12-18). */
export const RULE_PAIR_HEIGHT = 280
export const RULE_PAIR_PHONE_HEIGHT = 280
/** The pair's lead paragraph: the check's group takes it as its description. */
const RULE_LEAD_ID = 'rd-rule-lead'

/** A percent point's printed words (`4.2%`). */
export const percentText = (points: number): string => slots.analysisPercent(String(Math.round(points * 10) / 10))

/** A part's colour and pattern as a small square, drawn by the chart's own classes (`chartTheme.css`): the same fill the
 *  slice wears, so the key names every colour in words. */
export function Swatch({ colorIndex, pattern }: { readonly colorIndex: number; readonly pattern: PatternKind | 'solid' }) {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" className="shrink-0">
      <g className={`highcharts-color-${colorIndex}${pattern === 'solid' ? '' : ` ${PATTERN_IDS[pattern]}`}`}>
        <rect className="highcharts-point b9-swatch" x="0.75" y="0.75" width="12.5" height="12.5" rx="2" />
      </g>
    </svg>
  )
}

/** One of a rule's charts: its own group, named by its visible heading, its plot holding its height while its code
 *  loads, its sentences under it (each built once by the composer, the chart's spoken description reading the same). */
function RuleGroup({
  id,
  title,
  height,
  notes,
  describedBy,
  children,
}: {
  readonly id: string
  readonly title: string
  readonly height: SeatHeight
  readonly notes: readonly string[]
  /** A paragraph outside the group that describes it (the check's lead, above the pair). */
  readonly describedBy?: string
  readonly children: ReactNode
}) {
  const headingId = `rd-rule-${id}-heading`
  return (
    <div role="group" aria-labelledby={headingId} aria-describedby={describedBy} className="flex min-w-0 flex-col gap-2 compact:gap-1.5" data-rd-rule-group={id}>
      <h3 id={headingId} className="text-center text-body font-semibold text-stone-900">
        {title}
      </h3>
      <ChartLoad height={height}>{children}</ChartLoad>
      {notes.length > 0 ? (
        <div className="flex flex-col gap-1.5 compact:gap-1" data-rd-rule-notes={id}>
          {notes.map((n) => (
            <p key={n} className="text-label text-stone-600" data-rd-rule-note="">
              {n}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function RetirementDetailsPanel({
  view,
  onChart,
  future,
  onFuture,
}: {
  readonly view: RetirementDetailsView
  readonly onChart: (c: RetirementDetailsChart) => void
  readonly future: AnalysisFuture
  readonly onFuture: (f: AnalysisFuture) => void
}) {
  const wide = useWide()
  const height = wide ? RUNS_CHART_HEIGHT : RUNS_PHONE_HEIGHT
  let body: React.ReactNode = null
  let metrics: readonly string[] = []
  let notes: readonly string[] = []
  // A pair that differs in its style and another lever: its style line, before the metrics (measured ruling 3's C part).
  // Over it, what dollars the words are in where the chart is in future dollars.
  const dollars = view.kind === 'years' || view.kind === 'floor-ceiling' ? view.dollars : undefined
  const scope = view.kind === 'years' || view.kind === 'donuts' || view.kind === 'grouped' ? view.lead : undefined
  const lead = dollars === undefined ? scope : [dollars, ...(scope !== undefined ? [scope] : [])].join(' ')
  let updating = false
  let above: ReactNode = undefined
  if (view.kind === 'years') {
    metrics = view.metrics
    notes = view.notes
    updating = view.updating
    const value = view.percent ? percentText : cmpFigure
    body = (
      <ChartSeat title={view.title} height={height}>
        <YearBars
          chartId="rd-years"
          sources={view.sources}
          ticks={view.ticks}
          valueText={value}
          pointWords={view.percent ? (n, name, v) => slots.analysisPercentPoint(view.axisTitle, n, name, String(Math.round(v * 10) / 10)) : view.pointWords}
          words={{ ...chartWords(view.title), description: [...(view.dollars !== undefined ? [view.dollars] : []), view.metrics[0] ?? view.title].join(' ') }}
          height={height}
          axisTitle={view.axisTitle}
          axisOffset={view.axisOffset}
          {...(view.ranOut !== undefined ? { ranOut: view.ranOut } : {})}
          {...(view.runsOnTo !== undefined ? { runsOnTo: view.runsOnTo } : {})}
          legend={view.sources.length > 1}
        />
      </ChartSeat>
    )
  } else if (view.kind === 'donuts') {
    metrics = [view.metric]
    notes = view.notes
    updating = view.updating
    const size = wide ? INCOME_DONUT_SIZE : INCOME_DONUT_PHONE
    body = (
      // The key beside the donuts past the phone tier (stacked under them, the panel ran past his window's frame: RC17's look).
      <div className="flex flex-col gap-4 wide:flex-row wide:items-center wide:gap-6" data-rd-donuts="">
        <div className="grid shrink-0 grid-cols-2 gap-4">
          {/* What the holes' share is, once over both rings, so nothing (each chart's credit, under its ring) sits between
              a number and its words; inside the hole the words ran across the ring, and under each name they widened the
              rings' columns until the key beside them broke (RC17's look). */}
          <p className="col-span-2 w-0 min-w-full text-center text-label text-stone-600" data-rd-donut-words="">
            {copy.rdNotWithdrawal}
          </p>
          {view.donuts.map((d) => (
            <div key={d.side} className="flex min-w-0 flex-col items-center gap-2" data-rd-donut={d.side}>
              <h3 className="text-center text-body font-semibold text-stone-900">{d.title}</h3>
              <ChartSeat title={`${view.title}: ${d.title}`} height={size}>
                <Donut
                  chartId={`rd-donut-${d.side}`}
                  className="b9-income"
                  parts={d.parts}
                  words={{ ...chartWords(`${view.title}: ${d.title}`), description: view.metric }}
                  size={size}
                  picked={null}
                  pickable={false}
                  centre={<span className="text-chart-title tabular-nums text-stone-900">{d.centre}</span>}
                />
              </ChartSeat>
            </div>
          ))}
        </div>
        <table className="w-full min-w-0 text-label text-stone-900" data-rd-key="">
          <thead>
            <tr className="border-b border-stone-300 text-stone-600">
              <th scope="col" className="py-1 text-left font-regular">
                <span className="sr-only">{view.title}</span>
              </th>
              {view.donuts.map((d) => (
                <th key={d.side} scope="col" className="py-1 text-right font-regular">
                  {d.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.key.map((k) => (
              <tr key={k.id} className="border-b border-stone-200">
                <th scope="row" className="py-1 text-left font-regular">
                  <span className="inline-flex items-center gap-2">
                    <Swatch colorIndex={k.colorIndex} pattern={k.pattern} />
                    {k.name}
                  </span>
                </th>
                {k.shares.map((s, i) => (
                  <td key={view.donuts[i]?.side ?? i} className="py-1 text-right tabular-nums">
                    {s}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  } else if (view.kind === 'grouped') {
    metrics = [view.metric]
    notes = view.notes
    updating = view.updating
    body = (
      <ChartSeat title={view.title} height={height}>
        <GroupedBars
          chartId="rd-grouped"
          groups={view.groups}
          series={view.series}
          lattice={view.lattice}
          axisDollar={view.axisDollar}
          words={{ ...chartWords(view.title), description: view.metric }}
          height={height}
          padding={{ group: 0.03, point: 0.24 }}
          sideways
        />
      </ChartSeat>
    )
  } else if (view.kind === 'guardrails') {
    metrics = view.metrics
    notes = view.notes
    updating = view.updating
    const pairHeight: SeatHeight = wide ? RULE_PAIR_HEIGHT : RULE_PAIR_PHONE_HEIGHT
    body = (
      <div className="flex min-w-0 flex-col gap-3 compact:gap-2">
        {/* The pair's one lead paragraph, across the panel above both charts (above the check on the phone, the same
            order at both sizes): it names the check it explains, and the check's group takes it as its description. */}
        <p id={RULE_LEAD_ID} className="text-label text-stone-600" data-rd-rule-lead="">
          {view.lead}
        </p>
        <div className="grid grid-cols-1 gap-6 laptop:grid-cols-2 laptop:gap-8" data-rd-rule-pair="">
          <RuleGroup id="check" title={view.check.title} height={pairHeight} notes={view.checkNotes} describedBy={RULE_LEAD_ID}>
            <RuleCheckChart
              chartId="rd-rule-check"
              sources={[{ id: 'check', name: view.check.title, colorIndex: RULE_CHECK_COLOR_INDEX, pattern: 'solid', points: view.check.bars }]}
              ticks={view.check.ticks}
              valueText={percentText}
              pointWords={(n) => String(n)}
              words={{ ...chartWords(view.check.title), description: view.check.description }}
              height={pairHeight}
              axisTitle={view.axisTitle}
              axisOffset={view.axisOffset}
              {...(view.ranOut !== undefined ? { ranOut: view.ranOut } : {})}
              legend
              rule={{ blanks: view.check.blanks, lines: view.check.lines, marks: view.check.marks, years: view.years }}
            />
          </RuleGroup>
          <RuleGroup id="spend" title={view.spend.title} height={pairHeight} notes={view.spendNotes}>
            <RuleSpendChart
              chartId="rd-rule-spend"
              taken={{ name: view.spend.takenName, points: view.spend.taken }}
              lines={view.spend.lines}
              marks={view.spend.marks}
              ticks={view.spend.ticks}
              years={view.years}
              {...(view.ranOut !== undefined ? { ranOut: view.ranOut } : {})}
              axisTitle={view.axisTitle}
              axisOffset={view.axisOffset}
              words={{ ...chartWords(view.spend.title), description: view.spend.description }}
              height={pairHeight}
            />
          </RuleGroup>
        </div>
      </div>
    )
  } else if (view.kind === 'floor-ceiling') {
    metrics = view.metrics
    notes = view.notes
    updating = view.updating
    const limitsHeight: SeatHeight = wide ? (view.working ? LIMITS_WORKING_HEIGHT : LIMITS_CHART_HEIGHT) : LIMITS_PHONE_HEIGHT
    // The chart's lead line (U10's B-W6), across the panel over the chart and its key metrics, as the Guardrails pair's
    // lead sits across the panel over the pair (U11's B12: in the chart's column a still-working plan's ran past 731).
    above = (
      <p className="text-label text-stone-600" data-rd-rule-lead="">
        {view.lead}
      </p>
    )
    body = (
      <div className="flex min-w-0 flex-col gap-3 compact:gap-2">
        <ChartSeat title={view.title} height={limitsHeight}>
          <RuleSpendChart
            chartId="rd-rule-limits"
            taken={{ name: view.spend.takenName, points: view.spend.taken }}
            lines={view.spend.lines}
            marks={view.spend.marks}
            ticks={view.spend.ticks}
            years={view.years}
            {...(view.ranOut !== undefined ? { ranOut: view.ranOut } : {})}
            axisTitle={view.axisTitle}
            axisOffset={view.axisOffset}
            words={{ ...chartWords(view.title), description: view.spend.description }}
            height={limitsHeight}
          />
        </ChartSeat>
      </div>
    )
  }
  return (
    <AnalysisRunsFrame
      tab="retirement-details"
      charts={view.charts}
      chart={view.chart}
      onChart={onChart}
      future={future}
      onFuture={onFuture}
      body={body}
      {...(view.kind === 'words' ? { words: view.words } : {})}
      {...(lead !== undefined ? { lead } : {})}
      metrics={metrics}
      notes={notes}
      {...(view.caption !== undefined ? { caption: view.caption } : {})}
      updating={updating}
      {...(view.kind === 'grouped' || (view.kind === 'years' && view.split === 'notes') ? { split: 'notes' as const } : {})}
      {...(view.kind === 'guardrails' ? { layout: 'below' as const } : {})}
      {...(above !== undefined ? { above } : {})}
    />
  )
}
