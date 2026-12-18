/*
 * src/viz/charts/OddsByStopYear.tsx: the "Odds by stop year" chart (plan docs/plans/6-rightcapital-ui-plan.md, RC4,
 * critique 3): `oddsByStopYearOptions.ts`'s options through the one `Chart`. Its rows and its labels' column are sized
 * in the reader's root font, and its labels stack onto lines when its own box is narrow; both are read here (the
 * options builder stays pure). The chart waits for its first measurement, so it never draws at one size, then another,
 * and a new set of series builds a new chart.
 */
import { useLayoutEffect, useRef, useState } from 'react'
import type { Options } from 'highcharts/highcharts.src'
import { Chart } from './Chart'
import { oddsByStopYearOptions, type OddsChartInput } from './oddsByStopYearOptions'

/** The root font size in px: the reader's browser default (16 unless they raised it). */
function rootFontPx(): number {
  if (typeof document === 'undefined') return 16
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize)
  return Number.isFinite(px) && px > 0 ? px : 16
}

/** `onNarrow`: told the chart's narrow flag each time it is measured or flips, so the page can put the key line where the
 *  legend is (above the plot on a narrow chart): the viewport's tier is not this chart's width. */
export function OddsByStopYear({ onNarrow, ...props }: Omit<OddsChartInput, 'remPx' | 'narrow'> & { readonly onNarrow: (narrow: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (el === null) return
    setWidth(el.getBoundingClientRect().width)
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width
      if (w !== undefined) setWidth(w)
    })
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const remPx = rootFontPx()
  // The switch is the plan's own (its gutter): a wider label column moves it up with the column, so the plot keeps its width.
  const narrow = width !== null && width < props.labels.gutter.narrowBelow * remPx
  const measured = width !== null
  useLayoutEffect(() => {
    if (measured) onNarrow(narrow)
  }, [measured, narrow, onNarrow])
  const key = JSON.stringify([props.series, props.barRung, remPx, narrow])
  const held = useRef<{ readonly key: string; readonly labels: OddsChartInput['labels']; readonly options: Options } | null>(null)
  if (held.current === null || held.current.key !== key || held.current.labels !== props.labels) {
    held.current = { key, labels: props.labels, options: oddsByStopYearOptions({ ...props, remPx, narrow }) }
  }
  // A new set of series (the style's own curve arriving or leaving, the essentials' track), or a width that moves the
  // styled chart's legend above or below the plot, builds a new chart: its container class and its legend's keys and place
  // are the chart's own options, and an update in place is not trusted to carry them (insight 169: rebuild a Highcharts
  // chart when its shape changes).
  const ids = props.series.map((s) => s.id)
  const shape = ids.includes('style') ? `${ids.join(' ')} ${narrow ? 'narrow' : 'wide'}` : ids.join(' ')
  return <div ref={box}>{width === null ? null : <Chart key={shape} options={held.current.options} chartId="odds" className="b9-odds" />}</div>
}
