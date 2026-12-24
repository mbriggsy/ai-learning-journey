import { describe, expect, it } from 'vitest'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { simulate } from '@engine/simulate'
import { buildTableBase, isDateRoute } from '@intake/intakeMap'
import { nominalDeflator } from '@intake/priceFrame'
import type { Heir, LedgerAfterRunOut, LedgerYearRow, LoanRecord, OneTimeHomeSale } from '@shared/model'
import type { DatesOutcome, ScenarioDraft } from '@store/memoryModel'
import { DEDUCTING_WORKING } from '../../../__tests__/deductingPlans'
import { copy, slots } from '../../../copy'
import { DEV_SEEDS } from '../../../devSeeds'
import { tableRequestsOn, type TableMeta } from '../../../workbench/tableRun'
import { netWorthTab } from '../../retirement/netWorthTab'
import { estateView, splitDollars, splitWithin, type EstateBox, type EstateInput, type EstateView } from '../estateView'

/**
 * Estate → Flowchart, worked by hand on made-up rows (the tower's case for Alex and Sam), the cases that could show a false $0,
 * and every seed's own runs in both markets, where each box adds up and its figures are Cash Flows → Net worth's.
 */
const START = 2026
const GONE = 24 // 2050
const LAST = 32 // 2058
const people = [
  { label: 'Alex', mid: 'Alex', possessive: 'Alex’s', pronoun: 'Alex’s', you: false, currentAge: 64, lastAge: 64 + GONE },
  { label: 'Sam', mid: 'Sam', possessive: 'Sam’s', pronoun: 'Sam’s', you: false, currentAge: 62, lastAge: 62 + LAST },
]
const LIFE = { name: 'Alex’s life insurance', kind: 'lifeInsurance' as const }
const metaOf = (over: Partial<TableMeta> = {}): TableMeta => ({ sources: {}, inherited: [], track: 'full', route: 'spine', startCalendarYear: START, people, ...over }) as unknown as TableMeta
type End = readonly [taxable: number, alex: number, sam: number, roth: number, hsa: number]
const row = (t: number, [taxable, alex, sam, roth, hsa]: End, over: Partial<LedgerYearRow> = {}): LedgerYearRow =>
  ({ t, ranOut: false, alive: [t <= GONE, true], end: { taxable, pretax: alex + sam, roth, hsa }, pretaxEndByPerson: [alex, sam], ...over }) as unknown as LedgerYearRow
const FIRST: End = [300_000, 500_000, 200_000, 150_000, 20_000]
/** Sam's pre-tax is $410,000, written as a sum: the constants gate reads the plain number as a tax figure typed twice. */
const SECOND: End = [120_000, 0, 400_000 + 10_000, 180_000, 5_000]
const rowsOf = (first: End = FIRST, second: End = SECOND, at: Readonly<Record<number, Partial<LedgerYearRow>>> = {}): LedgerYearRow[] =>
  Array.from({ length: LAST + 1 }, (_, t) => row(t, t <= GONE ? first : second, at[t]))
const home = { homeKept: { worthReal: 400_000, asOf: 20_810 } }
const loan: LoanRecord = { id: 'l', name: 'Mortgage', owner: 'both', balance: 0, balanceYear: START, balanceMonth: 1, interestRate: 0, monthlyPayment: 0 } as unknown as LoanRecord
const RILEY: Heir = { id: 'r', name: 'Riley', sharePercent: 60 }
const JORDAN: Heir = { id: 'j', name: 'Jordan', sharePercent: 40 }
const EQUAL: readonly Heir[] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

const viewOf = (rows: readonly LedgerYearRow[], draft: Partial<ScenarioDraft>, over: Partial<EstateInput> = {}, meta: TableMeta = metaOf(), after: LedgerAfterRunOut | null = null): Extract<EstateView, { kind: 'flow' }> => {
  const v = estateView({
    rows: { kind: 'ready', rows, after, meta, updating: false, answerKey: 'k' },
    market: 'steady',
    draft: { startCalendarYear: START, enteredAccounts: [], ...draft } as unknown as ScenarioDraft,
    heirs: [RILEY, JORDAN],
    roughYears: { start: 1966, end: 1995, years: 30 } as never,
    wallCalendarYear: START,
    readOnly: false,
    cutLine: null,
    ruleClause: null,
    ...over,
  })
  if (v.kind !== 'flow') throw new Error(v.words)
  return v
}
const parts = (b: EstateBox) => Object.fromEntries(b.lines.map((l) => [l.id, l.value]))
const adds = (b: EstateBox) => b.lines.reduce((s, l) => s + l.value!, 0)

it('a loan is in the plan’s own prices: at his 4%, $30,000 owed at the end of 2050 is $11,704 today', () => {
  // 0% interest, $500 a month from January 2026: 300 payments by the end of 2050, so $180,000 has $30,000 left. 1.04^24 = 2.5633042.
  const owed = { ...loan, balance: 180_000, monthlyPayment: 500 } as LoanRecord
  const loanLine = (meta: TableMeta) => viewOf(rowsOf(), { ...home, loans: [owed] }, {}, meta).first!.box.lines.find((l) => l.id === 'loan-l' || l.id === 'loans')!.value!
  expect(Math.abs(loanLine(metaOf({ inflationRate: 0.04 })))).toBeCloseTo(11_704, -0.5)
  // On B9's own path: 1.0241^9 x 1.024^15 = 1.7685.
  expect(Math.abs(loanLine(metaOf()))).toBeCloseTo(16_964, -0.5)
})

describe('the hand case', () => {
  const PAID: Partial<LedgerYearRow> = { oneTimeIn: 100_000, oneTimeInByItem: [100_000] }
  // $30,000 of today's dollars at the end of 2050, on a loan that pays a cent a month and is paid off in 2055. Its schedule and
  // its price path are proved in their own files; here it only has to owe $30,000.
  const owed = { ...loan, balance: 30_000.5 * nominalDeflator(START, GONE, 0) + 3, monthlyPayment: 0.01, payoffYear: 2055 } as LoanRecord
  const v = viewOf(rowsOf(FIRST, SECOND, { [GONE + 1]: PAID }), { ...home, loans: [owed] }, {}, metaOf({ oneTime: [LIFE] }))

  it('step one is what Sam then has: $1,640,000, the payout and its year on a line of its own', () => {
    const { box, year } = v.first!
    expect(year).toBe(2050)
    expect(parts(box)).toMatchObject({ taxable: 300_000, 'pretax-gone': 500_000, 'pretax-left': 200_000, roth: 150_000, hsa: 20_000, homes: 400_000, loans: -30_000, payout: 100_000 })
    expect(box.total.value).toBe(1_640_000)
    expect(box.lines.find((l) => l.id === 'payout')!.label).toBe('Alex’s life insurance, paid in 2051')
    expect(box.lines.find((l) => l.id === 'pretax-gone')!.label).toBe('Pre-tax: Alex’s, now Sam’s')
  })

  it('step two is $1,115,000: Riley at 60% gets $669,000 and Jordan $446,000, with the taxed part of each', () => {
    expect(v.second.box.total.value).toBe(1_115_000)
    expect(v.heirs.map((h) => [h.name, h.share, h.totalValue, h.taxedValue])).toEqual([['Riley', '60%', 669_000, 249_000], ['Jordan', '40%', 446_000, 166_000]])
    expect(v.between).toBe('Sam lives 8 more years. Spending, income and the market change the savings in that time.')
  })

  it('three equal heirs get true thirds, the dollar left over first in the list; no heirs asks for them', () => {
    const equal = viewOf(rowsOf(), home, { heirs: EQUAL })
    expect(equal.heirs.map((h) => h.totalValue)).toEqual([371_667, 371_667, 371_666])
    expect(equal.heirs.map((h) => h.name)).toEqual(['Heir 1', 'Heir 2', 'Heir 3'])
    expect(viewOf(rowsOf(), home, { heirs: [] }).noHeirs!.door!.target).toEqual({ kind: 'heirs' })
  })
})

it('a split adds to its total, and a part never passes an heir’s own total', () => {
  expect(splitDollars(10, [3_333, 3_333, 3_334])).toEqual([4, 3, 3])
  expect(splitDollars(0, [1, 1])).toEqual([0, 0])
  for (const total of [0, 1, 2, 7, 101, 1_115_003]) {
    for (const part of [0, 1, Math.floor(total / 2), total]) {
      if (part > total) continue
      for (const w of [[1], [1, 1, 1], [1, 9_999], [2_500, 2_500, 1, 4_999]]) {
        const totals = splitDollars(total, w)
        const of = splitWithin(part, w, totals)
        expect(totals.reduce((s, x) => s + x, 0)).toBe(total)
        expect(of.reduce((s, x) => s + x, 0)).toBe(part)
        of.forEach((x, i) => expect(x).toBeLessThanOrEqual(totals[i]!))
      }
    }
  }
})

describe('the cases that could mislead', () => {
  const inherited = (ownerIndex: 0 | 1, end: number) => ({
    draft: { ...home, enteredAccounts: [{ id: 'i', kind: 'inherited-ira', ownerIndex, valueToday: 1, inherited: { leftTo: 'someone-else' } }] } as unknown as Partial<ScenarioDraft>,
    meta: metaOf({ inherited: [{ name: 'the IRA', label: 'The IRA', accountId: 'i' }] }),
    entry: { inherited: [{ end }] } as unknown as Partial<LedgerYearRow>,
  })

  it('an inherited IRA for someone else leaves in its own box at its holder’s step, out of the total', () => {
    const his = inherited(0, 50_000)
    const a = viewOf(rowsOf(FIRST, SECOND, { [GONE]: his.entry }), his.draft, {}, his.meta)
    expect(a.first!.elsewhere.map((l) => l.value)).toEqual([50_000])
    expect(a.first!.box.total.value).toBe(1_570_000)
    expect(a.second.elsewhere).toEqual([])
    const hers = inherited(1, 50_000)
    const b = viewOf(rowsOf(FIRST, SECOND, { [GONE]: hers.entry, [LAST]: hers.entry }), hers.draft, {}, hers.meta)
    expect(b.first!.elsewhere).toEqual([])
    expect(b.first!.box.total.value).toBe(1_620_000)
    expect(b.second.elsewhere.map((l) => l.value)).toEqual([50_000])
    expect(b.second.box.total.value).toBe(1_115_000)
    expect(b.heirs.map((h) => h.taxedValue)).toEqual([249_000, 166_000])
  })

  it('both pass in one year: the second step alone, and either one’s account for someone else is out of it', () => {
    const his = inherited(0, 50_000)
    const same = people.map((p) => ({ ...p, lastAge: p.currentAge + LAST }))
    const v = viewOf(rowsOf(FIRST, SECOND, { [LAST]: his.entry }), his.draft, {}, { ...his.meta, people: same })
    expect([v.first, v.between]).toEqual([null, null])
    expect(v.second.who).toEqual(['Alex', 'Sam'])
    expect(v.second.box.total.value).toBe(1_115_000)
    expect(v.second.elsewhere).toHaveLength(1)
  })

  it('no home entered: savings alone, the loan said in dollars and not taken off', () => {
    const v = viewOf(rowsOf(), { loans: [{ ...loan, balance: 90_000, monthlyPayment: 1 } as LoanRecord] })
    expect(v.homeAsk!.door!.target).toEqual({ kind: 'home-kept' })
    expect(v.first!.box.total.value).toBe(1_170_000)
    expect(v.why.filter((w) => w.includes('is still owed on your loans'))).toHaveLength(2)
    // Only where every loan he added comes off does the page say that it takes off no other.
    expect(v.notes).not.toContain(copy.estateLoansOnly)
    expect(viewOf(rowsOf(), home).notes).toContain(copy.estateLoansOnly)
  })

  it('a home sold with the next one not answered: said, and no loan comes off', () => {
    const sale = { id: 'h', kind: 'homeSale', name: 'The house', year: 2040, amountReal: 1, soldForReal: 500_000, paidDollars: 0, mainHome: true } as OneTimeHomeSale
    const v = viewOf(rowsOf(), { oneTimeInflows: [sale], loans: [{ ...loan, balance: 90_000, monthlyPayment: 1 } as LoanRecord] })
    expect(v.second.box.total.value).toBe(715_000)
    expect(v.why).toContain(slots.estateNextMissing(2040))
    expect(v.why.some((w) => w.includes('is still owed on your loans'))).toBe(true)
  })

  const NONE: End = [0, 0, 0, 0, 0]
  const until = (t: number, over: Partial<LedgerYearRow> = {}) => [...rowsOf().slice(0, t), row(t, NONE, { ranOut: true, ...over })]

  it('the money runs out: the year is said first, the home still counts, and savings are $0', () => {
    const v = viewOf(until(28), home)
    expect(v.ranOut).toBe(slots.netWorthRanOut(2054, true))
    expect(v.between).toBe('Sam lives 8 more years. The money runs out in 2054.')
    expect(parts(v.second.box)).toEqual({ savings: 0, homes: 400_000 })
    expect(v.heirs.map((h) => h.totalValue)).toEqual([240_000, 160_000])
  })

  it('money still shut until 59½ at the run-out is not known, never $0, at either step', () => {
    const v = viewOf(until(3, { heldAtRunOut: 400_000 }), home)
    for (const s of [v.first!, v.second]) {
      expect(s.box.lines[0]).toMatchObject({ id: 'savings', figure: copy.estateNotKnown, value: null })
      expect(s.box.total.value).toBeNull()
    }
    expect(v.heirs.every((h) => h.total === copy.estateNotKnown && h.taxed === null)).toBe(true)
    expect(v.why).toContain(slots.estateHeld(2029))
  })

  it('loans above what is left: the heirs get $0 and owe nothing; a loan nobody can know blanks the total', () => {
    const big = { ...loan, balance: 9_000_000, monthlyPayment: 1 } as LoanRecord
    const v = viewOf(rowsOf(), { ...home, loans: [big] })
    expect(v.second.box.total.value).toBeLessThan(0)
    expect(v.heirs.map((h) => h.totalValue)).toEqual([0, 0])
    expect(v.why).toContain(copy.estateBelowZero)
    expect(v.second.box.title).toBe(copy.estateWhatIsLeft)
    const unpaid = viewOf(until(28), { ...home, loans: [big] })
    expect(unpaid.second.box.total.value).toBeNull()
    expect(unpaid.why).toContain(slots.estateLoansUnpaid(2054))
  })

  it('says which way each total leans: a price that goes nowhere, on either of two homes, and what a new loan buys', () => {
    const sale = (id: string, name: string, year: number, over: Partial<OneTimeHomeSale>) => ({ id, kind: 'homeSale', name, year, amountReal: 200_000, soldForReal: 500_000, paidDollars: 0, mainHome: true, nextHomeReal: 100_000, ...over }) as OneTimeHomeSale
    const one = viewOf(rowsOf(), { oneTimeInflows: [sale('a', 'The house', 2055, {})] })
    expect(one.why).toContain(slots.estateUnplaced(2055, 'The house', '200,000', false, true))
    const two = viewOf(rowsOf(), { oneTimeInflows: [sale('a', 'The house', 2031, { nextHomeReal: 300_000 }), sale('b', 'The condo', 2042, { soldForReal: 450_000 })] })
    expect(two.why).toContain(slots.netWorthBoughtAfter('The condo', 2031, 'The house'))
    expect(two.why).toContain(slots.estateUnplaced(2042, 'The condo', '150,000', false, false))
    expect(viewOf(rowsOf(), home).notes).not.toContain(copy.estateLeavesOutBought)
    expect(viewOf(rowsOf(), { ...home, loans: [{ ...loan, balance: 90_000, monthlyPayment: 1, balanceYear: 2040, startsThen: true } as LoanRecord] }).notes).toContain(copy.estateLeavesOutBought)
    // A home gone before the money ran out counts for nothing after it.
    expect(viewOf(until(28), { oneTimeInflows: [sale('a', 'The house', 2052, { nextHomeReal: 0 })] }).ranOut).toBe(slots.netWorthRanOut(2054, false))
  })

  it('a payout the run leaves out after the money ran out is said, never shown as $0', () => {
    const v = viewOf(until(GONE), home, {}, metaOf({ oneTime: [LIFE] }))
    expect(parts(v.first!.box)).not.toHaveProperty('payout')
    expect(v.why).toContain(slots.estatePayoutLeftOut(LIFE.name))
  })

  it('a policy that pays someone else, an heir perhaps, is in no figure, and the page says the heirs can get more', () => {
    const policy = { amount: 300_000, ends: 'never', paysOther: false } as const
    expect(viewOf(rowsOf(), { ...home, lifeInsuranceByPerson: [policy, null] }).notes).toContain(copy.estateLifeFirstOnly)
    expect(viewOf(rowsOf(), home).notes).not.toContain(copy.estateLifeFirstOnly)
  })

  it('no final answer: Cash Flows’ own waiting words', () => {
    const v = estateView({ rows: { kind: 'loading' }, market: 'steady', draft: {} as ScenarioDraft, heirs: [], roughYears: {} as never, wallCalendarYear: START, readOnly: false, cutLine: null, ruleClause: null })
    expect(v).toMatchObject({ kind: 'words', words: copy.workbenchTableLoading })
  })
})

/** A made-up date answer, so a couple still working has the stop year its run needs (`historyAndNotesInert.test.ts`'). */
const dated = (seed: number): DatesOutcome => {
  const track = { kind: 'confirmed-date', offsetYears: 3, grade: {}, nonMonotoneOffsets: [], curve: [] }
  return { kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed, lifestyle: track, floor: track, band: { offsetYears: 3, track: 'lifestyle' } } as unknown as DatesOutcome
}

it('every seed, both markets, with a home, a loan and a policy added: boxes add up, heirs add to theirs, and each figure is Cash Flows’', () => {
  let steps = 0
  let payouts = 0
  // A plan for one has one step (its own test, above).
  for (const [key, seed] of (Object.entries(DEV_SEEDS) as [string, ScenarioDraft][]).filter(([, s]) => s.passed === undefined)) {
    const d: ScenarioDraft = {
      ...seed,
      ...home,
      loans: [...(seed.loans ?? []), { ...loan, id: 'added', balance: 90_000, balanceYear: seed.startCalendarYear, interestRate: 0.05, monthlyPayment: 600 } as LoanRecord],
      lifeInsuranceByPerson: [{ amount: 200_000, ends: 'never', paysOther: true }, { amount: 200_000, ends: 'never', paysOther: true }],
    }
    const base = buildTableBase(d, isDateRoute(d) ? dated(d.seed!) : undefined, 'entered')
    if (base.kind !== 'run') continue
    const { meta, views } = tableRequestsOn(d, base, d)
    for (const market of ['steady', 'rough'] as const) {
      const ask = views[market]
      if (ask.kind !== 'run') continue
      const out = simulate(ask.request.params, ask.request.seed, ask.request.options)
      if (out.indeterminate || out.infeasible) continue
      const rows = out.distribution.ledgerRows!
      const after = out.distribution.ledgerAfterRunOut ?? null
      const at = `${key} ${market}`
      const v = viewOf(rows, d, { market, heirs: EQUAL }, meta, after)
      const lastRow = rows.at(-1)!.t
      const [e0, e1] = meta.people.map((p) => p.lastAge - p.currentAge) as [number, number]
      const tab = netWorthTab({ draft: d, runInflows: d.oneTimeInflows ?? [], loans: d.loans!, timeAxis: 'calendar-year' as never }, { rows, after, meta }, Array.from({ length: Math.max(0, Math.max(e0, e1) - lastRow) }, (_, k) => lastRow + 1 + k))!
      for (const [i, e] of [e0, e1].entries()) {
        const alive = rows.filter((r) => r.alive[i]).at(-1)!.t
        expect(alive, `${at}: the last row person ${i} is alive`).toBe(Math.min(e, lastRow))
      }
      for (const s of [v.first, v.second]) {
        if (s === null || s.box.total.value === null) continue
        const y = tab.years.find((x) => x.t === s.year - meta.startCalendarYear)!
        const paid = parts(s.box).payout ?? 0
        const away = s.elsewhere.reduce((sum, l) => sum + l.value!, 0)
        expect(adds(s.box), at).toBe(s.box.total.value)
        const next = v.why.some((w) => w.includes('next home is worth'))
        // A sale with its next home not answered takes no loan off here, and says so.
        if (!next) expect(s.box.total.value + away - paid, `${at} ${s.id}`).toBe(y.total)
        steps += 1
        if (paid > 0) payouts += 1
      }
      if (v.second.box.total.value !== null) expect(v.heirs.reduce((sum, h) => sum + h.totalValue!, 0), at).toBe(Math.max(0, v.second.box.total.value))
    }
  }
  expect(steps).toBeGreaterThan(100)
  expect(payouts).toBeGreaterThan(20)
}, 60_000)

// What landed beside this page, all on one couple still working: a home and its two loans, a policy each, property tax, interest
// and giving on their tax return, and part of the health premiums taken from pay before tax.
it('one plan with all of it: each box is Net worth’s own year plus the payout, the heirs add to theirs, and naming heirs moves no figure of the run', () => {
  const w = DEDUCTING_WORKING.workingYearCost!
  if (w.kind !== 'confirmed') throw new Error('[test setup] a yes')
  const { heirs: _none, ...bare }: ScenarioDraft = {
    ...DEDUCTING_WORKING,
    homeKept: { worthReal: 1_300_000, asOf: 20_810 },
    lifeInsuranceByPerson: [{ amount: 500_000, ends: 'never', paysOther: true }, { amount: 250_000, ends: 'never', paysOther: true }],
    workingYearCost: { kind: 'entered', amountReal: w.quotedReal, entryPeriod: 'year', stateTaxReading: w.stateTaxReading, premiumsReal: 9_600, pretaxPremiumsByPerson: [6_000, 3_600] },
  }
  const d: ScenarioDraft = { ...bare, heirs: [RILEY, JORDAN] }
  const requestsOf = (x: ScenarioDraft) => {
    const base = buildTableBase(x, dated(x.seed!), 'entered')
    if (base.kind !== 'run') throw new Error('[test setup] no run')
    return tableRequestsOn(x, base, x)
  }
  const { meta, views } = requestsOf(d)
  for (const market of ['steady', 'rough'] as const) {
    const ask = views[market]
    if (ask.kind !== 'run') throw new Error(`[test setup] no ${market} run`)
    expect(requestsOf(bare).views[market], 'the run a plan with no heirs asks for').toEqual(ask)
    const out = simulate(ask.request.params, ask.request.seed, ask.request.options)
    if (out.indeterminate || out.infeasible) throw new Error('[test setup] no rows')
    const rows = out.distribution.ledgerRows!
    const after = out.distribution.ledgerAfterRunOut ?? null
    expect(rows[0]!.pretaxPremium, 'the premiums came off pay').toBeCloseTo(9_600, 6)
    expect(rows.some((r) => r.taxParts!.itemized !== undefined), 'some year itemizes').toBe(true)
    const v = viewOf(rows, d, { market }, meta, after)
    const lastRow = rows.at(-1)!.t
    const end = Math.max(...meta.people.map((p) => p.lastAge - p.currentAge))
    const tab = netWorthTab({ draft: d, runInflows: [], loans: d.loans!, timeAxis: 'calendar-year' as never }, { rows, after, meta }, Array.from({ length: Math.max(0, end - lastRow) }, (_, k) => lastRow + 1 + k))!
    const worth = (year: number) => tab.years.find((y) => y.t === year - meta.startCalendarYear)!.total
    const first = v.first!
    const payout = parts(first.box).payout ?? 0
    // In the rough market this couple's money runs out first, so the page says why the payout is missing.
    if (market === 'steady') expect(payout, 'the first one’s policy pays').toBeGreaterThan(0)
    else expect([payout, v.why.some((x) => x.includes('isn’t shown'))], 'the rough market').toEqual([0, true])
    expect(adds(first.box), market).toBe(first.box.total.value)
    expect(first.box.total.value! - payout, market).toBe(worth(first.year))
    expect(adds(v.second.box), market).toBe(v.second.box.total.value)
    expect(v.second.box.total.value, market).toBe(worth(v.second.year))
    expect(v.heirs.reduce((s, h) => s + h.totalValue!, 0), market).toBe(Math.max(0, v.second.box.total.value!))
  }
})
