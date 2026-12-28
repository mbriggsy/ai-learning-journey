import { writeFileSync, mkdirSync } from 'node:fs'
import { simulate } from '@engine/simulate'
import { CASES, isDate, paramsFor } from './cases'
const G: any = globalThis
const [cases, paths, shard, shards, out, modesArg] = [process.argv[2]!.split(','), +process.argv[3]!, +process.argv[4]!, +process.argv[5]!, process.argv[6]!, process.argv[7]]
const MODES: Record<string, any> = { today: {}, c1: { mort: true }, c2: { mort: true, cover: 1 }, c3: { mort: true, cover: 2 }, c4: { mort: true, cover: 2, clock: true }, m1: { med: 1 }, m2: { med: 2 }, cv: { cover: 1 } }
const modes = (modesArg ?? 'today,c1,c2,c3').split(',')
mkdirSync(out, { recursive: true })
let n = 0
for (const k of cases) for (let y = 0; y <= (isDate(k) ? 10 : 0); y++) {
  if (process.env.YS && !process.env.YS.split(',').includes(String(y))) continue
  if (n++ % shards !== shard) continue
  G.__ED = {}
  const p = paramsFor(k, y, paths)
  const rec: any = { case: k, y, paths, modes: {} }
  const last: Record<string, Uint8Array[]> = {}
  let deathsC1: number[][] = [], deaths0: number[][] = []
  for (const m of modes) {
    G.__ED = { ...MODES[m], deaths: [] }
    const t0 = Date.now()
    const r: any = simulate(p, process.env.SEED ? +process.env.SEED : CASES[k].seed, {})
    if (r.indeterminate || r.infeasible) throw new Error(`${k} ${y} ${m}: ${r.reason}`)
    const D = r.distribution
    last[m] = [Uint8Array.from(D.depletionYears, (x: number) => (x === -1 ? 1 : 0)), ...(D.floor ? [Uint8Array.from(D.floor.depletionYears, (x: number) => (x === -1 ? 1 : 0))] : [])]
    if (m === 'today') deaths0 = G.__ED.deaths
    if (m === 'c1') deathsC1 = G.__ED.deaths
    rec.modes[m] = { full: D.survivalFraction, ...(D.floor ? { floor: D.floor.survivalFraction } : {}), ms: Date.now() - t0 }
  }
  // the futures copy 1 has someone dying before 65, the same futures in every mode; W: a worker dies before their own stop.
  if (deathsC1.length > 0) {
    const ages = p.people.map((q: any) => q.currentAge), stop = p.people.map((q: any) => q.retirementAge - q.currentAge)
    const early = deathsC1.map((d) => d.some((x, i) => ages[i] + x <= 65))
    const worker = deathsC1.map((d, j) => early[j]! && d.some((x, i) => ages[i] + x <= 65 && x < stop[i]))
    const lastWorker = deathsC1.map((d, j) => worker[j]! && Math.max(...d.map((x, i) => Math.min(x, stop[i]))) < Math.max(...stop) && Math.max(...d) > Math.max(...d.map((x, i) => Math.min(x, stop[i]))))
    const which = (f: boolean[]) => { const o: any = { n: f.filter(Boolean).length }; for (const m of modes) o[m] = last[m]!.map((L) => L.reduce((s, x, j) => s + (f[j] ? x : 0), 0)); return o }
    rec.early = which(early); rec.workerDied = which(worker); rec.lastWorkerDied = which(lastWorker); rec.retiredDied = which(early.map((e, j) => e && !worker[j])); rec.rest = which(early.map((e) => !e))
    const moved = deathsC1.map((d, j) => !early[j] && d.some((x, i) => x !== deaths0[j]![i])); rec.restMovedDeath = which(moved)
    for (const m of modes) if (m !== 'today') rec.modes[m].flips = last[m]!.map((L, tr) => { let up = 0, down = 0; L.forEach((x, j) => { const b = last.today![tr]![j]!; if (x > b) up++; else if (x < b) down++ }); return [up, down] })
  }
  for (const m of modes) writeFileSync(`${out}/${k}-${y}-${m}.bits`, last[m]![0]!)
  writeFileSync(`${out}/${k}-${y}.json`, JSON.stringify(rec))
}
