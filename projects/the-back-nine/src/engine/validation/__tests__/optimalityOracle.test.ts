/**
 * U14 S2 — the optimality oracle: the five hand-derived known-best cases + case (vi) + the
 * two state-dimension companions, each judged against its OWN closed-form re-derivation from
 * the canonical constants (DND-012 + insight 032), with the planted-wrong-best control arm
 * proving the oracle can FAIL (insights 016/070, burned/070) and the precondition-refusal
 * arms proving a known-best never grades a world it wasn't derived for (insight 023).
 *
 * Tolerance discipline: the engine converges each year's gross within 1e-7 (tax fixed
 * point) / 1e-6 (ACA bisection); five accumulated years stay well inside a cent, so dollar
 * expectations assert `toBeCloseTo(x, 2)` — tight against real drift, immune to float dust.
 */
import { describe, it, expect } from 'vitest'
import { NEVER_DEPLETED, type DepletionYear, type Distribution, type SimulationParams } from '@shared/model'
import {
  SOLVER_CASES,
  caseAcaCliff,
  caseAllInAcaTrap,
  caseBracketFill,
  caseConstantRate,
  caseLeaveMore,
  caseNoChange,
  caseStateNc,
  caseStatePa,
  handBandTop,
  handStandardDeduction,
  solverCandidateId,
  CASE_III_OVER_AMOUNT,
  CASE_III_UNDER_AMOUNT,
  CASE_VI_OVER_AMOUNT,
  CASE_VI_UNDER_AMOUNT,
} from '../../reference/solver-cases'
import {
  assertFixtureApplies,
  checkOracleCase,
  runOptimalityOracle,
} from '../optimalityOracle'
import {
  collectCandidateOutcome,
  evaluateCandidates,
  lifetimeAllInCostPerPath,
  rankCandidates,
  scoreFromDistribution,
  type CandidateOutcome,
} from '../evaluate'

const meanOf = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length

const scoredOf = (outcomes: readonly CandidateOutcome[]) =>
  outcomes.filter((o): o is Extract<CandidateOutcome, { kind: 'scored' }> => o.kind === 'scored')

const byId = (outcomes: readonly CandidateOutcome[], id: string) => {
  const hit = scoredOf(outcomes).find((o) => solverCandidateId(o.candidate) === id)
  if (hit === undefined) throw new Error(`no scored candidate ${id}`)
  return hit
}

describe('the five oracle cases + case (vi) + state companions — every ranking matches its hand derivation', () => {
  for (const fixture of SOLVER_CASES) {
    it(`${fixture.id} — ${fixture.title}`, () => {
      const verdict = checkOracleCase(fixture)
      expect(verdict.pass, verdict.detail).toBe(true)
    })
  }
})

describe('case (i) — constant-marginal-rate: the dollars, the tie, and the degrade witness', () => {
  const verdict = checkOracleCase(caseConstantRate)
  const exp = caseConstantRate.expected()

  it('lifetime tax matches the closed forms EXACTLY (per policy, re-derived from the table)', () => {
    expect(byId(verdict.outcomes, 'conventional:taxable-first:0').score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxTaxableFirst!, 2)
    expect(byId(verdict.outcomes, 'grid:proportional:0').score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxProportional!, 2)
    expect(byId(verdict.outcomes, 'grid:pre-tax-first:0').score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxPretaxFirst!, 2)
  })

  it('bracket-fill degrades to pre-tax-first BYTE-identically (no active rail ⇒ +∞ ceiling — the live degrade witness)', () => {
    const pretaxFirst = byId(verdict.outcomes, 'grid:pre-tax-first:0')
    const bracketFill = byId(verdict.outcomes, 'grid:bracket-fill:0')
    expect(bracketFill.score.lifetimeTaxMeanReal).toBe(pretaxFirst.score.lifetimeTaxMeanReal)
    expect(bracketFill.distribution.terminalValuesReal).toEqual(pretaxFirst.distribution.terminalValuesReal)
  })

  it('Tier-1 ties at exactly 1.0 for every candidate (the pay-less-tax goal decides alone) + presence: real tax was paid', () => {
    for (const o of scoredOf(verdict.outcomes)) {
      expect(o.score.survival).toBe(1)
      expect(o.score.lifetimeTaxMeanReal!).toBeGreaterThan(0) // insight 029 — the world is not vacuously tax-free
    }
  })
})

describe('case (ii) — the bracket-fill conversion optimum (fill to the 22%-top, no further)', () => {
  const verdict = checkOracleCase(caseBracketFill)
  const exp = caseBracketFill.expected()

  it('the after-tax bequest matches the closed form at every anchor', () => {
    expect(byId(verdict.outcomes, 'conventional:taxable-first:0').score.afterTaxBequestMeanReal).toBeCloseTo(exp.bequestConv0!, 2)
    expect(byId(verdict.outcomes, `grid:taxable-first:${exp.anchor10}`).score.afterTaxBequestMeanReal).toBeCloseTo(exp.bequestA10!, 2)
    expect(byId(verdict.outcomes, `grid:taxable-first:${exp.anchor12}`).score.afterTaxBequestMeanReal).toBeCloseTo(exp.bequestA12!, 2)
    expect(byId(verdict.outcomes, `grid:taxable-first:${exp.anchor22}`).score.afterTaxBequestMeanReal).toBeCloseTo(exp.bequestA22!, 2)
  })

  it('the conversion tax is the world’s ONLY tax (the winner’s lifetime tax = its conversion’s own tax)', () => {
    expect(byId(verdict.outcomes, `grid:taxable-first:${exp.anchor22}`).score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxA22!, 2)
    expect(byId(verdict.outcomes, 'conventional:taxable-first:0').score.lifetimeTaxMeanReal).toBeCloseTo(0, 2)
  })

  it('presence companion (insight 029): the winner’s conversion genuinely relocated into Roth on every path', () => {
    const winner = byId(verdict.outcomes, `grid:taxable-first:${exp.anchor22}`)
    const roth = winner.distribution.taxAware!.terminalRothReal
    expect(roth.length).toBeGreaterThan(0)
    expect(roth.every((r) => r >= exp.anchor22! - 1)).toBe(true) // the full amount landed (r = 0 world)
  })

  it('the zero-vol world is DRAW-INVARIANT: a second seed reproduces the ranking and the dollars byte-for-byte', () => {
    const again = evaluateCandidates(caseBracketFill.buildBase(), caseBracketFill.buildCandidates(), 0xd1f5eed, {
      heirBracket: caseBracketFill.preconditions.heirBracket,
    })
    const ranked = rankCandidates(again, caseBracketFill.goal, 0).map((o) => solverCandidateId(o.candidate))
    expect(ranked).toEqual([...caseBracketFill.expectedRankingIds])
    expect(byId(again, `grid:taxable-first:${exp.anchor22}`).score.afterTaxBequestMeanReal).toBe(
      byId(verdict.outcomes, `grid:taxable-first:${exp.anchor22}`).score.afterTaxBequestMeanReal,
    )
  })
})

describe('case (iii) — the ACA cliff: the true ranking, the hand-exact premiums, and the BLIND inversion', () => {
  const verdict = checkOracleCase(caseAcaCliff)
  const exp = caseAcaCliff.expected()
  const premiumsOf = (id: string): number => meanOf(byId(verdict.outcomes, id).distribution.taxAware!.lifetimeNetPremiumReal)

  it('lifetime net premiums match the closed forms (the crossing-year witness — the over candidate pays FULL enrolled in exactly the conversion years)', () => {
    expect(premiumsOf('grid:pre-tax-first:0')).toBeCloseTo(exp.premiumsConv0!, 2)
    expect(premiumsOf(`grid:pre-tax-first:${CASE_III_UNDER_AMOUNT}`)).toBeCloseTo(exp.premiumsUnder!, 2)
    expect(premiumsOf(`grid:pre-tax-first:${CASE_III_OVER_AMOUNT}`)).toBeCloseTo(exp.premiumsOver!, 2)
  })

  it('the after-tax bequests match the closed forms (under > none > over — filling past the cliff LOSES)', () => {
    expect(byId(verdict.outcomes, 'grid:pre-tax-first:0').score.afterTaxBequestMeanReal).toBeCloseTo(exp.afterTaxConv0!, 2)
    expect(byId(verdict.outcomes, `grid:pre-tax-first:${CASE_III_UNDER_AMOUNT}`).score.afterTaxBequestMeanReal).toBeCloseTo(exp.afterTaxUnder!, 2)
    expect(byId(verdict.outcomes, `grid:pre-tax-first:${CASE_III_OVER_AMOUNT}`).score.afterTaxBequestMeanReal).toBeCloseTo(exp.afterTaxOver!, 2)
  })

  it('THE SIGN INVERSION: the healthcare-BLIND counterfactual (premiums added back from the engine’s own surface) crowns the over-cliff candidate', () => {
    const blind = (['grid:pre-tax-first:0', `grid:pre-tax-first:${CASE_III_UNDER_AMOUNT}`, `grid:pre-tax-first:${CASE_III_OVER_AMOUNT}`] as const).map(
      (id) => ({ id, value: byId(verdict.outcomes, id).score.afterTaxBequestMeanReal! + premiumsOf(id) }),
    )
    const blindWinner = blind.reduce((m, x) => (x.value > m.value ? x : m))
    expect(blindWinner.id).toBe(`grid:pre-tax-first:${CASE_III_OVER_AMOUNT}`)
    // …and the blind values themselves re-derive:
    expect(blind[0]!.value).toBeCloseTo(exp.blindConv0!, 2)
    expect(blind[1]!.value).toBeCloseTo(exp.blindUnder!, 2)
    expect(blind[2]!.value).toBeCloseTo(exp.blindOver!, 2)
  })

  it('survival is 1.0 for every candidate — the inversion is priced, never a fabricated depletion', () => {
    for (const o of scoredOf(verdict.outcomes)) expect(o.score.survival).toBe(1)
  })

  it('the pay-less-tax ALL-IN dollars re-derive by hand (tax + premium, Medicare 0) — the ACA addend proven before any switch (build spec §3 step 7)', () => {
    // Goal-neutral: this world still RANKS leave-more; the arm only proves the all-in composition's
    // dollars on a healthcare-PRICED engine run, independently. In the 12% band T(m) = 0.12·m − c,
    // c = 0.12·(SD + e10) − 0.10·e10, re-derived HERE from each year's hand tables (never read off the fixture);
    // the equilibrium MAGIs and the premiums are the case's own closed forms (caseAcaCliff.ts's header), one for
    // each coverage year (its own limit and required share).
    const T = (m: number, year: number): number => {
      const e10 = handBandTop(0.1, 'mfj', year)
      return 0.12 * m - (0.12 * (handStandardDeduction('mfj', year) + e10) - 0.1 * e10)
    }
    const taxes = (kind: 'mBase' | 'mUnder' | 'mOver', years: readonly number[]): number => years.reduce((s, y) => s + T(exp[`${kind}${y}`]!, y), 0)
    const taxConv0 = taxes('mBase', [2026, 2027, 2028, 2029, 2030])
    const taxUnder = taxes('mUnder', [2026, 2027, 2028]) + taxes('mBase', [2029, 2030])
    const taxOver = taxes('mOver', [2026, 2027, 2028]) + taxes('mBase', [2029, 2030])
    const rows = [
      { id: 'grid:pre-tax-first:0', tax: taxConv0, premiums: exp.premiumsConv0! },
      { id: `grid:pre-tax-first:${CASE_III_UNDER_AMOUNT}`, tax: taxUnder, premiums: exp.premiumsUnder! },
      { id: `grid:pre-tax-first:${CASE_III_OVER_AMOUNT}`, tax: taxOver, premiums: exp.premiumsOver! },
    ]
    for (const { id, tax, premiums } of rows) {
      const o = byId(verdict.outcomes, id)
      // Medicare is EXACTLY 0 (ages 60–64, no enrollment) — the all-in is tax + premium alone here.
      expect(o.distribution.taxAware!.lifetimeMedicareCostReal.every((x) => Object.is(x, 0))).toBe(true)
      expect(o.score.lifetimeTaxMeanReal).toBeCloseTo(tax, 2)
      expect(meanOf(lifetimeAllInCostPerPath(o.distribution)!)).toBeCloseTo(tax + premiums, 2)
      expect(o.score.lifetimeAllInCostMeanReal).toBeCloseTo(tax + premiums, 2)
      expect(premiums).toBeGreaterThan(0) // insight 029 — the addend is live, not vacuously zero
    }
  })
})

describe('case (iv) — the §1014/IRD inversion: the gross argmax is the after-tax loser (the fails-loud control)', () => {
  const verdict = checkOracleCase(caseLeaveMore)
  const exp = caseLeaveMore.expected()

  it('the gross-bequest argmax crowns conversion-0 — NOT the known-best (a gross objective would mis-rank, exactly as contract #7 forbids)', () => {
    const grossWinner = scoredOf(verdict.outcomes).reduce((m, o) =>
      o.score.terminalGrossMeanReal > m.score.terminalGrossMeanReal ? o : m,
    )
    expect(solverCandidateId(grossWinner.candidate)).toBe('conventional:taxable-first:0')
    expect(solverCandidateId(grossWinner.candidate)).not.toBe(caseLeaveMore.expectedRankingIds[0])
    expect(grossWinner.score.terminalGrossMeanReal).toBeCloseTo(exp.grossConv0!, 2)
  })

  it('the gross ranking is the EXACT REVERSE of the after-tax ranking (perfect anti-alignment by construction)', () => {
    const byGross = [...scoredOf(verdict.outcomes)]
      .sort((a, b) => b.score.terminalGrossMeanReal - a.score.terminalGrossMeanReal)
      .map((o) => solverCandidateId(o.candidate))
    expect(byGross).toEqual([...caseLeaveMore.expectedRankingIds].reverse())
  })
})

describe('case (v) — the no-change routing: the LABELED conventional baseline is crowned', () => {
  const verdict = checkOracleCase(caseNoChange)

  it('the winner IS the conventional-baseline candidate (provenance-checked, conversion null) — never a fabricated active move', () => {
    const ranked = rankCandidates(verdict.outcomes, caseNoChange.goal, 0)
    const winner = ranked[0]!
    expect(winner.candidate.provenance).toBe('conventional-baseline')
    expect(winner.candidate.conversion).toBeNull()
    expect(winner.candidate.policy).toBe('taxable-first')
  })

  it('the closed-form dollars are ASSERTED, not just implied (U14 fold — expected() was a dead re-derivation)', () => {
    const exp = caseNoChange.expected()
    expect(byId(verdict.outcomes, 'conventional:taxable-first:0').score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxTaxableFirst!, 2)
    expect(byId(verdict.outcomes, 'grid:pre-tax-first:0').score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxPretaxFirst!, 2)
  })
})

describe('case (vi) — the pay-less-tax ALL-IN trap: the income-tax-cheaper conversion crosses the cliff and loses all-in', () => {
  const verdict = checkOracleCase(caseAllInAcaTrap)
  const exp = caseAllInAcaTrap.expected()
  const underId = `grid:taxable-first:${CASE_VI_UNDER_AMOUNT}`
  const overId = `grid:taxable-first:${CASE_VI_OVER_AMOUNT}`

  it('the hand dollars re-derive: income tax, net premium and all-in per candidate (Medicare exactly 0)', () => {
    const rows = [
      { id: underId, tax: exp.taxUnder!, premiums: exp.premiumsUnder!, allIn: exp.allInUnder! },
      { id: overId, tax: exp.taxOver!, premiums: exp.premiumsOver!, allIn: exp.allInOver! },
    ]
    for (const { id, tax, premiums, allIn } of rows) {
      const o = byId(verdict.outcomes, id)
      const ta = o.distribution.taxAware!
      expect(ta.lifetimeMedicareCostReal.every((x) => Object.is(x, 0))).toBe(true)
      expect(o.score.lifetimeTaxMeanReal).toBeCloseTo(tax, 2)
      expect(meanOf(ta.lifetimeNetPremiumReal)).toBeCloseTo(premiums, 2)
      expect(o.score.lifetimeAllInCostMeanReal).toBeCloseTo(allIn, 2)
      expect(o.score.survival).toBe(1)
    }
  })

  it('the all-in ranking crowns the UNDER-cliff conversion; the income-tax-only ranking is the exact REVERSE (the blind counterfactual)', () => {
    expect(verdict.actualRankingIds).toEqual([underId, overId])
    const byIncomeTax = [...scoredOf(verdict.outcomes)]
      .sort((a, b) => a.score.lifetimeTaxMeanReal! - b.score.lifetimeTaxMeanReal!)
      .map((o) => solverCandidateId(o.candidate))
    expect(byIncomeTax).toEqual([...caseAllInAcaTrap.expectedRankingIds].reverse())
  })

  it('the zero-vol world is DRAW-INVARIANT: a second seed reproduces the ranking and the all-in dollars byte-for-byte', () => {
    const again = evaluateCandidates(caseAllInAcaTrap.buildBase(), caseAllInAcaTrap.buildCandidates(), 0xd1f5eed)
    const ranked = rankCandidates(again, caseAllInAcaTrap.goal, 0).map((o) => solverCandidateId(o.candidate))
    expect(ranked).toEqual([...caseAllInAcaTrap.expectedRankingIds])
    expect(byId(again, underId).score.lifetimeAllInCostMeanReal).toBe(byId(verdict.outcomes, underId).score.lifetimeAllInCostMeanReal)
  })

  it('the amounts are CHOSEN from the FPL table with ≥ 5%-of-FPL cliff margins (⚑ SKEPTIC — a re-pin moves the fixture, never breaks it)', () => {
    // Each conversion year in its own frame (gap 6's U12): 2026's poverty line and 2027's (lower in today's dollars).
    for (const fpl of [exp.fplHousehold2!, exp.fplHousehold2In2027!]) {
      expect(CASE_VI_UNDER_AMOUNT / fpl).toBeLessThanOrEqual(3.95)
      expect(CASE_VI_OVER_AMOUNT / fpl).toBeGreaterThanOrEqual(4.05)
    }
  })
})

describe('the pay-less-tax ALL-IN reduction (build spec D5) — healthcare OFF, the all-in statistic IS the income-tax statistic, bit for bit', () => {
  // Read off the two healthcare-OFF pay-less-tax cases' OWN outcomes; the case modules stay byte-unchanged
  // (they run inside every live mint). Green before the switch, and mutant guards after it: a constant
  // added to the composition reds these (a sum-of-means does NOT — it is exact on zero premiums; the
  // Phase B cross-home Object.is pin on a PRICED distribution is that mutant's guard).
  for (const fixture of [caseConstantRate, caseNoChange]) {
    it(`${fixture.id}: premium + Medicare are exactly 0; the all-in vector and mean are the tax vector and mean (toBe)`, () => {
      expect(fixture.goal).toBe('pay-less-tax')
      expect(fixture.buildBase().overlay?.healthcareEnabled).not.toBe(true)
      const scored = scoredOf(checkOracleCase(fixture).outcomes)
      expect(scored.length).toBeGreaterThan(0)
      for (const o of scored) {
        const ta = o.distribution.taxAware!
        expect(ta.lifetimeNetPremiumReal.every((x) => Object.is(x, 0))).toBe(true)
        expect(ta.lifetimeMedicareCostReal.every((x) => Object.is(x, 0))).toBe(true)
        expect(o.score.lifetimeAllInCostMeanReal).toBe(o.score.lifetimeTaxMeanReal)
        const allIn = lifetimeAllInCostPerPath(o.distribution)!
        expect(allIn.length).toBe(ta.lifetimeTaxPaidReal.length)
        ta.lifetimeTaxPaidReal.forEach((t, p) => expect(allIn[p]).toBe(t))
      }
    })
  }
})

describe('the state companions — the NC flip, the NC dollars, and the PA byte-identity', () => {
  it('NC: the crown FLIPS to the 12%-top anchor, and the winner’s lifetime tax = fed + state EXACTLY', () => {
    const verdict = checkOracleCase(caseStateNc)
    expect(verdict.pass, verdict.detail).toBe(true)
    const exp = caseStateNc.expected()
    const winnerId = caseStateNc.expectedRankingIds[0]!
    expect(byId(verdict.outcomes, winnerId).score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxA12!, 2)
    // The federal 22%-top anchor — the STATE-ABSENT crown — pays fed + a LARGER state bill here:
    const fed22Id = caseStateNc.expectedRankingIds[1]!
    expect(byId(verdict.outcomes, fed22Id).score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxA22!, 2)
    // …and the flip is real: NC's crown differs from the federal twin's crown.
    expect(winnerId).not.toBe(caseBracketFill.expectedRankingIds[0])
  })

  it('PA: byte-identical to the state-absent twin (the +0 addend leaves every iterate untouched)', () => {
    const pa = checkOracleCase(caseStatePa)
    const federal = checkOracleCase(caseBracketFill)
    expect(pa.pass, pa.detail).toBe(true)
    for (const id of caseStatePa.expectedRankingIds) {
      const paOutcome = byId(pa.outcomes, id)
      const fedOutcome = byId(federal.outcomes, id)
      expect(paOutcome.distribution.terminalValuesReal).toEqual(fedOutcome.distribution.terminalValuesReal)
      expect(paOutcome.score.lifetimeTaxMeanReal).toBe(fedOutcome.score.lifetimeTaxMeanReal)
    }
    // The closed-form DOLLARS asserted too (U14 fold — expected() was a dead re-derivation):
    // the winner's whole-run tax is the federal-only figure EXACTLY (PA adds literally $0).
    const exp = caseStatePa.expected()
    expect(exp.paStateCost).toBe(0)
    expect(byId(pa.outcomes, caseStatePa.expectedRankingIds[0]!).score.lifetimeTaxMeanReal).toBeCloseTo(exp.lifetimeTaxA22!, 2)
  })
})

describe('the precondition REFUSAL gate (insight 023 / supersession item 1)', () => {
  it('a federal-only fixture REFUSES a priced-state run (the NC flip is why)', () => {
    const base = caseBracketFill.buildBase()
    const ncRun: SimulationParams = { ...base, overlay: { ...base.overlay!, retirementState: 'NC' } }
    expect(() => assertFixtureApplies(caseBracketFill, ncRun)).toThrow(/REFUSED.*state/)
  })

  it('a state fixture REFUSES a state-absent run (both directions of the gate)', () => {
    expect(() => assertFixtureApplies(caseStateNc, caseBracketFill.buildBase())).toThrow(/REFUSED.*state/)
  })

  it("an 'elsewhere' run normalizes to the disclosed-out world — the absent fixture accepts it", () => {
    const base = caseBracketFill.buildBase()
    const elsewhere: SimulationParams = { ...base, overlay: { ...base.overlay!, retirementState: 'elsewhere' } }
    expect(() => assertFixtureApplies(caseBracketFill, elsewhere)).not.toThrow()
  })

  it('a deterministic-world fixture REFUSES a volatile run (the hand ledger does not price it)', () => {
    const base = caseBracketFill.buildBase()
    const volatile: SimulationParams = {
      ...base,
      market: { ...base.market, stock: { mean: 0.03, stdDev: 0.18 } },
    }
    expect(() => assertFixtureApplies(caseBracketFill, volatile)).toThrow(/REFUSED.*deterministic|volatility/)
  })
})

describe('the oracle is FALSIFIABLE (insights 016/070, burned/070) — the planted wrong-best control', () => {
  it('a fixture whose declared best is INFERIOR comes back pass === false, naming the divergence', () => {
    const planted = {
      ...caseBracketFill,
      id: 'planted-wrong-best',
      // Declare the conversion-0 baseline best — the hand derivation proves it WORST.
      expectedRankingIds: [...caseBracketFill.expectedRankingIds].reverse(),
    }
    const verdict = checkOracleCase(planted)
    expect(verdict.pass).toBe(false)
    expect(verdict.detail).toMatch(/ranking mismatch/)
    // The CONTROL arm: the genuine fixture passes on the same machinery (the checker can
    // distinguish — a gate that can never fail is theater).
    expect(checkOracleCase(caseBracketFill).pass).toBe(true)
  })

  it('an EMPTY roster is REFUSED (U14 fold) — zero cases would mint a vacuously-green report, the gate that cannot go red', () => {
    expect(() => runOptimalityOracle([])).toThrow(/EMPTY fixture roster.*vacuous/)
  })

  it('runOptimalityOracle mints the branded report ONLY on a clean roster; a planted roster yields failures, never a report', () => {
    const clean = runOptimalityOracle(SOLVER_CASES)
    expect('report' in clean && clean.report.caseIds).toEqual(SOLVER_CASES.map((f) => f.id))
    const planted = runOptimalityOracle([
      ...SOLVER_CASES,
      { ...caseBracketFill, id: 'planted', expectedRankingIds: [...caseBracketFill.expectedRankingIds].reverse() },
    ])
    expect('report' in planted).toBe(false)
    if ('failures' in planted) {
      expect(planted.failures.map((f) => f.fixtureId)).toEqual(['planted'])
    }
  }, 120_000)
})

describe('the evaluation seams (insight 048 — the synthetic arms the live engine cannot cheaply produce)', () => {
  const anyCandidate = { policy: 'proportional', conversion: null, provenance: 'grid' } as const

  it('a typed SimInfeasible becomes an infeasible-as-a-whole candidate outcome (never a throw, never dropped paths)', () => {
    const out = collectCandidateOutcome(anyCandidate, {
      indeterminate: false,
      infeasible: true,
      reason: 'non-finite portfolio value (float overflow)',
      pathIndex: 7,
    })
    expect(out).toEqual({ kind: 'infeasible', candidate: anyCandidate, reason: 'non-finite portfolio value (float overflow)', pathIndex: 7 })
  })

  it('an INDETERMINATE candidate output throws — the base passed validation, so this is an enumerator bug, never a quiet skip', () => {
    expect(() =>
      collectCandidateOutcome(anyCandidate, { indeterminate: true, reason: 'planted' }),
    ).toThrow(/enumerator\/harness bug/)
  })

  it('an infeasible candidate ranks WORST — after every scored candidate (M6/§7.5)', () => {
    const verdict = checkOracleCase(caseBracketFill)
    const infeasible: CandidateOutcome = {
      kind: 'infeasible',
      candidate: { policy: 'pre-tax-first', conversion: null, provenance: 'grid' },
      reason: 'planted',
      pathIndex: 0,
    }
    const ranked = rankCandidates([...verdict.outcomes, infeasible], 'leave-more', 0)
    expect(ranked[ranked.length - 1]).toBe(infeasible)
  })

  it('a NaN tie-tolerance fails LOUD (a NaN admits everything — insight 010)', () => {
    const verdict = checkOracleCase(caseBracketFill)
    expect(() => rankCandidates(verdict.outcomes, 'leave-more', Number.NaN)).toThrow(/finite/)
  })

  it('scoreFromDistribution refuses an out-of-domain heirBracket (U14 fold — the guard had no red test): =1, negative, NaN', () => {
    // heirBracket = 1 would zero the IRD term and ≥ 1 would flip its sign — the leave-more
    // objective's OPTIMISTIC error direction; the [0, 1) guard must be pinned red.
    const dist = byId(checkOracleCase(caseBracketFill).outcomes, 'conventional:taxable-first:0').distribution
    expect(() => scoreFromDistribution(dist, 1)).toThrow(/heirBracket/)
    expect(() => scoreFromDistribution(dist, -0.1)).toThrow(/heirBracket/)
    expect(() => scoreFromDistribution(dist, Number.NaN)).toThrow(/heirBracket/)
    // CONTROL: the declared in-domain bracket scores clean on the same distribution.
    expect(scoreFromDistribution(dist, 0.23).afterTaxBequestMeanReal).toBeDefined()
  })
})

/**
 * D1 / R21 — the Tier-1 SCORE reads FULL-plan survival, never the essentials floor (council
 * `wf_cfa961da-13c`, 2026-10-12, 8/10; the register's CLOSED *On an itemized household the Tier-1
 * quantity is two things…*). On the retired route Tier 1 ranks `Distribution.survivalFraction` — the
 * headline's own statistic — and the essentials-only `FloorTrack` (`distribution.floor`) is reported
 * (the relief line, the floor date), never ranked. Insight 055: the identity claim is SCOPED to the
 * budgetless case (no floor ⇒ the two readings coincide), and the divergence is pinned STRICTLY, in
 * BOTH directions — floor above full (the usual itemized shape, `budget`'s) AND floor below full (R27's
 * 100%-FPL PTC inversion: full is no lower bound on the floor) — so a floor-keyed score reds either way.
 */
describe('D1/R21 the Tier-1 score reads FULL-plan survival — never the essentials floor (council wf_cfa961da-13c)', () => {
  const N = NEVER_DEPLETED
  const budgeted = (fullDepletion: readonly DepletionYear[], floorDepletion: readonly DepletionYear[]): Distribution => {
    const frac = (ds: readonly DepletionYear[]) => ds.filter((d) => d === N).length / ds.length
    return {
      terminalValuesReal: fullDepletion.map(() => 0),
      depletionYears: fullDepletion,
      survivalFraction: frac(fullDepletion),
      floor: { survivalFraction: frac(floorDepletion), depletionYears: floorDepletion },
    }
  }

  it('floor ABOVE full (the usual itemized shape): the score is the full 0.75, never the floor 1.0', () => {
    const dist = budgeted([N, N, N, 20], [N, N, N, N])
    expect(dist.floor!.survivalFraction, 'the fixture discriminates: floor ≠ full').toBe(1)
    expect(scoreFromDistribution(dist).survival).toBe(0.75)
  })

  it('floor BELOW full (R27’s 100%-FPL inversion — full is no lower bound on the floor): the score is the full 0.75, never the floor 0.5', () => {
    const dist = budgeted([N, N, N, 20], [N, N, 18, 15])
    expect(dist.floor!.survivalFraction, 'the fixture discriminates: floor ≠ full').toBe(0.5)
    expect(scoreFromDistribution(dist).survival).toBe(0.75)
  })

  it('BUDGETLESS (the identity scope): no floor rides, and the score IS survivalFraction', () => {
    const dist: Distribution = { terminalValuesReal: [0, 0, 0, 0], depletionYears: [N, N, N, 20], survivalFraction: 0.75 }
    expect(dist.floor).toBeUndefined()
    expect(scoreFromDistribution(dist).survival).toBe(0.75)
  })
})
