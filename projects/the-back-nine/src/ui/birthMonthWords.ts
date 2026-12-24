/**
 * src/ui/birthMonthWords.ts: whose birth month is still blank, in the household's words. A blank month is never "still
 * needed": B9 counts a claim year as a full one until it is in, and every place that says so names it here.
 */
import type { LedgerYearRow } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from './copy'
import { monthYearWords } from './screens/profile/drawers/loanFields'
import { tablePerson, type SurvivorBenefitAhead, type TableMeta } from './workbench/tableRun'

/** "Alex’s birth month", or "both birth months": the ask, for whoever is named. */
export const birthMonthsOf = (possessives: readonly string[]): string => slots.birthMonthAsk(possessives)

/** Whoever's month is blank in a draft. */
export const blankBirthMonths = (d: ScenarioDraft): readonly number[] => d.people.flatMap((p, i) => (p.birthMonth === undefined ? [i] : []))

/** The ask for whoever is blank in a draft. */
export const birthMonthAskFor = (d: ScenarioDraft): string => birthMonthsOf(blankBirthMonths(d).map((i) => tablePerson(d, i as 0 | 1, 0, 0).possessive))

const upperFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** A claim year's own note, by its row: until the birth month is in, that B9 counts the whole year; then, when the first
 *  payment comes (a December birthday's is the next January), or can, where someone's pay can still hold it back. Nothing
 *  for a year they are not living in, and no first payment for a survivor, who is already paid. On a plan for the one who is
 *  left, a claim made while the survivor benefit is paid is {@link survivorYearNotes}'. `rows`: the table's own, for the year before
 *  and the year after. */
export function claimYearNotes(meta: TableMeta, r: LedgerYearRow, rows: readonly LedgerYearRow[]): readonly string[] {
  const survivor = meta.survivorBenefit
  const here = (meta.claims ?? []).filter((c) => c.t === r.t && r.alive[c.person] === true && (survivor === undefined || c.t < survivor.from))
  const blank = here.filter((c) => c.start === undefined).map((c) => meta.people[c.person]!.possessive)
  return [
    ...here.flatMap((c) => (c.start === undefined || !r.alive.every(Boolean) ? [] : [(c.start.payCanHold ? slots.birthMonthFirstPaymentHeld : slots.birthMonthFirstPayment)(upperFirst(meta.people[c.person]!.possessive), monthYearWords(c.start.checkYear, c.start.checkMonth))])),
    ...(blank.length > 0 ? [slots.birthMonthBlank(birthMonthsOf(blank))] : []),
    ...(survivor === undefined ? [] : survivorYearNotes(meta, survivor, r, rows)),
  ]
}

/** The one who is left is paid the larger of two benefits: the year the survivor benefit starts, and the year their own takes
 *  its place. Where it never does, their own start age changes nothing, and nothing is said of it. */
function survivorYearNotes(meta: TableMeta, s: SurvivorBenefitAhead, r: LedgerYearRow, rows: readonly LedgerYearRow[]): readonly string[] {
  if (r.alive[0] !== true) return []
  const paidIn = (t: number): boolean => (rows.find((x) => x.t === t)?.socialSecurity ?? 0) > 0
  const blank = slots.birthMonthBlank(birthMonthsOf([meta.people[0]!.possessive]))
  // Pay can hold all of a year back: then nothing starts in it, and the first year paid says so instead.
  if (r.t === 0 && s.skipsFirstYear === true) return [slots.survivorBenefitNextYear(s.who, paidIn(s.from) ? meta.startCalendarYear + s.from : null)]
  if (!paidIn(r.t)) return []
  if (r.t > 0 && r.t >= s.from && (s.ownFrom === undefined || r.t < s.ownFrom)) {
    if (r.t > s.from) return paidIn(r.t - 1) ? [] : [copy.survivorBenefitStarts]
    return [
      ...(s.overOwn === true && paidIn(r.t - 1) ? [copy.survivorBenefitReplacesOwn] : s.skipsFirstYear === true ? [] : [copy.survivorBenefitStarts]),
      ...(s.byBirthday === true && meta.people[0]!.birthMonth === undefined ? [blank] : []),
    ]
  }
  if (r.t !== s.ownFrom) return []
  const start = meta.claims?.[0]?.start
  if (start === undefined) return [copy.ownBenefitReplacesSurvivor, blank]
  return [(start.payCanHold ? slots.ownBenefitReplacesSurvivorHeld : slots.ownBenefitReplacesSurvivorIn)(monthYearWords(start.checkYear, start.checkMonth))]
}
