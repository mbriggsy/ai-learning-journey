/**
 * src/ui/screens/retirement/savingsView.ts: Retirement → Analysis → Savings, the pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC17; ref 2.11; `rc-analysis/savings-tab-retirement-analysis__…13-16-56-2x.png`,
 * `-13-28-20-2x.png`). `Savings.tsx` draws what this returns.
 *
 * THE CHARTS, each side's own ("<chart>: <its name>"), over the WORKING rows (before the run's first retired year):
 * - deposits this year: row one's deposits by account (`contribution`: the household's AND the employer's, said so),
 *   one bar per kind in Balance Sheet's look; beside it the household's own share of pay where the run carries it
 *   (`workingYear.ownDeposits` over `workingYear.pay`: the employer's match left out, said so);
 * - deposits each year until work stops: the same, stacked per working year;
 * - deposits as a share of pay: each working year's own deposits over its gross pay, in percent;
 * - left over in working years: each working year's money in less money out (`workingYear.leftOver`), a short year
 *   drawn under the zero line, cross-hatched, as what it draws from savings.
 * - growth from the market in working years: each working year's growth in dollars (`ledgerRowMarketGrowth`) over the money
 *   added (`ledgerRowMoneyIn`), a losing year drawn under the zero line, cross-hatched. The words under it say what comes out of
 *   savings in the same years (`ledgerRowMoneyOut`).
 * A RETIRED household sees one chart, this year's deposits (plan RC17), and a line saying why.
 *
 * THE PAY CHECK'S ROWS: a working row carries `workingYear` only in a year the run checks pay against what a working year
 * costs (W). Every date answer's run carries W (on the date route W is a missing fact until it carries, council
 * wf_4e81f0de-84e, 2026-12-09, which retired RC17's "not asked yet" arm and its door), so a working row without it is a
 * year no worker is alive in (`simulate.ts`'s clamp needs a living worker): no pay to share, nothing left over. The share
 * and left-over charts read the rows that carry it.
 *
 * NOTHING DEPOSITED: where the working years put in nothing, the per-year chart says so in words, and where the household's
 * own deposits come to nothing, the share chart does too, never an all-$0 picture (milestone 4's review, X5; RC16's rule
 * for an all-$0 picture, as this year's chart already does).
 *
 * The money-ran-out row forfeits its deposits (`LedgerLoopRow`), so it counts in nothing here.
 *
 * FUTURE DOLLARS (`raisedAnalysis`): the view is composed on today's dollars, which every word here is read from, and again on
 * the raised rows for the points and the axis alone. This year's deposits and the share of pay are the same in both.
 */
import { buildYTicks, niceLattice } from '@viz/bandData'
import type { KindBar } from '@viz/charts/kindBarsOptions'
import type { YearSource } from '@viz/charts/incomeSourcesOptions'
import type { LedgerBalances, LedgerWorkingYear, LedgerYearRow } from '@shared/model'
import { ledgerRowDeposits, ledgerRowLeftOverKept, ledgerRowMarketGrowth, ledgerRowMoneyIn, ledgerRowMoneyOut } from '@engine/sequencing'
import { copy, slots } from '../../copy'
import { futureLines, wordsIn } from '../../futureDollarsWords'
import { formatDeltaDollar, mmAxisFormatterFor, subtractableDollarBlock } from '../../money'
import { formatTableDollars, tableFigure } from '../../workbench/yearTableChrome'
import { comparisonAxis, type ComparisonAxis } from '../tax/taxRunsView'
import { firstRetiredT, futureCaption, futureNotes, gateSides, holdsDollars, isRaisedAnalysis, pctWords, ranOutNote, seriesFrom, sideMeta, todaysAnalysis, workingPaidRows, yearOf, type AnalysisInput, type ReadySide, type SideId } from './analysisRuns'
import { cmpFigure } from './comparisonsView'

export type SavingsKind = 'this-year' | 'per-year' | 'share' | 'left-over' | 'growth'
export type SavingsChart = `${SavingsKind}:${SideId}`

/** The four kinds of account in Balance Sheet's look (taxable solid blue, pre-tax hatched orange, Roth dotted green,
 *  HSA lined sky). */
export const DEPOSIT_KINDS: readonly { readonly id: keyof LedgerBalances; readonly name: string; readonly colorIndex: number; readonly pattern: KindBar['pattern'] }[] = [
  { id: 'taxable', name: copy.taxStratSourceTaxable, colorIndex: 0, pattern: 'solid' },
  { id: 'pretax', name: copy.taxStratSourcePretax, colorIndex: 2, pattern: 'hatch' },
  { id: 'roth', name: copy.taxStratSourceRoth, colorIndex: 1, pattern: 'dots' },
  { id: 'hsa', name: copy.taxStratSourceHsa, colorIndex: 4, pattern: 'lines' },
]

export interface SavingsMenuItem {
  readonly id: SavingsChart
  readonly label: string
}

interface Menu {
  readonly charts: readonly SavingsMenuItem[]
  readonly chart: SavingsChart
  /** Which future the chart is drawn in, as its notes say it (`futureCaption`): the Market picker is described by it
   *  wherever the notes print it. Absent before the sides are ready. */
  readonly caption?: string
}

export type SavingsView =
  | (Menu & { readonly kind: 'words'; readonly words: string; readonly metrics: readonly string[]; readonly notes: readonly string[] })
  | (Menu & {
      readonly kind: 'bars'
      readonly title: string
      readonly bars: readonly KindBar[]
      readonly ticks: readonly { readonly dollars: number; readonly label: string }[]
      readonly metrics: readonly string[]
      readonly notes: readonly string[]
      readonly updating: boolean
    })
  | (Menu &
      ComparisonAxis & {
        readonly kind: 'years'
        readonly title: string
        readonly sources: readonly YearSource[]
        readonly ticks: readonly { readonly value: number; readonly label: string }[]
        readonly percent: boolean
        /** What dollars the words are in, first in the column, where the chart beside them is in future dollars. */
        readonly dollars?: string
        /** The key-metric column at the wider share: the growth chart, whose notes are the longest here, and any chart in
         *  future dollars, whose notes say so. */
        readonly split?: 'notes'
        readonly metrics: readonly string[]
        readonly notes: readonly string[]
        readonly updating: boolean
      })

const KIND_LABEL: Readonly<Record<SavingsKind, (title: string, aged?: number) => string>> = {
  'this-year': slots.savThisYearOf,
  'per-year': slots.savPerYearOf,
  share: slots.savShareOf,
  'left-over': slots.savLeftOverOf,
  growth: slots.savGrowthOf,
}

/** The menu: a retired household's one chart (this year's deposits, on your plan's side), a working household's five
 *  per side. */
export function savingsMenu(sides: readonly { readonly id: SideId; readonly title: string }[], working: boolean, aged?: number): SavingsMenuItem[] {
  if (!working) {
    const plan = sides.find((s) => s.id === 'compared') ?? sides[0]!
    return [{ id: 'this-year:compared', label: KIND_LABEL['this-year'](plan.title, aged) }]
  }
  const kinds: readonly SavingsKind[] = ['this-year', 'per-year', 'share', 'left-over', 'growth']
  return kinds.flatMap((k) => sides.map((s) => ({ id: `${k}:${s.id}` as const, label: KIND_LABEL[k](s.title, aged) })))
}

export function shownSavingsChart(asked: SavingsChart, menu: readonly SavingsMenuItem[]): SavingsChart {
  if (menu.some((m) => m.id === asked)) return asked
  const kind = asked.split(':')[0]
  return menu.find((m) => m.id === `${kind}:compared`)?.id ?? menu[0]!.id
}

/** A working row that carries the pay check's lines (the header). */
type PaidRow = LedgerYearRow & { readonly workingYear: LedgerWorkingYear }

const depositsOf = (r: LedgerYearRow): number => r.contribution.taxable + r.contribution.pretax + r.contribution.roth + r.contribution.hsa

type SavingsInput = AnalysisInput & { readonly chart: SavingsChart; readonly working: boolean; readonly aged?: number }

/** `aged`: the first year of a plan opened in a later one. Its first year's deposits are then that year's, by name, never "this year's". */
export function savingsView(input: SavingsInput): SavingsView {
  if (!isRaisedAnalysis(input)) return composeSavings(input, false)
  const view = composeSavings(todaysAnalysis(input), true)
  const [kind, id] = view.chart.split(':') as [SavingsKind, SideId]
  // The first year's dollars are today's.
  if (kind === 'this-year' || view.kind === 'bars') return view
  const label = holdsDollars([...(view.kind === 'words' ? [view.words] : view.metrics), ...view.notes])
  if (view.kind === 'words' || view.percent) return label ? { ...view, notes: [copy.displayFiguresToday, ...view.notes] } : view
  const drawn = composeSavings(input, true)
  const meta = sideMeta(input, id)
  if (drawn.kind !== 'years' || meta === undefined) return view
  const last = Math.max(...view.sources.flatMap((s) => s.points.map((p) => p.year)))
  return {
    ...view,
    sources: seriesFrom(view.sources, drawn.sources),
    ticks: drawn.ticks,
    split: 'notes',
    ...(label ? { dollars: copy.displayWordsToday } : {}),
    notes: [...futureLines(meta, last - meta.startCalendarYear, { balances: kind === 'growth' ? 'growth' : false, income: false }), ...view.notes],
  }
}

/** `turned`: the chart these words stand beside is in future dollars. */
function composeSavings(input: SavingsInput, turned: boolean): SavingsView {
  const declared = input.alternative === null ? [input.compared] : [input.alternative, input.compared]
  const charts = savingsMenu(declared, input.working, input.aged)
  const chart = shownSavingsChart(input.chart, charts)
  const menu: Menu = { charts, chart }
  const gate = gateSides(input)
  if (gate.kind === 'words') return { ...menu, kind: 'words', words: gate.words, metrics: [], notes: [] }
  const market = input.future
  const [kind, sideId] = chart.split(':') as [SavingsKind, SideId]
  const side = gate.sides.find((s) => s.id === sideId) ?? gate.sides.at(-1)!
  const title = charts.find((c) => c.id === chart)!.label
  const tail = futureNotes(input, [side], false, undefined, false)
  // The same under the words that stand in a chart's place: no chart there for the stop line to name.
  const wordsTail = futureNotes(input, [side], false, undefined, false, 'figures')
  const captioned: Menu = { ...menu, caption: futureCaption(input, [side]) }
  // A run whose money runs out in its first year deposits nothing (that row forfeits its deposits) and has no working
  // year to show: every chart says why, never a calm "nothing goes in".
  if (side.rows[0]?.ranOut === true) return { ...captioned, kind: 'words', words: ranOutNote([side], market, null)!, metrics: [], notes: wordsTail }

  if (kind === 'this-year') {
    const row = side.rows[0]
    const retiredNote = input.working ? [] : [input.aged === undefined ? copy.savRetiredNote : slots.savRetiredNoteIn(input.aged)]
    const total = row === undefined ? 0 : depositsOf(row)
    // A plan that saves the income a retired year leaves puts money in with no deposit from pay.
    const saved = formatDeltaDollar(row?.incomeSaved ?? 0) !== '0'
    if (row === undefined || total <= 0) return { ...captioned, kind: 'words', words: input.aged !== undefined ? slots.savNoDepositsIn(input.aged, saved) : saved ? copy.savNoDepositsFromPay : copy.savNoDeposits, metrics: [], notes: [...(saved ? [slots.savIncomeSaved(formatDeltaDollar(row!.incomeSaved!), input.aged)] : retiredNote), ...wordsTail] }
    const lattice = niceLattice(total > 0 ? Math.max(...DEPOSIT_KINDS.map((k) => row.contribution[k.id])) : 1)
    const year = yearOf(side.meta, row)
    const w = row.workingYear
    // The pay as Cash Flows prints it (`tableFigure`): year 0's entered pay exact, a later year's with "~".
    const pay = w === undefined ? null : tableFigure(w.pay, { sign: '', entered: true, t: row.t })
    const own =
      w !== undefined && w.pay > 0 && pay !== null
        ? [slots.savOwnShare(formatDeltaDollar(w.ownDeposits), pctWords(w.ownDeposits / w.pay), `${pay.approx ? '~' : ''}$${formatTableDollars(w.pay)}`)]
        : []
    return {
      ...captioned,
      kind: 'bars',
      title,
      bars: DEPOSIT_KINDS.map((k) => ({
        id: k.id,
        name: k.name,
        value: row.contribution[k.id],
        figure: cmpFigure(row.contribution[k.id]),
        colorIndex: k.colorIndex,
        pattern: k.pattern,
        point: slots.taxStratBarPoint(k.name, formatDeltaDollar(row.contribution[k.id])),
      })),
      ticks: buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)),
      metrics: [slots.savThisYear(formatDeltaDollar(total), year), ...own],
      notes: [copy.savMatchNote, ...retiredNote, ...tail],
      updating: gate.updating,
    }
  }

  const rows = workingPaidRows(side)
  const first = rows[0]
  const last = rows.at(-1)
  if (first === undefined || last === undefined) return { ...captioned, kind: 'words', words: slots.savNoWorkingYears(market), metrics: [], notes: wordsTail }
  const from = yearOf(side.meta, first)
  const through = yearOf(side.meta, last)
  const axis = comparisonAxis(side.meta, input.timeAxis)
  const out = ranOutNote([side], market, null)
  const outNotes = out !== undefined && endBeforeRetiring(side) ? [out] : []
  const base = { ...captioned, ...axis, kind: 'years' as const, title, updating: gate.updating }

  if (kind === 'per-year') {
    const sources: YearSource[] = DEPOSIT_KINDS.map((k) => ({
      id: k.id,
      name: k.name,
      colorIndex: k.colorIndex,
      pattern: k.pattern,
      points: rows.map((r) => ({ year: yearOf(side.meta, r), value: Math.max(0, r.contribution[k.id]) })),
    }))
    const tops = rows.map(depositsOf)
    const all = tops.reduce((a, b) => a + b, 0)
    // Nothing goes in, in any working year: the words, never an all-$0 chart (X5).
    if (formatDeltaDollar(all) === '0') return { ...captioned, kind: 'words', words: slots.savNoDepositsYears(from, through, market), metrics: [], notes: [...outNotes, ...wordsTail] }
    const lattice = niceLattice(Math.max(1_000, ...tops))
    return {
      ...base,
      sources,
      ticks: buildYTicks(lattice, mmAxisFormatterFor(lattice.ceiling)).map((t) => ({ value: t.dollars, label: t.label })),
      percent: false,
      metrics: [slots.savPerYear(formatDeltaDollar(all), from, through, market)],
      notes: [copy.savMatchNote, ...outNotes, ...tail],
    }
  }

  if (kind === 'growth') {
    const at = (r: LedgerYearRow, value: number) => ({ year: yearOf(side.meta, r), value })
    // `workingPaidRows` leaves out the run-out row, the one row with no growth figure.
    const grown = (r: LedgerYearRow): number => ledgerRowMarketGrowth(r) ?? 0
    const sum = (f: (r: LedgerYearRow) => number): number => rows.reduce((s, r) => s + f(r), 0)
    const gain = (r: LedgerYearRow): number => Math.max(0, grown(r))
    const loss = (r: LedgerYearRow): number => Math.max(0, -grown(r))
    const net = sum(grown)
    const [added, taken, gained, lost] = [sum(ledgerRowMoneyIn), sum(ledgerRowMoneyOut), sum(gain), sum(loss)].map(formatDeltaDollar) as [string, string, string, string]
    // Where both halves print beside what they come to, the three share one grain, so his own subtraction holds.
    const both = gained !== '0' && lost !== '0'
    const fig = both ? subtractableDollarBlock(sum(gain), sum(loss)) : formatDeltaDollar
    const netFig = fig(net)
    const oneYear = from === through
    // The chart draws no money coming out, so the words always say it.
    const moneyLines =
      taken === '0' ? (added === '0' ? [] : [slots.savMoneyAdded(added, oneYear)]) : [added === '0' ? slots.savMoneyOut(taken, oneYear) : slots.savMoneyInAndOut(added, taken)]
    if (added === '0' && gained === '0' && lost === '0') return { ...captioned, kind: 'words', words: slots.savNoGrowthYears(from, through, market), metrics: [], notes: [...moneyLines, ...outNotes, ...wordsTail] }
    // Each year's growth is a signed change to the same money, so their sum is what the market did: said first, since the
    // first line is also the chart's spoken description. (The left over and the short years below are never netted, for a
    // reason of their own: the engine credits only a year with money left.)
    const netLine = netFig === '0' ? slots.savMarketEven(from, through, market) : net > 0 ? slots.savMarketUp(netFig, from, through, market) : slots.savMarketDown(netFig, from, through, market)
    const holds = (f: (r: LedgerYearRow) => number): boolean => sum(f) > 0
    const addedNote = slots.savAddedNote({ deposits: holds(ledgerRowDeposits), leftOver: holds(ledgerRowLeftOverKept), oneTime: holds((r) => r.oneTimeIn ?? 0) })
    return {
      ...base,
      // The wide notes column in both markets, so the chart keeps its shape as the market changes: beside the narrow one its
      // notes, not its plot, set the panel's height, and `dateshort`'s rough market ran past his window (738.9 of 731).
      split: 'notes',
      sources: [
        { id: 'added', name: copy.savAddedName, colorIndex: 0, pattern: 'solid', points: rows.map((r) => at(r, ledgerRowMoneyIn(r))) },
        { id: 'market-up', name: copy.savMarketUpName, colorIndex: 3, pattern: 'vlines', points: rows.map((r) => at(r, gain(r))) },
        { id: 'market-down', name: copy.savMarketDownName, colorIndex: 5, pattern: 'cross', points: rows.map((r) => at(r, -loss(r))) },
      ].filter((s) => s.points.some((p) => Math.abs(p.value) >= DUST)) as YearSource[],
      ticks: signedTicks(Math.max(...rows.map((r) => ledgerRowMoneyIn(r) + gain(r))), Math.max(...rows.map(loss))),
      percent: false,
      metrics: [
        netLine,
        ...(both ? [slots.savMarketGoodAndLosing(fig(sum(gain)), fig(sum(loss)))] : []),
        ...moneyLines,
      ],
      // The chart's own words are one note: three short ones took two more lines, and the rough market's page ran past his frame.
      notes: [[wordsIn(turned, 'marketGrowthNote'), ...(lost === '0' ? [] : [copy.savMarketLossNote]), ...(added === '0' ? [] : [addedNote])].join(' '), ...outNotes, ...tail],
    }
  }

  // The pay check's two charts read the working rows that carry it (the header: every one, in a year a worker is alive).
  const paid = rows.filter((r): r is PaidRow => r.workingYear !== undefined)
  const paidFirst = paid[0]
  const paidLast = paid.at(-1)
  if (paidFirst === undefined || paidLast === undefined) return { ...captioned, kind: 'words', words: slots.savNoWorkingYears(market), metrics: [], notes: wordsTail }
  const paidFrom = yearOf(side.meta, paidFirst)
  const paidThrough = yearOf(side.meta, paidLast)

  if (kind === 'share') {
    const pts = paid.flatMap((r) => (r.workingYear.pay > 0 ? [{ year: yearOf(side.meta, r), value: (r.workingYear.ownDeposits / r.workingYear.pay) * 100 }] : []))
    // From 1.5: a 0.5 step, whose one-decimal labels print exactly (a 0.25 step printed 0.25 as "0.3%").
    const lattice = niceLattice(Math.max(1.5, ...pts.map((p) => p.value)))
    const own = paid.reduce((s, r) => s + r.workingYear.ownDeposits, 0)
    const pay = paid.reduce((s, r) => s + r.workingYear.pay, 0)
    // None of the pay goes in as the household's own deposits: the words, never "about 0.0% of your pay" (X5).
    if (formatDeltaDollar(own) === '0') return { ...captioned, kind: 'words', words: slots.savNoOwnDeposits(paidFrom, paidThrough, market), metrics: [], notes: [...outNotes, ...wordsTail] }
    return {
      ...base,
      sources: [{ id: 'share', name: copy.savShareName, colorIndex: 0, pattern: 'solid', points: pts }],
      ticks: buildYTicks(lattice, (n) => slots.analysisPercent(String(Math.round(n * 10) / 10))).map((t) => ({ value: t.dollars, label: t.label })),
      percent: true,
      metrics: [slots.savShare(pctWords(pay > 0 ? own / pay : 0), paidFrom, paidThrough, market)],
      notes: [...outNotes, ...tail],
    }
  }

  // Left over: money in less money out; a short year below the line, cross-hatched (it draws from savings).
  // Less what it paid of the year's own premiums and taxes, in a year the 59½ hold kept savings shut (U7).
  const leftOf = (r: (typeof paid)[number]): number => Math.max(0, r.workingYear.leftOver - (r.workingYear.paidFromLeftOver ?? 0))
  const left = paid.map((r) => ({ year: yearOf(side.meta, r), value: leftOf(r) }))
  const short = paid.map((r) => ({ year: yearOf(side.meta, r), value: -Math.max(0, r.workingYear.shortfall) }))
  const up = Math.max(0, ...left.map((p) => p.value))
  const down = Math.max(0, ...short.map((p) => -p.value))
  const ticks = signedTicks(up, down)
  // The left over and the short years stated apart, never netted: the engine credits only a year with money left
  // (`workingYearCredit`), so a net would set a kept figure beside a smaller "in all" and under-state what was drawn.
  const leftSum = paid.reduce((s, r) => s + leftOf(r), 0)
  const leftFig = formatDeltaDollar(leftSum)
  const shortFig = formatDeltaDollar(paid.reduce((s, r) => s + Math.max(0, r.workingYear.shortfall), 0))
  // What the run keeps of a left over (`leftOverCredit`, landed in taxable; each year's at most its cash): said, so a
  // left over is never read as saved, credited to the side whose chart this is (X3), and, where the rest prints as $0
  // or both figures print the same with under $1,000 between them, "all of it" rather than a rest that isn't there (O5):
  // since 2027's printed tax figures a plan's 2027 to 2029 can sit $32 to $132 over the yearly amount it keeps. A larger
  // rest is always said: past $100,000 the figures round to $10,000, which could hide thousands.
  const kept = paid.reduce((s, r) => s + r.leftOverCredit, 0)
  const keptLine =
    kept <= 0
      ? slots.savLeftOverNoneKept(side.mid)
      : formatDeltaDollar(leftSum - kept) === '0' || (formatDeltaDollar(kept) === leftFig && leftSum - kept < 1_000)
        ? slots.savLeftOverAllKept(side.mid)
        : slots.savLeftOverKept(side.mid, formatDeltaDollar(kept))
  const leftLines = leftFig === '0' ? [] : [slots.savLeftOver(leftFig, paidFrom, paidThrough, market), keptLine]
  const shortLines = shortFig === '0' ? [] : [slots.savShortDrawn(shortFig, paidFrom, paidThrough, market)]
  const lines = leftLines.length + shortLines.length === 0 ? [slots.savEven(paidFrom, paidThrough, market)] : [...leftLines, ...shortLines]
  return {
    ...base,
    sources: [
      { id: 'left', name: copy.savLeftOverName, colorIndex: 0, pattern: 'solid', points: left },
      { id: 'short', name: copy.savShortName, colorIndex: 5, pattern: 'cross', points: short },
    ].filter((s) => s.points.some((p) => Math.abs(p.value) >= DUST)) as YearSource[],
    ticks,
    percent: false,
    metrics: lines,
    notes: [copy.savLeftOverNote, ...outNotes, ...tail],
  }
}

/** The half cent under which a year's market growth is float dust (a flat market's $0). */
const DUST = 0.005

/** The ticks of a chart that can go below $0: whole steps from its lowest column to its highest, a figure below $0 in
 *  parentheses. */
export function signedTicks(upRaw: number, downRaw: number): { value: number; label: string }[] {
  const up = upRaw >= DUST ? upRaw : 0
  const down = downRaw >= DUST ? downRaw : 0
  // The step is sized on the whole span, both sides of $0: sized on the taller side, two tall sides made nine labels, which touch.
  const lattice = niceLattice(Math.max(1_000, up + down))
  const above = up > 0 ? Math.max(1, Math.ceil(up / lattice.step - 1e-9)) : 0
  const below = down > 0 ? Math.max(1, Math.ceil(down / lattice.step - 1e-9)) : 0
  const fmt = mmAxisFormatterFor(lattice.step * Math.max(above, below, 1))
  const ticks: { value: number; label: string }[] = []
  for (let k = -below; k <= Math.max(above, below === 0 ? 1 : 0); k++) {
    const v = k * lattice.step
    ticks.push({ value: v, label: v < 0 ? `(${fmt(-v)})` : fmt(v) })
  }
  return ticks
}

/** The run's money ran out before its first retired year: its working rows end there. */
function endBeforeRetiring(side: ReadySide): boolean {
  const last = side.rows.at(-1)
  return last !== undefined && last.ranOut && last.t < firstRetiredT(side.meta)
}
