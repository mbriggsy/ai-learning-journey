import { describe, expect, it } from 'vitest'
import { DEFAULT_DISPLAY, type TimeAxis } from '../../../displaySettings'
import { irmaa } from '@engine/constants/health'
import { irmaaScheduleAsCompared } from '@engine/healthOverlay'
import { simulate } from '@engine/simulate'
import type { LedgerYearRow } from '@shared/model'
import type { ModelAnswer } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { formatDeltaDollar } from '../../../money'
import { tableRunFor, type TableMeta } from '../../../workbench/tableRun'
import { whatIfRunFor } from '../../../workbench/whatIfRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import type { SolveRecommendation } from '@engine/solver/solve'
import { armBundle, COMPARISON_CHARTS, comparisonView, detailsView, strategyAnswerOf, taxBundles, taxRunsGate, type ComparisonChart } from '../taxRunsView'
import { DEFAULT_HEIR_BRACKET, strategiesView } from '../strategiesView'
import { armFor, committed, grade, headlineAnswer, leaveMoreRec, record, snap } from './fixtures'
import { yieldEstimateFlags } from '../../../yieldEstimateFlag'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * Tax → Tax Strategies → Comparison and Details (Act 6 · RC8): the two runs' bundles, U14's shared-futures check on
 * both, every chart and table named for its one future, the income tax chart's state clause, the withdrawal stacks on
 * one scale, and Medicare's columns adding up. The rows are the engine's own run of the plan's steady request, never
 * hand-typed.
 */

const RETIRED = DEV_SEEDS.retired

function steadyFor(answer: ModelAnswer): { rows: readonly LedgerYearRow[]; meta: TableMeta } {
  const run = tableRunFor(answer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error(`no steady run: ${run.kind}`)
  const { params, seed, options } = run.views.steady.request
  const out = simulate(params, seed, options)
  if (out.indeterminate || out.infeasible) throw new Error('the steady run failed')
  const rows = out.distribution.ledgerRows
  if (rows === undefined || rows.length === 0) throw new Error('the steady run kept no ledger')
  return { rows, meta: run.meta }
}

const answer = headlineAnswer(RETIRED)
const steady = steadyFor(answer)
const ready = (rows: readonly LedgerYearRow[] = steady.rows): RunRows => ({ kind: 'ready', rows, after: null, meta: steady.meta, updating: false, answerKey: 'k1' })
/** The rough window as the shell computes it (`roughWindowYears`): history's 1966 to 1995, its drop from 1973. */
const ROUGH = { start: 1966, end: 1995, years: 30, dropStart: 1973 } as const
/** Tax Strategies runs on the all-retired route, so its rough caption is today's sentence word for word. */
const ROUGH_WHAT = slots.workbenchRoughWhat(1966, 1995, 30)
/** The same run with the year's income tax cut by a fifth: the recommendation's side of a tax comparison. */
const lowerTax = steady.rows.map((r) => ({ ...r, taxPaid: r.taxPaid * 0.8 }))

describe('the two runs’ bundles', () => {
  it('the winner runs as its withdrawal order and Roth plan; a baseline that IS the plan reads the plan’s own rows', () => {
    const p = leaveMoreRec()
    const draft = { ...RETIRED, drawdownPolicy: 'proportional' as const }
    const { rothConversion: _r, ...noRoth } = draft
    const b = taxBundles(p, noRoth)
    expect(b.winner).toEqual([{ kind: 'withdrawal-order', policy: 'taxable-first' }, { kind: 'roth', conversion: { kind: 'plan', plan: p.winner.conversion } }])
    expect(b.baseline).toBe('plan')
  })

  it('a baseline that differs from the plan (another order, or another Roth plan) runs as its own bundle, field by field', () => {
    const p = leaveMoreRec()
    expect(taxBundles(p, { ...RETIRED, drawdownPolicy: 'taxable-first' }).baseline).toEqual(armBundle(p.noActionBaseline))
    const withRoth = { ...RETIRED, drawdownPolicy: 'proportional' as const, rothConversion: { annualAmountReal: 5_000, startYearOffset: 0, years: 2 } }
    expect(taxBundles(p, withRoth).baseline, 'the plan converts, the baseline arm does not').toEqual(armBundle(p.noActionBaseline))
    expect(armBundle(p.noActionBaseline)[1]).toEqual({ kind: 'roth', conversion: { kind: 'none' } })
  })

  it('the Roth plan is compared by kind and line too (gap 6, U3): a line plan is the plan only when it IS the plan’s line plan', () => {
    const line = { line: 'bracket-22', startYearOffset: 0, years: 2 } as const
    const p = leaveMoreRec()
    const lineBaseline = { ...p, noActionBaseline: { ...p.noActionBaseline, conversion: line } }
    const draft = { ...RETIRED, drawdownPolicy: 'proportional' as const }
    expect(taxBundles(lineBaseline, { ...draft, rothConversion: line }).baseline, 'the same line plan: the plan’s own rows').toBe('plan')
    expect(taxBundles(lineBaseline, { ...draft, rothConversion: { ...line, line: 'bracket-12' } }).baseline).toEqual(armBundle(lineBaseline.noActionBaseline))
    // An amount plan on the same window is never the line plan.
    expect(taxBundles(lineBaseline, { ...draft, rothConversion: { annualAmountReal: 5_000, startYearOffset: 0, years: 2 } }).baseline).toEqual(
      armBundle(lineBaseline.noActionBaseline),
    )
    expect(armBundle(lineBaseline.noActionBaseline)[1]).toEqual({ kind: 'roth', conversion: { kind: 'plan', plan: line } })
  })

  it('both runs share futures with the plan (U14’s check: a bundle on the plan’s own seed runs; another seed is refused)', () => {
    const p = leaveMoreRec()
    const b = taxBundles(p, { ...RETIRED, drawdownPolicy: 'taxable-first' })
    for (const bundle of [b.winner, b.baseline === 'plan' ? [] : b.baseline]) {
      const run = whatIfRunFor(answer, 1, bundle, BALANCES_YEAR, false)
      expect(run.kind, 'on the plan’s own futures').toBe('run')
    }
    expect(whatIfRunFor(answer, 2, b.winner, BALANCES_YEAR, false)).toMatchObject({ kind: 'refused', refusal: { kind: 'futures-differ' } })
  })
})

describe('Comparison and Details run only beside an active Winner card', () => {
  const gateFor = (payload: SolveRecommendation) =>
    taxRunsGate(
      strategiesView({
        snapshot: snap(RETIRED, answer, committed(payload)),
        picked: { goal: payload.goal, heirBracket: DEFAULT_HEIR_BRACKET },
        save: { kind: 'none' },
        readOnly: false,
        todayEpochDay: 20_400,
        wallCalendarYear: RETIRED.startCalendarYear,
        repick: false,
      }),
      payload,
    )
  const bequest = (taxable: [number, number]) => ({ terminalTaxableReal: taxable, terminalPretaxReal: [100_000, 100_000], terminalRothReal: [0, 0], terminalHsaReal: [0, 0] })

  it('an active recommendation runs both strategies', () => {
    expect(gateFor(leaveMoreRec())).toEqual({ kind: 'run' })
  })

  it('the recommendation IS your plan: the same-as-plan words, which are true there', () => {
    expect(gateFor(leaveMoreRec({ noChange: true }))).toEqual({ kind: 'words', words: copy.taxStratSameAsPlan, toStrategies: false })
  })

  it('a sub-tenth collapse alone is an ACTIVE card (round 3 of milestone 2’s review): both strategies run', () => {
    expect(gateFor(leaveMoreRec({ grade: grade('just-do-it', true) }))).toEqual({ kind: 'run' })
  })

  it('the no-dollar register on a DIFFERENT strategy (a seed-B inversion): the Strategies tab’s own words, never "your plan as it stands"', () => {
    const inverted = gateFor(leaveMoreRec({ noActionBaseline: armFor('leave-more', 'proportional|user|0', 'proportional', bequest([450_000, 650_000])) }))
    expect(inverted).toEqual({ kind: 'words', words: copy.recComposeAlready, toStrategies: false })
  })

  it('a payload the render guard refused: the Strategies tab’s unavailable words, never a chart of it', () => {
    const p = leaveMoreRec()
    const lying = leaveMoreRec({ winner: { ...p.winner, headlineStatisticB: p.winner.headlineStatisticB + 100_000 } })
    expect(gateFor(lying)).toEqual({ kind: 'words', words: copy.recommendUnavailable, toStrategies: true })
  })

  it('before a solve: the waiting words and the door to Strategies', () => {
    const v = strategiesView({ snapshot: snap(RETIRED, answer), picked: { goal: 'leave-more', heirBracket: DEFAULT_HEIR_BRACKET }, save: { kind: 'none' }, readOnly: false, todayEpochDay: 20_400, wallCalendarYear: RETIRED.startCalendarYear, repick: false })
    expect(taxRunsGate(v, null)).toEqual({ kind: 'words', words: copy.taxStratWaiting, toStrategies: true })
  })

  it('a return with a saved strategy and none worked out in this visit: its figures wait for the Strategies tab, never "none found" beside its card', () => {
    for (const current of [true, false]) {
      const v = strategiesView({ snapshot: snap(RETIRED, answer), picked: { goal: 'leave-more', heirBracket: DEFAULT_HEIR_BRACKET }, save: { kind: 'none' }, record: record(current), readOnly: false, todayEpochDay: 20_400, wallCalendarYear: RETIRED.startCalendarYear, repick: false })
      expect(v.record !== undefined, '[test setup] the Strategies tab shows the saved card').toBe(true)
      expect(taxRunsGate(v, null)).toEqual({ kind: 'words', words: copy.taxStratWaitingSaved, toStrategies: true })
    }
  })
})

describe('Comparison', () => {
  it('every chart is named for its market, steady or rough', () => {
    for (const { id, label } of COMPARISON_CHARTS) {
      for (const future of ['steady', 'rough'] as const) {
        const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: id, future, winner: ready(), baseline: ready(), stateClause: null })
        if (v.kind !== 'pair' && v.kind !== 'stacks') throw new Error(v.kind)
        expect(v.title).toBe(slots.taxStratInMarket(label, future === 'steady'))
      }
    }
  })

  it('income tax: the recommendation green and solid, your plan today compared; the difference in words; the page’s one state clause beneath', () => {
    const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'tax', future: 'steady', winner: ready(lowerTax), baseline: ready(), stateClause: copy.verdictStateUnpricedNote })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.series.map((s) => [s.name, s.role])).toEqual([
      [copy.recVizWithLabel, 'alternative'],
      [copy.recVizWithoutLabel, 'compared'],
    ])
    const sum = (rows: readonly LedgerYearRow[]) => rows.reduce((a, r) => a + Math.max(0, r.taxPaid), 0)
    expect(v.metric).toBe(slots.taxStratCompareTax(formatDeltaDollar(sum(lowerTax) - sum(steady.rows)), 'less', true))
    expect(v.notes).toEqual([copy.verdictStateUnpricedNote])
    expect(v.lattice.ceiling).toBeGreaterThanOrEqual(Math.max(...steady.rows.map((r) => r.taxPaid)))
    // Only the tax chart carries the state clause; invested assets carry their own note.
    const assets = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'assets', future: 'steady', winner: ready(), baseline: ready(), stateClause: copy.verdictStateUnpricedNote })
    expect(assets.kind === 'pair' && assets.notes, 'the assets chart says what its balance counts').toEqual([copy.taxStratAssetsNote])
  })

  it('gap 9’s U9 (R23): the host’s line closes every chart’s notes and each Details table’s; nothing with none', () => {
    for (const { id } of COMPARISON_CHARTS) {
      const plain = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: id, future: 'steady', winner: ready(lowerTax), baseline: ready(), stateClause: copy.verdictStateUnpricedNote })
      const styled = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: id, future: 'steady', winner: ready(lowerTax), baseline: ready(), stateClause: copy.verdictStateUnpricedNote, ruleClause: 'LINE' })
      if ((plain.kind !== 'pair' && plain.kind !== 'stacks') || (styled.kind !== 'pair' && styled.kind !== 'stacks')) throw new Error(plain.kind)
      expect(styled.notes, id).toEqual([...plain.notes, 'LINE'])
    }
    for (const table of ['withdrawals', 'medicare'] as const) {
      const plain = detailsView({ table, pick: 'recommended', future: 'steady', rows: ready(), estimate: [] })
      const styled = detailsView({ table, pick: 'recommended', future: 'steady', rows: ready(), estimate: [], ruleClause: 'LINE' })
      if (plain.kind !== 'table' || styled.kind !== 'table') throw new Error(plain.kind)
      expect(styled.notes, table).toEqual([...plain.notes, 'LINE'])
    }
  })

  it('the rough market says which market it is (the council of 2026-12-14: this picker had no caption): today’s sentence, after the chart’s own notes and before R23’s line, on every chart; the view names it as its caption; none in the steady market', () => {
    for (const { id } of COMPARISON_CHARTS) {
      const rough = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: id, future: 'rough', winner: ready(lowerTax), baseline: ready(), stateClause: copy.verdictStateUnpricedNote, ruleClause: 'LINE' })
      if (rough.kind !== 'pair' && rough.kind !== 'stacks') throw new Error(rough.kind)
      expect(rough.notes.slice(-2), id).toEqual([ROUGH_WHAT, 'LINE'])
      expect(rough.caption, id).toBe(ROUGH_WHAT)
      const steadyView = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: id, future: 'steady', winner: ready(lowerTax), baseline: ready(), stateClause: copy.verdictStateUnpricedNote })
      if (steadyView.kind !== 'pair' && steadyView.kind !== 'stacks') throw new Error(steadyView.kind)
      expect(steadyView.caption, id).toBeUndefined()
      expect(steadyView.notes.join(' '), id).not.toContain('rough market')
    }
  })

  it('the same two runs read "about the same", never a $0 difference', () => {
    const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'rmd', future: 'rough', winner: ready(), baseline: ready(), stateClause: null })
    expect(v.kind === 'pair' && v.metric).toBe(slots.taxStratCompareRmd('0', 'same', false))
  })

  it('withdrawals: two stacks side by side on ONE scale, the stack order listed', () => {
    const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'withdrawals', future: 'steady', winner: ready(lowerTax), baseline: ready(), stateClause: null })
    if (v.kind !== 'stacks') throw new Error(v.kind)
    expect(v.stacks.map((s) => s.title)).toEqual([copy.recVizWithLabel, copy.recVizWithoutLabel])
    const top = Math.max(...steady.rows.map((r) => r.draw.taxable + r.draw.pretax + r.draw.roth + r.hsaSpend))
    expect(v.lattice.ceiling).toBeGreaterThanOrEqual(top)
    expect(v.notes).toEqual([copy.taxStratStackOrder])
  })

  it('a run that ran out early: every total counts only the years both runs reach, and a note names which ran out and when', () => {
    const k = 10
    expect(steady.rows.length, 'the run is long enough to cut').toBeGreaterThan(k + 2)
    expect(steady.rows.some((r) => r.ranOut), 'the steady run never runs out').toBe(false)
    // The recommendation's run stops at row k, its last row the ran-out year; your plan today runs the whole horizon.
    const short = lowerTax.slice(0, k + 1).map((r, i) => (i === k ? { ...r, ranOut: true } : r))
    const through = steady.meta.startCalendarYear + steady.rows[k]!.t
    const sumTo = (rows: readonly LedgerYearRow[]) => rows.slice(0, k + 1).reduce((a, r) => a + Math.max(0, r.taxPaid), 0)
    const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'tax', future: 'rough', winner: ready(short), baseline: ready(), stateClause: null })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.metric).toBe(slots.taxStratCompareTax(formatDeltaDollar(sumTo(lowerTax) - sumTo(steady.rows)), 'less', false, through))
    expect(v.notes).toEqual([slots.taxStratRanOut(through, null, false, true), ROUGH_WHAT])
    // Required withdrawals and conversions read the same window; your plan's run running out names it instead.
    const rmd = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'rmd', future: 'steady', winner: ready(), baseline: ready(short), stateClause: null })
    if (rmd.kind !== 'pair') throw new Error(rmd.kind)
    expect(rmd.metric).toBe(slots.taxStratCompareRmd('0', 'same', true, through))
    expect(rmd.notes).toEqual([slots.taxStratRanOut(null, through, true, true)])
    // The assets metric reads the same last shared year.
    const assets = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'assets', future: 'steady', winner: ready(short), baseline: ready(), stateClause: null })
    expect(assets.kind === 'pair' && assets.metric).toContain(String(through))
    expect(assets.kind === 'pair' && assets.notes).toEqual([slots.taxStratRanOut(through, null, true, true), copy.taxStratAssetsNote])
    // The withdrawal stacks draw every year of each run and count nothing: the note names the run-out, never a count.
    const stacks = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'withdrawals', future: 'steady', winner: ready(short), baseline: ready(), stateClause: null })
    if (stacks.kind !== 'stacks') throw new Error(stacks.kind)
    expect(stacks.notes).toEqual([copy.taxStratStackOrder, slots.taxStratRanOut(through, null, true, false)])
    expect(stacks.notes.join(' ')).not.toMatch(/count the years/)
    // Details names it under the run that ran out.
    const d = detailsView({ estimate: [], table: 'withdrawals', pick: 'recommended', future: 'rough', rows: ready(short) })
    expect(d.kind === 'table' && d.notes).toEqual([slots.taxStratDetailsRanOut(through, false), copy.investBucketTaxableHolds])
  })

  it('both runs run out, in different years: the note names each with its own year, and the totals count to the earlier', () => {
    const k = 8
    const j = 11
    const cut = (rows: readonly LedgerYearRow[], n: number) => rows.slice(0, n + 1).map((r, i) => (i === n ? { ...r, ranOut: true } : r))
    const early = steady.meta.startCalendarYear + steady.rows[k]!.t
    const late = steady.meta.startCalendarYear + steady.rows[j]!.t
    // Your plan today runs out first; the recommended strategy later (never left looking as if it lasts).
    const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'tax', future: 'rough', winner: ready(cut(lowerTax, j)), baseline: ready(cut(steady.rows, k)), stateClause: null })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.notes).toEqual([slots.taxStratRanOut(late, early, false, true), ROUGH_WHAT])
    expect(v.notes[0]).toBe(
      `In the rough market the money ran out in ${early} on your plan. On the recommended strategy, it ran out in ${late}. Each one’s years stop there. The figures here count the years through ${early}, which both reach.`,
    )
    expect(v.metric).toContain(`through ${early}`)
  })

  it('the time axis (Act 6 · RC18): by default the first person’s age (it was the calendar year before the Display drawer), on the years axis the year; the points keep their years and each spoken point names the axis’s number', () => {
    const start = steady.meta.startCalendarYear
    const age0 = steady.meta.people[0]!.currentAge
    expect(age0, '[test setup] Alex is 66 in the plan’s first year').toBe(66)
    const at = (timeAxis: TimeAxis, chart: 'tax' | 'withdrawals') => {
      const v = comparisonView({ roughYears: ROUGH, timeAxis, chart, future: 'steady', winner: ready(lowerTax), baseline: ready(), stateClause: null })
      if (v.kind !== 'pair' && v.kind !== 'stacks') throw new Error(v.kind)
      return v
    }
    // The default (the drawer's own default): Alex's age, 66 at the plan's first year.
    const ages = at(DEFAULT_DISPLAY.timeAxis, 'tax')
    expect(ages.axisTitle).toBe('Alex’s age')
    expect(ages.axisOffset).toBe(66 - start)
    if (ages.kind !== 'pair') throw new Error(ages.kind)
    expect(ages.series[0].points[0]!.year, 'the points keep their calendar year; the chart maps them').toBe(start)
    expect(ages.series[0].points[0]!.year + ages.axisOffset).toBe(66)
    expect(ages.pointWords(71, copy.recVizWithLabel, 12_000)).toBe(slots.claimsYearPoint('Alex’s age', 71, copy.recVizWithLabel, '12,000'))
    expect(at('ages', 'withdrawals')).toMatchObject({ axisTitle: 'Alex’s age', axisOffset: 66 - start })
    // The years axis: no offset, titled "Year", each point spoken as its year (the words before the drawer).
    const years = at('years', 'tax')
    expect(years.axisTitle).toBe(copy.chartAxisYear)
    expect(years.axisOffset).toBe(0)
    expect(years.pointWords(start + 5, copy.recVizWithLabel, 12_000)).toBe(slots.taxStratChartPoint(start + 5, copy.recVizWithLabel, '12,000'))
    expect(at('years', 'withdrawals')).toMatchObject({ axisTitle: copy.chartAxisYear, axisOffset: 0 })
    // The metric and the notes are the same words on either axis.
    expect(years.kind === 'pair' && years.metric).toBe(ages.metric)
  })

  it('a date for the essentials alone: both runs are on the full budget at the window’s last year, the plan as it stands included', () => {
    const d = DEV_SEEDS.datemixed
    const curve = Array.from({ length: 11 }, () => ({ quantizedLowerBound: 0.6, survivalFraction: 0.6 }))
    const noDate = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve }
    const essentials = { kind: 'confirmed-date', offsetYears: 2, nonMonotoneOffsets: [], curve }
    const answer = { kind: 'date', tier: 'final', draft: d, inputKey: 'k', outcome: { kind: 'dates', tier: 'final', windowTopYears: 10, seed: d.seed, floor: essentials, lifestyle: noDate, band: { offsetYears: 2, track: 'floor' } } } as unknown as ModelAnswer
    const meta = (a: ModelAnswer) => {
      const bundle = armBundle({ ...leaveMoreRec().noActionBaseline, policy: d.drawdownPolicy, conversion: null } as SolveRecommendation['winner'])
      const run = whatIfRunFor(a, d.seed, bundle, d.startCalendarYear, false)
      if (run.kind !== 'run') throw new Error(JSON.stringify(run))
      return run.meta
    }
    expect(meta(answer), '[non-vacuity] the plan’s own reading').toMatchObject({ track: 'floor', stopYear: d.startCalendarYear + 2 })
    expect(meta(strategyAnswerOf(answer))).toMatchObject({ track: 'full', stopYear: d.startCalendarYear + 10 })
    expect(taxBundles(leaveMoreRec(), RETIRED, true).baseline, 'never the plan’s own rows there').not.toBe('plan')
  })

  it('with someone still working: the tax chart says the tax on pay is left out, and both tabs name the year work stops', () => {
    const dated: RunRows = { ...(ready() as Extract<RunRows, { kind: 'ready' }>), meta: { ...steady.meta, route: 'dated', stopYear: steady.meta.startCalendarYear + 4 } }
    const notes = (chart: ComparisonChart, run: RunRows, stopLines?: readonly string[]) => {
      const v = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart, future: 'steady', winner: run, baseline: run, stateClause: null, stopLines })
      if (v.kind !== 'pair') throw new Error(v.kind)
      return v.notes
    }
    expect(notes('tax', dated, ['STOPS'])).toEqual([copy.taxStratTaxWorkingNote, 'STOPS'])
    expect(notes('assets', dated, ['STOPS'])).toEqual([copy.taxStratAssetsNote, 'STOPS'])
    expect(notes('tax', ready())).toEqual([])
    const d = detailsView({ table: 'withdrawals', pick: 'plan', future: 'steady', rows: dated, estimate: [], stopLines: ['STOPS'] })
    expect(d.kind === 'table' && d.notes.at(-1)).toBe('STOPS')
  })

  it('a run still working, refused or failed shows words, never a half picture', () => {
    expect(comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'tax', future: 'steady', winner: { kind: 'loading' }, baseline: ready(), stateClause: null })).toEqual({ kind: 'waiting', words: copy.taxStratRunsWaiting })
    expect(comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'tax', future: 'steady', winner: ready(), baseline: { kind: 'withheld', words: 'w' }, stateClause: null })).toEqual({ kind: 'withheld', words: 'w' })
    expect(comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'tax', future: 'steady', winner: { kind: 'error' }, baseline: ready(), stateClause: null })).toEqual({ kind: 'withheld', words: copy.taxStratRunsError })
  })
})

describe('Details', () => {
  it('withdrawal and conversion: Year, Age, the conversion, each source’s withdrawal and the three balances; the heading names the strategy and its market', () => {
    const v = detailsView({ estimate: [], table: 'withdrawals', pick: 'recommended', future: 'steady', rows: ready() })
    if (v.kind !== 'table') throw new Error(v.kind)
    expect(v.heading).toBe(slots.taxStratDetailsOf(copy.recVizWithLabel, true))
    expect(v.columns.map((c) => c.header)).toEqual([
      copy.taxStratColYear,
      copy.taxStratColAge,
      copy.taxStratColConversion,
      copy.taxStratColFromTaxable,
      copy.taxStratColFromPretax,
      copy.cashFlowsColRmdMoved,
      copy.taxStratColFromRoth,
      copy.taxStratColTaxableEnd,
      copy.taxStratColPretaxEnd,
      copy.taxStratColRothEnd,
    ])
    expect(v.rows).toHaveLength(steady.rows.length)
    expect(v.rows[0]!.cells.year).toBe(String(steady.meta.startCalendarYear))
    expect(v.notes, 'no inherited IRA, no inherited note').not.toContain(copy.taxStratDetailsInheritedNote)
    expect(v.notes).toContain(copy.investBucketTaxableHolds)
    // The moved part is the required withdrawal less what the year spent of it.
    const at = steady.rows.findIndex((r) => r.rmdToTaxable >= 0.5)
    expect(at, '[test setup] a year whose required withdrawal it did not need').toBeGreaterThan(-1)
    expect(v.rows[at]!.cells['rmd-moved']).toBeCloseTo(steady.rows[at]!.rmd - steady.rows[at]!.draw.pretax, 0)
  })

  it('a household holding an inherited IRA: its withdrawal and its balance get columns, and the required-withdrawals chart says it counts the household’s own', () => {
    const inh = steadyFor(headlineAnswer(DEV_SEEDS.inherited))
    const run: RunRows = { kind: 'ready', rows: inh.rows, after: null, meta: inh.meta, updating: false, answerKey: 'k1' }
    const v = detailsView({ estimate: [], table: 'withdrawals', pick: 'plan', future: 'steady', rows: run })
    if (v.kind !== 'table') throw new Error(v.kind)
    const headers = v.columns.map((c) => c.header)
    expect(headers.indexOf(copy.taxStratColFromInherited)).toBe(headers.indexOf(copy.taxStratColFromRoth) + 1)
    expect(headers.at(-1)).toBe(copy.taxStratColInheritedEnd)
    // The household holds an HSA: what it pays and what it still holds each have a column, so no year reads short.
    expect(headers.slice(-2)).toEqual([copy.taxStratColHsaEnd, copy.taxStratColInheritedEnd])
    expect(headers).toContain(copy.taxStratColFromHsa)
    expect(inh.rows.some((r) => r.hsaSpend > 0), '[test setup] the HSA pays something').toBe(true)
    // The year the money runs out closes an HSA that still held some: the table says so.
    const closing = inh.rows.slice(0, 3).map((r, i) => (i === 2 ? { ...r, ranOut: true, start: { ...r.start, hsa: r.hsaSpend + 5_000 }, end: { ...r.end, hsa: 0 } } : r))
    const closed = detailsView({ estimate: [], table: 'withdrawals', pick: 'plan', future: 'steady', rows: { ...run, rows: closing } })
    expect(closed.kind === 'table' && closed.notes).toContain(copy.cashFlowsRunOutHsaLeft)
    expect(v.notes).not.toContain(copy.cashFlowsRunOutHsaLeft)
    inh.rows.forEach((r, i) => expect([v.rows[i]!.cells['from-hsa'], v.rows[i]!.cells['hsa-end']]).toEqual([r.hsaSpend, r.end.hsa]))
    // Each year's figures are the sink's own: what the ledgers paid toward the year and their year-end balances.
    inh.rows.forEach((r, i) => {
      const spent = (r.inherited ?? []).reduce((s, e) => s + e.taken - e.movedToTaxable, 0)
      expect(v.rows[i]!.cells['from-inherited']).toBeCloseTo(spent, 6)
      expect(v.rows[i]!.cells['inherited-end']).toBeCloseTo((r.inherited ?? []).reduce((s, e) => s + e.end, 0), 6)
    })
    expect(inh.rows.some((r) => (r.inherited ?? []).some((e) => e.taken > 0)), '[test setup] the ledgers pay something').toBe(true)
    expect(v.notes).toContain(copy.taxStratDetailsInheritedNote)
    expect(v.notes.filter((n) => n.includes('outside your plan')), 'no account left the plan, no left note').toEqual([])
    // An account left to someone outside the plan leaves it at the heir's death: the year is named (gap 3's review, round 2).
    const t = 3
    const leftRows = inh.rows.map((r) => (r.t === t ? { ...r, inherited: (r.inherited ?? []).map((e, k) => (k === 0 ? { ...e, leftTheRun: e.start, end: 0 } : e)) } : r))
    const left = detailsView({ estimate: [], table: 'withdrawals', pick: 'plan', future: 'steady', rows: { ...run, rows: leftRows } })
    if (left.kind !== 'table') throw new Error(left.kind)
    expect(left.notes).toContain(slots.taxStratDetailsInheritedLeft(inh.meta.inherited[0]!.name, inh.meta.startCalendarYear + t))
    const rmd = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'rmd', future: 'steady', winner: run, baseline: run, stateClause: null })
    if (rmd.kind !== 'pair') throw new Error(rmd.kind)
    expect(rmd.notes).toContain(copy.taxStratRmdInheritedNote)
    const plain = comparisonView({ roughYears: ROUGH, timeAxis: 'ages', chart: 'rmd', future: 'steady', winner: ready(), baseline: ready(), stateClause: null })
    if (plain.kind !== 'pair') throw new Error(plain.kind)
    expect(plain.notes).not.toContain(copy.taxStratRmdInheritedNote)
  })

  it('Medicare: the income it reads, the premium before the surcharge, the surcharge and the total, which add up; no Medicare years says so', () => {
    const v = detailsView({ estimate: [], table: 'medicare', pick: 'plan', future: 'rough', rows: ready() })
    if (v.kind !== 'table') throw new Error(v.kind)
    expect(v.heading).toBe(slots.taxStratDetailsOf(copy.recVizWithoutLabel, false))
    expect(v.rows.length, 'the retired household has Medicare years').toBeGreaterThan(0)
    // Each row is that year's own bill, read from the ledger's own fields.
    const billed = new Map(steady.rows.map((r) => [String(steady.meta.startCalendarYear + r.t), r]))
    for (const r of v.rows) {
      const row = billed.get(String(r.cells.year))!
      expect(r.cells.total).toBe(row.premiums.medicare)
      expect(r.cells.surcharge).toBe(row.premiums.irmaaSurcharge)
    }
    expect(v.columns.slice(-3).map((c) => c.header), 'the bill columns say they are this year’s bill').toEqual([copy.taxStratColMedicareBase, copy.taxStratColSurcharge, copy.taxStratColMedicareTotal])
    for (const h of [copy.taxStratColMedicareBase, copy.taxStratColSurcharge, copy.taxStratColMedicareTotal]) expect(h).toMatch(/^This year’s /)
    // The surcharge's header names the income that set it, never "this year's income surcharge" beside the income column.
    expect(copy.taxStratColSurcharge).toMatch(/two years earlier/)
    const none = detailsView({ estimate: [], table: 'medicare', pick: 'plan', future: 'rough', rows: ready(steady.rows.map((r) => ({ ...r, premiums: { ...r.premiums, medicare: 0, irmaaSurcharge: 0 } }))) })
    expect(none.kind === 'table' && none.empty).toBe(copy.taxStratMedicareNone)
    expect(none.kind === 'table' && none.notes).toEqual([])
  })

  it('the estimate line (KTD11) rides the Medicare table beside its line note, only where the note draws, and never the withdrawals table', () => {
    const flags = yieldEstimateFlags(DEV_SEEDS.health, false)
    expect(flags.length, '[non-vacuity] the health seed’s brokerage account rests on the estimate').toBe(1)
    const v = detailsView({ estimate: flags, table: 'medicare', pick: 'plan', future: 'rough', rows: ready() })
    expect(v.kind === 'table' && v.rows.length > 0 && v.notes.length > 0, '[non-vacuity] the table draws its years and its line note').toBe(true)
    expect(v.kind === 'table' && v.estimate).toEqual(flags)
    const none = detailsView({ estimate: flags, table: 'medicare', pick: 'plan', future: 'rough', rows: ready(steady.rows.map((r) => ({ ...r, premiums: { ...r.premiums, medicare: 0, irmaaSurcharge: 0 } }))) })
    expect(none.kind === 'table' && none.estimate, 'no Medicare years: no note, no line').toBeUndefined()
    const draws = detailsView({ estimate: flags, table: 'withdrawals', pick: 'plan', future: 'rough', rows: ready() })
    expect(draws.kind === 'table' && draws.estimate).toBeUndefined()
    const none2 = detailsView({ estimate: [], table: 'medicare', pick: 'plan', future: 'rough', rows: ready() })
    expect(none2.kind === 'table' && none2.estimate, 'no brokerage account: no line').toBeUndefined()
    // M10: once the account's forms are saved, the same spot keeps the forms' source line.
    const health = DEV_SEEDS.health
    const typedFlags = yieldEstimateFlags(
      { ...health, enteredAccounts: health.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: { taxYear: 2025, ordinaryDividends: 22_000, qualifiedDividends: 6_500, capitalGainDistributions: 1_500, interest: 500, treasuryInterest: 0, taxFreeInterest: 0, decemberBalance: 860_000 } } : a)) },
      false,
    )
    expect(typedFlags.map((f) => f.source)).toEqual(['typed'])
    const typed = detailsView({ estimate: typedFlags, table: 'medicare', pick: 'plan', future: 'rough', rows: ready() })
    expect(typed.kind === 'table' && typed.estimate).toEqual(typedFlags)
  })

  it('Medicare: the line beside each year’s income is the one the engine bills against — the bill two years on carries a surcharge exactly when that income is above it', () => {
    // `surplus` with a Roth conversion pushes some years' income past the pinned year's own line but not past the
    // line the engine compares (the price frame's band), so a column that printed the raw pinned line reds here.
    // ($140,000 a year for nine years lands 2027 to 2030 between the two.)
    const converting = { ...DEV_SEEDS.surplus, rothConversion: { annualAmountReal: 140_000, startYearOffset: 0, years: 9 } }
    const pinnedFirst = irmaa.value.tiers[0]!
    let over = 0
    let under = 0
    let inFrameBand = 0
    const runs = [
      ['retired', RETIRED],
      ['surplus', DEV_SEEDS.surplus],
      ['surplus converting', converting],
    ] as const
    for (const [name, seed] of runs) {
      const run = steadyFor(headlineAnswer(seed))
      const v = detailsView({ estimate: [], table: 'medicare', pick: 'plan', future: 'steady', rows: { kind: 'ready', rows: run.rows, after: null, meta: run.meta, updating: false, answerKey: 'k' } })
      if (v.kind !== 'table') throw new Error(v.kind)
      const headers = v.columns.map((c) => c.header)
      expect(headers.indexOf(copy.taxStratColIrmaaLine)).toBe(headers.indexOf(copy.taxStratColIrmaaIncome) + 1)
      expect(v.notes).toHaveLength(1)
      const byYear = new Map(v.rows.map((r) => [Number(r.cells.year), r]))
      for (const r of v.rows) {
        const billed = byYear.get(Number(r.cells.year) + 2)
        if (billed === undefined) continue
        const income = Number(r.cells['irmaa-income'])
        const above = income > Number(r.cells['irmaa-line'])
        if (above) over++
        else under++
        if (!above && income > (Number(r.cells['irmaa-line']) > pinnedFirst.mfjMagiThreshold ? pinnedFirst.mfjMagiThreshold : pinnedFirst.singleMagiThreshold)) inFrameBand++
        expect(Number(billed.cells.surcharge) > 0, `${name} ${r.cells.year}: income ${r.cells['irmaa-income']} vs line ${r.cells['irmaa-line']}`).toBe(above)
      }
    }
    // Both sides reached, and the price frame's band, or the check above proves less than it says.
    expect({ over: over > 0, under: under > 0, inFrameBand: inFrameBand > 0 }).toEqual({ over: true, under: true, inFrameBand: true })
  })

  it('a plan built in 2027: its first year’s income tax and Medicare bill are the 2027 figures as printed, worked by hand', () => {
    // `retired` a year on: 66 and 65, both on Medicare, neither claiming before 67, every dollar from the traditional IRA.
    const d: typeof RETIRED = { ...RETIRED, startCalendarYear: 2027, people: [{ ...RETIRED.people[0], birthYear: RETIRED.people[0].birthYear! + 1 }, { ...RETIRED.people[1], birthYear: RETIRED.people[1].birthYear! + 1 }] }
    const run = steadyFor(headlineAnswer(d))
    const rows: RunRows = { kind: 'ready', rows: run.rows, after: null, meta: run.meta, updating: false, answerKey: 'k' }
    // Medicare (CMS, 91 FR 74570): $209.40 × 12 × 2 = $5,025.60. The $80,000 of income each earlier year was entered at sits
    // under the $224,000 line, so no surcharge. Alex's own $220 a month beside Part B is another $2,640.
    const medicare = 209.4 * 12 * 2
    // Federal tax (Rev. Proc. 2026-35): the deduction is 33,200 + 2 × 1,700, + 2 × 6,000 of the senior deduction (income under
    // $150,000) = 48,600; 10% to 25,600, then 12%. So on a withdrawal W the tax is 2,560 + 12% × (W − 74,200) = 12% × W − 6,344,
    // and W = 78,000 + 5,025.60 + 2,640 + the tax = 79,321.60 ÷ 0.88 = 90,138.18. The tax is 4,472.58. (The 2026 table
    // carried to 2027's dollars, × 1.0241, would make it 4,510.51.)
    const withdrawal = (78_000 + medicare + 2_640 - 6_344) / 0.88
    const tax = 0.12 * withdrawal - 6_344
    expect(withdrawal - 48_600, 'premise: into the 12% bracket').toBeGreaterThan(25_600)
    expect([withdrawal, tax].map((x) => Math.round(x * 100) / 100)).toEqual([90_138.18, 4_472.58])

    const chart = comparisonView({ roughYears: ROUGH, timeAxis: 'years', chart: 'tax', future: 'steady', winner: rows, baseline: rows, stateClause: null })
    if (chart.kind !== 'pair') throw new Error(chart.kind)
    expect(chart.series[0].points[0]!.year).toBe(2027)
    expect(chart.series[0].points[0]!.value).toBeCloseTo(tax, 2)

    const v = detailsView({ estimate: [], table: 'medicare', pick: 'plan', future: 'steady', rows })
    if (v.kind !== 'table') throw new Error(v.kind)
    const first = v.rows[0]!.cells
    expect(first.year).toBe('2027')
    expect(Number(first.base)).toBeCloseTo(medicare, 6)
    expect(first.surcharge).toBe(0)
    expect(Number(first['irmaa-income'])).toBeCloseTo(withdrawal, 2)
    // The line 2027's income meets is the 2029 bill's: the statute's 85,000 × 1.3224 (prices to the 2027 bill's window, whose
    // single line prints $112,000) × 1.0241² = 117,887, to the nearest $1,000 = 118,000, twice that for a couple. It is in
    // 2027's dollars, the plan's own, so no step back: 236,000. 2030's is the 2032 bill's 127,000 × 2 ÷ 1.0241³.
    const line = new Map(v.rows.map((r) => [Number(r.cells.year), Number(r.cells['irmaa-line'])]))
    expect(line.get(2027)).toBe(236_000)
    expect(line.get(2030)).toBeCloseTo(254_000 / 1.0241 ** 3, 6)
  })

  it('Medicare: the line column reads the one line helper and prints what it printed before the move, on `surplus` (gap 6’s U6, KTD6)', () => {
    const run = steadyFor(headlineAnswer(DEV_SEEDS.surplus))
    const v = detailsView({ estimate: [], table: 'medicare', pick: 'plan', future: 'steady', rows: { kind: 'ready', rows: run.rows, after: null, meta: run.meta, updating: false, answerKey: 'k' } })
    if (v.kind !== 'table') throw new Error(v.kind)
    const line = new Map(v.rows.map((r) => [Number(r.cells.year), r.cells['irmaa-line']]))
    // The figures the column printed before it moved onto `medicareLineValue` (recorded at e3bfdcf7 from the old
    // composer): two joint years and one single year after the first death. Re-derived 2026-12-19 from the statute: tier 1 =
    // round1000(85,000 × 1.3224 × prices' growth from 2026 to the bill's August) over the income year's level: 2 × 115,000;
    // 2 × 127,000 ÷ 1.0241⁴; 185,000 ÷ (1.0241⁹ × 1.024¹¹).
    expect([line.get(2026), line.get(2030), line.get(2046)]).toEqual([230_000, 230_921.43734956818, 115_024.6472594722])
    // Every year, against the composer's old expression (the first tier's threshold at the row's filing, in the income
    // year's compared schedule): the helper's last safe dollar on the first line is that threshold.
    const filingOf = new Map(run.rows.map((r) => [run.meta.startCalendarYear + r.t, r.filing]))
    expect(new Set([...line.keys()].map((y) => filingOf.get(y))), '[non-vacuity] both filing columns are read').toEqual(new Set(['mfj', 'single']))
    for (const [year, printed] of line) {
      const tier = irmaaScheduleAsCompared(irmaa.value, year, 0).tiers[0]!
      expect(printed, String(year)).toBe(filingOf.get(year) === 'mfj' ? tier.mfjMagiThreshold : tier.singleMagiThreshold)
    }
  })
})
