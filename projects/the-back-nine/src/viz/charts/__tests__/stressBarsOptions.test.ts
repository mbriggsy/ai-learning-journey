import { describe, expect, it } from 'vitest'
import type { PointOptionsObject, SeriesColumnOptions, YAxisOptions } from 'highcharts/highcharts.src'
import { STRESS_AXIS_MAX, STRESS_ONE_LINE_COUNTS_MAX, stressBarsOptions, wrapWords, type StressChartBar } from '../stressBarsOptions'

/**
 * Stress Test's chart options (Act 6 · RC11). Pure options; the drawn picture (heights in the ratio of the printed
 * counts, every word legible) is pinned in `e2e/rc-screens.spec.ts` (insight 169: a chart's options are not its picture).
 */

const words = { title: 't', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' }
const bar = (id: string, height: number | null, role: StressChartBar['role'] = 'stress'): StressChartBar => ({ id, name: id, detail: 'x', height, count: height === null ? '' : `${height} of 10`, role, colorIndex: 3, point: id })

describe('stressBarsOptions', () => {
  const opts = stressBarsOptions({ bars: [bar('baseline', 8, 'baseline'), bar('social-security', 6), bar('combined', 4, 'combined'), bar('pending', null)], axisTitle: 'a', words, height: 280, narrow: false, styledBaseline: false })
  const series = (opts.series as SeriesColumnOptions[])[0]!
  const data = series.data as PointOptionsObject[]

  it('one fixed scale of 0 to 10, whatever the bars read', () => {
    const y = opts.yAxis as YAxisOptions
    expect([y.min, y.max, y.startOnTick, y.endOnTick]).toEqual([0, STRESS_AXIS_MAX, false, false])
    expect(y.tickPositions).toEqual([0, 2, 4, 6, 8, 10])
  })

  it('Baseline outlined and Combined cross-hatched by class, every bar named by its own class; a bar with no count draws no column', () => {
    expect(data.map((p) => p.className)).toEqual([
      'b9-stress-bar b9-stress-bar--baseline b9-stress-baseline',
      'b9-stress-bar b9-stress-bar--social-security b9-stress-stress',
      'b9-stress-bar b9-stress-bar--combined b9-stress-combined',
      'b9-stress-bar b9-stress-bar--pending b9-stress-stress',
    ])
    expect(data.map((p) => p.y)).toEqual([8, 6, 4, null])
  })

  it('the counts are printed, never deferred (a SERIES-level defer: false), and the columns never grow in', () => {
    expect(series.dataLabels).toMatchObject({ enabled: true, defer: false, allowOverlap: true, crop: false })
    expect(series.animation).toBe(false)
    expect(opts.tooltip?.enabled).toBe(false)
  })

  it('a long count wraps onto lines inside a narrow bar’s slot, never cut', () => {
    expect(wrapWords('better than 9 in 10', 11)).toBe('better than<br>9 in 10')
    expect(wrapWords('7 of 10', 11)).toBe('7 of 10')
  })

  // The engine-stresses plan's U9 (measured with eleven planted bars at the ceiling, 2026-12-08).
  const countOf = (o: ReturnType<typeof stressBarsOptions>, i: number): string => {
    const s = o.series![0] as SeriesColumnOptions
    const fmt = (s.dataLabels as { formatter: (this: unknown) => string }).formatter
    return fmt.call({ point: { custom: { count: ((s.data as PointOptionsObject[])[i]!.custom as { count: string }).count } } })
  }
  const ceiling = (n: number): StressChartBar[] => Array.from({ length: n }, (_, i) => ({ ...bar(`s${i}`, 9), count: 'better than 9 in 10' }))

  it('past six bars the ceiling’s count wraps onto two lines at the laptop too (it outgrows an eleven-bar slot)', () => {
    const at = (n: number) => countOf(stressBarsOptions({ bars: ceiling(n), axisTitle: 'a', words, height: 218, narrow: false, styledBaseline: false }), 0)
    expect(at(STRESS_ONE_LINE_COUNTS_MAX)).toBe('better than 9 in 10')
    expect(at(STRESS_ONE_LINE_COUNTS_MAX + 1)).toBe('better than<br>9 in 10')
    expect(at(11)).toBe('better than<br>9 in 10')
  })

  it('on the phone the bars lie across: a row per bar, the names in a fixed left column, the count past the bar’s end', () => {
    const o = stressBarsOptions({ bars: ceiling(11), axisTitle: 'a', words, height: 600, narrow: true, styledBaseline: false })
    expect(o.chart).toMatchObject({ type: 'column', inverted: true, marginLeft: expect.any(Number) })
    expect((o.chart as { spacingRight: number }).spacingRight).toBeGreaterThanOrEqual(78)
    expect(countOf(o, 0)).toBe('better than<br>9 in 10')
    expect(stressBarsOptions({ bars: ceiling(4), axisTitle: 'a', words, height: 230, narrow: false, styledBaseline: false }).chart).not.toHaveProperty('inverted')
  })

  it('on the phone the name column widens where Baseline’s line names a spending style; on every other plan, and at his window, the chart is as it was', () => {
    const chart = (narrow: boolean, styledBaseline: boolean) => stressBarsOptions({ bars: ceiling(8), axisTitle: 'a', words, height: 400, narrow, styledBaseline }).chart
    expect(chart(true, false)).toMatchObject({ marginLeft: 128 })
    expect(chart(true, true)).toEqual({ ...chart(true, false), marginLeft: 136 })
    expect(chart(false, true)).toEqual(chart(false, false))
  })
})
