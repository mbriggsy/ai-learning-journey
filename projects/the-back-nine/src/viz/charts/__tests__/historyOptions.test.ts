import { describe, expect, it } from 'vitest'
import { historyOptions, monthTicks, type HistoryLineInput } from '../historyOptions'

/** Balance Sheet's History line: true spacing in days, a linear axis from $0, and the newest total alone printed. */
const point = (day: number, total: number) => ({ day, total, figure: `F${total}`, month: `M${day}`, words: `W${day}` })
const input = (points: HistoryLineInput['points']): HistoryLineInput => ({
  points,
  ticks: [{ dollars: 0, label: '$0' }, { dollars: 200, label: '$200' }],
  words: { title: 't', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' },
  height: 260,
  monthGap: 0.2,
})

describe('historyOptions', () => {
  it('names the first and last month always, and one between only with room on both sides', () => {
    expect(monthTicks([0, 5, 40, 50, 95, 100], 0.2)).toEqual([0, 40, 100])
    expect(monthTicks([0, 30], 0.2)).toEqual([0, 30])
  })

  it('stands on days and dollars from $0, and prints the last figure only', () => {
    const o = historyOptions(input([point(100, 50), point(130, 180), point(400, 120)]))
    const x = o.xAxis as { min: number; max: number; tickPositions: number[]; labels: { formatter: (c: { value: number }) => string } }
    const y = o.yAxis as { type: string; min: number; max: number; labels: { formatter: (c: { value: number }) => string } }
    expect([x.min, x.max, x.tickPositions]).toEqual([100, 400, [100, 400]])
    expect(x.labels.formatter({ value: 400 })).toBe('M400')
    expect([y.type, y.min, y.max, y.labels.formatter({ value: 200 })]).toEqual(['linear', 0, 200, '$200'])
    const data = (o.series![0] as { data: { x: number; y: number; dataLabels?: { formatter: () => string } }[] }).data
    expect(data.map((p) => [p.x, p.y])).toEqual([[100, 50], [130, 180], [400, 120]])
    expect(data.map((p) => p.dataLabels?.formatter())).toEqual([undefined, undefined, 'F120'])
    expect(() => historyOptions(input([point(1, 1)]))).toThrow(RangeError)
  })
})
