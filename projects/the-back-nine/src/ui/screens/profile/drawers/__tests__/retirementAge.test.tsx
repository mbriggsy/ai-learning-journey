// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { LaterStopV23, PlannedStop } from '@shared/model'
import { savedForOne } from '@intake/applyForOne'
import { workingYearLedgerForRun } from '@intake/intakeMap'
import { typedStopsFor } from '@intake/laterStop'
import { ledgerPicture } from '@intake/workingYearLedgerRows'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../../devSeeds'
import { copy } from '../../../../copy'
import { profileStore } from '../../__tests__/profileStore'
import { DrawerFor } from '../../drawerHost'
import { expensesView, goalsView, incomeView } from '../../profileView'
import { changeNeverHappens, laterJobNotes, stopWords } from '../../stopWords'
import { buildSalary, salaryFormFrom } from '../incomeFields'
import { payStepNotes } from '../payStepFields'
import { birthYearMoves, personFormFrom } from '../familyFields'
import { buildRetirementAge, laterAnswers, NO_STOP, retirementAgeFormFrom, stopWaysFrom, switchStopWay, type RetirementAgeForm, type StopWays } from '../laterStopFields'

/** The Retirement age card and its drawer (docs/plans/features/typed-stop-ages.md, U5). */
afterEach(cleanup)

const ALEX: PersonDraft = { ...DEV_SEEDS.dip.people[0], birthYear: 1968, birthMonth: 5, currentAge: 59 }
const SAM: PersonDraft = { ...DEV_SEEDS.dip.people[1], birthYear: 1970, birthMonth: 10, currentAge: 57 }
/** Both work, in a plan that starts in 2027. */
const couple = { ...DEV_SEEDS.dip, startCalendarYear: 2027, people: [ALEX, SAM] } as unknown as ScenarioDraft
const withPeople = (a: Partial<PersonDraft>, s: Partial<PersonDraft>, d: ScenarioDraft = couple): ScenarioDraft => ({ ...d, people: [{ ...d.people[0], ...a }, { ...d.people[1]!, ...s }] as unknown as ScenarioDraft['people'] })
const stopsAt = (a: PlannedStop, s: PlannedStop, d: ScenarioDraft = couple): ScenarioDraft => withPeople({ plannedStop: a }, { plannedStop: s }, d)
const one = withPeople({}, { workStatus: 'retired', retirementAge: 55, earnedIncomeReal: 0 })
const SAME_JOB: LaterStopV23 = { personIndex: 1, years: 2, coversBoth: true }
const SMALLER: LaterStopV23 = { personIndex: 1, years: 2, payReal: 20_000, coversBoth: true, spendingStarts: 'first-stop' }

const age = (n: number) => ({ ...NO_STOP, age: n })
const monthOf = (year: number, month: number) => ({ ...NO_STOP, year, month })
const save = (d: ScenarioDraft, p: Partial<RetirementAgeForm>, ways: StopWays = stopWaysFrom(d)) => buildRetirementAge(d, retirementAgeFormFrom(d), { ...retirementAgeFormFrom(d), ...p }, ways)
const savedFrom = (r: ReturnType<typeof save>): ScenarioDraft => {
  if (!r.ok) throw new Error(JSON.stringify(r.fields))
  return r.draft
}

describe('what Save writes', () => {
  it('both in one year: each stop is kept the way it was entered, and nothing is asked', () => {
    const d = savedFrom(save(couple, { stops: [age(63), monthOf(2031, 12)] }, ['age', 'month']))
    expect(d.people.map((p) => p.plannedStop)).toEqual([{ age: 63 }, { year: 2031, month: 12 }])
    expect('laterStop' in d).toBe(false)
  })

  it('two different years: the later job is asked, and written with the years the stops give', () => {
    const stops = [age(63), age(63)] as const // 2031 and 2033
    expect(save(couple, { stops })).toEqual({ ok: false, fields: { job: copy.laterStopJobNeeded, covers: copy.laterStopCoversNeeded } })
    const d = savedFrom(save({ ...couple, stopTogether: true }, { stops, who: 1, job: 'same', covers: true }))
    expect(d.laterStop).toEqual(SAME_JOB)
    expect('stopTogether' in d, 'the codec refuses both').toBe(false)
  })

  it('a saved answer about the other one is never read as an answer about this one', () => {
    const d = { ...couple, laterStop: { ...SMALLER, personIndex: 0 as const } }
    expect(save(d, { stops: [age(63), age(63)] })).toEqual({ ok: false, fields: { job: copy.laterStopJobNeeded, covers: copy.laterStopCoversNeeded } })
  })

  it('when Retirement expenses start is the household’s answer: it stays when the other one becomes the last to stop', () => {
    // Sam was the last, on a smaller job, with expenses from the first stop. Now Sam stops in 2031 and Alex, at 66, in 2034.
    const d = { ...couple, laterStop: SMALLER }
    const stops = [age(66), age(61)] as const
    expect(save(d, { stops }), 'the job and its cover are still asked').toEqual({ ok: false, fields: { job: copy.laterStopJobNeeded, covers: copy.laterStopCoversNeeded } })
    const answered = { ...laterAnswers({ ...retirementAgeFormFrom(d), stops }, 0), who: 0, job: 'same', covers: true } as const
    expect(savedFrom(save(d, { stops, ...answered })).laterStop).toEqual({ personIndex: 0, years: 3, coversBoth: true, spendingStarts: 'first-stop' })
    // A birth year corrected can swap them too, and then the plan waits: the card still shows that answer.
    const rows = incomeView(stopsAt({ age: 66 }, { age: 61 }, d), false).cards.find((c) => c.id === 'later-stop')!.rows
    expect(rows.slice(-3).map((r) => r.value)).toEqual([copy.profileNotAnswered, copy.profileNotAnswered, copy.laterStopSpendFirst])
  })

  it('trying ages never loses an answer: one stop year leaves it saved and unread, and clearing them brings it back', () => {
    const d = savedFrom(save({ ...couple, laterStop: SMALLER }, { stops: [age(63), age(61)] })) // both 2031
    expect(d.laterStop).toEqual(SMALLER)
    expect(typedStopsFor(d)?.later).toBeUndefined()
    const cleared = savedFrom(save(d, { stops: [NO_STOP, NO_STOP] }))
    expect(cleared).toEqual({ ...couple, laterStop: SMALLER })
    expect(cleared.people.some((p) => 'plannedStop' in p), 'no key is left behind').toBe(false)
  })

  it('with no stop entered, it is the later stop’s own Save, and an untouched one changes nothing', () => {
    expect(savedFrom(save(couple, {}))).toEqual(couple)
    expect(savedFrom(save(couple, { who: 'nobody' }))).toEqual({ ...couple, stopTogether: true })
    expect(savedFrom(save(couple, { who: 1, years: 2, job: 'same', covers: true }))).toEqual({ ...couple, laterStop: SAME_JOB })
  })

  it('one worker: one stop is whole, and no later job is asked', () => {
    const d = savedFrom(save(one, { stops: [monthOf(2030, 1), NO_STOP] }, ['month', 'age']))
    expect(d.people[0].plannedStop).toEqual({ year: 2030, month: 1 })
    expect('plannedStop' in d.people[1]!).toBe(false)
  })

  it('an age with no birth year to count from is saved, and nothing else is asked yet', () => {
    const d = withPeople({ birthYear: undefined, currentAge: undefined }, {})
    expect(savedFrom(save(d, { stops: [age(63), age(63)] })).people[0].plannedStop).toEqual({ age: 63 })
  })
})

describe('what Save refuses, each under its own box', () => {
  it('one stop of two, and half of a month and year', () => {
    expect(save(couple, { stops: [age(63), NO_STOP] })).toEqual({ ok: false, fields: { age1: copy.stopBothNeeded } })
    expect(save(couple, { stops: [NO_STOP, age(63)] }, ['month', 'age'])).toEqual({ ok: false, fields: { month0: copy.stopBothNeeded } })
    expect(save(one, { stops: [{ ...NO_STOP, month: 1 }, NO_STOP] }, ['month', 'age'])).toEqual({ ok: false, fields: { year0: copy.stopYearNeeded } })
    expect(save(one, { stops: [{ ...NO_STOP, year: 2030 }, NO_STOP] }, ['month', 'age'])).toEqual({ ok: false, fields: { month0: copy.stopMonthNeeded } })
  })

  it('a stop before the plan’s first year', () => {
    expect(save(one, { stops: [age(58), NO_STOP] })).toEqual({ ok: false, fields: { age0: 'Enter a stop in 2027 or later.' } })
    expect(save(one, { stops: [monthOf(2026, 12), NO_STOP] }, ['month', 'age'])).toEqual({ ok: false, fields: { year0: 'Enter a stop in 2027 or later.' } })
    expect(save(one, { stops: [monthOf(2027, 1), NO_STOP] }, ['month', 'age']).ok).toBe(true)
  })

  it('a first stop more than ten years out: year ten saves, year eleven does not', () => {
    expect(save(one, { stops: [age(69), NO_STOP] }).ok).toBe(true)
    expect(save(one, { stops: [age(70), NO_STOP] })).toEqual({ ok: false, fields: { age0: 'Enter a stop in 2037 or earlier. B9 looks no further ahead.' } })
    // Of two, only the first has to be in reach, so the box is the first one's: Sam's 67 is 2037, and 68 is 2038.
    expect(save(couple, { stops: [age(72), age(67)], who: 0, job: 'same', covers: true }).ok).toBe(true)
    expect(save(couple, { stops: [age(72), age(68)] })).toEqual({ ok: false, fields: { age1: 'One of you has to stop by 2037. B9 looks no further ahead.' } })
  })

  it('stops more than 20 years apart, under the later one', () => {
    expect(save(couple, { stops: [monthOf(2027, 3), monthOf(2048, 1)] }, ['month', 'month'])).toEqual({ ok: false, fields: { year1: 'The two stops can be 20 years apart at most. Enter a stop in 2047 or earlier.' } })
  })

  it('a stop already passed that nobody touched blocks nothing; changed, it is refused', () => {
    const d = stopsAt({ age: 58 }, { age: 61 }, { ...couple, laterStop: { ...SAME_JOB, years: 4 } }) // 2026, before the plan, and 2031
    const moved = savedFrom(save(d, { stops: [age(58), age(62)] }))
    expect(moved.people[1]!.plannedStop).toEqual({ age: 62 })
    expect(moved.laterStop!.years, 'counted from the plan’s first year').toBe(5)
    expect(save(d, { stops: [age(57), age(61)] })).toEqual({ ok: false, fields: { age0: 'Enter a stop in 2027 or later.' } })
  })
})

describe('switching the way a stop is said', () => {
  const may = { birthYear: 1968, birthMonth: 5 }
  it('shows the same stop only where that is exact, and comes back', () => {
    expect(switchStopWay(may, age(63), undefined)).toEqual({ boxes: monthOf(2031, 5), kept: undefined })
    expect(switchStopWay(may, monthOf(2031, 5), undefined)).toEqual({ boxes: age(63), kept: undefined })
  })

  it.each([
    ['January 2030 is no age for a May birthday', may, monthOf(2030, 1)],
    ['an age with no birth month names no month', { birthYear: 1968 }, age(63)],
    ['half an answer', may, { ...NO_STOP, month: 5 }],
  ])('%s: the other boxes open blank, and switching back shows what was entered', (_why, birth, boxes) => {
    const there = switchStopWay(birth, boxes, undefined)
    expect(there).toEqual({ boxes: NO_STOP, kept: boxes })
    expect(switchStopWay(birth, there.boxes, there.kept)).toEqual({ boxes, kept: undefined })
  })

  it('Save never drops what a switch left behind', () => {
    expect(save(one, { kept: [monthOf(2030, 1), undefined] }, ['age', 'age'])).toEqual({ ok: false, fields: { age0: 'Enter a stop here, or choose “Month and year” to go back to January 2030.' } })
    expect(save(one, { kept: [age(63), undefined] }, ['month', 'age'])).toEqual({ ok: false, fields: { month0: 'Enter a stop here, or choose “Age” to go back to age 63.' } })
  })
})

describe('the words: what B9 read, whichever way it was entered', () => {
  const said = (p: Partial<PersonDraft>) => stopWords(withPeople(p, {}), 0)!
  it.each([
    ['an age', { plannedStop: { age: 63 } }, 'Alex stops in May 2031, at 63. April is the last month of pay.'],
    ['the birth month', { plannedStop: { year: 2031, month: 5 } }, 'Alex stops in May 2031, at 63. April is the last month of pay.'],
    ['a January', { plannedStop: { year: 2030, month: 1 } }, 'Alex stops in January 2030, at 61. December 2029 is the last month of pay.'],
    ['a month after the birthday', { plannedStop: { year: 2030, month: 6 } }, 'Alex stops in June 2030, at 62. May is the last month of pay.'],
    ['a month, no birth month', { plannedStop: { year: 2030, month: 6 }, birthMonth: undefined }, 'Alex stops in June 2030, the year Alex turns 62. May is the last month of pay.'],
    ['a month, no birth year', { plannedStop: { year: 2030, month: 6 }, birthYear: undefined }, 'Alex stops in June 2030. May is the last month of pay.'],
    ['an age, no birth year', { plannedStop: { age: 63 }, birthYear: undefined }, 'Alex stops at 63.'],
    ['a passed stop', { plannedStop: { age: 58 } }, 'Alex stops in May 2026, at 58. That is before your plan’s first year, so B9 counts no pay from that job.'],
  ])('%s', (_what, p, sentence) => {
    expect(said(p as Partial<PersonDraft>).sentence).toBe(sentence)
  })

  it('an age with no birth month says what the blank costs; a month and year needs none', () => {
    expect(said({ plannedStop: { age: 63 }, birthMonth: undefined }).blankMonth).toBe('While Alex’s birth month is blank, B9 counts none of Alex’s pay in 2031.')
    expect(said({ plannedStop: { year: 2031, month: 6 }, birthMonth: undefined }).blankMonth).toBeUndefined()
  })

  it('with no names it says "You" and "Your spouse"', () => {
    const d = stopsAt({ age: 63 }, { year: 2030, month: 6 }, withPeople({ name: undefined, birthMonth: undefined }, { name: undefined }))
    expect(stopWords(d, 0)!.sentence).toBe('You stop in January 2031, the year you turn 63. December 2030 is the last month of pay.')
    expect(stopWords(d, 1)!.sentence).toBe('Your spouse stops in June 2030, at 59. May is the last month of pay.')
  })

  it('both in one year over a saved smaller job and an early start: each is named as not counted', () => {
    const d = stopsAt({ age: 63 }, { year: 2031, month: 12 }, { ...couple, laterStop: SMALLER })
    const lines = ['You both stop in the same year, so B9 doesn’t count Sam’s smaller job.', 'Your Retirement expenses start when the last of you stops, in December 2031.']
    expect(laterJobNotes(d)).toEqual(lines)
    expect(laterJobNotes({ ...d, laterStop: SAME_JOB }), 'nothing saved that would have counted').toEqual([])
    expect(laterJobNotes(stopsAt({ age: 63 }, { age: 63 }, { ...couple, laterStop: SMALLER })), 'two stop years: it counts').toEqual([])
    expect(incomeView(d, false).cards.find((c) => c.id === 'later-stop')!.note).toBe(lines.join(' '))
  })
})

/** Alex stops in December 2026 and Sam in December 2027, on a smaller job after Alex's stop, with Retirement expenses from that stop. */
const ALEX_STOPPED = stopsAt({ year: 2026, month: 12 }, { year: 2027, month: 12 }, { ...couple, laterStop: { ...SMALLER, years: 1 } })

describe('the first stop has come, and the plan is in the year of the last one', () => {
  const cards = (d: ScenarioDraft) => incomeView(d, false).cards
  const note = (d: ScenarioDraft, id: string) => cards(d).find((c) => c.id === id)!.note

  it('two stops entered for different years are never "the same year": it says who has stopped, and which job counts', () => {
    const lines = ['Alex has stopped, so B9 counts Sam’s smaller job: $20,000 a year, with no deposits.', 'Alex has stopped, so B9 charges at least your Retirement expenses in each working year.']
    expect(laterJobNotes(ALEX_STOPPED)).toEqual(lines)
    expect(note(ALEX_STOPPED, 'later-stop')).toBe(lines.join(' '))
    expect(note(ALEX_STOPPED, 'salary-1')).toBe('Alex has stopped, so B9 counts the smaller job’s $20,000 a year, not this pay.')
    expect(note(ALEX_STOPPED, 'salary-0')).toBeUndefined()
    expect(laterJobNotes(stopsAt({ year: 2025, month: 12 }, { year: 2026, month: 12 }, ALEX_STOPPED)), 'both have stopped: no job counts').toEqual([])
  })

  it('with Alex passed away the one left is told the same, and the year of Alex’s stop is enough', () => {
    const gone = (d: ScenarioDraft) => ({ ...d, passed: { personIndex: 0, year: 2027, started: false } }) as ScenarioDraft
    const inTheYear = gone(stopsAt({ year: 2027, month: 6 }, { year: 2030, month: 1 }, { ...couple, laterStop: { ...SMALLER, years: 3, spendingStarts: 'second-stop' } }))
    for (const d of [gone({ ...ALEX_STOPPED, laterStop: { ...SMALLER, spendingStarts: 'second-stop' } }), inTheYear]) {
      expect(note(d, 'later-stop')).toBe('The first stop you entered has come, so B9 counts your smaller job: $20,000 a year, with no deposits.')
    }
    const ahead = gone(stopsAt({ year: 2028, month: 1 }, { year: 2030, month: 1 }, { ...couple, laterStop: SMALLER }))
    expect(note(ahead, 'later-stop'), 'Alex’s stop had not come').toBeUndefined()
  })

  it('the two expense cards keep the answer about when Retirement expenses start', () => {
    const notes = (d: ScenarioDraft) => expensesView(d).cards.map((c) => c.note ?? '').join(' ')
    expect(notes(ALEX_STOPPED)).toContain('Until the first of you stops working.')
    expect(notes(ALEX_STOPPED)).toContain('Once the first of you stops working.')
    expect(notes({ ...ALEX_STOPPED, laterStop: SAME_JOB })).toContain('Once you’ve both stopped working.')
  })

  it('with Alex passed away and Retirement expenses started, the card and the money picture name the cost the run charges', () => {
    // For one: $90,000 × 0.75 = $67,500 of Retirement expenses, against $74,000 × 0.75 = $55,500 for a working year.
    const seed = DEV_SEEDS.stopscouple
    const two = withPeople({ plannedStop: { year: seed.startCalendarYear, month: 6 } }, {}, { ...seed, annualSpendingReal: 90_000, workingYearCost: { kind: 'entered', amountReal: 74_000, entryPeriod: 'month', stateTaxReading: 'unpriced' } })
    const marked = { ...two, passed: { personIndex: 0, year: seed.startCalendarYear, started: false } } as ScenarioDraft
    const d = savedForOne(marked, marked, 'health')
    expect(expensesView(d).cards.find((c) => c.id === 'working-cost')!.note).toContain('For one, B9 uses about $67,500 a year.')
    const ledger = workingYearLedgerForRun(d)
    if (ledger === 'unknown') throw new Error('expected a picture')
    const row = ledgerPicture(ledger, d, false).goingOut.rows.find((r) => r.label === copy.workingLedgerCost)!
    expect([row.value, row.details?.[0]]).toEqual(['−$67,500', 'The first stop you entered has come, so B9 charges at least your Retirement expenses in each working year.'])
    const last = { ...d, laterStop: { ...d.laterStop!, spendingStarts: 'second-stop' as const } }
    expect(expensesView(last).cards.find((c) => c.id === 'working-cost')!.note, 'they start at the last stop: the year’s own figure').toContain('For one, B9 uses about $55,500 a year.')
  })

  it('new pay entered for Sam is the smaller job’s, so the run counts it; a change of that pay never comes', () => {
    const seed = salaryFormFrom(ALEX_STOPPED, 1)
    const saved = buildSalary(ALEX_STOPPED, 1, seed, { ...seed, pay: 25_000 })
    if (!saved.ok) throw new Error('expected a Save')
    expect([saved.draft.people[1]!.earnedIncomeReal, saved.draft.laterStop?.payReal]).toEqual([25_000, 25_000])
    expect(note(saved.draft, 'salary-1'), 'one figure now').toBeUndefined()
    const before = stopsAt({ age: 63 }, { age: 63 }, { ...couple, laterStop: SMALLER })
    const early = buildSalary(before, 1, salaryFormFrom(before, 1), { ...salaryFormFrom(before, 1), pay: 25_000 })
    expect(early.ok && early.draft.laterStop, 'the first stop is still ahead: it is the main job’s pay').toEqual(SMALLER)
    expect(changeNeverHappens(ALEX_STOPPED, 1, 2027)).toBe('Sam’s job ends first, so B9 doesn’t count it')
    const raise = withPeople({}, { paySteps: [{ fromYear: 2028, payReal: 30_000 }] }, ALEX_STOPPED)
    expect(payStepNotes(raise, 1), 'nothing more is said of a change that never comes').toBeNull()
    expect(payStepNotes(withPeople({}, { paySteps: [{ fromYear: 2028, payReal: 30_000 }] }, before), 1)).not.toBeNull()
  })
})

describe('the card, and where else the stop shows', () => {
  const card = (d: ScenarioDraft) => incomeView(d, false).cards.find((c) => c.id === 'later-stop')
  const rows = (d: ScenarioDraft) => card(d)!.rows.map((r) => `${r.label}: ${r.value}`)

  it('is there for anyone who still works, one of two included, and for nobody who has stopped', () => {
    expect(rows(one)).toEqual(['When Alex stops working: Not entered: B9 finds the date'])
    expect(card(withPeople({ workStatus: 'retired', retirementAge: 58 }, {}, one))).toBeUndefined()
    const sold = (personIndex: 0 | 1) => ({ ...couple, passed: { personIndex, year: 2026 } }) as unknown as ScenarioDraft
    expect(rows(sold(1)), 'one has passed: the one left is "you"').toEqual(['When you stop working: Not entered: B9 finds the date'])
  })

  it('two stop years: each stop and its last month of pay, then who works longer and the answers about that job', () => {
    const d = stopsAt({ age: 63 }, { year: 2033, month: 1 }, { ...couple, laterStop: SAME_JOB })
    expect(rows(d)).toEqual([
      'Alex stops: In May 2031, at 63',
      'Last month of pay: April 2031',
      'Sam stops: In January 2033, at 62',
      'Last month of pay: December 2032',
      `${copy.laterStopRowWho}: Sam`,
      `${copy.profileRowYearlyPay}: ${copy.laterStopSamePay}`,
      `${copy.laterStopRowCovers}: ${copy.profileYes}`,
      `${copy.laterStopRowSpend}: ${copy.laterStopSpendNotAnswered}`,
    ])
  })

  it('a plan an edit elsewhere left waiting says which answer is missing', () => {
    expect(rows(withPeople({ plannedStop: { age: 63 } }, {}))[2]).toBe('Sam stops: Not answered yet')
    const other = rows(stopsAt({ age: 63 }, { age: 63 }, { ...couple, laterStop: { ...SAME_JOB, personIndex: 0 } }))
    expect(other.slice(4, 7)).toEqual([`${copy.laterStopRowWho}: Sam`, `${copy.profileRowYearlyPay}: Not answered yet`, `${copy.laterStopRowCovers}: Not answered yet`])
  })

  it('Goals shows the same stop and opens the same drawer, never "B9 finds the date"; someone who has stopped keeps their own', () => {
    const work = (d: ScenarioDraft) => goalsView(d, false).cards.slice(0, 2).map((c) => [c.rows[0]!.value, c.target.kind])
    expect(work(stopsAt({ age: 63 }, { year: 2033, month: 1 }, { ...couple, laterStop: SAME_JOB }))).toEqual([['Stops in May 2031, at 63', 'later-stop'], ['Stops in January 2033, at 62', 'later-stop']])
    expect(work(one).map(([, kind]) => kind)).toEqual(['later-stop', 'person'])
  })
})

describe('the drawer', () => {
  const open = (d: ScenarioDraft, readOnly = false) => {
    const { model, recompute } = profileStore(d)
    render(<DrawerFor target={{ kind: 'later-stop' }} model={model} open readOnly={readOnly} onClose={() => {}} onClosed={() => {}} finalFocus={() => null} />)
    return { model, recompute, save: () => fireEvent.click(screen.getAllByRole('button', { name: copy.profileDrawerSave })[0]!) }
  }
  const person = (name: string) => within(screen.getByRole('group', { name }))
  const enter = (name: string, box: string, text: string) => {
    const el = person(name).getByRole('textbox', { name: box })
    fireEvent.focus(el)
    fireEvent.change(el, { target: { value: text } })
    fireEvent.blur(el)
  }
  const way = (name: string, label: string) => fireEvent.click(person(name).getByRole('radio', { name: label }))

  it('reads each stop back as it is entered, and saves both', () => {
    const d = open(couple)
    enter('Alex', copy.stopBoxAge, '63')
    expect(screen.getByText('Alex stops in May 2031, at 63. April is the last month of pay.')).toBeInTheDocument()
    expect(screen.queryByText(copy.laterStopWhoLegend), 'the stops say who works longer').toBeNull()
    enter('Sam', copy.stopBoxAge, '63')
    expect(screen.getByText('After Alex stops, Sam works until October 2033.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: copy.laterStopJobSame }))
    fireEvent.click(screen.getByRole('radio', { name: copy.laterStopCoversYes }))
    d.save()
    expect(d.model.getSnapshot().draft).toEqual({ ...stopsAt({ age: 63 }, { age: 63 }), laterStop: SAME_JOB })
    expect(d.recompute).toHaveBeenCalledTimes(1)
  })

  it('a press on Sam’s choices lands though it commits Alex’s age: the line under Alex waits for the press', () => {
    vi.useFakeTimers()
    try {
      open(couple)
      const box = person('Alex').getByRole('textbox', { name: copy.stopBoxAge })
      const month = person('Sam').getByRole('radio', { name: copy.stopWayMonth })
      act(() => box.focus())
      fireEvent.change(box, { target: { value: '63' } })
      // A mouse press: the blur, and its commit, land before the release.
      fireEvent.pointerDown(month, { button: 0, isPrimary: true })
      act(() => box.blur())
      const line = 'Alex stops in May 2031, at 63. April is the last month of pay.'
      expect(screen.queryByText(line), 'nothing above Sam’s choices moves under the press').toBeNull()
      fireEvent.pointerUp(month)
      fireEvent.click(month)
      act(() => void vi.runAllTimers())
      expect(month).toBeChecked()
      expect(screen.getByText(line)).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('one stop of two saves nothing, and entering the other forgives the refusal', () => {
    const d = open(couple)
    enter('Alex', copy.stopBoxAge, '63')
    d.save()
    expect(person('Sam').getByRole('alert')).toHaveTextContent(copy.stopBothNeeded)
    expect(d.model.getSnapshot().draft).toBe(couple)
    enter('Alex', copy.stopBoxAge, '62')
    expect(person('Sam').queryByRole('alert'), 'the two are held to each other').toBeNull()
  })

  it('a switch to a way that can’t say the stop keeps it: Save refuses, and switching back shows it', () => {
    const d = open(withPeople({ plannedStop: { year: 2030, month: 1 } }, {}, one))
    way('Alex', copy.stopWayAge)
    expect(person('Alex').getByRole('textbox', { name: copy.stopBoxAge })).toHaveValue('')
    d.save()
    expect(person('Alex').getByRole('alert')).toHaveTextContent('January 2030')
    expect(d.recompute).not.toHaveBeenCalled()
    way('Alex', copy.stopWayMonth)
    expect(person('Alex').getByRole('textbox', { name: copy.stopBoxYear })).toHaveValue('2030')
  })

  it('text a box could not read blocks Save while it is on screen; after a switch the blank boxes are what is saved', () => {
    const d = open(one)
    enter('Alex', copy.stopBoxAge, '63½')
    d.save()
    expect(person('Alex').getByRole('alert')).toHaveTextContent(copy.profileInvalidAge)
    way('Alex', copy.stopWayMonth)
    way('Alex', copy.stopWayAge)
    expect(person('Alex').getByRole('textbox', { name: copy.stopBoxAge })).toHaveValue('')
    d.save()
    expect(d.model.getSnapshot().draft).toEqual(one)
  })

  it('Clear empties both stops, text a box could not read too, and brings back the saved answers', () => {
    const d = open(stopsAt({ age: 63 }, { age: 63 }, { ...couple, laterStop: SAME_JOB }))
    enter('Alex', copy.stopBoxAge, 'x')
    fireEvent.click(screen.getByRole('button', { name: copy.stopClearBoth }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Sam' })).toBeChecked()
    expect(screen.queryByRole('button', { name: copy.stopClearBoth })).toBeNull()
    d.save()
    expect(d.model.getSnapshot().draft).toEqual({ ...couple, laterStop: SAME_JOB })
  })

  it('looking at the other way changes nothing: closing asks nothing', () => {
    open(couple)
    way('Alex', copy.stopWayMonth)
    fireEvent.click(screen.getByRole('button', { name: copy.profileDrawerCancel }))
    expect(screen.queryByText(copy.profileUnsavedKeep)).toBeNull()
  })

  it('a stop already passed and not touched saves beside another edit', () => {
    const d = open(stopsAt({ age: 58 }, { age: 61 }, { ...couple, laterStop: { ...SAME_JOB, years: 4 } }))
    enter('Sam', copy.stopBoxAge, '62')
    d.save()
    expect(d.model.getSnapshot().draft.people.map((p) => p.plannedStop)).toEqual([{ age: 58 }, { age: 62 }])
  })

  it('one worker is asked about alone; a locked plan has no Clear', () => {
    open(withPeople({ plannedStop: { age: 63 } }, {}, one), true)
    expect(screen.getByText('Enter when Alex plans to stop working. Leave it blank, and B9 finds the date you can stop.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Sam' })).toBeNull()
    expect(screen.queryByRole('button', { name: copy.stopClearOne })).toBeNull()
  })
})

describe('a birth date that moves a stop says so before Save', () => {
  const moves = (d: ScenarioDraft, p: Partial<ReturnType<typeof personFormFrom>>) => {
    const seed = personFormFrom(d, 0)
    return birthYearMoves(d, 0, seed, { ...seed, ...p }).filter((l) => !l.includes('Social Security'))
  }
  const byAge = withPeople({ plannedStop: { age: 63 } }, {})
  it('the year, and the month alone', () => {
    expect(moves(byAge, { birthYear: 1966 })).toEqual(['With this birth date, Alex stops in May 2029, not May 2031.'])
    expect(moves(byAge, { birthMonth: 9 })).toEqual(['With this birth date, Alex stops in September 2031, not May 2031.'])
    expect(moves(withPeople({ plannedStop: { age: 63 }, birthMonth: undefined }, {}), { birthMonth: 9 })).toEqual(['With this birth date, Alex stops in September 2031, not January 2031.'])
  })
  it('a stop entered as a month and year stays where it is; so does one they are clearing by a move to retired', () => {
    expect(moves(withPeople({ plannedStop: { year: 2031, month: 5 } }, {}), { birthYear: 1966 })).toEqual([])
    expect(moves(byAge, { birthYear: 1966, workStatus: 'retired', retirementAge: 60 })).toEqual([])
  })
  it('a move to before the plan’s first year says what to do about it', () => {
    expect(moves(byAge, { birthYear: 1963 })).toEqual(['With this birth date, Alex stops in May 2026, not May 2031.', copy.errPlannedStopPassed])
  })
})
