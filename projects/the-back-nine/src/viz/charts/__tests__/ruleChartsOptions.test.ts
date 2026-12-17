import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PointOptionsObject } from 'highcharts/highcharts.src'
import { yearBarsOptions, RANOUT_BAND_CLASS, type YearBarsInput } from '../incomeSourcesOptions'
import { RULE_MARKS, RULE_X_PAD, RULE_Z, ruleLineSeries, ruleMarkSeries, ruleSpendOptions, steppedData } from '../ruleChartsOptions'

/**
 * The rule charts' options (map gap 9's U8, `ruleChartsOptions.ts` and `yearBarsOptions`' `rule` extras): stepped lines
 * that stop where their records do, a halo under the check's lines AND under its columns (U10's B-H2), three mark shapes always present, blank years as
 * null points that speak their own sentence, every series still, one fixed year range; each dash in the chart CSS on the
 * line AND its legend item (styled mode drops a dash set in options).
 */

const WORDS = { title: 't', description: 'd', credits: 'c', end: 'e', legend: 'l', legendItem: 'i' }
const data = (s: unknown): PointOptionsObject[] => ((s as { data?: PointOptionsObject[] } | undefined)?.data ?? [])
const typeOf = (s: unknown): string | undefined => (s as { type?: string }).type

describe('a stepped line: each year over its whole slot, a gap where its record stops', () => {
  it('pads each run half a year at both ends (never spoken), and breaks between runs with a null', () => {
    const out = steppedData(
      [
        { year: 2026, value: 1.2 },
        { year: 2027, value: 1.2 },
        { year: 2030, value: 1.25, point: 'p' },
      ],
      0,
    )
    expect(out.map((p) => [p.x, p.y])).toEqual([
      [2025.5, 1.2],
      [2026, 1.2],
      [2027, 1.2],
      [2027.5, 1.2],
      [2029, null],
      [2029.5, 1.25],
      [2030, 1.25],
      [2030.5, 1.25],
    ])
    const pads = out.filter((p) => (p.custom as { pad?: true } | undefined)?.pad === true)
    expect(pads).toHaveLength(4)
    for (const p of pads) expect(p.accessibility).toEqual({ enabled: false })
    expect(out.find((p) => p.x === 2030)!.custom).toEqual({ point: 'p' })
  })

  it('a line beside bars has a halo drawn under the columns and the line over them, the halo out of the legend and unspoken; the line speaks its name once and its further words after it', () => {
    const [halo, line] = ruleLineSeries({ id: 'cut', name: 'Cut line', points: [{ year: 2026, value: 1.2 }], more: 'The cut line ends after 2039.' }, 0, true)
    expect(halo!.className).toBe('b9-rule-halo')
    expect(halo!.zIndex).toBe(RULE_Z.halo)
    expect(line!.zIndex).toBe(RULE_Z.line)
    expect(RULE_Z.halo).toBeLessThan(RULE_Z.columns)
    expect(RULE_Z.columns).toBeLessThan(RULE_Z.line)
    expect(halo!.showInLegend).toBe(false)
    expect(halo!.accessibility).toEqual({ enabled: false })
    // Linked to its line, so hiding the line from the legend hides its halo too (U11's B7, design-law [4]).
    expect(halo!.linkedTo).toBe(line!.id)
    expect(line!.className).toBe('b9-rule-line b9-rule-line--cut')
    // The series speaks its name itself: the description holds only what the name does not say (U10's B-O2).
    expect(line!.accessibility).toEqual({ exposeAsGroupOnly: true, description: 'The cut line ends after 2039.' })
    expect(ruleLineSeries({ id: 'cut', name: 'Cut line', points: [], more: '' }, 0, true)[1]!.accessibility).toEqual({ exposeAsGroupOnly: true })
    for (const s of [halo!, line!]) {
      expect(s.step).toBe('center')
      expect(s.animation).toBe(false)
    }
    expect(ruleLineSeries({ id: 'entered', name: 'e', points: [], more: '' }, 0, false)).toHaveLength(1)
  })

  it('four mark shapes, each its own colour slot, present even when empty, never animated', () => {
    for (const id of ['cut', 'raise', 'skip', 'entered-out'] as const) {
      const s = ruleMarkSeries({ id, name: id, points: [] }, 0)
      expect(s.marker?.symbol).toBe(RULE_MARKS[id].symbol)
      expect(s.colorIndex).toBe(RULE_MARKS[id].colorIndex)
      expect(s.animation).toBe(false)
      expect(s.data).toEqual([])
    }
    expect(new Set(Object.values(RULE_MARKS).map((m) => m.symbol)).size).toBe(4)
  })
})

describe('the rule’s yearly check through yearBarsOptions’ rule extras', () => {
  const input: YearBarsInput = {
    sources: [{ id: 'check', name: 'The check', colorIndex: 4, pattern: 'solid', points: [{ year: 2026, value: 1, point: 'bar 2026' }, { year: 2028, value: 1.3, point: 'bar 2028' }] }],
    ticks: [0, 0.5, 1, 1.5, 2, 2.5].map((value) => ({ value, label: `${Math.round(value * 100)}%` })),
    valueText: String,
    pointWords: () => 'never',
    words: WORDS,
    height: 236,
    axisTitle: 'Year',
    axisOffset: 0,
    legend: true,
    ranOut: { year: 2029, label: 'Money ran out this year' },
    rule: {
      blanks: [{ year: 2027, point: 'blank 2027' }],
      lines: [{ id: 'cut', name: 'Cut line', points: [{ year: 2026, value: 1.2 }, { year: 2027, value: 1.2 }], more: '' }],
      marks: [{ id: 'cut', name: 'Cut', points: [{ year: 2028, value: 1.475, point: 'cut 2028' }] }, { id: 'raise', name: 'Raise', points: [] }],
      // The plan's last year, two after the run-out.
      years: { from: 2026, through: 2031 },
    },
  }
  const o = yearBarsOptions(input)
  const series = o.series ?? []

  it('one column series: the bars and the blank year as a null point with its own sentence; out of the legend', () => {
    const bars = series[0]!
    expect(typeOf(bars)).toBe('column')
    expect(bars.showInLegend).toBe(false)
    expect(data(bars).map((p) => [p.x, p.y, (p.custom as { point?: string }).point])).toEqual([
      [2026, 1, 'bar 2026'],
      [2027, null, 'blank 2027'],
      [2028, 1.3, 'bar 2028'],
    ])
    // A blank year is described by its own sentence (never the library's "No value").
    const a11y = o.accessibility as { point: { describeNull: boolean; descriptionFormatter: (p: { options: { custom?: unknown } }) => string } }
    expect(a11y.point.describeNull).toBe(true)
    expect(a11y.point.descriptionFormatter({ options: { custom: { point: 'blank 2027' } } })).toBe('blank 2027')
  })

  it('the lines over their halos and the marks, every series still, on the composer’s ticks and one year range with the ran-out band', () => {
    expect(series.map((s) => s.id)).toEqual(['year-check', 'rule-halo-cut', 'rule-line-cut', 'rule-mark-cut', 'rule-mark-raise'])
    // The columns over the halo, under the line (U10's B-H2: a halo over the columns erased each tip near a line).
    expect(series.map((s) => (s as { zIndex?: number }).zIndex)).toEqual([RULE_Z.columns, RULE_Z.halo, RULE_Z.line, RULE_Z.marks, RULE_Z.marks])
    expect(series.every((s) => (s as { animation?: unknown }).animation === false)).toBe(true)
    const x = o.xAxis as { min: number; max: number; plotBands: { className: string; from: number; to: number }[] }
    // The axis ends on the composer's last year, never at the band.
    expect([x.min, x.max]).toEqual([2026 - RULE_X_PAD, 2031 + RULE_X_PAD])
    expect(x.plotBands[0]).toMatchObject({ className: RANOUT_BAND_CLASS, from: 2028.5, to: 2029.5 })
    const y = o.yAxis as { min: number; max: number; tickPositions: number[] }
    expect([y.min, y.max]).toEqual([0, 2.5])
    expect(y.tickPositions).toEqual([0, 0.5, 1, 1.5, 2, 2.5])
  })

  it('the hover is each point’s own sentence; a pad is never hovered', () => {
    const f = (o.tooltip as { formatter: (this: unknown) => string | false }).formatter
    expect(f.call({ point: { options: { custom: { point: 'cut 2028' } } } })).toBe('cut 2028')
    expect(f.call({ point: { options: { custom: { pad: true } } } })).toBe(false)
  })

  it('without the extras every other chart’s options are as they were (no line, no mark, the legend reversed)', () => {
    const { rule: _r, ...plain } = input
    const p = yearBarsOptions(plain)
    expect((p.series ?? []).map(typeOf)).toEqual(['column'])
    expect((p.legend as { reversed?: boolean }).reversed).toBe(true)
    expect((p.xAxis as { min?: number }).min).toBeUndefined()
  })
})

describe('the rule’s spending chart', () => {
  it('the area under the lines and the marks, stepped, still, on the composer’s ticks', () => {
    const o = ruleSpendOptions({
      taken: { name: 'Living spending with Guardrails', points: [{ year: 2026, value: 59_600, point: 'a' }, { year: 2027, value: 57_752, point: 'b' }] },
      lines: [{ id: 'entered', name: 'Living spending as entered', points: [{ year: 2026, value: 59_600 }, { year: 2027, value: 59_600 }], more: '' }],
      marks: [{ id: 'skip', name: 'Skipped raise', points: [{ year: 2026, value: 65_000, point: 's' }] }],
      ticks: [0, 20_000, 40_000, 60_000, 80_000].map((value) => ({ value, label: String(value) })),
      years: { from: 2026, through: 2027 },
      axisTitle: 'Year',
      axisOffset: 0,
      words: WORDS,
      height: 280,
    })
    const s = o.series ?? []
    expect(s.map((x) => x.id)).toEqual(['rule-taken', 'rule-line-entered', 'rule-mark-skip'])
    expect(typeOf(s[0])).toBe('area')
    expect((s[0] as { step?: string }).step).toBe('center')
    // A year's width, as the check's columns hold, so the pair's two axes pad alike and tick the same ages (U10's B-L1).
    expect((s[0] as { pointRange?: number }).pointRange).toBe(1)
    expect(s.every((x) => (x as { animation?: unknown }).animation === false)).toBe(true)
    expect((o.yAxis as { max: number }).max).toBe(80_000)
  })
})

describe('the run-out band inside the plot', () => {
  const rule = { blanks: [], lines: [], marks: [], years: { from: 2026, through: 2058 } }
  const check: YearBarsInput = { sources: [{ id: 'check', name: 'c', colorIndex: 4, pattern: 'solid', points: [{ year: 2026, value: 1 }] }], ticks: [0, 1].map((value) => ({ value, label: String(value) })), valueText: String, pointWords: () => '', words: WORDS, height: 236, axisTitle: 'Year', axisOffset: 0, legend: true }
  const spend = (year: number, axisOffset: number) =>
    ruleSpendOptions({ taken: { name: 't', points: [] }, lines: [], marks: [], ticks: check.ticks, years: rule.years, ranOut: { year, label: 'Money ran out this year' }, axisTitle: 'Year', axisOffset, words: WORDS, height: 280 })
  type X = { min: number; max: number; plotBands: { from: number; to: number; zIndex: number; label: { align: string; textAlign: string; x: number } }[] }

  it('both charts run to the last year on one range, and an early band’s words run right, a late one’s left, on years or ages', () => {
    for (const axisOffset of [0, -1966])
      for (const [year, side] of [[2028, 'left'], [2029, 'left'], [2049, 'right'], [2058, 'right']] as const) {
        const axes = [yearBarsOptions({ ...check, axisOffset, ranOut: { year, label: 'Money ran out this year' }, rule }), spend(year, axisOffset)].map((o) => o.xAxis as X)
        for (const x of axes) {
          expect([x.min, x.max], `${year}`).toEqual([2026 + axisOffset - RULE_X_PAD, 2058 + axisOffset + RULE_X_PAD])
          // Held at the band's own edge on that side, so the words start (or end) over the year they name.
          expect(x.plotBands[0], `${year}`).toMatchObject({ from: year + axisOffset - 0.5, to: year + axisOffset + 0.5, zIndex: 3, label: { align: side, textAlign: side, x: 0 } })
        }
      }
  })

  it('every other chart still ends at its band, whose words run left', () => {
    const x = yearBarsOptions({ ...check, ranOut: { year: 2029, label: 'Money ran out this year' } }).xAxis as X
    expect([x.max, x.plotBands[0]!.label.align]).toEqual([2029, 'right'])
  })
})

describe('each line’s dash is set in the chart CSS, on the line AND its legend item', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'chartTheme.css'), 'utf8')
  const dashOf = (id: string): string => {
    const m = css.match(new RegExp(`\\.b9-rule-line--${id} \\.highcharts-graph,\\s*\\.highcharts-legend-item\\.b9-rule-line--${id} \\.highcharts-graph \\{[^}]*stroke-dasharray: ([\\d ]+);`))
    if (m === null) throw new Error(`no dash rule for the ${id} line on both its line and its legend item`)
    return m[1]!
  }

  it('the check’s two lines differ by their dash; so do Floor and Ceiling’s three', () => {
    expect(dashOf('cut')).not.toBe(dashOf('raise'))
    const fc = ['entered', 'lower', 'upper'].map(dashOf)
    expect(new Set(fc).size).toBe(3)
  })

  it('the plan as entered’s run-out mark wears its own dashed line’s ink, in the plot and in the legend', () => {
    const ink = css.match(/\.b9-rule-line--entered \.highcharts-graph,[^{]*\{\s*stroke: (var\(--[a-z0-9-]+\));/)?.[1]
    expect(css.match(/\.b9-rule-mark--entered-out \.highcharts-point,\s*\.highcharts-legend-item\.b9-rule-mark--entered-out \.highcharts-point \{\s*fill: (var\(--[a-z0-9-]+\));/)?.[1]).toBe(ink)
  })

  it('a mark’s legend item draws its shape alone, never the line the plot never draws, shown or hidden (U11’s B7)', () => {
    // `display: none`, never `stroke: none`: highcharts.css paints a hidden item's strokes with !important.
    expect(css).toMatch(/\.highcharts-legend-item\.b9-rule-mark \.highcharts-graph \{\s*display: none;\s*\}/)
  })

  it('the halo is the page’s colour, wider than the line it carries', () => {
    expect(css).toMatch(/\.b9-rule-halo \.highcharts-graph \{\s*stroke: var\(--color-bg\);\s*stroke-width: 6;/)
    expect(css).toMatch(/\.b9-rule-line \.highcharts-graph,\s*\.highcharts-legend-item\.b9-rule-line \.highcharts-graph \{\s*stroke: var\(--color-stone-600\);\s*stroke-width: 2;/)
  })
})
