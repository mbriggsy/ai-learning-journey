/**
 * A loan nobody could pay off early is still owed after the money runs out (`docs/plans/features/unpaid-loan.md`).
 *
 * ORACLES (DND 012): every figure is a sum on paper. The market returns exactly 0, Social Security is the only income and is too
 * small to be taxed (half of it is under 26 U.S.C. §86's $25,000 and $32,000), nothing prices health cover, and the plans start in
 * 2018, before the price index's first step, so a dollar is a dollar in every year. The loan charges no interest, so its schedule
 * is a subtraction: $102,000 at $12,000 a year is $12,000 in years 0 to 7, $6,000 in year 8, and paying it off at the start of
 * year P takes $102,000 less $12,000 for each year before.
 */
import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture, validateParams } from '@engine/simulate'
import { buildCandidateParams } from '@engine/dateSearch'
import { sampleDeathYearOffset } from '@engine/longevity'
import { buildDateInput } from '@intake/intakeMap'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { Distribution, EarlyPayoff, LedgerYearAfterRunOut, NamedFuture, PersonInputs, SimulationParams, SpendingRule } from '@shared/model'

const H = 10
const flat = (v: number): number[] => new Array<number>(H).fill(v)
const USUAL = [12_000, 12_000, 12_000, 12_000, 12_000, 12_000, 12_000, 12_000, 6_000, 0]
const owedAt = (P: number): number => 102_000 - 12_000 * P

/** An interest-free loan's early payoff in year P: `usual` from there on, what each year leaves owed, and $1 paid on it worth $1. */
const early = (P: number, chargedReal: number, usual: readonly number[], owed: number, bySale = false, loanId = 'loan'): EarlyPayoff => {
  let left = owed
  return {
    loanId,
    at: P,
    chargedReal,
    usualReal: usual.map((x, t) => (t < P ? 0 : x)),
    owedReal: usual.map((x, t) => (t < P ? 0 : (left -= x))),
    creditReal: usual.map((_, t) => (t < P ? 0 : 1)),
    ...(bySale ? { bySale: true as const } : {}),
  }
}

/** The loan paid off early in year P, as intake hands it over: its charges, and the payoff beside them. */
const paidEarly = (P: number): Required<Pick<SimulationParams, 'loanPaymentsReal' | 'loansPaidEarly'>> => ({
  loanPaymentsReal: USUAL.map((x, t) => (t < P ? x : t === P ? owedAt(P) : 0)),
  loansPaidEarly: [early(P, owedAt(P), USUAL, owedAt(P))],
})

const person = (sex: PersonInputs['sex'], pia: number): PersonInputs => ({ sex, currentAge: 68, birthYear: 1950, retirementAge: 67, earnedIncomeReal: 0, pia, socialSecurityClaimAge: 66 })

/** One person: $30,000 a year of Social Security, $50,000 of spending and `roth` of savings. With the loan's $12,000 a year, savings give
 *  $32,000. */
const one = (roth: number, over: Partial<SimulationParams>): SimulationParams => ({
  initialPortfolio: roth,
  annualSpendingReal: 50_000,
  stockWeight: 1,
  people: [person('female', 30_000)],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0.03, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
  paths: 1,
  maxHorizonYears: H,
  longevityMode: 'fixed-horizon',
  overlay: { taxEnabled: true, rmdEnabled: false, startCalendarYear: 2018, buckets: { taxable: 0, pretax: 0, roth }, filing: 'single' },
  ...over,
})
const future = (longevityU: readonly number[]): NamedFuture => ({ stockZ: flat(0), bondZ: flat(0), longevityU })

const run = (params: SimulationParams, options: Parameters<typeof simulate>[2] = {}): Distribution => {
  const out = simulate(params, 1, options)
  if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
  return out.distribution
}
const table = (params: SimulationParams, u: readonly number[] = [0.5], ledgerTrack?: 'floor' | 'rule'): Distribution =>
  run(params, { namedFuture: future(u), ledgerRows: true, ...(ledgerTrack !== undefined ? { ledgerTrack } : {}) })
const yearsOf = (d: Distribution): readonly LedgerYearAfterRunOut[] => {
  const after = d.ledgerAfterRunOut
  if (after === undefined || 'unread' in after) throw new Error(`[test] no later years: ${JSON.stringify(after)}`)
  return after.years
}
/** Each later year as [year, loan owed, loan paid, what is left of the spending paid for living]. */
const said = (d: Distribution): readonly (readonly number[])[] =>
  yearsOf(d).map((y) => (y.kind === 'working' ? [y.t] : [y.t, y.loanOwed, y.loanPaid, y.spendingPaid - y.loanPaid]))
const missedIn = (d: Distribution): readonly number[] => yearsOf(d).flatMap((y) => (y.payoffsMissed !== undefined ? [y.t] : []))
const withoutKey = (p: SimulationParams): SimulationParams => {
  const { loansPaidEarly: _early, ...rest } = p
  return rest
}

describe('the year table: one person, $100,000 of savings, out of money in year 3 with $4,000 left of the $32,000 it needs', () => {
  it('a payoff two years later, over the year’s income: the loan’s own payments go on in that year and after, to its last', () => {
    const p = one(100_000, paidEarly(5))
    // $42,000 owed at the start of year 5 against $30,000 of income. So $12,000 a year leaves $18,000, year 8's $6,000 leaves $24,000.
    expect(said(table(p))).toEqual([[3, 12_000, 12_000, 22_000], [4, 12_000, 12_000, 18_000], [5, 12_000, 12_000, 18_000], [6, 12_000, 12_000, 18_000], [7, 12_000, 12_000, 18_000], [8, 6_000, 6_000, 24_000], [9, 0, 0, 30_000]])
    expect(missedIn(table(p))).toEqual([5])
    expect(said(table(withoutKey(p))).slice(2), '[the fault] all of year 5’s income to a loan it can’t end, then none owed').toEqual([[5, 42_000, 30_000, 0], [6, 0, 0, 30_000], [7, 0, 0, 30_000], [8, 0, 0, 30_000], [9, 0, 0, 30_000]])
  })

  it('a payoff the year’s income covers whole is made: $18,000 in year 7 of $30,000, and every figure is the run’s without the key', () => {
    const p = one(100_000, paidEarly(7))
    expect(said(table(p)).slice(4)).toEqual([[7, 18_000, 18_000, 12_000], [8, 0, 0, 30_000], [9, 0, 0, 30_000]])
    expect(table(p)).toEqual(table(withoutKey(p)))
  })

  it('a payoff in the run-out year itself that the money can’t end: that year stays as it ran, and the payments go on until the rest is paid', () => {
    // $66,000 owed in year 3. The year has $4,000 and $30,000, all of it to the loan. The $32,000 left is $12,000 twice and $8,000.
    const p = one(100_000, paidEarly(3))
    expect(said(table(p))).toEqual([[3, 66_000, 34_000, 0], [4, 12_000, 12_000, 18_000], [5, 12_000, 12_000, 18_000], [6, 8_000, 8_000, 22_000], ...[7, 8, 9].map((t) => [t, 0, 0, 30_000])])
    expect(missedIn(table(p))).toEqual([3])
  })

  it('a payoff in the run-out year that is paid whole, and one before it, are made: the run is the same to the byte', () => {
    // $228,000: seven years at $32,000 leave $4,000. Year 7 has $34,000 for the $18,000 owed, which comes before the spending.
    const inIt = one(228_000, paidEarly(7))
    expect(said(table(inIt))[0]).toEqual([7, 18_000, 18_000, 16_000])
    expect(table(inIt)).toEqual(table(withoutKey(inIt)))
    // $190,000: $126,000 at year 2, less $98,000 with the $78,000 payoff, then $20,000 a year: out in year 4, nothing owed.
    const before = one(190_000, paidEarly(2))
    expect(said(table(before)).map((y) => y[1])).toEqual([0, 0, 0, 0, 0, 0])
    expect(table(before)).toEqual(table(withoutKey(before)))
  })

  it('a home sale’s money that reaches nobody pays nothing, though the year’s income could: the payments go on', () => {
    // The sale was to pay the $6,000 left after year 7's own payments, so the series holds $12,000 there and nothing after.
    const loans = { loanPaymentsReal: USUAL.map((x, t) => (t <= 7 ? x : 0)), loansPaidEarly: [early(7, 12_000, USUAL, 18_000, true)] }
    expect(said(table(one(100_000, loans))).slice(4)).toEqual([[7, 12_000, 12_000, 18_000], [8, 6_000, 6_000, 24_000], [9, 0, 0, 30_000]])
    // Out of money in the sale's own year: the run drops the sale there too. $228,000 leaves $4,000 for the $32,000 year 7 needs.
    expect(said(table(one(228_000, loans)))).toEqual([[7, 12_000, 12_000, 22_000], [8, 6_000, 6_000, 24_000], [9, 0, 0, 30_000]])
    // A sale that was to leave $4,000 of the loan to the savings: they pay it in that year, so $2,000 is left for year 8.
    const part = { loanPaymentsReal: USUAL.map((x, t) => (t < 7 ? x : t === 7 ? 16_000 : 0)), loansPaidEarly: [early(7, 16_000, USUAL, 18_000, true)] }
    expect(said(table(one(228_000, part)))).toEqual([[7, 16_000, 16_000, 18_000], [8, 2_000, 2_000, 28_000], [9, 0, 0, 30_000]])
  })

  it('beside a sale’s loan, another payoff of the year is weighed with the sale’s back on its own payments', () => {
    // Year 7 owes the sale's loan $12,000 and a second loan's whole $15,000: $27,000 of $30,000, so the second is paid off.
    const sale = early(7, 12_000, USUAL, 18_000, true)
    const second = early(7, 15_000, flat(5_000), 15_000, false, 'second')
    const loans = { loanPaymentsReal: USUAL.map((x, t) => (t < 7 ? x : t === 7 ? 27_000 : 0)), loansPaidEarly: [second, sale] }
    expect(said(table(one(100_000, loans))).slice(4)).toEqual([[7, 27_000, 27_000, 3_000], [8, 6_000, 6_000, 24_000], [9, 0, 0, 30_000]])
    expect(yearsOf(table(one(228_000, loans)))[0]!.payoffsMissed, 'by name').toEqual(['loan'])
    // In the run-out year too: the second is paid whole out of the last savings, and none of that comes off the sale's loan.
    expect(said(table(one(228_000, loans))).map((y) => y.slice(0, 3))).toEqual([[7, 27_000, 27_000], [8, 6_000, 6_000], [9, 0, 0]])
  })

  it('two payoffs in one year are one question, and one missed earlier counts against the next', () => {
    // A second loan: $14,000 left in year 7, $7,000 a year. $18,000 + $14,000 is over $30,000, so neither is paid off.
    const mortgage = paidEarly(7)
    const second = { loanPaymentsReal: mortgage.loanPaymentsReal.map((x, t) => x + (t === 7 ? 14_000 : 0)), loansPaidEarly: [...mortgage.loansPaidEarly, early(7, 14_000, USUAL.map((_, t) => (t === 7 || t === 8 ? 7_000 : 0)), 14_000)] }
    expect(said(table(one(100_000, second))).slice(4)).toEqual([[7, 19_000, 19_000, 11_000], [8, 13_000, 13_000, 17_000], [9, 0, 0, 30_000]])
    // The mortgage missed in year 5 owes $12,000 in year 7. A $20,000 loan due then fits $30,000 alone and not beside it.
    const first = paidEarly(5)
    const later = { loanPaymentsReal: first.loanPaymentsReal.map((x, t) => x + (t === 7 ? 20_000 : 0)), loansPaidEarly: [early(7, 20_000, flat(8_000), 24_000), ...first.loansPaidEarly] }
    expect(said(table(one(100_000, later))).slice(4)).toEqual([[7, 20_000, 20_000, 10_000], [8, 14_000, 14_000, 16_000], [9, 8_000, 8_000, 22_000]])
    expect(missedIn(table(one(100_000, later)))).toEqual([5, 7])
  })

  it('one of the two gone: the loan is whole for the one left', () => {
    // $24,000 and $18,000 of benefits; he dies in year 4 and she takes his. $60,000 of spending, three quarters for her. $50,000 less
    // $30,000 leaves $20,000, so year 1 is out. $66,000 owed in year 3: $42,000 less $12,000 for two, $24,000 less $12,000 for her.
    const him = person('male', 24_000)
    let u = 0.001
    while (sampleDeathYearOffset({ sex: 'male', currentAge: 68 }, u) !== 4) u += 0.001
    const p = one(50_000, { ...paidEarly(3), annualSpendingReal: 60_000, people: [him, person('female', 18_000)], longevityMode: 'sampled' })
    const d = table({ ...p, overlay: { ...p.overlay!, filing: 'mfj' } }, [u, 0])
    expect(said(d).slice(0, 5)).toEqual([[1, 12_000, 12_000, 50_000], [2, 12_000, 12_000, 30_000], [3, 12_000, 12_000, 30_000], [4, 12_000, 12_000, 12_000], [5, 12_000, 12_000, 12_000]])
  })

  it('the essentials’ table reads its own run-out: year 2, a year after the full spending’s', () => {
    // $40,000 of essentials need $22,000 a year from $50,000: $28,000, $6,000, out in year 2. The full spending is out in year 1.
    const budget = { sticky: flat(0), scalableEssentials: flat(40_000), discretionary: flat(10_000) }
    const p = one(50_000, { ...paidEarly(3), budget })
    const d = table(p, [0.5], 'floor')
    expect([d.depletionYears[0], said(d)[0]![0]]).toEqual([1, 2])
    expect(said(d).slice(1, 3)).toEqual([[3, 12_000, 12_000, 18_000], [4, 12_000, 12_000, 18_000]])
  })
})

describe('a year someone still works', () => {
  it('a payoff in a working year after the run-out counts as not made, and the first year with no one working owes the usual payment', () => {
    // `dateshort` at a twentieth of its savings, work stopping four years in: the money runs out while Alex works.
    const seed = DEV_SEEDS.dateshort
    const input = buildDateInput({ ...seed, enteredAccounts: seed.enteredAccounts.map((a) => ({ ...a, valueToday: a.valueToday! * 0.05 })) })
    if (input === null) throw new Error('[test setup] dateshort builds no date input')
    const base = buildCandidateParams(input, 4, 1)
    const n = base.maxHorizonYears
    const usual = Array.from({ length: n }, (_, t) => (t < 9 ? 1_200 : 0))
    const P = 3
    const loans = { loanPaymentsReal: usual.map((x, t) => (t < P ? x : t === P ? 6_000 : 0)), loansPaidEarly: [early(P, 6_000, usual, 7_200)] }
    const p = { ...base, ...loans }
    const at = (x: SimulationParams) => run(x, { namedFuture: steadyFuture(x), ledgerRows: true })
    const d = at(p)
    expect(d.ledgerRows!.at(-1)!.t, '[test setup] out of money before the payoff').toBeLessThan(P)
    expect(yearsOf(d).find((y) => y.t === P)!.kind).toBe('working')
    expect(missedIn(d)).toEqual([P])
    expect(said(d).filter((y) => y.length > 1).slice(0, 6).map((y) => y.slice(0, 2))).toEqual([[4, 1_200], [5, 1_200], [6, 1_200], [7, 1_200], [8, 1_200], [9, 0]])
    expect(d.ledgerRows).toEqual(at(withoutKey(p)).ledgerRows)
    // The payoff in the run-out year itself, where the savings pay the year's shortfall: weighed against what the working year
    // costs. $100 comes first and is paid; $1,000,000 can't be.
    const D = d.ledgerRows!.at(-1)!.t
    const inIt = (lump: number) =>
      at({ ...base, loanPaymentsReal: usual.map((x, t) => (t < D ? x : t === D ? lump : 0)), loansPaidEarly: [early(D, lump, usual, 1_200 * (9 - D))] })
    for (const [lump, missed] of [[100, []], [1_000_000, [D]]] as const) {
      const x = inIt(lump)
      expect([x.ledgerRows!.at(-1)!.t, x.ledgerRows!.at(-1)!.workingYear !== undefined], '[test setup] still out in that working year').toEqual([D, true])
      expect(missedIn(x), `${lump}`).toEqual(missed)
    }
  })
})

describe('a spending style: what its readings say of the years after the run-out', () => {
  // Limits at the plan itself, so the style never moves the spending and every sum above holds.
  const RULE: SpendingRule = { style: 'floor-and-ceiling', lowerShare: 0, upperShare: 0, holdFigureReal: 50_000 }
  const styled = (P: number): SimulationParams => ({ ...one(100_000, paidEarly(P)), spendingRule: RULE })

  it('the futures that run out: the middle living, the years that leave nothing, and nothing about how many last', () => {
    const many = (p: SimulationParams) => run({ ...p, paths: 20 })
    const [d, old] = [many(styled(5)), many(withoutKey(styled(5)))]
    const reading = (x: Distribution) => {
      const r = x.rule
      if (r === undefined || 'unread' in r) throw new Error(`[test] no reading: ${JSON.stringify(r)}`)
      return r
    }
    // Years 4 to 9 leave $18,000 four times, then $24,000 and $30,000: the middle is $18,000. It read $30,000, with a year of nothing.
    expect(reading(d).afterRunOut!.couple).toMatchObject({ livingPaid: 18_000, yearsWithNothing: 0, futuresWithNothing: 0, futures: 20 })
    expect(reading(old).afterRunOut!.couple).toMatchObject({ livingPaid: 30_000, yearsWithNothing: 20, futuresWithNothing: 20, futures: 20 })
    const { rule: _a, ...rest } = d
    const { rule: _b, ...oldRest } = old
    expect(rest, 'the plan as entered, every figure').toEqual(oldRest)
    expect([reading(d).depletionYears, reading(d).lowestRatio]).toEqual([reading(old).depletionYears, reading(old).lowestRatio])
  })

  it('the style’s lane: what it paid, and what the plan as entered paid, each year', () => {
    const d = table(styled(5), [0.5], 'rule')
    expect(d.ruleLivingFromRunOut).toEqual({ fromT: 3, living: [22_000, 18_000, 18_000, 18_000, 18_000, 24_000, 30_000] })
    expect(d.enteredLivingPaid).toEqual({ fromT: 0, living: [50_000, 50_000, 50_000, 22_000, 18_000, 18_000, 18_000, 18_000, 24_000, 30_000] })
    expect(d.enteredLivingFromRuleRunOut, 'what the plan asks for is no figure of the loan’s').toEqual({ fromT: 3, living: new Array(7).fill(50_000) })
    expect(d.ledgerRows).toEqual(table(withoutKey(styled(5)), [0.5], 'rule').ledgerRows)
  })
})

describe('the key is checked', () => {
  it('only beside the loans, inside the run, at most its year’s charge, and with a full series', () => {
    const p = one(100_000, paidEarly(5))
    const [e] = p.loansPaidEarly!
    const why = (x: unknown) => validateParams({ ...p, loansPaidEarly: x } as SimulationParams)
    expect(validateParams(p)).toBeNull()
    for (const bad of [[], {}, [{ ...e, at: H }], [{ ...e, at: 1.5 }], [{ ...e, chargedReal: 42_001 }], [{ ...e, chargedReal: Number.NaN }], [{ ...e, usualReal: USUAL.slice(1) }], [{ ...e, owedReal: undefined }], [{ ...e, creditReal: flat(-1) }]]) expect(why(bad), JSON.stringify(bad)).toMatch(/loansPaidEarly/)
    const { loanPaymentsReal: _loans, ...alone } = p
    expect(validateParams(alone)).toMatch(/beside loanPaymentsReal/)
  })
})
