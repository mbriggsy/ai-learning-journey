// Throwaway: can a seat reason from its own view plus what was said, when people are silent, wrong or lying?
// A walk over possible deals (swap two cards, keep by weight), instead of sim/gary.mjs's exact list.
export const CARD = ['monster', 'superfan', 'leaver', 'pair', 'psychic', 'thief', 'tech', 'chief', 'guard', 'dragger', 'crew']
export const OPTB = { night: null, share: true, vats: 1 / 3, still: 0.04, gone: 0.35 }
export const [MON, FAN, QUIT, PAIR, PSY, THIEF, TECH, CHIEF, GUARD, DRAG, CREW] = CARD.keys()
const hidden = (r) => r <= QUIT, bad = (r) => r <= FAN
export function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const int = (g, k) => Math.floor(g() * k)

/** One world's night. cards: seats then vats. picks: per role. Returns the final cards. */
export function night(N, cards, p, out) {
  for (let i = 0; i < N + 3; i++) out[i] = cards[i]
  let th = -1, te = -1, ch = -1
  for (let i = 0; i < N; i++) { const r = cards[i]; if (r === THIEF) th = i; else if (r === TECH) te = i; else if (r === CHIEF) ch = i }
  if (th >= 0) { const a = p.thief === th ? (th + 1) % N : p.thief, t = out[th]; out[th] = out[a]; out[a] = t }
  if (te >= 0) { let a = p.t1, b = p.t2; if (a === te) a = (te + 1) % N === b ? (te + 2) % N : (te + 1) % N; if (b === te) b = (te + 1) % N === a ? (te + 2) % N : (te + 1) % N; const t = out[a]; out[a] = out[b]; out[b] = t }
  if (ch >= 0) { const t = out[ch]; out[ch] = out[N + p.chief]; out[N + p.chief] = t }
  return out
}

/**
 * What seat `me` (or the public, -1) should think. says[i]: null, or { c, a, b, x, y } as in the sim. own: my own dealt card and facts.
 * Always the same number of steps, whatever I hold.
 */
export function believe(N, mix, says, me, own, g, steps = 6000, order = null, changed = null) {
  const T = N + 3, cnt = new Array(11).fill(0); for (const r of mix) cnt[r]++
  const kinds = []; for (let r = 3; r < 11; r++) if (cnt[r]) kinds.push(r)
  const cards = new Int8Array(T).fill(-1), fixed = new Array(T).fill(false), fin0 = new Int8Array(T), fin1 = new Int8Array(T), dusk = OPTB.night ?? night
  let fin = fin0, cur = fin1 // fin: the deal being weighed. cur: the deal the walk stands on.
  const left = [...cnt], fix = (i, r) => { if (cards[i] < 0 && left[r] > 0) { cards[i] = r; fixed[i] = true; left[r]-- } }
  let noMonster = false, W = null, pairAt = -2, guardSaw = -1
  if (me >= 0) {
    fix(me, own.c)
    if (own.W) { W = own.W; for (const j of W) fix(j, MON) }
    if (own.lone >= 0) fix(N + own.lone, own.loneSaw)
    if (own.c === PSY && own.f) { if (own.f.b < 0) fix(own.f.a, own.f.x); else { fix(N + own.f.a, own.f.x); fix(N + own.f.b, own.f.y) } }
    if (own.c === THIEF && own.f) fix(own.f.a, own.f.x)
    if (own.c === PAIR && own.f) { pairAt = own.f.a; if (pairAt >= 0) fix(pairAt, PAIR) }
    if (own.c === GUARD && own.f) guardSaw = own.f.x
  }
  const pool = []; for (let r = 0; r < 11; r++) for (let k = 0; k < left[r]; k++) pool.push(r)
  const free = []; for (let i = 0; i < T; i++) if (!fixed[i]) free.push(i)
  // start: shuffle, then put cards that may not be at the table into vats
  for (let i = pool.length - 1; i > 0; i--) { const j = int(g, i + 1), t = pool[i]; pool[i] = pool[j]; pool[j] = t }
  free.forEach((i, k) => { cards[i] = pool[k] })
  const onlyVat = (r) => (W && r === MON) || (pairAt === -1 && r === PAIR)
  for (const i of free) if (i < N && onlyVat(cards[i])) for (const j of free) if (j >= N && !onlyVat(cards[j])) { const t = cards[i]; cards[i] = cards[j]; cards[j] = t; break }
  const p = { thief: int(g, N), t1: 0, t2: 1, chief: int(g, 3) }
  const rePick = () => { p.t1 = int(g, N); do p.t2 = int(g, N); while (p.t2 === p.t1) }; rePick()
  // An honest player's pick is the one they said; my own is the one I made.
  const q = { thief: 0, t1: 0, t2: 0, chief: 0 }
  const picks = () => {
    q.thief = p.thief; q.t1 = p.t1; q.t2 = p.t2; q.chief = p.chief
    for (let i = 0; i < N; i++) { const s = i === me ? own.f && { ...own.f, c: own.c } : says[i]; if (!s || s.c !== cards[i] || s.a < 0) continue
      if (s.c === THIEF) q.thief = s.a; else if (s.c === TECH) { q.t1 = s.a; q.t2 = s.b } else if (s.c === CHIEF) q.chief = s.a }
    return q
  }
  const claimedBefore = says.map((s, i) => { if (!s) return false; let used = 0; for (let j = 0; j < N; j++) if (j !== i && says[j] && says[j].c === s.c && (!order || order[j] < order[i])) used++; return used >= cnt[s.c] })
  const crewN = kinds.reduce((t, r) => t + cnt[r], 0), share = (r) => (OPTB.share ? cnt[r] / crewN : 1 / kinds.length)
  const weigh = () => {
    if (me >= 0) for (let i = 0; i < N; i++) if (!fixed[i] && onlyVat(cards[i])) return 0
    dusk(N, cards, picks(), fin)
    let w = 1
    if (guardSaw >= 0 && fin[me] !== guardSaw) w *= 1e-5
    for (let i = 0; i < N; i++) {
      const s = says[i]; if (i === me || !s) continue
      const d = cards[i]
      if (changed && changed[i]) { // two stories: hardly evidence, and honest people seldom do it
        w *= hidden(d) ? 1 : 0.25 * (s.c === d ? 1 : 0.5); continue }
      if (!hidden(d)) {
        if (s.c !== d) { w *= hidden(s.c) ? 0.004 : 0.05 * share(s.c); continue }
        let f = 0.93
        if (d === PSY && s.a >= 0) f *= s.b < 0 ? (cards[s.a] === s.x ? 1 : 0.02) : (cards[N + s.a] === s.x && cards[N + s.b] === s.y ? 1 : 0.02)
        else if (d === THIEF && s.a >= 0) { const got = cards[s.a]; f *= hidden(got) ? (s.x === got ? 0.1 : 0.9 / kinds.length) : s.x === got ? 1 : 0.02 }
        else if (d === GUARD && s.x >= 0) f *= hidden(fin[i]) ? (s.x === GUARD ? 0.9 : 0.05) : s.x === fin[i] ? 1 : 0.02
        else if (d === PAIR && s.a >= -1) { let o = -1; for (let j = 0; j < N; j++) if (j !== i && cards[j] === PAIR) o = j; f *= o === s.a ? 1 : 0.02 }
        w *= f
      } else {
        if (hidden(s.c)) { w *= s.c === d ? (fin[i] !== d ? OPTB.gone : OPTB.still) : 0.02; continue }
        let f = 0.9 * share(s.c) * (claimedBefore[i] ? 0.15 : 1)
        if (s.c === PSY && s.a >= 0) f *= s.b >= 0 ? OPTB.vats / (kinds.length * 2) : s.x === MON ? (cards[s.a] === MON && d !== QUIT ? 0.02 : 0.4) : 0.6 / kinds.length
        else if (s.c === THIEF && s.a >= 0) f *= says[s.a] && says[s.a].c === s.x ? 0.6 : 0.4 / kinds.length
        else if (s.c === GUARD && s.x >= 0) f *= s.x === GUARD ? 0.85 : 0.15 / kinds.length
        else if (s.c === PAIR) f *= s.a < 0 ? 0.85 : 0.1 / N
        w *= f
      }
    }
    return w
  }
  const r = { mon: new Float64Array(N), hit: new Float64Array(N), quit: new Float64Array(N), none: 0, quiet: 0, selfBad: 0, selfQuit: 0 }
  const keep = () => { const t = fin; fin = cur; cur = t }
  let w = weigh(), n = 0; if (w === 0) dusk(N, cards, picks(), fin); keep()
  const warm = Math.floor(steps / 5), F = free.length
  let stale = false
  for (let k = 0; k < steps; k++) {
    const u = g()
    if (u < 0.75 && F > 1) {
      const i = free[int(g, F)], j = free[int(g, F)]
      if (cards[i] !== cards[j]) { const t = cards[i]; cards[i] = cards[j]; cards[j] = t; const v = weigh(); if (v >= w || g() * w < v) { w = v; if (v > 0) keep(); else stale = true } else { cards[j] = cards[i]; cards[i] = t } }
      else { g() }
    } else {
      const o1 = p.thief, o2 = p.t1, o3 = p.t2, o4 = p.chief
      if (u < 0.84) p.thief = int(g, N); else if (u < 0.92) rePick(); else p.chief = int(g, 3)
      const v = weigh(); if (v >= w || g() * w < v) { w = v; if (v > 0) keep(); else stale = true } else { p.thief = o1; p.t1 = o2; p.t2 = o3; p.chief = o4 }
    }
    if (k < warm) continue
    n++
    if (stale) { dusk(N, cards, picks(), cur); stale = false }
    let any = false, fan = false
    for (let i = 0; i < N; i++) { if (cur[i] === MON) { any = true; r.mon[i]++; r.hit[i]++ } else if (cur[i] === QUIT) r.quit[i]++; else if (cur[i] === FAN) fan = true }
    if (!any) { r.none++; if (!fan) r.quiet++; for (let i = 0; i < N; i++) if (cur[i] === FAN) r.hit[i]++ }
    if (me >= 0) { if (bad(cur[me])) r.selfBad++; else if (cur[me] === QUIT) r.selfQuit++ }
  }
  for (const a of [r.mon, r.hit, r.quit]) for (let i = 0; i < N; i++) a[i] /= n
  r.none /= n; r.quiet /= n; r.selfBad /= n; r.selfQuit /= n
  return r
}
