import { describe, expect, it } from 'vitest'
import type { SeriesOptionsType, XAxisOptions } from 'highcharts/highcharts.src'
import { withAxisSpan } from '../axisSpan'
import { calibrationOptions, type CalibrationChartInput } from '../calibrationOptions'

/**
 * Calibration's chart (gap 6's U8): the drawing order. A run often sits ON a line (the plan's own draws fill to a bracket
 * top: `health` after the first death, the run without conversions about $50,754 against the 12% top's $50,400), so the
 * order decides which stroke a reader sees there.
 */
const years = [2050, 2051, 2052]
const at = (values: readonly number[]) => values.map((value, i) => ({ year: years[i]!, value }))
const input: CalibrationChartInput = {
  areas: [
    { id: 'cal-with', name: 'Your plan, with its conversions', role: 'alternative', points: at([49_000, 45_000, 46_000]) },
    { id: 'cal-without', name: 'Your plan without its conversions', role: 'compared', points: at([55_000, 50_754, 51_262]) },
  ],
  lines: [
    { id: 'b10', end: '10% top', hue: 'sky', points: at([24_800, 12_400, 12_400]) },
    { id: 'b12', end: '12% top', hue: 'deep-indigo', points: at([100_800, 50_400, 50_400]) },
  ],
  lineFigure: (d) => `$${d}`,
  lattice: { ceiling: 150_000, step: 50_000, intervals: 3 },
  axisDollar: (d) => `$${d / 1000}k`,
  figure: (d) => `~$${d}`,
  pointWords: (n, name, d) => `${n} ${name} ${d}`,
  words: { title: 'Tax brackets', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
  height: 300,
  axisTitle: 'Alex’s age',
  axisOffset: 35,
}

// Highcharts draws a series with no z index at 0.1 (`plotGroup`), in the order given.
const zOf = (s: SeriesOptionsType): number => s.zIndex ?? 0.1

describe('calibrationOptions — the drawing order', () => {
  const series = calibrationOptions(input).series! as SeriesOptionsType[]
  const byId = (id: string) => series.find((s) => s.id === id)!
  const lines = input.lines.map((l) => byId(l.id))

  it('the run without conversions draws over every line, so its dashes ride a line it sits on instead of vanishing under it', () => {
    for (const line of lines) expect(zOf(byId('cal-without'))).toBeGreaterThan(zOf(line))
  })

  it('the readout’s year is marked by one upright rule on the axis (the U9 card’s (h)), and none without a chosen year', () => {
    const marked = calibrationOptions({ ...input, chosenYear: 2051 }).xAxis as XAxisOptions
    expect(marked.plotLines).toEqual([{ value: 2051 + input.axisOffset, className: 'b9-cal-chosen', zIndex: 2 }])
    expect((calibrationOptions(input).xAxis as XAxisOptions).plotLines).toBeUndefined()
  })

  it('the plan’s area stays under the lines: a plan filled to a line meets it with its fill, and the line keeps its whole length', () => {
    const plan = byId('cal-with')
    for (const line of lines) {
      expect(zOf(plan)).toBeLessThanOrEqual(zOf(line))
      expect(series.indexOf(plan)).toBeLessThan(series.indexOf(line))
    }
  })

  it('the report to the slider under it runs after the chart’s own handler, which keeps the line names apart', () => {
    const calls: string[] = []
    const base = calibrationOptions(input)
    expect(base.chart!.events!.render, 'the chart has a handler to keep').toBeDefined()
    const own = { ...base, chart: { ...base.chart, events: { render: () => void calls.push('own') } } }
    const wrapped = withAxisSpan(own, () => ({ from: 2050, through: 2052, report: (span) => void calls.push(JSON.stringify(span)) }), input.axisOffset)
    const chart = { chartWidth: 500, xAxis: [{ toPixels: (x: number) => (x - (2050 + input.axisOffset)) * 100 + 60 }] }
    wrapped.chart!.events!.render!.call(chart as never, {} as never)
    expect(calls).toEqual(['own', '{"left":60,"right":240}'])
  })
})
