/*
 * src/viz/charts/mixPathOptions.ts: Investment → Allocation Path's chart (the shifting mix build; RightCapital's
 * "Asset allocation over time", a stacked area). PURE: the composer (`allocationPathView.ts`) hands every value and word.
 * Whole percents of the savings, stocks at the bottom, then bonds, then cash, on a fixed 0 to 100% scale, so every year
 * fills the plot and only the lines between the parts move. The parts keep Asset Allocation's own look: bonds striped, cash dotted
 * and a white line drawn on each part's top edge (`chartTheme.css`, `.b9-mixpath`), and the legend and the table name them.
 */
import type { Options, SeriesAreaOptions } from 'highcharts/highcharts.src'
import { hcPlain } from './chartA11y'
import { DOTS_KEY_DEF, KEY_SIDE, PATTERN_IDS, type PatternKind } from './patterns'
import { yearAreasFrame, type YearAreasShared, type YearPoint } from './stackedAreasOptions'

export interface MixPathPart {
  readonly id: 'stock' | 'bond' | 'cash'
  readonly name: string
  readonly colorIndex: number
  readonly pattern: PatternKind | 'solid'
  /** Each year's height, unrounded, and the whole percent printed for it (the composer's rounding: a year adds up to 100). */
  readonly points: readonly (YearPoint & { readonly pct: number })[]
}

export interface MixPathInput extends Omit<YearAreasShared, 'lattice' | 'axisDollar' | 'figure'> {
  /** Bottom up. */
  readonly parts: readonly MixPathPart[]
}

/** Cash's own edge is drawn in its ink, so a run of years with no cash draws nothing: no edge may mark a part that isn't
 *  there. A year of none beside a year with some stays, for the slope to land on. Cash is the top part, so nothing moves. */
const drawnHeight = (part: MixPathPart, i: number): number | null => {
  const at = (k: number): number => part.points[k]?.value ?? 0
  return part.id === 'cash' && at(i) === 0 && at(i - 1) === 0 && at(i + 1) === 0 ? null : at(i)
}

const percent = (v: number): string => `${v}%`

export function mixPathOptions(input: MixPathInput): Options {
  const printed = (name: string, x: number): number => input.parts.find((p) => p.name === name)?.points.find((p) => p.year + input.axisOffset === x)?.pct ?? 0
  const words = (at: number, name: string) => input.pointWords(at, name, printed(name, at))
  return {
    ...yearAreasFrame({ ...input, pointWords: words, lattice: { ceiling: 100, step: 25, intervals: 4 }, axisDollar: percent, figure: percent }),
    // Highcharts stacks the first series on top, so the series run top down and the legend runs reversed (bottom up).
    legend: { enabled: true, align: 'center', verticalAlign: 'bottom', reversed: true, symbolRadius: 2, symbolHeight: KEY_SIDE },
    // Cash's key draws whole dots (`chartTheme.css`, `.b9-mixpath`).
    defs: DOTS_KEY_DEF,
    tooltip: {
      shared: true,
      formatter: function () {
        const ctx = this as unknown as { x: number }
        return [`${hcPlain(input.axisTitle)} ${ctx.x}`, ...input.parts.map((p) => `${p.name}: ${percent(printed(p.name, ctx.x))}`)].join('<br/>')
      },
    },
    // A square legend mark, tall enough to show its part's pattern (the area's own mark is a 6 px sliver).
    plotOptions: { area: { legendSymbol: 'rectangle', stacking: 'normal', marker: { enabled: false }, fillOpacity: 1, lineWidth: 2 } },
    series: [...input.parts].reverse().map(
      (part): SeriesAreaOptions => ({
        type: 'area',
        id: `mix-${part.id}`,
        name: part.name,
        colorIndex: part.colorIndex,
        className: part.pattern === 'solid' ? 'b9-solid' : PATTERN_IDS[part.pattern],
        data: part.points.map((p, i) => ({ x: p.year + input.axisOffset, y: drawnHeight(part, i) })),
      }),
    ),
  }
}
