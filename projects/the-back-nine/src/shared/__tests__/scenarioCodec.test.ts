/**
 * scenarioCodec.ts — the restore semantic-validation battery (strategic-review P2:
 * GCM-valid ≠ semantically valid; the decoded plaintext is UNTRUSTED until its shape
 * is proven).
 *
 * The codec proves SHAPE (types, enums, finiteness-first per insight 010, the
 * schemaVersion ladder); the engine's R19 `validateParams` proves SEMANTICS — a
 * decoded scenario still passes the R19 gate before any answer renders, so the codec
 * never re-implements (and can never drift from) the engine's domain rules.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { dateVintageStamp } from '@engine/constants'
import { healthcareVintageStamp } from '@engine/constants/health'
import { stateTaxVintageStamp } from '@engine/constants/stateTax'
import { taxVintageStamp } from '@engine/constants/tax'
import { ENGINE_MAX_DOLLAR, ENGINE_MAX_INFLATION_RATE, ENGINE_MIN_INFLATION_RATE } from '@engine/simulate'
import { PLAN_NOTES_MAX } from '@shared/nameBounds'

import {
  ACCOUNT_KINDS,
  BUDGET_CATEGORIES,
  BUDGET_TIERS,
  COLA_MODES,
  CONVERSION_LINES,
  CURRENT_SCHEMA_VERSION,
  OWN_RATE_FIELD_BOUNDS,
  DRAWDOWN_ORDER_KEYS,
  DRAWDOWN_POLICIES,
  FILING_STATUSES,
  INCOME_TYPES,
  LIFE_POLICY_ENDS,
  LONG_TERM_CARE_ENTRY_KINDS,
  SPENDING_STARTS,
  PRE_MEDICARE_COVER_KINDS,
  MEDICARE_EXTRAS_KINDS,
  RECOMMENDATION_GOALS,
  SAVED_RECOMMENDATION_GRADES,
  SEXES,
  SPEND_ENTRY_PERIODS,
  STATE_ROSTER,
  TICKER_CLASSIFICATION_CHOICES,
  WORK_STATUSES,
  WORKING_YEAR_COST_KINDS,
  WORKING_YEAR_LEFT_OVER_KINDS,
  WORKING_YEAR_STATE_TAX_READINGS,
  NEVER_DEPLETED,
  SAVED_AT_EPOCH_DAY_MAX,
  SAVED_AT_EPOCH_DAY_MIN,
  SCENARIO_V3_FIELDS,
  ROTH_CONVERSION_CHOICE_KINDS,
  SALE_SIDES,
  SET_WITHDRAWAL_POTS,
  PASSED_CARDS,
  SET_WITHDRAWALS_CHOICE_KINDS,
  WHAT_IF_LEVER_KINDS,
  WHAT_IF_SPENDING_OPS,
  WHAT_IF_LATER_STOP_KINDS,
  RETIRED_INCOME_LEFT_KINDS,
  WHAT_IF_STOCK_FALLS,
  WHAT_IF_ONE_TIME_OPS,
  INHERITED_ASKED_FIGURE_KINDS,
  INHERITED_LEFT_TO,
  INHERITED_PACE_KINDS,
  ONE_TIME_INFLOW_KINDS,
  LOAN_OWNERS,
  SPENDING_STYLE_KINDS,
  SPENDING_STYLE_CHOICE_KINDS,
  type EnteredAccount,
  type LaterStop,
  type MixPath,
  type LoanRecord,
  type RothConversionLinePlan,
  type RothConversionPlan,
  type SavedRecommendationV3,
  type SpendingStyleV15,
  type Scenario,
  type ScenarioV2,
  type CurrentScenario,
  type WhatIfLeverV6,
  type WorkingYearCostV3,
  type WorkingYearLeftOverV5,
  type YieldFormV12,
} from '../model'
import { decodeScenario, encodeScenario, MAX_REAL_DOLLAR } from '../scenarioCodec'
import { parsePercent } from '@intake/moneyFormat'

type Obj = Record<string, unknown>

const V1: Scenario = {
  schemaVersion: 1,
  initialPortfolio: 1_200_000,
  annualSpendingReal: 60_000,
  stockWeight: 0.6,
  people: [
    {
      sex: 'male',
      currentAge: 51,
      retirementAge: 58,
      earnedIncomeReal: 120_000,
      socialSecurityReal: 28_000,
      socialSecurityClaimAge: 67,
    },
    {
      sex: 'female',
      currentAge: 49,
      retirementAge: 56,
      earnedIncomeReal: 90_000,
      socialSecurityReal: 24_000,
      socialSecurityClaimAge: 67,
    },
  ],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'taxable-first',
  seed: 0x1234abcd,
}

const V2: ScenarioV2 = {
  ...V1,
  schemaVersion: 2,
  accounts: [
    {
      birthYear: 1975,
      taxable: 300_000,
      taxableBasis: 220_000,
      pretax: 500_000,
      roth: 100_000,
      hsa: 40_000,
      // Arbitrary stream values on purpose — the copyGuard forbids re-typing the
      // REAL dated limits (they live only in @engine/constants); shape is what's tested.
      contributions: { pretax: [12_345, 12_345], employerMatch: [6_789, 6_789], hsa: [1_234] },
    },
    { birthYear: 1977, taxable: 100_000, taxableBasis: 80_000, pretax: 180_000, roth: 20_000 },
  ],
  filing: 'mfj',
  startCalendarYear: 2026,
  taxVintage: 'OBBBA-2025',
  appDefaultVersion: 'defaults-2026-06',
}

// The current shape — the v3 field set (U8), labeled with the current version (the schema-v4 bump; this
// fixture was named `V3` before it). It exercises the live pia/birthYear person, entered accounts,
// BOTH discriminated unions (ticker classification + the income-stream tax treatment), every income
// `type` arm, the fixed-pct colaPct, and the optional health fields. Hand-authored (not engine-derived).
// A version-3 or version-4 twin is this fixture relabeled (`asVersion`), never a typed literal: 3 and 4 are
// in no type. It carries NO left-over answer, on purpose (build 2's KTD6): every relabeled twin, the
// literal-4 pin and the fixed-point loop would otherwise record a plan labeled 3 or 4 carrying the
// version-5 answer as green. The answer rides its own fixture, `WITH_LEFT_OVER`, used only at the
// current label (and at 3 and 4 only to prove the refusal).
const CURRENT: CurrentScenario = {
  schemaVersion: CURRENT_SCHEMA_VERSION,
  people: [
    { sex: 'male', currentAge: 62, birthYear: 1964, retirementAge: 65, earnedIncomeReal: 0, pia: 36_000, socialSecurityClaimAge: 67, name: 'Pat', workStatus: 'retired' },
    // A still-working person carries NO retirementAge (Option B, council 2026-06-30 — the swept date
    // is the answer, never an input). The biconditional is exercised below.
    { sex: 'female', currentAge: 60, birthYear: 1966, earnedIncomeReal: 80_000, pia: 28_000, socialSecurityClaimAge: 67, name: 'Sam', workStatus: 'working' },
  ],
  enteredAccounts: [
    { ownerIndex: 0, kind: 'brokerage', manualBlend: { kind: 'exact', stockPct: 60, bondPct: 35, cashPct: 5 }, valueToday: 400_000, basis: 250_000 },
    { ownerIndex: 1, kind: '401k', ticker: 'VFIAX', valueToday: 500_000, annualContribution: 23_000, employerMatchAnnual: 9_000 },
    { ownerIndex: 1, kind: 'hsa', manualBlend: { kind: 'simple', choice: 'stocks' }, valueToday: 40_000, hsaEmployerAnnual: 1_000 },
  ],
  tickerClassifications: {
    VFIAX: { kind: 'simple', choice: 'stocks' },
    BIICX: { kind: 'exact', stockPct: 0, bondPct: 100, cashPct: 0 },
  },
  health: {
    enrolledPremiumMonthlyToday: 1_200,
    slcspMonthlyToday: 1_100,
    oopMedicalAnnual: 6_000,
    irmaaMagiSeed: [180_000, 190_000],
    workingYearInvestmentByPerson: [0, 95_000],
  },
  annualSpendingReal: 90_000,
  spendEntryPeriod: 'year',
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  filing: 'mfj',
  startCalendarYear: 2026,
  taxVintage: 'OBBBA-2025',
  appDefaultVersion: 'defaults-2026-06',
  seed: 0x0badf00d,
  incomeStreams: [
    { ownerIndex: 0, annualRealToday: 24_000, startAge: 65, colaMode: 'fixed-pct', colaPct: 0.02, survivorPct: 0.5, type: 'pension', taxableFraction: 1 },
    { ownerIndex: 1, annualRealToday: 12_000, startAge: 60, colaMode: 'real-flat', survivorPct: 0, type: 'alimony', executedAfter2018: false, modifiedAdoptsPost2018Rules: false },
    { ownerIndex: 0, annualRealToday: 18_000, startAge: 70, endAge: 90, colaMode: 'nominal-flat', survivorPct: 1, type: 'annuity', qualified: false, exclusionFraction: 0.3 },
    { ownerIndex: 1, annualRealToday: 10_000, startAge: 67, colaMode: 'real-flat', survivorPct: 1, type: 'annuity', qualified: true },
  ],
}

/** Build 2's left-over answer at its "saved" reply — the plan the version-5 bump exists for. Used only at
 *  the current label, except where a test proves a lower label carrying it is refused. `CURRENT` holds no
 *  W, so this is also the "accepted on a plan without W" case (R2). */
const LEFT_OVER_SAVED: WorkingYearLeftOverV5 = { kind: 'saved', quotedReal: 16_985 }
const WITH_LEFT_OVER: CurrentScenario = { ...CURRENT, workingYearLeftOver: LEFT_OVER_SAVED }

/** Every version-6 lever kind in one bundle (the workbench plan's U9), each spending op among them, every target
 *  distinct. Made up, like every fixture here. */
const EVERY_LEVER: readonly WhatIfLeverV6[] = [
  { kind: 'stop-year', calendarYear: 2031 },
  { kind: 'spending', op: 'replace', line: { id: 'line-home', category: 'housing', label: 'Home', annualAmountReal: 30_000, tier: 'essentials', startYear: 0 } },
  { kind: 'spending', op: 'remove', lineId: 'line-food' },
  { kind: 'spending', op: 'add', line: { id: 'line-trips', category: 'travel', label: 'Trips', annualAmountReal: 9_000, tier: 'discretionary', startYear: 2, endYear: 6 } },
  { kind: 'deposits', accountId: 'acct-401k', annualContribution: 30_000, employerMatchAnnual: 10_000 },
  { kind: 'deposits', accountId: 'acct-hsa', annualContribution: 2_000, hsaEmployerAnnual: 500 },
  { kind: 'mix', stockPct: 50, bondPct: 40, cashPct: 10 },
  { kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 25_000, startYearOffset: 1, years: 4 } } },
  { kind: 'withdrawal-order', policy: 'custom', drawdownOrder: ['roth', 'taxable', 'pretax'] },
  { kind: 'claim-age', personIndex: 0, claimAge: 70 },
  { kind: 'claim-age', personIndex: 1, claimAge: 68 },
  { kind: 'aca-subsidy', enhanced: false },
]

/** The version-6 shapes on one plan: an id on every account and line, and the kept what-ifs — every lever kind, the
 *  one-figure total with the other arms of the choice-shaped kinds, and an empty bundle. Used at labels below 6 only to
 *  prove the refusal (as `WITH_LEFT_OVER` is at 3 and 4). */
const WITH_V6: CurrentScenario = {
  ...CURRENT,
  enteredAccounts: [
    { id: 'acct-brokerage', ...CURRENT.enteredAccounts[0]! },
    { id: 'acct-401k', ...CURRENT.enteredAccounts[1]! },
    { id: 'acct-hsa', ...CURRENT.enteredAccounts[2]! },
  ],
  budget: [
    { id: 'line-home', category: 'housing', label: 'Home', annualAmountReal: 24_000, tier: 'essentials', startYear: 0 },
    { id: 'line-food', category: 'food', label: '', annualAmountReal: 12_000, tier: 'essentials', startYear: 0, endYear: 19 },
  ],
  keptWhatIfs: [
    { id: 'wi-every', name: 'Every lever', levers: EVERY_LEVER },
    {
      id: 'wi-total',
      name: 'Spend less, convert nothing',
      levers: [
        { kind: 'spending', op: 'total', annualSpendingReal: 80_000 },
        { kind: 'roth', conversion: { kind: 'none' } },
        { kind: 'withdrawal-order', policy: 'bracket-fill' },
        { kind: 'aca-subsidy', enhanced: true },
      ],
    },
    { id: 'wi-empty', name: 'The plan itself', levers: [] },
  ],
}

/** Schema version 7 (U13): an inherited IRA with every fact a custodian-figure year carries, and a kept what-if holding
 *  the pace lever on it. The facts are AE5's (an heir born 1968, an owner born 1945 who died in 2023 on or after the
 *  date: $100,000 on December 31, 2025 over 28.6 is $3,496.50); the codec judges only their shapes. */
const INHERITED_ACCOUNT: EnteredAccount = {
  id: 'acct-inherited',
  ownerIndex: 0,
  kind: 'inherited-ira',
  valueToday: 100_000,
  manualBlend: { kind: 'simple', choice: 'stocks' },
  inherited: {
    ownerBirthYear: 1945,
    ownerDeathYear: 2023,
    askedYear: 2026,
    askedFigure: { kind: 'custodian', figure: 3_496.5, decemberBalance: 100_000 },
    takenInAskedYear: 0,
    earlierWithdrawals: [],
    leftTo: 'other-member',
    pace: { kind: 'law-minimum' },
  },
}
const WITH_V7: CurrentScenario = {
  ...WITH_V6,
  enteredAccounts: [...WITH_V6.enteredAccounts, INHERITED_ACCOUNT],
  keptWhatIfs: [
    ...WITH_V6.keptWhatIfs!,
    { id: 'wi-pace', name: 'Even to 2030', levers: [{ kind: 'inherited-pace', accountId: 'acct-inherited', pace: { kind: 'even-to-year', lastYear: 2030 } }] },
  ],
}

/** Schema version 8 (gap 4's U2): a car repeating every five years and a fixed-dollar line on the plan, and a kept what-if
 *  whose added line repeats and rises at its own rate and whose replacing line keeps the plan line's fixed rate. Made up;
 *  the codec judges only the shapes. */
const FIXED_LINE = { id: 'line-loan', category: 'housing', label: 'Mortgage', annualAmountReal: 21_584, tier: 'essentials', startYear: 0, endYear: 12, growthRate: 0 } as const
const WITH_V8: CurrentScenario = {
  ...WITH_V7,
  budget: [
    ...WITH_V7.budget!,
    { id: 'line-car', category: 'transportation', label: 'A new car', annualAmountReal: 40_000, tier: 'essentials', startYear: 3, everyYears: 5 },
    FIXED_LINE,
  ],
  keptWhatIfs: [
    ...WITH_V7.keptWhatIfs!,
    {
      id: 'wi-lines',
      name: 'A boat, a bigger payment',
      levers: [
        { kind: 'spending', op: 'add', line: { id: 'line-boat', category: 'travel', label: 'A boat', annualAmountReal: 15_000, tier: 'discretionary', startYear: 1, everyYears: 10, growthRate: 0.04 } },
        { kind: 'spending', op: 'replace', line: { ...FIXED_LINE, annualAmountReal: 24_000 } },
      ],
    },
  ],
}

/** Schema version 9 (gap 5's U1): an inheritance that is Sam's alone and would not come to Pat if Sam died first, and a
 *  gift that is both people's. Made up; the codec judges only the shapes. */
const WITH_V9: CurrentScenario = {
  ...WITH_V8,
  oneTimeInflows: [
    { id: 'oti-estate', kind: 'gift', name: 'Mom’s estate', year: 2031, amountReal: 200_000, heirIndex: 1, leftTo: 'someone-else' },
    { id: 'oti-gift', kind: 'gift', name: 'A gift from Aunt Jo', year: 2028, amountReal: 25_000 },
  ],
}

/** Schema version 10 (gap 5's U7): version 9's two gifts, then a main-home sale still to come ([2]) and a sale of a home
 *  that was not the main home, closed by the save, so it keeps $0 ([3]). Made up; the codec judges only the shapes. */
const WITH_V10: CurrentScenario = {
  ...WITH_V9,
  oneTimeInflows: [
    ...WITH_V9.oneTimeInflows!,
    { id: 'oti-house', kind: 'homeSale', name: 'Selling the house', year: 2034, amountReal: 300_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true },
    { id: 'oti-condo', kind: 'homeSale', name: 'The beach condo', year: 2026, amountReal: 0, soldForReal: 400_000, paidDollars: 150_000, mainHome: false, closed: true },
  ],
}

/** Schema version 11 (the one-time what-if build's U3): version 10's plan, and a kept what-if that leaves the gift out
 *  and moves the main-home sale, each op once ([5]). Made up; the codec judges only the shapes. */
const WITH_V11: CurrentScenario = {
  ...WITH_V10,
  keptWhatIfs: [
    ...WITH_V10.keptWhatIfs!,
    {
      id: 'wi-one-time',
      name: 'No gift, sell later',
      levers: [
        { kind: 'one-time-inflow', itemId: 'oti-gift', op: 'leave-out' },
        { kind: 'one-time-inflow', itemId: 'oti-house', op: 'move', year: 2036 },
      ],
    },
  ],
}

/** Schema version 12 (the yearly yield build's U3, KTD5): one tax year's 1099 figures on the brokerage account, AE4's
 *  forms with $400 in box 3. Made up; the codec judges only the shapes. */
const YIELD_FORM: YieldFormV12 = {
  taxYear: 2025,
  ordinaryDividends: 6_000,
  qualifiedDividends: 5_000,
  capitalGainDistributions: 1_000,
  interest: 2_000,
  treasuryInterest: 400,
  taxFreeInterest: 1_500,
  decemberBalance: 400_000,
}
const WITH_V12: CurrentScenario = {
  ...WITH_V11,
  enteredAccounts: WITH_V11.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: YIELD_FORM } : a)),
}

/** Schema version 13 (gap 6's U4, KTD2): a line plan in each of the Roth plan's three homes, each a different kind of
 *  line — the plan's own (the marketplace limit), the saved recommendation's (the 22% top) and a kept what-if's Roth
 *  lever ([6], Medicare line 2). Made up; the codec judges only the shapes. */
const LINE_PLAN: RothConversionLinePlan = { line: 'marketplace-limit', startYearOffset: 0, years: 6 }
const RECORD_LINE_PLAN: RothConversionLinePlan = { line: 'bracket-22', startYearOffset: 1, years: 5 }
const KEPT_LINE_PLAN: RothConversionLinePlan = { line: 'medicare-2', startYearOffset: 2, years: 4 }
const WITH_V13: CurrentScenario = {
  ...WITH_V12,
  rothConversion: LINE_PLAN,
  savedRecommendation: recordWith({ kind: 'plan', plan: RECORD_LINE_PLAN }),
  keptWhatIfs: [
    ...WITH_V12.keptWhatIfs!,
    { id: 'wi-line', name: 'Fill to Medicare line 2', levers: [{ kind: 'roth', conversion: { kind: 'plan', plan: KEPT_LINE_PLAN } }] },
  ],
}

/** Schema version 14 (gap 4's U14, KTD7): two loans, a joint mortgage read in January with an early payoff year and the
 *  second person's car loan read in July at 0%. Made up; the codec judges only the shapes. */
const MORTGAGE: LoanRecord = {
  id: 'loan-mortgage',
  name: 'Mortgage',
  owner: 'both',
  balance: 300_000,
  balanceYear: 2026,
  balanceMonth: 1,
  interestRate: 0.06,
  monthlyPayment: 1_798.65,
  payoffYear: 2036,
}
const CAR_LOAN: LoanRecord = {
  id: 'loan-car',
  name: 'Car loan',
  owner: 'second',
  balance: 24_000,
  balanceYear: 2026,
  balanceMonth: 7,
  interestRate: 0,
  monthlyPayment: 500,
}
const WITH_V14: CurrentScenario = { ...WITH_V13, loans: [MORTGAGE, CAR_LOAN] }

/** Schema version 15 (the reacting-spending plan's U5, KTD11): Guardrails on the plan with every setting moved off
 *  RightCapital's defaults and a typed starting rate, a hold figure beside the plan's budget (the codec never refuses it
 *  there), and two kept what-ifs, one trying Floor and Ceiling and one the explicit none. Made up; the codec judges only
 *  the shapes. */
const GUARDRAILS: SpendingStyleV15 = {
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
const FLOOR_CEILING: SpendingStyleV15 = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 }
const WITH_V15: CurrentScenario = {
  ...WITH_V14,
  spendingStyle: GUARDRAILS,
  holdFigureReal: 30_000,
  keptWhatIfs: [
    ...WITH_V14.keptWhatIfs!,
    { id: 'wi-floor-ceiling', name: 'Floor and Ceiling', levers: [{ kind: 'spending-style', choice: { kind: 'rule', rule: FLOOR_CEILING } }] },
    { id: 'wi-keep-pace', name: 'Keep pace', levers: [{ kind: 'spending-style', choice: { kind: 'none' } }, { kind: 'aca-subsidy', enhanced: true }] },
  ],
}

/** Schema version 16 (the separate-stops build's U4): the second person keeps a smaller job for four years after the first
 *  stop, its health plan covering both, and no retirement account is touched before 59½. Made up. */
const LATER_STOP: LaterStop = { personIndex: 1, years: 4, payReal: 20_000, coversBoth: true }
const WITH_V16: CurrentScenario = { ...WITH_V15, laterStop: LATER_STOP, retirementAccountsHeld: true }

/** Schema version 17 (the account build): the first account named by the household and listed line by line (a fund the table
 *  knows, a single stock it doesn't, and cash), in place of its hand-entered mix. Made up. */
const V17_HOLDINGS = [
  { kind: 'fund', ticker: 'VTI', valueToday: 300_000 },
  { kind: 'fund', ticker: 'ZZZQX', valueToday: 60_000 },
  { kind: 'cash', valueToday: 40_000 },
] as const
const withLines = (base: CurrentScenario): CurrentScenario => ({
  ...base,
  enteredAccounts: base.enteredAccounts.map((a, i) => {
    if (i !== 0) return a
    const { manualBlend: _mix, ticker: _ticker, ...rest } = a
    return { ...rest, holdings: V17_HOLDINGS }
  }),
  tickerClassifications: { ...base.tickerClassifications, ZZZQX: { kind: 'simple', choice: 'stocks' } },
})
const named = (base: CurrentScenario): CurrentScenario => ({ ...base, enteredAccounts: base.enteredAccounts.map((a, i) => (i === 0 ? { ...a, name: 'Joint brokerage' } : a)) })
const WITH_V17: CurrentScenario = named(withLines(WITH_V16))
/** Version 18: a fund or stock line's own cost basis (his sit-down, note 8), on the first line. */
const withLineBasis = (base: CurrentScenario): CurrentScenario => ({
  ...base,
  enteredAccounts: base.enteredAccounts.map((a, i) =>
    i === 0 ? { ...a, holdings: V17_HOLDINGS.map((h) => (h.kind === 'fund' && h.ticker === 'VTI' ? { ...h, basis: 180_000 } : h)) } : a,
  ),
})
const WITH_V18: CurrentScenario = withLineBasis(WITH_V17)
/** Version 19: a single stock's fall in a kept what-if (U21), both choices. */
const WITH_V19: CurrentScenario = {
  ...WITH_V18,
  keptWhatIfs: [
    ...WITH_V18.keptWhatIfs!,
    { id: 'wi-stock-half', name: 'Half', levers: [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' }] },
    { id: 'wi-stock-zero', name: 'Zero', levers: [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' }, { kind: 'stock-fall', ticker: 'ZZZQY', to: 'half' }] },
  ],
}
/** Version 20: the first account's deposits shown by the month, and a working year's cost with its health premiums apart
 *  (his sit-down, notes 17 and 19). */
const TWO_PART_W = { kind: 'entered', amountReal: 94_800, entryPeriod: 'month', stateTaxReading: 'unpriced', premiumsReal: 10_800 } as const
const byMonth = (base: CurrentScenario): CurrentScenario => ({ ...base, enteredAccounts: base.enteredAccounts.map((a, i) => (i === 0 ? { ...a, annualContribution: 6_000, depositPeriod: 'month' } : a)) })
const WITH_V20: CurrentScenario = { ...byMonth(WITH_V19), workingYearCost: TWO_PART_W }
/** Version 21: the marketplace prices come from a county (his sit-down's note 26). */
const withArea = (base: CurrentScenario): CurrentScenario => ({ ...base, health: { ...base.health, marketplaceArea: '37119' } })
const WITH_V21: CurrentScenario = withArea(WITH_V20)
/** Version 22: the working year line by line (his sit-down's note 30), in cents by the month, where float dust lives. */
const LISTED_W = {
  ...TWO_PART_W,
  itemized: {
    lines: [
      { category: 'housing', label: 'Home', annualAmountReal: 7_083.33 * 12 - 12_000, amountPeriod: 'month' },
      { category: 'food', label: '', annualAmountReal: 6_000.04 },
    ],
    medicalReal: 5_000,
  },
  amountReal: 7_083.33 * 12 - 12_000 + 6_000.04 + 5_000 + 10_800,
} as const
const withListedCost = (base: CurrentScenario): CurrentScenario => ({ ...base, workingYearCost: LISTED_W })
const WITH_V22: CurrentScenario = withListedCost(WITH_V21)
/** Version 23 (his sit-down's note 37): every income figure shown by the month, and an income with a name of its own. */
const SHOWN_PENSION = { ownerIndex: 0, type: 'pension', annualRealToday: 24_000, startAge: 67, colaMode: 'real-flat', survivorPct: 0.5 } as const
const SHOWN_LATER_STOP = { personIndex: 0, years: 3, payReal: 18_000, coversBoth: true } as const
const WITH_V23: CurrentScenario = {
  ...WITH_V22,
  people: WITH_V22.people.map((p) => ({ ...p, payPeriod: 'month' as const, workInvestPeriod: 'month' as const })),
  incomeStreams: [...WITH_V22.incomeStreams, { ...SHOWN_PENSION, name: 'State pension', amountPeriod: 'month' }],
  laterStop: { ...SHOWN_LATER_STOP, payPeriod: 'month' },
}
const NEW_STREAM = { id: 'income-new', ...SHOWN_PENSION, name: 'Harbor pension', amountPeriod: 'month' } as const
const NEW_ACCOUNT = { id: 'acct-new', ownerIndex: 0, kind: 'brokerage', valueToday: 0, basis: 0, annualContribution: 6_000, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 } } as const
const LEVERS_V24: readonly WhatIfLeverV6[] = [
  { kind: 'later-stop', choice: { kind: 'later', laterStop: { ...SHOWN_LATER_STOP, payPeriod: 'month' } } },
  { kind: 'new-income', stream: NEW_STREAM },
  { kind: 'new-account', account: NEW_ACCOUNT },
]
const KEPT_V24 = { id: 'wi-24', name: 'Works longer', levers: LEVERS_V24 } as const
const WITH_V24: CurrentScenario = {
  ...WITH_V23,
  incomeStreams: [...WITH_V23.incomeStreams, { ...SHOWN_PENSION, id: 'income-applied' }],
  keptWhatIfs: [...WITH_V23.keptWhatIfs!, KEPT_V24, { id: 'wi-together', name: 'Together', levers: [{ kind: 'later-stop', choice: { kind: 'together' } }] }],
}
/** Version 25 (the build menu's Build 1): each person's long-term care cost, one with a cost and one with none. */
const WITH_V25: CurrentScenario = {
  ...WITH_V24,
  longTermCareByPerson: [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }],
}
/** Version 26 (the shifting mix build): the mix the savings move to, by which year, from a start of its own. Made up. */
const MIX_PATH: MixPath = { stockPct: 40, bondPct: 45, cashPct: 15, byYear: 2041, fromYear: 2031 }
const WITH_V26: CurrentScenario = { ...WITH_V25, mixPath: MIX_PATH }
const NEW_LOAN = { id: 'loan-new', name: 'Boat', owner: 'both', balance: 25_000, balanceYear: 2026, balanceMonth: 3, interestRate: 0.06, monthlyPayment: 483.32 } as const
const LEVERS_V27: readonly WhatIfLeverV6[] = [
  { kind: 'loan', loanId: 'loan-mortgage', monthlyPayment: 2_300, payoffYear: 2036 },
  { kind: 'new-loan', loan: NEW_LOAN },
]
const WITH_V27: CurrentScenario = { ...WITH_V26, keptWhatIfs: [...WITH_V26.keptWhatIfs!, { id: 'wi-27', name: 'Loans', levers: LEVERS_V27 }] }
const LATER_LOAN = { ...NEW_LOAN, id: 'loan-later', name: 'Next car', balanceYear: 2030, balanceMonth: 9, startsThen: true } as const
/** Version 28: a loan that starts later, in the plan and as a kept what-if's new loan. */
const WITH_V28: CurrentScenario = {
  ...WITH_V27,
  loans: [...(WITH_V27.loans ?? []), LATER_LOAN],
  keptWhatIfs: [...WITH_V27.keptWhatIfs!, { id: 'wi-28', name: 'A later loan', levers: [{ kind: 'new-loan', loan: { ...LATER_LOAN, id: 'loan-later-kept' } }] }],
}
/** Version 29 (the yearly update): the day each balance was entered, on the first account the balances it replaced, and the
 *  year his typed marketplace prices are for. */
const ENTERED_DAY = 20_810
const PAST_BALANCES = [{ asOf: 20_080, valueToday: 410_000.5 }, { asOf: 20_445, valueToday: 0 }] as const
const WITH_V29: CurrentScenario = {
  ...WITH_V28,
  health: { ...WITH_V28.health, marketplaceQuoteYear: 2025 },
  enteredAccounts: WITH_V28.enteredAccounts.map((a, i) => ({ ...a, balanceAsOf: ENTERED_DAY, ...(i === 0 ? { pastBalances: PAST_BALANCES } : {}) })),
}
/** Version 30 (the spending-by-year build): the purchases, and when Retirement expenses start, on the plan and in a lever. */
const WITH_V30: CurrentScenario = {
  ...WITH_V29,
  purchases: [
    { id: 'purchase-car', name: 'New car', year: 2031, amount: 40_000 },
    { id: 'purchase-trip', name: 'Big trip', year: 2030, amount: 15_000, everyYears: 1, throughYear: 2034, growthRate: 0.03 },
  ],
  laterStop: { ...WITH_V29.laterStop!, spendingStarts: 'first-stop' },
  keptWhatIfs: [...WITH_V29.keptWhatIfs!, { id: 'wi-30', name: 'Spend sooner', levers: [{ kind: 'later-stop', choice: { kind: 'later', laterStop: { ...SHOWN_LATER_STOP, spendingStarts: 'first-stop' } } }] }],
}
/** Version 31: a Social Security cut in the plan. */
const WITH_V31: CurrentScenario = { ...WITH_V30, socialSecurityCutPct: 15 }
/** Version 32: the accounts he deleted, each with its dated balances, and his notes on the plan. */
const DELETED_ACCOUNTS = [
  { name: 'Old job', kind: '401k', deletedOn: 20_900, balances: [{ asOf: 20_445, valueToday: 88_000 }, { asOf: 20_810, valueToday: 91_250.5 }] },
  { name: 'Sam’s Roth IRA', kind: 'roth-ira', deletedOn: 20_901, balances: [{ asOf: 20_810, valueToday: 0 }] },
] as const
const WITH_V32: CurrentScenario = { ...WITH_V31, deletedAccounts: DELETED_ACCOUNTS, planNotes: 'Pay stub of March.\n\n  <b>Bonus</b> left out. 🏌️' }
/** Version 33 (lane G): where a year nobody works sends its left over income. */
const WITH_V33: CurrentScenario = { ...WITH_V32, retiredIncomeLeft: 'saved' }
/** Version 34: the long-term care card's box, beside care in a care home. */
const WITH_V34: CurrentScenario = {
  ...WITH_V33,
  longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 120_000, years: 3 }, { kind: 'none' }],
  careHomeChanges: { stopsLiving: true },
}
/** Version 35: purchases a kept what-if adds, once and repeating, each the plan's own record. */
const NEW_PURCHASE = { id: 'purchase-boat', name: 'Boat', year: 2030, amount: 25_000.5 } as const
const WITH_V35: CurrentScenario = {
  ...WITH_V34,
  keptWhatIfs: [
    ...WITH_V34.keptWhatIfs!,
    { id: 'wi-35', name: 'A boat and trips', levers: [{ kind: 'new-purchase', purchase: NEW_PURCHASE }, { kind: 'new-purchase', purchase: { id: 'purchase-trips', name: 'Trips', year: 2028, amount: 9_000, everyYears: 5, throughYear: 2050, growthRate: 0 } }] },
  ],
}
/** Version 36: the birth month of one of them, the other's blank. */
const WITH_V36: CurrentScenario = { ...WITH_V35, people: WITH_V35.people.map((p, i) => (i === 0 ? { ...p, birthMonth: 12 } : p)) }
/** Version 37 (lane tax-b5): a loss carried over from past years, and the year it is carried into. Made up. */
const WITH_V37: CurrentScenario = { ...WITH_V36, lossCarryover: { amount: 24_000, year: 2026 } }
/** Version 38 (lane-roth): a Roth plan of several stretches. */
const STRETCHES: RothConversionPlan = { stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, { line: 'bracket-22', startYearOffset: 5, years: 4 }] }
const WITH_V38: CurrentScenario = { ...WITH_V37, rothConversion: STRETCHES }
/** The list in each of the Roth plan's three homes, alone, over `plan`. */
const stretchHomes = (plan: CurrentScenario): readonly (readonly [path: string, CurrentScenario])[] => [
  ['scenario.rothConversion', { ...plan, rothConversion: STRETCHES }],
  ['scenario.savedRecommendation.action.rothConversion.plan', { ...plan, savedRecommendation: recordWith({ kind: 'plan', plan: STRETCHES }) }],
  ['keptWhatIfs[0].levers[0].conversion.plan', { ...plan, keptWhatIfs: [{ id: 'kept-s', name: 'Stretches', levers: [{ kind: 'roth', conversion: { kind: 'plan', plan: STRETCHES } }] }] }],
]
/** Version 39 (health cover before 65): each person's cover before Medicare, and the two answers about the one who stopped. */
const COVER_V39 = {
  preMedicareCoverByPerson: [{ kind: 'cobra', premiumMonthlyToday: 950 }, { kind: 'marketplace' }],
  couldJoinPlanAtWork: false,
  stoppedInvestmentIncome: 4_000,
} as const
const withCover = (base: CurrentScenario, cover: Partial<CurrentScenario['health']> = COVER_V39): CurrentScenario => ({ ...base, health: { ...base.health, ...cover } })
const WITH_V39: CurrentScenario = withCover(WITH_V38)
/** Version 40 (net worth over time): what a home he keeps is worth, and the next home after his dated sale. */
const WITH_V40: CurrentScenario = {
  ...WITH_V39,
  homeKept: { worthReal: 350_000, asOf: 20_810 },
  oneTimeInflows: WITH_V39.oneTimeInflows!.map((i) => {
    if (i.kind !== 'homeSale') return i
    // Only a sale not closed names a next home.
    const { closed: _closed, ...open } = i
    return { ...open, nextHomeReal: 0 }
  }),
}
/** Version 41: life insurance, a policy that ends at an age and one from a job. */
const WITH_V41: CurrentScenario = {
  ...WITH_V40,
  lifeInsuranceByPerson: [{ amount: 500_000, ends: 'age', endsAtAge: 75, paysOther: true }, { amount: 100_000, ends: 'work', paysOther: false }],
}
/** Version 42 (lane tax-b5): what they may deduct on their tax return, every question answered. Made up. One home loan id names
 *  no loan: it was deleted. */
const WITH_V42: CurrentScenario = {
  ...WITH_V41,
  taxDeductions: {
    propertyTax: { amount: 9_000, inExpenses: true },
    giving: { amount: 6_000, inExpenses: true, fromIra: true },
    homeLoanIds: ['loan-gone'],
    medical: true,
    care: true,
  },
}
/** Version 43 (health premiums taken from pay before tax): the part of the premiums each one's pay loses before tax. */
const PRETAX_W = { ...TWO_PART_W, pretaxPremiumsByPerson: [6_000, 1_200] } as const
const WITH_V43: CurrentScenario = { ...WITH_V42, workingYearCost: PRETAX_W }
/** Version 44 (Estate → Flowchart): two heirs with typed shares. Made up. */
const WITH_V44: CurrentScenario = {
  ...WITH_V43,
  heirs: [{ id: 'heir-1', name: 'Riley', sharePercent: 60 }, { id: 'heir-2', sharePercent: 40 }],
}
/** Version 45 (lane savesteps): the first account's deposits from two later years on, the second one a stop. Made up. */
const V45_STEPS = [{ fromYear: 2030, annualContribution: 9_000.04 }, { fromYear: 2034, annualContribution: 0 }] as const
const withSteps = (base: CurrentScenario, depositSteps: unknown = V45_STEPS, at = 0): CurrentScenario =>
  ({ ...base, enteredAccounts: base.enteredAccounts.map((a, i) => (i === at ? { ...a, depositSteps } : a)) }) as CurrentScenario
const WITH_V45: CurrentScenario = withSteps(WITH_V44)
/** Version 46: what past months cost. Made up. One category's line is gone; one month is not finished. */
const WITH_V46: CurrentScenario = {
  ...WITH_V45,
  pastSpending: {
    categories: [
      { n: 1, name: 'Groceries', lineId: 'line-gone' },
      { n: 2, name: 'Medical costs you pay yourself', medical: true },
      { n: 5, name: 'Lawn care', hidden: true },
    ],
    months: [
      { month: '2026-10', finished: true, spent: [[1, 860], [2, 0], [5, 90]] },
      { month: '2026-11', spent: [[1, 412]] },
    ],
  },
}
/** Version 47: the set withdrawals, on the plan and in a kept what-if (both of its choices). Made up. */
const SET_LIST: NonNullable<CurrentScenario['setWithdrawals']> = [
  { pot: 'pretax', personIndex: 0, amountReal: 30_000, firstYear: 2030, years: 5 },
  { pot: 'pretax', personIndex: 1, amountReal: 12_000.5, firstYear: 2030, years: 1 },
  { pot: 'roth', amountReal: 8_000, firstYear: 2035, years: 3 },
  { pot: 'taxable', amountReal: 5_000, firstYear: 2028, years: 2 },
]
const WITH_V47: CurrentScenario = {
  ...WITH_V46,
  setWithdrawals: SET_LIST,
  keptWhatIfs: [
    ...WITH_V46.keptWhatIfs!,
    { id: 'wi-47', name: 'Roth money first', levers: [{ kind: 'set-withdrawals', choice: { kind: 'list', list: SET_LIST.slice(2) } }] },
    { id: 'wi-43b', name: 'No set withdrawals', levers: [{ kind: 'set-withdrawals', choice: { kind: 'none' } }] },
  ],
}
/** Version 48 (his own growth and inflation rates). */
const WITH_V48: CurrentScenario = { ...WITH_V47, ownRates: { stockPct: 7.5, bondPct: 3.5, inflationPct: 2.5 } }
const WITH_V49: CurrentScenario = { ...WITH_V48, passed: { personIndex: 1, year: WITH_V48.startCalendarYear, started: true, survivorStartAge: 67, savedSince: { deductions: {} } } }
/** Version 50: what investing costs a year, and a traditional IRA deposit he does not deduct (an account of its own: no plan above holds one). */
const V50_IRA = { id: 'acct-v50', ownerIndex: 0, kind: 'traditional-ira', valueToday: 10_000, annualContribution: 7_000, depositDeducted: false } as const
const WITH_V50: CurrentScenario = { ...WITH_V49, investingCostPct: 0.35, enteredAccounts: [...WITH_V49.enteredAccounts, V50_IRA] }
/** Version 51: a home sale's two yearly costs, one of them of a sale no longer in the plan. Made up. */
const SALE_COSTS: NonNullable<CurrentScenario['purchases']> = [
  { id: 'cost-before', name: 'Costs of this home', year: 2026, amount: 24_000, everyYears: 1, throughYear: 2031, saleId: 'sale-51', saleSide: 'before' },
  { id: 'cost-after', name: 'Costs of the next home', year: 2032, amount: 14_000, everyYears: 1, saleId: 'sale-gone', saleSide: 'after' },
]
const WITH_V51: CurrentScenario = { ...WITH_V50, purchases: [...(WITH_V50.purchases ?? []), ...SALE_COSTS] }
/** Version 52: pay that goes up, then down, for the one still working. Made up. */
const V52_PAY = [{ fromYear: 2028, payReal: 95_000 }, { fromYear: 2030, payReal: 40_000 }] as const
const withPay = (plan: CurrentScenario, paySteps: unknown, at = 1): CurrentScenario => ({ ...plan, people: plan.people.map((p, i) => (i === at ? ({ ...p, paySteps } as typeof p) : p)) })
const WITH_V52: CurrentScenario = withPay(WITH_V51, V52_PAY)
/** Version 53: the one still working plans to stop at 64. Made up. */
const withStop = (plan: CurrentScenario, plannedStop: unknown, at = 1): CurrentScenario => ({ ...plan, people: plan.people.map((p, i) => (i === at ? ({ ...p, plannedStop } as typeof p) : p)) })
const WITH_V53: CurrentScenario = withStop(WITH_V52, { age: 64 })
const FALL_AT = WITH_V18.keptWhatIfs!.length

/** Encode, surgically mutate the JSON, return the re-encoded bytes. */
function mutated(base: Scenario | ScenarioV2 | CurrentScenario, mutate: (obj: Obj) => void): Uint8Array {
  const obj = JSON.parse(new TextDecoder().decode(encodeScenario(base))) as Obj
  mutate(obj)
  return new TextEncoder().encode(JSON.stringify(obj))
}

describe('round-trip', () => {
  it('v1 round-trips exactly — including the seed (the determinism field)', () => {
    const decoded = decodeScenario(encodeScenario(V1))
    expect(decoded).toEqual({ ok: true, scenario: V1, droppedAtoms: [] })
    if (decoded.ok) expect(decoded.scenario.seed).toBe(0x1234abcd)
  })

  it('v2 round-trips exactly — including optional hsa + contribution streams', () => {
    const decoded = decodeScenario(encodeScenario(V2))
    expect(decoded).toEqual({ ok: true, scenario: V2, droppedAtoms: [] })
  })

  it('the NEVER_DEPLETED sentinel survives a JSON round-trip as -1 (DND/009 — the reason it is an integer)', () => {
    expect(JSON.parse(JSON.stringify({ d: NEVER_DEPLETED }))).toEqual({ d: -1 })
  })
})

describe('the schemaVersion ladder (read FIRST, branch before any field is trusted)', () => {
  it('an unknown newer version → the calm newer-version state, never a mis-parse', () => {
    // "Newer" is DERIVED from the constant (the schema-v4 plan's KTD5): a typed 4 here broke at the
    // bump, and the next bump would break a typed 5 the same way.
    const newer = CURRENT_SCHEMA_VERSION + 1
    const bytes = mutated(V1, (o) => {
      o.schemaVersion = newer
    })
    expect(decodeScenario(bytes)).toEqual({ ok: false, reason: 'newer-version', got: newer })
  })

  it('a newer version with OTHERWISE GARBAGE fields is still newer-version (version is judged before shape)', () => {
    const newer = CURRENT_SCHEMA_VERSION + 3
    const bytes = new TextEncoder().encode(JSON.stringify({ schemaVersion: newer, complete: 'nonsense' }))
    expect(decodeScenario(bytes)).toEqual({ ok: false, reason: 'newer-version', got: newer })
  })

  it('a missing schemaVersion is corruption', () => {
    const bytes = mutated(V1, (o) => {
      delete o.schemaVersion
    })
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(false)
    if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
  })

  it('a non-integer / non-numeric schemaVersion is corruption, not a version branch', () => {
    for (const bad of [1.5, '1', null, true]) {
      const bytes = mutated(V1, (o) => {
        o.schemaVersion = bad
      })
      const decoded = decodeScenario(bytes)
      expect(decoded.ok).toBe(false)
      if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
    }
  })
})

/** The same plan's bytes under another label (plus an optional extra edit) — the only way a test can
 *  write a version this build no longer types. */
const asVersion = (base: CurrentScenario, version: number, mutate?: (o: Obj) => void): Uint8Array =>
  mutated(base, (o) => {
    o.schemaVersion = version
    mutate?.(o)
  })

/**
 * Real version-3 plans, frozen from the old builds that wrote them (the schema-v4 plan's U6; DND 012:
 * the old code is the oracle). A version-3 twin made by relabeling `CURRENT` moves with the shared
 * checks if they ever tighten, so it could never catch a real backup stranding; these bytes cannot
 * move. Each is the `date` dev seed minted by that build's own `scenarioFromDraft` (an invented
 * household, no real data); how they were made is recorded in the b9-schema-v4-proof folder's README.
 * Read as RAW bytes: once the codec relabels, any check of the disk version through it is vacuous.
 */
const FROZEN_V3 = [
  { file: 'scenario-v3-date-prew.json', build: 'c07e5758^ (59417d29, before the pay check)', carriesW: false },
  { file: 'scenario-v3-date-postw.json', build: 'c4831850 (the last build before the bump)', carriesW: true },
] as const
const frozenBytes = (file: string): Uint8Array =>
  new Uint8Array(readFileSync(join(process.cwd(), 'src', 'shared', '__tests__', 'fixtures', file)))

/**
 * Real version-4 plans, frozen from a build that writes version 4 (build 2's KTD6; insight 150): a `git archive`
 * of `88a5d125`, whose `src` and build configs the go-live commit's parent carries unchanged (checked by content
 * at the go-live: `git diff --stat 88a5d125 HEAD -- src package.json pnpm-lock.yaml vite.config.ts tsconfig.json`
 * empty), and whose own save path minted each one — `fixtures/mint-v4.mts`, committed beside them with its
 * provenance and re-derive steps. No build after the go-live writes version 4, so these are the only witnesses
 * there will ever be. Read RAW, as above.
 *  · `w` is what the file's W holds: a fresh confirmed yes, a figure KEPT through the Keep door (U5's
 *    `keptOverQuoteReal`), or none.
 *  · `record` is whether it holds a saved recommendation (the codec's one tolerated drop must NOT fire).
 */
const FROZEN_V4 = [
  { file: 'scenario-v4-date.json', household: 'date, W confirmed and fresh', w: 'confirmed', record: false },
  { file: 'scenario-v4-datecoststale-kept.json', household: 'datecoststale kept through the Keep door', w: 'entered-kept', record: false },
  { file: 'scenario-v4-rec.json', household: 'the ?vault=rec plant, retired with a saved recommendation', w: null, record: true },
  { file: 'scenario-v4-maximal.json', household: 'the maximal version-4 plan', w: 'entered-kept', record: true },
] as const

/** Real version-15 plans, frozen from `5c463e7fb`, the last build that writes version 15, through its own save path
 *  (`fixtures/mint-v15.mts` holds the provenance and the re-derive steps). Read RAW, as above. */
const FROZEN_V15 = ['scenario-v15-date.json', 'scenario-v15-maximal.json'] as const

/** What a raw plan's W holds, in `FROZEN_V4`'s words. */
const wShape = (plan: Obj): string | null => {
  const w = plan.workingYearCost as Obj | undefined
  return w === undefined ? null : 'keptOverQuoteReal' in w ? 'entered-kept' : (w.kind as string)
}

describe('versions 3 to 5 relabel to their successors; the ladder stays honest for the next bump (the schema-v4, -v5 and -v6 bumps)', () => {
  it('a version-3 plan decodes as the CURRENT plan: the label moves to its successor, every other field is its current twin’s', () => {
    const fromThree = decodeScenario(asVersion(CURRENT, 3))
    expect(fromThree).toEqual(decodeScenario(encodeScenario(CURRENT)))
    expect(fromThree).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (!fromThree.ok) return
    expect(fromThree.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    // Relabeled IN PLACE: the label keeps its first-key seat (encodeScenario's "schemaVersion first").
    expect(Object.keys(fromThree.scenario)[0]).toBe('schemaVersion')
  })

  it('a version-3 plan carrying a bad saved recommendation DROPS it exactly as its current twin does (same atoms, same remaining plan)', () => {
    const badRecord = (o: Obj): void => {
      o.savedRecommendation = 'not a record'
    }
    const twin = decodeScenario(mutated(CURRENT, badRecord))
    expect(twin.ok, 'the current twin drops the atom and opens').toBe(true)
    const fromThree = decodeScenario(asVersion(CURRENT, 3, badRecord))
    expect(fromThree).toEqual(twin)
    if (!fromThree.ok) return
    expect(fromThree.droppedAtoms).toHaveLength(1)
    expect(fromThree.droppedAtoms[0]).toContain('savedRecommendation')
    expect('savedRecommendation' in fromThree.scenario).toBe(false)
  })

  it('a version-3 plan with a bad REQUIRED field fails exactly as its current twin does — the relabel never skips a check', () => {
    const arms: ReadonlyArray<readonly [string, (o: Obj) => void]> = [
      ['a null spend', (o) => { o.annualSpendingReal = null }],
      ['no people', (o) => { o.people = [] }],
      ['a string in a health dollar slot', (o) => { (o.health as Obj).oopMedicalAnnual = 'lots' }],
      ['an unknown filing status', (o) => { o.filing = 'mfs' }],
    ]
    for (const [label, bad] of arms) {
      const twin = decodeScenario(mutated(CURRENT, bad))
      expect(twin.ok, `${label}: the current twin must fail`).toBe(false)
      expect(decodeScenario(asVersion(CURRENT, 3, bad)), label).toEqual(twin)
    }
  })

  it.each(FROZEN_V3)('the real version-3 plan from $build decodes as the current plan, every field but the label unchanged', ({ file, carriesW }) => {
    const bytes = frozenBytes(file)
    const onDisk = JSON.parse(new TextDecoder().decode(bytes)) as Obj
    // What the file IS, read raw (never through the codec, which would report the current label).
    expect(onDisk.schemaVersion, 'the frozen file is a version-3 save').toBe(3)
    expect('workingYearCost' in onDisk, 'W rides the post-W save only').toBe(carriesW)
    expect('workingYearsVintage' in (onDisk.dateVintage as Obj), 'the working-years stamp rides the post-W save only').toBe(carriesW)
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect({ ...decoded.scenario, schemaVersion: 3 }).toEqual(onDisk)
  })

  it.each(FROZEN_V4)('the real version-4 plan ($household) decodes as the current plan, every field but the label unchanged, no answer written', ({ file, w, record }) => {
    const bytes = frozenBytes(file)
    const onDisk = JSON.parse(new TextDecoder().decode(bytes)) as Obj
    // What the file IS, read raw (never through the codec, which would report the current label).
    expect(onDisk.schemaVersion, 'the frozen file is a version-4 save').toBe(4)
    expect('workingYearLeftOver' in onDisk, 'no version-4 build writes the left-over answer').toBe(false)
    expect(wShape(onDisk), 'what the file’s W holds').toBe(w)
    expect('savedRecommendation' in onDisk, 'the saved recommendation').toBe(record)
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.droppedAtoms, 'nothing dropped: a version-4 record opens whole').toEqual([])
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    // The 4 → 5 step is label-only: it writes no answer (never a default, never `?? 'spent'`).
    expect('workingYearLeftOver' in decoded.scenario, 'the relabel writes no answer').toBe(false)
    expect({ ...decoded.scenario, schemaVersion: 4 }).toEqual(onDisk)
  })

  it.each(FROZEN_V15)('the real version-15 plan %s opens whole: every field but the label unchanged, nothing dropped, neither version-16 answer written', (file) => {
    const bytes = frozenBytes(file)
    const onDisk = JSON.parse(new TextDecoder().decode(bytes)) as Obj
    expect(onDisk.schemaVersion, 'the frozen file is a version-15 save').toBe(15)
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect({ ...decoded.scenario, schemaVersion: 15 }).toEqual(onDisk)
  })

  it('the maximal version-15 plan holds every top-level field a version-15 build could write', () => {
    const onDisk = JSON.parse(new TextDecoder().decode(frozenBytes('scenario-v15-maximal.json'))) as Obj
    const laterFields: readonly string[] = ['laterStop', 'retirementAccountsHeld', 'stopTogether', 'workingYearCostStarted', 'longTermCareByPerson', 'careHomeChanges', 'lifeInsuranceByPerson', 'mixPath', 'purchases', 'socialSecurityCutPct', 'deletedAccounts', 'planNotes', 'homeKept', 'retiredIncomeLeft', 'lossCarryover', 'taxDeductions', 'heirs', 'pastSpending', 'setWithdrawals', 'ownRates', 'investingCostPct', 'passed']
    expect(Object.keys(onDisk).sort()).toEqual(SCENARIO_V3_FIELDS.filter((k) => !laterFields.includes(k)).sort())
  })

  it('the maximal version-4 plan holds every top-level field this build knows except those a later version added (the version-5 answer, the version-6 kept what-ifs, the version-9 one-time money, the version-14 loans, the version-15 spending style and hold figure, the version-16 later stop and 59½ rule), and every account kind but the version-7 one — a sample of the surface a version-4 build could write, never the §7.3 rule', () => {
    const onDisk = JSON.parse(new TextDecoder().decode(frozenBytes('scenario-v4-maximal.json'))) as Obj
    const laterFields: readonly string[] = ['workingYearLeftOver', 'keptWhatIfs', 'oneTimeInflows', 'loans', 'spendingStyle', 'holdFigureReal', 'laterStop', 'retirementAccountsHeld', 'stopTogether', 'workingYearCostStarted', 'longTermCareByPerson', 'careHomeChanges', 'lifeInsuranceByPerson', 'mixPath', 'purchases', 'socialSecurityCutPct', 'deletedAccounts', 'planNotes', 'homeKept', 'retiredIncomeLeft', 'lossCarryover', 'taxDeductions', 'heirs', 'pastSpending', 'setWithdrawals', 'ownRates', 'investingCostPct', 'passed']
    expect(Object.keys(onDisk).sort()).toEqual(SCENARIO_V3_FIELDS.filter((k) => !laterFields.includes(k)).sort())
    const arms = (onDisk.incomeStreams as Obj[]).map((x) => `${String(x.type)}${x.type === 'annuity' ? (x.qualified === true ? '-q' : '-nq') : ''}`)
    expect(arms.sort(), 'every income-stream arm').toEqual(['alimony', 'annuity-nq', 'annuity-q', 'other', 'pension', 'rental'])
    // Never re-minted: a later kind is excluded, not added (the inherited IRA joined at version 7, U13).
    const laterKinds: readonly string[] = ['inherited-ira']
    expect(new Set((onDisk.enteredAccounts as Obj[]).map((a) => a.kind)), 'every account kind').toEqual(new Set(ACCOUNT_KINDS.filter((k) => !laterKinds.includes(k))))
  })

  it('THE ABSOLUTE PIN AT 4: a plan labeled with the literal 4 decodes as the current version — a version-4 save opens in this build and in every later one (the schema-v4 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(CURRENT, 4))
    expect(decoded.ok, 'a version-4 save must open in this build and in every later one').toBe(true)
    if (decoded.ok) expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  // What else sees a reverted constant (the b9-6 mutant pass, `CURRENT_SCHEMA_VERSION = 4` planted): every save
  // then fails its own round trip, so the suites that mint a save at load red whole, IntakeApp's among them (its
  // labeled-4 hydrate-gate arm never runs). Since U10 (FLOOR = 5) the floor test reds too, on its own message, and
  // under a WHOLE revert of the bump (`git revert a9cacf22`, which takes this pin with it) it is the one red left.
  it('THE ABSOLUTE PIN AT 5: a plan labeled with the literal 5 decodes as the current version — a version-5 save opens in this build and in every later one (the schema-v5 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_LEFT_OVER, 5))
    expect(decoded.ok, 'a version-5 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 5 up writes nothing into the plan: it comes through field for field').toEqual(WITH_LEFT_OVER)
  })

  // The schema-v6 bump's own literal. Under a reverted constant (5) every save fails its round trip and the floor
  // test reds on its own message once U9's follow-up commit raises FLOOR to 6.
  it('THE ABSOLUTE PIN AT 6: a plan labeled with the literal 6 decodes as the current version — a version-6 save opens in this build and in every later one (the schema-v6 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V6, 6))
    expect(decoded.ok, 'a version-6 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 6 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V6)
  })

  // The schema-v7 bump's own literal (U13). Under a reverted constant (6) every save fails its round trip and the floor
  // test reds on its own message once the follow-up commit raises FLOOR to 7.
  it('THE ABSOLUTE PIN AT 7: a plan labeled with the literal 7 decodes as the current version — a version-7 save opens in this build and in every later one (the schema-v7 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V7, 7))
    expect(decoded.ok, 'a version-7 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 7 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V7)
  })

  // The schema-v8 bump's own literal (gap 4's U2). Under a reverted constant (7) every save fails its round trip and the
  // floor test reds on its own message once the follow-up commit raises FLOOR to 8.
  it('THE ABSOLUTE PIN AT 8: a plan labeled with the literal 8 decodes as the current version — a version-8 save opens in this build and in every later one (the schema-v8 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V8, 8))
    expect(decoded.ok, 'a version-8 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 8 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V8)
  })

  // The schema-v9 bump's own literal (gap 5's U1). Under a reverted constant (8) every save fails its round trip and the
  // floor test reds on its own message once the follow-up commit raises FLOOR to 9.
  it('THE ABSOLUTE PIN AT 9: a plan labeled with the literal 9 decodes as the current version — a version-9 save opens in this build and in every later one (the schema-v9 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V9, 9))
    expect(decoded.ok, 'a version-9 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 9 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V9)
  })

  // The schema-v10 bump's own literal (gap 5's U7). Under a reverted constant (9) every save fails its round trip and the
  // floor test reds on its own message once the follow-up commit raises FLOOR to 10.
  it('THE ABSOLUTE PIN AT 10: a plan labeled with the literal 10 decodes as the current version — a version-10 save opens in this build and in every later one (the schema-v10 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V10, 10))
    expect(decoded.ok, 'a version-10 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 10 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V10)
  })

  // The schema-v11 bump's own literal (the one-time what-if build's U3). Under a reverted constant (10) every save fails
  // its round trip and the floor test reds on its own message once the follow-up commit raises FLOOR to 11.
  it('THE ABSOLUTE PIN AT 11: a plan labeled with the literal 11 decodes as the current version — a version-11 save opens in this build and in every later one (the schema-v11 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V11, 11))
    expect(decoded.ok, 'a version-11 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    // The WHOLE decoded plan against its fixture (insight 151's 2026-11-29 extension): the 11 → 12 step writes nothing.
    expect(decoded.scenario, 'every step from 11 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V11)
  })

  // The schema-v12 bump's own literal (the yearly yield build's U3). Under a reverted constant (11) every save fails its
  // round trip and the floor test reds on its own message once the follow-up commit raises FLOOR to 12.
  it('THE ABSOLUTE PIN AT 12: a plan labeled with the literal 12 decodes as the current version — a version-12 save opens in this build and in every later one (the schema-v12 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V12, 12))
    expect(decoded.ok, 'a version-12 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    // The WHOLE decoded plan against its fixture (insight 151's 2026-11-29 extension): the 12 → 13 step writes nothing.
    expect(decoded.scenario, 'every step from 12 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V12)
  })

  // The schema-v13 bump's own literal (gap 6's U4). Under a reverted constant (12) every save fails its round trip and
  // the floor test reds on its own message once the follow-up commit raises FLOOR to 13.
  it('THE ABSOLUTE PIN AT 13: a plan labeled with the literal 13 decodes as the current version — a version-13 save opens in this build and in every later one (the schema-v13 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V13, 13))
    expect(decoded.ok, 'a version-13 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    // The WHOLE decoded plan against its fixture (insight 151's 2026-11-29 extension): the 13 → 14 step writes nothing.
    expect(decoded.scenario, 'every step from 13 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V13)
  })

  // The schema-v14 bump's own literal (gap 4's U14). Under a reverted constant (13) every save fails its round trip and
  // the floor test reds on its own message once the follow-up commit raises FLOOR to 14.
  it('THE ABSOLUTE PIN AT 14: a plan labeled with the literal 14 decodes as the current version — a version-14 save opens in this build and in every later one (the schema-v14 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V14, 14))
    expect(decoded.ok, 'a version-14 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    // The WHOLE decoded plan against its fixture (insight 151's 2026-11-29 extension): the 14 → 15 step writes nothing.
    expect(decoded.scenario, 'every step from 14 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V14)
  })

  // The schema-v15 bump's own literal (the reacting-spending plan's U5). Under a reverted constant (14) every save fails
  // its round trip and the floor test reds on its own message once the follow-up commit raises FLOOR to 15.
  it('THE ABSOLUTE PIN AT 15: a plan labeled with the literal 15 decodes as the current version — a version-15 save opens in this build and in every later one (the schema-v15 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V15, 15))
    expect(decoded.ok, 'a version-15 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 15 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V15)
  })

  // The schema-v16 bump's own literal (the separate-stops build's U4). Under a reverted constant (15) every save fails its
  // round trip and the floor test reds on its own message once the follow-up commit raises FLOOR to 16.
  it('THE ABSOLUTE PIN AT 16: a plan labeled with the literal 16 decodes as the current version — a version-16 save opens in this build and in every later one (the schema-v16 bump’s typed literal; it stays)', () => {
    const decoded = decodeScenario(asVersion(WITH_V16, 16))
    expect(decoded.ok, 'a version-16 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 16 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V16)
  })

  it('a plan whose DISK label is 3 to 15 and that carries the later stop or the 59½ rule is refused as a writer bug naming the field — its version-16 twin opens, so the version clause alone refuses it (insight 152)', () => {
    // On the current fixture, which carries no field of versions 5 to 15, so at every label only the 15 → 16 step can refuse.
    const alone: ReadonlyArray<readonly [string, CurrentScenario]> = [
      ['scenario.laterStop', { ...CURRENT, laterStop: LATER_STOP }],
      ['scenario.retirementAccountsHeld', { ...CURRENT, retirementAccountsHeld: true }],
    ]
    for (const [field, plan] of alone) {
      expect(decodeScenario(asVersion(plan, 16)).ok, `${field}: the version-16 twin opens`).toBe(true)
      for (const label of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
        expect(decodeScenario(asVersion(plan, label)), `${field}, labeled ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('a version-15 plan with neither answer saves as the current version with its bytes unchanged but the label (D8)', () => {
    const atFifteen = new TextDecoder().decode(asVersion(WITH_V15, 15))
    expect(atFifteen.startsWith('{"schemaVersion":15,'), '[test setup] the label-15 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atFifteen))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(new TextDecoder().decode(encodeScenario(decoded.scenario))).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atFifteen.slice('{"schemaVersion":15,'.length)}`)
  })

  // The schema-v17 bump's own literal (the account build). Under a reverted constant (16) every save fails its round trip
  // and the floor test reds on its own message once the follow-up commit raises FLOOR to 17.
  it('THE ABSOLUTE PIN AT 17: a plan labeled with the literal 17 opens whole', () => {
    const decoded = decodeScenario(asVersion(WITH_V17, 17))
    expect(decoded.ok, 'a version-17 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion, 'relabeled by the step after it').toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 17 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V17)
  })

  it('a plan whose DISK label is 3 to 16 and that carries an account’s name or its holdings is refused as a writer bug naming the field — its version-17 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const alone: ReadonlyArray<readonly [string, CurrentScenario]> = [
      ['enteredAccounts[0].name', named(CURRENT)],
      ['enteredAccounts[0].holdings', withLines(CURRENT)],
    ]
    for (const [field, plan] of alone) {
      expect(decodeScenario(asVersion(plan, 17)).ok, `${field}: the version-17 twin opens`).toBe(true)
      for (const label of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
        expect(decodeScenario(asVersion(plan, label)), `${field}, labeled ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('a version-16 plan with neither saves at the current version with its bytes unchanged but the label (D8)', () => {
    const atSixteen = new TextDecoder().decode(asVersion(WITH_V16, 16))
    expect(atSixteen.startsWith('{"schemaVersion":16,'), '[test setup] the label-16 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atSixteen))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(new TextDecoder().decode(encodeScenario(decoded.scenario))).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atSixteen.slice('{"schemaVersion":16,'.length)}`)
  })

  // The schema-v18 bump's own literal (note 8). Under a reverted constant (17) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 18: a plan labeled with the literal 18 opens whole', () => {
    const decoded = decodeScenario(asVersion(WITH_V18, 18))
    expect(decoded.ok, 'a version-18 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion, 'relabeled by the step after it').toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 18 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V18)
  })

  it('a plan whose DISK label is 17 and that carries a line’s own cost basis is refused as a writer bug naming the line — its version-18 twin opens, so the version clause alone refuses it (insight 152); below 17 the holdings themselves are refused first', () => {
    expect(decodeScenario(asVersion(WITH_V18, 18)).ok, 'the version-18 twin opens').toBe(true)
    expect(decodeScenario(asVersion(WITH_V18, 17))).toEqual({
      ok: false,
      reason: 'corrupt',
      detail: 'enteredAccounts[0].holdings[0].basis: a plan saved as version 17 cannot carry it — no build that writes version 17 writes it (writer bug)',
    })
    expect(refusalOf(asVersion(WITH_V18, 16))).toContain('enteredAccounts[0].name: a plan saved as version 16')
  })

  it('a version-17 plan with no line basis saves at the current version with its bytes unchanged but the label (D8)', () => {
    const atSeventeen = new TextDecoder().decode(asVersion(WITH_V17, 17))
    expect(atSeventeen.startsWith('{"schemaVersion":17,'), '[test setup] the label-17 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atSeventeen))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(new TextDecoder().decode(encodeScenario(decoded.scenario))).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atSeventeen.slice('{"schemaVersion":17,'.length)}`)
  })

  // The schema-v19 bump's own literal (U21). Under a reverted constant (18) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 19: a plan labeled with the literal 19 opens in this build (the schema-v19 bump’s one typed literal here)', () => {
    const decoded = decodeScenario(asVersion(WITH_V19, 19))
    expect(decoded.ok, 'a version-19 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 19 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V19)
  })

  it('a plan whose DISK label is 16, 17 or 18 and that carries a stock’s fall is refused as a writer bug naming the lever — its version-19 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const fallOnly = (base: CurrentScenario): CurrentScenario => ({ ...base, keptWhatIfs: [{ id: 'wi-fall', name: 'Fall', levers: [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' }] }] })
    expect(decodeScenario(asVersion(WITH_V19, 19)).ok, 'the version-19 twin opens').toBe(true)
    for (const [label, base] of [[18, WITH_V18], [17, WITH_V17], [16, WITH_V16]] as const) {
      expect(decodeScenario(asVersion(fallOnly(base), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `keptWhatIfs[0].levers[0].kind: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a version-18 plan with no stock’s fall saves under the current label with its bytes unchanged but the label (D8)', () => {
    const atEighteen = new TextDecoder().decode(asVersion(WITH_V18, 18))
    expect(atEighteen.startsWith('{"schemaVersion":18,'), '[test setup] the label-18 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atEighteen))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(new TextDecoder().decode(encodeScenario(decoded.scenario))).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atEighteen.slice('{"schemaVersion":18,'.length)}`)
  })

  // The schema-v26 bump's own literal (the shifting mix build).
  it('THE ABSOLUTE PIN AT 26: a plan labeled with the literal 26 opens in this build (the schema-v26 bump’s one typed literal here)', () => {
    const { fromYear: _from, ...fromNow } = MIX_PATH
    for (const plan of [WITH_V26, { ...WITH_V26, mixPath: fromNow }]) {
      const decoded = decodeScenario(asVersion(plan, 26))
      expect(decoded.ok, 'a version-26 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario, 'every step from 26 up writes nothing into the plan: it comes through field for field').toEqual(plan)
    }
  })

  it('a plan whose DISK label is 23, 24 or 25 and that holds a mix that shifts is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[25, WITH_V26], [24, { ...WITH_V24, mixPath: MIX_PATH }], [23, { ...WITH_V23, mixPath: MIX_PATH }]] as const) {
      expect(decodeScenario(asVersion(plan, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.mixPath: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a mix that shifts: three parts that add up to 100, whole years, the start at or before the end; an end already past is legal', () => {
    const withPath = (edit: Obj) => mutated(WITH_V26, (o) => { o.mixPath = { ...(o.mixPath as Obj), ...edit } })
    for (const [edit, field] of [
      [{ stockPct: 41 }, 'must sum to 100'],
      [{ stockPct: -5, bondPct: 90 }, 'scenario.mixPath.stockPct'],
      [{ cashPct: 'x' }, 'scenario.mixPath.cashPct'],
      [{ byYear: 2040.5 }, 'scenario.mixPath.byYear'],
      [{ byYear: undefined }, 'scenario.mixPath.byYear'],
      [{ fromYear: 2042 }, 'scenario.mixPath.fromYear'],
      [{ fromYear: 'soon' }, 'scenario.mixPath.fromYear'],
    ] as const) {
      expect(refusalOf(withPath(edit)), JSON.stringify(edit)).toContain(field)
    }
    expect(refusalOf(mutated(WITH_V26, (o) => { o.mixPath = 60 }))).toContain('scenario.mixPath: expected an object')
    expect(decodeScenario(withPath({ byYear: 2001, fromYear: undefined })).ok, 'a change already over still opens').toBe(true)
    expect(decodeScenario(withPath({ fromYear: 2041 })).ok, 'one change, all at once').toBe(true)
  })

  // The schema-v25 bump's own literal (Build 1, long-term care).
  it('THE ABSOLUTE PIN AT 25: a plan labeled with the literal 25 opens in this build (the schema-v25 bump’s one typed literal here)', () => {
    const both: CurrentScenario = { ...WITH_V24, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 120_000, years: 10 }, { kind: 'own', yearlyCost: 1, years: 1 }] }
    const neither: CurrentScenario = { ...WITH_V24, longTermCareByPerson: [{ kind: 'none' }, { kind: 'none' }] }
    for (const plan of [WITH_V25, both, neither, WITH_V24]) {
      const decoded = decodeScenario(asVersion(plan, 25))
      expect(decoded.ok, 'a version-25 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario, 'it comes through field for field').toEqual(plan)
    }
  })

  it('a plan whose DISK label is 23 or 24 and that holds a long-term care cost is refused as a writer bug naming the field — its version-25 twin opens (insight 152)', () => {
    expect(decodeScenario(asVersion(WITH_V25, 25)).ok, 'the version-25 twin opens').toBe(true)
    // Each label's own plan with the one field added, so the care field is the first a step meets.
    const care = WITH_V25.longTermCareByPerson!
    for (const [label, base] of [[24, WITH_V24], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion({ ...base, longTermCareByPerson: care }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.longTermCareByPerson: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a long-term care cost out of its shape is refused by name: one entry per person, a cost above $0, and whole years 1 to 10', () => {
    const care = (o: Obj): Obj[] => o.longTermCareByPerson as Obj[]
    const cases: readonly (readonly [string, (o: Obj) => void, string])[] = [
      ['not a list', (o) => { o.longTermCareByPerson = { kind: 'none' } }, 'scenario.longTermCareByPerson'],
      ['one entry', (o) => { o.longTermCareByPerson = [care(o)[0]] }, 'expected exactly 2 entries'],
      ['an unknown kind', (o) => { care(o)[0]!.kind = 'hospice' }, 'longTermCareByPerson[0].kind'],
      ['no cost', (o) => { delete care(o)[0]!.yearlyCost }, 'longTermCareByPerson[0].yearlyCost'],
      ['a $0 cost', (o) => { care(o)[0]!.yearlyCost = 0 }, 'a cost above $0'],
      ['a negative cost', (o) => { care(o)[0]!.yearlyCost = -1 }, 'longTermCareByPerson[0].yearlyCost'],
      ['no years', (o) => { delete care(o)[0]!.years }, 'longTermCareByPerson[0].years'],
      ['zero years', (o) => { care(o)[0]!.years = 0 }, 'whole years in [1, 10]'],
      ['eleven years', (o) => { care(o)[0]!.years = 11 }, 'whole years in [1, 10]'],
      ['half a year', (o) => { care(o)[0]!.years = 1.5 }, 'longTermCareByPerson[0].years'],
      ['a cost on a person with none', (o) => { care(o)[1]!.yearlyCost = 5 }, 'carries no cost and no years'],
    ]
    for (const [name, mutate, reason] of cases) expect(refusalOf(mutated(WITH_V25, mutate)), name).toContain(reason)
  })

  // The schema-v30 bump's own literal (the spending-by-year build).
  it('THE ABSOLUTE PIN AT 30: a plan labeled with the literal 30 opens in this build (the schema-v30 bump’s one typed literal here)', () => {
    const second: CurrentScenario = { ...WITH_V29, laterStop: { ...WITH_V29.laterStop!, spendingStarts: 'second-stop' } }
    for (const plan of [WITH_V30, second, WITH_V29]) {
      const decoded = decodeScenario(asVersion(plan, 30))
      expect(decoded.ok, 'a version-30 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario, 'it comes through field for field').toEqual(plan)
    }
  })

  it('a plan whose DISK label is 28 or 29 and that holds a version-30 field is refused as a writer bug naming the field, inside a kept later-stop lever too — its version-30 twin opens (insight 152)', () => {
    const starts = { ...SHOWN_LATER_STOP, spendingStarts: 'first-stop' } as const
    const added: readonly (readonly [string, Partial<CurrentScenario>])[] = [
      ['scenario.purchases', { purchases: WITH_V30.purchases! }],
      ['scenario.laterStop.spendingStarts', { laterStop: starts }],
      ['keptWhatIfs[0].levers[0].choice.laterStop.spendingStarts', { keptWhatIfs: [{ id: 'wi-30', name: 'One', levers: [{ kind: 'later-stop', choice: { kind: 'later', laterStop: starts } }] }] }],
    ]
    for (const [field, fields] of added) {
      expect(decodeScenario(asVersion({ ...WITH_V25, ...fields }, 30)).ok, `${field}: the version-30 twin opens`).toBe(true)
      for (const [label, base] of [[29, WITH_V29], [28, WITH_V28]] as const) {
        expect(decodeScenario(asVersion({ ...base, ...fields }, label)), `${field} at ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('a purchase out of its shape is refused by name; a year before or after the plan is not, and an empty list opens as none', () => {
    const at = (o: Obj): Obj => (o.purchases as Obj[])[1]!
    const cases: readonly (readonly [string, (o: Obj) => void, string])[] = [
      ['not a list', (o) => { o.purchases = {} }, 'scenario.purchases'],
      ['no id', (o) => { delete at(o).id }, 'purchases[1].id'],
      ['a taken id', (o) => { at(o).id = 'purchase-car' }, 'already another purchase'],
      ['no name', (o) => { delete at(o).name }, 'purchases[1].name'],
      ['half a year', (o) => { at(o).year = 2030.5 }, 'purchases[1].year'],
      ['a $0 cost', (o) => { at(o).amount = 0 }, 'a purchase costs above $0'],
      ['every 0 years', (o) => { at(o).everyYears = 0 }, 'whole years in [1, 50]'],
      ['every 51 years', (o) => { at(o).everyYears = 51 }, 'whole years in [1, 50]'],
      ['a last year with no repeat', (o) => { delete at(o).everyYears }, 'only beside a repeat'],
      ['a last year before the first', (o) => { at(o).throughYear = 2029 }, 'at or after its first'],
      ['a rate over 15%', (o) => { at(o).growthRate = 0.16 }, 'purchases[1].growthRate'],
      ['a start that is neither stop', (o) => { (o.laterStop as Obj).spendingStarts = 'now' }, 'scenario.laterStop.spendingStarts'],
    ]
    for (const [name, mutate, reason] of cases) expect(refusalOf(mutated(WITH_V30, mutate)), name).toContain(reason)
    for (const year of [1999, 2300]) expect(decodeScenario(encodeScenario({ ...WITH_V30, purchases: [{ id: 'p', name: 'Old', year, amount: 1 }] })).ok, String(year)).toBe(true)
    expect(decodeScenario(encodeScenario({ ...WITH_V30, purchases: [] })).ok).toBe(true)
  })

  // The schema-v23 bump's own literal (his sit-down, note 37).
  it('THE ABSOLUTE PIN AT 23: a plan labeled with the literal 23 opens in this build (the schema-v23 bump’s one typed literal here)', () => {
    const { laterStop: _later, ...noLater } = WITH_V23
    const together: CurrentScenario = { ...noLater, stopTogether: true }
    for (const plan of [WITH_V23, together]) {
      const decoded = decodeScenario(asVersion(plan, 23))
      expect(decoded.ok, 'a version-23 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario, 'every step from 23 up writes nothing into the plan: it comes through field for field').toEqual({ ...plan, schemaVersion: CURRENT_SCHEMA_VERSION })
    }
  })

  // The schema-v24 bump's own literal (the what-if tray's new levers).
  it('THE ABSOLUTE PIN AT 24: a plan labeled with the literal 24 opens in this build, every new lever kind and an income’s id included', () => {
    const decoded = decodeScenario(asVersion(WITH_V24, 24))
    expect(decoded.ok, 'a version-24 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V24)
  })

  // The schema-v36 bump's own literal (birth months).
  it('THE ABSOLUTE PIN AT 36: a plan labeled with the literal 36 opens in this build (the schema-v36 bump’s one typed literal here)', () => {
    const decoded = decodeScenario(asVersion(WITH_V36, 36))
    expect(decoded.ok, 'a version-36 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V36)
    expect('birthMonth' in decoded.scenario.people[1]!, 'a blank month stays absent').toBe(false)
  })

  it('a plan whose DISK label is 34 or 35 and that holds a birth month is refused as a writer bug naming the person; a month is a whole number, 1 to 12', () => {
    for (const [label, base] of [[35, WITH_V35], [34, WITH_V34]] as const) {
      const second: CurrentScenario = { ...base, people: base.people.map((p, i) => (i === 1 ? { ...p, birthMonth: 6 } : p)) }
      expect(decodeScenario(asVersion(second, 36)).ok, 'the version-36 twin opens').toBe(true)
      expect(decodeScenario(asVersion(second, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `people[1].birthMonth: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
    for (const bad of [0, 13, 6.5, null, '6']) expect(refusalOf(mutated(WITH_V36, (o) => { (o.people as Obj[])[0]!.birthMonth = bad })), String(bad)).toContain('people[0].birthMonth')
  })

  // The schema-v35 bump's own literal (a purchase as a what-if).
  it('THE ABSOLUTE PIN AT 35: a plan labeled with the literal 35 opens in this build', () => {
    const decoded = decodeScenario(asVersion(WITH_V35, 35))
    expect(decoded.ok, 'a version-35 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V35)
  })

  it('a plan whose DISK label is 31 to 34 and whose kept what-if adds a purchase is refused as a writer bug naming the lever — its version-35 twin opens (insight 152)', () => {
    const keptWhatIfs = [{ id: 'wi-35', name: 'One', levers: [{ kind: 'new-purchase', purchase: NEW_PURCHASE }] }] as const
    for (const [label, base] of [[34, WITH_V34], [33, WITH_V33], [32, WITH_V32], [31, WITH_V31]] as const) {
      expect(decodeScenario(asVersion({ ...base, keptWhatIfs }, 35)).ok, `${label}: the version-35 twin opens`).toBe(true)
      expect(decodeScenario(asVersion({ ...base, keptWhatIfs }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `keptWhatIfs[0].levers[0]: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a new-purchase lever holds the plan’s own purchase, checked whole; its year is never judged, and one purchase is one lever', () => {
    const at = WITH_V35.keptWhatIfs!.length - 1
    const levers = (o: Obj) => (o.keptWhatIfs as Obj[])[at]!.levers as Obj[]
    const held = (o: Obj) => levers(o)[0]!.purchase as Obj
    const path = `keptWhatIfs[${at}].levers[0].purchase`
    for (const [field, bad] of [['id', ''], ['name', 7], ['year', 2030.5], ['amount', 0], ['everyYears', 51], ['throughYear', 2040], ['growthRate', 9]] as const) {
      expect(refusalOf(mutated(WITH_V35, (o) => { held(o)[field] = bad })), field).toContain(`${path}.${field}`)
    }
    for (const year of [1999, 2300]) expect(decodeScenario(mutated(WITH_V35, (o) => { held(o).year = year })).ok, String(year)).toBe(true)
    expect(refusalOf(mutated(WITH_V35, (o) => { levers(o).push(levers(o)[0]!) }))).toContain('a second new-purchase lever on the same target')
  })

  // The schema-v32 bump's own literal (the net worth history and the notes page). Under a reverted constant (31) every save
  // fails its round trip.
  it('THE ABSOLUTE PIN AT 32: a plan labeled with the literal 32 opens in this build (the schema-v32 bump’s one typed literal here)', () => {
    const decoded = decodeScenario(asVersion(WITH_V32, 32))
    expect(decoded.ok, 'a version-32 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V32)
  })

  it('a plan whose DISK label is 30 or 31 and that holds a deleted account or notes is refused as a writer bug naming the field — its version-32 twin opens (insight 152)', () => {
    for (const [field, added] of [['deletedAccounts', { deletedAccounts: DELETED_ACCOUNTS }], ['planNotes', { planNotes: 'x' }]] as const) {
      expect(decodeScenario(asVersion({ ...WITH_V31, ...added }, 32)).ok, `${field}: the version-32 twin opens`).toBe(true)
      for (const [label, base] of [[31, WITH_V31], [30, WITH_V30]] as const) {
        expect(decodeScenario(asVersion({ ...base, ...added }, label)), `${field} at ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('the version-32 fields: a deleted account holds a name, a kind, a day and a dated balance; notes are never blank, and stop at the box’s own limit', () => {
    const first = (o: Obj) => (o.deletedAccounts as Obj[])[0]!
    for (const [field, bads] of [
      ['name', ['', '  ', 7, null]],
      ['kind', ['savings', null]],
      ['deletedOn', [SAVED_AT_EPOCH_DAY_MAX + 1, 20_900.5, null]],
      ['balances', [[], null, [7]]],
    ] as const) for (const bad of bads) {
      expect(refusalOf(mutated(WITH_V32, (o) => { first(o)[field] = bad })), `${field} ${JSON.stringify(bad)}`).toContain(`deletedAccounts[0].${field}`)
    }
    expect(refusalOf(mutated(WITH_V32, (o) => { (first(o).balances as Obj[])[1]!.asOf = 1 }))).toContain('deletedAccounts[0].balances[1].asOf')
    expect(decodeScenario(mutated(WITH_V32, (o) => { o.deletedAccounts = [] })).ok, 'an empty list reads as none, as loans does').toBe(true)
    const notes = (v: unknown) => mutated(WITH_V32, (o) => { o.planNotes = v })
    expect(decodeScenario(notes('x'.repeat(PLAN_NOTES_MAX))).ok).toBe(true)
    for (const bad of ['', ' \n ', 'x'.repeat(PLAN_NOTES_MAX + 1), 7, null]) expect(refusalOf(notes(bad))).toContain('scenario.planNotes')
  })

  // The schema-v31 bump's own literal (a Social Security cut).
  it('THE ABSOLUTE PIN AT 31: a plan labeled with the literal 31 opens in this build, a Social Security cut included', () => {
    const decoded = decodeScenario(asVersion(WITH_V31, 31))
    expect(decoded.ok, 'a version-31 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V31)
    for (const pct of [1, 100]) expect(decodeScenario(asVersion({ ...WITH_V31, socialSecurityCutPct: pct }, 31)).ok, String(pct)).toBe(true)
    // No cut is written as absence, so a 0 is a writer's bug.
    for (const bad of [0, -5, 101, 12.5, '15', null]) {
      expect(refusalOf(mutated(WITH_V31, (o) => { o.socialSecurityCutPct = bad })), String(bad)).toContain('scenario.socialSecurityCutPct: expected')
    }
  })

  it('a plan whose DISK label is 23 to 30 and that holds a Social Security cut is refused as a writer bug naming it; one without opens with none', () => {
    for (const label of [23, 24, 25, 26, 27, 28, 29, 30]) {
      expect(decodeScenario(asVersion({ ...WITH_V23, socialSecurityCutPct: 15 }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.socialSecurityCutPct: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
    const opened = decodeScenario(asVersion(WITH_V30, 30))
    expect(opened.ok && 'socialSecurityCutPct' in opened.scenario, 'the step writes no cut').toBe(false)
  })

  // The schema-v29 bump's own literal (the yearly update).
  it('THE ABSOLUTE PIN AT 29: a plan labeled with the literal 29 opens in this build (the schema-v29 bump’s one typed literal here)', () => {
    const decoded = decodeScenario(asVersion(WITH_V29, 29))
    expect(decoded.ok, 'a version-29 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 29 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V29)
  })

  it('a plan whose DISK label is 27 or 28 and that holds a balance’s day or a past balance is refused as a writer bug naming the field — its version-29 twin opens (insight 152)', () => {
    const at = WITH_V28.enteredAccounts.length - 1
    const onLast = (base: CurrentScenario, added: Partial<CurrentScenario['enteredAccounts'][number]>): CurrentScenario => ({
      ...base,
      enteredAccounts: base.enteredAccounts.map((a, i) => (i === at ? { ...a, ...added } : a)),
    })
    for (const [field, added] of [
      ['balanceAsOf', { balanceAsOf: ENTERED_DAY }],
      ['pastBalances', { pastBalances: PAST_BALANCES }],
    ] as const) {
      expect(decodeScenario(asVersion(onLast(WITH_V28, added), 29)).ok, `${field}: the version-29 twin opens`).toBe(true)
      for (const [label, base] of [[28, WITH_V28], [27, WITH_V27]] as const) {
        expect(decodeScenario(asVersion(onLast(base, added), label)), `${field} at ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `enteredAccounts[${at}].${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('the year his typed marketplace prices are for: a whole calendar year, and a plan labeled 27 or 28 that holds one is refused', () => {
    const at = (base: CurrentScenario): CurrentScenario => ({ ...base, health: { ...base.health, marketplaceQuoteYear: 2025 } })
    expect(decodeScenario(asVersion(at(WITH_V28), 29)).ok, 'the version-29 twin opens').toBe(true)
    for (const [label, base] of [[28, WITH_V28], [27, WITH_V27]] as const) {
      expect(decodeScenario(asVersion(at(base), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `health.marketplaceQuoteYear: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
    for (const bad of [2025.5, '2025', null, NaN]) {
      expect(refusalOf(mutated(WITH_V29, (o) => { (o.health as Obj).marketplaceQuoteYear = bad })), String(bad)).toContain('health.marketplaceQuoteYear')
    }
  })

  it('the version-29 fields: a day in savedAt’s own range, and past balances that each hold a day and dollars, never an empty list', () => {
    const first = (o: Obj) => (o.enteredAccounts as Obj[])[0]!
    const past = (o: Obj) => (first(o).pastBalances as Obj[])[1]!
    const withDay = (day: unknown) => mutated(WITH_V29, (o) => { first(o).balanceAsOf = day })
    for (const good of [SAVED_AT_EPOCH_DAY_MIN, SAVED_AT_EPOCH_DAY_MAX]) expect(decodeScenario(withDay(good)).ok, String(good)).toBe(true)
    // An epoch-millisecond value is an integer too (insight 046).
    for (const bad of [SAVED_AT_EPOCH_DAY_MIN - 1, SAVED_AT_EPOCH_DAY_MAX + 1, 1_798_000_000_000, 20_810.5, null, '20810']) {
      expect(refusalOf(withDay(bad)), String(bad)).toContain('enteredAccounts[0].balanceAsOf')
      expect(refusalOf(mutated(WITH_V29, (o) => { past(o).asOf = bad })), String(bad)).toContain('enteredAccounts[0].pastBalances[1].asOf')
    }
    for (const bad of [-1, null, '5']) {
      expect(refusalOf(mutated(WITH_V29, (o) => { past(o).valueToday = bad })), String(bad)).toContain('enteredAccounts[0].pastBalances[1].valueToday')
    }
    for (const bad of [[], null, 7]) expect(refusalOf(mutated(WITH_V29, (o) => { first(o).pastBalances = bad })), JSON.stringify(bad)).toContain('enteredAccounts[0].pastBalances')
    expect(refusalOf(mutated(WITH_V29, (o) => { first(o).pastBalances = [7] }))).toContain('enteredAccounts[0].pastBalances[0]')
  })

  // The schema-v33 bump's own literal (lane G).
  it('THE ABSOLUTE PIN AT 33: a plan labeled with the literal 33 opens in this build, either answer kept', () => {
    for (const plan of [WITH_V33, { ...WITH_V33, retiredIncomeLeft: 'spent' as const }]) {
      const decoded = decodeScenario(asVersion(plan, 33))
      expect(decoded.ok, 'a version-33 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.scenario).toEqual(plan)
    }
    expect(refusalOf(mutated(WITH_V33, (o) => { o.retiredIncomeLeft = 'some' }))).toContain('retiredIncomeLeft')
  })

  it('a plan whose DISK label is 23, 26 or 32 (the step before) and that says where its left over income goes is refused as a writer bug naming it', () => {
    for (const [label, plan] of [[32, WITH_V32], [26, WITH_V26], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion({ ...plan, retiredIncomeLeft: 'saved' }, label))).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.retiredIncomeLeft: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v34 bump's own literal (the care card's boxes).
  it('THE ABSOLUTE PIN AT 34: a plan labeled with the literal 34 opens in this build, the care card’s box included', () => {
    const decoded = decodeScenario(asVersion(WITH_V34, 34))
    expect(decoded.ok, 'a version-34 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V34)
  })

  it('the care card’s boxes: at least one is on, `true` and never false, and someone has care in a care home', () => {
    const withBoxes = (edit: (o: Obj) => void) => refusalOf(mutated(WITH_V34, edit))
    expect(withBoxes((o) => { o.careHomeChanges = {} })).toContain('no box is on')
    expect(withBoxes((o) => { o.careHomeChanges = { stopsLiving: false } })).toContain('.stopsLiving: expected true')
    const SALE = { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true }
    const noDated = (o: Obj) => { o.oneTimeInflows = (o.oneTimeInflows as Obj[]).filter((i) => i.kind !== 'homeSale') }
    const sold = decodeScenario(mutated(WITH_V34, (o) => { noDated(o); o.careHomeChanges = { homeSale: SALE } }))
    expect(sold.ok && (sold.scenario as CurrentScenario).careHomeChanges).toEqual({ homeSale: SALE })
    expect(withBoxes((o) => { o.careHomeChanges = { homeSale: SALE } })).toContain('already sells a home')
    for (const [edit, words] of [[{ amountReal: 700_000 }, 'at most what it sells for'], [{ soldForReal: 0 }, 'above $0'], [{ mainHome: 'yes' }, 'mainHome'], [{ year: 2040 }, 'year']] as const) {
      expect(withBoxes((o) => { noDated(o); o.careHomeChanges = { homeSale: { ...SALE, ...edit } } })).toContain(words)
    }
    for (const care of [undefined, [{ kind: 'none' }, { kind: 'none' }], [{ kind: 'home', yearlyCost: 60_000, years: 2 }, { kind: 'own', yearlyCost: 60_000, years: 2 }]]) {
      expect(withBoxes((o) => { if (care === undefined) delete o.longTermCareByPerson; else o.longTermCareByPerson = care })).toContain('nobody has care in a care home')
    }
  })

  it('a plan whose DISK label is 25 to 33 and that holds a box is refused as a writer bug naming it (insight 152)', () => {
    const plan = { ...WITH_V25, longTermCareByPerson: WITH_V34.longTermCareByPerson, careHomeChanges: WITH_V34.careHomeChanges } as CurrentScenario
    for (const label of [25, 26, 27, 28, 29, 30, 31, 32, 33]) {
      expect(decodeScenario(asVersion(plan, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.careHomeChanges: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v37 bump's own literal (lane tax-b5).
  it('THE ABSOLUTE PIN AT 37: a plan labeled with the literal 37 opens in this build (the schema-v37 bump’s one typed literal here), a loss of $0 and one from an older year included', () => {
    for (const plan of [WITH_V37, { ...WITH_V37, lossCarryover: { amount: 0, year: 2026 } }, { ...WITH_V37, lossCarryover: { amount: 9_000.5, year: 2024 } }, WITH_V36]) {
      const decoded = decodeScenario(asVersion(plan, 37))
      expect(decoded.ok, 'a version-37 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario).toEqual(plan)
    }
  })

  it('a loss carried over: an amount of $0 or more under the ceiling, and a whole year', () => {
    const withLoss = (edit: Obj) => mutated(WITH_V37, (o) => { o.lossCarryover = { ...(o.lossCarryover as Obj), ...edit } })
    for (const [edit, field] of [
      [{ amount: -1 }, 'scenario.lossCarryover.amount'],
      [{ amount: null }, 'scenario.lossCarryover.amount'],
      [{ amount: undefined }, 'scenario.lossCarryover.amount'],
      [{ amount: 1e13 }, 'scenario.lossCarryover.amount'],
      [{ year: 2026.5 }, 'scenario.lossCarryover.year'],
      [{ year: '2026' }, 'scenario.lossCarryover.year'],
      [{ year: undefined }, 'scenario.lossCarryover.year'],
    ] as const) {
      expect(refusalOf(withLoss(edit)), JSON.stringify(edit)).toContain(field)
    }
    expect(refusalOf(mutated(WITH_V37, (o) => { o.lossCarryover = 24_000 }))).toContain('scenario.lossCarryover: expected an object')
  })

  it('a plan whose DISK label is 23, 28, 33, 35 or 36 and that holds a loss carried over is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[36, WITH_V36], [35, WITH_V35], [33, WITH_V33], [28, WITH_V28], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion({ ...plan, lossCarryover: { amount: 24_000, year: 2026 } }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.lossCarryover: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v38 bump's own literal (lane-roth).
  it('THE ABSOLUTE PIN AT 38: a plan labeled with the literal 38 opens in this build, a list of stretches kept in each home', () => {
    for (const [path, plan] of stretchHomes(WITH_V38)) {
      const decoded = decodeScenario(asVersion(plan, 38))
      expect(decoded.ok, path).toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.scenario).toEqual(plan)
    }
  })

  it('a plan labeled 37, 36 or 23 that carries a list of stretches is refused as a writer bug naming its home; the same plan with one stretch opens as typed', () => {
    for (const [label, base] of [[37, WITH_V37], [36, WITH_V36], [23, WITH_V23]] as const) {
      for (const [path, plan] of stretchHomes(base)) {
        expect(refusalOf(asVersion(plan, label))).toBe(`${path}.stretches: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`)
      }
    }
    const one: CurrentScenario = { ...WITH_V37, rothConversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 } }
    const decoded = decodeScenario(asVersion(one, 37))
    expect(decoded.ok && decoded.scenario).toEqual({ ...one, schemaVersion: CURRENT_SCHEMA_VERSION })
  })

  it('a list of stretches is refused, each by name: one or none, a figure beside the list, a list inside it, out of order, a shared year, two that are one, and any fault of a stretch', () => {
    const refused = (rothConversion: unknown): string => refusalOf(asVersion({ ...WITH_V38, rothConversion: rothConversion as RothConversionPlan }, 38))
    const a = { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }
    const b = { annualAmountReal: 9_000, startYearOffset: 5, years: 2 }
    const at = 'scenario.rothConversion'
    expect(refused({ stretches: [] })).toContain('expected two or more stretches')
    expect(refused({ stretches: [a] })).toContain('expected two or more stretches')
    expect(refused({ stretches: [a, b], years: 3 })).toContain(`${at}.years`)
    expect(refused({ stretches: [a, { stretches: [a, b] }] })).toContain(`${at}.stretches[1].stretches`)
    expect(refused({ stretches: [b, a] })).toContain('in order of first year')
    expect(refused({ stretches: [a, { ...b, startYearOffset: 2 }] })).toContain('shares a year with the one before it')
    expect(refused({ stretches: [a, { ...a, startYearOffset: 3 }] })).toContain('written as one')
    expect(decodeScenario(asVersion({ ...WITH_V38, rothConversion: { stretches: [a, { ...b, startYearOffset: 3 }] } }, 38)).ok, 'touching at another amount is two').toBe(true)
    expect(refused({ stretches: [a, { ...b, annualAmountReal: 0 }] })).toContain(`${at}.stretches[1].annualAmountReal: must be > 0`)
    expect(refused({ stretches: [a, { line: 'bracket-37', startYearOffset: 5, years: 1 }] })).toContain(`${at}.stretches[1].line`)
  })

  // The schema-v39 bump's own literal (health cover before 65).
  it('THE ABSOLUTE PIN AT 39: a plan labeled with the literal 39 opens in this build, each person’s cover before Medicare and both answers about the one who stopped included', () => {
    const decoded = decodeScenario(asVersion(WITH_V39, 39))
    expect(decoded.ok, 'a version-39 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V39)
  })

  it('a version-38 plan opens under the current label with every field as it was: the 38 → 39 step writes no answer', () => {
    const decoded = decodeScenario(asVersion(WITH_V38, 38))
    expect(decoded.ok && decoded.scenario).toEqual({ ...WITH_V38, schemaVersion: CURRENT_SCHEMA_VERSION })
    expect(decoded.ok && Object.keys(COVER_V39).filter((k) => k in (decoded.scenario as CurrentScenario).health), 'no default of the three').toEqual([])
  })

  it('a plan whose DISK label is 3 to 38 and that holds any of the three health answers is refused as a writer bug naming it; its version-39 twin opens, so the version clause alone refuses it (insight 152)', () => {
    for (const field of ['preMedicareCoverByPerson', 'couldJoinPlanAtWork', 'stoppedInvestmentIncome'] as const) {
      const plan = withCover(CURRENT, { [field]: COVER_V39[field] })
      expect(decodeScenario(asVersion(plan, 39)).ok, `${field}: the version-39 twin opens`).toBe(true)
      for (let label = 3; label <= 38; label++) {
        expect(decodeScenario(asVersion(plan, label)), `${label} ${field}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `health.${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  // The schema-v43 bump's own literal (health premiums taken from pay before tax).
  it('THE ABSOLUTE PIN AT 43: a plan labeled with the literal 43 opens in this build, the premiums taken before tax included', () => {
    const decoded = decodeScenario(asVersion(WITH_V43, 43))
    expect(decoded.ok, 'a version-43 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V43)
  })

  it('a version-42 plan opens under the current label with every field as it was: the 42 → 43 step writes no part', () => {
    const base = { ...WITH_V42, workingYearCost: TWO_PART_W }
    const decoded = decodeScenario(asVersion(base, 42))
    expect(decoded.ok && decoded.scenario).toEqual({ ...base, schemaVersion: CURRENT_SCHEMA_VERSION })
  })

  it('a plan whose DISK label is 23 to 42 and that holds premiums taken before tax, on a finished card or a started one, is refused as a writer bug naming it; its version-43 twin opens (insight 152)', () => {
    const started = { entryPeriod: 'month', premiumsReal: 10_800, pretaxPremiumsByPerson: [6_000, 0] } as const
    const { workingYearCost: _none, ...bare } = CURRENT
    for (const [field, plan] of [['workingYearCost', { ...CURRENT, workingYearCost: PRETAX_W }], ['workingYearCostStarted', { ...bare, workingYearCostStarted: started }]] as const) {
      expect(decodeScenario(asVersion(plan as CurrentScenario, 43)).ok, `${field}: the version-43 twin opens`).toBe(true)
      // 23 is the first label that writes both cards; an older one is refused for them already.
      for (let label = 23; label <= 42; label++) {
        expect(decodeScenario(asVersion(plan as CurrentScenario, label)), `${label} ${field}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `scenario.${field}.pretaxPremiumsByPerson: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('premiums taken before tax: dollars at or above 0, never more than the premiums together, never without them, and only on a figure typed in', () => {
    const AT = 'scenario.workingYearCost.pretaxPremiumsByPerson'
    const w = (mutate: (w: Obj) => void) => mutated(WITH_V43, (o) => mutate(o.workingYearCost as Obj))
    // All of the premiums is allowed, float dust of a month's figure times 12 included.
    for (const good of [[10_800, 0], [5_400, 5_400], [10_800.004, 0]]) expect(decodeScenario(w((x) => { x.pretaxPremiumsByPerson = good })).ok, String(good)).toBe(true)
    for (const bad of [[-1, 0], [null, 0], 6_000, ['6000', 0]]) expect(refusalOf(w((x) => { x.pretaxPremiumsByPerson = bad })), JSON.stringify(bad)).toContain(AT)
    expect(refusalOf(w((x) => { x.pretaxPremiumsByPerson = [6_000, 4_801] }))).toContain('together at most premiumsReal')
    expect(refusalOf(w((x) => { delete x.premiumsReal }))).toContain('never without premiumsReal')
    expect(refusalOf(mutated(WITH_V43, (o) => { o.workingYearCost = { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced', pretaxPremiumsByPerson: [6_000, 0] } }))).toContain(`${AT}: only meaningful when kind is 'entered'`)
    const half = (parts: unknown, premiumsReal?: number) => mutated(WITH_V43, (o) => { o.workingYearCostStarted = { entryPeriod: 'year', spendingReal: 5, ...(premiumsReal !== undefined ? { premiumsReal } : {}), pretaxPremiumsByPerson: parts } })
    expect(decodeScenario(half([6_000, 0], 10_800)).ok).toBe(true)
    expect(refusalOf(half([6_000, 0], 5_000))).toContain('workingYearCostStarted.pretaxPremiumsByPerson: together at most premiumsReal')
    expect(refusalOf(half([6_000, 0]))).toContain('workingYearCostStarted.pretaxPremiumsByPerson: never without premiumsReal')
  })

  it('each person’s cover is one of four kinds, and a price belongs only to a plan off the marketplace: $0 is an answer, one still owed is absent', () => {
    const covers = (v: unknown) => mutated(WITH_V39, (o) => { (o.health as Obj).preMedicareCoverByPerson = v })
    for (const kind of PRE_MEDICARE_COVER_KINDS) {
      expect(decodeScenario(covers([{ kind }, { kind: 'marketplace' }])).ok, `${kind}, no price`).toBe(true)
      for (const premiumMonthlyToday of [0, 420.5]) {
        const out = decodeScenario(covers([{ kind: 'marketplace' }, { kind, premiumMonthlyToday }]))
        if (kind === 'marketplace') expect(out).toEqual({ ok: false, reason: 'corrupt', detail: 'scenario.health.preMedicareCoverByPerson[1].premiumMonthlyToday: marketplace cover is priced by the quote, never by its own price' })
        else expect(out.ok, `${kind} at ${premiumMonthlyToday}`).toBe(true)
      }
    }
    // Never held against the people: a change on Family would make the plan impossible to save.
    expect(decodeScenario(covers([{ kind: 'cobra' }])).ok, 'one entry for two people').toBe(true)
    for (const v of [null, {}, 'cobra', 5]) expect(refusalOf(covers(v)), String(v)).toContain('health.preMedicareCoverByPerson: expected a list')
    expect(refusalOf(covers([null, { kind: 'cobra' }])), 'a hole').toContain('health.preMedicareCoverByPerson[0]')
    for (const kind of ['tricare', 'COBRA', '', null, undefined, 0]) expect(refusalOf(covers([{ kind: 'marketplace' }, { kind }])), String(kind)).toContain('health.preMedicareCoverByPerson[1].kind')
    for (const premiumMonthlyToday of [-1, null, '420', 1e13]) {
      expect(refusalOf(covers([{ kind: 'cobra', premiumMonthlyToday }])), String(premiumMonthlyToday)).toContain('health.preMedicareCoverByPerson[0].premiumMonthlyToday')
    }
  })

  it('a price or an income past what a number can hold is refused by name (JSON reads 1e999 as Infinity)', () => {
    const infinite = (path: string, set: (health: Obj) => void) => {
      const text = new TextDecoder().decode(mutated(WITH_V39, (o) => set(o.health as Obj))).replace('"BIG"', '1e999')
      expect(refusalOf(new TextEncoder().encode(text)), path).toContain(path)
    }
    infinite('health.preMedicareCoverByPerson[0].premiumMonthlyToday', (h) => { h.preMedicareCoverByPerson = [{ kind: 'cobra', premiumMonthlyToday: 'BIG' }] })
    infinite('health.stoppedInvestmentIncome', (h) => { h.stoppedInvestmentIncome = 'BIG' })
  })

  it('the two answers about the one who stopped: a yes or a no, and a yearly figure from $0 up', () => {
    const health = (field: string, v: unknown) => mutated(WITH_V39, (o) => { (o.health as Obj)[field] = v })
    for (const v of [true, false]) expect(decodeScenario(health('couldJoinPlanAtWork', v)).ok, String(v)).toBe(true)
    for (const v of ['no', 0, 1, null]) expect(refusalOf(health('couldJoinPlanAtWork', v)), String(v)).toContain('health.couldJoinPlanAtWork')
    expect(decodeScenario(health('stoppedInvestmentIncome', 0)).ok, '$0 is an answer').toBe(true)
    for (const v of [-1, null, '4000', 1e13]) expect(refusalOf(health('stoppedInvestmentIncome', v)), String(v)).toContain('health.stoppedInvestmentIncome')
  })

  // The schema-v51 bump's own literal (a yearly cost typed on a home sale). Under a reverted constant (50) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 51: a plan labeled with the literal 51 decodes as version 51, a home sale’s yearly costs included', () => {
    const decoded = decodeScenario(asVersion(WITH_V51, 51))
    expect(decoded.ok, 'a version-51 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V51)
  })

  // The schema-v52 bump's own literal (pay from a later year on). Under a reverted constant (51) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 52: a plan labeled with the literal 52 decodes as version 52, changes of pay included', () => {
    const decoded = decodeScenario(asVersion(WITH_V52, 52))
    expect(decoded.ok, 'a version-52 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V52)
  })

  // The schema-v53 bump's own literal (when a person plans to stop). Under a reverted constant (52) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 53: a plan labeled with the literal 53 decodes as version 53, a stop planned either way included', () => {
    for (const plan of [WITH_V53, withStop(WITH_V52, { year: 2030, month: 1 })]) {
      const decoded = decodeScenario(asVersion(plan, 53))
      expect(decoded.ok, 'a version-53 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(53)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario).toEqual(plan)
    }
  })

  it('a planned stop: a whole age from 1 to 120, or a whole year and a month, and only for someone still working; one already passed still opens', () => {
    const at = 'people[1].plannedStop'
    for (const [stop, words] of [
      [{ age: 63.5 }, `${at}.age: expected an integer`],
      [{ age: null }, `${at}.age: expected an integer`],
      [{ age: '64' }, `${at}.age: expected an integer`],
      [{ age: 0 }, `${at}.age: expected an age from 1 to 120`],
      [{ age: 121 }, `${at}.age: expected an age from 1 to 120`],
      [{ age: 64, year: 2030, month: 1 }, `${at}: expected an age or a month and year, never both`],
      [{ age: 64, month: 1 }, `${at}: expected an age or a month and year, never both`],
      [{ year: 2030 }, `${at}.month: expected an integer`],
      [{ month: 1 }, `${at}.year: expected an integer`],
      [{ year: 2030.5, month: 1 }, `${at}.year: expected an integer`],
      [{ year: 2030, month: 1.5 }, `${at}.month: expected an integer`],
      [{ year: 2030, month: 0 }, `${at}.month: expected a month, 1 to 12`],
      [{ year: 2030, month: 13 }, `${at}.month: expected a month, 1 to 12`],
      [{}, `${at}: expected an age, or a month and year`],
      [{ age: 64, day: 1 }, `${at}.day: a planned stop is an age, or a month and year, and nothing else`],
      [64, `${at}: expected an object`],
      [null, `${at}: expected an object`],
    ] as const) {
      expect(refusalOf(mutated(WITH_V52, (o) => { (o.people as Obj[])[1]!.plannedStop = stop })), JSON.stringify(stop)).toContain(words)
    }
    for (const stop of [{ age: 64 }, { year: 2030, month: 1 }]) {
      expect(refusalOf(mutated(WITH_V52, (o) => { (o.people as Obj[])[0]!.plannedStop = stop }))).toContain('people[0].plannedStop: only someone still working')
    }
    for (const passed of [{ age: 30 }, { year: 2001, month: 12 }]) expect(decodeScenario(encodeScenario(withStop(WITH_V52, passed))).ok, JSON.stringify(passed)).toBe(true)
  })

  it('a plan whose DISK label is 23, 45 or 52 and that holds a planned stop is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[52, WITH_V52], [45, WITH_V45], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion(withStop(plan, { age: 64 }), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `people[1].plannedStop: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('changes of pay: at least one, their years rising, each above $0, and only for someone still working', () => {
    const at = 'people[1].paySteps'
    for (const [steps, words] of [
      [[], `${at}: expected at least one change`],
      [{}, `${at}: expected at least one change`],
      [null, `${at}: expected at least one change`],
      [[{ fromYear: 2030.5, payReal: 1 }], `${at}[0].fromYear`],
      [[{ fromYear: 2030, payReal: 1 }, { fromYear: 2030, payReal: 2 }], `${at}[1].fromYear: the changes must be in order`],
      [[{ fromYear: 2031, payReal: 1 }, { fromYear: 2030, payReal: 2 }], `${at}[1].fromYear: the changes must be in order`],
      [[{ fromYear: 2030 }], `${at}[0].payReal`],
      [[{ fromYear: 2030, payReal: null }], `${at}[0].payReal`],
      [[{ fromYear: 2030, payReal: -1 }], `${at}[0].payReal`],
      [[{ fromYear: 2030, payReal: 0 }], `${at}[0].payReal: a change of pay is above $0`],
    ] as const) {
      expect(refusalOf(mutated(WITH_V51, (o) => { (o.people as Obj[])[1]!.paySteps = steps })), JSON.stringify(steps)).toContain(words)
    }
    expect(refusalOf(mutated(WITH_V51, (o) => { (o.people as Obj[])[0]!.paySteps = V52_PAY }))).toContain('people[0].paySteps: only someone still working')
    expect(decodeScenario(encodeScenario(withPay(WITH_V51, [{ fromYear: 1999, payReal: 5 }]))).ok, 'a year already past still opens').toBe(true)
  })

  it('a plan whose DISK label is 23, 45 or 51 and that holds a change of pay is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[51, WITH_V51], [45, WITH_V45], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion(withPay(plan, V52_PAY), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `people[1].paySteps: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a home sale’s cost carries its sale and its side together, and a side this build knows', () => {
    const at = (WITH_V50.purchases ?? []).length
    const cost = (edit: (p: Obj) => void) => mutated(WITH_V51, (o) => edit((o.purchases as Obj[])[at]!))
    expect(refusalOf(cost((p) => { delete p.saleId }))).toContain(`purchases[${at}].saleId`)
    expect(refusalOf(cost((p) => { delete p.saleSide }))).toContain(`purchases[${at}].saleSide`)
    expect(refusalOf(cost((p) => { p.saleSide = 'during' }))).toContain(`purchases[${at}].saleSide`)
    expect(refusalOf(cost((p) => { p.saleId = 7 }))).toContain(`purchases[${at}].saleId`)
  })

  it('a plan whose DISK label is 30 to 50 and that holds a home sale’s cost, in the plan or in a kept what-if, is refused as a writer bug naming it (insight 152)', () => {
    const cost = SALE_COSTS[0]!
    const { saleSide: _side, ...sale } = cost
    const { saleId: _sale, ...side } = cost
    for (const [one, field] of [[sale, 'saleId'], [side, 'saleSide']] as const) {
      const inPlan = asVersion({ ...WITH_V30, purchases: [one] } as CurrentScenario, 50)
      expect(refusalOf(inPlan)).toContain(`purchases[0].${field}: a plan saved as version 50`)
      const kept = { ...WITH_V30, keptWhatIfs: [{ id: 'wi-51', name: 'One', levers: [{ kind: 'new-purchase', purchase: one }] }] } as CurrentScenario
      expect(refusalOf(asVersion(kept, 50))).toContain(`keptWhatIfs[0].levers[0].purchase.${field}: a plan saved as version 50`)
    }
    expect(refusalOf(asVersion({ ...WITH_V30, purchases: [cost] }, 30))).toContain('purchases[0].saleId: a plan saved as version 30')
  })

  // The schema-v50 bump's own literal (what investing costs, and a deposit not deducted). Under a reverted constant (49) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 50: a plan labeled with the literal 50 decodes as version 50, both answers included', () => {
    const decoded = decodeScenario(asVersion(WITH_V50, 50))
    expect(decoded.ok, 'a version-50 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V50)
  })

  it('what investing costs: 0 is kept as an answer, and only a percent from 0 to 10 opens', () => {
    const cost = (v: unknown) => mutated(WITH_V50, (o) => { o.investingCostPct = v })
    for (const v of [0, 0.04, 3, 10]) {
      const decoded = decodeScenario(cost(v))
      expect(decoded.ok && (decoded.scenario as CurrentScenario).investingCostPct, String(v)).toBe(v)
    }
    for (const v of [-0.01, 10.01, '1', null, {}]) expect(refusalOf(cost(v)), JSON.stringify(v)).toContain('scenario.investingCostPct: expected a percent')
  })

  it('whether a deposit is deducted: yes or no, on a traditional IRA alone, with or without its deposit, and never on an account a what-if adds', () => {
    const at = WITH_V50.enteredAccounts.length - 1
    const account = (edit: Obj) => mutated(WITH_V50, (o) => { (o.enteredAccounts as Obj[])[at] = { ...V50_IRA, ...edit } })
    expect(decodeScenario(account({ depositDeducted: true })).ok).toBe(true)
    expect(decodeScenario(account({ annualContribution: undefined })).ok, 'a plan moved to a new year can drop the figure').toBe(true)
    for (const v of ['no', 0, null]) expect(refusalOf(account({ depositDeducted: v })), String(v)).toContain('depositDeducted')
    for (const kind of ['401k', '403b', 'roth-401k', 'roth-ira', 'hsa']) expect(refusalOf(account({ kind })), kind).toContain('only a traditional IRA')
    const added = mutated(WITH_V50, (o) => {
      const { annualContribution, depositDeducted } = V50_IRA
      o.keptWhatIfs = [{ id: 'wi-50', name: 'IRA', levers: [{ kind: 'new-account', account: { id: 'a-50', ownerIndex: 0, kind: 'traditional-ira', valueToday: 0, manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 }, annualContribution, depositDeducted } }] }]
    })
    expect(refusalOf(added)).toContain('depositDeducted')
  })

  it('a plan whose DISK label is 25 to 49 and that holds either answer is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[49, WITH_V49], [48, WITH_V48], [25, WITH_V25]] as const) {
      const why = `: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`
      expect(refusalOf(asVersion({ ...plan, investingCostPct: 0 } as CurrentScenario, label)), String(label)).toBe(`scenario.investingCostPct${why}`)
      const n = plan.enteredAccounts.length
      expect(refusalOf(asVersion({ ...plan, enteredAccounts: [...plan.enteredAccounts, V50_IRA] } as CurrentScenario, label)), String(label)).toBe(`enteredAccounts[${n}].depositDeducted${why}`)
    }
  })

  // The schema-v49 bump's own literal (one of the two has passed). Under a reverted constant (48) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 49: a plan labeled with the literal 49 decodes as version 49, who passed included', () => {
    const decoded = decodeScenario(asVersion(WITH_V49, 49))
    expect(decoded.ok, 'a version-49 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V49)
  })

  // The schema-v48 bump's own literal (his own rates). Under a reverted constant (47) every save fails its round trip.
  it('THE ABSOLUTE PIN AT 48: a plan labeled with the literal 48 decodes as version 48, his three rates included', () => {
    const decoded = decodeScenario(asVersion(WITH_V48, 48))
    expect(decoded.ok, 'a version-48 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V48)
  })

  it('his rates: any one alone, never an empty record, never a figure the engine can’t run', () => {
    const refused = (rates: unknown) => refusalOf(mutated(WITH_V48, (o) => { o.ownRates = rates }))
    for (const rates of [{ stockPct: 7 }, { bondPct: -1 }, { inflationPct: 1 }, { inflationPct: 6 }]) {
      expect(decodeScenario(mutated(WITH_V48, (o) => { o.ownRates = rates })).ok, JSON.stringify(rates)).toBe(true)
    }
    expect(refused({})).toContain('scenario.ownRates: expected at least one rate')
    expect(refused(7)).toContain('scenario.ownRates')
    for (const [rates, path] of [[{ stockPct: '7' }, 'stockPct'], [{ stockPct: 31 }, 'stockPct'], [{ bondPct: -11 }, 'bondPct'], [{ inflationPct: 0.9 }, 'inflationPct'], [{ inflationPct: 6.1 }, 'inflationPct'], [{ inflationPct: null }, 'inflationPct']] as const) {
      expect(refused(rates), JSON.stringify(rates)).toContain(`scenario.ownRates.${path}: expected a percent`)
    }
  })

  it('the codec’s inflation ends are the engine’s own, so no saved plan is one it refuses to run', () => {
    expect(OWN_RATE_FIELD_BOUNDS.inflationPct.min / 100).toBe(ENGINE_MIN_INFLATION_RATE)
    expect(OWN_RATE_FIELD_BOUNDS.inflationPct.max / 100).toBe(ENGINE_MAX_INFLATION_RATE)
  })

  it('a plan whose DISK label is 25 to 47 and that holds his rates is refused as a writer bug naming them (insight 152)', () => {
    const { ownRates } = WITH_V48
    expect(decodeScenario(asVersion(WITH_V48, 47))).toEqual({
      ok: false,
      reason: 'corrupt',
      detail: 'scenario.ownRates: a plan saved as version 47 cannot carry it — no build that writes version 47 writes it (writer bug)',
    })
    expect(refusalOf(asVersion({ ...WITH_V25, ownRates } as CurrentScenario, 25))).toContain('scenario.ownRates')
  })

  // The schema-v40 bump's own literal (net worth over time).
  it('THE ABSOLUTE PIN AT 40: a plan labeled with the literal 40 opens in this build, both home figures included', () => {
    const decoded = decodeScenario(asVersion(WITH_V40, 40))
    expect(decoded.ok, 'a version-40 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V40)
  })

  it('the home figures: from $0, with the day entered; no next home on a closed sale, a gift, or the sale once everyone still living is in a care home', () => {
    const refused = (edit: (o: Obj) => void) => refusalOf(mutated(WITH_V40, edit))
    const zero = decodeScenario(mutated(WITH_V40, (o) => { (o.homeKept as Obj).worthReal = 0 }))
    expect(zero.ok).toBe(true)
    expect(refused((o) => { (o.homeKept as Obj).worthReal = -1 })).toContain('homeKept.worthReal')
    expect(refused((o) => { delete (o.homeKept as Obj).asOf })).toContain('homeKept.asOf')
    expect(refused((o) => { o.homeKept = 350_000 })).toContain('homeKept')
    const items = (o: Obj) => o.oneTimeInflows as Obj[]
    const at = WITH_V40.oneTimeInflows!.findIndex((i) => i.kind === 'homeSale')
    const gift = WITH_V40.oneTimeInflows!.findIndex((i) => i.kind === 'gift')
    expect(refused((o) => { items(o)[at]!.nextHomeReal = -1 })).toContain('nextHomeReal')
    expect(refused((o) => { Object.assign(items(o)[at]!, { closed: true, amountReal: 0 }) })).toContain('nextHomeReal: the next home of a closed sale')
    expect(refused((o) => { items(o)[gift]!.nextHomeReal = 1 })).toContain('nextHomeReal: only a home sale')
    const care = { homeSale: { soldForReal: 600_000, amountReal: 450_000, paidDollars: 150_000, mainHome: true, nextHomeReal: 1 } }
    expect(refused((o) => { o.oneTimeInflows = items(o).filter((i) => i.kind !== 'homeSale'); o.careHomeChanges = care })).toContain('buys no next home')
  })

  it('a plan whose DISK label is 25 to 39 and that holds either figure is refused as a writer bug naming it (insight 152)', () => {
    const { homeKept, ...nextOnly } = WITH_V40
    const at = WITH_V40.oneTimeInflows!.findIndex((i) => i.kind === 'homeSale')
    for (const [plan, path] of [[{ ...WITH_V39, homeKept }, 'scenario.homeKept'], [nextOnly, `scenario.oneTimeInflows[${at}].nextHomeReal`]] as const) {
      expect(decodeScenario(asVersion(plan as CurrentScenario, 39))).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `${path}: a plan saved as version 39 cannot carry it — no build that writes version 39 writes it (writer bug)`,
      })
    }
    expect(refusalOf(asVersion({ ...WITH_V25, homeKept } as CurrentScenario, 25))).toContain('scenario.homeKept')
  })

  // The schema-v41 bump's own literal (life insurance).
  it('THE ABSOLUTE PIN AT 41: a plan labeled with the literal 41 opens in this build, both policies included', () => {
    const decoded = decodeScenario(asVersion(WITH_V41, 41))
    expect(decoded.ok, 'a version-41 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V41)
  })

  it('life insurance: one whole entry per person, at least one a policy; a policy that has already ended still opens', () => {
    const POLICY = { amount: 500_000, ends: 'age', endsAtAge: 75, paysOther: true }
    const list = (...entries: unknown[]) => refusalOf(mutated(WITH_V41, (o) => { o.lifeInsuranceByPerson = entries }))
    expect(list(null, null)).toContain('no policy')
    expect(list(POLICY)).toContain('exactly 2 entries')
    for (const [edit, words] of [[{ amount: 0 }, 'above $0'], [{ ends: 'soon' }, 'ends'], [{ endsAtAge: undefined }, 'endsAtAge'], [{ endsAtAge: 2045 }, 'whole age in [1, 119]'], [{ endsAtAge: 70.5 }, 'endsAtAge'], [{ ends: 'never' }, 'endsAtAge'], [{ paysOther: undefined }, 'paysOther']] as const) {
      expect(list({ ...POLICY, ...edit }, null), JSON.stringify(edit)).toContain(words)
    }
    // An age behind them, and cover from a job on someone who has stopped: a birthday or another card makes either true.
    const ended = decodeScenario(mutated(WITH_V41, (o) => { o.lifeInsuranceByPerson = [{ ...POLICY, endsAtAge: 40 }, { amount: 1, ends: 'work', paysOther: true }] }))
    expect(ended.ok).toBe(true)
  })

  it('a plan whose DISK label is 25 to 40 and that holds a policy is refused as a writer bug naming it (insight 152)', () => {
    const plan = { ...WITH_V25, lifeInsuranceByPerson: WITH_V41.lifeInsuranceByPerson } as CurrentScenario
    for (const label of [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40]) {
      expect(decodeScenario(asVersion(plan, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.lifeInsuranceByPerson: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v42 bump's own literal (lane tax-b5).
  it('THE ABSOLUTE PIN AT 42: a plan labeled with the literal 42 opens in this build, each question answered, blank or $0', () => {
    for (const taxDeductions of [
      WITH_V42.taxDeductions!,
      {},
      { propertyTax: { amount: 0 } },
      { propertyTax: { amount: 9_000.5, inExpenses: false }, giving: { amount: 6_000 } },
      { homeLoanIds: [] },
    ]) {
      const plan = { ...WITH_V42, taxDeductions }
      const decoded = decodeScenario(asVersion(plan, 42))
      expect(decoded.ok, 'a version-42 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario).toEqual(plan)
    }
  })

  // The schema-v47 bump's own literal (the set withdrawals).
  it('THE ABSOLUTE PIN AT 47: a plan labeled with the literal 47 opens in this build, the set withdrawals in the plan and in a kept what-if', () => {
    const decoded = decodeScenario(asVersion(WITH_V47, 47))
    expect(decoded.ok, 'a version-47 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V47)
  })

  it('a set withdrawal: a kind of account, whose for pre-tax alone, a figure above $0, whole years, never two in one year from the same accounts; a list is never empty', () => {
    const at = 'scenario.setWithdrawals'
    const [first, , roth] = SET_LIST
    for (const [list, field] of [
      [{}, `${at}: `],
      [[], `${at}: an empty list`],
      [[{ ...roth, pot: 'hsa' }], `${at}[0].pot`],
      [[{ ...first, personIndex: undefined }], `${at}[0].personIndex`],
      [[{ ...first, personIndex: 2 }], `${at}[0].personIndex: expected an index into people`],
      [[{ ...roth, personIndex: 0 }], `${at}[0].personIndex`],
      [[{ ...roth, amountReal: 0 }], `${at}[0].amountReal`],
      [[{ ...roth, amountReal: null }], `${at}[0].amountReal`],
      [[{ ...roth, firstYear: 2030.5 }], `${at}[0].firstYear`],
      [[{ ...roth, years: 0 }], `${at}[0].years`],
      [[roth, { ...roth, firstYear: 2037 }], `${at}[1]: shares a year`],
    ] as const) {
      expect(refusalOf(mutated(WITH_V47, (o) => { o.setWithdrawals = list })), JSON.stringify(list)).toContain(field)
    }
    // The next year, and the other person's in the same one, are fine.
    expect(decodeScenario(mutated(WITH_V47, (o) => { o.setWithdrawals = [roth, { ...roth, firstYear: 2038 }] })).ok).toBe(true)
    const lever = (choice: unknown) => refusalOf(mutated(WITH_V47, (o) => { o.keptWhatIfs = [{ id: 'k', name: 'k', levers: [{ kind: 'set-withdrawals', choice }] }] }))
    expect(lever({ kind: 'list', list: [] })).toContain('keptWhatIfs[0].levers[0].choice.list: an empty list')
    expect(lever({ kind: 'none', list: SET_LIST })).toContain('keptWhatIfs[0].levers[0].choice.list')
    expect(lever({ kind: 'some' })).toContain('keptWhatIfs[0].levers[0].choice.kind')
  })

  it('a plan whose DISK label is 23, 37 or 46 and that holds a set withdrawal, in the plan or in a kept what-if, is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[46, WITH_V46], [37, WITH_V37], [23, WITH_V23]] as const) {
      const kept = plan.keptWhatIfs ?? []
      for (const [more, where] of [
        [{ setWithdrawals: SET_LIST }, 'scenario.setWithdrawals'],
        [{ keptWhatIfs: [...kept, WITH_V47.keptWhatIfs!.at(-1)!] }, `keptWhatIfs[${kept.length}].levers[0]`],
      ] as const) {
        expect(decodeScenario(asVersion({ ...plan, ...more }, label)), `${label} ${where}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${where}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('what they may deduct: dollars of $0 or more, a yes or no, ids in a list, and marks that are true or absent', () => {
    const withEdit = (edit: Obj) => mutated(WITH_V42, (o) => { o.taxDeductions = { ...(o.taxDeductions as Obj), ...edit } })
    for (const [edit, field] of [
      [{ propertyTax: 9_000 }, 'scenario.taxDeductions.propertyTax: expected an object'],
      [{ propertyTax: { amount: -1 } }, 'scenario.taxDeductions.propertyTax.amount'],
      [{ propertyTax: { inExpenses: true } }, 'scenario.taxDeductions.propertyTax.amount'],
      [{ propertyTax: { amount: 9_000, inExpenses: 'yes' } }, 'scenario.taxDeductions.propertyTax.inExpenses'],
      [{ giving: { amount: null } }, 'scenario.taxDeductions.giving.amount'],
      [{ giving: { amount: 6_000, fromIra: false } }, 'scenario.taxDeductions.giving.fromIra'],
      [{ homeLoanIds: 'loan-1' }, 'scenario.taxDeductions.homeLoanIds'],
      [{ homeLoanIds: ['loan-1', 7] }, 'scenario.taxDeductions.homeLoanIds[1]'],
      [{ medical: false }, 'scenario.taxDeductions.medical'],
      [{ care: 1 }, 'scenario.taxDeductions.care'],
    ] as const) {
      expect(refusalOf(withEdit(edit)), JSON.stringify(edit)).toContain(field)
    }
    expect(refusalOf(mutated(WITH_V42, (o) => { o.taxDeductions = [] }))).toContain('scenario.taxDeductions: expected an object')
  })

  it('a plan whose DISK label is 23, 29, 37 or 41 and that holds what they may deduct is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[41, WITH_V41], [37, WITH_V37], [29, WITH_V29], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion({ ...plan, taxDeductions: { medical: true } }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.taxDeductions: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v44 bump's own literal (Estate → Flowchart).
  it('THE ABSOLUTE PIN AT 44: a plan labeled with the literal 44 opens in this build, its heirs with typed shares or equal ones', () => {
    for (const heirs of [
      WITH_V44.heirs!,
      [{ id: 'a' }],
      [{ id: 'a', name: 'Riley' }, { id: 'b' }, { id: 'c', name: 'Riley' }],
      [{ id: 'a', sharePercent: 33.33 }, { id: 'b', sharePercent: 33.33 }, { id: 'c', sharePercent: 33.34 }],
      [{ id: 'a', sharePercent: 100 }],
    ]) {
      const plan = { ...WITH_V44, heirs }
      const decoded = decodeScenario(asVersion(plan, 44))
      expect(decoded.ok, 'a version-44 save must open in this build and in every later one').toBe(true)
      if (!decoded.ok) return
      expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
      expect(decoded.droppedAtoms).toEqual([])
      expect(decoded.scenario).toEqual(plan)
    }
  })

  it('heirs: at least one, each with an id and no blank name, a share for all or none, and shares that add to exactly 100', () => {
    for (const [heirs, words] of [
      [[], 'scenario.heirs: expected at least one heir'],
      [{}, 'scenario.heirs'],
      [['Riley'], 'scenario.heirs[0]: expected an object'],
      [[{ name: 'Riley' }], 'scenario.heirs[0].id'],
      [[{ id: 'a' }, { id: 'a' }], 'scenario.heirs[1].id: "a" is already'],
      [[{ id: 'a', name: ' ' }], 'scenario.heirs[0].name'],
      [[{ id: 'a', name: null }], 'scenario.heirs[0].name'],
      [[{ id: 'a', sharePercent: 0 }, { id: 'b', sharePercent: 100 }], 'scenario.heirs[0].sharePercent'],
      [[{ id: 'a', sharePercent: '60' }, { id: 'b', sharePercent: 40 }], 'scenario.heirs[0].sharePercent'],
      [[{ id: 'a', sharePercent: 33.333 }, { id: 'b', sharePercent: 66.667 }], 'scenario.heirs[0].sharePercent'],
      [[{ id: 'a', sharePercent: 60 }, { id: 'b' }], 'a share for every heir, or for none'],
      [[{ id: 'a', sharePercent: 60 }, { id: 'b', sharePercent: 30 }], 'the shares add to 90, not 100'],
      [[{ id: 'a', sharePercent: 60 }, { id: 'b', sharePercent: 40.01 }], 'the shares add to 100.01, not 100'],
    ] as const) {
      expect(refusalOf(mutated(WITH_V44, (o) => { o.heirs = heirs })), JSON.stringify(heirs)).toContain(words)
    }
  })

  it('a plan whose DISK label is 23, 29, 37, 42 or 43 and that holds heirs is refused as a writer bug naming them (insight 152)', () => {
    for (const [label, plan] of [[43, WITH_V43], [42, WITH_V42], [37, WITH_V37], [29, WITH_V29], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion({ ...plan, heirs: [{ id: 'a' }] }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.heirs: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v45 bump's own literal (lane savesteps).
  it('THE ABSOLUTE PIN AT 45: a plan labeled with the literal 45 opens in this build, an account’s later deposits included', () => {
    const decoded = decodeScenario(asVersion(WITH_V45, 45))
    expect(decoded.ok, 'a version-45 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V45)
  })

  it('an account’s later deposits: at least one, their years rising, figures of $0 or more, and an employer’s only where its kind has one', () => {
    const account = (kind: string, depositSteps: unknown) =>
      mutated(WITH_V44, (o) => {
        const { basis: _b, yieldForm: _y, inherited: _i, annualContribution: _o, employerMatchAnnual: _m, hsaEmployerAnnual: _h, depositPeriod: _p, ...a } = (o.enteredAccounts as Obj[])[0]!
        ;(o.enteredAccounts as Obj[])[0] = { ...a, kind, depositSteps }
      })
    const at = 'enteredAccounts[0].depositSteps'
    for (const [kind, steps, words] of [
      ['401k', [], `${at}: expected at least one change`],
      ['401k', {}, `${at}: expected at least one change`],
      ['401k', [{ fromYear: 2030.5, annualContribution: 1 }], `${at}[0].fromYear`],
      ['401k', [{ fromYear: 2030, annualContribution: 1 }, { fromYear: 2030, annualContribution: 2 }], `${at}[1].fromYear: the changes must be in order`],
      ['401k', [{ fromYear: 2031, annualContribution: 1 }, { fromYear: 2030, annualContribution: 2 }], `${at}[1].fromYear: the changes must be in order`],
      ['401k', [{ fromYear: 2030 }], `${at}[0].annualContribution`],
      ['401k', [{ fromYear: 2030, annualContribution: -1 }], `${at}[0].annualContribution`],
      ['401k', [{ fromYear: 2030, annualContribution: 1, employerMatchAnnual: null }], `${at}[0].employerMatchAnnual`],
      ['401k', [{ fromYear: 2030, annualContribution: 1, hsaEmployerAnnual: 1 }], `${at}[0].hsaEmployerAnnual`],
      ['roth-ira', [{ fromYear: 2030, annualContribution: 1, employerMatchAnnual: 1 }], `${at}[0].employerMatchAnnual`],
      ['hsa', [{ fromYear: 2030, annualContribution: 1, employerMatchAnnual: 1 }], `${at}[0].employerMatchAnnual`],
      ['inherited-ira', V45_STEPS, at],
    ] as const) {
      expect(refusalOf(account(kind, steps)), JSON.stringify([kind, steps])).toContain(words)
    }
    for (const [kind, employer] of [['401k', 'employerMatchAnnual'], ['403b', 'employerMatchAnnual'], ['roth-401k', 'employerMatchAnnual'], ['hsa', 'hsaEmployerAnnual']] as const) {
      expect(decodeScenario(account(kind, [{ fromYear: 2030, annualContribution: 0, [employer]: 500 }])).ok, kind).toBe(true)
    }
  })

  it('a plan whose DISK label is 23, 29, 37 or 44 and that holds an account’s later deposits is refused as a writer bug naming it (insight 152)', () => {
    for (const [label, plan] of [[44, WITH_V44], [37, WITH_V37], [29, WITH_V29], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion(withSteps(plan, V45_STEPS, 1), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `enteredAccounts[1].depositSteps: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v46 bump's own literal (what past months cost).
  it('THE ABSOLUTE PIN AT 46: a plan labeled with the literal 46 opens in this build, its past months byte for byte', () => {
    const decoded = decodeScenario(asVersion(WITH_V46, 46))
    expect(decoded.ok, 'a version-46 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V46)
  })

  it('what past months cost: each number, name and month checked, each list with its limit, and no amount without its category', () => {
    const category = (edit: Obj) => mutated(WITH_V46, (o) => { Object.assign(((o.pastSpending as Obj).categories as Obj[])[1]!, edit) })
    const month = (edit: Obj) => mutated(WITH_V46, (o) => { Object.assign(((o.pastSpending as Obj).months as Obj[])[1]!, edit) })
    const whole = (edit: Obj) => mutated(WITH_V46, (o) => { o.pastSpending = { ...(o.pastSpending as Obj), ...edit } })
    for (const [bytes, field] of [
      [category({ n: 0 }), 'categories[1].n: expected 1 or more'],
      [category({ n: 1.5 }), 'categories[1].n: expected an integer'],
      [category({ n: 1 }), "categories[1].n: 1 is another category's"],
      [category({ name: '  ' }), 'categories[1].name: a name is never blank'],
      [category({ name: 'x'.repeat(201) }), 'categories[1].name: 201 characters'],
      [category({ lineId: 'line-1' }), "categories[1]: a category is a line's or the medical costs', never both"],
      [category({ hidden: false }), 'categories[1].hidden: expected true'],
      [mutated(WITH_V46, (o) => { ((o.pastSpending as Obj).categories as Obj[])[2]!.medical = true }), 'categories[2].medical: another category'],
      [month({ month: '2026-13' }), 'months[1].month: expected a month'],
      [month({ month: '2026-1' }), 'months[1].month: expected a month'],
      [month({ month: '2026-10' }), 'months[1].month: 2026-10 is here twice'],
      [month({ finished: false }), 'months[1].finished: expected true'],
      [month({ spent: [[1]] }), 'months[1].spent[0]: expected a category'],
      [month({ spent: [[3, 10]] }), 'months[1].spent[0]: no category has the number 3'],
      [month({ spent: [[1, 10], [1, 20]] }), 'months[1].spent[1]: the category 1 is in this month twice'],
      [month({ spent: [[1, 10.5]] }), 'months[1].spent[0]: expected whole dollars'],
      [month({ spent: [[1, -1]] }), 'months[1].spent[0]: expected whole dollars'],
      [month({ spent: [[1, null]] }), 'months[1].spent[0]: expected whole dollars'],
      [month({ spent: [[1, 1_000_000_001]] }), 'months[1].spent[0]: expected whole dollars'],
      [whole({ categories: Array.from({ length: 201 }, (_, i) => ({ n: i + 1, name: 'x' })) }), 'categories: 201, over the 200 limit'],
      [whole({ months: Array.from({ length: 1_201 }, (_, i) => ({ month: `${1900 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, spent: [] })) }), 'months: 1201, over the 1200 limit'],
      [whole({ months: null }), 'months: expected an array'],
    ] as const) {
      expect(refusalOf(bytes), field).toContain(`scenario.pastSpending.${field}`)
    }
  })

  it('a plan whose DISK label is 23, 37, 41 or 45 and that holds past months is refused as a writer bug naming them (insight 152)', () => {
    for (const [label, plan] of [[45, WITH_V45], [41, WITH_V41], [37, WITH_V37], [23, WITH_V23]] as const) {
      expect(decodeScenario(asVersion({ ...plan, pastSpending: WITH_V46.pastSpending! }, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.pastSpending: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  // The schema-v28 bump's own literal (a loan that starts later).
  it('THE ABSOLUTE PIN AT 28: a plan labeled with the literal 28 opens in this build, a loan that starts later in the plan and in a kept what-if', () => {
    const decoded = decodeScenario(asVersion(WITH_V28, 28))
    expect(decoded.ok, 'a version-28 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V28)
    expect(refusalOf(mutated(WITH_V28, (o) => { (o.loans as Obj[]).at(-1)!.startsThen = false }))).toContain('.startsThen: expected true')
  })

  it('a plan whose DISK label is 23 to 27 and that holds a loan that starts later is refused as a writer bug naming it (insight 152)', () => {
    const plan = { ...WITH_V23, loans: [...(WITH_V23.loans ?? []), LATER_LOAN] }
    const at = (WITH_V23.loans ?? []).length
    for (const label of [23, 24, 25, 26, 27]) {
      expect(decodeScenario(asVersion(plan, label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `loans[${at}].startsThen: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
    const kept = { ...WITH_V25, keptWhatIfs: [{ id: 'wi-28', name: 'One', levers: [{ kind: 'new-loan', loan: LATER_LOAN }] }] } as CurrentScenario
    const out = decodeScenario(asVersion(kept, 27))
    expect(out.ok ? '' : 'detail' in out ? out.detail : '').toContain('keptWhatIfs[0].levers[0].loan.startsThen: a plan saved as version 27')
  })

  // The schema-v27 bump's own literal (the what-if tray's loan levers).
  it('THE ABSOLUTE PIN AT 27: a plan labeled with the literal 27 opens in this build, both loan levers included', () => {
    const decoded = decodeScenario(asVersion(WITH_V27, 27))
    expect(decoded.ok, 'a version-27 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario).toEqual(WITH_V27)
  })

  it('a plan whose DISK label is 23, 24 or 26 (the step before) and that holds a loan lever is refused as a writer bug naming it — its version-27 twin opens (insight 152)', () => {
    const k = WITH_V26.keptWhatIfs!.length
    for (const lever of LEVERS_V27) {
      const plan = { ...WITH_V26, keptWhatIfs: [...WITH_V26.keptWhatIfs!, { id: 'wi-27', name: 'One', levers: [lever] }] }
      expect(decodeScenario(asVersion(plan, 27)).ok, `${lever.kind}: the version-27 twin opens`).toBe(true)
      expect(decodeScenario(asVersion(plan, 26)), lever.kind).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `keptWhatIfs[${k}].levers[0].kind: a plan saved as version 26 cannot carry it — no build that writes version 26 writes it (writer bug)`,
      })
      const older = decodeScenario(asVersion({ ...WITH_V23, keptWhatIfs: [{ id: 'wi-27', name: 'One', levers: [lever] }] }, 23))
      expect(older.ok ? '' : 'detail' in older ? older.detail : '').toContain('a plan saved as version 23')
      const middle = decodeScenario(asVersion({ ...WITH_V24, keptWhatIfs: [{ id: 'wi-27', name: 'One', levers: [lever] }] }, 24))
      expect(middle.ok ? '' : 'detail' in middle ? middle.detail : '').toContain('a plan saved as version 24')
    }
  })

  it('a loan lever changes something, and a new loan is checked as the plan’s own', () => {
    const at = WITH_V26.keptWhatIfs!.length
    const lever = (i: number, edit: (l: Obj) => void) => refusalOf(mutated(WITH_V27, (o) => edit(((o.keptWhatIfs as Obj[])[at]!.levers as Obj[])[i]!)))
    expect(lever(0, (l) => { delete l.monthlyPayment; delete l.payoffYear })).toContain('changes the payment, the payoff year, or both')
    expect(lever(0, (l) => { l.monthlyPayment = 0 })).toContain('.monthlyPayment')
    expect(lever(0, (l) => { l.payoffYear = 2036.5 })).toContain('.payoffYear')
    expect(lever(0, (l) => { l.loanId = '' })).toContain('.loanId')
    expect(lever(1, (l) => { delete (l.loan as Obj).id })).toContain('.loan.id')
    expect(lever(1, (l) => { (l.loan as Obj).interestRate = 6 })).toContain('.loan.interestRate')
    const twice = mutated(WITH_V27, (o) => { ((o.keptWhatIfs as Obj[])[at]!.levers as Obj[]).push({ kind: 'loan', loanId: 'loan-mortgage', payoffYear: 2030 }) })
    expect(refusalOf(twice)).toContain('a second loan lever on the same target')
  })

  it('a plan whose DISK label is 22 or 23 and that holds a version-24 field is refused as a writer bug naming the field — its version-24 twin opens (insight 152)', () => {
    const at = WITH_V23.incomeStreams.length
    const k = WITH_V23.keptWhatIfs!.length
    const cases: readonly (readonly [string, CurrentScenario])[] = [
      [`incomeStreams[${at}].id`, { ...WITH_V23, incomeStreams: [...WITH_V23.incomeStreams, { ...SHOWN_PENSION, id: 'income-applied' }] }],
      ...LEVERS_V24.map((lever) => [`keptWhatIfs[${k}].levers[0].kind`, { ...WITH_V23, keptWhatIfs: [...WITH_V23.keptWhatIfs!, { id: 'wi-24', name: 'One', levers: [lever] }] }] as const),
    ]
    for (const [field, plan] of cases) {
      expect(decodeScenario(asVersion(plan, 24)).ok, `${field}: the version-24 twin opens`).toBe(true)
      expect(decodeScenario(asVersion(plan, 23)), field).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `${field}: a plan saved as version 23 cannot carry it — no build that writes version 23 writes it (writer bug)`,
      })
    }
    const older = decodeScenario(asVersion({ ...WITH_V22, incomeStreams: [{ ...SHOWN_PENSION, id: 'income-applied' }] }, 22))
    expect(older.ok ? '' : 'detail' in older ? older.detail : '').toContain('incomeStreams[0].id: a plan saved as version 22')
  })

  it('each version-24 lever is checked as the plan’s own record is, and an added account opens at $0 with its typed mix alone', () => {
    const at = WITH_V23.keptWhatIfs!.length
    const lever = (i: number, edit: (l: Obj) => void) => refusalOf(mutated(WITH_V24, (o) => edit(((o.keptWhatIfs as Obj[])[at]!.levers as Obj[])[i]!)))
    const stop = (edit: (c: Obj) => void) => lever(0, (l) => edit(l.choice as Obj))
    expect(stop((c) => { c.kind = 'maybe' })).toContain('.choice.kind')
    expect(stop((c) => { c.kind = 'together' })).toContain('.choice.laterStop')
    expect(stop((c) => { delete (c.laterStop as Obj).coversBoth })).toContain('coversBoth')
    expect(stop((c) => { (c.laterStop as Obj).payReal = 0 })).toContain('payReal')
    expect(stop((c) => { (c.laterStop as Obj).years = 21 })).toContain('years')
    const stream = (edit: (s: Obj) => void) => lever(1, (l) => edit(l.stream as Obj))
    expect(stream((s) => { delete s.id })).toContain('.stream.id')
    expect(stream((s) => { s.id = '' })).toContain('.stream.id')
    expect(stream((s) => { s.ownerIndex = 2 })).toContain('.stream.ownerIndex')
    expect(stream((s) => { s.annualRealToday = -1 })).toContain('.stream.annualRealToday')
    const account = (edit: (a: Obj) => void) => lever(2, (l) => edit(l.account as Obj))
    expect(account((a) => { delete a.id })).toContain('.account.id')
    expect(account((a) => { a.valueToday = 1 })).toContain('opens at $0')
    expect(account((a) => { a.basis = 5 })).toContain('.account.basis')
    expect(account((a) => { delete a.basis }), 'a brokerage account with no basis would build no run').toContain('.account.basis')
    expect(account((a) => { delete a.manualBlend })).toContain('.account.manualBlend')
    expect(account((a) => { a.ticker = 'ZZZQX' })).toContain('.account.ticker')
    const twice = mutated(WITH_V24, (o) => { ((o.keptWhatIfs as Obj[])[at]!.levers as Obj[]).push({ kind: 'later-stop', choice: { kind: 'together' } }) })
    expect(refusalOf(twice)).toContain('a second later-stop lever on the same target')
    const sameId = mutated(WITH_V24, (o) => { const list = o.incomeStreams as Obj[]; list.push({ ...list.at(-1)! }) })
    expect(refusalOf(sameId)).toContain('is already another entry')
  })

  it('a plan whose DISK label is 21 or 22 and that holds a version-23 field is refused as a writer bug naming the field — its version-23 twin opens (insight 152)', () => {
    const at = WITH_V22.incomeStreams.length
    const { laterStop: _later, ...noLater } = WITH_V22
    const first = <K extends 'payPeriod' | 'workInvestPeriod'>(field: K): CurrentScenario => ({ ...WITH_V22, people: WITH_V22.people.map((p, i) => (i === 0 ? { ...p, [field]: 'month' as const } : p)) })
    const cases: readonly (readonly [string, CurrentScenario])[] = [
      ['scenario.stopTogether', { ...noLater, stopTogether: true }],
      ['scenario.laterStop.payPeriod', { ...WITH_V22, laterStop: { ...SHOWN_LATER_STOP, payPeriod: 'month' } }],
      ['people[0].payPeriod', first('payPeriod')],
      ['people[0].workInvestPeriod', first('workInvestPeriod')],
      [`incomeStreams[${at}].name`, { ...WITH_V22, incomeStreams: [...WITH_V22.incomeStreams, { ...SHOWN_PENSION, name: 'State pension' }] }],
      [`incomeStreams[${at}].amountPeriod`, { ...WITH_V22, incomeStreams: [...WITH_V22.incomeStreams, { ...SHOWN_PENSION, amountPeriod: 'month' }] }],
    ]
    for (const [field, plan] of cases) {
      expect(decodeScenario(asVersion(plan, 23)).ok, `${field}: the version-23 twin opens`).toBe(true)
      expect(decodeScenario(asVersion(plan, 22)), field).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `${field}: a plan saved as version 22 cannot carry it — no build that writes version 22 writes it (writer bug)`,
      })
    }
    const older = decodeScenario(asVersion({ ...WITH_V21, stopTogether: true }, 21))
    expect(older.ok ? '' : 'detail' in older ? older.detail : '').toContain('scenario.stopTogether: a plan saved as version 21')
  })

  it('the version-23 fields: a month or nothing, a name that is never blank, and never two answers to who works longer', () => {
    const at = `incomeStreams[${WITH_V23.incomeStreams.length - 1}]`
    const person = (o: Obj) => (o.people as Obj[])[0]!
    const pension = (o: Obj) => (o.incomeStreams as Obj[]).at(-1)!
    for (const bad of ['year', null, 12]) {
      expect(refusalOf(mutated(WITH_V23, (o) => { person(o).payPeriod = bad })), String(bad)).toContain('people[0].payPeriod')
      expect(refusalOf(mutated(WITH_V23, (o) => { person(o).workInvestPeriod = bad })), String(bad)).toContain('people[0].workInvestPeriod')
      expect(refusalOf(mutated(WITH_V23, (o) => { pension(o).amountPeriod = bad })), String(bad)).toContain(`${at}.amountPeriod`)
      expect(refusalOf(mutated(WITH_V23, (o) => { (o.laterStop as Obj).payPeriod = bad })), String(bad)).toContain('scenario.laterStop.payPeriod')
    }
    for (const bad of ['', '  ', 7]) expect(refusalOf(mutated(WITH_V23, (o) => { pension(o).name = bad })), String(bad)).toContain(`${at}.name`)
    expect(refusalOf(mutated(WITH_V23, (o) => { delete (o.laterStop as Obj).payReal }))).toContain('only beside a smaller job')
    expect(refusalOf(mutated(WITH_V23, (o) => { o.stopTogether = true }))).toContain('never beside laterStop')
    expect(refusalOf(mutated(WITH_V23, (o) => { delete o.laterStop; o.stopTogether = false }))).toContain('scenario.stopTogether')
  })

  it('a working year’s cost not finished (added inside version 23, no step): each half opens and is carried, beside a finished answer too; a bad one is refused by name', () => {
    const line = { category: 'food', label: '', annualAmountReal: 13_000, amountPeriod: 'month' }
    const withHalf = (half: unknown) => mutated(WITH_V23, (o) => { o.workingYearCostStarted = half })
    for (const half of [
      { entryPeriod: 'month', spendingReal: 84_000 },
      { entryPeriod: 'year', premiumsReal: 0 },
      { entryPeriod: 'month', lines: [line] },
      { entryPeriod: 'month', lines: [line], medicalReal: 3_600 },
    ]) {
      const read = decodeScenario(withHalf(half))
      expect(read.ok && (read.scenario as CurrentScenario).workingYearCostStarted, JSON.stringify(half)).toEqual(half)
      expect(read.ok && (read.scenario as CurrentScenario).workingYearCost, '[non-vacuity] a finished answer sits beside it').toBeDefined()
    }
    const p = 'scenario.workingYearCostStarted'
    for (const [bad, words] of [
      [7, p],
      [{ entryPeriod: 'week', spendingReal: 1 }, `${p}.entryPeriod`],
      [{ entryPeriod: 'month' }, 'holds nothing typed'],
      [{ entryPeriod: 'month', spendingReal: null }, `${p}.spendingReal`],
      [{ entryPeriod: 'month', premiumsReal: -1 }, `${p}.premiumsReal`],
      [{ entryPeriod: 'month', medicalReal: 1e13 }, `${p}.medicalReal`],
      [{ entryPeriod: 'month', lines: [] }, `${p}.lines`],
      [{ entryPeriod: 'month', lines: [{ ...line, annualAmountReal: null }] }, `${p}.lines[0].annualAmountReal`],
      [{ entryPeriod: 'month', lines: [line], spendingReal: 5 }, 'never beside the line-by-line parts'],
    ] as const) expect(refusalOf(withHalf(bad)), JSON.stringify(bad)).toContain(words)
  })

  it('THE ABSOLUTE PIN AT 22: a plan labeled with the literal 22 opens in this build (the schema-v22 bump’s one typed literal here)', () => {
    const decoded = decodeScenario(asVersion(WITH_V22, 22))
    expect(decoded.ok, 'a version-22 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 22 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V22)
  })

  it('a plan whose DISK label is 20 or 21 and that holds a working year line by line is refused as a writer bug naming the field — its version-22 twin opens, so the version clause alone refuses it (insight 152)', () => {
    expect(decodeScenario(asVersion(WITH_V22, 22)).ok, 'the version-22 twin opens').toBe(true)
    for (const [label, base] of [[21, WITH_V21], [20, WITH_V20]] as const) {
      expect(decodeScenario(asVersion(withListedCost(base), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.workingYearCost.itemized: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('an itemized working year: every part is a real figure, there is at least one line, and the parts add up to the total', () => {
    const w = (mutate: (w: Obj, itemized: Obj, line: Obj) => void) =>
      mutated(WITH_V22, (o) => {
        const cost = o.workingYearCost as Obj
        const itemized = cost.itemized as Obj
        mutate(cost, itemized, (itemized.lines as Obj[])[0]!)
      })
    expect(decodeScenario(w(() => {})).ok, 'cents by the month: float dust is not damage').toBe(true)
    const AT = 'scenario.workingYearCost.itemized'
    for (const bad of [null, '5000', -1]) {
      expect(refusalOf(w((_c, _i, line) => { line.annualAmountReal = bad })), `a line of ${String(bad)}`).toContain(`${AT}.lines[0].annualAmountReal`)
      expect(refusalOf(w((_c, i) => { i.medicalReal = bad })), `medical of ${String(bad)}`).toContain(`${AT}.medicalReal`)
    }
    expect(refusalOf(w((_c, _i, line) => { line.category = 'boats' }))).toContain(`${AT}.lines[0].category`)
    expect(refusalOf(w((_c, _i, line) => { line.amountPeriod = 'year' }))).toContain(`${AT}.lines[0].amountPeriod`)
    expect(refusalOf(w((_c, i) => { i.lines = [] }))).toContain('at least one line')
    expect(refusalOf(w((c) => { c.amountReal = (c.amountReal as number) + 1 })), 'a total raised without a part').toContain('must add up to amountReal')
    expect(refusalOf(w((c) => { delete c.premiumsReal }))).toContain('never without premiumsReal')
    const yes = mutated(WITH_V22, (o) => { o.workingYearCost = { kind: 'confirmed', quotedReal: 90_000, stateTaxReading: 'unpriced', itemized: LISTED_W.itemized } })
    expect(refusalOf(yes)).toContain(`${AT}: only meaningful when kind is 'entered'`)
  })

  it('THE ABSOLUTE PIN AT 21: a plan labeled with the literal 21 opens in this build (the schema-v21 bump’s one typed literal here)', () => {
    const decoded = decodeScenario(asVersion(WITH_V21, 21))
    expect(decoded.ok, 'a version-21 save must open in this build and in every later one').toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(decoded.droppedAtoms).toEqual([])
    expect(decoded.scenario, 'every step from 21 up writes nothing into the plan: it comes through field for field').toEqual(WITH_V21)
  })

  it('a version-20 plan opens under the current label with every field as it was', () => {
    const decoded = decodeScenario(asVersion(WITH_V20, 20))
    expect(decoded.ok && decoded.scenario).toEqual({ ...WITH_V20, schemaVersion: CURRENT_SCHEMA_VERSION })
    expect(decoded.ok && decoded.droppedAtoms).toEqual([])
  })

  it('a plan whose DISK label is 18, 19 or 20 and that says where its marketplace prices come from is refused as a writer bug naming the field — its version-21 twin opens, so the version clause alone refuses it (insight 152)', () => {
    expect(decodeScenario(asVersion(WITH_V21, 21)).ok, 'the version-21 twin opens').toBe(true)
    for (const [label, base] of [[20, WITH_V20], [19, WITH_V19], [18, WITH_V18]] as const) {
      expect(decodeScenario(asVersion(withArea(base), label)), String(label)).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `health.marketplaceArea: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('where the prices come from is a county’s five digits or a state’s two letters; a place no longer on the list still opens', () => {
    const area = (v: unknown) => mutated(WITH_V21, (o) => { (o.health as Obj).marketplaceArea = v })
    for (const v of ['PA', '99999']) expect(decodeScenario(area(v)).ok, v).toBe(true)
    for (const v of ['3711', 'nc', 'Mecklenburg', '', null, 37119]) expect(refusalOf(area(v)), String(v)).toContain('health.marketplaceArea')
  })

  it('a plan whose DISK label is 17, 18 or 19 and that carries deposits by the month, or premiums apart, is refused as a writer bug naming the field — its version-20 twin opens, so the version clause alone refuses it (insight 152)', () => {
    expect(decodeScenario(asVersion(WITH_V20, 20)).ok, 'the version-20 twin opens').toBe(true)
    for (const [label, base] of [[19, WITH_V19], [18, WITH_V18], [17, WITH_V17]] as const) {
      for (const [path, plan] of [
        ['enteredAccounts[0].depositPeriod', byMonth(base)],
        ['scenario.workingYearCost.premiumsReal', { ...base, workingYearCost: TWO_PART_W }],
      ] as const) {
        expect(decodeScenario(asVersion(plan, label)), `${label} ${path}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${path}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  // `amountPeriod` was added INSIDE version 19 (`cca033fe0`), so a version-19 plan may hold it: the 19 → 20 step never refuses it.
  it('a version-19 plan with a budget line by the month saves under the current label with its bytes unchanged but the label (D8)', () => {
    const line = { id: 'line-m', category: 'food', label: 'Groceries', annualAmountReal: 12_000, amountPeriod: 'month', tier: 'essentials', startYear: 0 } as const
    const atNineteen = new TextDecoder().decode(asVersion({ ...WITH_V19, budget: [line] }, 19))
    expect(atNineteen.startsWith('{"schemaVersion":19,'), '[test setup] the label-19 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atNineteen))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(new TextDecoder().decode(encodeScenario(decoded.scenario))).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atNineteen.slice('{"schemaVersion":19,'.length)}`)
  })

  it('the deposits’ period is ‘month’ or absent; the premiums are a dollar figure of 0 or more, below the whole, on a typed answer alone', () => {
    const deposit = (v: unknown) => mutated(WITH_V20, (o) => { (o.enteredAccounts as Obj[])[0]!.depositPeriod = v })
    for (const v of ['year', 'week', null, 12]) expect(refusalOf(deposit(v)), String(v)).toContain('enteredAccounts[0].depositPeriod')
    const w = (edit: (w: Obj) => void) => mutated(WITH_V20, (o) => edit(o.workingYearCost as Obj))
    expect(decodeScenario(w((x) => { x.premiumsReal = 0 })).ok, '0 is an answer').toBe(true)
    for (const v of [-1, null, '900', 94_800, 100_000]) expect(refusalOf(w((x) => { x.premiumsReal = v })), String(v)).toContain('scenario.workingYearCost.premiumsReal')
    expect(refusalOf(w((x) => { x.keptOverQuoteReal = 78_000 })), 'never beside a keep’s stamp').toContain('scenario.workingYearCost.premiumsReal')
    const yes = { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced', premiumsReal: 0 }
    expect(refusalOf(mutated(WITH_V20, (o) => { o.workingYearCost = yes }))).toContain('scenario.workingYearCost.premiumsReal')
  })

  it('a stock’s fall is refused by name with no ticker, an unknown fall, or twice on one stock; it opens when the plan no longer holds the stock', () => {
    const lever = (edit: (l: Obj) => void) => mutated(WITH_V19, (o) => edit(((o.keptWhatIfs as Obj[])[FALL_AT]!.levers as Obj[])[0]!))
    const at = `keptWhatIfs[${FALL_AT}].levers[0]`
    expect(refusalOf(lever((l) => { delete l.ticker }))).toContain(`${at}.ticker`)
    expect(refusalOf(lever((l) => { l.ticker = '' }))).toContain(`${at}.ticker`)
    for (const to of [undefined, null, 'third', 0.5]) expect(refusalOf(lever((l) => { l.to = to })), String(to)).toContain(`${at}.to`)
    const twice = mutated(WITH_V19, (o) => { ((o.keptWhatIfs as Obj[])[FALL_AT]!.levers as Obj[]).push({ kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' }) })
    expect(refusalOf(twice)).toContain('a second stock-fall lever on the same target')
    expect(decodeScenario(lever((l) => { l.ticker = 'SOLD' })).ok, 'a kept what-if may outlive its stock').toBe(true)
  })

  it('a line’s own cost basis opens at $0 and is refused by name when it is below zero or not a number, or sits on cash', () => {
    const line = (j: number, basis: unknown) => mutated(WITH_V18, (o) => { ((o.enteredAccounts as Obj[])[0]!.holdings as Obj[])[j]!.basis = basis })
    expect(decodeScenario(line(1, 0)).ok).toBe(true)
    for (const bad of [-1, null, '180000']) expect(refusalOf(line(0, bad)), JSON.stringify(bad)).toContain('enteredAccounts[0].holdings[0]')
    expect(refusalOf(line(2, 40_000)), 'cash').toContain('enteredAccounts[0].holdings[2]')
  })

  it('an account’s holdings open whole and are refused by name when broken: no lines, a bad dollar, an unknown kind, no ticker, a ticker on cash, nothing in them, or a second mix beside them', () => {
    const lines = (edit: (a: Obj) => void) => mutated(WITH_V17, (o) => edit((o.enteredAccounts as Obj[])[0]!))
    const bad: ReadonlyArray<readonly [string, string, (a: Obj) => void]> = [
      ['an empty list', '.holdings', (a) => { a.holdings = [] }],
      ['null', '.holdings', (a) => { a.holdings = null }],
      ['a missing dollar', '.holdings[0]', (a) => { delete (a.holdings as Obj[])[0]!.valueToday }],
      ['a negative dollar', '.holdings[1]', (a) => { (a.holdings as Obj[])[1]!.valueToday = -1 }],
      ['an unknown kind', '.holdings[0].kind', (a) => { (a.holdings as Obj[])[0]!.kind = 'coin' }],
      ['a fund with no ticker', '.holdings[0]', (a) => { delete (a.holdings as Obj[])[0]!.ticker }],
      ['a fund with a blank ticker', '.holdings[0].ticker', (a) => { (a.holdings as Obj[])[0]!.ticker = '  ' }],
      ['cash with a ticker', '.holdings[2]', (a) => { (a.holdings as Obj[])[2]!.ticker = 'VTI' }],
      ['nothing in any line', '.holdings', (a) => { for (const l of a.holdings as Obj[]) l.valueToday = 0 }],
      ['a hand mix beside them', 'enteredAccounts[0]', (a) => { a.manualBlend = { kind: 'simple', choice: 'bonds' } }],
      ['one ticker beside them', 'enteredAccounts[0]', (a) => { a.ticker = 'VTI' }],
      ['a blank name', '.name', (a) => { a.name = '  ' }],
    ]
    for (const [label, where, edit] of bad) expect(refusalOf(lines(edit)), label).toContain(where)
    // Lines that miss the balance still open: whether they add up is the drawer's question, never damage.
    expect(decodeScenario(lines((a) => { a.valueToday = 1 })).ok).toBe(true)
  })

  it('a later stop opens at each edge of its ranges and is refused just past it, naming the field', () => {
    const withLater = (later: Obj) => mutated(WITH_V16, (o) => { o.laterStop = { ...(o.laterStop as Obj), ...later } })
    const { payReal: _pay, ...sameJob } = LATER_STOP
    for (const good of [{ years: 1 }, { years: 20 }, { payReal: 0.01 }, { coversBoth: false }, { personIndex: 0 }]) {
      expect(decodeScenario(withLater(good)).ok, JSON.stringify(good)).toBe(true)
    }
    expect(decodeScenario(encodeScenario({ ...WITH_V16, laterStop: sameJob })).ok, 'the same job writes no pay').toBe(true)
    const bad: ReadonlyArray<readonly [Obj, string]> = [
      [{ years: 0 }, 'years'], [{ years: 21 }, 'years'], [{ years: 2.5 }, 'years'], [{ years: null }, 'years'],
      [{ payReal: 0 }, 'payReal'], [{ payReal: -1 }, 'payReal'], [{ payReal: null }, 'payReal'],
      [{ coversBoth: 'yes' }, 'coversBoth'], [{ coversBoth: undefined }, 'coversBoth'],
      [{ personIndex: 2 }, 'personIndex'], [{ personIndex: -1 }, 'personIndex'], [{ personIndex: 0.5 }, 'personIndex'],
    ]
    for (const [edit, field] of bad) {
      const decoded = decodeScenario(withLater(edit))
      expect(decoded.ok, JSON.stringify(edit)).toBe(false)
      if (!decoded.ok && decoded.reason === 'corrupt') expect(decoded.detail, JSON.stringify(edit)).toContain(`scenario.laterStop.${field}`)
    }
  })

  it('the 59½ rule is true or absent, never a second spelling of no rule', () => {
    for (const bad of [false, null, 1, 'yes']) {
      const decoded = decodeScenario(mutated(WITH_V16, (o) => { o.retirementAccountsHeld = bad }))
      expect(decoded, String(bad)).toMatchObject({ ok: false, reason: 'corrupt', detail: expect.stringContaining('retirementAccountsHeld') })
    }
  })

  it('a plan whose DISK label is 3 to 14 and that carries the spending style or the hold figure, or 6 to 14 and that carries a style lever, is refused as a writer bug naming the field — its version-15 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const named = (label: number, field: string) => ({
      ok: false,
      reason: 'corrupt',
      detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
    })
    // On the current fixture, which carries no field of versions 5 to 14, so at every label only the 14 → 15 step can
    // refuse: each field alone, each style, and a hold figure with no style (a fact of the plan on its own, KTD11).
    const alone: ReadonlyArray<readonly [string, CurrentScenario]> = [
      ['scenario.spendingStyle', { ...CURRENT, spendingStyle: GUARDRAILS }],
      ['scenario.spendingStyle', { ...CURRENT, spendingStyle: FLOOR_CEILING }],
      ['scenario.holdFigureReal', { ...CURRENT, holdFigureReal: 30_000 }],
      ['scenario.holdFigureReal', { ...CURRENT, holdFigureReal: 0 }],
    ]
    for (const [field, plan] of alone) {
      expect(decodeScenario(asVersion(plan, 15)).ok, `${field}: the version-15 twin opens`).toBe(true)
      for (const label of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]) expect(decodeScenario(asVersion(plan, label)), `${field}, labeled ${label}`).toEqual(named(label, field))
    }
    // A kept what-if's style lever (each choice), after another kind's lever, so the path names its own place. Kept
    // what-ifs are version 6's own (the 5 → 6 step refuses them at labels 3 to 5 first), and this plan holds no field of
    // versions 7 to 14.
    for (const choice of [{ kind: 'rule', rule: FLOOR_CEILING }, { kind: 'none' }] as const) {
      const plan: CurrentScenario = {
        ...CURRENT,
        keptWhatIfs: [
          { id: 'wi-plain', name: 'Plain', levers: [{ kind: 'aca-subsidy', enhanced: true }] },
          { id: 'wi-style', name: 'Style', levers: [{ kind: 'aca-subsidy', enhanced: true }, { kind: 'spending-style', choice }] },
        ],
      }
      expect(decodeScenario(asVersion(plan, 15)).ok, `the version-15 twin opens (${choice.kind})`).toBe(true)
      for (const label of [6, 7, 8, 9, 10, 11, 12, 13, 14]) {
        expect(decodeScenario(asVersion(plan, label)), `${choice.kind}, labeled ${label}`).toEqual(named(label, 'keptWhatIfs[1].levers[1].kind'))
      }
    }
  })

  it('a version-14 plan with no style, no hold figure and no style lever loads and saves as the current version, its bytes unchanged but the label (nothing is written for a plan that has neither field, R3)', () => {
    const atFourteen = new TextDecoder().decode(asVersion(WITH_V14, 14))
    expect(atFourteen.startsWith('{"schemaVersion":14,'), '[test setup] the label-14 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atFourteen))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    const saved = new TextDecoder().decode(encodeScenario(decoded.scenario))
    expect(saved).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atFourteen.slice('{"schemaVersion":14,'.length)}`)
  })

  it('a plan whose DISK label is 3 to 12 and that carries a line plan in any of the Roth plan’s three homes is refused as a writer bug naming the home — its version-13 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const named = (label: number, field: string) => ({
      ok: false,
      reason: 'corrupt',
      detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
    })
    // The plan's own Roth plan, on the current fixture, which carries no field of versions 5 to 12, so at every label
    // only the 12 → 13 step can refuse.
    const own: CurrentScenario = { ...CURRENT, rothConversion: LINE_PLAN }
    expect(decodeScenario(asVersion(own, 13)).ok, 'the plan’s own: the version-13 twin opens').toBe(true)
    for (const label of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
      expect(decodeScenario(asVersion(own, label)), `the plan’s own, labeled ${label}`).toEqual(named(label, 'scenario.rothConversion.line'))
    }
    // A kept what-if's Roth lever, after another kind's lever, so the path names its own place. Kept what-ifs are version
    // 6's own (the 5 → 6 step refuses them at labels 3 to 5 first), and this plan holds no field of versions 7 to 12.
    const kept: CurrentScenario = {
      ...CURRENT,
      keptWhatIfs: [
        { id: 'wi-plain', name: 'Plain', levers: [{ kind: 'aca-subsidy', enhanced: true }] },
        { id: 'wi-line', name: 'Line', levers: [{ kind: 'aca-subsidy', enhanced: true }, { kind: 'roth', conversion: { kind: 'plan', plan: LINE_PLAN } }] },
      ],
    }
    expect(decodeScenario(asVersion(kept, 13)).ok, 'the kept what-if’s: the version-13 twin opens').toBe(true)
    for (const label of [6, 7, 8, 9, 10, 11, 12]) {
      expect(decodeScenario(asVersion(kept, label)), `the kept what-if’s, labeled ${label}`).toEqual(named(label, 'keptWhatIfs[1].levers[1].conversion.plan.line'))
    }
    // The saved recommendation's, refused whole (every step since 6 → 7 refuses rather than drops). The record's Roth
    // plan is version 6's own: at labels 3 to 5 the 5 → 6 step drops the record first, so the plan opens without it.
    const record: CurrentScenario = { ...CURRENT, savedRecommendation: recordWith({ kind: 'plan', plan: LINE_PLAN }) }
    expect(decodeScenario(asVersion(record, 13)), 'the record’s: the version-13 twin opens whole').toEqual({ ok: true, scenario: record, droppedAtoms: [] })
    for (const label of [6, 7, 8, 9, 10, 11, 12]) {
      expect(decodeScenario(asVersion(record, label)), `the record’s, labeled ${label}`).toEqual(
        named(label, 'scenario.savedRecommendation.action.rothConversion.plan.line'),
      )
    }
    const atFive = decodeScenario(asVersion(record, 5))
    expect(atFive.ok && atFive.droppedAtoms.length === 1 && !('savedRecommendation' in atFive.scenario), 'labeled 5: the 5 → 6 step drops the record').toBe(true)
  })

  it('a version-12 plan with no line plan loads as the current version and saves with the current label (13 at the schema-v13 bump; the next save’s bytes carry the newest label)', () => {
    const decoded = decodeScenario(asVersion(WITH_V12, 12))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    const saved = JSON.parse(new TextDecoder().decode(encodeScenario(decoded.scenario))) as Obj
    expect(saved.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  it('a plan whose DISK label is 3 to 13 and that carries a loans list (an empty one too) is refused as a writer bug naming the field — its version-14 twin opens, so the version clause alone refuses it (insight 152)', () => {
    // On the current fixture, which carries no field of versions 5 to 13, so at every label only the 13 → 14 step can
    // refuse. The first person's loan, so the owner holds on a one-person plan too.
    for (const loans of [[{ ...CAR_LOAN, owner: 'first' as const }], []]) {
      const plan: CurrentScenario = { ...CURRENT, loans }
      expect(decodeScenario(asVersion(plan, 14)).ok, `${loans.length} loans: the version-14 twin opens`).toBe(true)
      for (const label of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) {
        expect(decodeScenario(asVersion(plan, label)), `${loans.length} loans, labeled ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `scenario.loans: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('a version-13 plan with no loans loads as the current version and saves with the current label (14 at the schema-v14 bump; the next save’s bytes carry the newest label)', () => {
    const decoded = decodeScenario(asVersion(WITH_V13, 13))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    const saved = JSON.parse(new TextDecoder().decode(encodeScenario(decoded.scenario))) as Obj
    expect(saved.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  it('a plan whose DISK label is 3 to 11 and that carries a brokerage account’s 1099 figures is refused as a writer bug naming the field — its version-12 twin opens, so the version clause alone refuses it (insight 152)', () => {
    // On the current fixture, which carries no field of versions 5 to 11 (no answer, no id, no kept what-if, no inherited
    // IRA, no repeat or rate, no one-time list), so at every label only the 11 → 12 step can refuse. The form sits on
    // the account at [0], the brokerage one.
    const plan: CurrentScenario = {
      ...CURRENT,
      enteredAccounts: CURRENT.enteredAccounts.map((a) => (a.kind === 'brokerage' ? { ...a, yieldForm: YIELD_FORM } : a)),
    }
    expect(plan.enteredAccounts[0]!.yieldForm, '[test setup] the form is on [0]').toEqual(YIELD_FORM)
    expect(decodeScenario(asVersion(plan, 12)).ok, 'the version-12 twin opens').toBe(true)
    for (const label of [3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      expect(decodeScenario(asVersion(plan, label)), `labeled ${label}`).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `enteredAccounts[0].yieldForm: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a version-11 plan with no form loads as the current version and saves with the current label (12 at the schema-v12 bump; the next save’s bytes carry the newest label)', () => {
    const decoded = decodeScenario(asVersion(WITH_V11, 11))
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    const saved = JSON.parse(new TextDecoder().decode(encodeScenario(decoded.scenario))) as Obj
    expect(saved.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  it('a plan whose DISK label is 6 to 10 and that carries a one-time lever is refused as a writer bug naming the lever — its version-11 twin opens, so the version clause alone refuses it (insight 152)', () => {
    // On a plan holding no one-time list (the lever names an absent item, which decodes, §7.3), so at labels 6 to 8 the
    // 8 → 9 step has nothing to refuse and only the 10 → 11 step can. Kept what-ifs at labels 3 to 5 meet the 5 → 6 step
    // first. The lever sits after another kind's, so the path names its own place.
    for (const op of [{ op: 'leave-out' }, { op: 'move', year: 2030 }] as const) {
      const plan: CurrentScenario = {
        ...CURRENT,
        keptWhatIfs: [
          { id: 'wi-plain', name: 'Plain', levers: [{ kind: 'aca-subsidy', enhanced: true }] },
          { id: 'wi-one-time', name: 'One-time', levers: [{ kind: 'aca-subsidy', enhanced: true }, { kind: 'one-time-inflow', itemId: 'oti-gone', ...op }] },
        ],
      }
      expect(decodeScenario(asVersion(plan, 11)).ok, `the version-11 twin opens (${op.op})`).toBe(true)
      for (const label of [6, 7, 8, 9, 10]) {
        expect(decodeScenario(asVersion(plan, label)), `${op.op}, labeled ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `keptWhatIfs[1].levers[1].kind: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('a plan whose DISK label is 9 and that carries a home sale is refused as a writer bug naming the item — its version-10 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const sale = { id: 'oti-house', kind: 'homeSale', name: 'Selling the house', year: 2034, amountReal: 300_000, soldForReal: 900_000, paidDollars: 300_000, mainHome: true } as const
    const gift = { id: 'oti-1', kind: 'gift', name: 'An inheritance', year: 2030, amountReal: 100_000 } as const
    for (const [list, at] of [[[sale], 0], [[gift, sale], 1]] as const) {
      const plan: CurrentScenario = { ...CURRENT, oneTimeInflows: list }
      expect(decodeScenario(asVersion(plan, 10)).ok, `the version-10 twin opens (the sale at [${at}])`).toBe(true)
      expect(decodeScenario(asVersion(plan, 9)), `labeled 9, the sale at [${at}]`).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.oneTimeInflows[${at}]: a plan saved as version 9 cannot carry it — no build that writes version 9 writes it (writer bug)`,
      })
    }
    // A gift-only list at 9 is version 9's own, and opens.
    expect(decodeScenario(asVersion({ ...CURRENT, oneTimeInflows: [gift] }, 9)).ok, 'a gift-only list at 9').toBe(true)
  })

  it('a plan whose DISK label is 3 to 8 and that carries the one-time money list is refused as a writer bug naming the field — its version-9 twin opens, so the version clause alone refuses it (insight 152)', () => {
    // On the current fixture, which carries no field of versions 6 to 8, so at every label only the 8 → 9 step can refuse.
    const plan: CurrentScenario = { ...CURRENT, oneTimeInflows: [{ id: 'oti-1', kind: 'gift', name: 'An inheritance', year: 2030, amountReal: 100_000 }] }
    expect(decodeScenario(asVersion(plan, 9)).ok, 'the version-9 twin opens').toBe(true)
    for (const label of [3, 4, 5, 6, 7, 8]) {
      expect(decodeScenario(asVersion(plan, label)), `labeled ${label}`).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.oneTimeInflows: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
  })

  it('a plan whose DISK label is 3 to 7 and that carries a budget line’s repeat or rate is refused as a writer bug naming the field — its version-8 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const named = (label: number, field: string) => ({
      ok: false,
      reason: 'corrupt',
      detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
    })
    // Lines with no id (an id is version 6's own), so at labels 3 to 5 only the 7 → 8 step can refuse.
    for (const [field, extra] of [['everyYears', { everyYears: 5 }], ['growthRate', { growthRate: 0 }]] as const) {
      const plan: CurrentScenario = {
        ...CURRENT,
        budget: [{ category: 'transportation', label: 'A new car', annualAmountReal: 40_000, tier: 'essentials', startYear: 3, ...extra }],
      }
      expect(decodeScenario(asVersion(plan, 8)).ok, `the version-8 twin opens (${field})`).toBe(true)
      for (const label of [3, 4, 5, 6, 7]) expect(decodeScenario(asVersion(plan, label)), `${field}, labeled ${label}`).toEqual(named(label, `budget[0].${field}`))
    }
    // On a kept what-if's line alone, on a version-7 plan (kept what-ifs are version 6's own): the added line's repeat,
    // then a replacing line's rate.
    const lines = WITH_V8.keptWhatIfs![4]!
    const addOnly: CurrentScenario = { ...WITH_V7, keptWhatIfs: [...WITH_V7.keptWhatIfs!, { ...lines, levers: [lines.levers[0]!] }] }
    expect(decodeScenario(asVersion(addOnly, 8)).ok, 'the added line’s version-8 twin opens').toBe(true)
    expect(decodeScenario(asVersion(addOnly, 7))).toEqual(named(7, 'keptWhatIfs[4].levers[0].line.everyYears'))
    const replaceOnly: CurrentScenario = { ...WITH_V7, keptWhatIfs: [...WITH_V7.keptWhatIfs!, { ...lines, levers: [lines.levers[1]!] }] }
    expect(decodeScenario(asVersion(replaceOnly, 8)).ok, 'the replacing line’s version-8 twin opens').toBe(true)
    expect(decodeScenario(asVersion(replaceOnly, 7))).toEqual(named(7, 'keptWhatIfs[4].levers[0].line.growthRate'))
  })

  it('a plan whose DISK label is 3 to 6 and that carries an inherited IRA or its pace lever is refused as a writer bug naming the field — its version-7 twin opens, so the version clause alone refuses it (insight 152)', () => {
    // Labels 3 to 5 carry no version-6 field (no id, no kept what-if), so only the 6 → 7 step can refuse.
    const { id: _id, ...noId } = INHERITED_ACCOUNT
    const bare: CurrentScenario = { ...CURRENT, enteredAccounts: [...CURRENT.enteredAccounts, noId] }
    expect(decodeScenario(asVersion(bare, 7)).ok, 'the version-7 twin opens').toBe(true)
    const named = (label: number, field: string) => ({
      ok: false,
      reason: 'corrupt',
      detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
    })
    for (const label of [3, 4, 5, 6]) expect(decodeScenario(asVersion(bare, label)), `labeled ${label}`).toEqual(named(label, 'enteredAccounts[3].kind'))
    // The pace lever alone, on a version-6 plan (ids and kept what-ifs are version 6's own).
    const paceOnly: CurrentScenario = { ...WITH_V6, keptWhatIfs: [...WITH_V6.keptWhatIfs!, WITH_V7.keptWhatIfs![3]!] }
    expect(decodeScenario(asVersion(paceOnly, 7)).ok, 'the pace lever’s version-7 twin opens').toBe(true)
    expect(decodeScenario(asVersion(paceOnly, 6))).toEqual(named(6, 'keptWhatIfs[3].levers[0].kind'))
  })

  it('a plan whose DISK label is 3 or 4 and that carries the left-over answer is refused as a writer bug naming the field — its version-5 twin opens, so the version clause alone refuses it (insight 152)', () => {
    expect(decodeScenario(encodeScenario(WITH_LEFT_OVER)), 'the current twin opens').toEqual({ ok: true, scenario: WITH_LEFT_OVER, droppedAtoms: [] })
    for (const label of [3, 4]) {
      expect(decodeScenario(asVersion(WITH_LEFT_OVER, label)), `labeled ${label}`).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.workingYearLeftOver: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
      })
    }
    // Every reply, not just "saved": no build writing 3 or 4 writes any of them.
    for (const answer of [{ kind: 'spent' }, { kind: 'not-sure' }] as const) {
      expect(decodeScenario(asVersion({ ...CURRENT, workingYearLeftOver: answer }, 4)).ok, answer.kind).toBe(false)
    }
  })

  it('THE LADDER PIN: every version from 1 to the current one reaches its own arm; one past it is newer; 0 and below are corrupt', () => {
    const planAt = (version: number): Uint8Array =>
      version === 1 ? encodeScenario(V1) : version === 2 ? encodeScenario(V2) : asVersion(CURRENT, version)
    for (let version = 1; version <= CURRENT_SCHEMA_VERSION; version++) {
      const decoded = decodeScenario(planAt(version))
      // Raising the constant without adding the step for the version below it lands HERE.
      expect(decoded, `version ${version} must reach a named arm`).not.toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.schemaVersion: ${version} is not a valid version`,
      })
      expect(decoded.ok, `version ${version} opens`).toBe(true)
    }
    const newer = CURRENT_SCHEMA_VERSION + 1
    expect(decodeScenario(asVersion(CURRENT, newer))).toEqual({ ok: false, reason: 'newer-version', got: newer })
    for (const below of [0, -1]) {
      expect(decodeScenario(asVersion(CURRENT, below))).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: `scenario.schemaVersion: ${below} is not a valid version`,
      })
    }
  })

  // Read from the codec's source, because no decode can see it while the constant is the step's own successor:
  // a step that relabels to `CURRENT_SCHEMA_VERSION` instead of its literal successor opens every plan today,
  // and at the next bump sends a version-4 plan straight past the new step (the 3 → 4 note in `climbToCurrent`).
  // The b9-6 mutant pass found the rule held by a comment alone.
  it('THE LITERAL-SUCCESSOR PIN: every label-only step relabels version N to the literal N + 1, never to the constant (read from its source)', () => {
    const source = readFileSync(join(process.cwd(), 'src', 'shared', 'scenarioCodec.ts'), 'utf8')
    const start = source.indexOf('function climbToCurrent(')
    expect(start, '[test setup] the version steps are in the codec').toBeGreaterThan(-1)
    const body = source.slice(start, source.indexOf('\n}\n', start))
    const steps = [...body.matchAll(/if \(version === (\d+)\) \{([\s\S]*?)\n {2}\}/g)].filter(([, , block]) => block!.includes('version ='))
    expect(steps.map(([, n]) => Number(n)), 'the label-only steps, in ladder order').toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52])
    for (const [, n, block] of steps) {
      const next = Number(n) + 1
      expect([...block!.matchAll(/parsed\.schemaVersion = ([^\n]+)/g)].map((m) => m[1]!.trim()), `step ${n}: the label it writes`).toEqual([String(next)])
      expect([...block!.matchAll(/\bversion = ([^\n]+)/g)].map((m) => m[1]!.trim()), `step ${n}: the version it hands on`).toEqual([String(next)])
    }
    // An assignment, never the `===` / `>` comparisons that read the constant.
    expect(body, 'no step assigns the constant').not.toMatch(/(?<![=!<>])=\s*CURRENT_SCHEMA_VERSION\b/)
  })

  it('a relabeled plan is itself current: decode → encode → decode is a fixed point for every version from 3 up, and the re-encoded bytes carry the current label', () => {
    for (let version = 3; version <= CURRENT_SCHEMA_VERSION; version++) {
      const first = decodeScenario(asVersion(CURRENT, version))
      expect(first.ok, `version ${version}`).toBe(true)
      if (!first.ok) continue
      const reencoded = encodeScenario(first.scenario)
      expect(decodeScenario(reencoded), `version ${version}`).toEqual(first)
      // Raw, never through the codec: what the NEXT save would put on disk.
      expect((JSON.parse(new TextDecoder().decode(reencoded)) as Obj).schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    }
  })
})

describe('the schema surface — docs/architecture.md §7.3 rules (b) and (c), held beside CURRENT_SCHEMA_VERSION', () => {
  /**
   * What a copy built at the current version KNOWS. `SCENARIO_V3_FIELDS` catches a new top-level field
   * (it must join the list to compile); it never sees these two, so this record does:
   *   (b) a new VALUE in a vocabulary the codec checks — a copy built before it refuses that value, so
   *       it calls a good plan "damaged" (the filed `stateTaxReading` and `chosenGoal` cases);
   *   (c) a new KEY in a vintage stamp — every save re-mints the stamps from the build's own constants,
   *       so a copy built before it DROPS the key when it saves (the working-years stamp was this case).
   * WHEN THIS FAILS: either bump `CURRENT_SCHEMA_VERSION` under §7.3 and update this record in the same
   * change, or — if no older copy is harmed — update the record with a one-line comment saying why.
   * A REMOVED vocabulary value is never that second case once a real save exists: a plan that carries
   * it would read "damaged" in every later copy (§7.3's newer reader's half) — keep it, or write an
   * up-convert step. What this record cannot see (a loosened range or rule, a key nested in a
   * sub-object) is listed in §7.3 as the author's call.
   */
  const RECORDED_VOCABULARIES: Readonly<Record<string, readonly string[]>> = {
    ACCOUNT_KINDS: ['401k', '403b', 'traditional-ira', 'roth-401k', 'roth-ira', 'brokerage', 'hsa', 'inherited-ira'],
    BUDGET_CATEGORIES: ['housing', 'utilities', 'food', 'transportation', 'travel', 'gifts', 'other'],
    BUDGET_TIERS: ['essentials', 'discretionary'],
    COLA_MODES: ['real-flat', 'nominal-flat', 'fixed-pct'],
    // The Roth plan's line arm joins at the schema-v13 bump (gap 6's U4), the FULL list (the 35% top and the fifth
    // Medicare line included, so a wider tray needs no schema step), recorded in the bump's own commit (§7.3 rule (b)).
    CONVERSION_LINES: [
      'bracket-10',
      'bracket-12',
      'bracket-22',
      'bracket-24',
      'bracket-32',
      'bracket-35',
      'medicare-1',
      'medicare-2',
      'medicare-3',
      'medicare-4',
      'medicare-5',
      'marketplace-limit',
    ],
    DRAWDOWN_ORDER_KEYS: ['taxable', 'pretax', 'roth'],
    DRAWDOWN_POLICIES: ['proportional', 'taxable-first', 'pre-tax-first', 'bracket-fill', 'custom'],
    FILING_STATUSES: ['mfj', 'single'],
    INCOME_TYPES: ['pension', 'rental', 'alimony', 'annuity', 'other'],
    LONG_TERM_CARE_ENTRY_KINDS: ['none', 'home', 'assisted-living', 'nursing-home', 'own'],
    // Joined at the schema-v30 bump, in the bump's own commit (§7.3 rule (b)).
    SPENDING_STARTS: ['first-stop', 'second-stop'],
    // The schema-v34 bump's new vocabulary (health cover before 65), recorded in the bump's own commit (§7.3 rule (b)).
    PRE_MEDICARE_COVER_KINDS: ['marketplace', 'former-employer', 'cobra', 'full-price'],
    // Joined at the schema-v41 bump, in the bump's own commit (§7.3 rule (b)).
    LIFE_POLICY_ENDS: ['never', 'age', 'work'],
    MEDICARE_EXTRAS_KINDS: ['none', 'entered', 'typical', 'unanswered'],
    RECOMMENDATION_GOALS: ['leave-more', 'pay-less-tax'],
    // The schema-v6 bump's three new vocabularies — recorded in the bump's own commit (rule (c)'s bump covers them).
    ROTH_CONVERSION_CHOICE_KINDS: ['none', 'plan'],
    // A home sale's two yearly costs, joined at the schema-v50 bump, in the bump's own commit (§7.3 rule (b)).
    SALE_SIDES: ['before', 'after'],
    SAVED_RECOMMENDATION_GRADES: ['just-do-it', 'coin-flip'],
    // The two vocabularies of the schema-v42 bump, recorded in the bump's own commit (rule (b)).
    SET_WITHDRAWAL_POTS: ['pretax', 'roth', 'taxable'],
    PASSED_CARDS: ['retirement', 'working', 'deductions', 'health'],
    SET_WITHDRAWALS_CHOICE_KINDS: ['none', 'list'],
    SEXES: ['male', 'female'],
    SPEND_ENTRY_PERIODS: ['month', 'year'],
    STATE_ROSTER: ['NC', 'PA', 'FL', 'SC', 'GA', 'DE', 'elsewhere'],
    TICKER_CLASSIFICATION_CHOICES: ['stocks', 'bonds', 'cash'],
    // `one-time-inflow` joins at the schema-v11 bump (the one-time what-if build's U3), with its own op vocabulary below,
    // both recorded in the bump's own commit (§7.3 rule (b)).
    // `spending-style` joins at the schema-v15 bump (the reacting-spending plan's U5), with the two vocabularies below, all
    // recorded in the bump's own commit (§7.3 rule (b)).
    WHAT_IF_LEVER_KINDS: ['stop-year', 'spending', 'deposits', 'mix', 'roth', 'withdrawal-order', 'claim-age', 'aca-subsidy', 'inherited-pace', 'one-time-inflow', 'spending-style', 'stock-fall', 'later-stop', 'new-income', 'new-account', 'loan', 'new-loan', 'new-purchase', 'set-withdrawals'],
    // `set-withdrawals` joins at the schema-v47 bump, recorded in the bump's own commit (§7.3 rule (b)).
    // `new-purchase` joins at the schema-v35 bump, recorded in the bump's own commit (§7.3 rule (b)).
    // `loan` and `new-loan` join at the schema-v27 bump, recorded in the bump's own commit (§7.3 rule (b)).
    // `later-stop`, `new-income` and `new-account` join at the schema-v24 bump, with the later-stop choice below, recorded in
    // the bump's own commit (§7.3 rule (b)).
    WHAT_IF_LATER_STOP_KINDS: ['together', 'later'],
    RETIRED_INCOME_LEFT_KINDS: ['saved', 'spent'],
    // `stock-fall` and its two falls join at the schema-v19 bump (U21), recorded in the bump's own commit (§7.3 rule (b)).
    WHAT_IF_STOCK_FALLS: ['half', 'zero'],
    WHAT_IF_SPENDING_OPS: ['add', 'replace', 'remove', 'total'],
    WHAT_IF_ONE_TIME_OPS: ['leave-out', 'move'],
    WORK_STATUSES: ['working', 'retired'],
    WORKING_YEAR_COST_KINDS: ['confirmed', 'entered'],
    // Build 2's left-over answer — recorded in the schema-v5 bump's own commit (the bump §7.3 rule (a) owes).
    WORKING_YEAR_LEFT_OVER_KINDS: ['saved', 'spent', 'not-sure'],
    WORKING_YEAR_STATE_TAX_READINGS: ['agi-derived', 'class-based', 'none', 'unpriced'],
    // The schema-v7 bump's three new vocabularies (U13's inherited IRA), beside its new kind and lever kind above —
    // recorded in the bump's own commit (rules (b) and (c)'s bump covers them).
    INHERITED_ASKED_FIGURE_KINDS: ['not-asked', 'custodian', 'computed', 'death-year'],
    INHERITED_LEFT_TO: ['other-member', 'someone-else'],
    INHERITED_PACE_KINDS: ['law-minimum', 'even', 'even-to-year'],
    // The schema-v9 bump's new vocabulary (gap 5's U1), recorded in the bump's own commit; the home sale joins it with
    // the version-10 bump (the plan's U7).
    // The home sale joins at the schema-v10 bump (gap 5's U7), recorded in the bump's own commit (§7.3 rule (b)).
    ONE_TIME_INFLOW_KINDS: ['gift', 'homeSale'],
    // The schema-v14 bump's new vocabulary (gap 4's U14, a loan's owner), recorded in the bump's own commit (§7.3 rule (b)).
    LOAN_OWNERS: ['first', 'second', 'both'],
    // The schema-v15 bump's two new vocabularies (the reacting-spending plan's U5: a saved style's tag, and a style
    // lever's choice), recorded in the bump's own commit (§7.3 rule (b)).
    SPENDING_STYLE_KINDS: ['guardrails', 'floor-and-ceiling'],
    SPENDING_STYLE_CHOICE_KINDS: ['none', 'rule'],
  }
  /** The one vocabulary the codec spells inline (the ticker classification's `kind`), as it spells it. */
  const RECORDED_INLINE_VOCABULARY = "['simple', 'exact']"
  const RECORDED_STAMP_KEYS: Readonly<Record<string, readonly string[]>> = {
    healthcareVintage: [
      'coverageYear',
      'acaStatus',
      'acaVerifiedOn',
      'fplGuidelineYear',
      'irmaaTopTierFrozenThrough',
      'partBStandardMonthly',
      'medicareExtrasTypicalVintage',
      'partBTrendVintage',
    ],
    taxVintageDetail: ['taxYear', 'legalBasis'],
    // The yield table's as-of date joins at the schema-v12 bump (the yearly yield build's U3), in the bump's own commit
    // (§7.3 rule (c): a version-11 copy would drop it on save; the bump covers it).
    dateVintage: ['contributionYear', 'blendSnapshotAsOf', 'workingYearsVintage', 'yieldTableAsOf'],
    stateTaxVintage: ['ncProfile', 'paProfile', 'flProfile'],
  }
  const LIVE_VOCABULARIES: Readonly<Record<string, readonly string[]>> = {
    ACCOUNT_KINDS,
    BUDGET_CATEGORIES,
    BUDGET_TIERS,
    COLA_MODES,
    CONVERSION_LINES,
    DRAWDOWN_ORDER_KEYS,
    DRAWDOWN_POLICIES,
    FILING_STATUSES,
    INCOME_TYPES,
    LONG_TERM_CARE_ENTRY_KINDS,
    SPENDING_STARTS,
    PRE_MEDICARE_COVER_KINDS,
    LIFE_POLICY_ENDS,
    MEDICARE_EXTRAS_KINDS,
    RECOMMENDATION_GOALS,
    ROTH_CONVERSION_CHOICE_KINDS,
    SALE_SIDES,
    SET_WITHDRAWAL_POTS,
    PASSED_CARDS,
    SET_WITHDRAWALS_CHOICE_KINDS,
    SAVED_RECOMMENDATION_GRADES,
    SEXES,
    SPEND_ENTRY_PERIODS,
    STATE_ROSTER,
    TICKER_CLASSIFICATION_CHOICES,
    WHAT_IF_LEVER_KINDS,
    WHAT_IF_SPENDING_OPS,
    WHAT_IF_LATER_STOP_KINDS,
    RETIRED_INCOME_LEFT_KINDS,
    WHAT_IF_STOCK_FALLS,
    WHAT_IF_ONE_TIME_OPS,
    WORK_STATUSES,
    WORKING_YEAR_COST_KINDS,
    WORKING_YEAR_LEFT_OVER_KINDS,
    WORKING_YEAR_STATE_TAX_READINGS,
    INHERITED_ASKED_FIGURE_KINDS,
    INHERITED_LEFT_TO,
    INHERITED_PACE_KINDS,
    ONE_TIME_INFLOW_KINDS,
    LOAN_OWNERS,
    SPENDING_STYLE_KINDS,
    SPENDING_STYLE_CHOICE_KINDS,
  }
  const why =(what: string): string =>
    `${what} changed while CURRENT_SCHEMA_VERSION is ${CURRENT_SCHEMA_VERSION}: an older copy would ` +
    'refuse the new value (§7.3 rule (b)) or drop the new key on save (rule (c)). Bump the version under ' +
    'docs/architecture.md §7.3, or update this record with a one-line reason no older copy is harmed. ' +
    'A REMOVED vocabulary value strands every real save that carries it (§7.3, the newer reader): keep it, or up-convert.'

  it('every vocabulary the codec checks is recorded, value for value', () => {
    expect(LIVE_VOCABULARIES, why('A vocabulary the codec checks')).toEqual(RECORDED_VOCABULARIES)
  })

  it('the codec checks no vocabulary this record does not hold (read from its source: every needVocab / includes argument)', () => {
    const source = readFileSync(join(process.cwd(), 'src', 'shared', 'scenarioCodec.ts'), 'utf8')
    const vocabArgs = new Set<string>()
    // needVocab(<obj>, '<field>', <VOCAB>, <path>) — the third argument; an inline array literal is kept whole.
    for (const m of source.matchAll(/needVocab\(\s*[^,]+,\s*'[^']*',\s*(\[[^\]]*\]|[A-Z_]+)/g)) vocabArgs.add(m[1]!)
    // (<VOCAB> as readonly string[]).includes(…) — the order-key check spells its vocabulary this way.
    for (const m of source.matchAll(/\(([A-Z_]+) as readonly string\[\]\)\.includes\(/g)) vocabArgs.add(m[1]!)
    const named = [...vocabArgs].filter((a) => !a.startsWith('[')).sort()
    const inline = [...vocabArgs].filter((a) => a.startsWith('['))
    expect(named, why('The set of vocabularies the codec checks')).toEqual(Object.keys(RECORDED_VOCABULARIES).sort())
    // A holdings line's two kinds joined at the schema-v17 bump, recorded in the bump's own commit (§7.3 rule (b)).
    expect(inline.sort(), why('The codec’s inline vocabulary')).toEqual([RECORDED_INLINE_VOCABULARY, "['fund', 'cash']"].sort())
  })

  it('every vintage stamp a save mints carries exactly the recorded keys', () => {
    const live = {
      healthcareVintage: Object.keys(healthcareVintageStamp()),
      taxVintageDetail: Object.keys(taxVintageStamp()),
      dateVintage: Object.keys(dateVintageStamp()),
      stateTaxVintage: Object.keys(stateTaxVintageStamp()),
    }
    expect(live, why('A vintage stamp’s key set')).toEqual(RECORDED_STAMP_KEYS)
  })
})

describe('corruption (structural) — finiteness-first, paths named', () => {
  it('non-JSON bytes → corrupt', () => {
    const decoded = decodeScenario(new Uint8Array([0xde, 0xad, 0xbe, 0xef]))
    expect(decoded.ok).toBe(false)
    if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
  })

  it('JSON that is not an object (array / null / number) → corrupt', () => {
    for (const doc of ['[]', 'null', '42', '"scenario"']) {
      const decoded = decodeScenario(new TextEncoder().encode(doc))
      expect(decoded.ok).toBe(false)
      if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
    }
  })

  it('a null where a number belongs is corruption NAMING the path (never silently zero, never never-depleted)', () => {
    const bytes = mutated(V1, (o) => {
      ;(o.people as Record<string, unknown>[])[0]!.currentAge = null
    })
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(false)
    if (!decoded.ok && decoded.reason === 'corrupt') expect(decoded.detail).toContain('people[0].currentAge')
  })

  it('an out-of-vocabulary enum is corruption (sex / drawdownPolicy / filing)', () => {
    const badSex = mutated(V1, (o) => {
      ;(o.people as Record<string, unknown>[])[0]!.sex = 'unknown'
    })
    expect(decodeScenario(badSex).ok).toBe(false)

    const badPolicy = mutated(V1, (o) => {
      o.drawdownPolicy = 'yolo'
    })
    expect(decodeScenario(badPolicy).ok).toBe(false)

    const badFiling = mutated(V2, (o) => {
      o.filing = 'hoh'
    })
    expect(decodeScenario(badFiling).ok).toBe(false)
  })

  it('a non-integer seed is corruption (the persisted seed carries the bit-identical reproduction contract)', () => {
    for (const bad of [1.5, null, '42']) {
      const bytes = mutated(V1, (o) => {
        o.seed = bad
      })
      expect(decodeScenario(bytes).ok).toBe(false)
    }
  })

  it('an empty people array is corruption (a scenario about nobody is shape-invalid)', () => {
    const bytes = mutated(V1, (o) => {
      o.people = []
    })
    expect(decodeScenario(bytes).ok).toBe(false)
  })

  it('v2: a malformed accounts entry is corruption naming the path', () => {
    const bytes = mutated(V2, (o) => {
      ;(o.accounts as Record<string, unknown>[])[1]!.taxableBasis = null
    })
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(false)
    if (!decoded.ok && decoded.reason === 'corrupt') expect(decoded.detail).toContain('accounts[1].taxableBasis')
  })

  it('v2: a contribution stream containing a null entry is corruption', () => {
    const bytes = mutated(V2, (o) => {
      ;((o.accounts as Record<string, unknown>[])[0]!.contributions as Record<string, unknown>).pretax = [12_345, null]
    })
    expect(decodeScenario(bytes).ok).toBe(false)
  })

  it('v2: the string/integer top-level fields each have a live negative arm', () => {
    const badVintage = mutated(V2, (o) => {
      o.taxVintage = null
    })
    expect(decodeScenario(badVintage).ok).toBe(false)

    const badYear = mutated(V2, (o) => {
      o.startCalendarYear = 2026.5
    })
    expect(decodeScenario(badYear).ok).toBe(false)

    const badAppVersion = mutated(V2, (o) => {
      o.appDefaultVersion = 7
    })
    expect(decodeScenario(badAppVersion).ok).toBe(false)
  })

  it('v2: a contribution stream that is not an array is corruption (not just a bad entry inside one)', () => {
    const bytes = mutated(V2, (o) => {
      ;((o.accounts as Record<string, unknown>[])[0]!.contributions as Record<string, unknown>).pretax = 'lots'
    })
    expect(decodeScenario(bytes).ok).toBe(false)
  })

  it('v2: accounts misaligned with people (extra entry) is corruption (the index-aligned contract)', () => {
    const bytes = mutated(V2, (o) => {
      const accounts = o.accounts as Record<string, unknown>[]
      accounts.push({ birthYear: 1980, taxable: 0, taxableBasis: 0, pretax: 0, roth: 0 })
    })
    expect(decodeScenario(bytes).ok).toBe(false)
  })
})

describe('tolerant reader (additive-within-version fields pass through)', () => {
  it('unknown extra fields do NOT fail the decode (the hsa/contributions pattern relies on this)', () => {
    const bytes = mutated(V1, (o) => {
      o.someFutureAdditiveField = 'present'
      ;(o.people as Record<string, unknown>[])[0]!.nickname = 'Briggsy'
    })
    const decoded = decodeScenario(bytes)
    expect(decoded.ok).toBe(true)
  })
})

describe('the current shape — the v3 field set (U8, the first v3 writer), written as the current version', () => {
  it('the current shape round-trips EXACTLY — people(pia/birthYear/name/workStatus), entered accounts, both unions, health, income streams', () => {
    const decoded = decodeScenario(encodeScenario(CURRENT))
    expect(decoded).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (decoded.ok) expect(decoded.scenario.seed).toBe(0x0badf00d) // the determinism field survives
  })

  // P3·U9 — the budget field (ADDITIVE-OPTIONAL within v3: the CURRENT fixture above carries
  // none and round-trips — that IS the pre-U9-vault tolerant-reader proof; these arms
  // cover the present-and-valid and present-and-corrupt shapes).
  it('v3 WITH a budget round-trips exactly — windowed + lifelong lines, both tiers', () => {
    const withBudget: CurrentScenario = {
      ...CURRENT,
      budget: [
        { category: 'housing', label: 'Mortgage + tax', annualAmountReal: 30_000, tier: 'essentials', startYear: 0 },
        { category: 'travel', label: 'See the world', annualAmountReal: 15_000, tier: 'discretionary', startYear: 0, endYear: 19 },
      ],
    }
    expect(decodeScenario(encodeScenario(withBudget))).toEqual({ ok: true, scenario: withBudget, droppedAtoms: [] })
  })

  it('v3 budget corruption arms: bad category/tier vocab, reversed window, negative start, null endYear (DND-009), non-finite amount — each named corrupt', () => {
    const withBudget: CurrentScenario = {
      ...CURRENT,
      budget: [{ category: 'food', label: 'Groceries', annualAmountReal: 12_000, tier: 'essentials', startYear: 2, endYear: 5 }],
    }
    const arms: ((b: Obj) => void)[] = [
      (b) => { b.category = 'medical' }, // fenced OUT of the v1 enum (council 2026-07-02)
      (b) => { b.tier = 'luxury' },
      (b) => { b.endYear = 1 }, // reversed window — structural, no layer can compute on it
      (b) => { b.startYear = -1 },
      (b) => { b.endYear = null }, // null-in-number-slot is named corruption, never lifelong
      (b) => { b.annualAmountReal = Number.NaN },
      // Negative amounts are the codec's to reject (review fold 2026-07-02): an offsetting
      // pair nets past the engine's post-summation gate — insight 046's netted-away class.
      (b) => { b.annualAmountReal = -5 },
      (b) => { b.label = 7 },
    ]
    for (const arm of arms) {
      const decoded = decodeScenario(mutated(withBudget, (o) => arm((o.budget as Obj[])[0]!)))
      expect(decoded.ok).toBe(false)
      if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
    }
  })

  it('the codec ceiling MAX_REAL_DOLLAR is source-bound to the engine ENGINE_MAX_DOLLAR (the mirror can never silently drift)', () => {
    // src/shared is a leaf that must not import engine, so the ceiling is RE-DECLARED, not imported — this
    // asserts the two stay byte-equal so a future engine-cap change forces the codec to follow (the
    // incomeBounds COLA_PCT_MAX source-bind precedent).
    expect(MAX_REAL_DOLLAR).toBe(ENGINE_MAX_DOLLAR)
  })

  it('v3 budget: an amount OVER the computable-domain ceiling is corruption; a large-but-legitimate amount at/below it passes (not over-strict)', () => {
    const withBudget: CurrentScenario = {
      ...CURRENT,
      budget: [{ category: 'housing', label: 'Estate', annualAmountReal: 30_000, tier: 'essentials', startYear: 0 }],
    }
    // An absurd/corrupted vault value the engine's own domain gate (finiteNonNeg ≤ ENGINE_MAX_DOLLAR) would
    // reject downstream — named LOUD at the sole restore gate, never clamped silent.
    const over = decodeScenario(mutated(withBudget, (o) => { (o.budget as Obj[])[0]!.annualAmountReal = MAX_REAL_DOLLAR * 10 }))
    expect(over.ok).toBe(false)
    if (!over.ok && over.reason === 'corrupt') expect(over.detail).toContain('budget[0].annualAmountReal')
    // At/below the INCLUSIVE ceiling: the bound itself and a lavish-but-real $5M/yr line both decode ok (the
    // codec is shape-only — reconciliation to annualSpendingReal is the engine's job, not the codec's).
    for (const v of [MAX_REAL_DOLLAR, 5_000_000]) {
      expect(decodeScenario(mutated(withBudget, (o) => { (o.budget as Obj[])[0]!.annualAmountReal = v })).ok, `${v} at/below ceiling`).toBe(true)
    }
  })

  // P3·U10 — the Roth-conversion lever (ADDITIVE-OPTIONAL within v3: the base CURRENT fixture
  // carries none and round-trips — the pre-U10-vault tolerant-reader proof; these arms cover
  // present-and-valid + present-and-corrupt). The codec is the SOLE restore gate for the plan
  // (the per-year vector is derived downstream — insight 046's multiplied-away class).
  it('v3 WITH a rothConversion plan round-trips exactly', () => {
    const withLever: CurrentScenario = {
      ...CURRENT,
      rothConversion: { annualAmountReal: 40_000, startYearOffset: 2, years: 5 },
    }
    expect(decodeScenario(encodeScenario(withLever))).toEqual({ ok: true, scenario: withLever, droppedAtoms: [] })
  })

  it('rothConversion corruption arms: zero/negative/non-finite amount, fractional/zero years, negative/fractional offset — each named corrupt', () => {
    const withLever: CurrentScenario = {
      ...CURRENT,
      rothConversion: { annualAmountReal: 40_000, startYearOffset: 2, years: 5 },
    }
    const arms: ((p: Obj) => void)[] = [
      (p) => { p.annualAmountReal = 0 }, // a zero plan is written as ABSENCE — present-but-zero is a writer bug
      (p) => { p.annualAmountReal = -40_000 },
      (p) => { p.annualAmountReal = null }, // DND-009: a nulled slot is corruption, never coerced
      (p) => { p.years = 0 },
      (p) => { p.years = 2.5 },
      (p) => { p.startYearOffset = -1 },
      (p) => { p.startYearOffset = 1.5 },
    ]
    for (const arm of arms) {
      const decoded = decodeScenario(mutated(withLever, (o) => arm(o.rothConversion as Obj)))
      expect(decoded.ok).toBe(false)
      if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
    }
  })

  it('v3 rothConversion: an amount OVER the computable-domain ceiling is corruption; a large-but-legitimate amount at/below it passes', () => {
    const withLever: CurrentScenario = {
      ...CURRENT,
      rothConversion: { annualAmountReal: 40_000, startYearOffset: 2, years: 5 },
    }
    // The engine clamps a requested conversion to [0, pretax − RMD] (taxOverlay.ts), so an over-ceiling
    // amount is latent there — but the codec is the SOLE gate for the RAW plan (insight 046) and must
    // fail LOUD on the corrupted magnitude the engine's domain gate would reject anyway.
    const over = decodeScenario(mutated(withLever, (o) => { (o.rothConversion as Obj).annualAmountReal = MAX_REAL_DOLLAR * 10 }))
    expect(over.ok).toBe(false)
    if (!over.ok && over.reason === 'corrupt') expect(over.detail).toContain('rothConversion.annualAmountReal')
    // At/below the INCLUSIVE ceiling: the bound itself and a large-but-real $2M/yr conversion decode ok.
    for (const v of [MAX_REAL_DOLLAR, 2_000_000]) {
      expect(decodeScenario(mutated(withLever, (o) => { (o.rothConversion as Obj).annualAmountReal = v })).ok, `${v} at/below ceiling`).toBe(true)
    }
  })

  // P3·U10 — the custom-order biconditional (the retirementAge-biconditional precedent:
  // a mismatched pair is unrepresentable-persisted, both directions).
  it("v3 WITH drawdownPolicy 'custom' + a full-permutation order round-trips exactly", () => {
    const withCustom: CurrentScenario = {
      ...CURRENT,
      drawdownPolicy: 'custom',
      drawdownOrder: ['roth', 'taxable', 'pretax'],
    }
    expect(decodeScenario(encodeScenario(withCustom))).toEqual({ ok: true, scenario: withCustom, droppedAtoms: [] })
  })

  it("'custom' WITHOUT an order is REJECTED (the order is required, never guessed)", () => {
    const d = decodeScenario(mutated(CURRENT, (o) => { o.drawdownPolicy = 'custom' }))
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('drawdownOrder')
  })

  it('an order riding a NAMED policy is REJECTED (it would silently not govern)', () => {
    const d = decodeScenario(mutated(CURRENT, (o) => { o.drawdownOrder = ['roth', 'taxable', 'pretax'] }))
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('drawdownOrder')
  })

  it('drawdownOrder corruption arms: short, duplicated, unknown key, hsa (never a general source) — each corrupt', () => {
    const withCustom: CurrentScenario = {
      ...CURRENT,
      drawdownPolicy: 'custom',
      drawdownOrder: ['roth', 'taxable', 'pretax'],
    }
    const bads: unknown[] = [
      ['roth', 'taxable'], // short — not a permutation
      ['roth', 'roth', 'taxable'], // duplicated
      ['roth', 'taxable', 'crypto'], // unknown key
      ['roth', 'taxable', 'hsa'], // the medical-earmarked bucket is unrepresentable in an order
      ['roth', 'taxable', 'pretax', 'roth'], // too long
    ]
    for (const bad of bads) {
      const decoded = decodeScenario(mutated(withCustom, (o) => { o.drawdownOrder = bad }))
      expect(decoded.ok).toBe(false)
      if (!decoded.ok) expect(decoded.reason).toBe('corrupt')
    }
  })

  // P3·U11 — the enhanced-subsidy regime toggle + the healthcare vintage stamp (both
  // additive-optional; the budget/rothConversion tolerant-reader precedent).
  it('v3 WITH enhancedSubsidies: true + a healthcare vintage stamp round-trips exactly', () => {
    const withU11: CurrentScenario = {
      ...CURRENT,
      enhancedSubsidies: true,
      healthcareVintage: {
        coverageYear: 2026,
        acaStatus: 'reverted to pre-ARPA (400% FPL cliff back; higher contribution %s)',
        acaVerifiedOn: '2026-06-04',
        fplGuidelineYear: 2025,
        irmaaTopTierFrozenThrough: 2027,
        partBStandardMonthly: 123.45, // shape-only fixture value (the codec validates types, not the CMS figure)
      },
    }
    expect(decodeScenario(encodeScenario(withU11))).toEqual({ ok: true, scenario: withU11, droppedAtoms: [] })
  })

  it('enhancedSubsidies must be the LITERAL true — false/1/"yes" are writer bugs named corrupt (the writer strips the key on revert; absence IS the reverted regime)', () => {
    for (const bad of [false, 1, 'yes', 0]) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.enhancedSubsidies = bad }))
      expect(d.ok, `enhancedSubsidies=${String(bad)} must be rejected`).toBe(false)
      if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('enhancedSubsidies')
    }
  })

  it('healthcareVintage is one ATOMIC object — a missing clock, a non-integer year, or a non-string status each reject (a partial stamp set is meaningless)', () => {
    const stamp = {
      coverageYear: 2026, acaStatus: 'reverted', acaVerifiedOn: '2026-06-04',
      fplGuidelineYear: 2025, irmaaTopTierFrozenThrough: 2027, partBStandardMonthly: 123.45,
    }
    const bads: Array<(o: Obj) => void> = [
      (o) => { o.healthcareVintage = { ...stamp, coverageYear: undefined } }, // missing clock
      (o) => { o.healthcareVintage = { ...stamp, coverageYear: 2026.5 } }, // non-integer year
      (o) => { o.healthcareVintage = { ...stamp, acaStatus: 7 } }, // non-string status
      (o) => { o.healthcareVintage = { ...stamp, partBStandardMonthly: null } }, // DND-009 null
      (o) => { o.healthcareVintage = 'reverted' }, // not an object
    ]
    for (const mutate of bads) {
      const d = decodeScenario(mutated(CURRENT, mutate))
      expect(d.ok).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
    }
  })

  // The ask-for-Medicare-extras payment fork (wf_efc6ece2-675 — additive-optional; the
  // biconditional discipline is the drawdownOrder precedent, both directions).
  it('v3 WITH medicareExtrasByPerson round-trips exactly across all four kinds; absent decodes unchanged', () => {
    const arms: CurrentScenario[] = [
      { ...CURRENT, medicareExtrasByPerson: [{ kind: 'entered', monthly: 220 }, { kind: 'none' }] },
      { ...CURRENT, medicareExtrasByPerson: [{ kind: 'typical', adoptionVintage: 'extras-2026a' }, { kind: 'unanswered' }] },
      { ...CURRENT, medicareExtrasByPerson: [{ kind: 'entered', monthly: 0 }, { kind: 'entered', monthly: 1_500 }] }, // an explicit $0 entry is honest
    ]
    for (const s of arms) expect(decodeScenario(encodeScenario(s))).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    expect(decodeScenario(encodeScenario(CURRENT))).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] }) // pre-unit vault untouched
  })

  it('extras corruption arms: negative/over-ceiling/NaN dollar, both biconditional directions, garbage kind, length mismatch — each corrupt (the strict needNonNegativeDollar path, never optFinite)', () => {
    const bads: Array<(o: Obj) => void> = [
      // A NEGATIVE entered dollar — the insight-046 netted-away optimistic class.
      (o) => { o.medicareExtrasByPerson = [{ kind: 'entered', monthly: -50 }, { kind: 'none' }] },
      // Over the computable-domain ceiling.
      (o) => { o.medicareExtrasByPerson = [{ kind: 'entered', monthly: MAX_REAL_DOLLAR * 2 }, { kind: 'none' }] },
      // A null dollar (the JSON shadow of NaN).
      (o) => { o.medicareExtrasByPerson = [{ kind: 'entered', monthly: null }, { kind: 'none' }] },
      // 'entered' WITHOUT a dollar — the half-answer is unrepresentable-persisted.
      (o) => { o.medicareExtrasByPerson = [{ kind: 'entered' }, { kind: 'none' }] },
      // A dollar riding a non-'entered' kind (it would not price — writer bug).
      (o) => { o.medicareExtrasByPerson = [{ kind: 'none', monthly: 100 }, { kind: 'none' }] },
      // 'typical' WITHOUT its adoption vintage.
      (o) => { o.medicareExtrasByPerson = [{ kind: 'typical' }, { kind: 'none' }] },
      // A vintage riding a non-'typical' kind (no adoption occurred — writer bug).
      (o) => { o.medicareExtrasByPerson = [{ kind: 'entered', monthly: 100, adoptionVintage: 'extras-2026a' }, { kind: 'none' }] },
      // Garbage kind.
      (o) => { o.medicareExtrasByPerson = [{ kind: 'ma-plan' }, { kind: 'none' }] },
      // Length mismatch — a short vector would silently $0 the missing member.
      (o) => { o.medicareExtrasByPerson = [{ kind: 'none' }] },
      (o) => { o.medicareExtrasByPerson = [{ kind: 'none' }, { kind: 'none' }, { kind: 'none' }] },
      // Not an array.
      (o) => { o.medicareExtrasByPerson = { kind: 'none' } },
    ]
    for (const mutate of bads) {
      const d = decodeScenario(mutated(CURRENT, mutate))
      expect(d.ok).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
    }
  })

  it('healthcareVintage tolerates the ADDITIVE extras-typical vintage: present-string passes, absent passes (pre-extras stamp), non-string rejects', () => {
    const stamp = {
      coverageYear: 2026, acaStatus: 'reverted', acaVerifiedOn: '2026-06-04',
      fplGuidelineYear: 2025, irmaaTopTierFrozenThrough: 2027, partBStandardMonthly: 123.45,
    }
    const withVintage: CurrentScenario = {
      ...CURRENT,
      healthcareVintage: { ...stamp, medicareExtrasTypicalVintage: 'extras-2026a' },
    }
    expect(decodeScenario(encodeScenario(withVintage))).toEqual({ ok: true, scenario: withVintage, droppedAtoms: [] })
    const without: CurrentScenario = { ...CURRENT, healthcareVintage: stamp }
    expect(decodeScenario(encodeScenario(without))).toEqual({ ok: true, scenario: without, droppedAtoms: [] })
    const bad = decodeScenario(mutated(CURRENT, (o) => { o.healthcareVintage = { ...stamp, medicareExtrasTypicalVintage: 7 } }))
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.reason).toBe('corrupt')
  })

  it('healthcareVintage tolerates the ADDITIVE Part-B-trend vintage: present-string passes, absent passes (pre-trend stamp), non-string rejects', () => {
    // The trend unit's sibling of the extras-typical arm above (the review fold, 2026-07-19 —
    // the guard existed untested; a deleted guard would let a non-string vintage decode clean
    // and turn deriveStaleness's compare into an unconditional false 'rules changed' note).
    const stamp = {
      coverageYear: 2026, acaStatus: 'reverted', acaVerifiedOn: '2026-06-04',
      fplGuidelineYear: 2025, irmaaTopTierFrozenThrough: 2027, partBStandardMonthly: 123.45,
    }
    const withVintage: CurrentScenario = {
      ...CURRENT,
      healthcareVintage: { ...stamp, partBTrendVintage: 'medicare-trend-2026a' },
    }
    expect(decodeScenario(encodeScenario(withVintage))).toEqual({ ok: true, scenario: withVintage, droppedAtoms: [] })
    const without: CurrentScenario = { ...CURRENT, healthcareVintage: stamp }
    expect(decodeScenario(encodeScenario(without))).toEqual({ ok: true, scenario: without, droppedAtoms: [] })
    const bad = decodeScenario(mutated(CURRENT, (o) => { o.healthcareVintage = { ...stamp, partBTrendVintage: 7 } }))
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.reason).toBe('corrupt')
  })

  // P3·U13 — the save wall-time anchor + the two new vintage stamps (additive-optional).
  it('v3 WITH savedAt + taxVintageDetail + dateVintage round-trips exactly; absent-all decodes unchanged (the legacy-vault arm)', () => {
    const withU13: CurrentScenario = {
      ...CURRENT,
      savedAt: 20_643, // ~2026-07 as an epoch-day — shape-only fixture value
      taxVintageDetail: { taxYear: 2026, legalBasis: 'OBBBA — One Big Beautiful Bill Act, signed 2025-07-04' },
      dateVintage: { contributionYear: 2026, blendSnapshotAsOf: '2026-04-30' },
    }
    expect(decodeScenario(encodeScenario(withU13))).toEqual({ ok: true, scenario: withU13, droppedAtoms: [] })
    // The legacy vault (none of the three) is untouched by the U13 vocabulary.
    expect(decodeScenario(encodeScenario(CURRENT))).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
  })

  it('savedAt is RANGE-gated, not merely finite (insight 046): an epoch-MILLISECOND value, a negative, a float, and both just-out-of-range days reject; both boundaries pass', () => {
    const bads = [
      Date.parse('2026-07-09'), // the epoch-ms trap — finite, integer, reads as year ~55000
      -1,
      20_643.5, // non-integer
      SAVED_AT_EPOCH_DAY_MIN - 1,
      SAVED_AT_EPOCH_DAY_MAX + 1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]
    for (const bad of bads) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.savedAt = bad }))
      expect(d.ok, `savedAt=${String(bad)} must be rejected`).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
    }
    for (const boundary of [SAVED_AT_EPOCH_DAY_MIN, SAVED_AT_EPOCH_DAY_MAX]) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.savedAt = boundary }))
      expect(d.ok, `savedAt=${boundary} (boundary) must pass — the gate must not be over-strict`).toBe(true)
    }
  })

  it('taxVintageDetail and dateVintage are ATOMIC objects — a missing field, a non-integer year, or a non-string each reject (the healthcareVintage precedent)', () => {
    const bads: Array<(o: Obj) => void> = [
      (o) => { o.taxVintageDetail = { taxYear: 2026 } }, // missing legalBasis
      (o) => { o.taxVintageDetail = { taxYear: 2026.5, legalBasis: 'OBBBA' } }, // non-integer year
      (o) => { o.taxVintageDetail = { taxYear: 2026, legalBasis: 7 } }, // non-string basis
      (o) => { o.taxVintageDetail = 'OBBBA-2025' }, // not an object (the legacy-string confusion)
      (o) => { o.dateVintage = { contributionYear: 2026 } }, // missing blendSnapshotAsOf
      (o) => { o.dateVintage = { contributionYear: null, blendSnapshotAsOf: '2026-04-30' } }, // DND-009 null
      (o) => { o.dateVintage = { contributionYear: 2026, blendSnapshotAsOf: 20260430 } }, // non-string as-of
    ]
    for (const mutate of bads) {
      const d = decodeScenario(mutated(CURRENT, mutate))
      expect(d.ok).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
    }
  })

  it('dateVintage tolerates the ADDITIVE working-years vintage (the pay check\'s U13): present-string passes, absent passes (a stamp minted before the table), a non-string is corrupt at the top level', () => {
    // The healthcare sub-vintage twin (above). A deleted guard would let a numeric stamp decode
    // clean and turn the working-years clock's compare into an unconditional "moved"; a REQUIRED
    // member would reject every stamp minted before the table existed.
    const stamp = { contributionYear: 2026, blendSnapshotAsOf: '2026-04-30' }
    const withVintage: CurrentScenario = { ...CURRENT, dateVintage: { ...stamp, workingYearsVintage: 'working-years-2026a' } }
    expect(decodeScenario(encodeScenario(withVintage))).toEqual({ ok: true, scenario: withVintage, droppedAtoms: [] })
    const without: CurrentScenario = { ...CURRENT, dateVintage: stamp }
    const decoded = decodeScenario(encodeScenario(without))
    expect(decoded).toEqual({ ok: true, scenario: without, droppedAtoms: [] })
    if (decoded.ok && decoded.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) {
      expect(decoded.scenario.dateVintage?.workingYearsVintage).toBeUndefined()
    }
    for (const bad of [2026, null, true, { year: 2026 }]) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.dateVintage = { ...stamp, workingYearsVintage: bad } }))
      expect(d.ok, `workingYearsVintage=${JSON.stringify(bad)} must be rejected`).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
      if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('dateVintage.workingYearsVintage')
    }
  })

  // The state-tax unit — retirementState (a needVocab enum) + the stateTaxVintage stamp (an
  // atomic object). Additive-optional: a pre-unit vault lacks both and decodes unchanged.
  it('v3 WITH retirementState round-trips exactly — a PRICED state (NC), an explicit "elsewhere", and ABSENT (pre-unit) all persist as themselves', () => {
    const nc: CurrentScenario = { ...CURRENT, retirementState: 'NC' }
    const elsewhere: CurrentScenario = { ...CURRENT, retirementState: 'elsewhere' }
    // A PRICED state persists as a fact.
    expect(decodeScenario(encodeScenario(nc))).toEqual({ ok: true, scenario: nc, droppedAtoms: [] })
    // 'elsewhere' is an EXPLICIT vocab member — a chosen "somewhere else" persists as itself,
    // never collapsed to absence (distinct from never-asked; the advocate's trust law).
    expect(decodeScenario(encodeScenario(elsewhere))).toEqual({ ok: true, scenario: elsewhere, droppedAtoms: [] })
    // ABSENT: the pre-unit / unanswered vault is untouched by the new vocabulary (tolerant reader).
    expect(decodeScenario(encodeScenario(CURRENT))).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (decodeScenario(encodeScenario(CURRENT)).ok) {
      const d = decodeScenario(encodeScenario(CURRENT))
      if (d.ok && d.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) expect(d.scenario.retirementState).toBeUndefined()
    }
  })

  it('every DEFERRED roster state (SC/GA/DE) is a legitimate persistable value (recognised-but-unpriced), and an out-of-vocab string fails decode CALMLY (corrupt, never silently unpriced)', () => {
    for (const deferred of ['SC', 'GA', 'DE'] as const) {
      const s: CurrentScenario = { ...CURRENT, retirementState: deferred }
      expect(decodeScenario(encodeScenario(s)), `${deferred} must round-trip`).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    }
    // The needVocab rejection arm: an out-of-roster string (a typo'd state, a lowercase code, a
    // full name) is corruption named LOUD — NEVER silently treated as 'elsewhere'/unpriced (a
    // typo'd 'NC' silently unpriced would UNDERSTATE tax for a household that meant a priced state).
    for (const bad of ['NY', 'nc', 'North Carolina', 'PR', '', 42, null]) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.retirementState = bad }))
      expect(d.ok, `retirementState=${String(bad)} must be rejected`).toBe(false)
      if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('retirementState')
    }
  })

  // Act-4 · U15 — the chosen Tier-2 goal (a needVocab enum, additive-optional). ABSENT is the
  // explicit unset sentinel (burned/062 — never a default goal); an out-of-vocab string is corrupt.
  it('v3 WITH chosenGoal round-trips exactly — both goals persist; ABSENT (pre-U15/unset) decodes untouched; an out-of-vocab goal is corrupt (never a default)', () => {
    for (const goal of ['leave-more', 'pay-less-tax'] as const) {
      const s: CurrentScenario = { ...CURRENT, chosenGoal: goal }
      expect(decodeScenario(encodeScenario(s)), `${goal} must round-trip`).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    }
    // ABSENT: the unset sentinel — a pre-U15 vault (or an unchosen goal) decodes unchanged.
    const decoded = decodeScenario(encodeScenario(CURRENT))
    expect(decoded).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (decoded.ok && decoded.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) expect(decoded.scenario.chosenGoal).toBeUndefined()
    // The needVocab rejection arm: a fabricated / typo'd goal is corruption named LOUD, NEVER coerced
    // to a plausible default goal (asserting a goal the user never picked is the calm-but-wrong shape).
    for (const bad of ['leave more', 'PAY-LESS-TAX', 'live-bigger-now', '', 1, null]) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.chosenGoal = bad }))
      expect(d.ok, `chosenGoal=${String(bad)} must be rejected`).toBe(false)
      if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('chosenGoal')
    }
  })

  // The assumed heir bracket (additive-optional). RANGE-gated on restore, not merely finite: the
  // engine's `afterTaxBequestPerPath` THROWS outside [0, 1), so this codec is the only thing between
  // a tampered/corrupt vault and a mid-solve explosion. The upper bound is EXCLUSIVE.
  it('v3 WITH heirBracket round-trips; ABSENT decodes untouched; anything outside [0, 1) is corrupt — including a percent typed as a fraction', () => {
    for (const rate of [0, 0.1, 0.24, 0.37, 0.999]) {
      const s: CurrentScenario = { ...CURRENT, heirBracket: rate }
      expect(decodeScenario(encodeScenario(s)), `${rate} must round-trip`).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    }
    // ABSENT: "took our default" — a vault predating the seat decodes unchanged, NOT seeded to 0.24.
    const decoded = decodeScenario(encodeScenario(CURRENT))
    expect(decoded).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (decoded.ok && decoded.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) expect(decoded.scenario.heirBracket).toBeUndefined()
    // The rejection arm. `24` is the one that matters most: a percent where a fraction belongs is
    // FINITE and in no way suspicious to a naive guard, and it detonates inside the engine one beat
    // later. `1` matters second: it is a legal [0,1] fraction that this field's EXCLUSIVE bound must
    // still reject, which is why `needUnitFraction` could not be reused.
    for (const bad of [24, 1, 1.5, -0.01, Number.NaN, Number.POSITIVE_INFINITY, '0.24', null]) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.heirBracket = bad }))
      expect(d.ok, `heirBracket=${String(bad)} must be rejected`).toBe(false)
      if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('heirBracket')
    }
  })

  // The pay check's W (`docs/plans/features/working-year-pay-check-build-spec.md` KTD4 / U7 —
  // additive-optional, the heirBracket precedent). A kind-discriminated object over a CLOSED
  // vocabulary; the figure is ANNUAL real $, refused ≤ 0 (KTD4) and over the ceiling (insight 046).
  // On the restore path the codec is the only gate for the kind, the period and the reading — the
  // engine sees only the figure.
  const W_CONFIRMED: WorkingYearCostV3 = { kind: 'confirmed', quotedReal: 84_000, stateTaxReading: 'unpriced' }
  const W_ENTERED: WorkingYearCostV3 = {
    kind: 'entered',
    amountReal: 96_000,
    entryPeriod: 'month',
    stateTaxReading: 'class-based',
  }

  it('v3 WITH workingYearCost round-trips exactly — both kinds, both entry periods, every state-tax reading, a cents figure; ABSENT decodes untouched', () => {
    const answers: WorkingYearCostV3[] = [
      W_CONFIRMED,
      W_ENTERED,
      { kind: 'confirmed', quotedReal: 36_000.25, stateTaxReading: 'agi-derived' },
      { kind: 'entered', amountReal: 1, entryPeriod: 'year', stateTaxReading: 'none' },
    ]
    for (const w of answers) {
      const s: CurrentScenario = { ...CURRENT, workingYearCost: w }
      expect(decodeScenario(encodeScenario(s)), `${w.kind} / ${w.stateTaxReading}`).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    }
    // ABSENT: no W was ever answered (every pre-pay-check vault) — decodes unchanged, never seeded.
    const decoded = decodeScenario(encodeScenario(CURRENT))
    expect(decoded).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (decoded.ok && decoded.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) expect(decoded.scenario.workingYearCost).toBeUndefined()
    // The top-level null rides the every-field null sweep below; this pins that the sweep reaches W.
    expect(SCENARIO_V3_FIELDS).toContain('workingYearCost')
  })

  it('workingYearCost ceiling: the figure AT the inclusive ceiling passes on each kind; one dollar over it is corrupt (finiteness is not range, insight 046)', () => {
    for (const w of [
      { ...W_CONFIRMED, quotedReal: MAX_REAL_DOLLAR },
      { ...W_ENTERED, amountReal: MAX_REAL_DOLLAR },
    ]) {
      expect(decodeScenario(mutated(CURRENT, (o) => { o.workingYearCost = w })).ok, `${w.kind} at the ceiling`).toBe(true)
    }
    for (const [w, field] of [
      [{ ...W_CONFIRMED, quotedReal: MAX_REAL_DOLLAR + 1 }, 'quotedReal'],
      [{ ...W_ENTERED, amountReal: MAX_REAL_DOLLAR + 1 }, 'amountReal'],
      [{ ...W_CONFIRMED, quotedReal: MAX_REAL_DOLLAR * 10 }, 'quotedReal'],
      [{ ...W_ENTERED, amountReal: MAX_REAL_DOLLAR * 10 }, 'amountReal'],
    ] as const) {
      const d = decodeScenario(mutated(CURRENT, (o) => { o.workingYearCost = w }))
      expect(d.ok, `${field} over the ceiling`).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
      if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain(`workingYearCost.${field}`)
    }
  })

  /** Each corrupt W, and the field its refusal must name (the path is the codec's only message to a
   *  maintainer, so a refusal naming the wrong field is a defect of its own). NaN and ±Infinity have
   *  no JSON spelling — they reach the codec as their JSON shadow, null (DND 009). */
  const badWorkingYearCostArms: ReadonlyArray<readonly [string, unknown, string]> = [
    // Not an object at all — a bare number (KTD4's rejected shape: staleness would be undetectable).
    ['a bare number', 84_000, 'workingYearCost:'],
    ['a bare kind string', 'confirmed', 'workingYearCost:'],
    ['an array', [W_CONFIRMED], 'workingYearCost:'],
    // The kind: closed. Build 2's surplus answer gets its own top-level key, never a kind here.
    ['an unknown kind (surplus)', { ...W_CONFIRMED, kind: 'surplus' }, 'workingYearCost.kind'],
    ['an empty kind', { ...W_CONFIRMED, kind: '' }, 'workingYearCost.kind'],
    ['a numeric kind', { ...W_CONFIRMED, kind: 1 }, 'workingYearCost.kind'],
    ['a null kind', { ...W_CONFIRMED, kind: null }, 'workingYearCost.kind'],
    ['a missing kind', { quotedReal: 84_000, stateTaxReading: 'unpriced' }, 'workingYearCost.kind'],
    // The reading: required on BOTH kinds, in the PERSISTED vocabulary — the engine's own
    // `StateBaseSystem` names are refused, which pins the renamed vocabulary.
    ['the engine name federal-agi-derived', { ...W_CONFIRMED, stateTaxReading: 'federal-agi-derived' }, 'workingYearCost.stateTaxReading'],
    ['the engine name no-income-tax', { ...W_ENTERED, stateTaxReading: 'no-income-tax' }, 'workingYearCost.stateTaxReading'],
    ['a state code for a reading', { ...W_CONFIRMED, stateTaxReading: 'NC' }, 'workingYearCost.stateTaxReading'],
    ['a missing reading (confirmed)', { kind: 'confirmed', quotedReal: 84_000 }, 'workingYearCost.stateTaxReading'],
    ['a missing reading (entered)', { kind: 'entered', amountReal: 96_000, entryPeriod: 'month' }, 'workingYearCost.stateTaxReading'],
    ['a null reading (confirmed)', { ...W_CONFIRMED, stateTaxReading: null }, 'workingYearCost.stateTaxReading'],
    ['a null reading (entered)', { ...W_ENTERED, stateTaxReading: null }, 'workingYearCost.stateTaxReading'],
    // Each kind missing its figure.
    ['confirmed without quotedReal', { kind: 'confirmed', stateTaxReading: 'unpriced' }, 'workingYearCost.quotedReal'],
    ['entered without amountReal', { kind: 'entered', entryPeriod: 'month', stateTaxReading: 'none' }, 'workingYearCost.amountReal'],
    // A figure that is there but not a finite number.
    ['a null quotedReal', { ...W_CONFIRMED, quotedReal: null }, 'workingYearCost.quotedReal'],
    ['a null amountReal', { ...W_ENTERED, amountReal: null }, 'workingYearCost.amountReal'],
    ['a NaN quotedReal', { ...W_CONFIRMED, quotedReal: Number.NaN }, 'workingYearCost.quotedReal'],
    ['a NaN amountReal', { ...W_ENTERED, amountReal: Number.NaN }, 'workingYearCost.amountReal'],
    ['an Infinity quotedReal', { ...W_CONFIRMED, quotedReal: Number.POSITIVE_INFINITY }, 'workingYearCost.quotedReal'],
    ['an Infinity amountReal', { ...W_ENTERED, amountReal: Number.POSITIVE_INFINITY }, 'workingYearCost.amountReal'],
    ['a string quotedReal', { ...W_CONFIRMED, quotedReal: '84000' }, 'workingYearCost.quotedReal'],
    // ≤ 0 on each kind (KTD4): intake never commits a $0 answer, so a present one is a writer bug.
    ['a zero quotedReal', { ...W_CONFIRMED, quotedReal: 0 }, 'workingYearCost.quotedReal'],
    ['a zero amountReal', { ...W_ENTERED, amountReal: 0 }, 'workingYearCost.amountReal'],
    ['a negative quotedReal', { ...W_CONFIRMED, quotedReal: -84_000 }, 'workingYearCost.quotedReal'],
    ['a negative amountReal', { ...W_ENTERED, amountReal: -1 }, 'workingYearCost.amountReal'],
    // The other kind's fields, both directions (the extras biconditional precedent).
    ['confirmed carrying amountReal', { ...W_CONFIRMED, amountReal: 84_000 }, 'workingYearCost.amountReal'],
    ['confirmed carrying entryPeriod', { ...W_CONFIRMED, entryPeriod: 'month' }, 'workingYearCost.entryPeriod'],
    ['entered carrying quotedReal', { ...W_ENTERED, quotedReal: 84_000 }, 'workingYearCost.quotedReal'],
    // The entered figure's period: required, in the spend vocabulary.
    ['entered without entryPeriod', { kind: 'entered', amountReal: 96_000, stateTaxReading: 'none' }, 'workingYearCost.entryPeriod'],
    ['a null entryPeriod', { ...W_ENTERED, entryPeriod: null }, 'workingYearCost.entryPeriod'],
    ['an entryPeriod of week', { ...W_ENTERED, entryPeriod: 'week' }, 'workingYearCost.entryPeriod'],
  ]

  it.each(badWorkingYearCostArms)('workingYearCost with %s is CORRUPT, naming the field it refused', (_label, bad, field) => {
    const d = decodeScenario(mutated(CURRENT, (o) => { o.workingYearCost = bad }))
    expect(d.ok).toBe(false)
    if (!d.ok) expect(d.reason).toBe('corrupt')
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain(field)
  })

  // The keep stamp (build 2's KTD10, R13): a yes kept through the stale note's door is an `entered`
  // figure carrying the quote it was kept over. Optional on `entered` (absent = typed), refused on
  // `confirmed`, and run like the figures: finite, then > 0, then ≤ the ceiling (insight 046).
  const W_KEPT: WorkingYearCostV3 = {
    kind: 'entered',
    amountReal: 84_000,
    entryPeriod: 'year',
    stateTaxReading: 'unpriced',
    keptOverQuoteReal: 78_000,
  }

  it('the keep stamp round-trips on an entered W — a cents stamp, and one AT the inclusive ceiling', () => {
    for (const w of [W_KEPT, { ...W_KEPT, keptOverQuoteReal: 77_999.99 }, { ...W_KEPT, keptOverQuoteReal: MAX_REAL_DOLLAR }]) {
      const s: CurrentScenario = { ...CURRENT, workingYearCost: w }
      expect(decodeScenario(encodeScenario(s)), String(w.kind === 'entered' && w.keptOverQuoteReal)).toEqual({
        ok: true,
        scenario: s,
        droppedAtoms: [],
      })
    }
  })

  const badKeepStampArms: ReadonlyArray<readonly [string, unknown]> = [
    ['a null stamp (the JSON shadow of NaN)', { ...W_KEPT, keptOverQuoteReal: null }],
    ['a NaN stamp', { ...W_KEPT, keptOverQuoteReal: Number.NaN }],
    ['an Infinity stamp', { ...W_KEPT, keptOverQuoteReal: Number.POSITIVE_INFINITY }],
    ['a string stamp', { ...W_KEPT, keptOverQuoteReal: '78000' }],
    ['a zero stamp', { ...W_KEPT, keptOverQuoteReal: 0 }],
    ['a negative stamp', { ...W_KEPT, keptOverQuoteReal: -78_000 }],
    ['a stamp one dollar over the ceiling', { ...W_KEPT, keptOverQuoteReal: MAX_REAL_DOLLAR + 1 }],
    ['a stamp on a confirmed answer', { ...W_CONFIRMED, keptOverQuoteReal: 78_000 }],
  ]

  it.each(badKeepStampArms)('workingYearCost with %s is CORRUPT, naming keptOverQuoteReal', (_label, bad) => {
    const d = decodeScenario(mutated(CURRENT, (o) => { o.workingYearCost = bad }))
    expect(d.ok).toBe(false)
    if (!d.ok) expect(d.reason).toBe('corrupt')
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('workingYearCost.keptOverQuoteReal')
  })

  it('workingYearCost is a tolerant reader too — an UNKNOWN extra key passes; only the other kind\'s KNOWN fields are refused', () => {
    // The reconciliation of U7's "a stray figure on the wrong kind" with the file's tolerant-reader
    // law: the refused strays are the named sibling fields above, never an arbitrary additive key.
    for (const w of [{ ...W_CONFIRMED, futureAdditiveField: 'present' }, { ...W_ENTERED, note: 1 }]) {
      expect(decodeScenario(mutated(CURRENT, (o) => { o.workingYearCost = w })).ok, w.kind).toBe(true)
    }
  })

  // ───────────────────────────────────────────────────────────────────────────────────────────
  // Build 2 — the left-over answer (R1, R2, KTD1), the field the schema-v5 bump exists for.
  // ───────────────────────────────────────────────────────────────────────────────────────────

  it('a version-5 save with each reply round-trips byte for byte — on a plan without W (R2) and beside a W; ABSENT decodes untouched and is written as absent', () => {
    const replies: WorkingYearLeftOverV5[] = [
      LEFT_OVER_SAVED,
      { kind: 'saved', quotedReal: 1 },
      { kind: 'saved', quotedReal: MAX_REAL_DOLLAR },
      { kind: 'spent' },
      { kind: 'not-sure' },
    ]
    for (const answer of replies) {
      for (const base of [CURRENT, { ...CURRENT, workingYearCost: W_CONFIRMED }]) {
        const s: CurrentScenario = { ...base, workingYearLeftOver: answer }
        const bytes = encodeScenario(s)
        const decoded = decodeScenario(bytes)
        const label = `${answer.kind} / W ${base.workingYearCost === undefined ? 'absent' : 'present'}`
        expect(decoded, label).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
        if (decoded.ok) expect(encodeScenario(decoded.scenario), `${label}: byte for byte`).toEqual(bytes)
      }
    }
    // ABSENT: unanswered — no key on disk, none in memory (never a token, never `?? 'spent'`).
    const raw = JSON.parse(new TextDecoder().decode(encodeScenario(CURRENT))) as Obj
    expect('workingYearLeftOver' in raw).toBe(false)
    const decoded = decodeScenario(encodeScenario(CURRENT))
    expect(decoded).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (decoded.ok) expect('workingYearLeftOver' in decoded.scenario).toBe(false)
    // The top-level null rides the every-field null sweep below; this pins that the sweep reaches it.
    expect(SCENARIO_V3_FIELDS).toContain('workingYearLeftOver')
  })

  /** Each corrupt answer, and the field its refusal must name. NaN and ±Infinity reach the codec as their
   *  JSON shadow, null (DND 009). */
  const badLeftOverArms: ReadonlyArray<readonly [string, unknown, string]> = [
    ['a bare kind string', 'saved', 'workingYearLeftOver:'],
    ['a bare number', 16_985, 'workingYearLeftOver:'],
    ['an array', [LEFT_OVER_SAVED], 'workingYearLeftOver:'],
    ['an unknown kind', { kind: 'some' }, 'workingYearLeftOver.kind'],
    ['the unanswered state spelled as a token', { kind: 'absent' }, 'workingYearLeftOver.kind'],
    ['not-sure spelled another way', { kind: 'unsure' }, 'workingYearLeftOver.kind'],
    ['a missing kind', { quotedReal: 16_985 }, 'workingYearLeftOver.kind'],
    ['a null kind', { kind: null, quotedReal: 16_985 }, 'workingYearLeftOver.kind'],
    ['saved without quotedReal', { kind: 'saved' }, 'workingYearLeftOver.quotedReal'],
    ['a null quotedReal', { kind: 'saved', quotedReal: null }, 'workingYearLeftOver.quotedReal'],
    ['a NaN quotedReal', { kind: 'saved', quotedReal: Number.NaN }, 'workingYearLeftOver.quotedReal'],
    ['an Infinity quotedReal', { kind: 'saved', quotedReal: Number.POSITIVE_INFINITY }, 'workingYearLeftOver.quotedReal'],
    ['a string quotedReal', { kind: 'saved', quotedReal: '16985' }, 'workingYearLeftOver.quotedReal'],
    ['a non-integer quotedReal', { kind: 'saved', quotedReal: 16_985.5 }, 'workingYearLeftOver.quotedReal'],
    ['a zero quotedReal', { kind: 'saved', quotedReal: 0 }, 'workingYearLeftOver.quotedReal'],
    ['a negative quotedReal', { kind: 'saved', quotedReal: -1 }, 'workingYearLeftOver.quotedReal'],
    ['a quotedReal one dollar over the ceiling', { kind: 'saved', quotedReal: MAX_REAL_DOLLAR + 1 }, 'workingYearLeftOver.quotedReal'],
    ['spent carrying a figure', { kind: 'spent', quotedReal: 16_985 }, 'workingYearLeftOver.quotedReal'],
    ['not-sure carrying a figure', { kind: 'not-sure', quotedReal: 16_985 }, 'workingYearLeftOver.quotedReal'],
  ]

  it.each(badLeftOverArms)('workingYearLeftOver with %s is CORRUPT, naming the field it refused', (_label, bad, field) => {
    const d = decodeScenario(mutated(CURRENT, (o) => { o.workingYearLeftOver = bad }))
    expect(d.ok).toBe(false)
    if (!d.ok) expect(d.reason).toBe('corrupt')
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain(field)
  })

  it('workingYearLeftOver is a tolerant reader too — an UNKNOWN extra key passes on every reply', () => {
    for (const a of [{ ...LEFT_OVER_SAVED, note: 'x' }, { kind: 'spent', futureAdditiveField: 1 }, { kind: 'not-sure', note: true }]) {
      expect(decodeScenario(mutated(CURRENT, (o) => { o.workingYearLeftOver = a })).ok, a.kind).toBe(true)
    }
  })

  // ───────────────────────────────────────────────────────────────────────────────────────────
  // Act-4 · U17 · S3 — the saved-recommendation record (the FIRST tolerated drop in this codec).
  // ───────────────────────────────────────────────────────────────────────────────────────────

  /** A complete, valid record — the shape a real S5 save-gesture mint produces. */
  const RECORD: SavedRecommendationV3 = {
    mintedAt: 20_500,
    fingerprint: 'solver-run-fp/v2:{"goal"=s"leave-more"}',
    solverCodeVersion: 1,
    goal: 'leave-more',
    action: { candidateId: 'baseline:taxable-first:0', policy: 'taxable-first' },
    verdict: {
      grade: 'just-do-it',
      subTenthCollapse: false,
      noChange: false,
      surplusRegime: false,
      noDollarRegister: false,
    },
    era: {
      appDefaultVersion: 'defaults-2026-06',
      taxVintageDetail: { taxYear: 2026, legalBasis: 'OBBBA' },
      dateVintage: { contributionYear: 2026, blendSnapshotAsOf: '2026-01-01' },
      stateTaxVintage: { ncProfile: '{"nc":1}', paProfile: '{"pa":1}', flProfile: '{"fl":0}' },
      healthcareVintage: {
        coverageYear: 2026,
        acaStatus: 'reverted',
        acaVerifiedOn: '2026-07-01',
        fplGuidelineYear: 2025,
        irmaaTopTierFrozenThrough: 2028,
        partBStandardMonthly: 206.5,
      },
    },
  }

  it('v3 WITH a saved recommendation round-trips EXACTLY (every enum, the optional grade, all five era fields), reporting NO dropped atom; ABSENT decodes untouched', () => {
    const s: CurrentScenario = { ...CURRENT, savedRecommendation: RECORD }
    expect(decodeScenario(encodeScenario(s))).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    // The WITHHELD-grade shape: `grade` ABSENT is the burned/062 sentinel (the B-floor refusal /
    // no runner-up), and it must survive the round trip as ABSENCE — never defaulted to a letter.
    // The QUALIFIER goes WITH IT (the biconditional): with nothing to qualify, `subTenthCollapse`
    // is absent too — a required boolean here would force this writer to invent a `false`, the
    // structurally-dormant disclosure fed from an empty default.
    const withheld: CurrentScenario = {
      ...CURRENT,
      savedRecommendation: {
        ...RECORD,
        verdict: { noChange: true, surplusRegime: true, noDollarRegister: true },
      },
    }
    const d = decodeScenario(encodeScenario(withheld))
    expect(d).toEqual({ ok: true, scenario: withheld, droppedAtoms: [] })
    if (d.ok && d.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) {
      expect(d.scenario.savedRecommendation?.verdict.grade).toBeUndefined()
      expect(d.scenario.savedRecommendation?.verdict.subTenthCollapse).toBeUndefined()
      // …and the no-dollar register survives as its own bit — the ONLY carrier of "the live
      // surface refused to make a dollar claim", un-derivable from anything else in the record.
      expect(d.scenario.savedRecommendation?.verdict.noDollarRegister).toBe(true)
    }
    // A pre-U17 vault lacks the field entirely and decodes unchanged (the tolerant reader).
    const none = decodeScenario(encodeScenario(CURRENT))
    expect(none).toEqual({ ok: true, scenario: CURRENT, droppedAtoms: [] })
    if (none.ok && none.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) {
      expect(none.scenario.savedRecommendation).toBeUndefined()
    }
  })

  it('a PARTIAL era is REFUSED — the record is born after all four stamps exist, so an absent one is a MINTER BUG, never a pre-unit vault (fail CLOSED: it would pin every rulebook clock quiet forever)', () => {
    // THE DEFECT THIS ARM REPLACES. This test used to assert that a record carrying ONLY
    // `appDefaultVersion` decoded CLEAN, on the scenario-level stamps' "absent = not-comparable,
    // quiet" contract. That premise does not transplant: the SCENARIO's absent stamp means a
    // pre-U13 build had none to write, while a RECORD is minted at U17 by a `scenarioFromDraft`
    // that writes all four unconditionally. Every `deriveStaleness` clock is gated on
    // `saved… !== undefined`, so the stampless record pinned `rulesMoved: false` FOREVER and
    // re-presented as CURRENT however far the law had moved — and conjunct 1 cannot backstop it
    // (`solverRunFingerprint` excludes the constant vintages BY DESIGN, which is the whole reason
    // conjunct 3 exists). The tolerance had no population and failed OPEN.
    const bareEra = mutated({ ...CURRENT, savedRecommendation: RECORD }, (o) => {
      ;(o.savedRecommendation as Obj).era = { appDefaultVersion: 'defaults-2026-06' }
    })
    const decoded = decodeScenario(bareEra)
    // The DROP, not a bounce: the plan still opens (the non-fatal atom's charter is untouched).
    expect(decoded.ok).toBe(true)
    if (!decoded.ok) return
    expect(decoded.scenario).toEqual(CURRENT)
    if (decoded.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) {
      expect('savedRecommendation' in decoded.scenario).toBe(false)
    }
    // …and the drop is REPORTED, naming the atom AND the codec's own reason (the write side
    // refuses on exactly this list — scenarioFromDraft).
    expect(decoded.droppedAtoms).toHaveLength(1)
    expect(decoded.droppedAtoms[0]).toContain('savedRecommendation')
    expect(decoded.droppedAtoms[0]).toContain('taxVintageDetail')
  })

  /**
   * THE NON-FATAL ATOM (U17·S3·D6). Every arm below is a way the record can be structurally bad;
   * NONE of them may bounce the vault. TWO assertions per arm, because `.ok` alone passes
   * VACUOUSLY — a codec that merely "ignored" the bad record would satisfy `ok:true` while the
   * corrupt atom rode the pass-through cast into the model, into `draftFromScenario`'s `...rest`,
   * and back onto disk at the next save. The ABSENCE assertion is the one that proves the delete.
   */
  const badRecordArms: ReadonlyArray<readonly [string, unknown]> = [
    ['null', null],
    ['not an object', 'baseline:taxable-first:0'],
    ['an array', []],
    ['mintedAt missing', { ...RECORD, mintedAt: undefined }],
    ['mintedAt non-integer', { ...RECORD, mintedAt: 20_500.5 }],
    // insight 046: an epoch-MS value is a finite integer that silently reads as year ~55000.
    ['mintedAt in epoch-MS', { ...RECORD, mintedAt: 1_770_000_000_000 }],
    ['mintedAt before the epoch-day floor', { ...RECORD, mintedAt: SAVED_AT_EPOCH_DAY_MIN - 1 }],
    ['fingerprint empty', { ...RECORD, fingerprint: '' }],
    ['fingerprint non-string', { ...RECORD, fingerprint: 12 }],
    ['solverCodeVersion 0', { ...RECORD, solverCodeVersion: 0 }],
    ['solverCodeVersion float', { ...RECORD, solverCodeVersion: 1.5 }],
    ['goal out of vocab', { ...RECORD, goal: 'live-bigger-now' }],
    ['action missing', { ...RECORD, action: undefined }],
    ['action.candidateId empty', { ...RECORD, action: { candidateId: '', policy: 'taxable-first' } }],
    ['action.policy out of vocab', { ...RECORD, action: { candidateId: 'x', policy: 'roth-last' } }],
    // BOTH directions of the custom-order biconditional (the scenario.drawdownOrder precedent).
    ['custom policy with NO order', { ...RECORD, action: { candidateId: 'x', policy: 'custom' } }],
    [
      'an order riding a NAMED policy',
      { ...RECORD, action: { candidateId: 'x', policy: 'taxable-first', drawdownOrder: ['roth', 'taxable', 'pretax'] } },
    ],
    [
      'a short custom order',
      { ...RECORD, action: { candidateId: 'x', policy: 'custom', drawdownOrder: ['roth', 'taxable'] } },
    ],
    [
      'a duplicated custom order',
      { ...RECORD, action: { candidateId: 'x', policy: 'custom', drawdownOrder: ['roth', 'roth', 'taxable'] } },
    ],
    ['verdict missing', { ...RECORD, verdict: undefined }],
    ['verdict.grade out of vocab', { ...RECORD, verdict: { ...RECORD.verdict, grade: 'slam-dunk' } }],
    // BOTH directions of the QUALIFIER biconditional. A grade with no qualifier loses the
    // demotion the engine already applied; a qualifier with no grade is unproducible (it lives
    // inside GradeResult) and is how an invented `false` gets laundered into the vault.
    ['verdict.subTenthCollapse missing beside a PRESENT grade', { ...RECORD, verdict: { ...RECORD.verdict, subTenthCollapse: undefined } }],
    ['verdict.subTenthCollapse non-boolean', { ...RECORD, verdict: { ...RECORD.verdict, subTenthCollapse: 'no' } }],
    [
      'verdict.subTenthCollapse riding a WITHHELD grade (no grade to qualify)',
      { ...RECORD, verdict: { subTenthCollapse: true, noChange: false, surplusRegime: false, noDollarRegister: false } },
    ],
    ['verdict.noChange missing', { ...RECORD, verdict: { ...RECORD.verdict, noChange: undefined } }],
    ['verdict.surplusRegime missing', { ...RECORD, verdict: { ...RECORD.verdict, surplusRegime: undefined } }],
    // The no-dollar register is REQUIRED and un-derivable record-side: defaulting it would let a
    // card re-tell a run whose live surface refused any dollar claim as an ACTIVE switch.
    ['verdict.noDollarRegister missing', { ...RECORD, verdict: { ...RECORD.verdict, noDollarRegister: undefined } }],
    ['verdict.noDollarRegister non-boolean', { ...RECORD, verdict: { ...RECORD.verdict, noDollarRegister: 'no' } }],
    ['era missing', { ...RECORD, era: undefined }],
    ['era.appDefaultVersion missing', { ...RECORD, era: { ...RECORD.era, appDefaultVersion: undefined } }],
    // ALL FOUR STAMPS ARE REQUIRED ON A RECORD (they are not on a scenario — see the partial-era
    // arm above for why that premise does not transplant). Each ABSENT arm below is the fail-open
    // hole: without it, that clock reads quiet forever and the record re-presents as CURRENT.
    ['era.taxVintageDetail ABSENT', { ...RECORD, era: { ...RECORD.era, taxVintageDetail: undefined } }],
    ['era.stateTaxVintage ABSENT', { ...RECORD, era: { ...RECORD.era, stateTaxVintage: undefined } }],
    ['era.healthcareVintage ABSENT', { ...RECORD, era: { ...RECORD.era, healthcareVintage: undefined } }],
    ['era.dateVintage ABSENT', { ...RECORD, era: { ...RECORD.era, dateVintage: undefined } }],
    // The era's stamps run the SAME validators as their scenario-level originals — a partial
    // stamp set is meaningless, so a missing member of a PRESENT stamp is corruption.
    ['era.taxVintageDetail partial', { ...RECORD, era: { ...RECORD.era, taxVintageDetail: { taxYear: 2026 } } }],
    ['era.dateVintage non-object', { ...RECORD, era: { ...RECORD.era, dateVintage: '2026' } }],
    // The additive working-years member runs the same one-home validator inside the era: a
    // PRESENT non-string drops the record (the scenario-level twin is a fatal corrupt).
    [
      'era.dateVintage.workingYearsVintage non-string',
      { ...RECORD, era: { ...RECORD.era, dateVintage: { ...RECORD.era.dateVintage, workingYearsVintage: 2026 } } },
    ],
    [
      'era.stateTaxVintage DND-009 null member',
      { ...RECORD, era: { ...RECORD.era, stateTaxVintage: { ncProfile: 'a', paProfile: null, flProfile: 'c' } } },
    ],
    [
      'era.healthcareVintage partial',
      { ...RECORD, era: { ...RECORD.era, healthcareVintage: { coverageYear: 2026, acaStatus: 'reverted' } } },
    ],
  ]

  it.each(badRecordArms)(
    'a saved recommendation with %s DROPS THE ATOM and keeps the model — ok:true AND the field absent from the RETURNED scenario (never a data-damaged door for a bad memory)',
    (_label, bad) => {
      const decoded = decodeScenario(mutated({ ...CURRENT, savedRecommendation: RECORD }, (o) => { o.savedRecommendation = bad }))
      // 1) The vault OPENS. A corrupt recommendation memory must never make a household's whole
      //    plan unopenable (both unlock paths map `corrupt` to the terminal data-damaged door).
      expect(decoded.ok).toBe(true)
      // 2) …and the atom is GONE from the object the caller receives. This is the non-vacuous
      //    half: the codec returns `parsed` itself (a validated pass-through cast), so a merely
      //    "ignored" bad atom would still be sitting right here.
      if (decoded.ok && decoded.scenario.schemaVersion === CURRENT_SCHEMA_VERSION) {
        expect(decoded.scenario.savedRecommendation).toBeUndefined()
        expect('savedRecommendation' in decoded.scenario).toBe(false)
        // 3) …and NOTHING ELSE was dropped: the rest of the plan decodes byte-identically to the
        //    record-free vault (the drop is surgical, never a widened bail-out).
        expect(decoded.scenario).toEqual(CURRENT)
      }
      // 4) …and the drop ANNOUNCES ITSELF. Without this the read side and the WRITE side are
      //    indistinguishable: `scenarioFromDraft` runs this same codec as its save gate, and a
      //    silent delete there tells a household "Saved" about a record the vault does not have.
      if (decoded.ok) {
        expect(decoded.droppedAtoms).toHaveLength(1)
        expect(decoded.droppedAtoms[0]).toMatch(/^savedRecommendation: /)
      }
    },
  )

  it('a NON-Corrupt throw from INSIDE a validator ESCAPES decodeScenario — a programming defect is never laundered into a calm dropped atom', () => {
    // THE TWO RE-THROWS THIS COVERS, and they CHAIN, so one arm holds both:
    //   `scenarioCodec.ts:2655`  `if (!(e instanceof Corrupt)) throw e`  (the record's try/catch)
    //   `scenarioCodec.ts:3955`  `throw e`                              (decodeScenario's outer catch)
    // Both were UNEXERCISED. They were filed as "correct-by-inspection but SEAM-LESS" on the
    // reasoning that decodeScenario builds its input from `JSON.parse` — data properties only,
    // no getters — and that no validator here recurses or calls a method on an unchecked value.
    // That reasoning is CORRECT ABOUT THE INPUT and wrong about the seam. The failure being
    // modelled is a defect in the VALIDATOR, not a hostile payload, and a validator's own
    // dependency can be made to fail: `needInteger` (:124-128) calls `Number.isInteger`.
    // Spying THAT — value-targeted, so nothing else in this ~100-arm file can see it — reaches
    // :899 through the REAL decodeScenario with no prototype pollution and no injection seam
    // added to shipping code.
    const SENTINEL = 777_777_777 // unique in CURRENT; an integer, and outside the epoch-day range
    const bytes = mutated({ ...CURRENT, savedRecommendation: RECORD }, (o) => {
      ;(o.savedRecommendation as Obj).mintedAt = SENTINEL
    })
    // CONTROL — and it is a STRONG one, not a formality. Un-spied, this exact record is the
    // TOLERATED drop, and the detail proves execution reached :595's RANGE check, i.e. it got
    // PAST :593's `needInteger` — so the arm below is provably injecting at a line the decode
    // really executes, not passing because the record died earlier for some other reason.
    const tolerated = decodeScenario(bytes)
    expect(tolerated.ok, 'control: a bad record is tolerated, the vault still opens').toBe(true)
    if (tolerated.ok) {
      expect(tolerated.droppedAtoms).toHaveLength(1)
      expect(tolerated.droppedAtoms[0]).toContain('mintedAt')
      expect(tolerated.droppedAtoms[0], 'control: the sentinel reached the RANGE gate below needInteger').toContain(
        'outside the epoch-day range',
      )
    }
    // Capture the real implementation BEFORE spying — calling `Number.isInteger` from inside the
    // mock would recurse into the mock.
    const realIsInteger = Number.isInteger
    const spy = vi.spyOn(Number, 'isInteger').mockImplementation((n) => {
      if (n === SENTINEL) throw new TypeError('injected validator defect')
      return realIsInteger(n)
    })
    try {
      expect(
        () => decodeScenario(bytes),
        'a validator defect must stay LOUD — never a calm dropped atom, never ok:true',
      ).toThrow(TypeError)
    } finally {
      spy.mockRestore()
    }
  })

  it('the tolerated drop is NOT a general tolerance — a corrupt SIBLING field beside a VALID record still bounces the whole vault (loud-over-silent everywhere else)', () => {
    // insight 029: the assertion must route differently under the mutant. If the local try/catch
    // ever widened to swallow more than the record's own check, this arm goes green-when-it-must-
    // be-red — a corrupt person silently decoding is the calm-but-wrong reload the codec exists
    // to prevent.
    const d = decodeScenario(
      mutated({ ...CURRENT, savedRecommendation: RECORD }, (o) => { (o.people as Obj[])[0]!.pia = null }),
    )
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('people[0].pia')
  })

  it('v3 WITH the stateTaxVintage stamp round-trips exactly; it is an ATOMIC object — a missing profile or a non-string profile rejects (the healthcareVintage precedent)', () => {
    const withStamp: CurrentScenario = {
      ...CURRENT,
      retirementState: 'NC',
      stateTaxVintage: { ncProfile: '{"nc":1}', paProfile: '{"pa":1}', flProfile: '{"fl":0}' },
    }
    expect(decodeScenario(encodeScenario(withStamp))).toEqual({ ok: true, scenario: withStamp, droppedAtoms: [] })
    const bads: Array<(o: Obj) => void> = [
      (o) => { o.stateTaxVintage = { paProfile: 'x', flProfile: 'y' } }, // missing ncProfile
      (o) => { o.stateTaxVintage = { ncProfile: 7, paProfile: 'y', flProfile: 'z' } }, // non-string
      (o) => { o.stateTaxVintage = { ncProfile: 'x', paProfile: null, flProfile: 'z' } }, // DND-009 null
      (o) => { o.stateTaxVintage = 'nc-profile' }, // not an object
    ]
    for (const mutate of bads) {
      const d = decodeScenario(mutated(CURRENT, mutate))
      expect(d.ok).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
    }
  })

  // P3·U11 — the filed insight-046 follow-up: entered-account dollars get the full range gate.
  it('enteredAccount range gates (insight 046): a negative or over-ceiling balance/contribution is corruption; at-ceiling passes (not over-strict)', () => {
    const bads: Array<(o: Obj) => void> = [
      (o) => { (o.enteredAccounts as Obj[])[0]!.valueToday = -5 },
      (o) => { (o.enteredAccounts as Obj[])[0]!.valueToday = MAX_REAL_DOLLAR * 10 },
      (o) => { (o.enteredAccounts as Obj[])[0]!.basis = -1 },
      (o) => { (o.enteredAccounts as Obj[])[1]!.annualContribution = -20_000 },
      (o) => { (o.enteredAccounts as Obj[])[1]!.employerMatchAnnual = MAX_REAL_DOLLAR * 2 },
      (o) => { (o.enteredAccounts as Obj[])[2]!.hsaEmployerAnnual = -1_000 },
    ]
    for (const mutate of bads) {
      const d = decodeScenario(mutated(CURRENT, mutate))
      expect(d.ok).toBe(false)
      if (!d.ok) expect(d.reason).toBe('corrupt')
    }
    // At the ceiling exactly: a lavish-but-real balance passes (the gate is corruption-only).
    const atCeiling = decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.valueToday = MAX_REAL_DOLLAR }))
    expect(atCeiling.ok).toBe(true)
  })

  /**
   * THE ONE FIELD WHOSE CORRUPTION IS NOT A WHOLE-VAULT REJECT (U17·S3, the spec's Q5 ruling):
   * `savedRecommendation` is a MEMORY OF A PAST RECOMMENDATION, not part of the answer — a bad
   * record DROPS THE ATOM and keeps the model, so a household's whole plan never becomes
   * unopenable because its recommendation record went bad. It is still fully VALIDATED (the
   * burned/063 law holds: no field skips the checklist); its failure MODE is the tolerated drop.
   * The carve-out is explicit rather than a widened loop assertion so that a FUTURE field cannot
   * inherit the tolerance by accident — and the drop itself is pinned, both arms, below.
   */
  const NON_FATAL_V3_FIELDS: ReadonlySet<string> = new Set(['savedRecommendation'])

  it('EVERY v3 top-level field is validated — set each to null and the decode rejects as CORRUPT (no silent skip, burned/063)', () => {
    // NOTE: a null on a CONTAINER field (people/enteredAccounts/tickerClassifications/health/incomeStreams)
    // only trips the OUTER needArray/needObject — the inner-shape coverage is the targeted tests below.
    for (const field of SCENARIO_V3_FIELDS) {
      if (NON_FATAL_V3_FIELDS.has(field)) continue // its own pinned failure mode — see below
      const decoded = decodeScenario(mutated(CURRENT, (o) => { o[field] = null }))
      expect(decoded.ok, `${field}=null must be rejected`).toBe(false)
      if (!decoded.ok) expect(decoded.reason, `${field}=null is corruption, not a mis-routed reason`).toBe('corrupt')
    }
    // The carve-out is exactly one field — a second one appearing here without its own pinned
    // drop arms is the silent-tolerance regression this assertion exists to catch.
    expect([...NON_FATAL_V3_FIELDS]).toEqual(['savedRecommendation'])
  })

  it('v3 person uses pia + birthYear (the LIVE SS fields, never legacy socialSecurityReal)', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { delete (o.people as Obj[])[0]!.birthYear })).ok).toBe(false)
    const d = decodeScenario(mutated(CURRENT, (o) => { (o.people as Obj[])[1]!.pia = null }))
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('people[1].pia')
    // birthYear is the FRA-lookup key — a non-integer violates the contract
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.people as Obj[])[0]!.birthYear = 1964.5 })).ok).toBe(false)
  })

  it('v3 person name (string) + workStatus (vocab) are validated', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.people as Obj[])[0]!.workStatus = 'semi-retired' })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.people as Obj[])[0]!.name = 42 })).ok).toBe(false)
  })

  // The retirementAge ⟺ workStatus biconditional (council 2026-06-30, Option B STRICT). The persisted
  // model is honest: a retired person's ENTERED stop age is required; a working person carries NONE (the
  // swept fuck-off-date is the answer, not an input). All three arms — including the working-WITH reject
  // the lenient form would have dropped — guard the SOLE restore gate (insight 046) against the Option-A
  // masquerade ever decoding.
  it('retired person WITHOUT a retirementAge is REJECTED (the retired invariant; optFinite would have let it pass)', () => {
    // people[0] = Pat, retired. Removing the stop age must fail — not silently accepted as "optional".
    expect(decodeScenario(mutated(CURRENT, (o) => { delete (o.people as Obj[])[0]!.retirementAge })).ok).toBe(false)
  })

  it('working person WITH a retirementAge is REJECTED (the Option-A masquerade artifact, reject-on-present)', () => {
    // people[1] = Sam, working. A synthetic stop age must fail to decode, so it can never masquerade
    // as the user's entered age via the flip-to-retired path.
    const d = decodeScenario(mutated(CURRENT, (o) => { (o.people as Obj[])[1]!.retirementAge = 64 }))
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('people[1].retirementAge')
  })

  it('working person WITHOUT a retirementAge ACCEPTS (the headline fuck-off-date household saves)', () => {
    // The base CURRENT fixture's Sam is working-without — it round-trips, byte-identical.
    const decoded = decodeScenario(encodeScenario(CURRENT))
    expect(decoded.ok).toBe(true)
    if (decoded.ok) expect(decoded.scenario.people[1]?.retirementAge).toBeUndefined()
  })

  it('an enteredAccount with a dangling ownerIndex (outside people range) is corruption', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.ownerIndex = 5 })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.ownerIndex = -1 })).ok).toBe(false)
  })

  it('enteredAccount: bad kind, non-finite valueToday, and a present-but-non-finite optional all reject', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.kind = 'crypto' })).ok).toBe(false)
    const d = decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[1]!.valueToday = null }))
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('enteredAccounts[1].valueToday')
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.basis = null })).ok).toBe(false)
  })

  it('the ticker-classification union: bad kind, a simple-arm bad choice, an exact-arm non-finite/missing pct all reject', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.tickerClassifications as Obj).VFIAX = { kind: 'magic' } })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.tickerClassifications as Obj).VFIAX = { kind: 'simple', choice: 'gold' } })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.tickerClassifications as Obj).BIICX = { kind: 'exact', stockPct: null, bondPct: 100, cashPct: 0 } })).ok).toBe(false)
    // a manualBlend on an account runs the SAME union — a missing leg rejects
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.manualBlend = { kind: 'exact', stockPct: 60, bondPct: 35 } })).ok).toBe(false)
  })

  it('the exact blend rejects a negative component and a zero-sum blend (mirrors stockWeightForBlend, which throws downstream)', () => {
    // stockWeightForBlend (tickerBlend.ts:1608) throws on any negative component or a zero sum — an
    // UNCAUGHT crash in the hydrate/render builder. The codec is the sole restore-path gate, so it must
    // surface these as calm 'corrupt' BEFORE the collapse (a finite-only check let them through).
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.tickerClassifications as Obj).VFIAX = { kind: 'exact', stockPct: -50, bondPct: 100, cashPct: 50 } })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.tickerClassifications as Obj).VFIAX = { kind: 'exact', stockPct: 0, bondPct: 0, cashPct: 0 } })).ok).toBe(false)
    // the same guard on an account's manualBlend
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.manualBlend = { kind: 'exact', stockPct: -1, bondPct: 1, cashPct: 0 } })).ok).toBe(false)
    // Parts whose sum overflows to Infinity would divide every part to 0 (U3's review): refused, finite parts beside them kept legal.
    const overflow = decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.manualBlend = { kind: 'exact', stockPct: 1e308, bondPct: 1e308, cashPct: 0 } }))
    expect(overflow).toEqual({ ok: false, reason: 'corrupt', detail: 'enteredAccounts[0].manualBlend: blend must sum to a finite figure' })
  })

  it('health: a present scalar must be finite; a MAGI array with a null entry rejects; all-absent passes', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.health as Obj).slcspMonthlyToday = null })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.health as Obj).irmaaMagiSeed = [180_000, null] })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { o.health = {} })).ok).toBe(true) // every health field is optional
  })

  it('income stream: colaPct is REQUIRED-and-finite under fixed-pct (DND-009 — absent ≠ a silent 0)', () => {
    const d = decodeScenario(mutated(CURRENT, (o) => { delete (o.incomeStreams as Obj[])[0]!.colaPct })) // [0] is fixed-pct
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('incomeStreams[0].colaPct')
    // a non-fixed-pct stream MAY omit colaPct
    expect(decodeScenario(mutated(CURRENT, (o) => { delete (o.incomeStreams as Obj[])[1]!.colaPct })).ok).toBe(true)
  })

  it('income stream: fixed-pct colaPct outside the grounded band [-1, 0.05] is corruption; boundary values pass (not over-strict)', () => {
    // A fat-fingered 0.30 (30%/yr) compounds to fantasy real income (~$689M/yr by year 40) the
    // confidence fan is structurally BLIND to — this codec is the SOLE gate (COLA_PCT_MAX/MIN, council
    // 2026-07-01). [0] is the fixed-pct pension stream. Out-of-range → corrupt.
    const d = decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.colaPct = 0.3 }))
    expect(d.ok).toBe(false)
    if (!d.ok && d.reason === 'corrupt') expect(d.detail).toContain('incomeStreams[0].colaPct')
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.colaPct = -1.5 })).ok).toBe(false)
    // NOT over-strict (insight 046/043): the inclusive ceiling (0.05), a real 3% COLA, flat (0),
    // and a nominally-decaying stream (-0.02, the conservative non-sin direction) all decode ok.
    for (const v of [0.05, 0.03, 0, -0.02]) {
      expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.colaPct = v })).ok).toBe(true)
    }
  })

  it('income stream tax-treatment union (KTD-6): alimony needs executedAfter2018; annuity non-qualified needs exclusionFraction', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { delete (o.incomeStreams as Obj[])[1]!.executedAfter2018 })).ok).toBe(false) // [1] alimony
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[1]!.executedAfter2018 = 'yes' })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { delete (o.incomeStreams as Obj[])[2]!.exclusionFraction })).ok).toBe(false) // [2] annuity non-qualified
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[3]!.qualified = 'sure' })).ok).toBe(false) // [3] qualified boolean
  })

  it('income stream: a dangling ownerIndex, a bad colaMode, and an out-of-vocab type are corruption', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.ownerIndex = 9 })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.colaMode = 'compound' })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.type = 'lottery' })).ok).toBe(false)
  })

  it('income entity fractions are range-gated to [0,1] — the codec is the SOLE [0,1] guard on restore (KTD-4; the optimistic calm-but-wrong direction)', () => {
    // survivorPct > 1 ⇒ the survivor "inherits" >100% of a benefit — inflating a POSITIVE per-year vector
    // the engine's finiteNonNeg backstop cannot catch. This is the cardinal-sin false-accept the adversarial
    // pass surfaced; the codec is the only [0,1] gate that runs on the restore path.
    const overSurvivor = decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.survivorPct = 5 }))
    expect(overSurvivor.ok).toBe(false)
    if (!overSurvivor.ok && overSurvivor.reason === 'corrupt') expect(overSurvivor.detail).toContain('incomeStreams[0].survivorPct')
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.survivorPct = -0.5 })).ok).toBe(false)
    // taxableFraction (pension arm) out of range ⇒ effectiveTaxableFraction leaves [0,1]
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.taxableFraction = -0.1 })).ok).toBe(false)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.taxableFraction = 1.5 })).ok).toBe(false)
    // exclusionFraction (non-qualified annuity, stream [2]) > 1 ⇒ 1 − f < 0 (negative taxable)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[2]!.exclusionFraction = 5 })).ok).toBe(false)
    // the boundary values 0 and 1 are VALID — the gate is [0,1], not over-strict (false-reject guard)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.survivorPct = 0 })).ok).toBe(true)
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]!.survivorPct = 1 })).ok).toBe(true)
  })

  it('income inner scalars (annualRealToday / startAge / survivorPct) each reject a null — the null-loop only trips the outer array', () => {
    for (const field of ['annualRealToday', 'startAge', 'survivorPct']) {
      expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[0]![field] = null })).ok, `${field}=null`).toBe(false)
    }
  })

  it('alimony modifiedAdoptsPost2018Rules must be a boolean when present (the otherwise-dead union branch)', () => {
    // stream [1] is the pre-2019 alimony carrying modifiedAdoptsPost2018Rules: false — its happy path
    // round-trips above; here a non-boolean value rejects.
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.incomeStreams as Obj[])[1]!.modifiedAdoptsPost2018Rules = 'no' })).ok).toBe(false)
  })

  it('the remaining inner shapes reject a wrong TYPE (not just a missing field): ticker, manualBlend, the MAGI arrays, a ticker-class value', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[1]!.ticker = 42 })).ok).toBe(false) // non-string ticker
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.enteredAccounts as Obj[])[0]!.manualBlend = 'stocks' })).ok).toBe(false) // non-object manualBlend
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.tickerClassifications as Obj).VFIAX = 'stocks' })).ok).toBe(false) // non-object class value
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.health as Obj).irmaaMagiSeed = 'lots' })).ok).toBe(false) // non-array
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.health as Obj).workingYearInvestmentByPerson = [0, null] })).ok).toBe(false) // array-with-null
    expect(decodeScenario(mutated(CURRENT, (o) => { (o.health as Obj).workingYearInvestmentByPerson = 5 })).ok).toBe(false) // non-array
  })

  it('v3 is a tolerant reader too — an unknown additive field passes', () => {
    const decoded = decodeScenario(mutated(CURRENT, (o) => {
      o.futureAdditiveField = 'present'
      ;(o.people as Obj[])[0]!.nickname = 'P'
    }))
    expect(decoded.ok).toBe(true)
  })
})

/** The decode of `bytes`, which must be a refusal: its detail (a refusal by any other reason fails here). */
function refusalOf(bytes: Uint8Array): string {
  const d = decodeScenario(bytes)
  if (d.ok || d.reason !== 'corrupt') throw new Error(`expected a corrupt refusal, got ${JSON.stringify(d).slice(0, 200)}`)
  return d.detail
}

/** Edit kept what-if `k`'s lever `l` on `WITH_V6`'s bytes. */
const editLever = (k: number, l: number, edit: (lever: Obj) => void): Uint8Array =>
  mutated(WITH_V6, (o) => edit(((o.keptWhatIfs as Obj[])[k]!.levers as Obj[])[l]!))

/** A complete record carrying `rothConversion` on its action (absent when undefined). Made up. A function declaration,
 *  so `WITH_V13` at the top of the file can call it. */
function recordWith(rothConversion: unknown): SavedRecommendationV3 {
  return {
    mintedAt: 20_500,
    fingerprint: 'solver-run-fp/v2:{"goal"=s"leave-more"}',
    solverCodeVersion: 1,
    goal: 'leave-more',
    action: {
      candidateId: 'grid:taxable-first:25000',
      policy: 'taxable-first',
      ...(rothConversion !== undefined ? { rothConversion } : {}),
    } as SavedRecommendationV3['action'],
    verdict: { grade: 'just-do-it', subTenthCollapse: false, noChange: false, surplusRegime: false, noDollarRegister: false },
    era: {
      appDefaultVersion: 'defaults-2026-06',
      taxVintageDetail: { taxYear: 2026, legalBasis: 'OBBBA' },
      dateVintage: { contributionYear: 2026, blendSnapshotAsOf: '2026-01-01' },
      stateTaxVintage: { ncProfile: '{"nc":1}', paProfile: '{"pa":1}', flProfile: '{"fl":0}' },
      healthcareVintage: {
        coverageYear: 2026,
        acaStatus: 'reverted',
        acaVerifiedOn: '2026-07-01',
        fplGuidelineYear: 2025,
        irmaaTopTierFrozenThrough: 2028,
        partBStandardMonthly: 206.5,
      },
    },
  }
}

describe('schema version 7 — an inherited IRA’s facts and its pace lever (the workbench plan’s U13, KTD17, KTD21, KTD25)', () => {
  const inheritedAt = 3
  const withInherited = (mutate: (facts: Obj, account: Obj) => void): Uint8Array =>
    mutated(WITH_V7, (o) => {
      const account = (o.enteredAccounts as Obj[])[inheritedAt]!
      mutate(account.inherited as Obj, account)
    })
  const detailOf = (bytes: Uint8Array): string => {
    const d = decodeScenario(bytes)
    return d.ok ? 'opened' : d.reason === 'corrupt' ? d.detail : d.reason
  }
  const p = `enteredAccounts[${inheritedAt}]`

  it('every optional answer, the other figure kinds and an earlier withdrawal open (the arms are not over-strict)', () => {
    const open = (m: (facts: Obj) => void) => expect(detailOf(withInherited(m))).toBe('opened')
    open((f) => Object.assign(f, { ownerBornFirstHalf: true, ownerDiedBeforeApril1: false, heirMoreThanTenYearsYounger: true, deathYearUntaken: 0 }))
    open((f) => (f.askedFigure = { kind: 'not-asked' }))
    open((f) => (f.askedFigure = { kind: 'computed', decemberBalance: 100_000 }))
    open((f) => (f.askedFigure = { kind: 'death-year', untaken: 1_200 }))
    open((f) => (f.earlierWithdrawals = [{ calendarYear: 2024, amount: 0 }, { calendarYear: 2025, amount: 4_000 }]))
    open((f) => (f.pace = { kind: 'even' }))
  })

  it.each([
    ['the facts missing on the kind', (_f: Obj, a: Obj) => delete a.inherited, `${p}.inherited: expected an object`],
    ['facts on another kind', (_f: Obj, a: Obj) => (a.kind = 'traditional-ira'), `${p}.inherited: only an 'inherited-ira' account carries inherited facts (writer bug)`],
    ['a basis on the kind', (_f: Obj, a: Obj) => (a.basis = 1), `${p}.basis: an inherited IRA takes no basis and no deposits (writer bug)`],
    ['a deposit on the kind', (_f: Obj, a: Obj) => (a.annualContribution = 1), `${p}.annualContribution: an inherited IRA takes no basis and no deposits (writer bug)`],
    ['a fractional birth year', (f: Obj) => (f.ownerBirthYear = 1945.5), `${p}.inherited.ownerBirthYear: expected an integer`],
    ['a death before the birth', (f: Obj) => (f.ownerDeathYear = 1944), `${p}.inherited.ownerDeathYear: the owner cannot die before being born`],
    ['a non-boolean birth half', (f: Obj) => (f.ownerBornFirstHalf = 'yes'), `${p}.inherited.ownerBornFirstHalf: expected a boolean`],
    ['a stored "no" to ten years younger', (f: Obj) => (f.heirMoreThanTenYearsYounger = false), `${p}.inherited.heirMoreThanTenYearsYounger: stored only as true (a "no" is refused at intake, never saved)`],
    ['an unknown figure kind', (f: Obj) => (f.askedFigure = { kind: 'guessed' }), `${p}.inherited.askedFigure.kind: expected one of [not-asked, custodian, computed, death-year]`],
    ['a negative custodian figure', (f: Obj) => ((f.askedFigure as Obj).figure = -1), `${p}.inherited.askedFigure.figure: expected a non-negative real-$ amount (corruption)`],
    ['a December balance past the ceiling', (f: Obj) => ((f.askedFigure as Obj).decemberBalance = ENGINE_MAX_DOLLAR * 2), `${p}.inherited.askedFigure.decemberBalance: exceeds the ${ENGINE_MAX_DOLLAR} real-$ computable-domain ceiling (corruption)`],
    ['a stray field on a figure kind', (f: Obj) => (f.askedFigure = { kind: 'computed', decemberBalance: 1, figure: 2 }), `${p}.inherited.askedFigure.figure: not part of a 'computed' figure (writer bug)`],
    ['a negative amount taken this year', (f: Obj) => (f.takenInAskedYear = -5), `${p}.inherited.takenInAskedYear: expected a non-negative real-$ amount (corruption)`],
    ['a negative death-year amount', (f: Obj) => (f.deathYearUntaken = -5), `${p}.inherited.deathYearUntaken: expected a non-negative real-$ amount (corruption)`],
    ['earlier withdrawals out of order', (f: Obj) => (f.earlierWithdrawals = [{ calendarYear: 2025, amount: 1 }, { calendarYear: 2024, amount: 1 }]), `${p}.inherited.earlierWithdrawals[1].calendarYear: the earlier withdrawals run in strictly ascending years`],
    ['an earlier withdrawal not before the asked year', (f: Obj) => (f.earlierWithdrawals = [{ calendarYear: 2026, amount: 1 }]), `${p}.inherited.earlierWithdrawals[0].calendarYear: an earlier withdrawal is for a year before the asked year 2026`],
    ['a negative earlier withdrawal', (f: Obj) => (f.earlierWithdrawals = [{ calendarYear: 2025, amount: -1 }]), `${p}.inherited.earlierWithdrawals[0].amount: expected a non-negative real-$ amount (corruption)`],
    ['no answer to who gets it, for a couple', (f: Obj) => delete f.leftTo, `${p}.inherited.leftTo: expected one of [other-member, someone-else]`],
    ['an unknown pace', (f: Obj) => (f.pace = { kind: 'fast' }), `${p}.inherited.pace.kind: expected one of [law-minimum, even, even-to-year]`],
    ['a chosen year on another pace', (f: Obj) => (f.pace = { kind: 'even', lastYear: 2030 }), `${p}.inherited.pace.lastYear: only an 'even-to-year' pace carries a chosen last year (writer bug)`],
    ['no chosen year on even-to-year', (f: Obj) => (f.pace = { kind: 'even-to-year' }), `${p}.inherited.pace.lastYear: expected an integer`],
  ])('refused: %s', (_name, mutate, detail) => {
    expect(detailOf(withInherited(mutate))).toBe(detail)
  })

  it('the pace lever is refused with a bad pace, and two pace levers on one account are one too many', () => {
    const lever = (pace: Obj) => mutated(WITH_V7, (o) => (((o.keptWhatIfs as Obj[])[3]!.levers as Obj[])[0]!.pace = pace))
    expect(detailOf(lever({ kind: 'even-to-year', lastYear: 2030.5 }))).toBe('keptWhatIfs[3].levers[0].pace.lastYear: expected an integer')
    const twice = mutated(WITH_V7, (o) => {
      const levers = (o.keptWhatIfs as Obj[])[3]!.levers as Obj[]
      levers.push({ kind: 'inherited-pace', accountId: 'acct-inherited', pace: { kind: 'even' } })
    })
    expect(detailOf(twice)).toBe('keptWhatIfs[3].levers[1]: a second inherited-pace lever on the same target (one lever per kind and target)')
  })
})

describe('schema version 8 — a budget line’s repeat and its own rate (gap 4’s U2, KTD4, KTD5)', () => {
  const detailOf = (bytes: Uint8Array): string => {
    const d = decodeScenario(bytes)
    return d.ok ? 'opened' : d.reason === 'corrupt' ? d.detail : d.reason
  }
  // The car line (budget[2]); the bands are typed here as literals, independent of `spendingBounds.ts` (DND 012).
  const withCar = (mutate: (line: Obj) => void): Uint8Array => mutated(WITH_V8, (o) => mutate((o.budget as Obj[])[2]!))
  const repeatBand = 'budget[2].everyYears: expected a repeat of 2 to 50 years (every year is written as absence)'
  const rateBand = 'budget[2].growthRate: expected a yearly rate in [0, 0.15] (with prices is written as absence)'

  it('both fields, on plan lines and on a kept what-if’s added and replacing lines, round-trip byte for byte, nothing dropped', () => {
    const bytes = encodeScenario(WITH_V8)
    const decoded = decodeScenario(bytes)
    expect(decoded).toEqual({ ok: true, scenario: WITH_V8, droppedAtoms: [] })
    if (decoded.ok) expect(Array.from(encodeScenario(decoded.scenario))).toEqual(Array.from(bytes))
  })

  it('a line’s amount shown by the month (his sit-down’s note 16) opens within the version and round-trips', () => {
    const budget = WITH_V8.budget!.map((l, i) => (i === 0 ? { ...l, amountPeriod: 'month' as const } : l))
    const byMonth = { ...WITH_V8, budget }
    expect(decodeScenario(encodeScenario(byMonth))).toEqual({ ok: true, scenario: byMonth, droppedAtoms: [] })
  })

  it('each band’s edges open: a repeat of 2 or 50, a rate of 0 or 0.15 (the checks are not over-strict)', () => {
    for (const everyYears of [2, 50]) expect(detailOf(withCar((l) => (l.everyYears = everyYears))), `every ${everyYears}`).toBe('opened')
    for (const growthRate of [0, 0.15]) expect(detailOf(withCar((l) => (l.growthRate = growthRate))), `rate ${growthRate}`).toBe('opened')
  })

  it.each([
    ['a repeat of 1 (a second spelling of every year)', (l: Obj) => (l.everyYears = 1), repeatBand],
    ['a repeat of 51', (l: Obj) => (l.everyYears = 51), repeatBand],
    ['a fractional repeat', (l: Obj) => (l.everyYears = 2.5), 'budget[2].everyYears: expected an integer'],
    ['a null repeat (a NaN through JSON)', (l: Obj) => (l.everyYears = null), 'budget[2].everyYears: expected an integer'],
    ['a rate below 0 (the rosy side)', (l: Obj) => (l.growthRate = -0.0001), rateBand],
    ['a rate above 0.15', (l: Obj) => (l.growthRate = 0.1501), rateBand],
    ['a null rate (a NaN through JSON)', (l: Obj) => (l.growthRate = null), 'budget[2].growthRate: expected a finite number'],
    ['a rate as a string', (l: Obj) => (l.growthRate = '0.05'), 'budget[2].growthRate: expected a finite number'],
    ['an amount by the year, spelled out (a second spelling of absent)', (l: Obj) => (l.amountPeriod = 'year'), "budget[2].amountPeriod: expected 'month' (by the year is written as absence)"],
  ])('refused: %s', (_name, mutate, detail) => {
    expect(detailOf(withCar(mutate))).toBe(detail)
  })

  it('the same checks guard a kept what-if’s line', () => {
    const lever = mutated(WITH_V8, (o) => {
      const line = ((o.keptWhatIfs as Obj[])[4]!.levers as Obj[])[0]!.line as Obj
      line.growthRate = 0.2
    })
    expect(detailOf(lever)).toBe('keptWhatIfs[4].levers[0].line.growthRate: expected a yearly rate in [0, 0.15] (with prices is written as absence)')
  })
})

describe('schema version 9 — one-time money in (gap 5’s U1, KTD10, KTD12)', () => {
  const detailOf = (bytes: Uint8Array): string => {
    const d = decodeScenario(bytes)
    return d.ok ? 'opened' : d.reason === 'corrupt' ? d.detail : d.reason
  }
  // The heir's item (oneTimeInflows[0]) and the both-people's gift ([1]).
  const withItem = (index: number, mutate: (item: Obj) => void): Uint8Array =>
    mutated(WITH_V9, (o) => mutate((o.oneTimeInflows as Obj[])[index]!))
  /** A one-person plan: Pat alone, with Pat's account, filing single. Checked to open on its own before any arm reads it. */
  const ONE_PERSON: CurrentScenario = {
    ...CURRENT,
    people: [CURRENT.people[0]!],
    enteredAccounts: CURRENT.enteredAccounts.filter((a) => a.ownerIndex === 0),
    incomeStreams: (CURRENT.incomeStreams ?? []).filter((s) => s.ownerIndex === 0),
    filing: 'single',
  }

  it('both items, a one-person heir’s and a both-people’s gift, round-trip byte for byte, nothing dropped', () => {
    const bytes = encodeScenario(WITH_V9)
    const decoded = decodeScenario(bytes)
    expect(decoded).toEqual({ ok: true, scenario: WITH_V9, droppedAtoms: [] })
    if (decoded.ok) expect(Array.from(encodeScenario(decoded.scenario))).toEqual(Array.from(bytes))
  })

  it('an empty list decodes as a plan with none (a writer slip never sends the whole plan to the damaged-data screen)', () => {
    expect(detailOf(mutated(WITH_V9, (o) => (o.oneTimeInflows = [])))).toBe('opened')
  })

  it('a gift at the computable-domain ceiling opens; one dollar above it is refused (the codec is the restore path’s only range gate)', () => {
    expect(detailOf(withItem(1, (i) => (i.amountReal = ENGINE_MAX_DOLLAR)))).toBe('opened')
    expect(detailOf(withItem(1, (i) => (i.amountReal = MAX_REAL_DOLLAR + 1)))).toBe(
      `oneTimeInflows[1].amountReal: exceeds the ${MAX_REAL_DOLLAR} real-$ computable-domain ceiling (corruption)`,
    )
  })

  it.each([
    ['a duplicate id', (i: Obj) => (i.id = 'oti-estate'), 'oneTimeInflows[1].id: "oti-estate" is already another item\'s id'],
    ['an empty id', (i: Obj) => (i.id = ''), 'oneTimeInflows[1].id: expected a non-empty id'],
    ['an unknown kind', (i: Obj) => (i.kind = 'lottery'), 'oneTimeInflows[1].kind: expected one of [gift, homeSale]'],
    ['a name that is not a string', (i: Obj) => (i.name = 7), 'oneTimeInflows[1].name: expected a string'],
    ['a fractional year', (i: Obj) => (i.year = 2030.5), 'oneTimeInflows[1].year: expected an integer'],
    ['a $0 gift', (i: Obj) => (i.amountReal = 0), 'oneTimeInflows[1].amountReal: an inheritance or gift is above $0 (an item with none is deleted, never saved)'],
    ['a negative gift', (i: Obj) => (i.amountReal = -5), 'oneTimeInflows[1].amountReal: expected a non-negative real-$ amount (corruption)'],
    ['a null amount (a NaN through JSON)', (i: Obj) => (i.amountReal = null), 'oneTimeInflows[1].amountReal: expected a finite number'],
    ['a leftTo with no heir', (i: Obj) => (i.leftTo = 'other-member'), 'oneTimeInflows[1].leftTo: who it goes to if the heir dies first is asked only of an item that is one person’s (writer bug)'],
  ])('refused, on the both-people’s gift: %s', (_name, mutate, detail) => {
    expect(detailOf(withItem(1, mutate))).toBe(detail)
  })

  it.each([
    ['soldForReal', 500_000],
    ['paidDollars', 200_000],
    ['mainHome', true],
    ['closed', true],
  ] as const)('refused, on the both-people’s gift: a home sale’s own field, %s (gap 5’s U7)', (field, value) => {
    expect(detailOf(withItem(1, (i) => (i[field] = value)))).toBe(
      `oneTimeInflows[1].${field}: only a home sale carries what it sells for, what was paid, whether it was the main home, whether it closed and what the next home is worth (writer bug)`,
    )
  })

  it.each([
    ['an heir with no leftTo', (i: Obj) => delete i.leftTo, 'oneTimeInflows[0].leftTo: expected one of [other-member, someone-else]'],
    ['a leftTo outside its vocabulary', (i: Obj) => (i.leftTo = 'the-kids'), 'oneTimeInflows[0].leftTo: expected one of [other-member, someone-else]'],
    ['an heir past the people list', (i: Obj) => (i.heirIndex = 2), 'oneTimeInflows[0].heirIndex: expected an index into people (0 to 1)'],
    ['a negative heir', (i: Obj) => (i.heirIndex = -1), 'oneTimeInflows[0].heirIndex: expected an index into people (0 to 1)'],
    ['a fractional heir', (i: Obj) => (i.heirIndex = 0.5), 'oneTimeInflows[0].heirIndex: expected an integer'],
  ])('refused, on the heir’s item: %s', (_name, mutate, detail) => {
    expect(detailOf(withItem(0, mutate))).toBe(detail)
  })

  it('a one-person plan opens with an item that names no heir, and refuses heir fields (whose it is is asked of a couple only)', () => {
    const item = { id: 'oti-1', kind: 'gift', name: 'An inheritance', year: 2030, amountReal: 100_000 } as const
    expect(detailOf(encodeScenario(ONE_PERSON)), '[setup] the one-person plan opens on its own').toBe('opened')
    expect(detailOf(encodeScenario({ ...ONE_PERSON, oneTimeInflows: [item] }))).toBe('opened')
    expect(detailOf(encodeScenario({ ...ONE_PERSON, oneTimeInflows: [{ ...item, heirIndex: 0, leftTo: 'someone-else' }] }))).toBe(
      'oneTimeInflows[0].heirIndex: whose it is is asked of a couple only (writer bug)',
    )
    expect(detailOf(encodeScenario({ ...ONE_PERSON, oneTimeInflows: [{ ...item, leftTo: 'someone-else' }] }))).toBe(
      'oneTimeInflows[0].leftTo: whose it is is asked of a couple only (writer bug)',
    )
  })
})

describe('schema version 10 — a home sale on the one-time list (gap 5’s U7, R4, R17, KTD10)', () => {
  const detailOf = (bytes: Uint8Array): string => {
    const d = decodeScenario(bytes)
    return d.ok ? 'opened' : d.reason === 'corrupt' ? d.detail : d.reason
  }
  // The main-home sale still to come (oneTimeInflows[2]) and the closed sale that keeps $0 ([3]). Each refusal below
  // breaks exactly one rule on an item that opens as it stands (insight 152).
  const withItem = (index: number, mutate: (item: Obj) => void): Uint8Array =>
    mutated(WITH_V10, (o) => mutate((o.oneTimeInflows as Obj[])[index]!))

  it('two gifts and two home sales, one closed, round-trip byte for byte, nothing dropped', () => {
    const bytes = encodeScenario(WITH_V10)
    const decoded = decodeScenario(bytes)
    expect(decoded).toEqual({ ok: true, scenario: WITH_V10, droppedAtoms: [] })
    if (decoded.ok) expect(Array.from(encodeScenario(decoded.scenario))).toEqual(Array.from(bytes))
  })

  it('a sale that keeps $0 without closing opens (the whole sale pays off a loan and the next home); one that keeps all it sells for opens; one dollar more is refused', () => {
    expect(detailOf(withItem(2, (i) => (i.amountReal = 0)))).toBe('opened')
    expect(detailOf(withItem(2, (i) => (i.amountReal = 900_000)))).toBe('opened')
    expect(detailOf(withItem(2, (i) => (i.amountReal = 900_001)))).toBe(
      'oneTimeInflows[2].amountReal: what is kept from a home sale is at most what it sells for',
    )
  })

  it('a sale at the computable-domain ceiling opens; one dollar above it is refused, on what it sells for and on what was paid', () => {
    expect(detailOf(withItem(2, (i) => (i.soldForReal = ENGINE_MAX_DOLLAR)))).toBe('opened')
    expect(detailOf(withItem(2, (i) => (i.soldForReal = MAX_REAL_DOLLAR + 1)))).toBe(
      `oneTimeInflows[2].soldForReal: exceeds the ${MAX_REAL_DOLLAR} real-$ computable-domain ceiling (corruption)`,
    )
    expect(detailOf(withItem(2, (i) => (i.paidDollars = ENGINE_MAX_DOLLAR)))).toBe('opened')
    expect(detailOf(withItem(2, (i) => (i.paidDollars = MAX_REAL_DOLLAR + 1)))).toBe(
      `oneTimeInflows[2].paidDollars: exceeds the ${MAX_REAL_DOLLAR} real-$ computable-domain ceiling (corruption)`,
    )
    expect(detailOf(withItem(2, (i) => (i.paidDollars = 0))), 'a home paid nothing for (a gift of the house) opens').toBe('opened')
  })

  it.each([
    ['no main-home answer', (i: Obj) => delete i.mainHome, 'oneTimeInflows[2].mainHome: expected a boolean'],
    ['a main-home answer that is not a boolean', (i: Obj) => (i.mainHome = 'yes'), 'oneTimeInflows[2].mainHome: expected a boolean'],
    ['no sold-for amount', (i: Obj) => delete i.soldForReal, 'oneTimeInflows[2].soldForReal: expected a finite number'],
    ['no price paid', (i: Obj) => delete i.paidDollars, 'oneTimeInflows[2].paidDollars: expected a finite number'],
    ['a negative price paid', (i: Obj) => (i.paidDollars = -1), 'oneTimeInflows[2].paidDollars: expected a non-negative real-$ amount (corruption)'],
    ['a negative amount kept', (i: Obj) => (i.amountReal = -1), 'oneTimeInflows[2].amountReal: expected a non-negative real-$ amount (corruption)'],
    [
      'a $0 sold-for amount (with $0 kept)',
      (i: Obj) => {
        i.soldForReal = 0
        i.amountReal = 0
      },
      'oneTimeInflows[2].soldForReal: a home sale sells for above $0',
    ],
    ['closed while keeping money', (i: Obj) => (i.closed = true), 'oneTimeInflows[2].amountReal: a sale saved as closed keeps $0 (its money is in the balances already)'],
    [
      'an heir',
      (i: Obj) => {
        i.heirIndex = 0
        i.leftTo = 'someone-else'
      },
      'oneTimeInflows[2].heirIndex: a home is the household’s, so a home sale names no heir (writer bug)',
    ],
    ['who it goes to', (i: Obj) => (i.leftTo = 'other-member'), 'oneTimeInflows[2].leftTo: a home is the household’s, so a home sale names no heir (writer bug)'],
  ])('refused, on the sale still to come: %s', (_name, mutate, detail) => {
    expect(detailOf(withItem(2, mutate))).toBe(detail)
  })

  it.each([
    ['closed written as false (absent is not closed)', (i: Obj) => (i.closed = false), 'oneTimeInflows[3].closed: expected the literal true (a sale not closed carries no key)'],
    ['closed written as 1', (i: Obj) => (i.closed = 1), 'oneTimeInflows[3].closed: expected the literal true (a sale not closed carries no key)'],
    ['closed while keeping money', (i: Obj) => (i.amountReal = 1), 'oneTimeInflows[3].amountReal: a sale saved as closed keeps $0 (its money is in the balances already)'],
  ])('refused, on the closed sale: %s', (_name, mutate, detail) => {
    expect(detailOf(withItem(3, mutate))).toBe(detail)
  })
})

describe('schema version 11 — the one-time lever in a kept what-if (the one-time what-if build’s U3, KTD1, KTD2)', () => {
  const detailOf = (bytes: Uint8Array): string => {
    const d = decodeScenario(bytes)
    return d.ok ? 'opened' : d.reason === 'corrupt' ? d.detail : d.reason
  }
  // The kept what-if at keptWhatIfs[5]: a leave-out ([0]) and a move ([1]). Each refusal below breaks exactly one rule on
  // a lever that opens as it stands (insight 152).
  const withLever = (index: number, mutate: (lever: Obj) => void): Uint8Array =>
    mutated(WITH_V11, (o) => mutate(((o.keptWhatIfs as Obj[])[5]!.levers as Obj[])[index]!))
  const p = 'keptWhatIfs[5].levers'

  it('a leave-out and a move round-trip byte for byte, nothing dropped', () => {
    const bytes = encodeScenario(WITH_V11)
    const decoded = decodeScenario(bytes)
    expect(decoded).toEqual({ ok: true, scenario: WITH_V11, droppedAtoms: [] })
    if (decoded.ok) expect(Array.from(encodeScenario(decoded.scenario))).toEqual(Array.from(bytes))
  })

  it('a lever naming an id no item holds opens (a kept what-if may outlive its item, §7.3), and so does a move to any integer year (the codec reads no clock)', () => {
    expect(detailOf(withLever(0, (l) => (l.itemId = 'oti-deleted')))).toBe('opened')
    expect(detailOf(withLever(1, (l) => (l.year = 1990)))).toBe('opened')
    expect(detailOf(withLever(1, (l) => (l.year = 2300)))).toBe('opened')
  })

  it.each([
    ['a leave-out carrying a year', 0, (l: Obj) => (l.year = 2030), `${p}[0].year: a leave-out carries no year (writer bug)`],
    ['a move without a year', 1, (l: Obj) => delete l.year, `${p}[1].year: expected an integer`],
    ['a move to a fractional year', 1, (l: Obj) => (l.year = 2036.5), `${p}[1].year: expected an integer`],
    ['an unknown op', 0, (l: Obj) => (l.op = 'shrink'), `${p}[0].op: expected one of [leave-out, move]`],
    ['no item id', 0, (l: Obj) => delete l.itemId, `${p}[0].itemId: expected a string`],
    ['an empty item id', 1, (l: Obj) => (l.itemId = ''), `${p}[1].itemId: expected a non-empty id`],
  ])('refused: %s', (_name, index, mutate, detail) => {
    expect(detailOf(withLever(index, mutate))).toBe(detail)
  })

  it('two one-time levers on one item are one too many; on two items they open', () => {
    expect(detailOf(withLever(1, (l) => (l.itemId = 'oti-gift')))).toBe(`${p}[1]: a second one-time-inflow lever on the same target (one lever per kind and target)`)
  })
})

describe('schema version 12 — a brokerage account’s 1099 figures (the yearly yield build’s U3, KTD5, AE7)', () => {
  const detailOf = (bytes: Uint8Array): string => {
    const d = decodeScenario(bytes)
    return d.ok ? 'opened' : d.reason === 'corrupt' ? d.detail : d.reason
  }
  // WITH_V12's brokerage account is enteredAccounts[0] (its id, acct-brokerage, is version 6's).
  const withForm = (mutate: (form: Obj) => void): Uint8Array =>
    mutated(WITH_V12, (o) => mutate((o.enteredAccounts as Obj[])[0]!.yieldForm as Obj))
  const p = 'enteredAccounts[0].yieldForm'

  it('a complete form round-trips byte for byte, nothing dropped', () => {
    expect(WITH_V12.enteredAccounts[0]!.yieldForm, '[test setup] the form sits on [0]').toEqual(YIELD_FORM)
    const bytes = encodeScenario(WITH_V12)
    const decoded = decodeScenario(bytes)
    expect(decoded).toEqual({ ok: true, scenario: WITH_V12, droppedAtoms: [] })
    if (decoded.ok) expect(Array.from(encodeScenario(decoded.scenario))).toEqual(Array.from(bytes))
  })

  it('a box typed $0 is a real answer and opens (AE7: interest boxes 1 and 3 at $0), and so does 1b equal to 1a', () => {
    expect(detailOf(withForm((f) => { f.interest = 0; f.treasuryInterest = 0 }))).toBe('opened')
    for (const field of ['qualifiedDividends', 'capitalGainDistributions', 'taxFreeInterest'] as const) {
      expect(detailOf(withForm((f) => { f[field] = 0 })), field).toBe('opened')
    }
    // Box 1a at $0 holds box 1b at $0 with it (1b is part of 1a).
    expect(detailOf(withForm((f) => { f.ordinaryDividends = 0; f.qualifiedDividends = 0 }))).toBe('opened')
    expect(detailOf(withForm((f) => { f.qualifiedDividends = f.ordinaryDividends }))).toBe('opened')
  })

  it('a tax year after the plan’s build year opens (no ceiling: a plan keeps its build year as it ages), and so does one well before it', () => {
    expect(WITH_V12.startCalendarYear, '[test setup] the plan is built in 2026').toBe(2026)
    expect(detailOf(withForm((f) => { f.taxYear = 2031 }))).toBe('opened')
    expect(detailOf(withForm((f) => { f.taxYear = 2019 }))).toBe('opened')
  })

  it.each([
    'taxYear',
    'ordinaryDividends',
    'qualifiedDividends',
    'capitalGainDistributions',
    'interest',
    'treasuryInterest',
    'taxFreeInterest',
    'decemberBalance',
  ])('a partial form (no %s) is refused: a blank box is never saved as $0', (field) => {
    expect(detailOf(withForm((f) => { delete f[field] }))).toBe(`${p}.${field}: expected ${field === 'taxYear' ? 'an integer' : 'a finite number'}`)
  })

  it.each([
    ['a null box (a NaN through JSON)', (f: Obj) => (f.interest = null), `${p}.interest: expected a finite number`],
    ['a string box', (f: Obj) => (f.interest = '2000'), `${p}.interest: expected a finite number`],
    ['a negative box', (f: Obj) => (f.capitalGainDistributions = -1), `${p}.capitalGainDistributions: expected a non-negative real-$ amount (corruption)`],
    ['a negative tax-free figure', (f: Obj) => (f.taxFreeInterest = -0.01), `${p}.taxFreeInterest: expected a non-negative real-$ amount (corruption)`],
    ['a box above the computable domain', (f: Obj) => (f.ordinaryDividends = MAX_REAL_DOLLAR * 2), `${p}.ordinaryDividends: exceeds the ${MAX_REAL_DOLLAR} real-$ computable-domain ceiling (corruption)`],
    ['1b one dollar above 1a', (f: Obj) => (f.qualifiedDividends = (f.ordinaryDividends as number) + 1), `${p}.qualifiedDividends: box 1b is part of box 1a, so it cannot be above it`],
    ['a $0 December balance', (f: Obj) => (f.decemberBalance = 0), `${p}.decemberBalance: every rate is a figure over this balance, so it must be at least $1`],
    ['a December balance under $1', (f: Obj) => (f.decemberBalance = 0.5), `${p}.decemberBalance: every rate is a figure over this balance, so it must be at least $1`],
    ['a December balance so small its rates would be Infinity', (f: Obj) => (f.decemberBalance = 1e-300), `${p}.decemberBalance: every rate is a figure over this balance, so it must be at least $1`],
    ['a negative December balance', (f: Obj) => (f.decemberBalance = -400_000), `${p}.decemberBalance: expected a non-negative real-$ amount (corruption)`],
    ['a fractional tax year', (f: Obj) => (f.taxYear = 2025.5), `${p}.taxYear: expected an integer`],
    ['a tax year typed as a string', (f: Obj) => (f.taxYear = '2025'), `${p}.taxYear: expected an integer`],
  ])('refused: %s', (_name, mutate, detail) => {
    expect(detailOf(withForm(mutate))).toBe(detail)
  })

  it('a form that is not an object is refused', () => {
    expect(detailOf(mutated(WITH_V12, (o) => { (o.enteredAccounts as Obj[])[0]!.yieldForm = 'forms' }))).toContain(`${p}`)
  })

  it.each(ACCOUNT_KINDS.filter((k) => k !== 'brokerage' && k !== 'inherited-ira'))('the form on a %s account is refused: only a brokerage account carries 1099 figures', (kind) => {
    // On WITH_V12's own brokerage account, its kind changed: every other fact of a brokerage account stays (a basis is
    // refused only on an inherited IRA), so the form's own arm is what refuses it.
    const { basis: _basis, ...rest } = WITH_V12.enteredAccounts[0]!
    const plan: CurrentScenario = { ...WITH_V12, enteredAccounts: [{ ...rest, kind }, ...WITH_V12.enteredAccounts.slice(1)] }
    expect(detailOf(encodeScenario(plan))).toBe(`enteredAccounts[0].yieldForm: only a 'brokerage' account carries 1099 figures (writer bug)`)
  })

  it('the form on an inherited IRA is refused too: its own facts check first, then the form’s arm refuses it', () => {
    const i = WITH_V12.enteredAccounts.findIndex((a) => a.kind === 'inherited-ira')
    expect(i, 'premise: the fixture holds an inherited IRA').toBeGreaterThan(-1)
    const form = WITH_V12.enteredAccounts[0]!.yieldForm
    expect(form, 'premise: the brokerage account in the fixture carries a form').toBeDefined()
    const plan: CurrentScenario = { ...WITH_V12, enteredAccounts: WITH_V12.enteredAccounts.map((a, j) => (j === i ? { ...a, yieldForm: form } : a)) }
    expect(detailOf(encodeScenario(plan))).toBe(`enteredAccounts[${i}].yieldForm: only a 'brokerage' account carries 1099 figures (writer bug)`)
  })

  it('the date stamp’s yield-table date is a string where present; a stamp without it opens (absent is not comparable, never "unchanged")', () => {
    const stamp = { contributionYear: 2026, blendSnapshotAsOf: '2026-04-30', workingYearsVintage: 'working-years-2026a' }
    expect(detailOf(mutated(WITH_V12, (o) => { o.dateVintage = { ...stamp, yieldTableAsOf: '2026-12-01' } }))).toBe('opened')
    expect(detailOf(mutated(WITH_V12, (o) => { o.dateVintage = stamp }))).toBe('opened')
    expect(detailOf(mutated(WITH_V12, (o) => { o.dateVintage = { ...stamp, yieldTableAsOf: 20261201 } }))).toBe('scenario.dateVintage.yieldTableAsOf: expected a string')
  })
})

describe('schema version 13 — the Roth plan’s line arm in its three homes (gap 6’s U4, KTD2, AE4)', () => {
  /** Each home: its name, where `WITH_V13` holds its line plan, its codec path, and a version-12 plan holding a line
   *  plan there alone (the other two homes as `WITH_V12` holds them: no plan, no record, the kept amount lever). */
  const homes: ReadonlyArray<{ name: string; at: (o: Obj) => Obj; path: string; alone: CurrentScenario }> = [
    {
      name: 'the plan’s own',
      at: (o) => o.rothConversion as Obj,
      path: 'scenario.rothConversion',
      alone: { ...WITH_V12, rothConversion: LINE_PLAN },
    },
    {
      name: 'the saved recommendation’s',
      at: (o) => (((o.savedRecommendation as Obj).action as Obj).rothConversion as Obj).plan as Obj,
      path: 'scenario.savedRecommendation.action.rothConversion.plan',
      alone: { ...WITH_V12, savedRecommendation: recordWith({ kind: 'plan', plan: RECORD_LINE_PLAN }) },
    },
    {
      name: 'a kept what-if’s Roth lever',
      at: (o) => (((o.keptWhatIfs as Obj[])[6]!.levers as Obj[])[0]!.conversion as Obj).plan as Obj,
      path: 'keptWhatIfs[6].levers[0].conversion.plan',
      alone: { ...WITH_V12, keptWhatIfs: WITH_V13.keptWhatIfs },
    },
  ]
  const textOf = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)

  it('a line plan round-trips byte for byte in each home alone and in all three at once, nothing dropped', () => {
    expect(WITH_V13.keptWhatIfs![6]!.id, '[test setup] the line lever’s kept what-if sits at [6]').toBe('wi-line')
    for (const plan of [WITH_V13, ...homes.map((h) => h.alone)]) {
      const bytes = encodeScenario(plan)
      const decoded = decodeScenario(bytes)
      expect(decoded).toEqual({ ok: true, scenario: plan, droppedAtoms: [] })
      if (decoded.ok) expect(textOf(encodeScenario(decoded.scenario))).toBe(textOf(bytes))
    }
  })

  it('every line in the closed list opens in every home — the full list (the 35% top and the fifth Medicare line too), not only what the tray offers', () => {
    for (const { name, at } of homes) {
      for (const line of CONVERSION_LINES) {
        const decoded = decodeScenario(mutated(WITH_V13, (o) => { at(o).line = line }))
        expect(decoded.ok && decoded.droppedAtoms.length === 0, `${name}: ${line}`).toBe(true)
      }
    }
  })

  // AE4. The old build's own side (a version-12 codec meets 13 at its header, before any arm, and shows the calm
  // "saved by a newer version" face) was run on the version-12 build itself before this bump (insight 150); this build's
  // side is that every line save is labelled 13, read raw with the typed literal (insight 151).
  it('AE4: a line plan saves labelled 13 or later in each home (the current label: 15 since the schema-v15 bump), the plan as written and no amount beside the line, so a version-12 copy refuses it at its header as saved by a newer version', () => {
    for (const { name, at, alone } of homes) {
      const raw = JSON.parse(textOf(encodeScenario(alone))) as Obj
      expect(raw.schemaVersion, name).toBe(CURRENT_SCHEMA_VERSION)
      expect(Object.keys(raw)[0], `${name}: the label is the first key, read first`).toBe('schemaVersion')
      expect(at(raw), name).toEqual(at(alone as unknown as Obj))
      expect('annualAmountReal' in at(raw), `${name}: no amount is written beside a line`).toBe(false)
    }
  })

  it('an amount plan’s bytes are unchanged by the bump apart from the label: no discriminant is written in any home', () => {
    const amounts: CurrentScenario = {
      ...WITH_V12,
      rothConversion: { annualAmountReal: 40_000, startYearOffset: 2, years: 5 },
      savedRecommendation: recordWith({ kind: 'plan', plan: { annualAmountReal: 25_000, startYearOffset: 0, years: 5 } }),
    }
    const atTwelve = textOf(asVersion(amounts, 12))
    expect(atTwelve.startsWith('{"schemaVersion":12,'), '[test setup] the label-12 bytes').toBe(true)
    const decoded = decodeScenario(new TextEncoder().encode(atTwelve))
    expect(decoded.ok && decoded.droppedAtoms.length === 0, 'the version-12 amount plan opens whole').toBe(true)
    if (!decoded.ok) return
    const saved = textOf(encodeScenario(decoded.scenario))
    expect(saved).toBe(`{"schemaVersion":${CURRENT_SCHEMA_VERSION},${atTwelve.slice('{"schemaVersion":12,'.length)}`)
    // Each home's amount plan, as typed text (it never moves with the encoder): the three fields, in their order.
    expect(saved).toContain('"rothConversion":{"annualAmountReal":40000,"startYearOffset":2,"years":5}')
    expect(saved).toContain('"rothConversion":{"kind":"plan","plan":{"annualAmountReal":25000,"startYearOffset":0,"years":5}}')
    expect(saved).toContain('"conversion":{"kind":"plan","plan":{"annualAmountReal":25000,"startYearOffset":1,"years":4}}')
  })

  // Each fault on a line plan that opens as it stands (insight 152). The plan's own and the kept what-if's refuse the
  // whole plan; the saved recommendation's drops the record (the codec's one tolerated atom) and opens the rest.
  const faults: ReadonlyArray<readonly [string, (p: Obj) => void, (path: string) => string]> = [
    ['an unknown line id', (p) => { p.line = 'bracket-37' }, (path) => `${path}.line: expected one of [${CONVERSION_LINES.join(', ')}]`],
    ['a Medicare line past the list', (p) => { p.line = 'medicare-6' }, (path) => `${path}.line: expected one of [${CONVERSION_LINES.join(', ')}]`],
    ['a null line', (p) => { p.line = null }, (path) => `${path}.line: expected one of [${CONVERSION_LINES.join(', ')}]`],
    ['a line arm carrying an amount', (p) => { p.annualAmountReal = 25_000 }, (path) => `${path}.annualAmountReal: a line plan carries no amount — the engine sizes each year to its line (writer bug)`],
    ['a line arm carrying a zero amount', (p) => { p.annualAmountReal = 0 }, (path) => `${path}.annualAmountReal: a line plan carries no amount — the engine sizes each year to its line (writer bug)`],
    ['a line plan of no years (the shared window check)', (p) => { p.years = 0 }, (path) => `${path}.years: expected ≥ 1 active year`],
    ['a line plan starting before the plan (the shared window check)', (p) => { p.startYearOffset = -1 }, (path) => `${path}.startYearOffset: expected a sim-year offset ≥ 0`],
  ]

  it.each(faults)('refused in the plan’s own and a kept what-if’s, dropped with the record in the saved recommendation’s: %s', (_name, fault, detail) => {
    for (const { name, at, path } of homes) {
      const decoded = decodeScenario(mutated(WITH_V13, (o) => fault(at(o))))
      if (path.startsWith('scenario.savedRecommendation')) {
        const { savedRecommendation: _record, ...rest } = WITH_V13
        expect(decoded, name).toEqual({ ok: true, scenario: rest, droppedAtoms: [`savedRecommendation: ${detail(path)}`] })
      } else {
        expect(decoded, name).toEqual({ ok: false, reason: 'corrupt', detail: detail(path) })
      }
    }
  })
})

describe('schema version 14 — the loans list (gap 4’s U14, KTD7, KTD9)', () => {
  const textOf = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)

  it('round trip: the loans come back field for field, an absent early payoff writes no key, and the list writes no key when there are none', () => {
    const decoded = decodeScenario(encodeScenario(WITH_V14))
    expect(decoded).toEqual({ ok: true, scenario: WITH_V14, droppedAtoms: [] })
    const raw = JSON.parse(textOf(encodeScenario(WITH_V14))) as Obj
    expect('payoffYear' in (raw.loans as Obj[])[1]!, 'the car loan has no early payoff, so no key').toBe(false)
    expect('loans' in (JSON.parse(textOf(encodeScenario(CURRENT))) as Obj), 'no loans, no key').toBe(false)
  })

  it('an empty list decodes as none, never as damage (KTD9: the writers never store one)', () => {
    const decoded = decodeScenario(encodeScenario({ ...WITH_V13, loans: [] }))
    expect(decoded.ok && decoded.droppedAtoms.length === 0, 'an empty list opens').toBe(true)
  })

  it('the interest rate opens at both ends of its band, 0 and 0.30 (typed as literals, DND 012)', () => {
    for (const interestRate of [0, 0.3]) {
      const decoded = decodeScenario(mutated(WITH_V14, (o) => { (o.loans as Obj[])[0]!.interestRate = interestRate }))
      expect(decoded.ok, `${interestRate}`).toBe(true)
    }
  })

  it('a one-person plan holds only the first person’s loan', () => {
    // Pat alone, with Pat's account and income, filing single (the one-time block's one-person plan).
    const solo: CurrentScenario = {
      ...CURRENT,
      people: [CURRENT.people[0]!],
      enteredAccounts: CURRENT.enteredAccounts.filter((a) => a.ownerIndex === 0),
      incomeStreams: (CURRENT.incomeStreams ?? []).filter((s) => s.ownerIndex === 0),
      filing: 'single',
      loans: [{ ...CAR_LOAN, owner: 'first' }],
    }
    expect(decodeScenario(encodeScenario(solo)).ok, 'the first person’s opens').toBe(true)
    for (const owner of ['second', 'both']) {
      expect(decodeScenario(mutated(solo, (o) => { (o.loans as Obj[])[0]!.owner = owner })), owner).toEqual({
        ok: false,
        reason: 'corrupt',
        detail: 'loans[0].owner: a one-person plan’s loan is that person’s ("first")',
      })
    }
  })

  // Each fault on the second loan of a plan that opens as it stands (insight 152), so the path names its place.
  const at = 'loans[1]'
  const faults: ReadonlyArray<readonly [string, (l: Obj) => void, string]> = [
    ['an owner outside the vocabulary', (l) => { l.owner = 'spouse' }, `${at}.owner: expected one of [${LOAN_OWNERS.join(', ')}]`],
    ['a balance of $0', (l) => { l.balance = 0 }, `${at}.balance: a loan owes above $0 (one paid off is deleted, never saved)`],
    ['a null balance', (l) => { l.balance = null }, `${at}.balance: expected a finite number`],
    ['a payment of $0', (l) => { l.monthlyPayment = 0 }, `${at}.monthlyPayment: a loan's payment is above $0`],
    ['a negative payment', (l) => { l.monthlyPayment = -500 }, `${at}.monthlyPayment: expected a non-negative real-$ amount (corruption)`],
    ['a rate just past the ceiling', (l) => { l.interestRate = 0.3001 }, `${at}.interestRate: expected a yearly rate in [0, 0.3]`],
    ['a rate typed as a whole number', (l) => { l.interestRate = 6 }, `${at}.interestRate: expected a yearly rate in [0, 0.3]`],
    ['a negative rate', (l) => { l.interestRate = -0.01 }, `${at}.interestRate: expected a yearly rate in [0, 0.3]`],
    ['a null rate', (l) => { l.interestRate = null }, `${at}.interestRate: expected a finite number`],
    ['month 0', (l) => { l.balanceMonth = 0 }, `${at}.balanceMonth: expected a month, 1 to 12`],
    ['month 13', (l) => { l.balanceMonth = 13 }, `${at}.balanceMonth: expected a month, 1 to 12`],
    ['a fractional month', (l) => { l.balanceMonth = 6.5 }, `${at}.balanceMonth: expected an integer`],
    ['a fractional read year', (l) => { l.balanceYear = 2026.5 }, `${at}.balanceYear: expected an integer`],
    ['an early payoff before the read year', (l) => { l.payoffYear = 2025 }, `${at}.payoffYear: an early payoff year is at or after the year the balance was read`],
    ['a fractional payoff year', (l) => { l.payoffYear = 2030.5 }, `${at}.payoffYear: expected an integer`],
    ['an empty id', (l) => { l.id = '' }, `${at}.id: expected a non-empty id`],
    ['a missing name', (l) => { delete l.name }, `${at}.name: expected a string`],
  ]

  it.each(faults)('refused, naming the field: %s', (_name, fault, detail) => {
    expect(decodeScenario(mutated(WITH_V14, (o) => fault((o.loans as Obj[])[1]!)))).toEqual({ ok: false, reason: 'corrupt', detail })
  })

  it('an early payoff in the read year itself opens (at or after)', () => {
    expect(decodeScenario(mutated(WITH_V14, (o) => { (o.loans as Obj[])[1]!.payoffYear = 2026 })).ok).toBe(true)
  })

  it('two loans sharing an id are refused', () => {
    expect(decodeScenario(mutated(WITH_V14, (o) => { (o.loans as Obj[])[1]!.id = MORTGAGE.id }))).toEqual({
      ok: false,
      reason: 'corrupt',
      detail: `loans[1].id: "${MORTGAGE.id}" is already another loan's id`,
    })
  })

  it('a list that is not an array is refused', () => {
    expect(decodeScenario(mutated(WITH_V14, (o) => { o.loans = { 0: MORTGAGE } }))).toEqual({
      ok: false,
      reason: 'corrupt',
      detail: 'scenario.loans: expected an array',
    })
  })
})

describe('schema version 15 — the spending style, the hold figure and the style lever (the reacting-spending plan’s U5, KTD11, KTD12)', () => {
  const textOf = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)
  const corrupt = (detail: string) => ({ ok: false, reason: 'corrupt', detail })
  const CALCULATED: SpendingStyleV15 = { ...GUARDRAILS, startingRate: 'calculated' }

  // Every branch the two fields join (insight 197): neither, a style with no hold figure (each style, each starting rate),
  // a hold figure with no style, and both; on a plan with no budget and on one with a budget.
  it('round trip: each style and the hold figure come back field for field, on every branch, with and without a budget', () => {
    const { budget: _budget, ...noBudget } = WITH_V15
    const plans: ReadonlyArray<readonly [string, CurrentScenario]> = [
      ['neither (the plan keeps pace)', CURRENT],
      ['Guardrails, a typed rate, no hold figure, no budget', { ...CURRENT, spendingStyle: GUARDRAILS }],
      ['Guardrails, a calculated rate, no hold figure', { ...CURRENT, spendingStyle: CALCULATED }],
      ['Floor and Ceiling, no hold figure', { ...CURRENT, spendingStyle: FLOOR_CEILING }],
      ['a hold figure, no style (kept when the style goes back to keeping pace)', { ...CURRENT, holdFigureReal: 30_000 }],
      ['Floor and Ceiling and a hold figure, no budget', { ...CURRENT, spendingStyle: FLOOR_CEILING, holdFigureReal: 30_000 }],
      ['both beside a budget', WITH_V15],
      ['both, the budget taken away', noBudget as CurrentScenario],
    ]
    for (const [name, plan] of plans) expect(decodeScenario(encodeScenario(plan)), name).toEqual({ ok: true, scenario: plan, droppedAtoms: [] })
  })

  it('a plan with neither field writes neither key (R3: nothing is written for a plan that has none)', () => {
    const raw = JSON.parse(textOf(encodeScenario(CURRENT))) as Obj
    expect('spendingStyle' in raw).toBe(false)
    expect('holdFigureReal' in raw).toBe(false)
  })

  it('the hold figure is checked against its own range only: above the spending figure, beside a budget and at $0 it opens (KTD11: a legal edit elsewhere never makes a plan unsaveable)', () => {
    for (const holdFigureReal of [CURRENT.annualSpendingReal + 1, CURRENT.annualSpendingReal * 3, 0, MAX_REAL_DOLLAR]) {
      expect(decodeScenario(encodeScenario({ ...CURRENT, spendingStyle: FLOOR_CEILING, holdFigureReal })).ok, `no budget, ${holdFigureReal}`).toBe(true)
      expect(decodeScenario(encodeScenario({ ...WITH_V15, holdFigureReal })).ok, `beside a budget, ${holdFigureReal}`).toBe(true)
    }
  })

  it('each range opens at both ends, as the percent box makes each typed end (insight 188: the stored unit is the fraction)', () => {
    const typed = (text: string): number => parsePercent(text)!
    const edges: ReadonlyArray<readonly [string, SpendingStyleV15]> = [
      ['the ages at 50', { ...GUARDRAILS, cutBeforeAge: 50, raiseBeforeAge: 50 }],
      ['the ages at 120', { ...GUARDRAILS, cutBeforeAge: 120, raiseBeforeAge: 120 }],
      ['the triggers at 1%', { ...GUARDRAILS, cutTriggerShare: typed('1'), raiseTriggerShare: typed('1') }],
      ['the triggers at 100%', { ...GUARDRAILS, cutTriggerShare: typed('100'), raiseTriggerShare: typed('100') }],
      ['the sizes at 0% (that half off, on purpose)', { ...GUARDRAILS, cutSize: typed('0'), raiseSize: typed('0') }],
      ['the sizes at 50%', { ...GUARDRAILS, cutSize: typed('50'), raiseSize: typed('50') }],
      ['a typed rate at 20%', { ...GUARDRAILS, startingRate: typed('20') }],
      ['a typed rate at 0.01%', { ...GUARDRAILS, startingRate: typed('0.01') }],
      ['the shares at 0%', { style: 'floor-and-ceiling', lowerShare: typed('0'), upperShare: typed('0') }],
      ['the lower at 100%, the upper at 200%', { style: 'floor-and-ceiling', lowerShare: typed('100'), upperShare: typed('200') }],
    ]
    for (const [name, spendingStyle] of edges) {
      expect(decodeScenario(encodeScenario({ ...CURRENT, spendingStyle })), name).toEqual({ ok: true, scenario: { ...CURRENT, spendingStyle }, droppedAtoms: [] })
    }
  })

  // Each fault on the plan's own style, from one that opens as it stands (insight 152).
  const at = 'scenario.spendingStyle'
  const faults: ReadonlyArray<readonly [string, SpendingStyleV15, (s: Obj) => void, string]> = [
    ['a tag outside the vocabulary', GUARDRAILS, (s) => { s.style = 'spending-smile' }, `${at}.style: expected one of [${SPENDING_STYLE_KINDS.join(', ')}]`],
    ['a cut age of 49', GUARDRAILS, (s) => { s.cutBeforeAge = 49 }, `${at}.cutBeforeAge: expected an age in [50, 120]`],
    ['a raise age of 121', GUARDRAILS, (s) => { s.raiseBeforeAge = 121 }, `${at}.raiseBeforeAge: expected an age in [50, 120]`],
    ['a fractional age', GUARDRAILS, (s) => { s.cutBeforeAge = 79.5 }, `${at}.cutBeforeAge: expected an integer`],
    ['a calendar year for an age (never a year, KTD11)', GUARDRAILS, (s) => { s.raiseBeforeAge = 2046 }, `${at}.raiseBeforeAge: expected an age in [50, 120]`],
    ['a trigger of 0 (fires on float noise)', GUARDRAILS, (s) => { s.cutTriggerShare = 0 }, `${at}.cutTriggerShare: expected a fraction in [0.01, 1]`],
    ['a trigger past 100%', GUARDRAILS, (s) => { s.raiseTriggerShare = 1.01 }, `${at}.raiseTriggerShare: expected a fraction in [0.01, 1]`],
    ['a trigger typed as a whole percent', GUARDRAILS, (s) => { s.cutTriggerShare = 20 }, `${at}.cutTriggerShare: expected a fraction in [0.01, 1]`],
    ['a null trigger', GUARDRAILS, (s) => { s.raiseTriggerShare = null }, `${at}.raiseTriggerShare: expected a finite number`],
    ['a cut past half', GUARDRAILS, (s) => { s.cutSize = 0.51 }, `${at}.cutSize: expected a fraction in [0, 0.5]`],
    ['a negative raise', GUARDRAILS, (s) => { s.raiseSize = -0.1 }, `${at}.raiseSize: expected a fraction in [0, 0.5]`],
    ['a missing skip box', GUARDRAILS, (s) => { delete s.skipInflationAfterLoss }, `${at}.skipInflationAfterLoss: expected a boolean`],
    ['a typed rate of 0 (no rails, R5n)', GUARDRAILS, (s) => { s.startingRate = 0 }, `${at}.startingRate: expected 'calculated' or a typed rate above 0 and at most 0.2`],
    ['a typed rate past 20%', GUARDRAILS, (s) => { s.startingRate = 0.2001 }, `${at}.startingRate: expected 'calculated' or a typed rate above 0 and at most 0.2`],
    ['a typed rate as a whole percent', GUARDRAILS, (s) => { s.startingRate = 4 }, `${at}.startingRate: expected 'calculated' or a typed rate above 0 and at most 0.2`],
    ['another word for the rate', GUARDRAILS, (s) => { s.startingRate = 'auto' }, `${at}.startingRate: expected 'calculated' or a typed rate above 0 and at most 0.2`],
    ['a missing rate', GUARDRAILS, (s) => { delete s.startingRate }, `${at}.startingRate: expected 'calculated' or a typed rate above 0 and at most 0.2`],
    ['a missing setting (the codec fills nothing in, KTD1)', GUARDRAILS, (s) => { delete s.cutSize }, `${at}.cutSize: expected a finite number`],
    ['a Floor and Ceiling share on Guardrails', GUARDRAILS, (s) => { s.lowerShare = 0.15 }, `${at}.lowerShare: a Floor and Ceiling setting on a Guardrails style (writer bug)`],
    ['a lower share past 100%', FLOOR_CEILING, (s) => { s.lowerShare = 1.01 }, `${at}.lowerShare: expected a fraction in [0, 1]`],
    ['an upper share past 200%', FLOOR_CEILING, (s) => { s.upperShare = 2.01 }, `${at}.upperShare: expected a fraction in [0, 2]`],
    ['a negative upper share', FLOOR_CEILING, (s) => { s.upperShare = -0.2 }, `${at}.upperShare: expected a fraction in [0, 2]`],
    ['a missing lower share', FLOOR_CEILING, (s) => { delete s.lowerShare }, `${at}.lowerShare: expected a finite number`],
    ['a Guardrails setting on Floor and Ceiling', FLOOR_CEILING, (s) => { s.cutSize = 0.1 }, `${at}.cutSize: a Guardrails setting on a Floor and Ceiling style (writer bug)`],
  ]

  it.each(faults)('the plan’s own style is refused, naming the field: %s', (_name, style, fault, detail) => {
    const plan: CurrentScenario = { ...CURRENT, spendingStyle: style }
    expect(decodeScenario(encodeScenario(plan)).ok, '[insight 152] the plan opens as it stands').toBe(true)
    expect(decodeScenario(mutated(plan, (o) => fault(o.spendingStyle as Obj)))).toEqual(corrupt(detail))
  })

  it('a style that is not an object is refused', () => {
    expect(decodeScenario(mutated(CURRENT, (o) => { o.spendingStyle = 'guardrails' }))).toEqual(corrupt(`${at}: expected an object`))
  })

  it('a hold figure that is negative, null, a string or over the dollar ceiling is refused, naming the field', () => {
    const cases: ReadonlyArray<readonly [unknown, string]> = [
      [-1, 'scenario.holdFigureReal: expected a non-negative real-$ amount (corruption)'],
      [null, 'scenario.holdFigureReal: expected a finite number'],
      ['30000', 'scenario.holdFigureReal: expected a finite number'],
      [MAX_REAL_DOLLAR * 2, `scenario.holdFigureReal: exceeds the ${MAX_REAL_DOLLAR} real-$ computable-domain ceiling (corruption)`],
    ]
    for (const [value, detail] of cases) expect(decodeScenario(mutated(CURRENT, (o) => { o.holdFigureReal = value })), String(value)).toEqual(corrupt(detail))
  })

  // The lever: WITH_V15's first new kept what-if holds Floor and Ceiling; the next, the none beside another kind.
  const STYLE_AT = WITH_V14.keptWhatIfs!.length
  const leverPath = `keptWhatIfs[${STYLE_AT}].levers[0]`
  const editStyleLever = (edit: (lever: Obj) => void): Uint8Array =>
    mutated(WITH_V15, (o) => { edit(((o.keptWhatIfs as Obj[])[STYLE_AT]!.levers as Obj[])[0]!) })

  it('[test setup] the style levers sit where the faults below name them', () => {
    expect(WITH_V15.keptWhatIfs![STYLE_AT]!.levers[0]).toEqual({ kind: 'spending-style', choice: { kind: 'rule', rule: FLOOR_CEILING } })
    expect(WITH_V15.keptWhatIfs![STYLE_AT + 1]!.levers[0]).toEqual({ kind: 'spending-style', choice: { kind: 'none' } })
  })

  it('the style lever is refused, naming the field: a rule out of range, an unknown choice, a none carrying a rule, a rule missing, the hold figure on the lever', () => {
    expect(decodeScenario(editStyleLever((l) => { (l.choice as Obj).rule = { ...FLOOR_CEILING, upperShare: 3 } }))).toEqual(
      corrupt(`${leverPath}.choice.rule.upperShare: expected a fraction in [0, 2]`),
    )
    expect(decodeScenario(editStyleLever((l) => { (l.choice as Obj).kind = 'smile' }))).toEqual(
      corrupt(`${leverPath}.choice.kind: expected one of [${SPENDING_STYLE_CHOICE_KINDS.join(', ')}]`),
    )
    expect(decodeScenario(editStyleLever((l) => { l.choice = { kind: 'none', rule: FLOOR_CEILING } }))).toEqual(
      corrupt(`${leverPath}.choice.rule: only meaningful when kind is 'rule' (writer bug)`),
    )
    expect(decodeScenario(editStyleLever((l) => { l.choice = { kind: 'rule' } }))).toEqual(corrupt(`${leverPath}.choice.rule: expected an object`))
    expect(decodeScenario(editStyleLever((l) => { delete l.choice }))).toEqual(corrupt(`${leverPath}.choice: expected an object`))
    expect(decodeScenario(editStyleLever((l) => { l.holdFigureReal = 30_000 }))).toEqual(
      corrupt(`${leverPath}.holdFigureReal: a style lever never carries the hold figure, a fact of the plan (writer bug)`),
    )
  })

  it('one style lever per kept what-if: a second is refused, whatever it chooses', () => {
    expect(decodeScenario(encodeScenario(WITH_V15)).ok, '[test setup] the plan opens as it stands').toBe(true)
    for (const choice of [{ kind: 'none' }, { kind: 'rule', rule: GUARDRAILS }]) {
      const twice = mutated(WITH_V15, (o) => { ((o.keptWhatIfs as Obj[])[STYLE_AT]!.levers as Obj[]).push({ kind: 'spending-style', choice }) })
      expect(decodeScenario(twice), choice.kind).toEqual(corrupt(`keptWhatIfs[${STYLE_AT}].levers[1]: a second spending-style lever on the same target (one lever per kind and target)`))
    }
  })
})

describe('schema version 6 — ids, the kept what-ifs and the record’s Roth plan (the workbench plan’s U9, KTD16, KTD18)', () => {
  it('a plan holding every lever kind (the version-7 pace lever, the version-11 one-time lever, the version-15 style lever the version-19 stock fall the three version-24 kinds, the two version-27 kinds and the version-35 purchase included), every spending op, both Roth choices, both one-time ops and both style choices round-trips byte for byte, nothing dropped', () => {
    const levers = WITH_V47.keptWhatIfs!.flatMap((k) => k.levers)
    expect([...new Set(levers.map((l) => l.kind))].sort(), '[non-vacuity] every lever kind is held').toEqual([...WHAT_IF_LEVER_KINDS].sort())
    const ops = new Set(levers.flatMap((l) => (l.kind === 'spending' ? [l.op] : [])))
    expect([...ops].sort(), '[non-vacuity] every spending op is held').toEqual([...WHAT_IF_SPENDING_OPS].sort())
    const choices = new Set(levers.flatMap((l) => (l.kind === 'roth' ? [l.conversion.kind] : [])))
    expect([...choices].sort(), '[non-vacuity] both Roth choices are held').toEqual([...ROTH_CONVERSION_CHOICE_KINDS].sort())
    const oneTimeOps = new Set(levers.flatMap((l) => (l.kind === 'one-time-inflow' ? [l.op] : [])))
    expect([...oneTimeOps].sort(), '[non-vacuity] both one-time ops are held').toEqual([...WHAT_IF_ONE_TIME_OPS].sort())
    const styleChoices = new Set(levers.flatMap((l) => (l.kind === 'spending-style' ? [l.choice.kind] : [])))
    expect([...styleChoices].sort(), '[non-vacuity] both style choices are held').toEqual([...SPENDING_STYLE_CHOICE_KINDS].sort())
    const falls = new Set(levers.flatMap((l) => (l.kind === 'stock-fall' ? [l.to] : [])))
    expect([...falls].sort(), '[non-vacuity] both falls are held').toEqual([...WHAT_IF_STOCK_FALLS].sort())
    const bytes = encodeScenario(WITH_V53)
    const decoded = decodeScenario(bytes)
    expect(decoded).toEqual({ ok: true, scenario: WITH_V53, droppedAtoms: [] })
    if (decoded.ok) expect(Array.from(encodeScenario(decoded.scenario))).toEqual(Array.from(bytes))
  })

  it('an unknown lever kind is refused, naming the lever', () => {
    expect(refusalOf(editLever(0, 0, (l) => { l.kind = 'retire-early' }))).toContain('keptWhatIfs[0].levers[0].kind')
  })

  it('a duplicate kept-what-if id is refused; the same lists under distinct ids open', () => {
    expect(refusalOf(mutated(WITH_V6, (o) => { (o.keptWhatIfs as Obj[])[1]!.id = 'wi-every' }))).toContain('keptWhatIfs[1].id')
    expect(decodeScenario(encodeScenario(WITH_V6)).ok).toBe(true)
  })

  it('a second lever of one kind on one target is refused, each case alone; the same kind on another target opens', () => {
    const add = (lever: Obj): Uint8Array =>
      mutated(WITH_V6, (o) => { ((o.keptWhatIfs as Obj[])[0]!.levers as Obj[]).push(lever) })
    const second: ReadonlyArray<readonly [string, Obj]> = [
      ['a second stop year', { kind: 'stop-year', calendarYear: 2033 }],
      ['a second deposit on one account', { kind: 'deposits', accountId: 'acct-401k', annualContribution: 5_000 }],
      ['a second claim age for one person', { kind: 'claim-age', personIndex: 0, claimAge: 66 }],
      ['a remove of a line the bundle replaces', { kind: 'spending', op: 'remove', lineId: 'line-home' }],
      ['a second mix', { kind: 'mix', stockPct: 100, bondPct: 0, cashPct: 0 }],
      ['a second Roth plan', { kind: 'roth', conversion: { kind: 'none' } }],
      ['a second withdrawal order', { kind: 'withdrawal-order', policy: 'taxable-first' }],
      ['a second ACA regime', { kind: 'aca-subsidy', enhanced: true }],
    ]
    for (const [label, lever] of second) expect(refusalOf(add(lever)), label).toContain('one lever per kind and target')
    // The twins: the same kinds on targets the bundle does not hold yet.
    expect(decodeScenario(add({ kind: 'deposits', accountId: 'acct-brokerage', annualContribution: 5_000 })).ok).toBe(true)
    expect(decodeScenario(add({ kind: 'spending', op: 'remove', lineId: 'line-gone' })).ok).toBe(true)
  })

  it('a spending total beside a line lever is refused (the line lever re-reconciles the total it would set); the total alone opens', () => {
    const both = mutated(WITH_V6, (o) => {
      ((o.keptWhatIfs as Obj[])[1]!.levers as Obj[]).push({ kind: 'spending', op: 'remove', lineId: 'line-food' })
    })
    expect(refusalOf(both)).toContain('a spending total beside a line lever')
  })

  it('a mix whose three figures miss 100 is refused, and so is a negative figure; typed percentages that sum to 100 open', () => {
    expect(refusalOf(editLever(0, 6, (l) => Object.assign(l, { stockPct: 50, bondPct: 40, cashPct: 9 }))), '99').toContain('must sum to 100')
    expect(refusalOf(editLever(0, 6, (l) => Object.assign(l, { stockPct: 50, bondPct: 40, cashPct: 11 }))), '101').toContain('must sum to 100')
    expect(refusalOf(editLever(0, 6, (l) => Object.assign(l, { stockPct: 110, bondPct: -10, cashPct: 0 })))).toContain('bondPct')
    expect(decodeScenario(editLever(0, 6, (l) => Object.assign(l, { stockPct: 33.3, bondPct: 33.3, cashPct: 33.4 }))).ok).toBe(true)
    expect(decodeScenario(editLever(0, 6, (l) => Object.assign(l, { stockPct: 10.1, bondPct: 20.2, cashPct: 69.7 }))).ok).toBe(true)
  })

  it('each lever’s own fields are checked, each refusal by its one fault (the plan they ride opens without it)', () => {
    const faults: ReadonlyArray<readonly [string, number, number, (l: Obj) => void, string]> = [
      ['a fractional stop year', 0, 0, (l) => { l.calendarYear = 2031.5 }, 'calendarYear'],
      ['an added line with no id', 0, 3, (l) => { delete (l.line as Obj).id }, 'line.id'],
      ['an added line with a negative amount', 0, 3, (l) => { (l.line as Obj).annualAmountReal = -1 }, 'annualAmountReal'],
      ['a remove carrying a line', 0, 2, (l) => { l.line = { id: 'line-food' } }, 'line'],
      ['a remove with an empty id', 0, 2, (l) => { l.lineId = '' }, 'lineId'],
      ['a negative deposit', 0, 4, (l) => { l.annualContribution = -5 }, 'annualContribution'],
      ['a deposit override over the ceiling', 0, 4, (l) => { l.employerMatchAnnual = MAX_REAL_DOLLAR * 2 }, 'employerMatchAnnual'],
      ['a deposit with no account id', 0, 4, (l) => { delete l.accountId }, 'accountId'],
      ['a zero Roth plan (no conversion is the explicit none)', 0, 7, (l) => { ((l.conversion as Obj).plan as Obj).annualAmountReal = 0 }, 'annualAmountReal'],
      ['an unknown Roth choice', 0, 7, (l) => { (l.conversion as Obj).kind = 'line' }, 'conversion.kind'],
      ['a custom order with no order', 0, 8, (l) => { delete l.drawdownOrder }, 'drawdownOrder'],
      ['a claim age for a person not in the plan', 0, 9, (l) => { l.personIndex = 2 }, 'personIndex'],
      ['a null claim age', 0, 10, (l) => { l.claimAge = null }, 'claimAge'],
      ['an ACA regime that is not a boolean', 0, 11, (l) => { l.enhanced = 'off' }, 'enhanced'],
      ['a none Roth choice carrying a plan', 1, 1, (l) => { (l.conversion as Obj).plan = { annualAmountReal: 1, startYearOffset: 0, years: 1 } }, 'conversion.plan'],
      ['an order riding a named policy', 1, 2, (l) => { l.drawdownOrder = ['roth', 'taxable', 'pretax'] }, 'drawdownOrder'],
      ['a total that is not a number', 1, 0, (l) => { l.annualSpendingReal = 'lots' }, 'annualSpendingReal'],
      ['a total carrying a line id', 1, 0, (l) => { l.lineId = 'line-home' }, 'lineId'],
    ]
    expect(decodeScenario(encodeScenario(WITH_V6)).ok, 'the base plan opens').toBe(true)
    for (const [label, k, l, edit, field] of faults) expect(refusalOf(editLever(k, l, edit)), label).toContain(field)
  })

  it('a kept what-if needs an id, a name and a lever list', () => {
    const cases: ReadonlyArray<readonly [string, (k: Obj) => void, string]> = [
      ['no id', (k) => { delete k.id }, 'keptWhatIfs[0].id'],
      ['an empty id', (k) => { k.id = '' }, 'keptWhatIfs[0].id'],
      ['no name', (k) => { delete k.name }, 'keptWhatIfs[0].name'],
      ['no levers', (k) => { delete k.levers }, 'keptWhatIfs[0].levers'],
    ]
    for (const [label, edit, field] of cases) {
      expect(refusalOf(mutated(WITH_V6, (o) => edit((o.keptWhatIfs as Obj[])[0]!))), label).toContain(field)
    }
    expect(refusalOf(mutated(WITH_V6, (o) => { o.keptWhatIfs = { 'wi-every': true } }))).toContain('keptWhatIfs')
  })

  it('a lever naming an account or line the plan no longer holds still opens — what a dangling target means is the apply arm’s call, never a “damaged” plan', () => {
    const gone = mutated(WITH_V6, (o) => {
      o.enteredAccounts = (o.enteredAccounts as Obj[]).filter((a) => a.id !== 'acct-401k')
      o.budget = (o.budget as Obj[]).filter((b) => b.id !== 'line-food')
    })
    expect(decodeScenario(gone).ok).toBe(true)
  })

  it('ids are non-empty strings, unique within their kind; two lines with identical facts under distinct ids open; an id may repeat across kinds', () => {
    const accounts = (o: Obj) => o.enteredAccounts as Obj[]
    const lines = (o: Obj) => o.budget as Obj[]
    expect(refusalOf(mutated(WITH_V6, (o) => { accounts(o)[2]!.id = 'acct-401k' }))).toContain('enteredAccounts[2].id')
    expect(refusalOf(mutated(WITH_V6, (o) => { lines(o)[1]!.id = 'line-home' }))).toContain('budget[1].id')
    expect(refusalOf(mutated(WITH_V6, (o) => { accounts(o)[0]!.id = '' }))).toContain('enteredAccounts[0].id')
    expect(refusalOf(mutated(WITH_V6, (o) => { lines(o)[0]!.id = 7 }))).toContain('budget[0].id')
    expect(decodeScenario(mutated(WITH_V6, (o) => { lines(o)[1] = { ...lines(o)[0]!, id: 'line-home-2' } })).ok, 'identical facts, distinct ids').toBe(true)
    expect(decodeScenario(mutated(WITH_V6, (o) => { lines(o)[0]!.id = 'acct-401k' })).ok, 'unique within its kind only').toBe(true)
    // A version-6 plan may lack ids (a path that never minted one): absent passes, as at version 5.
    expect(decodeScenario(mutated(WITH_V6, (o) => { delete accounts(o)[0]!.id; delete lines(o)[0]!.id })).ok).toBe(true)
  })

  it('the saved recommendation’s Roth plan: the plan and the explicit none round-trip; a malformed one drops the record (the tolerated atom), never the plan', () => {
    for (const choice of [{ kind: 'plan', plan: { annualAmountReal: 25_000, startYearOffset: 0, years: 5 } }, { kind: 'none' }]) {
      const s: CurrentScenario = { ...WITH_V6, savedRecommendation: recordWith(choice) }
      expect(decodeScenario(encodeScenario(s)), choice.kind).toEqual({ ok: true, scenario: s, droppedAtoms: [] })
    }
    const bad = decodeScenario(
      encodeScenario({ ...WITH_V6, savedRecommendation: recordWith({ kind: 'plan', plan: { annualAmountReal: 0, startYearOffset: 0, years: 5 } }) }),
    )
    expect(bad.ok).toBe(true)
    if (!bad.ok) return
    expect(bad.droppedAtoms).toHaveLength(1)
    expect(bad.droppedAtoms[0]).toContain('action.rothConversion')
    expect(bad.scenario).toEqual(WITH_V6)
  })

  it('a plan whose DISK label is 3, 4 or 5 and that carries an id or the kept what-ifs is refused as a writer bug naming the field — its version-6 twin opens, so the version clause alone refuses it (insight 152)', () => {
    const [brokerage, plan401k, hsa] = CURRENT.enteredAccounts
    const cases: ReadonlyArray<readonly [CurrentScenario, string]> = [
      [{ ...CURRENT, enteredAccounts: [brokerage!, { id: 'acct-401k', ...plan401k! }, hsa!] }, 'enteredAccounts[1].id'],
      [{ ...CURRENT, budget: [{ id: 'line-home', category: 'housing', label: '', annualAmountReal: 1, tier: 'essentials', startYear: 0 }] }, 'budget[0].id'],
      [{ ...CURRENT, keptWhatIfs: [] }, 'scenario.keptWhatIfs'],
    ]
    for (const [plan, field] of cases) {
      expect(decodeScenario(encodeScenario(plan)).ok, `${field}: the version-6 twin opens`).toBe(true)
      for (const label of [3, 4, 5]) {
        expect(decodeScenario(asVersion(plan, label)), `${field} labeled ${label}`).toEqual({
          ok: false,
          reason: 'corrupt',
          detail: `${field}: a plan saved as version ${label} cannot carry it — no build that writes version ${label} writes it (writer bug)`,
        })
      }
    }
  })

  it('a plan labeled 5 whose saved recommendation carries the Roth plan opens with the RECORD dropped and reported (a memory never makes the plan unopenable); its version-6 twin keeps the record', () => {
    const carrying: CurrentScenario = { ...CURRENT, savedRecommendation: recordWith({ kind: 'none' }) }
    expect(decodeScenario(encodeScenario(carrying)), 'the version-6 twin keeps it').toEqual({ ok: true, scenario: carrying, droppedAtoms: [] })
    const atFive = decodeScenario(asVersion(carrying, 5))
    expect(atFive.ok).toBe(true)
    if (!atFive.ok) return
    expect(atFive.droppedAtoms).toEqual([
      'savedRecommendation: scenario.savedRecommendation.action.rothConversion: a record saved as version 5 cannot carry it — no build that writes version 5 writes it (writer bug)',
    ])
    expect('savedRecommendation' in atFive.scenario).toBe(false)
    // The control: the same record without the version-6 key, labeled 5, opens whole.
    const plain: CurrentScenario = { ...CURRENT, savedRecommendation: recordWith(undefined) }
    expect(decodeScenario(asVersion(plain, 5))).toEqual({ ok: true, scenario: plain, droppedAtoms: [] })
  })

  it('the 5 → 6 step MINTS NOTHING: a version-5 plan with no ids decodes with no id anywhere and no new key (ids are minted where a draft enters, never in the codec)', () => {
    const atFive: CurrentScenario = { ...CURRENT, budget: [{ category: 'housing', label: '', annualAmountReal: 1, tier: 'essentials', startYear: 0 }] }
    const decoded = decodeScenario(asVersion(atFive, 5))
    expect(decoded).toEqual({ ok: true, scenario: atFive, droppedAtoms: [] })
    if (!decoded.ok || decoded.scenario.schemaVersion !== CURRENT_SCHEMA_VERSION) return
    expect(decoded.scenario.enteredAccounts.every((a) => !('id' in a))).toBe(true)
    expect(decoded.scenario.budget!.every((l) => !('id' in l))).toBe(true)
    expect('keptWhatIfs' in decoded.scenario).toBe(false)
  })
})
