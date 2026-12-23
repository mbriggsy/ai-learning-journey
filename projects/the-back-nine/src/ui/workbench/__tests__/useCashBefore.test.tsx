// @vitest-environment jsdom
/** The one ask per final answer (`useCashBefore.ts`): only while the page is open, kept on the way back, asked again after a stop. */
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { DatesOutcome, MemoryModelSnapshot, SearchBeside } from '@store/memoryModel'
import { copy } from '../../copy'
import { DEV_SEEDS } from '../../devSeeds'
import { useCashBefore } from '../useCashBefore'

const none = { kind: 'no-date-in-window', nonMonotoneOffsets: [], curve: [] }
const outcome = { kind: 'dates', floor: none, lifestyle: none, tier: 'final', windowTopYears: 10, seed: 7 } as unknown as DatesOutcome
const snap = (inputKey: string, over: Partial<MemoryModelSnapshot> = {}): MemoryModelSnapshot =>
  ({ draft: DEV_SEEDS.dateborder, answer: { kind: 'date', outcome, tier: 'final', draft: DEV_SEEDS.dateborder, inputKey }, refiguring: false, solve: { kind: 'idle' }, ...over }) as unknown as MemoryModelSnapshot

function setup(first: { s: MemoryModelSnapshot; open: boolean }) {
  const pending: ((r: SearchBeside) => void)[] = []
  const searchDateBeside = vi.fn(() => new Promise<SearchBeside>((resolve) => pending.push(resolve)))
  const model = { searchDateBeside }
  const hook = renderHook(({ s, open }: { s: MemoryModelSnapshot; open: boolean }) => useCashBefore(model, s, open), { initialProps: first })
  const land = async (r: SearchBeside, i = pending.length - 1) => act(async () => pending[i]!(r))
  return { ...hook, searchDateBeside, land }
}

describe('useCashBefore', () => {
  it('asks nothing while the page is closed or the plan is still being worked out, once when it opens, and never again on the way back', async () => {
    const h = setup({ s: snap('a'), open: false })
    expect([h.result.current, h.searchDateBeside.mock.calls.length]).toEqual([null, 0])
    h.rerender({ s: snap('a', { refiguring: true }), open: true })
    expect(h.searchDateBeside).toHaveBeenCalledTimes(0)
    expect(h.result.current!.words).toEqual([copy.cashBeforeWaitingAnswer])
    h.rerender({ s: snap('a'), open: true })
    expect(h.searchDateBeside).toHaveBeenCalledTimes(1)
    // Left before it lands: it still lands, and the page finds it.
    h.rerender({ s: snap('a'), open: false })
    await h.land({ kind: 'dates', outcome })
    h.rerender({ s: snap('a'), open: true })
    expect(h.result.current).toEqual({ kind: 'shown', words: [copy.cashBeforeNone] })
    expect(h.searchDateBeside).toHaveBeenCalledTimes(1)
  })

  it('a stopped search is asked again; an older answer’s result never lands on a newer one', async () => {
    const h = setup({ s: snap('a'), open: true })
    await h.land({ kind: 'stopped' })
    expect(h.searchDateBeside).toHaveBeenCalledTimes(2)
    h.rerender({ s: snap('b'), open: true })
    expect(h.searchDateBeside).toHaveBeenCalledTimes(3)
    await h.land({ kind: 'dates', outcome }, 1)
    expect(h.result.current!.kind).toBe('waiting')
    await h.land({ kind: 'failed' }, 2)
    expect(h.result.current).toEqual({ kind: 'failed', words: [copy.cashBeforeFailedDate] })
    expect(h.searchDateBeside, 'a failure is not asked again').toHaveBeenCalledTimes(3)
  })
})
