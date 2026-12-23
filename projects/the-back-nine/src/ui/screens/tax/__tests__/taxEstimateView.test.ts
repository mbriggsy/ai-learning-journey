import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import type { DateSearchOutcome, LedgerYearRow } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { tableRunFor } from '../../../workbench/tableRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import { taxEstimateView, type TaxEstimateInput, type TaxEstimateView } from '../taxEstimateView'

/** Tax → Tax Estimate's composer on real seed rows, through the page's own request (as `calibrationView.test.ts`). */
type Ready = Extract<RunRows, { kind: 'ready' }>
type Drawn = Extract<TaxEstimateView, { kind: 'chart' }>

function rowsOf(draft: ScenarioDraft, offsetYears?: number): Ready {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('no steady run')
  const { params, seed, options } = run.views.steady.request
  const res = simulate(params, seed, options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { kind: 'ready', rows, meta: run.meta, updating: false, answerKey: 'k' }
}

const viewOf = (plan: RunRows, over: Partial<TaxEstimateInput> = {}): Drawn => {
  const v = taxEstimateView({ chart: 'rate', year: null, plan, timeAxis: 'ages', stateClause: null, ...over })
  if (v.kind !== 'chart') throw new Error(`no chart: ${v.words}`)
  return v
}
const usd = (s: string): number => Number(s.replace(/[$,]/g, ''))
const working = rowsOf(DEV_SEEDS.datenc, 4)
const retired = rowsOf(DEV_SEEDS.healthnc)

describe('taxEstimateView', () => {
  it('a working year: the whole household’s taxes, each kind printed, adding up by hand to what the run charged', () => {
    const v = viewOf(working)
    const first = working.rows[0]!
    expect(first.workingYear).toBeDefined()
    expect(v.parts.map((p) => p.id)).toEqual(expect.arrayContaining(['federal', 'state', 'payroll']))
    expect(v.parts.reduce((s, p) => s + usd(p.amount), 0)).toBe(usd(v.total.amount))
    const charged = first.taxPaid + first.workingYear!.taxOnOutsideIncome + first.workingYear!.payrollTax
    expect(Math.abs(usd(v.total.amount) - charged)).toBeLessThan(4) // each part rounds to the dollar
    expect(v.sources.map((s) => s.id)).toEqual(['federal', 'state', 'payroll'])
    // The chart's stack at that year is the total over the income, the figure the page prints.
    const stack = v.sources.reduce((s, src) => s + src.points[0]!.value, 0)
    expect(stack).toBeCloseTo((charged / first.taxParts!.agi) * 100, 1)
  })

  it('every year: the income in each bracket, taxed at its printed rate, is the tax the engine charged', () => {
    for (const plan of [working, retired])
      for (const r of plan.rows.filter((x) => !x.ranOut)) {
        const v = viewOf(plan, { year: plan.meta.startCalendarYear + r.t })
        const tax = (rows: Drawn['brackets']) => rows.reduce((s, b) => s + (b.inside === null ? 0 : usd(b.inside) * (Number(b.rate.replace('%', '')) / 100)), 0)
        expect(Math.abs(tax(v.brackets) - r.taxParts!.ordinaryTax), `ordinary t=${r.t}`).toBeLessThan(2)
        expect(Math.abs(tax(v.gainBrackets) - r.taxParts!.gainsTax), `gains t=${r.t}`).toBeLessThan(1)
        expect(v.brackets.filter((b) => b.top).length).toBeLessThanOrEqual(1)
      }
  })

  it('the bracket charts read the same tops the tables mark', () => {
    const chart = viewOf(retired, { chart: 'bracket' }).sources[0]!.points
    for (const [i, r] of retired.rows.filter((x) => !x.ranOut).entries()) {
      const v = viewOf(retired, { year: retired.meta.startCalendarYear + r.t })
      expect(chart[i]!.value, `t=${r.t}`).toBeCloseTo(Number((v.brackets.find((b) => b.top)?.rate ?? '0').replace('%', '')), 9)
    }
  })

  it('no working year: no payroll part; no priced state: no state part, and the page’s state line says so', () => {
    const v = viewOf(rowsOf(DEV_SEEDS.health), { stateClause: copy.verdictStateUnpricedNote })
    expect(v.parts.map((p) => p.id)).not.toContain('payroll')
    expect(v.parts.map((p) => p.id)).not.toContain('state')
    expect(v.notes).toContain(copy.verdictStateUnpricedNote)
  })

  it('a year with no income for tax has no share, never a 0% rate', () => {
    const r = retired.rows[0]!
    const none: LedgerYearRow = { ...r, taxParts: { ...r.taxParts!, agi: 0, ordinaryTaxable: 0, gainTaxable: 0, ordinaryTax: 0, gainsTax: 0, stateTax: 0, surtax: 0 } }
    const v = viewOf({ ...retired, rows: [none, ...retired.rows.slice(1)] })
    expect(v.total).toEqual({ amount: '$0', share: null })
    expect(v.bracketWords).toBe(slots.taxEstimateNoBracket(2026))
  })

  it('a plan that runs out: a band, no column, that year still on the slider, and the page says where the years stop', () => {
    const plan = rowsOf(DEV_SEEDS.failing)
    const one = viewOf(plan)
    expect(one.sources, 'the one year ran out: nothing to chart').toEqual([])
    expect(one.yearNotes).toContain(copy.taxYearRanOutPart)
    const grown = rowsOf({ ...DEV_SEEDS.failing, enteredAccounts: DEV_SEEDS.failing.enteredAccounts!.map((a) => ({ ...a, valueToday: a.valueToday! * 8 })) })
    return check(grown)
  })
  const check = (plan: Ready) => {
    const v = viewOf(plan)
    expect(plan.rows.length).toBeGreaterThan(2)
    const last = plan.meta.startCalendarYear + plan.rows.at(-1)!.t
    expect(v.ranOut?.year).toBe(last)
    expect(v.sources[0]!.points.some((p) => p.year === last)).toBe(false)
    expect(v.scrubber.years.at(-1)!.year).toBe(last)
    expect(v.notes).toContain(slots.taxYearRunsOut(last))
  }

  it('what a year leaves out is said in that year alone: Pennsylvania’s tax on pay, the 10% tax on an early draw', () => {
    const pa = rowsOf({ ...DEV_SEEDS.datenc, retirementState: 'PA' }, 4)
    const at = (r: LedgerYearRow) => viewOf(pa, { year: pa.meta.startCalendarYear + r.t }).yearNotes
    expect(at(pa.rows.find((r) => r.workingYear !== undefined)!)).toContain(copy.taxYearStateOnPay)
    expect(at(pa.rows.find((r) => r.workingYear === undefined)!)).not.toContain(copy.taxYearStateOnPay)
    const early: LedgerYearRow = { ...retired.rows[0]!, earlyPretaxDraw: true }
    expect(viewOf({ ...retired, rows: [early, ...retired.rows.slice(1)] }).yearNotes).toContain(copy.taxYearEarlyDraw)
  })

  it('years with no split are left off the slider, and the page says why', () => {
    const { taxParts: _t, ...bare } = working.rows[0]!
    const v = viewOf({ ...working, rows: [bare as LedgerYearRow, ...working.rows.slice(1)] })
    expect(v.year).toBe(2027)
    expect(v.notes).toContain(copy.taxYearSomeNoSplit)
    expect(taxEstimateView({ chart: 'rate', year: null, plan: { ...working, rows: [bare as LedgerYearRow] }, timeAxis: 'ages', stateClause: null })).toEqual({ kind: 'withheld', words: copy.taxYearNoSplit })
  })
})
