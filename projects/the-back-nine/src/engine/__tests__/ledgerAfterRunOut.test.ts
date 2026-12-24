/**
 * The years after a table's money runs out (`docs/plans/features/after-run-out-phase-b-build-spec.md`, U14; R7 to R12,
 * KTD6 to KTD8, AE2, AE4, AE5): where the recorded pass of a year table runs out, `Distribution.ledgerAfterRunOut` says
 * what that year paid and what every later year had, was billed, paid and fell short by; it is absent where the pass
 * lasts; and a defect in pricing it reads unread while every row stands.
 *
 * ORACLES (DND 012, insight 137). Every expected figure is worked by hand from its outside source before the engine runs:
 * taxable Social Security is IRS Pub 915 Worksheet 1, line by line; the federal tax is the standard deduction, the §63(f)
 * addition for each filer 65 or over, Schedule 1-A Part V's senior bonus in 2025 to 2028, and the bracket table band by
 * band (the bonus apart, each the year's own printed figure, `lawIn`); North Carolina's is its flat rate over its frozen
 * deduction; Medicare is the standard premium plus the add-ons of the highest tier whose line the income two years back is
 * over, then the printed premiums (CMS's for 2027, the Trustees' after it) over the price level; a marketplace quote moves by the age curve; a Social Security benefit is rounded down to the dime a month (POMS
 * RS 00615.101). Each reads its published figure from `@engine/constants` and does its own arithmetic. The figures
 * written in the tests beside them are the same sums done on paper.
 *
 * `taxOverlay` is mocked as a pass-through: it keeps the last run-out tail a run was handed, so a test can feed the same
 * entries to `runOutYearPaid`, and it can spoil that tail, so a test can watch each refusal.
 *
 * Rates in comments are written "≈0.04": the constants gate reads comments too.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { paidFromRunOutOn, simulate, steadyFuture, validateParams } from '@engine/simulate'
import { runOutYearPaid } from '@engine/spendingRule'
import { ledgerCareShortage } from '@engine/sequencing'
import { buildCandidateParams } from '@engine/dateSearch'
import { fromWire, runEngine } from '@engine/engineProtocol'
import { sampleDeathYearOffset } from '@engine/longevity'
import { roughFuture } from '@engine/reference/roughSequence'
import {
  acaAgeRatingCurve,
  age65AdditionMFJ,
  age65AdditionMFJ2027,
  age65AdditionSingle,
  age65AdditionSingle2027,
  irmaa,
  medicareCostTrend,
  medicareExtrasTypical,
  ordinaryBracketsMFJ,
  ordinaryBracketsMFJ2027,
  ordinaryBracketsSingle,
  ordinaryBracketsSingle2027,
  partB2026,
  seniorBonus,
  ssProvisionalThresholds,
  standardDeductionMFJ,
  standardDeductionMFJ2027,
  standardDeductionSingle,
  standardDeductionSingle2027,
  stateRateForYear,
  stateStandardDeductionFor,
} from '@engine/constants'
import { buildDateInput, buildTableBase } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import {
  NEVER_DEPLETED,
  planAsEntered,
  type Distribution,
  type FilingStatus,
  type LedgerAfterRunOutUnread,
  type LedgerRetiredYearAfterRunOut,
  type LedgerRunOutYear,
  type LedgerWorkingYearAfterRunOut,
  type LedgerYearAfterRunOut,
  type LedgerYearRow,
  type NamedFuture,
  type PersonInputs,
  type RunOutTailEntry,
  type SimulationParams,
} from '@shared/model'

/** The last tail a run was handed, and a fault a test plants in it. */
const tail: { last: RunOutTailEntry[]; spoil: ((sink: RunOutTailEntry[]) => void) | undefined } = { last: [], spoil: undefined }
vi.mock('@engine/taxOverlay', async (importOriginal) => {
  const real = await importOriginal<typeof import('@engine/taxOverlay')>()
  return {
    ...real,
    runTaxAwareDecumulation: (...args: Parameters<typeof real.runTaxAwareDecumulation>) => {
      const out = real.runTaxAwareDecumulation(...args)
      const sink = args[7]?.runOutTailOut
      if (sink !== undefined && sink.length > 0) {
        tail.spoil?.(sink)
        tail.last = sink
      }
      return out
    },
  }
})
afterEach(() => {
  tail.spoil = undefined
})
// Every test here runs the real engine, one future at a time; the two that run every seed name their own longer budget.
vi.setConfig({ testTimeout: 60_000 })

// ---------------------------------------------------------------------------------------------------------------------
// The hand oracles
// ---------------------------------------------------------------------------------------------------------------------

const TREND = medicareCostTrend.value
const TABLE_EDGE = TREND.anchorYear + TREND.premiums.length

/** A frozen nominal figure's price level: 1 at and before the trend table's anchor, then the Trustees' near-term rate for
 *  each printed year and their long-run rate for each year past the table. */
const priceLevel = (calendarYear: number): number => {
  let level = 1
  for (let y = TREND.anchorYear + 1; y <= calendarYear; y++) level *= 1 + (y <= TABLE_EDGE ? TREND.cpiNearTermAvg : TREND.cpiUltimate)
  return level
}

/** IRS Pub 915 Worksheet 1, line by line. Lines 8 and 10 are §86's base amount and the gap to its adjusted base amount,
 *  frozen nominal, over the price level. No tax-exempt interest (line 4) and no adjustments (line 6). */
const worksheet1 = (benefits: number, otherIncome: number, filing: FilingStatus, level = 1): number => {
  const th = filing === 'mfj' ? ssProvisionalThresholds.value.mfj : ssProvisionalThresholds.value.single
  const line2 = benefits * 0.5
  const line7 = line2 + otherIncome
  const line8 = th.fiftyPctOver / level
  if (!(line8 < line7)) return 0
  const line9 = line7 - line8
  const line10 = (th.eightyFivePctOver - th.fiftyPctOver) / level
  const line11 = Math.max(0, line9 - line10)
  const line13 = Math.min(line9, line10) / 2
  const line14 = Math.min(line2, line13)
  const line16 = line14 + line11 * 0.85
  return Math.min(line16, benefits * 0.85) // line 18
}

/** The printed federal figures a year reads, and what each is worth in the dollars of a plan built in 2026 or before
 *  (`keep`), counted by hand. Through 2026: the 2026 figures as printed. From 2027: the 2027 figures (Rev. Proc. 2026-35),
 *  back one year at the Trustees' 2.41 %, then 0.28 % less for each year after 2027 (the chained index runs slower than
 *  prices: CBO, February 2026). The 2027 figures are not one multiple of the 2026 ones. */
const lawIn = (filing: FilingStatus, year: number) => {
  const joint = filing === 'mfj'
  return year < 2027
    ? {
        keep: 1,
        deduction: (joint ? standardDeductionMFJ : standardDeductionSingle).value,
        addition: (joint ? age65AdditionMFJ : age65AdditionSingle).value,
        brackets: (joint ? ordinaryBracketsMFJ : ordinaryBracketsSingle).value,
      }
    : {
        keep: 0.9972 ** (year - 2027) / 1.0241,
        deduction: (joint ? standardDeductionMFJ2027 : standardDeductionSingle2027).value,
        addition: (joint ? age65AdditionMFJ2027 : age65AdditionSingle2027).value,
        brackets: (joint ? ordinaryBracketsMFJ2027 : ordinaryBracketsSingle2027).value,
      }
}

/** The federal income tax on an AGI with no capital gain. */
const federalByHand = (agi: number, filing: FilingStatus, count65: number, calendarYear: number): number => {
  const sb = seniorBonus.value
  const level = priceLevel(calendarYear)
  const law = lawIn(filing, calendarYear)
  const inWindow = calendarYear >= seniorBonus.effectiveFrom! && calendarYear <= seniorBonus.sunsetAfter!
  const start = (filing === 'mfj' ? sb.phaseOutStart.mfj : sb.phaseOutStart.single) / level
  const bonusEach = inWindow ? Math.max(0, sb.perPerson65Plus / level - sb.phaseOutRatePerDollar * Math.max(0, agi - start)) : 0
  const deduction = law.deduction * law.keep + (law.addition * law.keep + bonusEach) * count65
  const taxable = Math.max(0, agi - deduction)
  let tax = 0
  let bandFloor = 0
  for (const band of law.brackets) {
    const lineTop = band.upTo === null ? taxable : band.upTo * law.keep
    const bandTop = Math.min(taxable, lineTop)
    if (bandTop > bandFloor) tax += (bandTop - bandFloor) * band.rate
    if (taxable <= lineTop) break
    bandFloor = lineTop
  }
  return tax
}

/** One person's yearly standard premium in today's dollars: the 2026 premium up to the anchor year, then the Trustees'
 *  printed premium over the price level, and past the table that edge figure grown at their real long-run rate. */
const standardPremium = (billYear: number): number => {
  if (billYear <= TREND.anchorYear) return 12 * partB2026.value.standardPremiumMonthly
  const printed = TREND.premiums[Math.min(billYear, TABLE_EDGE) - TREND.anchorYear - 1]!.nominalMonthly
  const real = printed / priceLevel(Math.min(billYear, TABLE_EDGE))
  return 12 * real * ((1 + TREND.ultimateNominalGrowth) / (1 + TREND.cpiUltimate)) ** Math.max(0, billYear - TABLE_EDGE)
}

/** One person's yearly income surcharge for a bill year at or before 2026: the add-ons of the highest tier whose line the
 *  income two years back is over (the lower tiers are "more than" lines). */
const surchargeByHand = (lagged: number, filing: FilingStatus): number => {
  let addOns = 0
  for (const tier of irmaa.value.tiers) {
    const line = filing === 'mfj' ? tier.mfjMagiThreshold : tier.singleMagiThreshold
    if (tier.lowerBoundInclusive ? lagged >= line : lagged > line) addOns = tier.partBSurchargeMonthly + tier.partDSurchargeMonthly
  }
  return 12 * addOns
}

/** A year's benefit on a yearly PIA claimed at a factor of it, rounded down to the dime a month. */
const benefitByHand = (pia: number, factor = 1): number => (Math.floor(Math.floor((pia / 12) * 10 + 1e-9) * factor + 1e-9) / 10) * 12

/** The extra coverage the tool counts for a person on Medicare who has not entered their own. */
const TYPICAL_EXTRAS = 12 * (medicareExtrasTypical.value.partDBaseBeneficiaryMonthly + medicareExtrasTypical.value.medigapPlanGNationalAvgMonthly)

/** The federal marketplace age curve's factor (45 CFR 147.102(e)). */
const ageFactor = (age: number): number => acaAgeRatingCurve.value.factors.find((r) => r.age === age)!.factor
/** Table V.E2's drug-plan premium, 2026 to 2035, and Medicare's cost sharing (1.7% a year over prices to 2035, then 2.3%): how far
 *  the typical extras have outgrown prices by `year`, worked by hand, the drug plan being $38.99 of the $243.99. */
const PART_D_PRINTED = [38.99, 41.33, 43.81, 46.44, 68.93, 71.27, 71.59, 74.01, 75.48, 77.81]
const extrasGrowthByHand = (year: number): number => {
  const n = year - 2026
  const toEdge = Math.min(n, 9)
  const drugPlan = (PART_D_PRINTED[toEdge]! / 38.99 / 1.0241 ** toEdge) * 1.017 ** (n - toEdge)
  return (38.99 * drugPlan + 205 * 1.017 ** toEdge * 1.023 ** (n - toEdge)) / 243.99
}
/** One person's typical extras in `year`, grown by hand. */
const extrasIn = (year: number): number => TYPICAL_EXTRAS * extrasGrowthByHand(year)
/** What out-of-pocket medical of `entered` a year adds to the spending by `year`, by hand: the household's one figure split
 *  evenly, each share at 1.6% a year over prices before that person is 65 and Medicare's cost sharing from 65. */
const medicalGrowthByHand = (entered: number, ages2026: readonly number[], year: number): number => {
  const shares = ages2026.map((age) => {
    let f = 1
    for (let y = 2027; y <= year; y++) f *= age + y - 2026 < 65 ? 1.016 : y <= 2035 ? 1.017 : 1.023
    return f
  })
  return entered * (shares.reduce((a, b) => a + b, 0) / shares.length - 1)
}
/** How far a 2026 marketplace quote has outgrown prices by `year` (2027 to 2036), by hand: KFF's $624 to $703 over the year's
 *  2.41% price rise, then CBO's 2.2% a year. */
const premiumGrowth = (year: number): number => (703 / 624 / 1.0241) * 1.022 ** (year - 2027)

const cents = (x: number): number => Math.round(x * 100) / 100

// ---------------------------------------------------------------------------------------------------------------------
// Readers
// ---------------------------------------------------------------------------------------------------------------------

type Track = 'full' | 'floor' | 'rule'
const resolved = (params: SimulationParams, seed: number, options: Parameters<typeof simulate>[2]): Distribution => {
  const out = simulate(params, seed, options)
  if (out.indeterminate || out.infeasible) throw new Error(`[test] the run did not resolve: ${out.reason}`)
  return out.distribution
}
const table = (params: SimulationParams, future: NamedFuture, ledgerTrack: Track = 'full'): Distribution =>
  resolved(params, 1, { namedFuture: future, ledgerRows: true, ledgerTrack })

const lastRow = (d: Distribution): LedgerYearRow => d.ledgerRows!.at(-1)!
const yearsOf = (d: Distribution): readonly LedgerYearAfterRunOut[] => {
  const after = d.ledgerAfterRunOut
  if (after === undefined) throw new Error('[test] the run carries no later years')
  if ('unread' in after) throw new Error(`[test] the later years read unread: ${after.reason}`)
  return after.years
}
const unreadOf = (d: Distribution): LedgerAfterRunOutUnread => {
  const after = d.ledgerAfterRunOut
  if (after === undefined || !('unread' in after)) throw new Error('[test] the later years do not read unread')
  return after
}
const runOutYear = (d: Distribution): LedgerRunOutYear => {
  const y = yearsOf(d)[0]!
  if (y.kind !== 'run-out') throw new Error(`[test] the list opens on a ${y.kind} year`)
  return y
}
const retiredYear = (d: Distribution, t: number): LedgerRetiredYearAfterRunOut => {
  const y = yearsOf(d).find((x) => x.t === t)
  if (y?.kind !== 'retired') throw new Error(`[test] year ${t} is ${y?.kind ?? 'not on the list'}`)
  return y
}
/** A distribution without the table and what rides beside it. */
const withoutTable = ({ ledgerRows: _rows, ledgerAfterRunOut: _after, ...rest }: Distribution) => rest

/** Every figure of `got` beside the hand year's, key for key (a key one side lacks fails), each number to `digits`. */
const expectYear = (got: unknown, want: unknown, digits: number, path: string): void => {
  if (typeof want === 'number') {
    expect(got, path).toBeCloseTo(want, digits)
    return
  }
  if (typeof want !== 'object' || want === null) {
    expect(got, path).toBe(want)
    return
  }
  expect(Object.keys(got as object).sort(), `${path}: its keys`).toEqual(Object.keys(want).sort())
  for (const [k, v] of Object.entries(want)) expectYear((got as Record<string, unknown>)[k], v, digits, `${path}.${k}`)
}

const flat = (n: number, v: number): number[] => new Array<number>(n).fill(v)
const ZERO_MARKET: SimulationParams['market'] = { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true }
const person = (sex: PersonInputs['sex'], currentAge: number, birthYear: number, pia: number, claim: number): PersonInputs => ({
  sex, currentAge, birthYear, retirementAge: currentAge - 1, earnedIncomeReal: 0, pia, socialSecurityClaimAge: claim,
})

/** A longevity score that kills this person `offset` years in, by the engine's own lifespan rule. */
const scoreDyingAt = (p: PersonInputs, offset: number): number => {
  for (let u = 0.001; u < 1; u += 0.001) if (sampleDeathYearOffset({ sex: p.sex, currentAge: p.currentAge }, u) === offset) return u
  throw new Error(`[test] no score kills a ${p.currentAge}-year-old ${offset} years in`)
}

// ---------------------------------------------------------------------------------------------------------------------
// THE COUPLE, by hand
// ---------------------------------------------------------------------------------------------------------------------

/**
 * A couple born in 1950, both 68 in 2018, on Medicare from year 0, in no priced state, on a market of exactly 0. Every
 * calendar year is 2018 to 2025, before the price index's anchor, so the frozen figures are the statutes' own and every
 * Medicare bill is the 2026 premium.
 *
 * INCOME. He has a PIA of $2,000 a month and she one of $1,500, both claimed at 66, the full age for 1950: $42,000 a year
 * together. She has a fully taxable pension of $96,000. He dies four years in (alive in years 0 to 3), and she then takes
 * the larger benefit, his: $24,000. So $138,000 a year for two, $120,000 for her alone.
 *
 * SPENDING, on a budget: $52,000 held whole for one person ($12,000 of it medical), $50,000 of essentials and $60,000 of
 * extras that fall to three quarters for her alone, and $24,000 of loan payments in every year. Asked for: $186,000 for
 * two; $52,000 + three quarters of $110,000 + $24,000 = $158,500 for her. The essentials: $126,000, then $52,000 + $37,500 +
 * $24,000 = $113,500. With no budget the same $162,000 is one figure with the $12,000 of medical in it: $186,000 for two,
 * and $12,000 + three quarters of $150,000 + $24,000 = $148,500 for her.
 *
 * SAVINGS: $150,000 of pre-tax, all converted to Roth in year 0, so every draw after it is untaxed and adds no income.
 *
 * TAX. Worksheet 1: for two, line 7 is $117,000, line 16 far over line 17, so 85% of $42,000, $35,700, is taxable, an AGI
 * of $131,700, and of $281,700 in year 0 with the conversion. For her, 85% of $24,000, $20,400, and an AGI of $116,400.
 *   year 0: $281,700 − $35,500 = $246,200 taxable: $2,480 + $9,120 + $24,332 + 24% of $34,800 = $44,284.
 *   years 1 to 3: $96,200 taxable: $2,480 + 12% of $71,400 = $11,048.
 *   years 4 to 6 (2022 to 2024, single): $116,400 − $18,150 = $98,250: $1,240 + $4,560 + 22% of $47,850 = $16,327.
 *   year 7 (2025): the bonus is $6,000 − 6% of $41,400 = $3,516, so $94,734: $5,800 + 22% of $44,334 = $15,553.48.
 *
 * PREMIUMS. The standard premium is $2,434.80 a year each. Extra coverage is $100 a month for him and $150 for her: $3,000
 * for two, $1,800 for her. The surcharge reads the income and the filing status of two years back:
 *   years 0 and 1 bill on $100,000 entered for the years before the plan: none.
 *   year 2 bills on year 0's $281,700, over the second joint line: ≈$240.40 a month each, $5,769.60.
 *   year 3 on year 1's $131,700 and years 4 and 5 on $131,700 filed jointly: none (one person's line would bill it).
 *   years 6 and 7 on $116,400 filed single, over the first single line: ≈$95.70 a month, $1,148.40.
 *
 * THE RUN-OUT. Year 0 takes $48,000 + $44,284 + $7,869.60 = $100,153.60 and leaves $49,846.40. Year 1 needs $48,000 +
 * $11,048 + $7,869.60 = $66,917.60, so the money runs out in year 1 with $17,071.20 unpaid.
 */
const HIM = person('male', 68, 1950, 24_000, 66)
const HER = person('female', 68, 1950, 18_000, 66)
const coupleFuture = (horizon: number): NamedFuture => ({ stockZ: flat(horizon, 0), bondZ: flat(horizon, 0), longevityU: [scoreDyingAt(HIM, 4), 0] })
const couple = (over: { readonly horizon?: number; readonly roth?: number; readonly budget?: boolean; readonly year0?: number } = {}): SimulationParams => {
  const horizon = over.horizon ?? 8
  const roth = over.roth ?? 0
  return {
    initialPortfolio: 150_000 + roth,
    annualSpendingReal: 162_000 + (over.year0 ?? 0),
    stockWeight: 1,
    people: [HIM, HER],
    survivorSpendingRatio: 0.75,
    ...(over.budget === false
      ? { survivorOopMedicalReal: 12_000 }
      : { budget: { sticky: flat(horizon, 52_000).map((x, t) => (t === 0 ? x + (over.year0 ?? 0) : x)), scalableEssentials: flat(horizon, 50_000), discretionary: flat(horizon, 60_000) } }),
    loanPaymentsReal: flat(horizon, 24_000),
    drawdownPolicy: 'proportional',
    market: ZERO_MARKET,
    paths: 1,
    maxHorizonYears: horizon,
    longevityMode: 'sampled',
    overlay: {
      taxEnabled: true,
      rmdEnabled: false,
      startCalendarYear: 2018,
      buckets: { taxable: 0, pretax: 150_000, roth },
      filing: 'mfj',
      conversions: [150_000],
      healthcareEnabled: true,
      irmaaMagiSeed: [100_000, 100_000],
      medicareExtrasMonthly: [100, 150],
      income: { incomeByPerson: [{}, { grossFull: flat(horizon, 96_000), taxableFull: flat(horizon, 96_000) }] },
    },
  }
}
const AGI_TWO = 96_000 + worksheet1(42_000, 96_000, 'mfj')
const AGI_Y0 = 246_000 + worksheet1(42_000, 246_000, 'mfj')
const AGI_HER = 96_000 + worksheet1(24_000, 96_000, 'single')
const PREMIUM = standardPremium(2020)
const TAX_TWO = federalByHand(AGI_TWO, 'mfj', 2, 2020)
/** What year 0 and year 1 take beyond their spending: the tax and the two Medicare bills. */
const SAVINGS_Y1 = 150_000 - (48_000 + federalByHand(AGI_Y0, 'mfj', 2, 2018) + 2 * PREMIUM + 3_000)
const SHORTFALL_Y1 = 48_000 + TAX_TWO + 2 * PREMIUM + 3_000 - SAVINGS_Y1

/** One later year of the couple, every figure from the sums above: `asked` is the track's own spending. */
const coupleYear = (t: number, asked: number, income: number, taxBilled: number, medicare: number, surcharge: number, extras: number): LedgerRetiredYearAfterRunOut => {
  const bills = taxBilled + medicare + extras
  const shortBy = Math.max(0, asked + bills - income)
  return {
    kind: 'retired',
    t,
    alive: [t < 4, true],
    socialSecurity: income - 96_000,
    otherIncomeByPerson: [{ gross: 0, taxable: 0 }, { gross: 96_000, taxable: 96_000 }],
    taxBilled,
    premiums: { acaNet: 0, medicare, irmaaSurcharge: surcharge, medicareExtras: extras },
    spendingAsked: asked,
    spendingPaid: asked - shortBy,
    loanOwed: 24_000,
    loanPaid: 24_000,
    shortBy,
    unpaidBills: 0,
    incomeLeft: Math.max(0, income - asked - bills),
  }
}

describe('the hand household: a couple on a budget with a pension, held medical and a loan, its first death three years after the run-out', () => {
  it('the hand figures are the sums on paper', () => {
    expect([AGI_TWO, AGI_Y0, AGI_HER].map(cents)).toEqual([131_700, 281_700, 116_400])
    expect([2018, 2019, 2020, 2021].map((y, i) => cents(federalByHand(i === 0 ? AGI_Y0 : AGI_TWO, 'mfj', 2, y)))).toEqual([44_284, 11_048, 11_048, 11_048])
    expect([2022, 2023, 2024, 2025].map((y) => cents(federalByHand(AGI_HER, 'single', 1, y)))).toEqual([16_327, 16_327, 16_327, 15_553.48])
    expect(cents(PREMIUM)).toBe(2_434.8)
    expect([2 * surchargeByHand(AGI_Y0, 'mfj'), surchargeByHand(AGI_TWO, 'mfj'), surchargeByHand(AGI_HER, 'single')].map(cents)).toEqual([5_769.6, 0, 1_148.4])
    // A single line at d + 1 would bill her, a joint line at d + 2 would not: the two-year lookback keeps its filing status.
    expect([surchargeByHand(AGI_TWO, 'single') > 0, surchargeByHand(AGI_HER, 'mfj')]).toEqual([true, 0])
    expect([SAVINGS_Y1, SHORTFALL_Y1].map(cents)).toEqual([49_846.4, 17_071.2])
  })

  it('the run-out year, the year after it, the first year alone and the first year the single surcharge bills, each to the cent', () => {
    const d = table(couple(), coupleFuture(8))
    expect([lastRow(d).t, lastRow(d).ranOut], '[test setup] the money runs out in year 1').toEqual([1, true])
    const years = yearsOf(d)
    expect(years.map((y) => [y.t, y.kind])).toEqual([[1, 'run-out'], [2, 'retired'], [3, 'retired'], [4, 'retired'], [5, 'retired'], [6, 'retired'], [7, 'retired']])
    // The run-out year paid its $186,000 less the $17,071.20 the depletion test found unpaid. Its income, tax and premiums
    // are on the row and nowhere here. (The solve leaves about a millionth of a dollar in each funded year's draw.)
    const ranOut: LedgerRunOutYear = {
      kind: 'run-out', t: 1, alive: [true, true],
      spendingAsked: 186_000, spendingPaid: 186_000 - SHORTFALL_Y1, loanOwed: 24_000, loanPaid: 24_000, shortBy: SHORTFALL_Y1, unpaidBills: 0, incomeLeft: 0, hsaLeft: 0,
    }
    expect(cents(ranOut.spendingPaid)).toBe(168_928.8)
    expectYear(years[0], ranOut, 4, 'the run-out year')
    expect([lastRow(d).socialSecurity, cents(lastRow(d).taxPaid), lastRow(d).alive]).toEqual([42_000, 11_048, [true, true]])
    // Each later year: its income less its tax and premiums is all it spends.
    const tax = (y: number) => federalByHand(AGI_HER, 'single', 1, y)
    const late = PREMIUM + surchargeByHand(AGI_HER, 'single')
    const hand = [
      coupleYear(2, 186_000, 138_000, TAX_TWO, 2 * (PREMIUM + surchargeByHand(AGI_Y0, 'mfj')), 2 * surchargeByHand(AGI_Y0, 'mfj'), 3_000),
      coupleYear(3, 186_000, 138_000, TAX_TWO, 2 * PREMIUM, 0, 3_000),
      coupleYear(4, 158_500, 120_000, tax(2022), PREMIUM, 0, 1_800),
      coupleYear(5, 158_500, 120_000, tax(2023), PREMIUM, 0, 1_800),
      coupleYear(6, 158_500, 120_000, tax(2024), late, surchargeByHand(AGI_HER, 'single'), 1_800),
      coupleYear(7, 158_500, 120_000, tax(2025), late, surchargeByHand(AGI_HER, 'single'), 1_800),
    ]
    expect(hand.map((y) => [cents(y.spendingPaid), cents(y.shortBy)])).toEqual([
      [113_312.8, 72_687.2],
      [119_082.4, 66_917.6],
      [99_438.2, 59_061.8],
      [99_438.2, 59_061.8],
      [98_289.8, 60_210.2],
      [99_063.32, 59_436.68],
    ])
    hand.forEach((y, i) => expectYear(years[i + 1], y, 6, `year ${y.t}`))
  })

  it('long-term care that starts after the run-out: the year holds the cost once, inside what it asked for and its shortage; every other year is the year it was', () => {
    // His last two years alive are 2 and 3, entered at $30,000 and $31,000 a year. No tax rule here and no premium reads
    // the cost, and income has nothing left over, so each year pays the same dollars and is short by the whole cost more:
    // $72,687.20 + $30,000 = $102,687.20 and $66,917.60 + $31,000 = $97,917.60.
    const cared: SimulationParams = { ...couple(), longTermCare: [{ years: 2, costByYearReal: [28_000, 29_000, 30_000, 31_000, 0, 0, 0, 0] }, null] }
    const d = table(cared, coupleFuture(8))
    const without = table(couple(), coupleFuture(8))
    expect(d.ledgerRows, 'no row holds a care year').toEqual(without.ledgerRows)
    const [two, three] = [retiredYear(d, 2), retiredYear(d, 3)]
    expect([two, three].map((y) => [y.careCost, y.spendingAsked, cents(y.spendingPaid), cents(y.shortBy)])).toEqual([
      [30_000, 216_000, 113_312.8, 102_687.2],
      [31_000, 217_000, 119_082.4, 97_917.6],
    ])
    expect([two, three].map((y) => ledgerCareShortage(y, y.careCost))).toEqual([30_000, 31_000])
    const others = (x: Distribution) => yearsOf(x).filter((y) => y.t !== 2 && y.t !== 3)
    expect(others(d)).toEqual(others(without))
    for (const y of others(d)) expect('careCost' in y, `year ${y.t}`).toBe(false)
  })

  it('care brings only the shortage that would not be there without it', () => {
    // $50,000 of income against $60,000 of needs, $40,000 of them care: $20,000 with no care is covered, so all $10,000 is care's.
    expect(ledgerCareShortage({ shortBy: 10_000 }, 40_000)).toBe(10_000)
    expect(ledgerCareShortage({ shortBy: 0 }, 40_000)).toBeUndefined()
    expect(ledgerCareShortage({ shortBy: 10_000 }, undefined)).toBeUndefined()
  })

  it('AE5: the essentials table runs out in its own year 5 and asks for the essentials’ spending; the income above its spending has paid what it could of the tax and premiums', () => {
    // A one-time $57,000 of essentials in year 0, so the essentials run out. Year 0 spends $183,000 against $138,000 and
    // draws $45,000 + $52,153.60 of bills = $97,153.60. From year 1 the income is above the spending ($138,000 over
    // $126,000, then $120,000 over $113,500) and pays that much of the bills, so savings pay the rest: $18,917.60 and
    // $24,687.20 and $18,917.60, each less $12,000, then $20,561.80 less $6,500. That leaves $12,262.20 at the top of year
    // 5, against $14,061.80: $1,799.60 goes unpaid, and the $6,500 is never counted a second time.
    const d = table(couple({ year0: 57_000 }), coupleFuture(8), 'floor')
    const tax = (y: number) => federalByHand(AGI_HER, 'single', 1, y)
    const draws = [
      federalByHand(AGI_Y0, 'mfj', 2, 2018) + 2 * PREMIUM + 3_000,
      TAX_TWO + 2 * PREMIUM + 3_000,
      TAX_TWO + 2 * (PREMIUM + surchargeByHand(AGI_Y0, 'mfj')) + 3_000,
      TAX_TWO + 2 * PREMIUM + 3_000,
      tax(2022) + PREMIUM + 1_800,
    ]
    expect(draws.map(cents)).toEqual([52_153.6, 18_917.6, 24_687.2, 18_917.6, 20_561.8])
    const fromIncome = [-45_000, 12_000, 12_000, 12_000, 6_500]
    const shortfall = tax(2023) + PREMIUM + 1_800 - 6_500 - (150_000 - draws.reduce((a, b, t) => a + b - fromIncome[t]!, 0))
    expect(cents(shortfall)).toBe(1_799.6)
    expect([lastRow(d).t, lastRow(d).ranOut, d.depletionYears[0]], '[test setup] the essentials run out in year 5, the full pass in year 0').toEqual([5, true, 0])
    const years = yearsOf(d)
    expect(years.map((y) => [y.t, y.kind])).toEqual([[5, 'run-out'], [6, 'retired'], [7, 'retired']])
    expectYear(years[0], {
      kind: 'run-out', t: 5, alive: [false, true],
      spendingAsked: 113_500, spendingPaid: 113_500 - shortfall, loanOwed: 24_000, loanPaid: 24_000, shortBy: shortfall, unpaidBills: 0, incomeLeft: 0, hsaLeft: 0,
    }, 4, 'the run-out year')
    const late = PREMIUM + surchargeByHand(AGI_HER, 'single')
    const hand = [6, 7].map((t) => coupleYear(t, 113_500, 120_000, tax(2018 + t), late, surchargeByHand(AGI_HER, 'single'), 1_800))
    expect(hand.map((y) => [cents(y.spendingPaid), cents(y.shortBy)])).toEqual([[98_289.8, 15_210.2], [99_063.32, 14_436.68]])
    hand.forEach((y, i) => expectYear(years[i + 1], y, 6, `year ${y.t}`))
  })

  it('AE5: an essentials table whose full pass alone runs out carries no key, and neither does any table that lasts', () => {
    // $50,000 more of Roth: the essentials' eight draws, with the income above their spending paying first, come to
    // $124,446.48 of $200,000, so they last; the
    // full pass, $48,000 a year deeper, runs out in year 2.
    const d = table(couple({ roth: 50_000 }), coupleFuture(8), 'floor')
    expect([d.depletionYears[0], lastRow(d).t, lastRow(d).ranOut], '[test setup] the full pass runs out, the essentials last').toEqual([2, 7, false])
    expect('ledgerAfterRunOut' in d).toBe(false)
    const lasts = table(couple({ roth: 1_000_000 }), coupleFuture(8))
    expect(lasts.depletionYears[0], '[test setup] the full pass lasts').toBe(NEVER_DEPLETED)
    expect('ledgerAfterRunOut' in lasts).toBe(false)
  })

  it('with no budget the one spending figure holds the medical: she alone is asked for $148,500, and the same money pays the same', () => {
    const d = table(couple({ budget: false }), coupleFuture(8))
    expect(lastRow(d).t, '[test setup] the same spending for two, so the same run-out').toBe(1)
    const want = coupleYear(4, 148_500, 120_000, federalByHand(AGI_HER, 'single', 1, 2022), PREMIUM, 0, 1_800)
    expect([cents(want.spendingPaid), cents(want.shortBy)]).toEqual([99_438.2, 49_061.8])
    expectYear(retiredYear(d, 4), want, 6, 'her first year alone')
    expect(runOutYear(d).spendingAsked).toBe(186_000)
  })

  it('a run-out in the plan’s last year: the run-out entry and no later year', () => {
    const d = table(couple({ horizon: 2 }), coupleFuture(2))
    expect([lastRow(d).t, lastRow(d).ranOut]).toEqual([1, true])
    expect(yearsOf(d)).toHaveLength(1)
    expect(runOutYear(d).shortBy).toBeCloseTo(SHORTFALL_Y1, 4)
  })
})

describe('each input at zero (insight 197), and the savings account a run-out leaves behind', () => {
  it('one person with no income, no tax, no premium, no loan, no budget and no HSA: the last savings, then nothing', () => {
    // $120,000 of Roth, $50,000 a year, a market of 0: year 2 opens on $20,000, pays it and is $30,000 short. Year 3 pays 0.
    const alone = person('female', 70, 1952, 0, 70)
    const p: SimulationParams = {
      initialPortfolio: 120_000, annualSpendingReal: 50_000, stockWeight: 1, people: [alone], survivorSpendingRatio: 0.75, drawdownPolicy: 'proportional',
      market: ZERO_MARKET, paths: 1, maxHorizonYears: 4, longevityMode: 'fixed-horizon',
      overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2022, buckets: { taxable: 0, pretax: 0, roth: 120_000 }, filing: 'single' },
    }
    const d = table(p, { stockZ: flat(4, 0), bondZ: flat(4, 0), longevityU: [0.5] })
    expect(yearsOf(d)).toEqual([
      { kind: 'run-out', t: 2, alive: [true], spendingAsked: 50_000, spendingPaid: 20_000, loanOwed: 0, loanPaid: 0, shortBy: 30_000, unpaidBills: 0, incomeLeft: 0, hsaLeft: 0 },
      {
        kind: 'retired', t: 3, alive: [true], socialSecurity: 0, otherIncomeByPerson: [{ gross: 0, taxable: 0 }], taxBilled: 0,
        premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 },
        spendingAsked: 50_000, spendingPaid: 0, loanOwed: 0, loanPaid: 0, shortBy: 50_000, unpaidBills: 0, incomeLeft: 0,
      },
    ])
  })

  it('an HSA outlives the run-out: the entry holds what it had at the top of the year less what it spent', () => {
    // Both 68 in 2022 (born 1954, full age 66): $42,000 of Social Security, his $60,000 pension, $130,000 of spending with
    // $5,000 of medical in it, $10,000 of Roth and a $50,000 HSA, healthcare not priced.
    // The year needs $28,000 past its income. The HSA pays the $5,000 of medical, so $23,000 and the tax are left.
    // Worksheet 1: line 7 $81,000, line 16 $37,450 over line 17's $35,700; AGI $95,700, $60,200 taxable: $2,480 + 12% of
    // $35,400 = $6,728. $29,728 against $10,000 of Roth: out of money in year 0, $19,728 short, with $45,000 in the HSA.
    const tax = federalByHand(60_000 + worksheet1(42_000, 60_000, 'mfj'), 'mfj', 2, 2022)
    expect(cents(tax)).toBe(6_728)
    const p: SimulationParams = {
      initialPortfolio: 60_000, annualSpendingReal: 130_000, stockWeight: 1, people: [person('male', 68, 1954, 24_000, 66), person('female', 68, 1954, 18_000, 66)],
      survivorSpendingRatio: 0.75, drawdownPolicy: 'proportional', market: ZERO_MARKET, paths: 1, maxHorizonYears: 2, longevityMode: 'fixed-horizon',
      overlay: {
        taxEnabled: true, rmdEnabled: false, startCalendarYear: 2022, buckets: { taxable: 0, pretax: 0, roth: 10_000, hsa: 50_000 }, filing: 'mfj',
        hsaOwnerIndex: 0, oopMedical: flat(2, 5_000), income: { incomeByPerson: [{ grossFull: flat(2, 60_000), taxableFull: flat(2, 60_000) }, {}] },
      },
    }
    const d = table(p, { stockZ: flat(2, 0), bondZ: flat(2, 0), longevityU: [0.5, 0.5] })
    const y = runOutYear(d)
    expect([y.t, lastRow(d).end.hsa], 'the row closes the account at 0').toEqual([0, 0])
    expect(y.hsaLeft).toBeCloseTo(45_000, 9)
    expect(y.shortBy).toBeCloseTo(23_000 + tax - 10_000, 6)
    expect(y.spendingPaid).toBeCloseTo(130_000 - 19_728, 6)
    // The year after lives on $102,000 less the tax: the HSA's money is in no figure of it.
    expect(retiredYear(d, 1).spendingPaid).toBeCloseTo(102_000 - tax, 6)
    expect(retiredYear(d, 1).premiums).toEqual({ acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 })
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// Households through the app's own intake, in the rough market
// ---------------------------------------------------------------------------------------------------------------------

const Y = 2026
const retiree = (name: string, sex: 'male' | 'female', age: number, pia: number, claim: number) => ({
  name, sex, birthYear: Y - age, currentAge: age, workStatus: 'retired' as const, retirementAge: Math.min(age, 60), earnedIncomeReal: 0, pia, socialSecurityClaimAge: claim,
})
const account = (kind: 'traditional-ira' | 'roth-ira', ownerIndex: 0 | 1, valueToday: number) => ({
  id: `acct-${ownerIndex}-${kind}`, ownerIndex, kind, valueToday, manualBlend: { kind: 'exact' as const, stockPct: 60, bondPct: 30, cashPct: 10 },
})
/** The marketplace seed (`health`) with no Roth plan: every household below replaces its people, money and spending. */
const household = (over: Partial<ScenarioDraft>): ScenarioDraft => {
  const { rothConversion: _none, ...base } = DEV_SEEDS.health
  return { ...base, ...over }
}
/** A retired household's table run, as the page asks for it: the plan as entered on one named future. */
const draftTable = (draft: ScenarioDraft, view: 'steady' | 'rough' = 'rough'): Distribution => {
  const base = buildTableBase(draft, undefined, 'entered')
  if (base.kind !== 'run') throw new Error(`[test] the household builds no table: ${base.reason}`)
  const params = { ...planAsEntered(base.params), paths: 1 }
  return table(params, futureOf(params, view))
}
const futureOf = (params: SimulationParams, view: 'steady' | 'rough'): NamedFuture => {
  if (view === 'steady') return steadyFuture(params)
  const rough = roughFuture(params)
  if (!rough.ok) throw new Error(`[test] no rough future: ${rough.reason}`)
  return rough.future
}

describe('planted households, each a shape no seed holds', () => {
  it('AE2: premiums above the year’s income pay nothing toward spending, and the year is short by its spending and the premiums', () => {
    // Dana is 61 and Lee 59 in 2026, $66,000 a year with $4,000 of medical in it, every claim ahead of them.
    // 2031: no income, so no tax. Dana, 66, is on Medicare with the typical extra coverage. Lee, 64, is alone on the
    // marketplace, and at no income, under the poverty line, pays the full premium: his share of the $1,600 a month for two
    // in the year they reach 61 and 59, moved by the age curve and by five years of premium growth. A plan is priced by the
    // age on January 1 (45 CFR 147.102): 60 and 58 in 2026, and 63 for Lee in 2031.
    const d = draftTable(
      household({
        people: [retiree('Dana', 'female', 61, 28_000, 67), retiree('Lee', 'male', 59, 22_000, 67)],
        enteredAccounts: [account('traditional-ira', 0, 330_000), account('roth-ira', 1, 60_000)],
        annualSpendingReal: 66_000,
        health: { enrolledPremiumMonthlyToday: 1_600, slcspMonthlyToday: 1_400, oopMedicalAnnual: 4_000 },
      }),
    )
    expect(Y + lastRow(d).t, '[test setup] out of money in 2030').toBe(2030)
    const marketplace = ((12 * 1_600 * ageFactor(63)) / (ageFactor(60) + ageFactor(58))) * premiumGrowth(2031)
    const bills = marketplace + standardPremium(2031) + extrasIn(2031)
    const asked = 66_000 + medicalGrowthByHand(4_000, [61, 59], 2031)
    expect([marketplace, standardPremium(2031), extrasIn(2031), bills].map(cents)).toEqual([12_927.03, 2_898.66, 3_435.57, 19_261.26])
    expectYear(retiredYear(d, 5), {
      kind: 'retired', t: 5, alive: [true, true], socialSecurity: 0, otherIncomeByPerson: [{ gross: 0, taxable: 0 }, { gross: 0, taxable: 0 }], taxBilled: 0,
      premiums: { acaNet: marketplace, medicare: standardPremium(2031), irmaaSurcharge: 0, medicareExtras: extrasIn(2031) },
      spendingAsked: asked, spendingPaid: 0, loanOwed: 0, loanPaid: 0, shortBy: asked + bills, unpaidBills: bills, incomeLeft: 0,
    }, 6, '2031')
    // 2032: Dana claims at 67, her full age. Both are on Medicare. Half her benefit is under §86's line, so no tax.
    const benefit = benefitByHand(28_000)
    const two = 2 * (standardPremium(2032) + extrasIn(2032))
    expect([cents(benefit), worksheet1(benefit, 0, 'mfj', priceLevel(2032)), cents(two)]).toEqual([27_999.6, 0, 12_970.51])
    const next = retiredYear(d, 6)
    expect([next.socialSecurity, next.taxBilled, next.unpaidBills]).toEqual([expect.closeTo(benefit, 6), 0, 0])
    expect(next.spendingPaid).toBeCloseTo(benefit - two, 6)
    expect(next.shortBy).toBeCloseTo(66_000 + medicalGrowthByHand(4_000, [61, 59], 2032) + two - benefit, 6)
  })

  it('A1: with no income the loan goes unpaid too, from the run-out year to 2035; in 2036 the first claim pays part of it', () => {
    // Gwen is 57 and Neil 56 in 2026, both claims at 67, $64,000 a year and a $300,000 mortgage at $2,250 a month: $27,000
    // a year, level in dollars, so it is divided by the price level. No income before Gwen's claim in 2036.
    const d = draftTable(
      household({
        people: [retiree('Gwen', 'female', 57, 30_000, 67), retiree('Neil', 'male', 56, 26_000, 67)],
        enteredAccounts: [account('traditional-ira', 0, 544_000), account('roth-ira', 1, 66_000)],
        annualSpendingReal: 64_000,
        loans: [{ id: 'loan-mortgage', name: 'Mortgage', owner: 'both', balance: 300_000, balanceYear: Y, balanceMonth: 1, interestRate: 0.055, monthlyPayment: 2_250 }],
        health: { enrolledPremiumMonthlyToday: 1_300, slcspMonthlyToday: 1_150, oopMedicalAnnual: 4_000 },
      }),
    )
    expect(Y + lastRow(d).t, '[test setup] out of money in 2031').toBe(2031)
    const loan = (year: number) => (12 * 2_250) / priceLevel(year)
    // The run-out year's savings did not reach its tax and premiums, so it paid nothing toward its spending either.
    const first = runOutYear(d)
    expect([first.spendingPaid, first.loanPaid]).toEqual([0, 0])
    expect(first.loanOwed).toBeCloseTo(loan(2031), 6)
    expect(first.spendingAsked).toBeCloseTo(64_000 + medicalGrowthByHand(4_000, [57, 56], 2031) + loan(2031), 6)
    expect(first.unpaidBills).toBeGreaterThan(0)
    for (const year of [2032, 2033, 2034, 2035]) {
      const y = retiredYear(d, year - Y)
      expect([y.spendingPaid, y.loanPaid, y.taxBilled], `${year}`).toEqual([0, 0, 0])
      expect(y.loanOwed, `${year}`).toBeCloseTo(loan(year), 6)
    }
    // 2034: Gwen, 65, is on Medicare; Neil, 64 that year and priced at 63 (his age on January 1), pays the full marketplace premium. 2035: both are on Medicare.
    const in2034 = ((12 * 1_300 * ageFactor(63)) / (ageFactor(56) + ageFactor(55))) * premiumGrowth(2034) + standardPremium(2034) + extrasIn(2034)
    expect(retiredYear(d, 8).unpaidBills).toBeCloseTo(in2034, 6)
    expect(retiredYear(d, 9).unpaidBills).toBeCloseTo(2 * (standardPremium(2035) + extrasIn(2035)), 6)
    // 2036: Gwen's $30,000 (untaxed: half of it is under §86's line) pays both Medicare bills first, and what is left,
    // $15,529.14, goes to the loan, which asks for $21,280.53.
    const bills = 2 * (standardPremium(2036) + extrasIn(2036))
    const left = benefitByHand(30_000) - bills
    expect(worksheet1(30_000, 0, 'mfj', priceLevel(2036))).toBe(0)
    expect([left, loan(2036)].map(cents)).toEqual([15_529.14, 21_280.53])
    const y = retiredYear(d, 10)
    expect([y.loanPaid, y.spendingPaid, y.loanOwed].map(cents)).toEqual([15_529.14, 15_529.14, 21_280.53])
    expect(y.unpaidBills).toBe(0)
  })

  it('income that covers everything: short by is 0 and the rest is income left over', () => {
    // Saul is 63 and Tina 60 in 2026, claims at 70 (three years past the full age: 24% more), $66,000 a year. His $40,000
    // pension, level in today's dollars, starts at 72, in 2035; Tina claims in 2036.
    const d = draftTable(
      household({
        people: [retiree('Saul', 'male', 63, 24_000, 70), retiree('Tina', 'female', 60, 18_000, 70)],
        enteredAccounts: [account('traditional-ira', 0, 420_000)],
        incomeStreams: [{ type: 'pension', ownerIndex: 0, annualRealToday: 40_000, startAge: 72, colaMode: 'real-flat', survivorPct: 1 }],
        annualSpendingReal: 66_000,
        health: { enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_300, oopMedicalAnnual: 4_000 },
      }),
    )
    expect(lastRow(d).ranOut && Y + lastRow(d).t < 2033, '[test setup] out of money before either claim').toBe(true)
    const his = benefitByHand(24_000, 1.24)
    const hers = benefitByHand(18_000, 1.24)
    expect([his, hers].map(cents)).toEqual([29_760, 22_320])
    const taxIn = (year: number, benefits: number) => federalByHand(40_000 + worksheet1(benefits, 40_000, 'mfj', priceLevel(year)), 'mfj', 2, year)
    const billsIn = (year: number) => 2 * (standardPremium(year) + extrasIn(year))
    const askedIn = (year: number) => 66_000 + medicalGrowthByHand(4_000, [63, 60], year)
    expect([taxIn(2035, his), taxIn(2036, his + hers), billsIn(2035), billsIn(2036)].map(cents)).toEqual([2_674.29, 3_897, 14_218.04, 14_470.86])
    // The taxes on paper: 2035, $21,305.56 of the benefit taxable, so $61,305.56 less 2027's $36,600 deduction
    // for two at 65 or over × 0.9972⁸ ÷ 1.0241 ($34,945.95) = $26,359.61 taxable: 10% to 2027's $25,600 × the same = $24,443.07,
    // then 12%. 2036, $31,385.53 of the benefits: $36,537.42 taxable, 10% to $24,374.63.
    // 2035: $69,760 of income against $66,643.88 (the medical in it grown) + $2,674.29 + $14,218.04: still $13,776.21 short.
    const y35 = retiredYear(d, 9)
    expect(cents(askedIn(2035) + taxIn(2035, his) + billsIn(2035) - 40_000 - his), 'the hand sum before rounding its parts').toBe(13_776.21)
    expect([y35.shortBy, y35.spendingPaid, y35.taxBilled].map(cents)).toEqual([13_776.21, 52_867.67, 2_674.29])
    expect(y35.incomeLeft).toBe(0)
    // 2036: $92,080 against $66,750.69 + $3,897.00 + $14,470.86: paid in full, $6,961.46 left over (a cent
    // more than these rounded parts give: the line below sums them unrounded).
    const y36 = retiredYear(d, 10)
    expect([y36.shortBy, y36.spendingPaid, y36.unpaidBills]).toEqual([0, expect.closeTo(askedIn(2036), 6), 0])
    expect(cents(40_000 + his + hers - askedIn(2036) - taxIn(2036, his + hers) - billsIn(2036)), 'the hand sum before rounding its parts').toBe(6_961.46)
    expect(cents(y36.incomeLeft)).toBe(6_961.46)
    expect(y36.otherIncomeByPerson).toEqual([{ gross: 40_000, taxable: 40_000 }, { gross: 0, taxable: 0 }])
  })

  it('a priced state: the year’s tax is its federal and its state part together', () => {
    // North Carolina. Ruth is 66 and Carl 60 in 2026, both claims at 67 (their full age). Her $18,000 pension, level in
    // dollars, starts at 68; his $9,000 of rent is level in today's dollars.
    const base = household({
      retirementState: 'NC',
      people: [retiree('Ruth', 'female', 66, 24_000, 67), retiree('Carl', 'male', 60, 20_000, 67)],
      enteredAccounts: [account('traditional-ira', 0, 420_000)],
      incomeStreams: [
        { type: 'pension', ownerIndex: 0, annualRealToday: 18_000, startAge: 68, colaMode: 'nominal-flat', survivorPct: 0.5 },
        { type: 'rental', ownerIndex: 1, annualRealToday: 9_000, startAge: 60, colaMode: 'real-flat', survivorPct: 1 },
      ],
      annualSpendingReal: 82_000,
      health: { enrolledPremiumMonthlyToday: 900, slcspMonthlyToday: 800, irmaaMagiSeed: [60_000, 60_000], oopMedicalAnnual: 5_000 },
    })
    const d = draftTable(base)
    // 2034 (year 8): both on Medicare, both claims in.
    expect(lastRow(d).ranOut && lastRow(d).t < 8, '[test setup] out of money before 2034').toBe(true)
    const table8 = buildTableBase(base, undefined, 'entered')
    if (table8.kind !== 'run') throw new Error('[test] no table')
    const level = priceLevel(2034)
    const pension = 18_000 / (1 + table8.params.market.inflation.mean) ** 8
    const benefits = benefitByHand(24_000) + benefitByHand(20_000)
    expect(cents(benefits)).toBe(43_999.2)
    const federal = federalByHand(pension + 9_000 + worksheet1(benefits, pension + 9_000, 'mfj', level), 'mfj', 2, 2034)
    const state = Math.max(0, pension + 9_000 - stateStandardDeductionFor('NC', 'mfj') / level) * stateRateForYear('NC', 2034)
    expect([federal > 10, state > 10], '[test setup] both parts are real money').toEqual([true, true])
    const y = retiredYear(d, 8)
    expect(y.taxBilled).toBeCloseTo(federal + state, 6)
    expect(y.otherIncomeByPerson.map((o) => cents(o.gross))).toEqual([cents(pension), 9_000])
    expect(y.spendingPaid).toBeCloseTo(benefits + pension + 9_000 - federal - state - 2 * (standardPremium(2034) + extrasIn(2034)), 5)
  })
})

describe('a year someone still works (R12): its income and no cost figure', () => {
  // `dateshort`: Alex works for $30,000 and Sam is retired, both with Social Security already claimed. At a twentieth of
  // their balances, with work stopping four years in, the money runs out while Alex works.
  const STOP = 4
  const couple4 = (share: number): { readonly params: SimulationParams; readonly future: NamedFuture } => {
    const draft = DEV_SEEDS.dateshort
    const input = buildDateInput({ ...draft, enteredAccounts: draft.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! * share })) })
    if (input === null) throw new Error('[test] dateshort builds no date input')
    const params = buildCandidateParams(input, STOP, 1)
    return { params, future: steadyFuture(params) }
  }
  const run = (share: number) => {
    const { params, future } = couple4(share)
    return table(params, future)
  }

  it('the run-out year and each later working year say who earned what; the first retired year is priced', () => {
    const d = run(0.05)
    const funded = run(1).ledgerRows!
    expect([lastRow(d).ranOut, lastRow(d).t < STOP - 1, funded.length > STOP], '[test setup] out of money with a working year still to come; the twin with its savings is not').toEqual([true, true, true])
    const years = yearsOf(d)
    expect(years.map((y) => y.kind)).toEqual(years.map((y) => (y.t < STOP ? 'working' : 'retired')))
    for (const y of years.filter((x): x is LedgerWorkingYearAfterRunOut => x.kind === 'working')) {
      const ranOutNow = y.t === lastRow(d).t
      expect(Object.keys(y).sort(), `year ${y.t}: income alone, and the HSA in the run-out year`).toEqual(['alive', ...(ranOutNow ? ['hsaLeft'] : []), 'kind', 'otherIncomeByPerson', 'payByPerson', 'socialSecurity', 't'])
      expect(y.payByPerson).toEqual([30_000, 0])
      // The same year of the same household with its savings: what it earned does not depend on them.
      const twin = funded[y.t]!
      expect([y.socialSecurity, y.otherIncomeByPerson, y.alive], `year ${y.t}`).toEqual([twin.socialSecurity, twin.otherIncomeByPerson, twin.alive])
      expect(y.socialSecurity).toBeGreaterThan(0)
    }
    // 2030: both on Medicare with the typical extra coverage, Social Security alone (half of it under §86's line).
    const first = retiredYear(d, STOP)
    const bills = 2 * (standardPremium(2030) + extrasIn(2030))
    expect(first.socialSecurity).toBe(funded[STOP]!.socialSecurity)
    expect(worksheet1(first.socialSecurity, 0, 'mfj', priceLevel(2030))).toBe(0)
    expect([first.taxBilled, first.spendingAsked]).toEqual([0, 70_000])
    expect(first.spendingPaid).toBeCloseTo(first.socialSecurity - bills, 6)
  })

  it('a run-out in a working year says what the HSA still holds, and no later year does', () => {
    // The same couple at $100 of savings and a $12,000 HSA: the first year's draw is more than $100, so the money runs out in
    // year 0, with the HSA at its entered balance less the year's own medical.
    const { params, future } = couple4(0.05)
    const overlay = params.overlay!
    const MEDICAL = 1_500
    const p: SimulationParams = {
      ...params,
      initialPortfolio: 12_100,
      overlay: { ...overlay, buckets: { taxable: 100, pretax: 0, roth: 0, hsa: 12_000 }, hsaOwnerIndex: 0, oopMedical: flat(params.maxHorizonYears, MEDICAL), initialTaxableBasis: 100, ...(overlay.pretaxByPerson ? { pretaxByPerson: [0, 0] } : {}) },
    }
    const d = table(p, future)
    const years = yearsOf(d)
    expect([lastRow(d).t, lastRow(d).end.hsa, years[0]!.kind, years[1]!.kind], '[test setup] out in year 0, a working year; the row closes the HSA at 0').toEqual([0, 0, 'working', 'working'])
    expect((years[0] as LedgerWorkingYearAfterRunOut).hsaLeft).toBeCloseTo(12_000 - MEDICAL, 9)
    expect(years.slice(1).filter((y) => 'hsaLeft' in y)).toEqual([])
  })

  it('refused: a working year the tail prices as retired', () => {
    const { params, future } = couple4(0.05)
    tail.spoil = (sink) => {
      const i = sink.findIndex((e) => e.kind === 'working')
      sink[i] = { t: sink[i]!.t, kind: 'retired', tax: { federal: 0, state: 0 }, premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 } }
    }
    expect(unreadOf(table(params, future)).reason).toMatch(/^\[simulate\] the run-out tail marks year \d retired, and the year's cash holds it to salary/)
  })
})

// ---------------------------------------------------------------------------------------------------------------------
// The one arithmetic, beside the rule's own helper and over every seed
// ---------------------------------------------------------------------------------------------------------------------

describe('one arithmetic: what a year paid here is what the rule’s helper says it paid, and every run-out year balances', () => {
  it('a later year at each input’s zero and above it, against `runOutYearPaid` fed the same totals', () => {
    let seen = 0
    for (const asked of [0, 40_000, 90_000])
      for (const income of [0, 5_000, 60_000, 130_000])
        for (const tax of [0, 4_000])
          for (const premium of [0, 12_000])
            for (const loan of [0, 24_000]) {
              if (loan > asked) continue
              const entry: RunOutTailEntry = { t: 5, kind: 'retired', tax: { federal: tax, state: 0 }, premiums: { acaNet: 0, medicare: premium, irmaaSurcharge: 0, medicareExtras: 0 } }
              const got = paidFromRunOutOn(asked, loan, asked + tax + premium - income)
              expect(got.spendingPaid).toBe(runOutYearPaid({ entry, terms: { living: asked, netUnclamped: asked - income, cuttable: 0 }, last: 1, runOutDelta: 0 }).living)
              expect(income + got.shortBy).toBe(asked + tax + premium + got.incomeLeft)
              expect([got.loanPaid, got.unpaidBills]).toEqual([Math.min(loan, got.spendingPaid), Math.max(0, tax + premium - income)])
              expect(Object.values(got).every((x) => Object.is(x, Math.abs(x))), 'never below 0, and no minus zero').toBe(true)
              seen++
            }
    expect(seen).toBe(80)
  })

  /** Every dev seed's table lanes: a retired plan's own, and a working plan's at three stop years (its committed stop needs
   *  a date search; any stop is a household). Each on both futures, and on the essentials track where it has a budget. */
  const lanes = (): { readonly name: string; readonly draft: ScenarioDraft; readonly params: SimulationParams }[] =>
    Object.entries(DEV_SEEDS).flatMap(([name, draft]) => {
      if (!draft.people.some((p) => p.workStatus === 'working')) {
        const base = buildTableBase(draft, undefined, 'entered')
        return base.kind === 'run' ? [{ name, draft, params: { ...planAsEntered(base.params), paths: 1 } }] : []
      }
      const input = buildDateInput(draft)
      return input === null ? [] : [0, 3, 10].map((stop) => ({ name: `${name} +${stop}`, draft, params: planAsEntered(buildCandidateParams(input, stop, 1)) }))
    })

  it('on every dev seed in both markets: the list is there exactly where the table runs out, the run-out year balances to the cent, and every year paid what the helper says', () => {
    let ranOut = 0
    let later = 0
    for (const { name, params } of lanes()) {
      for (const view of ['steady', 'rough'] as const) {
        for (const track of params.budget === undefined ? (['full'] as const) : (['full', 'floor'] as const)) {
          const at = `${name}, ${view}, ${track}`
          const d = table(params, futureOf(params, view), track)
          const row = lastRow(d)
          expect('ledgerAfterRunOut' in d, at).toBe(row.ranOut)
          if (!row.ranOut) continue
          ranOut++
          const entries = tail.last
          const years = yearsOf(d)
          expect(years[0]!.t, at).toBe(row.t)
          // The run-out year, from the row's own money: what came in and what the accounts gave, against what it was
          // billed and what it spent. "Short by" comes from the depletion test, so nothing here holds by construction.
          const first = years[0]!
          if (first.kind === 'run-out') {
            const income = row.payByPerson.reduce((a, b) => a + b, 0) + row.otherIncomeByPerson.reduce((a, o) => a + o.gross, 0) + row.socialSecurity
            const savings = row.draw.taxable + row.draw.pretax + row.draw.roth + row.hsaSpend + (row.inherited ?? []).reduce((a, l) => a + l.taken, 0)
            const bills = row.taxPaid + row.premiums.acaNet + row.premiums.medicare + row.premiums.medicareExtras
            expect(Math.abs(income + savings + first.shortBy - (row.spending! + bills + first.incomeLeft)), at).toBeLessThan(0.005)
            expect([first.spendingAsked, first.loanOwed, first.alive], at).toEqual([row.spending, row.loanPayments ?? 0, row.alive])
          }
          years.forEach((y, i) => {
            if (y.kind === 'working') return
            const money = y.kind === 'run-out' ? row.payByPerson.reduce((a, b) => a + b, 0) + row.otherIncomeByPerson.reduce((a, o) => a + o.gross, 0) + row.socialSecurity : y.socialSecurity + y.otherIncomeByPerson.reduce((a, o) => a + o.gross, 0)
            const paid = runOutYearPaid({ entry: entries[i]!, terms: { living: y.spendingAsked, netUnclamped: y.spendingAsked - money, cuttable: 0 }, last: 1, runOutDelta: 0 }).living
            expect(Math.abs(paid - y.spendingPaid), `${at}, year ${y.t}`).toBeLessThan(1e-6)
            if (i > 0) later++
          })
        }
      }
    }
    expect([ranOut > 60, later > 400], `[test setup] ${ranOut} tables run out, with ${later} later years`).toEqual([true, true])
  }, 240_000)

  it('on the styled seeds: the spending paid less the medical and the loans is the living spending the rule’s lane says the plan as entered paid', () => {
    let compared = 0
    for (const [name, draft] of Object.entries(DEV_SEEDS)) {
      if (draft.spendingStyle === undefined || draft.people.some((p) => p.workStatus === 'working')) continue
      const base = buildTableBase(draft, undefined, 'entered')
      if (base.kind !== 'run') throw new Error(`[test] ${name} builds no table`)
      const ruled = { ...base.params, paths: 1 }
      for (const view of ['steady', 'rough'] as const) {
        const paid = table(ruled, futureOf(ruled, view), 'rule').enteredLivingPaid
        if (paid === undefined) continue
        const entered = planAsEntered(ruled)
        for (const y of yearsOf(table(entered, futureOf(entered, view)))) {
          const living = paid.living[y.t - paid.fromT]
          if (y.kind === 'working' || living === undefined || !(living > 0)) continue
          expect(y.spendingPaid - Math.min(draft.health.oopMedicalAnnual ?? 0, y.spendingAsked) - (ruled.medicalGrowthReal?.[y.t] ?? 0) - y.loanOwed, `${name}, ${view}, year ${y.t}`).toBeCloseTo(living, 6)
          compared++
        }
      }
    }
    expect(compared, '[test setup] a styled seed runs out').toBeGreaterThan(5)
  }, 120_000)
})

// ---------------------------------------------------------------------------------------------------------------------
// What it never touches, and what a defect in it leaves standing
// ---------------------------------------------------------------------------------------------------------------------

describe('a defect in the later years leaves every row in place (AE4, R11)', () => {
  const p = couple()
  const future = coupleFuture(8)
  const clean = () => table(p, future)

  it('the second run throws, or comes back with another run-out year: the rows stand and the years read unread, with the reason', () => {
    const before = clean()
    expect(yearsOf(before).length, '[test setup] the clean run carries its years').toBe(7)
    for (const [plant, reason] of [
      ['throw', 'a fault planted in the table’s second run (test-only `_ledgerAfterRunOutPlant`)'],
      ['other-year', "[simulate] the table's money ran out in year 1, and in year 2 when run again for its later years — a defect"],
    ] as const) {
      const d = table({ ...p, _ledgerAfterRunOutPlant: plant }, future)
      expect(d.ledgerAfterRunOut).toEqual({ unread: true, reason })
      expect(d.ledgerRows).toStrictEqual(before.ledgerRows)
      expect(withoutTable(d)).toStrictEqual(withoutTable(before))
    }
  })

  it('a tail that is not this table’s is refused by name, at the producer', () => {
    const before = clean()
    const retired = (sink: RunOutTailEntry[], i: number) => {
      const e = sink[i]!
      if (e.kind !== 'retired') throw new Error('[test] not a retired entry')
      return e
    }
    for (const [what, spoil, reason] of [
      ['a year short', (sink) => void sink.pop(), /^\[simulate\] the run-out tail holds 6 years where the future has 7 from its run-out year 1/],
      ['two years swapped', (sink) => void sink.splice(2, 2, sink[3]!, sink[2]!), /^\[simulate\] the run-out tail's entry 2 is year 4 \(retired\) where year 3 belongs/],
      ['a retired year marked working', (sink) => void (sink[6] = { t: 7, kind: 'working' }), /^\[simulate\] the run-out tail marks year 7 working, and the year's cash does not hold it to salary/],
      ['a tax that is not a number', (sink) => void (sink[3] = { ...retired(sink, 3), tax: { federal: Number.NaN, state: 0 } }), /^\[simulate\] year 4 from the table's run-out on holds a figure that is not finite/],
      ['a surcharge that is not finite', (sink) => void (sink[6] = { ...retired(sink, 6), premiums: { ...retired(sink, 6).premiums, irmaaSurcharge: Number.POSITIVE_INFINITY } }), /^\[simulate\] year 7 from the table's run-out on holds a figure that is not finite/],
    ] as const satisfies readonly (readonly [string, (sink: RunOutTailEntry[]) => void, RegExp])[]) {
      tail.spoil = spoil
      const d = clean()
      expect(unreadOf(d).reason, what).toMatch(reason)
      expect(d.ledgerRows, what).toStrictEqual(before.ledgerRows)
      expect(withoutTable(d), what).toStrictEqual(withoutTable(before))
    }
  })

  it('a later year with pay it is not held to (no working-year construct, which the app always builds) reads unread: no figure here would name the pay', () => {
    // One person, 60, earning $20,000 to 70, $60,000 a year, $50,000 of Roth: $40,000 drawn, then out of money in year 1.
    const worker: PersonInputs = { sex: 'female', currentAge: 60, birthYear: 1962, retirementAge: 70, earnedIncomeReal: 20_000, pia: 0, socialSecurityClaimAge: 70 }
    const d = table(
      {
        initialPortfolio: 50_000, annualSpendingReal: 60_000, stockWeight: 1, people: [worker], survivorSpendingRatio: 0.75, drawdownPolicy: 'proportional',
        market: ZERO_MARKET, paths: 1, maxHorizonYears: 4, longevityMode: 'fixed-horizon',
        overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2022, buckets: { taxable: 0, pretax: 0, roth: 50_000 }, filing: 'single' },
      },
      { stockZ: flat(4, 0), bondZ: flat(4, 0), longevityU: [0.5] },
    )
    expect([lastRow(d).t, lastRow(d).ranOut]).toEqual([1, true])
    expect(unreadOf(d).reason).toMatch(/^\[simulate\] year 2 after the run-out has pay and is not held to salary/)
  })
})

describe('where the list rides', () => {
  const ruled: SimulationParams = {
    ...couple({ budget: false }),
    spendingRule: { style: 'floor-and-ceiling', lowerShare: 0.1, upperShare: 0.1, holdFigureReal: 100_000 },
  }

  it('the essentials table’s other figures are the run’s without the table (the full table’s are `ledgerRows.test.ts`’)', () => {
    const future = coupleFuture(8)
    const plan = couple({ year0: 57_000 })
    const d = table(plan, future, 'floor')
    expect(yearsOf(d).length, '[test setup] it runs out').toBe(3)
    expect(withoutTable(d)).toStrictEqual(resolved(plan, 1, { namedFuture: future }))
  })

  it('the second run hands a watching probe nothing: each year is still seen once', () => {
    const seen: number[] = []
    const params = couple({ budget: false })
    resolved(params, 1, { namedFuture: coupleFuture(8), ledgerRows: true, _workingYearProbe: { irmaaMagiRecorded: (t) => void seen.push(t) } })
    expect(seen).toEqual([0, 1])
  })

  it('the rule’s track writes none, where the same plan’s own table does; a run of many futures writes none', () => {
    const future = coupleFuture(8)
    const rule = table(ruled, future, 'rule')
    expect([lastRow(rule).ranOut, 'ledgerAfterRunOut' in rule], '[test setup] the rule runs out too').toEqual([true, false])
    expect(yearsOf(table(ruled, future)).length).toBe(7)
    expect('ledgerAfterRunOut' in resolved({ ...couple(), paths: 20 }, 1, {})).toBe(false)
  })

  it('both states cross the worker wire unchanged', () => {
    const options = { namedFuture: coupleFuture(8), ledgerRows: true }
    for (const params of [couple(), { ...couple(), _ledgerAfterRunOutPlant: 'throw' as const }]) {
      const back = fromWire(structuredClone(runEngine(params, 1, options)))
      if (!back.ok) throw new Error(back.reason)
      const direct = resolved(params, 1, options).ledgerAfterRunOut
      expect(direct).toBeDefined()
      expect(back.result.distribution.ledgerAfterRunOut).toStrictEqual(direct)
    }
    // A run that lasts carries the key on neither side.
    const wire = runEngine(couple({ roth: 1_000_000 }), 1, options)
    const back = fromWire(wire)
    if (!back.ok) throw new Error(back.reason)
    expect(['ledgerAfterRunOut' in wire, 'ledgerAfterRunOut' in back.result.distribution]).toEqual([false, false])
  })
})

describe('the test-only plant', () => {
  const plant = (x: unknown) => validateParams({ ...couple(), _ledgerAfterRunOutPlant: x as SimulationParams['_ledgerAfterRunOutPlant'] })

  it('is refused in any other shape', () => {
    for (const x of ['boom', null, true, { fault: 'throw' }]) expect(plant(x)).toBe('_ledgerAfterRunOutPlant invalid (test-only: throw or other-year)')
    expect([plant('throw'), plant('other-year'), plant(undefined)]).toEqual([null, null, null])
  })

  it('CONSUMER PIN: only the model that declares it and the simulate that reads it name it', () => {
    const srcRoot = join(__dirname, '..', '..')
    const named: string[] = []
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name)
        if (statSync(p).isDirectory()) {
          if (name !== '__tests__') walk(p)
        } else if (/\.tsx?$/.test(name) && readFileSync(p, 'utf-8').includes('_ledgerAfterRunOutPlant')) named.push(p.slice(srcRoot.length + 1).replaceAll('\\', '/'))
      }
    }
    walk(srcRoot)
    expect(named.sort()).toEqual(['engine/simulate.ts', 'shared/model.ts'])
  })
})
