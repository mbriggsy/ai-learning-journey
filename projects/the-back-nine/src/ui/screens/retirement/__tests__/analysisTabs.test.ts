import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { buildSpineParams, buildTableBase, carriedWorkingYearLeftOver, isDateRoute } from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import { NEVER_DEPLETED, type DateSearchOutcome, type LedgerWorkingYear, type LedgerAfterRunOut, type LedgerYearAfterRunOut, type LedgerYearRow, type WhatIfLeverV6 } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { formatDeltaDollar, formatEnteredDollar } from '../../../money'
import { tableRequestsOn, tableRunFor, type TableMeta } from '../../../workbench/tableRun'
import { headlineAnswer } from '../../tax/__tests__/fixtures'
import type { RunRows } from '../cashFlowsView'
import { agesIn, analysisSides, endTotal, futureNotes, planRunsTo, premiumsOf, raisedAnalysis, startTotal, todaysAnalysis, withdrawn, type AnalysisInput, type PlanFan, type RunSide } from '../analysisRuns'
import { comparisonsView, type ComparisonsChart } from '../comparisonsView'
import { retirementDetailsView, type RetirementDetailsChart } from '../retirementDetailsView'
import { savingsMenu, savingsView, type SavingsChart } from '../savingsView'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * Analysis's Comparisons, Savings and Retirement Details (Act 6 · RC17): each series equals its row fields; the year the
 * money ran out draws a hatched band and no dollar figure; every window a total covers is chosen and said (insight 175:
 * a run that ran out early beside one that did not); the one-path metrics name their market; Savings for an all-retired
 * household offers one chart; a read-only view carries no write action. The retired rows are the engine's own steady run of the `retired` seed, never hand-typed; the working
 * rows are those rows given pay checks, so every figure still reads the fields under test.
 */

function steadyRun(): { rows: readonly LedgerYearRow[]; meta: TableMeta } {
  const run = tableRunFor(headlineAnswer(DEV_SEEDS.retired))
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error(`no steady run: ${run.kind}`)
  const { params, seed, options } = run.views.steady.request
  const out = simulate(params, seed, options)
  if (out.indeterminate || out.infeasible) throw new Error('the steady run failed')
  const rows = out.distribution.ledgerRows
  if (rows === undefined || rows.length === 0) throw new Error('no ledger')
  return { rows, meta: run.meta }
}

const RETIRED = steadyRun()
const START = RETIRED.meta.startCalendarYear
const ready = (rows: readonly LedgerYearRow[], meta: TableMeta = RETIRED.meta, answerKey = 'k1'): RunRows => ({ kind: 'ready', rows, after: null, meta, updating: false, answerKey })
const side = (id: RunSide['id'], rows: RunRows, title = id === 'compared' ? 'Your plan' : 'New what-if'): RunSide => ({ id, title, mid: title.toLowerCase(), rows })
const input = (o: Partial<AnalysisInput> = {}): AnalysisInput => ({
  future: 'steady',
  compared: side('compared', ready(RETIRED.rows)),
  alternative: null,
  timeAxis: 'ages',
  stateClause: 'STATE CLAUSE',
  roughYears: { start: 1966, end: 1995, years: 30, dropStart: 1973 },
  readOnly: false,
  planFan: null,
  styleOnly: null,
  ringsReadStyle: true,
  enteredWhy: null,
  ...o,
})

/** A run whose money runs out at row `k` (its last row: flows asked for, close zero). */
function ranOutAt(rows: readonly LedgerYearRow[], k: number): LedgerYearRow[] {
  const zero = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }
  return rows.slice(0, k + 1).map((r, i) => (i === k ? { ...r, ranOut: true, end: zero } : r))
}

/** The retired rows given a pay check in their first three years: a working household stopping in START + 3. Every
 *  working row carries its pay check (`workingYear`), as every date answer's run does (W is a missing fact on the date
 *  route until it carries). */
const STOP_T = 3
const WORKING_META: TableMeta = { ...RETIRED.meta, route: 'dated', stopYear: START + STOP_T, stopFrom: 'answer' }
function withPay(): LedgerYearRow[] {
  return RETIRED.rows.map((r) => {
    if (r.t >= STOP_T) return r
    const contribution = { taxable: 5_000 + r.t * 100, pretax: 20_000, roth: 7_000, hsa: 4_000 }
    const w: LedgerWorkingYear = {
      pay: 150_000,
      socialSecurity: 0,
      otherIncome: 0,
      payrollTax: 11_000,
      taxOnOutsideIncome: 20_000,
      ownDeposits: 30_000,
      workingYearCost: 100_000,
      leftOver: r.t === 1 ? -6_000 : 9_000,
      shortfall: r.t === 1 ? 6_000 : 0,
    }
    return { ...r, payByPerson: [150_000, 0], contribution, workingYear: w }
  })
}

/** The income tax rows pay from sim-year `fromT` on. */
const inWindowFrom = (rows: readonly LedgerYearRow[], fromT: number): number => rows.filter((r) => r.t >= fromT).reduce((s, r) => s + r.taxPaid, 0)

/** A share as the tabs print it, worked out here: a whole percent, one decimal under 10. */
const pct = (fraction: number): string => {
  const p = fraction * 100
  return p < 10 ? (Math.round(p * 10) / 10).toFixed(1) : String(Math.round(p))
}

/** The retired seed's plan's last year and who is living in it, typed by hand (U10's small read, R-H1); the witness below
 *  ties it to the engine's own run (its last row's year and living ages). */
const PLAN_RUNS_TO = 'The plan runs to Sam’s age 91, in 2052'

describe('the plan’s last year a run-out line names (planRunsTo, U10’s small read R-H1)', () => {
  it('is the engine’s own last row: its year and the ages living in it, from the run’s last ages; none where the money runs out in that year', () => {
    const last = RETIRED.rows.at(-1)!
    expect(last.ranOut, '[test setup] the retired seed’s steady run lasts').not.toBe(true)
    expect(planRunsTo(RETIRED.meta, START + 12)).toEqual({ ages: agesIn(RETIRED.meta, last), year: START + last.t })
    expect(`The plan runs to ${agesIn(RETIRED.meta, last)}, in ${START + last.t}`).toBe(PLAN_RUNS_TO)
    expect(planRunsTo(RETIRED.meta, START + last.t), 'the money runs out in the plan’s last year: nothing to add').toBeNull()
    // One person, and a couple both living in the last year: their ages, as `agesIn` prints a row's.
    const person = (possessive: string, currentAge: number, lastAge: number) => ({ possessive, currentAge, lastAge })
    expect(planRunsTo({ startCalendarYear: 2026, people: [person('your', 60, 90)] } as unknown as TableMeta, 2040)).toEqual({ ages: 'age 90', year: 2056 })
    expect(planRunsTo({ startCalendarYear: 2026, people: [person('Alex’s', 60, 90), person('Sam’s', 58, 88)] } as unknown as TableMeta, 2040)).toEqual({ ages: 'ages 90 and 88', year: 2056 })
    expect(planRunsTo({ startCalendarYear: 2026, people: [person('Alex’s', 60, 93), person('Sam’s', 58, 88)] } as unknown as TableMeta, 2040)).toEqual({ ages: 'Alex’s age 93', year: 2059 })
  })
})

// The register's *The rules line's pre-walk found five things…* (b): the age axis counts the first person's age, so a
// survivor's bare age was read off it at the wrong point (Comparisons on `healthnc`: Sam's 91 sought at Alex's 91).
describe('whose age a sentence prints (agesIn)', () => {
  const meta = { people: [{ possessive: 'Alex’s', currentAge: 61 }, { possessive: 'Sam’s', currentAge: 59 }] } as unknown as TableMeta
  const row = (t: number, alive: readonly boolean[]) => ({ t, alive }) as unknown as LedgerYearRow
  it('names whoever is left alone in a couple’s plan, the first person too; both, or a one-person plan, stay as they were', () => {
    expect(agesIn(meta, row(30, [true, true]))).toBe('ages 91 and 89')
    expect(agesIn(meta, row(32, [false, true]))).toBe('Sam’s age 91')
    expect(agesIn(meta, row(32, [true, false])), 'the axis counts Alex’s age, but a bare "age 93" named no one').toBe('Alex’s age 93')
    expect(agesIn(meta, row(32, [false, false])), 'nobody living: both ages, as before').toBe('ages 93 and 91')
    const one = { people: [{ possessive: 'your', currentAge: 61 }] } as unknown as TableMeta
    expect(agesIn(one, row(5, [true]))).toBe('age 66')
  })
})

describe('Comparisons', () => {
  const cmp = (chart: ComparisonsChart, o: Partial<AnalysisInput> = {}) => comparisonsView({ ...input(o), chart })

  it('with no what-if open: your plan alone, its line each row’s year-end total, and the line saying how to set one beside it', () => {
    const v = cmp('assets')
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.series).toHaveLength(1)
    expect(v.series[0]!.points).toEqual(RETIRED.rows.map((r) => ({ year: START + r.t, value: r.end.taxable + r.end.pretax + r.end.roth + r.end.hsa })))
    expect(v.notes[0]).toBe(copy.cmpNoWhatIf)
    expect(v.metric).toContain('in the steady market')
    expect(v.notes, 'the page’s one state clause').toContain('STATE CLAUSE')
  })

  it('two sides: the alternative green on the left, the metric at the last year both reach, named with its year and ages', () => {
    const more = RETIRED.rows.map((r) => ({ ...r, end: { ...r.end, taxable: r.end.taxable + 50_000 } }))
    const v = cmp('assets', { alternative: side('alternative', ready(more)) })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.series.map((s) => s.role)).toEqual(['alternative', 'compared'])
    const last = RETIRED.rows.at(-1)!
    // The last row has Sam alone (Alex has died by then in this run): the age is named as Sam's, since the age axis counts Alex's.
    expect(last.alive).toEqual([false, true])
    expect(v.metric.startsWith(`New what-if has about $${formatDeltaDollar(50_000)} more than your plan, in the steady market. That is at Sam’s age`)).toBe(true)
    // ...and since the axis counts Alex's age, the sentence says where that year sits: the chart's last year here (the
    // register's *The rules line's door lands on the comparison…* (e)).
    expect(v.metric.endsWith(`(${START + last.t}, the chart’s last year).`)).toBe(true)
    // The years axis prints the year itself: nothing to place.
    const years = cmp('assets', { alternative: side('alternative', ready(more)), timeAxis: 'years' })
    if (years.kind !== 'pair') throw new Error(years.kind)
    expect(years.metric.endsWith(`(${START + last.t}) than your plan, in the steady market.`)).toBe(true)
  })

  it('U10’s second read, D-H4: with a Recommended side ranked on Leave more behind, the savings charts say their figures count pre-tax money before the heirs’ tax; never elsewhere', () => {
    const two = { alternative: side('alternative', ready(RETIRED.rows), 'Recommended') }
    const assets = cmp('assets', { ...two, recommendedHeirs: true })
    if (assets.kind !== 'pair') throw new Error(assets.kind)
    expect(assets.notes[assets.notes.indexOf(copy.cmpAssetsNote) + 1]).toBe(copy.recommendedBeforeHeirsTax)
    const today = cmp('at-retirement', { ...two, recommendedHeirs: true })
    if (today.kind !== 'bars') throw new Error(today.kind)
    expect(today.notes).toContain(copy.recommendedBeforeHeirsTax)
    const tax = cmp('tax', { ...two, recommendedHeirs: true })
    expect(tax.kind === 'words' ? [] : tax.notes, 'the tax chart holds no savings figure').not.toContain(copy.recommendedBeforeHeirsTax)
    const plain = cmp('assets', two)
    expect(plain.kind === 'words' ? [] : plain.notes).not.toContain(copy.recommendedBeforeHeirsTax)
  })

  it('U10’s second read, D-W5: two sides’ end labels and the difference the metric quotes print on one grain, so the reader’s own subtraction holds', () => {
    const last = RETIRED.rows.at(-1)!
    const endAt = (rows: readonly LedgerYearRow[], total: number) => rows.map((r) => (r.t === last.t ? { ...r, end: { taxable: total, pretax: 0, roth: 0, hsa: 0 } } : r))
    const v = cmp('assets', { alternative: side('alternative', ready(endAt(RETIRED.rows, 139_200))), compared: side('compared', ready(endAt(RETIRED.rows, 163_400))) })
    if (v.kind !== 'pair') throw new Error(v.kind)
    // Typed by hand: on cmpFigure alone the ends read ~$140,000 and ~$160,000 beside "~$24,000 less".
    expect(v.figure(163_400)).toBe('~$163,000')
    expect(v.figure(139_200)).toBe('~$139,000')
    expect(v.metric.startsWith('New what-if has about $24,000 less than your plan, ')).toBe(true)
    // Where the $1,000 grain still fails the subtraction (162,400 and 138,600: 162,000 less 139,000 is 23,000, not the
    // 24,000 the difference rounds to; the walked plan's own pair), the block goes finer until it holds.
    const w = cmp('assets', { alternative: side('alternative', ready(endAt(RETIRED.rows, 138_600))), compared: side('compared', ready(endAt(RETIRED.rows, 162_400))) })
    if (w.kind !== 'pair') throw new Error(w.kind)
    expect([w.figure(162_400), w.figure(138_600)]).toEqual(['~$162,400', '~$138,600'])
    expect(w.metric.startsWith('New what-if has about $23,800 less than your plan, ')).toBe(true)
    // Your plan alone keeps the chart's own grain.
    const one = cmp('assets')
    if (one.kind !== 'pair') throw new Error(one.kind)
    expect(one.figure(163_400)).toBe('~$160,000')
  })

  it('a survivor’s year short of the chart’s end is placed by the first person’s age on the axis; a year with both living is not placed', () => {
    const k = RETIRED.rows.findIndex((r) => r.alive[0] === false)
    expect(k, '[test setup] Alex dies before the last row').toBeGreaterThan(0)
    expect(k).toBeLessThan(RETIRED.rows.length - 1)
    const first = RETIRED.meta.people[0]!
    const v = cmp('assets', { alternative: side('alternative', ready(ranOutAt(RETIRED.rows, k))) })
    if (v.kind !== 'pair') throw new Error(v.kind)
    // Alex's age that year from the row's own count (his age today plus the row's years), not the chart's offset.
    expect(v.metric).toContain(`(${START + k}, ${slots.analysisAgeOf(first.possessive, first.currentAge + RETIRED.rows[k]!.t)} on the chart)`)
    const both = cmp('assets', { alternative: side('alternative', ready(ranOutAt(RETIRED.rows, k - 1))) })
    if (both.kind !== 'pair') throw new Error(both.kind)
    expect(both.metric).toContain(`(${START + k - 1})`)
  })

  it('a run that ran out early beside one that did not: the comparison and the tax total stop at the years both reach, said so; the ran-out line ends in words, never "~$0"', () => {
    const k = 12
    const short = ranOutAt(RETIRED.rows, k)
    const o = { alternative: side('alternative', ready(short)) }
    const assets = cmp('assets', o)
    if (assets.kind !== 'pair') throw new Error(assets.kind)
    const outYear = START + k
    expect(assets.series[0]!.endWord).toEqual(slots.analysisEndWordLines(outYear))
    expect(assets.series[1]!.endWord, 'the run that lasted ends in its figure').toBeUndefined()
    expect(assets.metric, 'compared in the ran-out year, where the alternative holds nothing').toContain(`(${outYear})`)
    expect(assets.metric).toContain(' less at ')
    // The line that runs past the last year both reach names its end's year (U10's second read, C-W3): the metric names
    // the shared year, and its figure is a later year's. The ran-out line already says its year.
    const lastYear = START + RETIRED.rows.at(-1)!.t
    expect(lastYear, '[test setup] the plan runs past the ran-out year').toBeGreaterThan(outYear)
    expect(assets.series[1]!.endAt).toBe(`in ${lastYear}`)
    expect(assets.series[0]!.endAt, 'the ran-out line').toBeUndefined()
    // The ran-out note names the year the figures count to, and that your plan's line runs on to the year its label
    // prints (U10's small read, O-W4), typed by hand.
    expect(assets.notes).toContain(
      `In the steady market the money ran out in ${outYear} on new what-if. The figures here count the years through ${outYear}, which both reach. Your plan’s line runs on to ${lastYear}.`,
    )
    // Only one side ran out, so the note never says "the years shown stop there" (U10's walk, C-L3): the other side's
    // line goes on past it. Each line's end label names its side.
    expect(assets.notes.join(' ')).not.toContain('The years shown stop there')
    expect(assets.series.map((x) => x.endName)).toEqual(['New what-if', 'Your plan'])
    // Two lines ending in one year: no year line.
    const even = cmp('assets', { alternative: side('alternative', ready(RETIRED.rows)) })
    if (even.kind !== 'pair') throw new Error(even.kind)
    expect(even.series.map((x) => x.endAt)).toEqual([undefined, undefined])
    const tax = cmp('tax', o)
    if (tax.kind !== 'pair') throw new Error(tax.kind)
    // The ran-out row's tax is what the year asked for: no point, and the totals run through the last year both PAID.
    expect(tax.series[0]!.points.map((p) => p.year).at(-1)).toBe(outYear - 1)
    const through = outYear - 1
    const total = (rows: readonly LedgerYearRow[]) => rows.filter((r) => !r.ranOut && START + r.t <= through).reduce((s, r) => s + r.taxPaid, 0)
    const d = total(short) - total(RETIRED.rows)
    expect(tax.metric).toBe(slots.cmpTaxMore('new what-if', formatDeltaDollar(d), formatDeltaDollar(d) === '0' ? 'same' : d > 0 ? 'more' : 'less', START, through, 'your plan', 'steady'))
    // The tax lines both end at the window's last year: no line runs on, so the note says none does.
    expect(tax.notes).toContain(slots.analysisRanOut([{ name: 'new what-if', year: outYear }], 'steady', through, false))
    expect(tax.notes.join(' ')).not.toContain('runs on')
    expect(tax.notes, 'all retired: no working year to set apart').not.toContain(copy.cmpTaxWorkingNote)
    // Both lines run to one year: no line runs on.
    const bothOut = cmp('assets', { compared: side('compared', ready(ranOutAt(RETIRED.rows, k))), alternative: side('alternative', ready(short)) })
    expect(bothOut.kind !== 'words' && bothOut.notes.join(' ')).not.toContain('runs on')
  })

  it('income tax: a stop-year lever’s years where only one side works are left out, the window starting after them, named; a working year’s large savings tax can’t flip the direction', () => {
    // Your plan stops in START + 3 and pays a large tax on savings' income in its working years; the what-if stops in
    // START + 5 and pays $1,000 more in each retired year. Over every row the what-if pays LESS; START + 3 and + 4 hold a
    // working year on one side beside a retired year on the other, so the window starts after them, at START + 5.
    const later: TableMeta = { ...WORKING_META, stopYear: START + 5, stopFrom: 'lever' }
    const planRows = withPay().map((r) => (r.t < STOP_T ? { ...r, taxPaid: r.taxPaid + 50_000 } : r))
    const leverRows = withPay().map((r) => (r.t >= 5 ? { ...r, taxPaid: r.taxPaid + 1_000 } : r))
    const v = cmp('tax', { compared: side('compared', ready(planRows, WORKING_META)), alternative: side('alternative', ready(leverRows, later)) })
    if (v.kind !== 'pair') throw new Error(v.kind)
    const all = (rows: readonly LedgerYearRow[]) => rows.reduce((s, r) => s + r.taxPaid, 0)
    expect(all(leverRows) - all(planRows), '[test setup] over every row the what-if pays less').toBeLessThan(0)
    const last = START + RETIRED.rows.at(-1)!.t
    const inWindow = (rows: readonly LedgerYearRow[]) => rows.filter((r) => START + r.t >= START + 5).reduce((s, r) => s + r.taxPaid, 0)
    const d = inWindow(leverRows) - inWindow(planRows)
    expect(d).toBeCloseTo(1_000 * RETIRED.rows.filter((r) => r.t >= 5).length, 6)
    expect(v.metric).toBe(slots.cmpTaxMore('new what-if', formatDeltaDollar(d), 'more', START + 5, last, 'your plan', 'steady'))
    // Both lines draw exactly the years the total counts.
    for (const s of v.series) expect(s.points.map((p) => p.year)).toEqual(RETIRED.rows.filter((r) => r.t >= 5).map((r) => START + r.t))
    expect(v.series[1]!.points.map((p) => p.value)).toEqual(planRows.filter((r) => r.t >= 5).map((r) => r.taxPaid))
    // The years left out, named by which run still works (R2F3: the runs, never "them"); no working year counted, so no
    // working-year note.
    expect(v.notes).toContain(slots.cmpTaxStartsAfter(START + 5, `${START + 3} and ${START + 4}, when you still work in new what-if but not in your plan`))
    expect(v.notes.some((n) => n.includes('each line adds up two income taxes'))).toBe(false)
    // The dated route says a stop-year lever's own year (A6).
    expect(v.notes).toContain(slots.cashFlowsRunStopsLever('New what-if', { year: START + 5 }))
    // Your plan alone, working: the chart starts when work stops, where the tax on pay shows, and the income tax its
    // savings add while it still works, which its total leaves out (X1, rule 5).
    const one = cmp('tax', { compared: side('compared', ready(planRows, WORKING_META)) })
    if (one.kind !== 'pair') throw new Error(one.kind)
    expect(one.notes).toContain(copy.cmpTaxWorkingNote)
    expect(one.notes).toContain(copy.cmpPayTaxShown)
    const workingTax = planRows.filter((r) => r.t < STOP_T).reduce((s, r) => s + r.taxPaid, 0)
    expect(one.notes).toContain(slots.cmpTaxOneWorkingSavings('your plan', formatDeltaDollar(workingTax), `${START} through ${START + 2}`, 'steady'))
    expect(one.metric).toBe(slots.cmpTaxOne('your plan', formatDeltaDollar(inWindowFrom(planRows, STOP_T)), START + STOP_T, last, 'steady'))
  })

  it('income tax: working years count beside working years, each year’s figure with W given the pay check’s income tax plus what savings add (R2F1)', () => {
    // Both stop in START + 3. The what-if pays $2,000 more savings tax in every working year and $500 more in every
    // retired year, and its START pay check carries $1,400 less income tax (it puts more into pre-tax that year): with W
    // given, every year counts, START's figure with its pay check's tax in it. ($1,400, so the total, $16,600, sits off the
    // $500 tie where float dust in the seed's own taxes decides which thousand prints.)
    const plan = withPay()
    const more = plan.map((r) => ({ ...r, taxPaid: r.taxPaid + (r.t < STOP_T ? 2_000 : 500) }))
    const deposits = more.map((r) =>
      r.t === 0 && r.workingYear !== undefined
        ? { ...r, contribution: { ...r.contribution, pretax: r.contribution.pretax + 5_000 }, workingYear: { ...r.workingYear, taxOnOutsideIncome: r.workingYear.taxOnOutsideIncome - 1_400 } }
        : r,
    )
    const v = cmp('tax', { compared: side('compared', ready(plan, WORKING_META)), alternative: side('alternative', ready(deposits, WORKING_META)) })
    if (v.kind !== 'pair') throw new Error(v.kind)
    const last = START + RETIRED.rows.at(-1)!.t
    const d = 2_000 * STOP_T + 500 * (RETIRED.rows.length - STOP_T) - 1_400
    expect(v.metric).toBe(slots.cmpTaxMore('new what-if', formatDeltaDollar(d), 'more', START, last, 'your plan', 'steady'))
    expect(WORKING_META.stateTaxReading, '[test setup] the retired seed names no state').toBe('unpriced')
    expect(v.notes).toContain(slots.cmpTaxWorkingCounted(`${START} through ${START + 2}`, 'maybe-in-w'))
    expect(v.notes).toContain(copy.cmpPayTaxShown)
    // The state's tax on pay, by the run's state reading (round 3's P3): PA's sits in W, so the line says it is left out;
    // NC's is in the pay check's income tax, so the line says nothing of it. The total is the same either way.
    for (const [reading, stateOnPay] of [['class-based', 'in-w'], ['agi-derived', 'counted'], ['none', 'counted']] as const) {
      const meta: TableMeta = { ...WORKING_META, stateTaxReading: reading }
      const s = cmp('tax', { compared: side('compared', ready(plan, meta)), alternative: side('alternative', ready(deposits, meta)) })
      if (s.kind !== 'pair') throw new Error(`${reading}: ${s.kind}`)
      expect(s.metric, reading).toBe(v.metric)
      expect(s.notes, reading).toContain(slots.cmpTaxWorkingCounted(`${START} through ${START + 2}`, stateOnPay))
    }
    expect(slots.cmpTaxWorkingCounted('2026', 'in-w')).toContain('leave out payroll tax and your state’s tax on pay')
    expect(slots.cmpTaxWorkingCounted('2026', 'counted')).not.toContain('state')
    expect(v.notes.some((n) => n.startsWith('The total starts after')), 'no year left out').toBe(false)
    // Both lines draw the figure the total counts: a working year's taxPaid plus its pay check's income tax.
    expect(v.series[1]!.points[0]).toEqual({ year: START, value: plan[0]!.taxPaid + 20_000 })
    expect(v.series[0]!.points[0]).toEqual({ year: START, value: deposits[0]!.taxPaid + 18_600 })
  })

  it('income tax: a Roth conversion in a year cut off before the window prints no total, unless both sides’ figures match in it', () => {
    // Your plan stops in START + 3, the what-if in START + 5: START + 3 and + 4 are left out, so START through START + 2
    // (both working, the same pay check) are cut off before the window.
    const later: TableMeta = { ...WORKING_META, stopYear: START + 5, stopFrom: 'lever' }
    const conv = (rows: readonly LedgerYearRow[], tax: number) => rows.map((r) => (r.t === 0 ? { ...r, conversion: 30_000, taxPaid: r.taxPaid + tax } : r))
    const leftOut = `${START + 3} and ${START + 4}, when you still work in new what-if but not in your plan`
    // The same conversion paying the same tax on both: leaving it out hides no difference, so the total stands.
    const cut = cmp('tax', { compared: side('compared', ready(conv(withPay(), 4_000), WORKING_META)), alternative: side('alternative', ready(conv(withPay(), 4_000), later)) })
    if (cut.kind !== 'pair') throw new Error(cut.kind)
    expect(cut.metric.startsWith(`From ${START + 5} through `)).toBe(true)
    expect(cut.notes).toContain(slots.cmpTaxStartsAfter(START + 5, leftOut))
    // On the what-if alone: no total, and the words say why (X1, rule 2).
    expect(cmp('tax', { compared: side('compared', ready(withPay(), WORKING_META)), alternative: side('alternative', ready(conv(withPay(), 4_000), later)) })).toMatchObject({
      kind: 'words',
      words: slots.cmpTaxConversionBefore(START + 5, leftOut, 'steady'),
    })
  })

  it('income tax: the pointer to the tax on pay is the one Cash Flows can back (A4)', () => {
    const one = (rows: readonly LedgerYearRow[]) => {
      const v = cmp('tax', { compared: side('compared', ready(rows, WORKING_META)) })
      if (v.kind !== 'pair') throw new Error(v.kind)
      return v.notes
    }
    expect(one(withPay())).toContain(copy.cmpPayTaxShown)
    // The pay checks carry no income tax: the column isn't drawn, and the pointer says none shows.
    const noTax = withPay().map((r) => (r.workingYear !== undefined ? { ...r, workingYear: { ...r.workingYear, taxOnOutsideIncome: 0 } } : r))
    expect(one(noTax)).toContain(copy.cmpPayTaxNone)
    expect(one(noTax)).not.toContain(copy.cmpPayTaxShown)
  })

  it('income tax with no year whose tax compares: words, never a total, with the ran-out note', () => {
    // The what-if (retired from row one) runs out in START + 4, before the plan's first retired year (START + 5): every
    // year both paid holds a working year beside a retired one.
    const late: TableMeta = { ...WORKING_META, stopYear: START + 5 }
    const ranOut = slots.analysisRanOut([{ name: 'new what-if', year: START + 4 }], 'steady', null, false)
    const v = cmp('tax', { compared: side('compared', ready(RETIRED.rows, late)), alternative: side('alternative', ready(ranOutAt(RETIRED.rows, 4))) })
    expect(v).toMatchObject({ kind: 'words', words: `${slots.cmpTaxNoShared('steady', `${START} through ${START + 3}, when you still work in your plan but not in new what-if`)} ${ranOut}` })
    // The what-if stops in START + 2 instead: START and START + 1 do compare (both working, the same pay check), so the
    // words say from when the two never compare again, never that no year compares (R2F4).
    const early: TableMeta = { ...WORKING_META, stopYear: START + 2, stopFrom: 'lever' }
    const w = cmp('tax', { compared: side('compared', ready(RETIRED.rows, late)), alternative: side('alternative', ready(ranOutAt(RETIRED.rows, 4), early)) })
    expect(w).toMatchObject({
      kind: 'words',
      words: `${slots.cmpTaxNoShared('steady', `${START + 2} and ${START + 3}, when you still work in your plan but not in new what-if`, START + 2)} ${ranOut}`,
    })
  })

  it('as retirement begins: each bar is its side’s OPENING total in its own first retired year, on one scale; equal bars say nothing moved', () => {
    const later: TableMeta = { ...WORKING_META, stopYear: START + 5 }
    const v = cmp('at-retirement', { compared: side('compared', ready(RETIRED.rows, WORKING_META)), alternative: side('alternative', ready(RETIRED.rows, later)) })
    if (v.kind !== 'bars') throw new Error(v.kind)
    expect(v.bars[0]!.value).toBe(startTotal(RETIRED.rows[5]!))
    expect(v.bars[1]!.value).toBe(startTotal(RETIRED.rows[STOP_T]!))
    expect(v.bars.map((b) => [b.colorIndex, b.pattern])).toEqual([[1, 'solid'], [0, 'hatch']])
    expect(v.bars[0]!.name).toContain(`${START + 5} (`)
    expect(v.bars[1]!.name).toContain(`${START + STOP_T} (`)
    expect(v.ticks[0]!.dollars).toBe(0)
    expect(v.title).toBe(copy.cmpChartAtRetirement)
    const same = cmp('at-retirement', { compared: side('compared', ready(RETIRED.rows, WORKING_META)), alternative: side('alternative', ready(RETIRED.rows, WORKING_META)) })
    if (same.kind !== 'bars') throw new Error(same.kind)
    expect(same.metric).toBe(slots.cmpAtRetirementSame(formatDeltaDollar(startTotal(RETIRED.rows[STOP_T]!)), 'steady'))
  })

  it('the all-retired route: the third chart is what each side holds today, the entered balance exact, with no "~", no market and no "retirement" (X4)', () => {
    const spine = cmp('at-retirement', { alternative: side('alternative', ready(RETIRED.rows)) })
    if (spine.kind !== 'bars') throw new Error(spine.kind)
    const opening = startTotal(RETIRED.rows[0]!)
    expect(spine.bars.map((b) => b.value)).toEqual([opening, opening])
    expect(spine.title).toBe(copy.cmpChartToday)
    expect(spine.charts.find((c) => c.id === 'at-retirement')!.label).toBe(copy.cmpChartToday)
    expect(spine.metric).toBe(slots.cmpTodaySame(formatEnteredDollar(opening)))
    expect(spine.bars[1]!.figure).toBe(`$${formatEnteredDollar(opening)}`)
    expect(spine.notes).toContain(copy.cmpTodayNote)
    const words = [spine.metric, ...spine.bars.flatMap((b) => [b.name, b.figure, b.point])].join(' ')
    expect(words).not.toMatch(/~|retirement|market/)
    const one = cmp('at-retirement')
    if (one.kind !== 'bars') throw new Error(one.kind)
    expect(one.metric).toBe(slots.cmpTodayOne('Your plan', formatEnteredDollar(opening)))
    // Opened in a later year, the entered balance is the first year's: never "today", never "this year".
    for (const o of [{}, { alternative: side('alternative', ready(RETIRED.rows)) }]) {
      const v = comparisonsView({ ...input(o), chart: 'at-retirement', aged: START })
      if (v.kind !== 'bars') throw new Error(v.kind)
      expect(v.title).toBe(copy.cmpChartStart)
      expect(v.metric).toContain(`in ${START}`)
      expect(v.notes).toContain(slots.cmpStartNote(START))
      expect([v.title, v.metric, slots.cmpStartNote(START)].join(' ')).not.toMatch(/today|this year/i)
    }
  })

  it('as retirement begins: a side whose money runs out says so in the notes (O2), and a side with no opening to show speaks its words, never "~$0" (A7)', () => {
    // Your plan alone, run out in its first year: the bar is its real opening; the note says the money runs out.
    const failing = cmp('at-retirement', { compared: side('compared', ready(ranOutAt(RETIRED.rows, 0))) })
    if (failing.kind !== 'bars') throw new Error(failing.kind)
    expect(failing.notes).toContain(slots.analysisRanOut([{ name: 'your plan', year: START }], 'steady', null, false))
    // The bars draw one day, so the note never speaks of "the years shown".
    expect(failing.notes).toContain(`In the steady market the money ran out in ${START} on your plan.`)
    expect(failing.metric).toBe(slots.cmpTodayOne('Your plan', formatEnteredDollar(startTotal(RETIRED.rows[0]!))))
    // A what-if that runs out in START + 1, before its first retired year (START + 3): its bar names the year in words.
    const v = cmp('at-retirement', { compared: side('compared', ready(RETIRED.rows, WORKING_META)), alternative: side('alternative', ready(ranOutAt(RETIRED.rows, 1), WORKING_META)) })
    if (v.kind !== 'bars') throw new Error(v.kind)
    expect(v.bars[0]!.figure).toBe(slots.analysisEndWord(START + 1))
    expect(v.bars[0]!.point).toBe(slots.cmpBarWordPoint('New what-if', slots.analysisEndWord(START + 1)))
    expect(v.bars[0]!.point).not.toContain('~$0')
    expect(v.notes).toContain(slots.analysisRanOut([{ name: 'new what-if', year: START + 1 }], 'steady', null, false))
    expect(v.notes.join(' ')).not.toContain('The years shown')
  })

  it('your plan alone, run out: the metric says the money ran out in that year, never "holds ~$0"', () => {
    const v = cmp('assets', { compared: side('compared', ready(ranOutAt(RETIRED.rows, 12))) })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.metric.startsWith('Your plan ran out of money at age')).toBe(true)
    // The run-out year is where the chart stops, short of the plan's last year, both said in the metric on either axis
    // (no survivor's age needed for it; U10's small read, R-H1)…
    expect(v.metric.endsWith(`(${START + 12}), in the steady market. The chart stops there. ${PLAN_RUNS_TO}.`)).toBe(true)
    expect(cmp('assets', { compared: side('compared', ready(ranOutAt(RETIRED.rows, 12))), timeAxis: 'years' })).toMatchObject({ metric: v.metric })
    expect(v.metric).not.toContain('~$0')
    // …and where the money runs out in the plan's last year, the chart's last year is the plan's: the words as before.
    const atEnd = cmp('assets', { compared: side('compared', ready(ranOutAt(RETIRED.rows, RETIRED.rows.length - 1))) })
    if (atEnd.kind !== 'pair') throw new Error(atEnd.kind)
    expect(atEnd.metric.endsWith(`(${START + RETIRED.rows.at(-1)!.t}, the chart’s last year), in the steady market.`)).toBe(true)
    // The ran-out note, which says those facts again, is left out of this chart's notes (its two lines put the ACTION
    // ITEMS handle under his window on `paofftrackone` and `healthgap`). The tax chart keeps its own, with the plan's
    // last year after "the years shown stop there".
    const note = `In the steady market the money ran out in ${START + 12} on your plan. The years shown stop there. ${PLAN_RUNS_TO}.`
    expect(v.notes).not.toContain(note)
    expect(v.notes.join(' ')).not.toContain('The years shown stop there')
    const tax = cmp('tax', { compared: side('compared', ready(ranOutAt(RETIRED.rows, 12))) })
    if (tax.kind !== 'pair') throw new Error(tax.kind)
    expect(tax.notes).toContain(note)
    // Both run out in that year: never "about the same invested". Two sides keep the note: it names the runs and the years counted.
    const both = cmp('assets', { compared: side('compared', ready(ranOutAt(RETIRED.rows, 12))), alternative: side('alternative', ready(ranOutAt(RETIRED.rows, 12))) })
    if (both.kind !== 'pair') throw new Error(both.kind)
    expect(both.metric.startsWith('New what-if and your plan both ran out of money at age')).toBe(true)
    expect(both.metric.endsWith(`(${START + 12}), in the steady market.`)).toBe(true)
    expect(both.notes.some((n) => n.includes('The years shown stop there'))).toBe(true)
  })

  it('a run whose money runs out in its first year draws no $0 picture: the words say so', () => {
    const o = { compared: side('compared', ready(ranOutAt(RETIRED.rows, 0))) }
    for (const chart of ['assets', 'tax'] as const) {
      expect(cmp(chart, o), chart).toEqual(expect.objectContaining({ kind: 'words', words: `In the steady market the money ran out in ${START} on your plan. The years shown stop there. ${PLAN_RUNS_TO}.` }))
    }
  })

  it('the rough market is named in every metric and its words replace the steady line, as the Market picker’s caption', () => {
    // A working household (the all-retired route's third chart is the entered balance, the same in every market): it
    // stops in START + 3, so history's 1966 lands on a working year and the caption says where history's years fall.
    // Work stops before the drop: the stop's sentence says the drop comes after it (U10's small read, R-W2 fork (b)).
    const rough = `One future, in a rough market, with middle lifespans. From ${START}, the market repeats history’s 1966 to 1995, scaled to your plan’s returns. The 1973–74 stock market drop lands on ${START + 7} and ${START + 8}. You stop working in ${START + 3} (history’s 1969), and the drop comes after that. Markets can do worse. After ${START + 29} the market is steady.`
    for (const chart of ['assets', 'tax', 'at-retirement'] as const) {
      const v = cmp(chart, { future: 'rough', compared: side('compared', ready(withPay(), WORKING_META)) })
      if (v.kind === 'words') throw new Error('words')
      expect(v.metric, chart).toContain('in the rough market')
      expect(v.notes, chart).toContain(rough)
      expect(v.caption, chart).toBe(rough)
    }
    // All retired: today's sentence word for word.
    const retired = cmp('assets', { future: 'rough' })
    expect(retired.kind !== 'words' && retired.notes).toContain(slots.workbenchRoughWhat(1966, 1995, 30))
    // The steady chart's caption is its steady line, or the line with the middle inside it, whichever its notes print.
    const steady = cmp('tax')
    expect(steady.caption).toBe(copy.analysisSteadyWhat)
    expect(steady.kind !== 'words' && steady.notes).toContain(copy.analysisSteadyWhat)
  })

  it('the sides gate: a withheld side says why; one still running, or two on different answers, waits', () => {
    expect(cmp('assets', { compared: side('compared', { kind: 'withheld', words: 'WHY' }) })).toMatchObject({ kind: 'words', words: 'WHY' })
    expect(cmp('assets', { alternative: side('alternative', { kind: 'loading' }) })).toMatchObject({ kind: 'words', words: copy.analysisRunsWaiting })
    expect(cmp('assets', { alternative: side('alternative', ready(RETIRED.rows, RETIRED.meta, 'k2')) })).toMatchObject({ kind: 'words', words: copy.analysisRunsWaiting })
    expect(cmp('assets', { alternative: side('alternative', { kind: 'error' }) })).toMatchObject({ kind: 'words', words: copy.analysisRunsError })
  })
})

describe('Retirement Details', () => {
  const rd = (chart: RetirementDetailsChart, o: Partial<AnalysisInput> = {}) => retirementDetailsView({ ...input(o), chart })

  it('income sources: each part equals its row field, every retired year, from the bottom', () => {
    const v = rd('income:compared')
    if (v.kind !== 'years') throw new Error(v.kind)
    expect(v.sources.map((s) => s.id)).toEqual(['social-security', 'other', 'taxable', 'pretax', 'roth', 'hsa'])
    const at = (id: string) => v.sources.find((s) => s.id === id)!.points.map((p) => p.value)
    expect(at('social-security')).toEqual(RETIRED.rows.map((r) => r.socialSecurity))
    expect(at('other')).toEqual(RETIRED.rows.map((r) => r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0)))
    expect(at('taxable')).toEqual(RETIRED.rows.map((r) => r.draw.taxable))
    expect(at('pretax')).toEqual(RETIRED.rows.map((r) => r.draw.pretax))
    expect(at('roth')).toEqual(RETIRED.rows.map((r) => r.draw.roth))
    expect(at('hsa')).toEqual(RETIRED.rows.map((r) => r.hsaSpend))
    expect(v.ranOut).toBeUndefined()
    expect(v.metrics[1]).toBe(slots.rdShortNone('steady'))
    // The legend names "From taxable", so the notes say once what "Taxable" holds; the other two charts name no account.
    const holds = (chart: RetirementDetailsChart): number => {
      const x = rd(chart)
      return x.kind === 'words' ? -1 : x.notes.filter((n) => n === copy.investBucketTaxableHolds).length
    }
    expect([holds('income:compared'), holds('rate:compared'), holds('spending:compared')]).toEqual([1, 0, 0])
  })

  it('income sources: the inherited IRAs’ part (U13) is what they paid toward each year, a withdrawal less its move to taxable, zigzagged in slot 13, and drawn only where a year holds it', () => {
    const entry = (taken: number, moved: number) => ({ start: 100_000, booked: 0, required: 1_000, taken, aboveRequired: taken - 1_000, movedToTaxable: moved, leftTheRun: 0, end: 90_000, last: false })
    const rows = RETIRED.rows.map((r, k) => ({ ...r, inherited: [entry(5_000 + k, k === 2 ? 1_500 : 0), entry(2_000, 0)] }))
    const v = rd('income:compared', { compared: side('compared', ready(rows)) })
    if (v.kind !== 'years') throw new Error(v.kind)
    expect(v.sources.map((s) => s.id)).toEqual(['social-security', 'other', 'taxable', 'pretax', 'roth', 'hsa', 'inherited'])
    const inherited = v.sources.find((s) => s.id === 'inherited')!
    expect(inherited.points.map((p) => p.value)).toEqual(rows.map((_, k) => 5_000 + k + 2_000 - (k === 2 ? 1_500 : 0)))
    expect(inherited).toMatchObject({ colorIndex: 13, pattern: 'zigzag' })
  })

  it('the key metrics as their exact sentences: the share that is not a withdrawal (less the income the tool doesn’t keep), the spending in all, the withdrawal rate', () => {
    // One row's income runs past what the year spends: the tool keeps none of that part, so the share leaves it out.
    const k = 4
    const gross = (r: LedgerYearRow) => r.socialSecurity + r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0)
    expect(gross(RETIRED.rows[k]!), '[test setup] the row has income to leave out').toBeGreaterThan(6_000)
    const rows = RETIRED.rows.map((r) => ({ ...r, incomeNotKept: r.t === k ? 6_000 : 0 }))
    const last = START + rows.at(-1)!.t
    const o = { compared: side('compared', ready(rows)) }
    const income = rd('income:compared', o)
    if (income.kind !== 'years') throw new Error(income.kind)
    const kept = rows.reduce((s, r) => s + Math.max(0, gross(r) - r.incomeNotKept), 0)
    const drawn = rows.reduce((s, r) => s + r.draw.taxable + r.draw.pretax + r.draw.roth + r.hsaSpend, 0)
    expect(income.metrics[0]).toBe(slots.rdShare(pct(kept / (kept + drawn)), START, last, 'steady'))
    expect(income.notes[0], 'a year with income not kept: the metric’s own figure says what it leaves out, right under it').toBe(`The ${pct(kept / (kept + drawn))}% leaves out income that B9 doesn’t count as saved. The columns show every dollar paid.`)
    // The same year with that income saved: the same share, and no word that it is not.
    const saved = rd('income:compared', { compared: side('compared', ready(rows.map((r) => (r.t === k ? { ...r, incomeNotKept: 0, incomeLeft: 6_000, incomeSaved: 6_000 } : r)))) })
    if (saved.kind !== 'years') throw new Error(saved.kind)
    expect([saved.metrics[0], saved.notes[0]]).toEqual([income.metrics[0], slots.rdLeftOverNote(pct(kept / (kept + drawn)))])
    expect(saved.notes.join(' ')).not.toContain('count as saved')
    const plain = rd('income:compared', { compared: side('compared', ready(rows.map((r) => ({ ...r, incomeNotKept: 0 })))) })
    if (plain.kind !== 'years') throw new Error(plain.kind)
    expect(plain.notes.some((n) => n.includes('leaves out income that B9 doesn’t count')), 'no year with income not kept: no note').toBe(false)
    const spending = rd('spending:compared', o)
    if (spending.kind !== 'years') throw new Error(spending.kind)
    const all = rows.reduce((s, r) => s + (r.spending ?? 0) + r.taxPaid + r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras, 0)
    expect(spending.metrics[0]).toBe(slots.rdSpending(formatDeltaDollar(all), START, last, 'steady'))
    const rate = rd('rate:compared', o)
    if (rate.kind !== 'years') throw new Error(rate.kind)
    const rates = rows.map((r) => ({ year: START + r.t, f: (r.draw.taxable + r.draw.pretax + r.draw.roth + r.hsaSpend) / (r.start.taxable + r.start.pretax + r.start.roth + r.start.hsa) }))
    const high = rates.reduce((h, x) => (x.f > h.f ? x : h), rates[0]!)
    expect(rate.metrics[0]).toBe(slots.rdRate(pct(rates[0]!.f), START, pct(high.f), high.year, 'steady'))
  })

  it('a low withdrawal rate’s axis prints every tick exactly (a 0.25 step printed 0.25 as "0.3%")', () => {
    const tiny = RETIRED.rows.map((r) => ({ ...r, draw: { taxable: r.draw.taxable / 20, pretax: r.draw.pretax / 20, roth: r.draw.roth / 20 }, hsaSpend: r.hsaSpend / 20 }))
    const v = rd('rate:compared', { compared: side('compared', ready(tiny)) })
    if (v.kind !== 'years') throw new Error(v.kind)
    expect(Math.max(...v.sources[0]!.points.map((p) => p.value)), '[test setup] every rate under 1.25%').toBeLessThan(1.25)
    for (const t of v.ticks) expect(t.label).toBe(`${Math.round(t.value * 10) / 10}%`)
    expect(v.ticks.map((t) => t.value)).toEqual([0, 0.5, 1, 1.5])
  })

  it('the menu names each side inside the sentence ("Income sources of your plan")', () => {
    const v = rd('income:compared', { alternative: side('alternative', ready(RETIRED.rows)) })
    expect(v.charts.map((c) => c.label)).toContain(slots.rdIncomeSourcesOf('your plan'))
    expect(v.charts.map((c) => c.label)).toContain(slots.rdRateOf('new what-if'))
  })

  it('on the no-date route the notes say the answer found no date and whose stop year the rows run at', () => {
    const noDate: TableMeta = { ...WORKING_META, route: 'no-date', stopFrom: 'answer' }
    const lever: TableMeta = { ...noDate, stopYear: START + 5, stopFrom: 'lever' }
    const one = rd('income:compared', { compared: side('compared', ready(RETIRED.rows, noDate)) })
    if (one.kind !== 'years') throw new Error(one.kind)
    expect(one.notes).toContain(slots.healthNoDate({ year: START + STOP_T }))
    const two = { compared: side('compared', ready(RETIRED.rows, noDate)), alternative: side('alternative', ready(RETIRED.rows, lever)) }
    const per = rd('rate:alternative', two)
    if (per.kind !== 'years') throw new Error(per.kind)
    expect(per.notes).toContain(slots.cashFlowsRunStopsNoDate('Your plan', { year: START + STOP_T }))
    expect(per.notes).toContain(slots.cashFlowsRunStopsLever('New what-if', { year: START + 5 }))
    // The bars as retirement begins print each side's year: no lever line repeats it; the no-date line stays.
    const bars = comparisonsView({ ...input(two), chart: 'at-retirement' })
    if (bars.kind !== 'bars') throw new Error(bars.kind)
    expect(bars.notes).toContain(slots.cashFlowsRunStopsNoDate('Your plan', { year: START + STOP_T }))
    expect(bars.notes.some((n) => n === slots.cashFlowsRunStopsLever('New what-if', { year: START + 5 }))).toBe(false)
    // The dated route: nothing (the page's intro names the date).
    const dated = rd('income:compared', { compared: side('compared', ready(RETIRED.rows, WORKING_META)) })
    if (dated.kind !== 'years') throw new Error(dated.kind)
    expect(dated.notes.some((n) => n.includes('no date'))).toBe(false)
  })

  it('a short year draws the hatched band with its words and no dollar figure, and no column; the metric names the year', () => {
    const k = 10
    const v = rd('income:compared', { compared: side('compared', ready(ranOutAt(RETIRED.rows, k))) })
    if (v.kind !== 'years') throw new Error(v.kind)
    expect(v.ranOut).toEqual({ year: START + k, label: copy.rdRanOutBand })
    expect(v.ranOut!.label).not.toMatch(/\$|\d/)
    for (const s of v.sources) expect(s.points.some((p) => p.year === START + k), `${s.id}: no column in the ran-out year`).toBe(false)
    expect(v.metrics[1]).toMatch(new RegExp(`^In the steady market the money ran out in ${START + k}, at ages? `))
    // The chart ends short of the plan's last year, which the line names (U10's small read, R-H1).
    expect(v.metrics[1]!.endsWith(`. That year is hatched, with no figure, and the chart ends there. ${PLAN_RUNS_TO}.`)).toBe(true)
    // Run out in the plan's own last year: the chart ends where the plan does, and the line says nothing more.
    const atEnd = rd('income:compared', { compared: side('compared', ready(ranOutAt(RETIRED.rows, RETIRED.rows.length - 1))) })
    if (atEnd.kind !== 'years') throw new Error(atEnd.kind)
    expect(atEnd.metrics[1]!.endsWith('. That year is hatched, with no figure, and the chart ends there.')).toBe(true)
  })

  it('where the engine gives the years after it, the income chart draws them, the shortage on top as high as the need', () => {
    const k = 10
    const rows = ranOutAt(RETIRED.rows, k)
    const need = { alive: [true, true], spendingAsked: 60_000, loanOwed: 0, loanPaid: 0, unpaidBills: 0, incomeLeft: 0 }
    const income = { socialSecurity: 24_000, otherIncomeByPerson: [{ gross: 6_000, taxable: 0 }, { gross: 0, taxable: 0 }], taxBilled: 0, premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 } }
    const after: LedgerAfterRunOut = {
      years: [
        { kind: 'run-out', t: k, ...need, spendingPaid: 48_000, shortBy: 12_000, hsaLeft: 0 },
        { kind: 'retired', t: k + 1, ...need, ...income, spendingPaid: 30_000, shortBy: 30_000 },
      ],
    }
    const drawn = (a: LedgerAfterRunOut | null, rs: readonly LedgerYearRow[] = rows, chart: RetirementDetailsChart = 'income:compared') => {
      const v = rd(chart, { compared: side('compared', { ...ready(rs), after: a } as RunRows) })
      if (v.kind !== 'years') throw new Error(v.kind)
      return v
    }
    const v = drawn(after)
    expect([v.ranOut!.year, v.runsOnTo]).toEqual([START + k, START + k + 1])
    const top = v.sources.at(-1)!
    expect([top.id, top.name, top.pattern]).toEqual(['shortage', copy.shortageName, 'cross'])
    expect(top.points).toEqual([{ year: START + k, value: 12_000 }, { year: START + k + 1, value: 30_000 }])
    const inYear = (y: number) => v.sources.map((s) => s.points.find((p) => p.year === y)?.value ?? 0).reduce((a, b) => a + b, 0)
    // $24,000 and $6,000 of income under $30,000 of shortage: the year's whole $60,000.
    expect(inYear(START + k + 1)).toBe(60_000)
    expect(v.metrics[1]).toContain(`At its largest it is about $30,000, in ${START + k + 1}.`)
    expect(v.notes).toContain(copy.afterRunOutNote)
    // Long-term care in the later year: named under the chart and in that year's hover, inside the shortage and never beside it.
    const cared = drawn({ years: after.years.map((y) => (y.kind === 'retired' ? { ...y, careCost: 20_000 } : y)) })
    expect(cared.sources.at(-1)!.points).toEqual([{ year: START + k, value: 12_000 }, { year: START + k + 1, value: 30_000, holds: slots.rdCareShortagePart('~$20,000') }])
    expect(cared.sources).toHaveLength(v.sources.length)
    expect(cared.notes[0]).toBe(`Long-term care adds to the shortage in ${START + k + 1}. It adds about $20,000.`)
    expect(v.notes.join(' ')).not.toContain('Long-term care')
    // $126,000 of $134,000: both round to $130,000, and a part never prints as the whole. All of it prints alike.
    const near = (careCost: number) => drawn({ years: after.years.map((y) => (y.kind === 'retired' ? { ...y, shortBy: 134_000, careCost } : y)) }).sources.at(-1)!.points.at(-1)!.holds
    expect(near(126_000)).toBe(slots.rdCareShortagePart('~$126,000'))
    expect(near(134_000)).toBe(slots.rdCareShortagePart('~$130,000'))
    // Income that covers every later year: no shortage in the key, and the line says so.
    const covered = drawn({ years: after.years.map((y) => ({ ...y, shortBy: 0 })) as LedgerYearAfterRunOut[] })
    expect(covered.sources.map((s) => s.id)).not.toContain('shortage')
    expect(covered.metrics[1]).toContain('No year has a shortage.')
    // The other two charts, an unread list and money still shut until 59½ keep the old ending.
    for (const old of [drawn(after, rows, 'spending:compared'), drawn({ unread: true, reason: 'x' }), drawn(after, rows.map((r) => (r.ranOut ? { ...r, heldAtRunOut: 5_000 } : r)))]) {
      expect(old.runsOnTo).toBeUndefined()
      expect(old.metrics[1]).toContain('the chart ends there')
    }
  })

  it('a run-out in the first retired year draws the same years, with no paid year read; where they can’t be drawn, words that claim no shown year', () => {
    const rows = ranOutAt(RETIRED.rows, 0)
    const need = { alive: [true, true], spendingAsked: 60_000, loanOwed: 0, loanPaid: 0, unpaidBills: 0, incomeLeft: 0 }
    const income = { socialSecurity: 24_000, otherIncomeByPerson: [{ gross: 0, taxable: 0 }, { gross: 0, taxable: 0 }], taxBilled: 0, premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 } }
    const out = { kind: 'run-out' as const, t: 0, ...need, spendingPaid: 48_000, shortBy: 12_000, hsaLeft: 0 }
    const after: LedgerAfterRunOut = { years: [out, { kind: 'retired', t: 1, ...need, ...income, spendingPaid: 24_000, shortBy: 36_000 }] }
    const view = (a: LedgerAfterRunOut | null, rs: readonly LedgerYearRow[] = rows, chart: RetirementDetailsChart = 'income:compared') =>
      rd(chart, { compared: { ...side('compared', { ...ready(rs), after: a } as RunRows), plan: true } })
    const v = view(after)
    if (v.kind !== 'years') throw new Error(v.kind)
    expect([v.ranOut, v.runsOnTo, v.split]).toEqual([{ year: START, label: copy.rdRanOutBand }, START + 1, 'notes'])
    expect(v.sources.at(-1)).toMatchObject({ id: 'shortage', points: [{ year: START, value: 12_000 }, { year: START + 1, value: 36_000 }] })
    // The run-out line leads: with no paid year there is no share to give, and never "no retired years" over a drawn chart.
    expect(v.metrics).toHaveLength(1)
    expect(v.metrics[0]).toMatch(new RegExp(`^In the steady market the money ran out in ${START}, .* At its largest it is about \\$36,000, in ${START + 1}\\.$`))
    // Nothing to draw past it: the other two charts, an unread list, money still shut until 59½, someone working later.
    const WORDS = `In the steady market the money ran out in ${START} on your plan. This chart shows the years with no one working, until the money runs out. Here there are none. ${PLAN_RUNS_TO}.`
    const held = rows.map((r) => ({ ...r, heldAtRunOut: 5_000 }))
    const working = { years: [out, { kind: 'working', t: 1 }] } as unknown as LedgerAfterRunOut
    for (const w of [view(after, rows, 'rate:compared'), view(after, rows, 'spending:compared'), view({ unread: true, reason: 'x' }), view(null), view(working)]) expect(w).toMatchObject({ kind: 'words', words: WORDS })
    expect(view(after, held)).toMatchObject({ kind: 'words', words: `${WORDS} ${slots.stillHeldAtRunOut('5,000', null)}` })
  })

  it('two sides that both run out in the first retired year: the comparisons’ words never say that shown years stop', () => {
    const out = ready(ranOutAt(RETIRED.rows, 0))
    for (const chart of ['income-comparison', 'spending-comparison'] as const)
      expect(rd(chart, { alternative: side('alternative', out), compared: side('compared', out) })).toMatchObject({
        kind: 'words',
        words: `${slots.rdShareNoneShared('steady')} In the steady market the money ran out in ${START} on both new what-if and your plan.`,
      })
  })

  it('your plan alone whose run-out line names the plan’s last year takes the wider notes column; at the last year, beside a what-if or with no run-out, the layout as it was (the chair’s R3b ruling)', () => {
    const plan = (rows: readonly LedgerYearRow[]): RunSide => ({ ...side('compared', ready(rows)), plan: true })
    const splitOf = (v: object): unknown => ('split' in v ? v.split : undefined)
    for (const chart of ['income:compared', 'rate:compared', 'spending:compared'] as const) {
      const short = rd(chart, { compared: plan(ranOutAt(RETIRED.rows, 10)) })
      expect(short.kind !== 'words' && 'metrics' in short ? short.metrics.join(' ') : '', `${chart}: the runs-to clause`).toContain(PLAN_RUNS_TO)
      expect(splitOf(short), `${chart}: short of the last year`).toBe('notes')
      expect(splitOf(rd(chart, { compared: plan(ranOutAt(RETIRED.rows, RETIRED.rows.length - 1)) })), `${chart}: run out in the last year`).toBeUndefined()
      expect(splitOf(rd(chart, { compared: plan(RETIRED.rows) })), `${chart}: no run-out`).toBeUndefined()
      expect(splitOf(rd(chart, { compared: plan(ranOutAt(RETIRED.rows, 10)), alternative: side('alternative', ready(RETIRED.rows)) })), `${chart}: beside a what-if`).toBeUndefined()
    }
    // Comparisons' income tax: wherever its notes carry the run-out note, your plan alone.
    const tax = (o: Partial<AnalysisInput>) => comparisonsView({ ...input(o), chart: 'tax' })
    const alone = tax({ compared: plan(ranOutAt(RETIRED.rows, 12)) })
    expect(alone.kind !== 'words' && alone.notes.some((n) => n.startsWith('In the steady market the money ran out'))).toBe(true)
    expect(splitOf(alone), 'tax, the run-out note').toBe('notes')
    expect(splitOf(tax({ compared: plan(ranOutAt(RETIRED.rows, RETIRED.rows.length - 1)) })), 'tax, the note without the runs-to clause: still the note').toBe('notes')
    expect(splitOf(tax({ compared: plan(RETIRED.rows) })), 'tax, no run-out').toBeUndefined()
    expect(splitOf(tax({ compared: plan(ranOutAt(RETIRED.rows, 12)), alternative: side('alternative', ready(RETIRED.rows)) })), 'tax, beside a what-if').toBeUndefined()
    // The other Comparisons charts keep their layout.
    expect(splitOf(comparisonsView({ ...input({ compared: plan(ranOutAt(RETIRED.rows, 12)) }), chart: 'assets' })), 'assets').toBeUndefined()
  })

  it('a run that runs out before its first retired year says so plainly, never that a band is drawn', () => {
    const v = rd('income:compared', { compared: side('compared', ready(ranOutAt(RETIRED.rows, 1), WORKING_META)) })
    expect(v.kind).toBe('words')
    if (v.kind !== 'words') return
    expect(v.words).toContain(`In the steady market the money ran out in ${START + 1} on your plan. This chart shows the years with no one working, until the money runs out. Here there are none. ${PLAN_RUNS_TO}.`)
    expect(v.words).not.toMatch(/hatched/)
  })

  it('the withdrawal rate is the year’s withdrawals toward its need over its opening total, never a conversion', () => {
    const v = rd('rate:compared')
    if (v.kind !== 'years') throw new Error(v.kind)
    expect(v.percent).toBe(true)
    const want = RETIRED.rows.filter((r) => startTotal(r) > 0).map((r) => ({ year: START + r.t, value: (withdrawn(r) / startTotal(r)) * 100 }))
    expect(v.sources[0]!.points).toEqual(want)
    expect(withdrawn(RETIRED.rows[0]!)).toBe(RETIRED.rows[0]!.draw.taxable + RETIRED.rows[0]!.draw.pretax + RETIRED.rows[0]!.draw.roth + RETIRED.rows[0]!.hsaSpend)
  })

  it('spending stacks spending, income tax and health premiums, each its field', () => {
    const v = rd('spending:compared')
    if (v.kind !== 'years') throw new Error(v.kind)
    const at = (id: string) => v.sources.find((s) => s.id === id)!.points.map((p) => p.value)
    expect(at('spending')).toEqual(RETIRED.rows.map((r) => r.spending ?? 0))
    expect(at('tax')).toEqual(RETIRED.rows.map((r) => r.taxPaid))
    expect(at('premiums')).toEqual(RETIRED.rows.map((r) => r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras))
    expect(premiumsOf(RETIRED.rows[0]!)).toBe(RETIRED.rows[0]!.premiums.acaNet + RETIRED.rows[0]!.premiums.medicare + RETIRED.rows[0]!.premiums.medicareExtras)
  })

  it('the menu: one side offers its three charts; two sides add the comparisons, and a comparison asked of one side falls back', () => {
    expect(rd('income-comparison').chart).toBe('income:compared')
    expect(rd('income:compared').charts.map((c) => c.id)).toEqual(['income:compared', 'rate:compared', 'spending:compared'])
    const two = rd('income:compared', { alternative: side('alternative', ready(RETIRED.rows)) })
    expect(two.charts.map((c) => c.id)).toContain('income-comparison')
    expect(two.charts.map((c) => c.id)).toContain('spending-comparison')
  })

  it('the Spending note says the bars hold the loan payments where a shown year charges a loan; never without one (b9-56)', () => {
    expect(RETIRED.rows.some((r) => (r.loanPayments ?? 0) > 0), '[test setup] no loan on the plain rows').toBe(false)
    const notesOf = (chart: RetirementDetailsChart, o: Partial<AnalysisInput>) => {
      const v = rd(chart, o)
      if (v.kind === 'words') throw new Error(v.kind)
      return v.notes
    }
    const plain = { compared: side('compared', ready(RETIRED.rows)), alternative: side('alternative', ready(RETIRED.rows)) }
    for (const chart of ['spending:compared', 'spending-comparison'] as const) {
      expect(notesOf(chart, plain)).toContain(copy.rdSpendNote)
      expect(notesOf(chart, plain)).not.toContain(copy.rdSpendNoteLoans)
    }
    // A loan charged in the first two retired years (the row's `spending` holds it, KTD8).
    const loaned = RETIRED.rows.map((r) => (r.t < 2 ? { ...r, loanPayments: 21_584 } : r))
    const withLoan = { compared: side('compared', ready(loaned)), alternative: side('alternative', ready(RETIRED.rows)) }
    for (const chart of ['spending:compared', 'spending-comparison'] as const) {
      expect(notesOf(chart, withLoan)).toContain(copy.rdSpendNoteLoans)
      expect(notesOf(chart, withLoan)).not.toContain(copy.rdSpendNote)
    }
    // A shown year with a former employer's plan, COBRA or another at full price: its premium is no marketplace premium.
    const other = (rows: typeof loaned) => rows.map((r) => (r.t === 0 ? { ...r, premiumsByPerson: r.premiumsByPerson.map((p) => ({ ...p, cover: 'other' as const })) } : r))
    for (const [rows, loans] of [[RETIRED.rows, false], [loaned, true]] as const) {
      const notes = notesOf('spending:compared', { compared: side('compared', ready(other([...rows]))), alternative: side('alternative', ready(RETIRED.rows)) })
      const discount = rows.some((r) => r.t > 0 && r.premiumsByPerson.some((p) => p.cover === 'marketplace'))
      expect(notes).toContain(slots.rdSpendNoteOtherCover(loans, discount))
      expect(notes.join(' ')).not.toContain('Health premiums are marketplace premiums')
    }
    // Nobody on the marketplace in any shown year: the note never speaks of a discount.
    const full = loaned.map((r) => ({ ...r, premiumsByPerson: r.premiumsByPerson.map((p) => ({ ...p, cover: p.cover === 'medicare' ? p.cover : ('other' as const) })) }))
    const said = notesOf('spending:compared', { compared: side('compared', ready(full)), alternative: side('alternative', ready(RETIRED.rows)) }).join(' ')
    expect(said).toContain('Health premiums are your cover before Medicare. They also hold Medicare')
    expect(copy.rdSpendNoteLoans.startsWith('Spending is what you entered, with your loan payments and any medical costs you pay yourself.')).toBe(true)
  })

  it('the comparisons count ONE window, the retired years both sides share, from the later first retired year', () => {
    const later: TableMeta = { ...WORKING_META, stopYear: START + 5 }
    const o = { compared: side('compared', ready(RETIRED.rows, WORKING_META)), alternative: side('alternative', ready(RETIRED.rows, later)) }
    const g = rd('spending-comparison', o)
    if (g.kind !== 'grouped') throw new Error(g.kind)
    const last = START + RETIRED.rows.at(-1)!.t
    expect(g.notes[0]).toBe(slots.rdWindowNote(START + 5, last))
    const inWindow = RETIRED.rows.filter((r) => r.t >= 5)
    expect(g.series[1]!.values[0]).toBe(inWindow.reduce((s, r) => s + (r.spending ?? 0), 0))
    const d = rd('income-comparison', o)
    if (d.kind !== 'donuts') throw new Error(d.kind)
    expect(d.metric).toContain(`from ${START + 5} through ${last}`)
    for (const donut of d.donuts) expect(donut.parts.reduce((s, p) => s + p.share, 0)).toBeCloseTo(1, 9)
    // Each part's share and the hole's figure, worked out here over the shared window: Social Security and other income
    // count only what the tool keeps of them, split in proportion.
    const gross = (r: LedgerYearRow) => r.socialSecurity + r.otherIncomeByPerson.reduce((s, x) => s + x.gross, 0)
    const keptShare = (r: LedgerYearRow) => (gross(r) > 0 ? Math.max(0, gross(r) - r.incomeNotKept) / gross(r) : 0)
    const want: Record<string, number> = {
      'social-security': inWindow.reduce((s, r) => s + r.socialSecurity * keptShare(r), 0),
      other: inWindow.reduce((s, r) => s + r.otherIncomeByPerson.reduce((x, y) => x + y.gross, 0) * keptShare(r), 0),
      taxable: inWindow.reduce((s, r) => s + r.draw.taxable, 0),
      pretax: inWindow.reduce((s, r) => s + r.draw.pretax, 0),
      roth: inWindow.reduce((s, r) => s + r.draw.roth, 0),
      hsa: inWindow.reduce((s, r) => s + r.hsaSpend, 0),
    }
    const sum = Object.values(want).reduce((a, b) => a + b, 0)
    const plan = d.donuts.find((x) => x.side === 'compared')!
    expect(plan.parts.map((p) => p.id)).toEqual(Object.keys(want).filter((id) => want[id]! > 0))
    for (const p of plan.parts) expect(p.share, p.id).toBeCloseTo(want[p.id]! / sum, 9)
    expect(plan.centre).toBe(`${pct((want['social-security']! + want.other!) / sum)}%`)
    // What "Taxable" holds is said where the key names it: one side drawing from taxable is enough, neither side none.
    const drawing = (alternative: number, compared: number) => {
      const from = (taxable: number) => RETIRED.rows.map((r) => ({ ...r, draw: { ...r.draw, taxable } }))
      const x = rd('income-comparison', { compared: side('compared', ready(from(compared), WORKING_META)), alternative: side('alternative', ready(from(alternative), later)) })
      if (x.kind !== 'donuts') throw new Error(x.kind)
      return [x.key.some((k) => k.id === 'taxable'), x.notes.filter((n) => n === copy.investBucketTaxableHolds).length]
    }
    expect([drawing(1_000, 0), drawing(0, 1_000), drawing(0, 0)]).toEqual([[true, 1], [true, 1], [false, 0]])
    expect(d.metric).toBe(slots.rdIncomeComparison('new what-if', pct((want['social-security']! + want.other!) / sum), 'your plan', pct((want['social-security']! + want.other!) / sum), START + 5, last, 'steady'))
  })
})

describe('Savings', () => {
  const sav = (chart: SavingsChart, working: boolean, o: Partial<AnalysisInput> = {}) => savingsView({ ...input(o), chart, working })

  it('an all-retired household sees one chart, this year’s deposits, and the line saying why', () => {
    const v = sav('per-year:compared', false)
    expect(v.charts).toEqual([{ id: 'this-year:compared', label: slots.savThisYearOf('Your plan') }])
    expect(v.chart).toBe('this-year:compared')
    expect(v.kind === 'words' || v.kind === 'bars' ? v.notes : []).toContain(copy.savRetiredNote)
    // A plan that saves the income the year leaves puts money in, so the page never says that nothing goes in.
    const saves = sav('this-year:compared', false, { compared: side('compared', ready(RETIRED.rows.map((r, i) => (i === 0 ? { ...r, incomeLeft: 52_516, incomeSaved: 52_516 } : r)))) })
    if (saves.kind !== 'words') throw new Error(saves.kind)
    expect([saves.words, saves.notes[0]]).toEqual([copy.savNoDepositsFromPay, slots.savIncomeSaved('53,000')])
    expect(saves.notes).not.toContain(copy.savRetiredNote)
  })

  it('a plan opened in a later year names its first year: its deposits are never "this year’s"', () => {
    const rows = RETIRED.rows.map((r) => ({ ...r, contribution: { ...r.contribution, taxable: 0, pretax: 0, roth: 0, hsa: 0 } }))
    const o = { ...input({ compared: side('compared', ready(rows, RETIRED.meta)) }), chart: 'this-year:compared', working: false } as const
    expect(savingsView(o), '[control] in its own year').toMatchObject({ kind: 'words', words: copy.savNoDeposits })
    const aged = savingsView({ ...o, aged: START })
    expect(aged).toMatchObject({ kind: 'words', words: slots.savNoDepositsIn(START), charts: [{ label: `Deposits in ${START}: Your plan` }] })
    expect(JSON.stringify(aged)).not.toMatch(/this year/i)
    // …and so does the income a retired year leaves and saves.
    const saving = rows.map((r, i) => (i === 0 ? { ...r, incomeLeft: 52_516, incomeSaved: 52_516 } : r))
    const saves = savingsView({ ...o, ...input({ compared: side('compared', ready(saving, RETIRED.meta)) }), aged: START })
    expect(saves).toMatchObject({ kind: 'words', words: slots.savNoDepositsIn(START, true) })
    expect(JSON.stringify(saves)).not.toMatch(/this year/i)
    expect(sav('this-year:compared', true, {}).charts[0]!.label, '[control] a working plan in its own year').toBe(slots.savThisYearOf('Your plan'))
    expect(savingsView({ ...input(), chart: 'this-year:compared', working: true, aged: START }).charts[0]!.label).toBe(`Deposits in ${START}: Your plan`)
  })

  it('a working household: this year’s bars are row one’s deposits by kind; each year’s are the working rows’ fields; the share and the left over read the pay check', () => {
    const rows = withPay()
    const o = { compared: side('compared', ready(rows, WORKING_META)) }
    const now = sav('this-year:compared', true, o)
    if (now.kind !== 'bars') throw new Error(now.kind)
    expect(now.bars.map((b) => b.value)).toEqual([rows[0]!.contribution.taxable, rows[0]!.contribution.pretax, rows[0]!.contribution.roth, rows[0]!.contribution.hsa])
    // Row one's deposits in all ($5,000 + $20,000 + $7,000 + $4,000), and year 0's entered pay printed exact, as Cash
    // Flows prints it.
    expect(now.metrics[0]).toBe(slots.savThisYear(formatDeltaDollar(36_000), START))
    expect(now.metrics[1]).toBe(slots.savOwnShare(formatDeltaDollar(30_000), '20', '$150,000'))
    const per = sav('per-year:compared', true, o)
    if (per.kind !== 'years') throw new Error(per.kind)
    expect(per.sources.find((s) => s.id === 'taxable')!.points).toEqual([0, 1, 2].map((t) => ({ year: START + t, value: 5_000 + t * 100 })))
    // Both charts always name "Taxable", and the match's note says once what it holds.
    expect([now.bars.map((b) => b.name), per.sources.map((s) => s.name)].every((names) => names.includes(copy.taxStratSourceTaxable))).toBe(true)
    expect(copy.savMatchNote).toBe(`Deposits include any employer match. ${copy.investBucketTaxableHolds}`)
    for (const v of [now, per]) expect(v.notes.filter((n) => n.includes(copy.investBucketTaxableHolds))).toEqual([copy.savMatchNote])
    const share = sav('share:compared', true, o)
    if (share.kind !== 'years') throw new Error(share.kind)
    expect(share.sources[0]!.points.map((p) => p.value)).toEqual([20, 20, 20])
    const left = sav('left-over:compared', true, o)
    if (left.kind !== 'years') throw new Error(left.kind)
    expect(left.sources.find((s) => s.id === 'left')!.points.map((p) => p.value)).toEqual([9_000, 0, 9_000])
    expect(left.sources.find((s) => s.id === 'short')!.points.map((p) => p.value)).toEqual([-0, -6_000, -0])
    // The left over and the short year stated apart, never netted: $9,000 + $9,000 left over, then $6,000 drawn.
    expect(left.metrics[0]).toBe(slots.savLeftOver(formatDeltaDollar(18_000), START, START + 2, 'steady'))
    // What the run keeps of a left over is its own field (`leftOverCredit`): none here, said so.
    expect(rows.slice(0, STOP_T).every((r) => r.leftOverCredit === 0), '[test setup] the base rows credit nothing').toBe(true)
    expect(left.metrics[1]).toBe(slots.savLeftOverNoneKept('your plan'))
    expect(left.metrics[2]).toBe(slots.savShortDrawn(formatDeltaDollar(6_000), START, START + 2, 'steady'))
    // The engine credits only a year with money left (`workingYearCredit`), each at most its cash: $4,000 in each.
    const credited = rows.map((r) => (r.t < STOP_T && r.workingYear!.leftOver > 0 ? { ...r, leftOverCredit: 4_000 } : r))
    const kept = sav('left-over:compared', true, { compared: side('compared', ready(credited, WORKING_META)) })
    if (kept.kind !== 'years') throw new Error(kept.kind)
    expect(kept.metrics[1]).toBe(slots.savLeftOverKept('your plan', formatDeltaDollar(8_000)))
    // Every dollar left over kept (the rest prints as $0): "all of it", never a rest that isn't there (O5).
    const allKept = rows.map((r) => (r.t < STOP_T && r.workingYear!.leftOver > 0 ? { ...r, leftOverCredit: r.workingYear!.leftOver } : r))
    const whole = sav('left-over:compared', true, { compared: side('compared', ready(allKept, WORKING_META)) })
    if (whole.kind !== 'years') throw new Error(whole.kind)
    expect(whole.metrics[1]).toBe(slots.savLeftOverAllKept('your plan'))
    // Every year short: no left-over line and no kept line, only what the short years draw.
    const allShort = rows.map((r) => (r.t < STOP_T ? { ...r, workingYear: { ...r.workingYear!, leftOver: -2_000, shortfall: 2_000 } } : r))
    const short = sav('left-over:compared', true, { compared: side('compared', ready(allShort, WORKING_META)) })
    if (short.kind !== 'years') throw new Error(short.kind)
    expect(short.metrics).toEqual([slots.savShortDrawn(formatDeltaDollar(6_000), START, START + 2, 'steady')])
    expect(left.ticks.some((t) => t.value < 0), 'a short year runs below the zero line').toBe(true)
  })

  it('growth from the market: each working year’s growth over the money added, a losing year below the line, what the market did in all said first, and what comes out', () => {
    // $1,000,000 opens and $50,000 comes out, so $950,000 is in the market: up 4% ($38,000), down 10% ($95,000), up 2%
    // ($19,000). $36,000, $37,000 and $38,000 of deposits go in, and $1,000 of left over is kept in the first year.
    const zero = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }
    const scales = [1.04, 0.9, 1.02]
    const rows = withPay().map((r) => {
      const { inherited: _i, oneTimeIn: _o, ...rest } = r
      return r.t >= STOP_T
        ? r
        : { ...rest, start: { ...zero, taxable: 1_000_000 }, draw: { taxable: 50_000, pretax: 0, roth: 0 }, hsaSpend: 0, growthScale: scales[r.t]!, contribution: { ...zero, pretax: 36_000 + r.t * 1_000 }, leftOverCredit: r.t === 0 ? 1_000 : 0 }
    })
    const g = sav('growth:compared', true, { compared: side('compared', ready(rows, WORKING_META)) })
    if (g.kind !== 'years') throw new Error(g.kind)
    const points = (id: string) => g.sources.find((s) => s.id === id)!.points.map((p) => p.value)
    expect(points('added')).toEqual([37_000, 37_000, 38_000])
    points('market-up').forEach((v, k) => expect(v).toBeCloseTo([38_000, 0, 19_000][k]!, 4))
    points('market-down').forEach((v, k) => expect(v).toBeCloseTo([0, -95_000, 0][k]!, 4))
    // $38,000 less $95,000 plus $19,000: the market took $38,000. $50,000 comes out in each of the three years.
    expect(g.metrics).toEqual([
      `From ${START} through ${START + 2}, the market takes about $38,000 from your savings in all, in the steady market.`,
      'Gains add about $57,000 and losses take about $95,000.',
      `About $${formatDeltaDollar(112_000)} goes in and about $150,000 comes out.`,
    ])
    expect(g.notes[0], 'the chart’s own words are one note').toBe(`${copy.marketGrowthNote} ${copy.savMarketLossNote} Money added is your deposits, any employer match, and what is left over and kept.`)
    expect(new Set(g.sources.map((s) => `${s.colorIndex}/${s.pattern}`)).size, 'colour and pattern both tell the parts apart').toBe(3)
    expect(g.ticks.length, 'two tall sides still leave room between the dollar labels').toBeLessThanOrEqual(7)
    expect(g.split, 'its notes, the longest here, take the wide column').toBe('notes')
    const perYear = sav('per-year:compared', true, { compared: side('compared', ready(rows, WORKING_META)) })
    expect('split' in perYear, 'every other chart keeps its layout').toBe(false)
    expect(Math.min(...g.ticks.map((t) => t.value))).toBeLessThanOrEqual(-95_000)
    expect(Math.max(...g.ticks.map((t) => t.value))).toBeGreaterThanOrEqual(75_000)
    // The other kinds of year, each from the same rows with one thing changed.
    const of = (over: (r: LedgerYearRow) => Partial<LedgerYearRow>) => {
      const v = sav('growth:compared', true, { compared: side('compared', ready(rows.map((r) => (r.t >= STOP_T ? r : { ...r, ...over(r) })), WORKING_META)) })
      if (v.kind !== 'years' && v.kind !== 'words') throw new Error(v.kind)
      return v
    }
    const noDraw = { taxable: 0, pretax: 0, roth: 0 }
    // No losing year and nothing out: $1,000,000 up 2% three times; $112,000 of money added less the $1,000 kept.
    const calm = of(() => ({ growthScale: 1.02, draw: noDraw, leftOverCredit: 0 }))
    expect(calm.metrics).toEqual([slots.savMarketUp('60,000', START, START + 2, 'steady'), slots.savMoneyAdded(formatDeltaDollar(111_000), false)])
    expect(calm.notes[0], 'no losing year, no word on a loss').toBe(`${copy.marketGrowthNote} Money added is your deposits and any employer match.`)
    // Up 10%, down 10%, flat, on the same $950,000: nothing in all, with both halves said.
    const even = of((r) => ({ growthScale: [1.1, 0.9, 1][r.t]! }))
    expect(even.metrics.slice(0, 2)).toEqual([slots.savMarketEven(START, START + 2, 'steady'), slots.savMarketGoodAndLosing('95,000', '95,000')])
    // Nothing added: what comes out is still said, over a chart and over the words that stand in for one.
    const none = { contribution: zero, leftOverCredit: 0 }
    expect(of(() => none).metrics.at(-1)).toBe(slots.savMoneyOut('150,000', false))
    // (The words' own panel prints notes and no metrics.)
    const flat = of(() => ({ ...none, growthScale: 1 }))
    expect(flat).toMatchObject({ kind: 'words', metrics: [] })
    expect(flat.notes[0]).toBe(slots.savMoneyOut('150,000', false))
    // $920,000 up 20% ($184,000), $880,000 down 20% ($176,000), then flat: $8,000 in all, and the halves print fine enough
    // to give it ($10,000 steps would print $180,000 beside $180,000).
    const close = of((r) => ({ growthScale: [1.2, 0.8, 1][r.t]!, start: { ...zero, taxable: [920_000, 880_000, 880_000][r.t]! }, draw: noDraw }))
    expect(close.metrics.slice(0, 2)).toEqual([slots.savMarketUp('8,000', START, START + 2, 'steady'), slots.savMarketGoodAndLosing('184,000', '176,000')])
    // One working year before the money runs out: one year, named as one.
    const one = sav('growth:compared', true, { compared: side('compared', ready(ranOutAt(rows, 1), WORKING_META)) })
    if (one.kind !== 'years') throw new Error(one.kind)
    expect(one.metrics).toEqual([slots.savMarketUp('38,000', START, START, 'steady'), `About $${formatDeltaDollar(37_000)} goes in and about $50,000 comes out.`])
  })

  it('a run whose money runs out in its first year: every Savings chart says so, never a calm "nothing goes in"', () => {
    const o = { compared: side('compared', ready(ranOutAt(withPay(), 0), WORKING_META)) }
    const words = `In the steady market the money ran out in ${START} on your plan. The years shown stop there. ${PLAN_RUNS_TO}.`
    for (const chart of ['this-year:compared', 'per-year:compared', 'share:compared', 'left-over:compared', 'growth:compared'] as const) {
      expect(sav(chart, true, o), chart).toMatchObject({ kind: 'words', words })
    }
    expect(sav('this-year:compared', false, { compared: side('compared', ready(ranOutAt(RETIRED.rows, 0))) })).toMatchObject({ kind: 'words', words })
  })

  it('a read-only view carries no write action on any tab or chart', () => {
    const o = { readOnly: true, compared: side('compared', ready(withPay(), WORKING_META)), alternative: side('alternative', ready(withPay(), WORKING_META)) }
    for (const chart of ['this-year:compared', 'per-year:compared', 'share:compared', 'left-over:alternative'] as const) {
      expect(JSON.stringify(sav(chart, true, o)), chart).not.toMatch(/door|onApply|onKeep|onSave/)
    }
    for (const chart of ['assets', 'tax', 'at-retirement'] as const) expect(JSON.stringify(comparisonsView({ ...input(o), chart }))).not.toMatch(/door|onApply|onKeep|onSave/)
    for (const chart of ['income:compared', 'income-comparison', 'spending-comparison'] as const) expect(JSON.stringify(retirementDetailsView({ ...input(o), chart }))).not.toMatch(/door|onApply|onKeep|onSave/)
  })

  it('the year-end total the comparisons read is the engine’s own sum', () => {
    const r = RETIRED.rows[3]!
    expect(endTotal(r)).toBe(r.end.taxable + r.end.pretax + r.end.roth + r.end.hsa)
  })
})

/**
 * The real witnesses (milestone 4's review): each side's rows built the way the shell's slots build them (the plan's
 * table base; a what-if's bundle applied to the plan's draft through `applyBundle`, then the same table base, as
 * `copyRunFor` does), each run through the engine once per future. A working seed sits at a band `offset` years out.
 */
type RealRuns = { readonly meta: TableMeta; readonly rows: Readonly<Record<'steady' | 'rough', readonly LedgerYearRow[]>> }
const bandAt = (offsetYears: number): DateSearchOutcome =>
  ({ kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: 1, band: { offsetYears, track: 'lifestyle' } }) as unknown as DateSearchOutcome
function realRuns(draft: ScenarioDraft, offsetYears: number, bundle?: readonly WhatIfLeverV6[]): RealRuns {
  const outcome = isDateRoute(draft) ? bandAt(offsetYears) : undefined
  const applied = bundle === undefined ? undefined : applyBundle(draft, bundle, BALANCES_YEAR)
  if (applied !== undefined && !applied.ok) throw new Error(`refused: ${JSON.stringify(applied.refusal)}`)
  const base =
    applied === undefined
      ? buildTableBase(draft, outcome, 'entered')
      : buildTableBase(applied.draft, outcome, 'entered', {
          ...(applied.stopOffsetYears !== undefined ? { offsetYears: applied.stopOffsetYears } : {}),
          leftOver: { fromPlan: carriedWorkingYearLeftOver(draft) },
        })
  if (base.kind !== 'run') throw new Error(`no table base: ${base.reason}`)
  const { meta, views } = tableRequestsOn(applied?.draft ?? draft, base, draft)
  const run = (v: 'steady' | 'rough'): readonly LedgerYearRow[] => {
    const ask = views[v]
    if (ask.kind !== 'run') throw new Error(`no ${v} run`)
    const out = simulate(ask.request.params, ask.request.seed, ask.request.options)
    if (out.indeterminate || out.infeasible) throw new Error(`the ${v} run failed`)
    return out.distribution.ledgerRows ?? []
  }
  return { meta, rows: { steady: run('steady'), rough: run('rough') } }
}
const realInput = (future: 'steady' | 'rough', plan: RealRuns, whatIf: RealRuns | null): AnalysisInput =>
  input({
    future,
    compared: { ...side('compared', ready(plan.rows[future], plan.meta)), plan: true },
    alternative: whatIf === null ? null : side('alternative', ready(whatIf.rows[future], whatIf.meta)),
  })
const roth = (amount: number, years: number): WhatIfLeverV6 =>
  ({ kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: amount, startYearOffset: 0, years } } }) as unknown as WhatIfLeverV6
const stopIn = (calendarYear: number): WhatIfLeverV6 => ({ kind: 'stop-year', calendarYear }) as unknown as WhatIfLeverV6
const taxThrough = (rows: readonly LedgerYearRow[], meta: TableMeta, from: number, through: number): number =>
  rows.filter((r) => !r.ranOut && meta.startCalendarYear + r.t >= from && meta.startCalendarYear + r.t <= through).reduce((s, r) => s + Math.max(0, r.taxPaid), 0)

/**
 * The steady path beside the many futures (the register's *Three "middle" end balances for one plan…*): on Comparisons'
 * assets chart alone, the steady caption names your plan's fan median in the year its steady line ends, and which way it
 * falls, computed, never a blanket sentence. The fan is the engine's own (`retired`'s spine run with the band fan), the
 * rows the same engine's steady run.
 */
describe('the steady path beside the many futures (steadyBesideMiddle)', () => {
  const spine = buildSpineParams(DEV_SEEDS.retired)!
  const FAN = simulate(spine, DEV_SEEDS.retired.seed!, { bandFan: true })
  if (FAN.indeterminate || FAN.infeasible || FAN.distribution.bandFan === undefined) throw new Error('no fan')
  const BY_YEAR = FAN.distribution.bandFan.byYear
  const LAST = RETIRED.rows.at(-1)!
  const planSide = (rows: RunRows = ready(RETIRED.rows)): RunSide => ({ ...side('compared', rows), plan: true })
  const fanOf = (byYear: PlanFan['byYear'], answerKey = 'k1'): PlanFan => ({ answerKey, byYear })
  const at = (o: Partial<AnalysisInput>, chart: ComparisonsChart = 'assets') => comparisonsView({ ...input({ compared: planSide(), planFan: fanOf(BY_YEAR), ...o }), chart })
  const steadyNote = (v: ReturnType<typeof comparisonsView>): string | undefined => (v.kind === 'words' ? undefined : v.notes.find((n) => n.startsWith(copy.analysisSteadyOne)))
  /** One fan year at the steady line's last year (k = t + 1), everything else the engine's. */
  const oneYear = (p50: number, cohortFraction = 0.8) => BY_YEAR.map((y) => (y.yearsFromNow === LAST.t + 1 ? { ...y, p50, cohortFraction } : y))

  it('KTD7: nothing where the rows and the fan stop work in different years (your plan’s side beside a stop-year lever, drawn at the year its rings read, against the date answer’s band at the date as entered)', () => {
    const k = BY_YEAR.find((y) => y.yearsFromNow === LAST.t + 1)!
    const working = (stopYear: number): RunSide => ({ ...side('compared', ready(RETIRED.rows, { ...RETIRED.meta, route: 'dated', stopYear, stopFrom: 'answer' })), plan: true })
    const fan: PlanFan = { answerKey: 'k1', stopYear: START + 9, byYear: BY_YEAR }
    expect(steadyNote(at({ compared: working(START + 9), planFan: fan })), '[test setup] one stop year: the line').toBe(
      slots.analysisSteadyBesideMiddle(slots.cmpSteadyMiddle(START + LAST.t, formatDeltaDollar(k.p50), 'more'), true),
    )
    expect(steadyNote(at({ compared: working(START + 7), planFan: fan }))).toBe(copy.analysisSteadyWhat)
  })

  it('`retired`: the fan’s middle in the steady line’s last year sits above its end, so the caption says so with the figure, read at k = t + 1', () => {
    const k = BY_YEAR.find((y) => y.yearsFromNow === LAST.t + 1)!
    const own = endTotal(LAST)
    expect(k.cohortFraction, '[test setup] the drawn fan reaches the steady line’s last year').toBeGreaterThanOrEqual(0.5)
    expect(k.p50, '[test setup] the mix’s middle sits above the steady path').toBeGreaterThan(own)
    // The grid witness: a year early (k = t) prints another figure, so reading the wrong year would show.
    const early = BY_YEAR.find((y) => y.yearsFromNow === LAST.t)!
    expect(formatDeltaDollar(early.p50), '[test setup] k = t and k = t + 1 print apart').not.toBe(formatDeltaDollar(k.p50))
    expect(k.p10, '[test setup] the fan’s low end sits under the steady path, so it is no floor').toBeLessThan(own)
    expect(steadyNote(at({}))).toBe(slots.analysisSteadyBesideMiddle(slots.cmpSteadyMiddle(START + LAST.t, formatDeltaDollar(k.p50), 'more'), true))
    // The whole paragraph by hand: what "middle" means, and the disclaimer closing both figures, never "Never a forecast."
    // between the one future and the many futures' figure (b9-37's re-readers took that figure for the forecast); and
    // neither a floor, where the fan's low end sits under the steady path (b9-42's cold read took it for one).
    expect(steadyNote(at({}))).toBe(
      `One future: a steady market, with stocks, bonds and cash each at their middle return every year, and middle lifespans. The middle of your plan’s futures holds more in ${START + LAST.t}, about $${formatDeltaDollar(k.p50)} (half above, half below). Each middle return already counts what its swings cost. A mix loses less to swings than stocks alone. Neither is a forecast or a worst case.`,
    )
    // Beside the bold steady figure, its low end: the fan's tenth that year, on the metric's grain (b9-42's cold read took
    // the lower steady figure for the cautious case).
    const metricOf = (v: ReturnType<typeof comparisonsView>) => (v.kind === 'words' ? undefined : v.metric)
    const bareMetric = metricOf(at({ planFan: null }))!
    // On `retired` the tenth that year has run out (the engine's own fan), beside a steady figure of ~$570,000.
    expect(k.p10, '[test setup] the fan’s tenth has nothing left that year').toBe(0)
    expect(metricOf(at({}))).toBe(`${bareMetric} Of the futures with either of you living in ${START + LAST.t}, at least 1 of 10 have nothing left invested.`)
    // A tenth with money left names it on the metric's grain, and a few thousand dollars never reads "less than ~$0".
    const withLow = (p10: number) => metricOf(at({ planFan: fanOf(BY_YEAR.map((y) => (y.yearsFromNow === LAST.t + 1 ? { ...y, p10 } : y))) }))
    expect(withLow(193_000)).toBe(`${bareMetric} In your plan, 1 of 10 futures holds less than about $190,000 in ${START + LAST.t}.`)
    expect(withLow(3_000)).toBe(`${bareMetric} ${slots.cmpSteadyLow(START + LAST.t, true, '10,000', null)}`)
    // Where the fan's low end that year does not sit under the steady path, neither "worst case" nor the low line.
    expect(withLow(own), 'low end at the steady path: no low line').toBe(bareMetric)
    expect(steadyNote(at({ planFan: fanOf(BY_YEAR.map((y) => (y.yearsFromNow === LAST.t + 1 ? { ...y, p10: own } : y))) })), 'low end at the steady path').toMatch(/ Neither is a forecast\.$/)
  })

  it('the low end is followed by the whole plan’s run-out share, in the Confidence tab’s own words, wherever any future runs out', () => {
    const metricOf = (v: ReturnType<typeof comparisonsView>) => (v.kind === 'words' ? undefined : v.metric)
    const bareMetric = metricOf(at({ planFan: null }))!
    const lowFan = (depletionYears?: readonly number[]): PlanFan => ({
      ...fanOf(BY_YEAR.map((y) => (y.yearsFromNow === LAST.t + 1 ? { ...y, p10: 193_000 } : y))),
      ...(depletionYears !== undefined ? { depletionYears } : {}),
    })
    const plain = `${bareMetric} In your plan, 1 of 10 futures holds less than about $190,000 in ${START + LAST.t}.`
    // `healthnc`'s case (b9-42's second fresh read): the header's "your money lasts in 9 of 10 futures" beside a tenth that
    // "still has $190k"; 87 of its 2,000 futures have run out by 2058.
    // One of three futures: about 33 of 100, over every future the run made (the never-depleted ones included).
    expect(metricOf(at({ planFan: lowFan([NEVER_DEPLETED, LAST.t, NEVER_DEPLETED]) })), 'a run-out by the line’s own year counts').toBe(`${plain} Over the whole plan, about 33 of 100 futures run out of money.`)
    // `healthnc`'s own shares: 87 of 2,000 have run out by 2058 and 36 more run out after it. The sentence gives the whole
    // plan's 123 (about 6 of 100, the number the header rounds to "9 of 10"), never the 87 by that year (about 4 of 100:
    // a fresh reader took it for the household's odds, the rosy side).
    const of2000 = (byThen: number, later = 0): readonly number[] => Array.from({ length: 2000 }, (_, i) => (i < byThen ? LAST.t : i < byThen + later ? LAST.t + 3 : NEVER_DEPLETED))
    expect(metricOf(at({ planFan: lowFan(of2000(87, 36)) }))).toBe(`${plain} Over the whole plan, about 6 of 100 futures run out of money.`)
    // A run-out after the line's year counts too: the share is the whole plan's.
    expect(metricOf(at({ planFan: lowFan([NEVER_DEPLETED, LAST.t + 1]) })), 'a run-out the year after counts').toBe(`${plain} Over the whole plan, about 50 of 100 futures run out of money.`)
    // The edges, worded as Confidence words them: 9 of 2,000 rounds under 1 (`surpluswidest`'s case), never "about 0".
    expect(metricOf(at({ planFan: lowFan(of2000(9)) }))).toBe(`${plain} Over the whole plan, fewer than 1 of 100 futures run out of money.`)
    expect(metricOf(at({ planFan: lowFan(of2000(1995)) }))).toBe(`${plain} Over the whole plan, more than 99 of 100 futures run out of money.`)
    expect(slots.cmpSteadyLow(2058, true, '190,000', { words: copy.confidenceShareEvery, plural: false })).toBe('In your plan, 1 of 10 futures holds less than about $190,000 in 2058. Over the whole plan, every future runs out of money.')
    expect(metricOf(at({ planFan: lowFan([NEVER_DEPLETED, NEVER_DEPLETED]) })), 'none run out').toBe(plain)
    expect(metricOf(at({ planFan: lowFan() })), 'no run-out years (the date route’s band)').toBe(plain)
    // The `$0` tenth's "at least 1 in 10" is a floor that understates (b9-100's measured ruling 8: 29 in 100 of the futures
    // still living in 2049 hold nothing on the walked plan, 30 of 100 run out over the whole plan), so it carries the whole
    // plan's sentence too, as the other arm does (it once dropped it as a double). Typed by hand.
    expect(metricOf(at({ planFan: { ...fanOf(BY_YEAR), depletionYears: [0] } }))).toBe(
      `${bareMetric} Of the futures with either of you living in ${START + LAST.t}, at least 1 of 10 have nothing left invested. Over the whole plan, every future runs out of money.`,
    )
    expect(slots.cmpSteadyLow(2049, true, null, { words: 'about 30 of 100 futures', plural: true })).toBe(
      'Of the futures with either of you living in 2049, at least 1 of 10 have nothing left invested. Over the whole plan, about 30 of 100 futures run out of money.',
    )
    // U10's second read, D-H3 fork (a): the "at least" names the highest of the fan's percentiles at $0 that year. On the
    // walked plan the 25th was $0 too in 2049 (29 in 100 of the living futures held nothing), and "1 in 10" read as most
    // run-outs coming after it. Typed by hand.
    const zeroTo = (p25: number) => ({ ...fanOf(BY_YEAR.map((y) => (y.yearsFromNow === LAST.t + 1 ? { ...y, p10: 0, p25 } : y))), depletionYears: [0] })
    expect(metricOf(at({ planFan: zeroTo(0) }))).toBe(
      `${bareMetric} Of the futures with either of you living in ${START + LAST.t}, at least 1 of 4 have nothing left invested. Over the whole plan, every future runs out of money.`,
    )
    expect(metricOf(at({ planFan: zeroTo(40_000) })), 'only the tenth at $0').toBe(
      `${bareMetric} Of the futures with either of you living in ${START + LAST.t}, at least 1 of 10 have nothing left invested. Over the whole plan, every future runs out of money.`,
    )
    expect(slots.cmpSteadyLow(2049, true, null, { words: 'about 30 of 100 futures', plural: true }, '1 in 4')).toBe(
      'Of the futures with either of you living in 2049, at least 1 of 4 have nothing left invested. Over the whole plan, about 30 of 100 futures run out of money.',
    )
    expect(slots.cmpSteadyLow(2049, true, null, null, 'half')).toBe('Of the futures with either of you living in 2049, at least half have nothing left invested.')
    // The U11 cold read, B10: the share is of the futures with someone still living that year (the fan's own count), and it
    // says so: read over every future, "at least 1 in 4 of your plan’s many futures" ran higher than Confidence's count of
    // the futures run out by then. One person is "you".
    expect(slots.cmpSteadyLow(2049, false, null, null, '1 in 4')).toBe('Of the futures with you living in 2049, at least 1 of 4 have nothing left invested.')
    for (const couple of [true, false]) expect(slots.cmpSteadyLow(2049, couple, null, null), 'never over every future').not.toMatch(/your plan/i)
  })

  it('no line: another answer’s fan, no fan, a side that is not your plan, the rough market, the other two charts, and the other two tabs', () => {
    const bare = (v: ReturnType<typeof comparisonsView>) => expect(steadyNote(v)).toBe(copy.analysisSteadyWhat)
    bare(at({ planFan: fanOf(BY_YEAR, 'k2') }))
    bare(at({ planFan: null }))
    bare(at({ compared: side('compared', ready(RETIRED.rows)) }))
    for (const chart of ['tax', 'at-retirement'] as const) {
      const v = at({}, chart)
      if (v.kind === 'words') throw new Error(chart)
      expect(v.notes.filter((n) => n.startsWith(copy.analysisSteadyOne)), chart).toEqual([copy.analysisSteadyWhat])
    }
    const rough = at({ future: 'rough' })
    if (rough.kind === 'words') throw new Error('words')
    expect(rough.notes.some((n) => n.includes('your plan’s futures')), 'the rough market').toBe(false)
    const sav = savingsView({ ...input({ compared: planSide(), planFan: fanOf(BY_YEAR) }), chart: 'this-year:compared', working: false })
    const rd = retirementDetailsView({ ...input({ compared: planSide(), planFan: fanOf(BY_YEAR) }), chart: 'income:compared' })
    for (const v of [sav, rd]) expect(v.kind === 'words' ? [] : v.notes.filter((n) => n.includes('your plan’s futures'))).toEqual([])
  })

  it('the computed branches: alike on the metric’s grain says nothing; below says less, in the metric beside the figure it corrects; $0 says none is left; a year the drawn fan never reaches says nothing', () => {
    const own = endTotal(LAST)
    const metricOf = (v: ReturnType<typeof comparisonsView>) => (v.kind === 'words' ? undefined : v.metric)
    const bareMetric = metricOf(at({ planFan: null }))!
    // The printed figure itself: inside the metric's own $10,000 step wherever the seed's balance lands.
    const printed = Math.round(own / 10_000) * 10_000
    expect(printed, 'another figure than the side’s own').not.toBe(own)
    expect(steadyNote(at({ planFan: fanOf(oneYear(printed)) })), 'prints alike ($10,000 grain)').toBe(copy.analysisSteadyWhat)
    const below = at({ planFan: fanOf(oneYear(own - 100_000)) })
    expect(metricOf(below), 'the rosy arm rides the metric').toBe(`${bareMetric} ${slots.cmpSteadyMiddle(START + LAST.t, formatDeltaDollar(own - 100_000), 'less')}`)
    expect(steadyNote(below), 'and leaves the caption bare').toBe(copy.analysisSteadyWhat)
    expect(metricOf(at({ planFan: fanOf(oneYear(0)) }))).toBe(`${bareMetric} ${slots.cmpSteadyMiddle(START + LAST.t, '0', 'less')}`)
    expect(metricOf(at({})), 'the cautious arm adds only its low end to the metric').toBe(`${bareMetric} ${slots.cmpSteadyLow(START + LAST.t, true, null, null)}`)
    expect(slots.cmpSteadyMiddle(2059, '1,810,000', 'less')).toBe(
      'The middle of your plan’s futures holds less in 2059, about $1,810,000 (half above, half below). Spending after a market drop takes a bigger bite.',
    )
    expect(steadyNote(at({ planFan: fanOf(oneYear(own + 200_000, 0.49)) })), 'past the drawn fan').toBe(copy.analysisSteadyWhat)
  })

  it('a steady line whose money ran out ends at $0, so a middle above it holds more, in the run-out year', () => {
    const k = 10
    const out = ranOutAt(RETIRED.rows, k)
    const v = at({ compared: planSide(ready(out)), planFan: fanOf(BY_YEAR.map((y) => (y.yearsFromNow === k + 1 ? { ...y, p50: 35_536, cohortFraction: 0.87 } : y))) })
    // Its end is $0, so no future ends under it: the caption claims no floor.
    expect(steadyNote(v)).toBe(slots.analysisSteadyBesideMiddle(slots.cmpSteadyMiddle(START + k, '36,000', 'more'), false))
  })
})

describe('the real witnesses (milestone 4’s review)', () => {
  it('X1 · `date` + a Roth conversion in every working year, rough market: the total counts the working years, so the what-if pays MORE income tax, never less', () => {
    const plan = realRuns(DEV_SEEDS.date, 4)
    const whatIf = realRuns(DEV_SEEDS.date, 4, [roth(60_000, 4)])
    const start = plan.meta.startCalendarYear
    const stop = plan.meta.stopYear!
    const W = whatIf.rows.rough
    expect(W.filter((r) => r.conversion > 0).map((r) => start + r.t), '[test setup] the conversions fall in the working years').toEqual([start, start + 1, start + 2, start + 3])
    expect(stop, '[test setup] both stop in the fifth year').toBe(start + 4)
    const v = comparisonsView({ ...realInput('rough', plan, whatIf), chart: 'tax' })
    if (v.kind !== 'pair') throw new Error(v.kind)
    const through = Math.min(...[plan.rows.rough, W].map((rows) => start + rows.filter((r) => !r.ranOut).at(-1)!.t))
    const d = taxThrough(W, whatIf.meta, start, through) - taxThrough(plan.rows.rough, plan.meta, start, through)
    expect(d, '[test setup] across every year both pay, the what-if pays more').toBeGreaterThan(20_000)
    expect(v.metric).toBe(slots.cmpTaxMore('new what-if', formatDeltaDollar(d), 'more', start, through, 'your plan', 'rough'))
    expect(plan.meta.stateTaxReading, '[test setup] `date` names no state').toBe('unpriced')
    expect(v.notes).toContain(slots.cmpTaxWorkingCounted(`${start} through ${stop - 1}`, 'maybe-in-w'))
    for (const s of v.series) expect(s.points[0]!.year).toBe(start)
    // Retirement Details keeps its retired window, and says both sides' earlier years are left out, conversions
    // included, pointing at Cash Flows' paired form (your plan compared, the what-if beside it) (R2F2).
    const rd = retirementDetailsView({ ...realInput('rough', plan, whatIf), chart: 'spending-comparison' })
    if (rd.kind !== 'grouped') throw new Error(rd.kind)
    expect(rd.notes).toContain(slots.rdBeforeWindow(stop, true))
  })

  it('X1 · `date` + a stop-year what-if (work stops in 2028): the years only one side works are named and left out, the window after them; with a Roth conversion before it, no total', () => {
    const plan = realRuns(DEV_SEEDS.date, 4)
    const whatIf = realRuns(DEV_SEEDS.date, 4, [stopIn(plan.meta.startCalendarYear + 2)])
    const start = plan.meta.startCalendarYear
    const v = comparisonsView({ ...realInput('steady', plan, whatIf), chart: 'tax' })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.metric.startsWith(`From ${start + 4} through `)).toBe(true)
    expect(v.notes).toContain(slots.cmpTaxStartsAfter(start + 4, `${start + 2} and ${start + 3}, when you still work in your plan but not in new what-if`))
    for (const s of v.series) expect(s.points[0]!.year).toBe(start + 4)
    // The dated route says the lever's own year (A6).
    expect(v.notes).toContain(slots.cashFlowsRunStopsLever('New what-if', { year: start + 2 }))
    // Retirement Details' comparisons say a side ran out (A1): the what-if's money runs out in the steady market.
    const whatIfEnd = whatIf.rows.steady.at(-1)!
    expect(whatIfEnd.ranOut, '[test setup] the what-if runs out in the steady market').toBe(true)
    for (const chart of ['spending-comparison', 'income-comparison'] as const) {
      const rd = retirementDetailsView({ ...realInput('steady', plan, whatIf), chart })
      if (rd.kind === 'words') throw new Error(rd.words)
      // Paid years only, so the window stops the year before the run-out, said so (U10's second read, C-W11).
      expect(rd.notes, chart).toContain(slots.analysisRanOut([{ name: 'new what-if', year: start + whatIfEnd.t }], 'steady', start + whatIfEnd.t - 1, false, true))
      expect(rd.notes.join(' '), chart).toContain(`The figures here count the years through ${start + whatIfEnd.t - 1}, the last year before either ran out.`)
    }
    // The same stop with a Roth conversion from this year: the conversion falls before the window, so no total.
    const both = realRuns(DEV_SEEDS.date, 4, [stopIn(start + 2), roth(40_000, 5)])
    expect(comparisonsView({ ...realInput('steady', plan, both), chart: 'tax' })).toMatchObject({
      kind: 'words',
      words: slots.cmpTaxConversionBefore(start + 4, `${start + 2} and ${start + 3}, when you still work in your plan but not in new what-if`, 'steady'),
    })
  })

  it('X1 · `dip` alone at its stop year: its own 2030 conversion’s tax is named beside the total that leaves it out', () => {
    const plan = realRuns(DEV_SEEDS.dip, 5)
    const start = plan.meta.startCalendarYear
    const working = plan.rows.steady.filter((r) => !r.ranOut && start + r.t < plan.meta.stopYear!)
    const taxed = working.filter((r) => r.taxPaid >= 0.5)
    expect(taxed.map((r) => start + r.t), '[test setup] one working year pays savings tax').toEqual([start + 4])
    expect(taxed[0]!.conversion, '[test setup] a conversion that year').toBeGreaterThan(0)
    const v = comparisonsView({ ...realInput('steady', plan, null), chart: 'tax' })
    if (v.kind !== 'pair') throw new Error(v.kind)
    expect(v.notes).toContain(slots.cmpTaxOneWorkingSavings('your plan', formatDeltaDollar(taxed[0]!.taxPaid), `${start + 4}`, 'steady'))
    expect(v.metric).toBe(slots.cmpTaxOne('your plan', formatDeltaDollar(taxThrough(plan.rows.steady, plan.meta, plan.meta.stopYear!, 9999)), plan.meta.stopYear!, start + plan.rows.steady.at(-1)!.t, 'steady'))
  })

  it('R2F1 · `date` + a claim-age or deposits what-if: each working year counts with its pay check’s income tax, so the direction is the engine’s own, in both futures', () => {
    // Over every year both sides pay, what each run itself charges as income tax: taxPaid, plus the pay check's part in a
    // working year. A claim age or a deposit moves its own tax into the pay check's part; round 1 left those years out
    // and printed the opposite direction (Sam at 62: "~$8,300 less"; at 70: "~$5,500 more"; 401(k) to $0: "~$7,900 less").
    const charged = (rows: readonly LedgerYearRow[], start: number, through: number) =>
      rows.filter((r) => !r.ranOut && start + r.t <= through).reduce((s, r) => s + Math.max(0, r.taxPaid) + Math.max(0, r.workingYear?.taxOnOutsideIncome ?? 0), 0)
    const claim = (claimAge: number) => ({ kind: 'claim-age', personIndex: 1, claimAge }) as unknown as WhatIfLeverV6
    const noDeposits = { kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 0 } as unknown as WhatIfLeverV6
    const cases: readonly [string, number, WhatIfLeverV6, 'more' | 'less'][] = [
      ['Sam claims at 62', 9, claim(62), 'more'],
      ['Sam claims at 70', 9, claim(70), 'less'],
      ['the 401(k) deposit to $0', 4, noDeposits, 'more'],
    ]
    for (const [label, offset, lever, dir] of cases) {
      const plan = realRuns(DEV_SEEDS.date, offset)
      const whatIf = realRuns(DEV_SEEDS.date, offset, [lever])
      const start = plan.meta.startCalendarYear
      expect(whatIf.meta.stopYear, `[test setup] ${label}: both stop together`).toBe(plan.meta.stopYear)
      for (const future of ['steady', 'rough'] as const) {
        const v = comparisonsView({ ...realInput(future, plan, whatIf), chart: 'tax' })
        if (v.kind !== 'pair') throw new Error(`${label}, ${future}: ${v.kind}`)
        const through = Math.min(...[plan.rows[future], whatIf.rows[future]].map((rows) => start + rows.filter((r) => !r.ranOut).at(-1)!.t))
        const d = charged(whatIf.rows[future], start, through) - charged(plan.rows[future], start, through)
        expect(Math.sign(d), `[test setup] ${label}, ${future}: the engine's own direction`).toBe(dir === 'more' ? 1 : -1)
        expect(v.metric, `${label}, ${future}`).toBe(slots.cmpTaxMore('new what-if', formatDeltaDollar(Math.abs(d)), dir, start, through, 'your plan', future))
        expect(v.notes, `${label}, ${future}`).toContain(slots.cmpTaxWorkingCounted(slots.analysisYears(Array.from({ length: plan.meta.stopYear! - start }, (_, i) => start + i)), 'maybe-in-w'))
      }
    }
  })

  it('O3 · `date` + a what-if stopping now and spending $250,000 a year: each side has retired years but none in common, said so with the ran-out note', () => {
    const plan = realRuns(DEV_SEEDS.date, 4)
    const start = plan.meta.startCalendarYear
    const whatIf = realRuns(DEV_SEEDS.date, 4, [stopIn(start), { kind: 'spending', op: 'total', annualSpendingReal: 250_000 } as unknown as WhatIfLeverV6])
    const out = whatIf.rows.steady.at(-1)!
    expect(out.ranOut && start + out.t < plan.meta.stopYear!, '[test setup] the what-if runs out before the plan stops work').toBe(true)
    const rd = retirementDetailsView({ ...realInput('steady', plan, whatIf), chart: 'spending-comparison' })
    expect(rd).toMatchObject({ kind: 'words', words: `${slots.rdShareNoneShared('steady')} ${slots.analysisRanOut([{ name: 'new what-if', year: start + out.t }], 'steady', null, false)}` })
  })

  it('X3 · `datesaved` + a what-if stopping in 2033: each side’s left-over line credits its own side with its own kept figure', () => {
    // By hand, each working year at $84,000 leaves $16,985 in 2026, then $17,117, $17,067, $17,017, $16,968, $17,279 and
    // $17,229 (2027's printed tax figures lift 2027 to 2029 past 2026), and "All of it" keeps at most the $16,985 it was
    // answered at: 4 × $16,985 = $67,940 of your plan's 2026 to 2029, and 6 × $16,985 + $16,968 = $118,878 to 2032.
    const plan = realRuns(DEV_SEEDS.datesaved, 4)
    const whatIf = realRuns(DEV_SEEDS.datesaved, 4, [stopIn(plan.meta.startCalendarYear + 7)])
    const linesOf = (p: RealRuns, id: 'alternative' | 'compared') => {
      const v = savingsView({ ...realInput('steady', p, whatIf), chart: `left-over:${id}`, working: true })
      if (v.kind !== 'years') throw new Error(v.kind)
      return v.metrics
    }
    const lines = (id: 'alternative' | 'compared') => linesOf(plan, id)
    const kept = (r: RealRuns) => r.rows.steady.filter((x) => !x.ranOut && r.meta.startCalendarYear + x.t < r.meta.stopYear!).reduce((s, x) => s + x.leftOverCredit, 0)
    expect(kept(plan)).toBeCloseTo(67_940, 6)
    expect(kept(whatIf)).toBeCloseTo(118_878, 6)
    // $119,662 left over and $118,878 kept: one printed figure and under $1,000 between them, so "all of it" (O5).
    expect(lines('alternative')).toContain(slots.savLeftOverAllKept('new what-if'))
    // $68,186 left over and $67,940 kept print as one figure, so your plan's line never names a rest it can't show (O5).
    expect(lines('compared')).toContain(slots.savLeftOverAllKept('your plan'))
    expect(lines('compared').join(' ')).not.toContain('new what-if')
    // Answered at $16,500 and stopping in 2033: $119,662 left over (the seven years above) and 7 × $16,500 = $115,500 kept
    // print as one figure, but $4,162 is not saved, so the line still says so.
    const lower = realRuns({ ...DEV_SEEDS.datesaved, workingYearLeftOver: { kind: 'saved', quotedReal: 16_500 } }, 7)
    expect(kept(lower)).toBeCloseTo(115_500, 6)
    expect(linesOf(lower, 'compared')).toContain(slots.savLeftOverKept('your plan', formatDeltaDollar(115_500)))
    // Stopping in 2027, your plan works 2026 alone and keeps every dollar left over: "all of it" (O5).
    const oneYear = realRuns(DEV_SEEDS.datesaved, 1)
    expect(kept(oneYear)).toBeCloseTo(16_985, 6)
    expect(linesOf(oneYear, 'compared')).toContain(slots.savLeftOverAllKept('your plan'))
    expect(linesOf(oneYear, 'compared').join(' ')).not.toContain('new what-if')
  })

  it('X3 · `datesaved` + a brokerage account and a what-if depositing $17,000 a year into it: the side that keeps nothing names itself, never your plan', () => {
    // Build 2's whole-file review, round 1, A2: the none line was a fixed "Your plan counts none of it as saved", so
    // under the what-if's chart it named the plan, whose own chart beside it says the plan keeps money. The plan's
    // year 0 is unmoved (the new account takes no deposit), so "All of it" stays saved; the what-if's deposit takes its
    // year 0 below $1, so every credit it carries is capped at $0 while a later working year still has money left.
    const d: ScenarioDraft = {
      ...DEV_SEEDS.datesaved,
      enteredAccounts: [
        ...DEV_SEEDS.datesaved.enteredAccounts,
        { id: 'acct-0-brokerage', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 60_000, basis: 45_000 } as unknown as ScenarioDraft['enteredAccounts'][number],
      ],
    }
    const plan = realRuns(d, 9)
    const whatIf = realRuns(d, 9, [{ kind: 'deposits', accountId: 'acct-0-brokerage', annualContribution: 17_000 } as unknown as WhatIfLeverV6])
    const working = (r: RealRuns) => r.rows.steady.filter((x) => !x.ranOut && x.workingYear !== undefined)
    const sum = (r: RealRuns, f: (x: LedgerYearRow) => number) => working(r).reduce((s, x) => s + f(x), 0)
    expect(plan.meta.leftOverState, '[test setup] the plan carries its "All of it"').toBe('saved')
    expect(sum(whatIf, (x) => x.leftOverCredit), '[test setup] the what-if keeps nothing').toBe(0)
    expect(sum(whatIf, (x) => Math.max(0, x.workingYear!.leftOver)), '[test setup] the what-if has money left over').toBeGreaterThan(0)
    expect(sum(plan, (x) => x.leftOverCredit), '[test setup] the plan keeps some').toBeGreaterThan(0)
    const lines = (id: 'alternative' | 'compared') => {
      const v = savingsView({ ...realInput('steady', plan, whatIf), chart: `left-over:${id}`, working: true })
      if (v.kind !== 'years') throw new Error(v.kind)
      return v.metrics
    }
    expect(lines('alternative').join(' '), 'the what-if’s chart never names your plan').not.toMatch(/your plan/i)
    expect(lines('alternative')).toContain(slots.savLeftOverNoneKept('new what-if'))
    // The words, typed by hand (round 2's T4): every other expectation reads them through the slot under test.
    expect(lines('alternative')).toContain('On new what-if, B9 adds none of it to your accounts.')
    expect(lines('compared')).toContain(slots.savLeftOverKept('your plan', formatDeltaDollar(sum(plan, (x) => x.leftOverCredit))))
  })

  it('X5 · `dateborder` deposits nothing: the per-year and share charts say so in words, never an all-$0 chart', () => {
    const plan = realRuns(DEV_SEEDS.dateborder, 4)
    const start = plan.meta.startCalendarYear
    const through = plan.meta.stopYear! - 1
    expect(savingsView({ ...realInput('steady', plan, null), chart: 'per-year:compared', working: true })).toMatchObject({ kind: 'words', words: slots.savNoDepositsYears(start, through, 'steady') })
    expect(savingsView({ ...realInput('steady', plan, null), chart: 'share:compared', working: true })).toMatchObject({ kind: 'words', words: slots.savNoOwnDeposits(start, through, 'steady') })
  })
})

describe('the two sides (the shell’s mapping, `analysisSides`)', () => {
  const PLAN = ready(RETIRED.rows, RETIRED.meta, 'plan')
  const LEFT = ready(RETIRED.rows, RETIRED.meta, 'left')
  const RIGHT = ready(RETIRED.rows, RETIRED.meta, 'right')
  const base = { rightRows: RIGHT, leftRows: LEFT, planRows: PLAN, planTitle: 'Your plan', leftTitle: 'New what-if' } as const

  it('your plan alone: no what-if set beside it, so one side, the plan on the right', () => {
    const s = analysisSides({ ...base, rightPick: 'plan', rightTitle: 'Your plan', leftPick: 'new', leftEmpty: true })
    expect(s.alternative).toBeNull()
    expect(s.compared).toEqual({ id: 'compared', title: 'Your plan', mid: 'your plan', rows: PLAN, plan: true })
  })

  it('a new what-if beside your plan: the what-if’s own rows on the green left, your plan’s lane on the right', () => {
    const s = analysisSides({ ...base, rightPick: 'plan', rightTitle: 'Your plan', leftPick: 'new', leftEmpty: false })
    expect(s.alternative).toEqual({ id: 'alternative', title: 'New what-if', mid: 'new what-if', rows: LEFT })
    expect(s.compared.rows).toBe(PLAN)
    expect(s.compared.plan, 'the compared side is your plan’s lane (Cash Flows’ paired form shows these two)').toBe(true)
  })

  it('an empty left beside a kept what-if or Recommended on the right: the left is your plan’s rows, named so; the right reads its own slot', () => {
    for (const [rightPick, rightTitle, mid] of [
      ['kept:k1', 'Retire at 63', 'Retire at 63'],
      ['recommended', 'Recommended', 'recommended'],
    ] as const) {
      const s = analysisSides({ ...base, rightPick, rightTitle, leftPick: 'new', leftEmpty: true })
      expect(s.alternative, rightPick).toEqual({ id: 'alternative', title: 'Your plan', mid: 'your plan', rows: PLAN, plan: true })
      expect(s.compared, rightPick).toEqual({ id: 'compared', title: rightTitle, mid, rows: RIGHT })
    }
  })
})

/**
 * KTD16 on the tabs that compare the two sides from table lanes (gap 9's U7; R18: a style-only change never reads as the
 * two sides being the same on any tab that compares them). No table lane carries a spending rule, so a style-only pair is
 * one run drawn twice: the same rows on both sides, as here. `styleOnly` is Probability's own pair (its tests pin it).
 */
describe('a style-only pair on the comparing tabs (KTD16)', () => {
  const BOTH = { kind: 'both' } as const
  const PAIR = 'New what-if and your plan differ only in how spending reacts to the markets.'
  const HEAD = `${PAIR} These charts show both with spending as entered, so they look the same.`
  const POINTER = 'Each side’s ring on Probability shows the count with its style.'
  const LINE = `${HEAD} ${POINTER}`
  const SAME = /about the same|nothing that differs/i
  const twin = (meta: TableMeta = RETIRED.meta, rows: readonly LedgerYearRow[] = RETIRED.rows): Partial<AnalysisInput> => ({
    compared: side('compared', ready(rows, meta)),
    alternative: side('alternative', ready(rows, meta)),
  })
  const cmp = (chart: ComparisonsChart, o: Partial<AnalysisInput>) => comparisonsView({ ...input(o), chart })
  const rd = (chart: RetirementDetailsChart, o: Partial<AnalysisInput>) => retirementDetailsView({ ...input(o), chart })
  const wordsOf = (v: ReturnType<typeof comparisonsView> | ReturnType<typeof retirementDetailsView>): string =>
    v.kind === 'words' ? v.words : [...('metric' in v ? [v.metric] : v.metrics), ...v.notes].join(' ')
  const metricOf = (v: ReturnType<typeof comparisonsView> | ReturnType<typeof retirementDetailsView>): string => {
    if (!('metric' in v)) throw new Error(v.kind)
    return v.metric
  }

  it('the line by hand, for each place the rule is read, on either route (S21): both rings, the one ring, the row that says why none is, a reading still in flight, no row at all', () => {
    const of = (w: Parameters<typeof slots.analysisStyleOnly>[2]) => slots.analysisStyleOnly('New what-if', 'your plan', w)
    expect(of(BOTH)).toBe(LINE)
    expect(of({ kind: 'one', rule: 'Guardrails', side: 'New what-if' })).toBe(`${HEAD} The ring under New what-if on Probability shows the count with Guardrails.`)
    // The empty left half reads your plan under a picker that says "New what-if", so its ring is named by what it reads.
    expect(of({ kind: 'one', rule: 'Guardrails', side: copy.probabilityRuleSideAsPlan })).toBe(`${HEAD} The ring that shows your plan on Probability shows the count with Guardrails.`)
    expect(of({ kind: 'unread', rule: 'Floor and Ceiling', side: 'Your plan' })).toBe(`${HEAD} B9 can’t work out the count with Floor and Ceiling yet. The row under Your plan on Probability says why.`)
    expect(of({ kind: 'pending' })).toBe(`${HEAD} B9 is still working out the count with the style. Probability shows it when it’s ready.`)
    // No side shows a rule row (a styled side's run failed, or the essentials' own date, where no ring reads a style): the
    // line claims no reading anywhere.
    expect(of({ kind: 'unshown' })).toBe(HEAD)
  })

  it('Comparisons’ charts of years, both routes: the metric is the line, and no word on the page says the two hold or pay the same', () => {
    for (const [route, meta, pair] of [['all-retired', RETIRED.meta, BOTH], ['working', WORKING_META, BOTH]] as const) {
      const rows = route === 'working' ? withPay() : RETIRED.rows
      for (const chart of ['assets', 'tax'] as const) {
        // [test setup] the same pair with no style-only fact keeps today's "same" sentence: the swap is what is under test.
        expect(wordsOf(cmp(chart, twin(meta, rows))), `[test setup] ${route} ${chart}`).toMatch(SAME)
        const v = cmp(chart, { ...twin(meta, rows), styleOnly: pair })
        expect(metricOf(v), `${route} ${chart}`).toBe(slots.analysisStyleOnly('New what-if', 'your plan', pair))
        expect(wordsOf(v), `${route} ${chart}`).not.toMatch(SAME)
      }
    }
  })

  it('the chart of what each side begins with: the reason is the rule’s own (it changes nothing before work stops), with the figure, never that these charts leave the rule out (the bars match with the rule too)', () => {
    // The all-retired route: today's balance, as entered.
    const opening = formatEnteredDollar(startTotal(RETIRED.rows[0]!))
    expect(metricOf(cmp('at-retirement', twin())), '[test setup] today’s sentence').toBe(slots.cmpTodaySame(opening))
    const today = cmp('at-retirement', { ...twin(), styleOnly: BOTH })
    expect(metricOf(today)).toBe(`${PAIR} That changes nothing today: both start with $${opening}. ${POINTER}`)
    // The working route: each side's opening as its first year with no pay begins.
    const begin = formatDeltaDollar(startTotal(RETIRED.rows[STOP_T]!))
    expect(metricOf(cmp('at-retirement', twin(WORKING_META, withPay()))), '[test setup] today’s sentence').toBe(slots.cmpAtRetirementSame(begin, 'steady'))
    const working = cmp('at-retirement', { ...twin(WORKING_META, withPay()), styleOnly: BOTH })
    expect(metricOf(working)).toBe(`${PAIR} A spending style changes nothing in a working year. Both have about $${begin} when you stop working, in the steady market. ${POINTER}`)
    for (const v of [today, working]) {
      expect(wordsOf(v)).not.toMatch(SAME)
      expect(wordsOf(v), 'never the charts’ reason on this chart').not.toContain('These charts show both')
    }
    // Both run out of money before retirement begins, in one year: the rule never acted on either, said so, both named.
    const out = ranOutAt(withPay(), 1)
    expect(metricOf(cmp('at-retirement', twin(WORKING_META, out))), '[test setup] today’s sentence names one side').toBe(slots.cmpAtRetirementGone('New what-if', START + 1, 'steady'))
    const gone = cmp('at-retirement', { ...twin(WORKING_META, out), styleOnly: { kind: 'one', rule: 'Guardrails', side: 'New what-if' } })
    expect(metricOf(gone)).toBe(
      `${PAIR} A spending style changes nothing in a working year. Both ran out of money in one, ${START + 1}, in the steady market. The ring under New what-if on Probability shows the count with Guardrails.`,
    )
  })

  it('both sides run out in one year: the line, never "both run out" as a finding; the ran-out note still names both and the years counted', () => {
    const out = ranOutAt(RETIRED.rows, 6)
    const v = cmp('assets', { ...twin(RETIRED.meta, out), styleOnly: { kind: 'one', rule: 'Guardrails', side: 'New what-if' } })
    expect(metricOf(v)).toBe(`${HEAD} The ring under New what-if on Probability shows the count with Guardrails.`)
    expect(v.kind !== 'words' && v.notes).toContain(slots.analysisRanOut([{ name: 'new what-if', year: START + 6 }, { name: 'your plan', year: START + 6 }], 'steady', START + 6))
  })

  it('a comparison that does differ keeps its own sentence: the line never hides a real difference', () => {
    const more = RETIRED.rows.map((r) => ({ ...r, end: { ...r.end, taxable: r.end.taxable + 50_000 } }))
    const v = cmp('assets', { compared: side('compared', ready(RETIRED.rows)), alternative: side('alternative', ready(more)), styleOnly: BOTH })
    expect(metricOf(v)).toContain('has about $50,000 more than your plan, ')
    // And with one side there is no pair: your plan alone reads as it always does.
    const one = cmp('assets', { styleOnly: BOTH })
    expect(metricOf(one)).not.toContain('differ only')
  })

  it('the steady path’s rosy correction still joins the metric, after the line (insight 208: at the figure’s own level)', () => {
    const spine = buildSpineParams(DEV_SEEDS.retired)!
    const fan = simulate(spine, DEV_SEEDS.retired.seed!, { bandFan: true })
    if (fan.indeterminate || fan.infeasible || fan.distribution.bandFan === undefined) throw new Error('no fan')
    const last = RETIRED.rows.at(-1)!
    const own = endTotal(last)
    const byYear = fan.distribution.bandFan.byYear.map((y) => (y.yearsFromNow === last.t + 1 ? { ...y, p50: own - 100_000, cohortFraction: 0.8 } : y))
    const v = cmp('assets', {
      compared: { ...side('compared', ready(RETIRED.rows)), plan: true },
      alternative: side('alternative', ready(RETIRED.rows)),
      planFan: { answerKey: 'k1', byYear },
      styleOnly: BOTH,
    })
    expect(metricOf(v)).toBe(`${LINE} ${slots.cmpSteadyMiddle(START + last.t, formatDeltaDollar(own - 100_000), 'less')}`)
  })

  it('Retirement Details’ two comparisons, both routes: the metric is the line, never the two equal shares in a sentence nor "spend about the same"', () => {
    for (const [route, meta, pair] of [['all-retired', RETIRED.meta, { kind: 'unshown' }], ['working', WORKING_META, { kind: 'one', rule: 'Guardrails', side: 'New what-if' }]] as const) {
      const rows = route === 'working' ? withPay() : RETIRED.rows
      for (const chart of ['income-comparison', 'spending-comparison'] as const) {
        const plain = metricOf(rd(chart, twin(meta, rows)))
        expect(plain, `[test setup] ${route} ${chart}: today’s sentence`).not.toContain('differ only')
        const v = rd(chart, { ...twin(meta, rows), styleOnly: pair })
        expect(metricOf(v), `${route} ${chart}`).toBe(slots.analysisStyleOnly('New what-if', 'your plan', pair))
        expect(wordsOf(v), `${route} ${chart}`).not.toMatch(SAME)
        expect(wordsOf(v), `${route} ${chart}`).not.toContain(plain)
      }
    }
    // A side's own chart is no comparison: untouched.
    const own = rd('spending:alternative', { ...twin(), styleOnly: BOTH })
    expect(wordsOf(own)).not.toContain('differ only')
  })
})

/**
 * Gap 9's U9 (R23, D5): a what-if or Recommended side that holds a style is drawn with spending as entered (no table lane
 * carries a rule), and a pair that differs in a style AND another lever says the change of style shows no difference on
 * these charts, once for the pair. Your plan's own style is the shared lead's (A1). Hand-typed words.
 */
describe('R23 on the comparing tabs (gap 9’s U9)', () => {
  const G = { rule: 'Guardrails', recommended: false } as const
  const FC = { rule: 'Floor and Ceiling', recommended: false } as const
  const holding = (id: RunSide['id'], holds: RunSide['holds'], title?: string, plan = false): RunSide => ({ ...side(id, ready(RETIRED.rows), title), ...(holds !== undefined ? { holds } : {}), ...(plan ? { plan: true } : {}) })
  const notesOf = (o: Partial<AnalysisInput>, chart: ComparisonsChart = 'assets'): readonly string[] => {
    const v = comparisonsView({ ...input(o), chart })
    if (v.kind === 'words') throw new Error(v.words)
    return v.notes
  }
  const RING = 'New what-if’s charts use spending as entered, without Floor and Ceiling. Its ring on Probability shows the count with Floor and Ceiling.'

  it('a what-if side that holds a style says so with where its reading is; Recommended the same, then that B9 ranks without it; still working, no what-if reads one', () => {
    expect(notesOf({ alternative: holding('alternative', FC), compared: holding('compared', G, 'Your plan', true) })).toContain(RING)
    // Recommended beside your plan, which holds the rule Recommended takes (U11 round 1, D1): both sides' basis and
    // readings, never Recommended's line alone (it read your plan's lines as drawn with the rule). Either side.
    const BOTH_REC = 'Both sides’ charts use spending as entered, without Guardrails. Each side’s ring on Probability shows the count with Guardrails. B9 leaves the spending style out when it ranks strategies. With the style, a strategy could win just by forcing more cuts.'
    const REC_ALONE = 'Recommended’s charts use spending as entered, without Guardrails. Its ring on Probability shows the count with Guardrails. B9 leaves the spending style out when it ranks strategies. With the style, a strategy could win just by forcing more cuts.'
    for (const pair of [
      { alternative: holding('alternative', { rule: 'Guardrails', recommended: true }, 'Recommended'), compared: holding('compared', G, 'Your plan', true) },
      { alternative: holding('alternative', G, 'Your plan', true), compared: holding('compared', { rule: 'Guardrails', recommended: true }, 'Recommended') },
    ]) {
      const notes = notesOf(pair)
      expect(notes).toContain(BOTH_REC)
      expect(notes).not.toContain(REC_ALONE)
    }
    // Recommended's own line stays where your plan holds another rule (the line can name only one).
    expect(notesOf({ alternative: holding('alternative', { rule: 'Guardrails', recommended: true }, 'Recommended'), compared: holding('compared', FC, 'Your plan', true) })).toContain(REC_ALONE)
    // Your plan's side holds the same rule (U10's second read, C-W4): both sides' basis, and where each reading is, on
    // either route (S21: still working, each ring reads its own side's style too).
    for (const working of [false, true]) {
      expect(notesOf({ working, alternative: holding('alternative', G), compared: holding('compared', G, 'Your plan', true) })).toContain(
        'Both sides’ charts use spending as entered, without Guardrails. Each side’s ring on Probability shows the count with Guardrails.',
      )
      // Your plan with no style beside a what-if that holds one: the what-if's line alone.
      expect(notesOf({ working, alternative: holding('alternative', G), compared: holding('compared', undefined, 'Your plan', true) })).toContain(
        'New what-if’s charts use spending as entered, without Guardrails. Its ring on Probability shows the count with Guardrails.',
      )
    }
    // Where your plan's only date is the essentials' own, no ring reads a style (S20): the basis alone.
    expect(notesOf({ working: true, ringsReadStyle: false, alternative: holding('alternative', G), compared: holding('compared', undefined, 'Your plan', true) })).toContain(
      'New what-if’s charts use spending as entered, without Guardrails.',
    )
    const all = notesOf({ working: true, ringsReadStyle: false, alternative: holding('alternative', G), compared: holding('compared', G, 'Your plan', true) }).join(' ')
    expect(all).toContain('Both sides’ charts use spending as entered, without Guardrails.')
    expect(all).not.toContain('its ring')
  })

  it('your plan’s own side says nothing here beside a what-if (the pair’s lines do), and no style anywhere prints nothing new', () => {
    const plain = notesOf({ alternative: side('alternative', ready(RETIRED.rows)) })
    expect(notesOf({ alternative: side('alternative', ready(RETIRED.rows)), compared: holding('compared', G, 'Your plan', true) })).toEqual(plain)
    expect(plain.join(' ')).not.toMatch(/spending as entered/)
  })

  it('your plan shown ALONE, holding a style: each chart a rule can move says it is drawn without it, on both routes (U10’s small read, R-H3); a plan with no style prints what it printed', () => {
    // The one chart it sits under (the chair's R3b ruling), never "your plan's charts here".
    const LINE = 'This chart shows your plan with spending as entered, without Guardrails.'
    const FC_LINE = 'This chart shows your plan with spending as entered, without Floor and Ceiling.'
    const routes = [
      { name: 'all retired', meta: RETIRED.meta, rows: RETIRED.rows, working: false },
      { name: 'still working', meta: WORKING_META, rows: withPay(), working: true },
    ] as const
    for (const r of routes) {
      for (const future of ['steady', 'rough'] as const) {
        const styled = (holds: RunSide['holds']): Partial<AnalysisInput> => ({
          future,
          working: r.working,
          compared: { ...side('compared', ready(r.rows, r.meta)), plan: true, ...(holds !== undefined ? { holds } : {}) },
        })
        const who = `${r.name} ${future}`
        const cmpNotes = (chart: ComparisonsChart, holds: RunSide['holds']): readonly string[] => {
          const v = comparisonsView({ ...input(styled(holds)), chart })
          return v.kind === 'words' ? [] : v.notes
        }
        const rdNotes = (chart: RetirementDetailsChart, holds: RunSide['holds']): readonly string[] => {
          const v = retirementDetailsView({ ...input(styled(holds)), chart })
          return v.kind === 'words' ? [] : v.notes
        }
        // The layout gives way for the line (the key-metric column at the wider share), only where it prints.
        const splitOf = (v: object): unknown => ('split' in v ? v.split : undefined)
        for (const chart of ['assets', 'tax'] as const) {
          expect(cmpNotes(chart, G), `${who} ${chart}`).toContain(LINE)
          // The only difference from a plan with no style is the line itself.
          expect(cmpNotes(chart, undefined), `${who} ${chart}, no style`).toEqual(cmpNotes(chart, G).filter((n) => n !== LINE))
          expect(splitOf(comparisonsView({ ...input(styled(G)), chart })), `${who} ${chart}: the wider column`).toBe('notes')
          expect(splitOf(comparisonsView({ ...input(styled(undefined)), chart })), `${who} ${chart}, no style: the layout as it was`).toBeUndefined()
        }
        expect(cmpNotes('assets', FC), `${who}: the plan's own rule named`).toContain(FC_LINE)
        for (const chart of ['income:compared', 'rate:compared', 'spending:compared'] as const) {
          expect(rdNotes(chart, G), `${who} ${chart}`).toContain(LINE)
          expect(rdNotes(chart, undefined), `${who} ${chart}, no style`).toEqual(rdNotes(chart, G).filter((n) => n !== LINE))
          expect(splitOf(retirementDetailsView({ ...input(styled(G)), chart })), `${who} ${chart}: the wider column`).toBe('notes')
          expect(splitOf(retirementDetailsView({ ...input(styled(undefined)), chart })), `${who} ${chart}, no style: the layout as it was`).toBeUndefined()
        }
        // A chart a rule cannot move says nothing of it: what the plan holds as retirement begins (or today), Savings.
        expect(cmpNotes('at-retirement', G).join(' '), `${who} at-retirement`).not.toMatch(/spending as entered/)
        expect(splitOf(comparisonsView({ ...input(styled(G)), chart: 'at-retirement' })), `${who} at-retirement: the layout as it was`).toBeUndefined()
        for (const chart of savingsMenu([{ id: 'compared', title: 'Your plan' }], r.working).map((m) => m.id)) {
          const v = savingsView({ ...input(styled(G)), chart, working: r.working })
          expect('notes' in v ? v.notes.join(' ') : '', `${who} ${chart}`).not.toMatch(/spending as entered/)
        }
        // The rule's own chart is the rule's reading: its notes (`ruleView`) take the future's notes with the line off.
        const plan = { id: 'compared', title: 'Your plan', mid: 'your plan', rows: r.rows, meta: r.meta, after: null, updating: false, answerKey: 'k1', plan: true, holds: G } as const
        expect(futureNotes(input(styled(G)), [plan], false, undefined, false).join(' '), `${who} rule chart`).not.toMatch(/spending as entered/)
      }
    }
    // No style anywhere: no line.
    expect(notesOf({}).join(' ')).not.toMatch(/spending as entered/)
  })

  it('Retirement Details’ run-out sentence carries its own scope on a side that holds a style, in both markets and both outcomes; with no style every word stays (the cold reads of 2026-12-16)', () => {
    const k = 8
    const cases = [
      { name: 'lasts', rows: RETIRED.rows, plain: (m: string) => `Your money lasts in the ${m} market.`, styled: (m: string) => `With spending as entered, your money lasts in the ${m} market.` },
      { name: 'runs out', rows: ranOutAt(RETIRED.rows, k), plain: (m: string) => `In the ${m} market the money ran out in ${START + k}, at `, styled: (m: string) => `In the ${m} market, with spending as entered, the money ran out in ${START + k}, at ` },
    ]
    expect(RETIRED.rows.at(-1)!.ranOut, '[test setup] the retired run lasts').toBe(false)
    for (const future of ['steady', 'rough'] as const)
      for (const c of cases)
        for (const chart of ['income:compared', 'rate:compared', 'spending:compared'] as const) {
          const metrics = (holds: RunSide['holds']): readonly string[] => {
            const v = retirementDetailsView({ ...input({ future, compared: { ...side('compared', ready(c.rows)), plan: true, ...(holds !== undefined ? { holds } : {}) } }), chart })
            return v.kind === 'years' ? v.metrics : []
          }
          const who = `${future} ${c.name} ${chart}`
          const [plain, styled] = [metrics(undefined), metrics(G)]
          expect(plain[1], who).toMatch(new RegExp(`^${c.plain(future)}`))
          expect(styled[1]?.startsWith(c.styled(future)), `${who}: ${styled[1]}`).toBe(true)
          // Nothing else moves: the figure before it, and the sentence past its scope.
          expect(styled[0], who).toBe(plain[0])
          expect(styled[1]!.slice(c.styled(future).length), who).toBe(plain[1]!.slice(c.plain(future).length))
          expect(plain.join(' '), who).not.toContain('spending as entered')
        }
    // The comparisons' note, where the side that ran out holds one; a side that ran out with none keeps its words.
    const note = (altHolds: RunSide['holds'], chart: RetirementDetailsChart = 'spending-comparison') => {
      const v = retirementDetailsView({ ...input({ alternative: { ...side('alternative', ready(ranOutAt(RETIRED.rows, k))), ...(altHolds !== undefined ? { holds: altHolds } : {}) }, compared: holding('compared', G, 'Your plan', true) }), chart })
      return v.kind === 'words' ? v.words : v.notes.find((n) => n.includes('the money ran out'))!
    }
    const tail = `the money ran out in ${START + k} on new what-if. The figures here count the years through ${START + k - 1}, the last year before either ran out.`
    for (const chart of ['spending-comparison', 'income-comparison'] as const) {
      expect(note(FC, chart), chart).toBe(`In the steady market, with spending as entered, ${tail}`)
      expect(note(undefined, chart), chart).toBe(`In the steady market ${tail}`)
    }
    // Words in a chart's place (out before any retired year).
    const gone = retirementDetailsView({ ...input({ compared: { ...side('compared', ready(ranOutAt(RETIRED.rows, 0))), plan: true, holds: G } }), chart: 'income:compared' })
    expect(gone.kind === 'words' && gone.words.startsWith(`In the steady market, with spending as entered, the money ran out in ${START} on your plan. This chart shows the years with no one working, until the money runs out. Here there are none. `)).toBe(true)
  })

  it('a plan dated only on the essentials (the track `floor`): every run of it is said on the essentials alone, never “with spending as entered”, which such a plan can run out on years sooner', () => {
    const k = 8
    const FLOOR: TableMeta = { ...RETIRED.meta, track: 'floor' }
    // Your plan's only date is the essentials' own here, so no ring reads a style (S20).
    const plan = (rows: readonly LedgerYearRow[], holds: RunSide['holds']): Partial<AnalysisInput> => ({ working: true, ringsReadStyle: false, compared: { ...side('compared', ready(rows, FLOOR)), plan: true, ...(holds !== undefined ? { holds } : {}) } })
    const said = (v: object): string => JSON.stringify(v)
    const ON = 'on the essentials alone'
    const MERGED = 'This chart shows your plan without Guardrails, on the essentials alone once you stop working. Your answer’s date uses them too.'
    for (const chart of ['income:compared', 'rate:compared', 'spending:compared'] as const) {
      const lasts = retirementDetailsView({ ...input({ ...plan(RETIRED.rows, G), future: 'rough' }), chart })
      const out = retirementDetailsView({ ...input(plan(ranOutAt(RETIRED.rows, k), G)), chart })
      if (lasts.kind !== 'years' || out.kind !== 'years') throw new Error(chart)
      expect(lasts.metrics[1], chart).toBe('On the essentials alone, your money lasts in the rough market.')
      expect(out.metrics[1]!.startsWith(`In the steady market, ${ON}, the money ran out in ${START + k}, at `), out.metrics[1]).toBe(true)
      // The style line says what the figures count once work stops, and no second note says the essentials (W35).
      expect(lasts.notes, chart).toContain(MERGED)
      expect(lasts.notes.filter((n) => n.includes('the essentials')), chart).toEqual([MERGED])
      for (const v of [lasts, out]) expect(said(v), chart).not.toContain('spending as entered')
      // With no style its sentence carries no scope, as before.
      const bare = retirementDetailsView({ ...input({ ...plan(RETIRED.rows, undefined), future: 'rough' }), chart })
      expect(bare.kind === 'years' && bare.metrics[1]).toBe('Your money lasts in the rough market.')
    }
    const gone = retirementDetailsView({ ...input(plan(ranOutAt(RETIRED.rows, 0), G)), chart: 'income:compared' })
    expect(gone.kind === 'words' && gone.words.startsWith(`In the steady market, ${ON}, the money ran out in ${START} on your plan`)).toBe(true)
    expect(comparisonsView({ ...input(plan(RETIRED.rows, G)), chart: 'assets' })).toMatchObject({ notes: expect.arrayContaining([MERGED]) })
    // Two sides, both on that track: the what-if's line, both sides' line, the style-and-other lead, KTD16's line, the run-out note.
    const two = (alt: RunSide['holds'], x: Partial<AnalysisInput> = {}, rows = RETIRED.rows): Partial<AnalysisInput> => ({
      ...plan(RETIRED.rows, G),
      alternative: { ...side('alternative', ready(rows, FLOOR)), ...(alt !== undefined ? { holds: alt } : {}) },
      ...x,
    })
    expect(notesOf(two(FC))).toContain(`New what-if’s charts use the essentials alone, without Floor and Ceiling.`)
    expect(notesOf(two(G)).some((n) => n.startsWith(`Both sides’ charts use the essentials alone, without Guardrails.`))).toBe(true)
    const lead = comparisonsView({ ...input(two(FC, { styleAndOther: true })), chart: 'assets' })
    expect('lead' in lead && lead.lead).toBe(`New what-if and your plan also differ in how spending reacts to the markets. These charts show both ${ON}. They leave that change out.`)
    const even = comparisonsView({ ...input(two(FC, { styleOnly: { kind: 'unshown' } })), chart: 'assets' })
    expect('metric' in even && even.metric).toContain(`These charts show both ${ON}, so they look the same.`)
    const ended = retirementDetailsView({ ...input(two(FC, {}, ranOutAt(RETIRED.rows, k))), chart: 'spending-comparison' })
    expect('notes' in ended && ended.notes.some((n) => n.startsWith(`In the steady market, ${ON}, the money ran out in ${START + k} on new what-if`))).toBe(true)
    for (const v of [lead, even, ended]) expect(said(v)).not.toContain('spending as entered')
  })

  it('two sides on two tracks: each is named with its own', () => {
    const FLOOR: TableMeta = { ...RETIRED.meta, track: 'floor' }
    const k = 8
    const o = (alt: RunSide['holds'], rows = RETIRED.rows): Partial<AnalysisInput> => ({ alternative: { ...side('alternative', ready(rows, FLOOR)), ...(alt !== undefined ? { holds: alt } : {}) }, compared: { ...side('compared', ready(rows)), plan: true, holds: G } })
    expect(notesOf(o(G)).some((n) => n.startsWith('Both sides’ charts leave out Guardrails: new what-if on the essentials alone and your plan with spending as entered.'))).toBe(true)
    const pair = comparisonsView({ ...input({ ...o(FC), styleAndOther: true }), chart: 'assets' })
    expect('lead' in pair && pair.lead).toContain('These charts show new what-if on the essentials alone and your plan with spending as entered. They leave that change out.')
    const ended = retirementDetailsView({ ...input(o(FC, ranOutAt(RETIRED.rows, k))), chart: 'spending-comparison' })
    expect('notes' in ended && ended.notes.some((n) => n.startsWith(`In the steady market the money ran out in ${START + k} on new what-if (on the essentials alone). It ran out the same year on your plan (with spending as entered)`))).toBe(true)
  })

  it('a pair that differs in a style and another lever: one line for the pair, where each reading is, by route, FIRST in the column (measured ruling 3’s C part)', () => {
    const o = (x: Partial<AnalysisInput>): Partial<AnalysisInput> => ({ styleAndOther: true, alternative: holding('alternative', FC), compared: holding('compared', G, 'Your plan', true), ...x })
    // The line is the view's lead, drawn before the metric (`AnalysisRunsFrame`), never among the notes after it.
    const leadOf = (x: Partial<AnalysisInput>, chart: ComparisonsChart = 'assets'): string | undefined => {
      const v = comparisonsView({ ...input(o(x)), chart })
      return v.kind === 'pair' ? v.lead : undefined
    }
    const HEAD = 'New what-if and your plan also differ in how spending reacts to the markets. These charts show both with spending as entered. They leave that change out.'
    expect(leadOf({})).toBe(`${HEAD} Each side’s ring on Probability shows the count with its style.`)
    expect(leadOf({}, 'tax'), 'the tax chart too').toBe(`${HEAD} Each side’s ring on Probability shows the count with its style.`)
    expect(notesOf(o({})).join(' '), 'never among the notes as well').not.toContain(HEAD)
    expect(notesOf(o({}))).not.toContain(RING)
    // Recommended, whose copy holds your plan's style, beside a kept what-if on another one: each side is read with its own.
    expect(leadOf({ alternative: holding('alternative', { rule: 'Guardrails', recommended: true }, 'Recommended'), compared: { ...holding('compared', FC, 'Retire at 62'), mid: 'Retire at 62' } })).toBe(
      'Recommended and Retire at 62 also differ in how spending reacts to the markets. These charts show both with spending as entered. They leave that change out. Each side’s ring on Probability shows the count with its style.',
    )
    expect(leadOf({ alternative: holding('alternative', undefined) })).toBe(`${HEAD} The ring under Your plan on Probability shows the count with Guardrails.`)
    // Still working, the same (S21); and where no ring reads a style (the essentials' own date, S20), the head alone.
    expect(leadOf({ working: true })).toBe(`${HEAD} Each side’s ring on Probability shows the count with its style.`)
    expect(leadOf({ working: true, alternative: holding('alternative', undefined) })).toBe(`${HEAD} The ring under Your plan on Probability shows the count with Guardrails.`)
    expect(leadOf({ working: true, ringsReadStyle: false })).toBe(HEAD)
    expect(leadOf({ styleAndOther: false }), 'no pair, no lead').toBeUndefined()
    // Retirement Details' comparisons carry it as their lead as well.
    const rdv = retirementDetailsView({ ...input(o({})), chart: 'spending-comparison' })
    expect(rdv.kind === 'grouped' ? rdv.lead : undefined).toBe(`${HEAD} Each side’s ring on Probability shows the count with its style.`)
  })

  it('a two-sided chart on a style-only pair prints nothing here (KTD16’s line takes the metric); the chart of what each begins with prints nothing either way', () => {
    const styleOnly = { styleOnly: { kind: 'both' } as const, alternative: holding('alternative', FC), compared: holding('compared', G, 'Your plan', true) }
    expect(notesOf(styleOnly).join(' ')).not.toMatch(/charts use spending as entered/)
    expect(notesOf({ alternative: holding('alternative', FC), compared: holding('compared', G, 'Your plan', true) }, 'at-retirement').join(' ')).not.toMatch(/spending as entered/)
  })

  it('the shell’s mapping carries what each side’s bundle holds (`analysisSides`)', () => {
    const rows = ready(RETIRED.rows)
    const s = analysisSides({
      rightPick: 'plan',
      rightTitle: 'Your plan',
      rightRows: rows,
      leftPick: 'new',
      leftTitle: 'New what-if',
      leftEmpty: false,
      leftRows: rows,
      planRows: rows,
      planTitle: 'Your plan',
      planHolds: G,
      leftHolds: FC,
    })
    expect(s.compared.holds).toEqual(G)
    expect(s.alternative?.holds).toEqual(FC)
  })
})

/**
 * A plan that holds a spending style: the assets chart's bold sentence opens on how its lines spend, before its first
 * dollar or year, and its run-out share gives the count with the style beside the one without it, or, the style not worked
 * out, says it is the count without it (Q6 and S16 in docs/decisions/spending-rule-council-headline.md). Every sentence typed by hand but the run's own figures.
 */
describe('Comparisons’ invested assets on a plan that holds a spending style', () => {
  const G = { rule: 'Guardrails', recommended: false } as const
  const LAST = RETIRED.rows.at(-1)!
  const YEAR = START + LAST.t
  const HOLDS = `about $${formatDeltaDollar(endTotal(LAST))}`
  const plan = (meta: TableMeta = RETIRED.meta, rows: readonly LedgerYearRow[] = RETIRED.rows): RunSide => ({ ...side('compared', ready(rows, meta)), plan: true, holds: G })
  const whatIf = (holds: RunSide['holds'], rows: readonly LedgerYearRow[] = RETIRED.rows): RunSide => ({ ...side('alternative', ready(rows)), ...(holds !== undefined ? { holds } : {}) })
  const metric = (o: Partial<AnalysisInput>, chart: ComparisonsChart = 'assets'): string => {
    const v = comparisonsView({ ...input({ planRule: 'Guardrails', ...o }), chart })
    if (v.kind === 'words') throw new Error(v.words)
    return v.metric
  }
  /** A fan whose tenth has nothing left in the line's last year, over a run where 3 in 10 futures run out. */
  const fan: PlanFan = {
    answerKey: 'k1',
    byYear: [{ yearsFromNow: LAST.t + 1, p10: 0, p25: 200_000, p50: 5_000_000, p75: 6_000_000, p90: 7_000_000, cohortFraction: 0.8 }],
    depletionYears: Array.from({ length: 10 }, (_, i) => (i < 3 ? 20 : NEVER_DEPLETED)),
  }
  const SHARE = 'over the whole plan, about 30 of 100 futures run out of money.'

  it('your plan’s style read: the share with it beside the one without it, whatever stands beside your plan, and where nobody runs out without the style and someone does with it', () => {
    const low = `Of the futures with either of you living in ${YEAR}, at least 1 of 10 have nothing left invested.`
    // `budgetguardrails`' own figures: 174 of 2,000 run out with Guardrails.
    const read: PlanFan = { ...fan, styled: { rule: 'Guardrails', runOuts: 174, futures: 2000 } }
    const PAIR = 'Over the whole plan, about 9 of 100 futures run out of money with your Guardrails. Without it, about 30 of 100 do.'
    expect(metric({ compared: plan(), planFan: read }).endsWith(`${low} ${PAIR}`)).toBe(true)
    const more = RETIRED.rows.map((r) => ({ ...r, end: { ...r.end, taxable: r.end.taxable + 50_000 } }))
    expect(metric({ compared: plan(), alternative: whatIf(G, more), planFan: read }).endsWith(`${low} ${PAIR}`)).toBe(true)
    expect(metric({ compared: plan(), alternative: whatIf(undefined, more), styleAndOther: true, planFan: read }).endsWith(`${low} ${PAIR}`)).toBe(true)
    // `healthss` on Guardrails at an 8% start: no future runs out without it, 277 of 2,000 with it.
    const none = { ...fan, depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED] }
    expect(metric({ compared: plan(), planFan: { ...none, styled: { rule: 'Guardrails', runOuts: 277, futures: 2000 } } }).endsWith(
      `${low} Over the whole plan, about 14 of 100 futures run out of money with your Guardrails. Without it, fewer than 1 of 100 do.`,
    )).toBe(true)
    // Nobody runs out either way: no share, as with no style.
    expect(metric({ compared: plan(), planFan: { ...none, styled: { rule: 'Guardrails', runOuts: 0, futures: 2000 } } }).endsWith(low)).toBe(true)
    // Two shares that print alike are said once.
    expect(metric({ compared: plan(), planFan: { ...fan, styled: { rule: 'Guardrails', runOuts: 600, futures: 2000 } } }).endsWith(`${low} Over the whole plan, about 30 of 100 futures run out of money with your Guardrails or without it.`)).toBe(true)
  })

  it('your plan alone, all retired, its style not worked out: the basis, then the figure; the share says it is without the style', () => {
    const holds = `your plan holds ${HOLDS}, in the steady market. That is at Sam’s age 91 (${YEAR}, the chart’s last year).`
    const low = `Of the futures with either of you living in ${YEAR}, at least 1 of 10 have nothing left invested.`
    expect(metric({ compared: plan() })).toBe(`With spending as entered, ${holds}`)
    expect(metric({ compared: plan(), planFan: fan })).toBe(`With spending as entered, ${holds} ${low} Without Guardrails, ${SHARE}`)
    const out = metric({ compared: plan(RETIRED.meta, ranOutAt(RETIRED.rows, 12)) })
    expect(out.startsWith('With spending as entered, your plan ran out of money at ')).toBe(true)
    expect(out.endsWith(`in the steady market. The chart stops there. ${PLAN_RUNS_TO}.`)).toBe(true)
    // No style: the same sentences as they were.
    const bare = comparisonsView({ ...input({ compared: { ...side('compared', ready(RETIRED.rows)), plan: true }, planFan: fan }), chart: 'assets' })
    expect(bare.kind === 'pair' && bare.metric).toBe(`Y${holds.slice(1)} ${low} O${SHARE.slice(1)}`)
  })

  it('still working: the same, and on the essentials’ date the essentials alone', () => {
    expect(metric({ compared: plan(WORKING_META, withPay()), working: true }).startsWith('With spending as entered, your plan holds about $')).toBe(true)
    expect(metric({ compared: plan({ ...WORKING_META, track: 'floor' }, withPay()), working: true }).startsWith('On the essentials alone, your plan holds about $')).toBe(true)
  })

  it('still working, the plan’s style putting the answer’s date elsewhere: the bold figure names its stop year beside its basis (the U11 cold read, D2)', () => {
    // `dateguardrails`: the answer reads 2033 with Guardrails, and the chart's run stops in 2035, the date without them.
    const at2035: TableMeta = { ...WORKING_META, enteredStop: { kind: 'without', styleDatedElsewhere: true, style: 'guardrails' } }
    const year = at2035.stopYear!
    expect(metric({ compared: plan(at2035, withPay()), working: true }).startsWith(`These figures are with spending as entered and you stopping work in ${year}. Your plan holds about $`)).toBe(true)
    // The essentials' own date as entered, the style's date on the full budget: its own track, the same year.
    const floor: TableMeta = { ...at2035, track: 'floor', enteredStop: { kind: 'essentials', styleDatedElsewhere: true, style: 'guardrails' } }
    expect(metric({ compared: plan(floor, withPay()), working: true }).startsWith(`These figures are on the essentials alone, with you stopping work in ${year}. Your plan holds about $`)).toBe(true)
    // The year is the answer's own: no year (as before).
    expect(metric({ compared: plan(WORKING_META, withPay()), working: true })).not.toContain('you stopping work in')
    // A what-if on the same entered year: both sides stop there, said once at the head.
    const more = withPay().map((r) => ({ ...r, end: { ...r.end, taxable: r.end.taxable + 50_000 } }))
    expect(metric({ compared: plan(at2035, withPay()), alternative: { ...side('alternative', ready(more, at2035)), holds: G }, working: true }).startsWith(`These figures are with spending as entered and you stopping work in ${year}. New what-if has `)).toBe(true)
  })

  it('beside a what-if: said first where only a line under the chart says it; where the pair’s lead or its style-only line comes first, nothing is added', () => {
    const more = RETIRED.rows.map((r) => ({ ...r, end: { ...r.end, taxable: r.end.taxable + 50_000 } }))
    const both = metric({ compared: plan(), alternative: whatIf(G, more), planFan: fan })
    expect(both.startsWith('With spending as entered, new what-if has about $50,000 more than your plan, in the steady market. That is at Sam’s age 91 ')).toBe(true)
    expect(both.endsWith(` Without Guardrails, ${SHARE}`)).toBe(true)
    // Recommended keeps its capital: "recommended has" reads as a verb.
    const recommended: RunSide = { ...whatIf({ rule: 'Guardrails', recommended: true }, more), title: 'Recommended', mid: 'recommended' }
    expect(metric({ compared: plan(), alternative: recommended }).startsWith('With spending as entered, Recommended has about $50,000 more than your plan, ')).toBe(true)
    const bothOut = metric({ compared: plan(RETIRED.meta, ranOutAt(RETIRED.rows, 12)), alternative: whatIf(G, ranOutAt(RETIRED.rows, 12)) })
    expect(bothOut.startsWith('With spending as entered, new what-if and your plan both ran out of money at ')).toBe(true)
    // The lead stands over the sentence and says it for both lines.
    const lead = comparisonsView({ ...input({ planRule: 'Guardrails', compared: plan(), alternative: whatIf(undefined, more), styleAndOther: true, planFan: fan }), chart: 'assets' })
    if (lead.kind !== 'pair') throw new Error(lead.kind)
    expect(lead.lead).toContain('These charts show both with spending as entered')
    expect(lead.metric.startsWith('New what-if has about $50,000 more than your plan, ')).toBe(true)
    expect(lead.metric.endsWith(` O${SHARE.slice(1)}`)).toBe(true)
    // The style-only line is the sentence, and says it itself, once.
    expect(metric({ compared: plan(), alternative: whatIf(undefined), styleOnly: { kind: 'unshown' } })).toBe(
      'New what-if and your plan differ only in how spending reacts to the markets. These charts show both with spending as entered, so they look the same.',
    )
  })

  it('the other two charts keep their sentences', () => {
    for (const chart of ['tax', 'at-retirement'] as const) expect(metric({ compared: plan() }, chart), chart).not.toMatch(/spending as entered|Guardrails/)
  })

  it('a plan with no style beside a what-if that tries one prints what it printed', () => {
    const v = comparisonsView({ ...input({ compared: { ...side('compared', ready(RETIRED.rows)), plan: true }, alternative: whatIf(G) }), chart: 'assets' })
    expect(v.kind === 'pair' && v.metric.startsWith('New what-if and your plan hold about the same savings')).toBe(true)
  })
})

/** Prices against 2026, worked here from the sources and never from the module: 2.41% a year to 2035, then 2.4%. */
const PRICES: readonly number[] = Array.from({ length: 61 }, (_, k) => 1.0241 ** Math.min(k, 9) * 1.024 ** Math.max(0, k - 9))

describe('future dollars on Savings and Retirement Details', () => {
  const WORDS = 'The chart is in future dollars. The figures in the words are in today’s dollars.'
  const workingInput = (): AnalysisInput => input({ compared: side('compared', ready(withPay(), WORKING_META)) })
  const sav = (chart: SavingsChart, o: AnalysisInput) => savingsView({ ...o, chart, working: true })
  const rd = (chart: RetirementDetailsChart, o: AnalysisInput) => retirementDetailsView({ ...o, chart })
  /** A view with its own formatters left out: each compose makes them anew. */
  const said = (v: object): unknown => JSON.parse(JSON.stringify(v))
  type Years = { readonly sources: readonly { readonly id: string; readonly points: readonly { readonly year: number; readonly value: number }[] }[]; readonly ticks: readonly { readonly value: number }[] }
  /** Every drawn point is today's times its own year's prices, and the axis covers the tallest column. */
  const expectRaised = (on: Years, off: Years) => {
    expect(on.sources.map((s) => s.id)).toEqual(off.sources.map((s) => s.id))
    const heights = new Map<number, number>()
    on.sources.forEach((s, i) =>
      s.points.forEach((p, k) => {
        const was = off.sources[i]!.points[k]!
        expect(p.year).toBe(was.year)
        expect(p.value).toBeCloseTo(was.value * PRICES[p.year - 2026]!, 4)
        if (p.value > 0) heights.set(p.year, (heights.get(p.year) ?? 0) + p.value)
      }),
    )
    expect(on.ticks.at(-1)!.value).toBeGreaterThanOrEqual(Math.max(...heights.values()) - 1e-6)
  }

  it('the rows handed back are the very rows, and Comparisons is handed the input as it was', () => {
    const o = workingInput()
    const was = o.compared.rows
    const up = raisedAnalysis(o, false)
    expect(o.compared.rows).toBe(was)
    const back = todaysAnalysis(up).compared.rows
    if (back.kind !== 'ready' || was.kind !== 'ready') throw new Error(back.kind)
    expect([back.rows === was.rows, back.meta === was.meta]).toEqual([true, true])
    expect(raisedAnalysis(up, false).compared.rows).toBe(up.compared.rows)
  })

  it('Savings: each yearly dollar chart is drawn in its years’ dollars under the same words; the first year and the share of pay stand still', () => {
    const o = workingInput()
    const up = raisedAnalysis(o, false)
    for (const chart of ['per-year:compared', 'growth:compared', 'left-over:compared'] as const) {
      const [off, on] = [sav(chart, o), sav(chart, up)]
      if (off.kind !== 'years' || on.kind !== 'years') throw new Error(`${chart}: ${on.kind}`)
      expectRaised(on, off)
      expect(on.metrics, chart).toEqual(off.metrics)
      expect(on.dollars).toBe(WORDS)
      expect(off.dollars).toBeUndefined()
      // 2028 is the last working year: two years of prices, so $100 there is about $95 today.
      const added = on.notes.filter((n) => !off.notes.includes(n))
      expect(added.slice(0, 2)).toEqual(['In 2028, $100 is about $95 in today’s dollars.', 'These figures rise with prices, about 2.4% a year. A bigger figure here is not a better plan.'])
      expect(added.includes(copy.futureGrowthOnlyLow)).toBe(chart === 'growth:compared')
      if (chart === 'growth:compared') expect(on.notes.join(' ')).toContain('Growth here is only what beats inflation')
    }
    for (const chart of ['this-year:compared', 'share:compared'] as const) expect(said(sav(chart, up)), chart).toEqual(said(sav(chart, o)))
  })

  it('Retirement Details: income and spending are drawn in their years’ dollars under the same words; the rate and the rings stand still, and the bars that add up years say so', () => {
    const o = input({ alternative: side('alternative', ready(RETIRED.rows.map((r) => ({ ...r, taxPaid: r.taxPaid + 500 })))) })
    const up = raisedAnalysis(o, true)
    for (const chart of ['income:compared', 'spending:compared', 'spending:alternative'] as const) {
      const [off, on] = [rd(chart, o), rd(chart, up)]
      if (off.kind !== 'years' || on.kind !== 'years') throw new Error(`${chart}: ${on.kind}`)
      expectRaised(on, off)
      expect(on.metrics, chart).toEqual(off.metrics)
      expect(on.notes.includes(copy.futureIncomeLow)).toBe(chart === 'income:compared')
      // The income chart's words hold a share and no dollar figure, so nothing says which dollars they are in.
      expect(on.dollars).toBe(chart === 'income:compared' ? undefined : WORDS)
      if (chart !== 'income:compared') {
        const note = on.notes.find((n) => n.startsWith('Spending is what you entered'))!
        expect(note.startsWith('Spending is what you entered, in future dollars. ')).toBe(true)
      }
    }
    for (const chart of ['rate:compared', 'income-comparison'] as const) expect(said(rd(chart, up)), chart).toEqual(said(rd(chart, o)))
    const [off, on] = [rd('spending-comparison', o), rd('spending-comparison', up)]
    if (off.kind !== 'grouped' || on.kind !== 'grouped') throw new Error(on.kind)
    expect(said(on)).toEqual(said({ ...off, notes: ['This chart adds up years, so it stays in today’s dollars.', ...off.notes] }))
  })

  it('income past a run-out: the later years turn with the rows, and the largest shortage and its year are today’s', () => {
    const k = 6
    const rows = ranOutAt(RETIRED.rows, k)
    const need = { spendingAsked: 60_000, loanOwed: 0, loanPaid: 0, unpaidBills: 0, incomeLeft: 0, alive: [true, true] as readonly boolean[] }
    const later = (t: number, shortBy: number): LedgerYearAfterRunOut => ({ kind: 'retired', t, ...need, spendingPaid: 60_000 - shortBy, shortBy, socialSecurity: 24_000, otherIncomeByPerson: [{ gross: 0, taxable: 0 }, { gross: 0, taxable: 0 }], taxBilled: 0, premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 }, careCost: 0 })
    // $36,000 short in 2033 and $35,000 in 2035: raised, 2035 is the taller, and the words still name 2033.
    const after: LedgerAfterRunOut = { years: [{ kind: 'run-out', t: k, ...need, spendingPaid: 48_000, shortBy: 12_000, hsaLeft: 0 }, later(7, 36_000), later(8, 30_000), later(9, 35_000)] }
    const o = input({ compared: side('compared', { ...ready(rows), after } as RunRows) })
    const [off, on] = [rd('income:compared', o), rd('income:compared', raisedAnalysis(o, false))]
    if (off.kind !== 'years' || on.kind !== 'years') throw new Error(on.kind)
    expectRaised(on, off)
    const short = on.sources.find((s) => s.id === 'shortage')!.points
    expect(short.at(-1)!.value).toBeGreaterThan(short[1]!.value)
    expect(off.metrics.at(-1)).toMatch(/At its largest it is about \$36,000, in 2033\.$/)
    expect(on.metrics.at(-1)).toMatch(/In today’s dollars, it is largest in 2033: about \$36,000\.$/)
    expect(on.metrics.slice(0, -1)).toEqual(off.metrics.slice(0, -1))
    expect([on.ranOut, on.runsOnTo, on.dollars]).toEqual([off.ranOut, off.runsOnTo, WORDS])
  })

  it('money still shut at a run-out: a chart that does not turn says its dollar figure is today’s', () => {
    const rows = ranOutAt(RETIRED.rows, 8).map((r) => (r.ranOut ? { ...r, heldAtRunOut: 40_000 } : r))
    const o = input({ compared: side('compared', ready(rows)) })
    const [off, on] = [rd('rate:compared', o), rd('rate:compared', raisedAnalysis(o, false))]
    if (off.kind !== 'years' || on.kind !== 'years') throw new Error(on.kind)
    expect(off.metrics.join(' ')).toContain('$40,000')
    expect(said(on)).toEqual(said({ ...off, notes: ['The dollar figures here are in today’s dollars.', ...off.notes] }))
  })
})
