/**
 * src/ui/screens/retirement/useAgesSearch.ts: the Shell's one search over every starting age (`agesSearch.ts`): started only
 * by a press, stopped by Cancel, by any edit and by a new answer, never saved.
 *
 * THE ONE-KEY RULE. A result belongs to the committed answer and seed it was worked out on. It shows on that key alone, and
 * not while the answer is being worked out again; a search still running when either moves is ended on the spot (its workers
 * with it), so no late result lands on a later plan.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { newRunPool } from '@store/engineClient'
import type { MemoryModelSnapshot, ModelAnswer } from '@store/memoryModel'
import type { RunPool } from '@store/runPool'
import { answerKey } from '../../workbench/tableRun'
import { searchAges, type AgesProgress, type AgesResult } from './agesSearch'

export type AgesSearchState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'running'; readonly progress: AgesProgress }
  | { readonly kind: 'done'; readonly result: AgesResult }
  | { readonly kind: 'failed' }
  /** The answer is being worked out again: nothing to search yet. */
  | { readonly kind: 'waiting' }
  /** No worker to run it on: a search on the page's own thread would hold the page still. */
  | { readonly kind: 'unavailable' }

export interface AgesSearch {
  readonly state: AgesSearchState
  readonly start: () => void
  readonly cancel: () => void
}

type Held = { readonly key: string; readonly state: AgesSearchState }

export function useAgesSearch({ answer, snapshot, balancesYear, planClockYears, newPool = newRunPool }: {
  /** The committed final answer, or null. */
  readonly answer: Extract<ModelAnswer, { kind: 'headline' | 'date' }> | null
  readonly snapshot: MemoryModelSnapshot
  readonly balancesYear: number
  readonly planClockYears: number
  readonly newPool?: () => RunPool | null
}): AgesSearch {
  const seed = snapshot.draft.seed
  const key = answer === null || seed === undefined || snapshot.refiguring ? null : `${answerKey(answer)}|${seed}|${planClockYears}`
  const [held, setHeld] = useState<Held | null>(null)
  const pool = useRef<RunPool | null>(null)

  const end = useCallback(() => {
    pool.current?.close()
    pool.current = null
  }, [])
  // An edit, a new answer or the shell's end stops a search still running, before anything it found can land.
  useEffect(
    () => () => {
      if (pool.current === null) return
      end()
      setHeld(null)
    },
    [key, end],
  )

  const cancel = useCallback(() => {
    end()
    setHeld(null)
  }, [end])

  const start = useCallback(() => {
    if (key === null || answer === null || seed === undefined) return
    end()
    let mine: RunPool | null
    try {
      mine = newPool()
    } catch {
      setHeld({ key, state: { kind: 'failed' } })
      return
    }
    if (mine === null) {
      setHeld({ key, state: { kind: 'unavailable' } })
      return
    }
    const own = mine
    pool.current = own
    const put = (state: AgesSearchState): void => {
      if (pool.current === own) setHeld({ key, state })
    }
    put({ kind: 'running', progress: { stage: 'first-look', done: 0, of: 0 } })
    searchAges({ answer, seed, balancesYear, planClockYears }, own, (progress) => put({ kind: 'running', progress })).then(
      (result) => {
        put({ kind: 'done', result })
        if (pool.current === own) end()
      },
      () => {
        put({ kind: 'failed' })
        if (pool.current === own) end()
      },
    )
  }, [answer, balancesYear, end, key, newPool, planClockYears, seed])

  const state: AgesSearchState = key === null ? { kind: 'waiting' } : held !== null && held.key === key ? held.state : { kind: 'idle' }
  return { state, start, cancel }
}

