/**
 * src/ui/screens/tax/Calibration.tsx: Tax → Tax Strategies → Calibration, the panel (gap 6's U8;
 * `docs/plans/features/fill-to-a-line-build-spec.md` KTD9 to KTD11, U8 step 5; RightCapital's Calibration tab). Draws what
 * `calibrationView.ts` returns and works out no figure.
 *
 * ONE FIGURE AT A TIME (KTD10): the chart's title is a menu of the charts the run has (as Comparison's), the market named
 * under it; then the chart with every line named at its right end and Maps' year scrubber under it, and beside the chart
 * (under it on a phone) the chosen year's readout: its conversion, its income and where that income sits against each
 * line around it. A scrolling page, as Maps is: at his window (1440 × 731) the first frame holds the title, the folder
 * tabs, the switcher, the chart, the scrubber and the readout; the chart's notes, the unapplied-change note, the yield
 * lines and the caveat follow, in that order.
 */
import { lazy } from 'react'
import { ChartTitle, LoadingVeil, useWide } from '../../kit'
import { copy, slots } from '../../copy'
import { formatEnteredDollar } from '../../money'
import { chartWords } from '../dashboard/snapshotView'
import { ChartSeat } from '../retirement/Comparisons'
import { YearScrubber } from '../retirement/Maps'
import type { DrawerTarget } from '../profile/profileView'
import { YieldEstimateLines } from '../YieldEstimateLines'
import type { YieldEstimateFlag } from '../../yieldEstimateFlag'
import { useChartSpan } from './chartSpan'
import type { CalibrationChart, CalibrationPieces, CalibrationView } from './calibrationView'

const YearBars = lazy(() => import('@viz/charts/YearBars').then((m) => ({ default: m.YearBars })))
const CalibrationAreas = lazy(() => import('@viz/charts/YearAreas').then((m) => ({ default: m.CalibrationAreas })))

/** The chart's height in CSS px: the first frame at his window holds it with the scrubber and the readout (step 5). */
export const CALIBRATION_HEIGHT = 300

/** A line's value in the tooltip: the line itself, to the dollar. */
const lineFigure = (dollars: number): string => `$${formatEnteredDollar(Math.round(dollars))}`

export function CalibrationPanel({
  view,
  chart,
  onChart,
  onYear,
  estimate,
  onOpenDoor,
}: {
  readonly view: CalibrationView
  readonly chart: CalibrationChart
  readonly onChart: (c: CalibrationChart) => void
  /** The chosen calendar year. */
  readonly onYear: (year: number) => void
  readonly estimate: readonly YieldEstimateFlag[]
  readonly onOpenDoor: (door: DrawerTarget) => void
}) {
  const shown = view.kind === 'chart' || view.kind === 'pieces' ? view.chart : chart
  return (
    <div className="flex flex-col gap-4" data-calibration={view.kind} data-calibration-chart={shown}>
      {view.kind === 'pieces' ? (
        <Pieces view={view} onChart={onChart} onYear={onYear} />
      ) : view.kind !== 'chart' ? (
        <p className="py-12 text-center text-body text-stone-900" data-calibration-words="">
          {view.words}
        </p>
      ) : (
        <Lines view={view} onChart={onChart} onYear={onYear} />
      )}
      {view.notes.map((n) => (
        <p key={n} className="text-label text-stone-600" data-calibration-tray="">
          {n}
        </p>
      ))}
      {estimate.length > 0 ? <YieldEstimateLines flags={estimate} onOpen={onOpenDoor} /> : null}
    </div>
  )
}

/** An income against its lines, year by year, with the chosen year's readout beside it. */
function Lines({ view, onChart, onYear }: { readonly view: Extract<CalibrationView, { kind: 'chart' }>; readonly onChart: (c: CalibrationChart) => void; readonly onYear: (year: number) => void }) {
  const { ask, span } = useChartSpan(view.scrubber)
  return (
    <>
      <div className="flex flex-col items-center gap-1">
        <ChartTitle items={view.charts} value={view.chart} onValueChange={onChart} />
        <p className="text-center text-label text-stone-600" data-calibration-title="">
          {view.title}
        </p>
      </div>
      <LoadingVeil loading={view.updating} label={copy.calibrationWaiting}>
        <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[7fr_3fr] laptop:items-start laptop:gap-10">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="min-w-0" data-calibration-seat="">
            <ChartSeat title={view.title}>
              <CalibrationAreas
                chartId="tax-calibration"
                areas={view.areas}
                lines={view.lines}
                lattice={view.lattice}
                axisDollar={view.axisDollar}
                figure={view.areaFigure}
                lineFigure={lineFigure}
                pointWords={view.pointWords}
                axisTitle={view.axisTitle}
                axisOffset={view.axisOffset}
                chosenYear={view.scrubber.years[view.scrubber.index]?.year}
                axisSpan={ask}
                words={{
                  ...chartWords(view.title),
                  description: [view.readout.income, ...view.readout.lines.map((l) => l.words), ...(view.readout.crossing !== null ? [view.readout.crossing] : [])].join(' '),
                }}
                height={CALIBRATION_HEIGHT}
              />
            </ChartSeat>
            </div>
            <YearScrubber
              scrubber={view.scrubber}
              heading={view.heading}
              keyLine={null}
              span={span}
              onYear={(t) => {
                const at = view.scrubber.years.find((y) => y.t === t)
                if (at !== undefined) onYear(at.year)
              }}
            />
          </div>
          <section aria-label={copy.calibrationLinesLabel} className="flex min-w-0 flex-col gap-2" data-calibration-readout="">
            {view.readout.conversion !== null ? (
              <p className="text-body text-stone-900 tabular-nums" data-calibration-conversion="">
                {view.readout.conversion}
              </p>
            ) : null}
            <p className="text-body font-semibold text-stone-900 tabular-nums" data-calibration-income="">
              {view.readout.income}
            </p>
            <ul className="flex flex-col gap-1.5">
              {view.readout.lines.map((l) => (
                <li key={l.id} className="text-body text-stone-900 tabular-nums" data-calibration-line={l.id} data-calibration-state={l.state}>
                  {l.words}
                </li>
              ))}
            </ul>
            {view.readout.crossing !== null ? (
              <p className="text-body text-stone-900 tabular-nums" data-calibration-crossing="">
                {view.readout.crossing}
              </p>
            ) : null}
          </section>
        </div>
      </LoadingVeil>
      {view.chartNotes.map((n) => (
        <p key={n} className="text-label text-stone-600" data-calibration-note="">
          {n}
        </p>
      ))}
    </>
  )
}

/** What makes up each year's income for tax (tax by year): the columns over every year, the chosen year's pieces beside. */
/** The pieces chart's height on the phone, where its legend runs one name to a line. */
const PIECES_PHONE_HEIGHT = 380

function Pieces({ view, onChart, onYear }: { readonly view: CalibrationPieces; readonly onChart: (c: CalibrationChart) => void; readonly onYear: (year: number) => void }) {
  const year = view.scrubber.years[view.scrubber.index]!.year
  const { ask, span } = useChartSpan(view.scrubber)
  const height = useWide() ? CALIBRATION_HEIGHT : PIECES_PHONE_HEIGHT
  const row = (id: string, name: string, amount: string, strong: boolean) => (
    <tr key={id} className={`border-b border-stone-300 ${strong ? 'font-semibold' : ''}`} data-calibration-piece={id}>
      <th scope="row" className={`py-1.5 pr-3 text-left ${strong ? 'font-semibold' : 'font-regular'}`}>
        {name}
      </th>
      <td className="py-1.5 text-right">{amount}</td>
    </tr>
  )
  return (
    <>
      <div className="flex flex-col items-center gap-1">
        <ChartTitle items={view.charts} value={view.chart} onValueChange={onChart} />
        <p className="text-center text-label text-stone-600" data-calibration-title="">
          {view.title}
        </p>
      </div>
      <LoadingVeil loading={view.updating} label={copy.calibrationWaiting}>
        <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[7fr_4fr] laptop:items-start laptop:gap-10">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="min-w-0" data-calibration-seat="">
              {view.sources.length === 0 ? (
                <p className="py-12 text-center text-body text-stone-900">{copy.taxEstimateNoChart}</p>
              ) : (
                <ChartSeat title={view.title}>
                  <YearBars
                    chartId="tax-pieces"
                    sources={view.sources}
                    ticks={view.ticks}
                    valueText={lineFigure}
                    pointWords={view.pointWords}
                    words={{ ...chartWords(view.title), description: `${copy.calibrationPiecesTotal}, ${year}: ${view.total}.` }}
                    height={height}
                    axisTitle={view.axisTitle}
                    axisOffset={view.axisOffset}
                    {...(view.ranOut !== undefined ? { ranOut: view.ranOut } : {})}
                    chosenYear={year}
                    axisSpan={ask}
                    legend={view.sources.length > 1}
                  />
                </ChartSeat>
              )}
            </div>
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
          <section aria-labelledby="calibration-pieces-year" className="flex min-w-0 flex-col gap-2" data-calibration-readout="">
            <h3 id="calibration-pieces-year" className="text-body font-semibold text-stone-900">
              {slots.calibrationPiecesYear(year)}
            </h3>
            <table aria-labelledby="calibration-pieces-year" className="w-full border-collapse text-body text-stone-900 tabular-nums">
              <tbody>
                {view.pieces.map((p) => row(p.id, p.name, p.amount, false))}
                {row('total', copy.calibrationPiecesTotal, view.total, true)}
                {row('deduction', copy.calibrationPiecesDeduction, `(${view.deduction})`, false)}
                {row('taxable', copy.calibrationPiecesTaxable, view.taxable, true)}
              </tbody>
            </table>
            {view.crossing !== null ? (
              <p className="text-body text-stone-900 tabular-nums" data-calibration-crossing="">
                {view.crossing}
              </p>
            ) : null}
          </section>
        </div>
      </LoadingVeil>
      {view.chartNotes.map((n) => (
        <p key={n} className="text-label text-stone-600" data-calibration-note="">
          {n}
        </p>
      ))}
    </>
  )
}
