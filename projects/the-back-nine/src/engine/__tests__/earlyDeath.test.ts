/**
 * One future's own health lists (`healthcareStreams.streamsForFuture`), by hand: the prices are made-up round figures, so each expected
 * year is read off who is living and whose job still covers whom, never off the builder.
 */
import { describe, expect, it } from 'vitest'
import { acaRegimeReachable } from '@engine/acaRegime'
import { deathsThatMatter, streamsForFuture } from '@engine/healthcareStreams'
import { partYearsFor } from '@engine/turning65'
import type { CoverByFuture, OverlayParams, PersonCoverInput } from '@shared/model'

const YEARS = 12
/** A price of `dollars` a year until the year they turn 65. */
const until65 = (age: number, dollars: number): number[] => Array.from({ length: YEARS }, (_, t) => (age + t < 65 ? dollars : 0))
const part = (age: number, dollars: number): PersonCoverInput => ({ marketplacePremium: until65(age, dollars), marketplaceBenchmark: until65(age, dollars - 100) })

/** Alex, 58, works for 5 more years at $150,000; Sam, 60, has stopped, covered by Alex's plan. */
const mixed: CoverByFuture = {
  people: [
    { currentAge: 58, retireOffset: 5, coverOffset: 5 },
    { currentAge: 60, retireOffset: -2, coverOffset: -2 },
  ],
  entered: { oopMedical: new Array<number>(YEARS).fill(4_000), workingYearIrmaaMagiByPerson: [150_000, 0] },
  parts: [part(58, 9_000), part(60, 10_000)],
  splitByPerson: false,
  coverEndsAhead: true,
}
const never = 40

describe('one future\u2019s own cover', () => {
  it('nobody dies early: no lists of its own', () => {
    expect(streamsForFuture(mixed, [never, never])).toBeUndefined()
  })

  it('the worker dies in year 2: the one left buys their own cover from then, and the late pay leaves Medicare\u2019s income', () => {
    const own = streamsForFuture(mixed, [2, never])!
    expect(own.enrolledPremium).toEqual([0, 0, 10_000, 10_000, 10_000, 0, 0, 0, 0, 0, 0, 0])
    expect(own.slcsp).toEqual([0, 0, 9_900, 9_900, 9_900, 0, 0, 0, 0, 0, 0, 0])
    expect(own.irmaaMagiOverride).toEqual([150_000, 150_000])
    expect(own.oopMedical?.slice(0, 4)).toEqual([0, 0, 4_000, 4_000])
    expect(own.preMedicareCover).toBeUndefined()
  })

  it('the one who stopped dies in year 1: the worker\u2019s plan goes on, and their own price alone follows the stop', () => {
    const own = streamsForFuture(mixed, [never, 1])!
    expect(own.enrolledPremium).toEqual([0, 0, 0, 0, 0, 9_000, 9_000, 0, 0, 0, 0, 0])
    expect(own.irmaaMagiOverride).toEqual([150_000, 150_000, 150_000, 150_000, 150_000])
  })

  it('both retired: the one who died is out of the price from their death', () => {
    const retired: CoverByFuture = { ...mixed, entered: {}, coverEndsAhead: false, people: mixed.people.map((p) => ({ ...p, retireOffset: 0, coverOffset: -1 })) }
    expect(streamsForFuture(retired, [3, never])!.enrolledPremium?.slice(0, 6)).toEqual([19_000, 19_000, 19_000, 10_000, 10_000, 0])
  })

  it('one who could have joined the plan at work gets the discount from the worker\u2019s death', () => {
    const own = { ...mixed, splitByPerson: true, parts: [mixed.parts![0]!, { ...mixed.parts![1]!, own: { discount: false } }] }
    const lists = streamsForFuture(own, [2, never])!
    expect(lists.enrolledPremium?.slice(0, 6)).toEqual([10_000, 10_000, 10_000, 10_000, 10_000, 0])
    expect(lists.slcsp?.slice(0, 6)).toEqual([0, 0, 9_900, 9_900, 9_900, 0])
    expect(lists.preMedicareCover?.[1]?.marketplace.slice(0, 6)).toEqual([10_000, 10_000, 10_000, 10_000, 10_000, 0])
  })

  it('two futures the lists cannot tell apart share a key, and a key gives back its own future’s lists', () => {
    expect(deathsThatMatter(mixed, [30, 35])).toEqual(deathsThatMatter(mixed, [never, never]))
    for (let a = 1; a < YEARS; a++)
      for (let b = 1; b < YEARS; b++) expect(streamsForFuture(mixed, deathsThatMatter(mixed, [a, b])), `${a},${b}`).toEqual(streamsForFuture(mixed, [a, b]))
  })

  it('a plan that costs $0 still has a birthday year, so a death before it is told apart from one after', () => {
    const free = { ...mixed, parts: [{ marketplacePremium: until65(58, 0), marketplaceBenchmark: until65(58, 0) }, mixed.parts![1]!], people: mixed.people.map((p) => ({ ...p, retireOffset: 0, coverOffset: 0 })) }
    // 58 today: 65 in year 7, so gone from year 7 has no birthday year and gone from year 8 has.
    expect(deathsThatMatter(free, [2, 3])).not.toEqual(deathsThatMatter(free, [never, 3]))
    expect(deathsThatMatter(free, [7, never])).not.toEqual(deathsThatMatter(free, [8, never]))
    expect(deathsThatMatter(free, [8, never])).toEqual(deathsThatMatter(free, [never, never]))
    expect(streamsForFuture(free, [7, never])).toBeDefined()
  })

  it('a birthday year counts nobody who has died', () => {
    const people = [{ currentAge: 61, birthMonth: 6 }, { currentAge: 59 }]
    expect(partYearsFor(people, undefined, undefined)?.[4]?.marketplaceMonths).toEqual([5, 12])
    expect(partYearsFor(people, undefined, undefined, undefined, [never, 2])?.[4]?.marketplaceMonths).toEqual([5, 0])
    expect(partYearsFor(people, undefined, undefined, undefined, [2, never])?.[4]).toBeUndefined()
  })

  it('a run whose own list is all $0 still reaches the discount where one left on their own can buy cover', () => {
    const overlay = { healthcareEnabled: true, enrolledPremium: new Array<number>(YEARS).fill(0), slcsp: new Array<number>(YEARS).fill(0) } as unknown as OverlayParams
    expect(acaRegimeReachable(overlay)).toBe(false)
    expect(acaRegimeReachable({ ...overlay, coverByFuture: mixed })).toBe(true)
  })
})
