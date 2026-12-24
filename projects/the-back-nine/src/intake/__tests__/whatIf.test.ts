import { describe, expect, it } from 'vitest'
import {
  applyBundle,
  withBudgetItems,
  withDrawdownPolicy,
  withEnhancedSubsidies,
  withoutBudget,
  withRothConversion,
  type WhatIfRefusal,
} from '../whatIf'
import { blendSourceOf, buildDateInput, buildSpineParams, householdStockWeight, oneTimeYearRange } from '../intakeMap'
import { contributionCeilingFor } from '../sanity'
import { estimateRates, formRates, SHIPPED_YIELD_TABLE } from '../taxableYield'
import { budgetYearZeroFullTotal, commitBudgetPatch } from '@budget/budgetToSpending'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import { DEV_SEEDS } from '@ui/devSeeds'
import { deleteOneTime } from '@ui/screens/profile/drawers/oneTimeFields'
import { canonicalIdentityToken } from '@shared/model'
import type {
  BudgetLineItem,
  DrawdownOrderKey,
  DrawdownPolicy,
  EnteredAccount,
  OneTimeGift,
  OneTimeHomeSale,
  OneTimeInflow,
  RothConversionPlan,
  SpendingStyleV15,
  WhatIfLeverV6,
} from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * A what-if's bundle applied to a copy of the plan's draft (the workbench plan's U14, KTD10, KTD15, KTD16): every arm
 * writes only its own fields, a gone target is refused by name (R21), and the front-room sheets' writers moved here
 * byte-identical.
 */

const dip = DEV_SEEDS.dip
const date = DEV_SEEDS.date

/** Apply, or fail the test with the refusal. */
function applied(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[]) {
  const out = applyBundle(draft, bundle, BALANCES_YEAR)
  if (!out.ok) throw new Error(`[test setup] refused: ${JSON.stringify(out.refusal)}`)
  return out
}

/** Every top-level draft key whose value differs (by canonical token). */
function movedKeys(a: ScenarioDraft, b: ScenarioDraft): string[] {
  const ra = a as unknown as Record<string, unknown>
  const rb = b as unknown as Record<string, unknown>
  const keys = new Set([...Object.keys(ra), ...Object.keys(rb)])
  return [...keys].filter((k) => canonicalIdentityToken(ra[k]) !== canonicalIdentityToken(rb[k])).sort()
}

/** A deep freeze: a write to the plan's draft throws. */
function frozen<T>(v: T): T {
  if (v !== null && typeof v === 'object' && !Object.isFrozen(v)) {
    Object.freeze(v)
    for (const k of Object.keys(v)) frozen((v as Record<string, unknown>)[k])
  }
  return v
}

const line = (over: Partial<BudgetLineItem> & { id: string }): BudgetLineItem & { id: string } => ({
  category: 'food',
  label: 'Groceries',
  annualAmountReal: 9_000,
  tier: 'essentials',
  startYear: 0,
  ...over,
})

describe('applyBundle — each arm moves only its own fields', () => {
  it('an empty bundle returns the plan’s own draft', () => {
    const out = applied(dip, [])
    expect(out.draft).toBe(dip)
    expect(out.stopOffsetYears).toBeUndefined()
  })

  it('the stop year writes nothing to the draft; it turns the calendar year into the offset', () => {
    const out = applied(dip, [{ kind: 'stop-year', calendarYear: dip.startCalendarYear + 3 }])
    expect(out.draft).toBe(dip)
    expect(out.stopOffsetYears).toBe(3)
  })

  it('the stop year’s window: 0 and the top apply; −1 and the top plus 1 are refused by name; an all-retired household is refused', () => {
    const at = (offset: number) => applyBundle(dip, [{ kind: 'stop-year', calendarYear: dip.startCalendarYear + offset }], BALANCES_YEAR)
    expect(at(0)).toEqual({ ok: true, draft: dip, stopOffsetYears: 0 })
    expect(at(DATE_OFFSET_WINDOW_TOP)).toEqual({ ok: true, draft: dip, stopOffsetYears: DATE_OFFSET_WINDOW_TOP })
    expect(at(-1)).toEqual({ ok: false, refusal: { kind: 'stop-year-outside-window', calendarYear: dip.startCalendarYear - 1, offsetYears: -1 } })
    expect(at(DATE_OFFSET_WINDOW_TOP + 1)).toMatchObject({ ok: false, refusal: { kind: 'stop-year-outside-window' } })
    const retired = DEV_SEEDS.retired
    expect(applyBundle(retired, [{ kind: 'stop-year', calendarYear: retired.startCalendarYear + 2 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'stop-year-all-retired' },
    })
  })

  it('a spending line lever moves the budget and the reconciled total only, through the plan’s own budget writer', () => {
    const replaced = line({ id: 'line-food', label: 'Living', annualAmountReal: 10_000 })
    const out = applied(dip, [{ kind: 'spending', op: 'replace', line: replaced }])
    expect(movedKeys(dip, out.draft)).toEqual(['annualSpendingReal', 'budget'])
    const expected = dip.budget!.map((l) => (l.id === 'line-food' ? replaced : l))
    expect(out.draft.budget).toEqual(expected)
    expect(out.draft.annualSpendingReal).toBe(budgetYearZeroFullTotal(expected, dip.health.oopMedicalAnnual))
    expect(out.draft.annualSpendingReal).toBe(dip.annualSpendingReal! - 6_000)
  })

  it('add appends a whole line, remove drops one, and several line levers commit once whatever their order', () => {
    const added = line({ id: 'new-line', category: 'gifts', label: 'Grandkids', annualAmountReal: 5_000, tier: 'discretionary' })
    const a = applied(dip, [
      { kind: 'spending', op: 'remove', lineId: 'line-housing' },
      { kind: 'spending', op: 'add', line: added },
    ])
    const b = applied(dip, [
      { kind: 'spending', op: 'add', line: added },
      { kind: 'spending', op: 'remove', lineId: 'line-housing' },
    ])
    expect(a.draft).toEqual(b.draft)
    expect(a.draft.budget!.map((l) => l.id)).toEqual(['line-food', 'line-travel', 'new-line'])
    expect(a.draft.annualSpendingReal).toBe(dip.annualSpendingReal! - 20_000 + 5_000)
  })

  it('the one-figure total moves only the total and its unit, on a draft with no budget; on a budgeted draft it is refused', () => {
    expect(date.budget, '[test setup] date has no budget').toBeUndefined()
    // The tray's row is "dollars a year", so the figure lands under "Each year" (milestone 3's review, round 3): left
    // under the default month, the Living drawer read it as the period gate's receipt.
    const monthly: ScenarioDraft = { ...date, spendEntryPeriod: 'month' }
    const out = applied(monthly, [{ kind: 'spending', op: 'total', annualSpendingReal: 70_000 }])
    expect(movedKeys(monthly, out.draft)).toEqual(['annualSpendingReal', 'spendEntryPeriod'])
    expect(out.draft).toMatchObject({ annualSpendingReal: 70_000, spendEntryPeriod: 'year' })
    expect(applyBundle(dip, [{ kind: 'spending', op: 'total', annualSpendingReal: 70_000 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'spending-total-on-budget' },
    })
    expect(applyBundle(date, [{ kind: 'spending', op: 'add', line: line({ id: 'x' }) }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'spending-no-budget' },
    })
  })

  it('a bundle that removes every line is refused by name, never the builder’s back-to-one-number escape', () => {
    const removeAll = dip.budget!.map((l): WhatIfLeverV6 => ({ kind: 'spending', op: 'remove', lineId: l.id! }))
    expect(applyBundle(dip, removeAll, BALANCES_YEAR)).toEqual({ ok: false, refusal: { kind: 'budget-dropped' } })
    // The floor-track household too (its floor pass needs the budget construct).
    const mixed = DEV_SEEDS.datemixed
    expect(applyBundle(mixed, mixed.budget!.map((l): WhatIfLeverV6 => ({ kind: 'spending', op: 'remove', lineId: l.id! })), BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'budget-dropped' },
    })
  })

  it('deposits move only that account’s deposit, and the employer figures only where the lever overrides them', () => {
    const out = applied(dip, [{ kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 5_000 }])
    expect(movedKeys(dip, out.draft)).toEqual(['enteredAccounts'])
    expect(out.draft.enteredAccounts[0]).toEqual({ ...dip.enteredAccounts[0], annualContribution: 5_000 })
    expect(out.draft.enteredAccounts[1]).toBe(dip.enteredAccounts[1])
    const matched = applied(dip, [{ kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 5_000, employerMatchAnnual: 2_500 }])
    expect(matched.draft.enteredAccounts[0]).toEqual({ ...dip.enteredAccounts[0], annualContribution: 5_000, employerMatchAnnual: 2_500 })
    const wide = DEV_SEEDS.tablewidest
    const hsa = applied(wide, [{ kind: 'deposits', accountId: 'acct-1-hsa', annualContribution: 4_000, hsaEmployerAnnual: 600 }])
    const at = wide.enteredAccounts.findIndex((a) => a.id === 'acct-1-hsa')
    expect(hsa.draft.enteredAccounts[at]).toEqual({ ...wide.enteredAccounts[at], annualContribution: 4_000, hsaEmployerAnnual: 600 })
  })

  it('deposits are refused on a retired owner’s account, and for an employer figure the account’s kind cannot carry', () => {
    expect(applyBundle(date, [{ kind: 'deposits', accountId: 'acct-1-roth-ira', annualContribution: 1_000 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'deposits-owner-not-working', accountId: 'acct-1-roth-ira' },
    })
    expect(applyBundle(dip, [{ kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 1_000, hsaEmployerAnnual: 500 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'deposits-field-not-on-kind', accountId: 'acct-0-401k', field: 'hsaEmployerAnnual' },
    })
    expect(applyBundle(dip, [{ kind: 'deposits', accountId: 'acct-1-roth-ira', annualContribution: 1_000, employerMatchAnnual: 500 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'deposits-field-not-on-kind', accountId: 'acct-1-roth-ira', field: 'employerMatchAnnual' },
    })
  })

  it('deposits over the family-wide ceiling are refused: two IRAs each under the limit alone and over it together', () => {
    const age = date.people[0].currentAge!
    const ceiling = contributionCeilingFor('traditional-ira', age, date.startCalendarYear)!
    const ira = (id: string, kind: EnteredAccount['kind']): EnteredAccount => ({
      id,
      ownerIndex: 0,
      kind,
      manualBlend: { kind: 'simple', choice: 'stocks' },
      valueToday: 50_000,
    })
    const plan: ScenarioDraft = { ...date, enteredAccounts: [...date.enteredAccounts, ira('ira-a', 'traditional-ira'), ira('ira-b', 'roth-ira')] }
    const share = Math.floor(ceiling * 0.6)
    // Each alone passes.
    expect(applyBundle(plan, [{ kind: 'deposits', accountId: 'ira-a', annualContribution: share }], BALANCES_YEAR).ok).toBe(true)
    expect(applyBundle(plan, [{ kind: 'deposits', accountId: 'ira-b', annualContribution: share }], BALANCES_YEAR).ok).toBe(true)
    // Together they are over the one IRA ceiling: refused by name, never trimmed by the run's family scale.
    expect(
      applyBundle(plan, [
        { kind: 'deposits', accountId: 'ira-a', annualContribution: share },
        { kind: 'deposits', accountId: 'ira-b', annualContribution: share },
      ], BALANCES_YEAR),
    ).toEqual({ ok: false, refusal: { kind: 'deposits-over-limit', accountId: 'ira-a', rule: 'contribution-over-ceiling' } })
    // A lever that takes the household past the plan's own entered figure on the other account is caught too.
    const entered: ScenarioDraft = {
      ...plan,
      enteredAccounts: plan.enteredAccounts.map((a) => (a.id === 'ira-a' ? { ...a, annualContribution: share } : a)),
    }
    expect(applyBundle(entered, [{ kind: 'deposits', accountId: 'ira-b', annualContribution: share }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'deposits-over-limit', accountId: 'ira-b', rule: 'contribution-over-ceiling' },
    })
  })

  it('the mix writes the household split as every account’s hand mix and clears each ticker; the plan’s accounts are untouched', () => {
    expect(dip.enteredAccounts.every((a) => a.ticker !== undefined), '[test setup] dip’s accounts carry tickers').toBe(true)
    const plan = frozen(structuredClone(dip))
    const out = applied(plan, [{ kind: 'mix', stockPct: 30, bondPct: 60, cashPct: 10 }])
    expect(movedKeys(plan, out.draft)).toEqual(['enteredAccounts'])
    for (const a of out.draft.enteredAccounts) {
      expect(a.ticker).toBeUndefined()
      expect(a.manualBlend).toEqual({ kind: 'exact', stockPct: 30, bondPct: 60, cashPct: 10 })
      expect(blendSourceOf(a, out.draft.tickerClassifications)).toEqual({ kind: 'one', parts: { stock: 30, bond: 60, cash: 10 } })
    }
    // The one producer of the household mix reads the split: cash folds into bonds (stock ÷ the three).
    expect(householdStockWeight(out.draft)).toBeCloseTo(0.3, 12)
    expect(plan.enteredAccounts.map((a) => a.ticker)).toEqual(['VTI', 'VFIFX'])
  })

  it('the mix reaches an account that lists its holdings too: the list is set aside on the copy, and the plan keeps it', () => {
    const holdings = [{ kind: 'fund', ticker: 'VTI', valueToday: 10_000 }, { kind: 'cash', valueToday: 5_000 }] as const
    const listed = dip.enteredAccounts.map((a) => {
      const { ticker: _ticker, ...rest } = a
      return { ...rest, holdings }
    })
    const plan = frozen(structuredClone({ ...dip, enteredAccounts: listed }))
    const out = applied(plan, [{ kind: 'mix', stockPct: 30, bondPct: 60, cashPct: 10 }])
    expect(out.draft.enteredAccounts.every((a) => a.holdings === undefined)).toBe(true)
    expect(householdStockWeight(out.draft)).toBeCloseTo(0.3, 12)
    expect(plan.enteredAccounts.every((a) => a.holdings?.length === 2)).toBe(true)
  })

  it('the mix sets each account’s 1099 figures aside (the yearly yield build’s KTD4): the what-if’s run reads the estimate at the lever’s mix, while the plan keeps its form', () => {
    const form = { taxYear: 2025, ordinaryDividends: 6_000, qualifiedDividends: 5_000, capitalGainDistributions: 1_000, interest: 2_000, treasuryInterest: 0, taxFreeInterest: 1_500, decemberBalance: 400_000 }
    const health = DEV_SEEDS.health
    const plan = frozen(structuredClone({
      ...health,
      enteredAccounts: health.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: form } : a)),
    }))
    // The plan's own run reads the typed form as its pool, apart from the estimate.
    const planYield = buildSpineParams(plan)!.overlay!.taxableYield!
    expect(planYield.pool).toEqual(formRates(form))
    const out = applied(plan, [{ kind: 'mix', stockPct: 30, bondPct: 60, cashPct: 10 }])
    expect(out.draft.enteredAccounts.every((a) => a.yieldForm === undefined), 'every form set aside on the copy').toBe(true)
    expect(plan.enteredAccounts.some((a) => a.yieldForm !== undefined), 'the plan keeps its form').toBe(true)
    // The what-if's run: no typed account, so the pool IS the estimate, at the lever's 30/60/10 for every account.
    const whatIfYield = buildSpineParams(out.draft)!.overlay!.taxableYield!
    expect(whatIfYield.pool).toBe(whatIfYield.built)
    const atLever = estimateRates({ stock: 0.3, bond: 0.6, cash: 0.1 }, SHIPPED_YIELD_TABLE)
    for (const k of ['ordinary', 'qualified', 'capitalGainDistributions', 'taxFree'] as const) {
      expect(whatIfYield.built[k], k).toBeCloseTo(atLever[k], 14)
    }
  })

  it('the Roth plan sets or strips the key; withdrawal order writes the pair; the regime is the one-key write', () => {
    const plan: RothConversionPlan = { annualAmountReal: 20_000, startYearOffset: 1, years: 3 }
    const roth = applied(dip, [{ kind: 'roth', conversion: { kind: 'plan', plan } }])
    expect(movedKeys(dip, roth.draft)).toEqual(['rothConversion'])
    expect(roth.draft.rothConversion).toEqual(plan)
    const none = applied(dip, [{ kind: 'roth', conversion: { kind: 'none' } }])
    expect('rothConversion' in none.draft).toBe(false)
    expect(movedKeys(dip, none.draft)).toEqual(['rothConversion'])

    const order = applied(dip, [{ kind: 'withdrawal-order', policy: 'custom', drawdownOrder: ['roth', 'pretax', 'taxable'] }])
    expect(movedKeys(dip, order.draft)).toEqual(['drawdownOrder', 'drawdownPolicy'])
    const named = applied(order.draft, [{ kind: 'withdrawal-order', policy: 'taxable-first' }])
    expect('drawdownOrder' in named.draft).toBe(false)
    expect(named.draft.drawdownPolicy).toBe('taxable-first')

    const on = applied(dip, [{ kind: 'aca-subsidy', enhanced: true }])
    expect(movedKeys(dip, on.draft)).toEqual(['enhancedSubsidies'])
    expect(on.draft.enhancedSubsidies).toBe(true)
    const off = applied(on.draft, [{ kind: 'aca-subsidy', enhanced: false }])
    expect('enhancedSubsidies' in off.draft).toBe(false)
  })

  it('one person’s claim age moves only theirs; a claim already in effect, or an age already past, is refused', () => {
    const out = applied(dip, [{ kind: 'claim-age', personIndex: 1, claimAge: 67 }])
    expect(movedKeys(dip, out.draft)).toEqual(['people'])
    expect(out.draft.people[0]).toBe(dip.people[0])
    expect(out.draft.people[1]).toEqual({ ...dip.people[1], socialSecurityClaimAge: 67 })
    // A claim in effect when the plan was built (the run's own t = 0 test: current age ≥ claim age) is a fact.
    const claimed: ScenarioDraft = { ...dip, people: [{ ...dip.people[0], socialSecurityClaimAge: 57 }, dip.people[1]] }
    expect(applyBundle(claimed, [{ kind: 'claim-age', personIndex: 0, claimAge: 70 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'claim-age-already-claimed', personIndex: 0 },
    })
    // A claim cannot start in a year gone by.
    const older: ScenarioDraft = { ...dip, people: [{ ...dip.people[0], currentAge: 64, socialSecurityClaimAge: 67 }, dip.people[1]] }
    expect(applyBundle(older, [{ kind: 'claim-age', personIndex: 0, claimAge: 63 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'claim-age-in-the-past', personIndex: 0, claimAge: 63 },
    })
  })
})

describe('the style lever: a rule on the copy, or the explicit none, never the hold figure (the reacting-spending plan’s U5, KTD11, KTD14)', () => {
  const guardrails: SpendingStyleV15 = {
    style: 'guardrails',
    cutBeforeAge: 78,
    raiseBeforeAge: 82,
    cutTriggerShare: 0.25,
    raiseTriggerShare: 0.15,
    cutSize: 0.08,
    raiseSize: 0.12,
    skipInflationAfterLoss: false,
    startingRate: 0.045,
  }
  const floorCeiling: SpendingStyleV15 = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }
  const rule = (r: SpendingStyleV15): WhatIfLeverV6 => ({ kind: 'spending-style', choice: { kind: 'rule', rule: r } })
  const none: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'none' } }

  it('a rule sets the one key, every setting as the lever holds it, on a plan with no style, on one with another style, and beside a hold figure it leaves alone', () => {
    // No style and no hold figure, no budget: the lever applies (a copy that cannot build a rule is intake's to read).
    const { budget: _budget, ...bare } = date
    expect('holdFigureReal' in bare || 'spendingStyle' in bare, '[test setup] a plan with neither').toBe(false)
    const onBare = applied(bare as ScenarioDraft, [rule(guardrails)])
    expect(movedKeys(bare as ScenarioDraft, onBare.draft)).toEqual(['spendingStyle'])
    expect(onBare.draft.spendingStyle).toEqual(guardrails)
    // Another style on the plan, and a hold figure: the style is replaced whole, the figure stays as the plan has it.
    const held: ScenarioDraft = { ...dip, spendingStyle: guardrails, holdFigureReal: 30_000 }
    const swapped = applied(held, [rule(floorCeiling)])
    expect(movedKeys(held, swapped.draft)).toEqual(['spendingStyle'])
    expect(swapped.draft.spendingStyle).toEqual(floorCeiling)
    expect(swapped.draft.holdFigureReal).toBe(30_000)
  })

  it('the none strips the key and keeps the hold figure (a fact of the plan, KTD11); on a plan with no style it changes nothing', () => {
    const held: ScenarioDraft = { ...dip, spendingStyle: floorCeiling, holdFigureReal: 30_000 }
    const out = applied(held, [none])
    expect('spendingStyle' in out.draft).toBe(false)
    expect(movedKeys(held, out.draft)).toEqual(['spendingStyle'])
    expect(out.draft.holdFigureReal).toBe(30_000)
    expect(movedKeys(dip, applied(dip, [none]).draft)).toEqual([])
  })

  it('beside a spending lever that puts the spending under the hold figure, both apply (the figure is never refused against the spending, R28)', () => {
    const held: ScenarioDraft = { ...date, budget: undefined, holdFigureReal: 50_000 }
    const out = applied(held, [rule(floorCeiling), { kind: 'spending', op: 'total', annualSpendingReal: 40_000 }])
    expect(out.draft.annualSpendingReal).toBe(40_000)
    expect(out.draft.holdFigureReal).toBe(50_000)
    expect(out.draft.spendingStyle).toEqual(floorCeiling)
  })

  it('two style levers in one bundle are refused (one per plan)', () => {
    expect(applyBundle(dip, [rule(guardrails), none], BALANCES_YEAR)).toEqual({ ok: false, refusal: { kind: 'duplicate-target', lever: 'spending-style', target: 'household' } })
  })
})

describe('applyBundle — a gone target is refused by name, never re-targeted (R21)', () => {
  it('a line or an account no longer in the plan', () => {
    expect(applyBundle(dip, [{ kind: 'spending', op: 'replace', line: line({ id: 'deleted-line' }) }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'line-gone', lineId: 'deleted-line' },
    })
    expect(applyBundle(dip, [{ kind: 'spending', op: 'remove', lineId: 'deleted-line' }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'line-gone', lineId: 'deleted-line' },
    })
    expect(applyBundle(dip, [{ kind: 'deposits', accountId: 'deleted-account', annualContribution: 1 }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'account-gone', accountId: 'deleted-account' },
    })
    // A line deleted and a new one added at its position: the lever still says gone.
    const swapped: ScenarioDraft = { ...dip, budget: dip.budget!.map((l) => (l.id === 'line-food' ? { ...l, id: 'fresh-id' } : l)) }
    expect(applyBundle(swapped, [{ kind: 'spending', op: 'remove', lineId: 'line-food' }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'line-gone', lineId: 'line-food' },
    })
  })

  it('an added line whose id the plan already holds, and two levers on one target, are refused', () => {
    expect(applyBundle(dip, [{ kind: 'spending', op: 'add', line: line({ id: 'line-food' }) }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'line-already-there', lineId: 'line-food' },
    })
    expect(
      applyBundle(dip, [
        { kind: 'claim-age', personIndex: 0, claimAge: 65 },
        { kind: 'claim-age', personIndex: 0, claimAge: 67 },
      ], BALANCES_YEAR),
    ).toEqual({ ok: false, refusal: { kind: 'duplicate-target', lever: 'claim-age', target: 'person:0' } })
  })
})

describe('a replaced line’s repeat and rate follow the plan line (gap 4’s U9, KTD13)', () => {
  // `datefixed`: dip with its Home line (`line-housing`) at the same dollar amount (growthRate 0).
  const fixed = DEV_SEEDS.datefixed
  const home = fixed.budget!.find((l) => l.id === 'line-housing')!

  it('an amount change kept on a plan line runs with the rate the plan line has NOW, not the one stored when it was kept', () => {
    // Kept before the plan line got its rate (no growthRate stored): the run takes the plan line's 0.
    const kept = line({ id: 'line-housing', category: 'housing', label: 'Home', annualAmountReal: 24_000 })
    const out = applied(fixed, [{ kind: 'spending', op: 'replace', line: kept }])
    expect(out.draft.budget!.find((l) => l.id === 'line-housing')).toEqual({ ...kept, growthRate: 0 })
    // Stored with a rate the plan line no longer has: the run drops it (no key, never an undefined-valued one).
    const stale = { ...kept, growthRate: 0.05 }
    const back = applied(dip, [{ kind: 'spending', op: 'replace', line: stale }])
    const ran = back.draft.budget!.find((l) => l.id === 'line-housing')!
    expect(ran).toEqual(kept)
    expect('growthRate' in ran).toBe(false)
  })

  it('a plan line whose repeat has changed since the line was kept is refused by name (an old amount under a new repeat would run several times too low)', () => {
    const repeating: ScenarioDraft = { ...dip, budget: dip.budget!.map((l) => (l.id === 'line-food' ? { ...l, everyYears: 5 } : l)) }
    const kept = line({ id: 'line-food', label: 'Living', annualAmountReal: 18_000 })
    expect(applyBundle(repeating, [{ kind: 'spending', op: 'replace', line: kept }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'line-repeat-changed', lineId: 'line-food' },
    })
    // The same repeat on both runs as kept; a repeat taken off the plan line is a change too.
    expect(applyBundle(repeating, [{ kind: 'spending', op: 'replace', line: { ...kept, everyYears: 5 } }], BALANCES_YEAR).ok).toBe(true)
    expect(applyBundle(dip, [{ kind: 'spending', op: 'replace', line: { ...kept, everyYears: 5 } }], BALANCES_YEAR)).toMatchObject({
      ok: false,
      refusal: { kind: 'line-repeat-changed' },
    })
  })

  it('a repeating plan line whose start has moved since the line was kept is refused by name (the stored window would shift every charge year: later and fewer, the rosy side)', () => {
    const repeating: ScenarioDraft = { ...dip, budget: dip.budget!.map((l) => (l.id === 'line-food' ? { ...l, startYear: 0, everyYears: 5 } : l)) }
    const kept = line({ id: 'line-food', label: 'Living', annualAmountReal: 18_000, startYear: 3, everyYears: 5 })
    expect(applyBundle(repeating, [{ kind: 'spending', op: 'replace', line: kept }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'line-start-changed', lineId: 'line-food' },
    })
    // The same start runs; a line that does not repeat keeps gap 2's stale window (no refusal over its start).
    expect(applyBundle(repeating, [{ kind: 'spending', op: 'replace', line: { ...kept, startYear: 0 } }], BALANCES_YEAR).ok).toBe(true)
    const { everyYears: _r, ...flat } = kept
    const plain: ScenarioDraft = { ...dip, budget: dip.budget!.map((l) => (l.id === 'line-food' ? { ...l, startYear: 0 } : l)) }
    expect(applyBundle(plain, [{ kind: 'spending', op: 'replace', line: flat }], BALANCES_YEAR).ok).toBe(true)
  })

  it('an added line keeps its own repeat and rate as stored', () => {
    const car = line({ id: 'new-car', category: 'transportation', label: 'A new car', annualAmountReal: 40_000, everyYears: 5, growthRate: 0.03 })
    const out = applied(dip, [{ kind: 'spending', op: 'add', line: car }])
    expect(out.draft.budget!.at(-1)).toEqual(car)
    expect(home.growthRate).toBe(0) // the premise above
  })
})

describe('the one-time lever: leave an item out or move its year, refused by name on the balances’ year (the one-time what-if plan’s U3, KTD3, KTD4)', () => {
  const homesale = DEV_SEEDS.homesale
  const dateinherit = DEV_SEEDS.dateinherit
  /** The dev seeds are unsaved drafts: their balances are as of their first year (U1's record), 2026. */
  const B = dip.startCalendarYear
  const leaveOut = (itemId: string): WhatIfLeverV6 => ({ kind: 'one-time-inflow', itemId, op: 'leave-out' })
  const move = (itemId: string, year: number): WhatIfLeverV6 => ({ kind: 'one-time-inflow', itemId, op: 'move', year })
  const gift = (id: string, year: number): OneTimeGift => ({ id, kind: 'gift', name: `Gift ${id}`, year, amountReal: 50_000 })
  const sale = (id: string, name: string, year: number, over: Partial<OneTimeHomeSale> = {}): OneTimeHomeSale => ({
    id,
    kind: 'homeSale',
    name,
    year,
    amountReal: 200_000,
    soldForReal: 600_000,
    paidDollars: 250_000,
    mainHome: false,
    ...over,
  })
  /** `dip`'s household (the date route, every age known) carrying these items. */
  const withItems = (items: readonly OneTimeInflow[]): ScenarioDraft => ({ ...dip, oneTimeInflows: items })
  const refusalOf = (draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear = B): WhatIfRefusal | null => {
    const out = applyBundle(draft, bundle, balancesYear)
    return out.ok ? null : out.refusal
  }

  it('AE2: leaving out `homesale`’s sale builds exactly what Profile’s Delete builds: no sale, no taxed gain, no kept money', () => {
    const copy = applied(homesale, [leaveOut('sale-home')]).draft
    const deleted = deleteOneTime(homesale, 0)
    expect(buildSpineParams(copy)).toEqual(buildSpineParams(deleted))
    expect('oneTimeInflows' in buildSpineParams(copy)!.overlay!, 'no one-time money reaches the engine').toBe(false)
  })

  it('AE9: leaving out a plan’s only item writes no list key, exactly the draft Profile’s Delete writes', () => {
    const copy = applied(dateinherit, [leaveOut('gift-estate')]).draft
    expect('oneTimeInflows' in copy).toBe(false)
    expect(copy).toEqual(deleteOneTime(dateinherit, 0))
    // One of two: the other stays where it was.
    const two = withItems([gift('g-a', B + 4), gift('g-b', B + 6)])
    expect(applied(two, [leaveOut('g-a')]).draft.oneTimeInflows).toEqual([two.oneTimeInflows![1]])
  })

  it('AE3: moving `dateinherit`’s gift to 2034 builds exactly what the plan builds with the year set to 2034 by hand, on every stop the date search tests', () => {
    const year = B + 8
    const copy = applied(dateinherit, [move('gift-estate', year)]).draft
    const item = dateinherit.oneTimeInflows![0]!
    const byHand: ScenarioDraft = { ...dateinherit, oneTimeInflows: [{ ...item, year }] }
    expect(buildDateInput(copy)).toEqual(buildDateInput(byHand))
    expect(buildDateInput(copy)!.params.overlay!.oneTimeInflows).toEqual([{ year, cashReal: 250_000 }])
    // A new item in a new list, same id and place; the plan's item untouched.
    expect(copy.oneTimeInflows![0]).not.toBe(item)
    expect(copy.oneTimeInflows![0]!.id).toBe('gift-estate')
    expect(item.year).toBe(B + 4)
  })

  it('AE4: balances as of 2026 and a gift dated 2030: a move to 2026 is refused as in the balances, to 2027 runs, to 2025 is outside the plan’s years', () => {
    const plan = withItems([gift('g-a', B + 4)])
    expect(refusalOf(plan, [move('g-a', B)])).toEqual({ kind: 'one-time-year-in-balances', itemId: 'g-a', name: 'Gift g-a', year: B, balancesYear: B })
    expect(applied(plan, [move('g-a', B + 1)]).draft.oneTimeInflows![0]!.year).toBe(B + 1)
    expect(refusalOf(plan, [move('g-a', B - 1)])).toEqual({
      kind: 'one-time-year-outside',
      itemId: 'g-a',
      name: 'Gift g-a',
      itemKind: 'gift',
      itemYear: B + 4,
      year: B - 1,
      firstYear: B + 1,
      lastYear: oneTimeYearRange(plan).last,
    })
    // Past the plan's last year too.
    const last = oneTimeYearRange(plan).last!
    expect(refusalOf(plan, [move('g-a', last + 1)])).toMatchObject({ kind: 'one-time-year-outside', year: last + 1, firstYear: B + 1, lastYear: last })
    expect(applied(plan, [move('g-a', last)]).draft.oneTimeInflows![0]!.year).toBe(last)
  })

  it('AE5: the same kept move to 2027 runs while the balances are as of 2026 and is refused by name once they are as of 2028', () => {
    const plan = withItems([gift('g-a', B + 4)])
    expect(refusalOf(plan, [move('g-a', B + 1)], B)).toBeNull()
    expect(refusalOf(plan, [move('g-a', B + 1)], B + 2)).toEqual({
      kind: 'one-time-year-in-balances',
      itemId: 'g-a',
      name: 'Gift g-a',
      year: B + 1,
      balancesYear: B + 2,
    })
  })

  it('AE6: a lever on an id no item holds is refused as gone, a leave-out and a move alike', () => {
    for (const lever of [leaveOut('g-deleted'), move('g-deleted', B + 3)]) {
      expect(refusalOf(withItems([gift('g-a', B + 4)]), [lever])).toEqual({ kind: 'one-time-gone', itemId: 'g-deleted' })
      expect(refusalOf(dip, [lever]), 'a plan with no list at all').toEqual({ kind: 'one-time-gone', itemId: 'g-deleted' })
    }
  })

  it('AE7: a closed sale is refused as closed; open sales dated in the balances’ year, keeping money or $0, are refused as unsettled, a leave-out and a move alike', () => {
    const closed = sale('s-closed', 'The beach condo', B - 1, { amountReal: 0, closed: true })
    const keeps = sale('s-keeps', 'Selling the house', B)
    const keepsNone = sale('s-none', 'The cabin', B, { amountReal: 0 })
    const plan = withItems([closed, keeps, keepsNone])
    for (const lever of [leaveOut('s-closed'), move('s-closed', B + 3)]) {
      expect(refusalOf(plan, [lever])).toEqual({ kind: 'one-time-sale-closed', itemId: 's-closed', name: 'The beach condo' })
    }
    for (const item of [keeps, keepsNone]) {
      for (const lever of [leaveOut(item.id), move(item.id, B + 3)]) {
        expect(refusalOf(plan, [lever]), `${item.id} ${lever.kind}`).toEqual({
          kind: 'one-time-unsettled',
          itemId: item.id,
          name: item.name,
          itemKind: 'homeSale',
          year: B,
          balancesYear: B,
        })
      }
    }
    // A sale dated before the balances' year is in question too (R17 asks it), and one after is not.
    expect(refusalOf(withItems([sale('s-old', 'Old', B - 1)]), [leaveOut('s-old')], B)).toMatchObject({ kind: 'one-time-unsettled' })
    expect(refusalOf(withItems([sale('s-new', 'New', B + 1)]), [leaveOut('s-new')], B)).toBeNull()
  })

  it('AE12: a gift dated in the balances’ year may be left out, never moved (refused as unsettled, its kind a gift)', () => {
    const plan = withItems([gift('g-now', B)])
    expect(applied(plan, [leaveOut('g-now')]).draft.oneTimeInflows).toBeUndefined()
    expect(refusalOf(plan, [move('g-now', B + 4)])).toEqual({
      kind: 'one-time-unsettled',
      itemId: 'g-now',
      name: 'Gift g-now',
      itemKind: 'gift',
      year: B,
      balancesYear: B,
    })
  })

  it('AE11: `homesale`’s 2030 sale moves only later: 2028 is refused as earlier, 2030 is no change (the plan’s own draft), 2031 runs; a kept move to 2031 after the plan’s sale is re-dated there is no change, never refused', () => {
    const saleYear = homesale.oneTimeInflows![0]!.year
    expect(refusalOf(homesale, [move('sale-home', saleYear - 2)])).toEqual({
      kind: 'one-time-sale-earlier',
      itemId: 'sale-home',
      name: 'Selling the house',
      year: saleYear - 2,
      saleYear,
    })
    expect(applied(homesale, [move('sale-home', saleYear)]).draft).toBe(homesale)
    expect(applied(homesale, [move('sale-home', saleYear + 1)]).draft.oneTimeInflows![0]!.year).toBe(saleYear + 1)
    const reDated: ScenarioDraft = { ...homesale, oneTimeInflows: [{ ...homesale.oneTimeInflows![0]!, year: saleYear + 1 }] }
    expect(applied(reDated, [move('sale-home', saleYear + 1)]).draft).toBe(reDated)
    // Past the plan's last year: outside, its first year the one after the sale's own.
    const last = oneTimeYearRange(homesale).last!
    expect(refusalOf(homesale, [move('sale-home', last + 1)])).toEqual({
      kind: 'one-time-year-outside',
      itemId: 'sale-home',
      name: 'Selling the house',
      itemKind: 'homeSale',
      itemYear: saleYear,
      year: last + 1,
      firstYear: saleYear + 1,
      lastYear: last,
    })
  })

  it('AE8: two main-home sales freeze each other, in either order within a bundle and beside an unrelated gift lever; a main-home sale beside one not answered as the main home keeps every choice', () => {
    const a = sale('s-a', 'Selling the house', B + 4, { mainHome: true })
    const b = sale('s-b', 'Selling the cabin', B + 6, { mainHome: true })
    const plan = withItems([a, b, gift('g-a', B + 5)])
    const both = new Set([a.name, b.name])
    const namesOf = (r: WhatIfRefusal | null): Set<string> => {
      if (r?.kind !== 'one-time-main-homes') throw new Error(`[test setup] expected main-homes, got ${JSON.stringify(r)}`)
      return new Set([r.name, r.otherName])
    }
    const bundles: (readonly WhatIfLeverV6[])[] = [
      [leaveOut('s-a')],
      [move('s-a', B + 9)],
      [leaveOut('s-b')],
      [move('s-b', B + 9)],
      [leaveOut('g-a'), leaveOut('s-a')],
      [leaveOut('s-a'), leaveOut('g-a')],
      [leaveOut('s-a'), move('s-b', B + 9)],
      [move('s-b', B + 9), leaveOut('s-a')],
    ]
    for (const bundle of bundles) expect(namesOf(refusalOf(plan, bundle)), JSON.stringify(bundle)).toEqual(both)
    const mixed = withItems([a, sale('s-c', 'Selling the rental', B + 6)])
    for (const bundle of [[leaveOut('s-a')], [move('s-a', B + 9)], [leaveOut('s-c')], [move('s-c', B + 9)]]) {
      expect(refusalOf(mixed, bundle), JSON.stringify(bundle)).toBeNull()
    }
  })

  it('two one-time levers on one item are refused as one target twice; levers on two items both apply', () => {
    const plan = withItems([gift('g-a', B + 4), gift('g-b', B + 6)])
    expect(refusalOf(plan, [leaveOut('g-a'), move('g-a', B + 7)])).toEqual({ kind: 'duplicate-target', lever: 'one-time-inflow', target: 'item:g-a' })
    const copy = applied(plan, [leaveOut('g-a'), move('g-b', B + 7)]).draft
    expect(copy.oneTimeInflows).toEqual([{ ...plan.oneTimeInflows![1]!, year: B + 7 }])
    expect(movedKeys(plan, copy)).toEqual(['oneTimeInflows'])
  })
})

// Gap 6's KTD12 (the plan's U7): a Roth plan that fills to a line is refused by name, after every lever, where no year of
// its window has its line in the copy's own run (read on the copy's built params, `lineYearsInRun`). `healthline` is
// `health` filling to the marketplace limit from 2026 for eight years; its limit years are 2026 to 2031.
describe('a line plan whose window has no year of its line is refused by name (gap 6, KTD12)', () => {
  const healthline = DEV_SEEDS.healthline
  const limitPlan = (startYearOffset: number, years: number): WhatIfLeverV6 => ({
    kind: 'roth',
    conversion: { kind: 'plan', plan: { line: 'marketplace-limit', startYearOffset, years } },
  })

  it('the enhanced subsidy rules beside a marketplace-limit plan: the limit is in no year, so the bundle is refused', () => {
    expect(applyBundle(healthline, [{ kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'roth-line-absent', line: 'marketplace-limit', firstYear: 2026, lastYear: 2033 },
    })
  })

  it('a window moved past Sam’s 65th is refused; a window reaching one limit year runs', () => {
    expect(applyBundle(DEV_SEEDS.health, [limitPlan(6, 2)], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'roth-line-absent', line: 'marketplace-limit', firstYear: 2032, lastYear: 2033 },
    })
    expect(applyBundle(DEV_SEEDS.health, [limitPlan(5, 3)], BALANCES_YEAR).ok).toBe(true)
  })

  it('the plan’s own absent line is the plan’s state, not this bundle’s: a lever that leaves it so runs, an empty bundle is the plan', () => {
    const enhanced: ScenarioDraft = { ...healthline, enhancedSubsidies: true }
    expect(applyBundle(enhanced, [], BALANCES_YEAR)).toEqual({ ok: true, draft: enhanced })
    expect(applyBundle(enhanced, [{ kind: 'withdrawal-order', policy: 'taxable-first' }], BALANCES_YEAR).ok).toBe(true)
    // The same plan chosen again in the bundle is this bundle's choice: refused.
    expect(applyBundle(enhanced, [limitPlan(0, 8)], BALANCES_YEAR).ok).toBe(false)
  })

  it('of several stretches, one with no year of its line is refused by its own years; one the plan already holds unchanged is not this bundle’s choice', () => {
    const amount = { annualAmountReal: 9_000, startYearOffset: 0, years: 2 }
    const gone = { line: 'marketplace-limit' as const, startYearOffset: 6, years: 2 }
    const lever = (first: typeof amount): WhatIfLeverV6 => ({ kind: 'roth', conversion: { kind: 'plan', plan: { stretches: [first, gone] } } })
    expect(applyBundle(DEV_SEEDS.health, [lever(amount)], BALANCES_YEAR)).toEqual({
      ok: false,
      refusal: { kind: 'roth-line-absent', line: 'marketplace-limit', firstYear: 2032, lastYear: 2033 },
    })
    const holds: ScenarioDraft = { ...DEV_SEEDS.health, rothConversion: { stretches: [amount, gone] } }
    expect(applyBundle(holds, [lever({ ...amount, annualAmountReal: 12_000 })], BALANCES_YEAR).ok).toBe(true)
  })

  it('an amount plan and a bracket top are never refused: a top is in every year', () => {
    expect(applyBundle(DEV_SEEDS.health, [{ kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR).ok).toBe(true)
    const top: WhatIfLeverV6 = { kind: 'roth', conversion: { kind: 'plan', plan: { line: 'bracket-22', startYearOffset: 40, years: 3 } } }
    expect(applyBundle(DEV_SEEDS.health, [top, { kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR).ok).toBe(true)
  })

  it('on the date route the check reads the run at the stop lever’s offset, else the one it is handed; with neither (no crowned run) nothing is refused', () => {
    // `dip`: both 57 and working, so the marketplace prices only the years after work stops, until 65 (2034).
    const dip = DEV_SEEDS.dip
    const first2 = limitPlan(0, 2) // 2026 and 2027
    const refused = { ok: false, refusal: { kind: 'roth-line-absent', line: 'marketplace-limit', firstYear: 2026, lastYear: 2027 } }
    expect(applyBundle(dip, [{ kind: 'stop-year', calendarYear: 2029 }, first2], BALANCES_YEAR), 'still working in 2026 and 2027').toEqual(refused)
    expect(applyBundle(dip, [{ kind: 'stop-year', calendarYear: 2026 }, first2], BALANCES_YEAR).ok, 'stopped: both years on the marketplace').toBe(true)
    expect(applyBundle(dip, [first2], BALANCES_YEAR, 3), 'the crowned offset handed in').toEqual(refused)
    expect(applyBundle(dip, [first2], BALANCES_YEAR).ok, 'no offset: nothing to read').toBe(true)
  })
})

describe('applyBundle never writes the plan’s draft', () => {
  it('both one-time ops on a deep-frozen plan', () => {
    const plan = frozen(structuredClone({ ...dip, oneTimeInflows: [
      { id: 'g-a', kind: 'gift', name: 'A', year: dip.startCalendarYear + 4, amountReal: 10_000 },
      { id: 'g-b', kind: 'gift', name: 'B', year: dip.startCalendarYear + 6, amountReal: 20_000 },
    ] } as ScenarioDraft))
    const before = canonicalIdentityToken(plan)
    for (const bundle of [
      [{ kind: 'one-time-inflow', itemId: 'g-a', op: 'leave-out' }],
      [{ kind: 'one-time-inflow', itemId: 'g-b', op: 'move', year: dip.startCalendarYear + 9 }],
    ] as const) {
      expect(applyBundle(plan, bundle, BALANCES_YEAR).ok).toBe(true)
      expect(canonicalIdentityToken(plan)).toBe(before)
    }
  })

  it('every lever kind on a deep-frozen plan', () => {
    const plan = frozen(structuredClone(dip))
    const before = canonicalIdentityToken(plan)
    const out = applyBundle(plan, [
      { kind: 'stop-year', calendarYear: plan.startCalendarYear + 4 },
      { kind: 'spending', op: 'replace', line: line({ id: 'line-food', annualAmountReal: 12_000 }) },
      { kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 6_000 },
      { kind: 'mix', stockPct: 50, bondPct: 50, cashPct: 0 },
      { kind: 'roth', conversion: { kind: 'none' } },
      { kind: 'withdrawal-order', policy: 'pre-tax-first' },
      { kind: 'claim-age', personIndex: 0, claimAge: 66 },
      { kind: 'aca-subsidy', enhanced: true },
      { kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } },
    ], BALANCES_YEAR)
    expect(out.ok).toBe(true)
    expect(canonicalIdentityToken(plan)).toBe(before)
    // The none's strip on a plan that holds a style.
    const styled = frozen(structuredClone({ ...dip, spendingStyle: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } as ScenarioDraft))
    const styledBefore = canonicalIdentityToken(styled)
    expect(applyBundle(styled, [{ kind: 'spending-style', choice: { kind: 'none' } }], BALANCES_YEAR).ok).toBe(true)
    expect(canonicalIdentityToken(styled)).toBe(styledBefore)
  })
})

describe('the front-room sheets’ writers moved byte-identical (U14: one set of writers)', () => {
  // The expressions `src/ui/editorSheets.tsx` held inline before the move, verbatim.
  const old = {
    budgetApply: (d: ScenarioDraft, items: readonly BudgetLineItem[]) => ({ ...d, ...commitBudgetPatch(items, d.health.oopMedicalAnnual) }),
    budgetEscape: (d: ScenarioDraft) => ({ ...d, budget: undefined }),
    sequencing: (d: ScenarioDraft, policy: DrawdownPolicy, order: readonly DrawdownOrderKey[] | undefined) => {
      const { drawdownOrder: _order, ...rest } = d
      return { ...rest, drawdownPolicy: policy, ...(order !== undefined ? { drawdownOrder: order } : {}) }
    },
    rothApply: (d: ScenarioDraft, plan: RothConversionPlan) => ({ ...d, rothConversion: plan }),
    rothRemove: (d: ScenarioDraft) => {
      const { rothConversion: _plan, ...rest } = d
      return rest
    },
    regime: (d: ScenarioDraft, enhanced: boolean) => {
      const { enhancedSubsidies: _regime, ...rest } = d
      return enhanced ? { ...rest, enhancedSubsidies: true } : rest
    },
  }
  /** Same values AND the same key order (a JSON write keeps insertion order). */
  const same = (a: object, b: object) => {
    expect(a).toStrictEqual(b)
    expect(Object.keys(a)).toEqual(Object.keys(b))
  }
  const drafts: readonly ScenarioDraft[] = [dip, date, DEV_SEEDS.order, DEV_SEEDS.retired, { ...dip, enhancedSubsidies: true }]

  it('each writer equals the expression it replaced, on drafts with and without each key', () => {
    const items = [line({ id: 'a' }), line({ id: 'b', category: 'travel', tier: 'discretionary', annualAmountReal: 3_000 })]
    const plan: RothConversionPlan = { annualAmountReal: 15_000, startYearOffset: 0, years: 5 }
    for (const d of drafts) {
      same(withBudgetItems(d, items), old.budgetApply(d, items))
      same(withoutBudget(d), old.budgetEscape(d))
      same(withDrawdownPolicy(d, 'custom', ['taxable', 'roth', 'pretax']), old.sequencing(d, 'custom', ['taxable', 'roth', 'pretax']))
      same(withDrawdownPolicy(d, 'proportional', undefined), old.sequencing(d, 'proportional', undefined))
      same(withRothConversion(d, plan), old.rothApply(d, plan))
      same(withRothConversion(d, undefined), old.rothRemove(d))
      same(withEnhancedSubsidies(d, true), old.regime(d, true))
      same(withEnhancedSubsidies(d, false), old.regime(d, false))
    }
  })
})
