/**
 * src/ui/screens/profile/drawers/pastMonthFields.ts: the month drawer's fields (Dashboard → Past Spending): which boxes one
 * month shows, what a press on "There is nothing more to enter" writes, and the Save. Pure; `PastMonthDrawer.tsx` draws it.
 *
 * NOTHING IS ENTERED FOR HIM but the $0s that press writes, in sight, in each blank box. Last month's figure is only words
 * under a box. While the box is checked no blank is left on a line he had: one he clears goes back to $0.
 *
 * NO RUN. The Save is `model.update` alone, never `saveEdit`, which asks for a new answer: no run reads a past month.
 */
import { PAST_CATEGORIES_MAX, PAST_DOLLARS_MAX, PAST_NAME_MAX } from '@shared/nameBounds'
import { foldedLineAmount, spendLeaveOutFor } from '@intake/budgetForm'
import { isDateRoute } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import { monthIndex, monthOfDay, monthOfIndex, monthRecord, pastBoxes, pastSpendingOf, sameName, spentElsewhere, withPastMonth, type PastBox } from '@intake/pastSpending'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../../copy'
import { pastMonthWords } from '../../dashboard/pastSpendingView'
import { runsOn } from '../forOne'
import type { FieldErrors } from './drawerSave'

export interface MonthBox extends PastBox {
  /** Its name, with the line's amount (or its place) where two share one. */
  readonly label: string
  /** Last month's figure, in words. */
  readonly last: string | null
  /** He can take it off the list: his own, or one of a card he may stop using. `delete` where it never held a figure. */
  readonly off: 'hide' | 'delete' | null
}

export interface MonthForm {
  /** Whole dollars by box key. A key that is not here is a blank box. */
  readonly figures: Readonly<Record<string, number>>
  readonly finished: boolean
  /** The boxes the press filled with $0, so taking the check off clears them again. */
  readonly filled: readonly string[]
  readonly added: readonly { readonly key: string; readonly name: string }[]
  readonly hidden: Readonly<Record<string, boolean>>
  readonly deleted: readonly string[]
}

/** The boxes of one month: the list, less a hidden line with no figure in it. */
export function monthBoxes(d: ScenarioDraft, month: string): readonly MonthBox[] {
  const record = monthRecord(d, month)
  const before = monthOfIndex(monthIndex(month) - 1)
  const last = new Map(monthRecord(d, before)?.spent)
  const here = new Set(record?.spent.map(([n]) => n))
  const shown = pastBoxes(d, copy.profileMedicalName).filter((b) => !b.hidden || (b.n !== undefined && here.has(b.n)))
  const names = shown.map((b) => sameName(b.name))
  return shown.map((b, i) => {
    const was = b.n === undefined ? undefined : last.get(b.n)
    const same = names.filter((n) => n === sameName(b.name)).length > 1
    // The second saved line of one name and later ones wear their place among them.
    const place = names.slice(0, i + 1).filter((n) => n === sameName(b.name)).length
    return {
      ...b,
      label: same && b.line !== undefined ? slots.pastSpendTwin(b.name, foldedLineAmount(b.line)) : place > 1 ? slots.pastSpendTwin(b.name, String(place)) : b.name,
      last: was === undefined ? null : slots.pastSpendLast(slots.workbenchFactDollars(formatMoney(was)), pastMonthWords(before)),
      off: b.kind !== 'own' && b.kind !== 'working' ? null : b.kind === 'own' && b.n !== undefined && b.line === undefined && !here.has(b.n) && !spentElsewhere(d, b.n, month) ? 'delete' : 'hide',
    }
  })
}

export function monthFormFrom(d: ScenarioDraft, month: string): MonthForm {
  const record = monthRecord(d, month)
  const held = new Map(record?.spent)
  const figures: Record<string, number> = {}
  for (const b of monthBoxes(d, month)) if (b.n !== undefined && held.has(b.n)) figures[b.key] = held.get(b.n)!
  return { figures, finished: record?.finished === true, filled: [], added: [], hidden: {}, deleted: [] }
}

/** Whether the month can be finished: it is over (or he finished it before the clock moved back). */
export const canFinish = (d: ScenarioDraft, month: string, today: number): boolean =>
  monthIndex(month) < monthIndex(monthOfDay(today)) || monthRecord(d, month)?.finished === true

/** The boxes on screen now, by key: the month's, less those he deleted, and those he added. */
const keysOf = (form: MonthForm, boxes: readonly MonthBox[]): readonly string[] => [
  ...boxes.filter((b) => !form.deleted.includes(b.key) && form.hidden[b.key] !== true).map((b) => b.key),
  ...form.added.map((a) => a.key),
]

export function withFinished(form: MonthForm, boxes: readonly MonthBox[], finished: boolean): MonthForm {
  const figures: Record<string, number> = { ...form.figures }
  if (!finished) {
    for (const key of form.filled) if (figures[key] === 0) delete figures[key]
    return { ...form, figures, finished, filled: [] }
  }
  const filled = keysOf(form, boxes).filter((key) => figures[key] === undefined)
  for (const key of filled) figures[key] = 0
  return { ...form, figures, finished, filled }
}

/** One box as he left it. In whole dollars. */
export function withFigure(form: MonthForm, key: string, dollars: number | undefined): Pick<MonthForm, 'figures'> {
  const { [key]: _was, ...rest } = form.figures
  if (dollars !== undefined) return { figures: { ...rest, [key]: Math.round(dollars) } }
  return { figures: form.finished ? { ...rest, [key]: 0 } : rest }
}

export function withAdded(form: MonthForm): MonthForm {
  const next = 1 + Math.max(0, ...form.added.map((a) => Number(a.key.slice(4))))
  const key = `new:${next}`
  return { ...form, added: [...form.added, { key, name: '' }], ...(form.finished ? { figures: { ...form.figures, [key]: 0 }, filled: [...form.filled, key] } : {}) }
}

export function withoutBox(form: MonthForm, key: string): MonthForm {
  const { [key]: _gone, ...figures } = form.figures
  const mine = form.added.some((a) => a.key === key)
  return { ...form, figures, added: form.added.filter((a) => a.key !== key), deleted: mine ? form.deleted : [...form.deleted, key] }
}

/** The field a line's name refusal sits under. */
export const nameField = (key: string): string => `${key}-name`
export const FINISH_FIELD = 'finished'

/** The plan with the month as he left it, or what stops the Save. */
export function buildMonth(d: ScenarioDraft, month: string, form: MonthForm): { readonly ok: true; readonly draft: ScenarioDraft } | { readonly ok: false; readonly fields: FieldErrors<string>; readonly elsewhere: readonly string[] } {
  const fields: Record<string, string> = {}
  const all = pastBoxes(d, copy.profileMedicalName)
  const shown = monthBoxes(d, month).filter((b) => !form.deleted.includes(b.key))
  const figures = new Map(Object.entries(form.figures))
  const hidden = new Map(Object.entries(form.hidden))
  for (const [key, dollars] of figures) if (dollars > PAST_DOLLARS_MAX) fields[key] = slots.errPastSpendTooLarge(slots.workbenchFactDollars(formatMoney(PAST_DOLLARS_MAX)))

  const added: { key: string; name: string }[] = []
  const taken = new Set(shown.map((b) => sameName(b.name)))
  for (const a of form.added) {
    const name = a.name.trim()
    if (name === '') {
      // An added line left wholly blank is no line. A $0 the check wrote is not his.
      if ((figures.get(a.key) ?? 0) > 0) fields[nameField(a.key)] = copy.errPastSpendName
      figures.delete(a.key)
      continue
    }
    if (taken.has(sameName(name))) {
      fields[nameField(a.key)] = slots.errPastSpendTwice(name)
      continue
    }
    taken.add(sameName(name))
    // The name of a line he hid brings that line back, with its past.
    const back = all.find((b) => b.hidden && sameName(b.name) === sameName(name))
    if (back === undefined) added.push({ key: a.key, name: name.slice(0, PAST_NAME_MAX) })
    else {
      hidden.set(back.key, false)
      const dollars = figures.get(a.key)
      figures.delete(a.key)
      if (dollars !== undefined) figures.set(back.key, dollars)
    }
  }
  if (form.finished && [...figures.values()].every((v) => v === 0)) fields[FINISH_FIELD] = copy.errPastSpendAllZero
  const draft = Object.keys(fields).length > 0 ? d : withPastMonth(d, { month, finished: form.finished, figures, added, hidden, deleted: new Set(form.deleted) }, copy.profileMedicalName)
  // Past the codec's limit the plan itself could not be saved, so the month stops here.
  const elsewhere = pastSpendingOf(draft).categories.length > PAST_CATEGORIES_MAX ? [copy.errPastSpendTooMany] : []
  return Object.keys(fields).length > 0 || elsewhere.length > 0 ? { ok: false, fields, elsewhere } : { ok: true, draft }
}

/** What to leave out of a month and what to count: the Retirement expenses card's own list, so the two sides hold the same
 *  costs. While anyone works, also what comes off pay. */
export function monthLeaveOut(d: ScenarioDraft): { readonly lead: string; readonly items: readonly string[]; readonly countHere: readonly string[] } {
  const { items: onCard, countHere } = spendLeaveOutFor(runsOn(d), 'one', true)
  // “Purchases” alone would take out everything he bought that month.
  const items = onCard.map((l) => (l === copy.spendLeaveOutPurchases ? copy.pastSpendLeavePurchases : l))
  return { lead: copy.pastSpendLeaveOutLead, items: isDateRoute(d) ? [...items, copy.pastSpendLeavePayTaxes, copy.workingCostLeaveOutSavings] : items, countHere }
}
