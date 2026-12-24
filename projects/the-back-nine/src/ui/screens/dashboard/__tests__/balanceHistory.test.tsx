// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { createRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { forgetDeletedAccount } from '../../profile/drawers/accountFields'
import { BalanceSheet } from '../BalanceSheet'
import { balanceSheetView, type BalanceHistoryView, type BalanceTab } from '../balanceSheetView'

/** Balance Sheet's History tab: the composer's words and figures, and the page around them (the chart's own options are
 *  `historyOptions.test.ts`'s). */
vi.mock('@viz/charts/HistoryLine', () => ({ HistoryLine: () => <div data-testid="history-line" /> }))
vi.mock('@viz/charts/KindBars', () => ({ KindBars: () => <div /> }))
afterEach(cleanup)

const day = (y: number, m: number, d: number): number => Date.UTC(y, m - 1, d) / 86_400_000
const with_ = (over: Partial<ScenarioDraft>): ScenarioDraft => ({ ...DEV_SEEDS.buckets, ...over })
const BANK = { id: 'a', ownerIndex: 0, kind: 'brokerage', name: 'Joint', valueToday: 120_000, balanceAsOf: day(2026, 5, 9), pastBalances: [{ asOf: day(2026, 3, 2), valueToday: 125_000 }] } as const
const ROTH = { id: 'r', ownerIndex: 0, kind: 'roth-ira', name: 'My Roth', valueToday: 40_000, balanceAsOf: day(2026, 5, 10) } as const
const GONE = { name: 'Old job', kind: '401k', deletedOn: day(2026, 6, 4), balances: [{ asOf: day(2026, 3, 3), valueToday: 88_000 }] } as const
const THREE = with_({ enteredAccounts: [BANK, ROTH], deletedAccounts: [GONE] })
const points = (v: BalanceHistoryView) => {
  if (v.kind !== 'points') throw new Error('expected points')
  return v
}
const historyOf = (d: ScenarioDraft, readOnly = false) => balanceSheetView(d, undefined, readOnly).history

describe('History: the words and figures', () => {
  it('several points: newest first, each with its change signed, and the account that joined or left named under it', () => {
    const v = points(historyOf(THREE))
    expect(v.only).toBeNull()
    // March: 125,000 + 88,000. May: 120,000 + 40,000 + 88,000. June: the 401(k) gone.
    expect(v.rows.map((r) => [r.day, r.total, r.change, r.notes])).toEqual([
      ['June 4, 2026', '$160,000', '\u2212$88,000', ['Deleted Old job, which held $88,000']],
      ['May 10, 2026', '$248,000', '+$35,000', ['First counted here: My Roth, $40,000']],
      ['March 3, 2026', '$213,000', copy.balanceHistoryFirst, []],
    ])
    expect(v.chart!.points.map((p) => [p.total, p.month])).toEqual([[213_000, 'Mar 2026'], [248_000, 'May 2026'], [160_000, 'Jun 2026']])
    expect(v.chart!.ticks[0]!.dollars).toBe(0)
    expect(v.notes).toEqual([copy.balanceHistoryKeeps, copy.balanceHistoryChange, copy.balanceHistoryDollars, copy.balanceHistoryLeavesOut])
    expect(v.deleted).toEqual([{ index: 0, name: 'Old job', meta: 'Pre-tax. Deleted June 4, 2026. It last held $88,000.' }])
    // The newest total is the Current tab's.
    const sheet = balanceSheetView(THREE, undefined, false)
    expect(sheet.kind === 'kinds' && sheet.headline).toBe(slots.balanceSheetTotal('$160,000'))
    expect(JSON.stringify(v)).not.toMatch(/net worth/i)
  })

  it('no dated balance, one point, and every total at $0', () => {
    expect(historyOf(DEV_SEEDS.buckets)).toEqual({ kind: 'none', words: copy.balanceHistoryNone })
    const one = points(historyOf(with_({ enteredAccounts: [ROTH] })))
    expect(one).toMatchObject({ chart: null, rows: [], only: slots.balanceHistoryOnly('May 10, 2026', '$40,000', true) })
    expect(one.notes).not.toContain(copy.balanceHistoryChange)
    const zero = points(historyOf(with_({ enteredAccounts: [{ ...BANK, valueToday: 0, pastBalances: [{ asOf: day(2026, 3, 2), valueToday: 0 }] }] })))
    expect(zero.chart).toBeNull()
    expect(zero.rows.map((r) => r.change)).toEqual([copy.balanceHistoryNoChange, copy.balanceHistoryFirst])
  })

  it('an account owing its balance is named, never $0; one with money and no date is named too', () => {
    const { valueToday: _v, balanceAsOf: _b, ...owing } = ROTH
    expect(points(historyOf(with_({ enteredAccounts: [BANK, owing] }))).notes).toContain(slots.balancesOwedLine(['My Roth']))
    const { balanceAsOf: _d, ...undated } = ROTH
    expect(points(historyOf(with_({ enteredAccounts: [BANK, undated] }))).notes[0]).toBe(slots.balanceHistoryUndated(['My Roth']))
    // With one point, the sentence never calls a part of his accounts "your accounts".
    const { pastBalances: _p, ...once } = BANK
    expect(points(historyOf(with_({ enteredAccounts: [once, undated] }))).only).toBe(slots.balanceHistoryOnly('May 9, 2026', '$120,000', false))
    // A balance he cleared: the account still counts at the one before, and the page says so.
    expect(points(historyOf(with_({ enteredAccounts: [BANK, { ...owing, pastBalances: [{ asOf: day(2026, 3, 2), valueToday: 5 }] }] }))).notes[0]).toBe(slots.balanceHistoryCleared(['My Roth']))
  })
})

describe('History: the page', () => {
  const page = (d: ScenarioDraft, tab: BalanceTab, readOnly = false) => {
    const onForget = vi.fn()
    const onTab = vi.fn()
    render(
      <BalanceSheet headingRef={createRef()} view={balanceSheetView(d, undefined, readOnly)} tab={tab} onTab={onTab} detailsOpen={false} onDetailsOpen={() => {}} accounts={{ href: '#', onOpen: () => {} }} onForget={onForget} />,
    )
    return { onForget, onTab }
  }

  it('the chart, the table, and a Delete that asks first, with the safe choice focused', async () => {
    const { onForget } = page(THREE, 'history')
    expect(await screen.findByTestId('history-line')).toBeInTheDocument()
    expect(within(screen.getByRole('table', { name: copy.balanceHistoryTableTitle })).getAllByRole('row')).toHaveLength(4)
    const ask = () => fireEvent.click(screen.getByRole('button', { name: slots.balanceHistoryForget('Old job') }))
    ask()
    expect(screen.getByRole('alert')).toHaveTextContent(slots.balanceHistoryForgetAsk('Old job'))
    expect(screen.getByRole('button', { name: copy.planListDeleteStay })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: copy.planListDeleteStay }))
    expect(onForget).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: slots.balanceHistoryForget('Old job') })).toHaveFocus()
    ask()
    fireEvent.click(screen.getByRole('button', { name: copy.planListDeleteGo }))
    expect(onForget).toHaveBeenCalledExactlyOnceWith(0)
  })

  it('after a Delete focus lands on the tab’s title, or on the page’s where the tab went with the last account', () => {
    for (const [accounts, name] of [[[BANK], copy.balanceHistoryTitle], [[], copy.shellPageBalanceSheet]] as const) {
      const Live = () => {
        const [d, setD] = useState(with_({ enteredAccounts: accounts, deletedAccounts: [GONE] }))
        const [heading] = useState(() => createRef<HTMLHeadingElement>())
        return <BalanceSheet headingRef={heading} view={balanceSheetView(d, undefined, false)} tab="history" onTab={() => {}} detailsOpen={false} onDetailsOpen={() => {}} accounts={{ href: '#', onOpen: () => {} }} onForget={(i) => setD((x) => forgetDeletedAccount(x, i))} />
      }
      render(<Live />)
      fireEvent.click(screen.getByRole('button', { name: slots.balanceHistoryForget('Old job') }))
      fireEvent.click(screen.getByRole('button', { name: copy.planListDeleteGo }))
      expect(screen.getByRole('heading', { name })).toHaveFocus()
      cleanup()
    }
  })

  it('a read-only tab lists the deleted account and offers no Delete', () => {
    page(THREE, 'history', true)
    expect(screen.getByText('Old job')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: slots.balanceHistoryForget('Old job') })).toBeNull()
  })

  it('with every account deleted the page keeps History in reach; the held Details tab falls back to Current', () => {
    const empty = with_({ enteredAccounts: [], deletedAccounts: [GONE] })
    page(empty, 'details')
    expect(screen.getAllByRole('tab').map((t) => [t.textContent, t.getAttribute('aria-selected')])).toEqual([[copy.balanceSheetTabCurrent, 'true'], [copy.balanceSheetTabHistory, 'false']])
    expect(screen.getByText(copy.profileNetWorthNoAccountsReadOnly)).toBeInTheDocument()
    cleanup()
    page(empty, 'history')
    expect(screen.getByText('Old job')).toBeInTheDocument()
    cleanup()
    page(with_({ enteredAccounts: [] }), 'history')
    expect(screen.queryByRole('tab')).toBeNull()
  })
})
