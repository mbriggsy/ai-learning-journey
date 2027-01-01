import { describe, expect, it } from 'vitest'
import { capitalGainsBreakpoints2027, ordinaryBracketsMFJ2027, ordinaryBracketsSingle2027 } from '@engine/constants'
import { simulate } from '@engine/simulate'
import type { DateSearchOutcome, LedgerYearRow } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { copy, slots } from '../../../copy'
import { raisedReady } from '../../../futureDollars'
import { tableRunFor } from '../../../workbench/tableRun'
import type { RunRows } from '../../retirement/cashFlowsView'
import { makesHsaDeposits, taxEstimateView, type TaxEstimateInput, type TaxEstimateView } from '../taxEstimateView'

/** Tax → Tax Estimate's composer on real seed rows, through the page's own request (as `calibrationView.test.ts`). */
type Ready = Extract<RunRows, { kind: 'ready' }>
type Drawn = Extract<TaxEstimateView, { kind: 'chart' }>

function rowsOf(draft: ScenarioDraft, offsetYears?: number, track: 'lifestyle' | 'floor' = 'lifestyle'): Ready {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('no steady run')
  const { params, seed, options } = run.views.steady.request
  const res = simulate(params, seed, options)
  const rows = res.indeterminate || res.infeasible ? [] : (res.distribution.ledgerRows ?? [])
  return { kind: 'ready', rows, after: null, meta: run.meta, updating: false, answerKey: 'k' }
}

const viewOf = (plan: RunRows, over: Partial<TaxEstimateInput> = {}): Drawn => {
  const v = taxEstimateView({ chart: 'rate', year: null, plan, timeAxis: 'ages', stateClause: null, ownHsaDeposits: false, ...over })
  if (v.kind !== 'chart') throw new Error(`no chart: ${v.words}`)
  return v
}
/** A printed figure, in parentheses when it is under $0. */
const usd = (s: string): number => (s.startsWith('(') ? -1 : 1) * Number(s.replace(/[$,()]/g, ''))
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

  it('past losses: the income is what the run taxed, the year says what they took off, and a year under $0 has no share', () => {
    const plan = rowsOf({ ...DEV_SEEDS.healthnc, lossCarryover: { amount: 40_000, year: DEV_SEEDS.healthnc.startCalendarYear } })
    let said = 0
    for (const r of plan.rows) {
      const v = viewOf(plan, { year: plan.meta.startCalendarYear + r.t })
      expect(Math.abs(usd(/: (.*)\.$/.exec(v.income)![1]!) - r.taxParts!.agi), `t=${r.t}`).toBeLessThan(5)
      const words = v.yearNotes.filter((n) => n.includes('past losses took'))
      expect(words.length, `t=${r.t}`).toBe(r.taxParts!.capitalLoss === undefined ? 0 : 1)
      said += words.length
    }
    expect(said).toBeGreaterThan(1)
    // North Carolina's tax takes the loss too; in another state the sentence names the federal tax alone.
    const alone = viewOf({ ...plan, meta: { ...plan.meta, pastLossesLowerNc: undefined } as typeof plan.meta })
    expect(alone.yearNotes.some((n) => n.startsWith(`For federal tax in ${plan.meta.startCalendarYear}, past losses took `) && !n.includes('North Carolina'))).toBe(true)
    // Made up: a year that lives on Roth money, with $400 of interest and $2,900 of past losses against it.
    const r = plan.rows[0]!
    const bare: LedgerYearRow = { ...r, conversion: 0, otherIncomeByPerson: [], taxParts: { ...r.taxParts!, pretaxTaxed: 0, interest: 400, qualifiedDividends: 0, gain: 0, socialSecurityTaxed: 0, agi: -2_500, ordinaryTaxable: 0, gainTaxable: 0, ordinaryTax: 0, gainsTax: 0, surtax: 0, stateTax: 0, capitalLoss: { gains: 0, other: 2_900, kept: 0, left: 21_000 } } }
    const v = viewOf({ ...plan, rows: [bare, ...plan.rows.slice(1)] })
    expect(v.income).toContain('($2,500)')
    expect([v.total.share, v.blanks[0]?.year]).toEqual([null, plan.meta.startCalendarYear])
    expect(v.yearNotes).toContain(`In ${plan.meta.startCalendarYear}, past losses took $2,900 off the rest of your income. They count for federal and North Carolina tax. That leaves $21,000 at the end of the year.`)
    // The deductions had covered $2,900 already, so all of it stays: the sentence says why the figure did not fall.
    const kept = { ...bare, taxParts: { ...bare.taxParts!, capitalLoss: { gains: 0, other: 2_900, kept: 2_900, left: 23_900 } } }
    expect(viewOf({ ...plan, rows: [kept, ...plan.rows.slice(1)] }).yearNotes).toContain(
      `In ${plan.meta.startCalendarYear}, past losses took $2,900 off the rest of your income. They count for federal and North Carolina tax. Your deductions already covered $2,900 of that income, so B9 keeps that part of the loss. That leaves $23,900 at the end of the year.`,
    )
  })

  it('past losses that are left cover the next dollar of gain, and in the year they run out it costs the income’s own rate', () => {
    const plan = rowsOf(DEV_SEEDS.retired)
    const r = plan.rows[0]!
    const at = (left: number): LedgerYearRow => ({ ...r, taxParts: { ...r.taxParts!, ordinaryTaxable: 90_000, gainTaxable: 400_000, capitalLoss: { gains: 5_000, other: 2_000, kept: 0, left } } })
    const view = (left: number) => viewOf({ ...plan, rows: [at(left), ...plan.rows.slice(1)] })
    expect(view(9_000).gainWords).toContain('Past losses would cover your next dollar of long-term gains, so it adds no federal tax.')
    // $90,000 of ordinary taxable income sits in the joint 12% bracket (to $100,800 in 2026).
    expect(view(0).gainWords).toContain('Your next dollar of long-term gains falls in the federal 12% rate.')
  })

  it('every year: the income in each bracket, taxed at its printed rate, is the tax the engine charged', () => {
    // The last plan is built in 2027, so its brackets are in 2027 dollars, as its run's are.
    for (const plan of [working, retired, rowsOf({ ...DEV_SEEDS.healthnc, startCalendarYear: 2027 })])
      for (const r of plan.rows.filter((x) => !x.ranOut)) {
        const v = viewOf(plan, { year: plan.meta.startCalendarYear + r.t })
        const tax = (rows: Drawn['brackets']) => rows.reduce((s, b) => s + (b.inside === null ? 0 : usd(b.inside) * (Number(b.rate.replace('%', '')) / 100)), 0)
        expect(Math.abs(tax(v.brackets) - r.taxParts!.ordinaryTax), `ordinary t=${r.t}`).toBeLessThan(2)
        expect(Math.abs(tax(v.gainBrackets) - r.taxParts!.gainsTax), `gains t=${r.t}`).toBeLessThan(1)
        expect(v.brackets.filter((b) => b.top).length).toBeLessThanOrEqual(1)
      }
  })

  /** The last row of a printed table with income in it, found by its dollars and not by the mark. */
  const reached = (rows: Drawn['brackets']): string | undefined => rows.filter((b) => b.inside !== null).at(-1)?.rate

  it('the bracket chart reaches the last bracket with any income in it, and the tables mark that row', () => {
    const chart = viewOf(retired, { chart: 'bracket' }).sources[0]!.points
    for (const [i, r] of retired.rows.filter((x) => !x.ranOut).entries()) {
      const v = viewOf(retired, { year: retired.meta.startCalendarYear + r.t })
      expect(chart[i]!.value, `t=${r.t}`).toBeCloseTo(Number((reached(v.brackets) ?? '0').replace('%', '')), 9)
      for (const table of [v.brackets, v.gainBrackets]) expect(table.find((b) => b.top)?.rate, `marked t=${r.t}`).toBe(reached(table))
    }
  })

  it('no working year: no payroll part; no priced state: no state part, and the page’s state line says so', () => {
    const v = viewOf(rowsOf(DEV_SEEDS.health), { stateClause: copy.verdictStateUnpricedNote })
    expect(v.parts.map((p) => p.id)).not.toContain('payroll')
    expect(v.parts.map((p) => p.id)).not.toContain('state')
    expect(v.notes).toContain(copy.verdictStateUnpricedNote)
  })

  it('the gains chart is the next dollar’s rate: a year with no gain says so, and income at a rate’s top pays the next rate', () => {
    const r = retired.rows[0]!
    // A joint return in 2026: the 0% rate stops at $98,900 of taxable income (Rev. Proc. 2025-32).
    const at = (ordinaryTaxable: number, gainTaxable: number) => {
      const row: LedgerYearRow = { ...r, filing: 'mfj', taxParts: { ...r.taxParts!, ordinaryTaxable, gainTaxable } }
      const v = viewOf({ ...retired, rows: [row, ...retired.rows.slice(1)] }, { chart: 'gains' })
      return { column: v.sources[0]!.points[0]!.value, words: v.gainWords, marked: v.gainBrackets.find((b) => b.top)?.rate }
    }
    expect(at(60_000, 0)).toEqual({ column: 0, words: slots.taxEstimateGainNone('0%'), marked: undefined })
    expect(at(120_000, 0)).toEqual({ column: 15, words: slots.taxEstimateGainNone('15%'), marked: undefined })
    expect(at(60_000, 60_000)).toEqual({ column: 15, words: slots.taxEstimateGainTop('15%'), marked: '15%' })
    const owing: LedgerYearRow = { ...r, taxParts: { ...r.taxParts!, surtax: 500 } }
    expect(viewOf({ ...retired, rows: [owing] }).gainWords).toContain(copy.taxEstimateGainSurtax)
    expect(viewOf(retired).gainWords).not.toContain(copy.taxEstimateGainSurtax)
    const zeroTop = 98_900
    expect(at(60_000, zeroTop - 60_000)).toEqual({ column: 15, words: slots.taxEstimateGainTop('15%'), marked: '0%' })
  })

  it('one name is one figure: the chart’s federal part holds every federal tax, so it is not the table’s “Federal income tax”', () => {
    const charts = viewOf(working).sources.map((s) => s.name)
    const table = viewOf(working).parts
    expect(charts).not.toContain(table.find((p) => p.id === 'federal')!.name)
    for (const id of ['state', 'payroll'] as const) expect(charts, id).toContain(table.find((p) => p.id === id)!.name)
  })

  it('a plan dated on the essentials alone says its years spend the essentials alone; a plan on its full budget does not', () => {
    const floor = rowsOf(DEV_SEEDS.datemixed, 10, 'floor')
    expect(floor.meta.track).toBe('floor')
    // Under the year's total, beside the chart whose drop it explains, and said once.
    expect(viewOf(floor).yearNotes[0]).toBe(copy.taxEstimateFloorTrack)
    expect(viewOf(floor).notes).not.toContain(copy.taxEstimateFloorTrack)
    for (const plan of [working, retired]) expect(viewOf(plan).yearNotes).not.toContain(copy.taxEstimateFloorTrack)
  })

  it('the printed shares add up to the printed total by hand, or the page says they are rounded', () => {
    let says = 0
    for (const plan of [working, retired, rowsOf(DEV_SEEDS.datemixed, 10, 'floor')])
      for (const r of plan.rows) {
        const v = viewOf(plan, { year: plan.meta.startCalendarYear + r.t })
        const tenths = (s: string | null) => Math.round(Number((s ?? '0%').replace('%', '')) * 10)
        const exact = v.parts.reduce((s, p) => s + tenths(p.share), 0) === tenths(v.total.share)
        expect(v.shareNote, `t=${r.t}`).toBe(exact ? null : copy.taxEstimateSharesRounded)
        if (!exact) says += 1
      }
    expect(says).toBeGreaterThan(0)
    // Its first year: 12.2%, 0.0% and 7.7% over 19.8%.
    expect(viewOf(rowsOf(DEV_SEEDS.datemixed, 10, 'floor')).shareNote).toBe(copy.taxEstimateSharesRounded)
  })

  it('the age axis runs past the first person’s last year: the page says so, and not on the years axis', () => {
    const { people, startCalendarYear } = retired.meta
    const past = slots.taxYearAxisPast(people[0]!, startCalendarYear + people[0]!.lastAge - people[0]!.currentAge, people[0]!.lastAge)
    expect(viewOf(retired).notes).toContain(past)
    expect(viewOf(retired, { timeAxis: 'years' }).notes).not.toContain(past)
  })

  it('what working-year income leaves out: the pre-tax deposits, and HSA deposits B9 does not take off, each only where made', () => {
    const date = rowsOf(DEV_SEEDS.date, 4)
    const row = date.rows[0]!
    expect(row.payByPerson[0]! - row.payTaxableByPerson[0]!).toBeGreaterThan(0)
    expect(viewOf(date).notes).toContain(copy.taxEstimateDepositsNote)
    expect(viewOf(date).notes).not.toContain(copy.taxEstimateHsaNote)
    const widest = DEV_SEEDS.tablewidest
    const notesOf = (d: ScenarioDraft) => viewOf(rowsOf(d, 4), { ownHsaDeposits: makesHsaDeposits(d) }).notes
    expect(notesOf(widest)).toEqual(expect.arrayContaining([copy.taxEstimateDepositsNote, copy.taxEstimateHsaNote]))
    // The employer's HSA money alone is never pay, so nothing reads high.
    const employerOnly = { ...widest, enteredAccounts: widest.enteredAccounts!.map((a) => (a.kind === 'hsa' ? { ...a, annualContribution: 0 } : a)) }
    expect(rowsOf(employerOnly, 4).rows[0]!.contribution.hsa).toBeGreaterThan(0)
    expect(notesOf(employerOnly)).not.toContain(copy.taxEstimateHsaNote)
    for (const n of [copy.taxEstimateDepositsNote, copy.taxEstimateHsaNote]) expect(viewOf(retired).notes).not.toContain(n)
    // A plan with premiums taken before tax names them in the same place, and only there.
    const off = (upTo: number) => ({ ...date, rows: date.rows.map((r) => (r.t < upTo && r.workingYear !== undefined ? { ...r, pretaxPremium: 6_000 } : r)) })
    const withPremiums = viewOf(off(99)).notes
    // A later working year with none (a smaller job, or cover that ended): the page says they stop.
    expect(viewOf(off(2)).notes).toContain(copy.taxBeforeTaxPremiumsStop)
    expect(withPremiums).not.toContain(copy.taxBeforeTaxPremiumsStop)
    expect(withPremiums).toEqual(viewOf(date).notes.map((n) => (n === copy.taxEstimateDepositsNote ? copy.taxEstimateBeforeTaxNote : n)))
    expect(withPremiums).toContain(copy.taxEstimateBeforeTaxNote)
    const none = { ...date, rows: date.rows.map((r) => ({ ...r, payTaxableByPerson: r.payByPerson })) }
    expect(viewOf(none).notes).not.toContain(copy.taxEstimateDepositsNote)
  })

  it('a year with no income for tax has no share and no column, never a 0% rate', () => {
    const r = retired.rows[0]!
    const none: LedgerYearRow = { ...r, conversion: 0, payTaxableByPerson: [], otherIncomeByPerson: [], taxParts: { ...r.taxParts!, agi: 0, pretaxTaxed: 0, inheritedTaxed: 0, interest: 0, gain: 0, enteredInvestment: 0, socialSecurityTaxed: 0, ordinaryTaxable: 0, gainTaxable: 0, ordinaryTax: 0, gainsTax: 0, stateTax: 0, surtax: 0 } }
    const v = viewOf({ ...retired, rows: [none, ...retired.rows.slice(1)] })
    expect(v.total).toEqual({ amount: '$0', share: null })
    expect(v.bracketWords).toBe(slots.taxEstimateNoBracket(2026))
    expect(v.blanks).toEqual([{ year: 2026, point: slots.taxEstimateNoRatePoint(v.axisTitle, 2026 + v.axisOffset) }])
    for (const s of v.sources) expect(s.points[0]!.year, s.id).toBe(2027)
    expect(viewOf(retired).blanks).toEqual([])
    const never = viewOf({ ...retired, rows: retired.rows.map((x) => ({ ...none, t: x.t })) })
    expect([never.sources, never.noChartWords]).toEqual([[], copy.taxEstimateNoRate])
  })

  it('a plan that runs out: a band, no column, that year still on the slider, and the page says where the years stop', () => {
    const plan = rowsOf(DEV_SEEDS.failing)
    const one = viewOf(plan)
    expect(one.sources, 'the one year ran out: nothing to chart').toEqual([])
    expect(one.noChartWords).toBe(copy.taxEstimateNoChart)
    expect(one.yearNotes).toContain(copy.taxYearRanOutPart)
    // Money B9 doesn’t draw from until 59½ is still there: the line says so, as every other page does.
    const held: LedgerYearRow = { ...plan.rows[0]!, heldAtRunOut: 1_083_000 }
    expect(viewOf({ ...plan, rows: [held] }).yearNotes.join(' ')).toContain('is still in accounts B9 doesn’t draw from until 59½.')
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
    const state = 'the state’s tax is all counted'
    const view = (r: LedgerYearRow) => viewOf(pa, { year: pa.meta.startCalendarYear + r.t, stateClause: state })
    const at = (r: LedgerYearRow) => view(r).yearNotes
    expect(at(pa.rows.find((r) => r.workingYear !== undefined)!)).toContain(copy.taxYearStateOnPay)
    expect(at(pa.rows.find((r) => r.workingYear === undefined)!)).not.toContain(copy.taxYearStateOnPay)
    // The page's state line says the state's tax is counted, so it waits for a year that is true of.
    expect(view(pa.rows.find((r) => r.workingYear !== undefined)!).notes).not.toContain(state)
    expect(view(pa.rows.find((r) => r.workingYear === undefined)!).notes).toContain(state)
    // Retirement expenses from the first of two stops, here the third year: the run prices that tax itself from then on.
    const fromThird: Ready = { ...pa, meta: { ...pa.meta, spendingFrom: 2 } }
    const inYear = (t: number) => viewOf(fromThird, { year: pa.meta.startCalendarYear + t, stateClause: state })
    expect([1, 2].map((t) => inYear(t).yearNotes.includes(copy.taxYearStateOnPay))).toEqual([true, false])
    expect([1, 2].map((t) => inYear(t).notes.includes(state))).toEqual([false, true])
    expect(viewOf(working, { stateClause: state }).notes, 'North Carolina’s tax on pay is counted').toContain(state)
    // A working year says it holds the tax on pay too, beside Cash Flows' two columns.
    expect(at(pa.rows.find((r) => r.workingYear !== undefined)!)).toContain(copy.taxYearWorking)
    expect(at(pa.rows.find((r) => r.workingYear === undefined)!)).not.toContain(copy.taxYearWorking)
    const early: LedgerYearRow = { ...retired.rows[0]!, earlyPretaxDraw: true }
    expect(viewOf({ ...retired, rows: [early, ...retired.rows.slice(1)] }).yearNotes).toContain(copy.taxYearEarlyDraw)
  })

  it('years with no split are left off the slider, and the page says why', () => {
    const { taxParts: _t, ...bare } = working.rows[0]!
    const v = viewOf({ ...working, rows: [bare as LedgerYearRow, ...working.rows.slice(1)] })
    expect(v.year).toBe(2027)
    expect(v.notes).toContain(copy.taxYearSomeNoSplit)
    expect(taxEstimateView({ chart: 'rate', year: null, plan: { ...working, rows: [bare as LedgerYearRow] }, timeAxis: 'ages', stateClause: null, ownHsaDeposits: false })).toEqual({ kind: 'withheld', words: copy.taxYearNoSplit })
  })
})

describe('taxEstimateView in future dollars', () => {
  const ownInflation = rowsOf({ ...DEV_SEEDS.healthnc, ownRates: { inflationPct: 5.4 } })
  const withLosses = rowsOf({ ...DEV_SEEDS.healthnc, lossCarryover: { amount: 200_000, year: DEV_SEEDS.healthnc.startCalendarYear } })
  const plans: Readonly<Record<string, Ready>> = { working, retired, ownInflation, withLosses, runsOut: rowsOf(DEV_SEEDS.failing), floor: rowsOf(DEV_SEEDS.datemixed, 10, 'floor') }
  /** Prices by hand: 2.41% a year from 2026 to 2035, then 2.4%; or his own rate from 2026. */
  const pricesIn = (year: number, own?: number): number =>
    own !== undefined ? (1 + own) ** (year - 2026) : 1.0241 ** (Math.min(year, 2035) - 2026) * 1.024 ** Math.max(0, year - 2035)

  it('2027’s tables are the ones the IRS printed for 2027, at B9’s prices and at his own inflation', () => {
    // Rev. Proc. 2026-35's printed tops, from their one home: the run divides them by prices before any row reads them.
    const ordinary = (bands: readonly { readonly upTo: number | null }[]) => bands.flatMap((b) => (b.upTo === null ? [] : [b.upTo]))
    const gains = (b: { readonly zeroRateUpTo: number; readonly fifteenRateUpTo: number }) => [b.zeroRateUpTo, b.fifteenRateUpTo]
    const printed2027 = {
      mfj: [ordinary(ordinaryBracketsMFJ2027.value), gains(capitalGainsBreakpoints2027.value.mfj)],
      single: [ordinary(ordinaryBracketsSingle2027.value), gains(capitalGainsBreakpoints2027.value.single)],
    }
    const topsOf = (rows: Drawn['brackets']) => rows.slice(0, -1).map((b) => usd(b.range.split(' to ')[1]!))
    for (const plan of [retired, ownInflation])
      for (const filing of ['mfj', 'single'] as const) {
        const v = viewOf(raisedReady({ ...plan, rows: plan.rows.map((r) => ({ ...r, filing })) }, false), { year: 2027 })
        expect([topsOf(v.brackets), topsOf(v.gainBrackets)], filing).toEqual(printed2027[filing])
        expect(v.gainBrackets.at(-1)!.range, 'the open band starts at the last top').toContain(`$${printed2027[filing][1]!.at(-1)!.toLocaleString('en-US')}`)
      }
  })

  it('every year: the charts, rates, shares and marks are the ones in today’s dollars; the dollars rise with prices and still add up to the tax', () => {
    let rose = 0
    for (const [name, plan] of Object.entries(plans)) {
      const on = raisedReady(plan, false)
      for (const chart of ['rate', 'bracket', 'gains'] as const) {
        const [a, b] = [viewOf(on, { chart }), viewOf(plan, { chart })]
        expect([a.sources, a.ticks, a.blanks, a.ranOut, a.scrubber, a.title], `${name} ${chart}`).toEqual([b.sources, b.ticks, b.blanks, b.ranOut, b.scrubber, b.title])
      }
      for (const [i, r] of plan.rows.entries()) {
        const year = plan.meta.startCalendarYear + r.t
        const who = `${name} ${year}`
        const [a, b] = [viewOf(on, { year }), viewOf(plan, { year })]
        const verdicts = (v: Drawn) => [v.year, v.bracketWords, v.gainWords, v.shareNote, v.filingWords, v.total.share, ...v.parts.map((p) => [p.id, p.share]), ...[...v.brackets, ...v.gainBrackets].map((x) => [x.rate, x.top, x.inside === null])]
        expect(verdicts(a), who).toEqual(verdicts(b))
        expect(a.parts.reduce((s, p) => s + usd(p.amount), 0), who).toBe(usd(a.total.amount))
        const level = pricesIn(year, name === 'ownInflation' ? 0.054 : undefined)
        // Each part rounds to the dollar on both sides, and today's rounding grows by the level.
        expect(Math.abs(usd(a.total.amount) - usd(b.total.amount) * level), who).toBeLessThan(0.5 * a.parts.length * (1 + level))
        if (usd(a.total.amount) > usd(b.total.amount)) rose += 1
        if (r.ranOut) continue
        const tax = (rows: Drawn['brackets']) => rows.reduce((s, x) => s + (x.inside === null ? 0 : usd(x.inside) * (Number(x.rate.replace('%', '')) / 100)), 0)
        const raised = on.rows[i]!.taxParts!
        expect(Math.abs(tax(a.brackets) - raised.ordinaryTax), `${who} ordinary`).toBeLessThan(2)
        expect(Math.abs(tax(a.gainBrackets) - raised.gainsTax), `${who} gains`).toBeLessThan(1)
      }
    }
    expect(rose, '[non-vacuity]').toBeGreaterThan(50)
  })

  it('the law’s yearly limit on past losses is $3,000 in every year’s own dollars, and what one year leaves is what the next one uses and leaves', () => {
    const on = raisedReady(withLosses, false)
    const losses = on.rows.map((r) => r.taxParts!.capitalLoss)
    const full = on.rows.filter((r) => {
      const words = viewOf(on, { year: on.meta.startCalendarYear + r.t }).yearNotes.join(' ')
      return words.includes('$3,000 off the rest of your income')
    })
    expect(full.length).toBeGreaterThan(15)
    let linked = 0
    for (let i = 1; i < losses.length; i++) {
      const [before, now] = [losses[i - 1], losses[i]]
      if (before === undefined || now === undefined) continue
      expect(before.left - (now.gains + now.other - now.kept), `t=${i}`).toBeCloseTo(now.left, 4)
      linked += 1
    }
    expect(linked).toBeGreaterThan(15)
  })

  it('a later year says its income beside today’s dollars, once with the rate; the first year says neither; every other sentence is the one in today’s dollars', () => {
    const on = raisedReady(retired, true)
    const [first, firstOff, later, laterOff] = [viewOf(on), viewOf(retired), viewOf(on, { year: 2046 }), viewOf(retired, { year: 2046 })]
    expect([first.incomeToday, firstOff.incomeToday, laterOff.incomeToday]).toEqual([null, null, null])
    expect(first.yearNotes).toEqual(firstOff.yearNotes)
    const [, shown, today] = /^About \$([\d,]+) in 2046 is about \$([\d,]+) in today’s dollars\.$/.exec(later.incomeToday!)!
    const incomeOf = (v: Drawn) => usd(/: (.*)\.$/.exec(v.income)![1]!)
    expect(incomeOf(later) / incomeOf(laterOff)).toBeCloseTo(1.0241 ** 9 * 1.024 ** 11, 3)
    expect(Math.abs(usd(shown!) / incomeOf(later) - 1)).toBeLessThan(0.01)
    expect(Math.abs(usd(today!) / incomeOf(laterOff) - 1)).toBeLessThan(0.01)
    expect(later.yearNotes).toEqual([...laterOff.yearNotes, 'Future dollars count prices rising about 2.4% a year. A bigger figure here is not a better plan.', copy.futureIncomeLow])
    const bands = 'Taxable income is what is left after deductions. Long-term gains and qualified dividends sit on top of your other income. After 2027, each bracket’s top rises more slowly than prices.'
    expect(later.notes).toEqual(laterOff.notes.map((n) => (n === copy.taxEstimateBandsNote ? bands : n)))
    expect(laterOff.notes).toContain(copy.taxEstimateBandsNote)
  })
})
