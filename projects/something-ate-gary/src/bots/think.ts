// What a seat may believe about who holds what, from its own card, its own night and everything that was said.
// It walks through possible deals: swap two cards, keep the new deal by how well it fits. A story that doesn't fit makes a
// deal unlikely, never impossible, so one slip by somebody leaves nobody without a deal to believe in. The night in each
// deal is the engine's own. The weights were settled by playing whole rounds (plan 008, KTD6 and Appendix B).
// With the Copycat on the card list, one thing more is unknown: whom it copied, and where its swap went. It goes before
// everybody, so then a look in the night no longer proves what was dealt there. Without it, nothing here changes.
import { stories, type Claim, type Story, type Talk } from '../game/claims'
import { resolveNight, type NightChoice, type Rng } from '../game/engine'
import { ROLES, SIDE, VATS, type Role } from '../game/roles'
import type { You } from '../server/views'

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
const CAT = id('copycat'), CREW = id('crew')
/** Not the Copycat: what that one hides is the card it copied. */
const HIDDEN = ROLES.map((r) => r !== 'copycat' && SIDE[r] !== 'crew')
/** The walk may pass through a deal that can't be, to get from "the Copycat swapped them" to "somebody lies". It isn't counted. */
const PASSING = 0.03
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

/**
 * A story in numbers: the card, whom or what it touched, and what was seen. -1 is "not said", and `a` -2 a bare card.
 * `p` is the card whose night it was. That is the same one, but for a Copycat, which copied the card `p` from seat `from`.
 */
export interface Tale { c: number; p: number; from: number; a: number; b: number; x: number; y: number; changed: boolean; order: number }

export function taleOf({ role, copied, facts }: Story, order = 0, changed = false): Tale {
  const t: Tale = { c: id(role), p: id(copied?.role ?? role), from: copied?.seat ?? -1, a: -2, b: -1, x: -1, y: -1, changed, order }
  const f = facts[0]
  switch (f?.type) {
    case 'pair-meets': return { ...t, a: f.others[0] ?? -1, b: f.others[1] ?? -1 }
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
    return last ? taleOf(last, since(claims, seat, last.role), told.length > 1 && !ownedUp(claims, seat)) : null
  })
}

/** Always the same number of steps, whatever the seat holds. */
export function believe(cards: readonly Role[], tales: readonly (Tale | null)[], you: Pick<You, 'seat' | 'dealt' | 'learned' | 'copied'> | null, rng: Rng, steps = 4000): Mind {
  const g = diceFrom(rng), N = tales.length, T = N + VATS
  const me = you?.seat ?? -1
  const count = ROLES.map((r) => cards.filter((c) => c === r).length)
  const kinds = ROLES.flatMap((_, r) => (!HIDDEN[r] && count[r] ? [r] : []))
  const crewCards = kinds.reduce((n, r) => n + count[r]!, 0)
  const share = (r: number): number => count[r]! / crewCards

  // What is certain.
  const deal = new Int8Array(T).fill(-1), left = [...count]
  const fix = (at: number, r: number) => { if (deal[at] === -1 && left[r]! > 0) { deal[at] = r; left[r]!-- } }
  let allMonsters = false, allPairs = false, guardSaw = -1
  const mine = you ? taleOf({ role: you.dealt!, copied: you.copied ? { seat: you.copied.seat, role: you.copied.card } : null, facts: [...you.learned ?? []] }) : null
  const cat = count[CAT]! > 0
  // Somebody else may be the Copycat. Then what I saw may have been swapped there, and one of those I met may be no Monster, or no Clone, by its card.
  const unsure = cat && you?.dealt !== 'copycat'
  const looks: [at: number, r: number][] = [], met: number[] = []
  let meeting = -1
  const saw = (at: number, r: number) => { if (unsure) looks.push([at, r]); else fix(at, r) }
  const meet = (seats: readonly number[], r: number) => { meeting = r; if (unsure) met.push(...seats); else for (const s of seats) fix(s, r) }
  if (you) {
    fix(me, id(you.dealt!))
    if (mine!.from >= 0) fix(mine!.from, mine!.p)
    for (const f of you.learned ?? []) {
      if (f.type === 'monsters-meet') { meet(f.others, MON); allMonsters = true }
      if (f.type === 'superfan-sees') { meet(f.monsters, MON); allMonsters = true }
      if (f.type === 'monster-looks') { meet([], MON); saw(N + f.vat, id(f.saw)); allMonsters = true }
      if (f.type === 'psychic-player') saw(f.target, id(f.saw))
      if (f.type === 'psychic-vats') f.vats.forEach((v, i) => saw(N + v, id(f.saw[i]!)))
      if (f.type === 'thief-steals') saw(f.target, id(f.got))
      if (f.type === 'pair-meets') { meet(f.others, PAIR); allPairs = true }
      if (f.type === 'guard-checks') guardSaw = id(f.saw)
    }
  }
  const fixed = Array.from(deal, (r) => r !== -1)
  const free = fixed.flatMap((f, i) => (f ? [] : [i]))
  const pool = left.flatMap((n, r) => Array<number>(n).fill(r))
  for (let i = pool.length - 1; i > 0; i--) { const j = int(g, i + 1), t = pool[i]!; pool[i] = pool[j]!; pool[j] = t }
  free.forEach((at, k) => { deal[at] = pool[k]! })
  /** Start where what I saw can be true. */
  const put = (at: number, r: number): boolean => {
    if (fixed[at] || deal[at] === r) return deal[at] === r
    const from = free.find((j) => deal[j] === r && !met.includes(j) && !looks.some(([l, x]) => l === j && x === r))
    if (from === undefined) return false
    deal[from] = deal[at]!
    deal[at] = r
    return true
  }
  for (const s of met) if (!put(s, meeting)) put(s, CAT)
  for (const [at, r] of looks) put(at, r)
  /** I was told who has these, so the others lie in the vats. */
  const onlyVat = (r: number): boolean => (allMonsters && r === MON) || (allPairs && r === PAIR)
  for (const i of free) if (i < N && !met.includes(i) && onlyVat(deal[i]!)) for (const j of free) if (j >= N && !onlyVat(deal[j]!)) { const t = deal[i]!; deal[i] = deal[j]!; deal[j] = t; break }

  // Whom the swappers picked, where nobody has said.
  const p = { thief: int(g, N), t1: 0, t2: 1, chief: int(g, VATS) }
  const rePick = () => { p.t1 = int(g, N); do p.t2 = int(g, N); while (p.t2 === p.t1) }
  rePick()
  const other = (me_: number, not: number): number => { let s = (me_ + 1) % N; if (s === not) s = (s + 1) % N; return s }

  // The Copycat in the deal the walk stands on: its seat or -1, whom it copied, as what it plays, and the two places it swapped.
  let at = -1, to = -1, as = -1, here = -1, there = -1
  /**
   * `says`: it copied whom it says it did, if that can be so. Otherwise `of`. Then its picks: one player, a second one, a vat.
   * Players are counted on from its own seat, wherever that is, so that each of the others is as likely as the next.
   */
  const c = { says: true, of: 0, one: 0, two: 0, vat: 0 }
  const reCopy = () => { c.says = g() < 0.5; c.of = int(g, N - 1) }
  const reUse = () => { c.one = int(g, N - 1); c.two = int(g, N - 2); c.vat = int(g, VATS) }
  const on = (k: number): number => (at + 1 + k) % N
  if (cat) { reCopy(); reUse() }
  let word = false
  const find = (): void => {
    at = here = there = -1
    word = false
    if (!cat) return
    for (let i = 0; i < N; i++) if (deal[i] === CAT) at = i
    if (at < 0) return
    const s = at === me ? mine : tales[at], told = s && s.c === CAT && s.from >= 0 ? s : null
    word = told !== null && (at === me || (c.says && deal[told.from] === told.p))
    to = word ? told!.from : on(c.of)
    as = deal[to]!
    const did = told && to === told.from && as === told.p && told.a >= 0 ? told : null
    if (as === THIEF) { here = at; there = did ? did.a : on(c.one) }
    else if (as === TECH) { here = did ? did.a : on(c.one); there = did ? did.b : on(c.two < c.one ? c.two : c.two + 1) }
    else if (as === CHIEF) { here = at; there = N + (did ? did.a : c.vat) }
  }
  /** What lay there once the Copycat had swapped. */
  const after = (spot: number): number => deal[spot === here ? there : spot === there ? here : spot]!
  /** What this seat plays as: its card, or the one it copied. */
  const plays = (i: number): number => (i === at ? as : deal[i]!)
  /** The cards at dawn in the deal the walk stands on. What an honest player says they did is what they did. */
  const night = (): Int8Array => {
    find()
    const q = { thief: p.thief, t1: p.t1, t2: p.t2, chief: p.chief }
    for (let i = 0; i < N; i++) {
      const s = i === me ? mine : tales[i]
      if (!s || s.c !== deal[i] || s.a < 0) continue
      if (s.c === THIEF) q.thief = s.a; else if (s.c === TECH) { q.t1 = s.a; q.t2 = s.b } else if (s.c === CHIEF) q.chief = s.a
    }
    const seats: Role[] = [], vats: Role[] = []
    for (let i = 0; i < T; i++) (i < N ? seats : vats).push(ROLES[deal[i]!]!)
    const alone = seats.filter((_, i) => plays(i) === MON).length === 1
    const choices = seats.map((r, i): NightChoice => {
      if (i === at) switch (as) {
        case PSY: return { kind: 'player', seat: (i + 1) % N }
        case THIEF: return { kind: 'player', seat: there }
        case TECH: return { kind: 'pair', seats: [here, there] }
        case CHIEF: return { kind: 'vat', vat: there - N }
        default: return { kind: 'none' }
      }
      switch (r) {
        case 'monster': return alone ? { kind: 'vat', vat: 0 } : { kind: 'none' }
        case 'psychic': return { kind: 'player', seat: (i + 1) % N }
        case 'thief': return { kind: 'player', seat: q.thief === i ? (i + 1) % N : q.thief }
        case 'tech': { const a = q.t1 === i ? other(i, q.t2) : q.t1; return { kind: 'pair', seats: [a, q.t2 === i ? other(i, a) : q.t2] } }
        case 'chief': return { kind: 'vat', vat: q.chief }
        default: return { kind: 'none' }
      }
    })
    const { final } = resolveNight({ seats, vats }, choices, at < 0 ? null : to)
    const out = new Int8Array(T)
    final.seats.forEach((r, i) => { out[i] = id(r) })
    final.vats.forEach((r, i) => { out[N + i] = id(r) })
    return out
  }
  // Only these need to know how the night ended. Working it out is the slow part.
  const needsDawn = guardSaw >= 0 || tales.some((s, i) => s && i !== me && (HIDDEN[s.p] || (s.p === GUARD && s.x >= 0)))
  /** Said as often as the round has it by somebody earlier. A liar seldom picks a card that is taken, so a later one is believed more. */
  const late = tales.map((s, i) => s !== null && tales.filter((o, j) => j !== i && o?.c === s.c && o.order < s.order).length >= count[s.c]!)

  /** How much of what I saw myself is false in this deal. */
  const wrong = (): number => {
    let n = 0
    for (const [spot, r] of looks) if (after(spot) !== r) n++
    if (meeting >= 0) for (let i = 0; i < N; i++) if (i !== me && (plays(i) === meeting) !== met.includes(i)) n++
    return n
  }
  /** The card a Copycat said this seat was dealt, before this seat spoke. A liar then says that card too, as somebody honest would. */
  const named = tales.map((s, i) => tales.find((o) => o?.from === i && !HIDDEN[o.p] && s !== null && o.order < s.order)?.p ?? -1)

  /**
   * How often somebody who makes up a copy names this player and this card, as play.ts does it: the card they said they were
   * dealt, or one by its count, and hardly ever a Clone. 1 for a story without a copy. Without this, a copy that checks out
   * would speak against its teller, because the truth has to be about one player too.
   */
  const madeUp = tales.map((s) => {
    if (!s || s.from < 0) return 1
    const o = tales[s.from], could = crewCards - count[CAT]! - count[PAIR]!
    return (o && o.order < s.order ? (o.c === s.p ? 0.9 : 0.1 / kinds.length) : s.p === PAIR || HIDDEN[s.p] ? 0.02 : count[s.p]! / could) / (N - 1)
  })

  const weigh = (): number => {
    if (me >= 0) for (let i = 0; i < N; i++) if (!fixed[i] && onlyVat(deal[i]!) && !met.includes(i)) return 0
    const dawn = needsDawn ? night() : null
    if (!dawn) find()
    let w = guardSaw >= 0 && dawn![me] !== guardSaw ? 1e-5 : 1
    // All of `of` lead to the one it says, and together they weigh as much as one of them.
    if (word && at !== me) w /= N - 1
    if (unsure) w *= PASSING ** wrong()
    for (let i = 0; i < N; i++) {
      const s = tales[i]
      if (i === me || !s) continue
      const d = deal[i]!, k = plays(i)
      if (s.changed) { w *= HIDDEN[k] ? 1 : 0.25 * (s.c === d ? 1 : 0.5); continue }
      if (!HIDDEN[k]) { // the crew tell the truth, nearly always
        if (s.c !== d) { w *= (HIDDEN[s.p] ? 0.004 : 0.05 * share(s.c)) * madeUp[i]!; continue }
        let f = 0.93
        // The Copycat looked before anything was swapped, everybody else after its own swap.
        const see = (spot: number): number => (d === CAT ? deal[spot]! : after(spot))
        if (s.from >= 0 && (s.from !== to || s.p !== k)) f *= (HIDDEN[s.p] ? 0.002 : 0.02) / (N - 1)
        else if (s.p === PSY && s.a >= 0) f *= s.b < 0 ? (see(s.a) === s.x ? 1 : 0.02) : (see(N + s.a) === s.x && see(N + s.b) === s.y ? 1 : 0.02)
        else if (s.p === THIEF && s.a >= 0) { const got = see(s.a); f *= HIDDEN[got] ? (s.x === got ? 0.1 : 0.9 / kinds.length) : s.x === got ? 1 : 0.02 }
        else if (s.p === GUARD && s.x >= 0) f *= HIDDEN[dawn![i]!] ? (s.x === d ? 0.9 : 0.05) : s.x === dawn![i] ? 1 : 0.02
        else if (s.p === PAIR && s.a >= -1) {
          // Whoever met two others, one of them the Copycat, may have named one.
          const said = Number(s.a >= 0) + Number(s.b >= 0)
          let all = 0, right = 0
          for (let j = 0; j < N; j++) if (j !== i && plays(j) === PAIR) { all++; if (j === s.a || j === s.b) right++ }
          f *= right < said || (said === 0 && all > 0) ? 0.02 : all > said ? 0.5 : 1
        }
        w *= f
        continue
      }
      if (HIDDEN[s.p]) { w *= s.c === d && s.p === k && (s.from < 0 || s.from === to) ? (dawn![i] !== d ? 0.35 : 0.04) : s.from < 0 ? 0.02 : 0.02 / (N - 1); continue }
      // A Copycat on the bad side says it is the Copycat, and lies about the copy. Anybody else there seldom claims that card.
      let f = d === CAT ? (s.c === CAT ? 0.95 : 0.05 * share(s.c)) : 0.9 * (named[i]! >= 0 ? (s.c === named[i] ? 0.9 : 0.1 * share(s.c)) : share(s.c) * (s.c === CAT ? 0.2 : 1)) * (late[i] ? 0.15 : 1)
      // Twice where the name fits: `says` leads the walk past a Copycat that lies then, so it stands there half as often.
      f *= madeUp[i]! * (d === CAT && s.from >= 0 && deal[s.from] === s.p ? 2 : 1)
      if (s.p === PSY && s.a >= 0) f *= s.b >= 0 ? 1 / 3 / (kinds.length * 2) : s.x === MON ? (deal[s.a] === MON && k !== QUIT ? 0.02 : 0.4) : 0.6 / kinds.length
      else if (s.p === THIEF && s.a >= 0) f *= tales[s.a]?.c === s.x ? 0.6 : 0.4 / kinds.length
      else if (s.p === GUARD && s.x >= 0) f *= s.x === s.c ? 0.85 : 0.15 / kinds.length
      else if (s.p === PAIR && s.a >= -1) f *= s.a < 0 ? 0.85 : 0.1 / N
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
      const old = { ...p }, was = { ...c }
      if (cat && g() < 0.6) { if (g() < 0.5) reCopy(); else reUse() }
      else if (u < 0.84) p.thief = int(g, N); else if (u < 0.92) rePick(); else p.chief = int(g, VATS)
      const v = weigh()
      if (v >= w || g() * w < v) w = v
      else { Object.assign(p, old); Object.assign(c, was) }
    }
    // Two steps in a row stand on nearly the same deal, so every fourth is looked at.
    if (k < warm || k % 4) continue
    const dawn = night()
    if (unsure && wrong() && (n || k < steps - 4)) continue
    n++
    // The Copycat's card counts as the one it copied, whoever holds it now, or as Regular Crew out of a vat.
    for (let i = 0; i < N; i++) if (dawn[i] === CAT) dawn[i] = at < 0 ? CREW : as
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
