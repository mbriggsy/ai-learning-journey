/*
 * src/ui/workbench/railChrome.ts — the lever rail's composer (workbench plan U15; R16 to R20, R22, KTD12, KTD14,
 * KTD15). PURE: the committed answer's draft, a bundle and the runs' results in; what the rail offers, the two readings'
 * words, the paired year rows and Apply's state out. Since RC4b the Action Items tray (`ActionItemsTray.tsx`) reads its
 * offers and words here, and since RC6 Cash Flows' "Your plan beside the what-if" renders `composePaired`.
 *
 * THE LAWS IT KEEPS
 *  - What the rail offers is read off the COMMITTED answer's draft (`answer.draft`), the draft every what-if is applied
 *    to (U14's builder): a lever is offered only where KTD15 calls the choice still open, and only where the run would
 *    read it (no stop year once everyone has retired, no deposits on a retired owner's account, no claim age already
 *    in effect, no Roth plan with nothing pre-tax, no subsidy regime with nothing priced).
 *  - THE DIFFERENCE SPEAKS THE TWO COUNTS (R20): each run's reading under its own run's name, and, where the counts are
 *    equal, the even line; then, on Probability, how many of every 100 futures each side lasts in (his go, 2026-12-19).
 *    Never "helps", "costs", "better" or "worse": no sentence here says a lever helps or costs, because nothing here
 *    measured that for the household.
 *  - EVERY PAIRED FIGURE IS ONE FIELD OF ITS RUN'S ROW (R5), on the table's one grain (`tableDollars`), with one
 *    exception named here: the year's end total is the engine's own year-end total (`ledgerRowEndTotal`, the four
 *    buckets plus each inherited IRA, the Act 5 plan's KTD22), never a sum written in this file.
 *  - ROWS PAIR ONLY ON ONE ANSWER: the plan's rows and the what-if's carry the answer key they were asked under, and
 *    `composePaired` is called only when the two are equal (U14's report, its section 5).
 */
import { leavesAnything, saleEffects, saleLeavesBehind, saleLoans } from '@intake/saleCosts'
import { ledgerRowEndTotal } from '@engine/sequencing'
import { DATE_OFFSET_WINDOW_TOP } from '@engine/dateSearch'
import {
  draftPretaxTotal,
  marketplaceDiscountApplies,
  householdStockWeight,
  isDateRoute,
  isWorkingOwner,
  KIND_TO_BUCKET,
  oneTimeYearRange,
  spendingRuleBuildForRun,
  workingYearLeftOverShownState,
  type KindBucket,
} from '@intake/intakeMap'
import { isEmployerPlanKind, takesDeposits } from '@intake/sanity'
import { applyBundle, loansUnder, oneTimeLeverChanges, oneTimeMoveFirstYear, oneTimeShut, stockFall, type OneTimeShut, type StockFallRefusal, type WhatIfRefusal } from '@intake/whatIf'
import { singleStockPositions } from '@intake/householdMix'
import { inheritedOwnerOf, isInheritedAccount } from '@intake/inheritedIra'
import { inheritedLastYear } from '@engine/inheritedRmd'
import { LEFT_OVER_CARRIES } from '@intake/workingYearLeftOverState'
import { isWorkingYearCostStale, workingYearCostFigure } from '@intake/workingYearQuote'
import { workingYearLeftOverWaitingWords } from '@intake/workingYearLeftOver'
import { lineDisplayName } from '@intake/budgetLines'
import { budgetGoverns } from '@budget/budgetModel'
import { laterStopFor, laterStopSaved, spendsFromFirstStop, typedStopsFor, withStopsMoved, workingPeople } from '@intake/laterStop'
import { hasBenefitToStart } from '@intake/benefitCut'
import { liveMixPath } from '@intake/mixPath'
import { holdFigureAnswered } from '@intake/spendingStyle'
import type { LoanChangeProblem } from '@intake/loanSchedule'
import { formatMoney, formatMoneyCents } from '@intake/moneyFormat'
import type { ScenarioDraft } from '@store/memoryModel'
import type {
  AccountKind,
  BudgetLineItem,
  DrawdownOrderKey,
  DrawdownPolicy,
  InheritedPace,
  LedgerYearRow,
  OneTimeInflowKind,
  RothConversionPlan,
  SavedRecommendationV3,
  SpendingStyleV15,
  WhatIfBudgetLineV6,
  WhatIfLeverKind,
  WhatIfLeverV6,
  SetWithdrawal,
  WhatIfStockFall, LaterStopV23 } from '@shared/model'
import { setSourceAccounts } from '../setWithdrawalWords'
import { WHAT_IF_LEVER_KINDS, WHAT_IF_STOCK_FALLS, isRothLinePlan, isRothStretches, rothStretches } from '@shared/model'
import { copy, slots, type CopyKey, type LeftOverWaitingWords } from '../copy'
import type { BandPlanClockAnchor } from '../bandAnnotations'
import { conversionLineName, lineYears, type CommittedPlanRows } from '../rothLinePlan'
import { capFirst, coverBeforeMedicareName, enteredAccountName, oneTimeWords, tablePerson, type TableMeta } from './tableRun'
import type { WhatIfRunRefusal } from './whatIfRun'
import { tableDollars } from './yearTableChrome'

// ---------------------------------------------------------------------------
// What the rail offers
// ---------------------------------------------------------------------------

/** One deposits lever's account: the plan's own figures, read off the committed draft. */
export interface DepositOffer {
  readonly accountId: string
  readonly ownerIndex: number
  readonly kind: AccountKind
  /** "Sam’s 401(k)", "your HSA". */
  readonly name: string
  readonly planDeposit: number
  /** The year the plan's own dated deposit change takes over from this row's figure (absent: none is planned). */
  readonly planChangesFrom?: number
  /** The employer's dollar this account carries in the plan, and the field it rides in (absent: none). */
  readonly employer?: { readonly field: 'employerMatchAnnual' | 'hsaEmployerAnnual'; readonly plan: number }
}

export interface ClaimOffer {
  readonly personIndex: number
  readonly possessive: string
  readonly currentAge: number
  readonly planAge: number
}

/** One inherited IRA's pace lever (the Act 5 plan's U17, KTD21): its account, its name, the plan's own pace, and the years
 *  a chosen last year may take, from the year its figures were asked to the law's last year (`applyBundle`'s own bounds,
 *  read once here). */
export interface PaceOffer {
  readonly accountId: string
  /** Mid-sentence: "Alex’s IRA inherited in 2023". */
  readonly name: string
  /** A row's name: the same words, the first letter capital. */
  readonly label: string
  readonly plan: InheritedPace
  readonly firstYear: number
  readonly lastYear: number
}

/** Each inherited IRA whose pace is still a choice, in the entered order: an account the law empties in its asked year
 *  takes everything whatever the pace (KTD15: a lever only where the choice is open). ONE rule, read by the tray's
 *  offers and by Settings' pace row, so the gear never opens a tray row the tray does not draw. */
export function paceOffers(draft: ScenarioDraft): readonly PaceOffer[] {
  return draft.enteredAccounts.flatMap((a): PaceOffer[] => {
    if (a.id === undefined || !isInheritedAccount(a)) return []
    const owner = inheritedOwnerOf(draft, a)
    if (owner === undefined) return []
    const firstYear = a.inherited.askedYear
    const lastYear = inheritedLastYear(owner)
    if (lastYear <= firstYear) return []
    const name = enteredAccountName(draft, a)
    return [{ accountId: a.id, name, label: capFirst(name), plan: a.inherited.pace, firstYear, lastYear }]
  })
}

/** One inheritance, gift or home sale's lever (the one-time what-if plan's KTD5): what its row offers, read through the
 *  arm's own rules (`oneTimeShut`, `oneTimeMoveFirstYear`, the one range rule) on the arm's clock, never a re-typed
 *  compare, so the tray offers exactly what `applyBundle` accepts. */
export interface OneTimeOffer {
  readonly itemId: string
  readonly itemKind: OneTimeInflowKind
  /** The household's own name for it. */
  readonly name: string
  /** The plan's year: the compared value, and the choice "as planned". */
  readonly planYear: number
  /** A home sale answered as the main home (its moved note says the household lives there until the new year). */
  readonly mainHome: boolean
  /** Its dollars as the household entered them, in today's dollars: a gift's amount, or what a sale keeps after the loan
   *  (the row's notes quote it, U5's card). */
  readonly amount: number
  /** Why the row's choices are narrowed (its one note), absent where none is. A closed sale has no offer. */
  readonly shut?: Exclude<OneTimeShut, { readonly kind: 'sale-closed' }>
  readonly leaveOut: boolean
  /** "A different year" is open: nothing shuts it and a year from `firstYear` to `lastYear` exists. */
  readonly move: boolean
  /** The year the balances on screen are as of, and the plan's first year: a year between them R15's rule flags, one before
   *  the plan's first is outside the plan's years (`oneTimeCommit` tells them apart). */
  readonly balancesYear: number
  readonly startYear: number
  /** The years a move may take: the first R15's rule leaves unflagged (for a sale, after its own year), to the plan's last
   *  (undefined while an age is unknown, when the plan has no answer and the tray draws nothing). */
  readonly firstYear: number
  readonly lastYear: number | undefined
}

/** Each inheritance, gift and home sale on the committed draft, in the list's order, except a sale saved as closed (R1, R9:
 *  its money is in the balances and leaving it out would drop a tax that still counts). `balancesYear` is the clock the
 *  arm reads (the Shell's one `oneTimeSaveYear`). */
export function oneTimeOffers(draft: ScenarioDraft, balancesYear: number): readonly OneTimeOffer[] {
  const range = oneTimeYearRange(draft)
  return (draft.oneTimeInflows ?? []).flatMap((item): OneTimeOffer[] => {
    const shut = oneTimeShut(draft, item, balancesYear)
    if (shut?.kind === 'sale-closed') return []
    const firstYear = oneTimeMoveFirstYear(draft, item, balancesYear)
    const room = range.last === undefined || firstYear <= range.last
    return [
      {
        itemId: item.id,
        itemKind: item.kind,
        name: item.name,
        planYear: item.year,
        mainHome: item.kind === 'homeSale' && item.mainHome,
        amount: item.amountReal,
        ...(shut !== null ? { shut } : {}),
        leaveOut: shut === null || (shut.kind === 'unsettled' && shut.leaveOut),
        move: shut === null && room,
        balancesYear,
        startYear: range.first,
        firstYear,
        lastYear: range.last,
      },
    ]
  })
}

/** One single stock's fall (U21): its ticker, its dollars across every account that holds it, the falls that can run, and
 *  why any can't. */
export interface FallOffer {
  readonly ticker: string
  readonly dollars: number
  readonly open: readonly WhatIfStockFall[]
  /** The first reason a fall is shut, absent where both can run. */
  readonly shut?: StockFallRefusal
}

/** Each single stock worth at least a dollar, once, in the order the plan first holds it. Which falls can run is the arm's
 *  own answer ({@link stockFall}), so the tray never offers one it refuses. */
export function fallOffers(draft: ScenarioDraft): readonly FallOffer[] {
  const dollars = new Map<string, number>()
  for (const p of singleStockPositions(draft)) dollars.set(p.ticker, (dollars.get(p.ticker) ?? 0) + p.dollars)
  return [...dollars].flatMap(([ticker, held]): FallOffer[] => {
    if (!(Math.round(held) >= 1)) return []
    const runs = WHAT_IF_STOCK_FALLS.map((to) => ({ to, out: stockFall(draft, draft, ticker, to) }))
    const shut = runs.flatMap((r) => (r.out.ok ? [] : [r.out.refusal]))[0]
    return [{ ticker, dollars: held, open: runs.filter((r) => r.out.ok).map((r) => r.to), ...(shut !== undefined ? { shut } : {}) }]
  })
}

export interface RailOffers {
  /** The date route only: every year the date window holds, the plan's own year among them, and who stops then. */
  readonly stop?: {
    readonly years: readonly number[]
    readonly planYear: number
    /** The people still working, in order: every one of them stops in the lever's year (KTD15). */
    readonly working: readonly number[]
    /** The plan's style, by name, where `planYear` is the window's last year read with it: the style finds no date (S22). */
    readonly lastYearWith?: string
  }
  /** Lines by id (a household with a budget), or the one-figure total (one without). */
  readonly spending:
    | { readonly kind: 'lines'; readonly lines: readonly WhatIfBudgetLineV6[]; readonly unnamed: number }
    | { readonly kind: 'total'; readonly plan: number | undefined }
  readonly deposits: readonly DepositOffer[]
  /** The plan's household stock share (its accounts' value-weighted blend), or null where it can't be read. */
  readonly mix: {
    readonly planStockShare: number | null
    /** Present only where the plan's mix shifts: the share it moves to and the year it gets there. */
    readonly path?: { readonly stockShare: number; readonly byYear: number }
  }
  readonly roth?: { readonly plan: RothConversionPlan | undefined }
  readonly order?: { readonly policy: DrawdownPolicy; readonly order: readonly DrawdownOrderKey[] | undefined }
  /** The set withdrawals: the plan's own, and the account groups the household has to draw from. */
  readonly sets?: { readonly plan: readonly SetWithdrawal[]; readonly sources: readonly SetSource[] }
  readonly claims: readonly ClaimOffer[]
  readonly aca?: { readonly planEnhanced: boolean }
  /** Each inherited IRA's pace (U17), in the entered order. */
  readonly paces: readonly PaceOffer[]
  /** Each single stock the plan holds (U21); empty where it holds none. */
  readonly falls: readonly FallOffer[]
  /** The spending style (map gap 9, the reacting-spending plan's U6, R18, KTD14): the plan's own (absent: keeps pace with
   *  inflation), and whether the two rules are offered. A rule builds under a budget, or with no budget once the hold figure
   *  is answered (`spendingRuleBuild`'s own two tests, read through the ONE predicate `holdFigureAnswered`); on a plan with
   *  neither the tray offers no rule and its notes line says where the figure is asked (KTD14: refused where the household
   *  chooses, never in the engine, insight 203). The plan's own style is offered whatever this says (the withdrawal-order
   *  row's rule: the row always shows what the plan holds). */
  readonly style: { readonly plan: SpendingStyleV15 | undefined; readonly rulesOffered: boolean }
}

/** The answer's own door rule for the Roth plan (no hollow door): it rides the joint return, and needs pre-tax money to
 *  convert, or a saved plan to change or take out (milestone 3's review, round 2: a plan saved before the pre-tax money
 *  left could otherwise never be removed). ONE predicate, read by the tray's offers and by Settings' Roth row, so the gear
 *  never opens a tray row the tray does not draw (the review's C1). */
export function rothDoorOpen(draft: ScenarioDraft): boolean {
  return (draft.filing === 'mfj' || draft.forOne !== undefined) && (draftPretaxTotal(draft) > 0 || draft.rothConversion !== undefined)
}

/** One kind of account a set withdrawal can come from, and whose, for pre-tax. */
export type SetSource = { readonly pot: 'pretax'; readonly personIndex: number } | { readonly pot: 'roth' | 'taxable'; readonly personIndex?: never }

/** The groups the household holds accounts in, with Roth where it converts to one, and any the plan already draws from. */
function setSources(draft: ScenarioDraft): readonly SetSource[] {
  const all: readonly SetSource[] = [...draft.people.map((_, personIndex) => ({ pot: 'pretax' as const, personIndex })), { pot: 'roth' }, { pot: 'taxable' }]
  return all.filter(
    (s) =>
      setSourceAccounts(draft, s).length > 0 ||
      (s.pot === 'roth' && draft.rothConversion !== undefined) ||
      (draft.setWithdrawals ?? []).some((w) => w.pot === s.pot && w.personIndex === s.personIndex),
  )
}

/** The plan's own stop year as the tray's stop row offers it (the date route): the year its rings read, the one the
 *  what-if's own run and Apply read (`whatIfRun.ts`' `planRunOffset`), and the style's name where that year is the window's
 *  last read with it (S22). */
export interface PlanStop {
  readonly year: number
  readonly lastYearWith?: string
}

/**
 * What the rail offers for a committed draft. `planStop` is the plan's stop year as its rings read it (the date route),
 * never re-derived (insight 132).
 */
export function railOffers(draft: ScenarioDraft, planStop: PlanStop | undefined): RailOffers {
  const working = draft.people.flatMap((p, i) => (p.workStatus === 'working' ? [i] : []))
  const stop =
    isDateRoute(draft) && planStop !== undefined
      ? {
          years: Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, k) => draft.startCalendarYear + k),
          planYear: planStop.year,
          working,
          ...(planStop.lastYearWith !== undefined ? { lastYearWith: planStop.lastYearWith } : {}),
        }
      : undefined
  const budget = draft.budget
  const spending: RailOffers['spending'] =
    budget !== undefined
      ? {
          kind: 'lines',
          lines: budget.filter((l): l is WhatIfBudgetLineV6 => l.id !== undefined),
          unnamed: budget.filter((l) => l.id === undefined).length,
        }
      : { kind: 'total', plan: draft.annualSpendingReal }
  const deposits: DepositOffer[] = []
  for (const a of draft.enteredAccounts) {
    // No deposits lever on a kind that takes none (KTD20; `applyBundle` refuses one by name).
    if (a.id === undefined || !isWorkingOwner(draft, a.ownerIndex) || !takesDeposits(a.kind) || draft.forOne?.lateIds.includes(a.id) === true) continue
    const field = isEmployerPlanKind(a.kind) ? 'employerMatchAnnual' : a.kind === 'hsa' ? 'hsaEmployerAnnual' : undefined
    const planEmployer = field === undefined ? undefined : (a[field] ?? 0)
    deposits.push({
      accountId: a.id,
      ownerIndex: a.ownerIndex,
      kind: a.kind,
      name: enteredAccountName(draft, a),
      planDeposit: a.annualContribution ?? 0,
      ...(a.depositSteps !== undefined ? { planChangesFrom: a.depositSteps[0]!.fromYear } : {}),
      ...(field !== undefined && planEmployer !== undefined && planEmployer > 0 ? { employer: { field, plan: planEmployer } } : {}),
    })
  }
  const sources = setSources(draft)
  const path = liveMixPath(draft)
  const claims: ClaimOffer[] = []
  draft.people.forEach((p, i) => {
    const age = p.currentAge
    const claim = p.socialSecurityClaimAge
    // KTD15: a claim already in effect is a fact (the engine's own test: claimed at t = 0 once the age is reached).
    if (age === undefined || claim === undefined || age >= claim || !hasBenefitToStart(draft, i)) return
    claims.push({ personIndex: i, possessive: tablePerson(draft, i, age, age).possessive, currentAge: age, planAge: claim })
  })
  return {
    ...(stop !== undefined ? { stop } : {}),
    spending,
    deposits,
    mix: { planStockShare: householdStockWeight(draft), ...(path !== null ? { path: { stockShare: path.target.stock, byYear: path.byYear } } : {}) },
    ...(rothDoorOpen(draft) ? { roth: { plan: draft.rothConversion } } : {}),
    ...(draft.enteredAccounts.length > 0 ? { order: { policy: draft.drawdownPolicy, order: draft.drawdownOrder } } : {}),
    ...(sources.length > 0 ? { sets: { plan: draft.setWithdrawals ?? [], sources } } : {}),
    claims,
    ...(marketplaceDiscountApplies(draft) ? { aca: { planEnhanced: draft.enhancedSubsidies === true } } : {}),
    paces: paceOffers(draft),
    falls: fallOffers(draft),
    style: { plan: draft.spendingStyle, rulesOffered: budgetGoverns(draft.budget) || holdFigureAnswered(draft.holdFigureReal) },
  }
}

// ---------------------------------------------------------------------------
// The bundle the rail holds
// ---------------------------------------------------------------------------

/** Each kind's target (the tray's row id). Exhaustive (insight 147): the old `default: return l.kind` gave every kind it
 *  did not name one target per household, so a kind held per account or per person (U17's pace) would have collided. */
const LEVER_TARGET: { readonly [K in WhatIfLeverKind]: (lever: Extract<WhatIfLeverV6, { kind: K }>) => string } = {
  'stop-year': () => 'stop-year',
  spending: (l) => (l.op === 'total' ? 'spending:total' : `spending:line:${l.op === 'remove' ? l.lineId : l.line.id}`),
  deposits: (l) => `deposits:${l.accountId}`,
  mix: () => 'mix',
  roth: () => 'roth',
  'withdrawal-order': () => 'withdrawal-order',
  'claim-age': (l) => `claim-age:${l.personIndex}`,
  'aca-subsidy': () => 'aca-subsidy',
  'inherited-pace': (l) => `inherited-pace:${l.accountId}`,
  'one-time-inflow': (l) => `one-time-inflow:${l.itemId}`,
  // One per plan, as `applyBundle`'s target (the reacting-spending plan's KTD11); U6's tray row reads it.
  'spending-style': () => 'spending-style',
  'stock-fall': (l) => `stock-fall:${l.ticker}`,
  'later-stop': () => 'later-stop',
  'new-income': (l) => `new-income:${l.stream.id}`,
  'new-account': (l) => `new-account:${l.account.id}`,
  loan: (l) => `loan:${l.loanId}`,
  'new-loan': (l) => `new-loan:${l.loan.id}`,
  'new-purchase': (l) => `new-purchase:${l.purchase.id}`,
  'set-withdrawals': () => 'set-withdrawals',
}

/** A lever's target inside a bundle (the rail holds at most one lever per target, as `applyBundle` requires). */
export function leverTarget(l: WhatIfLeverV6): string {
  return (LEVER_TARGET[l.kind] as (lever: WhatIfLeverV6) => string)(l)
}

/** The bundle with `lever` in its target's place (added at the end when new), or with that target dropped
 *  (`lever` null): the one write the rail's controls make. The order of the levers never matters to a run. */
export function withLever(bundle: readonly WhatIfLeverV6[], target: string, lever: WhatIfLeverV6 | null): readonly WhatIfLeverV6[] {
  const at = bundle.findIndex((l) => leverTarget(l) === target)
  if (lever === null) return at === -1 ? bundle : bundle.filter((_, i) => i !== at)
  if (at === -1) return [...bundle, lever]
  return bundle.map((l, i) => (i === at ? lever : l))
}

/** The recommendation's own action as a bundle (R22): its order and its Roth conversion plan, or null for a record
 *  saved before version 6 (it carries no plan, so it can't be run as it was recommended). */
export function recommendationBundle(record: SavedRecommendationV3): readonly WhatIfLeverV6[] | null {
  const a = record.action
  if (a.rothConversion === undefined) return null
  const order: WhatIfLeverV6 =
    a.policy === 'custom' && a.drawdownOrder !== undefined
      ? { kind: 'withdrawal-order', policy: 'custom', drawdownOrder: a.drawdownOrder }
      : { kind: 'withdrawal-order', policy: a.policy as Exclude<DrawdownPolicy, 'custom'> }
  return [order, { kind: 'roth', conversion: a.rothConversion }]
}

/** The working (new) what-if's name, everywhere it is named (Probability's picker and half, the difference line, Cash
 *  Flows' plan select, Asset Allocation): where its bundle changes the subsidy rules alone, away from the plan's, it is
 *  named by that change, "Current law" or "The bigger discount", so the side says which law it runs (the rules line
 *  group's (b), b9-32: the door's three Caddie panels read "New what-if" beside "Your plan" and could not tell
 *  which was current law). Paired with any other lever it stays "New what-if": one change's name would hide the rest.
 *  `planBigger`: the plan's own rules, from the answer's draft (insight 088). */
export function workingWhatIfName(bundle: readonly WhatIfLeverV6[], planBigger: boolean): string {
  const only = bundle.length === 1 ? bundle[0]! : undefined
  if (only?.kind !== 'aca-subsidy' || only.enhanced === planBigger) return copy.probabilityPickNew
  return only.enhanced ? copy.probabilityPickBiggerDiscount : copy.probabilityPickCurrentLaw
}

/** The lever kinds a bundle holds, in the vocabulary's own order. */
export function kindsOf(bundle: readonly WhatIfLeverV6[]): readonly WhatIfLeverKind[] {
  const held = new Set(bundle.map((l) => l.kind))
  return WHAT_IF_LEVER_KINDS.filter((k) => held.has(k))
}

// ---------------------------------------------------------------------------
// Apply
// ---------------------------------------------------------------------------

export type ApplyState =
  | { readonly kind: 'empty' }
  /** A stop year that B9 finds, the mix or a single stock's fall is in the bundle (KTD15, the plan's U15; U21), or a spending style Apply would write that builds
   *  no rule ({@link applyState}): the words say why and that taking those out lets the rest apply exactly as compared. */
  | { readonly kind: 'withheld'; readonly words: string }
  /** The what-if is not yet worked out on the answer it would be applied to: Apply waits. */
  | { readonly kind: 'waiting' }
  /** Apply is open. `leftOverNote` when applying it leaves the plan's working-year figure out of date, so the left-over
   *  credit the comparison carried stops (the plan's U15, the adversary's L3; whether a confirm or an update brings it
   *  back is the note's own arm, `LEFT_OVER_STOPS_NOTE`), or when applying it starts a credit the comparison never
   *  carried (`leftOverNoteFor`).
   *  `deleteNote` while the bundle leaves a one-time item out (the one-time what-if plan's R7): Apply deletes it, as the
   *  Income page's Delete does. `moveNote` while it moves one (U5's card): Apply writes the item's new year. All can stand at
   *  once; the tray shows each beside Apply. Only the left-over note and `saleNote` (what a home
   *  sale's change leaves alone) say something still true after the press, so only they ride Apply's own words after the
   *  write (`useWhatIf.apply`). `rulesNote` while the bundle changes the marketplace
   *  subsidy rules away from the plan's (the rules line group's (d)): which rules Apply puts the plan on. `laterStopNote`
   *  while it changes who works longer: Apply writes that, and B9 then finds the date again, so the plan afterwards may
   *  stop in another year than the pair compared. With stops entered there is no date to find: Apply writes the stops compared,
   *  and the note says so. */
  | { readonly kind: 'open'; readonly laterStopNote?: string; readonly leftOverNote?: string; readonly deleteNote?: string; readonly moveNote?: string; readonly saleNote?: string; readonly rulesNote?: string }

/** Apply's state for a bundle on the committed draft. `balancesYear`: the year the balances on screen are as of, the clock
 *  `applyBundle` takes (the one-time what-if plan's KTD4). `current`: the what-if's reading is worked out on this answer. */
export function applyState(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear: number, current: boolean): ApplyState {
  if (bundle.length === 0) return { kind: 'empty' }
  // Where they entered when each of them stops, a stop year is theirs to change, so Apply writes it. Blank, B9 finds that year.
  const entered = typedStopsFor(draft) !== undefined
  const stop = !entered && bundle.some((l) => l.kind === 'stop-year')
  const mix = bundle.some((l) => l.kind === 'mix')
  // A fall is a question about the plan, never a change to it: applied, it would write the fallen balance over what the
  // household holds (U21).
  const falls = bundle.filter((l) => l.kind === 'stock-fall').length
  if (falls > 0) return { kind: 'withheld', words: slots.workbenchRailApplyWithheldFall(stop, mix, falls) }
  if (stop || mix) {
    // Beside a later-stop lever two stop years are on screen, and only the first is held back.
    if (stop && !mix && bundle.some((l) => l.kind === 'later-stop')) return { kind: 'withheld', words: copy.trayStopsApplyWithheld }
    return { kind: 'withheld', words: stop && mix ? copy.workbenchRailApplyWithheldBoth : stop ? copy.workbenchRailApplyWithheldStop : copy.workbenchRailApplyWithheldMix }
  }
  // A STYLE APPLY WOULD WRITE THAT BUILDS NO RULE (map gap 9, the reacting-spending plan's KTD14; its Minor faults, "U7,
  // from U6's build"). One way in: a kept what-if that holds a rule, reopened on a plan with no budget and no hold figure
  // (the tray offers no rule there, but always shows what a bundle already holds). Its run carries no rule, and Apply
  // would leave the plan holding a style the Living drawer itself refuses to save. Held only where the bundle itself sets
  // the rule: a plan that already holds such a style is made no worse by another lever. The reason is the run's own, read
  // on the copy Apply would write (`spendingRuleBuildForRun`, the call `buildParams` spreads the rule from), never a
  // second reading of the draft (insight 081). A what-if cannot take the budget away from a plan that holds a style:
  // `applyBundle` refuses a total typed over a budget and a bundle that removes every line, each by name.
  if (bundle.some((l) => l.kind === 'spending-style' && l.choice.kind === 'rule')) {
    const applied = applyBundle(draft, bundle, balancesYear)
    const build = applied.ok ? spendingRuleBuildForRun(applied.draft) : undefined
    if (build?.kind === 'unbuilt' && build.reason === 'hold-figure-unanswered') return { kind: 'withheld', words: copy.workbenchRailApplyWithheldStyle }
  }
  if (!current) return { kind: 'waiting' }
  const deleted = leftOutNames(draft, bundle)
  const moved = movedItems(draft, bundle)
  const sales = saleApplyWords(draft, bundle, balancesYear)
  const rules = bundle.find((l) => l.kind === 'aca-subsidy')
  const rulesMove = rules?.kind === 'aca-subsidy' && rules.enhanced !== (draft.enhancedSubsidies === true) ? rules.enhanced : undefined
  const leftOver = leftOverApplyRead(draft, bundle, balancesYear)
  const laterStop = bundle.find((l) => l.kind === 'later-stop')
  const stopsNote = entered ? enteredStopsApplyWords(draft, bundle) : undefined
  return {
    kind: 'open',
    ...(stopsNote !== undefined ? { laterStopNote: stopsNote } : {}),
    ...(!entered && laterStop?.kind === 'later-stop' ? { laterStopNote: laterStop.choice.kind === 'together' ? copy.trayStopsApplyTogether : laterStopApplyWords(draft, laterStop.choice.laterStop) } : {}),
    ...(leftOver !== null ? { leftOverNote: LEFT_OVER_APPLY_NOTE[leftOver.note](draft, leftOver.applied) } : {}),
    ...(deleted.length > 0 ? { deleteNote: [slots.trayOneTimeApplyDeletes(deleted, sales.keepsCost, sales.othersStay && moved.length === 0), ...(moved.length > 0 ? [] : sales.loans)].join(' ') } : {}),
    ...(moved.length > 0 ? { moveNote: [slots.trayOneTimeApplyMoves(moved), ...sales.loans, ...(sales.othersStay ? [copy.homeSaleOthersStay] : [])].join(' ') } : {}),
    ...(sales.othersStay ? { saleNote: copy.homeSaleOthersStay } : {}),
    ...(rulesMove === undefined ? {} : { rulesNote: rulesMove ? copy.trayApplyRulesBigger : copy.trayApplyRulesCurrent }),
  }
}

/** What Apply puts in where stops are entered: the stops themselves, what is answered about the later job, when Retirement expenses
 *  start. Nothing where the levers say what the plan already does. */
function enteredStopsApplyWords(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): string | undefined {
  const first = bundle.find((l) => l.kind === 'stop-year')
  const later = bundle.find((l) => l.kind === 'later-stop')
  const moved = withStopsMoved(draft, first?.kind === 'stop-year' ? first.calendarYear - draft.startCalendarYear : undefined, later?.kind === 'later-stop' ? later.choice : undefined) !== draft
  const own = laterStopSaved(draft)
  const tried = later?.kind === 'later-stop' && later.choice.kind === 'later' ? later.choice.laterStop : undefined
  const job = tried !== undefined && (own === undefined || own.personIndex !== tried.personIndex || own.payReal !== tried.payReal || own.coversBoth !== tried.coversBoth)
  const start = tried?.spendingStarts !== undefined && tried.spendingStarts !== own?.spendingStarts
  const said = [
    ...(moved ? [workingPeople(draft).length > 1 ? copy.trayStopsApplyEntered : copy.trayStopApplyEntered] : []),
    ...(job ? [moved ? copy.trayStopsApplyJobToo : copy.trayStopsApplyJob] : []),
    ...(start ? [moved || job ? copy.trayStopsApplySpendingToo : copy.trayStopsApplySpendingEntered] : []),
  ]
  return said.length === 0 ? undefined : said.join(' ')
}

/** What Apply puts in for a what-if's later stop: how much longer, when Retirement expenses start, or both. */
function laterStopApplyWords(draft: ScenarioDraft, tried: LaterStopV23): string {
  const own = laterStopSaved(draft)
  const startMoved = tried.spendingStarts !== undefined && tried.spendingStarts !== own?.spendingStarts
  const rest = own === undefined || own.personIndex !== tried.personIndex || own.years !== tried.years || own.payReal !== tried.payReal || own.coversBoth !== tried.coversBoth
  if (!startMoved) return copy.trayStopsApplyNote
  return rest ? `${copy.trayStopsApplyNote} ${copy.trayStopsApplySpendingToo}` : copy.trayStopsApplySpending
}

/** The one-time items a bundle moves, each with its new year, in the plan's list order (`leftOutNames`' rule). A move to
 *  the item's own year moves nothing (`oneTimeLeverChanges`), so Apply's line never names it. */
function movedItems(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): readonly { readonly name: string; readonly year: number }[] {
  const to = new Map(bundle.flatMap((l) => (l.kind === 'one-time-inflow' && l.op === 'move' ? [[l.itemId, l] as const] : [])))
  return (draft.oneTimeInflows ?? []).flatMap((item) => {
    const lever = to.get(item.id)
    return lever === undefined || !oneTimeLeverChanges(item, lever) ? [] : [{ name: item.name, year: lever.year }]
  })
}

/** What Apply also writes for each home sale the bundle leaves out or moves: this home's cost that stays, what else stays, and the loans whose
 *  early payoff goes or moves (`saleCosts.ts`). */
function saleApplyWords(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear: number): { readonly keepsCost: boolean; readonly othersStay: boolean; readonly loans: readonly string[] } {
  const loans = new Set<string>()
  let keepsCost = false
  let othersStay = false
  const to = { loans: loansUnder(draft, bundle, balancesYear) ?? [] }
  for (const l of bundle) {
    const item = l.kind === 'one-time-inflow' ? (draft.oneTimeInflows ?? []).find((i) => i.id === l.itemId) : undefined
    if (l.kind !== 'one-time-inflow' || item?.kind !== 'homeSale' || !oneTimeLeverChanges(item, l)) continue
    const e = saleEffects(draft, to, item, l.op === 'move' ? l.year : null)
    if (l.op === 'leave-out' && e.before) keepsCost = true
    if (leavesAnything(saleLeavesBehind(draft, to.loans, item))) othersStay = true
    if (l.op === 'move' && e.loansMoved.length > 0) loans.add(slots.homeSaleLoansMoved(e.loansMoved, l.year))
    if (e.loansFreed.length > 0) loans.add(l.op === 'move' ? slots.homeSaleLoansEndFirst(e.loansFreed, l.year) : slots.homeSaleLoansFreed(e.loansFreed))
  }
  return { keepsCost, othersStay, loans: [...loans] }
}

/** The names of the one-time items a bundle leaves out, in the plan's list order. An id no item holds names nothing (the
 *  bundle is refused by name then, `one-time-gone`). */
function leftOutNames(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): readonly string[] {
  const out = new Set(bundle.flatMap((l) => (l.kind === 'one-time-inflow' && l.op === 'leave-out' ? [l.itemId] : [])))
  return (draft.oneTimeInflows ?? []).filter((item) => out.has(item.id)).map((item) => item.name)
}

/** Which way Apply changes what the plan does with a working year's left over, against what the comparison showed (a
 *  what-if carries the PLAN's credit, U14, so the two differ exactly where Apply moves the plan's own carriage):
 *  · `stops` — the plan carries a credit and a spending lever leaves the applied plan waiting on W: the comparison
 *    counted the credit, the applied answer counts none. What brings it back, if anything does, is the applied plan's
 *    own waiting words (`LEFT_OVER_STOPS_NOTE`).
 *  · `starts` — the plan carries none and the applied plan carries one, under any lever (a stored "All of it" whose
 *    question was hidden, or whose W was out of date, until this bundle): the comparison counted none, the applied
 *    answer counts it. Measured at $118,895 to $152,865 of credit over the working years with no words on screen (build
 *    2's whole-file review, round 2).
 *  Read through the producers the answer reads (`workingYearLeftOverShownState`), on the copy Apply would write. Where
 *  the plan carries and the copy reads "not asked" or "moved", the credit's own cap already makes the comparison what
 *  Apply gives, so no note. */
export type LeftOverApplyNote = 'stops' | 'starts'
/** The direction, with the copy Apply would write (the note's words read it). */
function leftOverApplyRead(
  draft: ScenarioDraft,
  bundle: readonly WhatIfLeverV6[],
  balancesYear: number,
): { readonly note: LeftOverApplyNote; readonly applied: ScenarioDraft } | null {
  const applied = applyBundle(draft, bundle, balancesYear)
  if (!applied.ok) return null
  const after = workingYearLeftOverShownState(applied.draft)
  const note: LeftOverApplyNote | null = LEFT_OVER_CARRIES[workingYearLeftOverShownState(draft)]
    ? bundle.some((l) => l.kind === 'spending') && after === 'waiting-on-w'
      ? 'stops'
      : null
    : LEFT_OVER_CARRIES[after]
      ? 'starts'
      : null
  return note === null ? null : { note, applied: applied.draft }
}
export function leftOverNoteFor(draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[], balancesYear: number): LeftOverApplyNote | null {
  return leftOverApplyRead(draft, bundle, balancesYear)?.note ?? null
}
/** The `stops` note by what the applied plan's working-year figure can still do (`workingYearLeftOverWaitingWords`, the
 *  read the drawer's waiting line and Settings use; exhaustive, insight 147). The note once said "Until you confirm it,
 *  your answer counts none of the left over" on every arm. Where spending ROSE the figure's row offers no confirm: the
 *  act is "update" (his 2026-11-09 ruling). And where the new spending leaves the first working year short, or with
 *  exactly nothing over, an update brings none of it back, so "until" promised a credit the comparison beside it had
 *  just counted and no press returns (build 2's whole-file review, round 3; `datesaved` at $105,000: $118,895 in the
 *  comparison, $0 after any update). Those two say so, in the waiting line's own words. */
const LEFT_OVER_STOPS_NOTE: Readonly<Record<LeftOverWaitingWords, CopyKey>> = {
  confirmOrChange: 'workbenchRailApplyLeftOver',
  update: 'workbenchRailApplyLeftOverUpdate',
  updateLaterShort: 'workbenchRailApplyLeftOverUpdate',
  updateShort: 'workbenchRailApplyLeftOverUpdateShort',
  updateNone: 'workbenchRailApplyLeftOverUpdateNone',
}
/**
 * The `starts` note by its cause (U10's walk, D-W1: one line served both, and it named the household's answer as the
 * cause on a plan whose figure for a working year was out of date). Where the plan's figure is stale and the applied
 * copy's is not, the what-if put the spending back where that figure matches (`workingYearCostStaleness`: a yes, the
 * spending at exactly its figure; a figure kept from one, the spending at or under it), and the note names the figure.
 * No what-if moves the state answer, so a typed figure, stale only on the state answer, never gets here; it reads the
 * plain line, as a question that was hidden does (a first working year with nothing left over, or no picture).
 */
function startsNote(draft: ScenarioDraft, applied: ScenarioDraft): string {
  const w = draft.workingYearCost
  const answer = draft.workingYearLeftOver
  if (w === undefined || answer?.kind !== 'saved' || !isWorkingYearCostStale(draft) || isWorkingYearCostStale(applied)) return copy.workbenchRailApplyLeftOverStarts
  const kept = w.kind === 'entered' && w.keptOverQuoteReal !== undefined
  if (w.kind === 'entered' && !kept) return copy.workbenchRailApplyLeftOverStarts
  return slots.workbenchRailApplyLeftOverStartsCurrent(formatMoney(Math.round(workingYearCostFigure(w))), kept, formatMoney(answer.quotedReal))
}

/** Each direction's sentence (exhaustive, insight 147). Every one holds before the press and after it: the note rides
 *  Apply's own words once the write lands (`useWhatIf.apply`). */
const LEFT_OVER_APPLY_NOTE: Readonly<Record<LeftOverApplyNote, (draft: ScenarioDraft, applied: ScenarioDraft) => string>> = {
  stops: (_draft, applied) => copy[LEFT_OVER_STOPS_NOTE[workingYearLeftOverWaitingWords(applied)]],
  starts: startsNote,
}

/** The floor track with a spending what-if that touches only lines the floor pass never reads (an extra line, before
 *  and after): its odds read the essentials-only pass, so they can't move, and the rail says so instead of the even
 *  line (the plan's U15 test list). Any other kind of lever in the bundle can move the floor, so it says nothing. */
export function floorUnread(track: 'full' | 'floor', draft: ScenarioDraft, bundle: readonly WhatIfLeverV6[]): boolean {
  if (track !== 'floor' || bundle.length === 0) return false
  const byId = new Map((draft.budget ?? []).flatMap((l) => (l.id !== undefined ? [[l.id, l] as const] : [])))
  return bundle.every((l) => {
    if (l.kind !== 'spending' || l.op === 'total') return false
    const before = byId.get(l.op === 'remove' ? l.lineId : l.line.id)
    const beforeExtra = before === undefined || before.tier === 'discretionary'
    const afterExtra = l.op === 'remove' || l.line.tier === 'discretionary'
    return beforeExtra && afterExtra
  })
}

// ---------------------------------------------------------------------------
// The paired form
// ---------------------------------------------------------------------------

/** The paired columns every household can have, in their one reading order. An inherited IRA's two columns are per
 *  account (`InheritedPairedColumnId`) and read after the household's own withdrawals. */
export const PAIRED_COLUMNS = [
  'pay-0',
  'pay-1',
  'social-security',
  'other-income',
  'other-inflows',
  'spending',
  'marketplace',
  'put-in-pretax',
  'put-in-roth',
  'put-in-taxable',
  'put-in-hsa',
  'to-roth',
  'required',
  'taken-taxable',
  'taken-pretax',
  'taken-roth',
  'moved-to-taxable',
  'income-tax',
  'tax-on-pay',
  'payroll',
  'end-total',
] as const
export type HouseholdPairedColumnId = (typeof PAIRED_COLUMNS)[number]
/** One inherited IRA's required and taken columns, by the entered account's id (U17: two accounts never share one). */
export type InheritedPairedColumnId = `inherited-required:${string}` | `inherited-taken:${string}`
export type PairedColumnId = HouseholdPairedColumnId | InheritedPairedColumnId

const INHERITED_COLUMN = /^inherited-(required|taken):(.+)$/
const parseInherited = (id: PairedColumnId): { readonly field: 'required' | 'taken'; readonly accountId: string } | null => {
  const m = INHERITED_COLUMN.exec(id)
  return m === null ? null : { field: m[1] as 'required' | 'taken', accountId: m[2]! }
}

/** Columns in the one reading order: the household's by `PAIRED_COLUMNS`, each inherited IRA's pair after the
 *  household's own withdrawals (beside "taken out" columns of its kind), in the order given; each id once. */
export function orderPairedColumns(ids: Iterable<PairedColumnId>): readonly PairedColumnId[] {
  const inheritedRank = PAIRED_COLUMNS.indexOf('taken-roth') + 0.5
  const rank = (id: PairedColumnId) => (parseInherited(id) !== null ? inheritedRank : PAIRED_COLUMNS.indexOf(id as HouseholdPairedColumnId))
  return [...new Set(ids)].map((id, i) => ({ id, i })).sort((a, b) => rank(a.id) - rank(b.id) || a.i - b.i).map((x) => x.id)
}

/** A deposit's column by grouping. An inherited IRA takes no deposits (U13), so it has none. */
const PUT_IN: Readonly<Record<Exclude<KindBucket, 'inherited'>, PairedColumnId>> = {
  pretax: 'put-in-pretax',
  roth: 'put-in-roth',
  taxable: 'put-in-taxable',
  hsa: 'put-in-hsa',
}

/** Each lever kind's own columns (income tax and the year's end total ride every set). Exhaustive (insight 147). */
const KIND_COLUMNS: { readonly [K in WhatIfLeverKind]: (lever: Extract<WhatIfLeverV6, { kind: K }>, draft: ScenarioDraft) => readonly PairedColumnId[] } = {
  'stop-year': () => ['pay-0', 'pay-1'],
  spending: () => ['spending'],
  deposits: (l, d) => {
    const a = d.enteredAccounts.find((x) => x.id === l.accountId)
    const bucket = a === undefined ? undefined : KIND_TO_BUCKET[a.kind]
    return bucket === undefined || bucket === 'inherited' ? [] : [PUT_IN[bucket]]
  },
  mix: () => [],
  roth: () => ['to-roth', 'required'],
  'withdrawal-order': () => ['taken-taxable', 'taken-pretax', 'taken-roth'],
  'claim-age': () => ['social-security'],
  'aca-subsidy': () => ['marketplace'],
  // That account's own required and taken columns (U17); income tax and the year's end total ride every set, and the end
  // total already counts each inherited ledger (U12's row total).
  'inherited-pace': (l) => [`inherited-required:${l.accountId}`, `inherited-taken:${l.accountId}`],
  // The year's one-time money in (the one-time what-if plan's U4), and the spending a home sale takes along; income tax and the year's end total ride every set.
  'one-time-inflow': (l, d) => ['other-inflows', ...(saleMovesSpending(d, l.itemId) ? (['spending'] as const) : [])],
  // None of its own: the year table's lanes stay on the plan as entered for every side (the reacting-spending plan's KTD10
  // and R23; the rule's own year-by-year view is a deferred build), so a spending column would show no change the style
  // makes. Income tax and the year's end total ride every set.
  'spending-style': () => [],
  // None of its own: the fall comes off today's savings, and the year's end total already shows it (U21).
  'stock-fall': () => [],
  // Who works longer moves one person's pay, and can end cover at work early. When Retirement expenses start moves a year's
  // spending, where either side starts them at the first stop.
  'later-stop': (l, d) => ['pay-0', 'pay-1', 'marketplace', ...(spendsFromFirstStop(d) || (l.choice.kind === 'later' && l.choice.laterStop.spendingStarts === 'first-stop') ? (['spending'] as const) : [])],
  'new-income': () => ['other-income'],
  'new-account': (l) => {
    const bucket = KIND_TO_BUCKET[l.account.kind]
    return bucket === 'inherited' ? [] : [PUT_IN[bucket]]
  },
  // A year's spending holds its loan payments and its purchases.
  loan: () => ['spending'],
  'new-loan': () => ['spending'],
  'new-purchase': () => ['spending'],
  // What a set pre-tax figure takes past the year's need shows in no draw: the money moved to Taxable has its own column.
  'set-withdrawals': () => ['taken-taxable', 'taken-pretax', 'taken-roth', 'moved-to-taxable'],
}

/** Whether a home sale takes some of a year's spending along: its two yearly costs, or a loan it pays off. */
function saleMovesSpending(d: ScenarioDraft, itemId: string): boolean {
  const item = (d.oneTimeInflows ?? []).find((i) => i.id === itemId)
  return item?.kind === 'homeSale' && ((d.purchases ?? []).some((p) => p.saleId === itemId) || saleLoans(d, itemId, item.year).length > 0)
}

/** The paired column set for a bundle: the union of its kinds' own columns, then income tax and the year's end total,
 *  in the one reading order (no column chooser in version 1). A second person's pay only where there is one. */
export function pairedColumnsFor(bundle: readonly WhatIfLeverV6[], draft: ScenarioDraft): readonly PairedColumnId[] {
  const want = new Set<PairedColumnId>(['income-tax', 'end-total'])
  // Inherited IRAs' pairs share one rank, so they keep the order added: add them in the entered order (the tray's and
  // Settings'), never the order the levers were pulled.
  const entered = (l: WhatIfLeverV6) => (l.kind === 'inherited-pace' ? draft.enteredAccounts.findIndex((a) => a.id === l.accountId) : -1)
  for (const l of [...bundle].sort((a, b) => entered(a) - entered(b))) {
    for (const c of (KIND_COLUMNS[l.kind] as (lever: WhatIfLeverV6, d: ScenarioDraft) => readonly PairedColumnId[])(l, draft)) want.add(c)
  }
  if (draft.people.length < 2) want.delete('pay-1')
  return orderPairedColumns(want)
}

/** One paired figure: its field's value and how it prints (the table's grain; "~" for the tool's projection). */
export interface PairedFigure {
  readonly value: number
  readonly dollars: number
  readonly approx: boolean
}

export interface PairedColumn {
  readonly id: PairedColumnId
  readonly header: string
}

export interface PairedRow {
  readonly t: number
  readonly year: number
  /** One pair per column, in column order: the plan's figure and the what-if's (null: that run has no row this year,
   *  or nothing moved). */
  readonly cells: readonly { readonly plan: PairedFigure | null; readonly whatIf: PairedFigure | null }[]
  /** The year a run's money runs out, said under the row it happens in, by run. */
  readonly notes: readonly string[]
}

export interface PairedTable {
  readonly columns: readonly PairedColumn[]
  readonly rows: readonly PairedRow[]
}

interface ColumnRead {
  readonly header: (meta: TableMeta) => string
  /** The row's field; `meta` is the row's own run's (an inherited IRA's entry is found there by its account). */
  readonly read: (r: LedgerYearRow, meta: TableMeta) => number | undefined
  /** Year 0's figure is a fact the household entered: it prints exactly. */
  readonly enteredInYear0?: (r: LedgerYearRow, meta: TableMeta) => boolean
  /** A balance: a zero prints. */
  readonly balance?: boolean
  /** A zero prints in the year the money runs out: that year paid nothing here, and a blank would not say so. */
  readonly zeroWhenRanOut?: boolean
}

const COLUMN_READS: Readonly<Record<HouseholdPairedColumnId, ColumnRead>> = {
  'pay-0': { header: (m) => slots.workbenchPairPay(m.people[0]?.label ?? copy.personYou), read: (r) => r.payByPerson[0], enteredInYear0: () => true },
  'pay-1': { header: (m) => slots.workbenchPairPay(m.people[1]?.label ?? copy.personSpouse), read: (r) => r.payByPerson[1], enteredInYear0: () => true },
  'social-security': { header: () => copy.workbenchColSocialSecurity, read: (r) => r.socialSecurity },
  // The year's pensions and other income, everyone's together.
  'other-income': { header: () => copy.workbenchLineOther, read: (r) => r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0), enteredInYear0: () => true },
  // The year's one-time money in, the engine's own total (`oneTimeIn`), never an item's place: each run's list follows
  // its own copy, and a leave-out shifts the places (the one-time what-if plan's KTD7). Named by the kinds the plan holds,
  // as Cash Flows' Summary column is; an item's amount is the household's own, so year 0's prints exact.
  'other-inflows': { header: (m) => oneTimeWords(m).col, read: (r) => r.oneTimeIn, enteredInYear0: () => true },
  spending: {
    header: () => copy.workbenchColSpending,
    read: (r) => r.spending,
    // The year table's own rule: year 0's spending is the household's figure on the full pass, and in a working year.
    // Never the year the money runs out: its row can hold what was paid (`ledgerRowsAsPaid`).
    enteredInYear0: (r, m) => !r.ranOut && (m.track === 'full' || r.workingYear !== undefined),
    zeroWhenRanOut: true,
  },
  marketplace: { header: coverBeforeMedicareName, read: (r) => r.premiums.acaNet },
  'put-in-pretax': { header: () => slots.workbenchPairPutIn(copy.workbenchSourcePretax), read: (r) => r.contribution.pretax },
  'put-in-roth': { header: () => slots.workbenchPairPutIn(copy.workbenchSourceRoth), read: (r) => r.contribution.roth },
  'put-in-taxable': { header: () => slots.workbenchPairPutIn(copy.workbenchSourceTaxable), read: (r) => r.contribution.taxable },
  'put-in-hsa': { header: () => slots.workbenchPairPutIn(copy.workbenchSourceHsa), read: (r) => r.contribution.hsa },
  'to-roth': { header: () => copy.workbenchPairToRoth, read: (r) => r.conversion },
  required: { header: () => copy.workbenchPairRequired, read: (r) => r.rmd },
  'taken-taxable': { header: () => slots.workbenchPairTakenFrom(copy.workbenchSourceTaxable), read: (r) => r.draw.taxable },
  'taken-pretax': { header: () => slots.workbenchPairTakenFrom(copy.workbenchSourcePretax), read: (r) => r.draw.pretax },
  'taken-roth': { header: () => slots.workbenchPairTakenFrom(copy.workbenchSourceRoth), read: (r) => r.draw.roth },
  'moved-to-taxable': { header: () => copy.movedPretaxCol, read: (r) => r.rmdToTaxable },
  'income-tax': { header: () => copy.workbenchColIncomeTax, read: (r) => r.taxPaid },
  // A working year's pay check taxes, each its own column (Income tax holds none of either: plan 4.0). No lever adds
  // these; Cash Flows sets them beside the pair wherever either run has a working year.
  'tax-on-pay': { header: () => copy.cashFlowsColPayIncomeTax, read: (r) => r.workingYear?.taxOnOutsideIncome },
  payroll: { header: () => copy.workbenchLinePayroll, read: (r) => r.workingYear?.payrollTax },
  // The one figure that is not a single field: the engine's own year-end total (`ledgerRowEndTotal`, the four buckets
  // plus each inherited IRA, KTD22), over the row's own year-end balances.
  'end-total': { header: () => copy.workbenchPairEndTotal, read: (r) => ledgerRowEndTotal(r), balance: true },
}

/** An inherited IRA's column, found in each run by the account's id (a row's `inherited` entries keep that run's own
 *  order), headed by the account's name: "Alex’s IRA inherited in 2023, required". */
function inheritedRead(field: 'required' | 'taken', accountId: string): ColumnRead {
  const at = (meta: TableMeta) => meta.inherited.findIndex((x) => x.accountId === accountId)
  const label = (meta: TableMeta) => meta.inherited[at(meta)]?.label ?? ''
  return {
    header: (m) => (field === 'required' ? slots.workbenchPairRequiredOf(label(m)) : slots.workbenchPairTakenFrom(label(m))),
    read: (r, m) => {
      const k = at(m)
      return k === -1 ? undefined : r.inherited?.[k]?.[field]
    },
  }
}

const columnRead = (id: PairedColumnId): ColumnRead => {
  const inherited = parseInherited(id)
  return inherited === null ? COLUMN_READS[id as HouseholdPairedColumnId] : inheritedRead(inherited.field, inherited.accountId)
}

function pairedFigure(c: ColumnRead, r: LedgerYearRow | undefined, meta: TableMeta): PairedFigure | null {
  if (r === undefined) return null
  const v = c.read(r, meta)
  if (v === undefined) return null
  const dollars = tableDollars(v)
  if (dollars === 0 && c.balance !== true && !(c.zeroWhenRanOut === true && r.ranOut)) return null
  return { value: v, dollars, approx: !(r.t === 0 && c.enteredInYear0?.(r, meta) === true) }
}

/** The paired table: the plan's rows and the what-if's, year by year, on the given columns. Both row sets come from one
 *  answer (the caller pairs only on equal answer keys) and one market view, so row t is one calendar year in both. */
export function composePaired(input: {
  readonly columns: readonly PairedColumnId[]
  readonly plan: { readonly rows: readonly LedgerYearRow[]; readonly meta: TableMeta }
  readonly whatIf: { readonly rows: readonly LedgerYearRow[]; readonly meta: TableMeta }
  /** Each run's name in its sentences (Cash Flows names the what-if it shows: "New what-if", a kept name,
   *  "Recommended"); the rail's own two labels by default. */
  readonly names?: { readonly plan: string; readonly whatIf: string }
}): PairedTable {
  const { plan, whatIf } = input
  const meta = plan.meta
  // An inherited IRA's column needs the account in the plan's run (it names the header); a lever on a gone account is
  // refused before any run, so this drops nothing a household can reach.
  const columns = input.columns.filter((id) => {
    const inherited = parseInherited(id)
    return inherited === null || meta.inherited.some((x) => x.accountId === inherited.accountId)
  })
  const reads = columns.map(columnRead)
  const planName = input.names?.plan ?? copy.workbenchRailPlanLabel
  const whatIfName = input.names?.whatIf ?? copy.workbenchRailWhatIfLabel
  const byT = (rows: readonly LedgerYearRow[]) => new Map(rows.map((r) => [r.t, r]))
  const planByT = byT(plan.rows)
  const whatIfByT = byT(whatIf.rows)
  const ts = [...new Set([...plan.rows.map((r) => r.t), ...whatIf.rows.map((r) => r.t)])].sort((a, b) => a - b)
  const rows: PairedRow[] = ts.map((t) => {
    const p = planByT.get(t)
    const w = whatIfByT.get(t)
    const year = meta.startCalendarYear + t
    const notes = [
      ...(p?.ranOut === true ? [slots.workbenchPairRanOut(planName, year)] : []),
      ...(w?.ranOut === true ? [slots.workbenchPairRanOut(whatIfName, year)] : []),
    ]
    return {
      t,
      year,
      cells: reads.map((c) => ({
        plan: pairedFigure(c, p, plan.meta),
        whatIf: pairedFigure(c, w, whatIf.meta),
      })),
      notes,
    }
  })
  // A column neither run fills in any year (a withdrawal order's taxable column with no taxable money) is left out, as
  // the year table leaves out an empty column; income tax and the year's end total always show (a blank year is a fact).
  const keep = columns.map((id, i) => id === 'income-tax' || id === 'end-total' || rows.some((r) => r.cells[i]!.plan !== null || r.cells[i]!.whatIf !== null))
  const kept = columns.map((id, i) => ({ id, read: reads[i]! })).filter((_, i) => keep[i])
  const keptRows = rows.map((r) => ({ ...r, cells: r.cells.filter((_, i) => keep[i]) }))
  return { columns: kept.map(({ id, read }) => ({ id, header: read.header(meta) })), rows: keptRows }
}

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** The stop-year lever's sentence: every person still working stops in the lever's year (KTD15). Two earners: "both of
 *  you", or the first of you where one keeps working after it (the separate-stops build's D1); one: that person by name. */
export function stopWords(draft: ScenarioDraft, working: readonly number[], year: number): string {
  if (working.length >= 2) return laterStopFor(draft) === undefined ? slots.workbenchRailStopBoth(year) : slots.workbenchRailStopFirst(year)
  const i = working[0] ?? 0
  const p = tablePerson(draft, i, 0, 0)
  return slots.workbenchRailStopOne(p.mid, p.you, year)
}

/** A budget line's name, as the editor speaks it. */
export const lineName = (line: BudgetLineItem): string => lineDisplayName(line)

/** Money as the rail prints a plan's own figure: exact, whole dollars (a fact reads exactly, R11). */
export const railMoney = (v: number): string => formatMoney(v)

/** The refusals whose words take what the refusal carries (a year, an item's name), each with its own arm in
 *  {@link refusalWords}: a static key here would drop the name (the one-time what-if plan's KTD6). */
type WordedRefusal =
  | 'stop-year-outside-window'
  | 'deposits-over-limit'
  | 'one-time-sale-closed'
  | 'one-time-unsettled'
  | 'one-time-main-homes'
  | 'one-time-sale-earlier'
  | 'one-time-year-outside'
  | 'one-time-year-in-balances'
  | 'roth-line-absent'
  | 'loan-change'
  | 'new-purchase-before-plan'
  | 'new-purchase-after-plan'
  | 'set-withdrawal-never'
  | 'set-withdrawal-under-60'
  | StockFallRefusal['kind']

const REFUSAL_KEYS: Readonly<Record<Exclude<WhatIfRunRefusal['kind'], WordedRefusal>, CopyKey>> = {
  'duplicate-target': 'workbenchRailRefusedDuplicate',
  'stop-year-all-retired': 'workbenchRailRefusedAllRetired',
  'line-gone': 'workbenchRailRefusedLineGone',
  'line-repeat-changed': 'workbenchRailRefusedLineRepeat',
  'line-start-changed': 'workbenchRailRefusedLineStart',
  'line-already-there': 'workbenchRailRefusedLineThere',
  'spending-no-budget': 'workbenchRailRefusedNoBudget',
  'spending-total-on-budget': 'workbenchRailRefusedTotalOnBudget',
  'budget-dropped': 'workbenchRailRefusedBudgetDropped',
  'account-gone': 'workbenchRailRefusedAccountGone',
  'deposits-kind-takes-none': 'workbenchRailRefusedTakesNoDeposits',
  'deposits-owner-not-working': 'workbenchRailRefusedOwnerRetired',
  'deposits-field-not-on-kind': 'workbenchRailRefusedEmployerField',
  'person-gone': 'workbenchRailRefusedPersonGone',
  'claim-age-already-claimed': 'workbenchRailRefusedClaimed',
  'claim-age-in-the-past': 'workbenchRailRefusedClaimPast',
  'pace-not-inherited': 'workbenchRailRefusedPaceNotInherited',
  'pace-year-outside': 'workbenchRailRefusedPaceYear',
  'no-seed': 'workbenchRailRefusedNoSeed',
  'futures-differ': 'workbenchRailRefusedFutures',
  'one-time-gone': 'workbenchRailRefusedOneTimeGone',
  'later-stop-one-works': 'trayRefusedLaterStop',
  'income-already-there': 'trayRefusedIncomeThere',
  'account-already-there': 'trayRefusedAccountThere',
  'new-account-owner-not-working': 'trayRefusedAccountOwner',
  'new-account-second-hsa': 'trayRefusedSecondHsa',
  'loan-gone': 'trayRefusedLoanGone',
  'loan-already-there': 'trayRefusedLoanThere',
  'new-loan-unpayable': 'trayRefusedLoanUnpayable',
  'new-loan-before-plan': 'trayRefusedLoanOld',
  'purchase-already-there': 'trayRefusedPurchaseThere',
}

/** The unsettled item's words by its kind (exhaustive, insight 147): a gift's ask whether its money came, a sale's
 *  whether it closed. */
const ONE_TIME_UNSETTLED_WORDS: Readonly<Record<OneTimeInflowKind, (name: string, year: number, balancesYear: number) => string>> = {
  gift: slots.workbenchRailRefusedOneTimeUnsettledGift,
  homeSale: slots.workbenchRailRefusedOneTimeUnsettledSale,
}

/** A move outside the plan's years, by the item's kind: a sale's words say it moves only after its own year. */
const ONE_TIME_YEAR_OUTSIDE_WORDS: Readonly<Record<OneTimeInflowKind, (r: Extract<WhatIfRefusal, { kind: 'one-time-year-outside' }>) => string>> = {
  gift: (r) => slots.workbenchRailRefusedOneTimeYearOutsideGift(r.name, r.year, r.firstYear, r.lastYear),
  homeSale: (r) => slots.workbenchRailRefusedOneTimeYearOutsideSale(r.name, r.year, r.firstYear, r.lastYear, r.itemYear),
}

/** A loan lever the plan's loan no longer allows, in words that name the loan. */
const LOAN_CHANGE_WORDS: { readonly [K in LoanChangeProblem['kind']]: (name: string, p: Extract<LoanChangeProblem, { kind: K }>) => string } = {
  'payment-lower': (name, p) => slots.trayRefusedLoanPayment(name, formatMoneyCents(p.planPayment)),
  'year-later': (name, p) => slots.trayRefusedLoanYear(name, p.endYear),
  'year-after-payment': (name, p) => slots.trayRefusedLoanYearPaid(name, p.endYear),
  unpayable: (name) => slots.trayRefusedLoanNever(name),
  'year-passed': (name, p) => slots.trayRefusedLoanPassed(name, p.payoffYear, p.firstYear),
  'plan-ended': (name, p) => slots.trayRefusedLoanEnded(name, p.endYear),
  'start-before-plan': (name, p) => slots.trayRefusedLoanOldStart(name, p.firstYear),
  'balance-before-plan': (name, p) => slots.trayRefusedLoanOldBalance(name, p.firstYear),
}

/** A refusal in words, by name (exhaustive over U14's refusals and the runner's). */
export function refusalWords(r: WhatIfRunRefusal | WhatIfRefusal, startCalendarYear: number): string {
  if (r.kind === 'stop-year-outside-window') return slots.workbenchRailRefusedStopWindow(startCalendarYear, startCalendarYear + DATE_OFFSET_WINDOW_TOP)
  if (r.kind === 'deposits-over-limit') return slots.workbenchRailRefusedOverLimitIn(r.year ?? String(startCalendarYear))
  if (r.kind === 'one-time-sale-closed') return slots.workbenchRailRefusedOneTimeClosed(r.name)
  if (r.kind === 'one-time-unsettled') return ONE_TIME_UNSETTLED_WORDS[r.itemKind](r.name, r.year, r.balancesYear)
  if (r.kind === 'one-time-main-homes') return slots.workbenchRailRefusedOneTimeMainHomes(r.name, r.otherName)
  if (r.kind === 'one-time-sale-earlier') return slots.workbenchRailRefusedOneTimeSaleEarlier(r.name, r.saleYear)
  if (r.kind === 'one-time-year-outside') return ONE_TIME_YEAR_OUTSIDE_WORDS[r.itemKind](r)
  if (r.kind === 'one-time-year-in-balances') return slots.workbenchRailRefusedOneTimeInBalances(r.name, r.year, r.balancesYear)
  if (r.kind === 'roth-line-absent') return slots.workbenchRailRefusedRothLine(conversionLineName(r.line), r.firstYear, r.lastYear)
  if (r.kind === 'stock-gone') return slots.workbenchRailRefusedStockGone(r.ticker)
  if (r.kind === 'stock-basis-blank') return slots.workbenchRailRefusedStockBasis(r.ticker)
  if (r.kind === 'stock-fall-empties') return slots.workbenchRailRefusedStockEmpties(r.ticker)
  if (r.kind === 'loan-change') return (LOAN_CHANGE_WORDS[r.problem.kind] as (name: string, p: LoanChangeProblem) => string)(r.name, r.problem)
  if (r.kind === 'new-purchase-before-plan') return slots.trayRefusedPurchaseBefore(r.name, r.year, r.repeats)
  if (r.kind === 'new-purchase-after-plan') return slots.trayRefusedPurchaseAfter(r.name, r.year, r.repeats)
  if (r.kind === 'set-withdrawal-never') return r.why === 'ended' ? copy.trayRefusedSetEnded : copy.trayRefusedSetAfter
  if (r.kind === 'set-withdrawal-under-60') {
    const you = (r.name?.trim() ?? '') === '' && r.personIndex === 0
    return slots.trayRefusedSetUnder60(you ? 'you' : r.name?.trim() || 'your spouse', you, r.opens)
  }
  if (r.kind === 'new-account-owner-not-working' && r.forOne === true) return copy.trayRefusedAccountOwnerOne
  return copy[REFUSAL_KEYS[r.kind]]
}

// ---------------------------------------------------------------------------
// A withdrawal policy and a Roth plan in words (moved out of `RailLevers.tsx` by Act 6's RC0, unchanged)
// ---------------------------------------------------------------------------

export const POLICY_LABEL: Readonly<Record<DrawdownPolicy, CopyKey>> = {
  proportional: 'leverPolicyProportional',
  'taxable-first': 'leverPolicyTaxableFirst',
  'pre-tax-first': 'leverPolicyPreTaxFirst',
  'bracket-fill': 'leverPolicyBracketFill',
  custom: 'leverPolicyCustom',
}

/** What each withdrawal order does, in one home: Settings' line under the row, and the tray picker's line under each choice
 *  (a page that shows the label "Taxable first" says once what "Taxable" holds). */
export const POLICY_HELP: Readonly<Record<DrawdownPolicy, CopyKey>> = {
  proportional: 'leverPolicyProportionalHelp',
  'taxable-first': 'leverPolicyTaxableFirstHelp',
  'pre-tax-first': 'leverPolicyPreTaxFirstHelp',
  'bracket-fill': 'leverPolicyBracketFillHelp',
  custom: 'leverPolicyCustomHelp',
}

export const BUCKET_LABEL: Readonly<Record<DrawdownOrderKey, CopyKey>> = {
  taxable: 'leverOrderBucketTaxable',
  pretax: 'leverOrderBucketPretax',
  roth: 'leverOrderBucketRoth',
}

/** A withdrawal policy in words: a named policy's label, or a custom order first to last. */
export function policyWords(policy: DrawdownPolicy, order: readonly DrawdownOrderKey[] | undefined): string {
  return policy === 'custom' && order !== undefined ? slots.workbenchFactOrder(order.map((k) => copy[BUCKET_LABEL[k]])) : copy[POLICY_LABEL[policy]]
}

/** An inherited IRA's pace in words (KTD21): the tray's compared value and Settings' value. `lawLastYear` is the year
 *  the law empties the account, where "even amounts" end. */
export function paceWords(pace: InheritedPace, lawLastYear: number): string {
  if (pace.kind === 'law-minimum') return copy.trayPaceLawMinimum
  return pace.kind === 'even' ? slots.trayPaceEven(lawLastYear) : slots.trayPaceEvenTo(pace.lastYear)
}

/** A Roth plan in words, on the plan's clock: a list's stretches one after another, each with its own years. A line plan (gap 6's KTD11) names its line and the years the committed
 *  answer's rows fill to it (`rothLinePlan.lineYears`; `committed` absent or null: the line alone), never an amount. */
export function rothWords(
  plan: RothConversionPlan | undefined,
  startCalendarYear: number,
  anchor: BandPlanClockAnchor,
  committed: CommittedPlanRows | null = null,
): string {
  if (plan === undefined) return copy.workbenchRailRecRothNone
  if (isRothStretches(plan)) {
    return slots.workbenchFactRothStretches(
      rothStretches(plan).map((s) => {
        if (!isRothLinePlan(s)) return rothWords(s, startCalendarYear, anchor)
        const ly = lineYears(s, committed, plan)
        const from = startCalendarYear + s.startYearOffset
        return slots.workbenchFactRothStretchLine(conversionLineName(s.line), from, from + s.years - 1, ly?.fills ?? null)
      }),
    )
  }
  if (isRothLinePlan(plan)) {
    const ly = lineYears(plan, committed)
    return slots.workbenchFactRothLine(conversionLineName(plan.line), ly?.fills ?? null, ly?.none)
  }
  const startYear = startCalendarYear + plan.startYearOffset
  return slots.workbenchFactRoth(railMoney(plan.annualAmountReal), startYear, startYear < anchor.startCalendarYear + anchor.yearsSincePlanBuilt, plan.years)
}
