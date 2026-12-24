import { describe, expect, it } from 'vitest'
import type { SeriesColumnOptions, XAxisOptions, YAxisOptions } from 'highcharts/highcharts.src'
import { RANOUT_BAND_CLASS, RANOUT_BAND_PLAIN_CLASS, RANOUT_LABEL_WIDTH, RANOUT_LIFT, yearBarsOptions, type YearBarsInput } from '../incomeSourcesOptions'

/**
 * The year columns (Act 6 · RC17): parts stacked bottom-up with their patterns, the ran-out year a cross-hatched band
 * carrying its words and no figure, the axis on the composer's own ticks, and a zero rule only where a short year runs
 * below it.
 */
const base: YearBarsInput = {
  sources: [
    { id: 'ss', name: 'Social Security', colorIndex: 9, pattern: 'solid', points: [{ year: 2030, value: 40_000 }, { year: 2031, value: 41_000 }] },
    { id: 'pretax', name: 'From pre-tax', colorIndex: 2, pattern: 'hatch', points: [{ year: 2030, value: 30_000 }, { year: 2031, value: 32_000 }] },
  ],
  ticks: [
    { value: 0, label: '$0' },
    { value: 50_000, label: '$50k' },
    { value: 100_000, label: '$100k' },
  ],
  valueText: (v) => `~$${v}`,
  pointWords: (n, name, v) => `${n} ${name} ${v}`,
  words: { title: 'Income', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
  height: 250,
  axisTitle: 'Alex’s age',
  axisOffset: 36,
  legend: true,
}

describe('yearBarsOptions', () => {
  it('a value that says what it holds: a line of its own under the value in the hover, spoken after it, and no part of the stack', () => {
    const sources = base.sources.map((s) => (s.id === 'pretax' ? { ...s, points: s.points.map((p, i) => (i === 1 ? { ...p, holds: 'Care, part of it: $9' } : p)) } : s))
    const o = yearBarsOptions({ ...base, sources })
    const series = o.series as SeriesColumnOptions[]
    expect(series).toHaveLength(2)
    expect(series[0]!.data).toEqual([{ x: 2066, y: 30_000 }, { x: 2067, y: 32_000, custom: { holds: 'Care, part of it: $9' } }])
    const points = series.map((s) => ({ x: 2067, series: { name: s.name! }, ...(s.data![1] as { y: number }), options: s.data![1] as { custom?: unknown } }))
    const hover = o.tooltip!.formatter as unknown as (this: unknown) => string
    expect(hover.call({ x: 2067, points })).toBe('Alex’s age 2067<br/>Social Security: ~$41000<br/>From pre-tax: ~$32000<br/>Care, part of it: $9')
    const spoken = o.accessibility!.point!.descriptionFormatter as unknown as (p: unknown) => string
    expect(points.map((p) => spoken(p))).toEqual(['2067 From pre-tax 32000. Care, part of it: $9.', '2067 Social Security 41000'])
  })

  it('stacks the parts bottom-up (Highcharts stacks the first series on top), each with its pattern class; no column prints a value', () => {
    const o = yearBarsOptions(base)
    const series = o.series as SeriesColumnOptions[]
    expect(series.map((s) => s.name)).toEqual(['From pre-tax', 'Social Security'])
    expect(series[0]!.className).toContain('b9-hatch')
    expect(series[1]!.className).not.toMatch(/b9-(hatch|dots|lines|cross)/)
    expect(series[1]!.className).toContain('b9-year-part--ss')
    expect(series[0]!.data).toEqual([{ x: 2066, y: 30_000 }, { x: 2067, y: 32_000 }])
    expect(series.every((s) => s.dataLabels === undefined)).toBe(true)
    expect(o.legend?.reversed).toBe(true)
  })

  it('the ran-out year is a cross-hatched band over that one year with its words, no figure', () => {
    const o = yearBarsOptions({ ...base, ranOut: { year: 2032, label: 'Money ran out this year' } })
    const band = (o.xAxis as XAxisOptions).plotBands![0]!
    expect(band.className).toBe(RANOUT_BAND_CLASS)
    expect([band.from, band.to]).toEqual([2067.5, 2068.5])
    expect(band.label?.text).toBe('Money ran out this year')
    // The axis runs through the ran-out year, so the band is a whole column slot inside the plot, never a sliver past it.
    expect((o.xAxis as XAxisOptions).max).toBe(2068)
    // A NUMBER width (Highcharts appends 'px'; a band's label otherwise wraps to the band's width, a word per line).
    expect(band.label?.style?.width).toBe(RANOUT_LABEL_WIDTH)
    expect(typeof band.label?.style?.width).toBe('number')
    expect((yearBarsOptions(base).xAxis as XAxisOptions).max, 'no run-out: the axis follows the data').toBeUndefined()
  })

  it('the chosen year’s line stands over the columns (Highcharts draws them at 3), so a full-height one never hides it', () => {
    const line = (yearBarsOptions({ ...base, chosenYear: 2031 }).xAxis as XAxisOptions).plotLines![0]!
    expect([line.value, line.className]).toEqual([2067, 'b9-year-chosen'])
    expect(line.zIndex).toBeGreaterThan(3)
    expect((yearBarsOptions(base).xAxis as XAxisOptions).plotLines).toBeUndefined()
  })

  it('a blank year is an empty slot with its own sentence, never a column at 0', () => {
    const o = yearBarsOptions({ ...base, blanks: [{ year: 2029, point: 'no income' }] })
    for (const s of o.series as SeriesColumnOptions[]) expect(s.data![0]).toEqual({ x: 2065, y: null, custom: { point: 'no income' } })
    const say = o.accessibility!.point!.descriptionFormatter as unknown as (p: object) => string
    expect(say({ x: 2065, y: null, options: { custom: { point: 'no income' } }, series: { name: 'Social Security' } })).toBe('no income')
    expect(say({ x: 2066, y: 30_000, options: {}, series: { name: 'From pre-tax' } })).toBe('2066 From pre-tax 30000')
  })

  it('where the columns run on past it, the band has no hatch and the axis ends on their last year', () => {
    const x = yearBarsOptions({ ...base, ranOut: { year: 2032, label: 'Money ran out this year' }, runsOnTo: 2040 }).xAxis as XAxisOptions
    expect(x.max).toBe(2076)
    expect(x.plotBands![0]!.className).toBe(RANOUT_BAND_PLAIN_CLASS)
    expect([x.plotBands![0]!.from, x.plotBands![0]!.to]).toEqual([2067.5, 2068.5])
  })

  it('lifted words rise by the room added over the plot, and only where a run-out is drawn', () => {
    const ranOut = { year: 2032, label: 'Money ran out this year' }
    const read = (o: ReturnType<typeof yearBarsOptions>) => [(o.chart as { spacingTop: number }).spacingTop, (o.xAxis as XAxisOptions).plotBands?.[0]?.label?.y]
    expect(read(yearBarsOptions({ ...base, ranOut, runsOnTo: 2040 }))).toEqual([28, -8])
    expect(read(yearBarsOptions({ ...base, ranOut, runsOnTo: 2040, ranOutLifted: true }))).toEqual([28 + RANOUT_LIFT, -8 - RANOUT_LIFT])
    expect(read(yearBarsOptions({ ...base, ranOutLifted: true }))).toEqual([16, undefined])
  })

  it('the y axis stands on the composer’s ticks; a zero rule only where the axis runs below $0', () => {
    const y = yearBarsOptions(base).yAxis as YAxisOptions
    expect([y.min, y.max, y.tickPositions]).toEqual([0, 100_000, [0, 50_000, 100_000]])
    expect(y.plotLines).toBeUndefined()
    const below = yearBarsOptions({ ...base, ticks: [{ value: -50_000, label: '($50k)' }, ...base.ticks] }).yAxis as YAxisOptions
    expect(below.plotLines?.[0]?.value).toBe(0)
  })
})
