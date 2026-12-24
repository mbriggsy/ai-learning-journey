/**
 * src/ui/birthMonthWords.ts: whose birth month is still blank, in the household's words. A blank month is never "still
 * needed": B9 counts a claim year as a full one until it is in, and every place that says so names it here.
 */
import type { LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { slots } from './copy'
import { monthYearWords } from './screens/profile/drawers/loanFields'
import { tablePerson, type TableMeta } from './workbench/tableRun'

/** "Alex’s birth month", or "both birth months": the ask, for whoever is named. */
export const birthMonthsOf = (possessives: readonly string[]): string => slots.birthMonthAsk(possessives)

/** Whoever's month is blank in a draft. */
export const blankBirthMonths = (d: ScenarioDraft): readonly number[] => d.people.flatMap((p, i) => (p.birthMonth === undefined ? [i] : []))

/** The ask for whoever is blank in a draft. */
export const birthMonthAskFor = (d: ScenarioDraft): string => birthMonthsOf(blankBirthMonths(d).map((i) => tablePerson(d, i as 0 | 1, 0, 0).possessive))

const upperFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** A claim year's own note, by its row: until the birth month is in, that B9 counts the whole year; then, when the first
 *  payment comes (a December birthday's is the next January), or can, where someone's pay can still hold it back. Nothing
 *  for a year they are not living in, and no first payment for a survivor, who is already paid. */
export function claimYearNotes(meta: TableMeta, r: LedgerYearRow): readonly string[] {
  const here = (meta.claims ?? []).filter((c) => c.t === r.t && r.alive[c.person] === true)
  const blank = here.filter((c) => c.start === undefined).map((c) => meta.people[c.person]!.possessive)
  return [
    ...here.flatMap((c) => (c.start === undefined || !r.alive.every(Boolean) ? [] : [(c.start.payCanHold ? slots.birthMonthFirstPaymentHeld : slots.birthMonthFirstPayment)(upperFirst(meta.people[c.person]!.possessive), monthYearWords(c.start.checkYear, c.start.checkMonth))])),
    ...(blank.length > 0 ? [slots.birthMonthBlank(birthMonthsOf(blank))] : []),
  ]
}
