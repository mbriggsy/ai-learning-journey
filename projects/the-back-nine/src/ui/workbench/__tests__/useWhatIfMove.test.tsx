// @vitest-environment jsdom
// First: the clock is a day in the seeds' own year before any module that reads it loads.
import '@ui/__tests__/pinSeedClock'
import { createElement, StrictMode, useSyncExternalStore, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { buildSpineParams } from '@intake/intakeMap'
import { applyBundle } from '@intake/whatIf'
import type { SimulationParams, WhatIfLeverV6 } from '@shared/model'
import type { ModelAnswer, ScenarioDraft } from '@store/memoryModel'
import { DEV_SEEDS } from '../../devSeeds'
import { movedToYear } from '../../planMove'
import { profileStore } from '../../screens/profile/__tests__/profileStore'
import { useWhatIf } from '../useWhatIf'
import type { WhatIfSlotLanes } from '../whatIfRun'

/**
 * A what-if open in the tray while the balances drawer moves the plan to the next year (`useWhatIf.ts`' header; the review
 * of "Fresh balances", 2026-12-23, finding 3): its years stay the calendar years he chose, the run is asked for them and on
 * the moved plan alone, and a kept what-if open on the left still reads as the one in the list.
 */
const LINE = { id: 'boat', category: 'other', label: 'Boat', annualAmountReal: 7_000, tier: 'discretionary' } as const
/** "Convert $20,000 a year from 2028 for 5 years", and "add a boat from 2029 to 2031": as chosen on a plan of `first`. */
const roth = (first: number): WhatIfLeverV6 => ({ kind: 'roth', conversion: { kind: 'plan', plan: { annualAmountReal: 20_000, startYearOffset: 2028 - first, years: 5 } } })
const boat = (first: number): WhatIfLeverV6 => ({ kind: 'spending', op: 'add', line: { ...LINE, startYear: 2029 - first, endYear: 2031 - first } })
const PLAN: ScenarioDraft = {
  ...DEV_SEEDS.budget,
  keptWhatIfs: [
    { id: 'k1', name: 'Convert from 2028', levers: [roth(2026)] },
    { id: 'k2', name: 'A boat', levers: [boat(2026)] },
  ],
}

function open(plan: ScenarioDraft) {
  const { model } = profileStore(plan)
  const asked: SimulationParams[] = []
  const never = { request: () => new Promise<never>(() => {}) }
  const many = {
    request: (r: { readonly params: SimulationParams }) => {
      asked.push(r.params)
      return new Promise<never>(() => {})
    },
  }
  const lanes = { many, steady: never, rough: never } as unknown as WhatIfSlotLanes
  // The committed answer: the plan as it was until the store has worked the moved one out.
  const answerFor = (draft: ScenarioDraft) =>
    ({ kind: 'headline', tier: 'final', draft, inputKey: `k${draft.startCalendarYear}`, result: { headline: { xOfTen: { value: 7, marginToEdge: 0.1 }, outcomeState: 'borderline', stateMarginToEdge: 0.1 }, seed: draft.seed, distribution: { terminalValuesReal: [] } } }) as unknown as ModelAnswer
  const hook = renderHook(
    ({ answer }: { readonly answer: ModelAnswer }) => {
      const snap = useSyncExternalStore(model.subscribe, model.getSnapshot)
      return useWhatIf({ snapshot: { ...snap, answer }, model, lanes, balancesYear: 2026 })
    },
    { initialProps: { answer: answerFor(model.getSnapshot().draft) }, wrapper: ({ children }: { readonly children: ReactNode }) => createElement(StrictMode, null, children) },
  )
  return {
    model,
    asked,
    now: () => hook.result.current,
    /** The drawer's Save, with the look-back income the moved plan asks for filled in. */
    move: () =>
      act(() =>
        model.update((d) => {
          const moved = movedToYear(d, 2027, 'drawer')
          return { ...moved, health: { ...moved.health, irmaaMagiSeed: [80_000, 75_000] as const } }
        }),
      ),
    answered: () => hook.rerender({ answer: answerFor(model.getSnapshot().draft) }),
  }
}

describe('the plan moves to 2027 under a what-if', () => {
  it('[non-vacuity] the plan is a retired couple’s of 2026, so a line’s years count from its first year', () => {
    expect([PLAN.startCalendarYear, ...PLAN.people.map((p) => p.workStatus)]).toEqual([2026, 'retired', 'retired'])
  })

  it('a Roth plan already run and a line still waiting for Refresh both keep their calendar years, and Refresh sends them so', () => {
    const t = open(PLAN)
    act(() => t.now().setLever('roth', roth(2026)))
    act(() => t.now().refresh())
    act(() => t.now().setLever('add:boat', boat(2026)))
    expect([t.now().own, t.now().pending.length], '[test setup] one run, one waiting').toEqual([[roth(2026)], 2])
    t.move()
    expect(t.now().own).toEqual([roth(2027)])
    expect(t.now().pending).toEqual([roth(2027), boat(2027)])
    expect(t.now().held, 'still his unkept work').toBe(true)
    act(() => t.now().refresh())
    expect(t.now().own).toEqual([roth(2027), boat(2027)])
  })

  it('no run is asked until the answer is for the moved plan; then it is asked for the years he chose, on that plan', () => {
    const t = open(PLAN)
    act(() => t.now().setPending([roth(2026), boat(2026)]))
    act(() => t.now().refresh())
    const before = t.asked.length
    expect(before, '[non-vacuity] Refresh asks').toBeGreaterThan(0)
    t.move()
    expect(t.asked.length, 'the moved bundle never runs on the plan as it was').toBe(before)
    t.answered()
    expect(t.asked.length).toBeGreaterThan(before)
    const wanted = applyBundle(t.model.getSnapshot().draft, [roth(2027), boat(2027)], 2026)
    if (!wanted.ok) throw new Error('[test setup] the bundle applies')
    const { budget, annualSpendingReal, overlay } = buildSpineParams(wanted.draft)!
    expect(t.asked.at(-1)).toMatchObject({ budget, annualSpendingReal, overlay: { startCalendarYear: 2027, conversions: overlay!.conversions } })
  })

  it('an added purchase keeps its calendar year: one in 2031 runs on the moved plan in 2031, one in 2026 is refused and never asked', () => {
    const buy = (year: number): WhatIfLeverV6 => ({ kind: 'new-purchase', purchase: { id: `p-${year}`, name: 'New car', year, amount: 40_000 } })
    const t = open(PLAN)
    act(() => t.now().setPending([buy(2031)]))
    act(() => t.now().refresh())
    expect(t.asked.at(-1)!.purchasesReal!.indexOf(40_000), '[test setup] 2031 less 2026').toBe(5)
    t.move()
    expect(t.now().own).toEqual([buy(2031)])
    t.answered()
    expect(t.asked.at(-1)!.purchasesReal!.indexOf(40_000), '2031 less 2027').toBe(4)

    const old = open(PLAN)
    act(() => old.now().setPending([buy(2026)]))
    act(() => old.now().refresh())
    const before = old.asked.length
    expect(before, '[non-vacuity] it ran on the plan of 2026').toBeGreaterThan(0)
    old.move()
    old.answered()
    expect(old.now().own).toEqual([buy(2026)])
    expect(old.asked.length, 'refused, so nothing is asked').toBe(before)
  })

  it('a later stop, with when Retirement expenses start, counts from the first stop: it moves as it is', () => {
    const later: WhatIfLeverV6 = { kind: 'later-stop', choice: { kind: 'later', laterStop: { personIndex: 0, years: 3, payReal: 15_000, coversBoth: true, spendingStarts: 'first-stop' } } }
    const t = open({ ...DEV_SEEDS.datetwostops, startCalendarYear: 2026 })
    act(() => t.now().setPending([later]))
    act(() => t.now().refresh())
    expect(t.now().own, '[test setup] it is the one run').toEqual([later])
    t.move()
    expect(t.model.getSnapshot().draft.startCalendarYear).toBe(2027)
    expect([t.now().own, t.now().pending]).toEqual([[later], [later]])
  })

  it.each([
    ['k1', [roth(2027)]],
    ['k2', [boat(2027)]],
  ] as const)('a kept one open on the left (%s) moves as its copy in the list did, so it reads unchanged and nothing is unkept', (id, levers) => {
    const t = open(PLAN)
    act(() => t.now().openKept(PLAN.keptWhatIfs!.find((k) => k.id === id)!))
    expect(t.now().changedFromKept, '[test setup] opened as kept').toBe(false)
    t.move()
    expect(t.model.getSnapshot().draft.keptWhatIfs!.find((k) => k.id === id)!.levers).toEqual(levers)
    expect(t.now().own).toEqual(levers)
    expect([t.now().changedFromKept, t.now().held]).toEqual([false, false])
  })
})
