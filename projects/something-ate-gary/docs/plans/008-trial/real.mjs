// The engine's own night in place of the trial's, with the choices a deal needs.
import { registerHooks } from 'node:module'
registerHooks({ resolve: (spec, ctx, next) => next(spec.startsWith('.') && !/\.\w+$/.test(spec) ? `${spec}.ts` : spec, ctx) })
const R = new URL('../../../src/game/', import.meta.url).href
export const { ROLES } = await import(R + 'roles.ts')
export const { resolveNight, judge } = await import(R + 'engine.ts')
const ID = Object.fromEntries(ROLES.map((r, i) => [r, i]))
const none = { kind: 'none' }
/** Same arguments and result as night() in brain.mjs. */
export function realNight(N, cards, p, out) {
  const seats = [], vats = []; for (let i = 0; i < N; i++) seats.push(ROLES[cards[i]]); for (let v = 0; v < 3; v++) vats.push(ROLES[cards[N + v]])
  let mons = 0; for (const r of seats) if (r === 'monster') mons++
  const choices = seats.map((r, i) => {
    if (r === 'monster') return mons === 1 ? { kind: 'vat', vat: 0 } : none
    if (r === 'psychic') return { kind: 'player', seat: (i + 1) % N }
    if (r === 'thief') return { kind: 'player', seat: p.thief === i ? (i + 1) % N : p.thief }
    if (r === 'tech') { let a = p.t1, b = p.t2; if (a === i) a = (i + 1) % N === b ? (i + 2) % N : (i + 1) % N; if (b === i) b = (i + 1) % N === a ? (i + 2) % N : (i + 1) % N; return { kind: 'pair', seats: [a, b] } }
    if (r === 'chief') return { kind: 'vat', vat: p.chief }
    return none })
  const f = resolveNight({ seats, vats }, choices).final
  for (let i = 0; i < N; i++) out[i] = ID[f.seats[i]]; for (let v = 0; v < 3; v++) out[N + v] = ID[f.vats[v]]
  return out
}
