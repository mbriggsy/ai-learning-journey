import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import type { DateSearchOutcome } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy } from '../../../copy'
import { tableRunFor } from '../../../workbench/tableRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import { form1040View, type FormLine } from '../form1040View'
import { taxEstimateView } from '../taxEstimateView'

/** The 1040 on real seed rows: the form's own arithmetic, line against line, and the Estimate tab's total at its foot. */
function rowsOf(draft: ScenarioDraft, offsetYears?: number): Extract<RunRows, { kind: 'ready' }> {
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
const formOf = (plan: RunRows, year: number | null = null) => {
  const v = form1040View({ year, plan, stateClause: null })
  if (v.kind !== 'form') throw new Error(v.words)
  return v
}
const usd = (s: string | null): number => (s === null ? 0 : Number(s.replace(/[$,]/g, '')))
const linesOf = (plan: RunRows, year: number | null = null) => {
  const all = formOf(plan, year).sections.flatMap((s) => s.lines)
  const of = (no: string): FormLine => all.find((l) => l.line === no)!
  return { all, of, n: (no: string) => usd(of(no).amount) }
}

describe('form1040View', () => {
  it('every year of five plans: the form adds up line by line, to the engine’s own tax, and its foot is the Estimate tab’s total', () => {
    const plans = [rowsOf(DEV_SEEDS.healthnc), rowsOf(DEV_SEEDS.homesale), rowsOf(DEV_SEEDS.inherited), rowsOf(DEV_SEEDS.failing), rowsOf(DEV_SEEDS.tablewidest, 4)]
    for (const plan of plans)
      for (const r of plan.rows) {
        const year = plan.meta.startCalendarYear + r.t
        const { all, n } = linesOf(plan, year)
        const p = r.taxParts!
        expect(n('9'), `${year} line 9`).toBe(n('1a') + n('2b, 3b') + n('4b, 5b') + n('6b') + n('7a') + n('8'))
        expect(Math.abs(n('11a') - p.agi), `${year} AGI`).toBeLessThan(5)
        expect(n('14')).toBe(n('12e') + n('13a'))
        expect(n('15')).toBe(Math.max(0, n('11a') - n('14')))
        expect(n('24a')).toBe(n('16') + n('23'))
        expect(Math.abs(n('24a') - (p.ordinaryTax + p.gainsTax + p.surtax + p.additionalMedicare)), `${year} line 24a`).toBeLessThan(3)
        const e = taxEstimateView({ chart: 'rate', year, plan, timeAxis: 'ages', stateClause: null })
        if (e.kind !== 'chart') throw new Error(e.words)
        expect(all.at(-1)!.amount, `${year}: the two tabs end on one total`).toBe(e.total.amount)
        expect(e.income).toContain(all.find((l) => l.line === '9')!.amount)
      }
  })

  it('a high-paid working couple: the 0.9% Medicare tax and the surtax sit on line 23, and only the rest of payroll tax is off the form', () => {
    const plan = rowsOf(DEV_SEEDS.tablewidest, 4)
    const r = plan.rows[0]!
    const { all, n } = linesOf(plan)
    expect(n('23')).toBeGreaterThanOrEqual(1_800)
    expect(usd(all.find((l) => l.label === copy.form1040AdditionalMedicare)!.amount)).toBe(1_800)
    expect(usd(all.find((l) => l.label === copy.form1040Payroll)!.amount)).toBe(Math.round(r.workingYear!.payrollTax) - 1_800)
  })

  it('a couple over 65 in 2026: the standard deduction and the senior bonus on their own lines, by the form', () => {
    const plan = rowsOf(DEV_SEEDS.retired) // 66 and 65: $32,200 + 2 × $1,650, and up to $6,000 each on Schedule 1-A
    const { n } = linesOf(plan)
    expect(n('12e')).toBe(35_500)
    expect(n('13a')).toBe(12_000)
    expect(linesOf(plan, 2029).n('13a'), 'the bonus ends after 2028').toBe(0)
  })

  it('a line B9 can’t fill is blank with its reason, never $0', () => {
    const { all } = linesOf(rowsOf(DEV_SEEDS.retired))
    const blanks = all.filter((l) => l.amount === null)
    expect(blanks.map((l) => l.line)).toEqual(['10', '12f', '13b', '17', '19, 20'])
    for (const b of blanks) expect((b.why ?? '').length, b.line).toBeGreaterThan(0)
  })

  it('line 8 says only what the household has: a pension’s real line, or the investment income entered', () => {
    const plan = rowsOf(DEV_SEEDS.tablewidest, 4)
    expect(linesOf(plan).of('8').why).toBe(copy.form1040AdditionalWhy)
    const r = plan.rows[0]!
    const entered = { ...r, otherIncomeByPerson: [], taxParts: { ...r.taxParts!, enteredInvestment: 10_000 } }
    expect(linesOf({ ...plan, rows: [entered] }).of('8').why).toBe(copy.form1040EnteredWhy)
  })
})
