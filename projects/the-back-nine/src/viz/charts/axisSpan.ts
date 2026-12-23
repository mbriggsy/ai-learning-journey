/*
 * src/viz/charts/axisSpan.ts: where a year chart draws its first and last year, for a slider that stands under it. The
 * page can't work it out (the axis labels' width sets the plot's left edge), so the chart reports it after each draw.
 */
import { useRef } from 'react'
import type { Options } from 'highcharts/highcharts.src'

/** The first year's place from the chart's left edge and the last year's from its right edge, in whole CSS px. */
export interface AxisSpan {
  readonly left: number
  readonly right: number
}

export interface AxisSpanAsk {
  /** The slider's first and last calendar years. */
  readonly from: number
  readonly through: number
  readonly report: (span: AxisSpan) => void
}

/** Adds the report to a chart's options. The options are built once per picture, so the ask is read when the chart draws. */
export function useAxisSpan(ask: AxisSpanAsk | undefined, axisOffset: number): (options: Options) => Options {
  const held = useRef(ask)
  held.current = ask
  if (ask === undefined) return (options) => options
  return (options) => ({
    ...options,
    chart: {
      ...options.chart,
      events: {
        render: function () {
          const now = held.current
          const axis = this.xAxis[0]
          if (now === undefined || axis === undefined) return
          const left = Math.round(axis.toPixels(now.from + axisOffset, false))
          const right = Math.round(this.chartWidth - axis.toPixels(now.through + axisOffset, false))
          if (Number.isFinite(left) && Number.isFinite(right)) now.report({ left, right })
        },
      },
    },
  })
}
