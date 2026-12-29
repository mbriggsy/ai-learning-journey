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
import { cashTermsForYear, personOffsetsFor, simulate, steadyFuture, validateParams } from '@engine/simulate'
import { sampleDeathYearOffset } from '@engine/longevity'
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
const NO_COVER: LaterStop = { ...SMALLER, coversBoth: false }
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

describe('changes of pay beside the tested stop (the pay-steps build)', () => {
  // Alex: $90,000 from 2028 (year 2, age 59), $50,000 from 2031 (year 5, age 62). Her $10,000 of investment income rides on each.
  const paySteps = [{ fromAge: 59, payReal: 90_000 }, { fromAge: 62, payReal: 50_000 }]
  const withSteps = (laterStop?: LaterStop): DateSearchInput => ({ ...inputWith(laterStop), params: { ...params, people: [{ ...ALEX, paySteps }, SAM] } })
  const at = (stop: number, laterStop?: LaterStop) => buildCandidateParams(withSteps(laterStop), stop, 2)

  it('a stop before the first change builds the run a plan with none does; a later stop reads the later year’s pay', () => {
    for (const stop of [0, 1, 2]) expect(at(stop)).toStrictEqual(buildCandidateParams(inputWith(), stop, 2))
    expect(at(3).people[0]!.paySteps).toEqual([paySteps[0]])
    expect(at(6).people[0]!.paySteps).toEqual(paySteps)
    for (const stop of [0, 3, 6]) expect(validateParams(at(stop))).toBeNull()
  })

  it('Medicare’s income follows each year’s pay: 120,000 together, 135,000 from 2028, 95,000 from 2031', () => {
    expect(at(7).overlay!.irmaaMagiOverride).toEqual([120_000, 120_000, 135_000, 135_000, 135_000, 95_000, 95_000])
  })

  it('the same job after the first stop keeps its changes to her own stop; a smaller job takes their place from the first', () => {
    // First stop in year 3, her own in year 7: Sam's 35,000 ends in year 3.
    expect(at(3, SAME_JOB).overlay!.irmaaMagiOverride).toEqual([120_000, 120_000, 135_000, 100_000, 100_000, 60_000, 60_000])
    expect(at(3, SMALLER).overlay!.irmaaMagiOverride).toEqual([120_000, 120_000, 135_000, 30_000, 30_000, 30_000, 30_000])
    expect(at(3, SMALLER).people[0]!.paySteps).toEqual([paySteps[0]])
    expect(validateParams(at(3, SMALLER))).toBeNull()
  })
})

describe('the years between, in the run', () => {
  it('each is checked on the one pay left: 20,000 − 1,530 of payroll − 60,000 is $41,530 short, drawn from savings', () => {
    // 20,000 of pay and 10,000 of investment income sit under the joint deduction in 2029 to 2032 (2027's printed 33,200 ÷
    // 1.0241, less 0.28 % a year: 32,237 down to 31,967), so the pay owes no income tax.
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
    const schedule = earningsTestSchedule({ people: c.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: H, priceShift: 0, startCalendarYear: 2026, pretaxPremium: undefined })
    const netAt = (t: number) => cashTermsForYear(t, c, offsets, deaths, higherClaimOffset, schedule).net
    expect(netAt(4)).toBe(0)
    expect(netAt(5)).toBe(45_000) // 0.75 × 60,000, with no pay and no Social Security
  })
})

describe('a later job with no cover for both (U6)', () => {
  it('marketplace cover and Medicare start at the first stop; pay, deposits and Medicare’s income do not move', () => {
    const c = buildCandidateParams(inputWith(NO_COVER), 3, 2)
    const covered = buildCandidateParams(inputWith(SMALLER), 3, 2)
    expect(c.overlay!.enrolledPremium).toEqual([0, 0, 0, 24_000, 24_000, 24_000, 24_000, 24_000])
    expect(c.overlay!.slcsp).toEqual(c.overlay!.enrolledPremium)
    const far = { ...NO_COVER, years: 10 }
    expect(buildCandidateParams(inputWith(far), 3, 2).overlay!.medicareOnsetSimYear).toEqual([8, 5]) // her 65th, not her stop in 13
    expect(c.people).toEqual(covered.people)
    expect(c.overlay!.accumulation).toEqual(covered.overlay!.accumulation)
    expect(c.overlay!.irmaaMagiOverride).toEqual(covered.overlay!.irmaaMagiOverride)
    expect(validateParams(c)).toBeNull()
  })

  /** Year by year with the first stop today, in the steady market: 2026, at that year's own lines. */
  const rowsAt = (later: LaterStop, edit: (i: DateSearchInput) => DateSearchInput = (i) => i, lifespans?: readonly [number, number]) => {
    const built = { ...buildCandidateParams(edit(inputWith(later)), 0, 1), paths: 1 }
    const p: SimulationParams = lifespans === undefined ? built : { ...built, longevityMode: 'sampled' }
    const out = simulate(p, 7, { namedFuture: { ...steadyFuture(p), ...(lifespans !== undefined ? { longevityU: lifespans } : {}) }, ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(out.reason)
    return out.distribution.ledgerRows!
  }
  // All the savings in Roth: no draw is income, so the year's income is the pay and the investment income alone.
  const allRoth = (i: DateSearchInput): DateSearchInput => ({ ...i, params: { ...i.params, overlay: { ...i.params.overlay!, buckets: { taxable: 0, pretax: 0, roth: 1_000_000 }, pretaxByPerson: [0, 0] } } })

  // Form 8962 by hand: the 2025 poverty line for two is $21,150, and Rev. Proc. 2025-25 gives 6.60% at 200% of it and 9.96%
  // from 300% to 400%. The benchmark is the plan's own price, $24,000, so what is left to pay is the household's own part.
  it.each<[string, LaterStop, readonly [number, number], number, number]>([
    ['200% of the line: $32,300 of pay and $10,000 of investment income', { ...NO_COVER, payReal: 32_300 }, [10_000, 0], 42_300, 2_791.8],
    ['the same income, all of it pay', { ...NO_COVER, payReal: 42_300 }, [0, 0], 42_300, 2_791.8],
    ['the 400% limit to the dollar', { ...NO_COVER, payReal: 74_600 }, [10_000, 0], 84_600, 8_426.16],
    ['a dollar past the limit', { ...NO_COVER, payReal: 74_601 }, [10_000, 0], 84_601, 24_000],
    ['the same job, still saving: her $8,000 pre-tax deposit is out of the income', { personIndex: 0, years: 4, coversBoth: false }, [10_000, 0], 77_000, 7_669.2],
  ])('%s', (_name, later, investment, income, premium) => {
    const r = rowsAt(later, (i) => ({ ...allRoth(i), workingYearInvestmentByPerson: investment, workingYearIrmaaMagiByPerson: [75_000 + investment[0], 35_000] }))[0]!
    expect(cents(r.acaIncome!)).toBe(cents(income))
    expect(cents(r.premiums.acaNet)).toBe(cents(premium))
    // Savings pay the year's shortfall and the premium, and nothing else is drawn.
    expect(cents(r.draw.roth)).toBe(cents(r.workingYear!.shortfall + premium + r.taxPaid))
    expect(cents(r.taxPaid)).toBe(0)
  })

  // The 59½ hold (U7): every dollar is Alex's Roth, she is 57, and the year's one bill is the $7,669.20 premium worked out above.
  describe('with retirement accounts shut, pay covers a bill the open accounts cannot', () => {
    const SAME: LaterStop = { personIndex: 0, years: 4, coversBoth: false }
    const year0 = (hold: boolean, cost: number, o: { taxable?: number; saved?: number } = {}) =>
      rowsAt(SAME, (i) => {
        const all = allRoth(i)
        const buckets = { taxable: o.taxable ?? 0, pretax: 0, roth: 1_000_000 - (o.taxable ?? 0) }
        const overlay = { ...all.params.overlay!, buckets, ...(o.taxable !== undefined ? { initialTaxableBasis: o.taxable } : {}), ...(hold ? { retirementHold: { rothOwners: [true, false] } } : {}) }
        return { ...all, workingYearCostReal: cost, ...(o.saved !== undefined ? { workingYearLeftOverSavedReal: o.saved } : {}), params: { ...all.params, overlay } }
      })[0]!

    it('enough left over: the year stands, nothing is drawn, and the bill leaves the money not kept', () => {
      const [r, open] = [year0(true, 40_000), year0(false, 40_000)]
      expect([r.ranOut, r.draw, cents(r.workingYear!.paidFromLeftOver!)]).toEqual([false, { taxable: 0, pretax: 0, roth: 0 }, 766_920])
      expect(cents(open.draw.roth), 'without the hold the Roth pays it, as before').toBe(766_920)
      expect(open.workingYear!.paidFromLeftOver).toBeUndefined()
      expect(r.workingYear!.leftOver).toBe(open.workingYear!.leftOver)
      expect(Math.abs(open.incomeNotKept! - r.incomeNotKept! - 7_669.2)).toBeLessThan(1)
    })

    it('too little left over: the year needs shut money, so it has run out', () => {
      const r = year0(true, 52_000)
      expect(r.workingYear!.leftOver).toBeGreaterThan(0)
      expect(r.workingYear!.leftOver).toBeLessThan(7_669.2)
      expect([r.ranOut, r.heldAtRunOut, r.workingYear!.paidFromLeftOver]).toEqual([true, 1_000_000, undefined])
    })

    it('open money pays first, and what pay covers is not saved too', () => {
      const r = year0(true, 40_000, { taxable: 3_000 })
      expect(cents(r.draw.taxable)).toBe(300_000)
      expect(cents(r.workingYear!.paidFromLeftOver!)).toBe(cents(r.premiums.acaNet + r.taxPaid - 3_000))
      const [held, open] = [year0(true, 40_000, { saved: 50_000 }), year0(false, 40_000, { saved: 50_000 })]
      expect(open.leftOverCredit).toBeGreaterThan(7_669.2)
      expect(cents(held.leftOverCredit)).toBe(cents(open.leftOverCredit - 7_669.2))
    })
  })

  it('a pre-tax draw that pays the premium is income too: the year settles where the form and the draw agree', () => {
    const pretax = (i: DateSearchInput): DateSearchInput => ({ ...i, params: { ...i.params, overlay: { ...i.params.overlay!, buckets: { taxable: 0, pretax: 1_000_000, roth: 0 } } } })
    const atCost = (workingYearCostReal: number) => rowsAt(NO_COVER, (i) => ({ ...pretax(i), workingYearCostReal }))[0]!
    const [under, past] = [atCost(50_000), atCost(60_000)]
    for (const r of [under, past]) {
      expect(cents(r.acaIncome!)).toBe(cents(30_000 + r.draw.pretax))
      expect(cents(r.draw.pretax)).toBe(cents(r.workingYear!.shortfall + r.premiums.acaNet + r.taxPaid))
    }
    // Over 300% of the line and under 400%, so 9.96% of the whole income is the household's part.
    expect([under.acaIncome! / 21_150 > 3, under.acaIncome! <= 84_600]).toEqual([true, true])
    expect(cents(under.premiums.acaNet)).toBe(cents(0.0996 * under.acaIncome!))
    // $10,000 more of need, drawn pre-tax, carries the year past the limit: the whole premium.
    expect([past.acaIncome! > 84_600, past.premiums.acaNet]).toEqual([true, 24_000])
  })

  it('a death between the two stops: the year after it has no pay in its income, and one person’s lines', () => {
    // Alex is 62 and dies in year 4, at 66; Sam, 57, buys cover until year 8.
    const [older, younger] = [{ ...ALEX, currentAge: 62, birthYear: 1964, retirementAge: 63 }, { ...SAM, currentAge: 57, birthYear: 1969, retirementAge: 58 }]
    const score = Array.from({ length: 999 }, (_, k) => (k + 1) / 1_000).find((u) => sampleDeathYearOffset(older, u) === 4)!
    const rows = rowsAt({ ...NO_COVER, years: 5, payReal: 42_300 }, (i) => ({ ...allRoth(i), workingYearInvestmentByPerson: [0, 0], params: { ...allRoth(i).params, people: [older, younger] } }), [score, 0.5])
    expect([rows[3]!.alive, rows[4]!.alive]).toEqual([[true, true], [false, true]])
    expect([rows[3]!.workingYear !== undefined, cents(rows[3]!.acaIncome!)]).toEqual([true, 4_230_000])
    expect([rows[4]!.workingYear, rows[4]!.acaIncome]).toEqual([undefined, 0])
    expect(rows[4]!.premiums.acaNet, 'no income reads as under the poverty line: the full premium').toBe(24_000)
  })

  it('a run that leaves out the investment income is still refused, never read as $0', () => {
    const c = buildCandidateParams(inputWith(NO_COVER), 3, 2)
    const { workingYearInvestmentByPerson: _gone, ...accumulation } = c.overlay!.accumulation!
    expect(validateParams({ ...c, overlay: { ...c.overlay!, accumulation } })).toMatch(/BRIDGE year/)
  })
})

describe('what is refused', () => {
  it.each<[string, LaterStop, RegExp]>([
    ['someone already retired', { ...SMALLER, personIndex: 1 }, /must be working today/],
    ['no extra years', { ...SMALLER, years: 0 }, /whole number of 1 or more/],
    ['part of a year', { ...SMALLER, years: 1.5 }, /whole number of 1 or more/],
    ['a job that pays nothing', { ...SMALLER, payReal: 0 }, /pays above \$0/],
    ['a pay that is not a number', { ...SMALLER, payReal: Number.NaN }, /pays above \$0/],
  ])('%s', (_name, later, reason) => {
    expect(laterStopRefusal(later, [ALEX, { ...SAM, retirementAge: 60 }])).toMatch(reason)
  })

  it('the search answers with the reason, never a date', async () => {
    const out = await runDateSearch(inputWith({ ...SMALLER, years: 0 }), 7, { tier: 'provisional' })
    expect(out).toMatchObject({ kind: 'input-failure', reason: expect.stringMatching(/whole number of 1 or more/) as string })
  })

  it('the horizon must clear the last stop of the latest first stop, not the first stop alone', async () => {
    const short = (laterStop?: LaterStop): DateSearchInput => ({ ...inputWith(laterStop), params: { ...params, maxHorizonYears: DATE_OFFSET_WINDOW_TOP + 4 } })
    const out = await runDateSearch(short(SMALLER), 7, { tier: 'provisional' })
    expect(out).toMatchObject({ kind: 'input-failure', reason: expect.stringMatching(/must exceed the 14-year window top/) as string })
  })
})
