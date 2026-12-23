/**
 * src/ui/screens/investment/AllocationPath.tsx: Investment → Allocation Path, the page (the shifting mix build). Draws
 * `allocationPathView.ts`'s view and decides nothing: what the plan does with its mix and the door to change it, the mix in
 * each year as a stacked area, the same years as a table (both people's ages beside each), and what B9 leaves out. The door
 * opens Goals' own drawer over the page (one saved fact, one drawer).
 */
import { lazy, Suspense, type Ref } from 'react'
import { Button, PageFrame, useWide } from '../../kit'
import { copy } from '../../copy'
import { ChartBoundary } from '../ChartBoundary'
import { chartWords } from '../dashboard/snapshotView'
import type { AllocationPathView } from './allocationPathView'
import { Swatch } from './Swatch'

const MixPathAreas = lazy(() => import('@viz/charts/YearAreas').then((m) => ({ default: m.MixPathAreas })))

/** The chart's height in CSS px, wide and on the phone. */
export const PATH_CHART_HEIGHT = 340
export const PATH_PHONE_HEIGHT = 300

export interface AllocationPathProps {
  readonly headingRef: Ref<HTMLHeadingElement>
  readonly view: AllocationPathView
  /** Absent on a view-only tab: there is nothing to change there. */
  readonly onEdit?: () => void
}

export function AllocationPath({ headingRef, view, onEdit }: AllocationPathProps) {
  const wide = useWide()
  const height = wide ? PATH_CHART_HEIGHT : PATH_PHONE_HEIGHT
  const head = 'px-1 text-right font-semibold wide:px-2'
  const cell = 'px-1 py-1.5 text-right wide:px-2'
  return (
    <div className="flex w-full flex-1 flex-col bg-bg" data-screen="allocation-path">
      <PageFrame title={copy.shellPageAllocationPath} headingRef={headingRef} intro={copy.mixPathIntro}>
        {view.kind === 'words' ? (
          <div className="flex flex-col gap-2 py-12 text-center" data-path-page="words">
            {view.words.map((w) => (
              <p key={w} className="text-body text-stone-900">
                {w}
              </p>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-5 compact:gap-3" data-path-page="path">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="text-body text-stone-900" data-path-lead="">
                {view.lead}
              </p>
              {onEdit !== undefined ? (
                <Button variant="secondary" onClick={onEdit} data-path-edit="">
                  {view.door}
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] laptop:items-start laptop:gap-8">
              <div role="group" aria-label={copy.mixPathChartTitle} className="min-w-0">
                <ChartBoundary fallback={<p className="py-8 text-body text-stone-600">{copy.chartLoadFailed}</p>}>
                  <Suspense fallback={<div aria-hidden="true" className="h-85" />}>
                    <MixPathAreas
                      chartId="mix-path"
                      parts={view.parts}
                      axisTitle={view.axisTitle}
                      axisOffset={view.axisOffset}
                      pointWords={view.pointWords}
                      words={{ ...chartWords(copy.mixPathChartTitle), description: copy.mixPathChartDescription }}
                      height={height}
                    />
                  </Suspense>
                </ChartBoundary>
              </div>
              <table aria-label={copy.mixPathTableTitle} className="w-full border-collapse tabular-nums" data-path-table="">
                <thead>
                  <tr className="h-11 border-b-2 border-stone-300 bg-stone-200 text-label text-stone-900">
                    <th scope="col" className="px-1 text-left font-semibold wide:px-2">
                      {copy.mixPathColYear}
                    </th>
                    {view.ageHeads.map((h, i) => (
                      <th key={i} scope="col" className={head}>
                        {h}
                      </th>
                    ))}
                    {view.parts.map((p) => (
                      <th key={p.id} scope="col" className={head}>
                        <span className="inline-flex items-center gap-1.5">
                          {/* The phone's columns need the room; the chart's legend right above names the parts there. */}
                          {wide ? <Swatch colorIndex={p.colorIndex} pattern={p.pattern} /> : null}
                          {p.name}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.rows.map((r) => (
                    <tr key={r.id} className="border-b border-stone-300 text-body text-stone-900" data-path-row={r.id}>
                      <th scope="row" className="px-1 py-1.5 text-left font-regular wide:px-2">
                        {r.years}
                      </th>
                      {r.ages.map((a, i) => (
                        <td key={i} className={cell}>
                          {a}
                        </td>
                      ))}
                      {view.parts.map((p) => (
                        <td key={p.id} className={cell}>
                          {r.pcts[p.id]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-1" data-path-notes="">
              {view.notes.map((l) => (
                <p key={l} className="max-w-prose text-label text-stone-600">
                  {l}
                </p>
              ))}
            </div>
          </div>
        )}
      </PageFrame>
    </div>
  )
}
