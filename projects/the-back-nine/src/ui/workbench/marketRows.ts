/**
 * src/ui/workbench/marketRows.ts: a picked market's year rows, for the four pages that offer more than the steady and the
 * rough one (Cash Flows, Comparisons, Savings, Retirement Details; `docs/decisions/workbench-one-future.md` §1).
 *
 * The steady and the rough market run with every answer (`tableRequestsOn`'s two views). A strong, flat or crash market runs
 * ONLY WHILE IT IS PICKED: the side's own steady request with its future swapped, so the plan, its stop year and its
 * spending are the ones the other two views read and no run is built twice. One lane a side.
 *
 * ONE KEY: a result carries the market it ran, the side it was asked for (`side`: your plan's, or a what-if's own bundle)
 * and the run's key. Another market's or another side's never shows; the same side's older answer shows marked as updating,
 * as the two up-front views do (`planRows`).
 */
import { useEffect, useMemo, useState } from 'react'
import { crashFuture, flatFuture, strongFuture, type NamedMarket } from '@engine/reference/roughSequence'
import type { LedgerAfterRunOut, LedgerYearRow, SimulationParams, SimulationResult } from '@shared/model'
import { afterOf, type WhatIfSlot, type WhatIfSlotView } from './whatIfRun'
import { engineRunLane, type EngineRunRequest, type Lane } from '@store/runLanes'
import type { MarketView } from './markets'
import type { TableMeta, TableView, ViewRequest } from './tableRun'

/** A market that runs only while it is picked. */
export type PickedMarket = Exclude<MarketView, TableView>

export const isPickedMarket = (view: MarketView): view is PickedMarket => view !== 'steady' && view !== 'rough'

const FUTURE: Readonly<Record<PickedMarket, (params: SimulationParams) => NamedMarket>> = { strong: strongFuture, flat: flatFuture, crash: crashFuture }

/** A side's request in a picked market: its steady request, its future swapped. Refused where either is, by name. */
export function marketRequest(steady: ViewRequest, market: PickedMarket): ViewRequest {
  if (steady.kind === 'refused') return steady
  const { params, seed, options } = steady.request
  const named = FUTURE[market](params)
  return named.ok ? { kind: 'run', request: { params, seed, options: { ...options, namedFuture: named.future } } } : { kind: 'refused', reason: named.reason }
}

/** One side of a page as built: your plan's table run, that plan at its headline year, or a what-if's own run. */
export interface MarketSource {
  /** Whose rows these are: a result asked for another side never shows here. */
  readonly side: string
  /** The run on a final answer; null while there is none (rows already here stay, marked as updating). */
  readonly run: { readonly key: string; readonly answerKey?: string; readonly meta: TableMeta; readonly views: Readonly<Record<TableView, ViewRequest>> } | null
}

/** A what-if slot's side: its run as built, under its own bundle's key. Null where the slot shows no rows (refused, withheld,
 *  or nothing asked: the page's own words stand there, and no market runs). */
export function slotSource(slot: WhatIfSlot, view: WhatIfSlotView | null): MarketSource | null {
  if (view === null || view.kind !== 'shown') return null
  const { run } = slot.getSnapshot()
  return { side: `what-if:${run.bundleKey}`, run: run.kind === 'run' ? run : null }
}

export type MarketRows =
  | { readonly kind: 'rows'; readonly key: string; /** The answer behind them, where it isn't `key` itself (a what-if's). */ readonly answerKey?: string; readonly rows: readonly LedgerYearRow[]; readonly after: LedgerAfterRunOut | null; readonly meta: TableMeta }
  | { readonly kind: 'error'; readonly key: string }

/** The side's newest rows in the picked market, or undefined while none have landed. `source` null: the side isn't on the
 *  page, or the market is one the page already has. */
export function useMarketRows(source: MarketSource | null, market: MarketView, laneProp?: Lane<EngineRunRequest, SimulationResult>): MarketRows | undefined {
  const lane = useMemo(() => laneProp ?? engineRunLane(), [laneProp])
  const [got, setGot] = useState<{ readonly side: string; readonly market: MarketView; readonly result: MarketRows } | null>(null)
  const run = source?.run ?? null
  const picked = isPickedMarket(market) ? market : null
  const ask = run === null || picked === null || source === null ? null : `${source.side}|${picked}|${run.key}`
  useEffect(() => {
    if (ask === null || run === null || picked === null || source === null) return
    let live = true
    const { side } = source
    const deliver = (result: MarketRows) => {
      if (live) setGot({ side, market: picked, result })
    }
    const request = marketRequest(run.views.steady, picked)
    if (request.kind === 'refused') {
      deliver({ kind: 'error', key: run.key })
      return
    }
    void lane.request(request.request satisfies EngineRunRequest).then((res) => {
      if (res.kind === 'superseded') return
      const rows = res.kind === 'ok' ? res.value.distribution.ledgerRows : undefined
      deliver(rows !== undefined && rows.length > 0 ? { kind: 'rows', key: run.key, ...(run.answerKey !== undefined ? { answerKey: run.answerKey } : {}), rows, after: afterOf(res), meta: run.meta } : { kind: 'error', key: run.key })
    })
    return () => {
      live = false
    }
    // One request per side, market and answer: `ask` names all three.
  }, [ask, lane])
  return got !== null && source !== null && got.side === source.side && got.market === market ? got.result : undefined
}
