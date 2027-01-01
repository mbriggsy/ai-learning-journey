/**
 * U16 §S1 — the live recommend-second arc, end to end (the recorded blocker closed): the intake solve
 * builder (`buildSolveRequest`) + the store dispatch driving a REAL draft through the REAL worker-path
 * solve. Two batteries:
 *
 *  1. BUILDER UNIT — `buildSolveRequest` obeys the builder-null convention and the fleet's ONE LAW
 *     (every field from its canonical producer), with the two named planted-mutant killers:
 *       (a) a re-typed tieTolerance (must stay the shipped 0);
 *       (b) a silently-substituted default goal on an unset chosenGoal (must stay null → GoalPicker).
 *
 *  2. STORE INTEGRATION — from a real devSeed draft, a goal pick drives idle → pending → committed
 *     against the REAL in-process engine (engineApi.runSolve — the memoryModel real-engine precedent):
 *       (a) the NC household commits a REAL recommendation (the Q5 held render retired 2026-08-02
 *           when S.L. 2026-41 pinned NC's rate schedule — this arm used to be the withhold);
 *       (b) a priced-state (FL) household commits a real recommendation whose carried fingerprint
 *           EQUALS solverRunFingerprint of the dispatched request (source-bound, wall #1);
 *       (c) a fingerprint-moving draft edit mid-flight lands stale, never committed-as-current (the S1
 *           law, through the REAL builder);
 *       (d) recommend-second: no dispatch before the spine beat commits (through the REAL builder).
 *
 * PATH SEAM (recorded): arms (a)/(b) drive the REAL builder's anchor/candidate/ranking/seed derivation
 * but dial base.paths → 256 and _gradeMinPaths → 50 (the exact seams `solveEntry.test.ts` uses) so the
 * full 16k-path live solve is CI-tractable; the derivation under test is untouched.
 */
import { describe, expect, it } from 'vitest'
import { buildSolveRequest, buildWinnerDateInput } from '@intake/solveDispatch'
import { applyBundle } from '@intake/whatIf'
import { buildSpineParams, buildDateInput, missingRequiredFacts, spineMedicarePriced } from '@intake/intakeMap'
import { buildCandidateParams } from '@engine/dateSearch'
import { createMemoryModel, type DatesOutcome, type ParamsBuilders, type ScenarioDraft, type SolvedPick } from '@store/memoryModel'
import type { EngineClient } from '@store/engineClient'
import type { SolveWire } from '@engine/engineWire'
import { engineApi } from '@engine/engineProtocol'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { solverAssumedHeirBracket, solverMinBPaths, acaEnhancedSubsidyStatus } from '@engine/constants'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { rothStretches, type SavedRecommendationV3 } from '@shared/model'
import { DEV_SEEDS, doctorRecordHolds, resolveDevSeed } from '../devSeeds'
import { recommendationBundle } from '../workbench/railChrome'
import { scenarioFromDraft } from '../scenarioFromDraft'

// Within the ACA freshness window so a clean household MINTS (the solveEntry.test convention).
const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5

const withGoalSeed = (key: string, goal: ScenarioDraft['chosenGoal'], seed = 0xa11ce): ScenarioDraft => ({
  ...resolveDevSeed(key)!,
  seed,
  chosenGoal: goal,
})

// ---------------------------------------------------------------------------
// 1. BUILDER UNIT — the TYPED-refusal convention (the steer-seed increment) + the ONE LAW + the
//    mutant killers
// ---------------------------------------------------------------------------

describe('buildSolveRequest — the typed-refusal convention', () => {
  it('spine-unready on an UNSET goal — the goal precedes the solve (KILLER for mutant b: a default-goal substitution)', () => {
    // A `chosenGoal ?? "leave-more"` substitution would build a request here — it must stay refused so
    // the store's dispatchSolve routes goal-unset → the GoalPicker, never a fabricated tie-break as advice.
    const draft = { ...withGoalSeed('fl', 'leave-more'), chosenGoal: undefined }
    expect(buildSolveRequest(draft, TODAY)).toBe('spine-unready')
  })

  it('spine-unready before the shared-draw seed is minted (the spine beat mints it first)', () => {
    const { seed: _s, ...noSeed } = withGoalSeed('fl', 'leave-more')
    void _s
    expect(buildSolveRequest(noSeed as ScenarioDraft, TODAY)).toBe('spine-unready')
  })

  it('builds a well-formed request from a retired draft; every field from its canonical producer', () => {
    const draft = withGoalSeed('fl', 'leave-more', 0xbeef)
    const req = buildSolveRequest(draft, TODAY)
    expect(typeof req).not.toBe('string')
    if (typeof req === 'string') throw new Error('unreachable')
    expect(req.tieTolerance).toBe(0) // KILLER for mutant a: a re-typed tolerance ≠ the shipped 0
    expect(req.seedA).toBe(0xbeef) // the ONE minted shared-draw CRN seed
    expect(req.todayEpochDay).toBe(TODAY) // injected clock, not read inside the engine
    expect(req.base.paths).toBe(solverMinBPaths.value) // full precision (S5 deferred)
    expect(req.ranking.goal).toBe('leave-more')
    expect(req.ranking.heirBracket).toBe(solverAssumedHeirBracket.value) // the R7 default
    expect(req.candidates.some((c) => c.conversion !== null)).toBe(true) // an anchored conversion exists
    expect(req.candidates.some((c) => c.provenance === 'conventional-baseline')).toBe(true)
  })

  it('the household’s OWN heir bracket wins over the default when they have set one', () => {
    // The seat's whole point: the R7 default is a DEFAULT. Absence and an explicit value must reach
    // the ranking differently, or the panel row is decorative.
    const base = withGoalSeed('fl', 'leave-more', 0xbeef)
    const chosen = { ...base, heirBracket: 0.37 }
    const req = buildSolveRequest(chosen, TODAY)
    if (typeof req === 'string') throw new Error('unreachable')
    expect(req.ranking.heirBracket).toBe(0.37)
    expect(req.ranking.heirBracket).not.toBe(solverAssumedHeirBracket.value) // non-vacuous
  })

  it('an explicitly-chosen ZERO is honoured, never coerced to the default (`??`, never `||`)', () => {
    // An heir who owes nothing is a real household (a charity, a zero-bracket heir). `||` would
    // silently overwrite their answer with 0.24 and rank the bequest at a rate they rejected.
    const base = withGoalSeed('fl', 'leave-more', 0xbeef)
    const req = buildSolveRequest({ ...base, heirBracket: 0 }, TODAY)
    if (typeof req === 'string') throw new Error('unreachable')
    expect(req.ranking.heirBracket).toBe(0)
  })

  it('pay-less-tax carries NO heir bracket at all — the row is gated for the same reason', () => {
    const req = buildSolveRequest({ ...withGoalSeed('fl', 'pay-less-tax', 0xbeef), heirBracket: 0.37 }, TODAY)
    if (typeof req === 'string') throw new Error('unreachable')
    expect(req.ranking.goal).toBe('pay-less-tax')
    expect('heirBracket' in req.ranking).toBe(false)
  })

  /**
   * U17 §S5 — THE RECORD IS NOT PART OF THE RUN IDENTITY, and this is the only file that can prove
   * it. `memoryModel.test.ts`'s solve arms dispatch through IN-FILE fakes (`realRequest` /
   * `fingerprintSensitiveDispatch`), which ignore `savedRecommendation` BY CONSTRUCTION — an arm
   * there would witness its own fixture. Here the REAL builder runs.
   *
   * WHAT IT COSTS TO GET WRONG: the store demotes a committed solve the instant
   * `currentDraftFingerprint()` moves (`invalidateStaleSolve`), and S5's gesture puts the freshly
   * minted record ON THE DRAFT (`IntakeApp` step 6). If the builder read the record, the very act of
   * saving a strategy read would demote it — the household would tap "Keep this strategy read" and
   * watch "This strategy read is out of date" replace the thing they just saved.
   */
  it('a saved recommendation on the draft does NOT move the run identity — the save that mints one must not demote the read it describes', () => {
    const draft = withGoalSeed('fl', 'leave-more')
    // A REAL record for this same household (the `?vault=rec` plant's own doctor — the shipped mint
    // over the engine's own fingerprint producer), never a hand-typed stand-in: the point of the arm
    // is that a FULLY POPULATED record changes nothing.
    const built = scenarioFromDraft(draft)
    expect(built.ready, 'the fl draft must be save-ready').toBe(true)
    if (!built.ready) return
    const record = doctorRecordHolds(built.scenario, TODAY).savedRecommendation
    expect(record, 'the plant exists to produce a record').not.toBeUndefined()
    if (record === undefined) return

    const fpOf = (d: ScenarioDraft): string => {
      const req = buildSolveRequest(d, TODAY)
      expect(typeof req, 'both drafts must BUILD — a refusal here would prove nothing').not.toBe('string')
      if (typeof req === 'string') throw new Error('unreachable')
      return solverRunFingerprint(req.base, req.candidates, req.ranking, {
        seedA: req.seedA,
        tieTolerance: req.tieTolerance,
      })
    }
    const bare = fpOf(draft)
    const withRecord = fpOf({ ...draft, savedRecommendation: record })
    expect(withRecord, 'the record rides the draft; the RUN is unchanged').toBe(bare)

    // NON-VACUITY, both halves. (1) The record really was on the second draft and really is
    // substantial — not an `undefined` that trivially changes nothing.
    expect(record.fingerprint.length).toBeGreaterThan(200)
    expect(Object.keys(record.era)).toHaveLength(5)
    // (2) This fingerprint is not simply insensitive to the draft: a genuinely ranking-affecting
    // edit on the SAME builder moves it. Without this, the equality above could pass over a
    // constant.
    expect(fpOf({ ...draft, annualSpendingReal: draft.annualSpendingReal! + 6_000 })).not.toBe(bare)
  })

  it('pay-less-tax carries NO heir bracket (leave-more only)', () => {
    const req = buildSolveRequest(withGoalSeed('fl', 'pay-less-tax'), TODAY)
    expect(typeof req).not.toBe('string')
    if (typeof req === 'string') throw new Error('unreachable')
    expect(req.ranking.goal).toBe('pay-less-tax')
    expect(req.ranking.heirBracket).toBeUndefined()
  })
})

// The pay-less-tax ALL-IN hero's scope predicate (build spec D7): the hero and the scope disclosure key
// on the solve's BUILT `base.overlay.healthcareEnabled` — on a healthcare-OFF base all-in ≡ income tax,
// and a hero claiming premiums were counted would be calm-but-wrong. The hero-arm half lands in Phase B
// with Briggsy's words.
//
// MEASURED, AGAINST THE SPEC'S PREMISE: D7 says the quote pair is not a required fact, so a pre-65
// household that skipped it would solve with healthcare OFF. It IS required (`missingRequiredFacts`,
// the ACA quote-pair clause — any pre-65 or unknown-age member), so that household never reaches the
// solve. The second arm pins the REFUSAL; if the quotes ever become optional it reds, and the unpriced
// hero arm becomes live and must be re-checked.
describe('buildSolveRequest — the built healthcare-priced predicate the all-in hero keys on (D7)', () => {
  it('a pre-65 household WITH the quote pair builds a healthcare-priced base (the priced arm)', () => {
    const draft = withGoalSeed('health', 'pay-less-tax')
    expect(draft.people.every((p) => p.currentAge! < 65), 'the premise: every member is pre-65').toBe(true)
    const req = buildSolveRequest(draft, TODAY)
    if (typeof req === 'string') throw new Error(`the priced household must build a request (got ${req})`)
    expect(req.base.overlay?.healthcareEnabled).toBe(true)
  })

  it('the SAME pre-65 household with the quotes SKIPPED never reaches the solve — the quote pair is a required fact (no unpriced pre-65 base)', () => {
    const priced = withGoalSeed('health', 'pay-less-tax')
    const { enrolledPremiumMonthlyToday: _e, slcspMonthlyToday: _s, ...healthNoQuotes } = priced.health
    void _e
    void _s
    const draft: ScenarioDraft = { ...priced, health: healthNoQuotes }
    expect(missingRequiredFacts(draft).map((m) => m.labelKey)).toEqual(['enrolledPremiumLabel', 'slcspLabel'])
    expect(buildSolveRequest(draft, TODAY)).toBe('spine-unready')
  })

  // Result threads `spineMedicarePriced(draft)` to the hero as the solve's built predicate (Phase B). That
  // is honest only while the solve's base IS `buildSpineParams`' output — pin the identity on the real
  // builder over EVERY dev seed that builds a request, so the two reads can never silently diverge (a
  // future base that re-shapes the overlay reds here).
  it('Result’s predicate (`spineMedicarePriced`) IS the solve base’s `overlay.healthcareEnabled`, on every dev seed that builds a request', () => {
    let built = 0
    for (const [id, draft] of Object.entries(DEV_SEEDS)) {
      const req = buildSolveRequest({ ...draft, chosenGoal: 'pay-less-tax' }, TODAY)
      if (typeof req === 'string') continue
      built++
      expect(spineMedicarePriced(draft), id).toBe(req.base.overlay?.healthcareEnabled === true)
    }
    expect(built, 'the identity ran over real requests').toBeGreaterThanOrEqual(3)
  })
})

/**
 * With someone still working the request is the plan at the year work stops, AS ENTERED. The date answers are built by
 * hand, so each year below is typed here and never read back from the function under test; the runs are checked against
 * the date search's own candidate at that year.
 */
describe('buildSolveRequest — someone still working', () => {
  const working = withGoalSeed('date', 'pay-less-tax')
  type Track = DatesOutcome['lifestyle']
  const at = (offsetYears: number) => ({ kind: 'confirmed-date', offsetYears, nonMonotoneOffsets: [], curve: [] }) as unknown as Track
  const NONE: Track = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
  const dates = (over: Record<string, unknown>): DatesOutcome =>
    ({ kind: 'dates', tier: 'final', windowTopYears: 10, seed: 1, floor: NONE, lifestyle: NONE, ...over }) as unknown as DatesOutcome
  const candidateAt = (y: number) => buildCandidateParams(buildDateInput(working)!, y, solverMinBPaths.value)
  const baseOn = (outcome: DatesOutcome) => {
    const req = buildSolveRequest(working, TODAY, outcome)
    if (typeof req === 'string') throw new Error(`refused: ${req}`)
    return req.base
  }

  it('runs on the date search’s own candidate at the entered date, and never at the year the spending style gives', () => {
    const dated = { floor: at(2), lifestyle: at(5), band: { offsetYears: 5, track: 'lifestyle' } }
    expect(baseOn(dates(dated))).toEqual(candidateAt(5))
    expect(baseOn(dates({ ...dated, rule: { kind: 'read', style: 'guardrails', track: at(3), facts: [] } }))).toEqual(candidateAt(5))
    expect(candidateAt(5), '[test setup] the year moves the run').not.toEqual(candidateAt(3))
  })

  it('only the essentials have a date, or nothing has: the window’s last year on the full budget, never a refusal', () => {
    expect(baseOn(dates({ floor: at(4), band: { offsetYears: 4, track: 'floor' } }))).toEqual(candidateAt(10))
    expect(baseOn(dates({}))).toEqual(candidateAt(10))
  })

  it('proposes no conversion before the stop', () => {
    const req = buildSolveRequest(working, TODAY, dates({ lifestyle: at(5), band: { offsetYears: 5, track: 'lifestyle' } }))
    if (typeof req === 'string') throw new Error(`refused: ${req}`)
    const starts = req.candidates.flatMap((c) => (c.anchoredRail !== undefined && c.conversion !== null ? rothStretches(c.conversion).map((s) => s.startYearOffset) : []))
    expect(Math.min(...starts)).toBe(5)
  })

  it('runs at the first stop they typed, off the plan itself, so an edit to a stop moves the run before a new answer lands', () => {
    const typed = { kind: 'at-typed-stop' } as unknown as Track
    const held = dates({ floor: typed, lifestyle: typed, band: { offsetYears: 4, track: 'lifestyle' } })
    const stopsAt = (y: number) => ({ ...working, people: working.people.map((p) => ({ ...p, plannedStop: { year: working.startCalendarYear + y, month: 1 } })) as unknown as typeof working.people })
    for (const y of [4, 6]) {
      const plan = stopsAt(y)
      const req = buildSolveRequest(plan, TODAY, held)
      if (typeof req === 'string') throw new Error(`refused: ${req}`)
      expect(req.base, `${y} years out`).toEqual(buildCandidateParams(buildDateInput(plan)!, y, solverMinBPaths.value))
    }
    expect(buildSolveRequest(stopsAt(4), TODAY), 'and still waits for the plan’s final answer').toBe('spine-unready')
  })

  it('refuses in its own words when required withdrawals begin by the stop: the couple has pre-tax savings to move', () => {
    const late = withGoalSeed('date65', 'pay-less-tax')
    const stop = (y: number) => dates({ lifestyle: at(y), band: { offsetYears: y, track: 'lifestyle' } })
    expect(typeof buildSolveRequest(late, TODAY, stop(4)), '[test setup] the same couple solves at an earlier stop').toBe('object')
    expect(buildSolveRequest(late, TODAY, stop(9))).toBe('no-roth-years')
  })

  it('may give up a quarter of a point of odds for the goal: 40 futures of 16,000, and half of one so the floats never refuse the 40th (D1, 2026-12-18)', () => {
    const req = buildSolveRequest(working, TODAY, dates({}))
    if (typeof req === 'string') throw new Error(`refused: ${req}`)
    expect(req.tieTolerance).toBe(40.5 / 16_000)
  })

  it('refuses with no stop year to read: no date answer yet, or a date with no band', () => {
    expect(buildSolveRequest(working, TODAY)).toBe('spine-unready')
    expect(buildSolveRequest(working, TODAY, dates({ lifestyle: at(5) }))).toBe('spine-unready')
  })
})

/** The check of the pick's dates must run what Apply would write, or the year it promises is another plan's. */
describe('buildWinnerDateInput — the dates with the pick on the plan', () => {
  const picks: readonly SolvedPick[] = [
    { policy: 'bracket-fill', conversion: { annualAmountReal: 80_000, startYearOffset: 6, years: 5 } },
    { policy: 'pre-tax-first', conversion: null },
    { policy: 'custom', conversion: null, drawdownOrder: ['roth', 'taxable', 'pretax'] },
  ]
  it('is the date search of the draft Apply leaves, a spending style and a Roth plan of its own included', () => {
    for (const id of ['date', 'dateguardrails', 'dip'] as const) {
      const draft: ScenarioDraft = DEV_SEEDS[id]
      for (const pick of picks) {
        const rothConversion = pick.conversion === null ? { kind: 'none' } : { kind: 'plan', plan: pick.conversion }
        const record = { action: { policy: pick.policy, rothConversion, ...(pick.drawdownOrder !== undefined ? { drawdownOrder: pick.drawdownOrder } : {}) } } as unknown as SavedRecommendationV3
        const applied = applyBundle(draft, recommendationBundle(record)!, 2026)
        if (!applied.ok) throw new Error(`[test setup] ${id}: ${JSON.stringify(applied.refusal)}`)
        const input = buildWinnerDateInput(draft, pick)
        expect(input, `${id} ${pick.policy}`).toEqual(buildDateInput(applied.draft))
        expect(input, '[non-vacuity] the pick moves the run').not.toEqual(buildDateInput(draft))
      }
    }
  })
})

// ---------------------------------------------------------------------------
// 2. STORE INTEGRATION — the real draft → real engine arc
// ---------------------------------------------------------------------------

/** The real in-process engine (the memoryModel real-engine precedent — no worker mock). */
const realEngine = {
  ping: async () => engineApi.ping(),
  run: async (p: Parameters<typeof engineApi.run>[0], s: number, o?: Parameters<typeof engineApi.run>[2]) =>
    engineApi.run(p, s, o),
  setLatestEpoch: async (e: number) => engineApi.setLatestEpoch(e),
  runDateSearch: async (
    i: Parameters<typeof engineApi.runDateSearch>[0],
    s: number,
    t: Parameters<typeof engineApi.runDateSearch>[2],
    e: number,
  ) => engineApi.runDateSearch(i, s, t, e),
  runTwoArm: async (
    b: Parameters<typeof engineApi.runTwoArm>[0],
    s: number,
    c: Parameters<typeof engineApi.runTwoArm>[2],
  ) => engineApi.runTwoArm(b, s, c),
}

/** The full real client (arms a/b). */
const realClient: EngineClient = {
  runningInWorker: false,
  reset: () => {},
  engine: { ...realEngine, runSpendSolve: async () => ({ kind: 'calm-error', reason: 'unused' }) as const, setLatestSpendEpoch: async () => {}, runSolve: async (r) => engineApi.runSolve(r) },
}

/** Real spine/date + a CONTROLLABLE, recorded runSolve (arms c/d — the store orchestration is driven
 *  deterministically without paying a second real full solve). */
function controllableClient(): { client: EngineClient; solvePending: Array<(w: SolveWire) => void>; solveCalls: number } {
  const solvePending: Array<(w: SolveWire) => void> = []
  let solveCalls = 0
  const client: EngineClient = {
    runningInWorker: false,
    reset: () => {},
    engine: {
      ...realEngine,
      runSpendSolve: async () => ({ kind: 'calm-error', reason: 'unused' }) as const,
      setLatestSpendEpoch: async () => {},
      runSolve: () => {
        solveCalls += 1
        return new Promise<SolveWire>((resolve) => solvePending.push(resolve))
      },
    },
  }
  return {
    client,
    solvePending,
    get solveCalls() {
      return solveCalls
    },
  } as { client: EngineClient; solvePending: Array<(w: SolveWire) => void>; solveCalls: number }
}

/** The REAL builders, with an optional base.paths/_gradeMinPaths seam for a CI-tractable live solve. */
const realBuilders = (opts?: { readonly fast?: boolean }): ParamsBuilders => ({
  buildSpineParams,
  buildDateInput,
  buildSolveDispatch: (draft) => {
    const req = buildSolveRequest(draft, TODAY)
    if (typeof req === 'string' || opts?.fast !== true) return req
    return { ...req, base: { ...req.base, paths: 256 }, _gradeMinPaths: 50 }
  },
})

describe('the live recommend-second arc — real draft → real engine', () => {
  it('the NC household commits a REAL recommendation — the Q5 held render is retired with the certification block', async () => {
    // The end-to-end inversion of the flagship withhold, driven through the real draft → real
    // engine arc. Until 2026-08-02 an NC household committed token-withheld and rendered the Q5
    // held card promising an answer "around August"; S.L. 2026-41 § 44.1(a) enacted the rate
    // schedule, so the household now gets the recommendation it was being refused.
    const model = createMemoryModel({ client: realClient, builders: realBuilders({ fast: true }) })
    model.update(() => withGoalSeed('nc', 'leave-more'))
    await model.recompute() // the spine beat commits first (recommend-second ordering)
    await model.dispatchSolve()
    const solve = model.getSnapshot().solve
    expect(solve.kind).toBe('committed')
    if (solve.kind !== 'committed') throw new Error('unreachable')
    expect(solve.payload.kind).toBe('recommended')
  }, 120_000)

  it('a priced-state (FL) household commits a real recommendation whose fingerprint EQUALS the dispatched run', async () => {
    const builders = realBuilders({ fast: true })
    const model = createMemoryModel({ client: realClient, builders })
    model.update(() => withGoalSeed('fl', 'leave-more'))
    await model.recompute()
    await model.dispatchSolve()
    const solve = model.getSnapshot().solve
    expect(solve.kind).toBe('committed')
    if (solve.kind !== 'committed') throw new Error('unreachable')
    expect(solve.payload.kind).toBe('recommended')
    // The committed arm carries the REAL run identity (wall #1 — source-bound, not a mirror): rebuild
    // the exact dispatched request through the SAME builder and fingerprint it independently.
    const req = builders.buildSolveDispatch!(model.getSnapshot().draft)
    if (typeof req === 'string') throw new Error('unreachable — the FL household builds')
    const expected = solverRunFingerprint(req.base, req.candidates, req.ranking, {
      seedA: req.seedA,
      tieTolerance: req.tieTolerance,
    })
    expect(solve.fingerprint).toBe(expected)
  }, 120_000)

  it('a fingerprint-moving edit mid-flight lands STALE at the EDIT (the §S6 edit-time kill, through the real builder), never committed-as-current', async () => {
    const { client, solvePending } = controllableClient()
    const model = createMemoryModel({ client, builders: realBuilders(), mintSeed: () => 0xc0ffee })
    model.update(() => withGoalSeed('fl', 'leave-more'))
    await model.recompute() // real spine → headline → everResolved + seed minted
    const p = model.dispatchSolve() // real builder builds the request; runSolve held pending
    expect(model.getSnapshot().solve).toMatchObject({ kind: 'pending', label: 'solving' })
    // Edit a ranking-affecting field WHILE in flight (drop the priced state) — the REAL builder's
    // fingerprint moves, so update() demotes NOW and resets the worker (this client's reset is a
    // no-op, so the in-flight solve still resolves late — the main-thread fallback's shape — and the
    // epoch the kill advanced holds it).
    model.update((d) => ({ ...d, retirementState: undefined }))
    expect(model.getSnapshot().solve).toEqual({ kind: 'stale', label: 'inputs-changed' }) // at the edit
    solvePending[0]!({ kind: 'refused', reason: 'bucket-precondition', detail: 'x', solverCodeVersion: 1 })
    await p
    expect(model.getSnapshot().solve).toEqual({ kind: 'stale', label: 'inputs-changed' }) // the late resolve is held
  }, 60_000)

  it('recommend-second: NO dispatch before the spine beat commits (through the real builder)', async () => {
    const ctrl = controllableClient()
    const model = createMemoryModel({ client: ctrl.client, builders: realBuilders() })
    // A seeded, goal-set draft whose request BUILDS — but no spine beat has committed (everResolved false).
    model.update(() => ({ ...withGoalSeed('fl', 'leave-more', 777) }))
    await model.dispatchSolve()
    expect(ctrl.solveCalls).toBe(0) // the worker was never asked
    expect(model.getSnapshot().solve).toEqual({ kind: 'idle' }) // dormant — not blocked, not pending
  })
})
