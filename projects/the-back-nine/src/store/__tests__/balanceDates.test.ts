import { describe, expect, it } from 'vitest'
import type { EnteredAccount, HoldingV17 } from '@shared/model'
import { balanceFigureMoved, withUndatedFrom } from '../balanceDates'

/** Which edits enter a balance (`balanceDates.ts`), by an account's own lines; and the day a setup's undated ones get. */
const account = (holdings: readonly HoldingV17[] | undefined, valueToday = 65_000): EnteredAccount => ({ id: 'a', ownerIndex: 0, kind: 'roth-ira', valueToday, ...(holdings !== undefined ? { holdings } : {}) })
const fund = (ticker: string, valueToday: number): HoldingV17 => ({ kind: 'fund', ticker, valueToday })
const CASH: HoldingV17 = { kind: 'cash', valueToday: 5_000 }
const LISTED = account([fund('VTI', 40_000), fund('BND', 20_000), CASH])

describe('an edit enters a balance where a figure in dollars moves, and nowhere else', () => {
  it.each([
    ['a ticker corrected', [fund('VOO', 40_000), fund('BND', 20_000), CASH], false],
    ['the same lines in another order', [fund('BND', 20_000), fund('VTI', 40_000), CASH], false],
    ['a line’s dollars moved to another line', [fund('VTI', 30_000), fund('BND', 30_000), CASH], true],
    ['a line added out of another’s dollars', [fund('VTI', 30_000), fund('BND', 20_000), fund('VXUS', 10_000), CASH], true],
    ['a line taken off, its dollars put in another', [fund('VTI', 60_000), CASH], true],
  ] as const)('%s, with the total unchanged: %#', (_why, holdings, moved) => {
    expect(balanceFigureMoved(LISTED, account(holdings))).toBe(moved)
  })

  it('a list in place of one figure, or one figure in place of a list, enters none while the total is the same', () => {
    expect(balanceFigureMoved(account(undefined), LISTED)).toBe(false)
    expect(balanceFigureMoved(LISTED, account(undefined))).toBe(false)
    expect(balanceFigureMoved(account(undefined, 64_000), LISTED), 'a new total is an entry').toBe(true)
  })
})

describe('the balances of a setup begun in an earlier year', () => {
  it('one with no day gets that year’s last day; a day already there, and an account still owing its balance, stay', () => {
    const { valueToday: _owed, ...owing } = LISTED
    const dated: EnteredAccount = { ...LISTED, balanceAsOf: 20_500 }
    expect(withUndatedFrom([LISTED, dated, owing], 2026)).toEqual([{ ...LISTED, balanceAsOf: Date.UTC(2026, 11, 31) / 86_400_000 }, dated, owing])
    const all = [dated, owing]
    expect(withUndatedFrom(all, 2026), 'nothing to date: the same list').toBe(all)
  })
})
