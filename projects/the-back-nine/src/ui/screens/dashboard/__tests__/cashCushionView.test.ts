import { describe, expect, it } from 'vitest'
import { cashOnHand } from '@intake/householdMix'
import { nominalDeflator } from '@intake/priceFrame'
import { workingYearCostFigure } from '@intake/workingYearQuote'
import type { EnteredAccount, LoanRecord } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { cashReturnWords } from '../../../cashReturn'
import { copy, slots } from '../../../copy'
import { accountName } from '../../investment/investmentView'
import { CUSHION_MONTHS, cashCushionView, clampCushionMonths, type CashCushionView } from '../cashCushionView'

const acct = (a: Partial<EnteredAccount> & Pick<EnteredAccount, 'kind'>): EnteredAccount => ({ ownerIndex: 0, ...a }) as EnteredAccount
const exact = (stockPct: number, bondPct: number, cashPct: number) => ({ kind: 'exact', stockPct, bondPct, cashPct }) as const
const YEAR = 2026

/** A retired couple (`buckets`) spending $6,100 a month, with made-up accounts:
 *   a bank account of $18,000;
 *   a brokerage account of $200,000 listing a stock fund ($150,000), a money market fund ($30,000) and cash ($20,000);
 *   a brokerage account of $50,000 entered as 60/30/10, so $5,000 of cash;
 *   a brokerage account of $40,000 that is one stock fund: no cash;
 *   a Roth IRA of $100,000 that is all cash, which B9 never counts. */
const retired: ScenarioDraft = {
  ...DEV_SEEDS.buckets,
  annualSpendingReal: 73_200,
  budget: undefined,
  loans: [],
  enteredAccounts: [
    acct({ id: 'bank', kind: 'brokerage', valueToday: 18_000, holdings: [{ kind: 'cash', valueToday: 18_000 }] }),
    acct({
      id: 'mixed',
      kind: 'brokerage',
      valueToday: 200_000,
      holdings: [{ kind: 'fund', ticker: 'ABALX', valueToday: 150_000 }, { kind: 'fund', ticker: 'VMFXX', valueToday: 30_000 }, { kind: 'cash', valueToday: 20_000 }],
    }),
    acct({ id: 'hand', ownerIndex: 1, kind: 'brokerage', valueToday: 50_000, manualBlend: exact(60, 30, 10) }),
    acct({ id: 'fund', kind: 'brokerage', valueToday: 40_000, ticker: 'ABALX' }),
    acct({ id: 'roth', kind: 'roth-ira', valueToday: 100_000, holdings: [{ kind: 'cash', valueToday: 100_000 }] }),
  ],
  tickerClassifications: {},
}

const loan = (over: Partial<LoanRecord>): LoanRecord => ({ id: 'l', name: 'Car loan', owner: 'both', balance: 20_000, balanceYear: YEAR, balanceMonth: 1, interestRate: 0.05, monthlyPayment: 400, ...over })

const cushion = (d: ScenarioDraft, months: number = CUSHION_MONTHS.start, aged?: number): Extract<CashCushionView, { kind: 'cushion' }> => {
  const v = cashCushionView(d, months, YEAR, aged)
  if (v.kind !== 'cushion') throw new Error(`expected the cushion, got: ${v.words.join(' ')}`)
  return v
}

describe('cashOnHand — the cash a household can reach today', () => {
  it('counts bank accounts and the cash inside taxable accounts, never a fund’s own sliver or a retirement account', () => {
    const { positions, unread } = cashOnHand(retired)
    expect(unread).toEqual([])
    expect(positions.map((p) => [p.accountIndex, Math.round(p.dollars)])).toEqual([
      [0, 18_000],
      // The money market fund and the cash line; ABALX holds a few percent of cash of its own, which is the fund's.
      [1, 50_000],
      [2, 5_000],
    ])
  })

  it('reads a line by its share of the lines, so lines that miss the balance never count more than the account holds', () => {
    const d = { ...retired, enteredAccounts: [acct({ id: 'a', kind: 'brokerage', valueToday: 100_000, holdings: [{ kind: 'fund', ticker: 'ABALX', valueToday: 150_000 }, { kind: 'cash', valueToday: 50_000 }] })] }
    expect(cashOnHand(d).positions).toEqual([{ accountIndex: 0, dollars: 25_000 }])
  })

  it('a one-ticker account is cash only where its ticker is; an account with no balance or no readable mix is never $0', () => {
    const d = {
      ...retired,
      enteredAccounts: [
        acct({ id: 'mm', kind: 'brokerage', valueToday: 12_000, ticker: 'VMFXX' }),
        acct({ id: 'owed', kind: 'brokerage', holdings: [{ kind: 'cash', valueToday: 9_000 }] }),
        acct({ id: 'unread', kind: 'brokerage', valueToday: 30_000, holdings: [{ kind: 'fund', ticker: 'ZZZQX', valueToday: 20_000 }, { kind: 'cash', valueToday: 10_000 }] }),
      ],
    }
    const { positions, unread } = cashOnHand(d)
    // The unread account's cash line is cash B9 can read, so it counts: $10,000 of the lines' $30,000, on $30,000.
    expect(positions).toEqual([{ accountIndex: 0, dollars: 12_000 }, { accountIndex: 2, dollars: 10_000 }])
    expect(unread).toEqual([2])
  })
})

describe('cashCushionView — Dashboard → Cash Cushion', () => {
  it('prints the cash, one month of expenses, the target and the gap, and every sum adds up as printed', () => {
    const v = cushion(retired)
    // $73,000 of cash; $6,100 a month; 3 months is $18,300; $54,700 more.
    expect(v.cash.rows.map((r) => r.figure)).toEqual(['$18,000', '$50,000', '$5,000'])
    expect(v.cash.total).toEqual({ label: copy.cushionTotal, figure: '$73,000' })
    const name = (i: number) => accountName(retired, retired.enteredAccounts[i]!)
    expect(v.cash.rows.map((r) => r.label)).toEqual([name(0)[0]!.toUpperCase() + name(0).slice(1), slots.cushionCashIn(name(1)), slots.cushionCashIn(name(2))])
    expect(v.expenses.rows).toEqual([{ label: copy.profileKindLiving, figure: slots.cushionEachMonth('$6,100') }])
    expect(v.expenses.total.figure).toBe(slots.cushionEachMonth('$6,100'))
    // 73,000 / 6,100 = 11.97: cut to 11.9, never rounded up to 12. Retirement expenses: the lead says what they leave out.
    expect(v.covers).toBe(slots.cushionCovers(11.9, false, true))
    expect(v.gap).toBe(slots.cushionAbove('$54,700', 3, '$18,300'))
    expect(v.short).toBe(false)
    expect(v.bars.map((b) => [b.id, b.figure])).toEqual([['cash', '$73,000'], ['target', '$18,300']])
    expect(v.monthsWords).toBe(slots.cushionMonthsValue(3))
    expect(v.notes).toEqual([
      copy.cushionCountsNote,
      copy.snapshotInvestedAsEntered,
      copy.cushionRetiredNote,
      copy.cushionPlanNoAside,
      slots.cashGrows(cashReturnWords()),
      slots.cushionTargetNote(3),
    ])
    expect(cushion(retired, 3, 2025).notes).toContain(slots.snapshotInvestedAsEnteredIn(2025))
  })

  it('says short in words where the cash is under the target, beside months that never round up to it', () => {
    // 11.97 months of cash against 12: the months print 11.9 and the gap says $200 less.
    const v = cushion(retired, 12)
    expect(v.covers).toBe(slots.cushionCovers(11.9, false, true))
    expect(v.gap).toBe(slots.cushionShort('$200', 12, '$73,200'))
    expect(v.short).toBe(true)
    // Cash that is exactly the target is at it, not short.
    // $7,300 a month for 10 months is the $73,000 of cash.
    const even = cushion({ ...retired, annualSpendingReal: 87_600 }, 10)
    expect(even.gap).toBe(slots.cushionAtTarget(10, '$73,000'))
    expect(even.short).toBe(false)
    expect(even.covers).toBe(slots.cushionCovers(10, false, true))
  })

  it('moving the target moves its bar and the gap, never the cash', () => {
    const at3 = cushion(retired, 3)
    const at12 = cushion(retired, 12)
    expect(at12.bars[0].bar).toBe(at3.bars[0].bar)
    // The scale is 12 months of expenses, $73,200, since that is more than the cash.
    expect(at3.bars[0].bar).toBeCloseTo(73_000 / 73_200, 9)
    expect(at3.bars[1].bar).toBeCloseTo(0.25, 9)
    expect(at12.bars[1].bar).toBeCloseTo(1, 9)
    expect(clampCushionMonths(0)).toBe(1)
    expect(clampCushionMonths(40)).toBe(12)
    expect(clampCushionMonths(Number.NaN)).toBe(CUSHION_MONTHS.start)
    expect(cushion(retired, 40).months).toBe(12)
  })

  it('adds the payments of every loan still charging this year, since the expenses figure leaves loans out', () => {
    const d = { ...retired, loans: [loan({ id: 'car' }), loan({ id: 'old', name: 'Paid off', balance: 1_000, balanceYear: YEAR - 2, monthlyPayment: 500 })] }
    const v = cushion(d)
    // The car loan's $400; the old loan's last payment was two years ago.
    expect(v.expenses.rows).toEqual([
      { label: copy.profileKindLiving, figure: slots.cushionEachMonth('$6,100') },
      { label: copy.cushionLoansLabel, figure: slots.cushionEachMonth('$400') },
    ])
    expect(v.expenses.total.figure).toBe(slots.cushionEachMonth('$6,500'))
    expect(v.gap).toBe(slots.cushionAbove('$53,500', 3, '$19,500'))
    // One that starts later counts from the month it is borrowed, and never where it is paid off in its first year.
    const monthOf = (month: number, over: Partial<LoanRecord> = {}) => cashCushionView({ ...retired, loans: [loan({ balanceMonth: 12, startsThen: true, ...over })] }, 6, YEAR, undefined, { year: YEAR, month })
    const none = cashCushionView({ ...retired, loans: [] }, 6, YEAR, undefined)
    expect(monthOf(3)).toEqual(none)
    expect(JSON.stringify(monthOf(11))).toContain('$400')
    expect(JSON.stringify(monthOf(11, { payoffYear: YEAR }))).not.toContain('$400')
    // A loan paid off early this year: the plan charges what is left at once, and the page names what it leaves out.
    const early = cushion({ ...retired, loans: [loan({ id: 'm', name: 'Mortgage', balance: 150_000, monthlyPayment: 1_800, payoffYear: YEAR })] })
    expect(early.notes).toContain(slots.cushionPayoffLump(YEAR, '$150,000', 'Mortgage'))
    expect(v.notes.some((n) => n.includes('at once'))).toBe(false)
  })

  it('counts a home’s cost typed on its sale in the month, since it left his expenses; one he pays once is named with its price, never counted', () => {
    const car = { id: 'car', name: 'New car', year: YEAR, amount: 40_000 }
    const home = { id: 'h', name: 'Costs of this home', year: YEAR, amount: 24_000, everyYears: 1, throughYear: YEAR + 5, saleId: 's', saleSide: 'before' } as const
    const next = { id: 'n', name: 'Costs of the next home', year: YEAR + 6, amount: 14_000, everyYears: 1, saleId: 's', saleSide: 'after' } as const
    const plain = cushion({ ...retired, loans: [] })
    const v = cushion({ ...retired, loans: [], purchases: [car, home, next] })
    expect(v.expenses.rows).toEqual([...plain.expenses.rows, { label: copy.cushionHomeLabel, figure: slots.cushionEachMonth('$2,000') }])
    expect(v.notes).toContain(slots.cushionPurchase(YEAR, 'New car', '$40,000'))
    expect(v.notes.join(' ')).not.toContain('Costs of')
  })

  it('a purchase that comes every year is in the month, so housing moved out of the expenses card changes nothing (find 30)', () => {
    const base = { ...retired, loans: [], annualSpendingReal: 84_000 }
    const { budget: _lines, ...one } = base
    const home = { id: 'h', name: 'Costs of this home', year: YEAR, amount: 24_000, everyYears: 1, throughYear: YEAR + 5 } as const
    const before = cushion(one)
    const after = cushion({ ...one, annualSpendingReal: 60_000, purchases: [home] })
    expect(before.expenses.total.figure).toBe(slots.cushionEachMonth('$7,000'))
    expect(after.expenses.total).toEqual(before.expenses.total)
    expect([after.covers, after.gap]).toEqual([before.covers, before.gap])
    expect(after.expenses.rows.at(-1)).toEqual({ label: copy.cushionYearlyLabel, figure: slots.cushionEachMonth('$2,000') })
    expect(after.notes.join(' ')).not.toContain('Costs of')
    // Its own yearly change: 24,000 after two rises of 5% is 26,460, or 2,205 a month.
    const later = cashCushionView({ ...one, startCalendarYear: YEAR - 2, purchases: [{ ...home, year: YEAR - 2, growthRate: 0.05 }] }, 3, YEAR, undefined)
    const real = nominalDeflator(YEAR - 2, 2, 0)
    expect(later.kind === 'cushion' && later.expenses.rows.at(-1)!.figure).toBe(slots.cushionEachMonth(`$${Math.round(26_460 / 12 / real).toLocaleString('en-US')}`))
  })

  it('reads Expenses while you work where either of you works, and says what B9 knows of its premiums', () => {
    const working: ScenarioDraft = { ...DEV_SEEDS.date, loans: [], enteredAccounts: retired.enteredAccounts, tickerClassifications: {} }
    const month = Math.round(workingYearCostFigure(working.workingYearCost!) / 12)
    const v = cushion(working)
    expect(v.expenses.rows[0]!.label).toBe(copy.profileWorkingCostName)
    expect(v.expenses.rows[0]!.figure).toBe(slots.cushionEachMonth(`$${month.toLocaleString('en-US')}`))
    // The seed's answer is a yes to a quote: no premiums were entered apart, so B9 does not know, and says so.
    expect(working.workingYearCost!.kind).toBe('confirmed')
    expect(v.notes).toContain(copy.cushionWorkingPremiumsUnknown)
    expect(v.notes).toContain(copy.cushionWorkingTaxOut)
    expect(v.notes).not.toContain(copy.cushionRetiredNote)
    // The lead names no "before": that is Retirement expenses' own.
    expect(v.covers).toBe(slots.cushionCovers(Math.floor((73_000 / month) * 10 + 1e-9) / 10, false, false))
    // The one who stopped has cover of their own: B9 adds its premium, so a month's expenses here leave it out, and say so.
    const own: ScenarioDraft = { ...working, health: { ...working.health, employerPlanCoversRetiredMember: false } }
    expect(cushion(own).notes).toContain(copy.cushionWorkingOwnCoverOut)
    expect(cushion(own).notes).not.toContain(copy.cushionWorkingMedicareOut)
    expect(v.notes).toContain(copy.cushionWorkingMedicareOut)
    // Retired, with a plan that isn't marketplace cover: the note names no one kind.
    const cobra = cushion(DEV_SEEDS.healthcobra).notes
    expect(cobra).toContain(copy.cushionRetiredNoteOtherCover)
    expect(cobra).not.toContain(copy.cushionRetiredNote)
    // Premiums entered apart are inside the figure.
    const apart: ScenarioDraft = { ...working, workingYearCost: { kind: 'entered', amountReal: 90_000, premiumsReal: 12_000 } as ScenarioDraft['workingYearCost'] }
    expect(cushion(apart).notes).toContain(copy.cushionWorkingPremiumsIn)
    expect(cushion(apart).notes).not.toContain(copy.cushionWorkingPremiumsUnknown)
    // Blank: the page names the card and where to enter it, and still says the cash.
    const { workingYearCost: _gone, ...blank } = working
    expect(cashCushionView(blank, 3, YEAR, undefined)).toMatchObject({
      kind: 'words',
      words: [slots.cushionNeedsExpenses(copy.profileWorkingCostName, copy.shellModuleProfile, copy.shellPageExpenses), slots.cushionCashAlone('$73,000', false)],
    })
  })

  it('names what it cannot count, and says so where there is no cash at all', () => {
    const d = {
      ...retired,
      enteredAccounts: [
        acct({ id: 'owed', kind: 'brokerage', holdings: [{ kind: 'cash', valueToday: 9_000 }] }),
        acct({ id: 'unread', ownerIndex: 1, kind: 'brokerage', valueToday: 30_000, holdings: [{ kind: 'fund', ticker: 'ZZZQX', valueToday: 20_000 }, { kind: 'cash', valueToday: 10_000 }] }),
        acct({ id: 'roth', kind: 'roth-ira', valueToday: 100_000, holdings: [{ kind: 'cash', valueToday: 100_000 }] }),
      ],
    }
    const v = cushion(d)
    // The unread account's own cash line counts ($10,000); the lead says it is the cash B9 can see.
    expect(v.cash.rows).toEqual([{ label: slots.cushionCashIn(accountName(d, d.enteredAccounts[1]!)), figure: '$10,000' }])
    expect(v.covers).toBe(slots.cushionCovers(1.6, true, true))
    expect(v.gap).toBe(slots.cushionShort('$8,300', 3, '$18,300'))
    // With nothing seen and an account still to be read, the page never says there is no cash.
    const unseen = cushion({ ...d, enteredAccounts: [d.enteredAccounts[0]!, d.enteredAccounts[2]!] })
    expect(unseen.covers).toBe(copy.cushionNoCashSeen)
    // With every taxable account read, it says so flat.
    expect(cushion({ ...d, enteredAccounts: [d.enteredAccounts[2]!] }).covers).toBe(copy.cushionNoCash)
    expect(v.notes[0]).toBe(slots.balancesOwedLine([accountName(d, d.enteredAccounts[0]!)]))
    expect(v.notes[1]).toBe(slots.cushionUnread([accountName(d, d.enteredAccounts[1]!)], false))
    // Retirement expenses not answered yet.
    const { annualSpendingReal: _gone, ...blank } = retired
    expect(cashCushionView(blank, 3, YEAR, undefined)).toMatchObject({ kind: 'words', words: [slots.cushionNeedsExpenses(copy.profileKindLiving, copy.shellModuleProfile, copy.shellPageExpenses), slots.cushionCashAlone('$73,000', false)] })
  })
})
