/**
 * Gap 9's U12 (`docs/plans/features/reacting-spending-build-spec.md`, KTD15): what the plan AS ENTERED shows about the
 * two spending rules that react to the markets (Guardrails, and Floor and Ceiling), printed as the tables in
 * `docs/decisions/spending-rule-measure.md`. Writes nothing and changes no behaviour; re-run it to re-read the record.
 *
 * The method. Each seed's run is built through the app's own calls (`buildSpineParams`; for a still-working seed the
 * final-tier date search and the candidate at its entered date). Each future is then read one at a time: `buildDraws`
 * gives the run's own market and lifespan scores, and `simulate` runs that one future by name with its ledger rows
 * asked for. The first table proves the method on every seed: each future's run-out year, read from its rows, equals
 * that future's run-out year in the seed's own many-futures run.
 *
 * What is exact from the plan as entered, and what is not (KTD15). Until a future's first rule event the rule's pass
 * IS the entered pass. So these read exactly today:
 *  - everything that reads only the year's return: how often a skip fires, the drift from skips alone, and the size of
 *    the reading KTD5 rejected (a skip on a real return at or below zero);
 *  - each future's FIRST rail crossing with the skip off, and its first rule event of either kind with the skip on;
 *  - Floor and Ceiling's second year (the first year its multiplier can differ from 1).
 * Anything after a future's first event needs the rule's own feedback, which is U4's. Where a table reads past the
 * first event it says so and is labelled "as entered".
 *
 * The rule's readings used here are the plan's R5 rows at RightCapital's defaults (`RC` below): the rule starts in
 * each future's first year no living person is still working (R5a); ages are the first person's (R5g); the first
 * death sets the starting rate again and fires nothing that year (R5f); a zero starting rate has no rails (R5n); the
 * year the money runs out settles nothing (R5o); a rail is crossed only by strictly more than its share (R5m).
 *
 * Run: `pnpm tsx scripts/measure-spending-rule.ts`  (the default seed list; a still-working seed runs the final-tier
 * date search first, then 16,000 one-future runs). `--seeds=a,b` picks seeds; `--scan` prints every seed's shape and
 * runs no future; `--why=<seed> --cause=<markets|both|either|event|several|delayed|drawdown> [--kind=cut|raise] [--event=<kind>]` prints
 * sample crossings with their two rows.
 *
 * U4 (the plan's U4, steps 1 and 2) reads the rule ITSELF: each rule at RightCapital's defaults is put on the seed's
 * params and `simulate` runs it (the shipped path; nothing here re-implements the rule). The many-futures run gives the
 * rule's count and `Distribution.rule`; each future is then run alone on the rule's ledger track (`ledgerTrack: 'rule'`)
 * beside its entered rows, and the per-year tables read those rows. What the engine does not expose (the steady-market
 * savings by year, the multiplier at an event) is rebuilt from the rows and proven against the engine before use: the
 * rebuilt rails equal every rule-track row's own rails, and the replayed multiplier equals every row's living spending
 * taken over entered (the proof columns of the first U4 table). Modes, each writing nothing but where `--json` points:
 *  - `--u4 [--rules=G,G0,FC] [--json=<file>]`: the measurement (G is Guardrails, G0 the same with the skip off, FC is
 *    Floor and Ceiling). With `--json` the readings go to that file; `--u4-print=<file>,<file>` prints the tables from
 *    one or more such files (a seed split across files by rule is merged).
 *  - `--counts [--rules=…] [--typed-steady] [--tilt]`: the many-futures run alone, for the flips (each a planted edit on
 *    the working tree, measured then restored); `--typed-steady` types the steady future's start-year rate as every
 *    future's starting rate (R5b), `--tilt` hands a planted `ruleRunFor` the blend's own middle growth.
 *  - `--probe [--rules=…]`: the steady and rough futures' rule-track rows, year by year, to see a plant land.
 *  - `--timing [--pairs=4]`: a styled and an unstyled 16,000-future run, alternated (step 2).
 *  - `--offsets=date:9,dip:5`: read a still-working seed at that stop without running the date search again (the stop
 *    the search found earlier in the same session).
 *  - `--limit=<n>`: read only the first n futures one at a time (a quick check; never a figure for the record).
 * The U4 command: `pnpm exec tsx --tsconfig ./tsconfig.json scripts/measure-spending-rule.ts --u4 --seeds=retired`.
 *
 * THE RE-RUN on the council's second ruling as built (`docs/decisions/spending-rule-council-reopen.md`, 2026-12-11): the
 * same `--u4` walk, which since the ruling's build also rebuilds each year's terms through `cashTermsForYear` itself
 * (proven to the bit against every row), replays the whole Guardrails settle in the engine's order (the hold, the rails
 * at the rails' age, the raise, R5n's gate on the watched and the landing year, the cut, the skip) and holds every row's
 * flags against the replay, then counts the ruling's stand lines from the terms and the replayed multiplier, never from
 * the gate's own flags. The arm the tree carries is named, so the replay matches it:
 *  - `--rem4b=<the restore arm's files>;<arm-1 files>`: the re-registered restore's own counts and the lines it is read on.
 *  - `--u4 --h1` then `--h1-print=<files>`: the third ruling's line H1, the step-removal count (each fired cut, and each
 *    raise from at or above the plan, tested again on the same future run with one kind of plan event switched off from
 *    that year on). It needs the planted switch on the tree (the record's "H1's method"); without it the run stops.
 *  - `--u4 --arm=<built|cushion|rem4b|rem4b-cushion> --h2-out=<file>` then `--h2=<one arm's event files>;<the other's>;<a reading file for the futures>`:
 *    line H2, the survivor-year cuts, raises and restores that fire under one restart and not the other, by future and year.
 *  - `--u4 --arm=rem4b --h3` then `--h3-print=<files>`: line H3, each restore replayed with every later return the steady one.
 *  - `--arm=built|r5g-before|letter|ratio|r5m|rem4|rem5|rem45|rem4b` (default `built`): the rebuilt rule as committed, or one
 *    of the ruling's planted arms (each a planted edit on the working tree, measured then restored; the replay follows
 *    the plant, so the gate proof is also the plant's landing proof). `rem4`, `rem5` and `rem45` are the council's two
 *    pre-registered remedies (Q1, for lines 4 and 5), alone and together, with the readings the pilot settled.
 *  - `--rerun-print=<file>,<file>`: the re-run's tables for one arm (stand lines with their mechanical verdicts, the
 *    reports, Q2's restart lines, Q4's single kinds by the year fired and by the year landed, the run-out re-read).
 *  - `--q4-like=<arm-1 files>`: Q4's reopen line counted like for like (each kind of year against its open neighbouring
 *    years), printed from `--u4 --arm=built` reading files written since 2026-12-11.
 *  - `--q3=<arm-1 files>;<letter-arm files>`: Q3's run-out ages over the rebuilt rule's run-outs with no cut first.
 *  - `--vs=<arm-1 files>;<other arm's files>`: one arm against the rebuilt rule (the counts, Q1's line 2, the survivor
 *    years' single kinds, fact 4 and the deepest year).
 *  - `--probe --futures=12,345`: the probe on those futures of the run's own draws, beside the steady and rough ones.
 *  - `--costs=<arm-1 files>;<letter-arm files>`: the letter arm's costs beside the rebuilt rule, from the files alone.
 */
import { writeFileSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import { premiumsOf, startTotal, withdrawn } from '@ui/screens/retirement/analysisRuns'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, buildCandidateParams, runDateSearch } from '@engine/dateSearch'
import { buildDraws, cashTermsForYear, personOffsetsFor, priceShiftOfRun, ruleFutureFacts, shockYearStockReturn, simulate, steadyFuture, steadyGrowthFactor, type SimOutput } from '@engine/simulate'
import { RULE_EVENT, reduceRuleFacts, ruleDelta, ruleLivingRatio, ruleRailAge, ruleYearCovered, type RuleFutureFacts } from '@engine/spendingRule'
import { toCents } from '@engine/moneyGrain'
import { earningsTestSchedule } from '@engine/earningsTest'
import { pretaxPremiumTermsOf } from '@engine/pretaxPremium'
import { ledgerRowOpeningSavings, ledgerRowWatchedDollars, watchedRate } from '@engine/sequencing'
import { quantizeSurvival, xOfTenClamp } from '@engine/confidence'
import { roughFuture } from '@engine/reference/roughSequence'
import { sampleCouplePath } from '@engine/longevity'
import { simpleReturnFromNormal, toLogMoments } from '@engine/rng'
import { framePriceStep } from '@engine/priceIndex'
import {
  NEVER_DEPLETED,
  RULE_NO_VALUE,
  conversionRequested,
  type DateTrackOutcome,
  type Distribution,
  type FloorCeilingSettings,
  type GuardrailsSettings,
  type LedgerRuleYear,
  type LedgerYearRow,
  type NamedFuture,
  type RuleDeepestRanOut,
  type SimulationParams,
  type SpendingRule,
  type SpendingRuleFacts,
  type SpendingRuleRead,
  type SpendingRuleYearTerms,
} from '@shared/model'

/** This script's steady market is one factor for life: it measures plans with one mix, and refuses one whose mix shifts. */
function oneSteadyGrowth(params: Parameters<typeof steadyGrowthFactor>[0]): number {
  const growth = steadyGrowthFactor(params)
  if (typeof growth !== 'number') throw new Error('[measure-spending-rule] a plan whose mix shifts has no one steady factor')
  return growth
}

/**
 * THE TREE CARRIES THE FINAL FORM, AND THE WALK'S DEFAULT ARM REPLAYS IT (`--arm=final`, the default; `final-nr` is the
 * same with no restart at a first death, the ruling's arm NR, a planted edit). The fourth rails' council's final form
 * (`docs/decisions/spending-rule-council-fourth.md`): `x` against its two lines, no hold write, the landing-floor bound
 * and the label law, and its rule-track rows carry `test` where they carried `rails`.
 *
 * EVERY OLDER ARM IS READ FROM SAVED FILES ONLY (`built`, `r5g-before`, `letter`, `ratio`, `r5m`, the remedies, the
 * cushion and the rest). Each replays a tree that no longer exists: the rule as built through R5t (`ea9833ad9`), the
 * watched rate against two rails round a centre, with the hold's write. Their walk code is kept so a saved reading can
 * be traced to the replay that made it, and so the print modes still read their files; a walk under one of them reads
 * a row's rails through this one function, which refuses a final-form row by name (a replay of the built test over
 * final-form rows would print mismatches that read like engine defects).
 */
type BuiltRails = { readonly upper: number; readonly lower: number }
function builtRails(ry: LedgerRuleYear | undefined): BuiltRails | undefined {
  if (ry === undefined) return undefined
  if (ry.test !== undefined) {
    throw new Error(
      'measure-spending-rule: this arm replays the rule as built through R5t (the rate against two rails, the hold\u2019s write), and the tree carries the final form (x against its lines). Its saved readings can be printed; a new walk runs under --arm=final (the default).',
    )
  }
  return (ry as LedgerRuleYear & { readonly rails?: BuiltRails }).rails
}

/**
 * THE FINAL FORM'S MONEY READS, worked here by hand from the ruling's terms (the chair's ruling, "The final form", and
 * the as-built readings in the same file), never through the engine's own decision functions, so the walk's proofs
 * hold the engine's rows against a second writing of the rule. `toCents` is the engine's one cent grain
 * (`src/engine/moneyGrain.ts`); the as-built reading 9 puts every Guardrails comparison of dollars on it, and a
 * comparison of two records snaps their DIFFERENCE, never each side.
 *  - `finDelta`: the dollars a multiplier moves the year's spending by, `max(-X, (m - 1) x L)`.
 *  - `finRecorded`: R5t's recorded figure, a cut only down to what income alone pays.
 *  - `finCovered`: income covers the year at multiplier `m` (R5n's gate, R5s's cap): its draw, at the cent, is 0 or less.
 *  - `finAtEssentials`: the at-essentials flag as built (reading 1): a cut was asked, for the cuttable dollars or more,
 *    and the give-back did not lift the record above them.
 */
const finDelta = (m: number, tm: SpendingRuleYearTerms): number => (tm.living > 0 ? Math.max(0 - tm.cuttable, (m - 1) * tm.living) : 0)
const finRecorded = (m: number, tm: SpendingRuleYearTerms): number => {
  const dl = finDelta(m, tm)
  return dl < 0 ? Math.max(dl, Math.min(0, 0 - tm.netUnclamped)) : dl
}
const finCovered = (tm: SpendingRuleYearTerms, m: number): boolean => toCents(tm.netUnclamped + finDelta(m, tm)) <= 0
const finAtEssentials = (m: number, tm: SpendingRuleYearTerms): boolean => {
  if (!(tm.living > 0)) return false
  const asked = toCents((m - 1) * tm.living)
  const cuttable = toCents(0 - tm.cuttable)
  return asked < 0 && asked <= cuttable && toCents(Math.min(0, 0 - tm.netUnclamped)) <= cuttable
}

/** RightCapital's defaults (`docs/research/rightcapital-spending-strategies.md`: Guardrails' cut and raise each before
 *  age 80, each at a rate more than 20% past the starting rate, each 10%; Floor and Ceiling 15% below and 20% above).
 *  U5 gives them their cited home in `src/intake/spendingRuleDefaults.ts`; until then this script is their only reader. */
const RC = { cutAge: 80, raiseAge: 80, upperShare: 0.2, lowerShare: 0.2, cut: 0.1, raise: 0.1, fcLower: 0.15, fcUpper: 0.2 } as const
const DRIFT_AGES = [80, 85, 90] as const

/** The default seeds: retired and still working, with and without a budget, a budget window, a repeat line, a loan,
 *  a line at its own rate, a claim that starts after the rule does and one that starts before, a conversion (an amount
 *  and a fill to a line), pre-65 premiums, a much younger spouse, income above spending, other income, an inherited
 *  IRA, one-time money, and plans that run out often. */
const DEFAULT_SEEDS = [
  'retired', 'borderline', 'offtracktypical', 'failing', 'budget', 'surpluswidestrelief', 'health', 'healthss', 'healthgap',
  'healthline', 'surplus', 'inherited', 'mortgage', 'homesale', 'date', 'date65', 'dip', 'datesplit', 'daterepeat', 'datefixed',
] as const

// ---------------------------------------------------------------------------------------------
// The seed's run, through the app's own calls
// ---------------------------------------------------------------------------------------------

interface SeedRun {
  readonly key: string
  readonly route: string
  readonly params: SimulationParams
  readonly seed: number
  /** The dev seed's draft (U4 reads its out-of-pocket medical for the rule's held medical, KTD3). */
  readonly draft: ScenarioDraft
}

const dated = (t: DateTrackOutcome): t is Extract<DateTrackOutcome, { offsetYears: number }> =>
  t.kind === 'confirmed-date' || t.kind === 'window-edge-unconfirmed'

/**
 * H1p's switch (`--off=<kind>`, the fourth rails' ruling, Q2): one kind of plan event taken out of the plan from its
 * first year to the horizon, through the engine's own settings, before the rule goes on, so both passes run without
 * it on the seed's own draws. `ss`: every person's benefit set to 0. `medicare`: Medicare never starts for each person
 * under 65 at the start (the people already 65 keep their bill). `rmd`: required withdrawals off. `loan`: the draft's
 * loans removed and the run built again (a kind that RAISES the draw).
 */
type OffKind = 'ss' | 'medicare' | 'rmd' | 'loan'
let OFF: OffKind | undefined
function switchedOff(run: SeedRun): SeedRun | string {
  const p = run.params
  if (OFF === undefined || OFF === 'loan') return run
  if (OFF === 'ss') {
    if (!p.people.some((x) => x.pia > 0)) return 'no person has a benefit'
    return { ...run, params: { ...p, people: p.people.map((x) => ({ ...x, pia: 0 })) } }
  }
  if (p.overlay === undefined) return 'the run carries no tax overlay'
  if (OFF === 'rmd') {
    if (!p.overlay.rmdEnabled) return 'required withdrawals are already off'
    return { ...run, params: { ...p, overlay: { ...p.overlay, rmdEnabled: false } } }
  }
  const turning = p.people.map((x) => x.currentAge < 65)
  if (!turning.some(Boolean)) return 'nobody turns 65 in the run'
  const onset = p.overlay.medicareOnsetSimYear ?? p.people.map((x) => 65 - x.currentAge)
  return { ...run, params: { ...p, overlay: { ...p.overlay, medicareOnsetSimYear: onset.map((v, i) => (turning[i] ? p.maxHorizonYears : v)) } } }
}

async function seedRunOf(key: string, scanOnly: boolean, givenOffset?: number): Promise<SeedRun | string> {
  const d0 = DEV_SEEDS[key as keyof typeof DEV_SEEDS] as (typeof DEV_SEEDS)[keyof typeof DEV_SEEDS] | undefined
  if (d0 === undefined) return 'no such seed'
  if (OFF === 'loan' && (d0.loans ?? []).length === 0) return 'the draft has no loan'
  const d = OFF === 'loan' ? ({ ...d0, loans: [] } as typeof d0) : d0
  const seed = d.seed
  if (seed === undefined) return 'the seed carries no random seed'
  const spine = buildSpineParams(d)
  if (spine !== null) return { key, route: 'retired', params: spine, seed, draft: d }
  const input = buildDateInput(d)
  if (input === null) return 'no date input (the draft builds no run)'
  if (scanOnly) {
    return { key, route: 'still working (shape read at the latest stop tested)', params: buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS.final), seed, draft: d }
  }
  if (givenOffset !== undefined) {
    return {
      key,
      route: `still working, read at a stop ${givenOffset} years out (its entered date, found by the final-tier date search earlier in the same session and handed in by \`--offsets\`)`,
      params: buildCandidateParams(input, givenOffset, DATE_SEARCH_PATHS.final),
      seed,
      draft: d,
    }
  }
  const out = await runDateSearch(input, seed, { tier: 'final' })
  if (out.kind !== 'dates') return `date search: ${out.kind}${'reason' in out ? ` (${out.reason})` : ''}`
  const life = out.lifestyle
  const offset = dated(life) ? life.offsetYears : life.kind === 'at-typed-stop' ? life.atStop.offsetYears : DATE_OFFSET_WINDOW_TOP
  return {
    key,
    route: !dated(life)
      ? `still working, no entered date in the window: read at the latest stop tested (${offset} years)`
      : life.kind === 'confirmed-date'
        ? `still working, stops in ${offset} years (its entered date)`
        : `still working, stops in ${offset} years (its entered date, at the window’s top and not confirmed)`,
    params: buildCandidateParams(input, offset, DATE_SEARCH_PATHS.final),
    seed,
    draft: d,
  }
}

function shapeOf(p: SimulationParams): string {
  const o = p.overlay
  const ages = p.people.map((x) => x.currentAge).join('/')
  const stops = p.people.map((x) => x.retirementAge).join('/')
  const claims = p.people.map((x) => x.socialSecurityClaimAge).join('/')
  const bits: string[] = [`ages ${ages}`, `stop ${stops}`, `claim ${claims}`, `${Math.round(p.stockWeight * 100)}% stocks`]
  bits.push(p.budget !== undefined ? `budget${p.budget.rated !== undefined ? ' (a line at its own rate)' : ''}` : 'no budget')
  if (p.loanPaymentsReal !== undefined) bits.push('loan')
  if (o?.conversions?.some((c) => conversionRequested(c)) === true) bits.push('conversion')
  if (o?.healthcareEnabled === true && p.people.some((x) => x.currentAge < 65)) bits.push('pre-65 cover')
  if (o?.income !== undefined) bits.push('other income')
  if (o?.inheritedIras !== undefined) bits.push('inherited IRA')
  if (o?.oneTimeInflows !== undefined) bits.push('one-time money')
  return bits.join(', ')
}

// ---------------------------------------------------------------------------------------------
// One future, read from the entered run
// ---------------------------------------------------------------------------------------------

/** One funded year of one future, the figures the rule would read. */
interface Yr {
  readonly t: number
  /** Opening savings (KTD9): the row's opening total less an inherited balance leaving that year. */
  readonly S: number
  /** Dollars leaving savings to fund the year (R5d): the three draws, the HSA's spending, an inherited IRA's spent part. */
  readonly W: number
  readonly prem: number
  readonly conv: number
  readonly rmd: number
  readonly rmdToTax: number
  readonly tax: number
  readonly spend: number
  readonly ss: number
  readonly other: number
  readonly notKept: number
  readonly living: number
  readonly ranOut: boolean
  readonly growth: number
  /** Money credited to savings at the year's end: deposits, a left-over credit and one-time money. */
  readonly credit: number
  /** An inherited balance that leaves the run at the year's top (already out of `S`). */
  readonly leaving: number
}

const yrOf = (r: LedgerYearRow): Yr => ({
  t: r.t,
  S: startTotal(r),
  W: withdrawn(r),
  prem: premiumsOf(r),
  conv: r.conversion,
  rmd: r.rmd,
  rmdToTax: r.rmdToTaxable,
  tax: r.taxPaid,
  spend: r.spending ?? Number.NaN,
  ss: r.socialSecurity,
  other: r.otherIncomeByPerson.reduce((s, o) => s + o.gross, 0),
  notKept: r.incomeNotKept,
  living: r.alive.filter(Boolean).length,
  ranOut: r.ranOut,
  growth: r.growthScale,
  credit: r.contribution.taxable + r.contribution.pretax + r.contribution.roth + r.contribution.hsa + r.leftOverCredit + (r.oneTimeIn ?? 0),
  leaving: (r.inherited ?? []).reduce((sum, e) => sum + e.leftTheRun, 0),
})

/** A reading of the watched rate (R5d) and of the calculated starting rate (R5r). */
interface RateDef {
  readonly key: 'b9' | 'noPremiums' | 'literal'
  readonly label: string
  /** The dollars the watched rate counts in a year. */
  readonly num: (y: Yr) => number
  /** The start year's whole outflow before income, R5r's other reading of "from that year's cash outflows". */
  readonly whole: (y: Yr) => number
}
const spendOf = (y: Yr): number => (Number.isNaN(y.spend) ? 0 : y.spend)
const RATES: readonly RateDef[] = [
  { key: 'b9', label: 'B9’s reading (R5d): dollars leaving savings to fund the year', num: (y) => y.W, whole: (y) => spendOf(y) + y.tax + y.prem },
  { key: 'noPremiums', label: 'the same with health premiums left out of the rate', num: (y) => Math.max(0, y.W - y.prem), whole: (y) => spendOf(y) + y.tax },
  { key: 'literal', label: 'RightCapital’s literal rate: a required withdrawal moved to the brokerage account and a conversion’s amount counted too', num: (y) => y.W + y.rmdToTax + y.conv, whole: (y) => spendOf(y) + y.tax + y.prem + y.rmdToTax + y.conv },
]
type StartKind = 'own' | 'whole'
const START_LABEL: Record<StartKind, string> = {
  own: 'the start year’s own watched rate',
  whole: 'the start year’s whole outflow over savings, before income',
}

/** Why a first crossing happened. This replaces the plan's first rule (U12 step 4 as first written), whose one test
 *  called a planned drawdown "the markets" and whose event label had no size or direction test (the verifier's F1, F2,
 *  N1 and N2 in the record). Two questions, each a sufficiency test on the crossing year:
 *   - Does THE PLAN ALONE cross: this year's own dollars over the savings a middle market would have left? Those
 *     savings are this future's own, replayed from the rule's start year: each year its own withdrawn dollars come out,
 *     the rest grows at the steady future's rate, and its own year-end credits go in.
 *   - Does THE MARKET ALONE cross: last year's dollars over this year's real savings (the plan's first rule)?
 *  Market alone only: the markets. Neither alone: both were needed. Both alone: either would have done it. Plan alone
 *  only: the plan, split by what on the middle market tipped it: one event that year (its own effect added to last
 *  year's dollars crosses), several small changes that year (no one event does), a crossing delayed from an earlier
 *  year (on the middle market last year's rate had already crossed), or the plan's drawdown (last year's dollars cross
 *  on this year's middle savings and did not on last year's). */
type Why = 'start' | 'markets' | 'both' | 'either' | 'event' | 'several' | 'delayed' | 'drawdown'
const PLAN_ALONE: readonly Why[] = ['event', 'several', 'delayed', 'drawdown']
const WHY_LABEL: Record<Why, string> = {
  start: 'the start year itself',
  markets: 'the markets alone',
  both: 'a market move and a plan change, both needed',
  either: 'either alone would have done it (the plan on a middle market, or the market on last year’s dollars)',
  event: 'the plan alone: an event that year',
  several: 'the plan alone: several small changes that year',
  delayed: 'the plan alone: a crossing a middle market would have made in an earlier year',
  drawdown: 'the plan alone: its own savings path (on a cut, the drawdown)',
}
const EVENTS = ['claim', 'other-income', 'spending', 'conversion', 'rmd', 'tax', 'premiums', 'another'] as const
type EventKind = (typeof EVENTS)[number]
const EVENT_LABEL: Record<EventKind, string> = {
  claim: 'a claim starting',
  'other-income': 'other income stepping',
  spending: 'the spending stepping',
  conversion: 'a conversion starting, ending or changing (its tax)',
  rmd: 'required withdrawals starting (their tax)',
  tax: 'the year’s tax stepping',
  premiums: 'premiums changing (a step at 65 or at a surcharge line, or their yearly growth)',
  another: 'another change',
}

/** Each plan event's own effect on the dollars the rate counts, this year against the year before (above zero raises
 *  them). The year's shortfall is spending less income, floored at zero, so a change in spending or income moves the
 *  dollars only by what it moves the shortfall; the tax change goes to a conversion that changed, else to required
 *  withdrawals that started, else to the tax itself. What the named events leave unexplained is "another change". */
function eventEffects(y: Yr, prev: Yr, rate: RateDef): Record<EventKind, number> {
  const dSpend = spendOf(y) - spendOf(prev)
  const dSs = y.ss - prev.ss
  const dOther = y.other - prev.other
  const gross = dSpend - dSs - dOther
  const dShortfall = gross + (y.notKept - prev.notKept)
  const k = Math.abs(gross) > 1e-9 ? dShortfall / gross : 0
  const dTax = y.tax - prev.tax
  const convChanged = Math.abs(y.conv - prev.conv) > 1
  const rmdStarted = y.rmd > 0 && prev.rmd === 0
  const e: Record<EventKind, number> = {
    claim: -dSs * k,
    'other-income': -dOther * k,
    spending: dSpend * k,
    conversion: convChanged ? dTax : 0,
    rmd: !convChanged && rmdStarted ? dTax : 0,
    tax: !convChanged && !rmdStarted ? dTax : 0,
    premiums: rate.key === 'noPremiums' ? 0 : y.prem - prev.prem,
    another: 0,
  }
  if (rate.key === 'literal') {
    e.conversion += y.conv - prev.conv
    e.rmd += y.rmdToTax - prev.rmdToTax
  }
  const named = EVENTS.reduce((sum, key) => sum + e[key], 0)
  e.another = rate.num(y) - rate.num(prev) - named
  return e
}

interface Crossing {
  readonly kind: 'cut' | 'raise' | 'none'
  /** The year whose rate crossed (the change lands the year after). −1 for none. */
  readonly t: number
  readonly why: Why | null
  /** For 'event', and for 'both' where one event with the market is enough: the event, the largest such in the
   *  crossing's direction. Null on 'both' where it took several changes. */
  readonly event: EventKind | null
  /** The plan's first rule (U12 step 4 as written): last year's dollars over this year's savings still cross. */
  readonly firstRuleMarkets: boolean
  /** For a raise: how many years running, from the crossing, the rate as entered stays under the lower rail. */
  readonly run: number
  /** For a raise: how many raises running the rule would fire, by arithmetic on the entered rows: each raise adds a
   *  tenth of the year's spending figure, less any income the year does not keep, to the dollars withdrawn, with
   *  savings, tax and premiums left as entered. */
  readonly raises: number
  /** The spending multiplier after those raises. */
  readonly peak: number
  /** The year before the crossing and the crossing year, kept for `--why`. */
  readonly rows?: readonly [Yr | undefined, Yr]
  /** The starting rate at the rule's start was zero (R5n: no rails until a death sets it again). */
  readonly zeroStart: boolean
}

interface FutureShape {
  /** The rule's start year (R5a), or null where no living year has everyone retired. */
  readonly start: number | null
  /** Years with someone living. */
  readonly horizon: number
  readonly firstDeath: number
  readonly age0: number
}

/** A future's first rail crossing at the defaults with the skip off. Its year and direction are exact from the entered
 *  run; its cause is the labelling rule above. An event counts only where a living year follows it, since a cut or a
 *  raise lands the year after. */
function firstCrossing(yrs: ReadonlyMap<number, Yr>, mid: ReadonlyMap<number, number>, shape: FutureShape, rate: RateDef, startKind: StartKind): Crossing {
  const s = shape.start
  const none = (zeroStart: boolean): Crossing => ({ kind: 'none', t: -1, why: null, event: null, firstRuleMarkets: false, run: 0, raises: 0, peak: 1, zeroStart })
  if (s === null) return none(false)
  const startRateOf = (y: Yr): number => (y.S > 0 ? (startKind === 'own' ? rate.num(y) : rate.whole(y)) / y.S : 0)
  const y0 = yrs.get(s)
  if (y0 === undefined || y0.ranOut) return none(false)
  let rate0 = startRateOf(y0)
  const zeroStart = !(rate0 > 0)
  const live = (t: number, y: Yr | undefined): y is Yr =>
    y !== undefined && !y.ranOut && shape.age0 + t < RC.cutAge && t + 1 < shape.horizon
  for (let t = s; ; t++) {
    const y = yrs.get(t)
    if (!live(t, y)) return none(zeroStart)
    if (t === shape.firstDeath && shape.firstDeath > s) {
      rate0 = startRateOf(y) // R5f: the survivor's first year sets the starting rate again and fires nothing
      continue
    }
    if (!(rate0 > 0) || !(y.S > 0)) continue // R5n: no rails
    const r = rate.num(y) / y.S
    const upper = rate0 * (1 + RC.upperShare)
    const lower = rate0 * (1 - RC.lowerShare)
    const kind = r > upper ? 'cut' : r < lower ? 'raise' : null
    if (kind === null) continue
    const crosses = (x: number) => (kind === 'cut' ? x > upper : x < lower)
    let why: Why
    let event: EventKind | null = null
    let firstRuleMarkets = false
    if (t === s) why = 'start'
    else {
      const prev = yrs.get(t - 1)!
      const middle = mid.get(t)!
      const dollarsBefore = rate.num(prev)
      const marketAlone = crosses(dollarsBefore / y.S)
      const planAlone = middle > 0 && crosses(rate.num(y) / middle)
      firstRuleMarkets = marketAlone
      // The largest event, in the crossing's direction, that is enough by itself when added to last year's dollars.
      const enough = (savings: number): EventKind | null => {
        const effects = eventEffects(y, prev, rate)
        let best = 0
        let found: EventKind | null = null
        for (const key of EVENTS) {
          const inDirection = kind === 'cut' ? effects[key] : -effects[key]
          if (inDirection > best && crosses((dollarsBefore + effects[key]) / savings)) {
            best = inDirection
            found = key
          }
        }
        return found
      }
      if (marketAlone && !planAlone) why = 'markets'
      else if (marketAlone && planAlone) why = 'either'
      else if (!planAlone) {
        why = 'both'
        event = enough(y.S)
      } else if (crosses(dollarsBefore / middle)) {
        const middleBefore = mid.get(t - 1)!
        why = middleBefore > 0 && crosses(dollarsBefore / middleBefore) ? 'delayed' : 'drawdown'
      } else {
        event = enough(middle)
        why = event !== null ? 'event' : 'several'
      }
    }
    let run = 0
    let raises = 0
    let peak = 1
    if (kind === 'raise') {
      const reset = (u: number) => u === shape.firstDeath && shape.firstDeath > s
      for (let u = t; ; u++) {
        const yu = yrs.get(u)
        if (!live(u, yu) || reset(u) || !(yu.S > 0) || !(rate.num(yu) / yu.S < lower)) break
        run++
      }
      for (let u = t; ; u++) {
        const yu = yrs.get(u)
        if (!live(u, yu) || reset(u) || !(yu.S > 0)) break
        const added = Math.max(0, (peak - 1) * spendOf(yu) - yu.notKept)
        if (!((rate.num(yu) + added) / yu.S < lower)) break
        raises++
        peak *= 1 + RC.raise
      }
    }
    return { kind, t, why, event, firstRuleMarkets, run, raises, peak, zeroStart, rows: [yrs.get(t - 1), y] }
  }
}

interface DriftAt {
  /** Someone is living that year, so the future is in the fact's median (R13, fact 1). */
  readonly inPop: boolean
  /** The future had run out, as entered, by that year. */
  readonly ranOutBy: boolean
  /** Spending against the plan from skips alone: the skip sized by the price index (KTD5's choice). */
  readonly index: number
  /** The same with the skip sized by the market's inflation figure. */
  readonly market: number
  /** KTD5's rejected reading: a skip whenever the real return is at or below zero (index-sized). */
  readonly realTrigger: number
  /** The index-sized drift with the rule frozen from the year the money ran out as entered (R5o read on the entered run). */
  readonly frozen: number
}

interface FutureReading {
  readonly shape: FutureShape
  /** The year the money ran out, read from the rows; null where it lasted. */
  readonly ranOutT: number | null
  /** The start year has a funded row: the rule has something to react to. */
  readonly inPlay: boolean
  /** Rule years with a living year after them (a skip there changes the next year's spending). */
  readonly ruleYears: number
  readonly skips: number
  readonly realSkips: number
  readonly drift: readonly DriftAt[]
  readonly cross: Readonly<Record<RateDef['key'], Readonly<Record<StartKind, Crossing>>>>
  /** The first funded rule year whose return fires a skip, or −1. */
  readonly firstSkipT: number
  /** Floor and Ceiling's multiplier in its second year before the bounds: opening savings over the start year's. */
  readonly fcSecond: number | null
  /** The largest gap between a funded row's own growth factor and the same year's return rebuilt from the scores. */
  readonly growthGap: number
  /** Rows whose `alive` flags disagree with the lifespans rebuilt from the scores. */
  readonly aliveMismatch: number
  /** As entered, the first year opening savings are at or under 85% of the start year's (Floor and Ceiling's lower
   *  bound at the defaults); −1 where never. Indicative past the second year. */
  readonly fcLowerT: number
  /** The named futures only: B9's watched rate as entered in the rule's first years, each over the start year's. */
  readonly ratePath?: readonly number[]
  /** The largest gap, as a share of the year's opening savings, in the identity the middle-market replay leans on:
   *  next year's opening savings = (this year's less the dollars withdrawn) grown, plus the year-end credits. */
  readonly savingsGap: number
}

interface RunFacts {
  readonly params: SimulationParams
  readonly retire: readonly number[]
  readonly age0: number
  readonly startCalendarYear: number
  /** The real return at or below which the year's nominal return is zero or less (KTD5, `shockYearStockReturn`'s line). */
  readonly skipLine: number
  readonly marketInflation: number
  /** The steady future's one yearly growth factor: the middle market the cause rule replays savings on. */
  readonly steadyGrowth: number
}

function factsOf(params: SimulationParams): RunFacts {
  const { offsets } = personOffsetsFor(params.people)
  const startCalendarYear = params.overlay?.startCalendarYear
  if (startCalendarYear === undefined) throw new Error('the run has no tax overlay, so no build year')
  const i = params.market.inflation.mean
  return { params, retire: offsets.map((o) => o.retire), age0: params.people[0]!.currentAge, startCalendarYear, skipLine: 1 / (1 + i) - 1, marketInflation: i, steadyGrowth: oneSteadyGrowth(params) }
}

/** The year's blended real return, rebuilt from the future's scores through the engine's own transform (the loop keeps
 *  no blended return; `growthGap` holds this equal to every funded row's own growth factor). */
function returnsOf(params: SimulationParams, f: NamedFuture, years: number): number[] {
  const m = params.market
  const ls = toLogMoments(m.stock.mean, m.stock.stdDev)
  const lb = toLogMoments(m.bond.mean, m.bond.stdDev)
  const rho = m.stockBondCorrelation
  const k = Math.sqrt(Math.max(0, 1 - rho * rho))
  const w = params.stockWeight
  const out: number[] = []
  for (let t = 0; t < years; t++) {
    const zs = f.stockZ[t]!
    const zb = rho * zs + k * f.bondZ[t]!
    out.push(w * (1 + simpleReturnFromNormal(ls, zs)) + (1 - w) * (1 + simpleReturnFromNormal(lb, zb)) - 1)
  }
  return out
}

function readFuture(facts: RunFacts, future: NamedFuture, keepPath = false, rowsOut?: LedgerYearRow[]): FutureReading {
  const { params } = facts
  const one: SimulationParams = { ...params, paths: 1 }
  const out = simulate(one, 0, { namedFuture: future, ledgerRows: true })
  if (out.indeterminate || out.infeasible) throw new Error(`the one-future run was refused: ${JSON.stringify(out).slice(0, 300)}`)
  const rows = out.distribution.ledgerRows ?? []
  // U4 reads the same entered rows (each year's watched dollars, credits and inherited exit, the rule's centre).
  if (rowsOut !== undefined) rowsOut.push(...rows)

  // The lifespans, rebuilt from the scores the way `simulate` reads them.
  const deaths =
    params.longevityMode === 'fixed-horizon'
      ? params.people.map(() => params.maxHorizonYears)
      : [...sampleCouplePath(params.people.map((p) => ({ sex: p.sex, currentAge: p.currentAge })), future.longevityU).deathYearOffsets]
  const horizon = Math.max(0, Math.min(Math.max(...deaths), params.maxHorizonYears))
  const firstDeath = Math.min(...deaths)
  let start: number | null = null
  for (let t = 0; t < horizon; t++) {
    const someoneWorks = params.people.some((_, i) => t < deaths[i]! && t < facts.retire[i]!)
    if (!someoneWorks) {
      start = t
      break
    }
  }
  const shape: FutureShape = { start, horizon, firstDeath, age0: facts.age0 }

  const ret = returnsOf(params, future, horizon)
  const yrs = new Map<number, Yr>()
  let growthGap = 0
  let aliveMismatch = 0
  let ranOutT: number | null = null
  for (const r of rows) {
    const y = yrOf(r)
    yrs.set(r.t, y)
    if (r.ranOut) ranOutT = r.t
    else if (y.growth !== 0) growthGap = Math.max(growthGap, Math.abs(y.growth - (1 + ret[r.t]!)))
    if (r.alive.some((a, i) => a !== r.t < deaths[i]!)) aliveMismatch++
  }

  const inPlay = start !== null && yrs.get(start) !== undefined && !yrs.get(start)!.ranOut

  // Skips read only the year's return. A skip settled in year t changes year t + 1, so it counts where t + 1 is lived.
  let ruleYears = 0
  let skips = 0
  let realSkips = 0
  let firstSkipT = -1
  if (start !== null) {
    for (let t = start; t + 1 < horizon; t++) {
      ruleYears++
      const nominalDown = ret[t]! <= facts.skipLine
      if (nominalDown) skips++
      if (ret[t]! <= 0) realSkips++
      const y = yrs.get(t)
      if (nominalDown && firstSkipT < 0 && y !== undefined && !y.ranOut) firstSkipT = t
    }
  }

  const drift: DriftAt[] = DRIFT_AGES.map((age) => {
    const tA = age - facts.age0
    if (tA < 0 || tA >= horizon) return { inPop: false, ranOutBy: false, index: 1, market: 1, realTrigger: 1, frozen: 1 }
    let index = 1
    let market = 1
    let realTrigger = 1
    let frozen = 1
    if (start !== null) {
      for (let t = start; t < tA; t++) {
        const step = framePriceStep(facts.startCalendarYear, facts.startCalendarYear + t, 0)
        if (ret[t]! <= facts.skipLine) {
          index /= step
          market /= 1 + facts.marketInflation
          if (ranOutT === null || t < ranOutT) frozen /= step
        }
        if (ret[t]! <= 0) realTrigger /= step
      }
    }
    return { inPop: true, ranOutBy: ranOutT !== null && ranOutT <= tA, index, market, realTrigger, frozen }
  })

  // The savings a middle market would have left, replayed from the rule's start on this future's own dollars; and the
  // identity the replay leans on, held against the rows with each year's real growth.
  const mid = new Map<number, number>()
  let savingsGap = 0
  if (inPlay && start !== null) {
    mid.set(start, yrs.get(start)!.S)
    for (let t = start; ; t++) {
      const y = yrs.get(t)
      const next = yrs.get(t + 1)
      if (y === undefined || y.ranOut || next === undefined) break
      mid.set(t + 1, Math.max(0, (mid.get(t)! - y.W) * facts.steadyGrowth + y.credit - next.leaving))
      if (y.growth !== 0 && y.S > 0) savingsGap = Math.max(savingsGap, Math.abs((y.S - y.W) * y.growth + y.credit - next.leaving - next.S) / y.S)
    }
  }

  const cross = Object.fromEntries(
    RATES.map((rate) => [rate.key, { own: firstCrossing(yrs, mid, shape, rate, 'own'), whole: firstCrossing(yrs, mid, shape, rate, 'whole') }]),
  ) as FutureReading['cross']

  let fcSecond: number | null = null
  let fcLowerT = -1
  if (inPlay && start !== null) {
    const S0 = yrs.get(start)!.S
    const y1 = yrs.get(start + 1)
    if (y1 !== undefined && S0 > 0 && start + 1 < horizon) fcSecond = y1.S / S0
    if (S0 > 0) {
      for (let t = start + 1; t < horizon; t++) {
        const y = yrs.get(t)
        if (y === undefined) break
        if (y.S / S0 <= 1 - RC.fcLower) {
          fcLowerT = t
          break
        }
      }
    }
  }

  let ratePath: number[] | undefined
  if (keepPath && inPlay && start !== null) {
    const y0 = yrs.get(start)!
    const rate0 = y0.S > 0 ? y0.W / y0.S : 0
    ratePath = []
    for (let t = start; t < start + 10; t++) {
      const y = yrs.get(t)
      if (y === undefined || y.ranOut || !(y.S > 0) || !(rate0 > 0)) break
      ratePath.push(y.W / y.S / rate0)
    }
  }

  return { shape, ranOutT, inPlay, ruleYears, skips, realSkips, drift, cross, firstSkipT, fcSecond, growthGap, aliveMismatch, fcLowerT, savingsGap, ...(ratePath !== undefined ? { ratePath } : {}) }
}

// ---------------------------------------------------------------------------------------------
// One seed: every future, the method's proof, and the two named futures
// ---------------------------------------------------------------------------------------------

interface SeedReading {
  readonly run: SeedRun
  readonly facts: RunFacts
  readonly futures: readonly FutureReading[]
  /** The method's proof: futures whose run-out year from the rows equals the many-futures run's own. */
  readonly agree: number
  readonly survival: number
  readonly runOutsMany: number
  readonly steady: FutureReading
  readonly rough: FutureReading | string
  readonly seconds: number
}

function measureSeed(run: SeedRun): SeedReading | string {
  const t0 = Date.now()
  const { params, seed } = run
  if (params.overlay?.taxEnabled !== true) return 'the run carries no tax overlay, so it has no year rows'
  const many = simulate(params, seed)
  if (many.indeterminate || many.infeasible) return `the seed’s own run was refused: ${JSON.stringify(many).slice(0, 200)}`
  const facts = factsOf(params)
  const draws = buildDraws(seed, params.paths, params.maxHorizonYears, params.people.length)
  const futures: FutureReading[] = []
  let agree = 0
  for (let p = 0; p < params.paths; p++) {
    const f = readFuture(facts, { stockZ: draws.stockZ[p]!, bondZ: draws.bondZ[p]!, longevityU: draws.longevityU[p]! })
    futures.push(f)
    const own = many.distribution.depletionYears[p]!
    if ((f.ranOutT === null && own === NEVER_DEPLETED) || f.ranOutT === own) agree++
  }
  const steady = readFuture(facts, steadyFuture(params), true)
  const roughF = roughFuture(params)
  const rough = roughF.ok ? readFuture(facts, roughF.future, true) : `refused: ${roughF.reason}`
  return {
    run,
    facts,
    futures,
    agree,
    survival: many.distribution.survivalFraction,
    runOutsMany: many.distribution.depletionYears.filter((d) => d !== NEVER_DEPLETED).length,
    steady,
    rough,
    seconds: (Date.now() - t0) / 1000,
  }
}

// ---------------------------------------------------------------------------------------------
// Printing
// ---------------------------------------------------------------------------------------------

const n0 = (x: number) => Math.round(x).toLocaleString('en-US')
const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`
const share = (k: number, n: number) => (n === 0 ? '0 of 0' : `${n0(k)} (${pct(k / n)})`)
const quantile = (sortedAsc: readonly number[], q: number): number =>
  sortedAsc.length === 0 ? Number.NaN : sortedAsc[Math.min(sortedAsc.length - 1, Math.max(0, Math.ceil(q * sortedAsc.length) - 1))]!
const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)
const table = (head: readonly string[], rows: readonly (readonly string[])[]) => {
  console.log(`| ${head.join(' | ')} |`)
  console.log(`|${head.map(() => '---').join('|')}|`)
  for (const r of rows) console.log(`| ${r.join(' | ')} |`)
  console.log('')
}
const name = (r: SeedReading) => `\`${r.run.key}\``
const ageAt = (r: SeedReading, t: number) => r.facts.age0 + t

function printSeeds(readings: readonly SeedReading[]): void {
  console.log('## The seeds, and the method’s proof\n')
  table(
    ['Seed', 'The run read', 'Shape', 'Futures', 'Run-out year from the rows = the seed’s own run', 'Run out (rows)', 'Run out (the seed’s own run)', 'The seed’s own share lasting', 'Largest growth gap', 'Rows whose living flags disagree', 'Largest gap in the savings identity (share of the year’s savings)'],
    readings.map((r) => {
      const rowsOut = r.futures.filter((f) => f.ranOutT !== null).length
      return [
        name(r), r.run.route, shapeOf(r.run.params), n0(r.futures.length),
        `${n0(r.agree)} of ${n0(r.futures.length)}`, n0(rowsOut), n0(r.runOutsMany), pct(r.survival, 2),
        Math.max(...r.futures.map((f) => f.growthGap)).toExponential(1), n0(r.futures.reduce((s, f) => s + f.aliveMismatch, 0)), Math.max(...r.futures.map((f) => f.savingsGap)).toExponential(1),
      ]
    }),
  )
  table(
    ['Seed', 'Futures', 'The rule never starts (no living year with everyone retired)', 'It starts in a year the money has already run out', 'In play: the start year is funded', 'Start year, the middle future (first person’s age)', 'Start year 0'],
    readings.map((r) => {
      const never = r.futures.filter((f) => f.shape.start === null).length
      const inPlay = r.futures.filter((f) => f.inPlay)
      const starts = sorted(inPlay.map((f) => f.shape.start!))
      const mid = quantile(starts, 0.5)
      return [name(r), n0(r.futures.length), n0(never), n0(r.futures.length - never - inPlay.length), n0(inPlay.length), inPlay.length === 0 ? 'none in play' : `year ${mid} (age ${ageAt(r, mid)})`, share(starts.filter((s) => s === 0).length, inPlay.length)]
    }),
  )
}

function printSkips(readings: readonly SeedReading[]): void {
  console.log('## The skipped raise: how often the year’s return would fire it (read from the return alone, exact)\n')
  console.log(
    'A rule year is a year from the rule’s start with a living year after it, in every future whose rule starts, counted whether or not the money has run out as entered (the shares are the same over funded years alone). The nominal test is the plan’s (KTD5): the real return at or below 1/(1 + 3%) − 1. The real test is the reading KTD5 rejected.\n',
  )
  table(
    ['Seed', 'Rule years, all futures', 'Nominal return zero or less', 'Skips per future: middle (1 in 10 lowest to 1 in 10 highest)', 'Futures with at least one skip (of those whose rule starts)', 'Real return zero or less (rejected)', 'Skips per future under it: middle'],
    readings.map((r) => {
      const fs = r.futures.filter((f) => f.shape.start !== null)
      const years = fs.reduce((s, f) => s + f.ruleYears, 0)
      const sk = sorted(fs.map((f) => f.skips))
      const rs = sorted(fs.map((f) => f.realSkips))
      return [
        name(r), n0(years), share(fs.reduce((s, f) => s + f.skips, 0), years),
        `${quantile(sk, 0.5)} (${quantile(sk, 0.1)} to ${quantile(sk, 0.9)})`, share(fs.filter((f) => f.skips > 0).length, fs.length),
        share(fs.reduce((s, f) => s + f.realSkips, 0), years), `${quantile(rs, 0.5)}`,
      ]
    }),
  )
}

function printDrift(readings: readonly SeedReading[]): void {
  console.log('## The drift from skips alone (a skip reads only the year’s return; exact but for the run-out year)\n')
  console.log(
    'Living spending under the rule against the plan, before the essentials stop it (R7 is not applied here; U4 reads it through the rule). Each figure is over the futures with someone living at that age of the first person; a future whose rule has not started counts at 100%. The rule stops reacting once the money is gone (R5o), and under the rule that year comes no earlier than it does as entered, so two readings bracket the real figure: "frozen" stops the skips in the year the money ran out as entered, "never frozen" lets them run on. Where few futures have run out the two are the same.\n',
  )
  const rows: string[][] = []
  for (const r of readings) {
    DRIFT_AGES.forEach((age, i) => {
      const pop = r.futures.filter((f) => f.drift[i]!.inPop)
      if (pop.length === 0 || age - r.facts.age0 < 0) {
        rows.push([name(r), `${age}`, '0', '', '', '', '', '', '', ''])
        return
      }
      const col = (pick: (d: DriftAt) => number) => sorted(pop.map((f) => pick(f.drift[i]!)))
      const idx = col((d) => d.index)
      rows.push([
        name(r), `${age}`, share(pop.length, r.futures.length), share(pop.filter((f) => f.drift[i]!.ranOutBy).length, pop.length),
        pct(quantile(col((d) => d.frozen), 0.5)), pct(quantile(col((d) => d.frozen), 0.1)), pct(quantile(idx, 0.5)), pct(quantile(idx, 0.1)), pct(quantile(col((d) => d.market), 0.5)), pct(quantile(col((d) => d.realTrigger), 0.5)),
      ])
    })
  }
  table(
    ['Seed', 'First person’s age', 'Futures with someone living (of all)', 'Of them, run out as entered by then', 'Middle future: spending against the plan, frozen at the entered run-out (skip sized by the price index)', 'The 1 in 10 lowest, frozen', 'Middle, never frozen', 'The 1 in 10 lowest, never frozen', 'Middle, never frozen, skip sized by the market’s 3%', 'Middle, never frozen, under the rejected real-return test'],
    rows,
  )
}

const whyWords = (c: Crossing): string => (c.event !== null ? `${WHY_LABEL[c.why!]} (${EVENT_LABEL[c.event]})` : WHY_LABEL[c.why!])
const crossWords = (r: SeedReading, c: Crossing): string =>
  c.kind === 'none'
    ? c.zeroStart ? 'no rails (the starting rate is zero)' : 'crosses no rail'
    : `a ${c.kind} from year ${c.t} (age ${ageAt(r, c.t)}): ${whyWords(c)}${c.kind === 'raise' ? `; under the lower rail ${c.run} years running as entered; by arithmetic ${c.raises} raises running, to ${pct(c.peak, 0)} of the plan` : ''}`

function printNamed(readings: readonly SeedReading[]): void {
  console.log('## The steady future and the rough future\n')
  console.log('One future each (the year-by-year table’s two). The crossings are at B9’s rate with the skip off.\n')
  const line = (r: SeedReading, label: string, f: FutureReading | string): string[] => {
    if (typeof f === 'string') return [name(r), label, f, '', '', '', '', '']
    return [
      name(r), label, f.ranOutT === null ? 'lasts' : `runs out in year ${f.ranOutT} (age ${ageAt(r, f.ranOutT)})`,
      `${f.skips} in ${f.ruleYears} rule years${f.firstSkipT >= 0 ? `, the first after year ${f.firstSkipT}` : ''}`,
      crossWords(r, f.cross.b9.own), crossWords(r, f.cross.b9.whole),
      f.ratePath === undefined || f.ratePath.length === 0 ? 'no rate' : f.ratePath.map((x) => pct(x, 0)).join(', '),
      f.fcLowerT >= 0 ? `year ${f.fcLowerT} (age ${ageAt(r, f.fcLowerT)})` : 'never',
    ]
  }
  table(
    ['Seed', 'Future', 'As entered', 'Skips', `First crossing, starting rate = ${START_LABEL.own}`, `First crossing, starting rate = ${START_LABEL.whole}`, 'The watched rate as entered over the start year’s, the rule’s first ten years (under 80% is below the lower rail)', 'Floor and Ceiling: savings first at or under 85% of the start year’s (as entered, indicative)'],
    readings.flatMap((r) => [line(r, 'steady', r.steady), line(r, 'rough', r.rough)]),
  )
}

/** The plan events behind the crossings that needed one, by the one that moved the dollars most. */
function eventCells(crossings: readonly Crossing[]): string {
  const of = crossings.filter((c) => c.event !== null || c.why === 'both' || c.why === 'several')
  if (of.length === 0) return 'none'
  const named = EVENTS.map((event) => ({ label: EVENT_LABEL[event], k: of.filter((c) => c.event === event).length }))
  const cells = [...named, { label: 'no one change was enough (several together)', k: of.filter((c) => c.event === null).length }]
  return cells
    .filter((x) => x.k > 0)
    .sort((a, b) => b.k - a.k)
    .map((x) => `${x.label} ${share(x.k, of.length)}`)
    .join('; ')
}

function printCrossings(readings: readonly SeedReading[]): void {
  console.log('## Each future’s first rail crossing at the defaults, the skip off\n')
  console.log(
    'The crossing’s year and direction are exact from the entered run. Counted over the futures in play (the rule’s start year is funded). A crossing counts before the first person is 80, in a year with a living year after it, never in the first-death year (which sets the starting rate again) and never in the year the money runs out. "Years from the start" is the middle future’s.\n',
  )
  console.log(
    'Why it crossed is a labelling rule, from two tests on the crossing year. Does the plan alone cross: the year’s own dollars over the savings a middle market would have left (that future’s own savings replayed from the rule’s start: its own withdrawn dollars out each year, the rest grown at the steady future’s rate, its own year-end credits in)? Does the market alone cross: last year’s dollars over the year’s real savings? Where only the plan does, the columns split it by what tipped it on the middle market: one event that year (its own effect added to last year’s dollars is enough, and the largest such is named), several small changes that year, a crossing the middle market would have made in an earlier year (a market move only delayed it), or the plan’s drawdown. The last column is the plan’s first rule (U12 step 4 as first written: the market-alone test by itself), which called a planned drawdown the markets.\n',
  )
  for (const rate of RATES) {
    for (const startKind of ['own', 'whole'] as const) {
      console.log(`### The rate: ${rate.label}. The starting rate: ${START_LABEL[startKind]}\n`)
      table(
        ['Seed', 'Futures in play', 'First crossing a raise', 'First crossing a cut', 'No crossing', 'Of those, no rails (starting rate zero)', 'A raise: years from the start', 'A cut: years from the start'],
        readings.map((r) => {
          const inPlay = r.futures.filter((f) => f.inPlay)
          const cs = inPlay.map((f) => ({ c: f.cross[rate.key][startKind], s: f.shape.start! }))
          const raises = cs.filter((x) => x.c.kind === 'raise')
          const cuts = cs.filter((x) => x.c.kind === 'cut')
          const nones = cs.filter((x) => x.c.kind === 'none')
          const mid = (xs: typeof cs) => (xs.length === 0 ? '' : `${quantile(sorted(xs.map((x) => x.c.t - x.s)), 0.5)}`)
          return [
            name(r), n0(inPlay.length), share(raises.length, inPlay.length), share(cuts.length, inPlay.length), share(nones.length, inPlay.length),
            n0(nones.filter((x) => x.c.zeroStart).length), mid(raises), mid(cuts),
          ]
        }),
      )
      const rows: string[][] = []
      for (const r of readings) {
        for (const kind of ['raise', 'cut'] as const) {
          const cs = r.futures.filter((f) => f.inPlay).map((f) => f.cross[rate.key][startKind]).filter((c) => c.kind === kind)
          if (cs.length === 0) continue
          const by = (w: Why) => share(cs.filter((c) => c.why === w).length, cs.length)
          rows.push([name(r), `first ${kind}s`, n0(cs.length), share(cs.filter((c) => c.why === 'either' || c.why === 'start' || PLAN_ALONE.includes(c.why!)).length, cs.length), by('markets'), by('both'), by('either'), share(cs.filter((c) => PLAN_ALONE.includes(c.why!)).length, cs.length), by('event'), by('several'), by('delayed'), by('drawdown'), by('start'), eventCells(cs), share(cs.filter((c) => c.firstRuleMarkets).length, cs.length)])
        }
      }
      table(
        ['Seed', 'Crossings', 'Count', 'Crosses on a middle market too, in all (the next columns from "either" on)', 'The markets alone', 'Both needed: a market move and a plan change', 'Either alone would have done it (the plan on a middle market, or the market on last year’s dollars)', 'The plan alone, in all', 'Of it: an event that year', 'Of it: several small changes that year', 'Of it: delayed from an earlier year', 'Of it: the plan’s own savings path', 'The start year itself', 'The plan change, where one was needed (the plan alone, or with the market)', 'Called "the markets" by the plan’s first rule'],
        rows,
      )
    }
  }
}

function printRaiseRuns(readings: readonly SeedReading[]): void {
  console.log('## Where the plan alone causes the first raise: how long the rate stays under the lower rail\n')
  console.log(
    'B9’s rate. Over the futures whose first crossing is a raise the plan alone caused, or the start year itself. Two counts. "As entered" is years running from the crossing with the entered rate still under the lower rail; it is an upper limit, since each raise lifts the rate back toward the rail. "By arithmetic" replays the raises on the entered rows until the rate is back over the lower rail, the first person is 80, a first death sets the rate again or the money runs out: each raise adds a tenth of the year’s spending figure, less any income the year does not keep, to the dollars withdrawn. It leaves savings, tax and premiums as entered (the real rule would draw savings down faster and pay more tax, which end the run sooner) and it raises the whole spending figure where the rule raises living spending only (which makes each raise too big, so the real run is longer). Indicative in both directions; U4 reads the real count through the rule.\n',
  )
  const rows: string[][] = []
  for (const r of readings) {
    for (const startKind of ['own', 'whole'] as const) {
      const cs = r.futures.filter((f) => f.inPlay).map((f) => f.cross.b9[startKind]).filter((c) => c.kind === 'raise' && (c.why === 'start' || PLAN_ALONE.includes(c.why!)))
      if (cs.length === 0) {
        rows.push([name(r), START_LABEL[startKind], '0', '', '', '', '', '', '', ''])
        continue
      }
      const runs = sorted(cs.map((c) => c.run))
      const raises = sorted(cs.map((c) => c.raises))
      const peaks = sorted(cs.map((c) => c.peak))
      const atLeast = (k: number) => share(raises.filter((x) => x >= k).length, raises.length)
      rows.push([
        name(r), START_LABEL[startKind], n0(cs.length), `${quantile(runs, 0.5)} (${quantile(runs, 0.9)}; ${runs.at(-1)})`,
        `${quantile(raises, 0.5)} (${quantile(raises, 0.1)} to ${quantile(raises, 0.9)})`, atLeast(2), atLeast(3), atLeast(4), atLeast(5),
        `${pct(quantile(peaks, 0.5), 0)} (${pct(quantile(peaks, 0.1), 0)} to ${pct(quantile(peaks, 0.9), 0)})`,
      ])
    }
  }
  table(
    ['Seed', 'Starting rate', 'Futures', 'Years under the rail as entered: middle (1 in 10 longest; longest)', 'Raises running by arithmetic: middle (1 in 10 fewest to most)', '2 or more raises', '3 or more', '4 or more', '5 or more', 'Spending after them against the plan: middle (1 in 10 lowest to highest)'],
    rows,
  )
}

function printFirstEvent(readings: readonly SeedReading[]): void {
  console.log('## With the skip on: each future’s first rule event of either kind (exact)\n')
  console.log('B9’s rate, over the futures in play. A skip counts in a funded rule year with a living year after it.\n')
  const rows: string[][] = []
  for (const r of readings) {
    for (const startKind of ['own', 'whole'] as const) {
      const inPlay = r.futures.filter((f) => f.inPlay)
      let skipFirst = 0
      let railFirst = 0
      let same = 0
      let neither = 0
      for (const f of inPlay) {
        const c = f.cross.b9[startKind]
        const tc = c.kind === 'none' ? Number.POSITIVE_INFINITY : c.t
        const ts = f.firstSkipT < 0 ? Number.POSITIVE_INFINITY : f.firstSkipT
        if (tc === Number.POSITIVE_INFINITY && ts === Number.POSITIVE_INFINITY) neither++
        else if (ts < tc) skipFirst++
        else if (tc < ts) railFirst++
        else same++
      }
      rows.push([name(r), START_LABEL[startKind], n0(inPlay.length), share(skipFirst, inPlay.length), share(railFirst, inPlay.length), share(same, inPlay.length), share(neither, inPlay.length)])
    }
  }
  table(['Seed', 'Starting rate', 'Futures in play', 'A skip first', 'A rail crossing first', 'Both in the same year', 'No event at all'], rows)
}

function printZeroStart(readings: readonly SeedReading[]): void {
  console.log('## Futures whose starting rate is zero (R5n)\n')
  table(
    ['Seed', 'Futures in play', `Zero under ${START_LABEL.own}`, `Zero under ${START_LABEL.whole}`],
    readings.map((r) => {
      const inPlay = r.futures.filter((f) => f.inPlay)
      const zero = (k: StartKind) => inPlay.filter((f) => f.cross.b9[k].zeroStart).length
      return [name(r), n0(inPlay.length), share(zero('own'), inPlay.length), share(zero('whole'), inPlay.length)]
    }),
  )
}

function printFloorCeiling(readings: readonly SeedReading[]): void {
  console.log('## Floor and Ceiling’s second year (exact: the first year its spending can differ from the plan)\n')
  console.log(
    'The rule’s spending in a year is the plan’s times that year’s opening savings over the start year’s, held between 85% and 120%. Over the futures in play with a second rule year. The last column reads past the second year on the entered run, so it is indicative only: the year opening savings are first at or under 85% of the start year’s.\n',
  )
  table(
    ['Seed', 'Futures with a second rule year', 'At the lower bound (savings at or under 85%)', 'At the upper bound (at or over 120%)', 'Opening savings over the start year’s, every such future: middle (1 in 10 lowest to highest)', 'Middle future: first year at or under 85%, as entered (years from the start)', 'Futures that never get there, as entered'],
    readings.map((r) => {
      const fs = r.futures.filter((f) => f.fcSecond !== null)
      const m = sorted(fs.map((f) => f.fcSecond!))
      const reach = r.futures.filter((f) => f.inPlay)
      const ts = sorted(reach.filter((f) => f.fcLowerT >= 0).map((f) => f.fcLowerT - f.shape.start!))
      const never = reach.length - ts.length
      const midAll = never * 2 >= reach.length ? 'never' : `${quantile(sorted([...ts, ...new Array<number>(never).fill(Number.POSITIVE_INFINITY)]), 0.5)}`
      return [
        name(r), n0(fs.length), share(m.filter((x) => x <= 1 - RC.fcLower).length, fs.length), share(m.filter((x) => x >= 1 + RC.fcUpper).length, fs.length),
        fs.length === 0 ? 'none in play' : `${quantile(m, 0.5).toFixed(3)} (${quantile(m, 0.1).toFixed(3)} to ${quantile(m, 0.9).toFixed(3)})`, reach.length === 0 ? 'none in play' : midAll, share(never, reach.length),
      ]
    }),
  )
}

// =============================================================================================
// U4 (the plan's U4, steps 1 and 2): what the rule itself does, read through `simulate` with the rule on the params
// =============================================================================================

type RuleKind = 'G' | 'G0' | 'FC'
const RULE_KINDS: readonly RuleKind[] = ['G', 'G0', 'FC']
const KIND_LABEL: Record<RuleKind, string> = { G: 'Guardrails', G0: 'Guardrails, skip off', FC: 'Floor and Ceiling' }

/** RightCapital's Guardrails defaults (the plan's R1; `RC` above): the skip on and the starting rate calculated. */
const RC_GUARDRAILS: GuardrailsSettings = {
  style: 'guardrails',
  cutBeforeAge: RC.cutAge,
  raiseBeforeAge: RC.raiseAge,
  cutTriggerShare: RC.upperShare,
  raiseTriggerShare: RC.lowerShare,
  cutSize: RC.cut,
  raiseSize: RC.raise,
  skipInflationAfterLoss: true,
  startingRate: 'calculated',
}
const RC_SETTINGS: Record<RuleKind, GuardrailsSettings | FloorCeilingSettings> = {
  G: RC_GUARDRAILS,
  G0: { ...RC_GUARDRAILS, skipInflationAfterLoss: false },
  FC: { style: 'floor-and-ceiling', lowerShare: RC.fcLower, upperShare: RC.fcUpper },
}
/** R8's hold figure on a plan with no budget. RightCapital has no such figure and no dev seed carries one yet (U5), so
 *  the script types 60% of the spending figure, the U3 tests' own figure (`spendingRuleTrack.test.ts`, `withRule`). */
const HOLD_SHARE = 0.6

/** The seed's params with one rule on them. A plan with no budget carries the hold figure; a plan with a budget carries
 *  its entered out-of-pocket medical as the held medical (KTD3: `compileBudget` folds that same figure into its fixed
 *  part each year, so the rule must leave it out of living spending). */
function ruleOn(run: SeedRun, kind: RuleKind, typedStart?: number): SimulationParams {
  const base = RC_SETTINGS[kind]
  const settings = typedStart !== undefined && base.style === 'guardrails' ? { ...base, startingRate: typedStart } : base
  const p = run.params
  const oop = run.draft.health.oopMedicalAnnual
  const figures = p.budget === undefined ? { holdFigureReal: HOLD_SHARE * p.annualSpendingReal } : oop !== undefined ? { heldMedicalReal: oop } : {}
  const rule: SpendingRule = { ...settings, ...figures }
  return { ...p, spendingRule: rule }
}

function resolvedRun(out: SimOutput, what: string): Distribution {
  if (out.indeterminate || out.infeasible) throw new Error(`${what}: the run was refused: ${out.reason}`)
  return out.distribution
}
function ruleRead(d: Distribution, what: string): SpendingRuleRead {
  const r = d.rule
  if (r === undefined) throw new Error(`${what}: the run carries no rule reading`)
  if ('unread' in r) throw new Error(`${what}: the rule's reading is UNREAD: ${r.reason}`)
  return r
}
function ruleRowsOf(params: SimulationParams, future: NamedFuture, what: string): { rows: readonly LedgerYearRow[]; read: SpendingRuleRead } {
  const d = resolvedRun(simulate({ ...params, paths: 1 }, 0, { namedFuture: future, ledgerRows: true, ledgerTrack: 'rule' }), what)
  if (d.ledgerRows === undefined) throw new Error(`${what}: the rule track returned no rows`)
  return { rows: d.ledgerRows, read: ruleRead(d, what) }
}
function enteredRowsOf(params: SimulationParams, future: NamedFuture, what: string): readonly LedgerYearRow[] {
  const d = resolvedRun(simulate({ ...params, paths: 1 }, 0, { namedFuture: future, ledgerRows: true }), what)
  if (d.ledgerRows === undefined) throw new Error(`${what}: the entered run returned no rows`)
  return d.ledgerRows
}
/** A future's lifespans the way `simulate` reads them (no lifespan shift rides a dev seed's own run). */
function deathsOf(params: SimulationParams, future: NamedFuture): { deaths: number[]; horizon: number } {
  const deaths =
    params.longevityMode === 'fixed-horizon'
      ? params.people.map(() => params.maxHorizonYears)
      : [...sampleCouplePath(params.people.map((p) => ({ sex: p.sex, currentAge: p.currentAge })), future.longevityU).deathYearOffsets]
  return { deaths, horizon: Math.max(0, Math.min(Math.max(...deaths), params.maxHorizonYears)) }
}

/** An inherited balance that left the run this year, as the row records it (the entered pass's `exits`). */
const rowLeaving = (r: LedgerYearRow): number => (r.inherited ?? []).reduce((s, e) => s + e.leftTheRun, 0)
/** The year-end credits the entered pass records for the centre (`taxOverlay.ts`: deposits, then the left-over credit
 *  and one-time money as one local), in the engine's own order of addition; a run-out year credits nothing. */
function rowCredits(r: LedgerYearRow): number {
  if (r.ranOut) return 0
  const c = r.contribution
  const contributionTotal = c.taxable + c.pretax + c.roth + c.hsa
  const oneTime = r.oneTimeIn ?? 0
  const yearEnd = oneTime > 0 ? r.leftOverCredit + oneTime : r.leftOverCredit
  return yearEnd > 0 ? contributionTotal + yearEnd : contributionTotal
}
const has = (events: number, bit: number): boolean => (events & bit) !== 0
const ofTen = (s: number): number => xOfTenClamp(quantizeSurvival(s))

/** The middle growth of the blend itself: the yearly growth of the middle future of the portfolio held at its stock
 *  weight, exp(E[ln g]) with g the year's blended growth through the engine's own transform. Worked by Gauss–Hermite
 *  quadrature over the two scores (the bond's mixed through the correlation as `simulate` mixes it), from the run's own
 *  market figures. Its proof: the same quadrature's E[g] equals the blend of the two assets' means, which the
 *  transform matches by construction (`meanGap`). */
function blendMiddleGrowth(params: SimulationParams): { readonly blend: number; readonly meanGap: number } {
  const n = 48
  const x = new Array<number>(n).fill(0)
  const wt = new Array<number>(n).fill(0)
  const m = Math.floor((n + 1) / 2)
  let z = 0
  let pp = 0
  for (let i = 0; i < m; i++) {
    if (i === 0) z = Math.sqrt(2 * n + 1) - 1.85575 * Math.pow(2 * n + 1, -0.16667)
    else if (i === 1) z -= (1.14 * Math.pow(n, 0.426)) / z
    else if (i === 2) z = 1.86 * z - 0.86 * x[0]!
    else if (i === 3) z = 1.91 * z - 0.91 * x[1]!
    else z = 2 * z - x[i - 2]!
    for (let its = 0; its < 100; its++) {
      let p1 = Math.pow(Math.PI, -0.25)
      let p2 = 0
      for (let j = 0; j < n; j++) {
        const p3 = p2
        p2 = p1
        p1 = z * Math.sqrt(2 / (j + 1)) * p2 - Math.sqrt(j / (j + 1)) * p3
      }
      pp = Math.sqrt(2 * n) * p2
      const z1 = z
      z = z1 - p1 / pp
      if (Math.abs(z - z1) <= 1e-14) break
    }
    x[i] = z
    x[n - 1 - i] = -z
    wt[i] = 2 / (pp * pp)
    wt[n - 1 - i] = wt[i]!
  }
  const mk = params.market
  const ls = toLogMoments(mk.stock.mean, mk.stock.stdDev)
  const lb = toLogMoments(mk.bond.mean, mk.bond.stdDev)
  const rho = mk.stockBondCorrelation
  const k = Math.sqrt(Math.max(0, 1 - rho * rho))
  const w = params.stockWeight
  let eLog = 0
  let eG = 0
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const zs = Math.SQRT2 * x[i]!
      const zb = rho * zs + k * Math.SQRT2 * x[j]!
      const g = w * (1 + simpleReturnFromNormal(ls, zs)) + (1 - w) * (1 + simpleReturnFromNormal(lb, zb))
      const weight = (wt[i]! * wt[j]!) / Math.PI
      eLog += weight * Math.log(g)
      eG += weight * g
    }
  }
  return { blend: Math.exp(eLog), meanGap: Math.abs(eG - (w * (1 + mk.stock.mean) + (1 - w) * (1 + mk.bond.mean))) }
}

/** The same middle growth read from the run's own draws (every future, every year): a cross-check of the quadrature. */
function blendGrowthFromDraws(params: SimulationParams, draws: ReturnType<typeof buildDraws>): number {
  const mk = params.market
  const ls = toLogMoments(mk.stock.mean, mk.stock.stdDev)
  const lb = toLogMoments(mk.bond.mean, mk.bond.stdDev)
  const rho = mk.stockBondCorrelation
  const k = Math.sqrt(Math.max(0, 1 - rho * rho))
  const w = params.stockWeight
  let sum = 0
  let count = 0
  for (let p = 0; p < draws.stockZ.length; p++) {
    const sz = draws.stockZ[p]!
    const bz = draws.bondZ[p]!
    for (let t = 0; t < sz.length; t++) {
      const zs = sz[t]!
      const g = w * (1 + simpleReturnFromNormal(ls, zs)) + (1 - w) * (1 + simpleReturnFromNormal(lb, rho * zs + k * bz[t]!))
      sum += Math.log(g)
      count++
    }
  }
  return Math.exp(sum / count)
}

const CLASSES = ['claim', 'age65', 'firstRmd', 'death', 'survivor', 'anyPlanEvent', 'ordinary'] as const
type ClassKey = (typeof CLASSES)[number]
const CLASS_LABEL: Record<ClassKey, string> = {
  claim: 'a claim starting (either person)',
  age65: 'either living person turning 65',
  firstRmd: 'the first required withdrawal',
  death: 'the first-death year',
  survivor: 'a survivor year (after the first-death year)',
  anyPlanEvent: 'any of the first four',
  ordinary: 'an ordinary year (none of the above)',
}
const SINCE_BINS = ['before', '0', '1', '2', '3', '4', '5', '6 to 10', '11 on'] as const
type SinceBin = (typeof SINCE_BINS)[number]
const sinceBin = (k: number): SinceBin => (k < 0 ? 'before' : k <= 5 ? (String(k) as SinceBin) : k <= 10 ? '6 to 10' : '11 on')
const CAUSES = ['ran-out-as-entered', 'no-entered-dollars', 'no-steady-savings', 'no-centre'] as const
type Cause = (typeof CAUSES)[number]
const CAUSE_LABEL: Record<Cause, string> = {
  'ran-out-as-entered': 'the future had run out as entered',
  'no-entered-dollars': 'the entered plan drew nothing that year',
  'no-steady-savings': 'the steady-market savings were gone',
  'no-centre': 'the test’s figure x was not a finite number above 0 (the engine’s `no-reading`; before the final form, the centre was zero or not a number)',
}
/** The per-future tallies the one-future run must reproduce from the many-futures run, field by field. */
const TALLY_KEYS = ['cuts', 'cutsStoppedWhole', 'raises', 'skips', 'yearsAtEssentials', 'yearsAtLowerBound', 'yearsAtUpperBound', 'yearsAbovePlan', 'cutsAfterDeath', 'lowestRatio', 'lowestRatioYear', 'lowestRuleLiving', 'lowestPlanLiving'] as const
const FC_SINCE_YEARS = 11

/** The re-run's arms (the ruling's "The re-run, in one list"). The script never plants anything: `--arm` names what the
 *  tree carries, and the walk's replay follows it, so a replay that reproduces every row's flags proves the plant. */
type Arm = 'final' | 'final-nr' | 'final-r5g-before' | 'built' | 'r5g-before' | 'letter' | 'ratio' | 'r5m' | 'rem4' | 'rem5' | 'rem45' | 'rem4b' | 'cushion' | 'rem4b-cushion' | 'ratio-rem4b' | 'ratio-keep'
const ARMS: readonly Arm[] = ['final', 'final-nr', 'final-r5g-before', 'built', 'r5g-before', 'letter', 'ratio', 'r5m', 'rem4', 'rem5', 'rem45', 'rem4b', 'cushion', 'rem4b-cushion', 'ratio-rem4b', 'ratio-keep']
const ARM_LABEL: Record<Arm, string> = {
  final: 'the final form as committed (the fourth rails’ ruling: x against its two lines, no hold write, the landing-floor bound, the label law, money compared at the cent)',
  'final-r5g-before': 'the final form with R5g as before its flip (a planted edit: the rail ages read the first person’s age throughout)',
  'final-nr': 'arm NR, the final form with no restart at a first death (a planted edit: the steady-market savings, the starting rate and the scale carry, and the test is read as in any year)',
  built: 'arm 1, the rebuilt rule as committed (no plant; since the third ruling’s build it carries remedy 5, the plan’s R5s)',
  'r5g-before': 'arm 2, the rebuilt rule with R5g as before the ruling (the first person’s age throughout)',
  letter: 'arm 3, the letter (a level centre at the starting rate, no first-death restart, no gate, the first person’s age)',
  ratio: 'arm 4, the living-ratio test (Q4’s pre-registered remedy) on the rebuilt rule',
  r5m: 'arm 5, R5m once per crossing on the rebuilt rule',
  rem4: 'remedy 4 on the rebuilt rule (a covered watched year with m under 1 and savings at or above the steady path sets m back to 1)',
  rem5: 'remedy 5 on the rebuilt rule (a raise whose landing year stays covered stops at m = 1)',
  rem45: 'remedies 4 and 5 together on the rebuilt rule',
  cushion: 'the cushion-keeping restart (H2’s other arm: at the first death the steady-market savings are not reset, and the centre’s scale moves by the death year’s change in the rule’s dollars over the entered dollars), on the rule as built with R5s',
  'rem4b-cushion': 'the re-registered restore and the cushion-keeping restart together, on the rule as built with R5s',
  'ratio-rem4b': 'the re-registered restore on the living-ratio test, on the rule as built with R5s',
  'ratio-keep': 'the living-ratio test with no restart of its test at the first death (the steady-market savings and the scale left alone; the starting rate set again, the year firing nothing), on the rule as built with R5s',
  rem4b: 'the restore as the third rails’ council re-registered it (never in the first-death year; savings at or above the steady path times the larger of 1 and one over the centre’s scale; m = max(m after the rails, 1)), on the rule as built with R5s',
}
let ARM: Arm = 'final'
/** The tree carries the final form (as committed, or with arm NR planted). */
const finalArm = (): boolean => ARM === 'final' || ARM === 'final-nr' || ARM === 'final-r5g-before'
/** The tree carries the living-ratio test (arm 4), with or without the restore. */
const ratioArm = (): boolean => ARM === 'ratio' || ARM === 'ratio-rem4b' || ARM === 'ratio-keep'
/** The age the rails read in year `u` under the arm: R5g as built, or the first person's (arms 2 and 3). */
const railAgeOf = (facts: RuleFutureFacts, u: number): number => (ARM === 'r5g-before' || ARM === 'letter' || ARM === 'final-r5g-before' ? facts.firstPersonAge + u : ruleRailAge(facts, u))

/** Q4's kinds of year (the ruling's list) and the ordinary year (none of them). A year can be several kinds. */
const KINDS = ['claim', 'age65', 'firstRmd', 'death', 'survivor', 'ordinary'] as const
type KindKey = (typeof KINDS)[number]
const KIND_YEAR_LABEL: Record<KindKey, string> = {
  claim: 'a claim starting',
  age65: 'a living person turning 65',
  firstRmd: 'the first required withdrawal',
  death: 'the first-death year',
  survivor: 'a survivor year',
  ordinary: 'an ordinary year',
}
/** The multiplier at the year's start, split three ways; "= 1" is within a trillionth of 1 (products of 0.9, 1.1 and a
 *  skip's factor do not come back to 1 by chance; a hold with nothing cuttable does, exactly). */
const SPLITS = ['eq', 'lt', 'gt', 'eqA', 'eqP'] as const
type Split = (typeof SPLITS)[number]
/** `eqA` is the part of `eq` whose centre's scale is still exactly 1 (no first-death restart has scaled it). `eqP` is the
 *  part of `eqA` whose opening savings also equal the entered pass's to the bit: the ruling's premise "at m = 1, with no
 *  restart, the passes are identical", where the rate over its centre is the steady-market savings over the savings. A
 *  year can open at exactly m = 1 after the passes have parted (a hold with nothing cuttable sets m back to 1), so `eqA`
 *  alone does not carry that premise. Absent from a reading file written before it was added. */
const SPLIT_LABEL: Record<Split, string> = { eq: 'm = 1', lt: 'm < 1', gt: 'm > 1', eqA: 'm = 1, no restart scale', eqP: 'm = 1, the two passes identical so far' }
const M_TOL = 1e-12
const splitOf = (m: number): Exclude<Split, 'eqA'> => (Math.abs(m - 1) <= M_TOL ? 'eq' : m < 1 ? 'lt' : 'gt')
interface KT {
  years: number
  cuts: number
  raises: number
  /** Of the raises, those the level cap held back the year before. */
  released: number
}
type KindTable = Record<KindKey, Record<Split, KT>>
/** A split's tally, or zeros where a reading file written before that split has none. */
const ktOf = (row: Record<Split, KT>, s: Split): KT => (row[s] as KT | undefined) ?? { years: 0, cuts: 0, raises: 0, released: 0 }
const newKindTable = (): KindTable =>
  Object.fromEntries(KINDS.map((k) => [k, Object.fromEntries(SPLITS.map((s) => [s, { years: 0, cuts: 0, raises: 0, released: 0 }]))])) as KindTable
type HalfKey = 'watched' | 'landing' | 'both' | 'other'
const newHalves = (): Record<HalfKey, number> => ({ watched: 0, landing: 0, both: 0, other: 0 })
type BothKey = 'heldWatched' | 'heldLanding' | 'heldBoth' | 'smallerAlone' | 'largerAlone' | 'both' | 'neither'
type RaiseSkipKey = 'taken' | 'heldWatched' | 'heldLanding' | 'heldBoth' | 'neither'
interface WhichPair {
  cut: number
  skip: number
}

// ---- H1 (the third rails' ruling): the step-removal count. The method is the record's "H1's method" section. ----
/** The ruling's three kinds of plan event. */
const H1_KINDS = ['ss', 'medicare', 'rmd'] as const
type H1Kind = (typeof H1_KINDS)[number]
const H1_LABEL: Record<H1Kind, string> = { ss: 'Social Security', medicare: 'Medicare at 65', rmd: 'required withdrawals' }
/** The Q4 kind that is each H1 kind's own start year. */
const H1_OWN_YEAR: Record<H1Kind, KindKey> = { ss: 'claim', medicare: 'age65', rmd: 'firstRmd' }
/** The planted switch's global (`src/engine/simulate.ts`, `src/engine/taxOverlay.ts`; never committed). */
const H1_GLOBAL = globalThis as { __h1?: { kind: H1Kind; from: number; add?: number } }
const H1_SINCE = ['0', '1 to 5', '6 on'] as const
type H1Since = (typeof H1_SINCE)[number]
const h1Since = (k: number): H1Since => (k <= 0 ? '0' : k <= 5 ? '1 to 5' : '6 on')
type H1Split = 'lt' | 'eq' | 'gt'
/** A fired event the walk hands the H1 pass: a cut the row shows taken, or a raise from at or above the plan that is
 *  not a level-cap release. */
interface H1Event {
  readonly t: number
  readonly what: 'cut' | 'raise'
  readonly split: H1Split
  readonly skip: boolean
  readonly afterRestart: boolean
  readonly survivor: boolean
  readonly kinds: readonly KindKey[]
  /** The year the rule anchored in this future (the first settled rule year). */
  readonly anchorT: number
  /** The starting rate in force (RightCapital's level line), and on the living-ratio arm its test figure this year. */
  readonly startingRate: number
  readonly x: number | undefined
}
interface H1Pair {
  cut: number
  raise: number
}
const h1Pair = (): H1Pair => ({ cut: 0, raise: 0 })
/** One kind's counts on one rule. `tested` is the fired events in a year the kind is in force; `alone` those that do
 *  not fire with the kind switched off (a switched-off year with no rails included, and counted apart in `noRails`);
 *  `ranOut` the switched-off years in which the money ran out (never counted in `alone`). */
interface H1Tally {
  tested: H1Pair
  alone: H1Pair
  aloneByYear: { cut: number[]; raise: number[] }
  testedBySplit: Record<H1Split, H1Pair>
  aloneBySplit: Record<H1Split, H1Pair>
  aloneWithSkip: H1Pair
  testedWithSkip: H1Pair
  aloneAfterRestart: H1Pair
  testedAfterRestart: H1Pair
  aloneSurvivor: H1Pair
  testedSurvivor: H1Pair
  ownYear: { tested: H1Pair; alone: H1Pair }
  since: Record<H1Since, { tested: H1Pair; alone: H1Pair }>
  noRails: H1Pair
  ranOut: H1Pair
  /** Of `alone.raise`: raises that, without the dollars, the level line alone stops (the rate is still under the
   *  centre's own lower rail, and at or over RightCapital's level line). */
  aloneLevelOnly: number
  /** The three readings the verifier asked for (b9-81). Events whose kind was already in force in the future's anchor
   *  year (the first settled rule year): tested, and of those the ones that do not fire. */
  atAnchor?: { tested: H1Pair; alone: H1Pair }
  /** Every "does not fire" event by class and year. The class is three bits: 1 the kind was in force at the anchor; 2 a
   *  raise the level line alone stops; 4 a switched-off year with no rails. Index: the class (0 to 7), then the year. */
  aloneByClass?: { cut: number[][]; raise: number[][] }
  /** PROOF: switched-off runs whose year opened with the real run's savings and living spending to the bit and whose
   *  switched-off figure was gone from the row (every run, or the script stops). */
  runs: number
  examples: string[]
}
const newH1Tally = (maxH: number): H1Tally => ({
  tested: h1Pair(),
  alone: h1Pair(),
  aloneByYear: { cut: new Array<number>(maxH).fill(0), raise: new Array<number>(maxH).fill(0) },
  testedBySplit: { lt: h1Pair(), eq: h1Pair(), gt: h1Pair() },
  aloneBySplit: { lt: h1Pair(), eq: h1Pair(), gt: h1Pair() },
  aloneWithSkip: h1Pair(),
  testedWithSkip: h1Pair(),
  aloneAfterRestart: h1Pair(),
  testedAfterRestart: h1Pair(),
  aloneSurvivor: h1Pair(),
  testedSurvivor: h1Pair(),
  ownYear: { tested: h1Pair(), alone: h1Pair() },
  since: { '0': { tested: h1Pair(), alone: h1Pair() }, '1 to 5': { tested: h1Pair(), alone: h1Pair() }, '6 on': { tested: h1Pair(), alone: h1Pair() } },
  noRails: h1Pair(),
  ranOut: h1Pair(),
  aloneLevelOnly: 0,
  atAnchor: { tested: h1Pair(), alone: h1Pair() },
  aloneByClass: { cut: Array.from({ length: 8 }, () => new Array<number>(maxH).fill(0)), raise: Array.from({ length: 8 }, () => new Array<number>(maxH).fill(0)) },
  runs: 0,
  examples: [],
})
/** H2 and H3: one settled Guardrails year as the walk saw it (the rows' own cut and raise flags; the replay's restore). */
interface WalkYear {
  readonly t: number
  readonly cut: boolean
  readonly raise: boolean
  readonly restored: boolean
  readonly moved: boolean
  readonly atScale: boolean
  readonly survivorYear: boolean
}
let WALK_SINK: WalkYear[] | undefined
/** `--h2-out=<file>`: every cut, raise and restore in a survivor year (the first-death year on), by future and year, and
 *  each year's futures in a settled survivor year, for the two-arm comparison (`--h2=<built arm's files>;<other arm's>`). */
interface H2Out {
  events: [number, number, number][]
  pop: number[]
}
const H2_OUT: Record<string, Partial<Record<RuleKind, H2Out>>> = {}
let H2_ON = false
/** `--h3` (on the restore arm's tree): each restore replayed with every later return the steady one. */
let H3_ON = false
interface H3Tally {
  restores: number
  withCut: number
  moved: number
  movedWithCut: number
  atScale: number
  atScaleWithCut: number
  /** Of the replays, those in which a later restore fired, and those in which a raise fired before any cut or restore. */
  laterRestore: number
  raiseFirst: number
  /** PROOF: replays whose restore year opened as the real one did with the same flags, and the replay walks' own
   *  proof failures (rails, flags, terms), summed: 0 or the figures are not the rule's. */
  replays: number
  proofBad: number
  examples: string[]
}
/**
 * R5t, the give-back (the fourth rails' council, 2026-12-11, Q4). `R5T` says whether the tree records a Guardrails cut
 * only down to what income alone pays (the engine as committed) or records `ruleDelta` itself (`--no-r5t`: the
 * give-back planted out of `ruleRecordedDelta`). The walk's replay follows it, so its terms proof and gate proof are
 * also the plant's landing proof.
 */
let R5T = true
/** `--g1`: gather R5t's two build checks on every Guardrails future (G1's digests, G2's count). */
let G1_ON = false
/** G1 and G2 for one seed and setting. G1 compares two such readings, one from each tree (`--g1-print=<with>;<without>`). */
interface G12Reading {
  /** The tree this was read on carries the give-back. */
  readonly r5t: boolean
  /** Per future read, in order, a digest of the MONEY: every field of every rule-track row except the four the record
   *  alone moves (the row's spending, its income not kept, the living spending taken and the at-essentials flag), then
   *  the multiplier each rule year opened with, as the walk replayed it. */
  readonly money: string[]
  /** Per future read, a digest of those four record fields alone. */
  readonly record: string[]
  /** The many-futures run on the tax loop: its whole result less the record's fields of the rule's reading, and those. */
  manyMoney?: string
  manyRecord?: string
  /** The same run with the tax overlay taken off the params (the spine loop), or why it could not run. */
  spineMoney?: string
  spineRecord?: string
  spineRefused?: string
  /** Rule years (from the start year, the run-out year included) whose multiplier asked for less than the plan. */
  cutYears: number
  /** G2: of those, years whose living spending taken is under the plan by more than the year's draw as entered. */
  g2Fail: number
  g2Example?: string
  /** Years the give-back's formula differs from `ruleDelta` (counted on both trees), their futures and their dollars. */
  gaveBackYears: number
  gaveBackFutures: number
  gaveBackDollars: number
  /** Years the row's living spending is under the plan by more than a cent; of those, years with more than a cent of
   *  income not kept, and those dollars. */
  underPlanYears: number
  underPlanNotKeptYears: number
  underPlanNotKeptDollars: number
  /** Settled years whose multiplier asked for less than the cuttable dollars allow, and those the row flags as held. */
  heldAskedYears: number
  heldFlagYears: number
  /** Rule years income covers at the plan (a need of 0 or less before the hold), and of those the years whose
   *  multiplier asked for less than the plan: the years the give-back records no cut at all. Absent from a reading
   *  written before the counter. */
  coveredAtPlanYears?: number
  coveredAtPlanCutYears?: number
}
const newG12 = (): G12Reading => ({ r5t: R5T, money: [], record: [], coveredAtPlanYears: 0, coveredAtPlanCutYears: 0, cutYears: 0, g2Fail: 0, gaveBackYears: 0, gaveBackFutures: 0, gaveBackDollars: 0, underPlanYears: 0, underPlanNotKeptYears: 0, underPlanNotKeptDollars: 0, heldAskedYears: 0, heldFlagYears: 0 })
/** A value as text with every number exact (JSON's shortest round-trip form; a negative zero kept apart), hashed. */
const g1Digest = (v: unknown): string =>
  createHash('sha256')
    .update(JSON.stringify(v, (_k, x: unknown) => (typeof x === 'number' && Object.is(x, -0) ? '-0' : x)))
    .digest('hex')
    .slice(0, 16)
/**
 * One rule-track row, split into the money and the fields the record alone moves. On the final form the label law
 * reads the recorded spending (the chair's step 5: "after R5t"), so which of a due raise's two flags a year carries
 * (`raise` where the landing year's recorded spending rose, `raiseWithheld` where it did not) is the record's: the
 * money keeps one bit, "a raise was due", and the record keeps which. A due cut's and a due skip's flags stay in the
 * money whole: the gate lets one through only into a year that draws, where the record is the multiplier's own figure
 * with the give-back or without it, so G1 holds them equal to the bit (the pilot's reading, b9-84).
 */
function g1SplitRow(row: LedgerYearRow): { readonly money: unknown; readonly record: unknown } {
  const { spending, incomeNotKept, ruleYear, ...rest } = row
  if (ruleYear === undefined) return { money: rest, record: { spending, incomeNotKept } }
  const { livingTaken, events, ...ry } = ruleYear
  const held = RULE_EVENT.heldAtEssentials
  const raiseBits = RULE_EVENT.raise | RULE_EVENT.raiseWithheld
  const raiseDue = (events & raiseBits) !== 0
  const moneyEvents = (events & ~held & ~raiseBits) | (raiseDue ? RULE_EVENT.raiseWithheld : 0)
  return { money: { ...rest, ruleYear: { ...ry, events: moneyEvents } }, record: { spending, incomeNotKept, livingTaken, held: (events & held) !== 0, raised: (events & RULE_EVENT.raise) !== 0 } }
}
/** The rule's reading's fields that read the recorded spending (R5t moves them; G1 leaves them out of the money). On
 *  the final form the raise count reads it too (the label law). */
const G1_RECORD_KEYS = ['lowestRatio', 'lowestRatioYear', 'lowestRuleLiving', 'lowestPlanLiving', 'cuts', 'cutsAfterDeath', 'raises', 'yearsAtEssentials', 'medianRatioByYear', 'survivorMedianRatioByYear'] as const
/** A many-futures run, split the same way: the whole result with the rule's record fields taken out, and those fields. */
function g1SplitRun(dist: Distribution, read: SpendingRuleRead): { readonly money: string; readonly record: string } {
  const { rule: _rule, ...rest } = dist
  const moneyRead: Record<string, unknown> = { ...read }
  const record: Record<string, unknown> = {}
  for (const k of G1_RECORD_KEYS) {
    record[k] = read[k]
    delete moneyRead[k]
  }
  return { money: g1Digest({ ...rest, rule: moneyRead }), record: g1Digest(record) }
}

/**
 * `--ev-out=<file>`: each Guardrails future's settled years written out as one code a year, so two trees can be read
 * side by side (`--ev-compare`). Per future: the start year, the first-death year (−1 for none), the first person's age
 * in year 0, the survivor's age in year 0 when the first person is the one who died (else −1), the run-out year under
 * the rule (−1 where the money lasts), then one code per year from the start year: the row's flag word, plus four bits
 * of the test as the row carries it; −1 for a year that opened with no savings and settled nothing.
 */
let EV_SINK: number[] | undefined
let EV_ON = false
type EvFile = Record<string, Partial<Record<RuleKind, number[][]>>>
const EV_OUT: EvFile = {}
const EV_BIT = { underRaiseLine: 2048, underLevelLine: 4096, overCutLine: 8192, tested: 16384, ssInForce: 32768, rmdInForce: 65536, medicareInForce: 131072, underPlan: 262144 } as const
const EV_HEAD = 5

/** Where the walk leaves a future's fired events for the H1 pass (set by `measureU4Seed` around each walk). */
let H1_SINK: H1Event[] | undefined
/** `--h1`: run the step-removal count (the tree must carry the planted switch; a run without it stops at its first proof). */
let H1_ON = false

/**
 * H1 for one future on one rule: each fired event, with each kind in force that year switched off from that year on
 * (one `simulate` run each, the planted switch read from {@link H1_GLOBAL}), and the rails read again on that run's own
 * row. Stops on any proof failing: the switched-off year must open as the real one did, the switched-off figure must be
 * gone, and the real row must itself read "fires" under the same reading.
 */
function h1Future(
  tallies: Record<H1Kind, H1Tally>,
  events: readonly H1Event[],
  ruleParams: SimulationParams,
  future: NamedFuture,
  rows: readonly LedgerYearRow[],
  entered: ReadonlyMap<number, LedgerYearRow>,
  where: string,
): void {
  if (events.length === 0) return
  const byT = new Map(rows.map((r) => [r.t, r]))
  const medOf = (r: LedgerYearRow): number => r.premiums.medicare + r.premiums.medicareExtras
  const first = (hit: (r: LedgerYearRow) => boolean, from: Iterable<LedgerYearRow>): number => {
    for (const r of from) if (hit(r)) return r.t
    return -1
  }
  const firstT: Record<H1Kind, number> = {
    ss: first((r) => r.socialSecurity > 0, rows),
    medicare: first((r) => medOf(r) > 0, rows),
    rmd: first((r) => r.rmd > 0, rows),
  }
  // The pre-65 premium that ended: the entered plan's ACA premium after its credit in the last year before its first
  // Medicare bill (0 where there is no such year or none was priced).
  const firstMedEntered = first((r) => medOf(r) > 0, entered.values())
  const pre65 = firstMedEntered > 0 ? (entered.get(firstMedEntered - 1)?.premiums.acaNet ?? 0) : 0
  // The living-ratio arm reads its own test: `x` (the walk's figure for the real year, and the switched-off year's too:
  // its savings and living spending are proven equal to the bit, and Smid and A are set before the year runs) against
  // its line; a raise must also sit under the level line on the row's own rate. No rails, no reading.
  const ratio = ratioArm()
  const cutLine = 1 + RC.upperShare
  const raiseLine = 1 - RC.lowerShare
  const fires = (r: LedgerYearRow, ev: H1Event): boolean | undefined => {
    const ry = r.ruleYear
    if (ry === undefined || builtRails(ry) === undefined) return undefined
    if (!ratio) return ev.what === 'cut' ? ry.watchedRate > builtRails(ry)!.upper : ry.watchedRate < builtRails(ry)!.lower
    if (ev.x === undefined) throw new Error(`${where}: an H1 event on the living-ratio arm with no test figure (year ${ev.t})`)
    return ev.what === 'cut' ? ev.x > cutLine : ev.x < raiseLine && ry.watchedRate < raiseLine * ev.startingRate
  }
  const inForceOn = (kind: H1Kind, r: LedgerYearRow): boolean => (kind === 'ss' ? r.socialSecurity > 0 : kind === 'medicare' ? medOf(r) > 0 : r.rmd > 0)
  for (const ev of events) {
    const real = byT.get(ev.t)
    if (real === undefined || real.ruleYear === undefined) throw new Error(`${where}: H1 has an event in year ${ev.t} with no rule row`)
    if (fires(real, ev) !== true) throw new Error(`${where}: H1's reading of the real row disagrees with its own ${ev.what} flag (year ${ev.t})`)
    const S = ledgerRowOpeningSavings(real)
    const anchorRow = byT.get(ev.anchorT)
    if (anchorRow === undefined) throw new Error(`${where}: H1 has an event in year ${ev.t} and no row for the anchor year ${ev.anchorT}`)
    for (const kind of H1_KINDS) {
      const inForce = inForceOn(kind, real)
      if (!inForce) continue
      const atAnchor = inForceOn(kind, anchorRow)
      const add = kind === 'medicare' ? Math.max(0, pre65 - (entered.get(ev.t)?.premiums.acaNet ?? 0)) : 0
      let off: LedgerYearRow | undefined
      H1_GLOBAL.__h1 = kind === 'medicare' ? { kind, from: ev.t, add } : { kind, from: ev.t }
      try {
        off = ruleRowsOf(ruleParams, future, `${where}, H1 ${kind} off from year ${ev.t}`).rows.find((r) => r.t === ev.t)
      } finally {
        delete H1_GLOBAL.__h1
      }
      if (off === undefined || off.ruleYear === undefined) throw new Error(`${where}: the ${kind}-off run has no rule row for year ${ev.t}`)
      const gone = kind === 'ss' ? off.socialSecurity === 0 : kind === 'rmd' ? off.rmd === 0 : off.premiums.medicare === 0 && Math.abs(off.premiums.medicareExtras - add) <= 1e-9 * Math.max(1, add)
      if (!gone) throw new Error(`${where}: the ${kind}-off run still carries the figure in year ${ev.t} (is the planted switch on the tree?): Social Security ${off.socialSecurity}, required withdrawal ${off.rmd}, Medicare ${off.premiums.medicare} + ${off.premiums.medicareExtras} (the pre-65 figure ${add})`)
      if (ledgerRowOpeningSavings(off) !== S || off.ruleYear.livingTaken !== real.ruleYear.livingTaken || off.ruleYear.livingEntered !== real.ruleYear.livingEntered) {
        throw new Error(`${where}: the ${kind}-off run's year ${ev.t} does not open as the real one did (savings ${ledgerRowOpeningSavings(off)} against ${S})`)
      }
      const tl = tallies[kind]
      const w = ev.what
      tl.runs++
      const ownYear = ev.kinds.includes(H1_OWN_YEAR[kind])
      const since = h1Since(ev.t - firstT[kind])
      tl.tested[w]++
      if (atAnchor) tl.atAnchor!.tested[w]++
      tl.testedBySplit[ev.split][w]++
      if (ev.skip) tl.testedWithSkip[w]++
      if (ev.afterRestart) tl.testedAfterRestart[w]++
      if (ev.survivor) tl.testedSurvivor[w]++
      if (ownYear) tl.ownYear.tested[w]++
      tl.since[since].tested[w]++
      if (off.ranOut) {
        tl.ranOut[w]++
        continue
      }
      const still = fires(off, ev)
      // The second reading on the living-ratio arm: the planted engine's own flags on the switched-off row. A cut is due
      // where the row carries the cut flag or the held-back one; a raise fired where it carries the raise flag.
      if (ratio && still !== undefined) {
        const flags = off.ruleYear.events
        const flagged = w === 'cut' ? has(flags, RULE_EVENT.cut) || has(flags, RULE_EVENT.cutWithheld) : has(flags, RULE_EVENT.raise)
        if (flagged !== still) throw new Error(`${where}: on the living-ratio arm the ${kind}-off run's own flags (${flags}) disagree with the script's reading of year ${ev.t} (${w} ${still ? 'fires' : 'does not fire'}; x ${ev.x}, rate ${off.ruleYear.watchedRate}, starting rate ${ev.startingRate})`)
      }
      if (still === true) continue
      if (still === undefined) tl.noRails[w]++
      // The centre's own lower rail is the upper rail times (1 − the raise trigger) ÷ (1 + the cut trigger). On the
      // living-ratio arm the raise's own half is `x` under its line, which the switch cannot move.
      const offRails = builtRails(off.ruleYear)
      const levelOnly = w === 'raise' && offRails !== undefined && (ratio ? ev.x !== undefined && ev.x < raiseLine : off.ruleYear.watchedRate < (offRails.upper * (1 - RC.lowerShare)) / (1 + RC.upperShare))
      if (levelOnly) tl.aloneLevelOnly++
      tl.alone[w]++
      tl.aloneByYear[w][ev.t]!++
      if (atAnchor) tl.atAnchor!.alone[w]++
      tl.aloneByClass![w][(atAnchor ? 1 : 0) | (levelOnly ? 2 : 0) | (still === undefined ? 4 : 0)]![ev.t]!++
      tl.aloneBySplit[ev.split][w]++
      if (ev.skip) tl.aloneWithSkip[w]++
      if (ev.afterRestart) tl.aloneAfterRestart[w]++
      if (ev.survivor) tl.aloneSurvivor[w]++
      if (ownYear) tl.ownYear.alone[w]++
      tl.since[since].alone[w]++
      if (tl.examples.filter((x) => x.startsWith(w)).length < 3) {
        const e = entered.get(ev.t)
        const rr = real.ruleYear
        const or = off.ruleYear
        tl.examples.push(
          `${w}: ${where}, year ${ev.t} (${ev.kinds.join(', ')}; the multiplier opened ${ev.split === 'eq' ? 'at' : ev.split === 'lt' ? 'under' : 'over'} 1${atAnchor ? '; the kind was in force in the anchor year' : ''}${ev.x === undefined ? '' : `; the living-ratio figure ${ev.x}, the starting rate ${ev.startingRate}`}): savings ${S}; with the dollars the rule pass drew ${ledgerRowWatchedDollars(real)}${e === undefined ? '' : ` (the entered pass ${ledgerRowWatchedDollars(e)})`}, rate ${rr.watchedRate} against rails ${builtRails(rr)?.lower}..${builtRails(rr)?.upper}; without them it drew ${ledgerRowWatchedDollars(off)}, rate ${or.watchedRate} against ${builtRails(or) === undefined ? 'no rails' : `${builtRails(or)!.lower}..${builtRails(or)!.upper}`}; Social Security ${real.socialSecurity}, required withdrawal ${real.rmd}, Medicare ${medOf(real)}${kind === 'medicare' ? `, the pre-65 premium charged in its place ${add}` : ''}`,
        )
      }
    }
  }
}

interface ClassTally {
  years: number
  cuts: number
  raises: number
  /** Raises the level cap had held back the year before (the rate was under the centre's lower rail, not RightCapital's). */
  released: number
  skips: number
  below: number
  atLower: number
}
interface Deepest {
  readonly ratio: number
  readonly year: number
  readonly ruleLiving: number
  readonly planLiving: number
}
/** A 1-in-10 pick as printed: none, a future that ran out (the run-out population council, 2026-12-13: no level, so no
 *  figure), or its level through `level`. */
const pickWords = (d: Deepest | RuleDeepestRanOut | undefined, level: (x: Deepest) => string): string =>
  d === undefined ? 'none' : 'ranOut' in d ? 'ran out (1 in 10 futures or more run out)' : level(d)
/** The engine's pick as a level, or undefined where it is none or ran out (a check that compares one level). */
const levelOf = (d: SpendingRuleFacts['deepest']): Deepest | undefined => (d === undefined || d.ranOut === true ? undefined : d)

/** What a seed's futures, each read alone on the rule's track, add up to for one rule. Every count names its unit. */
/** A due move's outcomes on the final form (a cut or a skip), each a count of future-years. */
interface FinLowerMove {
  /** The move was due. */
  due: number
  /** Flagged as the move: the landing year's recorded spending fell, at the cent (the row's own flag). */
  flagged: number
  /** Held back by R5n's gate: not taken, the multiplier untouched. Split by the gate's reason: income covers the
   *  watched year, the landing year, or both; `choice` is the both-due choice taking the other move alone. */
  gateWatched: number
  gateLanding: number
  gateBoth: number
  gateChoice: number
  /** Taken, in the future's last year: the multiplier moves, nothing lands, flagged held back. */
  lastYear: number
  /** Taken, into a landing year with no living spending: the multiplier is left as it was. */
  noLiving: number
  /** Taken, and the landing year's essentials share stopped it whole: the multiplier did not move. */
  floorWhole: number
  /** Taken, the multiplier moved, and it stopped at the landing year's essentials share short of its own factor. */
  floorPart: number
  /** Taken, the multiplier moved, and the landing year's recorded spending did not fall by a cent: flagged held back. */
  movedNoFall: number
  /** Not taken, yet flagged as the move (0 unless the replay or the engine is wrong). */
  flaggedNotTaken: number
}
const newFinLowerMove = (): FinLowerMove => ({ due: 0, flagged: 0, gateWatched: 0, gateLanding: 0, gateBoth: 0, gateChoice: 0, lastYear: 0, noLiving: 0, floorWhole: 0, floorPart: 0, movedNoFall: 0, flaggedNotTaken: 0 })

/**
 * The final form's own readings from the walk (`--arm=final` or `final-nr`, Guardrails), beside the proofs the walk
 * already keeps (`railsChecked` and `railsMismatch` hold the test's proof on these arms; `gateChecked` and
 * `gateMismatch` every flag's). Each count is future-years unless it says futures. The methods are the record's
 * "The final form: the measurement's method" section.
 */
interface FinalReading {
  /** PROOF: the first row where the replay's test and the row's differ (a figure, or whether the year was tested). */
  testExample?: string
  cut: FinLowerMove
  skip: FinLowerMove
  /** A raise: due; flagged (the landing year's recorded spending rose, at the cent); stopped whole at the plan by R5s
   *  (the multiplier did not move); trimmed by R5s (it moved, to the plan); moved the multiplier and raised no recorded
   *  cent, in the last year or not. */
  raiseDue: number
  raiseFlagged: number
  raiseWholeR5s: number
  raiseTrimmedR5s: number
  raiseMovedNoRise: number
  raiseMovedNoRiseLastYear: number
  /** B6, read from the rows alone: pairs of neighbouring years whose living spending taken is the multiplier's own
   *  figure in both (living spending above 0, not at the essentials, no give-back); of them, pairs where it moved by
   *  more than a billionth with no cut, raise, skip or held-back raise flagged on the earlier row. */
  b6Checked: number
  b6Fail: number
  b6Example?: string
  /** B7: taken cuts and skips into a landing year with living spending; of them, those that left the multiplier under
   *  that year's essentials share from at or above it. */
  b7Checked: number
  b7Fail: number
  /** LB, read from the landing row: years with exactly one move due and a row after them; of them, years where the row's
   *  flag and the landing row's own recorded spending, against the record at the multiplier before the move, disagree
   *  at the cent (a cut or a skip flag with no fall, a raise flag with no rise, a held-back flag with either). */
  lbChecked: number
  lbFail: number
  lbExample?: string
  /** B-death: first-death restart years; of them, years carrying a cut, raise or either held-back cut or raise flag. */
  deathYears: number
  deathFired: number
  /** Arm NR: first-death years after the start year (no restart there), and of them the years a cut or a raise was due. */
  nrDeathYears: number
  nrDeathDue: number
  /** G2 on the final form: years the multiplier asks a cut; of them, years whose living spending taken is under the plan
   *  by more than the year's draw. */
  g2Checked: number
  g2Fail: number
  /** The under-a-cent count: flagged cuts, skips and raises whose recorded change in the landing year, as a raw float
   *  difference, is under half a cent (0 expected: the cent grain), under one cent, and the smallest of all. */
  flaggedMoves: number
  flaggedUnderHalfCent: number
  flaggedUnderCent: number
  smallestFlagged: number
  smallestExample?: string
  /** Years income covers at the plan (the need before the hold at 0 is 0 or less), and of them years the multiplier
   *  asks a cut: R5t's branch that records no cut at all. */
  coveredAtPlanYears: number
  coveredAtPlanCutYears: number
  /** Years the multiplier opened under the year's own essentials share (the remembered cuts under a floor), the futures
   *  with one, and of those years the ones flagged at the essentials. */
  underFloorYears: number
  underFloorFutures: number
  underFloorFlagged: number
  /** Years whose living spending taken is under the plan by more than a cent; of them, years with income not kept
   *  (over a cent), and those dollars. */
  underPlanYears: number
  underPlanNotKeptYears: number
  underPlanNotKeptDollars: number
  /** Settled years, and those opening with the multiplier under 1, at 1 (within a trillionth) and over 1. */
  years: number
  yearsUnder: number
  yearsAt: number
  yearsOver: number
}
const newFinal = (): FinalReading => ({
  cut: newFinLowerMove(), skip: newFinLowerMove(),
  raiseDue: 0, raiseFlagged: 0, raiseWholeR5s: 0, raiseTrimmedR5s: 0, raiseMovedNoRise: 0, raiseMovedNoRiseLastYear: 0,
  b6Checked: 0, b6Fail: 0, b7Checked: 0, b7Fail: 0, lbChecked: 0, lbFail: 0, deathYears: 0, deathFired: 0, nrDeathYears: 0, nrDeathDue: 0, g2Checked: 0, g2Fail: 0,
  // −1 is "none yet": the readings go through JSON, which would turn an infinity into null.
  flaggedMoves: 0, flaggedUnderHalfCent: 0, flaggedUnderCent: 0, smallestFlagged: -1,
  coveredAtPlanYears: 0, coveredAtPlanCutYears: 0, underFloorYears: 0, underFloorFutures: 0, underFloorFlagged: 0, underPlanYears: 0, underPlanNotKeptYears: 0, underPlanNotKeptDollars: 0,
  years: 0, yearsUnder: 0, yearsAt: 0, yearsOver: 0,
})

interface U4RowsReading {
  /** Futures read one at a time; `limited` when `--limit` cut the read short (never a figure for the record). */
  futuresRead: number
  limited: boolean
  /** The final form's readings (absent on every older arm's reading file). */
  fin?: FinalReading
  /** PROOF: futures whose run-out year under the rule, from the one-future run, equals the many-futures run's. */
  depletionAgree: number
  /** PROOF: futures whose one-future tallies equal the many-futures run's for that future, on all thirteen fields. */
  tallyAgree: number
  /** PROOF: futures whose events counted from the rows equal the engine's own tallies (raises, skips, and cuts that
   *  landed equal the cuts that changed spending plus the cuts the essentials stopped whole). */
  rowsTallyAgree: number
  /** PROOF (Guardrails): rows whose rails were rebuilt (the steady-market savings, the centre, the starting rate) and
   *  compared with the row's own, the largest relative gap, and rows where the rebuild and the row disagree on whether
   *  the year had rails at all. */
  railsChecked: number
  railsMaxGap: number
  railsMismatch: number
  /** PROOF: rows (not held at the essentials, with living spending) where the replayed multiplier is compared with the
   *  row's living spending taken over entered, and the largest relative gap. */
  mChecked: number
  mMaxGap: number
  /** Every event, counted from the rows' own flags (events). */
  cutEvents: number
  raiseEvents: number
  skipEvents: number
  futuresWithCutEvent: number
  futuresWithRaiseEvent: number
  /** Cut events with a year after them for the cut to land in, and of those, the ones whose landing year stood at the
   *  essentials (the cut stopped there, whole or in part), read from the landing year's own flag. */
  cutsLanded: number
  cutsLandedHeld: number
  /** Reopen result (i), by sim year: futures whose cut fired with the multiplier at or under 1 while their savings sat
   *  at or above the steady-market savings, the same for raises the other way, and the futures with a settled rule
   *  year then (the year's own population). */
  badCutByYear: number[]
  badRaiseByYear: number[]
  ruleYearsByYear: number[]
  badCutEvents: number
  badRaiseEvents: number
  /** Floor and Ceiling's form of (i), by sim year: futures spending under the plan while their savings sat at or
   *  above the steady-market savings, and over it while at or below. */
  fcBelowAheadByYear: number[]
  fcAboveBehindByYear: number[]
  /** Reopen result (ii): settled rule years by class (future-years), and the events in them. */
  classes: Record<ClassKey, ClassTally>
  /** Guardrails: settled rule years whose rails were tested (future-years: every settled year but a later first-death
   *  year), and those with no rails, by the cause the rebuild assigns. */
  testedYears: number
  noRails: Record<Cause, number>
  /** Guardrails: cuts by the year they land, counted from the first-death year (0 is the first-death year), and the
   *  future-years a cut could have landed in. */
  cutsBySince: Record<SinceBin, { cuts: number; years: number }>
  /** Floor and Ceiling: the median of living spending taken over entered, k years from the first-death year, over the
   *  futures with a rule-track row that year. */
  fcBySince: { readonly k: number; readonly median: number; readonly futures: number }[]
  /** Reopen result (iv), read from the rows (Guardrails): futures that ran out under the rule with no cut event, split by
   *  why no cut fired, first match wins: a year whose rate ran past the upper rail at or past the cut's age; else a
   *  year with no rails because the future had run out as entered; else a year with no rails because the steady-market
   *  savings were gone; else its rate never ran past the upper rail. And the
   *  first person's age in the year each ran out. */
  runOutNoCut: { pastCutAge: number; railsGone: number; noSteady: number; neverAbove: number }
  runOutNoCutAges: number[]
  /** Settled future-years carrying the hold flag, and of them the holds the float decides: the multiplier the year opened
   *  with equals the living spending taken over entered to a billionth, so the rule asked for exactly what the essentials
   *  allow and `(m - 1) * L < -X` was settled by rounding (the plan's U4 trap (a), which reaches Floor and Ceiling too).
   *  Then futures whose every flagged year was such a hold, and futures at the rule's limit counting only a lower-bound
   *  year or a hold the float did not decide (Floor and Ceiling's fact 2, read without the rounding). */
  heldYears: number
  heldFloatYears: number
  futuresHeldOnlyFloat: number
  futuresAtLimitReal: number
  /** Guardrails: cuts that landed in a year whose income already covered the rule's spending (the rule pass's income not
   *  kept above a cent), so the cut could not lower the year's draw; and the futures with one. */
  cutsIntoIncomeNotKept: number
  futuresCutIntoIncomeNotKept: number
  /** Guardrails: first-death restarts after the start year, and of them those that set the centre's scale (the rule's
   *  dollars over the entered dollars that year) under one half, and under one tenth. */
  resets: number
  resetsScaleUnderHalf: number
  resetsScaleUnderTenth: number

  // ---- The re-run (the council's second ruling as built). Absent from a U4 reading file written before it. ----
  /** PROOF: rule-track rows (from the start year) whose year terms, rebuilt by `cashTermsForYear` on the run's own
   *  arguments, were held against the row: L equal to the row's living spending as entered, L + ruleDelta(the replayed
   *  multiplier) equal to the living spending taken, the year's spending plus that delta equal to the row's spending, the
   *  year's Social Security and its income not kept equal to the row's, each to the bit. Rows that differ, their
   *  largest relative gap, and rule rows with no terms or no living pair. */
  termsChecked?: number
  termsExactMismatch?: number
  termsMaxGap?: number
  termsMissing?: number
  termsExample?: string
  /** PROOF (Guardrails): settled years whose whole settle the walk replayed (the hold, the rails, the raise, the cut and
   *  the skip each due or not, the gate's take or hold-back), and those where any replayed flag differs from the row's. */
  gateChecked?: number
  gateMismatch?: number
  gateExample?: string
  /** R5t's two build checks (`--g1`; the fourth rails' council, Q4), Guardrails only. */
  g12?: G12Reading
  /** The rows' own counts of the two observation flags (never "the rule fired"). */
  cutWithheldFlags?: number
  skipWithheldFlags?: number
  /** Q1's stand line 1, from the terms and the replayed multiplier (the gate's flags are not read): every cut and skip
   *  the rows show TAKEN; of them, those fired from a watched year covered at the multiplier after the hold; those with a
   *  landing year; of those, those whose landing year is covered at the multiplier it opened with (loose), and covered
   *  also at that multiplier with this one event's factor taken out, everything else as it happened (strict: the count
   *  the ruling calls a build defect). */
  s1?: { taken: WhichPair; watched: WhichPair; landed: WhichPair; loose: WhichPair; strict: WhichPair; futuresWatched: number; futuresStrict: number; examples: string[] }
  /** The cuts and skips held back, by the replay's reason: the watched year covered, the landing year covered at the
   *  multiplier without them, both, or (with a cut and a skip both due) the landing year covered with the other in place. */
  withheld?: { cut: Record<HalfKey, number>; skip: Record<HalfKey, number> }
  /** By sim year: futures whose cut was held back while the watched year was NOT covered (the landing half alone did
   *  it, the dissent's "what would flip it"); and, of all such cuts, those held back with the skip in place. */
  landingAloneCutByYear?: number[]
  landingAloneCutWithSkip?: number
  /** The same cuts split apart (the verifier's request, 2026-12-11): held back by the ruling's landing half proper (the
   *  landing year covered at the multiplier without the cut and the skip), and held back by the build's both-due choice
   *  (a cut and a skip both due, neither half covered, the other event alone covering the landing year). Absent from a
   *  reading file written before, where `landingAloneCutByYear` holds both. */
  landingProperCutByYear?: number[]
  bothDueCutByYear?: number[]
  /** Years with a cut and a skip both due, by what the settle did; and years with a raise and a skip both due. */
  bothDue?: Record<BothKey, number>
  bothDueSmallerIsSkip?: number
  raiseSkip?: Record<RaiseSkipKey, number>
  /** Q1's line 4 by sim year: futures in a watched year covered at the multiplier after the hold, that multiplier under
   *  1, and opening savings at or above the steady-market savings the year opened with. */
  stuckByYear?: number[]
  /** Line 4's futures split (the verifier's request): of each year's count, those with a raise fired that same year, and
   *  those whose rails' age (R5g, `ruleRailAge`) is at or past the raise's age (80), where no raise can fire. */
  stuckRaiseByYear?: number[]
  stuckPastAgeByYear?: number[]
  /** Q1's line 5 by sim year: raises whose landing year is covered at the raised multiplier, the multiplier after the
   *  hold already at or over 1. */
  coveredRaiseByYear?: number[]
  /** Worked examples of lines 4 and 5 (up to three each), with the terms and the multipliers, to read row by row. */
  examples45?: string[]
  /** Worked examples of a cut or a raise fired at m = 1 with no restart scale in a year of a named kind (Q4's m = 1
   *  split), up to two per kind and event: the year's two dollar figures, savings, steady-market savings, rate and rails. */
  examplesEq?: string[]
  /** Remedy 4 (the council's pre-registered remedy for line 4, as the pilot settled its readings on 2026-12-11): by sim
   *  year, years where it fired (a watched year covered at the multiplier after the hold, that multiplier under 1, the
   *  opening savings at or above the steady-market savings the year opened with: m set to 1); the futures with one; of
   *  those years, the ones where a raise had fired the same year (undone or trimmed to 1); and line 4's years the remedy
   *  did not set back to 1 (by construction 0 under it). */
  restoreByYear?: number[]
  /** The re-registered restore (`--arm=rem4b`): the restores that moved m (the multiplier after the rails was under 1;
   *  the others followed a raise that had already reached 1 or more); those fired with a centre scale other than 1, and
   *  the futures with one; cuts fired in the year after a restore, and of those the ones after a restore at a scale
   *  other than 1; and line 4's years in the first-death year (where this restore never fires). Build check B2 (a year
   *  its test names never closes with m under 1) is the multiplier proof: the replay sets m to at least 1 there, and
   *  every row's living spending taken over entered is held against the replayed multiplier. */
  restoreMoved?: number
  restoreAtScale?: number
  restoreAtScaleFutures?: number
  cutAfterRestore?: number
  cutAfterRestoreAtScale?: number
  stuckInDeathYear?: number
  restoreFutures?: number
  restoreWithRaise?: number
  stuckNotRestored?: number
  /** Remedy 5: by sim year, raises held back whole (the landing year covered at the full raised multiplier, which was at
   *  or over 1 before the raise); the futures with one; and raises trimmed to 1 (from under 1, the full raise would
   *  have crossed 1). */
  raiseHeldWholeByYear?: number[]
  raiseHeldFutures?: number
  raiseTrimmed?: number
  /** CHECK of the ruling's m = 1 premise: tested years with rails in the identical-passes split (m = 1, scale 1, opening
   *  savings equal to the entered pass's), and those where the rule pass's dollars differ from the entered pass's or the
   *  rate over its centre differs from the steady-market savings over the savings by more than a trillionth. */
  eqPChecked?: number
  eqPOff?: number
  /** Q2's first line by sim year: result (i)'s cuts in a year after a first-death restart. */
  badCutAfterRestartByYear?: number[]
  /** Futures with three or more yearly swaps (a cut one year and a raise the next, or a raise then a cut). */
  swapFutures3?: number
  /** Q4: settled years with a landing year, by kind and by the multiplier at the year's start, with the events fired
   *  in them; by the kind of the year fired, by the kind of the year landed in, and the neighbouring years of each kind
   *  (a year next to one of that kind and not itself of it, read by the year fired). */
  kinds?: { fired: KindTable; landing: KindTable; neighbour: KindTable }
  /** Q4 like for like (2026-12-11, by the year fired): the same tallies over only the years OPEN to the event, for a cut
   *  and for a raise apart. A year is open to a cut when the rule read rails that year, it is not the year the rule
   *  anchors (the start year, whose rate is its centre by construction), the rails' age is under the cut's age and R5n's
   *  gate would let a cut through were one due; open to a raise on the first three alone, at the raise's age. `own` files each open year under its kinds (the ordinary year too); `neighbour` files an
   *  open year next to a year of a kind, and not itself of it, under that kind. */
  likeKinds?: Record<'cut' | 'raise', { own: KindTable; neighbour: KindTable }>
  /** Cuts by the year they were fired, counted from the first-death year, with the settled years then. */
  firedBySince?: Record<SinceBin, { cuts: number; years: number }>
  /** Events with a year after them to land in. */
  landedEvents?: { cut: number; raise: number; skip: number }
  /** Floor and Ceiling spending under the plan in a year income covers at the plan (netUnclamped ≤ 0: the reduction
   *  buys nothing), and in a year covered at its own multiplier; and the futures with such a year. */
  fcCovered?: { yearsStrict: number; yearsLoose: number; futuresStrict: number; futuresLoose: number }
  /** The run-outs with no cut fired, re-read row by row over the years whose rails' age is under the cut's age: a cut
   *  due and held back by the gate; else a year with no rails (by cause); else every such year had rails and its rate
   *  stayed at or under the upper rail. The highest reading against the upper rail before the cut's age in each, those
   *  whose entered run-out came before the cut's age, and those whose rate crossed the upper rail at or after it. */
  reread?: { total: number; withheld: number; noRails: Record<Cause, number>; allUnder: number; maxReadings: number[]; enteredBeforeAge: number; crossedAfterAge: number }
  /** Future 12's settle flags by year, its first-death year and its restart scale (Q1's line 7 on `surpluswidestrelief`). */
  watch?: { p: number; d: number | null; resetScale: number | null; events: number[] }
  /** H1 (`--h1`, on the tree carrying the planted switch): each kind's step-removal count. */
  h1?: Record<H1Kind, H1Tally>
  /** H3 (`--h3`, on the restore arm's tree): cuts in a steady-market replay after a restore. */
  h3?: H3Tally
  /** H3's second reading (b9-81, the verifier's): the same with the restore year's own return the steady one too. */
  h3s?: H3Tally
}

interface U4RuleReading {
  readonly kind: RuleKind
  readonly futures: number
  readonly enteredSurvival: number
  readonly ruleSurvival: number
  /** The run with the rule on leaves the entered pass as it was: its run-out years equal the run without, future by future. */
  readonly enteredIdentical: boolean
  readonly facts: SpendingRuleFacts
  /** PROOF: the script's nearest-rank deepest year over all futures equals `reduceRuleFacts`' own. */
  readonly deepestAgrees: boolean
  /** R14: of the lost futures (run out under the rule, last as entered), those that took a raise. */
  readonly lostWithRaise: number
  /** Futures that last under the rule and run out as entered. */
  readonly rescued: number
  readonly many: {
    readonly futuresWithCut: number
    readonly cutsTotal: number
    readonly futuresStoppedWhole: number
    readonly stoppedWholeTotal: number
    readonly cutsMedian: number
    readonly cutsP90: number
    readonly futuresWithRaise: number
    readonly raisesTotal: number
    readonly raisesMedian: number
    readonly raisesP90: number
    readonly futuresWithSkip: number
    readonly skipsTotal: number
    readonly skipsMedian: number
    readonly skipsP90: number
    readonly futuresAtLower: number
    readonly yearsAtLower: number
    readonly futuresAtUpper: number
    readonly yearsAtUpper: number
    readonly futuresAbovePlan: number
    readonly futuresAtEssentials: number
    readonly cutsOutsideWindowMedian: number
    readonly lowerYearsMedian: number
  }
  readonly medianRatioByYear: readonly number[]
  readonly livingCountByYear: readonly number[]
  readonly survivorMedianRatioByYear: readonly number[]
  readonly survivorCountByYear: readonly number[]
  readonly lastingFutures: number
  readonly deepestLasting: Deepest | undefined
  /** Reopen result (iv): futures that run out under the rule; of them, those with no cut event at all, those with no
   *  cut that changed spending, and those never below the plan in any year (Floor and Ceiling's form). */
  readonly runOuts: { readonly all: number; readonly noCutEvent: number; readonly noChangingCut: number; readonly neverBelowPlan: number }
  readonly rows: U4RowsReading | undefined
  /** The re-run, Guardrails only: each future's run-out year under the rule, and its cut events that landed (cuts that
   *  changed spending plus cuts the essentials stopped whole), for Q3's population and its run-out ages. */
  readonly depletion?: readonly number[]
  readonly cutsAny?: readonly number[]
}

interface SteadyLane {
  readonly enteredLasts: boolean
  readonly ruleLasts: boolean
  readonly rows: number
  readonly cuts: number
  readonly raises: number
  readonly skips: number
  /** Years whose living spending taken sits more than a cent off entered. */
  readonly moved: number
  readonly held: number
  readonly atLower: number
  readonly atUpper: number
  readonly noRails: number
  /** The two observation flags on the steady lane (the re-run; absent in an older file). */
  readonly cutWithheld?: number
  readonly skipWithheld?: number
  readonly resetYear: number | null
  /** F8: the steady-market savings rebuilt from the entered rows against the rule pass's own opening savings, in every
   *  year from the start to the first death: the largest relative gap, over this many years. */
  readonly smidGap: number
  readonly smidYears: number
}

interface TiltReading {
  readonly stockWeight: number
  readonly steady: number
  readonly blend: number
  readonly blendDraws: number
  readonly meanGap: number
  /** With the rule off: at k years from the rule's start, futures with a funded entered row, of them those whose
   *  savings sit above the steady-market savings, and futures with someone living then. */
  readonly above: readonly { readonly k: number; readonly funded: number; readonly above: number; readonly living: number; readonly fundedPositive: number; readonly abovePositive: number }[]
}

interface U4SeedReading {
  readonly key: string
  readonly route: string
  readonly shape: string
  readonly futures: number
  readonly age0: number
  readonly figures: string
  readonly cuttableShare: number | undefined
  readonly enteredSurvival: number
  readonly steadyLasts: boolean
  readonly steady: Partial<Record<RuleKind, SteadyLane>>
  readonly tilt: TiltReading
  readonly u12Drift: readonly { readonly age: number; readonly pop: number; readonly frozenMiddle: number }[]
  readonly rules: Partial<Record<RuleKind, U4RuleReading>>
  readonly seconds: number
  readonly commit: string
  /** The re-run: the arm the tree carried, the people in the plan, and each future's last year's first-person age (a
   *  future that lasts counts there in Q3). Absent in an older file. */
  readonly arm?: Arm
  readonly people?: number
  readonly lastAge?: readonly number[]
}

/** The share of living spending a cut may take in the first year everyone is retired (k = 0 of the budget's own clock,
 *  both living): the extras under a budget, the spending above the hold figure and the medical without one. */
function cuttableShareOf(run: SeedRun): number | undefined {
  const p = run.params
  const b = p.budget
  if (b === undefined) {
    const S = p.annualSpendingReal
    const med = Math.min(p.survivorOopMedicalReal ?? 0, S)
    const L = S - med
    return L > 0 ? Math.max(0, S - Math.max(Math.min(HOLD_SHARE * S, S), med)) / L : undefined
  }
  const med = run.draft.health.oopMedicalAnnual ?? 0
  const total = (b.sticky[0] ?? 0) + (b.scalableEssentials[0] ?? 0) + (b.discretionary[0] ?? 0)
  const L = total - Math.min(med, total)
  return L > 0 ? Math.min(b.discretionary[0] ?? 0, L) / L : undefined
}

function newRowsReading(maxH: number, limited: boolean): U4RowsReading {
  const byYear = (): number[] => new Array<number>(maxH).fill(0)
  return {
    futuresRead: 0,
    limited,
    depletionAgree: 0,
    tallyAgree: 0,
    rowsTallyAgree: 0,
    railsChecked: 0,
    railsMaxGap: 0,
    railsMismatch: 0,
    mChecked: 0,
    mMaxGap: 0,
    cutEvents: 0,
    raiseEvents: 0,
    skipEvents: 0,
    futuresWithCutEvent: 0,
    futuresWithRaiseEvent: 0,
    cutsLanded: 0,
    cutsLandedHeld: 0,
    badCutByYear: byYear(),
    badRaiseByYear: byYear(),
    ruleYearsByYear: byYear(),
    badCutEvents: 0,
    badRaiseEvents: 0,
    fcBelowAheadByYear: byYear(),
    fcAboveBehindByYear: byYear(),
    classes: Object.fromEntries(CLASSES.map((c) => [c, { years: 0, cuts: 0, raises: 0, released: 0, skips: 0, below: 0, atLower: 0 }])) as Record<ClassKey, ClassTally>,
    testedYears: 0,
    noRails: Object.fromEntries(CAUSES.map((c) => [c, 0])) as Record<Cause, number>,
    cutsBySince: Object.fromEntries(SINCE_BINS.map((b) => [b, { cuts: 0, years: 0 }])) as Record<SinceBin, { cuts: number; years: number }>,
    fcBySince: [],
    runOutNoCut: { pastCutAge: 0, railsGone: 0, noSteady: 0, neverAbove: 0 },
    runOutNoCutAges: [],
    heldYears: 0,
    heldFloatYears: 0,
    futuresHeldOnlyFloat: 0,
    futuresAtLimitReal: 0,
    cutsIntoIncomeNotKept: 0,
    futuresCutIntoIncomeNotKept: 0,
    resets: 0,
    resetsScaleUnderHalf: 0,
    resetsScaleUnderTenth: 0,
    termsChecked: 0,
    termsExactMismatch: 0,
    termsMaxGap: 0,
    termsMissing: 0,
    gateChecked: 0,
    gateMismatch: 0,
    cutWithheldFlags: 0,
    skipWithheldFlags: 0,
    s1: { taken: { cut: 0, skip: 0 }, watched: { cut: 0, skip: 0 }, landed: { cut: 0, skip: 0 }, loose: { cut: 0, skip: 0 }, strict: { cut: 0, skip: 0 }, futuresWatched: 0, futuresStrict: 0, examples: [] },
    withheld: { cut: newHalves(), skip: newHalves() },
    landingAloneCutByYear: byYear(),
    landingAloneCutWithSkip: 0,
    landingProperCutByYear: byYear(),
    bothDueCutByYear: byYear(),
    stuckRaiseByYear: byYear(),
    stuckPastAgeByYear: byYear(),
    bothDue: { heldWatched: 0, heldLanding: 0, heldBoth: 0, smallerAlone: 0, largerAlone: 0, both: 0, neither: 0 },
    bothDueSmallerIsSkip: 0,
    raiseSkip: { taken: 0, heldWatched: 0, heldLanding: 0, heldBoth: 0, neither: 0 },
    stuckByYear: byYear(),
    coveredRaiseByYear: byYear(),
    badCutAfterRestartByYear: byYear(),
    swapFutures3: 0,
    kinds: { fired: newKindTable(), landing: newKindTable(), neighbour: newKindTable() },
    likeKinds: { cut: { own: newKindTable(), neighbour: newKindTable() }, raise: { own: newKindTable(), neighbour: newKindTable() } },
    firedBySince: Object.fromEntries(SINCE_BINS.map((b) => [b, { cuts: 0, years: 0 }])) as Record<SinceBin, { cuts: number; years: number }>,
    landedEvents: { cut: 0, raise: 0, skip: 0 },
    fcCovered: { yearsStrict: 0, yearsLoose: 0, futuresStrict: 0, futuresLoose: 0 },
    restoreByYear: byYear(),
    restoreMoved: 0,
    restoreAtScale: 0,
    restoreAtScaleFutures: 0,
    cutAfterRestore: 0,
    cutAfterRestoreAtScale: 0,
    stuckInDeathYear: 0,
    restoreFutures: 0,
    restoreWithRaise: 0,
    stuckNotRestored: 0,
    raiseHeldWholeByYear: byYear(),
    raiseHeldFutures: 0,
    raiseTrimmed: 0,
    reread: { total: 0, withheld: 0, noRails: Object.fromEntries(CAUSES.map((c) => [c, 0])) as Record<Cause, number>, allUnder: 0, maxReadings: [], enteredBeforeAge: 0, crossedAfterAge: 0 },
  }
}

/** What a future hands every rule's walk: its opening facts as the engine builds them, its lifespans, its entered rows
 *  by year, and the run's figures the walk needs. */
interface FutureCtx {
  readonly facts: RuleFutureFacts
  readonly deaths: readonly number[]
  readonly entered: ReadonlyMap<number, LedgerYearRow>
  readonly params: SimulationParams
  readonly offsets: readonly { readonly claim: number }[]
  readonly steadyGrowth: number
  readonly priceRates: readonly number[]
  /** The re-run: the seed, the future's index, its horizon, each year's terms and cash from `cashTermsForYear` (on the
   *  rule's params, with the run's own offsets, deaths and claim offset), the year's blended real return rebuilt from the
   *  scores (`returnsOf`), and the real return a nominal zero comes to (the skip's trigger, `shockYearStockReturn`). */
  readonly key: string
  readonly p: number
  readonly horizon: number
  readonly terms: readonly (SpendingRuleYearTerms | undefined)[]
  readonly cash: readonly YearCashTerms[]
  readonly ret: readonly number[]
  readonly zeroNominalReal: number
}
/** One year's cash, from the same `cashTermsForYear` call as its terms: what the row's spending, Social Security and
 *  income not kept are formed from (`simulate.ts`, `ledgerYearRow`). */
interface YearCashTerms {
  readonly spendingReal: number
  readonly ss: number
  readonly nonPortfolio: number
}

/**
 * One future's rule-track rows, walked year by year beside its entered rows. The steady-market savings, the centre and
 * the multiplier are rebuilt here the way `src/engine/spendingRule.ts` keeps them (KTD4), in the same order of
 * arithmetic, and each is held against the row's own figure (the proof fields). The rows' own flags give the events.
 *
 * The re-run: the year's terms are `cashTermsForYear`'s own (the ctx), held to the bit against each row; the Guardrails
 * settle is replayed whole in `settleRuleYear`'s order, under the arm the tree carries (`--arm`), and every row's flags
 * are held against the replay (the gate proof). The stand lines are then counted from the terms and the replayed
 * multiplier, on the events the rows show taken.
 */
function walkRuleFuture(acc: U4RowsReading, kind: RuleKind, ctx: FutureCtx, rows: readonly LedgerYearRow[], fcRatios: number[][]): void {
  const { facts, entered, params, terms, cash } = ctx
  const settings = RC_SETTINGS[kind]
  const guard = settings.style === 'guardrails'
  const sy = facts.startYear
  const d = facts.firstDeathYear
  const byT = new Map(rows.map((r) => [r.t, r]))
  let firstRmdT = -1
  for (const r of rows) {
    if (r.rmd > 0) {
      firstRmdT = r.t
      break
    }
  }
  /** Q4's kinds a year belongs to (the ordinary year when none). */
  const yearKinds = (u: number): KindKey[] => {
    const ks: KindKey[] = []
    if (params.people.some((_, i) => ctx.offsets[i]?.claim === u && u < (ctx.deaths[i] ?? 0))) ks.push('claim')
    if (params.people.some((pp, i) => pp.currentAge + u === 65 && u < (ctx.deaths[i] ?? 0))) ks.push('age65')
    if (u === firstRmdT) ks.push('firstRmd')
    if (d !== undefined && u === d) ks.push('death')
    if (d !== undefined && u > d) ks.push('survivor')
    if (ks.length === 0) ks.push('ordinary')
    return ks
  }
  let started = false
  let anchored = false
  let smid = 0
  let s0 = 0
  let centreScale = 1
  let startingRate = 0
  let levelCentre: number | undefined
  let mCarried = 1
  let mFc = 1
  let side = 0
  let resetYear = -1
  /** The year the rule anchored in this future (the first settled rule year), or -1. */
  let anchorT = -1
  let cutEvents = 0
  let raiseEvents = 0
  let pastCutAge = false
  let railsGone = false
  let noSteady = false
  let ranOutAt = -1
  let heldAny = false
  let heldReal = false
  let cutIntoNotKept = false
  let lowerAny = false
  let heldBack = false
  const fired = new Map<number, 1 | 2>()
  const REM4 = ARM === 'rem4' || ARM === 'rem45'
  // Remedy 5 is the engine's own since the third rails' ruling was built (the plan's R5s), so every arm planted on that
  // tree carries it; the letter arm, which has no covered-year test at all, would have to plant it out.
  const REM5 = ARM !== 'letter'
  let restoredAny = false
  const REM4B = ARM === 'rem4b' || ARM === 'rem4b-cushion' || ARM === 'ratio-rem4b'
  const RATIO = ratioArm()
  /** The final form (the tree as committed), and its arm NR (no restart at a first death). */
  const FINAL = finalArm()
  const NR = ARM === 'final-nr'
  const fin = FINAL && guard ? (acc.fin ??= newFinal()) : undefined
  /** Income covers a year at a multiplier: the final form's own reading at the cent, or the engine's on an older arm. */
  const covered = FINAL ? finCovered : ruleYearCovered
  /** The record's figure under the tree: R5t's, or the multiplier's own with the give-back planted out (`--no-r5t`). */
  const finRec = R5T ? finRecorded : finDelta
  let underFloorAny = false
  /** B6's reading from the rows: the last settled year's living ratio where it is the multiplier's own, and its flags. */
  let prevClean: { readonly ratio: number; readonly ev: number; readonly t: number } | undefined
  /** The living-ratio arm with no restart of its test at the first death. */
  const KEEP = ARM === 'ratio-keep'
  const CUSHION = ARM === 'cushion' || ARM === 'rem4b-cushion'
  /** The last settled year's two dollar figures (the cushion-keeping restart reads the year before the death). */
  let prevW = 0
  let prevD = 0
  let restoredAtScaleAny = false
  /** The year before restored: 0 no, 1 at a centre scale of 1, 2 at another scale. */
  let restoredLast = 0
  let raiseHeldAny = false
  let fcStrictAny = false
  let fcLooseAny = false
  let s1WatchedAny = false
  let s1StrictAny = false
  let rrWithheld = false
  let rrNoRails: Cause | 'none' = 'none'
  let rrMaxReading = -1
  const watch = ctx.p === 12 && guard ? { p: 12, d: d ?? null, resetScale: null as number | null, events: [] as number[] } : undefined
  /** R5t's build checks (`--g1`, Guardrails): the reading, the multiplier each rule year opened with, any give-back. */
  const g12 = G1_ON && guard ? (acc.g12 ??= newG12()) : undefined
  const mSeq: number[] = []
  let gaveBackAny = false
  for (const r of rows) {
    const t = r.t
    if (r.ranOut) ranOutAt = t
    if (t < sy) continue
    const ry = r.ruleYear
    if (ry === undefined) throw new Error(`a rule-track row with no rule year (t=${t})`)
    const S = ledgerRowOpeningSavings(r)
    const e = entered.get(t)
    // The year's open (openRuleYear): the start year anchors; a later year loses the entered exit, and Floor and
    // Ceiling reads its multiplier against the steady path.
    if (!started) {
      started = true
      smid = S
      s0 = S
      mFc = 1
    } else {
      const exitE = e !== undefined ? rowLeaving(e) : 0
      if (exitE !== 0) smid -= exitE
      if (settings.style === 'floor-and-ceiling') {
        const ranOutAsEntered = facts.ranOutAsEnteredYear !== undefined && t > facts.ranOutAsEnteredYear
        if (!ranOutAsEntered && smid > 0 && s0 > 0) {
          const raw = Math.min(S / smid, Math.max(1, S / s0))
          mFc = Math.min(1 + settings.upperShare, Math.max(1 - settings.lowerShare, raw))
        }
      }
    }
    const L = ry.livingEntered
    const taken = ry.livingTaken
    const ratio = L !== undefined && taken !== undefined && L > 0 ? taken / L : undefined
    const held = has(ry.events, RULE_EVENT.heldAtEssentials)
    const mOpen = guard ? mCarried : mFc
    const tm = terms[t]
    const yc = cash[t]
    // The dollars the multiplier moves, and the dollars the row records (R5t, worked here by hand from the terms, never
    // through the engine's function): on the Guardrails pass a cut only down to what income alone pays. `giveBack` is
    // the formula's figure on either tree; the tree's own record is `recDelta`.
    const rawDelta = tm !== undefined ? ruleDelta(mOpen, tm) : 0
    const giveBack = guard && tm !== undefined && rawDelta < 0 ? Math.max(rawDelta, Math.min(0, 0 - tm.netUnclamped)) : rawDelta
    const recDelta = R5T ? giveBack : rawDelta
    mSeq.push(mOpen)
    // The run-out year never settles, so its row carries no hold flag even where its spending stood at the essentials:
    // it is left out of the check. So is a year the give-back moved the record in: its ratio is not the multiplier's
    // (the terms proof below holds that year's living spending to the bit against the replayed multiplier instead).
    if (ratio !== undefined && !held && !r.ranOut && recDelta === rawDelta) {
      acc.mChecked++
      acc.mMaxGap = Math.max(acc.mMaxGap, Math.abs(ratio - mOpen) / mOpen)
    }
    if (g12 !== undefined && tm !== undefined && L !== undefined && taken !== undefined) {
      if (tm.netUnclamped <= 0) {
        g12.coveredAtPlanYears = (g12.coveredAtPlanYears ?? 0) + 1
        if (rawDelta < 0) g12.coveredAtPlanCutYears = (g12.coveredAtPlanCutYears ?? 0) + 1
      }
      if (rawDelta < 0) {
        g12.cutYears++
        // G2, on the row's own figure: the living spending taken is never under the plan by more than the year's draw.
        if (!(taken >= tm.living + (0 - Math.max(0, tm.netUnclamped)))) {
          g12.g2Fail++
          g12.g2Example ??= `${ctx.key}, future ${ctx.p}, year ${t}: living spending taken ${taken} against ${tm.living} as entered, a need of ${tm.netUnclamped} before the hold at 0; the multiplier ${mOpen} asks ${rawDelta}`
        }
      }
      if (giveBack !== rawDelta) {
        g12.gaveBackYears++
        g12.gaveBackDollars += giveBack - rawDelta
        gaveBackAny = true
      }
      if (taken < L - 0.01) {
        g12.underPlanYears++
        if (r.incomeNotKept > 0.01) {
          g12.underPlanNotKeptYears++
          g12.underPlanNotKeptDollars += r.incomeNotKept
        }
      }
    }
    // The final form's readings that every rule year joins, the run-out year included.
    /** The year's living ratio where it is the multiplier's own figure (B6 reads neighbouring pairs of these). */
    let cleanRatio: number | undefined
    if (fin !== undefined && tm !== undefined && L !== undefined && taken !== undefined) {
      if (tm.netUnclamped <= 0) {
        fin.coveredAtPlanYears++
        if (rawDelta < 0) fin.coveredAtPlanCutYears++
      }
      if (rawDelta < 0) {
        fin.g2Checked++
        if (!(taken >= tm.living + (0 - Math.max(0, tm.netUnclamped)))) fin.g2Fail++
      }
      if (taken < L - 0.01) {
        fin.underPlanYears++
        if (r.incomeNotKept > 0.01) {
          fin.underPlanNotKeptYears++
          fin.underPlanNotKeptDollars += r.incomeNotKept
        }
      }
      // "Clean", from the row and the terms alone: the recorded move is a raise; or a cut strictly above the essentials
      // in a year that still draws (so neither the floor nor the give-back set the figure); or the plan itself in a
      // year with something cuttable that draws. A year with nothing cuttable records the plan at ANY multiplier under
      // 1, so it is never clean (the first writing of this test called it clean and misread every budget window).
      const recMove = taken - tm.living
      if (
        tm.living > 0 &&
        (recMove > 0.005 ||
          (recMove < -0.005 && recMove > 0.005 - tm.cuttable && tm.netUnclamped + recMove > 0.005) ||
          (Math.abs(recMove) <= 0.005 && tm.cuttable > 0.005 && tm.netUnclamped > 0.005))
      ) {
        cleanRatio = taken / tm.living
      }
      if (prevClean !== undefined && cleanRatio !== undefined && prevClean.t === t - 1) {
        fin.b6Checked++
        const movers = RULE_EVENT.cut | RULE_EVENT.raise | RULE_EVENT.skip | RULE_EVENT.raiseWithheld
        if (Math.abs(cleanRatio - prevClean.ratio) > 1e-9 && (prevClean.ev & movers) === 0) {
          fin.b6Fail++
          fin.b6Example ??= `${ctx.key}, future ${ctx.p}, year ${t}: living spending taken over entered ${cleanRatio} where the year before read ${prevClean.ratio}, and that year's flags are ${prevClean.ev}`
        }
      }
    }
    prevClean = undefined
    // The re-run's terms proof: the year's terms and cash from `cashTermsForYear`, against the row, each to the bit. The
    // row's spending is the year's spending plus the rule's delta and its income not kept is the year's income past that
    // spending (`ledgerYearRow`); the living spending taken is L plus the delta (`rulePassNet`).
    if (tm !== undefined && yc !== undefined && L !== undefined && taken !== undefined) {
      const delta = recDelta
      const spendWant = yc.spendingReal + delta
      const notKeptWant = r.incomeLeft ?? Math.max(0, yc.nonPortfolio - spendWant)
      acc.termsChecked = (acc.termsChecked ?? 0) + 1
      if (!(L === tm.living && taken === tm.living + delta && r.spending === spendWant && r.socialSecurity === yc.ss && r.incomeNotKept === notKeptWant)) {
        acc.termsExactMismatch = (acc.termsExactMismatch ?? 0) + 1
        const rel = (a: number | undefined, b: number): number => (a === undefined ? 1 : Math.abs(a - b) / Math.max(1, Math.abs(b)))
        const gap = Math.max(rel(L, tm.living), rel(taken, tm.living + delta), rel(r.spending, spendWant), rel(r.socialSecurity, yc.ss), rel(r.incomeNotKept, notKeptWant))
        acc.termsMaxGap = Math.max(acc.termsMaxGap ?? 0, Number.isFinite(gap) ? gap : 1)
        acc.termsExample ??= `${ctx.key}, future ${ctx.p}, year ${t}: L ${L} / ${tm.living}; taken ${taken} / ${tm.living + delta}; spending ${r.spending} / ${spendWant}; Social Security ${r.socialSecurity} / ${yc.ss}; income not kept ${r.incomeNotKept} / ${notKeptWant}`
      }
    } else acc.termsMissing = (acc.termsMissing ?? 0) + 1
    if (settings.style === 'floor-and-ceiling' && d !== undefined && t >= d && t - d < FC_SINCE_YEARS && ratio !== undefined) fcRatios[t - d]!.push(ratio)
    // A year that could take a cut landing from last year's settle.
    const prev = byT.get(t - 1)
    if (guard && d !== undefined && t > sy && prev !== undefined && !prev.ranOut && ledgerRowOpeningSavings(prev) > 0) acc.cutsBySince[sinceBin(t - d)].years++
    if (r.ranOut) break // the run-out year never settles
    if (!(S > 0)) {
      // A year opened with no savings settles nothing, and its steady savings do not step.
      if (guard) EV_SINK?.push(-1)
      continue
    }
    acc.ruleYearsByYear[t]!++
    if (guard && d !== undefined && acc.firedBySince !== undefined) acc.firedBySince[sinceBin(t - d)].years++
    if (watch !== undefined) watch.events[t] = ry.events
    if (held) {
      acc.heldYears++
      heldAny = true
      if (ratio !== undefined && Math.abs(mOpen - ratio) <= 1e-9 * Math.max(1, ratio)) acc.heldFloatYears++
      else heldReal = true
    }
    if (has(ry.events, RULE_EVENT.atLowerBound)) lowerAny = true
    const D = e !== undefined ? ledgerRowWatchedDollars(e) : 0
    const C = e !== undefined ? rowCredits(e) : 0
    const W = ledgerRowWatchedDollars(r)
    const rate = watchedRate(W, S)
    const ev = ry.events
    const cut = has(ev, RULE_EVENT.cut)
    const raise = has(ev, RULE_EVENT.raise)
    const skip = has(ev, RULE_EVENT.skip)
    const cutWithheld = has(ev, RULE_EVENT.cutWithheld)
    const skipWithheld = has(ev, RULE_EVENT.skipWithheld)
    if (cutWithheld) acc.cutWithheldFlags = (acc.cutWithheldFlags ?? 0) + 1
    if (skipWithheld) acc.skipWithheldFlags = (acc.skipWithheldFlags ?? 0) + 1
    if (cut) fired.set(t, 1)
    else if (raise) fired.set(t, 2)
    if (byT.has(t + 1) && acc.landedEvents !== undefined) {
      if (cut) acc.landedEvents.cut++
      if (raise) acc.landedEvents.raise++
      if (skip) acc.landedEvents.skip++
    }
    if (cut && d !== undefined && acc.firedBySince !== undefined) acc.firedBySince[sinceBin(t - d)].cuts++
    const below = taken !== undefined && L !== undefined && taken < L - 0.01
    const above = taken !== undefined && L !== undefined && taken > L + 0.01
    // The year's classes (reopen result ii).
    const claim = params.people.some((_, i) => ctx.offsets[i]?.claim === t && t < (ctx.deaths[i] ?? 0))
    const age65 = params.people.some((pp, i) => pp.currentAge + t === 65 && t < (ctx.deaths[i] ?? 0))
    const rmd1 = t === firstRmdT
    const death = d !== undefined && t === d
    const survivor = d !== undefined && t > d
    const anyEvent = claim || age65 || rmd1 || death
    const marks: ClassKey[] = []
    if (claim) marks.push('claim')
    if (age65) marks.push('age65')
    if (rmd1) marks.push('firstRmd')
    if (death) marks.push('death')
    if (survivor) marks.push('survivor')
    if (anyEvent) marks.push('anyPlanEvent')
    if (!anyEvent && !survivor) marks.push('ordinary')
    for (const c of marks) {
      const tally = acc.classes[c]
      tally.years++
      if (cut) tally.cuts++
      if (raise) tally.raises++
      if (raise && heldBack) tally.released++
      if (skip) tally.skips++
      if (below) tally.below++
      if (has(ev, RULE_EVENT.atLowerBound)) tally.atLower++
    }
    if (cut) {
      cutEvents++
      const next = byT.get(t + 1)
      if (next !== undefined) {
        acc.cutsLanded++
        if (next.ruleYear !== undefined && has(next.ruleYear.events, RULE_EVENT.heldAtEssentials)) acc.cutsLandedHeld++
        if (next.incomeNotKept > 0.01) {
          acc.cutsIntoIncomeNotKept++
          cutIntoNotKept = true
        }
        if (d !== undefined) acc.cutsBySince[sinceBin(t + 1 - d)].cuts++
      }
    }
    if (raise) raiseEvents++
    if (skip) acc.skipEvents++
    if (settings.style === 'floor-and-ceiling') {
      if (below && S >= smid) acc.fcBelowAheadByYear[t]!++
      if (above && S <= smid) acc.fcAboveBehindByYear[t]!++
      // Under the plan in a year income covers at the plan (the reduction buys nothing), or at its own multiplier.
      if (below && tm !== undefined && acc.fcCovered !== undefined) {
        if (ruleYearCovered(tm, 1)) {
          acc.fcCovered.yearsStrict++
          fcStrictAny = true
        }
        if (ruleYearCovered(tm, mFc)) {
          acc.fcCovered.yearsLoose++
          fcLooseAny = true
        }
      }
    } else {
      if (tm === undefined) throw new Error(`${ctx.key}, future ${ctx.p}: a settled rule year with no terms (t=${t})`)
      // The settle, replayed in `settleRuleYear`'s order from the terms. 1: a year at the essentials sets the multiplier
      // to the one taken, 1 − X ÷ L (R5l), read from the terms, never from the row's flag (the flag is checked below).
      const heldPred = tm.living > 0 && (mOpen - 1) * tm.living < -tm.cuttable
      // THE FINAL FORM (step 1): nothing writes the multiplier here; a year at the essentials is only flagged, so
      // `mHeld` is the multiplier the year opened with.
      const mHeld = heldPred && !FINAL ? 1 - tm.cuttable / tm.living : mOpen
      // The row's at-essentials FLAG reads the recorded spending (R5t): set only where the recorded cut stood at the
      // cuttable dollars. The hold's write above stays the multiplier's own. On the final form the flag is read in
      // dollars at the cent (the as-built reading 1). The `--no-r5t` plant edits `ruleRecordedDelta` alone, so the flag's
      // own three tests read the same on both trees.
      const heldFlagPred = FINAL ? finAtEssentials(mOpen, tm) : heldPred && recDelta <= 0 - tm.cuttable
      if (g12 !== undefined) {
        if (heldPred) g12.heldAskedYears++
        if (held) g12.heldFlagYears++
      }
      if (fin !== undefined) {
        fin.years++
        if (Math.abs(mOpen - 1) <= M_TOL) fin.yearsAt++
        else if (mOpen < 1) fin.yearsUnder++
        else fin.yearsOver++
        if (heldPred) {
          fin.underFloorYears++
          underFloorAny = true
          if (held) fin.underFloorFlagged++
        }
      }
      // R5n's gate, the watched year's half, at the multiplier after the hold (on the final form, the one it ran on).
      const watchedCovered = covered(tm, mHeld)
      // Q1's line 4: a covered watched year, the multiplier under 1, savings at or above the steady path it opened with.
      const smidOpen = smid
      const stuckThisYear = watchedCovered && mHeld < 1 - M_TOL && S >= smid
      if (stuckThisYear && acc.stuckByYear !== undefined) {
        acc.stuckByYear[t]!++
        if (raise && acc.stuckRaiseByYear !== undefined) acc.stuckRaiseByYear[t]!++
        if (railAgeOf(facts, t) >= settings.raiseBeforeAge && acc.stuckPastAgeByYear !== undefined) acc.stuckPastAgeByYear[t]!++
        acc.examples45 ??= []
        if (acc.examples45.filter((x) => x.startsWith('line 4')).length < 3) {
          acc.examples45.push(`line 4: ${ctx.key}, future ${ctx.p}, year ${t}: net ${tm.netUnclamped}, L ${tm.living}, X ${tm.cuttable}; m opened ${mOpen}, after the hold ${mHeld}; net + delta ${tm.netUnclamped + ruleDelta(mHeld, tm)}; opening savings ${S}, steady-market savings ${smid}`)
        }
      }
      // 2: the start anchors, a later first death starts the rule again (not in the letter arm), or the rails are tested.
      let tested = false
      const prevHeldBack = heldBack
      const scaleOpen = centreScale
      heldBack = false
      let m = mHeld
      let cutDue = false
      let raisePred = false
      /** The final form: a raise is due (its flag is the label law's), and the replay's no-rails and restart flags. */
      let raiseDue = false
      let noRailsPred = false
      let resetPred = false
      let raiseHeldWhole = false
      let raiseTrimmed = false
      /** The rule read rails this year (a tested year with a centre): the only years a cut or a raise can fire in. */
      let railsRead = false
      /** The year the rule anchors (the start year): its rate is its centre by construction, so nothing can fire. */
      let anchorYear = false
      /** Arm 4's test figure this year (the living ratio times steady-market savings over savings over the scale). */
      let ratioX: number | undefined
      if (!anchored) {
        anchored = true
        anchorYear = true
        anchorT = t
        startingRate = rate
        centreScale = 1
        levelCentre = ARM === 'letter' ? rate : undefined
        tested = true
      } else if (t === d && ARM !== 'letter' && !NR) {
        resetPred = true
        if (!CUSHION && !KEEP) smid = S
        startingRate = rate
        levelCentre = undefined
        if (KEEP) {
          // The steady-market savings and the scale are left alone.
        } else if (CUSHION) {
          if (W > 0 && D > 0 && prevW > 0 && prevD > 0) centreScale = (centreScale * (W / D)) / (prevW / prevD)
          // The final form (step 6, the as-built reading 5): the scale is the multiplier as carried into this settle.
        } else centreScale = FINAL ? mOpen : RATIO ? ruleLivingRatio(mHeld, tm) : W > 0 && D > 0 ? W / D : 1
        acc.resets++
        if (centreScale < 0.5) acc.resetsScaleUnderHalf++
        if (centreScale < 0.1) acc.resetsScaleUnderTenth++
        resetYear = t
        side = 0
        if (watch !== undefined) watch.resetScale = centreScale
      } else tested = true
      const rowNoRails = has(ev, RULE_EVENT.noRails)
      const age = railAgeOf(facts, t)
      // The landing year's terms; the future's last year has none.
      const nextTm = t + 1 < ctx.horizon ? terms[t + 1] : undefined
      if (tested && FINAL) {
        // THE FINAL FORM'S TEST (steps 2 and 3): x = m × Smid ÷ S ÷ A, worked left to right, with the multiplier as
        // carried into the settle. No dollar of the year is in it; D only decides whether the year has rails.
        acc.testedYears++
        let cause: Cause | 'none' = 'none'
        let x = 0
        if (facts.ranOutAsEnteredYear !== undefined && t >= facts.ranOutAsEnteredYear) cause = 'ran-out-as-entered'
        else if (!(D > 0)) cause = 'no-entered-dollars'
        else if (!(smid > 0)) cause = 'no-steady-savings'
        else {
          x = (mOpen * smid) / S / centreScale
          if (!(Number.isFinite(x) && x > 0)) cause = 'no-centre'
        }
        const rowTest = ry.test
        if (cause !== 'none') {
          noRailsPred = true
          acc.noRails[cause]++
          if (cause === 'ran-out-as-entered') railsGone = true
          if (cause === 'no-steady-savings') noSteady = true
          if (!rowNoRails || rowTest !== undefined) {
            acc.railsMismatch++
            fin!.testExample ??= `${ctx.key}, future ${ctx.p}, year ${t}: the replay reads no rails (${cause}); the row's flags ${ev}, its test ${JSON.stringify(rowTest)}`
          }
          if (age < settings.cutBeforeAge && rrNoRails === 'none') rrNoRails = cause
        } else {
          railsRead = true
          ratioX = x
          const cutLine = 1 + settings.cutTriggerShare
          const raiseLine = 1 - settings.raiseTriggerShare
          const levelLine = raiseLine * startingRate
          const pastUpper = x > cutLine
          const underLower = x < raiseLine
          const pastLower = underLower && rate < levelLine
          // Only RightCapital's level line stopped a raise this year.
          heldBack = age < settings.raiseBeforeAge && underLower && !pastLower
          if (pastUpper && age >= settings.cutBeforeAge) pastCutAge = true
          if (age < settings.cutBeforeAge) rrMaxReading = Math.max(rrMaxReading, x / cutLine)
          if (age < settings.cutBeforeAge && pastUpper) cutDue = true
          else if (age < settings.raiseBeforeAge && pastLower) raiseDue = true
          // THE TEST'S PROOF: the row's own `x`, its two lines and the level line, each to the bit.
          if (rowNoRails || rowTest === undefined) {
            acc.railsMismatch++
            fin!.testExample ??= `${ctx.key}, future ${ctx.p}, year ${t}: the replay reads x ${x}; the row carries no test (flags ${ev})`
          } else {
            acc.railsChecked++
            acc.railsMaxGap = Math.max(acc.railsMaxGap, Math.abs(rowTest.x - x) / x)
            if (!(rowTest.x === x && rowTest.cutLine === cutLine && rowTest.raiseLine === raiseLine && rowTest.levelLine === levelLine)) {
              acc.railsMismatch++
              fin!.testExample ??= `${ctx.key}, future ${ctx.p}, year ${t}: the replay reads x ${x}, lines ${cutLine} and ${raiseLine}, level line ${levelLine}; the row ${JSON.stringify(rowTest)} (m ${mOpen}, steady-market savings ${smid}, savings ${S}, scale ${centreScale})`
            }
          }
          // Reopen result (i), as before: a cut with the multiplier at or under 1 and savings at or above the steady
          // path, and a raise the other way.
          if (cut && mOpen <= 1 + M_TOL && S >= smid) {
            acc.badCutByYear[t]!++
            acc.badCutEvents++
            if (resetYear >= 0 && t > resetYear && acc.badCutAfterRestartByYear !== undefined) acc.badCutAfterRestartByYear[t]!++
          }
          if (raise && mOpen >= 1 - M_TOL && S <= smid) {
            acc.badRaiseByYear[t]!++
            acc.badRaiseEvents++
          }
        }
        if (NR && t === d && fin !== undefined) {
          fin.nrDeathYears++
          if (cutDue || raiseDue) fin.nrDeathDue++
        }
      } else if (tested) {
        acc.testedYears++
        let cause: Cause | 'none' = 'none'
        let centre = 0
        if (facts.ranOutAsEnteredYear !== undefined && t >= facts.ranOutAsEnteredYear) cause = 'ran-out-as-entered'
        else if (!(D > 0)) cause = 'no-entered-dollars'
        else if (!(smid > 0)) cause = 'no-steady-savings'
        else {
          centre = levelCentre !== undefined ? levelCentre : (centreScale * D) / smid
          if (!(Number.isFinite(centre) && centre > 0)) cause = 'no-centre'
        }
        if (cause !== 'none') {
          acc.noRails[cause]++
          if (cause === 'ran-out-as-entered') railsGone = true
          if (cause === 'no-steady-savings') noSteady = true
          if (!rowNoRails || builtRails(ry) !== undefined) acc.railsMismatch++
          if (age < settings.cutBeforeAge && rrNoRails === 'none') rrNoRails = cause
        } else {
          railsRead = true
          const upper = (1 + settings.cutTriggerShare) * centre
          const lower = (1 - settings.raiseTriggerShare) * Math.min(centre, startingRate)
          // The rails' two tests: the rate against its rails, or (arm 4) the living ratio over the scale against 1.
          let pastUpper: boolean
          let pastLower: boolean
          let reading: number
          if (RATIO) {
            const x = (ruleLivingRatio(mHeld, tm) * smid) / S / centreScale
            ratioX = x
            pastUpper = x > 1 + settings.cutTriggerShare
            pastLower = x < 1 - settings.raiseTriggerShare && rate < (1 - settings.raiseTriggerShare) * startingRate
            reading = x / (1 + settings.cutTriggerShare)
            heldBack = age < settings.raiseBeforeAge && !pastLower && x < 1 - settings.raiseTriggerShare
          } else {
            pastUpper = rate > upper
            pastLower = rate < lower
            reading = rate / upper
            // Only RightCapital's level line stopped a raise this year: the rate sat under the centre's lower rail.
            heldBack = age < settings.raiseBeforeAge && !pastLower && rate < (1 - settings.raiseTriggerShare) * centre
          }
          if (pastUpper && age >= settings.cutBeforeAge) pastCutAge = true
          if (age < settings.cutBeforeAge) rrMaxReading = Math.max(rrMaxReading, reading)
          // Arm 5: a rail fires again only after a year back between them (the side persists through a no-rails year
          // and clears at a first-death restart).
          if (ARM === 'r5m') {
            const before = side
            side = pastUpper ? 1 : pastLower ? -1 : 0
            if (before === 1) pastUpper = false
            if (before === -1) pastLower = false
          }
          if (age < settings.cutBeforeAge && pastUpper) cutDue = true
          else if (age < settings.raiseBeforeAge && pastLower) {
            // Remedy 5 (R5-a, R5-b, R5-d): a raise whose landing year is covered at the full raised multiplier stops at 1:
            // from under 1 it goes up to 1 at most; from 1 or over it does not happen; m is never pulled down.
            const raised = m * (1 + settings.raiseSize)
            const landR = t + 1 < ctx.horizon ? terms[t + 1] : undefined
            if (REM5 && landR !== undefined && ruleYearCovered(landR, raised)) {
              const capped = Math.max(m, Math.min(raised, 1))
              if (capped === m) raiseHeldWhole = true
              else {
                raisePred = true
                if (capped !== raised) raiseTrimmed = true
                m = capped
              }
            } else {
              raisePred = true
              m = raised
            }
          }
          if (rowNoRails || builtRails(ry) === undefined) acc.railsMismatch++
          else {
            acc.railsChecked++
            acc.railsMaxGap = Math.max(acc.railsMaxGap, Math.abs(upper - builtRails(ry)!.upper) / upper, lower > 0 ? Math.abs(lower - builtRails(ry)!.lower) / lower : Math.abs(builtRails(ry)!.lower))
          }
          // The ruling's m = 1 premise, checked in every identical-passes year with rails.
          if (Math.abs(mOpen - 1) <= M_TOL && scaleOpen === 1 && levelCentre === undefined && e !== undefined && S === ledgerRowOpeningSavings(e)) {
            acc.eqPChecked = (acc.eqPChecked ?? 0) + 1
            if (W !== D || Math.abs(rate / centre / (smid / S) - 1) > 1e-12) acc.eqPOff = (acc.eqPOff ?? 0) + 1
          }
          // Reopen result (i) (Q1's line 2): the rows' cut with the multiplier after the hold at or under 1, savings at
          // or above the steady path; Q2 counts those after a first-death restart apart.
          if (cut && mHeld <= 1 + M_TOL && S >= smid) {
            acc.badCutByYear[t]!++
            acc.badCutEvents++
            if (resetYear >= 0 && t > resetYear && acc.badCutAfterRestartByYear !== undefined) acc.badCutAfterRestartByYear[t]!++
          }
          if (raise && mHeld >= 1 - M_TOL && S <= smid) {
            acc.badRaiseByYear[t]!++
            acc.badRaiseEvents++
          }
        }
      } else if (FINAL ? rowNoRails || ry.test !== undefined : rowNoRails || builtRails(ry) !== undefined) acc.railsMismatch++
      // THE FINAL FORM'S LABEL LAW (step 5, the as-built readings 3 and 9): how far the landing year's RECORDED spending
      // rose from the multiplier before a move to the one after it, in cents. The difference is snapped, never each
      // side. With no landing year nothing can rise or fall.
      const landingRise = (before: number, after: number): number => (nextTm === undefined ? 0 : toCents(finRec(after, nextTm) - finRec(before, nextTm)))
      /** A flagged move's recorded change in its landing year as a raw float difference: the under-a-cent count. */
      const noteFlagged = (what: string, before: number, after: number): void => {
        if (fin === undefined || nextTm === undefined) return
        const raw = Math.abs(finRec(after, nextTm) - finRec(before, nextTm))
        fin.flaggedMoves++
        if (raw < 0.005) fin.flaggedUnderHalfCent++
        if (raw < 0.01) fin.flaggedUnderCent++
        if (fin.smallestFlagged < 0 || raw < fin.smallestFlagged) {
          fin.smallestFlagged = raw
          fin.smallestExample = `${ctx.key}, future ${ctx.p}, a ${what} fired in year ${t}: the landing year's recorded spending moved by ${raw} (multiplier ${before} to ${after}; landing year net ${nextTm.netUnclamped}, L ${nextTm.living}, X ${nextTm.cuttable})`
        }
      }
      let raiseWithheldPred = false
      if (FINAL && raiseDue) {
        // Step 4's raise, with R5s's cap: into a year income covers at the full raised multiplier it stops at the plan.
        const before = m
        const raised = before * (1 + settings.raiseSize)
        m = nextTm !== undefined && covered(nextTm, raised) ? Math.max(before, Math.min(raised, 1)) : raised
        raisePred = landingRise(before, m) > 0
        raiseWithheldPred = !raisePred
        if (m === before) raiseHeldWhole = true
        else if (m !== raised) raiseTrimmed = true
        if (fin !== undefined) {
          fin.raiseDue++
          if (raisePred) {
            fin.raiseFlagged++
            noteFlagged('raise', before, m)
          } else if (m === before) fin.raiseWholeR5s++
          else {
            fin.raiseMovedNoRise++
            if (nextTm === undefined) fin.raiseMovedNoRiseLastYear++
          }
          if (m !== before && m !== raised) fin.raiseTrimmedR5s++
        }
      }
      // 3: the skip is due on the year's own return (KTD5's trigger), sized by the year's price rate.
      const priceRate = ctx.priceRates[t]
      if (priceRate === undefined) throw new Error(`no price rate for year ${t}`)
      const yearReturn = ctx.ret[t]
      const skipDue = settings.skipInflationAfterLoss && yearReturn !== undefined && yearReturn <= ctx.zeroNominalReal
      const skipFactor = 1 / (1 + priceRate)
      const cutFactor = 1 - settings.cutSize
      // 4: R5n's gate (not in the letter arm): the watched year at the multiplier after the hold; the landing year at the
      // multiplier after any raise; with both due, the smaller alone if it covers the landing year, else the larger
      // alone, else both.
      const landingCovered = (mm: number): boolean => nextTm !== undefined && covered(nextTm, mm)
      const base = m
      let takeCut = cutDue
      let takeSkip = skipDue
      let half: HalfKey | 'none' = 'none'
      if (ARM !== 'letter' && (cutDue || skipDue)) {
        const landingAtBase = landingCovered(base)
        if (watchedCovered || landingAtBase) {
          takeCut = false
          takeSkip = false
          half = watchedCovered && landingAtBase ? 'both' : watchedCovered ? 'watched' : 'landing'
        } else if (cutDue && skipDue) {
          const cutIsSmaller = cutFactor >= skipFactor
          if (landingCovered(base * Math.max(cutFactor, skipFactor))) {
            takeCut = cutIsSmaller
            takeSkip = !cutIsSmaller
          } else if (landingCovered(base * Math.min(cutFactor, skipFactor))) {
            takeCut = !cutIsSmaller
            takeSkip = cutIsSmaller
          }
        }
      }
      let cutFlagPred = false
      let skipFlagPred = false
      if (FINAL) {
        // Step 4's bound: a taken cut or skip sets m to max(m × f, min(m, F)), F the LANDING year's essentials share;
        // a landing year with no living spending leaves m as it was; the last year has no landing year and no bound.
        // Then the label law, each move at its own step, the cut before the skip.
        const lowered = (mm: number, f: number): number => {
          if (nextTm === undefined) return mm * f
          if (!(nextTm.living > 0)) return mm
          return Math.max(mm * f, Math.min(mm, 1 - nextTm.cuttable / nextTm.living))
        }
        const step = (which: 'cut' | 'skip', taken: boolean, factor: number): boolean => {
          const before = m
          if (taken) m = lowered(before, factor)
          const flagged = landingRise(before, m) < 0
          if (fin !== undefined) {
            const o = fin[which]
            o.due++
            if (flagged) {
              o.flagged++
              noteFlagged(which, before, m)
              if (!taken) o.flaggedNotTaken++
            }
            if (!taken) {
              if (half === 'watched') o.gateWatched++
              else if (half === 'landing') o.gateLanding++
              else if (half === 'both') o.gateBoth++
              else o.gateChoice++
            } else if (nextTm === undefined) o.lastYear++
            else if (!(nextTm.living > 0)) o.noLiving++
            else {
              const F = 1 - nextTm.cuttable / nextTm.living
              fin.b7Checked++
              if (before >= F && m < F) fin.b7Fail++
              if (m === before) o.floorWhole++
              else {
                if (m !== before * factor) o.floorPart++
                if (!flagged) o.movedNoFall++
              }
            }
          }
          return flagged
        }
        if (cutDue) cutFlagPred = step('cut', takeCut, cutFactor)
        if (skipDue) skipFlagPred = step('skip', takeSkip, skipFactor)
      } else {
        if (takeCut) m *= cutFactor
        if (takeSkip) m *= skipFactor
      }
      // THE GATE PROOF: every replayed flag against the row's. On the final form the row's whole flag word is rebuilt.
      acc.gateChecked = (acc.gateChecked ?? 0) + 1
      const predEv =
        (heldFlagPred ? RULE_EVENT.heldAtEssentials : 0) |
        (noRailsPred ? RULE_EVENT.noRails : 0) |
        (resetPred ? RULE_EVENT.reset : 0) |
        (raisePred ? RULE_EVENT.raise : 0) |
        (raiseWithheldPred ? RULE_EVENT.raiseWithheld : 0) |
        (cutFlagPred ? RULE_EVENT.cut : 0) |
        (cutDue && !cutFlagPred ? RULE_EVENT.cutWithheld : 0) |
        (skipFlagPred ? RULE_EVENT.skip : 0) |
        (skipDue && !skipFlagPred ? RULE_EVENT.skipWithheld : 0)
      const flagsAgree = FINAL
        ? predEv === ev
        : heldFlagPred === held && raisePred === raise && cutDue === (cut || cutWithheld) && takeCut === cut && skipDue === (skip || skipWithheld) && takeSkip === skip
      if (!flagsAgree) {
        acc.gateMismatch = (acc.gateMismatch ?? 0) + 1
        acc.gateExample ??= FINAL
          ? `${ctx.key}, future ${ctx.p}, year ${t}: the replay's flags ${predEv}, the row's ${ev} (m opened ${mOpen}, closed ${m}; cut due ${cutDue} taken ${takeCut}, skip due ${skipDue} taken ${takeSkip}, raise due ${raiseDue})`
          : `${ctx.key}, future ${ctx.p}, year ${t}: replay held ${heldFlagPred}, raise ${raisePred}, cut due ${cutDue} taken ${takeCut}, skip due ${skipDue} taken ${takeSkip}; the row's flags ${ev}`
      }
      if (fin !== undefined) {
        // B-death, on the row: the restart year carries no cut and no raise, fired or held back.
        if (has(ev, RULE_EVENT.reset)) {
          fin.deathYears++
          if ((ev & (RULE_EVENT.cut | RULE_EVENT.raise | RULE_EVENT.cutWithheld | RULE_EVENT.raiseWithheld)) !== 0) fin.deathFired++
        }
        // LB, on the landing row: with exactly one move due, the landing row's own recorded spending against the record
        // at the multiplier the year ran on.
        const nextRow = byT.get(t + 1)
        const nry = nextRow?.ruleYear
        const dueCount = (cutDue ? 1 : 0) + (skipDue ? 1 : 0) + (raiseDue ? 1 : 0)
        if (dueCount === 1 && nextTm !== undefined && nry !== undefined && nry.livingTaken !== undefined && nry.livingEntered !== undefined) {
          const rise = toCents(nry.livingTaken - nry.livingEntered - finRec(mOpen, nextTm))
          const fell = cut || skip
          const rose = raise
          const heldBackFlag = cutWithheld || skipWithheld || has(ev, RULE_EVENT.raiseWithheld)
          fin.lbChecked++
          if ((fell && !(rise < 0)) || (rose && !(rise > 0)) || (heldBackFlag && rise !== 0) || (!fell && !rose && !heldBackFlag)) {
            fin.lbFail++
            fin.lbExample ??= `${ctx.key}, future ${ctx.p}, year ${t}: flags ${ev}; the landing row records ${nry.livingTaken - nry.livingEntered} against ${finRec(mOpen, nextTm)} at the multiplier before the move (${rise} cents)`
          }
        }
      }
      // H1's events: a cut the row shows taken; a raise from at or above the plan that is not a level-cap release.
      if (H1_SINK !== undefined) {
        const base1 = { t, split: splitOf(mOpen) as H1Split, skip, afterRestart: resetYear >= 0 && t > resetYear, survivor: d !== undefined && t > d, kinds: yearKinds(t), anchorT, startingRate, x: ratioX } as const
        if (cut) H1_SINK.push({ ...base1, what: 'cut' })
        if (raise && mHeld >= 1 - M_TOL && !prevHeldBack) H1_SINK.push({ ...base1, what: 'raise' })
      }
      // Q1's stand line 1, on the events the rows show taken, from the terms and the replayed multiplier.
      const s1 = acc.s1
      if (s1 !== undefined) {
        for (const which of ['cut', 'skip'] as const) {
          if (!(which === 'cut' ? cut : skip)) continue
          s1.taken[which]++
          const without = which === 'cut' ? (skip ? base * skipFactor : base) : cut ? base * cutFactor : base
          const ex = (what: string) =>
            `${ctx.key}, future ${ctx.p}, ${which} fired in year ${t} (${what}): watched year net ${tm.netUnclamped}, L ${tm.living}, X ${tm.cuttable}; landing year ${nextTm === undefined ? 'none' : `net ${nextTm.netUnclamped}, L ${nextTm.living}, X ${nextTm.cuttable}`}; m opened ${mOpen}, after the hold ${mHeld}, after any raise ${base}, the landing year opened with ${m}, without this event ${without}`
          if (watchedCovered) {
            s1.watched[which]++
            s1WatchedAny = true
            if (s1.examples.length < 6) s1.examples.push(ex('watched year covered'))
          }
          if (nextTm !== undefined) {
            s1.landed[which]++
            const loose = covered(nextTm, m)
            if (loose) s1.loose[which]++
            if (loose && covered(nextTm, without)) {
              s1.strict[which]++
              s1StrictAny = true
              if (s1.examples.length < 6) s1.examples.push(ex('landing year covered with and without it'))
            }
          }
        }
      }
      // The withheld cuts and skips, by the replay's reason; the landing half alone (the watched year not covered).
      const halfKey: HalfKey = half === 'none' ? 'other' : half
      if (acc.withheld !== undefined) {
        if (cutDue && !takeCut) acc.withheld.cut[halfKey]++
        if (skipDue && !takeSkip) acc.withheld.skip[halfKey]++
      }
      if (cutDue && !takeCut) {
        rrWithheld = true
        if (!watchedCovered && acc.landingAloneCutByYear !== undefined) {
          acc.landingAloneCutByYear[t]!++
          if (half === 'none') acc.landingAloneCutWithSkip = (acc.landingAloneCutWithSkip ?? 0) + 1
          if (half === 'landing' && acc.landingProperCutByYear !== undefined) acc.landingProperCutByYear[t]!++
          if (half === 'none' && acc.bothDueCutByYear !== undefined) acc.bothDueCutByYear[t]!++
        }
      }
      if (cutDue && skipDue && acc.bothDue !== undefined) {
        const smallerIsSkip = skipFactor > cutFactor
        if (smallerIsSkip) acc.bothDueSmallerIsSkip = (acc.bothDueSmallerIsSkip ?? 0) + 1
        const smallerTaken = smallerIsSkip ? takeSkip : takeCut
        const largerTaken = smallerIsSkip ? takeCut : takeSkip
        const o: BothKey =
          half === 'watched' ? 'heldWatched' : half === 'landing' ? 'heldLanding' : half === 'both' ? 'heldBoth' : takeCut && takeSkip ? 'both' : smallerTaken ? 'smallerAlone' : largerTaken ? 'largerAlone' : 'neither'
        acc.bothDue[o]++
      }
      if (raisePred && skipDue && acc.raiseSkip !== undefined) {
        const o: RaiseSkipKey = half === 'watched' ? 'heldWatched' : half === 'landing' ? 'heldLanding' : half === 'both' ? 'heldBoth' : takeSkip ? 'taken' : 'neither'
        acc.raiseSkip[o]++
      }
      // Q1's line 5: a raise (the row's) whose landing year is still covered at the raised multiplier, from at or over 1.
      if (raise && mHeld >= 1 - M_TOL && landingCovered(base) && acc.coveredRaiseByYear !== undefined) {
        acc.coveredRaiseByYear[t]!++
        acc.examples45 ??= []
        if (nextTm !== undefined && acc.examples45.filter((x) => x.startsWith('line 5')).length < 3) {
          acc.examples45.push(`line 5: ${ctx.key}, future ${ctx.p}, raise fired in year ${t}: watched net ${tm.netUnclamped}, L ${tm.living}; landing year net ${nextTm.netUnclamped}, L ${nextTm.living}, X ${nextTm.cuttable}; m after the hold ${mHeld}, raised ${base}, the landing year opened with ${m}; landing net + delta at the raised m ${nextTm.netUnclamped + ruleDelta(base, nextTm)}`)
        }
      }
      // Q4: years with a landing year, by kind and the multiplier at the year's start; by the year fired, by the year
      // landed in, and the neighbours (read by the year fired). Raises the level cap held back the year before are
      // counted apart as well as in.
      if (t + 1 < ctx.horizon && acc.kinds !== undefined) {
        const sp = splitOf(mOpen)
        const noScale = sp === 'eq' && scaleOpen === 1 && levelCentre === undefined
        const identical = noScale && e !== undefined && S === ledgerRowOpeningSavings(e)
        const sps: Split[] = identical ? [sp, 'eqA', 'eqP'] : noScale ? [sp, 'eqA'] : [sp]
        const released = raise && prevHeldBack
        const add = (row: Record<Split, KT>) => {
          for (const s of sps) {
            const k = row[s]
            k.years++
            if (cut) k.cuts++
            if (raise) k.raises++
            if (released) k.released++
          }
        }
        const ksT = yearKinds(t)
        for (const k of ksT) add(acc.kinds.fired[k])
        if (sps.includes('eqA') && (cut || raise)) {
          acc.examplesEq ??= []
          for (const k of ksT) {
            if (k === 'ordinary') continue
            const tag = `${k} ${cut ? 'cut' : 'raise'}`
            if (acc.examplesEq.filter((x) => x.startsWith(tag)).length < 2) {
              acc.examplesEq.push(`${tag}: ${ctx.key}, future ${ctx.p}, year ${t} (kinds ${ksT.join(', ')}): m opened ${mOpen}; the two passes identical so far ${identical ? 'yes' : 'no'}; the rule pass's dollars ${W}, the entered pass's ${D}; opening savings ${S} (entered ${e === undefined ? 'none' : ledgerRowOpeningSavings(e)}), steady-market savings ${smid}; rate ${rate}; ${ry.test !== undefined ? `x ${ry.test.x}, level line ${ry.test.levelLine}` : `rails ${builtRails(ry) === undefined ? 'none' : `${builtRails(ry)!.lower}..${builtRails(ry)!.upper}`}`}; starting rate ${startingRate}; the year before held back by the level line ${prevHeldBack}`)
            }
          }
        }
        for (const k of yearKinds(t + 1)) add(acc.kinds.landing[k])
        const nb = new Set<KindKey>([...(t - 1 >= sy ? yearKinds(t - 1) : []), ...yearKinds(t + 1)])
        for (const k of nb) if (k !== 'ordinary' && !ksT.includes(k)) add(acc.kinds.neighbour[k])
        // Q4 like for like: the same filing over only the years open to the event. A cut is let through by R5n's gate
        // exactly as the settle above takes one that is due (the two covered halves, then the both-due choice).
        let cutPasses = true
        if (ARM !== 'letter') {
          if (watchedCovered || landingCovered(base)) cutPasses = false
          else if (skipDue) {
            const cutIsSmaller = cutFactor >= skipFactor
            if (landingCovered(base * Math.max(cutFactor, skipFactor))) cutPasses = cutIsSmaller
            else if (landingCovered(base * Math.min(cutFactor, skipFactor))) cutPasses = !cutIsSmaller
          }
        }
        const cutOpen = railsRead && !anchorYear && age < settings.cutBeforeAge && cutPasses
        const raiseOpen = railsRead && !anchorYear && age < settings.raiseBeforeAge
        if (cutDue && cutPasses !== takeCut) throw new Error(`${ctx.key}, future ${ctx.p}, year ${t}: the like-for-like gate reads ${cutPasses} where the settle took ${takeCut}`)
        if ((cut && !cutOpen) || (raise && !raiseOpen)) throw new Error(`${ctx.key}, future ${ctx.p}, year ${t}: an event fired in a year the like-for-like count calls closed to it (cut ${cut}/${cutOpen}, raise ${raise}/${raiseOpen})`)
        if (acc.likeKinds !== undefined) {
          for (const [open, lk] of [[cutOpen, acc.likeKinds.cut], [raiseOpen, acc.likeKinds.raise]] as const) {
            if (!open) continue
            for (const k of ksT) add(lk.own[k])
            for (const k of nb) if (k !== 'ordinary' && !ksT.includes(k)) add(lk.neighbour[k])
          }
        }
      }
      // Remedy 4 (R4-a to R4-c), the last step of the settle: m returns to 1 as the year's result, a raise fired this
      // year undone or trimmed to 1. Its test is the gate's watched half (after the hold) and the steady-market savings
      // the year opened with, before a first-death restart resets them; `mHeld < 1` exactly, as the plant reads it.
      let restoredNow = false
      let restoreMovedNow = false
      if (REM4 && watchedCovered && mHeld < 1 && S >= smidOpen) {
        restoredNow = true
        restoredAny = true
        if (acc.restoreByYear !== undefined) acc.restoreByYear[t]!++
        if (raise) acc.restoreWithRaise = (acc.restoreWithRaise ?? 0) + 1
        m = 1
      }
      // The restore as the third rails' council re-registered it (`--arm=rem4b`): never in the first-death year; the
      // savings at or above the steady-market savings the year opened with times the larger of 1 and one over the
      // centre's scale in force; and m = max(m after the rails, 1), so a raise is never trimmed.
      if (cut && restoredLast !== 0) {
        acc.cutAfterRestore = (acc.cutAfterRestore ?? 0) + 1
        if (restoredLast === 2) acc.cutAfterRestoreAtScale = (acc.cutAfterRestoreAtScale ?? 0) + 1
      }
      restoredLast = 0
      if (REM4B && t !== d && watchedCovered && mHeld < 1 && S >= smidOpen * Math.max(1, 1 / centreScale)) {
        restoredNow = true
        restoredAny = true
        if (acc.restoreByYear !== undefined) acc.restoreByYear[t]!++
        if (raise) acc.restoreWithRaise = (acc.restoreWithRaise ?? 0) + 1
        if (m < 1) {
          m = 1
          acc.restoreMoved = (acc.restoreMoved ?? 0) + 1
          restoreMovedNow = true
        }
        restoredLast = 1
        if (centreScale !== 1) {
          restoredLast = 2
          restoredAtScaleAny = true
          acc.restoreAtScale = (acc.restoreAtScale ?? 0) + 1
        }
      }
      if (stuckThisYear && !restoredNow && t === d) acc.stuckInDeathYear = (acc.stuckInDeathYear ?? 0) + 1
      if (stuckThisYear && !restoredNow) acc.stuckNotRestored = (acc.stuckNotRestored ?? 0) + 1
      if (raiseHeldWhole) {
        raiseHeldAny = true
        if (acc.raiseHeldWholeByYear !== undefined) acc.raiseHeldWholeByYear[t]!++
      }
      if (raiseTrimmed) acc.raiseTrimmed = (acc.raiseTrimmed ?? 0) + 1
      if (WALK_SINK !== undefined) WALK_SINK.push({ t, cut, raise, restored: restoredNow, moved: restoreMovedNow, atScale: restoredNow && centreScale !== 1, survivorYear: d !== undefined && t >= d })
      mCarried = m
      if (cleanRatio !== undefined) prevClean = { ratio: cleanRatio, ev, t }
      if (EV_SINK !== undefined) {
        const tst = ry.test
        // The kind-in-force bits (H1p's denominators): a benefit paid this year; a required withdrawal this year or
        // before; a living person who was under 65 at the start and is 65 or over now. And the multiplier under the plan.
        const inForce =
          ((r.socialSecurity ?? 0) > 0 ? EV_BIT.ssInForce : 0) |
          (firstRmdT >= 0 && t >= firstRmdT ? EV_BIT.rmdInForce : 0) |
          (params.people.some((pp, i) => pp.currentAge < 65 && pp.currentAge + t >= 65 && t < (ctx.deaths[i] ?? 0)) ? EV_BIT.medicareInForce : 0) |
          (mOpen < 1 - M_TOL ? EV_BIT.underPlan : 0)
        EV_SINK.push(ev | inForce | (tst === undefined ? 0 : EV_BIT.tested | (tst.x < tst.raiseLine ? EV_BIT.underRaiseLine : 0) | (ry.watchedRate < tst.levelLine ? EV_BIT.underLevelLine : 0) | (tst.x > tst.cutLine ? EV_BIT.overCutLine : 0)))
      }
    }
    prevW = W
    prevD = D
    smid = (smid - D) * ctx.steadyGrowth + C
  }
  if (g12 !== undefined) {
    const split = rows.map(g1SplitRow)
    g12.money.push(g1Digest([split.map((x) => x.money), mSeq]))
    g12.record.push(g1Digest(split.map((x) => x.record)))
    if (gaveBackAny) g12.gaveBackFutures++
  }
  if (fin !== undefined && underFloorAny) fin.underFloorFutures++
  acc.cutEvents += cutEvents
  acc.raiseEvents += raiseEvents
  if (cutEvents > 0) acc.futuresWithCutEvent++
  if (raiseEvents > 0) acc.futuresWithRaiseEvent++
  if (heldAny && !heldReal) acc.futuresHeldOnlyFloat++
  if (cutIntoNotKept) acc.futuresCutIntoIncomeNotKept++
  if (lowerAny || heldReal) acc.futuresAtLimitReal++
  if (guard && ranOutAt >= 0 && cutEvents === 0) {
    if (pastCutAge) acc.runOutNoCut.pastCutAge++
    else if (railsGone) acc.runOutNoCut.railsGone++
    else if (noSteady) acc.runOutNoCut.noSteady++
    else acc.runOutNoCut.neverAbove++
    acc.runOutNoCutAges.push(facts.firstPersonAge + ranOutAt)
    const rr = acc.reread
    if (rr !== undefined) {
      rr.total++
      if (rrWithheld) rr.withheld++
      else if (rrNoRails !== 'none') rr.noRails[rrNoRails]++
      else rr.allUnder++
      if (rrMaxReading >= 0) rr.maxReadings.push(rrMaxReading)
      if (facts.ranOutAsEnteredYear !== undefined && railAgeOf(facts, facts.ranOutAsEnteredYear) < settings.cutBeforeAge) rr.enteredBeforeAge++
      if (pastCutAge) rr.crossedAfterAge++
    }
  }
  if (guard) {
    let swaps = 0
    for (const [t, k] of fired) {
      const k2 = fired.get(t + 1)
      if (k2 !== undefined && k2 !== k) swaps++
    }
    if (swaps >= 3) acc.swapFutures3 = (acc.swapFutures3 ?? 0) + 1
    if (acc.s1 !== undefined) {
      if (s1WatchedAny) acc.s1.futuresWatched++
      if (s1StrictAny) acc.s1.futuresStrict++
    }
    if (watch !== undefined) acc.watch = watch
    if (restoredAny) acc.restoreFutures = (acc.restoreFutures ?? 0) + 1
    if (restoredAtScaleAny) acc.restoreAtScaleFutures = (acc.restoreAtScaleFutures ?? 0) + 1
    if (raiseHeldAny) acc.raiseHeldFutures = (acc.raiseHeldFutures ?? 0) + 1
  } else if (acc.fcCovered !== undefined) {
    if (fcStrictAny) acc.fcCovered.futuresStrict++
    if (fcLooseAny) acc.fcCovered.futuresLoose++
  }
}

/** The many-futures figures of one rule, from `Distribution.rule` and `reduceRuleFacts`. */
function manyReading(kind: RuleKind, run: SeedRun, dist: Distribution, read: SpendingRuleRead, plainDepletion: readonly number[], rows: U4RowsReading | undefined): U4RuleReading {
  const n = read.depletionYears.length
  const facts = reduceRuleFacts(read, run.params.people.map((p) => p.currentAge), dist.depletionYears)
  const all = Array.from({ length: n }, (_, i) => i)
  const deepestOf = (idx: readonly number[]): Deepest | undefined => {
    if (idx.length === 0) return undefined
    const ratioOf = (i: number): number => {
      const r = read.lowestRatio[i] ?? RULE_NO_VALUE
      return r === RULE_NO_VALUE ? 1 : r
    }
    // The engine's ranking (the run-out population council, 2026-12-13): a future that ran out ranks below every funded
    // level, earliest run-out first; a pick that ran out has no level (undefined here, `ranOut` in the engine's facts).
    const out = (i: number): boolean => read.depletionYears[i] !== NEVER_DEPLETED
    const order = [...idx].sort((a, b) =>
      out(a) !== out(b) ? (out(a) ? -1 : 1) : out(a) ? read.depletionYears[a]! - read.depletionYears[b]! || a - b : ratioOf(a) - ratioOf(b) || a - b,
    )
    const pick = order[Math.max(0, Math.ceil(idx.length / 10) - 1)]!
    if (out(pick) || !(ratioOf(pick) < 1) || (read.lowestRatioYear[pick] ?? RULE_NO_VALUE) === RULE_NO_VALUE) return undefined
    return { ratio: ratioOf(pick), year: read.lowestRatioYear[pick]!, ruleLiving: read.lowestRuleLiving[pick]!, planLiving: read.lowestPlanLiving[pick]! }
  }
  const mine = deepestOf(all)
  const theirs = levelOf(facts.deepest)
  const deepestAgrees = mine === undefined ? theirs === undefined : theirs !== undefined && mine.ratio === theirs.ratio && mine.year === theirs.year && mine.ruleLiving === theirs.ruleLiving && mine.planLiving === theirs.planLiving
  const lasting = all.filter((i) => read.depletionYears[i] === NEVER_DEPLETED)
  const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0)
  const count = (xs: readonly number[]) => xs.filter((x) => x > 0).length
  const q = (xs: readonly number[], p: number) => quantile(sorted(xs), p)
  let lostWithRaise = 0
  let rescued = 0
  const runOuts = { all: 0, noCutEvent: 0, noChangingCut: 0, neverBelowPlan: 0 }
  for (let i = 0; i < n; i++) {
    const ruleOut = read.depletionYears[i] !== NEVER_DEPLETED
    const enteredOut = dist.depletionYears[i] !== NEVER_DEPLETED
    if (ruleOut && !enteredOut && (read.raises[i] ?? 0) > 0) lostWithRaise++
    if (!ruleOut && enteredOut) rescued++
    if (ruleOut) {
      runOuts.all++
      if ((read.cuts[i] ?? 0) + (read.cutsStoppedWhole[i] ?? 0) === 0) runOuts.noCutEvent++
      if ((read.cuts[i] ?? 0) === 0) runOuts.noChangingCut++
      const low = read.lowestRatio[i] ?? RULE_NO_VALUE
      if (low === RULE_NO_VALUE || low >= 1 - 1e-9) runOuts.neverBelowPlan++
    }
  }
  const outside = read.cuts.map((c, i) => c - (read.cutsAfterDeath[i] ?? 0))
  const lowerYears = read.yearsAtLowerBound.map((y, i) => Math.max(y, read.yearsAtEssentials[i] ?? 0))
  return {
    kind,
    futures: n,
    enteredSurvival: dist.survivalFraction,
    ruleSurvival: read.survivalFraction,
    enteredIdentical: dist.depletionYears.length === plainDepletion.length && dist.depletionYears.every((y, i) => y === plainDepletion[i]),
    facts,
    deepestAgrees,
    lostWithRaise,
    rescued,
    many: {
      futuresWithCut: count(read.cuts),
      cutsTotal: sum(read.cuts),
      futuresStoppedWhole: count(read.cutsStoppedWhole),
      stoppedWholeTotal: sum(read.cutsStoppedWhole),
      cutsMedian: q(read.cuts, 0.5),
      cutsP90: q(read.cuts, 0.9),
      futuresWithRaise: count(read.raises),
      raisesTotal: sum(read.raises),
      raisesMedian: q(read.raises, 0.5),
      raisesP90: q(read.raises, 0.9),
      futuresWithSkip: count(read.skips),
      skipsTotal: sum(read.skips),
      skipsMedian: q(read.skips, 0.5),
      skipsP90: q(read.skips, 0.9),
      futuresAtLower: count(read.yearsAtLowerBound),
      yearsAtLower: sum(read.yearsAtLowerBound),
      futuresAtUpper: count(read.yearsAtUpperBound),
      yearsAtUpper: sum(read.yearsAtUpperBound),
      futuresAbovePlan: count(read.yearsAbovePlan),
      futuresAtEssentials: count(read.yearsAtEssentials),
      cutsOutsideWindowMedian: q(outside, 0.5),
      lowerYearsMedian: q(lowerYears, 0.5),
    },
    medianRatioByYear: read.medianRatioByYear,
    livingCountByYear: read.livingCountByYear,
    survivorMedianRatioByYear: read.survivorMedianRatioByYear,
    survivorCountByYear: read.survivorCountByYear,
    lastingFutures: lasting.length,
    deepestLasting: deepestOf(lasting),
    runOuts,
    rows,
    ...(read.style === 'guardrails'
      ? { depletion: [...read.depletionYears], cutsAny: read.cuts.map((c, i) => c + (read.cutsStoppedWhole[i] ?? 0)) }
      : {}),
  }
}

/** The steady future on one rule's track: anything that fires here is an engine defect, not a table row. */
function steadyLane(run: SeedRun, kind: RuleKind, steadyGrowth: number): SteadyLane {
  const { params } = run
  const future = steadyFuture(params)
  const what = `${run.key}, ${kind}, the steady future`
  const E = new Map(enteredRowsOf(params, future, what).map((r) => [r.t, r]))
  const { rows } = ruleRowsOf(ruleOn(run, kind), future, what)
  const { deaths, horizon } = deathsOf(params, future)
  const { offsets } = personOffsetsFor(params.people)
  const enteredOut = [...E.values()].find((r) => r.ranOut)
  const facts = ruleFutureFacts(params.people, offsets, deaths, horizon, enteredOut === undefined ? NEVER_DEPLETED : enteredOut.t)
  let cuts = 0
  let raises = 0
  let skips = 0
  let moved = 0
  let held = 0
  let atLower = 0
  let atUpper = 0
  let noRails = 0
  let cutWithheld = 0
  let skipWithheld = 0
  let resetYear: number | null = null
  for (const r of rows) {
    const ry = r.ruleYear
    if (ry === undefined) continue
    if (has(ry.events, RULE_EVENT.cutWithheld)) cutWithheld++
    if (has(ry.events, RULE_EVENT.skipWithheld)) skipWithheld++
    if (has(ry.events, RULE_EVENT.cut)) cuts++
    if (has(ry.events, RULE_EVENT.raise)) raises++
    if (has(ry.events, RULE_EVENT.skip)) skips++
    if (has(ry.events, RULE_EVENT.heldAtEssentials)) held++
    if (has(ry.events, RULE_EVENT.atLowerBound)) atLower++
    if (has(ry.events, RULE_EVENT.atUpperBound)) atUpper++
    if (has(ry.events, RULE_EVENT.noRails)) noRails++
    if (has(ry.events, RULE_EVENT.reset)) resetYear = r.t
    if (ry.livingTaken !== undefined && ry.livingEntered !== undefined && Math.abs(ry.livingTaken - ry.livingEntered) > 0.01) moved++
  }
  // F8: the steady-market savings, rebuilt from the ENTERED rows as the engine steps them, against the rule pass's own
  // opening savings, from the start year to the first death.
  const R = new Map(rows.map((r) => [r.t, r]))
  let smidGap = 0
  let smidYears = 0
  const sy = facts.startYear
  const r0 = R.get(sy)
  if (r0 !== undefined) {
    let smid = ledgerRowOpeningSavings(r0)
    const end = facts.firstDeathYear ?? horizon
    for (let t = sy; t < end; t++) {
      const r = R.get(t)
      const e = E.get(t)
      if (r === undefined || e === undefined) break
      if (t > sy) {
        const x = rowLeaving(e)
        if (x !== 0) smid -= x
      }
      const S = ledgerRowOpeningSavings(r)
      smidYears++
      smidGap = Math.max(smidGap, S > 0 ? Math.abs(smid - S) / S : Math.abs(smid))
      if (r.ranOut || !(S > 0)) break
      smid = (smid - ledgerRowWatchedDollars(e)) * steadyGrowth + rowCredits(e)
    }
  }
  return {
    enteredLasts: enteredOut === undefined,
    ruleLasts: !rows.some((r) => r.ranOut),
    rows: rows.length,
    cuts,
    raises,
    skips,
    moved,
    held,
    atLower,
    atUpper,
    noRails,
    cutWithheld,
    skipWithheld,
    resetYear,
    smidGap,
    smidYears,
  }
}

function measureU4Seed(run: SeedRun, kinds: readonly RuleKind[], limit: number | undefined, commit: string): U4SeedReading {
  const t0 = Date.now()
  const { params, seed } = run
  if (params.overlay?.taxEnabled !== true) throw new Error(`${run.key}: the run carries no tax overlay, so it has no year rows`)
  const plain = resolvedRun(simulate(params, seed), `${run.key}: the seed's own run`)
  const facts12 = factsOf(params)
  const { offsets, higherClaimOffset } = personOffsetsFor(params.people)
  const steadyGrowth = oneSteadyGrowth(params)
  // The re-run's year terms come from `cashTermsForYear` on the rule's params (every rule here carries the same two
  // figures, so the terms are the same under each); the skip's trigger is the engine's own (`ruleRunFor`).
  if (params.stockShocks !== undefined) throw new Error(`${run.key}: a run with market drops; the skip's replay reads the year's return without them`)
  const termsParams = ruleOn(run, kinds[0] ?? 'G')
  const zeroNominalReal = shockYearStockReturn(params.market.inflation.mean, params.inflationShift)
  const workingYearCost = params.overlay.accumulation?.workingYearCostReal
  const lastAge: number[] = []
  const draws = buildDraws(seed, params.paths, params.maxHorizonYears, params.people.length)
  const startCal = params.overlay.startCalendarYear
  const priceShift = priceShiftOfRun(params)
  const priceRates = Array.from({ length: params.maxHorizonYears }, (_, t) => framePriceStep(startCal, startCal + t, priceShift) - 1)

  const many: Partial<Record<RuleKind, { readonly dist: Distribution; readonly read: SpendingRuleRead }>> = {}
  for (const kind of kinds) {
    const dist = resolvedRun(simulate(ruleOn(run, kind), seed), `${run.key}, ${kind}: the many-futures run`)
    many[kind] = { dist, read: ruleRead(dist, `${run.key}, ${kind}`) }
  }
  const n = limit === undefined ? params.paths : Math.min(limit, params.paths)
  const accs: Partial<Record<RuleKind, U4RowsReading>> = {}
  const fcRatios: number[][] = Array.from({ length: FC_SINCE_YEARS }, (): number[] => [])
  for (const kind of kinds) accs[kind] = newRowsReading(params.maxHorizonYears, n < params.paths)
  const driftVals: number[][] = DRIFT_AGES.map((): number[] => [])
  const TILT_KS = [10, 20, 30] as const
  const tiltAcc = TILT_KS.map((k) => ({ k, funded: 0, above: 0, living: 0, fundedPositive: 0, abovePositive: 0 }))

  for (let p = 0; p < n; p++) {
    const future: NamedFuture = { stockZ: draws.stockZ[p]!, bondZ: draws.bondZ[p]!, longevityU: draws.longevityU[p]! }
    const rowsE: LedgerYearRow[] = []
    const f12 = readFuture(facts12, future, false, rowsE)
    DRIFT_AGES.forEach((_, i) => {
      const dr = f12.drift[i]!
      if (dr.inPop) driftVals[i]!.push(dr.frozen)
    })
    const E = new Map(rowsE.map((r) => [r.t, r]))
    const { deaths, horizon } = deathsOf(params, future)
    const facts = ruleFutureFacts(params.people, offsets, deaths, horizon, plain.depletionYears[p]!)
    if (f12.shape.start !== null && f12.shape.start !== facts.startYear) throw new Error(`${run.key}: future ${p}'s start year disagrees (${f12.shape.start} against the engine's ${facts.startYear})`)

    // The tilt, with the rule off: the entered savings against the steady-market savings replayed on the entered rows.
    const sy = facts.startYear
    const e0 = E.get(sy)
    if (e0 !== undefined && !e0.ranOut) {
      let smid = ledgerRowOpeningSavings(e0)
      for (let t = sy; ; t++) {
        const e = E.get(t)
        if (e === undefined) break
        if (t > sy) {
          const x = rowLeaving(e)
          if (x !== 0) smid -= x
        }
        const S = ledgerRowOpeningSavings(e)
        const slot = tiltAcc.find((a) => a.k === t - sy)
        if (slot !== undefined && !e.ranOut) {
          slot.funded++
          if (S > smid) slot.above++
          if (smid > 0) {
            slot.fundedPositive++
            if (S > smid) slot.abovePositive++
          }
        }
        if (e.ranOut || !(S > 0)) break
        smid = (smid - ledgerRowWatchedDollars(e)) * steadyGrowth + rowCredits(e)
      }
    }
    for (const a of tiltAcc) if (sy + a.k < horizon) a.living++

    lastAge.push(params.people[0]!.currentAge + horizon - 1)
    const schedule = workingYearCost !== undefined ? earningsTestSchedule({ people: params.people, offsets, deathOffsets: deaths, higherClaimOffset, horizonYears: horizon, priceShift: priceShiftOfRun(params), startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(params) }) : undefined
    const termsArr: (SpendingRuleYearTerms | undefined)[] = []
    const cashArr: YearCashTerms[] = []
    for (let t = 0; t < horizon; t++) {
      const c = cashTermsForYear(t, termsParams, offsets, deaths, higherClaimOffset, schedule)
      termsArr.push(c.spendingRuleTerms)
      cashArr.push({ spendingReal: c.spendingReal, ss: c.ss, nonPortfolio: c.nonPortfolioIncomeReal })
    }
    const ctx: FutureCtx = {
      facts, deaths, entered: E, params, offsets, steadyGrowth, priceRates,
      key: run.key, p, horizon, terms: termsArr, cash: cashArr, ret: returnsOf(params, future, horizon), zeroNominalReal,
    }
    for (const kind of kinds) {
      const acc = accs[kind]!
      const m = many[kind]!
      const { rows, read: one } = ruleRowsOf(ruleOn(run, kind), future, `${run.key}, ${kind}, future ${p}`)
      acc.futuresRead++
      if (one.depletionYears[0] === m.read.depletionYears[p]) acc.depletionAgree++
      if (TALLY_KEYS.every((key) => Object.is(one[key][0], m.read[key][p]))) acc.tallyAgree++
      const h1Events: H1Event[] | undefined = H1_ON && RC_SETTINGS[kind].style === 'guardrails' ? [] : undefined
      const walkYears: WalkYear[] | undefined = (H2_ON || H3_ON) && RC_SETTINGS[kind].style === 'guardrails' ? [] : undefined
      H1_SINK = h1Events
      WALK_SINK = walkYears
      const evCodes: number[] | undefined = EV_ON && RC_SETTINGS[kind].style === 'guardrails' ? [] : undefined
      EV_SINK = evCodes
      try {
        walkRuleFuture(acc, kind, ctx, rows, fcRatios)
      } finally {
        H1_SINK = undefined
        WALK_SINK = undefined
        EV_SINK = undefined
      }
      if (evCodes !== undefined) {
        const dep = m.read.depletionYears[p]
        ;((EV_OUT[run.key] ??= {})[kind] ??= []).push([facts.startYear, facts.firstDeathYear ?? -1, facts.firstPersonAge, facts.survivorAge ?? -1, dep === NEVER_DEPLETED || dep === undefined ? -1 : dep, ...evCodes])
      }
      if (walkYears !== undefined && H2_ON) {
        const out = ((H2_OUT[run.key] ??= {})[kind] ??= { events: [], pop: new Array<number>(params.maxHorizonYears).fill(0) })
        for (const y of walkYears) {
          if (!y.survivorYear) continue
          out.pop[y.t]!++
          const bits = (y.cut ? 1 : 0) | (y.raise ? 2 : 0) | (y.restored ? 4 : 0)
          if (bits !== 0) out.events.push([p, y.t, bits])
        }
      }
      if (walkYears !== undefined && H3_ON) {
        const newH3 = (): H3Tally => ({ restores: 0, withCut: 0, moved: 0, movedWithCut: 0, atScale: 0, atScaleWithCut: 0, laterRestore: 0, raiseFirst: 0, replays: 0, proofBad: 0, examples: [] })
        acc.h3 ??= newH3()
        acc.h3s ??= newH3()
        h3Future(acc.h3, acc.h3s, walkYears, run, kind, future, rows, ctx)
      }
      if (h1Events !== undefined) {
        acc.h1 ??= { ss: newH1Tally(params.maxHorizonYears), medicare: newH1Tally(params.maxHorizonYears), rmd: newH1Tally(params.maxHorizonYears) }
        h1Future(acc.h1, h1Events, ruleOn(run, kind), future, rows, E, `${run.key}, ${kind}, future ${p}`)
      }
      // The rows' own events against the engine's tallies for this future.
      let raises = 0
      let skips = 0
      let landed = 0
      const byT = new Map(rows.map((r) => [r.t, r]))
      for (const r of rows) {
        const ev = r.ruleYear?.events ?? 0
        if (has(ev, RULE_EVENT.raise)) raises++
        if (has(ev, RULE_EVENT.skip)) skips++
        if (has(ev, RULE_EVENT.cut) && byT.has(r.t + 1)) landed++
      }
      if (raises === one.raises[0] && skips === one.skips[0] && landed === (one.cuts[0] ?? 0) + (one.cutsStoppedWhole[0] ?? 0)) acc.rowsTallyAgree++
    }
    if ((p + 1) % 2000 === 0) console.error(`  ${run.key}: ${p + 1} of ${n} futures read (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
  }
  if (kinds.includes('FC')) {
    accs.FC!.fcBySince = fcRatios.map((xs, k) => ({ k, median: xs.length === 0 ? Number.NaN : quantile(sorted(xs), 0.5), futures: xs.length }))
  }

  // G1's two many-futures readings (`--g1`, Guardrails): the run on the tax loop, and the same run on the spine loop
  // (the tax overlay taken off the params), each split into the money and the record's fields.
  if (G1_ON) {
    for (const kind of kinds) {
      const g12 = accs[kind]?.g12
      if (g12 === undefined) continue
      const tax = g1SplitRun(many[kind]!.dist, many[kind]!.read)
      g12.manyMoney = tax.money
      g12.manyRecord = tax.record
      try {
        const { overlay: _overlay, ...bare } = ruleOn(run, kind)
        const out = simulate(bare, seed)
        if (out.indeterminate || out.infeasible) g12.spineRefused = out.reason
        else if (out.distribution.rule === undefined || 'unread' in out.distribution.rule) g12.spineRefused = 'the rule’s reading is unread on the spine'
        else {
          const spine = g1SplitRun(out.distribution, out.distribution.rule)
          g12.spineMoney = spine.money
          g12.spineRecord = spine.record
        }
      } catch (e) {
        g12.spineRefused = e instanceof Error ? e.message : String(e)
      }
    }
  }

  const steady: Partial<Record<RuleKind, SteadyLane>> = {}
  for (const kind of kinds) steady[kind] = steadyLane(run, kind, steadyGrowth)
  const blend = blendMiddleGrowth(params)
  const rules: Partial<Record<RuleKind, U4RuleReading>> = {}
  for (const kind of kinds) rules[kind] = manyReading(kind, run, many[kind]!.dist, many[kind]!.read, plain.depletionYears, accs[kind])
  const steadyEntered = enteredRowsOf(params, steadyFuture(params), `${run.key}: the steady future, as entered`)
  return {
    key: run.key,
    route: run.route,
    shape: shapeOf(params),
    futures: params.paths,
    age0: params.people[0]!.currentAge,
    figures:
      params.budget === undefined
        ? `hold figure ${n0(HOLD_SHARE * params.annualSpendingReal)} (60% of ${n0(params.annualSpendingReal)})${params.survivorOopMedicalReal !== undefined ? `; medical ${n0(params.survivorOopMedicalReal)}` : ''}`
        : `held medical ${run.draft.health.oopMedicalAnnual === undefined ? 'none' : n0(run.draft.health.oopMedicalAnnual)}`,
    cuttableShare: cuttableShareOf(run),
    enteredSurvival: plain.survivalFraction,
    steadyLasts: !steadyEntered.some((r) => r.ranOut),
    steady,
    tilt: {
      stockWeight: params.stockWeight,
      steady: steadyGrowth,
      blend: blend.blend,
      blendDraws: blendGrowthFromDraws(params, draws),
      meanGap: blend.meanGap,
      above: tiltAcc,
    },
    u12Drift: DRIFT_AGES.map((age, i) => ({ age, pop: driftVals[i]!.length, frozenMiddle: driftVals[i]!.length === 0 ? Number.NaN : quantile(sorted(driftVals[i]!), 0.5) })),
    rules,
    seconds: (Date.now() - t0) / 1000,
    commit,
    arm: ARM,
    people: params.people.length,
    lastAge,
  }
}

// ---------------------------------------------------------------------------------------------
// U4: printing
// ---------------------------------------------------------------------------------------------

const dash = '—'
const r4 = (x: number) => (Number.isFinite(x) ? x.toFixed(4) : dash)
const ratioCell = (x: number, count: number) => (count === 0 || x === RULE_NO_VALUE || !Number.isFinite(x) ? dash : `${pct(x)} (${n0(count)})`)
const sci = (x: number) => (x === 0 ? '0' : x.toExponential(1))
const kindsOf = (r: U4SeedReading) => RULE_KINDS.filter((k) => r.rules[k] !== undefined)
const sn = (r: U4SeedReading) => `\`${r.key}\``

function printU4(readings: readonly U4SeedReading[]): void {
  const commits = [...new Set(readings.map((r) => r.commit))].join(', ')
  console.log(`# U4: the rule's own measurement (engine at ${commits}; the script uncommitted when run)\n`)

  console.log('## U4.1 The seeds, the rule’s two figures, and the method’s proof\n')
  console.log(
    'Each rule is RightCapital’s defaults on the seed’s own params. "Futures read" counts futures run one at a time on the rule’s ledger track. Every proof column should read all of its futures, or a gap at float noise; anything else means the rebuild is not the engine’s and its tables are not used.\n',
  )
  table(
    ['Seed', 'Rule', 'Futures', 'The rule’s two figures', 'Share of living spending a cut may take (first year, both living)', 'Entered pass unchanged with the rule on', 'Futures read', 'Run-out year = the many-futures run’s', 'Thirteen tallies = the many-futures run’s', 'Events on the rows = the engine’s tallies', 'Rails rebuilt: rows, largest gap, disagreements', 'Multiplier replayed: rows, largest gap', 'Deepest year = reduceRuleFacts’'],
    readings.flatMap((r) =>
      kindsOf(r).map((k) => {
        const u = r.rules[k]!
        const w = u.rows
        return [
          sn(r), KIND_LABEL[k], n0(u.futures), r.figures, r.cuttableShare === undefined ? dash : pct(r.cuttableShare), u.enteredIdentical ? 'yes' : '**NO**',
          w === undefined ? 'none' : `${n0(w.futuresRead)}${w.limited ? ' (LIMITED)' : ''}`,
          w === undefined ? dash : `${n0(w.depletionAgree)} of ${n0(w.futuresRead)}`,
          w === undefined ? dash : `${n0(w.tallyAgree)} of ${n0(w.futuresRead)}`,
          w === undefined ? dash : `${n0(w.rowsTallyAgree)} of ${n0(w.futuresRead)}`,
          w === undefined || k === 'FC' ? dash : `${n0(w.railsChecked)}, ${sci(w.railsMaxGap)}, ${n0(w.railsMismatch)}`,
          w === undefined ? dash : `${n0(w.mChecked)}, ${sci(w.mMaxGap)}`,
          u.deepestAgrees ? 'yes' : '**NO**',
        ]
      }),
    ),
  )

  console.log('## U4.2 Each seed’s entered count beside the rule’s (R14)\n')
  console.log(
    'The count is the share of futures that last, and the "of 10" the app would print from it (`quantizeSurvival`, then `xOfTenClamp`). A lost future runs out under the rule and lasts as entered; a rescued one is the other way round. "Took a raise" counts the lost futures with at least one Guardrails raise; "above the plan" those with any year of living spending above the plan (R14’s own test).\n',
  )
  table(
    ['Seed', 'Futures', 'Entered: lasting (of 10)', ...RULE_KINDS.map((k) => `${KIND_LABEL[k]}: lasting (of 10)`), ...RULE_KINDS.map((k) => `${KIND_LABEL[k]}: lost (took a raise; above the plan) / rescued`)],
    readings.map((r) => [
      sn(r), n0(r.futures), `${pct(r.enteredSurvival, 2)} (${ofTen(r.enteredSurvival)})`,
      ...RULE_KINDS.map((k) => {
        const u = r.rules[k]
        if (u === undefined) return dash
        const lower = u.ruleSurvival < u.enteredSurvival
        return `${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)})${lower ? ' **lower**' : ''}`
      }),
      ...RULE_KINDS.map((k) => {
        const u = r.rules[k]
        return u === undefined ? dash : `${n0(u.facts.lostFutures)} (${n0(u.lostWithRaise)}; ${n0(u.facts.lostFuturesAbovePlan)}) / ${n0(u.rescued)}`
      }),
    ]),
  )

  console.log('## U4.3 How often a cut and a raise fire (Guardrails)\n')
  console.log(
    'From `Distribution.rule`’s per-future tallies and, for "every event", the rule-track rows’ own flags. A cut counts in the tallies in the year it lands and only if it changed that year’s spending; a cut the essentials stopped whole is counted apart; a cut fired in a future’s last year has no year to land in and is in the events column only. "Stopped at the essentials" reads each cut’s own landing year (whole or in part), never the years-held count, which float rounding inflates under Guardrails. Fact 2 is `reduceRuleFacts`’ count of futures cut at least once outside the three years after the first death.\n',
  )
  const gRows: string[][] = []
  for (const r of readings) {
    for (const k of ['G', 'G0'] as const) {
      const u = r.rules[k]
      if (u === undefined) continue
      const m = u.many
      const w = u.rows
      gRows.push([
        sn(r), KIND_LABEL[k], share(m.futuresWithCut, u.futures), w === undefined ? dash : `${n0(w.cutEvents)} in ${share(w.futuresWithCutEvent, w.futuresRead)} futures`, w === undefined ? dash : `${n0(w.heldYears)}; ${share(w.heldFloatYears, w.heldYears)}`, `${m.cutsMedian} (${m.cutsP90})`,
        w === undefined ? dash : `${n0(w.cutsLandedHeld)} of ${n0(w.cutsLanded)} landed`, `${n0(m.stoppedWholeTotal)} in ${share(m.futuresStoppedWhole, u.futures)}`,
        share(m.futuresWithRaise, u.futures), w === undefined ? dash : n0(w.raiseEvents), `${m.raisesMedian} (${m.raisesP90})`,
        share(m.futuresWithSkip, u.futures), `${m.skipsMedian} (${m.skipsP90})`, `${share(u.facts.cutFutures, u.futures)}; the middle future ${m.cutsOutsideWindowMedian}`,
      ])
    }
  }
  table(
    ['Seed', 'Rule', 'Futures with a cut that changed spending', 'Cut events, every one (in futures)', 'Years flagged held at the essentials (future-years); of them, holds the float decides', 'Cuts that changed spending per future: middle (1 in 10 most)', 'Cuts stopped at the essentials (events)', 'Cuts the essentials stopped whole (in futures)', 'Futures with a raise', 'Raise events', 'Raises per future: middle (1 in 10 most)', 'Futures with a skip', 'Skips per future: middle (1 in 10 most)', 'Fact 2: futures cut outside the after-death window; cuts in the middle future'],
    gRows,
  )
  console.log('### Guardrails: cuts that cannot lower the draw, and the restart’s scale\n')
  console.log(
    'The fourth column counts cuts that land in a year whose income covers the rule’s spending after the cut (the rule pass keeps less income than it receives). Where income covered the spending before the cut too, the cut lowers living spending without lowering the year’s draw, so it cannot bring the rate back. Some of the counted years had spending above income before the cut, so that cut did lower the draw: 487 such cuts on `surpluswidestrelief`, 208 on `healthss` and 272 on `surplus` (the verifier’s count, Guardrails with the skip on; §13). And at the first death the rule starts again with the centre scaled by the rule’s dollars over the entered dollars that year (R5f); a scale far under 1 lowers the rails by that much for the rest of the future.\n',
  )
  table(
    ['Seed', 'Rule', 'Cuts that landed (events)', 'Of them, into a year whose income covered the rule’s spending', 'Futures with such a cut', 'First-death restarts (futures)', 'Of them, a scale under one half', 'Under one tenth'],
    readings.flatMap((r) =>
      (['G', 'G0'] as const).filter((k) => r.rules[k]?.rows !== undefined).map((k) => {
        const w = r.rules[k]!.rows!
        return [sn(r), KIND_LABEL[k], n0(w.cutsLanded), share(w.cutsIntoIncomeNotKept, w.cutsLanded), share(w.futuresCutIntoIncomeNotKept, w.futuresRead), n0(w.resets), share(w.resetsScaleUnderHalf, w.resets), share(w.resetsScaleUnderTenth, w.resets)]
      }),
    ),
  )
  console.log('### Floor and Ceiling’s limits\n')
  table(
    ['Seed', 'Futures at the lower bound in some year', 'Years at the lower bound (future-years)', 'Futures at the essentials in some year', 'Of them, held only in holds the float decides', 'Fact 2: futures at the rule’s limit (lower bound or essentials)', 'The same, without the holds the float decides', 'Limit years in the middle future', 'Futures at the upper bound in some year', 'Years at the upper bound', 'Futures with a year above the plan'],
    readings.filter((r) => r.rules.FC !== undefined).map((r) => {
      const u = r.rules.FC!
      const m = u.many
      const w = u.rows
      return [sn(r), share(m.futuresAtLower, u.futures), n0(m.yearsAtLower), share(m.futuresAtEssentials, u.futures), w === undefined ? dash : n0(w.futuresHeldOnlyFloat), share(u.facts.cutFutures, u.futures), w === undefined ? dash : share(w.futuresAtLimitReal, w.futuresRead), `${m.lowerYearsMedian}`, share(m.futuresAtUpper, u.futures), n0(m.yearsAtUpper), share(m.futuresAbovePlan, u.futures)]
    }),
  )

  console.log('## U4.4 The steady lane (any cut, raise, skip or spending move here is an engine defect)\n')
  console.log(
    'One future per seed and rule: every market score 0 and the couple’s middle lifespans. "Moved" counts years whose living spending taken sits more than a cent off entered. The last column is fixture F8’s check: the steady-market savings rebuilt from the entered rows against the rule pass’s own opening savings, every year from the start to the first death.\n',
  )
  table(
    ['Seed', 'Rule', 'As entered', 'Under the rule', 'Rows', 'Cuts', 'Raises', 'Skips', 'Moved', 'Held at the essentials', 'At the lower bound', 'At the upper bound', 'No-rails years', 'Reset (first-death) year', 'Steady-market savings = opening savings: largest gap (years)'],
    readings.flatMap((r) =>
      RULE_KINDS.filter((k) => r.steady[k] !== undefined).map((k) => {
        const s = r.steady[k]!
        return [sn(r), KIND_LABEL[k], s.enteredLasts ? 'lasts' : 'runs out', s.ruleLasts ? 'lasts' : 'runs out', n0(s.rows), n0(s.cuts), n0(s.raises), n0(s.skips), n0(s.moved), n0(s.held), n0(s.atLower), n0(s.atUpper), n0(s.noRails), s.resetYear === null ? 'none' : `year ${s.resetYear}`, `${sci(s.smidGap)} (${s.smidYears})`]
      }),
    ),
  )

  console.log('## U4.5 The tilt, by name: the steady growth against the blend’s own middle growth\n')
  console.log(
    'The steady factor is `steadyGrowthFactor`: each asset’s middle return, blended. The blend’s own middle growth is the yearly growth of the middle future of the blended portfolio, exp(E[ln g]), worked by quadrature from the run’s market figures (its check: the same quadrature’s average growth equals the blend of the two means, "mean gap"), and read again from the run’s own draws. Then, with the rule off, the share of futures whose savings sit above the steady-market savings 10, 20 and 30 years from the rule’s start, over the futures still funded then ("living" counts every future with someone living, run out or not), and again over the funded futures whose steady-market savings are still above 0 (on a plan that drains on a steady market they fall below 0, and every funded future then sits above them).\n',
  )
  table(
    ['Seed', 'Stocks', 'Steady factor', 'Blend’s middle growth (quadrature)', 'From the draws', 'Mean gap', 'Gap a year', ...[10, 20, 30].map((k) => `Year ${k}: above the steady savings, of funded (living); of funded with the steady savings above 0`)],
    readings.map((r) => [
      sn(r), pct(r.tilt.stockWeight, 0), r.tilt.steady.toFixed(6), r.tilt.blend.toFixed(6), r.tilt.blendDraws.toFixed(6), sci(r.tilt.meanGap), pct(r.tilt.blend - r.tilt.steady, 2),
      ...r.tilt.above.map((a) => `${share(a.above, a.funded)} (${n0(a.living)}); ${share(a.abovePositive, a.fundedPositive)}`),
    ]),
  )

  console.log('## U4.6 Events in plan-event years and survivor years, against an ordinary year (reopen result ii)\n')
  console.log(
    'Over every settled rule year of every future read (future-years: from the start year, opened with savings, not the year the money ran out). A year is counted in each class it belongs to. A rate is events per future-year in that class; the last columns are each class’s rate over the ordinary year’s. An event in year t moves year t + 1’s spending; it is counted in year t, the year whose rate fired it.\n',
  )
  const evRows: string[][] = []
  for (const r of readings) {
    for (const k of kindsOf(r)) {
      const w = r.rules[k]!.rows
      if (w === undefined) continue
      const ord = w.classes.ordinary
      const rate = (c: ClassTally, pick: (c: ClassTally) => number) => (c.years === 0 ? Number.NaN : pick(c) / c.years)
      for (const c of CLASSES) {
        const t = w.classes[c]
        if (t.years === 0) continue
        const cell = (pick: (c: ClassTally) => number) => {
          const x = rate(t, pick)
          const o = rate(ord, pick)
          return t.years === 0 ? dash : `${pct(x, 2)}${c === 'ordinary' || !(o > 0) ? '' : ` (${(x / o).toFixed(2)}×)`}`
        }
        evRows.push(
          k === 'FC'
            ? [sn(r), KIND_LABEL[k], CLASS_LABEL[c], n0(t.years), dash, dash, dash, cell((x) => x.below), cell((x) => x.atLower), dash]
            : [sn(r), KIND_LABEL[k], CLASS_LABEL[c], n0(t.years), cell((x) => x.cuts), cell((x) => x.raises), cell((x) => x.skips), cell((x) => x.below), dash, t.raises === 0 ? dash : share(t.released, t.raises)],
        )
      }
    }
  }
  table(['Seed', 'Rule', 'Class', 'Future-years', 'Cut rate (× ordinary)', 'Raise rate', 'Skip rate', 'Share of years below the plan', 'Share of years at the lower bound', 'Of the raises, released from the level cap'], evRows)

  console.log('## U4.7 Cuts and raises against the steady path (reopen result i)\n')
  console.log(
    'Guardrails: a cut whose year’s multiplier was at or under 1 while the year’s opening savings sat at or above the steady-market savings, and a raise with the multiplier at or over 1 while the savings sat at or below. The multiplier is the one the year’s rails were tested with (after a hold at the essentials), read as the row’s living spending taken over entered, which the replay proves in U4.1. Floor and Ceiling: a year spending under the plan while its savings sat at or above the steady-market savings, or over it while at or below. "Worst year" is the sim year with the most such futures; its share is given of all the seed’s futures and of the futures with a settled rule year then.\n',
  )
  const worst = (by: readonly number[], pop: readonly number[], futures: number): string => {
    let best = -1
    for (let t = 0; t < by.length; t++) if (best < 0 || by[t]! > by[best]!) best = t
    if (best < 0 || by[best]! === 0) return 'none'
    return `year ${best}: ${n0(by[best]!)} (${pct(by[best]! / futures, 2)} of all; ${pct(by[best]! / Math.max(1, pop[best]!), 2)} of ${n0(pop[best]!)})`
  }
  const worstShareOfYear = (by: readonly number[], pop: readonly number[]): string => {
    let best = -1
    let bestShare = 0
    for (let t = 0; t < by.length; t++) {
      const sh = pop[t]! > 0 ? by[t]! / pop[t]! : 0
      if (sh > bestShare) {
        bestShare = sh
        best = t
      }
    }
    return best < 0 ? 'none' : `year ${best}: ${pct(bestShare, 2)} (${n0(by[best]!)} of ${n0(pop[best]!)})`
  }
  table(
    ['Seed', 'Rule', 'Such cuts (events)', 'Worst year for cuts', 'Highest share of a year’s own futures (cuts)', 'Such raises (events)', 'Worst year for raises', 'Highest share of a year’s own futures (raises)'],
    readings.flatMap((r) =>
      kindsOf(r).flatMap((k) => {
        const u = r.rules[k]!
        const w = u.rows
        if (w === undefined || w.ruleYearsByYear.every((x) => x === 0)) return []
        if (k === 'FC') {
          return [[sn(r), `${KIND_LABEL[k]} (under the plan while ahead / over it while behind, future-years)`, n0(w.fcBelowAheadByYear.reduce((s, x) => s + x, 0)), worst(w.fcBelowAheadByYear, w.ruleYearsByYear, w.futuresRead), worstShareOfYear(w.fcBelowAheadByYear, w.ruleYearsByYear), n0(w.fcAboveBehindByYear.reduce((s, x) => s + x, 0)), worst(w.fcAboveBehindByYear, w.ruleYearsByYear, w.futuresRead), worstShareOfYear(w.fcAboveBehindByYear, w.ruleYearsByYear)]]
        }
        return [[sn(r), KIND_LABEL[k], n0(w.badCutEvents), worst(w.badCutByYear, w.ruleYearsByYear, w.futuresRead), worstShareOfYear(w.badCutByYear, w.ruleYearsByYear), n0(w.badRaiseEvents), worst(w.badRaiseByYear, w.ruleYearsByYear, w.futuresRead), worstShareOfYear(w.badRaiseByYear, w.ruleYearsByYear)]]
      }),
    ),
  )

  console.log('## U4.8 Run-outs that took no cut first (reopen result iv)\n')
  console.log(
    'Futures that run out under the rule, and of them those with no Guardrails cut event before running out (a cut fired the year before the money ran out lands in the run-out year and counts), those with no cut that changed spending, and, for Floor and Ceiling, those never below the plan in any year up to running out. The steady future’s outcome as entered is the filter the reopen result names.\n',
  )
  table(
    ['Seed', 'The steady future as entered', ...RULE_KINDS.map((k) => `${KIND_LABEL[k]}: run out; no cut event; no cut that changed spending; never below the plan`)],
    readings.map((r) => [
      sn(r), r.steadyLasts ? 'lasts' : 'runs out',
      ...RULE_KINDS.map((k) => {
        const u = r.rules[k]
        if (u === undefined) return dash
        const o = u.runOuts
        return k === 'FC' ? `${n0(o.all)}; ${dash}; ${dash}; ${share(o.neverBelowPlan, o.all)}` : `${n0(o.all)}; ${share(o.noCutEvent, o.all)}; ${share(o.noChangingCut, o.all)}; ${share(o.neverBelowPlan, o.all)}`
      }),
    ]),
  )
  console.log(
    'Why no cut fired, read from the rows of the run-outs with no cut event (first match wins): a year whose rate ran past the upper rail at or past the cut’s age (80); else a year with no rails because the future had run out as entered; else a year with no rails because the steady-market savings were gone; else a rate that never ran past the upper rail. The four sum to the rows’ own count of such run-outs, which should equal the tallies’ count above. Then the first person’s age in the year the money ran out: middle (youngest to oldest).\n',
  )
  table(
    ['Seed', 'Rule', 'Run-outs with no cut event (from the rows)', 'A rate past the upper rail, at or past the cut’s age', 'No rails: run out as entered', 'No rails: the steady-market savings gone', 'Never past the upper rail', 'Age at the run-out: middle (youngest to oldest)'],
    readings.flatMap((r) =>
      (['G', 'G0'] as const).filter((k) => r.rules[k]?.rows !== undefined).map((k) => {
        const w = r.rules[k]!.rows!
        const o = w.runOutNoCut
        const total = o.pastCutAge + o.railsGone + o.noSteady + o.neverAbove
        const ages = sorted(w.runOutNoCutAges)
        return [sn(r), KIND_LABEL[k], n0(total), share(o.pastCutAge, total), share(o.railsGone, total), share(o.noSteady, total), share(o.neverAbove, total), ages.length === 0 ? dash : `${quantile(ages, 0.5)} (${ages[0]} to ${ages.at(-1)})`]
      }),
    ),
  )

  console.log('## U4.9 Guardrails’ no-rails years by cause\n')
  console.log('Future-years among the settled years whose rails were tested (every settled year but a later first-death year). The cause is the rebuild’s, in the engine’s order; every no-rails flag on a row got one (U4.1’s disagreements column).\n')
  table(
    ['Seed', 'Rule', 'Years tested', ...CAUSES.map((c) => CAUSE_LABEL[c])],
    readings.flatMap((r) =>
      (['G', 'G0'] as const).filter((k) => r.rules[k]?.rows !== undefined).map((k) => {
        const w = r.rules[k]!.rows!
        return [sn(r), KIND_LABEL[k], n0(w.testedYears), ...CAUSES.map((c) => share(w.noRails[c], w.testedYears))]
      }),
    ),
  )

  console.log('## U4.10 The typical future’s spending against the plan, by the first person’s age\n')
  console.log(
    'The median, over the futures with someone living that year, of living spending under the rule over that year’s living spending as entered (`Distribution.rule`’s own per-year median; a future that has run out stays in at what the rule was asking when the money ran out). Each cell gives the futures it is over. The last columns are U12’s figure from skips alone (the middle future, frozen at the entered run-out, the skip sized by the price index, before the essentials stop it), recomputed here on the same futures.\n',
  )
  const AGES = [70, 75, 80, 85, 90, 95] as const
  table(
    ['Seed', 'Rule', ...AGES.map((a) => `Age ${a}`), 'Fact 1 (age, median, futures)', 'U12 skips alone at 80 / 85 / 90'],
    readings.flatMap((r) =>
      kindsOf(r).map((k) => {
        const u = r.rules[k]!
        const f1 = u.facts.drift
        return [
          sn(r), KIND_LABEL[k],
          ...AGES.map((a) => {
            const y = a - r.age0
            return y < 0 || y >= u.medianRatioByYear.length ? dash : ratioCell(u.medianRatioByYear[y]!, u.livingCountByYear[y] ?? 0)
          }),
          f1 === undefined ? 'none' : `${f1.age}, ${pct(f1.ratio)}, ${n0(f1.living)}`,
          k === 'G' ? r.u12Drift.map((x) => (x.pop === 0 ? dash : pct(x.frozenMiddle))).join(' / ') : dash,
        ]
      }),
    ),
  )

  console.log('## U4.11 The deepest year at the 1-in-10 future\n')
  console.log(
    'Each future’s lowest year of living spending under the rule against that year’s plan, up to the year it runs out; the futures ranked by it and the tenth taken (nearest rank; a future the rule never took below the plan counts at 100%). Over all futures (`reduceRuleFacts`’ fact 2 depth) and over the futures that last under the rule. "none" means that future’s rule never asked for less than the plan.\n',
  )
  const deep = (d: Deepest | RuleDeepestRanOut | undefined, age0: number) => pickWords(d, (x) => `${pct(x.ratio)} at age ${age0 + x.year}: $${n0(x.ruleLiving)} against $${n0(x.planLiving)}`)
  table(
    ['Seed', 'Rule', 'All futures', 'Futures that last under the rule (how many)'],
    readings.flatMap((r) => kindsOf(r).map((k) => {
      const u = r.rules[k]!
      return [sn(r), KIND_LABEL[k], deep(u.facts.deepest, r.age0), `${deep(u.deepestLasting, r.age0)} (${n0(u.lastingFutures)})`]
    })),
  )

  console.log('## U4.12 After the first death\n')
  console.log(
    'Guardrails: cuts by the year they land, counted from the first-death year (year 0 is the first-death year, the survivor’s first; fact 4’s window was years 1 to 3 at `a8cf41c81`, and is years 0 to 3 since the council’s second ruling was built), with the future-years a cut could have landed in and the rate. Only futures with a first death inside the run. Floor and Ceiling: the median of living spending taken over entered, k years from the first-death year, over the futures with a row that year; then fact 4 as `reduceRuleFacts` reads it.\n',
  )
  table(
    ['Seed', 'Rule', ...SINCE_BINS.map((b) => (b === 'before' ? 'Before the death' : `Year ${b}`)), 'Fact 4: futures with a cut in years 1 to 3'],
    readings.flatMap((r) =>
      (['G', 'G0'] as const).filter((k) => r.rules[k]?.rows !== undefined).map((k) => {
        const u = r.rules[k]!
        const w = u.rows!
        return [sn(r), KIND_LABEL[k], ...SINCE_BINS.map((b) => {
          const c = w.cutsBySince[b]
          return c.years === 0 ? dash : `${n0(c.cuts)} in ${n0(c.years)} (${pct(c.cuts / c.years, 2)})`
        }), share(u.facts.afterDeathCutFutures ?? 0, u.futures)]
      }),
    ),
  )
  table(
    ['Seed', ...Array.from({ length: FC_SINCE_YEARS }, (_, k) => `Year ${k}`), 'Fact 4 (median at fact 1’s year, survivor futures)'],
    readings.filter((r) => r.rules.FC?.rows !== undefined).map((r) => {
      const u = r.rules.FC!
      const s = u.facts.survivorDrift
      return [sn(r), ...u.rows!.fcBySince.map((x) => (x.futures === 0 ? dash : `${pct(x.median)} (${n0(x.futures)})`)), s === undefined ? 'none' : `${pct(s.ratio)} (${n0(s.futures)})`]
    }),
  )
  console.log(`Seconds per seed: ${readings.map((r) => `${r.key} ${r.seconds.toFixed(0)}`).join(', ')}\n`)
}

// ---------------------------------------------------------------------------------------------
// U4: the flips' count (many futures only), the probe that shows a plant landed, and the timing line
// ---------------------------------------------------------------------------------------------

/** FNV-1a over a string: a fingerprint of the whole rule reading, so a plant that moves anything is seen. */
function fingerprint(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/** The steady future's own start-year rate under Guardrails (R5b's flip types it as every future's starting rate). */
function steadyStartRate(run: SeedRun): number {
  const { rows } = ruleRowsOf(ruleOn(run, 'G'), steadyFuture(run.params), `${run.key}: the steady future`)
  const { deaths, horizon } = deathsOf(run.params, steadyFuture(run.params))
  const facts = ruleFutureFacts(run.params.people, personOffsetsFor(run.params.people).offsets, deaths, horizon, NEVER_DEPLETED)
  const row = rows.find((r) => r.t === facts.startYear)
  if (row?.ruleYear === undefined) throw new Error(`${run.key}: the steady future has no start-year row`)
  return row.ruleYear.watchedRate
}

const TILT_GLOBAL = '__u4SteadyGrowth'

function printCounts(runs: readonly SeedRun[], kinds: readonly RuleKind[], typed: boolean, tilt: boolean): void {
  const out: string[][] = []
  for (const run of runs) {
    for (const kind of kinds) {
      const t0 = Date.now()
      const typedRate = typed && kind !== 'FC' ? steadyStartRate(run) : undefined
      const g = tilt ? blendMiddleGrowth(run.params).blend : undefined
      const holder = globalThis as Record<string, unknown>
      if (g !== undefined) holder[TILT_GLOBAL] = g
      let dist: Distribution
      try {
        dist = resolvedRun(simulate(ruleOn(run, kind, typedRate), run.seed), `${run.key}, ${kind}`)
      } finally {
        if (g !== undefined) delete holder[TILT_GLOBAL]
      }
      const read = ruleRead(dist, `${run.key}, ${kind}`)
      const facts = reduceRuleFacts(read, run.params.people.map((p) => p.currentAge), dist.depletionYears)
      const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0)
      const count = (xs: readonly number[]) => xs.filter((x) => x > 0).length
      out.push([
        `\`${run.key}\``, KIND_LABEL[kind], typedRate === undefined ? (g === undefined ? dash : `growth ${g.toFixed(6)}`) : `typed ${pct(typedRate, 3)}`,
        `${r4(dist.survivalFraction)} (${ofTen(dist.survivalFraction)})`, `${r4(read.survivalFraction)} (${ofTen(read.survivalFraction)})`,
        `${n0(count(read.cuts))} / ${n0(sum(read.cuts))}`, `${n0(count(read.raises))} / ${n0(sum(read.raises))}`, n0(sum(read.skips)),
        `${n0(count(read.yearsAtLowerBound))} / ${n0(sum(read.yearsAtLowerBound))}`, n0(count(read.yearsAbovePlan)),
        facts.drift === undefined ? dash : `${facts.drift.age}: ${pct(facts.drift.ratio, 2)}`, facts.deepest === undefined ? dash : pickWords(facts.deepest, (x) => pct(x.ratio, 2)),
        `${n0(facts.lostFutures)} / ${n0(facts.lostFuturesAbovePlan)}`, fingerprint(JSON.stringify(read)), ((Date.now() - t0) / 1000).toFixed(1),
      ])
      console.error(`  counts: ${run.key} ${kind} (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
    }
  }
  table(
    ['Seed', 'Rule', 'Typed rate or growth', 'Entered: lasting (of 10)', 'Rule: lasting (of 10)', 'Futures with a cut / cuts', 'Futures with a raise / raises', 'Skips', 'Futures at the lower bound / years', 'Futures above the plan', 'Fact 1 (age: median)', 'Deepest (1 in 10)', 'Lost / of them above the plan', 'Fingerprint of the reading', 'Seconds'],
    out,
  )
}

function printProbe(runs: readonly SeedRun[], kinds: readonly RuleKind[], tilt: boolean, picks: readonly number[]): void {
  // The flags' letters: c cut, r raise, s skip (the three that fire); W a cut held back, K a skip held back (R5n's gate,
  // never "the rule fired"); h held at the essentials, n no rails, R the first-death restart, L and U Floor and Ceiling's
  // bounds.
  const letters = (ev: number) =>
    [[RULE_EVENT.cut, 'c'], [RULE_EVENT.raise, 'r'], [RULE_EVENT.skip, 's'], [RULE_EVENT.cutWithheld, 'W'], [RULE_EVENT.skipWithheld, 'K'], [RULE_EVENT.raiseWithheld, 'V'], [RULE_EVENT.heldAtEssentials, 'h'], [RULE_EVENT.noRails, 'n'], [RULE_EVENT.reset, 'R'], [RULE_EVENT.atLowerBound, 'L'], [RULE_EVENT.atUpperBound, 'U']]
      .filter(([bit]) => has(ev, bit as number))
      .map(([, l]) => l)
      .join('') || '-'
  console.log('Flags: c cut, r raise, s skip (the landing year’s recorded spending moved); W cut held back, K skip held back, V raise held back; h held at the essentials, n no rails, R first-death restart, L/U Floor and Ceiling at a bound. `x` is Guardrails’ test figure (a cut is due over its upper line, a raise under its lower line with the rate under the level line).\n')
  for (const run of runs) {
    const draws = picks.length > 0 ? buildDraws(run.seed, run.params.paths, run.params.maxHorizonYears, run.params.people.length) : undefined
    for (const kind of kinds) {
      const rough = roughFuture(run.params)
      const futures: (readonly [string, NamedFuture])[] = [
        ['steady', steadyFuture(run.params)],
        ...(rough.ok ? [['rough', rough.future] as const] : []),
        ...picks.map((p) => [`future ${p}`, { stockZ: draws!.stockZ[p]!, bondZ: draws!.bondZ[p]!, longevityU: draws!.longevityU[p]! }] as const),
      ]
      for (const [label, f] of futures) {
        const holder = globalThis as Record<string, unknown>
        if (tilt) holder[TILT_GLOBAL] = blendMiddleGrowth(run.params).blend
        let rows: readonly LedgerYearRow[]
        try {
          rows = ruleRowsOf(ruleOn(run, kind), f, `${run.key}, ${kind}, ${label}`).rows
        } finally {
          if (tilt) delete holder[TILT_GLOBAL]
        }
        console.log(`### probe ${run.key} ${kind} ${label}`)
        for (const r of rows) {
          const ry = r.ruleYear
          if (ry === undefined) continue
          console.log(
            `t=${r.t} age=${run.params.people[0]!.currentAge + r.t} ev=${letters(ry.events)} taken=${ry.livingTaken?.toFixed(2) ?? '-'} entered=${ry.livingEntered?.toFixed(2) ?? '-'} rate=${ry.watchedRate.toFixed(6)} ${ry.test !== undefined ? `x=${ry.test.x.toFixed(6)} lines=${ry.test.raiseLine.toFixed(2)}..${ry.test.cutLine.toFixed(2)} level=${ry.test.levelLine.toFixed(6)}` : `rails=${builtRails(ry) === undefined ? '-' : `${builtRails(ry)!.lower.toFixed(6)}..${builtRails(ry)!.upper.toFixed(6)}`}`} open=${ledgerRowOpeningSavings(r).toFixed(0)} spend=${(r.spending ?? Number.NaN).toFixed(2)} notKept=${r.incomeNotKept.toFixed(2)}${r.ranOut ? ' RAN OUT' : ''}`,
          )
        }
      }
    }
  }
}

const U2C_GLOBAL = '__u2c'
/** What the planted hook fills (U2's fault (c)): the futures compared, the futures with any figure off, the largest
 *  difference, the first one off in words, and the entered pass's own sums that show the seed carries the dollars. */
interface U2cSink {
  futures: number
  off: number
  maxAbs: number
  first: string | undefined
  hsaSpend: number
  premiums: number
  tax: number
  inherited: number
}

/**
 * U2's fault (c) (the plan's *Minor faults*): a rule that can move nothing, compared with the plan as entered on the
 * loop's own result (the terminal, the lifetime tax, premiums and Medicare cost, the HSA's spending, each final balance,
 * the basis and the run-out year), future by future and bit for bit. The comparison itself is a planted hook in
 * `simulate.ts`, never committed (the record names it): it fills a sink this function sets on `globalThis`. Without
 * the hook no future is compared, and this throws. The third row of each seed is the witness: Guardrails at the
 * defaults, whose pass must differ.
 */
function printU2c(runs: readonly SeedRun[]): void {
  const flat = (run: SeedRun, kind: 'G' | 'FC'): SimulationParams => {
    const p = ruleOn(run, kind)
    const rule = p.spendingRule
    if (rule === undefined) throw new Error(`${run.key}: no rule on the params`)
    return { ...p, spendingRule: rule.style === 'guardrails' ? { ...rule, cutSize: 0, raiseSize: 0, skipInflationAfterLoss: false } : { ...rule, lowerShare: 0, upperShare: 0 } }
  }
  const out: string[][] = []
  for (const run of runs) {
    const arms: (readonly [string, SimulationParams])[] = [
      ['Guardrails with a cut of 0, a raise of 0 and the skip off', flat(run, 'G')],
      ['Floor and Ceiling with both shares at 0', flat(run, 'FC')],
      ['The witness: Guardrails at the defaults', ruleOn(run, 'G')],
    ]
    for (const [label, params] of arms) {
      const sink: U2cSink = { futures: 0, off: 0, maxAbs: 0, first: undefined, hsaSpend: 0, premiums: 0, tax: 0, inherited: 0 }
      const holder = globalThis as Record<string, unknown>
      holder[U2C_GLOBAL] = sink
      try {
        ruleRead(resolvedRun(simulate(params, run.seed), `${run.key}, ${label}`), `${run.key}, ${label}`)
      } finally {
        delete holder[U2C_GLOBAL]
      }
      if (sink.futures !== params.paths) throw new Error(`${run.key}, ${label}: the hook compared ${sink.futures} of ${params.paths} futures (is the hook planted?)`)
      out.push([
        `\`${run.key}\``, label, n0(sink.futures), n0(sink.off), sink.off === 0 ? '0' : sink.maxAbs.toExponential(3), sink.first ?? dash,
        `$${n0(sink.hsaSpend / sink.futures)}`, `$${n0(sink.premiums / sink.futures)}`, `$${n0(sink.tax / sink.futures)}`, `$${n0(sink.inherited / sink.futures)}`,
      ])
      console.error(`  u2c: ${run.key}, ${label}: ${sink.off} of ${sink.futures} off`)
    }
  }
  table(
    ['Seed', 'Rule', 'Futures compared', 'Futures with any figure off', 'Largest difference', 'The first one off', 'As entered, a future’s average: HSA spending', 'Premiums and Medicare', 'Tax', 'Final inherited balance'],
    out,
  )
}

function printTiming(runs: readonly SeedRun[], pairs: number): void {
  for (const run of runs) {
    const styled = ruleOn(run, 'G')
    const time = (p: SimulationParams): number => {
      const t0 = performance.now()
      resolvedRun(simulate(p, run.seed), `${run.key}: timing`)
      return (performance.now() - t0) / 1000
    }
    const warmA = time(run.params)
    const warmB = time(styled)
    const a: number[] = []
    const b: number[] = []
    for (let i = 0; i < pairs; i++) {
      a.push(time(run.params))
      b.push(time(styled))
      console.error(`  timing ${run.key}: pair ${i + 1}: ${a.at(-1)!.toFixed(2)} s / ${b.at(-1)!.toFixed(2)} s`)
    }
    const ratios = a.map((x, i) => b[i]! / x)
    const med = (xs: readonly number[]) => quantile(sorted(xs), 0.5)
    console.log(`### Timing: \`${run.key}\` (${run.params.paths} futures, ${run.params.budget === undefined ? 'no budget' : 'a budget'}; styled = Guardrails at the defaults)\n`)
    console.log(`Warm-up (not counted): unstyled ${warmA.toFixed(2)} s, styled ${warmB.toFixed(2)} s\n`)
    table(['Pair', 'Unstyled (s)', 'Styled (s)', 'Styled over unstyled'], a.map((x, i) => [`${i + 1}`, x.toFixed(2), b[i]!.toFixed(2), ratios[i]!.toFixed(3)]))
    console.log(`Median ratio of the pairs: ${med(ratios).toFixed(3)}; ratio of the medians: ${(med(b) / med(a)).toFixed(3)}\n`)
  }
}

// ---------------------------------------------------------------------------------------------
// The re-run: printing (the council's second ruling as built)
// ---------------------------------------------------------------------------------------------

/** One or more `--json` files, merged by seed (a seed split across files by rule is joined), in the default order. */
function loadU4(files: string): U4SeedReading[] {
  const merged = new Map<string, U4SeedReading>()
  for (const file of files.split(',')) {
    for (const r of JSON.parse(readFileSync(file, 'utf8')) as U4SeedReading[]) {
      const prev = merged.get(r.key)
      merged.set(r.key, prev === undefined ? r : { ...prev, steady: { ...prev.steady, ...r.steady }, rules: { ...prev.rules, ...r.rules }, seconds: prev.seconds + r.seconds })
    }
  }
  const order = [...DEFAULT_SEEDS] as string[]
  return [...merged.values()].sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key))
}

const GK = ['G', 'G0'] as const
const PER_100 = 0.01
interface WorstYear {
  readonly year: number
  readonly count: number
  readonly ofAll: number
  readonly pop: number
  readonly ofPop: number
}
/** The sim year with the most futures counted (its share of all the seed's futures and of the futures with a settled
 *  rule year then), and apart the year with the highest share of its own population. */
function worstYear(by: readonly number[] | undefined, pop: readonly number[], futures: number): { most: WorstYear | undefined; ofPop: WorstYear | undefined } {
  if (by === undefined) return { most: undefined, ofPop: undefined }
  const at = (t: number): WorstYear => ({ year: t, count: by[t]!, ofAll: by[t]! / futures, pop: pop[t] ?? 0, ofPop: (pop[t] ?? 0) > 0 ? by[t]! / pop[t]! : 0 })
  let most = -1
  let share = -1
  for (let t = 0; t < by.length; t++) {
    if (!(by[t]! > 0)) continue
    if (most < 0 || by[t]! > by[most]!) most = t
    if (share < 0 || at(t).ofPop > at(share).ofPop) share = t
  }
  return { most: most < 0 ? undefined : at(most), ofPop: share < 0 ? undefined : at(share) }
}
const worstCell = (r: U4SeedReading, w: { most: WorstYear | undefined; ofPop: WorstYear | undefined }, unit = 'futures'): string => {
  if (w.most === undefined) return 'none'
  const m = w.most
  const own = w.ofPop!
  const ownPart = own.year === m.year ? '' : `; the highest share of a year’s own futures: year ${own.year}, ${n0(own.count)} of ${n0(own.pop)} (${pct(own.ofPop, 2)})`
  return `year ${m.year} (first person ${r.age0 + m.year}): ${n0(m.count)} ${unit}, ${pct(m.ofAll, 2)} of all (${pct(m.ofPop, 2)} of the ${n0(m.pop)} with a rule year then)${ownPart}`
}
const futuresOf = (r: U4SeedReading, k: RuleKind) => r.rules[k]?.rows?.futuresRead ?? r.futures

/** A stand line's mechanical verdict: holds or fails, the worst case and where. */
interface Verdict {
  readonly line: string
  readonly holds: boolean
  readonly worst: string
  readonly fails: readonly string[]
}
function printVerdicts(verdicts: readonly Verdict[]): void {
  for (const v of verdicts) {
    console.log(`- **${v.line}: ${v.holds ? 'holds' : 'FAILS'}.** ${v.worst}${v.fails.length > 0 ? ` Fails on: ${v.fails.join('; ')}.` : ''}`)
  }
  console.log('')
}

/** The record's own U4.2 rows (the rule at `a8cf41c81`), read from the record so no figure is typed twice. */
function recordU42(): Map<string, string[]> {
  const out = new Map<string, string[]>()
  let text: string
  try {
    text = readFileSync('docs/decisions/spending-rule-measure.md', 'utf8')
  } catch {
    return out
  }
  const lines = text.split(/\r?\n/)
  const at = lines.findIndex((l) => l.startsWith('### U4.2 '))
  if (at < 0) return out
  for (let i = at + 1; i < lines.length && !lines[i]!.startsWith('### '); i++) {
    const l = lines[i]!
    const m = /^\| `([a-z0-9]+)` \|/.exec(l)
    if (m !== null) out.set(m[1]!, l.split(' | ').map((c) => c.replace(/^\| |\s*\|$/g, '')))
  }
  return out
}

/** Line 4's figure for year `t`, split (the verifier's request): those with a raise fired that same year, and those
 *  before and at or past the raise's age by the rails' age. Empty for a reading file written before the split. */
function stuckSplit(w: U4RowsReading, t: number): string {
  if (w.stuckRaiseByYear === undefined || w.stuckPastAgeByYear === undefined) return ''
  const all = w.stuckByYear?.[t] ?? 0
  const past = w.stuckPastAgeByYear[t] ?? 0
  return `; of them ${n0(w.stuckRaiseByYear[t] ?? 0)} with a raise fired that same year, ${n0(all - past)} before the raise’s age (80, by the rails’ age) and ${n0(past)} at or past it`
}
/** Line 4's cell: the worst year with its split, then the worst year counting only futures before the raise's age, and
 *  only those at or past it. */
function line4Cell(r: U4SeedReading, w: U4RowsReading, futures: number, b4: ReturnType<typeof worstYear>): string {
  const head = `${worstCell(r, b4)}${b4.most === undefined ? '' : stuckSplit(w, b4.most.year)}`
  if (w.stuckByYear === undefined || w.stuckPastAgeByYear === undefined || b4.most === undefined) return head
  const before = w.stuckByYear.map((x, t) => x - (w.stuckPastAgeByYear![t] ?? 0))
  const wb = worstYear(before, w.ruleYearsByYear, futures).most
  const wp = worstYear(w.stuckPastAgeByYear, w.ruleYearsByYear, futures).most
  // A raise cannot fire at or past the raise's age, so a year's same-year raises all belong to its futures before it.
  const one = (x: WorstYear | undefined, raises: boolean) =>
    x === undefined ? 'none' : `year ${x.year} (first person ${r.age0 + x.year}), ${n0(x.count)} futures, ${pct(x.ofAll, 2)} of all${raises ? `, of them ${n0(w.stuckRaiseByYear?.[x.year] ?? 0)} with a raise fired that same year` : ''}`
  return `${head}. Counting only futures before the raise’s age: ${one(wb, true)}; only those at or past it: ${one(wp, false)}`
}

function printRerun(readings: readonly U4SeedReading[]): void {
  const arms = [...new Set(readings.map((r) => r.arm ?? 'built'))]
  const commits = [...new Set(readings.map((r) => r.commit))].join(', ')
  console.log(`# The re-run: ${arms.map((a) => ARM_LABEL[a]).join('; ')} (engine at ${commits})\n`)
  const rerunRows = (r: U4SeedReading, k: RuleKind) => r.rules[k]?.rows

  // ---- The proof ----
  console.log('## R.1 The method’s proof on the re-run\n')
  console.log(
    'Every proof column should read all of its rows or futures, or a gap at float noise; anything else means the rebuild is not the engine’s and the tables after it are not used. "Year terms" holds `cashTermsForYear`’s terms and cash for each rule-track row against the row to the bit: L, L plus the rule’s delta at the replayed multiplier (the living spending taken), the year’s spending plus that delta (the row’s spending), Social Security and income not kept. "Settle replayed" re-runs each settled Guardrails year from the terms and the replayed multiplier (the hold, the rails at the rails’ age, the raise, the cut and the skip each due or not, R5n’s gate) and holds every flag against the row’s, the two held-back flags included.\n',
  )
  table(
    ['Seed', 'Rule', 'Futures read', 'Run-out year = the many-futures run’s', 'Thirteen tallies = the many-futures run’s', 'Events on the rows = the engine’s tallies', 'Rails rebuilt: rows, largest gap, disagreements', 'Multiplier replayed: rows, largest gap', 'Year terms: rows, not equal to the bit, largest gap, rows with no terms', 'Settle replayed: years, any flag different', 'Entered pass unchanged', 'Deepest year = reduceRuleFacts’'],
    readings.flatMap((r) =>
      kindsOf(r).map((k) => {
        const u = r.rules[k]!
        const w = u.rows
        if (w === undefined) return [sn(r), KIND_LABEL[k], 'none', dash, dash, dash, dash, dash, dash, dash, u.enteredIdentical ? 'yes' : '**NO**', u.deepestAgrees ? 'yes' : '**NO**']
        return [
          sn(r), KIND_LABEL[k], `${n0(w.futuresRead)}${w.limited ? ' (LIMITED)' : ''}`, `${n0(w.depletionAgree)} of ${n0(w.futuresRead)}`, `${n0(w.tallyAgree)} of ${n0(w.futuresRead)}`, `${n0(w.rowsTallyAgree)} of ${n0(w.futuresRead)}`,
          k === 'FC' ? dash : `${n0(w.railsChecked)}, ${sci(w.railsMaxGap)}, ${n0(w.railsMismatch)}`, `${n0(w.mChecked)}, ${sci(w.mMaxGap)}`,
          w.termsChecked === undefined ? 'not read' : `${n0(w.termsChecked)}, ${n0(w.termsExactMismatch ?? 0)}, ${sci(w.termsMaxGap ?? 0)}, ${n0(w.termsMissing ?? 0)}`,
          k === 'FC' ? dash : w.gateChecked === undefined ? 'not read' : `${n0(w.gateChecked)}, ${n0(w.gateMismatch ?? 0)}`,
          u.enteredIdentical ? 'yes' : '**NO**', u.deepestAgrees ? 'yes' : '**NO**',
        ]
      }),
    ),
  )
  const firstTermsEx = readings.flatMap((r) => kindsOf(r).map((k) => rerunRows(r, k)?.termsExample)).find((x) => x !== undefined)
  const firstGateEx = readings.flatMap((r) => kindsOf(r).map((k) => rerunRows(r, k)?.gateExample)).find((x) => x !== undefined)
  if (firstTermsEx !== undefined) console.log(`First terms row not equal to the bit: ${firstTermsEx}\n`)
  if (firstGateEx !== undefined) console.log(`First settle that differs from the replay: ${firstGateEx}\n`)

  // ---- Q1's stand lines ----
  console.log('## R.2 Q1’s stand lines, each with its mechanical verdict\n')
  console.log(
    'Line 1 is counted from the terms and the replayed multiplier, on the cuts and skips the rows show taken; the held-back flags are not read. "Watched" counts those fired from a watched year covered at the multiplier after the hold (`netUnclamped + ruleDelta(m) ≤ 0`). "Strict" counts those whose landing year is covered at the multiplier it opened with AND at that multiplier with this one event’s factor taken out (everything else as it happened): the event bought nothing. "Loose" is the first half alone (the landing year covered with the event in place; such an event did lower the draw, to nothing), reported only. Lines 2, 4 and 5 are judged on the share of all the seed’s futures in the worst year (the ruling’s "1 in 100 futures in every year"); the share of the year’s own futures (those with a settled rule year then) is given beside, and named when it alone is 1% or more.\n',
  )
  const lineRows: string[][] = []
  const v1: string[] = []
  const v2: string[] = []
  const v2own: string[] = []
  const v3: string[] = []
  const v4: string[] = []
  const v5: string[] = []
  const v6: string[] = []
  let w2: { r: U4SeedReading; k: RuleKind; w: WorstYear } | undefined
  let w4: typeof w2
  let w5: typeof w2
  const keepWorst = (cur: typeof w2, r: U4SeedReading, k: RuleKind, w: WorstYear | undefined) => (w !== undefined && (cur === undefined || w.ofAll > cur.w.ofAll) ? { r, k, w } : cur)
  for (const r of readings) {
    for (const k of GK) {
      const u = r.rules[k]
      const w = u?.rows
      if (u === undefined || w === undefined) continue
      const futures = futuresOf(r, k)
      const s1 = w.s1
      const line1 = s1 === undefined ? 'not read' : `${n0(s1.watched.cut)} cuts, ${n0(s1.watched.skip)} skips watched; ${n0(s1.strict.cut)} cuts, ${n0(s1.strict.skip)} skips strict (of ${n0(s1.landed.cut)} cuts and ${n0(s1.landed.skip)} skips landed); loose ${n0(s1.loose.cut)} / ${n0(s1.loose.skip)}`
      if (s1 !== undefined && s1.watched.cut + s1.watched.skip + s1.strict.cut + s1.strict.skip > 0) v1.push(`${r.key} ${KIND_LABEL[k]}: ${line1}`)
      const b2 = worstYear(w.badCutByYear, w.ruleYearsByYear, futures)
      if (b2.most !== undefined && b2.most.ofAll >= PER_100) v2.push(`${r.key} ${KIND_LABEL[k]} year ${b2.most.year}, ${n0(b2.most.count)} futures (${pct(b2.most.ofAll, 2)})`)
      if (b2.ofPop !== undefined && b2.ofPop.ofPop >= PER_100 && !(b2.most !== undefined && b2.most.ofAll >= PER_100)) v2own.push(`${r.key} ${KIND_LABEL[k]} year ${b2.ofPop.year}, ${n0(b2.ofPop.count)} of ${n0(b2.ofPop.pop)} (${pct(b2.ofPop.ofPop, 2)})`)
      w2 = keepWorst(w2, r, k, b2.most)
      const s = r.steady[k]
      const fires = s === undefined ? undefined : s.cuts + s.raises + s.skips + s.moved
      if (fires === undefined || fires > 0) v3.push(`${r.key} ${KIND_LABEL[k]}: ${s === undefined ? 'not read' : `${s.cuts} cuts, ${s.raises} raises, ${s.skips} skips, ${s.moved} years moved`}`)
      const b4 = worstYear(w.stuckByYear, w.ruleYearsByYear, futures)
      if (b4.most !== undefined && b4.most.ofAll >= PER_100) v4.push(`${r.key} ${KIND_LABEL[k]} year ${b4.most.year}, ${n0(b4.most.count)} futures (${pct(b4.most.ofAll, 2)})${stuckSplit(w, b4.most.year)}`)
      w4 = keepWorst(w4, r, k, b4.most)
      const b5 = worstYear(w.coveredRaiseByYear, w.ruleYearsByYear, futures)
      if (b5.most !== undefined && b5.most.ofAll >= PER_100) v5.push(`${r.key} ${KIND_LABEL[k]} year ${b5.most.year}, ${n0(b5.most.count)} futures (${pct(b5.most.ofAll, 2)})`)
      w5 = keepWorst(w5, r, k, b5.most)
      const exempt = r.key === 'dip' || r.key === 'daterepeat'
      const lower = u.ruleSurvival < u.enteredSurvival
      if (lower && !exempt) v6.push(`${r.key} ${KIND_LABEL[k]}: ${pct(u.ruleSurvival, 2)} against ${pct(u.enteredSurvival, 2)} entered`)
      lineRows.push([
        sn(r), KIND_LABEL[k], line1, worstCell(r, b2), fires === undefined ? 'not read' : fires === 0 ? 'nothing' : `**${fires}**`, line4Cell(r, w, futures, b4), worstCell(r, b5),
        `${pct(u.ruleSurvival, 2)} against ${pct(u.enteredSurvival, 2)} entered${lower ? (exempt ? ' (lower; the line exempts this seed)' : ' **lower**') : ''}`,
      ])
    }
  }
  table(['Seed', 'Rule', 'Line 1: taken cuts and skips fired from a covered watched year; landing year covered with and without the event (strict); loose', 'Line 2, result (i): cuts with m ≤ 1 and savings at or above the steady path, the worst year', 'Line 3: the steady lane’s cuts, raises, skips and years moved', 'Line 4: futures stuck under the plan (a covered watched year, m < 1, savings at or above the steady path), the worst year', 'Line 5: covered-year raises (landing year covered at the raised m, m ≥ 1 before it), the worst year', 'Line 6: lasting under the rule against entered'], lineRows)
  const w12 = readings.find((r) => r.key === 'surpluswidestrelief')
  const v7: string[] = []
  const l7cells: string[] = []
  if (w12 !== undefined) {
    for (const k of GK) {
      const wt = w12.rules[k]?.rows?.watch
      if (wt === undefined) {
        v7.push(`${KIND_LABEL[k]}: future 12 not read`)
        continue
      }
      const yrs = [2, 3, 4, 5].map((t) => ({ t, ev: wt.events[t] ?? 0 }))
      const fired = yrs.filter((y) => has(y.ev, RULE_EVENT.cut) || has(y.ev, RULE_EVENT.skip))
      const exact = wt.resetScale === 1
      l7cells.push(`${KIND_LABEL[k]}: years 2 to 5 flags ${yrs.map((y) => `${y.t}:${y.ev}`).join(', ')}; first-death year ${wt.d ?? 'none'}; restart scale ${wt.resetScale === null ? 'no restart' : wt.resetScale}`)
      if (fired.length > 0 || !exact) v7.push(`${KIND_LABEL[k]}: ${fired.length} of years 2 to 5 cut or skip; restart scale ${wt.resetScale}`)
    }
  }
  console.log(`Line 7, \`surpluswidestrelief\`’s future 12 (flags are the settle’s bits: 1 cut, 2 raise, 4 skip, 8 held at the essentials, 16 no rails, 32 restart, 256 cut held back, 512 skip held back): ${l7cells.join(' | ') || 'not read'}\n`)
  const wtxt = (x: typeof w2) => (x === undefined ? 'No such year on any seed.' : `The worst is \`${x.r.key}\`, ${KIND_LABEL[x.k]}, year ${x.w.year} (first person ${x.r.age0 + x.w.year}): ${n0(x.w.count)} futures, ${pct(x.w.ofAll, 2)} of ${n0(futuresOf(x.r, x.k))}.`)
  console.log('### The mechanical verdicts\n')
  printVerdicts([
    { line: 'Line 1 (zero taken cuts and skips in a covered landing year, by the strict test, and zero fired from a covered watched year)', holds: v1.length === 0, worst: v1.length === 0 ? 'Every count is 0 on every seed, both skip settings.' : `${v1.length} seed-and-setting rows carry a count.`, fails: v1 },
    { line: 'Line 2 (result (i) under 1 in 100 futures in every year)', holds: v2.length === 0, worst: `Judged on the share of all futures. ${wtxt(w2)}${v2own.length > 0 ? ` On the share of a year’s own futures alone, 1% or more on: ${v2own.join('; ')}.` : ''}`, fails: v2 },
    { line: 'Line 3 (the steady lane fires nothing)', holds: v3.length === 0, worst: v3.length === 0 ? 'No cut, raise or skip and no year moved, on every seed and both settings.' : '', fails: v3 },
    { line: 'Line 4 (futures stuck under the plan under 1 in 100 in every year)', holds: v4.length === 0, worst: `${wtxt(w4)}${w4 === undefined ? '' : stuckSplit(w4.r.rules[w4.k]!.rows!, w4.w.year)}`, fails: v4 },
    { line: 'Line 5 (covered-year raises under 1 in 100 in every year)', holds: v5.length === 0, worst: wtxt(w5), fails: v5 },
    { line: 'Line 6 (Guardrails lasting at or above the plan as entered, except `dip` and `daterepeat`)', holds: v6.length === 0, worst: v6.length === 0 ? 'At or above on every other seed, both settings.' : '', fails: v6 },
    { line: 'Line 7 (`surpluswidestrelief` future 12: no cut and no skip in years 2 to 5, restart scale exactly 1)', holds: w12 !== undefined && v7.length === 0, worst: l7cells.join(' | '), fails: v7 },
  ])
  const ex45 = readings.flatMap((r) => GK.flatMap((k) => (rerunRows(r, k)?.examples45 ?? []).map((x) => `${KIND_LABEL[k]}: ${x}`)))
  if (ex45.length > 0) console.log(`Worked examples of lines 4 and 5 (up to three of each per seed and setting; "net" is the year’s netUnclamped, "delta" ruleDelta at the multiplier named):\n${ex45.map((x) => `- ${x}`).join('\n')}\n`)

  // ---- Q1's reports ----
  console.log('## R.3 Q1’s reports (no line on them)\n')
  console.log('### Each seed’s 1-in-10 deepest year, and its middle at the first person’s 90\n')
  console.log('The deepest year is `reduceRuleFacts`’ own (each future’s lowest year of living spending under the rule against that year’s plan, the futures ranked, the tenth taken). The middle at 90 is `Distribution.rule`’s median of that ratio over the futures with someone living when the first person would be 90.\n')
  const deepCell = (d: Deepest | RuleDeepestRanOut | undefined, age0: number) => pickWords(d, (x) => `${pct(x.ratio)} at age ${age0 + x.year}: $${n0(x.ruleLiving)} against $${n0(x.planLiving)}`)
  table(
    ['Seed', 'Rule', 'The 1-in-10 deepest year (all futures)', 'Middle at 90 (futures)'],
    readings.flatMap((r) =>
      kindsOf(r).map((k) => {
        const u = r.rules[k]!
        const y = 90 - r.age0
        return [sn(r), KIND_LABEL[k], deepCell(u.facts.deepest, r.age0), y < 0 || y >= u.medianRatioByYear.length ? dash : ratioCell(u.medianRatioByYear[y]!, u.livingCountByYear[y] ?? 0)]
      }),
    ),
  )
  console.log('### The "of 10" counts, and the lasting count against U4 as built\n')
  console.log('The count is the share of futures that last and the "of 10" the app would print from it. "U4 as built" is the record’s own U4.2 row (the rule at `a8cf41c81`), read from the record, never retyped.\n')
  const u42 = recordU42()
  table(
    ['Seed', 'Futures', 'Entered (of 10)', ...RULE_KINDS.map((k) => `${KIND_LABEL[k]} (of 10)`), 'U4 as built: Guardrails / skip off / Floor and Ceiling'],
    readings.map((r) => {
      const old = u42.get(r.key)
      return [
        sn(r), n0(r.futures), `${pct(r.enteredSurvival, 2)} (${ofTen(r.enteredSurvival)})`,
        ...RULE_KINDS.map((k) => {
          const u = r.rules[k]
          return u === undefined ? dash : `${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)})${u.ruleSurvival < u.enteredSurvival ? ' lower' : ''}`
        }),
        old === undefined ? 'not in the record' : `${old[3]} / ${old[4]} / ${old[5]}`,
      ]
    }),
  )
  console.log('### The cuts and skips held back, by which half held them\n')
  console.log('By the replay’s reason for each one held back: the watched year covered at the multiplier after the hold, the landing year covered at the multiplier it would open with without the cut and the skip (a raise this year included), both, or (with a cut and a skip both due and neither half covered) the landing year covered with the other in place. "Flags" is the rows’ own count of the held-back flag, which the gate proof matches year by year. The dissent’s test ("what would flip it") is the next two columns: futures per year whose cut the ruling’s landing half proper held back (the watched year not covered, the landing year covered at the multiplier without the cut and the skip), the worst year against 1 in 1,000 of all the seed’s futures. The last column keeps apart the cuts the build’s own both-due choice held back (neither half covered; the other event alone covered the landing year, so it alone was taken), with their worst year.\n')
  table(
    ['Seed', 'Rule', 'Cuts held back (flags): watched / landing / both / with the skip in place', 'Skips held back (flags): watched / landing / both / with the cut in place', 'Cuts held back by the landing half proper: the worst year', 'Under 1 in 1,000 in every year', 'Cuts held back by the build’s both-due choice (the other event alone covered the landing year): events; the worst year'],
    readings.flatMap((r) =>
      GK.filter((k) => rerunRows(r, k)?.withheld !== undefined).map((k) => {
        const w = rerunRows(r, k)!
        const h = w.withheld!
        const split = w.landingProperCutByYear !== undefined && w.bothDueCutByYear !== undefined
        const lw = worstYear(split ? w.landingProperCutByYear : w.landingAloneCutByYear, w.ruleYearsByYear, futuresOf(r, k))
        const bw = worstYear(w.bothDueCutByYear, w.ruleYearsByYear, futuresOf(r, k))
        return [
          sn(r), KIND_LABEL[k], `${n0(w.cutWithheldFlags ?? 0)}: ${n0(h.cut.watched)} / ${n0(h.cut.landing)} / ${n0(h.cut.both)} / ${n0(h.cut.other)}`,
          `${n0(w.skipWithheldFlags ?? 0)}: ${n0(h.skip.watched)} / ${n0(h.skip.landing)} / ${n0(h.skip.both)} / ${n0(h.skip.other)}`,
          `${worstCell(r, lw)}${split ? '' : ' (both kinds together: a reading file written before the split)'}`, lw.most === undefined || lw.most.ofAll < 0.001 ? 'yes' : '**no**',
          split ? `${n0(w.landingAloneCutWithSkip ?? 0)}; ${worstCell(r, bw)}` : `${n0(w.landingAloneCutWithSkip ?? 0)} (inside the column before)`,
        ]
      }),
    ),
  )
  console.log('### Years with a cut and a skip both due, and years with a raise and a skip both due (the skip on)\n')
  console.log('What the settle did, read from the replay (which the gate proof holds to every row). "Smaller" is the event whose factor leaves more spending; the last cut-and-skip column says in how many of those years it was the skip.\n')
  table(
    ['Seed', 'Cut and skip both due (years)', 'Both held back: the watched year / the landing year / both', 'The smaller alone', 'The larger alone', 'Both taken', 'Neither, otherwise', 'The smaller was the skip (years)', 'Raise and skip both due (years)', 'Skip taken', 'Skip held back: the watched year / the landing year at the raised multiplier / both'],
    readings.filter((r) => rerunRows(r, 'G')?.bothDue !== undefined).map((r) => {
      const w = rerunRows(r, 'G')!
      const b = w.bothDue!
      const rs = w.raiseSkip!
      const bothYears = b.heldWatched + b.heldLanding + b.heldBoth + b.smallerAlone + b.largerAlone + b.both + b.neither
      const rsYears = rs.taken + rs.heldWatched + rs.heldLanding + rs.heldBoth + rs.neither
      return [sn(r), n0(bothYears), `${n0(b.heldWatched)} / ${n0(b.heldLanding)} / ${n0(b.heldBoth)}`, n0(b.smallerAlone), n0(b.largerAlone), n0(b.both), n0(b.neither), n0(w.bothDueSmallerIsSkip ?? 0), n0(rsYears), n0(rs.taken), `${n0(rs.heldWatched)} / ${n0(rs.heldLanding)} / ${n0(rs.heldBoth)}`]
    }),
  )
  console.log('### Cuts and skips that land in a covered year (strict and loose), yearly swaps, and Floor and Ceiling in covered years\n')
  console.log('"Strict" is line 1’s landing count (the landing year covered with the event and without it); "loose" covers it with the event in place only; "income not kept" is U4’s own loose test (the landing year’s row keeps less income than it receives, by more than a cent). A swap is a cut one year and a raise the next, or a raise then a cut. Floor and Ceiling: years under the plan while income covers the year at the plan (the reduction buys nothing), and while it covers the year at the rule’s own multiplier.\n')
  table(
    ['Seed', 'Rule', 'Cuts landed: strict; loose; income not kept (U4’s test)', 'Futures with a strict cut', 'Skips landed: strict; loose', 'Futures with three or more yearly swaps', 'Floor and Ceiling: years under the plan, covered at the plan; covered at its own m (futures)'],
    readings.flatMap((r) =>
      kindsOf(r).map((k) => {
        const w = rerunRows(r, k)
        if (w === undefined) return [sn(r), KIND_LABEL[k], dash, dash, dash, dash, dash]
        if (k === 'FC') {
          const f = w.fcCovered
          return [sn(r), KIND_LABEL[k], dash, dash, dash, dash, f === undefined ? 'not read' : `${n0(f.yearsStrict)} (${n0(f.futuresStrict)}); ${n0(f.yearsLoose)} (${n0(f.futuresLoose)})`]
        }
        const s1 = w.s1
        return [
          sn(r), KIND_LABEL[k], s1 === undefined ? 'not read' : `${n0(s1.landed.cut)}: ${n0(s1.strict.cut)}; ${n0(s1.loose.cut)}; ${n0(w.cutsIntoIncomeNotKept)}`, s1 === undefined ? dash : share(s1.futuresStrict, w.futuresRead),
          s1 === undefined ? dash : `${n0(s1.landed.skip)}: ${n0(s1.strict.skip)}; ${n0(s1.loose.skip)}`, share(w.swapFutures3 ?? 0, w.futuresRead), dash,
        ]
      }),
    ),
  )
  const examples = readings.flatMap((r) => GK.flatMap((k) => rerunRows(r, k)?.s1?.examples ?? []))
  if (examples.length > 0) console.log(`Line 1’s worked examples (up to six per seed and setting):\n${examples.map((x) => `- ${x}`).join('\n')}\n`)

  // ---- Events by the year fired and the year landed; fact 4 ----
  console.log('### Each event by the year it was fired and the year it lands; cuts around the first death\n')
  console.log('An event fired in year t moves year t + 1. "Landed" counts those with a year t + 1 in the future to move. Around the first death, cuts by the year they land (fact 4’s window is now the first-death year and the three after it, years 0 to 3, `t ≥ d`) and by the year they were fired, each with the future-years it could fall in.\n')
  table(
    ['Seed', 'Rule', 'Cuts fired / landed', 'Raises fired / landed', 'Skips fired / landed'],
    readings.flatMap((r) =>
      GK.filter((k) => rerunRows(r, k)?.landedEvents !== undefined).map((k) => {
        const w = rerunRows(r, k)!
        const l = w.landedEvents!
        return [sn(r), KIND_LABEL[k], `${n0(w.cutEvents)} / ${n0(l.cut)}`, `${n0(w.raiseEvents)} / ${n0(l.raise)}`, `${n0(w.skipEvents)} / ${n0(l.skip)}`]
      }),
    ),
  )
  const sinceCell = (c: { cuts: number; years: number } | undefined) => (c === undefined || c.years === 0 ? dash : `${n0(c.cuts)} in ${n0(c.years)} (${pct(c.cuts / c.years, 2)})`)
  table(
    ['Seed', 'Rule', 'By', ...SINCE_BINS.map((b) => (b === 'before' ? 'Before the death' : `Year ${b}`)), 'Fact 4: futures with a cut landing in years 0 to 3'],
    readings.flatMap((r) =>
      GK.filter((k) => rerunRows(r, k)?.firedBySince !== undefined).flatMap((k) => {
        const u = r.rules[k]!
        const w = u.rows!
        return [
          [sn(r), KIND_LABEL[k], 'landing year', ...SINCE_BINS.map((b) => sinceCell(w.cutsBySince[b])), share(u.facts.afterDeathCutFutures ?? 0, u.futures)],
          [sn(r), KIND_LABEL[k], 'year fired', ...SINCE_BINS.map((b) => sinceCell(w.firedBySince![b])), dash],
        ]
      }),
    ),
  )
  console.log('### The steady lane (any cut, raise, skip or spending move here is an engine defect)\n')
  table(
    ['Seed', 'Rule', 'As entered', 'Under the rule', 'Cuts', 'Raises', 'Skips', 'Years moved', 'Cuts held back (flags)', 'Skips held back (flags)', 'Restart year'],
    readings.flatMap((r) =>
      RULE_KINDS.filter((k) => r.steady[k] !== undefined).map((k) => {
        const s = r.steady[k]!
        return [sn(r), KIND_LABEL[k], s.enteredLasts ? 'lasts' : 'runs out', s.ruleLasts ? 'lasts' : 'runs out', n0(s.cuts), n0(s.raises), n0(s.skips), n0(s.moved), s.cutWithheld === undefined ? dash : n0(s.cutWithheld), s.skipWithheld === undefined ? dash : n0(s.skipWithheld), s.resetYear === null ? 'none' : `year ${s.resetYear}`]
      }),
    ),
  )

  // ---- Q2 ----
  console.log('## R.4 Q2’s two restart lines\n')
  console.log('First-death restarts after the start year, the share whose scale (the rule’s dollars over the entered dollars that year) is under one half, against the line of 4.4%; and result (i)’s cuts in a year after a restart, counted apart, the worst year against 1 in 100 of all futures.\n')
  const q2a: string[] = []
  const q2b: string[] = []
  table(
    ['Seed', 'Rule', 'Restarts', 'Scale under one half (share of restarts)', 'Under one tenth', 'At or under 4.4%', 'Result (i)’s cuts after a restart: the worst year', 'Under 1 in 100 in every year'],
    readings.flatMap((r) =>
      GK.filter((k) => rerunRows(r, k) !== undefined).map((k) => {
        const w = rerunRows(r, k)!
        const sh = w.resets === 0 ? 0 : w.resetsScaleUnderHalf / w.resets
        const okA = sh <= 0.044
        const bw = worstYear(w.badCutAfterRestartByYear, w.ruleYearsByYear, futuresOf(r, k))
        const okB = bw.most === undefined || bw.most.ofAll < PER_100
        if (!okA) q2a.push(`${r.key} ${KIND_LABEL[k]}: ${share(w.resetsScaleUnderHalf, w.resets)}`)
        if (!okB) q2b.push(`${r.key} ${KIND_LABEL[k]} year ${bw.most!.year}: ${n0(bw.most!.count)} futures (${pct(bw.most!.ofAll, 2)})`)
        return [sn(r), KIND_LABEL[k], n0(w.resets), share(w.resetsScaleUnderHalf, w.resets), share(w.resetsScaleUnderTenth, w.resets), okA ? 'yes' : '**no**', worstCell(r, bw), okB ? 'yes' : '**no**']
      }),
    ),
  )
  printVerdicts([
    { line: 'Q2, first line (result (i)’s cuts after a first-death restart under 1 in 100 futures in every year)', holds: q2b.length === 0, worst: '', fails: q2b },
    { line: 'Q2, second line (restarts scaling under one half at or under 4.4% of restarts)', holds: q2a.length === 0, worst: '', fails: q2a },
  ])

  // ---- Q4 ----
  /** The seed, setting, kind and event of every m = 1 row over 2× with 50 or more events, by the year fired: the rows the
   *  ruling calls a defect to trace, whose worked examples are printed. */
  const defectTags = new Set<string>()
  for (const attr of ['fired', 'landing'] as const) {
    console.log(`## R.5${attr === 'fired' ? 'a' : 'b'} Q4: single kinds of year, by the year ${attr === 'fired' ? 'fired' : 'landed in'}\n`)
    console.log(
      attr === 'fired'
        ? 'Each settled rule year with a year after it to land in is filed under the kinds it is (a claim starting, a living person turning 65, the first required withdrawal, the first-death year, a survivor year; an ordinary year is none of them) and under the multiplier it opened with (m = 1 within a trillionth, m < 1, m > 1). Two parts of m = 1 are given apart: the years whose centre’s scale is still exactly 1 (no first-death restart has scaled it), and of those the years whose opening savings equal the entered pass’s to the bit (the two passes identical so far: the ruling’s own premise for m = 1, where the rate over its centre is the steady-market savings over the savings; a year can open at exactly m = 1 after the passes have parted, when a hold with nothing cuttable sets m back to 1). A cell is the events fired in such years per future-year, with the events and the future-years, and the rate over the ordinary year’s in the same split. Raises the level cap held back the year before (cap releases) are left out of the raise rate and given apart. "Neighbours" is the rate in the years next to a year of that kind and not of it, by the year fired. A row is marked where a kind with at least 50 events in an m ≠ 1 split reads over 2 times the ordinary rate in that split (the ruling’s reopen line), and where a kind reads over 2 times in any of the three m = 1 columns (the ruling’s "defect to trace"), its event count named.\n'
        : 'The same, with each event filed under the kind of the year it LANDS in (the year after the one that fired it) and the multiplier of the year that fired it; the years counted are the firing years, so "a claim starting" here means the year before a claim starts.\n',
    )
    const rows: string[][] = []
    const flags: string[] = []
    const defects: string[] = []
    for (const r of readings) {
      for (const k of GK) {
        const kt = rerunRows(r, k)?.kinds
        if (kt === undefined) continue
        const tab = kt[attr]
        for (const kind of KINDS) {
          for (const dir of ['cut', 'raise'] as const) {
            const events = (x: KT) => (dir === 'cut' ? x.cuts : x.raises - x.released)
            const rate = (x: KT) => (x.years === 0 ? Number.NaN : events(x) / x.years)
            if (SPLITS.every((s) => ktOf(tab[kind], s).years === 0)) continue
            const cells = SPLITS.map((s) => {
              const x = ktOf(tab[kind], s)
              if (x.years === 0) return dash
              const o = rate(ktOf(tab.ordinary, s))
              const ratio = kind === 'ordinary' || !(o > 0) ? Number.NaN : rate(x) / o
              const atOne = s === 'eq' || s === 'eqA' || s === 'eqP'
              const mark = Number.isFinite(ratio) && ratio > 2 && (atOne || events(x) >= 50)
              if (mark) {
                const txt = `${r.key} ${KIND_LABEL[k]}, ${KIND_YEAR_LABEL[kind]}, ${dir}s, ${SPLIT_LABEL[s]}: ${pct(rate(x), 2)} (${n0(events(x))} in ${n0(x.years)}), ${ratio.toFixed(2)}× the ordinary ${pct(o, 2)}${atOne ? (events(x) >= 50 ? ' (50 or more events)' : ' (under 50 events)') : ''}`
                if (atOne) {
                  defects.push(txt)
                  if (attr === 'fired' && events(x) >= 50) defectTags.add(`${r.key}|${k}|${kind} ${dir}`)
                } else flags.push(txt)
              }
              return `${pct(rate(x), 2)} (${n0(events(x))} in ${n0(x.years)})${Number.isFinite(ratio) ? ` ${ratio.toFixed(2)}×` : ''}${mark ? ' **over 2×**' : ''}`
            })
            const nb = attr === 'fired' && kind !== 'ordinary' ? SPLITS.map((s) => {
              const x = ktOf(kt.neighbour[kind], s)
              return x.years === 0 ? dash : `${pct(rate(x), 2)} (${n0(events(x))} in ${n0(x.years)})`
            }).join('; ') : dash
            const rel = dir === 'raise' ? SPLITS.map((s) => n0(ktOf(tab[kind], s).released)).join(' / ') : dash
            rows.push([sn(r), KIND_LABEL[k], KIND_YEAR_LABEL[kind], `${dir}s`, ...cells, nb, rel])
          }
        }
      }
    }
    table(['Seed', 'Rule', 'Kind of year', 'Event', `${SPLIT_LABEL.eq}: rate (events in future-years) × ordinary`, SPLIT_LABEL.lt, SPLIT_LABEL.gt, `Of m = 1, ${SPLIT_LABEL.eqA.slice(7)}`, `Of those, ${SPLIT_LABEL.eqP.slice(7)}`, 'Neighbours, in the same five splits', 'Cap releases set apart, in the same five splits'], rows)
    printVerdicts([
      { line: `Q4’s reopen line, by the year ${attr === 'fired' ? 'fired' : 'landed in'} (a kind with at least 50 events in an m ≠ 1 split over 2× the ordinary rate)`, holds: flags.length === 0, worst: flags.length === 0 ? 'No such kind on any seed, either setting.' : '', fails: flags },
      { line: `Over 2× in the m = 1 split, by the year ${attr === 'fired' ? 'fired' : 'landed in'} (a defect to trace)`, holds: defects.length === 0, worst: defects.length === 0 ? 'None.' : '', fails: defects },
    ])
    // R5g's stand line reads Q4's line on the survivor years alone (the ruling's Q5).
    const survivorFlags = flags.filter((x) => x.includes(', a survivor year, '))
    printVerdicts([{ line: `R5g’s survivor line, by the year ${attr === 'fired' ? 'fired' : 'landed in'} (no survivor-year kind with at least 50 events in an m ≠ 1 split over 2× the ordinary rate)`, holds: survivorFlags.length === 0, worst: survivorFlags.length === 0 ? 'No such row on any seed, either setting.' : '', fails: survivorFlags }])
  }

  const eqChecked = readings.reduce((s, r) => s + GK.reduce((s2, k) => s2 + (rerunRows(r, k)?.eqPChecked ?? 0), 0), 0)
  const eqOff = readings.reduce((s, r) => s + GK.reduce((s2, k) => s2 + (rerunRows(r, k)?.eqPOff ?? 0), 0), 0)
  if (eqChecked > 0) console.log(`The ruling’s m = 1 premise, checked: in ${n0(eqChecked)} tested years with rails in the identical-passes split (every seed, both settings), the rule pass’s dollars differ from the entered pass’s, or the rate over its centre differs from the steady-market savings over the savings by more than a trillionth, in ${n0(eqOff)}.\n`)
  const exEq = readings.flatMap((r) => GK.flatMap((k) => (rerunRows(r, k)?.examplesEq ?? []).filter((x) => defectTags.has(`${r.key}|${k}|${x.slice(0, x.indexOf(':'))}`)).map((x) => `${KIND_LABEL[k]}: ${x}`)))
  if (exEq.length > 0) console.log(`Worked examples for the m = 1 rows over 2× with 50 or more events, by the year fired (the first two such events of each kind of year and event, per seed and setting; a cut or a raise fired at m = 1 with no restart scale, which may or may not be a year where the two passes are identical so far):\n${exEq.map((x) => `- ${x}`).join('\n')}\n`)

  // ---- The remedies' own counts (remedy arms only) ----
  if (readings.some((r) => r.arm === 'rem4' || r.arm === 'rem5' || r.arm === 'rem45')) {
    console.log('## R.7 The remedies’ own counts, and their costs\n')
    console.log(
      'Remedy 4 fires in a watched year covered at the multiplier after the hold, with that multiplier under 1 and the opening savings at or above the steady-market savings the year opened with; it sets m to 1 as the year’s result, a raise fired the same year undone or trimmed to 1. "Line 4’s years it did not set back" counts line 4’s own years (the trigger, as the line is worded) where m was not set to 1 that year: 0 by construction under remedy 4, and line 4’s whole count where remedy 4 is not planted. Remedy 5 holds back whole a raise whose landing year is covered at the full raised multiplier when m was at or over 1 before it, and trims to 1 such a raise from under 1 whose full size would cross 1; a raise that moved m keeps its raise flag and counts in the tallies, one held back whole does not. The lasting count, the futures with a year above the plan and the deepest year are the costs the remedies are read by.\n',
    )
    const deep1 = (d: Deepest | RuleDeepestRanOut | undefined, age0: number) => pickWords(d, (x) => `${pct(x.ratio)} at age ${age0 + x.year}`)
    table(
      ['Seed', 'Rule', 'Lasting (of 10)', 'Remedy 4: years it fired; futures; the worst year', 'Of those years, a raise fired the same year (undone or trimmed)', 'Line 4’s years it did not set back', 'Remedy 5: raises held back whole; futures; the worst year', 'Raises trimmed to 1', 'Raise events (the rows)', 'Futures with a year above the plan', 'The 1-in-10 deepest year'],
      readings.flatMap((r) =>
        GK.filter((k) => rerunRows(r, k) !== undefined).map((k) => {
          const u = r.rules[k]!
          const w = u.rows!
          const sum = (xs: readonly number[] | undefined) => (xs ?? []).reduce((a, x) => a + x, 0)
          const f = futuresOf(r, k)
          return [
            sn(r), KIND_LABEL[k], `${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)})`,
            `${n0(sum(w.restoreByYear))}; ${share(w.restoreFutures ?? 0, f)}; ${worstCell(r, worstYear(w.restoreByYear, w.ruleYearsByYear, f))}`,
            n0(w.restoreWithRaise ?? 0), n0(w.stuckNotRestored ?? 0),
            `${n0(sum(w.raiseHeldWholeByYear))}; ${share(w.raiseHeldFutures ?? 0, f)}; ${worstCell(r, worstYear(w.raiseHeldWholeByYear, w.ruleYearsByYear, f))}`,
            n0(w.raiseTrimmed ?? 0), n0(w.raiseEvents), share(u.many.futuresAbovePlan, u.futures), deep1(u.facts.deepest, r.age0),
          ]
        }),
      ),
    )
  }

  // ---- Run-outs re-read ----
  console.log('## R.6 The run-outs with no cut fired, re-read row by row (Q3’s population and its causes)\n')
  console.log('The futures that run out under the rule with no cut fired (the rows’ count, which equals the tallies’ count of run-outs with no cut first). Each is filed by what its rows show in the years whose rails’ age is under the cut’s age (80), first match wins: a cut was due and the gate held it back; else a year had no rails (by cause); else every such year had rails and its rate stayed at or under the upper rail. Then the highest reading against the upper rail in those years (the rate over the upper rail; in arm 4, the living-ratio test over its line), the futures whose entered run-out came before the cut’s age, those whose rate crossed the upper rail at or after the cut’s age, and the first person’s age at the run-out under the rule.\n')
  table(
    ['Seed', 'Rule', 'Run-outs with no cut fired', 'A cut held back by the gate', 'No rails before the age: run out as entered / steady savings gone / other', 'Neither (rails in every tested year before the age, rate at or under the upper rail; vacuous where no year was tested)', 'Futures with a tested year with rails before the age', 'Highest reading before the age: middle (lowest to highest)', 'Entered run-out before the cut’s age', 'Crossed the upper rail at or after the age', 'Age at the run-out: middle (youngest to oldest)'],
    readings.flatMap((r) =>
      GK.filter((k) => rerunRows(r, k)?.reread !== undefined).map((k) => {
        const w = rerunRows(r, k)!
        const rr = w.reread!
        const mr = sorted(rr.maxReadings)
        const ages = sorted(w.runOutNoCutAges)
        return [
          sn(r), KIND_LABEL[k], n0(rr.total), share(rr.withheld, rr.total), `${n0(rr.noRails['ran-out-as-entered'])} / ${n0(rr.noRails['no-steady-savings'])} / ${n0(rr.noRails['no-entered-dollars'] + rr.noRails['no-centre'])}`, share(rr.allUnder, rr.total), n0(mr.length),
          mr.length === 0 ? dash : `${quantile(mr, 0.5).toFixed(2)} (${mr[0]!.toFixed(2)} to ${mr.at(-1)!.toFixed(2)})`, n0(rr.enteredBeforeAge), n0(rr.crossedAfterAge), ages.length === 0 ? dash : `${quantile(ages, 0.5)} (${ages[0]} to ${ages.at(-1)})`,
        ]
      }),
    ),
  )
  console.log(`Seconds per seed: ${readings.map((r) => `${r.key} ${r.seconds.toFixed(0)}`).join(', ')}\n`)
}

/** The conventional median: the middle value, or the mean of the two middle values. */
const median2 = (xs: readonly number[]): number => {
  const s = sorted(xs)
  if (s.length === 0) return Number.NaN
  const h = Math.floor(s.length / 2)
  return s.length % 2 === 1 ? s[h]! : (s[h - 1]! + s[h]!) / 2
}

/** Q3: over the futures that run out with no cut first under the rebuilt rule, their median run-out age under it and
 *  under the letter arm (a future that lasts counts at its horizon's last age, the first person's). */
function printQ3(arm1: readonly U4SeedReading[], letter: readonly U4SeedReading[]): void {
  console.log('## Q3: run-outs that took no cut first, the rebuilt rule against the letter arm\n')
  console.log('The population is each seed’s futures that run out under the rebuilt rule with no cut first (no cut that changed spending and none the essentials stopped whole, the tallies’ count). Each such future’s run-out age (the first person’s age in the year the money runs out) is read under the rebuilt rule and, for the same future, under the letter arm; a future that lasts under the letter counts at the first person’s age in its last year with someone living. The median is the middle value, or the mean of the two middle values. The dissent wins on `borderline` or `budget` where the letter’s median is at least 2 years later; `retired` is reported only.\n')
  const rows: string[][] = []
  const wins: string[] = []
  for (const r1 of arm1) {
    const r3 = letter.find((x) => x.key === r1.key)
    if (r3 === undefined) continue
    for (const k of GK) {
      const a = r1.rules[k]
      const b = r3.rules[k]
      if (a?.depletion === undefined || a.cutsAny === undefined || b?.depletion === undefined || r1.lastAge === undefined) continue
      const pop: number[] = []
      for (let i = 0; i < a.depletion.length; i++) if (a.depletion[i] !== NEVER_DEPLETED && a.cutsAny[i] === 0) pop.push(i)
      const ageA = pop.map((i) => r1.age0 + a.depletion![i]!)
      const ageB = pop.map((i) => (b.depletion![i] === NEVER_DEPLETED ? r1.lastAge![i]! : r1.age0 + b.depletion![i]!))
      const lasts = pop.filter((i) => b.depletion![i] === NEVER_DEPLETED).length
      const outB = pop.map((i, j) => ({ out: b.depletion![i] !== NEVER_DEPLETED, j }))
      const later = outB.filter((x) => x.out && ageB[x.j]! > ageA[x.j]!).length
      const same = outB.filter((x) => x.out && ageB[x.j]! === ageA[x.j]!).length
      const earlier = outB.filter((x) => x.out && ageB[x.j]! < ageA[x.j]!).length
      const mA = median2(ageA)
      const mB = median2(ageB)
      const gap = mB - mA
      const judged = r1.key === 'borderline' || r1.key === 'budget'
      if (judged && gap >= 2) wins.push(`${r1.key} ${KIND_LABEL[k]}: ${gap.toFixed(1)} years`)
      rows.push([sn(r1), KIND_LABEL[k], n0(pop.length), Number.isFinite(mA) ? mA.toFixed(1) : dash, Number.isFinite(mB) ? mB.toFixed(1) : dash, Number.isFinite(gap) ? gap.toFixed(1) : dash, judged ? (gap >= 2 ? '**2 or more**' : 'under 2') : 'reported only', `${n0(lasts)}; ${n0(later)}; ${n0(same)}; ${n0(earlier)}`, `${pct(a.ruleSurvival, 2)} / ${pct(b.ruleSurvival, 2)}`])
    }
  }
  table(['Seed', 'Rule', 'Population (run out with no cut first, rebuilt rule)', 'Median run-out age, rebuilt rule', 'The same futures, letter arm', 'Gap (letter − rebuilt)', 'Against 2 years', 'The same futures under the letter: last; run out at a later age; at the same age; at an earlier age', 'Lasting, all futures: rebuilt / letter'], rows)
  console.log(
    wins.length === 0
      ? '- **Q3’s line: the dissent does not win.** The letter’s median is under 2 years later on `borderline` and on `budget`, both settings.\n'
      : `- **Q3’s line: the dissent wins** (the letter’s median at least 2 years later) on: ${wins.join('; ')}.\n`,
  )
}

/** One arm against the rebuilt rule: the counts, Q1's line 2, the survivor years' single kind (Q4's line), fact 4 and
 *  the deepest year (R5g's stand line reads arm 1 against arm 2 here). */
function printVs(arm1: readonly U4SeedReading[], other: readonly U4SeedReading[]): void {
  const label = ARM_LABEL[other[0]?.arm ?? 'built']
  console.log(`## The rebuilt rule (arm 1) against ${label}\n`)
  const rows: string[][] = []
  for (const r1 of arm1) {
    const r2 = other.find((x) => x.key === r1.key)
    if (r2 === undefined) continue
    for (const k of GK) {
      const a = r1.rules[k]
      const b = r2.rules[k]
      if (a === undefined || b === undefined) continue
      const l2 = (x: U4SeedReading, u: U4RuleReading) => {
        const w = worstYear(u.rows?.badCutByYear, u.rows?.ruleYearsByYear ?? [], futuresOf(x, k)).most
        return w === undefined ? 'none' : `year ${w.year}: ${n0(w.count)} (${pct(w.ofAll, 2)})${w.ofAll >= PER_100 ? ' **1% or more**' : ''}`
      }
      const surv = (u: U4RuleReading) => {
        const kt = u.rows?.kinds?.fired
        if (kt === undefined) return dash
        return (['cut', 'raise'] as const).map((dir) => SPLITS.map((s) => {
          const x = ktOf(kt.survivor, s)
          const o = ktOf(kt.ordinary, s)
          const ev = (y: KT) => (dir === 'cut' ? y.cuts : y.raises - y.released)
          if (x.years === 0 || o.years === 0 || ev(o) === 0) return `${dir}s ${SPLIT_LABEL[s]}: ${x.years === 0 ? dash : `${n0(ev(x))} in ${n0(x.years)}`}`
          const ratio = ev(x) / x.years / (ev(o) / o.years)
          return `${dir}s ${SPLIT_LABEL[s]}: ${ratio.toFixed(2)}× (${n0(ev(x))})${ratio > 2 && (s === 'eq' || s === 'eqA' || s === 'eqP' || ev(x) >= 50) ? ' **over 2×**' : ''}`
        }).join(', ')).join('; ')
      }
      const deep = (x: U4SeedReading, u: U4RuleReading) => pickWords(u.facts.deepest, (d) => `${pct(d.ratio)} at ${x.age0 + d.year}`)
      const cnt = (u: U4RuleReading) => `${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)}); cuts ${n0(u.many.futuresWithCut)} futures, raises ${n0(u.many.futuresWithRaise)}, a year above the plan ${n0(u.many.futuresAbovePlan)}`
      rows.push([sn(r1), KIND_LABEL[k], `${cnt(a)} / ${cnt(b)}`, `${l2(r1, a)} / ${l2(r2, b)}`, `arm 1: ${surv(a)}. This arm: ${surv(b)}`, `${share(a.facts.afterDeathCutFutures ?? 0, a.futures)} / ${share(b.facts.afterDeathCutFutures ?? 0, b.futures)}`, `${deep(r1, a)} / ${deep(r2, b)}`])
    }
  }
  table(['Seed', 'Rule', 'Lasting (of 10); futures with a cut, with a raise, with a year above the plan: arm 1 / this arm', 'Q1 line 2, result (i), the worst year: arm 1 / this arm', 'Survivor years against ordinary, by the year fired, each split (× and events)', 'Fact 4: futures with a cut landing in years 0 to 3: arm 1 / this arm', 'The 1-in-10 deepest year: arm 1 / this arm'], rows)
}

/** The letter arm's costs beside the rebuilt rule, on the seeds the letter ran on, read from the two arms' reading files
 *  alone (no run): the counts, the typical future's living spending against the plan by age, the events by the kind of
 *  year they fired in, the raises and cuts per future, and the deepest year. */
function printCosts(arm1: readonly U4SeedReading[], letter: readonly U4SeedReading[]): void {
  const pairs = letter.flatMap((r3) => {
    const r1 = arm1.find((x) => x.key === r3.key)
    return r1 === undefined ? [] : GK.filter((k) => r1.rules[k] !== undefined && r3.rules[k] !== undefined).map((k) => ({ r1, r3, k, a: r1.rules[k]!, b: r3.rules[k]! }))
  })
  const cnt = (s: number) => `${pct(s, 2)} (${ofTen(s)})`
  console.log('#### The counts\n')
  console.log('The share of futures that last, and the "of 10" the app would print from it. A lost future runs out under the rule and lasts as entered; a rescued one is the other way round.\n')
  table(
    ['Seed', 'Rule', 'Futures', 'As entered: lasting (of 10)', 'Rebuilt rule: lasting (of 10); lost / rescued', 'Letter: lasting (of 10); lost / rescued'],
    pairs.map(({ r1, k, a, b }) => [sn(r1), KIND_LABEL[k], n0(a.futures), cnt(a.enteredSurvival), `${cnt(a.ruleSurvival)}; ${n0(a.facts.lostFutures)} / ${n0(a.rescued)}`, `${cnt(b.ruleSurvival)}; ${n0(b.facts.lostFutures)} / ${n0(b.rescued)}`]),
  )
  console.log('#### The typical future’s living spending against the plan, by the first person’s age\n')
  console.log('`Distribution.rule`’s median, over the futures with someone living that year, of living spending under the rule over that year’s living spending as entered; a future that has run out stays in at what the rule was asking when the money ran out. The plan as entered is 100% by definition. The futures counted are the same in both arms (the same lifespans).\n')
  const AGES = [70, 75, 80, 85, 90] as const
  const at = (r: U4SeedReading, u: U4RuleReading, age: number) => {
    const y = age - r.age0
    return y < 0 || y >= u.medianRatioByYear.length ? undefined : { ratio: u.medianRatioByYear[y]!, living: u.livingCountByYear[y] ?? 0 }
  }
  table(
    ['Seed', 'Rule', ...AGES.map((age) => `Age ${age}: rebuilt / letter (futures)`)],
    pairs.map(({ r1, r3, k, a, b }) => [
      sn(r1), KIND_LABEL[k],
      ...AGES.map((age) => {
        const x = at(r1, a, age)
        const z = at(r3, b, age)
        if (x === undefined || z === undefined || x.living === 0) return dash
        const p = (v: number) => (v === RULE_NO_VALUE ? dash : pct(v))
        return `${p(x.ratio)} / ${p(z.ratio)} (${n0(x.living)})`
      }),
    ]),
  )
  console.log('#### Every cut and raise by the kind of year it fired in\n')
  console.log('U4.6’s classes, read the same way in both arms: every settled rule year of every future, filed under each kind it is (a claim starting, either living person turning 65, the first required withdrawal, the first-death year, a survivor year; "any of the first four"; an ordinary year is none of them). A cell is the events fired in such years per future-year, and that rate over the ordinary year’s. These are every event, not only a future’s first.\n')
  const rate = (c: ClassTally, n: number) => (c.years === 0 ? Number.NaN : n / c.years)
  const rows: string[][] = []
  for (const { r1, k, a, b } of pairs) {
    const ca = a.rows?.classes
    const cb = b.rows?.classes
    if (ca === undefined || cb === undefined) continue
    for (const c of CLASSES) {
      const cell = (cls: Record<ClassKey, ClassTally>, pick: (t: ClassTally) => number) => {
        const t = cls[c]
        if (t.years === 0) return dash
        const x = rate(t, pick(t))
        const o = rate(cls.ordinary, pick(cls.ordinary))
        return `${pct(x, 2)}${c === 'ordinary' || !(o > 0) ? '' : ` (${(x / o).toFixed(2)}×)`}`
      }
      rows.push([sn(r1), KIND_LABEL[k], CLASS_LABEL[c], `${n0(ca[c].years)} / ${n0(cb[c].years)}`, `${cell(ca, (t) => t.cuts)} / ${cell(cb, (t) => t.cuts)}`, `${cell(ca, (t) => t.raises)} / ${cell(cb, (t) => t.raises)}`])
    }
  }
  table(['Seed', 'Rule', 'Kind of year', 'Future-years: rebuilt / letter', 'Cut rate (× ordinary): rebuilt / letter', 'Raise rate (× ordinary): rebuilt / letter'], rows)
  console.log('#### Raises and cuts per future\n')
  console.log('From `Distribution.rule`’s per-future tallies: a raise and a cut count in the year they land, a cut only if it changed spending. "A year above the plan" is any year whose living spending under the rule is above the plan.\n')
  const tal = (u: U4RuleReading) => `${share(u.many.futuresWithRaise, u.futures)}; ${u.many.raisesMedian} (${u.many.raisesP90})`
  const cut = (u: U4RuleReading) => `${share(u.many.futuresWithCut, u.futures)}; ${u.many.cutsMedian} (${u.many.cutsP90})`
  table(
    ['Seed', 'Rule', 'Futures with a raise; raises per future, middle (1 in 10 most): rebuilt', 'The same: letter', 'Futures with a year above the plan: rebuilt / letter', 'Futures with a cut; cuts per future, middle (1 in 10 most): rebuilt', 'The same: letter'],
    pairs.map(({ r1, k, a, b }) => [sn(r1), KIND_LABEL[k], tal(a), tal(b), `${share(a.many.futuresAbovePlan, a.futures)} / ${share(b.many.futuresAbovePlan, b.futures)}`, cut(a), cut(b)]),
  )
  console.log('#### The deepest year at the 1-in-10 future\n')
  console.log('Each future’s lowest year of living spending under the rule against that year’s plan, up to the year it runs out; the futures ranked and the tenth taken (`reduceRuleFacts`’ own over all futures; the script’s over the futures that last). "none" means that future’s rule never asked for less than the plan.\n')
  const deep = (d: Deepest | RuleDeepestRanOut | undefined, age0: number) => pickWords(d, (x) => `${pct(x.ratio)} at age ${age0 + x.year}: $${n0(x.ruleLiving)} against $${n0(x.planLiving)}`)
  table(
    ['Seed', 'Rule', 'All futures: rebuilt', 'All futures: letter', 'Futures that last: rebuilt (how many)', 'Futures that last: letter (how many)'],
    pairs.map(({ r1, r3, k, a, b }) => [sn(r1), KIND_LABEL[k], deep(a.facts.deepest, r1.age0), deep(b.facts.deepest, r3.age0), `${deep(a.deepestLasting, r1.age0)} (${n0(a.lastingFutures)})`, `${deep(b.deepestLasting, r3.age0)} (${n0(b.lastingFutures)})`]),
  )
}

/** Q4's reopen line counted a second way, like for like (2026-12-11), by the year fired. The ruling's line holds each
 *  kind of plan-event year against every ordinary year in the same multiplier split; that pool mixes in years where the
 *  event cannot fire. Here both sides are only the years OPEN to the event (`likeKinds`), and the yardstick is the open
 *  years next to a year of that kind. Prints the rows either count marks, never the whole table. */
function printQ4Like(readings: readonly U4SeedReading[]): void {
  const commits = [...new Set(readings.map((r) => r.commit))].join(', ')
  console.log(`#### Q4 like for like: each kind of year against its open neighbouring years (arm 1, engine at ${commits})\n`)
  console.log(
    'By the year fired, on the same settled Guardrails years with a year after them to land in as R.5a. A year is **open to a cut** when the rule read rails that year, it is not the start year (where the rule anchors, so the rate is its centre and nothing can fire), the rails’ age (R5g) is under the cut’s age and R5n’s gate would let a cut through were one due (neither the watched year nor the landing year covered, and the both-due choice not holding it back). A year is **open to a raise** when the rule read rails, it is not the start year and the rails’ age is under the raise’s age. Every cut and every raise fired sits in a year open to it (the script stops if one does not), so the event counts are R.5a’s and only the years counted change. "Open neighbours" are the open years next to a year of that kind and not themselves of it, in the same future; "open ordinary" is the ordinary years that are open. Each year is filed under the multiplier it opened with, as in R.5a, and cap releases are left out of the raise rate as there. A row is printed where a kind has at least 50 events in the split and reads over 2 times: the ordinary rate as the ruling words it, or the open neighbours’ rate, or the open ordinary years’ rate; or where it has 50 events and its open neighbours fired none. A survivor year has no open neighbour (the only year of another kind next to one is the first-death year, where the rule starts again and reads no rails), so it is held against the open ordinary years alone, which still differ from it in how the multiplier got above 1. "m = 1, identical" is R.5a’s last column (the ruling’s "defect to trace" split).\n',
  )
  const LS = ['lt', 'gt', 'eqP'] as const
  const LS_LABEL: Record<(typeof LS)[number], string> = { lt: 'm < 1', gt: 'm > 1', eqP: 'm = 1, identical' }
  const rows: string[][] = []
  const worded: string[] = []
  const wordedDefect: string[] = []
  const overNb: string[] = []
  const noNb: string[] = []
  const overOrd: string[] = []
  const wordedThen = { over: 0, under: 0, none: 0, survivor: 0 }
  const defectThen = { over: 0, under: 0, none: 0, survivor: 0 }
  let eventGaps = 0
  for (const r of readings) {
    for (const k of GK) {
      const w = r.rules[k]?.rows
      const kt = w?.kinds
      const lk = w?.likeKinds
      if (kt === undefined || lk === undefined) continue
      for (const kind of KINDS) {
        if (kind === 'ordinary') continue
        for (const dir of ['cut', 'raise'] as const) {
          const events = (x: KT) => (dir === 'cut' ? x.cuts : x.raises - x.released)
          const rate = (x: KT) => (x.years === 0 ? Number.NaN : events(x) / x.years)
          const cell = (x: KT) => (x.years === 0 ? dash : `${pct(rate(x), 2)} (${n0(events(x))} in ${n0(x.years)})`)
          for (const s of LS) {
            const asWorded = ktOf(kt.fired[kind], s)
            const ordinary = ktOf(kt.fired.ordinary, s)
            const own = ktOf(lk[dir].own[kind], s)
            const nb = ktOf(lk[dir].neighbour[kind], s)
            const ordOpen = ktOf(lk[dir].own.ordinary, s)
            if (events(own) !== events(asWorded)) eventGaps++
            if (events(asWorded) < 50) continue
            const over = (a: KT, b: KT): number => (rate(b) > 0 ? rate(a) / rate(b) : Number.NaN)
            const wRatio = over(asWorded, ordinary)
            const nRatio = over(own, nb)
            const oRatio = over(own, ordOpen)
            const isWorded = wRatio > 2
            const isNb = nRatio > 2
            // A survivor year's only neighbour of another kind is the first-death year, which reads no rails: it has no
            // open neighbour by construction, so the neighbour yardstick says nothing about it either way.
            const hasNb = kind !== 'survivor'
            const isNone = hasNb && !(rate(nb) > 0)
            const isOrd = oRatio > 2
            if (!(isWorded || isNb || isNone || isOrd)) continue
            const tag = `${r.key} ${KIND_LABEL[k]}, ${KIND_YEAR_LABEL[kind]}, ${dir}s, ${LS_LABEL[s]}`
            const x = (v: number) => (Number.isFinite(v) ? `${v.toFixed(2)}×` : dash)
            const then = s === 'eqP' ? defectThen : wordedThen
            if (isWorded) {
              ;(s === 'eqP' ? wordedDefect : worded).push(`${tag}: ${x(wRatio)}`)
              if (!hasNb) then.survivor++
              else if (isNone) then.none++
              else if (isNb) then.over++
              else then.under++
            }
            if (isNb) overNb.push(`${tag}: ${x(nRatio)} (${n0(events(own))} in ${n0(own.years)} against ${n0(events(nb))} in ${n0(nb.years)})`)
            if (isNone) noNb.push(`${tag}: ${n0(events(own))} in ${n0(own.years)} against ${n0(events(nb))} in ${n0(nb.years)}`)
            if (isOrd) overOrd.push(`${tag}: ${x(oRatio)}`)
            rows.push([sn(r), KIND_LABEL[k], KIND_YEAR_LABEL[kind], `${dir}s`, LS_LABEL[s], cell(asWorded), `${x(wRatio)}${isWorded ? ' **over 2×**' : ''}`, cell(own), hasNb ? cell(nb) : 'no open neighbour', !hasNb ? dash : isNone ? 'none fired' : `${x(nRatio)}${isNb ? ' **over 2×**' : ''}`, cell(ordOpen), `${x(oRatio)}${isOrd ? ' **over 2×**' : ''}`])
          }
        }
      }
    }
  }
  table(['Seed', 'Rule', 'Kind of year', 'Event', 'Split', 'As the ruling words it: rate (events in years)', '× every ordinary year', 'Open years of that kind', 'Open neighbours', '× open neighbours', 'Open ordinary years', '× open ordinary'], rows)
  console.log(`Events in the open years of a kind against R.5a’s events for it: ${n0(eventGaps)} cells differ (every kind, event and split on every seed and setting).\n`)
  const survivor = (xs: readonly string[]) => xs.filter((x) => x.includes(', a survivor year, '))
  const notEq = (xs: readonly string[]) => xs.filter((x) => !x.endsWith(LS_LABEL.eqP) && !x.includes(`${LS_LABEL.eqP}:`))
  const eq = (xs: readonly string[]) => xs.filter((x) => x.includes(`${LS_LABEL.eqP}:`))
  const verdict = (line: string, fails: readonly string[]): Verdict => ({ line: `${line} (${n0(fails.length)} rows)`, holds: fails.length === 0, worst: fails.length === 0 ? 'No such row on any seed, either setting.' : '', fails: [...fails] })
  printVerdicts([
    verdict('Q4’s reopen line as the ruling words it, by the year fired (at least 50 events in an m ≠ 1 split, over 2× every ordinary year)', worded),
    verdict('The same line like for like (at least 50 events in an m ≠ 1 split, over 2× the open neighbours)', notEq(overNb)),
    verdict('A kind with at least 50 events in an m ≠ 1 split whose open neighbours fired none (no rate to hold it against)', notEq(noNb)),
    verdict('The same line against the open ordinary years (at least 50 events in an m ≠ 1 split, over 2×)', notEq(overOrd)),
    verdict('R5g’s survivor line against the open ordinary years, its only yardstick here (m ≠ 1; a survivor year has no open neighbour)', survivor(notEq(overOrd))),
    verdict('The m = 1 identical-passes rows over 2× every ordinary year with 50 or more events (the ruling’s "defect to trace")', wordedDefect),
    verdict('Those like for like (over 2× the open neighbours, m = 1 identical)', eq(overNb)),
    verdict('Those whose open neighbours fired none (m = 1 identical)', eq(noNb)),
    verdict('Those against the open ordinary years (m = 1 identical)', eq(overOrd)),
  ])
  console.log(`Of the ${n0(worded.length)} rows over the line as worded (m ≠ 1): ${n0(wordedThen.over)} are still over 2× against their open neighbours, ${n0(wordedThen.under)} are at or under 2×, ${n0(wordedThen.none)} have open neighbours that fired none, and ${n0(wordedThen.survivor)} are survivor-year rows, which have no open neighbour. Of the ${n0(wordedDefect.length)} m = 1 rows: ${n0(defectThen.over)} still over, ${n0(defectThen.under)} at or under, ${n0(defectThen.none)} with none fired, ${n0(defectThen.survivor)} survivor-year rows.\n`)
}

/** The re-registered restore (`--arm=rem4b`) against the rule as built: its own counts, build check B2, and the two
 *  harm lines that need no new replay (H4, the lasting count against the plan as entered; H5, no "of 10" count falls). */
function printRem4b(arm: readonly U4SeedReading[], built: readonly U4SeedReading[]): void {
  const armNames = [...new Set(arm.map((r) => r.arm ?? 'built'))].join(', ')
  const baseNames = [...new Set(built.map((r) => r.arm ?? 'built'))].join(', ')
  console.log(`#### ${armNames === 'rem4b' && baseNames === 'built' ? 'The restore as re-registered, against the rule as built' : `The arm \`${armNames}\` against the arm \`${baseNames}\` (the first column pair reads: the second arm named / the first)`} (engine at ${[...new Set(arm.map((r) => r.commit))].join(', ')})\n`)
  const sum = (xs: readonly number[] | undefined) => (xs ?? []).reduce((a, x) => a + x, 0)
  const rows: string[][] = []
  const h4: string[] = []
  const h5: string[] = []
  const RATCHET: Record<string, number> = { offtracktypical: 0.229, mortgage: 0.4315 }
  for (const r of arm) {
    const b = built.find((x) => x.key === r.key)
    for (const k of GK) {
      const u = r.rules[k]
      const w = u?.rows
      const ub = b?.rules[k]
      if (u === undefined || w === undefined || ub === undefined) continue
      const f = futuresOf(r, k)
      const tag = `${r.key} ${KIND_LABEL[k]}`
      if (ofTen(u.ruleSurvival) < ofTen(ub.ruleSurvival)) h5.push(`${tag}: ${ofTen(ub.ruleSurvival)} to ${ofTen(u.ruleSurvival)}`)
      const excepted = r.key === 'dip' || r.key === 'daterepeat'
      const floor = k === 'G0' && RATCHET[r.key] !== undefined ? RATCHET[r.key]! : u.enteredSurvival
      const short = u.ruleSurvival < floor - 1e-12
      if (short && !excepted) h4.push(`${tag}: ${pct(u.ruleSurvival, 2)} against ${pct(floor, 2)}`)
      rows.push([
        sn(r), KIND_LABEL[k],
        `${pct(ub.ruleSurvival, 2)} (${ofTen(ub.ruleSurvival)}) / ${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)})`,
        `${pct(u.enteredSurvival, 2)}${short ? (excepted ? ' (short; excepted)' : ' **short**') : ''}`,
        `${n0(sum(w.restoreByYear))}; ${share(w.restoreFutures ?? 0, f)}; ${worstCell(r, worstYear(w.restoreByYear, w.ruleYearsByYear, f))}`,
        n0(w.restoreMoved ?? 0), n0(w.restoreWithRaise ?? 0),
        `${n0(w.restoreAtScale ?? 0)}; ${n0(w.restoreAtScaleFutures ?? 0)}`,
        `${n0(w.stuckNotRestored ?? 0)} (${n0(w.stuckInDeathYear ?? 0)})`,
        `${n0(w.cutAfterRestore ?? 0)} (${n0(w.cutAfterRestoreAtScale ?? 0)})`,
        `${n0(ub.many.futuresAbovePlan)} / ${n0(u.many.futuresAbovePlan)}`,
      ])
    }
  }
  table(['Seed', 'Rule', 'Lasting (of 10): as built / with the restore', 'The plan as entered lasts', 'Restores: years; futures; the worst year', 'Of those years, m moved (it was under 1 after the rails)', 'A raise fired the same year (kept)', 'At a centre scale other than 1: years; futures', 'Line 4’s years with no restore (of them in the first-death year)', 'Cuts fired the year after a restore (after one at a scale other than 1)', 'Futures with a year above the plan: as built / with the restore'], rows)
  const v = (line: string, fails: readonly string[]): Verdict => ({ line: `${line} (${n0(fails.length)} rows)`, holds: fails.length === 0, worst: fails.length === 0 ? 'None on any seed, either setting.' : '', fails: [...fails] })
  console.log('Build check B2 (a year the restore’s test names never closes with m under 1) is read from the proof table: the replay sets the multiplier to at least 1 in every such year, and "Multiplier replayed" holds every row’s living spending taken over entered against it.\n')
  printVerdicts([
    v('H4 (skip on: lasting at or above the plan as entered on every seed but `dip` and `daterepeat`; skip off: `offtracktypical` at or above 22.90%, `mortgage` at or above 43.15%, every other seed but those two at or above as entered)', h4),
    v('H5 (no "of 10" count under the rule as built falls)', h5),
  ])
}

/**
 * H3 for one future on one rule (the restore arm's tree): each restore's future is run again with its own returns up to
 * and including the restore's year and the steady future's from the next year on, and that run is walked whole (the same
 * replay and proofs as the real one). Counted: a cut fired in any later year before the next restore.
 */
function h3Future(tlWritten: H3Tally, tlSteadyYear: H3Tally, years: readonly WalkYear[], run: SeedRun, kind: RuleKind, future: NamedFuture, rows: readonly LedgerYearRow[], ctx: FutureCtx): void {
  const restores = years.filter((y) => y.restored)
  if (restores.length === 0) return
  const { params } = run
  const steady = steadyFuture(params)
  const byT = new Map(rows.map((r) => [r.t, r]))
  // Reading (a), the method as written: the future's own returns through the restore's year. Reading (b): the restore
  // year's own return is the steady one too (its skip flags then read another return, so the proof leaves them out).
  const SKIP_FLAGS = RULE_EVENT.skip | RULE_EVENT.skipWithheld
  for (const rs of restores) for (const [tl, from, ownReturn] of [[tlWritten, rs.t + 1, true], [tlSteadyYear, rs.t, false]] as const) {
    const f2: NamedFuture = {
      stockZ: future.stockZ.map((z, u) => (u < from ? z : steady.stockZ[u]!)),
      bondZ: future.bondZ.map((z, u) => (u < from ? z : steady.bondZ[u]!)),
      longevityU: future.longevityU,
    }
    const what = `${run.key}, ${kind}, future ${ctx.p}, the steady-market replay after the restore in year ${rs.t}${ownReturn ? '' : ' (that year’s own return steady too)'}`
    const E2 = new Map(enteredRowsOf(params, f2, what).map((r) => [r.t, r]))
    const rows2 = ruleRowsOf(ruleOn(run, kind), f2, what).rows
    const enteredOut = [...E2.values()].find((r) => r.ranOut)
    const facts2 = ruleFutureFacts(params.people, ctx.offsets as Parameters<typeof ruleFutureFacts>[1], ctx.deaths as number[], ctx.horizon, enteredOut === undefined ? NEVER_DEPLETED : enteredOut.t)
    const acc2 = newRowsReading(params.maxHorizonYears, false)
    const years2: WalkYear[] = []
    WALK_SINK = years2
    try {
      walkRuleFuture(acc2, kind, { ...ctx, facts: facts2, entered: E2, ret: returnsOf(params, f2, ctx.horizon) }, rows2, [])
    } finally {
      WALK_SINK = undefined
    }
    tl.replays++
    const real = byT.get(rs.t)
    const again = rows2.find((r) => r.t === rs.t)
    const at2 = years2.find((y) => y.t === rs.t)
    const flagsOf = (r: LedgerYearRow): number => (r.ruleYear?.events ?? -1) & (ownReturn ? -1 : ~SKIP_FLAGS)
    const opensAlike = real !== undefined && again !== undefined && ledgerRowOpeningSavings(real) === ledgerRowOpeningSavings(again) && flagsOf(real) === flagsOf(again) && at2?.restored === true
    tl.proofBad += (opensAlike ? 0 : 1) + (acc2.gateMismatch ?? 0) + acc2.railsMismatch + (acc2.termsExactMismatch ?? 0)
    const later = years2.filter((y) => y.t > rs.t)
    const nextRestore = later.find((y) => y.restored)?.t ?? Number.POSITIVE_INFINITY
    const firstCut = later.find((y) => y.cut && y.t < nextRestore)
    const firstRaise = later.find((y) => y.raise && y.t < nextRestore)
    tl.restores++
    if (rs.moved) tl.moved++
    if (rs.atScale) tl.atScale++
    if (Number.isFinite(nextRestore)) tl.laterRestore++
    if (firstRaise !== undefined && (firstCut === undefined || firstRaise.t < firstCut.t)) tl.raiseFirst++
    if (firstCut !== undefined) {
      tl.withCut++
      if (rs.moved) tl.movedWithCut++
      if (rs.atScale) tl.atScaleWithCut++
      if (tl.examples.length < 4) {
        const c = rows2.find((r) => r.t === firstCut.t)
        tl.examples.push(`${what}: a cut fired in year ${firstCut.t} (${firstCut.t - rs.t} years on${rs.atScale ? '; the restore was at a centre scale other than 1' : ''}${rs.moved ? '' : '; the restore did not move the multiplier'}): that year's rate ${c?.ruleYear?.watchedRate} against rails ${builtRails(c?.ruleYear)?.lower}..${builtRails(c?.ruleYear)?.upper}, savings ${c === undefined ? '' : ledgerRowOpeningSavings(c)}, living spending taken ${c?.ruleYear?.livingTaken} of ${c?.ruleYear?.livingEntered} entered`)
      }
    }
  }
}

/** H3's tables (`--h3-print=<the restore arm's files, written with --h3>`): the method as written, then the reading with
 *  the restore year's own return steady too. */
function printH3(readings: readonly U4SeedReading[]): void {
  printH3Reading(readings, 'h3', 'H3, reading (a), the method as written: cuts in a steady-market replay after a restore (the future’s own returns through the restore’s year)')
  if (readings.some((r) => GK.some((k) => r.rules[k]?.rows?.h3s !== undefined))) printH3Reading(readings, 'h3s', 'H3, reading (b): the same with the restore year’s own return the steady one too')
}
function printH3Reading(readings: readonly U4SeedReading[], field: 'h3' | 'h3s', title: string): void {
  console.log(`#### ${title} (the engine at ${[...new Set(readings.map((r) => `${r.commit}, ${r.arm ?? 'built'}`))].join('; ')})\n`)
  const rows: string[][] = []
  let restores = 0
  let withCut = 0
  let atScale = 0
  let atScaleWithCut = 0
  let bad = 0
  const fails: string[] = []
  for (const r of readings) {
    for (const k of GK) {
      const h = r.rules[k]?.rows?.[field]
      if (h === undefined || h.restores === 0) continue
      restores += h.restores
      withCut += h.withCut
      atScale += h.atScale
      atScaleWithCut += h.atScaleWithCut
      bad += h.proofBad
      if (h.withCut / h.restores >= PER_100) fails.push(`${sn(r)} (${KIND_LABEL[k]}): ${n0(h.withCut)} of ${n0(h.restores)} (${pct(h.withCut / h.restores, 2)})`)
      rows.push([sn(r), KIND_LABEL[k], n0(h.restores), `${n0(h.withCut)} (${pct(h.withCut / h.restores, 2)})`, `${n0(h.movedWithCut)} of ${n0(h.moved)}`, `${n0(h.atScaleWithCut)} of ${n0(h.atScale)}`, n0(h.laterRestore), n0(h.raiseFirst), `${n0(h.replays)}; ${n0(h.proofBad)}`])
    }
  }
  table(['Seed', 'Rule', 'Restores replayed', 'A cut fired in a later year before the next restore', 'Of the restores that moved the multiplier', 'Of the restores at a centre scale other than 1', 'Replays with a later restore', 'Replays where a raise fired before any cut', 'Replays; proof failures (the restore year not opening alike, or the replay walk’s rails, flags or terms)'], rows)
  console.log(`- **H3 (cuts in a steady-market replay after a restore, under 1 in 100 restores): ${restores > 0 && withCut / restores < PER_100 && fails.length === 0 ? 'holds' : restores === 0 ? 'no restore to replay' : 'FAILS'}.** Over every seed and setting: ${n0(withCut)} of ${n0(restores)} restores (${restores > 0 ? pct(withCut / restores, 2) : dash}); at a centre scale other than 1: ${n0(atScaleWithCut)} of ${n0(atScale)}. Proof failures: ${n0(bad)}.${fails.length > 0 ? ` At or over the line on its own: ${fails.join('; ')}.` : ''}\n`)
  for (const r of readings) for (const k of GK) for (const x of r.rules[k]?.rows?.[field]?.examples ?? []) console.log(`- ${x}`)
  console.log('')
}

/** H2's table (`--h2=<the built restart's event files>;<the cushion-keeping restart's>`, each written with `--h2-out`):
 *  by future and year, the survivor-year cuts, raises and restores that fire under the first arm and not under the second. */
function printH2(aFiles: string, bFiles: string, futuresBySeed: ReadonlyMap<string, number>): void {
  const load = (files: string): Record<string, Partial<Record<RuleKind, H2Out>>> => Object.assign({}, ...files.split(',').map((f) => JSON.parse(readFileSync(f, 'utf8')) as Record<string, Partial<Record<RuleKind, H2Out>>>))
  const A = load(aFiles)
  const B = load(bFiles)
  const WHAT = [['cuts', 1], ['raises', 2], ['restores', 4]] as const
  console.log('#### H2: survivor-year events the death itself causes (fired under the restart as built, not under the cushion-keeping restart, same future and year)\n')
  const rows: string[][] = []
  const fails: string[] = []
  for (const key of Object.keys(A)) {
    for (const k of GK) {
      const a = A[key]?.[k]
      const bb = B[key]?.[k]
      if (a === undefined || bb === undefined) continue
      const keyOf = (e: readonly [number, number, number]) => `${e[0]}:${e[1]}`
      const mapA = new Map(a.events.map((e) => [keyOf(e), e[2]]))
      const mapB = new Map(bb.events.map((e) => [keyOf(e), e[2]]))
      const cells: string[] = []
      for (const [name, bit] of WHAT) {
        const onlyA = new Array<number>(a.pop.length).fill(0)
        let nA = 0
        let nB = 0
        let onlyATotal = 0
        let onlyBTotal = 0
        for (const e of a.events) {
          if ((e[2] & bit) === 0) continue
          nA++
          if (((mapB.get(keyOf(e)) ?? 0) & bit) === 0) {
            onlyA[e[1]]!++
            onlyATotal++
          }
        }
        for (const e of bb.events) {
          if ((e[2] & bit) === 0) continue
          nB++
          if (((mapA.get(keyOf(e)) ?? 0) & bit) === 0) onlyBTotal++
        }
        let worstT = -1
        let worstShare = 0
        for (let t = 0; t < onlyA.length; t++) {
          const pop = a.pop[t] ?? 0
          if (pop > 0 && onlyA[t]! / pop > worstShare) {
            worstShare = onlyA[t]! / pop
            worstT = t
          }
        }
        const worst = worstT < 0 ? 'none' : `year ${worstT}: ${n0(onlyA[worstT]!)} of the ${n0(a.pop[worstT]!)} futures in a survivor year then (${pct(worstShare, 2)}; ${pct(onlyA[worstT]! / (futuresBySeed.get(key) ?? Number.NaN), 2)} of all)`
        if (worstShare >= PER_100) fails.push(`\`${key}\` (${KIND_LABEL[k]}, ${name}): ${worst}`)
        cells.push(`${n0(nA)} / ${n0(nB)}; ${n0(onlyATotal)} / ${n0(onlyBTotal)}; ${worst}`)
      }
      rows.push([`\`${key}\``, KIND_LABEL[k], ...cells])
    }
  }
  table(['Seed', 'Rule', ...WHAT.map(([name]) => `Survivor-year ${name}: the first arm / the second; fired under one and not the other (first only / second only); the worst year of "first only"`)], rows)
  console.log(`- **H2 as worded (cuts, raises and restores that fire under the first arm and not the second, each under 1 in 100 of the futures in a survivor year, every year): ${fails.length === 0 ? 'holds' : 'FAILS'}.**${fails.length > 0 ? ` At or over the line: ${fails.join('; ')}.` : ' No year on any seed or setting reaches the line.'}\n`)
  // The lower reading (the verifier's, b9-80): until a future's first differing survivor-year event the two arms are on
  // the same dollar path (the multiplier moves only at an event), so a first-arm-only event in that first differing
  // year is the restart's alone. Later differences can be the other path's.
  const lowRows: string[][] = []
  const lowFails: string[] = []
  const lowTotals = WHAT.map(() => ({ total: 0, pairs: 0, of: 0 }))
  for (const key of Object.keys(A)) {
    for (const k of GK) {
      const a = A[key]?.[k]
      const bb = B[key]?.[k]
      if (a === undefined || bb === undefined) continue
      const byFuture = (x: H2Out): Map<number, Map<number, number>> => {
        const m = new Map<number, Map<number, number>>()
        for (const [p, t, bits] of x.events) {
          if (!m.has(p)) m.set(p, new Map())
          m.get(p)!.set(t, bits)
        }
        return m
      }
      const ma = byFuture(a)
      const mb = byFuture(bb)
      const by = WHAT.map(() => new Array<number>(a.pop.length).fill(0))
      for (const p of new Set([...ma.keys(), ...mb.keys()])) {
        const ya = ma.get(p) ?? new Map<number, number>()
        const yb = mb.get(p) ?? new Map<number, number>()
        for (const t of [...new Set([...ya.keys(), ...yb.keys()])].sort((x, y) => x - y)) {
          const xa = ya.get(t) ?? 0
          const xb = yb.get(t) ?? 0
          if (xa === xb) continue
          WHAT.forEach(([, bit], i) => {
            if ((xa & bit) !== 0 && (xb & bit) === 0) by[i]![t]!++
          })
          break
        }
      }
      const cells = WHAT.map(([name], i) => {
        const total = by[i]!.reduce((x, y) => x + y, 0)
        let worstT = -1
        let worstShare = 0
        for (let t = 0; t < by[i]!.length; t++) {
          const pop = a.pop[t] ?? 0
          if (pop > 0 && by[i]![t]! / pop > worstShare) {
            worstShare = by[i]![t]! / pop
            worstT = t
          }
        }
        const worst = worstT < 0 ? 'none' : `year ${worstT}: ${n0(by[i]![worstT]!)} of ${n0(a.pop[worstT]!)} (${pct(worstShare, 2)})`
        lowTotals[i]!.total += total
        lowTotals[i]!.of++
        if (worstShare >= PER_100) {
          lowTotals[i]!.pairs++
          lowFails.push(`\`${key}\` (${KIND_LABEL[k]}, ${name}): ${worst}`)
        }
        return `${n0(total)}; ${worst}`
      })
      lowRows.push([`\`${key}\``, KIND_LABEL[k], ...cells])
    }
  }
  console.log('#### H2, the lower reading: first-arm-only events in the first survivor year a future’s two arms differ\n')
  table(['Seed', 'Rule', ...WHAT.map(([name]) => `Survivor-year ${name}: the count; the worst year, of the futures in a survivor year then`)], lowRows)
  console.log(`- **H2 on the lower reading: ${lowFails.length === 0 ? 'holds' : 'FAILS'}.** ${WHAT.map(([name], i) => `${name}: ${n0(lowTotals[i]!.total)}, ${n0(lowTotals[i]!.pairs)} of ${n0(lowTotals[i]!.of)} seed-and-setting pairs at or over the line`).join('; ')}.${lowFails.length > 0 ? ` At or over the line: ${lowFails.join('; ')}.` : ''}\n`)
}

/** H1's tables (`--h1-print=<files written by --u4 --h1>`): each kind's step-removal count on each seed and setting, and
 *  the line's mechanical verdict. */
function printH1(readings: readonly U4SeedReading[]): void {
  const pair = (a: H1Pair, b: H1Pair, w: 'cut' | 'raise'): string => `${n0(a[w])} of ${n0(b[w])}`
  const fails: Record<H1Kind, string[]> = { ss: [], medicare: [], rmd: [] }
  let worstShare = 0
  let worstWhere = 'none'
  for (const w of ['cut', 'raise'] as const) {
    console.log(`#### H1: ${w === 'cut' ? 'cuts' : 'raises from at or above the plan (level-cap releases left out)'} that a plan event's own dollars alone fire\n`)
    const rows: string[][] = []
    for (const r of readings) {
      for (const k of GK) {
        const acc = r.rules[k]?.rows
        const h1 = acc?.h1
        if (acc === undefined || h1 === undefined) continue
        for (const kind of H1_KINDS) {
          const tl = h1[kind]
          if (tl.tested[w] === 0) continue
          const worst = worstYear(tl.aloneByYear[w], acc.ruleYearsByYear, futuresOf(r, k))
          const share = worst.most?.ofAll ?? 0
          if (share > worstShare) {
            worstShare = share
            worstWhere = `${sn(r)}, ${KIND_LABEL[k]}, ${H1_LABEL[kind]}, ${w === 'cut' ? 'cuts' : 'raises'}: ${worstCell(r, worst)}`
          }
          if (share >= PER_100) fails[kind].push(`${sn(r)} (${KIND_LABEL[k]}, ${w === 'cut' ? 'cuts' : 'raises'}): ${worstCell(r, worst)}`)
          rows.push([
            sn(r),
            KIND_LABEL[k],
            H1_LABEL[kind],
            n0(tl.tested[w]),
            `${n0(tl.alone[w])}${tl.tested[w] > 0 ? ` (${pct(tl.alone[w] / tl.tested[w], 2)})` : ''}`,
            worstCell(r, worst),
            `${pair(tl.aloneBySplit.lt, tl.testedBySplit.lt, w)}; ${pair(tl.aloneBySplit.eq, tl.testedBySplit.eq, w)}; ${pair(tl.aloneBySplit.gt, tl.testedBySplit.gt, w)}`,
            pair(tl.ownYear.alone, tl.ownYear.tested, w),
            H1_SINCE.map((s) => pair(tl.since[s].alone, tl.since[s].tested, w)).join('; '),
            pair(tl.aloneWithSkip, tl.testedWithSkip, w),
            `${pair(tl.aloneAfterRestart, tl.testedAfterRestart, w)}; ${pair(tl.aloneSurvivor, tl.testedSurvivor, w)}`,
            `${n0(tl.noRails[w])}; ${n0(tl.ranOut[w])}`,
            w === 'raise' ? n0(tl.aloneLevelOnly) : dash,
          ])
        }
      }
    }
    table(
      ['Seed', 'Rule', 'The plan event switched off', 'Fired in a year it is in force (tested)', 'Of those, do not fire without its dollars', 'The worst year', 'By the multiplier the year opened with: under 1; at 1; over 1', 'In the event’s own start year', 'By years since its first year: 0; 1 to 5; 6 on', 'With a skip taken the same year', 'After a first-death restart; in a survivor year', 'Of the "do not fire": no rails without the dollars; and, never counted there, the money runs out that year without them', 'Of the "do not fire" raises: stopped without the dollars by the level line alone (the rate still under the centre’s own lower rail)'],
      rows,
    )
  }
  let runs = 0
  for (const r of readings) for (const k of GK) for (const kind of H1_KINDS) runs += r.rules[k]?.rows?.h1?.[kind].runs ?? 0
  console.log(`Switched-off runs, each proven to open its year as the real run did with the switched-off figure gone: ${n0(runs)}.\n`)
  console.log(`- **H1 (in every year, the futures with a cut, or with a raise from at or above the plan that is not a level-cap release, that one kind of plan event's own dollars alone fire: under 1 in 100 of the seed's futures): ${H1_KINDS.every((kind) => fails[kind].length === 0) ? 'holds' : 'FAILS'}.** The worst year anywhere: ${worstWhere}.`)
  for (const kind of H1_KINDS) console.log(`  - ${H1_LABEL[kind]}: ${fails[kind].length === 0 ? 'under the line on every seed and setting.' : `at or over the line on ${fails[kind].join('; ')}.`}`)
  console.log('')
  printH1Readings(readings)
  console.log('#### H1: worked rows (up to three a kind, event and seed), to read against the engine\n')
  for (const r of readings) for (const k of GK) for (const kind of H1_KINDS) for (const x of r.rules[k]?.rows?.h1?.[kind].examples ?? []) console.log(`- ${H1_LABEL[kind]} switched off; ${x}`)
  console.log('')
}

/** H1 under the three readings the verifier asked for (b9-81), each alone and all together. A reading leaves out the
 *  "does not fire" events of the classes it names: 1 the kind was already in force in the future's anchor year; 2 a raise
 *  the level line alone stops; 4 a switched-off year with no rails (counted with the run-outs). */
const H1_READINGS = [
  ['As H1 was worded', 0],
  ['Kinds already in force at the anchor set apart', 1],
  ['Level-line raises set apart', 2],
  ['Years with no rails counted with the run-outs', 4],
  ['All three', 7],
] as const
function printH1Readings(readings: readonly U4SeedReading[]): void {
  if (!readings.some((r) => GK.some((k) => H1_KINDS.some((kind) => r.rules[k]?.rows?.h1?.[kind].aloneByClass !== undefined)))) return
  const kept = (tl: H1Tally, w: 'cut' | 'raise', drop: number): number[] => {
    const cls = tl.aloneByClass![w]
    const out = new Array<number>(cls[0]!.length).fill(0)
    for (let c = 0; c < 8; c++) if ((c & drop) === 0) for (let t = 0; t < out.length; t++) out[t]! += cls[c]![t]!
    return out
  }
  console.log('#### H1 under three more readings: seed-and-setting pairs with a year at or over the line, and the worst year\n')
  const rows: string[][] = []
  const failing: Set<string>[] = H1_READINGS.map(() => new Set<string>())
  for (const kind of H1_KINDS) {
    for (const w of ['cut', 'raise'] as const) {
      const cells: string[] = []
      H1_READINGS.forEach(([, drop], i) => {
        let pairs = 0
        let worst = 0
        let where = 'none'
        for (const r of readings) {
          for (const k of GK) {
            const acc = r.rules[k]?.rows
            const tl = acc?.h1?.[kind]
            if (acc === undefined || tl === undefined || tl.aloneByClass === undefined) continue
            const by = kept(tl, w, drop)
            if (drop === 0 && by.some((x, t) => x !== tl.aloneByYear[w][t])) throw new Error(`${r.key}, ${k}, ${kind}, ${w}: the classes do not add up to the as-worded count by year`)
            const wy = worstYear(by, acc.ruleYearsByYear, futuresOf(r, k))
            const sh = wy.most?.ofAll ?? 0
            if (sh >= PER_100) {
              pairs++
              failing[i]!.add(r.key)
            }
            if (sh > worst) {
              worst = sh
              where = `${sn(r)}, ${KIND_LABEL[k]}, year ${wy.most!.year}: ${n0(wy.most!.count)} futures, ${pct(sh, 2)}`
            }
          }
        }
        cells.push(`${n0(pairs)} (${where})`)
      })
      rows.push([H1_LABEL[kind], w === 'cut' ? 'cuts' : 'raises', ...cells])
    }
  }
  table(['The plan event switched off', 'Event', ...H1_READINGS.map(([name]) => `${name}: pairs at or over the line (the worst year anywhere)`)], rows)
  console.log(`Seeds with a year at or over the line for any kind, cuts or raises, either setting: ${H1_READINGS.map(([name], i) => `${name.toLowerCase()}: ${n0(failing[i]!.size)}${failing[i]!.size > 0 && failing[i]!.size <= 20 ? ` (${[...failing[i]!].map((x) => `\`${x}\``).join(', ')})` : ''}`).join('; ')}.\n`)
  console.log('#### H1’s totals by class, every seed and setting together\n')
  const tot: string[][] = []
  for (const kind of H1_KINDS) {
    for (const w of ['cut', 'raise'] as const) {
      let tested = 0
      let testedAnchor = 0
      let ranOut = 0
      const byClass = new Array<number>(8).fill(0)
      for (const r of readings) {
        for (const k of GK) {
          const tl = r.rules[k]?.rows?.h1?.[kind]
          if (tl === undefined || tl.aloneByClass === undefined) continue
          tested += tl.tested[w]
          testedAnchor += tl.atAnchor?.tested[w] ?? 0
          ranOut += tl.ranOut[w]
          for (let c = 0; c < 8; c++) byClass[c]! += tl.aloneByClass[w][c]!.reduce((a, x) => a + x, 0)
        }
      }
      const sumWhere = (hit: (c: number) => boolean): number => byClass.reduce((a, x, c) => (hit(c) ? a + x : a), 0)
      tot.push([
        H1_LABEL[kind], w === 'cut' ? 'cuts' : 'raises', n0(tested), n0(testedAnchor), n0(sumWhere(() => true)),
        n0(sumWhere((c) => (c & 1) !== 0)), w === 'raise' ? n0(sumWhere((c) => (c & 2) !== 0)) : dash, n0(sumWhere((c) => (c & 4) !== 0)), n0(byClass[0]!), n0(ranOut),
      ])
    }
  }
  table(['The plan event switched off', 'Event', 'Tested', 'Of those, the kind in force at the anchor', 'Do not fire without the dollars (as worded)', 'Of those: the kind in force at the anchor', 'Of those: a raise the level line alone stops', 'Of those: no rails without the dollars', 'Of those: none of the three', 'Never counted: the money runs out that year without them'], tot)
}

/**
 * R5t's two build checks (the fourth rails' council, Q4), from two sets of `--u4 --g1` reading files: the tree with the
 * give-back, and the same tree with it planted out (`--no-r5t`). G1: every future's money digest, the many-futures run
 * on the tax loop and the same run on the spine loop are equal across the two. G2: on the tree with the give-back, no
 * year's living spending is under the plan by more than its draw. Each side's own proofs (the terms to the bit, every
 * flag replayed) are printed beside them: they say each replay matched its tree.
 */
function printG1(withR: readonly U4SeedReading[], withoutR: readonly U4SeedReading[]): void {
  console.log('## R5t, the give-back: G1 and G2\n')
  const rows: string[][] = []
  const rows2: string[][] = []
  let g1Bad = 0
  let g2Bad = 0
  let proofsBad = 0
  let vacuous = 0
  const tot = { futures: 0, moneyEqual: 0, recordMoved: 0, cutYears: 0, gaveBackYears: 0, gaveBackDollars: 0, spineRan: 0, cells: 0 }
  for (const a of withR) {
    const b = withoutR.find((x) => x.key === a.key)
    if (b === undefined) throw new Error(`${a.key}: no reading in the second set`)
    for (const k of GK) {
      const wa = a.rules[k]?.rows
      const wb = b.rules[k]?.rows
      const ga = wa?.g12
      const gb = wb?.g12
      if (wa === undefined || wb === undefined || ga === undefined || gb === undefined) throw new Error(`${a.key}, ${k}: a reading with no G1 block (run with --g1)`)
      if (!ga.r5t || gb.r5t) throw new Error(`${a.key}, ${k}: the first set must be read on the tree with the give-back and the second with it planted out (--no-r5t)`)
      if (ga.money.length !== gb.money.length) throw new Error(`${a.key}, ${k}: the two sets read different numbers of futures`)
      const n = ga.money.length
      let moneyEqual = 0
      let recordMoved = 0
      let firstOff = -1
      for (let i = 0; i < n; i++) {
        if (ga.money[i] === gb.money[i]) moneyEqual++
        else if (firstOff < 0) firstOff = i
        if (ga.record[i] !== gb.record[i]) recordMoved++
      }
      const manyEqual = ga.manyMoney !== undefined && ga.manyMoney === gb.manyMoney
      const spineRan = ga.spineMoney !== undefined && gb.spineMoney !== undefined
      const spineEqual = spineRan && ga.spineMoney === gb.spineMoney
      const proofOf = (w: U4RowsReading): boolean => (w.termsExactMismatch ?? 0) === 0 && (w.termsMissing ?? 0) === 0 && (w.gateMismatch ?? 0) === 0 && w.railsMismatch === 0 && w.depletionAgree === w.futuresRead
      const proofs = proofOf(wa) && proofOf(wb)
      const g1 = moneyEqual === n && manyEqual && (!spineRan || spineEqual)
      if (!g1) g1Bad++
      if (ga.g2Fail > 0) g2Bad++
      if (!proofs) proofsBad++
      if (ga.gaveBackYears === 0) vacuous++
      tot.cells++
      tot.futures += n
      tot.moneyEqual += moneyEqual
      tot.recordMoved += recordMoved
      tot.cutYears += ga.cutYears
      tot.gaveBackYears += ga.gaveBackYears
      tot.gaveBackDollars += ga.gaveBackDollars
      if (spineRan) tot.spineRan++
      rows.push([
        sn(a),
        k === 'G' ? 'skip on' : 'skip off',
        n0(n),
        `${n0(moneyEqual)}${firstOff >= 0 ? ` (first differing: future ${firstOff})` : ''}`,
        manyEqual ? 'equal' : 'DIFFERS',
        spineRan ? (spineEqual ? 'equal' : 'DIFFERS') : `not run: ${ga.spineRefused ?? gb.spineRefused ?? 'no reading'}`,
        n0(recordMoved),
        `${ga.manyRecord !== gb.manyRecord ? 'moved' : 'same'}; ${spineRan ? (ga.spineRecord !== gb.spineRecord ? 'moved' : 'same') : dash}`,
        `${n0(wa.termsChecked ?? 0)} / ${n0(wa.termsExactMismatch ?? 0)}; ${n0(wb.termsChecked ?? 0)} / ${n0(wb.termsExactMismatch ?? 0)}`,
        `${n0(wa.gateChecked ?? 0)} / ${n0(wa.gateMismatch ?? 0)}; ${n0(wb.gateChecked ?? 0)} / ${n0(wb.gateMismatch ?? 0)}`,
        g1 && proofs ? 'holds' : 'FAILS',
      ])
      rows2.push([
        sn(a),
        k === 'G' ? 'skip on' : 'skip off',
        n0(ga.cutYears),
        `${n0(ga.g2Fail)}; ${n0(gb.g2Fail)}`,
        `${n0(ga.gaveBackYears)}; ${n0(gb.gaveBackYears)}`,
        ga.coveredAtPlanYears === undefined ? dash : `${n0(ga.coveredAtPlanYears)} / ${n0(ga.coveredAtPlanCutYears ?? 0)}`,
        `${n0(ga.gaveBackFutures)}`,
        `$${n0(ga.gaveBackDollars)}`,
        `${n0(ga.underPlanYears)}; ${n0(gb.underPlanYears)}`,
        `${n0(ga.underPlanNotKeptYears)} ($${n0(ga.underPlanNotKeptDollars)}); ${n0(gb.underPlanNotKeptYears)} ($${n0(gb.underPlanNotKeptDollars)})`,
        `${n0(ga.heldAskedYears)} / ${n0(ga.heldFlagYears)}; ${n0(gb.heldAskedYears)} / ${n0(gb.heldFlagYears)}`,
        ga.g2Fail === 0 ? 'holds' : 'FAILS',
      ])
      if (ga.g2Example !== undefined) console.log(`G2's first failing year: ${ga.g2Example}\n`)
    }
  }
  console.log('G1. A digest per future covers every field of every rule-track row except the four the record alone moves (spending, income not kept, living spending taken, the at-essentials flag), then the multiplier each rule year opened with. "With; without" pairs read the tree with the give-back first.\n')
  table(
    ['Seed', 'Setting', 'Futures read', 'Futures whose money is equal to the bit', 'The many-futures run, tax loop', 'The many-futures run, spine loop', 'Futures whose record moved', 'The reading’s record fields: tax loop; spine', 'Terms proof, rows / off (with; without)', 'Flags replayed, years / off (with; without)', 'G1'],
    rows,
  )
  console.log('\nG2 and what the give-back moved. "With; without" as above.\n')
  table(
    ['Seed', 'Setting', 'Years the multiplier asked for less than the plan', 'Of those, recorded deeper than the year’s draw (with; without)', 'Years the give-back’s formula bites (with; without)', 'Years income covers the plan whole / of those with the multiplier under the plan (with)', 'Futures with one', 'Dollars given back', 'Years under the plan (with; without)', 'Of those, with income not kept (with; without)', 'Years the multiplier asked past the cuttable dollars / flagged at the essentials (with; without)', 'G2'],
    rows2,
  )
  console.log(`\nTotals: ${n0(tot.cells)} seed-and-setting pairs, ${n0(tot.futures)} futures; money equal in ${n0(tot.moneyEqual)}; the record moved in ${n0(tot.recordMoved)}; ${n0(tot.cutYears)} years asked for less than the plan, the give-back bit in ${n0(tot.gaveBackYears)} of them and gave back $${n0(tot.gaveBackDollars)}; the spine loop ran on ${n0(tot.spineRan)} pairs.`)
  console.log(`\nG1 ${g1Bad === 0 && proofsBad === 0 ? 'HOLDS' : 'FAILS'} (${n0(g1Bad)} pairs with money that differs, ${n0(proofsBad)} with a proof off). G2 ${g2Bad === 0 ? 'HOLDS' : 'FAILS'} (${n0(g2Bad)} pairs with a year recorded deeper than its draw). The give-back never bit on ${n0(vacuous)} of ${n0(tot.cells)} pairs, where G1 is read on equal records.`)
}

/**
 * The final form's tables (`--final-print=<final-form files>[;<the rule as built's files>]`), from `--u4` reading files
 * written under `--arm=final` or `--arm=final-nr`: the proofs, the build checks the walk reads, every due move by its
 * outcome, and the reported figures. With a second set of files (the base: the rule as built's saved readings, or the
 * final form's when the first set is arm NR) it also judges H4 and H5 and lists the seeds whose lasting share fell.
 */
function printFinal(readings: readonly U4SeedReading[], base: readonly U4SeedReading[] | undefined): void {
  const arms = [...new Set(readings.map((r) => r.arm ?? 'built'))]
  for (const a of arms) if (a !== 'final' && a !== 'final-nr') throw new Error(`--final-print reads the final form's reading files; this one was read under --arm=${a}`)
  console.log(`#### ${arms.map((a) => ARM_LABEL[a as Arm]).join('; ')} (engine at ${[...new Set(readings.map((r) => r.commit))].join(', ')})\n`)
  const sum = (xs: readonly number[] | undefined) => (xs ?? []).reduce((a, x) => a + x, 0)
  const pair = (a: number, b: number) => `${n0(a)} / ${n0(b)}`

  console.log('##### The proofs: the walk’s second writing of the rule against every engine row\n')
  const proofs: string[][] = []
  const proofFails: string[] = []
  for (const r of readings) {
    for (const k of kindsOf(r)) {
      const u = r.rules[k]!
      const w = u.rows
      if (w === undefined) continue
      const tag = `${r.key} ${KIND_LABEL[k]}`
      const f = w.futuresRead
      const bad =
        w.depletionAgree !== f || w.tallyAgree !== f || w.rowsTallyAgree !== f || (w.termsExactMismatch ?? 0) !== 0 || (w.termsMissing ?? 0) !== 0 ||
        (k !== 'FC' && (w.railsMismatch !== 0 || (w.gateMismatch ?? 0) !== 0))
      if (bad) proofFails.push(`${tag}${w.fin?.testExample !== undefined ? ` (test: ${w.fin.testExample})` : ''}${w.gateExample !== undefined ? ` (flags: ${w.gateExample})` : ''}${w.termsExample !== undefined ? ` (terms: ${w.termsExample})` : ''}`)
      proofs.push([
        sn(r), KIND_LABEL[k], `${n0(f)} of ${n0(u.futures)}${w.limited ? ' (limited)' : ''}`,
        pair(w.depletionAgree, f), pair(w.tallyAgree, f), pair(w.rowsTallyAgree, f),
        k === 'FC' ? dash : `${n0(w.railsChecked)}; ${n0(w.railsMismatch)}; ${sci(w.railsMaxGap)}`,
        `${n0(w.termsChecked ?? 0)}; ${n0(w.termsExactMismatch ?? 0)}; ${n0(w.termsMissing ?? 0)}`,
        k === 'FC' ? dash : `${n0(w.gateChecked ?? 0)}; ${n0(w.gateMismatch ?? 0)}`,
        `${n0(w.mChecked)}; ${sci(w.mMaxGap)}`,
      ])
    }
  }
  table(
    ['Seed', 'Rule', 'Futures read one at a time (of the run’s)', 'Run-out year equals the many-futures run’s / futures', 'All 13 tallies equal / futures', 'Events counted from the rows equal the tallies / futures', 'The test: years whose x, two lines and level line equal the row’s to the bit; years that differ; the largest relative gap in x', 'The terms and the recorded spending: years checked; not equal to the bit; years with no terms', 'Every flag: years checked; years whose flag word differs', 'The multiplier against the living ratio: rows; the largest relative gap'],
    proofs,
  )
  printVerdicts([{ line: `The proofs (${n0(proofs.length)} rows)`, holds: proofFails.length === 0, worst: proofFails.length === 0 ? 'Every row agrees on every seed, each setting.' : '', fails: proofFails }])

  console.log('##### The build checks the walk reads (each is 0 where it holds)\n')
  const checks: string[][] = []
  const fails: Record<string, string[]> = { line1: [], b3: [], b6: [], b7: [], lb: [], death: [], g2: [], cent: [] }
  for (const r of readings) {
    for (const k of GK) {
      const w = r.rules[k]?.rows
      const fin = w?.fin
      if (w === undefined || fin === undefined) continue
      const tag = `${r.key} ${KIND_LABEL[k]}`
      const s1 = w.s1
      const line1 = s1 === undefined ? -1 : s1.watched.cut + s1.watched.skip + s1.strict.cut + s1.strict.skip
      const b3 = sum(w.coveredRaiseByYear)
      if (line1 !== 0) fails.line1!.push(`${tag}: ${n0(line1)}`)
      if (b3 !== 0) fails.b3!.push(`${tag}: ${n0(b3)}`)
      if (fin.b6Fail !== 0) fails.b6!.push(`${tag}: ${n0(fin.b6Fail)} (${fin.b6Example ?? ''})`)
      if (fin.b7Fail !== 0) fails.b7!.push(`${tag}: ${n0(fin.b7Fail)}`)
      if (fin.lbFail !== 0) fails.lb!.push(`${tag}: ${n0(fin.lbFail)} (${fin.lbExample ?? ''})`)
      if (fin.deathFired !== 0) fails.death!.push(`${tag}: ${n0(fin.deathFired)}`)
      if (fin.g2Fail !== 0) fails.g2!.push(`${tag}: ${n0(fin.g2Fail)}`)
      if (fin.flaggedUnderHalfCent !== 0) fails.cent!.push(`${tag}: ${n0(fin.flaggedUnderHalfCent)} (${fin.smallestExample ?? ''})`)
      checks.push([
        sn(r), KIND_LABEL[k],
        s1 === undefined ? 'not read' : `${n0(s1.taken.cut)} and ${n0(s1.taken.skip)}; ${n0(s1.watched.cut + s1.watched.skip)}; ${n0(s1.strict.cut + s1.strict.skip)}`,
        n0(b3),
        `${n0(fin.b6Checked)}; ${n0(fin.b6Fail)}`,
        `${n0(fin.b7Checked)}; ${n0(fin.b7Fail)}`,
        `${n0(fin.lbChecked)}; ${n0(fin.lbFail)}`,
        `${n0(fin.deathYears)}; ${n0(fin.deathFired)}`,
        `${n0(fin.g2Checked)}; ${n0(fin.g2Fail)}`,
        `${n0(fin.flaggedMoves)}; ${n0(fin.flaggedUnderHalfCent)}; ${n0(fin.flaggedUnderCent)}; ${fin.smallestFlagged < 0 ? dash : `$${fin.smallestFlagged.toFixed(4)}`}`,
        `${n0(fin.coveredAtPlanYears)}; ${n0(fin.coveredAtPlanCutYears)}`,
      ])
    }
  }
  table(
    ['Seed', 'Rule', 'Line 1: flagged cuts and skips; of them with the watched year covered; with the landing year covered with and without it', 'B3: raises from at or over the plan into a landing year still covered at the raised multiplier', 'B6 from the rows: neighbouring clean pairs; the multiplier moved with no move flagged', 'B7: taken cuts and skips into a year with living spending; left under its essentials share from at or above it', 'LB from the landing row: years with one move due and a row after; the flag and the landing record disagree', 'B-death: restart years; with a cut or a raise, fired or held back', 'G2: years the multiplier asks a cut; recorded deeper than the draw', 'Flagged moves; under half a cent; under one cent; the smallest', 'Years income covers at the plan; of them the multiplier asks a cut'],
    checks,
  )
  const v = (line: string, key: string): Verdict => ({ line, holds: fails[key]!.length === 0, worst: fails[key]!.length === 0 ? '0 on every seed, each setting.' : '', fails: fails[key]! })
  printVerdicts([
    v('Line 1 (no flagged cut or skip in a covered watched year, or into a landing year covered with and without it)', 'line1'),
    v('B3 (no raise leaves the multiplier over 1 going into a covered landing year)', 'b3'),
    v('B6 (the multiplier moves only by a taken cut, raise or skip, or by the bound), as far as the rows alone show it', 'b6'),
    v('B7 (no taken cut or skip leaves the multiplier under the landing year’s essentials share from at or above it)', 'b7'),
    v('LB (the label law, both directions), on the landing rows', 'lb'),
    v('B-death (the restart year fires no cut and no raise)', 'death'),
    v('G2 (no Guardrails year records a cut deeper than its draw)', 'g2'),
    v('No flagged move changed its landing year’s record by under half a cent', 'cent'),
  ])

  console.log('##### Every due move, by what became of it (future-years)\n')
  const moves: string[][] = []
  for (const r of readings) {
    for (const k of GK) {
      const fin = r.rules[k]?.rows?.fin
      if (fin === undefined) continue
      const lower = (o: FinLowerMove) => `${n0(o.due)}: flagged ${n0(o.flagged)}; gate ${n0(o.gateWatched)}, ${n0(o.gateLanding)}, ${n0(o.gateBoth)}, ${n0(o.gateChoice)}; last year ${n0(o.lastYear)}; no living spending ${n0(o.noLiving)}; stopped whole ${n0(o.floorWhole)}; moved, no fall ${n0(o.movedNoFall)} (stopped part-way ${n0(o.floorPart)}; flagged, not taken ${n0(o.flaggedNotTaken)})`
      moves.push([
        sn(r), KIND_LABEL[k], lower(fin.cut), k === 'G' ? lower(fin.skip) : dash,
        `${n0(fin.raiseDue)}: flagged ${n0(fin.raiseFlagged)}; stopped whole at the plan ${n0(fin.raiseWholeR5s)}; moved, no rise ${n0(fin.raiseMovedNoRise)} (last year ${n0(fin.raiseMovedNoRiseLastYear)}); trimmed to the plan ${n0(fin.raiseTrimmedR5s)}`,
        `${n0(fin.years)}: ${n0(fin.yearsUnder)}, ${n0(fin.yearsAt)}, ${n0(fin.yearsOver)}`,
        `${n0(fin.underFloorYears)}; ${n0(fin.underFloorFutures)}; ${n0(fin.underFloorFlagged)}`,
      ])
    }
  }
  table(
    ['Seed', 'Rule', 'Cuts due: flagged; held by the gate (watched year covered, landing year, both, the both-due choice); taken in the last year; into no living spending; stopped whole by the landing year’s essentials share; moved the multiplier with no cent of fall', 'Skips due, the same', 'Raises due', 'Settled years: the multiplier under 1, at 1, over 1', 'Years opened with the multiplier under the year’s own essentials share; futures with one; of those years flagged at the essentials'],
    moves,
  )

  console.log('##### The reported figures (they clear nothing)\n')
  const rep: string[][] = []
  const h4: string[] = []
  const h5: string[] = []
  const fell: string[] = []
  const RATCHET: Record<string, number> = { offtracktypical: 0.229, mortgage: 0.4315 }
  for (const r of readings) {
    const b = base?.find((x) => x.key === r.key)
    for (const k of GK) {
      const u = r.rules[k]
      const w = u?.rows
      const fin = w?.fin
      if (u === undefined || w === undefined || fin === undefined) continue
      const ub = b?.rules[k]
      const tag = `${r.key} ${KIND_LABEL[k]}`
      const floor = k === 'G0' && RATCHET[r.key] !== undefined ? RATCHET[r.key]! : u.enteredSurvival
      const short = u.ruleSurvival < floor - 1e-12
      if (short) h4.push(`${tag}: ${pct(u.ruleSurvival, 2)} against ${pct(floor, 2)}`)
      if (ub !== undefined) {
        if (ofTen(u.ruleSurvival) < ofTen(ub.ruleSurvival)) h5.push(`${tag}: ${ofTen(ub.ruleSurvival)} to ${ofTen(u.ruleSurvival)}`)
        if (u.ruleSurvival < ub.ruleSurvival - 1e-12) fell.push(`${tag}: ${pct(ub.ruleSurvival, 2)} to ${pct(u.ruleSurvival, 2)} (${n0(Math.round((ub.ruleSurvival - u.ruleSurvival) * u.futures))} futures of ${n0(u.futures)})`)
      }
      const futures = futuresOf(r, k)
      const b4 = worstYear(w.stuckByYear, w.ruleYearsByYear, futures)
      rep.push([
        sn(r), KIND_LABEL[k],
        `${pct(u.enteredSurvival, 2)} (${ofTen(u.enteredSurvival)})${short ? ' **short**' : ''}`,
        ub === undefined ? `${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)})` : `${pct(ub.ruleSurvival, 2)} (${ofTen(ub.ruleSurvival)}) / ${pct(u.ruleSurvival, 2)} (${ofTen(u.ruleSurvival)})`,
        ub === undefined ? `${n0(u.many.futuresWithCut)}; ${n0(u.many.cutsTotal)}` : `${n0(ub.many.futuresWithCut)}; ${n0(ub.many.cutsTotal)} / ${n0(u.many.futuresWithCut)}; ${n0(u.many.cutsTotal)}`,
        ub === undefined ? `${n0(u.many.futuresWithRaise)}; ${n0(u.many.raisesTotal)}` : `${n0(ub.many.futuresWithRaise)}; ${n0(ub.many.raisesTotal)} / ${n0(u.many.futuresWithRaise)}; ${n0(u.many.raisesTotal)}`,
        k === 'G' ? (ub === undefined ? n0(u.many.skipsTotal) : `${n0(ub.many.skipsTotal)} / ${n0(u.many.skipsTotal)}`) : dash,
        `${ub === undefined ? '' : `${ub.facts.deepest === undefined ? dash : pickWords(ub.facts.deepest, (x) => pct(x.ratio, 2))} / `}${u.facts.deepest === undefined ? dash : pickWords(u.facts.deepest, (x) => pct(x.ratio, 2))}`,
        `${ub === undefined ? '' : `${n0(ub.many.futuresAtEssentials)} / `}${n0(u.many.futuresAtEssentials)}`,
        `${n0(sum(w.stuckByYear))}; ${worstCell(r, b4)}`,
        `${n0(fin.underPlanYears)}; ${n0(fin.underPlanNotKeptYears)}; $${n0(fin.underPlanNotKeptDollars)}`,
        `${ub === undefined ? '' : `${n0(ub.many.futuresAbovePlan)} / `}${n0(u.many.futuresAbovePlan)}`,
      ])
    }
  }
  const vs = base === undefined ? '' : ' (the base / this arm)'
  table(
    ['Seed', 'Rule', 'The plan as entered lasts (of 10)', `Lasting under the rule (of 10)${vs}`, `Futures with a counted cut; cuts${vs}`, `Futures with a raise; raises${vs}`, `Skips${vs}`, `The deepest year at the 1-in-10 future${vs}`, `Futures with a year at the essentials${vs}`, 'Line 4 (a covered watched year, the multiplier under 1, savings at or above the steady path): years; the worst year', 'Years under the plan; of them with income not kept; those dollars', `Futures with a year above the plan${vs}`],
    rep,
  )
  const hv = (line: string, f: readonly string[]): Verdict => ({ line: `${line} (${n0(f.length)} rows)`, holds: f.length === 0, worst: f.length === 0 ? 'None on any seed, either setting.' : '', fails: [...f] })
  const verdicts: Verdict[] = [hv('H4 (skip on: lasting at or above the plan as entered on every seed, no exception; skip off: `offtracktypical` at or above 22.90%, `mortgage` at or above 43.15%, every other seed at or above as entered)', h4)]
  if (base !== undefined) verdicts.push(hv('H5 (no "of 10" count falls against the base)', h5))
  printVerdicts(verdicts)
  if (base !== undefined) console.log(`Lasting share below the base (T-L's seeds and settings where the base is the rule as built): ${fell.length === 0 ? 'none' : fell.join('; ')}.\n`)
}

/**
 * Two trees' events side by side (`--ev-compare=<first tree's --ev-out files>;<second tree's> --ev-mode=…`), future by
 * future on the same draws. Until a future's first differing cut or raise the two trees are on the same dollar path,
 * so only that first differing year is read (the b9-80 verifier's lower reading).
 *  - `twoway` (the first tree is the final form with the restart, the second arm NR): in each future's first survivor
 *    year whose fired cuts or raises differ, the cuts and raises that fire with the restart only and without it only.
 *  - `r5g` (the first tree carries R5g's flip, the second the first person's age throughout): B-R5g. In each future's
 *    first year whose due cut or due raise differs, exactly one of the two ages must be under that rail's age.
 */
function printEv(aFiles: string, bFiles: string, mode: 'r5g' | 'twoway'): void {
  const load = (files: string): EvFile => {
    const out: EvFile = {}
    for (const f of files.split(',')) for (const [key, v] of Object.entries(JSON.parse(readFileSync(f, 'utf8')) as EvFile)) out[key] = { ...out[key], ...v }
    return out
  }
  const A = load(aFiles)
  const B = load(bFiles)
  const CUTS = RULE_EVENT.cut | RULE_EVENT.cutWithheld
  const RAISES = RULE_EVENT.raise | RULE_EVENT.raiseWithheld
  const order = [...DEFAULT_SEEDS] as string[]
  const rows: string[][] = []
  const fails: string[] = []
  for (const key of Object.keys(A).sort((x, y) => order.indexOf(x) - order.indexOf(y))) {
    for (const k of GK) {
      const fa = A[key]?.[k]
      const fb = B[key]?.[k]
      if (fa === undefined || fb === undefined) continue
      if (fa.length !== fb.length) throw new Error(`${key}, ${k}: the two sets hold different numbers of futures`)
      const maxT = 130
      const pop = new Array<number>(maxT).fill(0)
      const by = { cutA: new Array<number>(maxT).fill(0), cutB: new Array<number>(maxT).fill(0), raiseA: new Array<number>(maxT).fill(0), raiseB: new Array<number>(maxT).fill(0) }
      let withDeath = 0
      let differ = 0
      let ok = 0
      let exceptions = 0
      let other = 0
      let example = ''
      for (let i = 0; i < fa.length; i++) {
        const a = fa[i]!
        const b = fb[i]!
        const [sy, d, a1, a2] = a as [number, number, number, number]
        if (b[0] !== sy || b[1] !== d || b[2] !== a1 || b[3] !== a2) throw new Error(`${key}, ${k}, future ${i}: the two sets disagree on the future's facts`)
        const na = a.length - EV_HEAD
        const nb = b.length - EV_HEAD
        const code = (x: readonly number[], j: number, n: number): number => (j < n ? Math.max(0, x[EV_HEAD + j]!) : 0)
        const from = mode === 'twoway' ? Math.max(0, d - sy) : 0
        if (d >= 0 && d - sy < na) {
          withDeath++
          for (let j = Math.max(0, d - sy); j < na; j++) pop[sy + j]!++
        }
        if (mode === 'twoway' && d < 0) continue
        let first = -1
        for (let j = from; j < Math.max(na, nb); j++) {
          const ca = code(a, j, na)
          const cb = code(b, j, nb)
          const same = mode === 'twoway' ? (ca & (RULE_EVENT.cut | RULE_EVENT.raise)) === (cb & (RULE_EVENT.cut | RULE_EVENT.raise)) : (ca & CUTS) !== 0 === ((cb & CUTS) !== 0) && (ca & RAISES) !== 0 === ((cb & RAISES) !== 0)
          if (!same) {
            first = j
            break
          }
        }
        if (first < 0) continue
        differ++
        const t = sy + first
        const ca = code(a, first, na)
        const cb = code(b, first, nb)
        if (mode === 'twoway') {
          if ((ca & RULE_EVENT.cut) !== 0 && (cb & RULE_EVENT.cut) === 0) by.cutA[t]!++
          if ((cb & RULE_EVENT.cut) !== 0 && (ca & RULE_EVENT.cut) === 0) by.cutB[t]!++
          if ((ca & RULE_EVENT.raise) !== 0 && (cb & RULE_EVENT.raise) === 0) by.raiseA[t]!++
          if ((cb & RULE_EVENT.raise) !== 0 && (ca & RULE_EVENT.raise) === 0) by.raiseB[t]!++
        } else {
          const cutDiff = (ca & CUTS) !== 0 !== ((cb & CUTS) !== 0)
          const raiseDiff = (ca & RAISES) !== 0 !== ((cb & RAISES) !== 0)
          const oneUnder = (age: number): boolean => a2 >= 0 && d >= 0 && t >= d && a1 + t < age !== a2 + t < age
          for (const [diff, age] of [[cutDiff, RC.cutAge], [raiseDiff, RC.raiseAge]] as const) {
            if (!diff) continue
            if (oneUnder(age)) ok++
            else {
              exceptions++
              if (example === '') example = `future ${i}, year ${t}: first death ${d}, ages ${a1 + t} and ${a2 < 0 ? 'none' : a2 + t}, codes ${ca} and ${cb}`
            }
          }
          if (!cutDiff && !raiseDiff) other++
        }
      }
      const tot = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0)
      const worst = (xs: readonly number[]): string => {
        let best = -1
        for (let t = 0; t < maxT; t++) if (pop[t]! > 0 && xs[t]! > 0 && (best < 0 || xs[t]! / pop[t]! > xs[best]! / pop[best]!)) best = t
        return best < 0 ? dash : `year ${best}: ${n0(xs[best]!)} of ${n0(pop[best]!)} (${pct(xs[best]! / pop[best]!, 2)})`
      }
      if (mode === 'twoway') {
        rows.push([`\`${key}\``, KIND_LABEL[k], n0(fa.length), n0(withDeath), n0(differ), `${n0(tot(by.cutA))}; ${worst(by.cutA)}`, `${n0(tot(by.cutB))}; ${worst(by.cutB)}`, `${n0(tot(by.raiseA))}; ${worst(by.raiseA)}`, `${n0(tot(by.raiseB))}; ${worst(by.raiseB)}`])
      } else {
        if (exceptions > 0 || other > 0) fails.push(`${key} ${KIND_LABEL[k]}: ${n0(exceptions)} exceptions, ${n0(other)} first differences that are neither a due cut nor a due raise${example === '' ? '' : ` (${example})`}`)
        rows.push([`\`${key}\``, KIND_LABEL[k], n0(fa.length), n0(withDeath), n0(differ), n0(ok), n0(exceptions), n0(other)])
      }
    }
  }
  if (mode === 'twoway') {
    console.log('#### The two-way table: the final form with the restart against arm NR, in each future’s first survivor year whose fired cuts or raises differ\n')
    table(['Seed', 'Rule', 'Futures', 'With a first death in a rule year', 'Whose survivor years differ', 'Cuts with the restart only: all; the worst year (of the futures in a survivor year then)', 'Cuts without the restart only', 'Raises with the restart only', 'Raises without the restart only'], rows)
  } else {
    console.log('#### B-R5g: R5g’s flip against the first person’s age throughout, in each future’s first year whose due cut or due raise differs\n')
    table(['Seed', 'Rule', 'Futures', 'With a first death in a rule year', 'Whose due cuts or raises differ', 'Differing due moves in a year where exactly one of the two ages is under that rail’s age', 'Exceptions', 'First differences that are neither'], rows)
    printVerdicts([{ line: 'B-R5g', holds: fails.length === 0, worst: fails.length === 0 ? '0 exceptions on every seed, each setting.' : '', fails }])
  }
}

/**
 * H1p (`--ev-compare=<the plan's --ev-out files>;<the same with one kind switched off> --ev-mode=h1p --ev-kind=…`). Per
 * future, the first year whose fired cut, raise or skip differs between the plan and the plan without the kind. Counted
 * in that year: a cut that fires on one side only, and a raise that fires on one side only and is not a level-line
 * release (the other side's `x` is under the raise line too and its rate is not under the level line). The year's
 * denominator is the futures with the kind in force that year on the plan (for a loan, every future with a settled rule
 * year: the loan's own years are not read). The line: the four counts together under 1 in 100 in every year.
 */
function printH1p(aFiles: string, bFiles: string, kind: OffKind): void {
  const load = (files: string): EvFile => {
    const out: EvFile = {}
    for (const f of files.split(',')) for (const [key, v] of Object.entries(JSON.parse(readFileSync(f, 'utf8')) as EvFile)) out[key] = { ...out[key], ...v }
    return out
  }
  const A = load(aFiles)
  const B = load(bFiles)
  const forceBit = kind === 'ss' ? EV_BIT.ssInForce : kind === 'medicare' ? EV_BIT.medicareInForce : kind === 'rmd' ? EV_BIT.rmdInForce : 0
  const FIRED = RULE_EVENT.cut | RULE_EVENT.raise | RULE_EVENT.skip
  // `--ev-drop-no-rails` (the verifier's finding, b9-85): a first difference where either side's year has no rails is
  // left out and counted apart. Switching a kind off can leave a plan drawing nothing as entered, and a year with no
  // entered dollars has no rails, so its side cannot be tested: the difference is the switch's, not a decision's.
  const dropNoRails = process.argv.includes('--ev-drop-no-rails')
  const order = [...DEFAULT_SEEDS] as string[]
  const rows: string[][] = []
  const fails: string[] = []
  const maxT = 130
  const sum = { futures: 0, differ: 0, cutA: 0, cutB: 0, raiseA: 0, raiseB: 0, relA: 0, relB: 0, skipFirst: 0, noRails: 0, rowsRead: 0, rowsFailing: 0 }
  let worstAll: { readonly share: number; readonly cell: string; readonly where: string } | undefined
  for (const key of Object.keys(B).sort((x, y) => order.indexOf(x) - order.indexOf(y))) {
    for (const k of GK) {
      const fa = A[key]?.[k]
      const fb = B[key]?.[k]
      if (fa === undefined || fb === undefined) continue
      if (fa.length !== fb.length) throw new Error(`${key}, ${k}: the two sets hold different numbers of futures`)
      const zero = (): number[] => new Array<number>(maxT).fill(0)
      const denom = zero()
      const by = { cutA: zero(), cutB: zero(), raiseA: zero(), raiseB: zero(), all: zero() }
      const rel = { a: 0, b: 0, underA: 0, underB: 0, overA: 0, overB: 0 }
      let differ = 0
      let skipFirst = 0
      let noRailsFirst = 0
      for (let i = 0; i < fa.length; i++) {
        const a = fa[i]!
        const b = fb[i]!
        const sy = a[0]!
        if (b[0] !== sy || b[1] !== a[1]) throw new Error(`${key}, ${k}, future ${i}: the two sets disagree on the future's start year or first death`)
        const na = a.length - EV_HEAD
        const nb = b.length - EV_HEAD
        const code = (x: readonly number[], j: number, n: number): number => (j < n ? Math.max(0, x[EV_HEAD + j]!) : 0)
        for (let j = 0; j < na; j++) {
          const c = a[EV_HEAD + j]!
          if (c >= 0 && (forceBit === 0 || (c & forceBit) !== 0)) denom[sy + j]!++
        }
        for (let j = 0; j < Math.max(na, nb); j++) {
          const ca = code(a, j, na)
          const cb = code(b, j, nb)
          if ((ca & FIRED) === (cb & FIRED)) continue
          differ++
          if (dropNoRails && ((ca | cb) & RULE_EVENT.noRails) !== 0) {
            noRailsFirst++
            break
          }
          const t = sy + j
          let counted = false
          const cutA = (ca & RULE_EVENT.cut) !== 0 && (cb & RULE_EVENT.cut) === 0
          const cutB = (cb & RULE_EVENT.cut) !== 0 && (ca & RULE_EVENT.cut) === 0
          if (cutA) by.cutA[t]!++
          if (cutB) by.cutB[t]!++
          if (cutA || cutB) counted = true
          const raise = (mine: number, other: number, side: 'a' | 'b'): void => {
            if ((mine & RULE_EVENT.raise) === 0 || (other & RULE_EVENT.raise) !== 0) return
            const release = (other & EV_BIT.tested) !== 0 && (other & EV_BIT.underRaiseLine) !== 0 && (other & EV_BIT.underLevelLine) === 0
            if (release) rel[side]++
            else {
              if ((mine & EV_BIT.underPlan) !== 0) rel[side === 'a' ? 'underA' : 'underB']++
              else rel[side === 'a' ? 'overA' : 'overB']++
              by[side === 'a' ? 'raiseA' : 'raiseB'][t]!++
              counted = true
            }
          }
          raise(ca, cb, 'a')
          raise(cb, ca, 'b')
          if (counted) by.all[t]!++
          else if (!cutA && !cutB && ((ca ^ cb) & RULE_EVENT.raise) === 0) skipFirst++
          break
        }
      }
      const tot = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0)
      let worst = -1
      let failYears = 0
      for (let t = 0; t < maxT; t++) {
        if (denom[t]! === 0 || by.all[t]! === 0) continue
        if (by.all[t]! / denom[t]! >= 0.01) failYears++
        if (worst < 0 || by.all[t]! / denom[t]! > by.all[worst]! / denom[worst]!) worst = t
      }
      const worstCellH = worst < 0 ? dash : `year ${worst}: ${n0(by.all[worst]!)} of ${n0(denom[worst]!)} (${pct(by.all[worst]! / denom[worst]!, 2)}): cuts ${n0(by.cutA[worst]!)} with, ${n0(by.cutB[worst]!)} without; raises ${n0(by.raiseA[worst]!)} with, ${n0(by.raiseB[worst]!)} without`
      if (failYears > 0) fails.push(`${key} ${KIND_LABEL[k]}: ${n0(failYears)} years at or over 1 in 100; the worst ${worstCellH}`)
      sum.futures += fa.length
      sum.differ += differ
      sum.cutA += tot(by.cutA)
      sum.cutB += tot(by.cutB)
      sum.raiseA += tot(by.raiseA)
      sum.raiseB += tot(by.raiseB)
      sum.relA += rel.a
      sum.relB += rel.b
      sum.skipFirst += skipFirst
      sum.noRails += noRailsFirst
      sum.rowsRead++
      if (failYears > 0) sum.rowsFailing++
      if (worst >= 0 && (worstAll === undefined || by.all[worst]! / denom[worst]! > worstAll.share)) worstAll = { share: by.all[worst]! / denom[worst]!, cell: worstCellH, where: `\`${key}\`, ${KIND_LABEL[k]}` }
      rows.push([
        `\`${key}\``, KIND_LABEL[k], n0(fa.length), n0(differ),
        `${n0(tot(by.cutA))}; ${n0(tot(by.cutB))}`,
        `${n0(tot(by.raiseA))} (${n0(rel.underA)} from under the plan, ${n0(rel.overA)} from at or above it); ${n0(tot(by.raiseB))} (${n0(rel.underB)}, ${n0(rel.overB)})`,
        `${n0(rel.a)}; ${n0(rel.b)}`, n0(skipFirst), ...(dropNoRails ? [n0(noRailsFirst)] : []), n0(failYears), worstCellH,
      ])
    }
  }
  console.log(`#### H1p, the kind \`${kind}\` switched off from its first year to the horizon: each future's first differing fired cut, raise or skip${dropNoRails ? ' (a first difference with a no-rails side left out and counted apart)' : ''}\n`)
  table(['Seed', 'Rule', 'Futures', 'Whose fired moves differ', 'First difference a cut: only with the kind; only without it', 'First difference a raise that is not a level-line release: only with (from under the plan, from at or above it); only without', 'First difference a level-line release: only with; only without', 'First difference a skip alone', ...(dropNoRails ? ['First difference with a no-rails side (left out)'] : []), 'Years at or over 1 in 100', 'The worst year (of the futures with the kind in force then)'], rows)
  console.log(`Over every row read (${n0(sum.rowsRead)} rows, ${n0(sum.futures)} futures): fired moves differ in ${n0(sum.differ)}; a cut only with the kind ${n0(sum.cutA)}, only without ${n0(sum.cutB)}; a raise that is not a level-line release only with ${n0(sum.raiseA)}, only without ${n0(sum.raiseB)}; a level-line release only with ${n0(sum.relA)}, only without ${n0(sum.relB)}; a skip alone ${n0(sum.skipFirst)}${dropNoRails ? `; a no-rails side, left out ${n0(sum.noRails)}` : ''}. Rows with a year at or over 1 in 100: ${n0(sum.rowsFailing)}. The worst year: ${worstAll === undefined ? dash : `${worstAll.where}, ${worstAll.cell}`}.\n`)
  printVerdicts([{ line: `H1p, \`${kind}\` (under 1 in 100 in every year, every seed and setting)`, holds: fails.length === 0, worst: fails.length === 0 ? 'Under 1 in 100 in every year on every seed read.' : '', fails }])
}

// =============================================================================================
// T-L, the done-gate (the fourth rails' ruling; the record's "T-L, the done-gate: the method", b9-85)
// =============================================================================================

/**
 * T-L traces every future that lasts on the rule as built and runs out on the final form to its first differing
 * decision, and replays the future with that one decision reverted (the record's method holds every reading). Its
 * modes, in the order they run:
 *  - `--tl-plant-spec`: prints the planted hook ({@link TL_PLANT}) as the spec `plant.mjs` takes.
 *  - `--tl-lists=<final reading files>;<built reading files> --tl-out=<spec>`: the population and the controls, from
 *    the saved readings' run-out lists.
 *  - `--u4 --tl-spec=<spec> --tl-out=<dump> [--commit=<label>]`: each listed future run alone on the rule's ledger
 *    track and read through THE PLANTED HOOK (the run stops if the hook is not in the tree). One version of this
 *    script is copied into the frozen copy of the rule as built, so one writer makes both dumps.
 *  - `--tl-print=<final dump>;<built dump>[;<replay dump>[;<raw replay dump>[;<scale replay dump>]]]
 *    --tl-readings=<final files>;<built files> [--tl-out=<replay spec>] [--tl-out-raw=<raw replay spec>]
 *    [--tl-out-scale=<scale replay spec>]`: the proofs, each future's first differing decision and its kind, the replay
 *    lists, and (given the replays) the sufficiency tables and the second stage's (kinds 3 and 5 against the rule as
 *    built's hold write; kind 4's two tests of the restart's scale). A dump may be several files, comma-joined.
 */
const TL_PLANT: readonly { readonly anchor: string; readonly replacement: string }[] = [
  {
    anchor: '  const m = openRuleYear(state, rule, facts, t, opening, enteredExit)\n',
    replacement:
      '  const tl = (globalThis as { __TL?: { set?: { year: number; m: number }; setScale?: { year: number; scale: number }; facts?: unknown; m: number[]; delta: number[]; net: number[]; netU: number[]; living: number[]; cuttable: number[]; scale: number[]; steady: number[] } }).__TL // PLANT (T-L): the hook\n' +
      '  if (tl !== undefined && tl.set !== undefined && tl.set.year === t) state.m = tl.set.m // PLANT (T-L): the one write\n' +
      '  if (tl !== undefined && tl.setScale !== undefined && tl.setScale.year === t) state.centreScale = tl.setScale.scale // PLANT (T-L): the second stage’s one write\n' +
      '  const m = openRuleYear(state, rule, facts, t, opening, enteredExit)\n' +
      '  if (tl !== undefined) {\n    tl.facts = facts\n    tl.m[t] = m\n    tl.scale[t] = state.centreScale\n    tl.steady[t] = state.steadySavings\n  }\n',
  },
  {
    anchor: '  return Math.max(0, terms.netUnclamped + delta)\n',
    replacement:
      '  if (tl !== undefined) {\n    tl.delta[t] = delta\n    tl.net[t] = Math.max(0, terms.netUnclamped + delta)\n    tl.netU[t] = terms.netUnclamped\n    tl.living[t] = terms.living\n    tl.cuttable[t] = terms.cuttable\n  }\n' +
      '  return Math.max(0, terms.netUnclamped + delta)\n',
  },
]

/** How many futures of each control kind a row carries (run out on both rules; last on both). */
const TL_CONTROLS = 25

/** What the planted hook fills for one future. `set`, when given, is a sufficiency replay's one write (the multiplier a
 *  year opens with); `setScale` the second stage's (the scale a year opens with). */
interface TlHook {
  set?: { readonly year: number; readonly m: number }
  setScale?: { readonly year: number; readonly scale: number }
  facts?: RuleFutureFacts
  m: number[]
  delta: number[]
  net: number[]
  netU: number[]
  living: number[]
  cuttable: number[]
  scale: number[]
  steady: number[]
}
/** A year's hook figures as a dump holds them: a year the hook never filled reads `null` once written as JSON. */
type TlSeries = readonly (number | null)[]
/** The rule-track row of either tree (the final form's carries `test`, the rule as built's `rails`). */
interface TlRuleYear {
  readonly watchedRate: number
  readonly livingTaken?: number
  readonly livingEntered?: number
  readonly events: number
  readonly test?: { readonly x: number; readonly cutLine: number; readonly raiseLine: number; readonly levelLine: number }
  readonly rails?: { readonly upper: number; readonly lower: number }
}
interface TlFuture {
  readonly p: number
  /** The run-out year (−1 where the money lasts). */
  readonly dep: number
  readonly set?: { readonly year: number; readonly m: number }
  readonly setScale?: { readonly year: number; readonly scale: number }
  readonly facts: RuleFutureFacts
  readonly h: { readonly m: TlSeries; readonly delta: TlSeries; readonly net: TlSeries; readonly netU: TlSeries; readonly living: TlSeries; readonly cuttable: TlSeries; readonly scale: TlSeries; readonly steady: TlSeries }
  readonly rows: readonly { readonly t: number; readonly opening: number; readonly ranOut: boolean; readonly ry?: TlRuleYear }[]
}
/** A future alone; a future with one write of the multiplier `[p, year, m]`; or with one write of the scale. */
type TlItem = number | readonly [number, number, number] | readonly [number, number, number, 'scale']
type TlSpec = Record<string, Partial<Record<(typeof GK)[number], TlItem[]>>>
interface TlDump {
  readonly tree: string
  readonly plantedRule: string
  readonly rows: Record<string, Partial<Record<(typeof GK)[number], TlFuture[]>>>
}

/** The dump: every listed future of every listed row, run alone and read through the hook. */
function tlDump(runs: readonly SeedRun[], spec: TlSpec, tree: string): TlDump {
  const g = globalThis as { __TL?: TlHook }
  const out: TlDump = { tree, plantedRule: createHash('sha256').update(readFileSync('src/engine/spendingRule.ts')).digest('hex').slice(0, 8), rows: {} }
  for (const run of runs) {
    const { params, seed } = run
    const draws = buildDraws(seed, params.paths, params.maxHorizonYears, params.people.length)
    for (const kind of GK) {
      const list = spec[run.key]?.[kind]
      if (list === undefined) continue
      const t0 = Date.now()
      const ruleParams = ruleOn(run, kind)
      const futures: TlFuture[] = []
      for (const item of list) {
        const [p, setYear, setValue, what] = typeof item === 'number' ? [item, undefined, undefined, undefined] : item
        const future: NamedFuture = { stockZ: draws.stockZ[p]!, bondZ: draws.bondZ[p]!, longevityU: draws.longevityU[p]! }
        const hook: TlHook = { m: [], delta: [], net: [], netU: [], living: [], cuttable: [], scale: [], steady: [] }
        if (setYear !== undefined && setValue !== undefined) {
          if (what === 'scale') hook.setScale = { year: setYear, scale: setValue }
          else hook.set = { year: setYear, m: setValue }
        }
        g.__TL = hook
        let res: ReturnType<typeof ruleRowsOf>
        try {
          res = ruleRowsOf(ruleParams, future, `${run.key}, ${kind}, future ${p}`)
        } finally {
          g.__TL = undefined
        }
        if (hook.facts === undefined) throw new Error(`${run.key}, ${kind}, future ${p}: the T-L hook filled nothing. It is a planted edit (--tl-plant-spec prints it); plant it before a dump`)
        const dep = res.read.depletionYears[0]
        futures.push({
          p,
          dep: dep === undefined || dep === NEVER_DEPLETED ? -1 : dep,
          ...(hook.set !== undefined ? { set: hook.set } : {}),
          ...(hook.setScale !== undefined ? { setScale: hook.setScale } : {}),
          facts: hook.facts,
          h: { m: hook.m, delta: hook.delta, net: hook.net, netU: hook.netU, living: hook.living, cuttable: hook.cuttable, scale: hook.scale, steady: hook.steady },
          rows: res.rows.map((r) => ({ t: r.t, opening: ledgerRowOpeningSavings(r), ranOut: r.ranOut, ...(r.ruleYear !== undefined ? { ry: r.ruleYear as TlRuleYear } : {}) })),
        })
      }
      ;(out.rows[run.key] ??= {})[kind] = futures
      console.error(`[tl] ${run.key} ${kind}: ${futures.length} futures, ${((Date.now() - t0) / 1000).toFixed(1)} s`)
    }
  }
  return out
}

/** A row's three lists from the two saved readings, and whether it is one of the gate's rows (its lasting share fell). */
function tlRowLists(finalDep: readonly number[], builtDep: readonly number[]): { lost: number[]; outBoth: number[]; lastBoth: number[]; gate: boolean } {
  if (finalDep.length !== builtDep.length) throw new Error('the two readings hold different numbers of futures')
  const lost: number[] = []
  const outBoth: number[] = []
  const lastBoth: number[] = []
  let lastF = 0
  let lastB = 0
  finalDep.forEach((f, i) => {
    const b = builtDep[i]!
    if (f === NEVER_DEPLETED) lastF++
    if (b === NEVER_DEPLETED) lastB++
    if (b === NEVER_DEPLETED && f !== NEVER_DEPLETED) lost.push(i)
    else if (b !== NEVER_DEPLETED && f !== NEVER_DEPLETED && outBoth.length < TL_CONTROLS) outBoth.push(i)
    else if (b === NEVER_DEPLETED && f === NEVER_DEPLETED && lastBoth.length < TL_CONTROLS) lastBoth.push(i)
  })
  return { lost, outBoth, lastBoth, gate: lastF < lastB }
}

function tlSavedPairs(finalFiles: string, builtFiles: string): { key: string; kind: (typeof GK)[number]; finalDep: readonly number[]; builtDep: readonly number[] }[] {
  const built = new Map(loadU4(builtFiles).map((r) => [r.key, r]))
  const out: { key: string; kind: (typeof GK)[number]; finalDep: readonly number[]; builtDep: readonly number[] }[] = []
  for (const f of loadU4(finalFiles)) {
    for (const kind of GK) {
      const finalDep = f.rules[kind]?.depletion
      const builtDep = built.get(f.key)?.rules[kind]?.depletion
      if (finalDep === undefined || builtDep === undefined) throw new Error(`${f.key}, ${kind}: a saved reading carries no run-out list`)
      out.push({ key: f.key, kind, finalDep, builtDep })
    }
  }
  return out
}

/** `--tl-lists`: the spec of every row with a future that lasts as built and runs out on the final form. */
function tlLists(finalFiles: string, builtFiles: string): TlSpec {
  const spec: TlSpec = {}
  const rows: string[][] = []
  let gate = 0
  let apart = 0
  for (const { key, kind, finalDep, builtDep } of tlSavedPairs(finalFiles, builtFiles)) {
    const l = tlRowLists(finalDep, builtDep)
    if (l.lost.length === 0) continue
    ;(spec[key] ??= {})[kind] = [...l.lost, ...l.outBoth, ...l.lastBoth]
    if (l.gate) gate += l.lost.length
    else apart += l.lost.length
    rows.push([`\`${key}\``, KIND_LABEL[kind], l.gate ? 'yes' : 'no', n0(l.lost.length), `${l.outBoth.length}; ${l.lastBoth.length}`])
  }
  console.log('#### T-L: the futures traced, from the saved readings\n')
  table(['Seed', 'Rule', 'A gate row (its lasting share fell)', 'Last as built, run out on the final form', 'Controls: run out on both; last on both'], rows)
  console.log(`On the gate's rows: ${n0(gate)}. On the other rows: ${n0(apart)}.\n`)
  return spec
}

type TlKind = 'death' | 'noRails' | 'noRailsBuilt' | 'carried' | 'restart' | 'sameDue' | 'test' | 'none'
const TL_KINDS: readonly TlKind[] = ['death', 'noRails', 'noRailsBuilt', 'carried', 'restart', 'sameDue', 'test', 'none']
const TL_KIND_LABEL: Record<TlKind, string> = {
  death: '1. The death year',
  noRails: '2. No rails on the final form',
  noRailsBuilt: '2b. No rails on the rule as built only',
  carried: '3. The multipliers already differed',
  restart: '4. After a restart whose scale is not 1',
  sameDue: '5. The same move due, taken differently',
  test: '6. The test',
  none: 'No year of differing dollars',
}
const TL_FLAG_NAMES: readonly (readonly [number, string])[] = [
  [RULE_EVENT.cut, 'cut'],
  [RULE_EVENT.raise, 'raise'],
  [RULE_EVENT.skip, 'skip'],
  [RULE_EVENT.heldAtEssentials, 'at the essentials'],
  [RULE_EVENT.noRails, 'no rails'],
  [RULE_EVENT.reset, 'restart'],
  [RULE_EVENT.cutWithheld, 'cut held back'],
  [RULE_EVENT.skipWithheld, 'skip held back'],
  [RULE_EVENT.raiseWithheld, 'raise held back'],
]
const tlFlags = (events: number): string => {
  const names = TL_FLAG_NAMES.filter(([bit]) => has(events, bit)).map(([, n]) => n)
  return names.length === 0 ? 'none' : names.join(' + ')
}
const tlNum = (a: TlSeries, t: number): number => a[t] ?? 0
const tlRy = (f: TlFuture, t: number, where: string): TlRuleYear => {
  const ry = f.rows.find((r) => r.t === t)?.ry
  if (ry === undefined) throw new Error(`${where}: no rule-track row for year ${t}`)
  return ry
}

interface TlTrace {
  readonly key: string
  readonly kind: (typeof GK)[number]
  readonly gate: boolean
  readonly p: number
  /** The final form's run-out year. */
  readonly depF: number
  /** The first year the two rules' dollars on spending differ at the cent (−1: none); `s = u − 1` owns it. */
  readonly u: number
  /** The first year the multipliers differ by more than a float step, and the first year the nets differ at the cent. */
  readonly uM: number
  readonly uNet: number
  readonly tlKind: TlKind
  /** What each test called at year `s`: `a cut`, `a raise` or `nothing`. */
  readonly calledF: string
  readonly calledB: string
  /** The final form's flags against its own `x`, lines and level line at year `s` disagree (a proof; 0 expected). */
  readonly flagsOffX: boolean
  /** The final form's dollars on year `u` are above the rule as built's (it spends more there). */
  readonly more: boolean
  /** The value a replay writes (the rule as built's multiplier for year `u` after its own hold's write), and raw. */
  readonly write: number
  readonly raw: number
  readonly afterDeath: boolean
  /** The rule as built's hold wrote in its settle of year `s` (its multiplier into the year asked for less than the
   *  year's cuttable dollars allow), and, for kind 3, in the settle before the first year the multipliers differ. */
  readonly holdAtS: boolean
  readonly holdAtOrigin: boolean
  /** Kind 4 only (the second stage). The first-death year, the scale before it, the final form's `x` at year `s`
   *  read with that scale in the restart's place, what the test then calls, and whether that differs (test A's 4b). */
  readonly scale?: { readonly death: number; readonly before: number; readonly at: number; readonly x: number; readonly xWithout: number; readonly calledWithout: string; readonly turns: boolean }
  readonly line: string
}

/** One future's first differing decision (the record's readings 1, 2 and 4). */
function tlTrace(key: string, kind: (typeof GK)[number], gate: boolean, F: TlFuture, B: TlFuture, termsOff: { n: number }): TlTrace {
  const where = `${key}, ${kind}, future ${F.p}`
  const start = F.facts.startYear
  if (B.facts.startYear !== start || B.facts.firstDeathYear !== F.facts.firstDeathYear) throw new Error(`${where}: the two trees disagree on the start year or the first-death year`)
  const years = Math.min(F.h.m.length, B.h.m.length)
  let u = -1
  let uM = -1
  let uNet = -1
  for (let t = start; t < years; t++) {
    if (!Object.is(tlNum(F.h.netU, t), tlNum(B.h.netU, t)) || !Object.is(tlNum(F.h.living, t), tlNum(B.h.living, t)) || !Object.is(tlNum(F.h.cuttable, t), tlNum(B.h.cuttable, t))) termsOff.n++
    if (uM < 0 && Math.abs(tlNum(F.h.m, t) - tlNum(B.h.m, t)) > M_TOL) uM = t
    if (uNet < 0 && toCents(tlNum(F.h.net, t) - tlNum(B.h.net, t)) !== 0) uNet = t
    if (u < 0 && toCents(tlNum(F.h.delta, t) - tlNum(B.h.delta, t)) !== 0) u = t
  }
  const base = { key, kind, gate, p: F.p, depF: F.dep, u, uM, uNet }
  if (u < 0) return { ...base, tlKind: 'none', calledF: '', calledB: '', flagsOffX: false, more: false, write: 0, raw: 0, afterDeath: false, holdAtS: false, holdAtOrigin: false, line: `${where}: no year of differing dollars` }
  const s = u - 1
  if (s < start) throw new Error(`${where}: the dollars differ in the start year itself`)
  const ryF = tlRy(F, s, `${where} (final form)`)
  const ryB = tlRy(B, s, `${where} (as built)`)
  const evF = ryF.events
  const evB = ryB.events
  const death = F.facts.firstDeathYear
  const afterDeath = death !== undefined && s > death
  const g = RC_GUARDRAILS
  const age = ruleRailAge(F.facts, s)
  const cutF = has(evF, RULE_EVENT.cut | RULE_EVENT.cutWithheld)
  const raiseF = has(evF, RULE_EVENT.raise | RULE_EVENT.raiseWithheld)
  const cutB = has(evB, RULE_EVENT.cut | RULE_EVENT.cutWithheld)
  // The rule as built flags a raise only where it moved the multiplier; one R5s stopped whole carries no flag, so a
  // raise the built test called is read from its own rate and lower rail.
  const raiseB = has(evB, RULE_EVENT.raise) || (ryB.rails !== undefined && !cutB && age < g.raiseBeforeAge && ryB.watchedRate < ryB.rails.lower)
  const called = (cut: boolean, raise: boolean): string => (cut ? 'a cut' : raise ? 'a raise' : 'nothing')
  /** What the final form's test calls at year `s` on a given `x`, the year's own lines, rate and ages. */
  const callAt = (x: number, test: NonNullable<TlRuleYear['test']>): { cut: boolean; raise: boolean } => {
    const cut = age < g.cutBeforeAge && x > test.cutLine
    return { cut, raise: !cut && age < g.raiseBeforeAge && x < test.raiseLine && ryF.watchedRate < test.levelLine }
  }
  let flagsOffX = false
  if (ryF.test !== undefined) {
    const own = callAt(ryF.test.x, ryF.test)
    flagsOffX = own.cut !== cutF || own.raise !== raiseF
  } else if (cutF || raiseF) flagsOffX = true
  /** The rule as built's hold writes in its settle of year `t`: its multiplier into the year asks for less than the
   *  year's cuttable dollars allow (`heldAtEssentials` as built, on the hook's own figures). */
  const builtHoldWrote = (t: number): boolean => tlNum(B.h.living, t) > 0 && (tlNum(B.h.m, t) - 1) * tlNum(B.h.living, t) < -tlNum(B.h.cuttable, t)
  const mFs = tlNum(F.h.m, s)
  const mBs = tlNum(B.h.m, s)
  const tlKind: TlKind =
    s === death ? 'death'
    : has(evF, RULE_EVENT.noRails) ? 'noRails'
    : has(evB, RULE_EVENT.noRails) ? 'noRailsBuilt'
    : Math.abs(mFs - mBs) > M_TOL ? 'carried'
    : afterDeath && (tlNum(F.h.scale, s) !== 1 || tlNum(B.h.scale, s) !== 1) ? 'restart'
    : cutF === cutB && raiseF === raiseB ? 'sameDue'
    : 'test'
  const raw = tlNum(B.h.m, u)
  const L = tlNum(B.h.living, u)
  const X = tlNum(B.h.cuttable, u)
  const write = L > 0 && (raw - 1) * L < -X ? 1 - X / L : raw
  const money = (x: number) => x.toFixed(2)
  const origin = tlKind === 'carried' ? `; the multipliers first differ in year ${uM} (the settle before it: final ${tlFlags(tlRy(F, uM - 1, where).events)}, as built ${tlFlags(tlRy(B, uM - 1, where).events)})` : ''
  const line =
    `${where}: start ${start}, first death ${death ?? 'none'}, decision year ${s}, runs out in ${F.dep} on the final form. ` +
    `Final form: flags ${tlFlags(evF)}; m ${mFs.toFixed(6)} to ${tlNum(F.h.m, u).toFixed(6)}; ` +
    (ryF.test !== undefined ? `x ${ryF.test.x.toFixed(4)} against ${ryF.test.cutLine.toFixed(2)} and ${ryF.test.raiseLine.toFixed(2)}; rate ${pct(ryF.watchedRate, 2)} against the level line ${pct(ryF.test.levelLine, 2)}; ` : 'no test read; ') +
    `scale ${tlNum(F.h.scale, s).toFixed(6)}. As built: flags ${tlFlags(evB)}; m ${mBs.toFixed(6)} to ${raw.toFixed(6)}; ` +
    (ryB.rails !== undefined ? `rate ${pct(ryB.watchedRate, 2)} against rails ${pct(ryB.rails.lower, 2)} and ${pct(ryB.rails.upper, 2)}; ` : 'no rails read; ') +
    `scale ${tlNum(B.h.scale, s).toFixed(6)}. Year ${u}'s dollars on spending: final ${money(tlNum(F.h.delta, u))}, as built ${money(tlNum(B.h.delta, u))} (living as entered ${money(L)}); the replay writes ${write.toFixed(6)}${origin}`
  let scale: TlTrace['scale']
  if (tlKind === 'restart') {
    if (death === undefined || ryF.test === undefined) throw new Error(`${where}: a kind-4 decision with no first death or no test read`)
    const before = tlNum(F.h.scale, death)
    const at = tlNum(F.h.scale, s)
    const xWithout = (ryF.test.x * at) / before
    const without = callAt(xWithout, ryF.test)
    scale = { death, before, at, x: ryF.test.x, xWithout, calledWithout: called(without.cut, without.raise), turns: without.cut !== cutF || without.raise !== raiseF }
  }
  return { ...base, tlKind, calledF: called(cutF, raiseF), calledB: called(cutB, raiseB), flagsOffX, more: tlNum(F.h.delta, u) > tlNum(B.h.delta, u), write, raw, afterDeath, holdAtS: builtHoldWrote(s), holdAtOrigin: tlKind === 'carried' && builtHoldWrote(uM - 1), ...(scale !== undefined ? { scale } : {}), line }
}

/** `--tl-print`: the proofs, the traces and (given the replays) the sufficiency tables; returns the two replay specs. */
function tlPrint(files: string, readings: string): { spec: TlSpec; rawSpec: TlSpec; scaleSpec: TlSpec } {
  const [fFile, bFile, rFile, rawFile, scaleFile] = files.split(';')
  const [finalFiles, builtFiles] = readings.split(';')
  if (fFile === undefined || bFile === undefined || finalFiles === undefined || builtFiles === undefined) throw new Error('--tl-print=<final dump>;<built dump>[;<replay dump>[;<raw replay dump>]] needs --tl-readings=<final files>;<built files>')
  // A dump may come as several files (one per seed list, comma-joined); their rows are merged, rule by rule.
  const load = (f: string): TlDump => {
    const parts = f.split(',').map((file) => JSON.parse(readFileSync(file, 'utf8')) as TlDump)
    const rows: TlDump['rows'] = {}
    for (const part of parts) for (const [key, byKind] of Object.entries(part.rows)) rows[key] = { ...rows[key], ...byKind }
    return { tree: [...new Set(parts.map((x) => x.tree))].join(', '), plantedRule: [...new Set(parts.map((x) => x.plantedRule))].join(', '), rows }
  }
  const F = load(fFile)
  const B = load(bFile)
  const R = rFile === undefined ? undefined : load(rFile)
  const RAW = rawFile === undefined ? undefined : load(rawFile)
  const SCALE = scaleFile === undefined ? undefined : load(scaleFile)
  const byP = (d: TlDump | undefined, key: string, kind: (typeof GK)[number]): Map<number, TlFuture> => new Map((d?.rows[key]?.[kind] ?? []).map((f) => [f.p, f]))

  /** The hook's dollars against the row's own living spending taken: the year's recorded figure (R5t) rebuilt from them. */
  let hookYears = 0
  const hookOffRow = (f: TlFuture): number => {
    let off = 0
    for (const r of f.rows) {
      const taken = r.ry?.livingTaken
      const living = f.h.living[r.t]
      const delta = f.h.delta[r.t]
      const netU = f.h.netU[r.t]
      if (taken === undefined || living === null || living === undefined || delta === null || delta === undefined || netU === null || netU === undefined) continue
      hookYears++
      const recorded = delta < 0 ? Math.max(delta, Math.min(0, 0 - netU)) : delta
      if (!Object.is(taken, living + recorded)) off++
    }
    return off
  }

  const traces: TlTrace[] = []
  const proofRows: string[][] = []
  const spec: TlSpec = {}
  const rawSpec: TlSpec = {}
  const scaleSpec: TlSpec = {}
  const termsOff = { n: 0 }
  let depOff = 0
  let hookOff = 0
  for (const { key, kind, finalDep, builtDep } of tlSavedPairs(finalFiles, builtFiles)) {
    const l = tlRowLists(finalDep, builtDep)
    if (l.lost.length === 0) continue
    const fs = byP(F, key, kind)
    const bs = byP(B, key, kind)
    let offF = 0
    let offB = 0
    let hookF = 0
    let hookB = 0
    for (const p of [...l.lost, ...l.outBoth, ...l.lastBoth]) {
      const f = fs.get(p)
      const b = bs.get(p)
      if (f === undefined || b === undefined) throw new Error(`${key}, ${kind}: future ${p} is missing from a dump`)
      if (f.set !== undefined || b.set !== undefined) throw new Error(`${key}, ${kind}: future ${p}'s dump carries a write; the first two files are the unwritten runs`)
      if (f.dep !== finalDep[p]) offF++
      if (b.dep !== builtDep[p]) offB++
      hookF += hookOffRow(f)
      hookB += hookOffRow(b)
    }
    for (const p of l.lost) {
      const t = tlTrace(key, kind, l.gate, fs.get(p)!, bs.get(p)!, termsOff)
      traces.push(t)
      if (t.u >= 0) {
        ;((spec[key] ??= {})[kind] ??= []).push([p, t.u, t.write])
        if (!Object.is(t.raw, t.write)) ((rawSpec[key] ??= {})[kind] ??= []).push([p, t.u, t.raw])
        if (t.scale !== undefined) ((scaleSpec[key] ??= {})[kind] ??= []).push([p, t.scale.death + 1, t.scale.before, 'scale'])
      }
    }
    depOff += offF + offB
    hookOff += hookF + hookB
    proofRows.push([`\`${key}\``, KIND_LABEL[kind], l.gate ? 'yes' : 'no', n0(l.lost.length), `${l.outBoth.length}; ${l.lastBoth.length}`, `${offF}; ${offB}`, `${hookF}; ${hookB}`])
  }

  console.log(`#### T-L: the proofs of the two unwritten runs (the final form: ${F.tree}; the rule as built: ${B.tree})\n`)
  table(['Seed', 'Rule', 'A gate row', 'Traced futures', 'Controls: run out on both; last on both', 'Run-out years off the saved reading: final; as built', 'Years whose hook dollars miss the row’s living spending taken: final; as built'], proofRows)
  const flagsOff = traces.filter((t) => t.flagsOffX).length
  console.log(`Run-out years off: ${depOff}. Hook years off their row: ${hookOff} of ${n0(hookYears)} held. Years where the two trees' terms differ: ${termsOff.n}. Decisions whose final-form flags disagree with the row's own x, lines and level line: ${flagsOff}.\n`)

  // The replays: each future's verdict and its landing proofs.
  type Verdict = { readonly lasts: boolean; readonly dep: number }
  const verdictOf = (d: TlDump | undefined, t: TlTrace, want: number, off: { landed: number; dollars: number; prefix: number; missing: number }): Verdict | undefined => {
    if (d === undefined) return undefined
    const r = byP(d, t.key, t.kind).get(t.p)
    const f = byP(F, t.key, t.kind).get(t.p)!
    const b = byP(B, t.key, t.kind).get(t.p)!
    if (r === undefined) {
      off.missing++
      return undefined
    }
    if (r.set === undefined || r.set.year !== t.u || !Object.is(r.set.m, want) || !Object.is(tlNum(r.h.m, t.u), want)) off.landed++
    if (!Object.is(tlNum(r.h.delta, t.u), tlNum(b.h.delta, t.u))) off.dollars++
    for (let y = 0; y < t.u; y++) {
      if (!Object.is(tlNum(r.h.m, y), tlNum(f.h.m, y)) || !Object.is(tlNum(r.h.delta, y), tlNum(f.h.delta, y)) || !Object.is(tlNum(r.h.net, y), tlNum(f.h.net, y))) {
        off.prefix++
        break
      }
    }
    return { lasts: r.dep === NEVER_DEPLETED, dep: r.dep }
  }
  const offR = { landed: 0, dollars: 0, prefix: 0, missing: 0 }
  const offRaw = { landed: 0, dollars: 0, prefix: 0, missing: 0 }
  const traced = traces.filter((t) => t.u >= 0)
  const verdicts = new Map<TlTrace, Verdict | undefined>(traced.map((t) => [t, verdictOf(R, t, t.write, offR)]))
  const rawDiffer = traced.filter((t) => !Object.is(t.raw, t.write))
  const rawVerdicts = new Map<TlTrace, Verdict | undefined>(rawDiffer.map((t) => [t, verdictOf(RAW, t, t.raw, offRaw)]))
  if (R !== undefined) {
    console.log(`#### T-L: the replays' landing proofs (${R.tree})\n`)
    console.log(`Replays read: ${n0(traced.length - offR.missing)} of ${n0(traced.length)}. The written year does not open at the written value: ${offR.landed}. Its dollars differ from the rule as built's by a bit: ${offR.dollars}. A year before it differs from the unwritten run by a bit: ${offR.prefix}.`)
    if (RAW !== undefined) console.log(`The raw-value replays (${n0(rawDiffer.length)} futures whose two values differ): read ${n0(rawDiffer.length - offRaw.missing)}; landing off ${offRaw.landed}; dollars off ${offRaw.dollars}; an earlier year off ${offRaw.prefix}.`)
    console.log('')
  }

  const suff = (ts: readonly TlTrace[]): string => {
    if (R === undefined) return dash
    const v = ts.map((t) => verdicts.get(t)).filter((x): x is Verdict => x !== undefined)
    return `${n0(v.filter((x) => x.lasts).length)}; ${n0(v.filter((x) => !x.lasts).length)}`
  }
  const kindTable = (title: string, ts: readonly TlTrace[]): void => {
    console.log(`#### ${title}\n`)
    table(
      ['The first differing decision’s kind', 'Futures', 'The final form spends more in the first differing year; less', 'After a first death', 'The multipliers differ before the dollars do', 'The nets first differ in a later year', 'The one revert is sufficient; a compounded path'],
      TL_KINDS.map((k) => {
        const of = ts.filter((t) => t.tlKind === k)
        return [TL_KIND_LABEL[k], n0(of.length), k === 'none' ? dash : `${n0(of.filter((t) => t.more).length)}; ${n0(of.filter((t) => !t.more).length)}`, n0(of.filter((t) => t.afterDeath).length), n0(of.filter((t) => t.uM >= 0 && t.uM < t.u).length), n0(of.filter((t) => t.uNet !== t.u).length), k === 'none' ? dash : suff(of)]
      }).concat([['All', n0(ts.length), `${n0(ts.filter((t) => t.u >= 0 && t.more).length)}; ${n0(ts.filter((t) => t.u >= 0 && !t.more).length)}`, n0(ts.filter((t) => t.afterDeath).length), n0(ts.filter((t) => t.uM >= 0 && t.uM < t.u).length), n0(ts.filter((t) => t.u >= 0 && t.uNet !== t.u).length), suff(ts.filter((t) => t.u >= 0))]]),
    )
  }
  const pairTable = (title: string, ts: readonly TlTrace[]): void => {
    const of = ts.filter((t) => t.tlKind === 'test')
    const pairs = [...new Set(of.map((t) => `${t.calledF}|${t.calledB}`))].sort()
    console.log(`#### ${title}\n`)
    table(
      ['The final form’s test called', 'The built test called', 'Futures', 'The final form spends more in the first differing year; less', 'After a first death (both scales 1)', 'The one revert is sufficient; a compounded path'],
      pairs.map((pair) => {
        const [cf, cb] = pair.split('|')
        const sub = of.filter((t) => t.calledF === cf && t.calledB === cb)
        return [cf!, cb!, n0(sub.length), `${n0(sub.filter((t) => t.more).length)}; ${n0(sub.filter((t) => !t.more).length)}`, n0(sub.filter((t) => t.afterDeath).length), suff(sub)]
      }),
    )
  }
  const gateTs = traces.filter((t) => t.gate)
  const apartTs = traces.filter((t) => !t.gate)
  kindTable(`T-L, the gate's rows: ${n0(gateTs.length)} futures by their first differing decision`, gateTs)
  pairTable("T-L, the gate's rows: kind 6, the test, by what each test called", gateTs)
  kindTable(`T-L, the other rows (traced the same way, clearing nothing): ${n0(apartTs.length)} futures`, apartTs)
  pairTable('T-L, the other rows: kind 6, the test, by what each test called', apartTs)

  console.log('#### T-L by seed and rule: futures of each kind (with the replays: sufficient; compounded)\n')
  const rowKeys = [...new Set(traces.map((t) => `${t.key}|${t.kind}`))]
  table(
    ['Seed', 'Rule', 'A gate row', 'Futures', ...TL_KINDS.map((k) => TL_KIND_LABEL[k])],
    rowKeys.map((rk) => {
      const [key, kind] = rk.split('|') as [string, (typeof GK)[number]]
      const of = traces.filter((t) => t.key === key && t.kind === kind)
      return [`\`${key}\``, KIND_LABEL[kind], of[0]!.gate ? 'yes' : 'no', n0(of.length), ...TL_KINDS.map((k) => {
        const sub = of.filter((t) => t.tlKind === k)
        return sub.length === 0 ? '0' : R === undefined || k === 'none' ? n0(sub.length) : `${n0(sub.length)} (${suff(sub)})`
      })]
    }),
  )

  if (R !== undefined && rawDiffer.length > 0) {
    console.log('#### T-L: the futures whose raw value differs from the written one (the rule as built’s multiplier sat under the year’s essentials share)\n')
    const cell = (a: boolean | undefined, b: boolean | undefined): number => rawDiffer.filter((t) => verdicts.get(t)?.lasts === a && rawVerdicts.get(t)?.lasts === b).length
    table(
      ['Futures', 'Sufficient under both values', 'Under the written value only', 'Under the raw value only', 'Under neither'],
      [[n0(rawDiffer.length), RAW === undefined ? dash : n0(cell(true, true)), RAW === undefined ? dash : n0(cell(true, false)), RAW === undefined ? dash : n0(cell(false, true)), RAW === undefined ? dash : n0(cell(false, false))]],
    )
  }

  // Row by row: every future outside kind 6, and up to three of each kind-6 pair on each side of the verdict.
  console.log('#### T-L, row by row: every future whose first differing decision is not kind 6, and up to three of each kind-6 pair and verdict\n')
  const seen = new Map<string, number>()
  for (const t of traces) {
    const v = verdicts.get(t)
    const verdict = t.u < 0 ? '' : v === undefined ? ' [not replayed]' : v.lasts ? ' [the replay lasts: sufficient]' : ` [the replay runs out in ${v.dep}: a compounded path]`
    if (t.tlKind === 'test') {
      const k = `${t.gate}|${t.calledF}|${t.calledB}|${v?.lasts}`
      const n = seen.get(k) ?? 0
      if (n >= 3) continue
      seen.set(k, n + 1)
    }
    console.log(`- ${t.gate ? '' : '(not a gate row) '}${TL_KIND_LABEL[t.tlKind]}. ${t.line}.${verdict}`)
  }
  console.log('')

  // The second stage: kinds 3 and 5 by the rule as built's hold write, and kind 4's two tests.
  for (const [title, ts] of [["the gate's rows", gateTs], ['the other rows', apartTs]] as const) {
    const k3 = ts.filter((t) => t.tlKind === 'carried')
    const k5 = ts.filter((t) => t.tlKind === 'sameDue')
    console.log(`#### T-L, ${title}: kinds 3 and 5 against the rule as built's hold write\n`)
    table(
      ['Kind', 'Futures', 'The rule as built’s hold wrote in the settle read; it did not', 'Of those where it wrote: sufficient; compounded', 'Of those where it did not: sufficient; compounded'],
      [
        [TL_KIND_LABEL.carried + ' (the settle before the multipliers first differ)', n0(k3.length), `${n0(k3.filter((t) => t.holdAtOrigin).length)}; ${n0(k3.filter((t) => !t.holdAtOrigin).length)}`, suff(k3.filter((t) => t.holdAtOrigin)), suff(k3.filter((t) => !t.holdAtOrigin))],
        [TL_KIND_LABEL.sameDue + ' (the settle of the decision year)', n0(k5.length), `${n0(k5.filter((t) => t.holdAtS).length)}; ${n0(k5.filter((t) => !t.holdAtS).length)}`, suff(k5.filter((t) => t.holdAtS)), suff(k5.filter((t) => !t.holdAtS))],
      ],
    )
    for (const t of [...k3.filter((x) => !x.holdAtOrigin), ...k5.filter((x) => !x.holdAtS)]) console.log(`- Not the hold's write: ${TL_KIND_LABEL[t.tlKind]}. ${t.line}.`)
    console.log('')
  }

  const k4 = traces.filter((t) => t.scale !== undefined)
  const offScale = { landed: 0, prefix: 0, missing: 0 }
  const scaleVerdicts = new Map<TlTrace, Verdict | undefined>(
    k4.map((t) => {
      if (SCALE === undefined) return [t, undefined]
      const r = byP(SCALE, t.key, t.kind).get(t.p)
      const f = byP(F, t.key, t.kind).get(t.p)!
      const sc = t.scale!
      if (r === undefined) {
        offScale.missing++
        return [t, undefined]
      }
      if (r.setScale === undefined || r.setScale.year !== sc.death + 1 || !Object.is(r.setScale.scale, sc.before) || !Object.is(tlNum(r.h.scale, sc.death + 1), sc.before) || r.set !== undefined) offScale.landed++
      for (let y = 0; y <= sc.death; y++) {
        if (!Object.is(tlNum(r.h.m, y), tlNum(f.h.m, y)) || !Object.is(tlNum(r.h.delta, y), tlNum(f.h.delta, y)) || !Object.is(tlNum(r.h.net, y), tlNum(f.h.net, y)) || !Object.is(tlNum(r.h.scale, y), tlNum(f.h.scale, y))) {
          offScale.prefix++
          break
        }
      }
      return [t, { lasts: r.dep === NEVER_DEPLETED, dep: r.dep }]
    }),
  )
  console.log('#### T-L, kind 4: the restart’s scale read out of the decision (test A) and its write undone alone (test B)\n')
  if (SCALE !== undefined) console.log(`Test B's landing proofs (${SCALE.tree}): replays read ${n0(k4.length - offScale.missing)} of ${n0(k4.length)}; the year after the death does not open at the scale written: ${offScale.landed}; a year through the death year differs from the unwritten run by a bit: ${offScale.prefix}.\n`)
  const yesNo = (v: Verdict | undefined): string => (v === undefined ? dash : v.lasts ? 'lasts' : `runs out in ${v.dep}`)
  table(
    ['Seed', 'Rule', 'Future', 'A gate row', 'First death; decision year', 'The scale before the death; the restart’s', 'The final form’s test called; the built test', 'x as read; with the scale before the death', 'Test A: the call with that scale', 'Test A', 'The first stage’s replay (the decision reverted)', 'Test B: the scale’s write undone alone', 'The final form runs out in'],
    k4.map((t) => {
      const sc = t.scale!
      return [`\`${t.key}\``, KIND_LABEL[t.kind], String(t.p), t.gate ? 'yes' : 'no', `${sc.death}; ${t.u - 1}`, `${sc.before.toFixed(6)}; ${sc.at.toFixed(6)}`, `${t.calledF}; ${t.calledB}`, `${sc.x.toFixed(4)}; ${sc.xWithout.toFixed(4)}`, sc.calledWithout, sc.turns ? `4b: the call turns on the scale${sc.calledWithout === t.calledB ? ' (to the built test’s call)' : ''}` : '4a: the same call', yesNo(verdicts.get(t)), yesNo(scaleVerdicts.get(t)), String(t.depF)]
    }),
  )
  for (const [title, ts] of [["the gate's rows", k4.filter((t) => t.gate)], ['the other rows', k4.filter((t) => !t.gate)]] as const) {
    const count = (turns: boolean, first: boolean, b: boolean): number => ts.filter((t) => t.scale!.turns === turns && verdicts.get(t)?.lasts === first && scaleVerdicts.get(t)?.lasts === b).length
    console.log(`Kind 4 on ${title}: ${n0(ts.length)} futures. 4b (the call turns on the scale): ${n0(ts.filter((t) => t.scale!.turns).length)}; of them the first stage's revert is sufficient and test B lasts ${count(true, true, true)}, sufficient and test B runs out ${count(true, true, false)}, compounded and test B lasts ${count(true, false, true)}, compounded and test B runs out ${count(true, false, false)}. 4a (the same call): ${n0(ts.filter((t) => !t.scale!.turns).length)}; in the same order ${count(false, true, true)}, ${count(false, true, false)}, ${count(false, false, true)}, ${count(false, false, false)}.`)
  }
  console.log('')
  return { spec, rawSpec, scaleSpec }
}

async function u4Main(arg: (flag: string) => string | undefined): Promise<void> {
  const kinds = (arg('rules')?.split(',') ?? [...RULE_KINDS]) as RuleKind[]
  for (const k of kinds) if (!RULE_KINDS.includes(k)) throw new Error(`unknown rule ${k} (G, G0 or FC)`)
  H1_ON = process.argv.includes('--h1')
  H3_ON = process.argv.includes('--h3')
  H2_ON = arg('h2-out') !== undefined
  EV_ON = arg('ev-out') !== undefined
  if (process.argv.includes('--tl-plant-spec')) {
    console.log(JSON.stringify(TL_PLANT, null, 1))
    return
  }
  const tlListsArg = arg('tl-lists')
  if (tlListsArg !== undefined) {
    const [a, b] = tlListsArg.split(';')
    const spec = tlLists(a!, b!)
    const out = arg('tl-out')
    if (out !== undefined) writeFileSync(out, JSON.stringify(spec))
    return
  }
  const tlPrintArg = arg('tl-print')
  if (tlPrintArg !== undefined) {
    const { spec, rawSpec, scaleSpec } = tlPrint(tlPrintArg, arg('tl-readings') ?? '')
    const out = arg('tl-out')
    if (out !== undefined) writeFileSync(out, JSON.stringify(spec))
    const outRaw = arg('tl-out-raw')
    if (outRaw !== undefined) writeFileSync(outRaw, JSON.stringify(rawSpec))
    const outScale = arg('tl-out-scale')
    if (outScale !== undefined) writeFileSync(outScale, JSON.stringify(scaleSpec))
    return
  }
  const evCompare = arg('ev-compare')
  if (evCompare !== undefined) {
    const [a, b2] = evCompare.split(';')
    const mode = arg('ev-mode')
    if (mode === 'h1p') {
      const kind = arg('ev-kind')
      if (kind !== 'ss' && kind !== 'medicare' && kind !== 'rmd' && kind !== 'loan') throw new Error('--ev-mode=h1p needs --ev-kind=ss, medicare, rmd or loan')
      printH1p(a!, b2!, kind)
      return
    }
    if (mode !== 'r5g' && mode !== 'twoway') throw new Error('--ev-compare needs --ev-mode=r5g, twoway or h1p')
    printEv(a!, b2!, mode)
    return
  }
  const offArg = arg('off')
  if (offArg !== undefined) {
    if (offArg !== 'ss' && offArg !== 'medicare' && offArg !== 'rmd' && offArg !== 'loan') throw new Error(`unknown --off=${offArg} (ss, medicare, rmd or loan)`)
    OFF = offArg
  }
  R5T = !process.argv.includes('--no-r5t')
  G1_ON = process.argv.includes('--g1')
  const g1From = arg('g1-print')
  if (g1From !== undefined) {
    const [a, b] = g1From.split(';')
    printG1(loadU4(a!), loadU4(b!))
    return
  }
  const finalFrom = arg('final-print')
  if (finalFrom !== undefined) {
    const [a, b] = finalFrom.split(';')
    printFinal(loadU4(a!), b === undefined ? undefined : loadU4(b))
    return
  }
  const h1From = arg('h1-print')
  if (h1From !== undefined) {
    printH1(loadU4(h1From))
    return
  }
  const h3From = arg('h3-print')
  if (h3From !== undefined) {
    printH3(loadU4(h3From))
    return
  }
  const h2 = arg('h2')
  if (h2 !== undefined) {
    const [a, bFiles, readingFiles] = h2.split(';')
    printH2(a!, bFiles!, new Map(loadU4(readingFiles!).map((r) => [r.key, r.futures])))
    return
  }
  const armArg = arg('arm')
  if (armArg !== undefined) {
    if (!ARMS.includes(armArg as Arm)) throw new Error(`unknown arm ${armArg} (${ARMS.join(', ')})`)
    ARM = armArg as Arm
  }
  const printFrom = arg('u4-print')
  if (printFrom !== undefined) {
    printU4(loadU4(printFrom))
    return
  }
  const rerunFrom = arg('rerun-print')
  if (rerunFrom !== undefined) {
    printRerun(loadU4(rerunFrom))
    return
  }
  const rem4b = arg('rem4b')
  if (rem4b !== undefined) {
    const [a, b] = rem4b.split(';')
    printRem4b(loadU4(a!), loadU4(b!))
    return
  }
  const q4Like = arg('q4-like')
  if (q4Like !== undefined) {
    printQ4Like(loadU4(q4Like))
    return
  }
  const q3 = arg('q3')
  if (q3 !== undefined) {
    const [a, b] = q3.split(';')
    printQ3(loadU4(a!), loadU4(b!))
    return
  }
  const vs = arg('vs')
  if (vs !== undefined) {
    const [a, b] = vs.split(';')
    printVs(loadU4(a!), loadU4(b!))
    return
  }
  const costs = arg('costs')
  if (costs !== undefined) {
    const [a, b] = costs.split(';')
    printCosts(loadU4(a!), loadU4(b!))
    return
  }
  const keys = arg('seeds')?.split(',') ?? [...DEFAULT_SEEDS]
  const offsets = new Map((arg('offsets')?.split(',') ?? []).map((s) => {
    const [k, v] = s.split(':')
    return [k!, Number(v)] as const
  }))
  const limitArg = arg('limit')
  const limit = limitArg === undefined ? undefined : Number(limitArg)
  const runs: SeedRun[] = []
  for (const key of keys) {
    const t0 = Date.now()
    const built = await seedRunOf(key, false, offsets.get(key))
    const run = typeof built === 'string' ? built : switchedOff(built)
    if (typeof run === 'string') {
      // With a kind switched off, a seed that has none of it is left out and said; otherwise an unbuilt seed stops the run.
      if (OFF === undefined) throw new Error(`${key}: ${run}`)
      console.error(`  ${key}: left out of --off=${OFF} (${run})`)
      continue
    }
    if (run.route.startsWith('still working, stops')) console.error(`  ${key}: the date search read ${run.route} (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
    runs.push(run)
  }
  const tlSpecFile = arg('tl-spec')
  if (tlSpecFile !== undefined) {
    const out = arg('tl-out')
    if (out === undefined) throw new Error('--tl-spec needs --tl-out=<dump file>')
    writeFileSync(out, JSON.stringify(tlDump(runs, JSON.parse(readFileSync(tlSpecFile, 'utf8')) as TlSpec, arg('commit') ?? 'unrecorded')))
    return
  }
  if (process.argv.includes('--timing')) {
    printTiming(runs, Number(arg('pairs') ?? '4'))
    return
  }
  if (process.argv.includes('--u2c')) {
    printU2c(runs)
    return
  }
  if (process.argv.includes('--counts')) {
    // `--paths=<n>`: the many-futures run at another count of futures. The draws are a function of the count, so this
    // is another set of futures, never the first n of the seed's own run. `--counts` alone takes it.
    const pathsArg = arg('paths')
    const counted = pathsArg === undefined ? runs : runs.map((r) => ({ ...r, params: { ...r.params, paths: Number(pathsArg) } }))
    printCounts(counted, kinds, process.argv.includes('--typed-steady'), process.argv.includes('--tilt'))
    return
  }
  if (process.argv.includes('--probe')) {
    printProbe(runs, kinds, process.argv.includes('--tilt'), (arg('futures')?.split(',') ?? []).map(Number))
    return
  }
  const commit = arg('commit') ?? 'unrecorded'
  const readings: U4SeedReading[] = []
  for (const run of runs) {
    const t0 = Date.now()
    readings.push(measureU4Seed(run, kinds, limit, commit))
    console.error(`[u4] ${run.key} ${kinds.join(',')}: ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  }
  const h2Out = arg('h2-out')
  if (h2Out !== undefined) writeFileSync(h2Out, JSON.stringify(H2_OUT))
  const evOutFile = arg('ev-out')
  if (evOutFile !== undefined) writeFileSync(evOutFile, JSON.stringify(EV_OUT))
  const json = arg('json')
  if (json !== undefined) writeFileSync(json, JSON.stringify(readings))
  else printU4(readings)
}

async function main(): Promise<void> {
  const arg = (flag: string) => process.argv.find((a) => a.startsWith(`--${flag}=`))?.slice(flag.length + 3)
  if (process.argv.some((a) => a === '--u4' || a.startsWith('--u4-print=') || a.startsWith('--rerun-print=') || a.startsWith('--q4-like=') || a.startsWith('--rem4b=') || a.startsWith('--h1-print=') || a.startsWith('--h3-print=') || a.startsWith('--g1-print=') || a.startsWith('--final-print=') || a.startsWith('--ev-compare=') || a.startsWith('--tl-lists=') || a.startsWith('--tl-print=') || a === '--tl-plant-spec' || a.startsWith('--h2=') || a.startsWith('--q3=') || a.startsWith('--vs=') || a.startsWith('--costs=') || a === '--counts' || a === '--probe' || a === '--timing' || a === '--u2c')) {
    await u4Main(arg)
    return
  }
  const scan = process.argv.includes('--scan')
  const keys = scan && arg('seeds') === undefined ? Object.keys(DEV_SEEDS) : (arg('seeds')?.split(',') ?? [...DEFAULT_SEEDS])
  if (scan) {
    console.log('## Every seed’s shape\n')
    const rows: string[][] = []
    for (const key of keys) {
      const run = await seedRunOf(key, true)
      rows.push(typeof run === 'string' ? [`\`${key}\``, run, ''] : [`\`${key}\``, run.route, `${shapeOf(run.params)}${run.params.overlay?.taxEnabled === true ? '' : ', no tax overlay'}`])
    }
    table(['Seed', 'Route', 'Shape'], rows)
    return
  }
  const readings: SeedReading[] = []
  const skipped: string[] = []
  for (const key of keys) {
    const t0 = Date.now()
    const run = await seedRunOf(key, false)
    const r = typeof run === 'string' ? run : measureSeed(run)
    if (typeof r === 'string') skipped.push(`\`${key}\`: ${r}`)
    else readings.push(r)
    console.error(`[${readings.length + skipped.length}/${keys.length}] ${key}: ${typeof r === 'string' ? r : `${r.futures.length} futures`} (${((Date.now() - t0) / 1000).toFixed(1)} s)`)
  }
  const why = arg('why')
  if (why !== undefined) {
    const whyKind = (arg('cause') ?? 'both') as Why
    const kind = arg('kind')
    const event = arg('event')
    for (const r of readings.filter((x) => x.run.key === why)) {
      const hits = r.futures.map((f, p) => ({ p, f, c: f.cross.b9.own })).filter((x) => x.c.why === whyKind && (kind === undefined || x.c.kind === kind) && (event === undefined || x.c.event === event))
      console.log(`## --why: ${r.run.key}, B9's rate, own starting rate, first crossings labelled "${whyKind}"${event !== undefined ? ` (${event})` : ''}: ${hits.length}\n`)
      for (const h of hits.slice(0, 8)) console.log(JSON.stringify({ future: h.p, start: h.f.shape.start, firstDeath: h.f.shape.firstDeath, kind: h.c.kind, t: h.c.t, event: h.c.event, before: h.c.rows?.[0], year: h.c.rows?.[1] }))
      console.log('')
    }
  }
  printSeeds(readings)
  if (skipped.length > 0) console.log(`Not read:\n${skipped.map((s) => `- ${s}`).join('\n')}\n`)
  printSkips(readings)
  printDrift(readings)
  printNamed(readings)
  printCrossings(readings)
  printRaiseRuns(readings)
  printFirstEvent(readings)
  printZeroStart(readings)
  printFloorCeiling(readings)
}

void main()
