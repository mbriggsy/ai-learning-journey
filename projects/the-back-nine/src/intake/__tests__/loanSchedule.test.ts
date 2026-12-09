/**
 * The loan schedule (gap 4's U5, KTD7; AE3 and AE4). Every expected figure is derived OUTSIDE the module (DND 012): the
 * textbook payment and the closed form B(1 + i)^n − P((1 + i)^n − 1)/i, worked here by hand and typed as literals
 * (after 360 payments of $1,798.65 on $300,000 at 6% the closed form leaves $1.582572; after 120 it holds $251,057.433076).
 */
import { describe, expect, it } from 'vitest'
import type { LoanRecord } from '@shared/model'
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

  it('a loan that pays off, with or without an early payoff at or before its natural one, has none', () => {
    expect(loanProblems(AE3)).toEqual([])
    expect(loanProblems({ ...AE3, payoffYear: 2055 })).toEqual([])
    expect(loanProblems({ ...AE3, payoffYear: 2036 })).toEqual([])
    expect(loanProblems({ ...AE3, balance: 24_000, interestRate: 0, monthlyPayment: 500 })).toEqual([])
  })
})

describe('loansBesideSpending — what a sentence quoting the spending names (gap 4\'s U13, R12)', () => {
  it('null without a loan; else the latest last-charge year, an early payoff\'s included', () => {
    expect(loansBesideSpending(undefined)).toBeNull()
    expect(loansBesideSpending([])).toBeNull()
    expect(loansBesideSpending([AE3])).toEqual({ lastYear: 2055 })
    // AE4's early payoff in 2036 ends the loan there.
    expect(loansBesideSpending([{ ...AE3, payoffYear: 2036 }])).toEqual({ lastYear: 2036 })
    // A five-year car loan ($30,000 at 6%, the textbook $579.98) ends in December 2030; the mortgage outlasts it.
    const car: LoanRecord = { ...AE3, id: 'loan-car', name: 'Car loan', balance: 30_000, monthlyPayment: 579.98 }
    expect(loansBesideSpending([car])!.lastYear).toBe(2030)
    expect(loansBesideSpending([car, AE3])).toEqual({ lastYear: 2055 })
  })

  it('a payment that never pays the balance off (the drawer\'s refusal) leaves no year to say', () => {
    expect(loansBesideSpending([AE3, { ...AE3, id: 'loan-never', name: 'Never', monthlyPayment: 1_500 }])).toEqual({ lastYear: null })
  })
})
