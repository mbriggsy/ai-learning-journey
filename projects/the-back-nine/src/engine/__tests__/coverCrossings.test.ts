/**
 * Health cover before 65 where it meets a birth month, a loss from past years and a health premiums stress (2026-12-24, the
 * night's landings). Each figure is worked by hand first (DND 012), from the law `coverBeforeMedicare.test.ts` names.
 *
 * The household: Alex, 58, works and brings home $52,000 after $20,000 into the 401(k). Sam, 64, has stopped, buys marketplace cover alone
 * ($1,200 a month, benchmark $1,100), earns $2,000 of interest outside the accounts, and files for Social Security this year,
 * 36 months early: $3,000 a month less 36 x 5/9% is $2,400. A June birthday is paid from July: 6 checks, $14,400. A blank month
 * pays 12: $28,800. The discount counts every check, taxed or not. 2026's share is 9.96% of income between $63,450 and $84,600
 * (300% and 400% of a couple's $21,150). Savings are Roth money, so paying a premium adds no income. Alex's cover after work is
 * a plan of their own at $700 a month, so the two marketplace prices are Sam's alone.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { cobraInYear } from '@engine/healthcareStreams'
import { marketplaceGrowthFactors } from '@engine/healthOverlay'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import { partYearsFor } from '@engine/turning65'
import type { SimulationParams } from '@shared/model'
import { buildDateInput, buildSpineParams, chargesMedicareOnceAnswered, missingRequiredFacts, stateTaxForRun } from '@intake/intakeMap'
import { applyStress, planFacts } from '@intake/stress'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'

const rowsOf = (p: SimulationParams) => {
  expect(validateParams(p)).toBeNull()
  const o = simulate({ ...p, paths: 1 }, 1, { namedFuture: steadyFuture(p), ledgerRows: true })
  if (o.indeterminate || o.infeasible) throw new Error(`[test] ${o.reason}`)
  return o.distribution.ledgerRows!
}

describe('the discount in a working year reads the checks that arrive and the loss taken off', () => {
  const solo = DEV_SEEDS.datesolo
  const claimYear = (birthMonth?: number, loss?: number) => {
    const [alex, sam] = solo.people
    const { birthMonth: _none, ...samNoMonth } = sam
    const draft: ScenarioDraft = {
      ...solo,
      retirementState: 'FL',
      people: [
        { ...alex, birthYear: 1968, currentAge: 58, earnedIncomeReal: 52_000 + 20_000 },
        { ...samNoMonth, birthYear: 1962, currentAge: 64, retirementAge: 63, pia: 36_000, socialSecurityClaimAge: 64, ...(birthMonth !== undefined ? { birthMonth } : {}) },
      ],
      enteredAccounts: solo.enteredAccounts.map((a) => ({ ...a, valueToday: a.kind === '401k' ? 0 : 1_100_000 })),
      health: {
        ...solo.health,
        enrolledPremiumMonthlyToday: 1_200,
        slcspMonthlyToday: 1_100,
        preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, { kind: 'marketplace' }],
        stoppedInvestmentIncome: 2_000,
        workingYearInvestmentByPerson: [0, 0],
        irmaaMagiSeed: [80_000, 80_000],
      },
      ...(loss !== undefined ? { lossCarryover: { amount: loss, year: solo.startCalendarYear } } : {}),
    }
    return rowsOf(buildCandidateParams(buildDateInput(draft)!, 4, 1))[0]!
  }

  it('by hand: income, and what Sam pays of $14,400 a year', () => {
    // $13,200 of benchmark less 9.96% of the income is the discount.
    const cases: ReadonlyArray<readonly [name: string, month: number | undefined, loss: number | undefined, checks: number, income: number, pays: number]> = [
      ['June', 6, undefined, 14_400, 68_400, 8_012.64],
      ['June, a loss from past years', 6, 24_000, 14_400, 65_400, 7_713.84],
      ['no month', undefined, undefined, 28_800, 82_800, 9_446.88],
      ['no month, a loss from past years', undefined, 24_000, 28_800, 79_800, 9_148.08],
    ]
    for (const [name, month, loss, checks, income, pays] of cases) {
      const row = claimYear(month, loss)
      expect(row.socialSecurity, name).toBeCloseTo(checks, 6)
      expect(row.acaIncome, name).toBeCloseTo(income, 6)
      expect(row.premiums.acaNet, name).toBeCloseTo(pays, 2)
      expect(row.premiumsByPerson.map((x) => [x.cover, Math.round(x.acaNet)]), `${name}: Alex's plan at work costs nothing here`).toEqual([['none', 0], ['marketplace', Math.round(pays)]])
    }
  })
})

describe('Health premiums on Stress Test, with cover outside the marketplace', () => {
  it('20% more: the former employer’s plan costs exactly 20% more each year, in the run as on the page', () => {
    const d = DEV_SEEDS.healthcobra
    const plan = buildSpineParams(d)!
    const stressed = applyStress(d, { id: 'health-premiums', size: 20 }, planFacts(plan, undefined))
    if (!stressed.ok) throw new Error('[test] refused')
    const before = rowsOf(plan)
    const after = rowsOf(stressed.editParams!(buildSpineParams(stressed.draft)!))
    const years = before.filter((r) => r.premiumsByPerson[1]!.cover === 'other')
    expect(years.length, '[non-vacuity] Sam holds a former employer’s plan').toBeGreaterThan(0)
    for (const r of years) expect(after[r.t]!.premiumsByPerson[1]!.acaNet, `year ${r.t}`).toBeCloseTo(r.premiumsByPerson[1]!.acaNet * 1.2, 6)
  })
})

describe('no savings, no other income and no marketplace price: a former employer’s plan is the only thing that opens the run', () => {
  // Alex, 67, is on Medicare; Sam, 62, has the old job's plan at $420 a month. Nobody needs a marketplace price.
  const { rothConversion: _roth, ...base } = DEV_SEEDS.health
  const { enrolledPremiumMonthlyToday: _plan, slcspMonthlyToday: _benchmark, ...health } = base.health
  const [alex, sam] = base.people
  const draft = (premiumMonthlyToday?: number): ScenarioDraft => ({
    ...base,
    retirementState: 'NC',
    people: [{ ...alex, birthYear: 1959, currentAge: 67 }, { ...sam, birthYear: 1964, currentAge: 62 }],
    enteredAccounts: [],
    incomeStreams: [],
    health: { ...health, irmaaMagiSeed: [80_000, 80_000], preMedicareCoverByPerson: [{ kind: 'marketplace' }, { kind: 'former-employer', ...(premiumMonthlyToday !== undefined ? { premiumMonthlyToday } : {}) }] },
  })

  it('the run charges the plan and Medicare and prices the state, and the Medicare card says so before the price is in', () => {
    expect(missingRequiredFacts(draft()), 'the plan’s price alone is owed').toEqual([{ labelKey: 'healthOtherPriceLabel', personIndex: 1 }])
    expect(chargesMedicareOnceAnswered(draft())).toBe(true)
    expect(missingRequiredFacts(draft(420))).toEqual([])
    const overlay = buildSpineParams(draft(420))!.overlay!
    expect(overlay.healthcareEnabled).toBe(true)
    expect([overlay.enrolledPremium![0], overlay.slcsp![0]]).toEqual([5_040, 0])
    expect(stateTaxForRun(draft(420))).toBe('NC')
  })
})

describe('the year someone turns 65 with cover off the marketplace: that plan for the months before the birthday, then Medicare', () => {
  // Alex, 64, stopped at 64 and was born in June: five months of 2027 before Medicare, seven on it. Every price typed for 2026 has
  // grown (703/624) / 1.0241 = 1.1000904 by 2027. Medicare in 2027 is $209.40 a month, over 1.0241. Money is all Roth, so the only
  // income is Alex's pension.
  const { rothConversion: _roth, ...base } = DEV_SEEDS.health
  const GROWN = 703 / 624 / 1.0241
  const PART_B = 209.4 / 1.0241
  const plan = (samAge: number, pension: number, health: Partial<ScenarioDraft['health']>): ScenarioDraft => {
    const [alex, sam] = base.people
    return {
      ...base,
      retirementState: 'FL',
      people: [
        { ...alex, birthYear: 1962, birthMonth: 6, currentAge: 64, retirementAge: 64, socialSecurityClaimAge: 70 },
        { ...sam, birthYear: 2026 - samAge, currentAge: samAge, retirementAge: samAge, socialSecurityClaimAge: 70 },
      ],
      medicareExtrasByPerson: [{ kind: 'none' }, { kind: 'none' }],
      enteredAccounts: [{ ...base.enteredAccounts[0]!, kind: 'roth-ira', valueToday: 2_000_000 }],
      incomeStreams: pension === 0 ? [] : [{ ownerIndex: 0, type: 'pension', annualRealToday: pension, startAge: 60, colaMode: 'real-flat', survivorPct: 1 }],
      health: { ...base.health, irmaaMagiSeed: [80_000, 80_000], ...health },
    }
  }
  const coversIn = (rows: ReturnType<typeof rowsOf>) => rows.slice(0, 3).map((r) => r.premiumsByPerson.map((p) => p.cover))

  it('COBRA into the June they turn 65: COBRA’s own price for five months, though the marketplace costs more, and no discount', () => {
    // COBRA is $950 a month, the marketplace $1,500. 2026: 12 x 950 = $11,400. 2027: the 18 months run to the end of June, so the five
    // before the birthday are all COBRA's: 5 x 950 x 1.1000904 = $5,225.43. Medicare: Sam's 12 months and Alex's 7.
    const d = plan(69, 0, { enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_500, preMedicareCoverByPerson: [{ kind: 'cobra', premiumMonthlyToday: 950 }, { kind: 'marketplace' }] })
    const rows = rowsOf(buildSpineParams(d)!)
    expect(rows[0]!.premiums.acaNet).toBeCloseTo(11_400, 6)
    expect(rows[1]!.premiums.acaNet).toBeCloseTo(5_225.43, 2)
    expect(rows[1]!.premiums.medicare).toBeCloseTo(19 * PART_B, 2)
    expect(rows[2]!.premiums.acaNet).toBe(0)
    expect(coversIn(rows)).toEqual([['other', 'medicare'], ['other-then-medicare', 'medicare'], ['medicare', 'medicare']])
    expect(rows[1]!.acaIncome, 'no discount to figure').toBeUndefined()
  })

  it('a former employer’s plan until June beside the other one’s marketplace cover: five months at its own price, and the discount is Sam’s alone, over all twelve', () => {
    // Alex's plan is $420 a month: 5 x 420 x 1.1000904 = $2,310.19. Sam reaches 60, then 61, so 59 and 60 on each January 1, the age a plan is
    // priced by (45 CFR 147.102): the curve's 2.603 and 2.714. Sam's own plan is $900 a month and the benchmark $800:
    // 12 x 900 x (2.714 / 2.603) x 1.1000904 = $12,387.62, and $11,011.22.
    // The income is $64,000: 302.9% of two people's $21,640, so their share is 10.22%, $6,540.80. The discount is 11,011.22 - 6,540.80 =
    // $4,470.42, and Sam pays $7,917.20. Medicare: Alex's 7 months.
    const d = plan(60, 64_000, { enrolledPremiumMonthlyToday: 900, slcspMonthlyToday: 800, preMedicareCoverByPerson: [{ kind: 'former-employer', premiumMonthlyToday: 420 }, { kind: 'marketplace' }] })
    const rows = rowsOf(buildSpineParams(d)!)
    const year = rows[1]!
    expect(year.acaIncome).toBeCloseTo(64_000, 6)
    expect(year.premiumsByPerson.map((p) => p.acaNet)).toEqual([expect.closeTo(5 * 420 * GROWN, 2), expect.closeTo(7_917.2, 1)])
    expect(year.premiums.acaNet).toBeCloseTo(10_227.39, 1)
    expect(year.premiums.medicare).toBeCloseTo(7 * PART_B, 2)
    expect(coversIn(rows)).toEqual([['other', 'marketplace'], ['other-then-medicare', 'marketplace'], ['medicare', 'marketplace']])
    // With the month blank Alex is on Medicare all year, and Sam pays the very same.
    const [alex, sam] = d.people
    const { birthMonth: _blank, ...noMonth } = alex
    const whole = rowsOf(buildSpineParams({ ...d, people: [noMonth, sam!] })!)[1]!
    expect(whole.premiumsByPerson.map((p) => p.acaNet)).toEqual([0, expect.closeTo(year.premiumsByPerson[1]!.acaNet, 6)])
    expect(whole.premiums.medicare).toBeCloseTo(12 * PART_B, 2)
  })

  it('another plan at full price until June: the months before the birthday at the 64 price, their age that January 1', () => {
    // $700 a month at 63 on January 1, 2026 (2.952). 2027, at 64 (3.000): 5 x 700 x 3.000 / 2.952 x 1.1000904 = $3,912.92.
    const d = plan(69, 0, { preMedicareCoverByPerson: [{ kind: 'full-price', premiumMonthlyToday: 700 }, { kind: 'marketplace' }] })
    const rows = rowsOf(buildSpineParams(d)!)
    expect(rows[0]!.premiums.acaNet).toBeCloseTo(8_400, 6)
    expect(rows[1]!.premiums.acaNet).toBeCloseTo(3_912.92, 2)
    expect(rows[1]!.premiums.medicare).toBeCloseTo(19 * PART_B, 2)
    expect(coversIn(rows)).toEqual([['other', 'medicare'], ['other-then-medicare', 'medicare'], ['medicare', 'medicare']])
  })

  it('COBRA’s second year, by the months someone needs of it: six are COBRA’s own, a seventh may be the marketplace’s, and so may any where the stop’s month isn’t known', () => {
    expect([5, 6, 7, 12].map((months) => cobraInYear(0, 1, true, months))).toEqual(['cobra', 'cobra', 'dearer', 'dearer'])
    expect([cobraInYear(0, 1, false, 5), cobraInYear(-1, 1, false, 5), cobraInYear(0, 2, true, 5)]).toEqual(['dearer', 'dearer', null])
  })

  it('the discount’s stretches hold whoever is on the marketplace alone; with everyone on it, they are the plain ones', () => {
    const people = [{ currentAge: 64, birthMonth: 6 }, { currentAge: 60 }]
    const parts = (marketplace: readonly number[]) => ({ marketplace, other: [] })
    expect(partYearsFor(people, undefined, undefined, [parts([0, 0]), parts([10, 12])])![1]!.stretches).toEqual([{ months: 12, share: 1 }])
    expect(partYearsFor(people, undefined, undefined, [parts([0, 0]), parts([0, 0])])![1]!.stretches).toEqual([])
    // Prices for the months held, by the age on January 1: 63 then 64 (2.952, 3.000), and 59 then 60 (2.603, 2.714). The year
    // of the birthday is 5 x 3 = 15 and 12 x 2.714 = 32.568.
    const both = partYearsFor(people, undefined, undefined, [parts([35.424, 15]), parts([31.236, 32.568])])![1]!.stretches
    expect(both.map((s) => s.months)).toEqual([5, 7])
    partYearsFor(people, undefined, undefined)![1]!.stretches.forEach((s, i) => expect(both[i]!.share).toBeCloseTo(s.share, 12))
  })
})

describe('a plan off the marketplace, and the person’s age', () => {
  // 45 CFR 147.102(a) prices every plan sold to one person or family by age, on healthcare.gov or not. COBRA and a former employer's
  // plan are the employer's group plan.
  const FULL = { kind: 'full-price', premiumMonthlyToday: 700 } as const
  const FORMER = { kind: 'former-employer', premiumMonthlyToday: 700 } as const
  const COBRA = { kind: 'cobra', premiumMonthlyToday: 950 } as const

  it('by hand: another plan at full price rises on CMS’s curve from the price typed, by the age on January 1', () => {
    // Alex reaches 60 this year: 59 on January 1, 2026, then 60 to 63 (2.603; 2.714, 2.810, 2.873, 2.952), and 65 in 2031. $700 a month
    // is $8,400. 2027: 8,400 x 2.714 / 2.603 x 1.1000904 = $9,634.81. A group plan at the same price takes no such step, so the two
    // stand apart by the curve alone, whatever premiums do in later years.
    const { rothConversion: _roth, ...base } = DEV_SEEDS.health
    const [alex, sam] = base.people
    const yearly = (mine: typeof FULL | typeof FORMER) =>
      buildSpineParams({
        ...base,
        people: [{ ...alex, birthYear: 1966, currentAge: 60, retirementAge: 60 }, { ...sam, birthYear: 1957, currentAge: 69, retirementAge: 69 }],
        health: { ...base.health, irmaaMagiSeed: [80_000, 80_000], preMedicareCoverByPerson: [mine, { kind: 'marketplace' }] },
      })!.overlay!.preMedicareCover![0]!.other
    const [full, group] = [yearly(FULL), yearly(FORMER)]
    expect(full[0]).toBeCloseTo(8_400, 9)
    expect(full[1]).toBeCloseTo(9_634.81, 2)
    const curve = [2.603, 2.714, 2.81, 2.873, 2.952]
    curve.forEach((factor, t) => expect(full[t]! / group[t]!, `${2026 + t}`).toBeCloseTo(factor / 2.603, 12))
    expect([full[5], group[5]], 'Medicare from the year they reach 65').toEqual([0, 0])
  })

  it('COBRA and a former employer’s plan hold to the byte: the price typed times premiums’ own growth, every year', () => {
    const d = DEV_SEEDS.date
    const input = buildDateInput({ ...d, health: { ...d.health, preMedicareCoverByPerson: [COBRA, FORMER] } })!
    const growth = marketplaceGrowthFactors(d.startCalendarYear, input.params.maxHorizonYears)
    d.people.forEach((p, i) => {
      const { other } = input.coverByPerson![i]!
      const price = [COBRA, FORMER][i]!.premiumMonthlyToday
      expect(other!.premium).toEqual(growth.map((g, t) => (p.currentAge! + t < 65 ? price * 12 * g : 0)))
    })
  })
})

describe('one on COBRA and one on the marketplace, each priced by their age on January 1', () => {
  it('by hand: COBRA alone in the year the job ended, the dearer marketplace price in the next, and then the marketplace', () => {
    // Alex reaches 62 this year and Sam 60, so 61 and 59 on January 1, 2026 (45 CFR 147.102): the curve's 2.810 + 2.603 = 5.413.
    // Both stopped this year. $2,000 a month today is for the two of them, COBRA is $950 a month, and savings are Roth money with no
    // other income, so there is no discount. 2026: COBRA is 12 x 950 = $11,400, and Sam's part is 24,000 x 2.603 / 5.413 = $11,541.10.
    // 2027, at 62 and 60 (2.873, 2.714), grown 703/624 / 1.0241 = 1.1000904: Alex's marketplace part is 24,000 x 2.873 / 5.413 x 1.1000904
    // = $14,013.20, dearer than COBRA's $12,541.03, so the part year takes it; Sam's is $13,237.7. In 2028 both are on the marketplace,
    // at 63 and 61: 2.952 to 2.810.
    const { rothConversion: _roth, ...base } = DEV_SEEDS.health
    const [alex, sam] = base.people
    const d: ScenarioDraft = {
      ...base,
      retirementState: 'FL',
      people: [
        { ...alex, birthYear: 1964, currentAge: 62, retirementAge: 62, socialSecurityClaimAge: 70 },
        { ...sam, birthYear: 1966, currentAge: 60, retirementAge: 60, socialSecurityClaimAge: 70 },
      ],
      medicareExtrasByPerson: [{ kind: 'none' }, { kind: 'none' }],
      enteredAccounts: [{ ...base.enteredAccounts[0]!, kind: 'roth-ira', valueToday: 2_000_000 }],
      incomeStreams: [],
      health: { ...base.health, enrolledPremiumMonthlyToday: 2_000, slcspMonthlyToday: 2_000, preMedicareCoverByPerson: [{ kind: 'cobra', premiumMonthlyToday: 950 }, { kind: 'marketplace' }] },
    }
    const rows = rowsOf(buildSpineParams(d)!)
    const pays = (t: number) => rows[t]!.premiumsByPerson.map((p) => p.acaNet)
    expect(pays(0)).toEqual([expect.closeTo(11_400, 6), expect.closeTo(11_541.1, 2)])
    expect(pays(1)).toEqual([expect.closeTo(14_013.2, 2), expect.closeTo(13_237.7, 1)])
    expect(pays(2)[0]! / pays(2)[1]!).toBeCloseTo(2.952 / 2.81, 9)
    expect(rows.slice(0, 3).map((r) => r.premiumsByPerson.map((p) => p.cover))).toEqual([['other', 'marketplace'], ['other', 'marketplace'], ['marketplace', 'marketplace']])
  })
})
