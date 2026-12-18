/**
 * The later stop — U2 of `docs/plans/features/separate-stops-build-spec.md`: the date search tests the year the main jobs
 * end, and one person keeps working after it, at the same job or a smaller one.
 *
 * The household: Alex, 57 in 2026, earns $75,000 and saves $8,000 a year pre-tax with a $4,000 match; Sam, 60, earns $35,000
 * and puts $1,000 a year in a Roth. A working year costs $60,000. Alex has $10,000 a year of investment income. No Social
 * Security. The dollar figures are worked by hand from the primaries (DND 012): payroll is 6.2 % + 1.45 % (26 U.S.C. §3101),
 * and the 2026 joint standard deduction is $32,200 (Rev. Proc. 2025-32).
 */
import { describe, expect, it } from 'vitest'
import { DATE_OFFSET_WINDOW_TOP, buildCandidateParams, laterStopRefusal, runDateSearch, type DateSearchInput } from '@engine/dateSearch'
import { earningsTestSchedule } from '@engine/earningsTest'
import { cashTermsForYear, personOffsetsFor, simulate, validateParams } from '@engine/simulate'
import type { WorkingYearCashLines } from '@engine/taxOverlay'
import { validationMarket } from '@engine/reference/methodology'
import type { LaterStop, PersonInputs, SimulationParams } from '@shared/model'

const H = 40
const flat = (n: number, v: number): number[] => Array.from({ length: n }, () => v)
const cents = (x: number): number => Math.round(x * 100)

const ALEX: PersonInputs = { sex: 'female', currentAge: 57, birthYear: 1969, retirementAge: 58, earnedIncomeReal: 75_000, pia: 0, socialSecurityClaimAge: 67 }
const SAM: PersonInputs = { sex: 'male', currentAge: 60, birthYear: 1966, retirementAge: 61, earnedIncomeReal: 35_000, pia: 0, socialSecurityClaimAge: 67 }

const params: SimulationParams = {
  initialPortfolio: 1_000_000,
  annualSpendingReal: 60_000,
  stockWeight: 0.6,
  people: [ALEX, SAM],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: validationMarket.value,
  paths: 2,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 0, pretax: 700_000, roth: 300_000 },
    filing: 'mfj',
    healthcareEnabled: true,
    enrolledPremium: flat(8, 24_000),
    slcsp: flat(8, 24_000),
    accumulation: { contributionsByPerson: [{ pretax: flat(H, 8_000), employerMatch: flat(H, 4_000) }, { roth: flat(H, 1_000) }] },
  },
}
const inputWith = (laterStop?: LaterStop): DateSearchInput => ({
  params,
  workingYearIrmaaMagiByPerson: [85_000, 35_000],
  workingYearInvestmentByPerson: [10_000, 0],
  workingYearCostReal: 60_000,
  employerHsaByPerson: [flat(H, 0), flat(H, 0)],
  ...(laterStop !== undefined ? { laterStop } : {}),
})
const SMALLER: LaterStop = { personIndex: 0, years: 4, payReal: 20_000, coversBoth: true }
const SAME_JOB: LaterStop = { personIndex: 0, years: 4, coversBoth: true }
const depositYears = (p: SimulationParams): (number | undefined)[] => {
  const [alex, sam] = p.overlay!.accumulation!.contributionsByPerson
  return [alex!.pretax?.length, alex!.employerMatch?.length, sam!.roth?.length]
}

describe('the candidate at a first stop 3 years out', () => {
  it('a smaller job for 4 years: Sam stops at 3, Alex at 7, on $20,000 from year 3', () => {
    const c = buildCandidateParams(inputWith(SMALLER), 3, 2)
    expect(c.people).toEqual([{ ...ALEX, retirementAge: 64, laterPay: { fromAge: 60, payReal: 20_000 } }, { ...SAM, retirementAge: 63 }])
    expect(validateParams(c)).toBeNull()
  })

  it('a smaller job ends that person’s deposits and match at the first stop; the same job runs them to their own', () => {
    expect(depositYears(buildCandidateParams(inputWith(SMALLER), 3, 2))).toEqual([3, 3, 3])
    expect(depositYears(buildCandidateParams(inputWith(SAME_JOB), 3, 2))).toEqual([7, 7, 3])
    const share = (l: LaterStop) => buildCandidateParams(inputWith(l), 3, 2).overlay!.accumulation!.employerHsaByPerson!.map((s) => s.length)
    expect(share(SMALLER)).toEqual([3, 3])
    expect(share(SAME_JOB)).toEqual([7, 3])
  })

  it('the plan at work covers both until the last stop, so the marketplace starts at year 7, at that year’s own price', () => {
    const o = buildCandidateParams(inputWith(SMALLER), 3, 2).overlay!
    expect(o.enrolledPremium).toEqual([0, 0, 0, 0, 0, 0, 0, 24_000])
    expect(o.slcsp).toEqual([0, 0, 0, 0, 0, 0, 0, 24_000])
  })

  it('Medicare starts at 65 or at that person’s own stop, whichever is later', () => {
    // Sam is 65 in year 5, two years after he stops. Alex is 65 in year 8: past her stop in year 7, before one in year 13.
    expect(buildCandidateParams(inputWith(SMALLER), 3, 2).overlay!.medicareOnsetSimYear).toEqual([8, 5])
    expect(buildCandidateParams(inputWith({ ...SMALLER, years: 10 }), 3, 2).overlay!.medicareOnsetSimYear).toEqual([13, 5])
  })

  it('Medicare’s income for a working year follows that year’s pay: 120,000 together, then 20,000 + 10,000', () => {
    expect(buildCandidateParams(inputWith(SMALLER), 3, 2).overlay!.irmaaMagiOverride).toEqual([120_000, 120_000, 120_000, 30_000, 30_000, 30_000, 30_000])
    expect(buildCandidateParams(inputWith(SAME_JOB), 3, 2).overlay!.irmaaMagiOverride).toEqual([120_000, 120_000, 120_000, 85_000, 85_000, 85_000, 85_000])
  })

  it('a first stop today: the smaller job starts in year 0 and the main pay is never read', () => {
    const c = buildCandidateParams(inputWith(SMALLER), 0, 2)
    expect(validateParams(c)).toBeNull()
    expect(c.overlay!.irmaaMagiOverride).toEqual([30_000, 30_000, 30_000, 30_000])
    expect(depositYears(c)).toEqual([0, 0, 0])
  })

  it('no later stop: the candidate carries no key of it', () => {
    const c = buildCandidateParams(inputWith(), 3, 2)
    expect(c.people).toEqual([{ ...ALEX, retirementAge: 60 }, { ...SAM, retirementAge: 63 }])
    expect('laterPay' in c.people[0]!).toBe(false)
  })
})

describe('the years between, in the run', () => {
  it('each is checked on the one pay left: 20,000 − 1,530 of payroll − 60,000 is $41,530 short, drawn from savings', () => {
    // 20,000 of pay and 10,000 of investment income sit under the 32,200 deduction, so the pay owes no income tax.
    const years = new Map<number, WorkingYearCashLines>()
    const o = simulate(buildCandidateParams(inputWith(SMALLER), 3, 2), 7, { _workingYearProbe: { checkComposed: (t, _f, lines) => years.set(t, lines) } })
    if (o.indeterminate || o.infeasible) throw new Error(o.reason)
    expect([...years.keys()].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(years.get(2)!.pay).toBe(110_000)
    for (const t of [3, 4, 5, 6]) {
      const y = years.get(t)!
      expect(y.pay).toBe(20_000)
      expect(y.ownDeposits).toBe(0)
      expect(cents(y.taxOnOutsideIncome)).toBe(0)
      expect(cents(y.shortfall)).toBe(4_153_000)
    }
  })

  it('a death between the two stops ends the working years there: the survivor’s spending is drawn from that year', () => {
    const c = buildCandidateParams(inputWith(SMALLER), 3, 2)
    const { offsets, higherClaimOffset } = personOffsetsFor(c.people)
    const deaths = [5, H] // Alex dies at year 5, two years into the smaller job
    const schedule = earningsTestSchedule({ people: c.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H })
    const netAt = (t: number) => cashTermsForYear(t, c, offsets, deaths, higherClaimOffset, schedule).net
    expect(netAt(4)).toBe(0)
    expect(netAt(5)).toBe(45_000) // 0.75 × 60,000, with no pay and no Social Security
  })
})

describe('what is refused', () => {
  it.each<[string, LaterStop, RegExp]>([
    ['someone already retired', { ...SMALLER, personIndex: 1 }, /must be working today/],
    ['no extra years', { ...SMALLER, years: 0 }, /whole number of 1 or more/],
    ['part of a year', { ...SMALLER, years: 1.5 }, /whole number of 1 or more/],
    ['a job that pays nothing', { ...SMALLER, payReal: 0 }, /pays above \$0/],
    ['a pay that is not a number', { ...SMALLER, payReal: Number.NaN }, /pays above \$0/],
    ['a job that does not cover both', { ...SMALLER, coversBoth: false }, /does not cover both/],
  ])('%s', (_name, later, reason) => {
    expect(laterStopRefusal(later, [ALEX, { ...SAM, retirementAge: 60 }])).toMatch(reason)
  })

  it('the search answers with the reason, never a date', async () => {
    const out = await runDateSearch(inputWith({ ...SMALLER, coversBoth: false }), 7, { tier: 'provisional' })
    expect(out).toMatchObject({ kind: 'input-failure', reason: expect.stringMatching(/does not cover both/) as string })
  })

  it('the horizon must clear the last stop of the latest first stop, not the first stop alone', async () => {
    const short = (laterStop?: LaterStop): DateSearchInput => ({ ...inputWith(laterStop), params: { ...params, maxHorizonYears: DATE_OFFSET_WINDOW_TOP + 4 } })
    const out = await runDateSearch(short(SMALLER), 7, { tier: 'provisional' })
    expect(out).toMatchObject({ kind: 'input-failure', reason: expect.stringMatching(/must exceed the 14-year window top/) as string })
  })
})
