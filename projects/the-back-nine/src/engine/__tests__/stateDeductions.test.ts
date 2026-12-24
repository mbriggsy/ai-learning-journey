/**
 * What lowers North Carolina's tax beside its standard deduction: a loss carried in from past years, giving sent straight from
 * an IRA, and the state's own itemized list (`stateTax.ts`; G.S. 105-153.4(a), 105-153.5(a)(2)).
 *
 * THE ORACLE (DND 012) is Form D-400 worked by hand in each test's comment: line 6 is federal adjusted gross income, less the
 * Social Security in it, less line 11 (the larger of the standard deduction and Schedule A), times the year's rate. The state's
 * figures: 3.99% in 2026, 3.49% in 2027, 3.24% in 2031; $25,500 joint, $12,750 single; $20,000 of home costs. The first test
 * holds them to the constants. The price level is a closed form (`Math.pow`), never the engine's running product.
 */
import { describe, expect, it } from 'vitest'
import { medicareCostTrend, ncItemizedHomeCostsCap, ncStandardDeduction, saltCap, stateRateForYear } from '@engine/constants'
import { itemizedDeduction, stateItemizedCeiling, stateItemizedDeduction } from '@engine/itemized'
import { mulberry32 } from '@engine/rng'
import type { AccountBuckets } from '@engine/sequencing'
import { stateDeductionsReach, stateIncomeTax, type StateTaxYearContext } from '@engine/stateTax'
import { prepareWorkingYearFloor, runTaxAwareDecumulation, workingYearLawSteps, type Household, type HouseholdYear, type ItemizedPath, type OverlayPerson, type TaxOverlayConfig, type TaxYearInputs, type WorkingYearCashLines } from '@engine/taxOverlay'
import type { ItemizedYear, LedgerLoopRow, RunOutTailEntry } from '@shared/model'

const TREND = medicareCostTrend.value
const level = (year: number): number => Math.pow(1 + TREND.cpiNearTermAvg, year - TREND.anchorYear)
/** The single standard deduction, half the joint one. */
const SINGLE = 25_500 / 2
const sixty: OverlayPerson = { birthYear: 1966 }
const single: Household = { startCalendarYear: 2026, filing: 'single', owner: sixty, retirementState: 'NC' }
const joint: Household = { startCalendarYear: 2026, filing: 'mfj', owner: sixty, spouse: sixty, retirementState: 'NC' }

const run = (buckets: AccountBuckets, net: readonly number[], inputs: TaxYearInputs, household: Household, rmd = false) => {
  const rows: LedgerLoopRow[] = []
  const config: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: rmd, household }
  const flat = net.map(() => 0)
  const result = runTaxAwareDecumulation(buckets, flat, flat, net, 0.6, 'custom', config, { initialTaxableBasis: buckets.taxable, ...inputs, ledgerOut: rows }, ['roth', 'taxable', 'pretax'])
  return { rows, result }
}
/** A household that lives on rent and pays its tax from Roth: its other income is the rent. `gains` are gain distributions. */
const rent = (amount: number, years: number, household: Household, more: TaxYearInputs = {}, gains = 0) => {
  const rates = { ordinary: 0, qualified: 0, capitalGainDistributions: 0.02, taxFree: 0 }
  return run({ taxable: gains * 50, pretax: 0, roth: 5_000_000 }, Array.from({ length: years }, () => 0), {
    ongoingTaxableGrossUp: Array.from({ length: years }, () => amount),
    ...(gains > 0 ? { taxableYield: { pool: rates, built: rates } } : {}),
    ...more,
  }, household).rows
}
const stateOf = (rows: readonly LedgerLoopRow[], t = 0): number => rows[t]!.taxParts!.stateTax
const loss = (capitalLossCarryover: number): TaxYearInputs => ({ capitalLossCarryover })
const itemize = (years: number, e: { readonly property?: number; readonly interest?: number; readonly giving?: number; readonly shares?: readonly number[] }, idle = true): { itemized: ItemizedPath } => {
  const flat = (x = 0): number[] => Array.from({ length: years }, () => x)
  return {
    itemized: {
      entered: { propertyTaxReal: flat(e.property), homeInterestReal: flat(e.interest), givingReal: e.giving ?? 0, ...(e.shares !== undefined ? { iraGiftShareByPerson: e.shares } : {}) },
      propertyTax: flat(e.property),
      homeInterest: flat(e.interest),
      giving: flat(e.giving),
      care: flat(),
      nobodyWorks: Array.from({ length: years }, () => idle),
    },
  }
}

it('the figures the hand returns use are the table’s', () => {
  expect([2026, 2027, 2031].map((y) => Math.round(stateRateForYear('NC', y) * 1e4))).toEqual([399, 349, 324])
  expect(ncStandardDeduction.value).toEqual({ mfj: 25_500, single: SINGLE })
  expect(ncItemizedHomeCostsCap.value).toBe(20_000)
  expect(saltCap.value.capAfter).toBe(10_000)
})

describe('a loss carried in from past years', () => {
  it('retired, no gain: the yearly $3,000 comes off', () => {
    // $50,000 − $12,750 = $37,250, $1,486.275. With the loss $34,250, $1,366.575.
    expect(stateOf(rent(50_000, 1, single))).toBeCloseTo(1_486.275, 6)
    expect(stateOf(rent(50_000, 1, single, loss(20_000)))).toBeCloseTo(1_366.575, 6)
  })

  it('a gain larger than the loss, and one smaller', () => {
    // $50,000 + ($10,000 − $4,000) − $12,750 = $43,250.
    expect(stateOf(rent(50_000, 1, single, loss(4_000), 10_000))).toBeCloseTo(1_725.675, 6)
    // The whole $10,000 of gain, then $3,000 of the rent: $34,250.
    expect(stateOf(rent(50_000, 1, single, loss(20_000), 10_000))).toBeCloseTo(1_366.575, 6)
  })

  it('income already under the deduction: no help, and never under $0', () => {
    expect(stateOf(rent(12_000, 1, single, loss(20_000)))).toBe(0)
    expect(stateOf(rent(2_000, 1, single, loss(20_000)))).toBe(0)
    // $14,000 is $1,250 over it: $49.875 without the loss, nothing with it.
    expect(stateOf(rent(14_000, 1, single))).toBeCloseTo(49.875, 6)
    expect(stateOf(rent(14_000, 1, single, loss(20_000)))).toBe(0)
  })

  it('the year after one of them passes: half of what is left, on a single return', () => {
    const living: HouseholdYear[] = [{ living: [sixty, sixty] }, { living: [sixty] }]
    const rows = rent(60_000, 2, joint, { ...loss(20_000), householdYears: living })
    // 2026: $60,000 − $3,000 − $25,500 = $31,500, $1,256.85.
    expect(stateOf(rows)).toBeCloseTo(1_256.85, 6)
    // 2027: the rent holds its value; the $3,000 and the $12,750 are 2027's own dollars. 3.49%.
    expect(stateOf(rows, 1)).toBeCloseTo((60_000 - (3_000 + SINGLE) / level(2027)) * 0.0349, 6)
  })

  it('after the money runs out', () => {
    const tail: RunOutTailEntry[] = []
    run({ taxable: 0, pretax: 0, roth: 30_000 }, [10_000, 50_000, 10_000, 10_000], { ongoingTaxableGrossUp: [50_000, 50_000, 50_000, 50_000], ...loss(8_000), runOutTailOut: tail }, single)
    const [, a, b] = tail
    if (a?.kind !== 'retired' || b?.kind !== 'retired') throw new Error('not retired years')
    // 2026 and 2027 used $3,000 each: 2028 has $2,000, 2029 none. 3.49% in both.
    expect(a.tax.state).toBeCloseTo((50_000 - (2_000 + SINGLE) / level(2028)) * 0.0349, 6)
    expect(b.tax.state).toBeCloseTo((50_000 - SINGLE / level(2029)) * 0.0349, 6)
  })

  it('a home sale’s taxed gain is a gain too', () => {
    // $900,000 less $380,000 is $520,000; a couple leaves out $500,000. $60,000 + $20,000 − $20,000 − $3,000 − $25,500.
    const sale = { oneTimeInflows: [{ year: 2026, cashReal: 0, homeSale: { soldForReal: 900_000, paidDollars: 380_000, excludable: true, deflator: 1 } }] }
    expect(stateOf(rent(60_000, 1, joint, { ...sale, ...loss(60_000) }))).toBeCloseTo(1_256.85, 6)
    // $15,000 of loss leaves $5,000 of it: $65,000 − $25,500 = $39,500.
    expect(stateOf(rent(60_000, 1, joint, { ...sale, ...loss(15_000) }))).toBeCloseTo(1_576.05, 6)
  })

  it('higher taxes raise the rate alone', () => {
    expect(stateOf(rent(50_000, 1, single, { ...loss(20_000), taxRateFactor: 1.2 }))).toBeCloseTo(1_366.575 * 1.2, 6)
  })
})

describe('a year someone works', () => {
  const work = (more: TaxYearInputs = {}, gains = 0, pay = 84_000, household = single) => {
    const lines: WorkingYearCashLines[] = []
    const rates = { ordinary: 0, qualified: 0, capitalGainDistributions: 0.02, taxFree: 0 }
    const { rows } = run({ taxable: gains * 50, pretax: 200_000, roth: 500_000 }, [0], {
      contributions: [{ taxableByPerson: [0], pretaxByPerson: [0], rothByPerson: [0], hsaByPerson: [0] }],
      bridgeYearMask: [true],
      workingYearOutsideIncome: [{ ordinaryBase: pay, investmentIncome: 0, ordinaryBaseInvestment: 0 }],
      workingYearCheck: [{ wagesByPerson: [pay], ongoingGross: 0, ownDeposits: 0, workingYearCost: 40_000, ongoingTaxable: 0, investmentIncome: 0, allAlive: true }],
      ...(gains > 0 ? { taxableYield: { pool: rates, built: rates } } : {}),
      ...more,
      _workingYearProbe: { checkComposed: (_t, _f, l) => lines.push(l) },
    }, household)
    return { whole: rows[0]!.taxParts!.stateTax, onPay: lines[0]!.taxOnOutsideIncomeParts.state }
  }

  it('the loss lowers the tax on the pay, and what savings add is taxed on top', () => {
    // $84,000 − $12,750 = $71,250, $2,842.875; less the $3,000, $2,723.175.
    expect(work().onPay).toBeCloseTo(2_842.875, 6)
    expect(work(loss(5_000)).onPay).toBeCloseTo(2_723.175, 6)
    // A $20,000 conversion: $88,250.
    expect(work({ ...loss(5_000), conversions: [20_000] }).whole).toBeCloseTo(3_521.175, 6)
  })

  it('a gain that uses the loss up gives back what the pay was spared', () => {
    // $84,000 + $10,000 − $12,000 of loss − $12,750 = $69,250. The pay alone was charged $68,250 with $3,000 off.
    expect(work(loss(12_000), 10_000).whole).toBeCloseTo(2_763.075, 6)
    // $11,000 of gains and a $5,000 loss: $84,000 + $6,000 − $12,750 = $77,250.
    expect(work(loss(5_000), 11_000).whole).toBeCloseTo(3_082.275, 6)
  })

  it('the state’s own list on pay: the giving floor reads the income the loss left', () => {
    // $84,000 − $3,000 = $81,000. Home $20,000, giving $5,000 − $405: $24,595. $56,405 × 3.99%.
    expect(work({ ...loss(5_000), ...itemize(1, { property: 12_000, interest: 14_000, giving: 5_000 }, false) }).onPay).toBeCloseTo(2_250.5595, 6)
  })

  it('giving held at 60% of income, where a dollar drawn lifts federal income by $1.85: the savings’ part is $0, never a credit', () => {
    // $45,000 of pay and $40,000 of Social Security: $23,850 of it taxed, $68,850 in all. Giving 59.5% of that, $40,965.75.
    // $45,000 − $40,965.75 = $4,034.25, $160.967. A $10,000 conversion: $32,350 taxed, $87,350, giving $51,973.25, and
    // $55,000 − $51,973.25 = $3,026.75, $120.767. The year is charged the $160.967.
    const giving = { ssBenefits: [40_000], ...itemize(1, { giving: 60_000 }, false) }
    const couple: Household = { ...joint, owner: { birthYear: 1960 }, spouse: { birthYear: 1960 } }
    expect(work(giving, 0, 45_000, couple).whole).toBeCloseTo(160.966575, 6)
    expect(work({ ...giving, conversions: [10_000] }, 0, 45_000, couple).whole).toBeCloseTo(160.966575, 6)
  })
})

describe('the federal half of a year someone works, in any state', () => {
  it('giving held at 60% of income grows with a gain taxed at 0%: the savings’ part is $0, and the run goes on', () => {
    // $60,000 of pay and $45,000 of giving, held at $36,000 − $300: $24,300 taxable, all at 10%. $2,000 of qualified dividends
    // lift the giving by $1,190, so $23,110 of the pay is taxed and the dividends owe 0%: $119 less in all.
    const rates = { ordinary: 0, qualified: 0.01, capitalGainDistributions: 0, taxFree: 0 }
    const { rows } = run({ taxable: 200_000, pretax: 0, roth: 500_000 }, [0], {
      contributions: [], bridgeYearMask: [true], workingYearOutsideIncome: [{ ordinaryBase: 60_000, investmentIncome: 0, ordinaryBaseInvestment: 0 }],
      taxableYield: { pool: rates, built: rates }, ...itemize(1, { giving: 45_000 }, false),
    }, { ...joint, retirementState: 'FL' })
    expect(rows[0]!.taxPaid).toBe(0)
  })
})

describe('the 2030 fall of the property tax limit, on the state’s own list', () => {
  const floorIn = (calendarYear: number, giving: number, pay = 90_000) =>
    prepareWorkingYearFloor({ ordinaryBase: pay, investmentIncome: 0, ordinaryBaseInvestment: 0 }, { ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear, priceShift: 0, pricedState: 'NC', minLivingAge: 55, items: { propertyTax: 18_000, stateTax: 0, homeInterest: 0, giving, medical: 0 } })
  it('is named where the state used its list the year before, though the federal return did not', () => {
    // 2029, in 2026's dollars: $18,000 + $11,550 is over the state's deduction, and under the federal one.
    expect(workingYearLawSteps(floorIn(2029, 12_000), floorIn(2030, 12_000))).toMatchObject({ saltCapDrop: false, stateSaltCapDrop: true })
    expect(workingYearLawSteps(floorIn(2029, 3_000), floorIn(2030, 3_000)).stateSaltCapDrop, 'on the standard deduction').toBe(false)
    expect(workingYearLawSteps(floorIn(2028, 12_000), floorIn(2029, 12_000)).stateSaltCapDrop, 'before 2030').toBe(false)
  })
})

describe('giving sent straight from an IRA', () => {
  // The owner is 76 (divisor 23.7): $237,000 owes $10,000, which a $10,000 gift meets.
  const elders: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1950 }, spouse: { birthYear: 1960 }, retirementState: 'NC' }
  const year = (more: TaxYearInputs, household = elders) =>
    stateOf(run({ taxable: 0, pretax: 337_000, roth: 900_000 }, [60_000], { initialPretaxByPerson: [237_000, 100_000], ongoingTaxableGrossUp: [50_000], ...more }, household, true).rows)
  const sent = itemize(1, { giving: 10_000, shares: [1, 1] })

  it('is no income: the same giving in cash leaves the $10,000 withdrawal taxed', () => {
    // $50,000 − $25,500 = $24,500, $977.55. In cash: $60,000 − $25,500 = $34,500, $1,376.55.
    expect(year(sent)).toBeCloseTo(977.55, 6)
    expect(year(itemize(1, { giving: 10_000 }))).toBeCloseTo(1_376.55, 6)
  })
  it('with a loss: $3,000 more comes off', () => {
    expect(year({ ...sent, ...loss(20_000) })).toBeCloseTo(857.85, 6)
  })
  it('Pennsylvania still counts it as a withdrawal: taxed under 60, exempt after', () => {
    const at = (minLivingAge: number) =>
      stateIncomeTax({ state: 'PA', filing: 'mfj', calendarYear: 2026, priceShift: 0, minLivingAge, pretaxDistribution: 5_000, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 0, iraGift: 10_000 })
    expect(at(59)).toBeCloseTo(460.5, 9)
    expect(at(60)).toBe(0)
  })
})

describe('the state’s own itemized list', () => {
  const NONE: ItemizedYear = { propertyTax: 0, stateTax: 0, homeInterest: 0, giving: 0, medical: 0 }
  const list = (e: Parameters<typeof itemize>[1], income = 100_000) => rent(income, 1, joint, itemize(1, e))[0]!

  it('under and equal to the standard deduction: the same tax, to the bit; $1 over: $1 less income', () => {
    const plain = stateOf(rent(100_000, 1, joint)) // $74,500 × 3.99% = $2,972.55
    expect(plain).toBeCloseTo(2_972.55, 6)
    expect(list({ property: 10_000, interest: 5_000 }).taxParts!.stateTax).toBe(plain)
    // $20,000 of home costs, $6,000 given less 0.5% of $100,000: $25,500.
    expect(list({ property: 12_000, interest: 8_000, giving: 6_000 }).taxParts!.stateTax).toBe(plain)
    expect(list({ property: 12_000, interest: 8_000, giving: 6_001 }).taxParts!.stateTax).toBeCloseTo(2_972.55 - 399e-4, 6)
  })

  it('home-loan interest and property tax stop at $20,000 together', () => {
    // $20,000 + $9,500 = $29,500 either way: $70,500, $2,812.95.
    expect(list({ property: 12_000, interest: 8_000, giving: 10_000 }).taxParts!.stateTax).toBeCloseTo(2_812.95, 6)
    expect(list({ property: 30_000, interest: 60_000, giving: 10_000 }).taxParts!.stateTax).toBeCloseTo(2_812.95, 6)
  })

  it('itemizes for the state and not for the federal return', () => {
    // State: $20,000 + $7,500 = $27,500, so $72,500, $2,892.75. Federal: $15,000 + $2,892.75 + $5,000 + $7,500 = $30,392.75,
    // under $32,200 and the $2,000 of giving beside it.
    const r = list({ property: 15_000, interest: 5_000, giving: 8_000 })
    expect(r.taxParts!.stateTax).toBeCloseTo(2_892.75, 6)
    expect(r.taxParts!.itemized).toBeUndefined()
    expect(r.taxParts!.nonItemizerGiving).toBeCloseTo(2_000, 6)
  })

  it('and for the federal return and not for the state', () => {
    // Federal: $5,000 + $6,962.55 of state tax + $38,000. State: $20,000 at most, under $25,500. $174,500 × 3.99%.
    const r = list({ property: 5_000, interest: 38_000 }, 200_000)
    expect(r.taxParts!.stateTax).toBeCloseTo(6_962.55, 6)
    expect(r.taxParts!.itemized!.total).toBeCloseTo(49_962.55, 5)
  })

  it('2031: the federal limit on property tax is $10,000, and every limit is in that year’s own dollars', () => {
    // $10,000 of the property tax and $5,000 of interest sit under the $20,000; giving $20,000 − $500.
    const tax = stateIncomeTax({
      state: 'NC', filing: 'mfj', calendarYear: 2031, priceShift: 0, minLivingAge: 65, pretaxDistribution: 0, conversion: 0, ongoingTaxable: 100_000, realizedGain: 0, ssBenefitTaxable: 0,
      items: { ...NONE, propertyTax: 30_000, homeInterest: 5_000, giving: 20_000 },
    })
    expect(tax).toBeCloseTo((100_000 - (10_000 / level(2031) + 5_000 + 19_500)) * 0.0324, 6)
    // With $30,000 of interest the state's $20,000 binds.
    expect(stateItemizedDeduction({ ...NONE, propertyTax: 30_000, homeInterest: 30_000 }, 100_000, 20_000, 2031, 0)).toBeCloseTo(20_000 / level(2031), 6)
  })

  it('medical costs over 7.5% of federal income, the taxed Social Security in it', () => {
    // $80,000 and $20,000 of taxed benefits: $100,000. $40,000 − $7,500 = $32,500. $47,500 × 3.99%.
    const at: StateTaxYearContext = {
      state: 'NC', filing: 'mfj', calendarYear: 2026, priceShift: 0, minLivingAge: 70, pretaxDistribution: 80_000, conversion: 0, ongoingTaxable: 0, realizedGain: 0, ssBenefitTaxable: 20_000,
      items: { ...NONE, medical: 40_000 },
    }
    expect(stateIncomeTax(at)).toBeCloseTo(1_895.25, 6)
  })

  it('never holds state income tax or the high-income cut, and never passes its ceiling', () => {
    const rnd = mulberry32(41)
    for (let k = 0; k < 2_000; k++) {
      const items: ItemizedYear = { propertyTax: 60_000 * rnd(), stateTax: 30_000 * rnd(), homeInterest: 40_000 * rnd(), giving: 90_000 * rnd(), medical: 90_000 * rnd() }
      const [agi, year] = [1_500_000 * rnd() * rnd(), 2026 + Math.floor(rnd() * 8)]
      const own = stateItemizedDeduction(items, agi, 20_000, year, 0)
      expect(own).toBe(stateItemizedDeduction({ ...items, stateTax: 0 }, agi, 20_000, year, 0))
      expect(own).toBeLessThanOrEqual(stateItemizedCeiling(items, 20_000, year, 0))
      // Giving and medical are the federal list's own.
      const federal = itemizedDeduction(items, agi, 0, Infinity, year, 0)
      expect(own - federal.giving - federal.medical).toBeLessThanOrEqual(20_000 / level(year) + 1e-6)
    }
  })
})

describe('Pennsylvania and Florida', () => {
  it('neither a loss nor a cost moves their tax by a bit', () => {
    const rnd = mulberry32(7)
    for (let k = 0; k < 1_000; k++) {
      const at: StateTaxYearContext = {
        state: rnd() < 0.7 ? 'PA' : 'FL', filing: rnd() < 0.5 ? 'mfj' : 'single', calendarYear: 2026 + Math.floor(rnd() * 20), priceShift: 0, minLivingAge: 50 + Math.floor(rnd() * 30),
        pretaxDistribution: 90_000 * rnd(), conversion: 50_000 * rnd(), ongoingTaxable: 40_000 * rnd(), realizedGain: 30_000 * rnd(), ssBenefitTaxable: 30_000 * rnd(),
      }
      const items: ItemizedYear = { propertyTax: 9_000, stateTax: 500, homeInterest: 12_000, giving: 30_000, medical: 40_000 }
      expect(stateIncomeTax({ ...at, capitalLossTaken: 25_000 * rnd(), items })).toBe(stateIncomeTax(at))
      const gift = 10_000 * rnd()
      expect(stateIncomeTax({ ...at, iraGift: gift })).toBe(stateIncomeTax({ ...at, pretaxDistribution: at.pretaxDistribution + gift }))
    }
  })
})

describe('who hears of it: the ledger’s reach', () => {
  const years = (x: number) => Array.from({ length: 30 }, () => x)
  const costs = (property: number, interest: number, givingReal: number) => ({ propertyTaxReal: years(property), homeInterestReal: years(interest), givingReal })
  const reach = (o: Parameters<typeof stateDeductionsReach>[0]) => stateDeductionsReach({ retirementState: 'NC', ...o }, 2026, 0)
  it('a loss, a gift from an IRA, medical costs, or a list that can pass $12,750', () => {
    expect(reach({ capitalLossCarryover: 1 })).toBe(true)
    expect(reach({ itemized: { ...costs(0, 0, 100), iraGiftShareByPerson: [1] } })).toBe(true)
    expect(reach({ itemized: { ...costs(0, 0, 0), medical: true } })).toBe(true)
    expect(reach({ itemized: costs(8_000, 5_000, 0) })).toBe(true)
    // Prices shrink the deduction to about half in 30 years, so $9,000 of giving passes it in the end. $10,000 of property tax
    // never does: from 2030 its own $10,000 limit shrinks too.
    expect(reach({ itemized: costs(10_000, 0, 0) })).toBe(false)
    expect(reach({ itemized: costs(0, 0, 9_000) })).toBe(true)
  })
  it('nothing entered, or another state', () => {
    expect(reach({})).toBe(false)
    for (const retirementState of ['PA', 'FL', 'elsewhere'] as const) expect(reach({ retirementState, capitalLossCarryover: 50_000 })).toBe(false)
    expect(stateDeductionsReach({ capitalLossCarryover: 50_000 }, 2026, 0)).toBe(false)
  })
})
