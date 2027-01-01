import { describe, expect, it } from 'vitest'
import { ledgerRowEndTotal, ledgerRowMarketGrowth, ledgerRowOpeningSavings, ledgerRowDeposits, ledgerRowWatchedDollars } from '@engine/sequencing'
import { simulate } from '@engine/simulate'
import { priceShiftFor } from '@engine/priceIndex'
import { isDateRoute } from '@intake/intakeMap'
import type { BandFanYear, DateSearchOutcome, LedgerYearRow } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { copy, slots } from '../copy'
import { DEV_SEEDS } from '../devSeeds'
import { DOLLARS_ON, hasFixedIncome, inTodaysDollars, levelAt, raisedFan, raisedReady, raisedRun } from '../futureDollars'
import { futureLines, futureRateWords } from '../futureDollarsWords'
import { ROUTE_ROWS } from '../shell/routes'
import { cashFlowsView, leavesOf, type AccountsTable, type CashFlowsInput, type CashFlowsTab, type RunRows } from '../screens/retirement/cashFlowsView'
import { tableRunFor } from '../workbench/tableRun'

/** The switch on real seed rows, asked for as the page asks (`taxEstimateView.test.ts`' own way in). */
type Ready = Extract<RunRows, { kind: 'ready' }>
function rowsOf(draft: ScenarioDraft, offsetYears?: number, view: 'steady' | 'rough' = 'steady'): Ready {
  const answer =
    offsetYears === undefined
      ? { kind: 'headline', tier: 'final', draft, inputKey: 'k' }
      : { kind: 'date', tier: 'final', draft, inputKey: 'k', outcome: { kind: 'dates', floor: { kind: 'confirmed-date' }, lifestyle: { kind: 'confirmed-date' }, tier: 'final', seed: 1, band: { offsetYears, track: 'lifestyle' } } as unknown as DateSearchOutcome }
  const run = tableRunFor(answer as unknown as ModelAnswer)
  if (run.kind !== 'run' || run.views[view].kind !== 'run') throw new Error('no run')
  const { params, seed, options } = run.views[view].request
  const res = simulate(params, seed, options)
  if (res.indeterminate || res.infeasible) throw new Error('no rows')
  return { kind: 'ready', rows: res.distribution.ledgerRows ?? [], after: res.distribution.ledgerAfterRunOut ?? null, meta: run.meta, updating: false, answerKey: 'k' }
}

/** Prices against 2026, worked here from the sources and never from the module: 2.41% a year to 2035 (the 2026 Social Security
 *  Trustees' index, 100.00 to 123.87), then the 2026 Medicare Trustees Report's 2.4%. */
const PRICES: readonly number[] = Array.from({ length: 61 }, (_, k) => 1.0241 ** Math.min(k, 9) * 1.024 ** Math.max(0, k - 9))

const mortgage = rowsOf(DEV_SEEDS.mortgage)
const retired = rowsOf(DEV_SEEDS.retired)
const runsOut = rowsOf(DEV_SEEDS.healthgap, undefined, 'rough')
const working = rowsOf(DEV_SEEDS.datenc, 4)

const input = (plan: RunRows, over: Partial<CashFlowsInput> = {}): CashFlowsInput => ({
  tab: 'summary',
  drill: null,
  maps: { t: null, choice: 'flow' },
  readOnly: false,
  accounts: 'end',
  future: 'steady',
  pick: 'plan',
  offers: { working: null, kept: [], recommended: false, paired: null },
  plan,
  roughYears: { start: 1966, end: 1995, years: 30, dropStart: 1973 },
  wallCalendarYear: 2026,
  stateClause: null,
  planPrice: null,
  ...over,
})

// Two plans no seed holds. His 4% inflation on a loan, a policy and a set withdrawal: 1.04^5 = 1.2166529; the loan pays $500 a month at 0%,
// from December 2026 on $120,500, so $120,000 is owed at the end of 2026 and $90,000 at the end of 2031.
const Y = DEV_SEEDS.retired.startCalendarYear
const [IRA] = DEV_SEEDS.retired.enteredAccounts
const POLICY = { amount: 500_000, ends: 'never', paysOther: true } as const
const TOGETHER: ScenarioDraft = {
  ...DEV_SEEDS.retired,
  ownRates: { inflationPct: 4 },
  enteredAccounts: [IRA!, { ...IRA!, id: 'roth', kind: 'roth-ira', valueToday: 400_000 }],
  loans: [{ id: 'l', name: 'House', owner: 'both', balance: 120_500, balanceYear: Y, balanceMonth: 12, interestRate: 0, monthlyPayment: 500 }],
  lifeInsuranceByPerson: [POLICY, POLICY],
  setWithdrawals: [{ pot: 'roth', amountReal: 30_000, firstYear: Y + 5, years: 1 }],
}
// More from pre-tax than the years need, and more from Roth than it holds.
const SETS: ScenarioDraft = {
  ...DEV_SEEDS.retired,
  enteredAccounts: [IRA!, { ...IRA!, id: 'roth', kind: 'roth-ira', valueToday: 10_000 }],
  setWithdrawals: [
    { pot: 'pretax', personIndex: 0, amountReal: 110_000, firstYear: Y + 1, years: 3 },
    { pot: 'roth', amountReal: 30_000, firstYear: Y + 5, years: 2 },
  ],
}

describe('future dollars: the rows', () => {
  it('a balance ten years out is its today’s-dollars figure times ten years of prices; the first year never moves', () => {
    const up = raisedRun(retired)
    expect(up.rows[0]).toBe(retired.rows[0])
    const [was, now] = [retired.rows[10]!, up.rows[10]!].map(ledgerRowOpeningSavings) as [number, number]
    expect(now / was).toBeCloseTo(PRICES[10]!, 9)
    // Against the printed index carried one year on at 2.4%, not the average this module's rate is made of.
    expect(Math.abs(now / was / (1.2387 * 1.024) - 1)).toBeLessThan(0.002)
    expect(up.rows[20]!.socialSecurity / retired.rows[20]!.socialSecurity).toBeCloseTo(PRICES[20]!, 9)
  })

  it('a loan’s payment is the same dollars in every full year, and Social Security rises with prices', () => {
    const up = raisedRun(mortgage)
    const paid = up.rows.flatMap((r) => (r.loanPayments === undefined ? [] : [r.loanPayments]))
    expect(paid.length).toBeGreaterThan(5)
    const full = paid.slice(0, -1)
    for (const p of full) expect(p).toBeCloseTo(full[0]!, 6)
    expect(mortgage.rows[5]!.loanPayments!).toBeLessThan(full[0]! * 0.95)
  })

  it('his own inflation replaces the prices, from the year after the plan’s first', () => {
    const own = rowsOf({ ...DEV_SEEDS.retired, ownRates: { ...DEV_SEEDS.retired.ownRates, inflationPct: 4 } })
    const up = raisedRun(own)
    expect(ledgerRowEndTotal(up.rows[10]!) / ledgerRowEndTotal(own.rows[10]!)).toBeCloseTo(1.04 ** 10, 9)
    expect(futureLines(up.meta, 10, { balances: true, income: true })).toEqual([slots.futureHundredBuys(2036, '68'), slots.futureRate('4', true)])
  })

  it('a year still adds up, its rate is the same, and what is not dollars stays', () => {
    for (const run of [retired, working, runsOut]) {
      const up = raisedRun(run)
      up.rows.forEach((r, k) => {
        const was = run.rows[k]!
        expect([r.t, r.growthScale, r.alive, r.ranOut, r.filing]).toEqual([was.t, was.growthScale, was.alive, was.ranOut, was.filing])
        expect(Object.keys(r)).toEqual(Object.keys(was))
        if (r.ranOut) return
        const closes = ledgerRowOpeningSavings(r) - ledgerRowWatchedDollars(r) + (ledgerRowMarketGrowth(r) ?? 0) + ledgerRowDeposits(r) + r.leftOverCredit + (r.incomeSaved ?? 0) + (r.oneTimeIn ?? 0)
        expect(Math.abs(closes - ledgerRowEndTotal(r))).toBeLessThan(0.02)
        expect(ledgerRowWatchedDollars(r) / ledgerRowOpeningSavings(r)).toBeCloseTo(ledgerRowWatchedDollars(was) / ledgerRowOpeningSavings(was), 9)
      })
      expect(inTodaysDollars(up).rows).toBe(run.rows)
      expect(raisedRun(up)).toBe(up)
      expect(levelAt(run.meta, 20)).toBe(1)
    }
  })

  it('a rule’s own numbers: only its dollars rise, never a rate or its event flags', () => {
    const ruleYear = { watchedRate: 0.05, livingTaken: 40_000, livingEntered: 50_000, events: 6, bounds: { lower: 30_000, upper: 60_000 } } as unknown as NonNullable<LedgerYearRow['ruleYear']>
    const row = { ...retired.rows[10]!, ruleYear }
    const up = raisedRun({ ...retired, rows: [row] }).rows[0]!.ruleYear!
    expect([up.watchedRate, up.events]).toEqual([0.05, 6])
    for (const [now, was] of [[up.livingTaken!, 40_000], [up.livingEntered!, 50_000], [up.bounds!.lower, 30_000], [up.bounds!.upper, 60_000]] as const) expect(now / was).toBeCloseTo(PRICES[10]!, 9)
  })

  it('a field no table names is refused, never passed through in today’s dollars', () => {
    const row = { ...retired.rows[3]!, brandNew: 5 } as LedgerYearRow
    expect(() => raisedRun({ ...retired, rows: [row] })).toThrow(/brandNew/)
  })

  it('the range of futures: today’s point is today’s balance, and a point takes the prices of the year printed at it', () => {
    const point = (yearsFromNow: number): BandFanYear => ({ yearsFromNow, p10: 0, p25: 1, p50: 2, p75: 3, p90: 4, cohortFraction: 0.5 })
    const up = raisedFan([point(0), point(10)], 2026, priceShiftFor(undefined, 2026, undefined))
    expect(up[0]).toEqual(point(0))
    expect(up[1]!.p50).toBeCloseTo(2 * PRICES[10]!, 9)
    expect([up[1]!.p10, up[1]!.cohortFraction]).toEqual([0, 0.5])
    // A plan built in 2024 is in 2026's dollars, so nothing rises before 2027.
    expect(raisedFan([point(2)], 2024, priceShiftFor(undefined, 2024, undefined))[0]).toEqual(point(2))
  })
})

describe('future dollars: Cash Flows', () => {
  const loansOf = (d: ScenarioDraft) => ({ loans: d.loans ?? [] })
  const table = (v: ReturnType<typeof cashFlowsView>) => {
    if (v.body.kind !== 'table') throw new Error('no table')
    return v.body
  }

  it('the notes are the same notes, year by year, with the switch on', () => {
    // The amounts, and the words that close a run of level years, are all that may differ.
    const shape = (n: string) =>
      n
        .replace(/\$[\d,]+/g, '$')
        .replace(/ The amount rises with prices each year/, ' The same each year')
        .replace(/In today’s dollars, the amount stays within \$ of \$/, 'The amount stays within $ of that')
        .replace(/, raised with prices/, '')
        .replace(/no more than that as saved/, 'no more than that amount as saved')
    for (const [run, d] of [[retired, DEV_SEEDS.retired], [working, DEV_SEEDS.datenc], [runsOut, DEV_SEEDS.healthgap], [mortgage, DEV_SEEDS.mortgage]] as const) {
      const off = cashFlowsView(input(run, loansOf(d)))
      const on = cashFlowsView(input(raisedReady(run, hasFixedIncome(d)), loansOf(d)))
      expect(on.yearNotes.map(shape)).toEqual(off.yearNotes.map(shape))
      expect(on.lines.length).toBe(off.lines.length)
      expect(on.footnotes.length).toBe(off.footnotes.length)
      expect(leavesOf(table(on).columns)).toEqual(leavesOf(table(off).columns))
    }
  })

  it('no sentence on any table still says today’s dollars, but the ones about a total or a typed figure', () => {
    const tabs: readonly [CashFlowsTab, AccountsTable][] = [['summary', 'end'], ['invested', 'end'], ['maps', 'end'], ...(['end', 'deposits', 'withdrawals', 'rmd', 'conversions', 'loans'] as const).map((a): [CashFlowsTab, AccountsTable] => ['accounts', a])]
    for (const [run, d] of [[retired, DEV_SEEDS.retired], [working, DEV_SEEDS.datenc], [runsOut, DEV_SEEDS.healthgap], [mortgage, DEV_SEEDS.mortgage]] as const) {
      const plan = raisedReady(run, true)
      for (const [tab, accounts] of tabs) {
        const v = cashFlowsView(input(plan, { tab, accounts, ...loansOf(d) }))
        const said = [...v.lines, ...v.tableNotes, ...v.yearNotes, ...v.footnotes, ...v.stopgaps].filter((s) => /today’s dollars/.test(s))
        for (const s of said) expect(s).toMatch(/^About \$[\d,]+ in \d{4} is about \$[\d,]+ in today’s dollars\.$|^In \d{4}, \$100 is about \$\d+ in today’s dollars\.$|In today’s dollars, the amount stays within|These figures are in today’s dollars\.$/)
      }
    }
  })

  it('on every seed, a yearly note’s figure moves with the switch after the first year, and no table note still says today’s dollars', () => {
    // A note printed off today's rows with no level (`say`, where `sayFigure` belongs) reads as future dollars and is not.
    let moved = 0
    for (const [seed, d] of [...Object.entries(DEV_SEEDS), ['set withdrawals', SETS] as const, ['a policy', TOGETHER] as const]) {
      if (seed === 'datehsas') continue // its table is withheld (the page says why), so there are no rows
      const run = rowsOf(d, isDateRoute(d) ? 4 : undefined)
      const off = cashFlowsView(input(run, loansOf(d)))
      const on = cashFlowsView(input(raisedReady(run, hasFixedIncome(d)), loansOf(d)))
      const today = [...on.tableNotes, ...on.footnotes].filter((s) => /today’s dollars/.test(s))
      for (const s of today) expect(s, seed).toMatch(/ is about \$[\d,]+ in today’s dollars\.$/)
      on.yearNotes.forEach((note, k) => {
        if (note !== off.yearNotes[k]) moved++
        else if (!note.startsWith(`${run.meta.startCalendarYear}:`)) expect(note, seed).not.toMatch(/\$\d{3}|\$\d+,\d/)
      })
    }
    expect(moved, '[non-vacuity] notes that moved').toBeGreaterThan(50)
  })

  it('the loan balances are the lender’s own dollars, the file says which dollars on its first line, and its name does too', () => {
    const d = DEV_SEEDS.mortgage
    const v = cashFlowsView(input(raisedReady(mortgage, false), { tab: 'accounts', accounts: 'loans', ...loansOf(d) }))
    const loan = d.loans![0]!
    // The schedule by hand, month by month, from the balance's own month.
    const rate = loan.interestRate / 12
    let owed = loan.balance
    for (let m = loan.balanceMonth; m <= 12; m++) owed = Math.max(0, owed * (1 + rate) - loan.monthlyPayment)
    for (let y = 0; y < 5; y++) for (let m = 0; m < 12; m++) owed = Math.max(0, owed * (1 + rate) - loan.monthlyPayment)
    const printed = Number(table(v).rows[5]!.cells[`loan-${loan.id}`]!.text.replace(/[~,]/g, ''))
    expect(Math.abs(printed - owed) / owed).toBeLessThan(0.01)
    expect(v.csv!.split('\r\n')[0]).toBe(`"${slots.futureFile(2026)}"`)
    expect(v.csv).not.toContain(copy.displayTodaysDollarsLine)
    expect(v.csvName).toMatch(/-future-dollars\.csv$/)
    const off = cashFlowsView(input(mortgage, { tab: 'accounts', accounts: 'loans', ...loansOf(d) }))
    expect(off.csv).toContain(copy.displayTodaysDollarsLine)
    expect(off.csvName).not.toContain('future')
  })

  it('net worth: a kept home rises with prices, a loan comes back to its schedule, and each year adds up as printed', () => {
    const d: ScenarioDraft = { ...DEV_SEEDS.mortgage, homeKept: { worthReal: 500_000, asOf: 20_810 } }
    const v = cashFlowsView(input(raisedReady(mortgage, false), { tab: 'net-worth', ...loansOf(d), netWorth: { draft: d, runInflows: d.oneTimeInflows ?? [], loans: d.loans ?? [], timeAxis: 'years' } }))
    const { rows, columns } = table(v)
    const usd = (s: string) => (s.startsWith('(') ? -1 : 1) * Number(s.replace(/[~,()]/g, ''))
    expect(rows[0]!.cells['home-kept']!.text).toBe('500,000')
    expect(rows[10]!.cells['home-kept']!.text).toBe(`~${Math.floor(500_000 * PRICES[10]!).toLocaleString('en-US')}`)
    const parts = leavesOf(columns).map((l) => l.id).filter((id) => /^(savings|home-|next-|loan-)/.test(id))
    for (const r of rows) if (r.cells['net-worth']!.text !== '') expect(parts.reduce((s, id) => s + usd(r.cells[id]!.text), 0)).toBe(usd(r.cells['net-worth']!.text))
    expect(v.footnotes).toContain(copy.netWorthLoanDollarsEach)
  })

  it('a plan with income that doesn’t rise with prices says it looks low, unless he has an inflation of his own', () => {
    const flat = { startCalendarYear: 2026, incomeStreams: [{ colaMode: 'nominal-flat' }] } as unknown as ScenarioDraft
    expect(hasFixedIncome(flat)).toBe(true)
    expect(hasFixedIncome({ ...flat, ownRates: { inflationPct: 3 } } as ScenarioDraft)).toBe(false)
    // A plan from before the prices start still loses its flat income's value sooner; a what-if can add such income.
    expect(hasFixedIncome({ ...flat, startCalendarYear: 2024, ownRates: { inflationPct: 3 } } as ScenarioDraft)).toBe(true)
    expect(hasFixedIncome({ ...flat, incomeStreams: [] }, [{ kind: 'new-income', stream: { colaMode: 'fixed-pct' } } as never])).toBe(true)
    expect(futureRateWords(priceShiftFor(undefined, 2026, 0.0225), 2050)).toBe(slots.futureRate('2.25', true))
    expect(futureLines(raisedRun(retired, true).meta, 20, { balances: false, income: true })).toContain(copy.futureIncomeLow)
    expect(futureLines(retired.meta, 20, { balances: true, income: true })).toEqual([])
    expect(futureRateWords(0, 2050)).toBe(slots.futureRate('2.4', false))
  })
})

describe('his 4% inflation, on a plan with a loan, a policy and a set withdrawal', () => {
  const d = TOGETHER
  const today = rowsOf(d)
  const turned = raisedRun(today)

  it('the loan’s payment, the set figure and the payout: today’s dollars, then the dollars on each statement', () => {
    const at = (run: Ready) => run.rows[5]!
    expect(at(today).loanPayments).toBeCloseTo(4_931.56, 2)
    expect(at(turned).loanPayments).toBeCloseTo(6_000, 6)
    expect(at(today).setWithdrawals).toEqual([{ pot: 'roth', asked: 30_000, taken: 30_000 }])
    expect(at(turned).setWithdrawals![0]!.taken).toBeCloseTo(36_499.59, 2)
    // The first of them to die, and the payout the other one gets at the end of the first year alone.
    const alone = today.rows.findIndex((r) => r.alive.filter(Boolean).length === 1)
    expect(alone).toBeGreaterThan(5)
    expect(today.rows[alone]!.oneTimeIn).toBeCloseTo(500_000 / 1.04 ** alone, 4)
    expect(turned.rows[alone]!.oneTimeIn).toBeCloseTo(500_000, 4)
  })

  it('a set withdrawal that came up short: its figures stay as he set them, and the note says which dollars they are', () => {
    const run = rowsOf(SETS)
    const notes = (plan: RunRows) => cashFlowsView(input(plan)).yearNotes.filter((n) => /You set \$/.test(n))
    const [off, on] = [notes(run), notes(raisedReady(run, false))]
    // 2031 takes what the $10,000 grew to, and 2032 finds nothing left.
    expect(off).toHaveLength(2)
    expect(on).toEqual([`${off[0]} ${copy.setShortFiguresToday}`, `${off[1]} ${copy.setShortFigureToday}`])
    const moved = (plan: RunRows) => cashFlowsView(input(plan)).yearNotes.filter((n) => /money drawn from pre-tax/.test(n))
    expect(moved(run).length).toBeGreaterThan(0)
    expect(moved(raisedReady(run, false))[0]).not.toBe(moved(run)[0])
  })

  it('the loan’s balance prints the same way on Cash Flows, and the policy’s note is true in both dollars', () => {
    const view = (plan: RunRows, tab: Partial<CashFlowsInput>) => {
      const v = cashFlowsView(input(plan, { loans: d.loans!, ...tab }))
      if (v.body.kind !== 'table') throw new Error('no table')
      return { rows: v.body.rows, notes: v.footnotes }
    }
    const owed = (plan: RunRows) => view(plan, { tab: 'accounts', accounts: 'loans' }).rows[5]!.cells['loan-l']!.text
    // 90,000 / 1.2166529 = 73,973.
    expect(owed(today)).toMatch(/73,97[34]$/)
    expect(owed(raisedReady(today, false))).toMatch(/90,000$/)
    expect(view(today, {}).notes).toContain(copy.cashFlowsOneTimeNoteLife)
    expect(view(raisedReady(today, false), {}).notes).toContain(copy.cashFlowsOneTimeNoteLifeEach)
  })
})

describe('future dollars: which page turns', () => {
  it('every page is sorted, and the turning ones are the list the tower named', () => {
    expect(Object.keys(DOLLARS_ON).sort()).toEqual([...new Set(ROUTE_ROWS.map((r) => r.screen))].sort())
    const turns = Object.entries(DOLLARS_ON).flatMap(([id, how]) => (how === 'turns' || how === 'fan' ? [id] : []))
    expect(turns.sort()).toEqual(['analysis-savings', 'cash-flows', 'confidence', 'retirement-details', 'snapshot', 'tax-estimate'])
  })
})
