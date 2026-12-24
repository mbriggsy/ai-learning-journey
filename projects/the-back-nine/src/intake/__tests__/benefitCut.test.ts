/**
 * A Social Security cut in the plan itself (schema version 31): blank is today's plan, and a cut of N is the plan with both
 * statement figures typed N lower, through every params builder. The benefit is worked by hand from SSA's own rule (DND 012).
 */
import { describe, expect, it } from 'vitest'
import { simulate, steadyFuture } from '@engine/simulate'
import { householdBenefits } from '@engine/socialSecurityBenefit'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import type { ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '@ui/devSeeds'
import { countedPia, cutBenefit } from '../benefitCut'
import { buildDateInput, buildSpineParams, buildTableBase } from '../intakeMap'
import { buildSolveRequest } from '../solveDispatch'
import { applyStress, planFacts, stressBases, stressOffer } from '../stress'

type Two = readonly [number, number]
const typed = (d: ScenarioDraft, pias: Two, claims?: Two): ScenarioDraft => ({
  ...d,
  people: [
    { ...d.people[0], pia: pias[0], ...(claims !== undefined ? { socialSecurityClaimAge: claims[0] } : {}) },
    { ...d.people[1], pia: pias[1], ...(claims !== undefined ? { socialSecurityClaimAge: claims[1] } : {}) },
  ],
})
const withCut = (d: ScenarioDraft, pct: number): ScenarioDraft => ({ ...d, socialSecurityCutPct: pct })
const built = (d: ScenarioDraft) => ({ spine: buildSpineParams(d), date: buildDateInput(d), table: buildTableBase(d, undefined, 'entered') })

const retired = DEV_SEEDS.retired
const working = DEV_SEEDS.dip
const age0 = retired.people[0].currentAge!

/** 25% off by hand: 24,000 is 18,000; 30,000 is 22,500; 0 stays 0. */
const HOUSEHOLDS: readonly (readonly [string, ScenarioDraft, ScenarioDraft])[] = [
  ['a retired couple', typed(retired, [30_000, 24_000]), typed(retired, [22_500, 18_000])],
  ['a couple still working', typed(working, [30_000, 24_000]), typed(working, [22_500, 18_000])],
  ['one already collecting', typed(retired, [30_000, 24_000], [Math.min(70, age0), 70]), typed(retired, [22_500, 18_000], [Math.min(70, age0), 70])],
  ['a spouse with no benefit of their own', typed(retired, [30_000, 0]), typed(retired, [22_500, 0])],
]

describe('a cut of N is both statement figures typed N lower', () => {
  it.each(HOUSEHOLDS)('%s: every params builder, field for field', (_name, plan, lower) => {
    expect(built(withCut(plan, 25))).toStrictEqual(built(lower))
    expect(built(withCut(plan, 25)), '[non-vacuity] the cut moves the run').not.toStrictEqual(built(plan))
  })

  it('the household that already collects really does (the arm above is not vacuous)', () => {
    const p = HOUSEHOLDS[2]![1].people[0]
    expect(p.currentAge! >= p.socialSecurityClaimAge!).toBe(true)
  })

  it('no cut hands over the entered figure itself, never a rounded one', () => {
    const odd = 24_000.123456
    expect(countedPia(retired, odd)).toBe(odd)
    expect(countedPia(withCut(retired, 100), odd)).toBe(0)
  })

  it('one benefit by hand from SSA’s rule: $2,000 a month cut 25%, started 60 months early', () => {
    // 5/9 of 1% for each of the first 36 months and 5/12 of 1% for each of the other 24: 20% + 10% off, so 70% is paid.
    // $2,000 less 25% is $1,500; 70% of it is $1,050 a month, $12,600 a year. The spouse with no benefit of their own is
    // paid half of $1,500 at full retirement age: $750 a month, $9,000 a year.
    const pia = countedPia(withCut(retired, 25), 24_000)
    const [own, spouse] = householdBenefits([{ piaAnnual: pia, claimAge: 62, birthYear: 1964 }, { piaAnnual: 0, claimAge: 67, birthYear: 1964 }])
    expect(own!.ownAnnual).toBeCloseTo(12_600, 6)
    expect(spouse!.ownAnnual + spouse!.spousalExcessAnnual).toBeCloseTo(9_000, 6)
  })
})

describe('the run follows the smaller benefit', () => {
  const rows = (d: ScenarioDraft) => {
    const p = buildSpineParams(d)!
    const out = simulate({ ...p, paths: 1 }, 7, { namedFuture: steadyFuture(p), ledgerRows: true })
    if (out.indeterminate || out.infeasible) throw new Error('[test setup] no run')
    return out.distribution.ledgerRows!
  }
  it('the benefit, its taxed part and Medicare’s income all move with it', () => {
    const plain = rows(retired)
    const cut = rows(withCut(retired, 25))
    const paid = plain.findIndex((r) => r.socialSecurity > 0 && r.t >= 2)
    expect(cut[paid]!.socialSecurity / plain[paid]!.socialSecurity).toBeCloseTo(0.75, 3)
    expect(cut[paid]!.taxParts!.socialSecurityTaxed).not.toBe(plain[paid]!.taxParts!.socialSecurityTaxed)
    expect(cut[paid]!.irmaaIncome).not.toBe(plain[paid]!.irmaaIncome)
  })

  it('a cut and a purchase in one plan both count: it is the cut plan’s run, with the purchase in its own year', () => {
    const cut = withCut(retired, 25)
    const both: ScenarioDraft = { ...cut, purchases: [{ id: 'car', name: 'New car', year: retired.startCalendarYear + 5, amount: 40_000 }] }
    const { purchasesReal, oneOffPurchasesReal: _oneOff, ...rest } = buildSpineParams(both)!
    expect(rest).toStrictEqual(buildSpineParams(cut))
    expect(purchasesReal!.flatMap((x, t) => (x > 0 ? [[t, x]] : []))).toEqual([[5, 40_000]])
    const [year, without, uncut] = [rows(both)[5]!, rows(cut)[5]!, rows(retired)[5]!]
    expect(year.purchaseCost).toBe(40_000)
    expect(year.spending! - without.spending!).toBeCloseTo(40_000, 2)
    expect(year.socialSecurity).toBe(without.socialSecurity)
    expect(year.socialSecurity / uncut.socialSecurity).toBeCloseTo(0.75, 3)
  })

  it('a saved recommendation reads as out of date once the box changes, and only then', () => {
    const print = (d: ScenarioDraft) => {
      const r = buildSolveRequest({ ...d, chosenGoal: 'leave-more' }, 20_790)
      if (typeof r === 'string') throw new Error(`[test] refused: ${r}`)
      return solverRunFingerprint(r.base, r.candidates, r.ranking, { seedA: r.seedA, tieTolerance: r.tieTolerance })
    }
    expect(print(withCut(retired, 25))).not.toBe(print(retired))
    expect(print(withCut(retired, 25))).toBe(print(withCut(retired, 25)))
  })
})

describe('Stress Test on a plan with a cut: a cut on top of a cut', () => {
  const plan = withCut(typed(retired, [30_000, 24_000]), 25)
  const params = buildSpineParams(plan)!
  const facts = planFacts(params, undefined)

  it('starts from what the plan counts, and the run is the tray’s after-figure', () => {
    const bases = stressBases(plan, params)
    expect(bases).toMatchObject({ statementFigures: [22_500, 18_000], planCutPct: 25 })
    const applied = applyStress(plan, { id: 'social-security', size: 20 }, facts)
    if (!applied.ok) throw new Error('[test] refused')
    // 22,500 less 20% is 18,000; 18,000 less 20% is 14,400.
    expect(buildSpineParams(applied.draft)!.people.map((p) => p.pia)).toEqual([18_000, 14_400])
    expect(bases.statementFigures.map((f) => cutBenefit(f, 20))).toEqual([18_000, 14_400])
    expect(plan.socialSecurityCutPct, 'the plan it was handed is untouched').toBe(25)
  })

  it('every other stress keeps the plan’s own cut', () => {
    const applied = applyStress({ ...plan, health: { ...plan.health, oopMedicalAnnual: 4_000 } }, { id: 'out-of-pocket', size: 50 }, facts)
    if (!applied.ok) throw new Error('[test] refused')
    expect(buildSpineParams(applied.draft)!.people.map((p) => p.pia)).toEqual([22_500, 18_000])
  })

  it('a 100% cut leaves no benefit to lower, and a plan with no cut names none', () => {
    expect(stressOffer(withCut(retired, 100), 'social-security', facts)).toEqual({ kind: 'no-benefit' })
    expect('planCutPct' in stressBases(retired, buildSpineParams(retired)!)).toBe(false)
  })
})
