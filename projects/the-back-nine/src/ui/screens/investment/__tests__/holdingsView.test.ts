import { describe, expect, it } from 'vitest'
import { findBlendRow } from '@engine/reference/tickerBlend'
import type { EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { holdingsView, type HoldingRow, type HoldingsView } from '../holdingsView'
import { accountName } from '../investmentView'

const base: ScenarioDraft = DEV_SEEDS.buckets
const acct = (a: Partial<EnteredAccount> & Pick<EnteredAccount, 'kind'>): EnteredAccount => ({ ownerIndex: 0, ...a }) as EnteredAccount
const exact = (stockPct: number, bondPct: number, cashPct: number) => ({ kind: 'exact', stockPct, bondPct, cashPct }) as const
const VTI = findBlendRow('VTI')!.name

/** Made-up accounts, one of each shape. ZZZQX is a made-up company, YYYQX a made-up fund the household gave a mix for. */
const household: ScenarioDraft = {
  ...base,
  enteredAccounts: [
    // Every line has its own cost: $120,000 + $70,000 + the cash's $40,000 is the account's $230,000.
    acct({
      id: 'own',
      kind: 'brokerage',
      valueToday: 300_000,
      basis: 230_000,
      holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 200_000, basis: 120_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 60_000, basis: 70_000 }, { kind: 'cash', valueToday: 40_000 }],
    }),
    // One cost for the whole account, $60,000: one line has its own, the other has none.
    acct({
      id: 'whole',
      ownerIndex: 1,
      kind: 'brokerage',
      valueToday: 100_000,
      basis: 60_000,
      holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 80_000 }, { kind: 'fund', ticker: 'YYYQX', valueToday: 20_000, basis: 5_000 }],
    }),
    acct({ id: 'roth', kind: 'roth-ira', valueToday: 80_000, ticker: 'VTI' }),
    acct({ id: 'hand', kind: '401k', valueToday: 220_000, manualBlend: exact(60, 40, 0) }),
  ],
  tickerClassifications: { ZZZQX: { kind: 'simple', choice: 'stocks' }, YYYQX: exact(70, 30, 0) },
}

const table = (d: ScenarioDraft, aged?: number): Extract<HoldingsView, { kind: 'table' }> => {
  const v = holdingsView(d, aged)
  if (v.kind !== 'table') throw new Error(`expected the table, got: ${v.words.join(' ')}`)
  return v
}
const cells = (r: HoldingRow) => [r.holding, r.detail, r.balance, r.cost, r.gain]
const name = (d: ScenarioDraft, i: number) => accountName(d, d.enteredAccounts[i]!)

describe('holdingsView — Investment → Holdings', () => {
  it('gives every account its rows, with a cost basis and a gain or loss only where a cost basis was entered', () => {
    const v = table(household)
    expect(v.rows.map(cells)).toEqual([
      ['VTI', VTI, '$200,000', '$120,000', slots.holdingsTableGain('$80,000')],
      ['ZZZQX', copy.tickerWhatStock, '$60,000', '$70,000', slots.holdingsTableLoss('$10,000')],
      // A cash line's cost is its dollars.
      [copy.holdingsTableCash, '', '$40,000', '$40,000', copy.holdingsTableNoGain],
      // The account holds one cost for all of it: the line with none shows none, and the cost is never spread.
      ['VTI', VTI, '$80,000', '', ''],
      ['YYYQX', copy.holdingsTableYourMix, '$20,000', '$5,000', slots.holdingsTableGain('$15,000')],
      // A Roth IRA and a 401(k) take no cost basis.
      ['VTI', VTI, '$80,000', '', ''],
      [copy.holdingsTableByPercents, slots.holdingsTableMix(60, 40, 0), '$220,000', '', ''],
    ])
    const own = name(household, 0)
    expect(v.rows[0]!.account).toBe(own[0]!.toUpperCase() + own.slice(1))
    // Every account's balance is in the total: $300,000 + $100,000 + $80,000 + $220,000.
    expect(v.total).toBe('$700,000')
    expect(v.notes).toEqual([
      // The taxable accounts by the cost the run taxes by: $400,000 against $230,000 + $60,000.
      slots.holdingsTableTaxable('$400,000', '$290,000', slots.holdingsTableGain('$110,000')),
      slots.holdingsTableWholeAccount(name(household, 1), '$60,000', slots.holdingsTableGain('$40,000')),
      copy.holdingsTableNoCostNote,
      copy.snapshotInvestedAsEntered,
    ])
    expect(table(household, 2025).notes).toContain(slots.snapshotInvestedAsEnteredIn(2025))
  })

  it('says a cost basis is not answered yet where a taxable account has none, and sums no gain past it', () => {
    const d: ScenarioDraft = {
      ...household,
      enteredAccounts: [
        household.enteredAccounts[0]!,
        acct({ id: 'one', kind: 'brokerage', valueToday: 50_000, ticker: 'VTI' }),
        acct({ id: 'lines', ownerIndex: 1, kind: 'brokerage', valueToday: 30_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 20_000 }, { kind: 'cash', valueToday: 10_000 }] }),
      ],
    }
    const v = table(d)
    expect(v.rows.slice(3).map(cells)).toEqual([
      ['VTI', VTI, '$50,000', copy.profileNotAnswered, ''],
      ['VTI', VTI, '$20,000', copy.profileNotAnswered, ''],
      [copy.holdingsTableCash, '', '$10,000', '$10,000', copy.holdingsTableNoGain],
    ])
    expect(v.notes).toEqual([slots.holdingsTableCostOwed([name(d, 1), name(d, 2)]), copy.snapshotInvestedAsEntered])
  })

  it('shows a line by its share of the balance, with no cost, where an older file’s lines miss the balance', () => {
    // Lines of $100,000 on a balance of $400,000: each line is its share of the $400,000, and its cost was never that share's.
    const d: ScenarioDraft = {
      ...household,
      enteredAccounts: [acct({ id: 'old', kind: 'brokerage', valueToday: 400_000, basis: 90_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 70_000, basis: 60_000 }, { kind: 'cash', valueToday: 30_000 }] })],
    }
    const v = table(d)
    expect(v.rows.map(cells)).toEqual([
      ['VTI', VTI, '$280,000', '', ''],
      [copy.holdingsTableCash, '', '$120,000', '', ''],
    ])
    expect(v.total).toBe('$400,000')
    expect(v.notes).toEqual([
      slots.holdingsTableTaxable('$400,000', '$90,000', slots.holdingsTableGain('$310,000')),
      slots.holdingsTableScaled([name(d, 0)], false),
      copy.snapshotInvestedAsEntered,
    ])
  })

  it('keeps an account with no balance, an unanswered ticker and an account with no mix in the table, each saying so', () => {
    const d: ScenarioDraft = {
      ...household,
      enteredAccounts: [
        acct({ id: 'owed', kind: 'roth-ira', ticker: 'VTI' }),
        acct({ id: 'unknown', kind: 'roth-ira', valueToday: 10_000, ticker: 'QQQZX' }),
        acct({ id: 'none', kind: 'hsa', valueToday: 5_000 }),
      ],
    }
    const v = table(d)
    expect(v.rows.map(cells)).toEqual([
      [copy.profileNotAnswered, '', copy.profileNotAnswered, '', ''],
      ['QQQZX', copy.holdingsTableUnknown, '$10,000', '', ''],
      [copy.profileNotAnswered, '', '$5,000', '', ''],
    ])
    expect(v.total).toBe('$15,000')
    expect(holdingsView({ ...base, enteredAccounts: [] }, undefined)).toEqual({ kind: 'words', words: [copy.holdingsTableNoAccounts] })
  })
})
