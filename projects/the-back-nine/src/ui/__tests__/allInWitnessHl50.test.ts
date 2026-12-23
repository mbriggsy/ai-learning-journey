/**
 * THE hl50 WITNESS — the register's "~$50k-spend witness household" (build spec §5.3; the Tier 0
 * entry's RULED block owes it): the `health` dev seed (`retiredHealth`, 61/59, ACA-priced) re-run
 * with ONLY its spending changed to $48,000/yr, where the pay-less-tax objective's income-tax-only
 * crown and its all-in crown DISAGREE on a live, volatile, CRN-seeded engine run.
 *
 * Kept OUT of DEV_SEEDS on purpose (membership would enrol it in every DEV_SEEDS loop and in the
 * Caddie walk — adding it is Briggsy's call); it is constructed here from the seed draft.
 *
 * ⚑ 16,000 paths on BOTH live seeds (the draft's seedA + its derived seedB), NEVER fewer: at 256
 * paths the paired z is ≈ 2.5 (the register's measurement), and the witness is meaningful only where
 * the all-in difference is many SEs clear of zero. The roster is the minimal one the search accepts:
 * the conventional baseline (the search's required prior), the household's own plan, pre-tax-first:0
 * (the income-tax-only crown) and bracket-fill:0 (the all-in crown).
 *
 * THE EXPECTED CROWN IS DERIVED INDEPENDENTLY (register method b, DND 012): direct
 * `simulate(applyCandidate)` per candidate, then THIS file's own tier-1 (survival, tolerance 0) /
 * tier-2 (the mean of its OWN per-path sum of tax + net premium + Medicare) sort — never the build's
 * statistic. The shipped `selectRecommendation` must crown the RANKING seed-set's (A) arm.
 *
 * RE-MEASURED 2026-12-19 with the bracket tops' slower rise (ledger v27), at 16k, survivors of 16,000. From $48,600 down to
 * $48,100 seed A no longer ties, so the spending is $48,000, the nearest $100 below where it does:
 *   · seed A: the household's own plan / pre-tax-first:0 / bracket-fill:0 all 15,988 — Tier 1 ties the three and Tier 2
 *     crowns bracket-fill:0;
 *   · seed B: the own plan and bracket-fill:0 15,989, pre-tax-first:0 15,987 — Tier 1 ties the first two and Tier 2 crowns
 *     bracket-fill:0 there too;
 *   · the shipped selection (seed A ranks) crowns bracket-fill:0, and the ptf/bf inversion — the witness's subject —
 *     holds on both seeds.
 *
 * RE-MEASURED 2026-12-23 with cash earning its own return (ledger v29), still at $48,000. Seed A: the three plans all 15,988 again,
 * and Tier 2 crowns bracket-fill:0. Seed B: the own plan 15,990, bracket-fill:0 15,989, pre-tax-first:0 15,988, so Tier 1 alone
 * decides there, by one future. No spending from $46,000 to $48,700 ties seed B again (its own plan stays one to three futures ahead), so
 * the crown is asked of the ranking seed alone, as this arm's name says. The inversion holds on both, and bracket-fill:0 is still the
 * cheapest all-in of the four on both.
 */
import { describe, expect, it } from 'vitest'
import { buildSolveRequest } from '@intake/solveDispatch'
import { simulate } from '@engine/simulate'
import { acaEnhancedSubsidyStatus } from '@engine/constants'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { deriveSeedB } from '@engine/validation/heldOutSeed'
import { applyCandidate, solverCandidateId, type CandidateStrategy } from '@engine/solver/candidates'
import { runSearch } from '@engine/solver/search'
import { selectRecommendation } from '@engine/solver/select'
import type { Distribution } from '@shared/model'
import { resolveDevSeed } from '../devSeeds'

const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5
const PATHS = 16_000
const PRE_TAX_FIRST = 'grid:pre-tax-first:0'
const BRACKET_FILL = 'grid:bracket-fill:0'

function hl50Request() {
  const draft = resolveDevSeed('health')
  if (draft === null) throw new Error('no dev seed "health"')
  const req = buildSolveRequest({ ...draft, annualSpendingReal: 48_000, chosenGoal: 'pay-less-tax' }, TODAY)
  if (typeof req === 'string') throw new Error(`hl50: the builder refused (${req})`)
  const keep = (c: CandidateStrategy): boolean =>
    c.provenance === 'conventional-baseline' ||
    c.provenance === 'user-baseline' ||
    solverCandidateId(c) === PRE_TAX_FIRST ||
    solverCandidateId(c) === BRACKET_FILL
  const candidates = req.candidates.filter(keep)
  return { base: { ...req.base, paths: PATHS }, candidates, seedA: req.seedA }
}

/** This file's OWN all-in per path (an independent sum — never `lifetimeAllInCostPerPath`). */
function allInOf(d: Distribution): readonly number[] {
  const ta = d.taxAware
  if (ta === undefined) throw new Error('hl50 runs carry the tax overlay')
  const out: number[] = []
  for (let p = 0; p < ta.lifetimeTaxPaidReal.length; p++) {
    out.push(ta.lifetimeTaxPaidReal[p]! + ta.lifetimeNetPremiumReal[p]! + ta.lifetimeMedicareCostReal[p]!)
  }
  return out
}

/** CRN-paired difference a − b: mean, SE and z. */
function paired(a: readonly number[], b: readonly number[]): { readonly mean: number; readonly se: number; readonly z: number } {
  const n = a.length
  const d = a.map((x, i) => x - b[i]!)
  const m = d.reduce((s, x) => s + x, 0) / n
  const v = d.reduce((s, x) => s + (x - m) * (x - m), 0) / (n - 1)
  const se = Math.sqrt(v / n)
  return { mean: m, se, z: m / se }
}

describe('the hl50 witness — a live ACA household where income tax and all-in crown DIFFERENT strategies (16k paths, both live seeds)', () => {
  it('the all-in crown on the ranking seed is bracket-fill:0 (independent ranker), the shipped selection agrees, and the pre-tax-first / bracket-fill inversion is many SEs clear on BOTH seeds', () => {
    const t0 = Date.now()
    const { base, candidates, seedA } = hl50Request()
    expect(candidates.map(solverCandidateId)).toEqual(expect.arrayContaining([PRE_TAX_FIRST, BRACKET_FILL]))
    expect(candidates.length).toBe(4)
    expect(base.overlay?.healthcareEnabled).toBe(true)
    const seedB = deriveSeedB(seedA)

    for (const seed of [seedA, seedB]) {
      const runs = candidates.map((c) => {
        const out = simulate(applyCandidate(base, c), seed)
        if (out.indeterminate || out.infeasible) throw new Error(`hl50: ${solverCandidateId(c)} did not score`)
        return { id: solverCandidateId(c), dist: out.distribution }
      })
      // The independent ranker: tier 1 = survival at tolerance 0; tier 2 = mean own-sum all-in, ascending.
      const best = Math.max(...runs.map((r) => r.dist.survivalFraction))
      const top = runs.filter((r) => r.dist.survivalFraction === best)
      const meanAllIn = (r: (typeof runs)[number]): number => {
        const v = allInOf(r.dist)
        return v.reduce((s, x) => s + x, 0) / v.length
      }
      const crown = [...top].sort((x, y) => meanAllIn(x) - meanAllIn(y))[0]!
      // Seed A (the RANKING seed-set): Tier 1 ties the own plan, pre-tax-first and bracket-fill, and Tier 2
      // crowns bracket-fill. On both seeds bracket-fill is the cheapest all-in of the four.
      if (seed === seedA) expect(crown.id, `seed ${seed}: the independent all-in crown`).toBe(BRACKET_FILL)
      expect([...runs].sort((x, y) => meanAllIn(x) - meanAllIn(y))[0]!.id, `seed ${seed}: the cheapest all-in`).toBe(BRACKET_FILL)

      const ptf = runs.find((r) => r.id === PRE_TAX_FIRST)!
      const bf = runs.find((r) => r.id === BRACKET_FILL)!
      // Tier 1 never favours pre-tax-first; on seed A (the RANKING seed-set) survival is EQUAL, so the
      // crown is decided by Tier 2 — the all-in statistic itself. (Seed B, re-measured 2026-12-23:
      // bf leads by one path, 15,989 of 16,000 against ptf's 15,988.)
      expect(bf.dist.survivalFraction, `seed ${seed}: bracket-fill survives at least as often`).toBeGreaterThanOrEqual(ptf.dist.survivalFraction)
      if (seed === seedA) expect(ptf.dist.survivalFraction, 'seed A: equal survival (Tier 2 decides)').toBe(bf.dist.survivalFraction)
      const allIn = paired(allInOf(ptf.dist), allInOf(bf.dist))
      const tax = paired(ptf.dist.taxAware!.lifetimeTaxPaidReal, bf.dist.taxAware!.lifetimeTaxPaidReal)
      // pre-tax-first costs MORE all-in, many SEs clear (measured z 58.0 / 58.8, 2026-12-19) …
      expect(allIn.z, `seed ${seed}: all-in z (mean ${allIn.mean.toFixed(0)} ± ${allIn.se.toFixed(0)})`).toBeGreaterThanOrEqual(5)
      // … while it pays LESS income tax (the opposite sign — the inversion).
      expect(tax.mean, `seed ${seed}: income-tax diff (mean ${tax.mean.toFixed(0)} ± ${tax.se.toFixed(0)})`).toBeLessThan(0)
      // The Medicare addend is LIVE in an engine run (Spec 2) — not a vacuous zero vector.
      expect(bf.dist.taxAware!.lifetimeMedicareCostReal.some((x) => x > 0)).toBe(true)
      console.info(`[hl50] seed ${seed}: all-in ptf−bf ${allIn.mean.toFixed(1)} ± ${allIn.se.toFixed(1)} (z ${allIn.z.toFixed(1)}); tax ${tax.mean.toFixed(1)} ± ${tax.se.toFixed(1)}`)
    }

    // The shipped selection (both seed-sets, shrinkage on) crowns the same arm.
    const search = runSearch({ base, candidates, seedA, goal: 'pay-less-tax', tieTolerance: 0 })
    const sel = selectRecommendation(search)
    if (sel.kind !== 'selected') throw new Error(`hl50: selection did not crown (${sel.kind})`)
    expect(sel.winnerId).toBe(BRACKET_FILL)
    console.info(`[hl50] runtime ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  }, 600_000)
})
