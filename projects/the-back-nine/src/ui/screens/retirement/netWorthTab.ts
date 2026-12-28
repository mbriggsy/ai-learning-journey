/*
 * src/ui/screens/retirement/netWorthTab.ts: Cash Flows → Net Worth, composed (net worth over time, 2026-12-24;
 * RightCapital's tab of the same name). PURE. Every figure is `netWorthYears`' (`@intake/netWorth`): this file names the parts,
 * lays them out as a chart and a table, and says what they leave out. `cashFlowsView.ts` hosts it.
 *
 * THE CALM-BUT-WRONG RISK. A home still counts after the savings are gone, so a plan that fails could look rich. The run-out
 * year is marked on the chart and in the table, and the line over the chart then says B9 sells no home to pay the bills.
 * This figure never stands beside the odds.
 */
import type { LedgerAfterRunOut, LedgerYearRow, LoanRecord, OneTimeInflow } from '@shared/model'
import { holdsHomeFigure, loansUnpaidFrom, netWorthYears, planHomes, type NetWorthYear, type PlanHome } from '@intake/netWorth'
import type { ScenarioDraft } from '@store/memoryModel'
import type { YearSource } from '@viz/charts/incomeSourcesOptions'
import { copy, slots } from '../../copy'
import { inEachYearsDollars, levelAt } from '../../futureDollars'
import { buysToday, futureLines, wordsOn } from '../../futureDollarsWords'
import type { TimeAxis } from '../../displaySettings'
import { priceFrameOfMeta, careSaleTOf, type TableMeta } from '../../workbench/tableRun'
import { axisPastNote, comparisonAxis } from '../tax/taxRunsView'
import { signedTicks } from './savingsView'

export interface NetWorthInput {
  /** Your plan's own draft: which homes there are, and what each is worth. */
  readonly draft: ScenarioDraft
  /** The drawn run's one-time list (a what-if can move a sale or leave it out). */
  readonly runInflows: readonly OneTimeInflow[]
  readonly loans: readonly LoanRecord[]
  readonly timeAxis: TimeAxis
}

/** One figure column: `debt` prints in parentheses, `entered` with no "~". */
export interface NetWorthColumn {
  readonly id: string
  readonly header: string
  readonly side: 'own' | 'owe' | 'total'
  readonly entered: boolean
  readonly at: (y: NetWorthYear) => number | null
}

export interface NetWorthChart {
  readonly title: string
  /** Over the chart where the money runs out; null where it lasts. */
  readonly lead: string | null
  readonly description: string
  readonly sources: readonly YearSource[]
  readonly line: { readonly name: string; readonly points: readonly { readonly year: number; readonly value: number | null }[] }
  readonly ticks: readonly { readonly value: number; readonly label: string }[]
  readonly axisTitle: string
  readonly axisOffset: number
  readonly lastYear: number
  readonly ranOut: { readonly year: number; readonly label: string } | null
}

export interface NetWorthTab {
  readonly years: readonly NetWorthYear[]
  readonly columns: readonly NetWorthColumn[]
  readonly chart: NetWorthChart
  /** Directly under the table: what a reader must know to read a year. */
  readonly tableNotes: readonly string[]
  readonly footnotes: readonly string[]
}

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
/** A figure on the chart, to the dollar the table prints: "~$1,234", or "(~$1,234)" below $0. */
export const netWorthFigure = (v: number): string => (v < 0 ? `(~$${grouped.format(-v)})` : `~$${grouped.format(v)}`)

const saleWord = (h: PlanHome): string => h.name ?? copy.careSaleName

function columnsOf(homes: readonly PlanHome[], loans: readonly LoanRecord[], years: readonly NetWorthYear[]): NetWorthColumn[] {
  const several = homes.filter((h) => h.worthReal > 0).length > 1
  const headerOf = (h: PlanHome): string => (h.kind === 'dated' ? slots.netWorthColSale(h.name!) : several && h.kind === 'kept' ? copy.netWorthColKept : copy.netWorthColHome)
  const nextHeader = (h: PlanHome): string => (homes.filter((o) => o.next !== undefined).length > 1 ? slots.netWorthColNextOf(saleWord(h)) : copy.netWorthColNext)
  const loanHeader = (l: LoanRecord, k: number): string => {
    const same = (list: readonly LoanRecord[]): number => list.filter((o) => o.name === l.name).length
    return same(loans) > 1 ? slots.cashFlowsLoanNumbered(l.name, same(loans.slice(0, k + 1))) : l.name
  }
  return [
    { id: 'savings', header: copy.netWorthSavings, side: 'own', entered: false, at: (y) => y.savings },
    ...homes.flatMap((h, i): NetWorthColumn[] => [
      // $0 in the one box says there is no such home, so it has no column.
      ...(h.worthReal > 0 ? [{ id: `home-${h.id}`, header: headerOf(h), side: 'own' as const, entered: true, at: (y: NetWorthYear) => y.homes[i]! }] : []),
      ...(years.some((y) => y.nextHomes[i]! > 0) ? [{ id: `next-${h.id}`, header: nextHeader(h), side: 'own' as const, entered: true, at: (y: NetWorthYear) => y.nextHomes[i]! }] : []),
    ]),
    ...loans.map((l, k): NetWorthColumn => ({ id: `loan-${l.id}`, header: loanHeader(l, k), side: 'owe', entered: false, at: (y) => y.loans[k]! })),
    { id: 'net-worth', header: copy.netWorthTotal, side: 'total', entered: false, at: (y) => y.total },
  ]
}

/** What each home does that a reader would trip over. */
function homeNotes(homes: readonly PlanHome[], start: number, runInflows: readonly OneTimeInflow[], careT: number | null, lastT: number, each: boolean, forOne: boolean): string[] {
  return homes.flatMap((h): string[] => {
    const name = saleWord(h)
    const out: string[] = []
    if (h.boughtAfter !== undefined) out.push(slots.netWorthBoughtAfter(name, start + h.fromT, h.boughtAfter))
    if (h.saleLeftOut) {
      const year = h.kind === 'care' ? start + careT! : runInflows.find((i) => i.id === h.id)!.year
      if (year <= start + lastT || h.kind === 'dated') out.push(slots.netWorthSaleLeftOut(name, year))
    }
    if (h.kind === 'care' && h.soldT === null && !h.saleLeftOut) out.push(h.noCare === true ? copy.netWorthNoCareOne : forOne ? copy.netWorthCareNeverOne : copy.netWorthCareNever)
    if (h.kind === 'dated' && h.soldT === null && !h.saleLeftOut) out.push(slots.netWorthKeptByWhatIf(name))
    if (h.soldT !== null && h.soldT <= lastT) {
      if (h.next?.worthReal === null) out.push(slots.netWorthNextMissing(start + h.soldT))
      if (h.unplaced !== undefined) out.push(slots.netWorthUnplaced(start + h.soldT, name, `$${grouped.format(h.unplaced)}`, h.kind === 'care', each))
    }
    return out
  })
}

/** Null where the plan holds no figure for a home owned today: savings less a mortgage would read far too poor. */
export function netWorthTab(
  input: NetWorthInput,
  run: { readonly rows: readonly LedgerYearRow[]; readonly after: LedgerAfterRunOut | null; readonly meta: TableMeta },
  laterTs: readonly number[],
): NetWorthTab | null {
  const { draft, loans, runInflows, timeAxis } = input
  if (!holdsHomeFigure(draft)) return null
  const { rows, after, meta } = run
  const start = meta.startCalendarYear
  const ranOutT = rows.find((r) => r.ranOut)?.t ?? null
  const careT = careSaleTOf(draft, meta)
  const homes = planHomes(draft, runInflows, careT, ranOutT)
  const level = (t: number): number => levelAt(meta, t)
  const years = netWorthYears(rows, after, laterTs, homes, loans, start, priceFrameOfMeta(meta), level)
  const lastT = years.at(-1)?.t ?? 0
  const columns = columnsOf(homes, loans, years)
  const axis = comparisonAxis(meta, timeAxis)
  const points = (at: (y: NetWorthYear) => number | null) => years.flatMap((y) => (at(y) === null ? [] : [{ year: start + y.t, value: at(y)! }]))
  // A year whose loans are not known shows none, and its line has no point.
  const sources = [
    { id: 'savings', name: copy.netWorthSavings, colorIndex: 0, pattern: 'solid', points: points((y) => y.savings) },
    { id: 'homes', name: copy.netWorthHomes, colorIndex: 10, pattern: 'dots', points: points((y) => y.homesTotal) },
    { id: 'loans', name: copy.netWorthLoans, colorIndex: 5, pattern: 'cross', points: points((y) => (y.loansTotal === null ? null : -y.loansTotal)) },
  ].filter((s) => s.points.some((p) => p.value !== 0)) as YearSource[]
  const totals = years.flatMap((y) => (y.total === null ? [] : [y.total]))
  const up = Math.max(0, ...years.map((y) => (y.savings ?? 0) + y.homesTotal))
  const down = Math.max(0, ...years.map((y) => y.loansTotal ?? 0), ...totals.map((v) => -v))
  const known = years.filter((y) => y.total !== null)
  const [first, last] = [known[0], known.at(-1)]
  const unpaidT = loansUnpaidFrom(rows, after, level, { homes, loans, startCalendarYear: start })
  const dollars = futureLines(meta, lastT, { balances: true, income: false, large: last === undefined ? null : buysToday(meta, last.t, last.total!) })
  const loanBlank = (from: (t: number) => boolean) => loans.filter((_, k) => years.some((y) => from(y.t) && y.loans[k] === null))
  const unread = loanBlank((t) => unpaidT === null || t < unpaidT)
  const afterYears = after !== null && 'years' in after ? after.years : []
  const hsaLeft = afterYears[0] !== undefined && afterYears[0].kind !== 'retired' ? (afterYears[0].hsaLeft ?? 0) : 0
  const soldInView = homes.some((h) => h.soldT !== null && h.soldT <= lastT)
  const nextCounted = homes.some((h) => (h.next?.worthReal ?? 0) > 0)
  const buysLater = meta.buysThings === true || loans.some((l) => l.startsThen === true)
  return {
    years,
    columns,
    chart: {
      title: copy.netWorthChartTitle,
      lead: ranOutT === null ? null : slots.netWorthRanOut(start + ranOutT, years.some((y) => y.t >= ranOutT && y.homesTotal > 0)),
      description: first === undefined ? copy.netWorthChartTitle : slots.netWorthChartWords(start + first.t, netWorthFigure(first.total!), start + last!.t, netWorthFigure(last!.total!)),
      sources,
      line: { name: copy.netWorthTotal, points: years.map((y) => ({ year: start + y.t, value: y.total })) },
      ticks: signedTicks(up, down),
      axisTitle: axis.axisTitle,
      axisOffset: axis.axisOffset,
      lastYear: start + lastT,
      ranOut: ranOutT === null ? null : { year: start + ranOutT, label: copy.rdRanOutBand },
    },
    tableNotes: [
      ...dollars,
      ...(ranOutT === null ? [copy.netWorthNeverSells] : []),
      ...(draft.homeKept === undefined ? [copy.netWorthOtherHome] : []),
      ...homeNotes(homes, start, runInflows, careT, lastT, inEachYearsDollars(meta), meta.people.length === 1),
      ...unread.map((l) => slots.netWorthLoanBlank(l.name)),
      ...(unpaidT !== null && loanBlank((t) => t >= unpaidT).length > 0 ? [slots.netWorthLoansUnpaid(start + unpaidT)] : []),
      ...(rows.some((r) => r.heldAtRunOut !== undefined) ? [copy.netWorthHeldBlank] : []),
      ...(hsaLeft >= 1 ? [slots.afterRunOutHsaNote(grouped.format(Math.round(hsaLeft)))] : []),
    ],
    footnotes: [
      copy.workbenchApproxNote,
      wordsOn(meta, 'netWorthYearEnd'),
      wordsOn(meta, 'netWorthHomePrices'),
      copy.netWorthLoansOnly,
      ...(loans.length > 0 ? [wordsOn(meta, 'netWorthLoanDollars'), ...(soldInView ? [copy.netWorthLoanAfterSale] : [])] : []),
      copy.netWorthBeforeTax,
      buysLater ? `${copy.netWorthLeavesOut} ${copy.netWorthLeavesOutBought}${nextCounted ? ` ${copy.nextHomeCounted}` : ''}` : copy.netWorthLeavesOut,
      ...axisPastNote(meta, rows, timeAxis),
    ],
  }
}
