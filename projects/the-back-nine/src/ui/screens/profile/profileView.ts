/**
 * src/ui/screens/profile/profileView.ts: Profile → Net Worth, Goals, Income, Savings, Expenses and Family, their pure
 * composer (Act 6 · RC13a, RC13b; plan docs/plans/6-rightcapital-ui-plan.md, RC13; ref 2.4, 2.5). The cards per draft,
 * each with the drawer it opens; Net Worth's master-detail. Decides every word and every card; the pages draw and decide
 * nothing.
 *
 * THE CARDS keep B9's input order, so a later card never asks before what its question reads (the walk's own order,
 * `intakeStepIds`): a person's birth year and work before their pay, pay before Social Security, Social Security before
 * the other income. Retired vs working: Salary and the investment-income-while-working card show only for a person still
 * working (`workStatus`, the date route's own predicate per person); a retired person's card shows the age they stopped.
 * Every figure is one the household entered (a fact, so no "~"). No card has a Notes link: his notes are one page (`Notes.tsx`).
 *
 * READ-ONLY (plan 4.0): a view-only tab's view carries no Add menu, and its drawers open with no Save or Delete
 * (`readOnly` on the view, which the drawers read).
 */
import { linkedSaleIndex } from '@intake/saleCosts'
import type { AccountKind, DepositStep, EnteredAccount, IncomeStream, IncomeType, LongTermCareKind, OneTimeInflow, OneTimeInflowKind, PreMedicareCoverKind, PurchaseRecord, RetirementState, TickerClassification } from '@shared/model'
import { budgetGoverns, repeatsOnAtYearZero } from '@budget/budgetModel'
import { medicalOwed } from '@budget/budgetToSpending'
import { startedWords } from '@intake/workingCostStarted'
import { firstYearRepeatNote } from '@intake/budgetForm'
import { countedBalance, INCOME_TYPES } from '@shared/model'
import { contributionLimitsFor, type CatchUpAccountKind } from '@engine/constants/contributions'
import type { ScenarioDraft } from '@store/memoryModel'
import { formatMoney } from '@intake/moneyFormat'
import { accountKindWords, kindLabel } from '@intake/accountKinds'
import { accountMix, isSingleStock } from '@intake/householdMix'
import {
  firstYearCoverOf,
  showsCoverBeforeMedicare,
  anyRetiredPre65WhileAnotherWorks,
  cobraIsOver,
  blendOf,
  carriesWorkingYearCost,
  chargesMedicareOnceAnswered,
  hasOtherCover,
  isDateRoute,
  medicareExtrasView,
  nobodyOnMarketplace,
  ownCoverPerson,
  ownMarketplaceCover,
  resolveMedicareExtrasMonthly,
  workingYearLeftOverShownState,
  workingYearLedgerForRun,
} from '@intake/intakeMap'
import { anyUnder60, bothWork, expensesFromFirstStop, laterJobMissing, laterStopFor, laterStopSaved, stopAgeMissing, typedStopsFor, workingPeople } from '@intake/laterStop'
import { careHomeSaleOf, careStopsLiving, hasCareCost, planCountsCare } from '@intake/longTermCare'
import { mixPathPassed } from '@intake/mixPath'
import { cardPrices, carriedCover, carriedPrices, coverKindOf, coverPriced, marketplaceFigures, otherCoverPrice, overdueMarketplaceYear, type B9Prices } from '@intake/marketplaceFigures'
import { budgetTierSplitAtZero, governedSpendNotes, intakeStepIds } from '@intake/steps'
import { workingCostValueLine } from '@intake/assumptionLines'
import { workingYearCostStaleNote, workingYearLeftOverWaitingWords } from '@intake/workingYearLeftOver'
import { workingYearCostFigure, workingYearCostStaleness } from '@intake/workingYearQuote'
import { leftOverWordsState, type LeftOverShownState } from '@intake/workingYearLeftOverState'
import { laterLines } from '@intake/workingYearLines'
import { showsAsZero } from '@intake/sanity'
import { owesDeductedAnswer } from '@intake/accountForm'
import { isPretaxAtWork, rothCatchUpOf, type RothCatchUp } from '@intake/rothCatchUp'
import { laterRow, ledgerUnknownLines } from '@intake/workingYearLedgerRows'
import { formatPercent } from '@intake/moneyFormat'
import { leftOverLineKey } from '../../assumptionRegistry'
import { incomeTypeLabel, survivorNoteFor } from '@intake/otherIncome'
import { contributionCeilingFor, depositCeilingOf, depositLimitIn, isEmployerPlanKind, takesDeposits } from '@intake/sanity'
import { findBlendRow } from '@engine/reference/tickerBlend'
import type { CopyKey } from '../../copy'
import { copy, slots } from '../../copy'
import { currentEpochDay } from '../../scenarioFromDraft'
import { planRuleName } from '../../spendingStyleName'
import { forOneCards } from './passedNotes'
import { costHeldAgainst, lateIn, livingIn, placeOf, runsOn, speaksToOne, spoken } from './forOne'
import { tablePerson } from '../../workbench/tableRun'
import { accountName } from '../investment/investmentView'
import type { AccountFacet } from './drawers/accountFields'
import { homeStopgap } from '../../homeStopgap'
import { formatEpochDay } from './drawers/balancesFields'
import { oneTimeBalancesNow, oneTimeCardFlagWords, oneTimeCardRows } from './drawers/oneTimeFields'
import { holdsIra } from './drawers/taxDeductionsFields'
import type { LoanMonth } from '@intake/loanSchedule'
import { lossFromAnotherYear } from '@intake/lossCarryover'
import { countedDeductions, waitsForExpenses } from '@intake/taxDeductions'
import { changeNeverHappens, laterJobNotes, laterJobPayNote, stopWords } from './stopWords'
import { loanEndedBefore, loanEndWords, loanOwedNow, loanOwnerWords, monthYearWords, wallMonth } from './drawers/loanFields'
import { heirName, shareWords } from './drawers/heirsFields'
import { lifeCardNotes } from './drawers/lifeInsuranceFields'
import { purchaseNotCharged, purchaseWords } from './drawers/purchaseFields'
import { oneTimeSaveYear, type BalancesYear } from '../../resultSave'

export type ProfileScreenId =
  | 'profile-net-worth'
  | 'profile-goals'
  | 'profile-income'
  | 'profile-savings'
  | 'profile-expenses'
  | 'profile-family'
  | 'profile-blueprint'
  | 'profile-notes'

/** What a card or an Add menu item opens. */
export type DrawerTarget =
  | { readonly kind: 'person'; readonly index: 0 | 1 }
  | { readonly kind: 'state' }
  | { readonly kind: 'salary'; readonly index: 0 | 1 }
  | { readonly kind: 'social-security'; readonly index: 0 | 1 }
  | { readonly kind: 'work-invest'; readonly index: 0 | 1 }
  | { readonly kind: 'income'; readonly index: number }
  | { readonly kind: 'new-income'; readonly type: IncomeType }
  /** An inheritance or gift (gap 5's U4), by its place in the one-time list; a new one from Add income. */
  | { readonly kind: 'one-time'; readonly index: number }
  | { readonly kind: 'new-one-time' }
  /** A home sale (gap 5's U11), by its place in the same list; a new one from Add income. Its own drawer: the gift
   *  drawer would rebuild it as a tax-free gift (`oneTimeTargetOf` routes each item by its kind). */
  | { readonly kind: 'home-sale'; readonly index: number }
  | { readonly kind: 'new-home-sale' }
  /** A loan on Net Worth (gap 4's U7), by its stable id, never its place in the list (insight 201: a door read from one
   *  copy of the list opens nothing when its loan is gone, `DrawerFor`); a new one from Add account's Loan. */
  | { readonly kind: 'loan'; readonly id: string }
  | { readonly kind: 'new-loan' }
  /** What a home the plan does not sell is worth (net worth over time): one figure, so one drawer adds and edits it. */
  | { readonly kind: 'home-kept' }
  /** A purchase on Goals (the spending-by-year build), by its stable id, on the loan's terms; a new one from Goals' Add. */
  | { readonly kind: 'purchase'; readonly id: string }
  | { readonly kind: 'new-purchase' }
  /** An account, on the facet its page shows. A door from outside Profile (the yearly yield build's estimate line, KTD11)
   *  may name the account's stable id, which wins over the index in the live list (the readout read a committed draft; an
   *  account gone opens no drawer, `drawerHost.ts`'s `liveDoor`), and the section it opens at (`yield-form`: focus lands
   *  on the 1099 form's heading). */
  | {
      readonly kind: 'account'
      readonly index: number
      readonly facet: Exclude<AccountFacet, 'all'>
      readonly accountId?: string
      readonly section?: 'yield-form'
    }
  /** A new account; `ownerIndex` names its first owner (the first-run stepper's pre-made card for a working person). `bank`:
   *  a bank account (his sit-down's note 13), which is a brokerage account holding only cash, so the drawer opens on that.
   *  `onSavings`: added on Savings, so the drawer asks only what goes in and the balance waits for Net Worth (note 27). */
  | { readonly kind: 'new-account'; readonly accountKind: AccountKind; readonly ownerIndex?: 0 | 1; readonly bank?: true; readonly onSavings?: true }
  /** Every account's balance on one list ("Fresh balances", 2026-12-23): Net Worth's button, the line beside an answer that
   *  uses old balances, and the re-entry gate's Update. */
  | { readonly kind: 'balances' }
  /** What one calendar month cost ('2026-11'), from Dashboard → Past Spending. No run reads it. */
  | { readonly kind: 'past-month'; readonly month: string }
  /** Expenses (RC13b): the spending figure or the budget worksheet, with the survivor's share. */
  | { readonly kind: 'living'; readonly section?: 'medical' }
  /** The pay check's W, with the money picture and the left-over question inside (a working household's); `costOnly`, the
   *  W question alone (the first-run stepper's Expenses card: the picture comes last, from Goals); `pictureOnly`, the
   *  picture and the left-over question without W's (Goals' card, his sit-down's note 21: it reopened a question he had
   *  just answered, under another name). */
  | { readonly kind: 'working-cost'; readonly costOnly?: boolean; readonly pictureOnly?: boolean }
  /** Goals (RC13b): the marketplace quote and who covers a retired member while the other works; Medicare. */
  | { readonly kind: 'health' }
  | { readonly kind: 'medicare'; readonly section?: 'income' }
  /** The separate-stops build's U4: who keeps working after the first stop (Income), and the 59½ rule (Goals). */
  | { readonly kind: 'later-stop' }
  | { readonly kind: 'retirement-hold' }
  | { readonly kind: 'retired-income' }
  /** Build 1: each person's long-term care cost (Goals). */
  | { readonly kind: 'long-term-care' }
  /** A life insurance policy on either of them (Goals). */
  | { readonly kind: 'life-insurance' }
  /** The shifting mix build: the mix the savings move to (Goals; Investment → Allocation Path opens it too). */
  | { readonly kind: 'mix-path' }
  /** Lane tax-b5: what lowers the household's federal tax (Income). Today, a loss carried over from past years. */
  | { readonly kind: 'tax-deductions' }
  /** Who gets what is left when the last of them passes (Family; Estate → Flowchart opens it too). */
  | { readonly kind: 'heirs' }
  /** His own growth and inflation: Settings → Return assumptions opens it, and no Profile page has a card for it. */
  | { readonly kind: 'own-rates'; readonly section?: 'costs' }

/** Which drawing a card's band carries (the page maps each to its line icon). */
export type CardIcon =
  | 'person'
  | 'state'
  | 'salary'
  | 'social-security'
  | 'work-invest'
  | 'savings'
  | 'hsa'
  | IncomeType
  | 'living'
  | 'working-cost'
  | 'retirement'
  | 'health'
  | 'medicare'
  | 'money-picture'
  | 'purchase'
  | 'one-time'
  | 'home-sale'
  | 'loan'
  | 'mix-path'
  | 'tax-deductions'
  | 'life-insurance'
  | 'heirs'

export interface CardView {
  /** Stamped on the card (`data-profile-card`): focus comes back to it when its drawer closes. */
  readonly id: string
  readonly kind: string
  readonly icon: CardIcon | null
  readonly name: string
  /** `words`: the value is words of its own (or answers a question), so a page that prints the row on one line sets a colon between. */
  readonly rows: readonly { readonly label: string; readonly value: string; readonly words?: true }[]
  readonly note?: string
  readonly target: DrawerTarget
}

export type AddItem =
  | { readonly id: string; readonly label: string; readonly target: DrawerTarget }
  | { readonly id: string; readonly label: string; readonly items: readonly { readonly id: string; readonly label: string; readonly target: DrawerTarget }[] }

export interface AddMenuView {
  readonly label: string
  readonly items: readonly AddItem[]
}

export interface CardsPageView {
  readonly intro: string
  readonly cards: readonly CardView[]
  /** Absent on a read-only tab, and on a page with nothing to add. */
  readonly add: AddMenuView | null
  /** Lines under the cards (an empty page's words, the page's one stopgap). */
  readonly lines: readonly string[]
}

export interface NetWorthRowView {
  readonly id: string
  readonly name: string
  readonly meta: string
  /** The row's second grey line: an account's mix, a loan's last payment year. */
  readonly detail: string
  /** A fact the answer waits for that the line above doesn't say, on a line of its own. */
  readonly owed?: string
  /** Why B9 leaves this one out of the total: it went to someone else when one of the two passed. */
  readonly leftOut?: string
  /** The day an account's balance was entered, where it carries one. */
  readonly entered?: string
  readonly balance: string
  readonly target: DrawerTarget
}

/** The kinds of record Net Worth lists (RightCapital's master list): what B9 can hold. */
export type NetWorthCategoryId = 'investment' | 'home' | 'loans'

/** One kind's master row, its detail strip and its rows. */
export interface NetWorthCategoryView {
  readonly id: NetWorthCategoryId
  readonly label: string
  /** The master row's figure: the kind's total, a debt in parentheses. */
  readonly total: string
  /** The detail strip ("Accounts: $735,000", "Loans: ($300,000)"). */
  readonly header: string
  /** The rows list's accessible name. */
  readonly listLabel: string
  readonly rows: readonly NetWorthRowView[]
  readonly empty: string | null
}

export interface NetWorthView {
  readonly intro: string
  readonly bandLabel: string
  /** The invested accounts' total: never net of a loan (R9), and never a home's worth: Balance Sheet prints net worth. */
  readonly total: string
  readonly investment: NetWorthCategoryView
  readonly home: NetWorthCategoryView
  readonly loans: NetWorthCategoryView
  /** The kind selected when the page opens: Investment, unless there are no invested accounts and a loan exists. */
  readonly opensOn: NetWorthCategoryId
  /** A loan exists: the master list then shows on the phone too, so the two kinds can be switched there. */
  readonly hasLoans: boolean
  /** The same for a home's figure. */
  readonly hasHome: boolean
  readonly add: AddMenuView | null
  /** The balances drawer's button; null on a read-only tab and with no accounts. */
  readonly balances: { readonly label: string; readonly target: DrawerTarget } | null
  /** The accounts' one ask: what his funds and any adviser cost, while he has not said. Null on a read-only tab, with no accounts,
   *  and in setup, where its drawer is never offered. */
  readonly costsAsk: { readonly line: string; readonly link: string; readonly target: DrawerTarget } | null
  /** The balances as entered (in the aged year where one is given), then the stopgap line, word for word. */
  readonly notes: readonly string[]
}

// ── Shared words ─────────────────────────────────────────────────────────────────────────────────────────────────────

const dollars = (v: number): string => slots.workbenchFactDollars(formatMoney(Math.round(v)))
const person = (d: ScenarioDraft, i: number) => tablePerson(d, i, 0, 0)
const upper = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))
const working = (d: ScenarioDraft, i: number): boolean => d.people[i]?.workStatus === 'working'
const BOTH = [0, 1] as const

const STATE_LABEL: Readonly<Record<RetirementState, CopyKey>> = {
  NC: 'stateOptionNC',
  PA: 'stateOptionPA',
  FL: 'stateOptionFL',
  // The recognised-but-unpriced roster rides "somewhere else" until built (the picker offers no arm for them).
  SC: 'stateOptionElsewhere',
  GA: 'stateOptionElsewhere',
  DE: 'stateOptionElsewhere',
  elsewhere: 'stateOptionElsewhere',
}
export const stateLabel = (s: RetirementState): string => copy[STATE_LABEL[s]]

/** The place B9's marketplace prices are for: the county, or the state whose average they are. */
export const marketplacePlaceName = (state: RetirementState | undefined, b9: B9Prices): string =>
  b9.county !== null ? slots.healthPricesCounty(b9.county) : state === undefined ? '' : stateLabel(state)

/** B9's tax treatments, as the Investment pages name them: the four, and the inherited IRA's own (U13, outside them). */
export type Treatment = 'pretax' | 'roth' | 'taxable' | 'hsa' | 'inherited'

/** Each account kind's treatment. Exhaustive, so a new kind fails to compile here until its treatment is decided (the
 *  Act 5 plan's KTD20, insight 147; the if-chain this replaced filed any unnamed kind as "Pre-tax"). Its own table, not
 *  the engine's `KIND_TO_BUCKET`: gap 3's inherited IRA sits outside the engine's four buckets (KTD22). */
const KIND_TREATMENT: Readonly<Record<AccountKind, Treatment>> = {
  '401k': 'pretax',
  '403b': 'pretax',
  'traditional-ira': 'pretax',
  'roth-401k': 'roth',
  'roth-ira': 'roth',
  brokerage: 'taxable',
  hsa: 'hsa',
  'inherited-ira': 'inherited',
}

const TREATMENT_WORDS: Readonly<Record<Treatment, string>> = {
  pretax: copy.investBucketPretax,
  roth: copy.investBucketRoth,
  taxable: copy.investBucketTaxable,
  hsa: copy.investBucketHsa,
  inherited: copy.kindInheritedIra,
}

/** An account kind's tax treatment, by id (Blueprint keys its legend on it). */
export const treatmentIdOf = (kind: AccountKind): Treatment => KIND_TREATMENT[kind]

/** An account kind's tax treatment, in the Investment pages' words. */
export function treatmentOf(kind: AccountKind): string {
  return TREATMENT_WORDS[KIND_TREATMENT[kind]]
}

/** An account's card name: its owner and kind ("Alex’s 401(k)"), the Investment pages' own naming. */
export const accountCardName = (d: ScenarioDraft, a: EnteredAccount): string => upper(accountName(d, a))

// ── Family ───────────────────────────────────────────────────────────────────────────────────────────────────────────

function workValue(d: ScenarioDraft, i: number): string {
  const p = d.people[i]!
  if (p.workStatus === 'working') return copy.workStatusWorking
  if (p.workStatus === 'retired') return p.retirementAge === undefined ? copy.workStatusRetired : slots.profileStoppedAt(p.retirementAge)
  return copy.profileNotAnswered
}

/** "1960 (age 66)", or with the month in "June 1960 (66 in 2026)": the age is the one reached that year. */
function bornValue(p: Pick<ScenarioDraft['people'][number], 'birthYear' | 'birthMonth'> & { readonly currentAge?: number | undefined }): string {
  if (p.birthYear === undefined) return copy.profileNotAnswered
  if (p.birthMonth === undefined) return slots.profileBornIn(p.birthYear, p.currentAge)
  return slots.profileBornInMonth(monthYearWords(p.birthYear, p.birthMonth), p.currentAge, p.birthYear + (p.currentAge ?? 0))
}

/** Family's card for the heirs. Blank is never owed: no run reads the list. */
function heirsCard(d: ScenarioDraft): CardView {
  const heirs = d.heirs ?? []
  return {
    id: 'heirs',
    kind: copy.heirsKind,
    icon: 'heirs',
    name: copy.heirsTitle,
    rows: heirs.map((h, i) => ({ label: heirName(h, i), value: shareWords(h, heirs.length) })),
    ...(heirs.length === 0 ? { note: copy.heirsCardBlank } : {}),
    target: { kind: 'heirs' },
  }
}

export function familyView(d: ScenarioDraft): CardsPageView {
  const cards: CardView[] = BOTH.map((i) => {
    const p = d.people[i]!
    return {
      id: `person-${i}`,
      // With one of them passed, the card's kind says which one is left, first or second.
      kind: d.passed === undefined ? (i === 0 ? copy.profileKindClient : copy.profileKindCoClient) : i === d.passed.personIndex ? slots.passedIn(d.passed.year) : copy.profileKindClient,
      icon: 'person',
      name: person(d, i).label,
      rows: [
        // Someone who has passed has a birth date and no age.
        { label: copy.profileRowBorn, value: bornValue(d.passed?.personIndex === i ? { ...p, currentAge: undefined } : p) },
        { label: copy.sexLegend, value: p.sex === undefined ? copy.profileNotAnswered : p.sex === 'male' ? copy.sexMale : copy.sexFemale },
        ...(d.passed?.personIndex === i ? [] : [{ label: copy.profileRowWork, value: workValue(d, i) }]),
      ],
      target: { kind: 'person', index: i },
    }
  })
  const state = d.retirementState
  cards.push({
    id: 'state',
    kind: copy.profileKindHomeState,
    icon: 'state',
    name: copy.profileHomeStateName,
    rows: [],
    note: state === undefined ? copy.profileStateUnanswered : stateLabel(state),
    target: { kind: 'state' },
  })
  cards.push(heirsCard(d))
  return { intro: d.passed === undefined ? copy.profileFamilyIntro : copy.profileFamilyIntroOne, cards, add: null, lines: [] }
}

// ── Income ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const INCOME_NOUN: Readonly<Record<IncomeType, CopyKey>> = {
  pension: 'incomeTypePension',
  rental: 'incomeTypeRental',
  alimony: 'incomeTypeAlimony',
  annuity: 'incomeTypeAnnuity',
  other: 'incomeTypeOther',
}

/** An income stream's card name: what the household calls it, else its owner and kind ("Sam’s pension"). */
export const incomeCardName = (d: ScenarioDraft, s: IncomeStream): string =>
  s.name ??
  slots.workbenchFactOwned(person(d, s.ownerIndex).possessive, copy[INCOME_NOUN[s.type]].toLowerCase())

/** The words for an income past its last paying age, or null. `currentAge` is the age reached in the plan's first year, so an end one
 *  year back can still be that person's age today: there the line says its last age and the year from which B9 counts none, never that it ended. */
export const endedWords = (s: Pick<IncomeStream, 'endAge'>, age: number, planYear: number): string | null =>
  s.endAge === undefined || s.endAge >= age ? null : s.endAge === age - 1 ? slots.profileEndedBefore(s.endAge, planYear) : slots.profileEndedAt(s.endAge)

/** When a stream pays, with its end (milestone 3's review, X8: the deleted facts page printed both): "Now, through age 70",
 *  "From age 66, for life", or that it is over once the owner is past its last paying age (never "Now" past the end).
 *  "It pays now" is stored as the age reached in the plan's first year, the same as a start at that year's birthday. The two can't be
 *  told apart, so such a stream says the year, which is true of both. */
function paysValue(d: ScenarioDraft, s: IncomeStream): string {
  const age = d.people[s.ownerIndex]?.currentAge
  const ended = age === undefined ? null : endedWords(s, age, d.startCalendarYear)
  if (ended !== null) return ended
  if (age !== undefined && s.startAge === age) return slots.profilePaysThisYear(d.startCalendarYear, s.endAge === age, s.endAge)
  return slots.profilePaysSpan(age !== undefined && s.startAge <= age ? null : s.startAge, s.endAge)
}

/** How a stream keeps up with inflation (the deleted facts page's "Against inflation" row). */
function raiseValue(s: IncomeStream): string {
  if (s.colaMode === 'real-flat') return copy.incomeColaReal
  if (s.colaMode === 'nominal-flat') return copy.incomeColaNominal
  return s.colaPct === undefined ? copy.profileNotAnswered : slots.profileRises(formatPercent(s.colaPct))
}

/** Income's Add menu: the other-income kinds, then an inheritance or gift (gap 5's U4) and a home sale (U11; R1).
 *  Blueprint's Income group offers the same entries. */
export const incomeAddItems = (): readonly { readonly id: string; readonly label: string; readonly target: DrawerTarget }[] => [
  ...INCOME_TYPES.map((type) => ({ id: type, label: incomeTypeLabel(type), target: { kind: 'new-income', type } as const })),
  { id: 'one-time', label: copy.oneTimeKind, target: { kind: 'new-one-time' } },
  { id: 'home-sale', label: copy.homeSaleKind, target: { kind: 'new-home-sale' } },
]

/** A one-time item's card look and its drawer, by its kind (exhaustive, insight 147): every host that opens an item (its
 *  Income card, its Blueprint tiles) routes through here, so a home sale can never open the gift drawer. */
const ONE_TIME_CARD: Readonly<Record<OneTimeInflowKind, { readonly kind: string; readonly icon: CardIcon; readonly target: (index: number) => DrawerTarget }>> = {
  gift: { kind: copy.oneTimeKind, icon: 'one-time', target: (index) => ({ kind: 'one-time', index }) },
  homeSale: { kind: copy.homeSaleKind, icon: 'home-sale', target: (index) => ({ kind: 'home-sale', index }) },
}
export const oneTimeTargetOf = (item: OneTimeInflow, index: number): DrawerTarget => ONE_TIME_CARD[item.kind].target(index)
export const oneTimeKindWord = (item: OneTimeInflow): string => ONE_TIME_CARD[item.kind].kind

/** Income's Tax deductions card (lane tax-b5), there on every plan: blank, nothing is owed. A figure typed for another year
 *  than the plan's first keeps its own year on the row, and the note says B9 leaves it out; so does a property tax or giving
 *  figure not yet said to be in their expenses. */
function taxDeductionsCard(d: ScenarioDraft): CardView {
  const loss = d.lossCarryover
  const said = d.taxDeductions
  const counted = countedDeductions(runsOn(d))
  const yearly = (amount: number | undefined): string => (amount === undefined ? copy.taxDeductionsNone : slots.taxDeductionsRowYearly(dollars(amount)))
  const noIra = counted.fromIra && !holdsIra(runsOn(d))
  const waiting = [waitsForExpenses(said?.propertyTax), waitsForExpenses(said?.giving)]
  const notes = [
    ...(lossFromAnotherYear(d) ? [slots.taxDeductionsLossOldCard(loss!.year, d.startCalendarYear)] : []),
    ...(waiting.includes(true) ? [slots.taxDeductionsWaiting(waiting[0] && waiting[1] ? 'both' : waiting[0] ? 'property tax' : 'giving')] : []),
    ...(noIra ? [copy.taxDeductionsFromIraNone] : []),
  ]
  return {
    id: 'tax-deductions',
    kind: copy.taxDeductionsKind,
    icon: 'tax-deductions',
    name: copy.taxDeductionsName,
    rows: [
      { label: slots.taxDeductionsLoss(loss?.year ?? d.startCalendarYear), value: loss === undefined ? copy.taxDeductionsNone : dollars(loss.amount) },
      { label: copy.taxDeductionsRowPropertyTax, value: yearly(said?.propertyTax?.amount) },
      { label: copy.taxDeductionsRowGiving, value: yearly(said?.giving?.amount) },
      // The rest show once they count: blank, they would add three rows of nothing to every plan.
      ...(counted.homeLoans.length > 0 ? [{ label: copy.taxDeductionsRowLoans, value: counted.homeLoans.map((l) => l.name).join(', ') }] : []),
      ...(counted.medical ? [{ label: copy.taxDeductionsRowMedical, value: counted.care ? copy.taxDeductionsCountedCare : copy.taxDeductionsCounted }] : []),
      ...(counted.fromIra && !noIra ? [{ label: copy.taxDeductionsRowFromIra, value: copy.profileYes }] : []),
    ],
    ...(notes.length > 0 ? { note: notes.join(' ') } : {}),
    target: { kind: 'tax-deductions' },
  }
}

/** The Social Security record of the one who passed: what the survivor benefit rests on, and what the mark said of it. */
function lateSocialSecurityCard(d: ScenarioDraft, late: 0 | 1): CardView {
  const p = d.people[late]!
  const passed = d.passed!
  const said = passed.startedAge ?? p.socialSecurityClaimAge
  const reached = p.birthYear === undefined ? undefined : passed.year - p.birthYear
  // An age another card has broken since is not the one the run takes (`recordOf`): the card shows the run's.
  const startedAt = said !== undefined && reached !== undefined && said <= reached ? said : runsOn(d).forOne?.record?.startedAge
  // The run pays it from the year after the passing at the earliest (`lateSpouse.ts`).
  const start = passed.survivorStartAge
  const born = d.people[late === 0 ? 1 : 0]?.birthYear
  return {
    id: `ss-${late}`,
    kind: copy.profileKindSocialSecurity,
    icon: 'social-security',
    name: slots.profileSocialSecurityOf(person(d, late).possessive),
    rows: [
      { label: copy.profileRowMonthlyAtFra, value: p.pia === undefined ? copy.profileNotAnswered : dollars(p.pia / 12) },
      { label: copy.ssLateRowStarted, value: !passed.started ? copy.profileNo : startedAt === undefined ? copy.profileYes : slots.ssLateStartedAt(startedAt) },
      { label: copy.ssLateRowSurvivor, value: start === undefined ? copy.ssLateEarliest : born === undefined ? slots.ssLateAtAge(start) : born + start <= passed.year ? slots.ssLateInYear(passed.year + 1) : slots.profileStartsAt(start, born + start) },
      ...(d.socialSecurityCutPct !== undefined ? [{ label: copy.ssCutRow, value: slots.ssCutValue(d.socialSecurityCutPct) }] : []),
    ],
    note: copy.ssLateNote,
    target: { kind: 'social-security', index: late },
  }
}

/** One dated change on a card: "From 2030", and what it is. */
export interface ChangeRow {
  readonly label: string
  readonly value: string
}

/** A person's changes of pay as rows under today's: "From 2028", "$60,000". */
export const payChangeRows = (d: ScenarioDraft, i: number): readonly ChangeRow[] => (d.people[i]?.paySteps ?? []).map((s) => ({ label: slots.profileDepositFrom(s.fromYear), value: orNever(dollars(s.payReal), changeNeverHappens(d, i, s.fromYear)) }))
/** A change's figure, and that the run never reaches it where the stop they entered comes first. */
const orNever = (value: string, never: string | null): string => (never === null ? value : `${value}. ${never}`)

/** `balances`: the year the balances on screen were entered and whether that is now (`balancesYearFor`; absent before any
 *  save: the draft's own reading, `oneTimeSaveYear`), for R15's note on an inheritance or gift's card. */
export function incomeView(typed: ScenarioDraft, readOnly: boolean, balances?: BalancesYear): CardsPageView {
  const d = spoken(typed)
  const run = runsOn(d)
  const late = lateIn(d)
  const lateWho = late === null ? null : person(d, late)
  const cards: CardView[] = []
  for (const i of BOTH) {
    if (!working(d, i)) continue
    const pay = d.people[i]!.earnedIncomeReal
    const laterPay = laterJobPayNote(d, i)
    cards.push({
      id: `salary-${i}`,
      kind: copy.profileKindSalary,
      icon: 'salary',
      name: slots.profileSalaryOf(person(d, i).possessive),
      rows: [{ label: copy.profileRowYearlyPay, value: pay === undefined ? copy.profileNotAnswered : dollars(pay) }, ...payChangeRows(d, i)],
      ...(laterPay !== null ? { note: laterPay } : {}),
      target: { kind: 'salary', index: i },
    })
  }
  if (workingPeople(d).length > 0) cards.push(retirementAgeCard(d))
  for (const i of BOTH) {
    if (i === late) {
      cards.push(lateSocialSecurityCard(d, i))
      continue
    }
    const p = d.people[i]!
    const claimYear = p.birthYear !== undefined && p.socialSecurityClaimAge !== undefined ? p.birthYear + p.socialSecurityClaimAge : undefined
    // In the year it starts, "At 67, in 2027" says it all: each January it has not started yet.
    const started = p.currentAge !== undefined && p.socialSecurityClaimAge !== undefined && p.currentAge > p.socialSecurityClaimAge
    cards.push({
      id: `ss-${i}`,
      kind: copy.profileKindSocialSecurity,
      icon: 'social-security',
      name: slots.profileSocialSecurityOf(person(d, i).possessive),
      rows: [
        { label: copy.profileRowMonthlyAtFra, value: p.pia === undefined ? copy.profileNotAnswered : dollars(p.pia / 12) },
        { label: copy.profileRowStarts, value: claimYear === undefined || p.socialSecurityClaimAge === undefined ? copy.profileNotAnswered : slots.profileStartsAt(p.socialSecurityClaimAge, claimYear) },
        // Worked out from the start age, and no box asks it: drawn only when it has started, never "Not answered yet".
        ...(started ? [{ label: copy.profileRowClaiming, value: copy.profileYes }] : []),
        // The figure above stays as entered; the household's own cut to both people's benefits is its own row, only while on.
        ...(d.socialSecurityCutPct !== undefined ? [{ label: copy.ssCutRow, value: slots.ssCutValue(d.socialSecurityCutPct) }] : []),
      ],
      target: { kind: 'social-security', index: i },
    })
  }
  for (const i of BOTH) {
    if (!working(d, i)) continue
    const v = d.health.workingYearInvestmentByPerson?.[i]
    // The late one's money outside these accounts is the one left's now, and the run counts what it pays (`planForOne`).
    const lates = late === null || v === undefined ? 0 : (run.health.workingYearInvestmentByPerson?.[0] ?? v) - v
    cards.push({
      id: `invest-${i}`,
      kind: copy.profileKindWorkInvest,
      icon: 'work-invest',
      name: slots.profileWorkInvestOf(person(d, i).possessive),
      rows: [{ label: copy.profileRowWhileWorking, value: v === undefined ? copy.profileNotAnswered : dollars(v) }],
      ...(lates > 0 ? { note: slots.workInvestLate(dollars(lates), lateWho!.mid) } : {}),
      target: { kind: 'work-invest', index: i },
    })
  }
  d.incomeStreams.forEach((s, index) => {
    // A stream of the one who passed pays at the ages of the one left (`incomeForOne`), or has ended.
    const goesOn = late === null ? s : run.incomeStreams[placeOf(d, 'incomeFrom', index)]
    cards.push({
      id: `income-${index}`,
      kind: incomeTypeLabel(s.type),
      icon: s.type,
      name: incomeCardName(d, s),
      rows: [
        { label: copy.profileRowEachYear, value: dollars(s.annualRealToday) },
        ...(goesOn === undefined ? [] : [{ label: copy.profileRowPays, value: paysValue(late === null ? d : run, goesOn) }]),
        { label: copy.profileRowAgainstInflation, value: raiseValue(s) },
      ],
      // The widow's number in plain words, never a raw survivor share (R40): what the other keeps if the owner dies.
      // The walk's other-income list printed it under each stream; Act 6 · RC14 deleted that list and gave it this home.
      ...(lateWho === null ? { note: survivorNoteFor(d, s) } : s.ownerIndex !== late ? {} : { note: goesOn === undefined ? slots.incomeLateEnded(lateWho.mid) : slots.incomeLateKept(lateWho.possessive, s.survivorPct, dollars(goesOn.annualRealToday)) }),
      target: { kind: 'income', index },
    })
  })
  // Gap 5's U4 and U11: each inheritance or gift and each home sale, after the ongoing income, by its kind; R15's flag as
  // its note (R1, R15).
  const balancesYear = oneTimeSaveYear(d, balances)
  const balancesNow = oneTimeBalancesNow(balances)
  ;(d.oneTimeInflows ?? []).forEach((item, index) => {
    const flag = oneTimeCardFlagWords(d, item, balancesYear, balancesNow)
    const look = ONE_TIME_CARD[item.kind]
    const gone = placeOf(d, 'oneTimeFrom', index) < 0
    cards.push({
      id: `one-time-${index}`,
      kind: look.kind,
      icon: look.icon,
      name: item.name,
      rows: oneTimeCardRows(run, item),
      ...(gone ? { note: slots.leftElsewhere(lateWho!.mid) } : flag !== null ? { note: flag } : {}),
      target: look.target(index),
    })
  })
  const left = d.retiredIncomeLeft
  cards.push({
    id: 'retired-income',
    kind: incomeTypeLabel('other'),
    icon: 'other',
    name: copy.retiredIncomeName,
    rows: [{ label: late === null ? copy.retiredIncomeRow : copy.retiredIncomeRowOne, value: left === undefined ? copy.retiredIncomeNotAnswered : left === 'saved' ? copy.retiredIncomeSaved : copy.retiredIncomeSpent }],
    target: { kind: 'retired-income' },
  })
  cards.push(taxDeductionsCard(d))
  const add: AddMenuView | null = readOnly ? null : { label: copy.profileAddIncome, items: incomeAddItems() }
  const anyOneTime = (d.oneTimeInflows?.length ?? 0) > 0
  return {
    intro: copy.profileIncomeIntro,
    cards: forOneCards(d, cards),
    add,
    lines: [
      // Door words only where the Add menu is drawn (milestone 3's review, X12).
      // With an inheritance or gift's card on the page, "no other income" would be false: the line names ongoing income.
      ...(d.incomeStreams.length === 0
        ? [
            anyOneTime
              ? readOnly
                ? copy.profileIncomeOngoingNoneReadOnly
                : copy.profileIncomeOngoingNone
              : readOnly
                ? copy.profileIncomeOtherNoneReadOnly
                : copy.profileIncomeOtherNone,
          ]
        : []),
    ],
  }
}

// ── Savings ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The page an Add menu sits on: Net Worth holds every account; Savings holds the deposits, so it offers only a kind
 *  that takes them (the Act 5 plan's KTD20: the one hand list, split per page). */
export type AccountAddPage = 'net-worth' | 'savings'

/** The account kinds in RightCapital's Add-menu shape over B9's four tax treatments: Pre-tax and Roth open their kinds,
 *  a brokerage account and an HSA are one kind each, and a bank account is a brokerage under its own name (his sit-down's note 13:
 *  nothing said where a checking or savings account goes). A hand list: `profileView.test.ts` pins each page's kinds, so a new kind reds there
 *  rather than compiling through. A group left with no kind on a page is dropped from it. */
function accountAddItems(page: AccountAddPage): readonly AddItem[] {
  const offered = (k: AccountKind): boolean => page === 'net-worth' || takesDeposits(k)
  // An account added on Savings opens on what goes in; its balance is asked on Net Worth (his sit-down's note 27).
  const where = page === 'savings' ? ({ onSavings: true } as const) : {}
  const leaf = (k: AccountKind) => ({ id: k, label: kindLabel(k), target: { kind: 'new-account', accountKind: k, ...where } as const })
  const group = (id: string, label: string, kinds: readonly AccountKind[]): AddItem[] => {
    const items = kinds.filter(offered).map(leaf)
    return items.length === 0 ? [] : [{ id, label, items }]
  }
  const single = (k: AccountKind, label: string): AddItem[] =>
    offered(k) ? [{ id: k, label, target: { kind: 'new-account', accountKind: k, ...where } }] : []
  return [
    ...group('pretax', copy.investBucketPretax, ['401k', '403b', 'traditional-ira']),
    ...group('roth', copy.investBucketRoth, ['roth-401k', 'roth-ira']),
    ...single('brokerage', copy.kindBrokerage),
    { id: 'bank', label: copy.bankAccountAdd, target: { kind: 'new-account', accountKind: 'brokerage', bank: true, ...where } },
    ...single('hsa', copy.investBucketHsa),
    // Net Worth only: an inherited IRA takes no deposits, so Savings never offers it (U13; `offered`).
    ...single('inherited-ira', copy.investBucketInherited),
    // Net Worth only: a home the plan does not sell. Answered already, the entry opens the same figure.
    ...(page === 'net-worth' ? [{ id: 'home', label: copy.homeKeptKind, target: { kind: 'home-kept' } as const }] : []),
    // Net Worth only: a mortgage or other loan (gap 4's U7), where RightCapital's Add Account offers Loan.
    ...(page === 'net-worth' ? [{ id: 'loan', label: copy.loanKind, target: { kind: 'new-loan' } as const }] : []),
  ]
}

/** The legal limit on one account's deposits in the plan's first year (its owner's age; shared across that person's accounts of one
 *  kind), or null for an uncapped kind or an owner whose age is unknown; 0 for a kind that takes no deposits. */
export function depositLimit(d: ScenarioDraft, a: Pick<EnteredAccount, 'kind' | 'ownerIndex'>): number | null {
  const age = d.people[a.ownerIndex]?.currentAge
  if (age === undefined || !Number.isInteger(age) || age < 0 || age > 120) return null
  return contributionCeilingFor(a.kind, age, d.startCalendarYear)
}

/** The words for each deposit-ceiling family a limit is shared across. */
const LIMIT_FAMILY: Readonly<Record<CatchUpAccountKind, () => string>> = {
  employerPlan: slots.profileLimitFamilyPlan,
  ira: slots.profileLimitFamilyIra,
  hsa: slots.profileLimitFamilyHsa,
}

/** The lines a deposit drawer prints about the legal limits (computed from the one ceiling table, never typed). Each of
 *  the table's answers is named: uncapped, takes no deposits, or a family's shared limit (KTD20; the literals this
 *  replaced read any kind they did not name as an IRA under the IRA limit). */
export function limitLines(d: ScenarioDraft, a: Pick<EnteredAccount, 'kind' | 'ownerIndex'>): readonly string[] {
  const ceiling = depositCeilingOf(a.kind)
  if (ceiling === null) return [slots.profileLimitNone()]
  if (ceiling === 'takes-no-deposits') return [copy.accountTakesNoDeposits]
  const limit = depositLimit(d, a)
  if (limit === null) return []
  const line = slots.profileLimitShared(person(d, a.ownerIndex).label, dollars(limit), LIMIT_FAMILY[ceiling](), contributionLimitsFor(d.startCalendarYear).year)
  // The table's HSA limit is the family plan's, asked nowhere, so the line says so (words-1's finding 9).
  if (ceiling === 'hsa') return [line, speaksToOne(d) ? copy.profileLimitHsaFamilyOne : copy.profileLimitHsaFamily]
  return a.kind === 'roth-ira' ? [line, copy.profileLimitRothIncome] : [line]
}

/** What the law makes Roth of a person's pre-tax deposits at work, with the drawer's deposit on screen in place of the saved one. Null
 *  where nothing must be, and under an account that takes none of those deposits. Its `steps` speak of the person's other accounts:
 *  the drawer holds this one's dated changes. */
export function rothCatchUpTyped(d: ScenarioDraft, index: number | 'new', a: { readonly kind: AccountKind | undefined; readonly ownerIndex: number; readonly annualContribution: number | undefined }): RothCatchUp | null {
  if (a.kind === undefined || !isPretaxAtWork(a.kind) || (a.annualContribution ?? 0) <= 0) return null
  const { annualContribution: _saved, depositSteps: _steps, ...rest }: Partial<EnteredAccount> = index === 'new' ? {} : (d.enteredAccounts[index] ?? {})
  const typed: EnteredAccount = { ...rest, kind: a.kind, ownerIndex: a.ownerIndex, annualContribution: a.annualContribution! }
  const enteredAccounts = index === 'new' ? [...d.enteredAccounts, typed] : d.enteredAccounts.map((x, i) => (i === index ? typed : x))
  return rothCatchUpOf({ ...d, enteredAccounts }, a.ownerIndex)
}

/** What the drawer remembers of the part this deposit last owed: `landsAt` is the deposit its first step comes down to. */
export interface RothStepOne {
  readonly part: number
  readonly landsAt: number
  readonly holdsRoth: boolean
}

/** The drawer's line. `canStep`: the forms can take the steps now. `before`: the part this deposit last owed while the drawer was open.
 *  Only a deposit that then came down to where the first step puts it is told the second; any other cut is a cut. */
export function rothCatchUpWords(owed: RothCatchUp | null, before: RothStepOne | null, deposit: number | undefined, canStep: boolean): string | null {
  if (owed !== null) return slots.catchUpRothLine(dollars(owed.part), dollars(owed.payOver), owed.year, canStep && owed.steps ? { base: dollars(owed.base), holdsRoth: owed.holdsRoth } : null)
  // Within a dollar: a month's box holds the year's figure to a few cents.
  return !canStep || before === null || Math.abs((deposit ?? 0) - before.landsAt) >= 1 ? null : slots.catchUpRothNext(dollars(before.part), before.holdsRoth)
}

/** A Savings card's one note: what B9 assumes of a deposit still to be answered for, or the part that may have to be Roth. */
function depositNote(d: ScenarioDraft, a: EnteredAccount): string | null {
  if (owesDeductedAnswer(a, working(d, a.ownerIndex))) return copy.depositDeductedNote
  const owed = isPretaxAtWork(a.kind) && (a.annualContribution ?? 0) > 0 ? rothCatchUpOf(d, a.ownerIndex) : null
  return owed === null ? null : slots.catchUpRothNote(dollars(owed.part))
}

/** The same limit in a later year, at that year's age and in today's dollars, or null where there is none to say. */
export function laterLimitLine(d: ScenarioDraft, a: Pick<EnteredAccount, 'kind' | 'ownerIndex'>, year: number): string | null {
  const family = depositCeilingOf(a.kind)
  const limit = depositLimitIn(d, a, year)
  return family === null || family === 'takes-no-deposits' || limit === null ? null : slots.depositStepLimit(person(d, a.ownerIndex).label, dollars(limit), LIMIT_FAMILY[family](), year, d.startCalendarYear)
}

/** A Savings card's Limit row: "No limit" for an uncapped kind, else the limit this year, or not answered where the
 *  owner's age is unknown. Savings never draws a kind that takes no deposits. */
function limitRowValue(d: ScenarioDraft, a: EnteredAccount): string {
  if (depositCeilingOf(a.kind) === null) return copy.profileNoLimit
  const limit = depositLimit(d, a)
  return limit === null ? copy.profileNotAnswered : dollars(limit)
}

/** A dated deposit change on its card: the deposit, and the employer's figure beside it where there is one. */
const depositStepValue = (s: DepositStep): string => {
  const employer = s.employerMatchAnnual ?? s.hsaEmployerAnnual ?? 0
  return employer > 0 ? slots.profileDepositFromBoth(dollars(s.annualContribution), dollars(employer), s.hsaEmployerAnnual !== undefined) : dollars(s.annualContribution)
}

/** One row for each dated deposit change: the Savings card's, and the lines under its Blueprint tile. */
export const depositChangeRows = (d: ScenarioDraft, a: EnteredAccount): readonly ChangeRow[] =>
  (a.depositSteps ?? []).map((s) => ({ label: slots.profileDepositFrom(s.fromYear), value: orNever(depositStepValue(s), changeNeverHappens(d, a.ownerIndex, s.fromYear)) }))

export function savingsView(typed: ScenarioDraft, readOnly: boolean): CardsPageView {
  const d = spoken(typed)
  const living = livingIn(d)
  const anyWorking = living.some((i) => working(d, i))
  const cards: CardView[] = []
  d.enteredAccounts.forEach((a, index) => {
    // The deposits page: a working owner's accounts that take deposits (KTD20).
    if (!living.some((i) => i === a.ownerIndex) || !working(d, a.ownerIndex) || !takesDeposits(a.kind)) return
    const rows: { label: string; value: string }[] = [{ label: copy.accountContributionLabel, value: a.annualContribution === undefined ? copy.profileNone : dollars(a.annualContribution) }]
    if (isEmployerPlanKind(a.kind)) rows.push({ label: copy.accountMatchLabel, value: a.employerMatchAnnual === undefined ? copy.profileNone : dollars(a.employerMatchAnnual) })
    if (a.kind === 'hsa') rows.push({ label: copy.accountHsaEmployerLabel, value: a.hsaEmployerAnnual === undefined ? copy.profileNone : dollars(a.hsaEmployerAnnual) })
    rows.push(...depositChangeRows(d, a))
    rows.push({ label: slots.profileRowLimit(contributionLimitsFor(d.startCalendarYear).year), value: limitRowValue(d, a) })
    const note = depositNote(d, a)
    cards.push({
      id: `account-${index}`,
      kind: accountKindWords(a),
      icon: a.kind === 'hsa' ? 'hsa' : 'savings',
      name: accountCardName(d, a),
      rows,
      ...(note === null ? {} : { note }),
      target: { kind: 'account', index, facet: 'deposits' },
    })
  })
  // Door words ("Add one with Add account") only where the Add menu is drawn (milestone 3's review, X12).
  const noAccounts = readOnly ? copy.profileSavingsNoAccountsReadOnly : copy.profileSavingsNoAccounts
  // Nobody working: "neither of you is working" only where both said retired; an unanswered work status is still needed,
  // on Family, never read as stopped (milestone 3's review, round 2).
  const unanswered = living.filter((i) => d.people[i]?.workStatus === undefined)
  const lines = !anyWorking
    ? [unanswered.length === 0 ? (living.length === 1 ? copy.profileSavingsNoneWorkingOne : copy.profileSavingsNoneWorking) : slots.profileWorkUnanswered(unanswered.map((i) => person(d, i).possessive).join(' and '))]
    : cards.length === 0
      ? [noAccounts]
      : [copy.profileSavingsLimitsNote]
  return {
    intro: living.length === 1 ? (cards.length > 0 ? copy.profileSavingsIntroOne : copy.profileSavingsIntroNoCardsOne) : cards.length > 0 ? copy.profileSavingsIntro : copy.profileSavingsIntroNoCards,
    cards: forOneCards(d, cards),
    // Deposits go only into a working person's account: with nobody working there is nothing to add here.
    add: readOnly || !anyWorking ? null : { label: copy.profileAddSaving, items: accountAddItems('savings') },
    lines,
  }
}

// ── Expenses (RC13b) ─────────────────────────────────────────────────────────────────────────────────────────────

/** The spending figure as entered: by the month with its year, by the year, or the budget's year-0 total. Under a budget
 *  that total holds the out-of-pocket medical on top of the lines, so a medical figure above $0 is named beside it (U10's
 *  walk, A-W2: "$41,600 + $18,000 ≠ $65,600" read as a sum that failed). */
export function spendingValue(d: ScenarioDraft): string {
  const annual = d.annualSpendingReal
  if (annual === undefined) return copy.profileNotAnswered
  // A repeat charged in the first year makes the year-0 total that year's figure, never "a year" (gap 4's U8).
  if (budgetGoverns(d.budget)) {
    const firstYear = repeatsOnAtYearZero(d.budget).length > 0
    const value = (firstYear ? slots.workbenchFactSpendBudgetFirstYear : slots.workbenchFactSpendBudget)(formatMoney(Math.round(annual)))
    const medical = d.health.oopMedicalAnnual
    return medical !== undefined && medical > 0 ? slots.workbenchFactSpendWithMedical(value, formatMoney(Math.round(medical))) : value
  }
  return d.spendEntryPeriod === 'month'
    ? slots.workbenchFactPerMonthAndYear(formatMoney(Math.round(annual / 12)), formatMoney(Math.round(annual)))
    : slots.workbenchFactPerYear(formatMoney(Math.round(annual)))
}

/** The left-over answer's words by build 2's SHOWN state (`workingYearLeftOverShownState`, the one read the question and
 *  the panel's methodology row use), never by the stored reply alone: a "saved" reply carries nothing while the figure
 *  for a working year is out of date, or where the question isn't asked (the U8 review's F1, moved here from the facts
 *  page). The states whose meaning is not the reply read the methodology row's own line (`leftOverLineKey`). Read by
 *  the WORDS state (`leftOverWordsState`): while the figure is out of date a stored "Spent" or "Not sure" still shows as
 *  the reply it is, never as a wait an update would not end. */
const LEFT_OVER_VALUE: Readonly<Record<LeftOverShownState, (d: ScenarioDraft) => string>> = {
  'not-asked': (d) => copy[leftOverLineKey('not-asked', workingYearLeftOverWaitingWords(d))],
  'waiting-on-w': (d) => copy[leftOverLineKey('waiting-on-w', workingYearLeftOverWaitingWords(d))],
  'saved-moved': (d) => copy[leftOverLineKey('saved-moved', workingYearLeftOverWaitingWords(d))],
  absent: () => copy.profileNotAnswered,
  saved: (d) =>
    d.workingYearLeftOver?.kind === 'saved' ? slots.workbenchFactLeftOverSaved(formatMoney(d.workingYearLeftOver.quotedReal)) : copy.profileNotAnswered,
  spent: () => copy.workingLedgerLeftOverSpent,
  'not-sure': () => copy.workingLedgerLeftOverNotSure,
}
export const leftOverValue = (d: ScenarioDraft): string =>
  LEFT_OVER_VALUE[leftOverWordsState(workingYearLeftOverShownState(d), d.workingYearLeftOver?.kind)](d)


/** The medical costs they pay themselves, as the Retirement expenses card and Health Care's tray print them: inside the one
 *  figure or on top of a budget's lines. Beside any spending a blank is a fact the answer waits for, and the row says so. */
export function medicalRow(d: ScenarioDraft): CardView['rows'][number] {
  const oop = d.health.oopMedicalAnnual
  return {
    label: budgetGoverns(d.budget) ? copy.profileRowMedicalOnTop : copy.profileRowMedicalInside,
    value: oop !== undefined ? slots.workbenchFactPerYear(formatMoney(Math.round(oop))) : medicalOwed(d.budget, d.annualSpendingReal, oop) ? copy.profileMedicalOwed : copy.profileNotAnswered,
  }
}

/** The working-years card's figure: blank as every card says it, and the household's own figure by the month and the year,
 *  as the retirement card prints its own. A stale, confirmed or kept answer keeps Settings' words (`workingCostValueLine`). */
function workingCardValue(d: ScenarioDraft): string {
  const w = d.workingYearCost
  if (w === undefined) return startedWords(d) ?? copy.profileNotAnswered
  if (w.kind !== 'entered' || w.keptOverQuoteReal !== undefined || workingYearCostStaleness(costHeldAgainst(d)) !== null) return workingCostValueLine(costHeldAgainst(d))
  const year = workingYearCostFigure(w)
  return slots.workbenchFactPerMonthAndYear(formatMoney(Math.round(year / 12)), formatMoney(Math.round(year)))
}

export function expensesView(typed: ScenarioDraft): CardsPageView {
  const d = spoken(typed)
  const one = speaksToOne(d)
  const governs = budgetGoverns(d.budget)
  const split = governs ? budgetTierSplitAtZero(d.budget) : null
  // A repeat charged in the first year: the split is that year's, and the repeat inside it is named (gap 4's U8).
  const repeatNote = governs && d.budget !== undefined ? firstYearRepeatNote(d.budget) : null
  const splitWords = repeatNote === null ? slots.budgetTierSplit : slots.budgetTierSplitFirstYear
  const livingNote = [
    ...(isDateRoute(d) ? [one ? copy.profileLivingWhenOne : expensesFromFirstStop(d) ? copy.profileLivingWhenFirst : copy.profileLivingWhenWorking] : []),
    ...(split !== null && split.essentials + split.extras > 0 ? [splitWords(formatMoney(split.essentials), formatMoney(split.extras))] : []),
    ...(repeatNote !== null ? [repeatNote] : []),
    ...(governs && d.budget !== undefined ? governedSpendNotes(d.budget) : []),
  ]
  const cards: CardView[] = [
    {
      id: 'living',
      kind: copy.profileKindInRetirement,
      icon: 'living',
      name: copy.profileKindLiving,
      rows: [
        { label: copy.profileRowSpending, value: spendingValue(d) },
        medicalRow(d),
        // The spending style the plan holds, by name (the reacting-spending plan's U6, R17): keeps pace with inflation where
        // the plan holds none (R3).
        { label: copy.profileRowSpendStyle, value: planRuleName(d) ?? copy.spendStyleNone },
        // One person has no share to step down to; until the card is saved for one, its note gives the figure.
        ...(one ? [] : [{ label: copy.profileRowSurvivor, value: slots.workbenchFactPercent(formatPercent(d.survivorSpendingRatio)) }]),
      ],
      ...(livingNote.length > 0 ? { note: livingNote.join(' ') } : {}),
      target: { kind: 'living' },
    },
  ]
  // What a working household spends until both have stopped (RightCapital's Pre-retirement card, critique 11): W, and the left-over answer
  // read by its shown state. An absent W says so in Settings' W row's own words (on the date route the answer waits for
  // it: a missing fact).
  if (isDateRoute(d)) {
    // First, since it comes first in their lives (his sit-down's note 20: the old order read backwards).
    cards.unshift({
      id: 'working-cost',
      kind: copy.profileKindWorkingCost,
      icon: 'working-cost',
      name: copy.profileWorkingCostName,
      rows: [
        { label: copy.profileRowWorkingYear, value: workingCardValue(d) },
        // Goals asks where the money left over goes, and says so there: no row here until it has asked (note 33).
        ...(workingYearLeftOverShownState(d) === 'not-asked' ? [] : [{ label: copy.profileRowLeftOver, value: leftOverValue(d) }]),
      ],
      note: one ? copy.profileWorkingWhenOne : expensesFromFirstStop(d) ? copy.profileWorkingWhenFirst : copy.profileWorkingWhen,
      target: { kind: 'working-cost' },
    })
  }
  const introOne = isDateRoute(d) ? copy.profileExpensesIntroWorkingOne : copy.profileExpensesIntroOne
  return { intro: one ? introOne : !isDateRoute(d) ? copy.profileExpensesIntro : expensesFromFirstStop(d) ? copy.profileExpensesIntroFirst : copy.profileExpensesIntroWorking, cards: forOneCards(d, cards), add: null, lines: [] }
}

// ── Goals (RC13b) ────────────────────────────────────────────────────────────────────────────────────────────────

const perMonth = (v: number | undefined): string => (v === undefined ? copy.profileNotAnswered : slots.workbenchFactPerMonth(formatMoney(Math.round(v))))

/** A cover's name on the card, its price beside it where the plan has a price of its own. */
const COVER_NAME: Readonly<Record<Exclude<PreMedicareCoverKind, 'marketplace' | 'cobra'>, string>> = {
  'former-employer': copy.healthCoverFormer,
  'full-price': copy.healthCoverFull,
}
function coverWords(d: ScenarioDraft, i: 0 | 1): string {
  const kind = coverKindOf(d.health, i)
  if (kind === 'marketplace') return copy.healthCoverMarketplace
  const price = perMonth(otherCoverPrice(d, i))
  return kind === 'cobra' ? (cobraIsOver(d, i) ? slots.profileCoverCobraOver(price) : slots.profileCoverCobra(price)) : slots.profileCoverPriced(COVER_NAME[kind], price)
}

/** The health card's rows (Health Care's tray prints the same ones). A plan whose cover is all plain marketplace shows the two
 *  prices and, in a household where one works on, who covers the other. Where somebody has another plan, or the one who
 *  stopped has cover of their own, it also says who has what; the two prices show only while someone needs them. */
function healthRows(d: ScenarioDraft): CardView['rows'] {
  const { b9 } = marketplaceFigures(d)
  const { enrolled, slcsp } = cardPrices(d)
  const covered = d.health.employerPlanCoversRetiredMember
  const own = ownCoverPerson(d)
  const asked = ownMarketplaceCover(d)
  const { couldJoinPlanAtWork: couldJoin, stoppedInvestmentIncome: income } = d.health
  const quote: CardView['rows'] = nobodyOnMarketplace(d)
    ? []
    : [
        { label: copy.profileRowPremium, value: perMonth(enrolled) },
        { label: copy.profileRowBenchmark, value: perMonth(slcsp) },
        // Whose prices they are (his sit-down's note 26): B9's never read as his.
        ...(b9 !== null
          ? [
              {
                label: copy.profileRowPricesFrom,
                value: slots.profilePricesFromB9({
                  place: marketplacePlaceName(d.retirementState, b9),
                  average: b9.county === null,
                  year: b9.coverageYear,
                  typed: d.health.enrolledPremiumMonthlyToday !== undefined ? 'plan' : d.health.slcspMonthlyToday !== undefined ? 'benchmark' : null,
                }),
              },
            ]
          : []),
      ]
  return [
    ...livingIn(d).filter((i) => (d.people[i]!.currentAge === undefined || coverPriced(d, i)) && (hasOtherCover(d) || i === own)).map((i) => ({ label: slots.profileCoverOf(person(d, i).possessive, isDateRoute(d) && i !== own), value: coverWords(d, i), words: true as const })),
    ...quote,
    ...(anyRetiredPre65WhileAnotherWorks(d) || (covered !== undefined && firstYearCoverOf(d) !== undefined)
      ? [{ label: copy.profileRowCoverage, value: covered === undefined ? copy.profileNotAnswered : covered ? copy.employerCoverageCovered : copy.employerCoverageOwn, ...(own !== null ? { words: true as const } : {}) }]
      : []),
    ...(asked !== null ? [{ label: copy.profileRowCouldJoin, value: couldJoin === undefined ? copy.profileNotAnswered : couldJoin ? copy.healthCouldJoinYes : copy.healthCouldJoinNo, words: true as const }] : []),
    ...(asked !== null && couldJoin === false ? [{ label: copy.profileRowStoppedIncome, value: income === undefined ? copy.profileNotAnswered : slots.workbenchFactPerYear(formatMoney(Math.round(income))), words: true as const }] : []),
  ]
}

/** The row that says no stop is entered: B9 finds the date. Blueprint leaves it off its tile. */
const noStopRow = (d: ScenarioDraft, working: readonly number[]): CardView['rows'][number] => {
  const one = working.length === 1 ? person(d, working[0]!) : null
  return { label: one === null ? copy.stopRowWhen : slots.stopWhenRow(one.mid, one.you), value: copy.stopRowNone }
}

/** Income's Retirement age (`docs/plans/features/typed-stop-ages.md`, U5): the stop each of them entered, or that B9 finds the date.
 *  Then who works longer, asked while no stop is in and given by the two stops once they are, and the answers about that job. */
function retirementAgeCard(d: ScenarioDraft): CardView {
  const working = workingPeople(d)
  const stops = working.map((i) => stopWords(d, i))
  const entered = stops.some((s) => s !== undefined)
  const typed = typedStopsFor(d)
  const later = laterStopSaved(d)
  const who = entered ? typed?.later?.personIndex : later?.personIndex
  const rows: CardView['rows'][number][] = entered
    ? working.flatMap((i, at) => {
        const stop = stops[at]
        return [
          { label: slots.stopsLabel(person(d, i).label, person(d, i).you), value: stop?.row ?? copy.profileNotAnswered, words: true as const },
          ...(stop?.lastPay === undefined ? [] : [{ label: copy.stopRowLastPay, value: stop.lastPay, words: true as const }]),
        ]
      })
    : [noStopRow(d, working)]
  if (bothWork(d)) {
    if (who !== undefined) {
      const asked = entered && laterJobMissing(d)
      // The household's own answer, so it stands while the later job itself waits to be answered for another person.
      const starts = (asked ? d.laterStop : later)?.spendingStarts
      rows.push(
        { label: copy.laterStopRowWho, value: person(d, who).label },
        ...(entered || later === undefined ? [] : [{ label: copy.laterStopRowYears, value: slots.laterStopYearsValue(later.years) }]),
        { label: copy.profileRowYearlyPay, value: asked || later === undefined ? copy.profileNotAnswered : later.payReal === undefined ? copy.laterStopSamePay : dollars(later.payReal) },
        { label: copy.laterStopRowCovers, value: asked || later === undefined ? copy.profileNotAnswered : later.coversBoth ? copy.profileYes : copy.profileNo },
        { label: copy.laterStopRowSpend, value: starts === undefined ? copy.laterStopSpendNotAnswered : starts === 'first-stop' ? copy.laterStopSpendFirst : copy.laterStopSpendSecond },
      )
    } else if (!entered) rows.push({ label: copy.laterStopRowWho, value: d.stopTogether === true ? copy.laterStopNobody : copy.laterStopNotAnswered })
  }
  const notes = [...stops.flatMap((s) => (s?.blankMonth === undefined ? [] : [s.blankMonth])), ...laterJobNotes(d)]
  return { id: 'later-stop', kind: copy.profileKindSalary, icon: 'salary', name: copy.profileRetirementAgeName, rows, ...(notes.length > 0 ? { note: notes.join(' ') } : {}), target: { kind: 'later-stop' } }
}

/** Who stops first when `later` works on, for a line that counts from that stop: their name, else words that take the same
 *  verb ("the first of you stops", never "You stops"). */
export function firstToStop(d: ScenarioDraft, later: 0 | 1): string {
  const first = person(d, later === 0 ? 1 : 0)
  return first.you ? copy.laterStopFirst : first.mid
}

/** One person's Medicare extras, from the run's own read (`medicareExtrasView`: an affirmed zero reads "$0 a month", an
 *  entered figure exactly, and B9's own figure says it is B9's). With no run to read, because a fact is still owed, it says
 *  what the run will charge once that fact is in: the stored answer, and B9's figure for a blank as for a chosen "use B9's
 *  figure" (`resolveMedicareExtrasMonthly`). So a card never turns to "Not answered yet" because another card owes a figure
 *  (a plan moved to a new year with an inherited IRA). A couple whose run charges no Medicare at all still names no figure
 *  (`chargesMedicareOnceAnswered`). `inSetup`: the question is still being asked there, so a blank says so. */
export function extrasValue(d: ScenarioDraft, i: 0 | 1, inSetup = false): string {
  // The run of one names the one left first, wherever they stand in the stored plan.
  if (d.passed !== undefined && d.people.length === 2) return extrasValue(runsOn(d), 0, inSetup)
  // An out-of-pocket figure still owed builds no run, on either route, yet it decides nothing about Medicare (the
  // overlay's health arms never read it): so the card reads the run the household gets once that card is answered, the
  // same extras figures at any answer, never "Not answered yet" over a chosen "use the tool's figure" (the build's
  // review, 2026-12-10: the all-retired twin of the W withhold's finding below).
  const answered = medicalOwed(d.budget, d.annualSpendingReal, d.health.oopMedicalAnnual) ? { ...d, health: { ...d.health, oopMedicalAnnual: 0 } } : d
  const view = medicareExtrasView(answered)
  if (view !== null) {
    const p = view[i]
    if (p === undefined) return copy.profileNotAnswered
    return p.provenance === 'typical' ? slots.workbenchFactExtrasToolFigure(formatMoney(p.monthly)) : perMonth(p.monthly)
  }
  const e = d.medicareExtrasByPerson?.[i]
  if (e?.kind === 'none') return perMonth(0)
  if (e?.kind === 'entered') return perMonth(e.monthly)
  const asking = inSetup && e?.kind !== 'typical'
  const typical = !asking && chargesMedicareOnceAnswered(d) ? resolveMedicareExtrasMonthly(d)[i] : undefined
  return typical !== undefined ? slots.workbenchFactExtrasToolFigure(formatMoney(typical)) : copy.profileNotAnswered
}

/** The money picture card's rows: year 0's bottom line, then each later working year that runs short (the picture's own
 *  lines, `workingYearLedgerRows.ts`; the drawer lists the years that only change), or the one line saying why none can be drawn. A STALE W draws no
 *  rows (milestone 3's review, X3): the ledger would read a W the household no longer stands by ("Left over in 2026:
 *  $16,985" where year 0 at today's spending runs $4,015 short), so the card says what the W drawer says, which withholds
 *  its picture too (`WorkingCostDrawer.tsx`'s `MoneyPicture`). */
function moneyPictureCard(d: ScenarioDraft): CardView {
  const base = {
    id: 'money-picture',
    kind: copy.profileKindMoneyPicture,
    icon: 'money-picture',
    name: copy.profileMoneyPictureName,
    target: { kind: 'working-cost', pictureOnly: true },
  } as const
  // No W that rides (absent, or a typed $0: the carriage rule, as the W drawer's picture reads it): on the date route it is
  // a missing fact, so the card says where to give it and opens that question, as it does for a W to confirm or change (the
  // picture alone would be empty). Past those, only the picture (note 38).
  const asksW = { kind: 'working-cost' } as const
  if (!carriesWorkingYearCost(d)) return { ...base, target: asksW, rows: [], note: copy.profileMoneyPictureNoW }
  const held = costHeldAgainst(d)
  if (workingYearCostStaleness(held) !== null) return { ...base, target: asksW, rows: [], note: workingYearCostStaleNote(held) ?? workingCostValueLine(held) }
  const ledger = workingYearLedgerForRun(d)
  if (ledger === 'unknown') return { ...base, rows: [], note: ledgerUnknownLines(d).join(' ') }
  const y0 = ledger.year0
  const rows = [
    {
      label: y0.bottomLine < 0 ? slots.profileShortIn(y0.calendarYear) : slots.profileLeftOverIn(y0.calendarYear),
      value: y0.bottomLine < 0 ? slots.workingLedgerOutflow(formatMoney(-y0.bottomLine)) : slots.workingLedgerAmount(formatMoney(y0.bottomLine)),
    },
    ...laterLines(ledger.laterYears).filter((line) => line.kind === 'run' || line.year.bottomLine < 0).map((line) => {
      const r = laterRow(line, d, ledger)
      return { label: r.label, value: r.value }
    }),
  ]
  // What the household says happens to the money left over, right under the first year's figure: until it answers, the run
  // adds none of it to savings (`LEFT_OVER_CARRIES`), and the figure alone reads as if it did (his sit-down's note 21).
  const leftOver = workingYearLeftOverShownState(d)
  if (leftOver !== 'not-asked') rows.splice(1, 0, { label: copy.profileRowGoesToSavings, value: leftOverValue(d) })
  // The question waiting comes first; with nothing waiting, where the picture stops (the first stop: `workingYearLedger.ts`).
  const later = laterStopFor(d)
  const note = leftOver === 'absent' ? copy.profileLeftOverWaiting : later !== undefined ? slots.moneyPictureEnds(person(d, later.personIndex).label) : undefined
  return { ...base, rows, ...(note !== undefined ? { note } : {}) }
}

/** A care kind's name on the card, or null for an amount of his own (the row then leads with the dollars). */
const CARE_KIND_WORDS: Readonly<Record<LongTermCareKind, string | null>> = {
  home: copy.careKindHome,
  'assisted-living': copy.careKindAssisted,
  'nursing-home': copy.careKindNursing,
  own: null,
}

/** What the card's boxes do, in one row; none with no box on. */
function careBoxesRow(d: ScenarioDraft): CardView['rows'] {
  const stops = careStopsLiving(d)
  const sells = careHomeSaleOf(d) !== undefined
  return stops || sells ? [{ label: speaksToOne(d) ? copy.careBoxesTitleOne : copy.careRowBoxes, value: stops && sells ? copy.careRowBoth : stops ? copy.careRowStops : copy.careRowSells }] : []
}

/** Goals' Long-term care card (Build 1): each person's care cost, or that none is counted. A plan with no care cost at all
 *  says so in a note, since no other page counts one either. */
function careCard(d: ScenarioDraft): CardView {
  const value = (i: 0 | 1): string => {
    const entry = d.longTermCareByPerson?.[i]
    return hasCareCost(entry) ? slots.careRowValue(CARE_KIND_WORDS[entry.kind], formatMoney(Math.round(entry.yearlyCost)), entry.years) : copy.careRowNone
  }
  return {
    id: 'long-term-care',
    kind: copy.profileKindCare,
    icon: 'health',
    name: copy.profileCareName,
    rows: [
      ...livingIn(d).map((i) => ({ label: slots.careRowOf(person(d, i).possessive), value: value(i) })),
      ...careBoxesRow(runsOn(d)),
    ],
    ...(planCountsCare(runsOn(d).longTermCareByPerson) ? {} : { note: copy.careCardBlankNote }),
    target: { kind: 'long-term-care' },
  }
}

/** Goals' Life insurance card: each person's policy, and under them why one of them counts nothing. Blank is no policy. */
function lifeCard(d: ScenarioDraft): CardView {
  const policies = d.lifeInsuranceByPerson
  const late = lateIn(d)
  // With one of them passed no policy pays in the run: theirs may be in the balances already, and one's own pays after.
  const shown = late === null ? BOTH : BOTH.filter((i) => i !== late || policies?.[i] != null)
  const notes = late === null || policies === undefined || policies.every((p) => p == null) ? lifeCardNotes(d) : shown.flatMap((i) => (policies[i] == null ? [] : i === late ? [slots.lifeLateNotCounted(person(d, i).possessive)] : [copy.lifeOwnNotCounted]))
  return {
    id: 'life-insurance',
    kind: copy.lifeKind,
    icon: 'life-insurance',
    name: copy.lifeName,
    rows: shown.map((i) => {
      const p = policies?.[i]
      const { possessive, mid, you } = person(d, i)
      const end = p == null || p.ends === 'never' ? ({ kind: 'never' } as const) : p.ends === 'age' ? ({ kind: 'age', age: p.endsAtAge! } as const) : ({ kind: 'work', mid, you } as const)
      return { label: slots.lifeRowOf(possessive), value: p == null ? copy.lifePolicyNone : slots.lifeRowValue(formatMoney(Math.round(p.amount)), end) }
    }),
    ...(notes.length > 0 ? { note: notes.join(' ') } : {}),
    target: { kind: 'life-insurance' },
  }
}

/** Goals' card for the mix that shifts (the shifting mix build). */
function mixPathCard(d: ScenarioDraft): CardView {
  const p = d.mixPath
  return {
    id: 'mix-path',
    kind: copy.mixPathKind,
    icon: 'mix-path',
    name: copy.mixPathName,
    rows: [{ label: copy.mixPathRow, value: p === undefined ? copy.mixPathStays : slots.mixPathValue(p.stockPct, p.bondPct, p.cashPct, p.byYear) }],
    ...(mixPathPassed(d) ? { note: slots.mixPathPassed(p!.byYear, d.startCalendarYear) } : {}),
    target: { kind: 'mix-path' },
  }
}

/** Where a purchase is edited: its own drawer, or the drawer of the home sale it was typed on. */
export const purchaseTarget = (d: Pick<ScenarioDraft, 'oneTimeInflows'>, p: PurchaseRecord): DrawerTarget => {
  const index = linkedSaleIndex(d, p)
  return index === -1 ? { kind: 'purchase', id: p.id } : { kind: 'home-sale', index }
}

/** Goals' Add menu; Blueprint's Goals tab offers the same. */
export const goalsAdd = (readOnly: boolean): AddMenuView | null =>
  readOnly ? null : { label: copy.profileAddGoal, items: [
    { id: 'purchase', label: copy.purchaseKind, target: { kind: 'new-purchase' } },
    { id: 'home-sale', label: copy.homeSaleKind, target: { kind: 'new-home-sale' } },
  ] }

/** `todayEpochDay`: only the marketplace price list's due date reads it, so a caller that hands none gets the real day.
 *  `inSetup`: the first-run steps' own Goals ({@link extrasValue}). */
export function goalsView(typed: ScenarioDraft, readOnly: boolean, todayEpochDay: number = currentEpochDay(), inSetup = false): CardsPageView {
  const d = spoken(typed)
  const run = runsOn(d)
  const living = livingIn(d)
  const steps = intakeStepIds(run)
  // Each working person's card says when they stop and opens Retirement age, which asks it (his sit-down's note 21: both read the
  // same line and opened the birth year). For someone who has stopped, the person drawer holds the work status.
  const later = laterStopFor(d)
  const workRow = (i: 0 | 1): string =>
    stopWords(d, i)?.work ?? (stopAgeMissing(d).includes(i) ? copy.profileNotAnswered : later?.personIndex === i ? slots.bpKeepsWorking(later.years, firstToStop(d, i)) : d.people[i]!.workStatus === 'working' ? copy.profileFindsDate : workValue(d, i))
  const cards: CardView[] = living.map((i) => ({
    id: `retirement-${i}`,
    kind: copy.profileKindRetirement,
    icon: 'retirement',
    name: slots.profileRetirementOf(person(d, i).possessive),
    rows: [{ label: copy.profileRowWork, value: workRow(i) }],
    target: d.people[i]!.workStatus === 'working' ? { kind: 'later-stop' } : { kind: 'person', index: i },
  }))
  // The 59½ rule, while either of them is under it; a saved one stays in view after that.
  if (anyUnder60(run) || d.retirementAccountsHeld === true) {
    cards.push({
      id: 'retirement-hold',
      kind: copy.profileKindRetirement,
      icon: 'retirement',
      name: copy.retirementHoldName,
      rows: [{ label: copy.retirementHoldRow, value: d.retirementAccountsHeld === true ? copy.retirementHoldRowYes : copy.retirementHoldRowNo }],
      target: { kind: 'retirement-hold' },
    })
  }
  // The mix that shifts, once there are savings to mix; a saved one stays in view.
  if (d.enteredAccounts.length > 0 || d.mixPath !== undefined) cards.push(mixPathCard(d))
  // Health care before Medicare: asked while anyone is under 65 (the walk's own gate, `intakeStepIds`), and in view while the plan
  // holds a price for the months before a birthday in its first year.
  // The rows are the run's: with one of them passed, a price for two is not in it, and B9's own is for the one left.
  if (showsCoverBeforeMedicare(d)) {
    const overdue = overdueMarketplaceYear(run, todayEpochDay)
    const carried = nobodyOnMarketplace(run) ? null : carriedPrices(run)
    const covers = livingIn(run).flatMap((i) => {
      const c = run.people[i]!.currentAge === undefined || coverPriced(run, i) ? carriedCover(run, i) : null
      return c === null ? [] : [{ from: c.from, possessive: person(run, i).possessive, price: formatMoney(c.typed) }]
    })
    const notes = [
      ...(overdue !== null ? [slots.marketplacePricesOverdue(overdue)] : []),
      // The rows hold what B9 works out from prices he typed for an earlier year: say so, with his own, or they read as his.
      ...(carried !== null
        ? [
            carried.part === true ? slots.profilePricesCarriedPart(carried.from, d.startCalendarYear, run.health.enrolledPremiumMonthlyToday === undefined ? 'benchmark' : run.health.slcspMonthlyToday === undefined ? 'plan' : 'both') : slots.profilePricesCarried({
              from: carried.from,
              to: d.startCalendarYear,
              plan: run.health.enrolledPremiumMonthlyToday === undefined ? null : formatMoney(run.health.enrolledPremiumMonthlyToday),
              benchmark: run.health.slcspMonthlyToday === undefined ? null : formatMoney(run.health.slcspMonthlyToday),
            }),
          ]
        : []),
      ...(covers.length > 0 ? [slots.profileCoverCarried({ from: covers[0]!.from, to: d.startCalendarYear, covers })] : []),
    ]
    cards.push({
      id: 'health',
      kind: copy.profileKindHealth,
      icon: 'health',
      name: copy.profileHealthName,
      rows: healthRows(run),
      // A $0 price saved before the drawer refused one still runs as free cover, so the card says it can't be right (note 39).
      ...(run.health.enrolledPremiumMonthlyToday !== undefined && showsAsZero(run.health.enrolledPremiumMonthlyToday) && !nobodyOnMarketplace(run)
        ? { note: copy.errHealthPriceZero }
        : notes.length > 0
          ? { note: notes.join(' ') }
          : {}),
      target: { kind: 'health' },
    })
  }
  // Medicare: each person's extras (the run prices them for every household it builds health care for), and the
  // surcharge's look-back income where the walk asks it (anyone 64 or older).
  const seed = d.health.irmaaMagiSeed
  cards.push({
    id: 'medicare',
    kind: copy.profileKindMedicare,
    icon: 'medicare',
    name: copy.profileMedicareName,
    rows: [
      ...living.map((i) => ({ label: slots.profileExtrasOf(person(d, i).possessive), value: extrasValue(d, i, inSetup) })),
      ...(steps.includes('irmaa-seed')
        ? [
            { label: slots.irmaaSeedLabel(d.startCalendarYear - 2), value: seed?.[0] === undefined ? copy.profileNotAnswered : dollars(seed[0]) },
            { label: slots.irmaaSeedLabel(d.startCalendarYear - 1), value: seed?.[1] === undefined ? copy.profileNotAnswered : dollars(seed[1]) },
          ]
        : []),
    ],
    target: { kind: 'medicare' },
  })
  cards.push(careCard(d))
  cards.push(lifeCard(d))
  // A home sale ahead is a goal too: the same card as Income's, opening the same drawer.
  for (const [index, item] of (d.oneTimeInflows ?? []).entries()) {
    if (item.kind !== 'homeSale' || item.closed === true) continue
    cards.push({ id: `one-time-${index}`, kind: copy.homeSaleKind, icon: 'home-sale', name: item.name, rows: oneTimeCardRows(run, item), target: { kind: 'home-sale', index } })
  }
  for (const p of d.purchases ?? []) {
    const never = purchaseNotCharged(d, p)
    cards.push({
      id: `purchase-${p.id}`,
      kind: copy.purchaseKind,
      icon: linkedSaleIndex(d, p) === -1 ? 'purchase' : 'home-sale',
      name: p.name,
      rows: [{ label: copy.purchaseRowWhen, value: purchaseWords(p, d.startCalendarYear) }],
      ...(never !== null ? { note: never } : {}),
      target: purchaseTarget(d, p),
    })
  }
  if (isDateRoute(d)) cards.push(moneyPictureCard(d))
  return { intro: cards.some((c) => c.id === 'mix-path') ? copy.profileGoalsIntroMix : copy.profileGoalsIntro, cards: forOneCards(d, cards), add: goalsAdd(readOnly), lines: [] }
}

// ── Net Worth ────────────────────────────────────────────────────────────────────────────────────────────────────────

function mixWords(d: ScenarioDraft, a: EnteredAccount): string {
  const words = (b: TickerClassification): string => {
    const { stock, bond, cash } = blendOf(b)
    return slots.profileMixLine(stock, bond, cash)
  }
  if (a.holdings !== undefined) {
    if (accountMix(a, d.tickerClassifications) === null) return copy.profileMixTickerNone
    return slots.profileMixHolds(a.holdings.map((h) => (h.kind === 'cash' ? copy.holdingCashWord : h.ticker)))
  }
  if (a.ticker !== undefined) {
    const row = findBlendRow(a.ticker)
    if (row !== undefined) return slots.profileMixFund(a.ticker, row.name)
    const theirs = d.tickerClassifications[a.ticker]
    if (theirs === undefined) return copy.profileMixTickerNone
    return isSingleStock(theirs) ? slots.profileMixStock(a.ticker) : slots.profileMixFundYours(a.ticker)
  }
  return a.manualBlend === undefined ? copy.profileMixNone : words(a.manualBlend)
}

/** The line under an account's name: how it is taxed, led by its kind where the household named the account itself (the
 *  name then says nothing of the kind), and the kind alone where its words already say how it is taxed ("Roth IRA"). */
function kindAndTreatment(a: EnteredAccount): string {
  const treatment = treatmentOf(a.kind)
  if (a.name === undefined) return treatment
  const kind = accountKindWords(a)
  return kind.toLowerCase().includes(treatment.toLowerCase()) ? kind : `${kind} · ${treatment}`
}

/** `behind`: the calendar is past the plan's first year. The balances button then shows even with no accounts: it is where a
 *  saved plan moves, and an account's own drawer sends him to it (`accountBalanceNeedsMove`). */
export function netWorthView(typed: ScenarioDraft, agedBalancesYear: number | undefined, readOnly: boolean, now: LoanMonth = wallMonth(), behind = false): NetWorthView {
  const d = spoken(typed)
  // Each account rounded to the dollar first, then summed: the rule Snapshot's card, Tax Allocation and Balance Sheet
  // print by (`investedKinds`), so the four totals agree to the dollar, cents or not.
  // One left to someone else by the one who passed is theirs now: no run counts it, and neither does this total.
  const late = lateIn(d)
  const gone = d.enteredAccounts.map((_, index) => placeOf(d, 'accountFrom', index) < 0)
  const total = d.enteredAccounts.reduce((s, a, index) => s + (gone[index]! ? 0 : Math.round(countedBalance(a))), 0)
  const rows = d.enteredAccounts.map((a, index) => ({
    id: `account-${index}`,
    name: accountCardName(d, a),
    meta: slots.profileAccountMeta(kindAndTreatment(a), person(d, a.ownerIndex).label),
    detail: mixWords(d, a),
    ...(gone[index]! ? { leftOut: slots.leftElsewhere(person(d, late!).mid) } : {}),
    // The same condition the answer waits on (`missingRequiredFacts`), so the row and the still-needed list agree (note 41).
    ...(a.kind === 'brokerage' && a.basis === undefined ? { owed: copy.profileBasisNone } : {}),
    ...(a.valueToday !== undefined && a.balanceAsOf !== undefined ? { entered: slots.netWorthBalanceEntered(formatEpochDay(a.balanceAsOf)) } : {}),
    // An account added on Savings owes its balance here until it is typed (his sit-down's note 27).
    balance: a.valueToday === undefined ? copy.profileNotAnswered : dollars(a.valueToday),
    target: { kind: 'account', index, facet: 'holdings' } as const,
  }))
  // Each loan's stored balance, read in its own month (KTD7: the balance is that month's, never re-aged), as a debt.
  const loans = d.loans ?? []
  // One that starts later is no debt until it is borrowed; from then on it counts at the amount borrowed, never too low.
  // One the plan counts as finished before its first year is owed nothing.
  const owed = loans.reduce((s, l) => s + (loanOwedNow(l, now) && !loanEndedBefore(l, d.startCalendarYear) ? Math.round(l.balance) : 0), 0)
  const loanRows = loans.map((l) => ({
    id: `loan-${l.id}`,
    name: l.name,
    meta: (l.startsThen === true ? slots.loanRowStarts : slots.loanRowMeta)(d.forOne?.lateIds.includes(l.id) === true ? tablePerson(d, 1, 0, 0).label : loanOwnerWords(d, l.owner), monthYearWords(l.balanceYear, l.balanceMonth)),
    detail: loanOwedNow(l, now) ? loanEndWords(l) : slots.loanRowToBorrow(dollars(l.balance), loanEndWords(l)),
    balance: loanEndedBefore(l, d.startCalendarYear) ? copy.loanPaidOff : loanOwedNow(l, now) ? slots.netWorthDebt(dollars(l.balance)) : copy.loanNotBorrowed,
    target: { kind: 'loan', id: l.id } as const,
  }))
  const kept = d.homeKept
  const homeTotal = kept === undefined ? copy.homeKeptBlank : dollars(kept.worthReal)
  return {
    intro: copy.profileNetWorthIntro,
    bandLabel: copy.snapshotInvestedTitle,
    total: dollars(total),
    investment: {
      id: 'investment',
      label: copy.profileNetWorthInvestment,
      total: dollars(total),
      header: slots.profileInvestmentTotal(copy.profileNetWorthInvestment, dollars(total)),
      listLabel: copy.profileNetWorthAccountsLabel,
      rows,
      empty: rows.length === 0 ? (readOnly ? copy.profileNetWorthNoAccountsReadOnly : copy.profileNetWorthNoAccounts) : null,
    },
    home: {
      id: 'home',
      label: copy.homeKeptKind,
      total: homeTotal,
      header: slots.profileInvestmentTotal(copy.homeKeptKind, homeTotal),
      listLabel: copy.homeKeptListLabel,
      rows:
        kept === undefined
          ? []
          : [{ id: 'home-kept', name: copy.homeKeptTitle, meta: copy.homeKeptRowMeta, entered: slots.netWorthBalanceEntered(formatEpochDay(kept.asOf)), detail: copy.homeKeptRowDetail, balance: homeTotal, target: { kind: 'home-kept' } as const }],
      empty: kept !== undefined ? null : readOnly ? copy.homeKeptEmptyReadOnly : copy.homeKeptEmpty,
    },
    loans: {
      id: 'loans',
      label: copy.profileNetWorthLoans,
      total: slots.netWorthDebt(dollars(owed)),
      header: slots.profileInvestmentTotal(copy.profileNetWorthLoans, slots.netWorthDebt(dollars(owed))),
      listLabel: copy.profileNetWorthLoansLabel,
      rows: loanRows,
      empty: loanRows.length === 0 ? (readOnly ? copy.profileNetWorthNoLoansReadOnly : copy.profileNetWorthNoLoans) : null,
    },
    opensOn: rows.length === 0 && loanRows.length > 0 ? 'loans' : 'investment',
    hasLoans: loanRows.length > 0,
    hasHome: kept !== undefined,
    add: readOnly ? null : { label: copy.profileAddAccount, items: accountAddItems('net-worth') },
    balances: readOnly || (rows.length === 0 && !behind) ? null : { label: copy.profileNetWorthBalancesCta, target: { kind: 'balances' } },
    costsAsk: readOnly || rows.length === 0 || d.investingCostPct !== undefined ? null : { line: copy.ownCostsAsk, link: copy.ownCostsAskLink, target: { kind: 'own-rates', section: 'costs' } },
    notes: [
      agedBalancesYear === undefined ? copy.snapshotInvestedAsEntered : slots.snapshotInvestedAsEnteredIn(agedBalancesYear),
      ...(late !== null && d.enteredAccounts.some((a, index) => a.ownerIndex === late && !gone[index]!) ? [slots.netWorthLateAccounts(person(d, late).possessive)] : []),
      homeStopgap(runsOn(d)),
    ],
  }
}

/** The page of each Profile screen. */
const PAGE_TITLE: Readonly<Record<ProfileScreenId, CopyKey>> = {
  'profile-net-worth': 'shellPageNetWorth',
  'profile-goals': 'shellPageGoals',
  'profile-income': 'shellPageIncome',
  'profile-savings': 'shellPageSavings',
  'profile-expenses': 'shellPageExpenses',
  'profile-family': 'shellPageFamily',
  'profile-blueprint': 'shellPageBlueprint',
  'profile-notes': 'shellPageNotes',
}
export const profilePageTitle = (screen: ProfileScreenId): string => copy[PAGE_TITLE[screen]]

/** The card a drawer target belongs to (focus returns there on close). `newIndex`: where a new record landed. */
export function cardIdOf(target: DrawerTarget, newIndex?: number): string | null {
  switch (target.kind) {
    case 'person':
      return `person-${target.index}`
    case 'state':
      return 'state'
    case 'salary':
      return `salary-${target.index}`
    case 'social-security':
      return `ss-${target.index}`
    case 'work-invest':
      return `invest-${target.index}`
    case 'income':
      return `income-${target.index}`
    case 'account':
      return `account-${target.index}`
    case 'new-income':
      return newIndex === undefined ? null : `income-${newIndex}`
    case 'one-time':
    case 'home-sale':
      return `one-time-${target.index}`
    case 'new-one-time':
    case 'new-home-sale':
      return newIndex === undefined ? null : `one-time-${newIndex}`
    case 'new-account':
      return newIndex === undefined ? null : `account-${newIndex}`
    case 'loan':
      return `loan-${target.id}`
    // The balances drawer is every account's, so it belongs to no one row.
    case 'balances':
      return null
    // A month belongs to Dashboard's page, not to a card.
    case 'past-month':
      return null
    // Settings' row or Net Worth's line opens it: no card.
    case 'own-rates':
      return null
    // A new loan's card is named by its drawer at close (its id is minted there).
    case 'new-loan':
    case 'new-purchase':
      return null
    case 'purchase':
      return `purchase-${target.id}`
    case 'living':
    case 'working-cost':
    case 'health':
    case 'medicare':
    case 'later-stop':
    case 'retirement-hold':
    case 'retired-income':
    case 'long-term-care':
    case 'life-insurance':
    case 'mix-path':
    case 'tax-deductions':
    case 'home-kept':
    case 'heirs':
      return target.kind
  }
}
