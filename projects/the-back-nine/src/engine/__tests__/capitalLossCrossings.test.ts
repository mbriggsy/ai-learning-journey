/**
 * A capital loss carried over from past years (`capitalLoss.ts`), crossed with everything else that reads income: the
 * marketplace limit, the bracket-fill order, the fill to a line, the 3.8% tax, a working year, the gross-up's convergence,
 * the app's own households, the solver and the money picture. (`capitalLoss.test.ts` holds the worksheet by itself.)
 *
 * THE ORACLE (DND 012) is {@link paper}: a 2026 return worked line by line in the forms' own order (Schedule D lines 16 and
 * 21, Pub 915 Worksheet 1, the Qualified Dividends worksheet, Form 8960, the Capital Loss Carryover Worksheet). It never
 * splits a loss the engine's way and calls no engine function. The bracket tops and the gain lines are the constants
 * module's printed rows (the one place they may be typed, `constants.shape.test.ts`); every other figure is typed here.
 */
import { describe, expect, it } from 'vitest'
import { runTaxAwareDecumulation, type Household, type TaxYearInputs } from '@engine/taxOverlay'
import { simulate, steadyFuture } from '@engine/simulate'
import { capitalGainsBreakpoints, ordinaryBracketsMFJ, ordinaryBracketsSingle, stateRateForYear } from '@engine/constants'
import { buildCandidateParams } from '@engine/dateSearch'
import { workingYearLedger } from '@engine/workingYearLedger'
import { committedIncomeForYear, enumerateSolveCandidates } from '@engine/solver/solveAnchor'
import { applyCandidate } from '@engine/solver/candidates'
import type { AccountBuckets } from '@engine/sequencing'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ConversionEntry, ConversionLine, DrawdownPolicy, LedgerLoopRow, LedgerYearRow, RunOutTailEntry, SimulationParams, TaxableYieldRates } from '@shared/model'

// ---------------------------------------------------------------------------------------------------------------------
// The paper return, 2026 (Rev. Proc. 2025-32: Tables 1 and 3, §4.03, §4.14; Schedule 1-A Part V; Pub 915; Form 8960)
// ---------------------------------------------------------------------------------------------------------------------
type Filing = 'mfj' | 'single'
const GAIN = capitalGainsBreakpoints.value
const FORM = {
  mfj: { std: 32_200, aged: 1_650, tops: ordinaryBracketsMFJ.value.map((b) => b.upTo ?? Infinity), gain0: GAIN.mfj.zeroRateUpTo, gain15: GAIN.mfj.fifteenRateUpTo, ss: [32_000, 44_000], niit: 250_000, senior: 150_000 },
  single: { std: 16_100, aged: 2_050, tops: ordinaryBracketsSingle.value.map((b) => b.upTo ?? Infinity), gain0: GAIN.single.zeroRateUpTo, gain15: GAIN.single.fifteenRateUpTo, ss: [25_000, 34_000], niit: 200_000, senior: 75_000 },
} as const
const RATES = [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37]

interface Facts {
  readonly filing: Filing
  /** How many are 65 or older. */
  readonly aged?: number
  /** Every kind of ordinary income but Social Security: pay, pre-tax money, conversions, rent, interest. */
  readonly ordinary: number
  /** Long-term gains: sales, a home sale's taxed part, gain distributions. Never qualified dividends. */
  readonly gains?: number
  readonly qualified?: number
  readonly benefit?: number
  /** The part of `ordinary` that is investment income (rent, interest). */
  readonly investment?: number
  readonly loss: number
}

function paper({ filing, aged = 0, ordinary, gains = 0, qualified = 0, benefit = 0, investment = 0, loss }: Facts) {
  const f = FORM[filing]
  const line16 = gains - loss // Schedule D line 16
  const line21 = line16 < 0 ? Math.min(3_000, -line16) : 0
  const line7 = line16 < 0 ? -line21 : line16 // Form 1040 line 7a, signed
  const income = ordinary + qualified + line7
  // Pub 915 Worksheet 1.
  const over1 = Math.max(0, income + benefit / 2 - f.ss[0])
  const band = Math.min(over1, f.ss[1] - f.ss[0])
  const taxedBenefit = Math.min(0.85 * benefit, 0.85 * (over1 - band) + Math.min(benefit / 2, band / 2))
  const agi = income + taxedBenefit
  const senior = aged * Math.max(0, 6_000 - 0.06 * Math.max(0, agi - f.senior))
  const signed = agi - (f.std + aged * f.aged + senior) // the carryover worksheet's line 1: line 15 before its $0 floor
  const taxable = Math.max(0, signed)
  // The Qualified Dividends and Capital Gain Tax Worksheet.
  const preferred = Math.min(taxable, Math.max(0, line16) + qualified)
  const plain = taxable - preferred
  const regular = RATES.reduce((sum, rate, i) => {
    const from = i === 0 ? 0 : f.tops[i - 1]!
    return sum + rate * Math.max(0, Math.min(plain, f.tops[i]!) - from)
  }, 0)
  const at15 = Math.max(0, Math.min(taxable, f.gain15) - Math.max(plain, f.gain0))
  const at20 = Math.max(0, taxable - Math.max(plain, f.gain15))
  const line12 = Math.max(0, investment + qualified + line7) // Form 8960, line 5a carries line 7a down to ($3,000)
  const surtax = 0.038 * Math.max(0, Math.min(line12, agi - f.niit))
  // The Capital Loss Carryover Worksheet, lines 1 to 4, then line 13.
  const line4 = Math.min(line21, Math.max(0, signed + line21))
  const left = Math.max(0, Math.max(0, -line16) - line4)
  return { agi, plain, taxedBenefit, surtax, left, tax: regular + 0.15 * at15 + 0.2 * at20 + surtax }
}

// ---------------------------------------------------------------------------------------------------------------------
// One 2026 year of the engine's own loop, and the paper return of the money it moved
// ---------------------------------------------------------------------------------------------------------------------
interface Year {
  readonly filing?: Filing
  readonly age?: number
  readonly buckets: AccountBuckets
  readonly basis?: number
  readonly need: number
  readonly policy?: DrawdownPolicy
  readonly rent?: number
  /** Ordinary income that is no investment income. */
  readonly pension?: number
  readonly benefit?: number
  /** PRESENT: they work this year, and the pay check prices the tax on it. */
  readonly pay?: number
  /** A working year's investment income of no known kind. */
  readonly unknown?: number
  readonly yields?: Partial<TaxableYieldRates>
  readonly convert?: ConversionEntry
  readonly loss?: number
  readonly more?: TaxYearInputs
  /** Run this many years, the later ones with nothing to pay (Medicare bills 2026's income in 2028). */
  readonly years?: number
}

function year(y: Year) {
  const { filing = 'mfj', age = 60, basis = y.buckets.taxable, loss, years = 1 } = y
  const flat = Array.from({ length: years }, () => 0)
  const born = { birthYear: 2026 - age }
  const household: Household = { startCalendarYear: 2026, filing, owner: born, ...(filing === 'mfj' ? { spouse: born } : {}) }
  const rates: TaxableYieldRates = { ordinary: 0, qualified: 0, capitalGainDistributions: 0, taxFree: 0, ...y.yields }
  const rows: LedgerLoopRow[] = []
  let overLimit: boolean | undefined
  const { rent = 0, pension = 0, pay = 0, unknown = 0 } = y
  // In a working year the pay carries the other income's tax, so it rides the floor and not the gross-up.
  const income: TaxYearInputs =
    y.pay === undefined
      ? { ongoingTaxableGrossUp: [rent + pension], ongoingInvestmentGrossUp: [rent] }
      : {
          contributions: [],
          bridgeYearMask: [true],
          workingYearOutsideIncome: [{ ordinaryBase: pay + rent + pension, investmentIncome: unknown, ordinaryBaseInvestment: rent }],
          workingYearCheck: [{ wagesByPerson: filing === 'mfj' ? [pay, 0] : [pay], ongoingGross: rent + pension, ownDeposits: 0, workingYearCost: 0, ongoingTaxable: rent + pension, investmentIncome: unknown, allAlive: true }],
        }
  runTaxAwareDecumulation(y.buckets, flat, flat, [y.need, ...flat.slice(1)], 0.6, y.policy ?? 'proportional', { taxEnabled: true, rmdEnabled: false, household }, {
    initialTaxableBasis: basis,
    ssBenefits: [y.benefit ?? 0],
    ...income,
    ...(y.convert !== undefined ? { conversions: [y.convert] } : {}),
    ...(y.yields !== undefined ? { taxableYield: { pool: rates, built: rates } } : {}),
    ...(loss !== undefined ? { capitalLossCarryover: loss } : {}),
    ...y.more,
    ledgerOut: rows,
    _workingYearProbe: { yearSettled: (t, s) => { if (t === 0) overLimit = s.acaOverLimit } },
  })
  const row = rows[0]!
  const value = y.buckets.taxable
  const paid = value * (rates.ordinary + rates.qualified + rates.capitalGainDistributions + rates.taxFree)
  // The year's payouts join the basis before anything is sold.
  const gainShare = value > 0 ? Math.max(0, 1 - (basis + paid) / value) : 0
  const gains = row.draw.taxable * gainShare + value * rates.capitalGainDistributions
  const interest = value * rates.ordinary
  const onPaper = paper({
    filing,
    aged: age >= 65 ? (filing === 'mfj' ? 2 : 1) : 0,
    ordinary: row.draw.pretax + row.conversion + pay + rent + pension + unknown + interest,
    gains,
    qualified: value * rates.qualified,
    benefit: y.benefit ?? 0,
    investment: rent + unknown + interest,
    loss: loss ?? 0,
  })
  return { row, gains, onPaper, overLimit, tax: row.taxPaid + (row.workingYear?.taxOnOutsideIncome ?? 0) }
}

describe('the paper return', () => {
  it('every year the engine settles, retired or working, owes what the forms owe and carries on what the worksheet carries', () => {
    const seen = { partOfTheLimit: 0, gainLeft: 0, underZero: 0, surtaxOnIncome: 0, surtaxOnInvestment: 0 }
    for (const filing of ['mfj', 'single'] as const)
      for (const age of [60, 67])
        for (const pay of [undefined, 1_000, 120_000])
          for (const [rent, pension] of [[0, 0], [30_000, 0], [240_000, 0], [5_000, 300_000]] as const)
            for (const benefit of [0, 45_000, 400_000])
              for (const yields of [{}, { qualified: 0.02, capitalGainDistributions: 0.01, ordinary: 0.005 }])
                for (const need of [2_000, 90_000])
                  for (const loss of [2_500, 14_000, 60_000]) {
                    const { row, gains, onPaper, tax } = year({ filing, age, rent, pension, benefit, yields, need, loss, ...(pay !== undefined ? { pay } : {}), buckets: { taxable: 1_000_000, pretax: 400_000, roth: 300_000 }, basis: 400_000 })
                    const at = `${filing} ${age} pay ${pay} rent ${rent} pension ${pension} ss ${benefit} ${JSON.stringify(yields)} need ${need} loss ${loss}`
                    const parts = row.taxParts!
                    expect(tax, at).toBeCloseTo(onPaper.tax, 3)
                    expect(parts.agi, at).toBeCloseTo(onPaper.agi, 3)
                    expect(parts.surtax, at).toBeCloseTo(onPaper.surtax, 3)
                    expect(parts.capitalLoss!.left, at).toBeCloseTo(onPaper.left, 3)
                    if (gains < loss && loss - gains < 3_000) seen.partOfTheLimit++
                    if (gains > loss) seen.gainLeft++
                    if (loss - gains > 3_000 && loss - gains - onPaper.left < 2_999) seen.underZero++
                    if (onPaper.surtax > 0) seen[pension > 0 ? 'surtaxOnInvestment' : 'surtaxOnIncome']++
                  }
    // Each shape the forms treat apart is in the sweep.
    for (const [shape, n] of Object.entries(seen)) expect(n, shape).toBeGreaterThan(10)
  })
})

// The 2026 marketplace year of a couple of 60: 400% of the 2025 guideline for two, $21,150, is $84,600 (Rev. Proc. 2025-25
// has the household pay 9.96% of its income from 300% up to it, and the whole premium over it).
const LIMIT = 84_600
const market: TaxYearInputs = { healthcareEnabled: true, enrolledPremium: [24_000], slcsp: [22_000] }

// Both 64: the bill on 2026's income comes in 2028. CMS's printed 2027 joint line is $224,000, the one a 2026 fill aims at.
const medicare: TaxYearInputs = { healthcareEnabled: true, irmaaMagiSeed: [0, 0] }

describe('a marketplace year', () => {
  it('a loss brings the year under 400% of poverty, and the premium, the tax and the draw settle together', () => {
    // $85,000 of pre-tax money less $3,000 is $82,000. Tax on $49,800: $2,480 + 12% of $25,000 = $5,480. The household's
    // share is 9.96% of $82,000, $8,167.20, so the credit is $13,832.80 and the premium $10,167.20. What is left to spend:
    const need = 85_000 - 5_480 - 10_167.2
    const run = (loss?: number) => year({ need, policy: 'pre-tax-first', buckets: { taxable: 0, pretax: 900_000, roth: 0 }, more: market, ...(loss !== undefined ? { loss } : {}) })
    const under = run(10_000)
    expect(under.overLimit).toBe(false)
    expect(under.row.draw.pretax).toBeCloseTo(85_000, 2)
    expect(under.row.premiums.acaNet).toBeCloseTo(10_167.2, 2)
    // Without it: the whole $24,000, and P = need + $24,000 + $2,480 + 12% of (P − $57,000).
    const over = run()
    expect(over.overLimit).toBe(true)
    expect(over.row.draw.pretax).toBeCloseTo((need + 24_000 + 2_480 - 0.12 * 57_000) / 0.88, 2)
  })

  it('income on the limit to the dollar keeps the credit, and $1 more loses it', () => {
    const run = (rent: number) => year({ need: 0, rent, loss: 10_000, buckets: { taxable: 0, pretax: 0, roth: 500_000 }, more: market })
    expect(run(LIMIT + 3_000).row.premiums.acaNet).toBeCloseTo(24_000 - (22_000 - 0.0996 * LIMIT), 4)
    expect(run(LIMIT + 3_001).row.premiums.acaNet).toBe(24_000)
  })
})

describe('the bracket-fill order', () => {
  const half = { buckets: { taxable: 1_000_000, pretax: 2_000_000, roth: 0 }, basis: 500_000 } // half of every sale is gain
  const fill = (y: Partial<Year>) => year({ need: 0, ...half, policy: 'bracket-fill', ...y })

  it('with no gain in the year it draws $3,000 more: $24,800 + $32,200 + $3,000', () => {
    expect(fill({ need: 90_000, basis: 1_000_000 }).row.draw.pretax).toBeCloseTo(57_000, 2)
    expect(fill({ need: 90_000, basis: 1_000_000, loss: 9_000 }).row.draw.pretax).toBeCloseTo(60_000, 2)
  })

  // Each year sells $6,000, half of it gain, out of a $4,000 loss: $1,000 is left for other income and the net gain is $0.
  // The fill sized before the sale counts all $3,000, so it sits $2,000 over its line until the year is settled again.
  it.each<[string, number, number, Partial<Year>]>([
    // 10% of $24,800 is due. $24,800 + $32,200 + $1,000.
    ['the bracket', 58_000, 2_480, {}],
    // $60,000 of rent. $84,600 − $60,000 + $1,000; tax on $52,400; the premium at the limit.
    ['the marketplace limit', 25_600, 5_792 + 24_000 - 22_000 + 0.0996 * LIMIT, { rent: 60_000, more: market }],
    // $140,000 of rent, both 64. $224,000 − $140,000 + $1,000; tax on $191,800: $11,600 + 22% of $91,000.
    ['the Medicare step', 85_000, 31_620, { age: 64, rent: 140_000, more: medicare, years: 3 }],
  ])('a sale that eats part of the yearly limit stops the fill on %s', (_line, pretax, bills, y) => {
    const { row, gains } = fill({ ...y, loss: 4_000, need: pretax + 6_000 - bills })
    expect(row.draw.pretax).toBeCloseTo(pretax, 1)
    expect(gains).toBeCloseTo(3_000, 1)
    expect(row.taxParts!.gain).toBeCloseTo(0, 6)
  })

  it('no fill ever lands over its bracket, and none stops short while a taxable account is being drawn', () => {
    let onEdge = 0
    for (const filing of ['mfj', 'single'] as const)
      for (const benefit of [0, 45_000])
        for (const loss of [800, 4_000, 9_000, 40_000])
          for (let need = 20_000; need <= 200_000; need += 9_000) {
            const y = { filing, age: 67, benefit, loss, need }
            const { row, onPaper } = fill(y)
            // The bracket's top above the year's income with no pre-tax money at all: a sale can lift the benefit's taxed part.
            const bare = fill({ ...y, policy: 'taxable-first' }).onPaper.plain
            const edge = FORM[filing].tops.find((top) => top > bare)!
            const at = `${filing} ss ${benefit} loss ${loss} need ${need}`
            expect(onPaper.plain, at).toBeLessThanOrEqual(edge + 1e-5)
            if (row.draw.taxable > 0.01 && row.draw.pretax > 0) {
              expect(onPaper.plain, at).toBeGreaterThan(edge - 0.02)
              onEdge++
            }
          }
    expect(onEdge).toBeGreaterThan(100)
  })
})

describe('a conversion filled to a line', () => {
  // The conversion's tax is paid by selling from an account that is half gain: the sale eats part of the $3,000.
  const base = { need: 0, policy: 'taxable-first', buckets: { taxable: 400_000, pretax: 900_000, roth: 0 }, basis: 200_000, rent: 40_000, loss: 7_000 } as const

  it('the top of the 12% bracket, by hand: $11,600 of tax sells $5,800 of gain, so $1,200 of the loss is left for income', () => {
    expect(year({ ...base, convert: { line: 'bracket-12' } }).row.conversion).toBe(100_800 + 32_200 - 40_000 + 1_200)
  })

  it.each<[ConversionLine, number, (r: ReturnType<typeof year>) => number, TaxYearInputs]>([
    ['bracket-22', 211_400, (r) => r.onPaper.plain, {}],
    ['medicare-1', 224_000, (r) => r.onPaper.agi, medicare],
    ['marketplace-limit', LIMIT, (r) => r.onPaper.agi, market],
  ])('%s: the dollar it picks is at or under, and the next is over', (line, value, income, more) => {
    for (const loss of [2_000, 7_000, 25_000]) {
      const y = { ...base, loss, more, ...(more === medicare ? { age: 64, years: 3 } : {}) }
      const picked = year({ ...y, convert: { line } })
      expect(picked.row.conversion, `loss ${loss}`).toBeGreaterThan(20_000)
      expect(income(picked), `loss ${loss}`).toBeLessThanOrEqual(value + 1e-5)
      expect(income(year({ ...y, convert: picked.row.conversion + 1 })), `loss ${loss}`).toBeGreaterThan(value)
    }
  })
})

describe('the gross-up settles inside the band where a gain dollar uses up the $3,000', () => {
  // While it does, that dollar is ordinary income under the dividends stacked on it. The steepest corner is the 35% bracket
  // with the dividends crossing from 15% to 20%, all of the benefit still coming in, the 3.8% tax and North Carolina's
  // rate, every rate at 1.2 times: 0.98148. No other corner passes it: where the surtax follows income instead, the benefit
  // is already all in.
  const STEEPEST = (0.4 * 1.85 + 0.038 + stateRateForYear('NC', 2026)) * 1.2
  interface Corner {
    readonly filing: Filing
    readonly start: 2026 | 2066
    readonly rent: number
    readonly benefit: number
    readonly dividends: number
    readonly need: number
    readonly pay?: number
  }
  const POOL = 60_000_000
  const drawn = (c: Corner, loss: number, need = c.need): number => {
    const born = { birthYear: c.start - 66 }
    const household: Household = { startCalendarYear: c.start, filing: c.filing, owner: born, ...(c.filing === 'mfj' ? { spouse: born } : {}), retirementState: 'NC' }
    const rates: TaxableYieldRates = { ordinary: 0, qualified: c.dividends / POOL, capitalGainDistributions: 0, taxFree: 0 }
    const rows: LedgerLoopRow[] = []
    runTaxAwareDecumulation({ taxable: POOL, pretax: 0, roth: 0 }, [0], [0], [need], 0.6, 'taxable-first', { taxEnabled: true, rmdEnabled: false, household }, {
      initialTaxableBasis: 0,
      ssBenefits: [c.benefit],
      ongoingTaxableGrossUp: [c.rent],
      ongoingInvestmentGrossUp: [c.rent],
      taxableYield: { pool: rates, built: rates },
      taxRateFactor: 1.2,
      capitalLossCarryover: loss,
      ...(c.pay !== undefined ? { contributions: [], bridgeYearMask: [true], workingYearOutsideIncome: [{ ordinaryBase: c.pay, investmentIncome: 30_000, ordinaryBaseInvestment: 0 }] } : {}),
      ledgerOut: rows,
    })
    return rows[0]!.draw.taxable
  }
  /** The loss that leaves `part` of the $3,000 for other income at the settled year, and the slope there: 1 − Δneed ÷ Δdraw. */
  const landIn = (c: Corner, part: number) => {
    const share = 1 - c.dividends / POOL // the dividends joined the basis
    const other = (loss: number): number => Math.min(3_000, Math.max(0, loss - drawn(c, loss) * share))
    let [lo, hi] = [0.01, POOL]
    for (let k = 0; k < 55; k++) {
      const mid = (lo + hi) / 2
      if (other(mid) < part) lo = mid
      else hi = mid
    }
    return { other: other(hi), slope: 1 - 1 / (drawn(c, hi) - drawn(c, hi, c.need - 1)) }
  }

  it('the steepest corner, at the far end of the band: more passes than any other year is given', () => {
    const { other, slope } = landIn({ filing: 'mfj', start: 2026, rent: 0, benefit: 1_200_000, dividends: 100_000, need: 40_000 }, 5)
    expect(other).toBeCloseTo(5, 2)
    expect(slope).toBeCloseTo(STEEPEST * (1 - 100_000 / POOL), 4) // the dividends' share of a sale is no gain
  })

  it('both filings, 2026 and 2066 dollars, everyday and very large benefits, retired and working: every year settles', { timeout: 60_000 }, () => {
    let highest = 0
    let inBand = 0
    for (const filing of ['mfj', 'single'] as const)
      for (const start of [2026, 2066] as const)
        for (const benefit of [60_000, 120_000, 1_100_000, 5_000_000])
          for (const [rent, dividends] of [[0, 30_000], [140_000, 0], [0, 400_000]] as const)
            for (const pay of [undefined, 90_000])
              for (const part of [5, 1_500, 2_990]) {
                const { other, slope } = landIn({ filing, start, rent, benefit, dividends, need: 150_000, ...(pay !== undefined ? { pay } : {}) }, part)
                if (other > 0 && other < 3_000) inBand++
                highest = Math.max(highest, slope)
              }
    expect(inBand).toBeGreaterThan(250)
    expect(highest).toBeGreaterThan(0.9)
    expect(highest).toBeLessThan(STEEPEST + 1e-4)
  })
})

describe('the 3.8% line', () => {
  it('a loss carries a couple back under $250,000: nothing is owed where 3.8% of $2,000 was', () => {
    const at = (loss?: number) => year({ need: 0, rent: 252_000, buckets: { taxable: 0, pretax: 0, roth: 500_000 }, ...(loss !== undefined ? { loss } : {}) }).row.taxParts!.surtax
    expect(at()).toBeCloseTo(76, 6)
    expect(at(3_000)).toBe(0)
  })
})

describe('a working year with investment income of no known kind', () => {
  it('by hand: $120,000 of pay, $20,000 of investment income, $10,000 of gain distributions and a $12,000 loss', () => {
    const run = (loss?: number) =>
      year({
        need: 0,
        pay: 120_000,
        unknown: 20_000,
        buckets: { taxable: 1_000_000, pretax: 0, roth: 500_000 },
        policy: 'pre-tax-first', // the tax comes from the taxable account, whose sales carry no gain
        yields: { capitalGainDistributions: 0.01 },
        ...(loss !== undefined ? { loss } : {}),
      }).row
    // On the pay and the investment income alone the loss takes $3,000 of income: $104,800 taxable, $11,600 + 22% of $4,000.
    // The distributions use $10,000 of it, so $2,000 is left for income and $1,000 more is taxed. The run takes the kind of
    // investment income that costs most: as interest, 22% of it; as qualified dividends, 12% of it and 15% of the $1,000 of
    // dividends it lifts over $98,900. That is $270, $50 over the one return the lines describe.
    const withLoss = run(12_000)
    expect(withLoss.workingYear!.taxOnOutsideIncome).toBeCloseTo(12_480, 6)
    expect(withLoss.taxPaid).toBeCloseTo(270, 4)
    expect(withLoss.taxParts!.unknownKindTax).toBeCloseTo(50, 4)
    expect(withLoss.taxParts!.capitalLoss).toEqual({ gains: 10_000, other: 2_000, kept: 0, left: 0 })
    // Without it: $107,800 is $13,140, and the $10,000 above it is taxed at 15%.
    const none = run()
    expect(none.workingYear!.taxOnOutsideIncome).toBeCloseTo(13_140, 6)
    expect(none.taxPaid).toBeCloseTo(1_500, 4)
  })
})

describe('the years after the money runs out', () => {
  it('through a working year and a death, each owes what the same year funded from Roth money owes', () => {
    const [owner, spouse] = [{ birthYear: 1966 }, { birthYear: 1966 }]
    const flat = Array.from({ length: 8 }, () => 0)
    const working = (t: number) => t === 3
    const run = (roth: number, runOutTailOut?: RunOutTailEntry[]) => {
      const ledgerOut: LedgerLoopRow[] = []
      runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth }, flat, flat, [5_000, 90_000, ...flat.slice(2)], 0.6, 'proportional', { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'mfj', owner, spouse } }, {
        householdYears: flat.map((_, t) => ({ living: t < 5 ? [owner, spouse] : [owner] })),
        ongoingTaxableGrossUp: flat.map((_, t) => (working(t) ? 0 : 60_000)),
        contributions: [],
        bridgeYearMask: flat.map((_, t) => working(t)),
        workingYearOutsideIncome: flat.map((_, t) => (working(t) ? { ordinaryBase: 90_000, investmentIncome: 0, ordinaryBaseInvestment: 0 } : undefined)) as never,
        capitalLossCarryover: 25_000,
        ledgerOut,
        ...(runOutTailOut !== undefined ? { runOutTailOut } : {}),
      })
      return ledgerOut
    }
    const tail: RunOutTailEntry[] = []
    run(40_000, tail)
    const funded = run(5_000_000)
    expect(tail.map((e) => e.kind)).toEqual(['run-out', 'retired', 'working', 'retired', 'retired', 'retired', 'retired'])
    for (const e of tail) if (e.kind === 'retired') expect(e.tax.federal, `t=${e.t}`).toBeCloseTo(funded[e.t]!.taxPaid, 6)
    // The survivor's half ran down to its last part, so the last year is on its own: $60,000 − $16,100, no loss left.
    expect(funded[6]!.taxParts!.capitalLoss!.left).toBe(0)
    expect(funded[7]!.taxParts!.capitalLoss).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// The app's own households
// ---------------------------------------------------------------------------------------------------------------------
type Seed = keyof typeof DEV_SEEDS
const spine = (key: Seed): SimulationParams => buildSpineParams(DEV_SEEDS[key])!
const dated = (key: Seed, offset: number): SimulationParams => buildCandidateParams(buildDateInput(DEV_SEEDS[key])!, offset, 1)
const withOverlay = (p: SimulationParams, more: Partial<NonNullable<SimulationParams['overlay']>>): SimulationParams => ({ ...p, overlay: { ...p.overlay!, ...more } })
const resolved = (p: SimulationParams, options: Parameters<typeof simulate>[2] = {}) => {
  const out = simulate(p, 11, options)
  if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
  return out.distribution
}
const steadyRows = (p: SimulationParams): readonly LedgerYearRow[] => {
  const one = { ...p, paths: 1 }
  return resolved(one, { namedFuture: steadyFuture(one), ledgerRows: true }).ledgerRows!
}
const wealth = (r: LedgerYearRow): number => r.end.taxable + r.end.pretax + r.end.roth + (r.end.hsa ?? 0)

describe('the app’s own households', () => {
  it.each<[string, SimulationParams]>([
    ['retired', spine('retired')],
    ['health', spine('health')],
    ['healthnc', spine('healthnc')],
    ['homesale', spine('homesale')],
    ['dip', dated('dip', 4)],
    ['tablewidest', dated('tablewidest', 4)],
  ])('%s: resolves over 200 futures, and no steady-market year ends with less than it did without the loss', { timeout: 60_000 }, (_key, base) => {
    const p = withOverlay(base, { capitalLossCarryover: 60_000 })
    resolved({ ...p, paths: 200 })
    const [plain, rows] = [steadyRows(base), steadyRows(p)]
    expect(rows).toHaveLength(plain.length)
    rows.forEach((r, i) => expect(wealth(r), `t=${r.t}`).toBeGreaterThanOrEqual(wealth(plain[i]!) - 0.01))
    expect(wealth(rows.at(-1)!)).toBeGreaterThan(wealth(plain.at(-1)!) + 1_000)
    // What a year leaves is a figure fixed in dollars, so the next opens on a little less, and on half of that when one of
    // them has passed. A year's own use is what is off gains and off income, less the part that came off nothing.
    const losses = rows.filter((r) => r.taxParts?.capitalLoss !== undefined)
    losses.slice(1).forEach((r, i) => {
      const [before, now] = [losses[i]!, r]
      const opens = now.taxParts!.capitalLoss!
      const share = before.filing === 'mfj' && now.filing === 'single' ? 0.5 : 1
      const carried = before.taxParts!.capitalLoss!.left * share
      expect(opens.left, `t=${now.t}`).toBeLessThanOrEqual(carried)
      expect(opens.other, `t=${now.t}`).toBeLessThanOrEqual(3_000 / 1.02 ** now.t) // the limit is frozen in dollars
      if (opens.left > 0 && r.taxParts!.ordinaryTaxable > 0) expect((opens.left + opens.gains + opens.other) / carried, `t=${now.t}`).toBeCloseTo(1 / 1.0245, 2)
    })
  })

  it('a loss still there when one of them passes: the one left keeps half', () => {
    const rows = steadyRows(withOverlay(spine('retired'), { capitalLossCarryover: 400_000 }))
    const k = rows.findIndex((r) => r.filing === 'single')
    const [before, after] = [rows[k - 1]!.taxParts!.capitalLoss!, rows[k]!.taxParts!.capitalLoss!]
    expect(after.left).toBeGreaterThan(50_000)
    expect((after.left + after.gains + after.other) / before.left).toBeCloseTo(0.5 / 1.0245, 2)
  })

  it('while they work, with investment income, a home sold and gain distributions: no year throws, and the parts add up to the tax', () => {
    const p = dated('dip', 8)
    const start = p.overlay!.startCalendarYear
    const rates: TaxableYieldRates = { ordinary: 0.005, qualified: 0.01, capitalGainDistributions: 0.02, taxFree: 0 }
    const { accumulation, buckets } = p.overlay!
    const busy = withOverlay({ ...p, initialPortfolio: p.initialPortfolio + 300_000 }, {
      buckets: { ...buckets, taxable: 300_000 },
      initialTaxableBasis: 200_000,
      retirementState: 'NC',
      taxableYield: { pool: rates, built: rates },
      accumulation: { ...accumulation!, workingYearInvestmentByPerson: [20_000, 5_000] },
      oneTimeInflows: [{ year: start + 2, cashReal: 100_000, homeSale: { soldForReal: 900_000, paidDollars: 380_000, excludable: true, deflator: 1.05 } }],
    })
    for (const loss of [1_500, 9_000, 45_000, 200_000]) {
      const rows = steadyRows(withOverlay(busy, { capitalLossCarryover: loss }))
      expect(rows.filter((r) => r.workingYear !== undefined).length).toBeGreaterThanOrEqual(8)
      for (const r of rows) {
        const t = r.taxParts!
        const at = `loss ${loss} t=${r.t}`
        expect(t.ordinaryTax + t.gainsTax + t.surtax + t.stateTax + t.unknownKindTax, at).toBeCloseTo(r.taxPaid + (r.workingYear?.taxOnOutsideIncome ?? 0), 1)
        const income = [...r.payTaxableByPerson, ...r.otherIncomeByPerson.map((o) => o.taxable), t.enteredInvestment, t.pretaxTaxed, r.conversion, t.inheritedTaxed, t.interest, t.gain, t.socialSecurityTaxed]
        expect(income.reduce((a, b) => a + b, 0) - (t.capitalLoss?.other ?? 0), at).toBeCloseTo(t.agi, 2)
      }
    }
  })

  it('a job with no pay on record uses the whole yearly limit, with healthcare off too', () => {
    const { healthcareEnabled: _on, enrolledPremium: _e, slcsp: _s, irmaaMagiSeed: _m, medicareExtrasMonthly: _x, ...off } = spine('retired').overlay!
    const p = spine('retired')
    const people = p.people.map((x, i) => ({ ...x, currentAge: 60, birthYear: 1966, socialSecurityClaimAge: 67, retirementAge: i === 0 ? 63 : 60, earnedIncomeReal: i === 0 ? 150_000 : 0 }))
    const rows = steadyRows({ ...p, people, overlay: { ...off, capitalLossCarryover: 20_000 } })
    expect(rows[0]!.payByPerson[0]).toBe(150_000)
    expect(rows[0]!.taxParts!.capitalLoss!.left).toBeCloseTo(17_000, 6)
  })
})

describe('income a year does not spend, and the years between two stops', () => {
  it('income above spending: the bills it pays hold the loss, and so do the bills a conversion is measured against', () => {
    // Both 66, a $144,000 pension, $108,000 of it above spending. $144,000 − $3,000 − $47,500 is $93,500: $2,480 + 12% of
    // $68,700 is $10,724, and Medicare's two bills are $4,869.60, so $92,406.40 is left. A $5,000 conversion owes $600 more,
    // drawn from pre-tax money that is itself taxed 12%: $600 ÷ 0.88. What the income leaves does not move.
    const at = (convert: number) => {
      const ledgerOut: LedgerLoopRow[] = []
      const born = { birthYear: 1960 }
      runTaxAwareDecumulation({ taxable: 0, pretax: 500_000, roth: 0 }, [0], [0], [0], 0.6, 'pre-tax-first', { taxEnabled: true, rmdEnabled: false, household: { startCalendarYear: 2026, filing: 'mfj', owner: born, spouse: born } }, {
        ongoingTaxableGrossUp: [144_000],
        incomeAboveSpending: [108_000],
        healthcareEnabled: true,
        irmaaMagiSeed: [100_000, 100_000],
        capitalLossCarryover: 30_000,
        ...(convert > 0 ? { conversions: [convert] } : {}),
        ledgerOut,
      })
      return ledgerOut[0]!
    }
    expect(at(0).taxPaid).toBeCloseTo(10_724, 2)
    expect([at(0).incomeLeft, at(5_000).incomeLeft]).toEqual([expect.closeTo(92_406.4, 2), expect.closeTo(92_406.4, 2)])
    expect(at(5_000).draw.pretax).toBeCloseTo(600 / 0.88, 2)
    expect(at(5_000).taxParts!.capitalLoss!.left).toBeCloseTo(27_000, 6)
  })

  it('a year with pay that charges Retirement expenses: the loss lowers the tax on that pay, never Pennsylvania’s, and a purchase beside it changes neither', () => {
    const draft: ScenarioDraft = {
      ...DEV_SEEDS.dip,
      retirementState: 'PA',
      laterStop: { personIndex: 1, years: 4, coversBoth: true, spendingStarts: 'first-stop' },
      purchases: [{ id: 'car', name: 'New car', year: DEV_SEEDS.dip.startCalendarYear + 5, amount: 40_000 }],
    }
    const plain = buildCandidateParams(buildDateInput(draft)!, 4, 1)
    const p = withOverlay(plain, { capitalLossCarryover: 200_000 })
    const [without, rows] = [steadyRows(plain), steadyRows(p)]
    const between = rows.filter((r) => r.workingYear !== undefined && r.t >= plain.overlay!.accumulation!.retirementSpending!.fromYear)
    expect(between.map((r) => r.t), '[premise] the four years between the stops').toEqual([4, 5, 6, 7])
    expect(between.map((r) => r.purchaseCost ?? 0)).toEqual([0, 40_000, 0, 0])
    for (const r of between) {
      const [now, then] = [r.taxParts!, without[r.t]!.taxParts!]
      const at = `t=${r.t}`
      expect(now.capitalLoss!.other, at).toBeGreaterThan(2_400)
      expect(now.stateTax, at).toBeGreaterThan(500)
      expect(now.stateTax, at).toBeCloseTo(then.stateTax, 0)
      // The pay's top dollar sits in the 10% bracket. Once a benefit starts, each dollar off income takes 85 cents of it out of
      // tax too: 18.5%.
      const saved = without[r.t]!.workingYear!.taxOnOutsideIncome - r.workingYear!.taxOnOutsideIncome
      expect(saved / now.capitalLoss!.other, at).toBeCloseTo(r.socialSecurity > 0 ? 0.185 : 0.1, 6)
      expect(now.ordinaryTax + now.gainsTax + now.surtax + now.stateTax + now.unknownKindTax, at).toBeCloseTo(r.taxPaid + r.workingYear!.taxOnOutsideIncome, 1)
    }
    const picture = workingYearLedger({ params: p, draftEvents: [] }).year0
    expect(picture.cash).toBeCloseTo(rows[0]!.workingYear!.leftOver, 6)
  })
})

describe('a birth month and a loss in one claim year', () => {
  // Alex, 58, works: $140,000 of pay less $20,000 into the 401(k) is $120,000. Sam, 66, is retired and files this year, 12
  // months early: $3,000 a month less 12 x 5/9% is $2,800. A June birthday is owed from June and paid from July: 6 checks,
  // $16,800, 85% of it taxed ($14,280). A blank month pays 12: $33,600, $28,560 taxed. Pay alone puts the 85% past its band.
  // Deductions: $32,200, $1,650 for Sam at 65+, and $6,000 for the senior deduction (income is under $150,000): $39,850.
  const claimYear = (birthMonth?: number, loss?: number): SimulationParams => {
    const [alex, sam] = DEV_SEEDS.date.people
    const { birthMonth: _none, ...samNoMonth } = sam
    const draft: ScenarioDraft = {
      ...DEV_SEEDS.date,
      people: [
        { ...alex, earnedIncomeReal: 140_000 },
        { ...samNoMonth, birthYear: 1960, currentAge: 66, pia: 36_000, socialSecurityClaimAge: 66, ...(birthMonth !== undefined ? { birthMonth } : {}) },
      ],
      // Savings are Roth money, so Sam's Medicare bill, paid from savings, adds no income.
      enteredAccounts: DEV_SEEDS.date.enteredAccounts.map((a) => ({ ...a, valueToday: a.kind === '401k' ? 0 : 1_100_000 })),
      health: { ...DEV_SEEDS.date.health, workingYearInvestmentByPerson: [0, 0], irmaaMagiSeed: [90_000, 90_000] },
      retirementState: 'FL',
      ...(loss !== undefined ? { lossCarryover: { amount: loss, year: DEV_SEEDS.date.startCalendarYear } } : {}),
    }
    const p = buildCandidateParams(buildDateInput(draft)!, 4, 1)
    // A working year that costs less than it brings in.
    return withOverlay(p, { accumulation: { ...p.overlay!.accumulation!, workingYearCostReal: 50_000 } })
  }

  it('by hand: the checks that arrive set the income, and the loss comes off that income', () => {
    const at = (birthMonth?: number, loss?: number) => {
      const row = steadyRows(claimYear(birthMonth, loss))[0]!
      return { benefit: row.socialSecurity, agi: row.taxParts!.agi, tax: row.taxPaid + row.workingYear!.taxOnOutsideIncome, loss: row.taxParts!.capitalLoss }
    }
    // $131,280 less $39,850 is $91,430: $2,480 + 12% of $66,630. Without the loss, 12% of $3,000 more.
    const june = at(6, 24_000)
    expect(june.benefit).toBeCloseTo(16_800, 6)
    expect(june.agi).toBeCloseTo(131_280, 6)
    expect(june.tax).toBeCloseTo(10_475.6, 6)
    expect(june.loss).toEqual({ gains: 0, other: 3_000, kept: 0, left: 21_000 })
    expect(at(6).tax).toBeCloseTo(10_835.6, 6)
    // With whole years the same couple reaches the 22% bracket, so the same $3,000 is worth $660: $145,560 less $39,850 is
    // $105,710, $11,600 + 22% of $4,910.
    expect(at(undefined, 24_000).tax).toBeCloseTo(12_680.2, 6)
    expect(at(undefined).tax).toBeCloseTo(13_340.2, 6)
  })

  it('the next year pays all 12 checks and takes the next $3,000; the money picture and the solver’s year read the same two figures', () => {
    const p = claimYear(6, 24_000)
    const rows = steadyRows(p)
    expect(rows[1]!.socialSecurity).toBeCloseTo(33_600, 6)
    // $21,000 opens the year and $3,000 of it is that year's limit: a seventh, whatever prices did.
    const second = rows[1]!.taxParts!.capitalLoss!
    expect((second.gains + second.other + second.left) / second.other).toBeCloseTo(7, 6)
    const picture = workingYearLedger({ params: p, draftEvents: [] })
    expect(picture.year0.cash).toBeCloseTo(rows[0]!.workingYear!.leftOver, 6)
    expect(picture.laterYears.find((y) => y.yearsIn === 1)!.events).toContainEqual({ code: 'claimFullYear', person: 1 })
    const anchor = committedIncomeForYear(p, 0)
    expect([anchor.ssBenefit, anchor.committedLossOffset]).toEqual([expect.closeTo(16_800, 6), 3_000])
  })
})

describe('a loss and Roth conversions in several stretches', () => {
  // Both 60 and retired: a $90,000 pension, $50,000 of spending, savings in Roth money, a $5,000 loss from past years.
  // One stretch converts $30,000 in 2026, the next $60,000 in 2027 and in 2028. A conversion is no gain, so each year's
  // loss covers $3,000 of income at most: $3,000 in 2026, and the last $2,000 in 2027.
  const plan = (loss?: number): SimulationParams => {
    const base = DEV_SEEDS.retired
    const person = { birthYear: 1966, currentAge: 60, retirementAge: 60 }
    const built = buildSpineParams({
      ...base,
      people: [{ ...base.people[0], ...person }, { ...base.people[1], ...person }],
      health: { ...base.health, enrolledPremiumMonthlyToday: 1_100, slcspMonthlyToday: 1_000 },
      enteredAccounts: [...base.enteredAccounts, { ...base.enteredAccounts[0]!, id: 'roth', kind: 'roth-ira', valueToday: 600_000 }],
      incomeStreams: [{ ownerIndex: 0, annualRealToday: 90_000, startAge: 60, colaMode: 'real-flat', survivorPct: 1, type: 'pension' }],
      annualSpendingReal: 50_000,
      drawdownPolicy: 'custom',
      drawdownOrder: ['taxable', 'roth', 'pretax'],
      rothConversion: { stretches: [{ annualAmountReal: 30_000, startYearOffset: 0, years: 1 }, { annualAmountReal: 60_000, startYearOffset: 1, years: 2 }] },
      ...(loss !== undefined ? { lossCarryover: { amount: loss, year: base.startCalendarYear } } : {}),
    })!
    // Healthcare off: its premiums would be a second bill for savings to pay.
    const { healthcareEnabled: _on, enrolledPremium: _e, slcsp: _s, irmaaMagiSeed: _m, medicareExtrasMonthly: _x, ...overlay } = built.overlay!
    return { ...built, overlay }
  }

  it('by hand: each stretch’s own year takes its part of the loss, the pension pays its own tax, and savings pay what the conversion adds', () => {
    const rows = steadyRows(plan(5_000))
    expect(rows.slice(0, 4).map((r) => r.conversion)).toEqual([30_000, 60_000, 60_000, 0])
    const [first, second, third] = rows as readonly [LedgerYearRow, LedgerYearRow, LedgerYearRow]

    // 2026: $90,000 + $30,000 - $3,000 - $32,200 = $84,800 taxed: $2,480 + 12% of $60,000 = $9,680. With no conversion,
    // $54,800: $6,080. So the pension leaves $40,000 - $6,080, and savings pay 12% of $30,000.
    expect(first.taxParts!.capitalLoss).toEqual({ gains: 0, other: 3_000, kept: 0, left: 2_000 })
    expect(first.taxParts!.agi).toBeCloseTo(117_000, 6)
    expect(first.taxPaid).toBeCloseTo(9_680, 6)
    expect(first.incomeLeft).toBeCloseTo(33_920, 6)
    expect(first.draw).toMatchObject({ taxable: 0, pretax: 0, roth: expect.closeTo(3_600, 6) })

    // 2027, on 2027's own printed return, prices 2.41% higher: $92,169 of pension, $61,446 converted, $2,000 of loss and
    // $33,200 of deduction leave $118,415: $11,974 to the top of the 12% bracket + 22% of $14,365 = $15,134.30. With no
    // conversion, $56,969: $2,560 + 12% of $31,369 = $6,324.28. Savings pay the $8,810.02 between them.
    const today = (in2027: number) => expect.closeTo(in2027 / 1.0241, 6) as number
    expect(second.taxParts!.capitalLoss).toEqual({ gains: 0, other: today(2_000), kept: 0, left: 0 })
    expect([second.taxPaid, second.incomeLeft, second.draw.roth]).toEqual([today(15_134.3), expect.closeTo(40_000 - 6_324.28 / 1.0241, 6), today(8_810.02)])

    // The second stretch's last year has no loss left.
    expect(third.taxParts!.capitalLoss).toBeUndefined()
  })

  it('the loss changes the tax and never the conversions: it saves $360 in 2026 and 22% of its last $2,000 in 2027', () => {
    const [plain, rows] = [steadyRows(plan()), steadyRows(plan(5_000))]
    expect(plain.map((r) => r.conversion)).toEqual(rows.map((r) => r.conversion))
    expect(plain[0]!.taxPaid - rows[0]!.taxPaid).toBeCloseTo(360, 6)
    expect(plain[1]!.taxPaid - rows[1]!.taxPaid).toBeCloseTo((0.22 * 2_000) / 1.0241, 6)
    expect(plain[2]!.taxPaid - rows[2]!.taxPaid).toBeCloseTo(0, 6)
  })
})

describe('the solver and the money picture', () => {
  it('the solver sizes its conversions with the $3,000 in, and every plan it makes runs', { timeout: 60_000 }, () => {
    const amounts = (p: SimulationParams) =>
      enumerateSolveCandidates(p)!.candidates.flatMap((c) => (c.conversion !== null && 'annualAmountReal' in c.conversion ? [c.conversion.annualAmountReal] : []))
    // Both 65 with no other income in 2026: $32,200 + 2 × $1,650 + 2 × $6,000 is $47,500 of deductions, so the 10% bracket
    // has room for $72,300 and the 12% one for $148,300. The loss makes each $3,000 more.
    const p = withOverlay(spine('retired'), { capitalLossCarryover: 200_000 })
    expect(amounts(spine('retired'))).toEqual(expect.arrayContaining([72_300, 148_300]))
    expect(amounts(p)).toEqual(expect.arrayContaining([75_300, 151_300]))
    for (const seed of [p, withOverlay(spine('health'), { capitalLossCarryover: 8_000 })])
      for (const c of enumerateSolveCandidates(seed)!.candidates) resolved({ ...applyCandidate(seed, c), paths: 1 })
  })

  it('the money picture’s first year is the run’s own, and the loss is worth its bracket’s part of $3,000 to it', () => {
    const picture = (p: SimulationParams) => workingYearLedger({ params: p, draftEvents: [] }).year0
    for (const [key, worth] of [
      ['dip', 0.12 * 3_000],
      ['datesavedtypedpension', 0.22 * 3_000],
      ['tablewidest', (0.24 + 0.038) * 3_000], // over $250,000, with rent: the 3.8% tax falls too
    ] as const) {
      const p = withOverlay(dated(key, 4), { capitalLossCarryover: 30_000 })
      const run = steadyRows(p)[0]!.workingYear!
      expect(picture(p).cash, key).toBeCloseTo(run.leftOver, 6)
      expect(picture(p).goingOut.taxOnOutsideIncome.exact, key).toBeCloseTo(run.taxOnOutsideIncome, 6)
      expect(picture(p).cash - picture(dated(key, 4)).cash, key).toBeCloseTo(worth, 6)
    }
  })
})
