/**
 * src/ui/screens/retirement/healthCareView.ts: Retirement → Health Care, the pure composers (plan
 * docs/plans/6-rightcapital-ui-plan.md, RC10; ref 2.15 corrected by critique 9;
 * `rc-analysis/health-care-cost-analysis__cleanshot-2026-09-22-at-11-35-47-2x.png` and `…-2026-09-21-at-17-07-22-2x.png`).
 *
 * NO STACKED TOTAL. The readout gives one median per part per year (`HealthReadoutYear`), and a sum of medians is not
 * the median of totals; the surcharge's median is $0 in any year fewer than half the futures pay it, so a stack would
 * hide exactly the years its risk is live. Each part is its own small chart, the four on ONE dollar scale and one age
 * axis (small multiples, as RightCapital's summary is), each legend saying "middle cost each year". The lifetime figure
 * beside them is the median of each future's OWN lifetime sum (`TaxAwareDistribution`'s per-path pair, summed per path
 * before the median), never a sum of yearly medians.
 *
 * THE SHIPPED SHEET'S TWO QUOTING GATES HOLD. Only `quotableYears` draw (the living cohort at or above
 * `COHORT_FADE.full`; a median over few living futures is noise), so a later year draws nothing. And only while the
 * futures whose money still pays for the year are at the same bar (`chartableYears`): the readout's medians are over
 * those futures alone, and a median over none is $0, so a plan running out of money would chart a calm $0. The marketplace cliff
 * share is a share of the futures that BUY marketplace cover that year (`HealthReadoutYear.overCliffFraction`): it
 * counts only over a year where at least half the futures buy it (`acaPricedFraction >= 0.5`, the sheet's own gate),
 * through the sheet's count rule (`Math.round(·10)`, nothing under 1, the "more than 9 of 10" ceiling; insight 089: an
 * adverse count, never good-news words). Consecutive years with the same count share one bracket, so a run of years
 * reads as one stretch; every stretch's count prints in the chart's caption, in order, never over its bracket (a run of
 * short stretches could not keep its words apart there: `slots.healthCliffCaption`).
 *
 * THE CLOCK (insight 134). Readout row k is the END of sim-year k−1, and its premiums are a flow paid during it: row k
 * sits at calendar start + k − 1, at each person's current age + k − 1, as `healthSheetChrome.ts` dates its figures. A
 * ledger row t is sim-year t itself.
 *
 * THE TIME AXIS (the Display drawer, `src/ui/displaySettings.ts`). Every bar and stretch is keyed by the first person's
 * age; the axis reads that age or the calendar year (`axisOffset`, added once in `healthPartsOptions.ts`). A bar's
 * sentence names both its age and its year either way; a stretch's sentence names the axis's own numbers with its title
 * (an age on the ages axis, a year on the years axis, never "Year 64").
 *
 * EVERY SENTENCE THE SHEET ALREADY WORDS COMES FROM ITS COMPOSERS (`composeHealthSheet`, `composeMedicareExtrasLines`;
 * the Medicare residual from `composeVerdictMedicareResidual`). The readout is the
 * household's together (insight 132: who is enrolled is the engine's decision on the wire, never an age read here), so the
 * chart title says "the two of you together".
 *
 * EACH OF YOU. The page's second tab shows the same premiums by person, on all three forms: `people` on the view, composed
 * by `healthPeopleView.ts` (read its header), every split the engine's. It shares this page's footnotes and leaves out the
 * fact cards, which are the household's.
 *
 * THE DATE ROUTE (the finish plan's step 6): a household still working whose full budget has a date reads the same page a
 * retired one does, off that date's own futures (`DateReadings.health`, the fan's run), with the stop it is drawn at. It
 * carries NO FACT CARDS: in a working year the readout's `agi` and `investmentIncome` leave out pay (`docs/landmines.md`,
 * *The health sink's `agi` and `investmentIncome`…*), and every card reads a year's income. The charts, the cliff share
 * and the lifetime figures read none of it.
 *
 * THE WORKING ROUTE is every other answer with someone still working (no date, a date on the essentials alone, a spending
 * style): the same four charts from the steady market's ledger `premiums`, every title naming that one future, and one
 * line saying where the spread shows. No cliff share prints there: one path has no share. Where the answer reads the household's style,
 * the rows are the style's own lane at the year the rings read (`tableRun.ts`' `RuleLane`, the headline plan's KTD6), with
 * the lane's own facts: its stop line says that year is your date with your style, or with none the window's last year,
 * then what the style costs where S1 asks, and no line says the page is without the style (S13). Elsewhere the plan's own
 * table rows, at the date as entered.
 */
import { stillHeld } from './analysisRuns'
import { isDepleted, type DateReadings, type DepletionYear, type HealthReadout, type HealthReadoutYear, type LedgerYearRow, type PremiumCover, type TaxAwareDistribution } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import { niceLattice, type DollarLattice } from '@viz/bandData'
import { COHORT_FADE } from '@viz/cohort'
import { laterStopFor, spendsFromFirstStop } from '@intake/laterStop'
import { coverKindOf, marketplaceFigures, needsMarketplacePrice, otherCoverPrice } from '@intake/marketplaceFigures'
import { buildControlPreviewParams, hasOtherCover, healthcarePriced, marketplaceDiscountApplies, medicareExtrasDisclosureView, nobodyOnMarketplace, ownCoverPerson, pricedStateForRun } from '@intake/intakeMap'
import { hasCareCost } from '@intake/longTermCare'
import type { WhatIfLeverKind } from '@shared/model'
import { copy, slots, type StopTimes } from '../../copy'
import type { PageWords } from '../../missingFactDoors'
import { offsetFromAge, type TimeAxis } from '../../displaySettings'
import { composeHealthSheet, composeMedicareExtrasLines, marketplaceLineFillFor, otherCoverFor, quotableYears, withYieldEstimate, type ConversionCounter, type HealthFact } from '../../healthSheetChrome'
import type { YieldEstimateFlag } from '../../yieldEstimateFlag'
import { composeControlHealthOmissionsNote, composeVerdictMedicareResidual } from '../../stateTaxDisclosure'
import { deltaDollarBlock, formatDeltaDollar, mmAxisFormatterFor } from '../../money'
import { lifetimeHealthMedianReal, medianOf, type LifetimeHealth } from '../../workbench/whatIfRun'
import { answerOnEssentials, draftStopTimes, stopTimesOf, tablePerson, type RuleLaneMeta, type TableMeta, type TablePerson } from '../../workbench/tableRun'
import { committedPlanRows } from '../../rothLinePlan'
import type { CardView, DrawerTarget } from '../profile/profileView'
import { lifespansLine } from '../../workbench/yearTableChrome'
import { firstYear65Line, turning65Blank, turning65BlankLine, turning65Line } from '../../turning65Words'
import type { RunRows } from './cashFlowsView'
import { coverOf, peopleFromReadout, peopleFromRows, type HealthPeopleView } from './healthPeopleView'
import { lastIndexOf } from './socialSecurityView'

// ── The parts ───────────────────────────────────────────────────────────────────────────────────────────────────

export type HealthPart = 'aca' | 'medicare' | 'irmaa' | 'extras'

/** The four parts, in the order they draw (the years before Medicare first, then Medicare's three pieces). */
export const HEALTH_PARTS: readonly HealthPart[] = ['aca', 'medicare', 'irmaa', 'extras']

const PART_TITLE: Readonly<Record<HealthPart, string>> = {
  aca: copy.healthPartAca,
  medicare: copy.healthPartMedicare,
  irmaa: copy.healthPartIrmaa,
  extras: copy.healthPartExtras,
}
/** The parts' names on this plan: the first is not all marketplace cover where someone under 65 has another plan. */
const partTitlesOf = (draft: ScenarioDraft): Readonly<Record<HealthPart, string>> => (hasOtherCover(draft) ? { ...PART_TITLE, aca: copy.healthCoverHeading } : PART_TITLE)

export interface HealthBar {
  /** The first person's age that year (the x axis). */
  readonly age: number
  readonly year: number
  readonly value: number
  /** The bar's spoken sentence, which the tooltip prints too. */
  readonly point: string
}

/** A stretch of consecutive years whose marketplace cliff count is the same: one bracket, one label. */
export interface CliffRun {
  readonly fromAge: number
  readonly toAge: number
  /** The stretch's bare count ("2 of 10"), printed in the chart's caption. */
  readonly label: string
  /** The stretch's spoken sentence, naming the base. */
  readonly point: string
}

export interface HealthPartChart {
  readonly id: HealthPart
  readonly title: string
  /** The legend's one item: "Middle cost each year" (or the steady market's words on the working route). */
  readonly legend: string
  readonly bars: readonly HealthBar[]
  /** The marketplace part only, and never on the working route (one path has no share). */
  readonly cliff: readonly CliffRun[]
  /** The caption printed under the chart inside its own box, every stretch's count in order: present exactly when a
   *  bracket draws, so a bracket is never read in the first frame without its count (the full key stays in the notes). */
  readonly cliffKey?: string
}

/** A group of notes under the charts, headed by the part it speaks for. */
export interface HealthNoteGroup {
  readonly id: HealthPart
  readonly title: string
  /** The sheet's facts for this part, each its eyebrow, its figure and its sentences. */
  readonly facts: readonly HealthFact[]
  /** Plain lines after the facts (the extras block, the cliff key, the dated rules line, a stopgap). */
  readonly lines: readonly string[]
}

export interface HealthChartsView {
  readonly kind: 'charts'
  /** The page's opening line where it is not `healthIntro`: a plan with cover that isn't marketplace cover. */
  readonly intro?: string
  /** `retired` and `date` read the many futures (`date`: at the stop year the answer gives); `working`, the steady market. */
  readonly route: 'retired' | 'date' | 'working'
  readonly title: string
  readonly description: string
  /** The x axis's title: whose age it is, or "Year" on the years axis. */
  readonly axisTitle: string
  /** What to add to a bar's age to put it on the axis (`offsetFromAge`: 0 on the ages axis). */
  readonly axisOffset: number
  /** The four parts, in {@link HEALTH_PARTS} order, every one drawn on {@link lattice} and the same age range. */
  readonly parts: readonly HealthPartChart[]
  readonly ages: { readonly first: number; readonly last: number }
  readonly lattice: DollarLattice
  readonly axisDollar: (dollars: number) => string
  /** The key-metric column: the lifetime figure and its sentence, then each part's own lifetime figure. */
  readonly hero: string
  readonly heroLine: string
  readonly metricLines: readonly string[]
  readonly notes: readonly HealthNoteGroup[]
  /** Each of you: the same premiums by person. Absent where the run carries no person's figures (the tab is not drawn). */
  readonly people?: HealthPeopleView
  /** The page's own lines, after the groups: the Medicare affirmation and its residual,
   *  the survivor and omissions notes, the HSA note. Before them, on the date route when work stops, and on the working
   *  route where the spread shows and the steady market's lifespans. */
  readonly footnotes: readonly string[]
  readonly updating: boolean
  /** The veil's words while {@link updating}: the answer figured again (retired, date) or still provisional (date), the steady rows worked out (working). */
  readonly updatingLabel: string
}

export type HealthCareView = HealthChartsView | ({ readonly kind: 'words' } & PageWords)

// ── The figures ─────────────────────────────────────────────────────────────────────────────────────────────────

/** One year of the four parts, already dated. */
interface PartYear {
  readonly t: number
  readonly aca: number
  readonly medicare: number
  readonly irmaa: number
  readonly extras: number
}

/**
 * The share of futures whose money still pays for sim-year t. The overlay stops a future at the year its money runs out
 * (`taxOverlay.ts` breaks on depletion before its readout sink records that year), so a future's premiums are in the
 * readout's sim-year t iff its depletion year is never or later than t. The readout's medians are over those futures
 * only, and a median over none is $0 (`buildHealthReadout`), so a year few futures can pay for would chart a calm $0.
 */
export function fundedShare(depletionYears: readonly DepletionYear[], t: number): number {
  if (depletionYears.length === 0) return 0
  return depletionYears.filter((d) => !isDepleted(d) || d > t).length / depletionYears.length
}

/** The years the page charts: the quotable years (the living futures at `COHORT_FADE.full`) where the futures still paying
 *  are at the same bar. Both shares only fall, so this is a clean prefix of the readout. Row k is sim-year k − 1. */
export function chartableYears(readout: HealthReadout, depletionYears: readonly DepletionYear[]): readonly HealthReadoutYear[] {
  return quotableYears(readout).filter((y) => fundedShare(depletionYears, y.yearsFromNow - 1) >= COHORT_FADE.full)
}

/** The first charted year whose median count on Medicare is one, after it was two: from then, in more than half of the
 *  futures one of the two has died, so the Part B bars price one person (the register's *The rules line's pre-walk found
 *  five things…* (c): the bars halved near Alex's 83 on `healthnc` with no word why). Undefined where the count never
 *  reaches two, or never falls back inside the charted years. */
export function medicareOneLeftYear(charted: readonly HealthReadoutYear[]): HealthReadoutYear | undefined {
  let most = 0
  for (const y of charted) {
    if (most >= 2 && y.medicareEnrolledP50 <= 1) return y
    most = Math.max(most, y.medicareEnrolledP50)
  }
  return undefined
}

/** The readout's charted years as part-years: row k is sim-year k − 1 (insight 134). */
export function readoutYears(years: readonly HealthReadoutYear[]): readonly PartYear[] {
  return years.map((y) => ({
    t: y.yearsFromNow - 1,
    aca: Math.max(0, y.acaNetPremiumP50),
    medicare: Math.max(0, y.medicareBaseP50),
    irmaa: Math.max(0, y.irmaaSurchargeP50),
    extras: Math.max(0, y.medicareExtrasP50),
  }))
}

/** The steady market's ledger rows as part-years, through the last row read (the steady future's second death). The
 *  ledger's `medicare` is the bill with its surcharge, so the base is the bill less the surcharge. */
export function ledgerYears(rows: readonly LedgerYearRow[], last: number): readonly PartYear[] {
  return rows.slice(0, last + 1).map((r) => ({
    t: r.t,
    aca: Math.max(0, r.premiums.acaNet),
    medicare: Math.max(0, r.premiums.medicare - r.premiums.irmaaSurcharge),
    irmaa: Math.max(0, r.premiums.irmaaSurcharge),
    extras: Math.max(0, r.premiums.medicareExtras),
  }))
}

/** The axis a stretch's sentence names: its title, and what to add to an age to reach its number. */
export interface CliffAxis {
  readonly title: string
  readonly offset: number
}

/**
 * The marketplace cliff's stretches: over the quotable years where at least half the futures buy marketplace cover,
 * the count of 10 (`Math.round(overCliffFraction × 10)`, the sheet's own rule), nothing under 1; consecutive years with
 * the same count join one stretch. A year where fewer than half buy cover breaks a stretch and prints nothing. `years`
 * is the charted years (the page passes {@link chartableYears}), so a bracket never stands over an undrawn year. The
 * stretch keeps its ages (the chart maps them); its sentence names the axis's numbers with the axis's title.
 */
export function cliffRuns(readout: HealthReadout, firstAge: number, axis: CliffAxis, years: readonly HealthReadoutYear[] = quotableYears(readout)): readonly CliffRun[] {
  const out: CliffRun[] = []
  let open: { from: number; to: number; ofTen: number; k: number } | null = null
  const close = () => {
    if (open === null) return
    out.push({
      fromAge: open.from,
      toAge: open.to,
      label: slots.healthCliffLabel(open.ofTen),
      point: slots.healthCliffPoint(open.from + axis.offset, open.to + axis.offset, axis.title, open.ofTen),
    })
    open = null
  }
  for (const y of years) {
    const age = firstAge + y.yearsFromNow - 1
    const ofTen = y.acaPricedFraction >= 0.5 ? Math.round(y.overCliffFraction * 10) : 0
    if (ofTen < 1) {
      close()
      continue
    }
    if (open !== null && open.ofTen === ofTen && open.k === y.yearsFromNow - 1) {
      open.to = age
      open.k = y.yearsFromNow
      continue
    }
    close()
    open = { from: age, to: age, ofTen, k: y.yearsFromNow }
  }
  close()
  return out
}

/** The median of each future's own lifetime health premiums (net marketplace + Medicare, summed per future first), and
 *  each part's own median. Undefined where the run carried no tax-aware surfaces. The total is Analysis' own statistic
 *  (`lifetimeHealthMedianReal`, the subsidy-rules line's plan side), so the two pages cannot split. */
export function lifetimeMedians(ta: LifetimeHealth | undefined): { readonly total: number; readonly aca: number; readonly medicare: number } | undefined {
  if (ta === undefined || ta.lifetimeNetPremiumReal.length === 0) return undefined
  const total = lifetimeHealthMedianReal(ta)
  const aca = medianOf(ta.lifetimeNetPremiumReal)
  const medicare = medianOf(ta.lifetimeMedicareCostReal)
  return total === undefined || aca === undefined || medicare === undefined ? undefined : { total, aca, medicare }
}

const capitalize = (s: string): string => (s === '' ? s : s[0]!.toUpperCase() + s.slice(1))

function partCharts(
  years: readonly PartYear[],
  first: { readonly age: number; readonly start: number },
  titles: Readonly<Record<HealthPart, string>>,
  axisTitle: string,
  steady: boolean,
  cliff: readonly CliffRun[],
  cliffKey?: string,
): HealthPartChart[] {
  return HEALTH_PARTS.map((id) => ({
    id,
    title: titles[id],
    legend: steady ? copy.healthLegendSteady : copy.healthLegendMiddle,
    bars: years.map((y) => {
      const age = first.age + y.t
      const year = first.start + y.t
      // The sentence a bar's hover and screen reader read alone, so it carries the legend's qualifier itself.
      return { age, year, value: y[id], point: slots.healthYearPoint(axisTitle, age, year, titles[id], formatDeltaDollar(y[id]), steady) }
    }),
    cliff: id === 'aca' ? cliff : [],
    ...(id === 'aca' && cliff.length > 0 && cliffKey !== undefined ? { cliffKey } : {}),
  }))
}

// ── The page ────────────────────────────────────────────────────────────────────────────────────────────────────

/** A committed answer, as the page needs it (the store's `ModelAnswer` figured arms). */
export type HealthAnswer =
  | {
      readonly kind: 'headline'
      readonly draft: ScenarioDraft
      readonly readout: HealthReadout | undefined
      readonly taxAware: TaxAwareDistribution | undefined
      /** Each future's depletion year (`Distribution.depletionYears`): which futures' premiums each readout year holds. */
      readonly depletionYears: readonly DepletionYear[]
    }
  | {
      readonly kind: 'date'
      readonly draft: ScenarioDraft
      /** The readings at the answer's date or typed stop (`DateSearchOutcome.atDate`); undefined with neither. REQUIRED, so a host that
       *  forgot it cannot compile and show the steady market alone. */
      readonly atDate: DateReadings | undefined
      /** The answer is read at a stop they typed, so its year is never called their date. */
      readonly typed: boolean
      /** The first answer after Complete or an edit: the final one can still move its date (`ModelAnswer`'s tier). */
      readonly provisional: boolean
    }

/** The style's lane's steady rows (the headline plan's KTD6), where the answer reads the household's style while someone
 *  works: the lane's own facts on them, and what the page's stop line says beside them. */
export interface HealthLaneRows {
  readonly kind: 'lane'
  readonly rows: readonly LedgerYearRow[]
  readonly meta: RuleLaneMeta
  readonly updating: boolean
  /** The style's name. */
  readonly rule: string
  /** What the style costs, in the full voice, where S1 asks (the composer's `workingPrice`); null where none is owed. */
  readonly price: string | null
}

export interface HealthCareInput {
  readonly answer: HealthAnswer
  /** The plan's steady-market rows (the working route's figures): the table's, or the style's lane. */
  readonly steady: RunRows | HealthLaneRows
  /** Today, as an epoch-day (the dated rules line's overdue check; this module reads no clock). */
  readonly todayEpochDay: number
  /** Calendar years since the plan was built (the Medicare card's distances count from today). */
  readonly sincePlanBuilt: number
  /** The store is figuring the answer again (`snapshot.refiguring`): the committed answer's charts stay, veiled. */
  readonly refiguring: boolean
  /** The Display drawer's time axis (`displaySettings.ts`): the charts' x axis on the first person's age or the year. */
  readonly timeAxis: TimeAxis
  /** The yield's source lines for the answer's draft (`yieldEstimateFlags`, the yearly yield build's KTD11; the estimate's
   *  or the saved forms'): drawn on the marketplace fact and the Medicare step card. REQUIRED (an empty list where none applies), so a host that forgot it
   *  cannot compile and read calm. */
  readonly estimate: readonly YieldEstimateFlag[]
  /** The run without the plan's marketplace-year conversions, where the conversion tile needs it (`conversionCounterRequest`;
   *  the Tier 0 26¢ entry's 2026-12-03 bullets): `none` where none is owed. REQUIRED, so a host that forgot it cannot compile
   *  (the composer would fail closed to words, never to the marginal figure, but the block would never show). */
  readonly conversionCounter: ConversionCounter
  /** R23's line (gap 9's U9), where the plan holds a spending style: the lifetime cost and every chart read the run with
   *  spending as entered. Null or absent with none; the footnotes' last line. Never beside the style's lane, whose figures
   *  read the style (S13). */
  readonly ruleClause?: string | null
}

/** The page's x axis: its title (whose age, or "Year") and what to add to an age to reach its number. */
function healthAxis(timeAxis: TimeAxis, ageTitle: string, startYear: number, startAge: number): CliffAxis {
  return { title: timeAxis === 'years' ? copy.chartAxisYear : ageTitle, offset: offsetFromAge(timeAxis, { startYear, startAge }) }
}

/** Long-term care's line: nobody has a cost, both do, or one does and the other is named as having none. */
function careHealthNote(draft: ScenarioDraft): string {
  if (draft.forOne !== undefined) return hasCareCost(draft.longTermCareByPerson?.[0]) ? copy.careHealthNoteEntered : copy.careHealthNoteBlank
  const has = ([0, 1] as const).map((i) => hasCareCost(draft.longTermCareByPerson?.[i]))
  if (!has[0] && !has[1]) return copy.careHealthNoteBlank
  if (has[0] && has[1]) return copy.careHealthNoteEntered
  const withCost = has[0] ? 0 : 1
  // `.mid`: the name as it reads inside a sentence ("you", never the heading's "You").
  return slots.careHealthNotePartial(tablePerson(draft, withCost, 0, 0).mid, tablePerson(draft, withCost === 0 ? 1 : 0, 0, 0).mid)
}

/** The lines every figured route carries after the part groups. */
function pageFootnotes(draft: ScenarioDraft): string[] {
  const priced = pricedStateForRun(draft)
  // A household with no marketplace years (everyone 65 or older, or everyone under 65 on another plan) gets no line that
  // speaks of the discount. One under 65 still has a plan's copays and deductibles, so that fact stays for them.
  const marketplace = marketplaceDiscountApplies(draft)
  const one = draft.forOne !== undefined
  const newerIncome = draft.people[0].workStatus === 'working' ? copy.healthNewerIncomeOneWorking : copy.healthNewerIncomeOne
  const omissionsOne = marketplace ? copy.healthOmissionsMarketplaceOne : nobodyOnMarketplace(draft) ? copy.healthOmissionsOtherCoverOne : copy.healthOmissionsMedicareOne
  return [
    // The affirmation and its residual ship together (the affirmation alone would claim all of Medicare is priced). The
    // residual carries the page's one state clause and the extras' held-flat sentence.
    one ? copy.verdictMedicarePricedOne : copy.verdictMedicarePriced,
    composeVerdictMedicareResidual(priced, false, spendsFromFirstStop(draft)),
    // No typical-figure note here: each person's line under the Medicare card says it ({@link extrasBlock}).
    // Under the bigger discount no line ends the discount, so its survivor note names the smaller discount instead.
    // On a plan for the one left the run is one person's from its first year, so there is no later step to one to warn of.
    ...(one ? [] : [marketplace ? (draft.enhancedSubsidies === true ? copy.healthSurvivorNoteEnhanced : copy.controlHealthSurvivorNote) : copy.healthSurvivorNoteMedicare]),
    // The residual above names state income tax already (priced or not), so the omissions list drops its state item
    // here: one state clause per page.
    one ? `${omissionsOne} ${newerIncome}` : marketplace ? composeControlHealthOmissionsNote(true) : nobodyOnMarketplace(draft) ? copy.healthOmissionsNoteOtherCover : copy.healthOmissionsNoteMedicare,
    // Build 1: long-term care is on no chart here, so the page says whether the plan counts one (the list above read as
    // complete without it; the register's *Long-term care is neither modeled nor listed as left out*).
    careHealthNote(draft),
    ...(draft.enteredAccounts.some((a) => a.kind === 'hsa') ? [copy.controlHealthHsaNote] : []),
  ]
}

/** The extras block (F5's door home): its lead and each person's line, or nothing where no extras are priced. */
function extrasBlock(draft: ScenarioDraft): string[] {
  const lines = composeMedicareExtrasLines(medicareExtrasDisclosureView(draft))
  return lines === null ? [] : [draft.forOne !== undefined ? copy.healthExtrasLeadOne : copy.medicareExtrasSheetLead, ...lines]
}

export function healthCareView(input: HealthCareInput): HealthCareView {
  const { answer } = input
  const draft = answer.draft
  // A plan that fills to the marketplace limit (gap 6's KTD13): the years from the plan's own steady rows (KTD11's one
  // helper), only while they are this answer's (rows still updating belong to the answer before it).
  const steady = input.steady
  // Read on the all-retired route alone, where the rows are the table's.
  const committed = steady.kind === 'ready' && !steady.updating ? committedPlanRows(draft.rothConversion, steady.rows, steady.meta) : null
  const status = withYieldEstimate(
    composeHealthSheet(
      answer.kind === 'headline' ? answer.readout : undefined,
      draft,
      input.todayEpochDay,
      pricedStateForRun(draft),
      input.sincePlanBuilt,
      input.conversionCounter,
      answer.kind === 'headline' ? marketplaceLineFillFor(draft, committed) : undefined,
      answer.kind === 'headline' ? otherCoverFor(draft) : undefined,
    ),
    input.estimate,
  )
  const acaLines = marketplaceDiscountApplies(draft) ? [status.statusLine] : []

  if (answer.kind === 'headline') {
    return futuresView(input, { route: 'retired', readout: answer.readout, lifetime: answer.taxAware, depletionYears: answer.depletionYears }, status.facts, acaLines)
  }
  // A date on the full budget, with no style held: that date's own futures. The readings' health never watches the
  // essentials' pass or a style's (`DateReadings.health`), so those two keep the steady market's page.
  const at = answer.atDate
  if (at?.health !== undefined && draft.spendingStyle === undefined) {
    return futuresView(input, { route: 'date', readout: at.health.readout, lifetime: at.health, depletionYears: at.depletionYears, stop: draftStopTimes(draft, at.offsetYears), typed: answer.typed, provisional: answer.provisional }, [], acaLines)
  }

  // The working route: the steady market's own rows, the table's or the style's lane.
  const rows = input.steady
  if (rows.kind === 'withheld') return { kind: 'words', words: rows.words }
  if (rows.kind === 'error') return { kind: 'words', words: copy.healthRowsError }
  if (rows.kind === 'loading') return { kind: 'words', words: copy.healthRowsWaiting }
  if (rows.kind === 'lane') return workingView(rows.rows, rows.meta, rows.updating, draft, acaLines, input.timeAxis, null, { rule: rows.rule, price: rows.price })
  return workingView(rows.rows, rows.meta, rows.updating, draft, acaLines, input.timeAxis, input.ruleClause ?? null, null)
}

/** One run's health figures across its futures: a retired answer's own run, or a date's at its stop year. */
type FuturesHealth = {
  readonly readout: HealthReadout | undefined
  readonly lifetime: LifetimeHealth | undefined
  readonly depletionYears: readonly DepletionYear[]
} & ({ readonly route: 'retired' } | { readonly route: 'date'; readonly stop: StopTimes; readonly typed: boolean; readonly provisional: boolean })

/** The first calendar year B9 charges a person's cover before Medicare in, the marketplace's or another plan's, or undefined where
 *  their price is $0 or not in: the plan's first with nobody working, or with cover of their own while the other works; else the
 *  year the last plan at work ends, which a later job without cover for both ends at the first stop
 *  (`healthcareStreams.ts`' window). `at`: when work stops in the run. */
function coverFrom(draft: ScenarioDraft, person: number, at: StopTimes | undefined): number | undefined {
  const marketplace = needsMarketplacePrice(coverKindOf(draft.health, person)) ? (marketplaceFigures(draft).enrolled ?? 0) : 0
  if (!healthcarePriced(draft) || !(marketplace > 0 || (otherCoverPrice(draft, person) ?? 0) > 0)) return undefined
  if (at === undefined || ownCoverPerson(draft) === person) return draft.startCalendarYear
  return laterStopFor(draft)?.coversBoth === false ? at.year : workEndsIn(at)
}

/** Whose first year the run splits at their 65th birthday, off the params that run is built from. `at`: when work stops in it. */
const splitsFirstYearAt = (draft: ScenarioDraft, at: StopTimes | undefined): readonly boolean[] | undefined =>
  buildControlPreviewParams(draft, at === undefined ? undefined : at.year - draft.startCalendarYear)?.overlay?.medicareMidFirstYear

const withMonth = (people: ScenarioDraft['people'], person: number): ScenarioDraft['people'] =>
  people.map((p: ScenarioDraft['people'][0], i: number) => (i === person ? { ...p, birthMonth: 12 } : p)) as unknown as ScenarioDraft['people']

/** The year each of them turns 65, under the Medicare part. A birth month splits it: each one's months, then once that the bars
 *  hold part of a year. A blank one keeps it whole, and says so where bought cover would have filled its first months. */
function turning65Block(
  draft: ScenarioDraft,
  people: readonly TablePerson[],
  years: readonly { readonly t: number; readonly covers: readonly PremiumCover[] }[],
  at: StopTimes | undefined,
): string[] {
  const from = people.map((_, i) => coverFrom(draft, i, at))
  const each = years.flatMap((y) => people.map((person, i) => ({ person, i, t: y.t, cover: y.covers[i] ?? 'none', year: draft.startCalendarYear + y.t })))
  // Would a birth month alone split the plan's first year, at this run's own stop? Any month after January answers alike.
  const monthSplits = people.map((p, i) => p.currentAge === 65 && p.birthMonth === undefined && splitsFirstYearAt({ ...draft, people: withMonth(draft.people, i) }, at)?.[i] === true)
  const split = each.flatMap((e) => turning65Line(e.person, e.t, e.cover, e.year) ?? [])
  const blank = turning65BlankLine(each.filter((e) => turning65Blank(e.person, e.t, e.cover, e.t === 0 ? monthSplits[e.i] === true : from[e.i] !== undefined && e.year >= from[e.i]!)))
  return [
    ...each.flatMap((e) => firstYear65Line(e.person, e.t, e.cover, e.year, monthSplits[e.i] === true) ?? []),
    ...split,
    ...(split.length > 0 ? [copy.healthTurning65Bars] : []),
    ...(blank !== null ? [blank] : []),
  ]
}

/** The page off the many futures, on both routes that have them. */
function futuresView(input: HealthCareInput, futures: FuturesHealth, facts: readonly HealthFact[], acaLines: readonly string[]): HealthCareView {
  const draft = input.answer.draft
  const readout = futures.readout
  if (readout === undefined || quotableYears(readout).length === 0) return { kind: 'words', words: copy.healthNone }
  // Only the years most futures can still pay for: past them the readout's medians run over few futures, then none ($0).
  const charted = chartableYears(readout, futures.depletionYears)
  if (charted.length === 0) return { kind: 'words', words: copy.healthRunsOutWords }
  const years = readoutYears(charted)
  const firstPerson = tablePerson(draft, 0, draft.people[0]?.currentAge ?? 0, draft.people[0]?.currentAge ?? 0)
  const firstAge = firstPerson.currentAge
  // Whose age: a bar's sentence names it on either axis (with its year), as does the line where the charts stop.
  const axisTitle = slots.claimsAgeAxis(capitalize(firstPerson.possessive))
  const axis = healthAxis(input.timeAxis, axisTitle, draft.startCalendarYear, firstAge)
  const cliff = cliffRuns(readout, firstAge, axis, charted)
  // The caption names each stretch on the page's own axis: the first person's age, or the calendar year.
  const cliffKey =
    cliff.length > 0
      ? slots.healthCliffCaption(
          input.timeAxis === 'years' ? copy.chartAxisYear.toLowerCase() : axisTitle,
          cliff.map((c) => ({ from: c.fromAge + axis.offset, to: c.toAge + axis.offset, label: c.label })),
        )
      : undefined
  const titles = partTitlesOf(draft)
  const other = hasOtherCover(draft)
  const parts = partCharts(years, { age: firstAge, start: draft.startCalendarYear }, titles, axisTitle, false, cliff, cliffKey)
  const lattice = niceLattice(Math.max(1, ...parts.flatMap((p) => p.bars.map((b) => b.value))))
  const life = lifetimeMedians(futures.lifetime)
  // The hero and its two parts on one grain (the U6 card's M19).
  const lifeFig = life === undefined ? formatDeltaDollar : deltaDollarBlock(life.total, life.aca, life.medicare)
  // Each future's lifetime sums accrue only the years it could pay for (`taxOverlay.ts`), so where any future runs out
  // they stop there: said under the figures (the rosy direction, the steady market's `healthRanOut` twin).
  const ranOut = futures.depletionYears.some(isDepleted) ? [copy.healthLifetimeStopsAtRunOut] : []
  // The funded cut dropped years the living-only gate would chart: say where and why the charts stop (a shorter axis
  // alone reads as premiums stopping, or the plan ending, there).
  const quotable = quotableYears(readout)
  const firstCut = charted.length < quotable.length ? quotable[charted.length] : undefined
  const chartsStop = firstCut !== undefined ? [slots.healthChartsStop(axisTitle, firstAge + firstCut.yearsFromNow - 1)] : []
  // Where the Part B bars halve because most futures have lost one of the two, say so under them (row k: sim-year k − 1).
  const oneLeft = medicareOneLeftYear(charted)
  const oneLeftLine =
    oneLeft === undefined ? [] : [slots.healthMedicareOneLeft(axisTitle, firstAge + oneLeft.yearsFromNow - 1, draft.startCalendarYear + oneLeft.yearsFromNow - 1)]
  const splits = splitsFirstYearAt(draft, futures.route === 'date' ? futures.stop : undefined)
  const persons = draft.people.map((p, i) => tablePerson(draft, i, p.currentAge ?? 0, p.currentAge ?? 0, splits?.[i] === true))
  const turning65 = turning65Block(
    draft,
    persons,
    years.map((y) => ({ t: y.t, covers: (readout.byPerson ?? []).map((p) => { const own = p.years[y.t]; return own === undefined ? 'none' : coverOf(own) }) })),
    futures.route === 'date' ? futures.stop : undefined,
  )
  const factsOf = (...ids: HealthFact['id'][]) => facts.filter((f) => ids.includes(f.id))
  const groups: readonly HealthNoteGroup[] = [
    { id: 'aca', title: titles.aca, facts: factsOf('coverage', 'discount', 'conversion', 'mixed'), lines: [...(cliff.length > 0 ? [other ? copy.healthCliffKeyOtherCover : copy.healthCliffKey] : []), ...acaLines] },
    // The extras rows sit directly under the Medicare premium card (Briggsy's ruling, 2026-10-16: the card's carve-out
    // points at "the lines below").
    // The one-left line after them, so the card's "the lines below" still lands on the extras.
    { id: 'medicare', title: titles.medicare, facts: factsOf('medicare'), lines: [...extrasBlock(draft), ...turning65, ...oneLeftLine] },
    { id: 'irmaa', title: titles.irmaa, facts: factsOf('step'), lines: [copy.healthIrmaaStopgap] },
  ]
  const notes = groups.filter((g) => g.facts.length > 0 || g.lines.length > 0)
  // When work stops, and whose premiums these charts leave out: in the first year someone living has no premium, so cover
  // through work holds them (both, or one: the other can be on Medicare, or have cover of their own). Read person by person;
  // a readout with no person's figures asks the household's, which can't see one of two on the marketplace.
  const first = charted[0]!
  const firstByPerson = readout.byPerson?.map((p) => p.years.find((y) => y.yearsFromNow === first.yearsFromNow))
  const worksAtFirst = futures.route === 'date' && (futures.stop.last?.year ?? futures.stop.year) > draft.startCalendarYear + first.yearsFromNow - 1
  const coveredAtFirst =
    worksAtFirst && firstByPerson !== undefined
      ? firstByPerson.some((y) => y !== undefined && y.livingFraction >= COHORT_FADE.full && coverOf(y) === 'none')
      : worksAtFirst && first.acaPricedFraction < 0.5 && first.medicareEnrolledP50 < draft.people.length
  const stop = futures.route === 'date' ? [futures.typed ? slots.healthStopsTyped(futures.stop, null) : slots.healthStopsIn(futures.stop), ...(coveredAtFirst ? [spendsFromFirstStop(draft) ? copy.healthCoverThroughWorkFirst : copy.healthCoverThroughWork] : [])] : []
  // A provisional date reads as settled without a word (Snapshot and Analysis tag theirs), and the final one can move it.
  const provisional = futures.route === 'date' && futures.provisional && !input.refiguring
  // "Each of you" is the same premiums by person: with one person the Cost tab is all of it.
  const people = draft.forOne !== undefined ? undefined : peopleFromReadout(
    readout.byPerson,
    {
      people: persons,
      startCalendarYear: draft.startCalendarYear,
      calendarAxis: input.timeAxis === 'years',
      ...(futures.route === 'date' ? { workEnds: workEndsIn(futures.stop), spendsFromFirst: spendsFromFirstStop(draft) } : {}),
    },
    ranOut.length > 0,
  )
  return {
    kind: 'charts',
    route: futures.route,
    ...(other ? { intro: copy.healthIntroOtherCover } : {}),
    title: draft.forOne !== undefined ? copy.healthChartTitleOne : copy.healthChartTitle,
    description: copy.healthDescription,
    axisTitle: axis.title,
    axisOffset: axis.offset,
    parts,
    ages: { first: firstAge + years[0]!.t, last: firstAge + years.at(-1)!.t },
    lattice,
    axisDollar: mmAxisFormatterFor(lattice.ceiling),
    hero: life === undefined ? '' : slots.healthFigure(lifeFig(life.total)),
    heroLine: life === undefined ? '' : draft.forOne !== undefined ? copy.healthHeroLineOne : copy.healthHeroLine,
    metricLines:
      life === undefined
        ? chartsStop
        : [slots.healthLifetimeAca(lifeFig(life.aca), other), slots.healthLifetimeMedicare(lifeFig(life.medicare)), copy.healthLifetimeEachOwn, ...ranOut, ...chartsStop],
    notes,
    ...(people !== undefined ? { people } : {}),
    footnotes: [...stop, ...pageFootnotes(draft), ...(input.ruleClause != null ? [input.ruleClause] : [])],
    // While the store figures the answer again the committed charts stay, veiled and saying so.
    updating: input.refiguring || provisional,
    updatingLabel: provisional ? copy.answerProvisionalTag : copy.answerRefiguringCaption,
  }
}

/** The year from which nobody works: the last stop. */
const workEndsIn = (at: StopTimes): number => at.last?.year ?? at.year

/** Why this answer reads the steady market alone, where the spread across the futures would show: a style held first (with
 *  one, neither a date nor the full budget brings the spread), then no date, then a date on the essentials alone. */
function steadyAloneLine(draft: ScenarioDraft, meta: TableMeta): string {
  if (draft.spendingStyle !== undefined) return copy.healthSteadyAloneStyle
  if (meta.route === 'no-date') return copy.healthSteadyAloneNoDate
  return meta.track === 'floor' ? copy.healthSteadyAloneEssentials : copy.healthSteadyAlone
}

/** The working view's stop line: off the table's rows, where its year is the answer's (`healthStopsIn`) or with no date the
 *  window's last; off the style's lane (`style`), your date with your style or with none the window's last year, then the
 *  price where one is owed, in the one footnote. */
function stopLineOf(meta: TableMeta, style: { readonly rule: string; readonly price: string | null } | null): string[] {
  const at = stopTimesOf(meta)
  if (at === undefined) return []
  const noDate = meta.route === 'no-date'
  if (meta.route === 'typed') {
    const line = slots.healthStopsTyped(at, style?.rule ?? null)
    return [style === null || style.price === null ? line : `${line} ${style.price}`]
  }
  if (style === null) return [noDate ? slots.healthNoDate(at) : slots.healthStopsIn(at)]
  const line = noDate ? slots.healthNoDateStyle(at, style.rule) : slots.healthStopsStyle(at, style.rule)
  return [style.price === null ? line : `${line} ${style.price}`]
}

function workingView(
  rows: readonly LedgerYearRow[],
  meta: TableMeta,
  updating: boolean,
  draft: ScenarioDraft,
  acaLines: readonly string[],
  timeAxis: TimeAxis,
  ruleClause: string | null,
  /** The style's lane's stop words: its name and its price; null on the table's rows. */
  style: { readonly rule: string; readonly price: string | null } | null,
): HealthCareView {
  const last = lastIndexOf(meta, rows)
  const years = ledgerYears(rows, last)
  if (years.length === 0) return { kind: 'words', words: copy.healthNone }
  const first = meta.people[0]!
  const axisTitle = slots.claimsAgeAxis(capitalize(first.possessive))
  const axis = healthAxis(timeAxis, axisTitle, meta.startCalendarYear, first.currentAge)
  const titles = partTitlesOf(draft)
  const other = hasOtherCover(draft)
  const parts = partCharts(years, { age: first.currentAge, start: meta.startCalendarYear }, titles, axisTitle, true, [])
  const lattice = niceLattice(Math.max(1, ...parts.flatMap((p) => p.bars.map((b) => b.value))))
  // One path: its parts add up to its total exactly.
  const sum = (f: (y: PartYear) => number) => years.reduce((a, y) => a + f(y), 0)
  const aca = sum((y) => y.aca)
  const medicare = sum((y) => y.medicare + y.irmaa + y.extras)
  // The hero and its two parts on one grain (the U6 card's M19), so the parts the line above promises add up do, as printed.
  const lifeFig = deltaDollarBlock(aca + medicare, aca, medicare)
  const end = rows[rows.length - 1]
  // The year the money runs out is the run's last row: the premiums after it are not in these rows.
  const ranOut = end !== undefined && end.ranOut ? [slots.healthRanOut(meta.startCalendarYear + end.t) + stillHeld(end)] : []
  const stop = stopLineOf(meta, style)
  const at = stopTimesOf(meta)
  // A floor-keyed band (`tableRun.ts` runs the steady rows on the essentials-only pass): less spending after the stop,
  // less income, a bigger discount and a smaller surcharge, so these premiums read lower than the full budget's. Said
  // in the hero and in a note (Snapshot's `snapshotStatFloorTrack`, Cash Flows' `workbenchFloorTrack`, for these rows).
  const floor = meta.track === 'floor'
  const one = draft.forOne !== undefined
  const turning65 = turning65Block(
    draft,
    meta.people,
    rows.slice(0, last + 1).map((r) => ({ t: r.t, covers: r.premiumsByPerson.map((p) => p.cover) })),
    at,
  )
  const notes: HealthNoteGroup[] = [
    { id: 'aca' as const, title: titles.aca, facts: [], lines: [...acaLines] },
    { id: 'medicare' as const, title: titles.medicare, facts: [], lines: [...extrasBlock(draft), ...turning65] },
  ].filter((g) => g.lines.length > 0)
  return {
    kind: 'charts',
    route: 'working',
    ...(other ? { intro: copy.healthIntroOtherCover } : {}),
    title: slots.healthInSteady(one ? copy.healthChartTitleOne : copy.healthChartTitle),
    description: copy.healthDescriptionSteady,
    axisTitle: axis.title,
    axisOffset: axis.offset,
    parts,
    ages: { first: first.currentAge + years[0]!.t, last: first.currentAge + years.at(-1)!.t },
    lattice,
    axisDollar: mmAxisFormatterFor(lattice.ceiling),
    hero: slots.healthFigure(lifeFig(aca + medicare)),
    heroLine: floor
      ? one ? copy.healthHeroLineSteadyEssentialsOne : copy.healthHeroLineSteadyEssentials
      : one ? copy.healthHeroLineSteadyOne : copy.healthHeroLineSteady,
    metricLines: [slots.healthLifetimeAca(lifeFig(aca), other), slots.healthLifetimeMedicare(lifeFig(medicare))],
    notes,
    ...(one ? {} : { people: peopleFromRows(rows.slice(0, last + 1), { people: meta.people, startCalendarYear: meta.startCalendarYear, calendarAxis: timeAxis === 'years', ...(at !== undefined ? { workEnds: workEndsIn(at), spendsFromFirst: meta.spendingFrom !== undefined } : {}) }, floor) }),
    footnotes: [steadyAloneLine(draft, meta), ...ranOut, lifespansLine(meta.people, false), ...stop, ...(floor ? [answerOnEssentials(meta) ? copy.healthFloorTrack : copy.healthFloorTrackAlone] : []), ...pageFootnotes(draft), ...(ruleClause !== null ? [ruleClause] : [])],
    updating,
    updatingLabel: copy.healthRowsWaiting,
  }
}

// ── Action Items: B9's health inputs ────────────────────────────────────────────────────────────────────────────

export interface HealthTrayFact {
  readonly id: string
  readonly title: string
  /** The rows' words: who (where a person's), what, and the value, as the Profile page prints them. */
  readonly rows: readonly { readonly heading?: string; readonly label: string; readonly value: string; readonly words?: true }[]
  /** The fact's one door (its Profile drawer, opened over this page), or null on a read-only tab (no door opens there). */
  readonly door: DrawerTarget | null
}

export interface HealthTrayView {
  /** The subsidy rules what-if: the plan's rules and the lever it opens; absent where no marketplace year is priced. */
  readonly aca?: { readonly label: string; readonly value: string; readonly help: string; readonly lever: WhatIfLeverKind }
  readonly facts: readonly HealthTrayFact[]
  readonly factsNote: string
}

/** The health facts the tray shows, by their Profile cards (Act 6 · RC13b: Goals' Health care before Medicare, the medical
 *  question inside Expenses' Retirement expenses, Goals' Medicare), in the walk's order, each as its card prints it. */
const TRAY_FACTS = ['health', 'medical', 'medicare'] as const
const MEDICAL_ROWS: readonly string[] = [copy.profileRowMedicalInside, copy.profileRowMedicalOnTop]

/**
 * The Action Items tray, mapped to B9's health inputs (plan RC10): the marketplace subsidy rules are a what-if (the
 * `aca-subsidy` lever, tried on Analysis, where the tray's Apply writes it); the rest are plan facts, shown with their
 * values exactly as the Profile page prints them (`composeFacts`), each opening its own drawer and saying in words that a
 * change there changes the plan. A read-only tab opens no drawer.
 */
export function healthTrayView(cards: readonly CardView[], aca: { readonly planEnhanced: boolean } | undefined, readOnly: boolean): HealthTrayView {
  const facts = TRAY_FACTS.flatMap((id): HealthTrayFact[] => {
    if (id === 'medical') {
      const rows = cards.find((x) => x.id === 'living')?.rows.filter((r) => MEDICAL_ROWS.includes(r.label)) ?? []
      return rows.length === 0 ? [] : [{ id, title: copy.profileMedicalName, rows, door: readOnly ? null : { kind: 'living', section: 'medical' } }]
    }
    const c = cards.find((x) => x.id === id)
    if (c === undefined) return []
    return [{ id, title: c.name, rows: c.rows, door: readOnly ? null : c.target }]
  })
  return {
    // The plan's rules, and what they mean (the old sheet's help line for the rules in force).
    ...(aca !== undefined
      ? {
          aca: {
            label: copy.workbenchRailAcaTitle,
            value: aca.planEnhanced ? copy.leverHealthRegimeEnhanced : copy.leverHealthRegimeReverted,
            help: aca.planEnhanced ? copy.leverHealthRegimeEnhancedHelp : copy.leverHealthRegimeRevertedHelp,
            lever: 'aca-subsidy' as const,
          },
        }
      : {}),
    facts,
    factsNote: readOnly ? copy.healthTrayReadOnly : copy.healthTrayFactsNote,
  }
}
