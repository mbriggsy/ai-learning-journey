import { stopNotes } from '../../screens/retirement/analysisRuns'
import { stopTimesOf } from '../tableRun'
import { slots } from '../../copy'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  run: vi.fn(),
  runDateSearch: vi.fn(),
  runSolve: vi.fn(),
  runSpendSolve: vi.fn(),
  runTwoArm: vi.fn(),
  setLatestEpoch: vi.fn(),
  setLatestSpendEpoch: vi.fn(),
  reset: vi.fn(),
}))

vi.mock('@store/engineClient', async (importOriginal) => ({
  // The real error classes stay real; only the singleton client is replaced, with a spy on every engine method.
  ...(await importOriginal<typeof import('@store/engineClient')>()),
  engineClient: {
    engine: {
      run: h.run,
      runDateSearch: h.runDateSearch,
      runSolve: h.runSolve,
      runSpendSolve: h.runSpendSolve,
      runTwoArm: h.runTwoArm,
      setLatestEpoch: h.setLatestEpoch,
      setLatestSpendEpoch: h.setLatestSpendEpoch,
    },
    runningInWorker: true,
    reset: h.reset,
  },
}))

import { EngineResetError } from '@store/engineClient'
import { createLaneGroup, type EngineRunRequest, type LaneOutcome } from '@store/runLanes'
import { buildCandidateParams, DATE_OFFSET_WINDOW_TOP, DATE_SEARCH_PATHS, offsetReading } from '@engine/dateSearch'
import {
  buildDateInput,
  buildSpineParams,
  buildTableBase,
  carriedWorkingYearLeftOver,
  workingYearLeftOverLive,
  workingYearLeftOverShownState,
} from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import { floorCeilingAtDefaults, guardrailsAtDefaults } from '@intake/spendingRuleDefaults'
import { homeSaleFormFrom, oneTimeInflowFormFrom } from '@intake/oneTimeInflow'
import { buildOneTime, buildSale, oneTimeContext } from '../../screens/profile/drawers/oneTimeFields'
import { simulate } from '@engine/simulate'
import { writeWorkingYearLeftOver } from '@intake/workingYearLeftOver'
import { writeKeptWorkingYearCost } from '@intake/workingYearQuote'
import { canonicalIdentityToken } from '@shared/model'
import type {
  BudgetLineItem,
  DateOffsetReading,
  DateSearchOutcome,
  Headline,
  SimulationParams,
  SimulationResult,
  SpendingRuleFacts,
  WhatIfLeverKind,
  WhatIfLeverV6,
} from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { STYLED_ENTERED, STYLED_RETIRED, STYLED_WORKING, UNSTYLED } from '../../__tests__/styledAnswers'
import { DEV_SEEDS } from '../../devSeeds'
import { readingCount } from '../../readingCount'
import { answerKey, styleLaneFor, tableRunFor } from '../tableRun'
import { composeYearTable } from '../yearTableChrome'
import { applyState } from '../railChrome'
import {
  copyBasesFor,
  copyRunFor,
  createCopySlot,
  createWhatIfSlot,
  futuresDiffer,
  planBaseBeside,
  planReadingFor,
  ruledOffset,
  whatIfBundleKey,
  whatIfReading,
  whatIfRunFor,
  whatIfSlotView,
  type WhatIfRun,
  type WhatIfSlotLanes,
} from '../whatIfRun'

/** The year the balances are as of, the clock every `applyBundle` host takes (the dev seeds' first year). */
const BALANCES_YEAR = 2026

/**
 * The what-if runner (the workbench plan's U14, KTD10 to KTD13): the request builder compiles a bundle's copy through
 * the plan's own table base at the final tier, pairs it with the plan's own reading off the committed answer (no run),
 * and refuses a breach of the shared futures by name; the slot keeps the one-key rule (insights 094 and 159) and its
 * lanes call only `engine.run`.
 */

const SEED = 0xbada55
const dip = DEV_SEEDS.dip

const curveOf = (start: number): DateOffsetReading[] =>
  Array.from({ length: DATE_OFFSET_WINDOW_TOP + 1 }, (_, y) =>
    offsetReading({ offsetYears: y, survivalFraction: Math.min(1, start + y * 0.01) }, DATE_SEARCH_PATHS.final),
  )

/** A committed final date answer whose band sits at `offset` on `track`; the floor curve reads higher than the
 *  lifestyle curve, so a reading taken off the wrong track is caught. */
function dated(draft: ScenarioDraft, offset: number, track: 'lifestyle' | 'floor' = 'lifestyle', inputKey = 'k1'): ModelAnswer {
  const lifestyle = curveOf(0.8)
  const floor = curveOf(0.9)
  const trackOf = (curve: DateOffsetReading[]) => ({
    kind: 'confirmed-date',
    offsetYears: offset,
    grade: { quantizedLowerBound: curve[offset]!.quantizedLowerBound, survivalFraction: curve[offset]!.survivalFraction, marginAboveBar: 0 },
    nonMonotoneOffsets: [],
    curve,
  })
  const outcome = {
    kind: 'dates',
    tier: 'final',
    windowTopYears: DATE_OFFSET_WINDOW_TOP,
    seed: SEED,
    lifestyle: trackOf(lifestyle),
    floor: trackOf(floor),
    band: { offsetYears: offset, track },
  } as unknown as DateSearchOutcome
  return { kind: 'date', tier: 'final', draft, outcome, inputKey } as ModelAnswer
}

const HEADLINE = { xOfTen: { value: 8 }, outcomeState: 'on-track' } as unknown as Headline
function spine(draft: ScenarioDraft, inputKey = 's1'): ModelAnswer {
  return { kind: 'headline', tier: 'final', draft, inputKey, result: { headline: HEADLINE, seed: SEED } } as unknown as ModelAnswer
}

function runOf(run: WhatIfRun): Extract<WhatIfRun, { kind: 'run' }> {
  if (run.kind !== 'run') throw new Error(`[test setup] not a run: ${JSON.stringify(run)}`)
  return run
}

/** Every leaf path where two values differ (objects and arrays of objects recursed; number arrays are leaves). */
function diffPaths(a: unknown, b: unknown, path = ''): string[] {
  if (canonicalIdentityToken(a) === canonicalIdentityToken(b)) return []
  const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object'
  if (isObj(a) && isObj(b)) {
    if (Array.isArray(a) !== Array.isArray(b)) return [path]
    if (Array.isArray(a) && Array.isArray(b) && (a.length !== b.length || a.some((x) => !isObj(x)))) return [path]
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...keys].flatMap((k) => diffPaths(a[k], b[k], path === '' ? k : `${path}.${k}`))
  }
  return [path]
}

const planParams = (answer: ModelAnswer): SimulationParams => {
  if (answer.kind !== 'date' && answer.kind !== 'headline') throw new Error('[test setup]')
  const base = buildTableBase(answer.draft, answer.kind === 'date' ? answer.outcome : undefined, 'entered')
  if (base.kind !== 'run') throw new Error('[test setup] the plan builds no table base')
  return base.params
}

describe('whatIfRunFor — the empty bundle is the plan itself', () => {
  it('a working household: the plan’s own candidate at the final tier, the plan’s own rows, the plan’s reading off its curve', () => {
    const answer = dated(dip, 5)
    const run = runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false))
    expect(run.many.params).toEqual(planParams(answer))
    expect(run.many.params.paths).toBe(DATE_SEARCH_PATHS.final)
    expect(run.many.seed).toBe(SEED)
    expect(run.offsetYears).toBe(5)
    const table = tableRunFor(answer)
    if (table.kind !== 'run') throw new Error('[test setup] no table run')
    expect(run.views).toEqual(table.views)
    expect(run.meta).toEqual(table.meta)
    // The stop year is the answer's own, said so (Cash Flows credits it to the answer's date, never to a lever).
    expect(run.meta.stopFrom).toBe('answer')
    expect(run.plan).toEqual({ kind: 'offset', reading: answer.kind === 'date' && answer.outcome.kind === 'dates' ? answer.outcome.lifestyle.curve[5] : null, track: 'full' })
  })

  it('an all-retired household: the spine run on its copy, the plan’s side the store’s own headline', () => {
    const answer = spine(DEV_SEEDS.retired)
    const run = runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false))
    expect(run.many.params).toEqual(buildSpineParams(DEV_SEEDS.retired))
    expect(run.offsetYears).toBeUndefined()
    expect(run.plan).toEqual({ kind: 'headline', headline: HEADLINE })
  })
})

describe('whatIfRunFor — each lever kind moves only its own fields of the compiled run (the dip seed)', () => {
  const answer = dated(dip, 5)
  const plan = planParams(answer)
  const moved = (bundle: readonly WhatIfLeverV6[]) => diffPaths(plan, runOf(whatIfRunFor(answer, SEED, bundle, BALANCES_YEAR, false)).many.params).sort()

  it('the stop year: exactly the plan’s own candidate at the lever’s offset (buildCandidateParams’ fields, every working member)', () => {
    const run = runOf(whatIfRunFor(answer, SEED, [{ kind: 'stop-year', calendarYear: dip.startCalendarYear + 3 }], BALANCES_YEAR, false))
    expect(run.many.params).toEqual(buildCandidateParams(buildDateInput(dip)!, 3, DATE_SEARCH_PATHS.final))
    expect(run.offsetYears).toBe(3)
    expect(run.meta.stopYear).toBe(dip.startCalendarYear + 3)
    // ...and the year is the lever's, said so (Cash Flows never credits it to the answer's date: the review's c7).
    expect(run.meta.stopFrom).toBe('lever')
    expect(run.many.params.people.map((p) => p.retirementAge)).toEqual(dip.people.map((p) => p.currentAge! + 3))
  })

  it('a stop year equal to the plan’s base offset returns the bytes of the plan’s own candidate', () => {
    const run = runOf(whatIfRunFor(answer, SEED, [{ kind: 'stop-year', calendarYear: dip.startCalendarYear + 5 }], BALANCES_YEAR, false))
    expect(run.many.params).toEqual(plan)
  })

  it('the window: 0 and the top run; −1 and the top plus 1 are refused by name before any run', () => {
    const at = (offset: number) => whatIfRunFor(answer, SEED, [{ kind: 'stop-year', calendarYear: dip.startCalendarYear + offset }], BALANCES_YEAR, false)
    expect(runOf(at(0)).offsetYears).toBe(0)
    expect(runOf(at(DATE_OFFSET_WINDOW_TOP)).offsetYears).toBe(DATE_OFFSET_WINDOW_TOP)
    expect(at(-1)).toMatchObject({ kind: 'refused', refusal: { kind: 'stop-year-outside-window', offsetYears: -1 } })
    expect(at(DATE_OFFSET_WINDOW_TOP + 1)).toMatchObject({
      kind: 'refused',
      refusal: { kind: 'stop-year-outside-window', offsetYears: DATE_OFFSET_WINDOW_TOP + 1 },
    })
  })

  it('a spending line moves the compiled budget and the spending total only', () => {
    const food = dip.budget!.find((l) => l.id === 'line-food')!
    expect(moved([{ kind: 'spending', op: 'replace', line: { ...food, id: 'line-food', annualAmountReal: 10_000 } }])).toEqual([
      'annualSpendingReal',
      'budget.scalableEssentials',
    ])
  })

  it('deposits move only the accumulation’s contribution streams, and the employer HSA by person', () => {
    expect(moved([{ kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 5_000 }])).toEqual([
      'overlay.accumulation.contributionsByPerson.0.pretax',
    ])
    // An HSA with the employer's dollar overridden: that owner's HSA stream and the employer HSA by person.
    const wide = dated(DEV_SEEDS.tablewidest, 6)
    const paths = diffPaths(
      planParams(wide),
      runOf(whatIfRunFor(wide, SEED, [{ kind: 'deposits', accountId: 'acct-1-hsa', annualContribution: 4_000, hsaEmployerAnnual: 600 }], BALANCES_YEAR, false)).many
        .params,
    ).sort()
    expect(paths).toEqual(['overlay.accumulation.contributionsByPerson.1.hsa', 'overlay.accumulation.employerHsaByPerson.1'])
  })

  it('the mix moves only the stock and cash shares — and the yield estimate the same mix feeds (the yearly yield build, KTD4)', () => {
    // The estimate is the household's own stock, bond and cash shares times the yield table, so a lever that replaces the
    // mix moves its ordinary and qualified rates too (no capital-gain distributions or tax-free interest on the estimate;
    // with no typed form the pool IS the estimate, so both profiles move).
    expect(moved([{ kind: 'mix', stockPct: 30, bondPct: 60, cashPct: 10 }])).toEqual([
      // The run's cash is the mix's own (`cashInRun`): its share moves, what it earns does not.
      'cash.weight',
      'overlay.taxableYield.built.ordinary',
      'overlay.taxableYield.built.qualified',
      'overlay.taxableYield.pool.ordinary',
      'overlay.taxableYield.pool.qualified',
      'stockWeight',
    ])
  })

  it('the Roth plan moves only the conversions', () => {
    expect(moved([{ kind: 'roth', conversion: { kind: 'none' } }])).toEqual(['overlay.conversions'])
  })

  it('withdrawal order moves only the policy', () => {
    expect(moved([{ kind: 'withdrawal-order', policy: 'pre-tax-first' }])).toEqual(['drawdownPolicy'])
  })

  it('one person’s claim age moves only theirs', () => {
    expect(moved([{ kind: 'claim-age', personIndex: 1, claimAge: 67 }])).toEqual(['people.1.socialSecurityClaimAge'])
  })

  it('the regime moves only its flag', () => {
    expect(moved([{ kind: 'aca-subsidy', enhanced: true }])).toEqual(['overlay.enhancedSubsidies'])
  })

  it('the one-figure total moves only the total, on a household with no budget', () => {
    const noBudget = dated(DEV_SEEDS.date, 4)
    const base = planParams(noBudget)
    const run = runOf(whatIfRunFor(noBudget, SEED, [{ kind: 'spending', op: 'total', annualSpendingReal: 70_000 }], BALANCES_YEAR, false))
    expect(diffPaths(base, run.many.params)).toEqual(['annualSpendingReal'])
  })

  it('a one-time lever moves only the one-time money (the gift on `dateinherit`): a move its year, a leave-out the list; refused by name on the balances’ year it is handed', () => {
    const inherit = dated(DEV_SEEDS.dateinherit, 5)
    const base = planParams(inherit)
    const gift = DEV_SEEDS.dateinherit.oneTimeInflows![0]!
    const runFor = (bundle: readonly WhatIfLeverV6[], balancesYear = BALANCES_YEAR) => whatIfRunFor(inherit, SEED, bundle, balancesYear, false)
    const moved = runOf(runFor([{ kind: 'one-time-inflow', itemId: gift.id, op: 'move', year: gift.year + 4 }]))
    expect(diffPaths(base, moved.many.params)).toEqual(['overlay.oneTimeInflows.0.year'])
    const left = runOf(runFor([{ kind: 'one-time-inflow', itemId: gift.id, op: 'leave-out' }]))
    expect(diffPaths(base, left.many.params)).toEqual(['overlay.oneTimeInflows'])
    // A move to 2027 runs on balances as of 2026, and is refused once they are as of 2028.
    const early: WhatIfLeverV6 = { kind: 'one-time-inflow', itemId: gift.id, op: 'move', year: BALANCES_YEAR + 1 }
    expect(runFor([early]).kind).toBe('run')
    expect(runFor([early], BALANCES_YEAR + 2)).toMatchObject({ kind: 'refused', refusal: { kind: 'one-time-year-in-balances', year: BALANCES_YEAR + 1, balancesYear: BALANCES_YEAR + 2 } })
  })

  it('stop condition 1, against the Income page’s own writers: a moved home sale and a moved gift left to an heir compile exactly as the item re-dated in its drawer (the review’s round 1; never the arm’s own spread, DND 012)', () => {
    // The home sale on `homesale` (spine), moved 2030 → 2034, against `buildSale` over its own form with the year changed.
    const hs = DEV_SEEDS.homesale
    const sale = hs.oneTimeInflows![0]!
    if (sale.kind !== 'homeSale') throw new Error('[test setup] homesale carries no sale')
    const copy = applyBundle(hs, [{ kind: 'one-time-inflow', itemId: sale.id, op: 'move', year: 2034 }], BALANCES_YEAR)
    const byPage = buildSale(hs, 0, { ...homeSaleFormFrom(sale), year: 2034 }, oneTimeContext(hs, undefined), sale.id)
    if (!copy.ok || !byPage.ok) throw new Error('[test setup] the move or the drawer refused')
    expect(canonicalIdentityToken(buildSpineParams(copy.draft))).toBe(canonicalIdentityToken(buildSpineParams(byPage.draft)))
    // Not vacuous: the sale's own compiled figures move with its year.
    expect(canonicalIdentityToken(buildSpineParams(copy.draft))).not.toBe(canonicalIdentityToken(buildSpineParams(hs)))
    // A couple's gift left to one of them with someone else named (the heir rule), moved 2030 → 2034, against `buildOneTime`.
    const di = DEV_SEEDS.dateinherit
    const g0 = di.oneTimeInflows![0]!
    if (g0.kind !== 'gift') throw new Error('[test setup] dateinherit carries no gift')
    const heirGift = { ...g0, heirIndex: 0, leftTo: 'someone-else' } as const
    const withHeir: ScenarioDraft = { ...di, oneTimeInflows: [heirGift] }
    const gCopy = applyBundle(withHeir, [{ kind: 'one-time-inflow', itemId: g0.id, op: 'move', year: 2034 }], BALANCES_YEAR)
    const ctx = oneTimeContext(withHeir, undefined)
    const seed = oneTimeInflowFormFrom(heirGift, ctx.couple)
    const gPage = buildOneTime(withHeir, 0, seed, { ...seed, year: 2034 }, ctx, g0.id)
    if (!gCopy.ok || !gPage.ok) throw new Error('[test setup] the gift move or the drawer refused')
    expect(canonicalIdentityToken(buildDateInput(gCopy.draft))).toBe(canonicalIdentityToken(buildDateInput(gPage.draft)))
    expect(gCopy.draft.oneTimeInflows![0]).toMatchObject({ heirIndex: 0, leftTo: 'someone-else', year: 2034 })
  })

  it('leaving out the first of two items: the copy run’s meta names only the second, and its rows’ first per-item figure is the second item’s money (the one-time what-if plan’s U4)', () => {
    const base = DEV_SEEDS.dateinherit
    const first = base.oneTimeInflows![0]!
    const second = { id: 'gift-second', kind: 'gift', name: 'Dad’s gift', year: 2032, amountReal: 100_000 } as const
    const draft: ScenarioDraft = { ...base, oneTimeInflows: [first, second] }
    const run = runOf(whatIfRunFor(dated(draft, 5), SEED, [{ kind: 'one-time-inflow', itemId: first.id, op: 'leave-out' }], BALANCES_YEAR, false))
    expect(run.meta.oneTime).toEqual([{ name: 'Dad’s gift', kind: 'gift' }])
    const steady = run.views.steady
    if (steady.kind !== 'run') throw new Error('[test setup] the steady view is refused')
    const out = simulate(steady.request.params, steady.request.seed, steady.request.options)
    if (out.indeterminate || out.infeasible) throw new Error('[test setup] the steady row run failed')
    const rows = out.distribution.ledgerRows!
    const at = (year: number) => rows.find((r) => r.t === year - draft.startCalendarYear)!
    expect(at(2032).oneTimeInByItem).toEqual([100_000])
    expect(at(2032).oneTimeIn).toBe(100_000)
    // The left-out gift's year carries nothing: the list shifted, and nothing reads an item by its old place.
    expect(at(first.year).oneTimeIn ?? 0).toBe(0)
  })

  it('a retired household runs through its spine: a lever moves only its own field of the spine run', () => {
    const answer = spine(DEV_SEEDS.retired)
    const run = runOf(whatIfRunFor(answer, SEED, [{ kind: 'withdrawal-order', policy: 'taxable-first' }], BALANCES_YEAR, false))
    expect(diffPaths(buildSpineParams(DEV_SEEDS.retired), run.many.params)).toEqual(['drawdownPolicy'])
    expect(run.plan).toEqual({ kind: 'headline', headline: HEADLINE })
  })
})

describe('whatIfRunFor — the shared futures (KTD11) and the seed', () => {
  it('two hand-built parameter sets that differ in path count, horizon or people are refused by name', () => {
    const base = buildSpineParams(DEV_SEEDS.retired)!
    expect(futuresDiffer(base, 1, base, 1)).toBeNull()
    expect(futuresDiffer(base, 1, { ...base, paths: base.paths + 1 }, 1)).toBe('paths')
    expect(futuresDiffer(base, 1, { ...base, maxHorizonYears: base.maxHorizonYears - 1 }, 1)).toBe('maxHorizonYears')
    expect(futuresDiffer(base, 1, { ...base, people: base.people.slice(0, 1) }, 1)).toBe('people')
    expect(futuresDiffer(base, 1, base, 2)).toBe('seed')
  })

  it('a working household’s what-if and the plan’s reading share futures: the final tier, the plan’s seed', () => {
    const answer = dated(dip, 5)
    const run = runOf(whatIfRunFor(answer, SEED, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], BALANCES_YEAR, false))
    expect(run.many.params.paths).toBe(DATE_SEARCH_PATHS.final)
    expect(futuresDiffer(planParams(answer), SEED, run.many.params, run.many.seed)).toBeNull()
  })

  it('a live seed that is not the one the committed answer ran on is refused by name before any request', () => {
    expect(whatIfRunFor(dated(dip, 5), SEED + 1, [], BALANCES_YEAR, false)).toMatchObject({ kind: 'refused', refusal: { kind: 'futures-differ', field: 'seed' } })
  })

  it('on a draft with no seed until its first run, the what-if’s runs carry the live draft’s seed', () => {
    const { seed: _seed, ...seedless } = dip
    const answer = dated(seedless as ScenarioDraft, 5)
    const run = runOf(whatIfRunFor(answer, SEED, [{ kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR, false))
    expect(run.many.seed).toBe(SEED)
    // No live seed at all: a calm refusal, never a guessed seed.
    expect(whatIfRunFor(answer, undefined, [], BALANCES_YEAR, false)).toMatchObject({ kind: 'refused', refusal: { kind: 'no-seed' } })
  })
})

describe('whatIfRunFor — the spending track is a read', () => {
  const mixed = DEV_SEEDS.datemixed
  const answer = dated(mixed, 7, 'floor')

  it('on the floor-dated seed both readings come from the floor pass and both row runs carry ledgerTrack floor', () => {
    const run = runOf(whatIfRunFor(answer, SEED, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], BALANCES_YEAR, false))
    expect(run.track).toBe('floor')
    const outcome = (answer as Extract<ModelAnswer, { kind: 'date' }>).outcome as Extract<DateSearchOutcome, { kind: 'dates' }>
    // The plan's reading carries the pass it reads (one source: the table base), so every caption of it can say so.
    expect(run.plan).toEqual({ kind: 'offset', reading: outcome.floor.curve[7], track: 'floor' })
    expect(run.plan).not.toEqual({ kind: 'offset', reading: outcome.lifestyle.curve[7], track: 'floor' })
    expect(planReadingFor(answer)).toEqual(run.plan)
    for (const v of ['steady', 'rough'] as const) {
      const view = run.views[v]
      if (view.kind !== 'run') throw new Error('[test setup] refused view')
      expect(view.request.options?.ledgerTrack).toBe('floor')
    }
    // The what-if's own reading reads the floor pass's survival, through the curve's own producer.
    const result = { headline: HEADLINE, distribution: { survivalFraction: 0.5, floor: { survivalFraction: 0.93 } } } as unknown as SimulationResult
    expect(whatIfReading(result, 'floor', 7)).toEqual({
      kind: 'offset',
      reading: offsetReading({ offsetYears: 7, survivalFraction: 0.93 }, DATE_SEARCH_PATHS.final),
      track: 'floor',
    })
    expect(whatIfReading(result, 'full', 7)).toEqual({
      kind: 'offset',
      reading: offsetReading({ offsetYears: 7, survivalFraction: 0.5 }, DATE_SEARCH_PATHS.final),
      track: 'full',
    })
  })

  it('a what-if that drops the budget there is refused by name', () => {
    const removeAll = mixed.budget!.map((l): WhatIfLeverV6 => ({ kind: 'spending', op: 'remove', lineId: l.id! }))
    expect(whatIfRunFor(answer, SEED, removeAll, BALANCES_YEAR, false)).toMatchObject({ kind: 'refused', refusal: { kind: 'budget-dropped' } })
  })
})

describe('whatIfRunFor — the left-over rule: the plan’s own credit, never one re-judged on the copy', () => {
  it('a spending what-if on a first-year line carries the plan’s left-over figure (a confirmed W, a “saved” answer)', () => {
    const live = workingYearLeftOverLive(dip)
    if (live === null || live < 1) throw new Error('[test setup] dip prints no year-0 left over')
    const saved = writeWorkingYearLeftOver(dip, 'saved', live)
    const carried = carriedWorkingYearLeftOver(saved)
    expect(carried, '[test setup] the plan carries its saved left over').toBe(live)
    const food = saved.budget!.find((l) => l.id === 'line-food')!
    const bundle: WhatIfLeverV6[] = [{ kind: 'spending', op: 'replace', line: { ...food, id: 'line-food', annualAmountReal: 12_000 } }]
    // Non-vacuity: re-judged on the copy, the moved quote stales W and drops the credit.
    const copy = applyBundle(saved, bundle, BALANCES_YEAR)
    if (!copy.ok) throw new Error('[test setup] refused')
    expect(carriedWorkingYearLeftOver(copy.draft), '[test setup] a re-judgment would drop it').toBeUndefined()
    const answer = dated(saved, 5)
    const run = runOf(whatIfRunFor(answer, SEED, bundle, BALANCES_YEAR, false))
    expect(run.many.params.overlay?.accumulation?.workingYearLeftOverSavedReal).toBe(carried)
    expect(run.meta.leftOverSaved).toBe(carried)
    // The what-if's meta speaks for the PLAN's draft, whose credit the run carries (the copy reads 'waiting-on-w').
    expect(run.meta.leftOverState).toBe('saved')
    // Field by field against the copy built with the plan's figure: only the budget fields moved from the plan.
    expect(diffPaths(planParams(answer), run.many.params).sort()).toEqual(['annualSpendingReal', 'budget.scalableEssentials'])
    // The planted re-judgment (the copy's own build) differs on exactly the credit.
    const rejudged = buildTableBase(copy.draft, (answer as Extract<ModelAnswer, { kind: 'date' }>).outcome, 'entered')
    if (rejudged.kind !== 'run') throw new Error('[test setup]')
    expect(diffPaths(rejudged.params, run.many.params)).toEqual(['overlay.accumulation.workingYearLeftOverSavedReal'])
  })

  // Build 2's whole-file review, round 2 (three seats reproduced it, a verifier re-ran it). A stored "All of it" the PLAN
  // does not carry (its question hidden, or its W out of date) and a what-if whose own draft would: the run carries
  // nothing (the plan's credit, U14), and the plan's reason sat beside rows that showed the opposite, with no word
  // beside Apply that the applied plan then keeps the money. The sentences are typed by hand.
  describe('a stored “All of it” the plan does not carry, on a what-if whose own draft reads another state', () => {
    const datesaved = DEV_SEEDS.datesaved
    const withBrokerage: ScenarioDraft = {
      ...datesaved,
      enteredAccounts: [
        ...datesaved.enteredAccounts,
        { id: 'acct-0-brokerage', ownerIndex: 0, kind: 'brokerage', ticker: 'VTI', valueToday: 60_000, basis: 45_000, annualContribution: 17_500 },
      ],
    }
    const payCut: ScenarioDraft = { ...datesaved, people: [{ ...datesaved.people[0], earnedIncomeReal: 125_000 }, datesaved.people[1]] }
    const deposit = (accountId: string, annualContribution: number): WhatIfLeverV6 => ({ kind: 'deposits', accountId, annualContribution })
    const spendTotal = (annualSpendingReal: number): WhatIfLeverV6 => ({ kind: 'spending', op: 'total', annualSpendingReal })
    const firstRowNotes = (plan: ScenarioDraft, bundle: WhatIfLeverV6[]) => {
      const run = runOf(whatIfRunFor(dated(plan, 9), SEED, bundle, BALANCES_YEAR, false))
      const view = run.views.steady
      if (view.kind !== 'run') throw new Error('[test setup] the steady view runs')
      const out = simulate(view.request.params, view.request.seed, view.request.options)
      if (out.indeterminate || out.infeasible) throw new Error('[test setup] the run fails')
      const rows = out.distribution.ledgerRows ?? []
      return { meta: run.meta, row: rows[0]!, notes: composeYearTable({ rows, meta: run.meta, view: 'steady' }).rows[0]!.notes }
    }
    const applyNote = (plan: ScenarioDraft, bundle: WhatIfLeverV6[]) => {
      const s = applyState(plan, bundle, BALANCES_YEAR, true)
      if (s.kind !== 'open') throw new Error('[test setup] Apply is open')
      return s.leftOverNote
    }
    // The tax on the pay creeps up about $49 a year after 2026, so the run says how close its years are, never "the same".
    const PLAN_KEEPS_NONE =
      ' was left over from pay. B9 counts no money left over from pay as saved in your plan right now, so it counts none here. The amount stays within $600 of that each year through 2032.'
    const STARTS =
      'This comparison counts none of the money left over from pay as saved. With this applied, your answer does count it, because you said you save all of it. So your answer can differ from this comparison.'

    it('the plan’s question is hidden (year 0 short after a deposit) and the what-if takes the deposit out: the row names the plan, and Apply says the answer then counts it', () => {
      expect(workingYearLeftOverShownState(withBrokerage), '[test setup]').toBe('not-asked')
      expect(withBrokerage.workingYearLeftOver, '[test setup] the answer stays stored').toEqual({ kind: 'saved', quotedReal: 16_985 })
      const bundle = [deposit('acct-0-brokerage', 0)]
      const applied = applyBundle(withBrokerage, bundle, BALANCES_YEAR)
      if (!applied.ok) throw new Error('[test setup] refused')
      expect(workingYearLeftOverShownState(applied.draft), '[test setup] applied, the plan carries').toBe('saved')
      const { meta, row, notes } = firstRowNotes(withBrokerage, bundle)
      expect(meta).toMatchObject({ leftOverState: 'not-asked', leftOverAnswer: 'saved', leftOverPlanKeepsNone: true })
      expect(row.leftOverCredit, 'the comparison credits nothing').toBe(0)
      expect(notes[0]).toBe(`About $16,985${PLAN_KEEPS_NONE}`)
      expect(applyNote(withBrokerage, bundle)).toBe(STARTS)
    })

    it('the plan’s W is out of date and the what-if puts spending back to the figure it was confirmed at: the same row reason; Apply names that figure (U10’s walk, D-W1)', () => {
      const stale = DEV_SEEDS.datesavedstale
      expect(workingYearLeftOverShownState(stale), '[test setup]').toBe('waiting-on-w')
      const bundle = [spendTotal(84_000)]
      const { meta, notes } = firstRowNotes(stale, bundle)
      expect(meta).toMatchObject({ leftOverState: 'waiting-on-w', leftOverAnswer: 'saved', leftOverPlanKeepsNone: true })
      expect(notes[0]).toBe(`About $16,985${PLAN_KEEPS_NONE}`)
      // The cause is the spending going back to the $84,000 the household said yes to, never "because you said all of it
      // is saved" (the answer did not change). "At most": R8 caps each working year's credit at the stored $16,985.
      const applied = applyBundle(stale, bundle, BALANCES_YEAR)
      if (!applied.ok) throw new Error('[test setup] refused')
      expect(workingYearLeftOverShownState(applied.draft), '[test setup] applied, the plan carries').toBe('saved')
      expect(applyNote(stale, bundle)).toBe(
        'This comparison counts none of the money left over from pay as saved. Applying this puts your spending figures back at $84,000 a year. You said yes to that figure for “Expenses while you work”, so it is up to date again. Your answer then counts the money left over from pay as saved. It counts at most $16,985 a year, the amount left over when you answered. So your answer can differ from this comparison.',
      )
      // A figure KEPT from a yes goes stale only once the spending rises past it, so a what-if brings it current by taking
      // the spending to no more than it.
      const kept: ScenarioDraft = { ...writeKeptWorkingYearCost(stale), annualSpendingReal: 90_000 }
      expect(kept.workingYearCost, '[test setup] a kept figure').toMatchObject({ kind: 'entered', amountReal: 84_000 })
      expect(workingYearLeftOverShownState(kept), '[test setup] the kept figure is out of date').toBe('waiting-on-w')
      expect(applyNote(kept, [spendTotal(80_000)])).toBe(
        'This comparison counts none of the money left over from pay as saved. Applying this brings your spending figures down to no more than $84,000 a year. You kept that figure for “Expenses while you work”, so it is up to date again. Your answer then counts the money left over from pay as saved. It counts at most $16,985 a year, the amount left over when you answered. So your answer can differ from this comparison.',
      )
    })

    it('two levers that leave the what-if waiting on W over a plan whose question is hidden: the row names the plan, and Apply (which then keeps none either) says nothing', () => {
      expect(workingYearLeftOverShownState(payCut), '[test setup]').toBe('not-asked')
      const bundle = [deposit('acct-0-401k', 0), spendTotal(80_000)]
      const applied = applyBundle(payCut, bundle, BALANCES_YEAR)
      if (!applied.ok) throw new Error('[test setup] refused')
      expect(workingYearLeftOverShownState(applied.draft), '[test setup]').toBe('waiting-on-w')
      const { meta, notes } = firstRowNotes(payCut, bundle)
      expect(meta.leftOverPlanKeepsNone).toBe(true)
      expect(notes[0]).toMatch(/B9 counts no money left over from pay as saved in your plan right now/)
      expect(applyNote(payCut, bundle)).toBeUndefined()
    })

    it('where the two drafts read the same state the plan’s own reason stands, and the plan’s own table never carries the key', () => {
      const stale = DEV_SEEDS.datesavedstale
      // A lever that moves no working-year quote: the copy waits on W exactly as the plan does.
      const same = firstRowNotes(stale, [{ kind: 'aca-subsidy', enhanced: stale.enhancedSubsidies !== true }])
      expect(same.meta.leftOverState).toBe('waiting-on-w')
      expect('leftOverPlanKeepsNone' in same.meta).toBe(false)
      expect(same.notes[0]).toBe(
        'About $16,985 was left over from pay. B9 counts none of it as saved until you bring “Expenses while you work” up to date. The amount stays within $600 of that each year through 2032.',
      )
      for (const plan of [withBrokerage, stale, payCut, datesaved]) {
        const own = tableRunFor(dated(plan, 9))
        if (own.kind !== 'run') throw new Error('[test setup] the plan’s table runs')
        expect('leftOverPlanKeepsNone' in own.meta).toBe(false)
      }
      // A plan that carries its credit never gains it either, whatever the copy reads (the control: today’s note).
      const carrying = firstRowNotes(datesaved, [spendTotal(78_000)])
      expect('leftOverPlanKeepsNone' in carrying.meta).toBe(false)
      expect(applyNote(datesaved, [spendTotal(78_000)])).toMatch(/^Applying this changes your spending/)
    })
  })
})

describe('whatIfRunFor — a spending line rides the stop, as the plan’s own lines do (KTD18)', () => {
  it('under a stop-year lever and when the date answer moves, the lever’s line compiles as a plan line with the same years', () => {
    const extra: BudgetLineItem & { id: string } = {
      id: 'lever-line',
      category: 'travel',
      label: 'Trip',
      annualAmountReal: 9_000,
      tier: 'discretionary',
      startYear: 2,
      endYear: 4,
    }
    const lever: WhatIfLeverV6 = { kind: 'spending', op: 'add', line: extra }
    // The plan holding that same line, as a plan line.
    const holding: ScenarioDraft = { ...dip, budget: [...dip.budget!, extra] }
    for (const offset of [2, 5, 8]) {
      const leverRun = runOf(whatIfRunFor(dated(dip, offset), SEED, [lever], BALANCES_YEAR, false))
      const planRun = runOf(whatIfRunFor(dated(holding, offset), SEED, [], BALANCES_YEAR, false))
      expect(leverRun.many.params.budget).toEqual(planRun.many.params.budget)
      const stopped = runOf(whatIfRunFor(dated(dip, 5), SEED, [lever, { kind: 'stop-year', calendarYear: dip.startCalendarYear + offset }], BALANCES_YEAR, false))
      expect(stopped.many.params.budget).toEqual(planRun.many.params.budget)
    }
  })
})

describe('copyRunFor — why a copy stops in the plan’s year, where the plan’s spending style puts its date elsewhere', () => {
  const { answer } = STYLED_WORKING.sooner
  const metaOf = (bundle: readonly WhatIfLeverV6[], keepRule = true) => {
    const run = whatIfRunFor(answer, 1, bundle, BALANCES_YEAR, keepRule)
    if (run.kind !== 'run') throw new Error(`[test setup] ${run.kind}`)
    return run.meta
  }
  // The walked couple on Guardrails: 2035 as entered, 2033 with it.
  const WHY = { kind: 'without', styleDatedElsewhere: true, style: 'guardrails' }

  it('read off the plan’s own answer and style: a copy that keeps the style, drops it or tries the other stops there for the one reason', () => {
    const rule = { kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } } as const
    for (const [name, bundle] of [
      ['another lever', [{ kind: 'claim-age', personIndex: 0, claimAge: 70 }]],
      ['the style dropped', [{ kind: 'spending-style', choice: { kind: 'none' } }]],
      ['the other style', [rule]],
    ] as const) {
      for (const keepRule of [true, false]) expect(metaOf(bundle, keepRule), name).toMatchObject({ stopYear: 2035, stopFrom: 'answer', enteredStop: WHY })
    }
  })

  it('absent on a stop-year lever, whose own sentence names its year, the plan’s own year included; absent with no style', () => {
    for (const calendarYear of [2034, 2035]) {
      const meta = metaOf([{ kind: 'stop-year', calendarYear }])
      expect(meta).toMatchObject({ stopYear: calendarYear, stopFrom: 'lever' })
      expect(meta).not.toHaveProperty('enteredStop')
    }
    const plain = whatIfRunFor(UNSTYLED.working, 1, [{ kind: 'claim-age', personIndex: 0, claimAge: 70 }], BALANCES_YEAR, true)
    if (plain.kind !== 'run') throw new Error(`[test setup] ${plain.kind}`)
    expect(plain.meta.stopYear).toBe(2035)
    expect(plain.meta).not.toHaveProperty('enteredStop')
  })
})

describe('copyBasesFor — a still-working copy’s two runs, from one applied copy: the ring’s at the headline year with its own style, the rows’ at the entered year as entered', () => {
  type Answer = Extract<ModelAnswer, { kind: 'headline' | 'date' }>
  const { sooner, onlyWithEssentials, noneWithGap } = STYLED_WORKING
  const CLAIM: WhatIfLeverV6 = { kind: 'claim-age', personIndex: 0, claimAge: 70 }
  const stopIn = (calendarYear: number): WhatIfLeverV6 => ({ kind: 'stop-year', calendarYear })
  const styled = (choice: Extract<WhatIfLeverV6, { kind: 'spending-style' }>['choice']): WhatIfLeverV6 => ({ kind: 'spending-style', choice })

  /** Both runs of one bundle’s copy, each as [the year work stops, its spending track, whose year it is, its style]. */
  const runsOf = (answer: ModelAnswer, bundle: readonly WhatIfLeverV6[], keepStyle: boolean) => {
    const a = answer as Answer
    const applied = applyBundle(a.draft, bundle, BALANCES_YEAR)
    if (!applied.ok) throw new Error(`[test setup] ${JSON.stringify(applied.refusal)}`)
    const bases = copyBasesFor(a, applied, keepStyle)
    if (bases.kind !== 'bases') throw new Error(`[test setup] withheld: ${bases.reason}`)
    const said = (b: typeof bases.ring) => [a.draft.startCalendarYear + (b.stopOffsetYears ?? 0), b.track, b.stopFrom, b.params.spendingRule?.style ?? null]
    return { ring: said(bases.ring), tables: said(bases.tables), bases }
  }

  it('the walked couple on Guardrails: the ring in 2033, the rows in 2035; a stop-year lever wins on both', () => {
    const plain = runsOf(sooner.answer, [CLAIM], true)
    expect(plain.ring).toEqual([2033, 'full', 'answer', 'guardrails'])
    expect(plain.tables).toEqual([2035, 'full', 'answer', null])
    expect([plain.bases.ring.stopOffsetYears, plain.bases.tables.stopOffsetYears]).toEqual([7, 9])
    const tried = runsOf(sooner.answer, [CLAIM, stopIn(2034)], true)
    expect(tried.ring).toEqual([2034, 'full', 'lever', 'guardrails'])
    expect(tried.tables).toEqual([2034, 'full', 'lever', null])
    expect([tried.bases.ring.stopOffsetYears, tried.bases.tables.stopOffsetYears]).toEqual([8, 8])
  })

  it('each run is the engine’s own candidate of the copy at its year, the rows’ with the style taken off and nothing else', () => {
    const { bases } = runsOf(sooner.answer, [CLAIM], true)
    const applied = applyBundle((sooner.answer as Answer).draft, [CLAIM], BALANCES_YEAR)
    if (!applied.ok) throw new Error('[test setup]')
    const input = buildDateInput(applied.draft)!
    expect(bases.ring.params).toEqual(buildCandidateParams(input, 7, DATE_SEARCH_PATHS.final))
    const { spendingRule, ...asEntered } = buildCandidateParams(input, 9, DATE_SEARCH_PATHS.final)
    expect(spendingRule, '[test setup] the copy holds the style').toBeDefined()
    expect(bases.tables.params).toEqual(asEntered)
  })

  it('`datemixed` at a typed 4% start, its only date as entered the essentials’: the ring on the full budget, and a lever puts both there', () => {
    expect(runsOf(onlyWithEssentials.answer, [CLAIM], true)).toMatchObject({ ring: [2034, 'full', 'answer', 'guardrails'], tables: [2033, 'floor', 'answer', null] })
    expect(runsOf(onlyWithEssentials.answer, [stopIn(2035)], true)).toMatchObject({ ring: [2035, 'full', 'lever', 'guardrails'], tables: [2035, 'full', 'lever', null] })
  })

  it('a copy that tries the other style, or none, keeps the plan’s headline year with its own spending; no date with the style is the window’s last year', () => {
    expect(runsOf(sooner.answer, [styled({ kind: 'rule', rule: floorCeilingAtDefaults() })], true)).toMatchObject({ ring: [2033, 'full', 'answer', 'floor-and-ceiling'], tables: [2035, 'full', 'answer', null] })
    expect(runsOf(sooner.answer, [styled({ kind: 'none' })], true)).toMatchObject({ ring: [2033, 'full', 'answer', null], tables: [2035, 'full', 'answer', null] })
    expect(runsOf(noneWithGap.answer, [CLAIM], true)).toMatchObject({ ring: [2036, 'full', 'answer', 'guardrails'], tables: [2035, 'full', 'answer', null] })
  })

  it('where the headline is the essentials’ own date the copy is read on the essentials too, without its style, a lever’s year included', () => {
    const { answer } = STYLED_ENTERED.essentials
    expect(runsOf(answer, [CLAIM], true)).toMatchObject({ ring: [2033, 'floor', 'answer', null], tables: [2033, 'floor', 'answer', null] })
    expect(runsOf(answer, [stopIn(2034)], true)).toMatchObject({ ring: [2034, 'floor', 'lever', null], tables: [2034, 'floor', 'lever', null] })
  })

  it('where the caller drops the style both are the entered year’s run as entered; a lever still takes the headline’s spending track', () => {
    expect(runsOf(sooner.answer, [CLAIM], false)).toMatchObject({ ring: [2035, 'full', 'answer', null], tables: [2035, 'full', 'answer', null] })
    expect(runsOf(onlyWithEssentials.answer, [CLAIM], false), 'no lever: the entered year’s own track').toMatchObject({ ring: [2033, 'floor', 'answer', null], tables: [2033, 'floor', 'answer', null] })
    expect(runsOf(onlyWithEssentials.answer, [stopIn(2035)], false)).toMatchObject({ ring: [2035, 'full', 'lever', null], tables: [2035, 'full', 'lever', null] })
  })

  it('a stop-year what-if draws one table whichever page asks: Probability’s slot keeps the style, Cash Flows’ own drops it (`datemixed` at a 4% start, 2035)', () => {
    const run = (keepRule: boolean) => {
      const r = whatIfRunFor(onlyWithEssentials.answer, 1, [stopIn(2035)], BALANCES_YEAR, keepRule)
      if (r.kind !== 'run') throw new Error(`[test setup] ${r.kind}`)
      return r
    }
    const [kept, dropped] = [run(true), run(false)]
    expect(dropped.views).toEqual(kept.views)
    expect(dropped.meta).toEqual(kept.meta)
    // On the full budget, so no note under the table calls the essentials the level the answer is figured on, and the year is
    // the what-if's own.
    expect(kept.meta).toMatchObject({ track: 'full', stopYear: 2035, stopFrom: 'lever' })
    expect(kept.meta).not.toHaveProperty('enteredStop')
    expect(kept, 'and no rule lane is built from it').not.toHaveProperty('rule')
  })

  it('a plan with no style that tries one: both at its one year, the ring with the style tried', () => {
    expect(runsOf(UNSTYLED.working, [styled({ kind: 'rule', rule: guardrailsAtDefaults() })], true)).toMatchObject({ ring: [2035, 'full', 'answer', 'guardrails'], tables: [2035, 'full', 'answer', null] })
  })

  it('all retired there is one run, its style kept only where the caller keeps it', () => {
    for (const [keep, style] of [[true, 'guardrails'], [false, null]] as const) {
      const { ring, bases } = runsOf(STYLED_RETIRED.higher.answer, [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], keep)
      expect(ring[3]).toBe(style)
      expect(bases.tables).toBe(bases.ring)
      expect(bases.ring.stopOffsetYears).toBeUndefined()
    }
  })

  it('a copy’s params edit reaches both runs, and they are withheld for one reason', () => {
    const answer = sooner.answer as Extract<Answer, { kind: 'date' }>
    const bases = copyBasesFor(answer, { ok: true, draft: answer.draft, editParams: (p) => ({ ...p, taxRateFactor: 1.1 }) }, true)
    expect(bases).toMatchObject({ kind: 'bases', ring: { stopOffsetYears: 7, params: { taxRateFactor: 1.1 } }, tables: { stopOffsetYears: 9, params: { taxRateFactor: 1.1 } } })
    const { band: _band, ...bandless } = answer.outcome as Extract<DateSearchOutcome, { kind: 'dates' }>
    for (const keep of [true, false]) expect(copyBasesFor({ ...answer, outcome: bandless }, { ok: true, draft: answer.draft }, keep)).toEqual({ kind: 'withheld', reason: 'band-missing' })
  })

  it('the plan’s own run beside it stops in the ring’s year: 2033 where the copy keeps its style, 2035 where it doesn’t', () => {
    for (const [keep, offset, ages] of [[true, 7, [65, 66]], [false, 9, [67, 68]]] as const) {
      const plan = planBaseBeside(sooner.answer as Answer, keep)
      if (plan.kind !== 'run') throw new Error('[test setup] no plan run')
      expect(plan.stopOffsetYears).toBe(offset)
      expect(plan.params.people.map((p) => p.retirementAge)).toEqual(ages)
      expect(runsOf(sooner.answer, [CLAIM], keep).bases.ring.stopOffsetYears).toBe(offset)
    }
  })
})

describe('whatIfRunFor — a plan with no style runs as it always did, whether or not its caller keeps one', () => {
  // The keys as the app made them before a copy had two stop years; a stop year's now names the plan too, whose entered stops it moves.
  it.each([
    ['another lever', [{ kind: 'withdrawal-order', policy: 'pre-tax-first' }], 'date:final:k1|[{"kind"=s"withdrawal-order","policy"=s"pre-tax-first"}]', 9],
    ['a stop year', [{ kind: 'stop-year', calendarYear: 2029 }], 'date:final:k1|[{"calendarYear"=n2029,"kind"=s"stop-year"}]', 3],
  ] as const)('%s', (_name, bundle, key, offset) => {
    const kept = runOf(whatIfRunFor(UNSTYLED.working, 1, bundle, BALANCES_YEAR, true))
    expect(kept.key.split('|draft:')[0]).toBe(key)
    expect(kept.key.includes('|draft:')).toBe(bundle[0].kind === 'stop-year')
    expect(kept).toEqual(runOf(whatIfRunFor(UNSTYLED.working, 1, bundle, BALANCES_YEAR, false)))
    const applied = applyBundle((UNSTYLED.working as Extract<ModelAnswer, { kind: 'date' }>).draft, bundle, BALANCES_YEAR)
    if (!applied.ok) throw new Error('[test setup]')
    const params = buildCandidateParams(buildDateInput(applied.draft)!, offset, DATE_SEARCH_PATHS.final)
    expect(kept.many).toEqual({ params, seed: 1, options: { survivorConditioned: 'both-tracks' } })
    expect(kept).toMatchObject({ offsetYears: offset, track: 'full', meta: { stopYear: 2026 + offset } })
    for (const v of ['steady', 'rough'] as const) expect(kept.views[v]).toMatchObject({ kind: 'run', request: { params: { ...params, paths: 1 }, seed: 1 } })
    expect(kept).not.toHaveProperty('rule')
  })
})

describe('copyRunFor — a copy’s params edit (the engine-stresses plan’s KTD1) and an engine refusal (R11)', () => {
  const copyOf = (answer: ModelAnswer, editParams?: (p: SimulationParams) => SimulationParams) =>
    copyRunFor<never>(answer, SEED, 'test:edit', (draft) => ({ ok: true, draft, ...(editParams !== undefined ? { editParams } : {}) }), false, false)
  const lowered = (p: SimulationParams): SimulationParams => ({
    ...p,
    market: { ...p.market, stock: { ...p.market.stock, mean: p.market.stock.mean - 0.01 }, bond: { ...p.market.bond, mean: p.market.bond.mean - 0.01 } },
  })

  it('absent, the copy’s requests are exactly the empty bundle’s', () => {
    for (const answer of [dated(dip, 5), spine(DEV_SEEDS.retired)]) {
      const a = runOf(copyOf(answer))
      const b = runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false))
      expect(a.many).toEqual(b.many)
      expect(a.views).toEqual(b.views)
    }
  })

  it('the edit is handed the copy’s built params and reaches every request, on the plan’s own seed, paths, horizon and people', () => {
    for (const answer of [dated(dip, 5), spine(DEV_SEEDS.retired)]) {
      const plain = runOf(copyOf(answer)).many.params
      let handed: SimulationParams | undefined
      const run = runOf(copyOf(answer, (p) => ((handed = p), lowered(p))))
      expect(handed).toEqual(plain)
      expect(run.many.params).toEqual(lowered(plain))
      expect(run.many.seed).toBe(SEED)
      expect(futuresDiffer(plain, SEED, run.many.params, run.many.seed)).toBeNull()
      for (const v of ['steady', 'rough'] as const) {
        const view = run.views[v]
        if (view.kind === 'run') expect(view.request.params.market).toEqual(run.many.params.market)
      }
    }
  })

  it('an edit that moves a dimension of the futures is refused by name before any request', () => {
    const shorter = (p: SimulationParams): SimulationParams => ({ ...p, maxHorizonYears: p.maxHorizonYears - 1 })
    expect(copyOf(dated(dip, 5), shorter)).toMatchObject({ kind: 'refused', refusal: { kind: 'futures-differ', field: 'maxHorizonYears' } })
    expect(copyOf(spine(DEV_SEEDS.retired), shorter)).toMatchObject({ kind: 'refused', refusal: { kind: 'futures-differ', field: 'maxHorizonYears' } })
  })

  it('an engine refusal on the working route is a failed run, never "0 of 10"; the spine’s headline keeps its own state', () => {
    const indeterminate = { ...HEADLINE, outcomeState: 'indeterminate' } as unknown as Headline
    const result = { headline: indeterminate, distribution: { survivalFraction: 0, floor: { survivalFraction: 0 } } } as unknown as SimulationResult
    expect(whatIfReading(result, 'full', 7)).toBeNull()
    expect(whatIfReading(result, 'floor', 7)).toBeNull()
    expect(whatIfReading(result, 'full', undefined)).toEqual({ kind: 'headline', headline: indeterminate })
  })
})

describe('whatIfRunFor — keys and waiting states', () => {
  it('the key is the answer key plus the bundle key; a refusal, the empty bundle and dropping a lever each move it', () => {
    const answer = dated(dip, 5)
    const x: WhatIfLeverV6 = { kind: 'withdrawal-order', policy: 'pre-tax-first' }
    const y: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
    const keys = [
      whatIfRunFor(answer, SEED, [x, y], BALANCES_YEAR, false).key,
      whatIfRunFor(answer, SEED, [x], BALANCES_YEAR, false).key, // "back to the plan" on y
      whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false).key, // the empty bundle
      whatIfRunFor(answer, SEED, [x, { kind: 'stop-year', calendarYear: 1900 }], BALANCES_YEAR, false).key, // a refusal
      whatIfRunFor(dated(dip, 5, 'lifestyle', 'k2'), SEED, [x], BALANCES_YEAR, false).key, // a new answer
    ]
    expect(new Set(keys).size).toBe(keys.length)
    expect(whatIfRunFor(answer, SEED, [x], BALANCES_YEAR, false).key).toBe(whatIfRunFor(answer, SEED, [x], BALANCES_YEAR, false).key)
  })

  it('the ask to keep the rule (map gap 9’s KTD10): a run that carries one keys apart from the same bundle stripped, and a plan with no style keys as it always did', () => {
    const x: WhatIfLeverV6 = { kind: 'withdrawal-order', policy: 'pre-tax-first' }
    // A style on the retired budget seed: the copy builds a rule. One bundle asked both ways on one slot: a stripped run's
    // late result must never render as the kept run's.
    const style = { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } as const
    const styled = spine({ ...DEV_SEEDS.budget, spendingStyle: style })
    const kept = runOf(whatIfRunFor(styled, SEED, [x], BALANCES_YEAR, true))
    const stripped = runOf(whatIfRunFor(styled, SEED, [x], BALANCES_YEAR, false))
    expect('spendingRule' in kept.many.params, '[test setup] the kept run carries the rule').toBe(true)
    expect('spendingRule' in stripped.many.params).toBe(false)
    expect(kept.key).toBe(`${stripped.key}|rule`)
    expect(kept.bundleKey, 'one bundle: the slot’s view still reads it as the shown bundle').toBe(stripped.bundleKey)
    // The date route alike, on its many-futures run alone (a style on `dip`, a budget, whose candidates do carry the rule).
    const styledDate = dated({ ...dip, spendingStyle: style }, 5)
    const [keptDate, strippedDate] = [true, false].map((keep) => runOf(whatIfRunFor(styledDate, SEED, [x], BALANCES_YEAR, keep))) as [ReturnType<typeof runOf>, ReturnType<typeof runOf>]
    expect(['spendingRule' in keptDate.many.params, 'spendingRule' in strippedDate.many.params]).toEqual([true, false])
    expect(keptDate.key).toBe(`${strippedDate.key}|rule`)
    expect([keptDate.views, 'rule' in keptDate], 'its rows as entered, and no rule lane').toEqual([strippedDate.views, false])
    // No style: the ask changes nothing, the key included.
    const plain = dated(dip, 5)
    expect(whatIfRunFor(plain, SEED, [x], BALANCES_YEAR, true)).toEqual(whatIfRunFor(plain, SEED, [x], BALANCES_YEAR, false))
  })

  it('a later-stop lever: the run’s own last stop, said by the what-if on a page that draws it alone (Savings); any other lever says nothing', () => {
    const plan = dated(dip, 5)
    const meta = runOf(whatIfRunFor(plan, SEED, [{ kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 1, years: 3, coversBoth: true } } }], BALANCES_YEAR, false)).meta
    expect(meta).toMatchObject({ lastStopMoved: true, stopYear: dip.startCalendarYear + 5, lastStop: { person: 1, year: dip.startCalendarYear + 8 } })
    const alone = (m: typeof meta) => stopNotes([{ title: 'New what-if', meta: m } as unknown as Parameters<typeof stopNotes>[0][number]], false)
    expect(alone({ ...meta, route: 'dated' })).toEqual([slots.cashFlowsRunStopsDated('New what-if', stopTimesOf(meta)!)])
    // Where the stops are entered there is no date, and the last one is not the one they planned.
    const typedAlone = alone({ ...meta, route: 'typed' })
    expect(typedAlone).toEqual([slots.typedStopOfRun('New what-if', stopTimesOf(meta)!, true)])
    expect(typedAlone.join(' ')).not.toMatch(/your date|as you plan/)
    const other = runOf(whatIfRunFor(plan, SEED, [{ kind: 'aca-subsidy', enhanced: true }], BALANCES_YEAR, false)).meta
    expect(other).not.toHaveProperty('lastStopMoved')
    expect(alone({ ...other, route: 'dated' })).toEqual([])
  })

  it('the bundle key: a bundle with no kind that reads the clock keys exactly as its identity token, whatever the balances’ year and the answer; one holding a one-time lever keys once per year and per one-time list', () => {
    const answer = dated(dip, 5)
    // One lever of every kind (exhaustive: a kind added later fails to compile here until it has a sample).
    const sample: { readonly [K in WhatIfLeverKind]: Extract<WhatIfLeverV6, { readonly kind: K }> } = {
      'stop-year': { kind: 'stop-year', calendarYear: dip.startCalendarYear + 3 },
      spending: { kind: 'spending', op: 'total', annualSpendingReal: 70_000 },
      deposits: { kind: 'deposits', accountId: 'acct-0-401k', annualContribution: 1_000 },
      mix: { kind: 'mix', stockPct: 50, bondPct: 50, cashPct: 0 },
      roth: { kind: 'roth', conversion: { kind: 'none' } },
      'withdrawal-order': { kind: 'withdrawal-order', policy: 'pre-tax-first' },
      'claim-age': { kind: 'claim-age', personIndex: 0, claimAge: 70 },
      'aca-subsidy': { kind: 'aca-subsidy', enhanced: true },
      'inherited-pace': { kind: 'inherited-pace', accountId: 'acct-inherited', pace: { kind: 'even' } },
      'one-time-inflow': { kind: 'one-time-inflow', itemId: 'gift-1', op: 'leave-out' },
      'spending-style': { kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } },
      'stock-fall': { kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' },
      'later-stop': { kind: 'later-stop', choice: { kind: 'together' } },
      'new-income': { kind: 'new-income', stream: { id: 'income-new', ownerIndex: 0, type: 'pension', annualRealToday: 12_000, startAge: 65, colaMode: 'real-flat', survivorPct: 0 } },
      'new-account': { kind: 'new-account', account: { id: 'acct-new', ownerIndex: 0, kind: 'roth-ira', valueToday: 0, annualContribution: 1_000, manualBlend: { kind: 'simple', choice: 'stocks' } } },
      loan: { kind: 'loan', loanId: 'loan-car', monthlyPayment: 700 },
      'new-loan': { kind: 'new-loan', loan: { id: 'loan-new', name: 'Boat', owner: 'both', balance: 25_000, balanceYear: 2026, balanceMonth: 1, interestRate: 0.06, monthlyPayment: 483.32 } },
      'new-purchase': { kind: 'new-purchase', purchase: { id: 'purchase-new', name: 'Boat', year: 2030, amount: 25_000 } },
      'set-withdrawals': { kind: 'set-withdrawals', choice: { kind: 'none' } },
    }
    // The one kind that reads the balances' year, and the draft for a sale's costs and loans (U3's), and those that read the committed draft (the reacting-spending
    // plan's U5 and U21, each its own test below, version 24's three, version 27's two, version 35's one and the set withdrawals, and the stop year, which moves the stops they entered); every other key stays byte for byte.
    const readsClock = (l: WhatIfLeverV6) => l.kind === 'one-time-inflow'
    const readsDraft = (l: WhatIfLeverV6) => ['stop-year', 'spending-style', 'stock-fall', 'later-stop', 'new-income', 'new-account', 'loan', 'new-loan', 'new-purchase', 'set-withdrawals'].includes(l.kind)
    const levers = Object.values(sample)
    const quiet = levers.filter((l) => !readsClock(l) && !readsDraft(l))
    for (const l of levers) expect(whatIfBundleKey([l], 2026, answer).includes('|draft:'), l.kind).toBe(readsDraft(l) || readsClock(l))
    const bundles: (readonly WhatIfLeverV6[])[] = [[], ...quiet.map((l) => [l]), quiet]
    // A plan whose one-time list differs under the same answer key (the store's same-input settle swaps the draft).
    const gift = { id: 'gift-1', kind: 'gift', name: 'Aunt Jo’s estate', year: dip.startCalendarYear + 4, amountReal: 250_000 } as const
    const settled = { ...(answer as object), draft: { ...dip, oneTimeInflows: [gift] } } as unknown as ModelAnswer
    for (const bundle of bundles) {
      for (const year of [2026, 2027]) {
        for (const a of [answer, settled, { kind: 'pending' } as ModelAnswer]) expect(whatIfBundleKey(bundle, year, a)).toBe(canonicalIdentityToken(bundle))
      }
    }
    // The same answer and a bundle holding a one-time lever: two keys under 2026 and 2027 (a save that moves the clock
    // re-asks), and two under the same year when the answer's one-time list differs (an Income-page answer the plan's own
    // run never reads re-asks), each still carrying the bundle's identity; beside the other kinds too.
    for (const bundle of [[sample['one-time-inflow']], levers]) {
      const k26 = whatIfBundleKey(bundle, 2026, answer)
      const k27 = whatIfBundleKey(bundle, 2027, answer)
      expect(k26).not.toBe(k27)
      expect(whatIfBundleKey(bundle, 2026, settled)).not.toBe(k26)
      expect(k26.startsWith(canonicalIdentityToken(bundle))).toBe(true)
      expect(whatIfBundleKey(bundle, 2026, answer)).toBe(k26)
      // The run's own key agrees with the slot's (both read the same answer): the slot's current-view compare holds.
      expect(whatIfRunFor(settled, SEED, bundle, 2026, false).bundleKey).toBe(whatIfBundleKey(bundle, 2026, settled))
    }
  })

  it('the bundle key, a stock’s fall (U21): a stock re-marked as an all-stocks fund, and a cost basis moved between two lines, each re-ask though the plan’s own answer key stays', () => {
    const holding = (ticker: string, basis: number) => ({ kind: 'fund', ticker, valueToday: 50_000, basis }) as const
    const held = (vti: number, stock: number, exact = false) =>
      ({
        ...dip,
        enteredAccounts: [...dip.enteredAccounts, { id: 'acct-b', ownerIndex: 0, kind: 'brokerage', valueToday: 100_000, basis: 60_000, holdings: [holding('VTI', vti), holding('ZZZQX', stock)] }],
        tickerClassifications: { ZZZQX: exact ? { kind: 'exact', stockPct: 100, bondPct: 0, cashPct: 0 } : { kind: 'simple', choice: 'stocks' } },
      }) as unknown as ScenarioDraft
    const on = (draft: ScenarioDraft) => ({ ...(dated(dip, 5) as object), draft }) as unknown as ModelAnswer
    const fall: WhatIfLeverV6 = { kind: 'stock-fall', ticker: 'ZZZQX', to: 'half' }
    const key = whatIfBundleKey([fall], BALANCES_YEAR, on(held(20_000, 40_000)))
    expect(whatIfBundleKey([fall], BALANCES_YEAR, on(held(20_000, 40_000)))).toBe(key)
    expect(whatIfBundleKey([fall], BALANCES_YEAR, on(held(40_000, 20_000)))).not.toBe(key)
    expect(whatIfBundleKey([fall], BALANCES_YEAR, on(held(20_000, 40_000, true)))).not.toBe(key)
  })

  it('the bundle key, the style lever (the reacting-spending plan’s U5): a hold figure the plan’s own run never reads moves the key under the same answer key, a style alone ignores the balances’ year, and a pending answer keys as the bare token', () => {
    const answer = dated(dip, 5)
    const style: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'rule', rule: { style: 'floor-and-ceiling', lowerShare: 0.15, upperShare: 0.2 } } }
    const none: WhatIfLeverV6 = { kind: 'spending-style', choice: { kind: 'none' } }
    // The plan keeps pace with inflation, so its built inputs carry no rule and no hold figure: an edit to the figure settles
    // under the same answer key (the store's same-input settle swaps the draft), yet the style's copy builds on it.
    const held = { ...(answer as object), draft: { ...dip, holdFigureReal: 40_000 } } as unknown as ModelAnswer
    if (held.kind !== 'date' || answer.kind !== 'date') throw new Error('[test setup] two date answers')
    expect(answerKey(held), '[test setup] the settled answer keeps its key').toBe(answerKey(answer))
    for (const bundle of [[style], [none], [style, { kind: 'aca-subsidy', enhanced: true } as WhatIfLeverV6]]) {
      const k = whatIfBundleKey(bundle, 2026, answer)
      expect(k.startsWith(`${canonicalIdentityToken(bundle)}|draft:`), 'the token, then the draft').toBe(true)
      expect(whatIfBundleKey(bundle, 2026, held), 'a hold figure the plan’s run never reads re-asks').not.toBe(k)
      expect(whatIfBundleKey(bundle, 2027, answer), 'the balances’ year is not the style’s to read').toBe(k)
      expect(whatIfBundleKey(bundle, 2026, { kind: 'pending' } as ModelAnswer), 'no committed draft, no draft part').toBe(canonicalIdentityToken(bundle))
      expect(whatIfRunFor(held, SEED, bundle, 2026, false).bundleKey).toBe(whatIfBundleKey(bundle, 2026, held))
    }
    // Beside a one-time lever, both parts ride, the clock's first.
    const both: readonly WhatIfLeverV6[] = [style, { kind: 'one-time-inflow', itemId: 'gift-1', op: 'leave-out' }]
    expect(whatIfBundleKey(both, 2026, answer)).toMatch(/\|balances:2026\|draft:/)
  })

  it('no final answer waits; an error answer and an incomplete one say so', () => {
    expect(whatIfRunFor({ ...(dated(dip, 5) as object), tier: 'provisional' } as ModelAnswer, SEED, [], BALANCES_YEAR, false).kind).toBe('waiting')
    expect(whatIfRunFor({ kind: 'pending' }, SEED, [], BALANCES_YEAR, false).kind).toBe('waiting')
    expect(whatIfRunFor({ kind: 'compute-error', reason: 'x' }, SEED, [], BALANCES_YEAR, false).kind).toBe('answer-error')
    expect(whatIfRunFor({ kind: 'inputs-incomplete' }, SEED, [], BALANCES_YEAR, false)).toMatchObject({ kind: 'withheld', reason: 'no-run' })
  })
})

// ---------------------------------------------------------------------------
// The slot runner
// ---------------------------------------------------------------------------

interface Deferred<T> {
  readonly promise: Promise<T>
  readonly resolve: (v: T) => void
}
function deferred<T>(): Deferred<T> {
  let resolve!: (v: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}
const flush = () => new Promise<void>((r) => setTimeout(r, 0))

/** A result whose reading names the request it answered: the full pass's survival is the bundle's stockWeight, so a
 *  rendered reading says which run it came from. */
function resultFor(req: EngineRunRequest): SimulationResult {
  return {
    headline: HEADLINE,
    seed: req.seed,
    distribution: { survivalFraction: req.params.stockWeight, ledgerRows: [{ t: 0 }], depletionYears: [] },
  } as unknown as SimulationResult
}

/** Three real lanes over a run the test settles by hand. */
function controlledLanes() {
  const calls: { req: EngineRunRequest; d: Deferred<LaneOutcome<SimulationResult>> }[] = []
  /** Every request that ever reached the engine, in order. */
  const sent: EngineRunRequest[] = []
  const group = createLaneGroup({ runsInWorker: () => true })
  const lane = () =>
    group.lane((req: EngineRunRequest) => {
      const d = deferred<LaneOutcome<SimulationResult>>()
      calls.push({ req, d })
      sent.push(req)
      return d.promise
    })
  const lanes: WhatIfSlotLanes = { many: lane(), steady: lane(), rough: lane() }
  /** Settle every call made so far, in order, with its own result. */
  const settleAll = async () => {
    for (const c of calls.splice(0)) c.d.resolve({ ok: true, value: resultFor(c.req) })
    await flush()
  }
  return { lanes, calls, sent, settleAll }
}

const manyOf = (view: ReturnType<typeof whatIfSlotView>) => {
  if (view.kind !== 'shown') throw new Error(`[test] not shown: ${view.kind}`)
  return view.many
}

describe('createWhatIfSlot — the one-key rule (insights 094 and 159)', () => {
  const answer = dated(dip, 5)
  const mix = (stockPct: number): WhatIfLeverV6 => ({ kind: 'mix', stockPct, bondPct: 100 - stockPct, cashPct: 0 })

  it('a result renders on its key, paired with the plan’s reading from the same answer', async () => {
    const { lanes, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toEqual({ kind: 'loading' })
    await settleAll()
    const many = manyOf(whatIfSlotView(slot.getSnapshot()))
    if (many.kind !== 'ready') throw new Error(`[test] ${many.kind}`)
    expect(many.updating).toBe(false)
    expect(many.value.whatIf).toEqual({ kind: 'offset', reading: offsetReading({ offsetYears: 5, survivalFraction: 0.4 }, DATE_SEARCH_PATHS.final), track: 'full' })
    expect(many.value.plan).toEqual(runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false)).plan)
  })

  it('a refusal drops a late result from an earlier key', async () => {
    const { lanes, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    slot.ask(answer, SEED, { bundle: [mix(40), { kind: 'stop-year', calendarYear: 1900 }], balancesYear: BALANCES_YEAR, keepRule: false })
    await settleAll() // the earlier run lands after the refusal
    expect(whatIfSlotView(slot.getSnapshot())).toMatchObject({ kind: 'refused', refusal: { kind: 'stop-year-outside-window' } })
  })

  it('the empty bundle moves the key: an earlier bundle’s result, landed or late, never shows under it', async () => {
    const { lanes, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    await settleAll() // landed and shown
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toMatchObject({ kind: 'ready', updating: false })
    slot.ask(answer, SEED, { bundle: [], balancesYear: BALANCES_YEAR, keepRule: false }) // the empty bundle: its own key, its own requests
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toEqual({ kind: 'loading' })
    await settleAll()
    const many = manyOf(whatIfSlotView(slot.getSnapshot()))
    if (many.kind !== 'ready' || many.value.whatIf.kind !== 'offset') throw new Error(`[test] ${many.kind}`)
    expect(many.value.whatIf.reading.survivalFraction).toBe(runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false)).many.params.stockWeight)
  })

  it('“back to the plan” on one lever moves the key: the two-lever result never shows under the one-lever bundle', async () => {
    const { lanes, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    const regime: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
    slot.ask(answer, SEED, { bundle: [mix(40), regime], balancesYear: BALANCES_YEAR, keepRule: false })
    await settleAll()
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false }) // back to the plan on the regime
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toEqual({ kind: 'loading' })
    await settleAll()
    const snap = slot.getSnapshot()
    expect(snap.run.kind === 'run' && snap.many?.key).toBe(snap.run.key)
  })

  it('a lever pulled and put back while its run is in flight renders the put-back run, never the pulled one', async () => {
    const { lanes, sent, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    const regime: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
    slot.ask(answer, SEED, { bundle: [mix(40), regime], balancesYear: BALANCES_YEAR, keepRule: false }) // in flight
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false }) // the regime pulled: queued behind the in-flight run
    slot.ask(answer, SEED, { bundle: [mix(40), regime], balancesYear: BALANCES_YEAR, keepRule: false }) // put back while the pulled run is still queued
    await settleAll()
    await settleAll()
    // The pulled bundle's run never reached the engine: the put-back request superseded it on the lane.
    const pulledMany = runOf(whatIfRunFor(answer, SEED, [mix(40)], BALANCES_YEAR, false)).many
    expect(sent.some((r) => canonicalIdentityToken(r) === canonicalIdentityToken(pulledMany))).toBe(false)
    const snap = slot.getSnapshot()
    expect(snap.run.kind === 'run' && snap.many?.key).toBe(runOf(whatIfRunFor(answer, SEED, [mix(40), regime], BALANCES_YEAR, false)).key)
    const many = manyOf(whatIfSlotView(snap))
    if (many.kind !== 'ready') throw new Error(`[test] ${many.kind}`)
    expect(many.updating).toBe(false)
    if (many.value.whatIf.kind !== 'offset') throw new Error('[test]')
    expect(many.value.whatIf.reading.survivalFraction).toBe(0.4)
  })

  it('a stale resolve is held: an older answer’s result never renders as current, only marked as updating for the same bundle', async () => {
    const { lanes, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    // A newer answer is being worked out (provisional): no request, the older run still in flight.
    slot.ask({ ...(dated(dip, 5, 'lifestyle', 'k2') as object), tier: 'provisional' } as ModelAnswer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    await settleAll()
    const held = manyOf(whatIfSlotView(slot.getSnapshot()))
    expect(held).toMatchObject({ kind: 'ready', updating: true, answerKey: 'date:final:k1' })
    // Under another bundle the older result does not render at all.
    slot.ask({ ...(dated(dip, 5, 'lifestyle', 'k2') as object), tier: 'provisional' } as ModelAnswer, SEED, { bundle: [mix(60)], balancesYear: BALANCES_YEAR, keepRule: false })
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toEqual({ kind: 'loading' })
    // The newer answer's own run lands as current.
    slot.ask(dated(dip, 5, 'lifestyle', 'k2'), SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    await settleAll()
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toMatchObject({ kind: 'ready', updating: false, answerKey: 'date:final:k2' })
  })

  it('every ask with a runnable state sends its requests, even when the bundle is what is shown', async () => {
    const { lanes, calls, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    await settleAll()
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    expect(calls.length).toBe(3)
  })

  it('a same-bundle retry of a failed run shows the run working, never the failure it retries, until it lands', async () => {
    const { lanes, calls, settleAll } = controlledLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false })
    for (const c of calls.splice(0)) c.d.resolve({ ok: false, reason: 'stub' })
    await flush()
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toEqual({ kind: 'error' })
    slot.ask(answer, SEED, { bundle: [mix(40)], balancesYear: BALANCES_YEAR, keepRule: false }) // the same key again: Refresh over the error
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toEqual({ kind: 'loading' })
    await settleAll()
    expect(manyOf(whatIfSlotView(slot.getSnapshot()))).toMatchObject({ kind: 'ready', updating: false })
  })
})

describe('createWhatIfSlot — its lanes call only engine.run, and a reset reaches the lane unwrapped', () => {
  beforeEach(() => {
    for (const fn of Object.values(h)) fn.mockReset()
  })

  it('no bundle starts a solve, a date search, a reset or an epoch move', async () => {
    h.run.mockResolvedValue({ kind: 'calm-error', reason: 'stub' })
    const slot = createWhatIfSlot()
    slot.ask(dated(dip, 5), SEED, { bundle: [{ kind: 'stop-year', calendarYear: dip.startCalendarYear + 2 }, { kind: 'mix', stockPct: 50, bondPct: 50, cashPct: 0 }], balancesYear: BALANCES_YEAR, keepRule: false })
    await flush()
    await flush()
    expect(h.run).toHaveBeenCalledTimes(3)
    for (const other of [h.runDateSearch, h.runSolve, h.runSpendSolve, h.runTwoArm, h.setLatestEpoch, h.setLatestSpendEpoch, h.reset]) {
      expect(other).not.toHaveBeenCalled()
    }
  })

  it('a store reset under a what-if run re-sends it, never a calm error', async () => {
    let first = true
    h.run.mockImplementation(async () => {
      if (first) {
        first = false
        throw new EngineResetError()
      }
      return { kind: 'calm-error', reason: 'second call reached' }
    })
    const slot = createWhatIfSlot({
      many: (await import('@store/runLanes')).engineRunLane(),
      steady: (await import('@store/runLanes')).engineRunLane(),
      rough: (await import('@store/runLanes')).engineRunLane(),
    })
    slot.ask(dated(dip, 5), SEED, { bundle: [], balancesYear: BALANCES_YEAR, keepRule: false })
    for (let i = 0; i < 5; i++) await flush()
    // The many lane's first call was killed by the reset and re-sent: four calls in all, and its part is the second
    // call's own answer (here a calm error from the stub), never the reset.
    expect(h.run).toHaveBeenCalledTimes(4)
  })
})

describe('createCopySlot — a still-working run that carries the style is read both ways', () => {
  // The walked couple's recorded shares with work stopping in 2033 (`styledAnswers.ts`): 77.8% as entered, 85.6% with Guardrails.
  const { answer } = STYLED_WORKING.sooner
  const FACTS = { style: 'guardrails', futures: 16_000 } as unknown as SpendingRuleFacts
  const landed = async (over: { readonly distribution?: object; readonly ruleSummary?: object }) => {
    const { lanes, calls } = controlledLanes()
    const a = answer as Extract<ModelAnswer, { kind: 'date' }>
    const bases = copyBasesFor(a, { ok: true, draft: a.draft }, true)
    const lane = styleLaneFor(a, 'headline')
    if (bases.kind !== 'bases' || lane === undefined) throw new Error('[test setup] no bases or no lane')
    const { ring } = bases
    // The run as the two bases make it: its many-futures run the ring's, its rows the entered year's, with a lane at 2033.
    const run: WhatIfRun = { ...runOf(whatIfRunFor(answer, 1, [], BALANCES_YEAR, true)), many: { params: ring.params, seed: 1 }, track: ring.track, offsetYears: ring.stopOffsetYears!, rule: lane }
    const group = createLaneGroup({ runsInWorker: () => true })
    const ruleRows = { distribution: { ledgerRows: [{ t: 0 }], depletionYears: [], terminalValuesReal: [] } } as unknown as SimulationResult
    const ruleLane = () => group.lane(() => Promise.resolve({ ok: true as const, value: ruleRows }))
    const slot = createCopySlot({ ...lanes, ruleSteady: ruleLane(), ruleRough: ruleLane() }, () => run)
    slot.ask(answer, 1, undefined)
    const many = calls.filter((c) => c.req.params.paths > 1)
    for (const c of calls) {
      const base = resultFor(c.req)
      c.d.resolve({ ok: true, value: { ...base, ...over, distribution: { ...base.distribution, survivalFraction: 0.778125, terminalValuesReal: [900_000, 900_000], ...over.distribution } } as unknown as SimulationResult })
    }
    await flush()
    await flush()
    const view = whatIfSlotView(slot.getSnapshot())
    if (view.kind !== 'shown' || view.many.kind !== 'ready') throw new Error('[test] the run did not land')
    return { pair: view.many.value, sent: many.length, view }
  }
  // All retired, the engine's own words for the same pass: a count the date search's statistic does not give.
  const summary = { kind: 'read', style: 'guardrails', headline: { xOfTen: { value: 10 }, outcomeState: 'over-funded' }, facts: FACTS }

  it('both counts come from the one run, at the ring’s year, with the style’s own facts and no balance figure', async () => {
    const { pair, sent } = await landed({ distribution: { rule: { style: 'guardrails', survivalFraction: 0.8559375 } }, ruleSummary: summary })
    expect(sent, 'one many-futures run').toBe(1)
    if (pair.ruled?.kind !== 'read') throw new Error('[test] no reading with the style')
    expect([readingCount(pair.ruled.reading)?.n, readingCount(pair.whatIf)?.n]).toEqual([9, 8])
    expect(pair.ruled.reading.reading).toMatchObject({ offsetYears: 7, survivalFraction: 0.8559375 })
    expect(pair.ruled.facts).toBe(FACTS)
    expect(Object.keys(pair).sort()).toEqual(['plan', 'ruled', 'whatIf'])
    expect(Object.keys(pair.ruled).sort()).toEqual(['facts', 'kind', 'reading'])
    expect(JSON.stringify(pair)).not.toMatch(/900000|terminal|over-funded/)
  })

  it('the survivor’s share comes from the same run, at the ring’s year (Probability’s what-if half reads its row from it); a run with none carries none', async () => {
    const survivorConditioned = { survivalFraction: 0.75, survivorPhasePaths: 15_500, incomeStepDownMonthlyReal: 1_000, incomeBeforeStepMonthlyReal: 4_000, incomeAfterStepMonthlyReal: 3_000, spendingBasis: { survivorMonthlyReal: 5_000, coupleMonthlyReal: 6_500, steady: true } }
    const { pair } = await landed({ distribution: { survivorConditioned } })
    expect(pair.survivor).toMatchObject({ offsetYears: 7, futures: 15_500, lifestyle: { offsetYears: 7, survivalFraction: 0.75 }, incomeStepDownMonthlyReal: 1_000 })
    expect((await landed({})).pair).not.toHaveProperty('survivor')
  })

  it('a style whose pass failed is unread, and a run that carried none says nothing of one', async () => {
    const failed = await landed({ distribution: { rule: { unread: true, style: 'guardrails', reason: 'planted' } }, ruleSummary: { kind: 'unread', style: 'guardrails', reason: 'planted' } })
    expect(failed.pair.ruled).toEqual({ kind: 'unread', style: 'guardrails' })
    expect(readingCount(failed.pair.whatIf)?.n, 'the count as entered stands').toBe(8)
    expect((await landed({})).pair).not.toHaveProperty('ruled')
    expect(ruledOffset(resultFor({ params: { stockWeight: 0.6 }, seed: 1 } as unknown as EngineRunRequest), 7)).toBeUndefined()
  })

  it('the lane’s rows carry the lane’s own stop year, the table’s rows the table’s', async () => {
    const { view } = await landed({})
    if (view.steady.kind !== 'ready' || view.rule?.steady.kind !== 'ready' || view.rule.rough.kind !== 'ready') throw new Error('[test] the rows did not land')
    expect(view.steady.value.meta.stopYear).toBe(2035)
    for (const part of [view.rule.steady.value, view.rule.rough.value]) expect(part).toMatchObject({ kind: 'rows', meta: { stopYear: 2033 } })
  })
})

describe('the health line’s plan side (asked only where the bundle tries the subsidy rules)', () => {
  const ACA: WhatIfLeverV6 = { kind: 'aca-subsidy', enhanced: true }
  const MIX: WhatIfLeverV6 = { kind: 'mix', stockPct: 40, bondPct: 60, cashPct: 0 }
  /** A tax surface whose per-future totals are `totals` (premiums and Medicare split unevenly, so a sum of the parts'
   *  medians would read differently from the median of the totals). */
  const taxAwareOf = (totals: readonly number[]) => ({
    lifetimeNetPremiumReal: totals.map((t, i) => (i % 2 === 0 ? t * 0.9 : t * 0.1)),
    lifetimeMedicareCostReal: totals.map((t, i) => (i % 2 === 0 ? t * 0.1 : t * 0.9)),
  })

  it('a bundle that leaves the rules alone carries no plan side, on either route', () => {
    expect(runOf(whatIfRunFor(dated(dip, 5), SEED, [MIX], BALANCES_YEAR, false)).health).toBeUndefined()
    expect(runOf(whatIfRunFor(spine(DEV_SEEDS.retired), SEED, [MIX], BALANCES_YEAR, false)).health).toBeUndefined()
  })

  it('working: the plan’s own candidate at its base offset on the plan’s seed, the empty bundle’s own compile', () => {
    const answer = dated(dip, 5)
    const run = runOf(whatIfRunFor(answer, SEED, [ACA, { kind: 'stop-year', calendarYear: dip.startCalendarYear + 7 }], BALANCES_YEAR, false))
    expect(run.health).toEqual({ kind: 'run', planRun: { params: planParams(answer), seed: SEED } })
    expect(run.health?.kind === 'run' && run.health.planRun.params).toEqual(runOf(whatIfRunFor(answer, SEED, [], BALANCES_YEAR, false)).many.params)
  })

  it('all retired: the committed run’s own figure, the median of each future’s total, with no run', () => {
    const totals = [100, 400, 200, 300, 900]
    const answer = { ...spine(DEV_SEEDS.retired), result: { headline: HEADLINE, seed: SEED, distribution: { taxAware: taxAwareOf(totals) } } } as unknown as ModelAnswer
    expect(runOf(whatIfRunFor(answer, SEED, [ACA], BALANCES_YEAR, false)).health).toEqual({ kind: 'known', plan: 300 })
    // A committed run with no tax surfaces has no figure: undefined, never a guess.
    expect(runOf(whatIfRunFor(spine(DEV_SEEDS.retired), SEED, [ACA], BALANCES_YEAR, false)).health).toEqual({ kind: 'known', plan: undefined })
  })

  /** Four lanes whose results carry a tax surface: the plan run's totals centre on 500, every other run's on 300. */
  function healthLanes(withPlan = true) {
    const calls: { lane: string; req: EngineRunRequest; d: Deferred<LaneOutcome<SimulationResult>> }[] = []
    const group = createLaneGroup({ runsInWorker: () => true })
    const lane = (name: string) =>
      group.lane((req: EngineRunRequest) => {
        const d = deferred<LaneOutcome<SimulationResult>>()
        calls.push({ lane: name, req, d })
        return d.promise
      })
    const lanes: WhatIfSlotLanes = { many: lane('many'), steady: lane('steady'), rough: lane('rough'), ...(withPlan ? { plan: lane('plan') } : {}) }
    const settle = async (which: (name: string) => boolean) => {
      for (const c of calls.filter((x) => which(x.lane))) {
        const centre = c.lane === 'plan' ? 500 : 300
        const result = resultFor(c.req)
        c.d.resolve({ ok: true, value: { ...result, distribution: { ...result.distribution, taxAware: taxAwareOf([centre - 50, centre, centre + 50]) } } as unknown as SimulationResult })
      }
      await flush()
    }
    return { lanes, calls, settle }
  }
  const shown = (slot: ReturnType<typeof createWhatIfSlot>) => {
    const v = whatIfSlotView(slot.getSnapshot())
    if (v.kind !== 'shown') throw new Error(`[test] ${v.kind}`)
    return v
  }

  it('working: the plan side runs on its own lane, the ring never waits for it, and both land on the slot’s key', async () => {
    const answer = dated(dip, 5)
    const { lanes, calls, settle } = healthLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [ACA], balancesYear: BALANCES_YEAR, keepRule: false })
    const planCall = calls.find((c) => c.lane === 'plan')
    expect(planCall?.req).toEqual({ params: planParams(answer), seed: SEED })
    await settle((l) => l === 'many')
    const early = shown(slot)
    expect(early.many.kind === 'ready' && early.many.value.whatIfHealthReal).toBe(300)
    expect(early.planHealth).toEqual({ kind: 'loading' })
    await settle((l) => l === 'plan')
    expect(shown(slot).planHealth).toEqual({ kind: 'ready', value: 500, answerKey: answerKey(answer as Extract<ModelAnswer, { kind: 'date' }>), updating: false })
  })

  it('all retired: the plan side lands at once, no plan run; a slot with no plan lane asks for none', async () => {
    const totals = [100, 400, 200]
    const answer = { ...spine(DEV_SEEDS.retired), result: { headline: HEADLINE, seed: SEED, distribution: { taxAware: taxAwareOf(totals) } } } as unknown as ModelAnswer
    const { lanes, calls } = healthLanes()
    const slot = createWhatIfSlot(lanes)
    slot.ask(answer, SEED, { bundle: [ACA], balancesYear: BALANCES_YEAR, keepRule: false })
    expect(calls.map((c) => c.lane).sort()).toEqual(['many', 'rough', 'steady'])
    expect(shown(slot).planHealth).toMatchObject({ kind: 'ready', value: 200, updating: false })
    const three = healthLanes(false)
    const bare = createWhatIfSlot(three.lanes)
    bare.ask(dated(dip, 5), SEED, { bundle: [ACA], balancesYear: BALANCES_YEAR, keepRule: false })
    expect(three.calls.map((c) => c.lane).sort()).toEqual(['many', 'rough', 'steady'])
    expect(shown(bare).planHealth).toEqual({ kind: 'loading' })
  })
})
