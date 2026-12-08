/*
 * src/viz/charts/calibrationOptions.ts: Tax → Tax Strategies → Calibration's chart (gap 6's U8;
 * `docs/plans/features/fill-to-a-line-build-spec.md` KTD10, R13). PURE: every value, the scale and every word arrive from
 * the composer (`calibrationView.ts`).
 *
 * Two overlapping areas in Comparison's pair grammar (`stackedAreasOptions.ts`): the plan as it stands a solid green
 * area under a solid line, the plan without its conversions an outline only with a dashed top line, so the two read
 * apart with the colour removed; the legend names them. Over them, each line (a bracket top, a Medicare surcharge line,
 * the marketplace limit) as a thin year-by-year line, never a fixed plot line (a line moves with the filing, prices and
 * the people living), in its own ink (`.b9-cal-<hue>`, every pairing a row of `palette.ts`'s RC_PAIRS), and NAMED AT ITS
 * RIGHT END in ink (R13: colour is never the only signal), in spacing held for the widest name, the names kept apart
 * by the N-label seating (`seatEndLabels`). The lines stay out of the legend: each carries its own name.
 */
import type { Chart, Options, SeriesAreaOptions, SeriesLineOptions } from 'highcharts/highcharts.src'
import { hcPlain } from './chartA11y'
import { END_GAP, endLabelReserveFor, seatEndLabels, yearAreasFrame, type PairSeries, type YearAreasShared, type YearPoint } from './stackedAreasOptions'

export interface CalibrationLineSeries {
  readonly id: string
  /** Printed at the line's right end, and its name in the tooltip. */
  readonly end: string
  /** The line's ink class suffix (`.b9-cal-<hue>`). */
  readonly hue: string
  readonly points: readonly YearPoint[]
}

export interface CalibrationChartInput extends YearAreasShared {
  readonly areas: readonly [PairSeries] | readonly [PairSeries, PairSeries]
  readonly lines: readonly CalibrationLineSeries[]
  /** A line's value as the tooltip prints it (a line is the line itself: whole dollars, no "~"). */
  readonly lineFigure: (dollars: number) => string
  /** The calendar year the readout reads (the scrubber's), marked on the chart by a thin upright rule (the fill-to-a-line
   *  plan's U9 card, (h): the chosen year was unmarked). Upright, so no data line is mistaken for it in any colour. */
  readonly chosenYear?: number
}

export function calibrationOptions(input: CalibrationChartInput): Options {
  const base = yearAreasFrame(input)
  const reserve = endLabelReserveFor(Math.max(0, ...input.lines.map((l) => l.end.length)))
  const lineIds = new Set(input.lines.map((l) => l.id))
  // A short chart (the marketplace's few years, a Medicare span cut by a run-out) ticks every year or two: the shared
  // axis's 5 or 10 printed one tick over six years (U8's look, `healthline`'s marketplace chart).
  const years = input.areas[0].points.map((p) => p.year)
  const span = years.length > 0 ? Math.max(...years) - Math.min(...years) : 0
  const xAxis = {
    ...(base.xAxis as object),
    ...(span <= 8 ? { tickInterval: 1 } : span <= 16 ? { tickInterval: 2 } : {}),
    ...(input.chosenYear !== undefined ? { plotLines: [{ value: input.chosenYear + input.axisOffset, className: 'b9-cal-chosen', zIndex: 2 }] } : {}),
  }
  return {
    ...base,
    xAxis,
    chart: {
      ...base.chart,
      spacingRight: reserve,
      events: {
        render: function (this: Chart) {
          seatEndLabels(this)
        },
      },
    },
    tooltip: {
      shared: true,
      formatter: function () {
        const ctx = this as unknown as { x: number; points?: { series: { name: string; options: { id?: string } }; y: number }[] }
        return [
          `${hcPlain(input.axisTitle)} ${ctx.x}`,
          ...(ctx.points ?? []).map((p) => `${hcPlain(p.series.name)}: ${lineIds.has(p.series.options.id ?? '') ? input.lineFigure(p.y) : input.figure(p.y)}`),
        ].join('<br/>')
      },
    },
    // The end names are never deferred: a deferred label waits on the morph and stays at opacity 0 under the harnesses'
    // pinned clock (insight 169), and a series-level `defer` is the one Highcharts reads.
    plotOptions: {
      area: { marker: { enabled: false }, fillOpacity: 1 },
      line: { marker: { enabled: false }, dataLabels: { defer: false } },
    },
    series: [
      ...input.areas.map(
        (s): SeriesAreaOptions => ({
          type: 'area',
          id: s.id,
          name: s.name,
          colorIndex: s.role === 'alternative' ? 1 : 0,
          className: s.role === 'alternative' ? 'b9-pair-alternative' : 'b9-pair-compared',
          // The run without conversions often sits ON a line, since the plan's own draws fill to a bracket top
          // (`health` after Alex's death: about $50,754 against the 12% top's $50,400, under a pixel apart). Drawn under
          // the line it vanished there; drawn over it, its dashes ride the line and both read (the U9 card's colour
          // seat). It has no fill, so it covers nothing but its own stroke. The plan's solid edge stays under the lines:
          // a plan filled to a line meets it with its fill, and the line keeps its whole length.
          ...(s.role === 'compared' ? { zIndex: 1 } : {}),
          data: s.points.map((p) => ({ x: p.year + input.axisOffset, y: p.value })),
        }),
      ),
      ...input.lines.map((l): SeriesLineOptions => {
        const last = l.points.length - 1
        return {
          type: 'line',
          id: l.id,
          name: l.end,
          className: `b9-cal-line b9-cal-${l.hue}`,
          showInLegend: false,
          data: l.points.map((p, i) => ({
            x: p.year + input.axisOffset,
            y: p.value,
            ...(i === last
              ? {
                  dataLabels: {
                    enabled: true,
                    crop: false,
                    overflow: 'allow' as const,
                    align: 'left' as const,
                    verticalAlign: 'middle' as const,
                    x: END_GAP,
                    y: 0,
                    formatter: () => hcPlain(l.end),
                  },
                }
              : {}),
          })),
        }
      }),
    ],
  }
}
