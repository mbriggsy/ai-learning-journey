/*
 * src/viz/charts/incomeSourcesOptions.ts: columns over the plan's years (plan docs/plans/6-rightcapital-ui-plan.md, RC17;
 * `rc-analysis/retirement-details-tab-retirement-analysis__cleanshot-2024-07-29-at-13-47-56-2x.png`). PURE: every value,
 * tick and word arrives from the composer (`retirementDetailsView.ts`, `savingsView.ts`).
 *
 * One column per year, its parts stacked from the bottom in the composer's order: Retirement Details' income sources
 * (Social Security, other income, then the withdrawals from taxable, pre-tax, Roth and the HSA), its spending (spending,
 * income tax, health premiums) and its withdrawal rate; Savings' deposits by account and its working years' left over
 * (which can run below $0: a short year, drawn under the zero line, which then carries an ink rule). Each part wears its
 * colour slot AND its pattern (`patterns.ts`), named in the legend and in each column's hover, so colour is never the
 * only signal; the legend runs bottom-up, as the stack does.
 *
 * THE YEAR THE MONEY RAN OUT (`ranOut`): that year's row records what the year asked for, not what was paid, so it draws
 * no column. A cross-hatched band stands over the year instead, with "Money ran out this year" printed over it and no
 * dollar figure, and the axis ends there (`xAxis.max` at that year, so the band is one whole column slot; the composer's
 * notes say the chart ends). The rule's two charts run on past it, to the plan's last year (below), and so does the income
 * chart (`runsOnTo`) where the engine gives what that year and the years after it paid: their columns are drawn, the
 * shortage on top in the red cross, and the band is a plain outline.
 *
 * The y axis is linear on the composer's lattice (from $0, or below it for a short year); the x axis is the first
 * person's age or the calendar year (`axisOffset`, as `stackedAreasOptions.ts`). No value is printed on a column (one per
 * year would crowd the plot): the hover prints each part and the key-metric column carries the figures in words.
 *
 * THE RULE'S YEARLY CHECK (map gap 9's U8, `rule` below): the same columns, one series of the row's raw `test.x` on a
 * percent axis, with what only that chart draws: a blank slot (a null point carrying its own sentence, never a column at
 * 0) for each year with no test, the cut and raise lines stepped over each open year with a page-coloured halo under
 * them, the cut and raise triangles over their years, and one year range fixed by the composer, the axis's own end: where
 * the rule's money runs out, its band stands inside the plot and each year after it is a blank slot, so the years line up
 * with the spending chart beside it, which draws them. Absent on every other chart, whose options it leaves exactly as
 * they were. The lines and marks are `ruleChartsOptions.ts`' (one seam with
 * the rule's spending chart).
 */
import type { Options, PointOptionsObject, SeriesColumnOptions, SeriesLineOptions, XAxisPlotBandsOptions } from 'highcharts/highcharts.src'
import { chartWordsOptions, hcPlain, type ChartWords } from './chartA11y'
import { PATTERN_IDS, type PatternKind } from './patterns'
import { RULE_X_PAD, RULE_Z, ruleBandSide, ruleLineSeries, ruleMarkSeries, type RuleLineInput, type RuleMarkInput } from './ruleChartsOptions'

export interface YearValue {
  readonly year: number
  readonly value: number
  /** The point's own sentence, spoken and hovered (the rule's check, U8); every other chart composes it from `pointWords`. */
  readonly point?: string
  /** What the value holds, a whole line of its own: hovered under the value and spoken after it. */
  readonly holds?: string
}

export interface YearSource {
  readonly id: string
  readonly name: string
  readonly colorIndex: number
  readonly pattern: PatternKind | 'solid'
  readonly points: readonly YearValue[]
}

export interface YearBarsInput {
  /** The parts, bottom-up. */
  readonly sources: readonly YearSource[]
  /** The y axis's ticks with their words, lowest first. */
  readonly ticks: readonly { readonly value: number; readonly label: string }[]
  /** A value as the hover prints it (`~$12,000`, `4.2%`). */
  readonly valueText: (value: number) => string
  /** A point's spoken sentence from the axis's number, the part's name and its value. */
  readonly pointWords: (axisNumber: number, name: string, value: number) => string
  readonly words: ChartWords
  readonly height: number
  readonly axisTitle: string
  readonly axisOffset: number
  /** The year the money ran out, drawn as a cross-hatched band with its words over it. */
  readonly ranOut?: { readonly year: number; readonly label: string }
  /** Lifts the ran-out words clear of the axis's top label, with the same room added over the plot (Net Worth's). Absent on
   *  every other chart, whose options it leaves as they were. */
  readonly ranOutLifted?: true
  /** The chart's last year where its columns run on past the run-out (Retirement Details' income chart): the band then
   *  stands inside the plot over a drawn column, with no hatch, so the cross means the shortage alone. */
  readonly runsOnTo?: number
  /** The legend: on for two parts or more. */
  readonly legend: boolean
  /** The year the page's own readout reads (Tax Estimate), marked by a thin upright line over the columns: a full-height
   *  column would hide one behind it. */
  readonly chosenYear?: number
  /** Years with no value at all (Tax Estimate's rate in a year with no income): an empty slot with its own sentence, never
   *  a column at 0. They keep the year on the axis. */
  readonly blanks?: readonly { readonly year: number; readonly point: string }[]
  /** One line over the columns (Net Worth's total), named in the legend; a null value is a gap in it. Absent on every other
   *  chart, whose options it leaves as they were. */
  readonly line?: { readonly name: string; readonly points: readonly { readonly year: number; readonly value: number | null }[] }
  /** The rule's yearly check's extras (U8): absent on every other chart. */
  readonly rule?: YearBarsRule
}

/** What only the rule's yearly check draws (U8). */
export interface YearBarsRule {
  /** Years with no test: a blank slot, each with its own sentence (never the library's "No value"). */
  readonly blanks: readonly { readonly year: number; readonly point: string }[]
  readonly lines: readonly RuleLineInput[]
  readonly marks: readonly RuleMarkInput[]
  /** The axis's years, the first and the plan's last (the spending chart beside it shares them). */
  readonly years: { readonly from: number; readonly through: number }
}

/** The line over the columns ({@link YearBarsInput.line}): ink, so no series hue is spent on a total. */
export const YEAR_LINE_CLASS = 'b9-year-line'

export const RANOUT_BAND_CLASS = 'b9-ranout-band'
/** The band over a year that draws its column: an outline, no hatch. */
export const RANOUT_BAND_PLAIN_CLASS = 'b9-ranout-band-plain'
/** The ran-out words' box in CSS px: wide enough for them on one line at the label size (a band's label otherwise wraps
 *  to the band's own width, Highcharts' `inside` default for a band). */
export const RANOUT_LABEL_WIDTH = 240
/** How far the lifted words rise ({@link YearBarsInput.ranOutLifted}), in CSS px. Run left on a phone they pass over the axis's
 *  top label, which stands half its height over the plot's top edge. */
export const RANOUT_LIFT = 10

/** The ran-out year's band: one whole column slot, its words on one line over the plot's top edge, running from the band to
 *  `side`. The plain charts end at the band, so theirs run left; the rule's two charts run on past it and hand the side
 *  that has the room (`ruleBandSide`). */
export function ranOutPlotBand(ranOutX: number, label: string, side: 'left' | 'right' = 'left', lift = 0): XAxisPlotBandsOptions {
  const edge = side === 'left' ? 'right' : 'left'
  return {
    from: ranOutX - 0.5,
    to: ranOutX + 0.5,
    className: RANOUT_BAND_CLASS,
    zIndex: 3,
    // A NUMBER width (Highcharts appends 'px' itself): without one the label wraps to the band's own width, one
    // word per line; with it the words print on one line over the plot's top edge, aligned to the band's far edge.
    label: {
      text: hcPlain(label),
      align: edge,
      verticalAlign: 'top',
      textAlign: edge,
      x: 0,
      y: -8 - lift,
      useHTML: false,
      style: { width: RANOUT_LABEL_WIDTH },
    },
  }
}

/** Over the columns: Highcharts draws every series in one group at 3. */
export const CHOSEN_YEAR_Z = 4

export function yearBarsOptions(input: YearBarsInput): Options {
  if (input.rule !== undefined) return ruleCheckOptions(input, input.rule)
  const { sources, ticks, valueText, axisOffset } = input
  const spoken = chartWordsOptions(input.words)
  const tickLabel = new Map(ticks.map((t) => [t.value, t.label]))
  const low = ticks[0]?.value ?? 0
  const high = ticks[ticks.length - 1]?.value ?? 0
  const ranOutX = input.ranOut === undefined ? undefined : input.ranOut.year + axisOffset
  const lift = input.ranOutLifted === true ? RANOUT_LIFT : 0
  // A short span (a few working years) ticks every year or two, so the axis names more than one of them.
  const xs = [...sources.flatMap((s) => s.points.map((p) => p.year)), ...(input.blanks ?? []).map((b) => b.year)]
  const span = xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs)
  const tickInterval = span <= 8 ? 1 : span <= 16 ? 2 : axisOffset === 0 ? 10 : 5
  // Highcharts stacks the FIRST series on top, so the series run top-down and the legend runs reversed (bottom-up).
  const topDown = [...sources].reverse()
  return {
    // The ran-out words print over the plot's top edge, in the band the spacing holds for them.
    chart: { type: 'column', height: input.height, spacingTop: input.ranOut !== undefined ? 28 + lift : 16, spacingRight: 16 },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: { ...spoken.accessibility, point: { descriptionFormatter: (p) => customOf(p).point ?? spokenPoint(input.pointWords(Number(p.x), p.series.name, Number(p.y ?? 0)), customOf(p).holds) } },
    legend: { enabled: input.legend, align: 'center', verticalAlign: 'bottom', reversed: true },
    // On a narrow chart the legend's items flow by their own widths: aligned columns take the widest item's width, so a
    // long name ("From inherited IRAs", U13) left room for one column, and seven rows ran past the half of the chart
    // Highcharts gives a legend, which then paged ("1/2") and cut a name in half (U13's phone look).
    responsive: { rules: [{ condition: { maxWidth: 480 }, chartOptions: { legend: { alignColumns: false } } }] },
    credits: { enabled: true, position: { align: 'right', verticalAlign: 'bottom', x: -4, y: -2 } },
    tooltip: {
      shared: true,
      formatter: function () {
        const ctx = this as unknown as { x: number; points?: { series: { name: string }; y: number; options?: { custom?: unknown } }[] }
        return [`${hcPlain(input.axisTitle)} ${ctx.x}`, ...[...(ctx.points ?? [])].reverse().flatMap((p) => [`${p.series.name}: ${valueText(p.y)}`, ...holdsLine(customOf({ options: p.options ?? {} }).holds)])].join('<br/>')
      },
    },
    xAxis: {
      type: 'linear',
      allowDecimals: false,
      tickInterval,
      lineWidth: 1,
      title: { text: hcPlain(input.axisTitle) },
      ...(input.chosenYear !== undefined ? { plotLines: [{ value: input.chosenYear + axisOffset, className: 'b9-year-chosen', zIndex: CHOSEN_YEAR_Z }] } : {}),
      ...(ranOutX !== undefined
        ? {
            // The axis runs through the ran-out year, so its band is a whole column slot inside the plot (the composer's
            // rows stop before it; left to the data, the band sat past the last column as a sliver).
            ...(input.runsOnTo === undefined
              ? { max: ranOutX, plotBands: [ranOutPlotBand(ranOutX, input.ranOut!.label, 'left', lift)] }
              : {
                  max: input.runsOnTo + axisOffset,
                  plotBands: [{ ...ranOutPlotBand(ranOutX, input.ranOut!.label, ruleBandSide(ranOutX, Math.min(...xs) + axisOffset, input.runsOnTo + axisOffset), lift), className: RANOUT_BAND_PLAIN_CLASS }],
                }),
          }
        : {}),
    },
    yAxis: {
      type: 'linear',
      min: low,
      max: high,
      startOnTick: false,
      endOnTick: false,
      tickPositions: ticks.map((t) => t.value),
      title: { text: undefined },
      labels: { formatter: (ctx) => tickLabel.get(Number(ctx.value)) ?? '' },
      ...(low < 0 ? { plotLines: [{ value: 0, width: 1, className: 'b9-zero-line', zIndex: 3 }] } : {}),
    },
    plotOptions: {
      column: { stacking: 'normal', borderRadius: 2, pointPadding: 0.08, groupPadding: 0.06, maxPointWidth: 28, states: { hover: { brightness: 0 } } },
    },
    series: [...topDown.map(
      (s): SeriesColumnOptions => ({
        type: 'column',
        id: `year-${s.id}`,
        name: s.name,
        colorIndex: s.colorIndex,
        className: [`b9-year-part b9-year-part--${s.id}`, s.pattern === 'solid' ? '' : PATTERN_IDS[s.pattern]].filter((c) => c !== '').join(' '),
        // No entrance growth: a column grows by scaling its group, and a host re-render mid-growth stopped RC4's bar flat.
        animation: false,
        data: withBlanks(
          s.points.map((p): PointOptionsObject => ({ x: p.year + axisOffset, y: p.value, ...(p.holds !== undefined ? { custom: { holds: p.holds } } : {}) })),
          input.blanks,
          axisOffset,
        ),
      }),
    ), ...(input.line === undefined ? [] : [lineOver(input.line, axisOffset)])],
  }
}

const lineOver = (line: NonNullable<YearBarsInput['line']>, axisOffset: number): SeriesLineOptions => ({
  type: 'line',
  id: 'year-line',
  name: line.name,
  className: YEAR_LINE_CLASS,
  zIndex: CHOSEN_YEAR_Z,
  connectNulls: false,
  marker: { enabled: line.points.filter((p) => p.value !== null).length === 1, symbol: 'circle', radius: 4 },
  animation: false,
  data: line.points.map((p): PointOptionsObject => ({ x: p.year + axisOffset, y: p.value })),
})

/** A series' points with the blank years' null points among them, in year order. */
const withBlanks = (points: PointOptionsObject[], blanks: YearBarsInput['blanks'], axisOffset: number): PointOptionsObject[] =>
  blanks === undefined
    ? points
    : [...points, ...blanks.map((b): PointOptionsObject => ({ x: b.year + axisOffset, y: null, custom: { point: b.point } }))].sort((a, b) => Number(a.x) - Number(b.x))

/** The custom fields a rule chart's points carry: their sentence, or a pad's flag (a stepped line's end, never spoken). */
type RulePointCustom = { readonly point?: string; readonly pad?: true; readonly holds?: string }
const customOf = (p: { options: { custom?: unknown } }): RulePointCustom => (p.options.custom as RulePointCustom | undefined) ?? {}

const holdsLine = (holds: string | undefined): string[] => (holds === undefined ? [] : [hcPlain(holds)])
const spokenPoint = (words: string, holds: string | undefined): string => (holds === undefined ? words : `${words}. ${holds}.`)

/** The rule's yearly check (U8): one column series of raw `x` (blank years as null points with their sentences), the two
 *  lines over the columns with their halo under them (`RULE_Z`), the cut and raise marks, on the composer's percent ticks
 *  and one fixed year range. */
function ruleCheckOptions(input: YearBarsInput, rule: YearBarsRule): Options {
  const { ticks, axisOffset } = input
  const spoken = chartWordsOptions(input.words)
  const tickLabel = new Map(ticks.map((t) => [t.value, t.label]))
  const top = ticks[ticks.length - 1]?.value ?? 0
  const ranOutX = input.ranOut === undefined ? undefined : input.ranOut.year + axisOffset
  const from = rule.years.from + axisOffset
  const through = rule.years.through + axisOffset
  const span = through - from
  const tickInterval = span <= 8 ? 1 : span <= 16 ? 2 : axisOffset === 0 ? 10 : 5
  const bars = input.sources[0]
  const data: PointOptionsObject[] = [
    ...(bars?.points ?? []).map((p): PointOptionsObject => ({ x: p.year + axisOffset, y: p.value, ...(p.point !== undefined ? { custom: { point: p.point } } : {}) })),
    ...rule.blanks.map((b): PointOptionsObject => ({ x: b.year + axisOffset, y: null, custom: { point: b.point } })),
  ].sort((a, b) => Number(a.x) - Number(b.x))
  return {
    // The ran-out words print over the plot's top edge, in the band the spacing holds for them.
    chart: { type: 'column', height: input.height, spacingTop: input.ranOut !== undefined ? 28 : 16, spacingRight: 16 },
    title: { text: undefined },
    lang: spoken.lang,
    // A blank slot is a null point: described (`describeNull`), and by its own sentence, so the library's "No value"
    // never stands for a year (the formatter replaces the whole label, `SeriesDescriber.setPointScreenReaderAttribs`).
    accessibility: { ...spoken.accessibility, point: { describeNull: true, descriptionFormatter: (p) => customOf(p).point ?? '' } },
    // The legend names the lines and the marks; the bars are named by the chart's own heading over it. Its items flow by
    // their own widths at every size (aligned columns take the widest item's width, and the lines' worded names are long:
    // a row more of legend is a row less of plot).
    legend: { enabled: true, align: 'center', verticalAlign: 'bottom', alignColumns: false },
    credits: { enabled: true, position: { align: 'right', verticalAlign: 'bottom', x: -4, y: -2 } },
    tooltip: {
      formatter: function () {
        const c = customOf((this as unknown as { point: { options: { custom?: unknown } } }).point)
        return c.point === undefined || c.pad === true ? false : hcPlain(c.point)
      },
    },
    xAxis: {
      type: 'linear',
      allowDecimals: false,
      tickInterval,
      lineWidth: 1,
      title: { text: hcPlain(input.axisTitle) },
      min: from - RULE_X_PAD,
      max: through + RULE_X_PAD,
      ...(ranOutX !== undefined ? { plotBands: [ranOutPlotBand(ranOutX, input.ranOut!.label, ruleBandSide(ranOutX, from, through))] } : {}),
    },
    yAxis: {
      type: 'linear',
      min: 0,
      max: top,
      startOnTick: false,
      endOnTick: false,
      tickPositions: ticks.map((t) => t.value),
      title: { text: undefined },
      labels: { formatter: (ctx) => tickLabel.get(Number(ctx.value)) ?? '' },
    },
    plotOptions: {
      column: { borderRadius: 2, pointPadding: 0.08, groupPadding: 0.06, maxPointWidth: 28, states: { hover: { brightness: 0 } } },
    },
    series: [
      {
        type: 'column',
        id: `year-${bars?.id ?? 'check'}`,
        name: bars?.name ?? '',
        colorIndex: bars?.colorIndex ?? 0,
        className: `b9-year-part b9-year-part--${bars?.id ?? 'check'}`,
        showInLegend: false,
        // Over the lines' halo, under the lines (`RULE_Z`): left unset, a series group sits at 0.1, under the halo.
        zIndex: RULE_Z.columns,
        animation: false,
        data,
      },
      ...rule.lines.flatMap((l) => ruleLineSeries(l, axisOffset, true)),
      ...rule.marks.map((m) => ruleMarkSeries(m, axisOffset)),
    ],
  }
}
