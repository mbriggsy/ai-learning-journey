/**
 * The engine worker PROTOCOL — the WORKER-SIDE pack logic + the exposed API object,
 * kept separate from the worker bootstrap (engine.worker.ts) so it has NO
 * `Comlink.expose` side-effect and is unit-testable in a plain (non-worker)
 * environment. This module imports the compute engine (simulate/confidence) and so
 * belongs to the WORKER chunk only; the main-thread unpack lives in engineWire.ts (which
 * imports no compute), keeping the worker boundary structural.
 *
 * `Comlink.transfer` only tags the payload (no `self` access), so this module is safe to
 * import outside a worker (for tests). Engine purity (ESLint-enforced): reads NO clock,
 * entropy, or environment; the seed is INJECTED by the caller.
 */
import * as Comlink from 'comlink'
import { simulate } from '@engine/simulate'
import { summarize } from '@engine/confidence'
import { runDateSearch as sweepDateSearch, type DateSearchInput } from '@engine/dateSearch'
import { runTwoArm } from '@engine/roth'
import { solveSpend } from '@engine/spendSolve'
import type { DateSearchTier, NamedFuture, SimulationParams, SpendingRuleReading, TwoArmControl } from '@shared/model'
import type { DateSearchWire, EngineWire, SolveArmWire, SolveWire, SpendingRuleWire, SpendSolveWire, TwoArmWire } from '@engine/engineWire'
import { copyAfterRunOut, copyLimitsMet } from '@engine/engineWire'
import { solveWithMint, solveWithMintSteps, type SolvePayload, type SolveRequest } from '@engine/solver/solveEntry'
import type { SolveArm } from '@engine/solver/solve'
import { evaluateCall, runEvalAsync, type EvalCall } from '@engine/validation/evalSteps'
import { poolEvaluator, PoolTransportError, type PoolLane, type TaskReply } from '@engine/validation/evalPool'

// Re-export the wire contract so worker-side code has one import surface.
export type { ResolvedWire, EngineWire, EngineResult, DateSearchWire, DateSearchResult, TwoArmWire, TwoArmResult, SolveWire, SolveResultView, SpendSolveWire } from '@engine/engineWire'
export { fromWire, dateSearchFromWire, twoArmFromWire, solveFromWire } from '@engine/engineWire'

/** What a `run` may opt into: the observation surfaces, and the year-by-year table's one named future with
 *  its ledger rows (workbench plan U2–U3; `simulate`'s options of the same names). */
export interface RunOptions {
  readonly bandFan?: boolean
  readonly survivorConditioned?: boolean | 'both-tracks'
  readonly healthReadout?: boolean
  readonly namedFuture?: NamedFuture
  readonly ledgerRows?: boolean
  /** The pass the rows record (`simulate`'s option): 'rule' is a spending rule's own pass (map gap 9, KTD8). */
  readonly ledgerTrack?: 'full' | 'floor' | 'rule'
}

/** PACK a spending rule's reading (map gap 9, KTD7) field by field: each array as a typed-array buffer (the unpack is
 *  `ruleFromWire`), the unread shape as its three plain fields. */
export function ruleToWire(reading: SpendingRuleReading): SpendingRuleWire {
  if ('unread' in reading) return { unread: true, style: reading.style, reason: reading.reason }
  return {
    style: reading.style,
    survivalFraction: reading.survivalFraction,
    depletionYears: Int32Array.from(reading.depletionYears),
    lowestRatio: Float64Array.from(reading.lowestRatio),
    lowestRatioYear: Int32Array.from(reading.lowestRatioYear),
    lowestRuleLiving: Float64Array.from(reading.lowestRuleLiving),
    lowestPlanLiving: Float64Array.from(reading.lowestPlanLiving),
    lowestAtLimit: Int32Array.from(reading.lowestAtLimit),
    lowestAlone: Int32Array.from(reading.lowestAlone),
    yearOnLimit: Int32Array.from(reading.yearOnLimit),
    yearsOnLimit: Int32Array.from(reading.yearsOnLimit),
    yearBelowPlan: Int32Array.from(reading.yearBelowPlan),
    ranOutPastCutAge: Int32Array.from(reading.ranOutPastCutAge),
    cuts: Int32Array.from(reading.cuts),
    cutsStoppedWhole: Int32Array.from(reading.cutsStoppedWhole),
    raises: Int32Array.from(reading.raises),
    skips: Int32Array.from(reading.skips),
    yearsAtEssentials: Int32Array.from(reading.yearsAtEssentials),
    yearsAtLowerBound: Int32Array.from(reading.yearsAtLowerBound),
    yearsAtUpperBound: Int32Array.from(reading.yearsAtUpperBound),
    yearsAbovePlan: Int32Array.from(reading.yearsAbovePlan),
    cutsAfterDeath: Int32Array.from(reading.cutsAfterDeath),
    medianRatioByYear: Float64Array.from(reading.medianRatioByYear),
    livingCountByYear: Int32Array.from(reading.livingCountByYear),
    ranOutByYear: Int32Array.from(reading.ranOutByYear),
    survivorMedianRatioByYear: Float64Array.from(reading.survivorMedianRatioByYear),
    survivorCountByYear: Int32Array.from(reading.survivorCountByYear),
    survivorRanOutByYear: Int32Array.from(reading.survivorRanOutByYear),
    survivorPlanLivingByYear: Float64Array.from(reading.survivorPlanLivingByYear),
    survivorLowerLimitByYear: Float64Array.from(reading.survivorLowerLimitByYear),
    couplePlanLivingByYear: Float64Array.from(reading.couplePlanLivingByYear),
    coupleEssentialsByYear: Float64Array.from(reading.coupleEssentialsByYear),
    survivorEssentialsByYear: Float64Array.from(reading.survivorEssentialsByYear),
    // Run-level figures (pass 3c), by clone: never a buffer, so never in `ruleWireBuffers`.
    limitsMet: copyLimitsMet(reading.limitsMet),
    // Fact 3's block (the year after a run-out, KTD7), by clone the same way, absent where the reading's is.
    ...(reading.afterRunOut !== undefined ? { afterRunOut: copyAfterRunOut(reading.afterRunOut) } : {}),
  }
}

/** The rule reading's transferable buffers, enumerated by hand (never `Object.values`: a non-buffer field added later
 *  must not silently join a transfer). None for the unread shape. */
export function ruleWireBuffers(rule: SpendingRuleWire): ArrayBufferLike[] {
  if ('unread' in rule) return []
  return [
    rule.depletionYears.buffer,
    rule.lowestRatio.buffer,
    rule.lowestRatioYear.buffer,
    rule.lowestRuleLiving.buffer,
    rule.lowestPlanLiving.buffer,
    rule.lowestAtLimit.buffer,
    rule.lowestAlone.buffer,
    rule.yearOnLimit.buffer,
    rule.yearsOnLimit.buffer,
    rule.yearBelowPlan.buffer,
    rule.ranOutPastCutAge.buffer,
    rule.cuts.buffer,
    rule.cutsStoppedWhole.buffer,
    rule.raises.buffer,
    rule.skips.buffer,
    rule.yearsAtEssentials.buffer,
    rule.yearsAtLowerBound.buffer,
    rule.yearsAtUpperBound.buffer,
    rule.yearsAbovePlan.buffer,
    rule.cutsAfterDeath.buffer,
    rule.medianRatioByYear.buffer,
    rule.livingCountByYear.buffer,
    rule.ranOutByYear.buffer,
    rule.survivorMedianRatioByYear.buffer,
    rule.survivorCountByYear.buffer,
    rule.survivorRanOutByYear.buffer,
    rule.survivorPlanLivingByYear.buffer,
    rule.survivorLowerLimitByYear.buffer,
    rule.couplePlanLivingByYear.buffer,
    rule.coupleEssentialsByYear.buffer,
    rule.survivorEssentialsByYear.buffer,
  ]
}

/**
 * Run the engine and PACK the result into wire form. Total: any unexpected throw is
 * caught and returned as `calm-error` (the worker never dies). The typed INFEASIBLE
 * sentinel (M6) is dispatched BEFORE summarize — it has no distribution to read and is
 * not the indeterminate input-failure (summarize's parameter type excludes it).
 */
export function runEngine(params: SimulationParams, seed: number, options?: RunOptions): EngineWire {
  try {
    const out = simulate(params, seed, options)
    if (out.infeasible) return { kind: 'infeasible', reason: out.reason, pathIndex: out.pathIndex }
    const result = summarize(out, params, seed)
    const taxAware = result.distribution.taxAware
    return {
      kind: 'resolved',
      terminalValuesReal: Float64Array.from(result.distribution.terminalValuesReal),
      depletionYears: Int32Array.from(result.distribution.depletionYears),
      survivalFraction: result.distribution.survivalFraction,
      headline: result.headline,
      dollar: result.dollar,
      seed: result.seed,
      // The M6 per-path solver surfaces ride as six more transferable Float64 buffers,
      // present iff the run carried the overlay (the same presence key as the value model).
      ...(taxAware
        ? {
            taxAware: {
              lifetimeTaxPaidReal: Float64Array.from(taxAware.lifetimeTaxPaidReal),
              terminalTaxableReal: Float64Array.from(taxAware.terminalTaxableReal),
              terminalPretaxReal: Float64Array.from(taxAware.terminalPretaxReal),
              terminalRothReal: Float64Array.from(taxAware.terminalRothReal),
              terminalHsaReal: Float64Array.from(taxAware.terminalHsaReal),
              terminalTaxableBasisReal: Float64Array.from(taxAware.terminalTaxableBasisReal),
              lifetimeNetPremiumReal: Float64Array.from(taxAware.lifetimeNetPremiumReal),
              lifetimeMedicareCostReal: Float64Array.from(taxAware.lifetimeMedicareCostReal),
              ...(taxAware.terminalInheritedReal ? { terminalInheritedReal: Float64Array.from(taxAware.terminalInheritedReal) } : {}),
            },
          }
        : {}),
      // The U6/U7 per-year percentile fan — present iff the run opted in (the `bandFan`
      // option, requested only by the single spine headline run, never the date sweep).
      // A compact years×6 STRUCTURED-CLONE payload: it must NEVER join the `run` transfer
      // list below (that list is for detachable buffers only). Mirrors taxAware's presence key.
      ...(result.distribution.bandFan ? { bandFan: result.distribution.bandFan } : {}),
      // P3·U11 — the per-year healthcare readout series (the `healthReadout` option, present
      // iff opted in AND the overlay priced healthcare). Compact years×12 STRUCTURED-CLONE
      // payload — NEVER the transfer list (the bandFan discipline).
      ...(result.distribution.healthReadout ? { healthReadout: result.distribution.healthReadout } : {}),
      // The U7 survivor surfaces — present iff the run opted in (the `survivorConditioned` option,
      // the single spine headline run only) AND ≥ 1 survivor phase. Both compact: they ride the
      // resolved wire by STRUCTURED CLONE and must NEVER join the `run` transfer list below.
      ...(result.distribution.survivorConditioned ? { survivorConditioned: result.distribution.survivorConditioned } : {}),
      ...(result.survivorReading ? { survivorReading: result.survivorReading } : {}),
      // The year-by-year table's rows (workbench plan U3) — present iff a named-future run asked. One
      // row per year of one future: STRUCTURED CLONE, never the transfer list (the bandFan discipline).
      ...(result.distribution.ledgerRows ? { ledgerRows: result.distribution.ledgerRows } : {}),
      // The years after the table's run-out, or why they could not be read, beside the rows: structured clone, never the transfer list.
      ...(result.distribution.ledgerAfterRunOut ? { ledgerAfterRunOut: result.distribution.ledgerAfterRunOut } : {}),
      // The later years as entered, where the rule ran out (b9-106), beside the rows: structured clone, never the transfer list.
      ...(result.distribution.enteredLivingFromRuleRunOut ? { enteredLivingFromRuleRunOut: result.distribution.enteredLivingFromRuleRunOut } : {}),
      // …and what the rule's own later years paid there (the year after a run-out, KTD8): the same, by structured clone.
      ...(result.distribution.ruleLivingFromRunOut ? { ruleLivingFromRunOut: result.distribution.ruleLivingFromRunOut } : {}),
      // …and what the plan as entered paid, where it ran out (the key figure's council): the same, by structured clone.
      ...(result.distribution.enteredLivingPaid ? { enteredLivingPaid: result.distribution.enteredLivingPaid } : {}),
      // P3·U9 — the floor track (param-driven presence): the paths-length depletion array
      // packs as a transferable Int32Array (its buffer joins the enumerated transfer list
      // in `run` below); the verdict rides by clone beside the survivor reading.
      ...(result.distribution.floor
        ? {
            floor: {
              survivalFraction: result.distribution.floor.survivalFraction,
              depletionYears: Int32Array.from(result.distribution.floor.depletionYears),
            },
          }
        : {}),
      ...(result.floorReading ? { floorReading: result.floorReading } : {}),
      // Map gap 9 — the spending rule's reading (param-driven presence), packed field by field; its buffers join the
      // enumerated transfer list in `run` below.
      ...(result.distribution.rule ? { rule: ruleToWire(result.distribution.rule) } : {}),
      // …and the rule's reading as a screen shows it (its count and R13's facts), by clone beside the floor verdict.
      ...(result.ruleSummary ? { ruleSummary: result.ruleSummary } : {}),
    }
  } catch (e) {
    return { kind: 'calm-error', reason: e instanceof Error ? e.message : 'engine error' }
  }
}

// ---------------------------------------------------------------------------
// The date-search cancellation epoch (C3 §3 — the worker seam). The request epoch is a
// MAIN-THREAD construct (phase-2 cross-cutting contract #1f: `memoryModel` mints a
// monotonic epoch per recompute/lock and discards any result older than the latest
// committed one) — but result-discard alone cannot STOP a sweep already running worker-
// side. The transport is `engineApi.setLatestEpoch(epoch)`: memoryModel calls it on every
// lock/refire, writing this module-level latest; an in-flight sweep's gate compares its
// own request epoch against it between candidate runs. SharedArrayBuffer/Atomics polling
// is REJECTED (it requires cross-origin-isolation COOP/COEP headers — a vercel.json
// security-posture change out of scope).
// ---------------------------------------------------------------------------
let latestEpoch = Number.NEGATIVE_INFINITY

/** The spend solve's OWN cancel epoch (council wf_faa1af2d-052): on the single-worker path (`poolSize`
 *  < 2, or the pooled lane's one single-worker retry — src/store/engineClient.ts `runPooledSolve`) the
 *  recommend-second solve shares this spine worker, and a seconds-long spend solve must never sit in
 *  front of it (a pooled solve runs on its own lane beside the spine) — the store bumps this
 *  epoch when it dispatches the recommendation, and the spend solve yields between probes. The
 *  spine epoch ALSO cancels it (a newer spine answer supersedes the clause it was sizing).
 *  MONOTONIC, non-finite ignored (the setLatestEpoch discipline, insight 010). */
let latestSpendEpoch = Number.NEGATIVE_INFINITY

/** Run the spend solve and PACK it. Cancels cooperatively when a newer SPINE epoch or a newer
 *  SPEND epoch is committed worker-side. Total: a throw is a calm-error (the worker never dies). */
export async function runSpendSolveEngine(
  params: SimulationParams,
  seed: number,
  spineEpoch: number,
  spendEpoch: number,
): Promise<SpendSolveWire> {
  if (!Number.isFinite(spineEpoch) || !Number.isFinite(spendEpoch)) {
    return { kind: 'calm-error', reason: `epochs must be finite (got ${spineEpoch}, ${spendEpoch})` }
  }
  try {
    const outcome = await solveSpend(params, seed, {
      shouldContinue: async () => {
        await macrotaskYield()
        return spineEpoch >= latestEpoch && spendEpoch >= latestSpendEpoch
      },
    })
    return { kind: 'spend-solve', outcome }
  } catch (e) {
    return { kind: 'calm-error', reason: e instanceof Error ? e.message : 'engine error' }
  }
}

/** A REAL macrotask yield (setTimeout 0 — message events are tasks). LOAD-BEARING, not
 *  style: a synchronous candidate loop starves the worker's message queue, so no
 *  `setLatestEpoch` call could ever land mid-sweep and cancellation would be impossible.
 *  A microtask (`await Promise.resolve()`) does NOT yield to message events. */
const macrotaskYield = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0))

/**
 * Run the date-search and PACK the outcome into wire form. Total: any unexpected throw is
 * caught and returned as `calm-error` (the worker never dies mid-sweep — `runEngine`'s
 * contract). The sweep itself stays PURE (`dateSearch.ts` takes the injected
 * `shouldContinue`, the same injected-dependency shape as the seed); THIS layer owns the
 * impurity-adjacent scheduling (the macrotask yield) and the epoch compare.
 */
export async function runDateSearchEngine(
  input: DateSearchInput,
  seed: number,
  tier: DateSearchTier,
  requestEpoch: number,
): Promise<DateSearchWire> {
  // The SYMMETRIC twin of setLatestEpoch's guard (insight 010): a NaN REQUEST epoch makes the
  // gate's `requestEpoch >= latestEpoch` false on the very first check — every sweep would
  // return a silent 'cancelled' (a permanently-spinning UI, no diagnostic), masquerading as
  // cooperative cancellation. Reject it as a defined input failure HERE, the impurity-adjacent
  // seam — the pure sweep deliberately knows only the injected `shouldContinue` and cannot
  // distinguish "NaN epoch" from a legitimate "newer request" cancel.
  if (!Number.isFinite(requestEpoch)) {
    return {
      kind: 'date-search',
      outcome: { kind: 'input-failure', reason: `requestEpoch must be finite (got ${requestEpoch})` },
    }
  }
  try {
    const outcome = await sweepDateSearch(input, seed, {
      tier,
      shouldContinue: async () => {
        await macrotaskYield()
        return requestEpoch >= latestEpoch
      },
    })
    return { kind: 'date-search', outcome }
  } catch (e) {
    return { kind: 'calm-error', reason: e instanceof Error ? e.message : 'engine error' }
  }
}

/**
 * Run the U10 two-arm control comparison and PACK the outcome into wire form. Total:
 * any unexpected throw is caught and returned as `calm-error` (the worker never dies).
 * The outcome is COMPACT (headline/fan/scalar pairs — the per-path arrays never leave
 * the worker), so it crosses by structured clone with NO transfer list.
 */
export function runTwoArmEngine(base: SimulationParams, seed: number, control: TwoArmControl): TwoArmWire {
  try {
    return { kind: 'two-arm-result', outcome: runTwoArm(base, seed, control) }
  } catch (e) {
    return { kind: 'calm-error', reason: e instanceof Error ? e.message : 'engine error' }
  }
}

// ---------------------------------------------------------------------------
// The U15 solve wire pack (§S5 (4)). `solveWithMint` mints the oracle-cleared token worker-side (it
// cannot cross the wire — it is branded) and runs `solve()`; this layer packs the value model into the
// wire, transferring ONLY the three displayed arms' seed-B distribution buffers (the Act-1 transfer
// discipline at K-candidate scale — the pruned field's scalars ride by clone).
// ---------------------------------------------------------------------------

/** Pack one displayed arm's seed-B distribution into transferable typed-array buffers (the ResolvedWire
 *  discipline: Int32 for the −1 sentinel; Float64 for terminals + the tax-aware surfaces). */
function packArm(arm: SolveArm): SolveArmWire {
  const d = arm.distributionB
  const ta = d.taxAware
  return {
    id: arm.id,
    policy: arm.policy,
    conversion: arm.conversion,
    ...(arm.drawdownOrder !== undefined ? { drawdownOrder: arm.drawdownOrder } : {}),
    headlineStatisticB: arm.headlineStatisticB,
    survivalB: arm.survivalB,
    terminalValuesReal: Float64Array.from(d.terminalValuesReal),
    depletionYears: Int32Array.from(d.depletionYears),
    survivalFraction: d.survivalFraction,
    ...(ta
      ? {
          taxAware: {
            lifetimeTaxPaidReal: Float64Array.from(ta.lifetimeTaxPaidReal),
            terminalTaxableReal: Float64Array.from(ta.terminalTaxableReal),
            terminalPretaxReal: Float64Array.from(ta.terminalPretaxReal),
            terminalRothReal: Float64Array.from(ta.terminalRothReal),
            terminalHsaReal: Float64Array.from(ta.terminalHsaReal),
            terminalTaxableBasisReal: Float64Array.from(ta.terminalTaxableBasisReal),
            lifetimeNetPremiumReal: Float64Array.from(ta.lifetimeNetPremiumReal),
            lifetimeMedicareCostReal: Float64Array.from(ta.lifetimeMedicareCostReal),
            ...(ta.terminalInheritedReal ? { terminalInheritedReal: Float64Array.from(ta.terminalInheritedReal) } : {}),
          },
        }
      : {}),
    // P3·U9 — the essentials-floor track (param-driven presence): the paths-length depletion array
    // packs as a transferable Int32Array (its buffer joins the arm's transfer list in `armBuffers`);
    // the fraction rides by clone. Without this the floor track is SILENTLY dropped from the arm wire.
    ...(d.floor
      ? {
          floor: {
            survivalFraction: d.floor.survivalFraction,
            depletionYears: Int32Array.from(d.floor.depletionYears),
          },
        }
      : {}),
  }
}

/** Pack the solve payload into wire form — the recommended arm's three distributions become buffers;
 *  every other arm (refused / withheld / aborted / token-withheld / mint-failed / unwitnessable) is plain data carried verbatim. */
export function packSolveWire(payload: SolvePayload): SolveWire {
  if (payload.kind !== 'recommended') return payload
  return {
    ...payload,
    winner: packArm(payload.winner),
    runnerUp: payload.runnerUp !== undefined ? packArm(payload.runnerUp) : undefined,
    noActionBaseline: packArm(payload.noActionBaseline),
  }
}

/** Enumerate an arm's transferable buffers (the enumerated-list discipline — a non-buffer field added
 *  later must never silently join a transfer). */
function armBuffers(arm: SolveArmWire): ArrayBufferLike[] {
  const bufs: ArrayBufferLike[] = [arm.terminalValuesReal.buffer, arm.depletionYears.buffer]
  if (arm.taxAware) {
    bufs.push(
      arm.taxAware.lifetimeTaxPaidReal.buffer,
      arm.taxAware.terminalTaxableReal.buffer,
      arm.taxAware.terminalPretaxReal.buffer,
      arm.taxAware.terminalRothReal.buffer,
      arm.taxAware.terminalHsaReal.buffer,
      arm.taxAware.terminalTaxableBasisReal.buffer,
      arm.taxAware.lifetimeNetPremiumReal.buffer,
      arm.taxAware.lifetimeMedicareCostReal.buffer,
    )
    if (arm.taxAware.terminalInheritedReal) bufs.push(arm.taxAware.terminalInheritedReal.buffer)
  }
  // The floor track's paths-length depletion buffer joins the transfer list (its sibling fraction
  // stays a structured clone) — the ResolvedWire floor discipline at K-candidate scale.
  if (arm.floor) bufs.push(arm.floor.depletionYears.buffer)
  return bufs
}

/**
 * Run the U15 solve and PACK the outcome into wire form. Total: any unexpected throw is caught and
 * returned as `calm-error` (the worker never dies — `runEngine`'s contract). The oracle-cleared token
 * is minted + consumed entirely inside `solveWithMint` (it cannot cross the wire).
 */
export function runSolveEngine(request: SolveRequest): SolveWire {
  try {
    return packSolveWire(solveWithMint(request))
  } catch (e) {
    return { kind: 'calm-error', reason: e instanceof Error ? e.message : 'engine error' }
  }
}

/** Tag a packed solve wire for transfer: only the recommended arm's three seed-B distributions'
 *  buffers (the enumerated-list discipline) — the ONE list both solve paths return through. */
function transferSolveWire(wire: SolveWire): SolveWire {
  if (wire.kind !== 'recommended') return wire
  const buffers = [
    ...armBuffers(wire.winner),
    ...(wire.runnerUp !== undefined ? armBuffers(wire.runnerUp) : []),
    ...armBuffers(wire.noActionBaseline),
  ]
  return Comlink.transfer(wire, buffers)
}

// ---------------------------------------------------------------------------
// THE WORKER POOL (commit 2 of the pool; design wf_c61881ba-752; Briggsy's 2026-10-03 ruling). The
// solve's evaluations are data (`validation/evalSteps.ts`); here they cross real MessagePorts. An EVAL
// worker serves `{ id, call }` → `{ id, ok, outcomes | message }` on a port it was handed
// (`serveEval`); the COORDINATOR worker drives the whole solve generator with `runEvalAsync` over one
// port per eval worker (`runSolvePooled`) through `validation/evalPool.ts`'s scheduler. Every message
// is a plain structured clone — NO typed-array codec (a hand-kept field list is the floor-track
// silent-drop class; one is added only if a measurement puts clone cost over ~3 % of wall time).
// ---------------------------------------------------------------------------

/** One task request on an eval port. */
export interface EvalTaskMessage {
  readonly id: number
  readonly call: EvalCall
}
/** One task reply on an eval port (the {@link TaskReply} plus its request id). */
export type EvalReplyMessage = TaskReply & { readonly id: number }

/**
 * The eval worker's side: answer every task on `port` with the real evaluation path. An ENGINE error
 * rides in the reply (`ok: false`); the reply's own `postMessage` stays OUTSIDE that catch, so a reply
 * that cannot be cloned is an uncaught throw in this worker — its `error` event kills the lane, and the
 * lane retries the solve single-thread (a transport failure must never read as an engine answer).
 */
export function serveEvalPort(port: MessagePort): void {
  port.onmessage = (event: MessageEvent<EvalTaskMessage>) => {
    const { id, call } = event.data
    let reply: EvalReplyMessage
    try {
      reply = { id, ok: true, outcomes: evaluateCall(call) }
    } catch (e) {
      reply = { id, ok: false, message: e instanceof Error ? e.message : null }
    }
    port.postMessage(reply)
  }
}

/** The coordinator's side of one eval port, as a {@link PoolLane}. A `messageerror` (a reply that
 *  could not be deserialized) or a request that cannot be cloned REJECTS — a transport failure. */
export function portLane(port: MessagePort): PoolLane & { readonly close: () => void } {
  let nextId = 0
  let broken: Error | null = null
  const pending = new Map<number, { readonly resolve: (r: TaskReply) => void; readonly reject: (e: Error) => void }>()
  const breakAll = (error: Error): void => {
    broken ??= error
    for (const p of pending.values()) p.reject(broken)
    pending.clear()
  }
  port.onmessage = (event: MessageEvent<EvalReplyMessage>) => {
    const { id, ...reply } = event.data
    const p = pending.get(id)
    if (p === undefined) {
      breakAll(new Error(`a reply for unknown task ${id}`))
      return
    }
    pending.delete(id)
    p.resolve(reply)
  }
  port.onmessageerror = () => breakAll(new Error('messageerror on an eval port'))
  return {
    evaluate: (call) =>
      new Promise<TaskReply>((resolve, reject) => {
        if (broken !== null) {
          reject(broken)
          return
        }
        const id = nextId++
        pending.set(id, { resolve, reject })
        try {
          port.postMessage({ id, call } satisfies EvalTaskMessage)
        } catch (e) {
          pending.delete(id)
          reject(e instanceof Error ? e : new Error(String(e)))
        }
      }),
    close: () => {
      breakAll(new Error('the eval port was closed'))
      port.onmessage = null
      port.onmessageerror = null
      port.close()
    },
  }
}

/**
 * The pooled solve over injected lanes — `runSolveEngine`'s exact contract (an engine throw is a
 * `calm-error` carrying the same reason) EXCEPT a {@link PoolTransportError}, which propagates: a pool
 * that failed has no answer, and the lane retries the solve single-thread.
 */
export async function runSolvePooledEngine(request: SolveRequest, lanes: readonly PoolLane[]): Promise<SolveWire> {
  try {
    return packSolveWire(await runEvalAsync(solveWithMintSteps(request), poolEvaluator(lanes)))
  } catch (e) {
    if (e instanceof PoolTransportError) throw e
    return { kind: 'calm-error', reason: e instanceof Error ? e.message : 'engine error' }
  }
}

/** The object the worker exposes over Comlink. */
export const engineApi = {
  /** Liveness probe (a cheap worker round-trip). */
  ping(): 'pong' {
    return 'pong'
  },
  /** Run a simulation and return the reading, transferring the big buffers. `options.bandFan`
   *  opts the single spine headline run into the per-year percentile fan (U6/U7 band INPUT) —
   *  it rides the resolved wire by structured clone (not a transferable). */
  run(params: SimulationParams, seed: number, options?: RunOptions): EngineWire {
    const wire = runEngine(params, seed, options)
    if (wire.kind === 'resolved') {
      // Transfer (detach) the big buffers — the worker keeps none for reuse and allocates
      // fresh per run (protects the CRN path + the future K-candidate batch). The M6
      // taxAware buffers join the list explicitly when present (an enumerated list, never
      // Object.values — a non-buffer field added later must not silently join a transfer).
      const buffers = [wire.terminalValuesReal.buffer, wire.depletionYears.buffer]
      if (wire.taxAware) {
        buffers.push(
          wire.taxAware.lifetimeTaxPaidReal.buffer,
          wire.taxAware.terminalTaxableReal.buffer,
          wire.taxAware.terminalPretaxReal.buffer,
          wire.taxAware.terminalRothReal.buffer,
          wire.taxAware.terminalHsaReal.buffer,
          wire.taxAware.terminalTaxableBasisReal.buffer,
          wire.taxAware.lifetimeNetPremiumReal.buffer,
          wire.taxAware.lifetimeMedicareCostReal.buffer,
        )
        if (wire.taxAware.terminalInheritedReal) buffers.push(wire.taxAware.terminalInheritedReal.buffer)
      }
      // P3·U9 — the floor track's paths-length depletion buffer joins the enumerated list
      // (its sibling fields — the fraction, the floorReading — stay structured clone).
      if (wire.floor) buffers.push(wire.floor.depletionYears.buffer)
      // Map gap 9 — the rule reading's buffers, enumerated by hand (none for its unread shape).
      if (wire.rule) buffers.push(...ruleWireBuffers(wire.rule))
      return Comlink.transfer(wire, buffers)
    }
    return wire
  },
  /** Record the latest committed request epoch (C3 cancellation — see the module note).
   *  MONOTONIC: an out-of-order Comlink message can never roll the latest back and
   *  resurrect a stale sweep. Non-finite epochs are ignored (insight 010 — a NaN would
   *  make every `>=` compare false and silently cancel ALL future sweeps). */
  setLatestEpoch(epoch: number): void {
    if (Number.isFinite(epoch) && epoch > latestEpoch) latestEpoch = epoch
  },
  /** Run the date-search sweep (C3). The result crosses by structured clone (≤ ~11-point
   *  curves — no transferables needed; see `DateSearchWire`). `requestEpoch` is THIS
   *  request's epoch: the sweep cooperatively cancels when a newer epoch is committed. */
  runDateSearch(input: DateSearchInput, seed: number, tier: DateSearchTier, requestEpoch: number): Promise<DateSearchWire> {
    return runDateSearchEngine(input, seed, tier, requestEpoch)
  },
  /** The spend solve (the verdict clause's real figure) — see {@link runSpendSolveEngine}. */
  runSpendSolve(params: SimulationParams, seed: number, spineEpoch: number, spendEpoch: number): Promise<SpendSolveWire> {
    return runSpendSolveEngine(params, seed, spineEpoch, spendEpoch)
  },
  /** Record the latest spend epoch (MONOTONIC; non-finite ignored) — cancels an in-flight spend
   *  solve between probes. */
  setLatestSpendEpoch(epoch: number): void {
    if (Number.isFinite(epoch) && epoch > latestSpendEpoch) latestSpendEpoch = epoch
  },
  /** Run the U10 two-arm control comparison (the sequencing / Roth-conversion levers).
   *  ONE worker call computes BOTH arms on the shared seed (the two can never diverge on
   *  the draw set — CRN by construction); the compact outcome crosses by structured clone
   *  (never the transfer list — see `TwoArmWire`). */
  runTwoArm(base: SimulationParams, seed: number, control: TwoArmControl): TwoArmWire {
    return runTwoArmEngine(base, seed, control)
  },
  /** Run the U15 solve (§S5). Mints the oracle-cleared token worker-side (it cannot cross the
   *  wire — branded) and returns ONE structured payload. Only the recommended arm's THREE seed-B
   *  distributions are transferred (detached, fresh per run — the Act-1 discipline at K-candidate
   *  scale); every scalar / grade / withheld-lever field rides by structured clone. */
  runSolve(request: SolveRequest): SolveWire {
    return transferSolveWire(runSolveEngine(request))
  },
}

/** The shape the main-thread handle (src/store/engineClient.ts) wraps. */
export type EngineApi = typeof engineApi

/** The pool's two worker methods — exposed beside {@link engineApi} by the worker entry, and kept OFF
 *  the spine handle's type (the resettable spine never forwards them; only the solve lane calls them). */
export const poolApi = {
  /** Make THIS worker an eval worker on `port` (handed over by transfer). */
  serveEval(port: MessagePort): void {
    serveEvalPort(port)
  },
  /** Make THIS worker the solve's coordinator over one port per eval worker; the packed wire returns
   *  through the same transfer list as `runSolve`. A transport failure REJECTS (the lane retries). */
  async runSolvePooled(request: SolveRequest, ports: readonly MessagePort[]): Promise<SolveWire> {
    const lanes = ports.map(portLane)
    try {
      return transferSolveWire(await runSolvePooledEngine(request, lanes))
    } finally {
      for (const lane of lanes) lane.close()
    }
  },
}
export type PoolApi = typeof poolApi
