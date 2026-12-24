/**
 * The two marketplace prices a plan runs on (his sit-down's note 26): typed, or B9's own for the county he picks.
 *
 * The expected prices are worked by hand from the published figures, never through the code's own functions: CMS's 2027
 * list prints Mecklenburg County's benchmark at $489.79 for a 21-year-old and Pinellas County's at $534.67; the law prices a
 * year by the age on January 1 (45 CFR 147.102), and the federal age curve is 2.437 at 57 and 2.603 at 59; KFF's average benchmark in Pennsylvania is $648 at 40, where the curve is 1.278; KFF's national
 * average went from $624 in 2026 to $703 in 2027, the step a 2026 plan takes itself.
 */
import { describe, expect, it } from 'vitest'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import type { ScenarioDraft } from '@store/memoryModel'
import { asOfYear } from '@store/setupDraft'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildSpineParams, healthcarePriced, missingRequiredFacts } from '../intakeMap'
import { b9Prices, marketplaceAges, marketplaceFigures, marketplacePlaces, otherCoverPrice, overdueMarketplaceYear } from '../marketplaceFigures'

const MECKLENBURG = '37119'
/** A 57- and a 59-year-old on January 1, 2026: 489.79 × 2.437 and × 2.603. */
const AT_57 = 1_193.62
const AT_59 = 1_274.92
const TO_2026 = 624 / 703

/** A couple reaching 58 and 60 in 2026, in North Carolina, planning in 2026, both prices blank beside Mecklenburg County. */
const couple = (over: Partial<ScenarioDraft> = {}): ScenarioDraft => ({
  ...DEV_SEEDS.date,
  startCalendarYear: 2026,
  retirementState: 'NC',
  people: [{ ...DEV_SEEDS.date.people[0], currentAge: 58 }, { ...DEV_SEEDS.date.people[1]!, currentAge: 60 }],
  health: { ...DEV_SEEDS.date.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, marketplaceArea: MECKLENBURG },
  ...over,
})
const owed = (d: ScenarioDraft) => missingRequiredFacts(d).filter((f) => f.labelKey === 'enrolledPremiumLabel' || f.labelKey === 'slcspLabel').length

describe('marketplaceFigures: a typed price wins, and a blank one beside a picked county is B9’s', () => {
  it('prices both people from the county’s list, taken back to the plan’s year', () => {
    const f = marketplaceFigures(couple())
    expect(f.b9).toMatchObject({ county: 'Mecklenburg', coverageYear: 2027, covers: 2, takenBackTo: 2026 })
    expect(f.b9!.listBenchmarkMonthly).toBeCloseTo(AT_57 + AT_59, 2)
    expect(f.slcsp).toBeCloseTo((AT_57 + AT_59) * TO_2026, 2)
    expect(f.enrolled, 'no plan picked: the benchmark plan itself').toBeCloseTo((AT_57 + AT_59) * TO_2026, 2)
    expect(owed(couple())).toBe(0)
    expect(healthcarePriced(couple())).toBe(true)
  })

  it('leaves out whoever is 65, and prices nothing while an age is missing', () => {
    const [a, b] = couple().people
    expect(marketplaceFigures(couple({ people: [{ ...a, currentAge: 65 }, b!] })).b9).toMatchObject({ covers: 1, listBenchmarkMonthly: AT_59 })
    expect(marketplaceFigures(couple({ people: [{ ...a, currentAge: undefined }, b!] }))).toEqual({ enrolled: undefined, slcsp: undefined, b9: null })
  })

  it('a typed price stays his, and the other stays B9’s', () => {
    const d = couple()
    const f = marketplaceFigures({ ...d, health: { ...d.health, enrolledPremiumMonthlyToday: 1_500 } })
    expect(f.enrolled).toBe(1_500)
    expect(f.slcsp).toBeCloseTo((AT_57 + AT_59) * TO_2026, 2)
  })

  it('a county left behind by a move prices nothing: both are asked again, never read from the wrong state', () => {
    for (const retirementState of ['FL', 'PA', 'elsewhere', undefined] as const) {
      const d = couple({ retirementState })
      expect(b9Prices(d), String(retirementState)).toBeNull()
      expect(owed(d), String(retirementState)).toBe(2)
    }
  })

  it('Pennsylvania runs its own marketplace, so its place is the state’s average; elsewhere has none', () => {
    expect(marketplacePlaces('PA')).toEqual({ kind: 'average', state: 'PA' })
    expect(marketplacePlaces('elsewhere')).toBeNull()
    const d = couple({ retirementState: 'PA' })
    const b9 = b9Prices({ ...d, health: { marketplaceArea: 'PA' } })!
    expect(b9.county).toBeNull()
    expect(b9.listBenchmarkMonthly).toBeCloseTo((648 * (2.437 + 2.603)) / 1.278, 1)
  })

  it.each([
    // A couple reaching 63 and 61 in 2026, so 62 and 60 on January 1 (2.873 and 2.714). Then taken back to 2026 by 624 / 703.
    ['Pennsylvania’s average: 648 ÷ 1.278 at 21', 'PA', 'PA', 1_456.73 + 1_376.11],
    ['Mecklenburg, NC: $489.79 at 21', 'NC', MECKLENBURG, 1_407.17 + 1_329.29],
    ['Pinellas, FL: $534.67 at 21', 'FL', '12103', 1_536.11 + 1_451.09],
  ] as const)('by the age on January 1: %s', (_name, retirementState, marketplaceArea, list) => {
    const [a, b] = couple().people
    const f = marketplaceFigures(couple({ retirementState, people: [{ ...a, currentAge: 63 }, { ...b, currentAge: 61 }], health: { ...couple().health, marketplaceArea } }))
    expect(f.b9!.listBenchmarkMonthly).toBeCloseTo(list, 1)
    expect(f.slcsp).toBeCloseTo(list * TO_2026, 1)
  })

  it('someone 20 on January 1 is under the lists’ first age, and the year someone reaches 65 has no price', () => {
    const [a, b] = couple().people
    const ages = (x: number, y: number, preMedicareCoverByPerson?: ScenarioDraft['health']['preMedicareCoverByPerson']) =>
      marketplaceAges({ startCalendarYear: 2026, people: [{ ...a, currentAge: x }, { ...b, currentAge: y }], health: preMedicareCoverByPerson === undefined ? {} : { preMedicareCoverByPerson } })
    expect(ages(21, 60)).toBeNull()
    expect(ages(22, 60)).toEqual([21, 59])
    expect(ages(64, 65)).toEqual([63])
    // Only whoever will be on the marketplace, now or once COBRA runs out.
    expect(ages(20, 60, [{ kind: 'former-employer' }, { kind: 'cobra' }])).toEqual([59])
  })

  // The trap a stored price fell into: his half-typed setup moved to 2027 with a price taken back to 2026 in it.
  it('a setup carried over New Year reads the list’s own 2027 price, a year older, with nothing taken back', () => {
    const next = asOfYear(couple(), 2027)
    expect(next.people.map((p) => p.currentAge), '[test setup] a year older').toEqual([59, 61])
    const b9 = marketplaceFigures(next).b9!
    expect(b9.takenBackTo).toBeNull()
    // The curve at 58 and 60, their ages on January 1, 2027: 2.548 and 2.714.
    expect(b9.benchmarkMonthly).toBeCloseTo(1_247.98 + 1_329.29, 2)
  })

  it('that 2027 plan with one of them on a former employer’s plan: the list’s price is the other one’s alone, and the plan’s own price takes the year’s step', () => {
    const base = couple()
    const one = couple({ health: { ...base.health, preMedicareCoverByPerson: [{ kind: 'former-employer', premiumMonthlyToday: 420 }, { kind: 'marketplace' }] } })
    const next = asOfYear(one, 2027)
    expect(marketplaceFigures(next).b9).toMatchObject({ covers: 1, coverageYear: 2027, takenBackTo: null })
    // The other one reaches 61 in 2027, so 60 on January 1: 489.79 × 2.714.
    expect(marketplaceFigures(next).b9!.benchmarkMonthly).toBeCloseTo(1_329.29, 2)
    expect(otherCoverPrice(next, 0)).toBeCloseTo(420 / TO_2026, 9)
  })
})

describe('the run reads B9’s prices as it reads typed ones', () => {
  it('the same figures typed build the same run, byte for byte', () => {
    const retired = DEV_SEEDS.health
    const base: ScenarioDraft = { ...retired, retirementState: 'NC', health: { ...retired.health, enrolledPremiumMonthlyToday: undefined, slcspMonthlyToday: undefined, marketplaceArea: MECKLENBURG } }
    const { enrolled, slcsp } = marketplaceFigures(base)
    const built = buildSpineParams(base)
    expect(built?.overlay?.healthcareEnabled, '[test setup] the run prices health care').toBe(true)
    expect(built).toEqual(buildSpineParams({ ...base, health: { ...base.health, marketplaceArea: undefined, enrolledPremiumMonthlyToday: enrolled, slcspMonthlyToday: slcsp } }))
  })
})

describe('overdueMarketplaceYear: B9 says when its price list is out of date', () => {
  const day = (iso: string) => epochDayFromIsoDate(iso)
  it('speaks from 2027-12-01, only where the plan reads one of B9’s prices', () => {
    expect(overdueMarketplaceYear(couple(), day('2027-11-30'))).toBeNull()
    expect(overdueMarketplaceYear(couple(), day('2027-12-01'))).toBe(2027)
    const typed = couple({ health: { ...couple().health, enrolledPremiumMonthlyToday: 1_500, slcspMonthlyToday: 1_400 } })
    expect(overdueMarketplaceYear(typed, day('2027-12-01')), 'both typed: the list is not read').toBeNull()
    // Nobody will be on the marketplace, so nobody needs a price: a county left behind says nothing. COBRA ends there.
    const on = (kind: 'full-price' | 'cobra') => ({ ...couple(), health: { ...couple().health, preMedicareCoverByPerson: [{ kind, premiumMonthlyToday: 700 }, { kind: 'former-employer' as const, premiumMonthlyToday: 400 }] } })
    expect(overdueMarketplaceYear(on('full-price'), day('2027-12-01'))).toBeNull()
    expect(overdueMarketplaceYear(on('cobra'), day('2027-12-01'))).toBe(2027)
  })
})
