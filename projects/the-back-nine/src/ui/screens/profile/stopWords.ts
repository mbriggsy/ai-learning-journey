/**
 * src/ui/screens/profile/stopWords.ts: the stops they entered (`docs/plans/features/typed-stop-ages.md`, T1, T7 and T8), in words.
 * Pure. Whichever way a stop was entered, the card, the drawer and Goals say what B9 read: the month work stops, the age that
 * month, and the last month of pay.
 */
import { bothWork, firstMonthOff, jobOverFrom, laterJobNow, plannedStopYear, typedStopsFor, worksPastFirstStop } from '@intake/laterStop'
import { formatMoney } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { tablePerson } from '../../workbench/tableRun'
import { MONTH_ITEMS, monthYearWords } from './drawers/loanFields'

export interface StopWords {
  /** "Alex stops in May 2031, at 63. April is the last month of pay." */
  readonly sentence: string
  /** The same with no word about pay: "Alex stops in May 2031, at 63." */
  readonly brief: string
  /** The same as a card's rows, "Alex stops" and "Last month of pay": "In May 2031, at 63" and "April 2031". */
  readonly row: string
  readonly lastPay?: string
  /** The same beside "Work", with no pay line: "Stops in May 2031, at 63". */
  readonly work: string
  /** What a blank birth month costs, where the stop was entered as an age. */
  readonly blankMonth?: string
}

/** One person's stop in words, or undefined where they entered none. */
export function stopWords(d: ScenarioDraft, i: number): StopWords | undefined {
  const p = d.people[i]
  const stop = p?.plannedStop
  if (p === undefined || stop === undefined) return undefined
  const who = tablePerson(d, i, 0, 0)
  const year = plannedStopYear(p)
  const said = (at: string): { readonly sentence: string; readonly brief: string; readonly row: string; readonly work: string } => {
    const brief = `${slots.stopsLabel(who.label, who.you)} ${at}.`
    return { sentence: brief, brief, row: `${at.charAt(0).toUpperCase()}${at.slice(1)}`, work: slots.stopsWork(at) }
  }
  // An age with no birth year to count from: the plan waits for the birth year, and there is no month to name.
  if (year === undefined) return said(slots.stopAtAge('age' in stop ? stop.age : 0))
  const month = firstMonthOff(p)
  const when = monthYearWords(year, month)
  const at =
    p.birthYear === undefined
      ? slots.stopIn(when)
      : p.birthMonth === undefined
        ? slots.stopInYearTurning(when, who.mid, who.you, year - p.birthYear)
        : slots.stopInAt(when, year - p.birthYear - (month < p.birthMonth ? 1 : 0))
  const words = said(at)
  if (year < d.startCalendarYear) return { ...words, sentence: `${words.sentence} ${copy.stopPassedNoPay}`, row: `${words.row}. ${copy.stopPassedNoPay}` }
  const lastPay = month === 1 ? monthYearWords(year - 1, 12) : monthYearWords(year, month - 1)
  return {
    ...words,
    sentence: `${words.sentence} ${slots.stopLastPay(month === 1 ? lastPay : MONTH_ITEMS[month - 2]!.label)}`,
    lastPay,
    ...('age' in stop && p.birthMonth === undefined ? { blankMonth: slots.stopBlankMonth(who.possessive, year) } : {}),
  }
}

/** The one who works longer, and the month they stop, off the stops entered: "Sam" and "January 2034". Undefined where both stop in
 *  one year, or no stop is in. */
export function lastToStop(d: ScenarioDraft): { readonly personIndex: 0 | 1; readonly until: string } | undefined {
  const typed = typedStopsFor(d)
  if (typed?.later === undefined) return undefined
  const { personIndex, years } = typed.later
  return { personIndex, until: monthYearWords(d.startCalendarYear + typed.firstStop + years, typed.monthsByPerson[personIndex]! + 1) }
}

/** What stands by a change of pay or of a deposit that the entered stop comes before, or null where it happens. */
export function changeNeverHappens(d: ScenarioDraft, i: number, fromYear: number | undefined): string | null {
  const over = jobOverFrom(d, i)
  return fromYear === undefined || over === undefined || fromYear < over ? null : slots.changeAfterStop(tablePerson(d, i, 0, 0).possessive)
}

/** "Alex has stopped", beside what B9 counts for person `on`, who works on; with Alex gone from the plan, the stop alone. */
function whyOnLaterJob(d: ScenarioDraft, on: 0 | 1): string {
  const first = tablePerson(d, 1 - on, 0, 0)
  return d.passed === undefined ? slots.hasStopped(first.label, first.you) : copy.firstStopCame
}

/** Beside the pay of someone already on the smaller job they entered: the pay B9 counts in place of it. Null where the two are one
 *  figure, and for everyone else. */
export function laterJobPayNote(d: ScenarioDraft, i: 0 | 1): string | null {
  const pay = laterJobNow(d, i)?.payReal
  return pay === undefined || pay === d.people[i]!.earnedIncomeReal ? null : slots.salaryLaterJob(whyOnLaterJob(d, i), formatMoney(Math.round(pay)))
}

/** What B9 does with the saved answer about a later job where the run has no later stop to read: the first stop has come, so that job
 *  is the one it counts; or both stop in one year, so it counts none of it. Empty where nothing is saved that would change a figure.
 *  One stop passed beside one in the plan's first year is never "the same year": the two were entered in different ones. */
export function laterJobNotes(d: ScenarioDraft): readonly string[] {
  const saved = d.laterStop
  const typed = typedStopsFor(d)
  if (saved === undefined || typed === undefined) return []
  const on = worksPastFirstStop(d)
  const job = on === undefined ? undefined : laterJobNow(d, on)
  if (on !== undefined && job !== undefined) {
    const why = whyOnLaterJob(d, on)
    return [
      ...(job.payReal !== undefined ? [slots.laterJobCounted(why, tablePerson(d, on, 0, 0).possessive, formatMoney(Math.round(job.payReal)))] : []),
      ...(job.spendingStarts === 'first-stop' ? [slots.laterJobCosts(why)] : []),
    ]
  }
  if (typed.later !== undefined || typed.passed.length > 0 || !bothWork(d)) return []
  return [
    ...(saved.payReal !== undefined ? [slots.stopsSameYearJob(tablePerson(d, saved.personIndex, 0, 0).possessive)] : []),
    ...(saved.spendingStarts === 'first-stop' ? [slots.stopsSameYearExpenses(monthYearWords(d.startCalendarYear + typed.firstStop, Math.max(...typed.monthsByPerson) + 1))] : []),
  ]
}
