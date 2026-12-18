import { describe, expect, it } from 'vitest'
import type { Options, SeriesColumnOptions } from 'highcharts/highcharts.src'
import { ODDS_AXIS_END, ODDS_CLASSES, ODDS_GUTTER_PLAIN, oddsByStopYearOptions, type OddsColumn, type OddsLabels, type OddsPattern, type OddsSeries } from '../oddsByStopYearOptions'

/**
 * Odds by stop year's options (U10): each series' pattern reaches the chart as its class, the style's curve leads, and only
 * a chart that draws the style's curve takes the styled container class (the crown's and the dip's outlines over a pattern)
 * and the wide legend keys. Every word here is a stand-in: the words are the composer's, pinned in `probabilityView.test.ts`.
 */
const LABELS: OddsLabels = {
  gutter: ODDS_GUTTER_PLAIN,
  barLabel: 'line',
  xAxisTitle: 'year',
  yTick: (r) => `${r}`,
  xTick: (y) => `${y}`,
  description: 'about',
  words: { title: 'Odds' } as OddsLabels['words'],
}

const column = (year: number, rung: number): OddsColumn => ({ year, rung, lines: [`${rung}`], inline: `${rung}`, describe: `${year}`, price: null, isCrown: false, isDip: false, clears: rung >= 9 })
const series = (id: OddsSeries['id'], pattern: OddsPattern): OddsSeries => ({ id, name: id, pattern, columns: [column(2030, 8), column(2031, 9)] })

const optionsOf = (s: readonly OddsSeries[], narrow = false) => oddsByStopYearOptions({ series: s, barRung: 8.5, labels: LABELS, remPx: 16, narrow })
const bars = (o: Options) => (o.series as SeriesColumnOptions[]).filter((x) => x.className !== ODDS_CLASSES.spacer)

describe('Odds by stop year: patterns, the order, and what only the style’s curve brings', () => {
  it('each pattern is its series’ class: solid none, the hatch and the dots their own', () => {
    const o = optionsOf([series('style', 'solid'), series('hero', 'hatch'), series('floor', 'dots')])
    expect(bars(o).map((x) => [x.id, x.className, x.index, x.legendIndex])).toEqual([
      ['odds-style', undefined, 0, 0],
      ['odds-hero', ODDS_CLASSES.hatch, 1, 1],
      ['odds-floor', ODDS_CLASSES.dots, 2, 2],
    ])
    // Every bar keeps a spacer of its own, which prints its words.
    expect((o.series as SeriesColumnOptions[]).filter((x) => x.className === ODDS_CLASSES.spacer).map((x) => x.stack)).toEqual(['style', 'hero', 'floor'])
  })

  it('the style’s curve brings the styled container and wide legend keys; a chart without it brings neither', () => {
    const styled = optionsOf([series('style', 'solid'), series('hero', 'hatch')])
    expect(styled.chart?.className).toBe(ODDS_CLASSES.styled)
    expect(styled.legend).toMatchObject({ squareSymbol: false, symbolWidth: 28, symbolHeight: 14, symbolRadius: 2 })
    for (const plain of [optionsOf([series('hero', 'solid'), series('floor', 'hatch')]), optionsOf([series('hero', 'solid')])]) {
      expect(plain.chart).not.toHaveProperty('className')
      expect(Object.keys(plain.legend ?? {})).toEqual(['enabled', 'align', 'verticalAlign'])
    }
  })

  it('a year at the ceiling (a count of 10) is drawn at 9, the ring’s ceiling, level with a 9; its words still at the plot’s end', () => {
    const s: OddsSeries = { id: 'hero', name: 'hero', pattern: 'solid', columns: [column(2030, 8), column(2031, 9), column(2032, 10)] }
    const all = optionsOf([s]).series as SeriesColumnOptions[]
    const ys = (id: string) => (all.find((x) => x.id === id)!.data as { y: number }[]).map((d) => d.y)
    expect(ys('odds-hero')).toEqual([8, 9, 9])
    // Each bar's spacer runs from its end to the plot's end, so every label sits in one column.
    expect(ys('odds-hero-words')).toEqual([ODDS_AXIS_END - 8, ODDS_AXIS_END - 9, ODDS_AXIS_END - 9])
  })

  it('the label column is the gutter the composer passes: its wide width on a wide chart, its narrow one on a narrow chart', () => {
    const wideStyle = { ...LABELS, gutter: { wide: 22, narrow: 8, narrowBelow: 46 } }
    const of = (labels: OddsLabels, narrow: boolean) => oddsByStopYearOptions({ series: [series('style', 'solid'), series('hero', 'hatch')], barRung: 8.5, labels, remPx: 16, narrow }).chart?.marginRight
    expect([of(LABELS, false), of(LABELS, true), of(wideStyle, false), of(wideStyle, true)]).toEqual([13 * 16, 7.5 * 16, 22 * 16, 8 * 16])
  })

  it('the key above the plot on a narrow styled chart, the line’s word in the gap under it; under the plot everywhere else', () => {
    const styled = [series('style', 'solid'), series('hero', 'hatch')]
    expect(optionsOf(styled, true).legend).toMatchObject({ verticalAlign: 'top', margin: 32 })
    expect(optionsOf(styled, true).chart?.spacingTop).toBe(8)
    for (const o of [optionsOf(styled), optionsOf([series('hero', 'solid'), series('floor', 'hatch')], true)]) {
      expect(o.legend?.verticalAlign).toBe('bottom')
      expect(o.legend).not.toHaveProperty('margin')
      expect(o.chart?.spacingTop).toBe(32)
    }
  })

  it('council P’s Q3: the tooltip appears with no motion and stays open while the pointer moves onto it, on every chart, styled or not, wide or narrow', () => {
    for (const o of [optionsOf([series('style', 'solid'), series('hero', 'hatch')]), optionsOf([series('style', 'solid')], true), optionsOf([series('hero', 'solid')])]) {
      expect(o.tooltip).toMatchObject({ animation: false, stickOnContact: true })
    }
  })
})
