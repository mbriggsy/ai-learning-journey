import { describe, expect, it } from 'vitest'
import type { LoanRecord, OneTimeInflow, TaxDeductions } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams } from '../intakeMap'
import { countedDeductions, itemizedParamsFor, waitsForExpenses } from '../taxDeductions'

/** What they may deduct on their tax return (lane tax-b5's Build B), from the saved plan to the run. Expected figures are
 *  worked by hand here, never read back from the module. */
const retired = DEV_SEEDS.retired
const Y = retired.startCalendarYear
const saying = (taxDeductions: TaxDeductions, d: ScenarioDraft = retired): ScenarioDraft => ({ ...d, taxDeductions })
const itemizedOf = (d: ScenarioDraft) => buildSpineParams(d)!.overlay!.itemized
const horizon = buildSpineParams(retired)!.maxHorizonYears
const every = (x: number): number[] => new Array<number>(horizon).fill(x)

/** Interest only, so a year's interest is exactly the rate on the whole balance. */
const interestOnly = (id: string, balance: number, rate: number): LoanRecord => ({
  id,
  name: id,
  owner: 'both',
  balance,
  balanceYear: Y,
  balanceMonth: 1,
  interestRate: rate,
  monthlyPayment: (balance * rate) / 12,
})
const sale = (year: number, mainHome: boolean): OneTimeInflow => ({ id: 'sale', kind: 'homeSale', name: '', year, amountReal: 0, soldForReal: 500_000, paidDollars: 200_000, mainHome })

describe('what they may deduct, into the run', () => {
  it('a blank card, a typed $0, and a cost not said to be in their expenses all build the run they always did', () => {
    const blank = buildSpineParams(retired)!
    expect(blank.overlay).not.toHaveProperty('itemized')
    for (const said of [
      {},
      { propertyTax: { amount: 0, inExpenses: true }, giving: { amount: 0, inExpenses: true, fromIra: true } },
      { propertyTax: { amount: 9_000 }, giving: { amount: 6_000 } },
      { propertyTax: { amount: 9_000, inExpenses: false }, giving: { amount: 6_000, inExpenses: false, fromIra: true } },
      { homeLoanIds: ['loan-gone'] },
      { care: true },
    ] satisfies TaxDeductions[]) {
      expect(buildSpineParams(saying(said)), JSON.stringify(said)).toStrictEqual(blank)
    }
    expect([undefined, { amount: 0 }, { amount: 5 }, { amount: 5, inExpenses: false }, { amount: 5, inExpenses: true }].map(waitsForExpenses)).toEqual([false, false, true, true, false])
  })

  it('property tax and giving in their expenses hold their value every year, and nothing else about the run moves', () => {
    const params = buildSpineParams(saying({ propertyTax: { amount: 9_000, inExpenses: true }, giving: { amount: 6_000, inExpenses: true } }))!
    expect(params.overlay!.itemized).toStrictEqual({ propertyTaxReal: every(9_000), homeInterestReal: every(0), givingReal: 6_000 })
    const { itemized: _in, ...overlay } = params.overlay!
    expect({ ...params, overlay }).toStrictEqual(buildSpineParams(retired))
  })

  it('property tax and home-loan interest stop after the year the main home is sold; giving does not', () => {
    const said: TaxDeductions = { propertyTax: { amount: 9_000, inExpenses: true }, giving: { amount: 6_000, inExpenses: true }, homeLoanIds: ['a'] }
    const plan = saying(said, { ...retired, loans: [interestOnly('a', 200_000, 0.06)] })
    const sold = itemizedOf({ ...plan, oneTimeInflows: [sale(Y + 3, true)] })!
    expect(sold.propertyTaxReal.slice(0, 6)).toEqual([9_000, 9_000, 9_000, 9_000, 0, 0])
    expect(sold.homeInterestReal.slice(0, 6).map((x) => x > 0)).toEqual([true, true, true, true, false, false])
    expect(sold.givingReal).toBe(6_000)
    expect(countedDeductions({ ...plan, oneTimeInflows: [sale(Y + 3, true)] }).homeUntil).toBe(Y + 3)
    // Another home's sale ends neither.
    expect(itemizedOf({ ...plan, oneTimeInflows: [sale(Y + 3, false)] })!.propertyTaxReal).toEqual(every(9_000))
  })

  it('a sale that has closed ends neither: they are the home’s he owns now, and only that home’s own sale ends them', () => {
    const said: TaxDeductions = { propertyTax: { amount: 9_000, inExpenses: true }, homeLoanIds: ['a'] }
    const plan = saying(said, { ...retired, loans: [interestOnly('a', 200_000, 0.06)] })
    const closed = { ...sale(Y, true), id: 'old-home', closed: true } as OneTimeInflow
    // The old home closed this year. The new one's $9,000 counts every year, and so does its loan: 6% of $200,000 is $12,000,
    // then five years of prices at 2.41%.
    const kept = itemizedOf({ ...plan, oneTimeInflows: [closed] })!
    expect(kept.propertyTaxReal).toEqual(every(9_000))
    expect([kept.homeInterestReal[0], kept.homeInterestReal[5]]).toEqual([expect.closeTo(12_000, 6), expect.closeTo(12_000 / 1.0241 ** 5, 6)])
    expect(countedDeductions({ ...plan, oneTimeInflows: [closed] })).not.toHaveProperty('homeUntil')
    // He sells the new one four years on: both count through that year, whichever sale the list holds first.
    for (const oneTimeInflows of [[closed, sale(Y + 4, true)], [sale(Y + 4, true), closed]]) {
      const sold = itemizedOf({ ...plan, oneTimeInflows })!
      expect(sold.propertyTaxReal.slice(0, 7)).toEqual([9_000, 9_000, 9_000, 9_000, 9_000, 0, 0])
      expect(sold.homeInterestReal.slice(0, 7).map((x) => x > 0)).toEqual([true, true, true, true, true, false, false])
    }
  })

  it('one $750,000 limit over every home loan together, in the loans’ own dollars, then prices', () => {
    const loans = [interestOnly('a', 600_000, 0.05), interestOnly('b', 400_000, 0.07), interestOnly('car', 90_000, 0.08)]
    const both = itemizedOf(saying({ homeLoanIds: ['a', 'b', 'loan-gone'] }, { ...retired, loans }))!
    // $30,000 and $28,000 of interest on $1,000,000: three quarters of $58,000. Then 2.41% a year of prices.
    expect(both.homeInterestReal[0]).toBeCloseTo(43_500, 6)
    expect(both.homeInterestReal[5]).toBeCloseTo(43_500 / 1.0241 ** 5, 6)
    // Alone, the $600,000 loan is under the limit.
    expect(itemizedOf(saying({ homeLoanIds: ['a'] }, { ...retired, loans }))!.homeInterestReal[0]).toBeCloseTo(30_000, 6)
    expect(countedDeductions(saying({ homeLoanIds: ['b', 'loan-gone'] }, { ...retired, loans })).homeLoans.map((l) => l.id)).toEqual(['b'])
  })

  it('medical costs are their own yes; care needs that yes, its own, and a care cost in the plan', () => {
    const care: ScenarioDraft = { ...retired, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }] }
    const marks = (d: ScenarioDraft) => [itemizedOf(d)?.medical, itemizedOf(d)?.careCounts]
    expect(marks(saying({ medical: true }))).toEqual([true, undefined])
    expect(marks(saying({ medical: true, care: true }))).toEqual([true, undefined])
    expect(marks(saying({ medical: true }, care))).toEqual([true, undefined])
    expect(marks(saying({ medical: true, care: true }, care))).toEqual([true, true])
    expect(marks(saying({ care: true }, care))).toEqual([undefined, undefined])
  })

  it('gifts from an IRA: each person’s IRA share of their own pre-tax money, workplace money left out', () => {
    const held = (kind: '401k' | '403b' | 'traditional-ira' | 'roth-ira', ownerIndex: 0 | 1, valueToday: number) => {
      const { basis: _basis, ...account } = retired.enteredAccounts[0]!
      return { ...account, id: `${kind}-${ownerIndex}`, kind, ownerIndex, valueToday }
    }
    const giving = { amount: 6_000, inExpenses: true, fromIra: true } as const
    const withAccounts = (...enteredAccounts: ReturnType<typeof held>[]) => saying({ giving }, { ...retired, enteredAccounts })
    // $300,000 of $400,000 is one's IRA; the other's $200,000 is all in a 403(b).
    const mixed = withAccounts(held('401k', 0, 100_000), held('traditional-ira', 0, 300_000), held('403b', 1, 200_000), held('roth-ira', 1, 50_000))
    expect(itemizedOf(mixed)!.iraGiftShareByPerson).toEqual([0.75, 0])
    // No IRA at all: the giving still counts, and no gift comes from an IRA.
    const workplace = withAccounts(held('401k', 0, 100_000), held('403b', 1, 200_000))
    expect(itemizedOf(workplace)).toStrictEqual({ propertyTaxReal: every(0), homeInterestReal: every(0), givingReal: 6_000 })
  })

  it('a couple still working builds it too, and a plan whose first year is before the law’s figures leaves it out', () => {
    const date = DEV_SEEDS.date
    const said: TaxDeductions = { propertyTax: { amount: 9_000, inExpenses: true } }
    const built = buildDateInput(saying(said, date))!.params
    expect(built.overlay!.itemized!.propertyTaxReal).toHaveLength(built.maxHorizonYears)
    expect(itemizedParamsFor({ ...saying(said), startCalendarYear: 2025 }, [], 5, 0)).toBeUndefined()
    expect(itemizedParamsFor({ ...saying(said), startCalendarYear: 2026 }, [], 5, 0)).toBeDefined()
  })
})
