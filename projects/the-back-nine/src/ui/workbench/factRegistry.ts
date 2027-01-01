/*
 * src/ui/workbench/factRegistry.ts — every saved fact's ONE editing home, COMPILE-ENFORCED (Act 5, U8; R14, R15;
 * re-pointed to the Profile drawers by Act 6 · RC13b, when the facts page and its step sheets were deleted).
 *
 * R14: everything the household told the tool can be found and changed. R15: each value has one door. This registry
 * makes both a build-time decision instead of author discipline (the R7 registry's precedent,
 * `src/ui/assumptionRegistry.ts`): every field of the saved plan is either SHOWN (a Profile drawer stamps the field that
 * edits it with `data-fact="<key>"`, `drawers/Fact.tsx`, inside a drawer this entry names), HOMED ELSEWHERE (a lever the
 * Action Items tray tries and applies, or a choice Tax Strategies makes: never a drawer field, so it has no second door),
 * or NOT-A-FACT, with the one-line why.
 *
 * THE GATE REACHES EVERY LEVEL (the R7 registry's GATE-SCOPE warning, answered): `keyof ScenarioDraft` sees only
 * the draft's own keys, so the containers each get a sibling FLAT record of their own — a new field on a person, the
 * health answers, an account, an inherited IRA's facts (U13), a brokerage account's 1099 figures (the yearly yield build's
 * U3) or an income stream fails `tsc` here until it is placed. The income
 * stream (and, since gap 5's U4, an inheritance or gift) is placed the same way. The income
 * stream is `{…} & IncomeTaxTreatment`, a union whose arms share only `type`, so a plain `keyof` would drop every
 * arm's own field (`executedAfter2018`, the most consequential answer in the union, among them). Its record is
 * keyed by {@link KeysOfEachArm}, a DISTRIBUTIVE keyof that takes each arm's keys in turn: an arm field added later
 * fails to compile here too, which an arm list typed by hand would not. `tickerClassifications` is a
 * `Record<string, …>` (its `keyof` is `string`) and is argued below.
 *
 * The runtime half is the field walk (`__tests__/factRegistry.test.tsx`): it opens every Profile drawer the pages and
 * Add menus offer over made-up drafts that hold every field between them, and fails on a SHOWN field no drawer stamps,
 * or one stamped in a drawer this record does not name.
 */
import type { EnteredAccount, InheritedIraV7, LoanRecord, OneTimeInflowKey, PurchaseRecord, YieldFormV12 } from '@shared/model'
import type { IncomeStream } from '@shared/model'
import type { HealthDraft, PersonDraft, ScenarioDraft } from '@store/memoryModel'
import type { DrawerTarget } from '../screens/profile/profileView'

/** A Profile drawer, by its target's kind (`profileView.ts`'s `DrawerTarget`). */
export type FactDrawerId = DrawerTarget['kind']

/** Where a fact that has no drawer is changed: the Action Items tray (a lever tried beside the plan and applied, U15's
 *  rule, RC4b), Tax Strategies (the recommendation's goal and the heirs' bracket it ranks with, RC8), Profile's Notes
 *  page, or Dashboard's Past Spending. */
export type FactElsewhereId = 'tray' | 'tax-strategies' | 'notes' | 'past-spending'

/** How one field reaches its editing home. */
export type FactDisposition =
  /** Edited in a drawer, stamped `data-fact`, in one of these (more than one only where the record is opened two ways,
   *  never two drawers for one record: an account from its card or from Add, an income stream likewise). */
  | { readonly kind: 'shown'; readonly drawers: readonly FactDrawerId[] }
  /** Changed outside Profile, never in a drawer. */
  | { readonly kind: 'elsewhere'; readonly home: FactElsewhereId; readonly why: string }
  /** A container: its fields are walked by the named sibling record. */
  | { readonly kind: 'nested'; readonly record: 'person' | 'health' | 'account' | 'inherited' | 'yieldForm' | 'income' | 'inflow' | 'loan' | 'purchase' }
  /** Not something the household told the tool: the why. */
  | { readonly kind: 'not-a-fact'; readonly why: string }

const shown = (...drawers: FactDrawerId[]): FactDisposition => ({ kind: 'shown', drawers })
const elsewhere = (home: FactElsewhereId, why: string): FactDisposition => ({ kind: 'elsewhere', home, why })
const notAFact = (why: string): FactDisposition => ({ kind: 'not-a-fact', why })

/** The stamp a field carries: a top-level key bare, a container's field prefixed by its record. */
export type FactStamp =
  | keyof ScenarioDraft
  | `person.${keyof PersonDraft}`
  | `health.${keyof HealthDraft}`
  | `account.${keyof EnteredAccount}`
  | `inherited.${keyof InheritedIraV7}`
  | `yieldForm.${keyof YieldFormV12}`
  | `income.${IncomeFactKey}`
  | `inflow.${OneTimeInflowKey}`
  | `loan.${keyof LoanRecord}`
  | `purchase.${keyof PurchaseRecord}`

const ACCOUNT_DRAWERS: readonly FactDrawerId[] = ['account', 'new-account']
/** A balance, or a line's dollars: the account's own drawer, or the balances drawer's one list of every account (both write
 *  it through one rule, `balancesFields.ts`). */
const BALANCE_DRAWERS: readonly FactDrawerId[] = [...ACCOUNT_DRAWERS, 'balances']
const INCOME_DRAWERS: readonly FactDrawerId[] = ['income', 'new-income']
const INFLOW_DRAWERS: readonly FactDrawerId[] = ['one-time', 'new-one-time']
const SALE_DRAWERS: readonly FactDrawerId[] = ['home-sale', 'new-home-sale']
const LOAN_DRAWERS: readonly FactDrawerId[] = ['loan', 'new-loan']
const PURCHASE_DRAWERS: readonly FactDrawerId[] = ['purchase', 'new-purchase']

export const DRAFT_FACTS: Record<Exclude<keyof ScenarioDraft, 'forOne'>, FactDisposition> = {
  people: { kind: 'nested', record: 'person' },
  health: { kind: 'nested', record: 'health' },
  enteredAccounts: { kind: 'nested', record: 'account' },
  incomeStreams: { kind: 'nested', record: 'income' },
  // A hand-answered mix for a ticker the fund table lacks: the run reads it for the account that names the ticker, so
  // that account's drawer asks it (By the fund it holds, a fund B9 doesn't know).
  tickerClassifications: shown(...ACCOUNT_DRAWERS),
  // The spending figure and its unit, or the budget that sets it, and the survivor's share: Expenses → Retirement expenses.
  annualSpendingReal: shown('living'),
  spendEntryPeriod: shown('living'),
  survivorSpendingRatio: shown('living'),
  // A budget line's own `id` (schema version 6) is not a fact: the tool mints it so a kept what-if can name the line.
  budget: shown('living'),
  heirBracket: elsewhere('tax-strategies', 'The heirs’ bracket ranks the leave-more goal’s strategies, so it is set on Tax Strategies beside the goal.'),
  chosenGoal: elsewhere('tax-strategies', 'The goal is the recommendation’s question, asked and changed on Tax Strategies.'),
  drawdownPolicy: elsewhere('tray', 'The withdrawal order is a lever: tried beside the plan in the Action Items tray and applied there.'),
  drawdownOrder: elsewhere('tray', 'A custom order is the withdrawal-order lever’s own detail, tried and applied in the Action Items tray.'),
  setWithdrawals: elsewhere('tray', 'The set withdrawals are a lever: tried beside the plan in the Action Items tray and applied there.'),
  rothConversion: elsewhere('tray', 'The Roth plan is a lever: tried beside the plan in the Action Items tray and applied there.'),
  enhancedSubsidies: elsewhere('tray', 'The marketplace subsidy rules are a lever: tried in the Action Items tray (from Health Care) and applied there.'),
  medicareExtrasByPerson: shown('medicare'),
  retirementState: shown('state'),
  workingYearCost: shown('working-cost'),
  workingYearCostStarted: shown('working-cost'),
  workingYearLeftOver: shown('working-cost'),
  filing: notAFact('Married filing jointly is the product’s precondition, never an answer the household gives.'),
  startCalendarYear: notAFact('The plan’s first year: stamped by the tool at the start, and again when entering balances moves the plan to a later year.'),
  taxVintage: notAFact('The legacy tax-vintage stamp, carried for the saved plan’s add-only law.'),
  appDefaultVersion: notAFact('The app’s methodology stamp, written at save.'),
  seed: notAFact('The random-draw anchor minted once at the first run, so a saved answer reproduces.'),
  healthcareVintage: notAFact('A vintage stamp written fresh at save from the build’s own constants.'),
  savedAt: notAFact('The day of the last save, stamped at save.'),
  taxVintageDetail: notAFact('The tax tables’ vintage, stamped at save.'),
  dateVintage: notAFact('The date surface’s vintages, stamped at save.'),
  stateTaxVintage: notAFact('The state-tax tables’ vintage, stamped at save.'),
  savedRecommendation: notAFact(
    'A memory of a past recommendation, minted by its save gesture: a record of what the tool said, never an answer the household gives.',
  ),
  keptWhatIfs: notAFact(
    'Choices the household is trying beside the plan, kept in the workbench: what-ifs, never facts the plan runs on.',
  ),
  // Inheritances and gifts (gap 5's U4): each item's fields are walked by their own flat record.
  oneTimeInflows: { kind: 'nested', record: 'inflow' },
  // Loans (gap 4's U14, schema version 14): each loan's fields are walked by their own flat record.
  loans: { kind: 'nested', record: 'loan' },
  // The spending style and its settings, and the hold figure (the reacting-spending plan's U5 saved them, U6 asks them):
  // Expenses → Retirement expenses, under the spending. The hold question shows on a plan with no budget once a style is
  // picked (R8).
  spendingStyle: shown('living'),
  holdFigureReal: shown('living'),
  // The separate-stops build's U4: Income's card while both work, and Goals' card while either is under 60.
  laterStop: shown('later-stop'),
  stopTogether: shown('later-stop'),
  // Build 1: Goals' Long-term care card.
  longTermCareByPerson: shown('long-term-care'),
  careHomeChanges: shown('long-term-care'),
  lifeInsuranceByPerson: shown('life-insurance'),
  // The spending-by-year build: each purchase's fields are walked by their own flat record.
  purchases: { kind: 'nested', record: 'purchase' },
  retirementAccountsHeld: shown('retirement-hold'),
  // The shifting mix build: Goals' card, opened from Investment → Allocation Path too.
  mixPath: shown('mix-path'),
  // One shared box, in each person's Social Security drawer.
  socialSecurityCutPct: shown('social-security'),
  // Settings → Return assumptions' drawer.
  ownRates: shown('own-rates'),
  investingCostPct: shown('own-rates'),
  passed: shown('person'),
  deletedAccounts: notAFact('The accounts he deleted, kept at the delete for Balance Sheet’s History: a record, never an input to a run.'),
  homeKept: shown('home-kept'),
  pastSpending: elsewhere('past-spending', 'What past months cost, typed in the month drawers of Dashboard → Past Spending. No run reads it.'),
  planNotes: elsewhere('notes', 'His own words, written on Profile’s Notes page, which is a page and not a drawer.'),
  retiredIncomeLeft: shown('retired-income'),
  // Lane tax-b5: Income's Tax deductions card.
  lossCarryover: shown('tax-deductions'),
  taxDeductions: shown('tax-deductions'),
  // Family's card, for Estate → Flowchart.
  heirs: shown('heirs'),
}

export const PERSON_FACTS: Record<keyof PersonDraft, FactDisposition> = {
  name: shown('person'),
  sex: shown('person'),
  birthYear: shown('person'),
  birthMonth: shown('person'),
  currentAge: notAFact('Worked out from the birth year and the plan’s year; the birth year is the fact.'),
  workStatus: shown('person'),
  retirementAge: shown('person'),
  earnedIncomeReal: shown('salary'),
  paySteps: shown('salary'),
  plannedStopAge: notAFact('Nothing writes it yet. The Retirement age drawer (docs/plans/features/typed-stop-ages.md, U5) brings its box, and this line then names that drawer.'),
  payPeriod: shown('salary'),
  workInvestPeriod: shown('work-invest'),
  pia: shown('social-security'),
  // A claim age not yet reached is a lever too (KTD15): tried in the Action Items tray; its one fact home is this drawer.
  socialSecurityClaimAge: shown('social-security'),
}

export const HEALTH_FACTS: Record<keyof HealthDraft, FactDisposition> = {
  enrolledPremiumMonthlyToday: shown('health'),
  slcspMonthlyToday: shown('health'),
  marketplaceArea: shown('health'),
  marketplaceQuoteYear: notAFact('The year his typed health prices were for, written by the tool when the plan moves to a later year; never asked.'),
  employerPlanCoversRetiredMember: shown('health'),
  preMedicareCoverByPerson: shown('health'),
  couldJoinPlanAtWork: shown('health'),
  stoppedInvestmentIncome: shown('health'),
  oopMedicalAnnual: shown('living'),
  workingYearInvestmentByPerson: shown('work-invest'),
  irmaaMagiSeed: shown('medicare'),
}

export const ACCOUNT_FACTS: Record<keyof EnteredAccount, FactDisposition> = {
  id: notAFact('A stable id the tool mints so a kept what-if can name the account; never something the household told it.'),
  name: shown(...ACCOUNT_DRAWERS),
  ownerIndex: shown(...ACCOUNT_DRAWERS),
  kind: shown(...ACCOUNT_DRAWERS),
  valueToday: shown(...BALANCE_DRAWERS),
  balanceAsOf: notAFact('The day the balance was entered, stamped by the tool when the balance is entered or changed.'),
  pastBalances: notAFact('The balances a newer one replaced, each with its day, kept by the tool; never asked.'),
  manualBlend: shown(...ACCOUNT_DRAWERS),
  basis: shown(...ACCOUNT_DRAWERS),
  annualContribution: shown(...ACCOUNT_DRAWERS),
  employerMatchAnnual: shown(...ACCOUNT_DRAWERS),
  hsaEmployerAnnual: shown(...ACCOUNT_DRAWERS),
  depositPeriod: shown(...ACCOUNT_DRAWERS),
  depositSteps: shown(...ACCOUNT_DRAWERS),
  depositDeducted: shown(...ACCOUNT_DRAWERS),
  // An inherited IRA's own facts (schema version 7): walked by their own record, by the gate-scope rule.
  inherited: { kind: 'nested', record: 'inherited' },
  ticker: shown(...ACCOUNT_DRAWERS),
  holdings: shown(...BALANCE_DRAWERS),
  // A brokerage account's 1099 figures (schema version 12, the yearly yield build's KTD5): walked by their own record.
  yieldForm: { kind: 'nested', record: 'yieldForm' },
}

/** A brokerage account's 1099 figures (the yearly yield build's U3 saved them, KTD5; its U5 asks them): the account
 *  drawer's 1099 section (`drawers/YieldFormFields.tsx`) stamps each one, on Net Worth's account drawer and its Add entry,
 *  while the kind is brokerage. */
export const YIELD_FORM_FACTS: Record<keyof YieldFormV12, FactDisposition> = {
  taxYear: shown(...ACCOUNT_DRAWERS),
  ordinaryDividends: shown(...ACCOUNT_DRAWERS),
  qualifiedDividends: shown(...ACCOUNT_DRAWERS),
  capitalGainDistributions: shown(...ACCOUNT_DRAWERS),
  interest: shown(...ACCOUNT_DRAWERS),
  treasuryInterest: shown(...ACCOUNT_DRAWERS),
  taxFreeInterest: shown(...ACCOUNT_DRAWERS),
  decemberBalance: shown(...ACCOUNT_DRAWERS),
}

/** An inherited IRA's facts (U13): its drawer's questions (`InheritedIraFields.tsx`) ask each one, on Net Worth's account
 *  drawer and its Add entry; the pace is a lever. */
export const INHERITED_FACTS: Record<keyof InheritedIraV7, FactDisposition> = {
  ownerBirthYear: shown(...ACCOUNT_DRAWERS),
  ownerBornFirstHalf: shown(...ACCOUNT_DRAWERS),
  ownerDeathYear: shown(...ACCOUNT_DRAWERS),
  ownerDiedBeforeApril1: shown(...ACCOUNT_DRAWERS),
  heirMoreThanTenYearsYounger: shown(...ACCOUNT_DRAWERS),
  askedYear: notAFact('The calendar year the account was entered, stamped by the tool: the year its asked figures belong to.'),
  askedFigure: shown(...ACCOUNT_DRAWERS),
  takenInAskedYear: shown(...ACCOUNT_DRAWERS),
  deathYearUntaken: shown(...ACCOUNT_DRAWERS),
  earlierWithdrawals: shown(...ACCOUNT_DRAWERS),
  leftTo: shown(...ACCOUNT_DRAWERS),
  pace: elsewhere('tray', 'An inherited IRA’s withdrawal pace is a lever: tried beside the plan in the Action Items tray and applied there.'),
}

/** Every key of every arm of a union (a DISTRIBUTIVE keyof): `keyof (A | B)` keeps only the keys both share. */
export type KeysOfEachArm<T> = T extends unknown ? keyof T : never
export type IncomeFactKey = KeysOfEachArm<IncomeStream>

export const INCOME_FACTS: Record<IncomeFactKey, FactDisposition> = {
  ownerIndex: shown(...INCOME_DRAWERS),
  type: shown(...INCOME_DRAWERS),
  annualRealToday: shown(...INCOME_DRAWERS),
  startAge: shown(...INCOME_DRAWERS),
  endAge: shown(...INCOME_DRAWERS),
  colaMode: shown(...INCOME_DRAWERS),
  colaPct: shown(...INCOME_DRAWERS),
  survivorPct: shown(...INCOME_DRAWERS),
  taxableFraction: shown(...INCOME_DRAWERS),
  executedAfter2018: shown(...INCOME_DRAWERS),
  modifiedAdoptsPost2018Rules: shown(...INCOME_DRAWERS),
  qualified: shown(...INCOME_DRAWERS),
  exclusionFraction: shown(...INCOME_DRAWERS),
  name: shown(...INCOME_DRAWERS),
  amountPeriod: shown(...INCOME_DRAWERS),
  id: notAFact('A stable id the tool mints for an income a what-if adds, so it is never added twice; never something the household told it.'),
}

/** One-time money's facts, every kind's fields (gap 5's U4; the home sale's at U7, its drawer at U11): an inheritance or
 *  gift's drawer (`OneTimeDrawer.tsx`) and a home sale's (`HomeSaleDrawer.tsx`) each ask their own, from the item's
 *  Income card or Add income's entry. The name, year and amount are both kinds' (a sale's amount is what it keeps). */
export const INFLOW_FACTS: Record<OneTimeInflowKey, FactDisposition> = {
  id: notAFact('A stable id the tool mints so a drawer can name the item; never something the household told it.'),
  kind: notAFact('The Add menu entry picks it and each kind’s drawer is named for it, so no drawer changes a saved item’s kind.'),
  name: shown(...INFLOW_DRAWERS, ...SALE_DRAWERS),
  year: shown(...INFLOW_DRAWERS, ...SALE_DRAWERS),
  amountReal: shown(...INFLOW_DRAWERS, ...SALE_DRAWERS),
  heirIndex: shown(...INFLOW_DRAWERS),
  leftTo: shown(...INFLOW_DRAWERS),
  soldForReal: shown(...SALE_DRAWERS),
  paidDollars: shown(...SALE_DRAWERS),
  mainHome: shown(...SALE_DRAWERS),
  // Stamped on R17's question, asked of a sale dated in or before the year the balances were saved.
  closed: shown(...SALE_DRAWERS),
  nextHomeReal: shown(...SALE_DRAWERS),
}

/** A loan's facts (gap 4's U14 saved them; U7's drawer, `LoanDrawer.tsx`, asks each on Net Worth and in the stepper).
 *  The read month and year are not-a-fact for good, as the inherited IRA's `askedYear` is: the drawer stamps them. */
export const LOAN_FACTS: Record<keyof LoanRecord, FactDisposition> = {
  id: notAFact('A stable id the tool mints so a drawer can name the loan; never something the household told it.'),
  name: shown(...LOAN_DRAWERS),
  owner: shown(...LOAN_DRAWERS),
  balance: shown(...LOAN_DRAWERS),
  // On a loan that starts later both hold the first payment's month, asked under `startsThen`'s own stamp.
  balanceYear: notAFact('The calendar year the balance was read, stamped by the tool when the balance is entered or changed.'),
  balanceMonth: notAFact('The month the balance was read, stamped by the tool when the balance is entered or changed.'),
  startsThen: shown(...LOAN_DRAWERS),
  interestRate: shown(...LOAN_DRAWERS),
  monthlyPayment: shown(...LOAN_DRAWERS),
  payoffYear: shown(...LOAN_DRAWERS),
}

/** A purchase's facts (`PurchaseDrawer.tsx`, on Goals and in the stepper). */
export const PURCHASE_FACTS: Record<keyof PurchaseRecord, FactDisposition> = {
  id: notAFact('A stable id the tool mints so a drawer can name the purchase; never something the household told it.'),
  name: shown(...PURCHASE_DRAWERS),
  year: shown(...PURCHASE_DRAWERS),
  // The sale's two cost boxes save a purchase's amount too.
  amount: shown(...PURCHASE_DRAWERS, ...SALE_DRAWERS),
  everyYears: shown(...PURCHASE_DRAWERS),
  throughYear: shown(...PURCHASE_DRAWERS),
  growthRate: shown(...PURCHASE_DRAWERS),
  saleId: notAFact('The home sale whose drawer the cost was typed in; the tool links the two so the cost follows the sale.'),
  saleSide: notAFact('Which of the sale’s two cost boxes it was typed in, this home’s or the next one’s.'),
}

const RECORDS = [
  ['', DRAFT_FACTS],
  ['person.', PERSON_FACTS],
  ['health.', HEALTH_FACTS],
  ['account.', ACCOUNT_FACTS],
  ['inherited.', INHERITED_FACTS],
  ['yieldForm.', YIELD_FORM_FACTS],
  ['income.', INCOME_FACTS],
  ['inflow.', INFLOW_FACTS],
  ['loan.', LOAN_FACTS],
  ['purchase.', PURCHASE_FACTS],
] as const

/** Every SHOWN field, by its stamp, with the drawers it may sit in: the list the field walk reads. */
export function shownFacts(): ReadonlyMap<FactStamp, readonly FactDrawerId[]> {
  const out = new Map<FactStamp, readonly FactDrawerId[]>()
  for (const [prefix, record] of RECORDS) {
    for (const [key, d] of Object.entries(record as Readonly<Record<string, FactDisposition>>)) {
      if (d.kind === 'shown') out.set(`${prefix}${key}` as FactStamp, d.drawers)
    }
  }
  return out
}

/** Every field homed outside Profile, by its stamp, with its home. */
export function elsewhereFacts(): ReadonlyMap<FactStamp, FactElsewhereId> {
  const out = new Map<FactStamp, FactElsewhereId>()
  for (const [prefix, record] of RECORDS) {
    for (const [key, d] of Object.entries(record as Readonly<Record<string, FactDisposition>>)) {
      if (d.kind === 'elsewhere') out.set(`${prefix}${key}` as FactStamp, d.home)
    }
  }
  return out
}
