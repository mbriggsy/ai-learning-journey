/**
 * src/ui/screens/profile/drawers/familyFields.ts: Family's two drawers, their pure half (Act 6 · RC13a): a person (the
 * Client and Co-client cards) and the home state. Each is a form seeded from the draft at open, a builder that writes
 * the draft the way the walk's own step writes it (`questions.tsx`'s names and work steps, its state step), and the map
 * from a sanity rule's field to the drawer's own field.
 *
 * A builder writes only the fields the form changed from its seed: a field left alone is never rewritten (a figure the
 * box rounds for display is never written back over the exact one), so a Save with nothing changed moves nothing.
 */
import { personField, type FieldPath } from '@intake/sanity'
import { onLaterJob, plannedStopYear, withoutLaterStop, withoutPretaxPremiums, workingPeople } from '@intake/laterStop'
import { formatMoney } from '@intake/moneyFormat'
import { writeOwnCoverFacts } from '@intake/steps'
import type { IncomeStream, RetirementState, Sex, WorkStatus } from '@shared/model'
import { everDeposits } from '@shared/depositSteps'
import type { PersonDraft, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { movedToYear } from '../../../planMove'
import { tablePerson } from '../../../workbench/tableRun'
import { incomeCardName } from '../profileView'
import type { FieldErrors } from './drawerSave'
import { writeOwnWorkInvest } from './incomeFields'
import { monthYearWords } from './loanFields'
import { buildPassed, passedFormFrom, type PassedField, type PassedForm } from './passedFields'

export interface PersonForm {
  readonly name: string | undefined
  readonly birthYear: number | undefined
  /** 1 to 12, or blank: optional, and never still needed. */
  readonly birthMonth: number | undefined
  readonly sex: Sex | undefined
  readonly workStatus: WorkStatus | undefined
  readonly retirementAge: number | undefined
  /** This person has passed ({@link PassedForm}); undefined, they are living. */
  readonly passed: PassedForm | undefined
}

export type PersonField = 'name' | 'birthYear' | 'birthMonth' | 'sex' | 'workStatus' | 'retirementAge' | PassedField

export function personFormFrom(d: ScenarioDraft, i: 0 | 1): PersonForm {
  const p = d.people[i]!
  return { name: p.name, birthYear: p.birthYear, birthMonth: p.birthMonth, sex: p.sex, workStatus: p.workStatus, retirementAge: p.retirementAge, passed: passedFormFrom(d, i) }
}

const changed = <F>(form: F, seed: F, k: keyof F): boolean => form[k] !== seed[k]

export type PersonPlace = 'profile' | 'first-setup' | 'setup-again'

/** One person's edit, written as the walk writes it: the name trimmed (the field's own commit); `currentAge` derived
 *  ONCE from the birth year (the names step's whole-year convention); a move to working clears the stop age and re-opens
 *  the pay question and the investment income while working (milestone 3's review, X5: a retired person's slot holds the
 *  forced $0, never an answer), a move to retired zeroes the pay (the work step's zeroing); the stop age only for a
 *  retired person.
 *
 *  A birth year moved rewrites `birthYear` and `currentAge` and nothing else: the claim age and every income stream's ages
 *  are ages the household typed, and the draft does not record whether they meant the age or its calendar year. The
 *  drawer names what the move would shift before Save instead (`birthYearMoves`, milestone 3's review, round 2). */
export function buildPerson(
  d: ScenarioDraft,
  i: 0 | 1,
  seed: PersonForm,
  form: PersonForm,
  thisYear: number = d.startCalendarYear,
  /** Where the drawer opened: over Profile, in the first-run setup (a plan never saved), or in a saved plan's setup walked again. */
  place: PersonPlace = 'profile',
): { readonly ok: true; readonly draft: ScenarioDraft; readonly base?: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<PersonField> } {
  let p: PersonDraft = { ...d.people[i]! }
  if (changed(form, seed, 'name')) p = { ...p, name: form.name }
  if (changed(form, seed, 'birthYear')) {
    p = { ...p, birthYear: form.birthYear, currentAge: form.birthYear === undefined ? undefined : d.startCalendarYear - form.birthYear }
  }
  if (changed(form, seed, 'birthMonth')) {
    // Blank takes the key away, never an `undefined` one: absence is what reads as "no month given".
    const { birthMonth: _was, ...bare } = p
    p = form.birthMonth === undefined ? bare : { ...bare, birthMonth: form.birthMonth }
  }
  if (changed(form, seed, 'sex')) p = { ...p, sex: form.sex }
  if (changed(form, seed, 'workStatus') && form.workStatus !== undefined) {
    // How the pay and the outside interest were shown goes with the figures this move clears (schema version 23), and so do the
    // changes of that pay (schema version 52) and the stop they planned (schema version 53): someone who has stopped has
    // none, and a new job starts with none.
    const { payPeriod: _pay, workInvestPeriod: _interest, paySteps: _steps, plannedStop: _planned, ...bare } = p
    p =
      form.workStatus === 'working'
        ? { ...bare, workStatus: 'working', retirementAge: undefined, earnedIncomeReal: undefined }
        : { ...bare, workStatus: 'retired', earnedIncomeReal: 0 }
  }
  const status = form.workStatus ?? p.workStatus
  if (status === 'retired' && (changed(form, seed, 'retirementAge') || changed(form, seed, 'workStatus'))) {
    p = { ...p, retirementAge: form.retirementAge }
  }
  const people: [PersonDraft, PersonDraft] = [d.people[0], d.people[1]!]
  people[i] = p
  let next: ScenarioDraft = { ...d, people }
  // X5: the move to working re-asks the investment income while working (the one writer, which re-zeroes a retired slot).
  if (changed(form, seed, 'workStatus') && form.workStatus === 'working' && d.health.workingYearInvestmentByPerson?.[i] !== undefined) {
    next = writeOwnWorkInvest(next, i, undefined)
  }
  // Whether the one who stopped could join the plan at work, and their income, are answers about one person and one job.
  if (changed(form, seed, 'workStatus') && (d.health.couldJoinPlanAtWork !== undefined || d.health.stoppedInvestmentIncome !== undefined)) {
    next = writeOwnCoverFacts(next, { couldJoin: undefined, stoppedIncome: undefined })
  }
  // Premiums taken from this person's pay are asked again with the pay.
  if (changed(form, seed, 'workStatus')) next = withoutPretaxPremiums(next, i)
  // The separate-stops build's U4: with one of them retired there is no first stop to work past. What was saved about the other one's
  // later job has begun, so it is written on the plan first ({@link jobMoves} says so before Save).
  if (changed(form, seed, 'workStatus') && form.workStatus === 'retired') next = withoutLaterStop(afterStopOf(next, i))
  // An age they reach after the plan's first year, by the calendar's own year: the plan has to move before it can hold it. A plan
  // never saved has no drawer that takes the same balances again, so this Save moves it, as its pick-up would, and then makes the edit: a
  // line counted from the stop must move by the plan as it stood. A SAVED plan never moves here, its balances being last year's.
  if (status === 'retired' && p.birthYear !== undefined && p.retirementAge !== undefined && p.retirementAge > d.startCalendarYear - p.birthYear && p.retirementAge <= thisYear - p.birthYear) {
    if (place === 'first-setup') {
      const base = movedToYear(d, thisYear, 'pick-up')
      const built = buildPerson(base, i, seed, form, thisYear)
      return built.ok ? { ...built, base } : built
    }
    return { ok: false, fields: { retirementAge: slots.passedYearMoveFirst(d.startCalendarYear, thisYear, place === 'setup-again') } }
  }
  return buildPassed(next, i, seed.passed, form.passed, thisYear)
}

/** The saved answer about the other one's later job, where person `i` is the first to stop: what `i` stopping brings about. */
const laterJobBeside = (d: ScenarioDraft, i: 0 | 1): ScenarioDraft['laterStop'] => (d.laterStop?.personIndex === 1 - i && workingPeople(d).includes(1 - i) ? d.laterStop : undefined)

/** The plan once person `i` has stopped and the other one works on: that one on the smaller job they entered, never back on the main
 *  job's pay. Where Retirement expenses start at the first stop, the working year's cost goes too, so the plan asks for it again:
 *  kept, it would charge what a year cost before they started. */
function afterStopOf(d: ScenarioDraft, i: 0 | 1): ScenarioDraft {
  const job = laterJobBeside(d, i)
  if (job === undefined) return d
  const next = onLaterJob(d, 1 - i, job)
  if (job.spendingStarts !== 'first-stop' || next.workingYearCost === undefined) return next
  const { workingYearCost: _asked, ...rest } = next
  return rest
}

/** What a move to retired does to the other one's job and to the working year's cost, before Save ({@link afterStopOf}). */
export function jobMoves(d: ScenarioDraft, i: 0 | 1, seed: PersonForm, form: PersonForm): readonly string[] {
  const job = form.workStatus === 'retired' && changed(form, seed, 'workStatus') ? laterJobBeside(d, i) : undefined
  if (job === undefined) return []
  const other = tablePerson(d, 1 - i, 0, 0)
  const deposits = d.enteredAccounts.some((a) => a.ownerIndex === 1 - i && everDeposits(a))
  return [
    ...(job.payReal !== undefined ? [slots.saveCountsLaterJob(other.possessive, formatMoney(Math.round(job.payReal))), slots.saveDropsMainPay(other.possessive, deposits)] : []),
    ...(job.spendingStarts === 'first-stop' && d.workingYearCost !== undefined ? [slots.saveAsksWorkingCost(other.mid, other.you)] : []),
  ]
}

/** Is a stream paying at the owner's `age`: started, and not past its last paying age (`endAge`). */
const payingAt = (s: IncomeStream, age: number): boolean => s.startAge <= age && (s.endAge === undefined || s.endAge >= age)

/** A stop entered as an age moves with the birth date it is counted from; one entered as a month and year stays where it is. Where
 *  the new month is before the plan's first year, the plan runs as stopped, and the line says what to do about it. */
function stopMoves(d: ScenarioDraft, after: ScenarioDraft, i: 0 | 1): string[] {
  const [was, now] = [d.people[i], after.people[i]]
  const [from, to] = [was === undefined ? undefined : plannedStopYear(was), now === undefined ? undefined : plannedStopYear(now)]
  if (was === undefined || now === undefined || from === undefined || to === undefined || now.plannedStop === undefined || !('age' in now.plannedStop)) return []
  const [old, next] = [monthYearWords(from, was.birthMonth ?? 1), monthYearWords(to, now.birthMonth ?? 1)]
  if (old === next) return []
  const who = tablePerson(after, i, 0, 0)
  return [slots.profileMoveStop(who.mid, who.you, next, old), ...(to < after.startCalendarYear ? [copy.errPlannedStopPassed] : [])]
}

/** What a birth date moved from one known one to another would shift, in the household's words, before Save (milestone
 *  3's review, round 2; the drawer's notice, never blocking): the month of a stop entered as an age (a birth month alone moves that,
 *  and nothing else here), the Social Security claim's calendar year (the typed claim
 *  AGE stays), and each of this person's income streams whose "paying now" reading flips at the new age (one that would
 *  start later, start now, stop, or pay again). An age here is the one reached in the plan's first year, which can still be a birthday
 *  ahead: a start at it, or an end one year back, names the year, never "now" or "ended" (as the Income card does, `endedWords`).
 *  Nothing is rewritten; empty where nothing moves. */
export function birthYearMoves(d: ScenarioDraft, i: 0 | 1, seed: PersonForm, form: PersonForm): readonly string[] {
  const was = seed.birthYear
  const now = form.birthYear
  // Nothing of someone who has passed is still to come.
  if (was === undefined || now === undefined || (was === now && seed.birthMonth === form.birthMonth) || form.passed !== undefined) return []
  const built = buildPerson(d, i, seed, form)
  const after = built.ok ? built.draft : d // names read from the edit (a name changed in the same Save)
  const lines: string[] = stopMoves(d, after, i)
  if (was === now) return lines
  const claimAge = d.people[i]!.socialSecurityClaimAge
  if (claimAge !== undefined) {
    lines.push(slots.profileMoveClaimYear(slots.profileSocialSecurityOf(tablePerson(after, i, 0, 0).possessive), now + claimAge, was + claimAge, claimAge))
  }
  const oldAge = d.startCalendarYear - was
  const newAge = d.startCalendarYear - now
  for (const s of d.incomeStreams) {
    if (s.ownerIndex !== i) continue
    const before = payingAt(s, oldAge)
    if (before === payingAt(s, newAge)) continue
    const name = incomeCardName(after, s)
    if (before) {
      lines.push(s.startAge > newAge ? slots.profileMoveStartsLater(name, now + s.startAge) : s.endAge === newAge - 1 ? slots.profileMoveEndedBefore(name, s.endAge, d.startCalendarYear) : slots.profileMoveEnded(name, s.endAge!))
    } else {
      const thisYear = s.startAge === newAge
      if (s.startAge > oldAge) lines.push(thisYear ? slots.profileMoveStartsSooner(name, now + s.startAge, was + s.startAge) : slots.profileMovePaysNow(name, was + s.startAge))
      else lines.push(thisYear ? slots.profileMovePaysThisYear(name, d.startCalendarYear, s.endAge === newAge, s.endAge!) : slots.profileMovePaysAgain(name, s.endAge!))
    }
  }
  return lines
}

/** The rules' fields this drawer owns: the birth year (birth year in the future, an age past the model's table) and the
 *  stop age (a retired person's stop age in the future). */
export function ownPersonField(i: 0 | 1): (field: FieldPath) => PersonField | null {
  return (field) => (field === personField(i, 'birthYear') ? 'birthYear' : field === personField(i, 'retirementAge') ? 'retirementAge' : null)
}

export interface StateForm {
  readonly state: RetirementState | undefined
}

export const stateFormFrom = (d: ScenarioDraft): StateForm => ({ state: d.retirementState })

/** The state step's write: the picked state, or nothing (an unanswered state stays absent: never a default). */
export function buildState(d: ScenarioDraft, seed: StateForm, form: StateForm): { readonly ok: true; readonly draft: ScenarioDraft } {
  if (form.state === undefined || form.state === seed.state) return { ok: true, draft: d }
  return { ok: true, draft: { ...d, retirementState: form.state } }
}

export const ownNothing = (): null => null
