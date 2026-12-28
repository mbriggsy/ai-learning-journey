// SCRATCH, never landed. Copy 2: one future's own price lists, from its deaths.
// cover 1 = the brief's cure: the couple's price from the last worker's death, not the planned stop.
// cover 2 = that, and the one who died is out of the price from their death.
import { buildHealthcareStreams, composeCover } from '@engine/healthcareStreams'
const cache = new WeakMap<object, Map<string, any>>()
export function edPathStreams(params: any, deaths: readonly number[]): any {
  const sw = (globalThis as any).__ED
  const ed = params._ed
  if (!sw?.cover || ed === undefined) return undefined
  const early = deaths.some((d: number, i: number) => ed.people[i].currentAge + d < 65)
  const cut = ed.people.map((p: any, i: number) => ({ ...p, retireOffset: Math.min(p.retireOffset, deaths[i]!), coverOffset: Math.min(p.coverOffset, deaths[i]!) }))
  const shortened = cut.some((p: any, i: number) => p.retireOffset !== ed.people[i].retireOffset || p.coverOffset !== ed.people[i].coverOffset)
  if (!shortened && !(early && sw.cover === 2)) return undefined
  const key = `${sw.cover}|${deaths.map((d, i) => Math.min(d, Math.max(65 - ed.people[i].currentAge, ed.people[i].retireOffset, 0))).join(',')}`
  let byKey = cache.get(params)
  if (byKey === undefined) cache.set(params, (byKey = new Map()))
  const hit = byKey.get(key)
  if (hit !== undefined) return hit
  let entered = ed.entered
  if (sw.cover === 2 && ed.cover !== null) {
    const zero = (xs: readonly number[], d: number) => xs.map((x, t) => (t < d ? x : 0))
    entered = { ...entered, coverByPerson: ed.cover.map((c: any, i: number) => ({ ...c, marketplacePremium: zero(c.marketplacePremium, deaths[i]!), marketplaceBenchmark: zero(c.marketplaceBenchmark, deaths[i]!), ...(c.other ? { other: { ...c.other, premium: zero(c.other.premium, deaths[i]!) } } : {}) })) }
  }
  const out = buildHealthcareStreams(cut, entered)
  byKey.set(key, out)
  return out
}
void composeCover
