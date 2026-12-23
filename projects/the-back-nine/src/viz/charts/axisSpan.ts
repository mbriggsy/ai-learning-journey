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

/** A chart's options with the report added after its own render handler (Calibration's keeps its line names apart). */
export function withAxisSpan(options: Options, asked: () => AxisSpanAsk | undefined, axisOffset: number): Options {
  const own = options.chart?.events?.render
  return {
    ...options,
    chart: {
      ...options.chart,
      events: {
        ...options.chart?.events,
        render: function (event) {
          own?.call(this, event)
          const ask = asked()
          const axis = this.xAxis[0]
          if (ask === undefined || axis === undefined) return
          const left = Math.round(axis.toPixels(ask.from + axisOffset, false))
          const right = Math.round(this.chartWidth - axis.toPixels(ask.through + axisOffset, false))
          if (Number.isFinite(left) && Number.isFinite(right)) ask.report({ left, right })
        },
      },
    },
  }
}

/** The options are built once per picture, so the ask is read when the chart draws, never held from the build. */
export function useAxisSpan(ask: AxisSpanAsk | undefined, axisOffset: number): (options: Options) => Options {
  const held = useRef(ask)
  held.current = ask
  return ask === undefined ? (options) => options : (options) => withAxisSpan(options, () => held.current, axisOffset)
}
