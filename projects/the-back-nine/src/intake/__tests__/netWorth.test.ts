import { describe, expect, it } from 'vitest'
import type { LedgerAfterRunOut, LedgerYearRow, LoanRecord, OneTimeHomeSale, OneTimeInflow } from '@shared/model'
import { askHomesAgain, holdsHomeFigure, loansUnpaidFrom, netWorthToday, netWorthYears, planHomes, withoutHomeWorth, type NetWorthDraft } from '../netWorth'

/**
 * Net worth, worked by hand. The loan's figures come from the closed form, worked outside the app: B(n) = B(1+i)^n −
 * P((1+i)^n − 1)/i over the payments made by each December, over 1.0241 a year of prices. Savings are made-up round figures.
 */
const START = 2026
const row = (t: number, savings: number, over: Partial<LedgerYearRow> = {}): LedgerYearRow =>
  ({ t, ranOut: false, alive: [true, true], end: { taxable: savings, pretax: 0, roth: 0, hsa: 0 }, ...over }) as unknown as LedgerYearRow
const sale = (over: Partial<OneTimeHomeSale> = {}): OneTimeHomeSale => ({
  id: 'house', kind: 'homeSale', name: 'The house', year: 2031, amountReal: 150_000, soldForReal: 500_000, paidDollars: 200_000, mainHome: true, nextHomeReal: 350_000, ...over,
})
/** $200,000 at 6%, $1,500 a month, read in January 2026, paid off in 2031. */
const mortgage: LoanRecord = { id: 'm', name: 'Mortgage', owner: 'both', balance: 200_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 1_500, payoffYear: 2031 }
const plan = (...oneTimeInflows: OneTimeInflow[]): NetWorthDraft => ({ startCalendarYear: START, oneTimeInflows })
const homesOf = (d: NetWorthDraft, careT: number | null = null, runOutT: number | null = null, run = d.oneTimeInflows ?? []) => planHomes(d, run, careT, runOutT)

describe('net worth by year', () => {
  it('ten years by hand: a home with a loan, sold in year six for a cheaper one', () => {
    const savings = [600_000, 610_000.4, 620_000, 630_000, 640_000, 700_000, 690_000, 680_000, 670_000, 660_000]
    const years = netWorthYears(savings.map((s, t) => row(t, s)), null, [], homesOf(plan(sale())), [mortgage], START, 0)
    // The loan at each December, in today's dollars, floored: 193,832.22 · 182,876.69 · 171,944.36 · 161,026.07 · 150,112.56.
    expect(years.map((y) => y.loans[0])).toEqual([193_832, 182_876, 171_944, 161_026, 150_112, 0, 0, 0, 0, 0])
    expect(years.map((y) => y.homes[0])).toEqual([500_000, 500_000, 500_000, 500_000, 500_000, 0, 0, 0, 0, 0])
    expect(years.map((y) => y.nextHomes[0])).toEqual([0, 0, 0, 0, 0, 350_000, 350_000, 350_000, 350_000, 350_000])
    expect(years.map((y) => y.total)).toEqual([906_168, 927_124, 948_056, 968_974, 989_888, 1_050_000, 1_040_000, 1_030_000, 1_020_000, 1_010_000])
    // Every total is its printed parts, added.
    for (const y of years) expect(y.total).toBe(y.savings! + y.homesTotal - y.loansTotal!)
  })

  it('a sale once everyone still living is in a care home: the home counts until its year; where it never comes, to the end', () => {
    const care: NetWorthDraft = {
      startCalendarYear: START,
      longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 1, years: 2 }, { kind: 'none' }],
      careHomeChanges: { homeSale: { soldForReal: 400_000, amountReal: 300_000, paidDollars: 0, mainHome: true } },
    }
    const rows = [row(0, 100_000), row(1, 90_000), row(2, 380_000)]
    const totals = (careT: number | null) => netWorthYears(rows, null, [], homesOf(care, careT), [], START, 0).map((y) => y.total)
    expect(totals(2)).toEqual([500_000, 490_000, 380_000])
    expect(totals(null)).toEqual([500_000, 490_000, 780_000])
    // No home follows it, so $100,000 of the price is somewhere else.
    expect(homesOf(care, 2)[0]).toMatchObject({ kind: 'care', soldT: 2, unplaced: 100_000 })
    expect(homesOf(care, 2)[0]).not.toHaveProperty('next')
  })

  it('the money runs out: a sale from that year on is left out and the home still counts; nothing it would have bought does', () => {
    const second = sale({ id: 'second', name: 'The condo', year: 2033 })
    const homes = homesOf(plan(sale(), second), null, 4)
    expect(homes.map((h) => [h.id, h.soldT, h.saleLeftOut])).toEqual([['house', null, true]])
    // Kept a year longer, the money lasts past the first sale: the second home comes in its place, once.
    const later = homesOf(plan(sale(), second), null, 6)
    expect(later.map((h) => [h.id, h.fromT, h.soldT, h.boughtAfter])).toEqual([['house', 0, 5, undefined], ['second', 5, null, 'The house']])
    expect(later[0]).not.toHaveProperty('next')
  })

  it('two sales: "no next home" on the first means both are owned today', () => {
    const homes = homesOf(plan(sale({ nextHomeReal: 0 }), sale({ id: 'lake', name: 'The lake house', year: 2033 })))
    expect(homes.map((h) => h.fromT)).toEqual([0, 0])
  })

  it('a what-if that leaves the sale out keeps the home; one that moves it moves the year', () => {
    const d = plan(sale())
    expect(homesOf(d, null, null, [])[0]).toMatchObject({ soldT: null, saleLeftOut: false })
    expect(homesOf(d, null, null, [sale({ year: 2035 })])[0]!.soldT).toBe(9)
  })

  it('a sale past the last row changes nothing; a closed one holds no home', () => {
    const years = netWorthYears([row(0, 1), row(1, 1)], null, [], homesOf(plan(sale())), [], START, 0)
    expect(years.map((y) => y.total)).toEqual([500_001, 500_001])
    expect(homesOf(plan(sale({ closed: true, amountReal: 0 })))).toEqual([])
  })

  it('a balance not read yet is blank, and so is the total; a loan not borrowed yet owes nothing until the December before it', () => {
    const rows = [row(0, 1_000), row(1, 1_000), row(2, 1_000)]
    const of = (loan: LoanRecord) => netWorthYears(rows, null, [], [], [loan], START, 0)
    const readLater = of({ ...mortgage, balanceYear: 2027, payoffYear: undefined } as unknown as LoanRecord)
    expect([readLater[0]!.loans[0], readLater[0]!.total]).toEqual([null, null])
    expect(readLater[1]!.total).not.toBeNull()
    const january = of({ ...mortgage, balance: 10_241, balanceYear: 2028, startsThen: true } as LoanRecord)
    // Borrowed in December 2027 for a first payment in January 2028: $10,241 over one year's 2.41% is $10,000.
    expect(january.slice(0, 2).map((y) => y.loans[0])).toEqual([0, 10_000])
    expect(of({ ...mortgage, balance: 10_241, balanceYear: 2028, balanceMonth: 6, startsThen: true } as LoanRecord)[1]!.loans[0]).toBe(0)
  })

  it('after the money runs out: no savings; once a payment goes unpaid, that loan and the total are blank, and one paid off stays $0', () => {
    const rows = [row(0, 50_000), row(1, 0, { ranOut: true })]
    const year = (t: number, kind: string, loanPaid: number) => ({ kind, t, loanOwed: 18_000, loanPaid })
    const after = (paidIn2: number) => ({ years: [year(1, 'run-out', 18_000), year(2, 'retired', paidIn2)] }) as unknown as LedgerAfterRunOut
    const kept: NetWorthDraft = { startCalendarYear: START, homeKept: { worthReal: 500_000, asOf: 20_810 } }
    const at = (a: LedgerAfterRunOut, loans: LoanRecord[]) => netWorthYears(rows, a, [2], homesOf(kept, null, 1), loans, START, 0)
    expect(at(after(18_000), [mortgage]).map((y) => y.total)).toEqual([356_168, 317_124, 328_056])
    expect(at(after(9_000), [mortgage]).map((y) => y.total)).toEqual([356_168, 317_124, null])
    expect(at(after(9_000), [{ ...mortgage, payoffYear: 2027 }]).map((y) => y.loans[0])).toEqual([193_832, 0, 0])
    expect([loansUnpaidFrom(rows, after(9_000)), loansUnpaidFrom(rows, after(18_000)), loansUnpaidFrom(rows, null), loansUnpaidFrom([row(0, 5)], null)]).toEqual([2, null, 1, null])
    // Every payment is made, but the early payoff wasn't: the schedule's $0 would be false from there.
    const missed = { years: [year(1, 'run-out', 18_000), { ...year(2, 'retired', 18_000), payoffsMissed: [mortgage.id] }] } as unknown as LedgerAfterRunOut
    expect(at(missed, [{ ...mortgage, payoffYear: START + 2 }]).map((y) => y.loans[0])).toEqual([193_832, expect.any(Number), null])
    // The money ran out in or before the sale's year, so the sale never paid its loan: not known from then on, never $0 beside
    // a home still owned. Every payment before it was made.
    const sells = plan(sale({ year: START + 2 }))
    const loan = { ...mortgage, payoffYear: START + 2 }
    const ran = netWorthYears(rows, after(18_000), [2], homesOf(sells, null, 1), [loan], START, 0)
    expect(ran.map((y) => y.loans[0])).toEqual([193_832, expect.any(Number), null])
    expect(ran[2]!.homesTotal, 'the home is still theirs').toBeGreaterThan(0)
    // Money shut until 59½ is still theirs: the run writes $0, and the year is blank here.
    const held = netWorthYears([row(0, 50_000), row(1, 0, { ranOut: true, heldAtRunOut: 400_000 })], after(0), [], homesOf(kept, null, 1), [], START, 0)
    expect([held[1]!.savings, held[1]!.total]).toEqual([null, null])
  })
})

describe('net worth today, and the figures off a run', () => {
  const accounts = [{ ownerIndex: 0, kind: 'brokerage', valueToday: 100_000.6 }, { ownerIndex: 1, kind: 'roth-ira', valueToday: 50_000 }] as never
  const today = (d: NetWorthDraft, extra: object = {}) => netWorthToday({ ...d, enteredAccounts: accounts, loans: [mortgage], ...extra }, { year: 2026, month: 3 })

  it('is null until the plan holds a home owned today; $0 is an answer', () => {
    expect(today(plan())).toBeNull()
    expect(today(plan(sale({ closed: true, amountReal: 0 })))).toBeNull()
    expect(today({ startCalendarYear: START, homeKept: { worthReal: 0, asOf: 1 } })).toMatchObject({ accounts: 150_001, homesTotal: 0, loansTotal: 200_000, total: -49_999 })
    expect(today(plan(sale()))).toMatchObject({ homesTotal: 500_000, total: 450_001 })
  })

  it('gives no total while a balance is owed, or once the year of a sale has passed with no answer', () => {
    expect(today(plan(sale()), { enteredAccounts: [{ ownerIndex: 0, kind: 'roth-ira' }] })!.total).toBeNull()
    const passed = netWorthToday({ ...plan(sale()), enteredAccounts: accounts }, { year: 2032, month: 1 })!
    expect([passed.total, passed.passedSale]).toEqual([null, { name: 'The house', year: 2031 }])
  })

  it('a loan the plan counts as finished before its first year is owed nothing', () => {
    const paid = { ...mortgage, payoffYear: 2026 }
    expect(today(plan(sale()), { loans: [paid] })).toMatchObject({ loansTotal: 200_000 })
    expect(today({ ...plan(sale()), startCalendarYear: 2027 }, { loans: [paid] })).toMatchObject({ loansTotal: 0, total: 650_001 })
  })

  it('two main-home sales, the first this year: one home today, the later one named as left out', () => {
    const { nextHomeReal: _blank, ...first } = sale({ year: 2026 })
    const t = today(plan(first, sale({ id: 'condo', name: 'The condo', year: 2035, soldForReal: 350_000 })))!
    expect([t.homesTotal, t.later.map((h) => h.name)]).toEqual([500_000, ['The condo']])
  })

  it('a $0 beside a sale goes back to not answered when the sale closes or goes; a real figure stays', () => {
    const none = { ...plan(sale()), homeKept: { worthReal: 0, asOf: 1 } }
    expect(askHomesAgain(none, { ...none, oneTimeInflows: [] })).not.toHaveProperty('homeKept')
    expect(askHomesAgain(none, { ...none, oneTimeInflows: [sale({ closed: true, amountReal: 0 })] })).not.toHaveProperty('homeKept')
    expect(askHomesAgain(none, none)).toBe(none)
    const some = { ...none, homeKept: { worthReal: 1, asOf: 1 } }
    expect(askHomesAgain(some, { ...some, oneTimeInflows: [] }).homeKept).toEqual(some.homeKept)
  })

  it('off the key of a run: past months go too', () => {
    const plain = plan(sale())
    expect(withoutHomeWorth({ ...plain, pastSpending: { categories: [], months: [] } })).toEqual(withoutHomeWorth(plain))
  })

  it('off the key of a run: both figures go and nothing else, and a plan with neither is the same object', () => {
    const { nextHomeReal: _next, ...bare } = sale()
    expect(withoutHomeWorth({ ...plan(sale()), homeKept: { worthReal: 1, asOf: 1 } })).toEqual(plan(bare as OneTimeHomeSale))
    const plain = plan(bare as OneTimeHomeSale)
    expect(withoutHomeWorth(plain)).toBe(plain)
    expect(holdsHomeFigure(plain)).toBe(true)
  })
})
