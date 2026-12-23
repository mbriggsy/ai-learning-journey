import { describe, expect, it } from 'vitest'
import { singleStockDollars, singleStocksByTicker } from '@intake/householdMix'
import type { EnteredAccount } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { accountName, assetAllocationView } from '../investmentView'
import { STOCK_LIMIT, clampStockLimit, singleStocksView, type SingleStocksView } from '../singleStocksView'

const base: ScenarioDraft = DEV_SEEDS.buckets
const acct = (a: Partial<EnteredAccount> & Pick<EnteredAccount, 'kind'>): EnteredAccount => ({ ownerIndex: 0, ...a }) as EnteredAccount
const exact = (stockPct: number, bondPct: number, cashPct: number) => ({ kind: 'exact', stockPct, bondPct, cashPct }) as const
const stock = { kind: 'simple', choice: 'stocks' } as const

/** Two made-up companies. ZZZQX sits in two accounts: $30,000 of a brokerage account's $100,000 of lines, on a balance
 *  of $400,000, so $120,000 there; and a whole Roth IRA of $80,000. YYYQX is one $3,000 line of a $300,000 account. */
const household: ScenarioDraft = {
  ...base,
  enteredAccounts: [
    acct({
      id: 'a',
      kind: 'brokerage',
      valueToday: 400_000,
      holdings: [{ kind: 'fund', ticker: 'ABALX', valueToday: 50_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 30_000 }, { kind: 'cash', valueToday: 20_000 }],
    }),
    acct({ id: 'b', kind: 'roth-ira', valueToday: 80_000, ticker: 'ZZZQX' }),
    acct({ id: 'c', kind: '401k', valueToday: 300_000, holdings: [{ kind: 'fund', ticker: 'ABALX', valueToday: 297_000 }, { kind: 'fund', ticker: 'YYYQX', valueToday: 3_000 }] }),
    acct({ id: 'd', kind: 'traditional-ira', valueToday: 220_000, manualBlend: exact(60, 40, 0) }),
  ],
  tickerClassifications: { ZZZQX: stock, YYYQX: stock },
}

const stocks = (d: ScenarioDraft, limit: number = STOCK_LIMIT.start, aged?: number): Extract<SingleStocksView, { kind: 'stocks' }> => {
  const v = singleStocksView(d, limit, aged)
  if (v.kind !== 'stocks') throw new Error(`expected the stocks, got: ${v.words.join(' ')}`)
  return v
}

describe('singleStocksByTicker — one stock, summed across accounts', () => {
  it('sums a stock held in two accounts and names both, in the order the plan first holds each stock', () => {
    const held = singleStocksByTicker(household)
    expect(held.map((s) => s.ticker)).toEqual(['ZZZQX', 'YYYQX'])
    expect(held[0]!.dollars).toBeCloseTo(120_000 + 80_000, 6)
    expect(held[0]!.accountIndexes).toEqual([0, 1])
    expect(held[1]!.dollars).toBeCloseTo(3_000, 6)
    // Nothing is counted twice or dropped: the stocks add up to the one total Asset Allocation's line reads.
    expect(held.reduce((s, x) => s + x.dollars, 0)).toBeCloseTo(singleStockDollars(household), 6)
  })
})

describe('singleStocksView — Investment → Single Stocks', () => {
  it('prints each stock once, largest first, with its dollars, its share of every account and the accounts that hold it', () => {
    const v = stocks(household)
    expect(v.rows.map((r) => r.ticker)).toEqual(['ZZZQX', 'YYYQX'])
    const [big, small] = v.rows
    // $200,000 of $1,000,000.
    expect(big).toMatchObject({ figure: '$200,000', percent: 20, share: '20%', over: true, standing: copy.singleStocksOver })
    const names = [0, 1].map((i) => accountName(household, household.enteredAccounts[i]!)).join(', ')
    expect(big!.accounts.join(', ')).toBe(names[0]!.toUpperCase() + names.slice(1))
    // $3,000 of $1,000,000 prints "under 1%", and is under every limit the slider can hold.
    expect(small).toMatchObject({ figure: '$3,000', percent: 0, share: 'under 1%', over: false, standing: copy.singleStocksUnder })
    expect(v.count).toBe(slots.singleStocksCount(1, 5, true))
    expect(v.limitWords).toBe(slots.singleStocksLimitValue(5))
    expect(v.notes).toContain(slots.singleStocksSavings('$1,000,000'))
    expect(v.notes).toContain(copy.snapshotInvestedAsEntered)
    expect(v.notes).toContain(copy.singleStocksPlanNote)
    expect(v.notes).toContain(slots.singleStocksMark(5))
    // The IRA entered as percents holds no ticker: the page says a stock inside it is invisible, first among its notes.
    expect(v.notes[0]).toBe(copy.singleStocksPercentsNote)
    // A company answered as a fund is not listed, so the page says what puts a stock here.
    expect(v.notes).toContain(slots.singleStocksHow(copy.tickerWhatStock, copy.shellPageNetWorth))
    expect(stocks(household, 5, 2026).notes).toContain(slots.snapshotInvestedAsEnteredIn(2026))
  })

  it('agrees with Asset Allocation’s line on what all the single stocks come to', () => {
    const asset = assetAllocationView({ draft: household, scope: 'all', whatIf: { name: '', levers: [] } })
    if (asset.kind === 'words') throw new Error(asset.words.join(' '))
    expect(asset.notes).toContain(slots.assetSingleStocks('$203,000', 20))
    expect(stocks(household).notes).toContain(slots.singleStocksTogether('$203,000', 20))
  })

  it('decides the limit on the share as printed, so one printed share never reads both ways', () => {
    // 4.6% of the savings prints "5%": at a limit of 5% it is named, and at 6% it is not.
    const d: ScenarioDraft = {
      ...base,
      enteredAccounts: [acct({ id: 'a', kind: 'brokerage', valueToday: 46_000, ticker: 'ZZZQX' }), acct({ id: 'b', kind: 'traditional-ira', valueToday: 954_000, manualBlend: exact(60, 40, 0) })],
      tickerClassifications: { ZZZQX: stock },
    }
    expect(stocks(d, 5).rows[0]).toMatchObject({ share: '5%', over: true })
    expect(stocks(d, 5).count).toBe(slots.singleStocksCount(1, 5, true))
    // The bar ends on the limit's line, as the words say: both are drawn from the printed 5%.
    expect(stocks(d, 5).rows[0]!.bar).toBe(stocks(d, 5).limitAt)
    expect(stocks(d, 6).rows[0]).toMatchObject({ share: '5%', over: false })
    // An all-clear beside an account entered as percents says "B9 can see".
    expect(stocks(d, 6).count).toBe(slots.singleStocksCount(0, 6, true))
    expect(stocks(d, 6).count).not.toBe(slots.singleStocksCount(0, 6, false))
    // With every account listed line by line, the all-clear is flat.
    const seen = { ...d, enteredAccounts: [d.enteredAccounts[0]!, acct({ id: 'b', kind: 'traditional-ira', valueToday: 954_000, ticker: 'ABALX' })] }
    expect(stocks(seen, 6).count).toBe(slots.singleStocksCount(0, 6, false))
    // One stock: no "together" line beside its own row.
    expect(stocks(d).notes.some((n) => n.startsWith('All your single stocks'))).toBe(false)
  })

  it('moving the limit moves its mark and the standing, never a bar', () => {
    const at5 = stocks(household, 5)
    const at20 = stocks(household, 20)
    expect(at20.rows.map((r) => r.bar)).toEqual(at5.rows.map((r) => r.bar))
    // The scale runs from 0 to the slider's top (20%) here: the 20% stock fills its track, and the mark sits at the limit.
    expect(at5.rows[0]!.bar).toBeCloseTo(1, 9)
    expect(at5.limitAt).toBeCloseTo(0.25, 9)
    expect(at20.limitAt).toBeCloseTo(1, 9)
    expect(at20.rows[0]!.over).toBe(true)
    // A stock past the slider's top stretches the scale, so its bar still ends inside the track.
    const heavy = { ...household, enteredAccounts: household.enteredAccounts.slice(0, 2) }
    const v = stocks(heavy, 5)
    expect(v.rows[0]!.bar).toBeCloseTo(1, 9)
    // 41.67% prints "42%", and the scale is the printed figure.
    expect(v.rows[0]!.share).toBe('42%')
    expect(v.limitAt).toBeCloseTo(5 / 42, 9)
  })

  it('holds the limit to whole percents from 1 to 20', () => {
    expect(clampStockLimit(0)).toBe(1)
    expect(clampStockLimit(99)).toBe(20)
    expect(clampStockLimit(7.4)).toBe(7)
    expect(clampStockLimit(Number.NaN)).toBe(STOCK_LIMIT.start)
    expect(stocks(household, 99).limit).toBe(20)
  })

  it('names what it cannot count: an account with no balance yet, and an account it cannot read', () => {
    const owing: ScenarioDraft = { ...household, enteredAccounts: [...household.enteredAccounts, acct({ id: 'e', kind: 'roth-ira', ticker: 'ZZZQX' })] }
    const owed = accountName(owing, owing.enteredAccounts[4]!)
    const v = stocks(owing)
    // The account with no balance adds no dollars and is not in the share's bottom: the figures stay those of the rest.
    expect(v.rows[0]).toMatchObject({ figure: '$200,000', share: '20%' })
    expect(v.notes[0]).toBe(slots.balancesOwedLine([owed]))
    // Where every counted balance is $0, the page asks for the missing balance and never says the accounts hold $0.
    const onlyOwed: ScenarioDraft = { ...household, enteredAccounts: [owing.enteredAccounts[4]!] }
    expect(singleStocksView(onlyOwed, 5, undefined)).toEqual({ kind: 'words', words: [slots.singleStocksNeedsBalance([accountName(onlyOwed, onlyOwed.enteredAccounts[0]!)])], notes: [] })
    // A line B9 has no answer for leaves its account unread: the page names the account, never a silent zero.
    const unread: ScenarioDraft = { ...household, tickerClassifications: { ZZZQX: stock } }
    const name = accountName(unread, unread.enteredAccounts[2]!)
    expect(stocks(unread).notes).toContain(slots.singleStocksUnread([name], false))
    expect(stocks(unread).rows.map((r) => r.ticker)).toEqual(['ZZZQX'])
    // An account saved with no mix at all is unread, and nobody entered percents for it.
    const noMix: ScenarioDraft = { ...household, enteredAccounts: [household.enteredAccounts[0]!, acct({ id: 'x', kind: '401k', valueToday: 100_000 })] }
    expect(stocks(noMix).notes).not.toContain(copy.singleStocksPercentsNote)
    expect(stocks(noMix).notes[0]).toBe(slots.singleStocksUnread([accountName(noMix, noMix.enteredAccounts[1]!)], false))
  })

  it('says so in words where there is nothing to list, and still names what it cannot see', () => {
    expect(singleStocksView({ ...base, enteredAccounts: [] }, 5, undefined)).toEqual({ kind: 'words', words: [copy.singleStocksNoAccounts], notes: [] })
    // A fund answered as all stocks is not one company.
    const funds: ScenarioDraft = { ...household, tickerClassifications: { ZZZQX: exact(100, 0, 0), YYYQX: exact(100, 0, 0) } }
    expect(singleStocksView(funds, 5, undefined)).toEqual({
      kind: 'words',
      words: [copy.singleStocksNone, slots.singleStocksHow(copy.tickerWhatStock, copy.shellPageNetWorth)],
      notes: [copy.singleStocksPercentsNote],
    })
    const empty: ScenarioDraft = { ...base, enteredAccounts: [acct({ id: 'a', kind: 'brokerage', valueToday: 0, ticker: 'ZZZQX' })], tickerClassifications: { ZZZQX: stock } }
    expect(singleStocksView(empty, 5, undefined)).toMatchObject({ kind: 'words', words: [copy.singleStocksZero] })
  })
})
