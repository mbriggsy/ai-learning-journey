/**
 * src/ui/screens/retirement/stressView.ts: Retirement → Stress Test's views (plan docs/plans/6-rightcapital-ui-plan.md,
 * RC11; ref 2.13; the engine-stresses plan's U1, docs/plans/features/engine-stresses-build-spec.md). PURE: the committed
 * answer, the plan's own reading, the stress offers, the settings and each bar's run in; the page's and the tray's views
 * out. Every word through `copy.ts`.
 *
 * THE COUNTS: every bar's count is the ring's one composer (`ringFace`): "X of 10" below the ceiling, "better than 9 in
 * 10" at it, never a percent and never "10 of 10"; the bar stands to the ring's arc (0 to 9, the ceiling's full less one).
 * BASELINE IS THE PLAN AS ENTERED (`planReadingFor`, no run), the plan every stress is run on. Where the plan holds a
 * spending style its count is not the plan's own with that style, so Baseline's line, its spoken point and every line that
 * speaks of its count name what it leaves out ("without Guardrails", or "the essentials alone" where that is the
 * spending it reads: `BaselinePlan`).
 *
 * READ WITH THE STYLE (`StressViewInput.styled`; 2026-12-28): where your plan's answer reads its style, so does every bar,
 * Your plan's included, at the year that answer gives, and the page prints a table straight under the chart, always open: each
 * bar's count with the style, without it, and what the style takes off spending there. A count with a style never stands
 * without its cost.
 *
 * On the working route every bar reads the same stop year, the plan's base offset (the
 * runner's core), and the page says which year in the ring's own caption words (the window's last year, said as that,
 * where the answer found no date) and, where the plan's style puts the answer's own date elsewhere
 * (`TableMeta.enteredStop`), what that year is, and that no bar tests the other. While the answer is worked out again the
 * bars stay, under the re-figuring line.
 *
 * A WHAT-IF ON THE PAGE (`StressViewInput.whatIf`): its own run with no stress stands in Baseline's place, named "This
 * what-if", and every line that speaks of Baseline names the what-if. The words an ordinary page prints stay as they were.
 * Where its own copy holds a style and that run was read with it ({@link styledWhatIf}), the page is the styled one, off the
 * what-if's own counts, cuts and spending. It stops in the year it sets, or else in your plan's headline year.
 *
 * WHAT A BAR SHOWS: its count where its run landed (held under "Loading…" while a newer run is in flight); no column while
 * it has none yet; and a stress that failed, was refused by the engine (indeterminate, R11: never a count and never "not
 * yet") or could not run on the plan's futures prints no count and says why in the notes by name, never a count from
 * another bar and never a promise that Refresh helps (every such failure repeats: the engine is pure). A stress with
 * nothing to act on in this plan draws no bar: the notes name every such stress in one line, and the tray says why for
 * each (U9: eleven bars and their notes hold one frame at his window). A plan reading with no number draws no chart at
 * all (there is nothing to stress against).
 *
 * WHAT THE COUNTS CAN'T SAY (the plan's R9; insight 174: a 10-step count often has nothing to show), once every bar has
 * landed: one line names every bar that prints Baseline's count (never a bar with no number), or, where Baseline already
 * prints "0 of 10", says no stress can read lower. Where the bars it names differ under their shared count and no single
 * stress reads below Baseline, it names them from the one whose own run lowers the odds most, and says so with "roughly"
 * (`oddsOf`, `countNotes`: the reader picks
 * a few to run together from this line, and seven bars at "9 of 10" gave nothing to pick by). Each stress whose bar
 * lands above Baseline gets its own fixed sentence
 * (`STRESS_WORDS`' `above`, never a per-plan reason); and where Combined holds such a stress, one line says so. Where
 * Combined reads below Baseline one note says how likely "all at once" is and where a few can be run together (the tray's
 * Edit), and where the bars ran with some stresses turned off there, one note says so: one few is not every few.
 */
import { budgetGoverns } from '@budget/budgetModel'
import { quantizeSurvival } from '@engine/confidence'
import { cutBenefit } from '@intake/benefitCut'
import { formatMoney, formatPercent } from '@intake/moneyFormat'
import {
  inflatedMean,
  isSizedStress,
  loweredMean,
  raisedOutOfPocket,
  raisedPremium,
  raisedTax,
  SIZED_STRESS_IDS,
  stockDropDollars,
  STRESS_IDS,
  STRESS_RANGES,
  taxFactor,
  taxStressUnreached,
  type SizedStressId,
  type StressBases,
  type StressId,
  type StressPlanFacts,
  type StressRefusal,
  type SwitchStressId,
} from '@intake/stress'
import type { SpendingStyleKind } from '@shared/model'
import type { ScenarioDraft } from '@store/memoryModel'
import type { StressChartBar, StressBarRole } from '@viz/charts/stressBarsOptions'
import { copy, slots, type BaselinePlan, type PriceBase } from '../../copy'
import { deltaDollarBlock } from '../../money'
import type { PageWords } from '../../missingFactDoors'
import { styleCost, type PriceFormPick } from '../../headlineWords'
import type { ReadWith } from '../../outcomeStates'
import { ringFace, type LastStopper } from '../../ringReading'
import { refusalWords } from '../../workbench/railChrome'
import type { StressSubject } from '../../workbench/stressRun'
import { enteredStopWords, type PlanEnteredStop } from '../../workbench/tableRun'
import type { HeadlineReading, RuledPair, StyledHalf, WhatIfReading } from '../../workbench/whatIfRun'
import { styleName as styleNameOf } from '../../spendingStyleName'
import type { StressBarId, StressBarRun, StressOffers, StressSettings } from '../../workbench/useStress'

/** Each bar's colour slot (`palette.ts`'s `RC_SERIES`): RightCapital's hue for it, never its only cue. The engine-stresses
 *  plan's U9 reserved the six engine bars' slots, each entered here by its own unit: market drop now 5 (red) and market
 *  drop at retirement 2 (orange), entered by U3; higher taxes 0 (blue, entered by U5: U9's reserved teal measured 0.063
 *  against red under deuteranopia, and every retired plan sets the two side by side), longer lives 7 (orchid, entered by
 *  U4), health premiums 11 (teal, 2026-12-24: the free slot that clears sky, deep indigo and sand), higher inflation 10 (sand, RightCapital's own, entered by U6), lower returns 9 (deep indigo, entered by U2). Every neighbour pair
 *  the page can draw is a row of `RC_PAIRS`: at the 0.10 floor, or, where a pair falls under it, on the name under each
 *  bar and its printed count (the neighbours a refusal or a stress still to come makes: the plan's U3 and U5). */
export const STRESS_COLOR: Readonly<Record<StressBarId | 'baseline', number>> = {
  baseline: 6,
  'drop-now': 5,
  'drop-at-retirement': 2,
  'higher-taxes': 0,
  'social-security': 3,
  'longer-life': 7,
  'higher-inflation': 10,
  'out-of-pocket': 12,
  'subsidy-rules': 4,
  'health-premiums': 11,
  'lower-returns': 9,
  combined: 8,
}

interface WordsOf {
  /** The bar's name under the chart, in the notes and in the Edit list. */
  readonly name: string
  /** The tray's sentence. */
  readonly tray: string
  /** R9's line where this stress's bar lands above Baseline, given the names of every bar above it for the same reason
   *  (stresses sharing a reason share one slot, so they share one line), or null where it can only lower a count on any
   *  plan (`src/intake/stress.ts`' docblock says which can rise). */
  readonly above: ((names: readonly string[], plan: BaselinePlan) => string) | null
}
/** A sized stress's size in words ("20% less"), under its bar and beside its slider. */
type SizedWords = WordsOf & { readonly size: (size: number) => string }
/** A switch's words under its bar ("current law") and beside its row ("Current law"). */
type SwitchWords = WordsOf & { readonly detail: string; readonly value: string }

/** Each stress's words (the plan's KTD8 table, its words half): a new id fails typecheck until it has its entry. */
export const STRESS_WORDS: { readonly [K in StressId]: K extends SizedStressId ? SizedWords : SwitchWords } = {
  'drop-now': { name: copy.stressDropNow, tray: copy.stressTrayDropNow, size: slots.stressPctDrop, above: slots.stressAboveSmallerSavings },
  'drop-at-retirement': { name: copy.stressDropAtRetirement, tray: copy.stressTrayDropAtRetirement, size: slots.stressPctDrop, above: slots.stressAboveSmallerSavings },
  'higher-taxes': { name: copy.stressHigherTaxes, tray: copy.stressTrayTaxes, size: slots.stressPctHigher, above: slots.stressAboveSmallerSavings },
  'social-security': { name: copy.stressSocialSecurity, tray: copy.stressTraySs, size: slots.stressPctLess, above: slots.stressAboveSocialSecurity },
  'longer-life': { name: copy.stressLongerLife, tray: copy.stressTrayLongerLife, size: slots.stressYearsLonger, above: slots.stressAboveCoupleYears },
  'higher-inflation': { name: copy.stressHigherInflation, tray: copy.stressTrayInflation, size: slots.stressPointsHigher, above: slots.stressAboveFixedDollars },
  'out-of-pocket': { name: copy.stressOutOfPocket, tray: copy.stressTrayOop, size: slots.stressPctHigher, above: null },
  'subsidy-rules': { name: copy.stressSubsidyRules, tray: copy.stressTrayAca, detail: copy.stressSubsidySub, value: copy.stressTrayAcaOn, above: null },
  'health-premiums': { name: copy.stressHealthPremiums, tray: copy.stressTrayPremiums, size: slots.stressPctHigher, above: slots.stressAbovePremiums },
  'lower-returns': { name: copy.stressLowerReturns, tray: copy.stressTrayReturns, size: slots.stressPointsLess, above: slots.stressAboveSmallerSavings },
}

/** A bar's name: its stress's, or Combined's. */
export const barName = (id: StressBarId): string => (id === 'combined' ? copy.stressCombined : STRESS_WORDS[id].name)

/** A bar's line under its name: its size in words ("20% less") from the settings that ran it, or its own words. */
export function barDetail(id: StressBarId, settings: StressSettings): string {
  if (id === 'combined') return copy.stressCombinedSub
  return isSizedStress(id) ? STRESS_WORDS[id].size(settings.size[id]) : STRESS_WORDS[id].detail
}

/** {@link offerWords} where the page stresses a what-if, for each refusal a what-if can bring about that your plan doesn't;
 *  null where your plan's own words are true of its what-ifs too. */
function whatIfOfferWords(refusal: StressRefusal, oneWorksOn: boolean): string | null {
  switch (refusal.kind) {
    case 'already-current-law':
      return copy.stressRefusedCurrentLawWhatIf
    case 'no-health-premiums':
      return slots.stressRefusedNoPremiums(true)
    case 'no-stocks':
      return slots.stressRefusedNoStocks(barName(refusal.id), true)
    case 'no-stocks-yet':
      return slots.stressRefusedNoStocksYet(barName(refusal.id), true)
    case 'no-stocks-at-stop':
      return slots.stressRefusedNoStocksAtStop(barName('drop-at-retirement'), true)
    case 'stops-this-year':
      return slots.stressRefusedStopsFirstYearWhatIf(barName('drop-at-retirement'), barName('drop-now'), oneWorksOn)
    default:
      return null
  }
}

/** Why a stress the plan does not offer draws no bar (a size outside its range never reaches here: the slider holds it).
 *  One case per refusal (a new one fails typecheck here until it has its words). `answersYear`: the year the page has work
 *  stopping is the one the plan's answer uses (false where its spending style puts the answer's elsewhere). */
export function offerWords(refusal: StressRefusal, answersYear = true): string {
  switch (refusal.kind) {
    case 'no-benefit':
      return copy.stressRefusedNoBenefit
    case 'no-out-of-pocket':
      return copy.stressRefusedNoOop
    case 'out-of-pocket-zero':
      return copy.stressRefusedZeroOop
    case 'no-marketplace-years':
      return copy.stressRefusedNoMarketplace
    case 'no-marketplace-cover':
      return copy.stressRefusedNoMarketplaceCover
    case 'already-current-law':
      return copy.stressRefusedCurrentLaw
    case 'no-health-premiums':
      return slots.stressRefusedNoPremiums()
    case 'no-stocks':
      return slots.stressRefusedNoStocks(barName(refusal.id))
    case 'no-stocks-yet':
      return slots.stressRefusedNoStocksYet(barName(refusal.id))
    case 'no-stocks-at-stop':
      return slots.stressRefusedNoStocksAtStop(barName('drop-at-retirement'))
    case 'no-work-years':
      return slots.stressRefusedNoWorkYears(barName('drop-at-retirement'), barName('drop-now'))
    case 'stops-this-year':
      return slots.stressRefusedStopsFirstYear(barName('drop-at-retirement'), barName('drop-now'), answersYear)
    case 'size-outside-range':
      return slots.stressBarNotRun(barName(refusal.id))
  }
}

/** A reading as a bar: its count words and the height it stands to (null where the reading has no number: no column). */
export function barOf(reading: WhatIfReading, startCalendarYear: number, readWith: ReadWith = 'as-entered'): { readonly count: string; readonly height: number | null } {
  const face = ringFace(reading, readWith, startCalendarYear)
  // No number, no count words: the ring's caption ("Not enough to count yet") promises a wait no failed run keeps (R11).
  return face.arc === undefined ? { count: '', height: null } : { count: face.centre ?? face.caption, height: face.arc }
}

/**
 * The odds a reading's count is rounded from, on the engine's own 1% grid (`SURVIVAL_GRID`): the working route's quantized
 * lower bound, the figure its count reads; a spine run's survival fraction through the headline's own quantizer. NEVER
 * PRINTED: this page's bars give the count alone. It only orders the bars that print the same count. Null where the
 * reading carries none (`WhatIfReading`'s header): no order is given then, never a guessed one.
 *
 * WHY THE GRID AND "ROUGHLY" (measured 2026-12-10 through the app's own calls: eight retired seeds at eight plan seeds
 * each, 2,000 futures a run, and `dip` and `date` at three, 16,000 a run; the register's *Stress Test's whole-file review
 * leftovers*, item (i)): bars more than about 1.5 points apart never changed places between plan seeds (`health`: the
 * market drop, inflation and returns near 87%, then Social Security 88%, a longer life 90%, out-of-pocket 92%, higher
 * taxes 94%, on every seed), and bars inside that did (`health`'s first three swap freely; `buckets`' market drop sat
 * anywhere from tied-second to fifth). The working seeds kept one order on every seed. So the order is a rough one, and
 * the line says "roughly"; ties on the grid keep the page's order.
 */
function oddsOf(reading: WhatIfReading): number | null {
  if (reading.kind === 'offset') return reading.reading.quantizedLowerBound
  return reading.survivalFraction === undefined ? null : quantizeSurvival(reading.survivalFraction)
}

/** A bar with a number: its count, the height it stands to, and the odds under the count (`oddsOf`). */
interface CountedBar {
  readonly id: StressBarId
  readonly count: string
  readonly height: number
  readonly odds: number | null
  /** The place its count WITHOUT the style takes ({@link rankOf}), where the bars are read with one. */
  readonly withoutRank?: number
}

/** A counted bar's place on the count's ladder: its height, and half a step more for the ceiling's "better than 9 of 10"
 *  (it stands at 9, as "9 of 10" does, but reads higher). */
const rankOf = (bar: { readonly count: string; readonly height: number }): number => bar.height + (bar.count === slots.xOfTenAtCeiling() ? 0.5 : 0)

export interface StressViewInput {
  /** The plan is one person's. */
  readonly forOne?: boolean
  readonly startCalendarYear: number
  /** The plan's own many-futures reading (`planReadingFor`), or null where the answer gives none. */
  readonly plan: WhatIfReading | null
  /** Your plan's answer read with its spending style (`hostReadingFor`), or a what-if's own run read with its own
   *  ({@link styledWhatIf}), where every bar is read with it too: its count with the style then stands in `plan`'s place, the
   *  page prints the table under the chart, and the two rule lines are not read, nor, on your plan, `noDate` and
   *  `enteredStop`. Absent wherever no style is read. */
  readonly styled?: StyledReading | StyledWhatIf
  /** The plan's age in years (`yearsSincePlanBuilt`): a stop year it has passed reads in the past. */
  readonly planClockYears: number
  readonly offers: StressOffers
  /** The settings the bars ran (the committed ones, never the tray's pending edits). */
  readonly committed: StressSettings
  readonly bars: ReadonlyMap<StressBarId, StressBarRun>
  /** The page's one state clause (`composeVerdictStateNote`), or null. */
  readonly stateClause: string | null
  /** The answer is being worked out again (`snapshot.refiguring`): the bars shown are from before the latest change. */
  readonly refiguring: boolean
  /** The answer found no date in its window: the reading is the window's last year (`buildTableBase`'s `no-date` route). */
  readonly noDate: boolean
  /** On a what-if, where `noDate` is said of your plan's date with its style: that style's name. */
  readonly noDateWith?: string
  /** Why every bar stops in the year it does, where the plan's spending style puts the answer's own date elsewhere (the plan
   *  run's `TableMeta.enteredStop`); null where that year is the answer's own. */
  readonly enteredStop: PlanEnteredStop | null
  /** Who keeps working past that year, and for how long; absent where they stop together. */
  readonly last?: LastStopper
  /** The spending style the plan holds, by name: every count leaves it out unless `styled` is there. Null with none. */
  readonly rule: string | null
  /** R23's line (gap 9's U9), where the plan holds a spending style: every bar is read with spending as entered (a count
   *  under a rule may not show without its four facts, which do not fit under each bar). Null or absent with none. */
  readonly ruleClause?: string | null
  /** The same line's scope alone, nothing after it (`planRuleScopeAlone`): the page prints it in R23's line's place where
   *  its own line says no bar tests your date with your style, the real reason. Null or absent with no style. */
  readonly ruleScopeAlone?: string | null
  /** The page stresses a what-if: `plan` is then the what-if's own run with no stress, and `rule`, `last` and `ruleClause`
   *  are the what-if's; `noDate` and `enteredStop` are of the year its bars take from your plan. `setsStop`: it sets its own stop year. `loading`: `plan` is a count held while it runs again. */
  readonly whatIf?: { readonly setsStop: boolean; readonly loading: boolean }
}

/** The answer's reading where it reads the plan's style ({@link StressViewInput.styled}). */
export type StyledReading = Extract<HeadlineReading, { readonly kind: 'retired' | 'working' }>

/** A what-if's own run with no stress, read with the style its copy holds. `base`: what its cuts are shares of. */
export type StyledWhatIf = { readonly kind: 'what-if'; readonly style: SpendingStyleKind; readonly draft: ScenarioDraft; readonly base: PriceBase } & RuledPair

/** {@link StyledWhatIf} off the what-if's own run (its last landed one while a newer run is in flight) and its copy's draft, or
 *  null where that run carried no style or its pass failed: the page is then the what-if's as entered. */
export function styledWhatIf(run: StressBarRun | null, draft: ScenarioDraft, base: PriceBase): StyledWhatIf | null {
  const half = run?.kind === 'ready' ? run.styled : run?.kind === 'loading' ? run.heldStyled : undefined
  return half?.kind === 'read' ? { kind: 'what-if', style: half.pair.facts.style, draft, base, ...half.pair } : null
}

/** THE TABLE under the chart, where the bars are read with a spending style: one row a bar, in the bars' order. */
export interface StressTable {
  readonly label: string
  readonly heads: { readonly stress: string; readonly with: string; readonly without: string; readonly cost: string }
  readonly rows: readonly StressTableRow[]
  /** What the counts and the cuts can't say on their own, under the rows. */
  readonly notes: readonly string[]
}
export interface StressTableRow {
  readonly id: StressChartBar['id']
  readonly name: string
  readonly detail: string
  readonly with: string
  readonly without: string
  /** Empty where the row has no count with the style. */
  readonly cost: string
}

export type StressPageView =
  /** `intro`: the page's own where it isn't your plan's (a what-if is picked). */
  | ({ readonly kind: 'words'; readonly intro?: string } & PageWords)
  | {
      readonly kind: 'bars'
      /** The page's intro: it names what the bars are compared with. */
      readonly intro: string
      readonly title: string
      /** The re-figuring line while the answer is worked out again (the bars kept are from before the latest change). */
      readonly tag?: string
      /** The stop year every bar reads (the working route), and the essentials-only line where the reading is that pass. */
      readonly readsAt: readonly string[]
      readonly bars: readonly StressChartBar[]
      /** Each bar's two counts and what the style takes off spending; absent where the bars read no style. */
      readonly table?: StressTable
      /** Baseline's line names the plan's spending style (the phone's name column widens for it). */
      readonly styledBaseline: boolean
      readonly axisTitle: string
      readonly description: string
      /** A run in flight: the chart fades under "Loading…" with its counts kept. */
      readonly loading: boolean
      /** Under the chart: R9's lines, then why any stress shows no count, then the state clause (the stopgap left with the
       *  last engine stress, the engine-stresses plan's U6, R12). */
      readonly notes: readonly string[]
      /** How many of `notes`, from the front, are R9's lines: the ones that read the bars' counts together (what holds,
       *  what Combined reads). On the phone they sit above the chart: its first screen is otherwise the single bars
       *  alone, eight "9 of 10" on `health`, with Combined's "3 of 10" and these lines under the fold (the register's
       *  *Stress Test's 2026-12-09 Caddie leftovers…* (a)). None while a run is in flight. */
      readonly lead: number
      /** The phone's split of the same notes: above the chart, R9's lines and then R23's line (U10's walk, D-W2, fork (a):
       *  as the last note it sat about 1,300 px under the bars, after the disclaimer, so the bars read as the household's
       *  own odds under its rule); under the chart, the rest. At his window every note sits under the caveat, as `notes`. */
      readonly phone: { readonly lead: readonly string[]; readonly under: readonly string[] }
    }

export function stressView(input: StressViewInput): StressPageView {
  const { startCalendarYear, committed, styled } = input
  const plan = styled?.ruled ?? input.plan
  const readWith: ReadWith = styled === undefined ? 'as-entered' : 'style'
  const onWhatIf = input.whatIf !== undefined
  const noReading = onWhatIf ? copy.stressWhatIfNoReading : copy.stressNoReading
  const wordsIntro = onWhatIf ? { intro: slots.stressIntroWithout(ANY_WHAT_IF) } : {}
  if (plan === null) return { kind: 'words', words: noReading, ...wordsIntro }
  const baselineBar = barOf(plan, startCalendarYear, readWith)
  // An indeterminate plan reading has no number to stress against.
  if (baselineBar.height === null) return { kind: 'words', words: noReading, ...wordsIntro }
  const track = plan.kind === 'offset' && plan.track === 'floor' ? 'floor' : 'full'
  const styleName = styled === undefined ? null : styleNameOf(styled.style)
  const named: BaselinePlan = styleName !== null ? { rule: styleName, track: 'full', withStyle: true, ...(onWhatIf ? { whatIf: true } : {}) } : onWhatIf ? { whatIf: true, rule: input.rule, track } : input.rule === null ? null : { rule: input.rule, track }
  const baselineBarName = onWhatIf ? copy.stressBaselineWhatIf : copy.stressBaseline
  const baseline = { count: baselineBar.count, height: baselineBar.height, odds: oddsOf(plan), plan: named, ...withoutRankOf(styled, startCalendarYear) }
  const baselineDetail = slots.stressBaselinePlan(named)
  const bars: StressChartBar[] = [
    {
      id: 'baseline',
      name: baselineBarName,
      detail: baselineDetail,
      count: baseline.count,
      height: baseline.height,
      role: 'baseline',
      colorIndex: STRESS_COLOR.baseline,
      point: slots.stressBarPoint(baselineBarName, baselineDetail, baseline.count),
    },
  ]
  const pick: PriceFormPick = styled?.style === 'guardrails' ? 'like-for-like' : 'first'
  const rows: StressTableRow[] = []
  /** A bar's row: both its counts and the cuts, off its one run. A count held while a newer run is in flight stays, as the
   *  bar's does; a row with none yet says "Loading…". */
  const addRow = (at: Pick<StressTableRow, 'id' | 'name' | 'detail'>, half: StyledHalf | null, entered: WhatIfReading | null, waiting: boolean): void => {
    if (styled === undefined) return
    // With one spending figure, Medical costs raises it, so that run's cuts are shares of the raised figure. Line by line, the
    // medical is no part of the spending a style moves.
    const raised = at.id === 'out-of-pocket' || (at.id === 'combined' && input.bars.has('out-of-pocket'))
    const base: PriceBase = raised && !budgetGoverns(styled.draft.budget) ? 'test' : styled.kind === 'what-if' ? styled.base : 'plan'
    const none = waiting ? copy.probabilityLoading : copy.stressTableNone
    const without = entered === null ? '' : barOf(entered, startCalendarYear).count
    const pair = half?.kind === 'read' ? half.pair : null
    const withStyle = pair === null ? '' : barOf(pair.ruled, startCalendarYear, 'style').count
    rows.push({
      ...at,
      with: withStyle === '' ? none : withStyle,
      without: without === '' ? none : without,
      cost: pair === null || withStyle === '' ? '' : (styleCost(pair.facts, styled.draft, pick, base) ?? slots.stressTableNoCost(base)),
    })
  }
  if (styled !== undefined) addRow({ id: 'baseline', name: baselineBarName, detail: baselineDetail }, { kind: 'read', pair: styled }, styled.entered, false)
  const why: string[] = []
  let loading = input.whatIf?.loading === true
  // Each stress left on that this plan can't run, by name in one line (its reason is the tray's, U9).
  // A missing out-of-pocket figure is a number the plan lacks, never a stress that doesn't apply, so it leaves the not-run
  // list for its own sentence in the same note (U7's Caddie walk: four seats read it as "medical costs don't apply to us").
  // An answered $0 (`out-of-pocket-zero`) stays in the list: the household said these costs are nothing.
  const refused = STRESS_IDS.filter((id) => input.offers[id] !== null && committed.on[id])
  const noFigure = refused.filter((id) => input.offers[id]?.kind === 'no-out-of-pocket')
  const notRun = refused.filter((id) => !noFigure.includes(id)).map(barName)
  const notRunNote = [...(notRun.length > 0 ? [slots.stressNotRun(notRun)] : []), ...(noFigure.length > 0 ? [copy.stressNotRunNoOop] : [])].join(' ')
  if (notRunNote !== '') why.push(notRunNote)
  /** The bars with a number, by id (R9 reads only these: a bar with no number never "reads the same"). */
  const counted: CountedBar[] = []
  for (const id of [...STRESS_IDS, 'combined'] as const) {
    const run = input.bars.get(id)
    if (run === undefined) continue
    const name = barName(id)
    // A count held under "Loading…" prints the size it ran at, never the new size's label over the old count.
    const detail = run.kind === 'loading' && run.held !== undefined && run.heldSize !== undefined && id !== 'combined' && isSizedStress(id) ? STRESS_WORDS[id].size(run.heldSize) : barDetail(id, committed)
    const role: StressBarRole = id === 'combined' ? 'combined' : 'stress'
    let shown: { readonly count: string; readonly height: number | null } = { count: '', height: null }
    /** The reading the shown count came from (the order under a shared count reads it). */
    let shownReading: WhatIfReading | null = null
    /** A failed bar's why, spoken as its count (a failed bar is never "working out" or "not enough to count yet", R11). */
    let failed: string | null = null
    const entered = run.kind === 'ready' ? run.reading : run.kind === 'loading' ? (run.held ?? null) : null
    const half = (run.kind === 'ready' ? run.styled : run.kind === 'loading' ? run.heldStyled : undefined) ?? null
    /** The reading the bar stands on: with the style where the page reads one. */
    const barReading = styled === undefined ? entered : half?.kind === 'read' ? half.pair.ruled : null
    addRow({ id, name, detail }, half, entered, run.kind === 'loading')
    // The run came back and only its pass with the style failed: no column, and the table keeps the count without it.
    if (styleName !== null && run.kind === 'ready' && barReading === null) {
      why.push(slots.stressBarUnread(name, styleName))
      failed = slots.stressBarUnreadWhy(styleName)
    }
    if (run.kind === 'ready') {
      if (barReading !== null) {
        shown = barOf(barReading, startCalendarYear, readWith)
        shownReading = barReading
      }
      if (run.updating) loading = true
    } else if (run.kind === 'loading') {
      loading = true
      if (barReading !== null) {
        shown = barOf(barReading, startCalendarYear, readWith)
        shownReading = barReading
      }
    } else if (run.kind === 'error' || run.kind === 'answer-error') {
      why.push(slots.stressBarError(name))
      failed = copy.stressBarErrorWhy
    } else {
      // Only the runner's `futures-differ` means the futures differed; every other refusal and a withheld base say
      // only that the stress was not run (insight 101: a refusal's words hold for every case that routes to them).
      const futuresDiffer = run.kind === 'refused' && run.refusal.kind === 'futures-differ'
      why.push(futuresDiffer ? slots.stressBarWithheld(name) : slots.stressBarNotRun(name, onWhatIf))
      failed = futuresDiffer ? copy.stressBarWithheldWhy : onWhatIf ? copy.stressBarNotRunWhyWhatIf : copy.stressBarNotRunWhy
    }
    // A reading with no number (the engine refused the run: indeterminate) is a failed run (R11): no column, and its
    // words in the notes, since Highcharts draws no label on a null column.
    if (barReading !== null && shown.height === null) {
      why.push(slots.stressBarError(name))
      failed = copy.stressBarErrorWhy
    }
    if (shown.height !== null) counted.push({ id, count: shown.count, height: shown.height, odds: shownReading === null ? null : oddsOf(shownReading), ...withoutRankOf(half?.kind === 'read' ? half.pair : undefined, startCalendarYear) })
    bars.push({
      id,
      name,
      detail,
      ...shown,
      role,
      colorIndex: STRESS_COLOR[id],
      point: slots.stressBarPoint(name, detail, failed ?? (shown.count === '' ? copy.stressRunsWaiting : shown.count)),
    })
  }
  const readsAt: string[] = []
  /** The page says no bar tests your date with your style (the style's date is another year than the bars'). */
  let noBarAtDate = false
  // A what-if's count held while it runs again can be from your plan's older answer, whose stop year it kept: only a year the
  // what-if sets itself is still true of it.
  const heldYear = input.whatIf?.loading === true && !input.whatIf.setsStop
  if (plan.kind === 'offset' && !heldYear) {
    const { caption, note } = ringFace(plan, readWith, startCalendarYear, input.planClockYears, input.last)
    // A what-if that sets its own stop year stands apart from your plan's date, so nothing here speaks of that date.
    const stop = input.whatIf?.setsStop === true || (styled !== undefined && !onWhatIf) ? null : enteredStopWords(input.enteredStop)
    // Read with the style, the bars stop in the year the answer itself gives.
    if (styled?.kind === 'working') {
      readsAt.push(styled.stop.found ? slots.stressReadsAt(caption) : styled.state === 'none-with' ? slots.stressReadsAtNoDateWith(caption, styleNameOf(styled.style)) : slots.stressReadsAtNoDate(caption))
    } else if (input.whatIf?.setsStop === true) readsAt.push(slots.stressReadsAtLever(caption))
    else if (onWhatIf && input.noDate && stop === null) readsAt.push(slots.stressReadsAtNoDateWhatIf(caption, input.noDateWith ?? null))
    else readsAt.push(stop !== null ? slots.stressEnteredStop(caption, stop, onWhatIf) : input.noDate ? slots.stressReadsAtNoDate(caption) : slots.stressReadsAt(caption))
    if (stop !== null && input.enteredStop?.styleDatedElsewhere === true) {
      readsAt.push(slots.stressNoBarAtDate(stop.rule))
      noBarAtDate = true
    }
    // The essentials line, and who stops after the year the caption names, as they stand under the ring.
    if (note !== undefined) readsAt.push(note)
  }
  /** The stresses this plan offers that the bars ran without (turned off in Edit). */
  const turnedOff = STRESS_IDS.filter((id) => input.offers[id] === null && !committed.on[id]).length
  const counts = loading ? [] : countNotes(baseline, counted, input.bars.has('combined'), [...input.bars.keys()].filter((id) => id !== 'combined').length, turnedOff, input.forOne === true)
  const rest = [...why, ...(input.stateClause !== null ? [input.stateClause] : [])]
  // Where a line above says why no bar reads the plan with its style (the date it tests is not the style's), R23's line
  // is the scope alone: its "because" would be a second, false reason under the real one, as on Snapshot with the style
  // not worked out (`docs/decisions/spending-rule-council-headline.md`, *Snapshot with the style not worked out*).
  const scope = styled !== undefined ? null : noBarAtDate && input.ruleScopeAlone != null ? input.ruleScopeAlone : input.ruleClause
  const rule = scope != null ? [scope] : []
  // How the chart draws Baseline and Combined, for its spoken description: a count of 0 draws no bar.
  const drawnOf = (bar: StressChartBar | undefined): { readonly drawn: true } | { readonly drawn: false; readonly count: string } | null =>
    bar === undefined || bar.height === null ? null : bar.height > 0 ? { drawn: true } : { drawn: false, count: bar.count }
  const baselineDrawn = drawnOf(bars[0]) ?? { drawn: true }
  const combinedDrawn = drawnOf(bars.find((b) => b.role === 'combined'))
  return {
    kind: 'bars',
    intro: styleName !== null ? slots.stressIntroWith(styleName, onWhatIf) : named === null ? copy.stressIntro : slots.stressIntroWithout(named),
    title: copy.stressTitle,
    ...(input.refiguring ? { tag: copy.answerRefiguringCaption } : {}),
    readsAt,
    bars,
    ...(styled !== undefined
      ? {
          table: {
            label: slots.stressTableLabel(styleName!),
            heads: { stress: copy.stressTableStress, with: slots.stressTableWith(styleName!), without: copy.stressTableWithout, cost: copy.stressTableCost },
            rows,
            notes: tableNotes(styled, styleName!, input.bars, input.last !== undefined),
          },
        }
      : {}),
    styledBaseline: named !== null && named.rule !== null && named.track === 'full',
    axisTitle: copy.stressAxisTitle,
    description: slots.stressDescription(named, baselineDrawn, combinedDrawn),
    loading,
    notes: [...counts, ...rest, ...rule],
    lead: counts.length,
    phone: { lead: [...counts, ...rule], under: rest },
  }
}

/** Where a pair's count without the style stands, or nothing where there is no pair. */
function withoutRankOf(pair: RuledPair | undefined, startCalendarYear: number): { readonly withoutRank?: number } {
  if (pair === undefined) return {}
  const { count, height } = barOf(pair.entered, startCalendarYear)
  return height === null ? {} : { withoutRank: rankOf({ count, height }) }
}

/** The table's notes, on the bars it holds: the stresses whose lower returns the style expects, and the drops that land
 *  before the style starts. That start is the first year nobody works, so a drop lands before it wherever someone still works
 *  in the drop's year: now, unless the first stop is this year and the only one; at the first stop, where one works on. Not
 *  said of Guardrails on a starting share he entered: that share is held against the one drawn in the style's first year, which
 *  an earlier drop raises, so there the cuts do come. */
function tableNotes(styled: StyledReading | StyledWhatIf, rule: string, bars: ReadonlyMap<StressBarId, StressBarRun>, worksOn: boolean): string[] {
  const holds = (id: StressBarId): boolean => bars.has(id)
  const expected = EXPECTED_RETURNS.filter(holds)
  const expects = [...expected, ...(expected.length > 0 && holds('combined') ? (['combined'] as const) : [])]
  const style = styled.draft.spendingStyle
  const seesIt = style?.style === 'guardrails' && style.startingRate !== 'calculated'
  // The year its count is read at: none where nobody works.
  const { ruled } = styled
  const works = ruled.kind === 'offset'
  const nowWorking = works && (ruled.reading.offsetYears > 0 || worksOn)
  const early = [...(nowWorking ? (['drop-now'] as const) : []), ...(works && worksOn ? (['drop-at-retirement'] as const) : [])].filter(holds)
  return [...(expects.length > 0 ? [slots.stressTableExpects(expects.map(barName), rule)] : []), ...(early.length > 0 && !seesIt ? [slots.stressTableBeforeStyle(early.map(barName), rule)] : [])]
}
/** The stresses that lower the returns the style's on-track line grows at (`withMarketMeans`, `src/intake/stress.ts`). */
const EXPECTED_RETURNS: readonly StressId[] = ['higher-inflation', 'lower-returns']

/** R9's lines, once every bar has landed (a count held under "Loading…" may be from an older run). */
function countNotes(
  baseline: { readonly count: string; readonly height: number; readonly odds: number | null; readonly plan: BaselinePlan; readonly withoutRank?: number },
  counted: readonly CountedBar[],
  combinedAsked: boolean,
  singlesAsked: number,
  turnedOff: number,
  forOne: boolean,
): string[] {
  const notes: string[] = []
  const sameBars = counted.filter((b) => b.count === baseline.count)
  // WHICH WEIGH MOST (the whole-file review leftovers' (i): seven bars at "9 of 10" gave the reader nothing to pick a few
  // by). The bars that share Baseline's count are named from the one whose own run reads lowest, on the count's own 1%
  // grid, ties in the page's order. Only where the order says something true: every bar named carries its odds, they
  // are not all alike (so there are two or more), and the first one reads below the plan's own odds (so "worst" holds).
  // Never at the floor, whose line makes no claim about lowering. Combined is ordered by its own run with the rest: it
  // is usually the lowest, and named last under "worst first" it would read as the mildest.
  // Never where a single stress prints a count below Baseline's (U10's walk, D-H2, fork (a)): on `dip` five bars read
  // "8 of 10" beside Baseline's 9, and "Roughly worst first:" then led with the two that kept it at 9, the mildest on
  // the page. Combined is set aside here (its own line reads it).
  const singleBelow = counted.some((b) => b.id !== 'combined' && rankOf(b) < rankOf(baseline))
  const odds = sameBars.map((b) => b.odds)
  const known = odds.every((o): o is number => o !== null) ? (odds as readonly number[]) : null
  const ordered =
    !singleBelow && known !== null && baseline.height > 0 && baseline.odds !== null && Math.min(...known) < baseline.odds && Math.min(...known) < Math.max(...known)
  // `sort` is stable, so bars alike on the grid keep the page's order.
  const same = (ordered ? [...sameBars].sort((a, b) => a.odds! - b.odds!) : sameBars).map((b) => barName(b.id))
  const sameLine = same.length === 0 ? null : baseline.height === 0 ? slots.stressSameCountAtFloor(same, baseline.plan) : slots.stressSameCount(same, baseline.count, ordered, baseline.plan)
  // Combined below every stress on its own says why, in the same note as the same-count line (U7's Caddie walk: on `health`
  // seven bars at "9 of 10" sat beside Combined at "3 of 10", and "doesn't move your plan's count" read as "doesn't matter").
  // One note either way, so the six-note budget under the chart holds (U9).
  // After the same-count line it also says a stress that keeps the count can still cost part of a step (U7's fix read: two
  // seats read "doesn't move your plan's count" as "costs nothing" beside Combined's fall).
  const combined = counted.find((b) => b.id === 'combined')
  const singles = counted.filter((b) => b.id !== 'combined')
  const sameSingles = same.filter((n) => n !== barName('combined')).length
  // "Lower than any stress on its own" speaks for every stress asked, so it waits for each one's count: a failed bar has no
  // number to be lower than (R9.1's rule, the whole-file review).
  const lowerLine =
    combined === undefined || singles.length === 0 || singles.length < singlesAsked || !singles.every((b) => rankOf(combined) < rankOf(b))
      ? null
      : sameLine !== null && sameSingles === same.length
        ? slots.stressCombinedLowerAfterSame(combined.count)
        : slots.stressCombinedLower(combined.count)
  const countLine = [sameLine, lowerLine].filter((l): l is string => l !== null).join(' ')
  if (countLine !== '') notes.push(countLine)
  // How likely "all at once" is, wherever Combined reads below Baseline (the 2026-12-09 Caddie leftovers, (d): a low
  // count beside the single bars reads as a forecast, the falsely alarming direction). A note of its own, straight after
  // the line that reads Combined's count, so on the phone it leads the chart with it.
  if (combined !== undefined && singlesAsked >= 2 && rankOf(combined) < rankOf(baseline)) notes.push(slots.stressCombinedHowLikely(singlesAsked))
  // Some of the plan's stresses turned off: the bars speak for the ones left on alone, and one few is not every few (a
  // mild pair at Baseline's count read as "a few don't pile up for us"). "Can read lower" needs a Combined count with
  // room under it: none at "0 of 10", and none where Combined has no number.
  if (turnedOff > 0) notes.push(slots.stressSomeOff(turnedOff, combined !== undefined && combined.height > 0))
  const above = counted.filter((b): b is typeof b & { readonly id: StressId } => b.id !== 'combined' && rankOf(b) > rankOf(baseline)).map((b) => b.id)
  // One line per reason, naming every bar above for it (the drops and lower returns share theirs), in the page's order.
  const byReason = new Map<NonNullable<WordsOf['above']>, string[]>()
  const plain = new Map(counted.map((b) => [b.id, b.withoutRank]))
  const byCuts: string[] = []
  for (const id of above) {
    // Read with a style, the stress's own reason is given only where its count without the style stands above the plan's
    // too. Any other bar stands there by its cuts.
    if (baseline.withoutRank !== undefined && !((plain.get(id) ?? -1) > baseline.withoutRank)) {
      byCuts.push(barName(id))
      continue
    }
    // A longer life lifts the odds only by more years together, so one person's bar has no such reason.
    const line = forOne && id === 'longer-life' ? null : STRESS_WORDS[id].above
    if (line !== null) byReason.set(line, [...(byReason.get(line) ?? []), barName(id)])
  }
  for (const [line, names] of byReason) notes.push(line(names, baseline.plan))
  if (byCuts.length > 0 && baseline.plan !== null && baseline.plan.rule !== null) notes.push(slots.stressAboveCuts(byCuts, baseline.plan.rule, baseline.plan))
  if (combinedAsked && above.length > 0) notes.push(slots.stressCombinedHolds(above.map(barName), baseline.plan))
  return notes
}

// ── The Action Items tray ────────────────────────────────────────────────────────────────────────────────────────────

export type StressTrayRow =
  | {
      readonly id: SizedStressId
      readonly label: string
      readonly slider: { readonly min: number; readonly max: number; readonly step: number; readonly value: number }
      readonly value: string
      /** Any size in words, for the slider's screen-reader value ("20% less"). */
      readonly words: (size: number) => string
      /** What the size is a share of and its dollars, in the plan's own figures at the size the tray holds (`sizeBase`);
       *  absent where the size has no figure of the plan's to name (a longer life). */
      readonly base?: string
      /** What this stress can't reach on this plan, or leaves as it is (higher taxes, health premiums), under its line. */
      readonly limits?: readonly string[]
    }
  | { readonly id: SwitchStressId; readonly label: string; readonly value: string }

export interface StressTrayView {
  /** The rows of the stresses this plan offers and the tray has on, in the page's order. */
  readonly rows: readonly StressTrayRow[]
  /** Why each stress the plan does not offer draws no bar. */
  readonly refusals: readonly string[]
  readonly note: string
  /** The tray holds an edit the bars have not run (its words say Refresh shows it). */
  readonly pendingDiffers: boolean
  /** The Edit drawer's checklist: every offered stress, on or off. */
  readonly edit: readonly { readonly id: StressId; readonly label: string; readonly checked: boolean }[]
}

const sameSettings = (a: StressSettings, b: StressSettings): boolean => STRESS_IDS.every((id) => a.on[id] === b.on[id]) && SIZED_STRESS_IDS.every((id) => a.size[id] === b.size[id])

/** Higher taxes' line where it can't reach part of a state's income tax (`taxStressUnreached`), or none. */
function taxLimitWords(facts: StressPlanFacts): readonly string[] {
  switch (taxStressUnreached(facts)) {
    case 'state-unpriced':
      return [copy.stressTaxesStateUnpriced]
    case 'pennsylvania-pay':
      return [facts.spendsFromFirst === true ? copy.stressTaxesPennsylvaniaPayFirst : copy.stressTaxesPennsylvaniaPay]
    case null:
      return []
  }
}

/** What a stress can't reach or leaves alone, printed under its own row. Higher taxes: the part of a state's income tax it
 *  can't raise, then the taxes inside the household's spending (U10's second read, D-H6). Health premiums: the costs that
 *  are not premiums, then a working year's cost held as one total. */
function limitWords(id: SizedStressId, facts: StressPlanFacts | undefined, bases: StressBases | undefined): readonly string[] {
  if (id === 'higher-taxes') return [...(facts !== undefined ? taxLimitWords(facts) : []), copy.stressTaxesInsideSpending]
  if (id === 'health-premiums') return [copy.stressPremiumsOthersStay, ...(bases?.raisesWorkingYear === true && bases.workingPremiums === undefined ? [copy.stressPremiumsWorkingTotal] : [])]
  return []
}

const usd = (v: number): string => formatMoney(Math.round(v))
/** A figure carries cents (so its whole-dollar print is "about"). */
const hasCents = (v: number): boolean => Math.abs(v - Math.round(v)) >= 0.005
/** A market stress's line, with what it does to the plan's cash after it, where the plan holds some. */
const withCashLine = (line: string, cashReturn: number | undefined, moved: (was: number) => number): string =>
  cashReturn === undefined ? line : `${line} ${slots.stressBaseCash(meanWords(cashReturn), meanWords(moved(cashReturn)))}`

/** An average return after inflation in words, to a tenth of a point (never "-0"). */
function meanWords(fraction: number): string {
  const tenths = Math.round(fraction * 1000)
  return slots.stressMeanAbout(formatPercent(Math.abs(tenths) / 1000, 1), tenths < 0)
}

/**
 * A figure and the figure it rises to, printed on ONE grain fine enough that the two never read alike: the coarsest of
 * $1, $10, $100 and $1,000 that is at most half the rise, and never coarser than the pair's own humane block
 * (`deltaDollarBlock`). On the block's grain alone a $458 tax at 20% printed "about $500 … makes that about $500", and
 * a $12,600 tax at 5% "$13,000 … $13,000" (the adversary's finding, 2026-12-10: a rise that reads as none). The rise is
 * at least two steps, so the printed pair differs by at least one. Bare of "$", like its siblings.
 * `factor`, where the after-figure is the before-figure times it (higher taxes' 1 + share): the grain also goes finer
 * until the printed before times it lands on the printed after (U10's second read, D-W10: "about $17,000 … 20% higher
 * makes that about $21,000" failed the reader's own check, $20,400; on $100 it reads "about $17,500 … about $21,000").
 */
export function risePair(before: number, after: number, factor?: number): (v: number) => string {
  const rise = Math.abs(after - before)
  const block = Math.min(1_000, ...[before, after].map((v) => (Math.abs(v) < 10_000 ? 100 : 1_000)))
  const on = (v: number, s: number) => Math.round(Math.abs(v) / s) * s
  let step = Math.min(block, [1_000, 100, 10].find((s) => s <= rise / 2) ?? 1)
  if (factor !== undefined) while (step > 1 && on(on(before, step) * factor, step) !== on(after, step)) step /= 10
  return (v) => formatMoney(on(v, step))
}

/**
 * What a sized stress's size is a share of, and its dollars, in the plan's own figures (the register's *Stress Test's
 * 2026-12-09 Caddie leftovers…* (b); D7). Every after-figure is the writer's own arithmetic (`src/intake/stress.ts`), so
 * the line names what the bar runs. Null where the plan gives the size no figure to name: a longer life (its base is each
 * drawn lifespan; the ages are the Tier 3 *Stress Test runs on the plan as it stands only…* entry's), or a stress the
 * plan does not offer (no row draws then). One case per id (a new sized stress fails typecheck here until it has one).
 */
export function sizeBase(id: SizedStressId, size: number, bases: StressBases, whatIf = false): string | null {
  const costs = bases.afterCosts === true ? ` ${copy.ownCostsStress}` : ''
  switch (id) {
    case 'drop-now': {
      const stocks = bases.stockWeight * bases.savings
      if (!(stocks > 0)) return null
      // The savings are the entered balances, to the dollar; the stocks and the fall are the tool's own figures, "about",
      // on one humane grain (never a blend's product printed to the dollar).
      const falls = stockDropDollars(bases.savings, bases.stockWeight, size)
      const about = deltaDollarBlock(stocks, falls)
      return (whatIf ? slots.stressBaseDropNowWhatIf : slots.stressBaseDropNow)(about(stocks), usd(bases.savings), size, about(falls))
    }
    case 'drop-at-retirement': {
      // The plan's own middle-future savings for the stop year where the answer drew one (the stock share is the plan's
      // one mix, "about": a year's returns move it a hair between rebalances); else today's stocks, said as that.
      // On a mix that shifts, the share held as that year opens (`stockWeightAtStop`). The line below it stays on the
      // plan's opening stocks, which is what it says it reads.
      const middle = bases.stopYearSavings
      const share = bases.stockWeightAtStop ?? bases.stockWeight
      if (middle !== undefined && share * middle > 0) {
        const falls = stockDropDollars(middle, share, size)
        const about = deltaDollarBlock(share * middle, falls)
        return slots.stressBaseDropAtRetirementMiddle(about(share * middle), size, about(falls))
      }
      const stocks = bases.stockWeight * bases.savings
      if (!(stocks > 0)) return null
      const falls = stockDropDollars(bases.savings, bases.stockWeight, size)
      const about = deltaDollarBlock(stocks, falls)
      return slots.stressBaseDropAtRetirement(about(stocks), size, about(falls), whatIf)
    }
    case 'higher-taxes': {
      // The plan's own first-year tax once its yearly rows have landed (`firstYearTaxOf`: the one year whose tax is the
      // same in every future, or the steady market's where the plan counts a care cost), the pair on one humane grain; until then, and where that year charges none, RightCapital's
      // worked example at the slider's size.
      const own = bases.firstYearTax
      if (own === undefined) return slots.stressBaseTaxes(size, usd(raisedTax(1000, size)))
      const after = raisedTax(own.tax, size)
      const about = risePair(own.tax, after, taxFactor(size))
      return slots.stressBaseTaxesOwn(own.year, about(own.tax), size, about(after), own.payroll, own.leavesOut, own.steadyOnly)
    }
    case 'social-security': {
      // The stored figure is a year's benefit; the line speaks it a month, the frame the intake asked in and Profile shows.
      const before = bases.statementFigures.map((pia) => pia / 12)
      if (before.length === 0) return null
      const after = bases.statementFigures.map((pia) => cutBenefit(pia, size) / 12)
      const approx = before.some(hasCents) || after.some(hasCents)
      return bases.planCutPct === undefined
        ? slots.stressBaseSs(before.map(usd), after.map(usd), approx, size)
        : slots.stressBaseSsOnCut(before.map(usd), after.map(usd), approx, bases.planCutPct)
    }
    case 'longer-life':
      return null
    case 'higher-inflation':
      return withCashLine(
        slots.stressBaseInflation(
          String(size),
          meanWords(bases.stockMean),
          meanWords(inflatedMean(bases.stockMean, bases.inflation, size)),
          meanWords(bases.bondMean),
          meanWords(inflatedMean(bases.bondMean, bases.inflation, size)),
        ) + costs,
        bases.cashReturn,
        (was) => inflatedMean(was, bases.inflation, size),
      )
    case 'out-of-pocket': {
      const was = bases.outOfPocket
      if (was === undefined) return null
      const now = raisedOutOfPocket(was, size)
      // The rise as the two printed figures' difference, so the line always adds up.
      return slots.stressBaseOop(usd(was), usd(now), usd(Math.round(now) - Math.round(was)), bases.raisesWorkingYear, hasCents(now) || hasCents(was))
    }
    case 'health-premiums': {
      const { marketplacePremium: market, otherCoverPremiums: other, workingPremiums: working } = bases
      const pair = (was: number, about = false) => {
        const now = raisedPremium(was, size)
        return { was: usd(was), now: usd(now), about: about || hasCents(was) || hasCents(now) }
      }
      return slots.stressBasePremiums(size, market === undefined ? null : pair(market.monthly, market.estimated), working === undefined || working === 0 ? null : pair(working), other === undefined ? null : pair(other))
    }
    case 'lower-returns':
      return withCashLine(
        slots.stressBaseReturns(meanWords(bases.stockMean), meanWords(loweredMean(bases.stockMean, size)), meanWords(bases.bondMean), meanWords(loweredMean(bases.bondMean, size))) + costs,
        bases.cashReturn,
        (was) => loweredMean(was, size),
      )
  }
}

/** A what-if named with nothing left out of it (the page has no count to name yet). */
const ANY_WHAT_IF: NonNullable<BaselinePlan> = { whatIf: true, rule: null, track: 'full' }

/** The page with a what-if picked where it has no bars yet: its refusal by name, still working it out, or no odds to stress.
 *  Null where its own run has a reading (`unstressedReading`). */
export function whatIfWords(subject: StressSubject, unstressed: StressBarRun | null, startCalendarYear: number): Extract<StressPageView, { kind: 'words' }> | null {
  const say = (words: string) => ({ kind: 'words' as const, words, intro: slots.stressIntroWithout(ANY_WHAT_IF) })
  if (subject.kind === 'refused') return say(refusalWords(subject.refusal, startCalendarYear))
  if (subject.kind === 'withheld') return say(copy.stressWhatIfNoReading)
  if (unstressed === null || (unstressed.kind === 'loading' && unstressed.held === undefined)) return say(copy.stressWhatIfWaiting)
  return unstressedReading(unstressed) === null ? say(copy.stressWhatIfNoReading) : null
}

/** A what-if's own count with no stress, its last landed one while a newer run is in flight; null with none. */
export const unstressedReading = (run: StressBarRun | null): WhatIfReading | null =>
  run?.kind === 'ready' ? run.reading : run?.kind === 'loading' ? (run.held ?? null) : null

/** The tray: `facts` are the plan's as compiled (`stressPlanFacts`), read for higher taxes' state line; absent, no line.
 *  `bases` are what each size is a share of (`StressBases`); absent, no row carries its line. */
export function stressTrayView(
  pending: StressSettings,
  committed: StressSettings,
  offers: StressOffers,
  facts?: StressPlanFacts,
  bases?: StressBases,
  /** {@link offerWords}'. */
  answersYear = true,
  /** The page stresses a what-if, whose offers, facts and bases these are. */
  whatIf = false,
): StressTrayView {
  const rows: StressTrayRow[] = []
  const refusals: string[] = []
  const edit: { id: StressId; label: string; checked: boolean }[] = []
  for (const id of STRESS_IDS) {
    const refusal = offers[id]
    if (refusal !== null) {
      refusals.push((whatIf ? whatIfOfferWords(refusal, facts?.lastStopOffsetYears !== undefined) : null) ?? offerWords(refusal, answersYear))
      continue
    }
    edit.push({ id, label: barName(id), checked: pending.on[id] })
    if (!pending.on[id]) continue
    if (isSizedStress(id)) {
      const r = STRESS_RANGES[id]
      const value = pending.size[id]
      const base = bases === undefined ? null : sizeBase(id, value, bases, whatIf)
      const limits = limitWords(id, facts, bases)
      rows.push({
        id,
        label: id === 'drop-at-retirement' && facts?.lastStopOffsetYears !== undefined ? copy.stressTrayDropAtFirstStop : id === 'social-security' && bases?.planCutPct !== undefined ? copy.stressTraySsOnCut : id === 'longer-life' && bases?.forOne === true ? copy.stressTrayLongerLifeOne : STRESS_WORDS[id].tray,
        slider: { min: r.min, max: r.max, step: r.step, value },
        value: STRESS_WORDS[id].size(value),
        words: STRESS_WORDS[id].size,
        ...(base !== null ? { base } : {}),
        ...(limits.length > 0 ? { limits } : {}),
      })
    } else rows.push({ id, label: STRESS_WORDS[id].tray, value: STRESS_WORDS[id].value })
  }
  return { rows, refusals, note: whatIf ? copy.stressTrayNoteWhatIf : copy.stressTrayNote, pendingDiffers: !sameSettings(pending, committed), edit }
}
