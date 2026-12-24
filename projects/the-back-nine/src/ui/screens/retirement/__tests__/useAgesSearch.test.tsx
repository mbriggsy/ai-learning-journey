// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { runEngine } from '@engine/engineProtocol'
import { fromWire } from '@engine/engineWire'
import { buildSpineParams } from '@intake/intakeMap'
import type { MemoryModelSnapshot } from '@store/memoryModel'
import type { RunPool } from '@store/runPool'
import { RunPoolClosed } from '@store/runPool'
import { DEV_SEEDS } from '../../../devSeeds'
import { useAgesSearch } from '../useAgesSearch'

const DRAFT = DEV_SEEDS['retired']!
const answerOn = (inputKey: string) => ({ kind: 'headline', tier: 'final', inputKey, draft: DRAFT, result: { seed: DRAFT.seed } }) as never
const snap = (refiguring = false) => ({ draft: DRAFT, refiguring }) as unknown as MemoryModelSnapshot

/** A pool that reports one finished run and then waits until it is closed. */
function heldPool() {
  const seen = { closed: 0, made: 0 }
  const newPool = (): RunPool => {
    seen.made += 1
    let reject: (e: Error) => void = () => {}
    return {
      run: (_tasks, _read, onEach) =>
        new Promise((_res, rej) => {
          reject = rej
          onEach?.(1)
        }),
      close: () => {
        seen.closed += 1
        reject(new RunPoolClosed('ended'))
      },
    }
  }
  return { seen, newPool }
}
const mount = (newPool: () => RunPool | null) =>
  renderHook((p: { key: string; refiguring: boolean }) => useAgesSearch({ answer: answerOn(p.key), snapshot: snap(p.refiguring), balancesYear: 2026, planClockYears: 0, newPool }), { initialProps: { key: 'a', refiguring: false } })

describe('the search’s life', () => {
  it('runs nothing until it is pressed, shows its progress, and Cancel leaves no answer', async () => {
    const { seen, newPool } = heldPool()
    const h = mount(newPool)
    expect([h.result.current.state.kind, seen.made]).toEqual(['idle', 0])
    await act(async () => h.result.current.start())
    expect(h.result.current.state).toEqual({ kind: 'running', progress: { stage: 'first-look', done: 1, of: 30 } })
    await act(async () => h.result.current.cancel())
    expect([h.result.current.state.kind, seen.closed]).toEqual(['idle', 1])
  })

  it('an edit in the middle, a new answer and the shell’s end each stop it, and the old plan’s search never comes back', async () => {
    for (const how of ['edit', 'answer', 'unmount'] as const) {
      const { seen, newPool } = heldPool()
      const h = mount(newPool)
      await act(async () => h.result.current.start())
      if (how === 'unmount') {
        h.unmount()
        expect(seen.closed, how).toBe(1)
        continue
      }
      await act(async () => h.rerender(how === 'edit' ? { key: 'a', refiguring: true } : { key: 'b', refiguring: false }))
      expect([h.result.current.state.kind, seen.closed], how).toEqual([how === 'edit' ? 'waiting' : 'idle', 1])
      await act(async () => h.rerender({ key: 'a', refiguring: false }))
      expect(h.result.current.state.kind, `${how}: back on the first plan`).toBe('idle')
    }
  })

  it('a finished search keeps its answer on its own plan alone, and ends its workers', async () => {
    // Five pairs, each run cut to a handful of futures: only that the result lands, and where.
    const few = DEV_SEEDS['order']!
    let closed = 0
    const pool = (): RunPool => ({
      run: async (tasks, read, onEach) =>
        tasks.map((t, i) => {
          const { params, seed, options } = t()
          const got = read(runEngine({ ...params, paths: Math.min(params.paths, 20) }, seed, options), i)
          onEach?.(i + 1)
          return got
        }),
      close: () => (closed += 1),
    })
    const result = fromWire(runEngine({ ...buildSpineParams(few)!, paths: 20 }, few.seed!, {}))
    if (!result.ok) throw new Error('[test setup] the plan runs')
    const answer = (inputKey: string) => ({ kind: 'headline', tier: 'final', inputKey, draft: few, result: result.result }) as never
    const h = renderHook((p: { key: string }) => useAgesSearch({ answer: answer(p.key), snapshot: { draft: few, refiguring: false } as never, balancesYear: 2026, planClockYears: 0, newPool: pool }), { initialProps: { key: 'a' } })
    await act(async () => h.result.current.start())
    await waitFor(() => expect(h.result.current.state.kind).toBe('done'))
    expect(closed).toBe(1)
    h.rerender({ key: 'b' })
    expect(h.result.current.state.kind, 'another plan never shows it').toBe('idle')
  })

  it('a lost worker says so, no worker at all says that, and neither is a result', async () => {
    const lost = mount(() => ({ run: () => Promise.reject(new RunPoolClosed('died')), close: () => {} }))
    await act(async () => lost.result.current.start())
    expect(lost.result.current.state.kind).toBe('failed')
    const none = mount(() => null)
    await act(async () => none.result.current.start())
    expect(none.result.current.state.kind).toBe('unavailable')
    const broken = mount(() => {
      throw new Error('no worker')
    })
    await act(async () => broken.result.current.start())
    expect(broken.result.current.state.kind).toBe('failed')
  })
})
