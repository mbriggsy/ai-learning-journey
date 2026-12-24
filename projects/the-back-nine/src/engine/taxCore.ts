/**
 * The PURE federal-tax primitives (U2 · M3–M5) — extracted VERBATIM from `taxOverlay.ts`
 * (U11 pre-work) so that BOTH the overlay's gross-up fixed point AND the U11 MAGI-landscape
 * module (`magiLandscape.ts` — the bracket-fill rail translation + the shadow-rate readout's
 * marginal decomposition) can consume one set of primitives without an import cycle
 * (`taxOverlay` → `magiLandscape` → here; `taxOverlay` → here).
 *
 * NOTHING here changed in the extraction — the functions, constants, and comments moved
 * byte-for-byte (the reduce-to-spine + every M3–M6 fixture is byte-identical by construction;
 * `taxOverlay.ts` re-exports the four public names so every existing import path holds).
 *
 * PURE: no entropy/clock/environment (the engine-purity lint covers `src/engine/**`); reads
 * ONLY the canonical year-keyed constants (architecture §8 — a dated figure is never re-typed).
 *
 * HIGHER INFLATION (the engine-stresses plan's KTD6.2, U6): every function here that deflates a frozen figure (the
 * senior bonus, the §86 thresholds, the surtax line) or calls one that does takes `priceShift`, the run's
 * higher-inflation shift (`priceIndex.ts`' header), as a REQUIRED argument right after its calendar year, so typecheck
 * lists every caller and none reads the law's price path on a stress copy. 0 without the stress, byte-identical.
 */
import {
  chainedIndexGap,
  federalTaxTablesByYear,
  seniorBonus,
  ssProvisionalThresholds,
  niit,
  type OrdinaryBracket,
  type CapitalGainsRateBreakpoints,
} from '@engine/constants'
import { cumulativePriceIndex, frameDollarsPer, type PriceShift } from '@engine/priceIndex'
import { itemizedCeiling, itemizedDeduction, nonItemizerGiving } from '@engine/itemized'
import type { FilingStatus, ItemizedDeduction, ItemizedYear } from '@shared/model'

// =========================================================================
// Ordinary-income tax (M3) — the bracket schedule + the deduction stack.
// =========================================================================

/** One printed federal table: a tax year's figures for one filing status, in that year's own dollars, as the IRS prints
 *  them. Read from the canonical constants, never re-typed. */
interface FederalTable {
  readonly taxYear: number
  readonly brackets: readonly OrdinaryBracket[]
  readonly standardDeduction: number
  /** The age-65 addition for one person. */
  readonly age65Addition: number
  readonly gains: CapitalGainsRateBreakpoints
}

/** The printed tables, oldest first, one per tax year. A calendar year reads the newest table at or before it, and a year
 *  before the oldest reads the oldest ({@link buildFederalYear}). */
const tablesFor = (filing: FilingStatus): readonly FederalTable[] =>
  federalTaxTablesByYear.map((row) => ({
    taxYear: row.taxYear,
    brackets: row.brackets[filing].value,
    standardDeduction: row.standardDeduction[filing].value,
    age65Addition: row.age65Addition[filing].value,
    gains: row.gains.value[filing],
  }))
const federalTables: { readonly [K in FilingStatus]: readonly FederalTable[] } = { mfj: tablesFor('mfj'), single: tablesFor('single') }

/** The oldest table's year: place 0 of every {@link FederalYear} array. */
const FIRST_TABLE_YEAR = federalTables.mfj[0]!.taxYear

/** One calendar year's chained-indexed federal figures for one filing status, in the run's real dollars. */
interface FederalYear {
  /** The printed table this year reads. */
  readonly table: FederalTable
  /** {@link chainedIndexShare}'s figure. */
  readonly share: number
  /** What one printed dollar of {@link table} is worth this year in the run's dollars: {@link share} times the step that
   *  brings the table's year into the run's frame (`priceIndex.frameDollarsPer`). The deduction reads it. */
  readonly scale: number
  readonly brackets: readonly OrdinaryBracket[]
  /** The same schedule as flat numbers, the open top band's edge as Infinity: what {@link progressiveOrdinaryTax} walks. */
  readonly tops: Float64Array
  readonly rates: Float64Array
  /** The long-term gain's two ceilings. */
  readonly zeroRateUpTo: number
  readonly fifteenRateUpTo: number
}

/** Each filing status's years, by place: `[calendarYear - FIRST_TABLE_YEAR]`, filled in order so no slot is ever empty. A
 *  plain array and flat numbers because the gross-up reads them several times per pass, per year, per future: keyed maps
 *  and a fresh lookup per figure made every simulated year a third slower (measured 2026-12-19). */
type FederalYears = { readonly [K in FilingStatus]: FederalYear[] }

/** One set of years per price frame: a table's dollars come into each run's own frame, so a plan built in a later year,
 *  or a stress copy, never reads another run's lines. The frame is a shared value (`priceShiftFor`), so the map is small. */
const federalYearsByFrame = new Map<PriceShift, FederalYears>()
/** The frame last asked for and its years: a run asks for one frame thousands of times in a row, so the map is read only
 *  when the frame changes. A cache of a pure function, never state an answer depends on. */
let lastFrame: PriceShift | undefined
let lastYears: FederalYears | undefined

function federalYearsFor(priceShift: PriceShift): FederalYears {
  if (priceShift === lastFrame && lastYears !== undefined) return lastYears
  let years = federalYearsByFrame.get(priceShift)
  if (years === undefined) federalYearsByFrame.set(priceShift, (years = { mfj: [], single: [] }))
  lastFrame = priceShift
  lastYears = years
  return years
}

/** Fills the years up to `calendarYear` and returns its own. A year before the oldest table's reads that table's. */
function buildFederalYear(filing: FilingStatus, calendarYear: number, priceShift: PriceShift): FederalYear {
  if (!Number.isInteger(calendarYear)) {
    throw new Error(`[taxCore] calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  const years = federalYearsFor(priceShift)[filing]
  const tables = federalTables[filing]
  const keep = 1 - chainedIndexGap.value.realShrinkPerYear
  const at = Math.max(0, calendarYear - FIRST_TABLE_YEAR)
  while (years.length <= at) {
    const year = FIRST_TABLE_YEAR + years.length
    let table = tables[0]!
    for (const candidate of tables) if (candidate.taxYear <= year) table = candidate
    // The shrink starts again at 1 in each table's own year: the IRS printed that year's figures, so nothing is forecast.
    const share = year === table.taxYear ? 1 : years[years.length - 1]!.share * keep
    const scale = share * frameDollarsPer(table.taxYear, priceShift)
    const brackets =
      scale === 1 ? table.brackets : Object.freeze(table.brackets.map((band) => Object.freeze({ rate: band.rate, upTo: band.upTo === null ? null : band.upTo * scale })))
    years.push({
      table,
      share,
      scale,
      brackets,
      tops: Float64Array.from(brackets, (band) => band.upTo ?? Number.POSITIVE_INFINITY),
      rates: Float64Array.from(brackets, (band) => band.rate),
      zeroRateUpTo: table.gains.zeroRateUpTo * scale,
      fifteenRateUpTo: table.gains.fifteenRateUpTo * scale,
    })
  }
  return years[at]!
}

/** `calendarYear`'s figures for a filing status in the run's frame. Anything that is not a year already worked out (a
 *  later year, an earlier one, a NaN) misses the array and goes to {@link buildFederalYear}, which throws on a non-integer. */
const federalYear = (filing: FilingStatus, calendarYear: number, priceShift: PriceShift): FederalYear =>
  federalYearsFor(priceShift)[filing][calendarYear - FIRST_TABLE_YEAR] ?? buildFederalYear(filing, calendarYear, priceShift)

/** The share of its printed value, after inflation, that a federal figure indexed by the CHAINED price index keeps in
 *  `calendarYear`: 1 in the year its table was printed for (and before the oldest table), then {@link chainedIndexGap}
 *  less each year until the next printed table. The law raises the brackets, the standard deduction, its age-65 addition
 *  and the capital-gains lines by an index that runs slower than prices, so holding them flat in today's dollars was the
 *  rosy direction, growing with the horizon.
 *  It takes no `priceShift`: the gap is a ratio between two price indexes, and a higher-inflation stress moves both. (A
 *  stress does reach a table printed for a year after the plan's first, through the step into the frame.) */
export function chainedIndexShare(calendarYear: number): number {
  return federalYear('mfj', calendarYear, 0).share
}

/** The filing status's ordinary bracket schedule in `calendarYear`, in the run's real dollars: the year's printed table
 *  (never inlined), brought into the run's frame (`priceShift`), with each top at {@link chainedIndexShare}; the rates
 *  never move. Exported for the U11 MAGI-landscape module (the bracket-edge rail + the marginal-rate readout read the
 *  same schedule the tax math uses — single producer, burned/063). */
export function bracketsFor(filing: FilingStatus, calendarYear: number, priceShift: PriceShift): readonly OrdinaryBracket[] {
  return federalYear(filing, calendarYear, priceShift).brackets
}

/** The long-term gain's three rates in `calendarYear`, in the run's real dollars and {@link bracketsFor}'s shape: each band's top is
 *  read on TOTAL taxable income (the gain stacks on the ordinary part). The figures {@link capitalGainsTax} charges by,
 *  for a screen that prints them. */
export function capitalGainsBandsFor(filing: FilingStatus, calendarYear: number, priceShift: PriceShift): readonly OrdinaryBracket[] {
  const { zeroRateUpTo, fifteenRateUpTo } = federalYear(filing, calendarYear, priceShift)
  return [
    { rate: 0, upTo: zeroRateUpTo },
    { rate: CG_FIFTEEN_RATE, upTo: fifteenRateUpTo },
    { rate: CG_TWENTY_RATE, upTo: null },
  ]
}

/** The layered progressive tax on `taxableIncome` over a year's bracket schedule.
 *  Each band taxes the income that falls into `(prevEdge, upTo]` at its marginal rate; the
 *  open top band (its edge Infinity) taxes everything above the last edge. */
function progressiveOrdinaryTax(taxableIncome: number, year: FederalYear): number {
  if (taxableIncome <= 0) return 0
  const { tops, rates } = year
  let tax = 0
  let prevEdge = 0
  for (let i = 0; i < tops.length; i++) {
    const upTo = tops[i]!
    const top = Math.min(taxableIncome, upTo)
    if (top > prevEdge) tax += (top - prevEdge) * rates[i]!
    if (taxableIncome <= upTo) break
    prevEdge = upTo
  }
  return tax
}

/** The OBBBA bonus's consumed availability window, read from the canonical constant's
 *  effectiveFrom/sunsetAfter — the ONE home of both figures (council 2026-07-09; the shape
 *  test pins 2025/2028 symmetrically). They are optional on `Sourced`, so a stripped field
 *  FAILS LOUD here (the Unsourced.value idiom — never a silently unwindowed bonus). */
function seniorBonusWindow(): { readonly from: number; readonly through: number } {
  const from = seniorBonus.effectiveFrom
  const through = seniorBonus.sunsetAfter
  if (from === undefined || through === undefined) {
    throw new Error(
      '[taxCore] seniorBonus is missing its consumed availability window (effectiveFrom/sunsetAfter) — ' +
        'the engine prices the OBBBA bonus ONLY inside it; refusing a windowless read (burned/062).',
    )
  }
  return { from, through }
}

/** Is the OBBBA senior bonus on the books in this calendar tax year — inside its consumed window
 *  [effectiveFrom .. sunsetAfter]? Exported for the working-year money picture, which names the first
 *  year past the window (the pay check's KTD12, through `taxOverlay.workingYearLawSteps`). */
export function seniorBonusAvailableIn(calendarYear: number): boolean {
  const { from, through } = seniorBonusWindow()
  return calendarYear >= from && calendarYear <= through
}

/** The OBBBA senior bonus for a filing status, count of 65+ filers, MAGI, and CALENDAR
 *  YEAR: EACH qualifying person's `perPerson65Plus` reduced linearly at `phaseOutRatePerDollar`
 *  above the filing-status phase-out start, floored at 0, then × the count (Schedule 1-A lines
 *  32–37 — a both-65+ couple's slope is 0.12 per MAGI dollar, not 0.06). The dollar figures are
 *  statute-frozen, so both deflate by the sim year's price index. The linear form is authoritative;
 *  the derived `fullyGoneAbove` ceilings are consistent with it (and 0 below the start). THE SUNSET (the U13-filed engine unit, council-ratified 2026-07-09): the bonus
 *  prices ONLY in calendar tax years [effectiveFrom .. sunsetAfter] = [2025 .. 2028] —
 *  outside the window it is 0, so a 2029+ sim year stops crediting the expired deduction
 *  (the pre-unit engine credited it in EVERY year — calm-but-wrong optimistic, insight 074).
 *  Exported for `taxOverlay.workingYearLawSteps` (whether a working year's tax carried the bonus). */
export function seniorBonusFor(filing: FilingStatus, count65: number, magi: number, calendarYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(calendarYear)) {
    // NaN would fail BOTH window compares and silently price a $0 bonus (insight 010's
    // shape — conservative here, but a desynced consumer is never the honest answer).
    throw new Error(`[taxCore] calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  if (count65 === 0) return 0
  const { from, through } = seniorBonusWindow()
  if (calendarYear < from || calendarYear > through) return 0
  const sb = seniorBonus.value
  // Both DOLLAR figures are nominal and the statute carries no cost-of-living clause (P.L. 119-21),
  // so in real dollars each shrinks by the price level inside the window — the amount AND the
  // phase-out start, by the ONE index (identity at the anchor year; 2025 is pre-anchor, also 1).
  // The 6 % phase-out RATE is a rate, never deflated (the frozen-nominal Tier 0, 2026-09-25).
  const index = cumulativePriceIndex(calendarYear, priceShift)
  const start = (filing === 'mfj' ? sb.phaseOutStart.mfj : sb.phaseOutStart.single) / index
  // PER PERSON, then counted (IRS Schedule 1-A Part V, lines 32–37; IRC §151(d)(5)(C)(iii) reduces
  // "the $6,000 amount", the per-individual figure): ONE reduced amount — $6,000 less 6 % of MAGI over
  // the start, floored at 0 — entered once for EACH qualifying spouse. A both-65+ couple therefore
  // loses the bonus at $250k like a one-65+ couple, never $350k: reducing a pooled $12,000 once (the
  // pre-2026-09-25 engine) over-granted up to $6,000 of deduction across the band — the rosy direction.
  const perPerson = Math.max(0, sb.perPerson65Plus / index - sb.phaseOutRatePerDollar * Math.max(0, magi - start))
  return perPerson * count65
}

/** The full M3 deduction stack: standard deduction + age-65 addition × (65+ filers) +
 *  the senior bonus (which prices only in its 2025–2028 statutory window — the
 *  `calendarYear` is the sim year's calendar, `startCalendarYear + t`). The deduction and its age-65
 *  addition are chained-indexed ({@link chainedIndexShare}); the bonus is frozen in dollars and loses the
 *  whole price rise. Every figure is
 *  read from the canonical constants module. Exported for the U11 MAGI-landscape module
 *  (the bracket-edge rail translates a TAXABLE-income edge back to MAGI space through the
 *  same stack the tax math uses).
 *  `items`: what the household could itemize this year, its state income tax included ({@link yearDeduction}); undefined
 *  for a run that enters none. REQUIRED here and in every function below that takes a deduction, so typecheck lists each
 *  caller (insight 212). */
export function deductionStack(
  filing: FilingStatus,
  count65: number,
  magi: number,
  calendarYear: number,
  priceShift: PriceShift,
  items: ItemizedYear | undefined,
): number {
  if (items !== undefined) return yearDeduction(filing, count65, magi, calendarYear, priceShift, items).total
  const year = federalYear(filing, calendarYear, priceShift)
  const std = year.table.standardDeduction
  const age65 = year.table.age65Addition * count65
  return (std + age65) * year.scale + seniorBonusFor(filing, count65, magi, calendarYear, priceShift)
}

/** One year's deduction for a household that enters something to itemize. */
export interface YearDeduction {
  readonly total: number
  readonly seniorBonus: number
  /** PRESENT when itemizing wins. */
  readonly itemized?: ItemizedDeduction
  /** The gifts deducted beside the standard deduction; $0 when itemizing wins. */
  readonly nonItemizerGiving: number
}

/** The larger of the two deductions a return may take (IRC §63(e)): the standard deduction with the age-65 addition and the
 *  non-itemizer's gifts, or the itemized total. The senior bonus stands beside either (§63(d) leaves it out of the itemized
 *  deductions), so it moves neither side of the choice. A tie takes the standard deduction. */
export function yearDeduction(
  filing: FilingStatus,
  count65: number,
  magi: number,
  calendarYear: number,
  priceShift: PriceShift,
  items: ItemizedYear,
): YearDeduction {
  const seniorBonus = seniorBonusFor(filing, count65, magi, calendarYear, priceShift)
  const year = federalYear(filing, calendarYear, priceShift)
  const gifts = nonItemizerGiving(items.giving, filing, calendarYear, priceShift)
  const standard = (year.table.standardDeduction + year.table.age65Addition * count65) * year.scale + gifts
  // The top bracket starts where the last closed band ends.
  const itemized = itemizedDeduction(items, magi, seniorBonus, year.tops[year.tops.length - 2]!, calendarYear, priceShift)
  return itemized.total > standard
    ? { total: itemized.total + seniorBonus, seniorBonus, itemized, nonItemizerGiving: 0 }
    : { total: standard + seniorBonus, seniorBonus, nonItemizerGiving: gifts }
}

/** A figure the year's deduction never passes at any income: what a rail search bounds itself by. With nothing to itemize it
 *  is the stack at MAGI 0 (the senior bonus only phases down as income rises). Gifts can also deduct more as income rises (the
 *  60% limit), so an itemizer's bound adds the most either choice can add. */
export function deductionCeiling(filing: FilingStatus, count65: number, calendarYear: number, priceShift: PriceShift, items: ItemizedYear | undefined): number {
  const atZero = deductionStack(filing, count65, 0, calendarYear, priceShift, undefined)
  if (items === undefined) return atZero
  return atZero + Math.max(nonItemizerGiving(items.giving, filing, calendarYear, priceShift), itemizedCeiling(items, calendarYear, priceShift))
}

/**
 * Ordinary-income tax (M3): the deduction stack subtracted from ordinary income, then the
 * progressive brackets. In M3 MAGI = ordinary income (Social-Security inclusion, cap-gains,
 * and tax-exempt interest enter MAGI in M4/M5). Roth and taxable-basis withdrawals are NOT
 * ordinary income here — only the pre-tax distribution (withdrawals + RMD) is taxed.
 * `calendarYear` is the sim year's calendar (windows the senior bonus).
 */
export function ordinaryIncomeTax(
  ordinaryIncome: number,
  filing: FilingStatus,
  count65: number,
  calendarYear: number,
  priceShift: PriceShift,
): number {
  const taxable = Math.max(0, ordinaryIncome - deductionStack(filing, count65, ordinaryIncome, calendarYear, priceShift, undefined))
  return progressiveOrdinaryTax(taxable, federalYear(filing, calendarYear, priceShift))
}

// =========================================================================
// Social Security provisional-income taxation (M4) — IRS Pub 915 Worksheet 1.
// A CONTINUOUS, non-decreasing, piecewise-linear function of provisional income;
// that smoothness is what keeps the gross-up fixed point (taxOverlay.ts) well-behaved
// when the SS layer is folded in. Reads the FROZEN, un-indexed thresholds from the
// canonical constants (MFJ 32k/44k, single 25k/34k) — never inlined here — and DEFLATES
// them to the sim year's real dollars (priceIndex.ts): the statute froze the NOMINAL
// line, and the engine's income is REAL, so the line the engine compares against must fall
// every year exactly as the law's does. Holding it flat in real dollars had indexed what
// Congress froze — fewer benefit dollars taxed in every later year than the law taxes
// (the Tier 0 filed 2026-09-24; rosy, growing with the horizon).
// =========================================================================

/**
 * The taxable portion of a Social-Security benefit (IRS Pub 915 Worksheet 1).
 *
 * `otherIncomeExclSS` is AGI EXCLUDING Social Security (plus tax-exempt interest — 0 in
 * M4 scope); provisional income = that + 50% of the benefit. The result is the LESSER of
 * the worksheet's tiered inclusion (50% of the excess over the first threshold, then 85%
 * of the excess over the second) and the hard 85%-of-benefit ceiling. It is monotone
 * non-decreasing AND continuous in `otherIncomeExclSS` (the band kinks at the two
 * thresholds and the two `Math.min` caps are continuous joins) — the property the
 * gross-up contraction rests on; deflating both thresholds by one positive factor keeps
 * every kink a continuous join, so the property survives the deflation (pinned).
 *
 * `calendarYear` is the sim year's calendar (`startCalendarYear + t`). The two nominal
 * thresholds are divided by `cumulativePriceIndex(calendarYear)` — the identity at and
 * before the trend table's anchor year, so year 0 of every plan built in the anchor year
 * prices the statute's own figures; each later year prices a lower REAL line. Above the
 * 85 %-of-benefit ceiling the deflation changes nothing (the cap, not the line, binds).
 *
 * SCOPE (M4): "other income" is the pre-tax distribution only; capital-gains / taxable-
 * basis realizations enter provisional in M5. The MFS-lived-with-spouse flat-85% rule is
 * out of scope — this couple files MFJ, then single after the first death (M6).
 *
 * Verified against the published Pub 915 Worksheet 1 filled-in example to the dollar
 * (DND/012): MFJ provisional 87k on a 40k benefit → 34,000 taxable (the 85% cap binds).
 */
export function taxableSocialSecurity(
  otherIncomeExclSS: number,
  ssBenefit: number,
  filing: FilingStatus,
  calendarYear: number,
  priceShift: PriceShift,
): number {
  if (!Number.isInteger(calendarYear)) {
    // NaN would make the index lookup throw only AFTER the ssBenefit early-return let a
    // zero-benefit year through — check first, so a desynced caller fails on its first call.
    throw new Error(`[taxCore] calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  if (ssBenefit <= 0) return 0
  const half = ssBenefit * 0.5
  const provisional = otherIncomeExclSS + half
  const nominal = filing === 'mfj' ? ssProvisionalThresholds.value.mfj : ssProvisionalThresholds.value.single
  // The statute's NOMINAL lines in the sim year's REAL dollars (one index, one home).
  const priceLevel = cumulativePriceIndex(calendarYear, priceShift)
  const base1 = nominal.fiftyPctOver / priceLevel
  const base2 = nominal.eightyFivePctOver / priceLevel
  if (provisional <= base1) return 0
  if (provisional <= base2) return Math.min(half, 0.5 * (provisional - base1))
  // 85% tier: the 50%-band contribution is capped at 50% of the band width (base2 − base1),
  // then 85% of the excess over base2 — all bounded by the 85%-of-benefit ceiling.
  const fiftyBand = Math.min(half, 0.5 * (base2 - base1))
  return Math.min(0.85 * ssBenefit, fiftyBand + 0.85 * (provisional - base2))
}

// =========================================================================
// Long-term capital-gains / qualified-dividend taxation (M5) — IRS §1(h).
// The preferential 0/15/20% schedule STACKED on ordinary taxable income: the ordinary
// brackets fill first, then the gain sits on top, so the gain's rate keys off TOTAL
// taxable income (ordinary + gain), never the gain alone. The two band ceilings come
// from the canonical constant; the 0/15/20 RATES are STRUCTURAL §1(h) — the same role
// the `rate` field plays in the ordinary bracket table — and are part of
// CapitalGainsRateBreakpoints' documented contract ("20% applies above fifteenRateUpTo"),
// so they live here as structural law, not as separate dated figures (they are not
// inflation-indexed; only the breakpoints are dated values, chained-indexed like the brackets).
// =========================================================================

const CG_FIFTEEN_RATE = 0.15
const CG_TWENTY_RATE = 0.2

/**
 * The preferential tax on `gainSubjectToTax` of long-term capital gain / qualified dividends,
 * STACKED on `ordinaryTaxableIncome` (§1(h)). The gain occupies the band
 * `(ordinaryTaxableIncome, ordinaryTaxableIncome + gain]`: the portion up to the 0%-band ceiling
 * is untaxed, the portion up to the 15%-band ceiling is 15%, the rest 20%. The rate is a function
 * of TOTAL taxable income, never the gain in isolation — large RMDs + SS + conversions can push a
 * small gain past the 0% ceiling. Both ceilings are `calendarYear`'s, in the run's frame ({@link bracketsFor}'s rule).
 *
 * `gainSubjectToTax` is the gain AFTER any unused deduction has sheltered it (see
 * {@link ordinaryPlusCapitalGainsTax}). It is floored at 0: a loss is never a negative tax. A loss carried over from past
 * years comes off the gain and the ordinary income before this is called (`capitalLoss.ts`).
 */
export function capitalGainsTax(
  gainSubjectToTax: number,
  ordinaryTaxableIncome: number,
  filing: FilingStatus,
  calendarYear: number,
  priceShift: PriceShift,
): number {
  const gain = Math.max(0, gainSubjectToTax)
  if (gain <= 0) return 0
  const base = Math.max(0, ordinaryTaxableIncome)
  const { zeroRateUpTo, fifteenRateUpTo } = federalYear(filing, calendarYear, priceShift)
  const top = base + gain
  // The gain dollars sitting in each preferential band (stacked above ordinary taxable income).
  const at15 = Math.max(0, Math.min(top, fifteenRateUpTo) - Math.max(base, zeroRateUpTo))
  const at20 = Math.max(0, top - Math.max(base, fifteenRateUpTo))
  return CG_FIFTEEN_RATE * at15 + CG_TWENTY_RATE * at20
}

/** The MAGI the deduction stack reads (the senior bonus's phase-out): the ordinary income (taxable Social
 *  Security already in it) plus the realized gain, floored at 0 — the ONE home of that rule, read by
 *  {@link ordinaryPlusCapitalGainsTax} and by `taxOverlay.workingYearLawSteps` (whether a working year's
 *  tax carried the bonus; insight 081). */
export function federalMagi(ordinaryIncome: number, realizedGain: number): number {
  return ordinaryIncome + Math.max(0, realizedGain)
}

// =========================================================================
// The net-investment-income tax (IRC §1411; the surtax build's U3, `docs/plans/features/niit-surtax-build-spec.md`
// KTD1/KTD2) — Form 8960 lines 12 to 17: 3.8% of the SMALLER of the year's net investment income and its MAGI over
// the filing's line, never below 0. The line is FROZEN nominal (§1411(b), no indexing clause), so it divides by the
// engine's one price index for the calendar year: the MAGI it meets is that same year's (architecture §7.1's frozen-
// figure rule, as for §86 and the Additional Medicare Tax). Never intake's household deflator: that frame belongs to
// figures the household types (the home-sale exclusion's price paid).
// =========================================================================

/** Form 8960 line 14 in the calendar year's real dollars: the filing's statute line ($250,000 joint, $200,000 single,
 *  read from `niit`, never re-typed) over `cumulativePriceIndex(calendarYear)` — the statute's figure at and before the
 *  index's anchor year, a lower real line every year after. The ONE home of the line, read only by
 *  `netInvestmentIncomeTax` below (the health tile reaches it through that pricer, the surtax build's U4). THROWS on a
 *  non-integer calendar year. */
export function netInvestmentIncomeTaxLine(filing: FilingStatus, calendarYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(calendarYear)) {
    throw new Error(`[taxCore] calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  const n = niit.value
  return (filing === 'mfj' ? n.thresholdMfj : n.thresholdSingle) / cumulativePriceIndex(calendarYear, priceShift)
}

/**
 * The 3.8% surtax on net investment income (Form 8960 lines 12 to 17): `rate × max(0, min(investmentIncome, magi −
 * line))`. `investmentIncome` is line 12 (Part II's allocable deductions are not modeled — gloomy, R10); `magi` is
 * line 13, the year's AGI. Below the line it returns +0 exactly (`Math.max(0, ·)` never yields −0), so a caller that
 * adds it only when positive keeps every bit of a run that never crosses the line (R6, KTD2).
 *
 * THROWS on a non-finite or negative investment income: a NaN would fail the `> 0` add and read a silent $0 (insight
 * 010), and no producer can hand a negative one (every source is floored or validated ≥ 0 upstream).
 */
export function netInvestmentIncomeTax(
  investmentIncome: number,
  magi: number,
  filing: FilingStatus,
  calendarYear: number,
  priceShift: PriceShift,
): number {
  if (!(Number.isFinite(investmentIncome) && investmentIncome >= 0)) {
    throw new Error(`[taxCore] the year's investment income must be finite and ≥ 0 (got ${investmentIncome}) — insights 008/010; burned/062`)
  }
  return niit.value.rate * Math.max(0, Math.min(investmentIncome, magi - netInvestmentIncomeTaxLine(filing, calendarYear, priceShift)))
}

/**
 * The full per-year federal tax (M5): progressive ordinary tax on the deduction-reduced ordinary
 * income PLUS the preferential cap-gains tax on the realized gain stacked on top PLUS (the surtax
 * build's U3) the 3.8% net-investment-income tax.
 *
 * Two subtleties the naive form gets wrong (both calm-but-wrong in this tool's CENTRAL regimes):
 *   1. The deduction stack is computed on the gain-INCLUSIVE MAGI — a realized gain is in AGI, so
 *      it phases out the senior bonus. (The gain is still taxed at preferential rates, never folded
 *      into the ordinary bracket base.)
 *   2. Any deduction left UNUSED by ordinary income shelters the gain (the QDCGT-worksheet effect):
 *      a low-ordinary-income retiree living off a brokerage realizes gain into the 0% band. So the
 *      gain's taxable portion is `max(0, realizedGain − max(0, deduction − ordinaryIncome))`.
 *
 * THE SURTAX (KTD2, KTD3): `investmentIncome` is REQUIRED, so every caller states the year's net investment income
 * as its own term — never derived from `realizedGain` (a rental is investment income in the ordinary argument; an
 * IRA draw is ordinary and never investment income). Its MAGI is this function's own {@link federalMagi}, and the
 * leftover deduction that shelters the gain never shelters investment income (Form 8960 line 12 takes no standard
 * deduction). The surtax is added LAST and only when positive, so below the line the total keeps its bits: the sum
 * above is never −0 (`progressiveOrdinaryTax` returns a literal 0 and `capitalGainsTax` floors through `Math.max`).
 * Rejected: an optional argument defaulting to 0 (a forgotten caller compiles and reads calm), and a bolt-on after the
 * gross-up (ACA-MAGI would come from a gross without the surtax — rosy).
 *
 * With `realizedGain = 0` and `investmentIncome = 0` this is byte-identical to {@link ordinaryIncomeTax} (MAGI =
 * ordinary income, nothing to shelter, stack or surtax), so an overlay year with no taxable-bucket realization and no
 * investment income reduces EXACTLY to the M3/M4 fixed point.
 *
 * HIGHER TAXES (the engine-stresses plan's KTD5): `rateFactor`, present only on a stress copy (`SimulationParams.
 * taxRateFactor`), multiplies every rate here — each ordinary band's, both long-term gain rates and the surtax's. Each
 * piece is a rate times a base the factor never touches (the band widths, the gain in each band, the surtax's smaller
 * of investment income and MAGI over the line), so scaling the sum scales every rate at once, with every edge, deduction
 * and line where it was. ABSENT ⇒ the sum as before, untouched.
 *
 * `items`: {@link deductionStack}'s, the year's state income tax inside it.
 */
export function ordinaryPlusCapitalGainsTax(
  ordinaryIncome: number,
  realizedGain: number,
  investmentIncome: number,
  filing: FilingStatus,
  count65: number,
  calendarYear: number,
  priceShift: PriceShift,
  items: ItemizedYear | undefined,
  rateFactor?: number,
): number {
  const gain = Math.max(0, realizedGain)
  const magi = federalMagi(ordinaryIncome, realizedGain)
  const deduction = deductionStack(filing, count65, magi, calendarYear, priceShift, items)
  const ordinaryTaxable = Math.max(0, ordinaryIncome - deduction)
  const leftoverDeduction = Math.max(0, deduction - ordinaryIncome)
  const gainTaxable = Math.max(0, gain - leftoverDeduction)
  const regular = progressiveOrdinaryTax(ordinaryTaxable, federalYear(filing, calendarYear, priceShift)) + capitalGainsTax(gainTaxable, ordinaryTaxable, filing, calendarYear, priceShift)
  const surtax = netInvestmentIncomeTax(investmentIncome, magi, filing, calendarYear, priceShift)
  const tax = surtax > 0 ? regular + surtax : regular
  return rateFactor === undefined ? tax : tax * rateFactor
}

/** One federal return in its parts: {@link ordinaryPlusCapitalGainsTax}'s own terms, kept apart. */
export interface FederalTaxParts {
  /** Ordinary income plus the gain, floored as {@link federalMagi} does: Form 1040's adjusted gross income. */
  readonly agi: number
  /** The whole deduction (standard and the age-65 addition, or the itemized total; and the senior bonus). */
  readonly deduction: number
  /** The senior bonus inside {@link deduction}. */
  readonly seniorBonus: number
  /** The itemized deductions, PRESENT when they won. */
  readonly itemized?: ItemizedDeduction
  /** The gifts deducted beside the standard deduction, PRESENT when above $0. */
  readonly nonItemizerGiving?: number
  readonly ordinaryTaxable: number
  /** The gain left after any deduction the ordinary income did not use. */
  readonly gainTaxable: number
  readonly ordinaryTax: number
  readonly gainsTax: number
  /** The 3.8% tax on net investment income. */
  readonly surtax: number
}

/** {@link ordinaryPlusCapitalGainsTax} for the same arguments, its parts instead of its sum (the year table's split). The
 *  three taxes add up to it (float dust apart); keep the two bodies in step. For the ledger's one path alone: the
 *  gross-up calls the number, never this. `rateFactor` is REQUIRED here (undefined on a plan's own run), so a caller
 *  cannot forget a stress copy's (insight 212). */
export function federalTaxParts(
  ordinaryIncome: number,
  realizedGain: number,
  investmentIncome: number,
  filing: FilingStatus,
  count65: number,
  calendarYear: number,
  priceShift: PriceShift,
  items: ItemizedYear | undefined,
  rateFactor: number | undefined,
): FederalTaxParts {
  const gain = Math.max(0, realizedGain)
  const agi = federalMagi(ordinaryIncome, realizedGain)
  const chosen = items === undefined ? undefined : yearDeduction(filing, count65, agi, calendarYear, priceShift, items)
  const deduction = chosen === undefined ? deductionStack(filing, count65, agi, calendarYear, priceShift, undefined) : chosen.total
  const ordinaryTaxable = Math.max(0, ordinaryIncome - deduction)
  const gainTaxable = Math.max(0, gain - Math.max(0, deduction - ordinaryIncome))
  const factor = rateFactor ?? 1
  return {
    agi,
    deduction,
    seniorBonus: seniorBonusFor(filing, count65, agi, calendarYear, priceShift),
    ...(chosen?.itemized !== undefined ? { itemized: chosen.itemized } : {}),
    ...(chosen !== undefined && chosen.nonItemizerGiving > 0 ? { nonItemizerGiving: chosen.nonItemizerGiving } : {}),
    ordinaryTaxable,
    gainTaxable,
    ordinaryTax: progressiveOrdinaryTax(ordinaryTaxable, federalYear(filing, calendarYear, priceShift)) * factor,
    gainsTax: capitalGainsTax(gainTaxable, ordinaryTaxable, filing, calendarYear, priceShift) * factor,
    surtax: netInvestmentIncomeTax(investmentIncome, agi, filing, calendarYear, priceShift) * factor,
  }
}

/** The ordinary TAXABLE income {@link ordinaryPlusCapitalGainsTax} computes for the same arguments — its own
 *  `ordinaryTaxable`: ordinary income less the deduction stack at the federal MAGI (a long-term gain stacks above the
 *  ordinary brackets, so it lifts only the deduction's MAGI). The figure a bracket top compares (gap 6's KTD5). Its
 *  first three lines, verbatim and in the same order: keep the two in step. */
export function ordinaryTaxableIncome(
  ordinaryIncome: number,
  realizedGain: number,
  filing: FilingStatus,
  count65: number,
  calendarYear: number,
  priceShift: PriceShift,
  items: ItemizedYear | undefined,
): number {
  const magi = federalMagi(ordinaryIncome, realizedGain)
  const deduction = deductionStack(filing, count65, magi, calendarYear, priceShift, items)
  return Math.max(0, ordinaryIncome - deduction)
}
