/**
 * Income a retired year does not spend (lane G, `docs/plans/features/retired-income-left-build-spec.md`): in a year nobody
 * works, income above the year's spending pays that year's health premiums and income tax before savings pay any.
 *
 * The oracle is a 2026 return worked by hand from the published figures, never the engine's own formula (DND 012):
 *  - Rev. Proc. 2025-32, married filing jointly: 10% to $24,800, 12% to $100,800; standard deduction $32,200, plus $1,650
 *    for each person 65 or over. P.L. 119-21 §70103: $6,000 more for each, whole up to $150,000 of income.
 *  - CMS, 2026 Part B: $202.90 a month each, so $4,869.60 a year for two.
 *  - Rev. Proc. 2025-25, 2026 marketplace share of income: 6.60% to 8.44% from 200% to 250% of the poverty line. HHS
 *    2025 guidelines: $21,150 for two.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { roughFuture } from '@engine/reference/roughSequence'
import { simulate, steadyFuture } from '@engine/simulate'
import { ledgerRowCashIn, ledgerRowCashOut, ledgerRowEndTotal, ledgerRowMarketGrowth, ledgerRowMoneyIn, ledgerRowMoneyOut, ledgerRowStartTotal, type AccountBuckets } from '@engine/sequencing'
import { runTaxAwareDecumulation, type Household, type TaxOverlayConfig, type TaxYearInputs } from '@engine/taxOverlay'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import type { IncomeStream, LedgerLoopRow, LedgerYearRow, SimulationParams } from '@shared/model'

const BOTH_66: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1960 }, spouse: { birthYear: 1960 } }
const BOTH_60: Household = { startCalendarYear: 2026, filing: 'mfj', owner: { birthYear: 1966 }, spouse: { birthYear: 1966 } }
const config = (household: Household): TaxOverlayConfig => ({ taxEnabled: true, rmdEnabled: false, household })
const PART_B_TWO = 4_869.6

/** One year, no market: a taxable pension, `above` of it left after spending (or `net` still needed), and the year's row. */
const year = (household: Household, buckets: AccountBuckets, pension: number, above: number, extra: TaxYearInputs = {}, net = 0): LedgerLoopRow => {
  const rows: LedgerLoopRow[] = []
  runTaxAwareDecumulation(buckets, [0], [0], [net], 0.6, 'pre-tax-first', config(household), {
    ongoingTaxableGrossUp: [pension],
    healthcareEnabled: true,
    irmaaMagiSeed: [100_000, 100_000],
    ...(above > 0 ? { incomeAboveSpending: [above] } : {}),
    ledgerOut: rows,
    ...extra,
  })
  return rows[0]!
}
const drawn = (r: LedgerLoopRow): number => r.draw.taxable + r.draw.pretax + r.draw.roth
const PRETAX: AccountBuckets = { taxable: 0, pretax: 500_000, roth: 0 }

describe('one retired year by hand (2026, a couple both 66)', () => {
  it('income above every bill: savings pay nothing, and what is left is the income less the tax and Medicare', () => {
    // $144,000 pension, $36,000 spent: $108,000 above. Deduction $32,200 + $3,300 + $12,000 = $47,500; taxed $96,500:
    // $2,480 + 12% of $71,700 = $11,084. Left: $108,000 − $11,084 − $4,869.60 = $92,046.40.
    const r = year(BOTH_66, PRETAX, 144_000, 108_000)
    expect(r.taxPaid).toBeCloseTo(11_084, 2)
    expect(r.premiums.medicare).toBeCloseTo(PART_B_TWO, 2)
    expect(drawn(r)).toBe(0)
    expect(r.incomeLeft).toBeCloseTo(92_046.4, 2)
    expect(r.end.pretax).toBeCloseTo(500_000, 6)
  })

  it('income above the premiums but not the tax: savings pay the rest, and the tax on that draw', () => {
    // $120,000 pension, $110,000 spent: $10,000 above. Taxed $72,500 before a draw: $2,480 + 12% of $47,700 = $8,204.
    // Owed past the income: $8,204 + $4,869.60 − $10,000 = $3,073.60. Each pre-tax dollar drawn is taxed 12%: $3,073.60 ÷
    // 0.88 = $3,492.73 drawn, and the tax is $8,204 + $419.13 = $8,623.13.
    const r = year(BOTH_66, PRETAX, 120_000, 10_000)
    expect(drawn(r)).toBeCloseTo(3_492.73, 2)
    expect(r.taxPaid).toBeCloseTo(8_623.13, 2)
    expect(r.incomeLeft).toBe(0)
  })

  it('income above spending but not above the premiums, and exactly none above: the year moves without a step', () => {
    // $118,000 spent of $120,000: $2,000 above, so $11,073.60 is owed past it ÷ 0.88 = $12,583.64. At $120,000 spent,
    // $13,073.60 ÷ 0.88 = $14,856.36, and the row carries no `incomeLeft`: it keeps today's shape.
    expect(drawn(year(BOTH_66, PRETAX, 120_000, 2_000))).toBeCloseTo(12_583.64, 2)
    const none = year(BOTH_66, PRETAX, 120_000, 0)
    expect(drawn(none)).toBeCloseTo(14_856.36, 2)
    expect('incomeLeft' in none).toBe(false)
    expect(year(BOTH_66, PRETAX, 120_000, 0, { incomeAboveSpending: [0] })).toStrictEqual(none)
  })

  it('an HSA is savings: it pays only the Medicare the income does not', () => {
    const hsa: AccountBuckets = { taxable: 0, pretax: 500_000, roth: 0, hsa: 50_000 }
    expect(year(BOTH_66, hsa, 144_000, 108_000, { hsaOwnerIndex: 0 }).hsaSpend).toBe(0)
    // $2,000 above: the HSA pays $4,869.60 − $2,000 = $2,869.60, and the $8,204 tax ÷ 0.88 = $9,322.73 is drawn.
    const part = year(BOTH_66, hsa, 120_000, 2_000, { hsaOwnerIndex: 0 })
    expect(part.hsaSpend).toBeCloseTo(2_869.6, 2)
    expect(drawn(part)).toBeCloseTo(9_322.73, 2)
  })

  it('a marketplace year: the income pays the premium after its discount, and the discount reads that income alone', () => {
    // Both 60, a $48,000 pension, $18,000 spent: $30,000 above. $48,000 ÷ $21,150 = 226.95% of the line: the share is
    // 6.60% + 26.95 ÷ 50 × 1.84% = 7.592%, $3,644. Taxed $48,000 − $32,200 = $15,800 at 10%: $1,580.
    const r = year(BOTH_60, PRETAX, 48_000, 30_000, { slcsp: [24_000], enrolledPremium: [24_000] })
    expect(r.premiums.acaNet).toBeGreaterThan(3_640)
    expect(r.premiums.acaNet).toBeLessThan(3_649)
    expect(r.taxPaid).toBeCloseTo(1_580, 2)
    expect(drawn(r)).toBe(0)
    expect(r.incomeLeft).toBeCloseTo(30_000 - r.premiums.acaNet - 1_580, 4)
  })

  it('a conversion year: the income pays the bills of a year with no conversion, and savings pay the conversion’s own tax', () => {
    // $100,000 pension, $20,000 spent: $80,000 above. With no conversion, $100,000 less $47,500 = $52,500 taxed: $2,480 + 12%
    // of $27,700 = $5,804. Left: $80,000 − $5,804 − $4,869.60 = $69,326.40, and no conversion may touch it.
    const none = year(BOTH_66, PRETAX, 100_000, 80_000, { conversions: [0] })
    expect(none.taxPaid).toBeCloseTo(5_804, 2)
    expect(drawn(none)).toBe(0)
    expect(none.incomeLeft).toBeCloseTo(69_326.4, 2)
    // $30,000 converted: $3,600 more tax (12%), from savings. Each pre-tax dollar drawn is taxed 12% too: $3,600 ÷ 0.88 =
    // $4,090.91 drawn, and the tax is $5,804 + $4,090.91 = $9,894.91. The whole $30,000 still reaches the Roth.
    const r = year(BOTH_66, PRETAX, 100_000, 80_000, { conversions: [30_000] })
    expect(drawn(r)).toBeCloseTo(4_090.91, 2)
    expect(r.taxPaid).toBeCloseTo(9_894.91, 2)
    expect(r.incomeLeft).toBeCloseTo(69_326.4, 2)
    expect(r.end.pretax).toBeCloseTo(500_000 - 30_000 - 4_090.91, 2)
    expect(r.end.roth).toBeCloseTo(30_000, 6)
  })

  it('saved: what is left lands in taxable once, at year end, with no growth that year, and a year that runs out saves nothing', () => {
    // The first case's $92,046.40, in a year savings grow 10%: $500,000 becomes $550,000 and the $92,046.40 lands beside it.
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation(PRETAX, [0.1, 0], [0.1, 0], [0, 0], 0.6, 'pre-tax-first', config(BOTH_66), {
      ongoingTaxableGrossUp: [144_000, 0], healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000], incomeAboveSpending: [108_000, 0], incomeLeftSaved: true, ledgerOut: rows,
    })
    expect(rows[0]!.incomeSaved).toBeCloseTo(92_046.4, 2)
    expect(rows[0]!.end.taxable).toBeCloseTo(92_046.4, 2)
    expect(rows[0]!.end.pretax).toBeCloseTo(550_000, 4)
    expect('incomeSaved' in rows[1]!, 'a year with nothing above its spending').toBe(false)
    const broke = year(BOTH_66, { taxable: 0, pretax: 0, roth: 0 }, 144_000, 108_000, { incomeLeftSaved: true })
    expect([broke.ranOut, broke.incomeSaved, broke.end.taxable]).toEqual([true, 0, 0])
  })

  it('saved, a conversion year beside one without: income pays its own bills, savings pay what the conversion adds, and the same money is saved', () => {
    // $130,000 pension, $50,000 spent: $80,000 above, in a year savings grow 10%. $130,000 less $47,500 = $82,500 taxed: $2,480 +
    // 12% of $57,700 = $9,404. Income pays that and $4,869.60 of Medicare. Left: $65,726.40. Savings pay nothing.
    // $10,000 converted: $1,200 more tax, from savings: $1,200 ÷ 0.88 = $1,363.64 drawn, so the year's tax is $9,404 + $1,363.64 =
    // $10,767.64. The same $65,726.40 is saved. Pre-tax: ($500,000 − $10,000 − $1,363.64) × 1.1 = $537,500; Roth: $11,000.
    const saving = (conversion: number): LedgerLoopRow => {
      const rows: LedgerLoopRow[] = []
      runTaxAwareDecumulation(PRETAX, [0.1], [0.1], [0], 0.6, 'pre-tax-first', config(BOTH_66), {
        ongoingTaxableGrossUp: [130_000], healthcareEnabled: true, irmaaMagiSeed: [100_000, 100_000], incomeAboveSpending: [80_000], conversions: [conversion], incomeLeftSaved: true, ledgerOut: rows,
      })
      return rows[0]!
    }
    const cases = [
      { conversion: 0, tax: 9_404, draw: 0, pretax: 550_000, roth: 0 },
      { conversion: 10_000, tax: 10_767.64, draw: 1_363.64, pretax: 537_500, roth: 11_000 },
    ]
    for (const want of cases) {
      const r = saving(want.conversion)
      expect(r.taxPaid).toBeCloseTo(want.tax, 2)
      expect(r.premiums.medicare).toBeCloseTo(PART_B_TWO, 2)
      expect(drawn(r)).toBeCloseTo(want.draw, 2)
      expect(r.incomeSaved).toBeCloseTo(65_726.4, 2)
      expect(r.end.taxable).toBeCloseTo(65_726.4, 2)
      expect(r.end.pretax).toBeCloseTo(want.pretax, 2)
      expect(r.end.roth).toBeCloseTo(want.roth, 2)
      // Every dollar in is spent, paid or saved, once: $130,000 and the draw.
      expect(130_000 + drawn(r) - 50_000 - r.taxPaid - r.premiums.medicare - r.incomeSaved!).toBeCloseTo(0, 2)
    }
  })

  it('refuses a figure that is not one, and one beside a need', () => {
    expect(() => year(BOTH_66, PRETAX, 120_000, 0, { incomeAboveSpending: [Number.NaN] })).toThrow(/incomeAboveSpending/)
    expect(() => year(BOTH_66, PRETAX, 120_000, 0, { incomeAboveSpending: [-1] })).toThrow(/incomeAboveSpending/)
    expect(() => year(BOTH_66, PRETAX, 120_000, 5, {}, 10)).toThrow(/incomeAboveSpending/)
  })
})

describe('through a whole plan', () => {
  const income = (amount: number, survivorPct: number): IncomeStream => ({ type: 'other', ownerIndex: 0, annualRealToday: amount, startAge: 65, colaMode: 'real-flat', survivorPct, taxableFraction: 1 })
  const plan = (amount: number, survivorPct = 0, over: Partial<ScenarioDraft> = {}): SimulationParams => {
    const base: ScenarioDraft = { ...DEV_SEEDS.datetwostops, ...over }
    const draft = amount === 0 ? base : { ...base, incomeStreams: [...base.incomeStreams, income(amount, survivorPct)] }
    return buildCandidateParams(buildDateInput(draft)!, 3, 1_000)
  }
  const lasting = (params: SimulationParams): number => {
    const out = simulate(params, DEV_SEEDS.datetwostops.seed!)
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    return out.distribution.survivalFraction
  }
  const rowsOf = (params: SimulationParams): readonly LedgerYearRow[] => {
    const out = simulate({ ...params, paths: 1 }, 1, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    return out.distribution.ledgerRows!
  }

  it('a larger new income never makes the money last in fewer futures: the five cases of the brief', { timeout: 60_000 }, () => {
    const odds = [plan(0), plan(12_000), plan(60_000), plan(144_000), plan(144_000, 1)].map(lasting)
    for (let i = 1; i < odds.length; i++) expect(odds[i], `case ${i}: ${odds.join(', ')}`).toBeGreaterThanOrEqual(odds[i - 1]!)
    expect(odds[3]).toBeGreaterThan(odds[0]! + 0.05)
  })

  it('money in less money out is what is not kept, in every retired year, a loan and a care cost beside it', () => {
    const plain = plan(144_000, 1)
    const loaded: SimulationParams = { ...plain, loanPaymentsReal: Array.from({ length: plain.maxHorizonYears }, () => 9_000) }
    for (const params of [plain, loaded]) {
      const rows = rowsOf(params).filter((r) => r.workingYear === undefined && !r.ranOut)
      expect(rows.some((r) => r.incomeNotKept > 1_000)).toBe(true)
      for (const r of rows) expect(Math.abs(ledgerRowCashIn(r) - ledgerRowCashOut(r)! - r.incomeNotKept), `t=${r.t}`).toBeLessThan(0.02)
    }
    const at = (rows: readonly LedgerYearRow[]) => rows.find((r) => r.t === 12)!
    expect(at(rowsOf(plain)).incomeNotKept - at(rowsOf(loaded)).incomeNotKept).toBeCloseTo(9_000, 2)
  })

  it('"saved" is counted once: every row still balances, savings end higher, and blank and "spent" build the same plan', { timeout: 60_000 }, () => {
    const saved = plan(144_000, 1, { retiredIncomeLeft: 'saved' })
    expect(plan(144_000, 1, { retiredIncomeLeft: 'spent' })).toStrictEqual(plan(144_000, 1))
    expect(saved.overlay?.retiredIncomeSaved).toBe(true)
    const retired = (p: SimulationParams) => rowsOf(p).filter((r) => r.workingYear === undefined && !r.ranOut)
    const converting = retired({ ...saved, overlay: { ...saved.overlay!, conversions: Array.from({ length: saved.maxHorizonYears }, () => 20_000) } })
    expect(converting.filter((r) => r.conversion > 0 && (r.incomeSaved ?? 0) > 1_000 && drawn(r) > 100).length, 'a conversion year that draws and saves').toBeGreaterThan(3)
    const rows = retired(saved)
    expect(rows.filter((r) => (r.incomeSaved ?? 0) > 1_000).length).toBeGreaterThan(10)
    expect(rows.some((r) => r.alive.includes(false) && (r.incomeSaved ?? 0) > 1_000), 'it holds after a death').toBe(true)
    for (const r of [...rows, ...converting]) {
      expect(r.incomeNotKept, `t=${r.t}`).toBe(0)
      expect(Math.abs(ledgerRowCashIn(r) - ledgerRowCashOut(r)!), `cash t=${r.t}`).toBeLessThan(0.02)
      const growth = ledgerRowMarketGrowth(r)!
      expect(Math.abs(ledgerRowStartTotal(r) - ledgerRowMoneyOut(r) + growth + ledgerRowMoneyIn(r) - ledgerRowEndTotal(r)), `balances t=${r.t}`).toBeLessThan(0.02)
    }
    const end = (p: SimulationParams) => ledgerRowEndTotal(rowsOf(p).at(-1)!)
    expect(end(saved)).toBeGreaterThan(end(plan(144_000, 1)) + 500_000)
    const odds = [plan(0), plan(12_000), plan(60_000), plan(144_000)].map((p, i) => lasting(i === 0 ? p : { ...p, overlay: { ...p.overlay!, retiredIncomeSaved: true } }))
    for (let i = 1; i < odds.length; i++) expect(odds[i], odds.join(', ')).toBeGreaterThanOrEqual(odds[i - 1]!)
  })

  it('a working year, and a year between two stops, carries no income above spending', () => {
    const rows = rowsOf(plan(144_000, 1)).filter((r) => r.workingYear !== undefined)
    expect(rows).toHaveLength(6)
    for (const r of rows) expect('incomeLeft' in r).toBe(false)
  })

  it('Floor and Ceiling: what a cut frees below the income pays the bills, though the plan as entered has no income above its spending', () => {
    // The seed's couple with other income that leaves the plan as entered $1,000 to draw once both benefits are in. The rule
    // cuts in the rough market, so its spending falls under the income: that part pays Medicare and tax, savings the rest.
    const seed = DEV_SEEDS.floorceiling
    const base = buildSpineParams(seed)!
    const at = (p: SimulationParams, ledgerTrack: 'full' | 'rule') => {
      const rough = roughFuture(p)
      if (!rough.ok) throw new Error(rough.reason)
      const out = simulate({ ...p, paths: 1 }, 1, { namedFuture: rough.future, ledgerRows: true, ledgerTrack })
      if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
      return out.distribution.ledgerRows!
    }
    const benefits = Math.max(...at(base, 'full').map((r) => r.socialSecurity))
    const amount = seed.annualSpendingReal! - benefits - 1_000
    const params = buildSpineParams({ ...seed, incomeStreams: [{ ...income(amount, 1), startAge: seed.people[0].currentAge! }] })!
    const entered = new Map(at(params, 'full').map((r) => [r.t, r]))
    const freed = at(params, 'rule').filter((r) => {
      const above = r.socialSecurity + r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0) - r.spending!
      return !r.ranOut && above > 100 && !('incomeLeft' in (entered.get(r.t) ?? { incomeLeft: 0 }))
    })
    expect(freed.length, '[test setup] the rule cuts below the income where the plan as entered draws').toBeGreaterThan(2)
    for (const r of freed) {
      const above = r.socialSecurity + r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0) - r.spending!
      const bills = r.taxPaid + r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras
      expect(r.draw.taxable + r.draw.pretax + r.draw.roth + r.hsaSpend, `t=${r.t}`).toBeCloseTo(Math.max(0, bills - above), 2)
      expect(r.incomeNotKept, `t=${r.t}`).toBeCloseTo(Math.max(0, above - bills), 2)
    }
  })
})
