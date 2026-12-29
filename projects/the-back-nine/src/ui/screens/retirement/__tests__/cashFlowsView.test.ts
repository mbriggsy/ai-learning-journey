import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture } from '@engine/simulate'
import { buildSpineParams, buildTableBase } from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { totalAcrossBuckets } from '@engine/sequencing'
import { ROUGH_WINDOW_YEARS } from '@engine/reference/roughSequence'
import { laterYearsNotes } from '../analysisRuns'
import type { LedgerAfterRunOut, LedgerYearAfterRunOut, LedgerYearRow } from '@shared/model'
import type { SourceAccount } from '@intake/intakeMap'
import { copy, slots } from '../../../copy'
import { keptIncome } from '../analysisRuns'
import { lifespansLine } from '../../../workbench/yearTableChrome'
import { oneTimeWords, tablePerson, tableRequestsOn, type TableMeta, type TablePerson } from '../../../workbench/tableRun'
import {
  cashFlowsCsv,
  cashFlowsView,
  headerRows,
  leavesOf,
  type AccountsTable,
  type CashFlowsInput,
  type CashFlowsView,
  type CfNode,
  type RunRows,
  type SummaryDrill,
} from '../cashFlowsView'

/**
 * Retirement → Cash Flows' composer (plan 6, RC6): RightCapital's grouped headers and drills over the year table's
 * laws. Every shown figure is ONE field of its run's row (each column's oracle typed here by hand, from the plan's
 * column list, never read back from the composer); no column B9 does not emit; Income tax is `taxPaid` alone and never
 * a drill; payroll tax its own column; the paired form puts your plan's figure over the what-if's each year, each row
 * named; the yield line rides only the run whose taxable ledger holds money; the CSV holds exactly the shown cells.
 */

const person = (label: string, currentAge: number, lastAge: number): TablePerson => ({
  label,
  mid: label,
  possessive: `${label}’s`,
  pronoun: `${label}’s`,
  you: false,
  currentAge,
  lastAge,
})

const acct = (index: number, kind: SourceAccount['kind'], ownerIndex: number): SourceAccount => ({ index, kind, ownerIndex, valueToday: 1 })

const META: TableMeta = {
  sources: {
    taxable: [acct(0, 'brokerage', 0)],
    roth: [acct(1, 'roth-ira', 0)],
    hsa: [acct(3, 'hsa', 1)],
    pretax: [acct(4, '401k', 0), acct(5, 'traditional-ira', 1)],
    pretaxByPerson: [[acct(4, '401k', 0)], [acct(5, 'traditional-ira', 1)]],
    inherited: [],
  },
  track: 'full',
  route: 'spine',
  startCalendarYear: 2026,
  people: [person('Sam', 60, 84), person('Alex', 58, 92)],
  stateTaxReading: 'agi-derived',
  statePriced: true,
  leftOverState: 'spent',
  leftOverAnswer: 'spent',
  inherited: [],
}

/** A row whose every money field holds its own distinct, non-zero, whole-dollar value (so a swap of any two shows). */
function distinctRow(t: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow {
  let n = 1000 + t * 100
  const v = () => (n += 7)
  return {
    t,
    start: { taxable: v(), pretax: v(), roth: v(), hsa: v() },
    pretaxStartByPerson: [v(), v()],
    conversion: v(),
    rmd: v(),
    draw: { taxable: v(), pretax: v(), roth: v() },
    pretaxDrawByPerson: [v(), v()],
    hsaSpend: v(),
    rmdToTaxable: v(),
    contribution: { taxable: v(), pretax: v(), roth: v(), hsa: v() },
    leftOverCredit: v(),
    growthScale: 1.02,
    end: { taxable: v(), pretax: v(), roth: v(), hsa: v() },
    pretaxEndByPerson: [v(), v()],
    taxPaid: v(),
    premiums: { acaNet: v(), medicare: v(), irmaaSurcharge: v(), medicareExtras: v() },
    premiumsByPerson: [],
    bracketIncome: 0, // a literal, so no later v() moves
    filing: 'mfj',
    alive: [true, true],
    rolledOver: false,
    workingYear: {
      pay: v(),
      socialSecurity: v(),
      otherIncome: v(),
      payrollTax: v(),
      taxOnOutsideIncome: v(),
      ownDeposits: v(),
      workingYearCost: v(),
      leftOver: v(),
      shortfall: 0,
    },
    earlyPretaxDraw: false,
    ranOut: false,
    payByPerson: [v(), v()],
    payTaxableByPerson: [v(), v()],
    otherIncomeByPerson: [
      { gross: v(), taxable: v() },
      { gross: v(), taxable: v() },
    ],
    socialSecurity: v(),
    spending: v(),
    incomeNotKept: v(),
    ...over,
  }
}

/** Each column's one field, typed by hand from the plan's column list (never read back from the composer). */
function oracle(r: LedgerYearRow): Record<string, number> {
  const wy = r.workingYear!
  const inAll =
    r.payByPerson[0]! + r.payByPerson[1]! + r.socialSecurity + r.otherIncomeByPerson[0]!.gross + r.otherIncomeByPerson[1]!.gross +
    r.draw.taxable + r.draw.pretax + r.draw.roth + r.hsaSpend
  const outAll =
    r.spending! + r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras + r.taxPaid + wy.taxOnOutsideIncome + wy.payrollTax +
    wy.ownDeposits + r.leftOverCredit
  return {
    'total-in': inAll,
    'total-out': outAll,
    'employer-part': r.contribution.taxable + r.contribution.pretax + r.contribution.roth + r.contribution.hsa - wy.ownDeposits,
    'pay-0': r.payByPerson[0]!,
    'pay-1': r.payByPerson[1]!,
    'social-security': r.socialSecurity,
    'other-0': r.otherIncomeByPerson[0]!.gross,
    'other-1': r.otherIncomeByPerson[1]!.gross,
    'pay-taxed-0': r.payTaxableByPerson[0]!,
    'pay-taxed-1': r.payTaxableByPerson[1]!,
    'other-taxed-0': r.otherIncomeByPerson[0]!.taxable,
    'other-taxed-1': r.otherIncomeByPerson[1]!.taxable,
    'draw-taxable': r.draw.taxable,
    'draw-pretax': r.draw.pretax,
    'draw-pretax-0': r.pretaxDrawByPerson![0]!,
    'draw-pretax-1': r.pretaxDrawByPerson![1]!,
    'draw-roth': r.draw.roth,
    'hsa-spend': r.hsaSpend,
    rmd: r.rmd,
    'rmd-to-taxable': r.rmdToTaxable,
    spending: r.spending!,
    'aca-net': r.premiums.acaNet,
    medicare: r.premiums.medicare,
    irmaa: r.premiums.irmaaSurcharge,
    'medicare-extras': r.premiums.medicareExtras,
    'income-tax': r.taxPaid,
    'tax-on-pay': wy.taxOnOutsideIncome,
    payroll: wy.payrollTax,
    'put-in-taxable': r.contribution.taxable,
    'put-in-pretax': r.contribution.pretax,
    'put-in-roth': r.contribution.roth,
    'put-in-hsa': r.contribution.hsa,
    'into-savings': wy.ownDeposits,
    'left-over': wy.leftOver,
    'kept-in-taxable': r.leftOverCredit,
    conversion: r.conversion,
    'not-kept': r.incomeNotKept,
  }
}

/** The Accounts tables' oracles, by table. */
function accountsOracle(table: Exclude<AccountsTable, 'loans'>, r: LedgerYearRow): Record<string, number> {
  switch (table) {
    case 'end':
      return { taxable: r.end.taxable, 'pretax-0': r.pretaxEndByPerson![0]!, 'pretax-1': r.pretaxEndByPerson![1]!, roth: r.end.roth, hsa: r.end.hsa, total: totalAcrossBuckets(r.end) }
    case 'deposits':
      return { taxable: r.contribution.taxable, pretax: r.contribution.pretax, roth: r.contribution.roth, hsa: r.contribution.hsa }
    case 'withdrawals':
      return { taxable: r.draw.taxable, 'pretax-0': r.pretaxDrawByPerson![0]!, 'pretax-1': r.pretaxDrawByPerson![1]!, roth: r.draw.roth, hsa: r.hsaSpend }
    case 'rmd':
      return { rmd: r.rmd, 'rmd-to-taxable': r.rmdToTaxable }
    case 'conversions':
      return { conversion: r.conversion }
  }
}

const ROWS = [distinctRow(0), distinctRow(1)]
const ready = (rows: readonly LedgerYearRow[], meta: TableMeta = META, answerKey = 'headline:final:k1'): RunRows => ({ kind: 'ready', rows, after: null, meta, updating: false, answerKey })

const input = (over: Partial<CashFlowsInput> = {}): CashFlowsInput => ({
  tab: 'summary',
  drill: null,
  maps: { t: null, choice: 'flow' },
  readOnly: false,
  accounts: 'end',
  future: 'steady',
  pick: 'plan',
  offers: { working: null, kept: [], recommended: false, paired: null },
  plan: ready(ROWS),
  roughYears: { start: 1966, end: 1995, years: ROUGH_WINDOW_YEARS, dropStart: 1973 },
  wallCalendarYear: 2026,
  stateClause: copy.verdictStateUnpricedNote,
  planPrice: null,
  ...over,
})

const tableOf = (v: CashFlowsView) => {
  if (v.body.kind !== 'table') throw new Error(`no table: ${JSON.stringify(v.body)}`)
  return v.body
}
const leafIds = (columns: readonly CfNode[]) => leavesOf(columns).map((l) => l.id)
const groupsOf = (columns: readonly CfNode[]): Extract<CfNode, { kind: 'group' }>[] =>
  columns.flatMap((c) => (c.kind === 'group' ? [c, ...groupsOf(c.columns)] : []))

/** Every printed figure is the field its column names, in every year. */
function expectOneFieldPerCell(v: CashFlowsView, want: (r: LedgerYearRow) => Record<string, number>, rows = ROWS): void {
  const t = tableOf(v)
  const ids = leafIds(t.columns).filter((id) => id !== 'year' && id !== 'age' && id !== 'short-year')
  rows.forEach((r, k) => {
    const o = want(r)
    for (const id of ids) {
      expect(Object.hasOwn(o, id), `${id}: a column B9 does not emit`).toBe(true)
      expect(t.rows[k]!.cells[id]!.value, `${id}, row ${k}`).toBe(o[id])
    }
  })
}

describe('cashFlowsView — Summary: every shown figure is one field of the row', () => {
  it('the top level: RightCapital’s bands and groups over one-field columns, each its own field', () => {
    const v = cashFlowsView(input())
    const t = tableOf(v)
    expect(leafIds(t.columns)).toEqual([
      'year', 'age',
      'pay-0', 'pay-1', 'social-security', 'other-0', 'other-1',
      'draw-taxable', 'draw-pretax', 'draw-roth', 'hsa-spend', 'total-in',
      'spending', 'aca-net', 'medicare', 'medicare-extras', 'income-tax', 'tax-on-pay', 'payroll',
      'put-in-taxable', 'put-in-pretax', 'put-in-roth', 'put-in-hsa', 'employer-part', 'kept-in-taxable', 'total-out',
      'not-kept', 'conversion',
    ])
    expectOneFieldPerCell(v, oracle)
    expect(t.columns.slice(2).map((c) => c.header)).toEqual([copy.cashFlowsBandIn, copy.cashFlowsBandOut, copy.cashFlowsBandOwn])
  })

  it('each drill shows every field its group holds, and its breadcrumb names it', () => {
    // Other inflows' drill needs a run carrying one-time money (its own block below).
    const want: Record<Exclude<SummaryDrill, 'other'>, string[]> = {
      income: ['pay-0', 'pay-1', 'social-security', 'other-0', 'other-1', 'pay-taxed-0', 'pay-taxed-1', 'other-taxed-0', 'other-taxed-1'],
      distribution: ['draw-taxable', 'draw-pretax', 'draw-pretax-0', 'draw-pretax-1', 'draw-roth', 'hsa-spend', 'rmd', 'rmd-to-taxable'],
      expenses: ['spending', 'aca-net', 'medicare', 'irmaa', 'medicare-extras'],
      saving: ['put-in-taxable', 'put-in-pretax', 'put-in-roth', 'put-in-hsa', 'employer-part', 'into-savings', 'left-over', 'kept-in-taxable'],
    }
    const label: Record<Exclude<SummaryDrill, 'other'>, string> = {
      income: copy.cashFlowsGroupIncome,
      distribution: copy.cashFlowsGroupDistribution,
      expenses: copy.cashFlowsGroupExpenses,
      saving: copy.cashFlowsGroupSaving,
    }
    for (const drill of Object.keys(want) as Exclude<SummaryDrill, 'other'>[]) {
      const v = cashFlowsView(input({ drill }))
      expect(leafIds(tableOf(v).columns), drill).toEqual(['year', 'age', ...want[drill]])
      expectOneFieldPerCell(v, oracle)
      expect(v.breadcrumb).toEqual([
        { label: copy.cashFlowsTabSummary, drill: null },
        { label: label[drill], drill },
      ])
      // Inside a drill nothing drills again; the group is the table's one band.
      expect(groupsOf(tableOf(v).columns).map((g) => [g.header, g.drill])).toEqual([[label[drill], undefined]])
    }
  })

  it('a Social Security cut is said over the tables, on Maps and in the downloaded file; with none, nowhere', () => {
    const cutLine = slots.ssCutOn(15)
    const plan = ready([distinctRow(0), distinctRow(1)])
    const page = cashFlowsView(input({ plan, cutLine }))
    expect(page.lines).toContain(cutLine)
    expect(page.csv).toContain(cutLine)
    expect(cashFlowsView(input({ plan, cutLine, tab: 'maps' })).lines).toContain(cutLine)
    expect(cashFlowsView(input({ plan, cutLine: null })).csv).not.toContain('You told B9')
  })

  // R23 (the yearly yield build's U5, KTD17): the year's yield is income with no money moved, its tax inside Income tax,
  // on the home sale's taxed-gain pattern. AE5's year: ordinary $3,600, qualified $6,000, distributions $1,200 and
  // tax-free $1,800; the line counts the taxed $10,800 (tax-free interest is in no tax the column holds).
  it('the Income drill shows the year’s yield as income counted for tax, on a year that carries one and blank on a year without, with its note', () => {
    const rows = [distinctRow(0, { taxableYield: { ordinary: 3_600, qualified: 6_000, capitalGainDistributions: 1_200, taxFree: 1_800 } }), distinctRow(1)]
    const v = cashFlowsView(input({ plan: ready(rows), drill: 'income' }))
    const t = tableOf(v)
    expect(leafIds(t.columns).at(-1)).toBe('yield-taxed')
    expect(leavesOf(t.columns).find((l) => l.id === 'yield-taxed')!.header).toBe(copy.cashFlowsYieldTaxed)
    expect(t.rows.map((r) => r.cells['yield-taxed']!.value)).toEqual([10_800, null])
    expect(t.rows[1]!.cells['yield-taxed']!.text).toBe('')
    // The note sits directly under the table (M35), never down among the footnotes; the header says the money stays.
    expect(v.tableNotes).toEqual([copy.cashFlowsYieldTaxedNote])
    expect(v.footnotes).not.toContain(copy.cashFlowsYieldTaxedNote)
    expect(copy.cashFlowsYieldTaxed).toBe('Interest and dividends kept in the account (counted for tax)')
    // M36: its first sentence holds whether or not a brokerage account was entered (the run charges the whole taxable
    // balance, money it moved there included).
    expect(copy.cashFlowsYieldTaxedNote).toMatch(/^Interest and dividends kept in the account are what the money in Taxable pays in the year\. Money B9 moves there counts too, such as required withdrawals you don’t spend\./)
    // Drill-only: the top level never shows it beside pay, and no money moves for it anywhere.
    expect(leafIds(tableOf(cashFlowsView(input({ plan: ready(rows) }))).columns)).not.toContain('yield-taxed')
    // A run with no yield in any year: no line and no note.
    const none = cashFlowsView(input({ drill: 'income' }))
    expect(leafIds(tableOf(none).columns)).not.toContain('yield-taxed')
    expect(none.footnotes).not.toContain(copy.cashFlowsYieldTaxedNote)
    expect(none.tableNotes).toEqual([])
  })

  it('the top’s drillable headers are the four groups that hold more than they show; back out, the breadcrumb is one crumb', () => {
    const v = cashFlowsView(input())
    expect(groupsOf(tableOf(v).columns).flatMap((g) => (g.drill !== undefined ? [g.drill] : []))).toEqual(['income', 'distribution', 'expenses', 'saving'])
    expect(v.breadcrumb).toEqual([{ label: copy.cashFlowsTabSummary, drill: null }])
  })

  it('Income tax is `taxPaid` alone, headed "Income tax", and never a drill; payroll tax is its own column, never in it', () => {
    const t = tableOf(cashFlowsView(input()))
    const income = leavesOf(t.columns).find((l) => l.id === 'income-tax')!
    expect(income.header).toBe(copy.workbenchColIncomeTax)
    // It sits straight under its band, no group of its own, so no header over it can drill.
    const band = t.columns.find((c) => c.kind === 'group' && c.id === 'out') as Extract<CfNode, { kind: 'group' }>
    expect(band.columns.some((c) => c.kind === 'leaf' && c.id === 'income-tax')).toBe(true)
    ROWS.forEach((r, k) => {
      expect(t.rows[k]!.cells['income-tax']!.value).toBe(r.taxPaid)
      expect(t.rows[k]!.cells['payroll']!.value).toBe(r.workingYear!.payrollTax)
      expect(r.taxPaid, '[test setup] the two figures differ').not.toBe(r.workingYear!.payrollTax)
    })
  })

  it('no column B9 does not emit: no total inside a drill, no goals, no federal/state split, and no Other inflows on a plan with no one-time money', () => {
    const headers = (columns: readonly CfNode[]): string[] => columns.flatMap((c) => [c.header, ...(c.kind === 'group' ? headers(c.columns) : [])])
    for (const drill of [null, 'income', 'distribution', 'expenses', 'saving'] as const) {
      const all = headers(tableOf(cashFlowsView(input({ drill }))).columns).join(' | ')
      expect(all).not.toMatch(drill === null ? /Goals|One-time money|Federal|State|FICA|Net flows/i : /Total|Goals|One-time money|Federal|State|FICA|Net flows/i)
    }
  })

  it('a column with nothing in any year is left out, never zero-filled; spending and income tax always stand', () => {
    const quiet = ROWS.map((r) =>
      distinctRow(r.t, {
        payByPerson: [0, 0],
        payTaxableByPerson: [0, 0],
        workingYear: undefined,
        leftOverCredit: 0,
        contribution: { taxable: 0, pretax: 0, roth: 0, hsa: 0 },
        conversion: 0,
        incomeNotKept: 0,
        spending: 0,
        taxPaid: 0,
      }),
    )
    const t = tableOf(cashFlowsView(input({ plan: ready(quiet) })))
    const ids = leafIds(t.columns)
    for (const gone of ['pay-0', 'pay-1', 'tax-on-pay', 'payroll', 'put-in-taxable', 'conversion']) expect(ids).not.toContain(gone)
    expect(ids).toContain('spending')
    expect(ids).toContain('income-tax')
    expect(t.rows[0]!.cells['spending']!.text).toBe('')
    // A group whose top fields are all empty, gone with them: Planned saving has nothing put in and no from-pay lines.
    expect(groupsOf(t.columns).map((g) => g.id)).not.toContain('saving')
  })

  it('the totals: a retired year worked by hand, a match in neither total, and the year the money runs out left blank and said so', () => {
    const none = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }
    // In: $30,000 of Social Security, $12,000 of pension and $25,000 of savings, $67,000. Out: $55,000 of spending, $5,000
    // of Medicare ($1,000 of it the surcharge), $2,000 of extras and $4,500 of tax, $66,500. $500 is left.
    const retired = (t: number, over: Partial<LedgerYearRow> = {}) =>
      distinctRow(t, {
        workingYear: undefined, payByPerson: [0, 0], socialSecurity: 30_000, otherIncomeByPerson: [{ gross: 12_000, taxable: 9_000 }, { gross: 0, taxable: 0 }],
        draw: { taxable: 0, pretax: 25_000, roth: 0 }, hsaSpend: 0, contribution: none, leftOverCredit: 0, spending: 55_000,
        premiums: { acaNet: 0, medicare: 5_000, irmaaSurcharge: 1_000, medicareExtras: 2_000 }, taxPaid: 4_500, incomeNotKept: 500, ...over,
      })
    const v = cashFlowsView(input({ plan: ready([retired(0), retired(1, { spending: 55_500, incomeNotKept: 0 }), retired(2, { ranOut: true, incomeNotKept: 0 })]) }))
    const cells = tableOf(v).rows.map((r) => ['total-in', 'total-out', 'not-kept'].map((id) => r.cells[id]!.text))
    expect(cells).toEqual([['~67,000', '~66,500', '~500'], ['~67,000', '~67,000', '~0'], ['~67,000', '', '']])
    expect(v.yearNotes).toContain(slots.cashFlowsYearNote(2028, `${copy.cashFlowsRunOutTotalsBlank} ${copy.cashFlowsRunOutAsked}`))
    expect(v.footnotes).toContain(copy.cashFlowsTotalsNote)
    expect(v.footnotes, 'no match, no word of one').not.toContain(copy.cashFlowsEmployerPartNote)
    expect(cashFlowsView(input()).footnotes).toContain(copy.cashFlowsEmployerPartNote)
    expect(cashFlowsView(input()).yearNotes.join(' ')).not.toContain(copy.cashFlowsRunOutTotalsBlank)
    // The same $500, saved: in Money out and in its own column, nothing left uncounted, and no pointer to the card.
    const both = cashFlowsView(input({ plan: ready([retired(0), retired(1, { incomeNotKept: 0, incomeLeft: 500, incomeSaved: 500 })]) }))
    expect(tableOf(both).rows.map((r) => ['total-in', 'total-out', 'kept-in-taxable', 'not-kept'].map((id) => r.cells[id]!.text))).toEqual([['~67,000', '~66,500', '', '~500'], ['~67,000', '~67,000', '~500', '~0']])
    expect(both.footnotes).toContain(copy.cashFlowsNotKeptWhere)
    const saved = cashFlowsView(input({ plan: ready([retired(0, { incomeNotKept: 0, incomeLeft: 500, incomeSaved: 500 })]) }))
    expect(saved.footnotes).not.toContain(copy.cashFlowsNotKeptWhere)
    // These rows convert and draw, so the note says savings helped pay for the conversion.
    expect(saved.yearNotes).toContain(slots.cashFlowsYearNote(2026, slots.workbenchRowIncomeSavedConverting('500')))
    // What the year lives on leaves both out: $42,000 of income, $500 of it saved or not kept.
    for (const over of [{}, { incomeNotKept: 0, incomeLeft: 500, incomeSaved: 500 }]) expect(keptIncome(retired(0, over))).toBe(41_500)
  })

  describe('the run-out year as paid, and the years after it', () => {
    const none = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }
    const noPremiums = { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 }
    const others = (gross: number) => [{ gross, taxable: gross }, { gross: 0, taxable: 0 }]
    const quiet = { workingYear: undefined, payByPerson: [0, 0], payTaxableByPerson: [0, 0], hsaSpend: 0, contribution: none, leftOverCredit: 0, conversion: 0, incomeNotKept: 0, loanPayments: 12_000 }
    // The run-out year asks $60,000 ($12,000 of it the loan) with $3,000 of tax and no premiums. It has $10,000 of other
    // income and the last $40,000 of savings: $50,000 less the $3,000 leaves $47,000 for spending, $13,000 short.
    const rows = [
      distinctRow(0, { ...quiet, socialSecurity: 0, otherIncomeByPerson: others(10_000), draw: { taxable: 0, pretax: 53_000, roth: 0 }, spending: 60_000, premiums: noPremiums, taxPaid: 3_000 }),
      distinctRow(1, { ...quiet, socialSecurity: 0, otherIncomeByPerson: others(10_000), draw: { taxable: 0, pretax: 40_000, roth: 0 }, spending: 60_000, premiums: noPremiums, taxPaid: 3_000, ranOut: true }),
    ]
    const later = { alive: [true, true], spendingAsked: 60_000, loanOwed: 12_000 }
    const after: LedgerAfterRunOut = {
      years: [
        { kind: 'run-out', t: 1, ...later, spendingPaid: 47_000, loanPaid: 12_000, shortBy: 13_000, unpaidBills: 0, incomeLeft: 0, hsaLeft: 2_500 },
        // $1,000 against $4,000 of premiums: $3,000 of them unpaid, nothing spent.
        { kind: 'retired', t: 2, ...later, socialSecurity: 0, otherIncomeByPerson: others(1_000), taxBilled: 0, premiums: { ...noPremiums, medicare: 4_000 }, spendingPaid: 0, loanPaid: 0, shortBy: 63_000, unpaidBills: 3_000, incomeLeft: 0 },
        // Social Security starts: $70,000 against $60,000 and $4,000, so $6,000 is left.
        { kind: 'retired', t: 3, ...later, socialSecurity: 60_000, otherIncomeByPerson: others(10_000), taxBilled: 0, premiums: { ...noPremiums, medicare: 4_000 }, spendingPaid: 60_000, loanPaid: 12_000, shortBy: 0, unpaidBills: 0, incomeLeft: 6_000 },
      ],
    }
    const run = (over: Partial<CashFlowsInput> = {}, a: LedgerAfterRunOut | null = after, rs = rows) => cashFlowsView(input({ plan: { ...ready(rs), after: a } as RunRows, ...over }))
    const texts = (v: CashFlowsView, ids: readonly string[]) => tableOf(v).rows.map((r) => ids.map((id) => r.cells[id]?.text ?? null))

    it('prints what was paid, the shortage, and a true zero; what is not counted as saved is blank in a year with a shortage; a column that fills only later is there', () => {
      const v = run()
      expect(texts(v, ['year', 'social-security', 'spending', 'medicare', 'total-in', 'total-out', 'not-kept', 'shortage', 'short-year'])).toEqual([
        ['2026', '', '60,000', '', '~63,000', '~63,000', '~0', '', ''],
        ['2027', '', '~47,000', '', '~50,000', '~50,000', '', '~13,000', copy.cashFlowsShortYear],
        ['2028', '', '~0', '~4,000', '~1,000', '~1,000', '', '~63,000', copy.shortageName],
        ['2029', '~60,000', '~60,000', '~4,000', '~70,000', '~64,000', '~6,000', '~0', ''],
      ])
      expect(v.csv).toContain('~63,000')
      // On a phone the word's own cell carries the Shortage column's figure: none in a year without one, or where the table
      // holds no such column. Never in the download, whose own column has it.
      const under = (over: Partial<CashFlowsInput>) => tableOf(run(over)).rows.map((r) => r.cells['short-year']!.under)
      for (const drill of [null, 'expenses'] as const) expect(under({ drill })).toEqual([undefined, [copy.shortageName, '~13,000'], ['~63,000'], undefined])
      expect(under({ drill: 'income' })).toEqual([undefined, undefined, undefined, undefined])
      expect(v.csv!.split(copy.shortageName + ',')).toHaveLength(2)
      expect(texts(run({ drill: 'expenses' }), ['spending', 'loan-payments', 'shortage'])).toEqual([['60,000', '12,000', ''], ['~47,000', '~12,000', '~13,000'], ['~0', '~0', '~63,000'], ['~60,000', '~12,000', '~0']])
      // The mark stands right after Age, wherever a later year is a row.
      for (const drill of [null, 'income', 'expenses'] as const) expect(leafIds(tableOf(run({ drill })).columns).slice(0, 3)).toEqual(['year', 'age', 'short-year'])
      expect(leafIds(tableOf(run({ drill: 'income' })).columns)).not.toContain('shortage')
      expect(tableOf(run({ drill: 'distribution' })).rows, 'a drill of savings has nothing past the run-out').toHaveLength(2)
      expect(tableOf(run({ tab: 'invested' })).rows).toHaveLength(2)
    })

    it('says what those years hold and leave out, and which bills went unpaid', () => {
      const v = run()
      for (const n of [[copy.cashFlowsSpendingPaidNote, copy.cashFlowsShortageNote, copy.cashFlowsNotKeptBlankNote].join(' '), copy.afterRunOutNote, copy.afterRunOutUnpaidNote, copy.afterRunOutClaimNote, slots.afterRunOutHsaNote('2,500')]) expect(v.footnotes).toContain(n)
      expect(v.csv).toContain(copy.afterRunOutUnpaidNote)
      expect(v.footnotes).not.toContain(copy.afterRunOutOneTimeNote)
      expect(run({ drill: 'expenses' }).footnotes).toContain(copy.cashFlowsLoanPaidPartNote)
      // The drill has no “Not counted as saved” column, so its note does not name it.
      expect(run({ drill: 'expenses' }).footnotes).toContain(`${copy.cashFlowsSpendingPaidNote} ${copy.cashFlowsShortageNote}`)
      // Every bill and payment met: nothing left to carry.
      const met: LedgerAfterRunOut = { years: after.years.map((y) => (y.kind === 'working' ? y : { ...y, unpaidBills: 0, loanPaid: y.loanOwed })) }
      expect(run({}, met).footnotes).not.toContain(copy.afterRunOutUnpaidNote)
      expect(v.yearNotes).toContain(slots.cashFlowsYearNote(2028, copy.cashFlowsBillsUnpaid))
      expect(v.yearNotes).toContain(slots.cashFlowsYearNote(2028, copy.cashFlowsLoanUnpaid))
      expect(v.yearNotes.join(' ')).not.toContain(copy.cashFlowsRunOutTotalsBlank)
    })

    it('one-time money is named only where it had not arrived by the run-out; the HSA is named with no later year to follow', () => {
      const meta: TableMeta = { ...META, oneTime: [{ name: 'Aunt Jo’s estate', kind: 'gift' }] }
      const withMoney = (first: number) => rows.map((r) => ({ ...r, oneTimeInByItem: [r.ranOut ? 0 : first] }))
      const notes = (first: number) => cashFlowsView(input({ plan: { ...ready(withMoney(first)), meta, after } as RunRows })).footnotes
      expect(notes(5_000)).not.toContain(copy.afterRunOutOneTimeNote)
      expect(notes(0)).toContain(copy.afterRunOutOneTimeNote)
      const lastYear = run({}, { years: after.years.slice(0, 1) })
      expect(lastYear.footnotes).toContain(slots.afterRunOutHsaNote('2,500'))
      expect(lastYear.footnotes).not.toContain(copy.afterRunOutNote)
    })

    it('a run-out year that paid nothing prints 0 beside the what-if, and one with income left keeps it in its own column', () => {
      const first = after.years[0]!
      if (first.kind !== 'run-out') throw new Error('[test setup]')
      const nothing: LedgerAfterRunOut = { years: [{ ...first, spendingPaid: 0, loanPaid: 0, shortBy: 63_000, unpaidBills: 3_000 }] }
      const offers = { working: null, kept: [], recommended: false, paired: 'Work to 63' }
      const pair = run({ offers, pick: 'paired', other: { ...ready(rows), after: nothing } as RunRows, otherName: 'Work to 63', pairedColumns: ['spending'] }, nothing)
      expect(tableOf(pair).rows.slice(-2).map((r) => r.cells['spending']!.text)).toEqual(['~0', '~0'])
      const left = run({}, { years: [{ ...first, spendingPaid: 60_000, shortBy: 0, incomeLeft: 900 }] })
      expect(tableOf(left).rows[1]!.cells['not-kept']!.text).toBe('~900')
      expect(left.yearNotes.join(' '), 'no sentence sets it against spending alone').not.toContain('900')
    })

    it('a care cost shows as entered before the run-out, and never as a part of a run-out year that could not pay it', () => {
      const care = rows.map((r) => ({ ...r, careCost: 50_000 }))
      const v = run({ drill: 'expenses' }, after, care)
      expect(texts(v, ['spending', 'care']).slice(0, 3)).toEqual([['60,000', '~50,000'], ['~47,000', ''], ['~0', '']])
      expect(v.footnotes).toContain(copy.cashFlowsCareAfterRunOutNote)
      expect(run({ drill: 'expenses' }).footnotes).not.toContain(copy.cashFlowsCareAfterRunOutNote)
      // Care that starts in the run-out year draws no column, so the Summary says where it is; care before it does not need that.
      const starts = rows.map((r) => (r.ranOut ? { ...r, careCost: 50_000 } : r))
      expect(run({}, after, starts).footnotes).toContain(copy.cashFlowsCareAfterRunOutNote)
      expect(run({}, after, rows.map((r) => (r.ranOut ? r : { ...r, careCost: 50_000 }))).footnotes).not.toContain(copy.cashFlowsCareAfterRunOutNote)
    })

    it('a year from the run-out on says how much of its Shortage is long-term care, on the Summary and the Expenses drill alone', () => {
      const [first, second, third] = after.years
      if (first?.kind !== 'run-out' || second?.kind !== 'retired' || third?.kind !== 'retired') throw new Error('[test setup]')
      // 2028: $40,000 of the $63,000 is care. 2029: care costs more than the $5,000 the year lacks, so it is all of it.
      const cared: LedgerAfterRunOut = { years: [first, { ...second, careCost: 40_000 }, { ...third, careCost: 40_000, shortBy: 5_000, spendingPaid: 55_000, incomeLeft: 0 }, { ...third, t: 4, careCost: 40_000 }] }
      const notes = (v: CashFlowsView) => v.yearNotes.filter((n) => n.includes('long-term care'))
      const said = [slots.cashFlowsYearNote(2028, slots.cashFlowsCareShortage('40,000')), slots.cashFlowsYearNote(2029, slots.cashFlowsCareShortage(null))]
      expect(notes(run({}, cared)), 'a care year with no shortage says nothing').toEqual(said)
      expect(notes(run({ drill: 'expenses' }, cared))).toEqual(said)
      expect(notes(run({ drill: 'income' }, cared))).toEqual([])
      expect(run({}, cared).footnotes).toContain(copy.cashFlowsCareAfterRunOutNote)
      expect(notes(run())).toEqual([])
      // The run-out year's own care cost is on its row: $13,000 short, $12,960 of it care, never rounded up to the whole.
      const starts = rows.map((r) => (r.ranOut ? { ...r, careCost: 12_960 } : r))
      expect(notes(run({}, after, starts))).toEqual([slots.cashFlowsYearNote(2027, slots.cashFlowsCareShortage('12,960'))])
    })

    it('beside the what-if, a run-out year that can’t pay its tax and premiums says so, and whose it is', () => {
      const first = after.years[0]!
      if (first.kind !== 'run-out') throw new Error('[test setup]')
      const unpaid: LedgerAfterRunOut = { years: [{ ...first, spendingPaid: 0, loanPaid: 0, shortBy: 63_000, unpaidBills: 3_000 }] }
      const pair = (a: LedgerAfterRunOut, b: LedgerAfterRunOut) =>
        run({ offers: { working: null, kept: [], recommended: false, paired: 'Work to 63' }, pick: 'paired', other: { ...ready(rows), after: b } as RunRows, otherName: 'Work to 63' }, a).yearNotes.filter((n) => n.endsWith(copy.cashFlowsBillsUnpaid))
      const [plan, whatIf] = [copy.workbenchRailPlanLabel, 'Work to 63'].map((n) => slots.cashFlowsPairedYearNote(2027, n, copy.cashFlowsBillsUnpaid))
      expect(pair(unpaid, unpaid)).toEqual([plan, whatIf])
      expect(pair(after, unpaid)).toEqual([whatIf])
      expect(pair(after, after)).toEqual([])
    })

    it('the Summary pins its two totals, and no other column', () => {
      expect(leavesOf(tableOf(run()).columns).filter((l) => l.pin).map((l) => l.id)).toEqual(['total-out', 'not-kept'])
    })

    it('a purchase from the run-out year on is inside Spending and Shortage alone, and a note says so only where one falls there', () => {
      const bought = rows.map((r) => ({ ...r, purchaseCost: 5_000 }))
      const at = (years: readonly number[]) => ({ plan: { ...ready(bought, { ...META, purchaseYears: years }), after } as RunRows })
      expect(texts(run({ ...at([0, 1]), drill: 'expenses' }), ['spending', 'purchases']).slice(0, 3)).toEqual([['60,000', '5,000'], ['~47,000', ''], ['~0', '']])
      // One in the run-out year, or in a year after it, which no row can say.
      for (const years of [[0, 1], [3]]) expect(run(at(years)).footnotes, String(years)).toContain(copy.cashFlowsPurchasesAfterRunOutNote)
      expect(run(at([0])).footnotes).not.toContain(copy.cashFlowsPurchasesAfterRunOutNote)
      expect(run().footnotes).not.toContain(copy.cashFlowsPurchasesAfterRunOutNote)
    })

    it('beside the what-if, a purchase’s year says so: once where both hold it, else whose it is', () => {
      const bought = rows.map((r) => (r.t === 0 ? { ...r, purchaseCost: 38_000 } : r))
      const withCar = ready(bought, { ...META, oneOffPurchases: [38_000] })
      const pair = (plan: RunRows, other: RunRows) =>
        run({ plan, offers: { working: null, kept: [], recommended: false, paired: 'Buy a car' }, pick: 'paired', other, otherName: 'Buy a car' }).yearNotes.filter((n) => n.includes('for purchases'))
      const note = slots.workbenchRowPurchases('38,000', false)
      const first = META.startCalendarYear
      expect(pair(withCar, withCar)).toEqual([slots.cashFlowsYearNote(first, note)])
      expect(pair(ready(rows), withCar)).toEqual([slots.cashFlowsPairedYearNote(first, 'Buy a car', note)])
      expect(pair(ready(rows), ready(rows))).toEqual([])
    })

    it('a Medicare surcharge in the first two later years names the year whose income set it, and in no later one', () => {
      const [first, second, third] = after.years
      const surcharge = (y: LedgerYearAfterRunOut | undefined, t: number) => {
        if (y?.kind !== 'retired') throw new Error('[test setup] a later year with nobody working')
        return { ...y, t, premiums: { ...y.premiums, irmaaSurcharge: 1_500 } }
      }
      const v = run({}, { years: [first!, surcharge(second, 2), surcharge(third, 3), surcharge(third, 4)] })
      // The run-out is 2027: 2028 looks back to 2026, 2029 to 2027, and 2030 to a year with no savings.
      expect(v.yearNotes.filter((n) => n.includes('surcharge'))).toEqual([slots.cashFlowsYearNote(2028, slots.afterRunOutSurcharge(2026)), slots.cashFlowsYearNote(2029, slots.afterRunOutSurcharge(2027))])
    })

    it('never says more came in than a short year spent, nor prints the asked figure beside the what-if', () => {
      const claims = rows.map((r) => (r.ranOut ? { ...r, incomeNotKept: 900 } : r))
      expect(run({}, after, claims).yearNotes.join(' ')).not.toContain('900')
      const offers = { working: null, kept: [], recommended: false, paired: 'Work to 63' }
      const maps = run({ tab: 'maps', maps: { t: 1, choice: 'flow' } }, after, claims)
      expect(maps.yearNotes.join(' ')).not.toContain('900')
      const pair = run({ offers, pick: 'paired', other: { ...ready(rows), after } as RunRows, otherName: 'Work to 63', pairedColumns: ['spending'] })
      expect(tableOf(pair).rows.slice(-2).map((r) => r.cells['spending']!.text)).toEqual(['~47,000', '~47,000'])
      expect(pair.footnotes).toContain(copy.cashFlowsSpendingPaidNote)
      expect(run({ offers, pick: 'paired', other: { ...ready(rows), after } as RunRows, otherName: 'Work to 63', pairedColumns: ['income-tax'] }).footnotes).not.toContain(copy.cashFlowsSpendingPaidNote)
      // The what-if's run-out year has someone working, so its Spending is what the year needed: each side is named.
      const mixed = run({ offers, pick: 'paired', other: ready(rows), otherName: 'Work to 63', pairedColumns: ['spending'] })
      expect(mixed.footnotes).not.toContain(copy.cashFlowsSpendingPaidNote)
      for (const [name, paid] of [[copy.workbenchRailPlanLabel, true], ['Work to 63', false]] as const) expect(mixed.footnotes).toContain(slots.cashFlowsPairedRunOutSpending(2027, name, paid))
    })

    it('a list that could not be read, and a run-out while someone works, leave the totals blank and say so; money shut until 59½ shows no later year', () => {
      const unread = run({}, { unread: true, reason: 'x' })
      const working = run({}, { years: [{ kind: 'working', t: 1, alive: [true, true], payByPerson: [30_000, 0], otherIncomeByPerson: others(0), socialSecurity: 0, hsaLeft: 0 }, { kind: 'working', t: 2, alive: [true, false], payByPerson: [30_000, 0], otherIncomeByPerson: others(0), socialSecurity: 0 }] })
      for (const v of [unread, working]) {
        expect(tableOf(v).rows[1]!.cells['total-out']!.text).toBe('')
        expect(v.yearNotes).toContain(slots.cashFlowsYearNote(2027, `${copy.cashFlowsRunOutTotalsBlank} ${copy.cashFlowsRunOutAsked}`))
      }
      expect(run({ drill: 'expenses' }, { unread: true, reason: 'x' }).yearNotes).toContain(slots.cashFlowsYearNote(2027, copy.cashFlowsRunOutAsked))
      expect(run({ drill: 'expenses' }).yearNotes.join(' ')).not.toContain(copy.cashFlowsRunOutAsked)
      expect(tableOf(unread).rows).toHaveLength(2)
      expect(texts(working, ['year', 'pay-0', 'spending', 'total-out', 'short-year'])[2]).toEqual(['2028', '~30,000', '', '', copy.cashFlowsNotWorkedOut])
      expect(working.yearNotes).toContain(slots.cashFlowsYearNote(2028, slots.workbenchRowSurvivor('Sam', false)))
      const held = run({}, after, rows.map((r) => (r.ranOut ? { ...r, heldAtRunOut: 90_000 } : r)))
      expect(tableOf(held).rows).toHaveLength(2)
      expect(tableOf(held).rows[1]!.cells['shortage']!.text).toBe('~13,000')
      expect(held.footnotes).not.toContain(copy.afterRunOutNote)
    })
  })

  it('a short year prints its word, not a figure; the column is there only when a year runs short', () => {
    const short = [distinctRow(0), distinctRow(1, { ranOut: true })]
    const t = tableOf(cashFlowsView(input({ plan: ready(short) })))
    expect(t.rows.map((r) => r.cells['short-year']!.text)).toEqual(['', copy.cashFlowsShortYear])
    expect(leafIds(tableOf(cashFlowsView(input())).columns)).not.toContain('short-year')
  })

  it('the figures print on the table’s grain with "~", the direction in each header’s words; a short left over in parentheses; year 0’s entered figures exact; Age is both ages', () => {
    const t = tableOf(cashFlowsView(input()))
    const r0 = ROWS[0]!
    expect(t.rows[0]!.cells['pay-0']!.text).toBe(r0.payByPerson[0]!.toLocaleString('en-US'))
    expect(t.rows[1]!.cells['pay-0']!.text).toBe(`~${ROWS[1]!.payByPerson[0]!.toLocaleString('en-US')}`)
    expect(t.rows[0]!.cells['draw-taxable']!.text).toBe(`~${r0.draw.taxable.toLocaleString('en-US')}`)
    expect(leavesOf(t.columns).find((l) => l.id === 'draw-taxable')!.header).toBe(slots.workbenchPairTakenFrom(copy.workbenchSourceTaxable))
    expect(t.rows[0]!.cells['put-in-roth']!.text).toBe(`~${r0.contribution.roth.toLocaleString('en-US')}`)
    const short = distinctRow(1, { workingYear: { ...ROWS[1]!.workingYear!, leftOver: -1234 } })
    const drilled = tableOf(cashFlowsView(input({ plan: ready([ROWS[0]!, short]), drill: 'saving' })))
    expect(drilled.rows[1]!.cells['left-over']).toEqual({ text: '(~1,234)', value: -1234 })
    expect(t.rows.map((r) => r.cells['year']!.text)).toEqual(['2026', '2027'])
    expect(t.rows.map((r) => r.cells['age']!.text)).toEqual(['60/58', '61/59'])
  })

  it('a drill this run cannot make reads the Summary', () => {
    // Every premium is on the Summary itself, so Expenses drills only for an income surcharge or a loan.
    const noExtras = ROWS.map((r) => distinctRow(r.t, { premiums: { ...r.premiums, irmaaSurcharge: 0 } }))
    const v = cashFlowsView(input({ plan: ready(noExtras), drill: 'expenses' }))
    expect(v.breadcrumb).toEqual([{ label: copy.cashFlowsTabSummary, drill: null }])
    expect(leafIds(tableOf(v).columns)).toContain('income-tax')
  })
})

describe('cashFlowsView — an inheritance or gift (gap 5’s U5): Other inflows, kept in taxable, and the Additions line', () => {
  // Two items: the first lands in year 1 ($250,000), the second in year 0 ($40,000); each year's total is its item's.
  const ONE_TIME_META: TableMeta = { ...META, oneTime: [{ name: 'Aunt Jo’s estate', kind: 'gift' }, { name: 'Dad’s gift', kind: 'gift' }] }
  const rows = [distinctRow(0, { oneTimeIn: 40_000, oneTimeInByItem: [0, 40_000] }), distinctRow(1, { oneTimeIn: 250_000, oneTimeInByItem: [250_000, 0] })]
  const withOneTime = (r: LedgerYearRow): Record<string, number> => ({
    ...oracle(r),
    'other-inflows': r.oneTimeIn!,
    'other-inflows-0': r.oneTimeInByItem![0]!,
    'other-inflows-1': r.oneTimeInByItem![1]!,
    'one-time-kept': r.oneTimeIn!,
    // In and straight back out into savings, so it raises both totals and leaves what is not kept alone.
    'total-in': oracle(r)['total-in']! + r.oneTimeIn!,
    'total-out': oracle(r)['total-out']! + r.oneTimeIn!,
  })
  const view = (over: Partial<CashFlowsInput> = {}) => cashFlowsView(input({ plan: ready(rows, ONE_TIME_META), ...over }))

  it('the top: Other inflows after Planned distribution in the in band, one column (`oneTimeIn`), drillable; its note under the table', () => {
    const v = view()
    const t = tableOf(v)
    const band = t.columns.find((c) => c.kind === 'group' && c.id === 'in') as Extract<CfNode, { kind: 'group' }>
    expect(band.columns.map((c) => c.id)).toEqual(['income', 'distribution', 'other', 'total-in'])
    const other = band.columns[2] as Extract<CfNode, { kind: 'group' }>
    expect([other.header, other.drill]).toEqual([copy.cashFlowsGroupOther, 'other'])
    expect(leafIds(other.columns)).toEqual(['other-inflows'])
    expect(leavesOf(other.columns)[0]!.header).toBe(copy.cashFlowsColOneTime)
    expectOneFieldPerCell(v, withOneTime, rows)
    // Year 0's amount is the household's own figure, exact; a later year's carries the projection mark.
    expect(t.rows.map((r) => r.cells['other-inflows']!.text)).toEqual(['40,000', '~250,000'])
    expect(v.footnotes).toContain(copy.cashFlowsOneTimeNote)
  })

  it('its drill names each item by the household’s own words, beside the total; the breadcrumb names Other inflows', () => {
    const v = view({ drill: 'other' })
    const t = tableOf(v)
    expect(leafIds(t.columns)).toEqual(['year', 'age', 'other-inflows', 'other-inflows-0', 'other-inflows-1'])
    expect(leavesOf(t.columns).slice(2).map((l) => l.header)).toEqual([copy.cashFlowsColOneTime, 'Aunt Jo’s estate', 'Dad’s gift'])
    // Each item's own field in its own year; a year it doesn't come prints blank (a $0 is never zero-filled).
    expect(t.rows.map((r) => [r.cells['other-inflows']!.value, r.cells['other-inflows-0']!.value, r.cells['other-inflows-1']!.value])).toEqual([
      [40_000, null, 40_000],
      [250_000, 250_000, null],
    ])
    expect(v.breadcrumb).toEqual([
      { label: copy.cashFlowsTabSummary, drill: null },
      { label: copy.cashFlowsGroupOther, drill: 'other' },
    ])
    expect(v.footnotes).toContain(copy.cashFlowsOneTimeNote)
  })

  it('Planned saving’s drill carries the same total kept in taxable (`one-time-kept`), after build 2’s credit', () => {
    const v = view({ drill: 'saving' })
    const ids = leafIds(tableOf(v).columns)
    expect(ids.slice(-2)).toEqual(['kept-in-taxable', 'one-time-kept'])
    expect(leavesOf(tableOf(v).columns).at(-1)!.header).toBe(copy.cashFlowsColOneTimeKept)
    expectOneFieldPerCell(v, withOneTime, rows)
  })

  it('Accounts → Additions to accounts: a taxable line from inheritances and gifts, after the taxable deposits, with the note', () => {
    const v = view({ tab: 'accounts', accounts: 'deposits' })
    const t = tableOf(v)
    expect(leafIds(t.columns)).toEqual(['year', 'age', 'taxable', 'one-time-taxable', 'pretax', 'roth', 'hsa'])
    expect(leavesOf(t.columns)[3]!.header).toBe(copy.cashFlowsColOneTimeTaxable)
    rows.forEach((r, k) => expect(t.rows[k]!.cells['one-time-taxable']!.value).toBe(r.oneTimeIn))
    expect(v.footnotes).toContain(copy.cashFlowsOneTimeNote)
  })

  it('a run carrying items none of which count (every year 0, its heir dead or the money run out first): no column, no drill, no line, no note', () => {
    const none = rows.map((r) => ({ ...r, oneTimeIn: 0, oneTimeInByItem: [0, 0] }))
    for (const over of [{}, { drill: 'saving' as const }, { tab: 'accounts' as const, accounts: 'deposits' as const }]) {
      const v = cashFlowsView(input({ plan: ready(none, ONE_TIME_META), ...over }))
      expect(leafIds(tableOf(v).columns).filter((id) => /other-inflows|one-time/.test(id))).toEqual([])
      expect(v.footnotes).not.toContain(copy.cashFlowsOneTimeNote)
    }
    // A drill the run cannot make reads the Summary.
    expect(cashFlowsView(input({ plan: ready(none, ONE_TIME_META), drill: 'other' })).breadcrumb).toEqual([{ label: copy.cashFlowsTabSummary, drill: null }])
  })
})

describe('cashFlowsView — Accounts', () => {
  it('each table switcher’s table: a column per bucket (pre-tax per person), each one field; the ending Total is the engine’s own sum, said so', () => {
    for (const table of ['end', 'deposits', 'withdrawals', 'rmd', 'conversions'] as const) {
      const v = cashFlowsView(input({ tab: 'accounts', accounts: table }))
      expect(v.accountsSelect?.value).toBe(table)
      expect(v.breadcrumb).toBeNull()
      expect(leafIds(tableOf(v).columns).slice(2), table).toEqual(Object.keys(accountsOracle(table, ROWS[0]!)))
      expectOneFieldPerCell(v, (r) => accountsOracle(table, r))
      expect(v.footnotes.includes(copy.cashFlowsEndTotalNote), table).toBe(table === 'end')
      // With no inherited IRA beside them, the bucket columns are the whole table and sit under no group's name.
      expect(tableOf(v).columns.some((c) => c.kind === 'group'), table).toBe(false)
    }
  })
})

describe('cashFlowsView — Loan balances', () => {
  const loan = { id: 'loan-car', name: 'Car loan', owner: 'both' as const, balance: 12_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0, monthlyPayment: 500 }

  it('is offered only with a loan; a column a loan, 0 once paid off, blank before its balance was entered; the notes say what it assumes', () => {
    const loans = [loan, { ...loan, id: 'loan-boat', name: 'Boat loan', balanceYear: 2027 }]
    // $12,000 at 0% and $500 a month: $6,000 owed at the end of the first year, nothing at the end of the second.
    const v = cashFlowsView(input({ tab: 'accounts', accounts: 'loans', loans }))
    const t = tableOf(v)
    expect(leavesOf(t.columns).slice(2).map((l) => l.header)).toEqual(['Car loan', 'Boat loan'])
    expect(t.rows.map((r) => [r.cells['loan-loan-car']!.text, r.cells['loan-loan-boat']!.text])).toEqual([['~6,000', ''], ['~0', `~${Math.floor(6_000 / 1.0241).toLocaleString('en-US')}`]])
    expect(v.footnotes).toEqual([copy.cashFlowsWorkedOutNote, copy.cashFlowsLoanBalancesNote, copy.cashFlowsLoanBalancesBlankNote])
    // A what-if that raises a payment says which month it counts from; the plan's own payment, and a loan it adds, don't.
    const planLoans = [{ ...loan, monthlyPayment: 400 }]
    const notesBeside = (over: Partial<CashFlowsInput>) => cashFlowsView(input({ tab: 'accounts', accounts: 'loans', loans: [loan], ...over })).footnotes
    expect(notesBeside({ planLoans })).toContain(copy.cashFlowsLoanBalancesRaisedNote)
    expect(notesBeside({ planLoans: [loan] })).not.toContain(copy.cashFlowsLoanBalancesRaisedNote)
    expect(notesBeside({ planLoans: [] })).not.toContain(copy.cashFlowsLoanBalancesRaisedNote)
    expect(v.sourceKey).toEqual([])
    expect(v.csvName).toBe('cash-flows-loans-your-plan-steady.csv')
    expect(cashFlowsView(input({ tab: 'accounts', accounts: 'loans', loans: [loan] })).footnotes).not.toContain(copy.cashFlowsLoanBalancesBlankNote)
    // The words over it, on the page and closing its file: no market, no stop and no spending, in either future.
    const over = [copy.cashFlowsLoanBalancesWhat, lifespansLine(META.people), slots.cashFlowsAgesKey(META.people.map((p) => p.label))]
    for (const future of ['steady', 'rough'] as const) {
      const w = cashFlowsView(input({ tab: 'accounts', accounts: 'loans', loans: [loan], future, plan: ready(ROWS, { ...META, track: 'floor' }) }))
      expect(w.lines).toEqual(over)
      expect(w.caption).toBe(copy.cashFlowsLoanBalancesWhat)
      expect(w.csv).toContain(copy.cashFlowsLoanBalancesWhat)
      expect(w.csv).not.toContain(copy.workbenchSteadyWhatFile)
    }
    // The notes by year keep the first death and the run-out alone; Ending balance's list on the same rows has more.
    const last = [distinctRow(0), distinctRow(1, { alive: [false, true], rolledOver: true, rmdToTaxable: 5_000, ranOut: true, heldAtRunOut: 3_000 })]
    const notesOn = (accounts: AccountsTable) => cashFlowsView(input({ tab: 'accounts', accounts, loans: [loan], plan: ready(last) })).yearNotes
    expect(notesOn('loans')).toEqual([slots.workbenchRowSurvivor(META.people[1]!.mid, META.people[1]!.you), copy.workbenchRowRanOut].map((n) => slots.cashFlowsYearNote(2027, n)))
    expect(notesOn('end').length).toBeGreaterThan(2)
    // A payoff the run-out year couldn't make: that loan's cell is blank there, and the note says why. One it made shows $0.
    const paidIn2027 = { ...loan, balance: 24_000, payoffYear: 2027 }
    const other = { ...paidIn2027, id: 'loan-boat', name: 'Boat loan' }
    const ranOut = (first: object) => cashFlowsView(input({ tab: 'accounts', accounts: 'loans', loans: [paidIn2027, other], plan: { ...ready(last), after: { years: [{ kind: 'run-out', t: 1, ...first }] } } as unknown as RunRows }))
    const missed = ranOut({ payoffsMissed: ['loan-car'] })
    expect(tableOf(missed).rows.map((r) => r.cells['loan-loan-car']!.text)).toEqual(['~18,000', ''])
    expect(tableOf(missed).rows[1]!.cells['loan-loan-boat']!.text, 'the other loan was paid off').toBe('~0')
    expect(missed.footnotes).toContain(slots.cashFlowsLoanBalancesMissed(['Car loan'], 2027))
    expect(missed.footnotes).not.toContain(copy.cashFlowsLoanBalancesBlankNote)
    expect(tableOf(ranOut({})).rows.map((r) => r.cells['loan-loan-car']!.text)).toEqual(['~18,000', '~0'])
    // Opened in a later year, the lines name the year the plan starts in; two loans of one name are numbered.
    const aged = cashFlowsView(input({ tab: 'accounts', accounts: 'loans', loans: [loan, { ...loan, id: 'loan-car-2' }], wallCalendarYear: 2028 }))
    expect(aged.lines).toContain(slots.workbenchAged(2026))
    expect(leavesOf(tableOf(aged).columns).slice(2).map((l) => l.header)).toEqual(['Car loan (1)', 'Car loan (2)'])
    const none = cashFlowsView(input({ tab: 'accounts', accounts: 'loans' }))
    expect(none.accountsSelect!.value).toBe('end')
    expect(none.accountsSelect!.items.map((i) => i.value)).not.toContain('loans')
  })
})

describe('cashFlowsView — Net Worth', () => {
  const zero = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }
  const at = (t: number, taxable: number, over: Partial<LedgerYearRow> = {}) => distinctRow(t, { end: { ...zero, taxable }, ...over })
  const house = { id: 'house', kind: 'homeSale' as const, name: 'The house', year: 2027, amountReal: 100_000, soldForReal: 500_000, paidDollars: 1, mainHome: true, nextHomeReal: 400_000 }
  const car = { id: 'car', name: 'Car loan', owner: 'both' as const, balance: 12_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0, monthlyPayment: 500 }
  const tab = (draft: Partial<ScenarioDraft>, rows: readonly LedgerYearRow[], over: Partial<CashFlowsInput> = {}) =>
    cashFlowsView(input({ tab: 'net-worth', plan: ready(rows), netWorth: { draft: { ...DEV_SEEDS.retired, ...draft }, runInflows: draft.oneTimeInflows ?? [], loans: [car], timeAxis: 'years' }, ...over }))

  it('with no home it asks for one, with its door, and prints no figure; a read-only tab offers no door', () => {
    const v = tab({}, [at(0, 1)])
    expect(v.body).toMatchObject({ kind: 'state', words: copy.netWorthAsk, door: { target: { kind: 'home-kept' } } })
    expect([v.csv, v.netWorth]).toEqual([null, null])
    expect(tab({}, [at(0, 1)], { readOnly: true }).body).not.toHaveProperty('door')
  })

  it('a column a part, a debt in parentheses, an entered worth with no "~"; the chart’s parts and line are the table’s figures', () => {
    const v = tab({ oneTimeInflows: [house] }, [at(0, 200_000), at(1, 290_000)])
    const { columns, rows } = tableOf(v)
    expect(leafIds(columns)).toEqual(['year', 'age', 'savings', 'home-house', 'next-house', 'loan-car', 'net-worth'])
    expect(rows.map((r) => leafIds(columns).slice(2).map((id) => r.cells[id]!.text))).toEqual([
      ['~200,000', '500,000', '0', '(~6,000)', '~694,000'],
      ['~290,000', '0', '400,000', '~0', '~690,000'],
    ])
    expect(v.netWorth!.line.points.map((p) => p.value)).toEqual([694_000, 690_000])
    expect(v.netWorth!.sources.map((s) => [s.id, s.points.map((p) => p.value + 0)])).toEqual([['savings', [200_000, 290_000]], ['homes', [500_000, 400_000]], ['loans', [-6_000, 0]]])
    expect(v.netWorth!.ranOut).toBeNull()
    expect(v.csvName).toBe('cash-flows-net-worth-your-plan-steady.csv')
    for (const line of [copy.netWorthNeverSells, copy.netWorthOtherHome]) expect(v.tableNotes).toContain(line)
    expect(v.csv).toContain(copy.netWorthNeverSells)
    expect(v.breadcrumb).toEqual([{ label: copy.cashFlowsTabNetWorth, drill: null }])
  })

  it('a plan that runs out: the year is marked on the chart and in the table, and the line over the chart, and the file, say no home is sold', () => {
    const v = tab({ homeKept: { worthReal: 500_000, asOf: 20_810 } }, [at(0, 5_000), at(1, 0, { ranOut: true })], { netWorth: { draft: { ...DEV_SEEDS.retired, homeKept: { worthReal: 500_000, asOf: 20_810 } }, runInflows: [], loans: [], timeAxis: 'years' } })
    expect(v.netWorth!.lead).toBe(slots.netWorthRanOut(2027, true))
    expect(v.csv).toContain(slots.netWorthRanOut(2027, true))
    expect(v.netWorth!.ranOut).toEqual({ year: 2027, label: copy.rdRanOutBand })
    expect(tableOf(v).rows.map((r) => r.cells['short-year']!.text)).toEqual(['', copy.cashFlowsShortYear])
    // On a phone the word's own cell carries the year's net worth.
    expect(tableOf(v).rows.map((r) => r.cells['short-year']!.under)).toEqual([undefined, [copy.netWorthTotal, '~500,000']])
    expect(v.tableNotes).not.toContain(copy.netWorthOtherHome)
  })

  it('a home sold, no next one, and then the money runs out: no home is left, so the line names the year alone', () => {
    const sold = { ...house, nextHomeReal: 0 }
    const v = tab({ oneTimeInflows: [sold] }, [at(0, 5_000), at(1, 3_000), at(2, 0, { ranOut: true })])
    expect(v.netWorth!.lead).toBe('In this future, the money ran out in 2028.')
    // The same plan without that "no next home" still counts one after the sale.
    expect(tab({ oneTimeInflows: [house] }, [at(0, 5_000), at(1, 3_000), at(2, 0, { ranOut: true })]).netWorth!.lead).toBe(slots.netWorthRanOut(2028, true))
  })

  it('on the engine’s own run: the home sold once both are in a care home, in the year a loan is paid off early; it counts as a home or as savings, never as both', () => {
    const base: ScenarioDraft = {
      ...DEV_SEEDS.retired,
      enteredAccounts: DEV_SEEDS.retired.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! * 2 })),
      longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 60_000, years: 2 }, { kind: 'nursing-home', yearlyCost: 60_000, years: 2 }],
      careHomeChanges: { homeSale: { soldForReal: 600_000, amountReal: 600_000, paidDollars: 150_000, mainHome: true } },
    }
    const metaOf = (d: ScenarioDraft) => {
      const table = buildTableBase(d, undefined, 'entered')
      if (table.kind === 'withheld') throw new Error(table.reason)
      return tableRequestsOn(d, table, d).meta
    }
    const T = Math.max(...metaOf(base).people.map((p) => p.lastAge - p.currentAge)) - 1
    expect(T, 'both are in a care home from here').toBe(25)
    const mortgage = { id: 'm', name: 'Mortgage', owner: 'both' as const, balance: 200_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 1_100, payoffYear: 2026 + T }
    const draft: ScenarioDraft = { ...base, loans: [mortgage] }
    const params = { ...buildSpineParams(draft)!, paths: 1 }
    const out = simulate(params, draft.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    const rows = out.distribution.ledgerRows!
    expect(rows.some((r) => r.ranOut), '[test setup] the money lasts').toBe(false)
    const v = cashFlowsView(input({ tab: 'net-worth', plan: ready(rows, metaOf(draft)), netWorth: { draft, runInflows: [], loans: [mortgage], timeAxis: 'years' } }))
    const cell = (t: number, id: string) => tableOf(v).rows[t]!.cells[id]!.value
    const savings = (t: number) => Math.floor(Object.values(rows[t]!.end).reduce((a, b) => a + b, 0))
    // By hand, on the closed form: 200,000 × 1.005^300 − 1,100 × (1.005^300 − 1) / 0.005 = $130,700.60 owed after December
    // 2050's payment. Prices rise 2.41% a year through 2035 and 2.4% after (the 2026 Trustees Report), so 2050's are
    // 1.0241^9 × 1.024^15 of today's: $73,908.94, and paid off the next year, over one more 1.024, $72,176.70. The last
    // year of payments is $13,200 over 2050's: $7,464.37.
    expect([T - 1, T, T + 1].map((t) => [cell(t, 'home-care'), cell(t, 'loan-m')])).toEqual([[600_000, -73_908], [0, 0], [0, 0]])
    expect([T - 1, T, T + 1].map((t) => cell(t, 'net-worth'))).toEqual([savings(T - 1) + 600_000 - 73_908, savings(T), savings(T + 1)])
    // The run takes the $600,000 in, and pays what is still owed, in that one year.
    expect(rows.map((r) => r.oneTimeInByItem?.[0] ?? 0).flatMap((x, t) => (x > 0 ? [[t, Math.round(x)]] : []))).toEqual([[T, 600_000]])
    expect([rows[T - 1]!, rows[T]!, rows[T + 1]!].map((r) => Math.round(r.loanPayments ?? 0))).toEqual([7_464, 72_177, 0])
    expect(v.tableNotes).not.toContain(copy.netWorthCareNever)
  })

  it('a pair held from another tab reads your plan, as Maps does', () => {
    const v = tab({ oneTimeInflows: [house] }, [at(0, 1)], { pick: 'paired', offers: { working: 'New what-if', kept: [], recommended: false, paired: 'New what-if' } })
    expect(v.planSelect.value).toBe('plan')
    expect(v.netWorth).not.toBeNull()
  })
})

describe('cashFlowsView — Invested assets: how the year’s money went from one balance to the next', () => {
  /** $100,000 opens; $10,000 out; the $90,000 left grows 2% ($1,800); $6,000 of deposits and $500 kept land: $98,300. */
  const zero = { taxable: 0, pretax: 0, roth: 0, hsa: 0 }
  const year = (t: number, over: Partial<LedgerYearRow> = {}) =>
    distinctRow(t, {
      start: { ...zero, taxable: 100_000 },
      draw: { taxable: 10_000, pretax: 0, roth: 0 },
      hsaSpend: 0,
      conversion: 0,
      rmdToTaxable: 0,
      growthScale: 1.02,
      contribution: { ...zero, pretax: 4_000, roth: 2_000 },
      leftOverCredit: 500,
      end: { ...zero, taxable: 98_300 },
      ...over,
    })
  const invested = (rows: readonly LedgerYearRow[], over: Partial<CashFlowsInput> = {}) => cashFlowsView(input({ tab: 'invested', plan: ready(rows), ...over }))
  const values = (v: CashFlowsView, k: number) => Object.fromEntries(leafIds(tableOf(v).columns).slice(2).map((id) => [id, tableOf(v).rows[k]!.cells[id]!.text]))

  it('prints the year’s parts, a loss in parentheses with its note, and only the notes its rows need', () => {
    const v = invested([year(0), year(1, { growthScale: 0.9, end: { ...zero, taxable: 87_500 } })])
    expect(values(v, 0)).toEqual({ 'start-total': '100,000', 'deposits-all': '~6,000', 'left-over-kept': '~500', 'withdrawals-all': '~10,000', 'market-growth': '~1,800', 'end-total': '~98,300' })
    // 10% off the same $90,000.
    expect(values(v, 1)['market-growth']).toBe('(~9,000)')
    expect(v.breadcrumb).toEqual([{ label: copy.cashFlowsTabInvested, drill: null }])
    expect(v.accountsSelect).toBeNull()
    expect(v.sourceKey, 'no account has a column here').toEqual([])
    expect(v.footnotes).not.toContain(copy.workbenchApproxNote)
    expect(v.csvName).toBe('cash-flows-invested-your-plan-steady.csv')
    for (const n of [copy.cashFlowsInvestedOrderNote, copy.marketGrowthNote, copy.cashFlowsGrowthLossNote, copy.cashFlowsInvestedAccountsNote, copy.savMatchNote]) expect(v.footnotes).toContain(n)
    expect(v.footnotes, 'no column per account for "each account" to name').not.toContain(copy.workbenchMatchNote)
    expect(v.footnotes).not.toContain(copy.cashFlowsWithdrawalsMovedNote)
    const calm = invested([year(0), year(1, { conversion: 5_000 })])
    expect(calm.footnotes).not.toContain(copy.cashFlowsGrowthLossNote)
    expect(calm.footnotes).toContain(copy.cashFlowsWithdrawalsMovedNote)
    expect(invested([year(0)], { recommendedHeirs: true }).footnotes).toContain(copy.recommendedBeforeHeirsTax)
  })

  it('the year the money runs out shows no growth and says so, naming HSA money B9 stops counting', () => {
    const out = (over: Partial<LedgerYearRow>) => year(1, { ranOut: true, growthScale: 0, contribution: zero, leftOverCredit: 0, end: zero, ...over })
    const v = invested([year(0), out({})])
    expect(values(v, 1)).toEqual({ 'start-total': '~100,000', 'deposits-all': '', 'left-over-kept': '', 'withdrawals-all': '~10,000', 'market-growth': '', 'end-total': '~0' })
    expect(v.yearNotes).toContain(slots.cashFlowsYearNote(2027, copy.cashFlowsRunOutNoGrowth))
    const hsa = invested([year(0), out({ start: { ...zero, taxable: 10_000, hsa: 8_000 } })])
    expect(hsa.yearNotes).toContain(slots.cashFlowsYearNote(2027, `${copy.cashFlowsRunOutNoGrowth} ${copy.cashFlowsRunOutHsaLeft}`))
  })
})

describe('cashFlowsView — the plan select and the paired form', () => {
  const whatIfRows = [distinctRow(0, { taxPaid: 1 }), distinctRow(1, { taxPaid: 2 })]
  const offers = { working: copy.probabilityPickNew, kept: [{ id: 'k1', name: 'Work to 63' }], recommended: true, paired: copy.probabilityPickNew }

  it('offers your plan, the working what-if, each kept what-if, Recommended and your plan beside the what-if; a pick no longer offered reads your plan', () => {
    const v = cashFlowsView(input({ offers, pick: 'kept:gone' }))
    expect(v.planSelect.items.map((i) => i.label)).toEqual([copy.workbenchRailPlanLabel, copy.probabilityPickNew, 'Work to 63', copy.probabilityPickRecommended, copy.cashFlowsPickPaired])
    expect(v.planSelect.value).toBe('plan')
    const none = cashFlowsView(input())
    expect(none.planSelect.items.map((i) => i.value)).toEqual(['plan'])
  })

  it('a picked run shows its own rows, its yield line named for it', () => {
    const v = cashFlowsView(input({ offers, pick: 'kept:k1', other: ready(whatIfRows), otherName: 'Work to 63' }))
    expect(tableOf(v).rows.map((r) => r.cells['income-tax']!.value)).toEqual([1, 2])
  })

  it('the paired view puts your plan’s figure over the what-if’s in every year, each row named, the year spanning both', () => {
    const v = cashFlowsView(input({ offers, pick: 'paired', other: ready(whatIfRows), otherName: 'Work to 63', pairedColumns: ['spending', 'income-tax', 'end-total'] }))
    const t = tableOf(v)
    expect(t.paired).toBe(true)
    // Both runs have working years, so the pay check's two taxes ride the pair (the milestone-1 review's c8).
    expect(leafIds(t.columns)).toEqual(['year', 'run', 'spending', 'income-tax', 'tax-on-pay', 'payroll', 'end-total'])
    expect(leavesOf(t.columns)[0]!.spanGroup).toBe(true)
    expect(leavesOf(t.columns)[1]!.rowHeader).toBe(true)
    expect(t.rows.map((r) => [r.group, r.cells['run']!.text, r.cells['income-tax']!.value])).toEqual([
      ['2026', copy.workbenchRailPlanLabel, ROWS[0]!.taxPaid],
      ['2026', 'Work to 63', 1],
      ['2027', copy.workbenchRailPlanLabel, ROWS[1]!.taxPaid],
      ['2027', 'Work to 63', 2],
    ])
    // No drills, no table switcher inside the paired view.
    expect(groupsOf(t.columns)).toEqual([])
  })

  it('the paired view pairs only on one answer: until both runs are on it, it waits in words', () => {
    const v = cashFlowsView(input({ offers, pick: 'paired', other: ready(whatIfRows, META, 'headline:final:k0'), otherName: 'x' }))
    expect(v.body).toEqual({ kind: 'state', tone: 'status', words: copy.workbenchTableLoading })
  })

  it('no stopgap says the tool leaves the yield out: the yearly yield build’s U4 charges it, so the paired table, one run’s table and Maps carry only the state clause (R17)', () => {
    // No pay in either run and taxable money held in every year: exactly where the old stopgap spoke.
    const noPay = (r: LedgerYearRow) => ({ ...r, payByPerson: [0, 0] })
    const holds = ROWS.map(noPay)
    // The kinds line left with his sit-down's note 25: a bank account is entered since note 13.
    const kinds = [copy.verdictStateUnpricedNote]
    const paired = cashFlowsView(input({ offers, pick: 'paired', plan: ready(holds), other: ready(holds), otherName: 'Work to 63', pairedColumns: ['income-tax', 'end-total'] }))
    expect(paired.stopgaps).toEqual(kinds)
    const one = cashFlowsView(input({ offers, plan: ready(holds) }))
    expect(one.stopgaps).toEqual(kinds)
    const maps = cashFlowsView(input({ offers, plan: ready(holds), tab: 'maps' }))
    expect(maps.stopgaps).toEqual(kinds)
    for (const v of [paired, one, maps]) expect(v.stopgaps.join(' '), 'no line says the yield is left out').not.toMatch(/interest and dividends/i)
  })

  it('gap 9’s U9 (R23): the host’s line rides the folder tabs’ row on every form (one run, Maps, the pair; U10’s walk, C-L2), never the stopgaps, and closes the CSV after one empty row; nothing with none', () => {
    const line = 'Every figure on this page uses spending as entered, without Guardrails. Retirement → Analysis shows your plan with Guardrails, under Probability and Retirement Details.'
    const noPay = (r: LedgerYearRow) => ({ ...r, payByPerson: [0, 0] })
    const holds = ROWS.map(noPay)
    // The kinds line left with his sit-down's note 25: a bank account is entered since note 13.
    const kinds = [copy.verdictStateUnpricedNote]
    const one = cashFlowsView(input({ offers, plan: ready(holds), ruleClause: line }))
    expect(one.stopgaps).toEqual(kinds)
    expect(one.ruleScope).toBe(line)
    const maps = cashFlowsView(input({ offers, plan: ready(holds), tab: 'maps', ruleClause: line }))
    expect(maps.stopgaps).toEqual(kinds)
    expect(maps.ruleScope).toBe(line)
    const paired = cashFlowsView(input({ offers, pick: 'paired', plan: ready(holds), other: ready(holds), otherName: 'Work to 63', pairedColumns: ['income-tax', 'end-total'], ruleClause: line }))
    expect(paired.stopgaps).toEqual(kinds)
    expect(paired.ruleScope).toBe(line)
    // While the rows are worked out the line already holds its seat (the folder tabs' row never moves at the landing).
    expect(cashFlowsView(input({ offers, plan: { kind: 'loading' }, ruleClause: line })).ruleScope).toBe(line)
    expect(cashFlowsView(input({ offers, plan: ready(holds) })).ruleScope, 'no style: no line').toBeNull()
    // The file closes with the page's own lines after one empty row (U10's walk, D-H3: it once closed with R23's line
    // alone, so its "Income tax" read as the whole bill): which future, the state clause, then R23's line (the kinds
    // line left with his sit-down's note 25). Typed by hand, each with its commas quoted.
    const STEADY = '"One future, in a steady market, with stocks, bonds and cash each at their own middle return every year. It is one of many futures, never a forecast."'
    const STATE = '"B9 doesn’t work out your state’s income tax yet. If it has one, that’s a real yearly bill."'
    // After the first line, every line the page prints around its table closes the file too (U10's second read, D-W2):
    // here only their place is pinned, the order whole in the next block.
    const closing = (v: ReturnType<typeof cashFlowsView>) => {
      const file = v.csv!.split('\r\n')
      return file.slice(file.indexOf(''))
    }
    for (const v of [one, paired]) {
      const c = closing(v)
      expect(c.slice(0, 2)).toEqual(['', STEADY])
      expect(c.slice(-2)).toEqual([STATE, `"${line}"`])
    }
    const plain = cashFlowsView(input({ offers, plan: ready(holds) }))
    expect(closing(plain).slice(-1), 'no style: the page’s lines alone').toEqual([STATE])
    expect(cashFlowsView(input({ offers, plan: ready(holds), ruleClause: null })).csv, 'null is byte for byte the plain file').toBe(plain.csv)
    // The rough future names its own market and years, as the page's first line does.
    const rough = cashFlowsView(input({ offers, plan: ready(holds), future: 'rough', ruleClause: line }))
    expect(closing(rough)[1]).toBe(`"${slots.workbenchRoughWhat(1966, 1995, ROUGH_WINDOW_YEARS)}"`)
    expect(closing(rough).slice(-2)).toEqual([STATE, `"${line}"`])
    // U11 round 1, D6: the host's file form closes the file where it gives one (a what-if's line names no answer pinned
    // over the page and no page), the page's line staying on the folder tabs' row.
    const FILE_LINE = 'Every figure in this file is this what-if with spending as entered, without Guardrails. That’s because B9 can’t work out these figures with Guardrails yet. Its ring on Retirement → Analysis → Probability shows the count with Guardrails, once it is open there.'
    expect(slots.ruleScopeWhatIf('Guardrails', true, true)).toBe(FILE_LINE)
    const pageLine = slots.ruleScopeWhatIf('Guardrails', true)
    expect(pageLine, '[test setup] the page form names the answer pinned over it').toContain('pinned at the top')
    const filed = cashFlowsView(input({ offers, plan: ready(holds), ruleClause: pageLine, ruleClauseFile: FILE_LINE }))
    expect(filed.ruleScope, 'the page keeps its own line').toBe(pageLine)
    expect(closing(filed).slice(-2)).toEqual([STATE, `"${FILE_LINE}"`])
    expect(filed.csv, 'the page’s line is not in the file').not.toContain('pinned at the top')
    expect(slots.workbenchRoughWhat(1966, 1995, 30)).toBe(
      'One future, in a rough market, with middle lifespans. The market repeats history’s 1966 to 1995, scaled to your plan’s returns. Those were the worst 30 years to live on savings held half in stocks. Markets can do worse. After those 30 years the market is steady.',
    )
  })
})

describe('cashFlowsView — the CSV holds exactly the shown cells', () => {
  /** A CSV line's fields, quotes undone. */
  const parse = (line: string): string[] => {
    const out: string[] = []
    let cur = ''
    let q = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!
      if (q) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"'
          i++
        } else if (ch === '"') q = false
        else cur += ch
      } else if (ch === '"') q = true
      else if (ch === ',') {
        out.push(cur)
        cur = ''
      } else cur += ch
    }
    out.push(cur)
    return out
  }

  it('header rows as drawn (no-break spaces made plain), then every row’s cell words in column order, then the page’s lines after one empty row', () => {
    for (const over of [{}, { drill: 'income' as const }, { tab: 'accounts' as const, accounts: 'withdrawals' as const }]) {
      const v = cashFlowsView(input(over))
      const t = tableOf(v)
      const lines = v.csv!.split('\r\n').map(parse)
      const leaves = leavesOf(t.columns)
      const heads = headerRows(t.columns)
      expect(lines.slice(0, heads.length)).toEqual(heads.map((cells) => cells.map((c) => c.replace(/\u00a0/g, ' '))))
      expect(heads.at(-1)).toEqual(leaves.map((l) => l.header))
      const body = lines.slice(heads.length, heads.length + t.rows.length)
      expect(body).toEqual(t.rows.map((r) => leaves.map((l) => r.cells[l.id]!.text)))
      for (const line of [...lines.slice(0, heads.length), ...body]) expect(line).toHaveLength(leaves.length)
      // The closing (U10's walk, D-H3; U10's second read, D-W2): one empty row, then one line per row in the first cell:
      // which future, then the page's lines in its order (the words over the table, the dollars basis its button's drawer
      // says, the notes under the table, each year's notes, the sources key as printed, the footnotes, the stopgaps).
      expect(lines.slice(heads.length + t.rows.length)).toEqual([
        [''],
        [copy.workbenchSteadyWhatFile],
        ...v.lines.slice(1).map((l) => [l]),
        [copy.displayTodaysDollarsLine],
        ...v.tableNotes.map((l) => [l]),
        ...v.yearNotes.map((l) => [l]),
        ...v.sourceKey.map((e) => [`${e.label}: ${e.accounts}`]),
        ...v.footnotes.map((l) => [l]),
        ...v.stopgaps.map((l) => [l]),
      ])
      // Nothing the page prints under or over its table is missing from the file (the lifespans, whose age is which, the
      // "~" key and the year notes the walk found missing).
      const file = lines.flat()
      for (const l of [...v.lines.slice(1), ...v.yearNotes, ...v.footnotes, ...v.tableNotes]) expect(file).toContain(l)
      expect(file).toContain(copy.workbenchApproxNote)
    }
  })

  it('a group’s words sit over its first column; a leaf under a shallower group has blanks between', () => {
    const columns: CfNode[] = [
      { kind: 'leaf', id: 'y', header: 'Year', numeric: false },
      { kind: 'group', id: 'b', header: 'Band', columns: [{ kind: 'group', id: 'g', header: 'Group', columns: [{ kind: 'leaf', id: 'a', header: 'A', numeric: true }, { kind: 'leaf', id: 'c', header: 'C, "quoted"', numeric: true }] }, { kind: 'leaf', id: 'd', header: 'D', numeric: true }] },
    ]
    expect(headerRows(columns)).toEqual([
      ['', 'Band', '', ''],
      ['', 'Group', '', ''],
      ['Year', 'A', 'C, "quoted"', 'D'],
    ])
    expect(cashFlowsCsv(columns, []).split('\r\n')[2]).toBe('Year,A,"C, ""quoted""",D')
  })
})

describe('cashFlowsView — the sentences around the table', () => {
  it('which future, the lifespans, whose age is which; the state clause and the missing kinds (no surtax note since the surtax build’s U5); each year’s notes', () => {
    const rough = cashFlowsView(input({ future: 'rough', plan: ready([distinctRow(0), distinctRow(1, { ranOut: true })]) }))
    expect(rough.lines[0]).toBe(slots.workbenchRoughWhat(1966, 1995, ROUGH_WINDOW_YEARS))
    expect(rough.lines).toContain(slots.cashFlowsAgesKey(['Sam', 'Alex']))
    expect(rough.stopgaps).toEqual([copy.verdictStateUnpricedNote])
    expect(rough.stopgaps.join(' '), 'no stopgap says bank accounts are left out (note 25)').not.toMatch(/bank account/i)
    expect(rough.stopgaps.join(' '), 'the surtax is charged, so no stopgap says it isn’t').not.toMatch(/surtax/i)
    expect(rough.yearNotes).toContain(slots.cashFlowsYearNote(2027, copy.workbenchRowRanOut))
    expect(cashFlowsView(input()).lines[0]).toBe(copy.workbenchSteadyWhat)
  })

  it('the rough market on a plan still working (section R of U10’s fix round 2): the first line says where history’s years fall for the run shown, the file closes on the same words, and the market select’s caption is that line; the pair names each run where they stop apart', () => {
    const HEAD = 'One future, in a rough market, with middle lifespans. From 2026, the market repeats history’s 1966 to 1995, scaled to your plan’s returns.'
    const LANDS = 'The 1973–74 stock market drop lands on 2033 and 2034.'
    const TAIL = 'Markets can do worse. After 2055 the market is steady.'
    const at = (year: number, from: 'answer' | 'lever' = 'answer'): TableMeta => ({ ...META, route: 'dated', stopYear: year, stopFrom: from })
    const one = cashFlowsView(input({ future: 'rough', plan: ready(ROWS, at(2035)) }))
    const words = `${HEAD} ${LANDS} You stop working in 2035 (history’s 1975), after the drop. ${TAIL}`
    expect(one.lines[0]).toBe(words)
    expect(one.caption).toBe(words)
    const file = one.csv!.split('\r\n')
    expect(file[file.indexOf('') + 1], 'the file closes on the page’s own rough line').toBe(`"${words}"`)
    // Maps, over the same run: the same line.
    expect(cashFlowsView(input({ future: 'rough', plan: ready(ROWS, at(2035)), tab: 'maps' })).lines[0]).toBe(words)
    // A picked what-if that stops in another year: its own year.
    const other = cashFlowsView(input({ future: 'rough', pick: 'new', offers: { working: 'New what-if', kept: [], recommended: false, paired: null }, plan: ready(ROWS, at(2035)), other: ready(ROWS, at(2033, 'lever')), otherName: 'New what-if' }))
    expect(other.lines[0]).toBe(`${HEAD} ${LANDS} You stop working in 2033 (history’s 1973), the drop’s first year. ${TAIL}`)
    // Your plan beside a what-if that stops two years sooner: each run named, the gap line, the odds' place named whole.
    const paired = cashFlowsView(input({ future: 'rough', pick: 'paired', offers: { working: null, kept: [], recommended: false, paired: 'Stop sooner' }, plan: ready(ROWS, at(2035)), other: ready(ROWS, at(2033, 'lever')), otherName: 'Stop sooner', pairedColumns: ['income-tax', 'end-total'] }))
    const pairWords = `${HEAD} ${LANDS} Your plan: you stop working in 2035 (history’s 1975), after the drop. Stop sooner: you stop working in 2033 (history’s 1973), the drop’s first year. These two stop at different points around that drop. That makes part of any gap between them. The odds on Retirement → Analysis → Probability compare them across many futures. ${TAIL}`
    expect(paired.lines[0]).toBe(pairWords)
    expect(paired.caption).toBe(pairWords)
    expect(paired.csv!.split('\r\n')).toContain(`"${pairWords}"`)
    // The steady market's line is the caption there; with no lines, none.
    expect(cashFlowsView(input({ plan: ready(ROWS, at(2035)) })).caption).toBe(copy.workbenchSteadyWhat)
    expect(cashFlowsView(input({ plan: { kind: 'loading' } })).caption).toBeNull()
  })

  it('loading, error and withheld say so in words, with no table and no CSV', () => {
    expect(cashFlowsView(input({ plan: { kind: 'loading' } })).body).toEqual({ kind: 'state', tone: 'status', words: copy.workbenchTableLoading })
    expect(cashFlowsView(input({ plan: { kind: 'error' } })).body).toEqual({ kind: 'state', tone: 'alert', words: copy.workbenchTableError })
    const held = cashFlowsView(input({ plan: { kind: 'withheld', words: copy.workbenchWithheldNoRun } }))
    expect(held.body).toEqual({ kind: 'state', tone: 'status', words: copy.workbenchWithheldNoRun })
    expect(held.csv).toBeNull()
  })

  it('rows from before the latest change stay, marked busy and in words, and no CSV saves them (the file carries no "Updating" line)', () => {
    const busy = (rows: readonly LedgerYearRow[]) => ({ ...(ready(rows) as Extract<RunRows, { kind: 'ready' }>), updating: true })
    const v = cashFlowsView(input({ plan: busy(ROWS) }))
    expect(tableOf(v).busy).toBe(true)
    expect(v.updating).toBe(copy.workbenchTableUpdating)
    expect(v.csv).toBeNull()
    // The paired table busy on either run: no CSV either; settled, the CSV is back.
    const offers = { working: null, kept: [], recommended: false, paired: 'Work to 63' }
    const pairedBusy = cashFlowsView(input({ offers, pick: 'paired', other: busy(ROWS), otherName: 'Work to 63' }))
    expect(tableOf(pairedBusy).busy).toBe(true)
    expect(pairedBusy.csv).toBeNull()
    expect(cashFlowsView(input({ offers, pick: 'paired', other: ready(ROWS), otherName: 'Work to 63' })).csv).not.toBeNull()
  })

  it('the steady sentence over a what-if’s table says the pinned answer reads your plan, not this run', () => {
    const offers = { working: null, kept: [{ id: 'k1', name: 'Work to 63' }], recommended: false, paired: null }
    expect(cashFlowsView(input({ offers, pick: 'kept:k1', other: ready(ROWS), otherName: 'Work to 63' })).lines[0]).toBe(copy.cashFlowsSteadyWhatOther)
    expect(cashFlowsView(input()).lines[0]).toBe(copy.workbenchSteadyWhat)
  })
})

describe('cashFlowsView — whose stop year the rows run at (the milestone-1 review, c7)', () => {
  const dated: TableMeta = { ...META, route: 'dated', stopYear: 2031, stopFrom: 'answer' }
  const lever = (year: number, route: TableMeta['route'] = 'dated'): TableMeta => ({ ...META, route, stopYear: year, stopFrom: 'lever' })
  const offers = { working: null, kept: [{ id: 'k1', name: 'Work to 63' }], recommended: false, paired: 'Work to 63' }

  it('your plan’s table names the answer’s date (or the window’s last year); a what-if’s stop-year lever names its own year, never the answer’s date', () => {
    expect(cashFlowsView(input({ plan: ready(ROWS, dated) })).lines).toContain(slots.workbenchStopsIn({ year: 2031 }))
    expect(cashFlowsView(input({ plan: ready(ROWS, { ...META, route: 'no-date', stopYear: 2041, stopFrom: 'answer' }) })).lines).toContain(slots.workbenchNoDate({ year: 2041 }))
    for (const route of ['dated', 'no-date'] as const) {
      // The plan's rows still loading: the what-if's line reads its own meta, never the plan's.
      const v = cashFlowsView(input({ offers, pick: 'kept:k1', plan: { kind: 'loading' }, other: ready(ROWS, lever(2033, route)), otherName: 'Work to 63' }))
      expect(v.lines, route).toContain(slots.cashFlowsRunStopsLever('Work to 63', { year: 2033 }))
      expect(v.lines).not.toContain(slots.workbenchStopsIn({ year: 2033 }))
      expect(v.lines).not.toContain(slots.workbenchNoDate({ year: 2033 }))
    }
  })

  it('the paired view: one line where both runs stop in the same year; each run’s, named, where they differ', () => {
    const same = cashFlowsView(input({ offers, pick: 'paired', plan: ready(ROWS, dated), other: ready(ROWS, dated), otherName: 'Work to 63' }))
    expect(same.lines).toContain(slots.workbenchStopsIn({ year: 2031 }))
    const differ = cashFlowsView(input({ offers, pick: 'paired', plan: ready(ROWS, dated), other: ready(ROWS, lever(2033)), otherName: 'Work to 63' }))
    expect(differ.lines).toEqual(
      expect.arrayContaining([slots.cashFlowsRunStopsDated(copy.workbenchRailPlanLabel, { year: 2031 }), slots.cashFlowsRunStopsLever('Work to 63', { year: 2033 })]),
    )
    expect(differ.lines).not.toContain(slots.workbenchStopsIn({ year: 2031 }))
  })

  it('on a plan whose spending style puts its date elsewhere, the year is said by what it is, on the page and in the file; a lever keeps its own sentence', () => {
    const entered = { ...dated, enteredStop: { kind: 'without', styleDatedElsewhere: true, style: 'guardrails' } } as const
    const line = 'In this table, you stop working in 2031, the date without your Guardrails.'
    const one = cashFlowsView(input({ plan: ready(ROWS, entered) }))
    expect(one.lines).toContain(line)
    expect(one.csv).toContain(line)
    const same = cashFlowsView(input({ offers, pick: 'paired', plan: ready(ROWS, entered), other: ready(ROWS, entered), otherName: 'Work to 63' }))
    expect(same.lines.filter((l) => l.includes('you stop working in'))).toEqual([line])
    const differ = cashFlowsView(input({ offers, pick: 'paired', plan: ready(ROWS, entered), other: ready(ROWS, lever(2033)), otherName: 'Work to 63' }))
    const both = ['Your plan: you stop working in 2031, the date without your Guardrails.', 'Work to 63: you stop working in 2033, the year this what-if sets.']
    expect(differ.lines.filter((l) => l.includes('you stop working in'))).toEqual(both)
    for (const l of both) expect(differ.csv).toContain(l)
  })
})

describe('cashFlowsView — the paired view keeps the pay check’s taxes (the milestone-1 review, c8)', () => {
  const offers = { working: null, kept: [], recommended: false, paired: 'Work to 63' }
  const retired = (rows: readonly LedgerYearRow[]) => rows.map(({ workingYear: _gone, ...r }) => r as LedgerYearRow)

  it('where either run has a working year, the pay check’s income tax and payroll tax are their own columns, each its field, with the pay check’s notes', () => {
    // Your plan retired, the what-if still working: the working run's taxes show.
    const v = cashFlowsView(input({ offers, pick: 'paired', plan: ready(retired(ROWS)), other: ready(ROWS), otherName: 'Work to 63', pairedColumns: ['pay-0', 'income-tax', 'end-total'] }))
    const t = tableOf(v)
    expect(leafIds(t.columns)).toEqual(['year', 'run', 'pay-0', 'income-tax', 'tax-on-pay', 'payroll', 'end-total'])
    const whatIf = t.rows.filter((r) => r.cells['run']!.text === 'Work to 63')
    whatIf.forEach((r, k) => {
      expect(r.cells['tax-on-pay']!.value).toBe(ROWS[k]!.workingYear!.taxOnOutsideIncome)
      expect(r.cells['payroll']!.value).toBe(ROWS[k]!.workingYear!.payrollTax)
    })
    expect(leavesOf(t.columns).find((l) => l.id === 'tax-on-pay')!.header).toBe(copy.cashFlowsColPayIncomeTax)
    // The page's header keeps its words together with no-break spaces; the file carries plain spaces.
    expect(copy.cashFlowsColPayIncomeTax).toContain('\u00a0')
    expect(v.csv!.split('\r\n')[0]).toContain(copy.cashFlowsColPayIncomeTax.replace(/\u00a0/g, ' '))
    expect(v.csv).not.toContain('\u00a0')
    expect(v.footnotes).toEqual(expect.arrayContaining([copy.workbenchPayCheckNoteFederalState]))
  })

  it('the paired notes ride beside their columns too: the match with a put-in, Required (with no "the row says so": paired rows carry no such sentence)', () => {
    const v = cashFlowsView(input({ offers, pick: 'paired', plan: ready(retired(ROWS)), other: ready(retired(ROWS)), otherName: 'Work to 63', pairedColumns: ['spending', 'put-in-pretax', 'required', 'income-tax', 'end-total'] }))
    expect(leafIds(tableOf(v).columns)).toEqual(expect.arrayContaining(['spending', 'put-in-pretax', 'required']))
    expect(v.footnotes).toEqual([copy.workbenchApproxNote, copy.workbenchMatchNote, copy.workbenchRequiredPairedNote, copy.cashFlowsPairedNote])
    expect(v.footnotes).not.toContain(copy.workbenchRequiredNote)
    // No put-in and no Required column: neither note.
    const given = cashFlowsView(input({ offers, pick: 'paired', plan: ready(retired(ROWS)), other: ready(retired(ROWS)), otherName: 'Work to 63', pairedColumns: ['spending', 'income-tax', 'end-total'] }))
    expect(given.footnotes).toEqual([copy.workbenchApproxNote, copy.cashFlowsPairedNote])
  })

  it('a pair that owes payroll tax and no income tax on pay (an unpriced state) keeps the pay check’s notes beside the payroll column alone (milestone 4’s review, M2)', () => {
    // `dateshort` at a lifestyle offset of 1 to 3 years: both runs work, the tax on pay is $0 every year, so the
    // paired table drops that column (empty on both runs) and keeps payroll tax. Its notes still ride, as under one
    // run's table (`singleFootnotes`) and on Maps.
    const payrollOnly = ROWS.map((r) => ({ ...r, workingYear: { ...r.workingYear!, taxOnOutsideIncome: 0 } }))
    const unpriced = ready(payrollOnly, { ...META, stateTaxReading: 'unpriced', statePriced: false })
    const v = cashFlowsView(input({ offers, pick: 'paired', plan: unpriced, other: unpriced, otherName: 'Work to 63' }))
    const ids = leafIds(tableOf(v).columns)
    expect(ids).toContain('payroll')
    expect(ids).not.toContain('tax-on-pay')
    // The pair draws no Spending column, so the state-tax note says when Spending shows (U10's small read, R-W3).
    expect(v.footnotes).toEqual(expect.arrayContaining([copy.workbenchPayCheckNoteFederal, copy.workbenchPayCheckStateInWPaired]))
  })

  it('two retired runs: no pay check columns and no pay check notes', () => {
    const v = cashFlowsView(input({ offers, pick: 'paired', plan: ready(retired(ROWS)), other: ready(retired(ROWS)), otherName: 'Work to 63' }))
    expect(leafIds(tableOf(v).columns)).toEqual(['year', 'run', 'income-tax', 'end-total'])
    expect(v.footnotes).toEqual([copy.workbenchApproxNote, copy.cashFlowsPairedNote])
  })

  it('a one-time what-if pairs Other inflows (the one-time what-if plan’s U4, R11): the sale’s money in the plan’s row, none in a left-out what-if’s, beside income tax; named, and its note under the table, by the plan’s kinds', () => {
    const saleMeta: TableMeta = { ...META, oneTime: [{ name: 'Selling the house', kind: 'homeSale' }] }
    const plan = retired([distinctRow(0, { oneTimeIn: 0, oneTimeInByItem: [0] }), distinctRow(1, { oneTimeIn: 450_000, oneTimeInByItem: [450_000], taxPaid: 61_000 })])
    // The what-if left the sale out: its run carries no one-time money (no field, no meta), and a smaller year-1 tax.
    const left = retired([distinctRow(0), distinctRow(1, { taxPaid: 18_000 })])
    const v = cashFlowsView(input({ offers, pick: 'paired', plan: ready(plan, saleMeta), other: ready(left), otherName: 'No sale', pairedColumns: ['other-inflows', 'income-tax', 'end-total'] }))
    const t = tableOf(v)
    expect(leafIds(t.columns)).toEqual(['year', 'run', 'other-inflows', 'income-tax', 'end-total'])
    expect(leavesOf(t.columns).find((l) => l.id === 'other-inflows')!.header).toBe(copy.cashFlowsColOneTimeSale)
    const side = (run: string) => t.rows.filter((r) => r.cells['run']!.text === run)
    expect(side(copy.workbenchRailPlanLabel).map((r) => r.cells['other-inflows']!.value)).toEqual([null, 450_000])
    expect(side('No sale').map((r) => r.cells['other-inflows']!.value)).toEqual([null, null])
    expect(side(copy.workbenchRailPlanLabel)[1]!.cells['income-tax']!.value).toBe(61_000)
    expect(side('No sale')[1]!.cells['income-tax']!.value).toBe(18_000)
    // The paired view's own note: its table has no Planned saving column to point at (U5's card).
    expect(v.footnotes).toEqual([copy.workbenchApproxNote, copy.cashFlowsOneTimeNotePairedSale, copy.cashFlowsPairedNote])
    expect(copy.cashFlowsOneTimeNotePairedSale).not.toContain('Deposits')
    // A loan the sale pays off comes first: the note after it says none of what is left pays that year's bills.
    const paying = { ...saleMeta, loansPaidBySale: [{ name: 'Mortgage', t: 0, part: false }] }
    const both = cashFlowsView(input({ offers, pick: 'paired', plan: ready(plan, paying), other: ready(left), otherName: 'No sale', pairedColumns: ['other-inflows', 'income-tax', 'end-total'] })).footnotes
    expect(both.findIndex((n) => n.includes('first pays what you owe on “Mortgage”'))).toBe(both.indexOf(copy.cashFlowsOneTimeNotePairedSale) - 1)
    // Neither run with one-time money: the column drops, and its note with it.
    const none = cashFlowsView(input({ offers, pick: 'paired', plan: ready(retired(ROWS)), other: ready(retired(ROWS)), otherName: 'No sale', pairedColumns: ['other-inflows', 'income-tax', 'end-total'] }))
    expect(leafIds(tableOf(none).columns)).toEqual(['year', 'run', 'income-tax', 'end-total'])
    expect(none.footnotes).not.toContain(copy.cashFlowsOneTimeNotePairedSale)
  })
})

describe('cashFlowsView — the file’s name, the paired title and the notes beside the shown columns', () => {
  const offers = { working: copy.probabilityPickNew, kept: [{ id: 'k1', name: 'Work to 63 (Sam’s idea)' }], recommended: true, paired: 'Work to 63 (Sam’s idea)' }

  it('the CSV’s name carries the table, the run (the plan select’s own label) and the future', () => {
    expect(cashFlowsView(input()).csvName).toBe('cash-flows-summary-your-plan-steady.csv')
    expect(cashFlowsView(input({ offers, pick: 'kept:k1', other: ready(ROWS), otherName: 'Work to 63 (Sam’s idea)' })).csvName).toBe('cash-flows-summary-work-to-63-sam-s-idea-steady.csv')
    expect(cashFlowsView(input({ offers, pick: 'recommended', other: ready(ROWS), future: 'rough', tab: 'accounts', accounts: 'withdrawals' })).csvName).toBe(
      'cash-flows-withdrawals-recommended-rough.csv',
    )
    expect(cashFlowsView(input({ offers, pick: 'new', other: ready(ROWS), drill: 'expenses' })).csvName).toBe('cash-flows-expenses-new-what-if-steady.csv')
    expect(cashFlowsView(input({ offers, pick: 'paired', other: ready(ROWS), otherName: 'Work to 63 (Sam’s idea)' })).csvName).toBe(
      'cash-flows-paired-your-plan-and-work-to-63-sam-s-idea-steady.csv',
    )
  })

  it('the paired view’s title names it on either tab (it has no Accounts tables), never an empty heading', () => {
    for (const tab of ['summary', 'accounts'] as const) {
      const v = cashFlowsView(input({ offers, tab, pick: 'paired', other: ready(ROWS), otherName: 'x' }))
      expect(v.breadcrumb, tab).toEqual([{ label: copy.cashFlowsPickPaired, drill: null }])
      expect(v.accountsSelect).toBeNull()
    }
  })

  it('each note rides only beside the column it explains: the pay check’s with its column, Required with its own, the match with a put-in', () => {
    const top = cashFlowsView(input())
    expect(top.footnotes).toEqual(expect.arrayContaining([copy.workbenchPayCheckNoteFederalState, copy.workbenchMatchNote]))
    expect(top.footnotes, 'Required is a drill column at the top').not.toContain(copy.workbenchRequiredNote)
    expect(cashFlowsView(input({ drill: 'distribution' })).footnotes).toContain(copy.workbenchRequiredNote)
    const conversions = cashFlowsView(input({ tab: 'accounts', accounts: 'conversions' }))
    expect(conversions.footnotes).toEqual([copy.workbenchApproxNote])
    const deposits = cashFlowsView(input({ tab: 'accounts', accounts: 'deposits' })).footnotes
    expect(deposits).toContain(copy.workbenchMatchNote)
    // "Into savings" is a column of the Deposits drill alone, and the one under that heading with no employer money in it.
    expect(cashFlowsView(input({ drill: 'saving' })).footnotes).toEqual(expect.arrayContaining([copy.workbenchMatchNote, copy.cashFlowsIntoSavingsNote]))
    for (const f of [top.footnotes, deposits]) expect(f).not.toContain(copy.cashFlowsIntoSavingsNote)
    // What a pre-tax draw leaves out: said wherever that draw shows, only in a run that moved some of the required withdrawal.
    const withdrawals = { tab: 'accounts', accounts: 'withdrawals' } as const
    for (const over of [{}, { drill: 'distribution' }, withdrawals] as const) {
      expect(cashFlowsView(input(over)).footnotes, JSON.stringify(over)).toContain(copy.cashFlowsPretaxDrawnNote)
      const none = ready(ROWS.map((r) => ({ ...r, rmdToTaxable: 0 })))
      expect(cashFlowsView(input({ ...over, plan: none })).footnotes, `${JSON.stringify(over)}, nothing moved`).not.toContain(copy.cashFlowsPretaxDrawnNote)
    }
    expect(cashFlowsView(input({ tab: 'accounts', accounts: 'end' })).footnotes, 'balances, no draw').not.toContain(copy.cashFlowsPretaxDrawnNote)
    // The totals leave the moved part out while income tax holds its tax: said under the Summary's totals, where a year moved some.
    const noneMoved = ready(ROWS.map((r) => ({ ...r, rmdToTaxable: 0 })))
    expect(top.footnotes).toContain(copy.cashFlowsRequiredMovedNote)
    expect(cashFlowsView(input({ plan: noneMoved })).footnotes).not.toContain(copy.cashFlowsRequiredMovedNote)
    for (const over of [{ drill: 'distribution' }, withdrawals] as const) expect(cashFlowsView(input(over)).footnotes, 'no totals here').not.toContain(copy.cashFlowsRequiredMovedNote)
  })
})

describe('cashFlowsView — a loan (gap 4’s U10): the Expenses drill’s loan column, a part of Spending', () => {
  /** The seed's ledger rows on its steady future, the engine's own (the U6 engine test's run). */
  const rowsOf = (draft: ScenarioDraft): readonly LedgerYearRow[] => {
    const built = buildSpineParams(draft)
    if (built === null) throw new Error('a spine seed')
    const params = { ...built, paths: 1 }
    const out = simulate(params, draft.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
    return out.distribution.ledgerRows!
  }
  const MORTGAGE = DEV_SEEDS.mortgage
  const drill = (rows: readonly LedgerYearRow[]) => tableOf(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })))

  it('the mortgage seed: each cell is the row’s own loanPayments inside its Spending, falling in today’s dollars every year it runs, with its note', () => {
    const rows = rowsOf(MORTGAGE)
    const charged = rows.filter((r) => r.loanPayments !== undefined)
    expect(charged.length, '[non-vacuity] the loan runs most of the run').toBeGreaterThan(20)
    const t = drill(rows)
    const column = leavesOf(t.columns).find((l) => l.id === 'loan-payments')!
    expect(column.header).toBe(copy.cashFlowsColLoanPayments)
    rows.forEach((r, k) => {
      expect(t.rows[k]!.cells['loan-payments']!.value).toBe(r.loanPayments)
      if (r.loanPayments !== undefined) expect(r.spending!, `year ${r.t}: Spending holds the loan`).toBeGreaterThan(r.loanPayments)
      expect(t.rows[k]!.cells['spending']!.value).toBe(r.spending)
    })
    // A fixed payment in today's dollars shrinks each year (its last year carries the walk's $1.58 left over, far under a
    // year's price rise).
    for (let k = 1; k < charged.length; k++) expect(charged[k]!.loanPayments!).toBeLessThan(charged[k - 1]!.loanPayments!)
    // Year 0's is the household's own payments, exact as its Spending; a later year's is projected ("~").
    expect(t.rows[0]!.cells['loan-payments']!.text).not.toMatch(/^~/)
    expect(t.rows[0]!.cells['spending']!.text).not.toMatch(/^~/)
    expect(t.rows[1]!.cells['loan-payments']!.text).toMatch(/^~/)
    expect(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })).footnotes).toContain(copy.cashFlowsLoanNote)
    expect(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })).footnotes.join(' '), 'no early payoff: no lump words').not.toContain(copy.cashFlowsLoanPaidOffEarlyNote)
  })

  it('an early payoff: the payoff year holds the lump, and every year after it is empty', () => {
    const payoffYear = MORTGAGE.startCalendarYear + 10
    const rows = rowsOf({ ...MORTGAGE, loans: [{ ...MORTGAGE.loans![0]!, payoffYear }] })
    expect(rows.length, '[non-vacuity] the run reaches past the payoff').toBeGreaterThan(11)
    const t = drill(rows)
    expect(t.rows[10]!.cells['loan-payments']!.value).toBeGreaterThan(t.rows[9]!.cells['loan-payments']!.value!)
    for (let k = 11; k < rows.length; k++) expect(t.rows[k]!.cells['loan-payments']!.text, `year ${k}`).toBe('')
    // The note then says the payoff year's cell holds what was still owed (b9-56), off the run's own meta.
    const early: ScenarioDraft = { ...MORTGAGE, loans: [{ ...MORTGAGE.loans![0]!, payoffYear }] }
    const base = buildTableBase(early, undefined, 'entered')
    if (base.kind === 'withheld') throw new Error(base.reason)
    const meta = tableRequestsOn(early, base, early).meta
    expect(meta.loanPaidOffEarly).toBe(true)
    // A home sale of that year pays it: the year holds its usual payments and no lump, and the page says where the money went.
    const bySale: ScenarioDraft = { ...early, oneTimeInflows: [{ id: 's', kind: 'homeSale', name: 'Selling the house', year: payoffYear, amountReal: 400_000, soldForReal: 700_000, paidDollars: 300_000, mainHome: true }] }
    const saleBase = buildTableBase(bySale, undefined, 'entered')
    if (saleBase.kind === 'withheld') throw new Error(saleBase.reason)
    const saleMeta = tableRequestsOn(bySale, saleBase, bySale).meta
    expect('loanPaidOffEarly' in saleMeta).toBe(false)
    expect(saleMeta.loansPaidBySale).toEqual([{ name: MORTGAGE.loans![0]!.name, t: 10, part: false }])
    const sold = rowsOf(bySale)
    const of = (t: number): number => Number(drill(sold).rows[t]!.cells['loan-payments']!.text.replace(/[~,]/g, ''))
    expect(of(10)).toBeGreaterThan(of(9) * 0.95)
    expect(of(10), 'a payment fixed in dollars shrinks with prices').toBeLessThan(of(9))
    expect(drill(sold).rows[11]!.cells['loan-payments']!.text).toBe('')
    const notes = (rows: typeof sold, part = false) => cashFlowsView(input({ plan: ready(rows, { ...META, loansPaidBySale: [{ name: 'Mortgage', t: 10, part }] }), drill: 'expenses' })).footnotes
    expect(notes(sold)).toContain(slots.cashFlowsSalePaysLoan(['Mortgage'], false))
    expect(notes(sold, true)).toContain(slots.cashFlowsSalePaysLoan(['Mortgage'], true))
    // The money ran out first, so the sale never counted: nobody paid that loan, and the page says so.
    const outAt = sold.slice(0, 9).map((r, i) => (i === 8 ? { ...r, ranOut: true } : r))
    expect(notes(outAt)).toContain(slots.cashFlowsSaleMissesLoan(['Mortgage']))
    expect(notes(outAt)).not.toContain(slots.cashFlowsSalePaysLoan(['Mortgage'], false))
    const plainBase = buildTableBase(MORTGAGE, undefined, 'entered')
    if (plainBase.kind === 'withheld') throw new Error(plainBase.reason)
    expect('loanPaidOffEarly' in tableRequestsOn(MORTGAGE, plainBase, MORTGAGE).meta, 'no early payoff: absent').toBe(false)
    expect(cashFlowsView(input({ plan: ready(rows, { ...META, loanPaidOffEarly: true }), drill: 'expenses' })).footnotes).toContain(
      `${copy.cashFlowsLoanNote} In the year you pay a loan off early, this shows what you still owed, paid at once.`,
    )
  })

  it('a plan with no loan never draws the column or its note', () => {
    const v = cashFlowsView(input({ plan: ready(rowsOf(DEV_SEEDS.retired)), drill: 'expenses' }))
    expect(leafIds(tableOf(v).columns)).not.toContain('loan-payments')
    expect(v.footnotes).not.toContain(copy.cashFlowsLoanNote)
  })

  // Build 1: long-term care, the loan column's twin. The steady future ends each life at a fixed age, so the care years
  // are the last years each person's row shows them living.
  it('a long-term care cost: each cell is the row’s own careCost inside its Spending, only in the last years of a life, with its note', () => {
    const withCare: ScenarioDraft = { ...DEV_SEEDS.retired, longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'own', yearlyCost: 40_000, years: 3 }] }
    const rows = rowsOf(withCare)
    const plain = rowsOf(DEV_SEEDS.retired)
    const charged = rows.filter((r) => r.careCost !== undefined)
    // Two years for one person and three for the other: five care years when no year holds both, four when one does.
    expect([4, 5], '[non-vacuity] the care years are charged').toContain(charged.length)
    expect(charged.at(-1)!.t, 'the last care year is the plan’s last year').toBe(rows.at(-1)!.t)
    const t = drill(rows)
    expect(leavesOf(t.columns).find((l) => l.id === 'care')!.header).toBe(copy.cashFlowsColCare)
    rows.forEach((r, k) => {
      expect(t.rows[k]!.cells['care']!.value).toBe(r.careCost ?? null)
      // The care sits on top of the spending the plain plan has that year, to the dollar.
      expect(r.spending! - (r.careCost ?? 0), `year ${r.t}`).toBeCloseTo(plain[k]!.spending!, 6)
    })
    // The Summary's totals hold the care through Spending: in a care year, money in less money out is still the income not kept.
    const summary = tableOf(cashFlowsView(input({ plan: ready(rows) })))
    const paid = rows.flatMap((r, k) => (r.careCost !== undefined && !r.ranOut ? [{ r, cells: summary.rows[k]!.cells }] : []))
    expect(paid.length, '[non-vacuity] a care year the money covers').toBeGreaterThan(0)
    for (const { r, cells } of paid) expect(Math.abs(cells['total-in']!.value! - cells['total-out']!.value! - r.incomeNotKept), `year ${r.t}`).toBeLessThan(2)
    // A care cost is grown above prices, so no year prints it as an entered figure.
    for (const r of t.rows) if (r.cells['care']!.value !== null) expect(r.cells['care']!.text).toMatch(/^~/)
    expect(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })).footnotes).toContain(copy.cashFlowsCareNote)
  })

  // The spending-by-year build: the purchases, beside a loan and a care cost.
  it('a purchase every year beside a loan and a care cost: its own column inside Spending, and money in less money out is still what is not kept', () => {
    const d: ScenarioDraft = {
      ...DEV_SEEDS.mortgage,
      purchases: [{ id: 'p', name: 'Travel', year: DEV_SEEDS.mortgage.startCalendarYear, amount: 6_000, everyYears: 1 }],
      longTermCareByPerson: [{ kind: 'home', yearlyCost: 20_000, years: 10 }, { kind: 'none' }],
    }
    const rows = rowsOf(d)
    expect(rows.some((r) => r.loanPayments !== undefined && r.careCost !== undefined && r.purchaseCost === 6_000 && !r.ranOut), '[non-vacuity] one year holds all three').toBe(true)
    const t = drill(rows)
    expect(leavesOf(t.columns).find((l) => l.id === 'purchases')!.header).toBe(copy.cashFlowsColPurchases)
    rows.forEach((r, k) => expect(t.rows[k]!.cells['purchases']!.value).toBe(r.purchaseCost ?? null))
    expect(t.rows[0]!.cells['purchases']!.text, 'the first year is the entered figure').not.toMatch(/^~/)
    const summary = tableOf(cashFlowsView(input({ plan: ready(rows) })))
    expect(leafIds(summary.columns)).not.toContain('purchases')
    rows.forEach((r, k) => {
      if (r.ranOut) return
      const cells = summary.rows[k]!.cells
      expect(Math.abs(cells['total-in']!.value! - cells['total-out']!.value! - r.incomeNotKept), `year ${r.t}`).toBeLessThan(2)
    })
    expect(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })).footnotes).toContain(copy.cashFlowsPurchasesNote)
    expect(leafIds(tableOf(cashFlowsView(input({ plan: ready(rowsOf(DEV_SEEDS.retired)), drill: 'expenses' }))).columns)).not.toContain('purchases')
  })

  it('a purchase in the run-out year and one two years later, on the engine’s own run: counted once, and every year still balances', () => {
    const start = DEV_SEEDS.retired.startCalendarYear
    const poor = (purchases: ScenarioDraft['purchases']): ScenarioDraft => ({
      ...DEV_SEEDS.retired,
      enteredAccounts: DEV_SEEDS.retired.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! / 10 })),
      ...(purchases !== undefined ? { purchases } : {}),
    })
    const runOf = (draft: ScenarioDraft) => {
      const params = { ...buildSpineParams(draft)!, paths: 1 }
      const out = simulate(params, draft.seed!, { namedFuture: steadyFuture(params), ledgerRows: true })
      if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
      const later = out.distribution.ledgerAfterRunOut!
      if (!('years' in later)) throw new Error(later.reason)
      return { rows: out.distribution.ledgerRows!, after: later, years: later.years }
    }
    const plain = runOf(poor(undefined))
    const t = plain.rows.at(-1)!.t
    const bought = runOf(poor([{ id: 'a', name: 'New car', year: start + t, amount: 30_000 }, { id: 'b', name: 'Big trip', year: start + t + 2, amount: 9_000 }]))
    expect(bought.rows.at(-1)!.t, '[test setup] the money runs out in the same year').toBe(t)
    const asked = (r: typeof plain) => r.years.slice(0, 4).map((y) => (y.kind === 'working' ? NaN : y.spendingAsked))
    const more = asked(bought).map((x, k) => Math.round(x - asked(plain)[k]!))
    expect(more).toEqual([30_000, 0, 9_000, 0])
    const v = cashFlowsView(input({ plan: { ...ready(bought.rows, { ...META, startCalendarYear: start, purchaseYears: [t, t + 2] }), after: bought.after } as RunRows }))
    expect(v.footnotes).toContain(copy.cashFlowsPurchasesAfterRunOutNote)
    const shown = tableOf(v).rows
    for (const y of bought.years.slice(0, 4)) {
      if (y.kind === 'working') throw new Error('[test setup] retired')
      const cells = shown[y.t]!.cells
      expect(Math.abs(cells['shortage']!.value! - y.shortBy)).toBeLessThan(1)
      expect(Math.abs(cells['total-in']!.value! - cells['total-out']!.value! - y.incomeLeft), `year ${y.t}`).toBeLessThan(2)
    }
  })

  it('the box that stops the spending when care begins: the run’s facts carry it with its year, and the care note says so', () => {
    const care: ScenarioDraft = { ...DEV_SEEDS.retired, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 60_000, years: 2 }, { kind: 'nursing-home', yearlyCost: 60_000, years: 2 }] }
    const metaOf = (d: ScenarioDraft) => {
      const base = buildTableBase(d, undefined, 'entered')
      if (base.kind === 'withheld') throw new Error(base.reason)
      return tableRequestsOn(d, base, d).meta
    }
    const boxed: ScenarioDraft = { ...care, careHomeChanges: { stopsLiving: true } }
    const meta = metaOf(boxed)
    expect(meta.careStops).toBe(true)
    // The last two years of the one who lives longer.
    const lastYear = Math.max(...meta.people.map((p) => p.lastAge - p.currentAge)) + meta.startCalendarYear
    expect(meta.careStopsFrom).toBe(lastYear - 1)
    // The home sold then is the table's last one-time item, paid in that year.
    const sold: ScenarioDraft = { ...care, careHomeChanges: { homeSale: { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true } } }
    expect(metaOf(sold).oneTime).toEqual([{ name: copy.careSaleName, kind: 'homeSale' }])
    expect(rowsOf(sold).filter((r) => (r.oneTimeInByItem?.[0] ?? 0) > 0).map((r) => r.t + meta.startCalendarYear)).toEqual([lastYear - 1])
    // Only the first to die in care: it never sells there, and that is on the item, so no note says it was missed.
    const first = meta.people[0]!.lastAge - meta.people[0]!.currentAge < meta.people[1]!.lastAge - meta.people[1]!.currentAge ? 0 : 1
    const oneOnly: ScenarioDraft = { ...sold, longTermCareByPerson: [0, 1].map((i) => (i === first ? care.longTermCareByPerson![0]! : { kind: 'none' as const })) }
    expect(metaOf(oneOnly).oneTime).toEqual([{ name: copy.careSaleName, kind: 'homeSale', neverDue: true }])
    const last = rowsOf(sold).at(-1)!
    // An early payoff the money couldn't make is named by its year.
    const at = (t: number, more: object) => ({ t, alive: last.alive, socialSecurity: 0, unpaidBills: 0, loanOwed: 0, loanPaid: 0, ...more })
    const missedIn = (first: object, later: object) => laterYearsNotes(meta, rowsOf(sold).slice(0, 5).map((r, i) => (i === 4 ? { ...r, ranOut: true } : r)), { years: [at(4, { kind: 'run-out', ...first }), at(5, { kind: 'retired', ...later })] } as unknown as LedgerAfterRunOut)
    const [m, start] = [{ payoffsMissed: ['a'] }, meta.startCalendarYear]
    expect(missedIn({}, m)).toContain(slots.afterRunOutPayoffMissed([start + 5], 1))
    expect(missedIn(m, {})).toContain(slots.afterRunOutPayoffMissed([start + 4], 1))
    expect(missedIn(m, { payoffsMissed: ['b', 'c'] })).toContain(slots.afterRunOutPayoffMissed([start + 4, start + 5], 3))
    expect(missedIn({}, {}).join(' ')).not.toContain('early loan payoff')
    // The later years hold what the run-out year left of its payoff, so only the other unpaid dollars are dropped.
    const short = { loanOwed: 9_000 }
    expect(missedIn({ ...m, ...short }, {}).slice(1, 3)).toEqual([slots.afterRunOutPayoffMissed([start + 4], 1), copy.afterRunOutUnpaidOtherNote])
    expect(missedIn(short, m)).toEqual(expect.arrayContaining([copy.afterRunOutUnpaidNote]))
    const broke: LedgerYearRow[] = rowsOf(sold).slice(0, 5).map((r, i) => (i === 4 ? { ...r, ranOut: true } : r))
    const after = { years: [{ kind: 'run-out', t: 4 }, { kind: 'after', t: 5, alive: last.alive, socialSecurity: 0, unpaidBills: 0, loanOwed: 0, loanPaid: 0 }] } as unknown as LedgerAfterRunOut
    expect(laterYearsNotes(metaOf(sold), broke, after)).toContain(copy.afterRunOutOneTimeNote)
    expect(laterYearsNotes(metaOf(oneOnly), broke, after)).not.toContain(copy.afterRunOutOneTimeNote)
    const off = metaOf(care)
    expect('careStops' in off || 'careStopsFrom' in off).toBe(false)
    const rows = rowsOf(boxed)
    const notes = (m: typeof meta) => cashFlowsView(input({ plan: ready(rows, m), drill: 'expenses' })).footnotes
    expect(notes(meta)).toContain(`${copy.cashFlowsCareNote} ${copy.careStopsNote}`)
    expect(notes(off)).toContain(copy.cashFlowsCareNote)
  })

  it('a purchase a what-if adds in a year care has stopped the expenses goes on: that year pays it whole, on top of its medical and care', () => {
    const nursing = { kind: 'nursing-home', yearlyCost: 60_000, years: 2 } as const
    const boxed: ScenarioDraft = { ...DEV_SEEDS.retired, longTermCareByPerson: [nursing, nursing], careHomeChanges: { stopsLiving: true } }
    const base = buildTableBase(boxed, undefined, 'entered')
    if (base.kind === 'withheld') throw new Error(base.reason)
    const year = tableRequestsOn(boxed, base, boxed).meta.careStopsFrom!
    const out = applyBundle(boxed, [{ kind: 'new-purchase', purchase: { id: 'p-boat', name: 'Boat', year, amount: 25_000 } }], boxed.startCalendarYear)
    if (!out.ok) throw new Error(out.refusal.kind)
    const t = year - boxed.startCalendarYear
    const [plan, whatIf] = [rowsOf(boxed), rowsOf(out.draft)]
    const beforeCare = (r: LedgerYearRow) => r.spending! - (r.careCost ?? 0)
    expect(beforeCare(plan[t]!), '[non-vacuity] the expenses have stopped').toBeLessThan(beforeCare(plan[t - 1]!) / 2)
    expect(whatIf[t]!.purchaseCost).toBe(25_000)
    expect(whatIf[t]!.spending! - plan[t]!.spending!).toBeCloseTo(25_000, 6)
    expect(whatIf.slice(0, t)).toEqual(plan.slice(0, t))
  })

  it('a life insurance payout is named by whose policy pays, in the first year alone, beside a home sale and a gift', () => {
    const metaOf = (d: ScenarioDraft) => {
      const base = buildTableBase(d, undefined, 'entered')
      if (base.kind === 'withheld') throw new Error(base.reason)
      return tableRequestsOn(d, base, d).meta
    }
    const plain = metaOf(DEV_SEEDS.retired)
    const spans = plain.people.map((p) => p.lastAge - p.currentAge)
    const first = spans[0]! <= spans[1]! ? 0 : 1
    const on = (i: number): ScenarioDraft['lifeInsuranceByPerson'] => [0, 1].map((j) => (j === i ? { amount: 500_000, ends: 'never' as const, paysOther: true } : null))
    const insured: ScenarioDraft = { ...DEV_SEEDS.retired, lifeInsuranceByPerson: on(first) }
    const meta = metaOf(insured)
    const rows = rowsOf(insured)
    const alone = Math.min(...spans) + 1
    expect(rows.filter((r) => (r.oneTimeIn ?? 0) > 0).map((r) => r.t)).toEqual([alone])
    expect(meta.oneTime).toHaveLength(1)
    const v = cashFlowsView(input({ plan: ready(rows, meta), drill: 'other' }))
    const heads = leavesOf(tableOf(v).columns).map((l) => l.header)
    expect(heads).toContain(copy.cashFlowsColOneTimeLife)
    expect(heads).toContain(slots.lifeInsuranceOf(tablePerson(insured, first, 0, 0).possessive))
    const notesOf = (d: ScenarioDraft) => cashFlowsView(input({ plan: ready(rowsOf(d), metaOf(d)) })).footnotes
    expect(notesOf(insured)).not.toContain(copy.cashFlowsLifeNotHere)
    // On the one who lives longer, no table year holds it: the item says so and the note does.
    const second: ScenarioDraft = { ...insured, lifeInsuranceByPerson: on(1 - first) }
    expect(metaOf(second).oneTime![0]!.neverDue).toBe(true)
    expect(notesOf(second)).toContain(copy.cashFlowsLifeNotHere)
    // Beside a home sale: the payout's place comes first, the sale's stays last, and the words name neither one alone.
    const both: ScenarioDraft = {
      ...insured,
      longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 60_000, years: 2 }, { kind: 'nursing-home', yearlyCost: 60_000, years: 2 }],
      careHomeChanges: { homeSale: { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true } },
    }
    expect(metaOf(both).oneTime!.map((i) => i.kind)).toEqual(['lifeInsurance', 'homeSale'])
    expect(oneTimeWords(metaOf(both)).col).toBe(copy.cashFlowsColOneTimeLifeBeside)
    expect(rowsOf(both).find((r) => (r.oneTimeInByItem?.[1] ?? 0) > 0)!.oneTimeInByItem).toEqual([0, 450_000])
    // A run-out before it: its own late line, never the gift's.
    const last = rows.at(-1)!
    const broke: LedgerYearRow[] = rows.slice(0, 5).map((r, i) => (i === 4 ? { ...r, ranOut: true } : r))
    const after = { years: [{ kind: 'run-out', t: 4 }, { kind: 'after', t: 5, alive: last.alive, socialSecurity: 0, unpaidBills: 0, loanOwed: 0, loanPaid: 0 }] } as unknown as LedgerAfterRunOut
    expect(laterYearsNotes(meta, broke, after)).toContain(copy.afterRunOutLifeNote)
    expect(laterYearsNotes(meta, broke, after)).not.toContain(copy.afterRunOutOneTimeNote)
    expect(laterYearsNotes(metaOf(second), broke, after)).not.toContain(copy.afterRunOutLifeNote)
  })

  it('a plan with no long-term care cost never draws the column or its note', () => {
    const v = cashFlowsView(input({ plan: ready(rowsOf(DEV_SEEDS.retired)), drill: 'expenses' }))
    expect(leafIds(tableOf(v).columns)).not.toContain('care')
    expect(v.footnotes).not.toContain(copy.cashFlowsCareNote)
  })
})

describe('cashFlowsView — a working year’s Medicare (U10’s second read, D-H2 and D-W8)', () => {
  const premiums = (medicare: number, extras = 0, acaNet = 0) => ({ acaNet, medicare, irmaaSurcharge: 0, medicareExtras: extras })

  it('D-H4: Recommended drawn on a record ranked on Leave more behind: the balance tables say they count pre-tax money before the heirs’ tax; the Summary says nothing of it', () => {
    const offers = { working: null, kept: [], recommended: true, paired: 'Recommended' }
    const rec = (over: Partial<CashFlowsInput>) => cashFlowsView(input({ offers, pick: 'recommended', other: ready(ROWS), otherName: 'Recommended', recommendedHeirs: true, ...over }))
    expect(rec({ tab: 'accounts', accounts: 'end' }).footnotes).toContain(copy.recommendedBeforeHeirsTax)
    expect(rec({}).footnotes, 'the Summary holds no balance').not.toContain(copy.recommendedBeforeHeirsTax)
    expect(rec({ tab: 'accounts', accounts: 'end', recommendedHeirs: false }).footnotes).not.toContain(copy.recommendedBeforeHeirsTax)
    const paired = rec({ pick: 'paired', pairedColumns: ['income-tax', 'end-total'] })
    expect(paired.footnotes).toContain(copy.recommendedBeforeHeirsTax)
    expect(paired.csv!.split('\r\n')).toContain(`"${copy.recommendedBeforeHeirsTax}"`)
  })

  it('U10’s small read, R-W3: beside the what-if with no Spending column, the note that sends a state’s tax on pay to Spending says when it shows there; with a Spending column, as under one plan', () => {
    const offers = { working: null, kept: [], recommended: false, paired: 'Work to 63' }
    const unpriced = ready(ROWS, { ...META, stateTaxReading: 'unpriced' })
    const pair = (pairedColumns: CashFlowsInput['pairedColumns']) =>
      cashFlowsView(input({ offers, pick: 'paired', plan: unpriced, other: unpriced, otherName: 'Work to 63', pairedColumns }))
    const without = pair(['income-tax', 'end-total'])
    expect(without.footnotes).toContain(copy.workbenchPayCheckStateInWPaired)
    expect(without.footnotes).not.toContain(copy.workbenchPayCheckStateInW)
    expect(without.csv!.split('\r\n')).toContain(`"${copy.workbenchPayCheckStateInWPaired}"`)
    expect(copy.workbenchPayCheckStateInWPaired).toMatch(/which shows as Spending when you choose one plan\.$/)
    const withSpending = pair(['spending', 'income-tax', 'end-total'])
    expect(withSpending.footnotes).toContain(copy.workbenchPayCheckStateInW)
    expect(withSpending.footnotes).not.toContain(copy.workbenchPayCheckStateInWPaired)
    // PA's reading: its twin, the same way.
    const pa = ready(ROWS, { ...META, stateTaxReading: 'class-based' })
    const paPair = cashFlowsView(input({ offers, pick: 'paired', plan: pa, other: pa, otherName: 'Work to 63', pairedColumns: ['income-tax'] }))
    expect(paPair.footnotes).toContain(copy.workbenchPayCheckStatePayInWPaired)
    expect(copy.workbenchPayCheckStatePayInWPaired).toMatch(/which shows as Spending when you choose one plan\.$/)
    // One plan's table keeps the plain form (its Summary shows Spending).
    expect(cashFlowsView(input({ plan: unpriced })).footnotes).toContain(copy.workbenchPayCheckStateInW)
  })

  it('the one who stopped with cover of their own: a note in its first year, and the Medicare note still in its own; the column takes the neutral name', () => {
    const working = (t: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow => ({ ...distinctRow(t), payByPerson: [100_000, 0], alive: [true, true], premiums: premiums(0), ...over })
    const parts = (cover: 'marketplace' | 'other') => [{ ...premiums(0), cover: 'none' as const }, { ...premiums(0, 0, 6_800), cover }]
    const own = (t: number, cover: 'marketplace' | 'other' = 'marketplace') => working(t, { premiums: premiums(0, 0, 6_800), premiumsByPerson: parts(cover), acaIncome: 180_000 })
    const rows = [own(0), own(1), working(2, { premiums: premiums(5_000, 717) })]
    const notes = cashFlowsView(input({ plan: ready(rows) })).yearNotes.filter((n) => n.includes('your savings pay'))
    expect(notes).toEqual([
      slots.cashFlowsYearNote(2026, 'From this year, your savings pay for Alex’s own health cover while Sam still works: about $6,800 this year.'),
      slots.cashFlowsYearNote(2028, 'From this year, your savings pay Alex’s Medicare premiums while Sam still works: about $5,700 this year.'),
    ])
    const headers = (over: Partial<TableMeta>) => {
      const v = cashFlowsView(input({ plan: ready(rows, { ...META, ...over }) }))
      return JSON.stringify(v.body)
    }
    expect(headers({ otherCover: true })).toContain(copy.healthCoverHeading)
    expect(headers({ otherCover: true })).not.toContain(copy.workbenchLineMarketplace)
    expect(headers({})).toContain(copy.workbenchLineMarketplace)
  })

  it('the first working year whose premiums are paid notes whose Medicare savings pay while the other still works; never with two at work, a Marketplace premium, or a year the money runs out', () => {
    const working = (t: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow => ({ ...distinctRow(t), premiums: premiums(0), ...over })
    const sam = { payByPerson: [100_000, 0], alive: [true, true] }
    const rows = [working(0), working(1), working(2, { ...sam, premiums: premiums(5_000, 717) }), working(3, { ...sam, premiums: premiums(5_100, 720) })]
    const v = cashFlowsView(input({ plan: ready(rows) }))
    const note = slots.cashFlowsYearNote(2028, 'From this year, your savings pay Alex’s Medicare premiums while Sam still works: about $5,700 this year.')
    expect(v.yearNotes).toContain(note)
    expect(v.yearNotes.filter((n) => n.includes('your savings pay')), 'once, in its first year').toHaveLength(1)
    expect(v.csv!.split('\r\n')).toContain(`"${note}"`)
    // "you" as the one at work: the verb agrees.
    const you: TablePerson = { ...person('you', 60, 84), mid: 'you', possessive: 'your', you: true }
    const yours = cashFlowsView(input({ plan: ready(rows, { ...META, people: [you, person('Alex', 58, 92)] }) }))
    expect(yours.yearNotes.join(' ')).toContain('your savings pay Alex’s Medicare premiums while you still work:')
    for (const [why, over] of [
      ['both at work', { payByPerson: [100_000, 90_000] }],
      ['a Marketplace premium', { ...sam, premiums: premiums(5_000, 0, 3_000) }],
      ['the money runs out', { ...sam, premiums: premiums(5_000), ranOut: true }],
    ] as const) {
      const r = cashFlowsView(input({ plan: ready([working(0), working(1, over)]) }))
      expect(r.yearNotes.join(' '), why).not.toContain('your savings pay')
    }
    // U6: the one at work is charged Medicare too once their job gives no cover, so the figure holds two people's bills.
    const withWorkerFrom = (medicareFrom: number) => cashFlowsView(input({ plan: ready(rows, { ...META, lastStop: { person: 0, year: 2032, medicareFrom } }) })).yearNotes.join(' ')
    expect(withWorkerFrom(2028), 'both are charged').not.toContain('your savings pay')
    expect(withWorkerFrom(2029), 'only the one who stopped, yet').toContain(note)
    // A year priced on the Marketplace whose discount pays the whole premium is still one.
    const free = cashFlowsView(input({ plan: ready([working(0), working(1, { ...sam, premiums: premiums(5_000), acaIncome: 40_000 })]) }))
    expect(free.yearNotes.join(' ')).not.toContain('your savings pay')
    // U7: a bill pay covered is not paid from savings, and the year says what covered it, once.
    const covered = (t: number) => working(t, { ...sam, premiums: premiums(5_000), workingYear: { ...distinctRow(t).workingYear!, paidFromLeftOver: 5_000 } })
    const pay = cashFlowsView(input({ plan: ready([working(0), covered(1), covered(2)]) })).yearNotes
    expect(pay.join(' ')).not.toContain('your savings pay')
    expect(pay.filter((n) => n.includes('pay covers'))).toEqual([
      slots.cashFlowsYearNote(2027, 'B9 doesn’t draw from some of your accounts until 59½. From this year, your other accounts can’t pay all your premiums and taxes. Money left over from pay covers about $5,000 this year.'),
    ])
    // A retired year's premiums are no working year's note.
    const { workingYear: _gone, ...retiredRow } = distinctRow(0)
    expect(cashFlowsView(input({ plan: ready([{ ...retiredRow, payByPerson: [0, 0], premiums: premiums(5_000) }]) })).yearNotes.join(' ')).not.toContain('your savings pay')
  })
})
