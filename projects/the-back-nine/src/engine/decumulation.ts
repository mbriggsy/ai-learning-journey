/**
 * The ONE per-year decumulation update (cross-cutting contract #3).
 *
 * Both the historical backtest (historical.ts, fixed return sequences) and the Monte
 * Carlo spine (simulate.ts, sampled returns) run decumulation through THIS function —
 * so the within-year order of operations (withdraw vs apply-return vs rebalance) is
 * shared by construction and can NEVER drift between the validated spine and an
 * overlay. Everything upstream — the earned-income bridge (nets the withdrawal
 * down), the U2 tax overlay + U3 health overlay (gross it up) — is a deterministic
 * transform of the cash-flow term fed into `stepYear`; none reorder the update or
 * draw randomness here.
 *
 * Pure: no entropy/clock/environment. Returns flow in as arguments (the normals are
 * generated once, in a dimension-only order, by simulate.ts).
 */
import { openingSavings } from '@engine/sequencing'
import { rulePassNet, rulePassSettle, ruleYearReturn, type RuleLoop } from '@engine/spendingRule'
import { NEVER_DEPLETED, type DepletionYear, type StockShock } from '@shared/model'

/** Per-asset REAL balances carried year-to-year. In P1 the "portfolio" is a single
 *  pool split only by asset (stock/bond); U2 adds per-account buckets that SHARE
 *  these same returns (contract #2) and differ only in tax treatment. */
export interface PortfolioState {
  readonly stock: number
  readonly bond: number
}

export const totalValue = (s: PortfolioState): number => s.stock + s.bond

/** The result of one year's update. */
export interface StepResult {
  readonly state: PortfolioState
  /** True iff the net withdrawal could not be funded this year (the portfolio hit
   *  zero). Once true the caller stops drawing — balances stay at zero. */
  readonly depleted: boolean
  /** The portfolio total AFTER withdraw → rebalance → grow but BEFORE the end-of-year
   *  contribution credit (C2 §2c). The tax overlay's bucket-scale MUST read THIS, never
   *  `totalValue(state)`: scaling buckets by the credit-inclusive total would smear the
   *  contribution pro-rata across every bucket (an asset-location violation) instead of
   *  crediting its named destination. Equal to `totalValue(state)` exactly when the
   *  contribution is 0 (the reduce-to-spine condition); 0 on a depleted year. */
  readonly growthOnlyTotal: number
}

/**
 * One year of decumulation. PINNED order (contract #3):
 *   1. take the (already-net) withdrawal from the total,
 *   2. rebalance the post-withdrawal total to the target stock weight,
 *   3. apply that year's real returns per asset,
 *   4. credit the year's contribution END-OF-YEAR, at face value (C2 §2).
 *
 * `netWithdrawal` is the cash actually needed AFTER the bridge nets it down and the
 * overlays gross it up — `stepYear` never sees spending, taxes, or premiums, only the
 * single net number. If it exceeds the portfolio, the year depletes (balances → 0).
 *
 * `contribution` is the accumulation plan's signed inflow term (C2). stepYear is the ONE
 * owner of the crediting convention (contract #3 — the order can never drift between the
 * spine and an overlay): the contribution is credited AFTER the return step, so a
 * contributed dollar earns NO growth in its arrival year. Its lean is a PER-PATH fact, never
 * one direction (insight 194, which refuted this docblock's old "never optimistic"): real
 * payroll contributions arrive across the year (~half a year of growth), so end-of-year
 * crediting reads LOW on a path whose arrival-year return is positive, and on a path whose
 * year's draw empties savings before the dollar lands (it is forfeited, below); it reads
 * HIGH on a path whose arrival-year return is negative, where the dollar skips that year's
 * loss. Low on average (the mean return is positive), which is why it was chosen over
 * full-year crediting (the start-of-year mirror), whose lean is high on every rising year
 * (an earlier reported work-optional date, the calm-but-wrong-OPTIMISTIC sin, R25); gap 5's
 * KTD3 measures both directions for a one-time inflow. A DEPLETED year credits NOTHING — the path forfeits
 * the arrival-year contribution along with all later ones (defined conservative outcome,
 * C2 §2: depletion is the per-path grammar; `indeterminate` stays input-failure-only).
 * At `contribution = 0` every added operation is an exact IEEE no-op (`0 × w = 0`,
 * `x + 0 = x`), so the pre-C2 paths are byte-identical by construction.
 */
export function stepYear(
  state: PortfolioState,
  realStockReturn: number,
  realBondReturn: number,
  netWithdrawal: number,
  stockWeight: number,
  contribution: number = 0,
): StepResult {
  const afterWithdrawal = totalValue(state) - netWithdrawal
  if (afterWithdrawal <= 0) {
    return { state: { stock: 0, bond: 0 }, depleted: true, growthOnlyTotal: 0 }
  }
  const stock = stockWeight * afterWithdrawal
  const bond = afterWithdrawal - stock // exact complement (no second multiply drift)
  const grownStock = stock * (1 + realStockReturn)
  const grownBond = bond * (1 + realBondReturn)
  return {
    state: {
      // The end-of-year credit, split at the target weight (next year's rebalance reads
      // only the total, so the split is presentational — the TOTAL carries the contract).
      stock: grownStock + contribution * stockWeight,
      bond: grownBond + contribution * (1 - stockWeight),
    },
    depleted: false,
    growthOnlyTotal: grownStock + grownBond,
  }
}

/** The drop a stock shock lands at the opening of sim year `t` ({@link SimulationParams.stockShocks}), or undefined where
 *  none does (`validateParams` holds each year to one entry). */
export function stockDropAt(shocks: readonly StockShock[], t: number): number | undefined {
  for (const s of shocks) if (s.year === t) return s.drop
  return undefined
}

/**
 * The engine-stresses plan's KTD3, part 1: the state at the OPENING of a shock year, its stocks fallen by `drop` and its
 * bonds as they were. The one formula both year loops call at the top of the year, after the reads of the prior year-end
 * (a required withdrawal is figured on the December 31 balance) and before anything that reads this year's balances (the
 * yield's opening balance, a conversion, the withdrawal), so the order can't drift between the spine and the overlay
 * (`stepYear`'s contract #3). Part 2, the year's stock return set to a nominal 0 (a real 1/(1 + i + s) − 1), is formed where
 * the returns are (`simulate`).
 */
export function droppedState(state: PortfolioState, drop: number): PortfolioState {
  return { stock: state.stock * (1 - drop), bond: state.bond }
}

/**
 * The mix that shifts: a by-year stock share must cover every year the loop can reach, checked ONCE before the loop by
 * both year loops (the spine's and the overlay's), so a year's read is a plain indexed read. `validateParams` holds a
 * run's list to the run's whole horizon; this is the direct caller's guard. Absent ⇒ nothing to check.
 */
export function checkStockWeightByYear(stockWeightByYear: readonly number[] | undefined, horizon: number): void {
  if (stockWeightByYear !== undefined && stockWeightByYear.length < horizon) {
    throw new Error(`[decumulation] stockWeightByYear holds ${stockWeightByYear.length} years; the run has ${horizon}`)
  }
}

/** The outcome of running a full decumulation path. */
export interface DecumulationResult {
  /** Real portfolio value at the end of the horizon (0 if it depleted). */
  readonly terminalReal: number
  /** Absolute year index at which the portfolio first depleted, or
   *  {@link NEVER_DEPLETED} if it survived the whole horizon. */
  readonly depletionYear: DepletionYear
}

/**
 * Run a decumulation path: one {@link stepYear} per year, fed the real (stock, bond)
 * returns and the already-net withdrawal for that absolute year. The three arrays are
 * indexed by ABSOLUTE year and must each cover the horizon; running out of data ends
 * the path (the data length is the horizon — never a silent 0-return year). After
 * depletion the portfolio stays at zero.
 *
 * `contributions` (C2, appended AFTER `stockWeight` — never inserted before it, which
 * would silently re-bind every existing call's `stockWeight` argument) is the optional
 * per-year signed inflow stream, indexed by ABSOLUTE year like the others but AUXILIARY:
 * a missing/short entry is a 0-inflow year (`?? 0`), NEVER the end of data — the
 * returns/withdrawals arrays alone govern the horizon (the same auxiliary-stream
 * convention as the overlay's `ssBenefits`/`conversions`). ABSENT ⇒ zero inflow every
 * year ⇒ byte-identical to the pre-C2 path (the reduce-to-spine condition).
 *
 * `balancesOut` (U6/U7 band fan — appended LAST for the same arg-stability reason) is an
 * optional sink the caller passes to OBSERVE the per-year portfolio total: each iterated
 * year pushes `totalValue(state)` AFTER that year's `stepYear` (so index t = the value at
 * the END of sim-year t; the depletion year pushes exactly $0 — the ruin floor records
 * itself). It is a PURE OBSERVATION — writing to an injected array changes no computation,
 * so a run WITH the sink is byte-identical to one without it (the reduce-to-spine fan guard).
 * Years AFTER depletion are not iterated (the loop breaks); the caller fills those alive-but-
 * broke years as $0 from the path's own horizon (it knows the couple's death year; this
 * function does not). ABSENT ⇒ no observation, the pre-fan path verbatim.
 *
 * `stockShocks` (the engine-stresses plan's KTD3, appended LAST for the same reason): each shock year opens with
 * {@link droppedState} before its `stepYear`. The caller has already set that year's stock return to a nominal 0 (part 2). ABSENT ⇒
 * no drop code runs: the pre-U3 path verbatim.
 *
 * `rule` (map gap 9, the reacting-spending plan's KTD2, appended LAST for the same reason): `record` makes this the
 * ENTERED pass that writes each year's net withdrawal (the spine's watched dollars) and year-end credit for the rule's
 * pass, an observation it never reads; `pass` makes this the RULE'S pass, whose year net is formed after the drop and
 * before `stepYear` reads it (`rulePassNet`), and whose funded year is settled after the growth (`rulePassSettle`).
 * ABSENT ⇒ no rule code runs: the year's net is the literal read, the pre-U2 path verbatim.
 *
 * `stockWeightByYear` (the mix that shifts, appended LAST for the same reason): the stock share each year's `stepYear`
 * rebalances to, indexed by ABSOLUTE year. It must cover the horizon (a short list THROWS: a missing year is never
 * read as a share), and its entry 0 is `stockWeight`, which `initial` was split at. ABSENT ⇒ every year reads
 * `stockWeight`, the same number in the same expressions: the pre-path run verbatim.
 */
export function runDecumulation(
  initial: PortfolioState,
  realStockReturns: readonly number[],
  realBondReturns: readonly number[],
  netWithdrawals: readonly number[],
  stockWeight: number,
  contributions?: readonly number[],
  balancesOut?: number[],
  stockShocks?: readonly StockShock[],
  rule?: RuleLoop,
  stockWeightByYear?: readonly number[],
): DecumulationResult {
  let state = initial
  let depletionYear: DepletionYear = NEVER_DEPLETED
  const horizon = netWithdrawals.length
  checkStockWeightByYear(stockWeightByYear, horizon)
  const rulePass = rule?.pass
  const ruleRecord = rule?.record

  for (let t = 0; t < horizon; t++) {
    const rs = realStockReturns[t]
    const rb = realBondReturns[t]
    const w = netWithdrawals[t]
    // Aligned-length contract: a missing entry is the end of data, not a 0 year.
    if (rs === undefined || rb === undefined || w === undefined) break

    // The rule's pass reads the year's return through the drop (KTD5, R5h), and starts
    // its on-track line on the savings before a drop in its first year, so it keeps the total before it.
    const totalBeforeDrop = rulePass !== undefined ? totalValue(state) : 0
    if (stockShocks !== undefined) {
      const drop = stockDropAt(stockShocks, t)
      if (drop !== undefined) state = droppedState(state, drop)
    }
    // Map gap 9 (KTD2): the rule's pass forms its own net here, after the drop and before `stepYear` reads it; without
    // one the net IS the literal read.
    const ruleOpening = rulePass !== undefined ? openingSavings(totalValue(state), undefined) : 0
    const net = rulePass === undefined ? w : rulePassNet(rulePass, t, ruleOpening, w, totalBeforeDrop)
    if (ruleRecord !== undefined) ruleRecord.dollars[t] = w
    const yearStockWeight = stockWeightByYear === undefined ? stockWeight : stockWeightByYear[t]!
    const step = stepYear(state, rs, rb, net, yearStockWeight, contributions?.[t] ?? 0)
    state = step.state
    // Band fan (U6/U7): observe the post-step total — $0 exactly on the depletion year. Pure
    // observation; never perturbs the result (the reduce-to-spine fan byte-identity guard).
    balancesOut?.push(totalValue(state))
    if (step.depleted) {
      depletionYear = t
      break
    }
    if (ruleRecord !== undefined) ruleRecord.credits[t] = contributions?.[t] ?? 0
    if (rulePass !== undefined) {
      const shockYear = stockShocks !== undefined && stockDropAt(stockShocks, t) !== undefined
      const dropRatio = totalBeforeDrop > 0 ? ruleOpening / totalBeforeDrop : undefined
      rulePassSettle(rulePass, t, net, ruleYearReturn(yearStockWeight, rs, rb, shockYear, dropRatio))
      if (rulePass.shareRun?.year === t) break // the short run that finds a starting share: its year has settled
    }
  }

  return { terminalReal: totalValue(state), depletionYear }
}
