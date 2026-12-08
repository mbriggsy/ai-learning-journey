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
import { lazy, type ReactNode } from 'react'
import { ChartTitle, LoadingVeil } from '../../kit'
import { copy } from '../../copy'
import { verdictDescribedBy } from '../../disclaimerId'
import { formatEnteredDollar } from '../../money'
import { chartWords } from '../dashboard/snapshotView'
import { ChartSeat } from '../retirement/Comparisons'
import { YearScrubber } from '../retirement/Maps'
import type { DrawerTarget } from '../profile/profileView'
import { YieldEstimateLines } from '../YieldEstimateLines'
import type { YieldEstimateFlag } from '../../yieldEstimateFlag'
import type { CalibrationChart, CalibrationView } from './calibrationView'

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
  caveat,
}: {
  readonly view: CalibrationView
  readonly chart: CalibrationChart
  readonly onChart: (c: CalibrationChart) => void
  /** The chosen calendar year. */
  readonly onYear: (year: number) => void
  readonly estimate: readonly YieldEstimateFlag[]
  readonly onOpenDoor: (door: DrawerTarget) => void
  readonly caveat: ReactNode
}) {
  const shown = view.kind === 'chart' ? view.chart : chart
  return (
    <div className="flex flex-col gap-4" data-calibration={view.kind} data-calibration-chart={shown}>
      {view.kind !== 'chart' ? (
        <p className="py-12 text-center text-body text-stone-900" data-calibration-words="">
          {view.words}
        </p>
      ) : (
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
                  onYear={(t) => {
                    const at = view.scrubber.years.find((y) => y.t === t)
                    if (at !== undefined) onYear(at.year)
                  }}
                />
              </div>
              <section aria-label={copy.calibrationLinesLabel} aria-describedby={verdictDescribedBy()} className="flex min-w-0 flex-col gap-2" data-calibration-readout="">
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
      )}
      {view.notes.map((n) => (
        <p key={n} className="text-label text-stone-600" data-calibration-tray="">
          {n}
        </p>
      ))}
      {estimate.length > 0 ? <YieldEstimateLines flags={estimate} onOpen={onOpenDoor} /> : null}
      {caveat}
    </div>
  )
}
