/*
 * src/viz/charts/healthPartsOptions.ts: one of Retirement → Health Care's four small charts (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC10; ref 2.15 corrected by critique 9). PURE: every figure, the shared scale,
 * the shared age range and every word arrive from the composer (`healthCareView.ts`). The bars and stretches are keyed by
 * the first person's age; the axis reads that age or the calendar year (the Display drawer's time axis,
 * `src/ui/displaySettings.ts`), mapped once here by `axisOffset`.
 *
 * One part per chart, one column per year, never stacked on another part (a sum of middle costs is not the middle
 * total). The four charts share ONE dollar lattice and ONE age range, so a bar in one reads against a bar in another
 * (insight 169): each axis prints its own $0 and its top, the same top on all four. The bars are one quiet hue: the
 * chart's title names the part, so colour carries nothing here. The marketplace part may carry the cliff's stretches:
 * a thin ink bracket over the years of one stretch, its ends turned down so two stretches side by side read as two. The
 * chart prints no count: each stretch's count is in the caption the page prints under the chart (the composer's
 * words). Over the brackets the counts ran together twice: two adjacent stretches on one row read "1 of 102 of 10"
 * (RC10), and once the yield was charged four stretches inside six years outran two alternating rows (2026-12-02). The
 * legend's one item is printed in HTML beside the chart's title by the page.
 */
import type { Options, PointOptionsObject, SeriesColumnOptions, SeriesLineOptions } from 'highcharts/highcharts.src'
import { buildYTicks, type DollarLattice } from '../bandData'
import { chartWordsOptions, hcPlain, type ChartWords } from './chartA11y'
import { timeTickStep } from './fanOptions'

export interface HealthPartBar {
  readonly age: number
  readonly value: number
  readonly point: string
}

export interface HealthCliffStretch {
  readonly fromAge: number
  readonly toAge: number
  readonly label: string
  readonly point: string
}

export interface HealthPartInput {
  readonly id: string
  /** The series' name (the part's title). */
  readonly name: string
  readonly bars: readonly HealthPartBar[]
  readonly cliff: readonly HealthCliffStretch[]
  /** The four charts' shared age range (the first person's ages). */
  readonly ages: { readonly first: number; readonly last: number }
  /** What to add to an age to put it on the axis: 0 on the ages axis, the calendar year less the age on the years axis
   *  (`offsetFromAge`). */
  readonly axisOffset: number
  readonly axisTitle: string
  readonly lattice: DollarLattice
  readonly axisDollar: (dollars: number) => string
  readonly words: ChartWords
  readonly height: number
}

/** The classes the chart's marks carry (`chartTheme.css`). */
export const HEALTH_CLASSES = { bar: 'b9-health-bar', cliff: 'b9-health-cliff' } as const

/** Room above the plot for the credit in the top right corner and the bracket's stroke at the scale's top: the same on
 *  all four charts, so their plots stay one height. */
export const HEALTH_SPACING_TOP = 16

/** Where a bracket's turned-down ends stop, as a share of the scale's top. */
export const HEALTH_BRACKET_END = 0.93

export function healthPartOptions(input: HealthPartInput): Options {
  const { lattice, ages } = input
  const at = (age: number): number => age + input.axisOffset
  const spoken = chartWordsOptions(input.words)
  const ticks = buildYTicks(lattice, input.axisDollar)
  // Words on $0 and the top only: the small plot set every gridline's words a few pixels apart. Every gridline stays.
  const tickLabel = new Map(ticks.filter((_, i) => i === 0 || i === ticks.length - 1).map((t) => [t.dollars, t.label]))
  const bars: SeriesColumnOptions = {
    type: 'column',
    id: `${input.id}-bars`,
    name: input.name,
    className: HEALTH_CLASSES.bar,
    // No entrance growth: a column grows by scaling its group, and a re-render mid-growth stopped it flat (RC4).
    animation: false,
    data: input.bars.map((b): PointOptionsObject => ({ x: at(b.age), y: b.value, custom: { point: b.point } })),
  }
  const cliff = input.cliff.map((c, i): SeriesLineOptions => ({
    type: 'line',
    id: `${input.id}-cliff-${i}`,
    name: c.label,
    className: HEALTH_CLASSES.cliff,
    showInLegend: false,
    enableMouseTracking: false,
    marker: { enabled: false },
    // A bracket over the stretch's columns at the top of the plot, its two ends turned down so two stretches side by side
    // read as two. Its count prints in the page's caption, never here.
    data: [
      { x: at(c.fromAge) - 0.4, y: lattice.ceiling * HEALTH_BRACKET_END, custom: { point: c.point } },
      { x: at(c.fromAge) - 0.4, y: lattice.ceiling, custom: { point: c.point } },
      { x: at((c.fromAge + c.toAge) / 2), y: lattice.ceiling, custom: { point: c.point } },
      { x: at(c.toAge) + 0.4, y: lattice.ceiling, custom: { point: c.point } },
      { x: at(c.toAge) + 0.4, y: lattice.ceiling * HEALTH_BRACKET_END, custom: { point: c.point } },
    ],
  }))
  return {
    chart: { type: 'column', height: input.height, spacingTop: HEALTH_SPACING_TOP, spacingBottom: 6, spacingRight: 8 },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: { ...spoken.accessibility, point: { descriptionFormatter: (p) => String((p.options.custom as { point?: string } | undefined)?.point ?? '') } },
    legend: { enabled: false },
    // The credit stays on every chart (the Personal Use licence), in the top right corner's spacing: the bottom right
    // holds the last age's words.
    credits: { enabled: true, position: { align: 'right', verticalAlign: 'top', x: -4, y: 12 } },
    tooltip: {
      // A bar’s sentence names the first person’s age by their typed name: escaped where it is drawn (`hcPlain`); the
      // spoken copy above stays raw.
      formatter: function () {
        return hcPlain(String(((this as unknown as { point: { options: { custom?: { point?: string } } } }).point.options.custom?.point) ?? ''))
      },
    },
    xAxis: { type: 'linear', min: at(ages.first) - 0.5, max: at(ages.last) + 0.5, allowDecimals: false, tickInterval: timeTickStep(at(ages.first)), lineWidth: 1, title: { text: undefined } },
    yAxis: {
      type: 'linear',
      min: 0,
      max: lattice.ceiling,
      startOnTick: false,
      endOnTick: false,
      tickPositions: ticks.map((t) => t.dollars),
      title: { text: undefined },
      labels: { formatter: (ctx) => tickLabel.get(Number(ctx.value)) ?? '' },
    },
    plotOptions: {
      column: { borderRadius: 1, pointPadding: 0.08, groupPadding: 0.04 },
      line: { lineWidth: 1.5 },
    },
    series: [bars, ...cliff],
  }
}

/** One person's age bands (Retirement → Health Care → Each of you): a bar per band, its figure printed over it. */
export interface HealthBandInput {
  readonly id: string
  readonly name: string
  readonly bars: readonly { readonly name: string; readonly value: number; readonly mark: string; readonly point: string }[]
  /** The two people's shared dollar scale. */
  readonly lattice: DollarLattice
  readonly axisDollar: (dollars: number) => string
  readonly words: ChartWords
  readonly height: number
}

/** The room over the plot for a figure printed on a bar that reaches the scale's top. */
export const HEALTH_BAND_SPACING_TOP = 30

export function healthBandOptions(input: HealthBandInput): Options {
  const spoken = chartWordsOptions(input.words)
  const ticks = buildYTicks(input.lattice, input.axisDollar)
  const tickLabel = new Map(ticks.filter((_, i) => i === 0 || i === ticks.length - 1).map((t) => [t.dollars, t.label]))
  return {
    chart: { type: 'column', height: input.height, spacingTop: HEALTH_BAND_SPACING_TOP, spacingBottom: 6, spacingRight: 8 },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: { ...spoken.accessibility, point: { descriptionFormatter: (p) => String((p.options.custom as { point?: string } | undefined)?.point ?? '') } },
    legend: { enabled: false },
    credits: { enabled: true, position: { align: 'right', verticalAlign: 'top', x: -4, y: 12 } },
    tooltip: {
      // A person's typed name is in the sentence: escaped where it is drawn (`hcPlain`), as the small charts do.
      formatter: function () {
        return hcPlain(String(((this as unknown as { point: { options: { custom?: { point?: string } } } }).point.options.custom?.point) ?? ''))
      },
    },
    xAxis: { categories: input.bars.map((b) => b.name), lineWidth: 1, title: { text: undefined } },
    yAxis: {
      type: 'linear',
      min: 0,
      max: input.lattice.ceiling,
      startOnTick: false,
      endOnTick: false,
      tickPositions: ticks.map((t) => t.dollars),
      title: { text: undefined },
      labels: { formatter: (ctx) => tickLabel.get(Number(ctx.value)) ?? '' },
    },
    plotOptions: { column: { borderRadius: 2, maxPointWidth: 56, pointPadding: 0.1, groupPadding: 0.1 } },
    series: [
      {
        type: 'column',
        id: `${input.id}-bars`,
        name: input.name,
        className: HEALTH_CLASSES.bar,
        animation: false,
        dataLabels: { enabled: true, crop: false, overflow: 'allow', defer: false, formatter: function () { return String((this.options.custom as { mark?: string } | undefined)?.mark ?? '') } },
        data: input.bars.map((b): PointOptionsObject => ({ name: b.name, y: b.value, custom: { point: b.point, mark: b.mark } })),
      },
    ],
  }
}
