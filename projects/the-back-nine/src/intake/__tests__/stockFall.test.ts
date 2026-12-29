import { describe, expect, it } from 'vitest'
import { applyBundle } from '../whatIf'
import { blendSourceOf, buildDateInput, buildSpineParams, householdStockWeight, isDateRoute } from '../intakeMap'
import { singleStockDollars } from '../householdMix'
import { guardrailsAtDefaults } from '../spendingRuleDefaults'
import { simulate } from '@engine/simulate'
import { DEV_SEEDS } from '@ui/devSeeds'
import { canonicalIdentityToken } from '@shared/model'
import type { EnteredAccount, HoldingV17, WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/**
 * The single-stock what-if (U21, the sit-down's note 6): one company's stock falls today, by half or to zero, in every
 * account that holds it. Every figure is worked by hand. `ZZZQX` is a made-up ticker the fund table doesn't know.
 */

const BALANCES_YEAR = 2026
const STOCK = 'ZZZQX'
const half: WhatIfLeverV6 = { kind: 'stock-fall', ticker: STOCK, to: 'half' }
const zero: WhatIfLeverV6 = { kind: 'stock-fall', ticker: STOCK, to: 'zero' }
const mix: WhatIfLeverV6 = { kind: 'mix', stockPct: 30, bondPct: 60, cashPct: 10 }

const fund = (ticker: string, valueToday: number, basis?: number): HoldingV17 => ({ kind: 'fund', ticker, valueToday, ...(basis !== undefined ? { basis } : {}) })

/** $200,000 in a brokerage account: $100,000 of VTI bought for $60,000, $80,000 of the stock bought for `paid`, and
 *  $20,000 of cash. The account's basis is the lines' sum plus the cash. */
const listed = (paid: number): EnteredAccount => ({
  id: 'acct-b',
  ownerIndex: 0,
  kind: 'brokerage',
  valueToday: 200_000,
  basis: 80_000 + paid,
  holdings: [fund('VTI', 100_000, 60_000), fund(STOCK, 80_000, paid), { kind: 'cash', valueToday: 20_000 }],
})
const plan401k: EnteredAccount = { id: 'acct-k', ownerIndex: 0, kind: '401k', valueToday: 100_000, ticker: 'VTI' }

const household = (base: ScenarioDraft, accounts: readonly EnteredAccount[]): ScenarioDraft => ({
  ...base,
  enteredAccounts: accounts,
  tickerClassifications: { ...base.tickerClassifications, [STOCK]: { kind: 'simple', choice: 'stocks' } },
})
const working = DEV_SEEDS.dip
const retired = DEV_SEEDS.retired

function after(draft: ScenarioDraft, ...bundle: readonly WhatIfLeverV6[]): ScenarioDraft {
  const out = applyBundle(draft, bundle, BALANCES_YEAR)
  if (!out.ok) throw new Error(`[test setup] refused: ${JSON.stringify(out.refusal)}`)
  return out.draft
}
const refusal = (draft: ScenarioDraft, ...bundle: readonly WhatIfLeverV6[]) => {
  const out = applyBundle(draft, bundle, BALANCES_YEAR)
  return out.ok ? null : out.refusal
}
const gain = (a: EnteredAccount) => a.valueToday! - a.basis!

describe('a single stock falls: the dollars, the mix and the cost basis move together', () => {
  it('by half: $40,000 comes off the line and the account, and a stock still worth more than was paid keeps its whole cost basis', () => {
    const d = household(working, [listed(10_000), plan401k])
    const [b, k] = after(d, half).enteredAccounts
    expect(b!.valueToday).toBe(160_000)
    expect(b!.holdings).toEqual([fund('VTI', 100_000, 60_000), fund(STOCK, 40_000, 10_000), { kind: 'cash', valueToday: 20_000 }])
    // VTI's $40,000 gain and the stock's $30,000 left.
    expect(gain(b!)).toBe(70_000)
    expect(k).toEqual(plan401k)
    // Stocks: $100,000 of VTI, the stock's $40,000 and the 401(k)'s $100,000, over $260,000.
    const vti = blendSourceOf(plan401k, {})
    if (vti?.kind !== 'one') throw new Error('[test setup] VTI is in the fund table')
    const vtiStock = vti.parts.stock / (vti.parts.stock + vti.parts.bond + vti.parts.cash)
    expect(householdStockWeight(after(d, half))).toBeCloseTo((200_000 * vtiStock + 40_000) / 260_000, 12)
  })

  it('below what was paid: the loss never shelters the other fund, so the account’s gain is VTI’s $40,000 alone, by half and to zero', () => {
    const d = household(working, [listed(50_000), plan401k])
    const byHalf = after(d, half).enteredAccounts[0]!
    expect([byHalf.valueToday, byHalf.basis]).toEqual([160_000, 120_000])
    expect(byHalf.holdings![1]).toEqual(fund(STOCK, 40_000, 40_000))
    expect(gain(byHalf)).toBe(40_000)
    const toZero = after(d, zero).enteredAccounts[0]!
    expect([toZero.valueToday, toZero.basis]).toEqual([120_000, 80_000])
    expect(toZero.holdings![1]).toEqual(fund(STOCK, 0, 0))
    expect(gain(toZero)).toBe(40_000)
  })

  it('every account that holds the stock takes the fall, a one-ticker account and an IRA included', () => {
    const ira: EnteredAccount = { id: 'acct-i', ownerIndex: 1, kind: 'traditional-ira', valueToday: 50_000, holdings: [fund(STOCK, 30_000), fund('VTI', 20_000)] }
    const one: EnteredAccount = { id: 'acct-o', ownerIndex: 1, kind: 'brokerage', valueToday: 60_000, basis: 45_000, ticker: STOCK }
    const d = household(working, [listed(10_000), ira, one, plan401k])
    expect(singleStockDollars(d)).toBe(170_000)
    const copy = after(d, half)
    expect(copy.enteredAccounts.map((a) => a.valueToday)).toEqual([160_000, 35_000, 30_000, 100_000])
    expect(copy.enteredAccounts[2]!.basis, 'one ticker: the account’s own cost basis, capped at its new value').toBe(30_000)
    expect(singleStockDollars(copy)).toBe(85_000)
  })

  it('the run starts with exactly $80,000 less at zero, on both routes, and the plan is never written', () => {
    const startOf = (d: ScenarioDraft) => (isDateRoute(d) ? buildDateInput(d)!.params : buildSpineParams(d)!).initialPortfolio
    for (const base of [working, retired]) {
      const d = household(base, [listed(50_000), plan401k])
      const before = canonicalIdentityToken(d)
      expect(startOf(d)).toBe(300_000)
      expect(startOf(after(d, zero))).toBe(220_000)
      expect(canonicalIdentityToken(d)).toBe(before)
    }
  })
})

describe('a single stock falls: the cases that would break the run or read calm', () => {
  it('an account that is all that stock, cut to zero, still has a mix to read, so the what-if runs on the rest of the savings', () => {
    const all: EnteredAccount = { id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 80_000, basis: 50_000, holdings: [fund(STOCK, 80_000, 50_000)] }
    const copy = after(household(working, [all, plan401k]), zero)
    expect(copy.enteredAccounts[0]).toEqual({ id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 0, basis: 0, ticker: STOCK })
    expect(householdStockWeight(copy)).toBe(householdStockWeight({ ...copy, enteredAccounts: [plan401k] }))
    expect(buildDateInput(copy)).not.toBeNull()
  })

  it('all the savings in it, cut to zero: refused by name while someone works; half still runs; a retired household runs on nothing saved, and it runs out', () => {
    const only: EnteredAccount = { id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 80_000, basis: 50_000, ticker: STOCK }
    expect(refusal(household(working, [only]), zero)).toEqual({ kind: 'stock-fall-empties', ticker: STOCK })
    expect(refusal(household(working, [only]), half)).toBeNull()
    expect(refusal(household(working, [only]), mix, zero), 'whatever the order').toEqual({ kind: 'stock-fall-empties', ticker: STOCK })
    const broke = simulate({ ...buildSpineParams(after(household(retired, [only]), zero))!, paths: 200 }, 7)
    if (broke.indeterminate || broke.infeasible) throw new Error('[test setup] the run on $0 saved failed')
    expect(broke.distribution.survivalFraction).toBe(0)
  })

  it('a blank cost basis on a brokerage account is refused by name, never guessed from the account’s average; another fund’s blank, or an IRA’s, is not', () => {
    const typedTotal = (lines: readonly HoldingV17[]): EnteredAccount => ({ ...listed(50_000), holdings: lines })
    const stockBlank = typedTotal([fund('VTI', 100_000, 60_000), fund(STOCK, 80_000), { kind: 'cash', valueToday: 20_000 }])
    expect(refusal(household(working, [stockBlank, plan401k]), half)).toEqual({ kind: 'stock-basis-blank', ticker: STOCK })
    const fundBlank = typedTotal([fund('VTI', 100_000), fund(STOCK, 80_000, 50_000), { kind: 'cash', valueToday: 20_000 }])
    expect(after(household(working, [fundBlank, plan401k]), half).enteredAccounts[0]!.basis).toBe(120_000)
    const ira: EnteredAccount = { id: 'acct-i', ownerIndex: 0, kind: 'roth-ira', valueToday: 50_000, ticker: STOCK }
    expect(refusal(household(working, [ira, plan401k]), half)).toBeNull()
  })

  it('a stock the plan no longer holds, or now calls a fund, is refused by name', () => {
    const d = household(working, [listed(50_000), plan401k])
    expect(refusal({ ...d, enteredAccounts: [plan401k] }, half)).toEqual({ kind: 'stock-gone', ticker: STOCK })
    expect(refusal({ ...d, tickerClassifications: { [STOCK]: { kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 } } }, half)).toEqual({ kind: 'stock-gone', ticker: STOCK })
  })

  it('beside a mix or another stock’s fall, the order of the changes never matters', () => {
    const other = 'ZZZQY'
    const two: EnteredAccount = { ...listed(50_000), valueToday: 230_000, basis: 140_000, holdings: [...listed(50_000).holdings!, fund(other, 30_000, 10_000)] }
    const base = household(working, [two, plan401k])
    const d: ScenarioDraft = { ...base, tickerClassifications: { ...base.tickerClassifications, [other]: { kind: 'simple', choice: 'stocks' } } }
    const otherZero: WhatIfLeverV6 = { kind: 'stock-fall', ticker: other, to: 'zero' }
    for (const pair of [[half, mix], [half, otherZero]] as const) {
      expect(canonicalIdentityToken(after(d, ...pair))).toBe(canonicalIdentityToken(after(d, ...[...pair].reverse())))
    }
    expect(after(d, half, mix).enteredAccounts[0]!.valueToday).toBe(190_000)
    expect(after(d, half, otherZero).enteredAccounts[0]!.valueToday).toBe(160_000)
    expect(refusal(d, half, zero), 'two falls of one stock').toMatchObject({ kind: 'duplicate-target' })
  })

  it('typed 1099 figures keep the dollars the form shows: the other funds’ dividends don’t shrink because the stock fell', () => {
    const form = { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 0, taxFreeInterest: 1_500, decemberBalance: 200_000 }
    const d = household(retired, [{ ...listed(50_000), yieldForm: form }, plan401k])
    const paid = (x: ScenarioDraft) => {
      const pool = buildSpineParams(x)!.overlay!.taxableYield!.pool
      const dollars = x.enteredAccounts[0]!.valueToday!
      return [pool.ordinary, pool.qualified, pool.capitalGainDistributions, pool.taxFree].map((rate) => Math.round(rate * dollars))
    }
    // Ordinary: $6,000 less the $5,000 qualified, and $2,000 of interest.
    expect(paid(d)).toEqual([3_000, 5_000, 1_000, 1_500])
    for (const lever of [half, zero]) expect(paid(after(d, lever)), lever.kind).toEqual([3_000, 5_000, 1_000, 1_500])
    expect(d.enteredAccounts[0]!.yieldForm).toEqual(form)
    // Nothing left in the account: its form is left alone, never divided by $0.
    const all = { ...d, enteredAccounts: [{ ...listed(50_000), ticker: STOCK, holdings: undefined, basis: 50_000, yieldForm: form }, plan401k] }
    const { holdings: _none, ...one } = all.enteredAccounts[0]!
    expect(after({ ...d, enteredAccounts: [one as EnteredAccount, plan401k] }, zero).enteredAccounts[0]!.yieldForm).toEqual(form)
  })
})

describe('the run is told what fell, for a spending style that starts today', () => {
  const styled = (base: ScenarioDraft): ScenarioDraft => ({ ...household(base, [listed(10_000), plan401k]), holdFigureReal: 30_000, spendingStyle: { ...guardrailsAtDefaults() } })
  /** The what-if's run, as the runner builds it: the copy's own, then the bundle's edit. */
  const ruleOf = (draft: ScenarioDraft, ...bundle: readonly WhatIfLeverV6[]) => {
    const out = applyBundle(draft, bundle, BALANCES_YEAR)
    if (!out.ok) throw new Error('[test setup] refused')
    const params = buildSpineParams(out.draft)!
    return (out.editParams?.(params) ?? params).spendingRule
  }
  it('the dollars that left the accounts, every stock’s together, beside the style’s own settings', () => {
    expect(ruleOf(styled(retired), zero)).toEqual({ ...ruleOf(styled(retired)), lostTodayReal: 80_000 })
    const two: ScenarioDraft = { ...styled(retired), enteredAccounts: [listed(10_000), { ...plan401k, ticker: 'YYYQX' }], tickerClassifications: { [STOCK]: { kind: 'simple', choice: 'stocks' }, YYYQX: { kind: 'simple', choice: 'stocks' } } }
    expect(ruleOf(two, half, { kind: 'stock-fall', ticker: 'YYYQX', to: 'half' })?.lostTodayReal).toBe(90_000)
  })
  it('nothing on a plan with no style, on a what-if that takes it off, or where no stock falls', () => {
    expect(ruleOf(household(retired, [listed(10_000), plan401k]), zero)).toBeUndefined()
    expect(ruleOf(styled(retired), zero, { kind: 'spending-style', choice: { kind: 'none' } })).toBeUndefined()
    const out = applyBundle(styled(retired), [mix], BALANCES_YEAR)
    expect(out.ok && 'editParams' in out).toBe(false)
  })
})
