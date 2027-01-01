/**
 * One answer for every state of the headline on the spending style (the headline plan's *The states, once*), for any test
 * that composes a host off it. Not a test itself.
 *
 * WHERE THE FIGURES COME FROM. Each household is a dev seed with a style on it, and its rows are the app's own run of it,
 * recorded at the final tier (2,000 futures all retired, 16,000 a stop year still working): never an invented curve. Still
 * working, the two curves are the plan as entered and the plan with the style, so a ring that read the wrong one prints the
 * wrong count here. The dates are the engine's own rule over those curves (`decideTrack`), so no fixture can hold a date the
 * engine would not. A row no recorded run reaches says so beside it.
 *
 * WHAT IS TYPED BY HAND. `expect`: read off the record and the rulings (`docs/decisions/spending-rule-council-headline.md`),
 * never off the composer, which is what these fixtures check.
 */
import { decideTrack, typedTrack, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS } from '@engine/dateSearch'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { NEVER_DEPLETED, type DateRuleOutcome, type DateTrackOutcome, type Headline, type OutcomeState, type RuleLimitBase, type SpendingRuleFacts, type SpendingRuleSummary, type SpendingStyleKind } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import type { StyledPriceForm } from '../copy'
import { DEV_SEEDS } from '../devSeeds'

type SeedKey = keyof typeof DEV_SEEDS

// ── The recorded rows ───────────────────────────────────────────────────────────────────────────────────────────

/** The 1-in-10 future's lowest year: it ran out; it never went below the plan (null); or its share of the plan, the limit it
 *  stood at, how many futures sit at or below it, and how many of those have a funded year below the plan.
 *
 *  On a still-working row a count at or below of exactly 1,600 (the nearest rank of 16,000) is the record's stand-in: the
 *  engine's own count is higher on most of those rows. Its count with a year below the plan is read over the same futures:
 *  every run-out ranks first, so it is 1,600 less the run-outs that never spent a funded year below the plan, recounted on
 *  that stop year's own run. Every other row's two counts are the engine's own. */
type Low = 'out' | null | readonly [ratio: number, at: 'none' | 'lower' | 'essentials', atOrBelow: number, atOrBelowBelowPlan: number]

/** One run's facts, as counts of futures: with a year below the plan; with any cut (null for Floor and Ceiling, which counts
 *  none); with a year at a limit, and the typical number of such years; the typical share of the plan late in life, and how
 *  many of the futures it is read over had run out by then; the 1-in-10 low year; and the futures that run out with the
 *  style, those only the style loses (and of them, those that had spent above the plan), and those only it saves. */
type Row = readonly [
  below: number,
  cut: number | null,
  atLimit: number,
  limitYears: number | null,
  typical: number,
  typicalRanOut: number,
  low: Low,
  runOuts: number,
  lost: number,
  lostAbove: number,
  saved: number,
]

/** Whose age the typical share is read at, that age, the plan year it falls in, and how many futures still have someone
 *  living then. One per household: a style or a stop year moves no lifespan. */
type ReadAt = readonly [person: 0 | 1, age: number, year: number, living: number]

/** The limit's dollars against the plan's, for the two of them and for one alone: [limit, plan], and their highest where
 *  they move with the year. (A figure written as `0.75 * …` is one person's 75% of the couple's plan: the product happens to
 *  equal a sourced constant, which no file but its own may type.) */
type Span = readonly [limit: number, plan: number, limitHigh?: number, planHigh?: number] | null
type Limits = readonly [kind: 'lower' | 'essentials', couple: Span, alone: Span]

const base = (kind: 'lower' | 'essentials', s: Span): RuleLimitBase | undefined => {
  if (s === null) return undefined
  const [limitLow, planLow, limitHigh = limitLow, planHigh = planLow] = s
  const span = { low: limitLow, high: limitHigh }
  return { kind, limitLow, limitHigh, planLow, planHigh, lower: kind === 'lower' ? span : undefined, essentials: kind === 'essentials' ? span : undefined }
}

function factsOf(style: SpendingStyleKind, futures: number, read: ReadAt, limits: Limits | undefined, row: Row, lowerRatio: number | undefined): SpendingRuleFacts {
  const [below, cut, atLimit, limitYears, typical, typicalRanOut, low, runOuts, lost, lostAbove, saved] = row
  const [person, age, year, living] = read
  const kind = style === 'guardrails' ? 'essentials' : (limits?.[0] ?? 'lower')
  // The low year itself and its dollars are stand-ins: the record keeps its share of the plan, and no headline word prints
  // the rest. Stand-ins too, since the rows don't record them: `yearAbovePlanFutures` (the real runs have hundreds), `cutFutures`
  // and `afterDeathCutFutures` (Guardrails' one count of any cut fills the first), and `runOutsPastCutAge`.
  const limit = limits === undefined || atLimit === 0 ? undefined : { couple: base(kind, limits[1]), alone: base(kind, limits[2]), lowerRatio: kind === 'lower' ? lowerRatio : undefined }
  return {
    style,
    futures,
    drift: { person, age, year, ratio: typical, living, ranOutBy: typicalRanOut },
    cutFutures: cut ?? atLimit,
    anyCutFutures: cut ?? undefined,
    yearOnLimitFutures: atLimit,
    ...(limitYears === null ? {} : { yearsOnLimitMedian: limitYears }),
    yearBelowPlanFutures: below,
    yearAbovePlanFutures: 0,
    limitsMet: atLimit === 0 ? undefined : kind,
    deepest:
      low === null
        ? undefined
        : low === 'out'
          ? { ranOut: true, limit }
          : { ratio: low[0], year: 20, ruleLiving: low[0] * 60_000, planLiving: 60_000, futuresAtOrBelow: low[2], futuresAtOrBelowBelowPlan: low[3], atLimit: low[1], alone: low[1] === 'none' ? false : undefined, limit: low[1] === 'none' ? undefined : limit },
    runOuts,
    runOutsPastCutAge: style === 'guardrails' ? runOuts : undefined,
    afterDeathCutFutures: style === 'guardrails' ? 0 : undefined,
    survivorDrift: undefined,
    lostFutures: lost,
    lostFuturesAbovePlan: lostAbove,
    savedFutures: saved,
    savedBelowPlan: saved,
  }
}

// ── The plans ───────────────────────────────────────────────────────────────────────────────────────────────────

const G = guardrailsAtDefaults()
const FC = floorCeilingAtDefaults()
const start = (startingRate: number) => ({ ...G, startingRate })

/** A dev seed with a style on it. A plan with no budget and no hold figure builds no rule, so it holds 60% of its spending,
 *  the share the shipped styled seeds hold. */
function styled(key: SeedKey, spendingStyle: NonNullable<ScenarioDraft['spendingStyle']>, over: Partial<ScenarioDraft> = {}): ScenarioDraft {
  const d: ScenarioDraft = DEV_SEEDS[key]
  const hold = d.budget !== undefined || d.holdFigureReal !== undefined ? {} : { holdFigureReal: Math.round(0.6 * (d.annualSpendingReal ?? 0)) }
  return { ...d, ...hold, spendingStyle, ...over }
}

const lowerRatioOf = (d: ScenarioDraft): number | undefined => (d.spendingStyle?.style === 'floor-and-ceiling' ? 1 - d.spendingStyle.lowerShare : undefined)

const headline = (outcomeState: OutcomeState, n: number): Headline => ({ xOfTen: { value: n, marginToEdge: 0 }, outcomeState, stateMarginToEdge: 0 })

interface RetiredRun {
  readonly draft: ScenarioDraft
  readonly entered: readonly [state: OutcomeState, count: number, lasts: number]
  readonly ruled: readonly [state: OutcomeState, count: number]
  readonly read: ReadAt
  readonly limits?: Limits
  readonly facts: Row
  /** Facts set by hand over the recorded row. */
  readonly over?: Partial<SpendingRuleFacts>
}

const RETIRED_FUTURES = 2_000

/** An all-retired answer: the plan as entered, and beside it the style's own reading (`undefined`: the run carried none). */
function retiredAnswer(draft: ScenarioDraft, entered: RetiredRun['entered'], ruleSummary: SpendingRuleSummary | undefined): ModelAnswer {
  const [state, n, lasts] = entered
  const ranOut = Math.round(RETIRED_FUTURES * (1 - lasts))
  return {
    kind: 'headline',
    tier: 'final',
    draft,
    inputKey: 'k1',
    result: {
      headline: headline(state, n),
      distribution: {
        survivalFraction: lasts,
        depletionYears: Array.from({ length: RETIRED_FUTURES }, (_, i) => (i < ranOut ? 25 : NEVER_DEPLETED)),
        terminalValuesReal: Array.from({ length: RETIRED_FUTURES }, (_, i) => (i < ranOut ? 0 : 400_000)),
      },
      dollar: { perMonthReal: { value: 0, marginToEdge: 0 }, spendPerMonthReal: (draft.annualSpendingReal ?? 0) / 12, direction: state === 'already-failing' ? 'rethink' : 'on-the-line' },
      seed: 1,
      ...(ruleSummary === undefined ? {} : { ruleSummary }),
    },
  }
}

function retired(r: RetiredRun): ModelAnswer {
  const style = r.draft.spendingStyle!.style
  const facts = { ...factsOf(style, RETIRED_FUTURES, r.read, r.limits, r.facts, lowerRatioOf(r.draft)), ...r.over }
  return retiredAnswer(r.draft, r.entered, { kind: 'read', style, headline: headline(...r.ruled), facts })
}

interface Search {
  readonly draft: ScenarioDraft
  readonly read: ReadAt
  readonly limits?: Limits
  /** The share of futures where the money lasts at each stop year from the plan's first, on the full budget as entered. */
  readonly entered: readonly number[]
  /** The same on the essentials alone, where a budget parts them. */
  readonly essentials?: readonly number[]
  /** The same with the style. */
  readonly ruled: readonly number[]
  readonly facts: readonly Row[]
}

const trackOf = (lasts: readonly number[]): DateTrackOutcome => decideTrack(lasts.map((survivalFraction, offsetYears) => ({ offsetYears, survivalFraction })), DATE_SEARCH_PATHS.final)

/** A still-working answer. `rule`: the style's date set by hand in place of the recorded one (`undefined` inside it: the
 *  search carried none). */
function search(s: Search, rule?: { readonly outcome: DateRuleOutcome | undefined }): ModelAnswer {
  const style = s.draft.spendingStyle!.style
  const lifestyle = trackOf(s.entered)
  const floor = s.essentials === undefined ? lifestyle : trackOf(s.essentials)
  // The engine's one band decision: the full budget's date where it has one, else the essentials'.
  const [track, crowned] = lifestyle.kind !== 'no-date-in-window' ? (['lifestyle', lifestyle] as const) : (['floor', floor] as const)
  const read: DateRuleOutcome = {
    kind: 'read',
    style,
    track: trackOf(s.ruled),
    facts: s.facts.map((row) => factsOf(style, DATE_SEARCH_PATHS.final, s.read, s.limits, row, lowerRatioOf(s.draft))),
  }
  const ruled = rule === undefined ? read : rule.outcome
  return {
    kind: 'date',
    tier: 'final',
    draft: s.draft,
    inputKey: 'k1',
    outcome: {
      kind: 'dates',
      tier: 'final',
      floor,
      lifestyle,
      windowTopYears: DATE_OFFSET_WINDOW_TOP,
      seed: 1,
      ...(crowned.kind === 'no-date-in-window' || crowned.kind === 'at-typed-stop' ? {} : { band: { fan: { byYear: [] }, outcomeState: 'on-track', offsetYears: crowned.offsetYears, track } }),
      ...(ruled === undefined ? {} : { rule: ruled }),
    },
  }
}

// ── The fixtures ────────────────────────────────────────────────────────────────────────────────────────────────

export interface StyledAnswer {
  /** The household and the setting, as the record names them. */
  readonly name: string
  readonly answer: ModelAnswer
  readonly expect: {
    /** The state's row in the plan's two tables. */
    readonly state: 'higher' | 'same' | 'lower' | 'ceiling' | 'sooner' | 'later' | 'only-with' | 'none-with' | 'neither'
    /** What your plan's ring reads: the count with the style. */
    readonly count: string
    /** The count without it, at the same stop year. */
    readonly without: string
    /** The headline's stop year, and the one the plan as entered stops at; null where nobody works. */
    readonly year: number | null
    readonly enteredYear: number | null
    /** The price its reading is owed, in the full voice, and its form (S3); null where S1 owes none. With no date it stands
     *  under the ring, else under the lead. */
    readonly price: string | null
    readonly form: StyledPriceForm['form'] | null
  }
}

/** The plan `budgetguardrails` ships, as read before 2026-12-19's price rate: the walked couple, all retired, on a budget. */
const WALKED: RetiredRun = {
  draft: DEV_SEEDS.budgetguardrails,
  entered: ['borderline', 7, 0.701],
  ruled: ['on-track', 9],
  read: [0, 90, 22, 1_157],
  limits: ['essentials', [41_600, 59_600], [38_000, 51_500]],
  facts: [1_906, 534, 368, 9, 0.8470329, 24, [0.6979866, 'essentials', 278, 278], 174, 0, 0, 424],
}

/** The same couple still working: `dateguardrails`. */
const WALKED_WORKING: Search = {
  draft: DEV_SEEDS.dateguardrails,
  read: [0, 90, 32, 9_516],
  limits: ['essentials', [46_000, 66_000], [42_000, 57_000]],
  entered: [0.24025, 0.3345625, 0.425625, 0.509625, 0.59025, 0.6608125, 0.722125, 0.778125, 0.825125, 0.853125, 0.8701875],
  essentials: [0.7863125, 0.8318125, 0.86875, 0.89675, 0.9196875, 0.9374375, 0.9515, 0.9639375, 0.973875, 0.978625, 0.98],
  ruled: [0.23025, 0.360625, 0.476, 0.5809375, 0.669375, 0.742625, 0.80275, 0.8559375, 0.8980625, 0.937875, 0.9430625],
  facts: [
    [14_761, 7_436, 4_839, 10, 0.1862724, 7_908, 'out', 12_316, 1_415, 1_415, 1_255],
    [14_572, 7_917, 4_700, 10, 0.1862724, 6_285, 'out', 10_230, 1_577, 1_577, 1_994],
    [14_304, 8_139, 4_694, 11, 0.6969697, 4_842, 'out', 8_384, 1_500, 1_500, 2_306],
    [14_075, 8_223, 4_607, 11, 0.7368421, 3_760, 'out', 6_705, 1_333, 1_333, 2_474],
    [13_813, 8_330, 4_557, 11, 0.7749182, 2_834, 'out', 5_290, 1_118, 1_118, 2_384],
    [13_605, 8_130, 4_394, 11, 0.8189088, 2_096, 'out', 4_118, 892, 892, 2_201],
    [13_406, 7_909, 4_287, 11, 0.8404668, 1_540, 'out', 3_156, 711, 711, 2_001],
    [13_331, 7_597, 4_140, 11, 0.860638, 1_048, 'out', 2_305, 478, 478, 1_723],
    [13_254, 7_184, 4_022, 11, 0.867747, 642, 'out', 1_631, 289, 289, 1_456],
    [14_098, 6_567, 4_113, 11, 0.8470329, 364, [0.6969697, 'essentials', 1_600, 1_582], 994, 13, 13, 1_369],
    [14_097, 6_259, 3_905, 10, 0.8470329, 346, [0.6969697, 'essentials', 1_600, 1_581], 911, 16, 16, 1_182],
  ],
}

const HEALTHSS_8: RetiredRun = {
  draft: styled('healthss', start(0.08)),
  entered: ['over-funded', 9, 1],
  ruled: ['on-track', 9],
  read: [0, 90, 28, 1_246],
  facts: [16, 253, 0, null, 3.5411488, 64, 'out', 277, 277, 277, 0],
}

const BUDGET_FC: RetiredRun = {
  draft: styled('budget', FC),
  entered: ['borderline', 7, 0.701],
  ruled: ['borderline', 8],
  read: [0, 90, 22, 1_157],
  limits: ['lower', [50_660, 59_600], [43_775, 51_500]],
  facts: [1_648, null, 1_053, 6, 1, 67, 'out', 392, 16, 16, 222],
}

const DATEMIXED: Search = {
  draft: styled('datemixed', G),
  read: [0, 90, 32, 9_516],
  limits: ['essentials', [52_000, 90_000], [47_500, 76_000]],
  entered: [0.007, 0.0188125, 0.04375, 0.078375, 0.126875, 0.18825, 0.258125, 0.3354375, 0.41325, 0.4774375, 0.52175],
  essentials: [0.425, 0.5200625, 0.605375, 0.6815625, 0.7456875, 0.7971875, 0.8415625, 0.8804375, 0.907375, 0.9218125, 0.928375],
  ruled: [0.00725, 0.0176875, 0.0380625, 0.073375, 0.1293125, 0.194875, 0.28175, 0.3705, 0.4940625, 0.6096875, 0.64825],
  facts: [
    [15_638, 5_456, 22, 1, 0.1397043, 9_502, 'out', 15_884, 19, 19, 23],
    [15_473, 5_955, 302, 3, 0.1397043, 9_491, 'out', 15_717, 102, 102, 84],
    [15_215, 6_120, 786, 5, 0.1397043, 9_403, 'out', 15_391, 254, 254, 163],
    [14_812, 6_395, 1_021, 6, 0.1397043, 9_187, 'out', 14_826, 445, 445, 365],
    [14_263, 6_793, 1_204, 6, 0.1397043, 8_700, 'out', 13_931, 652, 652, 691],
    [13_611, 7_169, 1_244, 6, 0.1397043, 8_103, 'out', 12_882, 837, 837, 943],
    [13_289, 7_357, 1_333, 6, 0.1397043, 7_207, 'out', 11_492, 886, 886, 1_264],
    [13_123, 7_292, 1_361, 7, 0.2518392, 6_224, 'out', 10_072, 961, 961, 1_522],
    [13_313, 6_959, 1_464, 7, 0.5490941, 4_887, 'out', 8_095, 619, 619, 1_912],
    [14_609, 6_390, 1_517, 7, 0.713387, 3_635, 'out', 6_245, 76, 76, 2_192],
    [14_548, 6_189, 1_474, 7, 0.7623297, 3_256, 'out', 5_628, 79, 79, 2_103],
  ],
}

const DIP: Search = {
  draft: styled('dip', G),
  read: [0, 90, 33, 9_882],
  entered: [0.8663125, 0.856875, 0.8489375, 0.83975, 0.8339375, 0.8865, 0.9240625, 0.9538125, 0.9720625, 0.9791875, 0.98475],
  essentials: [0.9375625, 0.947875, 0.9548125, 0.9614375, 0.9681875, 0.9736875, 0.9810625, 0.98475, 0.9880625, 0.99125, 0.993875],
  ruled: [0.8715625, 0.859625, 0.838625, 0.8244375, 0.8160625, 0.8770625, 0.92025, 0.9508125, 0.9713125, 0.9800625, 0.9849375],
  facts: [
    [10_960, 8_043, 0, null, 1, 1_154, 'out', 2_055, 48, 48, 132],
    [10_807, 7_863, 0, null, 1, 1_255, 'out', 2_246, 164, 164, 208],
    [11_098, 7_454, 0, null, 1, 1_475, 'out', 2_582, 290, 290, 125],
    [11_583, 7_156, 0, null, 1, 1_624, 'out', 2_809, 373, 373, 128],
    [10_262, 7_374, 0, null, 1, 1_729, 'out', 2_943, 410, 410, 124],
    [11_020, 6_905, 0, null, 1, 1_116, 'out', 1_967, 236, 236, 85],
    [10_396, 6_857, 0, null, 1, 704, [0.7605462, 'none', 1_600, 1_345], 1_276, 137, 137, 76],
    [10_139, 6_610, 0, null, 1, 399, [0.8252455, 'none', 1_600, 1_422], 787, 87, 87, 39],
    [10_320, 5_625, 0, null, 1, 213, [0.8516533, 'none', 1_600, 1_532], 459, 38, 38, 26],
    [10_199, 4_708, 0, null, 1, 144, [0.8583069, 'none', 1_600, 1_560], 319, 10, 10, 24],
    [10_085, 4_465, 0, null, 1, 102, [0.8583069, 'none', 1_600, 1_557], 241, 14, 14, 17],
  ],
}

export const STYLED_RETIRED = {
  higher: {
    name: 'budgetguardrails as shipped',
    answer: retired(WALKED),
    expect: {
      state: 'higher', count: '9 of 10', without: '7 of 10', year: null, enteredYear: null, form: 'typical-limit',
      price: 'The cost is less spending: the middle future spends 85% of your plan when Alex is 90. About 18 of 100 futures fall to your Essential lines, the middle one for 9 years.',
    },
  },
  higherToTop: {
    name: 'retired on Guardrails',
    answer: retired({
      draft: styled('retired', G),
      entered: ['on-track', 9, 0.8805],
      ruled: ['over-funded', 9],
      read: [1, 90, 25, 1_198],
      facts: [1_717, 717, 45, 5, 0.8889019, 4, [0.6548457, 'none', 200, 174], 43, 42, 42, 238],
    }),
    expect: {
      state: 'higher', count: 'better than 9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'typical-low',
      price: 'The cost is less spending: the middle future spends 89% of your plan when Sam is 90. About 10 of 100 futures have a year at 65% or less.',
    },
  },
  higherFloorCeiling: {
    name: 'floorceiling as shipped',
    answer: retired({
      draft: DEV_SEEDS.floorceiling,
      entered: ['on-track', 9, 0.8805],
      ruled: ['over-funded', 9],
      read: [1, 90, 25, 1_198],
      limits: ['lower', [66_300, 78_000], [49_725, 58_500]],
      facts: [1_702, null, 1_125, 7, 1, 9, [0.85, 'lower', 1_126, 1_126], 44, 1, 1, 196],
    }),
    expect: {
      state: 'higher', count: 'better than 9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'cut-limit',
      price: 'The cost is less spending: about 85 of 100 futures take a cut, 56 of them to 85% of your plan, the middle one for 7 years.',
    },
  },
  higherAllCut: {
    name: 'offtracktypical on Guardrails, a 4% start',
    answer: retired({
      draft: styled('offtracktypical', start(0.04)),
      entered: ['off-track', 3, 0.28],
      ruled: ['over-funded', 9],
      read: [1, 90, 25, 1_198],
      limits: ['essentials', [61_200, 102_000], [45_900, 76_500]],
      facts: [2_000, 2_000, 1_737, 9, 0.6149459, 10, [0.6, 'essentials', 1_740, 1_740], 43, 0, 0, 1_397],
    }),
    expect: {
      state: 'higher', count: 'better than 9 of 10', without: '3 of 10', year: null, enteredYear: null, form: 'typical-limit',
      price: 'The cost is less spending: the middle future spends 61% of your plan when Sam is 90. About 87 of 100 futures fall to what can’t be cut, the middle one for 9 years.',
    },
  },
  higherFewAtEssentials: {
    name: 'order on Guardrails',
    answer: retired({
      draft: styled('order', G),
      entered: ['borderline', 7, 0.653],
      ruled: ['on-track', 9],
      read: [1, 90, 24, 1_206],
      limits: ['essentials', [57_600, 96_000], [43_200, 0.75 * 96_000]],
      facts: [1_758, 679, 125, 9, 0.8570598, 23, 'out', 219, 32, 32, 507],
    }),
    expect: {
      state: 'higher', count: '9 of 10', without: '7 of 10', year: null, enteredYear: null, form: 'typical-below',
      price: 'The cost is less spending: the middle future spends 86% of your plan when Sam is 90. About 88 of 100 futures have a year below your plan.',
    },
  },
  /** More than 1 in 10 futures run out with the style, so its caption on Probability opens on them. */
  higherRunOuts: {
    name: 'healthgap on Guardrails',
    answer: retired({
      draft: styled('healthgap', G),
      entered: ['off-track', 6, 0.5815],
      ruled: ['on-track', 9],
      read: [1, 85, 45, 1_293],
      limits: ['essentials', [42_800, 74_000], [32_100, 55_500]],
      facts: [1_801, 1_297, 382, 17.5, 0.8050903, 108, 'out', 268, 69, 69, 638],
    }),
    expect: {
      state: 'higher', count: '9 of 10', without: '6 of 10', year: null, enteredYear: null, form: 'typical-limit',
      price: 'The cost is less spending: the middle future spends 81% of your plan when Sam is 85. About 19 of 100 futures fall to what can’t be cut, the middle one for 18 years.',
    },
  },
  /** 814 of the 1,198 futures its typical share is read over had run out by then, so no typical share is printed. */
  higherHalfRanOut: {
    name: 'paofftrackone on Guardrails',
    answer: retired({
      draft: styled('paofftrackone', G),
      entered: ['off-track', 3, 0.3235],
      ruled: ['off-track', 4],
      read: [1, 90, 25, 1_198],
      limits: ['essentials', [61_200, 102_000], [45_900, 76_500]],
      facts: [1_699, 746, 108, 10, 0.4212966, 814, 'out', 1_186, 175, 175, 342],
    }),
    expect: {
      state: 'higher', count: '4 of 10', without: '3 of 10', year: null, enteredYear: null, form: 'below-cut',
      price: 'The cost is less spending: about 85 of 100 futures have a year below your plan. About 37 of 100 take a cut.',
    },
  },
  /** 716 futures of 2,000 share the 1-in-10 low year (a tie), so the measured count stands in the tenth's place. */
  higherTie: {
    name: 'retired on Guardrails, a 5% start with the skipped raise off',
    answer: retired({
      draft: styled('retired', { ...start(0.05), skipInflationAfterLoss: false }),
      entered: ['on-track', 9, 0.8805],
      ruled: ['over-funded', 9],
      read: [1, 90, 25, 1_198],
      facts: [2_000, 2_000, 51, 11, 0.729, 0, [0.6561, 'none', 716, 716], 4, 3, 3, 238],
    }),
    expect: {
      state: 'higher', count: 'better than 9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'typical-low',
      price: 'The cost is less spending: the middle future spends 73% of your plan when Sam is 90. About 36 of 100 futures have a year at 66% or less.',
    },
  },
  /** By hand: `budget` on Floor and Ceiling, its futures at a limit said to have met both (the record's all met the lower
   *  one). */
  higherBothLimits: {
    name: 'budget on Floor and Ceiling, both limits met',
    answer: retired({ ...BUDGET_FC, over: { limitsMet: 'both' } }),
    expect: {
      state: 'higher', count: '8 of 10', without: '7 of 10', year: null, enteredYear: null, form: 'cut-limit',
      price: 'The cost is less spending: about 82 of 100 futures take a cut, 53 of them to your lower limit or Essential lines, the middle one for 6 years.',
    },
  },
  sameAlike: {
    name: 'healthss on Floor and Ceiling',
    answer: retired({
      draft: styled('healthss', FC),
      entered: ['over-funded', 9, 1],
      ruled: ['over-funded', 9],
      read: [0, 90, 28, 1_246],
      limits: ['lower', [28_900, 34_000], [21_675, 25_500]],
      facts: [1_735, null, 1_270, 10, 1.1354291, 0, [0.85, 'lower', 1_270, 1_270], 0, 0, 0, 0],
    }),
    expect: {
      state: 'same', count: 'better than 9 of 10', without: 'better than 9 of 10', year: null, enteredYear: null, form: 'cut-limit',
      price: 'The cost is less spending: about 87 of 100 futures take a cut, 64 of them to 85% of your plan, the middle one for 10 years.',
    },
  },
  /** 110 futures run out without the style and 120 with it: both print "about 6 of 100". */
  sameUnderOne: {
    name: 'health on Guardrails, an 8% start',
    answer: retired({
      draft: styled('health', start(0.08)),
      entered: ['on-track', 9, 0.945],
      ruled: ['on-track', 9],
      read: [1, 90, 31, 1_141],
      facts: [826, 1_101, 62, 6, 1.0883839, 15, [0.5912335, 'none', 200, 95], 120, 113, 113, 103],
    }),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'below',
      price: 'The cost is less spending: about 41 of 100 futures have a year below your plan.',
    },
  },
  sameFewer: {
    name: 'nc on Guardrails',
    answer: retired({
      draft: styled('nc', G),
      entered: ['on-track', 9, 0.8675],
      ruled: ['on-track', 9],
      read: [1, 90, 25, 1_198],
      facts: [1_718, 714, 45, 5, 0.8889019, 7, [0.6480094, 'none', 200, 169], 60, 54, 54, 259],
    }),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'typical-low',
      price: 'The cost is less spending: the middle future spends 89% of your plan when Sam is 90. About 10 of 100 futures have a year at 65% or less.',
    },
  },
  sameMore: {
    name: 'budget on Guardrails, a 6% start',
    answer: retired({
      draft: styled('budget', start(0.06)),
      entered: ['borderline', 7, 0.701],
      ruled: ['borderline', 7],
      read: [0, 90, 22, 1_157],
      limits: ['essentials', [41_600, 59_600], [38_000, 51_500]],
      facts: [1_189, 312, 118, 8, 0.9467018, 249, 'out', 661, 143, 143, 80],
    }),
    expect: {
      state: 'same', count: '7 of 10', without: '7 of 10', year: null, enteredYear: null, form: 'typical-below',
      price: 'The cost is less spending: the middle future spends 95% of your plan when Alex is 90. About 59 of 100 futures have a year below your plan.',
    },
  },
  /** 1,169 futures take a cut and 740 fall below the plan, so the cut count does not print. */
  sameCutAbovePlan: {
    name: 'healthline on Guardrails, an 8% start',
    answer: retired({
      draft: styled('healthline', start(0.08)),
      entered: ['on-track', 9, 0.949],
      ruled: ['on-track', 9],
      read: [1, 90, 31, 1_141],
      limits: ['essentials', null, [32_100, 55_500]],
      facts: [740, 1_169, 51, 7, 1.125263, 33, [0.5783784, 'essentials', 241, 76], 191, 180, 180, 91],
    }),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'below',
      price: 'The cost is less spending: about 37 of 100 futures have a year below your plan.',
    },
  },
  sameHalfRanOut: {
    name: 'offtracktypical on Guardrails',
    answer: retired({
      draft: styled('offtracktypical', G),
      entered: ['off-track', 3, 0.28],
      ruled: ['off-track', 3],
      read: [1, 90, 25, 1_198],
      limits: ['essentials', [61_200, 102_000], [45_900, 76_500]],
      facts: [1_697, 752, 102, 9, 0.3009436, 945, 'out', 1_333, 170, 170, 277],
    }),
    expect: {
      state: 'same', count: '3 of 10', without: '3 of 10', year: null, enteredYear: null, form: 'below-cut',
      price: 'The cost is less spending: about 85 of 100 futures have a year below your plan. About 38 of 100 take a cut.',
    },
  },
  /** The typical future spends 161% of its plan, and the 1-in-10 future never goes below it. */
  sameNeverBelow: {
    name: 'surplus on Guardrails, a 5% start',
    answer: retired({
      draft: styled('surplus', start(0.05)),
      entered: ['over-funded', 9, 1],
      ruled: ['over-funded', 9],
      read: [1, 90, 25, 1_198],
      facts: [154, 411, 0, null, 1.6088843, 0, null, 0, 0, 0, 0],
    }),
    expect: {
      state: 'same', count: 'better than 9 of 10', without: 'better than 9 of 10', year: null, enteredYear: null, form: 'below',
      price: 'The cost is less spending: about 8 of 100 futures have a year below your plan.',
    },
  },
  /** The essentials sit above the lower limit, so nobody is cut to 85%. */
  sameAtEssentials: {
    name: 'retired on Floor and Ceiling, holding 90% of its spending',
    answer: retired({
      draft: styled('retired', FC, { holdFigureReal: 70_200 }),
      entered: ['on-track', 9, 0.8805],
      ruled: ['on-track', 9],
      read: [1, 90, 25, 1_198],
      limits: ['essentials', [70_200, 78_000], [52_650, 58_500]],
      facts: [1_702, null, 1_336, 9, 1, 25, [0.9, 'essentials', 1_336, 1_336], 98, 1, 1, 142],
    }),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: null, enteredYear: null, form: 'cut-limit',
      price: 'The cost is less spending: about 85 of 100 futures take a cut, 67 of them to what can’t be cut, the middle one for 9 years.',
    },
  },
  lower: {
    name: 'budgetguardrails at an 8% start',
    answer: retired({
      draft: styled('budgetguardrails', start(0.08)),
      entered: ['borderline', 7, 0.701],
      ruled: ['off-track', 4],
      read: [0, 90, 22, 1_157],
      limits: ['essentials', [41_600, 59_600], [38_000, 51_500]],
      facts: [433, 396, 71, 5, 0.3667804, 765, 'out', 1_207, 620, 620, 11],
    }),
    expect: { state: 'lower', count: '4 of 10', without: '7 of 10', year: null, enteredYear: null, form: null, price: null },
  },
  ceiling: {
    name: 'healthss on Guardrails, an 8% start',
    answer: retired(HEALTHSS_8),
    expect: { state: 'ceiling', count: '9 of 10', without: 'better than 9 of 10', year: null, enteredYear: null, form: null, price: null },
  },
  /** By hand: 50 futures run out without the style and 55 with it. Both print "about 3 of 100", and the counts part between
   *  them. */
  ceilingFew: {
    name: 'healthss on Guardrails, an 8% start, 50 run-outs against 55',
    answer: retired({ ...HEALTHSS_8, entered: ['over-funded', 9, 0.975], over: { runOuts: 55, runOutsPastCutAge: 55, lostFutures: 10, lostFuturesAbovePlan: 10, savedFutures: 5, savedBelowPlan: 5 } }),
    expect: { state: 'ceiling', count: '9 of 10', without: 'better than 9 of 10', year: null, enteredYear: null, form: null, price: null },
  },
  /** Every future runs out both ways and no funded year sits below the plan, so nothing is owed. */
  failing: {
    name: 'failing on Guardrails',
    answer: retired({
      draft: styled('failing', G),
      entered: ['already-failing', 0, 0],
      ruled: ['already-failing', 0],
      read: [0, 90, 18, 1_297],
      facts: [0, 0, 0, null, 0.1481864, 1_297, 'out', 2_000, 0, 0, 0],
    }),
    expect: { state: 'same', count: '0 of 10', without: '0 of 10', year: null, enteredYear: null, form: null, price: null },
  },
} as const satisfies Record<string, StyledAnswer>

/** Each retired household's words, as read before 2026-12-19's price rate: the lead every host but Snapshot prints, and the price beside the folder tabs (the full voice is
 *  each fixture's own `expect.price`). Typed by hand. */
export const RETIRED_SAID: Record<keyof typeof STYLED_RETIRED, { readonly lead: string; readonly row: string | null }> = {
  higher: {
    lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.',
    row: 'Less spending: typically 85% of plan in 2048. About 18 of 100 fall to your essentials.',
  },
  higherToTop: {
    lead: 'Well on track with your Guardrails: your money lasts in better than 9 of 10 futures. Without it, 9 of 10.',
    row: 'Less spending: typically 89% of plan in 2051. About 10 of 100 fall to 65% or less.',
  },
  higherFloorCeiling: {
    lead: 'Well on track with your Floor and Ceiling: your money lasts in better than 9 of 10 futures. Without it, 9 of 10.',
    row: 'Less spending: about 85 of 100 take a cut, 56 of them to 85% of plan.',
  },
  higherAllCut: {
    lead: 'Well on track with your Guardrails: your money lasts in better than 9 of 10 futures. Without it, 3 of 10.',
    row: 'Less spending: typically 61% of plan in 2051. About 87 of 100 fall to what can’t be cut.',
  },
  higherFewAtEssentials: {
    lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 7 of 10.',
    row: 'Less spending: typically 86% of plan in 2050. About 88 of 100 have a year below plan.',
  },
  higherRunOuts: {
    lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures. Without it, 6 of 10.',
    row: 'Less spending: typically 81% of plan in 2071. About 19 of 100 fall to what can’t be cut.',
  },
  higherHalfRanOut: {
    lead: 'Off track with your Guardrails: your money lasts in 4 of 10 futures. Without it, 3 of 10.',
    row: 'Less spending: about 85 of 100 have a year below plan. About 37 of 100 take a cut.',
  },
  higherTie: {
    lead: 'Well on track with your Guardrails: your money lasts in better than 9 of 10 futures. Without it, 9 of 10.',
    row: 'Less spending: typically 73% of plan in 2051. About 36 of 100 fall to 66% or less.',
  },
  higherBothLimits: {
    lead: 'Borderline with your Floor and Ceiling: your money lasts in 8 of 10 futures. Without it, 7 of 10.',
    row: 'Less spending: about 82 of 100 take a cut, 53 of them to your lowest spending.',
  },
  sameAlike: {
    lead: 'Well on track with your Floor and Ceiling: your money lasts in better than 9 of 10 futures, the same as without it.',
    row: 'Less spending: about 87 of 100 take a cut, 64 of them to 85% of plan.',
  },
  sameUnderOne: {
    lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures, the same as without it.',
    row: 'Less spending: about 41 of 100 have a year below plan.',
  },
  sameFewer: {
    lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures, as without it. But about 10 fewer of 100 run out.',
    row: 'Less spending: typically 89% of plan in 2051. About 10 of 100 fall to 65% or less.',
  },
  sameMore: {
    lead: 'Borderline with your Guardrails: your money lasts in 7 of 10 futures, as without it. But about 3 more of 100 run out.',
    row: 'Less spending: typically 95% of plan in 2048. About 59 of 100 have a year below plan.',
  },
  sameCutAbovePlan: {
    lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures, as without it. But about 5 more of 100 run out.',
    row: 'Less spending: about 37 of 100 have a year below plan.',
  },
  sameHalfRanOut: {
    lead: 'Off track with your Guardrails: your money lasts in 3 of 10 futures, as without it. But about 5 fewer of 100 run out.',
    row: 'Less spending: about 85 of 100 have a year below plan. About 38 of 100 take a cut.',
  },
  sameNeverBelow: {
    lead: 'Well on track with your Guardrails: your money lasts in better than 9 of 10 futures, the same as without it.',
    row: 'Less spending: about 8 of 100 have a year below plan.',
  },
  sameAtEssentials: {
    lead: 'On track with your Floor and Ceiling: your money lasts in 9 of 10 futures, as without it. But about 7 fewer of 100 run out.',
    row: 'Less spending: about 85 of 100 take a cut, 67 of them to what can’t be cut.',
  },
  lower: { lead: 'Off track with your Guardrails: your money lasts in 4 of 10 futures. Without it, 7 of 10.', row: null },
  ceiling: { lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures. About 14 more of 100 run out than without it.', row: null },
  ceilingFew: { lead: 'On track with your Guardrails: your money lasts in 9 of 10 futures. A few more run out than without it: fewer than 1 of 100.', row: null },
  failing: { lead: 'Runs out soon with your Guardrails: your money lasts in 0 of 10 futures, the same as without it.', row: null },
}

export const STYLED_WORKING = {
  sooner: {
    name: 'dateguardrails as shipped',
    answer: search(WALKED_WORKING),
    expect: {
      state: 'sooner', count: '9 of 10', without: '8 of 10', year: 2033, enteredYear: 2035, form: 'typical-limit',
      price: 'The cost is less spending: the middle future spends 86% of your plan when Alex is 90. About 26 of 100 futures fall to your Essential lines, the middle one for 11 years.',
    },
  },
  soonerFloorCeiling: {
    name: 'datefloorceiling as shipped',
    answer: search({
      draft: DEV_SEEDS.datefloorceiling,
      read: [0, 90, 32, 9_516],
      limits: ['lower', [56_100, 66_000], [48_450, 57_000]],
      entered: [0.24025, 0.3345625, 0.425625, 0.509625, 0.59025, 0.6608125, 0.722125, 0.778125, 0.825125, 0.853125, 0.8701875],
      essentials: [0.7863125, 0.8318125, 0.86875, 0.89675, 0.9196875, 0.9374375, 0.9515, 0.9639375, 0.973875, 0.978625, 0.98],
      ruled: [0.2500625, 0.37575, 0.4895625, 0.585375, 0.6711875, 0.74225, 0.8010625, 0.84725, 0.8825625, 0.9040625, 0.9126875],
      facts: [
        [12_548, null, 8_538, 9, 0.1862724, 7_429, 'out', 11_999, 197, 197, 354],
        [12_680, null, 8_773, 9, 0.1892349, 6_137, 'out', 9_988, 154, 154, 813],
        [12_826, null, 8_964, 9, 0.6754148, 4_869, 'out', 8_167, 118, 118, 1_141],
        [12_906, null, 9_093, 10, 0.8655341, 3_804, 'out', 6_634, 98, 98, 1_310],
        [13_014, null, 9_292, 9, 1, 2_924, 'out', 5_261, 62, 62, 1_357],
        [13_202, null, 9_470, 9, 1, 2_206, 'out', 4_124, 49, 49, 1_352],
        [13_324, null, 9_603, 9, 1, 1_648, 'out', 3_183, 49, 49, 1_312],
        [13_455, null, 9_667, 9, 1, 1_147, 'out', 2_444, 33, 33, 1_139],
        [13_499, null, 9_698, 9, 1, 807, 'out', 1_879, 40, 40, 959],
        [13_522, null, 9_690, 9, 1, 630, [0.85, 'lower', 1_600, 1_511], 1_535, 34, 34, 849],
        [13_448, null, 9_604, 8, 1, 549, [0.85, 'lower', 1_600, 1_513], 1_397, 37, 37, 717],
      ],
    }),
    expect: {
      state: 'sooner', count: '9 of 10', without: '8 of 10', year: 2034, enteredYear: 2035, form: 'cut-limit',
      price: 'The cost is less spending: about 84 of 100 futures take a cut, 61 of them to 85% of your plan, the middle one for 9 years.',
    },
  },
  /** The typical future spends 100% of its plan, and every future is cut. */
  soonerEveryFuture: {
    name: 'dateloan on Guardrails, a 4% start',
    answer: search({
      draft: styled('dateloan', start(0.04)),
      read: [0, 90, 33, 9_882],
      entered: [0.8415, 0.837, 0.833375, 0.831375, 0.8295, 0.8865, 0.9240625, 0.9538125, 0.9720625, 0.9791875, 0.98475],
      essentials: [0.928125, 0.9411875, 0.951375, 0.9594375, 0.966875, 0.9736875, 0.9810625, 0.98475, 0.9880625, 0.99125, 0.993875],
      ruled: [0.8785, 0.8925, 0.87, 0.8715625, 0.8755, 0.9093125, 0.941625, 0.9643125, 0.979125, 0.984125, 0.9884375],
      facts: [
        [16_000, 16_000, 0, null, 1, 1_110, 'out', 1_944, 0, 0, 592],
        [16_000, 16_000, 0, null, 1, 949, 'out', 1_720, 0, 0, 888],
        [15_974, 15_972, 0, null, 1, 1_205, 'out', 2_080, 3, 3, 589],
        [15_879, 15_819, 0, null, 1, 1_187, 'out', 2_055, 2, 2, 645],
        [15_995, 15_994, 0, null, 1, 1_140, 'out', 1_992, 0, 0, 736],
        [15_827, 15_764, 0, null, 1, 832, [0.6632671, 'none', 1_600, 1_600], 1_451, 0, 0, 365],
        [15_720, 15_627, 0, null, 1, 512, [0.6844916, 'none', 1_600, 1_599], 934, 0, 0, 281],
        [15_555, 15_435, 0, null, 1, 272, [0.6844916, 'none', 1_600, 1_600], 571, 1, 1, 169],
        [9_874, 10_415, 0, null, 1, 151, [0.7063953, 'none', 1_600, 1_598], 334, 1, 1, 114],
        [9_348, 9_686, 0, null, 1, 103, [0.7119141, 'none', 1_600, 1_598], 254, 1, 1, 80],
        [8_762, 8_924, 0, null, 1, 78, [0.7119141, 'none', 1_600, 1_598], 185, 1, 1, 60],
      ],
    }),
    expect: {
      state: 'sooner', count: '9 of 10', without: '8 of 10', year: 2026, enteredYear: 2031, form: 'below-cut',
      price: 'The cost is less spending: every future has a year below your plan. Every future takes a cut.',
    },
  },
  /** By hand: `dip` below, its plan as entered missing 2031 and 2032 (the record clears them). A date the style brings
   *  sooner, past earlier years of its own that clear. */
  soonerEarlier: {
    name: 'dip on Guardrails, dated later without it',
    answer: search({ ...DIP, entered: DIP.entered.map((lasts, offset) => (offset === 5 || offset === 6 ? 0.84 : lasts)) }),
    expect: {
      state: 'sooner', count: '9 of 10', without: '8 of 10', year: 2031, enteredYear: 2033, form: 'below-cut',
      price: 'The cost is less spending: about 69 of 100 futures have a year below your plan. About 43 of 100 take a cut.',
    },
  },
  /** A date of today whose two counts differ. */
  sameToday: {
    name: 'date65 on Guardrails',
    answer: search({
      draft: styled('date65', G),
      read: [1, 90, 25, 9_592],
      entered: [0.922875, 0.93775, 0.9480625, 0.954125, 0.9605625, 0.965625, 0.96925, 0.9725625, 0.9759375, 0.979, 0.9813125],
      ruled: [0.996375, 0.9964375, 0.9985, 0.9980625, 0.9983125, 0.9978125, 0.9975, 0.9979375, 0.9978125, 0.997375, 0.996875],
      facts: [
        [13_183, 10_402, 1_448, 7, 0.8504159, 2, [0.6032379, 'none', 1_632, 1_613], 58, 29, 29, 1_205],
        [13_039, 9_980, 1_399, 7, 0.8477229, 4, [0.6048763, 'none', 1_600, 1_581], 57, 26, 26, 965],
        [14_100, 8_996, 1_403, 7, 0.8195758, 0, [0.6079507, 'none', 1_600, 1_599], 24, 1, 1, 808],
        [13_979, 8_754, 1_319, 7, 0.8207684, 1, [0.6096018, 'none', 1_600, 1_598], 31, 2, 2, 705],
        [14_098, 8_352, 1_241, 7, 0.8229605, 2, [0.6143644, 'none', 1_600, 1_600], 27, 0, 0, 604],
        [14_349, 7_928, 1_134, 7, 0.825612, 2, [0.6191641, 'none', 1_600, 1_600], 35, 1, 1, 516],
        [14_565, 7_470, 965, 7, 0.8271806, 1, [0.6274051, 'none', 1_600, 1_599], 40, 1, 1, 453],
        [14_840, 6_939, 851, 7, 0.8404668, 5, [0.6374825, 'none', 1_600, 1_599], 33, 2, 2, 408],
        [15_084, 6_365, 690, 7, 0.8470329, 5, [0.6492406, 'none', 1_600, 1_600], 35, 1, 1, 351],
        [14_577, 5_818, 550, 7, 0.8673617, 8, [0.6669241, 'none', 1_600, 1_600], 42, 0, 0, 294],
        [14_713, 5_044, 429, 9, 0.8673617, 2, [0.6860967, 'none', 1_600, 1_599], 50, 0, 0, 249],
      ],
    }),
    expect: {
      state: 'same', count: 'better than 9 of 10', without: '9 of 10', year: 2026, enteredYear: 2026, form: 'typical-low',
      price: 'The cost is less spending: the middle future spends 85% of your plan when Sam is 90. About 10 of 100 futures have a year at 60% or less.',
    },
  },
  sameEveryFuture: {
    name: 'datefixed on Guardrails, a 6% start',
    answer: search({
      draft: styled('datefixed', start(0.06)),
      read: [0, 90, 33, 9_882],
      entered: [0.951875, 0.94375, 0.935625, 0.926125, 0.9193125, 0.9506875, 0.9695, 0.980875, 0.9888125, 0.99125, 0.992875],
      essentials: [0.983375, 0.986375, 0.989125, 0.99025, 0.9925, 0.994125, 0.995125, 0.9954375, 0.9960625, 0.99675, 0.997375],
      ruled: [0.965875, 0.96925, 0.9651875, 0.955875, 0.9561875, 0.9690625, 0.9781875, 0.98675, 0.9920625, 0.993125, 0.994625],
      facts: [
        [16_000, 16_000, 0, null, 1, 308, [0.6844916, 'none', 3_521, 3_521], 546, 0, 0, 224],
        [15_073, 14_586, 0, null, 1, 263, [0.6844916, 'none', 1_600, 1_597], 492, 0, 0, 408],
        [14_084, 13_202, 0, null, 1, 320, [0.6844916, 'none', 1_600, 1_594], 557, 1, 1, 474],
        [13_380, 11_985, 0, null, 1, 414, [0.6844916, 'none', 1_600, 1_597], 706, 1, 1, 477],
        [15_698, 15_573, 0, null, 1, 410, [0.6844916, 'none', 1_600, 1_600], 701, 0, 0, 590],
        [14_351, 13_894, 0, null, 1, 304, [0.6844916, 'none', 1_600, 1_600], 495, 0, 0, 294],
        [13_772, 13_243, 0, null, 1, 205, [0.6844916, 'none', 1_600, 1_600], 349, 1, 1, 140],
        [13_160, 12_441, 0, null, 1, 118, [0.6898392, 'none', 1_600, 1_600], 212, 0, 0, 94],
        [3_881, 5_642, 0, null, 1.1539459, 73, [0.872093, 'none', 1_600, 1_587], 127, 2, 2, 54],
        [3_555, 4_861, 0, null, 1.1816406, 55, [0.8789062, 'none', 1_600, 1_590], 110, 2, 2, 32],
        [3_254, 3_667, 0, null, 1.2105374, 40, [0.8789063, 'none', 1_600, 1_593], 86, 0, 0, 28],
      ],
    }),
    expect: {
      state: 'same', count: 'better than 9 of 10', without: 'better than 9 of 10', year: 2026, enteredYear: 2026, form: 'below-low',
      price: 'The cost is less spending: every future has a year below your plan, about 22 of 100 at 68% or less.',
    },
  },
  /** One count both ways, and 1 fewer of 100 run out without the style. Two earlier years clear and then dip. */
  sameFewer: {
    name: 'dip on Guardrails',
    answer: search(DIP),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: 2031, enteredYear: 2031, form: 'below-cut',
      price: 'The cost is less spending: about 69 of 100 futures have a year below your plan. About 43 of 100 take a cut.',
    },
  },
  sameMore: {
    name: 'dip on Floor and Ceiling',
    answer: search({
      draft: styled('dip', FC),
      read: [0, 90, 33, 9_882],
      limits: ['lower', [66_300, 78_000], null],
      entered: [0.8663125, 0.856875, 0.8489375, 0.83975, 0.8339375, 0.8865, 0.9240625, 0.9538125, 0.9720625, 0.9791875, 0.98475],
      essentials: [0.9375625, 0.947875, 0.9548125, 0.9614375, 0.9681875, 0.9736875, 0.9810625, 0.98475, 0.9880625, 0.99125, 0.993875],
      ruled: [0.8785625, 0.871625, 0.8606875, 0.853, 0.847, 0.8956875, 0.93175, 0.957875, 0.9754375, 0.9813125, 0.986375],
      facts: [
        [10_895, null, 6_052, 2, 1, 1_103, 'out', 1_943, 27, 27, 223],
        [10_820, null, 6_046, 2, 1, 1_178, 'out', 2_054, 22, 22, 258],
        [10_652, null, 5_999, 2, 1, 1_284, 'out', 2_229, 34, 34, 222],
        [10_631, null, 5_932, 2, 1, 1_371, 'out', 2_352, 12, 12, 224],
        [10_672, null, 5_967, 2, 1, 1_442, 'out', 2_448, 10, 10, 219],
        [10_811, null, 6_062, 2, 1, 945, 'out', 1_669, 7, 7, 154],
        [10_811, null, 6_014, 2, 1, 594, [0.85, 'lower', 1_600, 1_450], 1_092, 2, 2, 125],
        [10_931, null, 6_071, 2, 1, 336, [0.85, 'lower', 1_600, 1_504], 674, 6, 6, 71],
        [10_897, null, 5_961, 2, 1, 182, [0.85, 'lower', 1_600, 1_552], 393, 6, 6, 60],
        [10_905, null, 6_092, 2, 1, 132, [0.85, 'lower', 1_600, 1_559], 299, 4, 4, 38],
        [10_944, null, 6_038, 2, 1, 89, [0.85, 'lower', 1_600, 1_575], 218, 3, 3, 29],
      ],
    }),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: 2031, enteredYear: 2031, form: 'cut-limit',
      price: 'The cost is less spending: about 68 of 100 futures take a cut, 38 of them to 85% of your plan, the middle one for 2 years.',
    },
  },
  /** One count both ways and run-outs that print alike. */
  sameAlike: {
    name: 'daterising on Floor and Ceiling',
    answer: search({
      draft: styled('daterising', FC),
      read: [0, 90, 33, 9_882],
      limits: ['lower', [68317.65, 80373.71, 68993.51, 81168.84], [55692.54, 65520.63, 55995.13, 65876.63]],
      entered: [0.7266875, 0.7194375, 0.7146875, 0.71375, 0.711625, 0.7831875, 0.8335, 0.8775, 0.9154375, 0.936, 0.952],
      essentials: [0.84175, 0.8610625, 0.8756875, 0.8898125, 0.9039375, 0.915875, 0.9293125, 0.9411875, 0.9528125, 0.9653125, 0.9750625],
      ruled: [0.7411875, 0.7336875, 0.7270625, 0.7239375, 0.7230625, 0.790625, 0.840875, 0.883125, 0.919875, 0.9394375, 0.9546875],
      facts: [
        [10_894, null, 6_051, 2, 1, 2_397, 'out', 4_141, 56, 56, 288],
        [10_816, null, 6_045, 2, 1, 2_493, 'out', 4_261, 55, 55, 283],
        [10_645, null, 5_996, 2, 1, 2_548, 'out', 4_367, 51, 51, 249],
        [10_628, null, 5_929, 2, 1, 2_573, 'out', 4_417, 47, 47, 210],
        [10_665, null, 5_963, 2, 1, 2_604, 'out', 4_431, 28, 28, 211],
        [10_803, null, 6_061, 2, 1, 1_920, 'out', 3_350, 33, 33, 152],
        [10_807, null, 6_012, 2, 1, 1_416, 'out', 2_546, 21, 21, 139],
        [10_923, null, 6_065, 2, 1, 990, 'out', 1_870, 23, 23, 113],
        [10_891, null, 5_956, 2, 1, 615, [0.85, 'lower', 1_600, 1_393], 1_282, 25, 25, 96],
        [10_899, null, 6_088, 2, 1, 446, [0.85, 'lower', 1_600, 1_436], 969, 19, 19, 74],
        [10_940, null, 6_036, 2, 1, 307, [0.85, 'lower', 1_600, 1_496], 725, 15, 15, 58],
      ],
    }),
    expect: {
      state: 'same', count: '9 of 10', without: '9 of 10', year: 2033, enteredYear: 2033, form: 'cut-limit',
      price: 'The cost is less spending: about 68 of 100 futures take a cut, 38 of them to 85% of your plan, the middle one for 2 years.',
    },
  },
  later: {
    name: 'date65 on Guardrails, an 8% start',
    answer: search({
      draft: styled('date65', start(0.08)),
      read: [1, 90, 25, 9_592],
      entered: [0.922875, 0.93775, 0.9480625, 0.954125, 0.9605625, 0.965625, 0.96925, 0.9725625, 0.9759375, 0.979, 0.9813125],
      ruled: [0.976125, 0.8594375, 0.722875, 0.759, 0.792875, 0.8249375, 0.854125, 0.881375, 0.9055, 0.9248125, 0.9416875],
      facts: [
        [8_426, 9_706, 838, 7, 1.0127367, 45, [0.6230486, 'none', 1_632, 1_351], 382, 297, 297, 1_149],
        [4_486, 8_247, 345, 6, 1.2582293, 798, 'out', 2_249, 1_931, 1_931, 678],
        [1_998, 3_924, 171, 8, 1.4545795, 2_436, 'out', 4_434, 3_753, 3_753, 150],
        [1_764, 3_281, 138, 8.5, 1.5463388, 1_970, 'out', 3_856, 3_248, 3_248, 126],
        [1_516, 2_668, 110, 8, 1.6112253, 1_638, 'out', 3_314, 2_778, 2_778, 95],
        [1_363, 2_092, 83, 8, 1.6641389, 1_284, 'out', 2_801, 2_320, 2_320, 69],
        [1_192, 1_611, 51, 9, 1.67714, 1_010, 'out', 2_334, 1_889, 1_889, 47],
        [1_077, 1_255, 30, 9, 1.5994453, 755, 'out', 1_898, 1_503, 1_503, 44],
        [964, 929, 21, 7, 1.5005705, 558, [0.7197441, 'none', 1_600, 233], 1_512, 1_160, 1_160, 33],
        [805, 691, 12, 10, 1.3968948, 408, [0.9220093, 'none', 1_600, 540], 1_203, 894, 894, 27],
        [679, 475, 10, 8, 1.300382, 285, null, 933, 657, 657, 23],
      ],
    }),
    expect: { state: 'later', count: '9 of 10', without: 'better than 9 of 10', year: 2032, enteredYear: 2026, form: null, price: null },
  },
  /** A later date whose counts are even, so it owes a price, and no earlier year clears. */
  laterEven: {
    name: 'tablewidest on Guardrails, an 8% start',
    answer: search({
      draft: styled('tablewidest', start(0.08)),
      read: [1, 90, 36, 9_153],
      limits: ['essentials', [136_800, 228_000], [102_600, 0.75 * 228_000]],
      entered: [0.526875, 0.603375, 0.6671875, 0.722375, 0.771625, 0.8133125, 0.85075, 0.8799375, 0.9021875, 0.923625, 0.936625],
      ruled: [0.49375, 0.5923125, 0.6589375, 0.7185, 0.7596875, 0.793125, 0.8290625, 0.8555625, 0.8770625, 0.8959375, 0.909125],
      facts: [
        [10_742, 12_151, 5_861, 12, 0.3668991, 4_935, 'out', 8_100, 3_318, 3_318, 2_788],
        [10_177, 12_259, 5_001, 13, 0.6, 3_876, 'out', 6_523, 2_893, 2_893, 2_716],
        [9_509, 12_217, 4_317, 13, 0.6253518, 3_152, 'out', 5_457, 2_627, 2_627, 2_495],
        [8_732, 12_166, 3_620, 13, 0.7419279, 2_505, 'out', 4_504, 2_377, 2_377, 2_315],
        [7_923, 11_915, 3_003, 13, 0.8542548, 2_032, 'out', 3_845, 2_220, 2_220, 2_029],
        [7_104, 11_551, 2_462, 13, 0.9690987, 1_630, 'out', 3_310, 2_043, 2_043, 1_720],
        [6_362, 10_984, 2_018, 13, 1.0924427, 1_289, 'out', 2_735, 1_799, 1_799, 1_452],
        [5_709, 10_279, 1_625, 13, 1.203842, 1_018, 'out', 2_311, 1_595, 1_595, 1_205],
        [5_031, 9_442, 1_299, 13, 1.3056722, 795, 'out', 1_967, 1_429, 1_429, 1_027],
        [4_502, 8_573, 1_071, 12, 1.4025776, 625, 'out', 1_665, 1_242, 1_242, 799],
        [3_981, 7_559, 815, 12, 1.5060062, 490, [0.6, 'essentials', 1_600, 547], 1_454, 1_119, 1_119, 679],
      ],
    }),
    expect: {
      state: 'later', count: '9 of 10', without: '9 of 10', year: 2033, enteredYear: 2032, form: 'below-limit',
      price: 'The cost is less spending: about 36 of 100 futures have a year below your plan. About 10 of 100 fall to what can’t be cut, the middle one for 13 years.',
    },
  },
  onlyWith: {
    name: 'datesavedrisen on Guardrails',
    answer: search({
      draft: styled('datesavedrisen', G),
      read: [0, 90, 32, 9_180],
      limits: ['essentials', [54_000, 90_000], [40_500, 67_500]],
      entered: [0.1898125, 0.2895625, 0.384375, 0.4779375, 0.562625, 0.63975, 0.7016875, 0.75475, 0.7943125, 0.8273125, 0.8490625],
      ruled: [0.20475, 0.373125, 0.5110625, 0.618875, 0.7054375, 0.7774375, 0.833375, 0.886, 0.905125, 0.94225, 0.947875],
      facts: [
        [14_329, 9_054, 4_105, 9, 0.3054508, 7_891, 'out', 12_724, 1_270, 1_270, 1_509],
        [14_098, 9_998, 3_903, 12, 0.3054508, 6_158, 'out', 10_030, 1_465, 1_465, 2_802],
        [13_893, 10_679, 4_031, 13, 0.6, 4_680, 'out', 7_823, 1_369, 1_369, 3_396],
        [13_601, 11_010, 3_966, 13, 0.6, 3_629, 'out', 6_098, 1_257, 1_257, 3_512],
        [13_376, 11_271, 3_904, 13, 0.6548457, 2_723, 'out', 4_713, 1_047, 1_047, 3_332],
        [13_241, 11_207, 3_742, 13, 0.7213784, 2_014, 'out', 3_561, 846, 846, 3_049],
        [13_150, 11_063, 3_644, 13, 0.7671691, 1_462, 'out', 2_666, 662, 662, 2_769],
        [13_157, 10_695, 3_442, 13, 0.8058908, 935, 'out', 1_824, 372, 372, 2_472],
        [12_996, 10_324, 3_246, 13, 0.8189088, 776, [0.6, 'essentials', 1_600, 1_299], 1_518, 303, 303, 2_076],
        [13_448, 9_541, 3_074, 12, 0.8189088, 446, [0.6, 'essentials', 1_600, 1_533], 924, 56, 56, 1_895],
        [13_520, 9_147, 2_892, 12, 0.8271806, 388, [0.6, 'essentials', 1_600, 1_538], 834, 49, 49, 1_630],
      ],
    }),
    expect: {
      state: 'only-with', count: '9 of 10', without: '8 of 10', year: 2033, enteredYear: 2036, form: 'typical-limit',
      price: 'The cost is less spending: the middle future spends 81% of your plan when Alex is 90. About 22 of 100 futures fall to what can’t be cut, the middle one for 13 years.',
    },
  },
  /** The style's date is the last year B9 tries. */
  onlyWithEdge: {
    name: 'datesavedtypedmoved on Floor and Ceiling',
    answer: search({
      draft: styled('datesavedtypedmoved', FC),
      read: [0, 90, 32, 9_180],
      limits: ['lower', [89_250, 105_000], [66937.5, 78_750]],
      entered: [0.092375, 0.1713125, 0.2595625, 0.34675, 0.4443125, 0.5323125, 0.6159375, 0.68175, 0.73125, 0.775, 0.8055625],
      ruled: [0.0764375, 0.16825, 0.27925, 0.3909375, 0.5041875, 0.5998125, 0.68225, 0.75075, 0.7966875, 0.8351875, 0.8595625],
      facts: [
        [12_102, null, 9_013, 5, 0.261815, 8_696, 'out', 14_777, 323, 323, 68],
        [12_388, null, 9_472, 6, 0.261815, 7_927, 'out', 13_308, 294, 294, 245],
        [12_615, null, 9_839, 7, 0.261815, 6_916, 'out', 11_532, 228, 228, 543],
        [12_807, null, 10_040, 8, 0.261815, 5_840, 'out', 9_745, 162, 162, 869],
        [13_038, null, 10_449, 9, 0.354631, 4_798, 'out', 7_933, 133, 133, 1_091],
        [13_283, null, 10_791, 9, 0.85, 3_846, 'out', 6_403, 118, 118, 1_198],
        [13_458, null, 10_986, 9, 0.85, 3_011, 'out', 5_084, 104, 104, 1_165],
        [13_563, null, 11_088, 10, 0.8927418, 2_343, 'out', 3_988, 69, 69, 1_173],
        [13_555, null, 11_072, 10, 0.9361197, 1_865, 'out', 3_253, 54, 54, 1_101],
        [13_589, null, 11_122, 10, 0.9565592, 1_478, 'out', 2_637, 46, 46, 1_009],
        [13_550, null, 11_103, 9, 0.975968, 1_236, 'out', 2_247, 37, 37, 901],
      ],
    }),
    expect: {
      state: 'only-with', count: '9 of 10', without: '8 of 10', year: 2036, enteredYear: 2036, form: 'cut-limit',
      price: 'The cost is less spending: about 85 of 100 futures take a cut, 69 of them to 85% of your plan, the middle one for 9 years.',
    },
  },
  /** The last year B9 tries again, past four earlier years that clear. */
  onlyWithEarlier: {
    name: 'datesavedfourbuckets on Guardrails, a 6% start',
    answer: search({
      draft: styled('datesavedfourbuckets', start(0.06)),
      read: [0, 90, 32, 9_180],
      limits: ['essentials', [63_000, 105_000], [47_250, 78_750]],
      entered: [0.1334375, 0.211, 0.291375, 0.3708125, 0.4546875, 0.530875, 0.6036875, 0.6651875, 0.7095625, 0.748125, 0.778125],
      ruled: [0.5476875, 0.6033125, 0.6666875, 0.7514375, 0.8095625, 0.8569375, 0.893125, 0.880375, 0.899625, 0.836625, 0.852],
      facts: [
        [16_000, 16_000, 8_345, 12, 0.6, 4_259, 'out', 7_237, 57, 57, 6_685],
        [15_919, 15_774, 7_594, 12, 0.6, 3_702, 'out', 6_347, 160, 160, 6_437],
        [15_660, 15_235, 7_134, 13, 0.606708, 2_962, 'out', 5_333, 227, 227, 6_232],
        [15_518, 15_318, 7_352, 13, 0.6605864, 2_101, 'out', 3_977, 190, 190, 6_280],
        [15_125, 14_905, 6_820, 13, 0.7092993, 1_504, 'out', 3_047, 177, 177, 5_855],
        [14_591, 14_344, 6_165, 13, 0.7532752, 1_070, 'out', 2_289, 161, 161, 5_378],
        [14_071, 13_869, 5_774, 12, 0.7740115, 742, 'out', 1_710, 127, 127, 4_758],
        [11_713, 11_883, 3_689, 12, 0.8566592, 753, 'out', 1_914, 338, 338, 3_781],
        [11_013, 11_210, 3_360, 12, 0.8885729, 562, 'out', 1_606, 314, 314, 3_355],
        [7_897, 7_851, 1_804, 10, 1.0086007, 1_007, 'out', 2_614, 761, 761, 2_177],
        [7_246, 7_103, 1_552, 10, 1.0542453, 851, 'out', 2_368, 741, 741, 1_923],
      ],
    }),
    expect: {
      state: 'only-with', count: '9 of 10', without: '8 of 10', year: 2036, enteredYear: 2036, form: 'below-cut',
      price: 'The cost is less spending: about 45 of 100 futures have a year below your plan. About 44 of 100 take a cut.',
    },
  },
  /** As entered only the essentials have a date (2033); the style finds one on the full budget. */
  onlyWithEssentials: {
    name: 'datemixed on Guardrails, a 4% start',
    answer: search({
      draft: styled('datemixed', start(0.04)),
      read: [0, 90, 32, 9_516],
      limits: ['essentials', [52_000, 90_000], [47_500, 76_000]],
      entered: [0.007, 0.0188125, 0.04375, 0.078375, 0.126875, 0.18825, 0.258125, 0.3354375, 0.41325, 0.4774375, 0.52175],
      essentials: [0.425, 0.5200625, 0.605375, 0.6815625, 0.7456875, 0.7971875, 0.8415625, 0.8804375, 0.907375, 0.9218125, 0.928375],
      ruled: [0.230375, 0.335, 0.43075, 0.520875, 0.608125, 0.6923125, 0.75875, 0.8091875, 0.8505, 0.853125, 0.866],
      facts: [
        [16_000, 16_000, 15_956, 14, 0.1397043, 7_409, 'out', 12_314, 0, 0, 3_574],
        [16_000, 16_000, 15_478, 15, 0.1397043, 6_348, 'out', 10_640, 0, 0, 5_059],
        [16_000, 16_000, 14_911, 15, 0.280394, 5_346, 'out', 9_108, 0, 0, 6_192],
        [16_000, 16_000, 14_420, 15, 0.5777778, 4_364, 'out', 7_666, 2, 2, 7_082],
        [16_000, 16_000, 14_004, 15, 0.625, 3_483, 'out', 6_270, 2, 2, 7_702],
        [15_999, 15_998, 13_467, 15, 0.625, 2_661, 'out', 4_923, 2, 2, 8_067],
        [15_995, 15_984, 12_782, 15, 0.625, 2_048, 'out', 3_860, 3, 3, 8_013],
        [15_977, 15_925, 12_125, 15, 0.625, 1_514, 'out', 3_053, 1, 1, 7_581],
        [15_807, 15_514, 9_695, 14, 0.625, 1_137, 'out', 2_392, 2, 2, 6_998],
        [15_007, 13_292, 6_477, 11, 0.6700163, 973, 'out', 2_350, 10, 10, 6_021],
        [14_730, 12_817, 6_120, 11, 0.6792357, 840, 'out', 2_144, 18, 18, 5_526],
      ],
    }),
    expect: {
      state: 'only-with', count: '9 of 10', without: '4 of 10', year: 2034, enteredYear: 2033, form: 'typical-limit',
      price: 'The cost is less spending: the middle future spends 63% of your plan when Alex is 90. About 61 of 100 futures fall to your Essential lines, the middle one for 14 years.',
    },
  },
  noneWith: {
    name: 'dateborder on Guardrails, a 6% start',
    answer: search({
      draft: styled('dateborder', start(0.06)),
      read: [0, 90, 32, 9_516],
      limits: ['essentials', [44_400, 74_000], [33_300, 55_500]],
      entered: [0.138375, 0.22375, 0.318125, 0.4121875, 0.5068125, 0.591625, 0.6690625, 0.7400625, 0.79575, 0.835375, 0.853375],
      ruled: [0.69775, 0.7516875, 0.812125, 0.8621875, 0.906, 0.9414375, 0.9695, 0.980875, 0.965125, 0.8316875, 0.847625],
      facts: [
        [16_000, 16_000, 4_641, 5, 0.6869605, 2_393, 'out', 4_836, 46, 46, 8_996],
        [15_982, 15_883, 4_199, 4, 0.7356203, 1_739, 'out', 3_973, 127, 127, 8_574],
        [15_852, 15_397, 3_821, 4, 0.7794913, 1_171, 'out', 3_006, 195, 195, 8_099],
        [15_667, 14_878, 3_336, 5, 0.8103598, 711, 'out', 2_205, 190, 190, 7_390],
        [15_417, 14_346, 2_364, 7, 0.8286027, 407, [0.6, 'essentials', 1_600, 1_572], 1_504, 160, 160, 6_547],
        [15_154, 13_809, 1_950, 8, 0.8373442, 230, [0.6, 'essentials', 1_600, 1_579], 937, 98, 98, 5_695],
        [15_107, 13_893, 2_234, 7, 0.8125607, 100, [0.6, 'essentials', 1_600, 1_595], 488, 41, 41, 4_848],
        [14_462, 12_884, 2_073, 7, 0.8190907, 50, [0.6, 'essentials', 1_600, 1_580], 306, 42, 42, 3_895],
        [11_321, 9_292, 949, 6, 0.9355267, 42, [0.6065733, 'none', 1_600, 1_434], 558, 219, 219, 2_929],
        [5_917, 4_321, 261, 6, 1.0751732, 664, 'out', 2_693, 1_305, 1_305, 1_246],
        [5_377, 3_713, 192, 6, 1.1269003, 535, 'out', 2_438, 1_212, 1_212, 1_120],
      ],
    }),
    expect: { state: 'none-with', count: '8 of 10', without: '9 of 10', year: 2036, enteredYear: 2036, form: null, price: null },
  },
  /** The earlier years that clear are not one run: 2031, 2032 and 2034. */
  noneWithGap: {
    name: 'datesavedtyped on Guardrails, an 8% start',
    answer: search({
      draft: styled('datesavedtyped', start(0.08)),
      read: [0, 90, 32, 9_180],
      limits: ['essentials', [54_000, 90_000], [40_500, 67_500]],
      entered: [0.1898125, 0.3035, 0.4118125, 0.515, 0.6074375, 0.6860625, 0.74975, 0.803125, 0.8409375, 0.8724375, 0.8899375],
      ruled: [0.4409375, 0.5365625, 0.649125, 0.7414375, 0.8168125, 0.867125, 0.904375, 0.8345, 0.85475, 0.7259375, 0.754625],
      facts: [
        [16_000, 16_000, 4_836, 14, 0.4137362, 5_468, 'out', 8_945, 561, 561, 4_579],
        [14_878, 13_410, 4_904, 14, 0.6, 4_464, 'out', 7_415, 1_079, 1_079, 4_808],
        [14_128, 13_256, 4_700, 14, 0.6048763, 3_162, 'out', 5_614, 1_098, 1_098, 4_895],
        [13_279, 13_030, 4_349, 14, 0.7259579, 2_163, 'out', 4_137, 1_017, 1_017, 4_640],
        [12_400, 12_677, 3_875, 13, 0.8166111, 1_403, 'out', 2_931, 822, 822, 4_172],
        [11_393, 12_025, 3_388, 13, 0.888084, 875, 'out', 2_126, 670, 670, 3_567],
        [10_520, 11_362, 2_954, 13, 0.9471223, 536, [0.6, 'essentials', 1_600, 1_221], 1_530, 555, 555, 3_029],
        [7_415, 9_854, 1_827, 12, 1.0456085, 1_011, 'out', 2_648, 1_453, 1_453, 1_955],
        [6_508, 8_923, 1_490, 11, 1.1429139, 790, 'out', 2_324, 1_362, 1_362, 1_583],
        [3_718, 5_749, 654, 9, 1.2745044, 2_306, 'out', 4_385, 2_892, 2_892, 548],
        [3_129, 4_780, 479, 9, 1.3968948, 1_956, 'out', 3_926, 2_610, 2_610, 445],
      ],
    }),
    expect: { state: 'none-with', count: '8 of 10', without: '9 of 10', year: 2036, enteredYear: 2035, form: null, price: null },
  },
  neither: {
    name: 'dateshort on Guardrails',
    answer: search({
      draft: styled('dateshort', G),
      read: [0, 90, 27, 8_767],
      limits: ['essentials', [42_000, 70_000], [31_500, 52_500]],
      entered: [0.51475, 0.5425, 0.570125, 0.594625, 0.619875, 0.64325, 0.6634375, 0.680375, 0.6984375, 0.716125, 0.733125],
      ruled: [0.751, 0.755375, 0.77375, 0.77275, 0.779625, 0.78525, 0.7931875, 0.8003125, 0.805875, 0.8081875, 0.815],
      facts: [
        [13_785, 9_753, 4_100, 11, 0.7433809, 2_103, 'out', 3_984, 326, 326, 4_106],
        [13_718, 9_646, 3_846, 10, 0.7372908, 2_176, 'out', 3_914, 265, 265, 3_671],
        [14_050, 9_203, 3_556, 10, 0.7392932, 2_038, 'out', 3_620, 146, 146, 3_404],
        [13_804, 9_068, 3_297, 10, 0.7433809, 2_034, 'out', 3_636, 153, 153, 3_003],
        [13_646, 8_899, 3_031, 10, 0.7525949, 1_989, 'out', 3_526, 174, 174, 2_730],
        [13_736, 8_426, 2_701, 10, 0.7608841, 1_944, 'out', 3_436, 127, 127, 2_399],
        [13_651, 8_178, 2_440, 9, 0.7728193, 1_875, 'out', 3_309, 105, 105, 2_181],
        [13_548, 7_881, 2_143, 10, 0.7794913, 1_834, 'out', 3_195, 75, 75, 1_994],
        [13_432, 7_504, 1_864, 9, 0.793164, 1_785, 'out', 3_106, 58, 58, 1_777],
        [13_438, 7_173, 1_479, 9, 0.7993606, 1_758, 'out', 3_069, 62, 62, 1_535],
        [13_500, 6_570, 1_128, 8, 0.8185452, 1_726, 'out', 2_960, 53, 53, 1_363],
      ],
    }),
    expect: {
      state: 'neither', count: '8 of 10', without: '7 of 10', year: 2036, enteredYear: 2036, form: 'typical-below',
      price: 'The cost is less spending: the middle future spends 82% of your plan when Alex is 90. About 84 of 100 futures have a year below your plan.',
    },
  },
  neitherFloorCeiling: {
    name: 'dateshort on Floor and Ceiling',
    answer: search({
      draft: styled('dateshort', FC),
      read: [0, 90, 27, 8_767],
      limits: ['lower', [59_500, 70_000], [44_625, 52_500]],
      entered: [0.51475, 0.5425, 0.570125, 0.594625, 0.619875, 0.64325, 0.6634375, 0.680375, 0.6984375, 0.716125, 0.733125],
      ruled: [0.58725, 0.6150625, 0.6395625, 0.6564375, 0.6785625, 0.6956875, 0.7139375, 0.731, 0.746125, 0.7591875, 0.773625],
      facts: [
        [13_433, null, 10_802, 10, 0.9881684, 4_035, 'out', 6_604, 184, 184, 1_344],
        [13_453, null, 10_853, 9, 0.85, 3_732, 'out', 6_159, 169, 169, 1_330],
        [13_473, null, 10_753, 9, 0.85, 3_442, 'out', 5_767, 143, 143, 1_254],
        [13_347, null, 10_720, 9, 0.85, 3_268, 'out', 5_497, 145, 145, 1_134],
        [13_323, null, 10_633, 8, 0.85, 3_074, 'out', 5_143, 138, 138, 1_077],
        [13_272, null, 10_445, 8, 0.85, 2_895, 'out', 4_869, 129, 129, 968],
        [13_204, null, 10_452, 8, 0.85, 2_704, 'out', 4_577, 93, 93, 901],
        [13_139, null, 10_337, 7, 0.85, 2_543, 'out', 4_304, 69, 69, 879],
        [13_032, null, 10_178, 7, 0.85, 2_411, 'out', 4_062, 65, 65, 828],
        [12_901, null, 10_062, 7, 0.85, 2_271, 'out', 3_853, 70, 70, 759],
        [12_805, null, 9_884, 6, 0.860372, 2_117, 'out', 3_622, 60, 60, 708],
      ],
    }),
    expect: {
      state: 'neither', count: '8 of 10', without: '7 of 10', year: 2036, enteredYear: 2036, form: 'cut-limit',
      price: 'The cost is less spending: about 80 of 100 futures take a cut, 62 of them to 85% of your plan, the middle one for 6 years.',
    },
  },
  neitherEarlier: {
    name: 'datesavedrisenshort on Guardrails, a 6% start',
    answer: search({
      draft: styled('datesavedrisenshort', start(0.06)),
      read: [0, 90, 32, 9_180],
      limits: ['essentials', [63_000, 105_000], [47_250, 78_750]],
      entered: [0.0795, 0.151125, 0.2320625, 0.3160625, 0.4041875, 0.4863125, 0.5575625, 0.6288125, 0.6764375, 0.7193125, 0.7480625],
      ruled: [0.4898125, 0.5565625, 0.63325, 0.7085, 0.7763125, 0.831125, 0.8753125, 0.8695625, 0.89, 0.8286875, 0.8439375],
      facts: [
        [16_000, 16_000, 10_689, 12, 0.354631, 4_848, 'out', 8_163, 1, 1, 6_566],
        [15_990, 15_981, 9_448, 12, 0.6, 4_142, 'out', 7_095, 77, 77, 6_564],
        [15_899, 15_821, 8_519, 12, 0.6, 3_328, 'out', 5_868, 136, 136, 6_555],
        [15_701, 15_546, 7_860, 13, 0.6187143, 2_558, 'out', 4_664, 145, 145, 6_424],
        [15_390, 15_190, 7_289, 12, 0.6764405, 1_833, 'out', 3_579, 167, 167, 6_121],
        [14_927, 14_702, 6_621, 12, 0.7239916, 1_286, 'out', 2_702, 157, 157, 5_674],
        [14_467, 14_253, 6_246, 12, 0.7444626, 887, 'out', 1_995, 126, 126, 5_210],
        [12_383, 12_399, 4_054, 12, 0.8207684, 861, 'out', 2_087, 288, 288, 4_140],
        [11_632, 11_700, 3_738, 12, 0.8582521, 656, 'out', 1_760, 293, 293, 3_710],
        [8_578, 8_309, 2_033, 10, 0.9545217, 1_131, 'out', 2_741, 692, 692, 2_442],
        [7_896, 7_483, 1_716, 10, 1.0146608, 957, 'out', 2_497, 684, 684, 2_218],
      ],
    }),
    expect: {
      state: 'neither', count: '8 of 10', without: '7 of 10', year: 2036, enteredYear: 2036, form: 'below-cut',
      price: 'The cost is less spending: about 49 of 100 futures have a year below your plan. About 47 of 100 take a cut.',
    },
  },
  /** With no date either way the style's count is the lower one, so nothing is owed. */
  neitherLower: {
    name: 'datesavedrisen on Guardrails, an 8% start',
    answer: search({
      draft: styled('datesavedrisen', start(0.08)),
      read: [0, 90, 32, 9_180],
      limits: ['essentials', [54_000, 90_000], [40_500, 67_500]],
      entered: [0.1898125, 0.2895625, 0.384375, 0.4779375, 0.562625, 0.63975, 0.7016875, 0.75475, 0.7943125, 0.8273125, 0.8490625],
      ruled: [0.4409375, 0.5251875, 0.629125, 0.716375, 0.789125, 0.8429375, 0.8860625, 0.81375, 0.8403125, 0.701125, 0.7284375],
      facts: [
        [16_000, 16_000, 4_836, 14, 0.4137362, 5_468, 'out', 8_945, 561, 561, 4_579],
        [14_986, 13_625, 5_002, 14, 0.6, 4_544, 'out', 7_597, 1_025, 1_025, 4_795],
        [14_336, 13_514, 4_804, 14, 0.6, 3_364, 'out', 5_934, 1_031, 1_031, 4_947],
        [13_618, 13_312, 4_501, 13, 0.6956549, 2_419, 'out', 4_538, 971, 971, 4_786],
        [12_911, 13_030, 4_112, 13, 0.7842946, 1_650, 'out', 3_374, 812, 812, 4_436],
        [12_017, 12_426, 3_634, 13, 0.8524101, 1_104, 'out', 2_513, 661, 661, 3_912],
        [11_279, 11_864, 3_326, 12, 0.9011998, 719, 'out', 1_823, 531, 531, 3_481],
        [8_259, 10_245, 2_041, 12, 0.9795455, 1_226, 'out', 2_980, 1_392, 1_392, 2_336],
        [7_483, 9_433, 1_731, 12, 1.0537773, 956, 'out', 2_555, 1_296, 1_296, 2_032],
        [4_544, 6_151, 815, 9, 1.1544585, 2_580, 'out', 4_782, 2_780, 2_780, 761],
        [3_977, 5_225, 622, 9, 1.2572053, 2_292, 'out', 4_345, 2_564, 2_564, 634],
      ],
    }),
    expect: { state: 'neither', count: '7 of 10', without: '8 of 10', year: 2036, enteredYear: 2036, form: null, price: null },
  },
} as const satisfies Record<string, StyledAnswer>

/** Each still-working household's words, in the pinned answer's voice (S7's odds in the lead) and on the Analysis tabs: the
 *  sentence that closes the element under the date, and that element's price in the strip voice. */
export const WORKING_SAID: Record<keyof typeof STYLED_WORKING, { readonly lead: string; readonly line: string | null; readonly after: string | null; readonly essentials?: string }> = {
  sooner: {
    lead: 'Your date is about 7 years out, around 2033, with your Guardrails (about 9 of 10 futures). Without it, around 2035.',
    line: 'The cost is less spending: typically 86% of plan in 2058. About 26 of 100 fall to your Essential lines, typically for 11 years.',
    after: 'Stopping in 2033 without Guardrails: about 8 of 10 futures.',
  },
  soonerFloorCeiling: {
    lead: 'Your date is about 8 years out, around 2034, with your Floor and Ceiling (about 9 of 10 futures). Without it, around 2035.',
    line: 'The cost is less spending: about 84 of 100 take a cut, 61 of them to 85% of plan, typically for 9 years.',
    after: 'Stopping in 2034 without Floor and Ceiling: about 8 of 10 futures.',
  },
  soonerEveryFuture: {
    lead: 'Your date is today, by B9’s math, with your Guardrails (about 9 of 10 futures). Without it, around 2031.',
    line: 'The cost is less spending: every future has a year below plan. Every future takes a cut.',
    after: 'Stopping in 2026 without Guardrails: about 8 of 10 futures.',
  },
  soonerEarlier: {
    lead: 'Your date is about 5 years out, around 2031, with your Guardrails (about 9 of 10 futures). Without it, around 2033.',
    line: 'The cost is less spending: about 69 of 100 have a year below plan. About 43 of 100 take a cut.',
    after: 'Stopping in 2031 without Guardrails: about 8 of 10 futures.',
  },
  sameToday: {
    lead: 'Your date is today, by B9’s math, with your Guardrails (better than 9 of 10 futures) or without it.',
    line: 'The cost is less spending: typically 85% of plan in 2051. About 10 of 100 have a year at 60% or less.',
    after: 'Stopping in 2026 without Guardrails: about 9 of 10 futures.',
  },
  sameEveryFuture: {
    lead: 'Your date is today, by B9’s math, with your Guardrails (better than 9 of 10 futures) or without it.',
    line: 'The cost is less spending: every future has a year below plan, about 22 of 100 at 68% or less.',
    after: 'Without Guardrails, about 2 more of 100 run out.',
  },
  sameFewer: {
    lead: 'Your date is about 5 years out, around 2031, with your Guardrails (about 9 of 10 futures) or without it.',
    line: 'The cost is less spending: about 69 of 100 have a year below plan. About 43 of 100 take a cut.',
    after: 'Without Guardrails, about 1 fewer of 100 run out.',
  },
  sameMore: {
    lead: 'Your date is about 5 years out, around 2031, with your Floor and Ceiling (about 9 of 10 futures) or without it.',
    line: 'The cost is less spending: about 68 of 100 take a cut, 38 of them to 85% of plan, typically for 2 years.',
    after: 'Without Floor and Ceiling, about 1 more of 100 run out.',
  },
  sameAlike: {
    lead: 'Your date is about 7 years out, around 2033, with your Floor and Ceiling (about 9 of 10 futures) or without it.',
    line: 'The cost is less spending: about 68 of 100 take a cut, 38 of them to 85% of plan, typically for 2 years.',
    after: 'Stopping in 2033 without Floor and Ceiling: about 9 of 10 futures.',
  },
  later: { lead: 'Your date is about 6 years out, around 2032, with your Guardrails (about 9 of 10 futures). Without it, today.', line: null, after: null },
  laterEven: {
    lead: 'Your date is about 7 years out, around 2033, with your Guardrails (about 9 of 10 futures). Without it, around 2032.',
    line: 'The cost is less spending: about 36 of 100 have a year below plan. About 10 of 100 fall to what can’t be cut, typically for 13 years.',
    after: null,
  },
  onlyWith: {
    lead: 'Your date is about 7 years out, around 2033, with your Guardrails (about 9 of 10 futures). Without it, none through 2036.',
    line: 'The cost is less spending: typically 81% of plan in 2058. About 22 of 100 fall to what can’t be cut, typically for 13 years.',
    after: 'Stopping in 2033 without Guardrails: about 8 of 10 futures.',
  },
  onlyWithEdge: {
    lead: 'Your date is about 10 years out, around 2036, with your Floor and Ceiling (about 9 of 10 futures). Without it, none through 2036.',
    line: 'The cost is less spending: about 85 of 100 take a cut, 69 of them to 85% of plan, typically for 9 years.',
    after: 'Stopping in 2036 without Floor and Ceiling: about 8 of 10 futures.',
  },
  onlyWithEarlier: {
    lead: 'Your date is about 10 years out, around 2036, with your Guardrails (about 9 of 10 futures). Without it, none through 2036.',
    line: 'The cost is less spending: about 45 of 100 have a year below plan. About 44 of 100 take a cut.',
    after: 'Stopping in 2036 without Guardrails: about 8 of 10 futures.',
  },
  onlyWithEssentials: {
    lead: 'Your date is about 8 years out, around 2034, with your Guardrails (about 9 of 10 futures). Without it, none through 2036.',
    line: 'The cost is less spending: typically 63% of plan in 2058. About 61 of 100 fall to your Essential lines, typically for 14 years.',
    after: 'Stopping in 2034 without Guardrails: about 4 of 10 futures.',
    essentials: 'If you cut your spending to the essentials alone for good, stopping around 2033 would have about 9 of 10 odds.',
  },
  noneWith: { lead: 'B9 found no date through 2036 with your Guardrails. Without it, around 2036.', line: null, after: null },
  noneWithGap: { lead: 'B9 found no date through 2036 with your Guardrails. Without it, around 2035.', line: null, after: null },
  neither: { lead: 'B9 found no date through 2036, with your Guardrails or without it.', line: null, after: null },
  neitherFloorCeiling: { lead: 'B9 found no date through 2036, with your Floor and Ceiling or without it.', line: null, after: null },
  neitherEarlier: { lead: 'B9 found no date through 2036, with your Guardrails or without it.', line: null, after: null },
  neitherLower: { lead: 'B9 found no date through 2036, with your Guardrails or without it.', line: null, after: null },
}

/** A styled plan whose answer stays as entered: what its ring reads, the stop year, and (the style unread) the cause. */
export interface StyledEntered {
  readonly name: string
  readonly answer: ModelAnswer
  readonly expect: { readonly why: 'failed' | 'hold' | 'no-savings' | 'essentials'; readonly count: string; readonly year: number | null }
}

const unreadRetired = (draft: ScenarioDraft, entered: RetiredRun['entered'], failed: boolean): ModelAnswer =>
  retiredAnswer(draft, entered, failed ? { kind: 'unread', style: draft.spendingStyle!.style, reason: 'planted by the test' } : undefined)

export const STYLED_ENTERED = {
  /** By hand: no recorded run failed. */
  failed: {
    name: 'budgetguardrails, its style’s pass failed',
    answer: unreadRetired(WALKED.draft, WALKED.entered, true),
    expect: { why: 'failed', count: '7 of 10', year: null },
  },
  hold: {
    name: 'retired on Guardrails, its hold figure blank',
    answer: unreadRetired({ ...DEV_SEEDS.retired, spendingStyle: G }, ['on-track', 9, 0.8805], false),
    expect: { why: 'hold', count: '9 of 10', year: null },
  },
  noSavings: {
    name: 'failing on Guardrails with no accounts',
    answer: unreadRetired(styled('failing', G, { enteredAccounts: [] }), ['already-failing', 0, 0], false),
    expect: { why: 'no-savings', count: '0 of 10', year: null },
  },
  /** By hand: no recorded search failed. */
  dateFailed: {
    name: 'dateguardrails, its style’s date not read',
    answer: search(WALKED_WORKING, { outcome: { kind: 'unread', style: 'guardrails', reason: 'planted by the test' } }),
    expect: { why: 'failed', count: '9 of 10', year: 2035 },
  },
  /** Neither the style nor the full budget finds a date; the essentials alone have 2033. */
  essentials: {
    name: 'datemixed on Guardrails',
    answer: search(DATEMIXED),
    expect: { why: 'essentials', count: '9 of 10', year: 2033 },
  },
} as const satisfies Record<string, StyledEntered>

const withoutStyle = ({ spendingStyle: _style, ...bare }: ScenarioDraft): ScenarioDraft => bare

/** The two walked households with no style on them: every host prints today's words. */
export const UNSTYLED = {
  retired: retiredAnswer(withoutStyle(WALKED.draft), WALKED.entered, undefined),
  working: ((a) => ({ ...a, draft: withoutStyle(WALKED_WORKING.draft) }) as ModelAnswer)(search(WALKED_WORKING, { outcome: undefined })),
}

/**
 * A recorded answer as the engine hands it over where both of them typed a stop `offset` years out, on January 1: the same
 * curves, every track read at that stop, and the band there on the full budget. `runOut`: the year each future runs out.
 */
export function atTypedStop(answer: ModelAnswer, offset: number, runOut: readonly number[] = [-1]): ModelAnswer {
  if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('atTypedStop: a still-working answer')
  const { band: _band, atDate: _atDate, rule, floor, lifestyle, ...rest } = answer.outcome
  const typed = (t: DateTrackOutcome) => typedTrack(t.curve, DATE_SEARCH_PATHS.final, offset, runOut)
  const full = typed(lifestyle)
  return {
    ...answer,
    draft: {
      ...answer.draft,
      people: answer.draft.people.map((p) => (p.workStatus === 'working' ? { ...p, plannedStop: { year: answer.draft.startCalendarYear + offset, month: 1 } } : p)) as unknown as ScenarioDraft['people'],
    },
    outcome: {
      ...rest,
      floor: floor === lifestyle ? full : typed(floor),
      lifestyle: full,
      band: { fan: { byYear: [] }, outcomeState: full.outcomeState, offsetYears: offset, track: 'lifestyle' },
      ...(rule === undefined ? {} : { rule: rule.kind === 'read' ? { ...rule, track: typed(rule.track) } : rule }),
    },
  }
}
