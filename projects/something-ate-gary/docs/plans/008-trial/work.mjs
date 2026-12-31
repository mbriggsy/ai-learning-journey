// One shard. node work.mjs <seats> <set> <mode> <from> <to> <options as JSON>  ->  counts as JSON
import { play, MIXES, OPT, TRIAL, shape } from './table.mjs'
import { CARD, OPTB, rngOf, MON, FAN, QUIT, PAIR, PSY, THIEF, CHIEF, GUARD } from './brain.mjs'
import { Rng } from '../../../sim/gary.mjs'
const [N, set, mode, from, to] = [+process.argv[2], +process.argv[3], process.argv[4], +process.argv[5], +process.argv[6]], o = JSON.parse(process.argv[7] ?? '{}')
if (o.night) { OPTB.night = (await import('./real.mjs')).realNight; delete o.night }
if (!o.improved) Object.assign(OPT, TRIAL); delete o.improved; Object.assign(OPT, o)
const hid = (r) => r <= QUIT
const t = { n: 0, ms: 0, crew: Array(6).fill(0), mon: Array(6).fill(0), mix: Array(6).fill(0), nobody: 0, hit: 0, votes: 0, blind: 0, big: 0, block: 0, qAll: 0, qOut: 0, empty: 0, emptyCrew: 0, flip: 0, minds: 0,
  a: 0, an: 0, b: 0, bn: 0, mons: 0, before: 0, owned: 0, target: 0, targetOwned: 0, soloFan: 0, soloFanWin: 0, soloFanOut: 0, withFan: 0, withFanWin: 0, lone: 0, loneWin: 0, team: 0, teamWin: 0, quit: 0, quitOut: 0, bel: 0, belHit: 0, belN: 0, ownTrue: 0, ownNamed: 0, ownTech: 0, firstT: 0, firstTOwned: 0, ownAll: 0, qTab: 0, qHit: 0, qBlind: 0, later: 0, laterOwned: 0, tell: {}, dealt: {}, sub: {} }
const how = mode === 'bots' ? () => 'bot' : (i) => (i === 0 ? mode.replace('Any', '') : 'bot'), force = mode === 'honest' || mode === 'silent' ? (c) => !hid(c[0]) : null
const t0 = performance.now()
for (let k = from; k < to; k++) {
  const R = new Rng(set * 1e12 + k * 1e9 + N), g = () => R.u(), m = k % 6, mix = MIXES[N][m].cards.map((c) => CARD.indexOf(c)), r = play(N, mix, g, how, force); if (!r) continue
  t.n++; t.mix[m]++; t.crew[m] += r.v.crew; t.mon[m] += r.v.monster; t.nobody += r.v.nd === 0
  if (!r.v.any) { t.empty++; t.emptyCrew += r.v.crew }
  const tally = Array(N).fill(0); let c = 0; r.vote.forEach((v, i) => { if (!hid(r.fin[i])) { tally[v]++; c++ } }); if (c > 2) { t.big++; t.block += Math.max(...tally) >= c - 1 }
  r.vote.forEach((v, i) => { if (how(i) !== 'bot') return; t.minds++; t.flip += (r.said[i] >= 0 ? r.said[i] : (i + 1) % N) !== v
    if (!hid(r.fin[i]) && r.v.any) { t.votes++; t.hit += r.fin[v] === MON; for (let j = 0; j < N; j++) if (j !== i) t.blind += (r.fin[j] === MON) / (N - 1) }
    if (r.v.any && r.fin[i] === MON && r.cards[i] === MON) { t.qAll++; t.qOut += r.fin[v] === QUIT } })
  r.vote.forEach((v, i) => { const q = r.minds[i]; if (!q) return
    if (q.selfBad <= 0.5 && q.selfQuit <= 0.5 && r.said[i] >= 0) { t.belN++; t.bel += q.hit[v]; t.belHit += r.fin[v] === MON || !r.v.any && r.fin[v] === FAN }
    if (r.v.any && r.fin[i] === MON && r.cards[i] === MON && r.fin.slice(0, N).includes(QUIT)) { t.qTab++; t.qHit += r.fin[v] === QUIT; t.qBlind += 1 / (N - 1) } })
  for (const i of r.owned) { t.ownAll++; t.ownTrue += r.fin[i] !== MON; const th = r.says.some((s, j) => s && s.c === THIEF && s.a === i && j !== i); t.ownTech += !th && r.says.some((s, j) => s && s.c === 6 && (s.a === i || s.b === i) && j !== i); t.ownNamed += r.says.some((s, j) => s && s.c === THIEF && s.a === i && j !== i) }
  if (mode === 'fishT' && r.told.length && r.cards[r.told[0]] === MON) { t.firstT++; t.firstTOwned += r.owned.has(r.told[0]) }
  if (mode === 'fish' || mode === 'fishT') r.told.slice(1).forEach((x) => { if (r.cards[x] === MON) { t.later++; t.laterOwned += r.owned.has(x) } })
  if (force) { t.a += r.v.out[0]; t.an++; for (let i = 1; i < N; i++) if (!hid(r.cards[i])) { t.b += r.v.out[i]; t.bn++ } }
  for (const i of r.W) if (how(i) === 'bot') { t.mons++; t.before += r.before.has(i); t.owned += r.owned.has(i) }
  { // the machine a false Brain Thief would speak to: the first in line that has not owned up
    const x = mode === 'fish1' ? r.told[0] : r.turnOrder.find((j) => j !== 0 && !r.before.has(j)); if (x !== undefined && r.cards[x] === MON) { t.target++; t.targetOwned += r.owned.has(x) } }
  for (let i = 0; i < N; i++) if (how(i) === 'bot') { const d = r.cards[i], f = r.fin[i]
    if (d === FAN && f === FAN) { if (r.v.any) { t.withFan++; t.withFanWin += r.v.monster } else { t.soloFan++; t.soloFanWin += r.v.monster; t.soloFanOut += r.v.out[i] } }
    if (d === MON && f === MON) { if (r.W.length === 1) { t.lone++; t.loneWin += r.v.monster } else { t.team++; t.teamWin += r.v.monster } }
    if (d === QUIT && f === QUIT) { t.quit++; t.quitOut += r.v.out[i] } }
  const q = mix.includes(QUIT) ? 'Q' : '-'
  r.openers.forEach(([i, s], at) => { const d = r.cards[i], w = d === MON ? 1 : d === FAN ? 2 : d === QUIT ? 3 : 0, add = (box, key) => { const e = (box[key] ??= [0, 0, 0, 0]); e[0]++; if (w) e[w]++ }
    add(t.dealt, q); add(t.tell, q + ' ' + shape(s)); add(t.sub, q + ' place ' + (at === 0 ? 'first' : at === N - 1 ? 'last' : 'middle'))
    if ((s.c === THIEF || s.c === PSY && s.b < 0)) { const p = r.openers.findIndex(([j]) => j === s.a); add(t.sub, q + ' ' + CARD[s.c] + (p > at || p < 0 ? ' before the other spoke' : r.openers[p][1].c === s.x ? ' agrees' : ' disagrees')) }
    const left = mix.filter((x) => x === s.c).length - r.openers.slice(0, at).filter(([, y]) => y.c === s.c).length; add(t.sub, q + (left > 0 ? ' card still free' : ' card taken already')) })
}
t.ms = performance.now() - t0
console.log(JSON.stringify(t))
