/*
 * src/viz/charts/HistoryLine.tsx: Balance Sheet → History's line through the one `Chart` (`historyOptions.ts`). KEYED ON ITS
 * PICTURE, as `KindBars.tsx` is: a new picture builds a fresh chart, so the line always stands on the scale the options state
 * (insight 169).
 */
import { useRef } from 'react'
import type { Options } from 'highcharts/highcharts.src'
import { Chart } from './Chart'
import { historyOptions, type HistoryLineInput } from './historyOptions'

export function HistoryLine({ chartId, ...input }: HistoryLineInput & { readonly chartId: string }) {
  const key = JSON.stringify([input.points, input.ticks, input.words, input.height, input.monthGap])
  const held = useRef<{ readonly key: string; readonly options: Options } | null>(null)
  if (held.current === null || held.current.key !== key) held.current = { key, options: historyOptions(input) }
  return <Chart key={key} options={held.current.options} chartId={chartId} />
}
