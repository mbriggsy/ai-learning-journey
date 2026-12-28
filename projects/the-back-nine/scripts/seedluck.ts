import * as Sim from '@engine/simulate'
import * as Rng from '@engine/rng'
import { sampleCouplePath } from '@engine/longevity'
import { CASES, paramsFor } from './cases'
;(globalThis as any).__ED = { mort: true }
const bd: any = (Sim as any).buildDraws ?? (Rng as any).buildDraws
const people = [{ sex: 'male', currentAge: 60 }, { sex: 'female', currentAge: 56 }] as any
const base = CASES.even.seed; const out: string[] = []
for (const seed of [base, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
  const u: number[][] = bd(seed, 16000, paramsFor("even", 0, 10).maxHorizonYears, 2).longevityU
  let a = 0, b = 0, e = 0; for (const r of u) { const d = sampleCouplePath(people, r).deathYearOffsets; const x = 60 + d[0]! <= 65, y = 56 + d[1]! <= 65; a += +x; b += +y; e += +(x || y) }
  out.push(`${seed}: his ${(a / 160).toFixed(2)} hers ${(b / 160).toFixed(2)} either ${(e / 160).toFixed(2)}`)
}
console.log(out.join('\n'))
