/**
 * The stops they typed, by age or by month and year, as the plan reads them: T1 and T5 to T7 of
 * `docs/plans/features/typed-stop-ages.md`. Every stop year is worked by hand from the birth years. Made-up people.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput, missingRequiredFacts, workingYearWindowTopParams } from '@intake/intakeMap'
import { laterJobMissing, laterStopFor, laterStopSaved, stopAgeMissing, stopAgesOwed, typedStopsFor } from '@intake/laterStop'
import { validateDraft } from '@intake/sanity'
import type { PlannedStop } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { everyMissingFact } from '../../ui/missingFactDoors'
import { buildPerson, personFormFrom } from '../../ui/screens/profile/drawers/familyFields'

/** A bare number is an age. */
type Typed = number | PlannedStop | undefined
const stopOf = (typed: Typed): { plannedStop?: PlannedStop } => (typed === undefined ? {} : { plannedStop: typeof typed === 'number' ? { age: typed } : typed })
/** Alex, born in May 1968, and Sam, born in October 1970, on a plan that starts in `year`. */
const plan = (year: number, stops: readonly Typed[], more: Partial<ScenarioDraft> = {}): ScenarioDraft =>
  ({
    startCalendarYear: year,
    people: [
      { name: 'Alex', birthYear: 1968, birthMonth: 5, currentAge: year - 1968, workStatus: 'working', ...stopOf(stops[0]) },
      { name: 'Sam', birthYear: 1970, birthMonth: 10, currentAge: year - 1970, workStatus: 'working', ...stopOf(stops[1]) },
    ],
    ...more,
  }) as unknown as ScenarioDraft
const SAM_LATER: NonNullable<ScenarioDraft['laterStop']> = { personIndex: 1, years: 6, payReal: 24_000, coversBoth: true }

describe('the stops two typed ages give', () => {
  it('work stops at the birthday: Alex at 63 in May 2031 (4 months), Sam at 64 in October 2034 (9 months)', () => {
    expect(typedStopsFor(plan(2027, [63, 64]))).toEqual({ firstStop: 4, monthsByPerson: [4, 9], later: { personIndex: 1, years: 3 }, passed: [] })
  })

  it('the plan moves to 2033: Alex’s stop has passed and Sam’s is still 2034, never 2036', () => {
    expect(typedStopsFor(plan(2033, [63, 64]))).toEqual({ firstStop: 0, monthsByPerson: [0, 9], later: { personIndex: 1, years: 1 }, passed: [0] })
    expect(laterStopFor(plan(2033, [63, 64], { laterStop: SAM_LATER }))).toEqual({ ...SAM_LATER, years: 1 })
  })

  it('a stop this year keeps its months; both passed is one stop, with none', () => {
    expect(typedStopsFor(plan(2031, [63, 64]))).toMatchObject({ firstStop: 0, monthsByPerson: [4, 9], passed: [] })
    expect(typedStopsFor(plan(2040, [63, 64]))).toEqual({ firstStop: 0, monthsByPerson: [0, 0], passed: [0, 1] })
  })

  it('no birth month is a stop on January 1, and so is a January birthday', () => {
    const d = plan(2027, [63, 64])
    const people = [{ ...d.people[0], birthMonth: 1 }, { ...d.people[1], birthMonth: undefined }] as unknown as ScenarioDraft['people']
    expect(typedStopsFor({ ...d, people })!.monthsByPerson).toEqual([0, 0])
  })

  it('one worker answers alone: someone retired, or who has passed, types no age and is not waited for', () => {
    const d = plan(2027, [63, undefined])
    const retired = [d.people[0], { ...d.people[1], workStatus: 'retired', retirementAge: 55 }] as unknown as ScenarioDraft['people']
    expect(typedStopsFor({ ...d, people: retired })).toEqual({ firstStop: 4, monthsByPerson: [4, 0], passed: [] })
    expect(typedStopsFor({ ...d, passed: { personIndex: 1, year: 2026, started: false } })).toEqual({ firstStop: 4, monthsByPerson: [4, 0], passed: [] })
  })
})

describe('a stop typed by month and year', () => {
  it('the month is the first with no pay: January 2030 is 0 months, December 2030 is 11, and the two are one stop year', () => {
    expect(typedStopsFor(plan(2027, [{ year: 2030, month: 1 }, { year: 2030, month: 12 }]))).toEqual({ firstStop: 3, monthsByPerson: [0, 11], passed: [] })
    expect(typedStopsFor(plan(2027, [{ year: 2030, month: 10 }, { year: 2030, month: 3 }]))).toEqual({ firstStop: 3, monthsByPerson: [9, 2], passed: [] })
  })

  it('December 2029 and January 2030 are two stop years: the gap is whole years', () => {
    expect(typedStopsFor(plan(2027, [{ year: 2029, month: 12 }, { year: 2030, month: 1 }]))).toEqual({ firstStop: 2, monthsByPerson: [11, 0], later: { personIndex: 1, years: 1 }, passed: [] })
  })

  it('one by age and the other by month: Alex at 63 in May 2031, Sam in March 2034 whatever the birthday', () => {
    expect(typedStopsFor(plan(2027, [63, { year: 2034, month: 3 }]))).toEqual({ firstStop: 4, monthsByPerson: [4, 2], later: { personIndex: 1, years: 3 }, passed: [] })
  })

  it('a later edit of a birth date moves a stop typed by age, and leaves one typed by month', () => {
    const edited = (stops: readonly Typed[]) => {
      const d = plan(2027, stops)
      return typedStopsFor({ ...d, people: d.people.map((p) => ({ ...p, birthYear: p.birthYear! + 2, birthMonth: 8, currentAge: p.currentAge! - 2 })) as unknown as ScenarioDraft['people'] })
    }
    // Born in August 1970 and August 1972. Alex: 2031 by month. Sam at 64: 2034 was the year, and now it is 2036, 7 months in.
    expect(edited([{ year: 2031, month: 5 }, 64])).toEqual({ firstStop: 4, monthsByPerson: [4, 7], later: { personIndex: 1, years: 5 }, passed: [] })
    expect(edited([63, { year: 2034, month: 10 }])).toEqual({ firstStop: 6, monthsByPerson: [7, 9], later: { personIndex: 1, years: 1 }, passed: [] })
  })

  it('it needs no birth date at all', () => {
    const d = plan(2027, [{ year: 2030, month: 6 }, { year: 2030, month: 6 }])
    const bare = d.people.map(({ birthYear: _year, birthMonth: _month, currentAge: _age, ...p }) => p) as unknown as ScenarioDraft['people']
    expect(typedStopsFor({ ...d, people: bare })).toEqual({ firstStop: 3, monthsByPerson: [5, 5], passed: [] })
  })

  it('the plan moves past one of them: it has no months, and the other’s stop year stays 2034', () => {
    const stops = [{ year: 2031, month: 12 }, { year: 2034, month: 3 }]
    expect(typedStopsFor(plan(2033, stops))).toEqual({ firstStop: 0, monthsByPerson: [0, 2], later: { personIndex: 1, years: 1 }, passed: [0] })
    expect(typedStopsFor(plan(2031, stops)), 'the year itself is not passed').toMatchObject({ firstStop: 0, monthsByPerson: [11, 2], passed: [] })
  })
})

describe('what the plan waits for', () => {
  it('both ages or neither: the blank one is named, and no stop is read off the other', () => {
    expect(stopAgeMissing(plan(2027, [63, undefined]))).toEqual([1])
    expect(typedStopsFor(plan(2027, [63, undefined]))).toBeUndefined()
    expect([stopAgeMissing(plan(2027, [undefined, undefined])), stopAgeMissing(plan(2027, [63, 64]))]).toEqual([[], []])
  })

  it('the one who stops last needs the job and its cover answered; an answer about the other one is not theirs', () => {
    expect(laterJobMissing(plan(2027, [63, 64]))).toBe(true)
    expect(laterJobMissing(plan(2027, [63, 64], { laterStop: { ...SAM_LATER, personIndex: 0 } }))).toBe(true)
    expect(laterStopFor(plan(2027, [63, 64], { laterStop: { ...SAM_LATER, personIndex: 0 } }))).toBeUndefined()
    expect(laterJobMissing(plan(2027, [63, 64], { laterStop: SAM_LATER }))).toBe(false)
    expect(laterJobMissing(plan(2027, [63, 61], { laterStop: undefined })), 'both stop in 2031').toBe(false)
  })
})

describe('the saved answer under the ages', () => {
  it('the ages give the years, the answer the rest; both in one year leaves it saved and unread', () => {
    const shown = { ...SAM_LATER, payPeriod: 'month' as const }
    expect(laterStopSaved(plan(2027, [63, 64], { laterStop: shown }))).toEqual({ ...shown, years: 3 })
    expect(laterStopFor(plan(2027, [63, 64], { laterStop: shown }))).toEqual({ ...SAM_LATER, years: 3 })
    expect(laterStopSaved(plan(2027, [63, 61], { laterStop: SAM_LATER }))).toBeUndefined()
  })

  it('with the ages blank, or the years already right, it is the saved object itself', () => {
    expect(laterStopFor(plan(2027, [undefined, undefined], { laterStop: SAM_LATER }))).toBe(SAM_LATER)
    const three = { ...SAM_LATER, years: 3 }
    expect(laterStopFor(plan(2027, [63, 64], { laterStop: three }))).toBe(three)
  })
})

describe('the ages on the run’s input', () => {
  // The seed's two people work, and its saved answer has the first of them working on at a smaller job.
  const seed = DEV_SEEDS.datetwostops
  const typed = (first: number, second: number, months: readonly [number, number] = [5, 10], more: Partial<ScenarioDraft> = {}): ScenarioDraft => ({
    ...seed,
    people: seed.people.map((p, i) => ({ ...p, birthMonth: months[i]!, plannedStop: { age: p.currentAge! + [first, second][i]! } })) as unknown as ScenarioDraft['people'],
    ...more,
  })
  /** The seed with each stop typed by month, its year counted from the plan's first. */
  const byMonth = (first: readonly [number, number], second: readonly [number, number]): ScenarioDraft => {
    const d = typed(0, 0)
    return { ...d, people: d.people.map((p, i) => ({ ...p, plannedStop: { year: d.startCalendarYear + [first, second][i]![0], month: [first, second][i]![1] } })) as unknown as ScenarioDraft['people'] }
  }
  const owes = (d: ScenarioDraft) => missingRequiredFacts(d).map((f) => f.labelKey)

  it('blank ages add no key to the input', () => {
    const input = buildDateInput(seed)!
    for (const key of ['typedFirstStop', 'stopYearMonthsByPerson', 'stopsPassed']) expect(key in input, key).toBe(false)
  })

  it('both ages in: the first stop, each one’s months, and the gap the ages give beside the saved job', () => {
    const input = buildDateInput(typed(6, 4))!
    expect([input.typedFirstStop, input.stopYearMonthsByPerson, input.laterStop?.personIndex, input.laterStop?.years]).toEqual([4, [4, 9], 0, 2])
    expect(input.laterStop?.payReal).toBe(seed.laterStop!.payReal)
    const run = buildCandidateParams(input, 4, 1)
    expect(run.people.map((p) => [p.retirementAge - p.currentAge, p.stopYearMonths])).toEqual([[6, 4], [4, 9]])
    expect('stopsPassed' in input).toBe(false)
  })

  it('moving both ages by one year moves the input, so an old answer never stays up', () => {
    const [before, after] = [buildDateInput(typed(6, 4))!, buildDateInput(typed(7, 5))!]
    expect(after).not.toEqual(before)
    expect({ ...after, typedFirstStop: 4 }).toEqual(before)
  })

  it('the same stops typed by month build the same input, and another month moves it', () => {
    // The birthdays are in May and October.
    expect(buildDateInput(byMonth([6, 5], [4, 10]))).toEqual(buildDateInput(typed(6, 4)))
    expect(buildDateInput(byMonth([6, 1], [4, 12]))!.stopYearMonthsByPerson).toEqual([0, 11])
  })

  it.each([
    ['one age is blank', { ...typed(6, 4), people: [typed(6, 4).people[0], seed.people[1]] as unknown as ScenarioDraft['people'] }],
    ['the one who stops last has no job answered', typed(4, 6)],
    ['the first stop is 11 years out', typed(13, 11)],
    ['the first stop is 11 years out, typed by month', byMonth([13, 1], [11, 1])],
    ['the stops are 21 years apart', typed(23, 2)],
  ])('%s: the plan waits for the Retirement age card, and no run is built', (_why, d) => {
    expect(stopAgesOwed(d)).toBe(true)
    expect(owes(d)).toEqual(['profileRetirementAgeName'])
    expect(buildDateInput(d)).toBeNull()
    expect(everyMissingFact(missingRequiredFacts(d), d).map((m) => [m.name, m.door?.kind])).toEqual([['Retirement age', 'later-stop']])
  })

  it('10 years out and 20 apart still run', () => {
    expect([owes(typed(12, 10)), owes(typed(22, 2))]).toEqual([[], []])
  })

  it('an age the plan has passed runs as stopped on its first January 1, with no months, and the rule says so', () => {
    const d = typed(2, -1)
    const input = buildDateInput(d)!
    expect([input.typedFirstStop, input.stopYearMonthsByPerson, input.stopsPassed, input.laterStop?.years]).toEqual([0, [4, 0], [1], 2])
    const faults = (plan: ScenarioDraft) => validateDraft(plan, new Set(['people.0.plannedStop', 'people.1.plannedStop'])).map((v) => [v.rule, v.field, v.messageKey])
    const passed = [['planned-stop-passed', 'people.1.plannedStop', 'errPlannedStopPassed']]
    expect(faults(d)).toEqual(passed)
    expect(faults(byMonth([2, 1], [-1, 12])), 'last December').toEqual(passed)
    expect([faults(typed(2, 0)), faults(byMonth([2, 1], [0, 1]))], 'a stop this year is no fault').toEqual([[], []])
  })

  it('the working-year picture ends before the first stop, and there is none with a stop this year', () => {
    const top = (d: ScenarioDraft) => workingYearWindowTopParams(d)
    const four = top(typed(6, 4))
    if (four === 'unknown') throw new Error('expected a picture')
    expect(Math.min(...four.people.map((p) => p.retirementAge - p.currentAge))).toBe(4)
    expect(top(typed(2, 0))).toBe('unknown')
  })

  it.each([['by age', typed(6, 4)], ['by month', byMonth([6, 5], [4, 10])]])('a move to retired takes the stop planned %s away with the pay', (_way, d) => {
    const form = personFormFrom(d, 1)
    const moved = buildPerson(d, 1, form, { ...form, workStatus: 'retired', retirementAge: d.people[1]!.currentAge! - 1 })
    if (!moved.ok) throw new Error('expected the move to build')
    expect('plannedStop' in moved.draft.people[1]!).toBe(false)
    expect([stopAgesOwed(moved.draft), typedStopsFor(moved.draft)?.firstStop]).toEqual([false, 6])
  })
})
