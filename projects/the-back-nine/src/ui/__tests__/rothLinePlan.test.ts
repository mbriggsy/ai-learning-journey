/**
 * Gap 6's KTD11: the ONE helper that reads a line plan's years from the committed answer's rows, and the lines' names.
 */
import { describe, expect, it } from 'vitest'
import { CONVERSION_LINES, type LedgerLoopRow, type RothConversionLinePlan } from '@shared/model'
import { simulate } from '@engine/simulate'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { tableRunFor } from '../workbench/tableRun'
import { CONVERSION_LINE_NAME_KEY, conversionLineName, lineEchoWords, lineFillYears, lineYears, linePlanOf, type CommittedPlanRows } from '../rothLinePlan'

const LIMIT: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
const row = (t: number, kind?: RothConversionLinePlan['line'], conversion = 18_000): LedgerLoopRow =>
  ({ t, conversion, ...(kind !== undefined ? { lineFill: { kind, target: 86_000 } } : {}) }) as unknown as LedgerLoopRow

/** A seed's committed rows under a line plan, through the page's own request (`tableRunFor`, the steady future). */
function committedOf(draft: ScenarioDraft): CommittedPlanRows {
  const run = tableRunFor({ kind: 'headline', tier: 'final', draft, inputKey: 'k' } as unknown as ModelAnswer)
  if (run.kind !== 'run') throw new Error(`no run: ${run.kind}`)
  const ask = run.views.steady
  if (ask.kind !== 'run') throw new Error('the steady future was refused')
  const res = simulate(ask.request.params, ask.request.seed, ask.request.options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { plan: draft.rothConversion, rows, startCalendarYear: run.meta.startCalendarYear }
}

describe('lineFillYears — the years a line plan fills to its line, from the committed rows', () => {
  const rows = [row(0, 'marketplace-limit'), row(1, 'marketplace-limit'), row(2, 'marketplace-limit'), row(3), row(4), row(5)]
  const committed: CommittedPlanRows = { plan: LIMIT, rows, startCalendarYear: 2026 }

  it('names the calendar years whose rows record the line (AE2: 2026 to 2028 of a six-year window)', () => {
    expect(lineFillYears(LIMIT, committed)).toEqual([2026, 2027, 2028])
  })

  it('a row that records another line is not this plan’s year', () => {
    expect(lineFillYears(LIMIT, { ...committed, plan: LIMIT, rows: [row(0, 'bracket-22'), row(1, 'marketplace-limit')] })).toEqual([2027])
  })

  it('no row records the line: an empty list (the plan converts nothing), never null', () => {
    expect(lineFillYears(LIMIT, { ...committed, rows: [row(0), row(1)] })).toEqual([])
  })

  it('a year with the line that converts under a dollar is not a fill year: lineYears names it apart (U11)', () => {
    const mixed = { ...committed, rows: [row(0, 'marketplace-limit', 0), row(1, 'marketplace-limit', 0.4), row(2, 'marketplace-limit', 1), row(3)] }
    expect(lineYears(LIMIT, mixed)).toEqual({ fills: [2028], none: [2026, 2027] })
    expect(lineFillYears(LIMIT, mixed)).toEqual([2028])
    expect(lineYears(LIMIT, { ...committed, rows: [row(0), row(1)] })).toEqual({ fills: [], none: [] })
    expect(lineYears(LIMIT, null)).toBeNull()
  })

  it('null when the rows are not in hand, or were run under another plan (never another run’s years)', () => {
    expect(lineFillYears(LIMIT, null)).toBeNull()
    expect(lineFillYears(LIMIT, undefined)).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: undefined })).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: { ...LIMIT, years: 5 } })).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: { annualAmountReal: 1, startYearOffset: 0, years: 6 } })).toBeNull()
  })
})

describe('the line plan’s echo on real seed rows: never a year it converts $0 named as converting (U11)', () => {
  it('surplus filling to the 12% top for fifteen years: its required withdrawals alone are over the top from 2035, so those years are named as converting nothing', () => {
    const draft: ScenarioDraft = { ...DEV_SEEDS.surplus, rothConversion: { line: 'bracket-12', startYearOffset: 0, years: 15 } }
    const committed = committedOf(draft)
    const ly = lineYears(draft.rothConversion as RothConversionLinePlan, committed)!
    expect(ly.fills).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034])
    expect(ly.none).toEqual([2035, 2036, 2037, 2038, 2039, 2040])
    // Independently of the helper: every none year's row converts nothing, every fill year's converts.
    for (const r of committed.rows) {
      const year = committed.startCalendarYear + r.t
      if (ly.none.includes(year)) expect(r.conversion).toBeLessThan(1)
      if (ly.fills.includes(year)) expect(r.conversion).toBeGreaterThanOrEqual(1)
    }
    expect(lineEchoWords(draft.rothConversion as RothConversionLinePlan, committed)).toBe(
      'Converting as much as can fit under the top of the 12% tax bracket each year from 2026 to 2034. From 2035 to 2040 it converts nothing in the steady market.',
    )
  })

  it('retired filling to the 10% top over 2026 and 2027, whose income is already over it: converts nothing in any year, and says so', () => {
    const draft: ScenarioDraft = { ...DEV_SEEDS.retired, rothConversion: { line: 'bracket-10', startYearOffset: 0, years: 2 } }
    const committed = committedOf(draft)
    expect(lineYears(draft.rothConversion as RothConversionLinePlan, committed)).toEqual({ fills: [], none: [2026, 2027] })
    expect(lineEchoWords(draft.rothConversion as RothConversionLinePlan, committed)).toBe(
      slots.rothPlanEchoLine(copy.conversionLineBracket10, [], [2026, 2027]),
    )
    expect(slots.rothPlanEchoLine(copy.conversionLineBracket10, [], [2026, 2027])).toBe(
      'Set to convert as much as can fit under the top of the 10% tax bracket, but in the steady market it converts nothing in any year of this plan.',
    )
  })
})

describe('the lines’ names', () => {
  it('every line in the closed vocabulary has its own name (an exhaustive record, each name distinct)', () => {
    const names = CONVERSION_LINES.map(conversionLineName)
    expect(new Set(names).size).toBe(CONVERSION_LINES.length)
    expect(Object.keys(CONVERSION_LINE_NAME_KEY).sort()).toEqual([...CONVERSION_LINES].sort())
    expect(conversionLineName('bracket-22')).toBe(copy.conversionLineBracket22)
  })

  it('linePlanOf narrows to a line plan only', () => {
    expect(linePlanOf(LIMIT)).toBe(LIMIT)
    expect(linePlanOf({ annualAmountReal: 1, startYearOffset: 0, years: 1 })).toBeUndefined()
    expect(linePlanOf(null)).toBeUndefined()
    expect(linePlanOf(undefined)).toBeUndefined()
  })
})
