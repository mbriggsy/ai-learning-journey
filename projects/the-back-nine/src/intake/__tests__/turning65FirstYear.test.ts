/**
 * The plan's FIRST year where someone turns 65 in it (docs/plans/features/turning-65-first-year.md): the months before the birthday are
 * charged where B9 holds what they cost, and the year stays whole on Medicare, to the bit, where it does not.
 *
 * THE WITNESS: moving a plan changes no year's premium, so the moved plan's first year is the unmoved plan's second. THE HAND FIGURES are
 * worked from the printed sources, never from the code: 45 CFR 147.102's curve at the age on January 1 (59 is 2.603, 60 is 2.714, 61 is
 * 2.810, 63 is 2.952, 64 is 3.000), KFF's average benchmark ($624 in 2026, $703 in 2027), Medicare's 2027 Part B premium ($209.40 a month,
 * 91 FR 74570), and 42 U.S.C. 426(a): Medicare starts on the first of the birthday month.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { cpiGrowth } from '@engine/priceIndex'
import { overlayHouseholdFor, simulate, steadyFuture } from '@engine/simulate'
import type { SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { asOfYear } from '@store/setupDraft'
import { DEV_SEEDS } from '@ui/devSeeds'
import { movedToYear } from '@ui/planMove'
import { buildHealth, healthFormFrom, quotedPeople, withHealthForm, type HealthForm } from '@ui/screens/profile/drawers/goalsFields'
import { buildDateInput, buildSpineParams, firstYearCoverOf, firstYearSplitForRun, missingRequiredFacts } from '../intakeMap'
import { asks65, cardPrices, carriedPrices, enrolledUnder65, marketplaceFigures } from '../marketplaceFigures'
import { twoPartWorkingYearCost } from '../workingYearQuote'

type Covers = NonNullable<ScenarioDraft['health']['preMedicareCoverByPerson']>
const MARKET = { kind: 'marketplace' } as const
const STEP = 703 / 624

/** A seed's household at chosen ages in 2026, with birth months, and the look-back income a plan near 65 owes. */
const at = (d: ScenarioDraft, ages: readonly [number, number], months: readonly [number | undefined, number | undefined]): ScenarioDraft => {
  const one = (i: 0 | 1) => {
    const { birthMonth: _was, ...p } = d.people[i]!
    return { ...p, birthYear: 2026 - ages[i], currentAge: ages[i], ...(p.workStatus === 'retired' ? { retirementAge: Math.min(p.retirementAge ?? 58, ages[i]) } : {}), ...(months[i] !== undefined ? { birthMonth: months[i] } : {}) }
  }
  return seeded({ ...d, people: [one(0), one(1)] })
}
const seeded = (d: ScenarioDraft): ScenarioDraft => ({ ...d, health: { ...d.health, irmaaMagiSeed: [80_000, 80_000] } })
const moved = (d: ScenarioDraft, year = 2027): ScenarioDraft => seeded(movedToYear(d, year, 'drawer'))
const on = (d: ScenarioDraft, covers: Covers): ScenarioDraft => ({ ...d, health: { ...d.health, preMedicareCoverByPerson: covers } })

const HEALTH = DEV_SEEDS.health
const OCTOBER = at(HEALTH, [64, 60], [10, undefined])

const spine = (d: ScenarioDraft): SimulationParams => {
  const p = buildSpineParams(d)
  if (p === null) throw new Error(`[test setup] owes ${JSON.stringify(missingRequiredFacts(d))}`)
  return p
}
const candidate = (d: ScenarioDraft, stop: number): SimulationParams => buildCandidateParams(buildDateInput(d)!, stop, 1)
const monthsIn = (p: SimulationParams, t: number) => {
  const { config } = overlayHouseholdFor(p)
  const year = 'household' in config ? config.household.partYears?.[t] : undefined
  return year === undefined ? undefined : { before: year.marketplaceMonths, medicare: year.medicareMonths }
}
const firstRow = (p: SimulationParams) => {
  const o = simulate({ ...p, paths: 1 }, 7, { ledgerRows: true, namedFuture: steadyFuture(p) })
  if (o.indeterminate || o.infeasible) throw new Error(`unexpected refusal: ${o.reason}`)
  return o.distribution.ledgerRows![0]!
}

describe('a moved plan’s first year is the unmoved plan’s second', () => {
  const FORMER = { kind: 'former-employer', premiumMonthlyToday: 420 } as const
  const FULL = { kind: 'full-price', premiumMonthlyToday: 700 } as const
  it.each([
    ['64 and 60, the older born in October', OCTOBER, 2027],
    ['both 64, born in April and October', at(HEALTH, [64, 64], [4, 10]), 2027],
    ['63 and 60, moved two years', at(HEALTH, [63, 60], [10, undefined]), 2028],
    ['64 and 66: nobody is under 65 after the move', at(HEALTH, [64, 66], [10, undefined]), 2027],
    ['a former employer’s plan for the one turning 65', on(OCTOBER, [FORMER, MARKET]), 2027],
    ['a plan at full price for the one turning 65, beside someone of 66', on(at(HEALTH, [64, 66], [10, undefined]), [FULL, MARKET]), 2027],
    ['B9’s own county price', { ...OCTOBER, retirementState: 'NC', health: { irmaaMagiSeed: [80_000, 80_000], oopMedicalAnnual: OCTOBER.health.oopMedicalAnnual, marketplaceArea: '37119' } } as ScenarioDraft, 2027],
  ] as const)('%s', (name, plan, year) => {
    const gap = year - 2026
    const [before, after] = [spine(plan), spine(moved(plan, year))]
    expect(monthsIn(after, 0), 'the first year is split').toBeDefined()
    expect(monthsIn(after, 0)).toEqual(monthsIn(before, gap))
    const rise = cpiGrowth(2026, year, 0)
    for (const which of ['enrolledPremium', 'slcsp'] as const) {
      const [was, now] = [before.overlay![which]!, after.overlay![which]!]
      if (which === 'enrolledPremium') expect(now[0]).toBeGreaterThan(0)
      // B9's own price is read again off its list at the new ages, to the cent, so it matches to that.
      now.forEach((v, t) => (was[t + gap] === 0 ? expect(v).toBe(0) : expect(v / (was[t + gap]! * rise), `${name}, ${which}, ${year + t}`).toBeCloseTo(1, name.startsWith('B9') ? 4 : 12)))
    }
    expect(firstYearSplitForRun(moved(plan, year))).toBe('priced')
  })
})

describe('by hand', () => {
  it('October, with the other one 60 on January 1: nine months at 64 and twelve at 60, then three of Medicare', () => {
    // $1,600 a month was for 63 and 59 on January 1, 2026. 1,600 x 703/624 x (9 x 3.000 + 12 x 2.714) / 5.555 = $19,329.46.
    const p = spine(moved(OCTOBER))
    expect(OCTOBER.health.enrolledPremiumMonthlyToday, '[test setup]').toBe(1_600)
    expect(p.overlay!.enrolledPremium![0]).toBeCloseTo((1_600 * STEP * (9 * 3 + 12 * 2.714)) / (2.952 + 2.603), 6)
    expect(p.overlay!.enrolledPremium![0]).toBeCloseTo(19_329.46, 1)
    expect(monthsIn(p, 0)).toEqual({ before: [9, 12], medicare: [3, 0] })
    const row = firstRow(p)
    expect(row.premiums.medicare, '3 x $209.40').toBeCloseTo(628.2, 6)
    expect(row.premiumsByPerson.map((x) => x.cover)).toEqual(['marketplace-then-medicare', 'marketplace'])
    // Whole, as it was: the other one's twelve months alone, 1,600 x 703/624 x 12 x 2.714 / 5.555 = $10,568.08, and $2,512.80.
    const whole = firstRow(spine(moved(at(HEALTH, [64, 60], [undefined, undefined]))))
    expect(whole.premiums.medicare).toBeCloseTo(2_512.8, 6)
  })

  it('both turn 65, in April and October, with nobody under 65: three months and nine, at one price', () => {
    // $1,600 for two of 63, so $800 each; at 64, 800 x 703/624 x 3.000/2.952 = $915.94 a month. 12 person-months: $10,991.24.
    const p = spine(moved(at(HEALTH, [64, 64], [4, 10])))
    expect(p.overlay!.enrolledPremium![0]).toBeCloseTo((12 * 800 * STEP * 3) / 2.952, 6)
    expect(p.overlay!.enrolledPremium!.slice(1).every((x) => x === 0)).toBe(true)
    expect(monthsIn(p, 0)).toEqual({ before: [3, 9], medicare: [9, 3] })
    expect(firstRow(p).premiums.medicare, '12 x $209.40').toBeCloseTo(2_512.8, 6)
  })

  it('COBRA: its own price for the months before the birthday, where it is the dearer', () => {
    // 2,400 x 703/624 = $2,703.85 a month for nine months, $24,334.62, beside the other one's marketplace year.
    const p = spine(moved(on(OCTOBER, [{ kind: 'cobra', premiumMonthlyToday: 2_400 }, MARKET])))
    expect(p.overlay!.preMedicareCover![0]!.other[0]).toBeCloseTo(9 * 2_400 * STEP, 6)
    expect(p.overlay!.preMedicareCover![0]!.other[1]).toBe(0)
    expect(monthsIn(p, 0)!.medicare).toEqual([3, 0])
  })

  it('in North Carolina with a loss from past years: the discount and the state both read the income the loss left', () => {
    // They live on $70,000 of rent and a Roth IRA, so the rent is all their income. No gain meets the $8,000 loss: $3,000 comes off, $67,000.
    // The state, 2027: 67,000 − 25,500 = 41,500, at 3.49% $1,448.35. Without the loss 44,500, $1,553.05.
    // The discount: $67,000 is 3.10 times the 2026 poverty line for two ($21,640), so they pay 10.22% of it (Rev. Proc. 2026-26's top band)
    // over the benchmark, which is 14/16 of their plan: 19,329.46 ÷ 8 + 6,847.40 = $9,263.58. Without the loss $306.60 more.
    const { rothConversion: _roth, ...plan } = moved(OCTOBER)
    const rent = { ownerIndex: 0, type: 'rental', annualRealToday: 70_000, startAge: 50, colaMode: 'real-flat', survivorPct: 1 } as const
    const at = (loss: number) => {
      const d = {
        ...plan,
        retirementState: 'NC',
        enteredAccounts: plan.enteredAccounts.filter((a) => a.kind === 'roth-ira').map((a) => ({ ...a, valueToday: 1_500_000 })),
        incomeStreams: [rent],
        lossCarryover: { amount: loss, year: 2027 },
      } as ScenarioDraft
      const p = spine(d)
      expect(monthsIn(p, 0)).toEqual({ before: [9, 12], medicare: [3, 0] })
      const row = firstRow(p)
      return [row.taxParts!.agi, row.taxParts!.stateTax, row.premiums.acaNet, row.premiums.medicare].map((x) => Math.round(x * 100) / 100)
    }
    expect(at(8_000)).toEqual([67_000, 1_448.35, 9_263.58, 628.2])
    expect(at(0)).toEqual([70_000, 1_553.05, 9_570.18, 628.2])
  })

  it('covered by the plan at work: $0 for those months while the other works, their own price if the other stops now', () => {
    const base = at(DEV_SEEDS.datesolo, [60, 64], [undefined, 10])
    expect(base.people.map((p) => p.workStatus), '[test setup]').toEqual(['working', 'retired'])
    const plan = moved({ ...base, health: { ...base.health, employerPlanCoversRetiredMember: true } })
    expect(firstYearCoverOf(plan)![1]).toEqual({ priced: true, atWork: true })
    const later = candidate(plan, 2)
    expect(later.overlay!.enrolledPremium![0]).toBe(0)
    expect(later.overlay!.medicareMidFirstYear).toEqual([false, true])
    expect(monthsIn(later, 0)!.medicare).toEqual([0, 3])
    expect(firstRow(later).premiums.medicare, '3 x $209.40').toBeCloseTo(628.2, 6)
    const now = candidate(plan, 0)
    expect(now.overlay!.enrolledPremium![0]).toBeGreaterThan(0)
    expect(now.overlay!.medicareMidFirstYear).toEqual([false, true])
  })

  it('both working, moved into the year one turns 65: a bill on a year before the plan reads the income typed, one on 2027 the pay its tax reads', () => {
    // $150,000 and $100,000 of pay. $20,000 and $15,000 go into a 401(k) before tax, and $6,000 of premiums: 2027 counts $209,000
    // (42 U.S.C. 1395r(i)(4); 26 U.S.C. 402(e)(3), 125). They typed $250,000 for 2025 and 2026, and nothing comes off that.
    // THE JOINT LINES: CMS prints 2 x $112,000 for 2027's bill, on 2025; about 2.4% more a year puts 2028's near $230,000 and 2029's near
    // $235,000. $250,000 is over all three and under every second line (2 x $137,000 in 2026); $209,000 is under all three.
    // THE FIRST STEP in 2026 is $81.20 + $14.50 = $95.70 a month each, and the second $240.40; later years cost a little more.
    const alex = { ...DEV_SEEDS.date.people[0], birthYear: 1962, birthMonth: 10, currentAge: 64, earnedIncomeReal: 150_000 }
    const sam = { ...alex, name: 'Sam', sex: 'male', birthYear: 1964, birthMonth: undefined, currentAge: 62, earnedIncomeReal: 100_000 } as const
    const couple = (kind: '401k' | 'roth-401k', pretaxPremiumsByPerson: readonly number[]): ScenarioDraft => {
      const d: ScenarioDraft = {
        ...DEV_SEEDS.date,
        people: [alex, sam],
        enteredAccounts: [
          { id: 'a', ownerIndex: 0, kind, ticker: 'VTI', valueToday: 900_000, annualContribution: 20_000 },
          { id: 's', ownerIndex: 1, kind, ticker: 'VTI', valueToday: 900_000, annualContribution: 15_000 },
        ],
        health: { ...DEV_SEEDS.date.health, workingYearInvestmentByPerson: [0, 0] },
      }
      const m = movedToYear({ ...d, workingYearCost: { ...twoPartWorkingYearCost(d, 70_000, 9_000, 'year'), pretaxPremiumsByPerson } }, 2027, 'drawer')
      return { ...m, health: { ...m.health, irmaaMagiSeed: [250_000, 250_000] } }
    }
    const read = (d: ScenarioDraft, stop: number) => {
      const p = candidate(d, stop)
      const income: number[] = []
      const o = simulate({ ...p, paths: 1 }, 7, { ledgerRows: true, healthReadout: true, namedFuture: steadyFuture(p), _workingYearProbe: { irmaaMagiRecorded: (t, x) => (income[t] = x) } })
      if (o.indeterminate || o.infeasible) throw new Error(`unexpected refusal: ${o.reason}`)
      return { income, surcharge: o.distribution.ledgerRows!.map((r) => r.premiums.irmaaSurcharge) }
    }
    const [less, whole] = [couple('401k', [6_000, 0]), couple('roth-401k', [0, 0])]
    const step = (people: number, months: number) => [people * months * 95.7, people * months * 240.4] as const
    const isFirstStep = (x: number, [first, second]: readonly [number, number], what: string) => {
      expect(x, what).toBeGreaterThan(first)
      expect(x, what).toBeLessThan(second)
    }
    // Stop now: October to December on Medicare, on 2025. Stop in 2028: Alex's whole 2028, on 2026. Neither moves with what comes off.
    for (const d of [less, whole]) {
      isFirstStep(read(d, 0).surcharge[0]!, step(1, 3), 'the 2027 bill')
      isFirstStep(read(d, 1).surcharge[1]!, step(1, 12), 'the 2028 bill')
    }
    // 2029, both on Medicare, on 2027: worked whole whether they stop in 2028 or in 2029.
    for (const stop of [1, 2]) {
      expect(read(less, stop).income[0]).toBeCloseTo(209_000, 6)
      expect(read(less, stop).surcharge[2]).toBe(0)
      expect(read(whole, stop).income[0]).toBe(250_000)
      isFirstStep(read(whole, stop).surcharge[2]!, step(2, 12), 'the 2029 bill')
    }
  })
})

describe('never a missing price', () => {
  const HELD = moved(OCTOBER)
  const { marketplaceQuoteYear: _year, ...ownYear } = HELD.health
  /** The same plan as one begun in 2027, its price asked for everyone still under 65 at the end of it. */
  const BEGUN: ScenarioDraft = { ...HELD, health: ownYear }

  it('a price typed for the plan’s own year leaves the year whole, to the bit, and no new fact is owed', () => {
    const [{ birthMonth: _m, ...older }, younger] = BEGUN.people
    const blank: ScenarioDraft = { ...BEGUN, people: [older, younger!] }
    expect(spine(BEGUN).overlay).toStrictEqual(spine(blank).overlay)
    expect(monthsIn(spine(BEGUN), 0)).toBeUndefined()
    expect([firstYearSplitForRun(BEGUN), missingRequiredFacts(BEGUN)]).toEqual(['unpriced', []])
    // B9's own figure beside it is for the other one alone too.
    const beside: ScenarioDraft = { ...BEGUN, retirementState: 'NC', health: { ...ownYear, slcspMonthlyToday: undefined, marketplaceArea: '37119' } }
    expect(marketplaceFigures(beside).b9!.covers).toBe(1)
  })

  it('a blank month and January are today’s run, to the bit, and so is nobody 65', () => {
    const blank = spine(moved(at(HEALTH, [64, 60], [undefined, undefined])))
    expect(spine(moved(at(HEALTH, [64, 60], [1, undefined]))).overlay).toStrictEqual(blank.overlay)
    expect('medicareMidFirstYear' in blank.overlay!).toBe(false)
    expect('medicareMidFirstYear' in spine(moved(at(HEALTH, [62, 60], [10, 3]))).overlay!).toBe(false)
  })

  it('COBRA with no price, and both 65 with none, stay whole', () => {
    expect(firstYearCoverOf(on(HELD, [{ kind: 'cobra' }, MARKET]))).toBeUndefined()
    const none = moved(at(HEALTH, [64, 66], [10, undefined]))
    const { enrolledPremiumMonthlyToday: _e, slcspMonthlyToday: _s, marketplaceQuoteYear: _q, ...bare } = none.health
    const p = spine({ ...none, health: bare })
    expect(p.overlay!.healthcareEnabled).toBe(true)
    expect('enrolledPremium' in p.overlay!).toBe(false)
  })

  it('the one who stopped, on the plan at work, with no price held: split while the other works, whole if they stop now', () => {
    const base = moved(at(DEV_SEEDS.datesolo, [60, 64], [undefined, 10]))
    const { marketplaceQuoteYear: _q, ...h } = base.health
    const plan: ScenarioDraft = { ...base, health: { ...h, employerPlanCoversRetiredMember: true } }
    expect(firstYearCoverOf(plan)![1]).toEqual({ priced: false, atWork: true })
    expect(candidate(plan, 1).overlay!.medicareMidFirstYear).toEqual([false, true])
    expect('medicareMidFirstYear' in candidate(plan, 0).overlay!).toBe(false)
    // Never asked: B9 can't say who covers them, so the year stays whole while the other works.
    const unasked: ScenarioDraft = { ...plan, health: { ...plan.health, employerPlanCoversRetiredMember: undefined } }
    expect(firstYearCoverOf(unasked)).toBeUndefined()
  })

  it('cover of their own while the other works waits for the two facts their discount turns on', () => {
    const base = moved(at(DEV_SEEDS.datesolo, [60, 64], [undefined, 10]))
    const own = (h: Partial<ScenarioDraft['health']>) => firstYearCoverOf({ ...base, health: { ...base.health, employerPlanCoversRetiredMember: false, couldJoinPlanAtWork: undefined, stoppedInvestmentIncome: undefined, ...h } })?.[1]?.priced ?? false
    expect([own({}), own({ couldJoinPlanAtWork: false }), own({ couldJoinPlanAtWork: false, stoppedInvestmentIncome: 0 }), own({ couldJoinPlanAtWork: true })]).toEqual([false, false, true, true])
    const plan: ScenarioDraft = { ...base, health: { ...base.health, employerPlanCoversRetiredMember: false, couldJoinPlanAtWork: false, stoppedInvestmentIncome: 4_000 } }
    // Nine months of their own at 64, in a year the other still works.
    expect(candidate(plan, 3).overlay!.enrolledPremium![0]).toBeGreaterThan(0)
    expect(monthsIn(candidate(plan, 3), 0)!.before[1]).toBe(9)
    expect(buildDateInput(plan)!.stoppedInvestmentByPerson).toEqual([0, 4_000])
  })
})

describe('a new price after the move', () => {
  const held = moved(OCTOBER)
  const typed = (d: ScenarioDraft, change: Partial<HealthForm>): ScenarioDraft => {
    const seed = healthFormFrom(d)
    const built = buildHealth(d, seed, { ...seed, ...change })
    if (!built.ok) throw new Error('[test setup] refused')
    return built.draft
  }
  const both = typed(held, { enrolled: 2_000, slcsp: 1_900 })

  it('is asked for both, marked with the plan’s own year, and read as typed for them', () => {
    expect(quotedPeople(held, healthFormFrom(held))).toBe('0,1')
    expect(both.health).toMatchObject({ enrolledPremiumMonthlyToday: 2_000, slcspMonthlyToday: 1_900, marketplaceQuoteYear: 2027 })
    expect(marketplaceFigures(both)).toMatchObject({ enrolled: 2_000, slcsp: 1_900 })
    expect(carriedPrices(both)).toBeNull()
    // 64 and 60 on January 1, 2027: 2,000 x (9 x 3.000 + 12 x 2.714) / 5.714 = $20,849.84.
    expect(spine(both).overlay!.enrolledPremium![0]).toBeCloseTo((2_000 * (27 + 32.568)) / 5.714, 6)
    expect(monthsIn(spine(both), 0)!.medicare).toEqual([3, 0])
    // The drawer's own copy of the plan prices the same people.
    expect(marketplaceFigures(withHealthForm(held, { ...healthFormFrom(held), enrolled: 2_000 })).enrolled).toBe(2_000)
  })

  it('one of the two typed: the other stays at what the plan read, for the same two people', () => {
    const one = typed(held, { slcsp: 1_900 })
    expect(one.health.marketplaceQuoteYear).toBe(2027)
    expect(one.health.enrolledPremiumMonthlyToday).toBeCloseTo(marketplaceFigures(held).enrolled!, 2)
    expect(quotedPeople(one, healthFormFrom(one))).toBe('0,1')
  })

  it('moved again, the price is the other one’s alone: the same as the plan’s own second year, and no figure is quoted as his', () => {
    const next = movedToYear(both, 2028, 'drawer')
    // 2,000 x 2.714/5.714 at 60, then a year on the curve to 61 (2.810).
    const other = (2_000 * 2.714) / 5.714
    expect(next.health.marketplaceQuoteYear).toBe(2027)
    expect(next.health.enrolledPremiumMonthlyToday).toBeCloseTo(other, 9)
    expect(carriedPrices(next)).toMatchObject({ from: 2027, part: true })
    const [then, now] = [spine(both).overlay!.enrolledPremium![1]! * cpiGrowth(2027, 2028, 0), spine(seeded(next)).overlay!.enrolledPremium![0]!]
    expect(now / then).toBeCloseTo(1, 12)
    expect(asOfYear(both, 2028).health.enrolledPremiumMonthlyToday, 'why the one mover takes their part out first').toBe(2_000)
  })

  it('a birth month taken out after: the year is whole again, and the other one still pays their own part', () => {
    const [{ birthMonth: _m, ...older }, younger] = both.people
    const blank: ScenarioDraft = { ...both, people: [older, younger!] }
    expect(asks65(blank), 'the prices in the plan are still for two').toBe(true)
    expect(marketplaceFigures(blank).enrolled).toBeCloseTo((2_000 * 2.714) / 5.714, 9)
    expect(monthsIn(spine(blank), 0)).toBeUndefined()
    expect(cardPrices(blank), 'his card keeps the figures he entered').toEqual({ enrolled: 2_000, slcsp: 1_900 })
    expect(enrolledUnder65(both), 'what is left to charge once work ends in a later year').toBeCloseTo((2_000 * 2.714) / 5.714, 9)
  })

  it('with the month blank from the start the drawer asks for the other alone, and writes no year', () => {
    const blank = moved(at(HEALTH, [64, 60], [undefined, undefined]))
    expect(quotedPeople(blank, healthFormFrom(blank))).toBe('1')
    expect('marketplaceQuoteYear' in typed(blank, { enrolled: 900, slcsp: 850 }).health).toBe(false)
  })

  it('a former employer’s plan changed for the marketplace in the same save as the new quote: the quote is for both', () => {
    const plan = moved(on(OCTOBER, [{ kind: 'former-employer', premiumMonthlyToday: 420 }, MARKET]))
    const changed = typed(plan, { covers: [{ kind: 'marketplace', price: undefined }, { kind: 'marketplace', price: undefined }], enrolled: 2_000, slcsp: 1_900 })
    expect(changed.health.marketplaceQuoteYear).toBe(2027)
    expect(spine(changed).overlay!.enrolledPremium![0]).toBeCloseTo((2_000 * (27 + 32.568)) / 5.714, 6)
  })
})
