/**
 * src/ui/screens/tax/TaxEstimate.tsx: Tax → Tax Estimate (tax by year; RightCapital's Tax Estimate, ref §2.18). Draws what
 * `taxEstimateView.ts` returns and works out no figure. The first frame at his window holds the title, the chart's
 * switcher, the chart, the year slider and the chosen year's taxes; the year's bracket tables and the notes follow.
 */
import { lazy, type ReactNode, type Ref } from 'react'
import { ChartTitle, LoadingVeil, PageFrame } from '../../kit'
import { copy, slots } from '../../copy'
import { chartWords } from '../dashboard/snapshotView'
import { ChartSeat } from '../retirement/Comparisons'
import { YearScrubber } from '../retirement/Maps'
import { DisplayDoor } from '../settings/DisplayDrawer'
import { YieldEstimateLines } from '../YieldEstimateLines'
import type { YieldEstimateFlag } from '../../yieldEstimateFlag'
import type { DrawerTarget } from '../profile/profileView'
import { useChartSpan } from './chartSpan'
import { TAX_ESTIMATE_CHARTS, type BandRow, type TaxEstimateChart, type TaxEstimateView } from './taxEstimateView'

const YearBars = lazy(() => import('@viz/charts/YearBars').then((m) => ({ default: m.YearBars })))

/** The chart's height in CSS px: his window's first frame holds it with the slider and the year's taxes. */
const TAX_ESTIMATE_HEIGHT = 280

const percentText = (v: number): string => slots.analysisPercent(String(Math.round(v * 10) / 10))

export type TaxEstimateTab = 'estimate' | 'details'

const TABS = [
  { id: 'estimate', label: copy.taxEstimateTabEstimate },
  { id: 'details', label: copy.taxEstimateTabDetails },
] as const

/** The page: its two folder tabs (the page's own state, held by the shell, never routes) over the shown tab's panel. */
export function TaxEstimate({
  headingRef,
  onDisplay,
  futureDollars,
  tab,
  onTab,
  children,
}: {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly onDisplay?: () => void
  /** The page shows future dollars, so its door says so. */
  readonly futureDollars?: boolean
  readonly tab: TaxEstimateTab
  readonly onTab: (tab: TaxEstimateTab) => void
  readonly children: ReactNode
}) {
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="tax-estimate" data-tax-estimate-tab={tab}>
      <PageFrame title={copy.shellPageTaxEstimate} headingRef={headingRef} tabs={{ label: copy.taxEstimateTabsLabel, items: TABS, value: tab, onValueChange: onTab }} valuesNote={<DisplayDoor onOpen={onDisplay} future={futureDollars === true} />}>
        {children}
      </PageFrame>
    </div>
  )
}

function BandTable({ id, title, words, inside, rows }: { readonly id: string; readonly title: string; readonly words: string; readonly inside: string; readonly rows: readonly BandRow[] }) {
  const headingId = `tax-bands-${id}`
  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2" data-tax-bands={id}>
      <h2 id={headingId} className="text-body font-semibold text-stone-900">
        {title}
      </h2>
      <p className="text-body text-stone-900">{words}</p>
      <table aria-labelledby={headingId} className="w-full border-collapse tabular-nums">
        <thead>
          <tr className="border-b-2 border-stone-300 bg-stone-200 text-label text-stone-900">
            <th scope="col" className="px-2 py-2 text-left font-semibold wide:px-3">
              {copy.taxEstimateColRate}
            </th>
            <th scope="col" className="px-2 py-2 text-left font-semibold wide:px-3">
              {copy.taxEstimateColRange}
            </th>
            <th scope="col" className="px-2 py-2 text-right font-semibold wide:px-3">
              {inside}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={`border-b border-stone-300 text-body text-stone-900 ${r.top ? 'font-semibold' : ''}`} data-tax-band={r.id} data-tax-band-top={r.top ? '' : undefined}>
              <th scope="row" className={`px-2 py-2 text-left wide:px-3 ${r.top ? 'font-semibold' : 'font-regular'}`}>
                {r.rate}
                {r.top ? <span className="sr-only"> {copy.taxEstimateTopMark}</span> : null}
              </th>
              <td className="px-2 py-2 text-left wide:px-3">{r.range}</td>
              <td className="px-2 py-2 text-right wide:px-3">{r.inside ?? copy.taxEstimateNothing}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

interface PanelProps {
  readonly view: TaxEstimateView
  readonly onChart: (c: TaxEstimateChart) => void
  /** The chosen calendar year. */
  readonly onYear: (year: number) => void
  readonly estimate: readonly YieldEstimateFlag[]
  readonly onOpenDoor: (door: DrawerTarget) => void
}

export function TaxEstimatePanel({ view, ...props }: PanelProps) {
  if (view.kind !== 'chart') {
    return (
      <p className="py-12 text-center text-body text-stone-900" data-tax-estimate={view.kind} data-tax-estimate-words="">
        {view.words}
      </p>
    )
  }
  return <Drawn view={view} {...props} />
}

function Drawn({ view, onChart, onYear, estimate, onOpenDoor }: Omit<PanelProps, 'view'> & { readonly view: Extract<TaxEstimateView, { kind: 'chart' }> }) {
  const { ask, span } = useChartSpan(view.scrubber)
  return (
    <div className="flex flex-col gap-6" data-tax-estimate="chart" data-tax-estimate-chart={view.chart}>
      <LoadingVeil loading={view.updating} label={copy.calibrationWaiting}>
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[3fr_2fr] laptop:items-start laptop:gap-10">
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-col items-center gap-1">
                <ChartTitle items={TAX_ESTIMATE_CHARTS} value={view.chart} onValueChange={onChart} />
                <p className="text-center text-label text-stone-600">{view.title}</p>
              </div>
              {view.sources.length === 0 ? (
                <p className="py-12 text-center text-body text-stone-900">{view.noChartWords}</p>
              ) : (
              <ChartSeat title={view.title} height={TAX_ESTIMATE_HEIGHT}>
                <YearBars
                  chartId="tax-estimate"
                  sources={view.sources}
                  ticks={view.ticks}
                  valueText={percentText}
                  pointWords={(n, name, v) => slots.analysisPercentPoint(view.axisTitle, n, name, String(Math.round(v * 10) / 10))}
                  words={{ ...chartWords(view.title), description: `${view.income} ${view.bracketWords} ${view.gainWords}` }}
                  height={TAX_ESTIMATE_HEIGHT}
                  axisTitle={view.axisTitle}
                  axisOffset={view.axisOffset}
                  {...(view.ranOut !== undefined ? { ranOut: view.ranOut } : {})}
                  chosenYear={view.year}
                  axisSpan={ask}
                  blanks={view.blanks}
                  legend={view.sources.length > 1}
                />
              </ChartSeat>
              )}
              <YearScrubber
                scrubber={view.scrubber}
                heading={view.heading}
                keyLine={null}
                span={view.sources.length === 0 ? undefined : span}
                onYear={(t) => {
                  const at = view.scrubber.years.find((y) => y.t === t)
                  if (at !== undefined) onYear(at.year)
                }}
              />
            </div>
            <section aria-labelledby="tax-estimate-year" className="flex min-w-0 flex-col gap-2" data-tax-year={view.year}>
              <h2 id="tax-estimate-year" className="text-body font-semibold text-stone-900">
                {slots.taxEstimateYear(view.year)}
              </h2>
              <p className="text-body text-stone-900 tabular-nums" data-tax-income="">
                {view.income}
              </p>
              {view.incomeToday !== null ? (
                <p className="text-label text-stone-600 tabular-nums" data-tax-income-today="">
                  {view.incomeToday}
                </p>
              ) : null}
              <table aria-labelledby="tax-estimate-year" className="w-full border-collapse text-body text-stone-900 tabular-nums">
                <thead>
                  <tr className="border-b-2 border-stone-300 bg-stone-200 text-label">
                    <th scope="col" className="px-2 py-2 text-left font-semibold">
                      {copy.taxEstimateColTax}
                    </th>
                    <th scope="col" className="px-2 py-2 text-right font-semibold">
                      {copy.taxEstimateColAmount}
                    </th>
                    <th scope="col" className="px-2 py-2 text-right font-semibold">
                      {copy.taxEstimateColShare}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {view.parts.map((p) => (
                    <tr key={p.id} className="border-b border-stone-300" data-tax-part={p.id}>
                      <th scope="row" className="px-2 py-1.5 text-left font-regular">
                        {p.name}
                      </th>
                      <td className="px-2 py-1.5 text-right">{p.amount}</td>
                      <td className="px-2 py-1.5 text-right">{p.share ?? copy.taxEstimateNothing}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold" data-tax-part="total">
                    <th scope="row" className="px-2 py-1.5 text-left font-semibold">
                      {copy.cashFlowsColTotal}
                    </th>
                    <td className="px-2 py-1.5 text-right">{view.total.amount}</td>
                    <td className="px-2 py-1.5 text-right">{view.total.share ?? copy.taxEstimateNothing}</td>
                  </tr>
                </tbody>
              </table>
              {[...(view.shareNote !== null ? [view.shareNote] : []), ...view.yearNotes].map((n) => (
                <p key={n} className="text-label text-stone-600" data-tax-year-note="">
                  {n}
                </p>
              ))}
            </section>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-body text-stone-900" data-tax-filing="">
              {view.filingWords}
            </p>
            <div className="flex flex-col gap-8 laptop:grid laptop:grid-cols-2 laptop:items-start laptop:gap-10">
              <BandTable id="ordinary" title={copy.taxEstimateBandsTitle} words={view.bracketWords} inside={copy.taxEstimateColInside} rows={view.brackets} />
              <BandTable id="gains" title={copy.taxEstimateGainBandsTitle} words={view.gainWords} inside={copy.taxEstimateColGainInside} rows={view.gainBrackets} />
            </div>
          </div>
        </div>
      </LoadingVeil>
      <div className="flex flex-col gap-1.5">
        {view.notes.map((n) => (
          <p key={n} className="text-label text-stone-600" data-tax-note="">
            {n}
          </p>
        ))}
      </div>
      {estimate.length > 0 ? <YieldEstimateLines flags={estimate} onOpen={onOpenDoor} /> : null}
    </div>
  )
}
