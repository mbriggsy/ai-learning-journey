/*
 * src/ui/shell/Shell.tsx: the workspace's shell (Act 6 · RC2; plan docs/plans/6-rightcapital-ui-plan.md, section 3.1).
 *
 * The LAZY half: `ShellSlot.tsx` loads this module on demand behind its own error boundary, so the intake's first paint
 * never pays for it. The shell is a phase of the intake app (IntakeApp owns the phase, the route, the history
 * entries and the save machine); this component draws what it is handed: the top bar (`TopBar.tsx`), the module's
 * pages (the kit's `SubNav`), and the page the route names.
 *
 * THE SETTLE HOOK: the shell renders ONE `<main class="result">` on every page, carrying the committed answer's tier and
 * the store's refiguring flag (`data-answer-tier`, `data-answer-refiguring`), so every harness's `SETTLED_RESULT`
 * (`e2e/reviewSurface.ts`) settles wherever a seed lands. `main.result` is the shell's alone. It is a sibling before
 * `App.tsx`'s trailing disclaimer (theme.css's R13 swap reads that order): a figured page carries its own R13 caveat in
 * its frame and stamps `data-inframe-disclaimer`, which hides the trailing mount; a page that prints no figure stamps
 * none, so the trailing mount stays its one disclaimer.
 *
 * WHAT IT MAKES ONCE (moved from the workbench room, so runs survive a page switch): Cash Flows' steady
 * and rough lanes and their runs on each FINAL committed answer (KTD9, KTD13: built from the answer's own draft,
 * `tableRunFor`; until the newest answer's rows land, the rows on screen stay, marked as updating), the one what-if
 * (`useWhatIf`: its slot, its committed and pending bundles, and the Action Items tray's open state and hidden rows,
 * so a page move drops none of them), the Profile drawer opened from outside Profile (the drawer host below), the leave
 * ask, and the one live region (the save's transitions, the answer being worked out again, the table updating, the new answer's
 * words; spoken on transitions only).
 *
 * RETIREMENT → CASH FLOWS (RC6, `CashFlows.tsx` over `cashFlowsView.ts`): your plan's rows from the runs above; a
 * picked what-if's from the slot that already runs it (the left half's or the right's on Analysis), else from the page's
 * own slot, which runs only while the page shows; your plan beside the what-if open on Analysis pairs the left half's
 * rows with your plan's (U15's paired form). Its folder tab, drill, table and pick are held here, so a page move keeps them.
 *
 * TAX → TAX STRATEGIES (RC8, `TaxStrategies.tsx` over `strategiesView.ts`, `summaryView.ts` and `taxRunsView.ts`): the
 * solve's page. Its folder tab, the goal and heirs' bracket held until Find writes them, the re-pick door, and the
 * Comparison and Details picks are held here; the recommendation's and the baseline's year-by-year runs ride two slots
 * of their own, asked only while Comparison or Details shows (the baseline reads the plan's own rows when it IS the plan).
 *
 * RETIREMENT → HEALTH CARE (RC10, `HealthCare.tsx` over `healthCareView.ts`): the plan's own health premiums, one small
 * chart per part, from the committed answer's readout (retired) or the steady market's rows above (working). Its Action
 * Items tray holds B9's health inputs: the subsidy rules open Analysis's tray at that lever (`tryLever`), each plan fact
 * its own Profile drawer, over this page.
 *
 * RETIREMENT → STRESS TEST (RC11, `StressTest.tsx` over `stressView.ts`): one bar per stress on the plan's own futures, each
 * a copy of the committed plan with one input made worse (`src/intake/stress.ts`), run on its own slot (`useStress`, made
 * once here, so the bars and the tray's edits survive a page move; its runs ask only while the page shows). Baseline is the
 * plan's own reading, no run.
 *
 * INVESTMENT → ASSET ALLOCATION AND TAX ALLOCATION (RC12, `AssetAllocation.tsx` and `TaxAllocation.tsx` over
 * `investmentView.ts`): the plan's facts as they stand (the live draft, as the Profile pages read them): each account's mix
 * as the run reads it, against the mix lever of the what-if open on Analysis (the left side's shown bundle, by its name),
 * and the savings by tax treatment. The folder tab, the picker and the picked bucket are held here, so a page move keeps
 * them. The mix door opens Analysis's tray at the mix row (`tryLever`).
 *
 * DASHBOARD → BALANCE SHEET (RC16, `BalanceSheet.tsx` over `balanceSheetView.ts`): the live draft's entered balances by
 * kind, as Tax Allocation reads them (its premise line and stopgaps inline, so no StaleBanner; the R13 caveat in its
 * frame). Its folder tab and its DETAILS breakdown are held here, so a page move keeps them; its one door opens Profile →
 * Net Worth on a tab that can write.
 *
 * PROFILE → NET WORTH, GOALS, INCOME, SAVINGS, EXPENSES AND FAMILY (RC13a, RC13b; `ProfilePages.tsx` over
 * `profileView.ts`): the household's facts as cards, each opening a drawer that edits a buffered copy and writes the store
 * once, on a Save that passes every check the walk's Continue runs (`drawerSave.ts`). Every saved fact has its one drawer
 * home there (`factRegistry.ts`). Mounted keyed by the page, so a page change drops its drawer; while a drawer is open the
 * shell's Back ask is asked inside it (the drawer is modal), never on the page beneath.
 *
 * THE OUTSIDE DOORS (RC13b): the StaleBanner's standing line (the pay check's W and the left-over answer), Health Care's
 * tray facts and Settings' rows open their Profile drawer HERE, over the page that shows (`useDrawerHost`, the same host
 * the Profile pages use), so a Save lands and the page's figures redraw where the household is reading. Settings'
 * withdrawal-order, Roth and subsidy-rules rows open Probability's tray at the lever's row (`tryLever`).
 *
 * SETTINGS AND THE DISPLAY DRAWER (RC18; `Settings.tsx` over `settingsView.ts`, `DisplayDrawer.tsx`): the gear opens
 * Settings, the assumptions behind the plan, on every tab (a read-only tab reads it with no door). "Today's dollars"
 * beside a value page's folder tabs opens the Display drawer; its three choices (`displaySettings.ts`: future dollars,
 * years or ages on every time axis, one scale or two for Probability's balance bars) are held by IntakeApp for the session (the shell
 * unmounts across a save or a backup) and handed to every composer that draws a chart over the plan's years.
 *
 * RETIREMENT → ANALYSIS → COMPARISONS, SAVINGS AND RETIREMENT DETAILS (RC17; `comparisonsView.ts`, `savingsView.ts`,
 * `retirementDetailsView.ts` over `analysisRuns.ts`): the two sides Probability shows (the left what-if's slot, the right
 * side's slot or your plan's lanes), in one named future (their own market select, held here with each tab's
 * chart), the steady and the rough one from runs already made. They carry the ACTION ITEMS handle and tray as Probability does.
 *
 * THE TWO-UP AND THE PLAN LIST (RC5): Probability's right side runs on its own slot (`useSlotRun`, made once here), so any
 * two of your plan, the kept what-ifs, Recommended and the new what-if sit side by side. The pencil beside the right
 * picker opens the plan list drawer (`PlanListDrawer.tsx`); its writes go to IntakeApp's `onWriteKept`, the plan's one
 * save path. Its typed name box lives here, so closing the drawer or moving page keeps it, and it holds like an unkept
 * what-if (a leave past the shell asks first). Opening another what-if on the left over an unkept one asks first.
 */
import { oneYearCostsIn } from '@intake/oneYearCosts'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { acaPricedForRun, marketplaceDiscountApplies, medicareOnlyPriced, stateTaxForRun } from '@intake/intakeMap'
import { answerOwed } from '@intake/missingFacts'
import { runnableWhatIfs } from '@intake/planForOne'
import { firstYearTaxOf, type StressBases } from '@intake/stress'
import { unsavedBuffersHeld } from '@intake/unsavedBuffer'
import { loansUnder, oneTimeInflowsUnder } from '@intake/whatIf'
import { engineRunLane, type EngineRunRequest, type Lane } from '@store/runLanes'
import { roughMarketScores, roughWindow, ROUGH_WINDOW_YEARS } from '@engine/reference/roughSequence'
import type { MemoryModel, MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { KeptWhatIfV6, RecommendationGoal, SavedRecommendationV3, SimulationResult, WhatIfLeverKind, WhatIfLeverV6 } from '@shared/model'
import { freshStableId, idsInUse } from '@shared/stableIds'
import type { SavedRecommendationStatus } from '@store/savedRecommendation'
import { Button, SubNav, cn } from '../kit'
import { copy, slots } from '../copy'
import { appModel } from '../appModel'
import { answerBeforeMove, answerPlanClock, planClockAnchor } from '../bandAnnotations'
import { DEFAULT_DISPLAY, type DisplaySettings } from '../displaySettings'
import { DOLLARS_ON, hasFixedIncome, raisedReady } from '../futureDollars'
import { useSaveAnnouncer, type ResultSaveProp } from '../saveAnnouncer'
import { oneTimeSaveYear, type BalancesYear } from '../resultSave'
import type { PageWords } from '../missingFactDoors'
import { pinnedLines, pinnedPageWords, reserveForms } from '../workbench/pinnedLines'
import { lastStopperOf } from '../ringReading'
import { answerKey, enteredStopWords, headlineSideFor, stopTimesOf, tableRunFor, type TableRun, type TableView } from '../workbench/tableRun'
import { conversionCounterRequest, type ConversionCounter } from '../healthSheetChrome'
import { coarsePointer } from '@store/coarsePointer'
import type { RunPool } from '@store/runPool'
import { sourceKept, useSlotRun, useWhatIf, type RailRecommendation } from '../workbench/useWhatIf'
import { afterOf, enteredWhyOf, hostReadingFor, planReadingFor, planRunOffset, ringsReadStyles, ruleYieldOf, styledHalfOf, whatIfBundleKey, whatIfRunFor, type PartView, type RuleYield, type WhatIfSlot, type WhatIfSlotLanes, type WhatIfSlotView } from '../workbench/whatIfRun'
import { workingPrice } from '../headlineWords'
import { pairedColumnsFor, policyWords, railOffers, recommendationBundle, refusalWords, rothWords, workingWhatIfName } from '../workbench/railChrome'
import { committedPlanRows, type CommittedPlanRows } from '../rothLinePlan'
import { spendsFromFirstStop, spendsFromFirstStopUnder } from '@intake/laterStop'
import { careHomeSaleOf, careStopsLiving, planCountsCare } from '@intake/longTermCare'
import { cutLineOf } from '../benefitCutLine'
import { ownLinesOf } from '../ownRatesLine'
import { composeSidesStateNote, composeVerdictStateNote, type CopayHelp, type CopayHelpReach } from '../stateTaxDisclosure'
import { canonicalIdentityToken, type OneYearCost } from '@shared/model'
import { CashFlows, type PinnedIntroWords } from '../screens/retirement/CashFlows'
import { cashFlowsView, planSelect, type AccountsTable, type CashFlowsPick, type CashFlowsTab, type RunRows, type SummaryDrill } from '../screens/retirement/cashFlowsView'
import type { MapsChoice } from '../screens/retirement/mapsView'
import type { RecommendationSaveProp } from '../recommendationSaveView'
import { currentEpochDay } from '../scenarioFromDraft'
import { SummaryPage } from '../screens/summary/SummaryPage'
import { summaryGate, summaryPageView } from '../screens/summary/summaryPageView'
import { epochDayToCalendarYear } from '@store/staleness'
import { composeAnswerNotes } from '../answerNotes'
import { TaxStrategies, type TaxTab } from '../screens/tax/TaxStrategies'
import { DEFAULT_HEIR_BRACKET, holdsSaved, strategiesView, styledCounts, type StrategiesInput } from '../screens/tax/strategiesView'
import { summaryView } from '../screens/tax/summaryView'
import { SummaryPanel } from '../screens/tax/Summary'
import { ComparisonPanel } from '../screens/tax/Comparison'
import { CalibrationPanel } from '../screens/tax/Calibration'
import { TaxEstimate, TaxEstimatePanel, type TaxEstimateTab } from '../screens/tax/TaxEstimate'
import { Form1040Panel } from '../screens/tax/Form1040'
import { form1040View } from '../screens/tax/form1040View'
import { makesHsaDeposits, taxEstimateView, type TaxEstimateChart } from '../screens/tax/taxEstimateView'
import { MissingFactsWords } from '../screens/MissingFactLines'
import { calibrationView, yieldSourceOf, type CalibrationChart } from '../screens/tax/calibrationView'
import { DetailsPanel } from '../screens/tax/Details'
import { comparisonView, detailsView, strategyAnswerOf, taxBundles, taxRunsGate, type ComparisonChart, type DetailsPick, type DetailsTable, type TaxFuture } from '../screens/tax/taxRunsView'
import { agesView } from '../screens/retirement/agesView'
import { useAgesSearch } from '../screens/retirement/useAgesSearch'
import { SocialSecurity, type ClaimsTab, type SocialSecurityPage } from '../screens/retirement/SocialSecurity'
import {
  claimsComparisonView,
  claimsSettledView,
  claimsSteps,
  claimsSummaryView,
  claimStrategies,
  picks as claimPicks,
  type ClaimsChart,
  type ReadingState,
  type StrategyId,
} from '../screens/retirement/socialSecurityView'
import { HealthCare } from '../screens/retirement/HealthCare'
import { healthCareView, healthTrayView, type HealthCareView, type HealthLaneRows } from '../screens/retirement/healthCareView'
import { StressTest } from '../screens/retirement/StressTest'
import { stressTrayView, stressView, styledWhatIf, unstressedReading, whatIfWords, type StressPageView } from '../screens/retirement/stressView'
import { useCashBefore } from '../workbench/useCashBefore'
import { useStress } from '../workbench/useStress'
import { useCareOdds } from '../workbench/useCareOdds'
import { careOddsView, type CareOddsView } from '../screens/retirement/careOddsView'
import { liveMixPath } from '@intake/mixPath'
import { AllocationPath } from '../screens/investment/AllocationPath'
import { allocationPathView } from '../screens/investment/allocationPathView'
import { AssetAllocation } from '../screens/investment/AssetAllocation'
import { TaxAllocation } from '../screens/investment/TaxAllocation'
import { SingleStocks } from '../screens/investment/SingleStocks'
import { Holdings } from '../screens/investment/Holdings'
import { holdingsView } from '../screens/investment/holdingsView'
import { STOCK_LIMIT, singleStocksView } from '../screens/investment/singleStocksView'
import { assetAllocationView, taxAllocationView, type AssetTab, type MixScope, type TaxBucketId } from '../screens/investment/investmentView'
import { Snapshot, type SnapshotDoors } from '../screens/dashboard/Snapshot'
import { BalanceSheet } from '../screens/dashboard/BalanceSheet'
import { estateView } from '../screens/estate/estateView'
import { Flowchart } from '../screens/estate/Flowchart'
import { CashCushion } from '../screens/dashboard/CashCushion'
import { CUSHION_MONTHS, cashCushionView } from '../screens/dashboard/cashCushionView'
import { balanceSheetView, type BalanceTab } from '../screens/dashboard/balanceSheetView'
import { PastSpending } from '../screens/dashboard/PastSpending'
import { pastSpendingView } from '../screens/dashboard/pastSpendingView'
import { isProfileScreen, ProfilePages } from '../screens/profile/ProfilePages'
import { yieldEstimateFlags } from '../yieldEstimateFlag'
import { forgetDeletedAccount } from '../screens/profile/drawers/accountFields'
import { liveDoor, useDrawerHost } from '../screens/profile/drawerHost'
import { expensesView, goalsView, type DrawerTarget } from '../screens/profile/profileView'
import { snapshotView, steadyStats, type SteadyRows } from '../screens/dashboard/snapshotView'
import { Analysis } from '../screens/retirement/Analysis'
import { analysisSides, raisedAnalysis, roughDropStart, type AnalysisFuture, type AnalysisInput, type PlanFan, type RoughYears } from '../screens/retirement/analysisRuns'
import { ruleRowsOf, type SideRule } from '../screens/retirement/ruleChartView'
import { ComparisonsPanel } from '../screens/retirement/Comparisons'
import { comparisonsView, type ComparisonsChart } from '../screens/retirement/comparisonsView'
import { RetirementDetailsPanel } from '../screens/retirement/RetirementDetails'
import { retirementDetailsView, ruleChartOpensRough, type RetirementDetailsChart } from '../screens/retirement/retirementDetailsView'
import { SavingsPanel } from '../screens/retirement/Savings'
import { savingsView, type SavingsChart } from '../screens/retirement/savingsView'
import { confidenceView } from '../screens/retirement/confidenceView'
import { runOutShare } from '../runOutShare'
import { ActionItemsTray, type TrayFocus } from '../screens/retirement/ActionItemsTray'
import { acaCommit, copayHelpReach, discountEndsReach, pickReadsLower } from '../screens/retirement/trayView'
import { pickDatesOf, pickDateWords } from '../pickDates'
import { workingPickLines } from '../workingPickLines'
import { effectiveStyleToken, keptIdOf, landingPick, nonStyleToken, priceBaseOf, probabilityView, type LeftPick, type ProbabilityChart, type RightPick } from '../screens/retirement/probabilityView'
import { cashFlowsRuleScope, planRuleScope, planRuleScopeAlone, planRuleScopeReason, snapshotRuleScope, strategiesRuleScope, stressRuleScope, type CashFlowsRuleRun } from '../ruleScope'
import { bundleRuleName, planRuleName, styleName } from '../spendingStyleName'
import { PlanListDrawer, type NameBox } from '../screens/retirement/PlanListDrawer'
import { copyEdit, deleteEdit, keepEdit, listWrites, nameError, orderEdit, outcomeWords, planListView, renameEdit, type KeptEdit, type KeptWriteOutcome } from '../screens/retirement/planListView'
import { Settings } from '../screens/settings/Settings'
import { DisplayDrawer } from '../screens/settings/DisplayDrawer'
import { settingsView, type SettingsDoor, type SettingsTab } from '../screens/settings/settingsView'
import { composeLockMenu, type LockMenuAction } from './lockMenu'
import { composeStaleLines, cashLine } from './staleLines'
import { StaleBannerStack } from './StaleBannerStack'
import { navModules, routeEquals, routeHash, routeOfScreen, rowFor, ROUTE_ROWS, type Route, type ScreenId } from './routes'
import { TopBar } from './TopBar'
import { isPickedMarket, slotSource, useMarketRows, type MarketRows } from '../workbench/marketRows'
import type { MarketView } from '../workbench/markets'

export type TableLanes = Readonly<Record<TableView, Lane<EngineRunRequest, SimulationResult>>>

const COUNTER_NONE: ConversionCounter = { kind: 'none' }
const COUNTER_WORKING: ConversionCounter = { kind: 'working' }

/** The ask a Back press (or the wordmark) raises over work it would drop. */
export interface ShellLeaveAsk {
  /** What the leave drops, one sentence each (an open entry; an unkept what-if). */
  readonly lines: readonly string[]
  readonly onGo: () => void
  readonly onStay: () => void
  /** The go choice's words, where the leave is not a Back ("Go on", "Open the other one"). */
  readonly goLabel?: string
}

export interface ShellProps {
  /** The plan's save control, derived by IntakeApp from the one save machine. A read-only tab gets `none`. */
  readonly save: ResultSaveProp
  /** Present where a vault exists, in a read-only tab too: the lock menu's Back up opens the existing backup step. */
  readonly onBackup?: () => void
  /** The re-offer: a returning, writable session with no backup file on record (IntakeApp's `needsBackup`). The lock
   *  menu says so beside its Back up (the old answer page's backup door, RC4). */
  readonly backupOffered?: boolean
  /** The guided re-walk (Settings' door): back to the walk-through with every answer kept (IntakeApp
   *  asks first over anything the leave would drop). */
  readonly onReview?: () => void
  /** P3·U13 — a staleness clock fired at unlock: the StaleBanner carries the "B9 used today’s rules" note. */
  readonly stalenessNote?: boolean
  /** Build 2's clause host (`composeReentry`, session-lifetime): a moved left over rides the rules note as a clause. */
  readonly leftOverClauseHost?: boolean
  /** The page shown (IntakeApp holds it and mirrors it to the hash). */
  readonly route: Route
  /** Move to a page (IntakeApp pushes its history entry). */
  readonly onNavigate: (route: Route) => void
  /** The wordmark: back to the home (Snapshot), asking first over an open drawer's edit. */
  readonly onHome: () => void
  /** Present while a leave is held over work it would drop (a Back press can't be cancelled, so IntakeApp put the
   *  shell's entry back and asks here first). */
  readonly leaveAsk?: ShellLeaveAsk
  /** Told whether the what-if holds a change the plan doesn't (a leave would drop it). */
  readonly onWhatIfHeld?: (held: boolean) => void
  readonly snapshot: MemoryModelSnapshot
  /** The stored plan of two, where one has passed and `snapshot.draft` is the plan for the one left: Profile, the plan list and
   *  every write read it. Absent: `snapshot.draft` is the stored plan. */
  readonly typedDraft?: ScenarioDraft
  /** The Display drawer's two choices and their setter, held by IntakeApp beside its other session state (the shell
   *  unmounts across a first save, a Keep's ceremony and a backup, and the drawer's words promise they last until B9
   *  closes). Left out (a test's mount), the shell holds its own. */
  readonly display?: DisplaySettings
  readonly onDisplayChange?: (next: DisplaySettings) => void
  readonly model?: MemoryModel
  /** The unlock's read-only arm: no control that writes the plan or the vault. */
  readonly readOnly?: boolean
  readonly lanes?: TableLanes
  /** Your plan's RULE LANE (map gap 9's U8): the two named futures on the rule track, for a plan whose params carry a
   *  spending rule, asked on Retirement Details, and on Snapshot and Health Care while someone works and the answer reads
   *  the style. A test's mount injects it, as `lanes`. */
  readonly ruleLanes?: TableLanes
  /** Your plan's side of a pair beside a stop-year lever (KTD7: `headlineSideFor`): its two table views at the headline
   *  year. A test's mount injects it, as `lanes`. */
  readonly pairLanes?: TableLanes
  /** Health Care's conversion tile's second run (`conversionCounterRequest`): a test's mount injects it, as `lanes`. */
  readonly healthCounterLane?: Lane<EngineRunRequest, SimulationResult>
  readonly wallCalendarYear?: number
  readonly recommendation?: RailRecommendation
  readonly whatIfLanes?: WhatIfSlotLanes
  /** Snapshot's Recommendations card: the strategy slot's save state and its gesture (IntakeApp owns both machines,
   *  as on the answer page), and the DISK's remembered record with the store's verdict on it. */
  readonly recSave?: RecommendationSaveProp
  readonly recordCard?: { readonly record: SavedRecommendationV3; readonly status: SavedRecommendationStatus }
  /** The disk holds a record that can't be judged until a working couple's first date lands (`firstDateComing`). */
  readonly recordWaiting?: boolean
  /** The aged-balances clause's year (IntakeApp's `agedBalancesYearFor`), for the Invested accounts card. */
  readonly agedBalancesYear?: number
  /** The year the balances on screen were entered and whether that is now (IntakeApp's `balancesYearFor` over its persist
   *  state and live draft; absent before any save): an inheritance or gift's card, tile and drawer read it (gap 5's U4,
   *  R15, R17). */
  readonly balancesYear?: BalancesYear
  /** The plan list's one write (RC5): IntakeApp applies the edit to the store's CURRENT list and writes it through the
   *  plan's one save path (KTD19); a Keep with no vault opens the save ceremony (`keep`: the kept id to reopen after). */
  readonly onWriteKept?: (edit: KeptEdit, keep?: string) => Promise<KeptWriteOutcome>
  /** A kept what-if to reopen on the left as the shell mounts (Keep just kept it through the save ceremony). */
  readonly resumeKept?: string
  /** Told once the shell has read `resumeKept`. */
  readonly onResumed?: () => void
  /** Open the balances drawer as the shell mounts (the re-entry gate's Update). */
  readonly balancesOpen?: boolean
  /** Told once the shell has read `balancesOpen`. */
  readonly onBalancesOpened?: () => void
  /** The right side's lanes (tests only; made once with its slot otherwise). */
  readonly compareLanes?: WhatIfSlotLanes
  /** The workers Social Security's search over every age runs on: a test's mount injects them. */
  readonly agesPool?: () => RunPool | null
}

/** What Health Care's stop line says beside the style's lane: the style's name, and its price in the full voice where S1
 *  asks (the composer's `workingPrice`; null where none is owed). */
type LaneWords = { readonly rule: string; readonly price: string | null }

/** One rule-lane future's newest delivered result (U8): what it yielded (`ruleYieldOf`; null for a calm error), the
 *  answer it belongs to, and that answer's own words for its rows (null where that answer is not read with the style), so
 *  rows an older answer left never stand beside a newer answer's price. */
type RuleViewResult = { readonly key: string; readonly yield: RuleYield | null; readonly words: LaneWords | null }

/** A rule-lane future's result as the slot's one-key rule renders a part (`whatIfSlotView`): loading until it lands, an
 *  error only on the current answer, an older answer's rows marked as updating. */
function rulePart(result: RuleViewResult | undefined, current: string | null): PartView<RuleYield> {
  if (result === undefined) return { kind: 'loading' }
  if (result.yield === null) return result.key === current ? { kind: 'error' } : { kind: 'loading' }
  return { kind: 'ready', value: result.yield, answerKey: result.key, updating: result.key !== current }
}

/** Your plan's rule (U8): the settings its lane runs and both futures' rows; undefined where the plan carries none. */
function planRule(run: TableRun, results: Partial<Record<TableView, RuleViewResult>>, refiguring: boolean): SideRule | undefined {
  if (run.kind !== 'run' || run.rule === undefined) return undefined
  return {
    settings: run.rule.settings,
    medicalApart: run.rule.medicalApart,
    medicalBlank: run.rule.medicalBlank,
    lineEnds: run.rule.lineEnds,
    oneTimeYears: run.rule.oneTimeYears,
    roughRefused: run.rule.views.rough.kind === 'refused',
    rows: ruleRowsOf(rulePart(results.steady, run.key), rulePart(results.rough, run.key), refiguring),
  }
}

/** A slot's side's rule (U8), from its view: undefined where its run carries none (or nothing is shown). */
function slotRule(v: WhatIfSlotView | null, refiguring: boolean): SideRule | undefined {
  if (v === null || v.kind !== 'shown' || v.rule === undefined) return undefined
  return { settings: v.rule.settings, medicalApart: v.rule.medicalApart, medicalBlank: v.rule.medicalBlank, lineEnds: v.rule.lineEnds, oneTimeYears: v.rule.oneTimeYears, roughRefused: v.rule.roughRefused, rows: ruleRowsOf(v.rule.steady, v.rule.rough, refiguring) }
}

/** The style's lane's steady rows as Health Care reads them (the headline plan's KTD6): loading until they land, an error only
 *  on the current answer, an older answer's rows marked as updating, as {@link planRows} reads the table's, each with the
 *  words of the answer they were asked under. Rows asked under an answer not read with the style have no such words (its
 *  lane stops at another year, and no price was owed there), so the page waits for the current answer's own. */
function laneRows(run: TableRun, result: RuleViewResult | undefined, refiguring: boolean): RunRows | HealthLaneRows {
  if (run.kind === 'answer-error') return { kind: 'withheld', words: copy.workbenchTableAnswerError }
  if (run.kind === 'withheld') return { kind: 'withheld', words: WITHHELD_WORDS[run.reason] }
  const current = run.kind === 'run' ? run.key : null
  if (result === undefined) return { kind: 'loading' }
  if (result.yield === null || result.yield.kind !== 'rows') return result.key === current ? { kind: 'error' } : { kind: 'loading' }
  if (result.words === null) return { kind: 'loading' }
  return { kind: 'lane', rows: result.yield.rows, meta: result.yield.meta, updating: result.key !== current || refiguring, ...result.words }
}

/** One view's newest delivered result, and the answer it belongs to. */
type ViewResult = MarketRows

/** The rough window, computed once from the committed series (never typed): its first and last years, its length, and
 *  the first year of its stock market drop (`roughDropStart`, over the window's own scores). */
let roughYears: RoughYears | undefined
function roughWindowYears(): RoughYears {
  if (roughYears === undefined) {
    const start = roughWindow().startYear
    roughYears = { start, end: start + ROUGH_WINDOW_YEARS - 1, years: ROUGH_WINDOW_YEARS, dropStart: roughDropStart(start, roughMarketScores(ROUGH_WINDOW_YEARS).stockZ) }
  }
  return roughYears
}

const WITHHELD_WORDS: Readonly<Record<Extract<TableRun, { kind: 'withheld' }>['reason'], string>> = {
  'no-run': copy.workbenchWithheldNoRun,
  'no-date-answer': copy.workbenchWithheldNoDate,
  'band-missing': copy.workbenchWithheldBand,
  'no-ledger': copy.workbenchWithheldNoLedger,
}

/** Your plan's rows in one future, from the store's answer and that future's newest result. Until the newest answer's
 *  rows land, the rows on screen stay, marked as updating (KTD9, KTD13). */
function planRows(run: TableRun, result: ViewResult | undefined, refiguring: boolean): RunRows {
  // The answer itself failed: never "Your plan and your answer haven’t changed" (the table's own error words), and never rows from before.
  if (run.kind === 'answer-error') return { kind: 'withheld', words: copy.workbenchTableAnswerError }
  if (run.kind === 'withheld') return { kind: 'withheld', words: WITHHELD_WORDS[run.reason] }
  const current = run.kind === 'run' ? run.key : null
  if (result === undefined) return { kind: 'loading' }
  if (result.kind === 'error') return result.key === current ? { kind: 'error' } : { kind: 'loading' }
  // An account or a person renamed moves no engine input, so the answer keeps its key and no new rows are asked: the rows
  // stand, and the names beside them are the current run's.
  const meta = run.kind === 'run' && result.key === run.key ? run.meta : result.meta
  return { kind: 'ready', rows: result.rows, after: result.after, meta, updating: result.key !== current || refiguring, answerKey: result.key }
}

/** A what-if slot's rows in one future (the slot's one-key rule, `whatIfSlotView`). */
function slotRows(v: WhatIfSlotView | null, future: TableView, startCalendarYear: number, refiguring: boolean): RunRows {
  if (v === null) return { kind: 'loading' }
  if (v.kind === 'refused') return { kind: 'withheld', words: refusalWords(v.refusal, startCalendarYear) }
  if (v.kind === 'withheld') return { kind: 'withheld', words: WITHHELD_WORDS[v.reason] }
  if (v.kind === 'answer-error') return { kind: 'withheld', words: copy.workbenchTableAnswerError }
  const part = v[future]
  if (part.kind === 'loading') return { kind: 'loading' }
  if (part.kind === 'error') return { kind: 'error' }
  return { kind: 'ready', rows: part.value.rows, after: part.value.after, meta: part.value.meta, updating: part.updating || refiguring, answerKey: part.answerKey }
}

/** A what-if slot's rows in any market: the slot's own two, or a picked market's off its own lane (`marketRows.ts`), held as
 *  updating while a newer run of the same what-if is out. */
function slotMarketRows(slot: WhatIfSlot, v: WhatIfSlotView | null, market: MarketView, picked: MarketRows | undefined, startCalendarYear: number, refiguring: boolean): RunRows {
  if (!isPickedMarket(market)) return slotRows(v, market, startCalendarYear, refiguring)
  // Not shown (refused, withheld, an answer error, nothing asked): the slot's own words, the same in every market.
  if (v === null || v.kind !== 'shown') return slotRows(v, 'steady', startCalendarYear, refiguring)
  const { run } = slot.getSnapshot()
  const current = run.kind === 'run' ? run : null
  if (picked === undefined) return { kind: 'loading' }
  if (picked.kind === 'error') return picked.key === current?.key ? { kind: 'error' } : { kind: 'loading' }
  const held = picked.key !== current?.key
  return { kind: 'ready', rows: picked.rows, after: picked.after, meta: held ? picked.meta : current.meta, updating: held || refiguring, answerKey: picked.answerKey ?? picked.key }
}

/** The futures a rows-only reader asks. */
const NAMED_FUTURES = ['steady', 'rough'] as const

/**
 * One bundle's rows in the two named futures (the steady market and the rough one, one path each), for a reader that
 * needs rows alone (the Roth row's copay gate, Calibration's run without conversions): never the many-futures run a
 * what-if slot also asks, which would hold the one engine worker for nothing. Asked once per committed answer and bundle
 * (`null`: nothing asked), on its own two lanes. Each future reads `loading` until its rows land for this key, and
 * `updating` while the answer is being worked out again. A bundle the run can't ask reads as one entry in `slotRows`'
 * words (a refusal's, a withheld plan's, an answer error's); waiting on the final answer reads `loading`.
 */
function useBundleRows(
  answer: ModelAnswer,
  seed: number | undefined,
  bundle: readonly WhatIfLeverV6[] | null,
  balancesYear: number,
  refiguring: boolean,
  startCalendarYear: number,
): readonly RunRows[] {
  const lanes = useMemo(() => ({ steady: engineRunLane(), rough: engineRunLane() }), [])
  const bundleKey = bundle === null ? null : whatIfBundleKey(bundle, balancesYear, answer)
  // Built only when the answer, the seed or the bundle moves: the copy's table base is the plan's whole build.
  const run = useMemo(
    // The rule stripped: these readers take rows alone, and every table lane is the plan as entered (map gap 9's KTD10).
    () => (bundle === null ? null : whatIfRunFor(answer, seed, bundle, balancesYear, false)),
    // `bundleKey` stands for the bundle: its content, never the array a render made.
    [answer, seed, bundleKey, balancesYear],
  )
  const [got, setGot] = useState<{ readonly key: string; readonly rows: Partial<Record<TableView, RunRows>> } | null>(null)
  useEffect(() => {
    if (run === null || run.kind !== 'run') return
    let live = true
    const deliver = (v: TableView, rows: RunRows) => {
      if (live) setGot((prev) => ({ key: run.key, rows: { ...(prev?.key === run.key ? prev.rows : {}), [v]: rows } }))
    }
    for (const v of NAMED_FUTURES) {
      const ask = run.views[v]
      if (ask.kind === 'refused') {
        deliver(v, { kind: 'error' })
        continue
      }
      void lanes[v].request(ask.request).then((res) => {
        if (res.kind === 'superseded') return
        const rows = res.kind === 'ok' ? res.value.distribution.ledgerRows : undefined
        deliver(v, rows !== undefined && rows.length > 0 ? { kind: 'ready', rows, after: afterOf(res), meta: run.meta, updating: false, answerKey: run.answerKey } : { kind: 'error' })
      })
    }
    return () => {
      live = false
    }
    // One ask per run key: `run` is that key's.
  }, [run?.key, lanes])
  if (run === null) return []
  if (run.kind === 'waiting') return [{ kind: 'loading' }]
  if (run.kind === 'refused') return [{ kind: 'withheld', words: refusalWords(run.refusal, startCalendarYear) }]
  if (run.kind === 'withheld') return [{ kind: 'withheld', words: WITHHELD_WORDS[run.reason] }]
  if (run.kind === 'answer-error') return [{ kind: 'withheld', words: copy.workbenchTableAnswerError }]
  return NAMED_FUTURES.map((v): RunRows => {
    const r = got !== null && got.key === run.key ? got.rows[v] : undefined
    if (r === undefined) return { kind: 'loading' }
    return r.kind === 'ready' && refiguring ? { ...r, updating: true } : r
  })
}

/**
 * The copay sentence's count (the copay gate's D7 depth, the register's *The 2026-10-06 pre-land read's other pre-existing
 * findings…*): one bundle's many-futures run with its health readout, on a lane of its own, asked once per committed
 * answer and bundle (`null`: nothing asked), its `copayHelpFraction` in the share-of-futures words (`runOutShare`). Null
 * while the run is out, where it errs or carries no count, and for any key but the current one, so the sentence it feeds
 * only ever joins, never flips. The run is the bundle's own `many` (the plan's futures on the plan's seed: `copyRunFor`'s
 * futures-differ check), so the count is of the plan's own futures. The caller asks it only in the worker.
 */
function useCopayShare(answer: ModelAnswer, seed: number | undefined, bundle: readonly WhatIfLeverV6[] | null, balancesYear: number): string | null {
  const lane = useMemo(() => engineRunLane(), [])
  const bundleKey = bundle === null ? null : whatIfBundleKey(bundle, balancesYear, answer)
  const run = useMemo(
    // The rule stripped: the copay count is the plan as entered's (map gap 9's KTD10).
    () => (bundle === null ? null : whatIfRunFor(answer, seed, bundle, balancesYear, false)),
    // `bundleKey` stands for the bundle: its content, never the array a render made.
    [answer, seed, bundleKey, balancesYear],
  )
  const [got, setGot] = useState<{ readonly key: string; readonly share: string | null } | null>(null)
  useEffect(() => {
    if (run === null || run.kind !== 'run') return
    let live = true
    const { params, seed: runSeed } = run.many
    void lane.request({ params, seed: runSeed, options: { healthReadout: true } }).then((res) => {
      if (!live || res.kind === 'superseded') return
      const fraction = res.kind === 'ok' ? res.value.distribution.healthReadout?.copayHelpFraction : undefined
      // The fraction is the engine's count over its paths, so count × paths returns the whole count.
      setGot({ key: run.key, share: fraction === undefined ? null : runOutShare(Math.round(fraction * params.paths), params.paths).words })
    })
    return () => {
      live = false
    }
    // One ask per run key: `run` is that key's.
  }, [run?.key, lane])
  return run !== null && run.kind === 'run' && got !== null && got.key === run.key ? got.share : null
}


/** No levers: a slot shown nothing asks nothing (one array, so the slot's key never moves on a re-render). */
const NO_LEVERS: readonly WhatIfLeverV6[] = []

/** Calibration's without-conversions run (gap 6's KTD9): the plan with its Roth plan taken out (one array, so the slot's
 *  key never moves on a re-render). */
const NO_ROTH: readonly WhatIfLeverV6[] = [{ kind: 'roth', conversion: { kind: 'none' } }]

/** The ask a leave raises over work it would drop. Over an open sheet it rides its own layer above the sheet's backdrop
 *  (the sheet is modal, and an ask beneath it could be neither seen nor pressed): a scrim takes every press meant for
 *  the sheet or the page, Tab and Shift+Tab move between its two choices only, and Escape is Stay (the U8 review's C3,
 *  C7). Focus moves to its safe choice, and goes back where it was on Stay, or to the page's heading when that is gone.
 *  Its look is the kit's (a hairline card, the drawers' scrim and the menus' shadow) since Act 6 · RC21 deleted
 *  `workbench.css`, the last of the workbench room's sheet; its layers sit above every kit popup (z-50). */
function LeaveAsk({ ask, overSheet, fallback }:{ readonly ask: ShellLeaveAsk; readonly overSheet: boolean; readonly fallback: () => HTMLElement | null }) {
  const stayRef = useRef<HTMLButtonElement>(null)
  const goRef = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  useEffect(() => {
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    stayRef.current?.focus()
  }, [])
  const stay = () => {
    const back = returnTo.current
    ask.onStay()
    if (back !== null && back.isConnected) back.focus()
    else fallback()?.focus()
  }
  const words = ask.lines.join(' ')
  const box = (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-card border border-stone-300 bg-bg p-4',
        overSheet ? 'fixed top-6 left-1/2 z-[202] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 shadow-menu' : 'mx-4 mt-4 max-w-[36rem] wide:mx-10',
      )}
      role={overSheet ? 'alertdialog' : 'alert'}
      aria-modal={overSheet ? true : undefined}
      aria-label={overSheet ? words : undefined}
    >
      {ask.lines.map((line) => (
        <p key={line} className="text-body text-stone-900">
          {line}
        </p>
      ))}
      <div className="flex flex-wrap items-center gap-4">
        {/* The kit's buttons since Act 6 · RC19 (the old `.btn-primary` / `.btn-quiet` rules left with intake.css). */}
        <Button variant="primary" ref={stayRef} onClick={stay}>
          {copy.workbenchLeaveStay}
        </Button>
        <Button variant="neutral" ref={goRef} onClick={ask.onGo}>
          {ask.goLabel ?? copy.workbenchLeaveGo}
        </Button>
      </div>
    </div>
  )
  if (!overSheet) return box
  return (
    <div
      className="fixed inset-0 z-[201] bg-stone-900/35"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          stay()
          return
        }
        if (e.key !== 'Tab') return
        e.preventDefault()
        const onStay = document.activeElement === stayRef.current
        ;(onStay ? goRef : stayRef).current?.focus()
      }}
    >
      {box}
    </div>
  )
}

export default function Shell({
  save,
  onBackup,
  backupOffered = false,
  onReview,
  stalenessNote = false,
  leftOverClauseHost = false,
  route,
  onNavigate,
  onHome,
  leaveAsk,
  onWhatIfHeld,
  snapshot,
  typedDraft: typedProp,
  display: displayProp,
  onDisplayChange,
  model = appModel,
  readOnly = false,
  lanes: lanesProp,
  ruleLanes: ruleLanesProp,
  pairLanes: pairLanesProp,
  healthCounterLane: counterLaneProp,
  wallCalendarYear = epochDayToCalendarYear(currentEpochDay()),
  recommendation,
  whatIfLanes,
  agesPool,
  recSave,
  recordCard,
  recordWaiting = false,
  agedBalancesYear,
  balancesYear,
  onWriteKept,
  resumeKept,
  onResumed,
  balancesOpen,
  onBalancesOpened,
  compareLanes,
}: ShellProps) {
  const announcer = useSaveAnnouncer(save.kind)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const row = rowFor(route) ?? ROUTE_ROWS[0]!
  const screen = row.screen
  const modules = useMemo(() => navModules(), [])
  const module = modules.find((m) => m.id === route.module) ?? modules[0]!

  // Focus to the page's heading on arrival (the project's step-change pattern): it announces the page. A later page
  // change keeps focus where the press left it when that control stays (the top bar, the sub-nav's link, the phone
  // menu's button); a press whose control went with the old page (an in-page door, a Back or Forward, a leave ask's Go)
  // left focus on nothing, so the new page's heading takes it.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])
  // A new page opens at its own top, never at the old page's scroll.
  const routeKey = routeHash(route)
  const mounted = useRef(false)
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const active = document.activeElement
    if (active === null || active === document.body || !active.isConnected) headingRef.current?.focus()
    if (typeof window.scrollTo === 'function' && !navigator.userAgent.includes('jsdom')) window.scrollTo(0, 0)
  }, [routeKey])

  // ── The lock menu: the one save machine's view, its actions wired to the handlers IntakeApp attached ──────────────
  const lock = composeLockMenu({ save, readOnly, canBackUp: onBackup !== undefined, backupOffered, answerOwed: answerOwed(snapshot.draft), summary: true })
  const onLockAction = (action: LockMenuAction) => {
    if (action === 'keep' && save.kind === 'first') save.onKeep()
    else if (action === 'save' && save.kind === 'dirty') save.onSave()
    else if (action === 'retry' && save.kind === 'failed') save.onRetry()
    else if (action === 'reload') window.location.reload()
    else if (action === 'backup') onBackup?.()
    else if (action === 'summary') {
      const to = routeOfScreen('summary')
      if (!routeEquals(to, route)) onNavigate(to)
    }
  }

  // ── The table's runs, on each FINAL committed answer, whichever page shows ────────────────────────────────────────
  const lanes = useMemo<TableLanes>(() => lanesProp ?? { steady: engineRunLane(), rough: engineRunLane() }, [lanesProp])
  const run = useMemo(() => tableRunFor(snapshot.answer), [snapshot.answer])
  const runKey = run.kind === 'run' ? run.key : null
  const [results, setResults] = useState<Partial<Record<TableView, ViewResult>>>({})
  const [view, setView] = useState<MarketView>('steady')

  useEffect(() => {
    if (run.kind !== 'run') return
    let live = true
    const deliver = (v: TableView, r: ViewResult) => {
      if (live) setResults((prev) => ({ ...prev, [v]: r }))
    }
    for (const v of ['steady', 'rough'] as const) {
      const ask = run.views[v]
      if (ask.kind === 'refused') {
        deliver(v, { kind: 'error', key: run.key })
        continue
      }
      void lanes[v].request(ask.request).then((res) => {
        if (res.kind === 'superseded') return
        const rows = res.kind === 'ok' ? res.value.distribution.ledgerRows : undefined
        deliver(v, rows !== undefined && rows.length > 0 ? { kind: 'rows', key: run.key, rows, after: afterOf(res), meta: run.meta } : { kind: 'error', key: run.key })
      })
    }
    return () => {
      live = false
    }
    // One request pair per committed answer: `runKey` names it, and `run` is that answer's.
  }, [runKey, lanes])

  // ── Your plan's rule lane (map gap 9's U8; the headline plan's KTD6): both futures on the rule track, at the year your
  // plan's rings read, asked once per committed answer, for a plan whose params carry a spending rule. Retirement Details'
  // rule charts read it; while someone works and the answer reads the style, so do Snapshot's dials and Health Care, so it
  // is asked on those two pages then too; all retired with a typed starting share, Probability's caption reads where its
  // start sits off the steady future (R4 and W12 of the U11 cold read), so it is asked there too. ──
  const ruleLanes = useMemo<TableLanes>(() => ruleLanesProp ?? { steady: engineRunLane(), rough: engineRunLane() }, [ruleLanesProp])
  const [ruleResults, setRuleResults] = useState<Partial<Record<TableView, RuleViewResult>>>({})
  const ruleAsked = useRef<string | null>(null)
  const hostReading = useMemo(() => hostReadingFor(snapshot.answer), [snapshot.answer])
  const readsStyle = hostReading.kind === 'working'
  const typedStartRetired =
    run.kind === 'run' && run.rule !== undefined && snapshot.answer.kind === 'headline' && run.rule.settings.style === 'guardrails' && typeof run.rule.settings.startingRate === 'number'
  const wantsRule =
    run.kind === 'run' &&
    run.rule !== undefined &&
    (screen === 'retirement-details' || (readsStyle && (screen === 'snapshot' || screen === 'health-care')) || (typedStartRetired && screen === 'probability'))
  useEffect(() => {
    if (!wantsRule || run.kind !== 'run' || run.rule === undefined || ruleAsked.current === run.key) return
    ruleAsked.current = run.key
    const key = run.key
    // The lane's own facts, never the table's: its rows can stop in another year, on other spending.
    const { meta } = run.rule
    // And the words of the answer it is asked under (`run` is that answer's), which ride with its rows to the page.
    const words: LaneWords | null = hostReading.kind === 'working' ? { rule: styleName(hostReading.style), price: workingPrice(hostReading) } : null
    for (const v of ['steady', 'rough'] as const) {
      const ask = run.rule.views[v]
      const deliver = (r: RuleViewResult) => setRuleResults((prev) => ({ ...prev, [v]: r }))
      if (ask.kind === 'refused') {
        deliver({ key, yield: { kind: 'refused' }, words })
        continue
      }
      void ruleLanes[v].request(ask.request).then((res) => {
        if (res.kind === 'superseded') return
        deliver({ key, yield: ruleYieldOf(res, meta), words })
      })
    }
    // Asked once per committed answer (`ruleAsked` holds its key), so a page move back here does not ask again.
  }, [wantsRule, runKey, ruleLanes])

  // The new answer's words, spoken when they change and the answer is not being worked out again (the date route's
  // final lands with no refiguring edge, so the words are the key; the U8 review's C12). `spoken`, never the lead alone: on
  // a plan whose count is read with a spending style the price is said with it, and a new price under the same count is a
  // new answer. A provisional answer is said as one, the pinned box's own tag first (D16 of the U11 cold read: on
  // `dateguardrails` the provisional "Without it, around 2036" and then the final's 2035 were heard with nothing between),
  // so the final that follows is heard as the settled one; it is said even where its words match the provisional's.
  const { spoken } = pinnedLines(snapshot, wallCalendarYear)
  const provisional = (snapshot.answer.kind === 'date' || snapshot.answer.kind === 'headline') && snapshot.answer.tier === 'provisional'
  const said = provisional ? slots.answerSpokenProvisional(spoken) : spoken
  const prevSpoken = useRef(said)
  useEffect(() => {
    if (snapshot.refiguring || said === prevSpoken.current) return
    prevSpoken.current = said
    announcer.announce(said)
  }, [said, snapshot.refiguring, announcer])

  // ── The plan's facts as they stand (the live draft) ────────────────────────────────────────────────────────────
  const { draft } = snapshot
  // THE BALANCES' YEAR, resolved ONCE (the one-time what-if plan's KTD4): the year the balances on screen are as of, the
  // clock the drawers read (`oneTimeSaveYear` over IntakeApp's `balancesYearFor`, else the draft's own reading). Every
  // host of `applyBundle` below takes it: the what-if's slot and Apply, every `useSlotRun`, the plan's meta and the tray.
  const balancesAsOf = oneTimeSaveYear(draft, balancesYear)
  const anchor = useMemo(() => planClockAnchor(draft.startCalendarYear, wallCalendarYear), [draft.startCalendarYear, wallCalendarYear])
  // The clock the ANSWER's years are worded on (`answerPlanClock`): the answer's own plan, which for the few seconds after
  // a move to a later year is still the old one. `anchor` above words the plan as it stands (Settings, the Profile pages).
  const { startCalendarYear: answerStart } = answerPlanClock(snapshot, wallCalendarYear)
  const answerAnchor = useMemo(() => planClockAnchor(answerStart, wallCalendarYear), [answerStart, wallCalendarYear])
  // Where a drawer's focus lands on close when its opening control has unmounted: the page's own heading.
  const restoreFallback = useCallback((): HTMLElement | null => headingRef.current, [])
  // THE OUTSIDE DOORS' DRAWER (RC13b; the header): one Profile drawer opened over the page that shows.
  const drawers = useDrawerHost(restoreFallback)
  const openDrawer = drawers.open
  /** Every account's balance on one list: the aged line's door, the fan premise's, and the re-entry gate's Update, which
   *  lands on Net Worth with it open. */
  const openBalances = useCallback(() => openDrawer({ kind: 'balances' }, null), [openDrawer])
  useEffect(() => {
    if (balancesOpen !== true) return
    openBalances()
    onBalancesOpened?.()
    // Mount only: the shell reads it once, after the page's heading took its opening focus (above).
  }, [])
  /** A readout's door, opened over the page as the LIVE plan holds it (`liveDoor`, U5's review): an account its link names
   *  by id opens wherever it now sits, and nothing where it is gone (never another account). */
  const openLiveDoor = (door: DrawerTarget) => {
    const live = liveDoor(door, model.getSnapshot().draft.enteredAccounts)
    if (live !== null) openDrawer(live, null)
  }

  // ── The one what-if (U14, U15; the tray's since RC4b), kept across page switches ─────────────────────────────────
  const typedDraft = typedProp ?? snapshot.draft
  // The ones this plan can run: made for as many people as it has. The plan list shows them all.
  const kept: readonly KeptWhatIfV6[] = useMemo(() => runnableWhatIfs(snapshot.draft) ?? [], [snapshot.draft])
  // The kept what-if Keep just kept through the save ceremony, reopened on the left as the shell mounts again.
  const [initialKept] = useState(() => (resumeKept === undefined ? undefined : kept.find((k) => k.id === resumeKept)))
  useEffect(() => {
    if (resumeKept !== undefined) onResumed?.()
    // Mount only: the shell reads it once.
  }, [])
  const whatIf = useWhatIf({
    snapshot,
    model,
    ...(whatIfLanes !== undefined ? { lanes: whatIfLanes } : {}),
    ...(recommendation !== undefined ? { recommendation } : {}),
    ...(initialKept !== undefined ? { initialKept } : {}),
    balancesYear: balancesAsOf,
  })
  // Probability's first showing in a session (the landing pick, below): a door that arrives with its own pick sets it, so
  // the landing never overrides the side the door asked for.
  const landedOnProbability = useRef(false)

  // ── The Action Items tray's state (RC4b): open or shut, the rows the Edit drawer hid, the lowered deposits waiting for
  // the employer's figure, and the row a door asked for. Held here, so a page move keeps every one of them.
  const [trayOpen, setTrayOpen] = useState(false)
  const [trayHidden, setTrayHidden] = useState<ReadonlySet<string>>(() => new Set())
  const [trayAwaiting, setTrayAwaiting] = useState<ReadonlyMap<string, number>>(() => new Map())
  const [trayFocus, setTrayFocus] = useState<TrayFocus | undefined>(undefined)
  /** A door into a lever (Settings' withdrawal-order, Roth and subsidy-rules rows; Health Care's tray): Probability with the
   *  tray open at that lever's row, the row shown again if the Edit drawer hid it. The left side is the household's own
   *  what-if (the recommendation's mode shows no lever rows), and the page's first-showing landing pick never overrides it. */
  const setWhatIfMode = whatIf.setMode
  /** Probability, showing the household's own what-if on the left (the landing pick never overrides a door's). */
  const landOnProbability = useCallback(() => {
    landedOnProbability.current = true
    setWhatIfMode('own')
    onNavigate(routeOfScreen('probability'))
  }, [onNavigate, setWhatIfMode])
  const tryLever = useCallback(
    (kind: WhatIfLeverKind) => {
      landOnProbability()
      setTrayOpen(true)
      const mine = (id: string) => id === kind || id.startsWith(`${kind}:`)
      setTrayHidden((h) => ([...h].some(mine) ? new Set([...h].filter((id) => !mine(id))) : h))
      setTrayFocus((f) => ({ lever: kind, n: (f?.n ?? 0) + 1 }))
    },
    [landOnProbability],
  )

  // ── The Display drawer's choices (RC18): held for the session (IntakeApp's, so they outlive the shell's unmounts),
  //    handed to every chart composer below ──
  const [ownDisplay, setOwnDisplay] = useState<DisplaySettings>(DEFAULT_DISPLAY)
  const display = displayProp ?? ownDisplay
  const setDisplay = onDisplayChange ?? setOwnDisplay
  const [displayOpen, setDisplayOpen] = useState(false)
  // FUTURE DOLLARS (`futureDollars.ts`): a run is raised here, where it is handed to a page that turns, and nowhere before it:
  // `results`, `planRows` and the slots feed pages that stay too. A page not raised is in today's dollars.
  const { futureDollars } = display
  const inFuture = futureDollars && DOLLARS_ON[screen] === 'turns'
  const openDisplay = useCallback(() => setDisplayOpen(true), [])
  // A drawer belongs to the page it was opened on: a page change (a leave ask's Go, a plain Back or Forward) closes every
  // one, so none stays open over the new page. The plan list drawer too: it draws only on Probability, and a state left
  // open would reopen it there unasked. And an outside door's Profile drawer: a leave's Go over it drops its changes, as
  // its words say.
  const [planListOpen, setPlanListOpen] = useState(false)
  const closeDrawer = drawers.close
  const sheetsRoute = useRef(routeKey)
  useLayoutEffect(() => {
    if (sheetsRoute.current === routeKey) return
    sheetsRoute.current = routeKey
    setDisplayOpen(false)
    closeDrawer()
    setPlanListOpen(false)
  }, [routeKey, closeDrawer])

  // ── The right side (RC5's two-up): your plan by default, or a kept what-if or the recommendation on its own slot ──
  const [rightPickState, setRightPick] = useState<RightPick>('plan')
  const rightKept = (() => {
    const id = keptIdOf(rightPickState)
    return id === undefined ? undefined : kept.find((k) => k.id === id)
  })()
  const rightRec = useMemo(() => (recommendation !== undefined && recommendation.current ? recommendationBundle(recommendation.record) : null), [recommendation])
  // A pick that can no longer be made (a deleted kept what-if, a record no longer current) reads your plan.
  const rightPick: RightPick = rightPickState === 'recommended' ? (rightRec !== null ? 'recommended' : 'plan') : rightKept !== undefined ? rightPickState : 'plan'
  const rightBundle = useMemo((): readonly WhatIfLeverV6[] => (rightPick === 'recommended' && rightRec !== null ? rightRec : (rightKept?.levers ?? [])), [rightPick, rightRec, rightKept])
  // The compare side keeps the copy's spending rule on every pick it runs, as the left side does: a kept what-if, and
  // Recommended, whose ranking alone leaves the rule out. Your plan is the empty bundle, which runs nothing here.
  const right = useSlotRun({ snapshot, ...(compareLanes !== undefined ? { lanes: compareLanes } : {}), shown: rightBundle, tag: rightPick, balancesYear: balancesAsOf, keepRule: true })
  // ── The plan list drawer (RC5): open or shut (declared with the sheets above: a page change shuts it), the typed name
  // box (kept here, so a close or a page move drops nothing) and what its last write said.
  const [nameBox, setNameBox] = useState<NameBox | null>(null)
  const [planListSaid, setPlanListSaid] = useState<string | null>(null)
  const boxHeld = nameBox !== null && nameBox.text.trim() !== nameBox.seed.trim()
  // A Keep box names the what-if it was opened over (and `replaces` the kept one that what-if reopened): another what-if
  // on the left (opened from a picker or the list, or Apply's new one) drops it, so it never keeps a different what-if or
  // writes over a different kept one. Opening another asks first over a typed name (`onPick`). A new what-if is keyed on
  // its epoch (Apply and Reset start another, though the source still reads 'new'); a reopened kept one by its id alone,
  // so Reset keeps its box (its kept one is still the one it replaces).
  const sourceKey = whatIf.source.kind === 'kept' ? `kept:${whatIf.source.id}` : `new:${whatIf.epoch}`
  const [boxSource, setBoxSource] = useState(sourceKey)
  if (boxSource !== sourceKey) {
    setBoxSource(sourceKey)
    if (nameBox?.kind === 'keep') setNameBox(null)
  }
  // A box over a kept what-if the list no longer holds (deleted meanwhile) can write nothing it names: it goes.
  const boxTarget = nameBox === null ? undefined : nameBox.kind === 'rename' ? nameBox.id : nameBox.replaces
  if (boxTarget !== undefined && !kept.some((k) => k.id === boxTarget)) setNameBox(null)
  const keepBoxHeld = boxHeld && nameBox?.kind === 'keep'
  // An ask the page raises itself (opening another what-if over an unkept one), beside IntakeApp's leave asks.
  const [pageAsk, setPageAsk] = useState<ShellLeaveAsk | null>(null)
  // A what-if holding a change the plan doesn't, or a tray edit not yet run, is unkept work: IntakeApp asks before a
  // leave drops it, and holds the browser's own leave dialog over it (insight 112: every way out holds). Told to
  // IntakeApp, never put in the open entries' count: the entries' ask speaks of "changes … that aren’t in your plan yet",
  // and a what-if is never part of it. A lowered deposit waiting for the employer's figure is a tray edit too.
  const whatIfHeld = whatIf.held || trayAwaiting.size > 0 || boxHeld
  useEffect(() => {
    onWhatIfHeld?.(whatIfHeld)
  }, [whatIfHeld, onWhatIfHeld])
  useEffect(() => () => onWhatIfHeld?.(false), [onWhatIfHeld])
  // Apply and Reset start the tray's fields again from the plan: a lowered deposit's wait goes with them.
  const [trayEpoch, setTrayEpoch] = useState(whatIf.epoch)
  if (trayEpoch !== whatIf.epoch) {
    setTrayEpoch(whatIf.epoch)
    if (trayAwaiting.size > 0) setTrayAwaiting(new Map())
  }
  // A wait names an account the plan still offers a deposit for: a plan edit that removes the account (or its owner's
  // work) takes the wait with it, so no ask names a deposit change that is no longer there.
  if (trayAwaiting.size > 0) {
    const offered = new Set(railOffers(snapshot.draft, undefined).deposits.map((d) => d.accountId))
    if ([...trayAwaiting.keys()].some((id) => !offered.has(id))) setTrayAwaiting(new Map([...trayAwaiting].filter(([id]) => offered.has(id))))
  }
  const announce = useCallback((text: string) => announcer.announce(text), [announcer])

  // ── Snapshot (RC3): the home, composed once per change by its pure composer ──────────────────────────────────────
  // The steady future's rows for the SHOWN answer: rows asked under an older answer's key never stand for this one.
  const steady = useMemo((): SteadyRows => {
    if (run.kind === 'answer-error') return { kind: 'error' }
    if (run.kind === 'withheld') return { kind: 'withheld', words: WITHHELD_WORDS[run.reason] }
    const r = results.steady
    if (r === undefined || r.key !== runKey) return { kind: 'waiting' }
    return r.kind === 'error' ? { kind: 'error' } : { kind: 'rows', rows: r.rows, meta: run.kind === 'run' ? run.meta : r.meta }
  }, [run, runKey, results.steady])
  // Snapshot's dials, while someone works and the answer reads the style: the style's own lane at the year the ring reads
  // (KTD6), with the lane's own facts. Until it lands for this answer, the waiting words, never the table's figures at the
  // date as entered (the withdrawal rate would read 3.0% where the answer is 7.0%).
  const dials = useMemo((): SteadyRows => {
    if (!readsStyle || run.kind !== 'run' || run.rule === undefined) return steady
    const r = ruleResults.steady
    if (r === undefined || r.key !== runKey) return { kind: 'waiting' }
    return r.yield !== null && r.yield.kind === 'rows' ? { kind: 'lane', rows: r.yield.rows, meta: r.yield.meta } : { kind: 'error' }
  }, [readsStyle, run, runKey, ruleResults.steady, steady])
  // This year's share of savings drawn, for the Living drawer's Guardrails starting rate (the reacting-spending plan's
  // U6): the Snapshot ring's own figure (`steadyStats`, the engine's one watched rate), taken only on the all-retired
  // route, where the first retired year is this year. The steady rows are the plan as entered (the table lanes strip a
  // rule, KTD10), and the rule's start year moves nothing (its multiplier opens at 1), so this is the rate it starts from.
  // None while the answer is refiguring (U11's H1): the rows shown are the answer before the Save, so their share is not
  // the saved plan's, and Settings and a drawer opened then print their no-figure forms until the new answer lands.
  // The one-time costs that share leaves out go down beside it, for the words that stand where it can't print.
  const oneTimeNow = useMemo((): readonly OneYearCost[] | undefined => {
    if (snapshot.refiguring || steady.kind !== 'rows' || steady.meta.route !== 'spine') return undefined
    // Read on the answer's plan, whose rows these are. The year's own row says whether it taxes a home's sale: a sale when
    // care begins comes in its own year, and one that owes no tax leaves the share as it is.
    const rowsOf = 'draft' in snapshot.answer ? snapshot.answer.draft : draft
    const saleTaxed = (steady.rows.find((r) => r.t === 0)?.homeSaleTaxedGain ?? 0) > 0
    return oneYearCostsIn(rowsOf, rowsOf.startCalendarYear, saleTaxed)
  }, [steady, snapshot.refiguring, snapshot.answer, draft])
  const startRateNow = useMemo((): number | undefined => {
    // A one-time cost this year is in the share drawn, and the rule starts from the share without it: no figure then.
    if (steady.kind !== 'rows' || oneTimeNow === undefined || oneTimeNow.length > 0) return undefined
    const percent = steadyStats(steady.rows, steady.meta).ratePercent
    return percent === null ? undefined : percent / 100
  }, [steady, oneTimeNow])
  const retryAnswer = useCallback(() => void model.recompute('final'), [model])
  // Read each time, as the wall year is: a tab left open over midnight turns with the day at the next press.
  const todayEpochDay = currentEpochDay()
  const snap = useMemo(
    () =>
      screen === 'snapshot'
        ? snapshotView({
            snapshot,
            wallCalendarYear,
            readOnly,
            onRetry: retryAnswer,
            steady: dials,
            timeAxis: display.timeAxis,
            futureDollars,
            ruleClause: snapshotRuleScope(snapshot.answer),
            ...(agedBalancesYear !== undefined ? { agedBalancesYear } : {}),
            recommendation: {
              solve: snapshot.solve,
              save: recSave?.view ?? { kind: 'none' },
              ...(recordCard !== undefined ? { record: recordCard } : {}),
              recordWaiting,
              todayEpochDay,
            },
          })
        : null,
    [screen, snapshot, wallCalendarYear, readOnly, retryAnswer, dials, display.timeAxis, futureDollars, agedBalancesYear, recSave?.view, recordCard, recordWaiting, todayEpochDay],
  )
  const doorTo = (screenId: ScreenId) => {
    const to = routeOfScreen(screenId)
    return { href: routeHash(to), onOpen: () => onNavigate(to) }
  }

  // ── Retirement → Analysis → Probability (RC4) ─────────────────────────────────────────────────────────────────────
  // The left picker is the one what-if's mode: "New what-if" is the household's own bundle, "Recommended" the saved
  // record's own action (`useWhatIf` runs it only while the record is current). On the page's first showing in a
  // session the pick lands on Recommended where a current record can run (plan RC4, "Default on landing"); after that
  // the household's own choice stands, on this page and the What if page alike (one what-if).
  const [chart, setChart] = useState<ProbabilityChart>('rings')
  useEffect(() => {
    // A record still waiting for its date would read as none, and the pick lands once a session: it waits with it.
    if (screen !== 'probability' || landedOnProbability.current || recordWaiting) return
    landedOnProbability.current = true
    if (landingPick(recordCard) === 'recommended') whatIf.setMode('recommendation')
  }, [screen, recordCard, recordWaiting, whatIf])
  /** The left picker (RC5): the recommendation is a mode (nothing dropped); a kept what-if or a new one REPLACES the
   *  working bundle, so over an unkept one it asks first. The same pick again returns to it. */
  const onPick = useCallback(
    (pick: LeftPick) => {
      if (pick === 'recommended') {
        whatIf.setMode('recommendation')
        return
      }
      const id = keptIdOf(pick)
      const target = id === undefined ? undefined : kept.find((k) => k.id === id)
      if (id !== undefined && target === undefined) return
      const already = id === undefined ? whatIf.source.kind === 'new' : whatIf.source.kind === 'kept' && whatIf.source.id === id
      if (already) {
        whatIf.setMode('own')
        return
      }
      const go = () => {
        setPageAsk(null)
        if (target !== undefined) {
          whatIf.openKept(target)
          // One thing per side: the right side leaves the kept what-if the left now shows.
          if (rightPick === `kept:${target.id}`) setRightPick('plan')
        } else whatIf.openNew()
        if (trayAwaiting.size > 0) setTrayAwaiting(new Map())
      }
      if (whatIf.held || trayAwaiting.size > 0 || keepBoxHeld) {
        setPageAsk({ lines: [copy.probabilityOpenDropsAsk], goLabel: copy.probabilityOpenGo, onGo: go, onStay: () => setPageAsk(null) })
        return
      }
      go()
    },
    [whatIf, kept, rightPick, trayAwaiting, keepBoxHeld],
  )
  const onPickCompared = useCallback((pick: RightPick) => setRightPick(pick), [])
  const notes = useMemo(
    () => composeAnswerNotes(snapshot, { readOnly, stalenessNote, leftOverClauseHost, agedBalancesYear, wallCalendarYear }),
    [snapshot, readOnly, stalenessNote, leftOverClauseHost, agedBalancesYear, wallCalendarYear],
  )
  // Analysis's tabs are one page (RC7, RC17): each reads the page's title, intro, states and caveat from the same composer,
  // and its own panel from its own (`confidenceView`; RC17's `comparisonsView`, `savingsView`, `retirementDetailsView`).
  const analysisTab =
    screen === 'probability' || screen === 'confidence' || screen === 'comparisons' || screen === 'analysis-savings' || screen === 'retirement-details' ? screen : null
  /** The Analysis tabs that carry the ACTION ITEMS handle and its tray: every one but Confidence (RC17's tabs read the left
   *  side the tray changes, as RightCapital's handle sits on every Analysis tab). */
  const trayTab = analysisTab !== null && analysisTab !== 'confidence'
  // The working what-if's one name on every screen: "Current law" (or "The bigger discount") where it changes the
  // subsidy rules alone, away from the plan's rules as the answer ran them (the rules line group's (b)). Only the
  // household's own new what-if: a reopened kept one is named by its name, and "New" from a kept one opens an empty one.
  const planBigger = (snapshot.answer.kind === 'headline' || snapshot.answer.kind === 'date' ? snapshot.answer.draft : snapshot.draft).enhancedSubsidies === true
  const newName = whatIf.source.kind === 'new' ? workingWhatIfName(whatIf.own, planBigger) : copy.probabilityPickNew
  const prob = useMemo(
    () =>
      analysisTab !== null
        ? probabilityView({
            snapshot,
            wallCalendarYear,
            readOnly,
            onRetry: retryAnswer,
            notes,
            whatIf: {
              pick: whatIf.mode === 'recommendation' ? 'recommended' : whatIf.source.kind === 'kept' ? `kept:${whatIf.source.id}` : 'new',
              bundle: whatIf.shown,
              view: whatIf.view,
              landed: whatIf.landed,
              heldRules: whatIf.heldRules,
              changed: whatIf.changedFromKept,
              newName,
              pendingDiffers: whatIf.mode !== 'recommendation' && canonicalIdentityToken(whatIf.pending) !== canonicalIdentityToken(whatIf.own),
            },
            compared: { pick: rightPick, bundle: rightBundle, view: right.view, landed: right.landed, heldRules: right.heldRules },
            ...(recordCard !== undefined ? { record: recordCard } : {}),
            chart,
            sameScale: display.sameScale,
            balancesYear: balancesAsOf,
            planRuleSteady: run.kind === 'run' && run.rule !== undefined ? rulePart(ruleResults.steady, run.key) : null,
          })
        : null,
    [analysisTab, snapshot, wallCalendarYear, readOnly, retryAnswer, notes, whatIf.mode, whatIf.source, whatIf.shown, whatIf.view, whatIf.landed, whatIf.heldRules, whatIf.changedFromKept, whatIf.pending, whatIf.own, newName, rightPick, rightBundle, right.view, right.landed, right.heldRules, recordCard, chart, display.sameScale, balancesAsOf, run, ruleResults.steady],
  )
  // Probability's spend figure, spoken once as it lands (the register's *Probability's spend figure lands with no word to
  // a screen reader…*): the clause swaps from its lead alone to the sized figure 4.7–23 s after the page draws, and the
  // announcer above speaks only the verdict's lead. One landing, one announcement: only the pending-to-sized edge on the
  // Probability tab, never a figure already there on arrival (read in order), and never again while it stays sized.
  const spendState = prob?.kind === 'reading' ? prob.metrics.spend : undefined
  const spendLine = prob?.kind === 'reading' && spendState === 'sized' ? prob.metrics.lines[0] : undefined
  const prevSpendState = useRef(spendState)
  useEffect(() => {
    const prev = prevSpendState.current
    prevSpendState.current = spendState
    if (screen === 'probability' && prev === 'pending' && spendState === 'sized' && spendLine !== undefined) announcer.announce(spendLine)
  }, [spendState, spendLine, screen, announcer])
  // A what-if's reading, spoken once as it lands (gap 9's U7, R11): per side, only the side whose OWN reading went from in
  // flight (null) to landed (its ring's count, the one without the style, and what the style costs; or, on a side with no
  // style beside one with a style, the comparison cell's words: B6 of the U11 cold read), on the Probability tab; never a
  // reading already there on arrival, never the other side's, never again on a re-render. These are the what-ifs' alone, on
  // both routes: your plan's own reading, its date with the style included, is the main answer's, which the announcer above
  // speaks with its price.
  const altRuleSpoken = prob?.kind === 'reading' ? prob.ruleSpoken.alternative : undefined
  const cmpRuleSpoken = prob?.kind === 'reading' ? prob.ruleSpoken.compared : undefined
  const prevRuleSpoken = useRef({ alternative: altRuleSpoken, compared: cmpRuleSpoken })
  useEffect(() => {
    const prev = prevRuleSpoken.current
    prevRuleSpoken.current = { alternative: altRuleSpoken, compared: cmpRuleSpoken }
    if (screen !== 'probability') return
    const landed = [prev.alternative === null ? altRuleSpoken : undefined, prev.compared === null ? cmpRuleSpoken : undefined].filter((w): w is string => typeof w === 'string')
    if (landed.length > 0) announcer.announce(landed.join(' '))
  }, [altRuleSpoken, cmpRuleSpoken, screen, announcer])
  // ── Retirement → Analysis → Confidence (RC7): the plan's fan full size and, retired, the run-out share ──────────────
  const conf = useMemo(
    () => (screen === 'confidence' ? confidenceView({ snapshot, notes, onRetry: retryAnswer, readOnly, timeAxis: display.timeAxis, futureDollars }) : null),
    [screen, snapshot, notes, retryAnswer, readOnly, display.timeAxis, futureDollars],
  )

  // ── Retirement → Cash Flows (RC6): its tab, drill, table and pick held here, so a page move keeps them ─────────────
  const cfAnswer = snapshot.answer.kind === 'headline' || snapshot.answer.kind === 'date' ? snapshot.answer : null
  const [cfTab, setCfTab] = useState<CashFlowsTab>('summary')
  const [cfDrill, setCfDrill] = useState<SummaryDrill | null>(null)
  const [cfAccounts, setCfAccounts] = useState<AccountsTable>('end')
  const [cfPickState, setCfPick] = useState<CashFlowsPick>('plan')
  // Maps (RC20): the chosen year (sim-year t; null is the first year) and the view, held here like the tab.
  const [cfMapT, setCfMapT] = useState<number | null>(null)
  const [cfMapChoice, setCfMapChoice] = useState<MapsChoice>('flow')
  const leftKept = sourceKept(whatIf.source, kept)
  const leftName =
    whatIf.mode === 'recommendation'
      ? copy.probabilityPickRecommended
      : leftKept !== undefined
        ? whatIf.changedFromKept
          ? slots.probabilityKeptChanged(leftKept.name)
          : leftKept.name
        : newName
  // ── Your plan's side of a pair beside a stop-year lever (KTD7), where the answer reads the style: its own rows at the year
  // its rings read, as entered, with words that say so. Asked once per committed answer, only where that year or its
  // spending track is not the table's and a side shown holds a lever, on the pages that draw the pair from rows (Cash Flows'
  // paired form and the comparing tabs); where they are the table's, the table's rows under that side's words. ──
  const pairLanes = useMemo<TableLanes>(() => pairLanesProp ?? { steady: engineRunLane(), rough: engineRunLane() }, [pairLanesProp])
  const headlineSide = useMemo(() => headlineSideFor(snapshot.answer), [snapshot.answer])
  const holdsLever = (bundle: readonly WhatIfLeverV6[]): boolean => bundle.some((l) => l.kind === 'stop-year')
  const leftLever = headlineSide !== undefined && holdsLever(whatIf.shown)
  const rightLever = headlineSide !== undefined && rightPick !== 'plan' && holdsLever(rightBundle)
  const pairScreen = screen === 'cash-flows' || screen === 'comparisons' || screen === 'analysis-savings' || screen === 'retirement-details'
  const [pairResults, setPairResults] = useState<Partial<Record<TableView, ViewResult>>>({})
  const pairAsked = useRef<string | null>(null)
  const wantsPair = pairScreen && (leftLever || rightLever) && headlineSide?.ownRun === true
  useEffect(() => {
    if (!wantsPair || headlineSide === undefined || pairAsked.current === headlineSide.run.key) return
    const side = headlineSide.run
    pairAsked.current = side.key
    for (const v of ['steady', 'rough'] as const) {
      const deliver = (r: ViewResult) => setPairResults((prev) => ({ ...prev, [v]: r }))
      const ask = side.views[v]
      if (ask.kind === 'refused') {
        deliver({ kind: 'error', key: side.key })
        continue
      }
      void pairLanes[v].request(ask.request).then((res) => {
        if (res.kind === 'superseded') return
        const rows = res.kind === 'ok' ? res.value.distribution.ledgerRows : undefined
        deliver(rows !== undefined && rows.length > 0 ? { kind: 'rows', key: side.key, rows, after: afterOf(res), meta: side.meta } : { kind: 'error', key: side.key })
      })
    }
    // Asked once per committed answer (`pairAsked` holds its key), as the rule lane is.
  }, [wantsPair, headlineSide, pairLanes])
  // The plan select (plan RC6): your plan; the working what-if where it holds a change no kept one names (a reopened
  // kept what-if, unchanged, is offered by its name); each kept what-if; Recommended where a current record can run; and
  // your plan beside the what-if open on Analysis (U15's paired form), where one is open.
  const cfOffers = {
    working: whatIf.own.length > 0 && (whatIf.source.kind === 'new' || whatIf.changedFromKept) ? (leftKept !== undefined ? slots.probabilityKeptChanged(leftKept.name) : newName) : null,
    kept: kept.map((k) => ({ id: k.id, name: k.name })),
    recommended: rightRec !== null,
    paired: whatIf.shown.length > 0 ? leftName : null,
  }
  const cfPick = planSelect(cfOffers, cfPickState).value
  const keptOfPick = (pick: CashFlowsPick): KeptWhatIfV6 | undefined => {
    const id = keptIdOf(pick)
    return id === undefined ? undefined : kept.find((k) => k.id === id)
  }
  /** The bundle one of the plan select's picks runs (your plan's is empty). */
  const bundleOfPick = (pick: CashFlowsPick): readonly WhatIfLeverV6[] => (pick === 'new' ? whatIf.own : pick === 'recommended' ? (rightRec ?? NO_LEVERS) : (keptOfPick(pick)?.levers ?? NO_LEVERS))
  const cfKept = keptOfPick(cfPick)
  const cfBundle = bundleOfPick(cfPick)
  const cfKey = canonicalIdentityToken(cfBundle)
  // A run already made on Analysis is read from its slot (the left half's, or the right's); only a pick neither side
  // shows runs on the page's own slot, and only while the page shows.
  const cfShares = cfBundle.length === 0 ? null : cfKey === whatIf.shownKey ? whatIf.view : cfKey === canonicalIdentityToken(rightBundle) ? right.view : undefined
  // The rule stripped: Cash Flows reads this slot's rows alone, and its year table stays on the plan as entered (KTD10).
  const cfOwn = useSlotRun({ snapshot, shown: screen === 'cash-flows' && cfShares === undefined ? cfBundle : [], tag: 'cash-flows', balancesYear: balancesAsOf, keepRule: false })
  // ── A picked market (strong, flat, a first-year crash): asked only while a page shows it, a lane a side (`marketRows.ts`).
  // The page's own pick; your plan's side at the year that page reads it; then the what-ifs it shows. ──
  const [analysisFuture, setAnalysisFuture] = useState<AnalysisFuture>('steady')
  const [rdChart, setRdChart] = useState<RetirementDetailsChart>('income:compared')
  // A spending rule's chart is drawn in the steady or the rough market alone (its lane runs those two): a picked market
  // stays picked behind it, and the chart reads the steady one, its picker saying so (a chart that opens on the rough one
  // moves the shared pick there: `ruleChartOpensRough`).
  const onRuleChart = screen === 'retirement-details' && rdChart.startsWith('rule:')
  const runsMarket: AnalysisFuture = onRuleChart && isPickedMarket(analysisFuture) ? 'steady' : analysisFuture
  const pickedMarket: MarketView = screen === 'cash-flows' ? view : screen === 'comparisons' || screen === 'analysis-savings' || screen === 'retirement-details' ? runsMarket : 'steady'
  /** Your plan's side stands at its headline year on this page (`pairPlanRows`' own test). */
  const planAtHeadline = headlineSide?.ownRun === true && (screen === 'cash-flows' ? cfPick === 'paired' && leftLever : leftLever || rightLever)
  const planMarket = useMarketRows(
    !isPickedMarket(pickedMarket) ? null : planAtHeadline ? { side: 'plan-at-headline', run: headlineSide.run } : { side: 'plan', run: run.kind === 'run' ? run : null },
    pickedMarket,
  )
  /** Your plan's rows in one future as a pair shows them: beside a stop-year lever (`lever`), at the headline year where the
   *  answer reads the style; else the table's own. */
  const pairPlanRows = (future: MarketView, lever: boolean): RunRows => {
    const own = isPickedMarket(future) ? planMarket : results[future]
    if (!lever || headlineSide === undefined) return planRows(run, own, snapshot.refiguring)
    if (headlineSide.ownRun) return planRows(headlineSide.run, isPickedMarket(future) ? planMarket : pairResults[future], snapshot.refiguring)
    const rows = planRows(run, own, snapshot.refiguring)
    return rows.kind === 'ready' ? { ...rows, meta: headlineSide.run.meta } : rows
  }
  /** The slot Cash Flows' what-if is read from, beside its view. */
  const cfSlot = cfPick === 'paired' || cfShares === whatIf.view ? { slot: whatIf.slot, view: whatIf.view } : cfShares === undefined ? cfOwn : { slot: right.slot, view: cfShares }
  const onAnalysisRuns = pickedMarket !== 'steady' && screen !== 'cash-flows'
  const leftMarket = useMarketRows(!isPickedMarket(pickedMarket) ? null : onAnalysisRuns ? slotSource(whatIf.slot, whatIf.view) : cfPick === 'plan' ? null : slotSource(cfSlot.slot, cfSlot.view), pickedMarket)
  const rightMarket = useMarketRows(isPickedMarket(pickedMarket) && onAnalysisRuns ? slotSource(right.slot, right.view) : null, pickedMarket)
  const cfView = useMemo(() => {
    if (screen !== 'cash-flows') return null
    const shownDollars = (rows: RunRows): RunRows => (futureDollars ? raisedReady(rows, cfAnswer !== null && hasFixedIncome(cfAnswer.draft, cfPick === 'paired' ? whatIf.shown : cfBundle)) : rows)
    const startCalendarYear = cfAnswer?.draft.startCalendarYear ?? snapshot.draft.startCalendarYear
    const otherName = cfPick === 'paired' ? leftName : cfPick === 'new' ? (cfOffers.working ?? copy.probabilityPickNew) : cfPick === 'recommended' ? copy.probabilityPickRecommended : (cfKept?.name ?? leftName)
    const years = roughWindowYears()
    // A picked what-if's own loans: its levers can change one or add one.
    const cfLoans = cfAnswer === null ? undefined : cfPick === 'plan' || cfPick === 'paired' ? cfAnswer.draft.loans : loansUnder(cfAnswer.draft, cfBundle, balancesAsOf)
    const cfRuleRun: CashFlowsRuleRun =
      cfPick === 'plan'
        ? { kind: 'plan' }
        : cfPick === 'paired'
          ? {
              kind: 'paired',
              bundle: whatIf.shown,
              // Inside a sentence: a built-in name in lower case, a kept what-if's as typed (Probability's `inSentence`).
              whatIfName: leftKept !== undefined && whatIf.mode !== 'recommendation' ? leftName : leftName.toLowerCase(),
              // KTD16's own two tokens: the what-if beside your plan (the empty bundle) changes only the spending style.
              styleOnly: cfAnswer !== null && nonStyleToken(whatIf.shown) === nonStyleToken([]) && effectiveStyleToken(whatIf.shown, cfAnswer.draft) !== effectiveStyleToken([], cfAnswer.draft),
              recommended: whatIf.mode === 'recommendation',
            }
          : cfPick === 'recommended'
            ? { kind: 'recommended', bundle: cfBundle }
            : { kind: 'what-if', bundle: cfBundle }
    return cashFlowsView({
      tab: cfTab,
      drill: cfDrill,
      accounts: cfAccounts,
      ...(cfLoans !== undefined ? { loans: cfLoans } : {}),
      ...(cfAnswer?.draft.loans !== undefined ? { planLoans: cfAnswer.draft.loans } : {}),
      ...(cfAnswer !== null
        ? {
            netWorth: {
              draft: cfAnswer.draft,
              runInflows: cfPick === 'plan' || cfPick === 'paired' ? (cfAnswer.draft.oneTimeInflows ?? []) : oneTimeInflowsUnder(cfAnswer.draft, cfBundle, balancesAsOf),
              loans: cfLoans ?? [],
              timeAxis: display.timeAxis,
            },
          }
        : {}),
      maps: { t: cfMapT, choice: cfMapChoice },
      readOnly,
      future: view,
      pick: cfPick,
      offers: cfOffers,
      // In the paired form beside a stop-year lever, your plan's side at the year its rings read (KTD7).
      plan: shownDollars(pairPlanRows(view, cfPick === 'paired' && leftLever)),
      ...(cfPick !== 'plan' ? { other: shownDollars(slotMarketRows(cfSlot.slot, cfSlot.view, view, leftMarket, startCalendarYear, snapshot.refiguring)), otherName } : {}),
      ...(cfPick === 'paired' && cfAnswer !== null ? { pairedColumns: pairedColumnsFor(whatIf.shown, cfAnswer.draft) } : {}),
      roughYears: years,
      wallCalendarYear,
      stateClause:
        cfAnswer !== null
          ? composeSidesStateNote(
              notes.stateTax,
              planCountsCare(cfAnswer.draft.longTermCareByPerson),
              cfPick === 'paired'
                ? [
                    { name: copy.workbenchRailPlanLabel, spendsFirst: spendsFromFirstStop(cfAnswer.draft) },
                    { name: leftName, spendsFirst: spendsFromFirstStopUnder(cfAnswer.draft, whatIf.shown) },
                  ]
                : [{ name: otherName, spendsFirst: spendsFromFirstStopUnder(cfAnswer.draft, cfBundle) }],
            )
          : null,
      // R23 (gap 9's U9): the run drawn and the rule ITS copy holds (your plan's, a what-if's, Recommended's, or the pair).
      ruleClause: cashFlowsRuleScope(snapshot.answer, cfRuleRun),
      // The same line closing the downloaded file, in its file form where it has one (U11 round 1, D6).
      ruleClauseFile: cashFlowsRuleScope(snapshot.answer, cfRuleRun, true),
      // The price the pinned answer carries, for the file's plan-side line beside a stop-year lever, which has no answer
      // pinned above it (S22).
      planPrice: cfAnswer !== null ? workingPrice(hostReadingFor(cfAnswer)) : null,
      cutLine: cfAnswer === null ? null : ownLinesOf(cfAnswer.draft),
      // U10's second read (D-H4): Recommended drawn (alone, or beside your plan) on a record ranked on Leave more behind.
      recommendedHeirs: (cfPick === 'recommended' || (cfPick === 'paired' && whatIf.mode === 'recommendation')) && recommendation?.record.goal === 'leave-more',
    })
    // `cfOffers`, `leftName` and `cfKept` are derived each render from the keys listed.
  }, [screen, futureDollars, cfTab, cfDrill, cfAccounts, cfMapT, cfMapChoice, readOnly, view, cfPick, run, results, pairResults, headlineSide, leftLever, snapshot.refiguring, snapshot.draft.startCalendarYear, cfAnswer, whatIf.view, whatIf.shown, whatIf.own, whatIf.source, whatIf.mode, whatIf.changedFromKept, cfShares, cfOwn.view, right.view, planMarket, leftMarket, kept, rightRec, wallCalendarYear, notes.stateTax, cfBundle, balancesAsOf, snapshot.answer, recommendation, display.timeAxis])
  const cfIntro = useMemo((): PinnedIntroWords | null => {
    if (screen !== 'cash-flows') return null
    const lines = pinnedLines(snapshot, wallCalendarYear)
    const { missing } = pinnedPageWords(snapshot, wallCalendarYear, readOnly)
    const reserve = reserveForms(snapshot, wallCalendarYear)
    return {
      label: copy.workbenchPinnedLabel,
      ...(lines.status !== undefined ? { status: lines.status } : {}),
      lead: lines.lead,
      price: lines.price,
      ...(lines.second !== undefined ? { second: lines.second } : {}),
      // A plan that owes a fact: its names as doors, read off the live draft the doors open on.
      ...(missing !== undefined ? { missing } : {}),
      reserveStatuses: [copy.workbenchPinnedRefiguring, copy.answerProvisionalTag],
      reserveLeads: reserve.leads,
      reservePrices: reserve.prices,
      reserveSeconds: snapshot.answer.kind === 'date' ? reserve.seconds : [],
    }
  }, [screen, snapshot, wallCalendarYear, readOnly])

  // THE SHELL'S WORDS, ON TRANSITIONS ONLY: the answer being worked out again, else the shown table updating.
  const status = snapshot.refiguring ? 'refiguring' : cfView?.updating != null ? 'updating' : 'idle'
  const prevStatus = useRef(status)
  useEffect(() => {
    const prev = prevStatus.current
    prevStatus.current = status
    if (status === prev) return
    if (status === 'refiguring') announcer.announce(copy.workbenchPinnedRefiguring)
    else if (status === 'updating') announcer.announce(copy.workbenchTableUpdating)
  }, [status, announcer])

  // ── The Action Items tray (RC4b): what it offers is read off the COMMITTED answer's draft, with the plan's stop year as
  // the plan's own run carries it (insight 132), as U15's rail read them.
  const committedAnswer = snapshot.answer.kind === 'headline' || snapshot.answer.kind === 'date' ? snapshot.answer : null
  // The committed answer's rows with the Roth plan they ran under (gap 6's KTD11): Settings, the Winner card, the tray and
  // the rail's recommendation words name the years a line plan fills to its line from these, through the one helper
  // (`rothLinePlan.lineFillYears`). Null until the steady future's rows for this answer land.
  const committedRows = useMemo(
    (): CommittedPlanRows | null =>
      committedAnswer !== null && steady.kind === 'rows'
        ? // With the run's own line reading (the applied-window half of the register's Tier 2 *A line plan the tray
          // holds…*), so a page says why the plan's window runs past its line.
          committedPlanRows(committedAnswer.draft.rothConversion, steady.rows, steady.meta)
        : null,
    [committedAnswer, steady],
  )

  // ── The conversion tile's second run (the Tier 0 26¢ entry's 2026-12-03 bullet; the yearly yield build's U6 card, M1):
  // where any marketplace year the committed answer's plan converts in sits past the line, the same params with every one
  // of those years' conversions taken out (the U6 re-walk, b9-7), so Health Care prices them as a block. Asked on each committed answer
  // whichever page shows (as the table's runs are), keyed on the answer's key, so a same-input settle never asks twice.
  // On the run's own seed (`result.seed`): a first answer's draft carries none yet. Asked on the FINAL answer alone, as the
  // table's runs are (`tableRunFor`): the provisional one is always followed by the final on the same inputs, and a lane call
  // cannot be cancelled, so its run would only delay the final's; meanwhile the tile reads working, never could-not (the U8 review).
  const counterLane = useMemo(() => counterLaneProp ?? engineRunLane(), [counterLaneProp])
  const counterAsk = useMemo(
    () =>
      committedAnswer?.kind === 'headline' && committedAnswer.result.headline.outcomeState !== 'indeterminate'
        ? conversionCounterRequest(committedAnswer.draft, committedAnswer.result.distribution.healthReadout, committedAnswer.result.seed)
        : null,
    [committedAnswer],
  )
  const counterKey = counterAsk !== null && committedAnswer !== null && committedAnswer.tier === 'final' ? answerKey(committedAnswer) : null
  const [counterDone, setCounterDone] = useState<{ readonly key: string; readonly counter: ConversionCounter } | null>(null)
  useEffect(() => {
    if (counterAsk === null || counterKey === null) return
    let live = true
    void counterLane.request(counterAsk).then((res) => {
      if (!live || res.kind === 'superseded') return
      setCounterDone({ key: counterKey, counter: res.kind === 'ok' ? { kind: 'ready', readout: res.value.distribution.healthReadout } : { kind: 'failed' } })
    })
    return () => {
      live = false
    }
    // One request per committed answer: `counterKey` names it, and `counterAsk` is that answer's.
  }, [counterKey, counterLane])
  const conversionCounter = useMemo<ConversionCounter>(
    () =>
      counterAsk === null
        ? COUNTER_NONE
        : counterKey !== null && counterDone !== null && counterDone.key === counterKey
          ? counterDone.counter
          : COUNTER_WORKING,
    [counterAsk, counterKey, counterDone],
  )

  // The offset the what-if's own run and Apply read on the date route (gap 6's U7), the headline's year: the tray's line
  // offers, its wait words and its stop row read the same run, so the row and Apply agree.
  const runOffset = useMemo(() => (committedAnswer !== null ? planRunOffset(committedAnswer) : undefined), [committedAnswer])
  // Whether the what-if's own run can be asked (it needs the draft's seed, which a first answer's draft can lack): the stop
  // row is offered only then. Stripped, as every run that shows no rule reading (KTD10).
  const whatIfRuns = useMemo(() => {
    if (!trayTab) return false
    return whatIfRunFor(snapshot.answer, snapshot.draft.seed, [] as readonly WhatIfLeverV6[], balancesAsOf, false).kind === 'run'
  }, [trayTab, snapshot.answer, snapshot.draft.seed, balancesAsOf])
  // Your plan's stop year as its rings read it, and where that is the window's last year read with the style, the style's
  // name (S22).
  const planStop = useMemo(() => {
    if (!whatIfRuns || committedAnswer === null || runOffset === undefined) return undefined
    const reading = hostReadingFor(committedAnswer)
    const lastYearWith = reading.kind === 'working' && !reading.stop.found ? styleName(reading.style) : undefined
    return { year: committedAnswer.draft.startCalendarYear + runOffset, ...(lastYearWith !== undefined ? { lastYearWith } : {}) }
  }, [whatIfRuns, committedAnswer, runOffset])
  const offers = useMemo(() => (trayTab && committedAnswer !== null ? railOffers(committedAnswer.draft, planStop) : null), [trayTab, committedAnswer, planStop])
  // The plan's table rows stop work at the date without the style, where that is another year or spending than the stop
  // row's: the Roth row says which year its conversion years are read with.
  const committedStop = useMemo(() => {
    const at = steady.kind === 'rows' ? stopTimesOf(steady.meta) : undefined
    const stop = steady.kind === 'rows' ? enteredStopWords(steady.meta.enteredStop) : null
    return at === undefined || stop === null ? undefined : { at, stop }
  }, [steady])
  const whatIfMany = whatIf.view?.kind === 'shown' ? whatIf.view.many : undefined
  const whatIfCurrent = whatIfMany?.kind === 'ready' && !whatIfMany.updating && !snapshot.refiguring
  const recWords =
    whatIf.mode === 'recommendation' && recommendation !== undefined && committedAnswer !== null
      ? slots.workbenchRailRecAction(
          policyWords(recommendation.record.action.policy, recommendation.record.action.drawdownOrder),
          recommendation.record.action.rothConversion?.kind === 'plan'
            ? rothWords(recommendation.record.action.rothConversion.plan, committedAnswer.draft.startCalendarYear, answerAnchor, committedRows)
            : copy.workbenchRailRecRothNone,
        )
      : undefined
  const recReadsLower = useMemo(
    () => (trayTab && whatIf.mode === 'recommendation' ? pickReadsLower(snapshot.answer, whatIf.view) : undefined),
    [trayTab, whatIf.mode, whatIf.view, snapshot.answer],
  )
  const recDateNote = useMemo(() => {
    if (!trayTab || whatIf.mode !== 'recommendation' || recommendation === undefined) return undefined
    const dates = pickDatesOf(snapshot, recommendation.record.fingerprint)
    return dates === undefined ? undefined : pickDateWords(dates, snapshot.draft, recommendation.record.action.rothConversion?.kind === 'plan')
  }, [trayTab, whatIf.mode, recommendation, snapshot])
  // The date route's crowned lifestyle offset: the run the Roth row's notes describe (the Roth sheet's own read).
  const crownedOffset =
    committedAnswer?.kind === 'date' && committedAnswer.outcome.kind === 'dates' && 'offsetYears' in committedAnswer.outcome.lifestyle
      ? committedAnswer.outcome.lifestyle.offsetYears
      : undefined
  // The Roth row's copay clause, gated on runs WITHOUT a conversion (the register's *The 2026-10-06 pre-land read's other
  // pre-existing findings…*, its D7 bullet; `copayHelpReach`): asked only on a tray tab while the row's note names the
  // clause (a pre-65 marketplace household, a conversion in either column). The plan's side is the plan's own rows where
  // it converts nothing, else the plan with `{ roth: none }` (Calibration asks the same bundle on its own slot; the two
  // pages never show at once). The what-if's side is the plan's unless the committed what-if holds another lever: then
  // that bundle without its conversion, on a second slot. A non-Roth tray edit not yet run keeps the clause (`'maybe'`):
  // its run is the household's Refresh, never one per tap.
  const planRoth = committedAnswer?.draft.rothConversion
  const holdsConversion = (b: readonly WhatIfLeverV6[]) => b.some((l) => l.kind === 'roth' && l.conversion.kind === 'plan')
  // Built once per committed answer (`acaPricedForRun` builds the run's params), never on a keystroke's render.
  const copayHousehold = useMemo(
    () => trayTab && committedAnswer !== null && !medicareOnlyPriced(committedAnswer.draft) && acaPricedForRun(committedAnswer.draft, crownedOffset),
    [trayTab, committedAnswer, crownedOffset],
  )
  const copayAsked = copayHousehold && (planRoth !== undefined || holdsConversion(whatIf.own) || holdsConversion(whatIf.pending))
  const ownOthers = whatIf.own.filter((l) => l.kind !== 'roth')
  const othersWaiting = canonicalIdentityToken(ownOthers) !== canonicalIdentityToken(whatIf.pending.filter((l) => l.kind !== 'roth'))
  const copayPlanRows = useBundleRows(
    snapshot.answer,
    snapshot.draft.seed,
    copayAsked && planRoth !== undefined ? NO_ROTH : null,
    balancesAsOf,
    snapshot.refiguring,
    snapshot.draft.startCalendarYear,
  )
  const copayWhatIfRows = useBundleRows(
    snapshot.answer,
    snapshot.draft.seed,
    copayAsked && ownOthers.length > 0 && !othersWaiting ? [...ownOthers, ...(planRoth !== undefined ? NO_ROTH : [])] : null,
    balancesAsOf,
    snapshot.refiguring,
    snapshot.draft.startCalendarYear,
  )
  const copayHelp: CopayHelpReach =
    !copayAsked || othersWaiting
      ? 'maybe'
      : copayHelpReach([
          ...(planRoth !== undefined ? copayPlanRows : NAMED_FUTURES.map((f) => planRows(run, results[f], snapshot.refiguring))),
          ...copayWhatIfRows,
        ])
  // The copay gate's D7 depth (b9-40): how often the dip happens, from the plan's own futures run without its conversion.
  // Asked only once the gate reads 'above' (the one arm the count joins), and only where the committed what-if holds no
  // other lever: then the gate's runs are the plan's alone and the count describes the same plan. The plan without its
  // conversion is `{ roth: none }` where the plan converts, else the plan as it stands (its own runs hold no conversion).
  // Never on the main-thread fallback (the spend lane's rule, `memoryModel`'s `runningInWorker` gate): nothing pressed
  // asks it, and on a date household the plan's futures are 16,000, about 10 seconds of a frozen page (measured
  // 2026-12-08 on `dip`); the sentence stands without its count there, which it only ever joins.
  const copayShare = useCopayShare(
    snapshot.answer,
    snapshot.draft.seed,
    copayHelp === 'above' && ownOthers.length === 0 && snapshot.runningInWorker ? (planRoth !== undefined ? NO_ROTH : []) : null,
    balancesAsOf,
  )
  // One object per count, so the tray's memos see a stable prop.
  const copayHelpShown = useMemo<CopayHelp>(
    () => (copayHelp === 'above' && copayShare !== null ? { kind: 'above', share: copayShare } : copayHelp),
    [copayHelp, copayShare],
  )
  // The Roth row's discount line (the register's Tier 2 *The Roth row says a conversion "can shrink or end" the marketplace
  // discount…*): the plan's own rows against the same plan without its Roth plan, in the two named futures, the copay
  // gate's runs read again (no new ask). The plan's side only: the what-if's own conversion keeps the note's "can".
  const discountEnds =
    copayAsked && planRoth !== undefined && committedAnswer !== null
      ? discountEndsReach(
          NAMED_FUTURES.map((f) => planRows(run, results[f], snapshot.refiguring)),
          copayPlanRows,
          committedAnswer.draft.enhancedSubsidies === true,
        )
      : null
  const trayId = 'b9-action-items'
  // Not while the answer is from before the plan moved to a later year: the tray reads the answer's plan, and the what-if
  // has moved. It comes back, open as it was, with the moved plan's first answer (`useWhatIf.ts`' header).
  const tray =
    offers !== null && committedAnswer !== null && !answerBeforeMove(snapshot) ? (
      <ActionItemsTray
        id={trayId}
        overFutureDollars={inFuture}
        open={trayOpen}
        onOpenChange={setTrayOpen}
        whatIf={whatIf}
        draft={committedAnswer.draft}
        balancesYear={balancesAsOf}
        offers={offers}
        editedLabel={prob?.kind === 'reading' ? prob.halves.alternative.title : copy.probabilityPickNew}
        anchor={answerAnchor}
        {...(crownedOffset !== undefined ? { crownedOffset } : {})}
        {...(runOffset !== undefined ? { runOffset } : {})}
        committedRows={committedRows}
        {...(committedStop !== undefined ? { committedStop } : {})}
        copayHelp={copayHelpShown}
        discountEnds={discountEnds}
        wallCalendarYear={wallCalendarYear}
        readOnly={readOnly}
        current={whatIfCurrent}
        {...(recWords !== undefined ? { recommendation: recWords } : {})}
        {...(recReadsLower !== undefined ? { readsLower: recReadsLower } : {})}
        {...(recDateNote !== undefined ? { dateNote: recDateNote } : {})}
        hidden={trayHidden}
        onHidden={setTrayHidden}
        awaiting={trayAwaiting}
        onAwaiting={setTrayAwaiting}
        {...(trayFocus !== undefined ? { focus: trayFocus } : {})}
        announce={announce}
      />
    ) : undefined

  // ── Retirement → Analysis → Comparisons, Savings and Retirement Details (RC17): the two sides Probability shows, in
  // one named future, from the runs already made (your plan's lanes, the left what-if's slot, the right side's slot): no
  // new engine call but a picked market's (`marketRows.ts`). The future and each tab's chart are held here, so a page move keeps them. ──
  const [cmpChart, setCmpChart] = useState<ComparisonsChart>('assets')
  const [savChart, setSavChart] = useState<SavingsChart>('this-year:compared')
  // Your plan's fan for Comparisons' steady-path line (`PlanFan`, `steadyBesideMiddle`), keyed to its answer. The table
  // runs only on a final answer, so only a final answer's fan can meet its rows; the last two are kept, so rows still
  // showing the previous answer through a refigure read their own answer's fan, never the new one's and never none (the
  // line would leave and come back under the veil).
  // React's "information from previous renders" pattern: the guarded set re-renders before anything is committed.
  const finalFan = useMemo((): PlanFan | null => {
    if (committedAnswer === null || committedAnswer.tier !== 'final') return null
    if (committedAnswer.kind === 'headline') {
      // A hand-built answer may carry no distribution, or a band with no fan (Shell.test.tsx's date twins): absent, never a throw.
      const dist = committedAnswer.result.distribution
      const byYear = dist?.bandFan?.byYear
      // The same run's run-out years ride with its fan (Comparisons' "Over the whole plan, about 6 of 100 futures run out of money."); the date band carries none.
      // Your plan's style's own count of them beside it, where the style was read.
      const headline = hostReadingFor(committedAnswer)
      const styled = headline.kind === 'retired' ? { rule: styleName(headline.style), runOuts: headline.facts.runOuts, futures: headline.facts.futures } : undefined
      return byYear === undefined
        ? null
        : { answerKey: answerKey(committedAnswer), byYear, ...(dist.depletionYears !== undefined ? { depletionYears: dist.depletionYears } : {}), ...(styled !== undefined ? { styled } : {}) }
    }
    const band = committedAnswer.outcome.kind === 'dates' ? committedAnswer.outcome.band : undefined
    const byYear = band?.fan?.byYear
    return byYear === undefined || band === undefined ? null : { answerKey: answerKey(committedAnswer), stopYear: committedAnswer.draft.startCalendarYear + band.offsetYears, byYear }
  }, [committedAnswer])
  const [planFans, setPlanFans] = useState<readonly PlanFan[]>([])
  if (finalFan !== null && planFans[0]?.answerKey !== finalFan.answerKey) setPlanFans([finalFan, ...planFans.filter((f) => f.answerKey !== finalFan.answerKey)].slice(0, 2))
  const runsInput = useMemo((): AnalysisInput | null => {
    if (!trayTab || analysisTab === 'probability' || prob === null || prob.kind !== 'reading') return null
    const start = committedAnswer?.draft.startCalendarYear ?? snapshot.draft.startCalendarYear
    // Your plan's side beside a stop-year lever on either side: its rows at the year its rings read (KTD7).
    const planLane = pairPlanRows(runsMarket, leftLever || rightLever)
    // The two sides as Probability resolved them (`analysisSides`: the left what-if's empty bundle IS your plan).
    const { compared, alternative } = analysisSides({
      rightPick: prob.comparedPicker.value,
      rightTitle: prob.halves.compared.title,
      rightRows: slotMarketRows(right.slot, right.view, runsMarket, rightMarket, start, snapshot.refiguring),
      leftPick: prob.picker.value,
      leftTitle: prob.halves.alternative.title,
      leftEmpty: whatIf.shown.length === 0,
      leftRows: slotMarketRows(whatIf.slot, whatIf.view, runsMarket, leftMarket, start, snapshot.refiguring),
      planRows: planLane,
      planTitle: copy.probabilityPlanTitle,
      // Each side's rule lane (U8): your plan's own, the left what-if's slot's, the right side's slot's.
      ...(() => {
        const plan = planRule(run, ruleResults, snapshot.refiguring)
        const left = whatIf.shown.length === 0 ? undefined : slotRule(whatIf.view, snapshot.refiguring)
        const rightSide = slotRule(right.view, snapshot.refiguring)
        return { ...(plan !== undefined ? { planRule: plan } : {}), ...(left !== undefined ? { leftRule: left } : {}), ...(rightSide !== undefined ? { rightRule: rightSide } : {}) }
      })(),
      // What each side's bundle holds (gap 9's U9, D5), whether or not its run carries the rule: R23's line on its charts.
      ...(() => {
        const planDraft = committedAnswer?.draft ?? snapshot.draft
        const planStyle = planDraft.spendingStyle?.style
        const planName = planRuleName(planDraft)
        const leftName = whatIf.shown.length === 0 ? null : bundleRuleName(whatIf.shown, planStyle)
        const rightName = prob.comparedPicker.value === 'plan' ? null : bundleRuleName(rightBundle, planStyle)
        return {
          ...(planName !== null ? { planHolds: { rule: planName, recommended: false } } : {}),
          ...(leftName !== null ? { leftHolds: { rule: leftName, recommended: prob.picker.value === 'recommended' } } : {}),
          ...(rightName !== null ? { rightHolds: { rule: rightName, recommended: prob.comparedPicker.value === 'recommended' } } : {}),
        }
      })(),
    })
    const years = roughWindowYears()
    return {
      future: runsMarket,
      compared,
      alternative,
      timeAxis: display.timeAxis,
      stateClause:
        committedAnswer !== null
          ? composeSidesStateNote(notes.stateTax, planCountsCare(committedAnswer.draft.longTermCareByPerson), [
              { name: compared.title, spendsFirst: spendsFromFirstStopUnder(committedAnswer.draft, rightBundle) },
              ...(alternative !== null ? [{ name: alternative.title, spendsFirst: spendsFromFirstStopUnder(committedAnswer.draft, whatIf.shown) }] : []),
            ])
          : null,
      roughYears: years,
      readOnly,
      planFan: planLane.kind === 'ready' ? (planFans.find((f) => f.answerKey === planLane.answerKey) ?? null) : null,
      // KTD16: Probability's own pair test, for the tabs whose table lanes carry no spending rule.
      styleOnly: prob.styleOnly ?? null,
      // Gap 9's U9 (D5): a pair that differs in its style and another lever; still working, these tabs have their own words.
      styleAndOther: prob.styleAndOther === true,
      working: committedAnswer?.kind === 'date',
      enteredWhy: committedAnswer === null ? null : enteredWhyOf(committedAnswer),
      ringsReadStyle: committedAnswer === null || ringsReadStyles(committedAnswer),
      ...(() => {
        const planRule = planRuleName(committedAnswer?.draft ?? snapshot.draft)
        return planRule === null ? {} : { planRule }
      })(),
      // U10's second read (D-H4): a Recommended side whose record ranked on Leave more behind.
      recommendedHeirs: (prob.picker.value === 'recommended' || prob.comparedPicker.value === 'recommended') && recommendation?.record.goal === 'leave-more',
    }
  }, [trayTab, analysisTab, prob, committedAnswer, snapshot.draft, rightBundle, snapshot.draft.startCalendarYear, snapshot.refiguring, run, results, pairResults, headlineSide, leftLever, rightLever, ruleResults, runsMarket, planMarket, leftMarket, rightMarket, right.view, whatIf.shown, whatIf.view, display.timeAxis, notes.stateTax, readOnly, planFans, recommendation])
  // Savings and Retirement Details read their own raised copy: Comparisons, which stays, reads `runsInput`.
  const turnedInput = useMemo(
    () => (runsInput !== null && inFuture ? raisedAnalysis(runsInput, committedAnswer !== null && hasFixedIncome(committedAnswer.draft, [...whatIf.shown, ...rightBundle])) : runsInput),
    [runsInput, inFuture, committedAnswer, whatIf.shown, rightBundle],
  )
  const rdView = turnedInput !== null && screen === 'retirement-details' ? retirementDetailsView({ ...turnedInput, chart: rdChart, cutLine: committedAnswer === null ? null : ownLinesOf(committedAnswer.draft) }) : null
  // The panel takes the page's one R13 caveat from Analysis, which owns it (`Analysis.tsx`'s `runs`).
  const runsPanel = ((): (() => ReactNode) | undefined => {
    if (runsInput === null || turnedInput === null) return undefined
    const onFuture = (f: AnalysisFuture): void => {
      // A rule chart no side offers any more left another chart in its place: the pick is that chart's.
      if (rdChart.startsWith('rule:') && rdView !== null && rdView.chart !== rdChart) setRdChart(rdView.chart)
      setAnalysisFuture(f)
    }
    const future = { future: runsMarket, onFuture }
    const agedFirstYear = answerAnchor.yearsSincePlanBuilt > 0 ? { aged: answerStart } : {}
    if (screen === 'comparisons') {
      const view = comparisonsView({ ...runsInput, chart: cmpChart, ...agedFirstYear })
      return () => <ComparisonsPanel view={view} onChart={setCmpChart} {...future} />
    }
    if (screen === 'retirement-details' && rdView !== null) {
      // A side's rule chart picked from the menu opens on the rough market where its rule never acts on the steady one
      // (council G, `ruleChartOpensRough`): on the pick alone, through the one shared future, so every tab's select and
      // caption name it; a Steady pick afterwards holds until the next pick from the menu.
      const onRdChart = (c: RetirementDetailsChart): void => {
        setRdChart(c)
        if (ruleChartOpensRough(runsInput, c)) setAnalysisFuture('rough')
      }
      return () => <RetirementDetailsPanel view={rdView} onChart={onRdChart} {...future} />
    }
    const view = savingsView({ ...turnedInput, chart: savChart, working: committedAnswer?.kind === 'date', ...agedFirstYear })
    return () => <SavingsPanel view={view} onChart={setSavChart} {...future} />
  })()

  // ── Tax → Tax Strategies (RC8): the folder tab, the held picks, the re-pick door, Comparison's and Details' picks ──
  const [taxTab, setTaxTab] = useState<TaxTab>('strategies')
  const [pickedGoal, setPickedGoal] = useState<RecommendationGoal | undefined>(undefined)
  const [pickedBracket, setPickedBracket] = useState<number | undefined>(undefined)
  const [repick, setRepick] = useState(false)
  const [taxFuture, setTaxFuture] = useState<TaxFuture>('steady')
  const [taxChart, setTaxChart] = useState<ComparisonChart>('assets')
  const [detailsTable, setDetailsTable] = useState<DetailsTable>('withdrawals')
  const [detailsPick, setDetailsPick] = useState<DetailsPick>('recommended')
  // Calibration (gap 6's U8): the shown chart and the chosen calendar year, held here so a page move keeps them.
  const [calChart, setCalChart] = useState<CalibrationChart>('brackets')
  const [calYear, setCalYear] = useState<number | null>(null)
  const onTaxScreen = screen === 'tax-strategies'
  // The picks shown: the page's own until Find writes them, else the plan's.
  const goalShown = pickedGoal ?? draft.chosenGoal
  const bracketShown = pickedBracket ?? draft.heirBracket ?? DEFAULT_HEIR_BRACKET
  // A solve that starts closes the re-pick door (its result brings the door back under the new Winner card).
  const solveKind = snapshot.solve.kind
  useEffect(() => {
    if (solveKind === 'pending') setRepick(false)
  }, [solveKind])
  const stratInput = useMemo(
    (): StrategiesInput | null =>
      onTaxScreen
        ? {
            snapshot,
            picked: { goal: goalShown, heirBracket: bracketShown },
            save: recSave?.view ?? { kind: 'none' },
            ...(recordCard !== undefined ? { record: recordCard } : {}),
            recordWaiting,
            readOnly,
            todayEpochDay,
            wallCalendarYear,
            repick,
            committedRows,
            ruleClause: strategiesRuleScope(snapshot.answer),
          }
        : null,
    [onTaxScreen, snapshot, goalShown, bracketShown, recSave?.view, recordCard, recordWaiting, readOnly, todayEpochDay, wallCalendarYear, repick, committedRows],
  )
  const strat = useMemo(() => (stratInput === null ? null : strategiesView(stratInput)), [stratInput])
  /** Find: the held picks written to the plan (only what moved, so an untouched default adds nothing), then the solve. */
  const onFind = useCallback(() => {
    const goal = pickedGoal ?? model.getSnapshot().draft.chosenGoal
    if (goal === undefined) return
    model.update((d) => {
      const next = d.chosenGoal === goal ? d : { ...d, chosenGoal: goal }
      // A touched picker is a choice, even of the starting figure: written, so the page stops calling it the tool's
      // starting figure (the review's C8). An untouched one writes nothing.
      return goal === 'leave-more' && pickedBracket !== undefined && pickedBracket !== d.heirBracket ? { ...next, heirBracket: pickedBracket } : next
    })
    setPickedGoal(undefined)
    setPickedBracket(undefined)
    void model.dispatchSolve()
  }, [model, pickedGoal, pickedBracket])
  const taxPayload = snapshot.solve.kind === 'committed' && snapshot.solve.payload.kind === 'recommended' ? snapshot.solve.payload : null
  // Comparison and Details run only beside an ACTIVE Winner card (`taxRunsGate`): never in the no-dollar register, never
  // on a payload the render guard refused.
  const taxGate = strat !== null ? taxRunsGate(strat, taxPayload) : null
  const taxRuns = onTaxScreen && (taxTab === 'comparison' || taxTab === 'details') && committedAnswer !== null && taxGate?.kind === 'run'
  const taxAnswer = useMemo(() => strategyAnswerOf(snapshot.answer), [snapshot.answer])
  const taxSnapshot = useMemo(() => (taxAnswer === snapshot.answer ? snapshot : { ...snapshot, answer: taxAnswer }), [snapshot, taxAnswer])
  const bundles = useMemo(
    () => (taxPayload !== null && committedAnswer !== null ? taxBundles(taxPayload, committedAnswer.draft, taxAnswer !== snapshot.answer) : null),
    [taxPayload, committedAnswer, taxAnswer, snapshot.answer],
  )
  // The rule stripped on both: Tax Strategies shows the solver's pick, ranked on the plan as entered (R23, KTD10).
  const taxWinnerRun = useSlotRun({ snapshot: taxSnapshot, shown: taxRuns && bundles !== null ? bundles.winner : NO_LEVERS, tag: 'tax-winner', balancesYear: balancesAsOf, keepRule: false })
  // …and once more with your plan's style kept, for the Winner card's two counts with it: on the answer itself, never the
  // search's own (`strategyAnswerOf`), so it is Probability's run of the same pick, read from there where a side shows it.
  const taxStyles = onTaxScreen && taxTab === 'strategies' && taxGate?.kind === 'run' && bundles !== null && committedAnswer?.tier === 'final'
  const taxStyled = useMemo(() => {
    const reading = taxStyles && committedAnswer !== null ? hostReadingFor(committedAnswer) : null
    return reading?.kind === 'retired' || reading?.kind === 'working' ? reading : null
  }, [taxStyles, committedAnswer])
  const taxStyledKey = taxStyled !== null && bundles !== null ? canonicalIdentityToken(bundles.winner) : null
  const taxStyledShares = taxStyledKey === null ? null : taxStyledKey === whatIf.shownKey ? whatIf.view : taxStyledKey === canonicalIdentityToken(rightBundle) ? right.view : undefined
  const taxStyledRun = useSlotRun({ snapshot, shown: taxStyledShares === undefined && bundles !== null ? bundles.winner : NO_LEVERS, tag: 'tax-winner-styled', balancesYear: balancesAsOf, keepRule: true })
  const stratShown = useMemo(
    () =>
      stratInput === null || taxStyled === null
        ? strat
        : strategiesView({ ...stratInput, styled: styledCounts(snapshot.answer, taxStyled, taxStyledShares === undefined ? taxStyledRun.view : taxStyledShares), ruleClause: strategiesRuleScope(snapshot.answer, true) }),
    [strat, stratInput, taxStyled, taxStyledShares, taxStyledRun.view, snapshot.answer],
  )
  const taxBaselineRun = useSlotRun({ snapshot: taxSnapshot, shown: taxRuns && bundles !== null && bundles.baseline !== 'plan' ? bundles.baseline : NO_LEVERS, tag: 'tax-baseline', balancesYear: balancesAsOf, keepRule: false })
  // THE PAGE WORDS of a figured page with no table (Social Security, Health Care, Stress Test, Calibration) where it has
  // no answer to read, never Cash Flows' table words: a failed answer points to Analysis's Try again; a plan missing facts (or with
  // nothing figured yet) prints the pinned answer words, which name what is missing; a run the plan withholds says why in
  // this page's words; an indeterminate answer (worked out, with no reading) prints the pinned words too (the ring's "Not
  // enough to count yet"), never "fills in once … worked out"; else the page's own waiting words (an answer is being
  // worked out). Where the pinned words name facts still owed, they come with each fact's door (`pinnedPageWords`), and
  // the page draws the facts in the words' place.
  const noAnswerWords = useCallback(
    (waiting: string): PageWords => {
      if (run.kind === 'answer-error') return { words: copy.pageWordsAnswerError }
      if (run.kind === 'withheld' && run.reason === 'band-missing') return { words: copy.pageWordsWithheldBand }
      if (run.kind === 'withheld' && run.reason === 'no-ledger') return { words: copy.pageWordsWithheldNoLedger }
      const indeterminate = snapshot.answer.kind === 'headline' && snapshot.answer.result.headline.outcomeState === 'indeterminate'
      if (run.kind === 'withheld' || indeterminate || snapshot.answer.kind === 'idle' || snapshot.answer.kind === 'inputs-incomplete') {
        return pinnedPageWords(snapshot, wallCalendarYear, readOnly)
      }
      return { words: waiting }
    },
    [run, snapshot, wallCalendarYear, readOnly],
  )
  // Calibration's second run (KTD9): the plan without its conversions, asked only while the tab shows and the committed
  // answer's plan holds a Roth plan; the plan's own rows are the table's (`planRows`, the steady future).
  const calRoth = committedAnswer?.draft.rothConversion
  const calOpen = onTaxScreen && taxTab === 'calibration' && committedAnswer !== null
  // Rows alone, on lanes of their own (never a what-if slot, whose many-futures run would hold the one engine worker for a
  // reading Calibration never shows; the register's Tier 4 *Calibration's run without conversions…*).
  const calWithoutRows = useBundleRows(
    snapshot.answer,
    snapshot.draft.seed,
    calOpen && calRoth !== undefined ? NO_ROTH : null,
    balancesAsOf,
    snapshot.refiguring,
    snapshot.draft.startCalendarYear,
  )
  // The tray holds a Roth change the plan doesn't: said on the page, never drawn (the plan's Scope Boundaries).
  const trayRoth = [...whatIf.own, ...whatIf.pending].some((l) => l.kind === 'roth')
  const calWaiting = !calOpen && onTaxScreen && taxTab === 'calibration' ? noAnswerWords(copy.calibrationWaiting) : null
  const calibration = calOpen ? (
    <CalibrationPanel
      view={calibrationView({
        chart: calChart,
        year: calYear,
        plan: planRows(run, results.steady, snapshot.refiguring),
        // The steady future's rows (the first entry; one entry of words where the bundle can't be run).
        without: calRoth !== undefined ? (calWithoutRows[0] ?? { kind: 'loading' }) : null,
        rothPlan: calRoth,
        enhancedSubsidies: committedAnswer.draft.enhancedSubsidies === true,
        timeAxis: display.timeAxis,
        trayRoth,
        answerKey: runKey,
        yieldSource: yieldSourceOf(committedAnswer.draft),
        mixMoves: liveMixPath(committedAnswer.draft) !== null,
        cutLine: cutLineOf(committedAnswer.draft),
        ownHsaDeposits: makesHsaDeposits(committedAnswer.draft),
        ruleClause: planRuleScope(committedAnswer),
      })}
      chart={calChart}
      onChart={setCalChart}
      onYear={setCalYear}
      estimate={yieldEstimateFlags(committedAnswer.draft, readOnly)}
      onOpenDoor={openLiveDoor}
    />
  ) : calWaiting !== null ? (
    // No committed answer to read (U11): a failed answer, a plan missing facts or nothing figured yet says so, as Health
    // Care's does, never "Working out your plan…" with nothing being worked out.
    <div className="flex flex-col gap-6" data-calibration="waiting">
      {calWaiting.missing !== undefined ? (
        <MissingFactsWords view={calWaiting.missing} onOpen={openLiveDoor} data-calibration-words="" />
      ) : (
        <p className="py-12 text-center text-body text-stone-900" data-calibration-words="">
          {calWaiting.words}
        </p>
      )}
    </div>
  ) : null
  const taxStateClause = committedAnswer !== null ? composeVerdictStateNote(stateTaxForRun(committedAnswer.draft), false, planCountsCare(committedAnswer.draft.longTermCareByPerson), spendsFromFirstStop(committedAnswer.draft)) : null
  // ── Tax → Tax Estimate (tax by year): the plan's own rows in the steady market, no run of its own ─────────────────
  const onTaxEstimate = screen === 'tax-estimate'
  const [estimateChart, setEstimateChart] = useState<TaxEstimateChart>('rate')
  const [estimateTab, setEstimateTab] = useState<TaxEstimateTab>('estimate')
  // One chosen year across the page's two tabs.
  const [estimateYear, setEstimateYear] = useState<number | null>(null)
  const taxPlan = ((): RunRows => {
    const rows = planRows(run, results.steady, snapshot.refiguring)
    return onTaxEstimate && inFuture ? raisedReady(rows, committedAnswer !== null && hasFixedIncome(committedAnswer.draft)) : rows
  })()
  const taxEstimate = !onTaxEstimate ? null : committedAnswer !== null && run.kind === 'run' ? (
    estimateTab === 'details' ? (
      <Form1040Panel
        view={form1040View({ year: estimateYear, plan: taxPlan, stateClause: taxStateClause, ruleClause: planRuleScope(committedAnswer), cutLine: committedAnswer === null ? null : cutLineOf(committedAnswer.draft) })}
        onYear={setEstimateYear}
        estimate={yieldEstimateFlags(committedAnswer.draft, readOnly)}
        onOpenDoor={openLiveDoor}
      />
    ) : (
    <TaxEstimatePanel
      view={taxEstimateView({
        chart: estimateChart,
        year: estimateYear,
        plan: taxPlan,
        timeAxis: display.timeAxis,
        stateClause: taxStateClause,
        ruleClause: planRuleScope(committedAnswer),
        ownHsaDeposits: makesHsaDeposits(committedAnswer.draft),
      })}
      onChart={setEstimateChart}
      onYear={setEstimateYear}
      estimate={yieldEstimateFlags(committedAnswer.draft, readOnly)}
      onOpenDoor={openLiveDoor}
    />
    )
  ) : (
    (() => {
      const words = noAnswerWords(copy.calibrationWaiting)
      return words.missing !== undefined ? (
        <MissingFactsWords view={words.missing} onOpen={openLiveDoor} data-tax-estimate-words="" />
      ) : (
        <p className="py-12 text-center text-body text-stone-900" data-tax-estimate-words="">
          {words.words}
        </p>
      )
    })()
  )
  const taxPanels = ((): { readonly summary: ReactNode; readonly comparison: ReactNode; readonly details: ReactNode } => {
    if (!onTaxScreen || strat === null) return { summary: null, comparison: null, details: null }
    const toStrategies = () => setTaxTab('strategies')
    const summary =
      taxTab === 'summary' ? (
        <SummaryPanel view={summaryView(snapshot, strategiesRuleScope(snapshot.answer), holdsSaved(strat))} onStrategies={toStrategies} />
      ) : null
    if (taxTab !== 'comparison' && taxTab !== 'details') return { summary, comparison: null, details: null }
    // Nothing to run year by year unless the Strategies tab shows an active Winner card: its own words instead.
    if (taxGate !== null && taxGate.kind === 'words') {
      const waiting = (
        <div className="flex flex-col gap-6" data-tax-runs="words">
          <div className="flex flex-col items-center gap-4 px-4 py-12 text-center">
            <p className="text-body text-stone-900">{taxGate.words}</p>
            {taxGate.toStrategies ? (
              <Button variant="secondary" size="sm" onClick={toStrategies}>
                {copy.taxStratToStrategies}
              </Button>
            ) : null}
          </div>
        </div>
      )
      return { summary, comparison: taxTab === 'comparison' ? waiting : null, details: taxTab === 'details' ? waiting : null }
    }
    const start = committedAnswer?.draft.startCalendarYear ?? snapshot.draft.startCalendarYear
    const stopLines = workingPickLines(snapshot)?.stop
    const winnerRows = slotRows(taxWinnerRun.view, taxFuture, start, snapshot.refiguring)
    const baselineRows = bundles?.baseline === 'plan' ? planRows(run, results[taxFuture], snapshot.refiguring) : slotRows(taxBaselineRun.view, taxFuture, start, snapshot.refiguring)
    const comparison =
      taxTab === 'comparison' ? (
        <ComparisonPanel
          view={comparisonView({ chart: taxChart, future: taxFuture, winner: winnerRows, baseline: baselineRows, stateClause: taxStateClause, timeAxis: display.timeAxis, ruleClause: strategiesRuleScope(snapshot.answer), stopLines, roughYears: roughWindowYears() })}
          chart={taxChart}
          onChart={setTaxChart}
          future={taxFuture}
          onFuture={setTaxFuture}
        />
      ) : null
    const details =
      taxTab === 'details' ? (
        <DetailsPanel
          view={detailsView({
            table: detailsTable,
            pick: detailsPick,
            future: taxFuture,
            rows: detailsPick === 'recommended' ? winnerRows : baselineRows,
            // Both runs are built from the committed answer's draft (`taxBundles`), so its entered accounts are the ones
            // the Medicare incomes read.
            estimate: committedAnswer !== null ? yieldEstimateFlags(committedAnswer.draft, readOnly) : [],
            ruleClause: strategiesRuleScope(snapshot.answer),
            stopLines,
          })}
          table={detailsTable}
          onTable={setDetailsTable}
          pick={detailsPick}
          onPick={setDetailsPick}
          future={taxFuture}
          onFuture={setTaxFuture}
          onOpenDoor={openLiveDoor}
        />
      ) : null
    return { summary, comparison, details }
  })()
  const taxKeep = strat?.winner?.keep
  const onTaxKeep =
    taxKeep !== undefined && snapshot.solve.kind === 'committed' && recSave !== undefined
      ? (() => {
          const ticket = { fingerprint: snapshot.solve.fingerprint, noDollarRegister: taxKeep.noDollarRegister }
          return () => recSave.onSave(ticket)
        })()
      : undefined

  // ── Retirement → Social Security (RC9): the strategies off the COMMITTED final answer's draft, each one that is not the
  // plan run once on its own slot (at most three: the plan's own ages need no run), the tab, chart, picks and tray held
  // here so a page move keeps them.
  const onClaims = screen === 'social-security'
  const [claimsTab, setClaimsTab] = useState<ClaimsTab>('comparison')
  const [claimsChart, setClaimsChart] = useState<ClaimsChart>('annual')
  const [claimsA, setClaimsA] = useState<StrategyId | undefined>(undefined)
  const [claimsB, setClaimsB] = useState<StrategyId | undefined>(undefined)
  const [claimsTray, setClaimsTray] = useState(false)
  const claimsAnswer = committedAnswer !== null && committedAnswer.tier === 'final' ? committedAnswer : null
  // The search over every starting age: made here once, so it goes on while he reads another page. Its pair, once found, is one
  // more choice, on a slot of its own.
  const agesSearch = useAgesSearch({ answer: claimsAnswer, snapshot, balancesYear: balancesAsOf, planClockYears: answerAnchor.yearsSincePlanBuilt, ...(agesPool !== undefined ? { newPool: agesPool } : {}) })
  // Its end is spoken wherever he is by then.
  const agesEnd = agesSearch.state.kind === 'done' ? copy.claimsSearchDoneSpoken : agesSearch.state.kind === 'failed' ? copy.claimsSearchFailed : null
  useEffect(() => {
    if (agesEnd !== null) announce(agesEnd)
  }, [agesEnd, announce])
  const claimsFound = agesSearch.state.kind === 'done' ? (agesSearch.state.result.found?.ages ?? null) : null
  const claimChoices = useMemo(() => (onClaims && claimsAnswer !== null ? claimStrategies(claimsAnswer.draft, claimsFound, wallCalendarYear) : null), [onClaims, claimsAnswer, claimsFound, wallCalendarYear])
  const claimOthers = claimChoices?.kind === 'choices' ? claimChoices.strategies.filter((st) => st.id !== 'plan' && st.id !== 'searched') : []
  const claimSearched = claimChoices?.kind === 'choices' ? claimChoices.strategies.find((st) => st.id === 'searched') : undefined
  // Every choice's many futures keep your plan's spending style, read both ways: Summary prints its odds with what the style
  // costs. Its rows, which the dollars and the order come from, never hold one (`copyBasesFor`), and no choice is ranked under it.
  const claimRun0 = useSlotRun({ snapshot, shown: claimOthers[0]?.bundle ?? NO_LEVERS, tag: 'claims-0', balancesYear: balancesAsOf, keepRule: true })
  const claimRun1 = useSlotRun({ snapshot, shown: claimOthers[1]?.bundle ?? NO_LEVERS, tag: 'claims-1', balancesYear: balancesAsOf, keepRule: true })
  const claimRun2 = useSlotRun({ snapshot, shown: claimOthers[2]?.bundle ?? NO_LEVERS, tag: 'claims-2', balancesYear: balancesAsOf, keepRule: true })
  const claimRun3 = useSlotRun({ snapshot, shown: claimSearched?.bundle ?? NO_LEVERS, tag: 'claims-3', balancesYear: balancesAsOf, keepRule: true })
  const claimsPage = useMemo((): SocialSecurityPage | null => {
    if (!onClaims) return null
    if (claimsAnswer === null || claimChoices === null) return { kind: 'words', ...noAnswerWords(copy.claimsWaiting) }
    const start = claimsAnswer.draft.startCalendarYear
    if (claimChoices.kind === 'none') return { kind: 'words', words: claimsAnswer.draft.socialSecurityCutPct !== undefined && (claimsAnswer.draft.people.some((p) => (p.pia ?? 0) > 0) || (claimsAnswer.draft.forOne?.record?.pia ?? 0) > 0) ? copy.claimsNoneCut : claimsAnswer.draft.forOne !== undefined ? copy.claimsNoneOne : copy.claimsNone }
    // A committed answer whose plan run is withheld (no dates, no run behind the date, no yearly ledger): page words.
    if (run.kind === 'withheld') return { kind: 'words', ...noAnswerWords(copy.claimsWaiting) }
    const planSteady = planRows(run, results.steady, snapshot.refiguring)
    const clock = answerAnchor.yearsSincePlanBuilt
    // Where the answer reads the plan's style, so do Summary's odds. Every other figure of the page is as entered, and each tab
    // says its own scope; with the style not read, R23's line speaks for the page (gap 9's U9).
    const reading = hostReadingFor(claimsAnswer)
    const styled = reading.kind === 'retired' || reading.kind === 'working' ? reading : null
    const styledRule = styled === null ? null : styleName(styled.style)
    const ruleClause = planRuleScope(claimsAnswer)
    if (claimChoices.kind === 'all-claimed') return { kind: 'settled', view: claimsSettledView(claimChoices.people, planSteady, taxStateClause, clock, ruleClause, claimsAnswer.draft.socialSecurityCutPct !== undefined, claimChoices.survivorLine) }
    const slotsOf = [...claimOthers.map((st, i) => ({ st, v: [claimRun0.view, claimRun1.view, claimRun2.view][i] ?? null })), ...(claimSearched !== undefined ? [{ st: claimSearched, v: claimRun3.view }] : [])]
    const rows: Partial<Record<StrategyId, ReturnType<typeof planRows>>> = { plan: planSteady }
    const plan = planReadingFor(snapshot.answer)
    // A reading from before the latest change (an older answer's run, or the answer being worked out again) is marked.
    const readings: Partial<Record<StrategyId, ReadingState>> = {
      plan:
        plan === null
          ? { kind: 'withheld', words: copy.claimsRunsError }
          : { kind: 'ready', reading: styled?.entered ?? plan, ...(styled !== null ? { styled: { kind: 'read', pair: styled } as const } : {}), updating: snapshot.refiguring },
    }
    slotsOf.forEach(({ st, v }) => {
      rows[st.id] = slotRows(v, 'steady', start, snapshot.refiguring)
      if (v === null) readings[st.id] = { kind: 'loading' }
      else if (v.kind === 'refused') readings[st.id] = { kind: 'withheld', words: refusalWords(v.refusal, start) }
      else if (v.kind === 'withheld') readings[st.id] = { kind: 'withheld', words: WITHHELD_WORDS[v.reason] }
      else if (v.kind === 'answer-error') readings[st.id] = { kind: 'withheld', words: copy.workbenchTableAnswerError }
      else if (v.many.kind === 'ready') {
        const half = styled === null ? null : styledHalfOf({ entered: v.many.value.whatIf, extras: v.many.value.extras, ruled: v.many.value.ruled })
        // A count held from an older answer, which held another style or none, never stands under this one's name.
        const ofStyle = half === null ? null : half.kind === 'read' ? half.pair.facts.style : half.style
        if (styled !== null && v.many.updating && ofStyle !== styled.style) readings[st.id] = { kind: 'loading' }
        else readings[st.id] = { kind: 'ready', reading: v.many.value.whatIf, ...(half !== null ? { styled: half } : {}), updating: v.many.updating || snapshot.refiguring }
      } else readings[st.id] = v.many.kind === 'error' ? { kind: 'withheld', words: copy.claimsRunsError } : { kind: 'loading' }
    })
    const track = run.kind === 'run' ? run.meta.track : 'full'
    const here = styledRule === null ? null : slots.claimsHereWithout(styledRule, track)
    const notes = {
      choices: claimChoices,
      stateClause: taxStateClause,
      planClockYears: clock,
      ruleClause: styledRule === null ? ruleClause : `${here} ${slots.claimsHereWhere(styledRule)}`,
      rule: planRuleName(claimsAnswer.draft),
      ...(styled !== null ? { styled } : {}),
    }
    const picked = claimPicks(claimChoices.strategies, claimsA, claimsB)
    const a = claimChoices.strategies.find((st) => st.id === picked.a)!
    const started = claimChoices.people.some((p) => p.claimed)
    return {
      kind: 'choices',
      comparison: claimsComparisonView({ chart: claimsChart, a: claimsA, b: claimsB, notes, rows, timeAxis: display.timeAxis }),
      summary: claimsSummaryView({ notes, rows, readings }),
      steps: claimsSteps(a, claimChoices.people, start, clock, claimsAnswer.draft),
      ages: run.kind === 'run' ? agesView({ draft: claimsAnswer.draft, state: agesSearch.state, meta: run.meta, planClockYears: clock, stateClause: taxStateClause, ruleClause: styledRule === null ? ruleClause : `${here} ${slots.claimsSearchWhyWithout(styledRule)}`, ruleAlone: here ?? planRuleScopeAlone(claimsAnswer), ruleReason: styledRule === null ? planRuleScopeReason(claimsAnswer) : slots.claimsSearchWhyWithout(styledRule), summaryStyle: styledRule, touch: coarsePointer() }) : { kind: 'none' },
      // The banner over a plan opened in a later year, or the longest notes: one still working, one who has started.
      tight: clock > 0 || (started && claimsAnswer.draft.people.some((p) => p.workStatus === 'working')),
      started,
    }
    // `claimOthers` and `claimSearched` are derived from `claimChoices`; the slot views are the runs' own.
  }, [onClaims, claimsAnswer, claimChoices, run, results.steady, snapshot.refiguring, snapshot.answer, taxStateClause, claimRun0.view, claimRun1.view, claimRun2.view, claimRun3.view, agesSearch.state, claimsChart, claimsA, claimsB, answerAnchor.yearsSincePlanBuilt, noAnswerWords, display.timeAxis])

  // ── Retirement → Health Care (RC10): the committed answer's readout (retired), its date's own futures (a date on the full
  // budget, the finish plan's step 6) or the steady market's rows (working, `healthCareView.ts` picks): the
  // table's, or while the answer reads the style the style's own lane (KTD6); the tray's open state held here so a page move
  // keeps it.
  const onHealth = screen === 'health-care'
  const [healthTrayOpen, setHealthTrayOpen] = useState(false)
  const healthPage = useMemo((): HealthCareView | null => {
    if (!onHealth) return null
    if (committedAnswer === null) return { kind: 'words', ...noAnswerWords(copy.healthWaiting) }
    // An indeterminate spine answer has no health readout (its distribution is the placeholder), so the page would say
    // the plan prices no premiums: the pinned words instead. A committed date answer whose run is withheld (no dates, no
    // run behind the date, no yearly ledger) has no rows to read: this page's words, never Cash Flows' table words (as
    // Social Security does).
    if (committedAnswer.kind === 'headline' && committedAnswer.result.headline.outcomeState === 'indeterminate') return { kind: 'words', ...noAnswerWords(copy.healthWaiting) }
    if (committedAnswer.kind === 'date' && run.kind === 'withheld') return { kind: 'words', ...noAnswerWords(copy.healthWaiting) }
    const dist = committedAnswer.kind === 'headline' ? committedAnswer.result.distribution : null
    return healthCareView({
      answer:
        dist !== null
          ? { kind: 'headline', draft: committedAnswer.draft, readout: dist.healthReadout, taxAware: dist.taxAware, depletionYears: dist.depletionYears }
          : { kind: 'date', draft: committedAnswer.draft, atDate: committedAnswer.kind === 'date' && committedAnswer.outcome.kind === 'dates' ? committedAnswer.outcome.atDate : undefined, provisional: committedAnswer.kind === 'date' && committedAnswer.tier === 'provisional' },
      // The lane's rows bring their own words (`RuleViewResult.words`): the current answer only picks lane or table.
      steady: hostReadingFor(committedAnswer).kind === 'working' ? laneRows(run, ruleResults.steady, snapshot.refiguring) : planRows(run, results.steady, snapshot.refiguring),
      todayEpochDay,
      sincePlanBuilt: answerAnchor.yearsSincePlanBuilt,
      refiguring: snapshot.refiguring,
      timeAxis: display.timeAxis,
      // The run's own draft: its entered accounts are the ones its marketplace and Medicare incomes read (KTD11).
      estimate: yieldEstimateFlags(committedAnswer.draft, readOnly),
      conversionCounter,
      ruleClause: planRuleScope(committedAnswer),
    })
  }, [onHealth, committedAnswer, run, results.steady, ruleResults.steady, snapshot.refiguring, todayEpochDay, answerAnchor.yearsSincePlanBuilt, noAnswerWords, display.timeAxis, readOnly, conversionCounter])
  // The tray's facts are the plan as it stands (the live draft, as the Profile cards print it): a door opens the fact's
  // Profile drawer over this page, so an edit's figures redraw here.
  const healthTray = useMemo(
    () =>
      onHealth && healthPage?.kind === 'charts'
        ? healthTrayView([...goalsView(typedDraft, readOnly).cards, ...expensesView(typedDraft).cards], railOffers(draft, undefined).aca, readOnly)
        : undefined,
    [onHealth, healthPage?.kind, draft, typedDraft, readOnly],
  )

  // ── Retirement → Stress Test (RC11): the bars off the COMMITTED final answer, each stress on its own slot; the tray's
  // open state held here so a page move keeps it.
  const onStress = screen === 'stress-test'
  // The plan it stresses: your plan, or one of the what-ifs Cash Flows offers. Held here, so a page move keeps it.
  const [stressPickState, setStressPick] = useState<CashFlowsPick>('plan')
  const stressPlans = { ...planSelect({ ...cfOffers, paired: null }, stressPickState), label: copy.stressPlanLabel }
  const stressBundle = bundleOfPick(stressPlans.value)
  const stressKeptOn = stressBundle.length > 0 ? canonicalIdentityToken(stressBundle) : null
  const stressOn = useMemo(() => (stressKeptOn === null ? undefined : { bundle: stressBundle, balancesYear: balancesAsOf }), [stressKeptOn, balancesAsOf])
  // A plan just moved to a later year: a what-if's levers have moved with it, and this page reads the answer's plan, which
  // follows. Until the moved plan's first answer, a what-if is not run (`answerBeforeMove`, as the tray's).
  const stressHeld = stressOn !== undefined && answerBeforeMove(snapshot)
  const stress = useStress({ snapshot, active: onStress && !stressHeld, ...(stressOn !== undefined ? { on: stressOn } : {}) })
  const [stressTrayOpen, setStressTrayOpen] = useState(false)
  const stressAnswer = committedAnswer !== null && committedAnswer.tier === 'final' ? committedAnswer : null
  // Health Care's two bars (long-term care's extras, A): off the committed final answer, as Stress Test's bars are.
  const careRun = useCareOdds({ snapshot, active: onHealth && run.kind !== 'withheld' })
  const careOdds = ((): CareOddsView | null => {
    if (!onHealth || stressAnswer === null || run.kind === 'withheld') return null
    const last = lastStopperOf(stressAnswer.draft)
    return careOddsView({
      plan: planReadingFor(stressAnswer),
      without: careRun,
      startCalendarYear: stressAnswer.draft.startCalendarYear,
      planClockYears: answerAnchor.yearsSincePlanBuilt,
      ...(last !== undefined ? { last } : {}),
      noDate: run.kind === 'run' && run.meta.route === 'no-date',
      enteredStop: enteredStopWords(run.kind === 'run' ? run.meta.enteredStop : null),
      rule: planRuleName(stressAnswer.draft),
      box: careStopsLiving(stressAnswer.draft),
      sale: careHomeSaleOf(stressAnswer.draft),
      forOne: stressAnswer.draft.people.length === 1,
      refiguring: snapshot.refiguring,
    })
  })()
  // Your plan's bars are read with its spending style wherever its answer is (`barsReadStyle`): the same reading. A what-if's
  // are read with its own, off its own run.
  const stressReading = onStress && stressAnswer !== null ? hostReadingFor(stressAnswer) : null
  const stressStyled = stressOn === undefined && (stressReading?.kind === 'retired' || stressReading?.kind === 'working') ? stressReading : null
  const stressPage = ((): StressPageView | null => {
    if (!onStress) return null
    if (stressAnswer === null || stressHeld || (stressOn === undefined && stress.offers === null)) return { kind: 'words', ...noAnswerWords(copy.stressWaiting) }
    // A committed answer whose plan run is withheld (no yearly ledger, no run behind the date): every stress slot would
    // be withheld too and word it as "couldn't run on the same futures": this page's words say the real reason (as Social
    // Security does).
    if (run.kind === 'withheld') return { kind: 'words', ...noAnswerWords(copy.stressWaiting) }
    if (stressOn !== undefined) {
      const words = whatIfWords(stress.subject, stress.unstressed, stressAnswer.draft.startCalendarYear)
      if (words !== null) return words
    }
    if (stress.offers === null || stress.subject.kind !== 'run') return { kind: 'words', ...noAnswerWords(copy.stressWaiting) }
    const lastStopper = lastStopperOf(stress.subject.draft)
    const stressRule = planRuleName(stress.subject.draft)
    const styled = stressOn === undefined ? stressStyled : styledWhatIf(stress.unstressed, stress.subject.draft, priceBaseOf(stressOn.bundle))
    // A what-if's bars take your plan's headline year, where the answer reads the style; else the table's own.
    const planDate = stressOn !== undefined && stressReading?.kind === 'working' ? stressReading : null
    return stressView({
      ...(styled !== null ? { styled } : {}),
      forOne: stressAnswer.draft.people.length === 1,
      startCalendarYear: stressAnswer.draft.startCalendarYear,
      ...(lastStopper !== undefined ? { last: lastStopper } : {}),
      plan: stressOn === undefined ? planReadingFor(stressAnswer) : unstressedReading(stress.unstressed),
      planClockYears: answerAnchor.yearsSincePlanBuilt,
      offers: stress.offers,
      committed: stress.committed,
      bars: stress.bars,
      stateClause: stressOn === undefined ? taxStateClause : composeVerdictStateNote(stateTaxForRun(stress.subject.draft), false, planCountsCare(stress.subject.draft.longTermCareByPerson), spendsFromFirstStop(stress.subject.draft)),
      refiguring: snapshot.refiguring,
      // The answer found no date: the plan's reading is the window's last year (`buildTableBase`'s `no-date` route).
      noDate: planDate !== null ? !planDate.stop.found : run.kind === 'run' && run.meta.route === 'no-date',
      ...(planDate?.state === 'none-with' ? { noDateWith: styleName(planDate.style) } : {}),
      // Why that year, where the plan's spending style puts the answer's own date elsewhere: off the same run.
      enteredStop: planDate === null && run.kind === 'run' ? (run.meta.enteredStop ?? null) : null,
      rule: stressRule,
      ...(stressOn === undefined
        ? { ruleClause: stressRuleScope(stressAnswer) }
        : {
            ruleClause: stressRule === null ? null : slots.stressRuleScopeWhatIf(stressRule),
            whatIf: { setsStop: stressOn.bundle.some((l) => l.kind === 'stop-year'), loading: stress.unstressed?.kind !== 'ready' || stress.unstressed.updating },
          }),
    })
  })()
  // Higher taxes' line reads the plan's own first-year tax off the answer's year-by-year rows (`firstYearTaxOf`), the
  // table's steady run the shell already asks on every final answer: only this answer's rows (never ones held from an
  // older answer while the new one is figured), and until they land the line keeps its worked example.
  const stressBases = ((): StressBases | undefined => {
    if (!onStress || stress.bases === null || stress.facts === null) return undefined
    // The rows are your plan's, so a what-if's line keeps the worked example.
    if (stressOn !== undefined) return stress.bases
    // They stop at the date without the style. Where only one of the two dates is this year, the first year is a working one
    // on one side alone, so its tax is not the bars' first year's.
    if (stressStyled?.kind === 'working' && run.kind === 'run' && (stressStyled.stop.offsetYears === 0) !== (run.meta.stopYear === run.meta.startCalendarYear)) return stress.bases
    const steady = planRows(run, results.steady, snapshot.refiguring)
    const own = steady.kind === 'ready' && !steady.updating ? firstYearTaxOf(steady.rows, steady.meta.startCalendarYear, stress.facts, steady.meta.track === 'floor') : null
    return own === null ? stress.bases : { ...stress.bases, firstYearTax: own }
  })()
  const stressTray = onStress && stressPage?.kind === 'bars' && stress.offers !== null ? stressTrayView(stress.pending, stress.committed, stress.offers, stress.facts ?? undefined, stressBases, stressStyled !== null || run.kind !== 'run' || run.meta.enteredStop === undefined, stressOn !== undefined) : undefined

  // ── Investment (RC12): the live draft's facts; the what-if open on Analysis is the left side's shown bundle, named as its
  // picker names it. The tab, the picker and the picked bucket are held here so a page move keeps them.
  const [assetTab, setAssetTab] = useState<AssetTab>('summary')
  const [assetScope, setAssetScope] = useState<MixScope>('all')
  const [taxPick, setTaxPick] = useState<TaxBucketId | null>(null)
  const assetPage = useMemo(
    () => (screen === 'asset-allocation' ? assetAllocationView({ draft, scope: assetScope, whatIf: { name: leftName, levers: whatIf.shown } }) : null),
    [screen, draft, assetScope, leftName, whatIf.shown],
  )
  // The cash build's before and after: asked only while this page is open, off the answer on screen.
  const cashBefore = useCashBefore(model, snapshot, screen === 'asset-allocation')
  const taxAllocPage = useMemo(
    () => (screen === 'tax-allocation' ? taxAllocationView(draft, taxPick, agedBalancesYear) : null),
    [screen, draft, taxPick, agedBalancesYear],
  )
  // Single Stocks: the limit is the page's own state, never saved; held here so a page move keeps it.
  const [stockLimit, setStockLimit] = useState<number>(STOCK_LIMIT.start)
  const singleStocksPage = useMemo(
    () => (screen === 'single-stocks' ? singleStocksView(draft, stockLimit, agedBalancesYear) : null),
    [screen, draft, stockLimit, agedBalancesYear],
  )
  // Allocation Path (the shifting mix build): the live draft's mix, year by year.
  const pathPage = useMemo(() => (screen === 'allocation-path' ? allocationPathView(draft, display.timeAxis) : null), [screen, draft, display.timeAxis])
  // Investment → Holdings: one table of every holding, from the live draft.
  const holdingsPage = useMemo(() => (screen === 'holdings' ? holdingsView(draft, agedBalancesYear) : null), [screen, draft, agedBalancesYear])

  // ── Dashboard → Balance Sheet (RC16): the live draft's entered balances by kind; the folder tab and the DETAILS
  // breakdown's open state held here, so a page move keeps them.
  const [balanceTab, setBalanceTab] = useState<BalanceTab>('current')
  const [balanceDetailsOpen, setBalanceDetailsOpen] = useState(false)
  const balancePage = useMemo(
    () => (screen === 'balance-sheet' ? balanceSheetView(draft, agedBalancesYear, readOnly) : null),
    [screen, draft, agedBalancesYear, readOnly],
  )
  // Dashboard → Cash Cushion: the target in months is the page's own state, never saved; held here so a page move keeps it.
  // ── Estate → Flowchart: your plan's own rows (never a what-if's), and the LIVE plan's heirs, which no run reads ──
  const [estateMarket, setEstateMarket] = useState<TableView>('steady')
  const estatePage = useMemo(
    () =>
      screen === 'estate-flowchart'
        ? estateView({
            // With no answer the rows are never ready, so the draft beside them is not read.
            rows: planRows(run, cfAnswer === null ? undefined : results[estateMarket], snapshot.refiguring),
            market: estateMarket,
            draft: cfAnswer?.draft ?? draft,
            heirs: draft.heirs ?? [],
            roughYears: roughWindowYears(),
            wallCalendarYear,
            readOnly,
            cutLine: cfAnswer === null ? null : ownLinesOf(cfAnswer.draft),
            ruleClause: planRuleScopeAlone(snapshot.answer),
          })
        : null,
    [screen, run, results, estateMarket, snapshot.refiguring, snapshot.answer, cfAnswer, draft, wallCalendarYear, readOnly],
  )
  const [cushionMonths, setCushionMonths] = useState<number>(CUSHION_MONTHS.start)
  const cushionPage = useMemo(
    () => (screen === 'cash-cushion' ? cashCushionView(draft, cushionMonths, wallCalendarYear, agedBalancesYear) : null),
    [screen, draft, cushionMonths, wallCalendarYear, agedBalancesYear],
  )

  // Dashboard → Past Spending: how far back its months go is the page's own state, never saved; held here so a page move
  // keeps it. A month's drawer writes with `model.update` alone: no run reads one.
  const [pastYearsBack, setPastYearsBack] = useState(0)
  const pastPage = useMemo(() => (screen === 'past-spending' ? pastSpendingView(typedDraft, todayEpochDay, pastYearsBack) : null), [screen, typedDraft, todayEpochDay, pastYearsBack])

  // ── The StaleBanner (RC4): the old answer page's staleness note, aged-balances line and standing line ──────────────
  // Every page that prints figures run from the saved balances and pay carries the lines that say those figures may read
  // better than they are (the stale pay check, the aged balances, the staleness note): Social Security and Stress Test
  // (their odds), Tax Strategies (its solve, which a reader acts on: Keep, Try it, Apply) and Health Care (its lifetime
  // costs) too (milestone 2's review, round 3: an aged plan's Find printed its strategies with no aged line there).
  const figured =
    screen === 'snapshot' ||
    screen === 'probability' ||
    screen === 'confidence' ||
    screen === 'comparisons' ||
    screen === 'analysis-savings' ||
    screen === 'retirement-details' ||
    screen === 'cash-flows' ||
    screen === 'social-security' ||
    screen === 'stress-test' ||
    screen === 'tax-strategies' ||
    screen === 'tax-estimate' ||
    screen === 'estate-flowchart' ||
    screen === 'health-care'
  // Net Worth prints the invested accounts' total (RC13a), so it carries the caveat in its frame, as the Investment pages do;
  // Blueprint too (RC15: its Net Worth headline, and the work-optional date on its Goals timeline).
  const figuredPage =
    figured ||
    screen === 'balance-sheet' ||
    screen === 'cash-cushion' ||
    screen === 'asset-allocation' ||
    screen === 'single-stocks' ||
    screen === 'tax-allocation' ||
    screen === 'allocation-path' ||
    screen === 'holdings' ||
    screen === 'profile-net-worth' ||
    screen === 'profile-blueprint' ||
    screen === 'summary'
  // A Profile drawer is open: the shell's Back ask is asked inside it (`ProfileDrawer.tsx`), never on the page beneath.
  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false)
  // Cash Flows too, aged line and door included: its row-one line (`workbenchAged`) names the build year and claims nothing
  // about the balances, so the two lines say two causes (round 3 of the milestone-1 review).
  // Blueprint too, drawn only while its tab prints the answer's own sentence (its Goals timeline's date: the review's E3;
  // `ProfilePages`'s `answerBanner`).
  // The what-if rules line reads the COMMITTED answer's draft, the run the page's figures come from (insight 088), and
  // only where the subsidy rules can touch the plan (`marketplaceDiscountApplies`, the tray row's own gate). Its door opens current
  // law beside the plan on Probability, where the tab can write (`tryCurrentLaw`, below).
  const rulesWhatIf =
    committedAnswer !== null && committedAnswer.draft.enhancedSubsidies === true && marketplaceDiscountApplies(committedAnswer.draft)
  /** The what-if rules line's door (the register's *The rules line's pre-walk found five things…* (a)): Probability's
   *  comparison with current law already on the left, a fresh what-if of its own, and your plan on the right, its run
   *  asked at once, so the comparison the line names lands with no pick and no Refresh (it used to land on the tray's
   *  subsidy row with the plan's own rules on both sides, Apply shut, four steps unsaid). It lands on the page's two sides,
   *  never the tray's row: the door's Caddie walk (b9-cloud-30) found the row's frame held no answer and named neither
   *  side, and on a phone the tray's sheet covered the answer. The tray stays as it was; its subsidy row holds current
   *  law for Apply. Pressed again with current law still there, untouched, it only lands. Current law is a new what-if, so
   *  it replaces the left side's working one: over unkept work it asks first, as the left picker does (`onPick`), in the
   *  door's own words and on the page the door was pressed on, so "Stay here" moves nothing. */
  const tryCurrentLaw = () => {
    const lever = acaCommit(true, false)
    if (lever === null) return
    const bundle = [lever]
    const token = canonicalIdentityToken(bundle)
    if (whatIf.source.kind === 'new' && canonicalIdentityToken(whatIf.own) === token && canonicalIdentityToken(whatIf.pending) === token) {
      setRightPick('plan')
      landOnProbability()
      return
    }
    const go = () => {
      setPageAsk(null)
      whatIf.openNew(bundle)
      setRightPick('plan')
      if (trayAwaiting.size > 0) setTrayAwaiting(new Map())
      landOnProbability()
    }
    if (whatIf.held || trayAwaiting.size > 0 || keepBoxHeld) {
      setPageAsk({ lines: [copy.staleRulesWhatIfDoorAsk], goLabel: copy.staleRulesWhatIfDoorGo, onGo: go, onStay: () => setPageAsk(null) })
      return
    }
    go()
  }
  /** Social Security's "Try these ages": the ages the search found, as a new what-if in the Action items tray, its claim rows
   *  shown. He applies it there; the page never writes. Over unkept work it asks first, as {@link tryCurrentLaw} does. */
  const tryAges = (bundle: readonly WhatIfLeverV6[]) => {
    const go = () => {
      setPageAsk(null)
      whatIf.openNew(bundle)
      setRightPick('plan')
      if (trayAwaiting.size > 0) setTrayAwaiting(new Map())
      tryLever('claim-age')
    }
    const token = canonicalIdentityToken(bundle)
    if (whatIf.source.kind === 'new' && canonicalIdentityToken(whatIf.own) === token && canonicalIdentityToken(whatIf.pending) === token) {
      setRightPick('plan')
      tryLever('claim-age')
      return
    }
    if (whatIf.held || trayAwaiting.size > 0 || keepBoxHeld) {
      setPageAsk({ lines: [copy.claimsSearchTryAsk], goLabel: copy.claimsSearchTry, onGo: go, onStay: () => setPageAsk(null) })
      return
    }
    go()
  }
  const staleLines = useMemo(
    () =>
      figured || screen === 'profile-blueprint' || screen === 'summary'
        ? [
            ...composeStaleLines(notes, !readOnly, rulesWhatIf ? { door: !readOnly } : undefined, committedAnswer?.draft, todayEpochDay),
            ...(screen === 'snapshot' && committedAnswer !== null ? cashLine(committedAnswer.draft) : []),
          ]
        : [],
    [figured, screen, notes, readOnly, rulesWhatIf, committedAnswer, todayEpochDay],
  )

  // ── Summary: the one page he can print. Your plan's own rows and answer, and nothing a what-if holds ──
  const summaryYears = planRows(run, results.steady, snapshot.refiguring)
  const summaryReady = screen === 'summary' ? summaryGate(snapshot, summaryYears, wallCalendarYear, readOnly) : null
  const summaryPage =
    summaryReady?.ready === true
      ? summaryPageView({
          snapshot,
          typed: typedDraft,
          wallCalendarYear,
          todayEpochDay,
          agedBalancesYear,
          ...(balancesYear !== undefined ? { balancesYear } : {}),
          staleLines,
          years: summaryYears,
          steady,
          committedRows,
          roughYears: roughWindowYears(),
          ...(startRateNow !== undefined ? { startRateNow } : {}),
          ...(oneTimeNow !== undefined ? { oneTimeNow } : {}),
        })
      : null

  // ── Settings (RC18): its folder tab held here, so a page move keeps it ──
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('methodology')
  const settingsPage = useMemo(
    // The tray's doors read the tray's own draft, the committed reading's (`offers` above), or none before one.
    // The plan's own first-year share, the Living drawer's figure, for the spending style's typed-start line (b9-100).
    () =>
      screen === 'settings'
        ? settingsView({ draft, tab: settingsTab, readOnly, anchor, trayDraft: committedAnswer?.draft ?? null, committedRows, ...(startRateNow !== undefined ? { startRateNow } : {}), ...(oneTimeNow !== undefined ? { oneTimeNow } : {}) })
        : null,
    [screen, draft, settingsTab, readOnly, anchor, committedAnswer, committedRows, startRateNow, oneTimeNow],
  )
  /** A row's door: its drawer over Settings, the tray at the lever's row on Probability, or Tax Strategies. */
  const onSettingsDoor = (door: SettingsDoor) => {
    if (door.kind === 'drawer') openDrawer(door.target, null)
    else if (door.kind === 'tray') tryLever(door.lever)
    else {
      // The heirs' bracket is set on Tax Strategies' Strategies tab, and where a Winner card shows, its picker sits
      // behind "Aim at a different goal": the door opens both, so it lands on the control it names. A goal picked there and never
      // found is let go, so the picker opens on the plan's own goal, the one the door's row reads (milestone 3's review,
      // round 3: a held "Pay less tax" drew no bracket control).
      setPickedGoal(undefined)
      setPickedBracket(undefined)
      setTaxTab('strategies')
      if (taxPayload !== null) setRepick(true)
      onNavigate(routeOfScreen('tax-strategies'))
    }
  }

  // The Invested accounts card's door: Profile → Net Worth, where the accounts are (RC13b; the facts page is gone).
  const snapshotDoors: SnapshotDoors = { analysis: doorTo('probability'), cashFlows: doorTo('cash-flows'), facts: doorTo('profile-net-worth'), summary: doorTo('summary') }
  const strategiesDoor = doorTo('tax-strategies')
  const recView = snap?.rec.view
  const solve = snapshot.solve
  const onKeep =
    recView?.kind === 'recommended' && recView.keep !== undefined && solve.kind === 'committed' && recSave !== undefined
      ? (() => {
          const ticket = { fingerprint: solve.fingerprint, noDollarRegister: recView.keep.noDollarRegister }
          return () => recSave.onSave(ticket)
        })()
      : undefined
  // Try it in the plan: the Analysis page with the recommendation on the left side (the tray's Apply, RC4b, writes it).
  const onTry = () => {
    whatIf.setMode('recommendation')
    // One thing per side: the right leaves the recommendation the left now shows (the left picker's own rule, `onPick`).
    if (rightPick === 'recommended') setRightPick('plan')
    landedOnProbability.current = true
    snapshotDoors.analysis!.onOpen()
  }
  // A keep that lands while Snapshot or Tax Strategies shows speaks once through the shell's one live region (the durability event,
  // `RecommendationSaveProp.landed`), and is acknowledged so it never repeats later.
  const landed = (screen === 'snapshot' || screen === 'tax-strategies') && recSave?.landed === true
  const onAnnounced = recSave?.onAnnounced
  useEffect(() => {
    if (!landed) return
    announcer.announce(copy.recommendSaveSavedBadge)
    onAnnounced?.()
  }, [landed, onAnnounced, announcer])

  const anySheetOpen = displayOpen
  // The committed answer's tier and the store's refiguring flag, stamped on the shell's `main.result` below: the harnesses'
  // signal that an edit's answer has landed (`SETTLED_RESULT`).
  const answerTier = snapshot.answer.kind === 'headline' || snapshot.answer.kind === 'date' ? snapshot.answer.tier : undefined
  // The top bar keeps the one left's own name; the pages under it say “you”.
  const names = (draft.forOne !== undefined ? [draft.forOne.leftName ?? ''] : draft.people.map((p) => (p.name ?? '').trim())).filter((n) => n !== '')

  // A leave's Go makes its words true before the leave moves: the Display drawer closes (`workbenchLeaveAsk`,
  // `shellCeremonyOpenEntry`); a Profile drawer's unsaved changes go with it (its own words, asked inside it).
  const shownAsk: ShellLeaveAsk | undefined =
    leaveAsk !== undefined
      ? {
          ...leaveAsk,
          onGo: () => {
            setDisplayOpen(false)
            leaveAsk.onGo()
          },
        }
      : (pageAsk ?? undefined)
  // A Profile drawer is modal: while one is open (the page's or an outside door's) the ask is asked inside it, never here.
  const drawerShows = profileDrawerOpen || drawers.isOpen
  // The plan list drawer is modal too: Keep's ask from inside it rides the layer above it.
  const leave =
    shownAsk !== undefined && !drawerShows ? (
      <LeaveAsk key={shownAsk.lines.join(' ')} ask={shownAsk} overSheet={anySheetOpen || planListOpen} fallback={() => headingRef.current} />
    ) : null

  // ── The plan list drawer's view and its writes (RC5) ──
  const writes = listWrites(save.kind, readOnly)
  const planList =
    screen === 'probability'
      ? planListView({
          writes,
          recommendation: whatIf.mode === 'recommendation',
          source: whatIf.source,
          own: whatIf.own,
          pending: whatIf.pending,
          kept: typedDraft.keptWhatIfs ?? [],
          runnable: kept,
          forOne: draft.forOne !== undefined,
          recommendedOffered: rightRec !== null,
          ...(whatIf.mode === 'own' && whatIf.source.kind === 'kept' ? { leftKept: whatIf.source.id } : {}),
          ...(rightKept !== undefined ? { rightKept: rightKept.id } : {}),
        })
      : null
  const writeKept = async (edit: KeptEdit, keep?: string): Promise<KeptWriteOutcome | null> => {
    if (onWriteKept === undefined) return null
    const outcome = await onWriteKept(edit, keep)
    setPlanListSaid(outcomeWords(outcome))
    return outcome
  }
  /** A landed write closes only the box it was sent from, still holding what it wrote: a box opened (or typed on) while
   *  the write was in flight stays. */
  const closeSentBox = (sent: NameBox) =>
    setNameBox((cur) =>
      cur !== null && cur.kind === sent.kind && cur.text === sent.text && (cur.kind !== 'rename' || (sent.kind === 'rename' && cur.id === sent.id)) ? null : cur,
    )
  const confirmName = (box: NameBox) => {
    if (box.kind === 'rename') {
      void writeKept(renameEdit(box.id, box.text)).then((o) => {
        if (o !== null && o.kind !== 'refused') closeSentBox(box)
      })
      return
    }
    // Keep writes only what the list offers now, and only over the kept what-if the box was opened for: a box whose
    // target is no longer the one Keep would replace writes nothing.
    const keep = planList?.keep
    if (keep?.kind !== 'open' || box.replaces !== keep.replaces?.id) {
      setPlanListSaid(copy.planListRefused)
      return
    }
    const levers = whatIf.own
    const id = box.replaces ?? freshStableId(idsInUse(typedDraft))
    const name = box.text.trim()
    const keepNow = () =>
      void writeKept(keepEdit(id, name, levers, box.replaces !== undefined, draft.forOne !== undefined), id).then((o) => {
        if (o === null || o.kind === 'refused' || o.kind === 'ceremony') return
        whatIf.markKept(id)
        closeSentBox(box)
        if (o.kind !== 'failed') {
          const words = slots.planListKept(name)
          setPlanListSaid(words)
          announcer.announce(words)
        }
      })
    // With no saved plan yet, Keep opens the save steps and the shell unmounts for them: over an entry not yet added or a
    // deposit change still waiting for the employer's figure (neither is in the what-if being kept), ask first, as the
    // lock menu's own save does (insight 112: every way out holds). Never the "haven’t kept" words: this what-if is kept.
    const buffers = unsavedBuffersHeld() > 0
    const awaiting = trayAwaiting.size > 0
    if (writes.kind === 'open' && writes.ceremony && (buffers || awaiting)) {
      setPageAsk({
        lines: [...(buffers ? [copy.shellCeremonyOpenEntry] : []), ...(awaiting ? [copy.shellKeepDropsWaiting] : [])],
        goLabel: copy.shellCeremonyGo,
        onGo: () => {
          setPageAsk(null)
          keepNow()
        },
        onStay: () => setPageAsk(null),
      })
      return
    }
    keepNow()
  }
  const planListDrawer =
    planList !== null ? (
      <PlanListDrawer
        open={planListOpen}
        onOpenChange={setPlanListOpen}
        view={planList}
        box={writes.kind === 'open' ? nameBox : null}
        onBox={setNameBox}
        validate={(text, exceptId) => nameError(text, typedDraft.keptWhatIfs ?? [], exceptId)}
        onOpenLeft={(id) => {
          setPlanListOpen(false)
          onPick(`kept:${id}`)
        }}
        onConfirm={confirmName}
        onCopy={(id) => void writeKept(copyEdit(id))}
        onDelete={(id) => void writeKept(deleteEdit(id))}
        onOrder={(ids, movedId) => {
          const name = (typedDraft.keptWhatIfs ?? []).find((k) => k.id === movedId)?.name
          void writeKept(orderEdit(ids)).then((o) => {
            if (o !== null && o.kind !== 'refused' && name !== undefined) announcer.announce(slots.planListMoved(name, ids.indexOf(movedId) + 1))
          })
        }}
        said={planListSaid}
      />
    ) : null
  const staleBannerFor = (inPanel: boolean) => (
    <StaleBannerStack
      lines={staleLines}
      // The pay check's standing line (W stale, typed below, the left over moved) opens the working-years
      // drawer over this page (plan 4.0's disclosure map): both its seats' questions live there.
      onOpenSeat={() => openDrawer({ kind: 'working-cost' }, null)}
      {...(!readOnly ? { onReconfirm: openBalances } : {})}
      {...(!readOnly ? { onTryRules: tryCurrentLaw } : {})}
      onCashBefore={doorTo('asset-allocation').onOpen}
      inPanel={inPanel}
    />
  )
  const staleBanner = staleBannerFor(false)

  return (
    <>
      <TopBar
        names={names}
        modules={modules}
        route={route}
        onNavigate={onNavigate}
        onHome={onHome}
        lock={lock}
        onLockAction={onLockAction}
        // Settings on every tab: a read-only tab reads it with no door (RC18).
        onGear={() => {
          const to = routeOfScreen('settings')
          if (!routeEquals(to, route)) onNavigate(to)
        }}
      />
      <SubNav
        label={copy.shellPagesLabel}
        items={module.pages.map((p) => ({ id: p.id, label: p.label, href: routeHash(p.route) }))}
        activeId={route.page}
        onSelect={(id) => {
          const page = module.pages.find((p) => p.id === id)
          if (page !== undefined && !routeEquals(page.route, route)) onNavigate(page.route)
        }}
        className={screen === 'settings' || screen === 'summary' ? 'hidden' : 'hidden wide:block'}
      />
      <main
        className={figuredPage ? 'result flex flex-1 flex-col bg-bg pb-10' : 'result flex flex-1 flex-col pb-10'}
        data-shell-screen={screen}
        data-answer-tier={answerTier}
        data-answer-refiguring={snapshot.refiguring ? true : undefined}
      >
        <div ref={announcer.ref} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
        {/* A failed save speaks on insertion (the save slot's alert arm); its sentence is also first in the lock menu. */}
        {lock.alert ? (
          <p className="sr-only" role="alert">
            {lock.sentence}
          </p>
        ) : null}
        {/* One line for every page that stays, never on each page's own: a new page needs only its row in `DOLLARS_ON`. */}
        {futureDollars && DOLLARS_ON[screen] === 'stays' ? (
          <p className="rc-root mx-auto w-full max-w-[90rem] px-4 pt-2 text-label text-stone-600 wide:px-10" data-stays-today="">
            {copy.displayStaysToday}{' '}
            <button type="button" onClick={openDisplay} className="cursor-pointer rounded-control underline underline-offset-2 hover:text-stone-900">
              {copy.displayStaysDoor}
            </button>
          </p>
        ) : null}
        {snap !== null ? (
          <>
            {leave}
            {staleBanner}
            <Snapshot
              view={snap}
              headingRef={headingRef}
              doors={snapshotDoors}
              onDisplay={openDisplay}
              strategies={strategiesDoor}
              onTry={onTry}
              {...(onKeep !== undefined ? { onKeep } : {})}
              {...(!readOnly ? { onReconfirm: openBalances } : {})}
              onOpenFact={openLiveDoor}
            />
          </>
        ) : prob !== null ? (
          <>
            {leave}
            {staleBanner}
            <Analysis
              view={prob}
              onOpenFact={openLiveDoor}
              headingRef={headingRef}
              tab={analysisTab ?? 'probability'}
              onTab={(tab) => {
                const to = routeOfScreen(tab)
                if (!routeEquals(to, route)) onNavigate(to)
              }}
              {...(conf !== null ? { confidence: conf } : {})}
              {...(!readOnly ? { onReconfirm: openBalances } : {})}
              onPick={onPick}
              onPickCompared={onPickCompared}
              onOpenPlanList={() => {
                setPlanListSaid(null)
                setPlanListOpen(true)
              }}
              onChart={setChart}
              onDisplay={openDisplay}
              futureDollars={inFuture}
              strategies={strategiesDoor}
              handle={{ label: copy.trayHandle, open: trayOpen, onOpenChange: setTrayOpen, controls: trayId }}
              {...(tray !== undefined ? { tray } : {})}
              {...(runsPanel !== undefined ? { runs: runsPanel } : {})}
            />
            {planListDrawer}
          </>
        ) : taxEstimate !== null ? (
          <>
            {leave}
            {staleBanner}
            <TaxEstimate headingRef={headingRef} tab={estimateTab} onTab={setEstimateTab} onDisplay={openDisplay} futureDollars={inFuture}>
              {taxEstimate}
            </TaxEstimate>
          </>
        ) : strat !== null ? (
          <>
            {leave}
            {staleBanner}
            <TaxStrategies
              headingRef={headingRef}
              strategies={stratShown ?? strat}
              tab={taxTab}
              onTab={setTaxTab}
              summary={taxPanels.summary}
              calibration={calibration}
              comparison={taxPanels.comparison}
              details={taxPanels.details}
              onPickGoal={setPickedGoal}
              onBracket={setPickedBracket}
              onFind={onFind}
              onRepick={() => setRepick(true)}
              onDisplay={openDisplay}
              {...(onTaxKeep !== undefined ? { onKeep: onTaxKeep } : {})}
              onTry={onTry}
              announce={announce}
              onOpenFact={openLiveDoor}
            />
          </>
        ) : claimsPage !== null ? (
          <>
            {leave}
            {staleBanner}
            <SocialSecurity
              headingRef={headingRef}
              page={claimsPage}
              cutLine={claimsAnswer === null ? null : cutLineOf(claimsAnswer.draft)}
              tab={claimsTab}
              onTab={setClaimsTab}
              chart={claimsChart}
              onChart={setClaimsChart}
              onPickA={setClaimsA}
              onPickB={setClaimsB}
              onSearchDoor={() => {
                setClaimsTab('ages')
                if (claimsPage.kind === 'choices' && claimsPage.ages.kind === 'offer' && agesSearch.state.kind === 'idle') agesSearch.start()
              }}
              onSearch={agesSearch.start}
              onSearchCancel={agesSearch.cancel}
              {...(claimSearched !== undefined && !answerBeforeMove(snapshot) ? { onTryAges: () => tryAges(claimSearched.bundle) } : {})}
              trayOpen={claimsTray}
              onTrayOpen={setClaimsTray}
              onDisplay={openDisplay}
              onOpenFact={openLiveDoor}
            />
          </>
        ) : stressPage !== null ? (
          <>
            {leave}
            {staleBanner}
            <StressTest
              headingRef={headingRef}
              view={stressPage}
              {...(stressTray !== undefined ? { tray: stressTray } : {})}
              {...(stressAnswer !== null && run.kind !== 'withheld' && stressPlans.items.length > 1 ? { plans: stressPlans } : {})}
              onPlan={setStressPick}
              pending={stress.pending}
              onPending={stress.setPending}
              onRefresh={stress.refresh}
              onReset={stress.reset}
              trayOpen={stressTrayOpen}
              onTrayOpen={setStressTrayOpen}
              onOpenFact={openLiveDoor}
            />
          </>
        ) : assetPage !== null ? (
          <>
            {leave}
            <AssetAllocation
              headingRef={headingRef}
              view={assetPage}
              tab={assetTab}
              onTab={setAssetTab}
              onScope={setAssetScope}
              onTryMix={() => tryLever('mix')}
              {...(cashBefore !== null ? { cashBefore } : {})}
            />
          </>
        ) : estatePage !== null ? (
          <>
            {leave}
            {staleBanner}
            <Flowchart forOne={draft.forOne !== undefined} headingRef={headingRef} view={estatePage} onMarket={setEstateMarket} onOpen={openLiveDoor} {...(readOnly ? {} : { onHeirs: () => openLiveDoor({ kind: 'heirs' }) })} />
          </>
        ) : cushionPage !== null ? (
          <>
            {leave}
            <CashCushion headingRef={headingRef} view={cushionPage} onMonths={setCushionMonths} />
          </>
        ) : pastPage !== null ? (
          <>
            {leave}
            <PastSpending
              headingRef={headingRef}
              view={pastPage}
              readOnly={readOnly}
              onRetirement={readOnly ? null : () => openDrawer({ kind: 'living' }, null)}
              onMonth={(month) => openDrawer({ kind: 'past-month', month }, null)}
              onEarlier={() => setPastYearsBack((n) => n + 1)}
            />
          </>
        ) : balancePage !== null ? (
          <>
            {leave}
            <BalanceSheet
              headingRef={headingRef}
              view={balancePage}
              tab={balanceTab}
              onTab={setBalanceTab}
              detailsOpen={balanceDetailsOpen}
              onDetailsOpen={setBalanceDetailsOpen}
              accounts={doorTo('profile-net-worth')}
              // No run reads the list, so none is asked for: the plan alone changes, and counts as unsaved.
              onForget={(index) => model.update((d) => forgetDeletedAccount(d, index))}
            />
          </>
        ) : singleStocksPage !== null ? (
          <>
            {leave}
            <SingleStocks headingRef={headingRef} view={singleStocksPage} onLimit={setStockLimit} />
          </>
        ) : holdingsPage !== null ? (
          <>
            {leave}
            <Holdings headingRef={headingRef} view={holdingsPage} />
          </>
        ) : taxAllocPage !== null ? (
          <>
            {leave}
            <TaxAllocation headingRef={headingRef} view={taxAllocPage} onPick={setTaxPick} />
          </>
        ) : pathPage !== null ? (
          <>
            {leave}
            <AllocationPath headingRef={headingRef} view={pathPage} {...(readOnly ? {} : { onEdit: () => openLiveDoor({ kind: 'mix-path' }) })} />
          </>
        ) : healthPage !== null ? (
          <>
            {leave}
            {staleBanner}
            <HealthCare
              headingRef={headingRef}
              view={healthPage}
              {...(careOdds !== null ? { careOdds } : {})}
              {...(healthTray !== undefined ? { tray: healthTray } : {})}
              trayOpen={healthTrayOpen}
              onTrayOpen={setHealthTrayOpen}
              onTryLever={tryLever}
              onOpenFact={openLiveDoor}
              onDisplay={openDisplay}
            />
          </>
        ) : isProfileScreen(screen) ? (
          <>
            {leave}
            <ProfilePages
              key={screen}
              screen={screen}
              draft={typedDraft}
              model={model}
              readOnly={readOnly}
              headingRef={headingRef}
              agedBalancesYear={agedBalancesYear}
              {...(balancesYear !== undefined ? { balancesYear } : {})}
              answer={snapshot.answer}
              refiguring={snapshot.refiguring}
              anchor={anchor}
              answerAnchor={answerAnchor}
              {...(screen === 'profile-blueprint' ? { answerBanner: staleBannerFor(true) } : {})}
              {...(shownAsk !== undefined ? { leaveAsk: shownAsk } : {})}
              onDrawerOpen={setProfileDrawerOpen}
              {...(startRateNow !== undefined ? { startRateNow } : {})}
              {...(oneTimeNow !== undefined ? { oneTimeNow } : {})}
            />
          </>
        ) : summaryReady !== null ? (
          <>
            {leave}
            <SummaryPage headingRef={headingRef} gate={summaryReady} view={summaryPage} onOpenFact={openLiveDoor} />
          </>
        ) : settingsPage !== null ? (
          <>
            {leave}
            <Settings view={settingsPage} headingRef={headingRef} onTab={setSettingsTab} onDoor={onSettingsDoor} {...(onReview !== undefined && !readOnly ? { onReview } : {})} />
          </>
        ) : cfView !== null && cfIntro !== null ? (
          <>
            {leave}
            {staleBanner}
            <CashFlows
              view={cfView}
              headingRef={headingRef}
              intro={cfIntro}
              onOpenFact={openLiveDoor}
              onTab={(tab) => {
                setCfTab(tab)
                setCfDrill(null)
              }}
              onDrill={setCfDrill}
              onAccounts={setCfAccounts}
              onMapYear={setCfMapT}
              onMapView={setCfMapChoice}
              onFuture={setView}
              onPick={setCfPick}
              onDisplay={openDisplay}
              futureDollars={inFuture}
            />
          </>
        ) : null}
        <DisplayDrawer open={displayOpen} settings={display} onSave={setDisplay} onClose={() => setDisplayOpen(false)} />
        {drawers.render({
          model,
          readOnly,
          ...(shownAsk !== undefined ? { leaveAsk: shownAsk } : {}),
          ...(balancesYear !== undefined ? { balancesYear } : {}),
          ...(startRateNow !== undefined ? { startRateNow } : {}),
          ...(oneTimeNow !== undefined ? { oneTimeNow } : {}),
        })}
      </main>
    </>
  )
}
