/*
 * src/viz/charts/ruleChartsOptions.ts: Retirement Details' spending-rule charts (map gap 9's U8;
 * `docs/plans/features/reacting-spending-build-spec.md`, "Step 3 as ruled"). PURE: every figure, tick, year and word
 * arrives from the composer (`ruleChartView.ts`, through `retirementDetailsView.ts`).
 *
 * Two jobs, one seam: the stepped lines and the marks both rule charts draw (the rule's yearly check takes them through
 * `yearBarsOptions`' `rule` extras, `incomeSourcesOptions.ts`), and the spending chart (`ruleSpendOptions`): the living
 * spending taken as an area, the spending as entered dashed over it, Floor and Ceiling's two limits, Guardrails' cut,
 * raise and skip marks, the round mark on the dashed line where the plan as entered runs out, the year the rule's own
 * money ran out as the menu's own hatched band. Both charts' axis ends on the composer's last year, the plan's own, so the
 * band stands inside the plot and the area and the dashed line run on past it at what each year paid.
 *
 * STEPPED, NEVER SLOPED. Each year's figure covers that year's whole slot (Highcharts' `step: 'center'`, each run padded
 * half a year at both ends so its first and last years cover their slots too), so a line that steps (a limit at a first
 * death) never reads as a year in between, and Floor and Ceiling's area never dips under its lower limit between two
 * years. A run's pads are never spoken and never hovered; a gap between runs is a null point, so a line stops where its
 * record does (a line open only to the cut's age, a limit absent before the rule starts).
 *
 * Colour is never the only signal (`back-nine-design`): each line has its own dash (`chartTheme.css`, on the line AND its
 * legend item: styled mode drops a dash set here) and its worded legend item; the cut, raise, skip and run-out marks are
 * four shapes (a triangle pointing down, one pointing up, a diamond, a circle), each named in the legend and each reading 3:1
 * on the page without colour; every pairing is an `RC_PAIRS` row. Every series sets `animation: false`; the chart's 250 ms morph on a change of future moves the area, and the marks
 * are placed at once (measured with motion on; the register's *On the Guardrails pair, the cut, raise and skipped-raise
 * marks jump to place…*).
 */
import type { Options, PointOptionsObject, SeriesAreaOptions, SeriesLineOptions, SeriesScatterOptions } from 'highcharts/highcharts.src'
import { chartWordsOptions, hcPlain, type ChartWords } from './chartA11y'
import { ranOutPlotBand } from './incomeSourcesOptions'

/** A stepped line: each year's figure over its slot, its own class (its dash and colour in `chartTheme.css`). */
export interface RuleLineInput {
  readonly id: string
  /** Its legend item's words. */
  readonly name: string
  readonly points: readonly { readonly year: number; readonly value: number }[]
  /** What it says beyond its name ('' for none). The series speaks its name once, then these words (U10's B-O2: a
   *  description that opened on the name read the name twice). */
  readonly more: string
}

/** One kind of mark: its shape, its colour slot, its points (each with its sentence). The rule's three are always present, empty
 *  where none; `entered-out` only where the chart draws that year. */
export interface RuleMarkInput {
  readonly id: 'cut' | 'raise' | 'skip' | 'entered-out'
  readonly name: string
  readonly points: readonly { readonly year: number; readonly value: number; readonly point: string }[]
}

/** The marks' shapes and colour slots (`palette.ts`' RC_PAIRS rows): a cut a triangle pointing down in orange, a raise one
 *  pointing up in green, each edged in a darker step of its own hue so it reads 3:1 on the page without colour
 *  (`chartTheme.css`, council G), a skipped raise a diamond in deep indigo, the plan as entered's run-out a circle in its
 *  own dashed line's sand-ink (no series slot holds that ink: `chartTheme.css` paints it over the sand slot named here). */
export const RULE_MARKS = {
  cut: { symbol: 'triangle-down', colorIndex: 2 },
  raise: { symbol: 'triangle', colorIndex: 1 },
  skip: { symbol: 'diamond', colorIndex: 9 },
  'entered-out': { symbol: 'circle', colorIndex: 10 },
} as const

/** Each mark's radius in px: a 12 px shape, over the dataviz floor of 8. */
export const RULE_MARK_RADIUS = 6

/** The year range's margin past the first and the last year's slot centre, in years: three quarters of a slot, so a mark
 *  on the first or the last year stays inside the plot where a slot is narrow (a 27-year range on the phone gives a slot of
 *  about 11 px, and half of it is less than a mark's radius and ring: `datencguardrails`' first-year skip stood 2 px out of
 *  the plot at half a slot). Both rule charts take it, so the pair keeps one year range. */
export const RULE_X_PAD = 0.75

/** How much more room the run-out label has past the plot on its left than on its right, as a share of the plot's width:
 *  the y axis's labels take about 61 px and the bare margin 16, over the phone's plot of about 250 px, the narrowest
 *  drawn and the one that decides (a label is about 150 px). */
export const RULE_LABEL_LEFT_ROOM = 0.18

/** Which way the run-out label runs from its band, by the band's place on the axis: to the side with more room, the left
 *  side's axis labels counted. An early run-out's label runs right, a late one's left. Ages or years alike. */
export function ruleBandSide(ranOutX: number, from: number, through: number): 'left' | 'right' {
  const span = through - from + 2 * RULE_X_PAD
  const left = (ranOutX + 0.5 - (from - RULE_X_PAD)) / span
  const right = (through + RULE_X_PAD - (ranOutX - 0.5)) / span
  return left + RULE_LABEL_LEFT_ROOM >= right ? 'left' : 'right'
}

/** The classes the rule charts' marks carry (`chartTheme.css`). */
export const RULE_CLASSES = {
  check: 'b9-rule-check',
  spend: 'b9-rule-spend',
  taken: 'b9-rule-taken',
  line: 'b9-rule-line',
  halo: 'b9-rule-halo',
  mark: 'b9-rule-mark',
} as const

type RulePointCustom = { readonly point?: string; readonly pad?: true }
const customOf = (p: { options: { custom?: unknown } }): RulePointCustom => (p.options.custom as RulePointCustom | undefined) ?? {}

/** A stepped series' data: each run of consecutive years padded half a year at both ends (never spoken, never hovered),
 *  a null between runs. `point` gives a real point its sentence. */
export function steppedData(points: readonly { readonly year: number; readonly value: number; readonly point?: string }[], axisOffset: number): PointOptionsObject[] {
  const sorted = [...points].sort((a, b) => a.year - b.year)
  const out: PointOptionsObject[] = []
  const pad = (x: number, y: number): PointOptionsObject => ({ x, y, custom: { pad: true }, accessibility: { enabled: false } })
  sorted.forEach((p, i) => {
    const x = p.year + axisOffset
    const prev = sorted[i - 1]
    const next = sorted[i + 1]
    if (prev === undefined || prev.year !== p.year - 1) {
      if (prev !== undefined) out.push({ x: x - 1, y: null, accessibility: { enabled: false } })
      out.push(pad(x - 0.5, p.value))
    }
    out.push({ x, y: p.value, ...(p.point !== undefined ? { custom: { point: p.point } } : {}) })
    if (next === undefined || next.year !== p.year + 1) out.push(pad(x + 0.5, p.value))
  })
  return out
}

/** The check's z order (U10's B-H2): the page-coloured halo UNDER the columns, the columns, then the line over them. Over
 *  the columns the halo erased each bar's tip within its 3 px of a line (an 84% bar painted at 76%, under the raise
 *  line it stood above), so it now shows only between the bars, where it parts the dashes from the grid; the line stays
 *  above the bars, and no bar is ever cut by anything drawn over it (the ruling's step 3.2). */
export const RULE_Z = { halo: 1, columns: 2, line: 4, marks: 5 } as const

/** A line's series (and, beside bars, its halo: the page's colour, wider, drawn under the columns: {@link RULE_Z}). */
export function ruleLineSeries(line: RuleLineInput, axisOffset: number, halo: boolean): SeriesLineOptions[] {
  const data = steppedData(line.points, axisOffset)
  const base = {
    type: 'line' as const,
    step: 'center' as const,
    animation: false,
    marker: { enabled: false },
    enableMouseTracking: false,
    connectNulls: false,
  }
  return [
    ...(halo
      ? [
          {
            ...base,
            id: `rule-halo-${line.id}`,
            name: line.name,
            className: RULE_CLASSES.halo,
            zIndex: RULE_Z.halo,
            showInLegend: false,
            // Hidden with its line when the legend hides it (U11's B7: left drawn, its ghost showed where a gridline ran close).
            linkedTo: `rule-line-${line.id}`,
            accessibility: { enabled: false },
            data,
          },
        ]
      : []),
    {
      ...base,
      id: `rule-line-${line.id}`,
      name: line.name,
      className: `${RULE_CLASSES.line} ${RULE_CLASSES.line}--${line.id}`,
      zIndex: RULE_Z.line,
      accessibility: { exposeAsGroupOnly: true, ...(line.more !== '' ? { description: line.more } : {}) },
      data,
    },
  ]
}

/** One kind of mark as a scatter series, always present (an empty series where nothing of its kind happened). */
export function ruleMarkSeries(mark: RuleMarkInput, axisOffset: number): SeriesScatterOptions {
  const look = RULE_MARKS[mark.id]
  return {
    type: 'scatter',
    id: `rule-mark-${mark.id}`,
    name: mark.name,
    colorIndex: look.colorIndex,
    className: `${RULE_CLASSES.mark} ${RULE_CLASSES.mark}--${mark.id}`,
    zIndex: RULE_Z.marks,
    animation: false,
    marker: { symbol: look.symbol, radius: RULE_MARK_RADIUS },
    data: mark.points.map((p): PointOptionsObject => ({ x: p.year + axisOffset, y: p.value, custom: { point: p.point } })),
  }
}

export interface RuleSpendInput {
  /** The living spending taken: the area, each year's sentence on its point. */
  readonly taken: { readonly name: string; readonly points: readonly { readonly year: number; readonly value: number; readonly point: string }[] }
  /** The spending as entered, and Floor and Ceiling's two limits. */
  readonly lines: readonly RuleLineInput[]
  readonly marks: readonly RuleMarkInput[]
  readonly ticks: readonly { readonly value: number; readonly label: string }[]
  /** The axis's years, the first and the plan's last (the check beside it shares them). */
  readonly years: { readonly from: number; readonly through: number }
  readonly ranOut?: { readonly year: number; readonly label: string }
  readonly axisTitle: string
  readonly axisOffset: number
  readonly words: ChartWords
  readonly height: number
}

export function ruleSpendOptions(input: RuleSpendInput): Options {
  const { ticks, axisOffset } = input
  const spoken = chartWordsOptions(input.words)
  const tickLabel = new Map(ticks.map((t) => [t.value, t.label]))
  const top = ticks[ticks.length - 1]?.value ?? 0
  const ranOutX = input.ranOut === undefined ? undefined : input.ranOut.year + axisOffset
  const from = input.years.from + axisOffset
  const through = input.years.through + axisOffset
  const span = through - from
  const tickInterval = span <= 8 ? 1 : span <= 16 ? 2 : axisOffset === 0 ? 10 : 5
  const area: SeriesAreaOptions = {
    type: 'area',
    id: 'rule-taken',
    name: input.taken.name,
    colorIndex: 0,
    className: RULE_CLASSES.taken,
    step: 'center',
    animation: false,
    marker: { enabled: false },
    connectNulls: false,
    zIndex: 1,
    // A year's width on the axis, as the check's columns hold (U10's B-L1): Highcharts pads an x axis by half the widest
    // series' point range at each end (`Axis.setAxisTranslation`), a column's year but an area's 0, so the pair's two
    // axes ran on two scales over one year range and the check's ticked an age the spending's did not (65 against 70 on
    // `datencguardrails`). With it the two read the same years on the same scale.
    pointRange: 1,
    data: steppedData(input.taken.points, axisOffset),
  }
  return {
    chart: { height: input.height, spacingTop: input.ranOut !== undefined ? 28 : 16, spacingRight: 16 },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: { ...spoken.accessibility, point: { descriptionFormatter: (p) => customOf(p).point ?? '' } },
    // Items flow by their own widths at every size (the check's legend does the same, so the pair's plots stand alike).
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
    series: [area, ...input.lines.flatMap((l) => ruleLineSeries(l, axisOffset, false)), ...input.marks.map((m) => ruleMarkSeries(m, axisOffset))],
  }
}

/** The rule's yearly check's one bar hue: sky (slot 4), never the withdrawal rate chart's orange (the ruling's item 1). */
export const RULE_CHECK_COLOR_INDEX = 4
