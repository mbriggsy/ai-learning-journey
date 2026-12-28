import { readFileSync } from 'node:fs'
import { survivalToYear, sampleDeathYearOffset } from '@engine/longevity'
const want = JSON.parse(readFileSync(process.argv[2]!, 'utf8')); (globalThis as any).__ED = { mort: true }
let worst = 0, worstS = 0, n = 0
for (const [k, v] of Object.entries(want) as [string, number][]) { const [sex, a, b] = k.split(','); const got = survivalToYear({ sex: sex as any, currentAge: +a! }, +b! - +a!); n++; if (Math.abs(got - v) > worst) worst = Math.abs(got - v) }
// the sampler itself, on an even grid of 100,000 scores, against the same products
const N = 100_000
for (const [sex, a] of [['male', 60], ['female', 56], ['male', 57], ['female', 57], ['male', 62], ['female', 62], ['female', 58]] as const) {
  const c = new Array(130).fill(0); for (let i = 0; i < N; i++) c[sampleDeathYearOffset({ sex, currentAge: a }, (i + 0.5) / N)]++
  let dead = 0; for (let t = 1; a + t < 100; t++) { dead += c[t]; const v = want[`${sex},${a},${a + t}`]; if (v !== undefined) worstS = Math.max(worstS, Math.abs(1 - dead / N - v)) }
}
console.log(`curve: ${n} points, worst gap ${worst.toExponential(2)}; sampler worst gap ${worstS.toExponential(2)}`)
