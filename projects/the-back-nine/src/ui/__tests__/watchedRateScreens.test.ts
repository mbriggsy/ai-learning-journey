/**
 * Map gap 9's KTD9 (R29): the screens that show a withdrawal rate read the engine's ONE opening savings and ONE watched
 * dollars (`ledgerRowOpeningSavings`, `ledgerRowWatchedDollars`, `watchedRate`, `src/engine/sequencing.ts`), the same
 * functions a spending rule reads, and no screen's figure moved: analysisRuns' two readers (`startTotal`, `withdrawn`:
 * Comparisons, Savings and Retirement Details read them), Retirement Details' rate chart and Snapshot's rate dial.
 *
 * THE INDEPENDENT PATH: each reader's expression as it stood before U3, written out here, compared bit for bit
 * (`Object.is`) on the rows of every all-retired dev seed's steady and rough futures (the plan's own table runs), on
 * two working seeds' candidate runs, and on rows where inherited balances leave the run. (The rate chart's composer is
 * read on `analysisTabs.test.ts`' fixture against these same readers.)
 */
import { describe, expect, it } from 'vitest'
import { ledgerRowInheritedSpent, ledgerRowStartTotal, watchedRate } from '@engine/sequencing'
import { simulate, steadyFuture } from '@engine/simulate'
import { buildCandidateParams } from '@engine/dateSearch'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import type { LedgerYearRow, SimulationParams } from '@shared/model'
import type { ModelAnswer } from '@store/memoryModel'
import { DEV_SEEDS } from '../devSeeds'
import { tableRunFor } from '../workbench/tableRun'
import { startTotal, withdrawn } from '../screens/retirement/analysisRuns'
import { steadyStats } from '../screens/dashboard/snapshotView'

/** analysisRuns' `startTotal` as it stood before U3. */
const oldStartTotal = (r: LedgerYearRow): number => {
  const start = ledgerRowStartTotal(r)
  return r.inherited === undefined ? start : start - r.inherited.reduce((s, e) => s + e.leftTheRun, 0)
}
/** analysisRuns' `withdrawn` as it stood before U3, with the gift sent straight from an IRA that joined it later (`ncloss`). */
const oldWithdrawn = (r: LedgerYearRow): number => {
  const general = r.draw.taxable + r.draw.pretax + r.draw.roth + r.hsaSpend
  const beforeGift = r.inherited === undefined ? general : general + ledgerRowInheritedSpent(r)
  return r.iraGift === undefined ? beforeGift : beforeGift + r.iraGift.total
}
/** Retirement Details' and Snapshot's rate as they stood before U3 (both gated on an opening above 0). */
const oldRatePercent = (r: LedgerYearRow): number => (oldWithdrawn(r) / oldStartTotal(r)) * 100

const rowsOf = (params: SimulationParams, seed: number, options: Parameters<typeof simulate>[2]): readonly LedgerYearRow[] => {
  const out = simulate(params, seed, options)
  if (out.indeterminate || out.infeasible) throw new Error(`[test setup] ${JSON.stringify(out)}`)
  return out.distribution.ledgerRows ?? []
}

/** Every all-retired seed's two table runs, through the app's own table core. */
const spineRows: { readonly key: string; readonly rows: readonly LedgerYearRow[]; readonly meta: Parameters<typeof steadyStats>[1] }[] = []
for (const [key, draft] of Object.entries(DEV_SEEDS)) {
  const run = tableRunFor({ kind: 'headline', tier: 'final', draft, inputKey: 'k' } as unknown as ModelAnswer)
  if (run.kind !== 'run') continue
  for (const view of ['steady', 'rough'] as const) {
    const ask = run.views[view]
    if (ask.kind !== 'run') continue
    spineRows.push({ key: `${key} ${view}`, rows: rowsOf(ask.request.params, ask.request.seed, ask.request.options), meta: run.meta })
  }
}
/** Two working seeds at a stop nine years out (ledgerRows.test.ts' `dateRun`). */
const workingRows = (['date', 'dip'] as const).map((key) => {
  const input = buildDateInput(DEV_SEEDS[key])
  if (input === null) throw new Error(`[test setup] ${key} builds no date input`)
  const params = buildCandidateParams(input, 9, 1)
  return { key, rows: rowsOf(params, DEV_SEEDS[key].seed!, { namedFuture: steadyFuture(params), ledgerRows: true }) }
})
/** `inherited` with both IRAs left to someone else and their heir dying in year 2: both leave the run that year. */
const exitRows = (() => {
  const base = { ...buildSpineParams(DEV_SEEDS.inherited)!, paths: 1 }
  const params: SimulationParams = { ...base, overlay: { ...base.overlay!, inheritedIras: base.overlay!.inheritedIras!.map((l) => ({ ...l, leftTo: 'someone-else' as const })) } }
  return rowsOf(params, 1, { namedFuture: { ...steadyFuture(params), longevityU: [0.98, 0.02] }, ledgerRows: true })
})()

describe('the screens’ withdrawal-rate readers are the engine’s one figure, and no figure moved', () => {
  it('[test setup] the fixtures hold many seeds, both kinds of route, an HSA, inherited IRAs and a balance leaving the run', () => {
    expect(spineRows.length).toBeGreaterThan(20)
    const all = [...spineRows.flatMap((s) => s.rows), ...workingRows.flatMap((w) => w.rows), ...exitRows]
    expect(all.some((r) => r.hsaSpend > 0)).toBe(true)
    expect(all.some((r) => r.inherited !== undefined)).toBe(true)
    expect(exitRows.some((r) => (r.inherited ?? []).some((e) => e.leftTheRun > 0))).toBe(true)
    expect(workingRows.every((w) => w.rows.some((r) => r.workingYear !== undefined))).toBe(true)
  })

  it('startTotal, withdrawn and the rate both screens print are bit for bit their pre-U3 expressions on every row', () => {
    let rated = 0
    for (const { key, rows } of [...spineRows, ...workingRows, { key: 'inherited exit', rows: exitRows }]) {
      for (const r of rows) {
        expect(Object.is(startTotal(r), oldStartTotal(r)), `${key} t=${r.t} start`).toBe(true)
        expect(Object.is(withdrawn(r), oldWithdrawn(r)), `${key} t=${r.t} withdrawn`).toBe(true)
        const open = startTotal(r)
        if (open > 0) {
          rated++
          expect(Object.is(watchedRate(withdrawn(r), open) * 100, oldRatePercent(r)), `${key} t=${r.t} rate`).toBe(true)
        }
      }
    }
    expect(rated).toBeGreaterThan(500)
  })

  it('Snapshot’s dial reads the first retired row’s rate exactly as before, on every all-retired seed', () => {
    for (const { key, rows, meta } of spineRows) {
      const first = rows.find((r) => r.workingYear === undefined)
      const want = first !== undefined && oldStartTotal(first) > 0 ? oldRatePercent(first) : null
      expect(Object.is(steadyStats(rows, meta).ratePercent, want), key).toBe(true)
    }
  })
})
