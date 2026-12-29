/**
 * The two homes' yearly costs typed on a home sale, and the loans it pays off, through every change to the sale. Every
 * figure here is counted by hand from the typed ones: 24,000 through the year of the sale, 14,000 from the year after.
 */
import { describe, expect, it } from 'vitest'
import { medicareCostTrend } from '@engine/constants'
import { summarize } from '@engine/confidence'
import { runEngine } from '@engine/engineProtocol'
import { simulate } from '@engine/simulate'
import type { LoanRecord, OneTimeHomeSale, PurchaseRecord, WhatIfLeverV6 } from '@shared/model'
import { idsInUse } from '@shared/stableIds'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy } from '@ui/copy'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildSale, deleteOneTime, homeSaleReadBackLines, oneTimeContext, saleDeleteNote } from '@ui/screens/profile/drawers/oneTimeFields'
import { buildPurchase, purchaseFormFrom } from '@ui/screens/profile/drawers/purchaseFields'
import { buildSpineParams } from '../intakeMap'
import { homeSaleFormFrom, type HomeSaleForm } from '../oneTimeInflow'
import { linkedSaleIndex, saleCostsOf, salePaidLoans } from '../saleCosts'
import { applyBundle, loansUnder } from '../whatIf'

const Y = 2026
const SALE: OneTimeHomeSale = { id: 'sale', kind: 'homeSale', name: 'Selling the house', year: 2031, amountReal: 300_000, soldForReal: 700_000, nextHomeReal: 400_000, paidDollars: 300_000, mainHome: true }
const { oneTimeInflows: _none, ...RETIRED } = DEV_SEEDS.homesale
const PLAN: ScenarioDraft = { ...RETIRED, oneTimeInflows: [SALE] }
/** The textbook loan: $300,000 at 6% over 30 years, read in January 2026; its payments alone end in December 2055. */
const loan = (over: Partial<LoanRecord> = {}): LoanRecord => ({ id: 'loan', name: 'Mortgage', owner: 'both', balance: 300_000, balanceYear: Y, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 1_798.65, payoffYear: 2031, ...over })

const save = (d: ScenarioDraft, edit: Partial<HomeSaleForm>): ScenarioDraft => {
  const sale = d.oneTimeInflows![0] as OneTimeHomeSale
  const out = buildSale(d, 0, { ...homeSaleFormFrom(sale, saleCostsOf(d, sale.id)), ...edit }, oneTimeContext(d, undefined), sale.id)
  if (!out.ok) throw new Error(JSON.stringify(out.fields))
  return out.draft
}
const COSTED = save(PLAN, { costBeforeReal: 24_000, costAfterReal: 14_000 })
const charged = (d: ScenarioDraft, years = 15): readonly number[] => (buildSpineParams(d)!.purchasesReal ?? []).slice(0, years)
const through = (last: number, years = 15): number[] => Array.from({ length: years }, (_, t) => (Y + t <= last ? 24_000 : 14_000))
const what = (d: ScenarioDraft, ...bundle: WhatIfLeverV6[]): ScenarioDraft => {
  const out = applyBundle(d, bundle, Y)
  if (!out.ok) throw new Error(JSON.stringify(out.refusal))
  return out.draft
}
const OUT: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: 'sale', op: 'leave-out' }
const move = (year: number, itemId = 'sale'): WhatIfLeverV6 => ({ kind: 'one-time-inflow', itemId, op: 'move', year })

describe('typed in the sale’s drawer', () => {
  it('left blank, the plan and its run are what they were, key for key', () => {
    expect(save(PLAN, {})).toBe(PLAN)
    expect(save(PLAN, { soldForReal: 710_000 })).toEqual({ ...PLAN, oneTimeInflows: [{ ...SALE, soldForReal: 710_000 }] })
    expect('purchasesReal' in buildSpineParams(PLAN)!).toBe(false)
  })

  it('saves two yearly purchases that name the sale; the run charges this home through the sale year, the next from the year after', () => {
    expect(COSTED.purchases!.map(({ id: _id, ...p }) => p)).toEqual([
      { name: 'Costs of this home', year: Y, amount: 24_000, everyYears: 1, throughYear: 2031, saleId: 'sale', saleSide: 'before' },
      { name: 'Costs of the next home', year: 2032, amount: 14_000, everyYears: 1, saleId: 'sale', saleSide: 'after' },
    ])
    expect(new Set([...COSTED.purchases!.map((p) => p.id), 'sale']).size, 'three ids').toBe(3)
    expect(charged(COSTED)).toEqual(through(2031))
    expect('oneOffPurchasesReal' in buildSpineParams(COSTED)!).toBe(false)
  })

  it('an edit to one box alone saves, and keeps both records; an untouched Save writes nothing', () => {
    expect(save(COSTED, {})).toBe(COSTED)
    const edited = save(COSTED, { costAfterReal: 30_000 })
    expect(edited.purchases).toEqual([COSTED.purchases![0], { ...COSTED.purchases![1]!, amount: 30_000 }])
  })

  it('a side typed as $0 has no record and reopens as 0, so the next Save is not refused; both cleared take both out', () => {
    const none = save(PLAN, { costBeforeReal: 24_000, costAfterReal: 0 })
    expect(none.purchases!.map((p) => p.saleSide)).toEqual(['before'])
    expect(saleCostsOf(none, 'sale')).toEqual({ before: 24_000, after: 0 })
    expect(save(none, { soldForReal: 720_000 }).purchases).toEqual(none.purchases)
    expect('purchases' in save(COSTED, { costBeforeReal: undefined, costAfterReal: undefined })).toBe(false)
  })

  it('one box beside a blank is refused under the blank one', () => {
    const form = { ...homeSaleFormFrom(SALE), costBeforeReal: 24_000 }
    const out = buildSale(PLAN, 0, form, oneTimeContext(PLAN, undefined), 'sale')
    expect(out.ok ? null : Object.keys(out.fields)).toEqual(['costAfterReal'])
  })

  it('sold in the plan’s first year, this home’s one year is still no one-off, so Guardrails’ share keeps it', () => {
    const first = save({ ...PLAN, oneTimeInflows: [{ ...SALE, year: Y }] }, { arrivedBySave: false, costBeforeReal: 24_000, costAfterReal: 14_000 })
    expect(charged(first, 3)).toEqual([24_000, 14_000, 14_000])
    expect('oneOffPurchasesReal' in buildSpineParams(first)!).toBe(false)
  })
})

describe('two sales that both hold housing costs', () => {
  it('each drawer says the home between them can be counted twice; one alone says nothing of it', () => {
    const condo: OneTimeHomeSale = { ...SALE, id: 'condo', name: 'Selling the condo', year: 2040 }
    const form = { ...homeSaleFormFrom(condo), costBeforeReal: 14_000, costAfterReal: 30_000 }
    const said = (d: ScenarioDraft) => homeSaleReadBackLines(d, form, oneTimeContext(d, undefined), 'condo').housing.includes(copy.homeSaleCostsTwice)
    expect([said(COSTED), said(PLAN)]).toEqual([true, false])
  })
})

describe('a new sale after one was deleted', () => {
  it('this home’s cost left by the first is said beside the second’s boxes, so it is counted once', () => {
    const left = deleteOneTime(COSTED, 0)
    const form = { ...homeSaleFormFrom(SALE), costBeforeReal: 24_000, costAfterReal: 14_000 }
    const said = (d: ScenarioDraft, id: string) => homeSaleReadBackLines(d, form, oneTimeContext(d, undefined), id).housing.includes('If you already added them under Profile → Goals')
    expect([said(left, 'new'), said(COSTED, 'sale')]).toEqual([true, false])
  })
})

describe('a new year for the sale', () => {
  it('in the drawer or in a what-if, both costs and the loan’s early payoff go with it, and the two write one plan', () => {
    const d: ScenarioDraft = { ...COSTED, loans: [loan(), loan({ id: 'car', name: 'Car loan', payoffYear: 2029 })] }
    const moved = what(d, move(2036))
    expect(charged(moved)).toEqual(through(2036))
    expect(moved.loans!.map((l) => l.payoffYear)).toEqual([2036, 2029])
    expect(save(d, { year: 2036 })).toEqual(moved)
    expect(loansUnder(d, [move(2036)], Y), 'the pages that read a run’s loans').toEqual(moved.loans)
    expect(d.loans![0]!.payoffYear, 'the plan itself is not written').toBe(2031)
  })

  it('a loan its payments end first needs no early payoff; one that begins later than the new year stays', () => {
    const short = loan({ balance: 50_000, monthlyPayment: 800 }) // under seven years: 50,000 at 6% and 800 a month
    expect('payoffYear' in what({ ...COSTED, loans: [short] }, move(2040)).loans![0]!).toBe(false)
    const later = loan({ balanceYear: 2030, startsThen: true })
    expect(save({ ...COSTED, loans: [later] }, { year: 2028 }).loans).toEqual([later])
  })

  it('two sales in the loan’s year: it waits for the last of them, whichever way round the what-if lists them', () => {
    const cabin: OneTimeHomeSale = { ...SALE, id: 'cabin', name: 'Selling the cabin', mainHome: false }
    const d: ScenarioDraft = { ...COSTED, oneTimeInflows: [SALE, cabin], loans: [loan()] }
    expect(what(d, move(2036)).loans![0]!.payoffYear, 'the cabin still sells in 2031').toBe(2031)
    const both = [move(2036), move(2038, 'cabin')]
    expect(what(d, ...both).loans![0]!.payoffYear).toBe(2038)
    expect(what(d, ...both.reverse())).toEqual(what(d, ...both))
  })

  it('beside a loan’s own change, or a new loan, the order in the what-if changes nothing', () => {
    const d: ScenarioDraft = { ...COSTED, loans: [loan()] }
    const more: WhatIfLeverV6 = { kind: 'loan', loanId: 'loan', monthlyPayment: 2_000 }
    const added: WhatIfLeverV6 = { kind: 'new-loan', loan: loan({ id: 'new', name: 'New loan' }) }
    for (const other of [more, added]) expect(what(d, other, move(2036))).toEqual(what(d, move(2036), other))
    // His own year for the loan stands.
    const own: WhatIfLeverV6 = { kind: 'loan', loanId: 'loan', payoffYear: 2029 }
    expect(what(d, move(2036), own).loans![0]!.payoffYear).toBe(2029)
  })
})

describe('no sale', () => {
  it('left out or deleted: this home’s cost goes on with no last year, the next home’s never starts, and the loan goes back to its payments', () => {
    const d: ScenarioDraft = { ...COSTED, loans: [loan()] }
    const out = what(d, OUT)
    expect(out).toEqual(deleteOneTime(d, 0))
    expect(charged(out)).toEqual(new Array(15).fill(24_000))
    expect(out.purchases!.map(({ id: _id, ...p }) => p)).toEqual([{ name: 'Costs of this home', year: Y, amount: 24_000, everyYears: 1, saleId: 'sale', saleSide: 'before' }])
    expect('payoffYear' in out.loans![0]!).toBe(false)
    expect(saleDeleteNote(d, 0)).toBe('This home’s costs stay in your plan, as a purchase with no last year. “Mortgage” goes back to its own payments, with no early payoff.')
    expect(saleDeleteNote(PLAN, 0)).toBeNull()
  })

  it('a loan its payments never end keeps its early payoff', () => {
    const endless = loan({ monthlyPayment: 1_502 }) // $2 over the first month's interest
    expect(what({ ...COSTED, loans: [endless] }, OUT).loans).toEqual([endless])
  })

  it('a sale that closed, or whose year is behind the plan, happened: Delete leaves both costs in their years, and the loans', () => {
    const closed: OneTimeHomeSale = { ...SALE, year: Y, closed: true, amountReal: 0 }
    const base = save({ ...PLAN, oneTimeInflows: [{ ...SALE, year: Y }] }, { arrivedBySave: false, costBeforeReal: 24_000, costAfterReal: 14_000 })
    for (const d of [{ ...base, oneTimeInflows: [closed] }, { ...base, startCalendarYear: Y + 1 }] as ScenarioDraft[]) {
      const withLoan = { ...d, loans: [loan({ payoffYear: Y })] }
      const gone = deleteOneTime(withLoan, 0)
      expect(gone.purchases).toEqual(base.purchases)
      expect(gone.loans).toEqual(withLoan.loans)
    }
    // Never said to have closed, its year behind the plan: Delete reads it as sold, so the note says so and what to do if not.
    expect(saleDeleteNote({ ...base, startCalendarYear: Y + 1 }, 0)).toBe('B9 counts this home as sold in 2026. Its costs end there, and any next home’s go on. If you haven’t sold it, enter a later year instead. If you bought your next home, enter what it’s worth under Profile → Net Worth.')
    expect('oneOffPurchasesReal' in buildSpineParams(deleteOneTime({ ...base, oneTimeInflows: [closed] }, 0))!, 'a home’s one year is no one-off').toBe(false)
  })

  it('the cost that stays names the deleted sale, and no new sale can take its id', () => {
    const left = deleteOneTime(COSTED, 0)
    expect(idsInUse(left).has('sale')).toBe(true)
    expect(linkedSaleIndex(left, left.purchases![0]!)).toBe(-1)
  })
})

describe('answered closed', () => {
  it('typed, then answered closed on a sale that held none: not saved, and waiting in the form if he takes the answer back', () => {
    const d: ScenarioDraft = { ...PLAN, oneTimeInflows: [{ ...SALE, year: Y }] }
    const typed = { costBeforeReal: 24_000, costAfterReal: 14_000 }
    expect('purchases' in save(d, { ...typed, arrivedBySave: true, amountReal: undefined, nextHomeReal: undefined })).toBe(false)
    expect(save(d, { ...typed, arrivedBySave: false }).purchases).toHaveLength(2)
  })

  it('the costs keep the sale’s year, and no loan moves with it', () => {
    const d: ScenarioDraft = { ...COSTED, loans: [loan()] }
    const closed = save(d, { year: Y, arrivedBySave: true, amountReal: undefined, nextHomeReal: undefined })
    expect(charged(closed, 3)).toEqual([24_000, 14_000, 14_000])
    expect(closed.loans).toEqual(d.loans)
  })
})

describe('the link', () => {
  it('a cost whose sale is gone is a purchase of its own; the purchase drawer keeps a live link through an edit', () => {
    const [before] = COSTED.purchases as readonly [PurchaseRecord, PurchaseRecord]
    expect(linkedSaleIndex(COSTED, before)).toBe(0)
    expect(linkedSaleIndex({ oneTimeInflows: [] }, before)).toBe(-1)
    const seed = purchaseFormFrom(before)
    const out = buildPurchase(COSTED, before, before.id, seed, { ...seed, amount: 25_000 })
    expect(out.ok && out.draft.purchases![0]).toEqual({ ...before, amount: 25_000 })
    // Once it no longer comes every year it is no home's cost.
    const once = buildPurchase(COSTED, before, before.id, seed, { ...seed, everyYears: 3 })
    expect(once.ok && 'saleSide' in once.draft.purchases![0]!).toBe(false)
  })
})

/** The textbook loan's balance after six years of payments, the end of 2031: $274,193.86 in any printed amortization table
 *  ($300,000 at 6% over 30 years), never the schedule's own walk. */
const OWED_2031 = 274_193.86
/** 12 payments of $1,798.65, made before the sale closes at the year's end. */
const PAID_2031 = 21_583.8
const prices = (year: number): number => (1 + medicareCostTrend.value.cpiNearTermAvg) ** (year - Y)

describe('the sale pays off the loan', () => {
  const loaned = (kept: number, loans: readonly LoanRecord[] = [loan()], over: Partial<ScenarioDraft> = {}): ScenarioDraft => ({ ...PLAN, ...over, oneTimeInflows: [{ ...SALE, amountReal: kept }], loans })
  const cash = (d: ScenarioDraft) => buildSpineParams(d)!.overlay!.oneTimeInflows!.map((i) => i.cashReal)
  const paidIn = (d: ScenarioDraft, year: number) => buildSpineParams(d)!.loanPaymentsReal![year - Y]!
  const owed = OWED_2031 / prices(2031)
  const usual = PAID_2031 / prices(2031)

  it('its last payment comes out of the money kept, dollar for dollar, after the year’s own payments', () => {
    const d = loaned(300_000)
    expect(cash(d)[0]).toBeCloseTo(300_000 - owed, 0)
    expect(paidIn(d, 2031)).toBeCloseTo(usual, 4)
    // Every other year's payments are the loan's own: 12 of $1,798.65 a year until then.
    expect(paidIn(d, 2030) * prices(2030)).toBeCloseTo(21_583.8, 4)
    expect(paidIn(d, 2032)).toBe(0)
  })

  it('kept money below the loan: all of it goes, and the year is charged its payments and the rest', () => {
    const d = loaned(100_000)
    expect(cash(d)).toEqual([0])
    expect(paidIn(d, 2031)).toBeCloseTo(usual + owed - 100_000, 0)
  })

  it('two loans, or two sales, in one year: each dollar is paid once', () => {
    const two = loaned(400_000, [loan(), loan({ id: 'second', name: 'Second loan' })])
    expect(cash(two)).toEqual([0])
    expect(paidIn(two, 2031)).toBeCloseTo(2 * (usual + owed) - 400_000, 0)
    const cabin: OneTimeHomeSale = { ...SALE, id: 'cabin', amountReal: 250_000, mainHome: false }
    const sales: ScenarioDraft = { ...loaned(100_000), oneTimeInflows: [{ ...SALE, amountReal: 100_000 }, cabin] }
    expect(cash(sales)[0]).toBe(0)
    expect(cash(sales)[1]).toBeCloseTo(350_000 - owed, 0)
    expect(paidIn(sales, 2031)).toBeCloseTo(usual, 4)
  })

  it('paid whole by two loans’ worth, Guardrails has no payoff to leave out; paid in part, only the rest', () => {
    const styled = { spendingStyle: { style: 'guardrails', cutBeforeAge: 80, raiseBeforeAge: 95, cutTriggerShare: 0.2, raiseTriggerShare: 0.2, cutSize: 0.1, raiseSize: 0.1, skipInflationAfterLoss: true }, holdFigureReal: 40_000 } as unknown as Partial<ScenarioDraft>
    const params = (d: ScenarioDraft) => buildSpineParams(d)!
    const whole = params(loaned(600_000, [loan(), loan({ id: 'second', name: 'Second loan', interestRate: 0.0575, balance: 123_456.78 })], styled))
    expect(whole.spendingRule, '[premise] the plan runs Guardrails').toBeDefined()
    expect('loanPayoffsReal' in whole).toBe(false)
    const part = params(loaned(100_000, [loan()], styled))
    expect(part.loanPayoffsReal![5]).toBeCloseTo(owed - 100_000, 0)
    expect(part.loanPayoffsReal![5]).toBeLessThanOrEqual(part.loanPaymentsReal![5]!)
    expect(runEngine(part, 1).kind, 'the engine takes both').toBe('resolved')
  })

  it('takes no part: a loan paid off in another year, one with no early payoff, a closed sale', () => {
    const closed: OneTimeHomeSale = { ...SALE, year: Y, closed: true, amountReal: 0 }
    const { payoffYear: _none2, ...natural } = loan()
    for (const d of [loaned(300_000, [loan({ payoffYear: 2030 })]), loaned(300_000, [natural]), { ...PLAN, oneTimeInflows: [closed], loans: [loan({ payoffYear: Y })] }] as ScenarioDraft[]) {
      expect(salePaidLoans(d, 0)).toEqual([])
      expect(cash(d)).toEqual(d.oneTimeInflows!.map((i) => i.amountReal))
    }
    expect(paidIn(loaned(300_000, [loan({ payoffYear: 2030 })]), 2030)).toBeGreaterThan(200_000)
  })

  it('a couple with less in savings than they owe gets through the sale’s year', () => {
    const accounts = PLAN.enteredAccounts.map((a, i) => (i === 0 ? { ...a, valueToday: 420_000 } : a))
    const spends = { enteredAccounts: accounts, annualSpendingReal: 48_000 } as Partial<ScenarioDraft>
    const d = loaned(600_000, [loan()], spends)
    const lasts = (x: ScenarioDraft): number => {
      const p = buildSpineParams(x)!
      const out = simulate(p, x.seed!)
      if (out.infeasible) throw new Error(out.reason)
      return summarize(out, p, x.seed!).distribution.survivalFraction
    }
    // The same debt paid the year before the sale is what the run did until now: from savings, taxed on the way out.
    expect(lasts(d)).toBeGreaterThan(lasts({ ...d, loans: [loan({ payoffYear: 2030 })] }) + 0.2)
  })
})
