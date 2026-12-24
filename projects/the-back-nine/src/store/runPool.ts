/**
 * src/store/runPool.ts: plain engine runs spread over workers of their own (the Social Security page's search over every
 * starting age, `src/ui/screens/retirement/agesSearch.ts`). Made for one search and ended with it.
 *
 * It never touches the spine worker, an epoch or a reset, so it cannot cancel a recommendation or a date search, or make the
 * plan's own answer wait (the landmine in `engineClient.ts`' pooled solve). A run in progress can only be stopped by ending
 * its worker, so {@link RunPool.close} is the one cancel, and a pool that lost a worker is closed whole: its caller gets
 * every result it asked for or none, never some of them.
 */
import type { EngineWire } from '@engine/engineWire'
import type { SpawnedEngine, SpawnEngine } from './engineClient'
import type { EngineRunRequest } from './runLanes'

/** The pool was closed, by its caller or by a worker's death, before every run asked for came back. */
export class RunPoolClosed extends Error {
  constructor(detail: string) {
    super(`run pool closed: ${detail}`)
    this.name = 'RunPoolClosed'
  }
}

export interface RunPool {
  /** Run every task and give its reading back in the tasks' own order, whatever order the workers finish in. A task is built
   *  when a worker is free for it, and `read` keeps only what the caller needs: a run's arrays hold every future. */
  run<T>(tasks: readonly (() => EngineRunRequest)[], read: (wire: EngineWire, index: number) => T, onEach?: (finished: number) => void): Promise<readonly T[]>
  /** End every worker. A run still asked for rejects with {@link RunPoolClosed}. Safe to call twice. */
  close(): void
}

/** A pool of `size` workers (at least one). Throws where a worker cannot be made, with none left behind. */
export function createRunPool(spawn: SpawnEngine, size: number): RunPool {
  const workers: SpawnedEngine[] = []
  let closed: RunPoolClosed | null = null
  const waiting = new Set<(e: Error) => void>()

  const close = (detail: string): void => {
    if (closed !== null) return
    closed = new RunPoolClosed(detail)
    for (const w of workers) {
      for (const end of [w.terminate, w.release]) {
        try {
          end()
        } catch {
          // a worker already gone has nothing left to end
        }
      }
    }
    for (const reject of waiting) reject(closed)
    waiting.clear()
  }

  try {
    for (let i = 0; i < Math.max(1, size); i += 1) workers.push(spawn((detail) => close(detail)))
  } catch (e) {
    close('a worker could not be made')
    throw e
  }

  return {
    run: <T>(tasks: readonly (() => EngineRunRequest)[], read: (wire: EngineWire, index: number) => T, onEach?: (finished: number) => void) =>
      new Promise<readonly T[]>((resolve, reject) => {
        if (closed !== null) {
          reject(closed)
          return
        }
        if (tasks.length === 0) {
          resolve([])
          return
        }
        waiting.add(reject)
        const out = new Array<T>(tasks.length)
        let next = 0
        let finished = 0
        const work = async (worker: SpawnedEngine): Promise<void> => {
          while (closed === null && next < tasks.length) {
            const i = next
            next += 1
            const { params, seed, options } = tasks[i]!()
            const wire = await worker.remote.run(params, seed, options)
            // Ended while this run was out: its result is no one's.
            if (closed !== null) return
            out[i] = read(wire, i)
            finished += 1
            onEach?.(finished)
          }
          if (closed === null && finished === tasks.length) {
            waiting.delete(reject)
            resolve(out)
          }
        }
        for (const w of workers) void work(w).catch((e: unknown) => close(e instanceof Error ? e.message : 'a run failed'))
      }),
    close: () => close('ended by its caller'),
  }
}
