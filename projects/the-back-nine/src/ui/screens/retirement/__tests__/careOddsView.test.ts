/** Health Care's two bars (long-term care's extras, A): each count is its own reading's, and what the lines say of them. */
import { describe, expect, it } from 'vitest'
import { DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import type { Headline } from '@shared/model'
import { copy } from '../../../copy'
import type { WhatIfReading } from '../../../workbench/whatIfRun'
import type { StressBarRun } from '../../../workbench/useStress'
import { careOddsView, type CareOddsInput } from '../careOddsView'

const headline = (n: number): WhatIfReading => ({ kind: 'headline', headline: { xOfTen: { value: n }, outcomeState: 'on-track' } as unknown as Headline })
const offset = (sf: number): WhatIfReading => ({ kind: 'offset', reading: offsetReading({ offsetYears: 5, survivalFraction: sf }, DATE_SEARCH_PATHS.final), track: 'full' })
const ready = (reading: WhatIfReading): StressBarRun => ({ kind: 'ready', reading, updating: false })
const input = (o: Partial<CareOddsInput>): CareOddsInput => ({ plan: headline(5), without: ready(headline(9)), startCalendarYear: 2026, planClockYears: 0, noDate: false, enteredStop: null, rule: null, box: false, sale: undefined, refiguring: false, ...o })

describe('careOddsView', () => {
  it('two named bars, each with its own count; nothing to add where the counts differ', () => {
    const v = careOddsView(input({}))!
    expect(v.bars.map((b) => [b.name, b.count, b.height])).toEqual([
      ['With care', '5 of 10', 5],
      ['Without care', '9 of 10', 9],
    ])
    expect(v.lines).toEqual([])
    expect(v.loading).toBe(false)
  })

  it('one count on both bars: the cost can still change the odds; on 0 of 10 nothing can', () => {
    expect(careOddsView(input({ plan: headline(9) }))!.lines).toEqual(['Both bars show 9 of 10 futures. The care cost can still change your odds.'])
    expect(careOddsView(input({ plan: headline(0), without: ready(headline(0)) }))!.lines).toEqual(['Both bars show 0 of 10 futures, so the care cost can’t show fewer.'])
  })

  it('a couple still working: both bars at the plan’s stop year, said; no date, the last year B9 tries', () => {
    const working = { plan: offset(0.75), without: ready(offset(0.95)) }
    expect(careOddsView(input(working))!.lines[0]).toMatch(/^Both bars show .*2031.*the year your answer uses\.$/)
    expect(careOddsView(input({ ...working, noDate: true }))!.lines[0]).toMatch(/B9 found no date.*So both bars show .*2031.*the last year B9 tries\.$/)
  })

  it('a spending style: the plan’s bar and a line say it is left out', () => {
    const v = careOddsView(input({ rule: 'Guardrails' }))!
    expect(v.bars[0]!.detail).toBe('without Guardrails')
    expect(v.lines).toEqual(['Both bars use your spending as entered, without Guardrails.'])
  })

  it('in flight: the plan’s bar stands and the other waits; failed: a line says so, and never a count', () => {
    const waiting = careOddsView(input({ without: { kind: 'loading' } }))!
    expect([waiting.loading, waiting.bars[1]!.height, waiting.lines]).toEqual([true, null, []])
    const failed = careOddsView(input({ without: { kind: 'error' } }))!
    expect([failed.loading, failed.bars[1]!.count, failed.lines]).toEqual([false, '', [copy.careOddsFailed]])
    // One bar drawn, so the stop-year line never says "both".
    for (const without of [{ kind: 'loading' }, { kind: 'error' }] as const) {
      expect(careOddsView(input({ plan: offset(0.75), without }))!.lines[0]).toMatch(/^Every bar shows .*2031/)
    }
  })

  it('the plan’s bar the higher one: the line says how paying for care can do that', () => {
    expect(careOddsView(input({ plan: headline(7), without: ready(headline(6)) }))!.lines).toEqual([copy.careOddsHigher])
  })

  it('two counts of one height, 9 of 10 and the top count: the line says why, whichever bar holds it', () => {
    const top: WhatIfReading = { kind: 'headline', headline: { xOfTen: { value: 9 }, outcomeState: 'over-funded' } as unknown as Headline }
    for (const v of [careOddsView(input({ plan: headline(9), without: ready(top) }))!, careOddsView(input({ plan: top, without: ready(headline(9)) }))!]) {
      expect(v.bars.map((b) => b.height)).toEqual([9, 9])
      expect(v.bars[0]!.count).not.toBe(v.bars[1]!.count)
      expect(v.lines).toEqual([copy.careOddsTopCount])
    }
  })

  it('a count held from an older answer is never compared with the new one', () => {
    const v = careOddsView(input({ plan: headline(9), without: { kind: 'ready', reading: headline(9), updating: true } }))!
    expect([v.loading, v.lines]).toEqual([true, []])
  })

  it('no run asked for, or no reading: no bars', () => {
    expect(careOddsView(input({ without: null }))).toBeNull()
    expect(careOddsView(input({ plan: null }))).toBeNull()
  })

  it('a box on: the first bar counts it too, said whether it is higher, lower or the same, and the other bar is the same plan', () => {
    for (const plan of [7, 6, 5]) {
      const v = careOddsView(input({ box: true, plan: headline(plan), without: ready(headline(6)) }))!
      expect(v.lines.at(-1)).toBe(`${copy.careOddsBox} ${copy.careOddsSaleHigher}`)
      expect(v.lines).not.toContain(copy.careOddsHigher)
      expect(v.bars[1]!.detail).toBe(copy.careOddsWithoutDetail)
    }
    const sale = { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true }
    const both = careOddsView(input({ box: true, sale }))!
    expect([both.lines, both.bars[1]!.detail]).toEqual([[`${copy.careOddsBoth} ${copy.careOddsSaleHigher}`], copy.careOddsWithoutDetail])
    // Nothing kept: only the tax, so nothing says the bar can be higher.
    expect(careOddsView(input({ sale: { ...sale, amountReal: 0 } }))!.lines).toEqual([copy.careOddsSale])
  })
})
