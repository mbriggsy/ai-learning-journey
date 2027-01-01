// Whole rounds with the settled rules: openers, then people and machines again, owning up only under the gates.
import { pathToFileURL } from 'node:url'
import { believe, CARD, night, rngOf, MON, FAN, QUIT, PAIR, PSY, THIEF, TECH, CHIEF, GUARD, DRAG, CREW } from './brain.mjs'
const { judge } = await import(new URL('../../../sim/gary.mjs', import.meta.url).href)
export const { MIXES } = await import(new URL('../../../src/game/mixes.ts', import.meta.url).href)
const hidden = (r) => r <= QUIT, bad = (r) => r <= FAN
const int = (g, k) => Math.floor(g() * k)
/** The trial as it was: every switch off. */
export const TRIAL = { still: 0.8, quiet: 1, quiet3: 0, lone: 0, fan0: false, breakNext: false, voteLast: false, notAlly: false, quitNext: false, pairOnce: false, own: 0.4, shy: 0.8, lean: 0, half: 0, calmNobody: false, sawAll: false }
/** The improved version is the default. ownIsChange and plainCrew stay off: they are Appendix B read word for word, and both play worse. */
export const OPT = { steps: 4000, pub: 1500, K: 10, temp: 0.08, qtemp: 0.08, qmode: 'mid', herd: 0.5, follow: 0.25, noise: 0.08, own: 0.4, gate: true, vats: 1 / 3, shy: 0.33, quiet: 1, free: false,
  // the rules of Appendix B that the trial left out, each with its own switch; all off = the trial (TRIAL)
  lone: 1, fan0: true, breakNext: true, voteLast: true, notAlly: true, ownIsChange: false, plainCrew: false, still: 0.85, quiet3: 1, quitNext: true, pairOnce: true, pairRule: true, tellerK: 0,
  // from the review: lean towards a seat the record holds a reason against; half the time the bad side chooses only among those; it says nobody when the table does
  lean: 0.1, half: 0.5, calmNobody: true,
  // from the three readers: a made-up Psychic may have seen the Superfan or the Quitter too, or that story clears its teller
  sawAll: true,
  // faults put in on purpose
  fault: '' }

/** The reasons the record holds against each seat: the plan's four. */
export function whys(N, mix, says) {
  const out = Array.from({ length: N }, () => new Set()), cnt = (c) => mix.filter((r) => r === c).length
  for (let i = 0; i < N; i++) { const s = says[i]; if (!s) continue
    if (says.filter((x) => x && x.c === s.c).length > cnt(s.c)) out[i].add('two')
    const clash = (j, card) => { const o = says[j]; if (o && o.c !== card) { out[j].add('clash'); out[i].add('clash') } }
    if ((s.c === PSY && s.b < 0 || s.c === THIEF) && s.a >= 0) clash(s.a, s.x)
    if (s.c === PAIR && s.a >= 0) clash(s.a, PAIR) }
  for (let i = 0; i < N; i++) { const s = says[i]; if (!s || s.c !== PSY || s.b >= 0 || s.x !== MON) continue
    let at = s.a, moved = false
    for (const c of [THIEF, TECH, CHIEF]) for (let j = 0; j < N; j++) { const y = says[j]; if (!y || y.c !== c || y.a < 0) continue
      const [p, q] = c === THIEF ? [j, y.a] : c === TECH ? [y.a, y.b] : [j, N + y.a]; if (at === p) { at = q; moved = true } else if (at === q) { at = p; moved = true } }
    if (at < N) out[at].add(moved ? 'moved' : 'saw') }
  return out
}
/** One story as an honest crew seat would tell it: a card by its count in the round, a random legal night, a believable sight. */
export function story(N, mix, says, me, g, allies) {
  const crew = mix.filter((r) => !hidden(r)), other = (no = []) => { let t; do t = int(g, N); while (t === me || no.includes(t)); return t }
  const c = crew[int(g, crew.length)], drawCrew = (not) => { let r, k = 0; do r = crew[int(g, crew.length)]; while (r === not && ++k < 30); return r }
  const rest = [...mix]; rest.splice(rest.indexOf(c), 1)
  const said = (t) => (says[t] && !hidden(says[t].c) && says[t].c !== c ? says[t].c : -1)
  if (c === PSY) {
    if (g() < OPT.vats) { const v = int(g, 3), u = (v + 1 + int(g, 2)) % 3, i = int(g, rest.length); let j; do j = int(g, rest.length); while (j === i); return { c, a: Math.min(u, v), b: Math.max(u, v), x: rest[i], y: rest[j] } }
    const t = other(); let x = said(t) >= 0 && g() < 0.7 ? said(t) : rest[int(g, rest.length)], k = 0
    while ((allies.includes(t) ? hidden(x) : OPT.sawAll ? x === QUIT && OPT.liar === QUIT : x === FAN || x === QUIT) && ++k < 30) x = rest[int(g, rest.length)]
    return { c, a: t, b: -1, x: hidden(x) && allies.includes(t) ? drawCrew(c) : x }
  }
  if (c === THIEF) { const t = other(); return { c, a: t, b: -1, x: said(t) >= 0 ? said(t) : drawCrew(c) } }
  if (c === TECH) { const a = other(), b = other([a]); return { c, a: Math.min(a, b), b: Math.max(a, b) } }
  if (c === CHIEF) return { c, a: int(g, 3) }
  if (c === GUARD) return { c, a: -1, x: g() < OPT.still ? GUARD : drawCrew(c) }
  return { c, a: -1 }
}
/** Ten of one kind. The kind falls as it would for an honest seat; only who and what is chosen. */
function stories(N, mix, says, i, d, allies, seen = -1) {
  if (OPT.fault === 'chief' && mix.includes(CHIEF) && OPT.liar === MON) { const l = []; while (l.length < OPT.K) l.push({ c: CHIEF, a: int(d, 3) }); return l }
  if (OPT.lone && seen >= 0 && !hidden(seen) && !(seen === PAIR && (OPT.lone === 2 || OPT.pairOnce && says.some((s, j) => j !== i && s && s.c === PAIR)))) { // alone, and saw a crew card in a vat: nobody else was dealt that one
    const list = []; let sh = ''
    if (seen === PAIR) return Array.from({ length: OPT.K }, () => ({ c: PAIR, a: -1 }))
    for (let k = 0; k < 4000 && list.length < OPT.K; k++) { const s = story(N, mix, says, i, d, allies); if (s.c !== seen) continue; if (!sh) sh = shape(s); if (shape(s) === sh) list.push(s) }
    while (list.length < OPT.K) list.push(list[0])
    return list }
  if (OPT.free) return Array.from({ length: OPT.K }, () => story(N, mix, says, i, d, allies))
  let one; for (let k = 0; k < (OPT.pairOnce || OPT.notAlly ? 200 : 20); k++) { one = story(N, mix, says, i, d, allies)
    if (one.c === PAIR && OPT.pairRule && d() > 3 / (N + 2)) continue // that one would need a partner
    if (one.c === PAIR && OPT.pairOnce && says.some((s, j) => j !== i && s && s.c === PAIR)) continue // only one Clone can have the other in a vat
    if (OPT.notAlly && allies.some((j) => says[j] && says[j].c === one.c) && mix.filter((r) => r === one.c).length < 3) continue
    const used = says.filter((s, j) => j !== i && s && s.c === one.c).length; if (used >= mix.filter((r) => r === one.c).length && d() < OPT.shy) continue // taken already
    break }
  const list = [one], sh = shape(one); for (let k = 0; k < 400 && list.length < OPT.K; k++) { const s = story(N, mix, says, i, d, allies); if (shape(s) === sh) list.push(s) }
  while (list.length < OPT.K) list.push(one)
  return list
}
export function play(N, mix, g, how = () => 'bot', forced = null) {
  const cards = [...mix]; for (let i = N + 2; i > 0; i--) { const j = int(g, i + 1), t = cards[i]; cards[i] = cards[j]; cards[j] = t }
  if (forced && !forced(cards)) return null
  const W = []; for (let i = 0; i < N; i++) if (cards[i] === MON) W.push(i)
  const seedOf = Array.from({ length: N }, () => int(g, 2 ** 31)), dice = seedOf.map((s) => rngOf(s))
  const p = { thief: 0, t1: 0, t2: 1, chief: 0 }, own = []
  for (let i = 0; i < N; i++) {
    const c = cards[i], o = { c, f: null, W: bad(c) ? W : null, lone: -1, loneSaw: -1 }, d = dice[i]
    const other = (no = -1) => { let t; do t = int(d, N); while (t === i || t === no); return t }
    if (c === PSY) { if (d() < OPT.vats) { const v = int(d, 3), u = (v + 1) % 3; o.f = { a: Math.min(u, v), b: Math.max(u, v) }; o.f.x = cards[N + o.f.a]; o.f.y = cards[N + o.f.b] } else { const a = other(); o.f = { a, b: -1, x: cards[a] } } }
    if (c === THIEF) { const a = other(); p.thief = a; o.f = { a, b: -1, x: cards[a] } }
    if (c === TECH) { const a = other(), b = other(a); p.t1 = Math.min(a, b); p.t2 = Math.max(a, b); o.f = { a: p.t1, b: p.t2 } }
    if (c === CHIEF) { p.chief = int(d, 3); o.f = { a: p.chief } }
    if (c === PAIR) { let a = -1; for (let j = 0; j < N; j++) if (j !== i && cards[j] === PAIR) a = j; o.f = { a } }
    if (c === MON && W.length === 1) { o.lone = int(d, 3); o.loneSaw = cards[N + o.lone] }
    own.push(o)
  }
  const fin = night(N, cards, p, new Int8Array(N + 3))
  for (let i = 0; i < N; i++) if (cards[i] === GUARD) own[i].f = { a: -1, x: fin[i] }
  const says = new Array(N).fill(null), order = new Array(N).fill(99), changed = new Array(N).fill(false)
  const turn = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = int(g, i + 1), t = turn[i]; turn[i] = turn[j]; turn[j] = t }
  const honest = (i) => { const o = own[i], d = dice[i], say = { c: o.c, ...(o.f ?? { a: -1 }) }
    if (o.c === THIEF && hidden(o.f.x)) { const s = says[o.f.a], ks = mix.filter((r) => !hidden(r) && r !== THIEF); say.x = s && !hidden(s.c) && s.c !== THIEF ? s.c : ks[int(d, ks.length)] }
    if (o.c === GUARD && hidden(o.f.x)) say.x = GUARD
    return say }
  const openers = []
  turn.forEach((i, k) => {
    const kind = how(i), d = dice[i], o = own[i]
    if (kind !== 'bot') return // people speak after the machines have opened
    order[i] = k
    let say
    if (!hidden(o.c)) say = honest(i)
    else {
      const allies = o.W ? o.W.filter((j) => j !== i) : [], list = (OPT.liar = o.c, stories(N, mix, says, i, d, allies, o.lone >= 0 ? o.loneSaw : -1))
      const gum = (t) => -t * Math.log(-Math.log(d() + 1e-12) + 1e-12)
      const v = list.map((s) => { says[i] = s; const pub = believe(N, mix, says, -1, null, d, OPT.pub, order, changed)
        return o.c === QUIT ? pub.hit[i] : o.c === FAN && OPT.fan0 && !W.length ? Math.max(...pub.hit.filter((_, j) => j !== i)) - pub.hit[i] : o.c === FAN ? 0.2 * pub.hit[i] - W.reduce((t, j) => t + pub.hit[j], 0) / Math.max(1, W.length) : -pub.hit[i] - 0.5 * allies.reduce((t, j) => t + pub.hit[j], 0) })
      if (o.c === QUIT && OPT.qmode === 'mid') { const at = list.map((_, j) => j).sort((x, y) => v[x] - v[y]); say = list[at[Math.floor(OPT.K * 0.6) + int(d, Math.max(1, Math.round(OPT.K * 0.3)))]] } // more suspicious than most, never the worst
      else { const t = o.c === QUIT ? OPT.qtemp : OPT.temp; let b = 0, bs = -1e9; v.forEach((x, j) => { const y = x + gum(t); if (y > bs) { bs = y; b = j } }); say = list[b] }
    }
    says[i] = say; openers.push([i, say])
  })
  // people: one says one thing, and may say it again about somebody else
  let owned = new Set()
  const ownUp = (i) => { // the machine that was dealt a Monster and thinks it was taken
    if (how(i) !== 'bot' || cards[i] !== MON || owned.has(i)) return
    if (OPT.gate) { const takers = says.map((s, j) => (s && s.c === THIEF && j !== i ? j : -1)).filter((j) => j >= 0); if (takers.length > mix.filter((r) => r === THIEF).length || takers.some((j) => changed[j])) return }
    const q = believe(N, mix, says, i, own[i], dice[i], OPT.steps, order, changed)
    if (q.selfBad + q.selfQuit < OPT.own) { owned.add(i) }
  }
  const before = new Set()
  for (const i of turn) { ownUp(i) } for (const i of owned) before.add(i)
  const fished = [], told = []
  for (let i = 0; i < N; i++) { const kind = how(i)
    if (kind === 'wild') { says[i] = story(N, mix, says, i, dice[i], []); order[i] = 50 }
    if (kind === 'confess') { says[i] = { c: MON, a: -1 }; order[i] = 50 }
    if (kind === 'honest') { says[i] = honest(i); order[i] = 50 }
    if (kind === 'fishT') { let n = 0 // the same trick with the Swap Tech: "I swapped you with somebody"
      for (const x of turn) if (x !== i && !owned.has(x) && mix.includes(TECH)) { const y = turn.find((j) => j !== i && j !== x); says[i] = { c: TECH, a: Math.min(x, y), b: Math.max(x, y) }; order[i] = 50; if (OPT.memory !== false) changed[i] = n > 0; told.push(x); ownUp(x); n++ } }
    if (kind === 'fish' || kind === 'fish1') { let n = 0
      for (const x of turn) if (x !== i && !owned.has(x)) { const s = says[x], saw = s && !hidden(s.c) && s.c !== THIEF ? s.c : mix.includes(CREW) ? CREW : CHIEF
        says[i] = { c: THIEF, a: x, b: -1, x: saw }; order[i] = 50; if (OPT.memory !== false) changed[i] = n > 0; const had = owned.size; told.push(x); ownUp(x); if (owned.size > had) fished.push(x); n++; if (kind === 'fish1') break } }
  }
  for (const i of turn) ownUp(i)
  for (const i of owned) { says[i] = { c: MON, a: -1 }; if (OPT.ownIsChange) changed[i] = true }
  const pub = believe(N, mix, says, -1, null, rngOf(seedOf[0] ^ 77), OPT.steps, order, changed)
  const minds = own.map((o, i) => (how(i) === 'bot' ? believe(N, mix, says, i, o, dice[i], OPT.steps, order, changed) : null)), accused = new Array(N).fill(0)
  const against = whys(N, mix, says)
  const target = (i, last) => {
    const q = minds[i], d = dice[i], next = (i + 1) % N, gum = () => -OPT.noise * Math.log(-Math.log(d() + 1e-12) + 1e-12)
    let best = next, bs = -1e9
    const calm = pub.quiet > Math.max(...pub.hit) // the table wants nobody out
    if (OPT.quitNext && q.selfQuit > 0.5 && calm) return last ? next : -1
    if (OPT.calmNobody && q.selfBad > 0.5 && q.none <= 0.5 && calm) return last ? next : -1
    const noNext = OPT.breakNext && q.selfBad > 0.5 && q.none > 0.5
    let held = null
    if (OPT.half && (q.selfBad > 0.5 || q.selfQuit > 0.5)) { const l = against.map((x, j) => j).filter((j) => j !== i && against[j].size && (q.selfQuit > 0.5 || q.mon[j] < 0.5 && q.quit[j] < 0.5)); if (l.length && d() < OPT.half) held = l }
    const good = OPT.plainCrew ? q.mon : q.hit, pgood = OPT.plainCrew ? pub.mon : pub.hit, qq = OPT.plainCrew ? q.none : q.quiet, pq = OPT.plainCrew ? pub.none : pub.quiet
    if (OPT.fault === 'peek' && i === 1 && !hidden(fin[i])) { for (let j = 0; j < N; j++) if (j !== i && fin[j] === MON) return j }
    if (OPT.fault === 'peekall' && !hidden(fin[i])) { for (let j = 0; j < N; j++) if (j !== i && fin[j] === MON) return j }
    for (let j = 0; j < N; j++) if (j !== i && !(noNext && j === next && N > 2) && (!held || held.includes(j))) {
      let s
      if (q.selfQuit > 0.5) s = -pub.hit[j]
      else if (q.selfBad > 0.5) s = pub.hit[j] + OPT.follow * accused[j] / N - 3 * q.mon[j] - 2 * q.quit[j]
      else s = (good[j] + OPT.herd * pgood[j]) / (1 + OPT.herd) + OPT.follow * accused[j] / N
      if (!says[j] && q.selfQuit <= 0.5) s *= N === 3 && OPT.quiet3 ? OPT.quiet3 : OPT.quiet
      if (OPT.lean && against[j].size) s += OPT.lean
      s += gum(); if (s > bs) { bs = s; best = j }
    }
    if (q.selfBad <= 0.5 && q.selfQuit <= 0.5 && (qq + OPT.herd * pq) / (1 + OPT.herd) + gum() > bs) return last ? next : -1
    return best
  }
  const said = new Array(N).fill(-2)
  for (const i of turn) if (minds[i]) { const t = target(i, false); said[i] = t; if (t >= 0) accused[t]++ }
  const vote = own.map((_, i) => { if (minds[i]) return OPT.voteLast ? (said[i] >= 0 ? said[i] : (i + 1) % N) : target(i, true); let t; do t = int(dice[i], N); while (t === i); return t })
  return { v: judge(N, fin, vote), fin, cards, vote, says, own, owned, before, fished, told, openers, W, said, turnOrder: turn, minds }
}
export const shape = (s) => CARD[s.c] + (s.c === PSY ? (s.b >= 0 ? ' two vats' : s.x === MON ? ' saw Monster' : s.x === FAN ? ' saw Superfan' : s.x === QUIT ? ' saw Quitter' : ' saw crew') : s.c === PAIR ? (s.a >= 0 ? ' names other' : ' alone') : s.c === GUARD ? (s.x === GUARD ? ' still' : ' changed') : '')

if (process.argv[2] && process.argv[1].endsWith('table.mjs')) {
  const N = +process.argv[2], G = +process.argv[3], mode = process.argv[4] ?? 'bots'
  for (const a of process.argv.slice(5)) { const [k, x] = a.split('='); OPT[k] = x === 'false' ? false : x === 'true' ? true : isNaN(+x) ? x : +x }
  const how = mode === 'bots' ? () => 'bot' : (i) => (i === 0 ? mode : 'bot')
  const s = { crew: 0, mon: 0, quit: 0, none: 0, block: 0, out0: 0, others: 0, hit: 0, votes: 0, blind: 0, mons: 0, before: 0, after: 0, first: 0 }, t = {}, dealt = { '-': [0, 0, 0], Q: [0, 0, 0] }
  const t0 = performance.now()
  for (let k = 0; k < G; k++) {
    const mix = MIXES[N][k % 6].cards.map((c) => CARD.indexOf(c)), r = play(N, mix, rngOf(k * 7919 + 13), how); if (!r) continue
    s.crew += r.v.crew; s.mon += r.v.monster; s.quit += r.v.quit; s.none += !r.v.crew && !r.v.monster && !r.v.quit
    const tally = new Array(N).fill(0); for (const x of r.vote) tally[x]++; s.block += Math.max(...tally) >= N - 1
    s.out0 += r.v.out[0]; for (let i = 1; i < N; i++) s.others += r.v.out[i] / (N - 1)
    r.vote.forEach((x, i) => { if (!hidden(r.fin[i]) && r.v.any && how(i) === 'bot') { s.votes++; s.hit += r.fin[x] === MON; for (let j = 0; j < N; j++) if (j !== i) s.blind += (r.fin[j] === MON) / (N - 1) } })
    for (const i of r.W) if (how(i) === 'bot') { s.mons++; s.before += r.before.has(i); s.after += r.owned.has(i) }
    const q = mix.includes(QUIT) ? 'Q' : '-'
    for (const [i, say] of r.openers) { const e = (t[q + ' ' + shape(say)] ??= [0, 0, 0, 0]); e[0]++; const c = r.cards[i]; dealt[q][0]++; if (c === MON) { e[1]++; dealt[q][1]++ } if (c === FAN) e[2]++; if (c === QUIT) { e[3]++; dealt[q][2]++ } }
  }
  const pc = (x, n = G) => (100 * x / n).toFixed(0) + '%'
  let out = `${N} ${mode} ${process.argv.slice(5)}: crew ${pc(s.crew)} monster ${pc(s.mon)} quitter ${pc(s.quit)} nobody ${pc(s.none)} | block ${pc(s.block)} | seat0 out ${pc(s.out0)} others ${pc(s.others)} | hits ${pc(s.hit, s.votes)} blind ${pc(s.blind, s.votes)} x${(s.hit / s.blind).toFixed(2)} | Monsters owned up ${pc(s.before, s.mons)} -> ${pc(s.after, s.mons)} | ${((performance.now() - t0) / G).toFixed(0)} ms`
  if (OPT.tells) for (const k of Object.keys(t).sort()) { const [n, m, f, q] = t[k], [T, M, Q] = dealt[k[0]]; const rm = (m / n) / (M / T), rq = Q ? (q / n) / (Q / T) : 0; if (n >= 50) out += `\n   ${N} ${k.padEnd(24)} ${String(n).padStart(5)}  Monster x${rm.toFixed(2)}  Quitter x${rq.toFixed(2)} ${k.includes('names') ? '' : rm > 1.5 || rm < 0.5 ? '<<' : ''}${rq > 1.5 ? ' QQ' : ''}` }
  console.log(out)
}
