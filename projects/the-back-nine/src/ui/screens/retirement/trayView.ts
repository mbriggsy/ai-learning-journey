/**
 * src/ui/screens/retirement/trayView.ts: the Action Items tray's one pure composer (plan docs/plans/6-rightcapital-ui-
 * plan.md, RC4, "The Action Items tray"; ref 2.8; `rc-analysis/action-items__cleanshot-2024-10-28-at-15-44-44-copy.png`).
 * `ActionItemsTray.tsx` draws what this returns and decides nothing: which rows show and in which column group, each
 * row's compared value, the changed marks, how a typed value becomes a lever (or none), the pending bundle's refusal by
 * name, and what Apply says. U15's rail logic (`railChrome.ts`: `railOffers`, `applyState`, `refusalWords`, `stopWords`)
 * is reused, never re-derived.
 *
 * THE COLUMN GROUPS (ref 2.8's table): left, Financial goals (the stop year: working households only, one calendar year,
 * valid years only; then each purchase this what-if adds), Savings (each working owner's account deposit; the employer's figure as a sub-row only while the
 * deposit is lowered below the plan's, D7), Expenses (the one-figure total, or one row per budget line: amount and kind,
 * taken out; a line added only in this what-if wears the green dot with a "+" and words); right, Strategies (Social
 * Security, one indented row per person not yet claimed; the withdrawal order; each inherited IRA's pace, one indented
 * row per account (U17); Roth conversions: none, or amount, start and years; how the savings are invested; the spending
 * style, RightCapital's "Retirement Spending" row after its allocation and strategy rows (gap 9's U6); the marketplace
 * subsidy rules).
 *
 * PENDING UNTIL REFRESH: the tray edits a PENDING bundle; the left half runs the COMMITTED one (`useWhatIf`). Every commit
 * function here maps a typed value to the lever it means, or to `null` when the value is the plan's own (no lever that
 * changes nothing is ever held). A row is CHANGED when the pending bundle holds its lever: three cues on the box (blue-ink
 * words on the pale blue box, medium weight, a 2 px left bar), and its own "back to the plan".
 *
 * NO LEAN WORDS (R20): nothing here says a change helps or costs; the left half's counts say what it does. The one
 * exception compares two counts the page prints: Recommended, where it reads lower than your plan with the household's
 * spending style ({@link pickReadsLower}), since its ranking was made without it.
 */
import { loanLumpWords } from '../profile/drawers/loanFields'
import { saleKept } from '../profile/drawers/oneTimeFields'
import { applyBundle, loansUnder, oneTimeLeverChanges, stockFall, type StockFallRefusal } from '@intake/whatIf'
import { changeLoan, loanEndYear, loanSchedule, type LoanChange, type LoanChangeProblem } from '@intake/loanSchedule'
import { owesDeductedAnswer } from '@intake/accountForm'
import { formatMoneyCents } from '@intake/moneyFormat'
import { nominalDeflator } from '@intake/priceFrame'
import { saleEffects, saleLeavesBehind } from '@intake/saleCosts'
import { bothWork, laterStopSaved, typedStopsFor } from '@intake/laterStop'
import { acaPricedForRun, buildControlPreviewParams, healthcarePriced, isDateRoute, KIND_TO_BUCKET, medicareOnlyPriced, noDiscountInRun, pricedStateForRun, spendingRuleBuildForRun, spineMedicarePriced } from '@intake/intakeMap'
import { linePlanHasLineYear, offeredConversionLines } from '@intake/conversionLines'
import { rothPlanMissingField, rothPlanWindowMissingField } from '@intake/rothPlan'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { isMedicareLine, isRothLinePlan, isRothStretches, MARKETPLACE_LIMIT_LINE, rothPlanOf, rothStretches, sameRothConversionPlan, WHAT_IF_STOCK_FALLS } from '@shared/model'
import type { LaterStopV23, LoanRecord, PurchaseRecord, WhatIfAccountV24, WhatIfIncomeStreamV24, WhatIfStockFall, SpendingStart } from '@shared/model'
import { LATER_STOP_YEARS_MAX } from '@shared/incomeBounds'
import type { BudgetLineItem, ConversionLine, BudgetTier, DrawdownOrderKey, DrawdownPolicy, InheritedPace, RothConversionLinePlan, RothConversionPlan, RothConversionStretch, SpendingStyleV15, WhatIfBudgetLineV6, WhatIfLeverKind, WhatIfLeverV6 } from '@shared/model'
import type { SetWithdrawal } from '@shared/model'
import { sameSetWithdrawals, setWithdrawalOpens, sharedSetYear } from '@intake/setWithdrawals'
import { setSourceAccounts, setSourceOf, setWithdrawalSaid, setWithdrawalTooEarly, setWithdrawalYearNotes } from '../../setWithdrawalWords'
import { canonicalIdentityToken } from '@shared/model'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { copy, slots, type EnteredStopWords, type LineAbsentRun, type StopTimes } from '../../copy'
import { rothPlanStartFor, type BandPlanClockAnchor } from '../../bandAnnotations'
import { showMedicarePricedNote, yearSpanWords } from '../../healthSheetChrome'
import { marketplaceCrossing, marketplaceGap } from '../../marketplaceCrossing'
import { formatActionableDollar, formatCeilingDollar, formatEnteredDollar } from '../../money'
import { composeRothOmissionsNote, marketplaceDiscountShown, type CopayHelp, type CopayHelpReach } from '../../stateTaxDisclosure'
import { withinCopayHelp } from '@engine/healthOverlay'
import { priceFrameOf } from '@intake/ownRates'
import type { RunRows } from './cashFlowsView'
import {
  applyState,
  BUCKET_LABEL,
  leverTarget,
  lineName,
  oneTimeOffers,
  paceWords,
  POLICY_HELP,
  POLICY_LABEL,
  policyWords,
  railMoney,
  refusalWords,
  rothWords,
  stopWords,
  type ClaimOffer,
  type DepositOffer,
  type FallOffer,
  type OneTimeOffer,
  type PaceOffer,
  type RailOffers,
  type SetSource,
} from '../../workbench/railChrome'
import { priceFrameOfMeta, draftStopTimes, enteredAccountName, tablePerson } from '../../workbench/tableRun'
import { stopWords as enteredStopWords } from '../profile/stopWords'
import { endedWords, incomeCardName } from '../profile/profileView'
import { monthYearWords } from '../profile/drawers/loanFields'
import { purchaseTwinWords, purchaseWords } from '../profile/drawers/purchaseFields'
import { headlineReadingFor, styledHalfOf, type RuledPair, type WhatIfSlotView } from '../../workbench/whatIfRun'
import { countWords, readingCount } from '../../readingCount'
import { styleName } from '../../spendingStyleName'
import { conversionLineChoice, conversionLineDetail, conversionLineName, heldLineWindow, lineAbsentRuns, lineStretchesOf, lineYears, rothGapYears, type CommittedPlanRows } from '../../rothLinePlan'
import { yieldEstimateFlags } from '../../yieldEstimateFlag'

// ── Rows ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** What a row's control is; the component switches on `kind`. */
export type TrayControl =
  | { readonly kind: 'stop'; readonly value: number; readonly min: number; readonly max: number }
  /** Where both people work: a stop year for each of them ({@link StopsForm}), your plan's beside it. `holdsStop`: the
   *  what-if holds a first-stop lever, even one whose year your plan's own date has since reached. */
  | { readonly kind: 'stops'; readonly offer: StopsOffer; readonly value: StopsForm; readonly holdsStop: boolean }
  | { readonly kind: 'deposit'; readonly offer: DepositOffer; readonly value: number }
  | { readonly kind: 'employer'; readonly offer: DepositOffer; readonly deposit: number; readonly value: number | undefined }
  | { readonly kind: 'total'; readonly plan: number | undefined; readonly value: number | undefined }
  | { readonly kind: 'line'; readonly line: WhatIfBudgetLineV6; readonly shown: WhatIfBudgetLineV6; readonly removed: boolean }
  | { readonly kind: 'added'; readonly line: WhatIfBudgetLineV6 }
  | { readonly kind: 'added-income'; readonly stream: WhatIfIncomeStreamV24 }
  | { readonly kind: 'added-account'; readonly account: WhatIfAccountV24 }
  | { readonly kind: 'added-loan'; readonly loan: LoanRecord }
  | { readonly kind: 'added-purchase'; readonly purchase: PurchaseRecord }
  /** One of the plan's loans: its payment and its early payoff year, two boxes over the one lever (`change`: what it holds). */
  /** `loan`: as this what-if's home sales leave it, so the boxes hold what it runs. `plan`: the plan's own. */
  | { readonly kind: 'loan'; readonly loan: LoanRecord; readonly plan: LoanRecord; readonly change: LoanChange }
  /** A kept what-if's change to a loan the plan no longer holds: only the way back. */
  | { readonly kind: 'loan-gone'; readonly change: LoanChange }
  | { readonly kind: 'claim'; readonly offer: ClaimOffer; readonly value: number; readonly min: number; readonly max: number }
  | { readonly kind: 'order'; readonly policy: DrawdownPolicy; readonly order: readonly DrawdownOrderKey[]; readonly offered: readonly DrawdownPolicy[] }
  /** The Roth row (gap 6's U7): the plan's, the held lever's, and the lines its picker offers (`offeredConversionLines`). */
  | {
      readonly kind: 'roth'
      readonly plan: RothConversionPlan | undefined
      readonly held: RothConversionPlan | 'none' | undefined
      /** The picker's choices, each line by its name (`conversionLineChoice`) with, under it in the list, where it sits
       *  and what crossing it costs in the first year a fill can reach it (`conversionLineDetail`). */
      readonly choices: readonly { readonly value: ConversionLine; readonly label: string; readonly detail?: string }[]
    }
  /** The set withdrawals: the plan's, the held lever's, and the account groups each can come from. */
  | { readonly kind: 'sets'; readonly plan: readonly SetWithdrawal[]; readonly held: readonly SetWithdrawal[] | undefined; readonly sources: readonly { readonly value: string; readonly label: string; readonly detail?: string }[] }
  | { readonly kind: 'mix'; readonly held: { readonly stock: number; readonly bond: number; readonly cash: number } | undefined }
  | { readonly kind: 'aca'; readonly plan: boolean; readonly value: boolean }
  /** The spending style (map gap 9's U6, R18, KTD14): the plan's own, the choice shown (the held lever's, else the
   *  plan's), and the choices the picker offers, each a style's name with, for a rule, which settings picking it runs. */
  | { readonly kind: 'style'; readonly plan: SpendingStyleV15 | undefined; readonly value: StyleChoice; readonly choices: readonly { readonly value: StyleChoice; readonly label: string; readonly detail?: string }[] }
  /** An inherited IRA's pace (U17): the rule shown (the held lever's, else the plan's). */
  | { readonly kind: 'pace'; readonly offer: PaceOffer; readonly value: InheritedPace }
  /** An inheritance, gift or home sale (the one-time what-if plan's KTD7): the choices the row draws (the offer's open
   *  ones, plus the held lever's even where the offer no longer opens it, so the row always shows what the what-if holds
   *  with its way back; just "planned" draws the plan's year as text), the choice shown, and the year a move shows (the
   *  held move's, else the plan's). */
  | { readonly kind: 'one-time'; readonly offer: OneTimeOffer; readonly choices: readonly OneTimeChoice[]; readonly value: OneTimeChoice; readonly year: number }
  /** A single stock's fall (U21): the choices the row draws (no fall, the falls that can run, and the held one even where
   *  it no longer can, so the row always shows what the what-if holds), and the one shown. */
  | { readonly kind: 'stock-fall'; readonly offer: FallOffer; readonly choices: readonly StockFallChoice[]; readonly value: StockFallChoice }
  /** A group's own row (Social Security over its people, the inherited IRAs' pace over its accounts): its name, no
   *  control. */
  | { readonly kind: 'group' }

export interface TrayRowView {
  /** The row's id: its lever's target (`leverTarget`), or its kind where one row holds the kind. */
  readonly id: string
  readonly lever: WhatIfLeverKind
  readonly label: string
  /** The compared plan's value, as plain text. */
  readonly compared: string
  /** The pending bundle holds this row's lever (the three cues and the row's own way back). */
  readonly changed: boolean
  /** A sub-row (Social Security's people; the employer's figure under its account). */
  readonly indent?: boolean
  /** A line added only in this what-if: the green dot's words. */
  readonly added?: string
  /** Lines under the row's control (the stop year's sentence; why a change waits). */
  readonly notes: readonly string[]
  /** The pending bundle's own refusal said on this row, announced (gap 6's KTD12, the Roth row's line plan with no year
   *  of its line); never a held choice. */
  readonly refusal?: string
  readonly control: TrayControl
}

/** A one-time row's three choices: the plan's own year, leave it out, or another year. */
export type OneTimeChoice = 'planned' | 'out' | 'moved'

/** A single stock's row: no fall (the plan's own), or one of the two falls. */
export type StockFallChoice = 'none' | WhatIfStockFall

/** The spending style row's three choices: keeps pace with inflation (no style), or one of the two rules. */
export type StyleChoice = 'none' | SpendingStyleV15['style']

export interface TraySectionView {
  readonly id: 'goals' | 'income' | 'savings' | 'expenses' | 'loans' | 'strategies' | 'one-time' | 'stocks'
  readonly title: string
  readonly rows: readonly TrayRowView[]
  /** Lines under the section's rows (what a deposit change means; why an old budget line can't be changed here). */
  readonly notes: readonly string[]
}

export interface TrayEditItem {
  readonly id: string
  readonly label: string
}

export interface TrayView {
  readonly left: readonly TraySectionView[]
  readonly right: readonly TraySectionView[]
  /** The Edit drawer's checklist: every row a household can show, by section. */
  readonly editSections: readonly { readonly title: string; readonly items: readonly TrayEditItem[] }[]
  /** A budget household can add a spending line (the Edit drawer's "Add a row"). */
  readonly canAddLine: boolean
  /** Someone works, so a new account has deposits to take. */
  readonly canAddAccount: boolean
  /** The pending bundle differs from the committed one: Refresh has work to do. */
  readonly pendingDiffers: boolean
  /** The pending bundle's own refusal, by name (the writers' checks, `applyBundle`), shown before any Refresh. */
  readonly refusal?: string
}

export interface TrayInput {
  /** The committed answer's draft: the draft every what-if is applied to. */
  readonly draft: ScenarioDraft
  /** The year the balances on screen are as of (the Shell's one `oneTimeSaveYear`), the clock `applyBundle` takes (the
   *  one-time what-if plan's KTD4). */
  readonly balancesYear: number
  readonly offers: RailOffers
  readonly pending: readonly WhatIfLeverV6[]
  readonly committed: readonly WhatIfLeverV6[]
  /** The rows the Edit drawer hid. */
  readonly hidden: ReadonlySet<string>
  /** Lowered deposits waiting for the employer's figure (D7), by account id: the typed own deposit. */
  readonly awaitingEmployer: ReadonlyMap<string, number>
  readonly anchor: BandPlanClockAnchor
  /** The date route's crowned lifestyle offset (the run the Roth notes describe prices the ACA discount there), absent
   *  on the spine or with no date. */
  readonly crownedOffset?: number
  /** The committed answer's rows (gap 6's KTD11): the Roth row's compared value names the years the plan's line plan
   *  fills to its line. Absent or null: the line alone. */
  readonly committedRows?: CommittedPlanRows | null
  /** Where those rows stop work in another year, or on other spending, than the stop row's own year (the plan's table,
   *  at the date without its style, `TableMeta.enteredStop`): that year and why, so the Roth row says which year its
   *  conversion years are read with. Absent where the two are one. */
  readonly committedStop?: { readonly at: StopTimes; readonly stop: EnteredStopWords }
  /** The date route's offset the what-if's own run is built at (`whatIfRun.planRunOffset`: the band's, or the window
   *  top), which the line picker's offers, the Roth row's wait words and `applyBundle`'s line check read (gap 6's U7), so
   *  the row and Apply agree. Absent on the spine. */
  readonly runOffset?: number
  /** Whether a conversion could cost help with copays and deductibles ({@link copayHelpReach} over the runs without a
   *  conversion). Absent: `'maybe'`, the clause as shipped. */
  readonly copayHelp?: CopayHelp
  /** The years the plan's own conversions end the marketplace discount ({@link discountEndsReach} over the same runs).
   *  Absent or null: no line. */
  readonly discountEnds?: DiscountEnds | null
}

/** One named future's reading: the years the plan's conversions take past the marketplace limit, the other marketplace
 *  years they only shrink the discount in, and what they cost in every marketplace year they convert in (or cross). */
export interface DiscountEndsFuture {
  /** The years the conversions take past the limit (`marketplaceCrossing`): the whole discount lost. */
  readonly years: readonly number[]
  /** The other marketplace years the plan converts in where the discount still shrinks by a dollar or more. */
  readonly shrinkYears: readonly number[]
  /** The shrink year whose income (the plan's own row) sits closest under that year's limit, and how far, in dollars on
   *  the cent grain, with that year's own limit (`marketplaceGap`; the earlier year on a tie); null with no shrink year. Every measured shrink year
   *  sits within $2,706 of the limit (b9-40), so the line names it: "shrink" alone read as a comfortable year. */
  readonly closestShrink: { readonly year: number; readonly gap: number; readonly limit: number } | null
  /** The years the cost below sums: every marketplace year the plan converts in, and every crossing year. */
  readonly costYears: readonly number[]
  /** The extra income tax over `costYears`, with the conversions less without them. */
  readonly tax: number
  /** The discount lost over `costYears` (the net premium, with less without): the whole of it in a crossing year. */
  readonly discount: number
  /** The first crossing year's limit and its calendar year, named in the line's lead; null with no crossing year. */
  readonly limit: { readonly year: number; readonly value: number } | null
  /** The years the plan converts in off the marketplace (no marketplace income that year): outside the figures. */
  readonly outsideYears: readonly number[]
}

/** The Roth row's discount line's reading: the steady market's crossing years and the rough market's. */
export interface DiscountEnds {
  readonly steady: DiscountEndsFuture
  readonly rough: DiscountEndsFuture
}

/**
 * The years the plan's own conversions end the marketplace discount (the register's Tier 2 *The Roth row says a
 * conversion "can shrink or end" the marketplace discount…*): the plan's rows and the plan's rows without its Roth plan,
 * each in the steady market and the rough one (the copay gate's runs, in that order), judged year by year by
 * `marketplaceCrossing` (Calibration's own judgment, one home). The cost sums every marketplace year the plan converts in,
 * not the crossing years alone (the b9-38 Caddie card, four seats: on `healthss` the crossing years 2027 and 2028 left
 * 2026's conversion out, $3,792 of tax and $2,499 of discount, and "they could cost" read as the whole cost), the sum
 * Health Care's block makes. Null unless all four runs are in hand and current (a stale run could name a year another
 * answer crosses); the plan's subsidy rules decide the limit (`enhanced`: the bigger discount has none, so nothing crosses).
 */
export function discountEndsReach(plan: readonly RunRows[], without: readonly RunRows[], enhanced: boolean): DiscountEnds | null {
  if (plan.length !== 2 || without.length !== 2) return null
  const futures: DiscountEndsFuture[] = []
  for (let i = 0; i < 2; i++) {
    const p = plan[i]!
    const w = without[i]!
    if (p.kind !== 'ready' || p.updating || w.kind !== 'ready' || w.updating) return null
    const years: number[] = []
    const shrinkYears: number[] = []
    const costYears: number[] = []
    const outsideYears: number[] = []
    let tax = 0
    let discount = 0
    let limit: DiscountEndsFuture['limit'] = null
    let closestShrink: DiscountEndsFuture['closestShrink'] = null
    for (const r of p.rows) {
      const calendarYear = p.meta.startCalendarYear + r.t
      if (r.acaIncome === undefined) {
        if (r.conversion >= 1) outsideYears.push(calendarYear)
        continue
      }
      const x = w.rows.find((y) => y.t === r.t)
      if (x === undefined) continue
      const crossing = marketplaceCrossing(r, x, calendarYear, enhanced, priceFrameOfMeta(p.meta))
      if (crossing === null && !(r.conversion >= 1)) continue
      const lost = r.premiums.acaNet - x.premiums.acaNet
      if (crossing !== null) {
        years.push(calendarYear)
        limit ??= { year: calendarYear, value: crossing.limit }
      } else if (lost >= 1) {
        shrinkYears.push(calendarYear)
        const near = marketplaceGap(r, calendarYear, enhanced, priceFrameOfMeta(p.meta))
        if (near !== null && (closestShrink === null || near.gap < closestShrink.gap)) closestShrink = { year: calendarYear, ...near }
      }
      costYears.push(calendarYear)
      tax += r.taxPaid - x.taxPaid
      discount += lost
    }
    futures.push({ years, shrinkYears, closestShrink, costYears, tax, discount, limit, outsideYears })
  }
  return { steady: futures[0]!, rough: futures[1]! }
}

/** How the Roth row frames its discount line: the run prices the household's state (`statePriced`: the tax is federal
 *  and state, else federal alone); the row offers a fill up to the marketplace limit that the plan and the what-if don't
 *  already hold (`fill`); the what-if doesn't already hold None (`showNone`); and the year the plan's table stops work in,
 *  where the answer reads the style at another (`readAt`, {@link TrayInput.committedStop}: the line's figures come from
 *  that table, so they are not the answer's), else null. */
export interface DiscountEndsFrame {
  readonly statePriced: boolean
  readonly fill: boolean
  readonly showNone: boolean
  readonly readAt: { readonly at: StopTimes; readonly stop: EnteredStopWords } | null
}

/** The Roth row's discount line ({@link slots.rothDiscountEnds}), or null where neither market has a crossing year. The
 *  figures read the steady market where it has a crossing year, else the rough one, over that market's `costYears`: the
 *  discount lost and the extra tax as two facts, each rounded up (the ceiling dialect: a cost never prints below the
 *  truth), never one summed "cost" (the b9-38 fix read: $58,000 against $80,000 converted read as 72¢ lost a dollar);
 *  the tax only where it rounds to a dollar or more, the discount always (a crossing year loses it by construction). */
export function discountEndsWords(d: DiscountEnds | null | undefined, frame: DiscountEndsFrame): string | null {
  if (d === null || d === undefined) return null
  if (d.steady.years.length === 0 && d.rough.years.length === 0) return null
  const market = (f: DiscountEndsFuture) => ({
    ends: f.years.length === 0 ? null : yearSpanWords(f.years),
    one: f.years.length === 1,
    shrinks: f.shrinkYears.length === 0 ? null : yearSpanWords(f.shrinkYears),
  })
  const priced: 'steady' | 'rough' = d.steady.years.length > 0 ? 'steady' : 'rough'
  const f = d[priced]
  // The shrink year closest to the limit across both markets (the steady one on a tie), its gap rounded DOWN as
  // Calibration's readout prints the same year's gap (`formatActionableDollar`), so the two pages agree and the figure
  // never reads farther from the limit than the run puts it. The market is named unless both print the same year and gap.
  const s = d.steady.closestShrink
  const r = d.rough.closestShrink
  const pick = s !== null && (r === null || s.gap <= r.gap) ? { c: s, market: 'steady' as const } : r !== null ? { c: r, market: 'rough' as const } : null
  const same = s !== null && r !== null && s.year === r.year && formatActionableDollar(s.gap) === formatActionableDollar(r.gap)
  const closest =
    pick === null
      ? null
      : {
          year: pick.c.year,
          gap: pick.c.gap < 1 ? null : formatActionableDollar(pick.c.gap),
          limit: formatEnteredDollar(Math.round(pick.c.limit)),
          market: same ? null : pick.market,
        }
  return slots.rothDiscountEnds(market(d.steady), market(d.rough), closest, {
    market: priced,
    limit: { value: formatEnteredDollar(Math.round(f.limit!.value)), year: f.limit!.year },
    span: yearSpanWords(f.costYears),
    one: f.costYears.length === 1,
    discount: formatCeilingDollar(f.discount),
    tax: f.tax >= 1 ? formatCeilingDollar(f.tax) : null,
    federalOnly: !frame.statePriced,
    outside: f.outsideYears.length === 0 ? null : { years: yearSpanWords(f.outsideYears), one: f.outsideYears.length === 1 },
  }, { fill: frame.fill, showNone: frame.showNone }, frame.readAt)
}

/**
 * Whether a conversion's extra income could cost help with copays and deductibles (the copay clause's D7 gate, the
 * register's *The 2026-10-06 pre-land read's other pre-existing findings…*): the runs WITHOUT a conversion, each in the
 * steady market and the rough one, read year by year. `'above'` only where every run is in hand and current, at least
 * one year is priced on the marketplace, and every such year's income for the marketplace (`acaIncome`, the income the
 * help reads) sits over 2.5 × that year's poverty line for the people living (the engine's `withinCopayHelp`, the one
 * predicate the many-futures run's count reads too, in the year's own frame: insights 132 and 139). Anything else is
 * `'maybe'`, which keeps the clause as shipped (a cost named that may not bite errs gloomy; a dropped one that bites is
 * rosy). Never income minus the conversion: a conversion's tax draws add income too, so that estimate runs high and would
 * drop the clause where it applies; only a real run without the conversion reads it.
 */
export function copayHelpReach(runs: readonly RunRows[]): CopayHelpReach {
  let priced = false
  for (const run of runs) {
    if (run.kind !== 'ready' || run.updating) return 'maybe'
    for (const r of run.rows) {
      if (r.acaIncome === undefined) continue
      priced = true
      if (withinCopayHelp(r.acaIncome, r.alive.filter(Boolean).length, run.meta.startCalendarYear + r.t, priceFrameOfMeta(run.meta))) return 'maybe'
    }
  }
  return priced ? 'above' : 'maybe'
}

/**
 * The Roth row's honesty lines, the deleted Roth sheet's own (`RothLever.tsx` at 7f56682e9; plan 5.2 moves an honesty
 * line with its surface): the Medicare residual where the run priced Medicare and the household reaches no health door
 * (`showMedicarePricedNote`), the funding note, and what a conversion's comparison leaves out
 * (`composeRothOmissionsNote`: the state-tax item by the run's priced state, the pre-65 clause by the draft's ages and
 * whether the run prices the ACA discount, and the discount named by the rules each side runs under, the what-if's from
 * its committed bundle). Each through the producer the sheet called, never re-derived.
 */
export function rothNotes(
  draft: ScenarioDraft,
  crownedOffset: number | undefined,
  committed: readonly WhatIfLeverV6[] = [],
  copayHelp: CopayHelp = 'maybe',
  discountEnds: DiscountEnds | null = null,
  controls: Omit<DiscountEndsFrame, 'statePriced'> = { fill: false, showNone: true, readAt: null },
): readonly string[] {
  const medicarePriced = isDateRoute(draft) || spineMedicarePriced(draft)
  // The discount the numbers carry: the plan's rules, and the what-if's where its run (the committed bundle) tries others.
  const planBigger = draft.enhancedSubsidies === true
  const rules = committed.find((l) => l.kind === 'aca-subsidy')
  const discount = marketplaceDiscountShown(planBigger, rules?.kind === 'aca-subsidy' ? rules.enhanced : planBigger)
  // `null` where nothing is left out (the state-priced all-65+ household since the surtax build's U5): no note at all.
  const omissions = composeRothOmissionsNote(pricedStateForRun(draft) !== undefined, medicareOnlyPriced(draft) || noDiscountInRun(draft, crownedOffset), acaPricedForRun(draft, crownedOffset), discount, copayHelp)
  // Whether THIS plan's conversions end the discount the note says a conversion "can shrink or end": right after it.
  const ends = discountEndsWords(discountEnds, { statePriced: pricedStateForRun(draft) !== undefined, ...controls })
  return [
    ...(showMedicarePricedNote({ medicarePriced, reachesHealthDoor: healthcarePriced(draft) }) ? [copy.rothMedicareResidualNote] : []),
    copy.rothFundingNote,
    ...(omissions === null ? [] : [omissions]),
    ...(ends === null ? [] : [ends]),
  ]
}

/**
 * The Roth row's lines for a plan that fills to a line (gap 6's U7, KTD12 and step 2), before `rothNotes`:
 *  - with no Roth lever held and no refusal of the pending bundle's (`lineAbsent`, which rides the row's announced
 *    `refusal` slot instead), the plan's own line read on the committed run where it has no year (`own`: the plan converts
 *    nothing there, so it says so; `rothPlanEchoLine`'s empty arm), then why the plan's window runs past its line's years
 *    (`ownAbsent`, `rothLinePlan.lineAbsentRuns` on the committed rows: the compared column names only the years it fills,
 *    beside the row's own "First year" and "For how many years");
 *  - with a line plan held and not refused, where its window runs past its line's years, the years that have the line and
 *    why the rest have none (`heldWindow`, `rothLinePlan.heldLineWindow` on the what-if's own built params);
 *  - where either column fills to a Medicare surcharge line, what that line is when the money moves (U5's published-line
 *    aim, the words Details' Medicare note carries);
 *  - where either column fills to a line, the yield's source line for each brokerage account the run reads on the
 *    estimate (the line a fill sits under counts that estimate; no link here, the tray opens no drawer).
 */
function rothLineNotes(
  draft: ScenarioDraft,
  runOffset: number | undefined,
  held: readonly { readonly stretch: RothConversionLinePlan; readonly window: ReturnType<typeof heldLineWindow> }[],
  own: readonly { readonly stretch: RothConversionLinePlan; readonly absent: readonly LineAbsentRun[] }[],
  /** The plan `own` belongs to: where it is a list, a stretch with no line speaks of its own years alone. */
  ownPlan: RothConversionPlan | undefined,
  lineAbsent: string | undefined,
  shown: readonly RothConversionLinePlan[],
): readonly string[] {
  if (shown.length === 0 && lineAbsent === undefined) return []
  const out: string[] = []
  // The pending bundle's refusal rides the row's own announced slot (`TrayRowView.refusal`), never a plain line.
  if (lineAbsent === undefined && own.length > 0) {
    const params = buildControlPreviewParams(draft, runOffset)
    for (const { stretch, absent } of own) {
      if (params !== null && !linePlanHasLineYear(params, stretch)) {
        const from = draft.startCalendarYear + stretch.startYearOffset
        const name = conversionLineName(stretch.line)
        out.push(ownPlan !== undefined && isRothStretches(ownPlan) ? slots.rothStretchEchoLine(name, from, from + stretch.years - 1, []) : slots.rothPlanEchoLine(name, []))
      }
      if (absent.length > 0) out.push(slots.linePlanWindowWhy(absent))
    }
  }
  for (const { stretch, window } of lineAbsent === undefined ? held : []) {
    if (window === null) continue
    if (window.lineYears.length > 0 && window.absent.length > 0) out.push(slots.linePlanHeldWindow(conversionLineName(stretch.line), window.lineYears, window.absent))
    // A stretch the plan already held with no year of its line: the what-if runs (`applyBundle`), and it still converts nothing.
    if (window.lineYears.length === 0) {
      const from = draft.startCalendarYear + stretch.startYearOffset
      out.push(slots.trayRothHeldNoLine(conversionLineName(stretch.line), from, from + stretch.years - 1))
      if (window.absent.length > 0) out.push(slots.linePlanWindowWhy(window.absent))
    }
  }
  if (shown.some((p) => isMedicareLine(p.line))) out.push(copy.trayRothMedicareLineNote)
  if (shown.length > 0) out.push(...yieldEstimateFlags(draft, true).filter((f) => f.source === 'estimate').map((f) => f.line))
  // Two stretches can share a reason (the money ran out before both): said once.
  return [...new Set(out)]
}

/** The plan's first sim year a Roth plan can still start in: the first offset the ONE plan-clock producer
 *  (`rothPlanStartFor`, U17 §S1) has not passed. */
function firstOpenSimYear(anchor: BandPlanClockAnchor): number {
  let t = 0
  while (rothPlanStartFor(anchor, t).passed) t++
  return t
}

/** The engine's claim window: 62 through 70 (the intake's own rule). */
export const CLAIM_MIN = 62
export const CLAIM_MAX = 70
const upperFirst = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`
const DEFAULT_ORDER: readonly DrawdownOrderKey[] = ['taxable', 'pretax', 'roth']
const PICKABLE: readonly DrawdownPolicy[] = ['proportional', 'taxable-first', 'pre-tax-first', 'bracket-fill', 'custom']
/** The bucket a shortcut names, never offered when the household holds no account there (U15's rule). */
const POLICY_NAMES_BUCKET: Readonly<Record<DrawdownPolicy, DrawdownOrderKey | null>> = {
  proportional: null,
  'taxable-first': 'taxable',
  'pre-tax-first': 'pretax',
  'bracket-fill': null,
  custom: null,
}

const dollars = (v: number): string => slots.trayDollars(railMoney(v))

/** The pending bundle's lever for a target. */
const find = (bundle: readonly WhatIfLeverV6[], target: string): WhatIfLeverV6 | undefined => bundle.find((l) => leverTarget(l) === target)

export function trayView(input: TrayInput): TrayView {
  const { draft, balancesYear, offers, pending, committed, hidden, awaitingEmployer, anchor, crownedOffset, runOffset } = input
  const shows = (id: string) => !hidden.has(id)
  const applied = pending.length === 0 ? null : applyBundle(draft, pending, balancesYear, runOffset)
  // The pending bundle's own run has no year of its line plan's line (gap 6's KTD12): the Roth row's wait words.
  const lineAbsent = applied !== null && !applied.ok && applied.refusal.kind === 'roth-line-absent' ? refusalWords(applied.refusal, draft.startCalendarYear) : undefined
  const edit: { title: string; items: TrayEditItem[] }[] = []

  // ── Financial goals ──
  const goals: TrayRowView[] = []
  const goalItems: TrayEditItem[] = []
  if (offers.stop !== undefined) {
    const stop = offers.stop
    const lever = find(pending, 'stop-year')
    const year = lever?.kind === 'stop-year' ? lever.calendarYear : stop.planYear
    const each = bothWork(draft) && stop.working.length >= 2
    const later = find(pending, 'later-stop')
    // Both stop levers on one copy, so the row names the stops the what-if runs.
    const held = [lever, later].filter((l) => l !== undefined)
    const both = held.length === 0 ? null : applyBundle(draft, held, balancesYear)
    // A stop year the plan can no longer run (kept before the plan moved past it) is refused; who works longer still shows.
    const copied = both?.ok === false && later !== undefined ? applyBundle(draft, [later], balancesYear) : both
    const run = copied?.ok === true ? copied.draft : draft
    const entered = typedStopsFor(draft) !== undefined
    // With stops entered, each one's month and age; the years alone where B9 finds them.
    const stopNotes = [
      entered ? stop.working.flatMap((i) => enteredStopWords(run, i)?.brief ?? []).join(' ') : stopWords(run, stop.working, year),
      entered
        ? copy.trayStopNoteEntered
        : stop.lastYearWith !== undefined
          ? slots.cashFlowsRunStopsHeadline(copy.workbenchRailPlanLabel, draftStopTimes(draft, stop.planYear - draft.startCalendarYear), stop.lastYearWith, false, 'tray')
          : each
            ? copy.trayStopsNote
            : copy.workbenchRailStopNote,
    ]
    goalItems.push({ id: 'stop-year', label: each ? copy.trayStopsRow : copy.workbenchRailStopLabel })
    if (shows('stop-year') && each) {
      goals.push({
        id: 'stop-year',
        lever: 'stop-year',
        label: copy.trayStopsRow,
        compared: '',
        changed: lever !== undefined || later !== undefined,
        notes: stopNotes,
        control: {
          kind: 'stops',
          offer: { min: stop.years[0]!, max: stop.years[stop.years.length - 1]!, planYear: stop.planYear, planLater: laterStopSaved(draft), saved: draft.laterStop },
          value: stopsFormFrom(year, laterStopSaved(run)),
          holdsStop: lever !== undefined,
        },
      })
    } else if (shows('stop-year')) {
      goals.push({
        id: 'stop-year',
        lever: 'stop-year',
        label: copy.workbenchRailStopLabel,
        compared: String(stop.planYear),
        changed: lever !== undefined,
        // Your plan's year is the answer's date, or where the style finds none, the window's last year, said as the pair's
        // plan side says it (S22).
        notes: stopNotes,
        control: { kind: 'stop', value: year, min: stop.years[0]!, max: stop.years[stop.years.length - 1]! },
      })
    }
  }
  if (goalItems.length > 0) edit.push({ title: copy.traySectionGoals, items: goalItems })
  // Each purchase this what-if adds, under the stop rows. A retired couple has no other goal, so the section comes with it.
  for (const l of pending) {
    if (l.kind !== 'new-purchase') continue
    const twin = purchaseTwinWords(draft, l.purchase)
    goals.push({ id: leverTarget(l), lever: 'new-purchase', label: l.purchase.name, compared: copy.workbenchRailRothNone, changed: true, added: copy.workbenchRailLineNew, notes: twin === null ? [] : [twin], control: { kind: 'added-purchase', purchase: l.purchase } })
  }

  // ── Income: only what this what-if adds ──
  let saidLeftOver = false
  // The plan's own answer, which every what-if runs with; said once, under the first income it adds.
  const leftOverNote = (): string[] => {
    if (saidLeftOver) return []
    saidLeftOver = true
    return [draft.retiredIncomeLeft === 'saved' ? copy.trayIncomeLeftSaved : copy.trayIncomeLeftSpent]
  }
  const income = pending.flatMap((l): TrayRowView[] =>
    l.kind !== 'new-income'
      ? []
      : [
          {
            id: leverTarget(l),
            lever: 'new-income',
            label: incomeCardName(draft, l.stream),
            compared: copy.workbenchRailRothNone,
            changed: true,
            added: copy.workbenchRailLineNew,
            notes: leftOverNote(),
            control: { kind: 'added-income', stream: l.stream },
          },
        ],
  )

  // ── Savings ──
  const savings: TrayRowView[] = []
  const savingItems: TrayEditItem[] = []
  for (const offer of offers.deposits) {
    const id = `deposits:${offer.accountId}`
    savingItems.push({ id, label: offer.name })
    if (!shows(id)) continue
    const lever = find(pending, id)
    const awaiting = awaitingEmployer.get(offer.accountId)
    const deposit = awaiting ?? (lever?.kind === 'deposits' ? lever.annualContribution : offer.planDeposit)
    // The question is the account drawer's, asked only once the plan itself holds a deposit there: until then nothing but this
    // row can say how B9 reads the what-if's.
    const account = lever === undefined ? undefined : draft.enteredAccounts.find((a) => a.id === offer.accountId)
    const readAsDeducted = account !== undefined && owesDeductedAnswer({ ...account, annualContribution: deposit }, true)
    savings.push({
      id,
      lever: 'deposits',
      label: offer.name,
      compared: dollars(offer.planDeposit),
      changed: lever !== undefined || awaiting !== undefined,
      notes: [...(offer.planChangesFrom === undefined ? [] : [slots.trayDepositUntil(offer.planChangesFrom)]), ...(readAsDeducted ? [copy.depositDeductedWhatIf] : [])],
      control: { kind: 'deposit', offer, value: deposit },
    })
    if (offer.employer !== undefined && deposit < offer.planDeposit) {
      const held = lever?.kind === 'deposits' ? lever[offer.employer.field] : undefined
      savings.push({
        id: `${id}:employer`,
        lever: 'deposits',
        label: copy.workbenchRailEmployerLabel,
        compared: dollars(offer.employer.plan),
        changed: held !== undefined,
        indent: true,
        // Its waiting words are the row's held words (`ActionItemsTray`'s employer case), so Refresh and Apply stop on it.
        notes: [],
        control: { kind: 'employer', offer, deposit, value: held },
      })
    }
  }
  for (const l of pending) {
    if (l.kind !== 'new-account') continue
    savings.push({
      id: leverTarget(l),
      lever: 'new-account',
      label: enteredAccountName(draft, l.account),
      compared: copy.workbenchRailRothNone,
      changed: true,
      added: copy.workbenchRailLineNew,
      notes: [],
      control: { kind: 'added-account', account: l.account },
    })
  }
  if (savingItems.length > 0) edit.push({ title: copy.traySectionSavings, items: savingItems })

  // ── Expenses ──
  const expenses: TrayRowView[] = []
  const expenseItems: TrayEditItem[] = []
  const spending = offers.spending
  if (spending.kind === 'total') {
    expenseItems.push({ id: 'spending:total', label: copy.workbenchRailSpendTitle })
    if (shows('spending:total')) {
      const lever = find(pending, 'spending:total')
      expenses.push({
        id: 'spending:total',
        lever: 'spending',
        label: copy.workbenchRailSpendTitle,
        compared: spending.plan === undefined ? copy.workbenchRailRothNone : dollars(spending.plan),
        changed: lever !== undefined,
        notes: [],
        control: { kind: 'total', plan: spending.plan, value: lever?.kind === 'spending' && lever.op === 'total' ? lever.annualSpendingReal : spending.plan },
      })
    }
  } else {
    for (const line of spending.lines) {
      const id = `spending:line:${line.id}`
      const name = lineName(line)
      expenseItems.push({ id, label: name })
      if (!shows(id)) continue
      const lever = find(pending, id)
      const removed = lever?.kind === 'spending' && lever.op === 'remove'
      const shown = lever?.kind === 'spending' && lever.op === 'replace' ? lever.line : line
      expenses.push({
        id,
        lever: 'spending',
        label: name,
        compared: lineFigure(line),
        changed: lever !== undefined,
        notes: [],
        control: { kind: 'line', line, shown, removed },
      })
    }
    for (const l of pending) {
      if (l.kind !== 'spending' || l.op !== 'add') continue
      expenses.push({
        id: `spending:line:${l.line.id}`,
        lever: 'spending',
        label: lineName(l.line),
        compared: copy.workbenchRailRothNone,
        changed: true,
        added: copy.workbenchRailLineNew,
        notes: [],
        control: { kind: 'added', line: l.line },
      })
    }
  }
  if (expenseItems.length > 0) edit.push({ title: copy.traySectionExpenses, items: expenseItems })

  // ── Strategies ──
  const strategies: TrayRowView[] = []
  const strategyItems: TrayEditItem[] = []
  if (offers.claims.length > 0) {
    strategyItems.push({ id: 'claim-age', label: copy.traySocialSecurity })
    if (shows('claim-age')) {
      strategies.push({ id: 'claim-age', lever: 'claim-age', label: copy.traySocialSecurity, compared: '', changed: false, notes: [], control: { kind: 'group' } })
      for (const offer of offers.claims) {
        const id = `claim-age:${offer.personIndex}`
        const lever = find(pending, id)
        strategies.push({
          id,
          lever: 'claim-age',
          // The person by name under the group's row (ref 2.8: "Barry Allen · Age 62"); the box's own name says it all.
          label: tablePerson(draft, offer.personIndex, 0, 0).label,
          compared: slots.trayAge(offer.planAge),
          changed: lever !== undefined,
          indent: true,
          notes: [],
          control: {
            kind: 'claim',
            offer,
            value: lever?.kind === 'claim-age' ? lever.claimAge : offer.planAge,
            min: Math.max(CLAIM_MIN, offer.currentAge),
            max: CLAIM_MAX,
          },
        })
      }
    }
  }
  if (offers.order !== undefined) {
    const offer = offers.order
    strategyItems.push({ id: 'withdrawal-order', label: copy.workbenchRailOrderTitle })
    if (shows('withdrawal-order')) {
      const lever = find(pending, 'withdrawal-order')
      const held = lever?.kind === 'withdrawal-order' ? lever : undefined
      const buckets = new Set(draft.enteredAccounts.map((a) => KIND_TO_BUCKET[a.kind]))
      strategies.push({
        id: 'withdrawal-order',
        lever: 'withdrawal-order',
        label: copy.workbenchRailOrderTitle,
        compared: policyWords(offer.policy, offer.order),
        changed: held !== undefined,
        notes: [],
        control: {
          kind: 'order',
          policy: held?.policy ?? offer.policy,
          order: held?.policy === 'custom' ? held.drawdownOrder : (offer.order ?? DEFAULT_ORDER),
          offered: PICKABLE.filter((p) => {
            const named = POLICY_NAMES_BUCKET[p]
            return named === null || buckets.has(named) || p === offer.policy
          }),
        },
      })
    }
  }
  if (offers.sets !== undefined) {
    const { plan, sources } = offers.sets
    strategyItems.push({ id: 'set-withdrawals', label: copy.traySetTitle })
    if (shows('set-withdrawals')) {
      const lever = find(pending, 'set-withdrawals')
      const held = lever?.kind === 'set-withdrawals' ? (lever.choice.kind === 'list' ? lever.choice.list : []) : undefined
      const shown = held ?? plan
      strategies.push({
        id: 'set-withdrawals',
        lever: 'set-withdrawals',
        label: copy.traySetTitle,
        compared: plan.length === 0 ? copy.workbenchRailRothNone : plan.map((w) => upperFirst(setWithdrawalSaid(draft, w))).join('; '),
        changed: held !== undefined,
        notes: shown.length === 0 ? [] : [copy.traySetNote],
        control: {
          kind: 'sets',
          plan,
          held,
          sources: sources.map((s) => {
            const accounts = setSourceAccounts(draft, s)
            return { value: setSourceKey(s), label: upperFirst(setSourceOf(draft, s)), ...(accounts.length > 0 ? { detail: slots.traySetHolds(accounts) } : {}) }
          }),
        },
      })
    }
  }
  if (offers.paces.length > 0) {
    strategyItems.push({ id: 'inherited-pace', label: copy.trayPaceTitle })
    if (shows('inherited-pace')) {
      strategies.push({ id: 'inherited-pace', lever: 'inherited-pace', label: copy.trayPaceTitle, compared: '', changed: false, notes: [copy.trayPaceNote], control: { kind: 'group' } })
      for (const offer of offers.paces) {
        const id = `inherited-pace:${offer.accountId}`
        const lever = find(pending, id)
        strategies.push({
          id,
          lever: 'inherited-pace',
          // The account by name under the group's row, as Social Security's people are.
          label: offer.label,
          compared: paceWords(offer.plan, offer.lastYear),
          changed: lever !== undefined,
          indent: true,
          notes: [],
          control: { kind: 'pace', offer, value: lever?.kind === 'inherited-pace' ? lever.pace : offer.plan },
        })
      }
    }
  }
  if (offers.roth !== undefined) {
    const plan = offers.roth.plan
    strategyItems.push({ id: 'roth', label: copy.workbenchRailRothTitle })
    if (shows('roth')) {
      const lever = find(pending, 'roth')
      const held = lever?.kind === 'roth' ? (lever.conversion.kind === 'plan' ? lever.conversion.plan : 'none') : undefined
      const heldLines = lineStretchesOf(held === 'none' ? undefined : held)
      const planLines = lineStretchesOf(plan)
      const shownPlan = held === 'none' ? undefined : (held ?? plan)
      const gap = shownPlan === undefined ? [] : rothGapYears(shownPlan, draft.startCalendarYear)
      const several = [plan, held === 'none' ? undefined : held].some((p) => p !== undefined && isRothStretches(p))
      const heldParams = heldLines.length > 0 && applied !== null && applied.ok ? { params: buildControlPreviewParams(applied.draft, applied.stopOffsetYears ?? runOffset), start: applied.draft.startCalendarYear } : null
      // From the plan clock's first year not yet passed (an aged plan is never offered a line whose only years are gone).
      const lineChoices = offeredConversionLines(draft, runOffset, (heldLines.length > 0 ? heldLines : planLines).map((s) => s.line), firstOpenSimYear(anchor))
      strategies.push({
        id: 'roth',
        lever: 'roth',
        label: copy.workbenchRailRothTitle,
        compared: plan === undefined ? copy.workbenchRailRothNone : rothWords(plan, draft.startCalendarYear, anchor, input.committedRows ?? null),
        changed: held !== undefined,
        // Whenever either column holds a conversion plan: the what-if's own, or the plan's (its column still holds one
        // when the what-if sets none). A line plan's own lines first (gap 6's U7).
        notes: [
          // The years the plan's line plan converts in are read off its table, at the date without its style: said where the
          // stop row above names another year.
          ...(input.committedStop !== undefined && plan !== undefined && planLines.some((s) => (lineYears(s, input.committedRows, plan)?.fills.length ?? 0) > 0)
            ? [slots.enteredStop('conversions', input.committedStop.at, input.committedStop.stop)]
            : []),
          ...rothLineNotes(
            draft,
            runOffset,
            // The held plan on the what-if's own copy, at the offset its run and Apply read (`applyBundle`'s own check).
            heldLines.map((stretch) => ({ stretch, window: heldParams === null ? null : heldLineWindow(stretch, heldParams.params, heldParams.start) })),
            held === undefined && plan !== undefined ? planLines.map((stretch) => ({ stretch, absent: lineAbsentRuns(stretch, input.committedRows, plan) })) : [],
            plan,
            lineAbsent,
            [...heldLines, ...planLines],
          ),
          ...(gap.length > 0 ? [slots.trayRothGapYears(gap)] : []),
          // The discount line names the fill up to the marketplace limit only where this row offers it and neither column
          // already fills to it (the b9-38 fix read: a plan filling to it can still cross, from an earlier conversion's
          // tax), and None only where the what-if doesn't already hold it.
          ...((held !== undefined && held !== 'none') || plan !== undefined
            ? rothNotes(draft, crownedOffset, committed, input.copayHelp, input.discountEnds ?? null, {
                // Beside several stretches the row's box has no fill to choose, and the others would go on converting.
                fill: !several && lineChoices.some((o) => o.line === MARKETPLACE_LIMIT_LINE) && ![...heldLines, ...planLines].some((s) => s.line === MARKETPLACE_LIMIT_LINE),
                showNone: held !== 'none',
                readAt: input.committedStop ?? null,
              })
            : []),
        ],
        ...(lineAbsent !== undefined ? { refusal: lineAbsent } : {}),
        control: {
          kind: 'roth',
          plan,
          held,
          choices: lineChoices.map((o) => {
            const detail = conversionLineDetail(o.line, o.place, draft.people.map((p) => p.name))
            return { value: o.line, label: conversionLineChoice(o.line), ...(detail !== undefined ? { detail } : {}) }
          }),
        },
      })
    }
  }
  strategyItems.push({ id: 'mix', label: copy.workbenchRailMixTitle })
  if (shows('mix')) {
    const lever = find(pending, 'mix')
    const share = offers.mix.planStockShare
    const path = offers.mix.path
    strategies.push({
      id: 'mix',
      lever: 'mix',
      label: copy.workbenchRailMixTitle,
      compared:
        share === null
          ? copy.workbenchRailRothNone
          : path === undefined
            ? slots.trayMixPlan(String(Math.round(share * 100)))
            : slots.trayMixPlanPath(String(Math.round(share * 100)), String(Math.round(path.stockShare * 100)), path.byYear),
      changed: lever !== undefined,
      notes: path !== undefined ? [slots.trayMixHoldsOne(path.byYear), copy.trayMixNotePath] : [copy.workbenchRailMixNote],
      control: { kind: 'mix', held: lever?.kind === 'mix' ? { stock: lever.stockPct, bond: lever.bondPct, cash: lever.cashPct } : undefined },
    })
  }
  // The spending style (gap 9's U6, R18, KTD14): after the allocation row, as RightCapital's "Inflation Adjusted ▾" sits
  // after its "Current allocation ▾" and "Current strategy ▾" (ref 2.8; `docs/research/rightcapital-spending-strategies.md`).
  strategyItems.push({ id: 'spending-style', label: copy.trayStyleTitle })
  if (shows('spending-style')) {
    const { plan, rulesOffered } = offers.style
    const lever = find(pending, 'spending-style')
    const held = lever?.kind === 'spending-style' ? (lever.choice.kind === 'rule' ? lever.choice.rule : 'none') : undefined
    const planChoice: StyleChoice = plan?.style ?? 'none'
    const value: StyleChoice = held === undefined ? planChoice : held === 'none' ? 'none' : held.style
    // A rule is offered where it builds (KTD14), and the plan's own and the held lever's always are, so the row shows what
    // each column holds with its way back (the withdrawal-order row's `offered` rule; the kit has no disabled option).
    const offered = STYLE_CHOICES.filter((c) => c === 'none' || rulesOffered || c === planChoice || c === value)
    const needsHold = offered.length < STYLE_CHOICES.length
    // A style picked here is read by the what-if's own ring on either route (S21), so the row says only where the hold figure
    // is asked, on a plan that offers no rule.
    const notes = needsHold ? [copy.trayStyleNeedsHold] : []
    strategies.push({
      id: 'spending-style',
      lever: 'spending-style',
      label: copy.trayStyleTitle,
      compared: copy[STYLE_NAME[planChoice]],
      changed: held !== undefined,
      notes,
      control: {
        kind: 'style',
        plan,
        value,
        choices: offered.map((c) => {
          if (c === 'none') return { value: c, label: copy[STYLE_NAME[c]] }
          return { value: c, label: copy[STYLE_NAME[c]], detail: copy[styleSettingsWords(styleRuleFor(c, plan, held === 'none' ? undefined : held), plan)] }
        }),
      },
    })
  }
  if (offers.aca !== undefined) {
    const plan = offers.aca.planEnhanced
    strategyItems.push({ id: 'aca-subsidy', label: copy.workbenchRailAcaTitle })
    if (shows('aca-subsidy')) {
      const lever = find(pending, 'aca-subsidy')
      strategies.push({
        id: 'aca-subsidy',
        lever: 'aca-subsidy',
        label: copy.workbenchRailAcaTitle,
        compared: plan ? copy.leverHealthRegimeEnhanced : copy.leverHealthRegimeReverted,
        changed: lever !== undefined,
        notes: [],
        control: { kind: 'aca', plan, value: lever?.kind === 'aca-subsidy' ? lever.enhanced : plan },
      })
    }
  }
  edit.push({ title: copy.traySectionStrategies, items: strategyItems })

  // ── One-time money (the one-time what-if plan's KTD7): RightCapital's "Existing asset sales", after Strategies ──
  const oneTime: TrayRowView[] = []
  const oneTimeItems: TrayEditItem[] = []
  for (const offer of oneTimeOffers(draft, balancesYear)) {
    const id = `one-time-inflow:${offer.itemId}`
    oneTimeItems.push({ id, label: offer.name })
    if (!shows(id)) continue
    const lever = find(pending, id)
    const held = lever?.kind === 'one-time-inflow' ? lever : undefined
    const value: OneTimeChoice = held === undefined ? 'planned' : held.op === 'leave-out' ? 'out' : 'moved'
    const choices: OneTimeChoice[] = ['planned']
    if (offer.leaveOut || value === 'out') choices.push('out')
    if (offer.move || value === 'moved') choices.push('moved')
    oneTime.push({
      id,
      lever: 'one-time-inflow',
      label: offer.name,
      compared: String(offer.planYear),
      changed: held !== undefined,
      notes: oneTimeNotes(draft, balancesYear, offer, held, pending),
      control: { kind: 'one-time', offer, choices, value, year: held?.op === 'move' ? held.year : offer.planYear },
    })
  }
  if (oneTimeItems.length > 0) edit.push({ title: copy.traySectionOneTime, items: oneTimeItems })

  // ── Single stocks (U21): drawn only for a household that holds one ──
  const stocks: TrayRowView[] = []
  const stockItems: TrayEditItem[] = []
  // A kept what-if can hold a stock the plan has since sold: its row still draws, at $0, with the way back to no fall (the
  // footer says why it isn't run).
  const sold = pending.flatMap((l): FallOffer[] =>
    l.kind === 'stock-fall' && !offers.falls.some((o) => o.ticker === l.ticker) ? [{ ticker: l.ticker, dollars: 0, open: [], shut: { kind: 'stock-gone', ticker: l.ticker } }] : [],
  )
  const fallDraft = applied !== null && applied.ok ? applied.draft : draft
  for (const offer of [...offers.falls, ...sold]) {
    const id = `stock-fall:${offer.ticker}`
    const label = slots.trayStockLabel(offer.ticker)
    stockItems.push({ id, label })
    if (!shows(id)) continue
    const lever = find(pending, id)
    const held = lever?.kind === 'stock-fall' ? lever.to : undefined
    stocks.push({
      id,
      lever: 'stock-fall',
      label,
      compared: dollars(offer.dollars),
      changed: held !== undefined,
      notes: stockFallNotes(draft, offer, held, fallDraft),
      control: { kind: 'stock-fall', offer, choices: ['none', ...WHAT_IF_STOCK_FALLS.filter((to) => offer.open.includes(to) || to === held)], value: held ?? 'none' },
    })
  }
  if (stockItems.length > 0) edit.push({ title: copy.traySectionStocks, items: stockItems })

  // ── Loans: each of the plan's, then what this what-if adds or changes ──
  const loans: TrayRowView[] = []
  // A sale this what-if moves or leaves out takes its loan's payoff along before the loan's own change (`applyBundle`).
  const salesRun = applyBundle(draft, pending.filter((l) => l.kind === 'one-time-inflow'), balancesYear)
  const afterSales = salesRun.ok ? salesRun.draft : draft
  const loanItems: TrayEditItem[] = []
  for (const loan of draft.loans ?? []) {
    const id = `loan:${loan.id}`
    loanItems.push({ id, label: loan.name })
    if (!shows(id)) continue
    const lever = find(pending, id)
    const change: LoanChange = lever?.kind === 'loan' ? { monthlyPayment: lever.monthlyPayment, payoffYear: lever.payoffYear } : {}
    const ran = afterSales.loans?.find((l) => l.id === loan.id) ?? loan
    loans.push({ id, lever: 'loan', label: loan.name, compared: '', changed: lever !== undefined, notes: loanNotes(afterSales, ran, change, draft.startCalendarYear, loan.payoffYear), control: { kind: 'loan', loan: ran, plan: loan, change } })
  }
  for (const l of pending) {
    if (l.kind === 'loan' && !(draft.loans ?? []).some((x) => x.id === l.loanId)) {
      loans.push({ id: leverTarget(l), lever: 'loan', label: copy.trayLoanGone, compared: copy.workbenchRailRothNone, changed: true, notes: [], control: { kind: 'loan-gone', change: l } })
    }
    if (l.kind === 'new-loan') {
      loans.push({ id: leverTarget(l), lever: 'new-loan', label: l.loan.name, compared: copy.workbenchRailRothNone, changed: true, added: copy.workbenchRailLineNew, notes: [], control: { kind: 'added-loan', loan: l.loan } })
    }
  }
  if (loanItems.length > 0) edit.push({ title: copy.profileNetWorthLoans, items: loanItems })

  const rothShown = strategies.some((r) => r.id === 'roth')
  const section = (id: TraySectionView['id'], title: string, rows: readonly TrayRowView[], notes: readonly string[] = []): TraySectionView[] =>
    rows.length > 0 ? [{ id, title, rows, notes }] : []
  return {
    left: [
      ...section('goals', copy.traySectionGoals, goals), ...section('income', copy.traySectionIncome, income), ...section('savings', copy.traySectionSavings, savings, [copy.workbenchRailDepositsSpent]),
      ...section('expenses', copy.traySectionExpenses, expenses, [...(spending.kind === 'lines' && spending.unnamed > 0 ? [copy.workbenchRailSpendUnnamed] : []), ...((draft.purchases?.length ?? 0) > 0 ? [copy.trayPurchasesNote] : [])]),
      ...section('loans', copy.profileNetWorthLoans, loans, pending.some((l) => l.kind === 'loan' || l.kind === 'new-loan') ? [draft.people.length === 1 ? copy.trayLoanOwedOne : copy.trayLoanOwed] : []),
    ],
    right: [...section('strategies', copy.traySectionStrategies, strategies), ...section('one-time', copy.traySectionOneTime, oneTime), ...section('stocks', copy.traySectionStocks, stocks, [copy.trayStockNote])],
    editSections: edit,
    canAddLine: spending.kind === 'lines',
    canAddAccount: draft.people.some((p) => p.workStatus === 'working'),
    pendingDiffers: canonicalIdentityToken(pending) !== canonicalIdentityToken(committed),
    // A line plan with no year of its line is said on the Roth row (KTD12's wait words), never twice; here only while that
    // row is not drawn (no Roth offer, or the Edit drawer hid it), so the words are never lost.
    ...(applied !== null && !applied.ok && !(lineAbsent !== undefined && rothShown) ? { refusal: refusalWords(applied.refusal, draft.startCalendarYear) } : {}),
  }
}

/** Why a stock's row can't offer a fall, in words; a sold stock's is the footer's own refusal, never said twice. */
const STOCK_SHUT_WORDS: Readonly<Record<StockFallRefusal['kind'], ((ticker: string) => string) | null>> = {
  'stock-gone': null,
  'stock-basis-blank': slots.trayStockNeedsBasis,
  'stock-fall-empties': slots.trayStockEmpties,
}

/** A single stock's lines (U21): why a fall can't be tried, and for a held one that runs, the dollars it takes off today's
 *  savings, that a loss on it lowers no tax, and what a spending rule starting today compares the savings with. `run` is the
 *  what-if's own copy, so a style picked in the same what-if is the one named. */
function stockFallNotes(draft: ScenarioDraft, offer: FallOffer, held: WhatIfStockFall | undefined, run: ScenarioDraft): string[] {
  const words = offer.shut === undefined ? null : STOCK_SHUT_WORDS[offer.shut.kind]
  const shut = words === null ? [] : [words(offer.ticker)]
  const fall = held === undefined ? null : stockFall(draft, draft, offer.ticker, held)
  if (fall === null || !fall.ok) return shut
  // All retired, the rule starts today, from the savings before the fall. Someone still working: it starts at the stop, in
  // the plan and in the what-if alike, and never sees the fall, unless the what-if also stops them this year (then it does, and
  // the row says nothing of it).
  const style = run.spendingStyle
  return [
    ...shut,
    slots.trayStockLost(dollars(fall.lost)),
    ...(fall.unusedLoss >= 1 ? [copy.trayStockLoss] : []),
    ...(style !== undefined && !isDateRoute(run) && spendingRuleBuildForRun(run)?.kind === 'rule' ? [slots.trayStockRuleSees(styleName(style.style))] : []),
  ]
}

type OneTimeLever = Extract<WhatIfLeverV6, { readonly kind: 'one-time-inflow' }>

/** A one-time row's lines (KTD7): why its choices are narrowed, where they are (R9, R13), and, for a held change the arm
 *  accepts, what it does in the household's own dollars: a sale's, what goes with it and what does not (R3), and the
 *  housing sentence only on a plan that has a cost to time, a spending line or a purchase that comes every year, and what the
 *  what-if still pays that may be the move's (`saleLeavesBehind`); a gift's, its amount, and moved, the way today's
 *  dollars lean (U5's card). A held change the arm refuses says nothing of what it would do: the footer's refusal line
 *  says why it isn't run. */
function oneTimeNotes(draft: ScenarioDraft, balancesYear: number, offer: OneTimeOffer, held: OneTimeLever | undefined, bundle: readonly WhatIfLeverV6[]): string[] {
  const shut = offer.shut
  const narrowed =
    shut === undefined
      ? []
      : shut.kind === 'main-homes'
        ? [slots.trayOneTimeMainHomesNote(offer.name, shut.otherName)]
        : offer.itemKind === 'gift'
          ? [slots.trayOneTimeFlaggedGiftNote(offer.name, offer.planYear, offer.balancesYear)]
          : [slots.trayOneTimeUnsettledSaleNote(offer.name, offer.planYear, offer.balancesYear)]
  // A move to the item's own year changes nothing (`oneTimeLeverChanges`): no line says it does.
  if (held === undefined || !oneTimeLeverChanges({ year: offer.planYear }, held)) return narrowed
  const copyOf = applyBundle(draft, [held], balancesYear)
  if (!copyOf.ok) return narrowed
  const amount = dollars(offer.amount)
  // What the sale would have brought to savings, once it paid its loans: the figure its card shows.
  const sold = draft.oneTimeInflows?.find((i) => i.id === offer.itemId)
  const brought = sold?.kind === 'homeSale' ? dollars(Math.round(saleKept(draft, sold))) : amount
  if (offer.itemKind === 'gift') {
    if (held.op === 'leave-out') return [...narrowed, slots.trayOneTimeGiftLeftOut(amount)]
    // A set sum of the same face value, priced on the tool's one path for a figure that doesn't follow prices (KTD3), to
    // the nearest $1,000 from $100,000 and the nearest $100 below. A move too small to change it at that scale says
    // nothing of a set sum: "a set $10,000 … about $10,000" would contradict its own lean (the review's round 1).
    const unit = offer.amount >= 100_000 ? 1000 : 100
    const worth = Math.round(offer.amount / nominalDeflator(offer.startYear, held.year - offer.startYear, priceFrameOf(draft)) / unit) * unit
    return [...narrowed, slots.trayOneTimeGiftMoved(amount, held.year, worth < offer.amount ? dollars(worth) : undefined)]
  }
  const what = held.op === 'leave-out' ? slots.trayOneTimeSaleLeftOut(brought) : slots.trayOneTimeSaleMoved(held.year, offer.planYear, offer.mainHome, amount)
  // The costs typed on the sale go where it goes, and so does the payoff of a loan it pays.
  // The loans are read after the whole what-if: it can give one another year of its own.
  const sale = { id: offer.itemId, year: offer.planYear }
  const now = loansUnder(draft, bundle, balancesYear) ?? []
  const { before, after, loansMoved, loansFreed } = saleEffects(draft, { loans: now }, sale, held.op === 'move' ? held.year : null)
  const { buys, borrows, timed } = saleLeavesBehind(draft, now, sale)
  const housing = [
    ...(before || after ? [held.op === 'move' ? copy.trayOneTimeSaleCostsMove : slots.trayOneTimeSaleCostsOut(before, after)] : timed !== null ? [slots.trayOneTimeSaleHousing(offer.planYear, timed)] : []),
    ...(buys.length > 0 || borrows.length > 0 ? [slots.trayOneTimeSaleStillPays(offer.planYear, buys, borrows)] : []),
  ]
  const loans = [
    ...(loansMoved.length > 0 && held.op === 'move' ? [slots.homeSaleLoansMoved(loansMoved, held.year)] : []),
    ...(loansFreed.length > 0 ? [held.op === 'move' ? slots.homeSaleLoansEndFirst(loansFreed, held.year) : slots.homeSaleLoansFreed(loansFreed)] : []),
  ]
  return [...narrowed, [what, ...housing, ...loans].join(' ')]
}

// ── Commits: a typed value to the lever it means (null: the plan's own, no lever) ────────────────────────────────

/** A one-time row (KTD7): the plan's year is no lever; leave it out; or a move, whose year waits while blank and is refused
 *  in words outside the offer's years, never clamped (a year R15's rule flags for a gift gets its own words, R8). The
 *  offer's bounds are the arm's own (`oneTimeOffers`), so a year this lets through is one `applyBundle` runs. */
export function oneTimeCommit(
  offer: OneTimeOffer,
  choice: OneTimeChoice,
  year: number | undefined,
): { readonly kind: 'lever'; readonly lever: WhatIfLeverV6 | null } | { readonly kind: 'wait'; readonly words: string } {
  if (choice === 'planned') return { kind: 'lever', lever: null }
  if (choice === 'out') return { kind: 'lever', lever: { kind: 'one-time-inflow', itemId: offer.itemId, op: 'leave-out' } }
  if (year === offer.planYear) return { kind: 'lever', lever: null }
  const last = offer.lastYear
  const range =
    offer.itemKind === 'homeSale' ? slots.trayOneTimeSaleYearRange(offer.firstYear, last, offer.planYear) : slots.trayOneTimePickYear(offer.firstYear, last)
  if (year === undefined || !Number.isInteger(year)) return { kind: 'wait', words: range }
  if (year >= offer.firstYear && (last === undefined || year <= last)) {
    return { kind: 'lever', lever: { kind: 'one-time-inflow', itemId: offer.itemId, op: 'move', year } }
  }
  // A gift's year inside the plan's years but before the first open one: R15's rule flags it (the offer's first year is
  // the first it leaves unflagged).
  if (offer.itemKind === 'gift' && year >= offer.startYear && year < offer.firstYear) {
    return { kind: 'wait', words: slots.trayOneTimeGiftYearInBalances(offer.firstYear, last, year, offer.balancesYear) }
  }
  return { kind: 'wait', words: range }
}

/** A single stock's fall (U21); no fall is the plan's own, so no lever. */
export function stockFallCommit(ticker: string, choice: StockFallChoice): WhatIfLeverV6 | null {
  return choice === 'none' ? null : { kind: 'stock-fall', ticker, to: choice }
}

/** The stop year (every person still working stops then, KTD15); a year outside the window is not offered. */
export function stopCommit(planYear: number, year: number): WhatIfLeverV6 | null {
  return year === planYear ? null : { kind: 'stop-year', calendarYear: year }
}

/** A stop year for each of two people who both work, as the tray's rows hold it. The job, its pay and its cover belong to
 *  `who`, the one who stops later: they are kept while that person is the later one, and never handed to the other. */
export interface StopsForm {
  readonly years: readonly [number, number]
  readonly who?: 0 | 1 | undefined
  readonly job?: 'same' | 'smaller' | undefined
  readonly pay?: number | undefined
  readonly covers?: boolean | undefined
  /** When Retirement expenses start: the household's answer, not one person's, so it stays when the later person changes.
   *  Undefined: not answered, never owed. */
  readonly spending?: SpendingStart | undefined
}
export interface StopsOffer {
  /** The years the first of them may stop in. */
  readonly min: number
  readonly max: number
  readonly planYear: number
  /** Your plan's own later stop, or undefined: they stop together. */
  readonly planLater: LaterStopV23 | undefined
  /** What your plan has saved about a later job. The same as `planLater`, but where the stops entered fall in one year: there the
   *  answers wait, unread, and two different years take them up again. */
  readonly saved?: LaterStopV23 | undefined
}

/** The rows for a first stop in `first` and who works past it. */
export function stopsFormFrom(first: number, later: LaterStopV23 | undefined): StopsForm {
  if (later === undefined) return { years: [first, first] }
  const last = first + later.years
  return {
    years: later.personIndex === 0 ? [last, first] : [first, last],
    who: later.personIndex,
    job: later.payReal === undefined ? 'same' : 'smaller',
    pay: later.payReal,
    covers: later.coversBoth,
    ...(later.spendingStarts !== undefined ? { spending: later.spendingStarts } : {}),
  }
}

/** Who stops later, or undefined: the same year. */
export const stopsLater = ({ years: [a, b] }: Pick<StopsForm, 'years'>): 0 | 1 | undefined => (a === b ? undefined : a > b ? 0 : 1)

/** One person's year moved. Where that makes the other one the later of the two, the job, pay and cover are asked again, or
 *  read off your plan where it already says them of that person. */
export function stopsMove(offer: StopsOffer, form: StopsForm, person: 0 | 1, year: number): StopsForm {
  const years: readonly [number, number] = person === 0 ? [year, form.years[1]] : [form.years[0], year]
  const who = stopsLater({ years })
  if (who === undefined || who === form.who) return { ...form, years }
  const planJob = offer.planLater ?? offer.saved
  const plan = stopsFormFrom(offer.planYear, planJob)
  // The household's answer: the form's own, or your plan's where the form came from a “same year” what-if, which holds none.
  const kept = form.spending ?? planJob?.spendingStarts
  const spending = kept !== undefined ? { spending: kept } : {}
  if (plan.who !== who) return { years, who, ...spending }
  const { spending: _planOwn, ...own } = plan
  return { ...own, years, ...spending }
}

/** Your plan's own later stop, or another: how its pay is shown (`payPeriod`) is no difference. */
const sameLaterStop = (a: LaterStopV23, b: LaterStopV23 | undefined): boolean =>
  b !== undefined && a.personIndex === b.personIndex && a.years === b.years && a.payReal === b.payReal && a.coversBoth === b.coversBoth && a.spendingStarts === b.spendingStarts

/** The two levers a stop year for each of them means: the first stop (none at your plan's year) and who works past it (none
 *  where your plan already says it). Or the words for what is still to answer, and the row they belong under. The job and
 *  the cover have no safe default: the same job at full pay, and cover for both, are each the rosy guess. */
export function stopsCommit(
  offer: StopsOffer,
  form: StopsForm,
):
  | { readonly kind: 'levers'; readonly stop: WhatIfLeverV6 | null; readonly later: WhatIfLeverV6 | null }
  | { readonly kind: 'wait'; readonly words: string; readonly on: 0 | 1 | 'job' | 'pay' | 'covers' } {
  const who = stopsLater(form)
  const first = Math.min(...form.years)
  const years = Math.max(...form.years) - first
  const wait = (words: string, on: 0 | 1 | 'job' | 'pay' | 'covers') => ({ kind: 'wait' as const, words, on })
  if (first < offer.min || first > offer.max) return wait(slots.trayStopsWindow(offer.min, offer.max), who === 0 ? 1 : 0)
  if (years > LATER_STOP_YEARS_MAX.value) return wait(slots.trayStopsGap(LATER_STOP_YEARS_MAX.value), who ?? 0)
  const stop = stopCommit(offer.planYear, first)
  if (who === undefined) return { kind: 'levers', stop, later: offer.planLater === undefined ? null : { kind: 'later-stop', choice: { kind: 'together' } } }
  if (form.job === undefined) return wait(copy.laterStopJobNeeded, 'job')
  if (form.job === 'smaller' && !(form.pay !== undefined && form.pay > 0)) return wait(copy.laterStopPayNeeded, 'pay')
  if (form.covers === undefined) return wait(copy.trayStopsCoversNeeded, 'covers')
  const planJob = offer.planLater ?? offer.saved
  const monthly = planJob?.payPeriod === 'month' && planJob.personIndex === who
  const laterStop: LaterStopV23 = {
    personIndex: who,
    years,
    ...(form.job === 'smaller' ? { payReal: form.pay!, ...(monthly ? { payPeriod: 'month' as const } : {}) } : {}),
    coversBoth: form.covers,
    ...(form.spending !== undefined ? { spendingStarts: form.spending } : {}),
  }
  return { kind: 'levers', stop, later: sameLaterStop(laterStop, offer.planLater) ? null : { kind: 'later-stop', choice: { kind: 'later', laterStop } } }
}

/** An added income's words on its row: what it pays in a year, from when, and its last age where it ends; or that it has ended (Profile's words). */
export function addedIncomeWords(draft: ScenarioDraft, s: WhatIfIncomeStreamV24): string {
  const age = draft.people[s.ownerIndex]?.currentAge
  const ended = age === undefined ? null : endedWords(s, age, draft.startCalendarYear)
  if (ended !== null) return ended
  return slots.trayIncomePays(railMoney(s.annualRealToday), age !== undefined && s.startAge <= age ? null : s.startAge, s.endAge)
}

/** An added account's words on its row: everything that goes in each year, an employer's part included. */
export const addedAccountWords = (a: WhatIfAccountV24): string =>
  slots.trayAccountPutIn(railMoney((a.annualContribution ?? 0) + (a.employerMatchAnnual ?? 0) + (a.hsaEmployerAnnual ?? 0)))

/** An added loan's words on its row: its payment, and the year it ends. */
export function addedLoanWords(loan: LoanRecord): string {
  const s = loanSchedule(loan, loan.balanceYear, loan.balanceYear)
  return s.lastChargeYear === null ? copy.loanRowNeverPaidOff : slots.trayLoanAdded(formatMoneyCents(loan.monthlyPayment), loan.startsThen === true ? monthYearWords(loan.balanceYear, loan.balanceMonth) : null, s.lastChargeYear, s.payoffLump !== undefined)
}

/** An added purchase's words on its row: its Goals card's own (`purchaseWords`), from the first year he entered: a what-if's
 *  purchase that starts before the plan is refused by that year. */
export const addedPurchaseWords = (draft: ScenarioDraft, p: PurchaseRecord): string => purchaseWords(p, Math.min(p.year, draft.startCalendarYear))

/** A held change to a loan, in words. */
export const loanChangeWords = (c: LoanChange): string =>
  [...(c.monthlyPayment !== undefined ? [slots.trayLoanMonthly(formatMoneyCents(c.monthlyPayment))] : []), ...(c.payoffYear !== undefined ? [`${copy.trayLoanEarly} ${c.payoffYear}`] : [])].join('. ')

/** What a change to a loan does, off the one walk: when the higher payment ends it, or what the early year pays at once;
 *  the plan's own early year (`planYear`) where the payment ends the loan before it, unless a sale this what-if moves set another; and the months of a higher payment the run charges
 *  before the balance was read (`firstYear`: the plan's first year, charged whole). */
function loanNotes(draft: ScenarioDraft, loan: LoanRecord, change: LoanChange, firstYear: number, planYear: number | undefined): readonly string[] {
  if (change.monthlyPayment === undefined && change.payoffYear === undefined) return []
  const out = changeLoan(loan, change, firstYear)
  if (!out.ok) return []
  const s = loanSchedule(out.loan, loan.balanceYear, loan.balanceYear)
  const readLater = loan.balanceYear > firstYear || (loan.balanceYear === firstYear && loan.balanceMonth > 1)
  const charged = change.monthlyPayment !== undefined && loan.startsThen !== true && readLater && s.lastChargeYear !== null && s.lastChargeYear > firstYear ? [slots.trayLoanCharged(firstYear)] : []
  // An early year ends the loan before its payments do, so the payments' own end is never said beside it.
  if (s.payoffLump !== undefined && out.loan.payoffYear !== undefined) return [loanLumpWords(draft, out.loan, s.payoffLump), ...charged]
  return [
    ...(s.naturalPayoff !== null
      ? [slots.trayLoanEnds(formatMoneyCents(out.loan.monthlyPayment), monthYearWords(loan.balanceYear, loan.balanceMonth), monthYearWords(s.naturalPayoff.year, s.naturalPayoff.month))]
      : []),
    ...(planYear !== undefined && loan.payoffYear === planYear ? [slots.trayLoanYearDropped(planYear)] : []),
    ...charged,
  ]
}

const LOAN_WAIT_WORDS: { readonly [K in LoanChangeProblem['kind']]: { readonly on: 'payment' | 'year'; readonly words: (p: Extract<LoanChangeProblem, { kind: K }>) => string } } = {
  'payment-lower': { on: 'payment', words: (p) => slots.trayLoanPaymentLow(formatMoneyCents(p.planPayment)) },
  'year-later': { on: 'year', words: (p) => slots.trayLoanYearLate(p.endYear) },
  'year-after-payment': { on: 'year', words: (p) => slots.trayLoanYearPaid(formatMoneyCents(p.payment), p.endYear) },
  unpayable: { on: 'payment', words: () => copy.trayLoanUnpayable },
  'year-passed': { on: 'year', words: (p) => slots.errLoanPayoffPast(p.firstYear) },
  // The year box's own ended words come first (`loanCommit`), so this one is the payment's.
  'plan-ended': { on: 'payment', words: (p) => slots.trayLoanYearEnded(p.endYear) },
  'start-before-plan': { on: 'payment', words: (p) => slots.trayLoanOldStart(p.firstYear) },
  'balance-before-plan': { on: 'payment', words: (p) => slots.trayLoanOldBalance(p.firstYear) },
}

/** The lever a loan's two boxes mean (none at the plan's own figures, or both blank), or the words for a figure that can't
 *  run and the box they belong under. `thisYear`: a payoff year typed now is never in the past, as in Profile's drawer.
 *  `firstYear`: the plan's first year (`changeLoan`). */
export function loanCommit(
  loan: LoanRecord,
  change: LoanChange,
  thisYear: number,
  firstYear: number,
): { readonly kind: 'lever'; readonly lever: WhatIfLeverV6 | null } | { readonly kind: 'wait'; readonly on: 'payment' | 'year'; readonly words: string } {
  const monthlyPayment = change.monthlyPayment === loan.monthlyPayment ? undefined : change.monthlyPayment
  const payoffYear = change.payoffYear === loan.payoffYear ? undefined : change.payoffYear
  if (monthlyPayment === undefined && payoffYear === undefined) return { kind: 'lever', lever: null }
  const floor = Math.max(loan.balanceYear, thisYear)
  const planEnd = loanEndYear(loan)
  if (payoffYear !== undefined && planEnd !== null && (planEnd < floor || (planEnd === floor && payoffYear > planEnd))) return { kind: 'wait', on: 'year', words: slots.trayLoanYearEnded(planEnd) }
  if (payoffYear !== undefined && payoffYear < floor) return { kind: 'wait', on: 'year', words: loan.startsThen === true && loan.balanceYear > thisYear ? slots.errLoanPayoffBeforeStart(floor) : slots.errLoanPayoffPast(floor) }
  const out = changeLoan(loan, { monthlyPayment, payoffYear }, firstYear)
  if (!out.ok) {
    const w = LOAN_WAIT_WORDS[out.problem.kind]
    return { kind: 'wait', on: w.on, words: (w.words as (p: LoanChangeProblem) => string)(out.problem) }
  }
  return { kind: 'lever', lever: { kind: 'loan', loanId: loan.id, ...(monthlyPayment !== undefined ? { monthlyPayment } : {}), ...(payoffYear !== undefined ? { payoffYear } : {}) } }
}

/** The one-figure spending total; a blank goes back to the plan. */
export function totalCommit(plan: number | undefined, v: number | undefined): WhatIfLeverV6 | null {
  return v === undefined || v === plan ? null : { kind: 'spending', op: 'total', annualSpendingReal: v }
}

/** A line's figure as the tray prints it: "$40,000 every 5 years" for a line that repeats (gap 4's U9: its amount is one
 *  occurrence's cost), its dollars otherwise. */
export const lineFigure = (line: BudgetLineItem): string =>
  line.everyYears !== undefined ? slots.trayLineEvery(railMoney(line.annualAmountReal), line.everyYears) : dollars(line.annualAmountReal)

/** An added line's words on its row: "$40,000 every 5 years" for a repeat, "$9,000 a year" otherwise. */
export const addedLineWords = (line: BudgetLineItem): string =>
  line.everyYears !== undefined ? slots.trayLineEvery(railMoney(line.annualAmountReal), line.everyYears) : slots.workbenchRailPerYear(railMoney(line.annualAmountReal))

/** Compares only what the tray can edit (gap 4's KTD13): a line's repeat and rate ride along by spread, never offered. */
const sameLine = (a: WhatIfBudgetLineV6, b: WhatIfBudgetLineV6) =>
  a.annualAmountReal === b.annualAmountReal && a.tier === b.tier && a.startYear === b.startYear && a.endYear === b.endYear && a.label === b.label && a.category === b.category

/** The line the tray's line drawer saves: a new line (category "other"), or the line it edits with every field the
 *  drawer doesn't offer carried by spread (its category, its repeat, its rate: gap 4's U9), the Through year absent when
 *  the box is blank (DND 009). */
export function drawerLine(
  editing: WhatIfBudgetLineV6 | undefined,
  id: string,
  fields: { readonly label: string; readonly amount: number; readonly tier: BudgetTier; readonly startYear: number; readonly endYear?: number },
): WhatIfBudgetLineV6 {
  const { endYear: _was, ...carried }: Partial<WhatIfBudgetLineV6> = editing ?? {}
  return {
    ...carried,
    id,
    category: editing?.category ?? 'other',
    label: fields.label,
    annualAmountReal: fields.amount,
    tier: fields.tier,
    startYear: fields.startYear,
    ...(fields.endYear !== undefined ? { endYear: fields.endYear } : {}),
  }
}

/**
 * The line an amount typed in a line row replaces with (gap 4's review, leftover (b)). The row's label speaks the LIVE
 * plan line's repeat ("dollars each time, every 4 years"), so the figure is typed for that repeat: the replace takes it,
 * and for a line that repeats the live start too (it sets the years charged, and a typed amount is the same at any
 * start), so a kept what-if refused for either (`line-repeat-changed`, `line-start-changed`) runs once a figure is
 * typed. Every other field is the shown line's (the kept replace, else the plan line). The kind picker's write keeps
 * the stored repeat: an old amount nobody retyped under a new repeat is KTD13's rosy case.
 */
export function lineAmountLine(line: WhatIfBudgetLineV6, shown: WhatIfBudgetLineV6, amount: number): WhatIfBudgetLineV6 {
  const { everyYears: _stored, ...rest } = shown
  return {
    ...rest,
    ...(line.everyYears !== undefined ? { everyYears: line.everyYears, startYear: line.startYear } : {}),
    annualAmountReal: amount,
  }
}

/** A budget line changed to `next`: a replace, or none when it is the plan's line again. */
export function lineCommit(line: WhatIfBudgetLineV6, next: WhatIfBudgetLineV6): WhatIfLeverV6 | null {
  return sameLine(next, line) ? null : { kind: 'spending', op: 'replace', line: next }
}

/** A deposit typed. A LOWER deposit on an account that carries an employer dollar waits for the employer's figure at
 *  that deposit (D7): no lever until it is given (one already holding a figure keeps it), never the plan's employer
 *  dollar on a smaller deposit. A blank goes back to the plan. */
export function depositCommit(
  offer: DepositOffer,
  lever: WhatIfLeverV6 | undefined,
  v: number | undefined,
): { readonly lever: WhatIfLeverV6 | null; readonly awaiting?: number } {
  const own = v ?? offer.planDeposit
  const employer = offer.employer
  if (employer !== undefined && own < offer.planDeposit) {
    const held = lever?.kind === 'deposits' ? lever[employer.field] : undefined
    if (held === undefined) return { lever: null, awaiting: own }
    return { lever: depositLever(offer, own, held) }
  }
  return { lever: own === offer.planDeposit ? null : depositLever(offer, own, undefined) }
}

/** The employer's figure given at a lowered deposit: the lever, now whole. */
export function employerCommit(offer: DepositOffer, deposit: number, v: number | undefined): WhatIfLeverV6 | null {
  if (v === undefined) return null
  return depositLever(offer, deposit, v)
}

function depositLever(offer: DepositOffer, own: number, employerFigure: number | undefined): WhatIfLeverV6 {
  const field = offer.employer?.field
  return {
    kind: 'deposits',
    accountId: offer.accountId,
    annualContribution: own,
    ...(field === undefined || employerFigure === undefined ? {} : field === 'employerMatchAnnual' ? { employerMatchAnnual: employerFigure } : { hsaEmployerAnnual: employerFigure }),
  }
}

/** A claim age; outside the window (from the later of 62 and today's age, to 70) it is refused with words. */
export function claimCommit(offer: ClaimOffer, age: number): { readonly lever: WhatIfLeverV6 | null } | { readonly error: string } {
  const from = Math.max(CLAIM_MIN, offer.currentAge)
  if (!Number.isInteger(age) || age < from || age > CLAIM_MAX) return { error: slots.workbenchRailClaimRange(from) }
  return { lever: age === offer.planAge ? null : { kind: 'claim-age', personIndex: offer.personIndex, claimAge: age } }
}

/** A withdrawal policy (and a custom order). */
export function orderCommit(offer: NonNullable<RailOffers['order']>, policy: DrawdownPolicy, order: readonly DrawdownOrderKey[]): WhatIfLeverV6 | null {
  const same = policy === offer.policy && (policy !== 'custom' || order.join() === (offer.order ?? DEFAULT_ORDER).join())
  if (same) return null
  return policy === 'custom' ? { kind: 'withdrawal-order', policy: 'custom', drawdownOrder: order } : { kind: 'withdrawal-order', policy }
}

/** One set withdrawal's boxes, as the tray holds them. `source` is {@link setSourceKey}'s. */
export interface SetForm {
  readonly source: string
  readonly amount?: number | undefined
  readonly firstYear?: number | undefined
  readonly years?: number | undefined
}
export const setSourceKey = (s: Pick<SetWithdrawal, 'pot' | 'personIndex'>): string => (s.pot === 'pretax' ? `pretax:${s.personIndex}` : s.pot)
const sourceOfKey = (key: string): SetSource => (key === 'roth' || key === 'taxable' ? { pot: key } : { pot: 'pretax', personIndex: Number(key.slice('pretax:'.length)) })
export const setFormOf = (w: SetWithdrawal): SetForm => ({ source: setSourceKey(w), amount: w.amountReal, firstYear: w.firstYear, years: w.years })

/** The withdrawal a form holds, or null while a box is still owed. */
export function setOfForm(f: SetForm): SetWithdrawal | null {
  if (f.amount === undefined || !(f.amount > 0) || f.firstYear === undefined || f.years === undefined || f.years < 1) return null
  return { ...sourceOfKey(f.source), amountReal: f.amount, firstYear: f.firstYear, years: f.years }
}

/** What stands under one set withdrawal's boxes: how its kind of account draws, and what its years do that the boxes don't say. */
export function setFormNotes(draft: ScenarioDraft, f: SetForm): readonly string[] {
  const w = setOfForm(f)
  return [f.source.startsWith('pretax') ? copy.traySetPretaxNote : copy.traySetNeedNote, ...(w === null ? [] : setWithdrawalYearNotes(draft, w))]
}

/** The boxes a new one opens with: the first group offered, five years, from the first year open to it (never a year gone by or
 *  one another of the same group already takes). */
export function nextSetForm(draft: ScenarioDraft, forms: readonly SetForm[], sources: readonly { readonly value: string }[], wallCalendarYear: number): SetForm {
  const source = sources[0]!.value
  const free = forms.filter((f) => f.source === source).map((f) => (f.firstYear ?? 0) + (f.years ?? 0))
  return { source, firstYear: Math.max(wallCalendarYear, draft.startCalendarYear, setWithdrawalOpens(draft, sourceOfKey(source))?.year ?? 0, ...free), years: 5 }
}

/** The set withdrawals' boxes as one lever: null where they ask for the plan's own. Waits, in words, on a blank box, a first
 *  year gone by (one of the plan's that is already running may stay, with a new figure or new years), a year before 60, and two that
 *  share a year. */
export function setsCommit(
  draft: ScenarioDraft,
  forms: readonly SetForm[],
  wallCalendarYear: number,
): { readonly kind: 'lever'; readonly lever: WhatIfLeverV6 | null } | { readonly kind: 'wait'; readonly words: string } {
  const plan = draft.setWithdrawals ?? []
  if (forms.length === 0) return { kind: 'lever', lever: plan.length === 0 ? null : { kind: 'set-withdrawals', choice: { kind: 'none' } } }
  const list: SetWithdrawal[] = []
  for (const [i, f] of forms.entries()) {
    const wait = (words: string) => ({ kind: 'wait' as const, words: forms.length === 1 ? words : slots.traySetNeeds(i + 1, words) })
    if (f.amount === undefined || !(f.amount > 0)) return wait(copy.traySetNeedsAmount)
    if (f.firstYear === undefined) return wait(copy.traySetNeedsStart)
    const w = setOfForm(f)
    if (w === null) return wait(copy.traySetNeedsYears)
    const running = plan.some((x) => setSourceKey(x) === f.source && x.firstYear === w.firstYear)
    if (!running) {
      if (w.firstYear < wallCalendarYear) return wait(slots.workbenchRailRothStartPast(wallCalendarYear))
      const early = setWithdrawalTooEarly(draft, w)
      if (early !== null) return wait(early)
    }
    list.push(w)
  }
  const shared = sharedSetYear(list)
  if (shared !== null) {
    const at = list.find((w, i) => list.some((x, j) => j > i && setSourceKey(x) === setSourceKey(w) && Math.max(x.firstYear, w.firstYear) === shared))!
    return { kind: 'wait', words: slots.traySetShareYear(setSourceOf(draft, at), shared) }
  }
  return { kind: 'lever', lever: sameSetWithdrawals(plan, list) ? null : { kind: 'set-withdrawals', choice: { kind: 'list', list } } }
}

/** Swap a bucket with its neighbour in a custom order (a move off either end changes nothing). */
export function moveBucket(order: readonly DrawdownOrderKey[], key: DrawdownOrderKey, dir: -1 | 1): readonly DrawdownOrderKey[] {
  const i = order.indexOf(key)
  const j = i + dir
  if (i < 0 || j < 0 || j >= order.length) return order
  const next = [...order]
  next[i] = next[j]!
  next[j] = key
  return next
}

/** An inherited IRA's pace (KTD21): a rule, and for "ending in a chosen year" its last year. That year waits while blank
 *  and is refused in words outside the asked year to the law's last (`applyBundle`'s bounds, carried by the offer), or
 *  when it has already gone on an aged plan (the ONE plan-clock producer, as the Roth row's first year), so no run
 *  starts on it; the plan's own pace is no lever. On an aged plan whose asked year has gone, the words' first year is this
 *  year, so they never name a year the row then refuses. */
export function paceCommit(
  offer: PaceOffer,
  kind: InheritedPace['kind'],
  year: number | undefined,
  draftStartCalendarYear: number,
  anchor: BandPlanClockAnchor,
  wallCalendarYear: number,
): { readonly kind: 'lever'; readonly lever: WhatIfLeverV6 | null } | { readonly kind: 'wait'; readonly words: string } {
  let pace: InheritedPace
  if (kind === 'even-to-year') {
    const from = rothPlanStartFor(anchor, offer.firstYear - draftStartCalendarYear).passed ? Math.max(offer.firstYear, wallCalendarYear) : offer.firstYear
    if (year === undefined) return { kind: 'wait', words: slots.trayPaceNeedsYear(from, offer.lastYear) }
    if (!Number.isInteger(year) || year < offer.firstYear || year > offer.lastYear) {
      return { kind: 'wait', words: slots.trayPaceYearRange(from, offer.lastYear) }
    }
    if (rothPlanStartFor(anchor, year - draftStartCalendarYear).passed) return { kind: 'wait', words: slots.trayPaceYearPast(wallCalendarYear) }
    pace = { kind, lastYear: year }
  } else {
    pace = { kind }
  }
  const same = pace.kind === offer.plan.kind && (pace.kind !== 'even-to-year' || (offer.plan.kind === 'even-to-year' && offer.plan.lastYear === pace.lastYear))
  return { kind: 'lever', lever: same ? null : { kind: 'inherited-pace', accountId: offer.accountId, pace } }
}

/** The spending style row's choices, in the drawer's order, by the names the drawer and the Living card say. */
const STYLE_CHOICES: readonly StyleChoice[] = ['none', 'guardrails', 'floor-and-ceiling']
const STYLE_NAME = { none: 'spendStyleNone', guardrails: 'spendStyleGuardrails', 'floor-and-ceiling': 'spendStyleFloorCeiling' } as const satisfies Record<StyleChoice, keyof typeof copy>

/** A rule's record for a choice: the held lever's where it holds that rule, else the plan's where the plan holds it, else
 *  the rule at its defaults (KTD12's one cited record, never a literal; R18: "each rule at its defaults unless the plan
 *  already holds that rule's settings"). */
function styleRuleFor(choice: SpendingStyleV15['style'], plan: SpendingStyleV15 | undefined, held: SpendingStyleV15 | undefined): SpendingStyleV15 {
  if (held?.style === choice) return held
  if (plan?.style === choice) return plan
  return choice === 'guardrails' ? guardrailsAtDefaults() : floorCeilingAtDefaults()
}

/** Which settings a rule's record holds, said under its choice: the plan's own, the defaults, or (a kept what-if's) its own. */
function styleSettingsWords(rule: SpendingStyleV15, plan: SpendingStyleV15 | undefined): 'trayStylePlanSettings' | 'trayStyleUsualSettings' | 'trayStyleOwnSettings' {
  const same = (a: SpendingStyleV15) => canonicalIdentityToken(a) === canonicalIdentityToken(rule)
  if (plan !== undefined && same(plan)) return 'trayStylePlanSettings'
  return same(rule.style === 'guardrails' ? guardrailsAtDefaults() : floorCeilingAtDefaults()) ? 'trayStyleUsualSettings' : 'trayStyleOwnSettings'
}

/** The spending style picked (R18): the plan's own style is no lever (the what-if is the plan again on this row); keeps
 *  pace with inflation on a plan that holds a rule is the none choice; a rule the plan doesn't hold is that rule at its
 *  defaults. Apply then replaces the plan's style with the lever's (`applyBundle`'s writer, `withSpendingStyle`). */
export function styleCommit(plan: SpendingStyleV15 | undefined, choice: StyleChoice): WhatIfLeverV6 | null {
  if (choice === (plan?.style ?? 'none')) return null
  if (choice === 'none') return { kind: 'spending-style', choice: { kind: 'none' } }
  return { kind: 'spending-style', choice: { kind: 'rule', rule: styleRuleFor(choice, plan, undefined) } }
}

/** The marketplace subsidy rules. */
export function acaCommit(plan: boolean, enhanced: boolean): WhatIfLeverV6 | null {
  return enhanced === plan ? null : { kind: 'aca-subsidy', enhanced }
}

/** The three parts of the mix: a lever once all three are typed, each 0 to 100, and add to 100; words otherwise, so the
 *  tray's Refresh and Apply stop on a mix it is not showing (a blank part beside an earlier mix lever would otherwise
 *  run or write that lever: gap 3's review, round 2). Nothing typed and no lever held is no choice at all. */
export function mixCommit(
  parts: { readonly stock?: number; readonly bond?: number; readonly cash?: number },
  leverHeld: boolean,
): { readonly lever?: WhatIfLeverV6; readonly error?: string } {
  const { stock, bond, cash } = parts
  const typed = [stock, bond, cash].filter((v): v is number => v !== undefined)
  if (typed.some((v) => v > 100)) return { error: copy.workbenchRailMixPartRange }
  if (stock === undefined || bond === undefined || cash === undefined) return typed.length > 0 || leverHeld ? { error: copy.workbenchRailMixNeedsAll } : {}
  const total = stock + bond + cash
  if (total !== 100) return { error: slots.workbenchRailMixSum(String(total)) }
  return { lever: { kind: 'mix', stockPct: stock, bondPct: bond, cashPct: cash } }
}

/** The Roth row's typed fields: the amount (a set amount) or the line (a fill to a line, gap 6's U7), the first CALENDAR
 *  year, the number of years. Both kinds' fields ride together, so a switch between them keeps the window. */
export interface RothFields {
  readonly amount?: number
  readonly line?: ConversionLine
  readonly startYear?: number
  readonly years?: number
}

export type RothCommit =
  | { readonly kind: 'lever'; readonly lever: WhatIfLeverV6 | null }
  /** The plan isn't whole yet, or its first year has passed: no lever, the words say which. */
  | { readonly kind: 'wait'; readonly words: string }

const ROTH_NEEDS = { amount: 'trayRothNeedsAmount', line: 'trayRothNeedsLine', start: 'trayRothNeedsStart', years: 'trayRothNeedsYears' } as const

/** The Roth row's choices: none, a set amount, or a fill to a line (gap 6's U7: the line from the row's picker). */
export type RothMode = 'none' | 'amount' | 'line'

/** The Roth row: none, or a plan whole in its fields (a set amount: the amount; a fill to a line: the line; both: the
 *  first year and the years) with a first year not yet passed. The year passes through the ONE plan-clock producer
 *  (`rothPlanStartFor`, U17 §S1), never a re-typed compare. No lever when the plan is the plan's own (the kind, the
 *  amount or line, and the window). */
export function rothCommit(
  plan: RothConversionPlan | undefined,
  mode: RothMode,
  fields: RothFields,
  draftStartCalendarYear: number,
  anchor: BandPlanClockAnchor,
  wallCalendarYear: number,
): RothCommit {
  if (mode === 'none') return { kind: 'lever', lever: plan === undefined ? null : { kind: 'roth', conversion: { kind: 'none' } } }
  const read = rothStretchOf(mode, fields, draftStartCalendarYear, anchor, wallCalendarYear)
  return read.kind === 'wait' ? read : rothLeverFor(plan, read.stretch)
}

/** The lever a Roth plan makes beside the plan's own: none where the two are the same plan. */
const rothLeverFor = (plan: RothConversionPlan | undefined, next: RothConversionPlan): RothCommit => ({
  kind: 'lever',
  // The kind too (gap 6): a set amount never matches a plan that fills to a line.
  lever: plan !== undefined && sameRothConversionPlan(plan, next) ? null : { kind: 'roth', conversion: { kind: 'plan', plan: next } },
})

/** One stretch from its boxes, or the words for what stops it. `holds`: the plan's own stretches, where the row has several:
 *  one of them that has already started may stay, or change how long it runs, though a first year behind the clock is
 *  otherwise refused. */
function rothStretchOf(
  mode: Exclude<RothMode, 'none'>,
  fields: RothFields,
  draftStartCalendarYear: number,
  anchor: BandPlanClockAnchor,
  wallCalendarYear: number,
  holds: readonly RothConversionStretch[] = [],
): { readonly kind: 'stretch'; readonly stretch: RothConversionStretch } | { readonly kind: 'wait'; readonly words: string } {
  // The kind's own field first, then the window's (the amount arm's order, `rothPlanMissingField`); the line arm reads the
  // window's own two checks (`rothPlanWindowMissingField`), so the two kinds can never word a blank window differently.
  const missing = mode === 'line' ? (fields.line === undefined ? 'line' : rothPlanWindowMissingField(fields)) : rothPlanMissingField(fields)
  if (missing !== null) return { kind: 'wait', words: copy[ROTH_NEEDS[missing]] }
  const startYearOffset = fields.startYear! - draftStartCalendarYear
  const stretch: RothConversionStretch =
    mode === 'line' ? { line: fields.line!, startYearOffset, years: fields.years! } : { annualAmountReal: fields.amount!, startYearOffset, years: fields.years! }
  const running = holds.some((h) => sameRothConversionPlan({ ...h, years: stretch.years }, stretch))
  if (rothPlanStartFor(anchor, startYearOffset).passed && !running) return { kind: 'wait', words: slots.workbenchRailRothStartPast(wallCalendarYear) }
  return { kind: 'stretch', stretch }
}

/** One stretch's boxes, as the row holds them. */
export interface RothStretchForm {
  readonly mode: Exclude<RothMode, 'none'>
  readonly fields: RothFields
}

/** The Roth row's stretches, whole and never sharing a year, as one lever (`rothPlanOf`: in order, and two that touch and
 *  convert the same way are one). One stretch beside a plan of one is today's row ({@link rothCommit}); none is None. */
export function rothStretchesCommit(
  plan: RothConversionPlan | undefined,
  forms: readonly RothStretchForm[],
  draftStartCalendarYear: number,
  anchor: BandPlanClockAnchor,
  wallCalendarYear: number,
): RothCommit {
  const first = forms[0]
  if (first === undefined) return rothCommit(plan, 'none', {}, draftStartCalendarYear, anchor, wallCalendarYear)
  if (forms.length === 1 && plan !== undefined && !isRothStretches(plan)) {
    // The plan's own stretch, untouched, after one added beside it was deleted: no change, though its first year has passed.
    const own = rothStretchOf(first.mode, first.fields, draftStartCalendarYear, anchor, wallCalendarYear, [plan])
    if (own.kind === 'stretch' && sameRothConversionPlan(plan, own.stretch)) return { kind: 'lever', lever: null }
  }
  if (forms.length === 1 && (plan === undefined || !isRothStretches(plan))) return rothCommit(plan, first.mode, first.fields, draftStartCalendarYear, anchor, wallCalendarYear)
  const holds = plan === undefined ? [] : rothStretches(plan)
  const stretches: RothConversionStretch[] = []
  for (const [i, f] of forms.entries()) {
    const read = rothStretchOf(f.mode, f.fields, draftStartCalendarYear, anchor, wallCalendarYear, holds)
    if (read.kind === 'wait') return { kind: 'wait', words: forms.length === 1 ? read.words : slots.trayRothStretchNeeds(i + 1, read.words) }
    stretches.push(read.stretch)
  }
  stretches.sort((a, b) => a.startYearOffset - b.startYearOffset)
  const shared = stretches.find((s, i) => i > 0 && s.startYearOffset < stretches[i - 1]!.startYearOffset + stretches[i - 1]!.years)
  if (shared !== undefined) return { kind: 'wait', words: slots.trayRothShareYear(draftStartCalendarYear + shared.startYearOffset) }
  return rothLeverFor(plan, rothPlanOf(stretches)!)
}

/** The boxes a new stretch opens with: a set amount, still blank, for five years, from the year after the last stretch ends
 *  (never a year behind the clock). */
export function nextStretchForm(forms: readonly RothStretchForm[], wallCalendarYear: number): RothStretchForm {
  const free = forms.map((f) => (f.fields.startYear ?? 0) + (f.fields.years ?? 0))
  return { mode: 'amount', fields: { startYear: Math.max(wallCalendarYear, ...free), years: 5 } }
}

/** The Roth row's stretches as it opens: the held plan's, else the plan's. Empty for none. */
export function rothFormsFor(held: RothConversionPlan | 'none' | undefined, plan: RothConversionPlan | undefined, draftStartCalendarYear: number, wallCalendarYear: number): readonly RothStretchForm[] {
  const shown = held === 'none' ? undefined : (held ?? plan)
  return shown === undefined
    ? []
    : rothStretches(shown).map((s) => ({ mode: isRothLinePlan(s) ? ('line' as const) : ('amount' as const), fields: rothFieldsFor(s, undefined, draftStartCalendarYear, wallCalendarYear) }))
}

/** The Roth row's fields as the row opens: the held plan's, else the plan's, else this year for five years. A line plan
 *  (gap 6) has no amount: its line and window, so "A set amount" opens with the amount blank; an amount plan has no line,
 *  so "Fill up to a line" opens with its picker unchosen. */
export function rothFieldsFor(held: RothConversionStretch | 'none' | undefined, plan: RothConversionStretch | undefined, draftStartCalendarYear: number, wallCalendarYear: number): RothFields {
  const p = held === 'none' ? undefined : (held ?? plan)
  if (p === undefined) return { startYear: wallCalendarYear, years: 5 }
  const window = { startYear: draftStartCalendarYear + p.startYearOffset, years: p.years }
  return isRothLinePlan(p) ? { line: p.line, ...window } : { amount: p.annualAmountReal, ...window }
}

/** The Roth row's mode as it opens: none, the line plan it shows, or a set amount. */
export function rothModeFor(shown: RothConversionStretch | undefined): RothMode {
  if (shown === undefined) return 'none'
  return isRothLinePlan(shown) ? 'line' : 'amount'
}

/** The bundle with every lever on a hidden row dropped (the Edit drawer's Save: a hidden row goes back to the plan). */
export function withoutHidden(bundle: readonly WhatIfLeverV6[], hidden: ReadonlySet<string>): readonly WhatIfLeverV6[] {
  return bundle.filter((l) => {
    const target = leverTarget(l)
    if (hidden.has(target)) return false
    if (l.kind === 'claim-age' && hidden.has('claim-age')) return false
    if (l.kind === 'inherited-pace' && hidden.has('inherited-pace')) return false
    // Both levers are the stop rows' own, and one checklist item hides them.
    if (l.kind === 'later-stop' && hidden.has('stop-year')) return false
    return true
  })
}

/** The lowered deposits still waiting for the employer's figure once the Edit drawer hides rows: a hidden deposit row's
 *  wait goes with its pending edit (`withoutHidden`), or it would hold the what-if as unkept work (the leave ask) with
 *  nothing on screen. The same map back when nothing it holds was hidden. */
export function awaitingWithoutHidden(awaiting: ReadonlyMap<string, number>, hidden: ReadonlySet<string>): ReadonlyMap<string, number> {
  const kept = [...awaiting].filter(([accountId]) => !hidden.has(`deposits:${accountId}`))
  return kept.length === awaiting.size ? awaiting : new Map(kept)
}

// ── Apply ──────────────────────────────────────────────────────────────────────────────────────────────────────────

export type TrayApply =
  | { readonly kind: 'hidden'; readonly words: string }
  | { readonly kind: 'open'; readonly words?: string }
  | { readonly kind: 'shut'; readonly words?: string }

/** Recommended beside your plan, each read with your plan's spending style: the two counts their rings print, and each side's
 *  own run both ways. Undefined until the pick's own run has landed on the shown answer, or where either side's style was not
 *  read. `view`: the slot that ran Recommended. {@link pickBelowPlan} and the Winner card's table both read it, so the card
 *  can never disagree with Probability. */
export function pickBesidePlan(
  answer: ModelAnswer,
  view: WhatIfSlotView | null,
): { readonly rule: string; readonly its: string; readonly yours: string; readonly lower: boolean; readonly pick: RuledPair } | undefined {
  const plan = headlineReadingFor(answer)
  if ((plan?.kind !== 'retired' && plan?.kind !== 'working') || view?.kind !== 'shown' || view.many.kind !== 'ready' || view.many.updating) return undefined
  const { whatIf: entered, extras, ruled } = view.many.value
  const half = styledHalfOf({ entered, extras, ruled })
  if (half?.kind !== 'read') return undefined
  const pick = half.pair
  // Still working: both counts at the headline's own stop year, or they are of two different plans.
  if (plan.kind === 'retired' ? pick.ruled.kind !== 'headline' : pick.ruled.kind !== 'offset' || pick.ruled.reading.offsetYears !== plan.stop.offsetYears) return undefined
  const [its, yours, itsWords, yourWords] = [readingCount(pick.ruled), readingCount(plan.ruled), countWords(pick.ruled), countWords(plan.ruled)]
  if (its === null || yours === null || itsWords === null || yourWords === null) return undefined
  return { rule: styleName(plan.style), its: itsWords, yours: yourWords, lower: its.n < yours.n, pick }
}

/** Recommended reads lower than your plan: B9 ranked the pick without the household's spending style, so with it the pick can
 *  read lower than your plan does. It compares the two counts their rings print (`readingCount`), so equal printed counts
 *  say nothing; and it says nothing until the pick's own run has landed on the shown answer, or where either side's style
 *  was not read. `view`: the side that shows Recommended. Probability's comparison cell and the sentence beside Apply
 *  ({@link pickReadsLower}) both read it, so they can never disagree. */
export function pickBelowPlan(answer: ModelAnswer, view: WhatIfSlotView | null): { readonly rule: string; readonly its: string; readonly yours: string } | undefined {
  const both = pickBesidePlan(answer, view)
  return both?.lower === true ? { rule: both.rule, its: both.its, yours: both.yours } : undefined
}

/** {@link pickBelowPlan}'s sentence beside Apply. */
export function pickReadsLower(answer: ModelAnswer, view: WhatIfSlotView | null): string | undefined {
  const below = pickBelowPlan(answer, view)
  return below === undefined ? undefined : slots.savedPickReadsLower(below.rule, below.its, below.yours)
}

/** Apply's face: hidden on a read-only tab (with its words); withheld for a stop year or the mix with `applyState`'s
 *  reasons; waiting for Refresh while the tray holds changes the left half has not run; waiting on the run. */
export function trayApply(input: {
  readonly draft: ScenarioDraft
  /** The year the balances on screen are as of, handed to `applyState` (its `applyBundle` clock). */
  readonly balancesYear: number
  readonly committed: readonly WhatIfLeverV6[]
  readonly pendingDiffers: boolean
  readonly current: boolean
  readonly readOnly: boolean
  /** {@link pickReadsLower}'s sentence, where Recommended is shown and it has one: the first words beside an open Apply. */
  readonly readsLower?: string
  /** `pickDateWords`, where Recommended is shown and someone still works: what it does to the year work stops, said before
   *  anything else, since Apply works that year out again. */
  readonly dateNote?: string
}): TrayApply {
  if (input.readOnly) return { kind: 'hidden', words: copy.workbenchRailApplyReadOnly }
  if (input.pendingDiffers) {
    const s = applyState(input.draft, input.committed, input.balancesYear, false)
    return { kind: 'shut', words: s.kind === 'withheld' ? s.words : copy.trayApplyRefreshFirst }
  }
  const s = applyState(input.draft, input.committed, input.balancesYear, input.current)
  if (s.kind === 'empty') return { kind: 'shut' }
  if (s.kind === 'withheld') return { kind: 'shut', words: s.words }
  if (s.kind === 'waiting') return { kind: 'shut', words: copy.workbenchRailApplyWaiting }
  // Beside an open Apply: what the pick does to the year work stops, that the pick reads lower than your plan with the household's style, the rules it puts the plan
  // on (the rules line group's (d)), the left-over note, the one-time leave-out's delete line (R7) and a move's line, each
  // where it stands.
  const notes = [input.dateNote, input.readsLower, s.laterStopNote, s.rulesNote, s.leftOverNote, s.deleteNote, s.moveNote].filter((n): n is string => n !== undefined)
  return { kind: 'open', ...(notes.length > 0 ? { words: notes.join(' ') } : {}) }
}

/** A bucket's words, for the custom order's rows. */
export const bucketWords = (key: DrawdownOrderKey): string => copy[BUCKET_LABEL[key]]
/** A policy's words, for the order picker. */
export const policyLabel = (p: DrawdownPolicy): string => copy[POLICY_LABEL[p]]
/** What a policy does, under its name in the order picker's list. */
export const policyHelp = (p: DrawdownPolicy): string => copy[POLICY_HELP[p]]
