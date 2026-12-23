import { describe, expect, it } from 'vitest'
import type { SeriesColumnOptions, SeriesLineOptions } from 'highcharts/highcharts.src'
import { niceLattice } from '../../bandData'
import { HEALTH_BRACKET_END, HEALTH_CLASSES, HEALTH_SPACING_TOP, healthBandOptions, healthPartOptions, type HealthPartInput } from '../healthPartsOptions'

/** Retirement → Health Care's small chart (plan RC10): one part, never stacked, on the shared lattice and age range. */
const words = { title: 'Marketplace cover', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' }
const input = (over: Partial<HealthPartInput> = {}): HealthPartInput => ({
  id: 'aca',
  name: 'Marketplace cover',
  bars: [
    { age: 61, value: 8_900, point: 'p61' },
    { age: 62, value: 9_000, point: 'p62' },
    { age: 63, value: 9_050, point: 'p63' },
  ],
  cliff: [{ fromAge: 62, toAge: 63, label: '2 of 10', point: 'c62' }],
  ages: { first: 61, last: 90 },
  axisOffset: 0,
  axisTitle: 'Alex’s age',
  lattice: niceLattice(9_050),
  axisDollar: (d) => `$${d}`,
  words,
  height: 128,
  ...over,
})

describe('healthPartOptions', () => {
  it('draws one column series of the part’s own bars, never stacked', () => {
    const o = healthPartOptions(input())
    const columns = ((o.series ?? []) as { type?: string }[]).filter((s) => s.type === 'column') as unknown as SeriesColumnOptions[]
    expect(columns).toHaveLength(1)
    expect(columns[0]!.className).toBe(HEALTH_CLASSES.bar)
    expect((columns[0]!.data as { y: number }[]).map((d) => d.y)).toEqual([8_900, 9_000, 9_050])
    expect(JSON.stringify(o.plotOptions)).not.toContain('stacking')
    expect(columns[0]!.stacking).toBeUndefined()
  })

  it('shares the four charts’ scale and age range: y from $0 to the lattice top, x over the shared ages', () => {
    const o = healthPartOptions(input())
    const y = o.yAxis as { min: number; max: number }
    const x = o.xAxis as { min: number; max: number }
    expect([y.min, y.max]).toEqual([0, niceLattice(9_050).ceiling])
    expect([x.min, x.max]).toEqual([60.5, 90.5])
  })

  it('a cliff stretch is one bracket at the plot’s top, its two ends turned down', () => {
    const o = healthPartOptions(input())
    const lines = ((o.series ?? []) as { type?: string }[]).filter((s) => s.type === 'line') as unknown as SeriesLineOptions[]
    expect(lines).toHaveLength(1)
    const data = lines[0]!.data as { x: number; y: number }[]
    const top = niceLattice(9_050).ceiling
    expect(data.map((d) => d.x)).toEqual([61.6, 61.6, 62.5, 63.4, 63.4])
    expect(data.map((d) => d.y)).toEqual([top * HEALTH_BRACKET_END, top, top, top, top * HEALTH_BRACKET_END])
    expect(lines[0]!.className).toBe(HEALTH_CLASSES.cliff)
  })

  it('the chart prints no cliff count (each prints in the page’s caption: four short stretches outran two rows over the brackets, 2026-12-02)', () => {
    const o = healthPartOptions(
      input({
        cliff: [
          { fromAge: 61, toAge: 61, label: 'more than 9 in 10', point: 'a' },
          { fromAge: 62, toAge: 63, label: '6 of 10', point: 'b' },
          { fromAge: 64, toAge: 64, label: '5 of 10', point: 'c' },
          { fromAge: 65, toAge: 66, label: '1 of 10', point: 'd' },
        ],
      }),
    )
    expect(JSON.stringify(o.series)).not.toContain('dataLabels')
    expect(JSON.stringify(o.plotOptions ?? {})).not.toContain('dataLabels')
  })

  it('every chart keeps the same room above its plot, cliff or not, so the four plots stay one height', () => {
    expect(healthPartOptions(input()).chart!.spacingTop).toBe(HEALTH_SPACING_TOP)
    expect(healthPartOptions(input({ cliff: [] })).chart!.spacingTop).toBe(HEALTH_SPACING_TOP)
  })

  it('a bar’s tooltip prints a typed name as typed: a link and an ampersand are escaped (Highcharts parses `<` as markup)', () => {
    const tipOf = (point: string) => {
      const o = healthPartOptions(input({ bars: [{ age: 61, value: 8_900, point }] }))
      return (o.tooltip as { formatter: (this: unknown) => string }).formatter.call({ point: { options: { custom: { point } } } })
    }
    expect(tipOf('<a href="https://x">P</a>’s age 61')).toBe('&lt;a href="https://x"&gt;P&lt;/a&gt;’s age 61')
    expect(tipOf('A & B’s age 61')).toBe('A &amp; B’s age 61')
  })

  it('on the years axis (the age plus `axisOffset`, Alex 61 in 2026): every bar, the bracket and the min/max on the calendar year', () => {
    const o = healthPartOptions(input({ axisOffset: 2026 - 61 }))
    const series = (o.series ?? []) as { type?: string; data: { x: number; y: number }[] }[]
    expect(series.find((s) => s.type === 'column')!.data.map((d) => d.x)).toEqual([2026, 2027, 2028])
    expect(series.find((s) => s.type === 'line')!.data.map((d) => d.x)).toEqual([2026.6, 2026.6, 2027.5, 2028.4, 2028.4])
    const x = o.xAxis as { min: number; max: number; tickInterval: number }
    expect([x.min, x.max]).toEqual([2025.5, 2055.5])
    // Four-digit years tick every 10 (every 5 the last two collided at the phone's width, the RC18 look); ages every 5.
    expect(x.tickInterval).toBe(10)
    expect((healthPartOptions(input({ axisOffset: 0 })).xAxis as { tickInterval: number }).tickInterval).toBe(5)
  })

  it('the credit stays on (the Personal Use licence)', () => {
    expect(healthPartOptions(input()).credits).toMatchObject({ enabled: true })
  })
})

describe('healthBandOptions: one person’s age bands', () => {
  it('a named bar per band on the shared scale, each printing its own figure, never stacked', () => {
    const o = healthBandOptions({
      id: 'person-0-bands', name: 'Total by age', lattice: niceLattice(110_000), axisDollar: (d) => `$${d}`, words, height: 132,
      bars: [{ name: 'Before 65', value: 39_000, mark: '~$39,000', point: 'p1' }, { name: '65 to 79', value: 110_000, mark: '~$110,000', point: 'p2' }],
    })
    const series = (o.series ?? []) as unknown as (SeriesColumnOptions & { dataLabels: { formatter: () => string } })[]
    expect(series).toHaveLength(1)
    expect((o.xAxis as { categories: string[] }).categories).toEqual(['Before 65', '65 to 79'])
    expect([(o.yAxis as { min: number }).min, (o.yAxis as { max: number }).max]).toEqual([0, niceLattice(110_000).ceiling])
    const data = series[0]!.data as { y: number; custom: { mark: string } }[]
    expect(data.map((d) => d.y)).toEqual([39_000, 110_000])
    expect(series[0]!.dataLabels.formatter.call({ options: data[1] } as never)).toBe('~$110,000')
    expect(JSON.stringify(o.plotOptions)).not.toContain('stacking')
  })
})
