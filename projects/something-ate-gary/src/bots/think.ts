// What a seat may believe about who holds what, from its own card, its own night and everything that was said.
// It walks through possible deals: swap two cards, keep the new deal by how well it fits. A story that doesn't fit makes a
// deal unlikely, never impossible, so one slip by somebody leaves nobody without a deal to believe in. The night in each
// deal is the engine's own. The weights were settled by playing whole rounds (plan 008, KTD6 and Appendix B).
import { stories, type Claim, type Talk } from '../game/claims'
import { resolveNight, type NightChoice, type Rng } from '../game/engine'
import { ROLES, SIDE, VATS, type Role } from '../game/roles'
import type { Fact, You } from '../server/views'

/** How sure it is, from 0 to 1, for each seat. */
export interface Mind {
  /** Holds a Monster now. */
  monster: number[]
  /** Throwing this seat out wins it for the crew: a Monster, or the Superfan when no Monster is aboard. */
  win: number[]
  quitter: number[]
  /** No Monster at the table. */
  noMonster: number
  /** Neither a Monster nor a Superfan, so nobody should go. */
  nobody: number
  /** I am on the Monster side now. I hold the Quitter now. */
  selfMonster: number
  selfQuitter: number
}

const id = (r: Role): number => ROLES.indexOf(r)
const [MON, FAN, QUIT, PAIR, PSY, THIEF, TECH, CHIEF, GUARD] = (['monster', 'superfan', 'leaver', 'pair', 'psychic', 'thief', 'tech', 'chief', 'guard'] as const).map(id) as [number, number, number, number, number, number, number, number, number]
const HIDDEN = ROLES.map((r) => SIDE[r] !== 'crew')
const int = (g: Rng, n: number): number => Math.floor(g() * n)

/** Small fast dice, thrown from the ones we are given. */
export function diceFrom(rng: Rng): Rng {
  let a = Math.floor(rng() * 2 ** 32) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A story in numbers: the card, whom or what it touched, and what was seen. -1 is "not said", and `a` -2 a bare card. */
export interface Tale { c: number; a: number; b: number; x: number; y: number; changed: boolean; order: number }

export function taleOf(role: Role, facts: readonly Fact[], order = 0, changed = false): Tale {
  const t: Tale = { c: id(role), a: -2, b: -1, x: -1, y: -1, changed, order }
  const f = facts[0]
  switch (f?.type) {
    case 'pair-meets': return { ...t, a: f.others[0] ?? -1 }
    case 'psychic-player': return { ...t, a: f.target, x: id(f.saw) }
    case 'psychic-vats': return { ...t, a: f.vats[0], b: f.vats[1], x: id(f.saw[0]), y: id(f.saw[1]) }
    case 'thief-steals': return { ...t, a: f.target, x: id(f.got) }
    case 'tech-swaps': return { ...t, a: f.targets[0], b: f.targets[1] }
    case 'chief-swaps': return { ...t, a: f.vat }
    case 'guard-checks': return { ...t, x: id(f.saw) }
    default: return t
  }
}

export const ownedUp = (claims: readonly Claim[], seat: number): boolean => claims.some((c) => c.by === seat && c.says.some((s) => s.is === 'taken'))

/** Where in the talk this seat first claimed the card it claims now. Saying it again, or adding the night, makes nobody the later one. */
function since(claims: readonly Claim[], seat: number, role: Role): number {
  let from = -1
  claims.forEach((c, i) => {
    const dealt = c.by === seat ? c.says.find((s) => s.is === 'dealt') : undefined
    if (dealt) from = dealt.role !== role ? -1 : from < 0 ? i : from
  })
  return from
}

/** What everybody says now. Whoever told two stories is hardly believed, but a machine that owned up keeps its word. */
export function talesOf({ claims, names }: Talk): (Tale | null)[] {
  return names.map((_, seat) => {
    const told = stories(claims, seat), last = told.at(-1)
    return last ? taleOf(last.role, last.facts, since(claims, seat, last.role), told.length > 1 && !ownedUp(claims, seat)) : null
  })
}

/** Always the same number of steps, whatever the seat holds. */
export function believe(cards: readonly Role[], tales: readonly (Tale | null)[], you: Pick<You, 'seat' | 'dealt' | 'learned'> | null, rng: Rng, steps = 4000): Mind {
  const g = diceFrom(rng), N = tales.length, T = N + VATS
  const me = you?.seat ?? -1
  const count = ROLES.map((r) => cards.filter((c) => c === r).length)
  const kinds = ROLES.flatMap((_, r) => (!HIDDEN[r] && count[r] ? [r] : []))
  const crewCards = kinds.reduce((n, r) => n + count[r]!, 0)
  const share = (r: number): number => count[r]! / crewCards

  // What is certain.
  const deal = new Int8Array(T).fill(-1), left = [...count]
  const fix = (at: number, r: number) => { if (deal[at] === -1 && left[r]! > 0) { deal[at] = r; left[r]!-- } }
  let allMonsters = false, aloneAsPair = false, guardSaw = -1
  const mine = you ? taleOf(you.dealt!, you.learned ?? []) : null
  if (you) {
    fix(me, id(you.dealt!))
    for (const f of you.learned ?? []) {
      if (f.type === 'monsters-meet') { for (const s of f.others) fix(s, MON); allMonsters = true }
      if (f.type === 'superfan-sees') { for (const s of f.monsters) fix(s, MON); allMonsters = true }
      if (f.type === 'monster-looks') { fix(N + f.vat, id(f.saw)); allMonsters = true }
      if (f.type === 'psychic-player') fix(f.target, id(f.saw))
      if (f.type === 'psychic-vats') f.vats.forEach((v, i) => fix(N + v, id(f.saw[i]!)))
      if (f.type === 'thief-steals') fix(f.target, id(f.got))
      if (f.type === 'pair-meets') { for (const s of f.others) fix(s, PAIR); aloneAsPair = f.others.length === 0 }
      if (f.type === 'guard-checks') guardSaw = id(f.saw)
    }
  }
  const fixed = Array.from(deal, (r) => r !== -1)
  const free = fixed.flatMap((f, i) => (f ? [] : [i]))
  const pool = left.flatMap((n, r) => Array<number>(n).fill(r))
  for (let i = pool.length - 1; i > 0; i--) { const j = int(g, i + 1), t = pool[i]!; pool[i] = pool[j]!; pool[j] = t }
  free.forEach((at, k) => { deal[at] = pool[k]! })
  /** I was told who has these, so the others lie in the vats. */
  const onlyVat = (r: number): boolean => (allMonsters && r === MON) || (aloneAsPair && r === PAIR)
  for (const i of free) if (i < N && onlyVat(deal[i]!)) for (const j of free) if (j >= N && !onlyVat(deal[j]!)) { const t = deal[i]!; deal[i] = deal[j]!; deal[j] = t; break }

  // Whom the swappers picked, where nobody has said.
  const p = { thief: int(g, N), t1: 0, t2: 1, chief: int(g, VATS) }
  const rePick = () => { p.t1 = int(g, N); do p.t2 = int(g, N); while (p.t2 === p.t1) }
  rePick()
  const other = (me_: number, not: number): number => { let s = (me_ + 1) % N; if (s === not) s = (s + 1) % N; return s }
  /** The cards at dawn in the deal the walk stands on. What an honest player says they did is what they did. */
  const night = (): Int8Array => {
    const q = { thief: p.thief, t1: p.t1, t2: p.t2, chief: p.chief }
    for (let i = 0; i < N; i++) {
      const s = i === me ? mine : tales[i]
      if (!s || s.c !== deal[i] || s.a < 0) continue
      if (s.c === THIEF) q.thief = s.a; else if (s.c === TECH) { q.t1 = s.a; q.t2 = s.b } else if (s.c === CHIEF) q.chief = s.a
    }
    const seats: Role[] = [], vats: Role[] = []
    for (let i = 0; i < T; i++) (i < N ? seats : vats).push(ROLES[deal[i]!]!)
    const alone = seats.filter((r) => r === 'monster').length === 1
    const choices = seats.map((r, i): NightChoice => {
      switch (r) {
        case 'monster': return alone ? { kind: 'vat', vat: 0 } : { kind: 'none' }
        case 'psychic': return { kind: 'player', seat: (i + 1) % N }
        case 'thief': return { kind: 'player', seat: q.thief === i ? (i + 1) % N : q.thief }
        case 'tech': { const a = q.t1 === i ? other(i, q.t2) : q.t1; return { kind: 'pair', seats: [a, q.t2 === i ? other(i, a) : q.t2] } }
        case 'chief': return { kind: 'vat', vat: q.chief }
        default: return { kind: 'none' }
      }
    })
    const { final } = resolveNight({ seats, vats }, choices)
    const out = new Int8Array(T)
    final.seats.forEach((r, i) => { out[i] = id(r) })
    final.vats.forEach((r, i) => { out[N + i] = id(r) })
    return out
  }
  // Only these need to know how the night ended. Working it out is the slow part.
  const needsDawn = guardSaw >= 0 || tales.some((s, i) => s && i !== me && (HIDDEN[s.c] || (s.c === GUARD && s.x >= 0)))
  /** Said as often as the round has it by somebody earlier. A liar seldom picks a card that is taken, so a later one is believed more. */
  const late = tales.map((s, i) => s !== null && tales.filter((o, j) => j !== i && o?.c === s.c && o.order < s.order).length >= count[s.c]!)

  const weigh = (): number => {
    if (me >= 0) for (let i = 0; i < N; i++) if (!fixed[i] && onlyVat(deal[i]!)) return 0
    const dawn = needsDawn ? night() : null
    let w = guardSaw >= 0 && dawn![me] !== guardSaw ? 1e-5 : 1
    for (let i = 0; i < N; i++) {
      const s = tales[i]
      if (i === me || !s) continue
      const d = deal[i]!
      if (s.changed) { w *= HIDDEN[d] ? 1 : 0.25 * (s.c === d ? 1 : 0.5); continue }
      if (!HIDDEN[d]) { // the crew tell the truth, nearly always
        if (s.c !== d) { w *= HIDDEN[s.c] ? 0.004 : 0.05 * share(s.c); continue }
        let f = 0.93
        if (d === PSY && s.a >= 0) f *= s.b < 0 ? (deal[s.a] === s.x ? 1 : 0.02) : (deal[N + s.a] === s.x && deal[N + s.b] === s.y ? 1 : 0.02)
        else if (d === THIEF && s.a >= 0) { const got = deal[s.a]!; f *= HIDDEN[got] ? (s.x === got ? 0.1 : 0.9 / kinds.length) : s.x === got ? 1 : 0.02 }
        else if (d === GUARD && s.x >= 0) f *= HIDDEN[dawn![i]!] ? (s.x === GUARD ? 0.9 : 0.05) : s.x === dawn![i] ? 1 : 0.02
        else if (d === PAIR && s.a >= -1) { let o = -1; for (let j = 0; j < N; j++) if (j !== i && deal[j] === PAIR) o = j; f *= o === s.a ? 1 : 0.02 }
        w *= f
        continue
      }
      if (HIDDEN[s.c]) { w *= s.c === d ? (dawn![i] !== d ? 0.35 : 0.04) : 0.02; continue }
      let f = 0.9 * share(s.c) * (late[i] ? 0.15 : 1)
      if (s.c === PSY && s.a >= 0) f *= s.b >= 0 ? 1 / 3 / (kinds.length * 2) : s.x === MON ? (deal[s.a] === MON && d !== QUIT ? 0.02 : 0.4) : 0.6 / kinds.length
      else if (s.c === THIEF && s.a >= 0) f *= tales[s.a]?.c === s.x ? 0.6 : 0.4 / kinds.length
      else if (s.c === GUARD && s.x >= 0) f *= s.x === GUARD ? 0.85 : 0.15 / kinds.length
      else if (s.c === PAIR && s.a >= -1) f *= s.a < 0 ? 0.85 : 0.1 / N
      w *= f
    }
    return w
  }

  const mind: Mind = { monster: Array<number>(N).fill(0), win: Array<number>(N).fill(0), quitter: Array<number>(N).fill(0), noMonster: 0, nobody: 0, selfMonster: 0, selfQuitter: 0 }
  let w = weigh(), n = 0
  const warm = Math.floor(steps / 5), F = free.length
  for (let k = 0; k < steps; k++) {
    const u = g()
    if (u < 0.75 && F > 1) {
      const i = free[int(g, F)]!, j = free[int(g, F)]!
      if (deal[i] !== deal[j]) {
        const t = deal[i]!
        deal[i] = deal[j]!
        deal[j] = t
        const v = weigh()
        if (v >= w || g() * w < v) w = v
        else { deal[j] = deal[i]!; deal[i] = t }
      }
    } else {
      const old = { ...p }
      if (u < 0.84) p.thief = int(g, N); else if (u < 0.92) rePick(); else p.chief = int(g, VATS)
      const v = weigh()
      if (v >= w || g() * w < v) w = v
      else Object.assign(p, old)
    }
    // Two steps in a row stand on nearly the same deal, so every fourth is looked at.
    if (k < warm || k % 4) continue
    n++
    const dawn = night()
    let monsters = false, fan = false
    for (let i = 0; i < N; i++) {
      if (dawn[i] === MON) { monsters = true; mind.monster[i]!++; mind.win[i]!++ } else if (dawn[i] === QUIT) mind.quitter[i]!++; else if (dawn[i] === FAN) fan = true
    }
    if (!monsters) { mind.noMonster++; if (!fan) mind.nobody++; for (let i = 0; i < N; i++) if (dawn[i] === FAN) mind.win[i]!++ }
    if (me >= 0) { if (dawn[me] === MON || dawn[me] === FAN) mind.selfMonster++; else if (dawn[me] === QUIT) mind.selfQuitter++ }
  }
  for (const list of [mind.monster, mind.win, mind.quitter]) list.forEach((x, i) => { list[i] = x / n })
  mind.noMonster /= n; mind.nobody /= n; mind.selfMonster /= n; mind.selfQuitter /= n
  return mind
}
