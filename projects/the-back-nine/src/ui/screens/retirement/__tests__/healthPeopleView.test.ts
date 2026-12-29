/**
 * Retirement → Health Care → Each of you: a bar only where the engine priced a premium for that person (never a $0 for cover
 * through work, or a year after a death), the two gates read per person, one dollar scale for the two people, and every place
 * the figures do not add up said in words. In the steady market they do add up.
 */
import { describe, expect, it } from 'vitest'
import type { HealthPersonBand, HealthPersonReadout, HealthPersonYear, LedgerYearRow, PersonPremiums } from '@shared/model'
import { copy, slots } from '../../../copy'
import type { TablePerson } from '../../../workbench/tableRun'
import { turning65Line } from '../../../turning65Words'
import { coverOf, peopleFromReadout, peopleFromRows, type HealthPeopleContext } from '../healthPeopleView'

const who = (label: string, currentAge: number): TablePerson => ({ label, mid: label, possessive: `${label}’s`, pronoun: `${label}’s`, you: false, currentAge, lastAge: 95 })
const ctx = (over: Partial<HealthPeopleContext> = {}): HealthPeopleContext => ({ people: [who('Alex', 63), who('Sam', 60)], startCalendarYear: 2026, calendarAxis: false, ...over })

const year = (t: number, premiumP50: number, over: Partial<HealthPersonYear> = {}): HealthPersonYear => ({
  yearsFromNow: t + 1, premiumP50, livingFraction: 1, payingFraction: 1, marketplaceFraction: 1, medicareFraction: 0, ...over,
})
const band = (id: HealthPersonBand['band'], premiumP50: number, reachedFraction = 1, coveredFraction = reachedFraction): HealthPersonBand => ({ band: id, premiumP50, reachedFraction, coveredFraction })
const medicare = { marketplaceFraction: 0, medicareFraction: 1 }
const alex: HealthPersonReadout = {
  lifetimeP50: 150_000,
  years: [year(0, 9_000), year(1, 9_500), year(2, 5_000, medicare), year(3, 5_200, { livingFraction: 0.5, payingFraction: 0.5, marketplaceFraction: 0, medicareFraction: 0.5 }), year(4, 5_300, { livingFraction: 0.6, payingFraction: 0.49, marketplaceFraction: 0, medicareFraction: 0.49 })],
  bands: [band('before-65', 18_500), band('65-79', 90_000, 0.97), band('80-on', 70_000, 0.4)],
}
const sam: HealthPersonReadout = {
  lifetimeP50: 210_000,
  years: [year(0, 0, { marketplaceFraction: 0 }), year(1, 0, { marketplaceFraction: 0 }), year(2, 8_000), year(3, 8_400), year(4, 8_800)],
  bands: [band('before-65', 24_000), band('65-79', 95_000), band('80-on', 88_000, 0.7)],
}
const across = (over: Partial<HealthPeopleContext> = {}, runOut = false) => peopleFromReadout([alex, sam], ctx(over), runOut)!

describe('across the futures', () => {
  it('each person in the plan’s order, with their own lifetime figure', () => {
    expect(across().people.map((p) => [p.name, p.lifetime!.figure, p.lifetime!.line])).toEqual([
      ['Alex', '~$150,000', 'in health premiums over Alex’s lifetime, in the middle future'],
      ['Sam', '~$210,000', 'in health premiums over Sam’s lifetime, in the middle future'],
    ])
  })

  it('a year draws while at least half of the futures have that person alive and paying, each person by their own', () => {
    const [a, s] = across().people
    expect(a!.years.map((y) => [y.age, y.year, y.value])).toEqual([[63, 2026, 9_000], [64, 2027, 9_500], [65, 2028, 5_000], [66, 2029, 5_200]])
    expect(s!.years.map((y) => y.age)).toEqual([62, 63, 64])
  })

  it('a year most futures priced nothing for a person in has no bar, and the page says which years, never that B9 priced none', () => {
    // A few futures lose the worker early, and there Sam buys cover (`earlyDeathMeets.test.ts`).
    const v = across({ workEnds: 2028 })
    expect(v.people[1]!.lines).toEqual(['From 2026 to 2027, most futures add no health premium for Sam. So those years have no bar.'])
    expect(v.people[0]!.lines).toEqual([slots.healthPersonBandThin('Alex', 80)])
    expect(v.lines).toContain(copy.healthCoverThroughWork)
    // With nobody working, the page does not blame work for it.
    expect(across().lines).not.toContain(copy.healthCoverThroughWork)
  })

  it('a plan that isn’t marketplace cover has a bar of its own words, and the page says whose price each bar is', () => {
    const former = peopleFromReadout([alex, { ...sam, years: [year(0, 5_000, { marketplaceFraction: 0, otherFraction: 1 }), ...sam.years.slice(1)] }], ctx(), false)!
    expect(former.people[1]!.years[0]!.point).toBe(slots.healthPersonYearPoint('Sam’s age', 60, 2026, 'other', '5,000', false))
    expect(former.lines).toContain(copy.healthPeopleOtherCover)
    expect(across().lines).not.toContain(copy.healthPeopleOtherCover)
  })

  it('the year they turn 65 on another plan than the marketplace’s: one bar for both, and the months are never called marketplace cover', () => {
    expect(coverOf(year(5, 4_000, { marketplaceFraction: 0, otherFraction: 1, medicareFraction: 1 }))).toBe('other-then-medicare')
    expect(coverOf(year(5, 4_000, { marketplaceFraction: 1, medicareFraction: 1 }))).toBe('marketplace-then-medicare')
    // A few futures alone buy cover that year: the plan at work still covers the rest.
    expect(coverOf(year(5, 500, { marketplaceFraction: 0.03, medicareFraction: 1 }))).toBe('medicare')
    const sixty = { mid: 'Sam', currentAge: 60, birthMonth: 6 }
    expect(turning65Line(sixty, 5, 'other-then-medicare', 2031)).toBe('In 2031, B9 counts 5 months of cover before Medicare for Sam, then 7 months of Medicare.')
    expect(turning65Line(sixty, 5, 'marketplace-then-medicare', 2031)).toBe('In 2031, B9 counts 5 months of marketplace cover for Sam, then 7 months of Medicare.')
  })

  it('a year the discount covers whole is a real $0, and keeps its place', () => {
    const free = peopleFromReadout([{ ...alex, years: [year(0, 0)] }, sam], ctx(), false)!
    expect(free.people[0]!.years.map((y) => y.value)).toEqual([0])
    expect(free.people[0]!.lines.some((l) => l.includes('no health premium'))).toBe(false)
  })

  it('a band draws where half of the futures reach it, and a band with nothing priced is left out', () => {
    expect(across().people.map((p) => p.bands.map((b) => [b.name, b.mark]))).toEqual([
      [['Before 65', '~$19,000'], ['65 to 79', '~$90,000']],
      [['Before 65', '~$24,000'], ['65 to 79', '~$95,000'], ['80 and later', '~$88,000']],
    ])
    const covered = peopleFromReadout([alex, { ...sam, bands: [band('before-65', 0, 1, 0), band('65-79', 95_000)] }], ctx(), false)!
    expect(covered.people[1]!.bands.map((b) => b.id)).toEqual(['65-79'])
  })

  it('one dollar scale for the two people in each pair of charts, and one span of years', () => {
    const v = across()
    expect(v.bandLattice.ceiling).toBeGreaterThanOrEqual(95_000)
    expect(v.yearLattice.ceiling).toBeGreaterThanOrEqual(9_500)
    expect(v.people.map((p) => p.ages)).toEqual([{ first: 63, last: 67 }, { first: 60, last: 64 }])
    const years = across({ calendarAxis: true })
    expect(years.people.map((p) => [p.ages.first + p.axisOffset, p.axisTitle, p.yearsTitle])).toEqual([[2026, copy.chartAxisYear, 'Each year'], [2026, copy.chartAxisYear, 'Each year']])
  })

  it('says each way the figures do not add up, how the premiums are split, and where the money runs out', () => {
    const { lines } = across({}, true)
    for (const l of [copy.healthPeopleOwnMiddle, copy.healthPeopleBandsOwn, copy.healthPeopleHalf, copy.healthLifetimeStopsAtRunOut, copy.healthPeopleOwnMedical]) expect(lines).toContain(l)
    // The two never buy marketplace cover or have Medicare in the same year here, so neither split is explained.
    expect(lines).not.toContain(copy.healthPeopleMarketplaceSplit)
    const both = peopleFromReadout([alex, { ...sam, years: [year(0, 7_000)] }], ctx(), false)!
    expect(both.lines).toContain(copy.healthPeopleMarketplaceSplit)
    expect(both.lines).toContain(copy.healthPeopleMarketplaceStates)
    expect(both.lines).not.toContain(copy.healthPeopleMedicareSplit)
  })

  it('a bar read alone says whose it is, what it pays for and that it is the middle future', () => {
    const [a] = across().people
    expect(a!.years[0]!.point).toBe('Alex’s age 63, in 2026. Marketplace cover, after any discount: about $9,000 in the middle future')
    expect(a!.years[2]!.point).toBe('Alex’s age 65, in 2028. Medicare and the premiums beyond Part B: about $5,000 in the middle future')
    expect(a!.bands[0]!.point).toBe('Alex, before 65: about $19,000 in health premiums in the middle future')
  })

  it('a run with no person’s figures has no such view', () => {
    expect(peopleFromReadout(undefined, ctx(), false)).toBeUndefined()
  })
})

describe('in the steady market', () => {
  const none: PersonPremiums = { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0, cover: 'none' }
  const market = (acaNet: number): PersonPremiums => ({ ...none, acaNet, cover: 'marketplace' })
  const billed = (bill: number, surcharge: number, extras: number): PersonPremiums => ({ ...none, medicare: bill, irmaaSurcharge: surcharge, medicareExtras: extras, cover: 'medicare' })
  const row = (t: number, premiumsByPerson: readonly PersonPremiums[], alive = [true, true]): LedgerYearRow => ({ t, premiumsByPerson, alive }) as unknown as LedgerYearRow
  // Alex (64) works in 2026, then has Medicare, and dies after 2028. Sam (62) buys marketplace cover from 2027.
  const rows = [row(0, [none, none]), row(1, [billed(3_000, 800, 1_200), market(7_000)]), row(2, [billed(3_100, 0, 1_200), market(7_300)]), row(3, [none, billed(3_200, 0, 2_400)], [false, true])]
  const v = peopleFromRows(rows, ctx({ people: [who('Alex', 64), who('Sam', 62)], workEnds: 2027 }), false)

  it('adds up: each person’s years and bands to their lifetime (the surcharge is inside the bill)', () => {
    expect(v.people.map((p) => p.years.map((y) => y.value))).toEqual([[4_200, 4_300], [7_000, 7_300, 5_600]])
    expect(v.people.map((p) => p.bands.map((b) => [b.id, b.value]))).toEqual([[['65-79', 8_500]], [['before-65', 14_300], ['65-79', 5_600]]])
    expect(v.people.map((p) => p.lifetime!.figure)).toEqual(['~$8,500', '~$19,900'])
    expect(v.lines).toContain(copy.healthPeopleSteadyAdds)
    expect(v.lines).not.toContain(copy.healthPeopleOwnMiddle)
  })

  it('prints a lifetime as the sum of its bars as printed, on one grain, never to the dollar', () => {
    // 98,420 + 53,440 rounds to 151,860: on a $1,000 grain the bars print 98 and 53, so the lifetime prints 151.
    const odd = peopleFromRows([row(0, [market(98_420), none]), row(1, [market(0), none]), row(2, [billed(53_440, 0, 0), none])], ctx(), false)
    expect(odd.people[0]!.bands.map((b) => b.mark)).toEqual(['~$98,000', '~$53,000'])
    expect(odd.people[0]!.lifetime!.figure).toBe('~$151,000')
  })

  it('a person B9 priced nothing for has no lifetime figure, never a $0, and the page says which years', () => {
    const [first] = peopleFromRows([row(0, [none, market(7_000)]), row(1, [none, market(7_300)])], ctx(), false).people
    expect([first!.lifetime, first!.bands, first!.years]).toEqual([undefined, [], []])
    expect(first!.lines).toEqual([slots.healthPersonNoPremium('Alex', '2026 to 2027')])
  })

  it('people with no typed name read in the middle of a sentence without a capital', () => {
    const you: TablePerson = { label: 'You', mid: 'you', possessive: 'your', pronoun: 'yours', you: true, currentAge: 64, lastAge: 90 }
    expect(peopleFromRows(rows, ctx({ people: [you, who('Sam', 62)] }), false).people[0]!.yearsTitle).toBe('Each year, by your age')
  })

  it('stops a person at their own last year, and names no year after a death', () => {
    expect(v.people[0]!.years.at(-1)!.year).toBe(2028)
    expect(v.people[0]!.lines).toEqual(['In 2026, B9 adds no health premium for Alex. So that year has no bar.'])
  })

  it('names the steady market, and the essentials alone where its rows are that run', () => {
    expect(v.legend).toBe(copy.healthPeopleLegendSteady)
    expect(v.people[0]!.lifetime!.line).toBe('in health premiums over Alex’s lifetime, in the steady market')
    expect(peopleFromRows(rows, ctx(), true).people[0]!.lifetime!.line).toBe('in health premiums over Alex’s lifetime, in the steady market, on the essentials alone')
  })
})
