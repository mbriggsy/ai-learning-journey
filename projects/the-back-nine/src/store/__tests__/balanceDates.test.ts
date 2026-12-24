import { describe, expect, it } from 'vitest'
import type { DeletedAccount, EnteredAccount, HoldingV17 } from '@shared/model'
import { balanceFigureMoved, balanceHistory, withBalanceEntered, withUndatedFrom } from '../balanceDates'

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

const day = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / 86_400_000
const shown = (h: ReturnType<typeof balanceHistory>) => h.points.map((p) => [new Date(p.day * 86_400_000).toISOString().slice(0, 10), p.total])

/** Worked by hand. Three accounts, set up over three days in March 2026:
 *    A (brokerage) $100,000 on the 2nd · B (401(k)) $50,000 on the 3rd · C (Roth) $20,000 on the 4th.   March: 170,000
 *  May 10: A 110,000 and B 55,000; C is not touched (20,000).                                           May:   185,000
 *  May 10 again: A corrected to 112,000 the same day, which replaces the figure.                        May:   187,000
 *  Aug 20: C 75,000, B's money moved into it, and B deleted. A 112,000 + C 75,000.                      Aug:   187,000
 *  Jan 5, 2027, the plan moved to the new year, every balance entered: A 120,000 + C 80,000.            Jan:   200,000 */
describe('the history of what the accounts held', () => {
  const enter = (was: EnteredAccount | undefined, kind: EnteredAccount['kind'], valueToday: number, on: number): EnteredAccount =>
    withBalanceEntered(was, { ...(was ?? { id: kind, ownerIndex: 0, kind }), valueToday }, on)
  let a = enter(undefined, 'brokerage', 100_000, day(2026, 3, 2))
  let b = enter(undefined, '401k', 50_000, day(2026, 3, 3))
  let c = enter(undefined, 'roth-ira', 20_000, day(2026, 3, 4))
  const march = [a, b, c]
  a = enter(a, 'brokerage', 110_000, day(2026, 5, 10))
  a = enter(a, 'brokerage', 112_000, day(2026, 5, 10))
  b = enter(b, '401k', 55_000, day(2026, 5, 10))
  const may = [a, b, c]
  c = enter(c, 'roth-ira', 75_000, day(2026, 8, 20))
  const gone: DeletedAccount = { name: 'Old job', kind: '401k', deletedOn: day(2026, 8, 20), balances: [...b.pastBalances!, { asOf: b.balanceAsOf!, valueToday: b.valueToday! }] }
  a = enter(a, 'brokerage', 120_000, day(2027, 1, 5))
  c = enter(c, 'roth-ira', 80_000, day(2027, 1, 5))

  it('one point a month, the month’s last; the same-day correction adds none; a deleted account counts until its last day', () => {
    expect(shown(balanceHistory(march))).toEqual([['2026-03-04', 170_000]])
    expect(shown(balanceHistory(may))).toEqual([['2026-03-04', 170_000], ['2026-05-10', 187_000]])
    const all = balanceHistory([a, c], [gone])
    expect(shown(all)).toEqual([['2026-03-04', 170_000], ['2026-05-10', 187_000], ['2026-08-20', 187_000], ['2027-01-05', 200_000]])
    expect(all.points.map((p) => p.left.map((l) => [l.account.name, l.balance]))).toEqual([[], [], [['Old job', 55_000]], []])
    expect(all.points.flatMap((p) => p.joined)).toEqual([])
    expect(shown(balanceHistory([a, c])).slice(0, 2), 'without the deleted account every earlier total falls: what the saved list is for').toEqual([['2026-03-04', 120_000], ['2026-05-10', 132_000]])
  })

  it('a deletion alone is a point; an account first entered later is named where it joins, never on the first point', () => {
    const later = enter(undefined, 'hsa', 5_000, day(2026, 6, 1))
    const h = balanceHistory([march[0]!, later], [{ ...gone, balances: [{ asOf: day(2026, 3, 3), valueToday: 50_000 }], deletedOn: day(2026, 7, 9) }])
    expect(shown(h)).toEqual([['2026-03-03', 150_000], ['2026-06-01', 155_000], ['2026-07-09', 105_000]])
    expect(h.points.map((p) => p.joined.map((j) => [j.account, j.balance]))).toEqual([[], [[later, 5_000]], []])
  })

  it('an account with money and no day is on no point and comes back as undated; one holding $0, or still owing its balance, does not', () => {
    const undated: EnteredAccount = { id: 'u', ownerIndex: 0, kind: 'hsa', valueToday: 7_000 }
    const h = balanceHistory([march[0]!, undated, { ...undated, id: 'z', valueToday: 0 }, { id: 'o', ownerIndex: 0, kind: 'hsa' }])
    expect(shown(h)).toEqual([['2026-03-02', 100_000]])
    expect(h.undated).toEqual([undated])
    expect(balanceHistory([undated]).points).toEqual([])
  })

  it('each balance is rounded, then summed; a list saved out of order is read in order, and today’s balance is the newest whatever the clock said', () => {
    const cents = (id: string): EnteredAccount => ({ id, ownerIndex: 0, kind: 'hsa', valueToday: 10.4, balanceAsOf: day(2026, 3, 1) })
    expect(shown(balanceHistory([cents('1'), cents('2'), cents('3')]))).toEqual([['2026-03-01', 30]])
    const swapped: EnteredAccount = { id: 's', ownerIndex: 0, kind: 'hsa', valueToday: 3, balanceAsOf: day(2026, 2, 1), pastBalances: [{ asOf: day(2026, 3, 1), valueToday: 2 }, { asOf: day(2026, 1, 1), valueToday: 1 }] }
    expect(shown(balanceHistory([swapped]))).toEqual([['2026-01-01', 1], ['2026-02-01', 3]])
  })
})
