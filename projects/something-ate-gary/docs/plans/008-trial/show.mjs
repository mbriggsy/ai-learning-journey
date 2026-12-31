// node show.mjs <config> [set]  the marks of one configuration
import { readdirSync, readFileSync, existsSync } from 'node:fs'
export function load(name, set = null) { const box = {}; if (!existsSync('out/' + name)) return box
  for (const f of readdirSync('out/' + name)) { const [N, mode, s] = f.split('-'); if (set !== null && +s !== set) continue; const t = JSON.parse(readFileSync(`out/${name}/${f}`, 'utf8')); (box[N] ??= {}); box[N][mode] = add(box[N][mode], t) } return box }
const add = (a, b) => { if (!a) return b; const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k]; o[k] = x === undefined ? y : y === undefined ? x : typeof x === 'number' ? x + y : Array.isArray(x) ? x.map((v, i) => v + y[i]) : add(x, y) } return o }
export const sum = (a) => a.reduce((x, y) => x + y, 0), pc = (a, b, d = 0) => b ? (100 * a / b).toFixed(d) : '-'
export function tells(b, min = 100, box = 'tell') { const l = []; for (const [k, e] of Object.entries(b[box])) { const d = b.dealt[k[0]]; if (e[0] < min) continue; const rm = (e[1] / e[0]) / (d[1] / d[0]), rq = d[3] ? (e[3] / e[0]) / (d[3] / d[0]) : null; l.push([k, e[0], rm, rq, (e[2] / e[0]) / (d[2] / d[0])]) } return l }
const LET = (k) => k.includes('names other')
if (process.argv[1]?.endsWith('show.mjs')) for (const name of process.argv.slice(2)) { const B = load(name); console.log('== ' + name)
  const row = (label, f) => console.log(label.padEnd(34) + [3, 4, 5, 6, 7, 8, 9, 10].map((N) => { try { return String(B[N] ? f(B[N], N) : '') } catch { return '' } }).map((s) => s.padStart(9)).join(''))
  row('seats', (b, N) => N)
  row('crew win %', ({ bots: b }) => pc(sum(b.crew), b.n, 1)); row('monster side win %', ({ bots: b }) => pc(sum(b.mon), b.n, 1))
  row('lowest mix, crew', ({ bots: b }) => Math.min(...b.crew.map((c, i) => 100 * c / b.mix[i])).toFixed(1)); row('lowest mix, monster', ({ bots: b }) => Math.min(...b.mon.map((c, i) => 100 * c / b.mix[i])).toFixed(1))
  row('votes on a Monster x blind', ({ bots: b }) => (b.hit / b.blind).toFixed(2)); row('crew alike %', ({ bots: b }) => pc(b.block, b.big, 1))
  row('tells: least x Monster', ({ bots: b }) => Math.min(...tells(b).filter((x) => !LET(x[0])).map((x) => x[2])).toFixed(2)); row('tells: most x Monster', ({ bots: b }) => Math.max(...tells(b).filter((x) => !LET(x[0])).map((x) => x[2])).toFixed(2))
  row('tells: least x Quitter', ({ bots: b }) => Math.min(...tells(b).filter((x) => x[3] !== null && !LET(x[0])).map((x) => x[3])).toFixed(2)); row('tells: most x Quitter', ({ bots: b }) => Math.max(...tells(b).filter((x) => x[3] !== null).map((x) => x[3])).toFixed(2))
  row('honest person out x', ({ honest: b }) => ((b.a / b.an) / (b.b / b.bn)).toFixed(2)); row('silent person out x', ({ silent: b }) => ((b.a / b.an) / (b.b / b.bn)).toFixed(2))
  row('owned up, all machines %', ({ bots: b }) => pc(b.owned, b.mons, 1)); row('  silent / fish1 / fish', (b) => [b.silent, b.fish1, b.fish].map((x) => x ? pc(x.owned, x.mons) : '').join('/'))
  row('told Monster owns up, not told', ({ silent: b }) => pc(b.targetOwned, b.target, 1)); row('told Monster owns up, told', ({ fish1: b }) => pc(b.targetOwned, b.target, 1)); row('  told Monsters', ({ fish1: b }) => b.target)
  row('crew win silent/fish1/fish', (b) => [b.silent, b.fish1, b.fish].map((x) => x ? pc(sum(x.crew), x.n) : '').join('/'))
  row('Monster votes for Quitter %', ({ bots: b }) => pc(b.qOut, b.qAll, 1))
  row('  in rounds with a Quitter aboard %', ({ bots: b }) => pc(b.qHit, b.qTab, 1)); row('  by blind luck %', ({ bots: b }) => pc(b.qBlind, b.qTab, 1))
  row('owned up rightly %', ({ bots: b }) => pc(b.ownTrue, b.ownAll)); row('  a Thief named it %', ({ bots: b }) => pc(b.ownNamed, b.ownAll)); row('2nd and later told own up %', ({ fish: b }) => pc(b.laterOwned, b.later, 1))
  row('crew pick: believed %', ({ bots: b }) => pc(b.bel, b.belN, 1)); row('crew pick: right %', ({ bots: b }) => pc(b.belHit, b.belN, 1))
  row('no Monster aboard: crew win %', ({ bots: b }) => pc(b.emptyCrew, b.empty)); row('  such rounds', ({ bots: b }) => b.empty); row('nobody out %', ({ bots: b }) => pc(b.nobody, b.n, 1))
  row('lone Monster wins %', ({ bots: b }) => pc(b.loneWin, b.lone, 1)); row('Monster with company wins %', ({ bots: b }) => pc(b.teamWin, b.team, 1))
  row('Superfan, no Monster: wins %', ({ bots: b }) => pc(b.soloFanWin, b.soloFan)); row('  goes out itself %', ({ bots: b }) => pc(b.soloFanOut, b.soloFan)); row('  such seats', ({ bots: b }) => b.soloFan)
  row('Quitter out %', ({ bots: b }) => pc(b.quitOut, b.quit)); row('vote is not the accusation %', ({ bots: b }) => pc(b.flip, b.minds)); row('ms a round', ({ bots: b }) => (b.ms / b.n).toFixed(0))
}
