import { describe, expect, it } from 'vitest'
import type { BudgetLineItem, WorkingCostItemizedV22 } from '@shared/model'
import { itemizedWorkingCostReal } from '@shared/workingCostParts'
import { plainLine, retirementLinesForWork, savedWorkingLine, workLinesForRetirement } from '../copyLines'
import { itemizedWorkingYearCost, writeKeptWorkingYearCost, workingYearSpendingPart } from '../workingYearQuote'
import { DEV_SEEDS } from '@ui/devSeeds'

/** Copying lines between the two expense cards (his sit-down's note 30), and the writers that must not drop them. */
const line = (over: Partial<BudgetLineItem>): BudgetLineItem => ({ id: 'old', category: 'food', label: 'Food', annualAmountReal: 12_000, tier: 'discretionary', startYear: 0, ...over })
const minter = () => {
  let n = 0
  return () => `new-${++n}`
}

describe('retirement lines onto the working-years card', () => {
  it('a line charged from the first year on is copied with its category, name, amount and unit, under a new id', () => {
    const { lines, leftOut } = retirementLinesForWork([line({ amountPeriod: 'month' })], minter())
    expect(lines).toStrictEqual([{ id: 'new-1', category: 'food', label: 'Food', annualAmountReal: 12_000, amountPeriod: 'month', tier: 'essentials', startYear: 0 }])
    expect(leftOut).toEqual([])
  })

  it('a line that starts later or comes back every few years is left out by name, with its reason', () => {
    const { lines, leftOut } = retirementLinesForWork([line({}), line({ label: 'Trips', startYear: 3 }), line({ label: '', category: 'transportation', everyYears: 5 })], minter())
    expect(lines).toHaveLength(1)
    expect(leftOut).toEqual([
      { name: 'Trips', why: 'starts' },
      { name: 'Getting around', why: 'repeats', everyYears: 5 },
    ])
  })

  it('a line that ends, or changes at its own rate, is copied at today’s amount: they pay it now', () => {
    const { lines, leftOut } = retirementLinesForWork([line({ label: 'Mortgage', endYear: 8, growthRate: 0 })], minter())
    expect(lines).toStrictEqual([{ id: 'new-1', category: 'food', label: 'Mortgage', annualAmountReal: 12_000, tier: 'essentials', startYear: 0 }])
    expect(leftOut).toEqual([])
  })
})

describe('there and back', () => {
  const itemized: WorkingCostItemizedV22 = { lines: [{ category: 'housing', label: 'Home', annualAmountReal: 24_000, amountPeriod: 'month' }, { category: 'food', label: '', annualAmountReal: 9_600 }], medicalReal: 5_000 }

  it('working lines arrive essential and every year, and copied back they are the same lines at the same total', () => {
    const there = workLinesForRetirement(itemized, minter())
    expect(there.every((l) => l.tier === 'essentials' && l.startYear === 0 && l.endYear === undefined)).toBe(true)
    expect(new Set(there.map((l) => l.id)).size).toBe(2)
    const back = retirementLinesForWork(there, minter()).lines.map(savedWorkingLine)
    expect(back).toStrictEqual(itemized.lines)
    expect(itemizedWorkingCostReal({ lines: back, medicalReal: 5_000 }, 0)).toBe(38_600)
  })

  it('a stored line never carries the kind, the years or the id its row was staged with', () => {
    expect(savedWorkingLine(plainLine(itemized.lines[0]!, 'x'))).toStrictEqual(itemized.lines[0])
    expect(savedWorkingLine(plainLine(itemized.lines[1]!, 'x'))).toStrictEqual(itemized.lines[1])
  })

  it('Keep carries the lines with the total, and the spending part is the lines and the medical together', () => {
    const d = DEV_SEEDS.date
    const w = itemizedWorkingYearCost(d, itemized, 10_800, 'month')
    expect(w.amountReal).toBe(24_000 + 9_600 + 5_000 + 10_800)
    expect(workingYearSpendingPart(w)).toBe(38_600)
    const kept = writeKeptWorkingYearCost({ ...d, workingYearCost: w }).workingYearCost
    expect(kept).toStrictEqual(w)
  })
})
