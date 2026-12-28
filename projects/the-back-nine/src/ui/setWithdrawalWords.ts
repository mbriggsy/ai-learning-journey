/**
 * Set withdrawals in words: the one home the tray, Settings and Cash Flows' year notes read, so an account group and a figure
 * never have two names.
 */
import type { SetWithdrawal, SetWithdrawalPot } from '@shared/model'
import { KIND_TO_BUCKET } from '@intake/intakeMap'
import { lastYearOf, setWithdrawalLeftOut, setWithdrawalOpens } from '@intake/setWithdrawals'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from './copy'
import { formatEnteredDollar } from './money'
import { enteredAccountName, tablePerson } from './workbench/tableRun'

/** An account group in a sentence: "Alex’s pre-tax accounts", "your Roth accounts", "your brokerage and bank accounts". */
export function setSourceWords(pot: SetWithdrawalPot, possessive: string | undefined): string {
  if (pot === 'pretax') return slots.setSourcePretax(possessive ?? 'your')
  return pot === 'roth' ? copy.setSourceRoth : copy.setSourceTaxable
}
const possessiveOf = (d: ScenarioDraft, i: number | undefined): string | undefined => (i === undefined ? undefined : tablePerson(d, i, 0, 0).possessive)
export const setSourceOf = (d: ScenarioDraft, w: Pick<SetWithdrawal, 'pot' | 'personIndex'>): string => setSourceWords(w.pot, possessiveOf(d, w.personIndex))

/** "$20,000 a year from your Roth accounts, from 2030 to 2034". */
export const setWithdrawalSaid = (d: ScenarioDraft, w: SetWithdrawal): string =>
  slots.setWithdrawalSaid(formatEnteredDollar(w.amountReal), setSourceOf(d, w), w.firstYear, lastYearOf(w))

/** The entered accounts of one group by name, in the entered order. */
export const setSourceAccounts = (d: ScenarioDraft, w: Pick<SetWithdrawal, 'pot' | 'personIndex'>): readonly string[] =>
  d.enteredAccounts.filter((a) => KIND_TO_BUCKET[a.kind] === w.pot && (w.pot !== 'pretax' || a.ownerIndex === w.personIndex)).map((a) => enteredAccountName(d, a))

/** What a set withdrawal's years do that its boxes don't say: that they are over (the plan has moved past them), the years B9 leaves out before 60, and its end at a death. */
export function setWithdrawalYearNotes(d: ScenarioDraft, w: SetWithdrawal): readonly string[] {
  if (lastYearOf(w) < d.startCalendarYear) return [slots.setWithdrawalPassed(d.startCalendarYear)]
  const out = setWithdrawalLeftOut(d, w)
  const who = (i: number) => tablePerson(d, i, 0, 0)
  return [
    ...(out === null ? [] : [slots.setWithdrawalLeftOut(out.years, who(out.personIndex).mid, who(out.personIndex).you)]),
    ...(w.pot === 'pretax' ? [slots.setWithdrawalEnds(who(w.personIndex).mid, who(w.personIndex).you)] : []),
  ]
}

/** Why a first year is too early, or null. */
export function setWithdrawalTooEarly(d: ScenarioDraft, w: SetWithdrawal): string | null {
  const opens = setWithdrawalOpens(d, w)
  if (opens === null || w.firstYear >= opens.year) return null
  const p = tablePerson(d, opens.personIndex, 0, 0)
  return slots.setWithdrawalTooEarly(p.mid, p.you, opens.year)
}
