// The practice games themselves.
//   node sim/run.mjs search 5          looks for fair mixes with the newest cards for 5 players, into sim/results/5-new.json
//   node sim/run.mjs show 5 SEED COUNT card card ...   prints games in words, to see how silly the bots are
import { writeFileSync } from 'node:fs'
import { CARD, Game, LEAVER, lies, measure, mk, NEWEST, newMixes, noMonsterAtEnd, PAIR, passes, PSYCHIC, Rng, stepOf, THIEF, train } from './gary.mjs'
import { pool } from './pool.mjs'
import { CANDIDATES } from './copycat.mjs'

const [what, players, ...rest] = process.argv.slice(2)
const n = Number(players)

/** Best first: rarest missing Monster (in steps of 10 points), then fewest Regular Crew. Six ways to combine the newest take turns. */
async function search() {
  const started = Date.now(), rng = new Rng(n)
  const crew = (cards) => cards.filter((c) => c === 'crew').length
  const all = newMixes(n).map((cards, index) => ({ n, cards, index, luck: rng.u(), step: stepOf(noMonsterAtEnd(n, cards)), who: NEWEST.filter((c) => cards.includes(c)) }))
  const groups = Object.values(Object.groupBy(all, (m) => m.who.join())).map((g) => g.sort((a, b) =>
    a.step - b.step || crew(a.cards) - crew(b.cards) || a.luck - b.luck))
  const rows = []
  const passed = () => rows.filter((r) => r.trained && passes(r.trained, r.sloppy))
  for (;;) {
    const short = NEWEST.filter((c) => passed().filter((r) => r.cards.includes(c)).length < 3)
    if (!short.length && passed().length >= 8) break
    const batch = groups.filter((g) => !short.length || g[0]?.who.some((c) => short.includes(c))).flatMap((g) => g.splice(0, 4))
    if (!batch.length) break
    const near = []
    await pool(batch.map((m) => ({ ...m, do: 'quick' })), (m, r) => { rows.push({ players: n, index: m.index, cards: m.cards, ...r }); if (passes(r.quick, r.quickSloppy, 0.03)) near.push(m) })
    await pool(near.map((m) => ({ ...m, do: 'long', games: n >= 8 ? 20_000 : 50_000 })), (m, r) => Object.assign(rows.find((x) => x.index === m.index), r))
    const have = NEWEST.map((c) => `${c} ${passed().filter((r) => r.cards.includes(c)).length}`).join(', ')
    console.log(`${n} players: ${rows.length} of ${all.length} looked at, ${passed().length} pass (${have}), ${Math.round((Date.now() - started) / 1000)}s`)
  }
  rows.sort((a, b) => a.index - b.index) // so the file is the same whichever worker was quickest
  writeFileSync(new URL(`results/${n}-new.json`, import.meta.url), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`)
}

function show() {
  const [seed, count, ...cards] = rest
  const D = mk(n, cards), P = train(D, 60, 300, 1), g = new Rng(Number(seed)), s = measure(D, P, 5000, 7)
  console.log(`crew ${(s.crew / s.n).toFixed(2)}, monster side ${(s.monster / s.n).toFixed(2)}, only the Quitter ${(s.quitOnly / s.n).toFixed(2)}`)
  if (D.cnt[LEAVER]) console.log('the Quitter says:', lies(P, 4))
  for (let k = 0; k < Number(count); k++) {
    const G = new Game(D, P, g), r = G.play(), pub = G.post(-1, r.orig, r.W, r.truth)
    console.log(`--- vats ${r.vat.map((c) => CARD[c]).join(' ')} | ${r.v.crew ? 'CREW WIN' : r.v.monster ? 'MONSTER SIDE WINS' : r.v.quit ? 'ONLY THE QUITTER WINS' : 'NOBODY WINS'}${r.v.quit && (r.v.crew || r.v.monster) ? ', and the Quitter' : ''}`)
    for (const i of G.order.slice(0, n)) {
      const c = G.cl[i], card = (x) => CARD[x]
      const more = c.c === PSYCHIC ? (c.b < 0 ? `, seat ${c.a} is ${card(c.x)}` : `, vats hold ${card(c.x)} and ${card(c.y)}`) : c.c === THIEF ? `, took ${card(c.x)} from seat ${c.a}` : c.c === PAIR ? (c.a < 0 ? ', the other one is in a vat' : `, with seat ${c.a}`) : ''
      console.log(`  seat ${i} ${card(r.orig[i]).padEnd(9)}-> ${card(r.fin[i]).padEnd(9)} looks like a Monster ${pub.hit[i].toFixed(2)}, the Quitter ${pub.quit[i].toFixed(2)}  votes ${r.vote[i]} ${r.v.out[i] ? 'OUT' : '   '}  "I'm the ${card(c.c)}${more}"${G.conf[i] ? ' ...then owns up' : ''}`)
    }
  }
}

/** Every candidate with the Copycat gets the long look, biggest tables first. Written after each one, so a stop loses little. */
async function copycat() {
  const rows = []
  await pool(CANDIDATES.map(([n, cards], index) => ({ do: 'long', n, cards, index, games: n >= 8 ? 20_000 : 50_000 })).reverse(), (m, r) => {
    rows.push({ players: m.n, index: m.index, cards: m.cards, ...r }); rows.sort((a, b) => a.index - b.index)
    writeFileSync(new URL('results/copycat.json', import.meta.url), `[\n${rows.map((x) => JSON.stringify(x)).join(',\n')}\n]\n`)
  })
}

if (what === 'copycat') await copycat()
else if (what === 'search' && n >= 3 && n <= 10) await search()
else if (what === 'show') show()
else { console.error('node sim/run.mjs search N | show N SEED COUNT card card ...'); process.exit(1) }
