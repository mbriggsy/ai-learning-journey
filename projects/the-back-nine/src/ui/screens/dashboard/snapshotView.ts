/**
 * src/ui/screens/dashboard/snapshotView.ts: Dashboard → Snapshot's one pure composer (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC3; ref 2.1). `Snapshot.tsx` draws what this returns and decides nothing:
 * every honesty decision of the page lives here (insight 048: a rule inline in a render is untested).
 *
 * THE CARDS AND WHAT EACH ROUTE SHOWS (RC3, "Reads, and what each route shows"):
 * - the ring card: the elevated answer (`selectElevatedAnswer`) through `ringReading.ts`. On a plan that holds a spending
 *   style, the ring reads the count WITH it and the words are the headline composer's (`headlineWords.ts`). All retired, two
 *   sentences stand under the ring: that count beside the one without it, then what the style costs in spending. Still
 *   working, the ring stops in the style's year, and the date, its price and its notes stand over it; under it, the count
 *   without the style and its price only where the date's sentence gives neither. Everywhere else the ring reads the ONE
 *   plan reading (`planReadingFor`). Every answer state per plan 4.0; the page's one state clause; the
 *   line on the page's other figures;
 * - two stat rings from the plan's steady-future ledger rows (`tableRunFor`), each figure on exactly the population its
 *   label names (insight 141): retired, income tax summed over every row ("Lifetime"); working, over the rows after
 *   work stops (no `workingYear` and at or past the run's own stop offset), "after you stop working"; the withdrawal
 *   rate in the first of those rows (its draws, `draw` plus `hsaSpend`, over its start-of-year invested balance);
 *   every label says "in the steady market", the Analysis tabs' name for the same future (a one-path figure is never
 *   read as the odds); all retired, the rate dial's year is "this year", or the plan's first year by name once the plan
 *   has aged. While someone works and the answer reads the household's style, the rows are the style's own lane at the
 *   year the ring reads (`tableRun.ts`' `RuleLane`, the headline plan's KTD6), tagged with the lane's own facts, and each
 *   label names that year and the style; until the
 *   lane lands the dials wait, never showing the table's figures at the date as entered. Where the rows are the
 *   essentials-only pass (their own `track` 'floor': a floor-keyed band, the lifestyle track undated) a line under both
 *   dials says so, since the rate and the tax then read essentials spending, not the full budget;
 * - Invested accounts, never "net worth": that figure stands on Balance Sheet and Cash Flows, away from the ring, so it can't
 *   read as if it backed the odds (the loans are listed on Net Worth and Balance Sheet, gap 4's U13): the entered balances by kind, their
 *   total, "as entered" (with the aged-balances year where it applies) and the stopgap line;
 * - the fan: the shown answer's own band, already cut where the cohort thins (`answerView.ts`'s `spineBand` and
 *   `dateBand` call `truncateFanAtThinCohort`), with the named moments `deriveSpineBandAnnotations` and
 *   `deriveDateBandAnnotations` built for it (the date's carries the stop-year marker); under it the date route's track
 *   note (`bandTrackNote`: whose world the range prices, opening on the basis and the year where the plan holds a
 *   spending style) and, on an aged plan, the premise (`fanPremise`);
 * - Recommendations: a current saved record or this session's solve, in one sentence with its grade words. A gain in
 *   dollars carries the Winner card's label and caution under it; a plan that would gain none names no strategy. On an
 *   unsaved solve only "Keep this recommendation"; "Try it in the plan" only with a current saved record whose action
 *   builds a bundle (`recommendationBundle`); nothing labelled Apply. With someone still working the
 *   card names the year its figures stop work in, and a saved strategy waits for the plan's first date.
 *
 * READ-ONLY: a read-only view carries no write action (the Keep is the page's one write).
 */
import { rawDisplayed, type MemoryModelSnapshot, type SolveAnswer } from '@store/memoryModel'
import type { SavedRecommendationStatus } from '@store/savedRecommendation'
import type { BandFan, LedgerYearRow, SavedRecommendationV3 } from '@shared/model'
import type { XAnnotation } from '@viz/bandData'
import type { FanLabels } from '@viz/charts/fanOptions'
import { watchedRate } from '@engine/sequencing'
import {
  isDateRoute,
  missingRequiredFacts,
  accountSources,
  KIND_BUCKETS,
  stateTaxForRun,
  type KindBucket,
  type SourceAccount,
} from '@intake/intakeMap'
import { selectElevatedAnswer } from '../../answerView'
import { secondAge, answerBeforeMove, answerPlanClock, planClockAnchor, type BandPlanClockAnchor } from '../../bandAnnotations'
import { copy, slots, type CopyKey } from '../../copy'
import { missingFactsView, type MissingFactsView } from '../../missingFactDoors'
import { headlineWords, notesUnderDate, type HeadlineWords, type HostWords } from '../../headlineWords'
import { homeStopgap } from '../../homeStopgap'
import { bandTrackNote, fanInFutureDollars, fanNoDateWords, fanPremise, type FanPremise } from '../../fanNotes'
import { wordsIn } from '../../futureDollarsWords'
import { formatEnteredDollar, formatMmDollar, mmAxisFormatterFor } from '../../money'
import { recommendationView } from '../../recommendationView'
import { savedRecordCardView, type RecommendationSaveView, type SavedRecordStanding } from '../../recommendationSaveView'
import { ringReading, type RingView } from '../../ringReading'
import { rankedLine, savedRecordCopyFor } from '../../savedRecordCopy'
import { balancesOwed } from '../investment/investmentView'
import { heroWords } from '../tax/strategiesView'
import { solveFactsFor } from '../../solveFacts'
import { standingPickStop } from '../../workingPickLines'
import { axisNumberAt, type TimeAxis } from '../../displaySettings'
import { spendsFromFirstStop } from '@intake/laterStop'
import { planCountsCare } from '@intake/longTermCare'
import { cutLineOf } from '../../benefitCutLine'
import { ownRatesLineOf } from '../../ownRatesLine'
import { composeVerdictStateNote } from '../../stateTaxDisclosure'
import { styleName } from '../../spendingStyleName'
import { recommendationBundle } from '../../workbench/railChrome'
import { startTotal, withdrawn } from '../retirement/analysisRuns'
import { firstRetiredYear, stopTimesOf, type RuleLaneMeta, type TableMeta } from '../../workbench/tableRun'
import { hostReadingFor, planReadingFor } from '../../workbench/whatIfRun'

/** The plan's steady-future rows as the shell holds them for the shown answer: the table's, or where the answer reads the
 *  household's style while someone works, the style's own lane, with the lane's own facts (a lane's rows handed the table's
 *  meta do not compile). */
export type SteadyRows =
  | { readonly kind: 'rows'; readonly rows: readonly LedgerYearRow[]; readonly meta: TableMeta }
  | { readonly kind: 'lane'; readonly rows: readonly LedgerYearRow[]; readonly meta: RuleLaneMeta }
  | { readonly kind: 'waiting' }
  | { readonly kind: 'withheld'; readonly words: string }
  | { readonly kind: 'error' }

export interface SnapshotRecommendationInput {
  readonly solve: SolveAnswer
  /** The strategy slot's save state (`deriveRecommendationSave`), or `none`. */
  readonly save: RecommendationSaveView
  /** The DISK's remembered recommendation and the store's verdict on it (IntakeApp's `recordCard`). */
  readonly record?: { readonly record: SavedRecommendationV3; readonly status: SavedRecommendationStatus }
  /** The disk holds a saved strategy that can't be judged until a working couple's first date lands (`firstDateComing`). */
  readonly recordWaiting?: boolean
  readonly todayEpochDay: number
}

export interface SnapshotInput {
  readonly snapshot: MemoryModelSnapshot
  readonly wallCalendarYear: number
  readonly readOnly: boolean
  readonly onRetry: () => void
  readonly steady: SteadyRows
  readonly agedBalancesYear?: number
  readonly recommendation: SnapshotRecommendationInput
  /** The Display drawer's time axis (`displaySettings.ts`): the fan's x axis on the first person's age or the year. */
  readonly timeAxis: TimeAxis
  /** The drawer's future dollars: the fan alone turns (`fanInFutureDollars`). Absent, today's. */
  readonly futureDollars?: boolean
  /** The one line on the page's figures (gap 9's U9, R23), where the shown answer's plan holds a spending style: the
   *  host's (`snapshotRuleScope`). Null or absent with no style, and while someone works and the answer reads the style
   *  (S13). */
  readonly ruleClause?: string | null
}

export interface StatFigure {
  /** The bold figure in the dial (absent: nothing to print, the note says why). */
  readonly value?: string
  /** The dial's short caption. */
  readonly short: string
  /** The full label under the dial: the population and "in the steady market". */
  readonly label: string
  readonly note?: string
}

export type StatsView =
  | {
      readonly kind: 'figures'
      readonly rate: StatFigure
      readonly tax: StatFigure
      /** The rows are the essentials-only pass: the line under both dials that says so. */
      readonly trackNote?: string
    }
  | { readonly kind: 'words'; readonly rate: StatFigure; readonly tax: StatFigure; readonly words: string }

export interface InvestedView {
  readonly title: string
  /** `holds`: what the group's name covers, under the row ("Taxable" alone needs it). */
  readonly rows: readonly { readonly label: string; readonly value: string; readonly holds?: string }[]
  readonly total: { readonly label: string; readonly value: string }
  readonly asEntered: string
  /** The accounts the total leaves out because their balance is still owed, or null. */
  readonly owed: string | null
  readonly stopgap: string
}

export type FanCardView =
  | {
      readonly kind: 'chart'
      readonly fan: BandFan
      readonly moments: readonly XAnnotation[]
      readonly labels: FanLabels
      /** The date route: whose world the range prices (`bandTrackNote`). */
      readonly trackNote?: string
      /** Present while the fan is in future dollars: the lines that say so and what that means, under the chart. */
      readonly dollarLines?: readonly string[]
      /** An aged plan: the modelled years' premise, with its door to the balances drawer where the tab can write (`fanPremise`). */
      readonly premise?: FanPremise
    }
  | { readonly kind: 'words'; readonly words: string }

export type RecCardView =
  | { readonly kind: 'none'; readonly words: string; readonly findOne: string }
  | { readonly kind: 'pending'; readonly words: string }
  | { readonly kind: 'stale'; readonly heading: string; readonly body: string }
  | { readonly kind: 'unavailable'; readonly words: string }
  | { readonly kind: 'held'; readonly heading: string; readonly reasons: readonly string[] }
  | {
      readonly kind: 'recommended'
      /** Absent where the hero says your plan already does about as well: the Winner card names no strategy there either. */
      readonly strategy?: string
      readonly grade?: string
      readonly hero: string
      /** Whose gain the hero's dollars are, the average's or the middle future's (`heroWords`). Absent with no dollar gain. */
      readonly average?: string
      /** What about half the futures gain instead (`deltaQualifier`), wherever the Winner card says it. */
      readonly qualifier?: string
      /** The year work stops in the card's figures, with someone still working. */
      readonly stop?: string
      /** Present only on an unsaved solve the tab can keep; `noDollarRegister` rides the save ticket (the record keeps
       *  which register the card spoke, `RecommendationSurface.tsx`'s ticket). */
      readonly keep?: { readonly label: string; readonly noDollarRegister: boolean }
      readonly status?: string
      readonly refused?: { readonly heading: string; readonly body: string }
      readonly tryIt?: { readonly label: string }
    }
  | {
      readonly kind: 'record'
      readonly heading: string
      readonly standing: SavedRecordStanding
      /** The non-colour mark on a record that no longer holds (it stands on its own with no clauses). */
      readonly supersededMark?: string
      readonly savedIn?: string
      readonly tryIt?: { readonly label: string }
      /** Ranked without the plan's spending style (U10's second read, D-W4): `rankedLine`. */
      readonly ranked?: string
    }

export interface SnapshotView {
  readonly ring: {
    readonly title: string
    readonly view: RingView
    /** The fallback's words: the lead and the missing facts, each still-needed name a door where the tab can open one. */
    readonly missing?: MissingFactsView
    /** Under the ring where it reads the household's spending style, all retired: the count with it and the count without
     *  it. Null elsewhere. */
    readonly basis: string | null
    /** Still working, where the date's sentence gives no count without the style: that count, under the ring. Null
     *  elsewhere. */
    readonly row: string | null
    /** What the style costs in spending, wherever the answer owes a price (S1), where that answer stands: under the ring
     *  (all retired, or still working with no date to price), or `date`, right under the date. It describes the ring for a
     *  screen reader too. Null where none is owed. */
    readonly price: { readonly words: string; readonly under: 'ring' | 'date' } | null
    /** Where the plan holds a style that was not worked out: why, under a ring that reads the plan as entered. */
    readonly unread: string | null
    /** Still working and the date read with the household's spending style: the card then holds that date's price and notes over
     *  its ring, so its gaps are drawn a step tighter. A fact of the answer, never of the room the words leave. */
    readonly dateWithStyle: boolean
    /** The page's one state clause (`composeVerdictStateNote`), on a shown answer. */
    readonly stateClause: string | null
    /** The line on the page's other figures (gap 9's U9, R23): with spending as entered, without the style. In the ring
     *  card, under the state clause; null with no style or no answer. */
    readonly ruleClause: string | null
    /** The household's own Social Security cut, said while it is on (`cutLineOf`); null with none, or no answer. */
    readonly cutClause: string | null
    /** The answer runs on a rate of his own (`ownRatesLineOf`); null with none, or no answer. */
    readonly ratesClause: string | null
    /** Where the engine's dollar reading is `on-the-line` (a borderline plan, or one on track but close to the line),
     *  Probability's own hold clause under the ring (U10's second read, D-H5: a Floor and Ceiling home read a flat "9 of 10
     *  / On track" where Probability says the plan is on track, but close to the line). It speaks of the plan as entered, so it goes where the ring
     *  reads the style. Null elsewhere. */
    readonly closeToLine: string | null
  }
  readonly stats: StatsView
  readonly invested: InvestedView
  /** `valuesLine`: what the y axis counts, printed over the chart (the chart draws no axis title). In future dollars it stops
   *  before the dollars' name, which the Display drawer's door beside it says. */
  readonly fan: { readonly title: string; readonly valuesLine: string; readonly view: FanCardView }
  readonly rec: { readonly title: string; readonly view: RecCardView }
}

const REFUSAL_WORDS = {
  'record-invalid': { heading: copy.recommendSaveRefusalRecordInvalidHeading, body: copy.recommendSaveRefusalRecordInvalidBody },
  write: { heading: copy.recommendSaveRefusalWriteHeading, body: copy.recommendSaveRefusalWriteBody },
  'recovery-locked': { heading: copy.recommendSaveRefusalRecoveryLockedHeading, body: copy.recommendSaveRefusalRecoveryLockedBody },
} as const

// ── The stat rings ──────────────────────────────────────────────────────────────────────────────────────────────

/** The rows after work stops, on the run's own grain: no pay-check lines, and at or past the run's stop offset (a
 *  working year the household priced no pay check for carries no `workingYear`, so the offset is the bound that holds
 *  on every run). On the spine every row is a retired row. */
export function retiredRows(rows: readonly LedgerYearRow[], meta: Pick<TableMeta, 'route' | 'stopYear' | 'lastStop' | 'noPayFrom' | 'startCalendarYear'>): readonly LedgerYearRow[] {
  const from = firstRetiredYear(meta)
  const stopOffset = from === undefined ? undefined : from - meta.startCalendarYear
  return rows.filter((r) => r.workingYear === undefined && (stopOffset === undefined || r.t >= stopOffset))
}

/** The two steady-future figures, each on the population its label names. */
export function steadyStats(rows: readonly LedgerYearRow[], meta: Pick<TableMeta, 'route' | 'stopYear' | 'lastStop' | 'noPayFrom' | 'startCalendarYear'>): {
  readonly taxPaid: number
  /** How many of the years it counts were paid (0: the money ran out first, so the dial prints no figure). */
  readonly taxPaidYears: number
  /** The first retired year's withdrawal rate, as a percent; null where that year opens with no invested money. */
  readonly ratePercent: number | null
  readonly working: boolean
  /** The year the steady run's money runs out, when it does: the tax total stops the year before. */
  readonly ranOutYear?: number
} {
  const working = meta.route !== 'spine'
  const after = retiredRows(rows, meta)
  // The money-ran-out row's tax is what the year ASKED for, never paid (`LedgerLoopRow`): it counts in no total, as on
  // Comparisons (`retiredPaidRows`; milestone 4's review, A3).
  const taxPaid = after.reduce((s, r) => (r.ranOut ? s : s + r.taxPaid), 0)
  const first = after[0]
  let ratePercent: number | null = null
  if (first !== undefined) {
    // Both parts count each inherited IRA (the Act 5 plan's U12): its spent part in the draws, its balance in the start.
    // The engine's one watched rate (map gap 9's KTD9, R29); no savings to divide by is no rate, never 0%.
    const start = startTotal(first)
    ratePercent = start > 0 ? watchedRate(withdrawn(first), start) * 100 : null
  }
  // Where the run runs out, the total stops the year before: the label names that cut (insight 175; round 3 of
  // milestone 4's review).
  const ranOut = after.find((r) => r.ranOut)
  const ranOutYear = ranOut === undefined ? undefined : meta.startCalendarYear + ranOut.t
  return { taxPaid, taxPaidYears: after.filter((r) => !r.ranOut).length, ratePercent, working, ...(ranOutYear !== undefined ? { ranOutYear } : {}) }
}

/** The dials' view. `rule`: the style the plan's answer reads while someone works, which the style's lane's rows are read
 *  with (null where they are not); `planClockYears`: how far today is past the plan's first year, which an all-retired rate
 *  dial reads (its row is that first year: "this year" on a plan built this year, else the year by name). */
function statsView(steady: SteadyRows, working: boolean, rule: string | null, startCalendarYear: number, planClockYears: number): StatsView {
  const rateBase = {
    short: copy.snapshotStatRateShort,
    label: working ? copy.snapshotStatRateLabel : slots.snapshotStatRateRetiredLabel(planClockYears > 0 ? startCalendarYear : null),
  }
  const taxBase = { short: copy.snapshotStatTaxShort, label: working ? copy.snapshotStatTaxWorkingLabel : copy.snapshotStatTaxRetiredLabel }
  if (steady.kind === 'rows' || steady.kind === 'lane') {
    const s = steadyStats(steady.rows, steady.meta)
    // The labels name the year the rows stop work in wherever "after you stop working" alone would point at a date the
    // ring beside doesn't read: with no date in the window, its top year (`buildTableBase`), which the ring names ("if you
    // stop in 2036"); and on the style's lane, the year the ring reads with the style, which may not be the date as entered,
    // with the style named, whose rows they are (W14 and D18 of the U11 cold read); and where one of them keeps working past
    // the first stop, both stops, since these rows start at the last.
    const named = steady.kind === 'lane' || steady.meta.route === 'no-date' || steady.meta.lastStop !== undefined ? stopTimesOf(steady.meta) : undefined
    const laneRule = steady.kind === 'lane' ? rule : null
    const taxLabel =
      s.ranOutYear !== undefined && s.taxPaidYears > 0
        ? slots.snapshotStatTaxThroughLabel(named ?? (s.working ? 'working' : 'retired'), s.ranOutYear, laneRule)
        : named !== undefined ? slots.snapshotStatTaxYearLabel(named, laneRule) : s.working ? copy.snapshotStatTaxWorkingLabel : copy.snapshotStatTaxRetiredLabel
    const rate = named !== undefined ? { ...rateBase, label: slots.snapshotStatRateYearLabel(named, laneRule) } : rateBase
    return {
      kind: 'figures',
      rate: s.ratePercent === null ? { ...rate, note: copy.snapshotStatNoRate } : { ...rate, value: slots.snapshotRate(s.ratePercent) },
      tax:
        s.taxPaidYears === 0
          ? { short: copy.snapshotStatTaxShort, label: taxLabel, note: s.working ? copy.snapshotStatNoTaxWorking : copy.snapshotStatNoTaxRetired }
          : { short: copy.snapshotStatTaxShort, label: taxLabel, value: slots.snapshotApprox(formatMmDollar(s.taxPaid)) },
      ...(steady.meta.track === 'floor' ? { trackNote: copy.snapshotStatFloorTrack } : {}),
    }
  }
  const words = steady.kind === 'withheld' ? steady.words : steady.kind === 'error' ? copy.snapshotStatError : copy.snapshotStatWaiting
  return { kind: 'words', rate: rateBase, tax: taxBase, words }
}

// ── Invested accounts ───────────────────────────────────────────────────────────────────────────────────────────

const dollars = (v: number): string => `$${formatEnteredDollar(v)}`

/** Each account rounded to the dollar FIRST, then summed (Tax Allocation's rule, `investmentView.ts`
 *  `taxAllocationView`): the printed rows add to the printed total, and the total matches Tax Allocation's, cents or not. */
const roundedBalance = (accounts: readonly SourceAccount[]): number =>
  accounts.reduce((s, a) => s + (Number.isFinite(a.valueToday) ? Math.round(a.valueToday) : 0), 0)

/** The groupings the card splits by: the engine's own (`KIND_BUCKETS`), in its order. */
export type InvestedKindId = KindBucket

/** Each grouping's row name. Exhaustive, so a grouping added to the engine's vocabulary fails to compile here until it is
 *  named (the Act 5 plan's KTD20; the four hand-typed rows this replaced would have left its accounts out of the total). */
export const INVESTED_LABEL: Readonly<Record<InvestedKindId, CopyKey>> = {
  taxable: 'snapshotInvestedTaxable',
  pretax: 'snapshotInvestedPretax',
  roth: 'snapshotInvestedRoth',
  hsa: 'snapshotInvestedHsa',
  inherited: 'snapshotInvestedInherited',
}

/** Which groupings print a row on every plan, and which only where the household holds one. Exhaustive (insight 147): the
 *  four RightCapital groups always print, a $0 row included; the inherited IRA (U13), which few households hold, prints
 *  only where one is entered, so the card never shows a $0 row for a kind most plans never have. */
const INVESTED_SHOWN: Readonly<Record<InvestedKindId, 'always' | 'when-held'>> = {
  taxable: 'always',
  pretax: 'always',
  roth: 'always',
  hsa: 'always',
  inherited: 'when-held',
}

/** The entered balances by kind (taxable, pre-tax, Roth, HSA, then any inherited IRA, in that order) and their total:
 *  the ONE split Snapshot's
 *  Invested accounts card and Dashboard → Balance Sheet (RC16) both print, so the two can never disagree. */
export function investedKinds(draft: MemoryModelSnapshot['draft']): {
  readonly kinds: readonly { readonly id: InvestedKindId; readonly label: string; readonly value: number }[]
  readonly total: number
} {
  const src = accountSources(draft)
  const kinds = KIND_BUCKETS.filter((id) => INVESTED_SHOWN[id] === 'always' || src[id].length > 0).map((id) => ({
    id,
    label: copy[INVESTED_LABEL[id]],
    value: roundedBalance(src[id]),
  }))
  return { kinds, total: kinds.reduce((s, k) => s + k.value, 0) }
}

function investedView(draft: MemoryModelSnapshot['draft'], agedBalancesYear: number | undefined): InvestedView {
  const { kinds, total } = investedKinds(draft)
  const owed = balancesOwed(draft)
  return {
    title: copy.snapshotInvestedTitle,
    rows: kinds.map((k) => ({ label: k.label, value: dollars(k.value), ...(k.id === 'taxable' ? { holds: copy.investBucketTaxableHolds } : {}) })),
    total: { label: copy.snapshotInvestedTotal, value: dollars(total) },
    asEntered: agedBalancesYear === undefined ? copy.snapshotInvestedAsEntered : slots.snapshotInvestedAsEnteredIn(agedBalancesYear),
    owed: owed.length > 0 ? slots.balancesOwedLine(owed) : null,
    stopgap: homeStopgap(draft),
  }
}

/** Highcharts' own spoken words for a chart named `title` (`src/viz/charts/chartA11y.ts`): every chart's screen-reader
 *  region speaks the composer's words, never the module's built-in English. */
export function chartWords(title: string): { readonly title: string; readonly credits: string; readonly end: string; readonly legend: string; readonly legendItem: string } {
  return { title, credits: copy.chartCredits, end: copy.chartEnd, legend: copy.chartLegend, legendItem: copy.chartLegendItem }
}

// ── The fan ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** One labels object per answered draft, ages, time axis and dollars (Snapshot's card and Confidence share it: one fan, one set of
 *  words), so a recompute that changes nothing about the fan hands the chart
 *  the same words (`FanChart.tsx` redraws only when the picture or its words change). */
const labelCache = new WeakMap<object, Map<string, FanLabels>>()

export function fanLabels(draft: MemoryModelSnapshot['draft'], ageA: number, ageB: number, timeAxis: TimeAxis, future = false): FanLabels {
  const key = `${ageA}/${ageB}/${timeAxis}/${future ? 'future' : 'today'}`
  const byAges = labelCache.get(draft) ?? new Map<string, FanLabels>()
  labelCache.set(draft, byAges)
  const hit = byAges.get(key)
  if (hit !== undefined) return hit
  const made = composeFanLabels(draft, ageA, ageB, timeAxis, future)
  byAges.set(key, made)
  return made
}

function composeFanLabels(draft: MemoryModelSnapshot['draft'], ageA: number, ageB: number, timeAxis: TimeAxis, future: boolean): FanLabels {
  const name = (draft.people[0]?.name ?? '').trim()
  // The fan's year 0 is the plan's build year (`startCalendarYear`), at the first person's current age.
  const clock = { startYear: draft.startCalendarYear, startAge: ageA }
  return {
    outer: copy.snapshotFanOuter,
    inner: copy.snapshotFanInner,
    median: copy.snapshotFanMedian,
    outerWords: copy.snapshotFanOuterWords,
    innerWords: copy.snapshotFanInnerWords,
    yAxisTitle: wordsIn(future, 'bandYAxis'),
    xAxisTitle: timeAxis === 'years' ? copy.chartAxisYear : name === '' ? copy.snapshotFanAgeAxisYou : slots.snapshotFanAgeAxis(name),
    description: wordsIn(future, 'snapshotFanDescription'),
    words: chartWords(copy.snapshotFanTitle),
    axisDollar: mmAxisFormatterFor,
    figure: formatMmDollar,
    tickAt: (t) => Math.round(axisNumberAt(timeAxis, clock, t)),
    agesAt: (t) => slots.bandClockAgesDesc(Math.round(ageA + t), Math.round(ageB + t)),
    tipRange: slots.snapshotFanTipRange,
    tipInner: slots.snapshotFanTipInner,
    tipMedian: slots.snapshotFanTipMedian,
    point: slots.snapshotFanPoint,
    pointInner: slots.snapshotFanPointInner,
    pointMedian: slots.snapshotFanPointMedian,
  }
}

function fanView(
  snapshot: MemoryModelSnapshot,
  elevated: ReturnType<typeof selectElevatedAnswer>,
  anchor: BandPlanClockAnchor,
  agedBalancesYear: number | undefined,
  readOnly: boolean,
  timeAxis: TimeAxis,
  future: boolean,
): FanCardView {
  const answer = snapshot.answer
  if (answer.kind !== 'headline' && answer.kind !== 'date') return { kind: 'words', words: copy.snapshotFanWaiting }
  const draft = answer.draft
  const ageA = draft.people[0]?.currentAge
  const ageB = secondAge(draft)
  const chart = (fan: BandFan | undefined, moments: readonly XAnnotation[] | undefined, none: string, trackNote: string | null): FanCardView => {
    if (fan === undefined || moments === undefined || ageA === undefined || ageB === undefined) return { kind: 'words', words: none }
    const premise = answerBeforeMove(snapshot) ? null : fanPremise(moments, agedBalancesYear, anchor.startCalendarYear, readOnly)
    const turned = future ? fanInFutureDollars(fan, draft) : null
    return {
      kind: 'chart',
      fan: turned?.fan ?? fan,
      moments,
      labels: fanLabels(draft, ageA, ageB, timeAxis, future),
      ...(turned !== null ? { dollarLines: [copy.displayFanOnly, ...turned.lines] } : {}),
      ...(trackNote !== null ? { trackNote } : {}),
      ...(premise !== null ? { premise } : {}),
    }
  }
  if (elevated.kind === 'spine' && elevated.view.kind === 'reading') return chart(elevated.view.band, elevated.view.bandAnnotations, copy.snapshotFanNone, null)
  if (elevated.kind === 'date' && elevated.view.kind === 'dates') {
    const v = elevated.view
    const noDate = v.floor.kind === 'no-date-in-window' && v.lifestyle.kind === 'no-date-in-window'
    return chart(v.band?.fan, v.bandAnnotations, noDate ? fanNoDateWords(v) : copy.snapshotFanNone, bandTrackNote(v, future))
  }
  return { kind: 'words', words: copy.snapshotFanWaiting }
}

// ── Recommendations ─────────────────────────────────────────────────────────────────────────────────────────────

function recView(snapshot: MemoryModelSnapshot, rec: SnapshotRecommendationInput, readOnly: boolean, wallCalendarYear: number): RecCardView {
  const record = rec.record
  const tryIt = record !== undefined && record.status.current && recommendationBundle(record.record) !== null ? { label: copy.snapshotRecTry } : undefined
  const solve = rec.solve
  if (solve.kind === 'committed' || solve.kind === 'stale' || solve.kind === 'compute-error' || solve.kind === 'pending') {
    const facts = solveFactsFor(snapshot.draft)
    const view = recommendationView(solve, {
      ...facts,
      planClock: planClockAnchor(snapshot.draft.startCalendarYear, wallCalendarYear),
    })
    switch (view.kind) {
      case 'pending':
        return { kind: 'pending', words: copy.recommendPendingLabel }
      case 'stale':
        return { kind: 'stale', heading: view.heading, body: view.body }
      case 'unavailable':
        return { kind: 'unavailable', words: view.note }
      case 'held':
        return { kind: 'held', heading: view.heading, reasons: view.reasons }
      case 'recommended': {
        const save = rec.save
        const keep = !readOnly && save.kind === 'offer' ? { label: copy.snapshotRecKeep, noDollarRegister: view.mode === 'no-change' } : undefined
        const status =
          save.kind === 'saved' ? copy.recommendSaveSavedBadge : save.kind === 'saving' ? copy.recommendSavePending : undefined
        const refused = save.kind === 'refused' ? REFUSAL_WORDS[save.reason] : undefined
        const stop = standingPickStop(snapshot, 'figures')?.[0]
        const { average } = heroWords(view, facts.healthcarePriced)
        const qualifier = view.grade.deltaQualifier
        return {
          kind: 'recommended',
          ...(view.mode !== 'no-change' ? { strategy: copy[view.winnerStrategyKey] } : {}),
          ...(view.grade.word !== undefined ? { grade: view.grade.word } : {}),
          hero: view.grade.heroLine,
          ...(average !== undefined ? { average } : {}),
          ...(qualifier !== undefined ? { qualifier } : {}),
          ...(stop !== undefined ? { stop } : {}),
          ...(keep !== undefined ? { keep } : {}),
          ...(status !== undefined ? { status } : {}),
          ...(refused !== undefined ? { refused } : {}),
          // Try it only once the disk carries THIS recommendation as current (the rail runs a saved record only).
          ...(save.kind === 'saved' && tryIt !== undefined ? { tryIt } : {}),
        }
      }
      default:
        break
    }
  }
  if (rec.recordWaiting === true) return { kind: 'pending', words: copy.savedStrategyWaiting }
  if (record !== undefined) {
    const card = savedRecordCardView(record.status, record.record, rec.todayEpochDay, savedRecordCopyFor(snapshot.draft))
    return {
      kind: 'record',
      heading: card.heading,
      standing: card.standing,
      ...(card.standing.kind === 'superseded' ? { supersededMark: copy.snapshotRecSuperseded } : {}),
      ...(card.savedIn !== undefined ? { savedIn: card.savedIn } : {}),
      ...(tryIt !== undefined ? { tryIt } : {}),
      ...rankedLine(snapshot.draft),
    }
  }
  return { kind: 'none', words: copy.snapshotRecNone, findOne: copy.snapshotRecFindOne }
}

// ── The page ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Still working on a plan that holds a style: the ring card's date sentence and the notes under it are the composer's. The
 *  essentials' line stands here only where the ring reads the essentials, or the composer hands it. */
function underStyle(view: RingView, words: HeadlineWords<HostWords>): RingView {
  if (words.kind === 'today' || (view.kind !== 'reading' && view.kind !== 'no-reading') || view.lead === undefined) return view
  const lead = words.kind === 'ruled' ? words.ruledLead : words.lead
  if (view.kind === 'no-reading') return { ...view, lead }
  if (words.kind === 'entered') return { ...view, lead, lines: view.lines ?? [] }
  const notes = notesUnderDate(words, [])
  return { ...view, lead, lines: notes === null ? [] : [notes] }
}

/** The price, and where it stands: with the date where the date has one, else with the count in the ring. */
function priceOf(words: Extract<HeadlineWords<HostWords>, { kind: 'ruled' }>, dated: boolean): SnapshotView['ring']['price'] {
  if (words.price !== null) return { words: words.price, under: dated ? 'date' : 'ring' }
  return words.ring.price === null ? null : { words: words.ring.price, under: 'ring' }
}

export function snapshotView(input: SnapshotInput): SnapshotView {
  const { snapshot, wallCalendarYear, readOnly, onRetry, steady, agedBalancesYear, recommendation, timeAxis, futureDollars = false } = input
  const anchor = answerPlanClock(snapshot, wallCalendarYear)
  const elevated = selectElevatedAnswer(snapshot, onRetry, anchor)
  const answer = snapshot.answer
  const headline = hostReadingFor(answer)
  const ruled = headline.kind === 'retired' || headline.kind === 'working'
  const own = ruled ? ringReading(elevated, headline.ruled, 'style', snapshot, anchor) : ringReading(elevated, planReadingFor(answer), 'as-entered', snapshot, anchor)
  const lead = own.kind === 'reading' || own.kind === 'no-reading' ? own.lead : undefined
  const words = headlineWords(headline, { host: { kind: 'snapshot' }, planClockYears: anchor.yearsSincePlanBuilt }, lead === undefined ? {} : { lead })
  const view = underStyle(own, words)
  const shown = answer.kind === 'headline' || answer.kind === 'date' ? answer : undefined
  const stateClause = shown === undefined ? null : composeVerdictStateNote(stateTaxForRun(shown.draft), false, planCountsCare(shown.draft.longTermCareByPerson), spendsFromFirstStop(shown.draft))
  const ruleClause = shown === undefined ? null : (input.ruleClause ?? null)
  // The verdict's own direction (`rawDisplayed`, the triple Probability's verdict reads): its hold clause, said with
  // spending as entered where the plan holds a style, as Probability says it (`composeVerdictReading`'s `rule`).
  const raw = view.kind === 'reading' && answer.kind === 'headline' && headline.kind !== 'retired' ? rawDisplayed(answer) : null
  const closeToLine = raw !== null && raw.direction === 'on-the-line' && answer.kind === 'headline' ? slots.verdictHoldClause(raw.outcomeState, answer.draft.spendingStyle !== undefined ? 'as-entered' : 'none') : null
  let missing: SnapshotView['ring']['missing']
  if (view.kind === 'fallback') missing = missingFactsView(missingRequiredFacts(snapshot.draft), snapshot.draft, readOnly)
  return {
    ring: {
      title: copy.snapshotRingTitle,
      view,
      ...(missing !== undefined ? { missing } : {}),
      basis: words.kind === 'ruled' && headline.kind === 'retired' ? words.ruledLead : null,
      row: words.kind === 'ruled' ? words.ring.row : null,
      price: words.kind === 'ruled' ? priceOf(words, headline.kind === 'working') : null,
      unread: words.kind === 'entered' ? words.why : null,
      dateWithStyle: headline.kind === 'working',
      stateClause,
      ruleClause,
      cutClause: shown === undefined ? null : cutLineOf(shown.draft),
      ratesClause: shown === undefined ? null : ownRatesLineOf(shown.draft),
      closeToLine,
    },
    stats: statsView(steady, isDateRoute(shown?.draft ?? snapshot.draft), headline.kind === 'working' ? styleName(headline.style) : null, anchor.startCalendarYear, anchor.yearsSincePlanBuilt),
    invested: investedView(snapshot.draft, agedBalancesYear),
    fan: { title: copy.snapshotFanTitle, valuesLine: futureDollars ? copy.bandYAxisBeforeDoor : copy.bandYAxis, view: fanView(snapshot, elevated, anchor, agedBalancesYear, readOnly, timeAxis, futureDollars) },
    rec: { title: copy.snapshotRecTitle, view: recView(snapshot, recommendation, readOnly, wallCalendarYear) },
  }
}
