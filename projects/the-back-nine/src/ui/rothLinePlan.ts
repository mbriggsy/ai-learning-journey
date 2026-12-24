/**
 * A Roth plan that fills to a line (gap 6, `docs/plans/features/fill-to-a-line-build-spec.md` KTD2 and KTD11), as the
 * pages name it: the line, and the years the plan fills to it, never an amount (none exists until the engine sizes each
 * year inside its loop).
 *
 * KTD11's ONE HELPER for those years is {@link lineYears}: it reads the committed answer's own rows, where the engine
 * records `lineFill` only in a year whose rules have the line (`LedgerLoopRow.lineFill`, gap 6's U2 step 6), and splits
 * them by whether the year converts anything. The shell
 * hands those rows to every composer that names a plan (Settings, the Winner card, the tray, the rail's recommendation
 * words), so no page works the years out on its own.
 */
import {
  isMedicareLine,
  isRothLinePlan,
  isRothStretches,
  rothStretches,
  MARKETPLACE_LIMIT_LINE,
  sameRothConversionPlan,
  type ConversionLine,
  type LedgerLoopRow,
  type RothConversionLinePlan,
  type RothConversionPlan,
  type RothConversionStretch,
  type SimulationParams,
} from '@shared/model'
import { lineYearAbsences, type LineAbsence, type LinePlace } from '@intake/conversionLines'
import { irmaa } from '@engine/constants/health'
import { copy, slots, type CopyKey, type LineAbsentReason, type LineAbsentRun } from './copy'
import { formatCeilingDollar, formatEnteredDollar } from './money'
import type { TableLineAbsences, TableMeta } from './workbench/tableRun'

/** Each line's name, once (exhaustive, so a line added to the vocabulary fails `tsc` here until it has words: insight 147). */
export const CONVERSION_LINE_NAME_KEY: Readonly<Record<ConversionLine, CopyKey>> = {
  'bracket-10': 'conversionLineBracket10',
  'bracket-12': 'conversionLineBracket12',
  'bracket-22': 'conversionLineBracket22',
  'bracket-24': 'conversionLineBracket24',
  'bracket-32': 'conversionLineBracket32',
  'bracket-35': 'conversionLineBracket35',
  'medicare-1': 'conversionLineMedicare1',
  'medicare-2': 'conversionLineMedicare2',
  'medicare-3': 'conversionLineMedicare3',
  'medicare-4': 'conversionLineMedicare4',
  'medicare-5': 'conversionLineMedicare5',
  'marketplace-limit': 'conversionLineMarketplaceLimit',
}

/** A line's name in running text ("the top of the 22% tax bracket"). */
export const conversionLineName = (line: ConversionLine): string => copy[CONVERSION_LINE_NAME_KEY[line]]

/** A line as the tray's picker offers it and its box shows it (gap 6's U7): its name. */
export function conversionLineChoice(line: ConversionLine): string {
  return slots.trayRothLineChoice(conversionLineName(line))
}

/** The quieter line under a choice in the tray's picker (the fill-to-a-line plan's U9 card, (f)): where the line sits in
 *  the first year a plan can fill to it, and for a Medicare line or the marketplace limit what crossing it costs, from the
 *  run's own figures (`conversionLines.linePlace`: a Medicare line's surcharge on the bill that income year sets, at the
 *  scales the engine bills it at, the register's closed Tier 0 *The Medicare step card prices crossing the next surcharge
 *  step at 2026 prices...*; the limit's discount at the limit). `names`: the run's people, to name the one person on
 *  Medicare. With no place (the row's own line, which its run no longer has) nothing: no figure is better than one read
 *  in the wrong year. */
export function conversionLineDetail(line: ConversionLine, place: LinePlace | undefined, names: readonly (string | undefined)[]): string | undefined {
  if (place === undefined) return undefined
  const value = formatEnteredDollar(Math.round(place.value))
  if (place.medicare !== undefined) {
    const { monthly, billYear, enrolled } = place.medicare
    // On a plan for one person the surcharge is theirs, so nobody is named.
    if (names.length === 1) return slots.trayRothLineDetailMedicareOne(value, place.year, formatEnteredDollar(Math.round(monthly)), billYear)
    const who = enrolled.length === 1 ? (names[enrolled[0]!] ?? null) : null
    return slots.trayRothLineDetailMedicare(value, place.year, formatEnteredDollar(Math.round(monthly)), billYear, who, enrolled.length >= 2)
  }
  if (place.discount !== undefined) return slots.trayRothLineDetailMarketplace(value, place.year, formatCeilingDollar(place.discount))
  return isMedicareLine(line) || line === MARKETPLACE_LIMIT_LINE ? undefined : slots.trayRothLineDetailBracket(value, place.year)
}

/** The committed answer's rows, as a composer reads a line plan's years from them. */
export interface CommittedPlanRows {
  /** The Roth plan the rows ran under (the committed answer's draft's own), absent when it ran none. */
  readonly plan: RothConversionPlan | undefined
  readonly rows: readonly LedgerLoopRow[]
  /** The plan's build year: row t's calendar year is this plus t. */
  readonly startCalendarYear: number
  /** Why each sim year of the rows' own run has no line (`TableMeta.lineAbsences`, the run's params), present where the
   *  plan fills to a line: {@link lineAbsentRuns} reads it with the rows. Absent: no reason is named. */
  readonly lineAbsences?: TableLineAbsences
  /** The same for each further line its stretches fill to (`TableMeta.moreLineAbsences`). */
  readonly moreLineAbsences?: readonly TableLineAbsences[]
}

/** The committed rows from a steady view's own rows and meta: the ONE builder the shell and Health Care share, so every
 *  page that names a line plan reads the run's line reading with its rows (`TableMeta.lineAbsences`). */
export function committedPlanRows(
  plan: RothConversionPlan | undefined,
  rows: readonly LedgerLoopRow[],
  meta: Pick<TableMeta, 'startCalendarYear' | 'lineAbsences' | 'moreLineAbsences'>,
): CommittedPlanRows {
  return { plan, rows, startCalendarYear: meta.startCalendarYear, ...(meta.lineAbsences !== undefined ? { lineAbsences: meta.lineAbsences } : {}), ...(meta.moreLineAbsences !== undefined ? { moreLineAbsences: meta.moreLineAbsences } : {}) }
}

/** A line plan's years as its committed rows give them (KTD11), in calendar years: `fills`, the years whose row records
 *  the line (`lineFill`) and converts a dollar or more; `none`, the years whose row records the line and converts
 *  nothing (the year's income is already over the line, or no pre-tax money is left to convert). The engine records
 *  `lineFill` wherever the line EXISTS (KTD6), whatever the search found, so a page that named every such year would say
 *  the plan converts in years it converts $0 (the U11 review: `surplus` filling to the 12% top for fifteen years converts
 *  nothing from 2035, where its required withdrawals alone are over the top). */
export interface LineYears {
  readonly fills: readonly number[]
  readonly none: readonly number[]
}

/**
 * KTD11's ONE reading of a line plan's years from the committed rows ({@link LineYears}). `null` when the years are not
 * known from rows in hand: no rows, or rows run under a different Roth plan than the one being named (a draft edited
 * since the reading, or a what-if's plan), so a page never names years another plan's run produced. Both lists empty is
 * a real answer: no year of the plan has the line (KTD12).
 *
 * `of`: the WHOLE plan the stretch belongs to, where that plan is a list. The rows answer only where they ran that whole
 * plan, since another stretch's conversions move this one's years; only this stretch's own years are read.
 */
export function lineYears(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined, of: RothConversionPlan = plan): LineYears | null {
  if (committed === null || committed === undefined) return null
  if (committed.plan === undefined || !sameRothConversionPlan(committed.plan, of)) return null
  const fills: number[] = []
  const none: number[] = []
  const listed = isRothStretches(of)
  for (const r of committed.rows) {
    if (r.lineFill === undefined || r.lineFill.kind !== plan.line || (listed && !inStretch(plan, r.t))) continue
    ;(r.conversion >= 1 ? fills : none).push(committed.startCalendarYear + r.t)
  }
  return { fills, none }
}

/** Is sim year `t` one of the stretch's own. */
const inStretch = (s: RothConversionStretch, t: number): boolean => t >= s.startYearOffset && t < s.startYearOffset + s.years

/** A line plan's echo, wherever a page names the plan as it stands (Settings, the Winner card, Health Care's tile): the
 *  line, the years it converts in and the years it converts nothing ({@link lineYears}). `of`: the list this stretch is
 *  one of, with the plan's first year; its words then speak of the stretch's own years, never of the whole plan. */
export function lineEchoWords(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined, of?: { readonly plan: RothConversionPlan; readonly startCalendarYear: number }): string {
  if (of !== undefined && isRothStretches(of.plan)) {
    const ly = lineYears(plan, committed, of.plan)
    const from = of.startCalendarYear + plan.startYearOffset
    return slots.rothStretchEchoLine(conversionLineName(plan.line), from, from + plan.years - 1, ly?.fills ?? null, ly?.none, lineAbsentRuns(plan, committed, of.plan))
  }
  const ly = lineYears(plan, committed)
  return slots.rothPlanEchoLine(conversionLineName(plan.line), ly?.fills ?? null, ly?.none, lineAbsentRuns(plan, committed))
}

/**
 * The years of a line plan's window whose committed rows have no line, grouped by why (the register's Tier 2 *A line plan
 * the tray holds doesn't say which years of its window it fills until it is applied*, its applied-window half: the window
 * runs to 2033, the line ends with 2031, and the pages said nothing of 2032 and 2033). Read from the run the rows describe,
 * never from the draft's ages (insight 132):
 *  - a year past the rows' last: the money ran out (`ran-out`), the rows reached the run's own last year (`ended`), or
 *    the steady future's middle lifespans ended them first (`outlived`: those years stay in the plan for a longer life,
 *    the review's finding that "your plan runs through 2052" read as the plan's end);
 *  - a Medicare line: a year's line is there when the bill `lookback` years on charges someone (the row's Medicare
 *    premium, the engine's own bill on this path), so a missing year is before the first bill's income year, after the
 *    plan's last bill's (`after-last-bill`) or the steady future's (`outlived-bill`), or, between them, a year this future
 *    bills nobody (`this-future`);
 *  - the marketplace limit: a year priced on the marketplace with no line is the bigger discount's (no limit), and a year that
 *    charges cover before Medicare with nobody on the discount is `no-discount`; otherwise
 *    the run's own reading ({@link CommittedPlanRows.lineAbsences}) with the row's living set: everyone on Medicare (the
 *    year the last of them turns 65 apart, `turning-65`), or someone still working (per person, so a spouse already on
 *    Medicare is never said to be covered through work, and a worker who has died works no more), and `this-future`
 *    where the run has the line but this future does not;
 *  - a year the run has no line in at all (`off`: no tax, no health pricing) or no reason a household would recognise
 *    (`unpriced`: a marketplace quote of $0) adds nothing: the plan's own "no year of this plan has that line" says it.
 * `[]` where the rows are not in hand, ran another plan, or carry no reading for this line, so a page says nothing it
 * cannot ground.
 */
export function lineAbsentRuns(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined, of: RothConversionPlan = plan): readonly LineAbsentRun[] {
  if (committed === null || committed === undefined || committed.plan === undefined || !sameRothConversionPlan(committed.plan, of)) return []
  const meta = [committed.lineAbsences, ...(committed.moreLineAbsences ?? [])].find((a) => a?.line === plan.line)
  if (meta === undefined || committed.rows.length === 0) return []
  const start = committed.startCalendarYear
  const byT = new Map(committed.rows.map((r) => [r.t, r]))
  const last = committed.rows.reduce((a, r) => (r.t > a.t ? r : a))
  const lookback = irmaa.value.magiLookbackYears
  const billed = (t: number): boolean => (byT.get(t)?.premiums.medicare ?? 0) > 0
  const firstBill = committed.rows.map((r) => r.t).filter(billed).sort((a, b) => a - b)[0]
  // The rows reach the run's own last year (its horizon, one reading per year), so a year past them is past the plan; short
  // of it, the steady future's middle lifespans ended them, and those years stay in the plan for a longer life.
  const reachedEnd = last.t + 1 >= meta.years.length
  const couple = last.alive.length >= 2
  const reasonAt = (t: number): LineAbsentReason | undefined => {
    const row = byT.get(t)
    if (row === undefined) {
      if (t < last.t) return { kind: 'this-future' }
      if (last.ranOut) return { kind: 'ran-out', year: start + last.t }
      return reachedEnd ? { kind: 'ended', lastYear: start + last.t } : { kind: 'outlived', lastYear: start + last.t, couple }
    }
    const run = meta.years[t]
    if (run?.kind === 'off' || run?.kind === 'unpriced') return undefined
    if (isMedicareLine(plan.line)) {
      const bill = t + lookback
      if (bill > last.t) {
        if (!reachedEnd) return { kind: 'outlived-bill', lastYear: start + last.t, couple }
        return billed(last.t) ? { kind: 'after-last-bill', billYear: start + last.t, incomeYear: start + last.t - lookback } : { kind: 'this-future' }
      }
      if (firstBill === undefined) return undefined
      return firstBill > bill ? { kind: 'before-first-bill', billYear: start + firstBill, incomeYear: start + firstBill - lookback } : { kind: 'this-future' }
    }
    if (plan.line !== MARKETPLACE_LIMIT_LINE) return { kind: 'this-future' }
    if (row.acaIncome !== undefined) return { kind: 'no-limit-rules' }
    if (run?.kind === 'no-discount') return { kind: 'no-discount', ...(row.alive.length < 2 ? { who: 'one' as const } : {}) }
    const alive = row.alive
    if (run?.kind === 'working') {
      // Who works and who is covered how in THIS future's year: a worker who has died works no more (`this-future`).
      const workers = run.working.flatMap((w, i) => (w && alive[i] === true ? [i] : []))
      if (workers.length === 0) return { kind: 'this-future' }
      if (alive.length < 2) return { kind: 'working', who: 'one' }
      if (workers.length >= 2) return { kind: 'working', who: 'both' }
      const other = workers[0] === 0 ? 1 : 0
      return alive[other] === true && run.onMedicare[other] === true ? { kind: 'working', who: 'one-other-on-medicare' } : { kind: 'working', who: 'one-of-two' }
    }
    if (run?.kind === 'all-medicare') {
      const living = alive.filter(Boolean).length
      const turning = run.turning65.filter((i) => alive[i] === true).length
      if (turning > 0) return { kind: 'turning-65', who: alive.length < 2 ? 'one' : turning >= 2 ? 'both' : 'one-of-two' }
      return alive.length < 2 ? { kind: 'on-medicare', living: 'one' } : living >= 2 ? { kind: 'on-medicare', living: 'both' } : living === 1 ? { kind: 'on-medicare', living: 'one-of-two' } : { kind: 'this-future' }
    }
    return { kind: 'this-future' }
  }
  const groups = new Map<string, { years: number[]; reason: LineAbsentReason }>()
  for (let t = plan.startYearOffset; t < plan.startYearOffset + plan.years; t++) {
    if (byT.get(t)?.lineFill?.kind === plan.line) continue
    const reason = reasonAt(t)
    if (reason === undefined) continue
    const key = JSON.stringify(reason)
    const group = groups.get(key)
    if (group === undefined) groups.set(key, { years: [start + t], reason })
    else group.years.push(start + t)
  }
  // A window that runs past the steady future's last year AND holds years whose bill would fall past it says both in one
  // sentence (`outlived`'s `unbilled`), never the same lifespan twice.
  const runs = [...groups.values()]
  const outlived = runs.find((g) => g.reason.kind === 'outlived')
  const unbilled = runs.find((g) => g.reason.kind === 'outlived-bill')
  const merged =
    outlived !== undefined && unbilled !== undefined && outlived.reason.kind === 'outlived'
      ? [...runs.filter((g) => g !== outlived && g !== unbilled), { years: outlived.years, reason: { ...outlived.reason, unbilled: unbilled.years } }]
      : runs
  return merged.sort((a, b) => a.years[0]! - b.years[0]!)
}

/**
 * A line plan the tray HOLDS (a Roth what-if not yet applied, so no rows of its own): its window's years that have the
 * line and why the rest do not, read on the what-if's own built params (`params`, the copy `applyBundle` builds at the
 * offset its run and Apply read) through the one per-year reading (`conversionLines.lineYearAbsences`), with everyone
 * living (the register's Tier 2 *A line plan the tray holds doesn't say which years of its window it fills until it is
 * applied*, its held half). `null` with no params (the date route before a run).
 */
export function heldLineWindow(
  plan: RothConversionLinePlan,
  params: SimulationParams | null,
  startCalendarYear: number,
): { readonly lineYears: readonly number[]; readonly absent: readonly LineAbsentRun[] } | null {
  if (params === null) return null
  const reasons = lineYearAbsences(params, plan.line)
  const horizon = reasons.length
  const couple = params.people.length >= 2
  const start = startCalendarYear
  const reasonOf = (a: LineAbsence): LineAbsentReason | undefined => {
    switch (a.kind) {
      case 'off':
      case 'unpriced':
      case 'no-bill':
        return undefined
      case 'working': {
        if (!couple) return { kind: 'working', who: 'one' }
        const workers = a.working.filter(Boolean).length
        if (workers >= 2) return { kind: 'working', who: 'both' }
        return a.onMedicare[a.working.findIndex((w) => !w)] === true ? { kind: 'working', who: 'one-other-on-medicare' } : { kind: 'working', who: 'one-of-two' }
      }
      case 'all-medicare':
        if (a.turning65.length > 0) return { kind: 'turning-65', who: !couple ? 'one' : a.turning65.length >= 2 ? 'both' : 'one-of-two' }
        return { kind: 'on-medicare', living: couple ? 'both' : 'one' }
      case 'no-discount':
        return { kind: 'no-discount', ...(couple ? {} : { who: 'one' as const }) }
      case 'no-limit-rules':
        return { kind: 'no-limit-rules' }
      case 'before-first-bill':
        return { kind: 'before-first-bill', billYear: start + a.firstIncomeSimYear + a.lookback, incomeYear: start + a.firstIncomeSimYear }
      case 'after-last-bill':
        return { kind: 'after-last-bill', billYear: start + horizon - 1, incomeYear: start + horizon - 1 - a.lookback }
    }
  }
  const lineYears: number[] = []
  const groups = new Map<string, { years: number[]; reason: LineAbsentReason }>()
  for (let t = plan.startYearOffset; t < plan.startYearOffset + plan.years; t++) {
    const a = reasons[t]
    if (a === null) {
      lineYears.push(start + t)
      continue
    }
    const reason = a === undefined ? ({ kind: 'ended', lastYear: start + horizon - 1 } as const) : reasonOf(a)
    if (reason === undefined) continue
    const key = JSON.stringify(reason)
    const group = groups.get(key)
    if (group === undefined) groups.set(key, { years: [start + t], reason })
    else group.years.push(start + t)
  }
  return { lineYears, absent: [...groups.values()].sort((a, b) => a.years[0]! - b.years[0]!) }
}

/** The calendar years a line plan converts in, filling to its line ({@link lineYears}' `fills`); `null` as there. */
export function lineFillYears(plan: RothConversionLinePlan, committed: CommittedPlanRows | null | undefined): readonly number[] | null {
  return lineYears(plan, committed)?.fills ?? null
}

/** The stretches of `plan` that fill to a line, in order: none, one for a line plan, or a list's own. */
export const lineStretchesOf = (plan: RothConversionPlan | null | undefined): readonly RothConversionLinePlan[] =>
  plan === null || plan === undefined ? [] : rothStretches(plan).filter(isRothLinePlan)

/** The calendar years between a plan's stretches: it converts nothing in them. */
export function rothGapYears(plan: RothConversionPlan, startCalendarYear: number): readonly number[] {
  const stretches = rothStretches(plan)
  return stretches.slice(1).flatMap((s, i) => {
    const free = stretches[i]!.startYearOffset + stretches[i]!.years
    return Array.from({ length: s.startYearOffset - free }, (_, k) => startCalendarYear + free + k)
  })
}
