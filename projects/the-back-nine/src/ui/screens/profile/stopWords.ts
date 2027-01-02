/**
 * src/ui/screens/profile/stopWords.ts: the stops they entered (`docs/plans/features/typed-stop-ages.md`, T1, T7 and T8), in words.
 * Pure. Whichever way a stop was entered, the card, the drawer and Goals say what B9 read: the month work stops, the age that
 * month, and the last month of pay.
 */
import { bothWork, plannedStopYear, typedStopsFor } from '@intake/laterStop'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { tablePerson } from '../../workbench/tableRun'
import { MONTH_ITEMS, monthYearWords } from './drawers/loanFields'

export interface StopWords {
  /** "Alex stops in May 2031, at 63. April is the last month of pay." */
  readonly sentence: string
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
  const said = (at: string): { readonly sentence: string; readonly row: string; readonly work: string } => ({
    sentence: `${slots.stopsLabel(who.label, who.you)} ${at}.`,
    row: `${at.charAt(0).toUpperCase()}${at.slice(1)}`,
    work: slots.stopsWork(at),
  })
  // An age with no birth year to count from: the plan waits for the birth year, and there is no month to name.
  if (year === undefined) return said(slots.stopAtAge('age' in stop ? stop.age : 0))
  const month = 'month' in stop ? stop.month : (p.birthMonth ?? 1)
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

/** Both stop in one year, so what is saved about a later job is not counted: what that leaves out, in words. Empty where nothing
 *  is saved that would have counted. */
export function sameYearNotes(d: ScenarioDraft): readonly string[] {
  const saved = d.laterStop
  const typed = typedStopsFor(d)
  if (saved === undefined || typed === undefined || typed.later !== undefined || !bothWork(d)) return []
  return [
    ...(saved.payReal !== undefined ? [slots.stopsSameYearJob(tablePerson(d, saved.personIndex, 0, 0).possessive)] : []),
    ...(saved.spendingStarts === 'first-stop' ? [slots.stopsSameYearExpenses(monthYearWords(d.startCalendarYear + typed.firstStop, Math.max(...typed.monthsByPerson) + 1))] : []),
  ]
}
