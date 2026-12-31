import { play, MIXES, OPT } from './table.mjs'
import { CARD, rngOf } from './brain.mjs'
OPT.quiet = 0.8
const G = +process.argv[2], N = +process.argv[3], line = []
for (const how of ['bot', 'silent', 'fish1', 'fish']) { let c = 0, m = 0, mons = 0, own = 0, block = 0, me = 0
  for (let k = 0; k < G; k++) { const r = play(N, MIXES[N][k % 6].cards.map((x) => CARD.indexOf(x)), rngOf(k * 7919 + 13), (i) => i === 0 ? how : 'bot'); c += r.v.crew; m += r.v.monster; me += r.v.out[0]; for (const i of r.W) if (i) { mons++; own += r.owned.has(i) } const t = Array(N).fill(0); r.vote.forEach((v) => t[v]++); block += Math.max(...t) >= N - 1 }
  line.push(`${how}: crew ${(100*c/G).toFixed(0)} mon ${(100*m/G).toFixed(0)} owned ${(100*own/mons).toFixed(1)} block ${(100*block/G).toFixed(0)} me out ${(100*me/G).toFixed(0)}`) }
console.log(N, line.join(' | '))
