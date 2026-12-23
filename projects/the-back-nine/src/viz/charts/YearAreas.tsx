/*
 * src/viz/charts/YearAreas.tsx: Comparison's year-by-year charts through the one `Chart` (plan RC8;
 * `stackedAreasOptions.ts`). Each chart is KEYED ON ITS PICTURE (its scale, its values, its words): a new scale builds a
 * fresh chart rather than updating a live one (insight 169), so the two side-by-side stacks always draw on the scale
 * they share.
 */
import { useRef } from 'react'
import type { Options } from 'highcharts/highcharts.src'
import { useAxisSpan, type AxisSpanAsk } from './axisSpan'
import { Chart } from './Chart'
import { mixPathOptions, type MixPathInput } from './mixPathOptions'
import { pairAreasOptions, stackedAreasOptions, type PairAreasInput, type StackedAreasInput } from './stackedAreasOptions'
import { calibrationOptions, type CalibrationChartInput } from './calibrationOptions'

function useHeld<T>(key: string, build: () => T): T {
  const held = useRef<{ readonly key: string; readonly value: T } | null>(null)
  if (held.current === null || held.current.key !== key) held.current = { key, value: build() }
  return held.current.value
}

export function PairAreas(props: PairAreasInput & { readonly chartId: string }) {
  const { chartId, ...input } = props
  const key = JSON.stringify([input.series, input.lattice, input.words, input.height, input.axisTitle, input.axisOffset])
  const options = useHeld<Options>(key, () => pairAreasOptions(input))
  return <Chart key={key} options={options} chartId={chartId} className="b9-pair" />
}

export function StackedAreas(props: StackedAreasInput & { readonly chartId: string }) {
  const { chartId, ...input } = props
  const key = JSON.stringify([input.sources, input.lattice, input.words, input.height, input.axisTitle, input.axisOffset])
  const options = useHeld<Options>(key, () => stackedAreasOptions(input))
  return <Chart key={key} options={options} chartId={chartId} className="b9-stack" />
}

/** Tax Strategies → Calibration's chart (gap 6's U8, `calibrationOptions.ts`): keyed on its picture, so a switch of chart
 *  or a new scale builds a fresh chart (insight 169). */
export function CalibrationAreas(props: CalibrationChartInput & { readonly chartId: string; readonly axisSpan?: AxisSpanAsk }) {
  const { chartId, axisSpan, ...input } = props
  const withSpan = useAxisSpan(axisSpan, input.axisOffset)
  const key = JSON.stringify([input.areas, input.lines, input.lattice, input.words, input.height, input.axisTitle, input.axisOffset, input.chosenYear])
  const options = useHeld<Options>(key, () => withSpan(calibrationOptions(input)))
  return <Chart key={key} options={options} chartId={chartId} className="b9-pair b9-cal" />
}

/** Investment → Allocation Path's chart (the shifting mix build, `mixPathOptions.ts`), keyed on its picture like its siblings. */
export function MixPathAreas(props: MixPathInput & { readonly chartId: string }) {
  const { chartId, ...input } = props
  const key = JSON.stringify([input.parts, input.words, input.height, input.axisTitle, input.axisOffset])
  const options = useHeld<Options>(key, () => mixPathOptions(input))
  return <Chart key={key} options={options} chartId={chartId} className="b9-mixpath" />
}
