// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import { productionMarket } from '@engine/reference/methodology'
import { buildTableBase } from '@intake/intakeMap'
import { withSaleCosts } from '@intake/saleCosts'
import { applyBundle } from '@intake/whatIf'
import { applyStress, applyStresses, planFacts, STRESS_IDS, STRESS_RANGES, type StressChoice, type StressId } from '@intake/stress'
import { canonicalIdentityToken, type DateOffsetReading, type DateSearchOutcome, type Headline, type SimulationParams, type SimulationResult } from '@shared/model'
import { createLaneGroup, type EngineRunRequest, type LaneOutcome } from '@store/runLanes'
import type { MemoryModelSnapshot, ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { DEV_SEEDS } from '../../devSeeds'
import { createStressSlot, stressKey, stressPlan, stressPlanFacts, stressRunFor, stressSubject, type StressAsk, type StressedWhatIf, type StressRun } from '../stressRun'
import { START_SETTINGS, STRESS_BAR_IDS, chosenStresses, stressAsks, stressOffers, useStress, type StressBarId, type StressSlotId } from '../useStress'
import { useCareOdds } from '../useCareOdds'
import { readingCount } from '../../readingCount'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING } from '../../__tests__/styledAnswers'
import { copyRunFor, planReadingFor, whatIfRunFor, whatIfSlotView, type CopySlotLanes } from '../whatIfRun'

/**
 * Act 6 · RC11's runs (plan RC11, "Test scenarios"): every stress runs through the what-if runner's one core on the plan's
 * own futures (seed, paths, horizon, people), at the plan's own stop offset on the working route; Combined is every chosen
 * stress at once; the plan's draft is never written; each slot asks for its count alone and keeps the one-key rule; and
 * the bars ask only when something moved, a Refresh always (insight 159).
 */

const SEED = 0xbada55
const HEADLINE = { xOfTen: { value: 8 }, outcomeState: 'on-track' } as unknown as Headline

const curveOf = (start: number): DateOffsetReading[] =>
  Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) => offsetReading({ offsetYears: y, survivalFraction: Math.min(1, start + y * 0.01) }, DATE_SEARCH_PATHS.final))

function dated(draft: ScenarioDraft, offset: number, inputKey = 'k1'): ModelAnswer {
  const trackOf = (curve: DateOffsetReading[]) => ({
    kind: 'confirmed-date',
    offsetYears: offset,
    grade: { quantizedLowerBound: curve[offset]!.quantizedLowerBound, survivalFraction: curve[offset]!.survivalFraction, marginAboveBar: 0 },
    nonMonotoneOffsets: [],
    curve,
  })
  const outcome = { kind: 'dates', tier: 'final', windowTopYears: DATE_OFFSET_WINDOW_TOP, seed: SEED, lifestyle: trackOf(curveOf(0.8)), floor: trackOf(curveOf(0.9)), band: { offsetYears: offset, track: 'lifestyle' } } as unknown as DateSearchOutcome
  return { kind: 'date', tier: 'final', draft, outcome, inputKey } as ModelAnswer
}
const spine = (draft: ScenarioDraft, inputKey = 's1'): ModelAnswer => ({ kind: 'headline', tier: 'final', draft, inputKey, result: { headline: HEADLINE, seed: SEED } }) as unknown as ModelAnswer

function runOf(run: StressRun): Extract<StressRun, { kind: 'run' }> {
  if (run.kind !== 'run') throw new Error(`[test setup] not a run: ${JSON.stringify(run)}`)
  return run
}
const planParams = (answer: ModelAnswer): SimulationParams => {
  if (answer.kind !== 'date' && answer.kind !== 'headline') throw new Error('[test setup]')
  const base = buildTableBase(answer.draft, answer.kind === 'date' ? answer.outcome : undefined, 'entered')
  if (base.kind !== 'run') throw new Error('[test setup] no table base')
  return base.params
}
function frozen<T>(v: T): T {
  if (v !== null && typeof v === 'object') {
    for (const k of Object.keys(v)) frozen((v as Record<string, unknown>)[k])
    Object.freeze(v)
  }
  return v
}

const SS: StressChoice = { id: 'social-security', size: 20 }
const OOP: StressChoice = { id: 'out-of-pocket', size: 50 }
const LR: StressChoice = { id: 'lower-returns', size: 1 }
const DN: StressChoice = { id: 'drop-now', size: 20 }
const DR: StressChoice = { id: 'drop-at-retirement', size: 20 }
const ASKS: readonly StressAsk[] = [
  { kind: 'one', choice: SS },
  { kind: 'one', choice: OOP },
  { kind: 'one', choice: LR },
  { kind: 'one', choice: DN },
  { kind: 'combined', choices: [SS, OOP] },
  { kind: 'combined', choices: [SS, OOP, LR, DN] },
]
/** The working route's asks too: "at retirement", alone and in Combined with "now" (refused on the spine: no stop year). */
const WORKING_ASKS: readonly StressAsk[] = [...ASKS, { kind: 'one', choice: DR }, { kind: 'combined', choices: [SS, LR, DN, DR] }]
/** The plan's facts as the page's hook reads them (the answer's own table base). */
const factsOf = (answer: ModelAnswer) => {
  const facts = stressPlanFacts(answer)
  if (facts === null) throw new Error('[test setup] no facts')
  return facts
}

describe('stressPlan — what each size is a share of, off the answer’s own build', () => {
  /** A date answer whose band drew a fan: year k's entry is the balance sim year k opens with. */
  const withFan = (answer: ModelAnswer, bandOffset: number): ModelAnswer => {
    if (answer.kind !== 'date' || answer.outcome.kind !== 'dates') throw new Error('[test setup]')
    const byYear = Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, k) => ({ yearsFromNow: k, p10: 0, p25: 0, p50: 1_000_000 + 100_000 * k, p75: 0, p90: 0, cohortFraction: 1 }))
    return { ...answer, outcome: { ...answer.outcome, band: { ...answer.outcome.band!, offsetYears: bandOffset, fan: { byYear } } } } as ModelAnswer
  }

  it('a working plan reads its middle-future savings at the stop year the bars run at, and its run’s working-year figure', () => {
    const answer = withFan(dated(DEV_SEEDS.dip, 5), 5)
    const plan = stressPlan(answer)!
    expect(plan.facts.stopOffsetYears).toBe(5)
    // The fan's entry five years from now: the balance the stop year opens with, the one a drop that year falls on.
    expect(plan.bases.stopYearSavings).toBe(1_500_000)
    expect(plan.bases.savings).toBe(planParams(answer).initialPortfolio)
    // `dip` carries a confirmed working-year figure, and its run reads it.
    expect(plan.bases.raisesWorkingYear).toBe(true)
  })

  it('no middle future where the band drew no fan or the plan has no stop year after its first; the read follows the band’s own stop year', () => {
    // A band with no fan (a hand-built answer): absent, never a throw.
    expect(stressPlan(dated(DEV_SEEDS.dip, 5))!.bases.stopYearSavings).toBeUndefined()
    // The bars run at the band's own stop year (`buildTableBase`), so the savings read is always that year's entry.
    const atFour = stressPlan(withFan(dated(DEV_SEEDS.dip, 5), 4))!
    expect([atFour.facts.stopOffsetYears, atFour.bases.stopYearSavings]).toEqual([4, 1_400_000])
    // A stop in the plan's first year: that year's balance is today's, Market drop now's own figure.
    expect(stressPlan(withFan(dated(DEV_SEEDS.dip, 0), 0))!.bases.stopYearSavings).toBeUndefined()
    // The spine has no stop year, and its run carries no working-year figure.
    const retired = stressPlan(spine(DEV_SEEDS.health))!
    expect(retired.bases.stopYearSavings).toBeUndefined()
    expect(retired.bases.raisesWorkingYear).toBe(false)
  })
})

describe('stressRunFor — every stress on the plan’s own futures', () => {
  for (const [route, answer] of [['working (datesplit)', dated(DEV_SEEDS.datesplit, 5)], ['retired (health)', spine(DEV_SEEDS.health)]] as const) {
    it(`${route}: the seed, paths, horizon and people match the plan’s; the plan’s side is the plan’s own reading`, () => {
      const plan = planParams(answer)
      for (const ask of answer.kind === 'date' ? WORKING_ASKS : ASKS) {
        const run = runOf(stressRunFor(answer, SEED, ask))
        expect(run.many.seed).toBe(SEED)
        expect(run.many.params.paths).toBe(plan.paths)
        expect(run.many.params.maxHorizonYears).toBe(plan.maxHorizonYears)
        expect(run.many.params.people.length).toBe(plan.people.length)
        expect(run.plan).toEqual(planReadingFor(answer))
        expect(run.offsetYears).toBe(answer.kind === 'date' ? 5 : undefined)
        expect(run.bundleKey).toBe(stressKey(ask, answer))
      }
    })
  }

  it('where the answer reads the plan’s style, every bar’s run keeps it, at the headline’s own year; so does a what-if’s own; a style not read stays as entered', () => {
    const drop: StressAsk = { kind: 'one', choice: { id: 'drop-at-retirement', size: 20 } }
    const ss: StressAsk = { kind: 'one', choice: SS }
    const retired = STYLED_RETIRED.higher.answer
    const working = STYLED_WORKING.sooner.answer
    if (retired.kind !== 'headline' || working.kind !== 'date') throw new Error('[test setup]')
    const kept = runOf(stressRunFor(retired, 1, ss))
    expect(kept.many.params.spendingRule).toMatchObject({ style: 'guardrails' })
    // 2033 with the style, 2035 without it, on a plan that starts in 2026: the bars, the drop and the offers read 2033.
    const at = runOf(stressRunFor(working, 1, drop))
    expect([at.offsetYears, at.many.params.stockShocks, at.many.params.spendingRule?.style]).toEqual([7, [{ year: 7, drop: 0.2 }], 'guardrails'])
    expect(stressPlan(working)!.facts.stopOffsetYears).toBe(7)
    // A what-if's own bars keep the style its copy holds, in the headline's year: the run Probability's ring makes of it.
    const on = { bundle: [{ kind: 'withdrawal-order', policy: 'taxable-first' }], balancesYear: 2026 } as const
    const ofWhatIf = runOf(stressRunFor(working, 1, { ...drop, on }))
    expect([ofWhatIf.offsetYears, ofWhatIf.many.params.stockShocks, ofWhatIf.many.params.spendingRule?.style]).toEqual([7, [{ year: 7, drop: 0.2 }], 'guardrails'])
    const ring = whatIfRunFor(working, 1, on.bundle, on.balancesYear, true)
    expect(runOf(stressRunFor(working, 1, { kind: 'unstressed', on })).many).toEqual(ring.kind === 'run' && ring.many)
    expect(stressKey({ ...ss, on }, working)).toContain('style:')
    // One that drops the style stays in that year with none; one that chooses another is read with its own, under its own key.
    const dropped: StressedWhatIf = { bundle: [{ kind: 'spending-style', choice: { kind: 'none' } }], balancesYear: 2026 }
    const plain = runOf(stressRunFor(working, 1, { ...ss, on: dropped }))
    expect([plain.offsetYears, 'spendingRule' in plain.many.params]).toEqual([7, false])
    expect(stressKey({ ...ss, on: dropped }, working)).not.toContain('style:')
    // Your plan's year on the essentials: a what-if's bars are read on them too, with no style.
    const essentials = runOf(stressRunFor(STYLED_ENTERED.essentials.answer, 1, { ...ss, on }))
    expect([essentials.track, 'spendingRule' in essentials.many.params]).toEqual(['floor', false])
    // The style not worked out, or only the essentials dated: the run is the plan as entered, at its own year.
    for (const f of [STYLED_ENTERED.failed, STYLED_ENTERED.dateFailed, STYLED_ENTERED.essentials]) {
      const run = runOf(stressRunFor(f.answer, 1, ss))
      expect('spendingRule' in run.many.params, f.name).toBe(false)
      expect(run.bundleKey, f.name).not.toContain('style:')
    }
    // The key names the style and its settings, so a count read with other settings never shows as this one's.
    const moved: ModelAnswer = { ...retired, draft: { ...retired.draft, spendingStyle: { ...retired.draft.spendingStyle!, cutSize: 0.05 } as ScenarioDraft['spendingStyle'] } }
    expect(stressKey(ss, moved)).not.toBe(stressKey(ss, retired))
  })

  it('a plan with no style runs the same request under the same key whether or not the bars ask to keep one, for every stress, both routes', () => {
    for (const answer of [spine(DEV_SEEDS.health), dated(DEV_SEEDS.datesplit, 5)]) {
      for (const id of STRESS_IDS) {
        const choice = (id in STRESS_RANGES ? { id, size: STRESS_RANGES[id as keyof typeof STRESS_RANGES].start } : { id }) as StressChoice
        const run = (keep: boolean) => copyRunFor(answer, SEED, id, (draft, offset, params) => applyStress(draft, choice, planFacts(params, offset)), false, keep)
        // The composed edit is a new function a call; what it makes is compared, on the built params.
        expect(JSON.stringify(run(true)), id).toBe(JSON.stringify(run(false)))
      }
    }
  })

  it('a plan that holds a spending style: the plan’s side is its count WITHOUT the style, as the row under it gives', () => {
    const { answer, expect: typed } = STYLED_RETIRED.higher
    expect([typed.count, typed.without], '[non-vacuity] the two counts part').toEqual(['9 of 10', '7 of 10'])
    expect(readingCount(runOf(stressRunFor(answer, 1, { kind: 'one', choice: SS })).plan)).toEqual({ n: 7, ceiling: false })
  })

  it('the Social Security stress moves only the people’s benefit figures of the compiled run', () => {
    const answer = spine(DEV_SEEDS.health)
    const plan = planParams(answer)
    const params = runOf(stressRunFor(answer, SEED, { kind: 'one', choice: SS })).many.params
    expect({ ...params, people: plan.people }).toEqual(plan)
    expect(params.people.map((p) => p.pia)).toEqual(plan.people.map((p) => Math.round(p.pia * 80) / 100))
  })

  it('the lower-returns stress moves only the market means and what cash earns, each by the same point, on the compiled run, on the plan’s futures (both routes)', () => {
    for (const answer of [spine(DEV_SEEDS.health), dated(DEV_SEEDS.datesplit, 5)]) {
      const plan = planParams(answer)
      const params = runOf(stressRunFor(answer, SEED, { kind: 'one', choice: LR })).many.params
      expect({ ...params, market: plan.market, cash: plan.cash }).toEqual(plan)
      // Cash is one of the returns lowered: its return by the point, its share as it was.
      expect(plan.cash, '[non-vacuity] the plan holds cash').toBeDefined()
      expect({ ...params.cash, realReturn: plan.cash!.realReturn }).toEqual(plan.cash)
      expect(params.cash!.realReturn).toBeCloseTo(plan.cash!.realReturn - 0.01, 12)
      expect(params.market.stock.mean).toBeCloseTo(plan.market.stock.mean - 0.01, 12)
      expect(params.market.bond.mean).toBeCloseTo(plan.market.bond.mean - 0.01, 12)
    }
  })

  it('the market drops land in their own years on the compiled run: "now" at the plan’s first, "at retirement" at the copy’s stop offset', () => {
    for (const k of [1, 4]) {
      const answer = dated(DEV_SEEDS.dip, k)
      const plan = planParams(answer)
      expect(plan.stockWeight).toBeGreaterThan(0)
      const at = runOf(stressRunFor(answer, SEED, { kind: 'one', choice: DR }))
      expect(at.offsetYears).toBe(k)
      expect(at.many.params.stockShocks).toEqual([{ year: k, drop: 0.2 }])
      expect({ ...at.many.params, stockShocks: undefined }).toEqual({ ...plan, stockShocks: undefined })
      expect(runOf(stressRunFor(answer, SEED, { kind: 'one', choice: DN })).many.params.stockShocks).toEqual([{ year: 0, drop: 0.2 }])
      // Combined carries both, each in its own year, and nothing else moves.
      const both = runOf(stressRunFor(answer, SEED, { kind: 'combined', choices: [DR, DN] })).many.params
      expect(both.stockShocks).toEqual([{ year: 0, drop: 0.2 }, { year: k, drop: 0.2 }])
      expect({ ...both, stockShocks: undefined }).toEqual({ ...plan, stockShocks: undefined })
    }
    expect(runOf(stressRunFor(spine(DEV_SEEDS.health), SEED, { kind: 'one', choice: DN })).many.params.stockShocks).toEqual([{ year: 0, drop: 0.2 }])
  })

  it('"at retirement" is refused by name before any request where nobody works or the stop year is the plan’s first', () => {
    expect(stressRunFor(spine(DEV_SEEDS.health), SEED, { kind: 'one', choice: DR })).toMatchObject({ kind: 'refused', refusal: { kind: 'no-work-years' } })
    const now = dated(DEV_SEEDS.dip, 0)
    expect(stressRunFor(now, SEED, { kind: 'one', choice: DR })).toMatchObject({ kind: 'refused', refusal: { kind: 'stops-this-year' } })
    expect(stressOffers(DEV_SEEDS.dip, factsOf(now))['drop-at-retirement']).toEqual({ kind: 'stops-this-year' })
    expect(stressOffers(DEV_SEEDS.dip, factsOf(dated(DEV_SEEDS.dip, 1)))['drop-at-retirement']).toBeNull()
  })

  it('a drop the compiled plan refuses is never chosen, so Combined runs without it (every account in bonds and cash)', () => {
    const bonds: ScenarioDraft = {
      ...DEV_SEEDS.health,
      enteredAccounts: DEV_SEEDS.health.enteredAccounts.map((a) => ({ ...a, manualBlend: { kind: 'exact' as const, stockPct: 0, bondPct: 80, cashPct: 20 } })) as unknown as ScenarioDraft['enteredAccounts'],
    }
    const answer = spine(bonds)
    expect(factsOf(answer).stockWeight).toBe(0)
    const offers = stressOffers(bonds, factsOf(answer))
    expect([offers['drop-now'], offers['drop-at-retirement']]).toEqual([{ kind: 'no-stocks', id: 'drop-now' }, { kind: 'no-stocks', id: 'drop-at-retirement' }])
    const asks = stressAsks(chosenStresses(START_SETTINGS, offers))
    expect([...asks.keys()].some((id) => id === 'drop-now' || id === 'drop-at-retirement')).toBe(false)
    const combined = asks.get('combined')!
    expect(runOf(stressRunFor(answer, SEED, combined)).many.params.stockShocks).toBeUndefined()
    expect(stressRunFor(answer, SEED, { kind: 'one', choice: DN })).toMatchObject({ kind: 'refused', refusal: { kind: 'no-stocks', id: 'drop-now' } })
  })

  it('higher inflation reaches the copy’s build on both routes, alone and in Combined: a pension with no raise shrinks at the market’s inflation plus the shift', () => {
    // The whole-file review: only a hand call to `buildTableBase` pinned the build option, so the runner's hand-off (and the
    // date route's) could drop it with every arm green, and the stress would keep only its market edit and the engine's
    // lines (a no-raise pension, a home sale, same-dollar lines and the HSA catch-up held at the plan's own deflators).
    const HI: StressChoice = { id: 'higher-inflation', size: 1 }
    const i = productionMarket.value.inflation.mean
    const t = 10
    for (const [seed, answerOf] of [
      ['health', (d: ScenarioDraft) => spine(d)],
      ['datesplit', (d: ScenarioDraft) => dated(d, 5)],
    ] as const) {
      const base = DEV_SEEDS[seed]
      const draft: ScenarioDraft = {
        ...base,
        incomeStreams: [{ ownerIndex: 0, type: 'pension', annualRealToday: 20_000, startAge: base.people[0].currentAge!, colaMode: 'nominal-flat', survivorPct: 0 }],
      }
      const answer = answerOf(draft)
      const gross = (p: SimulationParams) => p.overlay!.income!.incomeByPerson[0]!.grossFull![t]!
      expect(gross(planParams(answer)), `${seed}: the plan's own pension at the market's inflation`).toBeCloseTo(20_000 / Math.pow(1 + i, t), 6)
      for (const ask of [{ kind: 'one', choice: HI }, { kind: 'combined', choices: [LR, HI] }] as const) {
        const params = runOf(stressRunFor(answer, SEED, ask)).many.params
        expect(params.inflationShift, `${seed} ${ask.kind}: the run's shift`).toBe(0.01)
        expect(gross(params), `${seed} ${ask.kind}: the copy's pension at the market's inflation plus the shift`).toBeCloseTo(20_000 / Math.pow(1 + i + 0.01, t), 6)
      }
    }
  })

  it('a same-input settle re-keys every bar whose build reads beyond the answer key (higher inflation, alone or in Combined), and only those', () => {
    // The whole-file review: a pension that rises with prices and one with a fixed raise equal to the market's inflation
    // build the same plan inputs ((1 + r)/(1 + i) = 1), so the store settles the second draft under the first's answer
    // key; only the stress copy, rebuilt at the shifted price frame, tells them apart. The bars must ask again.
    const i = productionMarket.value.inflation.mean
    const age = DEV_SEEDS.health.people[0].currentAge!
    const real: ScenarioDraft = { ...DEV_SEEDS.health, incomeStreams: [{ ownerIndex: 0, type: 'pension', annualRealToday: 30_000, startAge: age, colaMode: 'real-flat', survivorPct: 0 }] }
    const fixed: ScenarioDraft = { ...real, incomeStreams: [{ ...real.incomeStreams[0]!, colaMode: 'fixed-pct', colaPct: i }] }
    const [a, b] = [spine(real, 's1'), spine(fixed, 's1')]
    expect(planParams(a), 'the two drafts build the same plan inputs').toEqual(planParams(b))
    const HI: StressChoice = { id: 'higher-inflation', size: 1 }
    for (const ask of [{ kind: 'one', choice: HI }, { kind: 'combined', choices: [SS, HI] }] as const) {
      expect(stressKey(ask, a), `${ask.kind}: the key moves with the draft`).not.toBe(stressKey(ask, b))
      expect(runOf(stressRunFor(b, SEED, ask)).bundleKey).toBe(stressKey(ask, b))
      // ...because the copies really differ under the shift.
      expect(runOf(stressRunFor(a, SEED, ask)).many.params.overlay!.income).not.toEqual(runOf(stressRunFor(b, SEED, ask)).many.params.overlay!.income)
    }
    for (const ask of [{ kind: 'one', choice: SS }, { kind: 'one', choice: LR }, { kind: 'combined', choices: [SS, LR] }] as const) expect(stressKey(ask, a), `${ask.kind}: no draft in the key`).toBe(stressKey(ask, b))
  })

  it('health premiums’ key carries the draft: one working total with different premiums inside is one plan and two copies', () => {
    const cost = (premiumsReal: number) => ({ kind: 'entered', amountReal: 95_000, entryPeriod: 'year', premiumsReal, stateTaxReading: DEV_SEEDS.dip.workingYearCost!.stateTaxReading }) as const
    const [a, b] = [9_000, 20_000].map((p) => dated({ ...DEV_SEEDS.dip, workingYearCost: cost(p) }, 5)) as [ReturnType<typeof dated>, ReturnType<typeof dated>]
    expect(planParams(a), 'the two drafts build the same plan inputs').toEqual(planParams(b))
    const ask = { kind: 'one', choice: { id: 'health-premiums', size: 50 } } as const
    const w = (x: typeof a) => runOf(stressRunFor(x, SEED, ask)).many.params.overlay!.accumulation!.workingYearCostReal
    expect([w(a), w(b)]).toEqual([99_500, 105_000])
    expect(stressKey(ask, a)).not.toBe(stressKey(ask, b))
  })

  it('premiums the later job still pays between two stops rise too, where Retirement expenses start at the first stop', () => {
    const cost = { kind: 'entered', amountReal: 95_000, entryPeriod: 'year', premiumsReal: 9_000, stateTaxReading: DEV_SEEDS.dip.workingYearCost!.stateTaxReading } as const
    const two = dated({ ...DEV_SEEDS.dip, workingYearCost: cost, laterStop: { personIndex: 1, years: 4, coversBoth: true, spendingStarts: 'first-stop' } }, 3)
    const run = runOf(stressRunFor(two, SEED, { kind: 'one', choice: { id: 'health-premiums', size: 50 } }))
    const between = (p: SimulationParams) => p.overlay!.accumulation!.retirementSpending?.premiumsReal
    expect([between(planParams(two)), between(run.many.params)]).toEqual([9_000, 13_500])
  })

  it('the hook’s facts are the runner’s: the same table base, no facts where the answer builds no run', () => {
    const answer = dated(DEV_SEEDS.dip, 3)
    expect(factsOf(answer)).toEqual({ stockWeight: planParams(answer).stockWeight, stopOffsetYears: 3 })
    expect(factsOf(spine(DEV_SEEDS.health))).toEqual({ stockWeight: planParams(spine(DEV_SEEDS.health)).stockWeight, stopOffsetYears: undefined })
    // The drop stays at the first stop; the last one rides beside it, for the years someone still works after that.
    const two = dated({ ...DEV_SEEDS.dip, laterStop: { personIndex: 1, years: 4, coversBoth: true } }, 3)
    expect(factsOf(two)).toMatchObject({ stopOffsetYears: 3, lastStopOffsetYears: 7 })
    // A date answer with no date search behind it builds no run: no facts, so the page shows its waiting words.
    const noDates = { ...answer, outcome: { kind: 'no-dates' } } as unknown as ModelAnswer
    expect(stressPlanFacts(noDates)).toBeNull()
  })

  it('Combined compiles every chosen stress at once: the draft stresses in the copy, the params edit on its built params', () => {
    const answer = dated(DEV_SEEDS.datesplit, 5)
    if (answer.kind !== 'date') throw new Error('[test setup]')
    const both = applyStresses(answer.draft, [SS, OOP], factsOf(answer))
    if (!both.ok) throw new Error('[test setup]')
    const base = buildTableBase(both.draft, answer.outcome, 'entered')
    if (base.kind !== 'run') throw new Error('[test setup]')
    expect(runOf(stressRunFor(answer, SEED, { kind: 'combined', choices: [SS, OOP] })).many.params).toEqual(base.params)
    // One request carries all three: the draft stresses' compiled params with only the market means and what cash earns lowered.
    const all = runOf(stressRunFor(answer, SEED, { kind: 'combined', choices: [SS, OOP, LR] })).many.params
    expect({ ...all, market: base.params.market, cash: base.params.cash }).toEqual(base.params)
    expect(base.params.cash, '[non-vacuity] the plan holds cash').toBeDefined()
    expect({ ...all.cash, realReturn: base.params.cash!.realReturn }).toEqual(base.params.cash)
    expect(all.cash!.realReturn).toBeCloseTo(base.params.cash!.realReturn - 0.01, 12)
    expect(all.market.stock.mean).toBeCloseTo(base.params.market.stock.mean - 0.01, 12)
    expect(all.market.bond.mean).toBeCloseTo(base.params.market.bond.mean - 0.01, 12)
  })

  it('never writes the plan’s draft (a frozen draft runs), and refuses by name before any request', () => {
    const draft = frozen(structuredClone(DEV_SEEDS.retired))
    const before = canonicalIdentityToken(draft)
    expect(stressRunFor(spine(draft), SEED, { kind: 'one', choice: SS }).kind).toBe('run')
    expect(stressRunFor(spine(draft), SEED, { kind: 'one', choice: OOP }), 'the seed answers $0').toMatchObject({ kind: 'refused', refusal: { kind: 'out-of-pocket-zero' } })
    expect(stressRunFor(spine(draft), undefined, { kind: 'one', choice: SS })).toMatchObject({ kind: 'refused', refusal: { kind: 'no-seed' } })
    expect(canonicalIdentityToken(draft)).toBe(before)
  })
})

// ── The slot and the hook ────────────────────────────────────────────────────────────────────────────────────────────

const flush = () => new Promise<void>((r) => setTimeout(r, 0))
function resultFor(req: EngineRunRequest): SimulationResult {
  // The reading names its request: the survival is the run's first benefit figure scaled down, so two sizes read apart.
  return { headline: { ...HEADLINE, xOfTen: { value: Math.round(req.params.people[0]!.pia / 4_000) } }, seed: req.seed, distribution: { survivalFraction: 0.5, ledgerRows: [] } } as unknown as SimulationResult
}
function controlledLane() {
  const calls: { req: EngineRunRequest; resolve: (o: LaneOutcome<SimulationResult>) => void }[] = []
  const group = createLaneGroup({ runsInWorker: () => true })
  const lane = group.lane((req: EngineRunRequest) => new Promise<LaneOutcome<SimulationResult>>((resolve) => calls.push({ req, resolve })))
  const settleAll = async () => {
    for (const c of calls.splice(0)) c.resolve({ ok: true, value: resultFor(c.req) })
    await flush()
  }
  return { lane, calls, settleAll }
}

describe('createStressSlot — its count alone, on the one-key rule', () => {
  it('asks the many-futures run only, and a size changed while the first run is in flight never renders the first', async () => {
    const { lane, calls, settleAll } = controlledLane()
    const slot = createStressSlot({ many: lane })
    const answer = spine(DEV_SEEDS.health)
    slot.ask(answer, SEED, { kind: 'one', choice: { id: 'social-security', size: 20 } })
    expect(calls).toHaveLength(1)
    slot.ask(answer, SEED, { kind: 'one', choice: { id: 'social-security', size: 40 } })
    // The lane holds the newer request until the one in flight returns (superseded), then sends it.
    await settleAll()
    await settleAll()
    const snap = slot.getSnapshot()
    expect(snap.run.bundleKey).toBe(stressKey({ kind: 'one', choice: { id: 'social-security', size: 40 } }, answer))
    const view = whatIfSlotView(snap)
    if (view.kind !== 'shown' || view.many.kind !== 'ready' || view.many.value.whatIf.kind !== 'headline') throw new Error(`[test] ${JSON.stringify(view)}`)
    // The 40% run's own reading (the 20% run's, superseded, never lands).
    expect(view.many.value.whatIf.headline.xOfTen.value).toBe(Math.round((DEV_SEEDS.health.people[0]!.pia! * 0.6) / 4_000))
    expect(snap.steady).toBeUndefined()
  })
})

describe('the bars’ asks', () => {
  /** Every stress off but `keep` (the table's ids, so a new stress joins with no edit here). */
  const only = (...keep: StressId[]) => ({ ...START_SETTINGS, on: Object.fromEntries(STRESS_IDS.map((id) => [id, keep.includes(id)])) as Record<StressId, boolean> })

  it('one bar per chosen stress in the page’s order, and Combined only where two or more are chosen (with one, Combined IS that bar)', () => {
    for (const seed of [DEV_SEEDS.health, DEV_SEEDS.retired, DEV_SEEDS.datesplit]) {
      const offers = stressOffers(seed, factsOf(seed === DEV_SEEDS.datesplit ? dated(seed, 5) : spine(seed)))
      const offered = STRESS_IDS.filter((id) => offers[id] === null)
      expect([...stressAsks(chosenStresses(START_SETTINGS, offers)).keys()]).toEqual([...offered, ...(offered.length >= 2 ? ['combined'] : [])])
    }
    const health = stressOffers(DEV_SEEDS.health, factsOf(spine(DEV_SEEDS.health)))
    expect(STRESS_IDS.filter((id) => health[id] === null).length).toBeGreaterThanOrEqual(2)
    expect([...stressAsks(chosenStresses(only('social-security'), health)).keys()]).toEqual(['social-security'])
    expect([...stressAsks(chosenStresses(only('social-security', 'out-of-pocket'), health)).keys()]).toEqual(['social-security', 'out-of-pocket', 'combined'])
    // A stress the plan refuses is never chosen, so Combined never carries it (health: already on current law).
    expect(health['subsidy-rules']).toEqual({ kind: 'already-current-law' })
    expect(chosenStresses(only('social-security', 'subsidy-rules'), health)).toEqual([{ id: 'social-security', size: STRESS_RANGES['social-security'].start }])
  })
})

describe('useStress — asks only while the page shows, only when something moved, and always on Refresh', () => {
  afterEach(cleanup)
  const snapshot = { answer: spine(DEV_SEEDS.health), draft: { ...DEV_SEEDS.health, seed: SEED } } as unknown as MemoryModelSnapshot

  function setup() {
    // A lane for every bar the table holds (a bar left without one would get a real engine lane: insight 207).
    const lanes = new Map<StressBarId, ReturnType<typeof controlledLane>>(STRESS_BAR_IDS.map((id) => [id, controlledLane()]))
    const slotLanes = Object.fromEntries([...lanes].map(([id, l]) => [id, { many: l.lane } satisfies CopySlotLanes]))
    const sent = () => [...lanes.values()].reduce((n, l) => n + l.calls.length, 0)
    const settle = async () => {
      for (const l of lanes.values()) await l.settleAll()
    }
    return { slotLanes, sent, settle, lanes }
  }

  // One ask per bar the plan draws at the start: each offered stress, and Combined (health: the subsidy rules refused).
  const barsAsked = stressAsks(chosenStresses(START_SETTINGS, stressOffers(DEV_SEEDS.health, factsOf(spine(DEV_SEEDS.health))))).size

  it('the page not showing asks nothing; shown, one ask per bar; a re-render asks nothing more; Refresh with nothing changed asks again', async () => {
    const { slotLanes, sent, settle } = setup()
    const { result, rerender } = renderHook((p: { active: boolean }) => useStress({ snapshot, active: p.active, lanes: slotLanes }), { initialProps: { active: false } })
    expect(barsAsked).toBeGreaterThanOrEqual(3)
    expect(sent()).toBe(0)
    rerender({ active: true })
    expect(sent()).toBe(barsAsked)
    rerender({ active: true })
    expect(sent()).toBe(barsAsked)
    await act(settle)
    expect(result.current.bars.get('social-security')?.kind).toBe('ready')
    // The page left and come back to with nothing moved keeps its bars, asking nothing.
    rerender({ active: false })
    rerender({ active: true })
    expect(sent()).toBe(0)
    // Refresh with the sizes where they were still asks every bar (insight 159).
    act(() => result.current.refresh())
    expect(sent()).toBe(barsAsked)
    // The same key's count stands meanwhile: the same inputs on the same futures read the same count.
    expect(result.current.bars.get('social-security')?.kind).toBe('ready')
  })

  it('a slider moves the pending settings only: nothing runs until Refresh', async () => {
    const { slotLanes, sent, settle, lanes } = setup()
    const { result } = renderHook(() => useStress({ snapshot, active: true, lanes: slotLanes }))
    await act(settle)
    act(() => result.current.setPending({ ...result.current.pending, size: { ...result.current.pending.size, 'social-security': 40 } }))
    expect(sent()).toBe(0)
    expect(result.current.committed.size['social-security']).toBe(20)
    act(() => result.current.refresh())
    expect(result.current.committed.size['social-security']).toBe(40)
    expect(sent()).toBe(barsAsked)
    // While the new size runs, its bar (and Combined) keeps its last landed count; the unchanged bar reads at once.
    // The held count is told with the size it ran at, never the new one (the whole-file review leftovers' (c)).
    expect(result.current.bars.get('social-security')).toMatchObject({ kind: 'loading', held: { kind: 'headline' }, heldSize: 20 })
    expect(result.current.bars.get('combined')).toMatchObject({ kind: 'loading', held: { kind: 'headline' } })
    expect(result.current.bars.get('out-of-pocket')?.kind).toBe('ready')
    // Social Security lands at 40% while Combined's run is still out: Combined's count was the 20% run's, so it leaves.
    await act(() => lanes.get('social-security')!.settleAll())
    expect(result.current.bars.get('social-security')?.kind).toBe('ready')
    expect(result.current.bars.get('combined')).toEqual({ kind: 'loading' })
    await act(settle)
    expect(result.current.bars.get('combined')?.kind).toBe('ready')
    // Stresses turned off in Edit: Combined holds no count from the larger set, and none from the smaller on the way back.
    const on = Object.fromEntries(STRESS_IDS.map((id) => [id, id === 'social-security' || id === 'out-of-pocket'])) as Record<StressId, boolean>
    act(() => result.current.setPending({ ...result.current.pending, on }))
    act(() => result.current.refresh())
    expect(result.current.bars.get('combined')).toEqual({ kind: 'loading' })
    expect(result.current.bars.get('social-security')?.kind).toBe('ready')
    await act(settle)
    expect(result.current.bars.get('combined')?.kind).toBe('ready')
    act(() => result.current.reset())
    act(() => result.current.refresh())
    expect(result.current.bars.get('combined')).toEqual({ kind: 'loading' })
    expect(result.current.bars.get('social-security')).toMatchObject({ kind: 'loading', held: { kind: 'headline' }, heldSize: 40 })
  })

  it('back on the page after the answer moved, no frame shows the older answer’s refusal: the bar waits for its own ask', () => {
    // (d) of the register's *Stress Test's whole-file review leftovers…*. A live draft with no seed is the runner's own
    // refusal (never reached on a committed final answer: the test's way to a refused bar).
    const { slotLanes } = setup()
    const refused = { answer: spine(DEV_SEEDS.health, 's1'), draft: { ...DEV_SEEDS.health, seed: undefined } } as unknown as MemoryModelSnapshot
    const moved = { answer: spine(DEV_SEEDS.health, 's2'), draft: { ...DEV_SEEDS.health, seed: SEED } } as unknown as MemoryModelSnapshot
    /** The Social Security bar on every render, the first frame back among them. */
    const seen: (string | undefined)[] = []
    const { rerender } = renderHook(
      (p: { snapshot: MemoryModelSnapshot; active: boolean }) => {
        const s = useStress({ snapshot: p.snapshot, active: p.active, lanes: slotLanes })
        seen.push(s.bars.get('social-security')?.kind)
        return s
      },
      { initialProps: { snapshot: refused, active: true } },
    )
    expect(seen.at(-1)).toBe('refused')
    // The page is left, the answer moves, and the page is shown again: the slot still holds the older answer's state
    // until the effect asks, after the first render.
    rerender({ snapshot: moved, active: false })
    seen.length = 0
    rerender({ snapshot: moved, active: true })
    expect(seen.length).toBeGreaterThan(0)
    expect(seen).not.toContain('refused')
    expect(seen.at(-1)).toBe('loading')
  })
})

describe('stressing a what-if — the bundle first, then the stress, on one copy', () => {
  afterEach(cleanup)
  const on = (bundle: StressedWhatIf['bundle']): StressedWhatIf => ({ bundle, balancesYear: DEV_SEEDS.health.startCalendarYear })
  const spendLess = on([{ kind: 'spending', op: 'total', annualSpendingReal: 41_000 }])

  it('the what-if with no stress is its own what-if run, and each stress moves only what it names on top of it', () => {
    const answer = spine(DEV_SEEDS.health)
    const own = whatIfRunFor(answer, SEED, spendLess.bundle, spendLess.balancesYear, true)
    if (own.kind !== 'run') throw new Error('[test setup] the what-if builds a run')
    const plain = runOf(stressRunFor(answer, SEED, { kind: 'unstressed', on: spendLess }))
    expect(plain.many).toEqual(own.many)
    expect(plain.many.params, '[non-vacuity] the what-if moves the plan').not.toEqual(planParams(answer))
    const cut = runOf(stressRunFor(answer, SEED, { kind: 'one', choice: SS, on: spendLess }))
    // The same run as your plan's would be if the what-if were your plan: its draft with the statement figures 20% lower.
    const applied = applyBundle(DEV_SEEDS.health, spendLess.bundle, spendLess.balancesYear)
    if (!applied.ok) throw new Error('[test setup]')
    const lower = { ...applied.draft, people: applied.draft.people.map((p) => ({ ...p, ...(p.pia !== undefined ? { pia: p.pia * 0.8 } : {}) })) as unknown as ScenarioDraft['people'] }
    expect(cut.many.params).toEqual(planParams(spine(lower)))
    expect(cut.many.params, '[non-vacuity] the stress moves the what-if').not.toEqual(own.many.params)
    const drop = runOf(stressRunFor(answer, SEED, { kind: 'one', choice: DN, on: spendLess }))
    expect({ ...drop.many.params, stockShocks: undefined }).toEqual({ ...own.many.params, stockShocks: undefined })
  })

  it('a what-if that sets its stop year: every bar stops there, and "at retirement" falls in that year, not your plan’s', () => {
    const answer = dated(DEV_SEEDS.datesplit, 5)
    const later: StressedWhatIf = { bundle: [{ kind: 'stop-year', calendarYear: DEV_SEEDS.datesplit.startCalendarYear + 7 }], balancesYear: DEV_SEEDS.datesplit.startCalendarYear }
    const drop = runOf(stressRunFor(answer, SEED, { kind: 'one', choice: DR, on: later }))
    expect(drop.offsetYears).toBe(7)
    expect(drop.many.params.stockShocks).toEqual([expect.objectContaining({ year: 7 })])
    expect(runOf(stressRunFor(answer, SEED, { kind: 'combined', choices: [SS, DN, DR], on: later })).many.params.stockShocks?.map((s) => s.year)).toEqual([0, 7])
    const subject = stressSubject(answer, later)
    expect(subject.kind === 'run' && subject.facts.stopOffsetYears).toBe(7)
    // The answer's middle future stops in your plan's year, so the what-if's line never borrows it.
    expect(subject.kind === 'run' && subject.bases.stopYearSavings).toBeUndefined()
  })

  it('the offers are the what-if’s own: a mix with no stocks has no drop to run, though your plan holds stocks', () => {
    const answer = spine(DEV_SEEDS.health)
    const noStocks = stressSubject(answer, on([{ kind: 'mix', stockPct: 0, bondPct: 80, cashPct: 20 }]))
    if (noStocks.kind !== 'run') throw new Error('[test setup]')
    expect(stressOffers(noStocks.draft, noStocks.facts)['drop-now']).toEqual({ kind: 'no-stocks', id: 'drop-now' })
    expect(stressOffers(DEV_SEEDS.health, factsOf(answer))['drop-now']).toBeNull()
  })

  it('a what-if your plan refuses is refused by its own name before any request; the key is never your plan’s bar’s', () => {
    const answer = spine(DEV_SEEDS.health)
    const gone = on([{ kind: 'deposits', accountId: 'account-no-longer-held', annualContribution: 6_000 }])
    expect(stressSubject(answer, gone)).toMatchObject({ kind: 'refused', refusal: { kind: 'account-gone' } })
    expect(stressRunFor(answer, SEED, { kind: 'one', choice: SS, on: gone })).toMatchObject({ kind: 'refused', refusal: { kind: 'account-gone' } })
    expect(stressKey({ kind: 'one', choice: SS, on: spendLess }, answer)).not.toBe(stressKey({ kind: 'one', choice: SS }, answer))
  })

  it('the hook: picking a what-if asks its own run and every bar, holds none of your plan’s counts, and your plan’s bars return', async () => {
    const snapshot = { answer: spine(DEV_SEEDS.health), draft: { ...DEV_SEEDS.health, seed: SEED } } as unknown as MemoryModelSnapshot
    const lanes = new Map<StressSlotId, ReturnType<typeof controlledLane>>((['unstressed', ...STRESS_BAR_IDS] as const).map((id) => [id, controlledLane()]))
    const slotLanes = Object.fromEntries([...lanes].map(([id, l]) => [id, { many: l.lane } satisfies CopySlotLanes]))
    const settle = async () => {
      for (const l of lanes.values()) await l.settleAll()
    }
    const { result, rerender } = renderHook((p: { on?: StressedWhatIf }) => useStress({ snapshot, active: true, lanes: slotLanes, ...p }), { initialProps: {} as { on?: StressedWhatIf } })
    await act(settle)
    expect(result.current.unstressed).toBeNull()
    expect(result.current.bars.get('social-security')?.kind).toBe('ready')
    rerender({ on: spendLess })
    expect(result.current.unstressed).toEqual({ kind: 'loading' })
    expect(result.current.bars.get('social-security')).toEqual({ kind: 'loading' })
    expect([...result.current.bars.keys()]).not.toContain('unstressed')
    expect(lanes.get('unstressed')!.calls.length).toBe(1)
    await act(settle)
    expect(result.current.unstressed?.kind).toBe('ready')
    expect(result.current.bars.get('combined')?.kind).toBe('ready')
    rerender({})
    expect(result.current.unstressed).toBeNull()
    expect(result.current.bars.get('social-security')).toEqual({ kind: 'loading' })
    await act(settle)
    expect(result.current.bars.get('social-security')?.kind).toBe('ready')
  })
})

describe('useCareOdds — Health Care’s one run beside the plan (long-term care’s extras, A)', () => {
  afterEach(cleanup)
  const care = { ...DEV_SEEDS.health, longTermCareByPerson: [{ kind: 'nursing-home', yearlyCost: 60_000, years: 2 }, { kind: 'none' }], careHomeChanges: { stopsLiving: true } } as const
  const snap = (draft: ScenarioDraft) => ({ answer: spine(draft), draft: { ...draft, seed: SEED } }) as unknown as MemoryModelSnapshot

  it('asks once, while the page shows, for the same plan with no care cost and no box', async () => {
    const lane = controlledLane()
    const snapshot = snap(care)
    const { result, rerender } = renderHook((p: { active: boolean }) => useCareOdds({ snapshot, active: p.active, lanes: { many: lane.lane } }), { initialProps: { active: false } })
    expect(lane.calls.length).toBe(0)
    rerender({ active: true })
    rerender({ active: true })
    expect(lane.calls.length).toBe(1)
    // The copy is the plan nobody gave a care cost, param for param.
    const plain = buildTableBase(DEV_SEEDS.health, undefined, 'entered')
    if (plain.kind !== 'run') throw new Error(plain.kind)
    expect(JSON.parse(JSON.stringify(lane.calls[0]!.req.params))).toEqual(JSON.parse(JSON.stringify(plain.params)))
    expect(result.current?.kind).toBe('loading')
    await act(() => lane.settleAll())
    expect(result.current?.kind).toBe('ready')
  })

  it('a plan with no care cost asks nothing and shows nothing', () => {
    const lane = controlledLane()
    const snapshot = snap(DEV_SEEDS.health)
    const { result } = renderHook(() => useCareOdds({ snapshot, active: true, lanes: { many: lane.lane } }))
    expect(lane.calls.length).toBe(0)
    expect(result.current).toBeNull()
  })
})

describe('a what-if in which a stock falls today, stressed', () => {
  // $200,000 in a brokerage account, $80,000 of it one stock; it falls to zero.
  const held: ScenarioDraft = {
    ...DEV_SEEDS.retired,
    holdFigureReal: 30_000,
    spendingStyle: { ...guardrailsAtDefaults() },
    enteredAccounts: [
      ...DEV_SEEDS.retired.enteredAccounts,
      { id: 'acct-z', ownerIndex: 0, kind: 'brokerage', valueToday: 200_000, basis: 100_000, holdings: [{ kind: 'fund', ticker: 'VTI', valueToday: 120_000, basis: 60_000 }, { kind: 'fund', ticker: 'ZZZQX', valueToday: 80_000, basis: 40_000 }] },
    ],
    tickerClassifications: { ...DEV_SEEDS.retired.tickerClassifications, ZZZQX: { kind: 'simple', choice: 'stocks' } },
  }
  const on: StressedWhatIf = { bundle: [{ kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' }], balancesYear: held.startCalendarYear }

  /** The same accounts beside a paycheck: `dateguardrails`' couple, whose rule starts when work stops. */
  const { answer: sooner } = STYLED_WORKING.sooner
  if (sooner.kind !== 'date') throw new Error('[test setup]')
  const seedOf = (a: typeof sooner): number => (a.outcome as Extract<DateSearchOutcome, { kind: 'dates' }>).seed
  const working: ModelAnswer = { ...sooner, draft: { ...sooner.draft, enteredAccounts: [...sooner.draft.enteredAccounts, held.enteredAccounts.at(-1)!], tickerClassifications: { ...sooner.draft.tickerClassifications, ...held.tickerClassifications } } }

  it.each([['retired', spine(held), SEED], ['working', working, seedOf(sooner)]] as const)('every bar keeps the what-if’s style and the dollars the fall took, beside the stress’s own edit (%s)', (_route, answer, seed) => {
    const draft = (answer as Extract<ModelAnswer, { kind: 'date' }>).draft
    const at: StressedWhatIf = { ...on, balancesYear: draft.startCalendarYear }
    const asks: readonly StressAsk[] = [{ kind: 'unstressed', on: at }, { kind: 'one', choice: DN, on: at }, { kind: 'one', choice: LR, on: at }, { kind: 'combined', choices: [LR, DN], on: at }]
    for (const ask of asks) {
      const { params } = runOf(stressRunFor(answer, seed, ask)).many
      const said = ask.kind === 'one' ? ask.choice.id : ask.kind
      expect(params.spendingRule?.style, said).toBe('guardrails')
      expect(params.spendingRule?.lostTodayReal, said).toBe(80_000)
      const lands = ask.kind === 'combined' || (ask.kind === 'one' && ask.choice.id === 'drop-now')
      expect(params.stockShocks, said).toEqual(lands ? [{ year: 0, drop: 0.2 }] : undefined)
      expect(params.initialPortfolio, said).toBe(planParams(answer).initialPortfolio - 80_000)
    }
  })

  // The same plan with a home sale in its fourth year: $24,000 a year for this home, $14,000 for the next, and a loan the sale pays.
  const Y = held.startCalendarYear
  const selling = ((): ScenarioDraft => {
    const sale = { id: 'sale-1', kind: 'homeSale', name: 'Selling the house', year: Y + 3, amountReal: 400_000, soldForReal: 1_100_000, paidDollars: 250_000, mainHome: true } as const
    return withSaleCosts(
      { ...held, loans: [{ ...DEV_SEEDS.mortgage.loans![0]!, payoffYear: Y + 3 }], oneTimeInflows: [sale] },
      sale,
      { before: 24_000, after: 14_000 },
      { before: 'This home', after: 'The next home' },
    )
  })()
  const FALL = { kind: 'stock-fall', ticker: 'ZZZQX', to: 'zero' } as const
  it.each([
    ['left out', { kind: 'one-time-inflow', itemId: 'sale-1', op: 'leave-out' }, { saleYear: null, dear: 7, paidInYear: null }],
    ['moved two years on', { kind: 'one-time-inflow', itemId: 'sale-1', op: 'move', year: Y + 5 }, { saleYear: Y + 5, dear: 6, paidInYear: 5 }],
  ] as const)('a home sale %s beside the fall: every bar has the sale’s own change, its loan and housing costs in their years, and the dollars lost', (_what, lever, want) => {
    for (const bundle of [[lever, FALL], [FALL, lever]] as const) {
      const at: StressedWhatIf = { bundle, balancesYear: Y }
      for (const ask of [{ kind: 'unstressed', on: at }, { kind: 'one', choice: DN, on: at }] as const satisfies readonly StressAsk[]) {
        const { params } = runOf(stressRunFor(spine(selling), SEED, ask)).many
        expect(params.spendingRule).toMatchObject({ style: 'guardrails', lostTodayReal: 80_000 })
        expect(params.overlay?.oneTimeInflows?.map((i) => i.year) ?? []).toEqual(want.saleYear === null ? [] : [want.saleYear])
        // The dear home is paid for through the year it sells, and for good where it never does.
        expect(params.purchasesReal!.slice(0, 7)).toEqual(Array.from({ length: 7 }, (_, t) => (t < want.dear ? 24_000 : 14_000)))
        // The loan's payments go on until the sale pays it, and nothing is charged after.
        const paying = params.loanPaymentsReal!.slice(0, 7).map((x) => x > 0)
        expect(paying).toEqual(Array.from({ length: 7 }, (_, t) => want.paidInYear === null || t <= want.paidInYear))
      }
      // The bar with no stress is the run Probability's ring makes of the same what-if.
      const ring = whatIfRunFor(spine(selling), SEED, bundle, Y, true)
      expect(runOf(stressRunFor(spine(selling), SEED, { kind: 'unstressed', on: at })).many.params).toEqual(ring.kind === 'run' ? ring.many.params : ring)
    }
  })
})
