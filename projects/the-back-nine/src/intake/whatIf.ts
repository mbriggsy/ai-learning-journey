/*
 * src/intake/whatIf.ts — a what-if: a bundle of lever values applied to a COPY of the plan's draft (the workbench plan's
 * KTD10, U14), and the lever writers the front-room sheets share, so U15's Apply writes exactly what was compared.
 *
 * ONE FUNCTION APPLIES A BUNDLE ({@link applyBundle}), with one arm per lever kind in a mapped-type table, so a kind
 * added to `WHAT_IF_LEVER_KINDS` fails to compile here (insight 147). It returns the copy, or a refusal by name; it
 * never throws on a lever and never writes the draft it was handed. The copy is then compiled by the plan's OWN
 * builders (`buildControlPreviewParams`, `buildTableBase`), never a second composer (insight 081).
 *
 * The arms:
 *  - stop year: writes nothing to the draft itself. It turns the calendar year into the date search's offset (the year less
 *    `startCalendarYear`) and refuses an offset outside the date window, and any stop year on an all-retired household,
 *    before any run (the engine itself accepts the window top plus one, so this is the guard). Where they entered when each of
 *    them stops, this lever and the later stop move those stops, written once after every arm (`withStopsMoved`), so the
 *    bundle's order never matters and Apply saves the years compared.
 *  - spending: adds, replaces or removes a whole line by id (the line in `BudgetLineItem`'s own shape, years counted
 *    from the stop exactly as the plan's lines are, KTD18; a replaced line takes its rate from the live plan line and
 *    is refused when that line's repeat has changed, gap 4's KTD13), then re-reconciles the copy's total ONCE through the plan's
 *    own budget writer (`commitBudgetPatch`, insight 058), so the order of a bundle's line levers never matters; or sets
 *    the one-figure total on a draft with no itemized budget. A bundle that would remove every line is refused: the
 *    budget writer's empty list is the builder's "One figure" switch, which keeps the old total (so the
 *    what-if would read as if nothing were removed), and on a floor-track plan `simulate` has no floor pass without
 *    the budget construct.
 *  - deposits: the yearly deposit on the account with that id, and the employer match or the employer's HSA dollar
 *    only where the lever holds an override (absent = the plan's own fact). Then the family-wide draft rule
 *    (`validateDraft`'s contribution ceilings) runs on the copy: an owner's deposits share one ceiling across a family's
 *    accounts, so two accounts can each pass alone and still be trimmed together by `familyScaleAt`; a copy over any
 *    ceiling is a refusal by name, never a silent trim.
 *  - mix: the household split written as every account's hand mix on the copy, each ticker and holdings list cleared (`blendSourceOf`
 *    reads a ticker first), so `householdStockWeight` over `resolveBlend` stays the one producer of the household mix.
 *    Each account's 1099 figures are set aside too (the yearly yield build's KTD4): they describe the holdings the lever
 *    replaced, so the what-if's run reads the estimate at the lever's mix (`taxableYield.ts`).
 *  - Roth plan, withdrawal order, the ACA regime: the shared writers below. After every lever, a Roth plan that fills to a
 *    line is refused by name where no year of its window has that line in the copy's own run (gap 6's KTD12): the subsidy
 *    rules lever can take the marketplace limit away, a stop year can move the marketplace years.
 *  - claim age: refused when the person's claim is already in effect, or when the lever's age is already past (a claim
 *    cannot start in a year gone by); both in the run's own frame (claimed at t = 0 when the current age has reached
 *    the claim age, the engine's own test).
 *  - one-time money (schema version 11, the one-time what-if plan's KTD3 and KTD4): leaves the item out, or moves it to
 *    another calendar year, by writing the COPY's one-time list ({@link withOneTimeInflows}; a moved item is a new object
 *    at the same index with the same id, never the plan's item mutated), so the two-year rule, the heir rule, a sale's
 *    deflator and the date search's stops all re-derive through the plan's own builders. Refused by name, on the
 *    balances' year the caller hands over (R15's one rule and one clock): an item gone; a closed sale; a sale whose
 *    closing R17 would ask about, or a move of a gift R15 flags at its own year; a main-home sale while the plan carries
 *    another; a sale moved earlier; a year outside the plan's years; a gift moved into a year R15 flags.
 *  - spending style (schema version 15, the reacting-spending plan's KTD11): the shared writer below
 *    ({@link withSpendingStyle}) puts the lever's rule on the copy, every setting as the lever holds it, or strips the
 *    key for the explicit none. The hold figure is never written: it is a fact of the plan, kept on the copy as the plan
 *    has it (R19). Nothing is refused here: a copy holding a style it cannot build (no budget and no hold figure) is
 *    intake's to read, never the lever's (KTD14).
 *  - stock fall (schema version 19, U21): one company's stock falls today, by half or to zero, in every account that
 *    holds it ({@link stockFall}). The line's dollars, the account's balance and its cost basis move together: cutting the
 *    line alone loses no money (a line only weighs the mix, insight 173), and cutting the balance alone leaves the mix too
 *    heavy in stock. Refused by name: a stock the plan no longer holds, one whose cost basis is blank on a brokerage
 *    account, and a fall that leaves a household still working with no savings to test.
 *  - later stop (schema version 24): who works past the first stop, for how long, at which pay and with which cover, or
 *    neither, written on the copy exactly as the Profile card writes it (`laterStop`, or `stopTogether`; with stops entered,
 *    neither is the two stops in one year, and the saved answer stays). It runs only
 *    while both people work (`laterStopFor`'s own rule), so a household with one worker is refused by name, never run as
 *    if the lever were absent.
 *  - new income (schema version 24): the lever's whole stream joins the END of the copy's list (the plan's own streams
 *    keep their places), under the id it was kept with. Refused by name where a stream on the copy already holds that
 *    id: Apply wrote it into the plan, and a second run would pay it twice.
 *  - new account (schema version 24): the lever's whole account joins the END of the copy's list (a stock fall finds
 *    accounts by their place on the plan), at a balance of $0 with deposits only. Refused by name: an id the copy already
 *    holds, an owner who isn't working (their deposits would compile to nothing), and a second owner's HSA (the run holds
 *    one HSA owner). Its deposits join the family ceilings' check. Every new account is applied BEFORE the other levers,
 *    whatever the bundle's order, so a mix lever writes its split on it too.
 *  - loan (schema version 27): one of the plan's loans, by its id, with a higher payment, an earlier payoff year, or both,
 *    in its own place in the list ({@link changeLoan}, the tray's own rule). Refused by name: a loan gone, a payment the
 *    plan now meets or passes, a year after the loan already ends, an end before the balance's own year or the plan's
 *    first year, and a higher payment on a balance read before that first year: part of the loan would go at no cost.
 *  - new loan (schema version 27): the lever's whole loan joins the END of the copy's list (the money picture names a loan
 *    by its place). Its payments are charged; the money borrowed is spent, so no account moves. Refused by name: an id the
 *    copy already holds, a payment that never pays it off, and a loan that starts before the plan's first year.
 *  - new purchase (schema version 35): the lever's whole purchase joins the END of the copy's list, in its own calendar year.
 *    Refused by name: an id the copy already holds, and a first year before the plan's first or after its last, for a repeat
 *    too. He has not made this purchase, so a year the plan never charges would show better odds and say nothing.
 *  - set withdrawals (schema version 47): the whole list, or none, written on the copy ({@link withSetWithdrawals}). Refused by
 *    name, for the ones the plan does not already hold: one that B9 could take in no year of the plan (over before it starts, after it
 *    ends, or all of it before the year someone turns 60). One already running keeps the years it has left.
 * A lever whose line, account or loan is gone is refused by name, never re-targeted (R21). A bundle holding two levers of one
 * kind on one target is refused (the codec refuses it in a kept what-if; a live bundle is checked here).
 */
import { commitBudgetPatch } from '@budget/budgetToSpending'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import type { ScenarioDraft } from '@store/memoryModel'
import type {
  BudgetLineItem,
  DrawdownOrderKey,
  DrawdownPolicy,
  EnteredAccount,
  HoldingV17,
  KeptWhatIfV6,
  LoanRecord,
  OneTimeInflow,
  OneTimeInflowKind,
  ConversionLine,
  RothConversionPlan,
  SpendingStyleV15,
  WhatIfLaterStopV24,
  WhatIfLeverKind,
  WhatIfLeverV6,
  WhatIfStockFall,
  SimulationParams,
} from '@shared/model'
import { oneTimeFlagged, oneTimeFlagKind } from '@store/staleness'
import { isRothLinePlan, isRothStretches, rothStretches, sameRothConversionPlan, type RothConversionStretch } from '@shared/model'
import { buildControlPreviewParams, isDateRoute, isWorkingOwner, oneTimeYearRange } from './intakeMap'
import { bothWork, typedStopsFor, withoutLaterStop, withStopsMoved } from './laterStop'
import { linePlanHasLineYear } from './conversionLines'
import { changeLoan, loanProblems, type LoanChangeProblem } from './loanSchedule'
import { singleStockPositions } from './householdMix'
import { asksSaleClosedBySave, inOneTimeYearRange } from './oneTimeInflow'
import { inheritedOwnerOf, isInheritedAccount } from './inheritedIra'
import { inheritedLastYear } from '@engine/inheritedRmd'
import { withPurchases } from './purchases'
import { withoutSale, withSaleMoved } from './saleCosts'
import { accountField, depositCeilingOf, depositStepField, isEmployerPlanKind, takesDeposits, validateDraft } from './sanity'
import { sameSetWithdrawal, setWithdrawalNever, setWithdrawalOpens, withSetWithdrawals } from './setWithdrawals'

// ---------------------------------------------------------------------------
// The lever writers — the one write of each lever, shared by the front-room sheets (`src/ui/editorSheets.tsx`),
// `applyBundle` and U15's Apply. Each is the expression the sheet held inline, moved here byte-identical.
// ---------------------------------------------------------------------------

/** The budget's commit: the items and the reconciled total in ONE write (insight 058). The OOP figure is the draft's
 *  own, so a caller inside `model.update` reads the store's CURRENT draft (insight 036). */
export function withBudgetItems(d: ScenarioDraft, items: readonly BudgetLineItem[]): ScenarioDraft {
  return { ...d, ...commitBudgetPatch(items, d.health.oopMedicalAnnual) }
}

/** Back to a single number: the budget returns to strictly-undefined and the total keeps its last reconciled value
 *  (build-gate 2 — never `budget: []`). */
export function withoutBudget(d: ScenarioDraft): ScenarioDraft {
  return { ...d, budget: undefined }
}

/** The withdrawal order: ONE atomic write keeps the 'custom' ⟺ order biconditional (the codec re-proves it at Save;
 *  validateParams re-proves it at every run — the two-gate rule's write half). */
export function withDrawdownPolicy(
  d: ScenarioDraft,
  policy: DrawdownPolicy,
  order: readonly DrawdownOrderKey[] | undefined,
): ScenarioDraft {
  const { drawdownOrder: _order, ...rest } = d
  return { ...rest, drawdownPolicy: policy, ...(order !== undefined ? { drawdownOrder: order } : {}) }
}

/** The Roth plan: set it, or strip the KEY (absence ≡ no conversions ≡ reduce-to-spine — never an undefined-valued
 *  slot a JSON write would null, DND/009). */
export function withRothConversion(d: ScenarioDraft, plan: RothConversionPlan | undefined): ScenarioDraft {
  if (plan !== undefined) return { ...d, rothConversion: plan }
  const { rothConversion: _plan, ...rest } = d
  return rest
}

/** The spending style (schema version 15, the reacting-spending plan's KTD11): set it whole, or strip the KEY (absence ≡
 *  keeps pace with inflation, R3; never an undefined-valued slot a JSON write would null, DND/009). Exactly one key moves:
 *  the hold figure is a fact of the plan and stays as it is, kept when the style goes back to keeping pace (KTD11). */
export function withSpendingStyle(d: ScenarioDraft, style: SpendingStyleV15 | undefined): ScenarioDraft {
  if (style !== undefined) return { ...d, spendingStyle: style }
  const { spendingStyle: _style, ...rest } = d
  return rest
}

/** THE SINGLE-KEY WRITE FENCE (insight 058): exactly one key moves — the literal `true`, or the key STRIPPED (absence ≡
 *  the statutory reverted regime — never `false`, DND/009). */
export function withEnhancedSubsidies(d: ScenarioDraft, enhanced: boolean): ScenarioDraft {
  const { enhancedSubsidies: _regime, ...rest } = d
  return enhanced ? { ...rest, enhancedSubsidies: true } : rest
}

/** The kept what-ifs list (Act 6 · RC5, the plan list): set it, or strip the KEY when empty (absence ≡ none kept, the
 *  codec's own reading; never `[]` beside an absent list, which would read as an edit to the disk compare). */
export function withKeptWhatIfs(d: ScenarioDraft, list: readonly KeptWhatIfV6[]): ScenarioDraft {
  if (list.length > 0) return { ...d, keptWhatIfs: list }
  const { keptWhatIfs: _list, ...rest } = d
  return rest
}

/** The one-time money list (gap 5's KTD2; the one-time what-if plan's KTD3): set it, or strip the KEY when empty (absence
 *  ≡ none, the shape the builders and the codec read; never `[]`). Profile's Delete (`deleteOneTime`) writes through it,
 *  so a what-if that leaves an item out writes exactly what Delete writes. */
export function withOneTimeInflows(d: ScenarioDraft, list: readonly OneTimeInflow[]): ScenarioDraft {
  if (list.length > 0) return { ...d, oneTimeInflows: list }
  const { oneTimeInflows: _list, ...rest } = d
  return rest
}

/** The loans list (gap 4's U7): set it, or strip the KEY when empty (never `[]`). Profile's loan drawer writes through it. */
export function withLoans(d: ScenarioDraft, list: readonly LoanRecord[]): ScenarioDraft {
  if (list.length > 0) return { ...d, loans: list }
  const { loans: _list, ...rest } = d
  return rest
}

// ---------------------------------------------------------------------------
// applyBundle
// ---------------------------------------------------------------------------

/** Why a bundle cannot run on this plan, by name (the rail says it in words, U15; a kept what-if says it, U16). */
export type WhatIfRefusal =
  | { readonly kind: 'duplicate-target'; readonly lever: WhatIfLeverKind; readonly target: string }
  | { readonly kind: 'stop-year-all-retired' }
  | { readonly kind: 'stop-year-outside-window'; readonly calendarYear: number; readonly offsetYears: number }
  | { readonly kind: 'line-gone'; readonly lineId: string }
  /** A replaced line whose plan line now repeats on a different schedule than the one stored (gap 4's KTD13). */
  | { readonly kind: 'line-repeat-changed'; readonly lineId: string }
  /** A replaced line that repeats, whose plan line now starts in a different year than the one stored: the replace writes
   *  the stored window, so the what-if's charge years would shift (gap 4's review, leftover (a)). */
  | { readonly kind: 'line-start-changed'; readonly lineId: string }
  | { readonly kind: 'line-already-there'; readonly lineId: string }
  | { readonly kind: 'spending-no-budget' }
  | { readonly kind: 'spending-total-on-budget' }
  | { readonly kind: 'budget-dropped' }
  | { readonly kind: 'account-gone'; readonly accountId: string }
  | { readonly kind: 'deposits-kind-takes-none'; readonly accountId: string }
  | { readonly kind: 'deposits-owner-not-working'; readonly accountId: string }
  | { readonly kind: 'deposits-field-not-on-kind'; readonly accountId: string; readonly field: 'employerMatchAnnual' | 'hsaEmployerAnnual' }
  | {
      readonly kind: 'deposits-over-limit'
      readonly accountId: string
      readonly rule: string
      /** The later year that goes over, where a dated deposit change starts in it; absent for the plan's first year. */
      readonly year?: string
    }
  | { readonly kind: 'person-gone'; readonly personIndex: number }
  | { readonly kind: 'claim-age-already-claimed'; readonly personIndex: number }
  | { readonly kind: 'claim-age-in-the-past'; readonly personIndex: number; readonly claimAge: number }
  | { readonly kind: 'pace-not-inherited'; readonly accountId: string }
  | { readonly kind: 'pace-year-outside'; readonly accountId: string; readonly lastYear: number }
  // The one-time lever's seven (the one-time what-if plan's KTD6). Each carries the item's id; every one but `gone` its
  // name too (a kept what-if can name two sales), and each what its words need.
  /** No item on the plan holds the lever's id (R6: a kept what-if may outlive its item). */
  | { readonly kind: 'one-time-gone'; readonly itemId: string }
  /** A home sale saved as closed: its money is in the balances and its tax still counts (R9). */
  | { readonly kind: 'one-time-sale-closed'; readonly itemId: string; readonly name: string }
  /** An item whose money may already be in the balances (R9): any change to a sale R17 would ask about, or a move of a
   *  gift R15 flags at its own year. `itemKind` picks the words: a gift's ask whether its money came, a sale's whether
   *  it closed. */
  | {
      readonly kind: 'one-time-unsettled'
      readonly itemId: string
      readonly name: string
      readonly itemKind: OneTimeInflowKind
      readonly year: number
      readonly balancesYear: number
    }
  /** Any change to a main-home sale while the plan carries another (R13); `otherName` is the first other one's. */
  | { readonly kind: 'one-time-main-homes'; readonly itemId: string; readonly name: string; readonly otherName: string }
  /** A sale moved to a year before its own (R14); `saleYear` is its own year. */
  | { readonly kind: 'one-time-sale-earlier'; readonly itemId: string; readonly name: string; readonly year: number; readonly saleYear: number }
  /** A move outside the plan's years (R10). `firstYear` is the first year the item may move to
   *  ({@link oneTimeMoveFirstYear}), `lastYear` the plan's last (undefined while an age is unknown); `itemKind` and
   *  `itemYear`, the item's own year, pick the words (a sale's say it moves only after its own year). */
  | {
      readonly kind: 'one-time-year-outside'
      readonly itemId: string
      readonly name: string
      readonly itemKind: OneTimeInflowKind
      readonly itemYear: number
      readonly year: number
      readonly firstYear: number
      readonly lastYear: number | undefined
    }
  /** A gift moved into a year R15 flags against the balances' year (R8): in or before it, so its money may already be
   *  in them. Only a gift reaches it (a sale meets R9 and R14 first, which put its new year after the balances'). */
  | { readonly kind: 'one-time-year-in-balances'; readonly itemId: string; readonly name: string; readonly year: number; readonly balancesYear: number }
  /** A Roth plan that fills to a line no year of its window has in the copy's own run (gap 6's KTD12): the engine would
   *  convert $0 in every year, so the what-if is refused by name rather than run as a plan that does nothing. `firstYear`
   *  and `lastYear` are the window's calendar years. */
  | { readonly kind: 'roth-line-absent'; readonly line: ConversionLine; readonly firstYear: number; readonly lastYear: number }
  | StockFallRefusal
  /** A later-stop lever on a plan where fewer than two people work: there is no first stop to work past. */
  | { readonly kind: 'later-stop-one-works' }
  /** A new-income lever whose stream the plan already holds (Apply wrote it): a second copy would pay it twice. */
  | { readonly kind: 'income-already-there'; readonly incomeId: string }
  /** A new-account lever whose account the plan already holds (Apply wrote it). */
  | { readonly kind: 'account-already-there'; readonly accountId: string }
  /** A new account whose owner no longer works: it takes deposits only, and theirs would compile to nothing. */
  | { readonly kind: 'new-account-owner-not-working'; readonly accountId: string; /** On a plan of one person. */ readonly forOne?: true }
  /** A new HSA where the other person already has one: the run holds one HSA owner. */
  | { readonly kind: 'new-account-second-hsa'; readonly accountId: string }
  | { readonly kind: 'loan-gone'; readonly loanId: string }
  /** A loan lever the plan's loan no longer allows ({@link changeLoan}), naming the loan. */
  | { readonly kind: 'loan-change'; readonly loanId: string; readonly name: string; readonly problem: LoanChangeProblem }
  /** A new-loan lever whose loan the plan already holds (Apply wrote it): a second copy would pay it twice. */
  | { readonly kind: 'loan-already-there'; readonly loanId: string }
  /** A new loan its own payment never pays off (the form refuses it first). */
  | { readonly kind: 'new-loan-unpayable'; readonly loanId: string }
  /** An added loan that starts before the plan's first year, so its first payments would be charged to no year. */
  | { readonly kind: 'new-loan-before-plan'; readonly loanId: string }
  /** A new-purchase lever whose purchase the plan already holds (Apply wrote it): a second copy would charge it twice. */
  | { readonly kind: 'purchase-already-there'; readonly purchaseId: string }
  /** An added purchase whose first year is before the plan's first, or after its last: that payment would be charged to no
   *  year. `repeats` picks the words (a repeat "starts in" its year). */
  | { readonly kind: 'new-purchase-before-plan' | 'new-purchase-after-plan'; readonly purchaseId: string; readonly name: string; readonly year: number; readonly repeats: boolean }

  /** A set withdrawal the what-if chose that no year of the plan can take. `personIndex`, `opens`: who turns 60, and when. */
  | { readonly kind: 'set-withdrawal-never'; readonly why: 'ended' | 'after-plan' }
  | { readonly kind: 'set-withdrawal-under-60'; readonly personIndex: number; readonly name: string | undefined; readonly opens: number }

/** Why a single stock's fall can't run (U21), each naming the stock. */
export type StockFallRefusal =
  /** No account holds it as a single stock any more (sold, or now answered as a fund). */
  | { readonly kind: 'stock-gone'; readonly ticker: string }
  /** A brokerage account holds it with no cost basis of its own: the gain left after the fall can't be worked out, and
   *  the account's average is not that stock's. */
  | { readonly kind: 'stock-basis-blank'; readonly ticker: string }
  /** Someone still works and the fall takes every dollar saved: the date search needs savings to test. */
  | { readonly kind: 'stock-fall-empties'; readonly ticker: string }

/** An applied bundle: the copy, and the stop-year lever's offset (absent with no stop lever: the run uses the plan's
 *  own base offset). `editParams`: an edit of the copy's built run for what the copy can't carry, a stock's fall today
 *  alone ({@link withLostToday}); absent with none. */
export type AppliedBundle =
  | { readonly ok: true; readonly draft: ScenarioDraft; readonly stopOffsetYears?: number; readonly editParams?: (params: SimulationParams) => SimulationParams }
  | { readonly ok: false; readonly refusal: WhatIfRefusal }

type LeverOf<K extends WhatIfLeverKind> = Extract<WhatIfLeverV6, { readonly kind: K }>

/** The working state one bundle threads through its arms. The spending lines are collected and committed once after
 *  every arm has run. */
interface Working {
  draft: ScenarioDraft
  /** The draft `applyBundle` was handed, the plan's own: what an arm reads when its rule must not depend on the order of
   *  a bundle's levers (the one-time arm's main-home count, KTD4). */
  readonly plan: ScenarioDraft
  /** The calendar year the balances on screen are as of (`applyBundle`'s required clock). */
  readonly balancesYear: number
  stopOffsetYears?: number
  /** The later-stop lever's choice, for the stops written once after every arm ({@link withStopsMoved}). */
  laterChoice?: WhatIfLaterStopV24
  /** The copy's lines while line levers apply; `undefined` until the first line lever. */
  lines?: BudgetLineItem[]
  /** Account indices a deposits lever wrote (the fields the ceiling rule then judges). */
  readonly depositIndices: number[]
  /** What the bundle's stock falls took off the savings, together. */
  lostToday: number
}

type Arm<K extends WhatIfLeverKind> = (w: Working, lever: LeverOf<K>) => WhatIfRefusal | null

/** Each lever's target inside a bundle: two levers of one kind on one target is a refusal. */
const TARGET: { readonly [K in WhatIfLeverKind]: (lever: LeverOf<K>) => string } = {
  'stop-year': () => 'household',
  spending: (l) => (l.op === 'total' ? 'total' : `line:${l.op === 'remove' ? l.lineId : l.line.id}`),
  deposits: (l) => `account:${l.accountId}`,
  mix: () => 'household',
  roth: () => 'household',
  'withdrawal-order': () => 'household',
  'claim-age': (l) => `person:${l.personIndex}`,
  'aca-subsidy': () => 'household',
  'inherited-pace': (l) => `account:${l.accountId}`,
  'one-time-inflow': (l) => `item:${l.itemId}`,
  'spending-style': () => 'household',
  'stock-fall': (l) => `ticker:${l.ticker}`,
  'later-stop': () => 'household',
  'new-income': (l) => `income:${l.stream.id}`,
  'new-account': (l) => `account:${l.account.id}`,
  loan: (l) => `loan:${l.loanId}`,
  'new-loan': (l) => `loan:${l.loan.id}`,
  'new-purchase': (l) => `purchase:${l.purchase.id}`,
  'set-withdrawals': () => 'household',
}

/** The first calendar year a one-time item may move to (the one-time what-if plan's KTD5): the first year R15's rule
 *  leaves unflagged for the item against the balances' year, asked year by year from the plan's first year (never
 *  written as the balances' year plus one), and for a home sale also after its own year (R14). The arm's year words
 *  read it, and the tray's offer reads the same rule. */
export function oneTimeMoveFirstYear(draft: ScenarioDraft, item: OneTimeInflow, balancesYear: number): number {
  const flag = oneTimeFlagKind(item)
  let year = item.kind === 'homeSale' ? Math.max(draft.startCalendarYear, item.year + 1) : draft.startCalendarYear
  while (oneTimeFlagged(flag, year, balancesYear)) year += 1
  return year
}

/** Does a one-time lever change its item? A leave-out does; a move only to a year other than the item's own (R14: a kept
 *  move whose item has since been re-dated to that year on the Income page is no change). ONE rule: the arm applies it as
 *  no change, and the tray's notes and Apply's line say nothing of a move it is not (the whole-file review, round 1). */
export const oneTimeLeverChanges = (item: Pick<OneTimeInflow, 'year'>, lever: LeverOf<'one-time-inflow'>): boolean =>
  lever.op === 'leave-out' || lever.year !== item.year

/** What a one-time item shuts before any year is read (KTD4's checks 2 to 4, in that order), or null where every change is
 *  open (a sale's move still only later, R14). ONE rule: the arm refuses by it and the tray offers by it (KTD5,
 *  `oneTimeOffers` in `src/ui/workbench/railChrome.ts`), so the tray never offers a choice the arm refuses.
 *  - `sale-closed`: a home sale saved as closed; its money is in the balances and its tax still counts (R9). No change.
 *  - `unsettled`: money that may already be in the balances (R9). A sale R17 would ask about, whatever it keeps (its
 *    closing is in question, so its tax may still be owed): no change. A gift R15 flags at its own year: `leaveOut` stays
 *    open, since leaving it out never counts it twice, while moving it past the balances' year would turn off its flag
 *    with the money maybe still there.
 *  - `main-homes`: a main-home sale while the plan carries another (R13). No change.
 *  `plan` is the draft `applyBundle` was handed, the plan's own: the main-home count never reads a copy that earlier
 *  levers changed, so the order of a bundle's levers never changes the result. Exhaustive over the kind (insight 147). */
export type OneTimeShut =
  | { readonly kind: 'sale-closed' }
  | { readonly kind: 'unsettled'; readonly leaveOut: boolean }
  | { readonly kind: 'main-homes'; readonly otherName: string }

export function oneTimeShut(plan: ScenarioDraft, item: OneTimeInflow, balancesYear: number): OneTimeShut | null {
  switch (item.kind) {
    case 'gift':
      return oneTimeFlagged(oneTimeFlagKind(item), item.year, balancesYear) ? { kind: 'unsettled', leaveOut: true } : null
    case 'homeSale': {
      // Closed first: R15's flag kind calls a closed sale `sale-tax`, and no change to it is ever open.
      if (item.closed === true) return { kind: 'sale-closed' }
      if (asksSaleClosedBySave(item.year, balancesYear)) return { kind: 'unsettled', leaveOut: false }
      if (item.mainHome) {
        const other = (plan.oneTimeInflows ?? []).find((o) => o.id !== item.id && o.kind === 'homeSale' && o.mainHome)
        if (other !== undefined) return { kind: 'main-homes', otherName: other.name }
      }
      return null
    }
    default: {
      const _exhaustive: never = item
      return _exhaustive
    }
  }
}

/** What a one-time lever is refused before the year checks (KTD4's checks 2 to 5, in that order), or null: the item's
 *  shut choices ({@link oneTimeShut}), then a sale's move to a year before its own (R14: the answers about living there and
 *  what is kept hold for the sale's year and later, never earlier). */
function oneTimeKindRefusal(w: Working, item: OneTimeInflow, lever: LeverOf<'one-time-inflow'>): WhatIfRefusal | null {
  const named = { itemId: item.id, name: item.name }
  const shut = oneTimeShut(w.plan, item, w.balancesYear)
  if (shut?.kind === 'sale-closed') return { kind: 'one-time-sale-closed', ...named }
  if (shut?.kind === 'unsettled' && !(shut.leaveOut && lever.op === 'leave-out')) {
    return { kind: 'one-time-unsettled', ...named, itemKind: item.kind, year: item.year, balancesYear: w.balancesYear }
  }
  if (shut?.kind === 'main-homes') return { kind: 'one-time-main-homes', ...named, otherName: shut.otherName }
  if (item.kind === 'homeSale' && lever.op === 'move' && lever.year < item.year) {
    return { kind: 'one-time-sale-earlier', ...named, year: lever.year, saleYear: item.year }
  }
  return null
}

/** What is left of a dollar of the stock after each fall. */
const STOCK_FALL_KEEPS: Readonly<Record<WhatIfStockFall, number>> = { half: 0.5, zero: 0 }

/** A fall worked out: the accounts after it, what it took off the savings, and the part of the stock's cost basis it left
 *  above the stock's new value (a loss on paper, which the plan never sets against another gain). */
export type StockFallOutcome =
  | { readonly ok: true; readonly accounts: readonly EnteredAccount[]; readonly lost: number; readonly unusedLoss: number }
  | { readonly ok: false; readonly refusal: StockFallRefusal }

/**
 * One company's stock falls today, in every account of `copy` that holds it on `plan`. ONE rule: the arm runs it, the tray
 * offers by it and the row's note reads its dollars, so the tray never offers a fall the arm refuses.
 *
 * The stock is found on `plan`, the plan's own draft, never on the copy: a mix lever earlier in the bundle takes the lines
 * off the copy, and the order of a bundle's levers must not change the result. Its dollars come off the copy's balance,
 * and off the copy's line where the copy still has one.
 */
export function stockFall(plan: ScenarioDraft, copy: ScenarioDraft, ticker: string, to: WhatIfStockFall): StockFallOutcome {
  const keeps = STOCK_FALL_KEEPS[to]
  const held = singleStockPositions(plan).filter((p) => p.ticker === ticker)
  if (held.length === 0) return { ok: false, refusal: { kind: 'stock-gone', ticker } }
  const accounts = [...copy.enteredAccounts]
  let lost = 0
  let unusedLoss = 0
  for (const at of new Set(held.map((p) => p.accountIndex))) {
    const from = plan.enteredAccounts[at]!
    const isStock = (h: HoldingV17) => h.kind === 'fund' && h.ticker === ticker
    // The stock's own paper loss in this account. The basis it keeps is capped at its new value: left whole, the loss
    // would hide the other funds' gain, since the engine reads one basis for the account.
    let loss = 0
    if (from.kind === 'brokerage') {
      for (const p of from.holdings?.filter(isStock) ?? [from]) {
        const basis = p.kind === 'cash' ? undefined : p.basis
        if (basis === undefined) return { ok: false, refusal: { kind: 'stock-basis-blank', ticker } }
        // An account that holds the stock has its balance (`singleStockPositions` skips one still owed).
        loss += Math.max(0, basis - (p.valueToday ?? 0) * keeps)
      }
    }
    const cut = held.filter((p) => p.accountIndex === at).reduce((s, p) => s + p.dollars, 0) * (1 - keeps)
    const { holdings, ...account } = accounts[at]!
    const was = account.valueToday ?? 0
    const lines = holdings?.map((h): HoldingV17 => {
      if (h.kind !== 'fund' || h.ticker !== ticker) return h
      const valueToday = h.valueToday * keeps
      return { ...h, valueToday, ...(h.basis !== undefined ? { basis: Math.min(h.basis, valueToday) } : {}) }
    })
    // Lines that all reach $0 give no mix to read, which would hold the whole what-if for a fact nobody owes: such an
    // account goes on as the one stock, at $0.
    const emptied = lines !== undefined && !lines.some((h) => h.valueToday > 0)
    const valueToday = emptied ? 0 : Math.max(0, was - cut)
    // Typed 1099 figures become rates over their own December balance (`formRates`). Scaled with the account, they keep the
    // dollars the form shows: the other funds go on paying theirs, and a fall never lowers the tax on dividends it didn't touch.
    const form = account.yieldForm
    accounts[at] = {
      ...account,
      ...(lines === undefined ? {} : emptied ? { ticker } : { holdings: lines }),
      valueToday,
      ...(account.basis !== undefined ? { basis: Math.max(0, account.basis - loss) } : {}),
      ...(form !== undefined && valueToday > 0 ? { yieldForm: { ...form, decemberBalance: form.decemberBalance * (valueToday / was) } } : {}),
    }
    lost += cut
    unusedLoss += loss
  }
  // The date route has no answer on no savings (`missingFacts`' own rule): said here by name, never as a fact still owed.
  if (isDateRoute(copy) && !(accounts.reduce((s, a) => s + (a.valueToday ?? 0), 0) >= 1)) return { ok: false, refusal: { kind: 'stock-fall-empties', ticker } }
  return { ok: true, accounts, lost, unusedLoss }
}

const ARMS: { readonly [K in WhatIfLeverKind]: Arm<K> } = {
  'stop-year': (w, l) => {
    if (!isDateRoute(w.draft)) return { kind: 'stop-year-all-retired' }
    const offsetYears = l.calendarYear - w.draft.startCalendarYear
    if (!Number.isInteger(offsetYears) || offsetYears < 0 || offsetYears > DATE_OFFSET_WINDOW_TOP) {
      return { kind: 'stop-year-outside-window', calendarYear: l.calendarYear, offsetYears }
    }
    w.stopOffsetYears = offsetYears
    return null
  },
  spending: (w, l) => {
    const budget = w.draft.budget
    if (l.op === 'total') {
      if (budget !== undefined) return { kind: 'spending-total-on-budget' }
      // The tray's row is "dollars a year", so the figure lands under "Each year", the unit it came in (milestone 3's
      // review, round 3: under an untapped default month, the Living drawer's next open read it as the period gate's
      // receipt and saved a figure typed there 12 times over; `periodGateTrips`).
      w.draft = { ...w.draft, annualSpendingReal: l.annualSpendingReal, spendEntryPeriod: 'year' }
      return null
    }
    if (budget === undefined) return l.op === 'add' ? { kind: 'spending-no-budget' } : { kind: 'line-gone', lineId: l.op === 'remove' ? l.lineId : l.line.id }
    const lines = (w.lines ??= [...budget])
    const id = l.op === 'remove' ? l.lineId : l.line.id
    const at = lines.findIndex((line) => line.id === id)
    if (l.op === 'add') {
      if (at !== -1) return { kind: 'line-already-there', lineId: id }
      lines.push(l.line)
      return null
    }
    if (at === -1) return { kind: 'line-gone', lineId: id }
    if (l.op === 'replace') {
      // Gap 4's KTD13: the tray edits neither a line's repeat nor its rate. The rate follows the LIVE plan line, never
      // the one stored when the lever was kept (insight 167: an amount means the same under every rate choice). A
      // repeat changes what the amount means (per occurrence, not per year), so a plan line whose repeat has moved
      // since is refused by name: an old amount under a new repeat would run several times too low, the rosy side.
      const live = lines[at]!
      if (live.everyYears !== l.line.everyYears) return { kind: 'line-repeat-changed', lineId: id }
      // The replace writes the STORED window (gap 2's behaviour). For a line that repeats, the start sets which years
      // it is charged in, so a plan line whose start has moved since would shift every charge: a car kept at start 3,
      // every 5 years, against a plan line now at 0 charges 3, 8, 13 for 0, 5, 10, later and fewer in the horizon
      // (rosy). Refused by name; a line that does not repeat keeps gap 2's stale window, where the phase is moot.
      if (live.everyYears !== undefined && live.startYear !== l.line.startYear) return { kind: 'line-start-changed', lineId: id }
      const { growthRate: _stored, ...kept } = l.line
      lines[at] = live.growthRate !== undefined ? { ...kept, growthRate: live.growthRate } : kept
    } else lines.splice(at, 1)
    return null
  },
  deposits: (w, l) => {
    const at = w.draft.enteredAccounts.findIndex((a) => a.id === l.accountId)
    if (at === -1) return { kind: 'account-gone', accountId: l.accountId }
    const account = w.draft.enteredAccounts[at]!
    // KTD20: a kind that takes no deposits refuses the lever by its kind (a kept what-if can name an account whose kind
    // was changed since, so the rail's offers skipping it is not enough).
    if (!takesDeposits(account.kind)) return { kind: 'deposits-kind-takes-none', accountId: l.accountId }
    // KTD15: a retired owner's deposits compile to nothing, so no deposits lever applies to their accounts.
    if (!isWorkingOwner(w.draft, account.ownerIndex)) return { kind: 'deposits-owner-not-working', accountId: l.accountId }
    // An override the account's kind cannot carry would be silently inert in the run (the builder reads the match on
    // employer plans only, the employer's HSA dollar on an HSA only).
    if (l.employerMatchAnnual !== undefined && !isEmployerPlanKind(account.kind)) {
      return { kind: 'deposits-field-not-on-kind', accountId: l.accountId, field: 'employerMatchAnnual' }
    }
    if (l.hsaEmployerAnnual !== undefined && account.kind !== 'hsa') {
      return { kind: 'deposits-field-not-on-kind', accountId: l.accountId, field: 'hsaEmployerAnnual' }
    }
    const next: EnteredAccount = {
      ...account,
      annualContribution: l.annualContribution,
      ...(l.employerMatchAnnual !== undefined ? { employerMatchAnnual: l.employerMatchAnnual } : {}),
      ...(l.hsaEmployerAnnual !== undefined ? { hsaEmployerAnnual: l.hsaEmployerAnnual } : {}),
    }
    w.draft = { ...w.draft, enteredAccounts: w.draft.enteredAccounts.map((a, i) => (i === at ? next : a)) }
    w.depositIndices.push(at)
    return null
  },
  mix: (w, l) => {
    const manualBlend = { kind: 'exact', stockPct: l.stockPct, bondPct: l.bondPct, cashPct: l.cashPct } as const
    // One mix for life: a plan whose mix shifts drops its path on the copy (the tray says so, `trayMixHoldsOne`).
    const { mixPath: _path, ...held } = w.draft
    w.draft = {
      ...held,
      enteredAccounts: w.draft.enteredAccounts.map((a) => {
        const { ticker: _ticker, holdings: _holdings, yieldForm: _form, ...rest } = a
        return { ...rest, manualBlend }
      }),
    }
    return null
  },
  roth: (w, l) => {
    w.draft = withRothConversion(w.draft, l.conversion.kind === 'plan' ? l.conversion.plan : undefined)
    return null
  },
  'withdrawal-order': (w, l) => {
    w.draft = withDrawdownPolicy(w.draft, l.policy, l.policy === 'custom' ? l.drawdownOrder : undefined)
    return null
  },
  'claim-age': (w, l) => {
    const person = w.draft.people[l.personIndex]
    if (person === undefined) return { kind: 'person-gone', personIndex: l.personIndex }
    const age = person.currentAge
    if (age !== undefined && person.socialSecurityClaimAge !== undefined && age >= person.socialSecurityClaimAge) {
      return { kind: 'claim-age-already-claimed', personIndex: l.personIndex }
    }
    if (age !== undefined && l.claimAge < age) return { kind: 'claim-age-in-the-past', personIndex: l.personIndex, claimAge: l.claimAge }
    const people = w.draft.people.map((p, i) => (i === l.personIndex ? { ...p, socialSecurityClaimAge: l.claimAge } : p))
    w.draft = { ...w.draft, people: people as unknown as ScenarioDraft['people'] }
    return null
  },
  'aca-subsidy': (w, l) => {
    w.draft = withEnhancedSubsidies(w.draft, l.enhanced)
    return null
  },
  // Schema version 7 (U13; U17's tray offers it): the pace on the named inherited IRA's facts, refused by name where the
  // account is gone, is not an inherited IRA, or the chosen last year falls outside the asked year to the law's last.
  'inherited-pace': (w, l) => {
    const at = w.draft.enteredAccounts.findIndex((a) => a.id === l.accountId)
    if (at === -1) return { kind: 'account-gone', accountId: l.accountId }
    const account = w.draft.enteredAccounts[at]!
    if (!isInheritedAccount(account)) return { kind: 'pace-not-inherited', accountId: l.accountId }
    if (l.pace.kind === 'even-to-year') {
      const owner = inheritedOwnerOf(w.draft, account)
      const last = owner === undefined ? undefined : inheritedLastYear(owner)
      if (last === undefined || l.pace.lastYear < account.inherited.askedYear || l.pace.lastYear > last) {
        return { kind: 'pace-year-outside', accountId: l.accountId, lastYear: l.pace.lastYear }
      }
    }
    const next: EnteredAccount = { ...account, inherited: { ...account.inherited, pace: l.pace } }
    w.draft = { ...w.draft, enteredAccounts: w.draft.enteredAccounts.map((a, i) => (i === at ? next : a)) }
    return null
  },
  // Schema version 11 (the one-time what-if plan's U3): leave the named item out, or move it, on the copy's list, in
  // KTD4's order. Two levers never name one item (the target check), so the item is the same on the copy and the plan.
  'one-time-inflow': (w, l) => {
    const list = w.draft.oneTimeInflows ?? []
    const at = list.findIndex((item) => item.id === l.itemId)
    if (at === -1) return { kind: 'one-time-gone', itemId: l.itemId }
    const item = list[at]!
    // A move to its own year changes nothing, before any check (R14: a kept move whose item has since been re-dated to
    // that year on the Income page is no change, never a refusal).
    if (!oneTimeLeverChanges(item, l)) return null
    const refused = oneTimeKindRefusal(w, item, l)
    if (refused !== null) return refused
    if (l.op === 'leave-out') {
      // What goes with a home sale: its two yearly costs, and the early payoff of a loan it pays (`saleCosts.ts`).
      w.draft = withOneTimeInflows(item.kind === 'homeSale' ? withoutSale(w.draft, item) : w.draft, list.filter((_, i) => i !== at))
      return null
    }
    // R10, through the one range rule the drawer and the problems share.
    const range = oneTimeYearRange(w.draft)
    if (!inOneTimeYearRange(l.year, range)) {
      return {
        kind: 'one-time-year-outside',
        itemId: item.id,
        name: item.name,
        itemKind: item.kind,
        itemYear: item.year,
        year: l.year,
        firstYear: oneTimeMoveFirstYear(w.draft, item, w.balancesYear),
        lastYear: range.last,
      }
    }
    // R8: a year R15's rule flags against the balances on screen, whose money may already be in them. Only a gift gets
    // here with such a year (R9 and R14 put a sale's new year after the balances').
    if (oneTimeFlagged(oneTimeFlagKind(item), l.year, w.balancesYear)) {
      return { kind: 'one-time-year-in-balances', itemId: item.id, name: item.name, year: l.year, balancesYear: w.balancesYear }
    }
    // A new item at the same index with the same id, in a new list: the copy starts from the plan's own draft object.
    w.draft = withOneTimeInflows(item.kind === 'homeSale' ? withSaleMoved(w.draft, item, l.year) : w.draft, list.map((x, i) => (i === at ? { ...item, year: l.year } : x)))
    return null
  },
  // Schema version 15 (the reacting-spending plan's KTD11): the lever's rule on the copy, or the key stripped for none.
  'spending-style': (w, l) => {
    w.draft = withSpendingStyle(w.draft, l.choice.kind === 'rule' ? l.choice.rule : undefined)
    return null
  },
  // Schema version 19 (U21): one company's stock falls today, wherever the plan holds it.
  'stock-fall': (w, l) => {
    const out = stockFall(w.plan, w.draft, l.ticker, l.to)
    if (!out.ok) return out.refusal
    w.draft = { ...w.draft, enteredAccounts: out.accounts }
    w.lostToday += out.lost
    return null
  },
  // Schema version 24: the Profile card's own write (`buildLaterStop`), on the copy.
  'later-stop': (w, l) => {
    if (!bothWork(w.draft)) return { kind: 'later-stop-one-works' }
    w.laterChoice = l.choice
    const rest = withoutLaterStop(w.draft)
    if (l.choice.kind === 'together') {
      // With stops entered, the two stops say it, and what is saved about a later job stays, unread: trying stops never loses an answer.
      if (typedStopsFor(w.plan) === undefined) w.draft = { ...rest, stopTogether: true }
      return null
    }
    // A what-if kept before the plan answered when Retirement expenses start says nothing of it, so the plan's answer stands,
    // one its stops in a single year leave unread included.
    const starts = l.choice.laterStop.spendingStarts ?? w.draft.laterStop?.spendingStarts
    w.draft = { ...rest, laterStop: { ...l.choice.laterStop, ...(starts !== undefined ? { spendingStarts: starts } : {}) } }
    return null
  },
  // Schema version 24: the stream as kept, at the end of the copy's list.
  'new-income': (w, l) => {
    if (w.draft.incomeStreams.some((s) => s.id === l.stream.id)) return { kind: 'income-already-there', incomeId: l.stream.id }
    w.draft = { ...w.draft, incomeStreams: [...w.draft.incomeStreams, l.stream] }
    return null
  },
  // Schema version 24: the account as kept, at the end of the copy's list, its deposits under the ceilings' check.
  'new-account': (w, l) => {
    const accountId = l.account.id
    if (w.draft.enteredAccounts.some((a) => a.id === accountId)) return { kind: 'account-already-there', accountId }
    if (!isWorkingOwner(w.draft, l.account.ownerIndex)) return { kind: 'new-account-owner-not-working', accountId, ...(w.draft.people.length === 1 ? { forOne: true as const } : {}) }
    if (l.account.kind === 'hsa' && w.draft.enteredAccounts.some((a) => a.kind === 'hsa' && a.ownerIndex !== l.account.ownerIndex)) {
      return { kind: 'new-account-second-hsa', accountId }
    }
    w.draft = { ...w.draft, enteredAccounts: [...w.draft.enteredAccounts, l.account] }
    w.depositIndices.push(w.draft.enteredAccounts.length - 1)
    return null
  },
  // Schema version 27: one loan changed in its own place.
  loan: (w, l) => {
    const list = w.draft.loans ?? []
    const loan = list.find((x) => x.id === l.loanId)
    if (loan === undefined) return { kind: 'loan-gone', loanId: l.loanId }
    const out = changeLoan(loan, l, w.draft.startCalendarYear)
    if (!out.ok) return { kind: 'loan-change', loanId: loan.id, name: loan.name, problem: out.problem }
    w.draft = withLoans(w.draft, list.map((x) => (x.id === loan.id ? out.loan : x)))
    return null
  },
  // Schema version 27: the loan as kept, at the end of the copy's list; no account moves.
  'new-loan': (w, l) => {
    const list = w.draft.loans ?? []
    if (list.some((x) => x.id === l.loan.id)) return { kind: 'loan-already-there', loanId: l.loan.id }
    if (loanProblems(l.loan).length > 0) return { kind: 'new-loan-unpayable', loanId: l.loan.id }
    if (l.loan.balanceYear < w.draft.startCalendarYear) return { kind: 'new-loan-before-plan', loanId: l.loan.id }
    w.draft = withLoans(w.draft, [...list, l.loan])
    return null
  },
  // Schema version 35: the purchase as kept, at the end of the copy's list, in its own calendar year.
  'new-purchase': (w, l) => {
    const list = w.draft.purchases ?? []
    const { id, name, year, everyYears } = l.purchase
    if (list.some((x) => x.id === id)) return { kind: 'purchase-already-there', purchaseId: id }
    const { first, last } = oneTimeYearRange(w.draft)
    const named = { purchaseId: id, name, year, repeats: everyYears !== undefined }
    if (year < first) return { kind: 'new-purchase-before-plan', ...named }
    // The last year is unknown while an age is; the missing birth year already holds the run.
    if (last !== undefined && year > last) return { kind: 'new-purchase-after-plan', ...named }
    w.draft = withPurchases(w.draft, [...list, l.purchase])
    return null
  },
  // Schema version 47: the whole list, or the key stripped for none.
  'set-withdrawals': (w, l) => {
    const list = l.choice.kind === 'list' ? l.choice.list : []
    const { last } = oneTimeYearRange(w.draft)
    for (const one of list) {
      if ((w.plan.setWithdrawals ?? []).some((x) => sameSetWithdrawal(x, one))) continue
      const never = setWithdrawalNever(w.draft, one, last)
      if (never === 'under-60') {
        const { personIndex, year } = setWithdrawalOpens(w.draft, one)!
        return { kind: 'set-withdrawal-under-60', personIndex, name: w.draft.people[personIndex]?.name, opens: year }
      }
      if (never !== null) return { kind: 'set-withdrawal-never', why: never }
    }
    w.draft = withSetWithdrawals(w.draft, list)
    return null
  },
}

/** The loans a bundle's run pays: the plan's, with the bundle's own loan levers on them, and the payoffs a home sale's move
 *  takes along. The plan's own where a lever is
 *  refused (that what-if has no run to stand beside). Read by a screen that shows a run's loans as a schedule. */
export function loansUnder(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear: number): readonly LoanRecord[] | undefined {
  const out = applyBundle(draft, bundle.filter((l) => l.kind === 'loan' || l.kind === 'new-loan' || l.kind === 'one-time-inflow'), balancesYear)
  return out.ok ? out.draft.loans : draft.loans
}

/** The one-time list of a bundle's run, on {@link loansUnder}'s terms: net worth reads each home sale's year off it. */
export function oneTimeInflowsUnder(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear: number): readonly OneTimeInflow[] {
  const out = applyBundle(draft, bundle.filter((l) => l.kind === 'one-time-inflow'), balancesYear)
  return (out.ok ? out.draft.oneTimeInflows : draft.oneTimeInflows) ?? []
}

/** The deposits-ceiling rules of the family-wide draft rule (`validateDraft`). */
const CEILING_RULES: ReadonlySet<string> = new Set(['contribution-over-ceiling', 'additions-over-415c'])

/**
 * Apply a bundle to a copy of `draft`: the copy, or the first refusal by name. Never writes `draft`. An empty bundle
 * returns `draft` itself (the plan's own bytes for every build).
 *
 * `balancesYear` is the calendar year the balances on screen are as of (the UI resolves it once through
 * `oneTimeSaveYear`, `src/ui/resultSave.ts`). It is REQUIRED, never optional with a default, so a host that forgets it
 * fails typecheck rather than run a lever unguarded (the one-time what-if plan's KTD4). The one-time arm reads it: R15's
 * rule and R17's question, on the clock the drawers and the re-entry gate read.
 */
export function applyBundle(
  draft: ScenarioDraft,
  bundle: readonly WhatIfLeverV6[],
  balancesYear: number,
  /** The date route's crowned lifestyle offset, the run a what-if without a stop lever compiles at (KTD12's check reads
   *  that run's params). Ignored on the spine; absent on the date route with no stop lever, the check is skipped. */
  crownedOffsetYears?: number,
): AppliedBundle {
  const targets = new Set<string>()
  for (const lever of bundle) {
    const target = (TARGET[lever.kind] as (l: WhatIfLeverV6) => string)(lever)
    const key = `${lever.kind} ${target}`
    if (targets.has(key)) return { ok: false, refusal: { kind: 'duplicate-target', lever: lever.kind, target } }
    targets.add(key)
  }
  const w: Working = { draft, plan: draft, balancesYear, depositIndices: [], lostToday: 0 }
  // New accounts first, whatever the bundle's order: a mix lever rewrites every account on the copy, so [mix, account] and
  // [account, mix] would otherwise run two different what-ifs.
  // One-time levers next, in the plan's own list order: a sale's move takes the loan it pays off along, so [loan, sale] and
  // [sale, loan], or two sales either way round, would run two what-ifs too.
  const place = (l: WhatIfLeverV6): number => (l.kind === 'one-time-inflow' ? (draft.oneTimeInflows ?? []).findIndex((i) => i.id === l.itemId) : 0)
  const ordered = [
    ...bundle.filter((l) => l.kind === 'new-account'),
    ...bundle.filter((l) => l.kind === 'one-time-inflow').sort((a, b) => place(a) - place(b)),
    ...bundle.filter((l) => l.kind !== 'new-account' && l.kind !== 'one-time-inflow'),
  ]
  for (const lever of ordered) {
    const refusal = (ARMS[lever.kind] as Arm<WhatIfLeverKind>)(w, lever as never)
    if (refusal !== null) return { ok: false, refusal }
  }
  // The stops entered, moved once for both stop levers, before the checks below read the finished copy.
  if (w.stopOffsetYears !== undefined || w.laterChoice !== undefined) w.draft = withStopsMoved(w.draft, w.stopOffsetYears, w.laterChoice)
  if (w.lines !== undefined) {
    if (w.lines.length === 0) return { ok: false, refusal: { kind: 'budget-dropped' } }
    w.draft = withBudgetItems(w.draft, w.lines)
  }
  // Gap 6's KTD12: after every lever, on the copy's OWN built params (insight 081), a line plan must have its line in some
  // year of its window. The run is the one the what-if compiles: the stop lever's offset, else the plan's crowned one on
  // the date route (none there: no run to read, so no refusal; the tray's row reads its own crowned run).
  // A plan whose OWN line its own run already lacks is the plan's state, not this bundle's (the Roth row says so, and the
  // engine converts $0): a bundle is refused only where it chose the line plan (a Roth lever) or took the line away.
  const roth = w.draft.rothConversion
  const lines = roth === undefined ? [] : rothStretches(roth).filter(isRothLinePlan)
  if (bundle.length > 0 && lines.length > 0) {
    const offset = w.stopOffsetYears ?? crownedOffsetYears
    const runOf = (d: ScenarioDraft, at: number | undefined) => (isDateRoute(d) && at === undefined ? null : buildControlPreviewParams(d, at))
    // No params (no crowned run on the date route, or a copy that builds none): nothing to read, so no refusal.
    const params = runOf(w.draft, offset)
    const chosen = bundle.some((l) => l.kind === 'roth')
    // Stretch by stretch where a plan is a list, each on its own years. Every edit of a list writes the whole list, so a
    // stretch the plan already holds unchanged was not chosen here.
    const own = draft.rothConversion
    const listed = own !== undefined && roth !== undefined && (isRothStretches(own) || isRothStretches(roth))
    const kept = (s: RothConversionStretch): boolean => listed && rothStretches(own).some((o) => sameRothConversionPlan(o, s))
    const absent = params === null ? undefined : lines.find((s) => !linePlanHasLineYear(params, s) && ((chosen && !kept(s)) || linePlanHasLineYear(runOf(draft, crownedOffsetYears), s)))
    if (absent !== undefined) {
      const firstYear = w.draft.startCalendarYear + absent.startYearOffset
      return { ok: false, refusal: { kind: 'roth-line-absent', line: absent.line, firstYear, lastYear: firstYear + absent.years - 1 } }
    }
  }
  if (w.depositIndices.length > 0) {
    // A changed deposit holds until its account's first dated change, so it can put a LATER year over the limit too: the year a
    // change on another of that person's accounts of the kind starts. Every such change is judged with it.
    const accounts = w.draft.enteredAccounts
    const sharesLimit = (i: number, j: number): boolean =>
      i === j || (accounts[i]?.ownerIndex === accounts[j]?.ownerIndex && depositCeilingOf(accounts[i]!.kind) === depositCeilingOf(accounts[j]!.kind))
    const touched = new Set(
      w.depositIndices.flatMap((i) => [
        accountField(i, 'annualContribution'),
        accountField(i, 'employerMatchAnnual'),
        ...accounts.flatMap((a, j) =>
          sharesLimit(i, j) ? (a.depositSteps ?? []).flatMap((_, k) => [depositStepField(j, k, 'annualContribution'), depositStepField(j, k, 'employerMatchAnnual')]) : [],
        ),
      ]),
    )
    const over = validateDraft(w.draft, touched).find((v) => CEILING_RULES.has(v.rule))
    if (over !== undefined) {
      const on = accounts.findIndex((_, i) => over.field.startsWith(accountField(i, '')))
      const index = w.depositIndices.includes(on) ? on : w.depositIndices.find((i) => sharesLimit(i, on))
      const accountId = (index !== undefined ? w.draft.enteredAccounts[index]?.id : undefined) ?? ''
      return { ok: false, refusal: { kind: 'deposits-over-limit', accountId, rule: over.rule, ...(over.params !== undefined && 'year' in over.params ? { year: over.params.year } : {}) } }
    }
  }
  const { lostToday } = w
  return {
    ok: true,
    draft: w.draft,
    ...(w.stopOffsetYears !== undefined ? { stopOffsetYears: w.stopOffsetYears } : {}),
    ...(lostToday > 0 ? { editParams: (params: SimulationParams) => withLostToday(params, lostToday) } : {}),
  }
}

/** A run whose spending style knows what the savings lost today: the copy's accounts already hold what is left, so without it
 *  the style would start from the fallen savings and never see the fall. Untouched on a run that holds no style. */
const withLostToday = (params: SimulationParams, lostTodayReal: number): SimulationParams =>
  params.spendingRule === undefined ? params : { ...params, spendingRule: { ...params.spendingRule, lostTodayReal } }
