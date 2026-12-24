/**
 * The stable-id mints (schema version 6; the workbench plan's U9): the deterministic open-time mint
 * (`withMissingIds`) and the random Add mint (`freshStableId` over `idsInUse`, which counts the one-time items'
 * ids too since the one-time what-if plan's U7). Every plan here is made up.
 */
import { describe, expect, it } from 'vitest'
import type { BudgetLineItem, EnteredAccount, KeptWhatIfV6, OneTimeGift, OneTimeHomeSale } from '../model'
import { freshStableId, idsInUse, withMissingIds, type IdBearingPlan } from '../stableIds'

const ira: EnteredAccount = { ownerIndex: 0, kind: 'traditional-ira', valueToday: 500_000, manualBlend: { kind: 'simple', choice: 'stocks' } }
const roth: EnteredAccount = { ownerIndex: 1, kind: 'roth-ira', valueToday: 100_000, manualBlend: { kind: 'simple', choice: 'bonds' } }
const food: BudgetLineItem = { category: 'food', label: '', annualAmountReal: 12_000, tier: 'essentials', startYear: 0 }
const estate: OneTimeGift = { id: 'gift-estate', kind: 'gift', name: 'Aunt Jo’s estate', year: 2030, amountReal: 250_000 }
const sale: OneTimeHomeSale = { id: 'sale-house', kind: 'homeSale', name: 'Selling the house', year: 2032, amountReal: 300_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true }

/** Bytes that spell a chosen 24-hex id, then a second one — a fake entropy source for the collision arm. */
function scriptedBytes(...ids: string[]): (n: number) => Uint8Array {
  let next = 0
  return (n) => {
    const hex = ids[next++]!
    expect(hex).toHaveLength(n * 2)
    return Uint8Array.from(hex.match(/../g)!, (h) => parseInt(h, 16))
  }
}

describe('withMissingIds — the open-time mint (deterministic)', () => {
  it('gives each account and line missing an id its kind-and-position id, and two opens of one plan mint the same ids', () => {
    const plan: IdBearingPlan = { enteredAccounts: [ira, roth], budget: [food, food] }
    const once = withMissingIds(plan)
    expect(once.enteredAccounts.map((a) => a.id)).toEqual(['account-0', 'account-1'])
    // Two lines with identical facts still get distinct ids.
    expect(once.budget!.map((l) => l.id)).toEqual(['line-0', 'line-1'])
    expect(withMissingIds(plan)).toEqual(once)
    // The id leads each entry's keys; every other key is the entry's own.
    expect(Object.keys(once.enteredAccounts[0]!)[0]).toBe('id')
    expect({ ...once.enteredAccounts[0]!, id: undefined }).toEqual({ ...ira, id: undefined })
  })

  it('keeps every id already present, and returns the SAME object when nothing is missing (a version-6 plan opens unchanged)', () => {
    const withIds: IdBearingPlan = { enteredAccounts: [{ id: 'a1', ...ira }], budget: [{ id: 'l1', ...food }] }
    expect(withMissingIds(withIds)).toBe(withIds)
    const mixed = withMissingIds({ enteredAccounts: [{ id: 'kept', ...ira }, roth] })
    expect(mixed.enteredAccounts.map((a) => a.id)).toEqual(['kept', 'account-1'])
  })

  it('never mints an id the plan already holds or names: a position id a surviving entry kept moves to the first free suffix', () => {
    // Opened once ([ira, roth] → account-0, account-1), the first account deleted, a new one added by a path that
    // minted no id: at the next open the new account sits at position 1, whose plain id the survivor holds.
    const reopened = withMissingIds({ enteredAccounts: [{ id: 'account-1', ...roth }, ira] })
    expect(reopened.enteredAccounts.map((a) => a.id)).toEqual(['account-1', 'account-1-2'])
    // A kept what-if naming an id counts as holding it.
    const named = withMissingIds({
      enteredAccounts: [ira],
      keptWhatIfs: [{ id: 'w', name: 'n', levers: [{ kind: 'deposits', accountId: 'account-0', annualContribution: 1 }] }],
    })
    expect(named.enteredAccounts[0]!.id).toBe('account-0-2')
  })

  it('adds no budget key to a plan without one, and drops an `id: undefined` key rather than spreading it over the new id', () => {
    const noBudget = withMissingIds({ enteredAccounts: [ira] })
    expect('budget' in noBudget).toBe(false)
    const undefinedId = withMissingIds({ enteredAccounts: [{ ...ira, id: undefined }] })
    expect(undefinedId.enteredAccounts[0]!.id).toBe('account-0')
  })
})

describe('freshStableId and idsInUse — the Add mint (random)', () => {
  it('idsInUse holds every account, line and kept what-if id, and every id a lever names', () => {
    const kept: KeptWhatIfV6 = {
      id: 'wi',
      name: 'Try',
      levers: [
        { kind: 'deposits', accountId: 'acct-gone', annualContribution: 5_000 },
        { kind: 'spending', op: 'remove', lineId: 'line-gone' },
        { kind: 'spending', op: 'add', line: { id: 'line-new', ...food } },
        { kind: 'stop-year', calendarYear: 2030 },
      ],
    }
    const plan: IdBearingPlan = { enteredAccounts: [{ id: 'acct-1', ...ira }, roth], budget: [{ id: 'line-1', ...food }], keptWhatIfs: [kept] }
    expect([...idsInUse(plan)].sort()).toEqual(['acct-1', 'acct-gone', 'line-1', 'line-gone', 'line-new', 'wi'])
  })

  it('idsInUse holds an income’s id, and the id of each income and account a kept what-if adds', () => {
    const pension = { ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0 } as const
    const levers = [
      { kind: 'new-income', stream: { ...pension, id: 'income-new' } },
      { kind: 'new-account', account: { ...ira, id: 'acct-new', valueToday: 0, manualBlend: { kind: 'simple', choice: 'stocks' } } },
    ] as const
    const plan: IdBearingPlan = { enteredAccounts: [], incomeStreams: [{ ...pension, id: 'income-1' }, pension], keptWhatIfs: [{ id: 'wi', name: 'Try', levers }] }
    expect([...idsInUse(plan)].sort()).toEqual(['acct-new', 'income-1', 'income-new', 'wi'])
  })

  it('idsInUse holds the loan a kept what-if changes, gone from the plan or not, and the one it adds', () => {
    const levers = [
      { kind: 'loan', loanId: 'loan-gone', monthlyPayment: 700 },
      { kind: 'new-loan', loan: { id: 'loan-new', name: 'Boat', owner: 'both', balance: 25_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 483.32 } },
    ] as const
    expect([...idsInUse({ enteredAccounts: [], keptWhatIfs: [{ id: 'wi', name: 'Try', levers }] })].sort()).toEqual(['loan-gone', 'loan-new', 'wi'])
  })

  it('idsInUse holds the line a past category belongs to, deleted or not: a new line never takes over its past', () => {
    const pastSpending = { categories: [{ n: 1, name: 'Groceries', lineId: 'line-0' }, { n: 2, name: 'Lawn care' }], months: [] }
    expect([...idsInUse({ enteredAccounts: [], pastSpending })]).toEqual(['line-0'])
    expect(withMissingIds({ enteredAccounts: [], budget: [food], pastSpending }).budget!.map((l) => l.id)).toEqual(['line-0-2'])
  })

  it('idsInUse holds the purchase a kept what-if adds', () => {
    const levers = [{ kind: 'new-purchase', purchase: { id: 'purchase-new', name: 'Boat', year: 2030, amount: 25_000 } }] as const
    expect([...idsInUse({ enteredAccounts: [], keptWhatIfs: [{ id: 'wi', name: 'Try', levers }] })].sort()).toEqual(['purchase-new', 'wi'])
  })

  // The one-time what-if plan's U7 (KTD8): the one-time items' ids are counted in the primitive, so no drawer adds them by hand.
  it('idsInUse holds each one-time item’s id, a gift’s and a home sale’s', () => {
    const plan: IdBearingPlan = { enteredAccounts: [{ id: 'acct-1', ...ira }], oneTimeInflows: [estate, sale] }
    expect([...idsInUse(plan)].sort()).toEqual(['acct-1', 'gift-estate', 'sale-house'])
  })

  it('a fresh id minted against idsInUse never equals a live one-time item’s id: a draw that collides is drawn again', () => {
    const live = 'cc'.repeat(12)
    const free = 'dd'.repeat(12)
    const plan: IdBearingPlan = { enteredAccounts: [ira], oneTimeInflows: [{ ...estate, id: live }] }
    // MUTANT: drop the one-time loop from idsInUse: the first draw, the live item's id, comes back and this reds.
    expect(freshStableId(idsInUse(plan), scriptedBytes(live, free))).toBe(free)
  })

  // The one-time what-if plan's U3 (KTD8): `LEVER_IDS` names a one-time lever's item, so an item deleted while a kept
  // lever names it still holds its id, and no Add can hand it to a new item the lever would then quietly point at.
  it('after an item a kept lever names is deleted, a fresh id minted against idsInUse never equals that item’s id', () => {
    const gone = 'ee'.repeat(12)
    const free = 'ff'.repeat(12)
    const kept: KeptWhatIfV6 = { id: 'wi', name: 'No estate', levers: [{ kind: 'one-time-inflow', itemId: gone, op: 'leave-out' }] }
    const afterDelete: IdBearingPlan = { enteredAccounts: [ira], keptWhatIfs: [kept] }
    expect(idsInUse(afterDelete).has(gone)).toBe(true)
    // MUTANT: `'one-time-inflow': () => []` in LEVER_IDS: the first draw, the deleted item's id, comes back and this reds.
    expect(freshStableId(idsInUse(afterDelete), scriptedBytes(gone, free))).toBe(free)
    const moved: KeptWhatIfV6 = { ...kept, levers: [{ kind: 'one-time-inflow', itemId: gone, op: 'move', year: 2031 }] }
    expect(idsInUse({ ...afterDelete, keptWhatIfs: [moved] }).has(gone), 'a move names its item too').toBe(true)
  })

  it('a fresh id is 24 hex characters from the platform CSPRNG, and two draws differ', () => {
    const a = freshStableId(new Set())
    const b = freshStableId(new Set())
    expect(a).toMatch(/^[0-9a-f]{24}$/)
    expect(b).not.toBe(a)
  })

  it('never returns an id already taken: it draws again', () => {
    const taken = 'aa'.repeat(12)
    const free = 'bb'.repeat(12)
    expect(freshStableId(new Set([taken]), scriptedBytes(taken, free))).toBe(free)
  })

  it('after a delete followed by an Add, every id in the plan is still unique', () => {
    const opened = withMissingIds({ enteredAccounts: [ira, roth, ira] })
    const afterDelete = { enteredAccounts: opened.enteredAccounts.filter((_, i) => i !== 0) }
    const added = { enteredAccounts: [...afterDelete.enteredAccounts, { id: freshStableId(idsInUse(afterDelete)), ...ira }] }
    const ids = added.enteredAccounts.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
