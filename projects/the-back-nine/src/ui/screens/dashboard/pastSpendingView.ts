/**
 * src/ui/screens/dashboard/pastSpendingView.ts: Dashboard → Past Spending, the page's words and figures (RightCapital's
 * Budget tab, for his typed months alone). Pure: `PastSpending.tsx` draws it and decides nothing; the figures are
 * `comparePast`'s (`src/intake/pastSpending.ts`).
 *
 * A LOW BUDGET MUST NEVER LOOK RIGHT HERE. A difference shows only for twelve finished months in a row, and only on a line
 * with a figure in all twelve. While someone works, a line with $0 in every finished month is in neither total. Nothing is scaled up to a year. What the total leaves out, and what it holds that he may not
 * expect, is said under it.
 *
 * MONEY HAS ONE GRAIN (insight 146): whole dollars a year, and each total is the sum of the printed rows. A line he keeps by
 * the month shows a month first, and the year under it, so the column still adds up.
 */
import { foldedLineAmount } from '@intake/budgetForm'
import { lineDisplayName } from '@intake/budgetLines'
import { isDateRoute } from '@intake/intakeMap'
import { formatMoney } from '@intake/moneyFormat'
import { comparePast, linesAside, linesThatEnd, monthIndex, monthOfDay, monthOfIndex, pastSpendingOf, sameName, type PastCompare, type PastRow } from '@intake/pastSpending'
import type { ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../../copy'
import { stillForTwo } from '@intake/applyForOne'
import { tablePerson } from '../../workbench/tableRun'
import { monthYearWords } from '../profile/drawers/loanFields'

/** How many times "Show 12 earlier months" adds a year. */
export const PAST_YEARS_BACK = 50

export interface PastFigure {
  readonly figure: string
  /** A second line under it, smaller: the same figure for a year, or the months it covers. */
  readonly under?: string
}

export interface PastTableRow {
  readonly key: string
  readonly name: string
  readonly note?: string
  readonly spent: PastFigure
  /** Null: Retirement expenses hold nothing for it. */
  readonly budget: PastFigure | null
  readonly difference: (PastFigure & { readonly way: 'more' | 'less' | 'same' | 'none' }) | null
}

export interface PastTable {
  /** The Retirement expenses column shows. */
  readonly budgets: boolean
  /** The Difference column shows: a full year only. */
  readonly differences: boolean
  readonly sections: readonly { readonly id: 'lines' | 'working' | 'own'; readonly title: string | null; readonly rows: readonly PastTableRow[]; readonly sum: PastFigure | null }[]
  readonly total: PastTableRow | null
  /** Said right under the total: what it holds that he may not expect, and what it leaves out. */
  readonly under: readonly string[]
}

export interface PastMonthRow {
  /** '2026-11' */
  readonly month: string
  readonly name: string
  /** The month's dollars, or that nothing is entered. */
  readonly total: string
  /** Finished or not, in words; the current month says so. Null where nothing is entered. */
  readonly state: string | null
  readonly finished: boolean
  readonly entered: boolean
}

export interface PastSpendingView {
  /** The page's answer: its first sentence large, the rest under it. */
  readonly lead: string
  readonly answer: readonly string[]
  readonly table: PastTable | null
  readonly notes: readonly string[]
  readonly months: readonly PastMonthRow[]
  /** "Show 12 earlier months" is there. */
  readonly more: boolean
}

const money = (v: number): string => slots.workbenchFactDollars(formatMoney(v))
export const pastMonthWords = (month: string): string => monthYearWords(Number(month.slice(0, 4)), Number(month.slice(5, 7)))
const named = (months: readonly string[]): readonly string[] | null => (months.length <= 3 ? months.map(pastMonthWords) : null)
const wayOf = (gap: number): 'more' | 'less' | 'same' => (gap > 0 ? 'more' : gap < 0 ? 'less' : 'same')
const gapWords = (gap: number): string => (gap === 0 ? copy.pastSpendSame : slots.pastSpendGap(money(Math.abs(gap)), gap > 0 ? 'more' : 'less'))

/** A year's dollars in the unit he keeps the line in. */
const inUnit = (yearly: number, period: PastRow['period']): PastFigure =>
  period === 'month' ? { figure: slots.pastSpendAMonth(money(Math.round(yearly / 12))), under: slots.pastSpendAYear(money(yearly)) } : { figure: slots.pastSpendAYear(money(yearly)) }

function rowOf(r: PastRow, year: boolean): PastTableRow {
  const inFull = r.budget === undefined ? null : inUnit(r.budget, r.period)
  // Beside a part of a year, the budget shows in his own unit alone.
  const budget = inFull === null || year ? inFull : { figure: inFull.figure }
  const base = { key: r.key, name: r.name, budget }
  if (r.months === 0) {
    return { ...base, spent: { figure: copy.pastSpendNoFigure }, difference: r.budget === undefined ? null : { figure: copy.pastSpendNotCompared, way: 'none' }, ...(year ? { note: copy.pastSpendNoFigureNote } : {}) }
  }
  if (!year) {
    const monthly = r.budget !== undefined && r.period === 'month'
    return {
      ...base,
      spent: monthly ? { figure: slots.pastSpendAMonth(money(Math.round(r.spent / r.months))), under: slots.pastSpendAverage(r.months) } : { figure: money(r.spent), under: slots.pastSpendIn(r.months) },
      difference: null,
    }
  }
  if (r.months < 12) return { ...base, spent: { figure: money(r.spent), under: slots.pastSpendInPart(r.months) }, difference: r.budget === undefined ? null : { figure: copy.pastSpendNotCompared, way: 'none' } }
  if (r.budget === undefined) return { ...base, spent: inUnit(r.spent, 'year'), difference: null }
  if (r.waiting) return { ...base, spent: inUnit(r.spent, r.period), difference: { figure: copy.pastSpendNotCompared, way: 'none' } }
  const gap = r.spent - r.budget
  // A month's difference is the difference of the two printed months.
  const monthGap = Math.round(r.spent / 12) - Math.round(r.budget / 12)
  return {
    ...base,
    spent: inUnit(r.spent, r.period),
    // A gap too small to show in a month shows in the year's words alone.
    difference: r.period === 'month' && monthGap === 0 && gap !== 0 ? { figure: slots.pastSpendAYear(gapWords(gap)), way: wayOf(gap) } : r.period === 'month' && gap !== 0 ? { figure: slots.pastSpendAMonth(gapWords(monthGap)), under: slots.pastSpendAYear(gapWords(gap)), way: wayOf(gap) } : { figure: gapWords(gap), way: wayOf(gap) },
  }
}

const sumOf = (rows: readonly PastRow[]): number => rows.reduce((s, r) => s + r.spent, 0)

function tableOf(d: ScenarioDraft, c: PastCompare): PastTable | null {
  const inTotal = c.rows.filter((r) => r.kind !== 'aside')
  const budgets = c.face === 'lines'
  const section = (id: PastTable['sections'][number]['id'], title: string | null, rows: readonly PastRow[]) =>
    rows.length === 0
      ? []
      : [{ id, title, rows: rows.map((r) => rowOf(r, c.year)), sum: title === null ? null : c.year ? inUnit(sumOf(rows), 'year') : { figure: money(sumOf(rows)), under: slots.pastSpendIn(c.finished.length) } }]
  // One figure, or none: B9 can't know which lines it holds, so there is one plain list and no heading says "not in".
  const own = inTotal.filter((r) => r.kind === 'own')
  const working = inTotal.filter((r) => r.kind === 'working')
  const sections = budgets
    ? [...section('lines', null, inTotal.filter((r) => r.kind === 'line' || r.kind === 'medical')), ...section('working', copy.pastSpendSectionWorking, working), ...section('own', copy.pastSpendSectionOwn, own)]
    : section('lines', null, inTotal)

  const asides = budgets
    ? linesAside(d).map((line) => {
        const name = lineDisplayName(line)
        const row = c.rows.find((r) => r.line === line)
        const why = line.startYear > 0 ? 'starts' : 'repeats'
        // Paid now on a line that is in the total, his own or a working one: never "you entered nothing".
        if (row?.kind !== 'aside' && inTotal.some((r) => sameName(r.name) === sameName(name))) return slots.pastSpendAsidePaidNow(name, why, foldedLineAmount(line))
        return slots.pastSpendAside(name, why, foldedLineAmount(line), row === undefined ? null : money(row.spent))
      })
    : []
  if (sections.length === 0 && asides.length === 0) return null
  const gap = c.budget === undefined ? null : c.spent - c.budget
  return {
    budgets,
    differences: budgets && c.year,
    sections,
    // Fewer than twelve months have no total: beside a year's budget it would read as money to spare.
    total: !c.year
      ? null
      : {
          key: 'total',
          name: copy.pastSpendTotal,
          spent: inUnit(c.spent, 'year'),
          budget: budgets && c.budget !== undefined ? inUnit(c.budget, 'year') : null,
          difference: budgets ? (gap === null ? { figure: copy.pastSpendNotCompared, way: 'none' } : { figure: gapWords(gap), way: wayOf(gap) }) : null,
        },
    under: [
      ...(c.year ? c.rows.filter((r) => r.months > 0 && r.months < 12 && r.budget !== undefined).map((r) => slots.pastSpendPart(r.name, r.months, money(r.budget!))) : []),
      ...(budgets && c.year && working.length > 0 ? [slots.pastSpendWorking(working.map((r) => r.name), money(sumOf(working)))] : []),
      ...asides,
    ],
  }
}

function monthRows(d: ScenarioDraft, now: string, yearsBack: number): readonly PastMonthRow[] {
  const months = new Map(pastSpendingOf(d).months.map((m) => [m.month, m] as const))
  // A month entered under a clock set ahead still shows.
  const top = Math.max(monthIndex(now), ...[...months.keys()].map(monthIndex))
  const count = top - monthIndex(now) + 1 + 12 * (1 + yearsBack)
  return Array.from({ length: count }, (_, k) => {
    const month = monthOfIndex(top - k)
    const held = months.get(month)
    const finished = held?.finished === true
    return {
      month,
      name: pastMonthWords(month),
      total: held === undefined ? copy.pastSpendMonthEmpty : money(held.spent.reduce((s, [, dollars]) => s + dollars, 0)),
      state: finished ? copy.pastSpendMonthFinished : month === now ? copy.pastSpendMonthNow : held !== undefined ? copy.pastSpendMonthOpen : null,
      finished,
      entered: held !== undefined,
    }
  })
}

/** Where one of the two has passed, how many people each side of the comparison is for: the page reads the stored plan, so
 *  Retirement expenses stay the couple's until their card is saved again, and a month up to the year of the passing can hold
 *  what two people spent. */
function forTwo(d: ScenarioDraft, c: PastCompare): readonly string[] {
  if (d.passed === undefined) return []
  const { year, personIndex } = d.passed
  const monthsForTwo = c.finished.some((m) => Number(m.slice(0, 4)) <= year)
  return [
    ...(c.face !== 'blank' && stillForTwo(d, 'retirement') ? [copy.pastSpendCardForTwo] : []),
    ...(monthsForTwo ? [slots.pastSpendMonthsForTwo(year, tablePerson(d, personIndex, 0, 0).mid)] : []),
  ]
}

/** The page. `today` is a local epoch day; `yearsBack` how many earlier years of months he asked for. */
export function pastSpendingView(d: ScenarioDraft, today: number, yearsBack: number): PastSpendingView {
  const now = monthOfDay(today)
  const c = comparePast(d, now, copy.profileMedicalName)
  const back = Math.min(PAST_YEARS_BACK, Math.max(0, yearsBack))
  const list = { months: monthRows(d, now, back), more: back < PAST_YEARS_BACK }
  if (c === null) {
    return pastSpendingOf(d).months.length === 0
      ? { lead: copy.pastSpendNothing, answer: [copy.pastSpendNothingNext], table: null, notes: [copy.pastSpendFinishHow], ...list }
      : { lead: copy.pastSpendNoneFinished, answer: [copy.pastSpendFinishHow], table: null, notes: [copy.pastSpendWhyYear], ...list }
  }
  const table = tableOf(d, c)
  const later = c.later.length > 0 ? [slots.pastSpendLater(c.later.length, named(c.later))] : []
  const old = c.old ? [copy.pastSpendOld] : []
  if (!c.year) {
    return {
      lead: slots.pastSpendSoFar(c.finished.length, pastMonthWords(c.to)),
      answer: [slots.pastSpendMissing(c.missing.length, named(c.missing)), copy.pastSpendWhyYear, ...forTwo(d, c), ...old],
      table,
      notes: [...(c.rows.some((r) => r.budget !== undefined && r.period === 'year') ? [copy.pastSpendYearlySoFar] : []), ...later],
      ...list,
    }
  }
  const uncounted = c.face === 'lines' && c.budget !== undefined ? sumOf(c.rows.filter((r) => r.kind !== 'aside' && !r.counted)) : 0
  const aside = c.rows.filter((r) => r.kind === 'aside')
  const gap = c.budget === undefined ? null : c.spent - c.budget
  // Retirement expenses hold more than the total compared: a line with no full year of figures, or one in neither total.
  const part = c.rows.some((r) => !r.counted && (r.budget ?? 0) > 0) || linesAside(d).length > 0
  const against =
    c.face === 'blank'
      ? copy.pastSpendNoRetirement
      : gap === null
        ? c.noneCounted && d.health.oopMedicalAnnual !== undefined ? copy.pastSpendNoneCompared : slots.pastSpendMedicalOwed(copy.profileMedicalName)
        : slots.pastSpendAgainst(wayOf(gap), money(Math.abs(gap)), money(c.budget!), part)
  const waiting = c.rows.filter((r) => r.waiting)
  const left = waiting.length > 0 ? [slots.pastSpendWaiting(waiting.length, waiting.length <= 3 ? waiting.map((r) => r.name) : null, money(waiting.reduce((s, r) => s + r.budget!, 0)))] : []
  // One figure hides which line costs less, so there it is always said.
  const costsLess = isDateRoute(d) && gap !== null && (c.face === 'one' || c.rows.some((r) => r.counted && r.spent < r.budget!)) ? [c.face === 'one' ? copy.pastSpendStillWorkingOne : copy.pastSpendStillWorking] : []
  const ends = c.face === 'lines' ? linesThatEnd(d).map(lineDisplayName) : []
  return {
    lead: slots.pastSpendLead(money(c.spent), pastMonthWords(c.from), pastMonthWords(c.to)),
    answer: [against, ...(uncounted > 0 ? [slots.pastSpendOwnPart(money(uncounted), money(c.budget!))] : []), ...(aside.length > 0 ? [slots.pastSpendAlso(money(sumOf(aside)), aside.map((r) => r.name))] : []), ...left, ...costsLess, ...forTwo(d, c), ...old],
    table,
    notes: [...later, ...(c.face === 'blank' ? [] : [slots.pastSpendLeaveOut((d.loans ?? []).length > 0), copy.pastSpendPrices]), ...(ends.length > 0 ? [slots.pastSpendEnds(ends)] : [])],
    ...list,
  }
}
