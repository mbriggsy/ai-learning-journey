/**
 * A capital loss carried over from past years (`capitalLoss.ts`; lane tax-b5's Build A).
 *
 * THE ORACLE (DND 012) is the household's own paper: the Capital Loss Carryover Worksheet in Schedule D's instructions,
 * worked line by line in the dollars of each year, then divided by a closed-form price level (`Math.pow`, never the
 * engine's running product). Taxes are worked from the printed 2026 tables: single 10% to $12,400, 12% to $50,400, 22% to
 * $105,700; standard deduction $16,100. No figure here comes from the engine's formula.
 */
import { describe, expect, it } from 'vitest'
import { runTaxAwareDecumulation, type Household, type HouseholdYear, type OverlayPerson, type TaxOverlayConfig, type TaxYearInputs, type WorkingYearCashLines, type WorkingYearCheckTerms } from '@engine/taxOverlay'
import { medicareCostTrend } from '@engine/constants'
import { capitalLossLimitReal, capitalLossUsed, splitCapitalLoss } from '@engine/capitalLoss'
import type { AccountBuckets } from '@engine/sequencing'
import type { LedgerLoopRow, RunOutTailEntry, TaxableYieldRates } from '@shared/model'

const TREND = medicareCostTrend.value
/** The price level of a year from 2026 to 2035 (the printed years' one average rate). */
const level = (year: number): number => Math.pow(1 + TREND.cpiNearTermAvg, year - TREND.anchorYear)

const owner: OverlayPerson = { birthYear: 1966 }
const spouse: OverlayPerson = { birthYear: 1966 }
const single: Household = { startCalendarYear: 2026, filing: 'single', owner }
const couple: Household = { startCalendarYear: 2026, filing: 'mfj', owner, spouse }

const run = (buckets: AccountBuckets, net: readonly number[], inputs: TaxYearInputs, household: Household = single) => {
  const rows: LedgerLoopRow[] = []
  const config: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household }
  const flat = net.map(() => 0)
  const result = runTaxAwareDecumulation(buckets, flat, flat, net, 0.6, 'taxable-first', config, { initialTaxableBasis: buckets.taxable, ...inputs, ledgerOut: rows })
  return { rows, result }
}
/** Rent a year, in today's dollars, on a household that draws nothing but its tax, from Roth. */
const rent = (amount: number, years: number, loss?: number, more: TaxYearInputs = {}, household?: Household, taxable = 0) =>
  run({ taxable, pretax: 0, roth: 1_000_000 }, Array.from({ length: years }, () => 0), {
    ongoingTaxableGrossUp: Array.from({ length: years }, () => amount),
    ...(loss !== undefined ? { capitalLossCarryover: loss } : {}),
    ...more,
  }, household)
const lossOf = (r: LedgerLoopRow) => r.taxParts!.capitalLoss!
const yields = (rates: Partial<TaxableYieldRates>) => {
  const all = { ordinary: 0, qualified: 0, capitalGainDistributions: 0, taxFree: 0, ...rates }
  return { taxableYield: { pool: all, built: all } }
}

describe('the worksheet, year by year', () => {
  it('a $7,000 loss with no gains is used over three years: $3,000, $3,000, $1,000, each in its own year’s dollars', () => {
    const { rows } = rent(50_000, 4, 7_000)
    const paper = [
      { used: 3_000, left: 4_000 },
      { used: 3_000, left: 1_000 },
      { used: 1_000, left: 0 },
    ]
    paper.forEach(({ used, left }, t) => {
      expect(lossOf(rows[t]!).other * level(2026 + t), `used ${2026 + t}`).toBeCloseTo(used, 6)
      expect(lossOf(rows[t]!).left * level(2026 + t), `left ${2026 + t}`).toBeCloseTo(left, 6)
    })
    expect(rows[3]!.taxParts!.capitalLoss).toBeUndefined()
    // 2026: $50,000 − $3,000 − $16,100 = $30,900; 10% of $12,400 + 12% of $18,500 = $3,460.
    expect(rows[0]!.taxPaid).toBeCloseTo(3_460, 6)
    expect(rows[0]!.taxParts!.agi).toBeCloseTo(47_000, 6)
    // And with no loss, $33,900 taxable: $3,820.
    expect(rent(50_000, 1).rows[0]!.taxPaid).toBeCloseTo(3_820, 6)
  })

  it('qualified dividends are not gains: the loss takes none of them, only the $3,000 of other income', () => {
    const { rows } = rent(50_000, 1, 20_000, yields({ qualified: 0.02 }), single, 500_000)
    expect(rows[0]!.taxParts!.gain).toBeCloseTo(10_000, 6)
    expect(lossOf(rows[0]!)).toEqual({ gains: 0, other: 3_000, kept: 0, left: 17_000 })
  })

  it('gain distributions are gains: the loss takes all $10,000 of them, then the $3,000', () => {
    const { rows } = rent(50_000, 1, 20_000, yields({ capitalGainDistributions: 0.02 }), single, 500_000)
    expect(rows[0]!.taxParts!.gain).toBeCloseTo(0, 6)
    expect(lossOf(rows[0]!).gains).toBeCloseTo(10_000, 6)
    expect(lossOf(rows[0]!).left).toBeCloseTo(7_000, 6)
    expect(rows[0]!.taxPaid).toBeCloseTo(3_460, 6)
  })

  it('a year under $0 of taxable income keeps what the $3,000 did not use, and still lowers adjusted gross income', () => {
    // Line 1: $14,600 − $3,000 − $16,100 = ($4,500). Line 3: ($4,500) + $3,000, so 0. Nothing is used up.
    const under = rent(14_600, 1, 10_000).rows[0]!
    expect(lossOf(under).left).toBeCloseTo(10_000, 6)
    expect(lossOf(under).kept).toBeCloseTo(3_000, 6)
    expect(under.taxParts!.agi).toBeCloseTo(11_600, 6)
    // Line 1: $17,100 − $3,000 − $16,100 = ($2,000). Line 3: $1,000. $9,000 goes on.
    const near = lossOf(rent(17_100, 1, 10_000).rows[0]!)
    expect([near.kept, near.left]).toEqual([expect.closeTo(2_000, 6), expect.closeTo(9_000, 6)])
  })

  it('a sale’s gain comes off the loss first: $10,000 drawn from $100,000 that cost $60,000 owes nothing', () => {
    const { rows } = run({ taxable: 100_000, pretax: 0, roth: 0 }, [10_000], { initialTaxableBasis: 60_000, ongoingTaxableGrossUp: [50_000], ongoingInvestmentGrossUp: [0], capitalLossCarryover: 50_000 })
    const r = rows[0]!
    // The draw is $10,000 plus the $3,460 of tax on the rent: 40% of it is gain, all of it used.
    expect(r.draw.taxable).toBeCloseTo(13_460, 6)
    expect(lossOf(r).gains).toBeCloseTo(5_384, 6)
    expect(lossOf(r).left).toBeCloseTo(50_000 - 5_384 - 3_000, 6)
    expect(r.taxParts!.gainsTax).toBe(0)
  })
})

describe('the people', () => {
  it('the first year after one of them passes, half of what is left stays', () => {
    const living: HouseholdYear[] = [{ living: [owner, spouse] }, { living: [owner] }, { living: [owner] }]
    const { rows } = rent(60_000, 3, 20_000, { householdYears: living }, couple)
    // 2026, joint: $17,000 goes on. 2027: the survivor's half, $8,500, less $3,000. 2028: $5,500 less $3,000.
    expect(lossOf(rows[0]!).left).toBeCloseTo(17_000, 6)
    expect(lossOf(rows[1]!).left * level(2027)).toBeCloseTo(5_500, 6)
    expect(lossOf(rows[2]!).left * level(2028)).toBeCloseTo(2_500, 6)
  })
})

describe('working years', () => {
  const terms: WorkingYearCheckTerms = { wagesByPerson: [90_000], ongoingGross: 0, ownDeposits: 6_000, workingYearCost: 60_000, ongoingTaxable: 0, investmentIncome: 0, allAlive: true }
  const work = (loss: number | undefined, withCheck: boolean, investmentIncome = 0) => {
    const lines: WorkingYearCashLines[] = []
    const outside = { ordinaryBase: 84_000, investmentIncome, ordinaryBaseInvestment: 0 }
    const { rows, result } = run({ taxable: 0, pretax: 200_000, roth: 500_000 }, [0, 0, 20_000], {
      contributions: Array.from({ length: 3 }, () => ({ taxableByPerson: [0], pretaxByPerson: [0], rothByPerson: [0], hsaByPerson: [0] })),
      bridgeYearMask: [true, true, false],
      workingYearOutsideIncome: [outside, outside, undefined],
      ...(withCheck ? { workingYearCheck: [{ ...terms, investmentIncome }, { ...terms, investmentIncome }, undefined] } : {}),
      irmaaMagiOverride: [90_000, 90_000, 0],
      ...(loss !== undefined ? { capitalLossCarryover: loss } : {}),
      _workingYearProbe: { checkComposed: (_t, _f, l) => lines.push(l) },
    })
    return { rows, result, lines }
  }

  it('a $5,000 loss is spent before he stops, and the pay’s own tax falls by 22% of it', () => {
    const { rows, lines } = work(5_000, true)
    const none = work(undefined, true)
    // $84,000 − $16,100 sits in the 22% band: $3,000 of loss saves $660, and it reaches what is left over.
    expect(none.lines[0]!.taxOnOutsideIncome - lines[0]!.taxOnOutsideIncome).toBeCloseTo(660, 6)
    expect(lines[0]!.cash - none.lines[0]!.cash).toBeCloseTo(660, 6)
    expect(lossOf(rows[0]!).left).toBeCloseTo(2_000, 6)
    expect(lossOf(rows[1]!).left).toBeCloseTo(0, 6)
    expect(rows[2]!.taxParts!.capitalLoss).toBeUndefined()
    expect(rows[2]!.taxPaid).toBe(none.rows[2]!.taxPaid)
  })

  it('it is used up the same with no pay check, where it helps nothing', () => {
    const { rows, result } = work(5_000, false)
    expect(rows[2]!.taxParts!.capitalLoss).toBeUndefined()
    expect(result.terminalReal).toBe(work(undefined, false).result.terminalReal)
  })
})

describe('the income tests and the 3.8% tax', () => {
  it('$3,000 comes off other investment income (Form 8960): 3.8% of $2,000 on $5,000 of interest, not of $5,000', () => {
    const at = (loss?: number) => rent(300_000, 1, loss, { ongoingInvestmentGrossUp: [5_000] }).rows[0]!.taxParts!.surtax
    expect(at()).toBeCloseTo(190, 6)
    expect(at(9_000)).toBeCloseTo(76, 6)
  })

  it('North Carolina’s tax falls by its rate on what the loss took; Pennsylvania’s and Florida’s do not move', () => {
    const at = (retirementState: 'NC' | 'PA' | 'FL', loss?: number) =>
      rent(80_000, 1, loss, yields({ capitalGainDistributions: 0.02 }), { ...single, retirementState }, 100_000).rows[0]!.taxParts!.stateTax
    // $2,000 of gain and $3,000 of the rent, at 3.99%: $199.50 (`stateDeductions.test.ts` works the rest).
    expect(at('NC') - at('NC', 30_000)).toBeCloseTo(199.5, 6)
    expect(at('PA', 30_000)).toBe(at('PA'))
    expect(at('PA')).toBeGreaterThan(0)
    expect(at('FL', 30_000)).toBe(0)
  })

  it('it lowers the Social Security that is taxed: a $24,000 benefit beside $22,000, by half of the $3,000', () => {
    // Provisional income $34,000 against $25,000 and $34,000: $4,500 taxed. With the loss $31,000: $3,000 taxed.
    const at = (loss?: number) => rent(22_000, 1, loss, { ssBenefits: [24_000] }).rows[0]!.taxParts!.socialSecurityTaxed
    expect(at()).toBeCloseTo(4_500, 6)
    expect(at(9_000)).toBeCloseTo(3_000, 6)
  })
})

describe('the years after a run-out', () => {
  it('open on what the run-out year left, and keep using it', () => {
    const tail: RunOutTailEntry[] = []
    run({ taxable: 0, pretax: 0, roth: 30_000 }, [10_000, 50_000, 10_000, 10_000], { ongoingTaxableGrossUp: [50_000, 50_000, 50_000, 50_000], capitalLossCarryover: 8_000, runOutTailOut: tail })
    const plain: RunOutTailEntry[] = []
    run({ taxable: 0, pretax: 0, roth: 30_000 }, [10_000, 50_000, 10_000, 10_000], { ongoingTaxableGrossUp: [50_000, 50_000, 50_000, 50_000], runOutTailOut: plain })
    const saved = (k: number) => {
      const [a, b] = [tail[k]!, plain[k]!]
      if (a.kind !== 'retired' || b.kind !== 'retired') throw new Error('not a retired year')
      return b.tax.federal - a.tax.federal
    }
    // 2026 and 2027 (the run-out year) used $3,000 each: 2028 uses the last $2,000 at 12%, 2029 none.
    expect(tail.map((e) => e.kind)).toEqual(['run-out', 'retired', 'retired'])
    expect(saved(1) * level(2028)).toBeCloseTo(240, 6)
    expect(saved(2)).toBe(0)
  })
})

describe('the pieces', () => {
  it('income never falls as the year’s gains rise, and moves by at most the gains', () => {
    const net = (g: number) => g - splitCapitalLoss(9_000, 3_000, g).gain - splitCapitalLoss(9_000, 3_000, g).other
    for (let g = 0; g < 12_000; g += 250) {
      const step = net(g + 250) - net(g)
      expect(step).toBeGreaterThanOrEqual(0)
      expect(step).toBeLessThanOrEqual(250)
    }
    expect([net(0), net(6_000), net(9_000), net(12_000)]).toEqual([-3_000, -3_000, 0, 3_000])
  })

  it('the limit is frozen in dollars', () => {
    expect(capitalLossLimitReal(2026, 0)).toBe(3_000)
    expect(capitalLossLimitReal(2030, 0) * level(2030)).toBeCloseTo(3_000, 6)
    expect(capitalLossUsed({ gain: 500, other: 3_000 }, -1_000)).toBe(2_500)
  })

  it('a $0, a negative and a loss with tax off are refused', () => {
    for (const loss of [0, -1, Number.NaN]) expect(() => rent(1, 1, loss)).toThrow(/capitalLossCarryover/)
  })
})
