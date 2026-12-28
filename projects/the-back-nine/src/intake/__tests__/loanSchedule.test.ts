/**
 * The loan schedule (gap 4's U5, KTD7; AE3 and AE4). Every expected figure is derived OUTSIDE the module (DND 012): the
 * textbook payment and the closed form B(1 + i)^n − P((1 + i)^n − 1)/i, worked here by hand and typed as literals
 * (after 360 payments of $1,798.65 on $300,000 at 6% the closed form leaves $1.582572; after 120 it holds $251,057.433076).
 */
import { describe, expect, it } from 'vitest'
import type { LoanRecord } from '@shared/model'
import { loanBalancesReal } from '../loanBalances'
import { loanProblems, loanSchedule, loansBesideSpending } from '../loanSchedule'

/** AE3's loan: $300,000 read in January 2026 at 6% with the textbook 30-year payment. */
const AE3: LoanRecord = {
  id: 'loan-mortgage',
  name: 'Mortgage',
  owner: 'both',
  balance: 300_000,
  balanceYear: 2026,
  balanceMonth: 1,
  interestRate: 0.06,
  monthlyPayment: 1_798.65,
}
const YEARLY = 21_583.8 // 12 × $1,798.65

/** The closed form's balance after n payments, an independent path from the module's walk. */
const closedForm = (b: number, yearlyRate: number, p: number, n: number): number => {
  const i = yearlyRate / 12
  return b * (1 + i) ** n - (p * ((1 + i) ** n - 1)) / i
}

describe('the balance at each year’s end', () => {
  it('is the closed form after that year’s December payment, 0 from the payoff year on, and nothing before the year it was read', () => {
    const s = loanSchedule(AE3, 2024, 2057)
    expect(s.endBalanceByYear.slice(0, 2), 'read in January 2026').toEqual([null, null])
    expect(s.endBalanceByYear[2026 - 2024]).toBeCloseTo(closedForm(300_000, 0.06, 1_798.65, 12), 4)
    expect(s.endBalanceByYear[2035 - 2024]).toBeCloseTo(251_057.433076, 4)
    expect(s.endBalanceByYear[2054 - 2024]).toBeCloseTo(closedForm(300_000, 0.06, 1_798.65, 348), 4)
    expect(s.endBalanceByYear.slice(2055 - 2024)).toEqual([0, 0, 0])
    // Read in July, six payments fall in the first year.
    expect(loanSchedule({ ...AE3, balanceMonth: 7 }, 2026, 2026).endBalanceByYear[0]).toBeCloseTo(closedForm(300_000, 0.06, 1_798.65, 6), 4)
    // Paid off early in 2036: $251,057.43 still owed the year before, nothing that year.
    expect(loanSchedule({ ...AE3, payoffYear: 2036 }, 2035, 2037).endBalanceByYear).toEqual([expect.closeTo(251_057.433076, 4), 0, 0])
  })

  it('in today’s dollars it takes the price index the payments take: 2.41% a year from 2026', () => {
    const [b] = loanBalancesReal([AE3], 2026, 12, 0)
    expect([b!.id, b!.name]).toEqual(['loan-mortgage', 'Mortgage'])
    expect(b!.endByT[0]).toBeCloseTo(closedForm(300_000, 0.06, 1_798.65, 12), 4)
    expect(b!.endByT[9]).toBeCloseTo(251_057.433076 / 1.0241 ** 9, 3)
  })
})

describe('a year’s interest and the balance it is charged on (for the tax return)', () => {
  /** A year's interest by the closed form: its payments less what the balance fell. */
  const interestBy = (from: number, to: number): number => (to - from) * 1_798.65 - (closedForm(300_000, 0.06, 1_798.65, from) - closedForm(300_000, 0.06, 1_798.65, to))

  it('is that year’s payments less the balance’s fall, on the mean of the months’ opening balances', () => {
    const s = loanSchedule(AE3, 2026, 2057)
    expect(s.interestByYear[0]).toBeCloseTo(interestBy(0, 12), 4)
    expect(s.interestByYear[9]).toBeCloseTo(interestBy(108, 120), 4)
    // A full year's interest is 6% of its mean balance.
    expect(s.averageBalanceByYear[0]).toBeCloseTo(interestBy(0, 12) / 0.06, 3)
    expect(s.averageBalanceByYear[9]).toBeCloseTo(interestBy(108, 120) / 0.06, 3)
    // Nothing owed after the payoff year, 2055.
    expect([s.interestByYear.slice(30), s.averageBalanceByYear.slice(30)]).toEqual([[0, 0], [0, 0]])
    for (const [t, interest] of s.interestByYear.entries()) expect(interest, String(t)).toBeLessThanOrEqual(s.byYear[t]!)
  })

  it('counts only the months from the one the balance was read in, though the year charges twelve payments', () => {
    const july = loanSchedule({ ...AE3, balanceMonth: 7 }, 2025, 2026)
    expect(july.byYear).toEqual([expect.closeTo(YEARLY, 6), expect.closeTo(YEARLY, 6)])
    // Before it was read: no interest known, and the balance at least what was read.
    expect(july.interestByYear).toEqual([0, expect.closeTo(interestBy(0, 6), 4)])
    expect(july.averageBalanceByYear).toEqual([300_000, expect.closeTo((interestBy(0, 6) / 0.06) * 2, 3)])
  })

  it('an early payoff year pays its lump at the year’s start, so it holds no interest', () => {
    const s = loanSchedule({ ...AE3, payoffYear: 2036 }, 2035, 2037)
    expect(s.interestByYear).toEqual([expect.closeTo(interestBy(108, 120), 4), 0, 0])
    expect(s.averageBalanceByYear.slice(1)).toEqual([0, 0])
  })

  it('a loan that starts later holds none before its first payment; a 0% loan holds none; a payment under the interest counts only what is paid', () => {
    const later = loanSchedule({ ...AE3, balanceYear: 2030, balanceMonth: 9, startsThen: true }, 2029, 2030)
    expect(later.interestByYear).toEqual([0, expect.closeTo(interestBy(0, 4), 4)])
    expect(later.averageBalanceByYear[0]).toBe(0)
    expect(loanSchedule({ ...AE3, interestRate: 0 }, 2026, 2026).interestByYear).toEqual([0])
    expect(loanSchedule({ ...AE3, monthlyPayment: 1_000 }, 2026, 2026).interestByYear).toEqual([12_000])
  })
})

/** $25,000 at 6% over 60 payments of $483.32, the first in September 2030. Worked outside the module by the closed form in
 *  40-digit decimals: 4 payments in 2030, 12 a year to 2034, then 8, the last in August 2035. */
describe('a loan that starts later (schema version 28)', () => {
  const CAR: LoanRecord = { ...AE3, id: 'loan-car', name: 'Car', balance: 25_000, balanceYear: 2030, balanceMonth: 9, monthlyPayment: 483.32, startsThen: true }
  const cents = (list: readonly (number | null)[]) => list.map((v) => (v === null ? null : Math.round(v * 100) / 100))

  it('charges nothing before its first payment, then only the payments that fall in each year; blank until it starts', () => {
    const s = loanSchedule(CAR, 2028, 2036)
    expect(cents(s.byYear)).toEqual([0, 0, 1_933.28, 5_799.84, 5_799.84, 5_799.84, 5_799.84, 3_866.56, 0])
    expect(cents(s.endBalanceByYear).slice(0, 3)).toEqual([null, null, 23_555.93])
    expect(s.lastChargeYear).toBe(2035)
    // The same loan with no flag is a balance already owed: twelve payments a year from the first.
    const { startsThen: _s, ...owed } = CAR
    expect(cents(loanSchedule(owed, 2028, 2031).byYear)).toEqual([5_799.84, 5_799.84, 5_799.84, 5_799.84])
  })

  it('paid off early, it pays what is owed at that year’s start; in the year it starts, the amount borrowed', () => {
    expect(cents(loanSchedule({ ...CAR, payoffYear: 2032 }, 2029, 2033).byYear)).toEqual([0, 1_933.28, 5_799.84, 19_046.79, 0])
    expect(loanSchedule({ ...CAR, payoffYear: 2030 }, 2029, 2031).byYear).toEqual([0, 25_000, 0])
  })

  it('at 0% the payments add up to the amount borrowed', () => {
    const s = loanSchedule({ ...CAR, balance: 12_000, interestRate: 0, monthlyPayment: 500 }, 2029, 2033)
    expect(s.byYear).toEqual([0, 2_000, 6_000, 4_000, 0])
  })
})

describe('loanSchedule — the walk, by calendar year (KTD7)', () => {
  it('[test setup] the closed form gives the textbook figures this suite types', () => {
    expect(300_000 * 0.005 / (1 - 1.005 ** -360)).toBeCloseTo(1_798.65, 2)
    expect(closedForm(300_000, 0.06, 1_798.65, 360)).toBeCloseTo(1.582572, 5)
    expect(closedForm(300_000, 0.06, 1_798.65, 120)).toBeCloseTo(251_057.433076, 5)
  })

  it('AE3: 12 payments a year 2026 to 2054, 12 plus the $1.58 left over in 2055 (its last payment carries it), nothing in 2056', () => {
    const s = loanSchedule(AE3, 2026, 2060)
    for (let y = 2026; y <= 2054; y++) expect(s.byYear[y - 2026], `${y}`).toBeCloseTo(YEARLY, 6)
    expect(s.byYear[2055 - 2026]).toBeCloseTo(YEARLY + 1.582572, 4)
    for (let y = 2056; y <= 2060; y++) expect(s.byYear[y - 2026], `${y}`).toBe(0)
    expect(s.naturalPayoff).toEqual({ year: 2055, month: 12 })
    expect(s.lastChargeYear).toBe(2055)
    expect('payoffLump' in s, 'no early payoff, no lump').toBe(false)
  })

  it('AE4: an early payoff in 2036 pays the walk’s balance at that year’s start, $251,057.43, matched by the closed form at 120 months, and nothing after', () => {
    const s = loanSchedule({ ...AE3, payoffYear: 2036 }, 2026, 2060)
    for (let y = 2026; y <= 2035; y++) expect(s.byYear[y - 2026], `${y}`).toBeCloseTo(YEARLY, 6)
    expect(s.byYear[2036 - 2026]).toBeCloseTo(251_057.43, 2)
    expect(s.payoffLump).toBeCloseTo(251_057.433076, 4)
    for (let y = 2037; y <= 2060; y++) expect(s.byYear[y - 2026], `${y}`).toBe(0)
    expect(s.lastChargeYear).toBe(2036)
    expect(s.naturalPayoff, 'the read-back still names the payments’ own payoff').toEqual({ year: 2055, month: 12 })
  })

  it('read in July instead: the payoff moves to June 2056, and 2026 still charges 12 payments (the full-year convention)', () => {
    const s = loanSchedule({ ...AE3, balanceMonth: 7 }, 2026, 2060)
    expect(s.byYear[0]).toBeCloseTo(YEARLY, 6)
    expect(s.naturalPayoff).toEqual({ year: 2056, month: 6 })
    // June's payment carries the leftover; 2056 charges the six months still owed.
    expect(s.byYear[2056 - 2026]).toBeCloseTo(6 * 1_798.65 + 1.582572, 4)
    expect(s.byYear[2057 - 2026]).toBe(0)
  })

  it('read in January 2028 on a plan built in 2026: 2026 and 2027 charge 12 payments too, and its last payment falls in the same year as on a plan built in 2028', () => {
    const later: LoanRecord = { ...AE3, balanceYear: 2028 }
    const built2026 = loanSchedule(later, 2026, 2065)
    const built2028 = loanSchedule(later, 2028, 2065)
    expect(built2026.byYear[0]).toBeCloseTo(YEARLY, 6)
    expect(built2026.byYear[1]).toBeCloseTo(YEARLY, 6)
    expect(built2026.lastChargeYear).toBe(2057)
    expect(built2028.lastChargeYear).toBe(2057)
    expect(built2026.byYear.slice(2)).toEqual(built2028.byYear)
  })

  it('a payoff past the plan’s last year pays every year to the last (a 30-year loan read in 2026 on a 20-year plan)', () => {
    const s = loanSchedule(AE3, 2026, 2045)
    expect(s.byYear).toHaveLength(20)
    for (const charge of s.byYear) expect(charge).toBeCloseTo(YEARLY, 6)
    expect(s.lastChargeYear).toBe(2055)
  })

  it('a 0% loan: $24,000 at $500 a month pays 48 months and stops; with an early payoff in its second year it pays the walk’s $18,000 then, never NaN', () => {
    const zero: LoanRecord = { ...AE3, balance: 24_000, interestRate: 0, monthlyPayment: 500 }
    const s = loanSchedule(zero, 2026, 2032)
    expect(s.byYear).toEqual([6_000, 6_000, 6_000, 6_000, 0, 0, 0])
    expect(s.naturalPayoff).toEqual({ year: 2029, month: 12 })
    const early = loanSchedule({ ...zero, payoffYear: 2027 }, 2026, 2032)
    expect(early.byYear).toEqual([6_000, 18_000, 0, 0, 0, 0, 0])
    expect(early.payoffLump).toBe(18_000)
  })

  it('a last payment smaller than the rest is its own month: $24,100 at 0%, $500 a month from January 2026, ends with $100 in January 2030', () => {
    // By hand: 48 payments of $500 pay $24,000 by December 2029; the $100 left is not under 1% of $500 ($5), so it is paid
    // on its own in January 2030.
    const s = loanSchedule({ ...AE3, balance: 24_100, interestRate: 0, monthlyPayment: 500 }, 2026, 2031)
    expect(s.byYear).toEqual([6_000, 6_000, 6_000, 6_000, 100, 0])
    expect(s.naturalPayoff).toEqual({ year: 2030, month: 1 })
    expect(s.lastChargeYear).toBe(2030)
  })

  it('a re-read balance’s last year holds its full months and the smaller last payment: $280,000 at 6%, $1,798.65 read May 2028, charges $10,961.88 in 2053', () => {
    // By the closed form: 302 payments leave $169.136644; the 303rd (July 2053) pays it with a month's interest,
    // $169.982327 (over 1% of the payment, so its own month). 2053 holds January to June (6 × $1,798.65) and July.
    expect(closedForm(280_000, 0.06, 1_798.65, 302)).toBeCloseTo(169.136644, 5)
    expect(closedForm(280_000, 0.06, 1_798.65, 303)).toBeLessThan(0)
    const s = loanSchedule({ ...AE3, balance: 280_000, balanceYear: 2028, balanceMonth: 5 }, 2028, 2054)
    expect(s.byYear[2053 - 2028]).toBeCloseTo(10_961.88, 2)
    expect(s.byYear[2052 - 2028]).toBeCloseTo(YEARLY, 6)
    expect(s.byYear[2054 - 2028]).toBe(0)
    expect(s.naturalPayoff).toEqual({ year: 2053, month: 7 })
  })

  it('an early payoff in the natural payoff year itself pays the balance at that year’s start, never below 0', () => {
    const s = loanSchedule({ ...AE3, payoffYear: 2055 }, 2026, 2060)
    expect(s.payoffLump).toBeCloseTo(closedForm(300_000, 0.06, 1_798.65, 348), 4)
    expect(s.payoffLump!).toBeGreaterThan(0)
    expect(s.byYear[2055 - 2026]).toBe(s.payoffLump)
    expect(s.byYear[2054 - 2026]).toBeCloseTo(YEARLY, 6)
  })

  it('an early payoff in the read year pays the balance as read, and no payments', () => {
    const s = loanSchedule({ ...AE3, balanceMonth: 7, payoffYear: 2026 }, 2026, 2030)
    expect(s.byYear).toEqual([300_000, 0, 0, 0, 0])
  })

  it('a payment that never pays the balance off charges 12 payments every year and names no payoff (the drawer refuses it; the walk must still end)', () => {
    const stuck: LoanRecord = { ...AE3, monthlyPayment: 1_500 } // the first month's interest is $1,500
    const s = loanSchedule(stuck, 2026, 2030)
    for (const charge of s.byYear) expect(charge).toBe(18_000)
    expect(s.naturalPayoff).toBeNull()
    expect(s.lastChargeYear).toBeNull()
  })

  it('a plan whose last year is before its first gets an empty list', () => {
    expect(loanSchedule(AE3, 2026, 2025).byYear).toEqual([])
  })
})

describe('loanProblems — what only the walk can see (KTD7)', () => {
  it('a payment at or below the first month’s interest is named, with that interest', () => {
    expect(loanProblems({ ...AE3, monthlyPayment: 1_500 })).toEqual([{ kind: 'never-paid-off', firstMonthInterest: 1_500 }])
    expect(loanProblems({ ...AE3, monthlyPayment: 1_000 })).toEqual([{ kind: 'never-paid-off', firstMonthInterest: 1_500 }])
  })

  it('an early payoff year past the natural payoff is named, with the payoff it passes', () => {
    expect(loanProblems({ ...AE3, payoffYear: 2056 })).toEqual([{ kind: 'payoff-after-natural', naturalPayoff: { year: 2055, month: 12 } }])
  })

  it('a payment above the first month’s interest that finds no payoff within the walk’s century is its own kind (b9-56)', () => {
    // $1,502 on $300,000 at 6% (first month's interest $1,500), and $200 on $300,000 at 0% (1,500 months).
    expect(loanProblems({ ...AE3, monthlyPayment: 1_502 })).toEqual([{ kind: 'outlives-walk', years: 100 }])
    expect(loanProblems({ ...AE3, interestRate: 0, monthlyPayment: 200 })).toEqual([{ kind: 'outlives-walk', years: 100 }])
    // Round 2: an early payoff year inside the century ends it with an exact lump, so it saves. 120 payments of $1,502
    // from January 2026 leave B(1 + i)^n − P((1 + i)^n − 1)/i = $300,000 × 1.005^120 − $1,502 × (1.005^120 − 1)/0.005
    // = $299,672.24 at the start of 2036 (closed form, worked outside the module).
    expect(loanProblems({ ...AE3, monthlyPayment: 1_502, payoffYear: 2036 }), 'an early payoff inside the century saves').toEqual([])
    expect(loanSchedule({ ...AE3, monthlyPayment: 1_502, payoffYear: 2036 }, 2026, 2026).payoffLump).toBeCloseTo(299_672.24, 2)
    expect(loanProblems({ ...AE3, monthlyPayment: 1_502, payoffYear: 2200 }), 'a payoff year past the walk’s reach is still refused').toEqual([{ kind: 'outlives-walk', years: 100 }])
    // 99 years is inside it: $252.53 on $300,000 at 0% pays 1,187 months of $252.53 ($299,753.11), then the $246.89 left
    // (over 1% of the payment) in month 1,188, December 2124.
    expect(loanProblems({ ...AE3, interestRate: 0, monthlyPayment: 252.53 })).toEqual([])
    expect(loanSchedule({ ...AE3, interestRate: 0, monthlyPayment: 252.53 }, 2026, 2026).naturalPayoff).toEqual({ year: 2124, month: 12 })
  })

  it('a loan that pays off, with or without an early payoff at or before its natural one, has none', () => {
    expect(loanProblems(AE3)).toEqual([])
    expect(loanProblems({ ...AE3, payoffYear: 2055 })).toEqual([])
    expect(loanProblems({ ...AE3, payoffYear: 2036 })).toEqual([])
    expect(loanProblems({ ...AE3, balance: 24_000, interestRate: 0, monthlyPayment: 500 })).toEqual([])
  })
})

describe('loansBesideSpending — what a sentence quoting the spending names (gap 4\'s U13, R12)', () => {
  it('null without a loan; else the latest last-charge year, an early payoff\'s included', () => {
    expect(loansBesideSpending(undefined, 2026)).toBeNull()
    expect(loansBesideSpending([], 2026)).toBeNull()
    expect(loansBesideSpending([AE3], 2026)).toEqual({ lastYear: 2055 })
    // AE4's early payoff in 2036 ends the loan there.
    expect(loansBesideSpending([{ ...AE3, payoffYear: 2036 }], 2026)).toEqual({ lastYear: 2036 })
    // A five-year car loan ($30,000 at 6%, the textbook $579.98) ends in December 2030; the mortgage outlasts it.
    const car: LoanRecord = { ...AE3, id: 'loan-car', name: 'Car loan', balance: 30_000, monthlyPayment: 579.98 }
    expect(loansBesideSpending([car], 2026)!.lastYear).toBe(2030)
    expect(loansBesideSpending([car, AE3], 2026)).toEqual({ lastYear: 2055 })
  })

  it('a loan that ends before the plan\'s first year comes on top of nothing: the plan charges it no payment', () => {
    // $9,000 at 5% and $1,100 a month from March: the ninth payment, in November, clears it.
    const last: LoanRecord = { ...AE3, id: 'loan-last', name: 'Last', balance: 9_000, balanceMonth: 3, interestRate: 0.05, monthlyPayment: 1_100 }
    expect(loansBesideSpending([last], 2026)).toEqual({ lastYear: 2026 })
    expect(loansBesideSpending([last], 2027)).toBeNull()
    expect(loansBesideSpending([last, AE3], 2027)).toEqual({ lastYear: 2055 })
  })

  it('a payment that never pays the balance off (the drawer\'s refusal) leaves no year to say', () => {
    expect(loansBesideSpending([AE3, { ...AE3, id: 'loan-never', name: 'Never', monthlyPayment: 1_500 }], 2026)).toEqual({ lastYear: null })
  })
})
