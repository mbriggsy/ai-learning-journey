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
 */
import { writeFileSync, readFileSync } from 'node:fs'
import { DEV_SEEDS } from '@ui/devSeeds'
import type { ScenarioDraft } from '@store/memoryModel'
import { premiumsOf, startTotal, withdrawn } from '@ui/screens/retirement/analysisRuns'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, buildCandidateParams, runDateSearch } from '@engine/dateSearch'
import { buildDraws, personOffsetsFor, priceShiftOfRun, ruleFutureFacts, simulate, steadyFuture, steadyGrowthFactor, type SimOutput } from '@engine/simulate'
import { RULE_EVENT, reduceRuleFacts, type RuleFutureFacts } from '@engine/spendingRule'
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
  type LedgerYearRow,
  type NamedFuture,
  type SimulationParams,
  type SpendingRule,
  type SpendingRuleFacts,
  type SpendingRuleRead,
} from '@shared/model'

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

async function seedRunOf(key: string, scanOnly: boolean, givenOffset?: number): Promise<SeedRun | string> {
  const d = DEV_SEEDS[key as keyof typeof DEV_SEEDS] as (typeof DEV_SEEDS)[keyof typeof DEV_SEEDS] | undefined
  if (d === undefined) return 'no such seed'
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
  const offset = dated(life) ? life.offsetYears : DATE_OFFSET_WINDOW_TOP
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
  return { params, retire: offsets.map((o) => o.retire), age0: params.people[0]!.currentAge, startCalendarYear, skipLine: 1 / (1 + i) - 1, marketInflation: i, steadyGrowth: steadyGrowthFactor(params) }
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
  'no-centre': 'the centre was zero or not a number',
}
/** The per-future tallies the one-future run must reproduce from the many-futures run, field by field. */
const TALLY_KEYS = ['cuts', 'cutsStoppedWhole', 'raises', 'skips', 'yearsAtEssentials', 'yearsAtLowerBound', 'yearsAtUpperBound', 'yearsAbovePlan', 'cutsAfterDeath', 'lowestRatio', 'lowestRatioYear', 'lowestRuleLiving', 'lowestPlanLiving'] as const
const FC_SINCE_YEARS = 11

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

/** What a seed's futures, each read alone on the rule's track, add up to for one rule. Every count names its unit. */
interface U4RowsReading {
  /** Futures read one at a time; `limited` when `--limit` cut the read short (never a figure for the record). */
  futuresRead: number
  limited: boolean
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
}

/**
 * One future's rule-track rows, walked year by year beside its entered rows. The steady-market savings, the centre and
 * the multiplier are rebuilt here the way `src/engine/spendingRule.ts` keeps them (KTD4), in the same order of
 * arithmetic, and each is held against the row's own figure (the proof fields). The rows' own flags give the events.
 */
function walkRuleFuture(acc: U4RowsReading, kind: RuleKind, ctx: FutureCtx, rows: readonly LedgerYearRow[], fcRatios: number[][]): void {
  const { facts, entered, params } = ctx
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
  let started = false
  let anchored = false
  let smid = 0
  let s0 = 0
  let centreScale = 1
  let startingRate = 0
  let mCarried = 1
  let mFc = 1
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
    // The run-out year never settles, so its row carries no hold flag even where its spending stood at the essentials:
    // it is left out of the check.
    if (ratio !== undefined && !held && !r.ranOut) {
      acc.mChecked++
      acc.mMaxGap = Math.max(acc.mMaxGap, Math.abs(ratio - mOpen) / mOpen)
    }
    if (settings.style === 'floor-and-ceiling' && d !== undefined && t >= d && t - d < FC_SINCE_YEARS && ratio !== undefined) fcRatios[t - d]!.push(ratio)
    // A year that could take a cut landing from last year's settle.
    const prev = byT.get(t - 1)
    if (guard && d !== undefined && t > sy && prev !== undefined && !prev.ranOut && ledgerRowOpeningSavings(prev) > 0) acc.cutsBySince[sinceBin(t - d)].years++
    if (r.ranOut) break // the run-out year never settles
    if (!(S > 0)) continue // a year opened with no savings settles nothing, and its steady savings do not step
    acc.ruleYearsByYear[t]!++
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
    } else {
      // The settle (settleRuleYear): a hold at the essentials sets the multiplier to the one taken (R5l), then the
      // start anchors, a later first death starts the rule again, or the year's rails are tested.
      const mTest = held && ratio !== undefined ? ratio : mCarried
      let tested = false
      heldBack = false
      if (!anchored) {
        anchored = true
        startingRate = rate
        centreScale = 1
        tested = true
      } else if (t === d) {
        smid = S
        startingRate = rate
        centreScale = W > 0 && D > 0 ? W / D : 1
        acc.resets++
        if (centreScale < 0.5) acc.resetsScaleUnderHalf++
        if (centreScale < 0.1) acc.resetsScaleUnderTenth++
      } else tested = true
      const rowNoRails = has(ev, RULE_EVENT.noRails)
      if (tested) {
        acc.testedYears++
        let cause: Cause | 'none' = 'none'
        let centre = 0
        if (facts.ranOutAsEnteredYear !== undefined && t >= facts.ranOutAsEnteredYear) cause = 'ran-out-as-entered'
        else if (!(D > 0)) cause = 'no-entered-dollars'
        else if (!(smid > 0)) cause = 'no-steady-savings'
        else {
          centre = (centreScale * D) / smid
          if (!(Number.isFinite(centre) && centre > 0)) cause = 'no-centre'
        }
        if (cause !== 'none') {
          acc.noRails[cause]++
          if (cause === 'ran-out-as-entered') railsGone = true
          if (cause === 'no-steady-savings') noSteady = true
          if (!rowNoRails || ry.rails !== undefined) acc.railsMismatch++
        } else {
          const upper = (1 + settings.cutTriggerShare) * centre
          const lower = (1 - settings.raiseTriggerShare) * Math.min(centre, startingRate)
          if (rate > upper && facts.firstPersonAge + t >= settings.cutBeforeAge) pastCutAge = true
          // Only RightCapital's level line stopped a raise this year: the rate sat under the centre's lower rail.
          heldBack = facts.firstPersonAge + t < settings.raiseBeforeAge && !(rate < lower) && rate < (1 - settings.raiseTriggerShare) * centre
          if (rowNoRails || ry.rails === undefined) acc.railsMismatch++
          else {
            acc.railsChecked++
            acc.railsMaxGap = Math.max(acc.railsMaxGap, Math.abs(upper - ry.rails.upper) / upper, lower > 0 ? Math.abs(lower - ry.rails.lower) / lower : Math.abs(ry.rails.lower))
          }
          if (cut && mTest <= 1 + 1e-12 && S >= smid) {
            acc.badCutByYear[t]!++
            acc.badCutEvents++
          }
          if (raise && mTest >= 1 - 1e-12 && S <= smid) {
            acc.badRaiseByYear[t]!++
            acc.badRaiseEvents++
          }
        }
      } else if (rowNoRails || ry.rails !== undefined) acc.railsMismatch++
      const priceRate = ctx.priceRates[t]
      if (skip && priceRate === undefined) throw new Error(`no price rate for year ${t}`)
      mCarried = mTest * (cut ? 1 - settings.cutSize : 1) * (raise ? 1 + settings.raiseSize : 1) * (skip ? 1 / (1 + priceRate!) : 1)
    }
    smid = (smid - D) * ctx.steadyGrowth + C
  }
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
  }
}

/** The many-futures figures of one rule, from `Distribution.rule` and `reduceRuleFacts`. */
function manyReading(kind: RuleKind, run: SeedRun, dist: Distribution, read: SpendingRuleRead, plainDepletion: readonly number[], rows: U4RowsReading | undefined): U4RuleReading {
  const n = read.depletionYears.length
  const age0 = run.params.people[0]!.currentAge
  const facts = reduceRuleFacts(read, age0, dist.depletionYears)
  const all = Array.from({ length: n }, (_, i) => i)
  const deepestOf = (idx: readonly number[]): Deepest | undefined => {
    if (idx.length === 0) return undefined
    const ratioOf = (i: number): number => {
      const r = read.lowestRatio[i] ?? RULE_NO_VALUE
      return r === RULE_NO_VALUE ? 1 : r
    }
    const order = [...idx].sort((a, b) => ratioOf(a) - ratioOf(b) || a - b)
    const pick = order[Math.max(0, Math.ceil(idx.length / 10) - 1)]!
    if (!(ratioOf(pick) < 1) || (read.lowestRatioYear[pick] ?? RULE_NO_VALUE) === RULE_NO_VALUE) return undefined
    return { ratio: ratioOf(pick), year: read.lowestRatioYear[pick]!, ruleLiving: read.lowestRuleLiving[pick]!, planLiving: read.lowestPlanLiving[pick]! }
  }
  const mine = deepestOf(all)
  const theirs = facts.deepest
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
  let resetYear: number | null = null
  for (const r of rows) {
    const ry = r.ruleYear
    if (ry === undefined) continue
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
  const { offsets } = personOffsetsFor(params.people)
  const steadyGrowth = steadyGrowthFactor(params)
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

    const ctx: FutureCtx = { facts, deaths, entered: E, params, offsets, steadyGrowth, priceRates }
    for (const kind of kinds) {
      const acc = accs[kind]!
      const m = many[kind]!
      const { rows, read: one } = ruleRowsOf(ruleOn(run, kind), future, `${run.key}, ${kind}, future ${p}`)
      acc.futuresRead++
      if (one.depletionYears[0] === m.read.depletionYears[p]) acc.depletionAgree++
      if (TALLY_KEYS.every((key) => Object.is(one[key][0], m.read[key][p]))) acc.tallyAgree++
      walkRuleFuture(acc, kind, ctx, rows, fcRatios)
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
  const deep = (d: Deepest | undefined, age0: number) => (d === undefined ? 'none' : `${pct(d.ratio)} at age ${age0 + d.year}: $${n0(d.ruleLiving)} against $${n0(d.planLiving)}`)
  table(
    ['Seed', 'Rule', 'All futures', 'Futures that last under the rule (how many)'],
    readings.flatMap((r) => kindsOf(r).map((k) => {
      const u = r.rules[k]!
      return [sn(r), KIND_LABEL[k], deep(u.facts.deepest, r.age0), `${deep(u.deepestLasting, r.age0)} (${n0(u.lastingFutures)})`]
    })),
  )

  console.log('## U4.12 After the first death\n')
  console.log(
    'Guardrails: cuts by the year they land, counted from the first-death year (year 0 is the first-death year, the survivor’s first; fact 4’s window is years 1 to 3), with the future-years a cut could have landed in and the rate. Only futures with a first death inside the run. Floor and Ceiling: the median of living spending taken over entered, k years from the first-death year, over the futures with a row that year; then fact 4 as `reduceRuleFacts` reads it.\n',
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
      const facts = reduceRuleFacts(read, run.params.people[0]!.currentAge, dist.depletionYears)
      const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0)
      const count = (xs: readonly number[]) => xs.filter((x) => x > 0).length
      out.push([
        `\`${run.key}\``, KIND_LABEL[kind], typedRate === undefined ? (g === undefined ? dash : `growth ${g.toFixed(6)}`) : `typed ${pct(typedRate, 3)}`,
        `${r4(dist.survivalFraction)} (${ofTen(dist.survivalFraction)})`, `${r4(read.survivalFraction)} (${ofTen(read.survivalFraction)})`,
        `${n0(count(read.cuts))} / ${n0(sum(read.cuts))}`, `${n0(count(read.raises))} / ${n0(sum(read.raises))}`, n0(sum(read.skips)),
        `${n0(count(read.yearsAtLowerBound))} / ${n0(sum(read.yearsAtLowerBound))}`, n0(count(read.yearsAbovePlan)),
        facts.drift === undefined ? dash : `${facts.drift.age}: ${pct(facts.drift.ratio, 2)}`, facts.deepest === undefined ? dash : pct(facts.deepest.ratio, 2),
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

function printProbe(runs: readonly SeedRun[], kinds: readonly RuleKind[], tilt: boolean): void {
  const letters = (ev: number) =>
    [[RULE_EVENT.cut, 'c'], [RULE_EVENT.raise, 'r'], [RULE_EVENT.skip, 's'], [RULE_EVENT.heldAtEssentials, 'h'], [RULE_EVENT.noRails, 'n'], [RULE_EVENT.reset, 'R'], [RULE_EVENT.atLowerBound, 'L'], [RULE_EVENT.atUpperBound, 'U']]
      .filter(([bit]) => has(ev, bit as number))
      .map(([, l]) => l)
      .join('') || '-'
  for (const run of runs) {
    for (const kind of kinds) {
      const rough = roughFuture(run.params)
      const futures: (readonly [string, NamedFuture])[] = [['steady', steadyFuture(run.params)], ...(rough.ok ? [['rough', rough.future] as const] : [])]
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
            `t=${r.t} age=${run.params.people[0]!.currentAge + r.t} ev=${letters(ry.events)} taken=${ry.livingTaken?.toFixed(2) ?? '-'} entered=${ry.livingEntered?.toFixed(2) ?? '-'} rate=${ry.watchedRate.toFixed(6)} rails=${ry.rails === undefined ? '-' : `${ry.rails.lower.toFixed(6)}..${ry.rails.upper.toFixed(6)}`} open=${ledgerRowOpeningSavings(r).toFixed(0)}${r.ranOut ? ' RAN OUT' : ''}`,
          )
        }
      }
    }
  }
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

async function u4Main(arg: (flag: string) => string | undefined): Promise<void> {
  const kinds = (arg('rules')?.split(',') ?? [...RULE_KINDS]) as RuleKind[]
  for (const k of kinds) if (!RULE_KINDS.includes(k)) throw new Error(`unknown rule ${k} (G, G0 or FC)`)
  const printFrom = arg('u4-print')
  if (printFrom !== undefined) {
    const merged = new Map<string, U4SeedReading>()
    for (const file of printFrom.split(',')) {
      for (const r of JSON.parse(readFileSync(file, 'utf8')) as U4SeedReading[]) {
        const prev = merged.get(r.key)
        merged.set(r.key, prev === undefined ? r : { ...prev, steady: { ...prev.steady, ...r.steady }, rules: { ...prev.rules, ...r.rules }, seconds: prev.seconds + r.seconds })
      }
    }
    const order = [...DEFAULT_SEEDS] as string[]
    printU4([...merged.values()].sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key)))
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
    const run = await seedRunOf(key, false, offsets.get(key))
    if (typeof run === 'string') throw new Error(`${key}: ${run}`)
    if (run.route.startsWith('still working, stops')) console.error(`  ${key}: the date search read ${run.route} (${((Date.now() - t0) / 1000).toFixed(0)} s)`)
    runs.push(run)
  }
  if (process.argv.includes('--timing')) {
    printTiming(runs, Number(arg('pairs') ?? '4'))
    return
  }
  if (process.argv.includes('--counts')) {
    printCounts(runs, kinds, process.argv.includes('--typed-steady'), process.argv.includes('--tilt'))
    return
  }
  if (process.argv.includes('--probe')) {
    printProbe(runs, kinds, process.argv.includes('--tilt'))
    return
  }
  const commit = arg('commit') ?? 'unrecorded'
  const readings: U4SeedReading[] = []
  for (const run of runs) {
    const t0 = Date.now()
    readings.push(measureU4Seed(run, kinds, limit, commit))
    console.error(`[u4] ${run.key} ${kinds.join(',')}: ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  }
  const json = arg('json')
  if (json !== undefined) writeFileSync(json, JSON.stringify(readings))
  else printU4(readings)
}

async function main(): Promise<void> {
  const arg = (flag: string) => process.argv.find((a) => a.startsWith(`--${flag}=`))?.slice(flag.length + 3)
  if (process.argv.some((a) => a === '--u4' || a.startsWith('--u4-print=') || a === '--counts' || a === '--probe' || a === '--timing')) {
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
