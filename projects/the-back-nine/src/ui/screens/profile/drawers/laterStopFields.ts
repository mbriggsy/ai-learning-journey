/**
 * src/ui/screens/profile/drawers/laterStopFields.ts: the pure half of two drawers: when each of them plans to stop working, with
 * who keeps working after the first stop (`docs/plans/features/typed-stop-ages.md`, U5; the separate-stops build's U4), and the
 * 59½ rule. A half-answered later stop is refused on Save, field by field, so a saved one is always whole.
 */
import { DATE_OFFSET_WINDOW_TOP, lastYearTried } from '@engine/dateSearch'
import { LATER_STOP_YEARS_MAX, LATER_STOP_YEARS_MIN, laterStopYearsInRange } from '@shared/incomeBounds'
import type { LaterStopV23, PlannedStop, SpendEntryPeriod, SpendingStart } from '@shared/model'
import { bothWork, plannedStopYear, typedStopsFor, withoutLaterStop, workingPeople } from '@intake/laterStop'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import type { FieldErrors } from './drawerSave'
import { MONTH_ITEMS, monthYearWords } from './loanFields'

type Built<K extends string> = { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<K> }

export interface LaterStopForm {
  /** Who keeps working: a person, nobody (their answer: they stop in the same year), or not answered yet, which runs as
   *  nobody and is never shown as their answer (his sit-down's note 37). */
  readonly who: 'nobody' | 0 | 1 | undefined
  readonly years: number | undefined
  readonly job: 'same' | 'smaller' | undefined
  /** The year's pay, however its box shows it (`payPeriod`). */
  readonly pay: number | undefined
  readonly payPeriod: SpendEntryPeriod
  readonly covers: boolean | undefined
  /** When their Retirement expenses start, or not answered yet: never owed, and then it runs as the second stop. */
  readonly spending: SpendingStart | undefined
}
export type LaterStopField = keyof LaterStopForm

export function laterStopFormFrom(d: ScenarioDraft): LaterStopForm {
  const s = d.laterStop
  if (s === undefined) return { who: d.stopTogether === true ? 'nobody' : undefined, years: undefined, job: undefined, pay: undefined, payPeriod: 'year', covers: undefined, spending: undefined }
  return { who: s.personIndex, years: s.years, job: s.payReal === undefined ? 'same' : 'smaller', pay: s.payReal, payPeriod: s.payPeriod ?? 'year', covers: s.coversBoth, spending: s.spendingStarts }
}

export function buildLaterStop(d: ScenarioDraft, seed: LaterStopForm, form: LaterStopForm): Built<LaterStopField> {
  if ((Object.keys(form) as LaterStopField[]).every((k) => form[k] === seed[k])) return { ok: true, draft: d }
  if (form.who === undefined) return { ok: true, draft: d }
  if (form.who === 'nobody') return { ok: true, draft: { ...withoutLaterStop(d), stopTogether: true } }
  const { who, years, job, pay, payPeriod, covers, spending } = form
  const fields: { -readonly [K in LaterStopField]?: string } = {}
  if (years === undefined || !laterStopYearsInRange(years)) fields.years = slots.laterStopYearsRange(LATER_STOP_YEARS_MIN.value, LATER_STOP_YEARS_MAX.value)
  if (job === undefined) fields.job = copy.laterStopJobNeeded
  if (job === 'smaller' && (pay === undefined || pay <= 0)) fields.pay = copy.laterStopPayNeeded
  if (covers === undefined) fields.covers = copy.laterStopCoversNeeded
  if (years === undefined || covers === undefined || Object.keys(fields).length > 0) return { ok: false, fields }
  const smaller = job === 'smaller' && pay !== undefined ? { payReal: pay, ...(payPeriod === 'month' ? { payPeriod: 'month' as const } : {}) } : {}
  const laterStop: LaterStopV23 = { personIndex: who, years, ...smaller, coversBoth: covers, ...(spending !== undefined ? { spendingStarts: spending } : {}) }
  return { ok: true, draft: { ...withoutLaterStop(d), laterStop } }
}

/** How someone says when they stop: an age (that birthday), or a month and year (the first month with no pay). */
export type StopWay = 'age' | 'month'

/** One person's boxes, all three always here so the dirty check compares like with like. Only the boxes of the way on screen hold
 *  anything. */
export interface StopBoxes {
  readonly age: number | undefined
  readonly year: number | undefined
  readonly month: number | undefined
}
export const NO_STOP: StopBoxes = { age: undefined, year: undefined, month: undefined }

export interface RetirementAgeForm extends LaterStopForm {
  readonly stops: readonly [StopBoxes, StopBoxes]
  /** What they entered the other way, where the way on screen can't say it exactly, so its boxes opened blank. Entering anything in
   *  those boxes drops it. */
  readonly kept: readonly [StopBoxes | undefined, StopBoxes | undefined]
}
export type StopField = `${'age' | 'month' | 'year'}${0 | 1}`
export type RetirementAgeField = LaterStopField | StopField
export type StopWays = readonly [StopWay, StopWay]

const isBlank = (b: StopBoxes): boolean => b.age === undefined && b.year === undefined && b.month === undefined
const stopIn = (b: StopBoxes): PlannedStop | undefined =>
  b.age !== undefined ? { age: b.age } : b.year !== undefined && b.month !== undefined ? { year: b.year, month: b.month } : undefined

const boxesOf = (stop: PlannedStop | undefined): StopBoxes => (stop === undefined ? NO_STOP : 'age' in stop ? { ...NO_STOP, age: stop.age } : { ...NO_STOP, year: stop.year, month: stop.month })
export const retirementAgeFormFrom = (d: ScenarioDraft): RetirementAgeForm => ({
  ...laterStopFormFrom(d),
  stops: [boxesOf(d.people[0].plannedStop), boxesOf(d.people[1]?.plannedStop)],
  kept: [undefined, undefined],
})
const wayOf = (p: PersonDraft | undefined): StopWay => (p?.plannedStop !== undefined && 'month' in p.plannedStop ? 'month' : 'age')
export const stopWaysFrom = (d: ScenarioDraft): StopWays => [wayOf(d.people[0]), wayOf(d.people[1])]

type Birth = Pick<PersonDraft, 'birthYear' | 'birthMonth'>
/** The same stop said the other way, or undefined where it can't be said exactly: January 2030 is no age for a May birthday. */
function saidTheOtherWay({ birthYear, birthMonth }: Birth, b: StopBoxes): StopBoxes | undefined {
  if (birthYear === undefined || birthMonth === undefined) return undefined
  if (b.age !== undefined) return { ...NO_STOP, year: birthYear + b.age, month: birthMonth }
  return b.year !== undefined && b.month === birthMonth && b.year > birthYear ? { ...NO_STOP, age: b.year - birthYear } : undefined
}

/** A switch to the other way, for one person. It shows the same stop only where that is exact, never the nearest age; until they
 *  enter something there, switching back shows what they entered. */
export function switchStopWay(birth: Birth, boxes: StopBoxes, kept: StopBoxes | undefined): { readonly boxes: StopBoxes; readonly kept: StopBoxes | undefined } {
  if (isBlank(boxes)) return { boxes: kept ?? NO_STOP, kept: undefined }
  const same = saidTheOtherWay(birth, boxes)
  return same === undefined ? { boxes: NO_STOP, kept: boxes } : { boxes: same, kept: undefined }
}

/** The plan with the stops these boxes hold, for everyone living who works: what Save writes and what the lines on screen read. A
 *  half-filled pair of boxes is no stop. */
export function withStops(d: ScenarioDraft, stops: RetirementAgeForm['stops']): ScenarioDraft {
  const working = workingPeople(d)
  const people = d.people.map((p, i) => {
    if (!working.includes(i)) return p
    const { plannedStop: _was, ...bare } = p
    const stop = stopIn(stops[i === 0 ? 0 : 1])
    return stop === undefined ? bare : { ...bare, plannedStop: stop }
  })
  return { ...d, people: people as unknown as ScenarioDraft['people'] }
}

/** Nobody has entered a stop, or begun one: B9 finds the date, and the drawer asks who works longer. */
export const noStops = (d: ScenarioDraft, form: RetirementAgeForm): boolean => workingPeople(d).every((i) => isBlank(form.stops[i === 0 ? 0 : 1]) && form.kept[i === 0 ? 0 : 1] === undefined)

const questionsOf = ({ stops: _stops, kept: _kept, ...questions }: RetirementAgeForm): LaterStopForm => questions
const NO_ANSWERS: LaterStopForm = { who: undefined, years: undefined, job: undefined, pay: undefined, payPeriod: 'year', covers: undefined, spending: undefined }
/** The answers about the later job, while stops are in: that job, its pay and its cover only where they are about the one those stops
 *  say works longer. When Retirement expenses start is the household's answer, so it stands whoever that is. */
export const laterAnswers = (form: RetirementAgeForm, person: 0 | 1): LaterStopForm => (form.who === person ? questionsOf(form) : { ...NO_ANSWERS, spending: form.spending })

/** What a blank pair of boxes still keeps, in words: "age 63", "January 2030", or the one box they filled. */
const keptWords = (b: StopBoxes): string =>
  b.age !== undefined ? slots.stopKeptAge(b.age) : b.month === undefined ? String(b.year) : b.year === undefined ? MONTH_ITEMS[b.month - 1]!.label : monthYearWords(b.year, b.month)

const sameStop = (a: PlannedStop | undefined, b: PlannedStop | undefined): boolean => {
  const [x, y] = [boxesOf(a), boxesOf(b)]
  return x.age === y.age && x.year === y.year && x.month === y.month
}

/**
 * The Retirement age drawer's Save (the typed ages' T2, T3 and T8).
 * With no stop entered it is the later stop's own ({@link buildLaterStop}), on a plan whose stops are cleared.
 * With both in, the later job is asked only where the stops fall in two different years, and written with the years those stops give.
 * Where they fall in one year the saved answers stay as they are, unread: trying ages never loses one.
 */
export function buildRetirementAge(d: ScenarioDraft, seed: RetirementAgeForm, form: RetirementAgeForm, ways: StopWays): Built<RetirementAgeField> {
  const working = workingPeople(d).map((i) => (i === 0 ? 0 : 1))
  const next = withStops(d, form.stops)
  if (noStops(d, form)) return bothWork(d) ? buildLaterStop(next, questionsOf(seed), questionsOf(form)) : { ok: true, draft: next }
  const fields: { -readonly [K in RetirementAgeField]?: string } = {}
  const yearBox = (i: 0 | 1): StopField => (ways[i] === 'age' ? `age${i}` : `year${i}`)
  for (const i of working) {
    const boxes = form.stops[i]
    const kept = form.kept[i]
    const planned = next.people[i]!.plannedStop
    const year = plannedStopYear(next.people[i]!)
    const first: StopField = ways[i] === 'age' ? `age${i}` : `month${i}`
    if (isBlank(boxes)) fields[first] = kept === undefined ? copy.stopBothNeeded : slots.stopKept(ways[i] === 'age' ? copy.stopWayMonth : copy.stopWayAge, keptWords(kept))
    else if (planned === undefined) {
      if (boxes.month === undefined) fields[`month${i}`] = copy.stopMonthNeeded
      else fields[`year${i}`] = copy.stopYearNeeded
    }
    // A stop already passed, and not touched here, never blocks a Save: the plan runs with it.
    else if (year !== undefined && year < d.startCalendarYear && !sameStop(planned, d.people[i]!.plannedStop)) fields[yearBox(i)] = slots.stopTooEarly(d.startCalendarYear)
    else if (boxes.age !== undefined && (boxes.age < 1 || boxes.age > 120)) fields[yearBox(i)] = copy.profileInvalidAge
  }
  if (Object.keys(fields).length > 0) return { ok: false, fields }
  const typed = typedStopsFor(next)
  const top = lastYearTried(d.startCalendarYear)
  if (typed === undefined) {
    // An age with no birth year to count from: nothing else can be asked yet, and a year no plan reaches is still refused.
    const beyond = working.find((i) => (plannedStopYear(next.people[i]!) ?? 0) > top + LATER_STOP_YEARS_MAX.value)
    return beyond === undefined ? { ok: true, draft: next } : { ok: false, fields: { [yearBox(beyond)]: slots.stopTooLate(top, working.length === 2) } }
  }
  if (typed.firstStop > DATE_OFFSET_WINDOW_TOP) {
    const firstToStop = working.find((i) => i !== typed.later?.personIndex)!
    return { ok: false, fields: { [yearBox(firstToStop)]: slots.stopTooLate(top, working.length === 2) } }
  }
  if (typed.later === undefined) return { ok: true, draft: next }
  const { personIndex, years } = typed.later
  if (years > LATER_STOP_YEARS_MAX.value) return { ok: false, fields: { [yearBox(personIndex)]: slots.stopTooFarApart(LATER_STOP_YEARS_MAX.value, d.startCalendarYear + typed.firstStop + LATER_STOP_YEARS_MAX.value) } }
  return buildLaterStop(next, NO_ANSWERS, { ...laterAnswers(form, personIndex), who: personIndex, years })
}

export interface HoldForm {
  readonly held: boolean
}
export type HoldField = keyof HoldForm

/** Income's "Income you don't spend" (lane G): the one drawer whose answer can be cleared again, since blank is a state the
 *  plan runs on. */
export type RetiredIncomeForm = { readonly left: ScenarioDraft['retiredIncomeLeft'] }
export type RetiredIncomeField = 'left'
export function buildRetiredIncome(d: ScenarioDraft, seed: RetiredIncomeForm, form: RetiredIncomeForm): Built<RetiredIncomeField> {
  if (form.left === seed.left) return { ok: true, draft: d }
  const { retiredIncomeLeft: _gone, ...rest } = d
  return { ok: true, draft: form.left === undefined ? rest : { ...rest, retiredIncomeLeft: form.left } }
}

export const holdFormFrom = (d: ScenarioDraft): HoldForm => ({ held: d.retirementAccountsHeld === true })

export function buildHold(d: ScenarioDraft, seed: HoldForm, form: HoldForm): Built<HoldField> {
  if (form.held === seed.held) return { ok: true, draft: d }
  if (form.held) return { ok: true, draft: { ...d, retirementAccountsHeld: true } }
  const { retirementAccountsHeld: _gone, ...rest } = d
  return { ok: true, draft: rest }
}
