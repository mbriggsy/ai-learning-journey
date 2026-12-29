/**
 * Guardrails' starting share in a year with a cost one event brings (a purchase that does not come every year, a home sale, a
 * loan paid off early): the share of savings the SAME year would have drawn without it, its own tax and premiums included (`withSharesWithoutOneOffs`, `src/engine/spendingRule.ts`).
 *
 * ORACLES (DND 012): every expected dollar is worked out by hand in its comment from the 2026 law, for the year with no
 * such cost in it. No figure here is the engine's. The law used, for a couple filing together:
 *   - Tax: 10% to 24,800 of taxable income, 12% to 100,800, 22% to 211,400, 24% to 403,550. So the tax is
 *     2,480 + 12% over 24,800, or 11,600 + 22% over 100,800.
 *   - Taken off income first: 32,200, and with both 65 or over 2 × 1,650 more, and 2 × 6,000 more under 150,000 of income
 *     (none from 250,000): 47,500 in all, or 35,500 at a high income.
 *   - The marketplace: from 300% to 400% of the poverty line (21,150 for two, so to 84,600) a couple pays 9.96% of its income
 *     for the benchmark plan. Over 84,600 it pays the whole 12 × 2,300 = 27,600.
 *   - Medicare: 202.90 a month each, 4,869.60 a year for two; one of the retired couple also pays 220 a month, 2,640 a year.
 * All the savings sit in one traditional IRA, so a dollar drawn is a dollar of income, and the year's draw D solves
 * D = what the year must pay, its tax on D included, less income. In a converting year the converted dollars sit in a Roth
 * by then, and the draw comes from both in proportion: only the IRA's part of D is income.
 */
import { describe, expect, it } from 'vitest'
import { buildCandidateParams } from '@engine/dateSearch'
import { simulate, steadyFuture } from '@engine/simulate'
import { RULE_EVENT } from '@engine/spendingRule'
import type { LedgerYearRow, OneTimeHomeSale, OneYearCost, SimulationParams } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { buildDateInput, buildSpineParams } from '../intakeMap'
import { guardrailsAtDefaults } from '../spendingRuleDefaults'
import { applyBundle } from '../whatIf'

const YEAR = DEV_SEEDS.retired.startCalendarYear
const { rothConversion: _planned, ...marketplacePair } = DEV_SEEDS.health
/** Both on Medicare, 1,120,000 in one IRA, 78,000 spent, no Social Security yet. */
const RETIRED: ScenarioDraft = DEV_SEEDS.retired
/** Ages 61 and 59, 1,950,000 in one IRA, the benchmark plan at 2,300 a month, 70,000 spent. */
const MARKETPLACE: ScenarioDraft = {
  ...marketplacePair,
  enteredAccounts: [{ ...DEV_SEEDS.retired.enteredAccounts[0]!, valueToday: 1_950_000 }],
  health: { ...DEV_SEEDS.health.health, slcspMonthlyToday: 2_300, enrolledPremiumMonthlyToday: 2_300 },
  annualSpendingReal: 70_000,
}
/** The retired couple at 83 and 82, with no Social Security, and care for Alex. */
const IN_CARE: ScenarioDraft = {
  ...RETIRED,
  people: RETIRED.people.map((p, i) => ({ ...p, birthYear: YEAR - 83 + i, currentAge: 83 - i, pia: 0 })) as unknown as ScenarioDraft['people'],
  annualSpendingReal: 50_000,
  longTermCareByPerson: [{ kind: 'own', yearlyCost: 60_000, years: 10 }, { kind: 'none' }],
}
const RETIRED_SAVINGS = 1_120_000
const MARKETPLACE_SAVINGS = 1_950_000

const pension = (d: ScenarioDraft, annualRealToday: number): ScenarioDraft => ({
  ...d,
  incomeStreams: [{ type: 'pension', ownerIndex: 0, annualRealToday, startAge: d.people[0]!.currentAge!, colaMode: 'real-flat', survivorPct: 1, taxableFraction: 1 }],
})
const converting = (d: ScenarioDraft, annualAmountReal: number): ScenarioDraft => ({ ...d, rothConversion: { annualAmountReal, startYearOffset: 0, years: 3 } })
const buying = (d: ScenarioDraft, amount: number, year = YEAR): ScenarioDraft => ({ ...d, purchases: [{ id: 'car', name: 'New car', year, amount }] })
/** A main home sold for 1,000,000 that cost 200,000: 300,000 over what a couple leaves out, all of it taxed. */
const selling = (d: ScenarioDraft, year = YEAR, over: Partial<OneTimeHomeSale> = {}): ScenarioDraft => ({
  ...d,
  oneTimeInflows: [{ id: 'home', kind: 'homeSale', name: 'Home', year, amountReal: 250_000, soldForReal: 1_000_000, paidDollars: 200_000, mainHome: true, ...over }],
})
/** The mortgage the `mortgage` seed holds, paid off in `year`. */
const payingOff = (d: ScenarioDraft, year = YEAR): ScenarioDraft => ({ ...d, loans: DEV_SEEDS.mortgage.loans!.map((l) => ({ ...l, payoffYear: year })) })

/** The rule's own rows on the steady market, on Guardrails at its defaults with this start. */
function rows(d: ScenarioDraft, startingRate: 'calculated' | number = 'calculated'): readonly LedgerYearRow[] {
  return ruleRows(buildSpineParams({ ...d, holdFigureReal: 40_000, spendingStyle: { ...guardrailsAtDefaults(), startingRate } })!, d.seed!)
}
function ruleRows(run: SimulationParams, seed: number): readonly LedgerYearRow[] {
  const params = { ...run, paths: 1 }
  const out = simulate(params, seed, { namedFuture: steadyFuture(params), ledgerRows: true, ledgerTrack: 'rule' })
  if (out.indeterminate || out.infeasible) throw new Error(JSON.stringify(out))
  return out.distribution.ledgerRows!
}
const GIFT = { id: 'gift', kind: 'gift', name: 'Gift', year: YEAR, amountReal: 50_000 } as const
const startOf = (d: ScenarioDraft, startingRate: 'calculated' | number = 'calculated') => rows(d, startingRate)[0]!.ruleYear!

describe('the first year nobody works, worked by hand without the purchase', () => {
  const cases: readonly { readonly name: string; readonly plan: ScenarioDraft; readonly car: number; readonly savings: number; readonly drawn: number }[] = [
    {
      // Pays 78,000 + 4,869.60 + 2,640 = 85,509.60 and tax of 2,480 + 12% × (D − 47,500 − 24,800).
      // 0.88 × D = 85,509.60 + 2,480 − 8,676 = 79,313.60.
      name: 'a plain year', plan: RETIRED, car: 40_000, savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88, // 90,129.09
    },
    {
      // A pension of 110,000 pays 78,000, the 8,000 car too, and part of 27,600 of premiums (income is past 84,600). Taxable
      // income is 110,000 + D − 32,200 = 77,800 + D, so tax is 2,480 + 12% × (53,000 + D) = 8,840 + 12% × D.
      // 0.88 × D = 78,000 + 27,600 + 8,840 − 110,000 = 4,440.
      name: 'income covers the purchase whole, and savings pay some of the bills', plan: { ...pension(MARKETPLACE, 110_000), annualSpendingReal: 78_000 }, car: 8_000, savings: MARKETPLACE_SAVINGS, drawn: 4_440 / 0.88, // 5,045.45
    },
    {
      // A pension of 80,000 against 77,000, so it covers 3,000 of a 5,000 car. Tax: 2,480 + 12% × (80,000 + D − 57,000) = 5,240 + 12% × D.
      // 0.88 × D = 77,000 + 27,600 + 5,240 − 80,000 = 29,840.
      name: 'income covers part of the purchase', plan: { ...pension(MARKETPLACE, 80_000), annualSpendingReal: 77_000 }, car: 5_000, savings: MARKETPLACE_SAVINGS, drawn: 29_840 / 0.88, // 33,909.09
    },
    {
      // Income D sits under 84,600, so the premium is 9.96% × D; tax is 2,480 + 12% × (D − 57,000) = 12% × D − 4,360.
      // (1 − 0.0996 − 0.12) × D = 70,000 − 4,360 = 65,640. The 3,000 car takes income past 84,600 and the premium to 27,600.
      name: 'the marketplace discount’s cliff, savings paying', plan: MARKETPLACE, car: 3_000, savings: MARKETPLACE_SAVINGS, drawn: 65_640 / 0.7804, // 84,110.71
    },
    {
      // The same year with a pension of 76,000 in it: the same income of 65,640 ÷ 0.7804, 76,000 of it the pension's.
      name: 'the same cliff, income covering the purchase', plan: pension(MARKETPLACE, 76_000), car: 2_000, savings: MARKETPLACE_SAVINGS, drawn: 65_640 / 0.7804 - 76_000, // 8,110.71
    },
    {
      // 100,000 converted, so 1,850 of every 1,950 drawn is income: call it k × D. The premium is 27,600. Taxable income is
      // 100,000 + k × D − 32,200, so tax is 11,600 + 22% × (67,800 + k × D − 100,800) = 4,340 + 22% × k × D.
      // (1 − 0.22 × k) × D = 70,000 + 27,600 + 4,340 = 101,940.
      name: 'a conversion in the year, savings paying', plan: converting(MARKETPLACE, 100_000), car: 40_000, savings: MARKETPLACE_SAVINGS, drawn: 101_940 / (1 - (0.22 * 1_850) / 1_950), // 128,828.90
    },
    {
      // A pension of 300,000 pays every bill it would have with no conversion, and savings pay only what 100,000 converted
      // adds. All of it is taxed at 24% (taxable income runs from 300,000 − 35,500 = 264,500 to under 403,550), and 1,020 of
      // every 1,120 drawn is income: D = 24% × (100,000 + 1,020 ÷ 1,120 × D). The car comes out of income left over and costs
      // savings nothing.
      name: 'a conversion in a year with income to spare', plan: converting(pension(RETIRED, 300_000), 100_000), car: 20_000, savings: RETIRED_SAVINGS, drawn: 24_000 / (1 - (0.24 * 1_020) / 1_120), // 30,712.98
    },
    {
      // The mortgage's 12 × 1,798.65 = 21,583.80 joins the plain year's bills: 0.88 × D = 79,313.60 + 21,583.80 = 100,897.40.
      name: 'a loan in the year', plan: DEV_SEEDS.mortgage, car: 40_000, savings: RETIRED_SAVINGS, drawn: 100_897.4 / 0.88, // 114,656.14
    },
    {
      // Alex is 83 and in the last ten years of life, 60,000 of care a year; no Social Security, 50,000 spent, both on
      // Medicare. Pays 50,000 + 60,000 + 7,509.60: 0.88 × D = 117,509.60 + 2,480 − 8,676 = 111,313.60. That is over the
      // required withdrawal (1,120,000 ÷ 17.7 = 63,277), so the draw is the need's.
      name: 'a long-term care cost in the year', plan: IN_CARE, car: 20_000, savings: RETIRED_SAVINGS, drawn: 111_313.6 / 0.88, // 126,492.73
    },
    {
      // A pension of 60,000 in the plain year: 90,129.09 − 60,000. The car is ten times the pension and over half the savings.
      name: 'a purchase over all the income and over half the savings', plan: pension(RETIRED, 60_000), car: 600_000, savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88 - 60_000, // 30,129.09
    },
  ]
  it.each(cases)('$name', ({ plan, car, savings, drawn }) => {
    const year = startOf(buying(plan, car))
    expect(year.startingShare! * savings).toBeCloseTo(drawn, 1)
    // The level a raise waits for is 80% of that share, and a typed start is compared with the same share.
    expect(year.test!.levelLine * savings).toBeCloseTo(0.8 * drawn, 1)
    expect(startOf(buying(plan, car), 0.04).test!.x).toBeCloseTo(drawn / savings / 0.04, 5)
    expect(Math.abs(startOf(plan).watchedRate * savings - drawn), 'the hand year is the plan’s own year without the purchase').toBeLessThan(0.05)
  })

  // The same hand years, with a sale or a payoff in them in place of the purchase.
  const events: readonly { readonly name: string; readonly plan: ScenarioDraft; readonly savings: number; readonly drawn: number; readonly without: readonly OneYearCost[] }[] = [
    { name: 'a home sold in the plain year', plan: selling(RETIRED), savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88, without: ['homeSale'] },
    { name: 'a sale whose gain loses the marketplace discount', plan: selling(MARKETPLACE), savings: MARKETPLACE_SAVINGS, drawn: 65_640 / 0.7804, without: ['homeSale'] },
    { name: 'a sale that already closed this year, its money in the accounts', plan: selling(RETIRED, YEAR, { amountReal: 0, closed: true }), savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88, without: ['homeSale'] },
    { name: 'a mortgage paid off in its first year', plan: payingOff(RETIRED), savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88, without: ['loanPayoff'] },
    // The other loan's 21,583.80 of payments stays in, as in "a loan in the year" above.
    { name: 'one loan paid off beside another still paying', plan: { ...RETIRED, loans: [...DEV_SEEDS.mortgage.loans!, { ...payingOff(RETIRED).loans![0]!, id: 'second', balance: 90_000 }] }, savings: RETIRED_SAVINGS, drawn: 100_897.4 / 0.88, without: ['loanPayoff'] },
    // Nothing is kept from the sale, so savings pay the loan off.
    { name: 'a sale, a payoff and a purchase in one year', plan: buying(payingOff(selling(RETIRED, YEAR, { amountReal: 0 })), 40_000), savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88, without: ['purchase', 'homeSale', 'loanPayoff'] },
    // The money kept pays the loan off, after the year's 21,583.80 of payments: those stay in, as in "a loan in the year" above.
    { name: 'the same three, the sale paying the loan off', plan: buying(payingOff(selling(RETIRED, YEAR, { amountReal: 400_000 })), 40_000), savings: RETIRED_SAVINGS, drawn: 100_897.4 / 0.88, without: ['purchase', 'homeSale'] },
    { name: 'the same three, the sale paying part of the loan', plan: buying(payingOff(selling(RETIRED)), 40_000), savings: RETIRED_SAVINGS, drawn: 100_897.4 / 0.88, without: ['purchase', 'homeSale', 'loanPayoff'] },
    { name: 'a sale beside a gift, which joins savings at the year’s end', plan: { ...selling(RETIRED), oneTimeInflows: [GIFT, ...selling(RETIRED).oneTimeInflows!] }, savings: RETIRED_SAVINGS, drawn: 79_313.6 / 0.88, without: ['homeSale'] },
  ]
  it.each(events)('$name', ({ plan, savings, drawn, without }) => {
    const year = startOf(plan)
    expect(year.startingShare! * savings).toBeCloseTo(drawn, 1)
    expect(year.startingShareWithout).toEqual(without)
    expect(year.test!.levelLine * savings).toBeCloseTo(0.8 * drawn, 1)
    expect(startOf(plan, 0.04).test!.x).toBeCloseTo(drawn / savings / 0.04, 5)
    expect(year.watchedRate * savings, '[non-vacuity] the year itself drew for it').toBeGreaterThan(drawn + 15_000)
  })

  it('a home sold beside a loss carried in from past years: the sale is out of the share, and the loss stays in it', () => {
    // The plain year has no gain, so 3,000 of the loss comes off other income: tax is 2,480 + 12% × (D − 3,000 − 47,500 − 24,800).
    // 0.88 × D = 85,509.60 + 2,480 − 9,036 = 78,953.60, so D is 89,720.00, and 409.09 less than with no loss.
    const drawn = 78_953.6 / 0.88
    const carrying = (d: ScenarioDraft, amount: number): ScenarioDraft => ({ ...d, lossCarryover: { amount, year: YEAR } })
    expect(startOf(carrying(RETIRED, 24_000)).watchedRate * RETIRED_SAVINGS, 'the hand year is the plan’s own year with no sale').toBeCloseTo(drawn, 1)
    const year = startOf(carrying(selling(RETIRED), 24_000))
    expect(year.startingShare! * RETIRED_SAVINGS).toBeCloseTo(drawn, 1)
    expect(year.startingShareWithout).toEqual(['homeSale'])
    expect(startOf(carrying(selling(RETIRED), 24_000), 0.04).test!.x).toBeCloseTo(drawn / RETIRED_SAVINGS / 0.04, 5)
    // The sale's own year: 276,000 of its 300,000 gain is taxed. A loss of 400,000 covers the gain whole and leaves 3,000 for
    // other income, so that year pays the plain year's bills.
    expect(year.watchedRate * RETIRED_SAVINGS, '[non-vacuity] the sale’s year drew for its bills').toBeGreaterThan(drawn + 15_000)
    const covered = startOf(carrying(selling(RETIRED), 400_000))
    expect(covered.watchedRate * RETIRED_SAVINGS).toBeCloseTo(drawn, 1)
    expect(covered.startingShare! * RETIRED_SAVINGS).toBeCloseTo(drawn, 1)
  })

  it('a typed 8% beside a home sale brings no cut in the first year: 90,129.09 is 8.05% of savings', () => {
    const year = startOf(selling(RETIRED), 0.08)
    expect(year.test!.x).toBeCloseTo(1.0059, 3)
    expect(year.events & RULE_EVENT.cut).toBe(0)
  })

  it('a what-if that pays the plan’s loan off in its first year', () => {
    const plan: ScenarioDraft = { ...DEV_SEEDS.mortgage, holdFigureReal: 40_000, spendingStyle: guardrailsAtDefaults() }
    const whatIf = applyBundle(plan, [{ kind: 'loan', loanId: plan.loans![0]!.id, payoffYear: YEAR }], YEAR)
    if (!whatIf.ok) throw new Error(whatIf.refusal.kind)
    const year = ruleRows(buildSpineParams(whatIf.draft)!, plan.seed!)[0]!.ruleYear!
    expect(year.startingShare! * RETIRED_SAVINGS).toBeCloseTo(79_313.6 / 0.88, 1)
  })

  it('a year with none of the three keeps its own share: a gift, a sale whose gain is all left out, a loan still paying', () => {
    // Sold for 600,000 and bought for 200,000: 400,000 of gain, under the 500,000 a couple leaves out.
    for (const plan of [{ ...RETIRED, oneTimeInflows: [GIFT] }, selling(RETIRED, YEAR, { soldForReal: 600_000 }), DEV_SEEDS.mortgage]) {
      const year = startOf(plan)
      expect(Object.keys(year)).not.toContain('startingShare')
      expect(Object.keys(year)).not.toContain('startingShareWithout')
      expect(year.test!.levelLine).toBeCloseTo(0.8 * year.watchedRate, 12)
    }
  })

  it('a purchase only a what-if adds, in the plan’s first year: the what-if’s share leaves it out, as the plan’s does with it on Goals', () => {
    const plan: ScenarioDraft = { ...RETIRED, holdFigureReal: 40_000, spendingStyle: guardrailsAtDefaults() }
    const whatIf = applyBundle(plan, [{ kind: 'new-purchase', purchase: { id: 'car', name: 'New car', year: YEAR, amount: 40_000 } }], YEAR)
    if (!whatIf.ok) throw new Error(whatIf.refusal.kind)
    const year = ruleRows(buildSpineParams(whatIf.draft)!, plan.seed!)[0]!.ruleYear!
    // The plain year above, worked by hand: 79,313.60 ÷ 0.88 of 1,120,000.
    expect(year.startingShare! * RETIRED_SAVINGS).toBeCloseTo(79_313.6 / 0.88, 1)
    expect(year.watchedRate, '[non-vacuity] the year itself drew for the car').toBeGreaterThan(year.startingShare! + 0.03)
    expect(year).toEqual(startOf(buying(RETIRED, 40_000)))
  })

  it('a typed 4% at the cliff brings no cut in the first year: 84,110.71 is 4.31% of savings, 1.08 times what was typed', () => {
    const year = startOf(buying(MARKETPLACE, 3_000), 0.04)
    expect(year.test!.x).toBeCloseTo(1.0783, 3) // under the cut line of 1.2
    expect(year.events & RULE_EVENT.cut).toBe(0)
  })
})

// The years no hand can work (years of growth behind them, or a search inside them) are held to the plan's own run without
// the purchase: up to that year the two plans are one plan, so the share must be the other plan's own.
describe('the same year of the same plan with no purchase in it', () => {
  const sameYear = (plan: ScenarioDraft, t: number, amount: number): { readonly with: number; readonly without: number; readonly drewWith: number } => {
    const [plain, bought] = [rows(plan)[t]!, rows(buying(plan, amount, YEAR + t))[t]!]
    expect(bought.purchaseCost, '[non-vacuity] the year charges the purchase').toBe(amount)
    return { with: bought.ruleYear!.startingShare!, without: plain.ruleYear!.watchedRate, drewWith: bought.ruleYear!.watchedRate }
  }

  it('a first death in the purchase’s year: the restart reads the share without it', () => {
    const plain = rows(RETIRED)
    const died = plain.findIndex((r) => (r.ruleYear!.events & RULE_EVENT.reset) !== 0)
    expect(died, '[non-vacuity] someone dies first inside the run').toBeGreaterThan(0)
    const y = sameYear(RETIRED, died, 40_000)
    expect(y.with).toBeCloseTo(y.without, 9)
    expect(y.drewWith).toBeGreaterThan(y.without + 0.01)
  })

  it('a stop the date search tests: its own first year of no work, three years in', () => {
    const plan = DEV_SEEDS.dateguardrails
    const stopAt3 = (d: ScenarioDraft) => ruleRows(buildCandidateParams(buildDateInput(d)!, 3, 1), d.seed!)[3]!
    const [plain, bought] = [stopAt3(plan), stopAt3(buying(plan, 25_000, plan.startCalendarYear + 3))]
    expect(plain.ruleYear!.test, '[non-vacuity] the rule starts here').toBeDefined()
    expect(bought.purchaseCost).toBe(25_000)
    expect(bought.ruleYear!.startingShare).toBeCloseTo(plain.ruleYear!.watchedRate, 9)
    expect(bought.ruleYear!.watchedRate).toBeGreaterThan(plain.ruleYear!.watchedRate + 0.005)
  })

  it('a home sold, or a loan paid off, in the year of a first death: the restart reads the share without it', () => {
    const plain = rows(RETIRED)
    const died = plain.findIndex((r) => (r.ruleYear!.events & RULE_EVENT.reset) !== 0)
    const sold = rows(selling(RETIRED, YEAR + died))[died]!.ruleYear!
    expect(sold.startingShare).toBeCloseTo(plain[died]!.ruleYear!.watchedRate, 9)
    expect(sold.watchedRate).toBeGreaterThan(sold.startingShare! + 0.01)
    // A loan taken that year and paid off in it, so the years before it are the plain plan's own.
    const loan = { ...DEV_SEEDS.mortgage.loans![0]!, balance: 60_000, monthlyPayment: 600, balanceYear: YEAR + died, startsThen: true as const, payoffYear: YEAR + died }
    const paid = rows({ ...RETIRED, loans: [loan] })[died]!.ruleYear!
    expect(paid.startingShare).toBeCloseTo(plain[died]!.ruleYear!.watchedRate, 9)
    expect(paid.watchedRate).toBeGreaterThan(paid.startingShare! + 0.01)
  })

  it('a home sold when care begins, in the year of a first death: the share is the plan’s without the sale', () => {
    // Only the one who lives longer needs care, and is in it before the other dies: the home sells in the year of that death.
    const care: ScenarioDraft = { ...IN_CARE, longTermCareByPerson: [{ kind: 'none' }, { kind: 'nursing-home', yearlyCost: 60_000, years: 10 }] }
    const sells: ScenarioDraft = { ...care, careHomeChanges: { homeSale: { soldForReal: 1_000_000, paidDollars: 200_000, amountReal: 250_000, mainHome: true } } }
    const [plain, sold] = [rows(care), rows(sells)]
    const t = sold.findIndex((r) => (r.homeSaleTaxedGain ?? 0) > 0)
    expect(t, '[non-vacuity] the sale falls in the year of the first death').toBeGreaterThan(0)
    expect(sold[t]!.ruleYear!.events & RULE_EVENT.reset).not.toBe(0)
    expect(sold[t]!.ruleYear!.startingShare).toBeCloseTo(plain[t]!.ruleYear!.watchedRate, 9)
    expect(sold[t]!.ruleYear!.startingShareWithout).toEqual(['homeSale'])
    expect(sold[t]!.ruleYear!.watchedRate).toBeGreaterThan(sold[t]!.ruleYear!.startingShare! + 0.01)
  })

  it('a stop the date search tests, with a home sold or a loan paid off in its first year of no work', () => {
    const plan = DEV_SEEDS.dateguardrails
    const at = plan.startCalendarYear + 3
    const loan = { ...DEV_SEEDS.mortgage.loans![0]!, balance: 60_000, monthlyPayment: 600, balanceYear: at, startsThen: true as const, payoffYear: at }
    const stopAt3 = (d: ScenarioDraft) => ruleRows(buildCandidateParams(buildDateInput(d)!, 3, 1), d.seed!)[3]!.ruleYear!
    const plain = stopAt3(plan)
    for (const event of [selling(plan, at), { ...plan, loans: [loan] }]) {
      const year = stopAt3(event)
      expect(year.startingShare).toBeCloseTo(plain.watchedRate, 9)
      expect(year.watchedRate).toBeGreaterThan(plain.watchedRate + 0.005)
    }
  })

  const HSA_DRAFT: ScenarioDraft = { ...RETIRED, enteredAccounts: [...RETIRED.enteredAccounts, { ...RETIRED.enteredAccounts[0]!, id: 'hsa', kind: 'hsa', valueToday: 60_000 }], health: { ...RETIRED.health, oopMedicalAnnual: 6_000 } }
  const EARLY: ScenarioDraft = { ...MARKETPLACE, people: MARKETPLACE.people.map((p, i) => ({ ...p, birthYear: YEAR - 56 + i, currentAge: 56 - i, retirementAge: 55 - i })) as unknown as ScenarioDraft['people'], enteredAccounts: [...DEV_SEEDS.health.enteredAccounts] }
  const plans: Readonly<Record<string, ScenarioDraft>> = {
    'an HSA paying medical and Medicare': HSA_DRAFT,
    'an HSA beside a pension that covers most of the year': pension(HSA_DRAFT, 88_000),
    'three kinds of account in proportion': DEV_SEEDS.buckets,
    'the order that fills a bracket, with a marketplace limit': { ...DEV_SEEDS.health, drawdownPolicy: 'bracket-fill' },
    'a conversion that fills to the marketplace limit': DEV_SEEDS.healthline,
    'two inherited IRAs and an HSA': DEV_SEEDS.inherited,
    'retirement money held shut before 59 and a half': EARLY,
    'an essentials and extras budget': DEV_SEEDS.budgetguardrails,
    'a converting year whose left-over income is saved': { ...converting(pension(RETIRED, 110_000), 50_000), retiredIncomeLeft: 'saved' },
  }
  it.each(Object.keys(plans))('%s', (name) => {
    const y = sameYear(plans[name]!, 0, 25_000)
    expect(y.with).toBeCloseTo(y.without, 9)
    expect(Math.abs(y.drewWith - y.without), '[non-vacuity] the purchase moves the year’s own share').toBeGreaterThan(0.005)
  })
})
