/*
 * src/viz/charts/stressBarsOptions.ts: Retirement → Stress Test's one chart (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11; ref 2.13; `rc-analysis/FRAME_stress-test-full-page-hover-tooltip.png`). PURE: every count, height and word
 * arrives from the composer (`stressView.ts`).
 *
 * One bar per stress on a FIXED scale of 0 to 10 (never fitted to the bars, so a chart rebuilt for new runs keeps its
 * axis; insight 169), each bar's count printed on top in dark text with no hover needed, its name and size under it.
 * RightCapital's ten hues are kept as the bars' colours, but colour carries nothing (several neighbours merge for a
 * colour-blind reader, ref 3.4; `RC_PAIRS` lists each pair): Baseline, the plan with no stress, is drawn as an OUTLINE and
 * named (a plan that holds a spending style is named without it); Combined, every stress at once, is CROSS-HATCHED and
 * named; each other bar is solid and named.
 *
 * The counts are never deferred (a series-level `defer: false`: a point-level one is ignored, and a deferred label waits
 * on the morph and stays at opacity 0 under a pinned clock, insight 169), and the columns never grow in (a host
 * re-render mid-growth stopped RC4's bar flat).
 *
 * ELEVEN BARS (the engine-stresses plan's U9, measured 2026-12-08 with eleven planted bars at the ceiling): at his
 * 1440 px window a slot is about 111 px and the ceiling's count about 126 px on one line, so past six bars every count
 * wraps onto two lines ("better than / 9 of 10"), which a slot holds down to the 68rem window. On the phone eleven
 * columns are 22 px each, with no room for a name or a count, so the phone draws the same bars HORIZONTALLY: a row per
 * bar, its name and size at the left, its count past the bar's end, the chart as tall as its rows ({@link stressPhoneHeight}).
 */
import type { Options, PointOptionsObject } from 'highcharts/highcharts.src'
import { chartWordsOptions, type ChartWords } from './chartA11y'

export type StressBarRole = 'baseline' | 'stress' | 'combined'

export interface StressChartBar {
  readonly id: string
  readonly name: string
  /** The line under the name: the stress's size ("20% less"), or Baseline's and Combined's own words. */
  readonly detail: string
  /** The count the bar stands to, 0 to 9 (the ring's arc), or null where the bar has no count yet (no column). */
  readonly height: number | null
  /** The printed count ("7 of 10", "better than 9 of 10"), or '' where the bar has none. */
  readonly count: string
  readonly role: StressBarRole
  /** The series colour slot (`palette.ts`'s `RC_SERIES` order). */
  readonly colorIndex: number
  /** The screen reader's sentence for the bar. */
  readonly point: string
}

export interface StressBarsInput {
  readonly bars: readonly StressChartBar[]
  readonly axisTitle: string
  readonly words: ChartWords
  readonly height: number
  /** A narrow chart (the phone): a long count wraps onto two lines inside its bar's slot. */
  readonly narrow: boolean
  /** Baseline's line names the spending style the plan is counted without ("without Floor and Ceiling"):
   *  the phone's name column widens for it ({@link PHONE_NAME_MARGIN_STYLED}). */
  readonly styledBaseline: boolean
}

/** The scale's top: ten futures out of ten, fixed. */
export const STRESS_AXIS_MAX = 10

/** Past this many bars a count wraps onto two lines at the laptop too (the ceiling's words outgrow a slot). */
export const STRESS_ONE_LINE_COUNTS_MAX = 6

/** The phone's chart height for `bars` bars, for every page that draws them (Stress Test, and Health Care's two care bars): a
 *  row each (a name and a size over at most three lines, or a two-line count), the value axis under the rows, and the credit
 *  under the axis's title. The rows get what the bands below leave, so a band that grows is paid for here. */
export const stressPhoneHeight = (bars: number): number => 76 + 54 * bars

/** The phone's name column, in px: Highcharts wraps a vertical axis's labels at the chart's left margin less its spacing
 *  (`Axis.getSlotWidth`), so a fixed margin is the column every name and size wraps in. */
const PHONE_NAME_MARGIN = 128
/** The same where Baseline's line names a spending style: "your plan without" is 111 px, two more than the plain column
 *  holds, so there the name ran to four lines in a row made for three, its last line against the next bar's name
 *  (measured 2026-12-17 at 390 wide). */
const PHONE_NAME_MARGIN_STYLED = 136

/** A count broken onto lines of about `width` characters at its spaces (a narrow bar's long words wrap, never cut). */
export function wrapWords(text: string, width: number): string {
  const words = text.split(' ')
  const lines: string[] = []
  for (const w of words) {
    const last = lines[lines.length - 1]
    if (last !== undefined && last.length + 1 + w.length <= width) lines[lines.length - 1] = `${last} ${w}`
    else lines.push(w)
  }
  return lines.join('<br>')
}

export function stressBarsOptions(input: StressBarsInput): Options {
  const { bars, words, height, narrow, styledBaseline } = input
  const wrapCount = narrow || bars.length > STRESS_ONE_LINE_COUNTS_MAX
  const spoken = chartWordsOptions(words)
  const labelOf = new Map(bars.map((b, i) => [i, `${b.name}<br>${b.detail}`]))
  const data = bars.map(
    (b, i): PointOptionsObject => ({
      x: i,
      y: b.height,
      colorIndex: b.colorIndex,
      className: `b9-stress-bar b9-stress-bar--${b.id} b9-stress-${b.role}`,
      custom: { count: b.count, point: b.point },
    }),
  )
  return {
    // On the phone the bars lie across (a row per bar) and the right edge holds a two-line count past the longest bar. The
    // value axis runs along the bottom there, so its title and the credit shared a row 324 px wide: 3 px apart, and under a
    // styled plan's wider name column 1 px into each other (measured 2026-12-28 on Windows; past 2 px on CI's ubuntu). So
    // the credit has a band of its own under the title, and the chart's height pays for it, never the rows. At
    // the laptop the top holds a two-line count over a bar at the ceiling (the plot's top step is about 12 px of it), and
    // the bottom holds the credit in a band of its own under the bars' names: the last bar's name and size move right as
    // bars are added, and from five bars on they ran into a credit drawn beside them (`health` at U2, measured
    // 2026-12-08: "every stress at once" 20 px into "Highcharts.com"). The band comes off the plot; the chart's height
    // stays the one the page's frame was measured at. At 16 px the last bar's lowest line stood on the credit (their boxes
    // shared 1 px on most plans, measured 2026-12-28); 20 parts them by 3.
    chart: narrow ? { type: 'column', inverted: true, height, marginLeft: styledBaseline ? PHONE_NAME_MARGIN_STYLED : PHONE_NAME_MARGIN, spacingTop: 8, spacingBottom: 24, spacingRight: 84, spacingLeft: 4 } : { type: 'column', height, spacingTop: 30, spacingBottom: 20 },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: { ...spoken.accessibility, point: { descriptionFormatter: (p) => String((p.options.custom as { point?: string } | undefined)?.point ?? '') } },
    legend: { enabled: false },
    tooltip: { enabled: false },
    credits: { enabled: true, position: { align: 'right', verticalAlign: 'bottom', x: -4, y: -2 } },
    xAxis: {
      categories: bars.map((b) => b.name),
      lineWidth: 1,
      // Each bar's name and its size under it; never rotated or cut (a cut label hides content).
      labels: {
        autoRotationLimit: 0,
        overflow: 'allow',
        style: { textOverflow: 'clip', whiteSpace: 'normal' } as const,
        formatter: (ctx) => labelOf.get(Number(ctx.pos)) ?? '',
      },
    },
    yAxis: {
      type: 'linear',
      min: 0,
      max: STRESS_AXIS_MAX,
      startOnTick: false,
      endOnTick: false,
      tickPositions: [0, 2, 4, 6, 8, 10],
      title: { text: input.axisTitle },
      // Never rotated (the phone's value axis runs across under the rows).
      labels: { rotation: 0, formatter: (ctx) => String(ctx.value) },
    },
    plotOptions: { column: { borderRadius: 4, pointPadding: 0.12, groupPadding: 0.12, maxPointWidth: 72 } },
    series: [
      {
        type: 'column',
        id: 'stress-bars',
        name: words.title,
        className: 'b9-stress-series',
        animation: false,
        data,
        dataLabels: {
          enabled: true,
          defer: false,
          crop: false,
          overflow: 'allow',
          allowOverlap: true,
          useHTML: false,
          formatter: function () {
            const count = String((this as unknown as { point: { custom?: { count?: string } } }).point.custom?.count ?? '')
            return wrapCount ? wrapWords(count, 11) : count
          },
        },
      },
    ],
  }
}
