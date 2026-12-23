import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture } from '@engine/simulate'
import { buildSpineParams, buildTableBase } from '@intake/intakeMap'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../../devSeeds'
import { totalAcrossBuckets } from '@engine/sequencing'
import { ROUGH_WINDOW_YEARS } from '@engine/reference/roughSequence'
import type { LedgerYearRow } from '@shared/model'
import type { SourceAccount } from '@intake/intakeMap'
import { copy, slots } from '../../../copy'
import { tableRequestsOn, type TableMeta, type TablePerson } from '../../../workbench/tableRun'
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
  return {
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
function accountsOracle(table: AccountsTable, r: LedgerYearRow): Record<string, number> {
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
const ready = (rows: readonly LedgerYearRow[], meta: TableMeta = META, answerKey = 'headline:final:k1'): RunRows => ({ kind: 'ready', rows, meta, updating: false, answerKey })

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
      'draw-taxable', 'draw-pretax', 'draw-roth', 'hsa-spend',
      'spending', 'income-tax', 'tax-on-pay', 'payroll', 'put-in-taxable', 'put-in-pretax', 'put-in-roth', 'put-in-hsa',
      'conversion', 'not-kept',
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
      saving: ['put-in-taxable', 'put-in-pretax', 'put-in-roth', 'put-in-hsa', 'into-savings', 'left-over', 'kept-in-taxable'],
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
    expect(copy.cashFlowsYieldTaxedNote).toMatch(/^Interest and dividends kept in the account are what the money in Taxable pays in the year: any brokerage account you entered, and money the plan moves there, such as required withdrawals you don’t spend./)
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

  it('no column B9 does not emit: no total, no goals, no federal/state split, and no Other inflows on a plan with no one-time money', () => {
    const headers = (columns: readonly CfNode[]): string[] => columns.flatMap((c) => [c.header, ...(c.kind === 'group' ? headers(c.columns) : [])])
    for (const drill of [null, 'income', 'distribution', 'expenses', 'saving'] as const) {
      const all = headers(tableOf(cashFlowsView(input({ drill }))).columns).join(' | ')
      expect(all).not.toMatch(/Total|Goals|Other inflows|Federal|State|FICA|Net flows/i)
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
    for (const gone of ['pay-0', 'pay-1', 'tax-on-pay', 'payroll', 'put-in-taxable', 'conversion', 'not-kept']) expect(ids).not.toContain(gone)
    expect(ids).toContain('spending')
    expect(ids).toContain('income-tax')
    expect(t.rows[0]!.cells['spending']!.text).toBe('')
    // A group whose top fields are all empty, gone with them: Planned saving has nothing put in and no from-pay lines.
    expect(groupsOf(t.columns).map((g) => g.id)).not.toContain('saving')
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
    const noExtras = ROWS.map((r) => distinctRow(r.t, { premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 } }))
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
  })
  const view = (over: Partial<CashFlowsInput> = {}) => cashFlowsView(input({ plan: ready(rows, ONE_TIME_META), ...over }))

  it('the top: Other inflows after Planned distribution in the in band, one column (`oneTimeIn`), drillable; its note under the table', () => {
    const v = view()
    const t = tableOf(v)
    const band = t.columns.find((c) => c.kind === 'group' && c.id === 'in') as Extract<CfNode, { kind: 'group' }>
    expect(band.columns.map((c) => c.id)).toEqual(['income', 'distribution', 'other'])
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
    const line = 'Every figure on this page uses spending as entered, without Guardrails. Your plan’s reading with Guardrails is on Retirement → Analysis, under Probability and Retirement Details.'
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
    const STEADY = '"One future, in a steady market, with stocks and bonds each at their own middle return every year. It is one future among many, never a forecast."'
    const STATE = '"State income tax isn’t priced yet. In a taxing state, that’s a real yearly bill."'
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
    const FILE_LINE = 'Every figure in this file is this what-if with spending as entered, without Guardrails. That’s because each year’s spending with Guardrails and that year’s savings have to come from one run, and that table isn’t built yet. Its reading with Guardrails is its ring on Retirement → Analysis → Probability, once it is open there.'
    expect(slots.ruleScopeWhatIf('Guardrails', true, true)).toBe(FILE_LINE)
    const pageLine = slots.ruleScopeWhatIf('Guardrails', true)
    expect(pageLine, '[test setup] the page form names the answer pinned over it').toContain('pinned at the top')
    const filed = cashFlowsView(input({ offers, plan: ready(holds), ruleClause: pageLine, ruleClauseFile: FILE_LINE }))
    expect(filed.ruleScope, 'the page keeps its own line').toBe(pageLine)
    expect(closing(filed).slice(-2)).toEqual([STATE, `"${FILE_LINE}"`])
    expect(filed.csv, 'the page’s line is not in the file').not.toContain('pinned at the top')
    expect(slots.workbenchRoughWhat(1966, 1995, 30)).toBe(
      'One future, in a rough market, with middle lifespans. The market runs as history did from 1966 to 1995, scaled to your plan’s own market. That was the worst 30-year start for a retiree with half in stocks. Markets can do worse. After those 30 years it is steady.',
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
      // says, the notes under the table, each year's notes, the sources key as printed, the footnotes, the stopgaps). The
      // premiums line in its file form (U10's small read, O-W1 with R-H2: the file has no drill to send the reader to).
      const fileForm = (l: string) => l.replace(copy.cashFlowsPremiumsWherePage, copy.cashFlowsPremiumsWhereFile)
      expect(lines.slice(heads.length + t.rows.length)).toEqual([
        [''],
        [copy.workbenchSteadyWhatFile],
        ...v.lines.slice(1).map((l) => [l]),
        [copy.displayTodaysDollarsLine],
        ...v.tableNotes.map((l) => [fileForm(l)]),
        ...v.yearNotes.map((l) => [l]),
        ...v.sourceKey.map((e) => [`${e.label}: ${e.accounts}`]),
        ...v.footnotes.map((l) => [l]),
        ...v.stopgaps.map((l) => [l]),
      ])
      // Nothing the page prints under or over its table is missing from the file (the lifespans, whose age is which, the
      // "~" key and the year notes the walk found missing).
      const file = lines.flat()
      for (const l of [...v.lines.slice(1), ...v.yearNotes, ...v.footnotes, ...v.tableNotes.map(fileForm)]) expect(file).toContain(l)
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
    const HEAD = 'One future, in a rough market, with middle lifespans. The market runs as history did from 1966 to 1995, scaled to your plan’s own market.'
    const LANDS = 'History’s 1966 lands on 2026, while you’re still working, and its 1973–74 stock market drop on 2033 and 2034.'
    const TAIL = 'Markets can do worse. After those 30 years it is steady.'
    const at = (year: number, from: 'answer' | 'lever' = 'answer'): TableMeta => ({ ...META, route: 'dated', stopYear: year, stopFrom: from })
    const one = cashFlowsView(input({ future: 'rough', plan: ready(ROWS, at(2035)) }))
    const words = `${HEAD} ${LANDS} Work stops in 2035, which meets history’s 1975, after the drop. ${TAIL}`
    expect(one.lines[0]).toBe(words)
    expect(one.caption).toBe(words)
    const file = one.csv!.split('\r\n')
    expect(file[file.indexOf('') + 1], 'the file closes on the page’s own rough line').toBe(`"${words}"`)
    // Maps, over the same run: the same line.
    expect(cashFlowsView(input({ future: 'rough', plan: ready(ROWS, at(2035)), tab: 'maps' })).lines[0]).toBe(words)
    // A picked what-if that stops in another year: its own year.
    const other = cashFlowsView(input({ future: 'rough', pick: 'new', offers: { working: 'New what-if', kept: [], recommended: false, paired: null }, plan: ready(ROWS, at(2035)), other: ready(ROWS, at(2033, 'lever')), otherName: 'New what-if' }))
    expect(other.lines[0]).toBe(`${HEAD} ${LANDS} Work stops in 2033, which meets history’s 1973, the drop’s first year. ${TAIL}`)
    // Your plan beside a what-if that stops two years sooner: each run named, the gap line, the odds' place named whole.
    const paired = cashFlowsView(input({ future: 'rough', pick: 'paired', offers: { working: null, kept: [], recommended: false, paired: 'Stop sooner' }, plan: ready(ROWS, at(2035)), other: ready(ROWS, at(2033, 'lever')), otherName: 'Stop sooner', pairedColumns: ['income-tax', 'end-total'] }))
    const pairWords = `${HEAD} ${LANDS} Your plan: work stops in 2035, which meets history’s 1975, after the drop. Stop sooner: work stops in 2033, which meets history’s 1973, the drop’s first year. Part of any gap between the two here comes from where this one history’s drop lands against each stop. The odds on Retirement → Analysis → Probability compare the two stop years across many futures. ${TAIL}`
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
    const line = 'In this table, work stops in 2031, the date without your Guardrails.'
    const one = cashFlowsView(input({ plan: ready(ROWS, entered) }))
    expect(one.lines).toContain(line)
    expect(one.csv).toContain(line)
    const same = cashFlowsView(input({ offers, pick: 'paired', plan: ready(ROWS, entered), other: ready(ROWS, entered), otherName: 'Work to 63' }))
    expect(same.lines.filter((l) => l.includes('work stops'))).toEqual([line])
    const differ = cashFlowsView(input({ offers, pick: 'paired', plan: ready(ROWS, entered), other: ready(ROWS, lever(2033)), otherName: 'Work to 63' }))
    const both = ['Your plan: work stops in 2031, the date without your Guardrails.', 'Work to 63: work stops in 2033, the year this what-if sets.']
    expect(differ.lines.filter((l) => l.includes('work stops'))).toEqual(both)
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
    expect(copy.cashFlowsOneTimeNotePairedSale).not.toContain('Planned saving')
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
    expect(cashFlowsView(input({ tab: 'accounts', accounts: 'deposits' })).footnotes).toContain(copy.workbenchMatchNote)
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
    const plainBase = buildTableBase(MORTGAGE, undefined, 'entered')
    if (plainBase.kind === 'withheld') throw new Error(plainBase.reason)
    expect('loanPaidOffEarly' in tableRequestsOn(MORTGAGE, plainBase, MORTGAGE).meta, 'no early payoff: absent').toBe(false)
    expect(cashFlowsView(input({ plan: ready(rows, { ...META, loanPaidOffEarly: true }), drill: 'expenses' })).footnotes).toContain(
      `${copy.cashFlowsLoanNote} In the year a loan is paid off early, this holds what was still owed on it, paid at once.`,
    )
  })

  it('a plan with no loan never draws the column or its note', () => {
    const v = cashFlowsView(input({ plan: ready(rowsOf(DEV_SEEDS.retired)), drill: 'expenses' }))
    expect(leafIds(tableOf(v).columns)).not.toContain('loan-payments')
    expect(v.footnotes).not.toContain(copy.cashFlowsLoanNote)
  })

  it('U10’s second read, D-H2, and its small read, O-W1 with R-H2: on a retired seed’s own run, the Summary’s premiums line quotes the first year’s premiums and the first year at their highest as the Expenses drill’s columns hold them; the page sends the reader to the drill, the file says it has none', () => {
    const rows = rowsOf(DEV_SEEDS.retired)
    const total = (r: LedgerYearRow) => r.premiums.acaNet + r.premiums.medicare + r.premiums.medicareExtras
    const hundreds = (r: LedgerYearRow) => Math.round(total(r) / 100)
    const r0 = rows[0]!
    expect(total(r0), '[non-vacuity] the seed pays a premium in its first year').toBeGreaterThan(1_000)
    // The highest, by hand: the largest $100-grain figure of any year the money does not run out in, and its first year.
    const funded = rows.filter((r) => !r.ranOut)
    const most = Math.max(...funded.map(hundreds))
    const top = funded.find((r) => hundreds(r) === most)!
    expect(most, '[non-vacuity] a later year’s premiums print higher than the first’s on this seed').toBeGreaterThan(hundreds(r0))
    const fmt = (n: number) => (n * 100).toLocaleString('en-US')
    const head = `Health premiums are paid on top of Spending: ~$${fmt(hundreds(r0))} in 2026 and ~$${fmt(most)} in ${2026 + top.t}, their highest.`
    const v = cashFlowsView(input({ plan: ready(rows) }))
    expect(v.tableNotes[0]).toBe(`${head} Press Expenses, above Spending, to see their columns.`)
    const file = v.csv!.split('\r\n')
    expect(file).toContain(`"${head} This file has no column for them; on the Cash Flows page they open under Expenses."`)
    expect(file.join(' '), 'the file never sends the reader to a drill it lacks').not.toContain('Press Expenses')
    // The drill's own cells: Marketplace, Medicare (its surcharge part of it) and the extras add to each figure the line quotes.
    const d = tableOf(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })))
    const cells = (k: number) => {
      const cell = (id: string) => d.rows[k]!.cells[id]?.value ?? 0
      return Math.round((cell('aca-net') + cell('medicare') + cell('medicare-extras')) / 100)
    }
    expect(cells(0)).toBe(hundreds(r0))
    expect(cells(top.t)).toBe(most)
  })
})

describe('cashFlowsView — health premiums under the Summary and a working year’s Medicare (U10’s second read, D-H2 and D-W8)', () => {
  const premiums = (medicare: number, extras = 0, acaNet = 0) => ({ acaNet, medicare, irmaaSurcharge: 0, medicareExtras: extras })
  const noPremiums = (r: LedgerYearRow): LedgerYearRow => ({ ...r, premiums: premiums(0) })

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

  it('the Summary’s line names the first year a premium is paid, on a $100 grain; never in a drill, on Accounts or in the pair; none where no year pays one', () => {
    const rows = [noPremiums(distinctRow(0)), noPremiums(distinctRow(1)), { ...distinctRow(2), premiums: premiums(4_869.6, 5_855.76) }, distinctRow(3)]
    const v = cashFlowsView(input({ plan: ready(rows) }))
    expect(v.tableNotes[0]).toBe('Health premiums are paid on top of Spending: ~$10,700 in 2028. Press Expenses, above Spending, to see their columns.')
    expect(cashFlowsView(input({ plan: ready(rows), drill: 'expenses' })).tableNotes.join(' ')).not.toContain('Health premiums')
    expect(cashFlowsView(input({ plan: ready(rows), tab: 'accounts', accounts: 'end' })).tableNotes.join(' ')).not.toContain('Health premiums')
    const offers = { working: null, kept: [], recommended: false, paired: 'Work to 63' }
    expect(cashFlowsView(input({ offers, pick: 'paired', plan: ready(rows), other: ready(rows), otherName: 'Work to 63' })).tableNotes).toEqual([])
    expect(cashFlowsView(input({ plan: ready(rows.map(noPremiums)) })).tableNotes.join(' ')).not.toContain('Health premiums')
    // A premium under $50 rounds to $0 and is no year that pays one.
    expect(cashFlowsView(input({ plan: ready([{ ...distinctRow(0), premiums: premiums(40) }, { ...distinctRow(1), premiums: premiums(900) }]) })).tableNotes[0]).toContain(': ~$900 in 2027.')
  })

  it('U10’s small read, O-W1 with R-H2: a later year whose premiums print higher is named too, its first such year, never the year the money runs out; the file’s form says it has no column for them', () => {
    const at = (t: number, medicare: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow => ({ ...distinctRow(t), premiums: premiums(medicare), ...over })
    const PAGE = 'Press Expenses, above Spending, to see their columns.'
    const FILE = 'This file has no column for them; on the Cash Flows page they open under Expenses.'
    const notes = (rows: LedgerYearRow[]) => {
      const v = cashFlowsView(input({ plan: ready(rows) }))
      return { page: v.tableNotes[0], file: v.csv!.split('\r\n').find((l) => l.includes('Health premiums')) }
    }
    // Rising, then two years tied at the most on the $100 grain (12,351 and 12,449 both print ~$12,400): the first of them.
    const rising = notes([at(0, 0), at(1, 5_717), at(2, 9_000), at(3, 12_351), at(4, 12_449), at(5, 6_300)])
    expect(rising.page).toBe(`Health premiums are paid on top of Spending: ~$5,700 in 2027 and ~$12,400 in 2029, their highest. ${PAGE}`)
    expect(rising.file).toBe(`"Health premiums are paid on top of Spending: ~$5,700 in 2027 and ~$12,400 in 2029, their highest. ${FILE}"`)
    // The U11 cold read, D21: "~" marks a worked-out figure, so never "about ~$" (one mark said twice).
    for (const line of [rising.page, rising.file]) expect(line).not.toMatch(/about ~/)
    // A later year that prints the same as the first is no higher: the first year alone.
    expect(notes([at(0, 7_480), at(1, 7_520), at(2, 7_000)]).page).toBe(`Health premiums are paid on top of Spending: ~$7,500 in 2026. ${PAGE}`)
    // The year the money runs out holds what the year asked for, not what was paid: never the highest.
    expect(notes([at(0, 7_500), at(1, 8_000), at(2, 20_000, { ranOut: true })]).page).toBe(
      `Health premiums are paid on top of Spending: ~$7,500 in 2026 and ~$8,000 in 2027, their highest. ${PAGE}`,
    )
    // The figure is the drill's three columns, the surcharge inside Medicare counted once.
    expect(notes([at(0, 5_000), { ...distinctRow(1), premiums: { acaNet: 1_000, medicare: 6_000, irmaaSurcharge: 1_500, medicareExtras: 2_000 } }]).page).toContain('and ~$9,000 in 2027, their highest.')
    // U11 round 1, D4: the FIRST year is never the run-out year either. A plan whose only premium year runs out (the
    // `failing` seed's one row, 2026) prints no line, page or file; a run-out first year with a paid year after it names
    // the paid year alone.
    const onlyRunOut = cashFlowsView(input({ plan: ready([at(0, 10_700, { ranOut: true })]) }))
    expect(onlyRunOut.tableNotes.join(' '), 'only the run-out year pays: no line').not.toContain('Health premiums')
    expect(onlyRunOut.csv!.split('\r\n').some((l) => l.includes('Health premiums')), 'nor in the file').toBe(false)
    expect(notes([at(0, 0), at(1, 9_000, { ranOut: true })]).page, 'a run-out year after a year with none').toBeUndefined()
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
    expect(copy.workbenchPayCheckStateInWPaired).toMatch(/which shows under Spending when one plan is shown\.$/)
    const withSpending = pair(['spending', 'income-tax', 'end-total'])
    expect(withSpending.footnotes).toContain(copy.workbenchPayCheckStateInW)
    expect(withSpending.footnotes).not.toContain(copy.workbenchPayCheckStateInWPaired)
    // PA's reading: its twin, the same way.
    const pa = ready(ROWS, { ...META, stateTaxReading: 'class-based' })
    const paPair = cashFlowsView(input({ offers, pick: 'paired', plan: pa, other: pa, otherName: 'Work to 63', pairedColumns: ['income-tax'] }))
    expect(paPair.footnotes).toContain(copy.workbenchPayCheckStatePayInWPaired)
    expect(copy.workbenchPayCheckStatePayInWPaired).toMatch(/which shows under Spending when one plan is shown\.$/)
    // One plan's table keeps the plain form (its Summary shows Spending).
    expect(cashFlowsView(input({ plan: unpriced })).footnotes).toContain(copy.workbenchPayCheckStateInW)
  })

  it('the first working year whose premiums are paid notes whose Medicare savings pay while the other still works; never with two at work, a Marketplace premium, or a year the money runs out', () => {
    const working = (t: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow => ({ ...distinctRow(t), premiums: premiums(0), ...over })
    const sam = { payByPerson: [100_000, 0], alive: [true, true] }
    const rows = [working(0), working(1), working(2, { ...sam, premiums: premiums(5_000, 717) }), working(3, { ...sam, premiums: premiums(5_100, 720) })]
    const v = cashFlowsView(input({ plan: ready(rows) }))
    const note = slots.cashFlowsYearNote(2028, 'From this year, Alex’s Medicare premiums are paid from savings while Sam still works: about ~$5,700 this year.')
    expect(v.yearNotes).toContain(note)
    expect(v.yearNotes.filter((n) => n.includes('Medicare premiums are paid from savings')), 'once, in its first year').toHaveLength(1)
    expect(v.csv!.split('\r\n')).toContain(`"${note}"`)
    // "you" as the one at work: the verb agrees.
    const you: TablePerson = { ...person('you', 60, 84), mid: 'you', possessive: 'your', you: true }
    const yours = cashFlowsView(input({ plan: ready(rows, { ...META, people: [you, person('Alex', 58, 92)] }) }))
    expect(yours.yearNotes.join(' ')).toContain('Alex’s Medicare premiums are paid from savings while you still work:')
    for (const [why, over] of [
      ['both at work', { payByPerson: [100_000, 90_000] }],
      ['a Marketplace premium', { ...sam, premiums: premiums(5_000, 0, 3_000) }],
      ['the money runs out', { ...sam, premiums: premiums(5_000), ranOut: true }],
    ] as const) {
      const r = cashFlowsView(input({ plan: ready([working(0), working(1, over)]) }))
      expect(r.yearNotes.join(' '), why).not.toContain('Medicare premiums are paid from savings')
    }
    // U6: the one at work is charged Medicare too once their job gives no cover, so the figure holds two people's bills.
    const withWorkerFrom = (medicareFrom: number) => cashFlowsView(input({ plan: ready(rows, { ...META, lastStop: { person: 0, year: 2032, medicareFrom } }) })).yearNotes.join(' ')
    expect(withWorkerFrom(2028), 'both are charged').not.toContain('Medicare premiums are paid from savings')
    expect(withWorkerFrom(2029), 'only the one who stopped, yet').toContain(note)
    // A year priced on the Marketplace whose discount pays the whole premium is still one.
    const free = cashFlowsView(input({ plan: ready([working(0), working(1, { ...sam, premiums: premiums(5_000), acaIncome: 40_000 })]) }))
    expect(free.yearNotes.join(' ')).not.toContain('Medicare premiums are paid from savings')
    // U7: a bill pay covered is not paid from savings, and the year says what covered it, once.
    const covered = (t: number) => working(t, { ...sam, premiums: premiums(5_000), workingYear: { ...distinctRow(t).workingYear!, paidFromLeftOver: 5_000 } })
    const pay = cashFlowsView(input({ plan: ready([working(0), covered(1), covered(2)]) })).yearNotes
    expect(pay.join(' ')).not.toContain('Medicare premiums are paid from savings')
    expect(pay.filter((n) => n.includes('money left over from pay'))).toEqual([
      slots.cashFlowsYearNote(2027, 'From this year, money left over from pay covers premiums and taxes when your open accounts can’t: about ~$5,000 this year.'),
    ])
    // A retired year's premiums are no working year's note.
    const { workingYear: _gone, ...retiredRow } = distinctRow(0)
    expect(cashFlowsView(input({ plan: ready([{ ...retiredRow, payByPerson: [0, 0], premiums: premiums(5_000) }]) })).yearNotes.join(' ')).not.toContain('Medicare premiums are paid from savings')
  })
})
