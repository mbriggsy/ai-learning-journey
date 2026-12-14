// @vitest-environment jsdom
/**
 * Gap 9's U7, pass 3's reserve memory (`useSlotRun`'s `heldRules`; the six-lens review's T5, W3, reserves S3): every rule
 * reading a side lands under its pick is kept, so a reading held in flight from an older, wider bundle never leaves the
 * caption's reserve narrower after the next landing. Driven through the real hook over held lanes, each answered by the
 * engine's own run of the request it was asked (the review's probe): a landing adds its reading, a re-render adds nothing,
 * an older reading survives a newer landing, and a new pick starts empty.
 */
import { createElement, StrictMode, type ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { buildSpineParams } from '@intake/intakeMap'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import type { WhatIfLeverV6 } from '@shared/model'
import { DEV_SEEDS } from '../../devSeeds'
import { useSlotRun } from '../useWhatIf'
import type { WhatIfSlotLanes } from '../whatIfRun'

const FC = DEV_SEEDS.floorceiling
const planRun = () => {
  const p = buildSpineParams(FC)
  if (p === null || p === undefined) throw new Error('[test] no params')
  const w = fromWire(runEngine(p, FC.seed!, { survivorConditioned: true }))
  if (!w.ok) throw new Error(w.reason)
  return w.result
}
const SNAP = { draft: FC, answer: { kind: 'headline', tier: 'final', draft: FC, inputKey: 'k', result: planRun() } as unknown as ModelAnswer, solve: { kind: 'idle' }, spend: { kind: 'idle' }, refiguring: false, runningInWorker: false } as unknown as MemoryModelSnapshot

/** Held many-lane requests, each answered with the engine's own run of its params. */
function heldLanes() {
  const waiting: { req: { params: unknown; seed: number }; resolve: (r: unknown) => void }[] = []
  const rows = { request: () => Promise.resolve({ kind: 'ok', value: { distribution: { ledgerRows: [] } } }) }
  const lanes = { many: { request: (r: { params: unknown; seed: number }) => new Promise((resolve) => waiting.push({ req: r, resolve })) }, steady: rows, rough: rows } as unknown as WhatIfSlotLanes
  const land = () =>
    act(async () => {
      for (const w of waiting.splice(0)) {
        const out = fromWire(runEngine(w.req.params as never, w.req.seed, { survivorConditioned: true }))
        w.resolve(out.ok ? { kind: 'ok', value: out.result } : { kind: 'error', reason: 'x' })
      }
    })
  return { lanes, land }
}
const spend = (n: number) => ({ kind: 'spending', op: 'total', annualSpendingReal: n }) as unknown as WhatIfLeverV6

describe('useSlotRun keeps every rule reading its pick has landed, and only those', () => {
  it('a landing adds its reading once; an older, wider reading survives a newer landing; a new pick starts empty', async () => {
    const { lanes, land } = heldLanes()
    type Props = { shown: readonly WhatIfLeverV6[]; tag: string }
    const { result, rerender } = renderHook((p: Props) => useSlotRun({ snapshot: SNAP, lanes, shown: p.shown, tag: p.tag, balancesYear: 2026, keepRule: true }), {
      initialProps: { shown: [spend(150_000)], tag: 'new' },
      wrapper: ({ children }: { children: ReactNode }) => createElement(StrictMode, null, children),
    })
    // Each held reading named by the plan's living spending it read: its pick's, or where the pick ran out (the run-out
    // population council, 2026-12-13: no level), the plan in the funded years its count met a limit in.
    const plans = () => result.current.heldRules.map((f) => (f.deepest === undefined ? undefined : f.deepest.ranOut === true ? f.deepest.limit?.couple?.planHigh : f.deepest.planLiving))
    expect(result.current.heldRules, 'nothing landed yet').toEqual([])
    await land()
    expect(result.current.heldRules).toHaveLength(1)
    const wide = plans()[0]!
    expect(wide, '[test setup] a six-figure plan').toBeGreaterThan(99_999)
    rerender({ shown: [spend(150_000)], tag: 'new' })
    expect(result.current.heldRules, 'a re-render adds nothing').toHaveLength(1)
    // A narrower bundle in the same pick: in flight the older reading is still held, and after its own landing both are.
    rerender({ shown: [spend(60_000)], tag: 'new' })
    expect(plans()).toEqual([wide])
    await land()
    expect(result.current.heldRules).toHaveLength(2)
    expect(plans()[0], 'the older, wider reading is kept through the newer landing').toBe(wide)
    expect(plans()[1]!).toBeLessThan(99_999)
    // Another pick (with its own bundle, as a kept what-if brings): nothing from the first carries over, from its first
    // render on.
    rerender({ shown: [spend(70_000)], tag: 'kept:k1' })
    expect(result.current.heldRules, 'a new pick starts empty').toEqual([])
    await land()
    expect(result.current.heldRules).toHaveLength(1)
    expect(plans()[0]!).toBeLessThan(wide)
  })
})
