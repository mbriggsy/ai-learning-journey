// node run.mjs <workers> <plan.json>   plan: [{ name, opt, sizes, set, jobs: { bots: 1800, ... } }]
import { spawn } from 'node:child_process'
import { mkdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs'
import os from 'node:os'
const W = +process.argv[2], plan = JSON.parse(readFileSync(process.argv[3], 'utf8')), q = []
for (const c of plan) for (const N of c.sizes ?? [10, 9, 8, 7, 6, 5, 4, 3]) for (const [mode, n] of Object.entries(c.jobs)) for (let f = 0; f < n; f += 300) { const file = `out/${c.name}/${N}-${mode}-${c.set ?? 1}-${f}.json`; if (!existsSync(file)) q.push([file, [N, c.set ?? 1, mode, f, Math.min(n, f + 300), JSON.stringify(c.opt)]]) ; mkdirSync(`out/${c.name}`, { recursive: true }) }
const t0 = Date.now(), total = q.length; let bad = 0
await Promise.all(Array.from({ length: W }, async () => { while (q.length) { if (Date.now() - t0 > 140000) return; const [file, a] = q.shift()
  await new Promise((ok) => { const p = spawn(process.execPath, ['work.mjs', ...a.map(String)]); try { os.setPriority(p.pid, 10) } catch {} let s = '', e = ''; p.stdout.on('data', (d) => s += d); p.stderr.on('data', (d) => e += d); p.on('close', (x) => { if (x === 0) writeFileSync(file, s); else { bad++; console.log(file, e.slice(0, 400)) } ok() }) }) } }))
console.log(`${total - q.length} of ${total} shards, ${bad} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s`)
