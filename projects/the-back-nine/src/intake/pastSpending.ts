/**
 * src/intake/pastSpending.ts: what past months cost, by category, and that year beside Retirement expenses (Dashboard →
 * Past Spending; `docs/plans/features/past-spending.md`). Pure: figures and names only, no words but his own.
 *
 * NO RUN READS THIS. The record is on the plan and in its backup, and no params builder names it. Its one writer is the
 * month drawer, with `model.update` alone.
 *
 * THE LIST COMES FROM HIS OWN LINES, in one order every month: each Retirement expenses line charged every year from the
 * start; while anyone works, each line he has only under Expenses while you work; the medical costs they pay themselves;
 * each line that comes back every few years and could fall due now; then his own. A line's box is worked out from the line
 * until it first holds a figure, and saved from then on. Every saved category is on the list, so no month hides a figure.
 *
 * A MONTH COUNTS ONLY WHEN HE SAID IT IS EVERYTHING (`finished`). Twelve finished months in a row are a year, and only a year
 * is compared: a shorter stretch can miss the heating or the property tax, which would make a low budget look right.
 */
import type { BudgetLineItem, PastCategory, PastMonth, PastSpending, SpendEntryPeriod } from '@shared/model'
import { canonicalIdentityToken } from '@shared/model'
import { PAST_NAME_MAX } from '@shared/nameBounds'
import { budgetGoverns } from '@budget/budgetModel'
import type { ScenarioDraft } from '@store/memoryModel'
import { linePeriodOf } from './budgetForm'
import { lineDisplayName } from './budgetLines'
import { plainLine } from './copyLines'
import { isDateRoute } from './intakeMap'

// ── Months ──

/** A calendar month as one count, so a run of months is a run of whole numbers. */
export const monthIndex = (month: string): number => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1
export const monthOfIndex = (index: number): string => `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
/** The month a local epoch day falls in. */
export function monthOfDay(epochDay: number): string {
  const d = new Date(epochDay * 86_400_000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

// ── The list ──

/** Two names are the same whatever their case and spaces. */
export const sameName = (name: string): string => name.trim().replace(/\s+/g, ' ').toLowerCase()

/** Charged every year from the start (`retirementLinesForWork`'s own test, `copyLines.ts`): only these lines are in a year's
 *  budget. One that starts later or comes back every few years is in neither total. */
export const chargedEveryYear = (line: BudgetLineItem): boolean => line.startYear === 0 && line.everyYears === undefined

export type PastBoxKind =
  /** A Retirement expenses line charged every year from the start. */
  | 'line'
  | 'medical'
  /** He has it only under Expenses while you work. */
  | 'working'
  /** A Retirement expenses line that starts later or repeats: in neither total. */
  | 'aside'
  /** On neither card: his own, or one whose line is gone. */
  | 'own'

export interface PastBox {
  /** `c<n>` for a saved category; else where it comes from. Unique in a list. */
  readonly key: string
  /** Its number, once saved. */
  readonly n?: number
  readonly kind: PastBoxKind
  /** The live line's own name, else the category's last one. */
  readonly name: string
  readonly line?: BudgetLineItem
  /** Off the list for new months. */
  readonly hidden: boolean
}

const NONE: PastSpending = { categories: [], months: [] }
export const pastSpendingOf = (d: Pick<ScenarioDraft, 'pastSpending'>): PastSpending => d.pastSpending ?? NONE

const retirementLines = (d: ScenarioDraft): readonly BudgetLineItem[] => (budgetGoverns(d.budget) ? (d.budget ?? []) : [])

/** The names under a finished Expenses while you work, once each, while anyone works. */
function workingNames(d: ScenarioDraft): readonly string[] {
  const w = d.workingYearCost
  if (!isDateRoute(d) || w === undefined || w.kind !== 'entered' || w.itemized === undefined) return []
  const seen = new Map<string, string>()
  for (const l of w.itemized.lines) {
    const name = lineDisplayName(plainLine(l, 'working'))
    if (!seen.has(sameName(name))) seen.set(sameName(name), name)
  }
  return [...seen.values()]
}

const countOf = (names: readonly string[]): ReadonlyMap<string, number> => {
  const out = new Map<string, number>()
  for (const n of names) out.set(sameName(n), (out.get(sameName(n)) ?? 0) + 1)
  return out
}

/** The retirement line each saved category belongs to today. By id first. A category whose line is gone then takes a line by
 *  name, only where one line and one such category have it: "Copy my working lines" gives every line a new id. One that never
 *  had a line takes one by name too, but only a line charged every year: matched to a line that starts later, what he pays
 *  now would leave the total. */
export function lineOfCategory(d: ScenarioDraft): ReadonlyMap<number, BudgetLineItem> {
  const lines = retirementLines(d)
  const byId = new Map(lines.flatMap((l) => (l.id === undefined ? [] : [[l.id, l] as const])))
  const out = new Map<number, BudgetLineItem>()
  const taken = new Set<BudgetLineItem>()
  const free: PastCategory[] = []
  for (const c of pastSpendingOf(d).categories) {
    if (c.medical === true) continue
    const line = c.lineId === undefined ? undefined : byId.get(c.lineId)
    if (line !== undefined && !taken.has(line)) {
      out.set(c.n, line)
      taken.add(line)
    } else free.push(c)
  }
  const lineNames = countOf(lines.map(lineDisplayName))
  const categoryNames = countOf(free.map((c) => c.name))
  for (const c of free) {
    const name = sameName(c.name)
    if (lineNames.get(name) !== 1 || categoryNames.get(name) !== 1) continue
    const line = lines.find((l) => sameName(lineDisplayName(l)) === name)!
    if (!taken.has(line) && (c.lineId !== undefined || chargedEveryYear(line))) out.set(c.n, line)
  }
  return out
}

/** Every category, saved or not, in the one order. `medicalName`: what the medical box is called. */
export function pastBoxes(d: ScenarioDraft, medicalName: string): readonly PastBox[] {
  const { categories } = pastSpendingOf(d)
  const lineOf = lineOfCategory(d)
  const ofLine = new Map([...lineOf].map(([n, line]) => [line, n] as const))
  const saved = (n: number): Pick<PastBox, 'key' | 'n'> => ({ key: `c${n}`, n })

  const lines = retirementLines(d)
    .filter(chargedEveryYear)
    .map((line): PastBox => {
      const n = ofLine.get(line)
      return { ...(n !== undefined ? saved(n) : { key: `line:${line.id ?? lineDisplayName(line)}` }), kind: 'line', name: lineDisplayName(line), line, hidden: false }
    })
  const medicalCategory = categories.find((c) => c.medical === true)
  const medical: PastBox = { ...(medicalCategory !== undefined ? saved(medicalCategory.n) : { key: 'medical' }), kind: 'medical', name: medicalName, hidden: false }

  const working = workingNames(d)
  const workingSet = new Set(working.map(sameName))
  const others = categories
    .filter((c) => c.medical !== true && !(lineOf.has(c.n) && chargedEveryYear(lineOf.get(c.n)!)))
    .map((c): PastBox => {
      const line = lineOf.get(c.n)
      return {
        ...saved(c.n),
        // On both cards, and on Retirement expenses only later: he pays it now, so it stays in the total.
        kind: workingSet.has(sameName(line !== undefined ? lineDisplayName(line) : c.name)) ? 'working' : line !== undefined ? 'aside' : 'own',
        name: line !== undefined ? lineDisplayName(line) : c.name,
        ...(line !== undefined ? { line } : {}),
        hidden: c.hidden === true,
      }
    })
    .sort((a, b) => a.n! - b.n!)
  const held = new Map(others.map((b) => [sameName(b.name), b] as const))
  const onLines = new Set(lines.map((b) => sameName(b.name)))
  // A working line keeps its place on the card, before and after its first figure.
  const work = working
    .filter((name) => !onLines.has(sameName(name)))
    .map((name): PastBox => held.get(sameName(name)) ?? { key: `work:${sameName(name)}`, kind: 'working', name, hidden: false })
  const placed = new Set(work.map((b) => b.key))
  const rest = others.filter((b) => !placed.has(b.key))
  // One due now or any year since: a car he may buy this month. One that starts later has no box until he has spent on it.
  const repeats = retirementLines(d)
    .filter((l) => l.startYear === 0 && l.everyYears !== undefined && !work.some((b) => sameName(b.name) === sameName(lineDisplayName(l))))
    .map((line): PastBox => rest.find((b) => b.line === line) ?? { key: `line:${line.id ?? lineDisplayName(line)}`, kind: 'aside', name: lineDisplayName(line), line, hidden: false })
  const repeated = new Set(repeats.map((b) => b.key))
  return [...lines, ...work, medical, ...repeats, ...rest.filter((b) => !repeated.has(b.key))]
}

// ── The one writer ──

export interface MonthEdit {
  readonly month: string
  readonly finished: boolean
  /** Whole dollars by box key. A box that is not here is blank. */
  readonly figures: ReadonlyMap<string, number>
  /** His new categories, by the key their figure goes under. */
  readonly added: readonly { readonly key: string; readonly name: string }[]
  /** Boxes he hid or showed again, by key. */
  readonly hidden: ReadonlyMap<string, boolean>
  /** Boxes he deleted, by key: only one with no figure in any other month goes. */
  readonly deleted: ReadonlySet<string>
}

export const monthRecord = (d: Pick<ScenarioDraft, 'pastSpending'>, month: string): PastMonth | undefined => pastSpendingOf(d).months.find((m) => m.month === month)

/** Whether a category has a figure in a month other than `month`. */
export const spentElsewhere = (d: Pick<ScenarioDraft, 'pastSpending'>, n: number, month: string): boolean =>
  pastSpendingOf(d).months.some((m) => m.month !== month && m.spent.some(([at]) => at === n))

/** The plan with one month as he left it. The SAME draft where nothing moved. The record goes once it holds no month and no
 *  category of his own. */
export function withPastMonth(d: ScenarioDraft, edit: MonthEdit, medicalName: string): ScenarioDraft {
  const past = pastSpendingOf(d)
  const lineOf = lineOfCategory(d)
  const boxes = pastBoxes(d, medicalName)
  const deleted = new Set(boxes.flatMap((b) => (b.n !== undefined && edit.deleted.has(b.key) && !spentElsewhere(d, b.n, edit.month) ? [b.n] : [])))
  const hiddenNow = (key: string, was: boolean): boolean => edit.hidden.get(key) ?? was
  const make = (n: number, name: string, tie: Pick<PastCategory, 'lineId' | 'medical'>, hidden: boolean): PastCategory => ({
    n,
    name: name.trim().slice(0, PAST_NAME_MAX).trim(),
    ...tie,
    ...(hidden ? { hidden: true as const } : {}),
  })

  const categories: PastCategory[] = past.categories
    .filter((c) => !deleted.has(c.n))
    .map((c) => {
      const line = lineOf.get(c.n)
      if (c.medical === true) return make(c.n, medicalName, { medical: true }, false)
      const lineId = line?.id ?? c.lineId
      // A line charged every year follows its card, so it is never off the list.
      const hidden = line !== undefined && chargedEveryYear(line) ? false : hiddenNow(`c${c.n}`, c.hidden === true)
      return make(c.n, line !== undefined ? lineDisplayName(line) : c.name, lineId !== undefined ? { lineId } : {}, hidden)
    })
  let last = Math.max(0, ...past.categories.map((c) => c.n))
  const numberOf = new Map(boxes.flatMap((b) => (b.n !== undefined ? [[b.key, b.n] as const] : [])))
  for (const b of boxes) {
    if (b.n !== undefined || (!edit.figures.has(b.key) && edit.hidden.get(b.key) !== true)) continue
    last += 1
    numberOf.set(b.key, last)
    categories.push(make(last, b.name, b.kind === 'medical' ? { medical: true } : b.line?.id !== undefined ? { lineId: b.line.id } : {}, hiddenNow(b.key, false)))
  }
  for (const a of edit.added) {
    last += 1
    numberOf.set(a.key, last)
    categories.push(make(last, a.name, {}, false))
  }

  const spent = [...edit.figures]
    .flatMap(([key, dollars]) => {
      const n = numberOf.get(key)
      return n === undefined || deleted.has(n) ? [] : [[n, dollars] as const]
    })
    .sort(([a], [b]) => a - b)
  const month: PastMonth = { month: edit.month, ...(edit.finished ? { finished: true as const } : {}), spent }
  const months = [...past.months.filter((m) => m.month !== edit.month), ...(spent.length > 0 ? [month] : [])].sort((a, b) => monthIndex(a.month) - monthIndex(b.month))

  const { pastSpending: _was, ...rest } = d
  const empty = months.length === 0 && categories.every((c) => c.lineId !== undefined || c.medical === true)
  const next: PastSpending | undefined = empty ? undefined : { categories, months }
  if (next === undefined ? d.pastSpending === undefined : canonicalIdentityToken(next) === canonicalIdentityToken(d.pastSpending)) return d
  return next === undefined ? rest : { ...rest, pastSpending: next }
}

// ── The year beside Retirement expenses ──

export interface PastRow {
  readonly key: string
  readonly kind: PastBoxKind
  readonly name: string
  /** Every dollar on it in the finished months, and how many of those months have a figure for it. */
  readonly spent: number
  readonly months: number
  /** What Retirement expenses holds for it a year, and the unit he typed that in. Absent: on neither total's budget side, or
   *  not answered. */
  readonly budget?: number
  readonly period: SpendEntryPeriod
  readonly line?: BudgetLineItem
  /** Its budget is in the year's total: a budgeted row with a figure in all twelve months, and not `waiting`. A line added part way was no cost of
   *  the whole year, and its whole budget would hide what he overspent on the others. What he spent on it stays in. */
  readonly counted: boolean
  /** Someone still works, and a budgeted line has $0 in all twelve months and in every finished one before them: one they pay for only after they stop,
   *  as far as anyone can tell. In neither total until a finished month has a cost for it. A couple who both stopped has none:
   *  their $0 is a saving. */
  readonly waiting: boolean
}

export interface PastCompare {
  /** Twelve finished months in a row: the only case with a difference. */
  readonly year: boolean
  /** The twelve calendar months the figures come from, first and last. */
  readonly from: string
  readonly to: string
  /** The finished ones among them, and the rest. */
  readonly finished: readonly string[]
  readonly missing: readonly string[]
  /** Months with figures after `to`. */
  readonly later: readonly string[]
  /** The last of the twelve ended more than a year ago. */
  readonly old: boolean
  /** How Retirement expenses is entered. */
  readonly face: 'lines' | 'one' | 'blank'
  readonly rows: readonly PastRow[]
  /** Everything spent in the finished months but the `aside` rows. */
  readonly spent: number
  /** What Retirement expenses holds a year for the counted rows. Absent: not entered, its medical part is not answered, or no
   *  row is counted ({@link noneCounted}). */
  readonly budget?: number
  /** Line by line, and not one line can be compared. */
  readonly noneCounted: boolean
}

/** The newest twelve finished months in a row by their last one, or null. */
function newestYear(finished: ReadonlySet<number>): number | null {
  for (const at of [...finished].sort((a, b) => b - a)) {
    if (Array.from({ length: 12 }, (_, k) => at - k).every((i) => finished.has(i))) return at
  }
  return null
}

/** The figures beside Retirement expenses, or null with no finished month. `now` is the month today falls in. Every dollar is
 *  whole, and each total is the sum of its rows. */
export function comparePast(d: ScenarioDraft, now: string, medicalName: string): PastCompare | null {
  const { months } = pastSpendingOf(d)
  const finishedAt = new Set(months.filter((m) => m.finished === true).map((m) => monthIndex(m.month)))
  if (finishedAt.size === 0) return null
  const yearEnd = newestYear(finishedAt)
  const to = yearEnd ?? Math.max(...finishedAt)
  const twelve = Array.from({ length: 12 }, (_, k) => to - 11 + k)
  const used = new Set(twelve.filter((i) => finishedAt.has(i)))
  const within = months.filter((m) => used.has(monthIndex(m.month)))

  const sums = new Map<number, { spent: number; months: number }>()
  for (const m of within) {
    for (const [n, dollars] of m.spent) {
      const at = sums.get(n) ?? { spent: 0, months: 0 }
      sums.set(n, { spent: at.spent + dollars, months: at.months + 1 })
    }
  }
  // The year's finished months and every one before them: a line he once paid for is not waiting to start. Never a later one,
  // which is in no figure here.
  const everSpent = new Set(months.filter((m) => m.finished === true && monthIndex(m.month) <= to).flatMap((m) => m.spent.filter(([, dollars]) => dollars > 0).map(([n]) => n)))
  const someoneWorks = isDateRoute(d)
  const face: PastCompare['face'] = budgetGoverns(d.budget) ? 'lines' : d.annualSpendingReal !== undefined ? 'one' : 'blank'
  const medical = d.health.oopMedicalAnnual
  const rows = pastBoxes(d, medicalName).flatMap((b): PastRow[] => {
    const at = b.n === undefined ? undefined : sums.get(b.n)
    const onBudget = face === 'lines' && (b.kind === 'line' || b.kind === 'medical')
    // Off the budget, a row is there for its dollars alone.
    if (!onBudget && (at === undefined || at.spent === 0)) return []
    const budget = !onBudget ? undefined : b.kind === 'medical' ? medical : b.line!.annualAmountReal
    const waiting = someoneWorks && at?.months === 12 && !everSpent.has(b.n!) && Math.round(budget ?? 0) > 0
    return [
      {
        key: b.key,
        kind: b.kind,
        name: b.name,
        spent: at?.spent ?? 0,
        months: at?.months ?? 0,
        ...(budget !== undefined ? { budget: Math.round(budget) } : {}),
        period: b.line !== undefined ? linePeriodOf(b.line) : b.kind === 'medical' && d.spendEntryPeriod === 'month' ? 'month' : 'year',
        ...(b.line !== undefined ? { line: b.line } : {}),
        counted: onBudget && at?.months === 12 && !waiting,
        waiting,
      },
    ]
  })
  const noneCounted = face === 'lines' && !rows.some((r) => r.counted)
  const budget = face === 'one' ? Math.round(d.annualSpendingReal!) : face === 'lines' && medical !== undefined && !noneCounted ? rows.reduce((s, r) => s + (r.counted ? (r.budget ?? 0) : 0), 0) : undefined
  return {
    year: yearEnd !== null,
    from: monthOfIndex(twelve[0]!),
    to: monthOfIndex(to),
    finished: twelve.filter((i) => used.has(i)).map(monthOfIndex),
    missing: twelve.filter((i) => !used.has(i)).map(monthOfIndex),
    later: months.map((m) => monthIndex(m.month)).filter((i) => i > to).sort((a, b) => a - b).map(monthOfIndex),
    old: monthIndex(now) - to > 12,
    face,
    noneCounted,
    rows,
    spent: rows.reduce((s, r) => s + (r.kind === 'aside' ? 0 : r.spent), 0),
    ...(budget !== undefined ? { budget } : {}),
  }
}

/** The lines in neither total: each starts later or comes back every few years. */
export const linesAside = (d: ScenarioDraft): readonly BudgetLineItem[] => retirementLines(d).filter((l) => !chargedEveryYear(l))
/** The lines in the yearly budget that have a last year: after it the plan charges less. */
export const linesThatEnd = (d: ScenarioDraft): readonly BudgetLineItem[] => retirementLines(d).filter((l) => chargedEveryYear(l) && l.endYear !== undefined)
