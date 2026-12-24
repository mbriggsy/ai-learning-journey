/**
 * Itemized deductions and gifts sent straight from an IRA (`itemized.ts`; lane tax-b5's Build B).
 *
 * THE ORACLE (DND 012) is Schedule A (Form 1040), worked line by line in each test's comment, and the printed 2026 tables
 * (Rev. Proc. 2025-32): joint 10% to $24,800, 12% to $100,800 ($11,600 of tax at that top), 22% to $211,400 ($35,932),
 * 24% to $403,550 ($82,048), 32% to $512,450 ($116,896), 35% to $768,700; single 10% to $12,400, 12% to $50,400
 * ($5,800), 22% to $105,700. Standard deduction $32,200 joint, $16,100 single; $1,650 and $2,050 more a person of 65. The
 * price level is a closed form (`Math.pow`), never the engine's running product. No figure comes from the engine's formula.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { homeInterestAllowed, iraGiftLimitReal, iraGiftsForYear, itemizedDeduction, nonItemizerGiving, saltCapReal } from '@engine/itemized'
import { ledgerRowCashIn, ledgerRowCashOut, ledgerRowEndTotal, ledgerRowMarketGrowth, ledgerRowMoneyIn, ledgerRowMoneyOut, ledgerRowStartTotal, ledgerRunOutYearOf, type AccountBuckets } from '@engine/sequencing'
import { itemizedYearSteady, simulate, steadyFuture, validateParams, type SimOutput } from '@engine/simulate'
import { applyCandidate } from '@engine/solver/candidates'
import { committedIncomeForYear, enumerateSolveCandidates } from '@engine/solver/solveAnchor'
import { mulberry32 } from '@engine/rng'
import { priceShiftFor } from '@engine/priceIndex'
import { bracketsFor, deductionCeiling, deductionStack, federalTaxParts, ordinaryPlusCapitalGainsTax, ordinaryTaxableIncome, taxableSocialSecurity } from '@engine/taxCore'
import { runTaxAwareDecumulation, type Household, type HouseholdYear, type ItemizedPath, type OverlayPerson, type TaxOverlayConfig, type TaxYearInputs, type WorkingYearCashLines, type WorkingYearCheckTerms } from '@engine/taxOverlay'
import { workingYearLedger } from '@engine/workingYearLedger'
import { homeLoanInterestLimit, medicareCostTrend, stateRateForYear } from '@engine/constants'
import { stateIncomeTax } from '@engine/stateTax'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { CareHomeParams, DrawdownPolicy, ItemizedParams, ItemizedYear, LedgerLoopRow, LedgerYearRow, RunOutTailEntry, SimulationParams, SpendingRule } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

const TREND = medicareCostTrend.value
/** The price level of a year from 2026 to 2035 (the printed years' one average rate). */
const level = (year: number): number => Math.pow(1 + TREND.cpiNearTermAvg, year - TREND.anchorYear)

const NONE: ItemizedYear = { propertyTax: 0, stateTax: 0, homeInterest: 0, giving: 0, medical: 0 }
const sixty = (): OverlayPerson => ({ birthYear: 1966 })
const joint: Household = { startCalendarYear: 2026, filing: 'mfj', owner: sixty(), spouse: sixty() }
const nc: Household = { ...joint, retirementState: 'NC' }

interface Entry {
  readonly property?: number
  readonly interest?: number
  readonly giving?: number | readonly number[]
  readonly medical?: true
  readonly care?: number
  readonly shares?: readonly number[]
  readonly idle?: boolean
}
/** The overlay's own input for `years` flat years. */
const itemize = (years: number, e: Entry): { itemized: ItemizedPath } => {
  const flat = (x: number): number[] => Array.from({ length: years }, () => x)
  const giving = typeof e.giving === 'object' ? [...e.giving] : flat(e.giving ?? 0)
  return {
    itemized: {
      entered: {
        propertyTaxReal: flat(e.property ?? 0),
        homeInterestReal: flat(e.interest ?? 0),
        givingReal: Math.max(...giving),
        ...(e.medical === true ? { medical: true as const } : {}),
        ...(e.shares !== undefined ? { iraGiftShareByPerson: e.shares } : {}),
      },
      propertyTax: flat(e.property ?? 0),
      homeInterest: flat(e.interest ?? 0),
      giving,
      care: flat(e.care ?? 0),
      nobodyWorks: Array.from({ length: years }, () => e.idle ?? true),
    },
  }
}
const run = (
  buckets: AccountBuckets,
  net: readonly number[],
  inputs: TaxYearInputs,
  household: Household = joint,
  how: { readonly rmd?: boolean; readonly policy?: DrawdownPolicy } = {},
) => {
  const rows: LedgerLoopRow[] = []
  const config: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: how.rmd ?? false, household }
  const flat = net.map(() => 0)
  const policy = how.policy ?? 'custom'
  const result = runTaxAwareDecumulation(
    buckets, flat, flat, net, 0.6, policy, config, { initialTaxableBasis: buckets.taxable, ...inputs, ledgerOut: rows }, policy === 'custom' ? ['roth', 'taxable', 'pretax'] : undefined,
  )
  return { rows, result }
}
/** A household that lives on rent and pays its tax from Roth: its AGI is the rent. */
const rent = (amount: number, years: number, inputs: TaxYearInputs, household: Household = joint) =>
  run({ taxable: 0, pretax: 0, roth: 5_000_000 }, Array.from({ length: years }, () => 0), { ongoingTaxableGrossUp: Array.from({ length: years }, () => amount), ...inputs }, household)

describe('Schedule A, line by line, a joint 2026 return', () => {
  it('under the state and local cap: $20,000 of property tax, $15,000 of interest, $10,000 given, on $150,000', () => {
    // 5e: $20,000 (under $40,400). 10: $15,000. 14: $10,000 − 0.5% × $150,000 = $9,250. 17: $44,250, over $32,200 + $2,000.
    // Taxable $105,750: $11,600 + 22% of $4,950 = $12,689.
    const r = rent(150_000, 1, itemize(1, { property: 20_000, interest: 15_000, giving: 10_000 })).rows[0]!
    const p = r.taxParts!
    expect(p.itemized).toEqual({ stateAndLocal: 20_000, homeInterest: 15_000, giving: 9_250, medical: 0, cut: 0, total: 44_250 })
    expect(p.nonItemizerGiving).toBeUndefined()
    expect(p.deduction).toBeCloseTo(44_250, 6)
    expect(r.taxPaid).toBeCloseTo(12_689, 6)
  })

  it('over the cap: $50,000 of property tax counts as $40,400', () => {
    // $40,400 + $15,000 + $9,250 = $64,650. Taxable $85,350: $2,480 + 12% of $60,550 = $9,746.
    const r = rent(150_000, 1, itemize(1, { property: 50_000, interest: 15_000, giving: 10_000 })).rows[0]!
    expect(r.taxParts!.itemized!.stateAndLocal).toBe(40_400)
    expect(r.taxPaid).toBeCloseTo(9_746, 6)
  })

  it('the cap phases down by 30% of income over $505,000, to $10,000', () => {
    // $555,000: $40,400 − 30% × $50,000 = $25,400; with $30,000 of interest $55,400. Taxable $499,600: $82,048 + 32% × $96,050.
    const over = rent(555_000, 1, itemize(1, { property: 60_000, interest: 30_000 })).rows[0]!
    expect(over.taxParts!.itemized!.stateAndLocal).toBeCloseTo(25_400, 6)
    expect(over.taxPaid).toBeCloseTo(112_784, 6)
    // $650,000: $40,400 − $43,500 is under $10,000. $40,000 in all. Taxable $610,000: $116,896 + 35% × $97,550.
    const past = rent(650_000, 1, itemize(1, { property: 60_000, interest: 30_000 })).rows[0]!
    expect(past.taxParts!.itemized!.stateAndLocal).toBe(10_000)
    expect(past.taxPaid).toBeCloseTo(151_038.5, 6)
  })

  it('the standard deduction wins with the non-itemizer’s gifts beside it, and loses by the first dollar over both', () => {
    // Itemized $20,000 + $9,250 = $29,250 against $32,200 + $2,000. Taxable $115,800: $11,600 + 22% × $15,000 = $14,900.
    const r = rent(150_000, 1, itemize(1, { property: 20_000, giving: 10_000 })).rows[0]!
    expect(r.taxParts!.itemized).toBeUndefined()
    expect(r.taxParts!.nonItemizerGiving).toBe(2_000)
    expect(r.taxParts!.deduction).toBeCloseTo(34_200, 6)
    expect(r.taxPaid).toBeCloseTo(14_900, 6)
    // $23,500 of property tax makes $32,750: over the standard deduction alone, under it with the gifts.
    const at = (property: number) => rent(150_000, 1, itemize(1, { property, giving: 10_000 })).rows[0]!.taxParts!.itemized?.total
    expect(at(23_500)).toBeUndefined()
    expect(at(24_951)).toBeCloseTo(34_201, 6)
  })

  it('gifts stop at 60% of income: $100,000 given on $50,000 deducts $30,000 less $250', () => {
    expect(rent(50_000, 1, itemize(1, { giving: 100_000, interest: 10_000 })).rows[0]!.taxParts!.itemized!.giving).toBeCloseTo(29_750, 6)
  })

  it('the high-income cut (§68), each side of its smaller-of, on a joint 2026 return', () => {
    // $1,000,000: $10,000 + $50,000 + ($100,000 − $5,000) = $155,000. Income over $768,700 is $231,300, so 2/37 of $155,000.
    const big = rent(1_000_000, 1, itemize(1, { property: 60_000, interest: 50_000, giving: 100_000 })).rows[0]!.taxParts!.itemized!
    expect(big.cut).toBeCloseTo(8_378.378378, 5)
    expect(big.total).toBeCloseTo(146_621.621622, 5)
    // $800,000: $10,000 + $50,000 + $96,000 = $156,000. The excess is $31,300: 2/37 of it is $1,691.89.
    // Taxable $645,691.89: $116,896 + 35% × $133,241.89 = $163,530.66.
    const r = rent(800_000, 1, itemize(1, { property: 60_000, interest: 50_000, giving: 100_000 })).rows[0]!
    expect(r.taxParts!.itemized!.cut).toBeCloseTo(1_691.891892, 5)
    expect(r.taxPaid).toBeCloseTo(163_530.662162, 4)
  })

  it('the senior deduction stands beside either: $12,000 for two people of 65, on $150,000', () => {
    const elders: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1960 }, spouse: { birthYear: 1960 } }
    // Itemized $20,000 + $25,000 = $45,000 over $35,500; and $12,000 more. Taxable $93,000.
    const p = rent(150_000, 1, itemize(1, { property: 20_000, interest: 25_000 }), elders).rows[0]!.taxParts!
    expect(p.deduction).toBeCloseTo(57_000, 6)
    expect(p.seniorBonus).toBeCloseTo(12_000, 6)
    expect(p.itemized!.total).toBe(45_000)
    expect(p.ordinaryTaxable).toBeCloseTo(93_000, 6)
  })

  it('a loan over the balance limit deducts the limit’s share of its interest (Publication 936, Table 1)', () => {
    expect(homeInterestAllowed(60_000, 2 * homeLoanInterestLimit.value)).toBe(30_000)
    expect(homeInterestAllowed(60_000, homeLoanInterestLimit.value)).toBe(60_000)
    expect(() => homeInterestAllowed(1, Number.NaN)).toThrow()
  })
})

describe('the years ahead', () => {
  it('the cap rises 1% a year through 2029, and is $10,000 from 2030, each in its own year’s dollars', () => {
    const { rows } = rent(150_000, 6, itemize(6, { property: 60_000, interest: 40_000 }))
    // §164(b)(7): 2027's $40,804 is also printed on Form W-4 (2027), line 6b.
    const cap = [40_400, 40_804, 41_212.04, 41_624.1604, 10_000, 10_000]
    cap.forEach((dollars, t) => expect(rows[t]!.taxParts!.itemized!.stateAndLocal * level(2026 + t), `${2026 + t}`).toBeCloseTo(dollars, 5))
    // Form W-4 (2027), line 6b: the phase-down starts at $510,050. $10,000 over it takes $3,000.
    const y2027 = priceShiftFor(undefined, 2027, undefined)
    expect(saltCapReal(510_050, 2027, y2027)).toBeCloseTo(40_804, 6)
    expect(saltCapReal(520_050, 2027, y2027)).toBeCloseTo(37_804, 6)
    expect(() => saltCapReal(0, 2025, 0)).toThrow(/2026/)
  })

  it('the non-itemizer’s $2,000 is frozen in dollars, and one person’s is $1,000', () => {
    expect(nonItemizerGiving(5_000, 'mfj', 2030, 0) * level(2030)).toBeCloseTo(2_000, 6)
    expect(nonItemizerGiving(5_000, 'single', 2026, 0)).toBe(1_000)
    expect(nonItemizerGiving(300, 'mfj', 2026, 0)).toBe(300)
  })

  it('after one of them passes, one return keeps the same state and local cap', () => {
    const living: HouseholdYear[] = [{ living: [joint.owner, joint.spouse!] }, { living: [joint.owner] }]
    const { rows } = rent(150_000, 2, { ...itemize(2, { property: 60_000, interest: 20_000, giving: [10_000, 7_000] }), householdYears: living })
    expect(rows.map((r) => r.filing)).toEqual(['mfj', 'single'])
    expect(rows[1]!.taxParts!.itemized!.stateAndLocal * level(2027)).toBeCloseTo(40_804, 5)
    expect(rows[1]!.taxParts!.itemized!.giving).toBeCloseTo(7_000 - 750, 6)
  })
})

describe('medical and long-term care', () => {
  const alone: Household = { startCalendarYear: 2026, filing: 'single', owner: { birthYear: 1946 } }
  it('a care year: $112,000 of care and $8,000 of medical costs on $190,000, over 7.5% of it', () => {
    // Line 4: $120,000 − $14,250 = $105,750, over $18,150. The senior deduction is gone ($6,000 less 6% of $115,000).
    // Taxable $84,250: $5,800 + 22% × $33,850 = $13,247.
    const r = rent(190_000, 1, { ...itemize(1, { medical: true, care: 112_000 }), oopMedical: [8_000] }, alone).rows[0]!
    expect(r.taxParts!.itemized!.medical).toBeCloseTo(105_750, 6)
    expect(r.taxPaid).toBeCloseTo(13_247, 6)
  })

  it('what the HSA paid is not deducted again', () => {
    const r = run({ taxable: 0, pretax: 0, roth: 900_000, hsa: 5_000 }, [20_000], { ongoingTaxableGrossUp: [190_000], hsaOwnerIndex: 0, oopMedical: [8_000], ...itemize(1, { medical: true, care: 112_000 }) }, alone).rows[0]!
    expect(r.hsaSpend).toBe(5_000)
    expect(r.taxParts!.itemized!.medical).toBeCloseTo(100_750, 6)
  })

  it('Medicare’s bill and the other premiums count; a year someone works counts none', () => {
    const year = (idle: boolean) => {
      const inputs = { healthcareEnabled: true, irmaaMagiSeed: [50_000, 50_000], medicareExtrasMonthly: [200], oopMedical: [30_000] }
      return rent(60_000, 1, { ...inputs, ...itemize(1, { medical: true, interest: 20_000, idle }) }, alone).rows[0]!
    }
    const r = year(true)
    const paid = 30_000 + r.premiums.medicare + r.premiums.medicareExtras
    expect(r.premiums.medicareExtras).toBeCloseTo(2_400, 6)
    expect(r.taxParts!.itemized!.medical).toBeCloseTo(paid - 0.075 * r.taxParts!.agi, 6)
    expect(year(false).taxParts!.itemized!.medical).toBe(0)
  })
})

describe('state income tax is one of the costs', () => {
  // $200,000 of income in North Carolina, whose own list is the larger: $20,000 of home costs and $9,000 of giving, so
  // $171,000 × 3.99% = $6,822.90. Line 5e $21,822.90, 10 $12,000, 14 $10,000 − $1,000. $42,822.90 in all. Taxable
  // $157,177.10: $11,600 + 22% × $56,377.10 = $24,002.962.
  const costs: Entry = { property: 15_000, interest: 12_000, giving: 10_000 }

  it('a retired couple', () => {
    const r = rent(200_000, 1, itemize(1, costs), nc).rows[0]!
    expect(r.taxParts!.stateTax).toBeCloseTo(6_822.9, 6)
    expect(r.taxParts!.itemized!.stateAndLocal).toBeCloseTo(21_822.9, 5)
    expect(r.taxPaid).toBeCloseTo(24_002.962 + 6_822.9, 4)
  })

  const pa: Household = { ...joint, retirementState: 'PA' }
  const working = (household: Household, conversion: number, items: boolean, loss?: number, more: Partial<WorkingYearCheckTerms> = {}) => {
    const terms: WorkingYearCheckTerms = { wagesByPerson: [200_000, 0], ongoingGross: 0, ownDeposits: 0, workingYearCost: 90_000, ongoingTaxable: 0, investmentIncome: 0, allAlive: true, ...more }
    const lines: WorkingYearCashLines[] = []
    const { rows } = run({ taxable: 0, pretax: 300_000, roth: 500_000 }, [0], {
      contributions: [{ taxableByPerson: [0, 0], pretaxByPerson: [0, 0], rothByPerson: [0, 0], hsaByPerson: [0, 0] }],
      bridgeYearMask: [true],
      workingYearOutsideIncome: [{ ordinaryBase: 200_000, investmentIncome: 0, ordinaryBaseInvestment: 0 }],
      workingYearCheck: [terms],
      conversions: [conversion],
      ...(items ? itemize(1, { ...costs, idle: false }) : {}),
      ...(loss !== undefined ? { capitalLossCarryover: loss } : {}),
      _workingYearProbe: { checkComposed: (_t, _f, l) => lines.push(l) },
    }, household)
    return { row: rows[0]!, lines: lines[0]! }
  }

  it('a working couple: the tax on the pay itself is the same return’s', () => {
    const { row, lines } = working(nc, 0, true)
    expect(lines.taxOnOutsideIncomeParts.federal).toBeCloseTo(24_002.962, 4)
    expect(lines.taxOnOutsideIncomeParts.state).toBeCloseTo(6_822.9, 6)
    expect(row.taxPaid).toBeCloseTo(0, 6)
  })

  it('…and a $50,000 conversion on top pays what the whole return grows by', () => {
    // $250,000: 14 $8,750, so the state's list is $28,750 and its tax $221,250 × 3.99% = $8,827.875. 5e $23,827.875;
    // $44,577.875. Taxable $205,422.125: $34,616.8675. Less $24,002.962 is $10,613.9055 of federal tax, and $2,004.975 of
    // state tax.
    const { row } = working(nc, 50_000, true)
    expect(row.taxPaid).toBeCloseTo(10_613.9055 + 2_004.975, 4)
    expect(row.taxParts!.itemized!.total).toBeCloseTo(44_577.875, 4)
  })

  it('…with a carried-over loss: $3,000 off income also lifts the gifts’ floor by $15', () => {
    // $197,000 on both returns. State: $197,000 − $20,000 − ($10,000 − $985) = $167,985, $6,702.6015. Federal: $21,702.6015 +
    // $12,000 + $9,015 = $42,717.6015. Taxable $154,282.3985: $11,600 + 22% × $53,482.3985.
    const { federal, state } = working(nc, 0, true, 20_000).lines.taxOnOutsideIncomeParts
    expect(state).toBeCloseTo(6_702.6015, 6)
    expect(federal).toBeCloseTo(23_366.12767, 4)
  })

  it('Pennsylvania’s tax on pay sits in the household’s own cost, so none of it is deducted', () => {
    // No state tax: $15,000 + $12,000 + $9,000 = $36,000. Taxable $164,000: $11,600 + 22% × $63,200 = $25,504.
    expect(working(pa, 0, true).lines.taxOnOutsideIncomeParts.federal).toBeCloseTo(25_504, 4)
  })

  it('…but the tax Pennsylvania’s own line charges is: on the pay of a year between two stops, whose cost holds none of it', () => {
    // 3.07% of $200,000 is $6,140: $42,140 in all. Taxable $157,860: $11,600 + 22% × $57,060 = $24,153.20.
    const { row, lines } = working(pa, 0, true, undefined, { stateTaxedPay: 200_000 })
    expect(lines.taxOnOutsideIncomeParts).toEqual({ federal: expect.closeTo(24_153.2, 4), state: expect.closeTo(6_140, 6) })
    expect(row.taxParts!.itemized!.stateAndLocal).toBeCloseTo(21_140, 6)
    // Pennsylvania takes nothing from a $50,000 conversion after 59½, so 5e stands, and line 14 loses $250. Taxable $208,110:
    // $11,600 + 22% × $107,310 = $35,208.20, less the $24,153.20 the pay owes by itself.
    const more = working(pa, 50_000, true, undefined, { stateTaxedPay: 200_000 }).row
    expect(more.taxPaid).toBeCloseTo(11_055, 4)
    expect(more.taxParts!.itemized!.stateAndLocal).toBeCloseTo(21_140, 6)
  })
})

describe('itemizing and a carried-over loss', () => {
  it('the $3,000 comes off income before Schedule A’s floors', () => {
    // $147,000: $20,000 + $15,000 + ($10,000 − $735) = $44,265. Taxable $102,735: $11,600 + 22% × $1,935 = $12,025.70.
    const r = rent(150_000, 1, { ...itemize(1, { property: 20_000, interest: 15_000, giving: 10_000 }), capitalLossCarryover: 20_000 }).rows[0]!
    expect(r.taxPaid).toBeCloseTo(12_025.7, 6)
    expect(r.taxParts!.capitalLoss!.left).toBeCloseTo(17_000, 6)
  })

  it('the worksheet reads the deduction the year took: $50,000 itemized on $40,000 leaves the whole loss', () => {
    // Worksheet line 1: $40,000 − $3,000 − $50,000 = ($13,000). Line 3: ($13,000) + $3,000, so 0: nothing is used up.
    const costs = itemize(1, { property: 30_000, interest: 20_000 })
    expect(rent(40_000, 1, { ...costs, capitalLossCarryover: 10_000 }).rows[0]!.taxParts!.capitalLoss!.left).toBeCloseTo(10_000, 6)
    // With the standard deduction $4,800 is left, so all $3,000 is.
    expect(rent(40_000, 1, { capitalLossCarryover: 10_000 }).rows[0]!.taxParts!.capitalLoss!.left).toBeCloseTo(7_000, 6)
  })

  it('the year the home is sold: the loss comes off its gain first, Schedule A reads what income is left, and the year after itemizes nothing', () => {
    // The home sells for $900,000, bought for $380,000: $520,000 less the $500,000 a couple leaves out is $20,000 of gain. Its
    // property tax and interest count that year and no more.
    const costs = itemize(2, { property: 20_000, interest: 15_000, giving: 10_000 })
    const selling = (capitalLossCarryover: number) =>
      rent(150_000, 2, {
        itemized: { ...costs.itemized, propertyTax: [20_000, 0], homeInterest: [15_000, 0] },
        capitalLossCarryover,
        oneTimeInflows: [{ year: 2026, cashReal: 0, homeSale: { soldForReal: 900_000, paidDollars: 380_000, excludable: true, deflator: 1 } }],
      }).rows
    // A $60,000 loss: $20,000 off the gain, $3,000 off the rent, $37,000 left. $147,000 of income, so the giving is $10,000 −
    // $735 and line 17 $44,265. Taxable $102,735: $11,600 + 22% × $1,935 = $12,025.70, and no gain to tax.
    const [covers, after] = selling(60_000)
    expect(covers!.taxParts!.capitalLoss).toMatchObject({ gains: expect.closeTo(20_000, 6), other: expect.closeTo(3_000, 6), left: expect.closeTo(37_000, 6) })
    expect(covers!.taxParts!.itemized!.total).toBeCloseTo(44_265, 6)
    expect(covers!.taxPaid).toBeCloseTo(12_025.7, 6)
    expect(after!.taxParts!.itemized).toBeUndefined()
    // A $15,000 loss leaves $5,000 of the gain: $155,000 of income, giving $10,000 − $775, line 17 $44,225. The rent's part,
    // $105,775, owes $11,600 + 22% × $4,975 = $12,694.50. The gain sits over $98,900, so it owes 15%: $750.
    const [part] = selling(15_000)
    expect(part!.taxParts!.itemized!.total).toBeCloseTo(44_225, 6)
    expect(part!.taxParts!.capitalLoss!.left).toBeCloseTo(0, 6)
    expect(part!.taxPaid).toBeCloseTo(13_444.5, 6)
  })
})

/** Every funded year of a zero-return run, by hand from its row: what each account opened with, less what left it. */
const closes = (rows: readonly LedgerLoopRow[]): void => {
  for (const r of rows) {
    const gift = r.iraGift?.total ?? 0
    expect(r.start.pretax - gift - r.conversion - r.draw.pretax - r.rmdToTaxable, `pre-tax t=${r.t}`).toBeCloseTo(r.end.pretax, 4)
    expect(r.start.taxable - r.draw.taxable + r.rmdToTaxable, `taxable t=${r.t}`).toBeCloseTo(r.end.taxable, 4)
    expect(r.start.roth + r.conversion - r.draw.roth, `Roth t=${r.t}`).toBeCloseTo(r.end.roth, 4)
    r.pretaxStartByPerson?.forEach((open, i) => expect(r.pretaxEndByPerson![i]!, `person ${i} t=${r.t}`).toBeLessThanOrEqual(open + 1e-6))
    expect(r.pretaxEndByPerson!.reduce((a, b) => a + b, 0), `split t=${r.t}`).toBeCloseTo(r.end.pretax, 4)
    if (r.iraGift !== undefined) expect(r.iraGift.byPerson.reduce((a, b) => a + b, 0)).toBeCloseTo(gift, 6)
  }
}

describe('gifts straight from an IRA, on runs with no market', () => {
  // The owner is 76 in 2026 (Uniform Lifetime divisor 23.7), the spouse 66: $237,000 owes $10,000, the spouse owes none.
  const elders: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1950 }, spouse: { birthYear: 1960 } }
  const pots: AccountBuckets = { taxable: 0, pretax: 337_000, roth: 900_000 }
  const year = (net: number, e: Entry, more: TaxYearInputs = {}, household = elders, years = 1) =>
    run(pots, Array.from({ length: years }, () => net), {
      initialPretaxByPerson: [237_000, 100_000],
      ongoingTaxableGrossUp: Array.from({ length: years }, () => 50_000),
      ...itemize(years, e),
      ...more,
    }, household, { rmd: true })

  it('a gift that covers the whole required withdrawal: only the one of them old enough gives, and none of it is income', () => {
    const { rows, result } = year(60_000, { giving: 15_000, shares: [1, 1] })
    const r = rows[0]!
    expect(r.iraGift).toEqual({ total: 15_000, byPerson: [15_000, 0], towardRequired: 10_000 })
    expect(r.rmd).toBeCloseTo(10_000, 9)
    expect(r.rmdToTaxable).toBe(0)
    // AGI is the rent alone. $50,000 − ($32,200 + 2 × $1,650 + $12,000) = $2,500 at 10%.
    expect(r.taxParts!.pretaxTaxed).toBe(0)
    expect(r.taxParts!.agi).toBeCloseTo(50_000, 6)
    expect(r.taxParts!.nonItemizerGiving).toBeUndefined()
    expect(r.taxPaid).toBeCloseTo(250, 6)
    // $60,000 of spending holds the $15,000: Roth pays the other $45,000 and the tax.
    expect(r.draw.roth).toBeCloseTo(45_250, 6)
    expect(r.end).toEqual({ taxable: 0, pretax: expect.closeTo(322_000, 6), roth: expect.closeTo(854_750, 6), hsa: 0 })
    expect(result.terminalReal).toBeCloseTo(1_237_000 - 60_000 - 250, 6)
    closes(rows)
    // The same giving in cash: the $10,000 is income, and $2,000 of the gift is deducted beside the standard deduction.
    // $60,000 − $47,500 − $2,000 = $10,500 at 10%.
    const cash = year(60_000, { giving: 15_000 }).rows[0]!
    expect(cash.taxPaid).toBeCloseTo(1_050, 6)
    expect(cash.rmdToTaxable).toBeCloseTo(10_000, 6)
  })

  it('a gift larger than the need stops at the need, and the rest is a cash gift; no need, no gift', () => {
    const r = year(4_000, { giving: 15_000, shares: [1, 1] }).rows[0]!
    expect(r.iraGift).toEqual({ total: 4_000, byPerson: [4_000, 0], towardRequired: 4_000 })
    expect(r.taxParts!.pretaxTaxed).toBeCloseTo(6_000, 9)
    expect(r.taxParts!.nonItemizerGiving).toBe(2_000)
    closes([r])
    expect(year(0, { giving: 15_000, shares: [1, 1] }).rows[0]!.iraGift).toBeUndefined()
  })

  it('income above the year’s spending pays the premiums first: a gift covers only what that left, and none at all where nothing is left', () => {
    // Everyone is on Medicare: two bills of $4,869.60 in all, and a $90,000 pension.
    const at = (incomeAboveSpending: number, convert = 0) =>
      year(0, { giving: 15_000, shares: [1, 1] }, {
        ongoingTaxableGrossUp: [90_000],
        incomeAboveSpending: [incomeAboveSpending],
        healthcareEnabled: true,
        irmaaMagiSeed: [100_000, 100_000],
        ...(convert > 0 ? { conversions: [convert] } : {}),
      }).rows[0]!
    const some = at(3_000)
    expect(some.premiums.medicare).toBeCloseTo(4_869.6, 6)
    expect(some.iraGift!.total).toBeCloseTo(1_869.6, 6)
    expect(some.incomeLeft).toBeCloseTo(0, 6)
    closes([some])
    // Savings pay the tax alone, and the rest of the $15,000 is a cash gift.
    expect(some.draw.roth).toBeCloseTo(some.taxPaid, 4)
    expect(some.taxParts!.nonItemizerGiving).toBe(2_000)
    const none = at(20_000)
    expect(none.iraGift).toBeUndefined()
    expect(none.rmdToTaxable).toBeCloseTo(10_000, 6)
    closes([none])
    // What a conversion is measured against holds the same deduction, so the income left does not move with it.
    expect(none.incomeLeft).toBeGreaterThan(5_000)
    expect(at(20_000, 10_000).incomeLeft).toBeCloseTo(none.incomeLeft!, 4)
  })

  it('with 60% of the money in a 401(k), the IRA’s 40% of the required withdrawal is all a gift can meet', () => {
    const r = year(60_000, { giving: 6_000, shares: [0.4, 0] }).rows[0]!
    expect(r.iraGift!.total).toBe(6_000)
    expect(r.iraGift!.towardRequired).toBeCloseTo(4_000, 9)
    // The 401(k)'s $6,000 still comes out, is taxed, and is kept.
    expect(r.taxParts!.pretaxTaxed).toBeCloseTo(6_000, 9)
    expect(r.rmdToTaxable).toBeCloseTo(6_000, 6)
    expect(r.end.pretax).toBeCloseTo(337_000 - 12_000, 6)
    closes([r])
  })

  it('the yearly limit a person: $111,000 in 2026, $114,000 in 2027, then the chained index', () => {
    const large = (birthYear: number) => run({ taxable: 0, pretax: 3_000_000, roth: 900_000 }, [250_000, 250_000], {
      initialPretaxByPerson: [2_000_000, 1_000_000],
      ...itemize(2, { giving: 400_000, shares: [1, 1] }),
    }, { ...elders, spouse: { birthYear } })
    expect(large(1960).rows[0]!.iraGift!.total).toBe(111_000)
    expect(large(1960).rows[1]!.iraGift!.total * level(2027)).toBeCloseTo(114_000, 5)
    // Two people of the age give up to the limit each; the need of $250,000 is over both.
    expect(large(1952).rows[0]!.iraGift!.byPerson).toEqual([111_000, 111_000])
    expect(iraGiftLimitReal(2030, 0)).toBeCloseTo((114_000 / level(2027)) * 0.9972 ** 3, 6)
  })

  it('it starts the year a person turns 71, and never in a year someone works', () => {
    const at = (birthYear: number, idle = true) =>
      run(pots, [60_000], { initialPretaxByPerson: [237_000, 100_000], ...itemize(1, { giving: 15_000, shares: [1, 1], idle }) }, { ...elders, owner: { birthYear } }).rows[0]!.iraGift
    expect(at(1956)).toBeUndefined()
    expect(at(1955)!.total).toBe(15_000)
    expect(at(1955, false)).toBeUndefined()
  })

  it('North Carolina leaves the gift out of income too', () => {
    // ($50,000 − $25,500) × 3.99% = $977.55. With the $10,000 taken and given in cash, $1,376.55.
    const at = (shares: { shares?: readonly number[] }) => year(60_000, { giving: 10_000, ...shares }, {}, { ...elders, retirementState: 'NC' }).rows[0]!.taxParts!.stateTax
    expect(at({ shares: [1, 1] })).toBeCloseTo(977.55, 6)
    expect(at({})).toBeCloseTo(1_376.55, 6)
  })

  it('a survivor gives from what rolled over: the IRA share blends by dollars', () => {
    // The owner's $237,000 is all IRA, the spouse's $100,000 none. The owner gives $15,000 and passes; the survivor, 77, holds
    // $222,000 of IRA in $322,000. Divisor at 77: 22.9.
    const both: Household = { ...elders, spouse: { birthYear: 1950 } }
    const living: HouseholdYear[] = [{ living: [both.owner, both.spouse!] }, { living: [both.spouse!] }]
    const { rows } = run(pots, [100_000, 400_000], { initialPretaxByPerson: [237_000, 100_000], householdYears: living, ...itemize(2, { giving: [15_000, 90_000], shares: [1, 0] }) }, both, { rmd: true })
    const opened = rows[1]!.pretaxStartByPerson![1]!
    expect(rows[1]!.pretaxStartByPerson![0]).toBe(0)
    // Year 1's gift met the owner's $10,000; the spouse's own 100,000 ÷ 23.7 came out and was kept as savings.
    expect(opened).toBeCloseTo(322_000 - 100_000 / 23.7, 6)
    const share = 222_000 / opened
    expect(rows[1]!.iraGift!.towardRequired).toBeCloseTo((share * opened) / 22.9, 6)
    closes(rows)
  })

  it('a conversion of everything takes what the gift left', () => {
    const r = year(60_000, { giving: 15_000, shares: [1, 1] }, { conversions: [1_000_000] }).rows[0]!
    expect(r.conversion).toBeCloseTo(337_000 - 15_000, 6)
    expect(r.end.pretax).toBeCloseTo(0, 6)
    closes([r])
  })

  it('the marketplace limit: a $10,000 gift keeps the discount that the required withdrawal would have cost', () => {
    // The spouse, 60, buys marketplace cover. The limit for two is $84,600. $78,000 of rent and $10,000 of withdrawal is over it.
    const younger: Household = { ...elders, spouse: { birthYear: 1966 } }
    const at = (shares: { shares?: readonly number[] }) =>
      run(pots, [40_000], {
        initialPretaxByPerson: [237_000, 100_000], ongoingTaxableGrossUp: [78_000], healthcareEnabled: true, enrolledPremium: [14_000], slcsp: [14_000], irmaaMagiSeed: [60_000, 60_000],
        ...itemize(1, { giving: 10_000, property: 30_000, interest: 15_000, ...shares }),
      }, younger, { rmd: true }).rows[0]!
    const cash = at({})
    const gift = at({ shares: [1, 1] })
    // The spouse is 16 years younger, so the joint life divisor asks for less than $10,000.
    expect(cash.acaIncome).toBeCloseTo(78_000 + cash.rmd, 6)
    expect(cash.acaIncome).toBeGreaterThan(84_600)
    expect(cash.premiums.acaNet).toBe(14_000)
    expect(gift.acaIncome).toBeCloseTo(78_000, 6)
    expect(gift.premiums.acaNet).toBeLessThan(9_000)
    expect(gift.taxParts!.itemized!.medical).toBe(0)
  })

  it('the 3.8% line: a gift lowers the income over it; itemizing does not', () => {
    // $250,000 of rent, $40,000 of it investment income, and the $10,000 withdrawal: 3.8% of $10,000. Given away: nothing.
    const rentals = { ongoingTaxableGrossUp: [250_000], ongoingInvestmentGrossUp: [40_000] }
    const at = (e: Entry) => year(60_000, e, rentals).rows[0]!.taxParts!.surtax
    expect(at({ giving: 10_000 })).toBeCloseTo(380, 6)
    expect(at({ giving: 10_000, property: 40_000, interest: 30_000 })).toBeCloseTo(380, 6)
    expect(at({ giving: 10_000, shares: [1, 1] })).toBe(0)
  })

  it('required withdrawals first, then by the room left', () => {
    const person = (pretax: number, required: number, iraShare = 1) => ({ pretax, required, iraShare })
    expect(iraGiftsForYear(6_000, [person(100_000, 9_000), person(100_000, 3_000)], 111_000)!.byPerson).toEqual([4_500, 1_500])
    // $12,000 meets both; the other $8,000 splits by the room left, $20,000 and $60,000.
    const both = iraGiftsForYear(20_000, [person(29_000, 9_000), person(63_000, 3_000)], 111_000)!
    expect(both.byPerson).toEqual([11_000, 9_000])
    expect(both.requiredMet).toEqual([9_000, 3_000])
    expect(iraGiftsForYear(5_000, [undefined, undefined], 111_000)).toBeUndefined()
  })
})

describe('the fills stop at or under a bracket edge', () => {
  const costs = itemize(1, { property: 20_000, interest: 25_000, giving: 12_000 })
  const year = (inputs: TaxYearInputs, policy: DrawdownPolicy) => {
    const { rows } = run({ taxable: 900_000, pretax: 900_000, roth: 0 }, [150_000], { ongoingTaxableGrossUp: [100_000], ...costs, ...inputs }, nc, { policy })
    return rows[0]!
  }
  it('the bracket-fill order lands under the 12% top, by no more than the state tax it could not count', () => {
    const r = year({}, 'bracket-fill')
    expect(r.draw.taxable).toBeGreaterThan(0)
    expect(r.bracketIncome).toBeLessThanOrEqual(100_800 + 1e-6)
    expect(r.bracketIncome).toBeGreaterThanOrEqual(100_800 - r.taxParts!.stateTax - 1e-6)
  })
  it('a conversion to the 22% top fills to the dollar, the state tax counted', () => {
    const r = year({ conversions: [{ line: 'bracket-22' }] }, 'taxable-first')
    expect(r.bracketIncome).toBeLessThanOrEqual(211_400)
    expect(r.bracketIncome).toBeGreaterThan(211_400 - 2)
  })
})

describe('after a run-out', () => {
  it('nothing is given and the standard deduction stands, whatever the run entered', () => {
    const tail = (inputs: TaxYearInputs) => {
      const out: RunOutTailEntry[] = []
      run({ taxable: 0, pretax: 0, roth: 60_000 }, [50_000, 50_000, 50_000, 50_000], { ongoingTaxableGrossUp: [150_000, 150_000, 150_000, 150_000], ...inputs, runOutTailOut: out })
      return out
    }
    const items = tail(itemize(4, { property: 20_000, interest: 30_000, giving: 10_000 }))
    const plain = tail({})
    expect(items[0]!.kind).toBe('run-out')
    expect(items.filter((e) => e.kind === 'retired').length).toBeGreaterThan(0)
    expect(items.filter((e) => e.kind === 'retired')).toEqual(plain.filter((e) => e.kind === 'retired' && items.some((x) => x.t === e.t && x.kind === 'retired')))
  })
})

// ===========================================================================
// THROUGH `simulate`: the parts a path moves, and the readers of a run.
// ===========================================================================

type Seed = keyof typeof DEV_SEEDS
const spine = (key: Seed): SimulationParams => buildSpineParams(DEV_SEEDS[key])!
const dated = (key: Seed, offset: number): SimulationParams => buildCandidateParams(buildDateInput(DEV_SEEDS[key])!, offset, 100)
/** A dev seed's plan with something in every box. */
const withItems = (p: SimulationParams, over: Partial<ItemizedParams> = {}): SimulationParams => {
  const years = <T,>(f: (t: number) => T): T[] => Array.from({ length: p.maxHorizonYears }, (_, t) => f(t))
  const canGive = p.overlay!.pretaxByPerson?.some((x) => x > 0) === true
  const itemized: ItemizedParams = {
    propertyTaxReal: years(() => 21_000),
    homeInterestReal: years((t) => (t < 8 ? 14_000 : 0)),
    givingReal: 9_000,
    medical: true,
    careCounts: true,
    ...(canGive ? { iraGiftShareByPerson: p.people.map(() => 0.6) } : {}),
    ...over,
  }
  return { ...p, overlay: { ...p.overlay!, itemized } }
}
const resolved = (o: SimOutput) => {
  if (o.indeterminate || o.infeasible) throw new Error(o.reason)
  return o.distribution
}
type Track = 'full' | 'floor' | 'rule'
const tableOf = (params: SimulationParams, ledgerTrack: Track = 'full'): readonly LedgerYearRow[] => {
  const one = { ...params, paths: 1 }
  return resolved(simulate(one, 11, { namedFuture: steadyFuture(one), ledgerRows: true, ledgerTrack })).ledgerRows!
}

/** Each row's taxes add up to the charge, its income to its AGI, and its money in to its money out. */
const addsUp = (rows: readonly LedgerYearRow[]): void => {
  expect(rows.length).toBeGreaterThan(0)
  for (const r of rows) {
    const p = r.taxParts
    if (p !== undefined) {
      const charged = r.taxPaid + (r.workingYear?.taxOnOutsideIncome ?? 0)
      expect(p.ordinaryTax + p.gainsTax + p.surtax + p.stateTax + p.unknownKindTax, `tax t=${r.t}`).toBeCloseTo(charged, 1)
      const pay = r.payTaxableByPerson.reduce((a, b) => a + b, 0)
      const other = r.otherIncomeByPerson.reduce((a, b) => a + b.taxable, 0)
      expect(pay + other + p.enteredInvestment + p.pretaxTaxed + r.conversion + p.inheritedTaxed + p.interest + p.gain + p.socialSecurityTaxed, `AGI t=${r.t}`).toBeCloseTo(p.agi, 2)
      expect(Math.max(0, p.agi - p.deduction), `taxable t=${r.t}`).toBeCloseTo(p.ordinaryTaxable + p.gainTaxable, 2)
      expect(p.ordinaryTaxable, `bracket income t=${r.t}`).toBeCloseTo(r.bracketIncome, 2)
      if (p.itemized !== undefined) {
        const i = p.itemized
        expect(i.stateAndLocal + i.homeInterest + i.giving + i.medical - i.cut).toBeCloseTo(i.total, 6)
        expect(i.total + p.seniorBonus).toBeCloseTo(p.deduction, 6)
        expect(p.nonItemizerGiving).toBeUndefined()
      }
    }
    if (r.ranOut) continue
    const gift = r.iraGift?.total ?? 0
    expect((r.start.pretax - gift - r.conversion - r.draw.pretax - r.rmdToTaxable) * r.growthScale + r.contribution.pretax, `pre-tax t=${r.t}`).toBeCloseTo(r.end.pretax, 2)
    expect(ledgerRowStartTotal(r) - ledgerRowMoneyOut(r) + ledgerRowMarketGrowth(r)! + ledgerRowMoneyIn(r), `total t=${r.t}`).toBeCloseTo(ledgerRowEndTotal(r), 1)
    const out = ledgerRowCashOut(r)
    if (out !== undefined) expect(Math.abs(ledgerRowCashIn(r) - out - r.incomeNotKept), `cash t=${r.t}`).toBeLessThanOrEqual(2)
  }
}

describe('dev seeds with every box filled', () => {
  it.each<[Seed]>([['retired'], ['budget'], ['health'], ['healthnc'], ['pa'], ['surplus'], ['homesale'], ['inherited'], ['failing']])('%s: nobody works; it runs, adds up, and the solver takes it', (key) => {
    const p = withItems(spine(key))
    expect(validateParams(p)).toBeNull()
    const d = resolved(simulate({ ...p, paths: 40 }, 5, { healthReadout: true }))
    // (`failing` funds no year on these futures, so its readout has no cost to show.)
    if (p.overlay!.healthcareEnabled === true && key !== 'failing') expect(d.healthReadout!.byYear[0]!.itemizedP50!.propertyTax).toBe(21_000)
    const rows = tableOf(p)
    addsUp(rows)
    expect(rows.some((r) => r.taxParts!.itemized !== undefined), 'a year itemizes').toBe(true)
    const set = enumerateSolveCandidates(p)
    if (set === null) return
    const converts = set.candidates.filter((c) => c.conversion !== null)
    for (const candidate of [set.candidates[0]!, ...converts.slice(0, 2)]) resolved(simulate({ ...applyCandidate(p, candidate), paths: 10 }, 5))
  })

  it.each<[Seed]>([['dip'], ['datenc'], ['tablewidest'], ['datesavedtypedpension']])('%s: while someone works, and the money picture reads the run’s own year', (key) => {
    const p = withItems(dated(key, 4))
    resolved(simulate({ ...p, paths: 20 }, 5))
    const rows = tableOf(p)
    addsUp(rows)
    const first = rows[0]!
    expect(first.workingYear).toBeDefined()
    // The picture's own year 0, on the same deduction as the row's.
    const picture = workingYearLedger({ params: { ...p, paths: 1 }, draftEvents: [] })
    expect(picture.year0.goingOut.taxOnOutsideIncome.exact).toBeCloseTo(first.workingYear!.taxOnOutsideIncome, 6)
    expect(rows.every((r) => r.workingYear === undefined || (r.iraGift === undefined && (r.taxParts!.itemized?.medical ?? 0) === 0))).toBe(true)
  })

  it('the years between two stops, in Pennsylvania: the return deducts the state tax the row charges, a purchase moves nothing, and nobody’s medical costs or IRA giving count', () => {
    const draft = (purchase: boolean): ScenarioDraft => ({
      ...DEV_SEEDS.dip,
      retirementState: 'PA',
      laterStop: { personIndex: 1, years: 4, coversBoth: true, spendingStarts: 'first-stop' },
      ...(purchase ? { purchases: [{ id: 'car', name: 'New car', year: DEV_SEEDS.dip.startCalendarYear + 5, amount: 40_000 }] } : {}),
    })
    const rowsOf = (purchase: boolean): readonly LedgerYearRow[] => {
      const p = buildCandidateParams(buildDateInput(draft(purchase))!, 4, 1)
      const years = (x: number): number[] => Array.from({ length: p.maxHorizonYears }, () => x)
      return tableOf(withItems(p, { propertyTaxReal: years(3_000), homeInterestReal: years(45_000) }))
    }
    const rows = rowsOf(true)
    addsUp(rows)
    const between = rows.filter((r) => r.workingYear !== undefined && r.t >= 4)
    expect(between.map((r) => r.purchaseCost ?? 0), '[premise] four years, one with the car').toEqual([0, 40_000, 0, 0])
    const without = rowsOf(false)
    for (const r of between) {
      const parts = r.taxParts!
      expect(parts.stateTax, `t=${r.t}`).toBeGreaterThan(500)
      expect(parts.itemized!.stateAndLocal, `t=${r.t}`).toBeCloseTo(3_000 + parts.stateTax, 4)
      expect([parts.itemized!.medical, r.iraGift], `t=${r.t}`).toEqual([0, undefined])
      expect(r.workingYear!.taxOnOutsideIncome, `t=${r.t}`).toBeCloseTo(without[r.t]!.workingYear!.taxOnOutsideIncome, 6)
    }
  })

  it('a survivor gives the survivor’s spending share, and pays the same property tax', () => {
    const p = withItems(spine('retired'), { propertyTaxReal: Array.from({ length: spine('retired').maxHorizonYears }, () => 39_000), givingReal: 20_000, medical: undefined, careCounts: undefined, iraGiftShareByPerson: undefined })
    const rows = tableOf(p)
    const given = (r: LedgerYearRow) => r.taxParts!.itemized!.giving + 0.005 * r.taxParts!.agi
    const pair = rows.find((r) => r.filing === 'mfj' && r.taxParts!.itemized !== undefined)!
    const one = rows.find((r) => r.filing === 'single' && r.t < 4 + rows.findIndex((x) => x.filing === 'single'))!
    expect(given(pair)).toBeCloseTo(20_000, 6)
    expect(given(one)).toBeCloseTo(20_000 * p.survivorSpendingRatio, 6)
  })

  it('the essentials pass gives nothing, in cash or from an IRA, and still deducts the property tax', () => {
    const p = withItems(spine('budget'))
    const full = tableOf(p)
    const floor = tableOf(p, 'floor')
    addsUp(floor)
    expect(full.some((r) => r.iraGift !== undefined)).toBe(true)
    expect(floor.some((r) => r.iraGift !== undefined || r.taxParts!.nonItemizerGiving !== undefined || (r.taxParts!.itemized?.giving ?? 0) > 0)).toBe(false)
    expect(floor.some((r) => (r.taxParts!.itemized?.stateAndLocal ?? 0) > 0)).toBe(true)
  })

  it('a spending style’s cut takes the giving down with the need, never up', () => {
    const base = { ...withItems(spine('retired')), stockWeight: 0.8 }
    const rule: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0.3, upperShare: 0.3 }
    const p: SimulationParams = { ...base, spendingRule: base.budget === undefined ? { ...rule, holdFigureReal: 0.4 * base.annualSpendingReal } : rule, paths: 1 }
    const future = { stockZ: Array.from({ length: p.maxHorizonYears }, (_, t) => (t < 4 ? -2 : 1.5)), bondZ: new Array<number>(p.maxHorizonYears).fill(0), longevityU: p.people.map(() => 0.5) }
    const track = (ledgerTrack: Track) => resolved(simulate(p, 7, { namedFuture: future, ledgerRows: true, ledgerTrack })).ledgerRows!
    const entered = track('full')
    let cuts = 0
    let raises = 0
    track('rule').forEach((r, k) => {
      const e = entered[k]
      if (e === undefined || e.ranOut || r.ranOut || e.filing !== 'mfj') return
      const income = (x: LedgerYearRow) => x.socialSecurity + x.otherIncomeByPerson.reduce((a, b) => a + b.gross, 0)
      const need = (x: LedgerYearRow) => Math.max(0, x.spending! - income(x))
      const given = r.iraGift?.total ?? 0
      const eligible = r.t >= 71 - p.people[0]!.currentAge
      if (!eligible || !(need(e) > 0)) return
      const ratio = need(r) / need(e)
      expect(given, `t=${r.t}`).toBeCloseTo(9_000 * Math.min(1, ratio), 4)
      if (ratio < 0.99) cuts++
      if (ratio > 1.01) raises++
    })
    expect(cuts, 'a cut year').toBeGreaterThan(0)
    expect(raises, 'a raised year').toBeGreaterThan(0)
  })

  it('a care year is deducted only with the second yes', () => {
    const care = (careCounts: true | undefined) => {
      const base = withItems(spine('retired'), { careCounts })
      const costs = Array.from({ length: base.maxHorizonYears }, () => 90_000)
      return tableOf({ ...base, longTermCare: base.people.map(() => ({ years: 2, costByYearReal: costs })) } as SimulationParams)
    }
    const yes = care(true).find((r) => (r.careCost ?? 0) > 0 && !r.ranOut)!
    const no = care(undefined).find((r) => r.t === yes.t)!
    expect(yes.taxParts!.itemized!.medical).toBeGreaterThan(70_000)
    expect(no.taxParts!.itemized?.medical ?? 0).toBeLessThan(20_000)
  })

  it('the care card’s boxes: a cost the stopped expenses held is not deducted, and a home sold when care begins ends its property tax and interest after that year', () => {
    const boxed = (boxes: Omit<CareHomeParams, 'inCareHome'>): readonly LedgerYearRow[] => {
      const base = spine('retired')
      const years = (x: number): number[] => Array.from({ length: base.maxHorizonYears }, () => x)
      const p = withItems(base, { propertyTaxReal: years(3_000), homeInterestReal: years(45_000), givingReal: 20_000, medical: undefined, careCounts: undefined })
      const rows = tableOf({ ...p, longTermCare: base.people.map(() => ({ years: 3, costByYearReal: years(60_000) })), careHome: { inCareHome: [true, true], ...boxes } })
      addsUp(rows)
      // The last three years of the one who lives longer: everyone still living is in a care home.
      const late = rows.slice(-3)
      expect(late.map((r) => [r.filing, r.ranOut, r.careCost]), '[premise]').toEqual(late.map(() => ['single', false, 60_000]))
      return rows.slice(-4)
    }
    const read = (r: LedgerYearRow) => ({
      home: r.taxParts!.itemized === undefined ? null : [r.taxParts!.itemized.stateAndLocal - r.taxParts!.stateTax, r.taxParts!.itemized.homeInterest].map((x) => Math.round(x)),
      gives: r.iraGift !== undefined,
    })
    const goesOn = { home: [3_000, 45_000], gives: true }
    const sale = { soldForReal: 500_000, cashReal: 500_000, paidDollars: 200_000, deflatorByYear: Array.from({ length: spine('retired').maxHorizonYears }, () => 1) }
    // The loan's payments go on, so its interest still counts; the property tax and the giving are no longer spent.
    const stopped = { home: [0, 45_000], gives: false }
    expect(boxed({ stopLiving: { heldMedicalReal: 5_000 } }).map(read)).toEqual([goesOn, stopped, stopped, stopped])
    // Sold in the first of the three. The expenses go on, so the giving does.
    const sold = { home: null, gives: true }
    expect(boxed({ homeSale: { ...sale, excludable: true } }).map(read)).toEqual([goesOn, goesOn, sold, sold])
    expect(boxed({ homeSale: { ...sale, excludable: false } }).map(read), 'not the main home').toEqual([goesOn, goesOn, goesOn, goesOn])
  })

  it.each<[Track]>([['full'], ['floor']])('a run-out on the %s table: the year adds up as paid, and the later years are priced', (ledgerTrack) => {
    // `budget` at four times its spending, so a year with gifts from an IRA is the one that runs out.
    const base = withItems(spine('budget'))
    const more = (xs: readonly number[]) => xs.map((x) => 2.2 * x)
    const p: SimulationParams = { ...base, paths: 1, annualSpendingReal: 2.2 * base.annualSpendingReal, budget: { ...base.budget!, sticky: more(base.budget!.sticky), scalableEssentials: more(base.budget!.scalableEssentials), discretionary: more(base.budget!.discretionary) } }
    const d = resolved(simulate(p, 11, { namedFuture: steadyFuture(p), ledgerRows: true, ledgerTrack }))
    const last = d.ledgerRows!.at(-1)!
    expect(last.ranOut).toBe(true)
    expect(last.iraGift !== undefined).toBe(ledgerTrack === 'full')
    const paid = ledgerRunOutYearOf(d.ledgerAfterRunOut ?? null)!
    expect(Math.abs(ledgerRowCashIn(last) - ledgerRowCashOut(last, paid)! - paid.incomeLeft)).toBeLessThanOrEqual(2)
    expect(d.ledgerAfterRunOut).toHaveProperty('years')
  })
})

describe('the solver’s frames and the refusals', () => {
  it('year 0 of the frame is the run’s own costs less what it cannot know, and a gift is out of its required withdrawal', () => {
    const p = withItems(spine('retired'), { medical: undefined, careCounts: undefined })
    const frame = committedIncomeForYear(p, 0)
    const row = tableOf(p)[0]!
    expect(frame.committedItems!.stateTax).toBe(0)
    expect(frame.committedItems!.giving).toBeCloseTo(9_000 - (row.iraGift?.total ?? 0), 6)
    expect(itemizedYearSteady({ ...p, overlay: { ...p.overlay!, itemized: undefined } }, 0)).toBeUndefined()
  })

  it('in the year someone turns 65 partway through, the frame counts the premiums of their months on Medicare, as the run charges them', () => {
    // `health` with one of them 63 and $300 a month beyond Part B: 65 comes in 2028. Born in August, Medicare starts there and
    // five of the twelve months are charged; born in January, all twelve.
    const extrasOf = (birthMonth: number) => {
      const base = spine('health')
      const people = base.people.map((x, i) => (i === 0 ? { ...x, currentAge: 63, birthYear: base.overlay!.startCalendarYear - 63, birthMonth } : { ...x, currentAge: 60, birthYear: base.overlay!.startCalendarYear - 60 }))
      const { oopMedical: _paid, medicareOnsetSimYear: _at65, ...overlay } = base.overlay!
      const p = withItems({ ...base, people, overlay: { ...overlay, medicareExtrasMonthly: [300, 0] } }, { careCounts: undefined })
      return { frame: itemizedYearSteady(p, 2)!.items.medical, run: tableOf(p)[2]!.premiums.medicareExtras }
    }
    const [august, january] = [extrasOf(8), extrasOf(1)]
    expect(january.frame).toBeGreaterThanOrEqual(3_600)
    expect(august.frame).toBeCloseTo((january.frame * 5) / 12, 6)
    expect([august.frame, january.frame]).toEqual([expect.closeTo(august.run, 6), expect.closeTo(january.run, 6)])
  })

  it('where income covers the spending, the frame’s required withdrawal is never under what the run’s gift leaves', () => {
    // `retired` at 75, all of it in IRAs, giving $20,000 a year. At $30,000 of spending Social Security pays it all and Medicare's
    // bill too, so nothing leaves an IRA; at $78,000 the need is nearly the whole gift.
    const elder = (annualSpendingReal: number): SimulationParams => {
      const base = DEV_SEEDS.retired
      const people = base.people.map((p) => ({ ...p, birthYear: base.startCalendarYear - 75, currentAge: 75 })) as unknown as typeof base.people
      return withItems(buildSpineParams({ ...base, annualSpendingReal, people })!, { givingReal: 20_000, iraGiftShareByPerson: [1, 1] })
    }
    for (const spending of [30_000, 78_000]) {
      const row = tableOf(elder(spending))[0]!
      const met = row.iraGift?.towardRequired ?? 0
      expect(met > 0, '[test setup] only the higher spending has a gift').toBe(spending === 78_000)
      const left = row.rmd - met
      const frame = committedIncomeForYear(elder(spending), 0).rmd
      expect(frame, `${spending}`).toBeGreaterThanOrEqual(left - 1e-6)
      expect(frame, `${spending}`).toBeLessThanOrEqual(row.rmd)
    }
    expect(committedIncomeForYear(elder(78_000), 0).rmd).toBeLessThan(tableOf(elder(78_000))[0]!.rmd - 15_000)
    // Saved in place of spent, the income left over is no reason to give more: the need is still $0.
    const p = elder(30_000)
    const saves = tableOf({ ...p, overlay: { ...p.overlay!, retiredIncomeSaved: true } })
    addsUp(saves)
    expect(saves[0]!.incomeSaved).toBeGreaterThan(1_000)
    expect(saves[0]!.iraGift).toBeUndefined()
  })

  it('refuses what is malformed, and an entry with nothing in it', () => {
    const p = spine('retired')
    const h = p.maxHorizonYears
    const zeros = Array.from({ length: h }, () => 0)
    const ok: ItemizedParams = { propertyTaxReal: zeros, homeInterestReal: zeros, givingReal: 5_000 }
    const say = (itemized: ItemizedParams, overlay: Partial<NonNullable<SimulationParams['overlay']>> = {}) => validateParams({ ...p, overlay: { ...p.overlay!, ...overlay, itemized } })
    expect(say(ok)).toBeNull()
    expect(say({ ...ok, givingReal: 0 })).toMatch(/one OFF shape/)
    expect(say({ ...ok, givingReal: Number.NaN })).toMatch(/givingReal/)
    expect(say({ ...ok, propertyTaxReal: zeros.slice(1) })).toMatch(/propertyTaxReal/)
    expect(say({ ...ok, homeInterestReal: zeros.map(() => -1) })).toMatch(/homeInterestReal/)
    expect(say({ ...ok, careCounts: true })).toMatch(/careCounts needs medical/)
    expect(say({ ...ok, iraGiftShareByPerson: p.people.map(() => 2) })).toMatch(/0 to 1/)
    expect(say({ ...ok, iraGiftShareByPerson: p.people.map(() => 0) })).toMatch(/one OFF shape/)
    expect(say({ ...ok, iraGiftShareByPerson: p.people.map(() => 1) }, { pretaxByPerson: undefined })).toMatch(/pre-tax split/)
    expect(say(ok, { taxEnabled: false })).toMatch(/tax on/)
    expect(() => rent(1, 1, itemize(1, {}))).toThrow(/one OFF shape/)
  })

  it('turning 65 is no event in a working year that itemizes past the senior deduction’s last year', () => {
    // `date`'s picture eight years out: one turns 65 in 2031, the other in 2033, both after 2028.
    const base = dated('date', 8)
    const events = (p: SimulationParams) => workingYearLedger({ params: { ...p, paths: 1 }, draftEvents: [] }).laterYears.flatMap((y) => y.events.filter((e) => e.code === 'turns65').map(() => y.calendarYear))
    const heavy = withItems(base, { propertyTaxReal: Array.from({ length: base.maxHorizonYears }, () => 60_000), homeInterestReal: Array.from({ length: base.maxHorizonYears }, () => 60_000) })
    expect(events(base)).toEqual([2031, 2033])
    expect(events(heavy)).toEqual([])
    // Both four years older: 2027 and 2029. An itemizing 2027 still gains the senior deduction at 65; 2029 gains nothing.
    const older = (p: SimulationParams, by: number): SimulationParams => ({
      ...p,
      people: p.people.map((x) => ({ ...x, currentAge: x.currentAge + by, birthYear: x.birthYear - by, retirementAge: x.retirementAge + by, socialSecurityClaimAge: Math.min(70, x.socialSecurityClaimAge + by) })),
    })
    expect(events(older(base, 4))).toEqual([2027, 2029])
    expect(events(older(heavy, 4))).toEqual([2027])
  })
})

describe('the state and local cap falls to $10,000 in 2030, in the working-year picture', () => {
  const years = (p: SimulationParams, x: number) => Array.from({ length: p.maxHorizonYears }, () => x)
  /** `tablewidest` still working in 2030, with $30,000 of property tax and $30,000 of interest a year, and so much more cost. */
  const picture = (property: number, more = 0) => {
    const base = dated('tablewidest', 8)
    const accumulation = { ...base.overlay!.accumulation!, workingYearCostReal: base.overlay!.accumulation!.workingYearCostReal! + more }
    const p: SimulationParams = { ...base, paths: 1, overlay: { ...base.overlay!, accumulation, ...(property > 0 ? { itemized: { propertyTaxReal: years(base, property), homeInterestReal: years(base, 30_000), givingReal: 0 } } : {}) } }
    return workingYearLedger({ params: p, draftEvents: [] })
  }
  const eventsIn = (l: ReturnType<typeof picture>, year: number) => l.laterYears.find((y) => y.calendarYear === year)?.events.map((e) => e.code)

  it('2030 is named by it where the year before deducted more than the new cap', () => {
    const l = picture(30_000)
    const cash = (year: number) => l.workingYears.find((y) => y.calendarYear === year)!.cash
    expect(cash(2029) - cash(2030), '[test setup] the year keeps thousands less').toBeGreaterThan(3_000)
    expect(eventsIn(l, 2030)).toEqual(['saltCapDrop'])
    expect(l.laterYears.flatMap((y) => y.events).filter((e) => e.code === 'saltCapDrop')).toHaveLength(1)
  })

  it('a 2030 it alone makes short is never called small changes', () => {
    const whole = picture(30_000)
    const left = whole.workingYears.find((y) => y.calendarYear === 2030)!.cash
    expect(eventsIn(picture(30_000, left + 500), 2030)).toEqual(['saltCapDrop'])
  })

  it('no such year on the standard deduction, or under the new cap', () => {
    for (const l of [picture(0), picture(5_000)]) expect(eventsIn(l, 2030)?.includes('saltCapDrop') ?? false).toBe(false)
  })
})

// ===========================================================================
// THE GROSS-UP: the slope of each part, and convergence (the ITEMIZING_MAX_PASSES comment).
// ===========================================================================
describe('the tax gross-up', () => {
  const ARMS: Readonly<Record<string, ItemizedYear>> = {
    medical: { ...NONE, medical: 400_000 },
    'state and local': { ...NONE, propertyTax: 60_000, homeInterest: 30_000 },
    giving: { ...NONE, giving: 300_000 },
    'the cut': { ...NONE, homeInterest: 200_000 },
    all: { propertyTax: 60_000, stateTax: 0, homeInterest: 60_000, giving: 60_000, medical: 400_000 },
  }
  /** What one more pre-tax dollar costs, in North Carolina, `gain` stacked on top. */
  const slope = (items: ItemizedYear, filing: 'mfj' | 'single', year: number, ss: number, gain: number, x: number): number => {
    const tax = (y: number): number => {
      const benefit = taxableSocialSecurity(y + gain, ss, filing, year, 0)
      const state = stateIncomeTax({ state: 'NC', filing, calendarYear: year, priceShift: 0, minLivingAge: 70, pretaxDistribution: y, conversion: 0, ongoingTaxable: 0, realizedGain: gain, ssBenefitTaxable: benefit, items })
      return ordinaryPlusCapitalGainsTax(y + benefit, gain, gain, filing, 0, year, 0, { ...items, stateTax: state }) + state
    }
    return tax(x + 1) - tax(x)
  }
  it('no part makes a dollar of income lower the tax by a cent, and with a benefit someone is paid the slope stays under 0.6', () => {
    // North Carolina's own list alone can lower it: giving at its 60% ceiling grows by 59.5% of federal income, which a benefit
    // coming into tax lifts by $1.85 a dollar, against $1 of the state's base. (1.85 × 0.595 − 1) × 3.99% is 0.4 cents.
    let highest = 0
    for (const items of Object.values(ARMS))
      for (const filing of ['mfj', 'single'] as const)
        for (const year of [2026, 2028, 2031])
          for (const ss of [0, 40_000, 150_000])
            for (const gain of [0, 40_000, 200_000, 600_000])
              for (let x = 0; x < 1_400_000; x += 5_500) {
                const k = slope(items, filing, year, ss, gain, x)
                expect(k).toBeGreaterThanOrEqual(-0.0041)
                if (k > highest) highest = k
              }
    expect(highest).toBeGreaterThan(0.5)
    expect(highest).toBeLessThan(0.6)
  })

  it('a benefit no one is paid can take it past 1 where the cap phases down', () => {
    // 35% and the 15% to 20% step, 1.85 of income a dollar, 1.3 of taxable income a dollar of that, and the state's 4%.
    expect(slope(ARMS['state and local']!, 'single', 2028, 800_000, 40_000, 107_250)).toBeCloseTo((0.35 + 0.05) * 1.85 * 1.3 + stateRateForYear('NC', 2028), 2)
  })

  it('it converges all the same: random years at the highest tax stress, a loss and a conversion in half of them', () => {
    const rnd = mulberry32(20_261_224)
    for (let k = 0; k < 4_000; k++) {
      const filing = rnd() < 0.5 ? ('mfj' as const) : ('single' as const)
      const start = 2026 + Math.floor(rnd() * 6)
      const household: Household = { startCalendarYear: start, filing, owner: { birthYear: start - 66 }, ...(filing === 'mfj' ? { spouse: { birthYear: start - 66 } } : {}), retirementState: 'NC' }
      const split = rnd()
      const items = itemize(1, { property: 60_000 * rnd(), interest: 40_000 * rnd(), giving: 200_000 * rnd(), medical: true, care: 200_000 * rnd() })
      const inputs: TaxYearInputs = { ssBenefits: [1_000_000 * rnd()], conversions: [rnd() < 0.5 ? 0 : 500_000 * rnd()], ...(rnd() < 0.5 ? { capitalLossCarryover: 1 + 60_000 * rnd() } : {}), taxRateFactor: 1.2, ...items }
      const pool = { taxable: 3_000_000 * split, pretax: 3_000_000 * (1 - split), roth: 0 }
      const net = 700_000 * rnd() * rnd()
      expect(() => run(pool, [net], { ...inputs, initialTaxableBasis: pool.taxable * rnd() }, household, { policy: 'proportional' })).not.toThrow()
    }
  })

  it('the slowest year found needs the cap: over 768 passes on a slope just under 1', () => {
    // The search the ITEMIZING_MAX_PASSES comment records: a $690,000 benefit, single, 2029, the highest tax stress.
    const household: Household = { startCalendarYear: 2029, filing: 'single', owner: { birthYear: 1963 }, retirementState: 'NC' }
    const pool = { taxable: 1_113_489.82597671, pretax: 1_886_510.17402329, roth: 0 }
    for (const policy of ['proportional', 'pre-tax-first', 'taxable-first'] as const) {
      expect(() => run(pool, [39_444.45168269], {
        ssBenefits: [689_698.98950309], initialTaxableBasis: 196_008.6, capitalLossCarryover: 14_525.67692846, taxRateFactor: 1.2,
        ...itemize(1, { property: 57_614.70383964, medical: true, care: 129_469.86048482 }),
      }, household, { policy })).not.toThrow()
    }
  })

  it('…and in random working years, on all three readings of the investment income, no charge turns negative', () => {
    const rnd = mulberry32(77)
    for (let k = 0; k < 2_000; k++) {
      const start = 2026 + Math.floor(rnd() * 6)
      const household: Household = { startCalendarYear: start, filing: 'mfj', owner: { birthYear: start - 66 }, spouse: { birthYear: start - 60 }, retirementState: rnd() < 0.7 ? 'NC' : 'PA' }
      const items = itemize(1, { property: 60_000 * rnd(), interest: 40_000 * rnd(), giving: 100_000 * rnd(), idle: false })
      const pool = { taxable: 1_000_000 * rnd(), pretax: 1_000_000, roth: 0 }
      expect(() => run(pool, [0], {
        ...items,
        contributions: [],
        bridgeYearMask: [true],
        workingYearOutsideIncome: [{ ordinaryBase: 700_000 * rnd() * rnd(), investmentIncome: rnd() < 0.5 ? 0 : 200_000 * rnd(), ordinaryBaseInvestment: 0 }],
        ssBenefits: [90_000 * rnd()],
        conversions: [600_000 * rnd() * rnd()],
        initialTaxableBasis: pool.taxable * rnd(),
        ...(rnd() < 0.5 ? { capitalLossCarryover: 1 + 40_000 * rnd() } : {}),
        ...(rnd() < 0.5 ? { taxRateFactor: 1.2 } : {}),
      }, household, { policy: 'proportional' })).not.toThrow()
    }
  })

  it('the three readers of the deduction agree, and it never passes its ceiling', () => {
    const rnd = mulberry32(3)
    for (let k = 0; k < 2_000; k++) {
      const filing = rnd() < 0.5 ? ('mfj' as const) : ('single' as const)
      const year = 2026 + Math.floor(rnd() * 8)
      const items: ItemizedYear = { propertyTax: 60_000 * rnd(), stateTax: 30_000 * rnd(), homeInterest: 40_000 * rnd(), giving: 90_000 * rnd(), medical: 90_000 * rnd() }
      const [ordinary, gain] = [900_000 * rnd() * rnd(), 300_000 * rnd() * rnd()]
      const parts = federalTaxParts(ordinary, gain, gain, filing, 1, year, 0, items, undefined)
      const stack = deductionStack(filing, 1, ordinary + gain, year, 0, items)
      expect(parts.deduction).toBe(stack)
      expect(parts.ordinaryTaxable).toBe(ordinaryTaxableIncome(ordinary, gain, filing, 1, year, 0, items))
      expect(parts.ordinaryTax + parts.gainsTax + parts.surtax).toBeCloseTo(ordinaryPlusCapitalGainsTax(ordinary, gain, gain, filing, 1, year, 0, items), 6)
      expect(stack).toBeLessThanOrEqual(deductionCeiling(filing, 1, year, 0, items))
      // Never less than the standard deduction alone.
      expect(stack).toBeGreaterThanOrEqual(deductionStack(filing, 1, ordinary + gain, year, 0, undefined))
    }
    const top = bracketsFor('mfj', 2026, 0)[5]!.upTo!
    expect(itemizedDeduction({ ...NONE, homeInterest: 37_000 }, top + 6_000 + 37, 6_000, top, 2026, 0).cut).toBeCloseTo(2, 6)
  })
})
