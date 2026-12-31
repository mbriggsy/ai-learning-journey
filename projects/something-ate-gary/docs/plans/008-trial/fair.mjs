import { play, MIXES, OPT } from './table.mjs'
import { CARD, rngOf, QUIT } from './brain.mjs'
OPT.shy = 0.8
const N = +process.argv[2], G = +process.argv[3], how = process.argv[4], hid = (r) => r <= QUIT
OPT.quiet = +(process.argv[5] ?? 1)
let a = 0, an = 0, b = 0, bn = 0
for (let k = 0; k < G; k++) { const r = play(N, MIXES[N][k % 6].cards.map((x) => CARD.indexOf(x)), rngOf(k * 1000003 + 5), (i) => i === 0 ? how : 'bot', (c) => !hid(c[0])); if (!r) continue
  a += r.v.out[0]; an++; for (let i = 1; i < N; i++) if (!hid(r.cards[i])) { b += r.v.out[i]; bn++ } }
console.log(`${N} seats, ${how}, quiet ${OPT.quiet}: person dealt a crew card out ${(100 * a / an).toFixed(0)}%, machines dealt one ${(100 * b / bn).toFixed(0)}%  x${((a / an) / (b / bn)).toFixed(2)}  (${an})`)
