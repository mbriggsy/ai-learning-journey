import { play, MIXES, OPT } from './table.mjs'
import { CARD, rngOf, MON, QUIT } from './brain.mjs'
OPT.shy = 0.8
const N = +process.argv[2], G = +process.argv[3], hid = (r) => r <= QUIT, pc = (a, b) => Math.round(100 * a / b)
const out = []; let block = 0, big = 0, quitOut = 0, quitAll = 0
for (let m = 0; m < 6; m++) { let c = 0, w = 0; const mix = MIXES[N][m].cards.map((x) => CARD.indexOf(x))
  for (let k = 0; k < G; k++) { const r = play(N, mix, rngOf((k + 1) * 1000003 + m * 7919)); c += r.v.crew; w += r.v.monster
    const t = Array(N).fill(0); let n = 0; r.vote.forEach((v, i) => { if (!hid(r.fin[i])) { t[v]++; n++ } }); if (n > 2) { big++; block += Math.max(...t) >= n - 1 }
    // the monster side voting for the Quitter while a Monster is aboard
    if (r.fin.slice(0, N).includes(MON)) r.vote.forEach((v, i) => { if (r.fin[i] === MON && r.cards[i] === MON) { quitAll++; quitOut += r.fin[v] === QUIT } }) }
  out.push(`${pc(c, G)}/${pc(w, G)}`) }
console.log(`${N} seats, crew/monster by mix: ${out.join('  ')} | crew all but one alike ${pc(block, big)}% | dealt-and-still Monsters voting for the Quitter ${pc(quitOut, quitAll)}%`)
const S = Math.min(500, G * 2); let line = `${N} seats, seat 0 out against the others:`
for (const how of ['silent', 'wild', 'honest', 'confess']) { let a = 0, b = 0; for (let k = 0; k < S; k++) { const r = play(N, MIXES[N][k % 6].cards.map((x) => CARD.indexOf(x)), rngOf(k * 1000003 + 5), (i) => i === 0 ? how : 'bot'); a += r.v.out[0]; for (let i = 1; i < N; i++) b += r.v.out[i] / (N - 1) } line += ` ${how} ${pc(a, S)}/${pc(b, S)}` }
console.log(line)
