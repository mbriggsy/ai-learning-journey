/*
 * Made-up households for the facts page's tests (Act 5, U8): between them they hold every field of the saved plan,
 * so the field walk (`factRegistry.test.tsx`) can check every SHOWN field's stamp. Not a test file itself.
 */
import { budgetYearZeroFullTotal } from '@budget/budgetToSpending'
import { medicareExtrasTypical } from '@engine/constants/health'
import type { ScenarioDraft } from '@store/memoryModel'
import type { BudgetLineItem } from '@shared/model'
import { computedAskedFigure } from '@intake/inheritedIra'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '../../devSeeds'

const base = DEV_SEEDS.date
const Y = base.startCalendarYear

/** Every step of the walk, and every field the page shows, on one date-route household: a working member and a
 *  retired one of 64 (pre-65 while the other works, and near Medicare), three account kinds, one stream of each tax
 *  arm, every lever set. A spending figure entered by the month (its period is shown only while no budget governs). */
export const FULL: ScenarioDraft = {
  ...base,
  people: [
    { ...base.people[0] },
    {
      name: 'Sam',
      sex: 'male',
      birthYear: Y - 64,
      birthMonth: 6,
      currentAge: 64,
      workStatus: 'retired',
      retirementAge: 58,
      earnedIncomeReal: 0,
      pia: 24_000,
      socialSecurityClaimAge: 67,
    },
  ],
  // Every account carries its stable id (schema version 6), which the page never prints (`ACCOUNT_FACTS.id`).
  enteredAccounts: [
    // A fund the table knows: its mix is the table's (a hand-entered mix on a ticker'd account is never read).
    { id: 'acct-401k', ownerIndex: 0, kind: '401k', ticker: 'VTI', valueToday: 900_000, annualContribution: 20_000, employerMatchAnnual: 8_000 },
    // The worker's own traditional IRA, its deposit not deducted (schema version 50).
    { id: 'acct-ira-alex', ownerIndex: 0, kind: 'traditional-ira', manualBlend: { kind: 'exact', stockPct: 60, bondPct: 40, cashPct: 0 }, valueToday: 20_000, annualContribution: 6_000, depositDeducted: false },
    // A ticker the table lacks, its mix answered by the household (`tickerClassifications`).
    { id: 'acct-ira', ownerIndex: 1, kind: 'traditional-ira', ticker: 'ZZQQX', valueToday: 150_000 },
    // Its 1099 figures (schema version 12; the yearly yield build's U5 asks them in the account drawer), every box answered.
    {
      id: 'acct-brokerage',
      ownerIndex: 1,
      kind: 'brokerage',
      manualBlend: { kind: 'exact', stockPct: 70, bondPct: 30, cashPct: 0 },
      valueToday: 300_000,
      basis: 200_000,
      yieldForm: { taxYear: Y - 1, ordinaryDividends: 4_000, qualifiedDividends: 3_200, capitalGainDistributions: 500, interest: 1_200, treasuryInterest: 300, taxFreeInterest: 0, decemberBalance: 290_000 },
    },
    // Named by the household and listed line by line (schema version 17).
    {
      id: 'acct-lines',
      name: 'Old job’s plan',
      ownerIndex: 1,
      kind: '403b',
      valueToday: 80_000,
      holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 70_000 }, { kind: 'cash', valueToday: 10_000 }],
    },
    { id: 'acct-hsa', ownerIndex: 0, kind: 'hsa', manualBlend: { kind: 'simple', choice: 'cash' }, valueToday: 20_000, annualContribution: 4_000, hsaEmployerAnnual: 1_000 },
    // Two inherited IRAs (U13) that between them hold every inherited fact the drawer asks (the plan year is 2026).
    // Alex's: an owner born in the first half of 1949 who died in 2020 on or after April 1 (the date was April 1, 2020),
    // entered a year after the plan was built, so the custodian's figure, the plan year before it and both date answers.
    {
      id: 'acct-inherited-2020',
      ownerIndex: 0,
      kind: 'inherited-ira',
      manualBlend: { kind: 'simple', choice: 'stocks' },
      valueToday: 300_000,
      inherited: {
        ownerBirthYear: 1949,
        ownerBornFirstHalf: true,
        ownerDeathYear: 2020,
        ownerDiedBeforeApril1: false,
        askedYear: Y + 1,
        askedFigure: {
          kind: 'custodian',
          figure: Math.round(
            computedAskedFigure(
              { ownerBirthYear: 1949, ownerBornFirstHalf: true, ownerDeathYear: 2020, ownerDiedBeforeApril1: false, heirBirthYear: base.people[0].birthYear! },
              Y + 1,
              300_000,
            ),
          ),
          decemberBalance: 300_000,
        },
        takenInAskedYear: 0,
        earlierWithdrawals: [{ calendarYear: Y, amount: 12_000 }],
        leftTo: 'other-member',
        pace: { kind: 'law-minimum' },
      },
    },
    // Sam's: an owner born ten years before Sam (1952) who died in 2023, before the date (April 1, 2026, at 73), so the
    // birthdays answer and no yearly minimum.
    {
      id: 'acct-inherited-2023',
      ownerIndex: 1,
      kind: 'inherited-ira',
      manualBlend: { kind: 'simple', choice: 'stocks' },
      valueToday: 100_000,
      inherited: {
        ownerBirthYear: 1952,
        ownerDeathYear: 2023,
        heirMoreThanTenYearsYounger: true,
        askedYear: Y,
        askedFigure: { kind: 'not-asked' },
        takenInAskedYear: 0,
        earlierWithdrawals: [],
        leftTo: 'someone-else',
        pace: { kind: 'law-minimum' },
      },
    },
    // Alex's second: an owner born 1938 who died last year, long past the date, so the untaken death-year amount beside
    // a minimum computed from the December balance.
    {
      id: 'acct-inherited-2025',
      ownerIndex: 0,
      kind: 'inherited-ira',
      manualBlend: { kind: 'simple', choice: 'stocks' },
      valueToday: 90_000,
      inherited: {
        ownerBirthYear: 1938,
        ownerDeathYear: Y - 1,
        askedYear: Y,
        askedFigure: { kind: 'computed', decemberBalance: 90_000 },
        takenInAskedYear: 0,
        deathYearUntaken: 2_000,
        earlierWithdrawals: [],
        leftTo: 'other-member',
        pace: { kind: 'law-minimum' },
      },
    },
  ],
  // Gap 5's U4: an inheritance that is one person's and left to someone else, so its drawer asks every question
  // (whose it is, and whether it still comes to the other).
  // A gift, and a home sale that had closed in the plan's first year (the save year of a plan never saved), so its drawer
  // draws R17's question and stamps `closed` (gap 5's U11).
  oneTimeInflows: [
    { id: 'gift-full', kind: 'gift', name: 'Mom’s estate', year: Y + 4, amountReal: 250_000, heirIndex: 1, leftTo: 'someone-else' },
    { id: 'sale-full', kind: 'homeSale', name: 'Selling the house', year: Y, amountReal: 0, soldForReal: 900_000, paidDollars: 300_000, mainHome: true, closed: true },
  ],
  homeKept: { worthReal: 350_000, asOf: 20_810 },
  // A mortgage with an early payoff year (gap 4's U7), so the loan drawer has every field to stamp.
  loans: [
    { id: 'loan-full', name: 'Mortgage', owner: 'both', balance: 300_000, balanceYear: Y, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 1_798.65, payoffYear: Y + 10 },
    { id: 'loan-later', name: 'Next car', owner: 'both', balance: 25_000, balanceYear: Y + 4, balanceMonth: 9, interestRate: 0.06, monthlyPayment: 483.32, startsThen: true },
  ],
  incomeStreams: [
    {
      ownerIndex: 1,
      type: 'pension',
      annualRealToday: 30_000,
      startAge: 65,
      endAge: 90,
      colaMode: 'fixed-pct',
      colaPct: 0.02,
      survivorPct: 0.5,
      taxableFraction: 0.9,
    },
    {
      ownerIndex: 0,
      type: 'alimony',
      annualRealToday: 12_000,
      startAge: 50,
      endAge: 70,
      colaMode: 'real-flat',
      survivorPct: 0,
      executedAfter2018: false,
      modifiedAdoptsPost2018Rules: true,
    },
    {
      ownerIndex: 1,
      type: 'annuity',
      annualRealToday: 8_000,
      startAge: 70,
      colaMode: 'nominal-flat',
      survivorPct: 1,
      qualified: false,
      exclusionFraction: 0.3,
    },
  ],
  tickerClassifications: { ZZQQX: { kind: 'exact', stockPct: 50, bondPct: 40, cashPct: 10 } },
  health: {
    ...base.health,
    enrolledPremiumMonthlyToday: 1_100,
    slcspMonthlyToday: 1_000,
    oopMedicalAnnual: 5_000,
    irmaaMagiSeed: [100_000, 110_000],
    workingYearInvestmentByPerson: [30_000, 0],
    employerPlanCoversRetiredMember: true,
  },
  annualSpendingReal: 96_000,
  spendEntryPeriod: 'month',
  // A spending style and its hold figure (schema version 15): with no budget, the Living drawer asks the hold figure only
  // once a style is picked, so the field walk needs both to see it.
  spendingStyle: guardrailsAtDefaults(),
  holdFigureReal: 60_000,
  medicareExtrasByPerson: [{ kind: 'entered', monthly: 300 }, { kind: 'typical', adoptionVintage: medicareExtrasTypical.value.vintage }],
  // Each person's long-term care cost (schema version 25): one with a cost, so the field walk sees the drawer's fields.
  // It is a care home's, so the card's box (schema version 34) is drawn too.
  longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 120_000, years: 3 }, { kind: 'none' }],
  careHomeChanges: { stopsLiving: true },
  // One policy with every optional field (schema version 41), so the field walk sees each of the drawer's boxes.
  lifeInsuranceByPerson: [{ amount: 500_000, ends: 'age', endsAtAge: 80, paysOther: true }, null],
  // A purchase holding every optional field (schema version 30), so the field walk sees each of its drawer's boxes.
  purchases: [{ id: 'purchase-1', name: 'New car', year: 2030, amount: 40_000, everyYears: 8, throughYear: 2046, growthRate: 0.03 }],
  // The household's own Social Security cut (schema version 31): one box in each person's drawer.
  socialSecurityCutPct: 15,
  // His own rates (schema version 48), every box filled.
  ownRates: { stockPct: 7.5, bondPct: 3.5, inflationPct: 2.5 },
  investingCostPct: 0.35,
  // A loss carried over from past years (schema version 37), for the plan's own first year, so the box holds it.
  lossCarryover: { amount: 24_000, year: Y },
  // What they may deduct (schema version 42), every question answered, so the drawer draws each of them.
  taxDeductions: { propertyTax: { amount: 9_000, inExpenses: true }, giving: { amount: 6_000, inExpenses: true, fromIra: true }, homeLoanIds: ['loan-full'], medical: true, care: true },
  heirs: [{ id: 'heir-1', name: 'Riley', sharePercent: 60 }, { id: 'heir-2', sharePercent: 40 }],
  retirementState: 'NC',
  drawdownPolicy: 'custom',
  drawdownOrder: ['taxable', 'pretax', 'roth'],
  rothConversion: { annualAmountReal: 40_000, startYearOffset: 1, years: 5 },
  enhancedSubsidies: true,
  chosenGoal: 'leave-more',
  heirBracket: 0.24,
  workingYearLeftOver: { kind: 'saved', quotedReal: 10_000 },
  retiredIncomeLeft: 'saved',
  // Kept what-ifs (schema version 6): choices beside the plan, never facts — the page shows none of them.
  keptWhatIfs: [
    {
      id: 'wi-later',
      name: 'Stop later, spend less on trips',
      levers: [
        { kind: 'stop-year', calendarYear: Y + 6 },
        { kind: 'deposits', accountId: 'acct-401k', annualContribution: 23_000 },
        { kind: 'spending', op: 'remove', lineId: 'line-travel' },
      ],
    },
  ],
}

/** The same household with the plan at work covering Alex alone (schema version 39): Sam has cover of their own, on COBRA and
 *  then the marketplace, so the health drawer asks the two questions about the one who stopped, and each one's plan shows. */
export const OWN_COVER: ScenarioDraft = {
  ...FULL,
  health: {
    ...FULL.health,
    employerPlanCoversRetiredMember: false,
    preMedicareCoverByPerson: [{ kind: 'former-employer', premiumMonthlyToday: 420 }, { kind: 'cobra', premiumMonthlyToday: 950 }],
    couldJoinPlanAtWork: false,
    stoppedInvestmentIncome: 4_000,
  },
}

// Each line carries its stable id (schema version 6), which the page never prints.
export const BUDGET: readonly BudgetLineItem[] = [
  { id: 'line-housing', category: 'housing', label: 'Mortgage & taxes', annualAmountReal: 30_000, tier: 'essentials', startYear: 0 },
  { id: 'line-food', category: 'food', label: '', annualAmountReal: 12_000, tier: 'essentials', startYear: 0, endYear: 19 },
  { id: 'line-travel', category: 'travel', label: 'See the kids', annualAmountReal: 15_000, tier: 'discretionary', startYear: 2, endYear: 9 },
]

/** The same household with a budget governing: the spending total follows the budget (and its period is inert). It holds
 *  no spending style and no hold figure: the field walk reads both on FULL, and the budget tests that switch this plan
 *  to one figure read the spending's own checks, not the hold question a style would add. */
const { holdFigureReal: _noHold, spendingStyle: _noStyle, ...FULL_KEEPS_PACE } = FULL
export const GOVERNED: ScenarioDraft = {
  ...FULL_KEEPS_PACE,
  budget: BUDGET,
  annualSpendingReal: budgetYearZeroFullTotal(BUDGET, FULL.health.oopMedicalAnnual),
}
