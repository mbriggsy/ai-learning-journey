/**
 * Gap 6's KTD11: the ONE helper that reads a line plan's years from the committed answer's rows, and the lines' names.
 */
import { describe, expect, it } from 'vitest'
import { CONVERSION_LINES, type LedgerLoopRow, type RothConversionLinePlan } from '@shared/model'
import { copy } from '../copy'
import { CONVERSION_LINE_NAME_KEY, conversionLineName, lineFillYears, linePlanOf, type CommittedPlanRows } from '../rothLinePlan'

const LIMIT: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
const row = (t: number, kind?: RothConversionLinePlan['line']): LedgerLoopRow =>
  ({ t, ...(kind !== undefined ? { lineFill: { kind, target: 86_000 } } : {}) }) as unknown as LedgerLoopRow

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

  it('null when the rows are not in hand, or were run under another plan (never another run’s years)', () => {
    expect(lineFillYears(LIMIT, null)).toBeNull()
    expect(lineFillYears(LIMIT, undefined)).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: undefined })).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: { ...LIMIT, years: 5 } })).toBeNull()
    expect(lineFillYears(LIMIT, { ...committed, plan: { annualAmountReal: 1, startYearOffset: 0, years: 6 } })).toBeNull()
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
