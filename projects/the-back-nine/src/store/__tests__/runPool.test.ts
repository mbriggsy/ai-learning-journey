import { describe, expect, it } from 'vitest'
import type { EngineWire } from '@engine/engineWire'
import type { SpawnedEngine } from '../engineClient'
import { createRunPool, RunPoolClosed } from '../runPool'
import type { EngineRunRequest } from '../runLanes'

/** Fake workers: each run waits for its release, then echoes its seed. */
function fakes(throwAt = Infinity) {
  const made: { ended: number; released: number; death: (d: string) => void }[] = []
  const out: { seed: number; answer: () => void; fail: () => void }[] = []
  const spawn = (death: (d: string) => void): SpawnedEngine => {
    if (made.length === throwAt) throw new Error('no worker')
    const me = { ended: 0, released: 0, death }
    made.push(me)
    return {
      remote: { run: (_p: unknown, seed: number) => new Promise((res, rej) => out.push({ seed, answer: () => res({ kind: 'calm-error', reason: String(seed) }), fail: () => rej(new Error('lost')) })) },
      terminate: () => (me.ended += 1),
      release: () => (me.released += 1),
    } as unknown as SpawnedEngine
  }
  return { made, out, spawn }
}
const tick = () => new Promise((r) => setTimeout(r, 0))
const tasks = (n: number) => Array.from({ length: n }, (_, seed) => () => ({ params: {}, seed }) as unknown as EngineRunRequest)
const seedOf = (w: EngineWire) => (w.kind === 'calm-error' ? Number(w.reason) : -1)

describe('the run pool', () => {
  it('gives the readings back in the tasks’ order, whatever order the workers finish in', async () => {
    const f = fakes()
    const seen: number[] = []
    const got = createRunPool(f.spawn, 3).run(tasks(4), seedOf, (n) => seen.push(n))
    await tick()
    expect(f.out.map((o) => o.seed), 'one run a worker').toEqual([0, 1, 2])
    f.out[2]!.answer()
    await tick()
    f.out[3]!.answer()
    f.out[1]!.answer()
    f.out[0]!.answer()
    expect(await got).toEqual([0, 1, 2, 3])
    expect(seen).toEqual([1, 2, 3, 4])
  })

  it('closing, a worker’s death and a lost call each end every worker and give no result', async () => {
    for (const how of ['close', 'death', 'lost'] as const) {
      const f = fakes()
      const pool = createRunPool(f.spawn, 2)
      const got = pool.run(tasks(5), seedOf)
      await tick()
      f.out[0]!.answer()
      await tick()
      if (how === 'close') pool.close()
      else if (how === 'death') f.made[1]!.death('gone')
      else f.out[1]!.fail()
      await expect(got, how).rejects.toBeInstanceOf(RunPoolClosed)
      expect(f.made.map((m) => [m.ended, m.released]), how).toEqual([[1, 1], [1, 1]])
      await expect(pool.run(tasks(1), seedOf), 'closed for good').rejects.toBeInstanceOf(RunPoolClosed)
    }
  })

  it('a worker that cannot be made leaves none behind, and nothing asked is nothing to wait for', async () => {
    const f = fakes(2)
    expect(() => createRunPool(f.spawn, 3)).toThrow('no worker')
    expect(f.made.map((m) => m.ended)).toEqual([1, 1])
    expect(await createRunPool(fakes().spawn, 0).run([], seedOf)).toEqual([])
  })
})
