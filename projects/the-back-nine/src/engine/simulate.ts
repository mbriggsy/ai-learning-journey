/**
 * The Monte Carlo spine — a pure, deterministic function of (params, seed).
 *
 * It owns:
 *  - the CRN draw schedule (contract #1): {@link buildDraws} generates the normals
 *    matrix + the longevity uniforms as a pure function of (seed, DIMENSIONS) ONLY —
 *    never of the financial inputs — so two parameter sets under one seed consume
 *    identical draws path-for-path (the substrate the P4 solver ranks K candidates on);
 *  - the single shared market draw (contract #2): one (stock, bond) return pair per
 *    path-year drives the whole portfolio; buckets (U2) differ only in tax treatment;
 *  - the cash-term seam (contract #3): spending → earned-income bridge (nets down) →
 *    Social-Security step-down → the SINGLE `runDecumulation` the historical backtest
 *    also uses, so within-year order can never drift;
 *  - the engine's R19 half: invalid/degenerate input returns the defined indeterminate
 *    output rather than computing — no NaN/Infinity escapes a percentile.
 */
import { capitalLossLimitReal, splitCapitalLoss, type CapitalLossSplit } from '@engine/capitalLoss'
import { setWithdrawalsRefusal } from '@engine/setWithdrawals'
import { iraGiftAge, iraGiftLimitReal, iraGiftsForYear, itemizedRefusal, type IraGiftYear } from '@engine/itemized'
import { mulberry32, standardNormal, simpleReturnFromNormal, toLogMoments } from '@engine/rng'
import { runDecumulation, stockDropAt, type PortfolioState, type DecumulationResult } from '@engine/decumulation'
import { middleLifespanScores, sampleCouplePath, type LongevityPerson } from '@engine/longevity'
import { SURVIVAL_MAX_AGE } from '@engine/reference/mortality'
import {
  inheritedCommittedIncome,
  medicareExtrasForYear,
  runTaxAwareDecumulation,
  taxableYieldForYear,
  taxableYieldProfileValid,
  taxableYieldShiftValid,
  type HealthYearSink,
  type TaxOverlayConfig,
  type Household,
  type HouseholdYear,
  type OverlayPerson,
  type WorkedMonths,
  type WorkingYearCheckTerms,
  type WorkingYearOutsideIncome,
  type WorkingYearProbe,
  type YearContribution,
} from '@engine/taxOverlay'
import { deductedDepositsOf, pretaxPremiumInYear, pretaxPremiumTermsOf, taxablePayOf } from '@engine/pretaxPremium'
import { earningsTestSchedule, socialSecurityPaid, type EarningsTestSchedule } from '@engine/earningsTest'
import { medicareExtrasGrowth } from '@engine/healthOverlay'
import { deathsThatMatter, streamsForFuture, type FutureStreams } from '@engine/healthcareStreams'
import { portfolioTotal } from '@engine/sequencing'
import { inheritedLastYear, inheritedRows, inheritedSchedule, type InheritedAccountOwner } from '@engine/inheritedRmd'
import { householdBenefits } from '@engine/socialSecurityBenefit'
import { claimStart, firstFullYear, laterStart } from '@engine/birthMonth'
import { partYearsFor, type PartYear } from '@engine/turning65'
import { benefitPersonOf, bothAliveYearBenefit, firstYearWithNoPay, monthsWorkedIn, payByYearOf, payInYear, payShareBefore, stopYearOf, stopYearOfOffsets, survivorYearBenefit, type PersonOffsets } from '@engine/benefitYear'
import { ENGINE_MAX_DOLLAR, ENGINE_MAX_HORIZON_YEARS, ENGINE_MAX_INFLATION_RATE, ENGINE_MAX_INFLATION_SHIFT, ENGINE_MAX_MOMENT, ENGINE_MAX_TAX_RATE_FACTOR, ENGINE_MIN_INFLATION_RATE } from '@engine/engineDomain'
import { toCents, workingYearBottomLine } from '@engine/moneyGrain'
import { framePriceStep, priceShiftFor, type PriceShift } from '@engine/priceIndex'
import {
  finishRuleReading,
  foldRuleFuture,
  foldRuleFutureUnrun,
  newRuleFutureTally,
  newRuleReadingBins,
  newRuleState,
  ruleLowerLimitLiving,
  runOutYearPaid, withSharesWithoutOneOffs,
  type RuleEnteredRecord,
  type RuleFutureFacts,
  type RulePass,
  type RuleReadingBins,
  type RuleSkipFrame,
  type RuleSurvivorPlan,
  type SteadyGrowth,
} from '@engine/spendingRule'
import { carriesHomeSale, homeSaleDeathOffsets, homeSaleYear } from '@engine/homeSale'
import { lateSpouseRefusal, lateSpouseYear, withLateSpouse } from '@engine/lateSpouse'
import { irmaa } from '@engine/constants'
import { isPricedState, earliestPricedRateYear, STATE_TAX_PROFILES } from '@engine/constants/stateTax'
import {
  BUDGET_ROUTES,
  CARE_YEARS_MAX,
  CARE_YEARS_MIN,
  DRAWDOWN_ORDER_KEYS,
  DRAWDOWN_POLICIES,
  INHERITED_LEFT_TO,
  INHERITED_PACE_KINDS,
  NEVER_DEPLETED,
  RULE_NO_VALUE,
  conversionEntryWellFormed,
  isRetirementState,
  type AccumulationParams,
  type CareCostForPerson,
  type CompiledBudget,
  type InheritedLedgerParams,
  type HomeSaleGainInput,
  LIFE_POLICY_AGE_MAX,
  type LifePolicyParams,
  type OneTimeInflowParams,
  type OverlayParams,
  type BandFan,
  type BandFanYear,
  type DepletionYear,
  type Distribution,
  HEALTH_AGE_BANDS,
  endsOnMedicare,
  premiumsByAgeBand,
  type HealthAgeBand,
  type HealthPersonReadout,
  type HealthReadout,
  type HealthReadoutYear,
  personPremiumTotal,
  type IncomeParams,
  type ItemizedYear,
  type LedgerAfterRunOut,
  type LedgerLoopRow,
  type LedgerYearAfterRunOut,
  type LedgerYearPaid,
  type LedgerYearRow,
  type NamedFuture,
  type PersonInputs,
  type EarlyPayoff,
  type RunOutTailEntry,
  type SimulationParams,
  type SpendingRule,
  type SpendingRuleRead,
  type SpendingRuleReading,
  type SpendingRuleYearTerms,
  type StockShock,
  type SurvivorConditioned,
  type SurvivorSpendingBasis,
} from '@shared/model'
import { careCostForYear, careHomeSaleItem, careHomeStart } from './longTermCare'
import { lifePayoutItem, noPayoutItem } from './lifeInsurance'

// The benefit-year pieces and the dollar caps live in two leaves (build 2 KTD13), so `earningsTest.ts` reads them
// without importing this module; every name is re-exported here, so no other importer changes.
export {
  bothAliveYearBenefit,
  payInYear,
  stopYearOfOffsets,
  survivorYearBenefit,
  type BothAliveYearBenefit,
  type PersonOffsets,
  type SurvivorYearBenefit,
  type SurvivorYearCredits,
} from '@engine/benefitYear'
export { ENGINE_MAX_DOLLAR, ENGINE_MAX_HORIZON_YEARS, ENGINE_MAX_INFLATION_RATE, ENGINE_MAX_INFLATION_SHIFT, ENGINE_MAX_MOMENT, ENGINE_MAX_TAX_RATE_FACTOR, ENGINE_MIN_INFLATION_RATE } from '@engine/engineDomain'

/** The CRN draw matrices — pure in (seed, dimensions). */
export interface Draws {
  /** Standard normals for the stock leg: [path][year], allocated to maxHorizon. */
  readonly stockZ: readonly (readonly number[])[]
  /** Standard normals for the bond leg (pre-correlation): [path][year]. */
  readonly bondZ: readonly (readonly number[])[]
  /** Longevity uniforms: [path][person]. */
  readonly longevityU: readonly (readonly number[])[]
}

/**
 * Generate the CRN draws from ONE mulberry32 stream in a FIXED dimension-only order:
 * all market normals first (path-major, year, stock-then-bond), then all longevity
 * uniforms (path-major, person). Because the order + counts depend ONLY on
 * (seed, paths, maxHorizon, peopleCount) and never on a financial input, two parameter
 * sets with the same dimensions draw byte-identically — the structural basis of CRN.
 */
export function buildDraws(
  seed: number,
  paths: number,
  maxHorizon: number,
  peopleCount: number,
): Draws {
  const rand = mulberry32(seed)
  const stockZ: number[][] = []
  const bondZ: number[][] = []
  for (let p = 0; p < paths; p++) {
    const sRow: number[] = []
    const bRow: number[] = []
    for (let t = 0; t < maxHorizon; t++) {
      sRow.push(standardNormal(rand))
      bRow.push(standardNormal(rand))
    }
    stockZ.push(sRow)
    bondZ.push(bRow)
  }
  const longevityU: number[][] = []
  for (let p = 0; p < paths; p++) {
    const row: number[] = []
    for (let k = 0; k < peopleCount; k++) row.push(rand())
    longevityU.push(row)
  }
  return { stockZ, bondZ, longevityU }
}

/**
 * The R19 gate for a {@link NamedFuture} (workbench plan U2): the run must be one path, every score
 * finite (checked first, insight 010), then each market leg exactly `maxHorizonYears` long and the
 * lifespan scores one per person, each in [0, 1]. Returns the named reason, or null when valid.
 */
export function validateNamedFuture(future: NamedFuture, params: SimulationParams): string | null {
  if (params.paths !== 1) return `a named future runs one path (paths = ${params.paths})`
  for (const [name, scores] of [
    ['stockZ', future.stockZ],
    ['bondZ', future.bondZ],
    ['longevityU', future.longevityU],
  ] as const) {
    if (!Array.isArray(scores)) return `namedFuture.${name} must be an array`
    if (!scores.every((z) => typeof z === 'number' && Number.isFinite(z))) return `namedFuture.${name} holds a non-finite score`
  }
  const horizon = params.maxHorizonYears
  if (future.stockZ.length !== horizon) return `namedFuture.stockZ has ${future.stockZ.length} years (the run has ${horizon})`
  if (future.bondZ.length !== horizon) return `namedFuture.bondZ has ${future.bondZ.length} years (the run has ${horizon})`
  if (future.longevityU.length !== params.people.length) {
    return `namedFuture.longevityU has ${future.longevityU.length} scores (the run has ${params.people.length} people)`
  }
  if (!future.longevityU.every((u) => u >= 0 && u <= 1)) return 'namedFuture.longevityU holds a score outside 0 to 1'
  return null
}

/**
 * The steady future (workbench plan KTD2 + KTD4): every market score 0, so each asset earns its
 * middle return every year, and the couple's middle lifespans from {@link middleLifespanScores}.
 */
export function steadyFuture(params: Pick<SimulationParams, 'maxHorizonYears' | 'people'>): NamedFuture {
  return {
    stockZ: new Array<number>(params.maxHorizonYears).fill(0),
    bondZ: new Array<number>(params.maxHorizonYears).fill(0),
    longevityU: middleLifespanScores(params.people.map((p) => ({ sex: p.sex, currentAge: p.currentAge }))),
  }
}

/**
 * The return of everything that is not stocks in sim year `t`: the year's bond return, with the household's cash blended
 * in at its share of that part ({@link CashShare}). ONE home, read where each year's drawn return is formed and by the
 * steady market, so both year loops, the spending styles and an inherited account all grow cash the same way.
 *
 * A run with no cash, a year with none, and a year that is all stocks (nothing else to grow) hand back the bond return
 * itself, bit for bit.
 */
export function withCash(params: Pick<SimulationParams, 'stockWeight' | 'stockWeightByYear' | 'cash'>, t: number, bondReturn: number): number {
  const cash = params.cash
  if (cash === undefined) return bondReturn
  const held = cash.weightByYear === undefined ? cash.weight : cash.weightByYear[t]!
  const notStocks = 1 - (params.stockWeightByYear === undefined ? params.stockWeight : params.stockWeightByYear[t]!)
  if (held === 0 || !(notStocks > 0)) return bondReturn
  // Shares read off one mix can pass their whole by a rounding: the cash is never more than all of it.
  const share = Math.min(1, held / notStocks)
  return (1 - share) * bondReturn + share * cash.realReturn
}

/** How far stocks plus cash may pass the whole: the two shares are divided out of one mix, so they can miss it by a rounding. */
const MIX_ROUNDING = 1e-9

/** Why a run's cash ({@link CashShare}) is malformed, or null. Finiteness first (insight 010); called after the stock
 *  shares are known good. */
function cashShareRefusal(params: SimulationParams): string | null {
  const cash = params.cash
  if (cash === undefined) return null
  if (typeof cash !== 'object' || cash === null) return 'cash must be an object'
  if (!Number.isFinite(cash.realReturn) || cash.realReturn <= -1 || cash.realReturn > 1) return 'cash.realReturn out of (-1,1]'
  const bad = (held: unknown, stocks: number): string | null => {
    if (typeof held !== 'number' || !Number.isFinite(held) || held < 0 || held > 1) return 'out of [0,1]'
    return held + stocks > 1 + MIX_ROUNDING ? 'and the stock share pass 100%' : null
  }
  const today = bad(cash.weight, params.stockWeight)
  if (today !== null) return `cash.weight ${today}`
  if ((cash.weightByYear === undefined) !== (params.stockWeightByYear === undefined)) return 'cash.weightByYear rides exactly when stockWeightByYear does'
  if (cash.weightByYear === undefined) return null
  const weights: unknown = cash.weightByYear
  if (!Array.isArray(weights)) return 'cash.weightByYear must be a list'
  if (weights.length !== params.maxHorizonYears) return `cash.weightByYear has ${weights.length} years (the run has ${params.maxHorizonYears})`
  for (let t = 0; t < weights.length; t++) {
    const year = bad(weights[t], params.stockWeightByYear![t]!)
    if (year !== null) return `cash.weightByYear year ${t} ${year}`
  }
  return weights[0] === cash.weight ? null : 'cash.weightByYear must open at cash.weight'
}

/**
 * The steady future's one yearly growth factor (the Act 5 plan's U12, slice 2): every market score 0, so each leg
 * earns the engine's own transform of 0 (`simpleReturnFromNormal(toLogMoments(mean, stdDev), 0)`, the bond's score
 * mixed through the correlation is 0 too), split at the run's stock weight the way `stepYear` splits a year's
 * after-withdrawal total. The factor every account on the steady path grows by in a year.
 *
 * On a plan whose mix shifts (`stockWeightByYear`), one factor per sim year, each split at that year's share.
 */
export function steadyGrowthFactor(params: Pick<SimulationParams, 'market' | 'stockWeight' | 'stockWeightByYear' | 'cash'>): SteadyGrowth {
  const stock = simpleReturnFromNormal(toLogMoments(params.market.stock.mean, params.market.stock.stdDev), 0)
  const bond = simpleReturnFromNormal(toLogMoments(params.market.bond.mean, params.market.bond.stdDev), 0)
  if (params.stockWeightByYear !== undefined) return params.stockWeightByYear.map((w, t) => w * (1 + stock) + (1 - w) * (1 + withCash(params, t, bond)))
  return params.stockWeight * (1 + stock) + (1 - params.stockWeight) * (1 + withCash(params, 0, bond))
}

/**
 * The inherited IRAs' committed income (what each row books plus what its pace takes) in each of the run's first
 * `rows` rows on the steady path with everyone alive (U12, slice 2): row 0 is the asked year's figures, each later
 * row the ledger carried there by {@link steadyGrowthFactor}. `undefined` when the run carries no inherited IRA (the
 * readers then keep their literal pre-U12 arithmetic). The household and config are the overlay's own
 * ({@link overlayHouseholdFor}). THROWS on an input `validateParams` refuses.
 */
export function inheritedCommittedIncomeSteady(params: SimulationParams, rows: number): number[] | undefined {
  const input = params.overlay?.inheritedIras
  if (input === undefined) return undefined
  const { people, config } = overlayHouseholdFor(params)
  return inheritedCommittedIncome(input, config, people, params.maxHorizonYears, rows, steadyGrowthFactor(params))
}

/**
 * Gap 5's U9 (KTD8): the federally taxed slice of the home sales dated in sim year `t` with everyone living (nobody
 * dies within the horizon, the anchor's deterministic frame): a couple's joint exclusion, a one-person household's
 * single one (the joint one through the year after a late spouse passed). 0 in a year with none; `undefined` when the run carries no sale at all (the readers then keep their
 * literal pre-U9 arithmetic). Read by the solver's anchor (`solveAnchor.committedIncomeForYear`) and the money
 * picture's savings-tax line (`workingYearLedger`), through the year loop's own `homeSaleYear`.
 */
export function homeSaleCommittedGainAllLiving(params: SimulationParams, t: number): number | undefined {
  const overlay = params.overlay
  const items = overlay?.oneTimeInflows
  if (overlay === undefined || !carriesHomeSale(items)) return undefined
  const living = homeSaleDeathOffsets(params.people.map(() => params.maxHorizonYears), params.lateSpouse?.passedYear, overlay.startCalendarYear)
  return homeSaleYear(items, overlay.startCalendarYear + t, t, living)?.taxedReal ?? 0
}

/** One year of {@link capitalLossSteady}: its split, and what comes off other income in a year with no gain at all (the
 *  offset a working year's floor takes). */
export interface SteadyLossYear extends CapitalLossSplit {
  readonly withNoGain: number
}

/**
 * A carried-over capital loss in each of the first `rows` sim years, as that year opens, on one deterministic walk:
 * everyone living, no draw's gain, year 0's gain distributions held every year, the home sales on their dates, and the
 * whole yearly limit used. Entry `t` is the year's split; `undefined` where none is left. `undefined` for a run with no
 * loss. Year 0 is exact; a later year is a frame for the solver's anchor and the working-year money picture, never the run's own.
 */
export function capitalLossSteady(params: SimulationParams, rows: number): (SteadyLossYear | undefined)[] | undefined {
  const overlay = params.overlay
  if (overlay?.capitalLossCarryover === undefined) return undefined
  const shift = priceShiftOfRun(params)
  const distributions = overlay.taxableYield === undefined ? 0 : (taxableYieldForYear(overlay.buckets.taxable, overlay.taxableYield.pool)?.capitalGainDistributions ?? 0)
  let balance = overlay.capitalLossCarryover
  return Array.from({ length: rows }, (_, t) => {
    if (!(balance > 0)) return undefined
    const year = overlay.startCalendarYear + t
    const limit = capitalLossLimitReal(year, shift)
    const withNoGain = splitCapitalLoss(balance, limit, 0).other
    const split = splitCapitalLoss(balance, limit, (homeSaleCommittedGainAllLiving(params, t) ?? 0) + distributions)
    balance = (balance - split.gain - split.other) / framePriceStep(overlay.startCalendarYear, year, shift)
    return { ...split, withNoGain }
  })
}

/** Is anyone at work in sim year `t` on a path with these death years: alive, not yet stopped, and paid (or inside the
 *  accumulation construct, where the household lives on salary whatever the pay)? */
function someoneWorksAt(t: number, offsets: readonly PersonOffsets[], deathOffsets: readonly number[], accumulating: boolean): boolean {
  return offsets.some((o, i) => (payInYear(o.earnedIncomeReal, t) > 0 || accumulating) && t < o.retire && t < (deathOffsets[i] ?? 0))
}

/** One year of {@link itemizedYearSteady}: the deductible costs (state income tax at $0) and any gifts from an IRA. */
export interface SteadyItemizedYear {
  readonly items: ItemizedYear
  readonly iraGift: IraGiftYear | undefined
}

/**
 * What a run could itemize in sim year `t` on one steady timeline: everyone living, today's pre-tax balances, no spending
 * style's cut and no market. It is the frame the solver's anchor and the working-year money picture read, never the run's own
 * year. In a working year it is exact. In a year no one works it leaves out what the frame cannot know, on the side that
 * deducts less: Medicare's own bill (it follows income from two years before) and long-term care (it falls in a life's last
 * years), and with an HSA the medical costs that account would pay. `requiredByPerson`: the year's required withdrawals,
 * which a gift meets first. `undefined` for a run that enters nothing to itemize.
 */
export function itemizedYearSteady(params: SimulationParams, t: number, requiredByPerson: readonly number[] = []): SteadyItemizedYear | undefined {
  const overlay = params.overlay
  const entered = overlay?.itemized
  if (overlay === undefined || entered === undefined) return undefined
  const year = overlay.startCalendarYear + t
  const { offsets } = personOffsetsFor(params.people)
  const idle = !someoneWorksAt(t, offsets, params.people.map(() => params.maxHorizonYears), overlay.accumulation !== undefined)
  const shares = entered.iraGiftShareByPerson
  const iraGift =
    idle && shares !== undefined
      ? iraGiftsForYear(
          entered.givingReal,
          params.people.map((p, i) =>
            iraGiftAge(p.currentAge + t) ? { pretax: overlay.pretaxByPerson?.[i] ?? 0, required: requiredByPerson[i] ?? 0, iraShare: shares[i]! } : undefined,
          ),
          iraGiftLimitReal(year, priceShiftOfRun(params)),
        )
      : undefined
  let medical = 0
  if (entered.medical === true && idle) {
    medical = (overlay.buckets.hsa ?? 0) > 0 ? 0 : (overlay.oopMedical?.[t] ?? 0)
    if (overlay.healthcareEnabled === true && overlay.medicareExtrasMonthly !== undefined) {
      const growth = medicareExtrasGrowth(overlay.startCalendarYear, year)
      // In the year someone turns 65 partway through, their premiums start with their Medicare, as the bill's do.
      const months = partYearsFor(params.people, overlay.medicareOnsetSimYear, overlay.medicareMidFirstYear)?.[t]?.medicareMonths
      params.people.forEach((p, i) => {
        if (t >= (overlay.medicareOnsetSimYear?.[i] ?? 65 - p.currentAge)) medical += medicareExtrasForYear(overlay.medicareExtrasMonthly!, i, growth, months?.[i])
      })
    }
  }
  return {
    items: {
      propertyTax: entered.propertyTaxReal[t]!,
      stateTax: 0,
      homeInterest: entered.homeInterestReal[t]!,
      giving: iraGift === undefined ? entered.givingReal : entered.givingReal - iraGift.total,
      medical,
    },
    iraGift,
  }
}

/** A resolved simulation: the full distribution (with the tax-aware solver surfaces when
 *  the run carried the overlay). The `infeasible?: never` lets a consumer narrow the
 *  three-arm union with plain truthiness (`out.infeasible` is undefined here). */
export interface SimResolved {
  readonly indeterminate: false
  readonly distribution: Distribution
  readonly infeasible?: never
}

/** The defined indeterminate output (R19): the INPUT was incomputable — rejected by
 *  `validateParams` BEFORE any path ran. Distinct from {@link SimInfeasible}. */
export interface SimIndeterminate {
  readonly indeterminate: true
  readonly reason: string
  readonly infeasible?: never
}

/** The typed per-candidate INFEASIBLE sentinel (U3·M6 — the strategic review's P1):
 *  the input passed the R19 gate but a path's overlay computation FAILED mid-run (a
 *  solver non-convergence — the gross-up 128-pass cap, the ACA bisection, a fail-loud
 *  backstop). The contract: the CANDIDATE is infeasible as a whole — never a silently
 *  dropped path (the banned silent measurement: the dropped class would be exactly the
 *  aggressive near-cliff candidates) and never an uncaught throw (which would abort a
 *  future K-candidate solver batch). A P4 solver ranks this WORST; the headline route
 *  surfaces it as a calm error; the date route fails the run with the named reason
 *  (all-or-nothing — an unevaluated offset voids the "earliest" claim). DND/009: all
 *  fields are plain JSON-safe values (they cross the worker wire). Deterministic in
 *  (params, seed) like every other output — the same candidate fails at the same path.
 *
 *  REACHABILITY (M6; the boundary review's claim-refuter CORRECTED the first draft of
 *  this note): reachable ONLY through the FLOAT-OVERFLOW class. Every overlay SOLVER cap
 *  is closed over the gated domain — each known overlay throw has a validateParams
 *  mirror (the two-layer R19 discipline), and with the ENGINE_MAX_* domain bounds the
 *  gross-up's worst case is ~113 passes < the 128 cap (the eps-bound now covers the
 *  whole domain; the earlier "float saturation closes any scale" claim was REFUTED —
 *  saturation assumes finite iterates, and an overflowed bucket yields Infinity −
 *  Infinity = NaN, which never converges). What remains reachable: a path whose values
 *  overflow despite the gate (the measure-zero stochastic tail, or any future cap
 *  drift) — the per-path finiteness seam in the loop routes exactly that class here.
 *  The arm is otherwise the typed contract for the unknown-unknown + future overlay
 *  couplings, decided before the P4 solver layers on. */
export interface SimInfeasible {
  readonly indeterminate: false
  readonly infeasible: true
  /** The thrown overlay error's message — names the failing quantity (fail-loud style). */
  readonly reason: string
  /** The path whose computation threw (the first one — evaluation stops there). */
  readonly pathIndex: number
}

/** A valid distribution, the defined indeterminate output (R19), or the per-candidate
 *  infeasible sentinel (M6). */
export type SimOutput = SimResolved | SimIndeterminate | SimInfeasible

/**
 * One year's per-OWNER-death-gated ongoing other-income SELECT (R40 · KTD-4/KTD-7) — the
 * structural sibling of {@link contributionsForYear}, NOT a refactor-share (the gate domains
 * differ: contributions gate on alive∧WORKING `t < retire`; ongoing income gates on the owner's
 * DEATH alone — it keeps paying after work stops, never `t < retire`; insight 027). Per OWNER `i`:
 * `select = (t < deathOffset_i) ? FULL : (anySpouseAlive ? SURVIVOR : 0)` — locked at the death
 * offset, NEVER ramped. Each person's bundle is gated on THAT person's OWN death (a single
 * household-level death gate is the cross-owner-death-order swap-mutant bug — KTD-7). Returns the
 * summed household `{gross, taxable, investment}`: `gross` nets the withdrawal (seam 1), `taxable` enters
 * `nonSSordinary` (seam 2; SS-§86 / ACA-MAGI / IRMAA-MAGI all ride it — KTD-1), and `investment` is the
 * part of `taxable` that is net investment income (the 3.8% surtax build's KTD4, selected on the same
 * gate). Zero `new Array`, three household scalars, integer death-offset comparisons only (the hot-loop
 * zero-alloc contract).
 * Consumes ZERO draws (CRN-safe — a pure function of the death timeline + the compiled vectors).
 * Exported for direct unit testing of the seam (the per-owner death gate, the survivor select).
 */
export function ongoingIncomeForYear(
  t: number,
  income: IncomeParams,
  deathOffsets: readonly number[],
  /** The year-by-year table's per-person split (workbench plan U3), filled when passed: each owner's own
   *  stream while alive, a dead owner's survivor variant credited to the first living person. Arrays
   *  must arrive zeroed and person-aligned. */
  byPerson?: { readonly gross: number[]; readonly taxable: number[] },
): { readonly gross: number; readonly taxable: number; readonly investment: number } {
  const leaves = income.incomeByPerson
  // Is ANY person other than a given dead owner still alive? (The SURVIVOR-continuation gate: a
  // dead owner's stream pays its survivor variant only while a spouse remains — KTD-4.) Computed
  // once per year, not per owner — a household scalar, but the OWNER's own death (below) is what
  // selects FULL vs SURVIVOR/0, so the per-owner gate is preserved (KTD-7).
  let aliveCount = 0
  let firstAlive = -1
  for (let i = 0; i < deathOffsets.length; i++) {
    if (t < (deathOffsets[i] ?? 0)) {
      aliveCount++
      if (firstAlive < 0) firstAlive = i
    }
  }
  let gross = 0
  let taxable = 0
  let investment = 0
  for (let i = 0; i < leaves.length; i++) {
    const leaf = leaves[i]
    if (leaf === undefined) continue
    const ownerAlive = t < (deathOffsets[i] ?? 0)
    if (ownerAlive) {
      // FULL — the owner is alive and collecting their own stream.
      const g = leaf.grossFull?.[t] ?? 0
      const x = leaf.taxableFull?.[t] ?? 0
      gross += g
      taxable += x
      investment += leaf.investmentFull?.[t] ?? 0
      if (byPerson) {
        byPerson.gross[i]! += g
        byPerson.taxable[i]! += x
      }
    } else if (aliveCount >= 1) {
      // The owner has died but ≥1 spouse remains: the per-stream SURVIVOR variant (KTD-4). Both
      // dead ⇒ this branch is skipped ⇒ $0 (the survivor both-dead floor).
      const g = leaf.grossSurvivor?.[t] ?? 0
      const x = leaf.taxableSurvivor?.[t] ?? 0
      gross += g
      taxable += x
      investment += leaf.investmentSurvivor?.[t] ?? 0
      if (byPerson) {
        byPerson.gross[firstAlive]! += g
        byPerson.taxable[firstAlive]! += x
      }
    }
  }
  return { gross, taxable, investment }
}

/** One year's income by person for the year-by-year table (workbench plan U3), filled by
 *  {@link cashTermsForYear} from its own per-person terms when its caller passes one. Person-aligned. */
export interface YearIncomeByPerson {
  /** Gross pay (alive and still working). */
  readonly pay: number[]
  /** The part of pay in the year's tax base (pay less the person's own pre-tax deferral, in a clamped
   *  working year; 0 in any other year, where the run taxes no pay). */
  readonly payTaxable: number[]
  /** What the year took off pay as health premiums before tax, summed; ABSENT in a year none was. */
  pretaxPremium?: number
  readonly otherGross: number[]
  readonly otherTaxable: number[]
}

/**
 * A BUDGETLESS household's spend in a survivor year (the first death has happened, ≥ 1 spouse
 * alive) — the ONE home of the flat path's survivor composition, read by `cashTermsForYear` and by
 * the pricing witness (`pricingWitness.test.ts`, the `spending` family).
 *
 *  - `oopMedical` ABSENT ⇒ `spending × ratio` — the LITERAL pre-2026-10-08 expression (ratio-on-
 *    total), so every run without the field is byte-identical to every earlier run.
 *  - PRESENT (M, the household-entered out-of-pocket medical) ⇒ m + ratio·(S − m), m = min(M, S):
 *    the entered medical is held whole and only the rest scales (council 2026-10-08,
 *    wf_7eb3303c-7f3). The SAME shape as the budget arm's `sticky + r·scalableEssentials` with M
 *    injected sticky, so a budgetless household and its one-line `compileBudget` twin compose
 *    byte-identically. A DISCLOSED CONSERVATIVE LEAN (insight 055): the survivor ratio is grounded
 *    on total spending, medical included, and this holds the household's own figure out of it
 *    because the research does not settle how survivor medical moves — the cautious side of an
 *    open question, never a claim that it does not move.
 *  - M = 0 ⇒ byte-identical to absent (S − 0 = S; 0 + x = x).
 *  - M > S ⇒ CLAMPED to m = S (the survivor spends S), never refused: the spend solve's trim ladder
 *    probes spends below an entered M on its own.
 *
 * PURE, draw-free (CRN-safe). The caller has already validated the inputs (`validateParams`).
 */
export function budgetlessSurvivorSpending(
  spending: number,
  ratio: number,
  oopMedical: number | undefined,
): number {
  if (oopMedical === undefined) return spending * ratio
  const m = Math.min(oopMedical, spending)
  return m + ratio * (spending - m)
}

/**
 * Does the 2026-10-08 survivor-medical lean MOVE this run's spend? — the engine-side exposure
 * predicate the engine-pricing ledger's `spending` family reads (`ENGINE_PRICING_LEDGER` v11,
 * through `intakeMap.survivorMedicalLeanForRun` → `stalenessExposure.ts`). Written once, here,
 * beside the composition it describes (insight 020: one predicate, every consumer).
 *
 * True iff the field is present with M > 0 (M = 0 composes byte-identically), the run is
 * budgetless (the field is refused beside a budget, restated so the predicate never leans on a
 * second gate), the household is a COUPLE in SAMPLED longevity (a single person, or a fixed-horizon
 * run, never reaches a survivor year), S > 0 (m = min(M, 0) = 0 composes r·0 either way), and
 * r ≠ 1. Under exactly these the survivor-year spend moves by m·(1 − r) ≠ 0:
 *  - r < 1 — the shipped case: the spend rises by m·(1 − r) (the cautious direction).
 *  - r > 1 — refused when COMMITTED (the AssumptionPanel's `commitRefusing` through `sanity.ts`
 *    survivor-ratio-ceiling), but neither `src/shared/scenarioCodec.ts` (finiteness only) nor
 *    `buildParams` gates on sanity, so a vault that carries one reaches this engine. There the
 *    spend FALLS by m·(r − 1) against v10's r·S, so it is priced too — a move either way is a move.
 *  - r = 1 — m + (S − m), the couple spend: exact on whole-dollar figures, and one ulp off S on a
 *    small share of cents-bearing (S, M) pairs (~0.75 %, measured 2026-10-09). Never a figure the
 *    recompute shows, so FALSE here means "no survivor-year spend moved beyond one ulp" — a strict
 *    byte-identity proof only where M is whole dollars.
 */
export function survivorMedicalLeanMoves(params: SimulationParams): boolean {
  const m = params.survivorOopMedicalReal
  return (
    m !== undefined &&
    m > 0 &&
    params.budget === undefined &&
    params.people.length === 2 &&
    params.longevityMode === 'sampled' &&
    params.annualSpendingReal > 0 &&
    params.survivorSpendingRatio !== 1
  )
}

/**
 * Each person's per-candidate offsets + the higher earner's claim offset — the pre-loop inputs every
 * {@link cashTermsForYear} call reads, EXPORTED as the ONE builder `simulate` and the date route's
 * working-year exposure predicate (`dateSearch.workingYearTaxReach`, the working-year tax floor's U5)
 * share, so the predicate walks the producer's own cash terms and never re-derives them (insight 081).
 *
 * The SS sub-engine resolves each person's actual benefit AMOUNTS from their PIA + claim age + birth
 * year — own (claim-age-adjusted) + the Method-C spousal excess — ONCE, pre-loop. It depends on NONE
 * of the date-search-swept fields (the sweep varies only retirementAge → the retire offset; claim
 * offsets, pia, and birthYear are held verbatim), so it is candidate-invariant and consumes ZERO draws
 * (CRN-safe). PIA=0 ⇒ {ownAnnual:0, spousalExcessAnnual:0} ⇒ byte-identical to the legacy
 * socialSecurityReal=0 spine (validated birthYear keeps `fraMonthsForBirthYear` from throwing).
 *
 * The higher earner's claim offset — the START gate for the spousal excess (the worker must have filed,
 * RS 00202.001). argmax pia, strict-`>` tie-to-first, mirroring householdBenefits' own `higher` rule (an
 * equal-PIA tie carries a 0 excess either way, so the tie resolution is immaterial). Pre-loop, candidate-
 * invariant (pia + claim are not swept). For people-of-one the lone person is its own "higher" and the
 * excess is 0, so the gate has no effect.
 */
export function personOffsetsFor(people: readonly PersonInputs[]): {
  readonly offsets: PersonOffsets[]
  readonly higherClaimOffset: number
} {
  const benefits = householdBenefits(people.map((p) => benefitPersonOf(p)))
  const offsets: PersonOffsets[] = people.map((p, i) => ({
    retire: firstYearWithNoPay(p),
    ...(p.stopYearMonths !== undefined ? { stopMonths: p.stopYearMonths } : {}),
    claim: p.socialSecurityClaimAge - p.currentAge,
    // Changes of pay, then a smaller job after the main one (the separate-stops build's D3); with neither, the flat figure itself.
    earnedIncomeReal: payByYearOf(p),
    socialSecurityReal: benefits[i]?.ownAnnual ?? 0,
    spousalExcessAnnual: benefits[i]?.spousalExcessAnnual ?? 0,
  }))
  let higherIdx = 0
  for (let i = 1; i < people.length; i++) if ((people[i]?.pia ?? 0) > (people[higherIdx]?.pia ?? 0)) higherIdx = i
  // Where a birth month is in, the starts by the month (`birthMonth.ts`). A spousal part waits for both claims, so either
  // person's month places it; a couple with neither adds no key and pays whole years, as ever.
  if (people.some((p) => p.birthMonth !== undefined)) {
    const starts = people.map((p, i) => claimStart(offsets[i]!.claim, p.socialSecurityClaimAge, p.birthMonth))
    const higherMonthIn = people[higherIdx]!.birthMonth !== undefined
    people.forEach((p, i) => {
      const monthIn = p.birthMonth !== undefined
      if (!monthIn && !higherMonthIn) return
      offsets[i] = { ...offsets[i]!, ...(monthIn ? { ownStart: starts[i]! } : {}), spousalStart: laterStart(starts[i]!, starts[higherIdx]!) }
    })
  }
  return { offsets, higherClaimOffset: offsets[higherIdx]?.claim ?? 0 }
}

/**
 * The tax overlay's household for a run — the ONE builder `simulate` and the working-year money picture
 * (`workingYearLedger.ts`, the pay check's KTD12) share, so the picture can never birth-year the household
 * differently from the run. `people[i]` carries person i's birth year as the overlay ages it
 * (startCalendarYear − age at year 0, never the entered birth year); the aggregated pre-tax pool's static
 * owner is people[0] (the survivor inherits it — handled per-year by the caller's `householdYears`
 * regime, whose living sets must hold THESE references: the overlay matches them by identity). With a
 * per-year stream supplied, `household.owner`/`spouse` are never read for the resolution (only
 * `startCalendarYear` is); the config is the EXHAUSTIVE-OFF pass-through (no household) unless tax or RMD
 * is on. No overlay ⇒ no people. Where a birth month splits the year someone turns 65, the household carries that year's
 * months (`turning65.partYearsFor`), worked out here once for every path.
 */
export function overlayHouseholdFor(params: SimulationParams): {
  readonly people: readonly OverlayPerson[]
  readonly config: TaxOverlayConfig
} {
  const overlay = params.overlay
  const overlayPeople: readonly OverlayPerson[] = overlay
    ? params.people.map((pp) => ({ birthYear: overlay.startCalendarYear - pp.currentAge }))
    : []
  const owner = overlayPeople[0]
  const spouse = overlayPeople[1]
  const partYears = overlay ? partYearsFor(params.people, overlay.medicareOnsetSimYear, overlay.medicareMidFirstYear, overlay.preMedicareCover) : undefined
  const config: TaxOverlayConfig =
    overlay && (overlay.taxEnabled || overlay.rmdEnabled) && owner
      ? {
          taxEnabled: overlay.taxEnabled,
          rmdEnabled: overlay.rmdEnabled,
          household: {
            startCalendarYear: overlay.startCalendarYear,
            filing: overlay.filing,
            owner,
            ...(spouse ? { spouse } : {}),
            // The state-tax unit: thread the household state (presence-keyed — absent ⇒ the field is
            // omitted ⇒ the engine's structural `+ 0` no-op, byte-identical to the spine). The engine
            // keys pricing on `isPricedState` membership; the BUILT `params.overlay.retirementState`
            // is what the S5 producer's-output predicate reads (never a geography re-derivation).
            ...(overlay.retirementState !== undefined ? { retirementState: overlay.retirementState } : {}),
            // The years someone's Medicare starts partway through: presence-keyed, so a run with none keeps the whole-year
            // expressions.
            ...(partYears !== undefined ? { partYears } : {}),
            // The joint returns before the plan, on a run of one person whose spouse has passed.
            ...(params.lateSpouse !== undefined ? { jointReturnThrough: params.lateSpouse.passedYear } : {}),
          } satisfies Household,
        }
      : { taxEnabled: false, rmdEnabled: false }
  return { people: overlayPeople, config }
}

/**
 * One future's own health lists and part years, where its deaths change them (`OverlayParams.coverByFuture`); else the run's own, the
 * same objects. Futures with the same deaths, as the lists can tell them, share one answer.
 */
function futureHealthReader(params: SimulationParams, config: TaxOverlayConfig): (deathOffsets: readonly number[]) => { readonly own: FutureStreams | undefined; readonly config: TaxOverlayConfig } {
  const run = { own: undefined, config }
  const overlay = params.overlay
  const inputs = overlay?.coverByFuture
  if (overlay === undefined || inputs === undefined) return () => run
  const byDeaths = new Map<string, ReturnType<ReturnType<typeof futureHealthReader>>>()
  return (deathOffsets) => {
    const deaths = deathsThatMatter(inputs, deathOffsets)
    const key = deaths.join(',')
    const known = byDeaths.get(key)
    if (known !== undefined) return known
    const own = streamsForFuture(inputs, deathOffsets)
    let answer = run as ReturnType<ReturnType<typeof futureHealthReader>>
    if (own !== undefined) {
      const splits = 'household' in config && config.household.partYears !== undefined
      if (!splits) answer = { own, config }
      else {
        const { partYears: _run, ...household } = config.household
        const partYears = partYearsFor(params.people, overlay.medicareOnsetSimYear, overlay.medicareMidFirstYear, own.preMedicareCover, deathOffsets)
        answer = { own, config: { ...config, household: { ...household, ...(partYears !== undefined ? { partYears } : {}) } } }
      }
    }
    byDeaths.set(key, answer)
    return answer
  }
}

/**
 * The price shift of the run these params build (higher inflation, the engine-stresses plan's KTD6): 0 without
 * `inflationShift`, else its points starting after the plan's own build year (`priceShiftFor`). The ONE read for a caller
 * that holds a run's params and prices a line outside the year loop (the rails' committed income, the working-year
 * picture, the conversion lines), so each reads the value the loop itself builds from the same two fields
 * ({@link overlayHouseholdFor}'s `startCalendarYear` is the overlay's). A shift with no overlay is a run `validateParams`
 * refuses, and it throws here too: a shifted line with no build year has no year to start after.
 */
export function priceShiftOfRun(params: SimulationParams): PriceShift {
  if (params.overlay === undefined) {
    if (params.inflationShift === undefined && params.inflationRate === undefined) return 0
    throw new Error('[simulate] priceShiftOfRun: inflationShift and inflationRate need the tax overlay (it carries the plan’s build year)')
  }
  return priceShiftFor(params.inflationShift, params.overlay.startCalendarYear, params.inflationRate)
}

/** The state B9 prices taxes pay as a class of its own (Pennsylvania): its tax on pay is the household's to put in W, so a year
 *  that does not read W must carry it. */
const taxesPayByClass = (state: OverlayParams['retirementState']): boolean =>
  state !== undefined && isPricedState(state) && STATE_TAX_PROFILES[state].baseSystem === 'class-based'

/** The sim year a budget's own years are counted from: the last stop, or the first where retirement spending starts there
 *  (`AccumulationParams.retirementSpending`). The one home, for the year's spend and for `validateParams`' containment gate. */
const budgetYearZero = (params: SimulationParams, lastStop: number): number => params.overlay?.accumulation?.retirementSpending?.fromYear ?? lastStop

const MONTHS_A_YEAR = 12

/** A part year is 1 to 11 whole months: 0 is a stop on January 1, and 12 is a stop the year after. */
const partYearMonths = (months: number): boolean => Number.isInteger(months) && months >= 1 && months < MONTHS_A_YEAR

/** How many months of sim year `t` anyone is at work on a path with these death years: 12, or, where everyone who still works
 *  stops this year, the latest of their months. Read in each future, never once for the plan: where the last stopper has died,
 *  the other one's stop year is the one that ends the working years. */
const monthsSomeoneWorks = (t: number, offsets: readonly PersonOffsets[], deathOffsets: readonly number[]): number => {
  let months = 0
  for (let i = 0; i < offsets.length; i++) if (t < (deathOffsets[i] ?? 0)) months = Math.max(months, monthsWorkedIn(offsets[i]!, t))
  return months
}

/** The months of a split year charged at the working year's cost, for the pay check ({@link WorkedMonths}): `months` of them, with
 *  `cost` the year's whole W_t and `wages` its pay. Pay that is even over the year goes by the month, and its deposits with it.
 *  Where a main job ends by then, its pay comes first and all of that person's deposits are in. */
function workedMonthsIn(t: number, months: number, cost: number, wages: readonly number[], params: SimulationParams, accumulation: AccumulationParams, offsets: readonly PersonOffsets[], deathOffsets: readonly number[], allAlive: boolean): WorkedMonths {
  const share = months / MONTHS_A_YEAR
  const paidBefore = params.people.map((p) => payShareBefore(p, t, months))
  const ownDeposits = ownDepositsForYear(t, accumulation, offsets, deathOffsets, params.people, params.overlay?.medicareOnsetSimYear, paidBefore.map((x) => (x === undefined ? share : 1)))
  return {
    share,
    pay: wages.reduce((sum, pay, i) => sum + pay * (paidBefore[i] ?? share), 0),
    ownDeposits,
    cost: cost * share,
    kept: allAlive ? (accumulation.workingYearLeftOverSavedReal ?? 0) : 0,
  }
}

/** What a budget charges whole in the year a stop splits: its lines that end or repeat. Their years count from the stop ("for 10
 *  years", "every 8 years"), so a first one by the month would lose part of it for good: rosy. What every year charges goes by
 *  the month. Read off the profiles: what year 0 holds above the lowest year. */
function chargedWholeAtStop(budget: CompiledBudget, r: number, t: number): number {
  const aboveLowest = (xs: readonly number[]): number => (xs[0] ?? 0) - xs.reduce((least, x) => Math.min(least, x), xs[0] ?? 0)
  let whole = aboveLowest(budget.sticky) + r * (aboveLowest(budget.scalableEssentials) + aboveLowest(budget.discretionary))
  for (const track of budget.rated ?? []) whole += (track.route === 'sticky' ? 1 : r) * (track.factorByT[t] ?? 0) * aboveLowest(track.amountByK)
  return whole
}

/**
 * The full cash decomposition for one year: the survivor-adjusted spending, the earned-income
 * bridge (alive AND still working), the ongoing other-income gross (R40 · death-gated, NOT
 * retire-truncated — it keeps paying after work stops), the Social-Security benefit (summed while
 * both claim; the larger single benefit once a survivor remains — the step-down), and the clamped
 * `net` withdrawal the portfolio must fund (`max(0, spending − earned − ongoing − ss)`).
 *
 * `net` and `ss` play DISTINCT roles downstream: `net` is the cash the portfolio funds (SS + the
 * ongoing-income gross have already reduced it); `ss` is the SAME benefit the U2 tax overlay taxes
 * as provisional income. The R40 taxable portion rides the same KTD-9 split the overlay applies:
 * `ongoingTaxableGrossUp` is the taxable the overlay grosses up for + nets (seam 2), and
 * `ongoingTaxableIrmaaOnly` is the working-year-clamped taxable that feeds IRMAA-MAGI but NOT the
 * gross-up netting (the wages fund its tax outside the portfolio — no phantom withdrawal, KTD-9).
 * The clamp (`accumulating && livingWorker`) is single-sourced HERE so the two seams can never
 * disagree about which years are clamped. Consumes ZERO draws (CRN-safe — a pure function of the
 * death timeline + the financial inputs).
 *
 * THE PAY CHECK (`docs/plans/features/working-year-pay-check-build-spec.md`, KTD1 / KTD6 / KTD10). W
 * (`accumulation.workingYearCostReal`) keys everything new, so a W-absent call is the pre-check
 * function bit for bit. With W present:
 *  - `schedule` is REQUIRED — this path's earnings-test schedule (`earningsTestSchedule`, built on the
 *    SAME death timeline) — and the year's one `ss` is the schedule's PAID figure in EVERY year, worked
 *    or retired (R11): withheld while someone works before full retirement age, credited later. `net`,
 *    the floor's `ssBenefit`, taxable SS, IRMAA-MAGI and the check's cash all read that one number, so
 *    withheld benefits are never taxed (R15). A schedule without W throws too: it would move nothing
 *    the run is keyed on.
 *  - a clamped year also carries {@link WorkingYearCheckTerms} on `workingYearCheck`: each living
 *    worker's gross pay, the ongoing other-income gross, the household's OWN deposits
 *    ({@link ownDepositsForYear}), W_t ({@link workingYearCostForYear}) and, in a year a loan is charged, the year's
 *    loan payments whole beside it (gap 4's U12, KTD8). The tax overlay adds the
 *    payroll tax and the tax on the outside income and composes the shortfall
 *    (`taxOverlay.workingYearCashLines`). `net`, `netFloor`, the clamp and the deposits are untouched
 *    (R11): the shortfall is drawn on top of `net`, never through it.
 */
export function cashTermsForYear(
  t: number,
  params: SimulationParams,
  offsets: readonly PersonOffsets[],
  deathOffsets: readonly number[],
  higherClaimOffset: number,
  schedule?: EarningsTestSchedule,
  /** The year-by-year table's per-person income (workbench plan U3): when passed, it is reset and filled
   *  from this call's own per-person terms. Observation only: no returned figure reads it. */
  incomeOut?: YearIncomeByPerson,
): {
  readonly net: number
  /** P3·U9 — the FLOOR (essentials-only) track's portfolio-funded withdrawal, through the
   *  SAME clamp/income terms as `net` (one call, two nets — the income work is track-
   *  invariant). Equals `net` when no budget construct is present (the degenerate);
   *  consumed only by the budget run's second decumulation pass. */
  readonly netFloor: number
  /** In a year nobody works: the income above the year's spending, and above its essentials (0 elsewhere). It pays the
   *  year's health premiums and income tax before savings do (`TaxYearInputs.incomeAboveSpending`). */
  readonly incomeAbove: number
  readonly incomeAboveFloor: number
  readonly ss: number
  readonly ongoingTaxableGrossUp: number
  readonly ongoingTaxableIrmaaOnly: number
  /** What the year's taxable pay leaves out of its living workers' pay: their own pre-tax deposits and the health premiums taken
   *  before tax (0 in an unclamped year). Medicare's surcharge income takes the same dollars off, so one year has one pay
   *  figure ({@link medicareIncomeOverride}). */
  readonly payLeftOut: number
  /** The 3.8% surtax build's KTD4: the investment part of `ongoingTaxableGrossUp`, split on the SAME clamp — the
   *  year's ongoing investment income in an UNCLAMPED year, 0 in a clamped one (where it rides
   *  `workingYearOutside.ordinaryBaseInvestment` instead). Priced since the surtax build's U3 (the 3.8% surtax, `taxCore.netInvestmentIncomeTax`). */
  readonly ongoingInvestmentGrossUp: number
  /** The year's NON-PORTFOLIO household income (U7 e1b) = earned + ongoing other income + SS — every
   *  dollar that funds spending BEFORE any portfolio withdrawal. UNCLAMPED by the §7 working-year
   *  draw clamp (the clamp zeroes the WITHDRAWAL, never the income). Pure observation; consumed by the
   *  survivor income step-down's counterfactual, never by the decumulation. */
  readonly nonPortfolioIncomeReal: number
  /** The year's FULL-track spend — the survivor-adjusted `spending` `net` is computed from, before any
   *  income nets against it or the working-year clamp zeroes the draw. Pure observation; consumed by
   *  {@link survivorSpendingBasis} (the survivor card's basis line), never by the decumulation. */
  readonly spendingReal: number
  /** The year's essentials-only spend, the one `netFloor` is computed from (equals `spendingReal`
   *  without a budget). Pure observation, read by the year-by-year table's floor pass. */
  readonly essentialsSpendingReal: number
  /** Gap 4's U6 and U12 (KTD8): the loan payments charged this year (the same on both tracks). In a year the run draws
   *  for, they sit inside `spendingReal` and `essentialsSpendingReal`; in a clamped working year with W, they are the pay
   *  check's own line (`workingYearCheck.loanPayments`), outside both spends. 0 when the run carries no loans, nothing is
   *  owed, or the year is a clamped working year with no W (R8). Pure observation, read by the year-by-year table's
   *  `loanPayments`. */
  readonly loanReal: number
  /** Long-term care charged this year (`SimulationParams.longTermCare`), the loans' shape: inside `spendingReal` and
   *  `essentialsSpendingReal` in a year the run draws for, the pay check's own line (`workingYearCheck.careCost`) in a
   *  clamped working year with W. 0 when the run carries no care cost, no one is in a care year, or the year is a clamped
   *  working year with no W. Pure observation, read by the year-by-year table's `careCost`. */
  readonly careReal: number
  /** The year's purchases (`SimulationParams.purchasesReal`), the loans' shape: inside both spends in a year the run draws
   *  for, the pay check's own line (`workingYearCheck.purchaseCost`) in a clamped working year with W. 0 when none is
   *  charged, or the year is a clamped working year with no W. Pure observation, read by the table's `purchaseCost`. */
  readonly purchaseReal: number
  /** The care card's box stopped the year's expenses (`SimulationParams.careHome`). Pure observation, read by what the
   *  household could itemize: a cost that is no longer spent is not deducted. */
  readonly stoppedByCare: boolean
  /** The working-year tax floor (2026-10-20): the year's OUTSIDE income when the §7 clamp fires —
   *  B = Σ over the LIVING workers of max(0, `earnedIncomeReal_i` − that person's own pre-tax deferral
   *  this year, read BEFORE the employer match merges in) + the clamped ongoing taxable (KTD2/KTD4),
   *  and I = Σ of the entered working-year investment income of the members working this year
   *  (KTD11), and B's investment part (the clamped ongoing investment income; the surtax build's KTD5).
   *  `undefined` in every UNCLAMPED year (a hole on the overlay's stream). Decided by the SAME
   *  clamp as `net` and the KTD-9 split, so the floor and the clamp can never disagree on a year. */
  readonly workingYearOutside: WorkingYearOutsideIncome | undefined
  /** The pay check (KTD6): the clamped year's terms the overlay composes into the shortfall — present
   *  in exactly the years `workingYearOutside` is, and only when W is. `undefined` otherwise. */
  readonly workingYearCheck: WorkingYearCheckTerms | undefined
  /** Map gap 9 (the reacting-spending plan's KTD3): what the year hands a spending rule — its need before the hold at
   *  0, its living spending and the dollars a cut may take. Present only when the run carries `spendingRule`, and
   *  never in a clamped working year (a living worker puts the year before the rule's start, R5a). Pure observation:
   *  each figure is worked out beside the expressions above, which it never feeds. */
  readonly spendingRuleTerms: SpendingRuleYearTerms | undefined
} {
  // W keys the check AND the earnings test (KTD1): a W-present caller holds the path's schedule, and
  // a schedule on a W-absent run is a wiring fault — either mismatch fails loud (burned/062).
  const workingYearCost = params.overlay?.accumulation?.workingYearCostReal
  if (workingYearCost !== undefined && schedule === undefined) {
    throw new Error(
      '[simulate] cashTermsForYear needs the path’s earnings-test schedule when W (workingYearCostReal) is present — the year’s Social Security is the paid figure (R11), never the composed one',
    )
  }
  if (workingYearCost === undefined && schedule !== undefined) {
    throw new Error('[simulate] an earnings-test schedule rides only with W (workingYearCostReal) — W keys the test (KTD1)')
  }
  let aliveCount = 0
  for (let i = 0; i < deathOffsets.length; i++) if (t < (deathOffsets[i] ?? 0)) aliveCount++
  const allAlive = aliveCount === offsets.length

  // P3·U9 — the per-year spend, two tracks. r (the survivor step-down selector) is realized
  // HERE, per path-year, off the sampled death timeline (insight 040 — the first death is a
  // stochastic per-path event) — never baked into the compiled profiles. Un-itemized (budget
  // absent): the flat scalar; its survivor years are `budgetlessSurvivorSpending` — r·S
  // (ratio-on-total, byte-identical to every pre-U9 run) unless the household ENTERED its
  // out-of-pocket medical M, which is then held whole (m + r·(S − m), m = min(M, S) — the
  // 2026-10-08 council's DISCLOSED CONSERVATIVE LEAN, the budget arm's own sticky-medical
  // composition brought to the flat path; insight 055).
  // Itemized: the three-component expansion at k = years since the household work-stop
  // anchor; `sticky` (survivor-fixed costs incl. the injected OOP-medical floor) deliberately
  // does NOT scale at widowhood (council 2026-07-02 — scaling the survivor's fixed costs by
  // the couple ratio understates the survivor floor, the cardinal calm-but-wrong direction).
  // k clamps at 0: a survivor drawing BEFORE the planned work-stop (the worker died early,
  // the §7 clamp stopped firing) spends the budget's own opening-year composition — never an
  // out-of-window 0. The anchor reads PLANNED retirement offsets (windows are calendar-
  // planned; only the ratio is path-realized), so the expansion is deterministic + CRN-safe.
  const budget = params.budget
  // Map gap 9 (KTD3): a spending rule's year terms, worked out only when the run carries a rule, in locals of their
  // own beside the spend below. Under a budget the cuttable dollars are the year's extras (the survivor share and
  // any line at its own rate applied), captured where the budget's three terms are in scope.
  const spendingRule = params.spendingRule
  let ruleExtras = 0
  let spending: number
  let essentialsSpending: number
  if (budget !== undefined) {
    let anchor = 0
    for (const o of offsets) anchor = Math.max(anchor, stopYearOfOffsets(o))
    // The planned stops, but a future whose last living worker dies before them starts retirement then: held at year 0 until the
    // planned stop, a cost that comes every few years would be charged in every year between.
    let worksUntil = 0
    for (let i = 0; i < offsets.length; i++) worksUntil = Math.max(worksUntil, Math.min(stopYearOfOffsets(offsets[i]!), deathOffsets[i] ?? 0))
    const k = Math.max(0, t - Math.min(budgetYearZero(params, anchor), worksUntil))
    const r = allAlive ? 1 : params.survivorSpendingRatio
    let sticky = budget.sticky[k] ?? 0
    let scalableEssentials = budget.scalableEssentials[k] ?? 0
    let discretionary = budget.discretionary[k] ?? 0
    // Gap 4's U4 (KTD1, KTD6): a line that changes at its own rate joins its route's term here, its typed amount at k
    // (its window and repeat, counted from the stop) times its price factor at t (its calendar year's, the same on every
    // tested stop). Absent, the three terms are the profiles' own entries and the sums below are the same as before.
    if (budget.rated !== undefined) {
      for (const track of budget.rated) {
        const charge = (track.factorByT[t] ?? 0) * (track.amountByK[k] ?? 0)
        if (track.route === 'sticky') sticky += charge
        else if (track.route === 'scalableEssentials') scalableEssentials += charge
        else discretionary += charge
      }
    }
    essentialsSpending = sticky + r * scalableEssentials
    spending = essentialsSpending + r * discretionary
    if (spendingRule !== undefined) ruleExtras = r * discretionary
  } else {
    spending = allAlive
      ? params.annualSpendingReal
      : budgetlessSurvivorSpending(
          params.annualSpendingReal,
          params.survivorSpendingRatio,
          params.survivorOopMedicalReal,
        )
    essentialsSpending = spending
  }
  // The rule's living spending L and cuttable dollars X (KTD3), read HERE, before the loan joins the spend: a loan is
  // in neither (R6). The entered out-of-pocket medical is left out of L, held to the year's spending: the budget
  // folds it into its fixed part and has no field for it, so the rule carries it (`heldMedicalReal`); without a
  // budget it is the survivor lean's own figure.
  let ruleLiving = 0
  let ruleCuttable = 0
  if (spendingRule !== undefined) {
    const medical = budget !== undefined ? spendingRule.heldMedicalReal : params.survivorOopMedicalReal
    const m = medical === undefined ? 0 : Math.min(medical, spending)
    ruleLiving = spending - m
    if (budget !== undefined) {
      ruleCuttable = Math.min(ruleExtras, ruleLiving)
    } else {
      const hold = spendingRule.holdFigureReal
      if (hold === undefined) {
        throw new Error(
          '[simulate] cashTermsForYear: a spending rule on a plan with no budget needs its hold figure (holdFigureReal): without it there is no telling what a cut may take',
        )
      }
      // The hold figure steps down in a survivor year the way the spending does (the medical held whole), and only
      // THEN is held to the year's spending: holding first would step it twice. A figure above the spending is never
      // refused (R28): it leaves nothing to cut.
      const stepped = allAlive ? hold : budgetlessSurvivorSpending(hold, params.survivorSpendingRatio, params.survivorOopMedicalReal)
      ruleCuttable = Math.max(0, spending - Math.max(Math.min(stepped, spending), m))
    }
  }

  if (incomeOut) {
    delete incomeOut.pretaxPremium
    for (const xs of [incomeOut.pay, incomeOut.payTaxable, incomeOut.otherGross, incomeOut.otherTaxable]) {
      xs.length = offsets.length
      xs.fill(0)
    }
  }
  let earned = 0
  let ss = 0
  let livingWorker = false
  for (let i = 0; i < offsets.length; i++) {
    const o = offsets[i]
    const death = deathOffsets[i] ?? 0
    if (o === undefined) continue
    const alive = t < death
    if (alive && t < o.retire) {
      const pay = payInYear(o.earnedIncomeReal, t)
      earned += pay
      livingWorker = true
      if (incomeOut) incomeOut.pay[i] = pay
    }
    if (allAlive && alive && params.lateSpouse === undefined) {
      // Own benefit once claimed + the Method-C spousal excess once both spouses have filed — the
      // gates live in {@link bothAliveYearBenefit} (the earnings test reads the same pieces). Its END
      // gate is THIS branch: once a spouse dies, `allAlive` is false and the §202 survivor benefit
      // (below) owns SS. A closed gate adds an exact 0, so the sum is the pre-extraction float.
      const pieces = bothAliveYearBenefit(t, o, higherClaimOffset)
      ss += pieces.own
      ss += pieces.spousal
    }
  }
  // §202 survivor benefit (plan §6): once one spouse has died, the survivor's year is
  // {@link survivorYearBenefit}'s — the larger of their own benefit and the widow(er) benefit on the
  // deceased's record. A lone person's death and an all-dead year pay nothing (ss stays 0).
  if (params.lateSpouse !== undefined) {
    // One person from the start, with a late spouse's record beside them: every year is that same survivor year, read off
    // the pair (`lateSpouse.ts`). `allAlive` stays the one living person's, so no survivor share touches the spending above.
    ss = lateSpouseYear(t, withLateSpouse(params, { people: params.people, offsets, deathOffsets })).paid
  } else if (!allAlive) {
    const survivorYear = survivorYearBenefit(t, params.people, offsets, deathOffsets)
    if (survivorYear !== undefined) ss = survivorYear.paid
  }
  // The pay check (R11): under W the year's one Social Security figure is what the earnings test PAYS —
  // the composed figure itself on a path the test never reaches, or a year with nothing held back and no
  // credit in effect (`earningsTest.ts` pays that float bit for bit).
  if (schedule !== undefined) ss = socialSecurityPaid(schedule, t, ss)

  // C2 §7 — the working-year zero-withdrawal clamp, PRESENCE-GATED on the accumulation construct
  // and DEATH-AWARE. While the construct is present AND at least one LIVING person is still working
  // (`t < deathOffset_i && t < retire_i` — the bridge's own dead-earner predicate shape), the
  // household lives on salary: the spending net is 0, never a portfolio draw (you cannot both save
  // and fund a spending gap from the same household cash — the contribute-and-draw double-count).
  // DEATH-AWARE because a death-blind `t < Y` clamp would zero a surviving retiree's REAL draws for
  // the rest of the runway — flipping the engine's deliberately-conservative survivor paths
  // (survivor step-down above, the dead-earner bridge, the survivor-SS understatement) maximally
  // OPTIMISTIC on exactly the top-of-window candidates that decide a date crowning: the cardinal
  // calm-but-wrong direction. Once the last living worker dies, the clamp simply stops firing and
  // the existing survivor cash semantics draw normally. PRESENCE-gated (never value-derived) so a
  // 1¢ contribution change can never flip the draw regime, and a construct-ABSENT run — every
  // shipped pre-C2 caller — is byte-identical by construction. Direction: the clamp only ever
  // REMOVES withdrawals → weakly higher balances → a weakly earlier date; optimistic ONLY for a
  // household that really draws from the portfolio while working (disclosed — D2 owns the copy).
  // UNDER W (the pay check) that household is priced: `net` stays 0 here, but the overlay composes the
  // year's check from `workingYearCheck` below and draws any shortfall on top of the need, while the
  // deposits stay as entered (R11) — so a short working year DOES draw, and the optimism above is
  // closed for a W-present run.
  // `ss` is NOT clamped: a claimed-while-working benefit still flows to the tax overlay as
  // provisional income (an overlay-forced working-year outflow is legal — §2's overlap-safe fold).
  // R40 seam 1 — the ongoing other-income SELECT (per-owner death-gated, KTD-4/KTD-7), netted into
  // the cash need exactly like SS. It is NOT retire-truncated: a pension/rental keeps paying after
  // work stops. The select runs only when the income construct is present (presence-keyed — an
  // income-absent run never calls it, so reduce-to-spine is byte-identical by construction).
  const income = params.overlay?.income
  const sel =
    income !== undefined
      ? ongoingIncomeForYear(t, income, deathOffsets, incomeOut ? { gross: incomeOut.otherGross, taxable: incomeOut.otherTaxable } : undefined)
      : { gross: 0, taxable: 0, investment: 0 }

  const accumulating = params.overlay?.accumulation !== undefined
  // The clamp single-sources the working-year regime (C2 §7): a living worker on the accumulation
  // construct lives on salary → net 0. The R40 taxable portion splits on the SAME clamp (KTD-9):
  //  - UNCLAMPED ⇒ `ongoingTaxableGrossUp` (the overlay grosses it up for tax AND nets it into the
  //    withdrawal — the income funds the spend, then what is above the spend pays the tax, then the portfolio).
  //  - CLAMPED working year ⇒ `ongoingTaxableIrmaaOnly` (the wages fund the income's tax OUTSIDE
  //    the portfolio, so it must NOT mint a phantom gross-up withdrawal — but it STILL lifts
  //    IRMAA-MAGI, where the wages alone do not reach; the engine owns each modeled stream's
  //    IRMAA-MAGI contribution in all years — KTD-9). Since the working-year tax floor (2026-10-20,
  //    KTD2) the same dollars also sit in the year's tax BASE (`workingYearOutside.ordinaryBase`
  //    below) — income whose own tax the household pays outside the portfolio, so a conversion or RMD
  //    on top of it is priced in the brackets the household's income really reaches.
  const clamped = accumulating && livingWorker
  // A year between two stops where retirement spending started at the first: still clamped (the worker's pay is a pay
  // check), and its cost below is the year's retirement spending.
  const early = params.overlay?.accumulation?.retirementSpending
  const between = clamped && early !== undefined && t >= early.fromYear
  // A year someone stops partway through: the months charged at the working year's cost, to the last stop's month or, where
  // retirement spending starts at the first, to that one's. The rest of the year charges what a retired year does.
  const monthsAtWork = clamped ? monthsSomeoneWorks(t, offsets, deathOffsets) : 0
  const monthsAtCost = between ? (t === early.fromYear ? (early.monthsBefore ?? 0) : 0) : monthsAtWork
  const chargesRetired = !clamped || monthsAtCost < MONTHS_A_YEAR
  // Gap 4's U6 (KTD8): the household's loans, in a year the run draws for. Sticky essentials on BOTH tracks, outside the
  // survivor share (a death never shrinks a loan, R8), so the floor's need and the full need each carry the same payment.
  // A clamped working year adds none of it to the spend: the household lives on salary there, so under W the loan rides
  // the pay check's terms below as that year's own cash line (gap 4's U12), and with no W it is charged nowhere (R8).
  // Absent, nothing below reads the series and `spending` is the same expression as before.
  let loanReal = 0
  // The long-term care card's box: from the year everyone still living is in a care home, the living spending stops and the
  // entered medical figure goes on (or the year's own spending where that is less). It is read here, before medical's
  // growth, the loans and the care cost join, so each of those is charged as before. A clamped working year is untouched, but for one that charges
  // retirement spending (between two stops, or after a stop partway through it): that spending has started, so it stops too.
  const stopLiving = params.careHome?.stopLiving
  let stoppedByCare = false
  if (stopLiving !== undefined && params.careHome !== undefined && chargesRetired) {
    const start = careHomeStart(params.longTermCare ?? [], params.careHome.inCareHome, deathOffsets)
    if (start !== undefined && t >= start) {
      stoppedByCare = true
      spending = Math.min(spending, stopLiving.heldMedicalReal)
      essentialsSpending = Math.min(essentialsSpending, stopLiving.heldMedicalReal)
      ruleLiving = 0
      ruleCuttable = 0
    }
  }
  // Out-of-pocket medical's growth over prices (the finish plan's step 8, item 2): the entered figure is already inside the
  // spending, so only the dollars above it are added, whole on both tracks and outside the survivor share and the spending
  // rule (as the entered figure is held whole). A clamped working year lives on salary: its one flat cost holds the entered
  // figure, ungrown. A year that charges retirement spending, or the months of it that do, charges it grown, like any year of it.
  if (params.medicalGrowthReal !== undefined && chargesRetired) {
    const grown = params.medicalGrowthReal[t] ?? 0
    essentialsSpending += grown
    spending += grown
  }
  if (params.loanPaymentsReal !== undefined && !clamped) {
    loanReal = params.loanPaymentsReal[t] ?? 0
    essentialsSpending += loanReal
    spending += loanReal
  }
  // Long-term care (Build 1): each person's care cost in the last years of that person's life on THIS timeline, the
  // loans' way: sticky on both tracks, outside the survivor share and the spending rule, and in a clamped working year
  // the pay check's own line below. Absent, nothing here runs; in a year no one is in care, nothing is added.
  let careReal = 0
  const careDue = params.longTermCare !== undefined ? careCostForYear(params.longTermCare, t, deathOffsets) : 0
  if (careDue > 0 && !clamped) {
    careReal = careDue
    essentialsSpending += careDue
    spending += careDue
  }
  // The purchases (the spending-by-year build), the loans' way again: sticky on both tracks, outside the survivor share, and
  // below the rule's own read above, so a style never cuts one. In a clamped working year they are the pay check's own line.
  let purchaseReal = 0
  const purchaseDue = params.purchasesReal !== undefined ? (params.purchasesReal[t] ?? 0) : 0
  const oneOffDue = params.oneOffPurchasesReal !== undefined ? (params.oneOffPurchasesReal[t] ?? 0) : 0
  if (purchaseDue > 0 && !clamped) {
    purchaseReal = purchaseDue
    essentialsSpending += purchaseDue
    spending += purchaseDue
  }
  const net = clamped ? 0 : Math.max(0, spending - earned - sel.gross - ss)
  const netFloor = clamped ? 0 : Math.max(0, essentialsSpending - earned - sel.gross - ss)
  // The working-year tax floor (2026-10-20): the clamped year's outside income, read on the SAME
  // alive∧working filter the clamp and `contributionsForYear` use. Each worker's pay is taxed net of
  // their OWN pre-tax deferral (§402(e)(3) — W-2 Box 1 excludes 401(k)/403(b) elective deferrals;
  // §62(a)(7) for an IRA deposit he deducts: `deductedDepositsOf`), read before the employer match merges in (the match is never
  // the worker's income); HSA is not subtracted (a disclosed simplification, filed). Floored at 0 per
  // person: contributions above pay are never a negative wage. Computed ONLY in a clamped year, so
  // every unclamped year's hot path is untouched.
  let workingYearOutside: WorkingYearOutsideIncome | undefined
  // The pay check (KTD6): under W the same clamped year carries the terms the overlay composes into the
  // shortfall — read on the same alive∧working filter, from the same ongoing select, in the same block,
  // so the check and the floor can never disagree on a year.
  let workingYearCheck: WorkingYearCheckTerms | undefined
  let payLeftOut = 0
  if (clamped) {
    const accumulation = params.overlay?.accumulation
    const deferrals = accumulation?.contributionsByPerson
    const investment = accumulation?.workingYearInvestmentByPerson
    const pretaxPremium = pretaxPremiumTermsOf(params)
    // The wages payroll tax is figured on, only where a premium leaves them: `wagesByPerson` is the year's cash in too, and
    // the premium is already money out, inside the year's cost.
    let payrollWagesByPerson: number[] | undefined
    const wagesByPerson: number[] | undefined = workingYearCost !== undefined ? new Array<number>(offsets.length).fill(0) : undefined
    let taxablePay = 0
    let investmentIncome = 0
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i]
      if (o === undefined) continue
      if (t < (deathOffsets[i] ?? 0) && t < o.retire) {
        const pay = payInYear(o.earnedIncomeReal, t)
        const premium = pretaxPremium === undefined ? 0 : pretaxPremiumInYear(pretaxPremium, i, t, allAlive)
        const personTaxablePay = taxablePayOf(pay, deductedDepositsOf(deferrals?.[i], t), premium)
        taxablePay += personTaxablePay
        payLeftOut += pay - personTaxablePay
        if (incomeOut) {
          incomeOut.payTaxable[i] = personTaxablePay
          if (premium > 0) incomeOut.pretaxPremium = (incomeOut.pretaxPremium ?? 0) + premium
        }
        investmentIncome += investment?.[i] ?? 0
        if (wagesByPerson !== undefined) wagesByPerson[i] = pay
        if (payrollWagesByPerson !== undefined) payrollWagesByPerson[i] = pay
        if (premium > 0 && wagesByPerson !== undefined) {
          payrollWagesByPerson ??= [...wagesByPerson]
          payrollWagesByPerson[i] = Math.max(0, pay - premium)
        }
      }
    }
    // The surtax build's KTD5: B's investment part is the clamped ongoing investment income (pay is never
    // investment income), carried beside B for the floor's readings, each of which prices it (the surtax build's U3, KTD5).
    workingYearOutside = { ordinaryBase: taxablePay + sel.taxable, investmentIncome, ordinaryBaseInvestment: sel.investment }
    // The interest and dividends of whoever has stopped and is still alive: the marketplace discount's income alone.
    const stopped = accumulation?.stoppedInvestmentByPerson
    if (stopped !== undefined) {
      let stoppedInvestment = 0
      for (let i = 0; i < offsets.length; i++) if (t < (deathOffsets[i] ?? 0) && t >= (offsets[i]?.retire ?? 0)) stoppedInvestment += stopped[i] ?? 0
      workingYearOutside = { ...workingYearOutside, stoppedInvestment }
    }
    if (accumulation !== undefined && workingYearCost !== undefined && wagesByPerson !== undefined) {
      // Gap 4's U12 (R8, KTD8): the year's loan payments, whole (never the survivor share W_t takes), as the check's own
      // line beside W. Carried only in a year a loan is charged, so a loanless run's terms keep their shape.
      const loan = params.loanPaymentsReal !== undefined ? (params.loanPaymentsReal[t] ?? 0) : 0
      if (loan > 0) loanReal = loan
      // Long-term care in a working year: whole, its own line beside W and the loan, carried only in a care year.
      if (careDue > 0) careReal = careDue
      // The year's purchases: whole, their own line after the care, carried only in a year one is charged.
      if (purchaseDue > 0) purchaseReal = purchaseDue
      const payrollWages = payrollWagesByPerson ?? wagesByPerson
      const yearCost = (): number => {
        if (monthsAtCost === MONTHS_A_YEAR) return workingYearCostForYear(params, workingYearCost, allAlive)
        // The later job's premiums come out of pay for the months it is worked past the first stop.
        const premiums = between ? (early.premiumsReal ?? 0) : 0
        if (monthsAtCost === 0) return spending + (monthsAtWork === MONTHS_A_YEAR ? premiums : (premiums * monthsAtWork) / MONTHS_A_YEAR)
        const whole = budget === undefined || stoppedByCare ? 0 : chargedWholeAtStop(budget, allAlive ? 1 : params.survivorSpendingRatio, t)
        return (
          (workingYearCostForYear(params, workingYearCost, allAlive) * monthsAtCost + (spending - whole) * (MONTHS_A_YEAR - monthsAtCost) + premiums * Math.max(0, monthsAtWork - monthsAtCost)) / MONTHS_A_YEAR + whole
        )
      }
      workingYearCheck = {
        wagesByPerson,
        ...(payrollWagesByPerson !== undefined ? { payrollWagesByPerson } : {}),
        ongoingGross: sel.gross,
        ownDeposits: ownDepositsForYear(t, accumulation, offsets, deathOffsets, params.people, params.overlay?.medicareOnsetSimYear),
        // A year between charges the full retirement spending on both tracks, as every working year charges its whole cost
        // (R10): the essentials-only date reads late, the careful side. The premiums are held whole after a death.
        workingYearCost: yearCost(),
        // What the months charged at that cost leave is spent, never carried past the stop.
        ...(monthsAtCost > 0 && monthsAtCost < MONTHS_A_YEAR
          ? { workedMonths: workedMonthsIn(t, monthsAtCost, workingYearCostForYear(params, workingYearCost, allAlive), wagesByPerson, params, accumulation, offsets, deathOffsets, allAlive) }
          : {}),
        // The state tax on pay earned in the months the working year's cost, which holds it, does not charge.
        ...(between && taxesPayByClass(params.overlay?.retirementState)
          ? { stateTaxedPay: payrollWages.reduce((sum, pay, i) => sum + (monthsAtCost === 0 || pay === 0 ? pay : (pay * Math.max(0, monthsWorkedIn(offsets[i]!, t) - monthsAtCost)) / monthsWorkedIn(offsets[i]!, t)), 0) }
          : {}),
        ...(loan > 0 ? { loanPayments: loan } : {}),
        ...(careDue > 0 ? { careCost: careDue } : {}),
        ...(purchaseDue > 0 ? { purchaseCost: purchaseDue } : {}),
        ...(oneOffDue > 0 ? { oneOffPurchases: oneOffDue } : {}),
        ongoingTaxable: sel.taxable,
        investmentIncome,
        // Build 2's KTD5: the SAME boolean W_t reads, carried, so the left-over credit's survivor gate can
        // never disagree with the year's pricing.
        allAlive,
      }
    }
  }
  return {
    net,
    netFloor,
    incomeAbove: livingWorker ? 0 : Math.max(0, 0 - (spending - earned - sel.gross - ss)),
    incomeAboveFloor: livingWorker ? 0 : Math.max(0, 0 - (essentialsSpending - earned - sel.gross - ss)),
    ss,
    ongoingTaxableGrossUp: clamped ? 0 : sel.taxable,
    ongoingTaxableIrmaaOnly: clamped ? sel.taxable : 0,
    payLeftOut,
    ongoingInvestmentGrossUp: clamped ? 0 : sel.investment,
    // The raw non-portfolio income (U7 e1b) — earned + ongoing + SS, independent of the draw clamp.
    nonPortfolioIncomeReal: earned + sel.gross + ss,
    // The year's full-track spend itself (the survivor card's basis, ruled 2026-10-14) — the SAME
    // `spending` the `net` above was computed from, exposed unchanged (an observation: no arithmetic
    // added to the hot path, so every existing output is byte-identical).
    spendingReal: spending,
    essentialsSpendingReal: essentialsSpending,
    loanReal,
    careReal,
    purchaseReal,
    stoppedByCare,
    workingYearOutside,
    workingYearCheck,
    // The rule's year terms (KTD3). `netUnclamped` is the expression `net` holds at 0, written again here so the
    // line above stays as it was.
    spendingRuleTerms:
      spendingRule !== undefined && !clamped
        ? { netUnclamped: spending - earned - sel.gross - ss, living: ruleLiving, cuttable: ruleCuttable, ...(oneOffDue > 0 ? { oneOffs: oneOffDue } : {}), ...((params.loanPayoffsReal?.[t] ?? 0) > 0 ? { loanPayoffs: params.loanPayoffsReal![t]! } : {}), ...(stoppedByCare ? { stoppedByCare: true as const } : {}) }
        : undefined,
  }
}

/**
 * The working-year income Medicare's surcharge reads on one path: the entered figures (whole pay plus investment income,
 * `healthcareStreams.ts`) less what each year's taxable pay left out, because Medicare's income is adjusted gross income plus
 * tax-free interest (42 U.S.C. §1395r(i)(4)), and pre-tax deposits and premiums are out of it (26 U.S.C. §§402(e)(3), 125).
 * `payLeftOut` is the tax's own subtraction ({@link cashTermsForYear}), so the two can never disagree on a year.
 * Nothing left out on the path: the entered list itself, the same object. Floored at 0 for a direct caller whose entered
 * figure is under the pay.
 */
export function medicareIncomeOverride(entered: readonly number[], payLeftOut: readonly number[] | undefined): readonly number[] {
  return payLeftOut === undefined ? entered : entered.map((x, t) => Math.max(0, x - (payLeftOut[t] ?? 0)))
}

/** One year's cash as `simulate`'s assembly saw it, kept for the year-by-year table (workbench plan U3). */
interface LedgerYearCash {
  readonly income: YearIncomeByPerson
  readonly ss: number
  /** earned + other gross + SS: the call's own `nonPortfolioIncomeReal`. */
  readonly nonPortfolio: number
  readonly spendFull: number
  readonly spendFloor: number
  /** The year's loan payments (gap 4's U6 and U12): the call's own `loanReal` — inside both spends in a year the run
   *  draws for, the pay check's own line in a clamped year with W. */
  readonly loan: number
  /** The year's long-term care cost: the call's own `careReal`, placed as the loan is. */
  readonly care: number
  /** The year's purchases: the call's own `purchaseReal`, placed as the loan is. */
  readonly purchase: number
  /** The §7 clamp fired: a working year the run holds to salary. */
  readonly clamped: boolean
}

/**
 * One year of the year-by-year table: the loop's row joined, by its `t`, to that year's cash from the call
 * that set the year's net (insight 081). Spending is the recorded pass's, `trackSpend` (the floor's essentials on the
 * floor pass; on a spending rule's pass, the entered spending plus the dollars the rule moved it by, map gap 9's KTD8);
 * a clamped working year shows what it costs (W) where the household gave it. Income not
 * kept (R13): a retired year's income past its spending, premiums and tax (the row's `incomeLeft`), or a working year's left over past its credit,
 * both on the printed grain where the credit is (insight 146). In a year split at a stop, what the worked months leave is there too,
 * as it is in the whole working years before it, never in the spending.
 */
function ledgerYearRow(row: LedgerLoopRow, cash: LedgerYearCash, trackSpend: number): LedgerYearRow {
  // A clamped year spends W_t, plus its loan line where the check charged one (gap 4's U12, KTD8: the row's `spending`
  // holds the loan in every year, so the year's money in and out still balance against the check's left over).
  const wy = row.workingYear
  const workingSpending =
    wy === undefined ? undefined : wy.loanPayments !== undefined ? wy.workingYearCost + wy.loanPayments : wy.workingYearCost
  // A working year's care line joins its spending the same way, so money in and out still balance. No care, no `+ 0`.
  const withCare = workingSpending !== undefined && wy?.careCost !== undefined ? workingSpending + wy.careCost : workingSpending
  // The year's purchases join it the same way.
  const withPurchases = withCare !== undefined && wy?.purchaseCost !== undefined ? withCare + wy.purchaseCost : withCare
  const leftWhileWorking = wy?.spentWhileWorking ?? 0
  const spending = !cash.clamped ? trackSpend : withPurchases !== undefined && leftWhileWorking > 0 ? withPurchases - leftWhileWorking : withPurchases
  let incomeNotKept: number
  if (!cash.clamped) incomeNotKept = row.incomeLeft === undefined ? Math.max(0, cash.nonPortfolio - trackSpend) : row.incomeLeft - (row.incomeSaved ?? 0)
  else if (row.workingYear === undefined) incomeNotKept = 0
  else
    incomeNotKept = Math.max(
      0,
      workingYearBottomLine(Math.max(0, row.workingYear.leftOver)) -
        workingYearBottomLine(row.leftOverCredit) -
        (row.workingYear.paidFromLeftOver === undefined ? 0 : workingYearBottomLine(row.workingYear.paidFromLeftOver)),
    ) + leftWhileWorking
  return {
    ...row,
    payByPerson: cash.income.pay,
    payTaxableByPerson: cash.income.payTaxable,
    ...(cash.income.pretaxPremium !== undefined ? { pretaxPremium: cash.income.pretaxPremium } : {}),
    otherIncomeByPerson: otherIncomeByPerson(cash),
    socialSecurity: cash.ss,
    ...(spending !== undefined ? { spending } : {}),
    // Gap 4's U6 (KTD8): only in a year a loan was charged, so a plan with none writes no key on any row.
    ...(cash.loan > 0 ? { loanPayments: cash.loan } : {}),
    ...(cash.care > 0 ? { careCost: cash.care } : {}),
    ...(cash.purchase > 0 ? { purchaseCost: cash.purchase } : {}),
    incomeNotKept,
  }
}

/** A year's other income by person, as a table's year carries it. */
function otherIncomeByPerson(cash: LedgerYearCash): LedgerYearRow['otherIncomeByPerson'] {
  return cash.income.otherGross.map((gross, i) => ({ gross, taxable: cash.income.otherTaxable[i] ?? 0 }))
}

/**
 * What a year from the run-out on paid and fell short by (the after-run-out plan's Phase B, KTD8): the one arithmetic of
 * the run-out year and of every year after it. `gap` is signed: the year's spending, income tax and premiums less the
 * money it had, so above 0 the year fell short and below 0 income was left. The short part comes off the spending first;
 * what is beyond the spending is tax and premiums no one paid. The loans are the first spending paid (A1).
 */
export function paidFromRunOutOn(spendingAsked: number, loanOwed: number, gap: number): LedgerYearPaid {
  const shortBy = Math.max(0, gap)
  const spendingPaid = Math.max(0, spendingAsked - shortBy)
  return {
    spendingAsked,
    spendingPaid,
    loanOwed,
    loanPaid: Math.min(loanOwed, spendingPaid),
    shortBy,
    unpaidBills: Math.max(0, shortBy - spendingAsked),
    incomeLeft: Math.max(0, -gap),
  }
}

/** One year as {@link loansStillOwed} reads it, on the plan as entered: its loans, its income, and the spending each track asks for, the
 *  loans in it. A year held to salary asks for what it costs to work. */
interface LoanYear {
  readonly loan: number
  readonly income: number
  readonly asked: number
  readonly askedFloor: number
}

const loanYearOf = (cash: ReturnType<typeof cashTermsForYear>): LoanYear => {
  const check = cash.workingYearCheck
  const working = check === undefined ? undefined : check.workingYearCost + (check.loanPayments ?? 0) + (check.careCost ?? 0) + (check.purchaseCost ?? 0)
  return { loan: cash.loanReal, income: cash.nonPortfolioIncomeReal, asked: working ?? cash.spendingReal, askedFloor: working ?? cash.essentialsSpendingReal }
}

/** What {@link loansStillOwed} finds on one pass. */
interface LoansStillOwed {
  /** The dollars to add to each sim year's loans, spending and need: below 0 where a balance nobody paid comes off its year. */
  readonly add: readonly number[]
  /** The loans whose payoffs nobody made, by the payoff's year. */
  readonly missed: ReadonlyMap<number, readonly string[]>
}

/**
 * The early payoffs a pass that ran out of money could not make (`docs/plans/features/unpaid-loan.md`), or undefined where it made them
 * all. The loans' charges are worked out before any future runs, so each payoff stands in them as made. From the run-out year on:
 *  - a home sale is dropped, so a payoff it was to make is never made;
 *  - any other is made only where its year pays its loans WHOLE ({@link paidFromRunOutOn}, the tables' own arithmetic). A year held to
 *    salary after the run-out is priced by nobody: not made.
 * A payoff not made goes back to the loan's own payments, in its own year too, but for the run-out year, which stays as it ran:
 * what the last savings paid there above the year's usual payments comes off the loan, so its payments end that much sooner.
 * It reads a finished pass, so no run-out year can move. `asked`: the pass's spending each year; `moved`: the dollars a style moved the
 * run-out year's by.
 */
function loansStillOwed(payoffs: readonly EarlyPayoff[], years: readonly LoanYear[], asked: (y: LoanYear) => number, tail: readonly RunOutTailEntry[], moved = 0): LoansStillOwed | undefined {
  const first = tail[0]
  if (first?.kind !== 'run-out') return undefined
  const add = new Array<number>(years.length).fill(0)
  const missed = new Map<number, readonly string[]>()
  const goesOn = (p: EarlyPayoff, paidOn: number): void => {
    missed.set(p.at, [...(missed.get(p.at) ?? []), p.loanId])
    for (let t = Math.max(p.at, first.t + 1); t < years.length; t++) {
      // The payments past the day the part paid ends the loan are never owed.
      const over = Math.max(0, paidOn * p.creditReal[t]! - p.owedReal[t]!)
      add[t]! += Math.max(0, p.usualReal[t]! - over) - (t === p.at ? p.chargedReal : 0)
    }
  }
  /** What a year owes and pays on its loans; nothing paid in one held to salary after the run-out. */
  const loansIn = (at: number): { readonly loanOwed: number; readonly loanPaid: number } => {
    const y = years[at]!
    const entry = tail[at - first.t]!
    if (entry.kind === 'working') return { loanOwed: Infinity, loanPaid: 0 }
    const spending = asked(y) + (entry.kind === 'run-out' ? moved : add[at]!)
    const { acaNet, medicare, medicareExtras } = entry.kind === 'run-out' ? { acaNet: 0, medicare: 0, medicareExtras: 0 } : entry.premiums
    const gap = entry.kind === 'run-out' ? entry.shortfall - (entry.incomeLeft ?? 0) : spending + entry.tax.federal + entry.tax.state + acaNet + medicare + medicareExtras - y.income
    return paidFromRunOutOn(spending, y.loan + (entry.kind === 'run-out' ? 0 : add[at]!), gap)
  }
  const due = payoffs.filter((p) => p.at >= first.t && p.at < years.length)
  for (const at of [...new Set(due.map((p) => p.at))].sort((a, b) => a - b)) {
    const here = due.filter((p) => p.at === at)
    const sold = here.filter((p) => p.bySale === true)
    const own = here.filter((p) => p.bySale !== true)
    if (at > first.t) {
      // The sales' first: the year's other payoffs are weighed against what it really owes.
      for (const p of sold) goesOn(p, 0)
      const { loanOwed, loanPaid } = loansIn(at)
      if (toCents(loanOwed - loanPaid) > 0) for (const p of own) goesOn(p, 0)
      continue
    }
    const { loanOwed, loanPaid } = loansIn(at)
    const missing = toCents(loanOwed - loanPaid) > 0 ? here : sold
    // What it paid above every loan's usual payments, and above the payoffs it made, in list order.
    let part = loanPaid - loanOwed + missing.reduce((sum, p) => sum + p.chargedReal - p.usualReal[at]!, 0)
    for (const p of missing) {
      const paidOn = Math.min(Math.max(0, part), p.owedReal[at]!)
      part -= paidOn
      goesOn(p, paidOn)
    }
  }
  if (missed.size === 0) return undefined
  // A year left owing nothing owes exactly 0, never the float dust of a balance added and taken off.
  years.forEach((y, t) => {
    if (add[t] !== 0 && toCents(y.loan + add[t]!) === 0) add[t] = -y.loan
  })
  return { add, missed }
}

/** The rule terms with those loans in each year's need; the same list where there are none. */
const termsStillOwing = <T extends SpendingRuleYearTerms | undefined>(terms: readonly T[], owed: LoansStillOwed | undefined): readonly T[] =>
  owed === undefined ? terms : terms.map((x, t) => (x === undefined || owed.add[t] === 0 ? x : { ...x, netUnclamped: x.netUnclamped + owed.add[t]! }))

/**
 * A table's later years (the after-run-out plan's Phase B, KTD7, KTD8) from its last row, the same pass's run-out tail and
 * each year's own cash, joined by `t`. It THROWS, inside its caller's catch, on a tail that is not this table's: a missing
 * or misplaced year, a working marker in a year the cash does not hold to salary (or the other way round), and any figure
 * that is not finite.
 */
function ledgerYearsAfterRunOut(
  lastRow: LedgerYearRow,
  tail: readonly RunOutTailEntry[],
  ledgerCash: readonly LedgerYearCash[],
  floor: boolean,
  deathOffsets: readonly number[],
  owed: LoansStillOwed | undefined,
): readonly LedgerYearAfterRunOut[] {
  checkTailYears(tail, lastRow.t, ledgerCash.length)
  return tail.map((entry): LedgerYearAfterRunOut => {
    const { t } = entry
    const run = ledgerCash[t]
    if (run === undefined) throw new Error(`[simulate] year ${t} from the table's run-out on has no cash record — a defect`)
    const more = owed?.add[t] ?? 0
    const cash = more === 0 ? run : { ...run, loan: run.loan + more, spendFull: run.spendFull + more, spendFloor: run.spendFloor + more }
    const paid = ledgerYearAfterRunOut(lastRow, entry, cash, floor ? cash.spendFloor : cash.spendFull, deathOffsets.map((d) => t < d))
    const payoffsMissed = owed?.missed.get(t)
    const year = payoffsMissed !== undefined ? { ...paid, payoffsMissed } : paid
    if (!everyNumberFinite(year)) throw new Error(`[simulate] year ${t} from the table's run-out on holds a figure that is not finite — a defect`)
    return year
  })
}

/** One year of {@link ledgerYearsAfterRunOut}; `asked` is the recorded track's own spending, the medical and the loans in
 *  it. The run-out year's gap is the depletion test's shortfall less any income left (`incomeLeft`: the shortfall already
 *  counts the income that paid the year's premiums and tax). */
function ledgerYearAfterRunOut(lastRow: LedgerYearRow, entry: RunOutTailEntry, cash: LedgerYearCash, asked: number, alive: readonly boolean[]): LedgerYearAfterRunOut {
  const { t } = entry
  if (entry.kind !== 'run-out' && cash.clamped !== (entry.kind === 'working')) {
    throw new Error(`[simulate] the run-out tail marks year ${t} ${entry.kind}, and the year's cash ${cash.clamped ? 'holds it to salary' : 'does not hold it to salary'} — a defect`)
  }
  const income = { socialSecurity: cash.ss, otherIncomeByPerson: otherIncomeByPerson(cash) }
  // What the HSA held at the run-out year's top less what it paid: the row closes it at zero, and the run stops counting it.
  const hsaLeft = lastRow.start.hsa - lastRow.hsaSpend
  // A year held to salary, the run-out year included: its income (no bill of it is priced once the money is gone).
  if (entry.kind === 'working' || cash.clamped) return { kind: 'working', t, alive, payByPerson: cash.income.pay, ...income, ...(entry.kind === 'run-out' ? { hsaLeft } : {}) }
  if (entry.kind === 'run-out') {
    const gap = entry.shortfall - (entry.incomeLeft ?? 0)
    return { kind: 'run-out', t, alive, ...paidFromRunOutOn(asked, cash.loan, gap), hsaLeft }
  }
  // Pay in a year not held to salary (a run without the working-year construct; the app builds none) is in no figure here.
  if (cash.income.pay.some((x) => x > 0)) throw new Error(`[simulate] year ${t} after the run-out has pay and is not held to salary — its tax leaves the pay out, so it cannot be read`)
  const { acaNet, medicare, medicareExtras } = entry.premiums
  const taxBilled = entry.tax.federal + entry.tax.state
  const gap = asked + taxBilled + (acaNet + medicare + medicareExtras) - cash.nonPortfolio
  return { kind: 'retired', t, alive, ...income, taxBilled, premiums: entry.premiums, ...(cash.care > 0 ? { careCost: cash.care } : {}), ...paidFromRunOutOn(asked, cash.loan, gap) }
}

/** Every number in a plain value is finite. */
function everyNumberFinite(x: unknown): boolean {
  if (typeof x === 'number') return Number.isFinite(x)
  return typeof x !== 'object' || x === null || Object.values(x).every(everyNumberFinite)
}

/**
 * W_t — what a working year costs in sim year t (the pay check's R9). With everyone alive it is W
 * itself (a year between two stops that charges retirement spending is priced by its caller, never here). On a survivor path it is s + r·(W − s), s = min(W, S): the survivor-sticky part S of a working
 * year is held whole and only the rest scales by the run's survivor ratio r (scaling all of W is the
 * ratio-on-total shape the 2026-07-02 council vetoed; charging all of W overstates). S is derived from
 * the run's OWN compiled profile, read live (never saved with the answer):
 *  - a budget: `budget.sticky[0]` — every sticky line active at k = 0 (a working year is always k = 0:
 *    some living member works, so t is before the work-stop anchor), finite-ended ones included, with
 *    the out-of-pocket medical M already injected by the compile — plus each rated sticky track's TYPED
 *    `amountByK[0]` (gap 4's KTD6: W is one flat figure that counts a rated line at its typed amount, so
 *    the share held out of it is that amount too, never a factor read; leaving it out would scale a fixed
 *    housing line away on a survivor working year, the rosy side);
 *  - no budget: M (`survivorOopMedicalReal`, 0 when absent) — so the budgetless arm IS
 *    {@link budgetlessSurvivorSpending}(W, r, M), bit for bit (absent M: 0 + r·W is r·W).
 * S > W is CLAMPED by the min (W + r·0 is W), never refused — the `budgetlessSurvivorSpending`
 * precedent. PURE, draw-free; the caller has validated W (finite, 0 ≤ W ≤ ENGINE_MAX_DOLLAR).
 */
export function workingYearCostForYear(params: Pick<SimulationParams, 'budget' | 'survivorOopMedicalReal' | 'survivorSpendingRatio'>, workingYearCost: number, allAlive: boolean): number {
  if (allAlive) return workingYearCost
  const held = params.budget !== undefined ? typedStickyAtYearZero(params.budget) : (params.survivorOopMedicalReal ?? 0)
  const s = Math.min(workingYearCost, held)
  return s + params.survivorSpendingRatio * (workingYearCost - s)
}

/** The sticky dollars the budget charges at k = 0 at their TYPED amounts: the sticky profile's entry plus each rated
 *  sticky track's `amountByK[0]` (gap 4's KTD6). With no rated track it is `sticky[0]` itself. */
function typedStickyAtYearZero(budget: CompiledBudget): number {
  let held = budget.sticky[0] ?? 0
  if (budget.rated !== undefined) for (const track of budget.rated) if (track.route === 'sticky') held += track.amountByK[0] ?? 0
  return held
}

/**
 * The household's OWN deposits in sim year t — what the pay check charges a working year's pay for
 * savings (R7, KTD6). It reads {@link contributionsForYear}, the run's own deposit filters (death, the
 * alive∧working window, the owner's Medicare onset zeroing the HSA), called exactly as the hot loop
 * calls it, then per LIVING WORKER takes out what is not the worker's own money:
 *  - the employer match (`employerMatch[t]` — `contributionsForYear` merges it into the pre-tax slot);
 *  - the employer's HSA dollar (`employerHsaByPerson[i][t]`), only where that person's HSA deposit was
 *    actually made this year — past their Medicare onset the deposit is zeroed and its employer share
 *    with it, so nothing is subtracted (an employer share of a zeroed deposit would read own deposits
 *    low: a short year's draw reads small, the rosy direction, and a saved left over's credit reads
 *    large by up to the same dollars).
 * Floored at 0 per person. Whole-dollar streams compose exactly. PURE, draw-free (CRN-safe).
 * `shareOf`, by person: the part of each one's year asked for. Absent: all of it.
 */
export function ownDepositsForYear(
  t: number,
  accumulation: AccumulationParams,
  offsets: readonly PersonOffsets[],
  deathOffsets: readonly number[],
  people: readonly PersonInputs[],
  medicareOnsetSimYear?: readonly number[],
  shareOf?: readonly number[],
): number {
  const year = contributionsForYear(t, accumulation, offsets, deathOffsets, people, medicareOnsetSimYear)
  const employerHsa = accumulation.employerHsaByPerson
  let own = 0
  for (let i = 0; i < offsets.length; i++) {
    const o = offsets[i]
    if (o === undefined || !(t < (deathOffsets[i] ?? 0) && t < o.retire)) continue
    const match = accumulation.contributionsByPerson[i]?.employerMatch?.[t] ?? 0
    const hsa = year.hsaByPerson[i] ?? 0
    const employerHsaShare = hsa > 0 ? (employerHsa?.[i]?.[t] ?? 0) : 0
    const dollars = Math.max(
      0,
      (year.taxableByPerson[i] ?? 0) + ((year.pretaxByPerson[i] ?? 0) - match) + (year.rothByPerson[i] ?? 0) + (hsa - employerHsaShare),
    )
    own += shareOf === undefined ? dollars : dollars * shareOf[i]!
  }
  return own
}

/**
 * The spend the survivor verdict ASSUMES, beside the couple's — the survivor card's "B9 starts from about
 * $X a month of spending on your own (today: $Y together)." (the register's Tier 1 *The survivor card's
 * "still covers you" never says what spending it assumes…*, RULED 2026-10-14, b9-toronto1). See
 * {@link SurvivorSpendingBasis} for the contract.
 *
 * SINGLE-SOURCED BY CONSTRUCTION: both figures are {@link cashTermsForYear}'s own `spendingReal` at
 * t = 0 — the survivor's with one spouse gone at year 0 (spend reads only HOW MANY are alive, never
 * which — the budget arm's k anchor reads the PLANNED retire offsets, and at t = 0 it is k = 0 for
 * every household), the couple's with everyone alive. So the line can never drift from the hot path's
 * composition (budgetless `budgetlessSurvivorSpending`; itemized `(sticky + r·scalable) + r·discretionary`,
 * the hot path's own evaluation order) — no second home of either expression exists to drift. Year 0 is
 * the year the line's "today" names.
 *
 * STEADY (the card's gate): true when the survivor spends that SAME year-0 figure in every year of the
 * horizon — each spouse in turn the one gone at year 0, the other alive throughout. A budget window (a later
 * start or a finite end) that moves the spend INSIDE `horizonYears` fails it and the card carries no line (a
 * bare year-0 anchor is the over-claim copy.ts's "to start" law forbids); a change past the horizon passes.
 *
 * PURE, draw-free (CRN-safe): it re-runs the pure cash function in `simulate`'s post-loop reduction (the
 * {@link survivorIncomeStepDownMonthlyReal} precedent), so a survivor-emitting run stays byte-identical
 * on every joint field. Called only when the survivor surface exists (≥ 1 survivor phase ⇒ ≥ 2 people).
 *
 * `schedule` (the pay check, KTD10) — REQUIRED under W, as every `cashTermsForYear` caller's is: `simulate`
 * passes the NO-DEATH timeline's earnings-test schedule, built for `horizonYears`. It is not this
 * function's timelines' own schedule, and it need not be: the output reads ONLY `spendingReal`, which
 * never reads Social Security, so no schedule can move it (pinned). A change that reads anything else off
 * these calls (`net`, `ss`) must build each timeline's own schedule first.
 */
export function survivorSpendingBasis(
  params: SimulationParams,
  offsets: readonly PersonOffsets[],
  higherClaimOffset: number,
  horizonYears: number,
  schedule?: EarningsTestSchedule,
): SurvivorSpendingBasis {
  // The basis is the spending in today's dollars, so out-of-pocket medical's growth is left out: with it no two years would
  // match, and a household with any medical figure would lose the line.
  // Long-term care is left out the same way: this function's timelines end a life at year 0 or 1, so "the last years
  // of life" would fall on today and the card would quote a care cost as living spending. So does the care home's box.
  // The purchases are left out for the growth's reason: a car bought today is not what a month of living costs.
  const { medicalGrowthReal: _growth, longTermCare: _care, careHome: _careHome, purchasesReal: _purchases, oneOffPurchasesReal: _oneOffs, ...flat } = params
  // `t < death` is "alive at t", so a death offset of 1 is alive at year 0 and 0 is gone at year 0.
  const everyoneAlive = offsets.map(() => 1)
  const firstGoneAtYearZero = offsets.map((_, i) => (i === 0 ? 0 : 1))
  const survivorAnnual = cashTermsForYear(0, flat, offsets, firstGoneAtYearZero, higherClaimOffset, schedule).spendingReal
  const coupleAnnual = cashTermsForYear(0, flat, offsets, everyoneAlive, higherClaimOffset, schedule).spendingReal
  let steady = true
  for (let gone = 0; gone < offsets.length && steady; gone++) {
    for (let t = 0; t < horizonYears && steady; t++) {
      const survivorThroughout = offsets.map((_, i) => (i === gone ? madeUpDeath(t, offsets) : horizonYears + 1))
      steady = Object.is(cashTermsForYear(t, flat, offsets, survivorThroughout, higherClaimOffset, schedule).spendingReal, survivorAnnual)
    }
  }
  return { survivorMonthlyReal: survivorAnnual / 12, coupleMonthlyReal: coupleAnnual / 12, steady }
}

/** The death a plan figure for one person is read on: gone by year `t`, but never before the last planned stop. A budget's years count
 *  from the last worker's death where it comes before the stop (`cashTermsForYear`), and these deaths are made up: gone from year 0, a
 *  worker would start the budget's years then, and year `t` would read the wrong lines. */
const madeUpDeath = (t: number, offsets: readonly PersonOffsets[]): number => Math.min(t, Math.max(0, ...offsets.map((o) => o.retire)))

/**
 * The plan figures for a spending rule's reading (map gap 9; the council on R5e's bounds, 2026-12-12), by year: fact
 * 4's three (the living spending as entered with one person living, Floor and Ceiling's lowest living spending in that
 * year, and the living spending as entered with everyone living) and R9's two (the essentials with everyone living and
 * with one person living; the U7 caption council, item 3c). Each is {@link cashTermsForYear}'s own rule terms for the year
 * ({@link survivorSpendingBasis}'s way: no second home of the spend's composition), on a timeline with one person gone
 * by that year ({@link madeUpDeath}) and on one with nobody gone. The spend reads only how many are living, never which; the rule's terms
 * exist only in a year with no living worker, which does read who is gone, so each person is tried as the one gone
 * and the first timeline that hands the year its terms is read. {@link RULE_NO_VALUE} where no timeline does, where
 * the year has no living spending, and (the first two) for a household of one.
 *
 * PURE and draw-free: called once in `simulate`'s post-loop reduction, so nothing a future ran reads it. `schedule`
 * is the no-death timeline's, as {@link survivorSpendingBasis} takes it: only `living` and `cuttable` are read, and
 * neither reads Social Security.
 */
export function ruleSurvivorPlanByYear(
  params: SimulationParams,
  rule: SpendingRule,
  offsets: readonly PersonOffsets[],
  higherClaimOffset: number,
  horizonYears: number,
  schedule?: EarningsTestSchedule,
): RuleSurvivorPlan {
  // The care home's box is left out: these timelines' deaths are made up, and it would stop their last years.
  const { careHome: _careHome, ...plan } = params
  const never = horizonYears + 1
  const everyoneAlive = offsets.map(() => never)
  const survivorPlanLivingByYear: number[] = []
  const survivorLowerLimitByYear: number[] = []
  const couplePlanLivingByYear: number[] = []
  const coupleEssentialsByYear: number[] = []
  const survivorEssentialsByYear: number[] = []
  for (let t = 0; t < horizonYears; t++) {
    const together = cashTermsForYear(t, plan, offsets, everyoneAlive, higherClaimOffset, schedule).spendingRuleTerms
    const togetherLiving = together !== undefined && together.living > 0
    couplePlanLivingByYear.push(togetherLiving ? together.living : RULE_NO_VALUE)
    // The caption council's basis figures (item 3c): each base's essentials (the living spending less what the rule may
    // cut).
    coupleEssentialsByYear.push(togetherLiving ? together.living - together.cuttable : RULE_NO_VALUE)
    let alone: SpendingRuleYearTerms | undefined
    if (offsets.length > 1) {
      for (let gone = 0; gone < offsets.length && alone === undefined; gone++) {
        const oneGone = offsets.map((_, i) => (i === gone ? madeUpDeath(t, offsets) : never))
        alone = cashTermsForYear(t, plan, offsets, oneGone, higherClaimOffset, schedule).spendingRuleTerms
      }
    }
    if (alone !== undefined && alone.living > 0) {
      survivorPlanLivingByYear.push(alone.living)
      survivorLowerLimitByYear.push(ruleLowerLimitLiving(rule, alone))
      survivorEssentialsByYear.push(alone.living - alone.cuttable)
    } else {
      survivorPlanLivingByYear.push(RULE_NO_VALUE)
      survivorLowerLimitByYear.push(RULE_NO_VALUE)
      survivorEssentialsByYear.push(RULE_NO_VALUE)
    }
  }
  return { survivorPlanLivingByYear, survivorLowerLimitByYear, couplePlanLivingByYear, coupleEssentialsByYear, survivorEssentialsByYear }
}

/**
 * The net withdrawal the portfolio funds for one year — spending net of the earned-income bridge
 * and Social Security, clamped at 0. The clamp means income never flows back INTO the portfolio
 * through this seam; contributions are the accumulation construct's EXPLICIT signed inflow term
 * (C2 §2 — assembled separately and credited end-of-year by `stepYear`), never a negative
 * withdrawal here. With the construct present, working years with a living worker return 0
 * outright (the §7 clamp — the household lives on salary). A thin projection of
 * {@link cashTermsForYear}; exported for direct unit testing of the seam (bridge truncation at
 * death, SS step-down, clamp). `schedule` is the path's earnings-test schedule, REQUIRED under W
 * (the pay check, KTD10) and refused without it.
 */
export function netWithdrawalForYear(
  t: number,
  params: SimulationParams,
  offsets: readonly PersonOffsets[],
  deathOffsets: readonly number[],
  higherClaimOffset: number,
  schedule?: EarningsTestSchedule,
): number {
  return cashTermsForYear(t, params, offsets, deathOffsets, higherClaimOffset, schedule).net
}

/**
 * One path-year's per-bucket contribution inflow (C2 §7's B×C consequence) — the assembly seam.
 * Person-keyed streams → the alive∧working filter (`t < deathOffset_i && t < retire_i`, the
 * bridge's own dead-earner predicate shape) → the HSA owner-enrollment zeroing → person→bucket
 * aggregation. PER-PATH because death truncation is per-path (a dead spouse's phantom
 * contributions would overstate the nest egg — the optimistic direction); an already-retired
 * person (retire offset ≤ 0) has an empty window and contributes never, with zero special-casing.
 * Consumes ZERO draws (CRN-safe — a pure function of the death timeline + the entered streams).
 * Exported for direct unit testing of the seam (death truncation, match→pretax routing, the
 * owner-keyed HSA zeroing) — the same convention as {@link cashTermsForYear}.
 */
export function contributionsForYear(
  t: number,
  accumulation: AccumulationParams,
  offsets: readonly PersonOffsets[],
  deathOffsets: readonly number[],
  people: readonly PersonInputs[],
  medicareOnsetSimYear?: readonly number[],
): YearContribution {
  const byPerson = accumulation.contributionsByPerson
  // EVERY channel stays per-person through the wire (never collapsed to a household scalar):
  // per-person attribution is what lets the overlay's dead-slot guard vet all four channels
  // precisely — an unattributable aggregate can neither be death-vetted nor safely rejected
  // (the C2 boundary review, wave 2). The overlay sums each channel internally.
  const cTaxableByPerson: number[] = new Array(people.length).fill(0)
  const cPretaxByPerson: number[] = new Array(people.length).fill(0)
  const cRothByPerson: number[] = new Array(people.length).fill(0)
  const cHsaByPerson: number[] = new Array(people.length).fill(0)
  for (let i = 0; i < byPerson.length; i++) {
    const pc = byPerson[i]
    const o = offsets[i]
    const person = people[i]
    if (pc === undefined || o === undefined || person === undefined) continue
    const aliveWorking = t < (deathOffsets[i] ?? 0) && t < o.retire
    if (!aliveWorking) continue
    cTaxableByPerson[i] = pc.taxable?.[t] ?? 0
    cRothByPerson[i] = pc.roth?.[t] ?? 0
    // Employer match → pretax ALWAYS (the confirmed default rule — a Roth employer match is a
    // deferred SECURE 2.0 §604 option), credited to the contributing person's OWN ledger slot
    // alongside their deferral.
    cPretaxByPerson[i] = (pc.pretax?.[t] ?? 0) + (pc.employerMatch?.[t] ?? 0)
    // HSA contributions zero from THIS person's Medicare-enrollment onset — keyed to the
    // contributing OWNER, never the spouse (C2 §3b; mirrors the constants table's separation of
    // medicareZeroesContribution from the premium privilege). The C3 per-person onset signal
    // threads through this predicate: absent-signal default = the owner's 65th sim-year
    // (`t < 65 − currentAge_i` ⇔ `currentAge_i + t < 65` — today's biological predicate
    // verbatim); with a work-past-65 onset (employer coverage delays Medicare) the owner's HSA
    // contribution stays LIVE in [their 65th sim-year, onset) — a planted age-keyed zeroing
    // fails the discriminating test.
    if (t < (medicareOnsetSimYear?.[i] ?? 65 - person.currentAge)) cHsaByPerson[i] = pc.hsa?.[t] ?? 0
  }
  return {
    taxableByPerson: cTaxableByPerson,
    pretaxByPerson: cPretaxByPerson,
    rothByPerson: cRothByPerson,
    hsaByPerson: cHsaByPerson,
  }
}

/** Validate the engine's numeric domain (R19, engine half). Returns a reason string
 *  for an indeterminate input, or null when the params are computable. EXPORTED for the
 *  date-search's all-or-nothing up-front pass (C3 §3): every candidate is validated
 *  BEFORE any 16k-path run is dispatched, so a rejecting candidate fails the RUN with the
 *  named reason — never drop-and-continue (an unevaluated offset voids the "earliest"
 *  claim), never a wasted sweep. Cheap and draw-free by construction. */
/**
 * The R19 arms for the inherited IRAs (the Act 5 plan's U12) — the twin of every throw in the overlay's
 * `buildInheritedLedgers` and the producer, so a bad ledger returns the calm indeterminate, never a mid-path
 * throw. The producer is CALLED here (its own schedule and rows), never re-derived. null when every ledger passes.
 */
function inheritedIrasRefusal(
  ledgers: readonly InheritedLedgerParams[],
  o: OverlayParams,
  params: SimulationParams,
  finiteNonNeg: (x: number) => boolean,
): string | null {
  // The worker hands params over by structured clone, so a malformed list must refuse by name, never throw a TypeError
  // past this arm (gap 3's review): the shapes are checked before anything reads them.
  if (!Array.isArray(ledgers)) return 'overlay inheritedIras must be a list'
  if (ledgers.length === 0) return 'overlay inheritedIras must be absent when the household holds none (one OFF shape)'
  if (!o.taxEnabled) return 'overlay inheritedIras need taxEnabled (an inherited IRA’s withdrawals are taxed income)'
  for (let i = 0; i < ledgers.length; i++) {
    const l = ledgers[i]!
    const at = `overlay inheritedIras[${i}]`
    if (
      typeof l !== 'object' ||
      l === null ||
      !Array.isArray(l.earlierWithdrawals) ||
      l.earlierWithdrawals.some((e: unknown) => typeof e !== 'object' || e === null) ||
      typeof l.pace !== 'object' ||
      l.pace === null
    ) {
      return `${at} shape invalid`
    }
    if (!finiteNonNeg(l.balance)) return `${at} balance invalid`
    if (![l.openYearFigure, l.takenInOpenYear, l.deathYearUntaken ?? 0].every(finiteNonNeg)) return `${at} asked figure invalid`
    if (!l.earlierWithdrawals.every((e: InheritedLedgerParams['earlierWithdrawals'][number]) => finiteNonNeg(e.amount))) return `${at} earlier withdrawal invalid`
    if (!Number.isInteger(l.heirIndex) || l.heirIndex < 0 || l.heirIndex >= params.people.length)
      return `${at} heirIndex invalid (must index the household people)`
    if (params.people.length > 1) {
      if (l.leftTo === undefined || !(INHERITED_LEFT_TO as readonly string[]).includes(l.leftTo))
        return `${at} leftTo required for a couple (the other member, or someone else)`
    } else if (l.leftTo !== undefined) return `${at} leftTo is for a couple only`
    if (l.heirBirthYear !== undefined && (params.lateSpouse === undefined || l.heirBirthYear !== params.lateSpouse.birthYear))
      return `${at} heirBirthYear is the late spouse’s own, on a run that carries their record`
    if (!(INHERITED_PACE_KINDS as readonly string[]).includes(l.pace.kind)) return `${at} pace invalid`
    const heir = params.people[l.heirIndex]!
    const owner: InheritedAccountOwner = {
      ownerBirthYear: l.ownerBirthYear,
      ...(l.ownerBornFirstHalf !== undefined ? { ownerBornFirstHalf: l.ownerBornFirstHalf } : {}),
      ownerDeathYear: l.ownerDeathYear,
      ...(l.ownerDiedBeforeApril1 !== undefined ? { ownerDiedBeforeApril1: l.ownerDiedBeforeApril1 } : {}),
      heirBirthYear: l.heirBirthYear ?? o.startCalendarYear - heir.currentAge,
    }
    try {
      const last = inheritedLastYear(owner)
      if (l.openYear > last) return `${at} the asked year is after the ten-year end`
      if (l.pace.kind === 'even-to-year') {
        const y = l.pace.lastYear
        if (!Number.isInteger(y) || y < l.openYear || y > last) return `${at} the chosen last year must fall from the asked year to the ten-year end`
      }
      inheritedSchedule(owner, o.startCalendarYear, params.maxHorizonYears)
      inheritedRows(l.openYear, l.takenInOpenYear, l.earlierWithdrawals, o.startCalendarYear, params.maxHorizonYears)
    } catch (e) {
      return `${at} ${e instanceof Error ? e.message : String(e)}`
    }
  }
  return null
}

/**
 * The care home's boxes (`SimulationParams.careHome`), checked once `longTermCare` has passed. One OFF shape: the key is
 * absent unless a box is on and someone's care is in a care home. null when it is well formed or absent.
 */
function careHomeRefusal(params: SimulationParams, finiteNonNeg: (x: number) => boolean): string | null {
  const careHome = params.careHome
  if (careHome === undefined) return null
  const care = params.longTermCare
  if (typeof careHome !== 'object' || careHome === null) return 'careHome invalid (absent, or the care home boxes)'
  if (care === undefined) return 'careHome invalid (it needs a long-term care cost)'
  if (careHome.stopLiving === undefined && careHome.homeSale === undefined) return 'careHome invalid (no box is on: the key must be absent)'
  const flags: unknown = careHome.inCareHome
  if (!Array.isArray(flags) || flags.length !== params.people.length || !flags.every((f) => typeof f === 'boolean'))
    return 'careHome.inCareHome invalid (one true or false per person)'
  if (!flags.includes(true)) return 'careHome.inCareHome invalid (nobody is in a care home: the key must be absent)'
  for (let i = 0; i < flags.length; i++) {
    if (flags[i] === true && care[i] === null) return `careHome.inCareHome[${i}] invalid (this person has no care cost)`
  }
  const stop = careHome.stopLiving
  if (stop !== undefined && (typeof stop !== 'object' || stop === null || !finiteNonNeg(stop.heldMedicalReal)))
    return 'careHome.stopLiving.heldMedicalReal invalid (a finite dollar ≥ 0)'
  const sale = careHome.homeSale
  if (sale !== undefined) {
    if (typeof sale !== 'object' || sale === null) return 'careHome.homeSale invalid (absent, or the sale’s figures)'
    if (params.overlay?.taxEnabled !== true) return 'careHome.homeSale needs taxEnabled (the money lands in the taxable account the tax overlay keeps)'
    if (carriesHomeSale(params.overlay.oneTimeInflows)) return 'careHome.homeSale invalid (the plan already sells a home in oneTimeInflows)'
    if (![sale.soldForReal, sale.cashReal, sale.paidDollars].every(finiteNonNeg)) return 'careHome.homeSale figures invalid (finite dollars ≥ 0)'
    if (typeof sale.excludable !== 'boolean') return 'careHome.homeSale.excludable must be true or false'
    const d: unknown = sale.deflatorByYear
    if (!Array.isArray(d) || d.length !== params.maxHorizonYears || !d.every((x) => typeof x === 'number' && Number.isFinite(x) && x > 0))
      return 'careHome.homeSale.deflatorByYear invalid (one figure above 0 per sim year)'
  }
  return null
}

/** Life insurance (`SimulationParams.lifeInsurance`), one OFF shape: the key is absent unless a policy pays. null when it is
 *  well formed or absent. */
function lifeInsuranceRefusal(params: SimulationParams, finiteNonNeg: (x: number) => boolean): string | null {
  const life = params.lifeInsurance
  if (life === undefined) return null
  if (typeof life !== 'object' || life === null) return 'lifeInsurance invalid (absent, or the policies)'
  if (params.people.length !== 2) return 'lifeInsurance is for a couple only (it pays the other one)'
  if (params.overlay?.taxEnabled !== true) return 'lifeInsurance needs taxEnabled (the money lands in the taxable account the tax overlay keeps)'
  const policies: unknown = life.policies
  if (!Array.isArray(policies) || policies.length !== params.people.length) return 'lifeInsurance.policies invalid (one policy or null per person)'
  if (policies.every((p) => p === null)) return 'lifeInsurance.policies invalid (no policy: the key must be absent)'
  for (let i = 0; i < policies.length; i++) {
    const policy: unknown = policies[i]
    if (policy === null) continue
    if (typeof policy !== 'object' || policy === undefined) return `lifeInsurance.policies[${i}] shape invalid`
    const { amountDollars, ends } = policy as LifePolicyParams
    if (!finiteNonNeg(amountDollars) || amountDollars === 0) return `lifeInsurance.policies[${i}].amountDollars invalid (a finite dollar above 0)`
    if (ends !== 'never' && ends !== 'work' && !(typeof ends === 'object' && ends !== null && Number.isInteger(ends.age) && ends.age > 0 && ends.age <= LIFE_POLICY_AGE_MAX))
      return `lifeInsurance.policies[${i}].ends invalid (never, work, or a whole age)`
  }
  const d: unknown = life.deflatorByYear
  if (!Array.isArray(d) || d.length !== params.maxHorizonYears || !d.every((x) => typeof x === 'number' && Number.isFinite(x) && x > 0))
    return 'lifeInsurance.deflatorByYear invalid (one figure above 0 per sim year)'
  return null
}

/**
 * Gap 5's U2 (KTD1, KTD2, KTD12): the R19 arm for one-time money in, the twin of every throw in the overlay's
 * `checkOneTimeInflows`, so a bad item returns the calm indeterminate, never a mid-path throw. A year must fall from the
 * plan's first calendar year through its last horizon year (a year outside never meets a path). The worker hands
 * params over by structured clone, so each shape is checked before anything reads it. null when every item passes.
 */
function oneTimeInflowsRefusal(
  items: readonly OneTimeInflowParams[],
  o: OverlayParams,
  params: SimulationParams,
  finiteNonNeg: (x: number) => boolean,
): string | null {
  if (!Array.isArray(items)) return 'overlay oneTimeInflows must be a list'
  if (items.length === 0) return 'overlay oneTimeInflows must be absent when the household has none (one OFF shape)'
  if (!o.taxEnabled) return 'overlay oneTimeInflows need taxEnabled (the money lands in the taxable account the tax overlay keeps)'
  const firstYear = o.startCalendarYear
  const lastYear = firstYear + params.maxHorizonYears - 1
  for (let i = 0; i < items.length; i++) {
    const item: unknown = items[i]
    const at = `overlay oneTimeInflows[${i}]`
    if (typeof item !== 'object' || item === null) return `${at} shape invalid`
    const it = item as OneTimeInflowParams
    if (!Number.isInteger(it.year) || it.year < firstYear || it.year > lastYear)
      return `${at} year must be a calendar year from ${firstYear} to ${lastYear} (the plan's first year through its horizon)`
    if (!finiteNonNeg(it.cashReal)) return `${at} cashReal invalid`
    if ((it.heirIndex === undefined) !== (it.leftTo === undefined)) return `${at} heirIndex and leftTo ride together`
    if (it.heirIndex !== undefined) {
      if (params.people.length < 2) return `${at} heirIndex and leftTo are for a couple only`
      if (!Number.isInteger(it.heirIndex) || it.heirIndex < 0 || it.heirIndex >= params.people.length)
        return `${at} heirIndex invalid (must index the household people)`
      if (!(INHERITED_LEFT_TO as readonly string[]).includes(it.leftTo!)) return `${at} leftTo invalid`
    }
    // Gap 5's U9 (KTD4): a home sale's figures, the twin of the overlay's sale arm. Every dollar figure inside the
    // engine's domain (insight 028: finiteness alone does not bound the arithmetic) and the deflator finite above 0.
    if (it.homeSale !== undefined) {
      const sale: unknown = it.homeSale
      if (typeof sale !== 'object' || sale === null) return `${at} homeSale shape invalid`
      const s = sale as HomeSaleGainInput
      if (!finiteNonNeg(s.soldForReal)) return `${at} homeSale soldForReal invalid`
      if (!finiteNonNeg(s.paidDollars)) return `${at} homeSale paidDollars invalid`
      if (typeof s.excludable !== 'boolean') return `${at} homeSale excludable must be true or false`
      if (typeof s.deflator !== 'number' || !Number.isFinite(s.deflator) || !(s.deflator > 0))
        return `${at} homeSale deflator must be finite and above 0`
      if (it.heirIndex !== undefined || it.leftTo !== undefined) return `${at} a home sale is the household's: no heirIndex or leftTo`
    }
  }
  return null
}

/** The engine-stresses plan's KTD3, part 2: a shock year's stock return in today's dollars, a NOMINAL 0 at the run's price
 *  frame (the market's inflation figure `inflation` plus higher inflation's shift, absent ⇒ 0). */
export const shockYearStockReturn = (inflation: number, inflationShift: number | undefined): number => 1 / (1 + inflation + (inflationShift ?? 0)) - 1

export function validateParams(params: SimulationParams): string | null {
  // Finite, ≥ 0, AND inside the engine's computable dollar domain (the upper bound is
  // what keeps every downstream compounding finite — see ENGINE_MAX_DOLLAR in engineDomain.ts; it
  // also bounds the ratio fields it guards, harmlessly).
  const finiteNonNeg = (x: number) => Number.isFinite(x) && x >= 0 && x <= ENGINE_MAX_DOLLAR
  if (!finiteNonNeg(params.initialPortfolio)) return 'initialPortfolio invalid'
  if (!finiteNonNeg(params.annualSpendingReal)) return 'annualSpendingReal invalid'
  if (!Number.isFinite(params.stockWeight) || params.stockWeight < 0 || params.stockWeight > 1)
    return 'stockWeight out of [0,1]'
  if (!finiteNonNeg(params.survivorSpendingRatio)) return 'survivorSpendingRatio invalid'
  // The budgetless survivor-medical lean (council 2026-10-08): a real dollar cost — finite ≥ 0 and
  // inside the dollar domain, finiteness FIRST (insight 010: a NaN M would make `Math.min(M, S)`
  // NaN and poison every survivor year's withdrawal). M > S is NOT refused (the composition clamps
  // it). It is refused beside a BUDGET: the compiled budget already injects the same M into its
  // sticky floor, so both riding would compose the medical twice — and the intake builder never
  // emits the pair, so a run carrying both is a desynced or tampered caller (R19 indeterminate).
  if (params.survivorOopMedicalReal !== undefined) {
    if (!finiteNonNeg(params.survivorOopMedicalReal)) return 'survivorOopMedicalReal invalid'
    if (params.budget !== undefined)
      return 'survivorOopMedicalReal rides only a budgetless run (a budget already holds its medical sticky)'
  }
  if (!Number.isInteger(params.paths) || params.paths <= 0) return 'paths must be a positive integer'
  if (!Number.isInteger(params.maxHorizonYears) || params.maxHorizonYears <= 0)
    return 'maxHorizonYears must be a positive integer'
  if (params.maxHorizonYears > ENGINE_MAX_HORIZON_YEARS)
    return 'maxHorizonYears exceeds the engine horizon domain'
  // The mix that shifts: a by-year share for every year of the horizon, today's mix first (R19; insight 010, finite first).
  if (params.stockWeightByYear !== undefined) {
    const weights: unknown = params.stockWeightByYear
    if (!Array.isArray(weights)) return 'stockWeightByYear must be a list'
    if (weights.length !== params.maxHorizonYears) return `stockWeightByYear has ${weights.length} years (the run has ${params.maxHorizonYears})`
    // An indexed read, never `every`: a hole reads undefined here, and `every` would step over it.
    for (let t = 0; t < weights.length; t++) {
      const w: unknown = weights[t]
      if (typeof w !== 'number' || !Number.isFinite(w) || w < 0 || w > 1) return `stockWeightByYear year ${t} out of [0,1]`
    }
    if (weights[0] !== params.stockWeight) return 'stockWeightByYear must open at stockWeight'
  }
  const cashRefusal = cashShareRefusal(params)
  if (cashRefusal !== null) return cashRefusal
  // The engine-stresses plan's KTD3 (R16): only what is malformed in every world is refused here (insight 203); whether
  // a plan has stocks to drop, or a stop year to drop them at, is the offer gates' call in intake (KTD7).
  if (params.stockShocks !== undefined) {
    const shocks: unknown = params.stockShocks
    if (!Array.isArray(shocks)) return 'stockShocks must be a list'
    if (shocks.length === 0) return 'stockShocks must be absent when no drop is chosen (one OFF shape)'
    // The shock year's return is a nominal 0 at the market's own inflation figure (`shockYearStockReturn`), so that figure
    // is an input here: finite, and above −100% (at −1 the real return divides by 0; below it a "drop" would raise the
    // stocks). 0 is a market whose moments are already real, where nominal and real are one.
    const inflation = params.market.inflation.mean
    if (!Number.isFinite(inflation) || inflation <= -1) return 'stockShocks needs a finite market inflation figure above −100%'
    const years = new Set<number>()
    for (const s of shocks as readonly StockShock[]) {
      if (s === null || typeof s !== 'object') return 'stockShocks entry must be an object'
      if (!Number.isFinite(s.drop) || s.drop < 0 || s.drop > 1) return 'stockShocks drop must be a finite fraction in [0, 1]'
      if (!Number.isInteger(s.year) || s.year < 0 || s.year >= params.maxHorizonYears) return 'stockShocks year must be a whole sim year inside the horizon'
      if (years.has(s.year)) return 'stockShocks names a year twice'
      years.add(s.year)
    }
  }
  // Enum params cross the SAME untyped structured-clone worker boundary as the numbers; validate
  // membership HERE (R19) so an out-of-union value returns the defined indeterminate output. Without
  // this, a bad `drawdownPolicy` reaches allocateWithdrawal's switch (no default) → undefined → a
  // TypeError caught as a calm-error (an internal-failure, not the contracted indeterminate reading),
  // and any `longevityMode` ≠ 'fixed-horizon' SILENTLY runs the sampled survival model — a calm-but-
  // wrong answer, the cardinal sin. (Both fields predate the per-stream R19 hardening and were never
  // re-audited — surfaced by the U3-exit code-review pilot.)
  if (!DRAWDOWN_POLICIES.includes(params.drawdownPolicy)) return 'drawdownPolicy unsupported'
  // P3·U10 — the custom-order biconditional, mirrored from the codec (the two-gate rule:
  // the codec proves the PERSISTED pair; this proves the WIRE pair — a direct caller / a
  // desynced builder crossing the untyped worker boundary gets the contracted indeterminate,
  // never allocateWithdrawal's mid-path throw surfacing as a calm-error).
  if (params.drawdownPolicy === 'custom' && params.drawdownOrder === undefined)
    return "drawdownOrder required for the 'custom' policy"
  if (params.drawdownOrder !== undefined) {
    if (params.drawdownPolicy !== 'custom') return "drawdownOrder is only meaningful under the 'custom' policy"
    const order = params.drawdownOrder
    if (
      order.length !== DRAWDOWN_ORDER_KEYS.length ||
      new Set(order).size !== DRAWDOWN_ORDER_KEYS.length ||
      !order.every((k) => DRAWDOWN_ORDER_KEYS.includes(k))
    )
      return 'drawdownOrder must name each general bucket exactly once'
  }
  if (params.longevityMode !== 'sampled' && params.longevityMode !== 'fixed-horizon')
    return 'longevityMode unsupported'
  // The engine-stresses plan's KTD4 (R16): a whole number of years ≥ 1, finite first (insight 010); a run with no drawn
  // lifespans has nothing to shift. Malformed in every world, so refused here (insight 203).
  if (params.lifespanShiftYears !== undefined) {
    const n = params.lifespanShiftYears
    if (!Number.isFinite(n)) return 'lifespanShiftYears must be finite'
    if (!Number.isInteger(n) || n < 1) return 'lifespanShiftYears must be a whole number of years ≥ 1 (absent when no shift is chosen: one OFF shape)'
    if (params.longevityMode !== 'sampled') return 'lifespanShiftYears needs sampled lifespans (fixed-horizon draws none to shift)'
  }
  // The engine-stresses plan's KTD5 (R16): finite first (insight 010), above 1 (1 would be a second OFF shape), and no
  // higher than the factor the gross-up's pass cap is proven at (a computability bound, insight 203). A tax-blind run has
  // no tax to raise, so a factor there is a desynced caller, never a silent no-op.
  if (params.taxRateFactor !== undefined) {
    const f = params.taxRateFactor
    if (!Number.isFinite(f)) return 'taxRateFactor must be finite'
    if (f <= 1) return 'taxRateFactor must be above 1 (absent when no tax stress is chosen: one OFF shape)'
    if (f > ENGINE_MAX_TAX_RATE_FACTOR) return 'taxRateFactor is above the factor the gross-up is proven to converge at'
    if (params.overlay?.taxEnabled !== true) return 'taxRateFactor needs the tax overlay on (a tax-blind run charges no tax to raise)'
  }
  // Higher premiums: finite first (insight 010), above 1 (1 would be a second OFF shape). No upper bound: Medicare's cost is
  // a constant the year's draw is solved for, never part of a fixed point, so no size breaks a solve. Its only reader is
  // the health overlay's Medicare bill, so a factor on a run without it is a desynced caller.
  if (params.medicarePremiumFactor !== undefined) {
    const f = params.medicarePremiumFactor
    if (!Number.isFinite(f)) return 'medicarePremiumFactor must be finite'
    if (f <= 1) return 'medicarePremiumFactor must be above 1 (absent when no premium stress is chosen: one OFF shape)'
    if (params.overlay?.healthcareEnabled !== true) return 'medicarePremiumFactor needs the health overlay on (a run without it charges no Medicare premium to raise)'
  }
  // The engine-stresses plan's KTD6 (R16): finite first (insight 010), above 0 (0 would be a second OFF shape), and no
  // higher than the shift Combined's convergence is proven at (insight 203). Every reader of the shift is a tax or health
  // price on the tax overlay (and the taxable basis, tax on only), so on a tax-blind run it is a desynced caller.
  if (params.inflationShift !== undefined) {
    const s = params.inflationShift
    if (!Number.isFinite(s)) return 'inflationShift must be finite'
    if (s <= 0) return 'inflationShift must be above 0 (absent when no inflation stress is chosen: one OFF shape)'
    if (s > ENGINE_MAX_INFLATION_SHIFT) return 'inflationShift is above the shift the gross-up is proven to converge at'
    if (params.overlay?.taxEnabled !== true) return 'inflationShift needs the tax overlay on (a tax-blind run deflates nothing)'
  }
  // The household's own inflation: finite first (insight 010), inside the ends the tax solve is proven at. The market's
  // own inflation is the same figure (`shockYearStockReturn`, a stress's real means), so one that disagrees is a desync.
  if (params.inflationRate !== undefined) {
    const r = params.inflationRate
    if (!Number.isFinite(r)) return 'inflationRate must be finite'
    if (r < ENGINE_MIN_INFLATION_RATE || r > ENGINE_MAX_INFLATION_RATE) return 'inflationRate is outside the rates the gross-up is proven to converge at'
    if (r !== params.market.inflation.mean) return "inflationRate must be the market's own inflation (one figure sets both)"
    if (params.overlay?.taxEnabled !== true) return 'inflationRate needs the tax overlay on (a tax-blind run deflates nothing)'
  }
  if (params.people.length === 0) return 'no people'
  // The model is a COUPLE (1 person is the degenerate case; 2 is the couple). Beyond two, the
  // survivor step-down (`allAlive` flips on the FIRST death) and the MFJ→single filing flip
  // (`living.length >= 2`) no longer agree — there is no real filing status for a 3-adult household
  // — so reject it as indeterminate rather than compute a calm-but-wrong answer (model.ts: MVP couple).
  if (params.people.length > 2) return 'more than two people unsupported (the model is a couple)'
  for (const p of params.people) {
    if (!Number.isInteger(p.currentAge) || p.currentAge <= 0) return 'person age invalid (whole years)'
    if (!finiteNonNeg(p.earnedIncomeReal) || !finiteNonNeg(p.pia)) return 'person income invalid'
    // birthYear keys the SS sub-engine's FRA lookup (`fraMonthsForBirthYear`), called pre-loop
    // EVEN when pia=0 (the FRA factor is computed before the zero short-circuits) — so a non-finite
    // / out-of-[1900,2200] / fractional birthYear would make the pre-loop `householdBenefits` THROW
    // a bare Error (surfaced as a calm-error, misattributing the cause) rather than the contracted
    // indeterminate output. Number.isInteger rejects NaN/Infinity/fractional FIRST (insight 010).
    if (!Number.isInteger(p.birthYear) || p.birthYear < 1900 || p.birthYear > 2200) return 'person birthYear invalid (finite integer year)'
    if (p.birthMonth !== undefined && (!Number.isInteger(p.birthMonth) || p.birthMonth < 1 || p.birthMonth > 12)) return 'person birthMonth invalid (a whole number, 1 to 12)'
    // retirementAge / socialSecurityClaimAge drive the offsets (retire/claim = age − currentAge). A
    // NaN there makes `t < o.retire` / `t >= o.claim` silently FALSE (every comparison with NaN is
    // false, insight 010), so the earned-income bridge AND Social Security would be DROPPED → a larger
    // net → a calm-but-wrong, too-pessimistic survival reading, not the indeterminate output R19
    // promises. INTEGER, not just finite — model.ts documents all three ages as whole-year, and the
    // date route derives sim-year INDICES from them (medicareOnsetForPerson = max(65 − currentAge,
    // retireOffset), healthcareStreams' windowStart = max retireOffset → `new Array(windowStart)`):
    // a fractional age would either throw a bare RangeError or be rejected downstream as a derived-
    // field error ("medicareOnsetSimYear invalid") that misattributes the root cause; reject the
    // entered field here instead. An already-retired/claimed person (age < currentAge ⇒ a negative
    // offset) is legitimate, so no ≥currentAge floor. `sex` indexes the cohort mortality table
    // (survivalProbability r[sex]); an out-of-union value → NaN survival → max longevity, silently
    // changing the answer. (Original U1 person fields, never re-audited — U3-exit code-review pilot;
    // integer-ness tightened by the C3 boundary review.)
    if (!Number.isInteger(p.retirementAge)) return 'person retirementAge invalid (whole years)'
    // A stop partway through its year: a year of the plan, and only where that year's cost is known, or its worked months would
    // hold the whole year to salary and its spending would be charged nowhere.
    if (p.stopYearMonths !== undefined) {
      if (!partYearMonths(p.stopYearMonths)) return 'person stopYearMonths invalid (1 to 11 whole months)'
      if (p.retirementAge < p.currentAge) return 'person stopYearMonths invalid (the stop year is before the plan)'
      if (params.overlay?.accumulation?.workingYearCostReal === undefined) return 'person stopYearMonths rides only with workingYearCostReal (the months worked are charged at it)'
    }
    if (!Number.isInteger(p.socialSecurityClaimAge)) return 'person socialSecurityClaimAge invalid (whole years)'
    // The smaller job (the separate-stops build's D3): whole years, inside the years this person works, at a pay above
    // $0 (a $0 job is a stop: the working-year rule would still read it as a year of work), and only where the working-year
    // rules run, since the bridge guards below read the first pay alone without them.
    if (p.laterPay !== undefined) {
      if (!Number.isInteger(p.laterPay.fromAge) || p.laterPay.fromAge < p.currentAge || p.laterPay.fromAge >= p.retirementAge)
        return 'person laterPay invalid (fromAge must be a whole age from today up to the year before the stop)'
      if (!finiteNonNeg(p.laterPay.payReal) || p.laterPay.payReal === 0) return 'person laterPay invalid (a later job pays above $0)'
      if (params.overlay?.accumulation === undefined) return 'person laterPay needs the accumulation construct (its working-year rules price the later job)'
      if (p.laterPay.mainJobMonths !== undefined && !partYearMonths(p.laterPay.mainJobMonths)) return 'person laterPay.mainJobMonths invalid (1 to 11 whole months)'
    }
    // Changes of pay before the main job ends: the smaller job's rules, and in order, since the year's read takes the last one
    // reached. Never judged against the stop: the date search tests stops on both sides of a change, and one refused stop
    // would refuse them all.
    if (p.paySteps !== undefined) {
      if (p.paySteps.length === 0) return 'person paySteps invalid (at least one change, or no list)'
      let before = p.currentAge
      for (const s of p.paySteps) {
        if (!Number.isInteger(s.fromAge) || s.fromAge <= before) return 'person paySteps invalid (whole ages after today, in order)'
        if (!finiteNonNeg(s.payReal) || s.payReal === 0) return 'person paySteps invalid (each change pays above $0)'
        before = s.fromAge
      }
      if (params.overlay?.accumulation === undefined) return 'person paySteps needs the accumulation construct (its working-year rules price each year)'
    }
    // The RIB claim window [62, 70]: the SS sub-engine's `assertClaimAge` THROWS outside it (below 62
    // the reduction schedule extrapolates to a negative benefit). Gate it HERE (R19 = the cause) so an
    // out-of-window claim returns the named indeterminate, not a bare pre-loop throw (the sub-engine
    // assert is the backstop). 62 = earliest RIB eligibility, 70 = the delayed-credit ceiling.
    if (p.socialSecurityClaimAge < 62 || p.socialSecurityClaimAge > 70) return 'person socialSecurityClaimAge outside the [62, 70] claim window'
    if (p.sex !== 'male' && p.sex !== 'female') return 'person sex invalid'
  }
  for (const m of [params.market.stock, params.market.bond]) {
    // mean must be > -1 so phi = 1 + mean > 0 stays in toLogMoments' domain; mean <= -1
    // yields ±Infinity / NaN log-moments that would escape as NaN percentiles (R19). A
    // simple per-period return is bounded below by -1 anyway. The UPPER bound (M6 review,
    // ENGINE_MAX_MOMENT): an unbounded finite mean (e.g. 9 = 900%/yr) compounds a bucket
    // past Number.MAX_VALUE within a gate-valid horizon — Infinity then reaches the wire
    // on a path counted as SURVIVED (the reproduced calm-but-wrong-optimistic escape).
    if (!Number.isFinite(m.mean) || m.mean <= -1 || m.mean > ENGINE_MAX_MOMENT) return 'market moment invalid'
    if (!Number.isFinite(m.stdDev) || m.stdDev < 0 || m.stdDev > ENGINE_MAX_MOMENT) return 'market moment invalid'
  }
  const rho = params.market.stockBondCorrelation
  if (!Number.isFinite(rho) || rho < -1 || rho > 1) return 'stockBondCorrelation out of [-1, 1]'
  // The spine models SIMPLE-space, REAL moments only (the methodology defaults). Log-space
  // / nominal moments are a future scope expansion needing new externally-derived golden
  // fixtures (DND/012) — reject them here as indeterminate rather than silently mis-model
  // (calm-but-wrong: log-space double-applies the σ²/2 drag; nominal-as-real overstates
  // survival, the unsafe direction). The worker boundary is untyped (structured clone), so
  // this runtime gate defends even a type-safe caller.
  if (params.market.space !== 'simple') return 'market.space unsupported (spine is simple-space only)'
  if (!params.market.returnsAreReal) return 'market.returnsAreReal must be true (spine is real-return only)'

  // Tax-and-accounts overlay (U2): reject an incomputable overlay HERE as the defined indeterminate
  // output, rather than letting runTaxAwareDecumulation throw mid-path (the engine's R19 contract —
  // a bad input returns indeterminate, never a crash). The overlay's own fail-loud guards remain the
  // backstop. NOTE: basis > taxable is NOT rejected — it is a valid underwater (loss) position the
  // overlay floors the realized gain at 0 for.
  const o = params.overlay
  if (o !== undefined) {
    // INTEGER, not merely finite (the sunset unit's review fold, 2026-07-09): the senior-bonus
    // window guard (taxCore.seniorBonusFor) THROWS on a non-integer calendar year — a finite
    // 2026.5 passing this gate would crash mid-path instead of returning the R19 indeterminate.
    if (!Number.isInteger(o.startCalendarYear)) return 'overlay startCalendarYear invalid'
    // `filing` crosses the untyped structured-clone worker boundary like every other enum — validate
    // membership HERE (R19), exactly as the U3-exit pilot did for drawdownPolicy/longevityMode/sex. An
    // out-of-union value silently selects the `single` branch in every `filing === 'mfj' ? …` dispatch
    // (taxOverlay), taxing a couple on single brackets + half deduction + lower SS thresholds = calm-but-
    // wrong. NOTE: the `simulate` path OVERRIDES this per-year in resolveYear (filing is derived from the
    // living-count when a householdYears stream is present, which simulate always supplies), so this seed
    // bites only a direct runTaxAwareDecumulation caller's static fallback — but R19 validates every
    // boundary input regardless of which path consumes it. (U3-exit code-review-pilot follow-up.)
    if (o.filing !== 'mfj' && o.filing !== 'single') return 'overlay filing invalid'
    // retirementState (the state-tax unit) is an ENUM-MEMBERSHIP gate exactly like `filing` — it
    // crosses the untyped structured-clone worker boundary, so an out-of-vocabulary value must return
    // the defined indeterminate (R19), NEVER silently take the unpriced `+ 0` branch (a corrupted
    // `'NC'` silently dropped would UNDERSTATE tax for a household that meant a priced state — the
    // survival-overstating, calm-but-wrong direction). ABSENT/undefined is valid (state unpriced — the
    // disclosed-out posture); a recognised roster code (including an unbuilt one) or `'elsewhere'`
    // passes (legitimately unpriced ⇒ byte-identical to the spine). The `as string` reflects the
    // untyped boundary the compile-time `RetirementState` type cannot police.
    if (o.retirementState !== undefined && !isRetirementState(o.retirementState as string))
      return 'overlay retirementState invalid'
    // A PRICED state's rate schedule starts at its earliest step (2026 for NC/PA) and the rate
    // lookup FAIL-LOUD-throws below it — so a priced household whose startCalendarYear precedes
    // its schedule (a device clock set back past New Year, an aged dev plant) would throw inside
    // the overlay on EVERY path/candidate instead of returning the R19 calm indeterminate,
    // asymmetric with a federal-only household (the federal tables read any year). The two-layer law
    // (M6, this file's header): every known overlay throw gets a validateParams twin. FL has no
    // schedule (null ⇒ no year read). (The ultramode review's boundary adversary, 2026-07-15.)
    if (o.retirementState !== undefined && isPricedState(o.retirementState)) {
      const earliest = earliestPricedRateYear(o.retirementState)
      if (earliest !== null && o.startCalendarYear < earliest)
        return 'overlay startCalendarYear precedes the priced state rate schedule'
    }
    const b = o.buckets
    if (!finiteNonNeg(b.taxable) || !finiteNonNeg(b.pretax) || !finiteNonNeg(b.roth)) return 'overlay buckets invalid'
    // The hsa bucket (U3 · M5) is optional (absent ⇒ 0, reduce-to-spine) but when PRESENT it is
    // finiteness-checked like its siblings — a NaN here would poison the hsa-inclusive total and
    // the qualified-spend clamp, both of which sit behind relational guards a NaN sails through
    // (insights 008/010: finiteness FIRST, before any compare).
    if (b.hsa !== undefined && !finiteNonNeg(b.hsa)) return 'overlay buckets invalid'
    // The overlay's total IS the portfolio: the buckets (ALL FOUR — the medical-earmarked hsa is
    // part of the portfolio and rides the one shared market draw) plus any inherited IRA's ledger
    // (U12, inside the total) must sum to initialPortfolio (a relative tolerance absorbs the caller's
    // float dust) so a collapsed-pool overlay reduces to the spine. The sum is the CANONICAL
    // portfolioTotal — never re-derived inline, so a future 5th bucket cannot silently desync the gate
    // from the engine's own total (single-source).
    // The Act 5 plan's U12: each inherited IRA's balance sits inside the total (KTD22), so the gate reads the
    // buckets plus the ledgers through the ONE helper — finiteness first, before the sum reads them.
    const inh = o.inheritedIras
    if (inh !== undefined) {
      const refused = inheritedIrasRefusal(inh, o, params, finiteNonNeg)
      if (refused !== null) return refused
    }
    if (o.oneTimeInflows !== undefined) {
      const refused = oneTimeInflowsRefusal(o.oneTimeInflows, o, params, finiteNonNeg)
      if (refused !== null) return refused
    }
    // The yearly yield build's U3 (KTD4): the yield profile, when carried, is well formed — every rate of both profiles a
    // finite fraction at least 0, in ONE message whichever profile or rate is bad (the overlay's backstop reads the same
    // predicate). A NaN would poison every year's yield once U4 charges it; a negative rate would net income away.
    if (o.taxableYield !== undefined && !taxableYieldProfileValid(o.taxableYield))
      return 'overlay taxableYield rates must be finite and ≥ 0 in both profiles (pool and built)'
    if (o.capitalLossCarryover !== undefined && !(finiteNonNeg(o.capitalLossCarryover) && o.capitalLossCarryover > 0 && o.taxEnabled))
      return 'overlay capitalLossCarryover must be finite, above 0 and beside tax on (absent when there is no loss: one OFF shape)'
    if (o.itemized !== undefined) {
      const refused = itemizedRefusal(o.itemized, {
        firstYear: o.startCalendarYear,
        years: params.maxHorizonYears,
        people: params.people.length,
        pretaxByPerson: o.pretaxByPerson !== undefined,
        taxOn: o.taxEnabled,
      })
      if (refused !== null) return `overlay ${refused}`
    }
    if (o.setWithdrawals !== undefined) {
      const refused = setWithdrawalsRefusal(o.setWithdrawals, {
        years: params.maxHorizonYears,
        people: params.people.length,
        pretaxByPerson: o.pretaxByPerson !== undefined,
        taxOn: o.taxEnabled,
        ageAt: (i, t) => params.people[i]!.currentAge + t,
      })
      if (refused !== null) return `overlay ${refused}`
    }
    // The mix that shifts: the profile's own path, when carried, rides only beside the shares it follows, one share a year.
    if (o.taxableYield?.shift !== undefined) {
      if (params.stockWeightByYear === undefined) return 'overlay taxableYield shift rides only beside stockWeightByYear'
      if (!taxableYieldShiftValid(o.taxableYield.shift, params.maxHorizonYears))
        return 'overlay taxableYield shift must hold a finite change in each rate and one share in [0,1] a year, opening at 0'
    }
    const bucketSum = portfolioTotal(b, inh?.map((l) => l.balance))
    if (Math.abs(bucketSum - params.initialPortfolio) > 1e-6 * Math.max(1, Math.abs(params.initialPortfolio)))
      return inh === undefined
        ? 'overlay buckets must sum to initialPortfolio'
        : 'overlay buckets plus the inherited IRAs must sum to initialPortfolio'
    // Finiteness is checked UNCONDITIONALLY when present — NOT gated on `b.taxable > 0`. A NaN basis with
    // an EMPTY starting taxable bucket would otherwise slip both this gate and the overlay backstop, sit
    // dormant (year 0's realizedGain short-circuits on taxableValue===0), then poison the gross-up once an
    // RMD relocation rebuilds the taxable bucket → an uncaught mid-path throw instead of the indeterminate
    // output R19 promises (insight 008/010 — a `?? 0` does not coalesce NaN). The required-when-non-empty
    // check stays separate. (U3-exit code-review pilot.)
    if (o.initialTaxableBasis !== undefined && !finiteNonNeg(o.initialTaxableBasis))
      return 'overlay initialTaxableBasis invalid'
    if (o.taxEnabled && b.taxable > 0 && o.initialTaxableBasis === undefined)
      return 'overlay initialTaxableBasis required (tax on + taxable bucket non-empty)'
    // Gap 6's U2 (KTD1, KTD6): an entry is a finite amount ≥ 0 or a well-formed line target inside the closed list; a line
    // its year's rules lack is admitted (it runs and converts $0 — the solve's ACA_ENHANCED_PROBE re-runs the household's
    // own plan under rules with no limit).
    // An amount keeps its own arm (finite, ≥ 0, at most the engine cap).
    if (o.conversions !== undefined && !o.conversions.every((e) => (typeof e === 'number' ? finiteNonNeg(e) : conversionEntryWellFormed(e))))
      return 'overlay conversions invalid'
    // bracket-fill ceilings: a non-finite entry poisons the allocation (a NaN survives `?? +Infinity`
    // and makes the gross-up never converge → an uncaught throw, or a NaN ledger with tax off). Allow
    // finite ≥ 0 OR the +Infinity no-ceiling sentinel; reject NaN / −Infinity / negative (R19).
    if (
      o.bracketFillCeilings !== undefined &&
      !o.bracketFillCeilings.every((c) => (Number.isFinite(c) && c >= 0) || c === Number.POSITIVE_INFINITY)
    )
      return 'overlay bracketFillCeilings invalid'
    // Per-person pre-tax split (M6b·B): one finite ≥ 0 entry per person, summing to the aggregate
    // pre-tax. Guard the new stream at the R19 gate exactly like its siblings — a NaN or a length
    // mismatch would otherwise detonate mid-path (a NaN divisor poisons the ledger; a short array
    // mis-maps a spouse's IRA) instead of returning the defined indeterminate output (insight 008).
    if (o.pretaxByPerson !== undefined) {
      if (!o.pretaxByPerson.every(finiteNonNeg)) return 'overlay pretaxByPerson invalid'
      if (o.pretaxByPerson.length !== params.people.length) return 'overlay pretaxByPerson length must match people'
      const ppSum = o.pretaxByPerson.reduce((acc, x) => acc + x, 0)
      if (Math.abs(ppSum - b.pretax) > 1e-6 * Math.max(1, Math.abs(b.pretax)))
        return 'overlay pretaxByPerson must sum to buckets.pretax'
    }
    if (o.retiredIncomeSaved !== undefined && (o.retiredIncomeSaved !== true || !o.taxEnabled)) {
      return 'overlay retiredIncomeSaved must be true or absent, and needs taxEnabled (what is left is known only once the year’s tax is)'
    }
    // The 59½ hold (the separate-stops build's U3): it opens pre-tax money owner by owner, so it needs the per-owner split.
    if (o.retirementHold !== undefined) {
      if (o.pretaxByPerson === undefined) return 'overlay retirementHold needs pretaxByPerson (pre-tax money opens owner by owner)'
      if (o.retirementHold.rothOwners.length !== params.people.length || !o.retirementHold.rothOwners.every((x) => typeof x === 'boolean'))
        return 'overlay retirementHold.rothOwners must be one yes or no per person'
    }
    // U3 healthcare cost streams (consumed from M3 Slice 4; gated here at the R19 frontline so a bad
    // premium returns the defined indeterminate output rather than detonating mid-path). Finiteness
    // FIRST, mirroring the `conversions` guard — DELIBERATELY NOT `bracketFillCeilings`: a real dollar
    // premium has NO +Infinity no-ceiling sentinel, so +Infinity is REJECTED here. A NaN/Infinity/negative
    // SLCSP or enrolled premium is rejected (insight 008/010 — a NaN sails through the later `enrolled > 0`
    // relational predicate and would silently DROP a real premium → the calm-but-wrong understatement).
    if (o.slcsp !== undefined && !o.slcsp.every(finiteNonNeg)) return 'overlay slcsp invalid'
    // Who holds which cover: read as proportions of the year's price, so a year that charges one must name its holder.
    if (o.preMedicareCover !== undefined) {
      const cover = o.preMedicareCover
      if (cover.length !== params.people.length) return 'overlay preMedicareCover must align to people'
      if (!cover.every((c) => [c.marketplace, c.other].every((xs) => xs.length >= params.maxHorizonYears && xs.every(finiteNonNeg))))
        return 'overlay preMedicareCover invalid (every part finite ≥ 0, covering the horizon)'
      if ((o.enrolledPremium ?? []).some((e, t) => t < params.maxHorizonYears && e > 0 && !cover.some((c) => c.marketplace[t]! + c.other[t]! > 0)))
        return 'overlay preMedicareCover must name who holds the cover in every year a premium is charged'
    }
    if (o.enrolledPremium !== undefined && !o.enrolledPremium.every(finiteNonNeg))
      return 'overlay enrolledPremium invalid'
    // IRMAA pre-sim MAGI seed (M4): finiteness FIRST whenever present (insight 008/010 — a NaN would
    // sail through the seed-required relational check below AND poison the surcharge tier compare). A
    // seed is a real IRMAA-MAGI (AGI), so finite ≥ 0 (0 is the legitimate low-income value).
    if (o.irmaaMagiSeed !== undefined && !o.irmaaMagiSeed.every(finiteNonNeg)) return 'overlay irmaaMagiSeed invalid'
    // C3 §3b — the per-person Medicare onset: finite INTEGER sim-year indices (any sign — ≤ 0 is
    // "enrolled before the sim"), one per person (the canonical alignment, mirroring pretaxByPerson).
    // A NaN onset makes `t >= onset` false forever — a silently never-enrolled member (zero Medicare
    // cost, the optimistic direction; insight 010). Guarded UNCONDITIONALLY when present — the
    // contribution-zeroing predicate consumes it even with healthcare off.
    if (o.coverByFuture !== undefined) {
      const { people: held, parts, entered } = o.coverByFuture
      if (held.length !== params.people.length || (parts !== undefined && parts.length !== params.people.length)) return 'overlay coverByFuture must hold one entry per person'
      if (!held.every((p) => Number.isInteger(p.retireOffset) && Number.isInteger(p.coverOffset))) return 'overlay coverByFuture offsets invalid (whole years)'
      const prices = (parts ?? []).flatMap((p) => [p.marketplacePremium, p.marketplaceBenchmark, ...(p.other !== undefined ? [p.other.premium] : [])])
      if (!prices.every((xs) => xs.length >= params.maxHorizonYears && xs.every(finiteNonNeg))) return 'overlay coverByFuture prices invalid (every sim year needs a finite dollar ≥ 0)'
      if (entered.oopMedical !== undefined && !entered.oopMedical.every(finiteNonNeg)) return 'overlay coverByFuture oopMedical invalid'
    }
    if (o.medicareOnsetSimYear !== undefined) {
      if (!o.medicareOnsetSimYear.every((x) => Number.isInteger(x))) return 'overlay medicareOnsetSimYear invalid'
      if (o.medicareOnsetSimYear.length !== params.people.length)
        return 'overlay medicareOnsetSimYear length must match people'
    }
    // A first year split at a 65th birthday: only for someone who is 65 in it, with months before the birthday. The check on
    // the two price lists below then demands a finite price for them.
    if (o.medicareMidFirstYear !== undefined) {
      if (o.medicareMidFirstYear.length !== params.people.length) return 'overlay medicareMidFirstYear length must match people'
      if (!o.medicareMidFirstYear.every((x, i) => x === false || (x === true && params.people[i]!.currentAge === 65 && (params.people[i]!.birthMonth ?? 1) > 1)))
        return 'overlay medicareMidFirstYear invalid (true only for someone who is 65 in the first year, with a birth month after January)'
    }
    // C3 §3b — the working-year IRMAA-MAGI override: a real-dollar MAGI, finite ≥ 0 (holes legal —
    // the coverage arm below decides WHICH years need it). NaN-first, mirroring its stream siblings.
    if (o.irmaaMagiOverride !== undefined && !o.irmaaMagiOverride.every(finiteNonNeg))
      return 'overlay irmaaMagiOverride invalid'
    // The ask-for-Medicare-extras per-person vector: finite ≥ 0 per entry (a negative premium
    // inside the funding Σ is the insight-046 netted-away optimistic class; a NaN silently
    // un-prices a member), and EXACTLY one entry per person (the medicareOnsetSimYear
    // per-person length discipline — a short vector would silently $0 the missing member).
    if (o.medicareExtrasMonthly !== undefined) {
      if (!o.medicareExtrasMonthly.every(finiteNonNeg)) return 'overlay medicareExtrasMonthly invalid'
      if (o.medicareExtrasMonthly.length !== params.people.length)
        return 'overlay medicareExtrasMonthly length must match people'
    }
    // U3 · M5 — the HSA spend-side inputs, guarded like their siblings (insights 008/010):
    // oopMedical is a real dollar cost — finite ≥ 0, NO +Infinity sentinel (mirror slcsp, NOT the
    // bracket-fill ceilings). A NaN would poison the qualified-spend cap's Math.min mid-path.
    if (o.oopMedical !== undefined && !o.oopMedical.every(finiteNonNeg)) return 'overlay oopMedical invalid'
    // The HSA owner identity: REQUIRED when tax is on and the hsa bucket is non-empty (the 65+
    // Medicare-premium privilege keys to the OWNER's age — a person-0 default would turn the
    // privilege on early for a spouse-owned HSA, the optimistic direction; burned/062). When
    // present it must be a canonical-people index (integer membership, the M6b alignment).
    if (o.hsaOwnerIndex !== undefined) {
      if (!Number.isInteger(o.hsaOwnerIndex) || o.hsaOwnerIndex < 0 || o.hsaOwnerIndex >= params.people.length)
        return 'overlay hsaOwnerIndex invalid (must index the household people)'
    }
    // C2: the accumulation construct — validated BEFORE the hsa-owner requirement below, because
    // hsa LIVENESS is now derived from the contribution streams too (a NaN hsa stream must read
    // as invalid input here, never silently decide liveness — insights 008/010 finiteness-FIRST).
    const acc = o.accumulation
    if (acc !== undefined) {
      // Aligned per person (mirror pretaxByPerson): a short/long array silently mis-maps a
      // spouse's contributions — reject, never re-index.
      if (acc.contributionsByPerson.length !== params.people.length)
        return 'overlay accumulation contributionsByPerson length must match people'
      // Every stream entry finite ≥ 0 (NaN-first; real dollars — NO +Infinity sentinel; a negative
      // is a disguised withdrawal bypassing the draw allocation). Holes/short tails stay legal ($0).
      let maxLen = 0
      for (const pc of acc.contributionsByPerson) {
        for (const stream of [pc.taxable, pc.pretax, pc.roth, pc.hsa, pc.employerMatch]) {
          if (stream === undefined) continue
          if (!stream.every(finiteNonNeg)) return 'overlay accumulation contribution stream invalid'
          if (stream.length > maxLen) maxLen = stream.length
        }
        // The part of `pretax` that is not deducted sits INSIDE it, so it is held to it and never joins the totals below.
        const kept = pc.pretaxNotDeducted
        if (kept !== undefined) {
          if (!kept.every(finiteNonNeg)) return 'overlay accumulation contribution stream invalid'
          for (let t = 0; t < kept.length; t++) {
            if ((kept[t] ?? 0) > (pc.pretax?.[t] ?? 0)) return 'overlay accumulation pretaxNotDeducted exceeds that year’s pretax deposits'
          }
        }
      }
      // The ASSEMBLED per-year sums must be finite too (the wave-2 numerical adversary's catch):
      // two finite per-slot entries can sum to +Infinity, and an Infinity credit rides through
      // stepYear to a non-finite terminal counted as SURVIVED — the calm-but-wrong-optimistic
      // escape per-entry finiteness alone cannot stop. The all-alive sum is the MAXIMUM any
      // death-truncated assembly can produce (entries are ≥ 0), so finite here ⇒ finite per-path.
      for (let t = 0; t < maxLen; t++) {
        let yearTotal = 0
        for (const pc of acc.contributionsByPerson) {
          yearTotal +=
            (pc.taxable?.[t] ?? 0) +
            (pc.pretax?.[t] ?? 0) +
            (pc.roth?.[t] ?? 0) +
            (pc.hsa?.[t] ?? 0) +
            (pc.employerMatch?.[t] ?? 0)
        }
        if (!Number.isFinite(yearTotal))
          return 'overlay accumulation contributions overflow (a year’s assembled total is non-finite)'
      }
      // The working-year tax floor (2026-10-20, KTD11): the entered working-year investment income,
      // aligned per person like the streams above (a short/long vector silently mis-maps a spouse's
      // income — reject, never re-index), each slot a finite ≥ 0 annual real dollar (NaN-first: a NaN
      // would poison the clamped year's base, and the overlay's backstop only sees the household sum).
      const investment = acc.workingYearInvestmentByPerson
      if (investment !== undefined) {
        if (investment.length !== params.people.length)
          return 'overlay accumulation workingYearInvestmentByPerson length must match people'
        // An index loop, not `.every` — `.every` skips a hole, and a hole here is a silently $0 member.
        for (let i = 0; i < investment.length; i++) {
          const x = investment[i]
          if (x === undefined || !finiteNonNeg(x))
            return 'overlay accumulation workingYearInvestmentByPerson invalid (each slot finite ≥ 0, no holes)'
        }
      }
      const stoppedInvestment = acc.stoppedInvestmentByPerson
      if (stoppedInvestment !== undefined) {
        if (stoppedInvestment.length !== params.people.length) return 'overlay accumulation stoppedInvestmentByPerson must align to people'
        for (let i = 0; i < stoppedInvestment.length; i++) {
          const x = stoppedInvestment[i]
          if (x === undefined || !finiteNonNeg(x)) return 'overlay accumulation stoppedInvestmentByPerson invalid (each slot finite ≥ 0, no holes)'
        }
      }
      // The working-year pay check (2026-10-21, R19 / KTD16): W, the household's yearly cost while
      // anyone works — finite, 0 ≤ W ≤ ENGINE_MAX_DOLLAR (W = 0 is the household's own number; intake
      // refuses an entered 0). The check it keys charges payroll and income tax and prices Medicare,
      // so W rides only with the tax AND healthcare overlays — a wiring fault, never a silent skip.
      const workingYearCost = acc.workingYearCostReal
      if (workingYearCost !== undefined) {
        if (!finiteNonNeg(workingYearCost))
          return 'overlay accumulation workingYearCostReal invalid (finite, 0 ≤ W ≤ the engine cap)'
        if (!o.taxEnabled || o.healthcareEnabled !== true)
          return 'overlay accumulation workingYearCostReal requires the tax and healthcare overlays'
      }
      // Build 2 (R11): the saved left over rides only with W (the check is what composes a year's cash, so
      // without W there is nothing to credit), and is a whole dollar from 1 to the engine cap — the year-0
      // figure a "saved" answer was given against (`Number.isInteger` refuses NaN and ±Infinity first).
      const savedLeftOver = acc.workingYearLeftOverSavedReal
      if (savedLeftOver !== undefined) {
        if (workingYearCost === undefined)
          return 'overlay accumulation workingYearLeftOverSavedReal rides only with workingYearCostReal'
        if (!Number.isInteger(savedLeftOver) || savedLeftOver < 1 || savedLeftOver > ENGINE_MAX_DOLLAR)
          return 'overlay accumulation workingYearLeftOverSavedReal invalid (a whole dollar, 1 ≤ x ≤ the engine cap)'
      }
      // Retirement spending from the first stop: it replaces W in the years between, so it needs W, a whole sim year, and
      // premiums above $0 (a present 0 is a second OFF shape).
      const early = acc.retirementSpending
      if (early !== undefined) {
        if (workingYearCost === undefined) return 'overlay accumulation retirementSpending rides only with workingYearCostReal'
        if (!Number.isInteger(early.fromYear) || early.fromYear < 0) return 'overlay accumulation retirementSpending.fromYear invalid (a whole sim year, 0 or more)'
        if (early.premiumsReal !== undefined && !(finiteNonNeg(early.premiumsReal) && early.premiumsReal > 0))
          return 'overlay accumulation retirementSpending.premiumsReal invalid (above $0, at most the engine cap)'
        if (early.monthsBefore !== undefined && !partYearMonths(early.monthsBefore)) return 'overlay accumulation retirementSpending.monthsBefore invalid (1 to 11 whole months)'
      }
      // The employer's share of each `hsa` stream (R7, KTD6), per person per year: finite ≥ 0 and never
      // above that person's own hsa[t] (a larger share would subtract more than was deposited — own
      // deposits read low, the shortfall small: the rosy direction). Only the pay check reads it, so it
      // rides only with W. Index loops, not `.every` — a hole is a silently $0 entry.
      const employerHsa = acc.employerHsaByPerson
      if (employerHsa !== undefined) {
        if (workingYearCost === undefined)
          return 'overlay accumulation employerHsaByPerson rides only with workingYearCostReal'
        if (employerHsa.length !== params.people.length)
          return 'overlay accumulation employerHsaByPerson length must match people'
        for (let i = 0; i < employerHsa.length; i++) {
          const stream = employerHsa[i]
          const hsa = acc.contributionsByPerson[i]?.hsa
          if (stream === undefined)
            return 'overlay accumulation employerHsaByPerson invalid (each entry finite ≥ 0 and ≤ that person’s hsa[t], no holes)'
          for (let t = 0; t < stream.length; t++) {
            const x = stream[t]
            if (x === undefined || !finiteNonNeg(x) || x > (hsa?.[t] ?? 0))
              return 'overlay accumulation employerHsaByPerson invalid (each entry finite ≥ 0 and ≤ that person’s hsa[t], no holes)'
          }
        }
      }
      const pretaxPremium = acc.pretaxPremiumByPerson
      if (pretaxPremium !== undefined) {
        if (workingYearCost === undefined) return 'overlay accumulation pretaxPremiumByPerson rides only with workingYearCostReal'
        if (pretaxPremium.length !== params.people.length) return 'overlay accumulation pretaxPremiumByPerson length must match people'
        for (let i = 0; i < pretaxPremium.length; i++) {
          const stream = pretaxPremium[i]
          if (stream === undefined) return 'overlay accumulation pretaxPremiumByPerson invalid (each entry finite ≥ 0, no holes)'
          for (let t = 0; t < stream.length; t++) {
            const x = stream[t]
            if (x === undefined || !finiteNonNeg(x)) return 'overlay accumulation pretaxPremiumByPerson invalid (each entry finite ≥ 0, no holes)'
          }
        }
      }
      // The zero-balance start (C2 §2): stepYear's depletion predicate (`afterWithdrawal <= 0`)
      // would mark a $0-start run depleted at t = 0 and the depleted branch would silently swallow
      // every later contribution — reject as indeterminate (calm: "enter at least one account
      // balance"), removing the t=0 instance WITHOUT touching the spine's depletion predicate.
      if (params.initialPortfolio === 0)
        return 'accumulation requires a non-zero starting balance — enter at least one account balance'
      // §6 empty-overlap (run-level conservative arm; the overlay throw is the per-path mirror): a
      // priced ACA year (finite enrolled > 0, any person pre-65 that year — entered ages, the
      // all-alive conservative reading) carrying ANY entered contribution is incoherent input where nobody works.
      // A year someone works may carry both since the separate-stops build's U6 (a later job that goes on saving and
      // gives no cover for both): the discount's income holds the pay after its own pre-tax deposits.
      if (o.healthcareEnabled) {
        const enrolled = o.enrolledPremium ?? []
        const partYears = partYearsFor(params.people, o.medicareOnsetSimYear, o.medicareMidFirstYear)
        for (let t = 0; t < enrolled.length; t++) {
          const e = enrolled[t]
          if (e === undefined || !Number.isFinite(e) || e <= 0) continue
          if (!params.people.some((pp) => pp.currentAge + t < 65) && partYears?.[t] === undefined) continue
          if (params.people.some((pp) => t < firstYearWithNoPay(pp))) continue
          const anyContribution = acc.contributionsByPerson.some((pc) =>
            [pc.taxable, pc.pretax, pc.roth, pc.hsa, pc.employerMatch].some((s) => (s?.[t] ?? 0) > 0),
          )
          if (anyContribution)
            return 'overlay accumulation contribution overlaps a priced ACA year (contributions and ACA pricing are temporally disjoint — C2 §6)'
        }
      }
    }
    // R40 — the other-income construct (mirror the accumulation block above): the engine validates
    // VECTORS ONLY — finiteness-FIRST + ≤ ENGINE_MAX_DOLLAR (insights 008/010; a NaN in a gross
    // vector would silently DROP real income → understate the draw-offset → overstate the gap, or a
    // NaN taxable would poison `nonSSordinary`'s gross-up into non-convergence). The entity SCALARS
    // (`survivorPct` / `taxableFraction` / `exclusionFraction` ∈ [0,1]) are multiplied away at compile
    // (`compileIncomeStreams`) and do NOT exist on the leaf, so the engine CANNOT range-check them —
    // that gate lives ENTITY-side (intake sanity + the U8 codec; KTD-4 / KTD-3). Per-person alignment
    // mirrors the accumulation length check (a short/long array silently mis-maps a spouse's income).
    // `startAge < currentAge` is ALLOWED here by design (already-receiving clamps to t=0 at compile,
    // KTD-8b — there is no age field on the leaf to reject). Income is Y-invariant (KTD-8a).
    const inc = o.income
    if (inc !== undefined) {
      if (inc.incomeByPerson.length !== params.people.length)
        return 'overlay income incomeByPerson length must match people'
      for (const leaf of inc.incomeByPerson) {
        // The surtax build's two investment vectors join the same loop (KTD4). No check that an investment entry stays
        // at or under its taxable twin: the compile builds both from one per-stream term, and an excess could only
        // overstate the surtax.
        for (const v of [leaf.grossFull, leaf.taxableFull, leaf.grossSurvivor, leaf.taxableSurvivor, leaf.investmentFull, leaf.investmentSurvivor]) {
          if (v === undefined) continue
          if (!v.every(finiteNonNeg)) return 'overlay income vector invalid'
        }
      }
    }
    // The hsa-owner requirement keys off the C2-re-derived LIVENESS property (insight 020 — gate on
    // the property, not its first consumer): an initial balance OR a positive hsa contribution
    // inflow makes the run hsa-live, and the 65+ Medicare-premium privilege then needs the owner.
    const hsaContributionInflow =
      acc !== undefined &&
      acc.contributionsByPerson.some((pc) => (pc.hsa ?? []).some((x) => x > 0))
    if (o.taxEnabled && ((b.hsa ?? 0) > 0 || hsaContributionInflow) && o.hsaOwnerIndex === undefined)
      return 'overlay hsaOwnerIndex required (tax on + the run can hold hsa dollars)'
    // Healthcare pricing is MAGI-driven and MAGI comes ONLY from the tax solver, so healthcare with
    // tax OFF is incoherent — reject it as indeterminate rather than silently drop the premium (the
    // survival-overstating, unsafe direction). The R19 frontline mirror of the overlay's own backstop
    // (taxOverlay throws the same condition for a direct caller). M3 Slice 4.
    if (o.healthcareEnabled && !o.taxEnabled) return 'overlay healthcareEnabled requires taxEnabled'
    // Slcsp COVERAGE: a priced ACA year (enrolled > 0 AND pre-65) needs a finite §36B benchmark; a
    // missing slcsp there would make the overlay throw mid-path. Priced years ⊆ enrolled>0 years, so
    // requiring slcsp[t] finite wherever enrolledPremium[t] is finite-positive shields `simulate` —
    // it returns the defined indeterminate output, never a mid-path throw (the same pre-check the
    // required taxable basis gets above). slcsp[t] = 0 is the EXPLICIT no-subsidy value; absent is an error.
    if (o.healthcareEnabled) {
      const enrolled = o.enrolledPremium ?? []
      const slcsp = o.slcsp ?? []
      for (let t = 0; t < enrolled.length; t++) {
        const e = enrolled[t]
        if (e !== undefined && Number.isFinite(e) && e > 0 && !Number.isFinite(slcsp[t]))
          return 'overlay slcsp must cover every enrolled-premium year'
      }
      // The year someone turns 65, where a birth month splits it: the months before Medicare owe a marketplace price, and an
      // absent one would read as $0. An explicit 0 is "no marketplace cover" (cover at work). On every route: the coverage rule
      // below stops at the last whole year under 65.
      for (const [t, partYear] of (partYearsFor(params.people, o.medicareOnsetSimYear, o.medicareMidFirstYear) ?? []).entries()) {
        if (partYear !== undefined && t < params.maxHorizonYears && !(Number.isFinite(enrolled[t]) && Number.isFinite(slcsp[t])))
          return `overlay enrolledPremium/slcsp must cover sim-year ${t} (the year someone turns 65, before their birthday month) — an absent entry silently prices those months at ZERO (enter 0 explicitly for no marketplace cover)`
      }
      // IRMAA seed COVERAGE (M4; mirrors the overlay backstop — the "fail-loud at BOTH layers" rule): a
      // year t < lookback whose surcharge keys off pre-sim IRMAA-MAGI[t−lookback] needs `irmaaMagiSeed[t]`
      // whenever a member is Medicare-ENROLLED that year. C3 §3b RE-KEYED this off the per-person onset:
      // enrolled in year t ⇔ t ≥ onset_i, with the absent-signal default onset_i = 65 − currentAge_i —
      // PROVABLY today's biological predicate verbatim (t ≥ 65 − currentAge ⇔ currentAge + t ≥ 65; the
      // overlay's birthYear = startCalendarYear − currentAge). Without the re-key, a member 65+ but still
      // WORKING inside the first lookback years (onset = their work stop) would spuriously force the
      // whole date-search indeterminate — a loud FALSE rejection blocking the date (under the sweep's
      // all-or-nothing policy a per-candidate rejection is never silently dropped). CONSERVATIVE on
      // death: require the seed if ANY person is enrollment-eligible (they are enrolled on the paths
      // where they live). Missing → the defined indeterminate output, never a mid-path throw and never a
      // default 0 (a phantom $0 surcharge → understated cost → overstated survival; burned/062). The
      // lookback is READ from the constant so this can never drift from the overlay's own lookback.
      const lookback = irmaa.value.magiLookbackYears
      const seed = o.irmaaMagiSeed ?? []
      const onsetFor = (i: number): number => {
        const pp = params.people[i]
        return o.medicareOnsetSimYear?.[i] ?? (pp !== undefined ? 65 - pp.currentAge : Number.POSITIVE_INFINITY)
      }
      const anyoneEnrolledAt = (t: number): boolean => params.people.some((_, i) => t >= onsetFor(i))
      for (let t = 0; t < lookback; t++) {
        if (anyoneEnrolledAt(t) && !Number.isFinite(seed[t]))
          return `overlay irmaaMagiSeed[${t}] required (a member is Medicare-enrolled within ${lookback}yr of the start)`
      }
      // The t ≥ lookback MIRROR (C3 §3b — the latent shipped hole, ENFORCED here rather than resting
      // on caller discipline): a BRIDGE year u inside the IRMAA lookback of any member's onset is a
      // year a future Medicare bill will LAG-READ — and the recorded MAGI there is the §7-clamped
      // working year's computed ≈$0 (FINITE, so the overlay's seed throw can never fire) → lowest
      // tier → understated surcharge → a falsely-EARLY date, SILENTLY. Require finite working-year
      // override coverage of every such year; the overlay's masked lagged-read throw is the per-path
      // backstop arm (the two-layer rule).
      //
      // THE PREDICATE IS KEYED TO THE HAZARD'S CREATOR, not to the bridge alone (insight 020 — gate
      // a guard on the PROPERTY, its third recurrence): the ≈$0 recorded MAGI has TWO creators with
      // different domains. (1) A salaried worker's wages are invisible to the overlay (MagiComponents
      // has no wage term) — income-positive, construct or not. (2) The §7 working-year clamp zeroes
      // the draws whose MAGI the overlay would otherwise compute — and the clamp's own predicate
      // (`livingWorker`, cashTermsForYear) is income-BLIND, firing for a zero-earned-income
      // still-working person too (earnedIncomeReal 0 is a first-class bridge-off state, model.ts).
      // So under the accumulation construct EVERY still-working person's years are guard-relevant,
      // not just the salaried — an earned>0-only predicate here let the zero-income worker's clamped
      // ≈$0 reach the lag-read unguarded (the C3 boundary review's P1). Without the construct the
      // clamp never fires and a zero-income worker's computed draw-MAGI is honest, so the income-
      // positive shape stays exact there. The honest override for a zero-income worker is their
      // entered working-year MAGI figure (K-1/investment/deferred comp — or an explicit 0, which for
      // a genuinely-zero-MAGI household is the CORRECT lowest-tier answer, never a rejection).
      const accumulating = o.accumulation !== undefined
      const override = o.irmaaMagiOverride ?? []
      const isBridgeYear = (u: number): boolean =>
        params.people.some(
          (pp) => u < firstYearWithNoPay(pp) && (pp.earnedIncomeReal > 0 || accumulating),
        )
      for (let u = 0; u + lookback < params.maxHorizonYears; u++) {
        if (!isBridgeYear(u)) continue
        if (anyoneEnrolledAt(u + lookback) && !Number.isFinite(override[u]))
          return `overlay irmaaMagiOverride[${u}] required (bridge year ${u} is inside the IRMAA lookback of a Medicare-enrolled year — a clamped working year's computed MAGI is ≈$0, silently understating the surcharge)`
      }
      // The wage-blind ACA sibling arm (C3 §3b): a PRICED ACA year landing on a BRIDGE year computes
      // ACA-MAGI with NO wage component (`earnedIncomeReal` is netted away upstream of the overlay;
      // MagiComponents has no wage term) — wage-blind in BOTH directions, OPTIMISTIC in the subsidy
      // band (wages shrink the net withdrawal → computed MAGI ≈ withdrawals only → phantom near-max
      // PTC → understated cost), conservative only below the 100%-FPL floor — so the year is
      // UNPRICEABLE, not one-directionally boundable: rejection beats disclosure.
      // PRICED since the separate-stops build's U6 where the run carries BOTH halves of that income: the accumulation
      // construct (a working year's pay, after its own pre-tax deposits, rides the floor's entry) and each person's
      // investment income, an entered 0 included. A run missing either is still refused, never read as $0. So a premium is not
      // the retired years' alone: a later job with no cover charges one, and so does the one who stopped with cover of their
      // own while the other works (2026-12-24).
      if (o.accumulation?.workingYearInvestmentByPerson === undefined) {
        const enrolledStream = o.enrolledPremium ?? []
        for (let t = 0; t < enrolledStream.length; t++) {
          const e = enrolledStream[t]
          if (e !== undefined && Number.isFinite(e) && e > 0 && isBridgeYear(t))
            return `overlay enrolledPremium[${t}] prices an ACA year on a BRIDGE year (working wages are invisible to ACA-MAGI — the year is unpriceable wage-blind: the run carries no workingYearInvestmentByPerson)`
        }
      }
      // The date-route ACA coverage rule (C3 §3b / D1): with the accumulation construct present (the
      // v1 date-route marker — every `buildCandidateParams(Y)` candidate carries it for the §7
      // clamp), forcing `healthcareEnabled` alone is NOT sufficient — an ABSENT stream passes the
      // guards above as `?? []` with zero iterations, and the overlay then prices ZERO healthcare:
      // the silent healthcare-blind date, the cardinal optimistic direction. Every PRE-65 RETIRED
      // year of every member (entered ages, death-blind/conservative) must carry FINITE
      // enrolledPremium + slcsp coverage — an explicit 0 is the legitimate "no marketplace cost"
      // entry (employer retiree coverage); ABSENT is the error. The all-65+-at-Y=0 household needs
      // nothing (every window below is empty — the per-person Medicare onset machinery suffices).
      if (o.accumulation !== undefined) {
        const enrolledStream = o.enrolledPremium ?? []
        const slcspStream = o.slcsp ?? []
        for (let i = 0; i < params.people.length; i++) {
          const pp = params.people[i]
          if (pp === undefined) continue
          const windowStart = Math.max(0, stopYearOf(pp)) // the stop year, worked in part or not: its cover is charged
          const windowEnd = Math.min(65 - pp.currentAge, params.maxHorizonYears)
          for (let t = windowStart; t < windowEnd; t++) {
            if (!Number.isFinite(enrolledStream[t]) || !Number.isFinite(slcspStream[t]))
              return `overlay enrolledPremium/slcsp must cover sim-year ${t} (a pre-65 retired year) — an absent entry silently prices ZERO healthcare into the date (enter 0 explicitly for a no-marketplace year)`
          }
        }
      }
    }
  }

  // P3·U9 — the compiled budget construct (R19, engine half). Three per-retirement-year
  // component profiles; every entry finite ≥ 0 within the dollar domain (NaN-FIRST, insights
  // 008/010 — a NaN entry would ride the per-year sum into a poisoned withdrawal). The
  // survivor r-selection happens per-path in cashTermsForYear; the profiles are r-free.
  const bud = params.budget
  if (bud !== undefined) {
    for (const profile of [bud.sticky, bud.scalableEssentials, bud.discretionary]) {
      if (!profile.every(finiteNonNeg))
        return 'budget profile invalid (every entry must be a finite dollar ≥ 0)'
    }
    // Gap 4's U4 — the rated tracks. PRESENCE-KEYED, one OFF shape (the key absent, never an empty list); each track's
    // route is one of the three, and its amounts and factors cover the horizon, every entry finite ≥ 0 (NaN first:
    // a missing factor would read 0 and drop the line's cost, the rosy side).
    if (bud.rated !== undefined) {
      if (!Array.isArray(bud.rated) || bud.rated.length === 0)
        return 'budget rated tracks invalid (absent when the plan has none, never an empty list)'
      for (const track of bud.rated) {
        if (!BUDGET_ROUTES.includes(track.route))
          return `budget rated track invalid (route must be one of ${BUDGET_ROUTES.join(', ')})`
        if (track.amountByK.length < params.maxHorizonYears || track.factorByT.length < params.maxHorizonYears)
          return 'budget rated track invalid (its amounts and factors must cover every sim year of the horizon)'
        if (!track.amountByK.every(finiteNonNeg) || !track.factorByT.every(finiteNonNeg))
          return 'budget rated track invalid (every amount and factor must be finite and ≥ 0)'
      }
    }
    // THE CONTAINMENT GATE (council 2026-07-02, build-gate a — FAIL-LOUD, replacing the HSA
    // cap's silent fundingNeed clamp as the defense): the FLOOR track's essentials spend must
    // dominate the overlay's oopMedical[t] in EVERY year — the qualified-medical dollars the
    // HSA cap is sized off must live INSIDE the floor's spending, or the HSA pays for medical
    // the budget never funded (the portfolio is relieved of spending it should bear → survival
    // overstated → the floor date crowned too early: the cardinal optimistic sin). The
    // compile's OOP injection makes this true by construction when both sides read the same
    // intake scalar (float-safe: fl(a+b) ≥ max(a,b) for non-negative doubles); this gate is
    // the belt to those braces. Worst-case essentials = sticky + min(1, ratio)·scalableEss
    // (sticky never scales; ratio > 1 makes the both-alive year the minimum).
    const oopStream = params.overlay?.oopMedical
    if (oopStream !== undefined) {
      let anchor = 0
      for (const pp of params.people) {
        anchor = Math.max(anchor, stopYearOf(pp))
      }
      const rMin = Math.min(1, params.survivorSpendingRatio)
      for (let t = 0; t < params.maxHorizonYears; t++) {
        const oop = oopStream[t] ?? 0
        if (oop <= 0) continue
        const k = Math.max(0, t - budgetYearZero(params, anchor))
        const essentialsMin = (bud.sticky[k] ?? 0) + rMin * (bud.scalableEssentials[k] ?? 0) + (params.medicalGrowthReal?.[t] ?? 0)
        // A cent of slack: the two sides add the same growth to the same figure in a different order.
        if (essentialsMin < oop - 0.01)
          return `budget floor-track essentials at sim-year ${t} is below the out-of-pocket medical the HSA cap is sized off — the floor cannot budget below qualified medical (the containment premise)`
      }
    }
    // THE RECONCILIATION BACKSTOP (U9a review fold, 2026-07-02): whenever a budget rides,
    // `annualSpendingReal` MUST equal the compiled year-0 full-track total (sticky +
    // scalableEssentials + discretionary at k=0). The store's `budgetDraftPatch` maintains
    // the invariant atomically, but the engine cannot see WHO wrote the scalar — a second,
    // budget-blind writer (the spend question, a tampered vault) would desync them and the
    // headline's dollar grammar (`buildDollar` reads the scalar) would render an OPTIMISTIC
    // spend the budget never funds: the cardinal direction, invisible to every other gate.
    // Fail loud to the calm indeterminate instead (the buckets-sum-to-portfolio precedent).
    // Relative tolerance absorbs float summation-order dust between the compile's slot adds
    // and the reconciliation helper's running total. A rated line (gap 4's KTD6) counts at its
    // TYPED amount, `amountByK[0]`, exactly as `budgetYearZeroFullTotal` counts it: the scalar is
    // the year-0 total of what the household typed, never a factor read.
    let yearZeroFull = (bud.sticky[0] ?? 0) + (bud.scalableEssentials[0] ?? 0) + (bud.discretionary[0] ?? 0)
    if (bud.rated !== undefined) for (const track of bud.rated) yearZeroFull += track.amountByK[0] ?? 0
    if (
      Math.abs(yearZeroFull - params.annualSpendingReal) >
      1e-6 * Math.max(1, Math.abs(params.annualSpendingReal))
    ) {
      return 'budget does not reconcile: annualSpendingReal must equal the budget’s year-0 full-track total (the reconciliation invariant)'
    }
  }
  // Gap 4's U6 — the loans' series by sim year (KTD8). PRESENCE-KEYED: intake writes no key for a plan with none. Read
  // year by year over the horizon, NaN first (insights 008/010), so a hole or a short series is refused, never read as
  // 0: a missing year would drop that year's payment, the rosy side.
  const loanSeries = params.loanPaymentsReal
  if (loanSeries !== undefined) {
    if (!Array.isArray(loanSeries)) return 'loanPaymentsReal invalid (absent when the plan has no loans, else one entry per sim year)'
    for (let t = 0; t < params.maxHorizonYears; t++) {
      if (!finiteNonNeg(loanSeries[t] as number))
        return `loanPaymentsReal[${t}] invalid (the series must cover every sim year of the horizon, each entry a finite dollar ≥ 0)`
    }
  }
  // The payoffs inside it: a part of the loans' own year, never above it (Guardrails would start from a share too low), and
  // only beside Guardrails, so a strip that forgets the key is refused and never changes a solve's fingerprint.
  const payoffs: unknown = params.loanPayoffsReal
  if (payoffs !== undefined) {
    if (!Array.isArray(payoffs) || loanSeries === undefined) return 'loanPayoffsReal invalid (one entry per sim year, beside loanPaymentsReal)'
    if (params.spendingRule?.style !== 'guardrails') return 'loanPayoffsReal invalid (only Guardrails reads it: absent beside any other plan)'
    for (let t = 0; t < params.maxHorizonYears; t++) {
      if (!finiteNonNeg(payoffs[t] as number) || (payoffs[t] as number) > loanSeries[t]!)
        return `loanPayoffsReal[${t}] invalid (a finite dollar ≥ 0, never above that year's loan payments)`
    }
  }
  // The loans paid off early: each payoff a part of its year's loan payments, its usual payments a full series.
  const paidEarly: unknown = params.loansPaidEarly
  if (paidEarly !== undefined) {
    if (!Array.isArray(paidEarly) || paidEarly.length === 0 || loanSeries === undefined) return 'loansPaidEarly invalid (absent, or one entry per early payoff, beside loanPaymentsReal)'
    for (const p of paidEarly as readonly EarlyPayoff[]) {
      if (!Number.isInteger(p.at) || p.at < 0 || p.at >= params.maxHorizonYears) return 'loansPaidEarly invalid (a payoff falls in a sim year of the run)'
      if (!finiteNonNeg(p.chargedReal) || toCents(p.chargedReal - loanSeries[p.at]!) > 0) return `loansPaidEarly invalid (the payoff in year ${p.at} is above that year's loan payments)`
      for (let t = 0; t < params.maxHorizonYears; t++) if (![p.usualReal, p.owedReal, p.creditReal].every((xs) => finiteNonNeg(xs?.[t] as number))) return `loansPaidEarly invalid (year ${t}: every series needs a finite dollar ≥ 0 in every sim year)`
    }
  }
  // Out-of-pocket medical's growth, the loans' rule: absent, or a finite dollar ≥ 0 for every sim year (a hole would drop
  // that year's growth, the rosy side).
  const medicalGrowth = params.medicalGrowthReal
  if (medicalGrowth !== undefined) {
    if (!Array.isArray(medicalGrowth)) return 'medicalGrowthReal invalid (absent with no out-of-pocket medical, else one entry per sim year)'
    for (let t = 0; t < params.maxHorizonYears; t++) {
      if (!finiteNonNeg(medicalGrowth[t] as number)) return `medicalGrowthReal[${t}] invalid (every sim year needs a finite dollar ≥ 0)`
    }
  }
  // Long-term care: absent, or one entry per person (null where a person has none, never all null: one OFF shape), each
  // with whole years in range and a finite dollar ≥ 0 for every sim year (a hole would drop a care year, the rosy side).
  const care: unknown = params.longTermCare
  if (care !== undefined) {
    if (!Array.isArray(care) || care.length !== params.people.length)
      return 'longTermCare invalid (absent when no one has a care cost, else one entry per person)'
    if (care.every((c) => c === null)) return 'longTermCare invalid (no person has a care cost: the key must be absent)'
    for (let i = 0; i < care.length; i++) {
      const c = care[i] as CareCostForPerson | null
      if (c === null) continue
      if (typeof c !== 'object' || !Number.isInteger(c.years) || c.years < CARE_YEARS_MIN || c.years > CARE_YEARS_MAX)
        return `longTermCare[${i}].years invalid (a whole number of years, ${CARE_YEARS_MIN} to ${CARE_YEARS_MAX})`
      if (!Array.isArray(c.costByYearReal)) return `longTermCare[${i}].costByYearReal invalid (one entry per sim year)`
      for (let t = 0; t < params.maxHorizonYears; t++) {
        if (!finiteNonNeg(c.costByYearReal[t] as number))
          return `longTermCare[${i}].costByYearReal[${t}] invalid (every sim year needs a finite dollar ≥ 0)`
      }
    }
  }
  // The purchases: absent, or a finite dollar ≥ 0 for every sim year (a hole would drop a purchase, the rosy side).
  const purchases: unknown = params.purchasesReal
  if (purchases !== undefined) {
    if (!Array.isArray(purchases)) return 'purchasesReal invalid (one entry per sim year)'
    for (let t = 0; t < params.maxHorizonYears; t++) {
      if (!finiteNonNeg(purchases[t] as number)) return `purchasesReal[${t}] invalid (every sim year needs a finite dollar ≥ 0)`
    }
  }
  const oneOffs: unknown = params.oneOffPurchasesReal
  if (oneOffs !== undefined) {
    if (!Array.isArray(oneOffs) || purchases === undefined) return 'oneOffPurchasesReal invalid (one entry per sim year, beside purchasesReal)'
    for (let t = 0; t < params.maxHorizonYears; t++) {
      if (!finiteNonNeg(oneOffs[t] as number) || (oneOffs[t] as number) > (params.purchasesReal![t] as number)) {
        return `oneOffPurchasesReal[${t}] invalid (a finite dollar ≥ 0, never above that year's purchases)`
      }
    }
  }
  const careHomeRefused = careHomeRefusal(params, finiteNonNeg)
  if (careHomeRefused !== null) return careHomeRefused
  const lifeRefused = lifeInsuranceRefusal(params, finiteNonNeg)
  if (lifeRefused !== null) return lifeRefused
  const lateSpouseRefused = lateSpouseRefusal(params, finiteNonNeg)
  if (lateSpouseRefused !== null) return lateSpouseRefused
  const laterYearsPlant: unknown = params._ledgerAfterRunOutPlant
  if (laterYearsPlant !== undefined && laterYearsPlant !== 'throw' && laterYearsPlant !== 'other-year') {
    return '_ledgerAfterRunOutPlant invalid (test-only: throw or other-year)'
  }
  const ruleRefusal = spendingRuleRefusal(params)
  if (ruleRefusal !== null) return ruleRefusal
  return null
}

/**
 * Map gap 9's spending rule (the reacting-spending plan's R28): refused here ONLY where the engine cannot compute it,
 * or computes a rule that silently does something other than the rule (the three quiet breaks below), each by name,
 * finiteness first (insight 010: a NaN setting would pass every rail test in silence). What a household
 * may choose (each setting's range, a hold figure above the spending) is refused where it chooses, never here: a
 * what-if may lower the spending under a saved hold figure, and that run must still read (KTD3 clamps it).
 *  - a style outside the two, or a setting that is not a finite number (the skip box not true or false);
 *  - a negative share, size or typed starting rate;
 *  - three Guardrails settings that compute but break the rule quietly (the plan's *Minor faults*, the b9-83 review
 *    and U2's review (g)): a trigger share of 0 (`x` of 0.9999999999999998 on a steady market raises), a cut size
 *    above 1 (a negative multiplier for a year) and a typed starting rate of 0 (the test's scale is 0, so `x` is not a
 *    number and every year reads no rails). The codec and the drawer refuse each first (KTD12's ranges); this is the
 *    engine's own line for a run built by any other road;
 *  - the skip with a market inflation figure at or below −100% (its trigger, `1 ÷ (1 + i) − 1`, divides by it), or
 *    on a run with no overlay (its size is the price index's rate for the year's calendar year, and only the overlay
 *    carries the plan's build year);
 *  - a plan with no budget and no hold figure (nothing says what a cut may take: `cashTermsForYear` would throw);
 *  - a hold figure or held medical that is not a finite dollar ≥ 0, or a fall today that is not one above 0;
 *  - the test-only plant (`_spendingRulePlant`) in any other shape.
 */
function spendingRuleRefusal(params: SimulationParams): string | null {
  const plant: unknown = params._spendingRulePlant
  if (plant !== undefined) {
    const pl = plant as { readonly pathIndex?: unknown; readonly fault?: unknown }
    if (plant === null || typeof plant !== 'object' || !Number.isInteger(pl.pathIndex) || (pl.pathIndex as number) < 0 || (pl.fault !== 'throw' && pl.fault !== 'non-finite'))
      return '_spendingRulePlant invalid (test-only: a whole future index and a fault of throw or non-finite)'
  }
  const rule: unknown = params.spendingRule
  if (rule === undefined) return null
  if (rule === null || typeof rule !== 'object') return 'spendingRule must be an object'
  const r = rule as Record<string, unknown>
  const finite = (key: string): boolean => typeof r[key] === 'number' && Number.isFinite(r[key])
  const shares: readonly string[] =
    r.style === 'guardrails'
      ? ['cutTriggerShare', 'raiseTriggerShare', 'cutSize', 'raiseSize']
      : r.style === 'floor-and-ceiling'
        ? ['lowerShare', 'upperShare']
        : []
  if (shares.length === 0) return 'spendingRule style unsupported (guardrails or floor-and-ceiling)'
  const numbers = r.style === 'guardrails' ? ['cutBeforeAge', 'raiseBeforeAge', ...shares] : shares
  for (const key of numbers) if (!finite(key)) return `spendingRule ${key} must be a finite number`
  for (const key of shares) if ((r[key] as number) < 0) return `spendingRule ${key} must not be negative`
  if (r.style === 'guardrails') {
    for (const key of ['cutTriggerShare', 'raiseTriggerShare'])
      if (r[key] === 0) return `spendingRule ${key} must be above 0 (a trigger of 0 fires on float noise in a steady year)`
    if ((r.cutSize as number) > 1) return 'spendingRule cutSize must be at most 1 (a cut above the whole of living spending makes the multiplier negative)'
    if (r.skipInflationAfterLoss !== true && r.skipInflationAfterLoss !== false) return 'spendingRule skipInflationAfterLoss must be true or false'
    if (r.startingRate !== 'calculated') {
      if (!finite('startingRate')) return 'spendingRule startingRate must be "calculated" or a finite number'
      if ((r.startingRate as number) < 0) return 'spendingRule startingRate must not be negative'
      if (r.startingRate === 0) return 'spendingRule startingRate must be above 0 when typed (a typed 0 makes the test’s scale 0, so no year has rails and the rule never fires)'
    }
    if (r.skipInflationAfterLoss === true) {
      const inflation = params.market.inflation.mean
      if (!Number.isFinite(inflation) || inflation <= -1) return 'spendingRule skip needs a finite market inflation figure above −100%'
      if (params.overlay === undefined) return 'spendingRule skip needs the tax overlay (its size is the price index’s rate for the year, which reads the plan’s build year)'
    }
  }
  const dollar = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= ENGINE_MAX_DOLLAR
  if (r.holdFigureReal !== undefined && !dollar(r.holdFigureReal)) return 'spendingRule holdFigureReal must be a finite dollar ≥ 0'
  if (r.heldMedicalReal !== undefined && !dollar(r.heldMedicalReal)) return 'spendingRule heldMedicalReal must be a finite dollar ≥ 0'
  if (r.lostTodayReal !== undefined && !(dollar(r.lostTodayReal) && (r.lostTodayReal as number) > 0)) return 'spendingRule lostTodayReal must be a finite dollar above 0 (absent where nothing fell)'
  if (params.budget === undefined && r.holdFigureReal === undefined)
    return 'spendingRule on a plan with no budget needs its hold figure (holdFigureReal): without it nothing says what a cut may take'
  return null
}

// =========================================================================
// The U6/U7 band fan (a presence-keyed PRESENTATION accounting surface). A pure post-loop
// reduction of the per-year living-cohort balances `simulate` observes through the
// decumulation sink — see {@link BandFan}. It reads state already computed; it never
// perturbs the distribution (the reduce-to-spine band-fan byte-identity guard).
// =========================================================================

/** Percentile of an ASCENDING-sorted, non-empty array — the R-7 / Excel PERCENTILE.INC method
 *  (linear interpolation between the two closest ranks), the standard quantile a reader expects.
 *  `n === 1` returns the lone value (a single surviving household IS its own every-percentile —
 *  the honest reading of a one-couple late-year cohort). */
export function bandPercentile(sortedAsc: readonly number[], p: number): number {
  const n = sortedAsc.length
  if (n === 1) return sortedAsc[0]!
  const h = (n - 1) * p
  const lo = Math.floor(h)
  const hi = Math.ceil(h)
  return sortedAsc[lo]! + (h - lo) * (sortedAsc[hi]! - sortedAsc[lo]!)
}

/** The year-major healthcare collectors (P3·U11) — the {@link buildHealthReadout} input. */
interface HealthAgg {
  readonly acaNetPremium: number[][]
  readonly medicareBase: number[][]
  readonly irmaaSurcharge: number[][]
  readonly medicareExtras: number[][]
  readonly medicareEnrolled: number[][]
  readonly acaMagi: number[][]
  readonly irmaaMagi: number[][]
  readonly ssBenefit: number[][]
  readonly investmentIncome: number[][]
  readonly agi: number[][]
  readonly taxFreeInterest: number[][]
  /** The year's deductible costs, one entry a funded future; absent for a run that enters nothing to itemize. */
  readonly itemized?: ItemizedYear[][]
  readonly taxPaid: number[][]
  readonly conversion: number[][]
  readonly overCliff: number[]
  readonly acaPriced: number[]
  readonly cohort: number[]
  /** The run-level copay counts (one cell each, so the readonly record holds them): `priced`, the paths with any funded
   *  year priced on the marketplace; `within`, those with such a year within reach of help with copays and deductibles. */
  readonly copayHelp: { priced: number; within: number }
  /** Each person's collectors, in the run's people order; absent, the readout carries no person's figures. */
  readonly byPerson?: readonly HealthPersonAgg[]
  /** The run's years in which someone's Medicare starts partway through, and each future's months of it over the living in
   *  those years; absent where the run has none. */
  readonly partYears?: readonly (PartYear | undefined)[]
  readonly medicareMonths?: number[][]
}

/** One person's premiums as the futures come in: a year's figures come only from futures where they are alive and the year
 *  was funded, so a year after a death adds nothing (never a $0). */
export interface HealthPersonAgg {
  readonly currentAge: number
  /** One sum per future, over that person's paid years. */
  readonly lifetime: number[]
  readonly premium: number[][]
  readonly living: number[]
  readonly marketplace: number[]
  readonly other: number[]
  readonly medicare: number[]
  /** Per band: one sum per future with a paid year in it, and how many of those had any premium priced. */
  readonly bands: Readonly<Record<HealthAgeBand, { readonly sums: number[]; covered: number }>>
}

/** Empty collectors for one person of this age. */
export function healthPersonAgg(currentAge: number, years: number): HealthPersonAgg {
  const count = (): number[] => new Array<number>(years).fill(0)
  return {
    currentAge,
    lifetime: [],
    premium: Array.from({ length: years }, (): number[] => []),
    living: count(),
    marketplace: count(),
    other: count(),
    medicare: count(),
    bands: { 'before-65': { sums: [], covered: 0 }, '65-79': { sums: [], covered: 0 }, '80-on': { sums: [], covered: 0 } },
  }
}

/** Adds one future to one person's collectors: `paid` holds the future's funded years in order, `livingYears` how many years
 *  they live inside the run (a future can outlive its money). */
export function foldHealthPerson(agg: HealthPersonAgg, person: number, paid: NonNullable<HealthYearSink['people']>, livingYears: number): void {
  for (let t = 0; t < livingYears; t++) agg.living[t]!++
  let lifetime = 0
  const bands = new Map<HealthAgeBand, { sum: number; covered: boolean }>()
  for (let t = 0; t < paid.length; t++) {
    if (paid[t]!.alive[person] !== true) continue
    const part = paid[t]!.premiums[person]!
    const premium = personPremiumTotal(part)
    lifetime += premium
    agg.premium[t]!.push(premium)
    // The year they turn 65 with their month in counts in both.
    const { cover } = part
    if (cover === 'marketplace' || cover === 'marketplace-then-medicare') agg.marketplace[t]!++
    if (cover === 'other' || cover === 'other-then-medicare') agg.other[t]!++
    if (cover === 'medicare' || endsOnMedicare(cover)) agg.medicare[t]!++
    for (const { id, dollars } of premiumsByAgeBand(agg.currentAge + t, part)) {
      const band = bands.get(id) ?? { sum: 0, covered: false }
      bands.set(id, { sum: band.sum + dollars, covered: band.covered || cover !== 'none' })
    }
  }
  agg.lifetime.push(lifetime)
  for (const [id, band] of bands) {
    agg.bands[id].sums.push(band.sum)
    if (band.covered) agg.bands[id].covered++
  }
}

/** One person's collectors reduced to their readout, over the readout's `years` years. */
function buildHealthPerson(agg: HealthPersonAgg, years: number, paths: number, median: (values: readonly number[]) => number): HealthPersonReadout {
  const share = (n: number): number => (paths > 0 ? n / paths : 0)
  return {
    lifetimeP50: median(agg.lifetime),
    years: Array.from({ length: years }, (_, t) => ({
      yearsFromNow: t + 1,
      premiumP50: median(agg.premium[t] ?? []),
      livingFraction: share(agg.living[t] ?? 0),
      payingFraction: share(agg.premium[t]?.length ?? 0),
      marketplaceFraction: share(agg.marketplace[t] ?? 0),
      ...((agg.other[t] ?? 0) > 0 ? { otherFraction: share(agg.other[t]!) } : {}),
      medicareFraction: share(agg.medicare[t] ?? 0),
    })),
    bands: HEALTH_AGE_BANDS.filter((id) => agg.bands[id].sums.length > 0).map((id) => ({
      band: id,
      premiumP50: median(agg.bands[id].sums),
      reachedFraction: share(agg.bands[id].sums.length),
      coveredFraction: share(agg.bands[id].covered),
    })),
  }
}

/** The readout's PRESENT-only investment-income field (the surtax build's U4, KTD9): absent ⇔ the year's median is $0,
 *  so a run with no investment income emits the readout it always emitted. */
const presentInvestmentIncome = (p50: number): { readonly investmentIncomeP50?: number } =>
  p50 > 0 ? { investmentIncomeP50: p50 } : {}

/** The readout's PRESENT-only AGI and tax-free medians (the yearly yield build's U4, KTD13): present ⇔ some path carried
 *  tax-free interest in the year. Without it the Medicare income IS the AGI on every path, so `irmaaMagiP50` already is the
 *  AGI median and the readout keeps the shape it always had. Never `irmaaMagiP50` less a tax-free median: medians do not
 *  subtract (insight 132). */
const presentTaxFree = (
  agi: readonly number[],
  taxFree: readonly number[],
  median: (values: readonly number[]) => number,
): { readonly agiP50?: number; readonly taxFreeInterestP50?: number } =>
  taxFree.some((x) => x > 0) ? { agiP50: median(agi), taxFreeInterestP50: median(taxFree) } : {}

/** Each part of a year's deductible costs, its own median. */
const itemizedMedians = (years: readonly ItemizedYear[], median: (values: readonly number[]) => number): ItemizedYear => ({
  propertyTax: median(years.map((y) => y.propertyTax)),
  stateTax: median(years.map((y) => y.stateTax)),
  homeInterest: median(years.map((y) => y.homeInterest)),
  giving: median(years.map((y) => y.giving)),
  medical: median(years.map((y) => y.medical)),
})

/** Reduce the year-major healthcare observations into the {@link HealthReadout} series
 *  (P3·U11) — the {@link buildBandFan} discipline verbatim: medians among the year's funded
 *  living paths, ending at the first empty-cohort year (an empty year is never emitted), the
 *  over-cliff signal a FRACTION of the year's ACA-priced paths (a mean would smear the
 *  discontinuity — insight 062). No yearsFromNow-0 anchor: today has no flow to observe. */
export function buildHealthReadout(agg: HealthAgg, paths: number): HealthReadout {
  const byYear: HealthReadoutYear[] = []
  const median = (values: readonly number[]): number =>
    values.length === 0 ? 0 : bandPercentile([...values].sort((a, b) => a - b), 0.5)
  for (let t = 0; t < agg.cohort.length; t++) {
    const count = agg.cohort[t] ?? 0
    if (count === 0) break // no household survives to year t+1 — the series ends here (honest)
    const priced = agg.acaPriced[t] ?? 0
    byYear.push({
      yearsFromNow: t + 1,
      acaNetPremiumP50: median(agg.acaNetPremium[t] ?? []),
      medicareBaseP50: median(agg.medicareBase[t] ?? []),
      irmaaSurchargeP50: median(agg.irmaaSurcharge[t] ?? []),
      // CONSUMED since 2026-09-13 by the health sheet's Medicare premium card: the extras
      // carve-out speaks this median per quoted year (healthSheetChrome.ts → the
      // `irmaaStepExtrasAdd*` / `irmaaStepExtrasNone*` / `medicareExtrasPointer*` lines) — spoken beside the base +
      // surcharge figure, never folded into it (provenance-mixed extras: a typical placeholder is
      // "not an actual bill"). The draft-side per-person disclosure (medicareExtrasDisclosureView)
      // stays the separate channel where this readout is absent (a working plan with no full-budget date).
      medicareExtrasP50: median(agg.medicareExtras[t] ?? []),
      // The enrolled COUNT the base line was billed on (living ∩ enrolled, onset-aware) — the
      // health sheet's enrollment frame reads this off the wire (council 2026-09-13), never a
      // UI-side age proxy.
      medicareEnrolledP50: median(agg.medicareEnrolled[t] ?? []),
      acaMagiP50: median(agg.acaMagi[t] ?? []),
      irmaaMagiP50: median(agg.irmaaMagi[t] ?? []),
      // The same converged component both MAGIs read — the health sheet's conversion tile prices
      // the benefit taxation a converted dollar triggers off it (medians do not subtract).
      ssBenefitP50: median(agg.ssBenefit[t] ?? []),
      // The surtax build's U4 (KTD9): the investment income the year's surtax was charged on, PRESENT only above $0 —
      // the conversion tile prices the surtax a converted dollar adds off it.
      ...presentInvestmentIncome(median(agg.investmentIncome[t] ?? [])),
      // The yearly yield build's KTD13: the AGI and tax-free medians, present only in a year tax-free interest rode.
      ...presentTaxFree(agg.agi[t] ?? [], agg.taxFreeInterest[t] ?? [], median),
      ...(agg.itemized !== undefined ? { itemizedP50: itemizedMedians(agg.itemized[t] ?? [], median) } : {}),
      // The year's income tax the portfolio funds: the conversion tile's block price reads it beside the net premium,
      // in this run and in one without that year's conversion (observe-only, like every field here).
      taxPaidP50: median(agg.taxPaid[t] ?? []),
      // The year's conversion as the overlay made it (clamped): the tile reads off this whether that year carries one.
      conversionP50: median(agg.conversion[t] ?? []),
      overCliffFraction: priced > 0 ? (agg.overCliff[t] ?? 0) / priced : 0,
      acaPricedFraction: paths > 0 ? priced / paths : 0,
      cohortFraction: paths > 0 ? count / paths : 0,
      ...(agg.partYears?.[t] !== undefined ? { partYear: true as const, medicareMonthsP50: median(agg.medicareMonths?.[t] ?? []) } : {}),
    })
  }
  // PRESENT-only (the surtax build's KTD9 precedent): a run with no year priced on the marketplace in any future emits
  // the readout it always emitted.
  const { priced, within } = agg.copayHelp
  return {
    byYear,
    ...(priced > 0 && paths > 0 ? { copayHelpFraction: within / paths } : {}),
    ...(agg.byPerson !== undefined ? { byPerson: agg.byPerson.map((person) => buildHealthPerson(person, byYear.length, paths, median)) } : {}),
  }
}

/** Reduce the year-major living-cohort balances into the {@link BandFan} the band renders.
 *  Index t of `valuesByYear` holds the END-of-sim-year-t portfolio value of every household
 *  that still EXISTS that year ($0 for an alive-but-broke path; a both-dead path is simply
 *  absent — the living-cohort + ruin-floor rule). The today anchor (yearsFromNow 0 = every path
 *  at `initialPortfolio`) is prepended. The fan STOPS at the first year no household survives —
 *  an empty cohort has no honest percentile, so an empty late year is never drawn. */
export function buildBandFan(
  valuesByYear: readonly number[][],
  cohortByYear: readonly number[],
  initialPortfolio: number,
  paths: number,
): BandFan {
  const byYear: BandFanYear[] = [
    {
      yearsFromNow: 0,
      p10: initialPortfolio,
      p25: initialPortfolio,
      p50: initialPortfolio,
      p75: initialPortfolio,
      p90: initialPortfolio,
      cohortFraction: 1,
    },
  ]
  for (let t = 0; t < valuesByYear.length; t++) {
    const count = cohortByYear[t] ?? 0
    if (count === 0) break // no household survives to year t+1 — the fan ends here (honest)
    const sorted = [...(valuesByYear[t] ?? [])].sort((a, b) => a - b)
    byYear.push({
      yearsFromNow: t + 1,
      p10: bandPercentile(sorted, 0.1),
      p25: bandPercentile(sorted, 0.25),
      p50: bandPercentile(sorted, 0.5),
      p75: bandPercentile(sorted, 0.75),
      p90: bandPercentile(sorted, 0.9),
      cohortFraction: count / paths,
    })
  }
  return { byYear }
}

/** True iff a path has an observed SURVIVOR PHASE (U7 e1): one spouse outlives the other WITHIN the
 *  window — the earliest death is strictly before the latest AND falls inside `maxHorizonYears`. The
 *  `firstDeath < maxHorizonYears` bound matches the engine's own simulated window exactly (a path runs
 *  to `min(lastDeath, maxHorizon)`, so a first death AT/after the window end is never widowed in-sim).
 *  A people-of-one household (and a both-die-same-year path) has none. PURE — observed from the
 *  sampled death offsets only. */
export function isSurvivorPhasePath(deathOffsets: readonly number[], maxHorizonYears: number): boolean {
  if (deathOffsets.length < 2) return false
  let firstDeath = deathOffsets[0]!
  let lastDeath = deathOffsets[0]!
  for (let i = 1; i < deathOffsets.length; i++) {
    const off = deathOffsets[i]!
    if (off < firstDeath) firstDeath = off
    if (off > lastDeath) lastDeath = off
  }
  return firstDeath < lastDeath && firstDeath < maxHorizonYears
}

/** Reduce per-path observations into the {@link SurvivorConditioned} surface (U7 e1) — PURE, the
 *  observed-not-perturbed reduction (the {@link buildBandFan} precedent). `deathOffsetsByPath` and
 *  `depletionYears` are paths-aligned. A path joins the DENOMINATOR iff it has a survivor phase
 *  ({@link isSurvivorPhasePath}); the NUMERATOR iff it ALSO never depleted — the survivor inherits the
 *  plan, so ANY depletion (even pre-first-death, while both were alive) is a survivor failure (the
 *  equal-weight definition). Returns null when no path had a survivor phase (presence-keyed — the
 *  surface is then absent, so a fixed-horizon / people-of-one run emits nothing: reduce-to-spine). */
export function buildSurvivorConditioned(
  deathOffsetsByPath: readonly (readonly number[])[],
  depletionYears: readonly DepletionYear[],
  maxHorizonYears: number,
): Pick<SurvivorConditioned, 'survivorPhasePaths' | 'survivorSurvivors' | 'survivalFraction'> | null {
  let survivorPhasePaths = 0
  let survivorSurvivors = 0
  for (let p = 0; p < deathOffsetsByPath.length; p++) {
    if (!isSurvivorPhasePath(deathOffsetsByPath[p]!, maxHorizonYears)) continue
    survivorPhasePaths++
    if ((depletionYears[p] ?? NEVER_DEPLETED) === NEVER_DEPLETED) survivorSurvivors++
  }
  if (survivorPhasePaths === 0) return null
  return {
    survivorPhasePaths,
    survivorSurvivors,
    survivalFraction: survivorSurvivors / survivorPhasePaths,
  }
}

/** The survivor income step-down magnitude (U7 e1b) — the MEDIAN drop in monthly non-portfolio
 *  household income at widowhood, real $/month, across the survivor-phase paths. PURE: it re-runs the
 *  draw-free {@link cashTermsForYear}, so it consumes no entropy and cannot perturb the spine
 *  (byte-identity to a survivor-off run holds — the helper is called only in the post-loop reduction).
 *
 *  Per survivor-phase path, the drop is a COUNTERFACTUAL: the household's non-portfolio income if BOTH
 *  were alive at the measurement year (every death offset pushed past it, so the all-alive cash branch
 *  runs) MINUS the income the survivor actually has there. The measurement year is the STEADY-STATE year
 *  `tStar` — the later of the first death `fd` and both spouses' SS-claim offsets (`claimYear`), held
 *  inside the survivor's living window `[fd, survivorDeath − 1]` and the horizon. The steady-state anchor
 *  is load-bearing for honesty: at the RAW first-death year a death that lands AFTER retirement but
 *  BEFORE claiming would read the all-alive leg with $0 SS (neither spouse claimed yet) while the
 *  survivor already draws a §202 widow(er) benefit at 60 — so the raw diff goes NEGATIVE (income
 *  "rising" at widowhood) and UNDERSTATES the true permanent cliff (the household really steps from two
 *  retirement benefits to one once both would have claimed). Anchoring at `tStar` lets both would-be
 *  benefits be in pay status before differencing, capturing exactly what the survivor permanently loses.
 *  Each per-path drop is then FLOORED at 0 — the anchor already yields ≥ 0 in every both-claimed case;
 *  the floor covers the residual edge where the survivor dies before the steady state is reached
 *  (`tStar` clamped pre-claim), so a transient §202-ahead-of-an-unclaimed-benefit year can never read as
 *  a negative step-down (the cardinal understating direction). Median (not mean) so a handful of
 *  early-widowhood outliers cannot drag the representative figure. Returns 0 only on the unreachable
 *  no-survivor-phase input (the caller computes it solely when a survivor surface exists).
 *
 *  THE PAY CHECK (KTD10): under W each leg's Social Security is the earnings test's PAID figure on THAT
 *  leg's own timeline — the path's deaths for the survivor leg, the pushed-past `bothAlive` timeline for
 *  the counterfactual — so each leg gets its own schedule, built here over the whole window
 *  (`earningsTestSchedule` is pure in the timeline, and a year's figure reads only that year and earlier
 *  ones, so the survivor leg pays what the hot loop paid on every year the path lives). Each leg then reads
 *  what IT is paid on its own timeline, so the drop moves by whatever each leg held back — on a path whose
 *  first death is the worker's, only the both-alive leg's. */
export function survivorIncomeStepDownMonthlyReal(
  deathOffsetsByPath: readonly (readonly number[])[],
  maxHorizonYears: number,
  params: SimulationParams,
  offsets: readonly PersonOffsets[],
  higherClaimOffset: number,
): number {
  return survivorIncomeStepMonthlyReal(deathOffsetsByPath, maxHorizonYears, params, offsets, higherClaimOffset).dropMonthlyReal
}

/**
 * The step-down with its two ends (B26 of the U11 cold read: the card gave the drop alone, with no before or after). The
 * drop is {@link survivorIncomeStepDownMonthlyReal}'s, the same median of the same per-path drops, to the bit. `before` is the
 * household's income with both alive at the median path's measurement year (the mean of the two middle paths' on an even
 * count, the paths ordered by their drop, ties in path order), and `after` is `before` less the median drop, so the two ends
 * print a step the drop agrees with. On an odd count of paths whose middle drop was not floored, `after` is that path's
 * survivor income exactly. Real $/month, pre-tax, as the drop is. All three 0 on the unreachable no-survivor-phase input.
 * An OBSERVATION: the pure cash function only, zero draws, so every other byte of the run stays as it was.
 */
export function survivorIncomeStepMonthlyReal(
  deathOffsetsByPath: readonly (readonly number[])[],
  maxHorizonYears: number,
  params: SimulationParams,
  offsets: readonly PersonOffsets[],
  higherClaimOffset: number,
): { readonly dropMonthlyReal: number; readonly beforeMonthlyReal: number; readonly afterMonthlyReal: number } {
  // `claimYear` = the later of the two SS-claim offsets — the first year BOTH would-be retirement
  // benefits are in pay status (negative for an already-claiming spouse; the per-path max(fd, …) below
  // floors it at fd, so an already-claiming household measures at the death itself).
  // With a birth month in, the claim year is short: the first year with all twelve checks is read in its place.
  const fullFrom = (o: PersonOffsets): number => (o.ownStart === undefined ? o.claim : firstFullYear(o.ownStart))
  let claimYear = offsets.length > 0 ? fullFrom(offsets[0]!) : 0
  for (let i = 1; i < offsets.length; i++) if (fullFrom(offsets[i]!) > claimYear) claimYear = fullFrom(offsets[i]!)
  const withEarningsTest = params.overlay?.accumulation?.workingYearCostReal !== undefined
  const steps: { readonly drop: number; readonly both: number }[] = []
  for (let p = 0; p < deathOffsetsByPath.length; p++) {
    const deaths = deathOffsetsByPath[p]!
    if (!isSurvivorPhasePath(deaths, maxHorizonYears)) continue
    let fd = deaths[0]!
    let survivorDeath = deaths[0]!
    for (let i = 1; i < deaths.length; i++) {
      if (deaths[i]! < fd) fd = deaths[i]!
      if (deaths[i]! > survivorDeath) survivorDeath = deaths[i]!
    }
    // The steady-state measurement year — as early as both-claimed, kept within the survivor's living
    // window and the horizon. survivorDeath > fd for a survivor phase, so tStar ≥ fd ≥ 0.
    const tStar = Math.min(maxHorizonYears - 1, survivorDeath - 1, Math.max(fd, claimYear))
    // "Both alive at tStar": every offset that died at/before tStar (the first-dier) pushed one year
    // past it; the survivor (death > tStar) is untouched.
    const bothAlive = deaths.map((d) => (d <= tStar ? tStar + 1 : d))
    const scheduleFor = (timeline: readonly number[]): EarningsTestSchedule | undefined =>
      withEarningsTest
        ? earningsTestSchedule(withLateSpouse(params, { people: params.people, offsets, deathOffsets: timeline, higherClaimOffset, horizonYears: maxHorizonYears, priceShift: priceShiftOfRun(params), startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(params) }))
        : undefined
    const incomeBothAlive = cashTermsForYear(tStar, params, offsets, bothAlive, higherClaimOffset, scheduleFor(bothAlive)).nonPortfolioIncomeReal
    const incomeSurvivor = cashTermsForYear(tStar, params, offsets, deaths, higherClaimOffset, scheduleFor(deaths)).nonPortfolioIncomeReal
    steps.push({ drop: Math.max(0, incomeBothAlive - incomeSurvivor), both: incomeBothAlive })
  }
  if (steps.length === 0) return { dropMonthlyReal: 0, beforeMonthlyReal: 0, afterMonthlyReal: 0 }
  // A stable sort (ES2019), so a tie in the drop keeps path order and the ends are a pure function of the run.
  steps.sort((a, b) => a.drop - b.drop)
  const mid = Math.floor(steps.length / 2)
  const odd = steps.length % 2 === 1
  const medianAnnual = odd ? steps[mid]!.drop : (steps[mid - 1]!.drop + steps[mid]!.drop) / 2
  const beforeAnnual = odd ? steps[mid]!.both : (steps[mid - 1]!.both + steps[mid]!.both) / 2
  return { dropMonthlyReal: medianAnnual / 12, beforeMonthlyReal: beforeAnnual / 12, afterMonthlyReal: (beforeAnnual - medianAnnual) / 12 }
}

/**
 * Run the Monte Carlo spine. Deterministic in (params, seed): a fixed seed reproduces
 * a byte-identical distribution on one JS engine.
 *
 * `options.bandFan` (opt-in) additionally emits the per-year living-cohort percentile fan
 * (`distribution.bandFan`) for the U6/U7 confidence band — a PARALLEL presentation surface
 * observed from per-year state already computed, byte-identical to a fan-off run on
 * `terminalValuesReal` / `survivalFraction` / `depletionYears` (the reduce-to-spine guard).
 * `options.survivorConditioned` (opt-in) likewise emits `distribution.survivorConditioned` — the
 * survivor-conditioned survival statistic (U7 e1), observed from the sampled deaths + the resolved
 * depletion, equally byte-identical to an opt-out run. The single headline run sets these; the
 * date-search's many candidates never do (perf + wire).
 *
 * P3·U9 — `params.budget` (PARAM-driven, not an option): when the compiled budget construct is
 * present the run evaluates BOTH tracks — full lifestyle and essentials-only floor — as two
 * decumulation+overlay passes per path on the SAME draws/deaths/returns (a tier is a different
 * SPEND on the same paths; zero draws consumed by either pass, so CRN holds), emitting
 * `distribution.floor` presence-keyed. UNLIKE the option surfaces above this is a genuine second
 * compute — the byte-identity guard is the degenerate-identity golden, not an opt-out diff.
 * `options.bandFanTrack` picks which pass feeds the fan ('full' default; 'floor' only for the
 * date route's floor-crowned band re-run).
 *
 * Map gap 9 — `params.spendingRule` (PARAM-driven, like the budget): when a spending rule rides, a
 * THIRD pass per path runs the rule on the same draws, deaths and tax inputs (the reacting-spending
 * plan's KTD6), after the entered and essentials passes and their seams, with its own catch and
 * finite check, emitting `distribution.rule`. The entered pass records its watched dollars,
 * year-end credits and inherited exits for the rule's centre and never reads them; a failure voids only the rule's
 * reading (unread, with its reason), never the entered answer or the candidate.
 */
export function simulate(
  params: SimulationParams,
  seed: number,
  options?: {
    readonly bandFan?: boolean
    /** `'both-tracks'` (the date search): the same reading, and beside it the share on the essentials-only pass, where a
     *  budget runs one ({@link SurvivorConditioned.floorSurvivalFraction}). */
    readonly survivorConditioned?: boolean | 'both-tracks'
    /** P3·U9 — which track's balances feed the band fan. The date route's floor-crowned
     *  band re-run passes 'floor' so all three DateBand fields (fan, state, offset) ride
     *  ONE track; everything else — incl. the spine headline run — reads the FULL track
     *  (the user's intended spending). 'floor' without a budget construct reads as 'full'
     *  (there is no second pass to observe). Default 'full'. */
    readonly bandFanTrack?: 'full' | 'floor'
    /** P3·U11 — emit the per-year healthcare readout series ({@link HealthReadout}): the
     *  net-ACA-premium / Medicare base-vs-IRMAA / MAGI-anchor medians + the per-year
     *  over-cliff fraction, observed from the FULL track's overlay pass. Emitted iff the
     *  overlay priced healthcare (`healthcareEnabled`) — absence is the honest shape for a
     *  household outside the engine's priced healthcare domain (the categorical-door
     *  contract). Observe-only: byte-identical to an opt-out run on every joint field. */
    readonly healthReadout?: boolean
    /** VALIDATION-HARNESS-ONLY (the `_epsilonRequired` test-seam idiom; U16 §S0.2). Substitute
     *  the CRN draw matrices — the near-tie inversion stress gate feeds block-bootstrap
     *  market sequences through the WHOLE shipped machinery (transform, decumulation, overlay,
     *  scoring) so only the DRAW SOURCE varies (the 095 shipped-path law). Passing
     *  `buildDraws(seed, …)` itself is proven byte-identical to omitting the option. NEVER set
     *  from product code — a shape test pins the only non-test consumers; dimensions are
     *  fail-loud-guarded (a mismatched matrix would read as silent NaN paths). */
    readonly _injectedDraws?: Draws
    /** The year-by-year table's run (workbench plan U2, KTD1): one future whose market scores and
     *  lifespan scores the caller names ({@link NamedFuture}; {@link steadyFuture} builds the steady
     *  one), run as the single path of a `paths === 1` run through the whole shipped machinery.
     *  Gated by {@link validateNamedFuture} (a bad one is the calm indeterminate with its reason) and
     *  exclusive with `_injectedDraws`. ABSENT ⇒ every run is byte-identical to the run without it. */
    readonly namedFuture?: NamedFuture
    /** The year-by-year table's ledger rows (workbench plan U3): `distribution.ledgerRows`, one
     *  {@link LedgerYearRow} per funded year of the full-spending pass, recorded by the tax overlay's
     *  own year loop. Rides only a `namedFuture` run that carries the tax overlay (refused by name
     *  otherwise, the calm indeterminate). Where the recorded pass runs out, the years from there on ride beside the rows
     *  (`distribution.ledgerAfterRunOut`). A pure observation: every other field is byte-identical. */
    readonly ledgerRows?: boolean
    /** Which pass the ledger rows record (workbench plan KTD9): the full-spending pass (default) or
     *  the essentials-floor pass. 'floor' needs the budget construct, and is refused by name without
     *  one: a table that says it shows essentials-only spending must be the floor pass.
     *  'rule' (map gap 9, the reacting-spending plan's KTD8): the spending rule's own pass, its rows carrying what the
     *  rule did (`LedgerYearRow.ruleYear`) and their spending the rule's; it needs `spendingRule`, refused by name
     *  without one. A rule pass that cannot be read leaves the run with no rows (KTD6). */
    readonly ledgerTrack?: 'full' | 'floor' | 'rule'
    /** PROBE-ONLY (the pay check's observation hook, KTD7 / KTD20 — `taxOverlay`'s
     *  {@link WorkingYearProbe}): forwarded into the plan's own tax-aware passes of every path (both tracks of a
     *  budget run; never a spending rule's pass, nor a pass run again for the years after its run-out), so a test or a measurement script can watch each clamped year's floor preparation,
     *  the check's composed lines and draw, and the IRMAA-MAGI recorded. A pure observation — a run with
     *  it is byte-identical to one without. NEVER set from product code (a consumer pin holds the line). */
    readonly _workingYearProbe?: WorkingYearProbe
  },
): SimOutput {
  // The seed is part of the R19 surface (U4 persists it with a bit-identical
  // reproduction contract, matching dateSearch's reject): mulberry32(seed|0) would
  // silently coerce a NaN/fractional seed (NaN|0 === 0) and reproduce a DIFFERENT
  // plan than was saved — indeterminate, never a quiet coercion.
  if (!Number.isInteger(seed)) {
    return { indeterminate: true, reason: `seed must be a finite integer (got ${seed})` }
  }
  const invalid = validateParams(params)
  if (invalid !== null) return { indeterminate: true, reason: invalid }

  const { paths, maxHorizonYears: maxHorizon, market } = params
  const people = params.people
  const injected = options?._injectedDraws
  if (injected !== undefined) {
    // Fail-loud dimension guard (harness seam, not R19 user input — a mismatched matrix would
    // silently read undefined→NaN into every path; refuse it as the caller bug it is).
    if (
      injected.stockZ.length !== paths ||
      injected.bondZ.length !== paths ||
      injected.longevityU.length !== paths ||
      injected.stockZ.some((r) => r.length !== maxHorizon) ||
      injected.bondZ.some((r) => r.length !== maxHorizon) ||
      injected.longevityU.some((r) => r.length !== people.length)
    ) {
      throw new Error(
        `[simulate] _injectedDraws dimensions mismatch the run (need paths=${paths}, horizon=${maxHorizon}, ` +
          `people=${people.length}) — the harness built its matrix against different dims (fail-loud, never NaN paths)`,
      )
    }
  }
  const named = options?.namedFuture
  if (named !== undefined) {
    if (injected !== undefined) return { indeterminate: true, reason: 'namedFuture and _injectedDraws cannot ride together' }
    const badFuture = validateNamedFuture(named, params)
    if (badFuture !== null) return { indeterminate: true, reason: badFuture }
  }
  const wantLedger = options?.ledgerRows === true
  if (wantLedger && named === undefined) return { indeterminate: true, reason: 'ledgerRows rides only a named-future run' }
  // The year-by-year table takes each year's opening before the required withdrawal is read, and a market drop lands
  // after it, so a drop year's row would not add up. Nothing asks both today (a stress asks only the many-futures
  // count); a named future with a drop (the register's "a crash in year one") lifts this when it builds the row's drop.
  if (wantLedger && params.stockShocks !== undefined) return { indeterminate: true, reason: 'ledgerRows does not yet carry a market drop' }
  if (wantLedger && params.overlay?.taxEnabled !== true) return { indeterminate: true, reason: 'ledgerRows needs the tax overlay' }
  const ledgerFloor = options?.ledgerTrack === 'floor'
  if (wantLedger && ledgerFloor && params.budget === undefined) {
    return { indeterminate: true, reason: "ledgerTrack 'floor' needs the budget construct" }
  }
  // Map gap 9 (KTD8): the rule's track records the rule's own pass, so it needs a rule to run one.
  const ledgerRule = options?.ledgerTrack === 'rule'
  if (wantLedger && ledgerRule && params.spendingRule === undefined) {
    return { indeterminate: true, reason: "ledgerTrack 'rule' needs a spending rule (spendingRule)" }
  }
  // The loop records its rows into `ledgerLoopRows`; each joins its year's cash (`ledgerCash`, from the
  // call that set the year's net) into `ledgerRows` once the pass returns. One path, so one of each.
  const ledgerRows: LedgerYearRow[] | undefined = wantLedger ? [] : undefined
  const ledgerLoopRows: LedgerLoopRow[] | undefined = wantLedger ? [] : undefined
  const ledgerCash: LedgerYearCash[] = []
  // The years after the table's run-out (the after-run-out plan's Phase B, KTD6): written only where the last row of the
  // full or the essentials track ran out, read by nothing in the run.
  let ledgerAfterRunOut: LedgerAfterRunOut | undefined
  const fullLedger = ledgerFloor || ledgerRule ? undefined : ledgerLoopRows
  const floorLedger = ledgerFloor ? ledgerLoopRows : undefined
  const ruleLedger = ledgerRule ? ledgerLoopRows : undefined
  const draws =
    injected ??
    (named !== undefined
      ? { stockZ: [named.stockZ], bondZ: [named.bondZ], longevityU: [named.longevityU] }
      : buildDraws(seed, paths, maxHorizon, people.length))

  // The engine-stresses plan's KTD3: the stock drops a stress copy carries (absent on every plan's own run).
  const stockShocks = params.stockShocks
  // The mix that shifts: the household's stock share by year (absent on every plan with one mix for life).
  const stockWeightByYear = params.stockWeightByYear
  // KTD4: the years a stress copy adds to every drawn lifespan (absent on every plan's own run).
  const lifespanShift = params.lifespanShiftYears
  // KTD5: the multiple of every tax rate a stress copy carries (absent on every plan's own run).
  const taxRateFactor = params.taxRateFactor
  // KTD6: the points a stress copy's prices rise faster every year (absent on every plan's own run).
  const inflationShift = params.inflationShift
  // KTD3, part 2: a shock year's stock return is a NOMINAL 0 (the drop is the year's whole return in dollars, RightCapital's
  // engine being a dollar one), so in today's dollars the fallen stocks also lose that year's inflation: 1/(1 + i + s) − 1,
  // with i the market's own inflation figure (the frame higher inflation's returns use, KTD6.6) and s the run's price shift
  // (under Combined the inflation stress holds every nominal return and divides by the same 1 + i + s). A real 0 kept the
  // year's inflation and made a 20% drop about a seventh milder (the whole-file review: `retired`'s 76.45% → 74.55%).
  const shockYearRealStock = stockShocks !== undefined ? shockYearStockReturn(market.inflation.mean, inflationShift) : 0
  // Log-space moments + the Cholesky factor, computed once.
  const logStock = toLogMoments(market.stock.mean, market.stock.stdDev)
  const logBond = toLogMoments(market.bond.mean, market.bond.stdDev)
  const rho = market.stockBondCorrelation
  const sqrt1mRho2 = Math.sqrt(Math.max(0, 1 - rho * rho))

  const { offsets, higherClaimOffset } = personOffsetsFor(people)
  const longevityPeople: LongevityPerson[] = people.map((p) => ({ sex: p.sex, currentAge: p.currentAge }))

  // Tax-and-accounts overlay (U2 · M6a) setup, computed once (`overlayHouseholdFor`).
  const overlay = params.overlay
  // The pay check's key (KTD1): W present ⇒ every path builds its earnings-test schedule and the
  // overlay composes each clamped year's check. Absent ⇒ none of it runs (the pre-check run, bit for bit).
  const workingYearCost = overlay?.accumulation?.workingYearCostReal
  // Build 2's saved left over (KTD2): present ⇒ the overlay credits each eligible working year's left over;
  // absent ⇒ the key never reaches `taxInputs` and no credit code runs.
  const savedLeftOver = overlay?.accumulation?.workingYearLeftOverSavedReal
  // The 3.8% surtax build's KTD4: an income stream whose taxable part is investment income compiles an investment
  // vector; only then does the per-year investment feed reach `taxInputs` (presence-keyed, like the vectors).
  const carriesInvestmentIncome =
    overlay?.income?.incomeByPerson.some((leaf) => leaf.investmentFull !== undefined || leaf.investmentSurvivor !== undefined) === true
  const { people: overlayPeople, config: runConfig } = overlayHouseholdFor(params)
  const futureHealth = futureHealthReader(params, runConfig)

  const terminalValuesReal: number[] = new Array(paths)
  const depletionYears: DepletionYear[] = new Array(paths)
  let survivors = 0

  // P3·U9 — the floor-track tallies, allocated iff the budget construct is present. The
  // floor is a GENUINE second decumulation+overlay pass per path (the essentials-only
  // withdrawals on the SAME draws/deaths/returns — a tier is a different SPEND on the same
  // paths, never a re-simulation), so unlike bandFan/survivorConditioned it is param-driven,
  // not caller-opt-in, and the bandFan byte-identity-guard pattern proves nothing about it —
  // its correctness anchor is the degenerate-identity golden. It emits NO terminals: the
  // floor verdict needs survival + depletion depth only; the band/dollar read the full track.
  const floorDepletionYears: DepletionYear[] | undefined = params.budget ? new Array(paths) : undefined
  let floorSurvivors = 0

  // Map gap 9 (the reacting-spending plan's KTD6, KTD7): the spending rule's pass, a third pass per future on the SAME
  // draws, deaths and tax inputs, allocated iff the run carries `spendingRule` (presence-keyed: without it nothing
  // below is built and no rule code runs). Its reading is the only thing it can fail: the first failure in any future
  // voids the whole reading (`unread`), the pass stops for the remaining futures, and the entered answer stands.
  const ruleRun: RuleRun | undefined = params.spendingRule !== undefined ? ruleRunFor(params, params.spendingRule) : undefined
  const rulePlant = params._spendingRulePlant

  // U6/U7 band fan (opt-in): year-major living-cohort balance bins + per-year household-existence
  // count, allocated ONLY when requested (the single headline run). Index t = END of sim-year t
  // (yearsFromNow t+1); the today anchor is added at reduction. A run WITHOUT the option allocates
  // nothing, passes no sink, and is byte-identical (presence-keyed — the reduce-to-spine guard).
  const wantFan = options?.bandFan === true
  // P3·U9 — the fan's source track (see the options doc): 'floor' only when a budget rode
  // the run; the degenerate/no-budget fallback is the full pass, which IS the only pass.
  const fanTrack: 'full' | 'floor' = options?.bandFanTrack === 'floor' && params.budget ? 'floor' : 'full'
  const fanValuesByYear: number[][] | undefined = wantFan
    ? Array.from({ length: maxHorizon }, () => [])
    : undefined
  const fanCohortByYear: number[] | undefined = wantFan
    ? new Array<number>(maxHorizon).fill(0)
    : undefined

  // U7 e1 survivor-conditioned surface (opt-in): collect each path's sampled death offsets (paths-
  // aligned with depletionYears below), reduced after the loop. Nothing allocated / pushed when opted
  // out ⇒ byte-identical (presence-keyed). Observed-not-perturbed (the bandFan precedent).
  const wantSurvivor = options?.survivorConditioned === true || options?.survivorConditioned === 'both-tracks'
  const survivorDeathOffsets: number[][] | undefined = wantSurvivor ? [] : undefined

  // P3·U11 healthcare readout (opt-in): year-major healthcare observation bins, allocated only
  // when requested AND the overlay actually prices healthcare (`healthcareEnabled` — the honest
  // domain gate: a household the engine prices no healthcare for gets NO series, matching the
  // categorical door). FULL track only (the user's intended spending — the floor pass never
  // observes). Observed-not-perturbed (the bandFan precedent, byte-identity presence-keyed).
  const wantHealth = options?.healthReadout === true && params.overlay?.healthcareEnabled === true
  const healthAgg = wantHealth
    ? {
        acaNetPremium: Array.from({ length: maxHorizon }, (): number[] => []),
        medicareBase: Array.from({ length: maxHorizon }, (): number[] => []),
        irmaaSurcharge: Array.from({ length: maxHorizon }, (): number[] => []),
        medicareExtras: Array.from({ length: maxHorizon }, (): number[] => []),
        medicareEnrolled: Array.from({ length: maxHorizon }, (): number[] => []),
        acaMagi: Array.from({ length: maxHorizon }, (): number[] => []),
        irmaaMagi: Array.from({ length: maxHorizon }, (): number[] => []),
        ssBenefit: Array.from({ length: maxHorizon }, (): number[] => []),
        investmentIncome: Array.from({ length: maxHorizon }, (): number[] => []),
        agi: Array.from({ length: maxHorizon }, (): number[] => []),
        taxFreeInterest: Array.from({ length: maxHorizon }, (): number[] => []),
        ...(overlay?.itemized !== undefined ? { itemized: Array.from({ length: maxHorizon }, (): ItemizedYear[] => []) } : {}),
        taxPaid: Array.from({ length: maxHorizon }, (): number[] => []),
        conversion: Array.from({ length: maxHorizon }, (): number[] => []),
        overCliff: new Array<number>(maxHorizon).fill(0),
        acaPriced: new Array<number>(maxHorizon).fill(0),
        cohort: new Array<number>(maxHorizon).fill(0),
        copayHelp: { priced: 0, within: 0 },
        ...('household' in runConfig && runConfig.household.partYears !== undefined
          ? { partYears: runConfig.household.partYears, medicareMonths: runConfig.household.partYears.map((): number[] => []) }
          : {}),
        byPerson: params.people.map((person) => healthPersonAgg(person.currentAge, maxHorizon)),
      }
    : undefined

  // The per-path tax-aware solver surfaces (U3·M6 — the solver output contract), collected
  // iff the run carries the overlay (presence-keyed: a spine run has no tax data, and
  // zero-fill would contradict terminalValuesReal — absence is the honest shape). Each
  // overlay call already runs to THIS path's own horizon (min(sampled last death,
  // maxHorizonYears)), so the overlay's horizon-end buckets/basis ARE the sampled-death-year
  // snapshot the §1014/IRD objective needs — this is pure collection, no new overlay math.
  const taxAware = overlay
    ? {
        lifetimeTaxPaidReal: new Array<number>(paths),
        terminalTaxableReal: new Array<number>(paths),
        terminalPretaxReal: new Array<number>(paths),
        terminalRothReal: new Array<number>(paths),
        terminalHsaReal: new Array<number>(paths),
        terminalTaxableBasisReal: new Array<number>(paths),
        // P3·U11 — the lifetime healthcare Σ pair (already returned by every overlay call,
        // previously dropped here): the regime-toggle preview's median health-cost delta.
        lifetimeNetPremiumReal: new Array<number>(paths),
        lifetimeMedicareCostReal: new Array<number>(paths),
        // The Act 5 plan's U12: the inherited IRAs' horizon-end balance, only when the run carries them.
        ...(overlay.inheritedIras !== undefined ? { terminalInheritedReal: new Array<number>(paths) } : {}),
      }
    : undefined

  // Map gap 9 (b9-106): on a rule-track ledger run whose rule pass ran out, at or after the rule's start year, the plan as
  // entered's living spending as entered from the rule's run-out year to the end ({@link Distribution}'s
  // `enteredLivingFromRuleRunOut`), whether or not the entered pass lasts. Observe-only: written after the rule's pass,
  // read by nothing in the run.
  let enteredLivingFromRuleRunOut: { readonly fromT: number; readonly living: readonly number[] } | undefined
  // The year after a run-out (KTD8): on the same future, what the rule's own years from its run-out on paid for
  // living ({@link Distribution}'s `ruleLivingFromRunOut`), written beside the line above, in the same catch.
  let ruleLivingFromRunOut: { readonly fromT: number; readonly living: readonly number[] } | undefined
  // The key figure's council (2026-12-16): on a rule-track ledger run whose ENTERED pass ran out, at or after the rule's
  // start year, what the plan as entered paid for living in every year from that start year ({@link Distribution}'s
  // `enteredLivingPaid`), whatever the rule's pass did. Observe-only, in the same catch.
  let enteredLivingPaid: { readonly fromT: number; readonly living: readonly number[] } | undefined

  for (let p = 0; p < paths; p++) {
    // Death years per person on this path (sampled), then the per-path horizon.
    let deathOffsets: number[]
    let horizon: number
    if (params.longevityMode === 'fixed-horizon') {
      deathOffsets = people.map(() => maxHorizon) // nobody dies within the horizon
      horizon = maxHorizon
    } else {
      const uRow = draws.longevityU[p] ?? []
      const path = sampleCouplePath(longevityPeople, uRow)
      if (lifespanShift === undefined) {
        deathOffsets = [...path.deathYearOffsets]
        horizon = Math.min(path.lastDeathYear, maxHorizon)
      } else {
        // KTD4: each death N years later, capped at the life table's last age, once, before every reader of the offsets
        // (so the survivor is re-read from the shifted deaths); the horizon is the shifted last death.
        // The outer max: a death the table already put at or past its last age (a draw at the table's edge) never moves earlier.
        deathOffsets = path.deathYearOffsets.map((d, i) => Math.max(d, Math.min(d + lifespanShift, SURVIVAL_MAX_AGE - longevityPeople[i]!.currentAge)))
        horizon = Math.min(Math.max(...deathOffsets), maxHorizon)
      }
    }
    // Paths-aligned with depletionYears (pushed for EVERY path, BEFORE the horizon≤0 continue, so the
    // reduction can index both by p). The reference is safe to retain — deathOffsets is never mutated.
    if (survivorDeathOffsets) survivorDeathOffsets.push(deathOffsets)
    const { own, config: overlayConfig } = futureHealth(deathOffsets)
    if (horizon <= 0) {
      terminalValuesReal[p] = params.initialPortfolio
      depletionYears[p] = NEVER_DEPLETED
      survivors++
      if (floorDepletionYears) {
        // A zero-length horizon never ran either pass — the floor mirrors the full track.
        floorDepletionYears[p] = NEVER_DEPLETED
        floorSurvivors++
      }
      // No year ran, so no premium was paid: a $0 lifetime for each, as the household's own sums read below.
      healthAgg?.byPerson.forEach((person) => person.lifetime.push(0))
      // The rule's pass never ran either: the future lasts, the rule never started, and it joins no year (KTD7).
      if (ruleRun !== undefined && ruleRun.unread === undefined) foldRuleFutureUnrun(ruleRun.bins, p)
      if (taxAware && overlay) {
        // A zero-length horizon never ran the overlay: the path's "horizon-end" state IS the
        // initial state — no tax paid, the entered buckets/basis verbatim.
        taxAware.lifetimeTaxPaidReal[p] = 0
        taxAware.terminalTaxableReal[p] = overlay.buckets.taxable
        taxAware.terminalPretaxReal[p] = overlay.buckets.pretax
        taxAware.terminalRothReal[p] = overlay.buckets.roth
        taxAware.terminalHsaReal[p] = overlay.buckets.hsa ?? 0
        taxAware.terminalTaxableBasisReal[p] = overlay.initialTaxableBasis ?? 0
        taxAware.lifetimeNetPremiumReal[p] = 0
        taxAware.lifetimeMedicareCostReal[p] = 0
        if (taxAware.terminalInheritedReal && overlay.inheritedIras) {
          taxAware.terminalInheritedReal[p] = overlay.inheritedIras.reduce((acc, l) => acc + l.balance, 0)
        }
      }
      continue
    }

    // Real returns + net withdrawals for this path's horizon. When the overlay is on we also build
    // the per-year SS benefit (taxed as provisional income — distinct from `net`, which already has
    // SS subtracted) and the survivor-aware household regime (living = the people alive that year,
    // in people-order ⇒ living[0] is the pre-tax pool holder: people[0] while alive, else the
    // surviving spouse who inherited it). All three are pure functions of the death timeline (zero
    // draws), so CRN holds across the survivor MFJ→single transition.
    const sRow = draws.stockZ[p]
    const bRow = draws.bondZ[p]
    const realStock: number[] = []
    const realBond: number[] = []
    const withdrawals: number[] = []
    // P3·U9 — the floor track's per-year net-withdrawal vector, assembled beside the full
    // track's from the SAME cashTermsForYear call (the income terms are track-invariant).
    const withdrawalsFloor: number[] | undefined = floorDepletionYears ? [] : undefined
    // Each track's income above its spending in the years nobody works, kept only where some year has any.
    let aboveFull: number[] | undefined
    let aboveFloor: number[] | undefined
    const ssBenefits: number[] = []
    const householdYears: HouseholdYear[] = []
    const contributionYears: YearContribution[] = []
    const bridgeMask: boolean[] = []
    const itemizedPath =
      overlay?.itemized === undefined
        ? undefined
        : { entered: overlay.itemized, propertyTax: [] as number[], homeInterest: [] as number[], giving: [] as number[], care: [] as number[], nobodyWorks: [] as boolean[] }
    // The year the care card's box sells the main home on this path: property tax and the home's loans count through it, as
    // through a dated sale's year (`src/intake/taxDeductions.ts`).
    const homeSoldAt =
      itemizedPath !== undefined && params.careHome?.homeSale?.excludable === true
        ? careHomeStart(params.longTermCare ?? [], params.careHome.inCareHome, deathOffsets)
        : undefined
    // R40 — the two KTD-9 taxable feeds, assembled per-path beside `ssBenefits` (the income SELECT
    // is per-OWNER-death-gated, and deaths are per-path). `ongoingTaxableGrossUp` enters
    // `nonSSordinary` (seam 2 — grossed up + nets); `ongoingTaxableIrmaaOnly` feeds IRMAA-MAGI ONLY
    // (the clamped working-year taxable — no phantom gross-up withdrawal, KTD-9). Both empty unless
    // the income construct is present (presence-keyed spread below ⇒ byte-identical reduce-to-spine).
    const ongoingTaxableGrossUp: number[] = []
    const ongoingTaxableIrmaaOnly: number[] = []
    // The 3.8% surtax build's KTD4: the investment part of `ongoingTaxableGrossUp`, assembled beside it.
    const ongoingInvestmentGrossUp: number[] = []
    // The working-year tax floor (2026-10-20): each clamped year's outside income, a HOLE in every
    // unclamped year — assembled per-path (the clamp is death-aware) from the SAME cash call that sets
    // the year's net, and forwarded only when the accumulation construct rides with tax on.
    const workingYearOutsideIncome: WorkingYearOutsideIncome[] = []
    // The pay check (KTD6/KTD10): under W, this path's earnings-test schedule (on THIS path's deaths,
    // for every year it lives) makes each year's `ss` the paid figure, and each clamped year's check
    // terms ride beside the floor's outside income — a hole wherever the floor has one. W absent ⇒
    // no schedule, an empty stream that is never forwarded: the pre-check run bit for bit.
    const schedule =
      workingYearCost !== undefined
        ? earningsTestSchedule(withLateSpouse(params, { people, offsets, deathOffsets, higherClaimOffset, horizonYears: horizon, priceShift: priceShiftOfRun(params), startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(params) }))
        : undefined
    const workingYearCheck: WorkingYearCheckTerms[] = []
    // What each working year's taxable pay leaves out of the pay, by sim year; absent on a path where none does.
    let payLeftOut: number[] | undefined
    // Map gap 9 (KTD3): the rule's year terms, collected only on a future the rule's pass will run.
    const ruleTerms: (SpendingRuleYearTerms | undefined)[] | undefined = ruleRun !== undefined && ruleRun.unread === undefined ? [] : undefined
    // Each year's loans, income and spending, for the payoffs a pass that runs out can't make; only where a loan has one.
    const loanYears: LoanYear[] | undefined = params.loansPaidEarly !== undefined && (ruleTerms !== undefined || wantLedger) ? [] : undefined
    for (let t = 0; t < horizon; t++) {
      const zs = sRow?.[t]
      const zbRaw = bRow?.[t]
      if (zs === undefined || zbRaw === undefined) break
      const zb = rho * zs + sqrt1mRho2 * zbRaw
      // The engine-stresses plan's KTD3, part 2: a shock year's drop (taken at the year's opening by both loops) IS its
      // whole stock return in dollars, so the drawn one is replaced by a nominal 0 (`shockYearRealStock`). Its normal was
      // still drawn and read (`zs`, which also mixes into the bond's), so every future stays paired with the plan's (R14).
      // Absent ⇒ the literal expression.
      realStock.push(stockShocks !== undefined && stockDropAt(stockShocks, t) !== undefined ? shockYearRealStock : simpleReturnFromNormal(logStock, zs))
      realBond.push(withCash(params, t, simpleReturnFromNormal(logBond, zb)))
      const incomeOut: YearIncomeByPerson | undefined = wantLedger ? { pay: [], payTaxable: [], otherGross: [], otherTaxable: [] } : undefined
      const cash = cashTermsForYear(t, params, offsets, deathOffsets, higherClaimOffset, schedule, incomeOut)
      if (incomeOut) {
        ledgerCash[t] = {
          income: incomeOut,
          ss: cash.ss,
          nonPortfolio: cash.nonPortfolioIncomeReal,
          spendFull: cash.spendingReal,
          spendFloor: cash.essentialsSpendingReal,
          loan: cash.loanReal,
          care: cash.careReal,
          purchase: cash.purchaseReal,
          clamped: cash.workingYearOutside !== undefined,
        }
      }
      withdrawals.push(cash.net)
      if (withdrawalsFloor) withdrawalsFloor.push(cash.netFloor)
      if (cash.incomeAbove > 0) (aboveFull ??= new Array<number>(horizon).fill(0))[t] = cash.incomeAbove
      if (withdrawalsFloor && cash.incomeAboveFloor > 0) (aboveFloor ??= new Array<number>(horizon).fill(0))[t] = cash.incomeAboveFloor
      if (ruleTerms) ruleTerms.push(cash.spendingRuleTerms)
      if (loanYears) loanYears.push(loanYearOf(cash))
      if (overlay) {
        ssBenefits.push(cash.ss)
        // R40 — record this year's KTD-9 taxable split for the overlay (presence-keyed on
        // `overlay.income` below; pushed unconditionally here because `cashTermsForYear` returns 0/0
        // for both when income is absent, so an income-absent run carries all-zero arrays that the
        // presence-keyed spread never forwards — byte-identical reduce-to-spine).
        if (overlay.income) {
          ongoingTaxableGrossUp.push(cash.ongoingTaxableGrossUp)
          ongoingTaxableIrmaaOnly.push(cash.ongoingTaxableIrmaaOnly)
          if (carriesInvestmentIncome) ongoingInvestmentGrossUp.push(cash.ongoingInvestmentGrossUp)
        }
        if (cash.workingYearOutside !== undefined) workingYearOutsideIncome[t] = cash.workingYearOutside
        if (cash.workingYearCheck !== undefined) workingYearCheck[t] = cash.workingYearCheck
        if (cash.payLeftOut > 0) (payLeftOut ??= new Array<number>(horizon).fill(0))[t] = cash.payLeftOut
        const living: OverlayPerson[] = []
        for (let i = 0; i < overlayPeople.length; i++) {
          const op = overlayPeople[i]
          if (op !== undefined && t < (deathOffsets[i] ?? 0)) living.push(op)
        }
        householdYears.push({ living })
        // C3 §3b: the per-path bridge-year mask — the dead-earner predicate shape
        // (`t < retire_i && t < death_i && (earned_i > 0 || accumulation present)`), assembled here
        // because deaths are per-path. The construct-gated income-blind widening mirrors
        // validateParams' isBridgeYear EXACTLY (insight 020 — the guard keys to the hazard's
        // creator): under the accumulation construct the §7 clamp zeroes a zero-income worker's
        // draw-MAGI too, so their working years must also arm the overlay's fail-loud reads.
        // Zero-draw, CRN-safe; consumed only by the overlay's throw-or-nothing fail-loud arms
        // (the masked lagged read + the ACA price gate, both inside healthcare-gated blocks, and
        // the working-year floor's wiring cross-check), so supplying it can never perturb a value
        // (byte-identity by construction). Built whenever the construct is present too, not only
        // under healthcare (the working-year tax floor, 2026-10-20, KTD5): under the construct the
        // mask IS the §7 clamp, the cross-check's second witness. A carried-over loss reads it too: a job with no pay on record uses the whole limit.
        if (overlay.healthcareEnabled || overlay.accumulation || overlay.capitalLossCarryover !== undefined) {
          const accumulating = overlay.accumulation !== undefined
          bridgeMask.push(someoneWorksAt(t, offsets, deathOffsets, accumulating))
        }
        // What the household could itemize, the parts this path's deaths, jobs and care move. Once care stops the expenses, the
        // property tax and the giving they held are not spent, so neither counts.
        if (itemizedPath !== undefined) {
          const sold = homeSoldAt !== undefined && t > homeSoldAt
          itemizedPath.propertyTax.push(sold || cash.stoppedByCare ? 0 : overlay.itemized!.propertyTaxReal[t]!)
          itemizedPath.homeInterest.push(sold ? 0 : overlay.itemized!.homeInterestReal[t]!)
          const given = living.length === overlayPeople.length ? overlay.itemized!.givingReal : overlay.itemized!.givingReal * params.survivorSpendingRatio
          itemizedPath.giving.push(cash.stoppedByCare ? 0 : given)
          itemizedPath.care.push(overlay.itemized!.careCounts === true ? cash.careReal : 0)
          itemizedPath.nobodyWorks.push(!someoneWorksAt(t, offsets, deathOffsets, overlay.accumulation !== undefined))
        }
        // C2 §7 (the B×C consequence): this PATH's per-year per-bucket contribution amounts,
        // assembled per-path because deathOffsets exist only inside the path loop (one
        // per-candidate transform cannot see per-path deaths). CRN-safe zero-draw work, exactly
        // like the cash terms above — see {@link contributionsForYear}. The per-person Medicare
        // onset threads into the HSA zeroing predicate (C3 §3b).
        if (overlay.accumulation) {
          contributionYears.push(
            contributionsForYear(t, overlay.accumulation, offsets, deathOffsets, people, overlay.medicareOnsetSimYear),
          )
        }
      }
    }

    // U6/U7 band fan: this path's per-year balance sink (the decumulation pushes each year's
    // post-step total into it). Undefined unless the run opted in ⇒ no sink ⇒ byte-identical.
    // P3·U9: the sink attaches to exactly ONE pass — `fanTrack` picks which (the full pass
    // for every shipped caller; the floor pass only for the date route's floor-crowned band).
    const pathBalances: number[] | undefined = wantFan ? [] : undefined
    const fullSink = fanTrack === 'full' ? pathBalances : undefined
    const floorSink = fanTrack === 'floor' ? pathBalances : undefined
    // P3·U11 — this path's healthcare observation sink (FULL track only; fresh per path).
    const healthSink: HealthYearSink | undefined = wantHealth
      ? { acaNetPremium: [], medicareBase: [], irmaaSurcharge: [], medicareExtras: [], medicareEnrolled: [], acaMagi: [], irmaaMagi: [], ssBenefit: [], investmentIncome: [], agi: [], taxFreeInterest: [], taxPaid: [], conversion: [], acaCliffState: [], acaCopayHelp: [], people: [], ...(itemizedPath !== undefined ? { itemized: [] } : {}) }
      : undefined
    // Map gap 9 (KTD4, KTD6): the ENTERED pass's record for the rule's centre (each year's watched dollars, year-end
    // credits and inherited exit), one entry per year of this future, 0 until the entered pass writes it; allocated only when the
    // rule's pass runs on this future. The entered pass writes it and never reads it. `runRulePass` is the rule's pass,
    // set by the branch below once the entered and essentials passes have passed every check.
    const enteredRecord: RuleEnteredRecord | undefined =
      ruleTerms !== undefined
        ? {
            dollars: new Array<number>(withdrawals.length).fill(0),
            credits: new Array<number>(withdrawals.length).fill(0),
            exits: new Array<number>(withdrawals.length).fill(0),
          }
        : undefined
    let runRulePass: ((pass: RulePass) => RulePassOutcome) | undefined
    // Does this future's year `t` tax a home sale? Guardrails' starting share is worked out without one.
    let sellsIn = (_t: number): boolean => false
    // The entered pass run once more for its later years' tail (the key figure's council, 2026-12-16): set only on a
    // rule-track ledger run whose entered pass ran out, called only inside the rule's own catch.
    let runEnteredTail: (() => { readonly depletionYear: DepletionYear; readonly tail: RunOutTailEntry[] }) | undefined
    let res: DecumulationResult
    let floorRes: DecumulationResult | undefined
    if (overlay) {
      // Tax-aware decumulation. `overlay.buckets` plus any inherited IRA's ledger (U12; `portfolioTotal`
      // === initialPortfolio, validated) IS the total, so a collapsed pool under the EXHAUSTIVE OFF
      // condition (no inherited IRA) reduces byte-identically to
      // the spine branch below (the reduce-to-spine golden, contract #3).
      // P3·U9: the tax inputs are built ONCE and shared by both passes — the floor pass differs
      // ONLY in its withdrawals vector (a tier is a different SPEND on the SAME paths; identical
      // streams, config, and buckets; zero draws consumed by either decumulation, so CRN holds).
      // The home sold when care begins, in this future's own year, after the plan's own items (the row's per-item order).
      const careSale =
        params.careHome?.homeSale !== undefined && params.longTermCare !== undefined
          ? careHomeSaleItem(params.longTermCare, params.careHome, deathOffsets, overlay.startCalendarYear)
          : undefined
      // A life insurance payout holds its place in every future, $0 where none comes, so the sale above never takes its name.
      const planned =
        params.lifeInsurance === undefined
          ? overlay.oneTimeInflows
          : [...(overlay.oneTimeInflows ?? []), lifePayoutItem(params.lifeInsurance, params.people, deathOffsets, overlay.startCalendarYear) ?? noPayoutItem(overlay.startCalendarYear)]
      const oneTimeInflows = careSale === undefined ? planned : [...(planned ?? []), careSale]
      const taxInputs = {
          ssBenefits,
          conversions: overlay.conversions ?? [],
          initialTaxableBasis: overlay.initialTaxableBasis,
          householdYears,
          bracketFillCeilings: overlay.bracketFillCeilings ?? [],
          // Per-person pre-tax split (M6b·B): aligned to `people` (= the overlay's canonical
          // owner→spouse order). Absent ⇒ the aggregate pool (byte-identical M6a path).
          ...(overlay.pretaxByPerson ? { initialPretaxByPerson: overlay.pretaxByPerson } : {}),
          ...(overlay.retirementHold ? { retirementHold: overlay.retirementHold } : {}),
          ...(overlay.retiredIncomeSaved ? { incomeLeftSaved: true as const } : {}),
          // U3 · M5 HSA spend-side inputs: spread only when present (absent ⇒ the byte-identical
          // pre-M5 taxInputs). They ride with tax alone — an HSA pays OOP medical MAGI-invisibly
          // even when the ACA/IRMAA pricing (healthcareEnabled) is off (medicareCost is just 0).
          ...(overlay.oopMedical ? { oopMedical: own?.oopMedical ?? overlay.oopMedical } : {}),
          ...(overlay.hsaOwnerIndex !== undefined ? { hsaOwnerIndex: overlay.hsaOwnerIndex } : {}),
          // C2: the per-path assembled contribution inflows — spread ONLY when the accumulation
          // construct is present (absent ⇒ the byte-identical pre-C2 taxInputs, presence-keyed §1).
          ...(overlay.accumulation ? { contributions: contributionYears } : {}),
          // R40: the two KTD-9 taxable feeds — spread ONLY when the income construct is present
          // (absent ⇒ the byte-identical no-income taxInputs, presence-keyed R40.6). `…GrossUp`
          // enters `nonSSordinary` (seam 2); `…IrmaaOnly` lifts IRMAA-MAGI alone (the clamped
          // working-year taxable — no phantom gross-up withdrawal, KTD-9).
          ...(overlay.income
            ? {
                ongoingTaxableGrossUp,
                ongoingTaxableIrmaaOnly,
                // The surtax build's KTD4: the gross-up feed's investment part, spread only when a stream carries
                // investment income (absent ⇒ the byte-identical taxInputs). Priced by the gross-up since the surtax build's U3.
                ...(carriesInvestmentIncome ? { ongoingInvestmentGrossUp } : {}),
              }
            : {}),
          // The working-year tax floor (2026-10-20, KTD5): spread ONLY when the accumulation construct
          // rides with tax on (absent ⇒ the byte-identical pre-floor taxInputs). Inside `taxInputs`, so
          // the essentials-floor pass inherits the SAME outside income (a tier changes the spend, never
          // the pay). The mask rides whenever the construct does (the overlay's R8 cross-check reads
          // the pair) — and under healthcare as before.
          ...(overlay.accumulation && overlay.taxEnabled ? { workingYearOutsideIncome } : {}),
          // The pay check (KTD6): the check's terms, spread ONLY under W (which validateParams admits only
          // with the construct, tax and healthcare), inside `taxInputs` so the essentials-floor pass
          // draws the SAME shortfall (R10: a tier changes the spend, never the pay or what work costs).
          ...(workingYearCost !== undefined ? { workingYearCheck } : {}),
          // Build 2 (KTD2): the saved left over, spread ONLY when carried (validateParams admits it only beside
          // W), inside `taxInputs` so the essentials-floor pass credits the SAME dollars (R9: both tracks).
          ...(savedLeftOver !== undefined ? { workingYearLeftOverSavedReal: savedLeftOver } : {}),
          // The Act 5 plan's U12: the inherited IRAs' ledgers, spread ONLY when carried (absent ⇒ the
          // byte-identical taxInputs, AE7), inside `taxInputs` so the essentials-floor pass runs the SAME ledgers.
          ...(overlay.inheritedIras !== undefined ? { inheritedLedgers: overlay.inheritedIras } : {}),
          // Gap 5's U2: the one-time money, spread ONLY when carried (absent ⇒ the byte-identical taxInputs), inside
          // `taxInputs` so the essentials-floor pass credits the SAME money.
          ...(oneTimeInflows !== undefined ? { oneTimeInflows } : {}),
          ...(stockShocks !== undefined ? { stockShocks } : {}),
          // The mix that shifts, inside `taxInputs` so every tax-loop pass (essentials, rule, run-out tail) reads the SAME path.
          ...(stockWeightByYear !== undefined ? { stockWeightByYear } : {}),
          ...(taxRateFactor !== undefined ? { taxRateFactor } : {}),
          ...(inflationShift !== undefined ? { inflationShift } : {}),
          ...(params.inflationRate !== undefined ? { inflationRate: params.inflationRate } : {}),
          ...(params.medicarePremiumFactor !== undefined ? { medicarePremiumFactor: params.medicarePremiumFactor } : {}),
          // The yearly yield build's U3 (KTD4): the yield profile, spread ONLY when carried (absent ⇒ the byte-identical
          // taxInputs), inside `taxInputs` so the essentials-floor pass reads the SAME profile. Charged from U4.
          ...(overlay.taxableYield !== undefined ? { taxableYield: overlay.taxableYield } : {}),
          // A capital loss from past years, spread ONLY when carried, inside `taxInputs` so every pass uses up the SAME loss.
          ...(overlay.capitalLossCarryover !== undefined ? { capitalLossCarryover: overlay.capitalLossCarryover } : {}),
          // Set withdrawals, spread ONLY when carried, inside `taxInputs` so every pass takes the SAME figures.
          ...(overlay.setWithdrawals !== undefined ? { setWithdrawals: overlay.setWithdrawals } : {}),
          // What the household could itemize and give, spread ONLY when carried. The essentials pass takes its own (below).
          ...(itemizedPath !== undefined ? { itemized: itemizedPath } : {}),
          ...(options?._workingYearProbe !== undefined ? { _workingYearProbe: options._workingYearProbe } : {}),
          ...(overlay.healthcareEnabled || overlay.accumulation || overlay.capitalLossCarryover !== undefined ? { bridgeYearMask: bridgeMask } : {}),
          // U3 · M3 Slice 4 healthcare streams: spread ONLY when the overlay is enabled, so a
          // healthcare-off run passes the byte-identical pre-Slice-4 taxInputs (reduce-to-spine).
          // validateParams has already rejected healthcareEnabled with tax off (indeterminate).
          ...(overlay.healthcareEnabled
            ? {
                healthcareEnabled: true,
                enhancedSubsidies: overlay.enhancedSubsidies ?? false,
                slcsp: own?.slcsp ?? overlay.slcsp ?? [],
                enrolledPremium: own?.enrolledPremium ?? overlay.enrolledPremium ?? [],
                ...(overlay.preMedicareCover ? { preMedicareCover: own?.preMedicareCover ?? overlay.preMedicareCover } : {}),
                // IRMAA pre-sim MAGI seed (M4): only the lagged early years read it; the validateParams
                // gate has already required it whenever a member is Medicare-ENROLLED (per-person onset,
                // biological-65 default) in years 0..lookback−1.
                irmaaMagiSeed: overlay.irmaaMagiSeed ?? [],
                // C3 §3b: the per-person onset + the working-year additive override, inside this
                // healthcareEnabled spread so the healthcare-off taxInputs stay byte-identical; both
                // spread only when present. (The per-path bridge mask is spread above, beside the
                // working-year floor — whenever healthcare OR the construct rides; throw-or-nothing,
                // it can never perturb a value.)
                ...(overlay.medicareOnsetSimYear ? { medicareOnsetSimYear: overlay.medicareOnsetSimYear } : {}),
                ...(overlay.irmaaMagiOverride ? { irmaaMagiOverride: medicareIncomeOverride(own === undefined ? overlay.irmaaMagiOverride : (own.irmaaMagiOverride ?? []), payLeftOut) } : {}),
                // The ask-for-Medicare-extras per-person vector — inside the healthcareEnabled
                // spread (extras price ONLY where Medicare prices; a healthcare-off run keeps
                // the byte-identical taxInputs), spread only when present (absent ⇒ Σ 0).
                ...(overlay.medicareExtrasMonthly ? { medicareExtrasMonthly: overlay.medicareExtrasMonthly } : {}),
              }
            : {}),
      }
      // The essentials pass spends nothing on giving, so it deducts none and sends none from an IRA.
      const essentialsInputs = itemizedPath === undefined ? taxInputs : { ...taxInputs, itemized: { ...itemizedPath, giving: itemizedPath.giving.map(() => 0) } }
      // One pass of this future run once more for the years after its run-out: the same inputs with the tail's sink and none
      // of that pass's other sinks, so the pass already recorded is untouched. Called only inside a catch of its own: a
      // throw while pricing a year after the run-out never reaches the entered answer.
      const above = (track: readonly number[] | undefined): { readonly incomeAboveSpending?: readonly number[] } =>
        track === undefined || !overlay.taxEnabled ? {} : { incomeAboveSpending: track }
      const runAgainWithTail = (nets: readonly number[], incomeAbove: readonly number[] | undefined, inputs = taxInputs): { readonly depletionYear: DepletionYear; readonly tail: RunOutTailEntry[] } => {
        const { _workingYearProbe: _probeNotCarried, ...again } = inputs
        const tail: RunOutTailEntry[] = []
        const { depletionYear } = runTaxAwareDecumulation(
          overlay.buckets,
          realStock,
          realBond,
          nets,
          params.stockWeight,
          params.drawdownPolicy,
          overlayConfig,
          { ...again, ...above(incomeAbove), runOutTailOut: tail },
          params.drawdownOrder,
        )
        return { depletionYear, tail }
      }
      let taxRes: ReturnType<typeof runTaxAwareDecumulation>
      let floorTaxRes: ReturnType<typeof runTaxAwareDecumulation> | undefined
      try {
        taxRes = runTaxAwareDecumulation(
          overlay.buckets,
          realStock,
          realBond,
          withdrawals,
          params.stockWeight,
          params.drawdownPolicy,
          overlayConfig,
          // U6/U7 band fan + U11 health readout: spread each sink ONLY when observing (absent ⇒
          // the byte-identical pre-sink taxInputs — presence-keyed, reduce-to-spine). The health
          // sink rides the FULL pass only (the user's intended spending).
          {
            ...taxInputs,
            ...above(aboveFull),
            ...(fullSink ? { balancesOut: fullSink } : {}),
            ...(healthSink ? { healthOut: healthSink } : {}),
            ...(fullLedger ? { ledgerOut: fullLedger } : {}),
            // Map gap 9 (KTD6): the record rides THIS call only (never `taxInputs`, so the essentials pass writes none).
            ...(enteredRecord ? { spendingRule: { record: enteredRecord } } : {}),
          },
          params.drawdownOrder,
        )
        // P3·U9 — the floor pass: identical inputs, the essentials-only withdrawals. Runs
        // inside the SAME tight catch: a floor-arm failure is the same typed per-candidate
        // INFEASIBLE (the tier is part of the candidate, never a silently dropped surface).
        // taxAware collection below stays FULL-track only — the solver surfaces describe
        // the user's actual plan, not the floor counterfactual.
        if (withdrawalsFloor) {
          floorTaxRes = runTaxAwareDecumulation(
            overlay.buckets,
            realStock,
            realBond,
            withdrawalsFloor,
            params.stockWeight,
            params.drawdownPolicy,
            overlayConfig,
            { ...essentialsInputs, ...above(aboveFloor), ...(floorSink ? { balancesOut: floorSink } : {}), ...(floorLedger ? { ledgerOut: floorLedger } : {}) },
            params.drawdownOrder,
          )
        }
      } catch (e) {
        // The typed per-candidate INFEASIBLE sentinel (M6 — the strategic review's P1). The
        // catch is deliberately TIGHT around the overlay call: validateParams has already
        // converted every known-bad INPUT into `indeterminate`, so a throw here is a
        // mid-computation failure (a solver non-convergence, a fail-loud backstop). The
        // CANDIDATE fails as a whole — never a silently dropped path (the banned silent
        // measurement: the dropped class would be exactly the aggressive near-cliff
        // candidates the optimizer's curse bites hardest), never an uncaught throw (which
        // would today collapse to a generic calm-error and tomorrow abort a P4 K-batch).
        // Deterministic in (params, seed): the same candidate fails at the same path.
        return {
          indeterminate: false,
          infeasible: true,
          reason: e instanceof Error ? e.message : String(e),
          pathIndex: p,
        }
      }
      res = taxRes
      floorRes = floorTaxRes
      // The year-by-year table (U3): each loop row joins its own year's cash, by `t`. The rule's track joins after the
      // rule's pass below, on that pass's own spending.
      if (ledgerRows && ledgerLoopRows && !ledgerRule) {
        for (const row of ledgerLoopRows) {
          const yearCash = ledgerCash[row.t]
          if (yearCash === undefined) throw new Error(`[simulate] the ledger row for year ${row.t} has no cash record — a defect`)
          ledgerRows.push(ledgerYearRow(row, yearCash, ledgerFloor ? yearCash.spendFloor : yearCash.spendFull))
        }
        // The years after the table's own run-out (Phase B, KTD7). The last ROW says the recorded pass ran out, never
        // `depletionYears[0]`, which is the full pass's on an essentials table. A defect here leaves every row in place.
        const lastRow = ledgerRows[ledgerRows.length - 1]
        if (lastRow?.ranOut === true) {
          try {
            const nets = ledgerFloor ? withdrawalsFloor : withdrawals
            if (nets === undefined) throw new Error('[simulate] an essentials table with no essentials withdrawals — a defect')
            const again = runAgainWithTail(nets, ledgerFloor ? aboveFloor : aboveFull, ledgerFloor ? essentialsInputs : taxInputs)
            const plant = params._ledgerAfterRunOutPlant
            if (plant === 'throw') throw new Error('a fault planted in the table’s second run (test-only `_ledgerAfterRunOutPlant`)')
            const ranOutYear = plant === 'other-year' ? again.depletionYear + 1 : again.depletionYear
            if (ranOutYear !== lastRow.t) {
              throw new Error(`[simulate] the table's money ran out in year ${lastRow.t}, and in year ${ranOutYear} when run again for its later years — a defect`)
            }
            const owed = loanYears && loansStillOwed(params.loansPaidEarly!, loanYears, (y) => (ledgerFloor ? y.askedFloor : y.asked), again.tail)
            ledgerAfterRunOut = { years: ledgerYearsAfterRunOut(lastRow, again.tail, ledgerCash, ledgerFloor, deathOffsets, owed) }
          } catch (e) {
            ledgerAfterRunOut = { unread: true, reason: e instanceof Error ? e.message : String(e) }
          }
        }
      }
      // The per-path FINITENESS SEAM (M6 review — the consequence half of the two-layer
      // domain rule; the ENGINE_MAX_* gate is the cause half). The gate bounds every real
      // input, but float overflow remains constructible in the measure-zero stochastic
      // tail (~3.5σ every year for the whole horizon) and would re-open under any future
      // cap drift — and an Infinity here otherwise RESOLVES as a surviving terminal and
      // crosses the wire in surfaces that contract DND/009 finiteness. Throw-or-nothing
      // (never perturbs a value — byte-identity safe); routed to the typed sentinel (the
      // input is outside the engine's computable float domain for this seed).
      // P3·U9: the FLOOR pass is checked too — lower withdrawals mean HIGHER balances, so
      // the floor arm is strictly MORE overflow-prone than the full arm, not less.
      // The pay-less-tax ALL-IN addends (build spec D6): the net premium and the Medicare cost
      // join the full-arm check, so a non-finite one takes this typed route instead of throwing
      // in the all-in `mean` and aborting the batch. Full arm ONLY — no ranked statistic reads
      // the floor arm's healthcare accruals (the floor clause checks terminal + tax for the same
      // reason). Unreachable in practice: the premium sits inside `grossWithdrawal`, so an
      // overflow reaches `terminalReal` first.
      if (
        !Number.isFinite(taxRes.terminalReal) ||
        !Number.isFinite(taxRes.totalTaxPaidReal) ||
        !Number.isFinite(taxRes.totalNetPremiumReal) ||
        !Number.isFinite(taxRes.totalMedicareCostReal) ||
        !Number.isFinite(taxRes.finalTaxableBasis) ||
        !Number.isFinite(taxRes.finalBuckets.taxable) ||
        !Number.isFinite(taxRes.finalBuckets.pretax) ||
        !Number.isFinite(taxRes.finalBuckets.roth) ||
        !Number.isFinite(taxRes.finalBuckets.hsa ?? 0) ||
        !Number.isFinite(taxRes.finalInherited ?? 0) ||
        (floorTaxRes !== undefined &&
          (!Number.isFinite(floorTaxRes.terminalReal) || !Number.isFinite(floorTaxRes.totalTaxPaidReal)))
      ) {
        return {
          indeterminate: false,
          infeasible: true,
          reason: 'non-finite portfolio value (float overflow) — the input magnitudes are outside the engine’s computable domain for this path',
          pathIndex: p,
        }
      }
      if (taxAware) {
        // The path's OWN horizon just ended (sampled: the couple's last death, capped at the
        // window) — the overlay's horizon-end figures are this path's death-year snapshot.
        taxAware.lifetimeTaxPaidReal[p] = taxRes.totalTaxPaidReal
        taxAware.terminalTaxableReal[p] = taxRes.finalBuckets.taxable
        taxAware.terminalPretaxReal[p] = taxRes.finalBuckets.pretax
        taxAware.terminalRothReal[p] = taxRes.finalBuckets.roth
        taxAware.terminalHsaReal[p] = taxRes.finalBuckets.hsa ?? 0
        taxAware.terminalTaxableBasisReal[p] = taxRes.finalTaxableBasis
        taxAware.lifetimeNetPremiumReal[p] = taxRes.totalNetPremiumReal
        taxAware.lifetimeMedicareCostReal[p] = taxRes.totalMedicareCostReal
        if (taxAware.terminalInheritedReal) {
          if (taxRes.finalInherited === undefined) throw new Error('[simulate] a run carrying inherited IRAs returned no inherited terminal — a defect')
          taxAware.terminalInheritedReal[p] = taxRes.finalInherited
        }
      }
      // Map gap 9 (KTD6): the rule's pass on the SAME draws, deaths and tax inputs, its own inputs spread into its own
      // call only (never `taxInputs`, which would make the entered pass react). It carries neither the working-year
      // probe nor any of the full pass's sinks.
      if (enteredRecord !== undefined) {
        const { _workingYearProbe: _probeNotCarried, ...ruleTaxInputs } = taxInputs
        // Only a sale whose gain is taxed moves its year's bills. One the exclusion covers whole needs no second look.
        if (carriesHomeSale(oneTimeInflows)) {
          const saleDeaths = homeSaleDeathOffsets(deathOffsets, params.lateSpouse?.passedYear, overlay.startCalendarYear)
          sellsIn = (t) => (homeSaleYear(oneTimeInflows, overlay.startCalendarYear + t, t, saleDeaths)?.taxedReal ?? 0) > 0
        }
        // The short run that finds a starting share: that year's home sales are out of the one-time money. Every gift stays,
        // and every sale in another year; an emptied list leaves the key off (one OFF shape).
        const withoutSalesIn = (t: number): typeof ruleTaxInputs => {
          const { oneTimeInflows: items, ...rest } = ruleTaxInputs
          const kept = items?.filter((item) => item.homeSale === undefined || item.year !== overlay.startCalendarYear + t)
          return kept === undefined || kept.length === 0 ? rest : { ...rest, oneTimeInflows: kept }
        }
        runRulePass = (pass) => {
          const ruleRes = runTaxAwareDecumulation(
            overlay.buckets,
            realStock,
            realBond,
            withdrawals,
            params.stockWeight,
            params.drawdownPolicy,
            overlayConfig,
            // The rule's track (KTD8): the ledger sink rides THIS pass only when the run asked for the rule's rows.
            // The year after a run-out (KTD6): the tail's sink rides this pass's own call. The entered and essentials passes
            // never take it on theirs, only on a second run (`runAgainWithTail`). Only with tax on (the overlay refuses it
            // with tax off); a tax-off pass takes the spine's convention below.
            {
              ...(pass.shareRun === undefined ? ruleTaxInputs : withoutSalesIn(pass.shareRun.year)),
              ...above(aboveFull),
              spendingRule: { pass },
              ...(ruleLedger && pass.shareRun === undefined ? { ledgerOut: ruleLedger } : {}),
              ...(overlayConfig.taxEnabled && pass.runOutTail !== undefined ? { runOutTailOut: pass.runOutTail } : {}),
            },
            params.drawdownOrder,
          )
          if (!overlayConfig.taxEnabled) fillRunOutTailFromTerms(pass, ruleRes.depletionYear, withdrawals)
          return {
            depletionYear: ruleRes.depletionYear,
            figures: [ruleRes.terminalReal, ruleRes.totalTaxPaidReal, ruleRes.totalNetPremiumReal, ruleRes.totalMedicareCostReal],
          }
        }
        // The key figure's council (2026-12-16): what the plan as entered paid from its own run-out on needs that pass's
        // tail, so on a rule-track ledger run whose entered pass ran out it is run once more, on the very same inputs,
        // with the tail's sink and nothing else. It is called only inside the rule's own catch below, never here: a throw
        // while pricing a year after the run-out reads the RULE unread (R6), and the entered pass above stays untouched.
        if (ruleLedger !== undefined && taxRes.depletionYear !== NEVER_DEPLETED) {
          runEnteredTail = () => runAgainWithTail(withdrawals, aboveFull)
        }
      }
    } else {
      const initial: PortfolioState = {
        stock: params.stockWeight * params.initialPortfolio,
        bond: (1 - params.stockWeight) * params.initialPortfolio,
      }
      res = runDecumulation(
        initial,
        realStock,
        realBond,
        withdrawals,
        params.stockWeight,
        undefined,
        fullSink,
        stockShocks,
        // Map gap 9 (KTD6): the entered pass's record, on this call only (absent without a rule).
        enteredRecord ? { record: enteredRecord } : undefined,
        stockWeightByYear,
      )
      // P3·U9 — the spine floor pass (the validation twin of the overlay's): same initial
      // state and returns, the essentials-only withdrawals. Pure + draw-free ⇒ CRN holds.
      if (withdrawalsFloor) {
        floorRes = runDecumulation(
          initial,
          realStock,
          realBond,
          withdrawalsFloor,
          params.stockWeight,
          undefined,
          floorSink,
          stockShocks,
          undefined,
          stockWeightByYear,
        )
      }
      // The spine arm of the finiteness seam (see the overlay arm above): a pre-existing
      // gap the M6 review surfaced — the spine, too, could resolve an overflowed terminal
      // as a surviving Infinity before the ENGINE_MAX_* gate bounded the domain. The floor
      // arm is checked too (lower withdrawals ⇒ higher balances ⇒ more overflow-prone).
      if (!Number.isFinite(res.terminalReal) || (floorRes !== undefined && !Number.isFinite(floorRes.terminalReal))) {
        return {
          indeterminate: false,
          infeasible: true,
          reason: 'non-finite portfolio value (float overflow) — the input magnitudes are outside the engine’s computable domain for this path',
          pathIndex: p,
        }
      }
      // Map gap 9 (KTD6): the spine's rule pass, on the same initial state and returns.
      if (enteredRecord !== undefined) {
        runRulePass = (pass) => {
          const ruleRes = runDecumulation(initial, realStock, realBond, withdrawals, params.stockWeight, undefined, undefined, stockShocks, { pass }, stockWeightByYear)
          // The year after a run-out (KTD6): the spine's tail, from the rule terms alone, with no change to the loop.
          fillRunOutTailFromTerms(pass, ruleRes.depletionYear, withdrawals)
          return { depletionYear: ruleRes.depletionYear, figures: [ruleRes.terminalReal] }
        }
      }
    }
    terminalValuesReal[p] = res.terminalReal
    depletionYears[p] = res.depletionYear
    if (res.depletionYear === NEVER_DEPLETED) survivors++
    if (floorDepletionYears && floorRes !== undefined) {
      floorDepletionYears[p] = floorRes.depletionYear
      if (floorRes.depletionYear === NEVER_DEPLETED) floorSurvivors++
    }

    // Map gap 9 (KTD6): the rule's pass, after the entered and essentials passes and after every seam that marks the
    // run infeasible, with its own catch and its own finite check. The first failure in any future voids the whole
    // reading, never a part of it; the pass stops for the futures after it; the entered answer above stands.
    if (ruleRun !== undefined && runRulePass !== undefined && ruleTerms !== undefined && enteredRecord !== undefined) {
      let pass: RulePass = {
        rule: ruleRun.rule,
        facts: ruleFutureFacts(people, offsets, deathOffsets, horizon, res.depletionYear),
        terms: ruleTerms,
        entered: enteredRecord,
        steadyGrowth: ruleRun.steadyGrowth,
        skip: ruleRun.skip,
        state: newRuleState(),
        tally: newRuleFutureTally(),
        // The year after a run-out (KTD5, KTD6): the pass fills it; empty where the future lasts.
        runOutTail: [],
      }
      const plant = rulePlant !== undefined && rulePlant.pathIndex === p ? rulePlant.fault : undefined
      try {
        // Guardrails' starting share in a year with a cost one event brings, found before the pass that reads it.
        pass = withSharesWithoutOneOffs(pass, runRulePass, sellsIn)
        const out = runRulePass(pass)
        if (plant === 'throw') throw new Error('a fault planted in the rule’s pass (test-only `_spendingRulePlant`)')
        // The year after a run-out (KTD5, R6): the tail must hold the run-out year and every year after it, with no working
        // marker from the start year on; a defect throws here, inside the catch, so the rule reads unread.
        const tail = checkedRunOutTail(pass, out.depletionYear)
        // The test-only plant poisons the terminal the check reads, so the check itself is what a test watches.
        const figures = plant === 'non-finite' ? out.figures.map((x, i) => (i === 0 ? Number.NaN : x)) : out.figures
        if (!figures.every((x) => Number.isFinite(x))) {
          ruleRun.unread = `the rule’s pass reached a non-finite value (float overflow) in future ${p}`
        } else {
          // An early payoff this pass could not make: from there its loan's own payments go on, in the reads of the years after.
          const owed = loanYears && loansStillOwed(params.loansPaidEarly!, loanYears, (y) => y.asked, tail, pass.tally.delta[out.depletionYear] ?? 0)
          const paidTerms = termsStillOwing(ruleTerms, owed)
          foldRuleFuture(ruleRun.bins, p, owed === undefined ? pass : { ...pass, terms: paidTerms }, horizon, out.depletionYear)
          // The rule's track (KTD8): each row the rule's pass recorded joins its year's cash, its spending the rule's
          // (the entered spending plus the dollars the pass recorded the rule as moving it by; R5t: a Guardrails cut
          // only down to what income alone pays, which forms the same net), only once the pass has read.
          if (ledgerRule && ledgerRows && ledgerLoopRows) {
            for (const row of ledgerLoopRows) {
              const yearCash = ledgerCash[row.t]
              const delta = pass.tally.delta[row.t]
              if (yearCash === undefined || delta === undefined) {
                throw new Error(`[simulate] the rule track's row for year ${row.t} has no cash record or no spending change — a defect`)
              }
              ledgerRows.push(ledgerYearRow(row, yearCash, yearCash.spendFull + delta))
            }
            // The rule ran out (b9-106; both kinds of future since the key figure's council, 2026-12-16): the rule's
            // track ends on its run-out row, so the later years reach no row. Their living spending as entered is the
            // year's own rule terms (`cashTermsForYear`, the figure each row's `livingEntered` carries), from the
            // run-out year through the future's last year, whether or not the entered pass lasts. A run-out before the
            // rule's start year writes neither list: those years carry no terms. Observe-only.
            if (out.depletionYear !== NEVER_DEPLETED && out.depletionYear >= pass.facts.startYear) {
              const living: number[] = []
              for (let t = out.depletionYear; t < ruleTerms.length; t++) {
                const terms = ruleTerms[t]
                if (terms === undefined || !Number.isFinite(terms.living)) {
                  throw new Error(`[simulate] the plan as entered's year ${t} after the rule's run-out has no finite living spending — a defect (from the rule's start every year carries its terms)`)
                }
                living.push(terms.living)
              }
              enteredLivingFromRuleRunOut = { fromT: out.depletionYear, living }
              // The year after a run-out (KTD8, R11): what the rule's own years paid over the same years, each through the
              // one helper from the year's tail entry, its rule terms, the rule's last ratio and the run-out year's
              // recorded delta. A missing figure throws (the catch below reads the rule unread). Observe-only.
              const last = pass.tally.ratio[out.depletionYear]
              const runOutDelta = pass.tally.delta[out.depletionYear]
              if (last === undefined || runOutDelta === undefined) {
                throw new Error(`[simulate] the rule's run-out year ${out.depletionYear} has no recorded ratio or spending change — a defect`)
              }
              const paid: number[] = []
              for (const entry of tail) {
                const terms = paidTerms[entry.t]
                if (terms === undefined) {
                  throw new Error(`[simulate] the rule's year ${entry.t} after its run-out has no terms — a defect (from its start year every year carries them)`)
                }
                paid.push(runOutYearPaid({ entry, terms, last, runOutDelta }).living)
              }
              if (paid.length !== living.length) {
                throw new Error(`[simulate] the rule's later years hold ${paid.length} years where the plan as entered's hold ${living.length} — a defect`)
              }
              ruleLivingFromRunOut = { fromT: out.depletionYear, living: paid }
            }
            // The entered pass ran out (the key figure's council, 2026-12-16): what it PAID for living, from the rule's
            // start year. Every funded year paid its living spending as entered; from its own run-out year on, each year
            // is the one helper's figure from that pass's own tail, at the plan's own ask (a last ratio of 1, no dollars
            // moved by a rule). The second run must run out in the same year, or it is not the same pass. Observe-only.
            if (runEnteredTail !== undefined && res.depletionYear !== NEVER_DEPLETED && res.depletionYear >= pass.facts.startYear) {
              const again = runEnteredTail()
              if (again.depletionYear !== res.depletionYear) {
                throw new Error(`[simulate] the plan as entered ran out in year ${res.depletionYear}, and in year ${again.depletionYear} when run again for its later years — a defect`)
              }
              const enteredTail = checkedRunOutTail({ facts: pass.facts, terms: pass.terms, runOutTail: again.tail }, again.depletionYear)
              const enteredTerms = termsStillOwing(ruleTerms, loanYears && loansStillOwed(params.loansPaidEarly!, loanYears, (y) => y.asked, enteredTail))
              const living: number[] = []
              for (let t = pass.facts.startYear; t < ruleTerms.length; t++) {
                const terms = enteredTerms[t]
                if (terms === undefined || !Number.isFinite(terms.living)) {
                  throw new Error(`[simulate] the plan as entered's year ${t} has no finite living spending — a defect (from the rule's start every year carries its terms)`)
                }
                living.push(t < again.depletionYear ? terms.living : runOutYearPaid({ entry: enteredTail[t - again.depletionYear]!, terms, last: 1, runOutDelta: 0 }).living)
              }
              enteredLivingPaid = { fromT: pass.facts.startYear, living }
            }
          }
        }
      } catch (e) {
        ruleRun.unread = `the rule’s pass failed in future ${p}: ${e instanceof Error ? e.message : String(e)}`
      }
    }

    // U6/U7 band fan fold: this path's household EXISTS for years [0, horizon) (horizon =
    // min(sampled last death, maxHorizon)). Each such year takes the recorded END-of-year value,
    // or $0 for an alive-but-broke year after depletion (the decumulation stops recording at
    // depletion; the household lives on, broke — the ruin floor that MUST stay in the cohort). A
    // both-dead year (t ≥ horizon) is absent (no household to hold a portfolio). The horizon ≤ 0
    // continue above never reaches here, so a couple already dead at year 0 joins no year's cohort.
    if (wantFan && fanValuesByYear && fanCohortByYear && pathBalances) {
      for (let t = 0; t < horizon; t++) {
        fanCohortByYear[t]!++
        fanValuesByYear[t]!.push(t < pathBalances.length ? pathBalances[t]! : 0)
      }
    }

    // P3·U11 health readout fold: the household EXISTS for years [0, horizon) (the fan's
    // cohort rule); the sink recorded only the FUNDED years (the overlay stops at depletion —
    // the Σ-accrual sibling rule), so a depleted-but-alive year counts in the cohort but joins
    // no cost median (a broke household pays nothing; a $0 premium in the median would read as
    // a phantom full subsidy — the optimistic direction). The over-cliff numerator/denominator
    // count only ACA-PRICED funded years (acaCliffState ≥ 0).
    if (healthAgg && healthSink) {
      for (let t = 0; t < horizon; t++) {
        healthAgg.cohort[t]!++
        if (t < healthSink.acaCliffState.length) {
          healthAgg.acaNetPremium[t]!.push(healthSink.acaNetPremium[t]!)
          healthAgg.medicareBase[t]!.push(healthSink.medicareBase[t]!)
          healthAgg.irmaaSurcharge[t]!.push(healthSink.irmaaSurcharge[t]!)
          healthAgg.medicareExtras[t]!.push(healthSink.medicareExtras[t]!)
          healthAgg.medicareEnrolled[t]!.push(healthSink.medicareEnrolled[t]!)
          const monthsOf = healthAgg.partYears?.[t]?.medicareMonths
          if (monthsOf !== undefined) {
            const { alive } = healthSink.people![t]!
            healthAgg.medicareMonths![t]!.push(monthsOf.reduce((sum, m, i) => (alive[i] === true ? sum + m : sum), 0))
          }
          healthAgg.acaMagi[t]!.push(healthSink.acaMagi[t]!)
          healthAgg.irmaaMagi[t]!.push(healthSink.irmaaMagi[t]!)
          healthAgg.ssBenefit[t]!.push(healthSink.ssBenefit[t]!)
          healthAgg.investmentIncome[t]!.push(healthSink.investmentIncome[t]!)
          healthAgg.agi[t]!.push(healthSink.agi[t]!)
          healthAgg.taxFreeInterest[t]!.push(healthSink.taxFreeInterest[t]!)
          healthAgg.itemized?.[t]!.push(healthSink.itemized![t]!)
          healthAgg.taxPaid[t]!.push(healthSink.taxPaid[t]!)
          healthAgg.conversion[t]!.push(healthSink.conversion[t]!)
          const cliffState = healthSink.acaCliffState[t]!
          if (cliffState >= 0) {
            healthAgg.acaPriced[t]!++
            if (cliffState === 1) healthAgg.overCliff[t]!++
          }
        }
      }
      // The run-level copay counts: a future counts once, priced where any funded year is priced on the marketplace,
      // within where any such year is within reach of help with copays and deductibles (`withinCopayHelp`).
      const reach = healthSink.acaCopayHelp
      if (reach.some((r) => r >= 0)) healthAgg.copayHelp.priced++
      if (reach.some((r) => r === 1)) healthAgg.copayHelp.within++
      healthAgg.byPerson.forEach((person, i) => foldHealthPerson(person, i, healthSink.people ?? [], Math.min(horizon, Math.max(0, deathOffsets[i] ?? 0))))
    }
  }

  // U7 e1: reduce the collected death offsets into the survivor-conditioned surface (null ⇒ no path
  // had a survivor phase ⇒ absent, presence-keyed). Reads state already computed, so byte-identical
  // to an opt-out run on the joint fields below.
  const survivorTrio =
    wantSurvivor && survivorDeathOffsets
      ? buildSurvivorConditioned(survivorDeathOffsets, depletionYears, maxHorizon)
      : null
  const survivorFloor =
    options?.survivorConditioned === 'both-tracks' && survivorDeathOffsets && floorDepletionYears
      ? buildSurvivorConditioned(survivorDeathOffsets, floorDepletionYears, maxHorizon)
      : null
  // U7 e1b: the income step-down rides alongside the fraction trio — computed ONLY when a survivor
  // surface exists (≥1 survivor phase ⇒ ≥1 counterfactual drop). The helper re-runs the PURE cash
  // function at each path's first-death year (zero draws), so byte-identity to a survivor-off run still
  // holds on every joint field below.
  // The spending basis (ruled 2026-10-14) rides the same way: the pure cash function at year 0 (and, for
  // its steady gate, across the horizon) in this post-loop reduction — zero draws, so every field above
  // and below stays byte-identical.
  const step = survivorTrio && survivorDeathOffsets ? survivorIncomeStepMonthlyReal(survivorDeathOffsets, maxHorizon, params, offsets, higherClaimOffset) : null
  const survivorConditioned: SurvivorConditioned | null =
    survivorTrio && survivorDeathOffsets && step
      ? {
          ...survivorTrio,
          ...(survivorFloor ? { floorSurvivalFraction: survivorFloor.survivalFraction } : {}),
          incomeStepDownMonthlyReal: step.dropMonthlyReal,
          // The step's two ends (B26 of the U11 cold read), from the same median path.
          incomeBeforeStepMonthlyReal: step.beforeMonthlyReal,
          incomeAfterStepMonthlyReal: step.afterMonthlyReal,
          // Under W the basis takes the no-death timeline's schedule (its output reads only the spend —
          // see its docblock); absent W, none.
          spendingBasis: survivorSpendingBasis(
            params,
            offsets,
            higherClaimOffset,
            maxHorizon,
            workingYearCost !== undefined
              ? earningsTestSchedule(withLateSpouse(params, { people, offsets, deathOffsets: people.map(() => maxHorizon), higherClaimOffset, horizonYears: maxHorizon, priceShift: priceShiftOfRun(params), startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(params) }))
              : undefined,
          ),
        }
      : null

  // Map gap 9 (KTD7): the rule's reading, each year's median reduced the way the fan's bands are; or the whole reading
  // unread, with its reason (R16). KTD6 in letter (U11 round 1, item E3): these last steps run after every future's own
  // catch, so a defect in them reads the rule unread with its message, never a failure of the entered answer.
  const ruleReading: SpendingRuleReading | undefined =
    ruleRun === undefined
      ? undefined
      : ruleRun.unread !== undefined
        ? { unread: true, style: ruleRun.rule.style, reason: ruleRun.unread }
        : finishRuleOrUnread(ruleRun.rule.style, () =>
            finishRuleReading(
              ruleRun.bins,
              ruleRun.rule.style,
              paths,
              (sorted) => bandPercentile(sorted, 0.5),
              ruleSurvivorPlanByYear(
                params,
                ruleRun.rule,
                offsets,
                higherClaimOffset,
                maxHorizon,
                workingYearCost !== undefined
                  ? earningsTestSchedule(withLateSpouse(params, { people, offsets, deathOffsets: people.map(() => maxHorizon), higherClaimOffset, horizonYears: maxHorizon, priceShift: priceShiftOfRun(params), startCalendarYear: params.overlay?.startCalendarYear, pretaxPremium: pretaxPremiumTermsOf(params) }))
                  : undefined,
              ),
            ),
          )

  return {
    indeterminate: false,
    distribution: {
      terminalValuesReal,
      depletionYears,
      survivalFraction: paths > 0 ? survivors / paths : 0,
      // The per-path solver surfaces ride iff the overlay ran (presence-keyed, M6).
      ...(taxAware ? { taxAware } : {}),
      // The per-year band fan rides iff the caller opted in (presence-keyed; observed from
      // state already computed, so byte-identical to a fan-off run on the fields above).
      ...(wantFan && fanValuesByYear && fanCohortByYear
        ? { bandFan: buildBandFan(fanValuesByYear, fanCohortByYear, params.initialPortfolio, paths) }
        : {}),
      // The per-year healthcare readout rides iff opted in AND the overlay priced healthcare
      // (P3·U11; presence-keyed; observed from the FULL pass, byte-identical to an opt-out run).
      ...(healthAgg ? { healthReadout: buildHealthReadout(healthAgg, paths) } : {}),
      // The survivor-conditioned surface rides iff opted in AND ≥1 survivor phase occurred (U7 e1).
      ...(survivorConditioned ? { survivorConditioned } : {}),
      // The year-by-year table's ledger rows ride iff a named-future run asked (U3; observed). The rule's track carries
      // none when the rule's pass could not be read (KTD6: its chart shows the unread words, never a partial table).
      ...(ledgerRows && !(ledgerRule && ruleReading !== undefined && 'unread' in ruleReading) ? { ledgerRows } : {}),
      // The years after the table's run-out, or why they could not be read, beside the rows (Phase B, KTD6).
      ...(ledgerAfterRunOut !== undefined ? { ledgerAfterRunOut } : {}),
      // The later years as entered, where the rule ran out, ride beside the rule track's rows, under the same condition (b9-106).
      ...(enteredLivingFromRuleRunOut !== undefined && ledgerRows && !(ruleReading !== undefined && 'unread' in ruleReading) ? { enteredLivingFromRuleRunOut } : {}),
      // What the rule's own later years paid there (the year after a run-out, KTD8): its twin's gate, word for word.
      ...(ruleLivingFromRunOut !== undefined && ledgerRows && !(ruleReading !== undefined && 'unread' in ruleReading) ? { ruleLivingFromRunOut } : {}),
      // What the plan as entered paid where its own pass ran out (the key figure's council, 2026-12-16): the same gate.
      ...(enteredLivingPaid !== undefined && ledgerRows && !(ruleReading !== undefined && 'unread' in ruleReading) ? { enteredLivingPaid } : {}),
      // P3·U9 — the essentials-floor track rides iff the budget construct did (param-driven,
      // a genuine second pass; see the FloorTrack contract in model.ts).
      ...(floorDepletionYears
        ? {
            floor: {
              survivalFraction: paths > 0 ? floorSurvivors / paths : 0,
              depletionYears: floorDepletionYears,
            },
          }
        : {}),
      // Map gap 9 (KTD7): the rule's reading (above) rides iff the run carried a rule (param-driven, a genuine third pass).
      ...(ruleReading !== undefined ? { rule: ruleReading } : {}),
    },
  }
}

/** KTD6 in letter (U11 round 1, item E3): the reading's last steps (`ruleSurvivorPlanByYear`, `finishRuleReading`) run
 *  after every future's own catch, so a throw from them reads the rule UNREAD with the error's message as its reason,
 *  never a failure of the plan's entered answer. It still fails loud: the message is the defect's own. */
function finishRuleOrUnread(style: SpendingRule['style'], finish: () => SpendingRuleRead): SpendingRuleReading {
  try {
    return finish()
  } catch (e) {
    return { unread: true, style, reason: `the rule’s reading failed once every future was in: ${e instanceof Error ? e.message : String(e)}` }
  }
}

/** Map gap 9: what one `simulate` call holds for a spending rule's pass (the reacting-spending plan's KTD6, KTD7). */
interface RuleRun {
  readonly rule: SpendingRule
  readonly bins: RuleReadingBins
  /** `steadyGrowthFactor(params)`, once: the centre's growth (KTD4). */
  readonly steadyGrowth: SteadyGrowth
  readonly skip: RuleSkipFrame | undefined
  /** Why the reading is void, once any future's pass has failed; `undefined` while it holds. */
  unread: string | undefined
}

/** What one future's rule pass hands back to its catch: its run-out year, and the figures its finite check reads (the
 *  terminal first; on the overlay also the lifetime tax, net premium and Medicare cost, the entered pass's seam's). */
interface RulePassOutcome {
  readonly depletionYear: DepletionYear
  readonly figures: readonly number[]
}

/**
 * The year after a run-out, KTD6: the run-out tail of a rule pass on the spine or a tax-off overlay, which price no tax and
 * no premium, filled from the rule terms alone into `pass.runOutTail` (the overlay's tax-off arithmetic, so the two loops'
 * tails agree). Nothing when the future lasts or the pass carries no tail. The run-out year D carries its shortfall: the
 * year's net on the rule's pass less its opening savings (`tally.opening[D]`), at least 0, read with no change to either
 * loop. The net is the one `rulePassNet` returned: from the start year `max(0, netUnclamped + tally.delta[D])` (R5t: the
 * recorded delta forms the same net as the one the money moved by), before it the loop's literal net. Each later year is a
 * retired year with tax and premiums 0, or a working marker where the year carries no terms (a clamped working year), as
 * the overlay's tail marks it.
 *
 * Its limit, named (KTD6): a tax-off overlay with a live HSA can declare its run-out on the general accounts while the
 * opening counts the HSA, so the net can sit under the opening and the shortfall reads 0, a floor too small. Only tests and
 * direct callers build that shape (the app always prices tax).
 */
function fillRunOutTailFromTerms(pass: RulePass, depletionYear: DepletionYear, literalNets: readonly number[]): void {
  const tail = pass.runOutTail
  if (tail === undefined || depletionYear === NEVER_DEPLETED) return
  const d = depletionYear
  const opening = pass.tally.opening[d]
  const terms = pass.terms[d]
  const delta = pass.tally.delta[d]
  const net = d < pass.facts.startYear ? literalNets[d] : terms === undefined || delta === undefined ? undefined : Math.max(0, terms.netUnclamped + delta)
  if (opening === undefined || net === undefined || !Number.isFinite(opening) || !Number.isFinite(net)) {
    throw new Error(`[simulate] the run-out year ${d} on the rule's pass has no finite net or opening savings — a defect`)
  }
  tail.push({ t: d, kind: 'run-out', shortfall: Math.max(0, net - opening) })
  for (let t = d + 1; t < pass.terms.length; t++) {
    tail.push(
      pass.terms[t] === undefined
        ? { t, kind: 'working' }
        : { t, kind: 'retired', tax: { federal: 0, state: 0 }, premiums: { acaNet: 0, medicare: 0, irmaaSurcharge: 0, medicareExtras: 0 } },
    )
  }
}

/**
 * The year after a run-out, KTD5 (R6): a pass's run-out tail as its readers may read it (the rule's own; on a rule-track
 * ledger run also the plan as entered's, run again for its later years), or a throw inside the rule pass's catch, so a
 * defect reads the rule unread and never a figure. A future that lasts carries no entry; one that runs
 * out in year D carries D's run-out entry and then exactly one entry for each year after it through the future's last
 * year, in order, with no working marker from the start year on (the rule reads no working year, and from its start year
 * no one works).
 */
function checkedRunOutTail(pass: Pick<RulePass, 'facts' | 'terms' | 'runOutTail'>, depletionYear: DepletionYear): readonly RunOutTailEntry[] {
  const tail = pass.runOutTail
  if (tail === undefined) throw new Error('[simulate] the rule’s pass carries no run-out tail — a defect (every pass simulate builds carries one)')
  if (depletionYear === NEVER_DEPLETED) {
    if (tail.length !== 0) throw new Error(`[simulate] a future that lasts carries ${tail.length} run-out tail entries — a defect`)
    return tail
  }
  checkTailYears(tail, depletionYear, pass.terms.length)
  for (const { t, kind } of tail) {
    if (kind === 'working' && t >= pass.facts.startYear) {
      throw new Error(`[simulate] the run-out tail marks year ${t} a working year, at or after the rule's start year ${pass.facts.startYear} — a defect`)
    }
  }
  return tail
}

/** A run-out tail holds the run-out year's entry, then exactly one entry for each year after it to the future's last, in
 *  order (`horizon` years in all from year 0); a throw otherwise. The rule's tail and a table's both answer to it. */
function checkTailYears(tail: readonly RunOutTailEntry[], runOutYear: number, horizon: number): void {
  const years = horizon - runOutYear
  if (tail.length !== years) {
    throw new Error(`[simulate] the run-out tail holds ${tail.length} years where the future has ${years} from its run-out year ${runOutYear} — a defect`)
  }
  tail.forEach((entry, i) => {
    const t = runOutYear + i
    if (entry.t !== t || (i === 0) !== (entry.kind === 'run-out')) {
      throw new Error(`[simulate] the run-out tail's entry ${i} is year ${entry.t} (${entry.kind}) where year ${t}${i === 0 ? ', the run-out year,' : ''} belongs — a defect`)
    }
  })
}

/**
 * The run's rule setup (KTD4, KTD5), built once before the futures: the reading's bins, the steady growth factor read
 * through its one function, and, when the rule skips, the skip's two inflation figures, each the one the engine
 * already uses for its job. The trigger is the real return a nominal zero comes to, through `shockYearStockReturn`
 * (the market's inflation figure plus the run's shift); the size is each sim year's rate on the price index, the step
 * from its calendar year into the next in the plan's build-year frame (`framePriceStep`, the run's price shift), the
 * figure that turns a loan's fixed dollars into today's.
 */
function ruleRunFor(params: SimulationParams, rule: SpendingRule): RuleRun {
  let skip: RuleSkipFrame | undefined
  if (rule.style === 'guardrails' && rule.skipInflationAfterLoss) {
    const overlay = params.overlay
    if (overlay === undefined) throw new Error('[simulate] the spending rule’s skip needs the tax overlay — unreachable: validateParams refuses it')
    const priceShift = priceShiftOfRun(params)
    const start = overlay.startCalendarYear
    skip = {
      zeroNominalReal: shockYearStockReturn(params.market.inflation.mean, params.inflationShift),
      priceRates: Array.from({ length: params.maxHorizonYears }, (_, t) => framePriceStep(start, start + t, priceShift) - 1),
    }
  }
  return { rule, bins: newRuleReadingBins(params.paths, params.maxHorizonYears), steadyGrowth: steadyGrowthFactor(params), skip, unread: undefined }
}

/**
 * One future's opening facts for the rule (KTD4): its start year, the first sim year no living person is still working
 * (year 0 for a household already retired; R5a; the horizon itself when someone works to the end); the engine's
 * first-death year, the survivor's first year (`undefined` when no death leaves a survivor inside the run: one person,
 * both in one year, or a death at or past the window's end); the first person's age in sim year 0, living or not (R5g);
 * the second person's age in sim year 0 when the first person is the one who died at that first death (R5g as the
 * council flipped it on 2026-12-11: the rails then read the living person's age), `undefined` otherwise; and the year
 * the future runs out as entered (`undefined` when it lasts).
 */
export function ruleFutureFacts(
  people: readonly PersonInputs[],
  offsets: readonly PersonOffsets[],
  deathOffsets: readonly number[],
  horizon: number,
  enteredDepletionYear: DepletionYear,
): RuleFutureFacts {
  let startYear = 0
  for (; startYear < horizon; startYear++) {
    let working = false
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i]
      if (o !== undefined && startYear < (deathOffsets[i] ?? 0) && startYear < o.retire) working = true
    }
    if (!working) break
  }
  let firstDeath = Number.POSITIVE_INFINITY
  for (const d of deathOffsets) if (d < firstDeath) firstDeath = d
  const first = people[0]
  if (first === undefined) throw new Error('[simulate] a spending rule with no first person — unreachable: validateParams refuses a run with no people')
  const firstDeathYear = people.length > 1 && firstDeath < horizon ? firstDeath : undefined
  const second = people[1]
  const firstPersonDiedFirst = (deathOffsets[0] ?? Number.POSITIVE_INFINITY) < (deathOffsets[1] ?? Number.POSITIVE_INFINITY)
  return {
    startYear,
    firstDeathYear,
    firstPersonAge: first.currentAge,
    survivorAge: firstDeathYear !== undefined && second !== undefined && firstPersonDiedFirst ? second.currentAge : undefined,
    ranOutAsEnteredYear: enteredDepletionYear === NEVER_DEPLETED ? undefined : enteredDepletionYear,
  }
}
