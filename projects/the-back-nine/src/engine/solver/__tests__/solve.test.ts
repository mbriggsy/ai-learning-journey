/**
 * U15 §S5 — the solve entry: the two-clause gate (the required token + the fingerprint identity
 * refusal), the clause-derived conversion partition (the trend sourcing unit lifted the block —
 * conversions RANK; the withheld channel stays wired for a clause regression, insight 092), the
 * seed-B display discipline (no seed-A selection score ever reaches a displayed figure), and the
 * deterministic byte-reproducible recommendation. The token is minted in-test via the U14 harness
 * runners; the fingerprint battery is the planted-mutant killer (a fingerprint-blind gate accepts
 * a mismatch).
 */
import { describe, expect, it } from 'vitest'
import { solverCandidateId, type CandidateStrategy } from '../candidates'
import { NEVER_DEPLETED, type RothConversionAmountPlan, type SimulationParams } from '@shared/model'
import type { SolvePayload } from '../solveEntry'
import type { SolveArm } from '../solve'
import { runOptimalityOracle } from '../../validation/optimalityOracle'
import { runRankingStability } from '../../validation/rankingStability'
import { mintOracleToken, epochDayFromIsoDate, type OracleClearedToken } from '../../validation/oracleToken'
import { acaEnhancedSubsidyStatus, isUnsourced, medicareCostTrend, workingTieTolerance } from '@engine/constants'
import { deriveBFamilyMember, deriveSeedB } from '../../validation/heldOutSeed'
import { evaluateCall, type EvalCall } from '../../validation/evalSteps'
import { gradeOnFamily, pairedDecisionDiffs } from '../../validation/gradeCalibration'
import { goalMiddleReal } from '../objectiveHeadline'
import { runSearch } from '../search'
import { bestNoConversionIndex, selectRecommendation } from '../select'
import { SOLVER_CODE_VERSION } from '../solverCodeVersion'
import { solverRunFingerprint, type SolverRunRanking } from '../../validation/solverRunFingerprint'
import { SOLVER_CASES } from '../../reference/solver-cases'
import { evaluateCandidates } from '../../validation/evaluate'
import { packSolveWire } from '../../engineProtocol'
import { solveFromWire } from '../../engineWire'
import {
  deltaSkewFor,
  enumerateWithheldConversionLevers,
  gradeAxisFor,
  gradeSolveRecommendation,
  gradeSolveRecommendationSteps,
  noConversionComparatorFor,
  solve,
  type GradeSolveOutcome,
  type SolveInput,
} from '../solve'
import type { CandidateOutcome } from '../../validation/evaluate'
import { PART_B_PRICING_MODE } from '../../taxOverlay'

// A tax-overlay household (no state, no healthcare — mints clean on this build), sampled longevity so
// ranking stability sees a survivor crossing; modest paths keep the mint + grade cheap.
const BASE: SimulationParams = {
  initialPortfolio: 900_000,
  annualSpendingReal: 70_000,
  stockWeight: 0.5,
  people: [
    { sex: 'female', currentAge: 66, birthYear: 1960, retirementAge: 65, earnedIncomeReal: 0, pia: 24_000, socialSecurityClaimAge: 67 },
    { sex: 'male', currentAge: 64, birthYear: 1962, retirementAge: 64, earnedIncomeReal: 0, pia: 16_000, socialSecurityClaimAge: 67 },
  ],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'taxable-first',
  market: {
    stock: { mean: 0.04, stdDev: 0.12 },
    bond: { mean: 0.015, stdDev: 0.05 },
    inflation: { mean: 0.03, stdDev: 0.041 },
    stockBondCorrelation: 0,
    space: 'simple',
    returnsAreReal: true,
  },
  paths: 256,
  maxHorizonYears: 40,
  longevityMode: 'sampled',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 300_000, pretax: 500_000, roth: 100_000 },
    initialTaxableBasis: 200_000, // was 250,000: on the 2.41% path solver 18's fixture below needs more gain for its crown to convert
    filing: 'mfj',
  },
}

const conv = (amount: number): CandidateStrategy => ({
  policy: 'taxable-first',
  conversion: { annualAmountReal: amount, startYearOffset: 0, years: 3 },
  provenance: 'grid',
  anchoredRail: { kind: 'bracket-edge', edge: 100_000 + amount, calendarYear: 2026, firstCrossingYear: null },
})

// The FULL roster the fingerprint covers: 3 sequencing arms (the conventional baseline + two grid
// policies — a real winner/runner-up field) + 2 conversion candidates (withheld from ranking today,
// and the perturbation material ranking-stability requires).
const CANDIDATES: readonly CandidateStrategy[] = [
  { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' },
  { policy: 'pre-tax-first', conversion: null, provenance: 'grid' },
  { policy: 'proportional', conversion: null, provenance: 'grid' },
  conv(20_000),
  conv(40_000),
]

const SEED_A = 0xa11ce
const RANKING: SolverRunRanking = { goal: 'leave-more', heirBracket: 0.25 }
const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5 // inside the freshness window

/** Mint a real oracle-cleared token over (BASE, CANDIDATES, RANKING). The trend clause sees the
 *  TRUE amounts of the WHOLE roster (mirroring solveEntry's live binding) — post-trend-sourcing
 *  the clause is CLEAR (sourced constant + consuming Part-B pricing), so the conversion-bearing
 *  set MINTS; the blocking arm stays exercised through the pure seam + the mint's _trendOverride. */
function mintToken(
  candidates: readonly CandidateStrategy[] = CANDIDATES,
  candidateConversionAmounts: readonly (number | undefined)[] = [undefined, undefined, undefined, 20_000, 40_000],
  tieTolerance = 0,
): OracleClearedToken {
  const oracleOut = runOptimalityOracle(SOLVER_CASES)
  if (!('report' in oracleOut)) throw new Error('the committed oracle roster must pass')
  const stabilityOut = runRankingStability({
    base: BASE,
    candidates,
    seedA: SEED_A,
    seedB: deriveSeedB(SEED_A),
    perturbIndex: 3, // the first conversion candidate
    siblingIndex: 0, // the conventional baseline
    ranking: RANKING,
    tieTolerance, // the run tolerance the fingerprint pins (matches solveInput's tieTolerance)
  })
  if (!('report' in stabilityOut)) {
    throw new Error(`stability must pass: ${(stabilityOut as { violations: readonly { text: string }[] }).violations.map((v) => v.text).join(' | ')}`)
  }
  const mint = mintOracleToken({
    params: BASE,
    candidateConversionAmounts, // the whole ranked roster
    todayEpochDay: TODAY,
    oracleReport: oracleOut.report,
    stabilityReport: stabilityOut.report,
  })
  if (!('token' in mint)) throw new Error(`token must mint: ${JSON.stringify((mint as { withheld: unknown }).withheld)}`)
  // The fingerprint the token carries is over the WHOLE roster (what solve() re-checks).
  expect(mint.token.mintedOver.fingerprint).toBe(solverRunFingerprint(BASE, candidates, RANKING, { seedA: SEED_A, tieTolerance }))
  return mint.token
}

const solveInput = (over: Partial<SolveInput> = {}): SolveInput => ({
  base: BASE,
  candidates: CANDIDATES,
  seedA: SEED_A,
  ranking: RANKING,
  tieTolerance: 0,
  _gradeMinPaths: 50, // the base is 256 paths; keep the grade below the live 16k floor for speed
  ...over,
})

describe('solve() — the gate (§S5 (1))', () => {
  const token = mintToken()

  it('RECOMMENDS on a fingerprint-matching token: the three seed-B arms, the ranking, the grade, the version', () => {
    const out = solve(token, solveInput())
    expect(out.kind).toBe('recommended')
    if (out.kind !== 'recommended') throw new Error('unreachable')
    expect(out.winner.id).toBeTruthy()
    expect(out.noActionBaseline.id).toBe('conventional:taxable-first:0') // the located baseline
    // Every displayed arm carries a full seed-B distribution (the buffers the wire transfers).
    for (const arm of [out.winner, out.noActionBaseline, ...(out.runnerUp ? [out.runnerUp] : [])]) {
      expect(arm.distributionB.terminalValuesReal.length).toBe(BASE.paths)
      expect(Number.isFinite(arm.headlineStatisticB)).toBe(true)
    }
    expect(out.seedB).toBe(deriveSeedB(SEED_A))
    expect(out.solverCodeVersion).toBe(SOLVER_CODE_VERSION)
    expect(out.rankedIds.length).toBe(5) // the WHOLE field ranks — conversions included (the trend clause clear)
    expect(out, 'a retired payload carries no trade').not.toHaveProperty('oddsTrade')
  }, 120_000)

  it('above a 0 tolerance (a household still working) the payload says what the rule gave up and bought, off the same arms', () => {
    const tieTolerance = workingTieTolerance(BASE.paths)
    const out = solve(mintToken(CANDIDATES, undefined, tieTolerance), solveInput({ tieTolerance }))
    if (out.kind !== 'recommended') throw new Error('[test] no recommendation')
    const trade = out.oddsTrade!
    expect(trade.futures).toBe(BASE.paths)
    for (const [plan, arm] of [[trade.pick, out.winner], [trade.today, out.noActionBaseline], [trade.runnerUp!, out.runnerUp!]] as const) {
      expect([plan.id, plan.lasting]).toEqual([arm.id, Math.round(arm.survivalB * BASE.paths)])
    }
    expect(out.rankedIds).toContain(trade.bestOdds.id)
    // The goal ranked on the middle future: the crown is the best middle of the deciding set among the plans inside the line.
    const { evaluations } = runSearch({ base: BASE, candidates: CANDIDATES, seedA: SEED_A, goal: 'leave-more', heirBracket: 0.25, tieTolerance })
    const scored = evaluations.map((e) => {
      if (e.a.kind !== 'scored') throw new Error('[test] a plan did not run')
      return { id: e.id, odds: e.a.score.survival, middle: goalMiddleReal(e.a.distribution, 'leave-more', 0.25) }
    })
    const inside = scored.filter((p) => Math.max(...scored.map((q) => q.odds)) - p.odds <= tieTolerance)
    expect(out.winner.id).toBe(inside.reduce((best, p) => (p.middle > best.middle ? p : best)).id)
  }, 120_000)

  it('REFUSES a token minted over a DIFFERENT run — the fingerprint identity gate (the mutant-killer)', () => {
    // Same token, a run that differs in ONE ranking-affecting input (spending) ⇒ a different
    // fingerprint ⇒ structured refusal. A fingerprint-BLIND gate would recommend here.
    const out = solve(token, solveInput({ base: { ...BASE, annualSpendingReal: 71_000 } }))
    expect(out.kind).toBe('refused')
    if (out.kind !== 'refused') throw new Error('unreachable')
    expect(out.reason).toBe('fingerprint-mismatch')
  })

  it('REFUSES a different OBJECTIVE (a leave-more token can never bless a pay-less-tax solve)', () => {
    const out = solve(token, solveInput({ ranking: { goal: 'pay-less-tax' } }))
    expect(out.kind).toBe('refused')
    if (out.kind !== 'refused') throw new Error('unreachable')
    expect(out.reason).toBe('fingerprint-mismatch')
  })

  it('REFUSES the bucket precondition — a no-overlay run has no split to sequence (§S5 (3))', () => {
    // Fabricate a token whose fingerprint MATCHES a no-overlay run (the mint can't produce one — no
    // conversion candidate to perturb — so the test double-casts to isolate the bucket clause, which
    // sits AFTER the fingerprint check). This proves the second clause fires on its own.
    const noOverlay: SimulationParams = { ...BASE, overlay: undefined, drawdownPolicy: 'proportional' }
    const seqOnly = CANDIDATES.filter((c) => c.conversion === null)
    const fp = solverRunFingerprint(noOverlay, seqOnly, RANKING, { seedA: SEED_A, tieTolerance: 0 })
    const fakeToken = { mintedOver: { fingerprint: fp } } as unknown as OracleClearedToken
    const out = solve(fakeToken, solveInput({ base: noOverlay, candidates: seqOnly }))
    expect(out.kind).toBe('refused')
    if (out.kind !== 'refused') throw new Error('unreachable')
    expect(out.reason).toBe('bucket-precondition')
  })

  it('REFUSES a non-finite / negative tie-tolerance BEFORE the fingerprint gate (input validation, insight 010)', () => {
    // tieTolerance is a ranking-affecting run input; a NaN admits every candidate to the survival-top
    // set. The refusal fires FIRST (deleting it lets solve() fall through to the fingerprint check,
    // where the NaN-encoded tolerance mismatches ⇒ the reason would read 'fingerprint-mismatch').
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -0.01]) {
      const out = solve(token, solveInput({ tieTolerance: bad }))
      expect(out.kind, `tieTolerance ${bad}`).toBe('refused')
      if (out.kind !== 'refused') throw new Error('unreachable')
      expect(out.reason, `tieTolerance ${bad}`).toBe('tie-tolerance-invalid')
    }
  })

  it('REFUSES a leave-more solve with NO heir bracket — NAMED, before the search (§S5 grade honesty)', () => {
    // A leave-more objective without the §1014/IRD discount cannot rank or grade. The refusal is NAMED
    // and fires before the search; deleting it lets runSearch's tier2 throw an UNCAUGHT error instead
    // (solve() would throw rather than return a structured refusal — this test reds on that revert).
    const ranking: SolverRunRanking = { goal: 'leave-more' } // no heirBracket
    const fp = solverRunFingerprint(BASE, CANDIDATES, ranking, { seedA: SEED_A, tieTolerance: 0 })
    const fakeToken = { mintedOver: { fingerprint: fp } } as unknown as OracleClearedToken
    const out = solve(fakeToken, solveInput({ ranking }))
    expect(out.kind).toBe('refused')
    if (out.kind !== 'refused') throw new Error('unreachable')
    expect(out.reason).toBe('heir-bracket-missing')
  })
})

describe('solve() — conversions RANK (the trend clause clear) + the withheld channel stays wired (§S5 (2), insight 092)', () => {
  const token = mintToken()

  it('ranks the WHOLE field — both conversion candidates join rankedIds and the withheld enumeration is EMPTY', () => {
    // The U15 tripwire's named re-wire, proven end-to-end: the partition derives from the token's
    // trend clause (clear: sourced + consumed), so the conversion levers REJOIN the ranked field.
    // This arm is also the partition-revert mutant killer — re-hardcoding
    // `rankable = candidates.filter(c => c.conversion === null)` orphans both ids and reds here.
    const out = solve(token, solveInput())
    if (out.kind !== 'recommended') throw new Error('unreachable')
    expect(out.rankedIds).toHaveLength(5)
    expect(out.rankedIds).toContain('grid:taxable-first:20000')
    expect(out.rankedIds).toContain('grid:taxable-first:40000')
    // No lever is withheld — an empty enumeration here is the CLEAR state, not a dropped channel
    // (insight 092: the channel still exists and re-fills if the clause ever re-blocks).
    expect(out.withheldConversionLevers).toEqual([])
  }, 120_000)

  it('enumerateWithheldConversionLevers is empty for a conversion-free set (nothing to abstain on)', () => {
    expect(enumerateWithheldConversionLevers([])).toEqual([])
  })

  it('enumerateWithheldConversionLevers is empty for a CONVERSION-BEARING set — the live clause is clear (the second re-wired seam)', () => {
    // Pre-sourcing this enumerated every lever with `medicare-trend-unsourced`; the clause now
    // returns null (sourced + consumed) and the enumeration self-empties by construction.
    expect(enumerateWithheldConversionLevers([conv(20_000), conv(40_000)])).toEqual([])
  })

  it('the flip witness — medicareCostTrend is SOURCED and the Part-B pricing mode is trended (both halves of the U14 clause)', () => {
    // The old TRIPWIRE arm (green while unsourced, red the day it sourced) did its job on
    // 2026-07-19: both named seams re-wired in the same change (the partition derivation above +
    // the enumeration clearing). This pin holds the pair in the sourced direction; the
    // lying-mirror direction (sourced entry + unmoved real-flat mode STILL blocks) lives in
    // oracleToken.test's pure-seam arms.
    expect(isUnsourced(medicareCostTrend)).toBe(false)
    expect(PART_B_PRICING_MODE).toBe('trended')
  })

  it('seam (ii): copies the token’s mintedOver.disclosedDirectional onto the payload VERBATIM — the []-hardcode mutant reds here', () => {
    // This suite's FIXTURE tokens carry disclosedDirectional: [], so every other arm exercises the
    // copy only with [] — a `disclosedDirectional: []` hardcode in solve.ts survives them all. (The
    // real mint is NON-empty on any default-assumptions run — methodology.productionMarket +
    // survivorSpendingRatio are live directional substrate; corrected 2026-08-20, this comment used
    // to claim the live mint was empty.) Drive the copy with a NON-empty list:
    // fingerprint is unchanged (disclosedDirectional is NOT a fingerprint input), so solve() recommends
    // and must carry the token's list through verbatim (the hawk phasing law — the figure and its
    // disclosure land together, never fed from an empty default).
    const disclosed = ['medicare-part-b-trend', 'heir-bracket-irs-2026']
    const withDisclosed: OracleClearedToken = {
      ...token,
      mintedOver: { ...token.mintedOver, disclosedDirectional: disclosed },
    }
    const out = solve(withDisclosed, solveInput())
    if (out.kind !== 'recommended') throw new Error('unreachable')
    expect(out.disclosedDirectional).toEqual(disclosed)
  }, 120_000)
})

describe('solve() — the seed-B display discipline + determinism (contract #2)', () => {
  const token = mintToken()

  it('displays seed-B figures (never the seed-A selection score) and marks the pruned scalars never-rendered', () => {
    const out = solve(token, solveInput())
    if (out.kind !== 'recommended') throw new Error('unreachable')
    // The winner arm's distribution IS the seed-B run (not the curse-biased seed-A read). Reconstruct
    // the winner strategy from the FULL ranked field (conversions rank too, post-trend-sourcing) and
    // run it on BOTH seeds to prove which one displays.
    const winnerStrategy = CANDIDATES.find((c) => solverCandidateId(c) === out.winner.id)!
    const [runB] = evaluateCandidates(BASE, [winnerStrategy], deriveSeedB(SEED_A), { heirBracket: 0.25 })
    const [runA] = evaluateCandidates(BASE, [winnerStrategy], SEED_A, { heirBracket: 0.25 })
    if (runB!.kind !== 'scored' || runA!.kind !== 'scored') throw new Error('unreachable')
    expect(out.winner.survivalB).toBe(runB!.score.survival) // displays B
    expect(out.winner.distributionB.terminalValuesReal).toEqual(runB!.distribution.terminalValuesReal)
    // The dispersed world makes A and B genuinely differ — so "displays B" is not vacuously "displays A".
    expect(runB!.distribution.terminalValuesReal).not.toEqual(runA!.distribution.terminalValuesReal)
    // Every pruned scalar is MARKED never-rendered (the curse-biased read must never display).
    for (const p of out.prunedScores) {
      if (p.selectionScoreA !== undefined) expect(p.selectionScoreA.neverRendered).toBe(true)
    }
  }, 120_000)

  it('is BYTE-REPRODUCIBLE from (token, input) — two solves toEqual (deterministic selection, R23)', () => {
    const a = solve(token, solveInput())
    const b = solve(token, solveInput())
    expect(a).toEqual(b)
  }, 120_000)

  it('carries the leave-more skew disclosure (the mean beside the typical bequest — §S2) and a grade axis', () => {
    const out = solve(token, solveInput())
    if (out.kind !== 'recommended') throw new Error('unreachable')
    expect(out.skewDisclosure).toBeDefined() // leave-more ⇒ present
    expect(out.skewDisclosure!.meanReal).toBeGreaterThanOrEqual(0)
    // A non-over-funded household grades on SURVIVAL (the headline axis); the named driver is present.
    expect(out.gradeStatistic).toBe('survival')
    expect(out.namedDriver).toBeTruthy()
    // The grade either resolved or is a NAMED unavailable (never a silent drop) — total path.
    expect(out.grade !== undefined || out.gradeUnavailable !== undefined).toBe(true)
  }, 120_000)
})

describe('gradeAxisFor — survival on-track, the goal dollar in surplus', () => {
  it('pins the regime→axis map', () => {
    expect(gradeAxisFor('leave-more', false)).toBe('survival')
    expect(gradeAxisFor('pay-less-tax', false)).toBe('survival')
    expect(gradeAxisFor('leave-more', true)).toBe('leave-more')
    expect(gradeAxisFor('pay-less-tax', true)).toBe('pay-less-tax')
  })
})

describe('gradeSolveRecommendation — the U15 objective wiring the harness deferred', () => {
  const winner: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
  const runnerUp: CandidateStrategy = { policy: 'pre-tax-first', conversion: null, provenance: 'grid' }

  it('GRADES the leave-more dollar axis (the surplus-regime axis gradeRecommendation throws on) via gradeOnFamily', () => {
    const out = gradeSolveRecommendation({
      base: BASE,
      winner,
      runnerUp,
      seedA: SEED_A,
      statistic: 'leave-more',
      heirBracket: 0.25,
      minPathsOverride: 50,
    })
    expect('grade' in out).toBe(true)
    if (!('grade' in out)) throw new Error('unreachable')
    expect(['just-do-it', 'coin-flip']).toContain(out.grade.grade)
    expect(out.grade.memberMargins).toHaveLength(5) // the full B-family
  }, 120_000)

  it('a leave-more grade with NO heir bracket is a NAMED unavailable (never a throw, never a silent grade)', () => {
    const out = gradeSolveRecommendation({ base: BASE, winner, runnerUp, seedA: SEED_A, statistic: 'leave-more', heirBracket: undefined, minPathsOverride: 50 })
    expect('unavailable' in out).toBe(true)
  })

  it('a base below the live 16k B-floor is a NAMED unavailable (the grade path stays total — insight 092)', () => {
    // No override ⇒ the live 16,000-path floor; BASE is 256 paths ⇒ below-floor ⇒ unavailable, not a throw.
    const out = gradeSolveRecommendation({ base: BASE, winner, runnerUp, seedA: SEED_A, statistic: 'survival', heirBracket: undefined })
    expect('unavailable' in out).toBe(true)
    if (!('unavailable' in out)) throw new Error('unreachable')
    expect(out.unavailable).toMatch(/floor/)
  }, 120_000)

  it('a demotion-axis-uncalibrated throw PROPAGATES out — a fail-closed guard is never laundered to a calm unavailable (§S5 grade honesty)', () => {
    // A conversion winner over a NON-conversion runner-up on the pay-less-tax DOLLAR axis trips
    // gradeOnFamily's demotion-axis guard (the 0.02 margin is survival-fraction units). The narrowed
    // catch demotes ONLY a GradeFloorRefusal — this Error must escape. The OLD broad catch swallowed
    // it into { unavailable }, so this reds on a revert.
    expect(() =>
      gradeSolveRecommendation({
        base: BASE,
        winner: conv(20_000), // has a conversion
        runnerUp: { policy: 'pre-tax-first', conversion: null, provenance: 'grid' }, // none
        seedA: SEED_A,
        statistic: 'pay-less-tax',
        heirBracket: undefined,
        minPathsOverride: 50,
      }),
    ).toThrow(/SURVIVAL axis only/)
  }, 120_000)
})

// ---------------------------------------------------------------------------------------------
// Solver 18 (council wf_61a00a4d-cc4): the conversion-near-tie demotion also reads the best-ranked scored
// candidate that converts nothing, where the winner and the runner-up both convert, on the survival axis.
// THE FIXTURE that exercises it (re-measured 2026-12-23, ledger v30's 2027 figures, this BASE at seedA 0xa11ce, leave-more): with a
// proportional conversion pair beside the three conversion-0 orders, the crown is `grid:proportional:40000`,
// the runner-up `grid:proportional:20000`, and `grid:proportional:0` ranks third — all three on the same
// seed-A survival (235 of 256 paths), `health`'s exact-tie shape (at a $250,000 basis the third lasted in 236 and won before v30; now all three tie on 235 there too).
// ---------------------------------------------------------------------------------------------
const pconv = (amount: number): CandidateStrategy => ({
  policy: 'proportional',
  conversion: { annualAmountReal: amount, startYearOffset: 0, years: 3 },
  provenance: 'grid',
  anchoredRail: { kind: 'bracket-edge', edge: 100_000 + amount, calendarYear: 2026, firstCrossingYear: null },
})
const COMPARATOR_ROSTER: readonly CandidateStrategy[] = [CANDIDATES[0]!, CANDIDATES[1]!, CANDIDATES[2]!, pconv(20_000), pconv(40_000)]

/** Drive a grade stage call for call (the sync driver's semantics) and RECORD every call it yields. */
function recordGrade(opts: Parameters<typeof gradeSolveRecommendationSteps>[0]): { readonly calls: readonly EvalCall[]; readonly out: GradeSolveOutcome } {
  const calls: EvalCall[] = []
  const steps = gradeSolveRecommendationSteps(opts)
  let step = steps.next()
  while (!step.done) {
    calls.push(...step.value)
    step = steps.next(step.value.map((c) => () => evaluateCall(c)))
  }
  return { calls, out: step.value }
}

describe('solve() — the conversion demotion reads the best plan that converts nothing (solver 18)', () => {
  const token = mintToken(COMPARATOR_ROSTER, [undefined, undefined, undefined, 20_000, 40_000])
  const input = solveInput({ candidates: COMPARATOR_ROSTER })
  const W = pconv(40_000)
  const R = pconv(20_000)
  const N = CANDIDATES[2]! // grid:proportional:0
  const gradeOpts = { base: BASE, winner: W, runnerUp: R, seedA: SEED_A, heirBracket: undefined, minPathsOverride: 50 } as const

  it('crown, runner-up and rankedIds are the shipped selection’s — the grade moves none of them (a fixture that exercises the new test)', () => {
    const out = solve(token, input)
    if (out.kind !== 'recommended') throw new Error(`expected recommended, got ${out.kind}`)
    // The independent path to the selection: the search + selectRecommendation, no grade anywhere.
    const search = runSearch({ base: BASE, candidates: COMPARATOR_ROSTER, seedA: SEED_A, goal: 'leave-more', heirBracket: 0.25, tieTolerance: 0 })
    const sel = selectRecommendation(search)
    if (sel.kind !== 'selected') throw new Error('unreachable')
    expect(out.rankedIds).toEqual(sel.rankedIds)
    expect(out.winner.id).toBe(sel.winnerId)
    expect(out.runnerUp?.id).toBe(sel.runnerUpId)
    // Premise: the new test applies here (both convert, survival axis, a scored plan that converts nothing ranked).
    expect([out.winner.id, out.runnerUp?.id, out.gradeStatistic]).toEqual(['grid:proportional:40000', 'grid:proportional:20000', 'survival'])
    const n = bestNoConversionIndex(sel, search.evaluations.map((e) => e.a))
    expect(n !== undefined ? search.evaluations[n]!.id : undefined).toBe('grid:proportional:0')
    // The shipped grade IS the grade read against that comparator, and its pair margins are the runner-up-only read’s.
    const withComparator = gradeSolveRecommendation({ ...gradeOpts, statistic: 'survival', noConversionComparator: N })
    const runnerUpOnly = gradeSolveRecommendation({ ...gradeOpts, statistic: 'survival' })
    if (!('grade' in withComparator) || !('grade' in runnerUpOnly)) throw new Error('both grades must read')
    expect(out.grade).toEqual(withComparator.grade)
    expect(withComparator.grade.memberMargins).toEqual(runnerUpOnly.grade.memberMargins)
    // Council wf_be96737b-9a7: the grade read the comparator, so the payload names it, ranks read off the shipped order.
    expect(withComparator.noConversionRead).toBe('comparator')
    expect('noConversionRead' in runnerUpOnly, 'both convert and no comparator was handed in: none read').toBe(false)
    const baselineRank = sel.rankedIds.indexOf(out.noActionBaseline.id)
    expect(out.noActionBaseline.id).toBe('conventional:taxable-first:0')
    expect(out.noConversionComparator).toEqual({
      id: 'grid:proportional:0',
      policy: 'proportional',
      isPlanToday: false,
      ranksAboveToday: sel.rankedIds.indexOf('grid:proportional:0') < baselineRank,
      winnerTwin: 'is-comparator', // the winner is grid:proportional:40000, so its own order at 0 IS the comparator
    })
  }, 300_000)

  it('the comparator rides every member’s call, CRN-paired: the grade equals one built from SEPARATE winner/runner-up and winner/comparator calls', () => {
    const { calls, out } = recordGrade({ ...gradeOpts, statistic: 'survival', noConversionComparator: N })
    expect(calls).toHaveLength(5)
    for (const c of calls) expect(c.candidates).toEqual([W, R, N])
    if (!('grade' in out)) throw new Error('unreachable')
    // Independent families: each candidate simulates alone on the member seed, so a call holding only the pair and a
    // call holding only winner + comparator must give the same per-path outcomes as the shared call.
    const seedB = deriveSeedB(SEED_A)
    const family: Array<readonly number[]> = []
    const noConversionFamily: Array<readonly number[]> = []
    const displayReads: Array<{ winnerSurvival: number; runnerUpSurvival: number }> = []
    for (let i = 0; i < 5; i++) {
      const seed = deriveBFamilyMember(seedB, i)
      const [w, r] = evaluateCandidates(BASE, [W, R], seed)
      const [w2, c] = evaluateCandidates(BASE, [W, N], seed)
      family.push(pairedDecisionDiffs(w!, r!, 'survival'))
      noConversionFamily.push(pairedDecisionDiffs(w2!, c!, 'survival'))
      if (w!.kind === 'scored' && r!.kind === 'scored') displayReads.push({ winnerSurvival: w!.score.survival, runnerUpSurvival: r!.score.survival })
    }
    const expected = gradeOnFamily({ family, statistic: 'survival', winnerHasConversion: true, runnerUpHasConversion: true, noConversionFamily, displayReads, minPathsOverride: 50 })
    expect(out.grade).toEqual(expected)
    expect(out.noConversionRead, 'the comparator was read on every member').toBe('comparator')
  }, 300_000)

  it('IDENTICAL: a runner-up that converts nothing — the comparator is never evaluated and the grade is the solver-17 grade', () => {
    const base17 = recordGrade({ ...gradeOpts, runnerUp: N, statistic: 'survival' })
    const with18 = recordGrade({ ...gradeOpts, runnerUp: N, statistic: 'survival', noConversionComparator: CANDIDATES[1]! })
    for (const c of with18.calls) expect(c.candidates).toEqual([W, N])
    expect(with18.calls).toEqual(base17.calls)
    expect(with18.out).toEqual(base17.out)
    // The runner-up IS the plan that converts nothing the demotion read (its first operand).
    expect('grade' in with18.out && with18.out.noConversionRead).toBe('runner-up')
  }, 300_000)

  it('DOLLAR AXIS: on pay-less-tax and leave-more the comparator is never evaluated, never throws, and the grade is unchanged', () => {
    for (const [statistic, heirBracket] of [['pay-less-tax', undefined], ['leave-more', 0.25]] as const) {
      const without = recordGrade({ ...gradeOpts, statistic, heirBracket })
      const withC = recordGrade({ ...gradeOpts, statistic, heirBracket, noConversionComparator: N })
      for (const c of withC.calls) expect(c.candidates, statistic).toEqual([W, R])
      expect(withC.calls, statistic).toEqual(without.calls)
      expect(withC.out, statistic).toEqual(without.out)
      expect('grade' in withC.out, `${statistic}: graded, not withheld or unavailable`).toBe(true)
      expect('noConversionRead' in withC.out, `${statistic}: no comparator applies on a dollar axis, so none was read`).toBe(false)
    }
  }, 300_000)

  it('a comparator INFEASIBLE on a member: the pair’s coin-flip stands (the comparator can only demote); a pair reading just-do-it is withheld', () => {
    // Plant the comparator's outcome on ONE member as infeasible (the third outcome of the first member's call).
    const plantedFirstMember = (opts: Parameters<typeof gradeSolveRecommendationSteps>[0]): GradeSolveOutcome => {
      const steps = gradeSolveRecommendationSteps(opts)
      let step = steps.next()
      while (!step.done) {
        step = steps.next(
          step.value.map((c, i) => () => {
            const out = evaluateCall(c)
            if (i !== 0 || out.length !== 3) return out
            return [out[0]!, out[1]!, { kind: 'infeasible' as const, candidate: out[2]!.candidate, reason: 'planted', pathIndex: 0 }]
          }),
        )
      }
      return step.value
    }
    // The pair alone reads coin-flip (W over R = proportional 20k: margins 0 and −1/256, inside every band — measured
    // on this BASE): the planted failure cannot change that, so the pair's own grade is returned.
    const pairCoinFlip = plantedFirstMember({ ...gradeOpts, statistic: 'survival', noConversionComparator: N })
    const pairOnly = gradeSolveRecommendation({ ...gradeOpts, statistic: 'survival' })
    if (!('grade' in pairCoinFlip) || !('grade' in pairOnly)) throw new Error('the coin-flip pair must still grade')
    expect(pairOnly.grade.grade).toBe('coin-flip')
    expect(pairCoinFlip.grade).toEqual(pairOnly.grade)
    expect('noConversionRead' in pairCoinFlip, 'a comparator unreadable on a member was not read').toBe(false)
    // A pair reading just-do-it (W over a $400,000 × 3 pre-tax-first conversion, every member 5–6 SE clear): the
    // comparator might have demoted it and cannot be read, so the grade is withheld, named.
    const farRunnerUp: CandidateStrategy = { policy: 'pre-tax-first', conversion: { annualAmountReal: 400_000, startYearOffset: 0, years: 3 }, provenance: 'grid' }
    const farPair = gradeSolveRecommendation({ ...gradeOpts, runnerUp: farRunnerUp, statistic: 'survival' })
    if (!('grade' in farPair)) throw new Error('unreachable')
    expect(farPair.grade.grade).toBe('just-do-it')
    const withheld = plantedFirstMember({ ...gradeOpts, runnerUp: farRunnerUp, statistic: 'survival', noConversionComparator: N })
    expect(withheld).toEqual({ unavailable: expect.stringMatching(/converts nothing is infeasible/) })
  }, 300_000)

  it('a comparator that converts is refused (a caller bug, loud)', () => {
    expect(() => gradeSolveRecommendation({ ...gradeOpts, statistic: 'survival', noConversionComparator: pconv(10_000) })).toThrow(/converts nothing/)
  })
})

/** Mint a token over ANY (base, roster, ranking) through the same harness runners `mintToken` uses (its BASE-bound twin). */
function mintFor(base: SimulationParams, candidates: readonly CandidateStrategy[], ranking: SolverRunRanking, perturbIndex: number): OracleClearedToken {
  const oracleOut = runOptimalityOracle(SOLVER_CASES)
  if (!('report' in oracleOut)) throw new Error('the committed oracle roster must pass')
  const stabilityOut = runRankingStability({ base, candidates, seedA: SEED_A, seedB: deriveSeedB(SEED_A), perturbIndex, siblingIndex: 0, ranking, tieTolerance: 0 })
  if (!('report' in stabilityOut)) throw new Error('stability must pass')
  const mint = mintOracleToken({
    params: base,
    candidateConversionAmounts: candidates.map((c) => (c.conversion as RothConversionAmountPlan | null)?.annualAmountReal),
    todayEpochDay: TODAY,
    oracleReport: oracleOut.report,
    stabilityReport: stabilityOut.report,
  })
  if (!('token' in mint)) throw new Error(`token must mint: ${JSON.stringify((mint as { withheld: unknown }).withheld)}`)
  return mint.token
}

describe('solve() — the payload names the plan the demotion read only when the grade read one (council wf_be96737b-9a7)', () => {
  it('the runner-up converts nothing: the field IS the runner-up (red if the runner-up arm read bestNoConversionIndex instead)', () => {
    // Re-measured 2026-12-23 (ledger v30's 2027 figures) on BASE at SEED_A (leave-more → the survival axis): the crown is grid:proportional:40000, the
    // runner-up grid:proportional:0, and grid:pre-tax-first:0 ranks third — what bestNoConversionIndex would name.
    const roster: readonly CandidateStrategy[] = [CANDIDATES[0]!, CANDIDATES[1]!, CANDIDATES[2]!, pconv(40_000)]
    const out = solve(mintFor(BASE, roster, RANKING, 3), solveInput({ candidates: roster }))
    if (out.kind !== 'recommended') throw new Error(`expected recommended, got ${out.kind}`)
    expect([out.winner.id, out.runnerUp?.id, out.gradeStatistic]).toEqual(['grid:proportional:40000', 'grid:proportional:0', 'survival'])
    expect(out.grade, 'premise: the grade was read').toBeDefined()
    expect(out.noConversionComparator?.id).toBe(out.runnerUp?.id)
    expect(out.noConversionComparator?.winnerTwin).toBe('is-comparator')
  }, 300_000)

  it('a DOLLAR axis with a converting winner and runner-up and a scored plan that converts nothing: the field is absent', () => {
    // Measured 2026-12-03, the order unmoved on 2026-12-23 (ledger v30): a rich household (surplus) ranks grid:proportional:80000 over grid:proportional:40000 on the
    // leave-more dollar axis, with grid:proportional:0 scored below them — the comparator exists but no test applies.
    const RICH: SimulationParams = {
      ...BASE,
      initialPortfolio: 4_000_000,
      overlay: { ...BASE.overlay!, buckets: { taxable: 1_500_000, pretax: 2_000_000, roth: 500_000 }, initialTaxableBasis: 1_000_000 },
    }
    const roster: readonly CandidateStrategy[] = [CANDIDATES[0]!, CANDIDATES[2]!, pconv(20_000), pconv(40_000), pconv(80_000)]
    const out = solve(mintFor(RICH, roster, RANKING, 2), solveInput({ base: RICH, candidates: roster }))
    if (out.kind !== 'recommended') throw new Error(`expected recommended, got ${out.kind}`)
    expect([out.winner.id, out.runnerUp?.id, out.gradeStatistic, out.surplusRegime]).toEqual(['grid:proportional:80000', 'grid:proportional:40000', 'leave-more', true])
    expect(out.rankedIds).toContain('grid:proportional:0')
    expect(out.grade, 'premise: the grade was read').toBeDefined()
    expect('noConversionComparator' in out).toBe(false)
  }, 300_000)
})

describe('noConversionComparatorFor — the plan the demotion read, described off the shipped ranking (council wf_be96737b-9a7)', () => {
  const cand = (policy: CandidateStrategy['policy'], amount: number, provenance: CandidateStrategy['provenance'] = 'grid'): CandidateStrategy => ({
    policy,
    conversion: amount === 0 ? null : { annualAmountReal: amount, startYearOffset: 0, years: 3 },
    provenance,
  })
  const scored = (c: CandidateStrategy) => ({ id: solverCandidateId(c), candidate: c, a: { kind: 'scored', candidate: c } as unknown as CandidateOutcome })
  const infeasible = (c: CandidateStrategy) => ({ id: solverCandidateId(c), candidate: c, a: { kind: 'infeasible', candidate: c, reason: 'x', pathIndex: 0 } as CandidateOutcome })
  const anchor = (c: CandidateStrategy) => ({ id: solverCandidateId(c), policy: c.policy, conversion: c.conversion })
  // `health`'s shape: the winner converts in brokerage-first order, the runner-up converts too, the plan read is a little
  // from each with no conversion, and the plan today is pre-tax first with no conversion.
  const W = cand('taxable-first', 15_335)
  const R = cand('taxable-first', 30_000)
  const C = cand('proportional', 0)
  const T = cand('taxable-first', 0, 'conventional-baseline')
  const B = cand('pre-tax-first', 0, 'user-baseline')

  it('another order, the winner’s own order at 0 scored below it: ranked-below, above the plan today', () => {
    const evaluations = [scored(W), scored(R), scored(C), scored(T), scored(B)]
    const out = noConversionComparatorFor({ evaluations, rankedIndices: [0, 1, 2, 4, 3], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(B) })
    expect(out).toEqual({ id: 'grid:proportional:0', policy: 'proportional', isPlanToday: false, ranksAboveToday: true, winnerTwin: 'ranked-below' })
  })

  it('the winner’s twin infeasible on seed-set A, or absent from the roster: unscored', () => {
    const withInfeasible = [scored(W), scored(R), scored(C), scored(B), infeasible(T)]
    expect(noConversionComparatorFor({ evaluations: withInfeasible, rankedIndices: [0, 1, 2, 3, 4], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(B) }).winnerTwin).toBe('unscored')
    const withoutTwin = [scored(W), scored(R), scored(C), scored(B)]
    expect(noConversionComparatorFor({ evaluations: withoutTwin, rankedIndices: [0, 1, 2, 3], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(B) }).winnerTwin).toBe('unscored')
  })

  it('the comparator IS the winner’s twin, whatever its id arm (the runner-up on `order`, or solver 18’s)', () => {
    const asRunnerUp = [scored(W), scored(T), scored(C), scored(B)]
    expect(noConversionComparatorFor({ evaluations: asRunnerUp, rankedIndices: [0, 1, 2, 3], winnerIndex: 0, comparatorIndex: 1, baseline: anchor(B) })).toEqual({
      id: 'conventional:taxable-first:0', policy: 'taxable-first', isPlanToday: false, ranksAboveToday: true, winnerTwin: 'is-comparator',
    })
    const gridTwin = cand('taxable-first', 0)
    const asComparator = [scored(W), scored(R), scored(gridTwin), scored(B)]
    expect(noConversionComparatorFor({ evaluations: asComparator, rankedIndices: [0, 1, 2, 3], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(B) }).winnerTwin).toBe('is-comparator')
  })

  it('a comparator ranked below a CONVERTING plan today: ranksAboveToday false (reachable: the plan today converts, so bestNoConversionIndex passes over it)', () => {
    const today = cand('pre-tax-first', 10_000, 'user-baseline')
    const evaluations = [scored(W), scored(R), scored(C), scored(T), scored(today)]
    const out = noConversionComparatorFor({ evaluations, rankedIndices: [0, 1, 4, 2, 3], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(today) })
    expect([out.isPlanToday, out.ranksAboveToday, out.winnerTwin]).toEqual([false, false, 'ranked-below'])
  })

  it('the recommended plan IS the plan today (it converts): every plan ranks below it, so ranksAboveToday is false by construction (review F2; the hinge chooses its branch anyway)', () => {
    const today = cand('taxable-first', 15_335, 'user-baseline')
    const evaluations = [scored(today), scored(R), scored(C), scored(T)]
    const out = noConversionComparatorFor({ evaluations, rankedIndices: [0, 1, 2, 3], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(today) })
    expect(out).toEqual({ id: 'grid:proportional:0', policy: 'proportional', isPlanToday: false, ranksAboveToday: false, winnerTwin: 'ranked-below' })
  })

  it('the plan today’s twin is the plan today (the shared isBaselinePlan): isPlanToday, never ranked above itself, even placed before the baseline', () => {
    const todayProp = cand('proportional', 0, 'user-baseline') // baseline:proportional:0; the grid twin C sorts just before it
    const evaluations = [scored(W), scored(R), scored(C), scored(todayProp)]
    const out = noConversionComparatorFor({ evaluations, rankedIndices: [0, 1, 2, 3], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(todayProp) })
    expect([out.isPlanToday, out.ranksAboveToday]).toEqual([true, false])
    // A plan in another order that ranks between the twin and the baseline does NOT rank above the plan today.
    const D = cand('bracket-fill', 0)
    const between = [scored(W), scored(R), scored(C), scored(D), scored(todayProp)]
    expect(noConversionComparatorFor({ evaluations: between, rankedIndices: [0, 1, 2, 3, 4], winnerIndex: 0, comparatorIndex: 3, baseline: anchor(todayProp) }).ranksAboveToday).toBe(false)
  })

  it('refuses a comparator that converts, and a scored twin ranked above the comparator (not the plan the grade read)', () => {
    const evaluations = [scored(W), scored(R), scored(C), scored(T), scored(B)]
    expect(() => noConversionComparatorFor({ evaluations, rankedIndices: [0, 1, 2, 3, 4], winnerIndex: 0, comparatorIndex: 1, baseline: anchor(B) })).toThrow(/converts/)
    expect(() => noConversionComparatorFor({ evaluations, rankedIndices: [0, 1, 3, 2, 4], winnerIndex: 0, comparatorIndex: 2, baseline: anchor(B) })).toThrow(/twin ranks above/)
  })
})

describe('solve() → the wire round-trip (§S5 (4))', () => {
  const token = mintToken()

  it('packSolveWire → solveFromWire reconstructs the recommendation byte-identically (buffers ↔ number[])', () => {
    const out = solve(token, solveInput())
    if (out.kind !== 'recommended') throw new Error('unreachable')
    const view = solveFromWire(packSolveWire(out))
    expect(view.ok).toBe(true)
    if (!view.ok) throw new Error('unreachable')
    expect(view.payload).toEqual(out) // number[] → Float64 → number[] is exact for the doubles
  }, 120_000)

  it('the winner arm’s essentials-floor track SURVIVES the wire (a budget household’s floor is never dropped — FIX 7)', () => {
    // A hand-built floor-carrying arm (no engine run needed): the packer must carry `distributionB.floor`
    // across as an Int32 buffer + a cloned fraction, and armFromWire must widen it back. Reverting the
    // packer drops the floor ⇒ the reconstructed arm has no `.floor` ⇒ this reds.
    const withFloor: SolveArm = {
      id: 'conventional:taxable-first:0',
      policy: 'taxable-first',
      conversion: null,
      distributionB: {
        terminalValuesReal: [10, 20, 30],
        depletionYears: [NEVER_DEPLETED, 5, NEVER_DEPLETED],
        survivalFraction: 2 / 3,
        floor: { survivalFraction: 1, depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED, NEVER_DEPLETED] },
      },
      headlineStatisticB: 12_345,
      survivalB: 2 / 3,
    }
    const noFloor: SolveArm = {
      id: 'grid:pre-tax-first:0',
      policy: 'pre-tax-first',
      conversion: null,
      distributionB: { terminalValuesReal: [1, 2, 3], depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED, 7], survivalFraction: 2 / 3 },
      headlineStatisticB: 100,
      survivalB: 2 / 3,
    }
    const payload: SolvePayload = {
      kind: 'recommended',
      goal: 'leave-more',
      heirBracket: 0.25,
      seedA: SEED_A,
      seedB: deriveSeedB(SEED_A),
      winner: withFloor,
      runnerUp: noFloor,
      noActionBaseline: withFloor,
      rankedIds: ['conventional:taxable-first:0', 'grid:pre-tax-first:0'],
      prunedScores: [],
      noChange: true,
      surplusRegime: false,
      grade: undefined,
      gradeStatistic: 'survival',
      gradeUnavailable: undefined,
      namedDriver: 'sampling-noise-near-tie',
      skewDisclosure: undefined,
      // A REAL value (not undefined): pins that the packer/unpacker spread carries the field — a
      // future enumerating packer that forgets deltaSkew fails the equality below.
      deltaSkew: { meanReal: 12_345, medianReal: 4_000, p10Real: -1_000, p90Real: 30_000, skewDirection: 'upside', meanMinusMedianReal: 8_345 },
      withheldConversionLevers: [],
      disclosedDirectional: [],
      solverCodeVersion: SOLVER_CODE_VERSION,
    }
    const view = solveFromWire(packSolveWire(payload))
    expect(view.ok).toBe(true)
    if (!view.ok || view.payload.kind !== 'recommended') throw new Error('unreachable')
    // The delta skew rides the wire intact (structured-clone spread, never dropped by the packer).
    expect(view.payload.deltaSkew).toEqual(payload.deltaSkew)
    // The floor track round-trips (Int32 → number[]); the packer no longer drops it.
    expect(view.payload.winner.distributionB.floor).toEqual({
      survivalFraction: 1,
      depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED, NEVER_DEPLETED],
    })
    // Presence-keyed: a floor-less arm stays floor-less across the wire (absence preserved).
    expect('floor' in view.payload.runnerUp!.distributionB).toBe(false)
  })
})

// ---------------------------------------------------------------------------------------------
// The DELTA skew disclosure (the median-advantage increment, 2026-07-23): the hero's "$X more"
// is a MEAN of the CRN-paired per-path winner-vs-baseline goal differences, and the payload now
// carries that vector's skew so U16 can qualify the mean with the TYPICAL future's gain. Four
// pins: (1) the live arc carries it with internal + hero coherence; (2) a COMMITTED zero-vol
// fixture world reproduces the hero delta BYTE-EXACTLY (mean ≡ median ≡ headline difference —
// linearity with every path identical); (3) the winner-positive sign convention on BOTH goals
// (the argument-order mutant killer); (4) the honest-undefined arms (never a throw in payload
// assembly).
// ---------------------------------------------------------------------------------------------
describe('solve() — the DELTA skew disclosure (the median-advantage increment)', () => {
  it('the live solve carries deltaSkew, internally consistent and coherent with the hero delta', () => {
    const out = solve(mintToken(), solveInput())
    expect(out.kind).toBe('recommended')
    if (out.kind !== 'recommended') throw new Error('unreachable')
    const s = out.deltaSkew
    expect(s, 'the tax-aware live solve always has the delta lens').toBeDefined()
    if (s === undefined) throw new Error('unreachable')
    // Internal consistency: the gap field IS mean − median, and the direction matches its sign.
    expect(s.meanMinusMedianReal).toBe(s.meanReal - s.medianReal)
    const dir = s.meanMinusMedianReal > 0 ? 'upside' : s.meanMinusMedianReal < 0 ? 'downside' : 'symmetric'
    expect(s.skewDirection).toBe(dir)
    // COHERENCE with the hero: mean(paired diffs) reproduces the goal-oriented headline delta
    // (exact linearity up to float summation order — bound the dust well under a display cent).
    const heroDelta =
      out.goal === 'leave-more'
        ? out.winner.headlineStatisticB - out.noActionBaseline.headlineStatisticB
        : out.noActionBaseline.headlineStatisticB - out.winner.headlineStatisticB
    expect(Math.abs(s.meanReal - heroDelta)).toBeLessThan(1e-4)
  })

  it('COMMITTED zero-vol fixture (case iv, leave-more): deltaSkew reproduces the hero delta BYTE-EXACTLY, symmetric', () => {
    const fixture = SOLVER_CASES.find((c) => c.id === 'case-iv-leave-more-inversion')
    expect(fixture, 'the case-(iv) leave-more fixture is committed').toBeDefined()
    if (fixture === undefined) throw new Error('unreachable')
    const base = fixture.buildBase()
    const candidates = fixture.buildCandidates()
    expect(candidates.length).toBeGreaterThanOrEqual(2)
    const hb = fixture.preconditions.heirBracket
    expect(hb, 'case (iv) declares its heir bracket').toBeDefined()
    // The hand-derived BEST vs the conversion-0 baseline — the exact pair a live crown displays.
    const bestId = fixture.expectedRankingIds[0]!
    const winnerC = candidates.find((c) => solverCandidateId(c) === bestId)!
    const baselineC = candidates.find((c) => c.conversion === null)!
    const [w, b] = evaluateCandidates(base, [winnerC, baselineC], fixture.seed, { heirBracket: hb! })
    const s = deltaSkewFor(w!, b!, fixture.goal, hb)
    expect(s).toBeDefined()
    if (s === undefined || w!.kind !== 'scored' || b!.kind !== 'scored') throw new Error('unreachable')
    // Zero-vol: every path identical ⇒ mean ≡ median ≡ the headline difference, byte-exact.
    const heroDelta = w!.score.afterTaxBequestMeanReal! - b!.score.afterTaxBequestMeanReal!
    expect(s.meanReal).toBe(heroDelta)
    expect(s.medianReal).toBe(heroDelta)
    expect(s.skewDirection).toBe('symmetric')
    expect(heroDelta, 'case (iv): the conversion winner leaves MORE after tax').toBeGreaterThan(0)
  })

  it('the sign convention is WINNER-POSITIVE on both goals (the hero orientation — argument-order mutant killer)', () => {
    const dist = (terminalTaxable: number, lifetimeTax: number) => ({
      terminalValuesReal: [terminalTaxable, terminalTaxable],
      depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED],
      survivalFraction: 1,
      taxAware: {
        lifetimeTaxPaidReal: [lifetimeTax, lifetimeTax],
        terminalTaxableReal: [terminalTaxable, terminalTaxable],
        terminalPretaxReal: [0, 0],
        terminalRothReal: [0, 0],
        terminalHsaReal: [0, 0],
        terminalTaxableBasisReal: [terminalTaxable, terminalTaxable],
        lifetimeNetPremiumReal: [0, 0],
        lifetimeMedicareCostReal: [0, 0],
      },
    })
    const scored = (terminalTaxable: number, lifetimeTax: number) =>
      ({
        kind: 'scored',
        candidate: { policy: 'taxable-first', conversion: null, provenance: 'grid' },
        distribution: dist(terminalTaxable, lifetimeTax),
        score: { survival: 1 },
      }) as unknown as Parameters<typeof deltaSkewFor>[0]
    // leave-more: the winner LEAVES 10k more per path ⇒ +10,000 exactly (winner-positive).
    const lm = deltaSkewFor(scored(110_000, 5_000), scored(100_000, 5_000), 'leave-more', 0.25)
    expect(lm).toBeDefined()
    expect(lm!.meanReal).toBe(10_000)
    // pay-less-tax: the winner PAYS 4k less per path ⇒ +4,000 exactly (winner-positive).
    const plt = deltaSkewFor(scored(100_000, 6_000), scored(100_000, 10_000), 'pay-less-tax', undefined)
    expect(plt).toBeDefined()
    expect(plt!.meanReal).toBe(4_000)
  })

  it('pay-less-tax ranks ALL-IN: the skew reads the all-in diffs (winner 200/50/10 vs baseline 300/0/0 ⇒ +40, not the income-tax +100)', () => {
    const allInScored = (tax: readonly number[], premium: readonly number[], medicare: readonly number[]) =>
      ({
        kind: 'scored',
        candidate: { policy: 'taxable-first', conversion: null, provenance: 'grid' },
        distribution: {
          terminalValuesReal: tax.map(() => 0),
          depletionYears: tax.map(() => NEVER_DEPLETED),
          survivalFraction: 1,
          taxAware: {
            lifetimeTaxPaidReal: tax, terminalTaxableReal: tax.map(() => 0), terminalPretaxReal: tax.map(() => 0),
            terminalRothReal: tax.map(() => 0), terminalHsaReal: tax.map(() => 0), terminalTaxableBasisReal: tax.map(() => 0),
            lifetimeNetPremiumReal: premium, lifetimeMedicareCostReal: medicare,
          },
        },
        score: { survival: 1 },
      }) as unknown as Parameters<typeof deltaSkewFor>[0]
    const flat = deltaSkewFor(allInScored([200, 200], [50, 50], [10, 10]), allInScored([300, 300], [0, 0], [0, 0]), 'pay-less-tax', undefined)
    expect(flat!.meanReal).toBe(40)
    // A PRICED multi-path world (non-dyadic, every addend varying): the linearity identity mean(diffs) ≡ the
    // all-in headline delta holds to float dust (toBeCloseTo — solve.ts: exact only on zero-vol).
    const wTax = [200.1, 250.7, 230.3]
    const wPrem = [50.2, 30.9, 70.4]
    const wMed = [10.3, 15.1, 5.7]
    const bTax = [300.9, 310.2, 290.6]
    const bPrem = [0.4, 20.8, 10.1]
    const bMed = [0, 0, 0]
    const priced = deltaSkewFor(allInScored(wTax, wPrem, wMed), allInScored(bTax, bPrem, bMed), 'pay-less-tax', undefined)
    const meanOfSum = (t: readonly number[], p: readonly number[], m: readonly number[]) => t.reduce((s, x, i) => s + x + p[i]! + m[i]!, 0) / t.length
    expect(priced!.meanReal).toBeCloseTo(meanOfSum(bTax, bPrem, bMed) - meanOfSum(wTax, wPrem, wMed), 9)
  })

  it('COMMITTED zero-vol fixture (case vi, pay-less-tax ALL-IN): deltaSkew reproduces the all-in hero delta BYTE-EXACTLY (Object.is)', () => {
    const fixture = SOLVER_CASES.find((c) => c.id === 'case-vi-all-in-aca-trap')
    if (fixture === undefined) throw new Error('the case-(vi) all-in fixture is committed')
    const [best, other] = fixture.buildCandidates().slice().sort((x, y) =>
      solverCandidateId(x) === fixture.expectedRankingIds[0] ? -1 : solverCandidateId(y) === fixture.expectedRankingIds[0] ? 1 : 0,
    )
    const [w, b] = evaluateCandidates(fixture.buildBase(), [best!, other!], fixture.seed)
    if (w!.kind !== 'scored' || b!.kind !== 'scored') throw new Error('unreachable')
    const s = deltaSkewFor(w!, b!, 'pay-less-tax', undefined)
    const heroDelta = b!.score.lifetimeAllInCostMeanReal! - w!.score.lifetimeAllInCostMeanReal!
    expect(Object.is(s!.meanReal, heroDelta)).toBe(true)
    expect(heroDelta, 'case (vi): the all-in winner costs LESS all-in').toBeGreaterThan(0)
    // …while it pays MORE income tax — so an income-tax skew would carry the wrong SIGN.
    expect(b!.score.lifetimeTaxMeanReal! - w!.score.lifetimeTaxMeanReal!).toBeLessThan(0)
  })

  it('honest-undefined: no tax lens or a leave-more goal without a declared heir bracket carries undefined, never a throw', () => {
    const candidate = { policy: 'taxable-first', conversion: null, provenance: 'grid' }
    const bareDistribution = { terminalValuesReal: [1, 2], depletionYears: [NEVER_DEPLETED, NEVER_DEPLETED], survivalFraction: 1 }
    const bare = {
      kind: 'scored',
      candidate,
      distribution: bareDistribution,
      score: { survival: 1 },
    } as unknown as Parameters<typeof deltaSkewFor>[0]
    expect(deltaSkewFor(bare, bare, 'pay-less-tax', undefined)).toBeUndefined()
    const taxed = {
      kind: 'scored',
      candidate,
      distribution: {
        ...bareDistribution,
        taxAware: {
          lifetimeTaxPaidReal: [1, 1], terminalTaxableReal: [1, 1], terminalPretaxReal: [0, 0],
          terminalRothReal: [0, 0], terminalHsaReal: [0, 0], terminalTaxableBasisReal: [1, 1],
          lifetimeNetPremiumReal: [0, 0], lifetimeMedicareCostReal: [0, 0],
        },
      },
      score: { survival: 1 },
    } as unknown as Parameters<typeof deltaSkewFor>[0]
    expect(deltaSkewFor(taxed, taxed, 'leave-more', undefined)).toBeUndefined()
  })
})

/**
 * THE DISPLAYED BASELINE IS THE HOUSEHOLD'S OWN PLAN (re-anchored 2026-08-03) — the seam four shipped
 * strings depend on and none of them can check.
 *
 * `copy.ts` renders "Compared with your plan", "Your plan", and BOTH dollar heroes as
 * "…than your plan". Those are claims about the READER'S OWN order. Until this change `solve.ts`
 * built the displayed arm from `search.conventionalBaseline` — the FIXED `taxable-first`/conversion-0
 * candidate — so for every household whose entered order was not `taxable-first` (including the
 * DEFAULT `proportional` draft) the hero was measured against a plan they never chose, under a label
 * saying it was theirs. `plans/4-recommendation.md` had already ratified the opposite ("the rendered
 * delta is current→recommended, NEVER conventional-default→recommended"), so this was a regression.
 *
 * The main roster above cannot witness it: its household IS `taxable-first`, so the two arms coincide.
 * This one enters `proportional` — the shipped default — and the arms genuinely differ.
 */
describe('solve() — the displayed baseline is the household’s OWN entered strategy', () => {
  const BASE_UB: SimulationParams = { ...BASE, drawdownPolicy: 'proportional' }
  // The live roster shape: the grid + the conventional prior + the user's own order carried as the
  // out-of-grid labeled baseline (what `enumerateSolveCandidates` injects UNCONDITIONALLY).
  const CANDIDATES_UB: readonly CandidateStrategy[] = [
    { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' },
    { policy: 'pre-tax-first', conversion: null, provenance: 'grid' },
    { policy: 'proportional', conversion: null, provenance: 'grid' },
    conv(20_000),
    conv(40_000),
    { policy: 'proportional', conversion: null, provenance: 'user-baseline' },
  ]

  function mintTokenUB(): OracleClearedToken {
    const oracleOut = runOptimalityOracle(SOLVER_CASES)
    if (!('report' in oracleOut)) throw new Error('the committed oracle roster must pass')
    const stabilityOut = runRankingStability({
      base: BASE_UB,
      candidates: CANDIDATES_UB,
      seedA: SEED_A,
      seedB: deriveSeedB(SEED_A),
      perturbIndex: 3,
      siblingIndex: 0,
      ranking: RANKING,
      tieTolerance: 0,
    })
    if (!('report' in stabilityOut)) {
      throw new Error(`stability must pass: ${(stabilityOut as { violations: readonly { text: string }[] }).violations.map((v) => v.text).join(' | ')}`)
    }
    const mint = mintOracleToken({
      params: BASE_UB,
      candidateConversionAmounts: [undefined, undefined, undefined, 20_000, 40_000, undefined],
      todayEpochDay: TODAY,
      oracleReport: oracleOut.report,
      stabilityReport: stabilityOut.report,
    })
    if (!('token' in mint)) throw new Error(`token must mint: ${JSON.stringify((mint as { withheld: unknown }).withheld)}`)
    return mint.token
  }

  it('displays the USER baseline arm, never the conventional one (the mutant-killer for the four copy strings)', () => {
    const out = solve(mintTokenUB(), {
      base: BASE_UB,
      candidates: CANDIDATES_UB,
      seedA: SEED_A,
      ranking: RANKING,
      tieTolerance: 0,
      _gradeMinPaths: 50,
    })
    expect(out.kind).toBe('recommended')
    if (out.kind !== 'recommended') throw new Error('unreachable')
    // ⛔ Re-anchoring `solve.ts` step (6) back to `search.conventionalBaseline` reds HERE — and that
    // is the whole point: the four copy strings would silently become lies in the same commit.
    expect(
      out.noActionBaseline.id,
      'the arm labelled "your plan today" must BE the household’s entered order',
    ).toBe('baseline:proportional:0')
    expect(out.noActionBaseline.id).not.toBe('conventional:taxable-first:0')
    // Non-vacuity: the conventional arm really IS a different, present candidate — so the assertion
    // above is a genuine choice between two available arms, not the only thing solve could return.
    expect(CANDIDATES_UB.some((c) => c.provenance === 'conventional-baseline')).toBe(true)
    expect(out.rankedIds).toContain('conventional:taxable-first:0')
    // …and it carries a real displayed distribution like any other rendered arm.
    expect(out.noActionBaseline.distributionB.terminalValuesReal.length).toBe(BASE_UB.paths)
  }, 120_000)

  it('noChange is FALSE when the crown is not the household’s own order — and the copy depends on it', () => {
    const out = solve(mintTokenUB(), {
      base: BASE_UB,
      candidates: CANDIDATES_UB,
      seedA: SEED_A,
      ranking: RANKING,
      tieTolerance: 0,
      _gradeMinPaths: 50,
    })
    if (out.kind !== 'recommended') throw new Error('unreachable')
    // `noChange` is ONE of the disjuncts that route to `recComposeAlready` — "your plan already does
    // about as well…" (`recommendationView.ts` `noDollar`). The flag is true ONLY
    // when the crowned PLAN is the one the household already runs. Whatever wins here, the flag
    // must agree with the crowned id rather than with the conventional arm's identity.
    const winnerIsTheirs = out.winner.id === 'baseline:proportional:0' || out.winner.id === 'grid:proportional:0'
    expect(out.noChange, `crown=${out.winner.id} — "already" must track the household’s own plan`).toBe(winnerIsTheirs)
  }, 120_000)
})
