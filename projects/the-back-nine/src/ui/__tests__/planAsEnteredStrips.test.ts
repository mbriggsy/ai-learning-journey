/**
 * Every run that must stay on the plan as entered strips the spending rule AT ITS OWN BUILDER (map gap 9;
 * `docs/plans/features/reacting-spending-build-spec.md`, KTD10, R10, R23): the solve's base (`buildSolveRequest`), a
 * copy's runs (`copyRunFor`, by default: the many-futures run, the two table lanes and the health line's plan run, under
 * the tray's what-ifs, Stress Test's bars, the Social Security comparison, Tax Strategies' slots, calibration's
 * without-conversions run and the copay count, all of which build through it), and the conversion counter
 * (`conversionCounterRequest`). The engine's own two (the spend solve, the date sweep's band re-run) are proven in
 * `src/engine/__tests__/spendingRuleTrack.test.ts`.
 *
 * No draft can hold a style until U5, so each builder is handed params WITH a rule by hand: the two intake builders every
 * one of them reads (`buildSpineParams`, `buildTableBase`) are wrapped to add one while `plant.on` is set, and each test
 * first proves the wrapped builder did hand it over (a test of the builder with nothing to strip would prove nothing).
 * A test of the shared function alone proves nothing about a caller that forgot to call it (insight 093's class), so each
 * caller is read here, through its own request.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SpendingRule } from '@shared/model'

const plant = vi.hoisted(() => ({
  on: false,
  /** How many times a wrapped builder has handed params WITH the rule over since the last reset: each strip test reads
   *  it after its ruled call, so a builder the plant never reached cannot pass as stripped. */
  handed: 0,
  rule: {
    style: 'guardrails',
    cutBeforeAge: 80,
    raiseBeforeAge: 80,
    cutTriggerShare: 0.2,
    raiseTriggerShare: 0.2,
    cutSize: 0.1,
    raiseSize: 0.1,
    skipInflationAfterLoss: true,
    startingRate: 'calculated',
    holdFigureReal: 30_000,
  } as SpendingRule,
}))

vi.mock('@intake/intakeMap', async (importOriginal) => {
  const real = await importOriginal<typeof import('@intake/intakeMap')>()
  return {
    ...real,
    buildSpineParams: (...args: Parameters<typeof real.buildSpineParams>) => {
      const p = real.buildSpineParams(...args)
      if (!plant.on || p === null || p === undefined) return p
      plant.handed++
      return { ...p, spendingRule: plant.rule }
    },
    buildTableBase: (...args: Parameters<typeof real.buildTableBase>) => {
      const b = real.buildTableBase(...args)
      if (!plant.on || b.kind !== 'run') return b
      plant.handed++
      return { ...b, params: { ...b.params, spendingRule: plant.rule } }
    },
  }
})

import { buildSpineParams, buildTableBase } from '@intake/intakeMap'
import { buildSolveRequest } from '@intake/solveDispatch'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { solverRunFingerprint } from '@engine/validation/solverRunFingerprint'
import { epochDayFromIsoDate } from '@engine/validation/oracleToken'
import { acaEnhancedSubsidyStatus } from '@engine/constants'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import type { DateOffsetReading, DateSearchOutcome, Headline, HealthReadout, HealthReadoutYear, SimulationParams, WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { conversionCounterRequest } from '../healthSheetChrome'
import { copyRunFor, whatIfRunFor, type CopyRun } from '../workbench/whatIfRun'
import { stressRunFor } from '../workbench/stressRun'
import type { StressChoice } from '@intake/stress'
import { DEV_SEEDS, resolveDevSeed } from '../devSeeds'
import { STYLED_WORKING } from './styledAnswers'

afterEach(() => {
  plant.on = false
  plant.handed = 0
})
/** The witness each strip test reads after its ruled call, before its identity assertions. */
const expectHanded = (): void => expect(plant.handed, '[test setup] the wrapped builder handed this call the rule').toBeGreaterThan(0)

const SEED = 0xbada55
const BALANCES_YEAR = 2026
const hasRule = (p: SimulationParams): boolean => 'spendingRule' in p

const HEADLINE = { xOfTen: { value: 8 }, outcomeState: 'on-track' } as unknown as Headline
/** A committed final spine answer (the what-if tests' hand-built one: the store's own headline, no futures). */
const spine = (draft: ScenarioDraft): ModelAnswer => ({ kind: 'headline', tier: 'final', draft, inputKey: 's1', result: { headline: HEADLINE, seed: SEED } }) as unknown as ModelAnswer
/** A committed final date answer whose band sits at `offset` on the lifestyle track (the what-if tests' shape). */
function dated(draft: ScenarioDraft, offset: number): ModelAnswer {
  const curve: DateOffsetReading[] = Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) =>
    offsetReading({ offsetYears: y, survivalFraction: Math.min(1, 0.8 + y * 0.01) }, DATE_SEARCH_PATHS.final),
  )
  const track = { kind: 'confirmed-date', offsetYears: offset, grade: { quantizedLowerBound: curve[offset]!.quantizedLowerBound, survivalFraction: curve[offset]!.survivalFraction, marginAboveBar: 0 }, nonMonotoneOffsets: [], curve }
  const outcome = { kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: SEED, lifestyle: track, floor: track, band: { offsetYears: offset, track: 'lifestyle' } } as unknown as DateSearchOutcome
  return { kind: 'date', tier: 'final', draft, outcome, inputKey: 'k1' } as ModelAnswer
}
type RunArm = Extract<CopyRun<{ readonly kind: string }>, { kind: 'run' }>
function runOf<R extends { readonly kind: string }>(run: CopyRun<R>): RunArm {
  if (run.kind !== 'run') throw new Error(`[test setup] not a run: ${JSON.stringify(run)}`)
  return run
}
/** Every request a copy run builds: the many-futures run, the two table lanes, and the health line's plan run. */
function requestsOf(run: RunArm): SimulationParams[] {
  const views = (['steady', 'rough'] as const).flatMap((v) => (run.views[v].kind === 'run' ? [run.views[v].request.params] : []))
  return [run.many.params, ...views, ...(run.health?.kind === 'run' ? [run.health.planRun.params] : [])]
}

describe('the plant reaches each builder (or every strip test below is vacuous)', () => {
  it('the wrapped intake builders hand a rule over while the plant is on, and none while it is off', () => {
    plant.on = true
    expect(buildSpineParams(DEV_SEEDS.retired)?.spendingRule).toEqual(plant.rule)
    const base = buildTableBase(DEV_SEEDS.retired, undefined, 'entered')
    expect(base.kind === 'run' && base.params.spendingRule).toEqual(plant.rule)
    plant.on = false
    expect(hasRule(buildSpineParams(DEV_SEEDS.retired)!)).toBe(false)
  })
})

describe('the solve strips the rule from its base, so no fingerprint and no ranking ever sees it (KTD10, R10)', () => {
  // Within the ACA freshness window so a clean household builds (solveDispatch.test.ts' convention).
  const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5
  const draft: ScenarioDraft = { ...resolveDevSeed('fl')!, seed: 0xbeef, chosenGoal: 'leave-more' }

  it('the request built from params with a rule is the request built without one, its fingerprint too', () => {
    const plain = buildSolveRequest(draft, TODAY)
    plant.on = true
    const ruled = buildSolveRequest(draft, TODAY)
    expectHanded()
    if (typeof plain === 'string' || typeof ruled === 'string') throw new Error('[test setup] the fl seed builds a solve request')
    expect(hasRule(ruled.base)).toBe(false)
    // Nowhere in the request: the candidates carry deltas off the base, and none holds a rule.
    expect(JSON.stringify(ruled).includes('spendingRule')).toBe(false)
    expect(ruled).toEqual(plain)
    const fingerprint = (r: typeof plain) => solverRunFingerprint(r.base, r.candidates, r.ranking, { seedA: r.seedA, tieTolerance: r.tieTolerance })
    expect(fingerprint(ruled)).toBe(fingerprint(plain))
  })
})

describe('a styled plan that pays a loan off early solves as the same plan with no style', () => {
  it('the style’s own keys, the payoffs among them, reach no solve and no fingerprint, so a kept pick stays', () => {
    const TODAY = epochDayFromIsoDate(acaEnhancedSubsidyStatus.value.verifiedOn) + 5
    const plain: ScenarioDraft = { ...resolveDevSeed('fl')!, seed: 0xbeef, chosenGoal: 'leave-more', loans: resolveDevSeed('mortgage')!.loans!.map((l) => ({ ...l, payoffYear: l.balanceYear })) }
    const styled: ScenarioDraft = { ...plain, holdFigureReal: 40_000, spendingStyle: guardrailsAtDefaults() }
    for (const key of ['loanPayoffsReal', 'loansPaidEarly']) {
      expect(Object.keys(buildSpineParams(styled)!), '[non-vacuity] the styled build carries the payoffs').toContain(key)
      expect(Object.keys(buildSpineParams(plain)!), 'and the plan with no style never does').not.toContain(key)
    }
    const [a, b] = [buildSolveRequest(plain, TODAY), buildSolveRequest(styled, TODAY)]
    if (typeof a === 'string' || typeof b === 'string') throw new Error('[test setup] both build a solve request')
    const fingerprint = (r: typeof a) => solverRunFingerprint(r.base, r.candidates, r.ranking, { seedA: r.seedA, tieTolerance: r.tieTolerance })
    expect(fingerprint(b)).toBe(fingerprint(a))
  })
})

describe('a copy’s runs strip the rule unless asked to keep it (copyRunFor; the asks to keep are read on real styled drafts in spendingRuleRuns.test.ts)', () => {
  it('the spine: the many-futures run and both table lanes, from params with a rule, carry none, and equal the run without one', () => {
    const answer = spine(DEV_SEEDS.retired)
    const plain = runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false))
    plant.on = true
    const ruled = runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false))
    expectHanded()
    const reqs = requestsOf(ruled)
    expect(reqs).toHaveLength(3)
    for (const p of reqs) expect(hasRule(p)).toBe(false)
    expect(ruled).toEqual(plain)
  })

  it('the date route with the subsidy-rules lever: the health line’s plan run carries no rule either', () => {
    const ACA: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
    const answer = dated(DEV_SEEDS.dip, 5)
    plant.on = true
    const ruled = runOf(whatIfRunFor(answer, SEED, [ACA], BALANCES_YEAR, false))
    expectHanded()
    expect(ruled.health?.kind, '[test setup] a working household’s health line asks for the plan’s own run').toBe('run')
    for (const p of requestsOf(ruled)) expect(hasRule(p)).toBe(false)
  })

  it('the date route on a real plan that holds a style, asked to keep it: the health line’s plan run stops in the ring’s own year, without the style', () => {
    const ACA: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
    const run = runOf(whatIfRunFor(STYLED_WORKING.sooner.answer, 1, [ACA], BALANCES_YEAR, true))
    if (run.health?.kind !== 'run') throw new Error('[test setup] a working household’s health line asks for the plan’s own run')
    const { params } = run.health.planRun
    expect(hasRule(params)).toBe(false)
    expect(run.health.planRun.seed).toBe(run.many.seed)
    // The walked couple, 58 and 59 in 2026: the ring stops in the headline's 2033, and so does the plan it is held against, so
    // the line never compares premiums from two different years.
    for (const p of [params, run.many.params]) expect(p.people.map((x) => x.retirementAge)).toEqual([65, 66])
  })

  it('a copy whose params edit adds a rule (the stresses’ edit path) still runs none: the strip sits after the edit', () => {
    const RULE = plant.rule
    // This test's plant is the copy's own edit, so its witness is the edit having run.
    let edits = 0
    const ruled = runOf(
      copyRunFor(spine(DEV_SEEDS.retired), SEED, 'k', (draft) => ({ ok: true, draft, editParams: (p: SimulationParams) => {
        edits++
        return { ...p, spendingRule: RULE }
      } }), false, false),
    )
    expect(edits, '[test setup] the edit that adds the rule ran').toBeGreaterThan(0)
    for (const p of requestsOf(ruled)) expect(hasRule(p)).toBe(false)
  })

  it('Stress Test’s bars, on an answer that does not read the style (stressRunFor, over the same core), carry no rule, on both routes', () => {
    const LR: StressChoice = { id: 'lower-returns', size: 1 }
    const SS: StressChoice = { id: 'social-security', size: 20 }
    plant.on = true
    for (const answer of [spine(DEV_SEEDS.retired), dated(DEV_SEEDS.dip, 5)]) {
      for (const ask of [{ kind: 'one', choice: LR }, { kind: 'combined', choices: [SS, LR] }] as const) {
        plant.handed = 0
        const ruled = runOf(stressRunFor(answer, SEED, ask))
        expectHanded()
        expect(hasRule(ruled.many.params)).toBe(false)
      }
    }
  })
})

describe('the conversion counter strips the rule (conversionCounterRequest)', () => {
  const year = (t: number): HealthReadoutYear => ({
    yearsFromNow: t + 1,
    acaNetPremiumP50: 20_000,
    medicareBaseP50: 0,
    irmaaSurchargeP50: 0,
    medicareExtrasP50: 0,
    medicareEnrolledP50: 0,
    acaMagiP50: 90_000,
    irmaaMagiP50: 85_000,
    ssBenefitP50: 0,
    taxPaidP50: 5_400,
    conversionP50: 20_000,
    overCliffFraction: 1,
    acaPricedFraction: 1,
    cohortFraction: 1,
  })
  /** `health`'s four marketplace years, each converting $20,000 and past the line (healthSheetChrome.test.ts' `fourWith`). */
  const readout: HealthReadout = { byYear: [0, 1, 2, 3].map(year) } as HealthReadout

  it('the counter run built from params with a rule carries none, and is the run built without one', () => {
    const d = DEV_SEEDS.health
    const plain = conversionCounterRequest(d, readout, d.seed!)
    plant.on = true
    const ruled = conversionCounterRequest(d, readout, d.seed!)
    expectHanded()
    expect(plain, '[test setup] the counter run is owed on this readout').not.toBeNull()
    expect(hasRule(ruled!.params)).toBe(false)
    expect(ruled).toEqual(plain)
  })
})
