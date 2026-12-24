/**
 * The engine's ONE cumulative price index — the deterministic CPI path by CALENDAR year that every
 * NOMINAL-anchored figure deflates by to land in the engine's REAL (today's) dollars.
 *
 * WHY THIS EXISTS (the Social Security-thresholds Tier 0, 2026-09-24): the engine runs in real
 * dollars, so a figure the law FREEZES in nominal terms (the §86 provisional-income thresholds —
 * $32k / $44k since 1983 / 1993, never indexed) is worth LESS real every year. Holding such a figure
 * flat in real dollars is the same as indexing it — the rosy direction, growing with the horizon.
 * Every frozen-nominal figure the engine prices must divide by THIS index for its calendar year;
 * never by a hand-typed rate, never by a second index (CRN: the overlay shares one path).
 *
 * THE PATH is the Trustees' CPI-W assumption the Part B schedule already rides (`medicareCostTrend`,
 * one home): the near-term AVERAGE applied uniformly per year from the table anchor through the
 * printed table's edge, the ULTIMATE rate beyond it — the same running product
 * `buildPartBPricingSchedule` accumulates for its table years (a test pins the two equal at every
 * table year). At and before the anchor the index is 1 (nothing is deflated before the sourced path
 * begins — the Part B schedule's pre-anchor clamp, mirrored).
 *
 * THE FRAME (2026-12-23, the 2027 figures' first commit; it builds the build-year half of the register's *A plan built
 * after the price index's anchor year mixes two years' dollars…*; that entry's mirror half, below, stays open). A run's
 * real dollars are the dollars of B′ ({@link priceFrameBase}): the later
 * of the plan's build year and the path's anchor year. The household typed its figures in that year, so every law figure
 * is measured from it too: the level is 1 at and before B′ and the product of the path's rates after it. A plan built in
 * or before the anchor year reads the level it always read (B′ is the anchor). A plan built later used to read every law
 * figure in the anchor year's dollars beside figures typed in its own year's: its frozen lines sat low by the price rise
 * between the two (harsh) and its Medicare premium sat low by the same (rosy). The run's frame rides the {@link PriceShift}
 * every read already takes, so no reader can price in a second frame. Every FRESH dev seed starts in the anchor
 * year, where the two coincide; the aged vault plants (`stale` / `datestale` / `rec` / `recold` start
 * 2024, `datearrived` 2020) read index 1 through 2026 — the pre-anchor clamp, harsh, never rosy.
 *
 * A figure printed for one year (a tax table's row, the Part B anchor premium) comes into the frame through
 * {@link frameDollarsPer}, the one home of that step.
 *
 * ⚠ THE ANCHOR YEAR IS NOW EVERY OLDER PLAN'S UNIT. The frame `0` means "the anchor year's dollars", and the federal
 * tables, the wage base and the earnings-test amounts read it. Moving `medicareCostTrend.anchorYear` to a later year
 * (a later Trustees edition) would read every plan built before it one price rise wide: brackets, deduction and gains
 * lines about 2.4% rosy. A later edition keeps the anchor year, or first gives a plan built before the new anchor its
 * own frame (the register entry's 2026-12-03 mirror note). `planYearFrame.test.ts` reds if the year moves.
 *
 * Pure: a function of the calendar year and the canonical constants; reads no clock, no draw.
 * The memo is a cache of that pure function (the gross-up fixed point asks per pass, per year,
 * per path) — never state the answer depends on.
 *
 * TWO READS, TWO DOMAINS (insight 138): the index above is a LEVEL — the clamp at and before the
 * anchor is honest there (nothing is deflated before the sourced path begins). A GROWTH ratio is a
 * different read: a ratio whose base year sits in the clamped span silently deletes that span's
 * growth (the IRMAA tiers 1–4 lines ran one CPI year low that way, 1c97f55d). Growth between two
 * years goes through {@link cpiGrowth}, never through a quotient of two clamped levels.
 *
 * HIGHER INFLATION (the engine-stresses plan's KTD6.1, U6; `SimulationParams.inflationShift`): every read takes the
 * run's `priceShift`, a REQUIRED argument (never an optional one defaulting to the law's path), so typecheck lists every
 * reader and no caller can read the law's path on a stress copy. It is a {@link PriceShift}: 0, or the run's points (0
 * on a plan's own run) with the year they start after, B′ ({@link priceFrameBase}: the later of the plan's build year and the anchor
 * year). The shift is added to the rate of every calendar year AFTER B′: the build year is the plan's "now" (the household
 * typed its figures in that year's dollars), so the step into it, the one growth reads take from the year before, is the
 * price rise already behind the household and stays as sourced. So the engine's frozen lines (the §86 lines, the senior
 * bonus, both surtax lines, North Carolina's deduction, the poverty row, the top Medicare line) start losing value faster
 * in the same year intake's figures and the taxable basis do (test-pinned against `nominalDeflator`). A run without the
 * stress carries 0 points and reads the sourced rate itself (R15: for a plan built in or before the anchor year the frame
 * is the value 0, and its every level and growth is byte-identical to what it always read); a stress copy
 * of a plan built in or before the anchor year starts after the anchor, as it always has. The memo is keyed on the shift
 * value, which carries both numbers, so a stress copy and the plan's own runs in one worker, and two plans built in
 * different years, never read each other's levels.
 *
 * The shift's start was the anchor year for every plan until 2026-12-10 (the engine-stresses build's whole-file review,
 * three seats: the anchor-year residual). A plan built after the anchor year then took the shift on its own first year's
 * step too, and its frozen lines sat one shifted year low: about 2.9% at 3 points, harsher on every line but the poverty
 * row at the marketplace's 100% floor, where a year just under the true row could cross into a credit on the stressed run
 * and read cheaper than the plan.
 *
 * HIS OWN INFLATION (`SimulationParams.inflationRate`): where the household entered its own yearly inflation, that one rate
 * replaces the Trustees' in every calendar year AFTER B′, and a stress's points are added on top of it. It is its own field
 * on the {@link PriceShift}, never bent into the points, because a rate can sit below the path as well as above it. The
 * step into B′ and any before it stay as sourced: they are behind the household. Absent, nothing here changes.
 */
import { medicareCostTrend } from '@engine/constants'

/**
 * A run's price frame, the one value every price read takes: the year its dollars are in, and its higher-inflation shift.
 * `0` is the law's path in the anchor year's dollars: every run without the stress of a plan built in or before the anchor
 * year. Otherwise `after` is B′ ({@link priceFrameBase}), the year the run's dollars are in, and `points` (a fraction a
 * year, 0 on a plan's own run) is added to the rate of every calendar year after it. Built by {@link priceShiftFor} where
 * a run holds `inflationShift` beside the plan's build year, never by hand in a run path. A bare `number` does not fit it
 * on purpose: typecheck then lists every reader that has not said which year its frame starts in (insight 212).
 */
export type PriceShift =
  | 0
  | {
      readonly points: number
      readonly after: number
      /** The household's own inflation, a fraction a year, in place of the Trustees' path after `after` (the module header). */
      readonly rate?: number
    }

/** One shared value per (after, rate, points), so a memo keyed on the value itself is hit by every run that carries the
 *  same frame. `undefined` is the Trustees' path. */
const shifts = new Map<number, Map<number | undefined, Map<number, PriceShift>>>()

/**
 * The {@link PriceShift} of a run: its dollars are B′'s ({@link priceFrameBase}: the later of the plan's build year and
 * the anchor year), and its `inflationShift` (none is 0 points) starts after B′. The price rise into the build year is
 * already behind the household, so that year's step stays as sourced, in the engine's frozen lines as in intake's figures.
 * `0` where B′ is the anchor year and the run carries no shift: the frame every plan built in or before the anchor year
 * has always run in.
 *
 * `inflationRate`: the household's own inflation (`undefined`: B9's). Required, so typecheck lists every caller and none
 * can price a plan that has its own rate on B9's.
 */
export function priceShiftFor(inflationShift: number | undefined, startCalendarYear: number, inflationRate: number | undefined): PriceShift {
  const points = inflationShift ?? 0
  const after = priceFrameBase(startCalendarYear)
  if (points === 0 && inflationRate === undefined && after === medicareCostTrend.value.anchorYear) return 0
  let byRate = shifts.get(after)
  if (byRate === undefined) shifts.set(after, (byRate = new Map()))
  let byPoints = byRate.get(inflationRate)
  if (byPoints === undefined) byRate.set(inflationRate, (byPoints = new Map()))
  let shift = byPoints.get(points)
  if (shift === undefined) byPoints.set(points, (shift = Object.freeze(inflationRate === undefined ? { points, after } : { points, after, rate: inflationRate })))
  return shift
}

/** The same frame with a stress's points left off: a line that grows at the household's own rate keeps that rate under a
 *  stress, but its dollars still lose value at the plan's own inflation. `0` where the plan has none, as it always was. */
export function withoutPoints(priceShift: PriceShift): PriceShift {
  return priceShift === 0 || priceShift.rate === undefined ? 0 : priceShiftFor(undefined, priceShift.after, priceShift.rate)
}

/** The year a run's dollars are in: B′, read off its frame (the anchor year on `0`). */
export function priceFrameYear(priceShift: PriceShift): number {
  return priceShift === 0 ? medicareCostTrend.value.anchorYear : priceShift.after
}

/** The shift's points as a plain fraction (0 on the law's path), for a reader that adds them to a rate of its own (the
 *  income streams' inflation estimate), never for a price read. */
export function priceShiftPoints(priceShift: PriceShift): number {
  return priceShift === 0 ? 0 : priceShift.points
}

/** The memo of {@link cumulativePriceIndex}, one map per {@link PriceShift} value (0 is the law's path). A shift is keyed
 *  by the value itself, which carries its points and the year they start after: a stress copy and the plan's own runs in
 *  one worker, and two plans built in different years, never read each other's levels. */
const memo = new Map<PriceShift, Map<number, number>>()

/** One calendar year's CPI rate on the Trustees path: the near-term average for every year through
 *  the printed table's edge — the anchor year's OWN step included, which no run reads (the Social Security Trustees' index the average
 *  comes from starts at the anchor year) — the ultimate rate beyond it, plus the run's shift in every year after the one it starts
 *  after (the module header). The one rate both reads compound. */
function cpiRateFor(calendarYear: number, priceShift: PriceShift): number {
  const trend = medicareCostTrend.value
  // The printed table covers anchor+1 .. anchor+premiums.length (verbatim years); the near-term
  // average is the deflator for exactly those years (horizon-matched, healthOverlay's derivation).
  const tableEdge = trend.anchorYear + trend.premiums.length
  const rate = calendarYear <= tableEdge ? trend.cpiNearTermAvg : trend.cpiUltimate
  if (priceShift === 0) return rate
  return calendarYear > priceShift.after ? (priceShift.rate ?? rate) + priceShift.points : rate
}

/** Fail loud on a shift that is not a finite number: NaN would poison every level a run reads (insight 010). The range is
 *  `validateParams`' (a stress copy's only door into the engine); this guard catches a desynced direct caller. */
function assertShift(priceShift: PriceShift, where: string): void {
  if (priceShift === 0) return
  if (!Number.isFinite(priceShift.points)) {
    throw new Error(`[priceIndex] ${where}: the price shift's points must be a finite number (got ${priceShift.points})`)
  }
  if (priceShift.rate !== undefined && !(Number.isFinite(priceShift.rate) && priceShift.rate >= 0)) {
    throw new Error(`[priceIndex] ${where}: the household's own inflation must be a finite rate, 0 or more (got ${priceShift.rate})`)
  }
  if (!Number.isInteger(priceShift.after) || priceShift.after < medicareCostTrend.value.anchorYear) {
    throw new Error(
      `[priceIndex] ${where}: a price shift starts after an integer year at or past the anchor year (got ${priceShift.after}; build it with priceShiftFor)`,
    )
  }
}

/** The cumulative price level of `calendarYear` relative to the year the run's dollars are in ({@link priceFrameYear}: 1
 *  at and before it; > 1 after). Divide a NOMINAL figure of that calendar year by it to get the run's real dollars.
 *  `priceShift`: the run's frame (0 for a plan built in or before the anchor year, without the stress; the module header). */
export function cumulativePriceIndex(calendarYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(calendarYear)) {
    // NaN would compare false against every year and silently return the identity — an
    // undeflated threshold in every sim year (insight 010's shape; fail loud instead).
    throw new Error(`[priceIndex] calendarYear must be an integer calendar year (got ${calendarYear})`)
  }
  assertShift(priceShift, 'cumulativePriceIndex')
  let byYear = memo.get(priceShift)
  if (byYear === undefined) memo.set(priceShift, (byYear = new Map()))
  const cached = byYear.get(calendarYear)
  if (cached !== undefined) return cached
  const base = priceFrameYear(priceShift)
  let index = 1
  for (let y = base + 1; y <= calendarYear; y++) index *= 1 + cpiRateFor(y, priceShift)
  if (!(Number.isFinite(index) && index >= 1)) {
    throw new Error(`[priceIndex] non-finite or sub-unity index at calendar ${calendarYear} (${index}) — refusing (burned/062)`)
  }
  byYear.set(calendarYear, index)
  return index
}

/**
 * Prices' GROWTH from calendar year `fromYear` to `toYear` on the same Trustees path — UNCLAMPED: the
 * product of (1 + rate) over every year in (fromYear, toYear]. Equal to index(toYear) ÷ index(fromYear)
 * wherever both sit at or after the anchor (test-pinned); it differs from that quotient exactly where
 * the quotient is wrong — a base one year before the anchor, whose step INTO the anchor year the
 * clamped level would erase (insight 138).
 *
 * THE DOMAIN, fail-loud: `fromYear ≥ anchor − 1` — the Trustees path prices the anchor year's own
 * step and nothing earlier; a growth over realized years before it would be FABRICATED from a
 * forecast, so it refuses (burned/062), never a quiet 1. `toYear ≥ fromYear` — a backward read is a
 * caller's frame error, not a deflation. `priceShift`: the run's higher-inflation shift (0 without the stress).
 */
export function cpiGrowth(fromYear: number, toYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(fromYear) || !Number.isInteger(toYear)) {
    throw new Error(`[priceIndex] cpiGrowth: both years must be integer calendar years (got ${fromYear} → ${toYear})`)
  }
  assertShift(priceShift, 'cpiGrowth')
  const anchor = medicareCostTrend.value.anchorYear
  if (fromYear < anchor - 1) {
    throw new Error(
      `[priceIndex] cpiGrowth: no sourced rate before the anchor year ${anchor} — a growth from ${fromYear} would be fabricated (burned/062)`,
    )
  }
  if (toYear < fromYear) {
    throw new Error(`[priceIndex] cpiGrowth: a backward read (${fromYear} → ${toYear}) is a frame error, never a deflation`)
  }
  let growth = 1
  for (let y = fromYear + 1; y <= toYear; y++) growth *= 1 + cpiRateFor(y, priceShift)
  return growth
}

/**
 * How many of the run's dollars one dollar PRINTED FOR `tableYear` is: the step that brings a dated figure (a tax table's
 * row, the Part B anchor premium, a deposit limit) into the run's frame. Exactly 1 where the table's year is the frame's
 * own. A later table year is divided by its price level, as every frozen line is. An earlier one is carried forward to
 * the frame's year on the sourced path: those price rises are behind the household, so no shift reaches them. A figure
 * the law keeps level with prices is then held at this value in every later year; one it lets fall behind prices
 * (`taxCore`'s chained index) is shrunk from here. `cpiGrowth`'s domain holds: no table is older than the year before
 * the anchor.
 */
export function frameDollarsPer(tableYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(tableYear)) {
    throw new Error(`[priceIndex] frameDollarsPer needs an integer table year (got ${tableYear})`)
  }
  const base = priceFrameYear(priceShift)
  if (tableYear === base) return 1
  return tableYear > base ? 1 / cumulativePriceIndex(tableYear, priceShift) : cpiGrowth(tableYear, base, priceShift)
}

/**
 * B′, the first year a dollar figure the household typed starts losing value with prices: the later of the plan's
 * build year and the index's anchor year. The household typed its figures in the build year's dollars, and nothing is
 * deflated before the sourced path begins, so a figure typed in or before the anchor year starts there and one typed
 * later starts in its own build year. The one home of the build-year frame: intake's `nominalDeflator` (a typed dollar
 * line) and the engine's taxable basis (the yearly yield plan's KTD1) both read it.
 */
export function priceFrameBase(startCalendarYear: number): number {
  if (!Number.isInteger(startCalendarYear)) {
    throw new Error(`[priceIndex] priceFrameBase needs an integer build year (got ${startCalendarYear})`)
  }
  return Math.max(startCalendarYear, medicareCostTrend.value.anchorYear)
}

/**
 * The price step from calendar year `calendarYear` into the next, in the frame of a plan built in `startCalendarYear`:
 * `cpiGrowth(C, C + 1)` from B′ on ({@link priceFrameBase}), and exactly 1 before it, so a caller can skip the division
 * and keep its bits. The product of the steps over a plan's years 0 .. t − 1 is intake's `nominalDeflator` of t
 * (test-pinned). A growth read, never a quotient of two clamped levels (insight 138); before B′ it never calls
 * `cpiGrowth`, whose base would fall before the sourced path for an aged plan. `priceShift`: the run's higher-inflation
 * shift (0 without the stress).
 */
export function framePriceStep(startCalendarYear: number, calendarYear: number, priceShift: PriceShift): number {
  if (!Number.isInteger(calendarYear)) {
    throw new Error(`[priceIndex] framePriceStep needs an integer calendar year (got ${calendarYear})`)
  }
  return calendarYear >= priceFrameBase(startCalendarYear) ? cpiGrowth(calendarYear, calendarYear + 1, priceShift) : 1
}
