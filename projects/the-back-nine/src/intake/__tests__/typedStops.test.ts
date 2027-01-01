/**
 * The ages they typed to stop at, as the plan reads them: T5 to T7 of `docs/plans/features/typed-stop-ages.md`. Every stop year is
 * worked by hand from the birth years. Made-up people.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput, missingRequiredFacts, workingYearWindowTopParams } from '@intake/intakeMap'
import { laterJobMissing, laterStopFor, laterStopSaved, stopAgeMissing, stopAgesOwed, typedStopsFor } from '@intake/laterStop'
import { validateDraft } from '@intake/sanity'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../ui/devSeeds'
import { everyMissingFact } from '../../ui/missingFactDoors'
import { buildPerson, personFormFrom } from '../../ui/screens/profile/drawers/familyFields'

/** Alex, born in May 1968, and Sam, born in October 1970, on a plan that starts in `year`. */
const plan = (year: number, ages: readonly (number | undefined)[], more: Partial<ScenarioDraft> = {}): ScenarioDraft =>
  ({
    startCalendarYear: year,
    people: [
      { name: 'Alex', birthYear: 1968, birthMonth: 5, currentAge: year - 1968, workStatus: 'working', ...(ages[0] !== undefined ? { plannedStopAge: ages[0] } : {}) },
      { name: 'Sam', birthYear: 1970, birthMonth: 10, currentAge: year - 1970, workStatus: 'working', ...(ages[1] !== undefined ? { plannedStopAge: ages[1] } : {}) },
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
    people: seed.people.map((p, i) => ({ ...p, birthMonth: months[i]!, plannedStopAge: p.currentAge! + [first, second][i]! })) as unknown as ScenarioDraft['people'],
    ...more,
  })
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

  it.each([
    ['one age is blank', { ...typed(6, 4), people: [typed(6, 4).people[0], seed.people[1]] as unknown as ScenarioDraft['people'] }],
    ['the one who stops last has no job answered', typed(4, 6)],
    ['the first stop is 11 years out', typed(13, 11)],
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
    expect(validateDraft(d, new Set(['people.1.plannedStopAge'])).map((v) => [v.rule, v.field])).toEqual([['planned-stop-age-passed', 'people.1.plannedStopAge']])
    expect(validateDraft(typed(2, 0), new Set(['people.1.plannedStopAge'])), 'a stop this year is no fault').toEqual([])
  })

  it('the working-year picture ends before the first stop, and there is none with a stop this year', () => {
    const top = (d: ScenarioDraft) => workingYearWindowTopParams(d)
    const four = top(typed(6, 4))
    if (four === 'unknown') throw new Error('expected a picture')
    expect(Math.min(...four.people.map((p) => p.retirementAge - p.currentAge))).toBe(4)
    expect(top(typed(2, 0))).toBe('unknown')
  })

  it('a move to retired takes the planned age away with the pay', () => {
    const d = typed(6, 4)
    const form = personFormFrom(d, 1)
    const moved = buildPerson(d, 1, form, { ...form, workStatus: 'retired', retirementAge: d.people[1]!.currentAge! - 1 })
    if (!moved.ok) throw new Error('expected the move to build')
    expect('plannedStopAge' in moved.draft.people[1]!).toBe(false)
    expect([stopAgesOwed(moved.draft), typedStopsFor(moved.draft)?.firstStop]).toEqual([false, 6])
  })
})
