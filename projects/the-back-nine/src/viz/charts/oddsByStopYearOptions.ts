/*
 * src/viz/charts/oddsByStopYearOptions.ts: the "Odds by stop year" chart as Highcharts options (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC4, critique 3; the old odds ladder's honesty rules, carried to a bar chart).
 * PURE: the bars and every word arrive from the screen's composer (`probabilityView.ts`, through `copy.ts`, decision
 * 11); nothing here maps a reading to a count or a word.
 *
 * THE LAYOUT: years down the side, bars across, every bar's count printed in ONE COLUMN to the right of the plot. Each
 * bar has a row of its own, so no label can run over a neighbouring bar, the on-track line or another label, at any
 * width; standing columns could not do that (at his 1440 px window a year's slot is about 100 px for two columns of
 * about 45 px each, and "doesn't hold" alone is about 78 px). The labels' column is anchored by an invisible spacer
 * stacked on each bar out to the plot's end, so it lines up with its bar's row whatever the grouping does. On a
 * narrow chart (`narrow`, under the gutter's `narrowBelow` wide, measured by the component) the labels stack onto lines
 * and the rows grow to hold the tallest stack; on a wide one they print on one line. The label column's width and that
 * switch arrive with the labels (`OddsGutter`): the composer sizes them for the widest label the plan can print, so the
 * column never moves when a reading lands. Every size is in root-font units (`remPx`), so a reader who raises their
 * browser font gets taller rows and a wider label column, never clipped words.
 *
 * THE SERIES: the plan's own curve, and beside it, on a split household, the essentials'. Where your plan's answer reads its
 * spending style while someone works, the style's own curve leads (`style`), the plan without it follows (`hero`), then
 * the essentials (`floor`). Each wears its own pattern (`OddsSeries.pattern`): solid, the compared plan's diagonal hatch,
 * dots. All three are the one series blue, so a reader tells them apart by the pattern, never by a colour, and each is
 * named in the legend.
 *
 * THE FOUR HONESTY RULES (each an acceptance check in the e2e arms), on every series:
 * - the on-track line is drawn at `barRung` (the curve's own `BAR_RUNG`, 8.5, the true midpoint between the highest
 *   failing count 8 and the lowest clearing count 9), so clearing reads by POSITION, never by hue;
 * - a dipped year (`isDip`) wears its worded mark in its printed label and a quieter, outlined bar;
 * - a year at the ceiling prints the composer's ceiling words ("better than 9 of 10"), never "10 of 10", and its bar
 *   stands at 9 (`oddsBarLength`), the ring's ceiling arc and Stress Test's: a bar to the full 10 would read as certain.
 *   It stands level with a "9 of 10" bar and reads higher by its words, the ring's own law;
 * - a crowned year's word sits on the curve's durable year (`isCrown`), never on the longest bar, and its bar carries a
 *   heavy outline as the second cue. On a plan read with its style the outlines of the crown and the dip win over a
 *   pattern's own (`ODDS_CLASSES.styled`, `chartTheme.css`).
 * The count axis runs linear from 0 with ticks below the ceiling only (no "10 of 10" tick), and the plot runs on half a
 * step past 10 with no bar in it. Colour is never the only signal: each series' pattern and its name in the legend, every
 * bar's count printed, the crown worded.
 *
 * THE KEY, where the style's curve is drawn: the legend names each series; on a narrow chart it sits above the plot (on the
 * phone the bars run to about 2,000 px, and a key after them is met last), on a wide one under it.
 *
 * THE PRICES: a style bar's price is in its tooltip and its spoken sentence (`OddsColumn.describe`), and the screen prints
 * the same words, every bar's, in an always-open list under the chart (`OddsColumn.price`), never in the label column. The
 * tooltip appears without motion and stays open while the pointer moves onto it; a focused bar wears the 2 px blue-ink
 * ring (`chartTheme.css`, `.b9-odds .highcharts-focus-border`).
 */
import type { Options, PointOptionsObject, SeriesColumnOptions } from 'highcharts/highcharts.src'
import { chartWordsOptions, type ChartWords } from './chartA11y'

/** One evaluated stop year, as the composer built it. */
export interface OddsColumn {
  /** The calendar year you would stop (the row and its tick). */
  readonly year: number
  /** The published X-of-10 count (`round(quantizedLowerBound·10)`), plotted as the bar's length, a ceiling year's (10) at
   *  9 ({@link oddsBarLength}). */
  readonly rung: number
  /** The bar's printed words on a narrow chart, one line each, top to bottom (the crown's word, the count, the dip's
   *  word, or the ceiling's words broken before the count), already worded. */
  readonly lines: readonly string[]
  /** The same words on one line, for a wide chart. */
  readonly inline: string
  /** The bar's one sentence: its screen-reader description and its tooltip. */
  readonly describe: string
  /** The bar's own year-named price where one is owed (the style's bars alone), else null: the one value its sentence says
   *  and the list under the chart prints (council P's Q3(c)). Never printed in the label column, which would crush the
   *  plot. */
  readonly price: string | null
  readonly isCrown: boolean
  readonly isDip: boolean
  readonly clears: boolean
}

/** How a series' bars are filled: `solid` (the plan's own curve, or the style's where the answer reads it); `hatch`, the
 *  compared plan's diagonal hatch (the essentials beside the plan; the plan without its style beside the style's curve);
 *  `dots` (the essentials beside both). */
export type OddsPattern = 'solid' | 'hatch' | 'dots'

export interface OddsSeries {
  /** `style`: the style's own curve; `hero`: the plan's curve (without its style, where the style's is drawn too); `floor`:
   *  the essentials'. */
  readonly id: 'style' | 'hero' | 'floor'
  readonly name: string
  readonly pattern: OddsPattern
  readonly columns: readonly OddsColumn[]
}

/** The label column's width, in rem, on a wide chart (`wide`) and a narrow one (`narrow`), and the chart width under which
 *  it is narrow (`narrowBelow`). {@link ODDS_GUTTER_PLAIN} holds a plan's widest label; a plan with a spending style has a
 *  longer crown and passes its own column, its switch moved up with it so a wide chart's plot never narrows past 17rem
 *  (the chart's 7rem of chrome beside the column). */
export interface OddsGutter {
  readonly wide: number
  readonly narrow: number
  readonly narrowBelow: number
}

export interface OddsLabels {
  /** The label column and the narrow switch for the widest label this plan can print, whichever mark shows. */
  readonly gutter: OddsGutter
  /** The on-track line's word. */
  readonly barLabel: string
  readonly xAxisTitle: string
  /** A count tick's words (the X-of-10 slots). */
  readonly yTick: (rung: number) => string
  readonly xTick: (year: number) => string
  readonly description: string
  readonly words: Omit<ChartWords, 'description'>
}

export interface OddsChartInput {
  readonly series: readonly OddsSeries[]
  /** Where the on-track line is drawn (the curve's `BAR_RUNG`). */
  readonly barRung: number
  readonly labels: OddsLabels
  /** The root font size in px (the reader's browser default), every size here is a multiple of it. */
  readonly remPx: number
  /** The chart is narrower than its gutter's `narrowBelow` (the component measures its own width). */
  readonly narrow: boolean
}

/** The class names the chart CSS paints (`chartTheme.css`). */
export const ODDS_CLASSES = {
  bar: 'b9-odds-bar',
  crown: 'b9-odds-crown',
  dip: 'b9-odds-dip',
  below: 'b9-odds-below',
  clears: 'b9-odds-clears',
  hatch: 'b9-hatch',
  dots: 'b9-dots',
  spacer: 'b9-odds-spacer',
  /** On the chart's container where the style's curve is drawn: the crown's and the dip's outlines win over a pattern's. */
  styled: 'b9-odds-styled',
} as const

/** A series' class: its pattern's, none for a solid fill. */
const patternClass = (p: OddsPattern): string | undefined => (p === 'hatch' ? ODDS_CLASSES.hatch : p === 'dots' ? ODDS_CLASSES.dots : undefined)

/** The count ticks: below the ceiling only, so no tick can read as certainty. A narrow chart's plot holds two (four
 *  tilted their words to fit). */
export const ODDS_Y_TICKS = [0, 3, 5, 7] as const
export const ODDS_Y_TICKS_NARROW = [0, 5] as const
/** The plot's end on the count axis: a little past the ceiling (10), where no bar reaches. */
export const ODDS_AXIS_END = 10.5
/** The longest a bar is drawn: the ring's ceiling arc (`CEILING_ARC`, `src/ui/ringReading.ts`), to which Stress Test's bars
 *  stand too. A year at the ceiling (a count of 10, printed "better than 9 of 10") stops here, never at 10. */
const ODDS_BAR_CEILING = 9
/** A bar's drawn length: its count, a ceiling year's at {@link ODDS_BAR_CEILING}. */
export const oddsBarLength = (rung: number): number => Math.min(rung, ODDS_BAR_CEILING)
/** The label column on a plan with no spending style: it holds the widest label, "9 of 10 · doesn't hold" wide and "doesn't
 *  hold" narrow; under 40rem the labels stack onto lines (a 13rem column and the 7rem of chrome leave a 20rem plot). */
export const ODDS_GUTTER_PLAIN: OddsGutter = { wide: 13, narrow: 7.5, narrowBelow: 40 }

// Sizes, in rem. A label line is the label face (`--text-label`, 0.875rem) at Highcharts' 1.2 line height; each bar's
// slot holds its label's lines plus a gap, so two labels in one year, and the last of one year and the first of the
// next, never touch.
const LABEL_LINE_REM = 0.875 * 1.2
// The gap between two stacks: measured on the phone, 0.4rem left a two-line stack's last line touching the next
// stack's first; one-line labels on a wide chart need less.
const LABEL_GAP_REM = { wide: 0.6, narrow: 1 } as const
const CHROME_WIDE_REM = 7
const CHROME_NARROW_REM = 9.5
const GROUP_PADDING = { wide: 0.14, narrow: 0.08 } as const
const POINT_PADDING = 0.06
/** A legend key's size where the style's curve is drawn: wide enough to show each pattern's run (three diagonals, three
 *  dots across), as tall as a label line's type. */
const LEGEND_KEY_REM = { width: 1.75, height: 0.875 } as const
/** The chart's top spacing where the legend sits above the plot: the legend's own margin holds the line's word. */
const LEGEND_ABOVE_SPACING_REM = 0.5

/** The longest line, in characters, of a styled chart's tooltip: about 28 rem of the label face on a wide chart, about 17
 *  on a narrow one (the phone's chart is about 20 rem wide). A reader's larger font past that is wrapped again by
 *  Highcharts at the chart's own width. */
const TOOLTIP_LINE_CHARS = { wide: 64, narrow: 38 } as const

/** A tooltip's words broken into lines at spaces, none past `chars` unless one word is. The words are the composer's own,
 *  which hold no markup. */
function tooltipLines(words: string, chars: number): string {
  const lines: string[] = []
  for (const word of words.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && last.length + 1 + word.length <= chars) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines.join('<br>')
}

/** A bar's state class: crown, then dip, then clears or below (the old ladder's emphasis order). */
export function columnClass(c: Pick<OddsColumn, 'isCrown' | 'isDip' | 'clears'>): string {
  return c.isCrown ? ODDS_CLASSES.crown : c.isDip ? ODDS_CLASSES.dip : c.clears ? ODDS_CLASSES.clears : ODDS_CLASSES.below
}

interface SpacerCustom {
  readonly lines: readonly string[]
  readonly inline: string
}

/** One year's row, in rem: room for each track's bar slot to hold its tallest label stack plus a gap. */
export function oddsRowRem(series: readonly OddsSeries[], narrow: boolean): number {
  const lines = narrow ? Math.max(1, ...series.flatMap((s) => s.columns.map((c) => c.lines.length))) : 1
  const share = 1 - 2 * (narrow ? GROUP_PADDING.narrow : GROUP_PADDING.wide)
  return (Math.max(1, series.length) * (lines * LABEL_LINE_REM + (narrow ? LABEL_GAP_REM.narrow : LABEL_GAP_REM.wide))) / share
}

/** The chart's height: every year's row, plus the axes, the line's word and the legend. */
export function oddsChartHeight(series: readonly OddsSeries[], years: number, remPx: number, narrow: boolean): number {
  return Math.round(remPx * (years * oddsRowRem(series, narrow) + (narrow ? CHROME_NARROW_REM : CHROME_WIDE_REM)))
}

export function oddsByStopYearOptions({ series, barRung, labels, remPx, narrow }: OddsChartInput): Options {
  const years = [...new Set(series.flatMap((s) => s.columns.map((c) => c.year)))].sort((a, b) => a - b)
  const spoken = chartWordsOptions({ ...labels.words, description: labels.description })
  const styled = series.some((s) => s.id === 'style')
  // The key above the plot: a styled chart on a narrow screen (THE KEY, above).
  const keyAbove = styled && narrow
  const describeOf = (point: { options?: { custom?: unknown } }): string => {
    const custom = point.options?.custom as { describe?: string } | undefined
    return custom?.describe ?? ''
  }
  const bars = series.map(
    (s, i): SeriesColumnOptions => ({
      type: 'column',
      id: `odds-${s.id}`,
      name: s.name,
      stack: s.id,
      colorIndex: 0,
      className: patternClass(s.pattern),
      // No entrance growth (`balanceBarOptions.ts` has the measured reason: a re-render mid-growth left bars flat).
      animation: false,
      index: i,
      legendIndex: i,
      dataLabels: { enabled: false },
      data: s.columns.map(
        (c): PointOptionsObject => ({ x: c.year, y: oddsBarLength(c.rung), className: columnClass(c), custom: { describe: c.describe } }),
      ),
    }),
  )
  // Each bar's spacer: invisible, out to the plot's end, carrying its bar's words at its end (the labels' column).
  const spacers = series.map(
    (s, i): SeriesColumnOptions => ({
      type: 'column',
      id: `odds-${s.id}-words`,
      name: s.name,
      stack: s.id,
      className: ODDS_CLASSES.spacer,
      animation: false,
      index: series.length + i,
      showInLegend: false,
      enableMouseTracking: false,
      accessibility: { enabled: false },
      dataLabels: {
        enabled: true,
        inside: false,
        align: 'left',
        verticalAlign: 'middle',
        x: Math.round(remPx * 0.5),
        crop: false,
        overflow: 'allow',
        formatter: function () {
          const ctx = this as unknown as { readonly point: { readonly options: { readonly custom?: unknown } } }
          const custom = ctx.point.options.custom as SpacerCustom | undefined
          if (custom === undefined) return null
          return narrow ? custom.lines.join('<br>') : custom.inline
        },
      },
      data: s.columns.map(
        (c): PointOptionsObject => ({ x: c.year, y: ODDS_AXIS_END - oddsBarLength(c.rung), custom: { lines: c.lines, inline: c.inline } satisfies SpacerCustom }),
      ),
    }),
  )
  return {
    chart: {
      type: 'column',
      inverted: true,
      ...(styled ? { className: ODDS_CLASSES.styled } : {}),
      height: oddsChartHeight(series, years.length, remPx, narrow),
      marginRight: Math.round(remPx * (narrow ? labels.gutter.narrow : labels.gutter.wide)),
      // Room above the plot for the on-track line's word; with the key above the plot, the legend's margin holds it.
      spacingTop: Math.round(remPx * (keyAbove ? LEGEND_ABOVE_SPACING_REM : 2)),
    },
    title: { text: undefined },
    lang: spoken.lang,
    accessibility: {
      ...spoken.accessibility,
      point: { descriptionFormatter: (point) => describeOf(point) },
    },
    legend: {
      enabled: series.length > 1,
      align: 'center',
      verticalAlign: keyAbove ? 'top' : 'bottom',
      // Above the plot, the gap down to it holds the on-track line's word.
      ...(keyAbove ? { margin: Math.round(remPx * 2) } : {}),
      // Where the style's curve is drawn the legend tells three patterns apart, so each key is a wide bar: the default round
      // key showed two dots of the essentials' pattern and read as a face. Sized in rem, as every size here is.
      ...(styled ? { squareSymbol: false, symbolWidth: Math.round(remPx * LEGEND_KEY_REM.width), symbolHeight: Math.round(remPx * LEGEND_KEY_REM.height), symbolRadius: 2 } : {}),
    },
    tooltip: {
      // A bar's tooltip can hold two or three sentences: it appears at once, never sliding in, and stays open while the
      // pointer moves onto it to read it (council P's Q3; WCAG 1.4.13, content on hover stays hoverable).
      animation: false,
      stickOnContact: true,
      formatter: function () {
        const ctx = this as unknown as { readonly point?: { readonly options?: { readonly custom?: unknown } } }
        const d = ctx.point === undefined ? '' : describeOf(ctx.point)
        if (d === '') return false
        // A bar of the style's chart says its price too, two or three sentences, broken into lines of its own. In styled
        // mode the box is otherwise as wide as the chart, and Highcharts placed it with its far end past the chart's edge,
        // where the SVG cuts it (measured: at his window by 360 px, on the phone by 23 px).
        return styled ? tooltipLines(d, narrow ? TOOLTIP_LINE_CHARS.narrow : TOOLTIP_LINE_CHARS.wide) : d
      },
    },
    xAxis: {
      type: 'linear',
      min: years.length > 0 ? years[0]! - 0.5 : undefined,
      max: years.length > 0 ? years[years.length - 1]! + 0.5 : undefined,
      tickPositions: years,
      title: { text: labels.xAxisTitle },
      labels: { formatter: (ctx) => labels.xTick(Number(ctx.value)) },
    },
    yAxis: {
      type: 'linear',
      min: 0,
      max: ODDS_AXIS_END,
      startOnTick: false,
      endOnTick: false,
      reversedStacks: false,
      tickPositions: [...(narrow ? ODDS_Y_TICKS_NARROW : ODDS_Y_TICKS)],
      title: { text: undefined },
      labels: { formatter: (ctx) => labels.yTick(Number(ctx.value)) },
      plotLines: [
        {
          value: barRung,
          className: ODDS_CLASSES.bar,
          zIndex: 4,
          // The line's word above the plot, centred on the line.
          label: { text: labels.barLabel, rotation: 0, align: 'center', textAlign: 'center', verticalAlign: 'top', x: 0, y: -Math.round(remPx * 0.6), useHTML: false },
        },
      ],
    },
    plotOptions: {
      column: {
        stacking: 'normal',
        grouping: true,
        pointPadding: POINT_PADDING,
        groupPadding: narrow ? GROUP_PADDING.narrow : GROUP_PADDING.wide,
        borderRadius: 4,
      },
    },
    series: [...bars, ...spacers],
  }
}
