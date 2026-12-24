/**
 * The year someone turns 65, split into marketplace months and then Medicare months (docs/plans/features/birth-month-build-spec.md,
 * Ready 2).
 *
 * EVERY EXPECTED FIGURE IS WORKED BY HAND FROM THE LAW AND THE PRINTED PRICES (DND 012), typed here before the engine ran:
 *  - 42 U.S.C. 426(a), 1395q: Medicare starts on the first of the month someone turns 65. So the months before the birthday month
 *    stay on the marketplace (July: 6), and Medicare bills the rest.
 *  - 26 U.S.C. 36B(b)(2): each month's credit is the lesser of that month's premium and that month's benchmark less 1/12 of the
 *    percentage times the WHOLE year's income. 36B(c)(2): a month on Medicare is not a coverage month for that person.
 *  - Coverage year 2027: the poverty line is $15,960 for one and $21,640 for two (91 FR 1797); the percentage from 300% to 400% of
 *    it is 10.22 (Rev. Proc., the 2027 table). The limit for two is 4 x 21,640 = $86,560 in 2027 dollars.
 *  - Medicare 2027: Part B $209.40 a month, CMS's final figure (91 FR 74570: half of the $418.70 aged actuarial rate, $209.35, to
 *    the nearest dime). An income of $300,000 for two in 2025 sits on the second surcharge line, which pays half the program's cost
 *    where the premium pays a quarter: the premium again, $209.40, and $39.70 for Part D (Trustees' Table V.E4, CMS's final figure).
 *  - One year of prices is 2.41%, so a 2027 figure is divided by 1.0241 to read in the plan's 2026 dollars.
 *  - The federal age curve, read at the age on January 1 (45 CFR 147.102(a)(1)(iii)): 59 is 2.603, 60 is 2.714, 63 is 2.952, 64
 *    and over 3.000. So the year someone turns 65 is priced at 64.
 * Every plan here starts in 2026, so sim year 1 is 2027.
 */
import { describe, expect, it } from 'vitest'
import { medicareChargeForYear, runTaxAwareDecumulation, type HealthYearSink, type Household, type TaxOverlayConfig } from '@engine/taxOverlay'
import { partYearsFor } from '@engine/turning65'
import { simulate, steadyFuture } from '@engine/simulate'
import { buildHealthcareStreams } from '@engine/healthcareStreams'
import { committedIncomeForYear, deriveConversionAnchor, workingWindowsFor } from '@engine/solver/solveAnchor'
import { validationMarket } from '@engine/reference/methodology'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput, marketplacePriceByYear } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { personPremiumTotal, type OverlayParams, type PersonInputs, type SimulationParams } from '@shared/model'

interface Someone {
  readonly currentAge: number
  readonly birthMonth?: number
}
const sink = (): HealthYearSink => ({
  acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [],
  investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [], people: [],
})

/** Two years, 2026 and 2027, for these people: an income of exactly `income` a year (a pension), and all spending from Roth money,
 *  so the income the discount reads is that figure to the dollar. `price` holds 2027's full price and benchmark for the year. */
function year2027(
  people: readonly Someone[],
  over: {
    readonly income: number
    readonly price?: { readonly enrolled: number; readonly benchmark: number }
    readonly incomeIn2025?: number
    readonly extrasMonthly?: readonly number[]
    readonly onset?: readonly number[]
    /** Every premium this many times its price, handed in as the Stress Test hands it (`stress.withDearerPremiums`): the two
     *  marketplace lists and the premiums beyond Part B multiplied, Medicare's own by the engine's factor. */
    readonly dearer?: number
    /** A capital loss carried into 2026 from past years. */
    readonly loss?: number
  },
): HealthYearSink {
  const [owner, spouse] = people.map((p) => ({ birthYear: 2026 - p.currentAge }))
  const partYears = partYearsFor(people, over.onset, undefined)
  const household: Household = {
    startCalendarYear: 2026,
    filing: people.length === 2 ? 'mfj' : 'single',
    owner: owner!,
    ...(spouse !== undefined ? { spouse } : {}),
    ...(partYears !== undefined ? { partYears } : {}),
  }
  const config: TaxOverlayConfig = { taxEnabled: true, rmdEnabled: false, household }
  const seen = sink()
  const seed = over.incomeIn2025 ?? 50_000
  const times = over.dearer ?? 1
  runTaxAwareDecumulation({ taxable: 0, pretax: 0, roth: 1_000_000 }, [0, 0], [0, 0], [40_000, 40_000], 0.5, 'proportional', config, {
    ongoingTaxableGrossUp: [over.income, over.income],
    healthcareEnabled: true,
    enrolledPremium: [0, (over.price?.enrolled ?? 0) * times],
    slcsp: [0, (over.price?.benchmark ?? 0) * times],
    irmaaMagiSeed: [seed, seed],
    ...(over.extrasMonthly !== undefined ? { medicareExtrasMonthly: over.extrasMonthly.map((m) => m * times) } : {}),
    ...(over.dearer !== undefined ? { medicarePremiumFactor: over.dearer } : {}),
    ...(over.onset !== undefined ? { medicareOnsetSimYear: over.onset } : {}),
    ...(over.loss !== undefined ? { capitalLossCarryover: over.loss } : {}),
    healthOut: seen,
  })
  return seen
}

describe('the months of the 65th year', () => {
  it('a July birthday: six months of marketplace cover, then six of Medicare; the other one keeps all twelve', () => {
    const years = partYearsFor([{ currentAge: 64, birthMonth: 7 }, { currentAge: 60, birthMonth: 3 }], undefined, undefined)!
    // The one of 60 turns 65 in 2031 (sim year 5), in March: two months before it, with the first on Medicare all year.
    expect(years.map((y) => y !== undefined)).toEqual([false, true, false, false, false, true])
    expect(years[1]).toEqual({
      marketplaceMonths: [6, 12],
      medicareMonths: [6, 0],
      // Reaching 65 and 61, so 64 and 60 on January 1: 3.000 to 2.714. Both for 6 months is 34.284, the second alone for 6 is
      // 16.284: 50.568.
      stretches: [
        { months: 6, share: expect.closeTo(34.284 / 50.568, 12) },
        { months: 6, share: expect.closeTo(16.284 / 50.568, 12) },
      ],
    })
    expect(years[5]).toEqual({ marketplaceMonths: [0, 2], medicareMonths: [12, 10], stretches: [{ months: 2, share: 1 }] })
  })

  it('both turning 65 in one year, in April and October: three months for two, six for one, then nobody', () => {
    const years = partYearsFor([{ currentAge: 64, birthMonth: 4 }, { currentAge: 64, birthMonth: 10 }], undefined, undefined)!
    // Equal prices: 3 months for two and 6 for one are 6 and 6 of 12 person-months.
    expect(years[1]).toEqual({ marketplaceMonths: [3, 9], medicareMonths: [9, 3], stretches: [{ months: 3, share: 0.5 }, { months: 6, share: 0.5 }] })
  })

  it('no split: a blank month, January, 65 in the plan’s first year or before, and cover at work that lasts past 65', () => {
    expect(partYearsFor([{ currentAge: 64 }, { currentAge: 60 }], undefined, undefined)).toBeUndefined()
    expect(partYearsFor([{ currentAge: 64, birthMonth: 1 }], undefined, undefined)).toBeUndefined()
    expect(partYearsFor([{ currentAge: 65, birthMonth: 9 }, { currentAge: 70, birthMonth: 9 }], undefined, undefined)).toBeUndefined()
    expect(partYearsFor([{ currentAge: 64, birthMonth: 9 }], [2], undefined)).toBeUndefined()
    // The job ends in the very year they turn 65: the marketplace until the birthday month.
    expect(partYearsFor([{ currentAge: 64, birthMonth: 9 }], [1], undefined)![1]!.marketplaceMonths).toEqual([8])
  })
})

describe('the price of the year', () => {
  it('holds each person for their own months', () => {
    // $2,100 a month today for two reaching 64 and 60, born in September and May: 63 and 59 on January 1, 2.952 + 2.603 = 5.555. By
    // 2027 the premium has grown 703/624 over prices of 1.0241. The first one's part is 2,100 x 3.000/5.555 for 8 months, the
    // second's 2,100 x 2.714/5.555 for 12: (9,072.91 + 12,311.94) x 1.1000904 = $23,525.26. From 2028 the second alone. In 2031 the second's 4 months to May.
    const price = marketplacePriceByYear(2_100, [64, 60], 2026, 7, [9, 5])
    expect(price[1]).toBeCloseTo(23_525.26, 1)
    const blank = marketplacePriceByYear(2_100, [64, 60], 2026, 7)
    expect([price[0], price[2], price[3], price[4], price[6]]).toEqual([blank[0], blank[2], blank[3], blank[4], 0])
    // 2031, the year they reach 65, reads the 64 price (3.000) for 4 of 12 months, where 2030 was twelve months of the 63 price
    // (2.952). Premiums for one age rise about 2% over prices between the two.
    const [in2030, in2031] = [marketplacePriceByYear(3_000, [60], 2026, 6)[4]!, marketplacePriceByYear(3_000, [60], 2026, 6, [5])[5]!]
    const months = (in2031 / in2030) * (2.952 / 3)
    expect(months).toBeGreaterThan(4 / 12)
    expect(months).toBeLessThan((4 / 12) * 1.03)
  })

  it('January and a blank month give the very list there was', () => {
    const blank = marketplacePriceByYear(2_100, [64, 60], 2026, 40)
    expect(marketplacePriceByYear(2_100, [64, 60], 2026, 40, [1, undefined])).toEqual(blank)
    expect(marketplacePriceByYear(2_100, [70, 60], 2026, 40, [9, undefined])).toEqual(marketplacePriceByYear(2_100, [70, 60], 2026, 40))
  })
})

describe('full price, over the income limit', () => {
  it('six months for two at $2,857 and six for one at $1,357, then Medicare by its own six months, its surcharge and the premiums beyond Part B', () => {
    // $150,000 is over the limit ($86,560 in 2027 dollars), so nothing comes off. July birthday: $1,500 x 6 + $1,357 x 12 = $25,284
    // (the two stand 3.000 to 2.714, their ages on January 1).
    // Medicare for six months on 2025's $300,000: 6 x (209.40 + 209.40 + 39.70) = $2,751.00, or $2,686.26 in 2026 dollars; the
    // surcharge in it is 6 x (209.40 + 39.70) = $1,494.60, or $1,459.43.
    // Beyond Part B: $100 a month, grown by the drug plan (41.33 on 38.99, over prices) and the supplement (1.7%) in their shares of
    // 243.99: (40.3574 + 208.485) / 243.99 = 1.0198876, so 6 x 100 x 1.0198876 = $611.93.
    const seen = year2027([{ currentAge: 64, birthMonth: 7 }, { currentAge: 60 }], {
      income: 150_000, price: { enrolled: 25_284, benchmark: 20_227.2 }, incomeIn2025: 300_000, extrasMonthly: [100, 260],
    })
    expect(seen.acaNetPremium[1]).toBeCloseTo(25_284, 6)
    expect(seen.acaCliffState[1]).toBe(1)
    expect(seen.medicareBase[1]! + seen.irmaaSurcharge[1]!).toBeCloseTo(2_686.26, 2)
    expect(seen.irmaaSurcharge[1]).toBeCloseTo(1_459.43, 2)
    expect(seen.medicareExtras[1]).toBeCloseTo(611.93, 2)
    // Whole people, not months: the count of who is on Medicare stays one.
    expect(seen.medicareEnrolled[1]).toBe(1)
    // The one turning 65 carries $1,500 x 6 of the marketplace price and all of the Medicare; the other $1,357 x 12.
    const [first, second] = seen.people![1]!.premiums
    expect(first).toMatchObject({ acaNet: expect.closeTo(9_000, 6), medicare: expect.closeTo(2_686.26, 2), cover: 'marketplace-then-medicare' })
    expect(second).toMatchObject({ acaNet: expect.closeTo(16_284, 6), medicare: 0, medicareExtras: 0, cover: 'marketplace' })
    expect(personPremiumTotal(first!) + personPremiumTotal(second!)).toBeCloseTo(25_284 + 2_686.26 + 611.93, 1)
  })

  it('beside someone already on Medicare: eighteen person-months of it, and a marketplace price for one alone', () => {
    // 70 and 64, a July birthday: 12 + 6 months at 458.50, $8,253.00, or $8,058.78 in 2026 dollars: $5,372.52 for the one of 70 and
    // $2,686.26 for the other. The surcharge is 18 x 249.10 = $4,483.80, or $4,378.28.
    // Beyond Part B: (260 x 12 + 100 x 6) x 1.0198876 = $3,793.98. The marketplace: six months at $1,500 = $9,000.
    // Nobody is under 65 by the year's end, so the year is priced only because someone still has months before their birthday.
    const seen = year2027([{ currentAge: 70, birthMonth: 2 }, { currentAge: 64, birthMonth: 7 }], {
      income: 150_000, price: { enrolled: 9_000, benchmark: 7_200 }, incomeIn2025: 300_000, extrasMonthly: [260, 100],
    })
    expect(seen.acaNetPremium[1]).toBeCloseTo(9_000, 6)
    expect(seen.medicareBase[1]! + seen.irmaaSurcharge[1]!).toBeCloseTo(8_058.78, 2)
    expect(seen.irmaaSurcharge[1]).toBeCloseTo(4_378.28, 2)
    expect(seen.medicareExtras[1]).toBeCloseTo(3_793.98, 2)
    const [first, second] = seen.people![1]!.premiums
    expect(first).toMatchObject({ acaNet: 0, medicare: expect.closeTo(5_372.52, 2), cover: 'medicare' })
    expect(second).toMatchObject({ acaNet: expect.closeTo(9_000, 6), medicare: expect.closeTo(2_686.26, 2), cover: 'marketplace-then-medicare' })
  })
})

describe('with the discount, month by month', () => {
  it('one person, eight months: each month’s benchmark less a twelfth of the whole year’s share of income', () => {
    // A September birthday, single, $50,000: 320.8% of the line, so 10.22%: $5,110 a year, $425.83 a month. The benchmark is $1,100
    // a month, so the credit is $674.17, for 8 months $5,393.33. The plan is $1,000 a month: 8,000 - 5,393.33 = $2,606.67.
    // (The year's whole $5,110 against eight months of benchmark would leave a credit of only $3,690.)
    // Medicare from September: 4 x 209.40 = $837.60, or $817.89 in 2026 dollars.
    const seen = year2027([{ currentAge: 64, birthMonth: 9 }], { income: 50_000, price: { enrolled: 8_000, benchmark: 8_800 } })
    expect(seen.acaMagi[1]).toBeCloseTo(50_000, 6)
    expect(seen.acaNetPremium[1]).toBeCloseTo(2_606.67, 2)
    expect(seen.medicareBase[1]).toBeCloseTo(817.89, 2)
    expect(seen.irmaaSurcharge[1]).toBe(0)
  })

  it('two people with different months: a month whose benchmark is under their share gives nothing, and takes nothing from the others', () => {
    // July birthday, $80,000: 378.6% of the line, 10.22% is $8,176, $681.33 a month. Benchmarks $600 and $542.80 a month.
    // For two: 1,142.80 - 681.33 = $461.47, six months $2,768.80. For the second alone: 542.80 is under 681.33, so nothing.
    // Plans at $750 and $678.50: 6 x 750 + 12 x 678.50 = $12,642, less $2,768.80 = $9,873.20.
    // (Netting the whole year at once gives 10,113.60 - 8,176 = $1,937.60, which is not the law.)
    const seen = year2027([{ currentAge: 64, birthMonth: 7 }, { currentAge: 60 }], { income: 80_000, price: { enrolled: 12_642, benchmark: 10_113.6 } })
    expect(seen.acaNetPremium[1]).toBeCloseTo(9_873.2, 2)
  })

  it('two people with different months: a credit above that month’s premium is lost, never carried to a later month', () => {
    // July birthday, $64,000: 302.9% of the line, $6,540.80, $545.07 a month. Benchmarks $900 and $814.20, plans $450 and $407.10.
    // For two: 1,714.20 - 545.07 = $1,169.13, over the $857.10 the plans cost, so they are free. For the second alone:
    // 814.20 - 545.07 = $269.13 off $407.10 leaves $137.97, for six months $827.80.
    // (Netting the whole year at once makes the year free.)
    const seen = year2027([{ currentAge: 64, birthMonth: 7 }, { currentAge: 60 }], { income: 64_000, price: { enrolled: 7_585.2, benchmark: 15_170.4 } })
    expect(seen.acaNetPremium[1]).toBeCloseTo(827.8, 2)
  })

  it('with every premium 20% dearer, each month’s discount is still judged on its own, and Medicare is 20% dearer by its own months', () => {
    // The $80,000 couple above, July birthday, $681.33 a month their share, which no premium moves. Benchmarks $720 and $651.36:
    // for two, 1,371.36 - 681.33 = $690.03, six months $4,140.16; for the second alone 651.36 is still under 681.33, so nothing.
    // Plans at $900 and $814.20: 6 x 900 + 12 x 814.20 = $15,170.40, less $4,140.16 = $11,030.24 (never 1.2 times the $9,873.20 above).
    // Medicare, six months on 2025's $300,000: 1.2 x $2,751.00 = $3,301.20, or $3,223.51 in 2026 dollars; the surcharge in it is
    // 1.2 x $1,494.60 = $1,793.52, or $1,751.31. Beyond Part B: 6 x $120 x 1.0198876 = $734.32.
    const seen = year2027([{ currentAge: 64, birthMonth: 7 }, { currentAge: 60 }], {
      income: 80_000, price: { enrolled: 12_642, benchmark: 10_113.6 }, incomeIn2025: 300_000, extrasMonthly: [100, 260], dearer: 1.2,
    })
    expect(seen.acaNetPremium[1]).toBeCloseTo(11_030.24, 2)
    expect(seen.medicareBase[1]! + seen.irmaaSurcharge[1]!).toBeCloseTo(3_223.51, 2)
    expect(seen.irmaaSurcharge[1]).toBeCloseTo(1_751.31, 2)
    expect(seen.medicareExtras[1]).toBeCloseTo(734.32, 2)
    expect(seen.people![1]!.premiums.map((p) => p.cover)).toEqual(['marketplace-then-medicare', 'marketplace'])
  })

  it('a loss from past years comes off the year’s income first, and brings the split year back under the limit', () => {
    // $86,000 is over the limit ($86,560 of 2027 is $84,523 in 2026 dollars). A $24,000 loss gives $3,000 in 2026 and $3,000 in 2027,
    // $2,929.40 in 2026 dollars: $83,070.60, 393% of the line, so 10.22% is $8,489.82, $707.48 a month. Benchmarks $750 and $678.50.
    // For two: 1,428.50 - 707.48 = $721.02, six months $4,326.09. For the second alone: 678.50 is under 707.48, so nothing.
    // Plans at $1,500 and $1,357: 6 x 1,500 + 12 x 1,357 = $25,284, less $4,326.09 = $20,957.91. Without the loss, all $25,284.
    const couple64And60 = [{ currentAge: 64, birthMonth: 7 }, { currentAge: 60 }]
    const over = { income: 86_000, price: { enrolled: 25_284, benchmark: 12_642 } }
    const seen = year2027(couple64And60, { ...over, loss: 24_000 })
    expect(seen.acaMagi[1]).toBeCloseTo(83_070.6, 2)
    expect(seen.acaNetPremium[1]).toBeCloseTo(20_957.91, 2)
    expect(year2027(couple64And60, over).acaNetPremium[1]).toBeCloseTo(25_284, 6)
  })

  it('both turning 65 in the year, in April and October', () => {
    // $64,000 again: $545.07 a month. $500 a month each, plan and benchmark. For two, three months: 1,000 - 545.07 = $454.93, so
    // $1,364.80. For the second alone, six months: 500 is under 545.07, nothing. 3 x 500 + 9 x 500 = 6,000, less 1,364.80 = $4,635.20.
    // Medicare: 9 months and 3, 12 x 209.40 = $2,512.80, or $2,453.67 in 2026 dollars.
    const seen = year2027([{ currentAge: 64, birthMonth: 4 }, { currentAge: 64, birthMonth: 10 }], { income: 64_000, price: { enrolled: 6_000, benchmark: 6_000 } })
    expect(seen.acaNetPremium[1]).toBeCloseTo(4_635.2, 2)
    expect(seen.medicareBase[1]).toBeCloseTo(2_453.67, 2)
  })
})

describe('on the plan at work', () => {
  it('a worker’s spouse turning 65 in October: nothing for the nine months before, then three of Medicare', () => {
    // The worker (60) stops in three years; their plan covers both, so the marketplace lists hold $0 until then.
    const streams = buildHealthcareStreams(
      [{ currentAge: 64, retireOffset: 0, coverOffset: 0 }, { currentAge: 60, retireOffset: 3, coverOffset: 3 }],
      { enrolledPremium: [20_000, 20_000, 20_000, 20_000], slcsp: [20_000, 20_000, 20_000, 20_000] },
    )
    expect(streams.medicareOnsetSimYear).toEqual([1, 5])
    expect(streams.enrolledPremium).toEqual([0, 0, 0, 20_000])
    // 3 x 209.40 = $628.20, or $613.42 in 2026 dollars, all of it the spouse's, and Medicare alone: B9 priced nothing for the months before.
    const seen = year2027([{ currentAge: 64, birthMonth: 10 }, { currentAge: 60, birthMonth: 8 }], { income: 50_000, onset: streams.medicareOnsetSimYear })
    expect(seen.acaNetPremium[1]).toBe(0)
    expect(seen.medicareBase[1]).toBeCloseTo(613.42, 2)
    expect(seen.people![1]!.premiums.map((p) => p.cover)).toEqual(['medicare', 'none'])
  })
})

describe('on the marketplace while the other one works', () => {
  // Sam is 64, born in June; Alex is 60. The main jobs end with 2026, and Alex goes on at $70,000 with no cover for them both. All
  // savings are Roth money, so 2027's income is that pay alone: 331% of the line, 10.22% is $7,154, $596.17 a month.
  const in2027 = (birthMonth?: number) => {
    const seed = DEV_SEEDS.datetwostops
    const { rothConversion: _none, ...rest } = seed
    const draft: ScenarioDraft = {
      ...rest,
      people: [
        { ...seed.people[0], birthYear: 1966, currentAge: 60, socialSecurityClaimAge: 70 },
        { ...seed.people[1], birthYear: 1962, currentAge: 64, socialSecurityClaimAge: 70, ...(birthMonth !== undefined ? { birthMonth } : {}) },
      ],
      // Nothing goes into the 401(k) in 2026 either, or 2027 would draw some of it, and that is income.
      enteredAccounts: seed.enteredAccounts.map((a) => (a.kind === '401k' ? { ...a, valueToday: 0, annualContribution: 0, employerMatchAnnual: 0 } : { ...a, valueToday: 1_100_000 })),
      health: { ...seed.health, enrolledPremiumMonthlyToday: 2_100, slcspMonthlyToday: 1_050, workingYearInvestmentByPerson: [0, 0], irmaaMagiSeed: [90_000, 90_000] },
      laterStop: { personIndex: 0, years: 4, payReal: 70_000, coversBoth: false },
    }
    const row = resolved(buildCandidateParams(buildDateInput(draft)!, 1, 1), true).ledgerRows![1]!
    expect(cents(row.draw.roth), 'savings pay the year’s shortfall and every premium').toBe(
      cents(row.workingYear!.shortfall + row.premiums.acaNet + row.premiums.medicare + row.premiums.medicareExtras + row.taxPaid),
    )
    return row
  }
  const cents = (x: number): number => Math.round(x * 100)

  it('June: five months for two, then Alex alone, each judged on the whole year of pay; seven months of Medicare for Sam', () => {
    // $2,100 a month today is for 63 and 59 on January 1, 2.952 + 2.603 = 5.555. In 2027, grown 1.1000904, Sam's plan (at 64, 3.000)
    // is $1,247.63 a month and Alex's (at 60, 2.714) $1,128.69. The benchmark is half of each. For two: 1,188.16 - 596.17 = $591.99,
    // five months $2,959.95. For Alex alone 564.34 is under 596.17: nothing. 5 x 1,247.63 + 12 x 1,128.69 = $19,782.38, less
    // $2,959.95 = $16,822.43.
    // Medicare: 7 x 209.40 = $1,465.80, or $1,431.31 in 2026 dollars.
    const row = in2027(6)
    expect(row.workingYear!.pay).toBeCloseTo(70_000, 6)
    expect(row.acaIncome).toBeCloseTo(70_000, 6)
    expect(row.premiums.acaNet).toBeCloseTo(16_822.43, 1)
    expect(row.premiums.medicare).toBeCloseTo(1_431.31, 2)
    expect(row.premiumsByPerson.map((p) => p.cover)).toEqual(['marketplace', 'marketplace-then-medicare'])
  })

  it('a blank month: Sam on Medicare all year, and Alex’s own twelve months at full price', () => {
    // 12 x 1,128.69 = $13,544.24, and 12 x 209.40 = $2,512.80, or $2,453.67 in 2026 dollars.
    const row = in2027()
    expect(row.premiums.acaNet).toBeCloseTo(13_544.24, 1)
    expect(row.premiums.medicare).toBeCloseTo(2_453.67, 2)
    expect(row.premiumsByPerson.map((p) => p.cover)).toEqual(['marketplace', 'medicare'])
  })
})

describe('the bill of one year on its own', () => {
  it('a December birthday is one month of Medicare, still billed on the income two years before', () => {
    const people = [{ currentAge: 64, birthMonth: 12 }]
    const partYears = partYearsFor(people, undefined, undefined)!
    const household: Household = { startCalendarYear: 2026, filing: 'single', owner: { birthYear: 1962 }, partYears }
    const bill = medicareChargeForYear({
      household, householdYears: [], t: 1, priceShift: 0, year: { medicareEnrolledCount: 1, medicareEnrolledIndices: [0] },
      irmaaMagiHistory: [], irmaaMagiSeed: [50_000, 50_000], irmaaMagiOverride: [], bridgeYearMask: [], premiumFactor: undefined,
    })
    // 209.40 / 1.0241 = $204.47.
    expect(bill.cost).toBeCloseTo(204.47, 2)
    expect(partYears[1]!.marketplaceMonths).toEqual([11])
  })
})

// ---------------------------------------------------------------------------
// Whole runs
// ---------------------------------------------------------------------------

const aged = (currentAge: number, birthMonth?: number): PersonInputs => ({
  sex: 'male', currentAge, birthYear: 2026 - currentAge, ...(birthMonth !== undefined ? { birthMonth } : {}),
  retirementAge: currentAge, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 70,
})
function couple(months: readonly [number | undefined, number | undefined], over: Partial<OverlayParams> = {}): SimulationParams {
  const years = 12
  const ages = [62, 58]
  return {
    initialPortfolio: 2_000_000, annualSpendingReal: 70_000, stockWeight: 0.5, people: [aged(62, months[0]), aged(58, months[1])],
    survivorSpendingRatio: 0.75, drawdownPolicy: 'proportional', market: validationMarket.value, paths: 40, maxHorizonYears: years, longevityMode: 'sampled',
    overlay: {
      taxEnabled: true, rmdEnabled: true, startCalendarYear: 2026, buckets: { taxable: 1_000_000, pretax: 1_000_000, roth: 0 }, initialTaxableBasis: 800_000,
      filing: 'mfj', healthcareEnabled: true, medicareExtrasMonthly: [100, 260],
      enrolledPremium: marketplacePriceByYear(2_100, ages, 2026, years, months), slcsp: marketplacePriceByYear(1_900, ages, 2026, years, months),
      ...over,
    },
  }
}
/** The run's many futures, or its one steady future with its year-by-year rows. */
const resolved = (params: SimulationParams, steady = false) => {
  const o = steady
    ? simulate({ ...params, paths: 1 }, 7, { healthReadout: true, ledgerRows: true, namedFuture: steadyFuture(params) })
    : simulate(params, 7, { healthReadout: true })
  if (o.indeterminate || o.infeasible) throw new Error(`unexpected refusal: ${o.reason}`)
  return o.distribution
}

describe('whole runs', () => {
  it('January, with nobody drawing Social Security, is the blank month’s run to the bit', () => {
    expect(resolved(couple([1, 1]))).toEqual(resolved(couple([undefined, undefined])))
  })

  it('a known month moves the year they turn 65: both prices are charged, the parts add up, and the year says it is a part year', () => {
    const d = resolved(couple([7, 10]), true)
    const rows = d.ledgerRows!
    // 62 and 58: they turn 65 in sim years 3 and 7.
    const covers = rows.map((r) => r.premiumsByPerson.map((p) => p.cover))
    expect(covers[3]).toEqual(['marketplace-then-medicare', 'marketplace'])
    expect(covers[7]).toEqual(['medicare', 'marketplace-then-medicare'])
    for (const r of rows) {
      const by = (key: 'acaNet' | 'medicare' | 'medicareExtras' | 'irmaaSurcharge') => r.premiumsByPerson.reduce((s, p) => s + p[key], 0)
      for (const key of ['acaNet', 'medicare', 'medicareExtras', 'irmaaSurcharge'] as const) expect(by(key), `${r.t} ${key}`).toBeCloseTo(r.premiums[key], 6)
    }
    expect(rows[7]!.premiums.acaNet).toBeGreaterThan(0)
    expect(d.healthReadout!.byYear.map((y) => y.partYear === true)).toEqual(rows.map((r) => r.t === 3 || r.t === 7))
    // July leaves six months of the first one's year. October leaves three of the second's, beside the first one's twelve.
    expect(d.healthReadout!.byYear.map((y) => y.medicareMonthsP50)).toEqual(rows.map((r) => (r.t === 3 ? 6 : r.t === 7 ? 15 : undefined)))
    // In every future each person's parts are the year's own money, and the dollars before the birthday sit in the bar before 65.
    const blank = resolved(couple([undefined, undefined]), true)
    const before65 = (x: typeof d) => x.healthReadout!.byPerson![1]!.bands.find((b) => b.band === 'before-65')!.premiumP50
    expect(before65(d)).toBeGreaterThan(before65(blank))
    expect(blank.healthReadout!.byYear.some((y) => 'partYear' in y || 'medicareMonthsP50' in y)).toBe(false)
  })

  it('a year after the money ran out is priced the same way', () => {
    // The couple spends out in the first years. 2033, sim year 7, has no income at all, so under the poverty line it owes the full
    // price: the second one's nine months. Medicare: 12 + 3 months of Part B's $313.60 (Table V.E2), over seven years of 2.41%:
    // 15 x 313.60 / 1.0241^7 = $3,981.72.
    const params = { ...couple([7, 10]), annualSpendingReal: 1_200_000 }
    const after = resolved(params, true).ledgerAfterRunOut!
    if ('unread' in after) throw new Error('expected the later years')
    const later = after.years.find((y) => y.t === 7)
    if (later?.kind !== 'retired') throw new Error('expected a priced year')
    expect(later.premiums.acaNet).toBeCloseTo(params.overlay!.enrolledPremium![7]!, 6)
    expect(later.premiums.medicare).toBeCloseTo(3_981.72, 2)
  })

  it('refuses a missing price in a split year, never reading it as $0', () => {
    const cut = (xs: readonly number[] | undefined) => xs!.slice(0, 7)
    const base = couple([7, 10])
    const missing = { ...base, overlay: { ...base.overlay!, enrolledPremium: cut(base.overlay!.enrolledPremium), slcsp: cut(base.overlay!.slcsp) } }
    const o = simulate(missing, 7)
    expect(o.indeterminate).toBe(true)
    expect(o.indeterminate && o.reason).toMatch(/must cover sim-year 7/)
    // The same lists with the month blank are the short list a run has always taken.
    const blank = { ...missing, people: [aged(62), aged(58)] }
    expect(simulate(blank, 7).indeterminate).toBe(false)
  })
})

describe('beside a spousal part that starts in the same year', () => {
  // Sam, 64, born July 1962, started at 62 on a full $800 a month. Alex, 66, born April 1960, starts at 67 on $3,000. So 2027 holds
  // three starts: Alex's checks and Sam's spousal part (owed from April, so 8 checks from May), and Sam's Medicare (from July).
  // Sam's own: 62 with the month known is 59 months early, 20% + 23 x 5/12% = 29.5833% off $800: $563.30, 12 checks.
  // The part: half of $3,000 less $800 is $700. Sam is 67 in July 2029, 27 months after April 2027: 27 x 25/36% = 18.75% off, $568.70.
  // (Cut by Sam's own start it would be $457.90.) 2027 pays 12 x 563.30 + 8 x 568.70 + 8 x 3,000 = $35,309.20.
  // 2028 pays 12 of each: 6,759.60 + 6,824.40 + 36,000 = $49,584.00.
  const pension = Array.from({ length: 12 }, () => 40_000)
  const both: SimulationParams = {
    initialPortfolio: 1_000_000, annualSpendingReal: 100_000, stockWeight: 0.5, survivorSpendingRatio: 0.75, drawdownPolicy: 'proportional',
    people: [
      { ...aged(66, 4), pia: 36_000, socialSecurityClaimAge: 67 },
      { ...aged(64, 7), sex: 'female', pia: 9_600, socialSecurityClaimAge: 62 },
    ],
    market: validationMarket.value, paths: 1, maxHorizonYears: 12, longevityMode: 'sampled',
    overlay: {
      // All savings are Roth money, so the year's income is the $40,000 pension and Social Security alone.
      taxEnabled: true, rmdEnabled: false, startCalendarYear: 2026, buckets: { taxable: 0, pretax: 0, roth: 1_000_000 }, initialTaxableBasis: 0,
      filing: 'mfj', healthcareEnabled: true, irmaaMagiSeed: [50_000, 50_000],
      enrolledPremium: [12_000, 6_000, ...Array.from({ length: 10 }, () => 0)], slcsp: [13_200, 6_600, ...Array.from({ length: 10 }, () => 0)],
      income: { incomeByPerson: [{ grossFull: pension, taxableFull: pension, grossSurvivor: pension, taxableSurvivor: pension }, {}] },
    },
  }

  it('the discount for the six months before 65 is judged on the checks that come, the part at its own age', () => {
    const rows = resolved(both, true).ledgerRows!
    expect(rows[1]!.socialSecurity).toBeCloseTo(35_309.2, 2)
    expect(rows[2]!.socialSecurity).toBeCloseTo(49_584, 2)
    // $75,309.20 is 356% of the line for two, so 10.22%: $7,696.60, $641.38 a month. The benchmark is $1,100 a month and the plan
    // $1,000: 6 x (1,100 - 641.38) = $2,751.70 off $6,000 leaves $3,248.30.
    expect(rows[1]!.acaIncome).toBeCloseTo(75_309.2, 2)
    expect(rows[1]!.premiums.acaNet).toBeCloseTo(3_248.3, 2)
    // Medicare: 12 months for Alex and 6 for Sam, 18 x 209.40 = $3,769.20, or $3,680.50 in 2026 dollars.
    expect(rows[1]!.premiums.medicare).toBeCloseTo(3_680.5, 2)
    expect(rows[1]!.premiumsByPerson.map((p) => p.cover)).toEqual(['medicare', 'marketplace-then-medicare'])
  })

  it('the Roth solver reads the same two years', () => {
    expect([1, 2].map((t) => committedIncomeForYear(both, t).ssBenefit)).toEqual([expect.closeTo(35_309.2, 2), expect.closeTo(49_584, 2)])
  })
})

describe('the solver', () => {
  it('counts a split year as a marketplace year, and opens its Medicare window the year after', () => {
    const calendar = (p: SimulationParams) => deriveConversionAnchor(p, { startYearOffset: 0, years: 9 })!.window!.acaPricedYears
    expect(calendar(couple([undefined, undefined]))).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032])
    expect(calendar(couple([7, 10]))).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033])
    expect(workingWindowsFor(couple([undefined, undefined]), 2).map((w) => w.startYearOffset)).toEqual([2, 7])
    expect(workingWindowsFor(couple([7, 10]), 2).map((w) => w.startYearOffset)).toEqual([2, 8])
    expect(workingWindowsFor(couple([7, 1]), 2).map((w) => w.startYearOffset)).toEqual([2, 7])
  })
})
