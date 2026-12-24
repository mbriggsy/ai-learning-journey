/*
 * src/viz/charts/historyOptions.ts: Dashboard → Balance Sheet → History's one chart: what his accounts held. PURE: every
 * figure, tick and word arrives from the composer (`balanceSheetView.ts`).
 *
 * One line on a linear axis from $0. The x axis is DAYS, not positions, so two points a month apart sit closer than two a
 * year apart. Every point wears a marker: a point is a day he entered a balance, and the line between two is only a guide.
 * One series, named by the title over it, so no legend and no colour to read. The newest total is printed in the gutter
 * right of the line, where no fall can run through it; every other figure is in the tooltip and in the table underneath.
 */
import type { Options, PointOptionsObject } from 'highcharts/highcharts.src'
import { chartWordsOptions, type ChartWords } from './chartA11y'

export interface HistoryLinePoint {
  /** The local epoch day. */
  readonly day: number
  readonly total: number
  readonly figure: string
  /** The axis's words for the point's month ("Jan 2026"). */
  readonly month: string
  /** The tooltip and the screen reader's sentence. */
  readonly words: string
}

export interface HistoryLineInput {
  /** At least two, oldest first. */
  readonly points: readonly HistoryLinePoint[]
  /** The y axis's ticks, $0 first and the lattice's ceiling last, each with its words. */
  readonly ticks: readonly { readonly dollars: number; readonly label: string }[]
  readonly words: ChartWords
  readonly height: number
  /** The least room between two months on the axis, as a share of its length: the caller knows the width. */
  readonly monthGap: number
}

/** The gutter that holds the newest total: "$9,999,999" at the label's size is about 76 px. */
const GUTTER_PX = 96

/** The points whose month the axis names: the first and the last always, and each between them with room on both sides. */
export function monthTicks(days: readonly number[], gap: number): number[] {
  const first = days[0]!
  const last = days.at(-1)!
  const room = (last - first) * gap
  const kept = [first]
  for (const day of days.slice(1, -1)) if (day - kept.at(-1)! >= room && last - day >= room) kept.push(day)
  return [...kept, last]
}

export function historyOptions({ points, ticks, words, height, monthGap }: HistoryLineInput): Options {
  if (points.length < 2) throw new RangeError('historyOptions: a line needs two points')
  const spoken = chartWordsOptions(words)
  const byDay = new Map(points.map((p) => [p.day, p]))
  const tickLabel = new Map(ticks.map((t) => [t.dollars, t.label]))
  return {
    chart: { type: 'line', height, spacingTop: 12, spacingBottom: 22, marginRight: GUTTER_PX },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: { ...spoken.accessibility, point: { descriptionFormatter: (p) => byDay.get(Number(p.x))?.words ?? '' } },
    legend: { enabled: false },
    tooltip: {
      formatter: function () {
        return byDay.get(Number((this as unknown as { readonly x?: number | string }).x))?.words ?? false
      },
    },
    credits: { enabled: true, position: { align: 'right', verticalAlign: 'bottom', x: -4, y: -2 } },
    xAxis: {
      type: 'linear',
      min: points[0]!.day,
      max: points.at(-1)!.day,
      tickPositions: monthTicks(points.map((p) => p.day), monthGap),
      title: { text: undefined },
      labels: { autoRotationLimit: 0, overflow: 'allow', formatter: (ctx) => byDay.get(Number(ctx.value))?.month ?? '' },
      crosshair: true,
    },
    yAxis: {
      type: 'linear',
      min: 0,
      max: ticks.at(-1)!.dollars,
      startOnTick: false,
      endOnTick: false,
      tickPositions: ticks.map((t) => t.dollars),
      title: { text: undefined },
      labels: { formatter: (ctx) => tickLabel.get(Number(ctx.value)) ?? '' },
    },
    series: [
      {
        type: 'line',
        id: 'history',
        name: words.title,
        className: 'b9-history',
        animation: false,
        // The first and last markers stand on the plot's edge and are never cut in half.
        clip: false,
        marker: { enabled: true, symbol: 'circle', radius: 4 },
        data: points.map(
          (p, i): PointOptionsObject => ({
            x: p.day,
            y: p.total,
            ...(i === points.length - 1
              ? { dataLabels: { enabled: true, defer: false, crop: false, overflow: 'allow', allowOverlap: true, useHTML: false, align: 'left', verticalAlign: 'middle', x: 8, y: 0, formatter: () => p.figure } }
              : {}),
          }),
        ),
      },
    ],
  }
}
