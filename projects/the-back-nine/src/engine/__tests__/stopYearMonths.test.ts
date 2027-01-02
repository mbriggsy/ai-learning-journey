/**
 * A stop partway through its year: U1 of `docs/plans/features/typed-stop-ages.md`. `stopYearMonths` says how many months of the
 * stop year a person works. Every expected figure is worked by hand, or from the law named beside it, never from a run.
 *
 * What is paid or put in runs to the stop's month. What starts at the stop keeps the stop year: the budget's years, cover before
 * 65, Medicare. A pay gate left behind reads gloomy; a cost or a cover gate that moved with the pay reads rosy, so each has its
 * own line here.
 */
import { describe, expect, it } from 'vitest'
import { monthsWorkedIn, payByYearOf, payInYear, payShareBefore } from '@engine/benefitYear'
import { buildCandidateParams, type DateSearchInput } from '@engine/dateSearch'
import { earningsTestSchedule, payOverExemptAt } from '@engine/earningsTest'
import { composeCover, streamsForFuture } from '@engine/healthcareStreams'
import { acaTableForCoverageYear, applicableContributionFraction, slidingScalePtc, slidingScalePtcByStretch } from '@engine/healthOverlay'
import { ledgerRowCashIn, ledgerRowCashOut } from '@engine/sequencing'
import { cashTermsForYear, personOffsetsFor, simulate, steadyFuture, validateParams } from '@engine/simulate'
import type { WorkingYearCashLines } from '@engine/taxOverlay'
import { partYearsFor } from '@engine/turning65'
import { workingYearLedger } from '@engine/workingYearLedger'
import { priceShiftFor } from '@engine/priceIndex'
import { validationMarket } from '@engine/reference/methodology'
import { lineYearAbsences } from '@intake/conversionLines'
import type { LaterStop, PersonCoverInput, PersonInputs, SimulationParams } from '@shared/model'

const H = 40
const flat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
const cents = (x: number): number => Math.round(x * 100)
/** What a working year costs in every plan here: $6,000 a month. */
const WORKING_YEAR = 12 * 6_000

/** The plan's own worked year: $120,000 of pay, $24,000 of deposits before tax, a $6,000 match, a working year at $72,000, a
 *  retired one at $90,000, and cover at $1,000 a month with no discount. */
const ALEX: PersonInputs = { sex: 'female', currentAge: 58, birthYear: 1968, retirementAge: 59, earnedIncomeReal: 120_000, pia: 0, socialSecurityClaimAge: 67 }
const SAM: PersonInputs = { sex: 'male', currentAge: 57, birthYear: 1969, retirementAge: 58, earnedIncomeReal: 60_000, pia: 0, socialSecurityClaimAge: 67 }

const paramsFor = (people: readonly PersonInputs[], change: Partial<SimulationParams> = {}): SimulationParams => ({
  initialPortfolio: 2_000_000,
  annualSpendingReal: 90_000,
  stockWeight: 0.6,
  people,
  survivorSpendingRatio: 1,
  drawdownPolicy: 'custom', // Roth first, so no draw adds a tax of its own to the hand figures
  drawdownOrder: ['roth', 'taxable', 'pretax'],
  market: validationMarket.value,
  paths: 2,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 0, pretax: 0, roth: 2_000_000 },
    filing: people.length === 1 ? 'single' : 'mfj',
    healthcareEnabled: true,
    enrolledPremium: flat(8, 12_000),
    slcsp: flat(8, 0),
    accumulation: { contributionsByPerson: [{ pretax: flat(H, 24_000), employerMatch: flat(H, 6_000) }, { roth: flat(H, 1_200) }].slice(0, people.length) },
  },
  ...change,
})
const inputFor = (people: readonly PersonInputs[], more: Partial<DateSearchInput> = {}, change: Partial<SimulationParams> = {}): DateSearchInput => ({
  params: paramsFor(people, change),
  workingYearIrmaaMagiByPerson: people.map((p) => p.earnedIncomeReal + 10_000),
  workingYearInvestmentByPerson: people.map(() => 0),
  workingYearCostReal: WORKING_YEAR,
  ...more,
})
/** One future's cash terms, with these death years. */
const termsOf = (c: SimulationParams, deaths: readonly number[]) => {
  const { offsets, higherClaimOffset } = personOffsetsFor(c.people)
  const schedule = earningsTestSchedule({ people: c.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H, priceShift: 0, startCalendarYear: 2026, pretaxPremium: undefined })
  return (t: number) => cashTermsForYear(t, c, offsets, deaths, higherClaimOffset, schedule)
}
const costIn = (c: SimulationParams, t: number, deaths: readonly number[] = c.people.map(() => H)): number | undefined => termsOf(c, deaths)(t).workingYearCheck?.workingYearCost

const runOf = (c: SimulationParams) => {
  const lines = new Map<number, WorkingYearCashLines>()
  const drawn = new Map<number, number>()
  const o = simulate(c, 7, { ledgerRows: false, _workingYearProbe: { checkComposed: (t, _f, l) => lines.set(t, l), checkDrawn: (t, d) => drawn.set(t, d.grossWithdrawal) } })
  if (o.indeterminate || o.infeasible) throw new Error(o.reason)
  return { lines, drawn, distribution: o.distribution }
}

describe('the plan’s year by hand: Alex works 5 months of the stop year', () => {
  // The 5 months leave 6,175 before income tax: 50,000 − 10,000 − 3,825 − 30,000. Spent, unless the household said it is saved.
  it.each([
    [0, 'spent', undefined],
    [3, 'spent', undefined],
    [0, 'saved', 50_000],
    [3, 'saved', 50_000],
  ])('a stop in year %i, the left over %s: every line of the year, and what is drawn', (stop, _said, saved) => {
    const c = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5], ...(saved !== undefined ? { workingYearLeftOverSavedReal: saved } : {}) }), stop, 2)
    expect(validateParams(c)).toBeNull()
    const { lines, drawn } = runOf(c)
    expect([...lines.keys()], 'the stop year is the last year with pay').toEqual(Array.from({ length: stop + 1 }, (_, t) => t))
    const y = lines.get(stop)!
    expect(y.pay).toBe(50_000)
    expect(y.ownDeposits).toBe(10_000)
    expect(c.overlay!.accumulation!.contributionsByPerson[0]!.employerMatch!.at(-1)).toBe(2_500)
    expect(cents(y.payroll.total), '7.65 % of 50,000').toBe(382_500)
    // Income tax on 40,000 in 2026, the standard deduction off: 10 % of 12,400 and 12 % of 11,500.
    if (stop === 0) expect(y.taxOnOutsideIncome).toBe(2_620)
    expect(y.workingYearCost - (saved === undefined ? 6_175 - y.taxOnOutsideIncome : 0), '5/12 of 72,000 and 7/12 of 90,000, and what the 5 months leave').toBe(82_500)
    expect(c.overlay!.enrolledPremium!.slice(0, stop + 2), '7 months of cover at 1,000, then whole years').toEqual([...flat(stop, 0), 7_000, 12_000])
    // Spent, the 7 months are drawn whole: 52,500 and 7,000 of cover. Saved, it pays for them: 53,325 and the income tax.
    expect(cents(drawn.get(stop)!)).toBe(saved === undefined ? 5_950_000 : 5_332_500 + cents(y.taxOnOutsideIncome))
    // The year before is a whole working year, and the year after a whole retired one.
    if (stop > 0) expect([lines.get(stop - 1)!.pay, lines.get(stop - 1)!.workingYearCost]).toEqual([120_000, WORKING_YEAR])
    expect(termsOf(c, [H])(stop + 1).net).toBe(90_000)
  })

  it('no months, or 0 of them, is the run there was: the same params, with no key of it', () => {
    const plain = buildCandidateParams(inputFor([ALEX, SAM]), 3, 2)
    expect(buildCandidateParams(inputFor([ALEX, SAM], { stopYearMonthsByPerson: [0, 0] }), 3, 2)).toStrictEqual(plain)
    expect('stopYearMonths' in plain.people[0]!).toBe(false)
    expect('stopMonths' in personOffsetsFor(plain.people).offsets[0]!).toBe(false)
  })

  it('someone already retired never gets months', () => {
    const c = buildCandidateParams(inputFor([ALEX, { ...SAM, retirementAge: 55 }], { stopYearMonthsByPerson: [5, 5] }), 3, 2)
    expect(c.people.map((p) => p.stopYearMonths)).toEqual([5, undefined])
  })
})

describe('what is paid, by the month', () => {
  const steps = { ...ALEX, paySteps: [{ fromAge: 61, payReal: 60_000 }] }

  it('a pay cut dated in the stop year counts: 5 months of $60,000, never of $120,000', () => {
    const c = buildCandidateParams(inputFor([steps], { stopYearMonthsByPerson: [5] }), 3, 2)
    expect(c.people[0]!.paySteps).toEqual(steps.paySteps)
    expect([2, 3].map((t) => payInYear(payByYearOf(c.people[0]!), t))).toEqual([120_000, 25_000])
  })

  it('a smaller job starts when the first of them stops: 5 months of the main pay and deposits, 7 of the smaller pay', () => {
    const later: LaterStop = { personIndex: 0, years: 4, payReal: 24_000, coversBoth: true }
    const c = buildCandidateParams(inputFor([ALEX, SAM], { laterStop: later, stopYearMonthsByPerson: [3, 5] }), 3, 2)
    expect(validateParams(c)).toBeNull()
    // Year 3: 50,000 + 14,000. Years 4 to 6: 24,000. Year 7: 3 months of it.
    expect([2, 3, 4, 6, 7].map((t) => payInYear(payByYearOf(c.people[0]!), t))).toEqual([120_000, 64_000, 24_000, 24_000, 6_000])
    expect(c.overlay!.accumulation!.contributionsByPerson[0]!.pretax).toEqual([24_000, 24_000, 24_000, 10_000])
    expect(c.overlay!.accumulation!.contributionsByPerson[1]!.roth).toEqual([1_200, 1_200, 1_200, 500])
    // The same with a cut of the main pay to $60,000 that year: 25,000 + 14,000.
    const cut = buildCandidateParams(inputFor([steps, SAM], { laterStop: later, stopYearMonthsByPerson: [3, 5] }), 3, 2)
    expect(payInYear(payByYearOf(cut.people[0]!), 3)).toBe(39_000)
  })

  it('the employer’s HSA money and the pre-tax premium are cut the same way, the premium where its cover ends if that is sooner', () => {
    const streams = { employerHsaByPerson: [flat(H, 1_200), flat(H, 0)], pretaxPremiumByPerson: [flat(H, 6_000), flat(H, 2_400)] }
    const at = (laterStop?: LaterStop) =>
      buildCandidateParams(inputFor([ALEX, SAM], { ...streams, stopYearMonthsByPerson: [3, 5], ...(laterStop !== undefined ? { laterStop } : {}) }), 2, 2).overlay!.accumulation!
    expect(at().employerHsaByPerson![0]).toEqual([1_200, 1_200, 300])
    expect(at().pretaxPremiumByPerson).toEqual([[6_000, 6_000, 1_500], [2_400, 2_400, 1_000]])
    const sameJobNoCover: LaterStop = { personIndex: 0, years: 2, coversBoth: false }
    expect(at(sameJobNoCover).employerHsaByPerson![0]).toEqual([1_200, 1_200, 1_200, 1_200, 300])
    expect(at(sameJobNoCover).pretaxPremiumByPerson![0], 'her cover ends with Sam’s stop, 5 months into year 2').toEqual([6_000, 6_000, 2_500])
  })

  it('Medicare’s income holds the stop year’s part pay, and a run that leaves it out is refused', () => {
    // $10,000 of investment income beside each pay: 130,000 and 70,000, then 10,000 + 110,000 (11 months) and 10,000 + 25,000.
    const input = inputFor([{ ...ALEX, currentAge: 62, birthYear: 1964, retirementAge: 63 }, SAM], { stopYearMonthsByPerson: [11, 5] })
    const c = buildCandidateParams(input, 1, 2)
    expect(c.overlay!.irmaaMagiOverride).toEqual([200_000, 155_000])
    expect(validateParams(c)).toBeNull()
    expect(validateParams({ ...c, overlay: { ...c.overlay!, irmaaMagiOverride: [200_000] } })).toMatch(/irmaaMagiOverride\[1\] required/)
  })

  it('the first of two stoppers is the same plan typed with a pay change and a deposit change that year, stopped a year later', () => {
    const typed = buildCandidateParams(inputFor([ALEX, SAM], { laterStop: { personIndex: 0, years: 4, coversBoth: true }, stopYearMonthsByPerson: [0, 5] }), 3, 2)
    const change: PersonInputs = { ...SAM, paySteps: [{ fromAge: 60, payReal: 25_000 }] }
    const sams = [1_200, 1_200, 1_200, 500, ...flat(H - 4, 0)]
    const base = inputFor([ALEX, change], { laterStop: { personIndex: 0, years: 3, coversBoth: true } })
    const overlay = base.params.overlay!
    const other: DateSearchInput = { ...base, params: { ...base.params, overlay: { ...overlay, accumulation: { contributionsByPerson: [overlay.accumulation!.contributionsByPerson[0]!, { roth: sams }] } } } }
    expect(runOf(typed).distribution).toEqual(runOf(buildCandidateParams(other, 4, 2)).distribution)
  })
})

describe('the year’s cost is split in each future', () => {
  const stops = (years: number, months: readonly number[], more: Partial<DateSearchInput> = {}) =>
    buildCandidateParams(inputFor([ALEX, SAM], { ...(years > 0 ? { laterStop: { personIndex: 0, years, coversBoth: true } } : {}), stopYearMonthsByPerson: months, ...more }), 3, 2)

  it('the first stop is a whole working year while the other still works; the last stop splits', () => {
    const c = stops(2, [5, 4])
    expect([3, 4, 5].map((t) => costIn(c, t))).toEqual([WORKING_YEAR, WORKING_YEAR, 82_500])
    expect(costIn(c, 6)).toBeUndefined()
  })

  it('where the last stopper has died, the other one’s stop year splits: 24,000 + 60,000, never 72,000', () => {
    const c = stops(2, [5, 4])
    expect(costIn(c, 3, [2, H])).toBe(84_000)
    expect(termsOf(c, [2, H])(4).net, 'and the year after is a retired one').toBe(90_000)
    // A last stopper who dies in the year between leaves no working year behind.
    expect(costIn(c, 4, [4, H])).toBeUndefined()
  })

  it('both stop in one year: the later month, of whoever is alive', () => {
    const c = stops(0, [10, 3])
    expect(costIn(c, 3)).toBe(75_000) // 10/12 of 72,000 and 2/12 of 90,000
    expect(costIn(c, 3, [3, H])).toBe(85_500) // 3/12 and 9/12
  })

  it('Retirement expenses from the first stop: that year splits at the first stopper’s month, and premiums run to the last one’s', () => {
    const early = { laterStop: { personIndex: 0, years: 2, coversBoth: true, spendingStarts: 'first-stop' } as const, workingYearPremiumsReal: 6_000 }
    const c = stops(2, [8, 5], early)
    expect(validateParams(c)).toBeNull()
    // 30,000 + 52,500 + 7/12 of 6,000; then 90,000 + 6,000; then 90,000 + 8/12 of 6,000.
    expect([2, 3, 4, 5].map((t) => costIn(c, t))).toEqual([WORKING_YEAR, 86_000, 96_000, 94_000])
    // Pennsylvania's tax on pay is inside the working year's cost: only pay from its other months is taxed beside it.
    const pa = { ...c, overlay: { ...c.overlay!, retirementState: 'PA' as const } }
    expect([3, 4, 5].map((t) => termsOf(pa, [H, H])(t).workingYearCheck!.stateTaxedPay)).toEqual([70_000, 120_000, 80_000])
  })

  it('a line that repeats or ends is charged whole, since its years count from the stop; the next year is the budget’s second', () => {
    // $90,000 every year, $40,000 every 8 years, $6,000 for the first 3 years: 30,000 + 52,500 + 46,000.
    const everyEight = Array.from({ length: H }, (_, k) => (k % 8 === 0 ? 40_000 : 0))
    const budget = { sticky: flat(H, 60_000).map((x, k) => x + (k < 3 ? 6_000 : 0)), scalableEssentials: flat(H, 20_000), discretionary: flat(H, 10_000).map((x, k) => x + everyEight[k]!) }
    const c = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5] }, { budget, annualSpendingReal: 136_000 }), 3, 2)
    expect(validateParams(c)).toBeNull()
    expect(costIn(c, 3)).toBe(128_500)
    expect([4, 5, 6, 11].map((t) => termsOf(c, [H])(t).net)).toEqual([96_000, 96_000, 90_000, 130_000])
    // The same $40,000 as a line with its own rate, 2 % up by then: 82,500 + 40,800.
    const rated = [{ route: 'discretionary' as const, amountByK: everyEight, factorByT: flat(H, 1.02) }]
    const plain = { sticky: flat(H, 60_000), scalableEssentials: flat(H, 20_000), discretionary: flat(H, 10_000) }
    expect(costIn({ ...c, budget: { ...plain, rated } }, 3)).toBe(123_300)
    // Two of them, with three quarters for the one left. Both alive, 10 months: 60,000 + 15,000 + 46,000. Sam alone, 3 months, a
    // working year at 66,000 + 4,500: 17,625 + 9/12 of (60,000 + 22,500) + 6,000 + 30,000.
    const two = buildCandidateParams(inputFor([ALEX, SAM], { stopYearMonthsByPerson: [10, 3] }, { budget, annualSpendingReal: 136_000, survivorSpendingRatio: 0.75 }), 3, 2)
    expect(costIn(two, 3)).toBe(121_000)
    expect(costIn(two, 3, [3, H])).toBe(115_500)
  })

  it('the retired months carry what a retired year does: medical’s growth, and the care home’s stop', () => {
    const growth = { medicalGrowthReal: flat(H, 1_200) }
    const c = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5] }, growth), 3, 2)
    expect([2, 3].map((t) => costIn(c, t))).toEqual([WORKING_YEAR, 83_200]) // 7/12 of 1,200 more, and none in the whole working year
    // In a care home for the last 2 of 5 years, from year 3: 30,000 of working year, then 7/12 of the $6,000 of medical that goes on.
    const care = { longTermCare: [{ years: 2, costByYearReal: flat(H, 50_000) }], careHome: { inCareHome: [true], stopLiving: { heldMedicalReal: 6_000 } } }
    const inCare = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5] }, care), 3, 2)
    expect([2, 3].map((t) => costIn(inCare, t, [5]))).toEqual([WORKING_YEAR, 33_500])
  })

  it('a saved left over is credited in the whole working years, and not in a stop year that runs short', () => {
    // A whole year leaves more than $2,000: 120,000 − 24,000 − 72,000 − 9,180 of payroll tax and about 12,300 of income tax.
    const c = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5], workingYearLeftOverSavedReal: 2_000 }), 3, 2)
    const credits = new Map<number, number>()
    const o = simulate(c, 7, { _workingYearProbe: { creditComposed: (t, credit) => credits.set(t, credit) } })
    if (o.indeterminate || o.infeasible) throw new Error(o.reason)
    expect([...credits]).toEqual([[0, 2_000], [1, 2_000], [2, 2_000], [3, 0]])
  })
})

describe('what the worked months leave never pays the months after the stop, unless it is saved', () => {
  const RICH = { ...ALEX, earnedIncomeReal: 240_000 }
  const longer: LaterStop = { personIndex: 0, years: 2, coversBoth: true, spendingStarts: 'first-stop' }
  const drawnAt = (c: SimulationParams, t: number): number => {
    expect(validateParams(c)).toBeNull()
    return cents(runOf(c).drawn.get(t)!)
  }

  it('the pay makes no difference; the 7 months’ own income does, and so does their part of a loan', () => {
    const at = (p: PersonInputs, more: Partial<DateSearchInput> = {}, change: Partial<SimulationParams> = {}) => drawnAt(buildCandidateParams(inputFor([p], { stopYearMonthsByPerson: [5], ...more }, change), 3, 2), 3)
    // 52,500 of retired months and 7,000 of cover.
    expect([at(ALEX), at(RICH)]).toEqual([5_950_000, 5_950_000])
    // The $20,000 they say they save each year pays for that much of it.
    expect(at(RICH, { workingYearLeftOverSavedReal: 20_000 })).toBe(3_950_000)
    // A loan of 12,000 a year: 7/12 of it on top, and the other 5 out of the pay.
    expect(at(RICH, {}, { loanPaymentsReal: flat(H, 12_000) })).toBe(6_650_000)
    // A $12,000 pension pays 7/12 of itself.
    const overlay = { ...paramsFor([RICH]).overlay!, income: { incomeByPerson: [{ grossFull: flat(H, 12_000), taxableFull: flat(H, 0) }] } }
    expect(at(RICH, {}, { overlay })).toBe(5_250_000)
  })

  it('Retirement expenses from the first stop: Sam’s 5 months are the ones that count, with 5 of Alex’s', () => {
    const lineOf = (laterStop: LaterStop, more: Partial<SimulationParams['overlay'] & object> = {}) => {
      const c = buildCandidateParams(inputFor([ALEX, SAM], { laterStop, stopYearMonthsByPerson: [0, 5] }, { overlay: { ...paramsFor([ALEX, SAM]).overlay!, ...more } }), 3, 2)
      expect(validateParams(c)).toBeNull()
      const y = runOf(c).lines.get(3)!
      return { spent: cents(y.workingYearCost - 82_500), federal: y.payroll.total + y.taxOnOutsideIncomeParts.federal, state: y.taxOnOutsideIncomeParts.state }
    }
    // 50,000 + 25,000 of pay, 10,000 + 500 of deposits and 30,000 of cost leave 34,500, before the tax on 75,000 of the year's 145,000.
    const same = lineOf(longer)
    expect(same.spent).toBe(cents(34_500 - (same.federal * 75) / 145))
    // A smaller job from then pays 14,000 in the other 7 months: 75,000 of 89,000, and the deposits stop with the main job.
    const smaller = lineOf({ ...longer, payReal: 24_000 })
    expect(smaller.spent).toBe(cents(34_500 - (smaller.federal * 75) / 89))
    // Pennsylvania's tax on those 5 months of pay is inside the working year's cost, so none is taken off again.
    const pa = lineOf(longer, { retirementState: 'PA' })
    expect(pa.state).toBeGreaterThan(0)
    expect(pa.spent).toBe(cents(34_500 - (pa.federal * 75) / 145))
  })

  it('with one of them dead nothing is kept, as no year then credits a saved left over', () => {
    const c = buildCandidateParams(inputFor([ALEX, SAM], { laterStop: { ...longer, spendingStarts: undefined } as LaterStop, stopYearMonthsByPerson: [0, 5], workingYearLeftOverSavedReal: 9_000 }), 3, 2)
    // Alex gone: Sam's 25,000 of pay, 500 of deposits and 5 months of 72,000.
    const worked = termsOf(c, [2, H])(3).workingYearCheck!.workedMonths!
    expect([worked.pay, worked.ownDeposits, worked.cost, worked.kept].map(cents)).toEqual([2_500_000, 50_000, 3_000_000, 0])
    // Both alive, Alex works all of it: no split, and no year before or after one has any.
    expect([2, 3, 4].map((t) => 'workedMonths' in termsOf(c, [H, H])(t).workingYearCheck!)).toEqual([false, false, false])
  })

  it('the year’s row shows it as not counted as saved, as the whole working years before it do, and never as spending', () => {
    const rowsAt = (p: PersonInputs, saved?: number) => {
      const c = buildCandidateParams(inputFor([p], { stopYearMonthsByPerson: [5], ...(saved !== undefined ? { workingYearLeftOverSavedReal: saved } : {}) }), 3, 1)
      const o = simulate(c, 7, { namedFuture: steadyFuture(c), ledgerRows: true })
      if (o.indeterminate || o.infeasible) throw new Error(o.reason)
      return o.distribution.ledgerRows!.slice(0, 5)
    }
    for (const [pay, saved] of [[120_000, undefined], [240_000, undefined], [240_000, 20_000]] as const) {
      const rows = rowsAt({ ...ALEX, earnedIncomeReal: pay }, saved)
      expect(rows.map((r) => r.spending), '5/12 of 72,000 and 7/12 of 90,000 in the stop year').toEqual([72_000, 72_000, 72_000, 82_500, 90_000])
      const y = rows[3]!
      // 5/12 of the pay, less 10,000 of deposits, 30,000 of cost and the year's two taxes, and less what they say they save.
      const left = (pay * 5) / 12 - 40_000 - y.workingYear!.payrollTax - y.workingYear!.taxOnOutsideIncome - (saved ?? 0)
      expect(cents(y.incomeNotKept)).toBe(cents(left))
      expect(left).toBeGreaterThan(1_000)
      for (const r of rows) expect(Math.abs(ledgerRowCashIn(r) - ledgerRowCashOut(r)! - r.incomeNotKept), `money in and out, year ${r.t}`).toBeLessThan(2)
    }
  })

  it('what a first stop this year spends does not lower what the years after it can save', () => {
    // Alex works on, at $120,000 this year and $300,000 from the next: the 7 months run short, and each year after leaves far more
    // than the $4,000 they save.
    const raise = { ...ALEX, paySteps: [{ fromAge: 59, payReal: 300_000 }] }
    const c = buildCandidateParams(inputFor([raise, SAM], { laterStop: { ...longer, years: 3 }, stopYearMonthsByPerson: [0, 5], workingYearLeftOverSavedReal: 4_000 }), 0, 2)
    const credits: number[] = []
    const o = simulate(c, 7, { _workingYearProbe: { creditComposed: (t, credit) => { credits[t] = credit } } })
    if (o.indeterminate || o.infeasible) throw new Error(o.reason)
    expect(runOf(c).lines.get(0)!.cash).toBeLessThan(0)
    expect(credits).toEqual([0, 4_000, 4_000])
  })
})

describe('the earnings test in the stop year', () => {
  const IN_2027 = priceShiftFor(undefined, 2027, undefined)
  const heldBack = (p: PersonInputs) => {
    const people = [p]
    const { offsets, higherClaimOffset } = personOffsetsFor(people)
    return earningsTestSchedule({ people, offsets, deathOffsets: [30], higherClaimOffset, horizonYears: 6, priceShift: IN_2027, startCalendarYear: 2027, pretaxPremium: undefined })
  }
  // 2027: $25,560 a year before the year of full retirement age, $67,920 in it, pay before that month alone (SSA; 42 U.S.C. §403(f)(3)).
  it('stopping and claiming at one birthday holds nothing back: no month without work is reduced (20 CFR 404.435)', () => {
    const p: PersonInputs = { sex: 'male', currentAge: 63, birthYear: 1964, birthMonth: 6, retirementAge: 63, stopYearMonths: 5, earnedIncomeReal: 120_000, pia: 30_000, socialSecurityClaimAge: 63 }
    expect(heldBack(p).tested).toBe(false)
  })

  it('someone already collecting loses the months worked and no more, and is credited those 5', () => {
    // 50,000 is 24,440 over, so 12,220 is to be held back: more than January to May hold, and June is never touched. The year's
    // first check is last December's, a whole year of work at $120,000, so it is held too: six checks.
    const p: PersonInputs = { sex: 'male', currentAge: 64, birthYear: 1963, birthMonth: 6, retirementAge: 64, stopYearMonths: 5, earnedIncomeReal: 120_000, pia: 30_000, socialSecurityClaimAge: 63 }
    const s = heldBack(p)
    if (!s.tested) throw new Error('expected a tested schedule')
    expect(cents(s.withheld[0]!), 'six checks of 1,875 (25 % off 2,500)').toBe(1_125_000)
    expect(s.creditMonths[0]!.own).toBe(5)
  })

  it.each([
    [240_000, 37_360], // (180,000 − 67,920) ÷ 3
    [120_000, 7_360], // (90,000 − 67,920) ÷ 3
  ])('the year of full retirement age counts the months worked once: %i a year, %i held back', (pay, excess) => {
    const p: PersonInputs = { sex: 'male', currentAge: 67, birthYear: 1960, birthMonth: 10, retirementAge: 67, stopYearMonths: 9, earnedIncomeReal: pay, pia: 57_600, socialSecurityClaimAge: 66 }
    const s = heldBack(p)
    if (!s.tested) throw new Error('expected a tested schedule')
    expect(s.chargedExcess[0]![0]).toBe(excess)
    // The page's words read the same year: a check owed in January can be held back.
    expect(payOverExemptAt(p, 0, payByYearOf(p), undefined, 0, 2027, IN_2027)).toBe(true)
  })

  it('a smaller job taken that year: the main job’s months come first, 120,000 of them before the birthday', () => {
    // $240,000 to June, then $24,000 a year, 67 in July: 120,000 before it, so (120,000 − 67,920) ÷ 3.
    const p: PersonInputs = { sex: 'male', currentAge: 67, birthYear: 1960, birthMonth: 7, retirementAge: 70, laterPay: { fromAge: 67, payReal: 24_000, mainJobMonths: 6 }, earnedIncomeReal: 240_000, pia: 57_600, socialSecurityClaimAge: 66 }
    const s = heldBack(p)
    if (!s.tested) throw new Error('expected a tested schedule')
    expect(s.chargedExcess[0]![0]).toBe(17_360)
    expect(payShareBefore(p, 0, 9)).toBe((120_000 + 6_000) / 132_000)
  })
})

describe('the discount of a spouse with cover of their own, who could have joined the plan at work', () => {
  // Each one's cover and benchmark is $1,100 a month. The worker stops in June of year 2.
  const cover = (own?: PersonCoverInput['own']): PersonCoverInput => ({ marketplacePremium: flat(6, 13_200), marketplaceBenchmark: flat(6, 13_200), ...(own !== undefined ? { own } : {}) })
  const people = [{ currentAge: 58, retireOffset: 3, coverOffset: 2, coverMonths: 5 }, { currentAge: 58, retireOffset: 0, coverOffset: 0 }]

  it('counts only the months after the stop: 13,200 + 7/12 of 13,200 in the stop year (26 U.S.C. §36B(c)(2)(B))', () => {
    const c = composeCover(people, [cover(), cover({ discount: false })], true)
    expect(c.enrolledPremium.slice(0, 4)).toEqual([13_200, 13_200, 26_400, 26_400])
    expect(c.slcsp.slice(0, 4)).toEqual([0, 0, 20_900, 26_400])
    // At $50,000 they owe 7.95 %, $3,974: 26,400 − (20,900 − 3,974) = 9,474, and the law's own months come to 7,818.
    expect(c.enrolledPremium[2]! - (c.slcsp[2]! - 3_974)).toBe(9_474)
  })

  it('one who could not join it has the discount all along, and a worker dead by the stop year worked none of it', () => {
    expect(composeCover(people, [cover(), cover({ discount: true })], true).slcsp.slice(0, 4)).toEqual([13_200, 13_200, 26_400, 26_400])
    const inputs = { people, entered: {}, parts: [cover(), cover({ discount: false })], splitByPerson: true, coverEndsAhead: true }
    expect(streamsForFuture(inputs, [2, H])!.slcsp!.slice(0, 4)).toEqual([0, 0, 13_200, 13_200])
  })
})

describe('the worker’s benchmark never pays for the plan of a spouse with cover of their own (26 U.S.C. §36B(b)(2)(A))', () => {
  // Each one's plan is $800 a month and each one's benchmark $1,100. At $78,000 their share of income is $7,972 a year, $664.33 a
  // month. The worker stops after `months` months of year 2.
  const SHARE = 7_972
  const cover = (own?: PersonCoverInput['own']): PersonCoverInput => ({ marketplacePremium: flat(6, 9_600), marketplaceBenchmark: flat(6, 13_200), ...(own !== undefined ? { own } : {}) })
  const composed = (months: number, own: PersonCoverInput['own']) =>
    composeCover([{ currentAge: 58, retireOffset: 3, coverOffset: 2, ...(months > 0 ? { coverMonths: months } : {}) }, { currentAge: 58, retireOffset: 0, coverOffset: 0 }], [cover(), cover(own)], true)
  const charged = (c: ReturnType<typeof composeCover>, t: number): number => c.enrolledPremium[t]! - Math.min(c.enrolledPremium[t]!, Math.max(0, c.slcsp[t]! - SHARE))
  /** One month by the law: the plans held, less the lesser of their price and the benchmark over a twelfth of the share. */
  const month = (plans: number, benchmark: number): number => plans - Math.min(plans, Math.max(0, benchmark - SHARE / 12))

  it('a stop in November: 19,200 less 11,228 is 7,972, where the law’s months come to 3,772', () => {
    const c = composed(10, { discount: true })
    expect([c.enrolledPremium[2], c.slcsp[2], charged(c, 2)]).toEqual([19_200, 19_200, 7_972])
    // 10 months of $364.33 for the spouse alone, then 2 of $64.33 for both.
    expect(Math.round(10 * month(800, 1_100) + 2 * month(1_600, 2_200))).toBe(3_772)
  })

  it('one who could have joined the plan at work: the worker’s 9,600 and 2 of the spouse’s 12 months, 1,600', () => {
    const c = composed(10, { discount: false })
    expect([c.slcsp[2], charged(c, 2)]).toEqual([11_200, 15_972])
  })

  it('no month of the stop charges less than the law, whichever they answered', () => {
    for (let months = 1; months <= 11; months++) {
      const after = (12 - months) * month(1_600, 2_200)
      expect(charged(composed(months, { discount: true }), 2), `${months} months`).toBeGreaterThanOrEqual(months * month(800, 1_100) + after)
      expect(charged(composed(months, { discount: false }), 2), `${months} months, could join`).toBeGreaterThanOrEqual(months * 800 + after)
    }
  })

  it('each one’s own plan is the cap: a $500 plan for the worker beside the spouse’s at $1,100', () => {
    const priced = (premium: number, own?: PersonCoverInput['own']): PersonCoverInput => ({ ...cover(own), marketplacePremium: flat(6, 12 * premium) })
    const c = composeCover([{ currentAge: 58, retireOffset: 3, coverOffset: 2, coverMonths: 10 }, { currentAge: 58, retireOffset: 0, coverOffset: 0 }], [priced(500), priced(1_100, { discount: true })], true)
    // 6,000 of the worker’s 13,200 and all of the spouse’s. By the law: 10 months of $664.33, then 2 with both plans, $64.33.
    expect([c.enrolledPremium[2], c.slcsp[2], charged(c, 2)]).toEqual([19_200, 19_200, 7_972])
    expect(Math.round(10 * month(1_100, 1_100) + 2 * month(1_600, 2_200))).toBe(6_772)
  })

  it('only that year is held: a stop on January 1, and every other year, keep the whole benchmark', () => {
    expect(composed(0, { discount: true }).slcsp.slice(0, 4)).toEqual([13_200, 13_200, 26_400, 26_400])
    expect(composed(10, { discount: true }).slcsp.slice(0, 4)).toEqual([13_200, 13_200, 19_200, 26_400])
  })
})

describe('the one who could have joined the plan at work turns 65 in the stop year', () => {
  // A year split by the month spreads the benchmark over its months by price (`slidingScalePtcByStretch`), so the worker's would
  // reach the spouse's own months. The worker, 47, is $620 a month and the spouse $1,180, plan and benchmark alike.
  const people = (months: number) => [{ currentAge: 45, retireOffset: 3, coverOffset: 2, coverMonths: months }, { currentAge: 63, retireOffset: 0, coverOffset: 0 }]
  const priced = (xs: readonly number[], more: Partial<PersonCoverInput> = {}): PersonCoverInput => ({ marketplacePremium: xs, marketplaceBenchmark: xs, ...more })
  const WORKER = flat(6, 12 * 620)
  const composed = (months: number, before65: number, worker = priced(WORKER)) =>
    composeCover(people(months), [worker, priced([0, 0, 1_180 * before65, 0, 0, 0], { monthsAt65: before65, own: { discount: false } })], true)
  const TABLE = acaTableForCoverageYear(false, 2027)
  const charged = (c: ReturnType<typeof composeCover>, before65: number, income: number): number => {
    const stretches = partYearsFor([{ currentAge: 45 }, { currentAge: 63, birthMonth: before65 + 1 }], undefined, undefined, c.preMedicareCover)![2]!.stretches
    return c.enrolledPremium[2]! - slidingScalePtcByStretch(income, c.slcsp[2]!, c.enrolledPremium[2]!, 21_640, TABLE, stretches)
  }

  it('the year has no discount, and the years after it have the worker’s', () => {
    // Both in February: 12 months of $620 and one of $1,180.
    expect(composed(1, 1).enrolledPremium).toEqual([0, 0, 8_620, 7_440, 7_440, 7_440])
    expect(composed(1, 1).slcsp).toEqual([0, 0, 0, 7_440, 7_440, 7_440])
  })

  it('no month of the stop or of the birthday charges less than the law’s own months', () => {
    for (const income of [30_000, 50_000, 65_000, 75_000, 83_000]) {
      const share = applicableContributionFraction(income / 21_640, TABLE) * income
      for (let months = 1; months <= 11; months++)
        for (let before65 = 1; before65 <= 11; before65++) {
          // The spouse's months count only once the plan at work has ended (26 U.S.C. §36B(c)(2)(B)).
          let law = 0
          for (let m = 1; m <= 12; m++) {
            const counted = m > months ? 620 + (m <= before65 ? 1_180 : 0) : 0
            law += (m > months ? 620 : 0) + (m <= before65 ? 1_180 : 0) - Math.max(0, counted - share / 12)
          }
          expect(charged(composed(months, before65), before65, income), `${income}: ${months} months of work, ${before65} before 65`).toBeGreaterThanOrEqual(law - 0.005)
        }
    }
  })

  it('a spouse who has died by then, or a worker off the marketplace, leaves the other’s discount as it was', () => {
    const inputs = { people: people(3), entered: {}, parts: [priced(WORKER), priced([0, 0, 1_180, 0, 0, 0], { monthsAt65: 1, own: { discount: false } })], splitByPerson: true, coverEndsAhead: true }
    expect(streamsForFuture(inputs, [H, 1])!.slcsp!.slice(0, 4)).toEqual([0, 0, 7_440, 7_440])
    // The worker's own plan is not on the marketplace: the spouse has 3 of their 6 months, as before.
    expect(composed(3, 6, { ...priced(WORKER), other: { kind: 'whole', premium: flat(6, 6_000) } }).slcsp[2]).toBe(3 * 1_180)
  })
})

describe('cover before 65 in the stop year, by the month in the plain case alone', () => {
  const at = (people: readonly PersonInputs[], months: readonly number[], more: Partial<DateSearchInput> = {}) => {
    const c = buildCandidateParams(inputFor(people, { stopYearMonthsByPerson: months, ...more }, { overlay: { ...paramsFor(people).overlay!, slcsp: flat(8, 9_600) } }), 3, 2)
    return [c.overlay!.enrolledPremium![3], c.overlay!.slcsp![3]]
  }
  // Each one's own part of the couple's price: $6,000 and a benchmark of $4,800.
  const part = (more: Partial<PersonCoverInput> = {}): PersonCoverInput => ({ marketplacePremium: flat(8, 6_000), marketplaceBenchmark: flat(8, 4_800), ...more })

  it('both lists are cut to the months after the stop, the earlier one where two stop that year', () => {
    expect(at([ALEX], [5])).toEqual([7_000, 5_600])
    expect(at([ALEX, SAM], [10, 3])).toEqual([9_000, 7_200])
    expect(at([ALEX, SAM], [10, 0]), 'one of them has no month: it ends on January 1').toEqual([12_000, 9_600])
  })

  it.each([
    // 2027, one person, $1,000 a month for the plan and the benchmark, 7 months. Their share of income for the year, off Rev. Proc.
    // 2026-26's table and the $15,960 poverty line: 8.68 % and 10.22 %. The law takes a twelfth of it off each month (§36B(b)(2)).
    [40_000, 3_472, 2_025],
    [55_000, 5_621, 3_279],
  ])('never less than the law: at an income of %i the year charges %i, and the law’s own months come to %i', (income, charged, law) => {
    const c = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5] }, { overlay: { ...paramsFor([ALEX]).overlay!, slcsp: flat(8, 12_000) } }), 1, 2)
    const pays = c.overlay!.enrolledPremium![1]! - slidingScalePtc(income, c.overlay!.slcsp![1]!, 15_960, acaTableForCoverageYear(false, 2027))
    expect(Math.abs(pays - charged), 'within the table’s rounding').toBeLessThan(5)
    expect(pays).toBeGreaterThan(law)
  })

  it('the whole year where someone is 65 that year, has COBRA, or has cover of their own', () => {
    expect(at([ALEX, { ...SAM, currentAge: 62, birthYear: 1964, retirementAge: 63 }], [5, 5]), 'Sam is 65 in the stop year').toEqual([12_000, 9_600])
    const cobra = part({ other: { kind: 'cobra', premium: flat(8, 8_400) } })
    expect(at([ALEX, SAM], [5, 5], { coverByPerson: [cobra, part()] })[0], '8,400 of COBRA and 6,000').toBe(14_400)
    expect(at([ALEX, { ...SAM, retirementAge: 50 }], [5, 0], { coverByPerson: [part(), part({ own: { discount: true } })] })).toEqual([12_000, 9_600])
  })

  it('COBRA that began before the plan takes the dearer price in its first year, since its 18 months may be over', () => {
    const cobra = part({ other: { kind: 'cobra', premium: flat(8, 4_000) } })
    const at = (stopsPassed?: readonly number[]) =>
      buildCandidateParams(inputFor([ALEX], { coverByPerson: [cobra], ...(stopsPassed !== undefined ? { stopsPassed } : {}) }), 0, 2).overlay!.enrolledPremium!.slice(0, 3)
    expect(at()).toEqual([4_000, 6_000, 6_000])
    expect(at([0])).toEqual([6_000, 6_000, 6_000])
  })

  it('the plan that ended decides, for everyone it covered: the spouse too, and never by who stopped first', () => {
    // COBRA at 4,000 each, the marketplace at 6,000.
    const cobra = part({ other: { kind: 'cobra', premium: flat(8, 4_000) } })
    const at = (sam: PersonInputs, more: Partial<DateSearchInput>) =>
      buildCandidateParams(inputFor([ALEX, sam], { coverByPerson: [cobra, cobra], stopsPassed: [0], ...more }), 0, 2).overlay!.enrolledPremium!.slice(0, 5)
    expect(at({ ...SAM, retirementAge: 50 }, {}), 'Sam stopped long before, on Alex’s plan').toEqual([12_000, 12_000, 12_000, 12_000, 12_000])
    const later = { personIndex: 1, years: 2 } as const
    expect(at(SAM, { laterStop: { ...later, coversBoth: false } }), 'Sam’s later job covers neither').toEqual([12_000, 12_000, 12_000, 12_000, 12_000])
    // Sam's job covers both until year 2, so that year is its COBRA alone, for Alex too.
    expect(at(SAM, { laterStop: { ...later, coversBoth: true } })).toEqual([0, 0, 8_000, 12_000, 12_000])
  })

  it('a future where the worker dies first charges the other one from that January, and one where the other dies keeps the month', () => {
    const people = [{ currentAge: 58, retireOffset: 4, coverOffset: 3, coverMonths: 5 }, { currentAge: 57, retireOffset: 0, coverOffset: 0 }]
    const inputs = { people, entered: {}, parts: [part(), part()], splitByPerson: false, coverEndsAhead: true }
    expect(streamsForFuture(inputs, [3, H])!.enrolledPremium!.slice(0, 5)).toEqual([0, 0, 0, 6_000, 6_000])
    expect(streamsForFuture(inputs, [2, H])!.enrolledPremium!.slice(0, 5)).toEqual([0, 0, 6_000, 6_000, 6_000])
    const without = streamsForFuture(inputs, [H, 2])!
    expect(without.enrolledPremium!.slice(0, 5)).toEqual([0, 0, 0, 3_500, 6_000])
    expect(without.slcsp!.slice(0, 5)).toEqual([0, 0, 0, 2_800, 4_800])
  })
})

describe('the working-year picture, and what is refused', () => {
  it('the picture ends before a year worked in part', () => {
    const at = (stop: number) => workingYearLedger({ params: buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5] }), stop, 2), draftEvents: [] })
    expect(at(3).workingYears.length).toBe(3)
    expect(() => at(0)).toThrow(/whole of year 0/)
  })

  it('months outside 1 to 11, before the plan, or with no working-year cost are refused', () => {
    const c = buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [5] }), 3, 2)
    const as = (p: Partial<PersonInputs>) => validateParams({ ...c, people: [{ ...c.people[0]!, ...p }] })
    const hole = c.overlay!.enrolledPremium!.slice()
    delete (hole as number[])[3]
    expect(validateParams({ ...c, overlay: { ...c.overlay!, enrolledPremium: hole } }), 'the stop year’s cover is priced, or the run is refused').toMatch(/must cover sim-year 3/)
    for (const stopYearMonths of [0, 12, 2.5, Number.NaN]) expect(as({ stopYearMonths })).toMatch(/1 to 11 whole months/)
    expect(as({ retirementAge: 57 })).toMatch(/before the plan/)
    const { workingYearCostReal: _w, ...accumulation } = c.overlay!.accumulation!
    expect(validateParams({ ...c, overlay: { ...c.overlay!, accumulation } })).toMatch(/rides only with workingYearCostReal/)
    expect(() => buildCandidateParams(inputFor([ALEX, SAM], { stopYearMonthsByPerson: [5] }), 3, 2)).toThrow(/1 entries for 2 people/)
  })

  it('the marketplace line counts the stop year as one with pay', () => {
    // Medicare age in year 1, so no marketplace year: the line is absent because someone works, then because nobody is left to price.
    const old: PersonInputs = { ...ALEX, currentAge: 62, birthYear: 1964, retirementAge: 63 }
    const c = buildCandidateParams(inputFor([old], { stopYearMonthsByPerson: [5] }), 1, 2)
    const noCover = { ...c, overlay: { ...c.overlay!, enrolledPremium: flat(8, 0) } }
    expect(lineYearAbsences(noCover, 'marketplace-limit').slice(0, 3).map((a) => a?.kind)).toEqual(['working', 'working', 'unpriced'])
  })

  it('a stop in December works 11 months, and no year after the stop is worked', () => {
    const o = personOffsetsFor(buildCandidateParams(inputFor([ALEX], { stopYearMonthsByPerson: [11] }), 3, 2).people).offsets[0]!
    expect([-1, 2, 3, 4].map((t) => monthsWorkedIn(o, t))).toEqual([12, 12, 11, 0])
  })
})
