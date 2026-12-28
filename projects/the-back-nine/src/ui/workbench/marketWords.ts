/**
 * src/ui/workbench/marketWords.ts: what each market says of itself, for every page that offers more than two (Cash Flows,
 * Maps, its file, and the Analysis tabs): its place in the picker, its caption, and the history year it repeats last.
 * One exhaustive switch a question, so a market added later fails typecheck here until it has its words; the steady and
 * the rough market keep the sentences they had. Every figure is worked out from the committed series and the market every
 * run is built on, never typed.
 */
import { crashYearStockReturn, ROUGH_WINDOW_YEARS, strongWindow, worstStockYear } from '@engine/reference/roughSequence'
import { SHILLER_1925_1995 } from '@engine/reference/shillerSeries'
import { marketFor } from '@intake/ownRates'
import { cashReturnWords } from '../cashReturn'
import { copy, slots } from '../copy'
import { firstRetiredT, ownGrowthNote } from '../screens/retirement/analysisRuns'
import type { MarketView } from './markets'
import type { TableMeta, TableView } from './tableRun'

const LABEL: Readonly<Record<MarketView, string>> = {
  steady: copy.workbenchViewSteady,
  rough: copy.workbenchViewRough,
  strong: copy.workbenchViewStrong,
  flat: copy.workbenchViewFlat,
  crash: copy.workbenchViewCrash,
}
const itemsOf = <M extends MarketView>(views: readonly M[]): readonly { readonly value: M; readonly label: string }[] => views.map((value) => ({ value, label: LABEL[value] }))
/** The picker's list on a page that offers every market. */
export const MARKET_ITEMS = itemsOf<MarketView>(['steady', 'rough', 'strong', 'flat', 'crash'])
/** The list where only the two markets every answer runs in are offered (Tax Strategies, a spending rule's chart). */
export const TWO_MARKET_ITEMS = itemsOf<TableView>(['steady', 'rough'])

/** The history years every pick is made from (the series' first row is the base its first return is taken over). */
const SERIES = { from: SHILLER_1925_1995[1]!.year, through: SHILLER_1925_1995.at(-1)!.year }

/** The strong pick's first year, ranked once (a bisection over 41 windows). */
let strongStart: number | undefined
const strongYears = () => {
  strongStart ??= strongWindow().startYear
  return { start: strongStart, end: strongStart + ROUGH_WINDOW_YEARS - 1, years: ROUGH_WINDOW_YEARS }
}

/** The last history year a market repeats, after which it is steady; undefined where it repeats none (the crash's one year
 *  is in its caption). `roughEnd`: the rough window's. */
export function historyEndYear(market: MarketView, roughEnd: number): number | undefined {
  switch (market) {
    case 'rough':
      return roughEnd
    case 'strong':
      return strongYears().end
    case 'steady':
    case 'flat':
    case 'crash':
      return undefined
  }
}

/** A picked market's caption over the runs shown: what it is, and, on a plan still working, where its years land. The two
 *  markets every page had keep their own (`steady`, `rough`), handed in by the page. */
export function marketCaption(market: MarketView, runs: readonly { readonly name: string; readonly meta: TableMeta }[], had: { readonly steady: () => string; readonly rough: () => string }): string {
  // Row one is a working year in these runs (each at its own stop); all share one first year.
  const working = runs.filter((r) => firstRetiredT(r.meta) > 0)
  const first = runs[0]?.meta.startCalendarYear ?? 0
  switch (market) {
    case 'steady':
      return had.steady()
    case 'rough':
      return had.rough()
    case 'strong': {
      const y = strongYears()
      const at = runs.map((r) => firstRetiredT(r.meta))
      const alike = at.every((k) => k === at[0])
      const stops = (alike ? runs.slice(0, 1) : runs)
        .map((r) => ({ name: alike ? null : r.name, k: firstRetiredT(r.meta) }))
        .filter((s) => s.k > 0)
        .map((s) => ({ name: s.name, year: first + s.k, meets: s.k < y.years ? y.start + s.k : null }))
      return `${slots.workbenchStrongWhat({ ...y, ...SERIES, landsOn: first, stops })}${ownGrowthNote(runs)}`
    }
    case 'flat':
      return slots.workbenchFlatWhat(cashReturnWords(), runs.some((r) => r.meta.investingCostPct !== undefined))
    case 'crash':
      return `${slots.workbenchCrashWhat({ year: first, history: worstStockYear().year, ...SERIES, pct: Math.round(-crashYearStockReturn(runs[0]?.meta.ownMarket ?? marketFor({})) * 100), working: working.length === 0 ? 'none' : working.length === runs.length ? 'all' : 'one' })}${ownGrowthNote(runs)}`
  }
}
