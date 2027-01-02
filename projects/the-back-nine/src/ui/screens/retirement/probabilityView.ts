/**
 * src/ui/screens/retirement/probabilityView.ts: Retirement → Analysis → Probability's one pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC4; ref 2.7, 2.8). `Probability.tsx` draws what this returns and decides
 * nothing: every honesty decision of the page lives here (insight 048: a rule inline in a render is untested).
 *
 * THE PAGE. Two equal halves inside one panel: on the RIGHT the compared plan ("Your plan", its reading the ONE plan
 * reading, `planReadingFor`, plan 4.0); on the LEFT the alternative, its picker offering the new what-if (the one
 * what-if the shell keeps, `useWhatIf`; with no lever pulled it reads "No changes yet" beside the plan's own reading,
 * since the empty bundle IS the plan, U14) and the saved recommendation's own action (`recommendationBundle`), offered
 * ONLY while the store reads the record as current (the rule is stated here, `recommendedOffer`, never left to a
 * runtime null). With someone still working a record is judged at the plan's date, so none is current before the first.
 *
 * RAW, EVERYWHERE A COUNT IS PRINTED (RC4's ruling, 2026-11-24): the rings, the intro sentence (`composeVerdictReading`
 * fed `rawDisplayed`) and the difference line read the engine's own quantized headline (the store's sticky seam, which
 * could hold a count, left at RC21). The difference line keys on the two PRINTED counts
 * (insight 099), and where it can it adds how many of every 100 futures each side's savings last in (his go, 2026-12-19):
 * the same run's own share, and only where it belongs under the count in that side's ring.
 *
 * WHICH COUNT A RING PRINTS is decided by one function for every half ({@link halfReading}). All retired, a side whose
 * spending style was worked out reads that style, your plan and a what-if alike, with the count without it as the first
 * row under the ring and what the style costs under that; any other side reads its run as entered. Still working the same
 * holds, at the stop year the page's answer gives.
 *
 * THE TWO ROUTES (plan 4.0, "The two routes"; RC4's bullets):
 * - retired (`answer.kind === 'headline'`): the intro is the confidence statement, and on a plan that holds a spending
 *   style the headline composer's words (`headlineWords.ts`): the count read with the style, the one without it, and beside
 *   the folder tabs what the style costs; each half shows its ring, its style's row, the survivor
 *   row (with its spending basis) and the essentials row, each only where present, and the balance bar: the median of
 *   the run's `terminalValuesReal`, labelled for what it is (each future's balance when the second of you passes, capped
 *   at the plan's last year), never "ending assets"; the two bars share one scale (the Display drawer's default; turned
 *   off, each bar takes its own and a line says the heights no longer compare, `src/ui/displaySettings.ts`). The
 *   key-metric column carries the statement's spend clause, the difference line and the state clause.
 * - working (`answer.kind === 'date'`): the intro is the two-dates sentence (the graded date first, under the provisional
 *   tag while provisional); each ring reads the odds at the stop year its half runs at and names it ("if you stop in
 *   2031"); no balance bar on either half, and the survivor row read at the ring's own stop year (the finish plan's step 6; until
 *   section 6's "the working household's readings at its date" lands); the key-metric column carries the date's odds
 *   and the difference line. Where the answer is read with the plan's spending style the lead and the price under it say
 *   the date, its odds and its cost, so the column opens on the style's one caption instead ({@link RuleDateView}), under
 *   the nearest any year came without the style where there is no date as entered. The chart menu adds "Odds by stop year" (`oddsChart`).
 *
 * STATES: pending (the computing frame, never a number), compute-error (the retry), the fallback (the missing facts named,
 * the page waits), re-figuring (the old answer stays, the line above it), provisional (the tag), the what-if's `waiting`
 * (until the final tier lands), its refusal or withheld words, its error, and a what-if in flight (the half fades under
 * "Loading…" with its numbers kept, where it has numbers to keep).
 *
 * A RUN IN FLIGHT (RC4b's explicit Refresh): the left half keeps the newest figure it showed in this pick (`landed`, the
 * plan's own or a reading that landed current) faded under "Loading…", so its numbers stay put until the new reading
 * lands; with nothing landed yet it says it is working.
 *
 * READ-ONLY: the panel itself carries no write action (Apply is the tray's, `trayView.ts`, which hides it on a read-only
 * tab), so a read-only view and a writable one compose alike.
 */
import type { DateSurvivor } from '@shared/model'
import type { MemoryModelSnapshot, ScenarioDraft } from '@store/memoryModel'
import { rawDisplayed } from '@store/memoryModel'
import type { SavedRecommendationStatus } from '@store/savedRecommendation'
import {
  canonicalIdentityToken,
  isDepleted,
  type DateTrackOutcome,
  type Headline, type RuleAfterRunOutBase, type RuleDeepestLevel, type RuleLimitBase, type RuleLimitSpan, type RuleLimitsMet,
  type SavedRecommendationV3,
  type SpendingRuleFacts,
    type SpendingStyleKind,
  type WhatIfLeverV6,
} from '@shared/model'
import { appDefaultEraFor, CURRENT_APP_DEFAULT_VERSION } from '@shared/appDefaults'
import { isDateRoute, missingRequiredFacts, overlayBuiltForRun } from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import { DATE_SEARCH_PATHS, lastYearTried } from '@engine/dateSearch'
import { holdFigureAnswered } from '@intake/spendingStyle'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { oneTimeSaveYear } from '../../resultSave'
import { budgetGoverns, isRampedBudget, isSurvivorSticky } from '@budget/budgetModel'
import { formatPercent } from '@intake/moneyFormat'
import { bothWork, yearsToSpending } from '@intake/laterStop'
import { budgetLineEndsAlone, firstYearEndingOf, firstYearRepeatOf, purchasesToCome, type BudgetLineEnd } from '@intake/budgetForm'
import { lineDisplayName } from '@intake/budgetLines'
import { loansBesideSpending } from '@intake/loanSchedule'
import { spendsFromFirstStopUnder } from '@intake/laterStop'
import { careBesideSpending, careStopsLiving, planCountsCare, type CareBesideSpending } from '@intake/longTermCare'
import { BAR_RUNG, agedLadderMarks, curveMarks, offsetHasPassed, type CurveMark } from '@viz/curveMarks'
import { niceLattice, type DollarLattice } from '@viz/bandData'
import { ODDS_GUTTER_PLAIN, type OddsColumn, type OddsGutter, type OddsSeries } from '@viz/charts/oddsByStopYearOptions'
import type { AnswerNotes } from '../../answerNotes'
import { selectElevatedAnswer } from '../../answerView'
import type { BandPlanClockAnchor } from '../../bandAnnotations'
import { copy, slots, type PriceBase, type RuleAnyCut, type RuleLimitFigures, type RulePinnedForm, type RuleYearsShare, type SpendTrack, type StyledRival, type StyledRivalPlan, type StyledStopApart, type VerdictRules } from '../../copy'
import { missingFactsView, type MissingFactsView } from '../../missingFactDoors'
import { dateOddsText } from '../../dateOdds'
import { datePhrase, floorLineText, heroLead } from '../../dateHero'
import { composeDateSplit } from '../../dateSplit'
import { dateTradeoffPoint } from '../../dateTradeoff'
import { earlierStopYears } from '../../earlierStopYears'
import type { FactTable, FactTableRow } from './styleTableView'
import { earlierLine, gainsDate, headlineReserve, headlineWords, notesUnderDate, runOutsApart, stopYearPrice, stylePrice, stylePriceReserve, type HeadlineContext, type HeadlineWords, type PriceFormPick } from '../../headlineWords'
import { deltaDollarBlock, formatEnteredDollar, formatMmDollar, formatMmDollarFine, mmAxisFormatterFor } from '../../money'
import { agreesWithCount, countWords, readingCount, readingText } from '../../readingCount'
import { OUTCOME_PRESENTATION, type ReadWith } from '../../outcomeStates'
import { lastStopperOf, ringFace, type LastStopper, type RingFace } from '../../ringReading'
import { driftBelowPlan, driftShares, driftWhen, futuresOf, halfRanOut, lowerShareOf, lowYearTie, settingShare, shareOfPlan, unbuiltCauseOf, unreadSentences, yearsLimitOf, type RuleDeepest, type UnreadCause, type YearsLimit } from '../../ruleFigures'
import { lastingPer100, runOutShare } from '../../runOutShare'
import { composeSidesMedicareResidual, composeSidesStateNote, marketplaceDiscountShown } from '../../stateTaxDisclosure'
import { styleName, styleOfBundle as styleOfBundleIn } from '../../spendingStyleName'
import { countedPia } from '@intake/benefitCut'
import { cutLineOf } from '../../benefitCutLine'
import { ownRatesLineOf } from '../../ownRatesLine'
import { spendingBasisLine, stepDownLine } from '../../survivorLines'
import { floorRelief } from '../../twoTier'
import { composeVerdictReading, reserveClauseFor, spendClauseFor, verdictReadingText } from '../../verdictSentence'
import { floorUnread, recommendationBundle, refusalWords } from '../../workbench/railChrome'
import { draftRetiredFrom, stopPassedOf, type TableRun } from '../../workbench/tableRun'
import { headlineExtras, hostReadingFor, planReadingFor, styledHalfOf, triesSubsidyRules, type HeadlineExtras, type HeadlineReading, type PartView, type RuledOffset, type RuledPair, type RuleYield, type TypedStopState, type WhatIfReading, type WhatIfSlotView, type WorkingHeadlineState } from '../../workbench/whatIfRun'
import type { StopYearBasis } from '@intake/stopYears'
import { yearOf } from './analysisRuns'
import { ruleStartOf } from './ruleChartView'
import type { LandedFigure } from '../../workbench/useWhatIf'
import { chartWords } from '../dashboard/snapshotView'
import { pickBelowPlan } from './trayView'

// ── Inputs ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** What the left picker shows: the new what-if (the tray's working bundle), a kept what-if reopened in the tray (by id,
 *  RC5), or the saved recommendation. */
export type LeftPick = 'new' | 'recommended' | `kept:${string}`

/** What the right picker shows (RC5's two-up): your plan, a kept what-if (by id), or the saved recommendation. */
export type RightPick = 'plan' | 'recommended' | `kept:${string}`

/** A kept what-if's id from a pick, or undefined. */
export const keptIdOf = (pick: string): string | undefined => (pick.startsWith('kept:') ? pick.slice('kept:'.length) : undefined)

/** Which chart the panel draws (the title's menu; "Odds by stop year" on the working route only). */
export type ProbabilityChart = 'rings' | 'odds'

export interface ProbabilityWhatIf {
  /** The left side's pick (the shell's one what-if's mode). */
  readonly pick: LeftPick
  /** The bundle the slot runs for that pick (the recommendation's own on `recommended`, the household's otherwise). */
  readonly bundle: readonly WhatIfLeverV6[]
  /** The slot's view for that bundle (`useWhatIf`'s `view`; null while no run is asked or its first state is pending). */
  readonly view: WhatIfSlotView | null
  /** The newest figure the left half showed in this pick (`useWhatIf`'s `landed`): held under "Loading…" while a run is
   *  in flight. */
  readonly landed?: LandedFigure | null
  /** Every rule reading the left half landed in this pick (`useWhatIf`'s `heldRules`): the rule row's reserve holds their
   *  figures, so a landing never narrows it under a reading held in flight from an older bundle. */
  readonly heldRules?: readonly SpendingRuleFacts[]
  /** A reopened kept what-if, edited since it was kept (RC5): its name is marked "changed, not kept". */
  readonly changed?: boolean
  /** The working (new) what-if's name, the Shell's one name for it on every screen (`workingWhatIfName`: "Current law"
   *  where it changes the subsidy rules alone): the picker's new item, and the half while it shows. Absent: "New what-if". */
  readonly newName?: string
  /** The tray holds an edit to the working what-if that Refresh has not run yet (the tray's own `pendingDiffers`): an
   *  empty committed bundle then says so, never "No changes yet" (the Tier 2 Calibration leftovers' (g), b9-34). */
  readonly pendingDiffers?: boolean
}

/** The right side (RC5): absent means your plan. */
export interface ProbabilityCompared {
  readonly pick: RightPick
  readonly bundle: readonly WhatIfLeverV6[]
  readonly view: WhatIfSlotView | null
  readonly landed?: LandedFigure | null
  /** As {@link ProbabilityWhatIf.heldRules}, for the right half's pick. */
  readonly heldRules?: readonly SpendingRuleFacts[]
}

export interface ProbabilityInput {
  readonly snapshot: MemoryModelSnapshot
  readonly wallCalendarYear: number
  readonly readOnly: boolean
  readonly onRetry: () => void
  /** Every note the answer carries (`composeAnswerNotes`): the state, Medicare and extras lines read from it. */
  readonly notes: AnswerNotes
  readonly whatIf: ProbabilityWhatIf
  readonly compared?: ProbabilityCompared
  /** The DISK's remembered recommendation and the store's verdict on it (IntakeApp's `recordCard`). */
  readonly record?: { readonly record: SavedRecommendationV3; readonly status: SavedRecommendationStatus }
  readonly chart: ProbabilityChart
  /** The Display drawer's "same scale for both halves" (`displaySettings.ts`): the two balance bars on one scale, or
   *  each on its own. */
  readonly sameScale: boolean
  /** The year the balances on screen are as of (the Shell's `balancesAsOf`), the clock `applyBundle` takes: read only to
   *  learn why a what-if side's chosen spending style built no rule (R16). Absent: the draft's own reading. */
  readonly balancesYear?: number
  /** Your plan's rule lane's steady future (the Shell's, asked on this page all retired wherever the plan's Guardrails holds
   *  a typed starting share): where its start sits, for your plan's caption ({@link RuleStartRead}). Null where the Shell
   *  asks none. A what-if side reads its own slot's lane (`view.rule.steady`). */
  readonly planRuleSteady: PartView<RuleYield> | null
}

// ── The view ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** A row's kind: the rows of the two halves pair by it, never by their place or their text (gap 9's U7: a rule row on
 *  one side only must not unpair the survivor and essentials notes the halves share). */
/** `rule-scope` (gap 9's U9, R23): one quiet line about a half whose copy holds a style. Where your plan's one date is the
 *  essentials' own, a what-if: its ring is read on the essentials too, without the rule, and the line stands in the rule
 *  row's seat. Recommended: its line follows its rule row, since its ring reads the rule and only its ranking leaves it
 *  out. */
export type ReadingRowKind = 'rule' | 'survivor' | 'essentials' | 'rule-scope'

export interface ReadingRow {
  readonly kind: ReadingRowKind
  readonly text: string
  /** The row's second lines (the survivor's spending basis and income step-down; the essentials' trim note; the rule's
   *  caption). */
  readonly notes: readonly string[]
  /** The rule's row only (gap 9's U7, R11): its id (what the half's ring is described by), its state, and every form its
   *  text and caption can take for the styles the side may show, held hidden under it so nothing moves when a reading
   *  lands (the measure record's "What the reserve must stack"). */
  readonly rule?: RuleRowMeta
  /** A row's text's widest forms, held hidden in its cell (pass 5: the survivor row under a rule row, whose label and
   *  count can change at a landing), so a landing never grows it. Absent: the row holds only its own text. */
  readonly textReserve?: readonly string[]
}

export interface RuleRowMeta {
  readonly id: string
  /** read: the ring above reads the style, and the row gives the count without it; unread: R16's words, under a ring as
   *  entered; pending: its run in flight with nothing to keep. */
  readonly state: 'read' | 'unread' | 'pending'
  readonly textReserve: readonly string[]
  readonly captionReserve: readonly string[]
  /** What the side's style costs, its own line right after the row. All retired, a what-if's alone, where its caption names
   *  no cut ({@link halfPrice}). Still working no caption stands under a ring, so every what-if's that owes one, and your
   *  plan's wherever a what-if stands beside it or it has no date for the lead to price. Null everywhere else. */
  readonly price: string | null
  /** The price with each caption it can stand over ('' where none does), both at their widest, for each style the half can
   *  show: more forms beside `captionReserve`'s, held in the same stack, so a half that prints no price holds no line for
   *  one. Empty where none can land: a half fixed on your plan's reading, or, all retired, two different styles side by
   *  side. */
  readonly priceReserve: readonly { readonly price: string; readonly caption: string }[]
  /** The survivor row under this rule row (pass 4's label, pass 5's seat): the rule its label names (the row's own: the
   *  survivor count reads spending as entered, without any rule), and its widest form, the ceiling count (one entry: the
   *  label says "without it" and names no rule, so every rule the side can show prints the same words). */
  readonly survivor: { readonly rule: string; readonly reserve: readonly string[] }
  /** The essentials row's widest form under this rule row: the engine reads the essentials with no style too, so its label
   *  says "without it" as the survivor's does. */
  readonly essentialsReserve: readonly string[]
}

/** One fact of R13's four: its label names the futures it counts, its sentences and tables carry every number. */
export interface RuleFact {
  readonly label: string
  /** Its sentences as the page breaks them: a paragraph an idea. */
  readonly paras: readonly string[]
  /** The same sentences run together, for a reader of the words alone (the reserves' and the tests' measure). */
  readonly text: string
  /** Figures that come in pairs, under the sentences. */
  readonly tables: readonly FactTable[]
  /** A last sentence, under the tables: one that would read as this plan's cause beside the count that opens the fact. */
  readonly close?: string
}

/** A fact's sentences by paragraph (an empty one drops out), its tables, and its last sentence where it has one. */
const factOf = (label: string, paras: readonly string[], tables: readonly FactTable[] = [], close = ''): RuleFact => {
  const kept = paras.map((p) => p.trim()).filter((p) => p !== '')
  return { label, paras: kept, text: [...kept, ...(close === '' ? [] : [close])].join(' '), tables, ...(close === '' ? {} : { close }) }
}

/** One side's four facts (gap 9's U7, the ruled seat: the left column's last block, a section per side with a rule,
 *  headed by the side, the rule and the count, on the halves' grid). `side` 'both' where both halves show the plan's own
 *  reading (the facts said once, as the shared notes are). */
export interface RuleFactsGroup {
  readonly side: 'alternative' | 'compared' | 'both'
  readonly heading: string
  /** U10's walk, C-W9 fork (a): the side's Guardrails holds settings other than the usual ones, so its reading uses them,
   *  said right under the heading, whose count they move. Absent where the settings are the usual ones. */
  readonly settings?: string
  /** R9's line (the rule never asks for less than the essentials), with every reading. */
  readonly intro?: string
  readonly facts: readonly RuleFact[]
  /** R16's words in place of the facts (unread), or none. */
  readonly words?: string
  /** The group's run is in flight: it fades with the row. */
  readonly loading: boolean
  /** The widest forms of the group for each style it may show, held hidden under it so the block's height holds through
   *  in-flight, landed and unread. */
  readonly reserve: readonly { readonly heading: string; readonly settings?: string; readonly intro: string; readonly facts: readonly RuleFact[] }[]
}

export type RingSlot =
  | { readonly kind: 'face'; readonly face: RingFace }
  /** No figure to draw: the ring empty, the words in its caption. */
  | { readonly kind: 'empty'; readonly caption: string }

export interface HalfView {
  readonly side: 'alternative' | 'compared'
  /** The half's name ("Your plan", "New what-if", "Recommended"). */
  readonly title: string
  readonly ring: RingSlot
  /** A run in flight over numbers that stay put: the half fades under "Loading…". */
  readonly loading: boolean
  /** One line under the ring: "No changes yet", the what-if's waiting, refusal or error words. */
  readonly status?: string
  readonly rows: readonly ReadingRow[]
  /** The median balance at the second death, in today's dollars (the retired route; absent while unread). */
  readonly barMedian?: number
}

/** One bar's dollar scale: its lattice and its tick words. */
export interface BarScale {
  readonly lattice: DollarLattice
  readonly axisDollar: (dollars: number) => string
}

export interface BarsView {
  readonly label: string
  /** The bars' visible title (measured ruling 5, b9-100, U10's C-H2; the chair's rounds 2 and 3), where any side shown
   *  holds a spending style: ONE line over both halves, what the bars hold and that they are drawn with spending as
   *  entered, true of a side that keeps pace too (that side IS spending as entered). A title over each bar took four lines
   *  and 68.75 px off the first frame. Absent where no side holds a style: the caption under the halves names the bars
   *  inside the first frame there (RC4's frame law holds the panel to the handle), and a title pushed `budget`'s handle
   *  39 px past his window. */
  readonly title?: string
  readonly note: string
  /** Where any side shown holds a spending style (gap 9's U7): the sentence that says both bars read spending as
   *  entered, without the rule (`slots.probabilityBarAsEntered`). Absent on a plan where no side holds one. */
  readonly scope?: string
  /** The line under the halves that names what the bars hold: the label, then its note, then the scope where present. */
  readonly caption: string
  /** The bars' text description (each bar's chart description), with the same scope where present. */
  readonly description: string
  /** Each half's scale, keyed by side: ONE object on both sides while the bars share a scale (the default), else each
   *  side's own (the lattice over its own median). `BalanceBar` keys its chart on the lattice it is handed. */
  readonly scales: { readonly alternative: BarScale; readonly compared: BarScale }
  /** Present exactly when the two sides stand on different scales: the line that says their heights don't compare,
   *  printed with the caption. */
  readonly ownScales?: string
  /** Each half's printed figure (`~`), keyed by side; absent where the half has no bar to draw. */
  readonly figures: { readonly alternative?: string; readonly compared?: string }
}

export interface IntroView {
  /** The re-figuring line, else the provisional tag: one slot, one line. */
  readonly eyebrow?: string
  /** Where that line stands past the phone tier. `title`, on a plan that holds a spending style: beside the page's title,
   *  since the folder tabs' row then holds the price, or where to read it, and a run must not hide either. `tabs`, on a plan
   *  with none: that row, where nothing else stands. On the phone it is above the lead either way. */
  readonly eyebrowSeat: 'title' | 'tabs'
  /** The answer's lead: the confidence statement's word and count (retired), the hero date sentence (working). */
  readonly lead: string
  /** The lead's widest figures, held hidden under it where its count or its date is read with a spending style, so a new
   *  answer in the same state never moves the page by a line. */
  readonly leadReserve?: string
  /** What the household's spending style costs, on all five tabs, and, still working, what the date's year reads without it.
   *  Null where none is owed: no style, one that was not worked out, a lower count, nobody below the plan, or no date. */
  readonly price: string | null
  /** The price's widest figures, held hidden in its own cell where it has one (`priceSeat` 'lead'). */
  readonly priceReserve?: string
  /** Where the price stands past the phone tier: on the folder tabs' row (all retired), or on a line of its own right under
   *  the lead (still working: under the date it buys). On the phone it is right under the lead either way. */
  readonly priceSeat: 'tabs' | 'lead'
  /** On the folder tabs' row where a style is held and no price stands there: where to read what the style does to spending,
   *  or why it was not worked out. `here` on the Probability tab, `elsewhere` on the other four. */
  readonly where?: { readonly here: string; readonly elsewhere: string }
  /** The rest of the answer's words: the essentials date line (working), its notes. `here` on the Probability tab, which
   *  alone says why a style's later years miss; `elsewhere` on the other four. */
  readonly lines: { readonly here: readonly string[]; readonly elsewhere: readonly string[] }
}

export interface MetricsView {
  /** The lines the key-metric column carries, in order. */
  readonly lines: readonly string[]
  /** The spend clause's widest form while its figure is pending (held hidden, so the landing moves nothing). */
  readonly clauseReserve?: string
  /** No line of the answer's own stands at the head of `lines`, so its first line is a note, drawn like the rest. All retired:
   *  "room to spend more" is not said under a ring whose style reads lower than the plan without it. Still working on a plan
   *  that holds a style: the lead and its price say the date and its odds, so the column opens on the style's caption. */
  readonly noClause?: true
  /** Where the spend clause's figure stands (the first line's hook for the "lands without moving anything" arm). */
  readonly spend?: 'pending' | 'sized' | 'unsized'
  /** The difference line (or "No changes yet"), in its own slot so a reading landing moves nothing below it. */
  readonly difference: string | null
  /** The difference line's widest form for the two names on show (held hidden in its cell). */
  readonly differenceReserve: string
  /** The subsidy-rules health line ({@link healthLine}) in its own cell under the difference line: `line` null while
   *  either side's figure is unread, `reserve` its widest form held hidden, so the landing moves nothing. Absent unless the
   *  left side tries the subsidy rules beside your plan. */
  readonly health?: { readonly line: string | null; readonly reserve: string }
}

export interface PickerView<Pick extends string = LeftPick> {
  readonly label: string
  readonly items: readonly { readonly value: Pick; readonly label: string }[]
  readonly value: Pick
}

export interface OddsChartView {
  readonly series: readonly OddsSeries[]
  readonly barRung: number
  /** The provisional tag over a provisional curve (or the re-figuring line), shown with the chart's title. */
  readonly tag?: string
  /** What your plan's style costs, over the plot, where the page's lead gives no date for it to stand with (the style's
   *  curve drawn, no date with it, S1 owing one): the stop year's bar's own price, named by that year, the window's last;
   *  where every bar prints the same odds and the two ends' prices differ, both ends' (council P's Q3(b)). Absent
   *  everywhere else: the price line under the lead says it. */
  readonly price?: string
  /** Every style bar's own price where one is owed, in year order, always open under the chart (council P's Q3(c)): the
   *  one value each bar's tooltip and spoken sentence say (`OddsColumn.price`), so a sighted reader needs no hover. Absent
   *  where no bar owes one. */
  readonly prices?: { readonly label: string; readonly items: readonly string[] }
  /** The lines under the chart: the no-date explanation, the window-edge tell, the dip note, the plan caveat, what the
   *  bars are where the plan holds a spending style, the aged balances clause. */
  readonly notes: readonly string[]
  /** Where the style's curve is drawn, the chart's key line (one of {@link notes}): wherever the chart is narrow (the phone)
   *  it is printed above the plot, with the legend, in place of its place among the notes (`Probability.tsx`, off the
   *  chart's own measure). */
  readonly key?: string
  readonly labels: {
    readonly gutter: OddsGutter
    readonly barLabel: string
    readonly xAxisTitle: string
    readonly yTick: (rung: number) => string
    readonly xTick: (year: number) => string
    readonly description: string
    readonly words: ReturnType<typeof chartWords>
  }
}

/** A style-only pair (KTD16), by where the spending rule is read on Probability, as the tabs that compare the two sides from
 *  table lanes say it, on either route (each ring reads its own side's style while someone works too, S21): both sides'
 *  rings read their rule (`both`), one side's does (`one`: the rule and the side its ring stands under, the empty left
 *  half named as the ring that shows your plan, since its picker names the new what-if), or none (`unread`: the row that
 *  says why); `pending` while a side's rule reading is still in flight (the tabs can draw before it lands), and `unshown`
 *  where neither side shows a rule row at all (a styled side's run failed, or your plan's only date is the essentials' own,
 *  where no ring reads a style, S20): the tabs then claim no reading anywhere. */
export type StyleOnlyPair =
  | { readonly kind: 'both' }
  | { readonly kind: 'one'; readonly rule: string; readonly side: string }
  | { readonly kind: 'unread'; readonly rule: string; readonly side: string }
  | { readonly kind: 'pending' }
  | { readonly kind: 'unshown' }

export type ProbabilityView =
  | {
      readonly kind: 'reading'
      readonly route: 'headline' | 'date'
      readonly intro: IntroView
      readonly picker: PickerView
      /** The right side's picker (RC5): your plan, each kept what-if, Recommended. */
      readonly comparedPicker: PickerView<RightPick>
      readonly planTitle: string
      readonly vs: string
      /** Words in place of the Recommended pick (a stale record, one saved before version 6), with
       *  the door their words name. */
      readonly recordNote?: { readonly words: string; readonly door: 'tax-strategies' }
      readonly halves: { readonly alternative: HalfView; readonly compared: HalfView }
      /** The rows' second lines when both halves would print the same ones (no lever changes them): said once, under
       *  both halves, at the full width of the two (measured: printed in each half, a split household's two rows ran the
       *  R13 caveat 36 px past his 731 px window). Absent when the halves' lines differ: each half keeps its own. */
      readonly sharedNotes?: readonly string[]
      /** The Essentials row's qualifier ("That assumes you spend only the essentials from the start…") where both halves
       *  share it: said FIRST in the shared-notes row, before the rule rows' caption, right under the rows it qualifies
       *  (U10's second read, B-L2 with C-W1: third in the row, after the survivor basis and the income note, its "That"
       *  read as the income note's). */
      readonly sharedTrim?: string
      /** The rule rows' caption when both halves print the same one (both read the plan's own reading): said once,
       *  first under both halves (after {@link sharedTrim}), with its reserve. */
      readonly sharedRule?: { readonly id: string; readonly caption: string; readonly reserve: readonly string[] }
      /** Still working with no date, both halves your plan: what its style costs, said once, in that same seat under both
       *  rings (with a date the price stands under the lead). */
      readonly sharedPrice?: { readonly id: string; readonly words: string }
      /** The four facts, the left column's last block (gap 9's U7). Absent where no side shows a rule. On the date route,
       *  one group, your plan's, read at the stop year the page's answer gives. */
      readonly facts?: readonly RuleFactsGroup[]
      /** Still working, what your plan's style does ({@link RuleDateView}): one block at the top of the key-metric column (on
       *  Odds by stop year, under the chart). Present exactly where the shown date answer's plan holds a style. */
      readonly ruleDate?: RuleDateView
      /** The Medicare-priced affirmation, then the residual and its extras appendix, moved out of the key-metric column to
       *  the shared-notes row under the halves, in that order, after any shared notes (the date-seat council: on a styled
       *  date plan whose answer carries them, in the rings view; since U10's fix round 2, on the retired route wherever a
       *  side shown holds a style; keyed to the answered draft's own facts and the bundles, never to measured room). Absent
       *  still working, where the survivor's lines take that room, and everywhere else: the column (or the odds view's
       *  footnote row) keeps them all. */
      readonly movedNotes?: readonly string[]
      /** Where the R13 caveat sits: closing the key-metric column on a styled plan or side (the ruled seat, Confidence's
       *  own), else the panel's foot. */
      readonly captionPinned: boolean
      /** Each what-if side's words to speak once when its OWN reading lands (the Shell's one polite announcement): null
       *  while that side's reading is in flight; once landed, where the side shows a rule, the year its ring reads in while
       *  someone works, its ring's count, the count without the style, and what the style costs (the price in the full
       *  voice wherever S1 owes one, else its caption's first sentence, else nothing); where it holds no style beside a side
       *  that holds one, the comparison cell's words. Absent where neither side holds a style. Per side, so a landing never
       *  re-speaks the other side's reading (the review's H8). Absent too on a side that shows your plan's own reading,
       *  whichever half that is: the Shell speaks it with the answer (`pinnedLines`' `spoken`), so here it would be said
       *  twice. */
      readonly ruleSpoken: { readonly alternative?: string | null; readonly compared?: string | null }
      /** KTD16's pair: the two sides differ only in their spending style (the one pair test, made here), with where the
       *  rule is read. The difference cell words it; so do Comparisons and Retirement Details, whose table lanes carry no
       *  rule (`AnalysisInput.styleOnly`). Absent on every other pair. */
      readonly styleOnly?: StyleOnlyPair
      /** Gap 9's U9 (D5): the two sides differ in their spending style AND in another lever (the same two tokens as the
       *  pair test). The comparing tabs say the change of style shows no difference on their charts. Absent otherwise. */
      readonly styleAndOther?: true
      readonly bars?: BarsView
      /** The retired route with every median at $0 (half or more of the futures use their savings up first): the words
       *  in the bars' place, never a silently missing picture. */
      readonly barsNone?: string
      readonly metrics: MetricsView
      /** The answer's own notes: the Medicare-priced affirmation, then the state clause (each only where it applies).
       *  The rings view prints them last in the key-metric column (`metrics.lines` ends with them; where `movedNotes` stands
       *  the affirmation moves under the halves, and `footnotes` holds what is left, if anything); Odds by stop year has
       *  no key-metric column, so it prints them first in its footnote row, the affirmation just above the residual it
       *  qualifies (the plan's 4.0 disclosure map: every figured surface carries one state clause). */
      readonly noteLines: readonly string[]
      readonly footnotes: readonly string[]
      readonly charts: readonly { readonly id: ProbabilityChart; readonly label: string }[]
      readonly chart: ProbabilityChart
      readonly odds?: OddsChartView
    }
  | { readonly kind: 'pending'; readonly words: string }
  | { readonly kind: 'compute-error'; readonly words: string; readonly retry: string; readonly onRetry: () => void }
  | { readonly kind: 'fallback'; readonly missing: MissingFactsView }


const WITHHELD_WORDS: Readonly<Record<Extract<TableRun, { kind: 'withheld' }>['reason'], string>> = {
  'no-run': copy.workbenchWithheldNoRun,
  'no-date-answer': copy.workbenchWithheldNoDate,
  'band-missing': copy.workbenchWithheldBand,
  'no-ledger': copy.workbenchWithheldNoLedger,
}

// ── The Recommended pick ────────────────────────────────────────────────────────────────────────────────────────

export type RecommendedOffer =
  | { readonly kind: 'runnable'; readonly bundle: readonly WhatIfLeverV6[] }
  /** A record exists and cannot run: words, no pick. */
  | { readonly kind: 'words'; readonly words: string }
  | { readonly kind: 'none' }

/**
 * THE CURRENT-RECORD RULE, stated once: the Recommended pick runs the saved record's own action (its order and its
 * conversion plan) only while the store reads the record as current; a stale record or one saved before version 6 shows
 * words and runs nothing.
 */
export function recommendedOffer(record: ProbabilityInput['record']): RecommendedOffer {
  if (record === undefined) return { kind: 'none' }
  const bundle = recommendationBundle(record.record)
  if (bundle === null) return { kind: 'words', words: copy.workbenchRailRecOld }
  if (!record.status.current) return { kind: 'words', words: copy.workbenchRailRecStale }
  return { kind: 'runnable', bundle }
}

/** The left picker's pick on landing: Recommended where a current saved recommendation can run, else the new what-if. */
export function landingPick(record: ProbabilityInput['record']): LeftPick {
  return recommendedOffer(record).kind === 'runnable' ? 'recommended' : 'new'
}

/** The halves, with each second line both halves carry (on the same row) said once, under both, at the full width of the
 *  two; a line only one half carries (a lever changed it: the what-if's own spending basis) stays in its half. Line by
 *  line, never all or none: a landed what-if that moves one line leaves the others shared, so its landing grows the
 *  halves by that line alone (RC4b's landed fit: all-or-none un-shared every line and ran `budget`'s handle 35 px past
 *  his window). */
export function shareRowNotes(
  alternative: HalfView,
  compared: HalfView,
  /** Both halves show your plan's own reading by construction (the empty bundle beside your plan): only then is the rule's
   *  caption said once under both (the review's H6). Never by comparing its text, which shared a caption in flight and
   *  split it into the halves at the landing, moving the page. Off, each half's rule row keeps its own caption. */
  bothPlan = false,
): {
  halves: { alternative: HalfView; compared: HalfView }
  sharedNotes?: readonly string[]
  sharedTrim?: string
  sharedRule?: { readonly id: string; readonly caption: string; readonly reserve: readonly string[] }
  sharedPrice?: { readonly id: string; readonly words: string }
} {
  // The rows pair by their kind (gap 9's U7): a rule row on one side only leaves the survivor and essentials rows paired.
  const shared: string[] = []
  for (const row of alternative.rows) {
    if (row.kind === 'rule') continue
    const other = compared.rows.find((r) => r.kind === row.kind)
    if (other === undefined) continue
    for (const n of row.notes) if (other.notes.includes(n) && !shared.includes(n)) shared.push(n)
  }
  const cmpRule = compared.rows.find((r) => r.kind === 'rule')
  const sharedRule =
    bothPlan && cmpRule?.rule !== undefined && cmpRule.notes.length === 1 ? { id: SHARED_RULE_CAPTION_ID, caption: cmpRule.notes[0]!, reserve: cmpRule.rule.captionReserve } : undefined
  const sharedPrice = bothPlan && cmpRule?.rule !== undefined && cmpRule.rule.price !== null ? { id: SHARED_RULE_CAPTION_ID, words: cmpRule.rule.price } : undefined
  if (shared.length === 0 && sharedRule === undefined && sharedPrice === undefined) return { halves: { alternative, compared } }
  const ruleRow = (r: ReadingRow): ReadingRow =>
    sharedRule !== undefined ? { ...r, notes: [] } : sharedPrice !== undefined && r.rule !== undefined ? { ...r, rule: { ...r.rule, price: null } } : r
  const strip = (h: HalfView): HalfView => ({
    ...h,
    rows: h.rows.map((r) => (r.kind === 'rule' ? ruleRow(r) : { ...r, notes: r.notes.filter((n) => !shared.includes(n)) })),
  })
  // The Essentials row's qualifier leads the row wherever both halves share it (B-L2): it qualifies the row just above.
  // Found by its row, never by its words: a plan opened in a later year has its own (`floorReadoutTrimNoteSince`).
  const trim = alternative.rows.find((r) => r.kind === 'essentials')?.notes.find((n) => shared.includes(n))
  const rest = shared.filter((n) => n !== trim)
  return {
    halves: { alternative: strip(alternative), compared: strip(compared) },
    ...(trim !== undefined ? { sharedTrim: trim } : {}),
    ...(rest.length > 0 ? { sharedNotes: rest } : {}),
    ...(sharedRule !== undefined ? { sharedRule } : {}),
    ...(sharedPrice !== undefined ? { sharedPrice } : {}),
  }
}

// ── The spending rule's row and its four facts (gap 9's U7) ────────────────────────────────────────────────────────
//
// THE RULED SEAT (council wf_5caeedc6-ba0; docs/decisions/spending-rule-council-u7-seat.md; the build spec's U7, "The
// seat as ruled"): each half whose reading carries a rule gets the rule's row FIRST in its row block. The ring over it
// reads the rule (`halfReading`), so the row gives the same side's count WITHOUT it, in the headline's grammar, and the
// caption what the rule does to spending. A count with the rule that is not lower than the
// side's own plan-as-entered count carries ONE spending level from the reading's own facts (the Honesty Hawk's veto:
// fact 1's drift where it prints below 100%, else the 1-in-10 deepest year; Floor and Ceiling always the deepest year),
// never a count of futures, never a level above the side's own spending, never a figure the screen works out; a lower count
// carries R14's words and no figure. The four facts follow, open, as the left column's last block. Every figure is the
// engine's (`reduceRuleFacts`, tagged by `summarize`), only rounded here.
//
// STILL WORKING the row is the same and the caption is not there: your plan's is the key-metric column's (below, "Still
// working: what your plan's style does"), with the one set of facts. A price stands right under the row instead.
//
// THE SIDE A SENTENCE NAMES (the review's H1): every sentence comparing the rule with spending "as entered" names THIS
// side's own run: "your plan" on your plan's own reading, "this what-if" on a what-if side, never "your plan" there (on
// this page "Your plan" is the right half, with its own count and dollars).

/** The rule's row ids, one per half: the half's ring is described by its row (R11); the shared caption's id joins it. */
const RULE_ROW_ID = { alternative: 'probability-rule-alternative', compared: 'probability-rule-compared' } as const
const SHARED_RULE_CAPTION_ID = 'probability-rule-caption-shared'

/** Every rule, for a reserve: a side that carries any style reserves both, so a style changed in flight never narrows
 *  the seat at a landing (the review's S2). */
const ALL_STYLES: readonly SpendingStyleKind[] = ['guardrails', 'floor-and-ceiling']

/** The widest figures a reserve holds: a six-figure dollar figure, the widest share words, the widest percents. */
const WIDE_DOLLARS = '999,900'
const WIDE_EXACT = '999,999'
const WIDE_FUTURES = slots.confidenceShareMore()
const WIDE_DRIFT = slots.probabilityRulePercent(99)
/** The widest a saved Floor and Ceiling lower share prints as a share of the plan (`settingShare`): two decimals, at the
 *  box's own grain (U11 round 1, C4: "87.75%" is wider than the whole percent "88%" the reserve held). */
const WIDE_SETTING = slots.probabilityRuleSettingPercent('99.99')

/** What every sentence about the rule reads from the plan: whose age, one person or two, the essentials' words, the
 *  survivor share, and which unread causes can reach this plan at all (so the reserve holds no form it never shows). */
interface RuleWordsContext {
  readonly name: string
  readonly couple: boolean
  readonly essentials: string
  /** The essentials' words take a plural verb ("your Essential lines", a budget's), not a singular one (the hold figure's). */
  readonly essentialsPlural: boolean
  readonly survivorShare: string
  readonly defaultShare: string
  readonly survivorIsDefault: boolean
  readonly holdCanBeMissing: boolean
  readonly noSavings: boolean
  /** The plan holds out-of-pocket medical above $0: the rule's base (living spending) leaves it out of every figure, so
   *  the low year names its base and fact 2 gives the medical in dollars (`medicalDollars`) where R9's line did not. A
   *  what-if cannot touch the medical, so the plan's figure is every side's. */
  readonly medical: boolean
  readonly medicalDollars: number
  /** The out-of-pocket medical card is BLANK (never $0, which a budget answers): nothing is held for medical, so a year after
   *  a run-out still has any medical inside the spending figure to pay (fact 3's opening words). */
  readonly medicalBlank: boolean
  /** The second person's name ('' where blank), or null for a household of one (Guardrails' stop sentence). */
  readonly secondName: string | null
  /** The pair law (the caption council's item 7): the two halves hold two DIFFERENT rules, decided once from the two
   *  bundles, never from the other half's landing. Each caption then leads with its own rule's measured cut count. */
  readonly pair: boolean
  /** The plan's budget lines with a last year (no repeat), as the drawer names them: the widest names fact 2's range
   *  sentence can print where those lines end (U10's small read, P-W2), for its reserve. Empty with none. */
  readonly endingNames: readonly string[]
  /** The plan's first year: all retired, the rule's start year, which a caption's rails clause can name. */
  readonly startYear: number
  /** The plan's spending stops when care begins, so a year's figures leave those futures out (no what-if changes the box). */
  readonly careStops: boolean
}

/** The rule's words' context from the answered draft: `ruleShown` (a rule's words can show on the page) gates which
 *  unread causes can reach it, `pair` is the pair law. A what-if cannot take away a budget or touch the hold figure, so
 *  the plan alone says which causes can reach a side. */
function ruleWordsContextOf(draft: ScenarioDraft, ruleShown: boolean, pair: boolean): RuleWordsContext {
  const people = draft.people
  const defaultRatio = appDefaultEraFor(CURRENT_APP_DEFAULT_VERSION)!.survivorSpendingRatio
  const noBudget = !budgetGoverns(draft.budget)
  return {
    name: (people[0]?.name ?? '').trim(),
    couple: people.length > 1,
    essentials: noBudget ? copy.probabilityRuleEssentialsHold : copy.probabilityRuleEssentialsBudget,
    essentialsPlural: !noBudget,
    // Settings, at their entry box's own grain (U11 round 1, C4), never a whole percent.
    survivorShare: slots.probabilityRuleSettingPercent(formatPercent(draft.survivorSpendingRatio)),
    defaultShare: slots.probabilityRuleSettingPercent(formatPercent(defaultRatio)),
    survivorIsDefault: draft.survivorSpendingRatio === defaultRatio,
    holdCanBeMissing: ruleShown && noBudget && !holdFigureAnswered(draft.holdFigureReal),
    noSavings: ruleShown && !overlayBuiltForRun(draft),
    medical: (draft.health.oopMedicalAnnual ?? 0) > 0,
    medicalDollars: draft.health.oopMedicalAnnual ?? 0,
    medicalBlank: draft.health.oopMedicalAnnual === undefined,
    secondName: people.length > 1 ? (people[1]?.name ?? '').trim() : null,
    pair,
    endingNames: (draft.budget ?? []).filter((line) => line.endYear !== undefined && line.everyYears === undefined).map(lineDisplayName),
    startYear: draft.startCalendarYear,
    careStops: careStopsLiving(draft),
  }
}

/** One side's rule, as its half shows it. */
type RuleSource =
  /** `pair`: the run's reading with the rule and the same run's as entered, with the rule's own facts. */
  | { readonly kind: 'read'; readonly style: SpendingStyleKind; readonly pair: RuledPair }
  | { readonly kind: 'unread'; readonly style: SpendingStyleKind; readonly cause: UnreadCause }
  | { readonly kind: 'pending'; readonly style: SpendingStyleKind }

interface RuleSide {
  readonly src: RuleSource
  /** The reading shown is your plan's own (its sentences name "your plan"), else a what-if's own run. */
  readonly isPlan: boolean
  /** A what-if's own run is the saved recommendation's: its sentences name it "Recommended", the name its picker shows
   *  (B4 of the U11 cold read: "this what-if" under a picker that says Recommended was one thing with two names). */
  readonly recommended: boolean
  readonly loading: boolean
  /** What its style costs, where this half prints a price ({@link RuleRowMeta.price}); null everywhere else. */
  readonly price: string | null
  /** The same price in the full voice wherever S1 owes one, printed or not, for the words its landing speaks: all retired a
   *  caption that names a cut prints none (it gives the cost already), and its first sentence alone left the essentials'
   *  half unheard (B5 of the U11 cold read, Recommended on `budgetguardrails`). Null where none is owed. */
  readonly spokenPrice: string | null
  /** The side's own copy holds Guardrails with the skipped raise for inflation on (pass 4: the pair caption says its count
   *  leaves those years out); false where it holds it off, another rule, or no copy applied. */
  readonly skip: boolean
  /** Floor and Ceiling's lower share from the side's own copy (`undefined` for another rule or no copy): the caption says
   *  what its pinned count leaves out only where the rule can cut at all (pass 5). */
  readonly lowerShare: number | undefined
  /** Where the side's rule starts, all retired, for its caption's rails clause ({@link RuleStartRead}). */
  readonly start: RuleStartRead
}

/**
 * What a side's caption says of the rule's start, all retired (R4 and W12 of the U11 cold read). `reacts`: the rails' first
 * clause as ruled ("Guardrails reacts to the markets"), where the start year's own check sits between its lines (a calculated start's
 * always does: its bar starts at 100%), or the style is not Guardrails. `due`: a typed starting share puts that check over
 * the cut line or under the raise line, so that move is due whatever the market does, in the start year (`year`), which is
 * the plan's first. `pending`: a typed share whose start record has not landed, so the clause is held, never guessed. The
 * record is one future's rule-lane row ({@link ruleStartOf}), the steady market's: all retired the check is the same in every
 * future, EXCEPT on a plan with a long-term care cost. Care is charged in the last years of each future's own drawn life
 * (`careCostForYear`), so a future where someone passes within the care years draws more in the first year, and a typed
 * share's first check reads that year's own draw (`spendingRule.ts`, the typed start's scale). There a cut can be due
 * where the steady row has none, and a raise the steady row has due can be missing. So `due` carries `care` (the copy
 * counts a care cost), and its sentence then names the steady market and says the first check can differ. `reacts` stays
 * as it is on purpose: it promises no first-year outcome, and the sentence it would need names a check the caption has not.
 * `fell`: a what-if in which a stock falls today, whatever its share: the rule can act on the fall in a steady market, so
 * neither the steady half nor a move credited to the share entered is said (Retirement Details says where the check starts).
 */
type RuleStartRead = { readonly kind: 'reacts' } | { readonly kind: 'fell' } | { readonly kind: 'due'; readonly move: 'cut' | 'raise'; readonly year: number; readonly care: boolean } | { readonly kind: 'pending' }

const REACTS: RuleStartRead = { kind: 'reacts' }

/** A draft's Guardrails holds a typed starting share (false for no draft, a calculated start, or another rule). */
const typedStartOf = (d: ScenarioDraft | null): boolean => d?.spendingStyle?.style === 'guardrails' && typeof d.spendingStyle.startingRate === 'number'

/** A side's {@link RuleStartRead}: `reacts` where its copy holds no typed share; else read off its rule lane's steady rows,
 *  current ones only (`updating` rows are an older answer's), and `pending` until they land. */
function startReadOf(copyDraft: ScenarioDraft | null, steady: PartView<RuleYield> | undefined): RuleStartRead {
  if (!typedStartOf(copyDraft)) return REACTS
  if (steady?.kind !== 'ready' || steady.updating || steady.value.kind !== 'rows') return { kind: 'pending' }
  const start = ruleStartOf(steady.value.rows)
  if (start === undefined || start.sits === 'between') return REACTS
  return { kind: 'due', move: start.sits, year: yearOf(steady.value.meta, start.row), care: planCountsCare(copyDraft?.longTermCareByPerson) }
}

/** What a side's own copy says of its rule beyond the reading: Guardrails' skip, Floor and Ceiling's lower share, where its
 *  rule starts. */
type SideCopy = Pick<RuleSide, 'skip' | 'lowerShare' | 'start'>

/** A draft's Guardrails skips the raise for inflation (false for no draft, another rule, or the skip off). */
const skipOf = (d: ScenarioDraft | null): boolean => d?.spendingStyle?.style === 'guardrails' && d.spendingStyle.skipInflationAfterLoss

const styleOfSource = (src: RuleSource): SpendingStyleKind => src.style
/** Still working: the two readings are one stop year's odds, not the all-retired run's. */
const isStopYear = (pair: RuledPair): boolean => pair.ruled.kind === 'offset'
/** The side a rule sentence names: your plan's own reading, the saved recommendation's run, or a what-if's. */
const selfOf = (r: Pick<RuleSide, 'isPlan' | 'recommended'>): string =>
  r.isPlan ? copy.probabilityRuleSelfPlan : r.recommended ? copy.probabilityRuleSelfRecommended : copy.probabilityRuleSelfWhatIf

/** A dollar figure on a $100 grain, so a pair never disagrees with the percent printed beside it (the review's H9). */
const hundredDollars = (v: number): string => formatEnteredDollar(Math.round(v / 100) * 100)

/** A plan figure printed exact to the dollar (the limit and the plan it is read against). */
const exactDollars = (v: number): string => formatEnteredDollar(Math.round(v))

/** The low year sits on a limit the engine flagged from what that year SPENT (the caption council's item 3b). A pick that
 *  ran out (the run-out population council, 2026-12-13) takes the pinned form wherever a funded year met a limit: the
 *  engine hands that limit's figures exactly then. Fact 2 and the sooner date's spending price read it; the caption of a
 *  pick that ran out leads with the run-out lead instead (the ran-out caption council, {@link priceFigure}). */
const onLimit = (d: RuleDeepest): boolean => (d.ranOut === true ? d.limit !== undefined : d.atLimit !== 'none')

/** The 1-in-10 low year OFF a limit: its pair on a $100 grain, and a pair that would print alike prints exact (insight
 *  174's pair rule); the base named where the plan holds medical. A true percentile ("1 of 10 … or less") wherever the
 *  futures at or below its level read as the nearest rank does; where a tie makes them read otherwise (pass 3, the
 *  review's blocker 4), their measured count in its place. Either way, for a couple, whose the representative's dollars
 *  are is said beside the DOLLARS, the two of you's or one of you's (pass 3b, the six-lens review's sentences S4, for the
 *  tie; pass 4, the Caddie's re-read, for the percentile: beside the share it read as a cut only the survivor takes).
 *  `pair`: the pair law's depth sentence, after its count (never "With <rule>," again). Where any future of the side's
 *  rule pass runs out (the run-out population council, wf_a4311f41-1e3, 2026-12-13), the engine ranks each below every
 *  funded level and counts it at or below (`reduceRuleFacts`), so these rank forms say "run out of money or". */
function offLimitWords(rule: string, self: string, d: RuleDeepestLevel, facts: SpendingRuleFacts, ctx: RuleWordsContext, pair: boolean): string {
  const runOuts = facts.runOuts > 0
  const grained = [hundredDollars(d.ruleLiving), hundredDollars(d.planLiving)] as const
  const dollars = grained[0] === grained[1] ? [formatEnteredDollar(Math.round(d.ruleLiving)), formatEnteredDollar(Math.round(d.planLiving))] : grained
  const base = !ctx.couple ? null : d.alone === true ? 'alone' : 'couple'
  const tie = lowYearTie(d, facts.futures)
  if (tie !== null) {
    return slots.probabilityRuleDeepestTie(pair ? null : rule, tie.words, tie.plural, shareOfPlan(d.ratio), self, dollars[0], dollars[1], base, ctx.medical, runOuts)
  }
  return pair
    ? slots.probabilityRulePairWorst(shareOfPlan(d.ratio), self, dollars[0], dollars[1], base, ctx.medical, runOuts)
    : slots.probabilityRuleDeepest(rule, shareOfPlan(d.ratio), self, dollars[0], dollars[1], base, ctx.medical, runOuts)
}

/** Measured ruling 4 (b9-100, U10's C-H1): right after a count of futures with "at least one year" on a limit, the typical
 *  number of years such a future spends there, with its leading space: the engine's median over exactly the futures that
 *  count names (`SpendingRuleFacts.yearsOnLimitMedian`, `reduceRuleFacts`), rounded to whole years (a median of two
 *  middle counts can end in .5, which rounds up: `Math.round`). '' where no future is on a limit (the engine leaves the
 *  median out exactly then). It speaks of the limit its count names (U10's small read, P-W1, {@link yearsLimitOf}), in full
 *  at a median of one year and as "there" past it; `limit` overrides that where the count before it names its lowest
 *  spending (the pair's lead). */
function yearsOnLimitOf(facts: SpendingRuleFacts, ctx: RuleWordsContext, limit: YearsLimit = yearsLimitOf(facts)): string {
  const m = facts.yearsOnLimitMedian
  return facts.yearOnLimitFutures > 0 && m !== undefined ? ` ${slots.probabilityRuleYearsOnLimit(Math.max(1, Math.round(m)), limit, ctx.essentials)}` : ''
}

/** The years tail at its widest, for a reserve: two digits, the limit's words a pinned lead can be followed by (an
 *  "either" lead by its lowest spending or, where no share is read, its lower limit: the longer of the two). A median of
 *  one year names the limit in full, so on a hold figure's long words it is the wider form. */
const wideYears = (limit: YearsLimit, ctx: RuleWordsContext): string => ` ${longest([99, 1].map((years) => slots.probabilityRuleYearsOnLimit(years, limit, ctx.essentials)))}`
const leadYears = (lead: RulePinnedForm['lead'], ctx: RuleWordsContext): string => wideYears(lead.kind === 'either' ? 'lowest' : lead.kind, ctx)

/** U10's walk, C-W3: Guardrails' count of futures at the essentials, in fact 2 beside its count of cuts, where its skipped
 *  raise for inflation is on, says a skip alone can bring a year there (with its leading space). '' for Floor and Ceiling
 *  or the skip off. */
const skipToEssentialsOf = (style: SpendingStyleKind, skip: boolean, ctx: RuleWordsContext): string =>
  style === 'guardrails' && skip ? ` ${slots.probabilityRuleSkipToEssentials(ctx.essentials)}` : ''

/** A base's figures as the pinned sentence prints them, each exact to the dollar. */
const figuresOf = (b: RuleLimitBase | undefined): RuleLimitFigures | null =>
  b === undefined ? null : { limitLow: exactDollars(b.limitLow), limitHigh: exactDollars(b.limitHigh), planLow: exactDollars(b.planLow), planHigh: exactDollars(b.planHigh) }

/** What the pinned sentence names, from the engine's `deepest.limit`, read over the years its count includes (passes 3 to
 *  3c): the limit (Floor and Ceiling's lower limit where every counted year met it, the essentials where every one met
 *  them, else both, "whichever is higher"), its percent from the engine's `lowerRatio` wherever a counted year met the
 *  lower limit, and each base's figures, never withheld because something moves (the six-lens review's S1, F1, F2, F5).
 *  The screen divides nothing. */
function pinnedFormOf(style: SpendingStyleKind, d: Pick<RuleDeepest, 'limit'>, self: string, ctx: RuleWordsContext): RulePinnedForm {
  const lim = d.limit
  const couple = figuresOf(lim?.couple)
  const alone = figuresOf(lim?.alone)
  const present = [lim?.couple, lim?.alone].filter((b): b is RuleLimitBase => b !== undefined)
  const thatYear = [couple, alone].some((f) => f !== null && f.planLow !== f.planHigh)
  const share = lim?.lowerRatio === undefined ? null : settingShare(lim.lowerRatio)
  const kinds = new Set(present.map((b) => b.kind))
  const lead: RulePinnedForm['lead'] =
    style === 'guardrails'
      ? { kind: 'essentials', cut: false, essentials: ctx.essentials }
      : kinds.size === 1 && kinds.has('lower') && share !== null
        ? { kind: 'lower', share, self, thatYear }
        : kinds.size === 1 && kinds.has('essentials')
          ? { kind: 'essentials', cut: true, essentials: ctx.essentials }
          : { kind: 'either', share, self, essentials: ctx.essentials, thatYear }
  return { lead, couple, alone, twoPeople: ctx.couple }
}

/** Some base's limit prints as a range: its dollars move with the year. */
const formRanged = (f: RulePinnedForm): boolean => [f.couple, f.alone].some((b) => b !== null && b.limitLow !== b.limitHigh)

/** The low year ON a limit (the caption council's item 2, amending the seat council's item 2; passes 3 and 3b): the
 *  engine's count of futures with ANY year on a limit (the population "have a year cut to" names, in either base), the
 *  limit it names, and each base's dollars. Never "1 of 10", "or less" or "or further". `rule` null: the pair law's second
 *  sentence. */
function pinnedWords(rule: string | null, self: string, d: Pick<RuleDeepest, 'limit'>, facts: SpendingRuleFacts, ctx: RuleWordsContext, any: RuleAnyCut | null = null): string {
  const share = futuresOf(facts.yearOnLimitFutures, facts.futures)
  // Its count is of futures with at least one year on a limit: the typical number of years follows it (measured ruling 4).
  // Floor and Ceiling's count of futures with any year cut leads it, where `any` holds it (U10's second read, B-H5).
  return `${slots.probabilityRulePinned(rule, share.words, share.plural, pinnedFormOf(facts.style, d, self, ctx), ctx.medical, any)}${yearsOnLimitOf(facts, ctx)}`
}

/** Fact 2's sentence after a pinned form whose limit's dollars move with the year (pass 3b): named for each limit whose own
 *  dollars moved among the counted years, as printed (pass 3c, the 3b verification's sentences N3: the essentials are
 *  never said to change where they held one figure); neither moved, and the range is which of the two was higher. Never
 *  where only the plan moves (the caller prints it after a ranged form only). Where only the lower limit moved and the
 *  side's own budget lines that end are all that moves its spending (`ends`, U10's small read, P-W2), it says when its
 *  dollars step down and which lines end then, in place of "from year to year". */
function limitMovesOf(lim: RuleLimitsMet | undefined, ctx: RuleWordsContext, ends: readonly BudgetLineEnd[] | null): string {
  const bases = [lim?.couple, lim?.alone].filter((b): b is RuleLimitBase => b !== undefined)
  const moved = (s: RuleLimitSpan | undefined) => s !== undefined && exactDollars(s.low) !== exactDollars(s.high)
  const lower = bases.some((b) => moved(b.lower))
  const essentials = bases.some((b) => moved(b.essentials))
  if (lower && !essentials && ends !== null) return slots.probabilityRuleLimitMovesEnds(ends.map((e) => e.name), ends.map((e) => e.lastYear))
  // Neither moved and the lines that end are all that moves the spending: the switch is that one step (U11 round 1, C3).
  if (!lower && !essentials && ends !== null) return slots.probabilityRuleLimitMovesEndsSwitch(ends.map((e) => e.name), ends.map((e) => e.lastYear))
  return slots.probabilityRuleLimitMoves(lower && essentials ? 'both' : lower ? 'lower' : essentials ? 'essentials' : 'switch', ctx.essentials, ctx.essentialsPlural)
}

/** Every moves sentence a ranged pinned form's lead can be followed by, for the reserve: the lead's own limit, or (the
 *  "whichever is higher" lead) any of the four; and where the lower limit's can be the line-ends form (P-W2), that form
 *  with the plan's own lines that end, each at its own four-digit year (a what-if's copy keeps the plan's lines' names),
 *  and on the "whichever is higher" lead the switch's line-ends twin too (U11 round 1, C3). */
const movesReserve = (lead: RulePinnedForm['lead'], ctx: RuleWordsContext): string =>
  longest([
    ...(lead.kind === 'lower' ? (['lower'] as const) : lead.kind === 'essentials' ? (['essentials'] as const) : (['lower', 'essentials', 'both', 'switch'] as const)).map((w) =>
      slots.probabilityRuleLimitMoves(w, ctx.essentials, ctx.essentialsPlural),
    ),
    ...(lead.kind !== 'essentials' && ctx.endingNames.length > 0 ? [slots.probabilityRuleLimitMovesEnds(ctx.endingNames, ctx.endingNames.map((_, i) => 2090 + i))] : []),
    // The switch's line-ends twin (U11 round 1, C3), where the lead can switch (the "whichever is higher" lead).
    ...(lead.kind === 'either' && ctx.endingNames.length > 0 ? [slots.probabilityRuleLimitMovesEndsSwitch(ctx.endingNames, ctx.endingNames.map((_, i) => 2090 + i))] : []),
  ])

/** The low year's sentence: pinned on a limit, else off one. Fact 2's tail and the caption's figure. A pick that ran out
 *  with no funded year on a limit has no low year: null (the run-out population council routes fact 2 to end after its cut
 *  count there, and the caption to fact 3's run-out count, {@link ranOutFigure}). */
function lowWords(rule: string, self: string, d: RuleDeepest, facts: SpendingRuleFacts, ctx: RuleWordsContext): string | null {
  if (onLimit(d)) return pinnedWords(rule, self, d, facts, ctx)
  return d.ranOut === true ? null : offLimitWords(rule, self, d, facts, ctx, false)
}

/** Fact 3's own count of futures that run out, in its own slot (the caption's run-out words come from fact 3's). */
function ranOutFigure(facts: SpendingRuleFacts, rule: string): string {
  const runOuts = futuresOf(facts.runOuts, facts.futures)
  return slots.probabilityRuleFactRunOuts(runOuts.words, runOuts.plural, rule)
}

/** The 1-in-10 pick ran out (at least 1 in 10 futures run out under the rule; `reduceRuleFacts` ranks every run-out below
 *  every funded level): the caption then leads with the run-out lead, in every branch (the single, the pair, the drift). */
const ranOutPick = (facts: SpendingRuleFacts): boolean => facts.deepest?.ranOut === true

/** The typical share a caption can open on: Guardrails', where fact 1 prints one below 100% (U6, R10: the caption's drift
 *  follows fact 1, so a population half or more run out never reaches the caption as a typical share). */
const captionDrift = (facts: SpendingRuleFacts) => (facts.style === 'guardrails' ? driftBelowPlan(facts.drift) : null)

/** No typical share below the side's own spending and no 1-in-10 low year either, which leaves the caption its never-below
 *  sentence ({@link spendingPrice}'s last). */
const neverBelow = (facts: SpendingRuleFacts): boolean => captionDrift(facts) === null && facts.deepest === undefined

/** THE RUN-OUT LEAD (the ran-out caption council, wf_8992970e-325, 2026-12-14): fact 3's count of futures that run out,
 *  then its after-run-out clause, with no dollar colon and no timing split. The essentials sentence stays in fact 2
 *  (the 1-in-10 pick ran out, so the caption's price is a run-out, and the decade at the essentials is the milder
 *  outcome by the engine's own ranking); the caption closes on {@link slots.probabilityRuleReactsShort}, and the steady
 *  half moves into fact 3. The clause says what fact 3's opening says, short of its list (the year after a run-out's U6,
 *  R9: no dollars, in the old stopgap's room), printed whether or not fact 3 has a figure: it is true of any run-out. */
function runOutLead(facts: SpendingRuleFacts, rule: string): string {
  return `${ranOutFigure(facts, rule)} ${copy.probabilityRuleRunOutClause}`
}

/** The clause at its widest, for the reserves: fact 1 can be read at either person's 90. */
const wideDriftWhen = (ctx: RuleWordsContext): string => longest([driftWhen(ctx, { person: 0, age: 90 }), ...(ctx.couple ? [driftWhen(ctx, { person: 1, age: 90 })] : [])])

/** The hold figure covers the medical, so every figure printed beside it is the hold less the medical. A budget's lines never
 *  hold it. */
const medicalHeldApart = (ctx: RuleWordsContext): boolean => !ctx.essentialsPlural && ctx.medical

/** One base of fact 3's figure (the year after a run-out's U6, R9) as its column prints it, every figure from the engine's
 *  block (`SpendingRuleFacts.afterRunOut`). */
interface AfterRunOutWords {
  /** Whose years: 'couple' while both of a couple live, 'alone' once one is on their own, null for a household of one. */
  readonly base: 'couple' | 'alone' | null
  /** The median living paid, or null where it is nothing at the cent. */
  readonly paid: string | null
  /** The essentials in those same years (two ends where they move with the year). */
  readonly essentials: { readonly low: string; readonly high: string }
  /** The printed `paid` is under them: the row that sets the two together shows. */
  readonly under: boolean
  /** So is the median itself, never by the printed grain alone: the sentence that says so shows. */
  readonly underSaid: boolean
  /** The median living as entered over the same years: what the plan has for them, never what it spent. */
  readonly plan: string
  /** The base's futures, a share of every future (its population, insight 141). */
  readonly futures: string
  /** The futures with a year that left nothing for living; null where none has one. */
  readonly nothing: string | null
  /** The years in which the same future's money had run out on the plan without the style too; null where none. */
  readonly enteredOut: RuleYearsShare | null
}

const upperFirst = (s: string): string => `${s.charAt(0).toUpperCase()}${s.slice(1)}`

/** A count of futures as a table's cell says it, "futures" left to the row or column that names them. */
const futuresCell = (count: number, n: number): string => {
  const s = futuresOf(count, n)
  return slots.probabilityRuleRunOutsPart(s.kind, s.n)
}

/** A base of fact 3's figure in its words ({@link AfterRunOutWords}): the engine's two medians, the paid one on a $100
 *  grain (one under $50 that is not nothing at the cent prints its whole dollars, never "about $0"). The figure is set beside
 *  those same years' essentials (`essentialsLow`, `essentialsHigh`, never the whole run's span: an essential line that ended
 *  before any run-out is in none of them) where what PRINTS is under their lowest, so it is true of every year. Never where
 *  the essentials are $0. */
function afterRunOutBase(b: RuleAfterRunOutBase, base: AfterRunOutWords['base'], n: number): AfterRunOutWords {
  const cents = Math.round(b.livingPaid * 100)
  const printed = cents <= 0 ? 0 : Math.round(b.livingPaid / 100) === 0 ? Math.max(1, Math.round(b.livingPaid)) : Math.round(b.livingPaid / 100) * 100
  const under = printed < Math.floor(b.essentialsLow + 1e-6)
  /** A count of the base's years in share kinds over them; null where none. */
  const years = (count: number): RuleYearsShare | null => (count > 0 ? (({ kind, n: share }) => ({ kind, n: share }))(runOutShare(count, b.years)) : null)
  return {
    base,
    paid: cents <= 0 ? null : formatEnteredDollar(printed),
    essentials: { low: floorDollars(b.essentialsLow), high: floorDollars(b.essentialsHigh) },
    under,
    underSaid: under && b.livingPaid < b.essentialsLow,
    plan: hundredDollars(b.livingEntered),
    futures: futuresCell(b.futures, n),
    nothing: years(b.yearsWithNothing) === null ? null : futuresCell(b.futuresWithNothing, n),
    enteredOut: years(b.yearsEnteredOut),
  }
}

/** FACT 3'S FIGURE (the year after a run-out's U6, R9): each base the engine's block holds, the two of you's first, one of
 *  you's second ('couple' is a household of one's only base, whose column says "For you"). Empty where the block is absent or
 *  holds neither base: fact 3 then keeps its counts alone. Every figure is the engine's (`facts.afterRunOut`), none worked
 *  out here. */
function afterRunOutBases(facts: SpendingRuleFacts, ctx: RuleWordsContext): readonly AfterRunOutWords[] {
  const a = facts.runOuts > 0 ? facts.afterRunOut : undefined
  if (a === undefined) return []
  return [
    ...(a.couple !== undefined ? [afterRunOutBase(a.couple, ctx.couple ? 'couple' : null, facts.futures)] : []),
    ...(a.alone !== undefined ? [afterRunOutBase(a.alone, 'alone', facts.futures)] : []),
  ]
}

/** What a year after a run-out can spend and, where at least half of them spend nothing or less than the essentials, that: the
 *  bad news in words, over its table. Said once where it holds of both bases, else each base by name. '' with no base. */
function afterRunOutWords(bases: readonly AfterRunOutWords[], ctx: RuleWordsContext): string {
  if (bases.length === 0) return ''
  const stateOf = (b: AfterRunOutWords): 'nothing' | 'under' | null => (b.paid === null ? 'nothing' : b.underSaid ? 'under' : null)
  const half = (b: AfterRunOutWords, who: AfterRunOutWords['base']): string => {
    const state = stateOf(b)
    if (state === null) return ''
    if (state === 'nothing') return ` ${slots.probabilityRuleAfterRunOutHalf(who, null)}`
    return ` ${slots.probabilityRuleAfterRunOutHalf(who, ctx.essentials)}${medicalHeldApart(ctx) ? ` ${copy.probabilityRuleAfterMedicalApart}` : ''}`
  }
  const same = bases.every((b) => stateOf(b) === stateOf(bases[0]!))
  const said = same ? half(bases[0]!, null) : bases.map((b) => half(b, b.base)).join('')
  return `${ctx.medicalBlank ? copy.probabilityRuleAfterRunOutHeadMedicalBlank : copy.probabilityRuleAfterRunOutHead}${said}`
}

/** The years after a run-out, a column a base. A row stands where any base has its fact; the other base's cell then gives its
 *  own share, a count of none as "fewer than 1" (R14). `date`: the date route's pairing year, null on the retired route. */
function afterRunOutTable(bases: readonly AfterRunOutWords[], ctx: RuleWordsContext, self: string, rule: string, date: number | null): FactTable {
  const none: RuleYearsShare = { kind: 'fewer', n: undefined }
  const row = (id: string, name: string, cell: (b: AfterRunOutWords) => string, more: Partial<FactTableRow> = {}): FactTableRow => ({ id, name, cells: bases.map(cell), ...more })
  return {
    id: 'after-run-out',
    heads: [
      copy.probabilityRuleAfterYears,
      ...bases.map((b) => (b.base === 'couple' ? copy.probabilityRuleAfterCouple : b.base === 'alone' ? copy.probabilityRuleAfterAlone : copy.probabilityRuleAfterOne)),
    ],
    rows: [
      row('half', copy.probabilityRuleAfterHalf, (b) => slots.probabilityRuleAfterPaid(b.paid), { strong: true }),
      ...(bases.some((b) => b.under) ? [row('essentials', upperFirst(ctx.essentials), (b) => slots.probabilityRuleAfterEssentials(b.essentials.low, b.essentials.high), medicalHeldApart(ctx) ? { detail: copy.probabilityRuleAfterMedical } : {})] : []),
      row('plan', slots.probabilityRuleAfterPlan(self), (b) => slots.probabilityRuleAfterDollars(b.plan)),
      row('futures', copy.probabilityRuleAfterFutures, (b) => b.futures, bases.length > 1 ? { detail: copy.probabilityRuleAfterFuturesBoth } : {}),
      ...(bases.some((b) => b.nothing !== null)
        ? [row('nothing-futures', copy.probabilityRuleAfterNothingFutures, (b) => b.nothing ?? futuresCell(0, 1))]
        : []),
      ...(bases.some((b) => b.enteredOut !== null) ? [row('without', slots.probabilityRuleAfterEnteredOut(rule, date), (b) => slots.probabilityRuleYearsShare(b.enteredOut ?? none))] : []),
    ],
  }
}

/** THE PRICE FIGURE. One rule on the page (the seat council's item 2, as amended): fact 1's drift where it prints below
 *  100% (Guardrails; a drift that rounds to 100% is no price, the review's H5), else the 1-in-10 low year (Floor and
 *  Ceiling always), pinned on a limit or off one, else the plain sentence that the rule never went below the side's own
 *  spending there. Two DIFFERENT rules on the halves (the pair law, item 7): each leads with a measured count of its own
 *  rule's cuts (Guardrails: every future with a cut, the after-death window included, pass 3), then its worst-1-in-10
 *  depth (Floor and Ceiling's pinned form is both at once), so a measured count sits beside a measured count; the drift
 *  moves to the difference cell. `side.skip`: the side's Guardrails skips the raise for inflation, which its pair count
 *  leaves out, said in the count's sentence (pass 4). Floor and Ceiling's pinned count is followed by what it leaves out
 *  (pass 5, the second panel: under the fold, beside Guardrails' every-cut count, it read as "the rest are never cut"), on
 *  fact 2's gate (`cutLessShown`).
 *  THE RUN-OUT RULE, tested first in every branch (the ran-out caption council, wf_8992970e-325): where the 1-in-10 pick
 *  ran out, the figure is the run-out lead ({@link runOutLead}), after the pair's cut count on the pair; the caption then
 *  closes on the short tail ({@link captionTail}). */
function priceFigure(facts: SpendingRuleFacts, ctx: RuleWordsContext, self: string, side: SideCopy): string {
  const name = styleName(facts.style)
  const d = facts.deepest
  // The run-out population council: the never-below sentence says the 9 in 10 never run out either, where any does.
  const runOuts = facts.runOuts > 0
  // Floor and Ceiling's count of futures with any year cut leads its count on a limit, in the same sentence (U10's second
  // read, B-H5). It took the place of pass 5's "A year cut by less than that is not counted here.", on that sentence's own
  // gate: the counts' own words now say it (the first count holds such a year), within the frame the caption has.
  const any = anyCutOf(facts, side.lowerShare)
  if (ctx.pair) {
    // Floor and Ceiling's "a year at its lowest spending": the futures that SPENT at one of its limits (pass
    // 3b), never its bound events; its typical number of years there follows the count (measured ruling 4), and its
    // count of futures with any year cut leads it (B-H5).
    const cut = futuresOf(facts.style === 'guardrails' ? (facts.anyCutFutures ?? facts.cutFutures) : facts.yearOnLimitFutures, facts.futures)
    const pairCut =
      facts.style === 'floor-and-ceiling' && any !== null
        ? slots.probabilityRulePairCuts(name, cut.words, cut.plural, facts.style, false, any)
        : slots.probabilityRulePairCuts(name, cut.words, cut.plural, facts.style, facts.style === 'guardrails' && side.skip)
    // Its typical years name what its count names, its lowest spending (U10's small read, P-W1).
    const lead = `${pairCut}${facts.style === 'floor-and-ceiling' ? yearsOnLimitOf(facts, ctx, 'lowest') : ''}`
    // The run-out rule first: the cut count, then the run-out lead (the council's "On the pair").
    if (ranOutPick(facts)) return `${lead} ${runOutLead(facts, name)}`
    if (facts.style === 'floor-and-ceiling' && d !== undefined && onLimit(d)) return pinnedWords(name, self, d, facts, ctx, any)
    if (d === undefined) return `${lead} ${slots.probabilityRuleNeverBelow(name, self, runOuts)}`
    if (onLimit(d)) return `${lead} ${pinnedWords(null, self, d, facts, ctx)}`
    return `${lead} ${d.ranOut === true ? ranOutFigure(facts, name) : offLimitWords(name, self, d, facts, ctx, true)}`
  }
  if (ranOutPick(facts)) return runOutLead(facts, name)
  return spendingPrice(facts, ctx, self, side)
}

/** THE SPENDING PRICE, off the pair law and before the run-out rule: fact 1's drift where it prints below 100%
 *  (Guardrails), else the 1-in-10 low year pinned on a limit or off one, else the never-below sentence. The caption's
 *  figure wherever the 1-in-10 pick did not run out. */
function spendingPrice(facts: SpendingRuleFacts, ctx: RuleWordsContext, self: string, side: SideCopy): string {
  const name = styleName(facts.style)
  const d = facts.deepest
  const drift = captionDrift(facts)
  if (drift !== null) return slots.probabilityRuleDrift(name, shareOfPlan(drift.ratio), self, driftWhen(ctx, drift))
  if (d !== undefined && onLimit(d)) return pinnedWords(name, self, d, facts, ctx, anyCutOf(facts, side.lowerShare))
  if (d !== undefined) return lowWords(name, self, d, facts, ctx) ?? ranOutFigure(facts, name)
  return slots.probabilityRuleNeverBelow(name, self, facts.runOuts > 0)
}

/** A caption's tail after its figure: the rails' two clauses whole, or, where the figure is a run-out lead, the short
 *  tail (the steady half moves into fact 3, {@link factsOf}); then the pointer to the facts. The first clause follows where
 *  the rule starts ({@link RuleStartRead}): "Guardrails reacts to the markets" only where the start sits between the lines; a move
 *  due whatever the market does where a typed share puts it over the cut line or under the raise line; the short tail on a
 *  what-if in which a stock falls today; nothing while that
 *  record is in flight. Never "only the markets fire a cut". `rule`: the style's name, which each clause opens on or gives
 *  the move to, since the sentence before it can be of one future. */
const captionTail = (rule: string, ranOutLed: boolean, pointer: string, start: RuleStartRead): string => {
  const rails =
    start.kind === 'pending'
      ? null
      : start.kind === 'due'
        ? slots.probabilityRuleStartDue(rule, start.move, start.year, !ranOutLed, start.care)
        : ranOutLed || start.kind === 'fell'
          ? slots.probabilityRuleReactsShort(rule)
          : slots.probabilityRuleReacts(rule)
  return ` ${rails === null ? '' : `${rails} `}${pointer}`
}

/** Every tail a caption can end on, at its widest, for the reserves: the rails' clause as ruled, and where a draft of the
 *  side holds a typed starting share, each move due in the plan's first year (Guardrails' own: no other style has a typed
 *  start). */
const tailsReserve = (rule: string, ranOutLed: boolean, ctx: RuleWordsContext, w: ReserveWidths): string[] => [
  captionTail(rule, ranOutLed, pointerOf(ctx), REACTS),
  ...(w.typedStart ? (['cut', 'raise'] as const).map((move) => captionTail(copy.spendStyleGuardrails, ranOutLed, pointerOf(ctx), { kind: 'due', move, year: ctx.startYear, care: w.care })) : []),
]

/** Floor and Ceiling's count of futures with ANY funded year cut, by any amount (U10's second read, B-H5): section E's
 *  `yearBelowPlanFutures`, which on Floor and Ceiling counts exactly that (its multiplier under 1 with a cent or more
 *  cuttable; never on Guardrails, where a skipped raise alone puts a year under the plan). Printed BEFORE its count of
 *  futures on a limit, on that count's own gate (`cutLessShown`: the rule can cut and the count is not a count of none),
 *  where it then stands in for the "cut by less" sentence's job. Null anywhere else. */
function anyCutOf(facts: SpendingRuleFacts, lowerShare: number | undefined): RuleAnyCut | null {
  if (facts.style !== 'floor-and-ceiling' || !cutLessShown(facts, lowerShare)) return null
  const f = futuresOf(facts.yearBelowPlanFutures, facts.futures)
  return { futures: f.words, plural: f.plural }
}

/** {@link anyCutOf} at its widest words, for the reserves. */
const WIDE_ANY: RuleAnyCut = { futures: WIDE_FUTURES, plural: true }

const pointerOf = (ctx: RuleWordsContext): string => (ctx.couple ? copy.probabilityRuleFactsBelowCouple : copy.probabilityRuleFactsBelowSingle)

/** The floor R9's line promises names, from the side's OWN draft (a what-if's copy can move a budget's lines): the words
 *  that name it (a budget's essentials, or the part of the spending that can’t be cut, past any medical), the medical said
 *  apart (its figure where above $0, else null), and whether it steps down once one of a couple is on their own (a budget's
 *  essential lines not all held whole, or a hold figure under a survivor share below 100%). Never its DOLLARS (pass 5):
 *  the draft's hold figure is not what the engine holds where the spending sits below it (`cashTermsForYear` holds the
 *  lower of the two), so the figures are the reading's own ({@link promiseOf}). Null where the hold figure is not answered
 *  (the rule is unread then). The draft's own figure is worked in the test that pins it agrees with the engine's where
 *  the spending is at or above the hold (U11 round 1, C6: no page read it here). */
export function ruleFloorOf(d: ScenarioDraft): { readonly words: string; readonly medical: number | null; readonly alone: boolean } | null {
  // A couple whose spending steps down once one of them is on their own (a share of 100% steps nothing down).
  const sharesDown = d.people.length > 1 && d.survivorSpendingRatio < 1
  const entered = d.health.oopMedicalAnnual
  const medical = entered !== undefined && entered > 0 ? entered : null
  if (budgetGoverns(d.budget)) {
    return {
      words: copy.probabilityRuleEssentialsBudget,
      medical,
      alone: sharesDown && d.budget.some((line) => line.tier === 'essentials' && !isSurvivorSticky(line)),
    }
  }
  const hold = d.holdFigureReal
  if (!holdFigureAnswered(hold)) return null
  return { words: medical === null ? copy.probabilityRuleEssentialsHold : copy.probabilityRuleEssentialsHoldPastMedical, medical, alone: sharesDown }
}

/** A floor in whole dollars, FLOORED, never rounded (pass 5): a "never less than" figure must never print above the
 *  engine's (an odd-dollar line printed $38,001 over $38,000.75). The nudge keeps a float a hair under a whole dollar on
 *  that dollar. */
const floorDollars = (v: number): string => formatEnteredDollar(Math.floor(v + 1e-6))

/** R9's figures for a side, from the reading the group shows (passes 4 and 5): the floor with everyone living
 *  (`SpendingRuleFacts.coupleEssentials`; a household of one's sits there) and, where the draft says it steps down, the
 *  one-person floor (`survivorEssentials`), each a figure only where its lowest and highest over the rule's years print
 *  alike. Null where the side has no draft words, or the couple's floor moves or is absent: the line then keeps its
 *  words. A floor of $0 prints as $0 (U11 round 3): a hold at or under the medical, which a later Medical edit can make
 *  (KTD13), leaves nothing held past the medical, and the bare promise would read as a floor the engine no longer keeps.
 *  The one-person figure that moves leaves the step-down in words. */
function promiseOf(d: ScenarioDraft | null, facts: SpendingRuleFacts): { readonly words: string; readonly couple: string; readonly alone: string | null; readonly steps: boolean; readonly medical: number | null } | null {
  const floor = d === null ? null : ruleFloorOf(d)
  const ce = facts.coupleEssentials
  if (floor === null || ce === undefined || floorDollars(ce.low) !== floorDollars(ce.high)) return null
  const se = facts.survivorEssentials
  const alone = floor.alone && se !== undefined && floorDollars(se.low) === floorDollars(se.high) ? floorDollars(se.low) : null
  return { words: floor.words, couple: floorDollars(ce.low), alone, steps: floor.alone, medical: floor.medical }
}

/** R9's floor where its dollars move with the year (U10's second read, B-W11): the engine's own floor with everyone living
 *  (`coupleEssentials`), its lowest and highest, where they print apart ($0 included, as {@link promiseOf}), and the one-person
 *  floor's (`survivorEssentials`) where the draft says it steps down; null wherever {@link promiseOf} has one figure, or
 *  there is no floor to read. */
function promiseRangeOf(d: ScenarioDraft | null, facts: SpendingRuleFacts): Parameters<typeof slots.probabilityRuleNeverAsksRange> | null {
  const floor = d === null ? null : ruleFloorOf(d)
  const ce = facts.coupleEssentials
  if (floor === null || ce === undefined || floorDollars(ce.low) === floorDollars(ce.high)) return null
  const se = facts.survivorEssentials
  const alone = floor.alone && se !== undefined ? { low: floorDollars(se.low), high: floorDollars(se.high) } : null
  const medical = floor.medical === null ? null : formatEnteredDollar(Math.round(floor.medical))
  return [styleName(facts.style), floor.words, floorDollars(ce.low), floorDollars(ce.high), floor.alone, alone, medical]
}

/** COUNCIL E'S Q1: after the promise's dollars, what a year after the money has run out typically spends on living, so the
 *  floor's dollars never stand as the bottom. Fact 3's own figure ({@link afterRunOutBase}: the engine's median, its grain):
 *  one of you on your own where the reading holds those years, else its one base; a household of one's sit in the first
 *  base, said with no base words. Null where it holds none. */
function promiseAfterOf(facts: SpendingRuleFacts, ctx: RuleWordsContext): string | null {
  const a = facts.afterRunOut
  const at = !ctx.couple
    ? a?.couple !== undefined
      ? { b: a.couple, base: null }
      : null
    : a?.alone !== undefined
      ? { b: a.alone, base: 'alone' as const }
      : a?.couple !== undefined
        ? { b: a.couple, base: 'couple' as const }
        : null
  return at === null ? null : slots.probabilityRulePromiseAfter(at.base, afterRunOutBase(at.b, at.base, facts.futures).paid)
}

/** R9's line for a side: its figures where {@link promiseOf} has them, its range where the floor moves with the year
 *  ({@link promiseRangeOf}), else today's words; on Floor and Ceiling, its lower limit placed above the floor where
 *  {@link lowerAboveOf} can say so. The figure and range forms end on what a year after a run-out spends
 *  ({@link promiseAfterOf}); today's words, with no dollars, do not. */
function neverAsksOf(style: SpendingStyleKind, d: ScenarioDraft | null, ctx: RuleWordsContext, facts: SpendingRuleFacts, self: string): string {
  const name = styleName(style)
  const after = promiseAfterOf(facts, ctx)
  const withAfter = (line: string): string => (after === null ? line : `${line} ${after}`)
  const p = promiseOf(d, facts)
  if (p === null) {
    const r = promiseRangeOf(d, facts)
    return r === null ? slots.probabilityRuleNeverAsks(name, ctx.essentials) : withAfter(slots.probabilityRuleNeverAsksRange(...r))
  }
  return withAfter(slots.probabilityRuleNeverAsksFigure(name, p.words, p.couple, p.steps, p.medical === null ? null : formatEnteredDollar(Math.round(p.medical)), p.alone, lowerAboveOf(facts, ctx, self, d)))
}

/** Floor and Ceiling's lower limit above R9's floor (U10's walk, C-W2): only where every counted year met the lower limit
 *  (the pinned form's `lower` lead), each base's limit is one figure, and each sits above that base's floor as the
 *  reading holds it (`coupleEssentials`, `survivorEssentials`, each its highest over the rule's years); its figures are the
 *  pinned form's own, exact. Where the reading has no pinned form (no counted year met a limit: at a lower share of 0 no
 *  year is ever cut, U10's second read, chair row 2), the same sentence composed from the side's own draft
 *  ({@link draftLowerAboveOf}). Null anywhere else (Guardrails, a limit that moves, a floor it does not clear). */
function lowerAboveOf(facts: SpendingRuleFacts, ctx: RuleWordsContext, self: string, draft: ScenarioDraft | null): string | null {
  const d = facts.deepest
  if (facts.style !== 'floor-and-ceiling') return null
  if (d === undefined || !onLimit(d)) return draftLowerAboveOf(facts, ctx, self, draft)
  const form = pinnedFormOf(facts.style, d, self, ctx)
  if (form.lead.kind !== 'lower' || form.couple === null || formRanged(form)) return null
  const lim = d.limit
  const ce = facts.coupleEssentials
  const se = facts.survivorEssentials
  if (lim?.couple === undefined || ce === undefined || !(lim.couple.limitLow > ce.high)) return null
  if (lim.alone !== undefined && !(se !== undefined && lim.alone.limitLow > se.high)) return null
  return slots.probabilityRuleLowerAbove(form.lead.share, self, form.couple.limitLow, form.alone?.limitLow ?? null, ctx.couple)
}

/** The lower-limit sentence from the side's own draft where the reading has no pinned form (U10's second read, chair row
 *  2, measured on `floorceiling` at a lower share of 0: 0 of 51,960 funded years below the plan, so no year met a limit
 *  and R9's floor, the hold, named a level the rule never reaches). A one-figure plan only, where the engine's terms are
 *  the draft's (`cashTermsForYear`): the living spending with everyone living is the spending less the medical held
 *  (`S − m`, `m` = min(M, S)), and with one of a couple alone `r × (S − m)` (`budgetlessSurvivorSpending` less the same
 *  medical); the lower limit is `1 − lower` of each (`openRuleYear`'s clamp, `ruleDelta`). It shows only where each base's
 *  limit sits above that base's floor as the reading holds it (`coupleEssentials`, `survivorEssentials`, their highest);
 *  null on a budget (its lines can move by year), a style not Floor and Ceiling, or a floor the limit does not clear. */
function draftLowerAboveOf(facts: SpendingRuleFacts, ctx: RuleWordsContext, self: string, draft: ScenarioDraft | null): string | null {
  const s = draft?.spendingStyle
  if (draft === null || s?.style !== 'floor-and-ceiling' || budgetGoverns(draft.budget)) return null
  const spend = draft.annualSpendingReal
  if (spend === undefined || !(spend > 0) || !Number.isFinite(s.lowerShare)) return null
  const entered = draft.health.oopMedicalAnnual
  const held = entered === undefined || !(entered > 0) ? 0 : Math.min(entered, spend)
  const share = 1 - s.lowerShare
  const couple = share * (spend - held)
  const ce = facts.coupleEssentials
  if (ce === undefined || !(couple > ce.high)) return null
  let alone: number | null = null
  if (ctx.couple) {
    const se = facts.survivorEssentials
    alone = share * draft.survivorSpendingRatio * (spend - held)
    if (se === undefined || !(alone > se.high)) return null
  }
  return slots.probabilityRuleLowerAbove(settingShare(share), self, exactDollars(couple), alone === null ? null : exactDollars(alone), ctx.couple)
}

/** Floor and Ceiling's ceiling at the end of fact 2 (U10's walk, C-W2), from the side's own copy (none where its copy did
 *  not apply). Your plan's says where its shares are changed. */
function ceilingOf(d: ScenarioDraft | null, self: string, isPlan: boolean): string {
  const s = d?.spendingStyle
  if (s?.style !== 'floor-and-ceiling') return ''
  const at = floorCeilingAtDefaults()
  // Settings, at the box's own grain (U11 round 1, C4): 12.5% below prints 87.5%, never 88%.
  const low = formatPercent(1 - s.lowerShare)
  const high = formatPercent(1 + s.upperShare)
  // As the drawer sets them (U10's second read, C-W2): the share below and the share above, as the boxes show them.
  const below = formatPercent(s.lowerShare)
  const above = formatPercent(s.upperShare)
  return ` ${slots.probabilityRuleCeiling(high, self, low, s.lowerShare === at.lowerShare && s.upperShare === at.upperShare, isPlan, below, above)}`
}

/** Is the rule's printed count lower than the same side's plan-as-entered printed count? */
function ruleLower(pair: RuledPair): boolean {
  const r = readingCount(pair.ruled)
  const o = readingCount(pair.entered)
  return r !== null && o !== null && r.n < o.n
}

/** A read side's two counts in words: its ring's, with the rule, and its row's, without it. Null where either run printed
 *  none (read as unread): a count with the rule never stands without the count beside it. */
function ruleCounts(src: Extract<RuleSource, { kind: 'read' }>): { readonly count: string; readonly without: string } | null {
  const count = countWords(src.pair.ruled)
  const without = countWords(src.pair.entered)
  return count === null || without === null ? null : { count, without }
}

/** The row's text and caption for a source, the caption's first sentence (what the announcement speaks where no price stands),
 *  and its two counts where it was read. Still working a read side has no caption ('' for both): the key-metric column's is
 *  your plan's. */
function ruleRowWords(src: RuleSource, ctx: RuleWordsContext, self: string, side: SideCopy): { text: string; caption: string; first: string; state: RuleRowMeta['state']; counts: ReturnType<typeof ruleCounts> } {
  const name = styleName(styleOfSource(src))
  const unread = (cause: UnreadCause) => {
    const s = unreadSentences(cause, name, self)
    return { text: slots.probabilityRuleRowUnread(name), caption: s.join(' '), first: s[0]!, state: 'unread' as const, counts: null }
  }
  if (src.kind === 'pending') return { text: slots.styledRowPending(name), caption: '', first: '', state: 'pending', counts: null }
  if (src.kind === 'unread') return unread(src.cause)
  const counts = ruleCounts(src)
  if (counts === null) return unread('failed')
  const text = slots.styledRow(name, counts.without)
  if (isStopYear(src.pair)) return { text, caption: '', first: '', state: 'read', counts }
  const { facts } = src.pair
  const lower = ruleLower(src.pair)
  const lead = lower ? (facts.lostFuturesAbovePlan > 0 ? slots.probabilityRuleLowerRaises : slots.probabilityRuleLowerNoCause)(name, self) : priceFigure(facts, ctx, self, side)
  return { text, caption: `${lead}${captionTail(name, captionRanOutLed(src.pair), pointerOf(ctx), side.start)}`, first: lead, state: 'read', counts }
}

/** A read side's caption leads with the run-out lead: its 1-in-10 pick ran out, and R14's lower words do not take the
 *  caption (they keep the rails' two clauses whole). Fact 3 then closes on the steady half. */
const captionRanOutLed = (pair: RuledPair): boolean => ranOutPick(pair.facts) && !ruleLower(pair)

/** A read side's caption names no cut: it opens on the futures that run out, or says at least 9 in 10 never spend below the
 *  side's own spending. Every other caption gives a share of that spending or a count of cuts, and R14's lower words say the
 *  count is lower. Asked off the pair law, whose captions open on a count of cuts. */
const captionNamesNoCut = (pair: RuledPair): boolean => captionRanOutLed(pair) || (neverBelow(pair.facts) && !ruleLower(pair))

/**
 * WHAT A WHAT-IF'S STYLE COSTS, under its ring (the headline rulings' S27): the composer's own price in the full voice, off
 * this side's run and the copy of the plan it ran. Still working nothing else under the ring gives the cost, so it prints
 * wherever one is owed. All retired, only where the caption under it names no cut ({@link captionNamesNoCut}): everywhere
 * else the caption gives the cost already, and the price would say it twice; two different styles side by side each open on
 * their count of cuts, so neither prints one. `stylePrice` holds S1's own gate (a count no lower than the one without the
 * style, and some future below the plan). Never asked for your plan's own reading.
 */
function halfPrice(src: RuleSource, pair: boolean, draft: ScenarioDraft, base: PriceBase, pick: PriceFormPick): string | null {
  if (src.kind !== 'read' || (!isStopYear(src.pair) && (pair || !captionNamesNoCut(src.pair)))) return null
  return stylePrice({ ...src.pair, dateGained: false }, draft, 'full', base, pick)
}

/** What a price under a what-if's ring is a share of: the what-if's own spending where it changes the spending, else your
 *  plan's, which the two then share. */
export const priceBaseOf = (bundle: readonly WhatIfLeverV6[]): PriceBase => (bundle.some((l) => l.kind === 'spending') ? 'what-if' : 'plan')

/** Every unread cause this plan can reach. */
const unreadCauses = (ctx: RuleWordsContext): UnreadCause[] => ['failed', ...(ctx.holdCanBeMissing ? (['hold'] as const) : []), ...(ctx.noSavings ? (['no-savings'] as const) : [])]

/**
 * THE RESERVE'S WIDTHS (the pilot's pass-2b ruling): the reserve holds every form that can truly print for THIS side, at
 * the width its own figures can reach, never a fixed $999,999. Read off the side's own drafts before any run lands:
 *  - `styles`: a side fixed on your plan's reading (the right half on your plan, an empty left half) shows your plan's
 *    rule only; any other side holds each rule that can show on it (pass 3b, in place of the review's S2 law of both
 *    rules always): your plan's (its reading can show there, the empty bundle's or held in flight), the side's own copy's
 *    (its run pending in flight included), the reading it shows, and every reading its pick has landed (`heldRules`), so a
 *    style changed in flight is held from the press and stays held through the landing.
 *  - `exact` and `grain`: the widest plan dollar figure the side can print, as nines of the same digit count as its
 *    largest planned living spending (`plannedLivingCeiling`), or of any figure its readings shown or held carry; a draft
 *    with no ceiling to read (a line at its own rate) holds six digits, or more where a reading carries more (pass 3c, the
 *    3b verification's reserve-lever R2).
 *  - `lowerShare`: Floor and Ceiling's lower limit as a percent, two digits where every draft holding the rule and every
 *    reading shown or held prints it in two, and at least one of them holds it (pass 3c, reserve-lever R4: a held reading's
 *    own share narrows it as a draft's does); a share of 99.5% or more prints "just under 100%"; else that.
 *  - `moves`: a limit's dollars or the plan's can move with the year on this side (a draft's budget whose lines start,
 *    end, repeat or grow, or a reading shown or held whose figures move), so the range forms are held; else the forms with
 *    one figure each.
 * Floor and Ceiling's "whichever is higher" forms are held wherever it can show (pass 3c, reserve-lever R1, in place of
 * 3b's `either`): at the cent its two bases can meet different limits even with no budget. Counts keep their widest words
 * ("more than 99 of 100 futures" can print: every future can reach a limit). The essentials print no percent since pass 3,
 * so no width reads their share. `skip` (pass 4): a draft of the side holds Guardrails with the skipped raise for
 * inflation on, so the pair count's clause that it leaves those years out can print.
 */
export interface ReserveWidths {
  readonly styles: readonly SpendingStyleKind[]
  readonly exact: string
  readonly grain: string
  readonly lowerShare: string
  readonly moves: boolean
  readonly skip: boolean
  /** A draft of the side holds Guardrails with settings other than the usual ones, so its facts group's own-settings
   *  line can print (U10's walk, C-W9). */
  readonly ownSettings: boolean
  /** A draft of the side holds Guardrails with a typed starting share, so a caption's rails clause can say a move is due
   *  ({@link RuleStartRead}). */
  readonly typedStart: boolean
  /** A draft counts a long-term care cost: a typed start's due clause then takes its longer, steady-market form. */
  readonly care: boolean
}

/** The widths nothing in the drafts narrows (a side with no draft to read). */
const WIDE_WIDTHS: ReserveWidths = { styles: ALL_STYLES, exact: WIDE_EXACT, grain: WIDE_DOLLARS, lowerShare: copy.probabilityRuleJustUnder, moves: true, skip: true, ownSettings: true, typedStart: true, care: false }

/** A draft's Guardrails holds settings other than the usual ones (KTD12's one cited record, the tray's own test,
 *  `styleSettingsWords`): a typed starting share, the skip off, or any other trigger, size or age. False for no draft,
 *  Floor and Ceiling or no style. */
const ownGuardrailsOf = (d: ScenarioDraft | null): boolean =>
  d?.spendingStyle?.style === 'guardrails' && canonicalIdentityToken(d.spendingStyle) !== canonicalIdentityToken(guardrailsAtDefaults())

/** `WIDE_EXACT`'s digit count: what a draft with no ceiling to read holds at least. */
const WIDE_DIGITS = WIDE_EXACT.replace(/\D/g, '').length

/** A lower share prints in digits (`settingShare`: at most "99.99%", or "100%" at a lower share of 0), never in the
 *  "just under 100%" words (U11 round 1, C4; the review's reserves S1 kept a float that prints the words on the wide
 *  side, as this does by asking the printer itself). */
const digitsShare = (ratio: number): boolean => settingShare(ratio) !== copy.probabilityRuleJustUnder && settingShare(ratio) !== copy.probabilityRuleJustOver

/** The largest yearly living spending a draft can plan, in today's dollars, or null where it has no ceiling to read (a
 *  budget line that changes at its own rate grows in today's dollars without a bound the draft states). Living spending
 *  leaves the medical out, so the spending figure (no budget) or every budget line on at once (a budget, whatever its
 *  windows) bounds it; a survivor share above 100% scales it up. */
function plannedLivingCeiling(d: ScenarioDraft): number | null {
  const share = Math.max(1, d.survivorSpendingRatio)
  if (budgetGoverns(d.budget)) {
    if (d.budget.some((line) => line.growthRate !== undefined)) return null
    return d.budget.reduce((sum, line) => sum + Math.max(0, line.annualAmountReal), 0) * share
  }
  const spending = d.annualSpendingReal
  return spending === undefined || !Number.isFinite(spending) ? null : spending * share
}

/** The nines of a digit count: the widest figure of that many digits, through the one dollar formatter. */
const ninesOf = (digits: number, grain: number): string => formatEnteredDollar(10 ** digits - grain)
const digitsOf = (v: number): number => String(Math.max(0, Math.round(v))).length

/** A side's widths from its drafts, the styles it can show, and the readings it already shows or has shown in this pick
 *  (`shown`: the reading on screen, and every reading landed under the side's pick, so a landing never narrows it). */
function widthsOf(drafts: readonly ScenarioDraft[], styles: readonly SpendingStyleKind[], shown: readonly SpendingRuleFacts[]): ReserveWidths {
  if (drafts.length === 0) return { ...WIDE_WIDTHS, styles }
  const ceilings = drafts.map(plannedLivingCeiling)
  const bases = shown.flatMap((f) => [f.deepest?.limit?.couple, f.deepest?.limit?.alone].filter((b): b is RuleLimitBase => b !== undefined))
  const shownDollars = [
    ...shown.flatMap((f) => (f.deepest === undefined || f.deepest.ranOut === true ? [] : [f.deepest.planLiving, f.deepest.ruleLiving])),
    ...bases.flatMap((b) => [b.planHigh, b.limitHigh]),
  ]
  const unbounded = ceilings.some((c) => c === null)
  const dollars = Math.max(0, ...(unbounded ? [] : (ceilings as number[])), ...shownDollars)
  const fc = drafts.flatMap((d) => (d.spendingStyle?.style === 'floor-and-ceiling' ? [d.spendingStyle.lowerShare] : []))
  const shownLower = shown.flatMap((f) => (f.deepest?.limit?.lowerRatio === undefined ? [] : [f.deepest.limit.lowerRatio]))
  // Floor and Ceiling's share is read where a draft holds the rule or a reading shown or held prints it; a rule neither
  // holds keeps the widest words.
  const lowerKnown =
    !styles.includes('floor-and-ceiling') || ((fc.length > 0 || shownLower.length > 0) && fc.every((s) => digitsShare(1 - s)) && shownLower.every(digitsShare))
  const moved = (b: RuleLimitBase) => toWholeDollar(b.limitLow) !== toWholeDollar(b.limitHigh) || toWholeDollar(b.planLow) !== toWholeDollar(b.planHigh)
  const floor = unbounded ? WIDE_DIGITS : 0
  return {
    styles,
    exact: ninesOf(Math.max(floor, digitsOf(dollars)), 1),
    grain: ninesOf(Math.max(floor, digitsOf(Math.round(dollars / 100) * 100)), 100),
    lowerShare: lowerKnown ? WIDE_SETTING : copy.probabilityRuleJustUnder,
    moves: drafts.some((d) => budgetGoverns(d.budget) && isRampedBudget(d.budget)) || bases.some(moved),
    skip: drafts.some(skipOf),
    ownSettings: drafts.some(ownGuardrailsOf),
    typedStart: drafts.some(typedStartOf),
    care: drafts.some((d) => planCountsCare(d?.longTermCareByPerson)),
  }
}

/** A figure to the whole dollar, as the sentence prints it (`exactDollars`). */
const toWholeDollar = (v: number): number => Math.round(v)

/** Every pinned form a rule can show at the side's widest figures (passes 3 and 3b): Guardrails at its essentials; Floor and
 *  Ceiling at its lower limit, at its essentials, and "whichever is higher" (always, pass 3c);
 *  each with one figure per base, and where figures can move with the year the plan-moves and range forms too ("that
 *  year" with them); both bases where the household is a couple, its one base where it is not; and the form in words a
 *  reading with no cuttable base would take. The range's second figure is the widest's twin, so the slot reads it as a
 *  range at the same width. */
function pinnedForms(style: SpendingStyleKind, self: string, ctx: RuleWordsContext, w: ReserveWidths): RulePinnedForm[] {
  const ex = w.exact
  const twin = `${ex.slice(0, -1)}8`
  const figures: RuleLimitFigures[] = [
    { limitLow: ex, limitHigh: ex, planLow: ex, planHigh: ex },
    ...(w.moves ? [{ limitLow: ex, limitHigh: ex, planLow: ex, planHigh: twin }, { limitLow: ex, limitHigh: twin, planLow: ex, planHigh: twin }] : []),
  ]
  const thatYears = w.moves ? [false, true] : [false]
  const leads: RulePinnedForm['lead'][] =
    style === 'guardrails'
      ? [{ kind: 'essentials', cut: false, essentials: ctx.essentials }]
      : [
          ...thatYears.map((thatYear): RulePinnedForm['lead'] => ({ kind: 'lower', share: w.lowerShare, self, thatYear })),
          { kind: 'essentials', cut: true, essentials: ctx.essentials },
          ...thatYears.map((thatYear): RulePinnedForm['lead'] => ({ kind: 'either', share: w.lowerShare, self, essentials: ctx.essentials, thatYear })),
        ]
  const words: RulePinnedForm['lead'] = style === 'guardrails' ? leads[0]! : { kind: 'either', share: null, self, essentials: ctx.essentials, thatYear: false }
  // One person's figures at the same width but never equal to the couple's, so the slot prints both bases (two bases with
  // the same figures print once, a shorter form).
  const otherBase = (f: RuleLimitFigures): RuleLimitFigures => {
    const o = (s: string) => s.replace(/^9/, '8')
    return { limitLow: o(f.limitLow), limitHigh: o(f.limitHigh), planLow: o(f.planLow), planHigh: o(f.planHigh) }
  }
  return [
    ...leads.flatMap((lead) => figures.map((f): RulePinnedForm => ({ lead, couple: f, alone: ctx.couple ? otherBase(f) : null, twoPeople: ctx.couple }))),
    { lead: words, couple: null, alone: null, twoPeople: ctx.couple },
  ]
}

/** Every low-year form a rule can show at the side's widest, as a caption opens it (`rule` named) or as fact 2 carries it
 *  (`fact`: a range is followed by the sentence that its dollars move with the year): off a limit (the representative's
 *  base named where the plan holds medical) as a percentile and as a tie's count, and every pinned form (Floor and
 *  Ceiling's followed by what its count leaves out, in the caption and in fact 2: pass 5). */
const lowReserve = (name: string, style: SpendingStyleKind, self: string, ctx: RuleWordsContext, w: ReserveWidths, fact = false): string[] => [
  // The rank forms in their run-out words (the run-out population council), the longer of each pair: any future can run
  // out, and nothing before the landing says whether one will.
  slots.probabilityRuleDeepest(name, copy.probabilityRuleJustUnder, self, w.grain, w.grain, ctx.couple ? 'couple' : null, ctx.medical, true),
  slots.probabilityRuleDeepestTie(name, WIDE_FUTURES, true, copy.probabilityRuleJustUnder, self, w.grain, w.grain, ctx.couple ? 'couple' : null, ctx.medical, true),
  // A pick that ran out leads the caption with the run-out lead and the short tail: held apart, in `ruleRowReserve`.
  ...pinnedForms(style, self, ctx, w).flatMap((f) => {
    const tail = `${leadYears(f.lead, ctx)}${fact && formRanged(f) ? ` ${movesReserve(f.lead, ctx)}` : ''}${fact ? skipToEssentialsOf(style, w.skip, ctx) : ''}`
    // Floor and Ceiling: its count of futures with any year cut can lead (U10's second read, B-H5).
    return [`${slots.probabilityRulePinned(name, WIDE_FUTURES, true, f, ctx.medical, style === 'floor-and-ceiling' ? WIDE_ANY : null)}${tail}`]
  }),
]

/** Every pair-law form a rule can show at the side's widest (held from the first frame of the pair, the bundles deciding
 *  it): its cut count, then its worst 1 in 10 as a percentile or a tie's count, Guardrails' pinned forms as the second
 *  sentence, or the never-below sentence; Floor and Ceiling's pinned forms alone (each is its count and its depth).
 *  Guardrails' count with its skip clause wherever a draft of the side skips the raise (`w.skip`). */
/** The pair law's cut-count lead at its widest (Floor and Ceiling's count is of futures with at least one year at its
 *  lowest, its typical years following it, and its count of futures with any year cut leading it: U10's second read,
 *  B-H5). */
const pairLeadReserve = (name: string, style: SpendingStyleKind, ctx: RuleWordsContext, w: ReserveWidths): string =>
  style === 'floor-and-ceiling' ? `${slots.probabilityRulePairCuts(name, WIDE_FUTURES, true, style, false, WIDE_ANY)}${wideYears('lowest', ctx)}` : slots.probabilityRulePairCuts(name, WIDE_FUTURES, true, style, w.skip)

/** The run-out lead at its widest (the run-out count in its widest words, then the after-run-out clause). */
const runOutLeadReserve = (name: string): string => `${slots.probabilityRuleFactRunOuts(WIDE_FUTURES, true, name)} ${copy.probabilityRuleRunOutClause}`

const pairReserve = (name: string, style: SpendingStyleKind, self: string, ctx: RuleWordsContext, w: ReserveWidths): string[] => {
  const lead = pairLeadReserve(name, style, ctx, w)
  // A pick that ran out leads with the run-out lead and the short tail: held apart, in `ruleRowReserve`.
  return [
    `${lead} ${slots.probabilityRulePairWorst(copy.probabilityRuleJustUnder, self, w.grain, w.grain, ctx.couple ? 'couple' : null, ctx.medical, true)}`,
    `${lead} ${slots.probabilityRuleDeepestTie(null, WIDE_FUTURES, true, copy.probabilityRuleJustUnder, self, w.grain, w.grain, ctx.couple ? 'couple' : null, ctx.medical, true)}`,
    `${lead} ${slots.probabilityRuleNeverBelow(name, self, true)}`,
    ...pinnedForms(style, self, ctx, w).map((f) =>
      style === 'guardrails'
        ? `${lead} ${slots.probabilityRulePinned(null, WIDE_FUTURES, true, f, ctx.medical)}${leadYears(f.lead, ctx)}`
        : `${slots.probabilityRulePinned(name, WIDE_FUTURES, true, f, ctx.medical, WIDE_ANY)}${leadYears(f.lead, ctx)}`,
    ),
  ]
}

/** Every form the row's text and caption can take, for each rule the side can show and each side it may name, at the
 *  side's widest figures. */
function ruleRowReserve(selves: readonly string[], ctx: RuleWordsContext, w: ReserveWidths): { text: string[]; caption: string[] } {
  const text: string[] = []
  const caption: string[] = []
  for (const style of w.styles) {
    const name = styleName(style)
    const tails = tailsReserve(name, false, ctx, w)
    const shortTails = tailsReserve(name, true, ctx, w)
    text.push(slots.styledRow(name, slots.xOfTenAtCeiling()), slots.styledRowPending(name), slots.probabilityRuleRowUnread(name))
    // A pick that ran out: the run-out lead (after the pair's cut count on the pair) and the short tail.
    caption.push(...shortTails.map((t) => `${ctx.pair ? `${pairLeadReserve(name, style, ctx, w)} ` : ''}${runOutLeadReserve(name)}${t}`))
    for (const self of selves) {
      const lows = lowReserve(name, style, self, ctx, w)
      const figures = [
        ...(ctx.pair
          ? pairReserve(name, style, self, ctx, w)
          : [...(style === 'guardrails' ? [slots.probabilityRuleDrift(name, WIDE_DRIFT, self, wideDriftWhen(ctx))] : []), ...lows]),
        slots.probabilityRuleNeverBelow(name, self, true),
        slots.probabilityRuleLowerRaises(name, self),
        slots.probabilityRuleLowerNoCause(name, self),
      ]
      caption.push(...figures.flatMap((f) => tails.map((t) => `${f}${t}`)), ...unreadCauses(ctx).map((c) => unreadSentences(c, name, self).join(' ')))
    }
  }
  return { text: [...new Set(text)], caption: [...new Set(caption)] }
}

/** The rule's row for one half (R11). `selves`: every side its sentences may name while this seat stands; `widths`: what
 *  its reserve may hold; `priced`: what a price landing on this half would be read off, or null where none can; `captioned`:
 *  a caption stands under the row (all retired), so its forms are held too. */
function ruleRowOf(
  side: HalfView['side'],
  r: RuleSide,
  ctx: RuleWordsContext,
  selves: readonly string[],
  widths: ReserveWidths,
  priced: { readonly draft: ScenarioDraft; readonly base: PriceBase } | null,
  captioned: boolean,
): ReadingRow {
  const w = ruleRowWords(r.src, ctx, selfOf(r), r)
  const reserve = ruleRowReserve(selves, ctx, widths)
  const survivor = { rule: styleName(styleOfSource(r.src)), reserve: [slots.probabilitySurvivorRow(slots.xOfTenAtCeiling(), styleName(styleOfSource(r.src)))] }
  const priceReserve =
    priced === null
      ? []
      : widths.styles.flatMap((style) => {
          if (!captioned) return [{ price: stylePriceReserve(style, priced.draft, 'full', priced.base), caption: '' }]
          const name = styleName(style)
          // Each caption that names no cut, under the widest price its own state can print: the never-below sentence is the
          // longer caption and its price the shorter, so holding every price over it would hold a blank line.
          const never = stylePriceReserve(style, priced.draft, 'full', priced.base, 'never-below')
          return [
            ...tailsReserve(name, true, ctx, widths).map((t) => ({ price: stylePriceReserve(style, priced.draft, 'full', priced.base), caption: `${runOutLeadReserve(name)}${t}` })),
            ...selves.flatMap((self) => tailsReserve(name, false, ctx, widths).map((t) => ({ price: never, caption: `${slots.probabilityRuleNeverBelow(name, self, true)}${t}` }))),
          ]
        })
  return {
    kind: 'rule',
    text: w.text,
    notes: w.caption === '' ? [] : [w.caption],
    rule: {
      id: RULE_ROW_ID[side],
      state: w.state,
      textReserve: reserve.text,
      captionReserve: captioned ? reserve.caption : [],
      price: r.price,
      priceReserve,
      survivor,
      essentialsReserve: [slots.probabilityEssentialsRow(slots.xOfTenAtCeiling(), true)],
    },
  }
}

/** What a side's facts read beside its reading: Guardrails' stop ages and skip from the side's own style (its bundle's
 *  copy), and whether R9's line in the same group already named the medical (then fact 2 does not say it twice). */
interface FactsExtra {
  /** Guardrails' stop ages and skip from the side's own copy; `door` where the reading is your plan's own (its ages are
   *  changed in the Retirement expenses drawer, U10's second read, C-W5). */
  readonly stops: { readonly cutBeforeAge: number; readonly raiseBeforeAge: number; readonly skip: boolean; readonly door: boolean } | undefined
  /** Fact 3's lost and saved counts (the second sitting, wf_bb695dec-cde): `date`, the date route's pairing year (the
   *  stop year the page's answer gives), null on the retired route; `passed`, that stop was in a year before the plan's first, so
   *  no sentence names the year; `steady`, the side's caption leads with a run-out count
   *  and leaves the steady half out, so fact 3 closes on it (the ran-out caption council's clause). */
  readonly pairing: { readonly date: number | null; readonly steady: boolean; readonly passed?: boolean }
  readonly namesMedical: boolean
  /** Floor and Ceiling's lower share from the side's own copy (`undefined` for another rule or no copy): fact 2 says a
   *  year cut by less than its limit is not counted only where the rule can cut at all (a share above 0). */
  readonly lowerShare: number | undefined
  /** Floor and Ceiling's ceiling sentence for fact 2's end (U10's walk, C-W2), with its leading space; '' elsewhere. */
  readonly ceiling: string
  /** The facts heading's count as it prints there and its tenths (10 at the ceiling's words), U10's walk, C-W10 fork b:
   *  fact 3's run-outs tie to it; undefined where the heading prints none. */
  readonly headingCount: { readonly words: string; readonly tenths: number } | undefined
  /** The side's own budget lines that end, where they are all that moves its spending from year to year (U10's small
   *  read, P-W2, `budgetLineEndsAlone`), each with its last calendar year; null otherwise, and for a copy that did not
   *  apply. Fact 2's range sentence then names them. */
  readonly lineEnds: readonly BudgetLineEnd[] | null
}

/** A side's facts' extras from its own copy (null: a what-if whose copy did not apply: no stop sentence, and the medical
 *  said in fact 2 wherever the plan holds it). `namesMedical` reads the promise R9's line in the same group prints, from
 *  the same reading (`facts`), so the medical is said exactly once. A line's years count from the rule's stop: the
 *  pairing's year on the date route, else the plan's first year (all retired). */
function factsExtraOf(
  d: ScenarioDraft | null,
  facts: SpendingRuleFacts,
  self: string,
  isPlan: boolean,
  headingCount: FactsExtra['headingCount'],
  pairing: FactsExtra['pairing'],
): FactsExtra {
  const style = d?.spendingStyle
  const promise = promiseOf(d, facts)
  // Its range form (U10's second read, B-W11) names the medical too, as its last argument.
  const range = promise === null ? promiseRangeOf(d, facts) : null
  // The year the budget's years count from: the last stop, where one of them keeps working past the pairing's first one, or
  // that first one where Retirement expenses start there.
  const budgetFrom = (first: number): number => first + (d === null ? 0 : yearsToSpending(d))
  // The style's first year, when nobody works: a line that ended before it is no step in what the style reads.
  const styleFrom = pairing.date !== null && pairing.date !== undefined && d !== null ? draftRetiredFrom(d, pairing.date - d.startCalendarYear) : null
  const endsInStyle = (ends: readonly BudgetLineEnd[] | null): readonly BudgetLineEnd[] | null => {
    const kept = ends === null || styleFrom === null ? ends : ends.filter((e) => e.lastYear >= styleFrom)
    return kept !== null && kept.length === 0 ? null : kept
  }
  const stop = pairing.date !== null && pairing.date !== undefined ? budgetFrom(pairing.date) : d !== null && !isDateRoute(d) ? d.startCalendarYear : null
  return {
    lineEnds: d === null || stop === null ? null : endsInStyle(budgetLineEndsAlone(d, stop)),
    stops:
      style?.style === 'guardrails' ? { cutBeforeAge: style.cutBeforeAge, raiseBeforeAge: style.raiseBeforeAge, skip: style.skipInflationAfterLoss, door: isPlan } : undefined,
    pairing,
    namesMedical: (promise !== null && promise.medical !== null) || (range !== null && range[6] !== null),
    lowerShare: lowerShareOf(d),
    ceiling: facts.style === 'floor-and-ceiling' ? ceilingOf(d, self, isPlan) : '',
    headingCount,
  }
}

/** The pairing's year as fact 3's two tables name it. */
const namedYear = ({ pairing }: FactsExtra): number | null => (pairing.passed === true ? null : pairing.date)

/** Fact 3's split's tie to the heading (U10's walk, C-W10 fork b): the share of futures that last, the run-outs' complement
 *  in its own share words (so the two always add to 100: "about 14" beside "about 86"), and the heading's count. Said only
 *  where the two are the same tenths (the share that lasts, to the nearest tenth, against the heading's count; the
 *  heading reads the rule pass's own lower bound, so a share on a tenth's edge can sit a tenth apart, and the sentence
 *  would then tie two figures that read differently). Null there, where the heading prints no count, or where every
 *  future runs out (nothing lasts to tie). */
function lastOf(runOuts: ReturnType<typeof futuresOf>, facts: SpendingRuleFacts, headingCount: FactsExtra['headingCount']): { readonly share: string; readonly heading: string } | null {
  if (headingCount === undefined || runOuts.kind === 'every' || facts.futures <= 0) return null
  if (Math.min(10, Math.round(((facts.futures - facts.runOuts) * 10) / facts.futures)) !== headingCount.tenths) return null
  const share = runOuts.kind === 'about' && runOuts.n !== undefined ? slots.probabilityRuleRunOutsPart('about', 100 - runOuts.n) : runOuts.kind === 'more' ? slots.probabilityRuleRunOutsPart('fewer', undefined) : slots.probabilityRuleRunOutsPart('more', undefined)
  return { share, heading: headingCount.words }
}

/** Floor and Ceiling's count on a limit leaves out a year cut by less than its limit (pass 4 in fact 2, pass 5 in the
 *  caption too): said where the rule can cut at all (a lower share above 0, or unknown) and the count is not a count of
 *  none. Since U10's second read (B-H5) the count of futures with any year cut says it, leading that count
 *  ({@link anyCutOf}), on this gate. */
const cutLessShown = (facts: SpendingRuleFacts, lowerShare: number | undefined): boolean =>
  facts.style === 'floor-and-ceiling' && facts.yearOnLimitFutures > 0 && (lowerShare === undefined || lowerShare > 0)

/** Fact 3's split parts in their own share words, "futures" left to the total before them (pass 4), adding up to the
 *  total that leads them (pass 5): each part is rounded on its own, so where both print as "about N of 100" and miss the
 *  printed total, the LARGER part (by its count) takes the difference (one, by rounding). A part in the "fewer than 1",
 *  "more than 99" or "all of them" kinds is left alone. */
function runOutsParts(before: number, after: number, n: number): readonly [string, string] {
  const total = futuresOf(before + after, n)
  const b = futuresOf(before, n)
  const a = futuresOf(after, n)
  let bn = b.n
  let an = a.n
  if (total.kind === 'about' && b.kind === 'about' && a.kind === 'about' && bn !== undefined && an !== undefined && total.n !== undefined && bn + an !== total.n) {
    // Never to "about 0" (R14) or past 99: where the move would land there (two parts of about 1 under a total of about
    // 1), the parts stand as rounded.
    const diff = total.n - (bn + an)
    const moved = (after >= before ? an : bn) + diff
    if (moved >= 1 && moved <= 99) {
      if (after >= before) an = moved
      else bn = moved
    }
  }
  return [slots.probabilityRuleRunOutsPart(b.kind, bn), slots.probabilityRuleRunOutsPart(a.kind, an)]
}

/**
 * FACT 3'S TWO COUNTS (the second sitting, wf_bb695dec-cde, items 1b and 1c), a table of two rows, both always (a lost count
 * alone reads as net harm, a saved count alone as rosy), from the engine's own pairing over the same futures
 * (`reduceRuleFacts`): `lostFutures` (last as entered, run out with the rule) and `savedFutures` (run out as entered, last
 * with it), never derived here. Each in the page's share words over every future the reading holds, so a count of none reads
 * "fewer than 1 of 100" (R14). On the date route the table names the pairing's year, the rule's own date (`pairing.date`).
 * THE CAUSES print only where every count above none equals its gate field (`lostFuturesAbovePlan`, `savedBelowPlan`);
 * otherwise neither prints. A count of none takes no cause (it would say a raise or a cut happened where no future is
 * counted). The saved cause's verb is decided by the side's own style and skip setting, never a count (the chair's call,
 * 2026-12-14): Floor and Ceiling, or Guardrails with its skip off, "cut"; Guardrails with the skip on, or a copy this page
 * cannot read (no stop settings), "a cut or a skipped raise", the form that claims least.
 */
function changesTableOf(facts: SpendingRuleFacts, rule: string, self: string, extra: FactsExtra): FactTable {
  const n = facts.futures
  const gate = (count: number, field: number): boolean => count === 0 || field === count
  const causes = gate(facts.lostFutures, facts.lostFuturesAbovePlan) && gate(facts.savedFutures, facts.savedBelowPlan)
  const verb: 'cut' | 'cut-or-skip' = facts.style === 'floor-and-ceiling' || extra.stops?.skip === false ? 'cut' : 'cut-or-skip'
  return changesTable(rule, namedYear(extra), {
    lost: futuresCell(facts.lostFutures, n),
    lostCause: causes && facts.lostFutures > 0 ? slots.probabilityRuleLostCause(self) : undefined,
    saved: futuresCell(facts.savedFutures, n),
    savedCause: causes && facts.savedFutures > 0 ? slots.probabilityRuleSavedCause(self, verb) : undefined,
  })
}

const changesTable = (
  rule: string,
  date: number | null,
  c: { readonly lost: string; readonly lostCause: string | undefined; readonly saved: string; readonly savedCause: string | undefined },
): FactTable => ({
  id: 'changes',
  heads: [slots.probabilityRuleChanges(rule, date), copy.probabilityRuleChangesFutures],
  rows: [
    { id: 'lost', name: slots.probabilityRuleLost(rule), ...(c.lostCause !== undefined ? { detail: c.lostCause } : {}), cells: [c.lost] },
    { id: 'saved', name: slots.probabilityRuleSaved(rule), ...(c.savedCause !== undefined ? { detail: c.savedCause } : {}), cells: [c.saved] },
  ],
})

/** Council P's Q1 (U11), with its leading space: after fact 1, its own sentence counting the futures with a funded year
 *  above the side's own spending, with their typical years ({@link slots.probabilityRuleFactAbove}). '' where no future has
 *  one (the engine then leaves the years out).
 *
 *  HELD ('') where the count reads "more than 99 of 100" or "every future" while the typical share is under 100% or not
 *  read (`drift` absent, or its raw ratio under 1: a 99.6% share prints "just under 100%"). Council P ruled the sentence
 *  back to council in exactly that case (`docs/decisions/spending-rule-council-u11-read.md`, Q1), and a typed start reaches
 *  it: it scales the first year above the plan in every future (`budgetguardrails` at 6% prints a typical 95%). Until the
 *  register's COUNCIL entry "Fact 1's above-plan sentence where the typical share is under 100%" is ruled, fact 1 ends
 *  there with no words in its place, on every route, style and half; every other count still prints. */
function aboveOf(facts: SpendingRuleFacts, rule: string, self: string): string {
  const m = facts.yearsAbovePlanMedian
  if (facts.yearAbovePlanFutures === 0 || m === undefined) return ''
  const above = futuresOf(facts.yearAbovePlanFutures, facts.futures)
  if ((above.kind === 'more' || above.kind === 'every') && (facts.drift === undefined || facts.drift.ratio < 1)) return ''
  return ` ${slots.probabilityRuleFactAbove(rule, self === copy.probabilityRuleSelfPlan, self, above.words, above.plural, Math.max(1, Math.round(m)))}`
}

/** R13's four facts for a read reading, each label naming the futures it counts (insight 141: each figure from the
 *  futures its label names; insight 176: an emptied group prints "No figure", never a value). Fact 2 prints the one count
 *  once (the caption council's item 6): on a limit its low year IS the count of futures with a year on a limit (pass 3:
 *  either limit, in either base, read on what each year spent), so Floor and Ceiling prints no other limit count beside
 *  it (the old one counted bound EVENTS, which fire where the essentials hold spending above the lower limit: attack 4);
 *  a pinned form in words says why it prints no dollars. */
function factsOf(facts: SpendingRuleFacts, ctx: RuleWordsContext, self: string, extra: FactsExtra): RuleFact[] {
  const name = styleName(facts.style)
  const n = facts.futures
  const out: RuleFact[] = []
  const whose = ctx.couple ? null : slots.probabilityRuleWhose(ctx.name)
  const drift = facts.drift
  const when = drift === undefined ? undefined : driftWhen(ctx, drift)
  // Fact 3 prints a figure of what a year after a run-out spends: the no-share forms point to it (U6, R7).
  const after = afterRunOutBases(facts, ctx)
  out.push(factOf(
    copy.probabilityRuleFactDriftLabel,
    // U6, R7: the futures read then (`drift.living`), how many of them had already run out (`drift.ranOutBy`), both in
    // the page's share words over every future. None: the share alone. Under half: the share with that count. Half or
    // more: no share (`halfRanOut`), the count, and where fact 3 has its figure, a pointer to it.
    [((): string => {
      if (drift === undefined || when === undefined) return slots.probabilityRuleFactDriftNone(whose, ctx.careStops)
      const living = futuresOf(drift.living, n)
      const ran = futuresOf(drift.ranOutBy, n).words
      if (!driftShares(drift)) return slots.probabilityRuleFactDriftRanOut(when, living.words, living.plural, ran, self, ctx.couple, after.length > 0, ctx.careStops)
      return slots.probabilityRuleFactDrift(when, shareOfPlan(drift.ratio), self, living.words, ctx.couple, drift.ranOutBy > 0 ? ran : null, ctx.careStops)
    })(), aboveOf(facts, name, self)],
  ))
  const d = facts.deepest
  // A pick that ran out with no funded year on a limit has no low year: fact 2 ends after its count (the run-out
  // population council, 2026-12-13); fact 3 below gives the run-outs.
  const lowOrNone = d !== undefined ? lowWords(name, self, d, facts, ctx) : slots.probabilityRuleNeverBelow(name, self, facts.runOuts > 0)
  const low = lowOrNone === null ? '' : ` ${lowOrNone}`
  // A range says once more, in fact 2, that its dollars move with the year (never where only the plan moves).
  const form = d !== undefined && onLimit(d) ? pinnedFormOf(facts.style, d, self, ctx) : undefined
  const moves = form !== undefined && formRanged(form) ? ` ${limitMovesOf(d?.limit, ctx, extra.lineEnds)}` : ''
  const medApart = ctx.medical && !extra.namesMedical ? ` ${slots.probabilityRuleMedicalApart(name, exactDollars(ctx.medicalDollars))}` : ''
  if (facts.style === 'guardrails') {
    const cut = futuresOf(facts.cutFutures, n)
    const s = extra.stops
    const stops = s === undefined ? '' : ` ${slots.probabilityRuleStops(name, s.cutBeforeAge, s.raiseBeforeAge, ctx.name, ctx.secondName, s.skip, s.door)}`
    // U10's walk, C-W3: fact 2 sets its count of cuts beside its count of futures at the essentials, so where its skipped
    // raise is on it says a skip alone can bring a year there (the walk read 30 at the essentials over 25 with a cut as a
    // bug); after the range sentence, which stays beside its range. Fact 2 alone: the caption sets no cut count beside its
    // pinned count (the pair's lead already says its count leaves the skipped raises out).
    const skipNote = form !== undefined ? skipToEssentialsOf(facts.style, s?.skip === true, ctx) : ''
    // The count, how deep the cuts go, then its settings: what happened stays above how it is set.
    out.push(
      factOf(copy.probabilityRuleFactCutsLabel, [
        slots.probabilityRuleFactCuts(cut.words, cut.plural, ctx.couple, s?.skip === true, driftShares(drift)),
        `${low}${moves}${skipNote}${medApart}`,
        stops,
      ]),
    )
  } else {
    // On a limit the low year IS the count of futures with a year on either limit: nothing else is counted beside it. Off
    // one, that same count (what the years SPENT, never bound events: pass 3b), then the low year off a limit. Where the
    // rule can cut at all and that count is not a count of none, its count of futures with ANY year cut leads it in the same
    // sentence (U10's second read, B-H5), whose words say what pass 4's "a year cut by less than that is not counted here"
    // said: such a year is in the first count, not the limit's.
    const atLimit = futuresOf(facts.yearOnLimitFutures, n)
    const any = anyCutOf(facts, extra.lowerShare)
    // Off a limit, its own "at least one year" count, then its typical years there (measured ruling 4); on one, the
    // pinned form carries both.
    const text =
      form !== undefined && d !== undefined
        ? `${pinnedWords(name, self, d, facts, ctx, any)}${moves}`
        : `${slots.probabilityRuleFactLimitAny(atLimit.words, atLimit.plural, ctx.essentials, facts.limitsMet, any)}${yearsOnLimitOf(facts, ctx)}${low}`
    out.push(factOf(copy.probabilityRuleFactLimitLabel, [`${text}${medApart}`, extra.ceiling]))
  }
  const runOuts = futuresOf(facts.runOuts, n)
  const past = facts.runOutsPastCutAge
  // Tied to the heading's count by the share that lasts (C-W10; for the plain form too since U10's second read, C-O4).
  const last = lastOf(runOuts, facts, extra.headingCount)
  // The second rails council: Guardrails' run-outs before its cuts stop and after; led by their total (pass 4), each part
  // in its own share words. A total of none in words ("fewer than 1 of 100", a count of none or a handful) keeps fact 3's
  // own words: both parts would read "fewer than 1 of 100" too, and say nothing more.
  const count =
    facts.style === 'guardrails' && past !== undefined && runOuts.kind !== 'fewer'
      ? slots.probabilityRuleFactRunOutsSplit(runOuts.words, runOuts.plural, ...runOutsParts(facts.runOuts - past, past, n), name, last)
      : slots.probabilityRuleFactRunOuts(runOuts.words, runOuts.plural, name, last)
  const steady = extra.pairing.steady ? slots.probabilityRuleSteady(name) : ''
  // The bad news in words first: how many run out, then that a year after it can spend less than the essentials, or nothing.
  // The steady half comes last, under the tables: beside the count it reads as this plan's cause (the council on "still",
  // `docs/decisions/spending-rule-council-run-outs.md`, ruling 2). The figures,
  // which come in pairs (the two of you and one of you, with the style and without it), stand in the tables under them. No
  // first table where the block holds no base (every run-out ended in its run-out year).
  out.push(
    factOf(
      copy.probabilityRuleFactRunOutsLabel,
      [count, afterRunOutWords(after, ctx)],
      [...(after.length > 0 ? [afterRunOutTable(after, ctx, self, name, namedYear(extra))] : []), changesTableOf(facts, name, self, extra)],
      steady,
    ),
  )
  if (ctx.couple) {
    if (facts.style === 'guardrails') {
      const cuts = futuresOf(facts.afterDeathCutFutures ?? 0, n)
      out.push(factOf(copy.probabilityRuleFactSurvivorCutsLabel, [`${slots.probabilityRuleFactSurvivorCuts(cuts.words, cuts.plural)} ${slots.probabilityRuleFactSurvivorSteady(self)}`]))
    } else {
      const s = facts.survivorDrift
      let text: string
      let plan = ''
      if (when === undefined) text = slots.probabilityRuleFactDriftNone(whose, ctx.careStops)
      else if (s === undefined) text = slots.probabilityRuleFactSurvivorNone(when, ctx.careStops)
      else {
        // U11 round 2, item P1: the median is over `s.futures` futures, `s.ranOutBy` of them already run out and sitting in
        // it at what their year paid (U4). None: the share alone. Under half: the share with how many (U6 dropped the
        // hedge). Half or more: no share (`halfRanOut`), the count, and where fact 3 has its figure, a pointer up to it.
        // Never a 1-in-10 drop: under half the share is sound. Both counts in the page's share words over every future.
        const futures = futuresOf(s.futures, n)
        const ran = futuresOf(s.ranOutBy, n).words
        text = halfRanOut(s.ranOutBy, s.futures)
          ? slots.probabilityRuleFactSurvivorRanOut(when, futures.words, futures.plural, ran, self, after.length > 0, ctx.careStops)
          : slots.probabilityRuleFactSurvivorDrift(when, shareOfPlan(s.ratio), self, futures.words, s.ranOutBy > 0 ? ran : null, ctx.careStops)
        if (s.limit !== undefined) {
          // Plan figures, exact by construction: printed to the dollar (a rounded limit could print above itself).
          const exact = (v: number) => formatEnteredDollar(Math.round(v))
          plan = `${slots.probabilityRuleFactSurvivorLimit(name, exact(s.limit.lowerLimit), exact(s.limit.survivorPlan), exact(s.limit.couplePlan), self)} ${slots.probabilityRuleFactSurvivorShare(ctx.survivorShare, ctx.defaultShare, ctx.survivorIsDefault, self)}`
        }
      }
      out.push(factOf(copy.probabilityRuleFactSurvivorLabel, [text, plan]))
    }
  }
  return out
}

const longest = (forms: readonly string[]): string => forms.reduce((a, b) => (b.length > a.length ? b : a), '')

/** R9's line at its widest for a rule: today's words, and the figure form at the widest exact dollars wherever a side of
 *  this plan can quote one, in the plan's own floor words, with the step-down clause wherever the household is a couple.
 *  A what-if cannot add or take away a budget, touch the hold figure or the medical, so the plan's frame is every side's;
 *  but a what-if's lines can make a ramped budget level, so any budget reserves the figure form. A plan with no budget and
 *  no hold figure never quotes one. */
function neverAsksReserve(style: SpendingStyleKind, plan: ScenarioDraft, ctx: RuleWordsContext, selves: readonly string[]): string {
  const name = styleName(style)
  const plain = slots.probabilityRuleNeverAsks(name, ctx.essentials)
  const budget = budgetGoverns(plan.budget)
  if (!budget && !holdFigureAnswered(plan.holdFigureReal)) return plain
  const entered = plan.health.oopMedicalAnnual
  const medical = entered !== undefined && entered > 0
  const words = budget ? copy.probabilityRuleEssentialsBudget : medical ? copy.probabilityRuleEssentialsHoldPastMedical : copy.probabilityRuleEssentialsHold
  // Floor and Ceiling's lower limit placed above the floor (U10's walk, C-W2), at its widest over the sides' words.
  const above =
    style === 'floor-and-ceiling' ? longest(selves.map((self) => slots.probabilityRuleLowerAbove(copy.probabilityRuleJustUnder, self, WIDE_EXACT, ctx.couple ? WIDE_EXACT : null, ctx.couple))) : null
  // The range forms (B-W11) wherever a budget's floor can move with the year, at their widest.
  const wide = { low: WIDE_EXACT, high: WIDE_EXACT }
  const ranges = budget
    ? [
        slots.probabilityRuleNeverAsksRange(name, words, WIDE_EXACT, WIDE_EXACT, ctx.couple, null, medical ? WIDE_EXACT : null),
        ...(ctx.couple ? [slots.probabilityRuleNeverAsksRange(name, words, WIDE_EXACT, WIDE_EXACT, true, wide, medical ? WIDE_EXACT : null)] : []),
      ]
    : []
  // The after-run-out sentence on every figure and range form (any reading can run out), at its widest base and dollars.
  const after = ` ${slots.probabilityRulePromiseAfter(ctx.couple ? 'alone' : null, WIDE_DOLLARS)}`
  return longest([
    plain,
    ...[
      slots.probabilityRuleNeverAsksFigure(name, words, WIDE_EXACT, ctx.couple, medical ? WIDE_EXACT : null, null, above),
      slots.probabilityRuleNeverAsksFigure(name, words, WIDE_EXACT, ctx.couple, medical ? WIDE_EXACT : null, ctx.couple ? WIDE_EXACT : null, above),
      ...ranges,
    ].map((line) => `${line}${after}`),
  ])
}

/** Floor and Ceiling's ceiling sentence at its widest (U10's walk, C-W2): each share at the widest its box can print (two
 *  decimals, U11 round 1, C4: up to 299.99% for the ceiling, 99.99% for the lower limit and the share below, 199.99%
 *  above), every side's words, the side's own figures and the door. */
const ceilingReserve = (selves: readonly string[]): string =>
  ` ${longest(selves.flatMap((self) => [true, false].flatMap((isDefault) => [true, false].map((door) => slots.probabilityRuleCeiling('299.99', self, '99.99', isDefault, door, '99.99', '199.99')))))}`

/** Fact 3's figure's bases at their widest (U6, R9): a couple's two, a household of one's one, each with every row it can have,
 *  the widest dollars and share words, and its essentials a range only where a budget's can move with the year. */
const wideAfterBases = (ctx: RuleWordsContext): AfterRunOutWords[] =>
  (ctx.couple ? (['couple', 'alone'] as const) : [null]).map((base) => ({
    base,
    paid: WIDE_DOLLARS,
    essentials: { low: ctx.essentialsPlural ? '999,998' : WIDE_EXACT, high: WIDE_EXACT },
    under: true,
    underSaid: true,
    plan: WIDE_DOLLARS,
    futures: slots.probabilityRuleRunOutsPart('more', undefined),
    nothing: slots.probabilityRuleRunOutsPart('more', undefined),
    enteredOut: { kind: 'more', n: undefined },
  }))

/** The facts group's widest form for a rule (each fact at its longest branch, widest figures and widest side words). */
function factsReserve(sideName: string, style: SpendingStyleKind, ctx: RuleWordsContext, selves: readonly string[], plan: ScenarioDraft, w: ReserveWidths): RuleFactsGroup['reserve'][number] {
  const name = styleName(style)
  const whose = ctx.couple ? null : slots.probabilityRuleWhose(ctx.name)
  const when = wideDriftWhen(ctx)
  const each = (f: (self: string) => string): string => longest(selves.map(f))
  const low = each((self) => longest([...lowReserve(name, style, self, ctx, w, true), slots.probabilityRuleNeverBelow(name, self, true)]))
  const medApart = ctx.medical ? ` ${slots.probabilityRuleMedicalApart(name, w.exact)}` : ''
  const stops = `${slots.probabilityRuleStops(name, 99, 98, ctx.name, ctx.secondName, true, true)}`
  // Floor and Ceiling off a limit: its counts, then the low year off a limit (a percentile or a tie's count).
  const offLow = each((self) => longest(lowReserve(name, style, self, ctx, w, true).slice(0, 2)))
  const facts: RuleFact[] = [
    factOf(
      copy.probabilityRuleFactDriftLabel,
      // Its three forms by how many had run out (U6, R7) at their widest words: with the count, without a share and with
      // the pointer, or not read.
      // Then the futures above the side's own spending at their widest (council P's Q1).
      [
        each((self) =>
          longest([
            slots.probabilityRuleFactDrift(when, copy.probabilityRuleJustUnder, self, WIDE_FUTURES, ctx.couple, WIDE_FUTURES, ctx.careStops),
            slots.probabilityRuleFactDriftRanOut(when, WIDE_FUTURES, true, WIDE_FUTURES, self, ctx.couple, true, ctx.careStops),
            slots.probabilityRuleFactDriftNone(whose, ctx.careStops),
          ]),
        ),
        each((self) => slots.probabilityRuleFactAbove(name, self === copy.probabilityRuleSelfPlan, self, WIDE_FUTURES, true, 99)),
      ],
    ),
    style === 'guardrails'
      ? factOf(copy.probabilityRuleFactCutsLabel, [slots.probabilityRuleFactCuts(WIDE_FUTURES, true, ctx.couple, w.skip, true), `${low}${medApart}`, stops])
      : factOf(copy.probabilityRuleFactLimitLabel, [
          `${longest([
            // Its count of futures with any year cut leads its count on a limit (U10's second read, B-H5).
            // Each limit's count with its own typical years (U10's small read, P-W1).
            `${longest((['lower', 'essentials', 'both'] as const).map((met) => `${slots.probabilityRuleFactLimitAny(WIDE_FUTURES, true, ctx.essentials, met, WIDE_ANY)}${wideYears(met === 'both' ? 'lowest' : met, ctx)}`))} ${longest([offLow, ...selves.map((self) => slots.probabilityRuleNeverBelow(name, self, true))])}`,
            low,
          ])}${medApart}`,
          ceilingReserve(selves),
        ]),
    ((): RuleFact => {
      // The tie to the heading at its widest: the longest share words and the ceiling's count (both forms, C-O4).
      const last = { share: slots.probabilityRuleRunOutsPart('fewer', undefined), heading: slots.xOfTenAtCeiling() }
      const part = slots.probabilityRuleRunOutsPart('more', undefined)
      const count = style === 'guardrails' ? slots.probabilityRuleFactRunOutsSplit(WIDE_FUTURES, true, part, part, name, last) : slots.probabilityRuleFactRunOuts(WIDE_FUTURES, true, name, last)
      // Its tables with every row, and the steady half wherever a caption can lead with a run-out count (any reading can).
      const self = longest(selves)
      const bases = wideAfterBases(ctx)
      return factOf(
        copy.probabilityRuleFactRunOutsLabel,
        [count, afterRunOutWords(bases, ctx)],
        [
          afterRunOutTable(bases, ctx, self, name, null),
          changesTable(name, null, { lost: part, lostCause: slots.probabilityRuleLostCause(self), saved: part, savedCause: slots.probabilityRuleSavedCause(self, 'cut-or-skip') }),
        ],
        slots.probabilityRuleSteady(name),
      )
    })(),
  ]
  if (ctx.couple) {
    facts.push(
      style === 'guardrails'
        ? factOf(copy.probabilityRuleFactSurvivorCutsLabel, [each((self) => `${slots.probabilityRuleFactSurvivorCuts(WIDE_FUTURES, true)} ${slots.probabilityRuleFactSurvivorSteady(self)}`)])
        : factOf(
            copy.probabilityRuleFactSurvivorLabel,
            // Its three forms by how many had run out (U11 round 2, item P1) at their widest words: the middle one, with its
            // count and hedge, is the longest.
            [
              each((self) =>
                longest([
                  slots.probabilityRuleFactSurvivorDrift(when, copy.probabilityRuleJustUnder, self, WIDE_FUTURES, null, ctx.careStops),
                  slots.probabilityRuleFactSurvivorDrift(when, copy.probabilityRuleJustUnder, self, WIDE_FUTURES, WIDE_FUTURES, ctx.careStops),
                  slots.probabilityRuleFactSurvivorRanOut(when, WIDE_FUTURES, true, WIDE_FUTURES, self, true, ctx.careStops),
                ]),
              ),
              each((self) => `${slots.probabilityRuleFactSurvivorLimit(name, w.exact, w.exact, w.exact, self)} ${slots.probabilityRuleFactSurvivorShare(ctx.survivorShare, ctx.defaultShare, ctx.survivorIsDefault, self)}`),
            ],
          ),
    )
  }
  return {
    heading: longest([slots.probabilityRuleFactsHeading(sideName, name, slots.xOfTenAtCeiling()), slots.probabilityRuleFactsHeadingUnread(sideName, name), slots.probabilityRuleFactsHeading(sideName, name, copy.probabilityLoading)]),
    ...(style === 'guardrails' && w.ownSettings ? { settings: slots.probabilityRuleOwnSettings(name) } : {}),
    intro: neverAsksReserve(style, plan, ctx, selves),
    facts,
  }
}

/** One side's facts group from its rule (R13), with its reserve over both rules. `loading`: the half's own (the review's
 *  S6), so the group fades exactly when its row does. `draft`: the side's own copy (R9's floor figure reads it), null
 *  where it has none. */
function factsGroupOf(
  side: RuleFactsGroup['side'],
  sideName: string,
  r: RuleSide,
  ctx: RuleWordsContext,
  selves: readonly string[],
  loading: boolean,
  draft: ScenarioDraft | null,
  plan: ScenarioDraft,
  widths: ReserveWidths,
): RuleFactsGroup {
  const style = styleOfSource(r.src)
  const name = styleName(style)
  const self = selfOf(r)
  const reserve = widths.styles.map((s) => factsReserve(sideName, s, ctx, selves, plan, widths))
  const base = { side, loading, reserve }
  // Not worked out: nothing is on its way, so no room is held under the one sentence that says why.
  const unread = (cause: UnreadCause): RuleFactsGroup => ({ ...base, reserve: [], heading: slots.probabilityRuleFactsHeadingUnread(sideName, name), facts: [], words: unreadSentences(cause, name, self).join(' ') })
  if (r.src.kind === 'pending') return { ...base, heading: slots.probabilityRuleFactsHeading(sideName, name, copy.probabilityLoading), facts: [] }
  if (r.src.kind === 'unread') return unread(r.src.cause)
  const counts = ruleCounts(r.src)
  if (counts === null) return unread('failed')
  const { count } = counts
  return {
    ...base,
    heading: slots.probabilityRuleFactsHeading(sideName, name, count),
    ...ownSettingsOf(style, draft),
    intro: neverAsksOf(style, draft, ctx, r.src.pair.facts, self),
    facts: factsOf(
      r.src.pair.facts,
      ctx,
      self,
      factsExtraOf(draft, r.src.pair.facts, self, r.isPlan, headingCountOf(count, readingCount(r.src.pair.ruled)?.n), {
        date: null,
        steady: captionRanOutLed(r.src.pair) && r.start.kind !== 'fell',
      }),
    ),
  }
}

/** A facts heading's count with its tenths, or undefined where either is missing. */
const headingCountOf = (words: string | undefined, tenths: number | undefined): FactsExtra['headingCount'] =>
  words === undefined || tenths === undefined ? undefined : { words, tenths: Math.min(10, tenths) }

/** The facts group's own-settings line (U10's walk, C-W9 fork a), from the side's own copy: present where it holds
 *  Guardrails with settings other than the usual ones, the reading's style the same. */
const ownSettingsOf = (style: SpendingStyleKind, draft: ScenarioDraft | null): { readonly settings?: string } =>
  style === 'guardrails' && ownGuardrailsOf(draft) ? { settings: slots.probabilityRuleOwnSettings(styleName(style)) } : {}

/** A side's rule was read (its two counts printed): its ring then reads it. */
const ruleRead = (r: RuleSide | null): r is RuleSide & { src: { kind: 'read' } } => r !== null && r.src.kind === 'read' && ruleCounts(r.src) !== null

/**
 * WHAT A HALF'S RING READS, decided here for every half, on both routes: your plan on either side, held under a run in
 * flight, a what-if, a kept one, Recommended. `entered` is the half's reading as entered and `rule` the same reading's rule
 * ({@link RuleSide}), so a reading held in flight keeps its own style and count. Your plan's rule is the headline's own pair
 * (`hostReadingFor`), the count and the stop year the page's lead gives, so the two can never part. Where the rule was not
 * worked out, or there is none, the ring stays as entered.
 */
function halfReading(entered: WhatIfReading | null, rule: RuleSide | null): { readonly reading: WhatIfReading | null; readonly readWith: ReadWith } {
  return ruleRead(rule) ? { reading: rule.src.pair.ruled, readWith: 'style' } : { reading: entered, readWith: 'as-entered' }
}

// ── Still working: what your plan's style does, in the key-metric column ────────────────────────────────────────────
//
// THE SEAT (council wf_22a9236a-e6a; docs/decisions/spending-rule-council-u7-date-seat.md): for every date household whose
// plan holds a style, one block in the key-metric column (on Odds by stop year, under the chart, before its notes), and the
// four facts as the left column's last block.
//
// WHAT IT SAYS. Where the answer is read with the style, the page's lead and the line under it already give the date, what
// it costs, its odds without the style and the date without it, on every Analysis tab. So the block holds what they leave
// out: how many futures run out at that stop year and what such a future then lives on, that the style reacts to the
// markets, and where the facts are. It opens on the stop year, the style and your plan: a what-if beside it can hold the
// same style at the same year, and a run-out count with no owner could be either side's. The steady half ("can't repair a
// plan that runs out in a steady market") closes fact 3, as under every ring whose caption leads with a run-out count.
// Where the answer stays as entered, the block says why the style was not read, or, on the essentials' own date, what the
// style can't do; its facts have no stop year there and the facts block says so.
//
// WHOSE WORDS. Every part reads the headline's own reading (`headlineReadingFor`), state, stop year, counts and facts, so the
// block and the lead can never part. Nothing is recomputed. Only your plan carries it: a what-if has no date of its own.

/** The state of the date read with the style: the headline's own, or the style not worked out. Where the answer is the
 *  essentials' own date the style finds none and neither does the full budget as entered. */
export type RuleDateState = WorkingHeadlineState | TypedStopState['state'] | 'unread'

export interface RuleDateView {
  readonly id: string
  /** The block's name for assistive tech (a group). */
  readonly label: string
  readonly state: RuleDateState
  /** The answer is the provisional tier: a mark for whoever waits on the final one. The page's own line beside its title
   *  says it to the reader, for everything on the page. */
  readonly provisional: boolean
  /** That the style was not worked out, over its reason; null wherever it was read. */
  readonly line: string | null
  readonly caption: string
  /** The right half is your plan: its ring is described by the block (R11's tie, as the retired route's rule row). */
  readonly describesCompared: boolean
}

const RULE_DATE_ID = 'probability-rule-date'

/** The date route's two headline arms on a plan that holds a style. */
type StyledDateHeadline = Extract<HeadlineReading, { kind: 'working' | 'entered' }>

const ruleDateStateOf = (r: HeadlineReading | null): RuleDateState | null =>
  r === null || r.kind === 'today' || r.kind === 'retired' ? null : r.kind === 'working' ? r.state : r.why === 'unread' ? 'unread' : 'neither'

/** The rings view's pointer to the facts ("under the rings": on the phone and by ear they come before the key-metric
 *  column); Odds by stop year keeps the retired route's "below", where the facts do follow. Keyed to the chart, never to
 *  layout. */
const ruleDatePointer = (ctx: RuleWordsContext, chart: ProbabilityChart): string =>
  chart === 'odds' ? pointerOf(ctx) : ctx.couple ? copy.probabilityRuleDateFactsUnderCouple : copy.probabilityRuleDateFactsUnderSingle

/** A count of a side's futures that run out, as a share of them with no noun of its own ("about 19 of 100", "all"). */
function runOutsPart(facts: SpendingRuleFacts): string {
  const s = futuresOf(facts.runOuts, facts.futures)
  return s.kind === 'every' ? copy.probabilityRuleRunOutsAll : slots.probabilityRuleRunOutsPart(s.kind, s.n)
}

/** The calendar year the answer read with the style stops work in. */
const stopYearIn = (r: Extract<HeadlineReading, { kind: 'working' }>): number => r.draft.startCalendarYear + r.stop.offsetYears
/** …and whether the stop they entered was in a year before the plan's first: nobody stops in the year above, so no line names it. */
const stopPassedIn = (r: Extract<HeadlineReading, { kind: 'working' }>): boolean => r.stop.offsetYears === 0 && stopPassedOf(r.draft) !== undefined

function ruleDateBlock(r: StyledDateHeadline, ctx: RuleWordsContext, chart: ProbabilityChart): Pick<RuleDateView, 'line' | 'caption'> {
  const name = styleName(r.style)
  if (r.kind === 'working') {
    const words = [slots.probabilityRuleDateRunOuts(stopPassedIn(r) ? null : stopYearIn(r), name, runOutsPart(r.facts)), copy.probabilityRuleRunOutClause, slots.probabilityRuleReactsShort(name), ruleDatePointer(ctx, chart)]
    return { line: null, caption: words.join(' ') }
  }
  if (r.why === 'essentials') return { line: null, caption: slots.probabilityRuleReacts(name) }
  return { line: (r.typed ? slots.probabilityRuleOddsUnread : slots.probabilityRuleDateUnread)(name), caption: unreadSentences(r.cause, name, copy.probabilityRuleSelfPlan).join(' ') }
}

const FACTS_HEADING: Readonly<Record<StopYearBasis, (rule: string, year: number, odds: string) => string>> = {
  searched: slots.probabilityRuleDateFactsHeading,
  'window-last': slots.probabilityRuleDateFactsHeadingLastYear,
  typed: slots.probabilityRuleDateFactsHeadingTyped,
}

/** The facts block on the date route: one group, your plan's, headed with the style and the stop year its answer gives, its
 *  date, the stop they typed or the last year B9 tries, and read there; a plain sentence where the answer stays on the essentials' own
 *  date; R16's words where the style is unread. It holds NO reserve: on the phone it sits before the key-metric column,
 *  where held room is a blank gap, and its words change only when the plan's own answer does. */
function ruleDateFactsGroup(r: StyledDateHeadline, ctx: RuleWordsContext): RuleFactsGroup {
  const name = styleName(r.style)
  const self = copy.probabilityRuleSelfPlan
  // One group, at the facts block's full width: your plan's alone, whatever the what-if holds.
  const base = { side: 'both' as const, loading: false, reserve: [] }
  if (r.kind === 'entered') {
    return r.why === 'unread'
      ? { ...base, heading: slots.probabilityRuleFactsHeadingUnread(copy.probabilityPlanTitle, name), facts: [], words: unreadSentences(r.cause, name, self).join(' ') }
      : { ...base, heading: slots.probabilityRuleDateFactsHeadingNone(name, lastYearTried(r.draft.startCalendarYear, r.windowYears)), facts: [], words: slots.probabilityRuleDateNoFacts(name) }
  }
  const year = stopYearIn(r)
  const passed = stopPassedIn(r)
  const odds = readingText(r.ruled)
  // Still working every reading is a stop year's, which always gives a count.
  if (odds === null) throw new Error('probabilityView: a stop year with no odds')
  return {
    ...base,
    heading: passed ? slots.probabilityRuleDateFactsHeadingPassed(name, odds) : FACTS_HEADING[r.stop.basis](name, year, odds),
    ...ownSettingsOf(r.style, r.draft),
    intro: neverAsksOf(r.style, r.draft, ctx, r.facts, self),
    // The pairing is at that stop year, so each lost and saved sentence opens with it.
    facts: factsOf(r.facts, ctx, self, factsExtraOf(r.draft, r.facts, self, true, headingCountOf(odds, readingCount(r.ruled)?.n), { date: year, steady: true, ...(passed ? { passed } : {}) })),
  }
}

/** KTD16's two pair tokens, one home (gap 9's U9: Cash Flows' paired form reads the same test). The spending style a
 *  bundle's copy holds, as an identity token: its style lever's choice, else the plan's own. */
export function effectiveStyleToken(bundle: readonly WhatIfLeverV6[], draft: Pick<ScenarioDraft, 'spendingStyle'>): string {
  const lever = bundle.find((l) => l.kind === 'spending-style')
  return canonicalIdentityToken(lever === undefined || lever.kind !== 'spending-style' ? (draft.spendingStyle ?? null) : lever.choice.kind === 'rule' ? lever.choice.rule : null)
}

/** The non-style levers as a set: each lever's own token, sorted (the review's H2: a bundle's order is the order of the
 *  household's clicks, never a difference). */
export function nonStyleToken(bundle: readonly WhatIfLeverV6[]): string {
  return bundle
    .filter((l) => l.kind !== 'spending-style')
    .map((l) => canonicalIdentityToken(l))
    .sort()
    .join('\n')
}

// ── The halves ──────────────────────────────────────────────────────────────────────────────────────────────────

/** The rows that are there, in order. */
const rowsOf = (...rows: readonly (ReadingRow | undefined)[]): ReadingRow[] => rows.filter((r): r is ReadingRow => r !== undefined)

/** A spine reading's rows: the half's first rows (`lead`: its rule's, its `rule-scope` line), the survivor row with its
 *  basis and its income step-down, and the essentials row where the relief gate earns it. `headline` is the reading as
 *  entered, whatever the ring reads: the relief compares the essentials with it, and under a rule row that is the count
 *  printed just above. */
function headlineRows(
  headline: Headline,
  extras: HeadlineExtras,
  planClock: AnswerNotes['planClock'],
  lead: readonly ReadingRow[],
  survivorLine: SurvivorLineFacts,
): ReadingRow[] {
  // The rule's row is the first of the block (R11), so it fades with the headline's rows.
  const rows: ReadingRow[] = [...lead]
  const s = extras.survivorReading
  // The survivor and essentials counts are read on spending as entered (`buildSurvivorReading`, the floor track): wherever a
  // rule row shows above them, each row says it is without that row's rule (pass 4; keyed on the row since pass 5, so a
  // style that built no rule is labelled too), and holds its widest labelled forms (pass 5), so a landing never grows it.
  const ruleAbove = lead.find((r) => r.rule !== undefined)?.rule
  const survivorMeta = ruleAbove?.survivor
  if (s !== undefined && OUTCOME_PRESENTATION[s.outcomeState].verdictWordKey !== null) {
    // What the survivor's spending is read without, said on the line too (R8 and B16 of the U11 cold read): where both halves
    // carry it, it is said once under both, after the rule's caption, so its "This" alone could bind to the caption. Read
    // once for the page (`survivorLine`), so the two halves' lines stay one shared line from the first frame on.
    const basis = spendingBasisLine(s.spendingBasis, survivorLine.without, false, survivorLine.care, survivorLine.purchases)
    // The old survivor card's context, in its order (`SurvivorReadout.tsx`, deleted at RC4): what the survivor spends,
    // then what the survivor's income does, where it steps down by a figure that prints.
    const stepDown = stepDownLine(s, survivorLine.noBenefit)
    rows.push(survivorRow(verdictReadingText(s.outcomeState, s.xOfTen.value), survivorMeta, [basis, purchaseAddedNote(basis, survivorLine), stepDown, stepDown === null ? null : survivorLine.cutLine]))
  }
  const relief = floorRelief(headline, extras.floorReading, planClock.yearsSincePlanBuilt)
  if (relief !== null) {
    rows.push({
      kind: 'essentials',
      text: slots.probabilityEssentialsRow(verdictReadingText(relief.reading.outcomeState, relief.reading.xOfTen.value), ruleAbove !== undefined),
      ...(ruleAbove !== undefined ? { textReserve: ruleAbove.essentialsReserve } : {}),
      notes: relief.trimNote === null ? [] : [relief.trimNote === 'fresh' ? copy.floorReadoutTrimNote : slots.floorReadoutTrimNoteSince(planClock.startCalendarYear)],
    })
  }
  return rows
}

/** What the survivor row's lines need from the plan's own draft, read once for the page. */
interface SurvivorLineFacts {
  readonly without: { readonly rule: string } | 'either' | null
  readonly care: CareBesideSpending
  readonly purchases: boolean
  /** The half's what-if adds the only purchase there is: its own line there, so the spending line stays one shared line. */
  readonly purchaseAdded?: boolean
  /** The household's own Social Security cut (`cutLineOf`): the step-down's two incomes hold the smaller benefit. */
  readonly cutLine: string | null
  /** The plan counts no Social Security at all, so no benefit can end. */
  readonly noBenefit: boolean
}

/** The purchases line of a half whose what-if adds the only one, beside a spending figure that leaves it out. */
const purchaseAddedNote = (basis: string | null, line: SurvivorLineFacts): string | null => (basis !== null && line.purchaseAdded === true ? copy.purchasesWhatIfNote : null)

/** The survivor row: its count, then the lines that say what the survivor spends and how their income steps down. */
function survivorRow(count: string, meta: NonNullable<ReadingRow['rule']>['survivor'] | undefined, notes: readonly (string | null)[]): ReadingRow {
  return {
    kind: 'survivor',
    text: slots.probabilitySurvivorRow(count, meta?.rule),
    ...(meta !== undefined ? { textReserve: meta.reserve } : {}),
    notes: notes.filter((n): n is string => n !== null),
  }
}

/** Still working (the finish plan's step 6): a half's first rows, then how the one left on their own fares at the stop year
 *  the half's ring reads, in the ring's own statistic and on the spending the ring reads. No row where the run holds no
 *  such future. The spending line gives the full budget's figures, so an essentials' date says what it is on instead. */
function dateRows(ring: WhatIfReading | null, survivor: DateSurvivor | undefined, lead: readonly ReadingRow[], survivorLine: SurvivorLineFacts): ReadingRow[] {
  if (ring?.kind !== 'offset' || survivor === undefined || survivor.offsetYears !== ring.reading.offsetYears) return [...lead]
  const reading = ring.track === 'floor' ? survivor.floor : survivor.lifestyle
  const count = reading === undefined ? null : countWords({ kind: 'offset', reading, track: ring.track })
  if (count === null) return [...lead]
  const stepDown = stepDownLine(survivor, true)
  const basis = spendingBasisLine(survivor.spendingBasis, survivorLine.without, true, survivorLine.care, survivorLine.purchases)
  const notes = ring.track === 'floor' ? [copy.probabilitySurvivorEssentials] : [basis, purchaseAddedNote(basis, survivorLine), stepDown, stepDown === null ? null : survivorLine.cutLine]
  return [...lead, survivorRow(count, lead.find((r) => r.rule !== undefined)?.rule?.survivor, notes)]
}

/** The ring for a half's reading ({@link halfReading}), on its route (the caption names the pass it reads and a stop year the
 *  plan has passed). */
function ringOf({ reading, readWith }: ReturnType<typeof halfReading>, startCalendarYear: number, { yearsSincePlanBuilt, passedStop }: BandPlanClockAnchor, last: LastStopper | undefined): RingSlot {
  if (reading === null) return { kind: 'empty', caption: copy.snapshotRingNoReading }
  return { kind: 'face', face: ringFace(reading, readWith, startCalendarYear, yearsSincePlanBuilt, last, passedStop) }
}

type AltState =
  | { readonly kind: 'empty' }
  | { readonly kind: 'waiting' }
  | { readonly kind: 'pending' }
  | { readonly kind: 'error' }
  | { readonly kind: 'words'; readonly words: string }
  | { readonly kind: 'ready'; readonly reading: WhatIfReading; readonly extras?: HeadlineExtras; readonly ruled?: RuledOffset; readonly survivor?: DateSurvivor; readonly updating: boolean }

/** A side's state from its slot (the What if page's own reading of it, `WhatIfPage.tsx`'s `readingState`). A kept
 *  what-if whose lever no longer applies (a line, account or person gone, everyone now retired) is the slot's refusal:
 *  its words, and nothing run (insight 102: never the pointer dropped and the rest run). */
function sideState(side: { readonly bundle: readonly WhatIfLeverV6[]; readonly view: WhatIfSlotView | null }, snapshot: MemoryModelSnapshot): AltState {
  if (side.bundle.length === 0) return { kind: 'empty' }
  const a = snapshot.answer
  const v = side.view
  if (v === null) return a.kind === 'date' && a.tier !== 'final' ? { kind: 'waiting' } : { kind: 'pending' }
  if (v.kind === 'refused') return { kind: 'words', words: refusalWords(v.refusal, snapshot.draft.startCalendarYear) }
  if (v.kind === 'withheld') return { kind: 'words', words: WITHHELD_WORDS[v.reason] }
  if (v.kind === 'answer-error') return { kind: 'error' }
  const m = v.many
  if (m.kind === 'loading') return (a.kind === 'date' || a.kind === 'headline') && a.tier !== 'final' ? { kind: 'waiting' } : { kind: 'pending' }
  if (m.kind === 'error') return { kind: 'error' }
  const { whatIf, extras, ruled, survivor } = m.value
  return { kind: 'ready', reading: whatIf, ...(extras !== undefined ? { extras } : {}), ...(ruled !== undefined ? { ruled } : {}), ...(survivor !== undefined ? { survivor } : {}), updating: m.updating }
}

// ── The subsidy-rules health line ───────────────────────────────────────────────────────────────────────────────

/** The widest figure the health line's reserve holds (a seven-digit lifetime cost, wider than any the design reaches). */
const HEALTH_RESERVE_FIGURE = '9,999,000'

/**
 * THE HEALTH LINE (the register's Tier 0 *The subsidy-rules comparison lost its lifetime health-cost line with RC10…*;
 * council 2026-07-03: the rules' effect sits in the years before Medicare and can barely move the odds, so the odds alone
 * read calmer than the cost). Printed only where your plan is one side and the other tries the subsidy rules (its words,
 * "in your plan", name your plan): the left what-if beside your plan, or a kept what-if on the right beside the left's
 * empty bundle (then from the right slot's view, the what-if named). Each side's figure is its own run's median of each future's lifetime
 * health cost (`lifetimeHealthMedianReal`), never a difference of two medians; both on the same futures (KTD11). Printed
 * in Health Care's dialect (`formatDeltaDollar`, the hero that prints the plan's same figure), and only once both sides
 * landed on the slot's current key: a half-landed pair prints nothing, never one side beside a stale other. Two figures
 * that print alike read "either way", quoted once.
 *
 * WHERE MONEY RUNS OUT. Each future's lifetime sum accrues only the years it could pay for (`taxOverlay.ts`), so where
 * any future of either side runs out the figures can read low, and the line carries Health Care's own clause
 * (`healthLifetimeStopsAtRunOut`, the same statistic's caveat there). `planRanOut` is the plan side's: known on the spine
 * (the committed answer's `depletionYears`); the working route's plan run carries no such flag yet, so there only the
 * what-if side's (`whatIfHealthRanOut`, its own run's) can add it.
 */
export function healthLine(view: WhatIfSlotView | null, name?: string, planRanOut = false, rules?: boolean): string | null {
  if (view === null || view.kind !== 'shown') return null
  const { many, planHealth } = view
  if (many.kind !== 'ready' || many.updating || planHealth.kind !== 'ready' || planHealth.updating) return null
  const whatIf = many.value.whatIfHealthReal
  if (whatIf === undefined) return null
  // Health Care's grain (its lifetime block, `deltaDollarBlock`): the plan's figure here is the same statistic off the same
  // futures (`lifetimeHealthMedianReal`), and on the $10,000 grain it printed ~$340,000 one press from Health Care's
  // ~$345,000 (the rules line's door Caddie walk, b9-cloud-30; insight 146).
  const fmt = deltaDollarBlock(whatIf, planHealth.value)
  const a = fmt(whatIf)
  const b = fmt(planHealth.value)
  // `name`: the what-if sits on the right (your plan the left's empty bundle), so it is named, never "this way". `rules`:
  // the what-if changes the subsidy rules alone (the rules line's door opens one on current law), so each side's rules
  // are named, never a bare "this way" and "in your plan".
  const line =
    a === b
      ? slots.subsidyRegimeCostEven(a)
      : name !== undefined
        ? slots.subsidyRegimeCostDeltaWith(name, a, b)
        : rules === false
          ? slots.subsidyRegimeCostDeltaCurrentLaw(a, b)
          : rules === true
            ? slots.subsidyRegimeCostDeltaBigger(a, b)
            : slots.subsidyRegimeCostDelta(a, b)
  return planRanOut || many.value.whatIfHealthRanOut === true ? `${line} ${copy.healthLifetimeStopsAtRunOut}` : line
}

// ── The page ────────────────────────────────────────────────────────────────────────────────────────────────────

export function probabilityView(input: ProbabilityInput): ProbabilityView {
  const { snapshot, notes, whatIf, record } = input
  const elevated = selectElevatedAnswer(snapshot, input.onRetry, notes.planClock)
  if (elevated.kind === 'fallback') {
    return { kind: 'fallback', missing: missingFactsView(missingRequiredFacts(snapshot.draft), snapshot.draft, input.readOnly) }
  }
  if (elevated.view.kind === 'pending') return { kind: 'pending', words: copy.answerPending }
  if (elevated.view.kind === 'compute-error') {
    return { kind: 'compute-error', words: copy.answerError, retry: copy.answerRetry, onRetry: elevated.view.onRetry }
  }
  const answer = snapshot.answer
  if (answer.kind !== 'headline' && answer.kind !== 'date') {
    return { kind: 'pending', words: copy.answerPending }
  }
  const startCalendarYear = answer.draft.startCalendarYear
  const forOne = answer.draft.people.length === 1
  const last = lastStopperOf(answer.draft)
  /** Who stops last in a what-if's own copy: a later-stop lever moves it, so your plan's name never goes under its ring. */
  const lastOfBundle = (bundle: readonly WhatIfLeverV6[]): LastStopper | undefined => {
    const copied = copyOf(bundle)
    return copied === null ? undefined : lastStopperOf(copied)
  }
  const planClockYears = notes.planClock.yearsSincePlanBuilt
  // Your plan's main answer, read with the style it holds: the page's lead and your plan's ring.
  const headline = hostReadingFor(answer)
  // Your plan's reading as entered, at the stop year its ring reads: the headline's own year where that reads the style.
  const plan = headline.kind === 'working' ? headline.entered : planReadingFor(answer)
  // How the rings' runs spend once work stops, your plan's and every what-if's alike (KTD12): the essentials alone where your
  // plan's answer is the essentials' own date, so no line beside a ring calls its count "with spending as entered" there.
  const ringTrack: SpendTrack = plan?.kind === 'offset' ? plan.track : 'full'
  const offer = recommendedOffer(record)
  const kept = snapshot.draft.keptWhatIfs ?? []
  const keptName = (pick: string): string | undefined => {
    const id = keptIdOf(pick)
    return id === undefined ? undefined : kept.find((k) => k.id === id)?.name
  }
  // A pick the household can no longer make (a record gone stale, a kept what-if deleted) falls back to the default.
  const leftKeptName = keptName(whatIf.pick)
  const pick: LeftPick =
    whatIf.pick === 'recommended' ? (offer.kind === 'runnable' ? 'recommended' : 'new') : leftKeptName !== undefined ? whatIf.pick : 'new'
  const newName = whatIf.newName ?? copy.probabilityPickNew
  const altName =
    pick === 'recommended'
      ? copy.probabilityPickRecommended
      : leftKeptName !== undefined
        ? whatIf.changed === true
          ? slots.probabilityKeptChanged(leftKeptName)
          : leftKeptName
        : newName
  const alt = sideState(whatIf, snapshot)
  const right = input.compared
  const rightKeptName = right === undefined ? undefined : keptName(right.pick)
  // One thing per side: the recommendation on the left (a door's "Try it in the plan" put it there) leaves the right
  // reading your plan, never Recommended beside itself.
  const rightPick: RightPick =
    right === undefined
      ? 'plan'
      : right.pick === 'recommended'
        ? offer.kind === 'runnable' && pick !== 'recommended'
          ? 'recommended'
          : 'plan'
        : rightKeptName !== undefined
          ? right.pick
          : 'plan'
  const rightName = rightPick === 'recommended' ? copy.probabilityPickRecommended : (rightKeptName ?? copy.probabilityPlanTitle)

  // ── Your plan's own reading (the right half's by default; the left half's while its bundle is empty) ──
  const planExtras = answer.kind === 'headline' ? headlineExtras(answer.result) : undefined

  // ── The spending rule (gap 9's U7): each side's row, and on the date route your plan's date beside it ──
  const retired = answer.kind === 'headline'
  const planStyle: SpendingStyleKind | undefined = answer.draft.spendingStyle?.style
  /** The style a bundle's copy holds: its style lever's choice, else the plan's (known before its run lands). */
  const styleOfBundle = (bundle: readonly WhatIfLeverV6[]): SpendingStyleKind | undefined => styleOfBundleIn(bundle, planStyle)
  // Every side's run carries the rule its copy holds: your plan's headline run, a what-if, a kept what-if and Recommended
  // alike (`useWhatIf`'s two slots). `rightRun`: the bundle the right half runs, null where it reads your plan.
  const rightRun = rightPick === 'plan' || right === undefined ? null : right.bundle
  const anyStyle = planStyle !== undefined || styleOfBundle(whatIf.bundle) !== undefined || (rightRun !== null && styleOfBundle(rightRun) !== undefined)
  // THE PAIR LAW (the caption council's item 7): two DIFFERENT rules on the two halves, decided once from the rules the two
  // bundles hold (your plan's own for an empty bundle or the right half on your plan), never from either half's landing.
  // All retired alone: it is the two captions' law, and still working no caption stands under a ring.
  const leftStyle = styleOfBundle(whatIf.bundle)
  const rightStyle = rightRun === null ? planStyle : styleOfBundle(rightRun)
  const pairForm = retired && leftStyle !== undefined && rightStyle !== undefined && leftStyle !== rightStyle
  // Council P's Q2 (U11): still working, two different styles side by side price Guardrails' half on Floor and Ceiling's own
  // measure, the futures below the plan with the ones at the essentials as a part of them, in print and in speech alike. The
  // all-retired pair keeps its captions' law (the U7 chair's item 7).
  const workingRival = !retired && leftStyle !== undefined && rightStyle !== undefined && leftStyle !== rightStyle
  const halfPick = (style: SpendingStyleKind): PriceFormPick => (workingRival && style === 'guardrails' ? 'like-for-like' : 'first')
  const ruleCtx = ruleWordsContextOf(answer.draft, anyStyle, pairForm)
  const balancesYear = input.balancesYear ?? oneTimeSaveYear(snapshot.draft, undefined)
  /** R16's second cause: why a copy (the plan's own draft for an empty bundle) that holds a style built no rule, read
   *  through the same call `buildParams` spreads the rule from (insight 081); null where it built one, or none. */
  /** A bundle's copy of the plan (the plan's own draft for an empty bundle), through the same call the run takes; null
   *  where the copy does not apply (the slot's refusal). */
  const copyOf = (bundle: readonly WhatIfLeverV6[]): ScenarioDraft | null => {
    if (bundle.length === 0) return answer.draft
    const applied = applyBundle(answer.draft, bundle, balancesYear)
    return applied.ok ? applied.draft : null
  }
  const unbuiltCause = (bundle: readonly WhatIfLeverV6[]): UnreadCause | null => {
    const copied = copyOf(bundle)
    return copied === null ? null : unbuiltCauseOf(copied)
  }
  /** A what-if run's rule, all its figures from that one run: the all-retired run's own summary, or, still working, the same
   *  run's reading at the stop year it ran at (never that summary's count, which is the all-retired statistic). Null where the
   *  run carried no rule. */
  const sourceOf = (run: { readonly entered: WhatIfReading; readonly extras?: HeadlineExtras | undefined; readonly ruled?: RuledOffset | undefined }): RuleSource | null => {
    const half = styledHalfOf(run)
    if (half === null) return null
    return half.kind === 'read' ? { kind: 'read', style: half.pair.facts.style, pair: half.pair } : { ...half, cause: 'failed' }
  }
  /** Your plan's rule: the headline's own pair, or, all retired, why it was not worked out. Still working that reason is the
   *  key-metric column's, and your plan's ring stays as entered with no row. */
  const planRule = ((): RuleSide | null => {
    // Where its rule starts, all retired (still working no caption stands under a ring).
    const start = retired ? startReadOf(answer.draft, input.planRuleSteady ?? undefined) : REACTS
    const ofPlan = (src: RuleSource, price: string | null): RuleSide => ({
      src,
      isPlan: true,
      recommended: false,
      loading: false,
      price,
      spokenPrice: price,
      skip: skipOf(answer.draft),
      lowerShare: lowerShareOf(answer.draft),
      start,
    })
    if (headline.kind === 'working') {
      // Beside any what-if, whose own ring prices its style, so neither side looks free; and with no date, where the lead
      // gives no count for the price to stand with (S1). Else the price is under the lead.
      const alone = whatIf.bundle.length === 0 && rightRun === null
      const price = alone && headline.stop.basis !== 'window-last' ? null : stylePrice({ ...headline, dateGained: gainsDate(headline.state) }, answer.draft, 'full', 'plan', halfPick(headline.style))
      return ofPlan({ kind: 'read', style: headline.style, pair: headline }, price)
    }
    if (plan?.kind !== 'headline') return null
    const src = sourceOf({ entered: plan, extras: planExtras })
    if (src !== null) return ofPlan(src, null)
    if (planStyle === undefined) return null
    const cause = unbuiltCause([])
    return cause === null ? null : ofPlan({ kind: 'unread', style: planStyle, cause }, null)
  })()

  // ── Still working, your plan's style in the key-metric column and the facts: the headline's own reading, never recomputed ──
  const dateView = elevated.kind === 'date' && elevated.view.kind === 'dates' ? elevated.view : null
  const heroTrack: DateTrackOutcome | null = (() => {
    if (dateView === null) return null
    const split = composeDateSplit(dateView.floor, dateView.lifestyle)
    return split.kind === 'single' ? split.track : split.lifestyle
  })()
  // Which chart the panel draws: Odds by stop year exists on the date route only.
  const chart: ProbabilityChart = input.chart === 'odds' && dateView !== null ? 'odds' : 'rings'
  const styledDate: StyledDateHeadline | null = dateView !== null && (headline.kind === 'working' || headline.kind === 'entered') ? headline : null
  const styledDateState = ruleDateStateOf(styledDate)
  const ruleDateView: RuleDateView | undefined =
    styledDate === null || styledDateState === null
      ? undefined
      : {
          id: RULE_DATE_ID,
          label: slots.probabilityRuleDateGroup(styleName(styledDate.style)),
          state: styledDateState,
          provisional: dateView?.provisional === true,
          ...ruleDateBlock(styledDate, ruleCtx, chart),
          describesCompared: rightPick === 'plan',
        }
  /** A side's rule from its run's state: the landed reading (faded while a run is in flight, its seat held while the
   *  last-read style is a rule), the pending seat while a style is chosen and nothing has landed, or R16's words. A
   *  side's own run is a what-if's; only the plan's own reading (an empty bundle, or the plan held under a run in flight)
   *  is your plan's. `view`: the side's slot, whose rule lane says where a typed start sits; `recommended`: the side shows
   *  the saved recommendation. */
  const sideRule = (
    state: AltState,
    bundle: readonly WhatIfLeverV6[],
    landed: LandedFigure | null | undefined,
    view: WhatIfSlotView | null,
    recommended: boolean,
  ): RuleSide | null => {
    // On the essentials' own date every copy runs as entered, like your plan's ring: no side has a reading to wait for.
    const style = ringTrack === 'floor' ? undefined : styleOfBundle(bundle)
    /** `ranOn`: the bundle this reading was run on, which a reading held in flight does not share with the half's own. */
    const own = (src: RuleSource, loading: boolean, ranOn: readonly WhatIfLeverV6[] = bundle): RuleSide => {
      const c = copyOf(bundle)
      const priced = copyOf(ranOn) ?? answer.draft
      const base = priceBaseOf(ranOn)
      return {
        src,
        isPlan: false,
        recommended,
        loading,
        price: halfPrice(src, pairForm, priced, base, halfPick(src.style)),
        spokenPrice: src.kind === 'read' ? stylePrice({ ...src.pair, dateGained: false }, priced, 'full', base, halfPick(src.style)) : null,
        skip: skipOf(c),
        lowerShare: lowerShareOf(c),
        // Off the copy the reading ran on; a reading held in flight is another bundle's or answer's, so where that copy holds a
        // typed share its start is not this lane's to say.
        start: !retired
          ? REACTS
          : ranOn.some((l) => l.kind === 'stock-fall')
            ? { kind: 'fell' }
            : loading && typedStartOf(copyOf(ranOn))
              ? { kind: 'pending' }
              : startReadOf(copyOf(ranOn), view?.kind === 'shown' ? view.rule?.steady : undefined),
      }
    }
    const pendingSeat = (): RuleSide | null => (style === undefined ? null : own({ kind: 'pending', style }, true))
    switch (state.kind) {
      case 'empty':
        return planRule
      case 'waiting':
        return pendingSeat()
      case 'pending': {
        if (landed?.kind === 'plan') return planRule === null ? pendingSeat() : { ...planRule, loading: true }
        if (landed?.kind === 'reading') {
          const held = sourceOf({ entered: landed.pair.whatIf, extras: landed.pair.extras, ruled: landed.pair.ruled })
          if (held !== null) return own(held, true, landed.bundle)
        }
        return pendingSeat()
      }
      case 'error':
      case 'words':
        return null
      case 'ready': {
        const read = sourceOf({ entered: state.reading, extras: state.extras, ruled: state.ruled })
        if (read !== null) return own(read, state.updating)
        if (style === undefined) return null
        const cause = unbuiltCause(bundle)
        return cause === null ? null : own({ kind: 'unread', style, cause }, state.updating)
      }
    }
  }
  /** Every side a half's rule sentences may name while its seat stands: a half fixed on your plan's own reading (the
   *  right half on your plan, the left's empty bundle) names your plan alone; any other may show the plan's reading held
   *  in flight, then its own. */
  const selvesFor = (side: HalfView['side']): readonly string[] =>
    (side === 'compared' && rightPick === 'plan') || (side === 'alternative' && alt.kind === 'empty')
      ? [copy.probabilityRuleSelfPlan]
      : [copy.probabilityRuleSelfPlan, (side === 'alternative' ? pick : rightPick) === 'recommended' ? copy.probabilityRuleSelfRecommended : copy.probabilityRuleSelfWhatIf]
  /** The bundle a half runs: the left's what-if, the right's kept what-if (none where the right half is your plan). */
  const bundleOf = (side: HalfView['side']): readonly WhatIfLeverV6[] => (side === 'alternative' ? whatIf.bundle : (rightRun ?? []))
  /** What a half's rule reserve may hold (`ReserveWidths`): a half fixed on your plan's reading reads your plan's draft and
   *  your plan's rule; any other half your plan's draft and its own copy, its shown reading, and every reading its pick has
   *  landed (pass 3: one held in flight from an older bundle never narrows the box at the next landing), and (pass 3b, in
   *  place of S2's both rules always) each rule that can show on it: your plan's, its copy's (the run pending in flight
   *  included), the reading it shows, and every reading its pick has landed. */
  const widthsFor = (side: HalfView['side'], r: RuleSide): ReserveWidths => {
    const planFixed = selvesFor(side).length === 1
    const bundle = bundleOf(side)
    const own = planFixed ? null : copyOf(bundle)
    const drafts = own === null ? [answer.draft] : [answer.draft, own]
    const held = planFixed ? [] : side === 'alternative' ? (whatIf.heldRules ?? []) : (right?.heldRules ?? [])
    const shown = [...(r.src.kind === 'read' ? [r.src.pair.facts] : []), ...held]
    const can = new Set<SpendingStyleKind | undefined>([styleOfSource(r.src), planStyle, own?.spendingStyle?.style, styleOfBundle(bundle), ...held.map((f) => f.style)])
    return widthsOf(drafts, planFixed ? [styleOfSource(r.src)] : ALL_STYLES.filter((s) => can.has(s)), shown)
  }
  /** What a price landing under this half's ring would be read off, for its reserve; null on a half fixed on your plan's
   *  reading, whose price never waits for a run, and, all retired, on two different styles side by side, which print none.
   *  A reading held in flight can be a share of its own spending where the bundle now shown is not, and those words are the
   *  wider, so they are held wherever either is. */
  const pricedFor = (side: HalfView['side']): { readonly draft: ScenarioDraft; readonly base: PriceBase } | null => {
    if (pairForm || selvesFor(side).length === 1) return null
    const landed = side === 'alternative' ? whatIf.landed : right?.landed
    const bases = [bundleOf(side), ...(landed?.kind === 'reading' ? [landed.bundle] : [])].map(priceBaseOf)
    return { draft: copyOf(bundleOf(side)) ?? answer.draft, base: bases.includes('what-if') ? 'what-if' : 'plan' }
  }
  const ruleRowFor = (side: HalfView['side'], r: RuleSide | null): ReadingRow | undefined =>
    r === null ? undefined : ruleRowOf(side, r, ruleCtx, selvesFor(side), widthsFor(side, r), pricedFor(side), retired)
  /** What every survivor row's basis line says its spending is read without, decided once from the two bundles as the pair
   *  law is (never from a landing): two different styles on the halves, "either side's spending style"; one style on either
   *  half, its name, true of a half that holds none too (the survivor count reads no style anywhere); none, nothing. */
  const survivorStyle = leftStyle ?? rightStyle
  // No what-if changes a care cost, and none takes a purchase off, so your plan's answer speaks for both halves; a what-if
  // that adds the first purchase says so in its own half ({@link survivorLineOf}).
  const survivorLine = { without: pairForm ? ('either' as const) : survivorStyle === undefined ? null : { rule: styleName(survivorStyle) }, care: careBesideSpending(answer.draft), purchases: purchasesToCome(answer.draft).length > 0, cutLine: cutLineOf(answer.draft), noBenefit: answer.draft.people.every((p) => countedPia(answer.draft, p.pia ?? 0) <= 0) }
  /** The same for a half that shows `bundle`'s run. */
  const survivorLineOf = (bundle: readonly WhatIfLeverV6[]): SurvivorLineFacts => ({ ...survivorLine, purchaseAdded: !survivorLine.purchases && purchasesToCome(copyOf(bundle) ?? answer.draft).length > 0 })
  /** Your plan's rows under the half's first ones (`lead`). Still working, the survivor at its ring's stop year. */
  const planReadingRows = (lead: readonly ReadingRow[]): ReadingRow[] => {
    if (plan?.kind === 'headline' && planExtras !== undefined) return headlineRows(plan.headline, planExtras, notes.planClock, lead, survivorLine)
    const ring = halfReading(plan, planRule).reading
    const tested = answer.kind === 'date' && answer.outcome.kind === 'dates' ? answer.outcome.survivorByOffset : undefined
    return dateRows(ring, ring?.kind === 'offset' ? tested?.find((s) => s.offsetYears === ring.reading.offsetYears) : undefined, lead, survivorLine)
  }
  /** Your plan's rows, for either half (the rule row carries that half's id). */
  const planRowsFor = (side: HalfView['side']): ReadingRow[] =>
    planReadingRows(rowsOf(ruleRowFor(side, planRule)))

  const planHalf: HalfView = {
    side: 'compared',
    title: copy.probabilityPlanTitle,
    ring: ringOf(halfReading(plan, planRule), startCalendarYear, notes.planClock, last),
    loading: false,
    rows: planRowsFor('compared'),
    ...(planExtras?.terminalMedianReal !== undefined ? { barMedian: planExtras.terminalMedianReal } : {}),
  }

  // An empty working what-if with a tray edit waiting for Refresh has changes, just not run: say what the tray says.
  const noChanges = whatIf.pendingDiffers === true ? copy.trayPending : copy.probabilityNoChanges

  /** One side's half from its run's state (the same rules on both sides: RC5's two-up). `rule`: the side's rule, which its
   *  ring reads and whose row leads its rows. */
  const sideHalf = (side: HalfView['side'], title: string, state: AltState, landed: LandedFigure | null | undefined, rule: RuleSide | null, scope?: ReadingRow): HalfView => {
    const base = { side, title }
    // The half's first rows: its rule's, then its `rule-scope` line (Recommended has both; a what-if read on the essentials
    // has the line alone, in the rule row's seat).
    const leadRows = rowsOf(ruleRowFor(side, rule), scope)
    // A landed reading that carries no headline rows (still working: a stop year's odds) keeps the seat's rows, as the
    // loading states below do, so a landing never takes one away, and adds the survivor at its own stop year.
    const seatRows = (reading: WhatIfReading, survivor: DateSurvivor | undefined, bundle: readonly WhatIfLeverV6[]): ReadingRow[] =>
      reading.kind !== 'headline' ? dateRows(halfReading(reading, rule).reading, survivor, leadRows, survivorLineOf(bundle)) : []
    const asPlan = { ring: planHalf.ring, rows: planRowsFor(side), ...(planHalf.barMedian !== undefined ? { barMedian: planHalf.barMedian } : {}) }
    switch (state.kind) {
      case 'empty':
        // The empty bundle IS the plan (U14): the plan's own reading. Beside your plan its words, "No changes yet", are
        // the key-metric column's difference line (one line, said once); beside anything else the half says so itself.
        return { ...base, ...asPlan, loading: false, ...(rightPick !== 'plan' ? { status: side === 'alternative' ? noChanges : copy.probabilityNoChanges } : {}) }
      case 'waiting':
        return { ...base, ring: { kind: 'empty', caption: copy.probabilityLoading }, loading: false, status: copy.probabilityWaitingFinal, rows: leadRows }
      case 'pending': {
        // The newest figure this side showed stays put, faded under "Loading…" (ref 2.7's refresh state).
        if (landed?.kind === 'plan') return { ...base, ...asPlan, rows: planReadingRows(leadRows), loading: true }
        if (landed?.kind === 'reading') {
          const extras = landed.pair.extras
          const rows = landed.pair.whatIf.kind === 'headline' && extras !== undefined ? headlineRows(landed.pair.whatIf.headline, extras, notes.planClock, leadRows, survivorLineOf(landed.bundle)) : seatRows(landed.pair.whatIf, landed.pair.survivor, landed.bundle)
          return {
            ...base,
            ring: ringOf(halfReading(landed.pair.whatIf, rule), startCalendarYear, notes.planClock, lastOfBundle(landed.bundle)),
            loading: true,
            rows,
            ...(extras?.terminalMedianReal !== undefined ? { barMedian: extras.terminalMedianReal } : {}),
          }
        }
        // Nothing landed yet: the rule's seat is held (a style is chosen), its row saying it is loading.
        return { ...base, ring: { kind: 'empty', caption: copy.probabilityLoading }, loading: false, status: copy.workbenchRailWorking, rows: leadRows }
      }
      case 'error':
        return { ...base, ring: { kind: 'empty', caption: copy.snapshotRingNoReading }, loading: false, status: copy.workbenchRailError, rows: [] }
      case 'words':
        return { ...base, ring: { kind: 'empty', caption: copy.snapshotRingNoReading }, loading: false, status: state.words, rows: [] }
      case 'ready': {
        const rows = state.reading.kind === 'headline' && state.extras !== undefined ? headlineRows(state.reading.headline, state.extras, notes.planClock, leadRows, survivorLineOf(bundleOf(side))) : seatRows(state.reading, state.survivor, bundleOf(side))
        return {
          ...base,
          ring: ringOf(halfReading(state.reading, rule), startCalendarYear, notes.planClock, lastOfBundle(bundleOf(side))),
          loading: state.updating,
          rows,
          ...(state.updating ? { status: copy.workbenchRailUpdating } : {}),
          ...(state.extras?.terminalMedianReal !== undefined ? { barMedian: state.extras.terminalMedianReal } : {}),
        }
      }
    }
  }

  // KTD16: the two sides differ only in their spending style (every other lever alike, in any order), so their runs as
  // entered are one run. The rings read each side's own style and the difference cell says the two counts; on the
  // essentials' own date both rings read that one run, and the cell says so instead of "Both show".
  const effectiveStyle = (bundle: readonly WhatIfLeverV6[]): string => effectiveStyleToken(bundle, answer.draft)
  const nonStyle = nonStyleToken
  const rightStyleBundle = rightRun ?? []
  const styleOnly = nonStyle(whatIf.bundle) === nonStyle(rightStyleBundle) && effectiveStyle(whatIf.bundle) !== effectiveStyle(rightStyleBundle)
  // The two sides differ in their spending style AND in another lever (gap 9's U9, D5): the comparing tabs say the change
  // of style shows no difference on their charts. The same two tokens as the pair test above.
  const styleAndOther = nonStyle(whatIf.bundle) !== nonStyle(rightStyleBundle) && effectiveStyle(whatIf.bundle) !== effectiveStyle(rightStyleBundle)
  // A half's `rule-scope` line, where its copy holds a style. Recommended: B9
  // ranked it without the rule, under a ring that reads it. Where your plan's one date is the essentials' own, a what-if: its
  // ring is read on the essentials without the rule, as your plan's is (S20), so a half with a rule row of its own (a reading
  // held from before such an answer) has none. Known from the bundle before its run lands, so it stands from the first frame.
  const scopeRowOf = (bundle: readonly WhatIfLeverV6[], recommended: boolean, rule: RuleSide | null): ReadingRow | undefined => {
    const style = styleOfBundle(bundle)
    if (style === undefined) return undefined
    if (recommended) return { kind: 'rule-scope', text: slots.savedPickRankedWithout(styleName(style)), notes: [] }
    return ringTrack === 'floor' && rule === null ? { kind: 'rule-scope', text: slots.styledEssentialsRow(styleName(style)), notes: [] } : undefined
  }

  // ── The right half: your plan, or a kept what-if or the recommendation on its own slot ──
  const rightState: AltState | null = rightPick === 'plan' || right === undefined ? null : sideState(right, snapshot)
  const cmpRule = rightState === null || right === undefined ? planRule : sideRule(rightState, right.bundle, right.landed, right.view, rightPick === 'recommended')
  const cmpScope = rightRun === null ? undefined : scopeRowOf(rightRun, rightPick === 'recommended', cmpRule)
  const compared: HalfView = rightState === null ? planHalf : sideHalf('compared', rightName, rightState, right?.landed, cmpRule, cmpScope)
  // ── The left half: the alternative ──
  const altRule = sideRule(alt, whatIf.bundle, whatIf.landed, whatIf.view, pick === 'recommended')
  const altScope = alt.kind === 'empty' ? undefined : scopeRowOf(whatIf.bundle, pick === 'recommended', altRule)
  const alternative = sideHalf('alternative', altName, alt, whatIf.landed, altRule, altScope)

  // ── The rule's facts, the caveat's seat and the one announcement (gap 9's U7) ──
  // Both halves show your plan's own reading (the empty bundle beside your plan): its caption and facts said once, as its
  // notes are. By construction, never by comparing words (the review's H6).
  const bothPlan = alt.kind === 'empty' && rightPick === 'plan'
  // The left half's name in a rule sentence: its empty bundle IS your plan, named so (as the difference line names it).
  const altRuleName = alt.kind === 'empty' ? copy.probabilityPlanTitle : altName
  // The left half as a PLACE to point at (KTD16's line): its empty bundle reads your plan under a picker that names the new
  // what-if, so no picker on the page reads "Your plan"; the pointer names the ring instead (the facts keep "Your plan").
  const altPlace = alt.kind === 'empty' ? copy.probabilityRuleSideAsPlan : altName
  // R9's floor figure reads each side's own copy: your plan's own reading (an empty bundle, or the plan held in flight)
  // reads the plan's draft; a what-if's own run reads its bundle's copy.
  const ruleDraftOf = (r: RuleSide, bundle: readonly WhatIfLeverV6[]): ScenarioDraft | null => (r.isPlan ? answer.draft : copyOf(bundle))
  // Still working, your plan's one group alone, at the stop year its answer gives (below): a what-if's ring has its row and its
  // price, and no facts.
  const factGroups: RuleFactsGroup[] = !retired
    ? []
    : bothPlan
      ? planRule === null
        ? []
        : [factsGroupOf('both', copy.probabilityPlanTitle, planRule, ruleCtx, selvesFor('compared'), false, answer.draft, answer.draft, widthsFor('compared', planRule))]
      : [
          ...(altRule !== null
            ? [factsGroupOf('alternative', altRuleName, altRule, ruleCtx, selvesFor('alternative'), alternative.loading, ruleDraftOf(altRule, whatIf.bundle), answer.draft, widthsFor('alternative', altRule))]
            : []),
          ...(cmpRule !== null
            ? [factsGroupOf('compared', rightName, cmpRule, ruleCtx, selvesFor('compared'), compared.loading, ruleDraftOf(cmpRule, right?.bundle ?? []), answer.draft, widthsFor('compared', cmpRule))]
            : []),
        ]
  if (styledDate !== null) factGroups.push(ruleDateFactsGroup(styledDate, ruleCtx))
  // A styled plan or side (its style known from its bundle before its run lands): the caveat closes the key-metric
  // column, the ruled seat, from the first frame of the style. In the rings view alone: Odds by stop year has no key-metric
  // column, so the caveat stays at the panel's foot there.
  const captionPinned = (anyStyle || altRule !== null || cmpRule !== null) && chart === 'rings'
  // Each side's words, per side (the review's H8): null in flight, else the side, while someone works the year its ring
  // reads in that ring's own words (D17 of the U11 cold read: "if you stop in 2034" was said nowhere), its ring's count and
  // the one without the style, then its cost: the price in the full voice wherever S1 owes one (B5: never the caption's
  // first sentence in its place), else that first sentence, else nothing. A side that has settled on your plan's own reading
  // has none: the Shell spoke it with the answer. Held under a run in flight it is null like any other, so that run's
  // landing is spoken.
  const spokenOf = (name: string, r: RuleSide | null, half: HalfView): string | null | undefined => {
    if (r === null) return undefined
    if (r.loading || r.src.kind === 'pending') return null
    if (r.isPlan) return undefined
    const w = ruleRowWords(r.src, ruleCtx, selfOf(r), r)
    const stop = !retired && half.ring.kind === 'face' ? half.ring.face.caption : null
    return w.counts === null
      ? slots.probabilityRuleSpokenUnread(name, stop, w.text, w.first)
      : slots.probabilityRuleSpoken(name, stop, styleName(styleOfSource(r.src)), w.counts.count, w.counts.without, r.spokenPrice ?? (w.first === '' ? null : w.first))
  }
  const altRuleSpoken = spokenOf(altName, altRule, alternative)
  const cmpRuleSpoken = spokenOf(rightName, cmpRule, compared)

  // A side counts only where its rule is read; with none read, the line says the reading is not worked out (H10).
  // The pair as a fact (`StyleOnlyPair`), for the tabs that compare the two sides from table lanes
  // (`slots.analysisStyleOnly`): one pair test, one reading of where the rule is read. The left side is named as a place
  // (`altPlace`): an empty left half reads your plan under the new what-if's picker.
  const styleOnlyPairFor = (a: RuleSide | null, c: RuleSide | null): StyleOnlyPair | null => {
    if (ruleRead(a) && ruleRead(c)) return { kind: 'both' }
    if (ruleRead(a)) return { kind: 'one', rule: styleName(styleOfSource(a.src)), side: altPlace }
    if (ruleRead(c)) return { kind: 'one', rule: styleName(styleOfSource(c.src)), side: rightName }
    if (a !== null) return { kind: 'unread', rule: styleName(styleOfSource(a.src)), side: altPlace }
    if (c !== null) return { kind: 'unread', rule: styleName(styleOfSource(c.src)), side: rightName }
    return null
  }
  // On either route: still working, each ring reads its own side's style too (S21), and on the essentials' own date no side
  // has a rule reading at all, so the line points at nothing.
  const readPair: StyleOnlyPair | null = !styleOnly ? null : styleOnlyPairFor(altRule, cmpRule)
  // What the tabs are handed. The difference cell prints only once both sides' readings have landed; the tabs print as
  // soon as their own table rows are ready, which can be while a side's rule reading is still in flight. A reading in
  // flight is never called "not worked out" there (`pending`). And a style-only pair with no rule row on either side (a
  // styled side's run failed) still reaches them (`unshown`): R18 holds there too, with no reading claimed.
  const ruleInFlight = (r: RuleSide | null): boolean => r !== null && (r.loading || r.src.kind === 'pending')
  const styleOnlyPair: StyleOnlyPair | null = !styleOnly
    ? null
    : ruleInFlight(altRule) || ruleInFlight(cmpRule)
      ? { kind: 'pending' }
      : (readPair ?? { kind: 'unshown' })

  // ── The difference line: the two PRINTED counts (insight 099), then how many of every 100 futures each side lasts in ──
  // A side's printed reading: the plan's own for an empty bundle, the run's once it lands current, else none yet.
  const printed = (state: AltState | null): WhatIfReading | null | undefined =>
    state === null || state.kind === 'empty' ? plan : state.kind === 'ready' && !state.updating ? state.reading : undefined
  // A built-in side's name reads in lower case inside the sentence; a kept what-if's name as the household typed it.
  const inSentence = (name: string, builtIn: boolean): string => (builtIn ? name.toLowerCase() : name)
  const altInSentence = pick === 'recommended' ? altName : inSentence(altName, leftKeptName === undefined)
  const leftReading = alt.kind === 'empty' ? plan : printed(alt)
  const rightReading = printed(rightState)
  // THE FLOOR TRACK'S REASON (U15's floorUnread line, which RC4b's port dropped): where the plan's odds read the
  // essentials-only pass and the what-if beside your plan changes only extra lines, the two counts can't differ, and the
  // line says why in place of "Both show". Only where your plan is one of the two (its words name your plan's odds):
  // on the right beside the what-if, or on the left (its empty bundle) beside a kept what-if; and only where the even
  // line would print.
  const floorNote =
    ringTrack === 'floor' &&
    ((rightPick === 'plan' && floorUnread('floor', answer.draft, whatIf.bundle)) ||
      (alt.kind === 'empty' && rightPick !== 'plan' && right !== undefined && floorUnread('floor', answer.draft, right.bundle)))
  // THE PAIR LAW's difference-cell sentence (item 7): both rules' typical spending at fact 1's age, in one sentence, once
  // both sides' rule readings have landed and both read that age; the drift left the captions for here. Never where half
  // or more of either side's futures read then had already run out by that age (`drift.ranOutBy` of `drift.living`:
  // `reduceRuleFacts`, `src/engine/spendingRule.ts`), where fact 1 prints no share either (`driftShares`). U11 round 1's
  // C1 keyed it at 1 in 10, while such a future sat in the median at what its rule last asked; since the year after a
  // run-out's U4 it sits there at what its year paid, so U6 re-keyed the drop to fact 1's own line. Each side's count of
  // those futures follows the shares, in fact 1's words, wherever it is above none (R7). The cell keeps its reserve
  // (below), so the frame never moves either way.
  const driftOf = (r: RuleSide | null) => (r !== null && !r.loading && r.src.kind === 'read' ? r.src.pair.facts.drift : undefined)
  const altDrift = driftOf(altRule)
  const cmpDrift = driftOf(cmpRule)
  const ranPartOf = (r: RuleSide, d: NonNullable<SpendingRuleFacts['drift']>): string | null => {
    if (d.ranOutBy <= 0 || r.src.kind !== 'read') return null
    const share = futuresOf(d.ranOutBy, r.src.pair.facts.futures)
    return slots.probabilityRuleRunOutsPart(share.kind, share.n)
  }
  const driftPair =
    pairForm &&
    altRule !== null &&
    cmpRule !== null &&
    driftShares(altDrift) &&
    driftShares(cmpDrift) &&
    altDrift.age === cmpDrift.age &&
    altDrift.person === cmpDrift.person
      ? slots.probabilityRuleDriftPair(
          driftWhen(ruleCtx, altDrift),
          styleName(styleOfSource(altRule.src)),
          shareOfPlan(altDrift.ratio),
          styleName(styleOfSource(cmpRule.src)),
          shareOfPlan(cmpDrift.ratio),
          ranPartOf(altRule, altDrift),
          ranPartOf(cmpRule, cmpDrift),
          ruleCtx.couple,
          ruleCtx.careStops,
        )
      : null
  // Either side shown holds a spending style (its copy's, Recommended's included).
  const eitherStyled = leftStyle !== undefined || rightStyle !== undefined
  // The two sides named inside a sentence: your plan in lower case, a kept what-if as typed, a built-in name lowered.
  const rightMid = rightPick === 'plan' ? copy.probabilityPlanTitle.toLowerCase() : rightPick === 'recommended' ? rightName : inSentence(rightName, rightKeptName === undefined)
  const leftMid = alt.kind === 'empty' ? copy.probabilityPlanTitle.toLowerCase() : altInSentence
  // THE COMPARISON CELL WHERE EITHER SIDE HOLDS A SPENDING STYLE (the headline rulings' CELL, S18 and S19), both routes. The
  // rings read each side's own style, so the cell says those two counts and the style each was read with. A style counts
  // only where it was worked out: with a styled side unread its ring is as entered, the two counts are not alike, and the
  // cell gives the pair as entered instead, with where that side's reason is. On the essentials' own date no ring reads a
  // style, so no pair there is one of these.
  interface CellSide {
    readonly isPlan: boolean
    readonly title: string
    readonly mid: string
    readonly place: string
    readonly style: SpendingStyleKind | undefined
    readonly rule: RuleSide | null
    readonly entered: WhatIfReading | null | undefined
    /** The levers its copy of the plan holds (your plan's own: none). */
    readonly bundle: readonly WhatIfLeverV6[]
  }
  // Recommended keeps its capital here: "recommended shows" looks like a verb.
  const leftSide: CellSide = {
    isPlan: alt.kind === 'empty',
    title: alt.kind === 'empty' ? copy.probabilityPlanTitle : altName,
    mid: leftMid,
    place: altPlace,
    style: leftStyle,
    rule: altRule,
    entered: leftReading,
    bundle: whatIf.bundle,
  }
  const rightSide: CellSide = {
    isPlan: rightPick === 'plan',
    title: rightName,
    mid: rightMid,
    place: rightName,
    style: rightStyle,
    rule: cmpRule,
    entered: rightReading,
    bundle: rightStyleBundle,
  }
  // Your plan first where it is one of the two, else the right side, as the plain line names them.
  const [cellFirst, cellSecond] = alt.kind === 'empty' && rightPick !== 'plan' ? ([leftSide, rightSide] as const) : ([rightSide, leftSide] as const)
  const styledCell = eitherStyled && ringTrack === 'full'
  // One style on both sides can still hold two settings (a kept what-if's own): the settings decide, never the name.
  const sameSettings = effectiveStyle(whatIf.bundle) === effectiveStyle(rightStyleBundle)
  // D7 (the U11 cold read's chair, item 31): your plan beside a what-if that moves only its stop year, on one style and one set
  // of settings. The two counts can print alike while the two run-out shares do not (`dateguardrails`: 9 of 10 at 2033 and
  // at 2034, with about 14 and about 10 of 100 running out), so the cell gives that difference S6's way, off each side's
  // own facts. Known from the bundles, so the reserve holds it from the first frame.
  const stopPair = ((): { readonly year: number; readonly plan: CellSide; readonly whatIf: CellSide } | null => {
    if (!sameSettings) return null
    const plan = cellFirst.isPlan ? cellFirst : cellSecond.isPlan ? cellSecond : null
    const other = plan === cellFirst ? cellSecond : cellFirst
    if (plan === null || other.isPlan) return null
    const levers = other.bundle.filter((l) => l.kind !== 'spending-style')
    const only = levers.length === 1 ? levers[0] : undefined
    return only?.kind === 'stop-year' ? { year: only.calendarYear, plan, whatIf: other } : null
  })()
  const stopApart = (): StyledStopApart | null => {
    if (stopPair === null) return null
    const { plan, whatIf: side } = stopPair
    if (!ruleRead(plan.rule) || !ruleRead(side.rule) || plan.rule.loading || side.rule.loading) return null
    const n = runOutsApart(plan.rule.src.pair.facts, side.rule.src.pair.facts)
    return n === 0 ? null : { year: stopPair.year, n: Math.abs(n), more: n > 0 }
  }
  const cellOf = (first: string, second: string, stop: StyledStopApart | null = null): string => {
    const of = (s: CellSide, count: string) => ({ title: s.title, mid: s.mid, count, rule: s.style === undefined ? null : styleName(s.style) })
    return slots.styledCell(of(cellFirst, first), of(cellSecond, second), sameSettings, stop)
  }
  /** The count a side's ring prints, in words. */
  const ringCount = (s: CellSide): string | null => {
    const { reading } = halfReading(s.entered ?? null, s.rule)
    return reading === null ? null : countWords(reading)
  }
  // Recommended beside your plan, on either side.
  const pickBelow = !styledCell
    ? undefined
    : rightPick === 'plan' && pick === 'recommended'
      ? pickBelowPlan(answer, whatIf.view)
      : alt.kind === 'empty' && rightPick === 'recommended'
        ? pickBelowPlan(answer, right?.view ?? null)
        : undefined
  const opened = (line: string): string => (styleOnly ? `${copy.probabilityStyleOnlyOpens} ${line}` : line)
  // Still working, your plan's reason stands with its date, in this column, never under its ring.
  const planUnread = (s: CellSide): boolean => s.isPlan && !retired
  // At a stop they entered there is no date to work out: the odds there are what is missing.
  const planUnreadSaid = heroTrack?.kind === 'at-typed-stop' ? slots.probabilityRuleOddsUnread : slots.styledDateUnread
  const unreadSaid = (s: CellSide, style: SpendingStyleKind): string => (planUnread(s) ? planUnreadSaid(styleName(style)) : slots.probabilityRuleUnreadUnder(styleName(style), s.place))
  const unreadUnder = (s: CellSide): string | null => {
    if (s.style === undefined || ruleRead(s.rule) || (s.rule === null && !planUnread(s))) return null
    return unreadSaid(s, s.rule === null ? s.style : styleOfSource(s.rule.src))
  }
  const unreadWords = styledCell ? (unreadUnder(leftSide) ?? unreadUnder(rightSide)) : null
  // RIVAL STYLE (council B; S18, S22), still working: a what-if on another style than your plan's, or the same one on other
  // settings, is read in a year your plan's own style picked, so after the counts the cell says whose year it is and that
  // the other's was never searched for. Off the two bundles, so it stands in the reserve from the first frame.
  const rival = ((): string | null => {
    // At stops they typed no style picked the year, and none has a date to work out.
    if (retired || ringTrack === 'floor' || heroTrack === null || dateView === null || heroTrack.kind === 'at-typed-stop') return null
    const whatIfs = [...(rightRun !== null ? [{ bundle: rightRun, name: rightMid }] : []), ...(alt.kind === 'empty' ? [] : [{ bundle: whatIf.bundle, name: leftMid }])]
    const rivals = whatIfs.flatMap(({ bundle, name }): StyledRival[] => {
      const style = styleOfBundle(bundle)
      if (style === undefined || effectiveStyle(bundle) === effectiveStyle([])) return []
      return [style === planStyle ? { kind: 'settings', of: whatIfs.length === 1 ? null : name } : { kind: 'style', rule: styleName(style) }]
    })
    if (rivals.length === 0) return null
    const dated = (offset: number): StyledRivalPlan['date'] => ({ kind: 'dated', year: startCalendarYear + offset, past: offsetHasPassed(offset, planClockYears) })
    if (headline.kind === 'working') {
      const lever = whatIfs.some(({ bundle }) => bundle.some((l) => l.kind === 'stop-year'))
      const { stop } = headline
      return slots.styledRival(
        {
          date: stop.basis === 'searched' ? dated(stop.offsetYears) : { kind: 'none', lastYear: startCalendarYear + stop.offsetYears, bothUseIt: !lever },
          style: { kind: 'read', rule: styleName(headline.style), settings: rivals.some((r) => r.kind === 'settings') },
        },
        rivals,
      )
    }
    return slots.styledRival(
      {
        date: heroTrack.kind !== 'no-date-in-window' ? dated(heroTrack.offsetYears) : { kind: 'none', lastYear: lastYearTried(startCalendarYear, dateView.windowTopYears), bothUseIt: false },
        style: planStyle === undefined ? { kind: 'none' } : { kind: 'unread', rule: styleName(planStyle) },
      },
      rivals,
    )
  })()
  const withRival = (line: string): string => (rival === null ? line : `${line} ${rival}`)
  // On the essentials' own date a pair that parts by its style alone is one run drawn twice: the one style in play is named,
  // two are "either side's".
  const heldStyles = new Set([leftStyle, rightStyle].filter((s): s is SpendingStyleKind => s !== undefined))
  const oneStyle = heldStyles.size === 1 ? styleName([...heldStyles][0]!) : null
  const essentialsCell = ringTrack === 'floor' && styleOnly ? opened(slots.styledEssentialsCell(oneStyle)) : null
  // U10's second read, C-H4 fork (b): on a pair that differs in its style AND another lever, once both sides' rule
  // readings land, the cell's second sentence is each side's fact 3 count with its own rule (no winner named): two counts
  // that print alike can hide a difference in the futures that run out. All retired alone: still working each side's price
  // stands under its ring, and the rival line takes this place.
  const readFactsOf = (r: RuleSide | null): SpendingRuleFacts | undefined => (r !== null && !r.loading && ruleRead(r) ? r.src.pair.facts : undefined)
  const altReadFacts = readFactsOf(altRule)
  const cmpReadFacts = readFactsOf(cmpRule)
  const runOutsPair =
    styleAndOther && retired && altReadFacts !== undefined && cmpReadFacts !== undefined
      ? slots.probabilityRuleRunOutsPair(leftMid, runOutsPart(altReadFacts), rightMid, runOutsPart(cmpReadFacts))
      : null
  // THE FINER COUNT (his go, 2026-12-19): "9 of 10" covers a wide range, so 96 and 93 of 100 both read it and the line said
  // nothing more. Each side's figure is 100 less its own run's printed run-outs, so it adds up with every run-out count on
  // these pages, and it prints only where it belongs under the count in that side's ring (`agreesWithCount`). Either side
  // without a figure, and the sentence is not said.
  const besideRing = (ring: WhatIfReading, runOuts: number, futures: number): number | null => {
    const per100 = lastingPer100(runOuts, futures)
    return agreesWithCount(ring, per100) ? per100 : null
  }
  // As entered: the run's own share turned back into a whole count of its futures. Both sides ran as many as your plan's
  // own run did (KTD11, `futuresDiffer`).
  const futures = answer.kind === 'date' ? DATE_SEARCH_PATHS[answer.tier] : (answer.result.distribution?.depletionYears?.length ?? 0)
  const lastsEntered = (r: WhatIfReading): number | null => {
    const share = r.kind === 'offset' ? r.reading.survivalFraction : r.survivalFraction
    return share === undefined || futures === 0 ? null : besideRing(r, futures - Math.round(share * futures), futures)
  }
  // With a style: the style's own pass, the one its ring reads.
  const lastsStyled = (s: CellSide): number | null => {
    const facts = readFactsOf(s.rule)
    const { reading } = halfReading(s.entered ?? null, s.rule)
    return facts === undefined || reading === null ? null : besideRing(reading, facts.runOuts, facts.futures)
  }
  // Both sides hold the same style (its settings can differ): the one styled pair the sentence is said for, its sides in the
  // order the sentence before names them. Never where the two print alike, since a style can keep a plan lasting by spending
  // less, and "both last" would read calmer than it is.
  const sharedStyle = leftStyle !== undefined && leftStyle === rightStyle
  const finerStyled = (first: CellSide, second: CellSide): string | null => {
    if (!sharedStyle || runOutsPair !== null) return null
    const [a, b] = [lastsStyled(first), lastsStyled(second)]
    return a === null || b === null || a === b ? null : slots.probabilityDifferencePer100('full', first.mid, a, second.mid, b)
  }
  // Recommended reading lower names itself first.
  const [pickSide, ownSide] = cellFirst.isPlan ? [cellSecond, cellFirst] : [cellFirst, cellSecond]
  const finerEntered = (compared: WhatIfReading, alternative: WhatIfReading): string | null => {
    if (eitherStyled) return null
    const [c, a] = [lastsEntered(compared), lastsEntered(alternative)]
    return c === null || a === null ? null : slots.probabilityDifferencePer100(ringTrack, rightMid, c, leftMid, a)
  }
  const withFiner = (line: string, finer: string | null): string => (finer === null ? line : `${line} ${finer}`)
  /** The uneven line with no style on either side: each side by its name, the right side first. */
  const plainUneven = (compared: string, alternative: string): string =>
    rightPick === 'plan'
      ? slots.probabilityDifference(compared, alternative, altInSentence)
      : // The left side's empty bundle is your plan itself: named so.
        slots.probabilityDifferenceBetween(rightName, compared, leftMid, alternative)
  const differenceLine = ((): string | null => {
    if (alt.kind === 'empty' && rightPick === 'plan') return noChanges
    if (leftReading === undefined || leftReading === null || rightReading === undefined || rightReading === null) return null
    const rightText = readingText(rightReading)
    const leftText = readingText(leftReading)
    if (rightText === null || leftText === null) return null
    if (styledCell && [leftSide, rightSide].every((s) => s.style === undefined || ruleRead(s.rule))) {
      if (pickBelow !== undefined) return withFiner(slots.styledCellPickLower(pickBelow.rule, pickBelow.its, pickBelow.yours), finerStyled(pickSide, ownSide))
      const [first, second] = [ringCount(cellFirst), ringCount(cellSecond)]
      if (first !== null && second !== null) {
        // The stop-year clause is said on even counts alone, and it already gives the run-outs apart.
        const stop = first === second ? stopApart() : null
        return withRival(withFiner(opened(cellOf(first, second, stop)), stop === null ? finerStyled(cellFirst, cellSecond) : null))
      }
    }
    if (styledCell && styleOnly && unreadWords !== null) return withRival(opened(unreadWords))
    if (essentialsCell !== null) return essentialsCell
    const a = readingCount(rightReading)
    const b = readingCount(leftReading)
    const even = a !== null && b !== null && a.n === b.n && a.ceiling === b.ceiling
    if (even && floorNote) return copy.workbenchRailFloorUnread
    // The two counts as entered. Where either side holds a style the line says that basis first (measured ruling 6, b9-100,
    // U10's C-H3, and its second read, C§8). No word says which side is better.
    const basis = even
      ? slots.workbenchRailEven(rightText, eitherStyled ? ringTrack : null)
      : eitherStyled
        ? slots.probabilityDifferenceAsEntered(rightMid, rightText, leftMid, leftText, ringTrack)
        : plainUneven(rightText, leftText)
    return withRival(withFiner(styleAndOther && unreadWords !== null ? slots.probabilityDifferencePointed(basis, unreadWords) : basis, finerEntered(rightReading, leftReading)))
  })()
  const difference = differenceLine === null ? null : [differenceLine, ...(runOutsPair !== null ? [runOutsPair] : []), ...(driftPair !== null ? [driftPair] : [])].join(' ')
  // B6 (the U11 cold read's chair, item 8): a what-if that holds no style, beside a side that holds one, has no rule reading
  // to speak, and landed silent while the styled side's landing spoke. It speaks the cell's words once they print: both
  // counts, each with its side's style or without it. Null while its own run is in flight, as a rule reading's is.
  const plainSpoken = (state: AltState | null, rule: RuleSide | null, style: SpendingStyleKind | undefined): string | null | undefined => {
    if (state === null || state.kind === 'empty' || rule !== null || style !== undefined || !eitherStyled) return undefined
    return state.kind === 'ready' && !state.updating ? difference : null
  }
  const altSpoken = altRuleSpoken !== undefined ? altRuleSpoken : plainSpoken(alt, altRule, leftStyle)
  const cmpSpoken = cmpRuleSpoken !== undefined ? cmpRuleSpoken : plainSpoken(rightState, cmpRule, rightStyle)
  const ruleSpoken = { ...(altSpoken !== undefined ? { alternative: altSpoken } : {}), ...(cmpSpoken !== undefined ? { compared: cmpSpoken } : {}) }
  const ceiling = slots.xOfTenAtCeiling()
  const widest = plainUneven(ceiling, ceiling)
  // The pair's drift sentence is held at its widest from the first frame of the pair (the bundles decide it): both shares
  // at the longest words `shareOfPlan` can print ("just under 100%"; "just over 100%" and three digits are no longer), the
  // longer rule name twice (the review's M1), and both sides' run-out counts at the widest part words a share under half
  // can print (U6: "fewer than 1 of 100" against "about 49 of 100").
  const widestShare = longest([copy.probabilityRuleJustUnder, copy.probabilityRuleJustOver, slots.probabilityRulePercent(100)])
  const widestRanPart = longest([slots.probabilityRuleRunOutsPart('fewer', undefined), slots.probabilityRuleRunOutsPart('about', 49)])
  const driftPairReserve = pairForm
    ? ` ${slots.probabilityRuleDriftPair(wideDriftWhen(ruleCtx), copy.spendStyleFloorCeiling, widestShare, copy.spendStyleFloorCeiling, widestShare, widestRanPart, widestRanPart, ruleCtx.couple, ruleCtx.careStops)}`
    : ''
  // Each count at its widest. Two counts that differ are never both at the ceiling, so the widest pair holds one that is.
  const nine = slots.xOfTen(9)
  // The pair as entered prints each side's count in words, which end on "futures" while anyone still works.
  const widestEntered = retired ? ceiling : slots.withOddsAtCeiling()
  const enteredReserve = slots.probabilityDifferenceAsEntered(rightMid, widestEntered, leftMid, widestEntered, ringTrack)
  // The finer count after them at its widest: each side at one of the two ends (100 and 0, its longest words). Only where
  // there is a comparison to make: with no change yet the sentence can never print, and its room would push every page down.
  const comparing = !(alt.kind === 'empty' && rightPick === 'plan')
  const nineEntered = retired ? nine : slots.withOdds(nine)
  const widestPlain = [plainUneven(widestEntered, nineEntered), plainUneven(nineEntered, widestEntered)].map((line) => withFiner(line, slots.probabilityDifferencePer100(ringTrack, rightMid, 100, leftMid, 0)))
  // The styled cell, from the first frame of the pair (the two bundles decide its form): the two counts either way round,
  // alike, and lower on Recommended, then, where the pair differs in another lever too, each side's run-outs (C-H4) at their
  // widest share words, or, on one style where no run-outs are said, the finer count at its widest; and the pair as entered,
  // where a side's style may turn out not worked out.
  const widestPart = slots.probabilityRuleRunOutsPart('more', undefined)
  const styledForms = (): readonly string[] => {
    const held = [leftSide, rightSide].flatMap((s) => (s.style === undefined ? [] : [unreadSaid(s, s.style)]))
    const runOuts = retired && styleAndOther && leftStyle !== undefined && rightStyle !== undefined ? ` ${slots.probabilityRuleRunOutsPair(leftMid, widestPart, rightMid, widestPart)}` : ''
    const finer = !comparing || !sharedStyle || runOuts !== '' ? null : slots.probabilityDifferencePer100('full', cellFirst.mid, 100, cellSecond.mid, 0)
    return [
      ...[cellOf(ceiling, nine), cellOf(nine, ceiling), cellOf(ceiling, ceiling)].map((line) => `${withFiner(opened(line), finer)}${runOuts}`),
      ...(stopPair === null ? [] : [opened(cellOf(ceiling, ceiling, { year: stopPair.year, n: 99, more: false }))]),
      ...(planStyle !== undefined && (pick === 'recommended' || rightPick === 'recommended') ? [withFiner(slots.styledCellPickLower(styleName(planStyle), nine, ceiling), finer)] : []),
      ...(styleOnly ? held.map(opened) : styleAndOther ? held.map((words) => slots.probabilityDifferencePointed(enteredReserve, words)) : [enteredReserve]),
    ].map(withRival)
  }
  // Every other pair: no style on either side, or your plan's answer the essentials' own date, where a style-only pair has its
  // own line, any other pair with a style its counts' basis, and a pair the essentials-only pass cannot part its reason. The
  // bundles decide each before their runs land, so the reserve is as wide from the first frame and the landing moves nothing.
  const plainForms = (): readonly string[] => [widest, ...(!eitherStyled ? (comparing ? widestPlain : []) : [essentialsCell ?? enteredReserve]), ...(floorNote ? [copy.workbenchRailFloorUnread] : [])]
  const differenceReserve = `${longest(styledCell ? styledForms() : plainForms())}${driftPairReserve}`
  // The health line: its cell exists from the first frame of a subsidy-rules what-if (its bundle is known before its runs
  // land), so the landing moves nothing below it.
  // The other orientation: your plan on the left (its empty bundle) and a kept what-if that tries the rules on the right,
  // read from the right slot's own view (its run carries the same plan side); "this way" would point at no half, so the
  // what-if is named.
  const rightTriesRules = alt.kind === 'empty' && rightPick !== 'plan' && right !== undefined && triesSubsidyRules(right.bundle)
  const rightInSentence = inSentence(rightName, rightKeptName === undefined)
  // The plan side's run-out (the spine's committed futures; a hand-built test answer may carry no distribution). The
  // what-if side's is known only once its run lands, so the reserve always holds the run-out clause: the landing moves
  // nothing whichever side runs out (almost every plan has some future that does).
  const planRanOut = answer.kind === 'headline' && (answer.result.distribution?.depletionYears?.some(isDepleted) ?? false)
  const withRanOut = (reserve: string): string => `${reserve} ${copy.healthLifetimeStopsAtRunOut}`
  // A what-if that changes the subsidy rules alone names each side's rules (`healthLine`); its reserve is that line's.
  const only = whatIf.bundle.length === 1 && whatIf.bundle[0]!.kind === 'aca-subsidy' ? whatIf.bundle[0]!.enhanced : undefined
  const leftReserve =
    only === false
      ? slots.subsidyRegimeCostDeltaCurrentLaw(HEALTH_RESERVE_FIGURE, HEALTH_RESERVE_FIGURE)
      : only === true
        ? slots.subsidyRegimeCostDeltaBigger(HEALTH_RESERVE_FIGURE, HEALTH_RESERVE_FIGURE)
        : slots.subsidyRegimeCostDelta(HEALTH_RESERVE_FIGURE, HEALTH_RESERVE_FIGURE)
  const health =
    rightPick === 'plan' && triesSubsidyRules(whatIf.bundle)
      ? { line: healthLine(whatIf.view, undefined, planRanOut, only), reserve: withRanOut(leftReserve) }
      : rightTriesRules
        ? { line: healthLine(right.view, rightInSentence, planRanOut), reserve: withRanOut(slots.subsidyRegimeCostDeltaWith(rightInSentence, HEALTH_RESERVE_FIGURE, HEALTH_RESERVE_FIGURE)) }
        : undefined

  // ── The bars: the retired route only, one shared scale unless the Display drawer turns it off ──
  const bars = ((): BarsView | undefined => {
    if (answer.kind !== 'headline') return undefined
    const medians = [alternative.barMedian, compared.barMedian].filter((m): m is number => m !== undefined && Number.isFinite(m))
    const max = Math.max(0, ...medians)
    if (!(max > 0)) return undefined // the words stand in its place (`barsNone`)
    const scaleOf = (lattice: DollarLattice): BarScale => ({ lattice, axisDollar: mmAxisFormatterFor(lattice.ceiling) })
    const shared = scaleOf(niceLattice(max))
    // Its own scale: the lattice over its own median. A side with no positive median draws no bar above $0 (or none at
    // all), and a $0 lattice has no honest gridlines, so it keeps the shared one.
    const own = (m: number | undefined): BarScale => (m !== undefined && Number.isFinite(m) && m > 0 ? scaleOf(niceLattice(m)) : shared)
    const scales = input.sameScale ? { alternative: shared, compared: shared } : { alternative: own(alternative.barMedian), compared: own(compared.barMedian) }
    // Said only where the two scales really differ: two own scales that land on one lattice still compare.
    const differ = scales.alternative.lattice.ceiling !== scales.compared.lattice.ceiling || scales.alternative.lattice.step !== scales.compared.lattice.step
    // Two figures that print alike over a gap the bars show ($1,637,303 and $1,553,396 on `healthnc`, each "~$1.6mm", read
    // as no difference: the register's *The rules line's door lands on the comparison…* (g)) both go one step finer
    // ("~$1.64mm", "~$1.55mm"). Alike at that step too, the gap is a pixel or less of bar, and the pair stays as it was.
    const am = alternative.barMedian
    const cm = compared.barMedian
    const finer = am !== undefined && cm !== undefined && formatMmDollar(am) === formatMmDollar(cm) && formatMmDollarFine(am) !== formatMmDollarFine(cm)
    const figure = (m: number | undefined) => (m === undefined ? undefined : slots.probabilityBarFigure((finer ? formatMmDollarFine : formatMmDollar)(m)))
    const alt = figure(alternative.barMedian)
    const cmp = figure(compared.barMedian)
    // Gap 9's U7: each bar is its side's run with spending as entered, never a rule's pass, even beside a ring that reads
    // one (`terminalMedianReal` is the headline run's). Where a side shown holds a style the caption and the description
    // say so: the rule named where one rule is in play, "either side's" where the two differ. The style a side holds is the
    // one its ring reads.
    const scope = heldStyles.size === 0 ? undefined : slots.probabilityBarAsEntered(oneStyle)
    // The bars' one visible title (measured ruling 5), where any side shown holds a style.
    const title = eitherStyled ? (forOne ? copy.probabilityBarTitleOne : copy.probabilityBarTitle) : undefined
    const label = forOne ? copy.probabilityBarLabelOne : copy.probabilityBarLabel
    // U10's second read (D-H4 fork (a)): a Recommended side on a leave-more goal. Each bar counts pre-tax money at its
    // full balance (`terminalMedianReal`, the buckets summed), while the goal ranks on what heirs keep after their tax
    // (`objectiveHeadline.ts`' `afterTaxBequestPerPath`: pre-tax and HSA times one less the heirs' bracket), so a
    // Recommended bar can stand lower than your plan's and still leave the heirs more.
    const heirs = (pick === 'recommended' || rightPick === 'recommended') && record?.record.goal === 'leave-more' ? ` ${copy.recommendedBeforeHeirsTax}` : ''
    return {
      label,
      ...(title !== undefined ? { title } : {}),
      note: copy.probabilityBarNote,
      ...(scope !== undefined ? { scope } : {}),
      caption: `${label}. ${copy.probabilityBarNote}${scope !== undefined ? ` ${scope}` : ''}${heirs}`,
      description: `${forOne ? copy.probabilityBarDescriptionOne : copy.probabilityBarDescription}${scope !== undefined ? ` ${scope}` : ''}${heirs}`,
      scales,
      ...(differ ? { ownScales: copy.probabilityBarOwnScales } : {}),
      figures: { ...(alt !== undefined ? { alternative: alt } : {}), ...(cmp !== undefined ? { compared: cmp } : {}) },
    }
  })()

  const shared = shareRowNotes(alternative, compared, bothPlan)

  // ── The plan's rules at the clause's head (council wf_22c66859-ea9, b9-cloud-31) ──
  // The room or trim clause is the plan's own reading, figured under the plan's subsidy rules. Where a side on screen
  // runs other rules (the rules line's door opens current law beside a plan that assumes the bigger discount; a kept
  // what-if that tries the rules, on either side), the clause names the plan's rules at its head: current law's own room
  // is lower ($6,800 against the plan's $6,900 on `healthnc`). Each side's rules from its own producer (insights 088,
  // 132): the plan's from the answer's own draft, a side's from the bundle its slot runs, through the tray's
  // `marketplaceDiscountShown`; never `only`'s one-lever test, which misses the rules paired with another lever. The
  // bundle is known before its run lands, so the scope is on screen from the first frame and the landing only appends.
  const planBigger = answer.draft.enhancedSubsidies === true
  const runsOtherRules = (bundle: readonly WhatIfLeverV6[]): boolean => {
    const rules = bundle.find((l) => l.kind === 'aca-subsidy')
    const shown = marketplaceDiscountShown(planBigger, rules?.kind === 'aca-subsidy' ? rules.enhanced : planBigger)
    return shown === 'each-plan-bigger' || shown === 'each-what-if-bigger'
  }
  const clauseRules: VerdictRules | undefined =
    runsOtherRules(whatIf.bundle) || (rightPick !== 'plan' && right !== undefined && runsOtherRules(right.bundle)) ? (planBigger ? 'bigger' : 'current') : undefined

  // ── The intro and the key-metric column, per route ──
  let intro: IntroView
  const eyebrowSeat: IntroView['eyebrowSeat'] = planStyle === undefined ? 'tabs' : 'title'
  // The lead heading all five tabs, and with it the price or where to read it: a plan with no style prints its own words, and
  // one that holds a style the headline composer's. The price and the lead are the same on every tab; only where a reader is
  // sent, and why a style's later years miss, depend on the tab, and on which half, if either, reads your plan.
  const planHalfAt = rightPick === 'plan' ? 'right' : alt.kind === 'empty' ? 'left' : 'none'
  const on = (tab: 'probability' | 'other'): HeadlineContext => ({ host: { kind: 'tabs', tab, planHalf: planHalfAt }, planClockYears })
  const leadFor = (own: { readonly lead: string }, priceSeat: IntroView['priceSeat'], notes: (w: HeadlineWords<typeof own>) => readonly string[]): Omit<IntroView, 'eyebrow'> => {
    const here = headlineWords(headline, on('probability'), own)
    const elsewhere = headlineWords(headline, on('other'), own)
    const held = headlineReserve(headline, on('probability'), own)
    const besideTabs = (w: typeof here): string | null => (w.kind === 'ruled' ? w.pointer : w.kind === 'entered' ? w.why : null)
    const [whereHere, whereElse] = [besideTabs(here), besideTabs(elsewhere)]
    return {
      eyebrowSeat,
      lead: here.kind === 'today' ? here.words.lead : here.kind === 'entered' ? here.lead : here.ruledLead,
      ...(held.kind === 'ruled' ? { leadReserve: held.ruledLead } : {}),
      price: here.kind === 'ruled' ? here.price : null,
      ...(held.kind === 'ruled' && held.price !== null ? { priceReserve: held.price } : {}),
      priceSeat,
      ...(whereHere !== null && whereElse !== null ? { where: { here: whereHere, elsewhere: whereElse } } : {}),
      lines: { here: notes(here), elsewhere: notes(elsewhere) },
    }
  }
  const metricLines: string[] = []
  let clauseReserve: string | undefined
  let noClause = false
  let spendState: MetricsView['spend']
  // Each half's own answer on when Retirement expenses start: a what-if can change it, and Pennsylvania's clause turns on it.
  const stateSides = [
    { name: rightName, spendsFirst: spendsFromFirstStopUnder(answer.draft, rightRun ?? []) },
    { name: alt.kind === 'empty' ? copy.probabilityPlanTitle : altName, spendsFirst: spendsFromFirstStopUnder(answer.draft, whatIf.bundle) },
  ]
  const countsCare = planCountsCare(answer.draft.longTermCareByPerson)
  const stateNote = notes.stateNote === null ? null : composeSidesStateNote(notes.stateTax, countsCare, stateSides)
  const noteLines: string[] = []
  // His own rates first: the count above runs on them.
  const ownRates = ownRatesLineOf(answer.draft)
  if (ownRates !== null) noteLines.push(ownRates)
  if (notes.medicarePriced !== null) noteLines.push(notes.medicarePriced.affirmation)
  if (stateNote !== null) noteLines.push(stateNote)
  if (elevated.kind === 'spine' && elevated.view.kind === 'reading' && answer.kind === 'headline') {
    const raw = rawDisplayed(answer)
    const spend = raw === null ? undefined : spendClauseFor(snapshot.spend, raw, answer.result.headline.outcomeState)
    // The run's own budget: a repeat charged in its first year makes the quoted spend that year's (gap 4's U15).
    const firstYear = firstYearRepeatOf(answer.draft.budget)
    // …or a line inside it that ends before the plan's last year (U10's small read, P-H2): the quoted spend is then the
    // first year's too, never one that holds. A budget with neither prints the clause as it was.
    const ending = firstYearEndingOf(answer.draft)
    // …and the run's own loans, which come on top of that spend (gap 4's U13: the spend never holds a loan).
    const loans = loansBesideSpending(answer.draft.loans, answer.draft.startCalendarYear)
    // …and its long-term care cost, on top of that spend the same way.
    const care = planCountsCare(answer.draft.longTermCareByPerson)
    // …and the purchases still to pay for.
    const purchases = purchasesToCome(answer.draft).length > 0
    const planRuleName = planStyle !== undefined ? styleName(planStyle) : undefined
    // The plan's own room, trim or hold clause reads it with spending as entered, said at its head where the plan holds a
    // style (U10's walk, B-W2 and C-W7), and, where the style was read, named as the plan without it: the ring beside the
    // clause reads the style. A plan with no style reads as before.
    const styleRead = headline.kind === 'retired'
    const verdict = raw === null ? null : composeVerdictReading(raw, 'as-entered', spend, firstYear, clauseRules, loans, planRuleName, ending, styleRead, care, purchases)
    // "Room to spend more" is the plan's without its style. Under a ring whose style reads lower it would offer more
    // spending to a plan the style already takes below, so it leaves, with the line held for it.
    const roomGone = raw?.direction === 'room' && headline.kind === 'retired' && (headline.state === 'lower' || headline.state === 'ceiling')
    const own = { lead: verdict === null ? copy.snapshotRingNoReading : slots.plainLead(verdict.word, verdict.reading) }
    intro = { ...(elevated.view.refiguring === true ? { eyebrow: copy.answerRefiguringVerdict } : {}), ...leadFor(own, 'tabs', () => []) }
    if (verdict !== null && !roomGone) metricLines.push(verdict.clause)
    noClause = roomGone
    // Held while pending AND once sized: the reserve is the sized sentence at its widest figure, so the landed clause
    // sits inside the box the pending one held (measured: dropping the reserve at the landing moved the R13 caveat
    // 40 px up on `surplus`). The reserve carries the plan's rules and the loans too, or the landed clause outgrows it.
    if (raw !== null && !roomGone && (spend?.kind === 'pending' || spend?.kind === 'sized')) clauseReserve = reserveClauseFor(raw, firstYear, clauseRules, loans, planRuleName, ending, styleRead, care, purchases) ?? undefined
    if (spend !== undefined && !roomGone) spendState = spend.kind
  } else if (elevated.kind === 'date' && elevated.view.kind === 'dates') {
    const v = elevated.view
    const refiguring = v.refiguring === true
    const split = composeDateSplit(v.floor, v.lifestyle)
    const hero = split.kind === 'single' ? split.track : split.lifestyle
    const typed = hero.kind === 'at-typed-stop'
    const essentials = split.kind === 'split' ? [floorLineText(split, v.windowTopYears, notes.planClock, refiguring), ...(split.inverted ? [typed ? copy.typedEssentialsLowerNote : copy.dateFloorInversionNote] : [])] : []
    // The edge and dip notes of a date as entered. Under a date read with the style the composer's own take their place.
    const ownNotes = [
      ...essentials,
      ...(hero.kind === 'window-edge-unconfirmed' ? [slots.dateWindowEdgeNote(startCalendarYear + hero.offsetYears)] : []),
      ...(!typed && hero.nonMonotoneOffsets.length > 0 ? [copy.dateNonMonotoneNote] : []),
    ]
    const own = { lead: heroLead(hero, v.windowTopYears, notes.planClock, refiguring) }
    const ruleName = planStyle === undefined ? undefined : styleName(planStyle)
    intro = {
      ...(refiguring
        ? { eyebrow: typed || hero.kind === 'no-date-in-window' ? copy.answerRefiguringVerdict : copy.answerRefiguringDate }
        : v.provisional === true
          ? { eyebrow: copy.answerProvisionalTag }
          : {}),
      ...leadFor(own, 'lead', (w) => (w.kind === 'ruled' ? [notesUnderDate(w, essentials)].filter((note) => note !== null) : ownNotes)),
    }
    if (hero.kind === 'no-date-in-window') {
      const nearest = nearestYearLine(hero, planClockYears, ruleName)
      if (nearest !== null) metricLines.push(nearest)
    } else if (hero.kind !== 'at-typed-stop' && headline.kind !== 'working') {
      // The date as entered and its tradeoff, where that is the answer the page gives: read with the style, the lead names
      // both dates and the line under it the odds without the style, and the tradeoff would speak of a third year. On a plan
      // whose style was not worked out each line says it is without it, over the block that says why, and the tradeoff names
      // the date it counts from as the lead does (`datePhrase`).
      const odds = dateOddsText(hero.grade.quantizedLowerBound)
      metricLines.push(ruleName === undefined ? slots.probabilityDateOdds(odds) : slots.probabilityDateOddsWithout(odds, ruleName, startCalendarYear + hero.offsetYears))
      const tradeoff = dateTradeoffPoint(hero, planClockYears)
      if (tradeoff !== null) {
        metricLines.push(
          ruleName === undefined
            ? slots.dateTradeoff(tradeoff.yearsSooner, tradeoff.oddsText)
            : slots.dateTradeoffWithout(ruleName, tradeoff.yearsSooner, datePhrase(hero.offsetYears, notes.planClock), tradeoff.oddsText),
        )
      }
    }
    noClause = ruleName !== undefined && metricLines.length === 0
  } else {
    intro = { eyebrowSeat, lead: copy.snapshotRingNoReading, price: null, priceSeat: 'tabs', lines: { here: [], elsewhere: [] } }
  }
  // ── The footnote row: the Medicare residual and its extras appendix ──
  const residualNotes: string[] = []
  if (notes.medicarePriced !== null) residualNotes.push(composeSidesMedicareResidual(notes.statePricedNote, !countsCare, stateSides))
  if (notes.medicarePricedNote && notes.medicareExtrasTypicalNote !== undefined) residualNotes.push(notes.medicareExtrasTypicalNote)
  // THE NOTES MOVE (the date-seat council, wf_22a9236a-e6a, its item 2): where a side shown holds a style and the answer
  // carries the Medicare-priced notes, in the rings view, the affirmation and then the residual with its extras appendix
  // leave the key-metric column for the shared-notes row under the halves, in the order Odds by stop year prints them; the
  // state clause stays in the column. Keyed to the answered draft's own facts and the bundles, known before any run lands,
  // layout only: never to measured room (U10's fix round 2, the chair's step 3: on `budgetguardrails`' two-change what-if
  // the column's Medicare notes put the caveat closing it 33.6 px past his window).
  //
  // Still working they all stay in the column, in their order: the survivor's row and its lines (the finish plan's step 6)
  // took the room under the halves, and the column has it. Keyed to the route, which a landing what-if cannot change.
  const medicare = notes.medicarePriced
  const movedNotes = anyStyle && chart === 'rings' && medicare !== null && answer.kind !== 'date' ? [medicare.affirmation, ...residualNotes] : undefined
  if (movedNotes === undefined) metricLines.push(...noteLines)
  else if (stateNote !== null) metricLines.push(stateNote)
  const footnotes: readonly string[] = movedNotes === undefined ? residualNotes : []

  // ── The pickers (RC5): the left offers the new what-if, each kept what-if and Recommended; the right your plan, each
  // kept what-if and Recommended. Neither offers the kept what-if (or the recommendation) the other side shows, so the
  // two-up never sets one thing beside itself. ──
  const rightKeptId = keptIdOf(rightPick)
  const leftKeptId = keptIdOf(pick)
  const keptItems = (other: string | undefined, current: string | undefined): { value: `kept:${string}`; label: string }[] =>
    kept
      .filter((k) => k.id !== other)
      .map((k) => ({ value: `kept:${k.id}` as const, label: k.id === current && whatIf.changed === true && current === leftKeptId ? slots.probabilityKeptChanged(k.name) : k.name }))
  const items: { value: LeftPick; label: string }[] = [{ value: 'new', label: newName }, ...keptItems(rightKeptId, leftKeptId)]
  if (offer.kind === 'runnable' && rightPick !== 'recommended') items.push({ value: 'recommended', label: copy.probabilityPickRecommended })
  const rightItems: { value: RightPick; label: string }[] = [{ value: 'plan', label: copy.probabilityPlanTitle }, ...keptItems(leftKeptId, rightKeptId)]
  if (offer.kind === 'runnable' && pick !== 'recommended') rightItems.push({ value: 'recommended', label: copy.probabilityPickRecommended })
  const recordNote = offer.kind === 'words' ? { words: offer.words, door: 'tax-strategies' as const } : undefined

  // ── The charts: Odds by stop year on the working route ──
  // Where the answer reads the style (U10, council B's Q5), the style's own curve leads, its date "Your date", beside the
  // plan without it, whose date is "Date without" the style. Where the plan holds a style the answer does not read (unread, or the
  // essentials' own date), every bar is the plan without it, as gap 9's U9 left it (R23).
  const odds =
    elevated.kind === 'date' && elevated.view.kind === 'dates'
      ? oddsChartView(elevated.view, startCalendarYear, planClockYears, notes.agedBalancesYear, planStyle === undefined ? undefined : { kind: planStyle, rule: styleName(planStyle), working: headline.kind === 'working' ? headline : null }, bothWork(answer.draft), notes.planClock.passedStop !== undefined)
      : undefined
  const charts: { id: ProbabilityChart; label: string }[] = [{ id: 'rings', label: copy.probabilityChartRings }]
  if (odds !== undefined) charts.push({ id: 'odds', label: copy.probabilityChartOdds })

  return {
    kind: 'reading',
    route: answer.kind,
    intro,
    picker: { label: copy.probabilityPickerLabel, items, value: pick },
    comparedPicker: { label: copy.probabilityComparedLabel, items: rightItems, value: rightPick },
    planTitle: copy.probabilityPlanTitle,
    vs: copy.probabilityVs,
    ...(recordNote !== undefined ? { recordNote } : {}),
    ...shared,
    ...(factGroups.length > 0 ? { facts: factGroups } : {}),
    ...(ruleDateView !== undefined ? { ruleDate: ruleDateView } : {}),
    ...(movedNotes !== undefined ? { movedNotes } : {}),
    captionPinned,
    ruleSpoken,
    ...(styleOnlyPair !== null ? { styleOnly: styleOnlyPair } : {}),
    ...(styleAndOther ? { styleAndOther: true } : {}),
    ...(bars !== undefined ? { bars } : {}),
    ...(answer.kind === 'headline' && bars === undefined && compared.barMedian !== undefined ? { barsNone: forOne ? copy.probabilityBarNoneOne : copy.probabilityBarNone } : {}),
    metrics: {
      lines: metricLines,
      ...(clauseReserve !== undefined ? { clauseReserve } : {}),
      ...(noClause ? { noClause: true as const } : {}),
      ...(spendState !== undefined ? { spend: spendState } : {}),
      difference,
      differenceReserve,
      ...(health !== undefined ? { health } : {}),
    },
    noteLines,
    footnotes,
    charts,
    chart,
    ...(odds !== undefined ? { odds } : {}),
  }
}

// ── Odds by stop year ───────────────────────────────────────────────────────────────────────────────────────────

/** A mark's non-colour state where no crown is drawn on it (dip > clears > below, the old ladder's order under the crown). */
const uncrownedState = (m: CurveMark): 'dip' | 'clears' | 'below' => (m.isDip ? 'dip' : m.clears ? 'clears' : 'below')

/** What a crowned year is called, printed and spoken: your date (`crown`), or the date without the style on the plan without
 *  it, beside the style's own (`crown-without`), or the stop they typed (`typed`). `lines`: its printed words, a line each on a narrow chart. */
type CrownState = 'crown' | 'crown-without' | 'typed'
interface OddsCrown<S extends CrownState> {
  readonly lines: readonly string[]
  readonly state: S
}

/** One bar as its sentence is written: its stop year, its plan offset, its printed count and its drawn state. A track's
 *  crown can only be told in its own words, so a series named for its spending is never handed the date without a style. */
interface OddsPoint<S extends CrownState> {
  readonly year: number
  readonly planOffsetYears: number
  readonly count: string
  readonly state: S | 'dip' | 'clears' | 'below'
  readonly atCeiling: boolean
  /** At or above the line: a typed stop's own state doesn't say. */
  readonly clears: boolean
}

/** One track's columns: the curve's own marks (`curveMarks`), re-based on an aged plan (`agedLadderMarks`: a passed
 *  stop year is not plotted), each printed through the X-of-10 slots (the ceiling's words, never "10 of 10"). `say`: each
 *  bar's sentence, its screen-reader description and its tooltip, handed the bar's price. `priceOf`: a bar's own year-named
 *  price where one is owed (the style's bars alone), worked out once per bar: its sentence, its tooltip and the list under
 *  the chart all read that one value (`OddsColumn.price`, council P's Q3). */
export function oddsColumns<S extends CrownState>(
  track: DateTrackOutcome,
  startCalendarYear: number,
  planClockYears: number,
  crown: OddsCrown<S> | null,
  say: (p: OddsPoint<S>, price: string | null) => string,
  priceOf: ((p: OddsPoint<S>) => string | null) | null = null,
): OddsColumn[] {
  return agedLadderMarks(curveMarks(track), planClockYears).map((m) => {
    const count = slots.xOfTen(m.rung)
    const year = startCalendarYear + m.planOffsetYears
    // The ceiling's words print over two lines so they sit over their own column (one line ran past the chart's edge).
    const crowned = m.isCrown && crown !== null
    // The tooltip's and screen reader's state is the DRAWN one: a crown the column does not draw (the essentials track
    // beside a split household's hero, a crown that has passed) is never told as "your date" (U9b). A date's mark clears
    // and is never a dip, so its undrawn state is "clears"; a typed stop's can be either.
    const state = crowned ? crown.state : uncrownedState(m)
    // Narrow: the ceiling's words broken before the count, a dipped year's word on a line of its own.
    const lines = [...(crowned ? crown.lines : []), ...(m.atCeiling ? slots.oddsCeilingLines() : [count]), ...(m.isDip ? [copy.oddsDipWord] : [])]
    // Wide: the same words on one line.
    const inline = slots.oddsInline([...(crowned ? [crown.lines.join(' ')] : []), m.atCeiling ? slots.oddsCeilingLines().join(' ') : count, ...(m.isDip ? [copy.oddsDipWord] : [])])
    const point: OddsPoint<S> = { year, planOffsetYears: m.planOffsetYears, count, state, atCeiling: m.atCeiling, clears: m.clears }
    const price = priceOf === null ? null : priceOf(point)
    return {
      year,
      rung: m.rung,
      lines,
      inline,
      describe: say(point, price),
      price,
      isCrown: crowned,
      isDip: m.isDip,
      clears: m.clears,
    }
  })
}

/** A bar of a series with no style on the chart, said with what the series spends where the chart draws two ("Stopping in
 *  2031 with your full spending: …"). */
const plainPoint =
  (on: SpendTrack | null) =>
  (p: OddsPoint<'crown' | 'typed'>): string =>
    slots.oddsPoint(p.year, on, p.count, saidState(p), p.atCeiling)

/** A bar's state as its sentence says it: the stop they typed tells which side of the line it is on. */
const saidState = <S extends string>(p: { readonly state: S; readonly clears: boolean }): Exclude<S, 'typed'> | 'typed-clears' | 'typed-below' =>
  p.state === 'typed' ? (p.clears ? 'typed-clears' : 'typed-below') : (p.state as Exclude<S, 'typed'>)

/** The mark on the year an answer is read at, where no style parts two dates: your date, or the stop they typed. */
const answerCrown = (track: DateTrackOutcome): OddsCrown<'crown' | 'typed'> =>
  track.kind === 'at-typed-stop' ? { lines: [copy.ladderTypedLabel], state: 'typed' } : { lines: [copy.ladderCrownLabel], state: 'crown' }

/** The year a track's mark stands on: its date, or the stop they typed. Null where it has neither. */
const markedOffset = (track: DateTrackOutcome): number | null =>
  track.kind === 'no-date-in-window' ? null : track.kind === 'at-typed-stop' ? track.atStop.offsetYears : track.offsetYears

/** With no date as entered, the nearest any stop year still ahead came, or null with none ahead. `rule`: the style your plan
 *  holds, which this count is without, so the line says so (S9). */
function nearestYearLine(track: DateTrackOutcome, planClockYears: number, rule: string | undefined): string | null {
  const ahead = agedLadderMarks(curveMarks(track), planClockYears)
  if (ahead.length === 0) return null
  const rung = Math.max(...ahead.map((m) => m.rung))
  return rule === undefined ? slots.noDateHowClose(slots.xOfTen(rung)) : slots.styledNearest(rule, rung)
}

/** Your plan's spending style on the chart: its kind, its name, and the headline's own reading where the page's answer reads
 *  it while someone works (whose curve the chart then draws), else null. */
type OddsStyle = { readonly kind: SpendingStyleKind; readonly rule: string; readonly working: Extract<HeadlineReading, { kind: 'working' }> | null }

/**
 * The style's own bars (U10, council B's Q5, S25): solid, leading, "Your date" on the headline year where the style has a
 * date (never one that has passed). Each bar says its year with the style, its odds and its mark, then its OWN year's price,
 * named by its year (that year's facts through the composer's one price function, behind S1's gate per bar: none where its
 * count with the style is lower than without, or no future has a year below the plan), in the Analysis tabs' voice. A
 * Guardrails bar takes the like-for-like form (council P's Q3, which amends U10's word-for-word date bar by name: the date's
 * bar reads the lead's own facts object, in that form), so every bar down the curve counts the same things and a count read
 * against the next bar's is read on one measure. A year that clears and then doesn't hold carries S8's line (the earlier
 * years that clear and the ones that miss, none of them passed), never the as-entered dip's "health costs before Medicare".
 */
function styleColumns(w: NonNullable<OddsStyle['working']>, rule: string, startCalendarYear: number, planClockYears: number, stopPassed: boolean): OddsColumn[] {
  const marked = markedOffset(w.track)
  const crown = stopPassed || (marked !== null && offsetHasPassed(marked, planClockYears)) ? null : answerCrown(w.track)
  const at = new Map(w.curve.map((y) => [y.offsetYears, y]))
  const years = earlierStopYears(w, planClockYears)
  const dipLine = years === null ? null : earlierLine(w.draft, years, rule)
  const pick: PriceFormPick = w.style === 'guardrails' ? 'like-for-like' : 'first'
  return oddsColumns(
    w.track,
    startCalendarYear,
    planClockYears,
    crown,
    (p, price) => [slots.oddsPointStyled(p.year, rule, 'with', p.count, saidState(p), p.atCeiling), p.state === 'dip' ? dipLine : null, price].filter((x): x is string => x !== null).join(' '),
    (p) => {
      const pair = at.get(p.planOffsetYears)
      if (pair === undefined) throw new Error('probabilityView: a style bar with no reading at its stop year')
      // Only the date's own year is a date the style gains (S1): every other bar is owed a price by its counts alone.
      const dated = w.stop.basis === 'searched' && p.planOffsetYears === w.stop.offsetYears
      return stopYearPrice({ ...pair, dateGained: dated && gainsDate(w.state) }, w.draft, p.year, 'line', pick)
    },
  )
}

/** The chart's view: the tracks the old ladder drew (the hero track; beside it, on a split household, the essentials
 *  track, hatched and named), the bar at `BAR_RUNG`, the crown's word on the hero's crowned year only (never on a
 *  no-date track, never on a crown that has passed), and every honesty line under it. Where the answer reads the style
 *  while someone works, the style's own track leads ({@link styleColumns}), the hero track is the plan without it, hatched,
 *  its crown "Date without" the style, and the essentials take dots. */
export function oddsChartView(
  v: Extract<ReturnType<typeof selectElevatedAnswer>, { kind: 'date' }>['view'] & { kind: 'dates' },
  startCalendarYear: number,
  planClockYears: number,
  agedBalancesYear: number | undefined,
  /** Your plan's style, where it holds one. Where the answer is not read with it (`working` null), each bar is the odds with
   *  spending as entered, without it (gap 9's U9), and the notes and the spoken description say so. */
  style?: OddsStyle,
  /** Two stops are entered: every other bar is the plan with both of them moved. */
  movesBoth = false,
  /** The first stop they entered was in a year before the plan's first. The plan runs as stopped on that first January 1, a stop
   *  nobody entered, so no bar is marked as theirs and no line says the bars move it. */
  stopPassed = false,
): OddsChartView {
  const rule = style?.rule
  const working = style?.working ?? null
  const split = composeDateSplit(v.floor, v.lifestyle)
  const hero = split.kind === 'single' ? split.track : split.lifestyle
  // A crown that has passed has no word (the hero's sentence already speaks the arrived arm), and a no-date track has no
  // crown at all (`curveMarks` marks none).
  const marked = markedOffset(hero)
  const crownPassed = marked !== null && offsetHasPassed(marked, planClockYears)
  const series: OddsSeries[] = []
  if (working !== null && rule !== undefined) {
    // A typed stop is one year with the style and without, and the style's bars carry its mark.
    const without: OddsCrown<'crown-without'> | null = crownPassed || hero.kind === 'at-typed-stop' ? null : { lines: slots.ladderCrownWithout(rule), state: 'crown-without' }
    series.push({ id: 'style', name: slots.oddsSeriesWith(rule), pattern: 'solid', columns: styleColumns(working, rule, startCalendarYear, planClockYears, stopPassed) })
    series.push({
      id: 'hero',
      name: slots.oddsSeriesWithout(rule),
      pattern: 'hatch',
      columns: oddsColumns(hero, startCalendarYear, planClockYears, without, (p) => slots.oddsPointStyled(p.year, rule, 'without', p.count, p.state, p.atCeiling)),
    })
    if (split.kind === 'split') series.push({ id: 'floor', name: copy.oddsSeriesFloorAlone, pattern: 'dots', columns: oddsColumns<'crown'>(v.floor, startCalendarYear, planClockYears, null, plainPoint('floor')) })
  } else {
    const crown = crownPassed || stopPassed ? null : answerCrown(hero)
    const heroName = split.kind === 'split' ? copy.oddsSeriesHero : copy.oddsSeriesSingle
    series.push({ id: 'hero', name: heroName, pattern: 'solid', columns: oddsColumns(hero, startCalendarYear, planClockYears, crown, plainPoint(split.kind === 'split' ? 'full' : null)) })
    if (split.kind === 'split') series.push({ id: 'floor', name: copy.oddsSeriesFloor, pattern: 'hatch', columns: oddsColumns<'crown'>(v.floor, startCalendarYear, planClockYears, null, plainPoint('floor')) })
  }
  const notes: string[] = []
  if (hero.kind === 'no-date-in-window') {
    const nearest = nearestYearLine(hero, planClockYears, rule)
    if (nearest !== null) notes.push(nearest)
  }
  const heroYear = marked === null ? null : startCalendarYear + marked
  // The edge and dip notes name the plan without the style where its curve stands beside the style's.
  if (hero.kind === 'window-edge-unconfirmed' && heroYear !== null) notes.push(working !== null && rule !== undefined ? slots.styledOddsEdge(rule, heroYear) : slots.dateWindowEdgeNote(heroYear))
  if (hero.kind !== 'at-typed-stop' && hero.nonMonotoneOffsets.length > 0) notes.push(working !== null && rule !== undefined ? slots.styledOddsDip(rule, heroYear) : copy.dateNonMonotoneNote)
  if (movesBoth && !stopPassed && hero.kind === 'at-typed-stop') notes.push(copy.oddsMovesBoth)
  notes.push(copy.ladderPlanCaveat)
  const note = rule === undefined ? null : working !== null ? slots.styledOddsNote(rule, split.kind === 'split') : slots.probabilityRuleOddsNote(rule, split.kind === 'split')
  if (note !== null) notes.push(note)
  if (agedBalancesYear !== undefined) notes.push(slots.ladderCaveatAgedBalances(agedBalancesYear))
  const tag = v.refiguring === true ? copy.answerRefiguringCaption : v.provisional === true ? copy.answerProvisionalTag : undefined
  // The style's bars and their prices, each the one value its tooltip says (`OddsColumn.price`).
  const styleBars = series.find((s) => s.id === 'style')?.columns ?? []
  const priced = styleBars.flatMap((c) => (c.price === null ? [] : [c.price]))
  return {
    series,
    barRung: BAR_RUNG,
    ...(tag !== undefined ? { tag } : {}),
    ...priceAbovePlot(working, styleBars),
    ...(priced.length > 0 && rule !== undefined ? { prices: { label: slots.oddsPricesLabel(rule), items: priced } } : {}),
    notes,
    ...(working !== null && note !== null ? { key: note } : {}),
    labels: note === null || style === undefined ? ODDS_LABELS : oddsLabelsFor(style.kind, note),
  }
}

/**
 * The price over the plot, where the lead gives no date for the price that stands with its count to stand with (S1): the
 * stop year's own bar's price, word for word, named by its year. Where every style bar prints the same odds and the two
 * ends' prices differ (council P's Q3(b), only after its (a): the bars' one form), the soonest and the last years' prices
 * both, soonest first, so no reader takes one year's cost for every year's. Nothing where the lead carries the price.
 */
function priceAbovePlot(working: OddsStyle['working'], bars: readonly OddsColumn[]): { readonly price?: string } {
  if (working === null || working.stop.basis !== 'window-last') return {}
  const stopYear = working.draft.startCalendarYear + working.stop.offsetYears
  const own = bars.find((c) => c.year === stopYear)?.price ?? null
  const first = bars[0]
  const last = bars.at(-1)
  const level = first !== undefined && bars.every((c) => c.rung === first.rung)
  if (level && first !== undefined && last !== undefined && first.price !== null && last.price !== null && first.price !== last.price) return { price: `${first.price} ${last.price}` }
  return own === null ? {} : { price: own }
}

/** One labels object for the life of the page, so a re-render hands the chart the same words (its options rebuild only
 *  when the picture or its words change, `OddsByStopYear.tsx`). */
const ODDS_LABELS: OddsChartView['labels'] = {
  gutter: ODDS_GUTTER_PLAIN,
  barLabel: copy.ladderBarLabel,
  // Calendar years on either time axis (`displaySettings.ts`): the rows ARE stop years, the answer's own unit.
  xAxisTitle: copy.oddsAxisYear,
  yTick: (rung) => slots.xOfTen(rung),
  xTick: slots.oddsYearTick,
  description: copy.oddsChartDescription,
  words: chartWords(copy.probabilityChartOdds),
}

/** The label column on a plan that holds a spending style (council N's Q2), whose crown on the plan without it reads "Date
 *  without" the style's name: each wide column holds its style's widest label, "Date without Guardrails · better than 9 of
 *  10" and "Date without Floor and Ceiling · better than 9 of 10", with room to spare for another system's font; on a narrow
 *  chart "Floor and Ceiling" stands on a line of its own. Each switch moves up with its column (its 7rem of chrome and a
 *  plot of at least 17rem beside it). Keyed on the plan holding the style, never on whether its reading has landed, so the
 *  plot never reflows when it lands. */
const ODDS_GUTTER_STYLED: Record<SpendingStyleKind, OddsGutter> = {
  guardrails: { wide: 19, narrow: 7.5, narrowBelow: 43 },
  'floor-and-ceiling': { wide: 22, narrow: 8, narrowBelow: 46 },
}

/** The same labels on a styled plan, one object per style and note (whether its curve is drawn, whether the essentials' odds
 *  are drawn too) for the life of the page: the spoken description carries the note's own sentence (gap 9's U9, R23), and
 *  the label column is the style's own. Keyed on both: a two-series chart's note names no style. */
const ODDS_LABELS_BY_RULE = new Map<string, OddsChartView['labels']>()
function oddsLabelsFor(style: SpendingStyleKind, note: string): OddsChartView['labels'] {
  const key = `${style} ${note}`
  const hit = ODDS_LABELS_BY_RULE.get(key)
  if (hit !== undefined) return hit
  const made = { ...ODDS_LABELS, gutter: ODDS_GUTTER_STYLED[style], description: `${copy.oddsChartDescription} ${note}` }
  ODDS_LABELS_BY_RULE.set(key, made)
  return made
}
