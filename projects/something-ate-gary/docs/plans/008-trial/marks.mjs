// Every mark of plan 008 at one table size. node marks.mjs <seats> <rounds> [options as JSON]; {} plays the plan's rules.
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { play, MIXES, OPT, TRIAL, shape, whys } from './table.mjs'
import { CARD, MON, FAN, QUIT, THIEF, TECH, PAIR } from './brain.mjs'
import { Rng } from '../../../sim/gary.mjs'
const [N, G] = [+process.argv[2], +process.argv[3]], o = JSON.parse(process.argv[4] ?? '{}'), part = process.argv[5]
if (o.trial) Object.assign(OPT, TRIAL); delete o.trial; Object.assign(OPT, o)
const hid = (r) => r <= QUIT, bad = (r) => r <= FAN, mixOf = (k) => MIXES[N][k % 6].cards.map((c) => CARD.indexOf(c))
const run = (k, set, how, force) => { const R = new Rng(set * 1e12 + k * 1e9 + N); return play(N, mixOf(k), () => R.u(), how, force) }
if (part) { const [mode, from, to] = part.split(':'), t = {}, inc = (k, x = 1) => { t[k] = (t[k] ?? 0) + x }
  for (let k = +from; k < +to; k++) { const mix = mixOf(k), q = mix.includes(QUIT) ? 'Q' : '-'
    if (mode === 'bots') { const r = run(k, 1, () => 'bot'); inc('n'); inc('crew', r.v.crew); inc('mon', r.v.monster); inc(`m${k % 6}n`); inc(`m${k % 6}c`, r.v.crew); inc(`m${k % 6}m`, r.v.monster)
      const tally = Array(N).fill(0); let c = 0; r.vote.forEach((v, i) => { if (!hid(r.fin[i])) { tally[v]++; c++; if (r.v.any) { inc('votes'); inc('hit', +(r.fin[v] === MON)); for (let j = 0; j < N; j++) if (j !== i) inc('blind', +(r.fin[j] === MON) / (N - 1)) } } }); if (c > 2) { inc('big'); inc('alike', +(Math.max(...tally) >= c - 1)) }
      for (const [i, s] of r.openers) { const d = r.cards[i], key = shape(s); if (key.includes('names')) continue; for (const z of [`o|${q}|${key}`, `o|${q}|*`]) { inc(z + '|n'); inc(z + '|M', +(d === MON)); inc(z + '|Q', +(d === QUIT)) } }
      const open = r.openers.map(([, s]) => s); for (const card of new Set(open.map((s) => s.c))) { const who = r.openers.filter(([, s]) => s.c === card); if (who.length === 2 && mix.filter((x) => x === card).length === 1) { inc('two|n'); inc('two|1', +hid(r.cards[who[0][0]])); inc('two|2', +hid(r.cards[who[1][0]])) } }
      const w = whys(N, mix, r.says), some = w.some((x) => x.size), named = new Set()
      for (const i of r.turnOrder) { const x = r.said[i]; if (x === -2) continue; if (!r.owned.has(i)) { const kind = x === -1 ? 'nobody' : w[x].size ? 'with a reason' : some ? 'bare, though there is a reason elsewhere' : 'bare', keys = [kind, '*']; if (kind.includes('though') && !named.has(x)) keys.push('the first of those against somebody')
          for (const z of keys) { inc(`a|${z}|n`); inc(`a|${z}|B`, +bad(r.fin[i])); if (q === 'Q') { inc(`a|${z}|qn`); inc(`a|${z}|Q`, +(r.fin[i] === QUIT)) } } } named.add(x) } }
    if (mode === 'honest' || mode === 'silent') { const r = run(k, 2, (i) => (i ? 'bot' : mode), (c) => !hid(c[0])); if (!r) continue; inc('an'); inc('a', r.v.out[0]); for (let i = 1; i < N; i++) if (!hid(r.cards[i])) { inc('bn'); inc('b', r.v.out[i]) } }
    if (mode === 'fish' || mode === 'fishT') { const card = mode === 'fish' ? THIEF : TECH, r = run(k, 3, (i) => (i ? 'bot' : mode)); inc('n'); inc('crew', r.v.crew); if (!mix.includes(card) || r.says.some((s, j) => j && s && s.c === card)) continue
      r.told.forEach((x, at) => { if (r.cards[x] !== MON) return; const z = at ? 'next' : 'first'; inc(z + '|n'); inc(z + '|own', +r.owned.has(x)) }) } }
  process.send(t); process.disconnect() }
else { const jobs = []; for (const [mode, n] of [['bots', G], ['honest', G / 2], ['silent', G / 2], ['fish', G / 2], ['fishT', G / 2]]) for (let f = 0; f < n; f += 150) jobs.push(`${mode}:${f}:${Math.min(n, f + 150)}`)
  const box = {}; await Promise.all(Array.from({ length: +(process.env.W ?? 12) }, async () => { while (jobs.length) { const j = jobs.shift(), t = await new Promise((ok, no) => { let got; const p = fork(fileURLToPath(import.meta.url), [N, G, JSON.stringify(o.trial === undefined && process.argv[4] ? JSON.parse(process.argv[4]) : {}), j]); p.on('message', (m) => { got = m }); p.on('close', () => (got ? ok(got) : no(new Error(j)))) }); const b = (box[j.split(':')[0]] ??= {}); for (const [k, v] of Object.entries(t)) b[k] = (b[k] ?? 0) + v } }))
  const b = box.bots, pc = (x, n) => (n ? (100 * x / n).toFixed(0) : '-'), rate = (z) => ((z.a / z.an) / (z.b / z.bn)).toFixed(2), miss = []
  const off = (x, n, all, m) => { const p = x / n, base = all / m, se = Math.sqrt(p * (1 - p) / n) / base, v = p / base; return [v, v - 3 * se > 1.5 || v + 3 * se < 0.5] }
  for (const k of Object.keys(b)) { const m = k.match(/^o\|(.)\|([^*]+)\|n$/); if (!m || b[k] < 100) continue; for (const w of ['M', ...(m[1] === 'Q' ? ['Q'] : [])]) { const [v, bad] = off(b[`o|${m[1]}|${m[2]}|${w}`], b[k], b[`o|${m[1]}|*|${w}`], b[`o|${m[1]}|*|n`]); if (bad) miss.push(`${m[1]} ${m[2]} ${w} x${v.toFixed(2)}`) } }
  const acc = ['with a reason', 'bare', 'bare, though there is a reason elsewhere', 'the first of those against somebody', 'nobody'].map((z) => `${z} ${pc(b[`a|${z}|B`], b[`a|${z}|n`])}/${pc(b[`a|${z}|Q`], b[`a|${z}|qn`])} (${b[`a|${z}|n`] ?? 0})`).join('; ')
  console.log(`${N} seats | crew ${pc(b.crew, b.n)} monster ${pc(b.mon, b.n)} | by mix ${[0, 1, 2, 3, 4, 5].map((m) => pc(b[`m${m}c`], b[`m${m}n`]) + '/' + pc(b[`m${m}m`], b[`m${m}n`])).join(' ')} | votes x${(b.hit / b.blind).toFixed(2)} | alike ${pc(b.alike, b.big)} | honest x${rate(box.honest)} silent x${rate(box.silent)}
  two claim one card: first bad ${pc(b['two|1'], b['two|n'])} second ${pc(b['two|2'], b['two|n'])} (${b['two|n']}) | one false story, where it can be told: Thief ${pc(box.fish['first|own'], box.fish['first|n'])} (${box.fish['first|n'] ?? 0}) Tech ${pc(box.fishT['first|own'], box.fishT['first|n'])} (${box.fishT['first|n'] ?? 0}), next ${pc(box.fish['next|own'], box.fish['next|n'])} ${pc(box.fishT['next|own'], box.fishT['next|n'])}
  accuser holds a Monster-side card / the Quitter, base ${pc(b['a|*|B'], b['a|*|n'])}/${pc(b['a|*|Q'], b['a|*|qn'])}: ${acc}
  openings outside 0.5 to 1.5: ${miss.join(', ') || 'none'}`) }
