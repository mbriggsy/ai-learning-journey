// Is the practice program right? Run this before believing a percentage.
//   node sim/check.mjs rules     20,000 of its games again through the real engine
//   node sim/check.mjs beliefs   when the bots say 30%, does it happen 30% of the time?
//   node sim/check.mjs bots      does a Quitter in the results really get out more often than the crew?
//   node sim/check.mjs old       the mixes of the first eight cards still give the numbers in sim/results/ (3 minutes)
import { existsSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { bad, CARD, Game, judge as simJudge, LEAVER, mk, newMixes, oldMixes, passes, Rng, uniform } from './gary.mjs'
import { pool } from './pool.mjs'
import { CANDIDATES, deck } from './copycat.mjs'

const parts = { rules, beliefs, old, bots }
const chosen = process.argv[2]
if (!parts[chosen]) { console.error(`node sim/check.mjs ${Object.keys(parts).join(' | ')}`); process.exit(1) }
await parts[chosen]()

async function rules() {
  // engine.ts imports './roles' without an ending, the way the bundler likes it. Plain node needs the ending.
  registerHooks({ resolve: (spec, ctx, next) => next(spec.startsWith('.') && !/\.\w+$/.test(spec) ? `${spec}.ts` : spec, ctx) })
  const { ROLES } = await import('../src/game/roles.ts')
  const { choiceNeeded, counted, judge, resolveNight } = await import('../src/game/engine.ts')
  if (CARD.join() !== ROLES.join()) throw new Error('the cards are not in the order of ROLES')
  const mixes = []
  for (let n = 3; n <= 10; n++) for (const list of [oldMixes(n), newMixes(n)]) for (let i = 0; i < 40; i++) mixes.push(mk(n, list[(i * 7) % list.length]))
  for (const [n, cards] of CANDIDATES) for (let i = 0; i < 16; i++) mixes.push(deck(n, cards))
  const g = new Rng(2026), names = (ids) => Array.from(ids, (r) => CARD[r]), seen = {}
  let looks = 0
  const GAMES = 20480
  for (let k = 0; k < GAMES; k++) {
    const D = mixes[k % mixes.length], n = D.N
    const r = new (D.Game ?? Game)(D, uniform(D), g, { noise: k % 3 ? 0.15 : 0 }).play()
    // In every other game the votes are scrambled, some left out and some for oneself, so that every ending comes up.
    if (Math.floor(k / mixes.length) % 2) { r.vote = r.vote.map(() => (g.i(5) ? g.i(n) : -1)); r.v = simJudge(n, r.fin, r.vote) }
    // `acting` has the copied card in the Copycat's place, `printed` the card itself.
    const acting = { seats: names(r.orig.slice(0, n)), vats: names(r.vat) }
    const printed = r.printed ? { seats: names(r.printed.slice(0, n)), vats: names(r.printed.slice(n)) } : acting
    const copied = r.cat >= 0 ? CARD[r.copied] : null, as = (card) => (card === 'copycat' ? copied ?? 'crew' : card)
    const same = (what, theirs, ours) => { if (JSON.stringify(theirs) !== JSON.stringify(ours)) throw new Error(`game ${k}: ${what} differs. practice ${JSON.stringify(theirs)}, engine ${JSON.stringify(ours)}\n${JSON.stringify({ printed, acting, truth: r.truth, votes: r.vote })}`) }
    const night = resolveNight(printed, r.truth.map((t, i) => {
      switch (choiceNeeded(acting, i)) {
        case 'none': return { kind: 'none' }
        case 'psychic': return t.b < 0 ? { kind: 'player', seat: t.a } : { kind: 'vats', vats: [t.a, t.b] }
        case 'steal': return { kind: 'player', seat: t.a }
        case 'swap-two': return { kind: 'pair', seats: [t.a, t.b] }
        default: return { kind: 'vat', vat: t.a }
      }
    }), r.cat >= 0 ? r.from : undefined)
    const final = counted(night.final, copied)
    same('final cards', names(r.fin.slice(0, n)), final.seats)
    same('final vats', names(r.vatEnd), final.vats)
    if (r.printed) seen[`copied ${copied ?? 'nobody'}`] = (seen[`copied ${copied ?? 'nobody'}`] ?? 0) + 1
    for (const e of night.events) {
      if (e.type === 'copycat-looks') { same('what the Copycat copied', copied, e.saw); continue }
      if (e.type === 'monster-looks' && r.cat >= 0 && copied === 'chief' && r.truth[r.cat].a === e.vat) { seen.skipped = (seen.skipped ?? 0) + 1; continue }
      if (e.type === 'pair-meets') for (const s of e.seats) { looks++; same(`who seat ${s} met`, r.truth[s].a < 0 ? [] : [r.truth[s].a], e.seats.filter((x) => x !== s).slice(0, 1)) } // a third Clone: the bots name one
      const saw = 'saw' in e ? e.saw : e.type === 'thief-steals' ? e.got : null
      if (saw === null) continue
      looks++
      same(`what seat ${e.seat} saw`, Array.isArray(saw) ? names([r.truth[e.seat].x, r.truth[e.seat].y]) : CARD[r.truth[e.seat].x], Array.isArray(saw) ? saw.map(as) : as(saw))
    }
    const v = judge(final, r.vote.map((x) => (x < 0 ? null : x)))
    const seats = [...r.vote.keys()]
    same('who went out', seats.filter((i) => r.v.out[i]), v.out)
    same('how many were taken along', r.v.taken, v.taken.length)
    same('who won', seats.filter((i) => (r.fin[i] === LEAVER ? r.v.quit && r.v.out[i] : bad(r.fin[i]) ? r.v.monster : r.v.crew)), v.winners)
    same('winner', r.v.crew ? 'crew' : r.v.monster ? (r.v.any ? 'monster' : 'superfan') : r.v.quit ? 'leaver' : 'nobody', v.winner)
    const ending = `${v.why}, ${v.winner} wins${v.winner !== 'leaver' && r.v.quit ? ' beside the Quitter' : ''}`
    seen[ending] = (seen[ending] ?? 0) + 1
    if (v.taken.length) seen['somebody taken along'] = (seen['somebody taken along'] ?? 0) + 1
  }
  console.log(`${GAMES} games agree with the real engine: cards, looks (${looks}), who went out and was taken along, every winning seat.`)
  console.log(seen)
  for (const card of [...CARD.filter((c) => c !== 'copycat'), 'nobody']) if (!seen[`copied ${card}`]) throw new Error(`the Copycat never copied ${card}`)
  if (Object.keys(seen).length < 10) throw new Error('an ending never came up')
}

async function beliefs() {
  const T = [[3, 'monster monster monster superfan thief psychic'], [5, 'monster monster superfan psychic thief tech chief crew'], [5, 'monster monster leaver pair pair thief psychic guard'],
    [4, 'monster superfan leaver dragger thief tech guard'], [6, 'monster monster superfan pair pair thief tech dragger crew'], [5, 'monster monster leaver dragger thief chief psychic crew'],
    [4, 'monster monster copycat thief chief crew crew'], [5, 'monster monster copycat tech chief guard crew crew']]
  const jobs = T.flatMap(([n, l]) => [0, 1].map((learned) => ({ do: 'beliefs', n, cards: l.split(' '), learned })))
  let failed = 0
  await pool(jobs, (job, r) => {
    const ok = r.missed === 0 && r.worst < 0.03
    if (!ok) failed++
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${job.n} players, ${job.learned ? 'learned' : 'random'} lies, ${[...new Set(job.cards)].join(' ')}: truth ruled out ${r.missed} times, worst gap ${r.worst.toFixed(3)} (${r.at})`)
  })
  if (failed) process.exit(1)
}

async function old() {
  const { MIXES } = await import('../src/game/mixes.ts')
  const jobs = []
  for (let n = 3; n <= 10; n++) {
    const rows = JSON.parse(readFileSync(new URL(`results/${n}.json`, import.meta.url), 'utf8'))
    const all = oldMixes(n).map((c) => c.map((r) => CARD[r]).join())
    for (const { cards } of MIXES[n]) {
      const place = rows.findIndex((r) => r.cards.join() === [...cards].join())
      if (place >= 0) jobs.push({ do: 'old', n, cards, index: all.indexOf(cards.join()), place, was: rows[place] })
    }
  }
  let worst = 0, exact = 0
  await pool(jobs, (job, r) => {
    const gap = Math.max(Math.abs(r.trained.crew - job.was.trained.crew), Math.abs(r.sloppy.crew - job.was.sloppy.crew))
    worst = Math.max(worst, gap); exact += gap < 0.0001
  })
  console.log(`${jobs.length} mixes of the first eight cards: ${exact} the same to the digit, worst gap ${(worst * 100).toFixed(1)} points`)
  if (worst > 0.02 || jobs.length < 20) process.exit(1)
}

/** What the bots do, not only the score. A Quitter who learned to stay aboard would pass every other check. */
async function bots() {
  for (let n = 3; n <= 10; n++) {
    const file = new URL(`results/${n}-new.json`, import.meta.url)
    if (!existsSync(file)) { console.log(`     ${n} players: not looked at yet`); continue }
    const rows = JSON.parse(readFileSync(file, 'utf8')).filter((r) => r.trained?.quitterWins !== undefined && passes(r.trained, r.sloppy))
    const mean = (f) => rows.reduce((t, r) => t + r.trained[f], 0) / rows.length
    const ok = rows.length > 0 && mean('dealtQuitterWins') > mean('crewOut')
    if (!ok) process.exitCode = 1
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} players, ${rows.length} mixes: a Quitter who still holds the card goes out ${mean('dealtQuitterWins').toFixed(2)}, somebody with a crew card ${mean('crewOut').toFixed(2)}`)
  }
}
