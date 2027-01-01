import { describe, expect, it } from 'vitest'
import { simulate } from '@engine/simulate'
import { ledgerRowWatchedDollars } from '@engine/sequencing'
import type { DateSearchOutcome, LedgerYearRow } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEDUCTING_RETIRED, DEDUCTING_WORKING } from '../../../__tests__/deductingPlans'
import { copy } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { tableRunFor } from '../../../workbench/tableRun'
import type { PairedColumnId } from '../../../workbench/railChrome'
import { composeYearTable } from '../../../workbench/yearTableChrome'
import { calibrationView } from '../../tax/calibrationView'
import { form1040View } from '../../tax/form1040View'
import { taxEstimateView } from '../../tax/taxEstimateView'
import { detailsView } from '../../tax/taxRunsView'
import { cashFlowsView, leavesOf, type AccountsTable, type CashFlowsTab, type RunRows, type SummaryDrill } from '../cashFlowsView'
import { INCOME_PARTS } from '../retirementDetailsView'

/**
 * Two made-up plans with the whole Tax deductions card filled (lane tax-b5's Build B), walked on every page that names the
 * deduction or sums the withdrawals. Each figure is read off the run's own rows, and every year adds up by hand.
 */
type Ready = Extract<RunRows, { kind: 'ready' }>
function rowsOf(draft: ScenarioDraft, offsetYears?: number): Ready {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run' || run.views.steady.kind !== 'run') throw new Error('no steady run')
  const { params, seed, options } = run.views.steady.request
  const res = simulate(params, seed, options)
  if (res.indeterminate || res.infeasible) throw new Error('the run gave no rows')
  return { kind: 'ready', rows: res.distribution.ledgerRows ?? [], after: null, meta: run.meta, updating: false, answerKey: 'k' }
}
const retired = rowsOf(DEDUCTING_RETIRED)
const working = rowsOf(DEDUCTING_WORKING, 4)
/** The retired couple with a loss from past years beside it: with no brokerage, so it lasts into the standard years; and with
 *  the seed's own balances and little spending, so one year's deductions already cover part of it. */
const lossCarryover = { amount: 60_000, year: DEDUCTING_RETIRED.startCalendarYear }
const losing = [
  rowsOf({ ...DEDUCTING_RETIRED, lossCarryover, enteredAccounts: DEDUCTING_RETIRED.enteredAccounts.filter((a) => a.kind !== 'brokerage') }),
  rowsOf({ ...DEDUCTING_RETIRED, lossCarryover, enteredAccounts: DEV_SEEDS.healthnc.enteredAccounts, annualSpendingReal: 0.3 * DEDUCTING_RETIRED.annualSpendingReal! }),
]
const PLANS = [retired, working, ...losing]
const { taxDeductions: _blank, ...undeducted } = DEDUCTING_RETIRED
const blank = rowsOf(undeducted)

const usd = (s: string | null): number => (s === null ? 0 : (s.startsWith('(') ? -1 : 1) * Number(s.replace(/[$,()]/g, '')))
const yearOf = (plan: Ready, r: LedgerYearRow): number => plan.meta.startCalendarYear + r.t
const formOf = (plan: Ready, year: number) => {
  const v = form1040View({ year, plan, stateClause: null })
  if (v.kind !== 'form') throw new Error(v.words)
  return v.sections.flatMap((s) => s.lines)
}
const estimateOf = (plan: Ready, year: number) => {
  const v = taxEstimateView({ chart: 'rate', year, plan, timeAxis: 'ages', stateClause: null, ownHsaDeposits: false })
  if (v.kind !== 'chart') throw new Error(v.words)
  return v
}
const piecesOf = (plan: Ready, year: number) => {
  const v = calibrationView({ chart: 'pieces', year, plan, without: null, rothPlan: undefined, enhancedSubsidies: false, timeAxis: 'ages', trayRoth: false })
  if (v.kind !== 'pieces') throw new Error(v.kind)
  return v
}
const tableOf = (plan: Ready, tab: CashFlowsTab, accounts: AccountsTable = 'end', drill: SummaryDrill | null = null, paired?: readonly PairedColumnId[]) => {
  const v = cashFlowsView({
    tab,
    drill,
    maps: { t: null, choice: 'flow' },
    readOnly: false,
    accounts,
    future: 'steady',
    pick: paired === undefined ? 'plan' : 'paired',
    ...(paired === undefined ? {} : { other: plan, pairedColumns: paired }),
    offers: { working: null, kept: [], recommended: false, paired: paired === undefined ? null : 'Work to 63' },
    plan,
    roughYears: { start: 1966, end: 1995, years: 30, dropStart: 1973 },
    wallCalendarYear: plan.meta.startCalendarYear,
    stateClause: null,
    planPrice: null,
  })
  if (v.body.kind !== 'table') throw new Error(v.body.kind)
  return { ids: leavesOf(v.body.columns).map((l) => l.id), rows: v.body.rows, footnotes: v.footnotes, csv: v.csv }
}

describe('[test setup] the two filled plans', () => {
  it('reach years that itemize and years that do not, each cost, and giving from an IRA both sides of the required withdrawal', () => {
    for (const plan of PLANS) expect(new Set(plan.rows.map((r) => r.taxParts!.itemized !== undefined))).toEqual(new Set([true, false]))
    const parts = retired.rows.flatMap((r) => (r.taxParts!.itemized === undefined ? [] : [r.taxParts!.itemized]))
    for (const key of ['stateAndLocal', 'homeInterest', 'giving', 'medical'] as const) expect(parts.some((p) => p[key] > 0), key).toBe(true)
    const gifts = retired.rows.flatMap((r) => (r.iraGift === undefined ? [] : [r.iraGift]))
    expect([gifts.some((g) => g.towardRequired === 0), gifts.some((g) => g.towardRequired > 0)]).toEqual([true, true])
    expect(working.rows.some((r) => (r.taxParts!.nonItemizerGiving ?? 0) > 0)).toBe(true)
    // The working couple's pre-tax money is all in 401(k)s, so none of their giving comes from an IRA.
    expect(working.rows.some((r) => r.iraGift !== undefined)).toBe(false)
  })
})

describe('the tax pages name the deduction and add up', () => {
  it('the year the money runs out takes the larger deduction as every year does, and gives the same reason', () => {
    const seen = new Set<boolean>()
    for (const spend of [2, 3, 4, 6]) {
      const plan = rowsOf({ ...DEDUCTING_RETIRED, annualSpendingReal: DEDUCTING_RETIRED.annualSpendingReal! * spend })
      const last = plan.rows.at(-1)!
      if (!last.ranOut) continue
      const itemized = last.taxParts!.itemized !== undefined
      seen.add(itemized)
      const year = yearOf(plan, last)
      expect(formOf(plan, year).find((l) => l.line === '12e')!.why).toBe(itemized ? copy.form1040ItemizedWhy : 'Itemizing would come to less this year.')
      if (!itemized) expect(estimateOf(plan, year).yearNotes).toContain(`For federal tax in ${year}, B9 uses the standard deduction. Itemizing would come to less.`)
    }
    expect(seen, '[test setup] a run-out year of each kind').toEqual(new Set([true, false]))
  })

  it('every year: the 1040’s parts sum to line 12e, its deductions to line 14, and line 4a is line 4b and the giving', () => {
    for (const plan of PLANS)
      for (const r of plan.rows) {
        const year = yearOf(plan, r)
        const all = formOf(plan, year)
        const at = all.findIndex((l) => l.line === '12e')
        const line = (no: string) => all.find((l) => l.line === no)
        const n = (no: string) => usd(line(no)?.amount ?? null)
        const parts = all.slice(at + 1, all.findIndex((l) => l.line === '12f'))
        const itemized = r.taxParts!.itemized
        expect(line('12e')!.label, `${year}`).toBe(itemized !== undefined ? copy.form1040Itemized : copy.form1040Standard)
        if (itemized !== undefined) {
          expect(parts.reduce((s, l) => s + usd(l.amount), 0), `${year}`).toBe(n('12e'))
          expect(Math.abs(n('12e') - itemized.total), `${year}`).toBeLessThan(4)
          expect([line('12f')!.amount, line('12f')!.why]).toEqual([null, copy.form1040CharityItemized])
        } else {
          expect(parts).toEqual([])
          expect(line('12e')!.why).toBe(copy.form1040StandardLarger)
          expect(n('12f'), `${year}`).toBe(Math.round(r.taxParts!.nonItemizerGiving ?? 0))
        }
        expect(n('14'), `${year}`).toBe(n('12e') + n('12f') + n('13a'))
        expect(Math.abs(n('14') - r.taxParts!.deduction), `${year}`).toBeLessThan(4)
        expect(n('15'), `${year}`).toBe(Math.max(0, n('11a') - n('14')))
        const given = Math.round(r.iraGift?.total ?? 0)
        if (given === 0) expect(line('4a, 5a'), `${year}`).toBeUndefined()
        else expect(n('4a, 5a') - n('4b, 5b'), `${year}`).toBe(given)
        expect(usd(all.at(-1)!.amount), `${year}: one total on both tabs`).toBe(usd(estimateOf(plan, year).total.amount))
      }
  })

  it('a year’s giving that all goes from an IRA prints $0 on line 12f and says why', () => {
    const r = retired.rows.find((x) => x.iraGift !== undefined && x.taxParts!.itemized === undefined)!
    const f = formOf(retired, yearOf(retired, r)).find((l) => l.line === '12f')!
    expect([f.amount, f.why]).toEqual(['$0', copy.form1040CharityFromIra])
  })

  it('Tax Estimate and Calibration say the same words, and Calibration’s deduction row is the 1040’s line 14', () => {
    for (const plan of PLANS)
      for (const r of plan.rows) {
        const year = yearOf(plan, r)
        const itemized = r.taxParts!.itemized !== undefined
        const said = estimateOf(plan, year).yearNotes.filter((n) => n.startsWith(`For federal tax in ${year}, B9 `))
        expect(said, `${year}`).toHaveLength(1)
        expect(said[0]!.includes('itemizes'), `${year}`).toBe(itemized)
        const v = piecesOf(plan, year)
        expect(v.chartNotes, `${year}`).toContain(said[0])
        expect(v.deductionName).toBe(itemized ? copy.calibrationPiecesDeductionItemized : copy.calibrationPiecesDeductionStandard)
        expect(usd(v.deduction), `${year}`).toBe(Math.min(usd(v.total), usd(formOf(plan, year).find((l) => l.line === '14')!.amount)))
        expect(usd(v.taxable), `${year}`).toBe(usd(v.total) - usd(v.deduction))
      }
  })

  it('past losses keep their own sentence beside the deduction’s, on every page, in years that itemize and years that do not', () => {
    const kinds = new Set<string>()
    for (const plan of losing)
      for (const r of plan.rows) {
        const loss = r.taxParts!.capitalLoss
        if (loss === undefined || Math.round(loss.gains) + Math.round(loss.other) === 0) continue
        const year = yearOf(plan, r)
        const [other, kept, left] = [loss.other, loss.kept, loss.left].map((x) => Math.round(x) > 0)
        kinds.add(`${r.taxParts!.itemized !== undefined ? 'itemized' : 'standard'}${kept ? ', kept' : ''}`)
        const { yearNotes: said, gainWords } = estimateOf(plan, year)
        // In North Carolina the loss lowers the state's tax too, so the sentence names both and opens on the year alone.
        const nc = plan.meta.pastLossesLowerNc === true
        const at = said.findIndex((n) => n.startsWith(`${nc ? 'In' : 'For federal tax in'} ${year}, past losses took `))
        expect(said[at]!.includes(' They count for federal and North Carolina tax.'), `${year}`).toBe(nc)
        expect([said[at]!.includes(' off the rest of your income.'), said[at]!.includes(' Your deductions already covered '), said[at]!.includes('other income')], `${year}`).toEqual([other, kept, false])
        expect(said[at + 1], `${year}`).toMatch(new RegExp(`^For federal tax in ${year}, B9 (itemizes|uses the standard deduction)`))
        expect(piecesOf(plan, year).chartNotes, `${year}`).toEqual(expect.arrayContaining(said.slice(at, at + 2)))
        expect(formOf(plan, year).find((l) => l.line === '7a')!.why, `${year}`).toBe(said[at])
        expect(gainWords.includes(copy.taxEstimateGainCovered), `${year}`).toBe(left)
      }
    expect([...kinds].sort()).toEqual(['itemized', 'itemized, kept', 'standard'])
  })

  it('a blank card says none of it: the standard deduction with the way to change it, and no new words or rows', () => {
    const year = blank.meta.startCalendarYear
    const all = formOf(blank, year)
    expect(all.find((l) => l.line === '12e')).toMatchObject({ label: copy.form1040Standard, why: copy.form1040StandardWhy })
    expect(all.find((l) => l.line === '12f')).toMatchObject({ amount: null, why: copy.form1040CharityNone })
    expect(all.some((l) => l.line === '4a, 5a')).toBe(false)
    expect(estimateOf(blank, year).yearNotes.join(' ')).not.toMatch(/itemize|standard deduction/)
    expect([piecesOf(blank, year).deductionName, piecesOf(blank, year).chartNotes.some((n) => /itemize|standard deduction/.test(n))]).toEqual([copy.calibrationPiecesDeduction, false])
    expect('deducts' in blank.meta).toBe(false)
  })
})

describe('giving from an IRA on the withdrawal pages', () => {
  const given = (r: LedgerYearRow) => r.iraGift?.total ?? 0

  it('Cash Flows: income under Planned distribution, a part of Spending under Expenses, both in the CSV, with one note', () => {
    for (const drill of ['distribution', 'expenses'] as const) {
      const t = tableOf(retired, 'summary', 'end', drill)
      const id = drill === 'distribution' ? 'ira-gift' : 'ira-gift-spent'
      expect(t.ids).toContain(id)
      expect(t.footnotes).toContain(copy.cashFlowsIraGiftNote)
      retired.rows.forEach((r, k) => expect(t.rows[k]!.cells[id]?.value ?? 0, `${drill} ${yearOf(retired, r)}`).toBe(given(r)))
      expect(t.csv, drill).toContain(copy.cashFlowsColIraGift)
      expect(tableOf(blank, 'summary', 'end', drill).ids).not.toContain(id)
    }
  })

  it('beside a what-if, a required withdrawal or a pre-tax column says giving met part of it, only where some year gives', () => {
    const notes = (plan: Ready, column: 'required' | 'taken-pretax' | 'spending') => tableOf(plan, 'summary', 'end', null, [column, 'income-tax', 'end-total']).footnotes
    expect([notes(retired, 'required'), notes(retired, 'taken-pretax')].map((n) => n.includes(copy.cashFlowsIraGiftNote))).toEqual([true, true])
    expect([notes(retired, 'spending'), notes(blank, 'required')].map((n) => n.includes(copy.cashFlowsIraGiftNote))).toEqual([false, false])
  })

  it('Accounts: the withdrawals add up to what the engine says left savings, and the required part met by giving has its column', () => {
    const t = tableOf(retired, 'accounts', 'withdrawals')
    const required = tableOf(retired, 'accounts', 'rmd')
    retired.rows.forEach((r, k) => {
      const cells = t.rows[k]!.cells
      const sum = t.ids.filter((id) => id !== 'year' && id !== 'age').reduce((s, id) => s + (cells[id]?.value ?? 0), 0)
      expect(Math.abs(sum - ledgerRowWatchedDollars(r)), `${yearOf(retired, r)}`).toBeLessThan(0.01)
      expect(required.rows[k]!.cells['rmd-given']?.value ?? 0).toBe(r.iraGift?.towardRequired ?? 0)
    })
  })

  it('Retirement Details’ income parts and Tax Strategies’ table hold it inside pre-tax, and say so', () => {
    for (const r of retired.rows) {
      const drawn = INCOME_PARTS.filter((p) => ['taxable', 'pretax', 'roth', 'hsa', 'inherited'].includes(p.id)).reduce((s, p) => s + p.read(r), 0)
      expect(Math.abs(drawn - ledgerRowWatchedDollars(r)), `${yearOf(retired, r)}`).toBeLessThan(0.01)
    }
    const details = (rows: Ready) => {
      const v = detailsView({ table: 'withdrawals', pick: 'plan', future: 'steady', rows, estimate: [] })
      if (v.kind !== 'table') throw new Error(v.kind)
      return v
    }
    const k = retired.rows.findIndex((r) => given(r) > 0)
    expect(details(retired).rows[k]!.cells['from-pretax']).toBe(retired.rows[k]!.draw.pretax + given(retired.rows[k]!))
    expect(details(retired).notes).toContain(copy.pretaxHoldsGiving)
    expect(details(blank).notes).not.toContain(copy.pretaxHoldsGiving)
  })

  it('the year table names what each person gave under their pre-tax money', () => {
    const table = composeYearTable({ rows: retired.rows, meta: retired.meta, view: 'steady' })
    expect(JSON.stringify(table)).toContain(copy.workbenchLineGiven)
    expect(JSON.stringify(composeYearTable({ rows: blank.rows, meta: blank.meta, view: 'steady' }))).not.toContain(copy.workbenchLineGiven)
  })
})
