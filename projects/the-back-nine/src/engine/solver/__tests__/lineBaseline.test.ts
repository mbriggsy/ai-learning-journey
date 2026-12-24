/**
 * Gap 6's U3 (`docs/plans/features/fill-to-a-line-build-spec.md`, KTD2 and KTD8): the household's Roth plan that fills
 * to a LINE rides the solve as its user-baseline candidate. The solver searches no line plan (the grid is unchanged), so
 * every arm here is about carrying the household's own one:
 *
 *  - the id's line token never collides with the no-conversion baseline's grammar, and `isBaselinePlan` finds only it;
 *  - `sameDecumulationPlan` and `candidateTieBreak` compare the plan's kind and line;
 *  - AE5: every strip site (`applyCandidate`'s grid and no-conversion arms, `buildArmParams`' without arm) runs free
 *    of the line plan's entries, so a grid arm never stacks on the household's line;
 *  - the mint's trend clause reads a line plan as converting; the withheld levers carry the line; ranking stability
 *    perturbs only an amount (the pair finder skips the line, and a line at the perturbed index is misconfigured);
 *  - a line baseline that wins is crowned whole, and it is the household's plan (`noChange`);
 *  - the subsidy-rules probe (`ACA_ENHANCED_PROBE`) scores a marketplace-limit line baseline without a throw.
 */
import { describe, it, expect } from 'vitest'
import {
  NEVER_DEPLETED,
  expandRothConversion,
  isConversionLineTarget,
  type ConversionEntry,
  type DepletionYear,
  type RothConversionLinePlan,
  type RothConversionPlan,
  type SimulationParams,
} from '@shared/model'
import { buildArmParams } from '@engine/roth'
import { buildSpineParams } from '@intake/intakeMap'
import { applyCandidate, enumerateCandidates, sameDecumulationPlan, solverCandidateId, type CandidateStrategy } from '../candidates'
import { isBaselinePlan } from '../planToday'
import { selectCore } from '../select'
import { enumerateSolveCandidates } from '../solveAnchor'
import { perturbationPair } from '../solveEntry'
import { candidateTieBreak, evaluateCandidates, type CandidateOutcome } from '../../validation/evaluate'
import { candidateSetHasConversions } from '../../validation/oracleToken'
import { runRankingStability } from '../../validation/rankingStability'
import { ACA_ENHANCED_PROBE, namedDriverProbe } from '../../validation/gradeCalibration'
import { resolveDevSeed } from '../../../ui/devSeeds'
import { enumerateWithheldConversionLevers } from '../solve'

const LINE_22: RothConversionLinePlan = { line: 'bracket-22', startYearOffset: 0, years: 3 }
const LINE_12: RothConversionLinePlan = { line: 'bracket-12', startYearOffset: 0, years: 3 }

const lineBaseline = (policy: CandidateStrategy['policy'] = 'proportional', plan: RothConversionLinePlan = LINE_22): CandidateStrategy => ({
  policy,
  conversion: plan,
  provenance: 'user-baseline',
})

/** True when any year of the vector is a line target. */
const carriesLine = (v: readonly ConversionEntry[] | undefined): boolean => v !== undefined && v.some((e) => isConversionLineTarget(e))

/** A one-person tax-on world whose OWN schedule fills to a line (the base every strip site must drop). */
const base: SimulationParams = {
  initialPortfolio: 1_000_000,
  annualSpendingReal: 40_000,
  stockWeight: 0.5,
  people: [{ sex: 'male', currentAge: 65, birthYear: 1961, retirementAge: 65, earnedIncomeReal: 0, pia: 0, socialSecurityClaimAge: 65 }],
  survivorSpendingRatio: 0.75,
  drawdownPolicy: 'proportional',
  market: { stock: { mean: 0, stdDev: 0 }, bond: { mean: 0, stdDev: 0 }, inflation: { mean: 0, stdDev: 0 }, stockBondCorrelation: 0, space: 'simple', returnsAreReal: true },
  paths: 20,
  maxHorizonYears: 10,
  longevityMode: 'fixed-horizon',
  overlay: {
    taxEnabled: true,
    rmdEnabled: true,
    startCalendarYear: 2026,
    buckets: { taxable: 0, pretax: 1_000_000, roth: 0 },
    filing: 'mfj',
    conversions: expandRothConversion(LINE_22, 10)!,
  },
}

describe('the line baseline’s id (KTD8: a line token, never `:0`)', () => {
  it('the id carries the line token, and differs from the no-conversion twin’s and the no-conversion baseline’s', () => {
    expect(solverCandidateId(lineBaseline())).toBe('baseline:proportional:line=bracket-22')
    expect(solverCandidateId(lineBaseline('proportional', LINE_12))).toBe('baseline:proportional:line=bracket-12')
    const twin: CandidateStrategy = { policy: 'proportional', conversion: null, provenance: 'grid' }
    const noConversionBaseline: CandidateStrategy = { policy: 'proportional', conversion: null, provenance: 'user-baseline' }
    expect(new Set([lineBaseline(), twin, noConversionBaseline].map(solverCandidateId)).size).toBe(3)
    // An amount id is unchanged (the token is the amount, written as before).
    expect(solverCandidateId({ policy: 'proportional', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' })).toBe(
      'grid:proportional:20000',
    )
  })

  it('isBaselinePlan finds only the line baseline: never the conversion-0 twin, never a grid amount', () => {
    const baseline = { id: solverCandidateId(lineBaseline()), policy: 'proportional' as const, conversion: LINE_22 }
    expect(isBaselinePlan('baseline:proportional:line=bracket-22', baseline)).toBe(true)
    expect(isBaselinePlan('grid:proportional:0', baseline)).toBe(false)
    expect(isBaselinePlan('conventional:taxable-first:0', baseline)).toBe(false)
    expect(isBaselinePlan('grid:proportional:20000', baseline)).toBe(false)
    // And a NO-conversion baseline never takes a line id for its twin (the token is not a number).
    const none = { id: 'baseline:proportional:0', policy: 'proportional' as const, conversion: null }
    expect(isBaselinePlan('baseline:proportional:line=bracket-22', none)).toBe(false)
    expect(isBaselinePlan('grid:proportional:line=bracket-22', none)).toBe(false)
    expect(isBaselinePlan('grid:proportional:0', none), 'control: the real twin still reads as the plan today').toBe(true)
  })

  it('enumerateCandidates carries the household’s line plan whole on the injected baseline, and the roster’s ids stay injective', () => {
    const { candidates } = enumerateCandidates({
      anchor: {
        committed: { rmd: 0, conversion: 0, ongoingTaxable: 0, ssBenefit: 0, filing: 'mfj', count65: 0, calendarYear: 2026, priceShift: 0 },
        acaCliffMagi: null,
        irmaa: null,
        pretaxAvailableAtStart: 400_000,
        rmdAtStart: 0,
      },
      window: { startYearOffset: 0, years: 3 },
      userBaseline: { policy: 'proportional', conversion: LINE_22 },
    })
    const user = candidates.filter((c) => c.provenance === 'user-baseline')
    expect(user).toHaveLength(1)
    expect(user[0]!.conversion).toEqual(LINE_22)
    // The grid searches no line (Scope Boundaries): every other candidate is an amount or none.
    expect(candidates.filter((c) => c.provenance !== 'user-baseline').every((c) => c.conversion === null || 'annualAmountReal' in c.conversion)).toBe(true)
    const ids = candidates.map(solverCandidateId)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('the household’s own plan as several stretches', () => {
  const list = (years: number): RothConversionPlan => ({ stretches: [{ annualAmountReal: 20_000, startYearOffset: 0, years }, { line: 'bracket-22', startYearOffset: 5, years: 2 }] })
  const own = (conversion: RothConversionPlan): CandidateStrategy => ({ policy: 'proportional', conversion, provenance: 'user-baseline' })

  it('two different lists are two ids; neither is a number, nor any other plan’s', () => {
    expect(solverCandidateId(own(list(3)))).toBe('baseline:proportional:20000@0x3+line=bracket-22@5x2')
    expect(solverCandidateId(own(list(2)))).not.toBe(solverCandidateId(own(list(3))))
    expect(isBaselinePlan(solverCandidateId(own(list(3))), { id: 'baseline:proportional:0', policy: 'proportional', conversion: null })).toBe(false)
  })

  it('rides whole: the baseline runs every stretch, and each strategy B9 tries runs none of them', () => {
    const { candidates } = enumerateSolveCandidates(base, list(3))!
    const mine = candidates.filter((c) => c.provenance === 'user-baseline')
    expect(mine.map((c) => c.conversion)).toEqual([list(3)])
    expect(applyCandidate(base, mine[0]!).overlay!.conversions).toEqual([20_000, 20_000, 20_000, 0, 0, { line: 'bracket-22' }, { line: 'bracket-22' }])
    for (const c of candidates.filter((x) => x.provenance !== 'user-baseline')) expect(carriesLine(applyCandidate(base, c).overlay!.conversions)).toBe(false)
  })

  it('is never the plan the ranking check steps by $1,000, and sorts after every amount and line', () => {
    const amount: CandidateStrategy = { policy: 'proportional', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' }
    const none: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
    expect(perturbationPair([own(list(3)), none, amount])).toEqual({ perturbIndex: 2, siblingIndex: 1 })
    expect(perturbationPair([own(list(3)), none])).toBeNull()
    for (const other of [amount, lineBaseline()]) expect([candidateTieBreak(other, own(list(3))) < 0, candidateTieBreak(own(list(3)), other) > 0]).toEqual([true, true])
    expect(sameDecumulationPlan(own(list(3)), own(list(2)))).toBe(false)
    expect(sameDecumulationPlan(own(list(3)), { ...own(list(3)), provenance: 'grid' })).toBe(true)
  })
})

describe('sameDecumulationPlan and candidateTieBreak compare the line (KTD8)', () => {
  const amount: CandidateStrategy = { policy: 'proportional', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' }

  it('two line plans with different lines are different plans; the same line is the same plan', () => {
    expect(sameDecumulationPlan(lineBaseline('proportional', LINE_22), lineBaseline('proportional', LINE_12))).toBe(false)
    expect(sameDecumulationPlan(lineBaseline(), { ...lineBaseline(), provenance: 'grid' })).toBe(true)
    expect(sameDecumulationPlan(lineBaseline(), lineBaseline('proportional', { ...LINE_22, years: 4 }))).toBe(false)
  })

  it('a line plan and an amount plan are never the same plan, and neither is the conversion-0 arm', () => {
    expect(sameDecumulationPlan(lineBaseline(), amount)).toBe(false)
    expect(sameDecumulationPlan(amount, lineBaseline())).toBe(false)
    expect(sameDecumulationPlan(lineBaseline(), { policy: 'proportional', conversion: null, provenance: 'grid' })).toBe(false)
  })

  it('the tie-break is total and deterministic: a line plan sorts after every amount of its policy, then by the vocabulary', () => {
    expect(candidateTieBreak(amount, lineBaseline())).toBeLessThan(0)
    expect(candidateTieBreak(lineBaseline(), amount)).toBeGreaterThan(0)
    expect(candidateTieBreak({ ...amount, conversion: null }, lineBaseline())).toBeLessThan(0)
    expect(candidateTieBreak(lineBaseline('proportional', LINE_12), lineBaseline('proportional', LINE_22))).toBeLessThan(0)
    expect(candidateTieBreak(lineBaseline(), lineBaseline())).toBe(0)
    // Policy still decides first.
    expect(candidateTieBreak(lineBaseline('proportional'), { ...amount, policy: 'taxable-first' })).toBeLessThan(0)
  })
})

describe('AE5: every strip site runs free of the line plan’s entries', () => {
  it('the base really carries the line (non-vacuity)', () => {
    expect(carriesLine(base.overlay!.conversions)).toBe(true)
  })

  it('applyCandidate: a grid amount carries only its own amounts, and the conversion-0 arm carries no key', () => {
    const grid = applyCandidate(base, { policy: 'bracket-fill', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 2 }, provenance: 'grid' })
    expect(grid.overlay!.conversions).toEqual([20_000, 20_000])
    expect(carriesLine(grid.overlay!.conversions)).toBe(false)
    const none = applyCandidate(base, { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' })
    expect('conversions' in none.overlay!).toBe(false)
    // The line baseline itself re-expands the household's own line schedule.
    expect(applyCandidate(base, lineBaseline()).overlay!.conversions).toEqual(base.overlay!.conversions)
  })

  it('buildArmParams: the without arm drops the key, and an amount with-arm carries no line', () => {
    const without = buildArmParams(base, { kind: 'conversion', plan: { annualAmountReal: 10_000, startYearOffset: 0, years: 2 } }, 'without')
    expect('conversions' in without.overlay!).toBe(false)
    const withArm = buildArmParams(base, { kind: 'conversion', plan: { annualAmountReal: 10_000, startYearOffset: 0, years: 2 } }, 'with')
    expect(withArm.overlay!.conversions).toEqual([10_000, 10_000])
    expect(carriesLine(withArm.overlay!.conversions)).toBe(false)
  })

  it('the solve dispatch’s roster: on a household whose own plan fills to a line, every arm but the baseline runs free of it', () => {
    const draft = { ...resolveDevSeed('health')!, rothConversion: { line: 'marketplace-limit', startYearOffset: 0, years: 8 } as RothConversionLinePlan }
    const spine = buildSpineParams(draft)!
    expect(carriesLine(spine.overlay!.conversions), 'the household’s own run carries the line').toBe(true)
    const set = enumerateSolveCandidates(spine, draft.rothConversion)!
    let baselines = 0
    for (const c of set.candidates) {
      const p = applyCandidate(spine, c)
      if (c.provenance === 'user-baseline') {
        baselines += 1
        expect(p.overlay!.conversions).toEqual(spine.overlay!.conversions)
      } else {
        expect(carriesLine(p.overlay!.conversions), solverCandidateId(c)).toBe(false)
      }
    }
    expect(baselines).toBe(1)
  })
})

describe('the mint, the withheld levers and ranking stability (KTD8)', () => {
  it('the trend clause reads a line plan as converting (an amount 0 or none does not)', () => {
    expect(candidateSetHasConversions([undefined, { line: 'bracket-22' }])).toBe(true)
    expect(candidateSetHasConversions([undefined, 0])).toBe(false)
    expect(candidateSetHasConversions([undefined, 20_000])).toBe(true)
  })

  it('the withheld levers carry the line, never an invented amount (empty while the trend is sourced: the live case)', () => {
    // Live, the trend is sourced and consumed, so nothing is withheld; the lever SHAPE is pinned by type and the shape
    // carries `line` (`solve.ts`). The enumeration itself must not throw on a line plan.
    expect(enumerateWithheldConversionLevers([lineBaseline()])).toEqual([])
  })

  it('the perturbation pair skips the line baseline for the first amount, and finds none in a roster with only a line', () => {
    const conventional: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
    const amount: CandidateStrategy = { policy: 'proportional', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' }
    expect(perturbationPair([conventional, lineBaseline(), amount])).toEqual({ perturbIndex: 2, siblingIndex: 0 })
    expect(perturbationPair([conventional, lineBaseline()])).toBeNull()
  })

  it('ranking stability refuses a line plan at the perturbed index as a misconfigured pair (it never steps a line by $1,000)', () => {
    const conventional: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
    const out = runRankingStability({
      base,
      candidates: [conventional, lineBaseline()],
      seedA: 1,
      seedB: 2,
      perturbIndex: 1,
      siblingIndex: 0,
      ranking: { goal: 'pay-less-tax' },
      tieTolerance: 0,
    })
    expect('violations' in out).toBe(true)
    if (!('violations' in out)) throw new Error('unreachable')
    expect(out.violations.map((v) => v.class)).toContain('perturbation-misconfigured')
  })
})

describe('a line baseline can win, whole, and it is the household’s plan', () => {
  const n = 4
  const zeros: readonly number[] = new Array(n).fill(0)
  const outcome = (candidate: CandidateStrategy, tax: readonly number[]): CandidateOutcome => ({
    kind: 'scored',
    candidate,
    score: { survival: 1, lifetimeTaxMeanReal: tax.reduce((s, x) => s + x, 0) / n, lifetimeAllInCostMeanReal: tax.reduce((s, x) => s + x, 0) / n, terminalGrossMeanReal: 0, afterTaxBequestMeanReal: undefined },
    distribution: {
      terminalValuesReal: zeros,
      depletionYears: new Array<DepletionYear>(n).fill(NEVER_DEPLETED),
      survivalFraction: 1,
      taxAware: {
        lifetimeTaxPaidReal: tax,
        terminalTaxableReal: zeros,
        terminalPretaxReal: zeros,
        terminalRothReal: zeros,
        terminalHsaReal: zeros,
        terminalTaxableBasisReal: zeros,
        lifetimeNetPremiumReal: zeros,
        lifetimeMedicareCostReal: zeros,
      },
    },
  })

  it('a dominant line baseline is crowned under its line id, its plan whole, and the crown is noChange', () => {
    const conventional: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
    const amount: CandidateStrategy = { policy: 'proportional', conversion: { annualAmountReal: 20_000, startYearOffset: 0, years: 3 }, provenance: 'grid' }
    const outcomesA = [outcome(conventional, [100, 110, 90, 100]), outcome(amount, [98, 108, 88, 98]), outcome(lineBaseline(), [40, 60, 40, 60])]
    const sel = selectCore({ outcomesA, goal: 'pay-less-tax', tieTolerance: 0, conventionalIndex: 0, userBaselineIndex: 2, shrinkage: 'on' })
    expect(sel.kind).toBe('selected')
    if (sel.kind !== 'selected') throw new Error('unreachable')
    expect(sel.winnerId).toBe('baseline:proportional:line=bracket-22')
    expect(outcomesA[sel.winnerIndex]!.candidate.conversion).toEqual(LINE_22)
    expect(sel.noChange).toBe(true)
    // A grid amount crowned over the line baseline is NOT the household's plan.
    const flipped = [outcome(conventional, [100, 110, 90, 100]), outcome(amount, [40, 60, 40, 60]), outcome(lineBaseline(), [98, 108, 88, 98])]
    const sel2 = selectCore({ outcomesA: flipped, goal: 'pay-less-tax', tieTolerance: 0, conventionalIndex: 0, userBaselineIndex: 2, shrinkage: 'on' })
    if (sel2.kind !== 'selected') throw new Error('unreachable')
    expect(sel2.winnerId).toBe('grid:proportional:20000')
    expect(sel2.noChange).toBe(false)
  })
})

describe('the subsidy-rules probe scores a marketplace-limit line baseline without a throw (KTD6)', () => {
  it('on health’s couple filling to the marketplace limit: the probe’s world (rules with no limit) scores the line baseline, and the driver probe completes', () => {
    const draft = { ...resolveDevSeed('health')!, rothConversion: { line: 'marketplace-limit', startYearOffset: 0, years: 8 } as RothConversionLinePlan }
    const spine = { ...buildSpineParams(draft)!, paths: 16 }
    const probed = ACA_ENHANCED_PROBE.transform(spine)
    expect(probed, 'the probe applies to this household (a priced pre-65 marketplace year)').not.toBe(spine)
    const conventional: CandidateStrategy = { policy: 'taxable-first', conversion: null, provenance: 'conventional-baseline' }
    const line = lineBaseline('proportional', draft.rothConversion)
    const [, scored] = evaluateCandidates(probed, [conventional, line], 7)
    expect(scored!.kind).toBe('scored')
    expect(() => namedDriverProbe({ base: spine, candidates: [conventional, line], goal: 'pay-less-tax', tieTolerance: 0, seed: 7 })).not.toThrow()
  }, 120_000)
})
