/**
 * U14 S3 — K-candidate CRN ranking stability. The live fixture is a STOCHASTIC household
 * (sampled longevity, real vol) whose candidate set comes from the SHARED enumerator — the
 * set U15 will score — proven dimension-invariant, perturbation-clean, and survivor-crossing
 * NON-vacuous on both seed-sets. The red arms drive the report's refusal paths with worlds
 * that genuinely lack the property (a fixed-horizon world never crosses — the vacuity guard
 * itself must fire), never with mocks.
 */
import { describe, it, expect } from 'vitest'
import type { PersonInputs, SimulationParams } from '@shared/model'
import type { Distribution } from '@shared/model'
import { enumerateCandidates, type CandidateStrategy } from '../../solver/candidates'
import { caseIiBuildBase } from '../../reference/solver-cases/caseBracketFill'
import {
  decisionSurfaceIdentical,
  householdVacuity,
  runRankingStability,
  type RankingStabilityFailure,
  type StabilityViolationClass,
} from '../rankingStability'
import { solverRunFingerprint } from '../solverRunFingerprint'

/** The ranking objective the report's fingerprint pins (U15 §S0.2). The stability CHECK is
 *  goal-agnostic, so any valid objective drives these arms; leave-more + a heirBracket exercises
 *  the present-heirBracket path through the fingerprint. */
const ranking = { goal: 'leave-more', heirBracket: 0.25 } as const

const people: readonly PersonInputs[] = [
  { sex: 'female', currentAge: 64, birthYear: 1962, retirementAge: 63, earnedIncomeReal: 0, pia: 30_000, socialSecurityClaimAge: 67 },
  { sex: 'male', currentAge: 62, birthYear: 1964, retirementAge: 62, earnedIncomeReal: 0, pia: 20_000, socialSecurityClaimAge: 67 },
]

function stochasticBase(): SimulationParams {
  return {
    initialPortfolio: 1_100_000,
    annualSpendingReal: 80_000,
    stockWeight: 0.5,
    people,
    survivorSpendingRatio: 0.75,
    drawdownPolicy: 'proportional',
    market: {
      stock: { mean: 0.04, stdDev: 0.12 },
      bond: { mean: 0.015, stdDev: 0.05 },
      inflation: { mean: 0.03, stdDev: 0.041 },
      stockBondCorrelation: 0,
      space: 'simple',
      returnsAreReal: true,
    },
    paths: 250,
    maxHorizonYears: 45,
    longevityMode: 'sampled', // the survivor MFJ→single transition is REAL here
    overlay: {
      taxEnabled: true,
      rmdEnabled: true,
      startCalendarYear: 2026,
      buckets: { taxable: 400_000, pretax: 600_000, roth: 100_000 },
      initialTaxableBasis: 300_000,
      filing: 'mfj',
    },
  }
}

function stochasticCandidates(): readonly CandidateStrategy[] {
  const { candidates } = enumerateCandidates({
    anchor: {
      committed: { rmd: 0, conversion: 0, ongoingTaxable: 0, ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear: 2026, priceShift: 0 },
      acaCliffMagi: null,
      irmaa: null,
      pretaxAvailableAtStart: 600_000,
      rmdAtStart: 0,
    },
    window: { startYearOffset: 0, years: 5 },
    userBaseline: { policy: 'custom', drawdownOrder: ['roth', 'pretax', 'taxable'] },
  })
  return candidates
}

describe('decisionSurfaceIdentical — the perturbation law reads the WHOLE ranked surface (U14 fold)', () => {
  const dist = (rothShift: number): Distribution => ({
    terminalValuesReal: [1_000, 2_000],
    depletionYears: [-1, -1],
    survivalFraction: 1,
    taxAware: {
      lifetimeTaxPaidReal: [50, 60],
      terminalTaxableReal: [400, 800],
      terminalPretaxReal: [300 - rothShift, 600],
      terminalRothReal: [200 + rothShift, 400], // the reallocation CONSERVES the total
      terminalHsaReal: [100, 200],
      terminalTaxableBasisReal: [350, 700],
      lifetimeNetPremiumReal: [0, 0],
      lifetimeMedicareCostReal: [0, 0],
    },
  })

  it('a pretax→Roth reallocation that conserves the TOTAL is still caught — totals-only identity was the S3 blind spot', () => {
    expect(decisionSurfaceIdentical(dist(0), dist(0))).toBe(true)
    const shifted = dist(75)
    // The old check (terminalValuesReal only) would call these identical:
    expect(shifted.terminalValuesReal).toEqual(dist(0).terminalValuesReal)
    // The full-surface check refuses — the ranked bequest statistics moved.
    expect(decisionSurfaceIdentical(dist(0), shifted)).toBe(false)
  })

  it('tax-aware presence itself is part of the surface (one side undefined ⇒ not identical)', () => {
    const { taxAware: _t, ...blind } = dist(0)
    expect(decisionSurfaceIdentical(dist(0), blind as Distribution)).toBe(false)
    expect(decisionSurfaceIdentical(blind as Distribution, blind as Distribution)).toBe(true)
  })
})

describe('runRankingStability — the live K-candidate CRN pass', () => {
  it('mints the branded report: dimensions invariant, perturbation-clean, survivor crossings non-vacuous on BOTH seeds', () => {
    const candidates = stochasticCandidates()
    const perturbIndex = candidates.findIndex((c) => c.conversion !== null)
    const siblingIndex = candidates.findIndex((c, i) => i !== perturbIndex && c.conversion !== null)
    expect(perturbIndex, 'the enumerated set carries conversion candidates').toBeGreaterThanOrEqual(0)
    const base = stochasticBase()
    const out = runRankingStability({
      base,
      candidates,
      seedA: 0xa11ce,
      seedB: 0xb0b5eed, // a distinct literal — S5 owns the REAL seedB derivation discipline
      perturbIndex,
      siblingIndex,
      ranking,
      tieTolerance: 0, // identity-only (the fingerprint pins it); this world ranks at an exact 0
    })
    expect('report' in out, 'ok' in out && out.ok === false ? out.violations.map((v) => v.text).join(' | ') : '').toBe(true)
    if ('report' in out) {
      expect(out.report.candidateCount).toBe(candidates.length)
      expect(out.report.minSurvivorCrossings).toBeGreaterThan(0) // burned/027 — never vacuous
      expect(out.report.infeasibleCount).toBe(0)
      // §S0.2: the report is the fingerprint AUTHORITY — its fingerprint is bound to the EXACT
      // (base, candidates, ranking) it evaluated (a mint that hardcoded or dropped it fails here).
      expect(out.report.fingerprint).toBe(solverRunFingerprint(base, candidates, ranking, { seedA: 0xa11ce, tieTolerance: 0 }))
    }
  }, 240_000)

  it('REFUSES a world that never crosses the survivor transition (the vacuity guard fires on a genuinely crossing-free world)', () => {
    // case (ii)'s fixed-horizon world: no sampled deaths ⇒ no survivor phase ⇒ the CRN
    // across-the-transition claim WOULD be vacuous — the guard must say so, loudly.
    const base = caseIiBuildBase()
    const candidates: readonly CandidateStrategy[] = [
      { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' },
      { policy: 'taxable-first', conversion: { annualAmountReal: 10_000, startYearOffset: 0, years: 1 }, provenance: 'grid' },
      { policy: 'taxable-first', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 1 }, provenance: 'grid' },
    ]
    const out = runRankingStability({ base, candidates, seedA: 1, seedB: 2, perturbIndex: 1, siblingIndex: 2, ranking, tieTolerance: 0 })
    expect('report' in out).toBe(false)
    if ('ok' in out && !out.ok) {
      expect(out.violations.some((v) => v.class === 'survivor-vacuous' && /survivor regime.*vacuous/.test(v.text))).toBe(true)
      // A WORLD-shape vacuity is the harness's to refuse (mint-failed), never a household's refusal.
      expect(householdVacuity(out), 'no sampled deaths is a world defect, not an unwitnessable household').toBeNull()
    }
  }, 60_000)

  it('a run of ONE person mints with no first death to cross, its count a real 0; the same world for two that never crosses is still refused', () => {
    const candidates: readonly CandidateStrategy[] = [
      { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' },
      { policy: 'taxable-first', conversion: { annualAmountReal: 10_000, startYearOffset: 0, years: 3 }, provenance: 'grid' },
      { policy: 'taxable-first', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' },
    ]
    const couple = stochasticBase()
    const run = (base: SimulationParams) => runRankingStability({ base, candidates, seedA: 0xa11ce, seedB: 0xb0b5eed, perturbIndex: 1, siblingIndex: 2, ranking, tieTolerance: 0 })
    const one = run({ ...couple, people: [people[0]!], overlay: { ...couple.overlay!, filing: 'single' } })
    expect('report' in one, 'ok' in one && one.ok === false ? one.violations.map((v) => v.text).join(' | ') : '').toBe(true)
    if ('report' in one) {
      // A number that survives being saved or sent: Infinity would come back as null.
      expect(JSON.parse(JSON.stringify(one.report)).minSurvivorCrossings).toBe(0)
      expect(one.report.infeasibleCount).toBe(0)
    }
    // The control: two people who live to the last year together, in the same world.
    const never = run({ ...couple, longevityMode: 'fixed-horizon' })
    expect('ok' in never && !never.ok ? never.violations.map((v) => v.class) : []).toContain('survivor-vacuous')
    // And every other check still holds for one: with nothing pre-tax the perturbation moves nothing.
    const inert = run({ ...couple, people: [people[0]!], overlay: { ...couple.overlay!, filing: 'single', buckets: { taxable: 1_000_000, pretax: 0, roth: 100_000 } } })
    expect(householdVacuity(inert as RankingStabilityFailure)).toBe('perturbation-inert')
  }, 120_000)

  it('REFUSES an INERT perturbation (insight 029, U14 fold): a pretax-0 world executes every conversion plan as $0, so the +1,000 moves nothing — the vacuity is named, never a green pass', () => {
    // The engine caps a conversion at the pretax balance (taxOverlay: min(planned, pretax − rmd)),
    // so with pretax 0 the perturbed candidate and its +1,000 variant run BYTE-IDENTICAL —
    // sibling-identity would "pass" while proving no decoupling at all. A genuinely inert
    // world, no mocks — the red-arm discipline of this file.
    const base = stochasticBase()
    const inert: SimulationParams = {
      ...base,
      overlay: { ...base.overlay!, buckets: { taxable: 1_000_000, pretax: 0, roth: 100_000 } },
    }
    const candidates: readonly CandidateStrategy[] = [
      { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' },
      { policy: 'taxable-first', conversion: { annualAmountReal: 10_000, startYearOffset: 0, years: 3 }, provenance: 'grid' },
      { policy: 'taxable-first', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' },
    ]
    const out = runRankingStability({ base: inert, candidates, seedA: 0xa11ce, seedB: 0xb0b5eed, perturbIndex: 1, siblingIndex: 2, ranking, tieTolerance: 0 })
    expect('report' in out).toBe(false)
    if ('ok' in out && !out.ok) {
      expect(out.violations.some((v) => v.class === 'perturbation-inert' && /perturbation arm VACUOUS.*nothing moved/.test(v.text))).toBe(true)
      // THE HOUSEHOLD CLASS (2026-09-04): an inert perturbation is a property of the household the
      // harness cannot witness — the classifier names it so `solveEntry` can refuse it as a decision
      // (`kind: 'unwitnessable'`) instead of binning a household as a code defect (`mint-failed`).
      expect(householdVacuity(out)).toBe('perturbation-inert')
    }
  }, 240_000)

  it('REFUSES a misconfigured perturbation arm (the perturbed candidate must carry a conversion plan)', () => {
    const base = stochasticBase()
    const candidates: readonly CandidateStrategy[] = [
      { policy: 'proportional', conversion: null, provenance: 'grid' },
      { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' },
    ]
    const out = runRankingStability({ base, candidates, seedA: 1, seedB: 2, perturbIndex: 0, siblingIndex: 1, ranking, tieTolerance: 0 })
    expect('report' in out).toBe(false)
    if ('ok' in out && !out.ok) {
      expect(out.violations.some((v) => v.class === 'perturbation-misconfigured' && /misconfigured/.test(v.text))).toBe(true)
      expect(householdVacuity(out), 'a misconfigured arm is the caller\'s defect, never a household refusal').toBeNull()
    }
  }, 120_000)
})

// ---- householdVacuity — the law that decides "the household's refusal" vs "the harness broke" -------

describe('householdVacuity — every violation must be household-conditioned, or the harness broke (2026-09-04)', () => {
  const v = (cls: StabilityViolationClass): { readonly class: StabilityViolationClass; readonly text: string } => ({
    class: cls,
    text: `synthetic ${cls}`,
  })
  const fail = (...classes: readonly StabilityViolationClass[]): RankingStabilityFailure => ({
    ok: false,
    violations: classes.map(v),
  })

  it('an all-household list carries its class — both household branches', () => {
    expect(householdVacuity(fail('perturbation-inert'))).toBe('perturbation-inert')
    expect(householdVacuity(fail('perturbation-infeasible'))).toBe('perturbation-infeasible')
  })

  it('ONE harness-class violation beside a household vacuity means the gate broke — null, so mint-failed wins', () => {
    // A code defect never hides behind a household's refusal: the recommender must not ship on a run
    // whose harness reported a genuine break, however the household happens to look.
    expect(householdVacuity(fail('perturbation-inert', 'dimension-moved'))).toBeNull()
    expect(householdVacuity(fail('survivor-vacuous', 'perturbation-inert'))).toBeNull()
    expect(householdVacuity(fail('perturbation-law-broke', 'perturbation-infeasible'))).toBeNull()
  })

  it('every harness class alone is null — the typed refusal reaches exactly the two household classes', () => {
    const harness: readonly StabilityViolationClass[] = [
      'dimension-moved',
      'survivor-vacuous',
      'perturbation-misconfigured',
      'sibling-unscored',
      'perturbation-law-broke',
    ]
    for (const cls of harness) expect(householdVacuity(fail(cls)), cls).toBeNull()
    // Exhaustive by construction: the seven classes are the five above plus the two household ones.
    const all: Record<StabilityViolationClass, true> = {
      'dimension-moved': true,
      'survivor-vacuous': true,
      'perturbation-misconfigured': true,
      'sibling-unscored': true,
      'perturbation-law-broke': true,
      'perturbation-inert': true,
      'perturbation-infeasible': true,
    }
    expect(Object.keys(all)).toHaveLength(harness.length + 2)
  })

  it('an empty list is not a failure at all', () => {
    expect(householdVacuity(fail())).toBeNull()
  })
})
