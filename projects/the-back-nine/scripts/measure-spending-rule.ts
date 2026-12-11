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
 */
import { DEV_SEEDS } from '@ui/devSeeds'
import { premiumsOf, startTotal, withdrawn } from '@ui/screens/retirement/analysisRuns'
import { buildDateInput, buildSpineParams } from '@intake/intakeMap'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, buildCandidateParams, runDateSearch } from '@engine/dateSearch'
import { buildDraws, personOffsetsFor, simulate, steadyFuture, steadyGrowthFactor } from '@engine/simulate'
import { roughFuture } from '@engine/reference/roughSequence'
import { sampleCouplePath } from '@engine/longevity'
import { simpleReturnFromNormal, toLogMoments } from '@engine/rng'
import { framePriceStep } from '@engine/priceIndex'
import { NEVER_DEPLETED, conversionRequested, type DateTrackOutcome, type LedgerYearRow, type NamedFuture, type SimulationParams } from '@shared/model'

/** RightCapital's defaults (`docs/research/rightcapital-spending-strategies.md`). U5 gives them their cited home in
 *  `src/intake/spendingRuleDefaults.ts`; until then this script is their only reader. */
const RC = { cutAge: 80, raiseAge: 80, upperShare: 0.2, lowerShare: 0.2, raise: 0.1, fcLower: 0.15, fcUpper: 0.2 } as const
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
}

const dated = (t: DateTrackOutcome): t is Extract<DateTrackOutcome, { offsetYears: number }> =>
  t.kind === 'confirmed-date' || t.kind === 'window-edge-unconfirmed'

async function seedRunOf(key: string, scanOnly: boolean): Promise<SeedRun | string> {
  const d = DEV_SEEDS[key as keyof typeof DEV_SEEDS] as (typeof DEV_SEEDS)[keyof typeof DEV_SEEDS] | undefined
  if (d === undefined) return 'no such seed'
  const seed = d.seed
  if (seed === undefined) return 'the seed carries no random seed'
  const spine = buildSpineParams(d)
  if (spine !== null) return { key, route: 'retired', params: spine, seed }
  const input = buildDateInput(d)
  if (input === null) return 'no date input (the draft builds no run)'
  if (scanOnly) {
    return { key, route: 'still working (shape read at the latest stop tested)', params: buildCandidateParams(input, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS.final), seed }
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

function readFuture(facts: RunFacts, future: NamedFuture, keepPath = false): FutureReading {
  const { params } = facts
  const one: SimulationParams = { ...params, paths: 1 }
  const out = simulate(one, 0, { namedFuture: future, ledgerRows: true })
  if (out.indeterminate || out.infeasible) throw new Error(`the one-future run was refused: ${JSON.stringify(out).slice(0, 300)}`)
  const rows = out.distribution.ledgerRows ?? []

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

async function main(): Promise<void> {
  const arg = (flag: string) => process.argv.find((a) => a.startsWith(`--${flag}=`))?.slice(flag.length + 3)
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
