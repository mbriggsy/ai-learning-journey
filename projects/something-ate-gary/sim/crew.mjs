// Do the machines play well, and do they give themselves away? Whole rounds through the real game, and every mark of plan
// 008's Verification Contract. About ten minutes for all sizes at full length, less than one for a quick look.
//   node sim/crew.mjs            every size, 3,600 rounds
//   node sim/crew.mjs 5 600      one size, 600 rounds
//   node sim/crew.mjs "" 1500 copycat   only the card lists with that card
import { fork } from 'node:child_process'
import { registerHooks } from 'node:module'
import { availableParallelism, constants, setPriority } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Rng } from './gary.mjs'

registerHooks({ resolve: (spec, ctx, next) => next(spec.startsWith('.') && !/\.\w+$/.test(spec) ? `${spec}.ts` : spec, ctx) })
const { MIXES } = await import('../src/game/mixes.ts')
const { SIDE } = await import('../src/game/roles.ts')
const { acting, counted } = await import('../src/game/engine.ts')
const { newRoom, nextDeadline, step } = await import('../src/game/round.ts')
const { lastCard, reasonAgainst, stories, talkIn } = await import('../src/game/claims.ts')
const { movesDue, nextMove } = await import('../src/server/bots.ts')
const { learned, publicView } = await import('../src/server/views.ts')
const { MACHINES } = await import('../src/bots/crew.ts')
const { canPlay } = await import('../src/bots/deck.ts')

// Every dealt or final card below is what it counts as, so the Copycat's own name only comes up in what somebody says.
const crew = (r) => r === 'copycat' || SIDE[r] === 'crew'
// The game goes on when a machine fails to think, with a plain move. Here that is a fault, or the marks would be about those moves.
const log = console.error
console.error = (...words) => { log(...words); throw new Error('a machine could not think') }
/** One round. `person`: nobody (machines only), or how the one person at the table behaves. They vote at random. */
function play(N, mix, seed, person) {
  const dice = new Rng(seed), rng = () => dice.u()
  const out = (now) => ({ now, rng, mixes: { [N]: [{ cards: mix, crew: 0.5 }] }, canPlay: () => true })
  let now = 1_000_000, room = newRoom('BCDF', now)
  const go = (event) => { room = step(room, event, out(now)).room }
  go({ type: 'join', id: 'p0', token: 't', name: 'Vic' })
  go({ type: 'fill', by: 'p0', phaseNo: room.phaseNo, to: N, seats: Array.from({ length: N }, (_, i) => ({ id: `m${i}`, token: `machine ${i}` })) })
  go({ type: 'start', by: 'p0', phaseNo: room.phaseNo })
  // A table of machines only never happens in the game, so a person has to start it here and then becomes one.
  if (!person) { const key = MACHINES.find((m) => !room.players.some((p) => p.bot === m.key))?.key ?? 'extra'; room.players[0].bot = key; room.round.seats[0].bot = key }
  const r = () => room.round, copied = () => r().first?.copied ?? null, dealt = () => acting(r().dealt, copied()?.seat).seats
  const early = seed % 2 === 0
  let said = false, victim = null
  const talkOf = () => talkIn(publicView(room))
  const speakUp = () => {
    if (said || !person || person === 'silent' || room.phase !== 'talk') return
    const { claims } = room.round, opened = r().seats.every((s, i) => i === 0 || claims.some((c) => c.by === i))
    if (!(early && person !== 'fish' ? claims.some((c) => c.says.some((s) => s.is === 'ask')) : opened)) return
    said = true
    // What their phone told them. The night of a Monster or a Superfan can't be claimed, so those only name the card.
    const facts = crew(dealt()[0]) ? learned(r().night.events, 0) : []
    const says = [{ is: 'dealt', role: r().dealt.seats[0] }]
    if (r().dealt.seats[0] === 'copycat') says.push({ is: 'copied', seat: copied().seat, role: copied().card })
    if (person === 'honest' && facts[0]) says.push({ is: 'night', fact: facts[0] })
    if (person === 'fish') {
      victim = dealt().findIndex((c, i) => i > 0 && c === 'monster')
      if (victim < 0 || !mix.includes('thief') || r().seats.some((_, i) => lastCard(claims, i) === 'thief')) { victim = null; return }
      const claimed = lastCard(claims, victim)
      says.splice(0, 2, { is: 'dealt', role: 'thief' }, { is: 'night', fact: { type: 'thief-steals', target: victim, got: claimed && claimed !== 'thief' && crew(claimed) ? claimed : mix.find((c) => crew(c) && c !== 'thief') } })
    }
    now += 1_500
    const heard = room.round.claims.length
    go({ type: 'say', by: 'p0', phaseNo: room.phaseNo, says })
    if (room.round.claims.length === heard) throw new Error(`refused: ${JSON.stringify(says)}`)
  }
  const lines = []
  while (room.phase !== 'result') {
    if (person && ['deal', 'night', 'vote'].includes(room.phase) && !r().done[0]) {
      if (room.phase === 'deal') go({ type: 'ready', by: 'p0', phaseNo: room.phaseNo })
      else if (room.phase === 'vote') go({ type: 'vote', by: 'p0', phaseNo: room.phaseNo, seat: 1 + Math.floor(rng() * (N - 1)) })
    }
    speakUp()
    const due = Math.min(nextMove(room) ?? Infinity, nextDeadline(room) ?? Infinity)
    now = Math.max(now, due)
    const before = room.phase === 'talk' ? room.round.claims.length : -1, talk = before >= 0 ? talkOf() : null
    go({ type: 'tick', moves: movesDue(room, now, rng) })
    if (before >= 0 && room.round.claims.length > before) lines.push({ claim: room.round.claims.at(-1), talk })
  }
  return { room, lines, victim, dealt: dealt(), final: counted(r().night.final, copied()?.card).seats, votes: r().votes, verdict: r().verdict }
}

/** What kind of story an opening is. Null for one that names the other Clone: that one clears its teller, and we know it. */
function kindOf(says, talk) {
  const role = says.find((s) => s.is === 'dealt')?.role, f = says.find((s) => s.is === 'night')?.fact, copy = says.find((s) => s.is === 'copied')
  if (!role) return 'no story'
  // Whoever copied a Clone is known to that Clone.
  if (copy) return copy.role === 'pair' ? null : `copycat, of somebody ${lastCard(talk.claims, copy.seat) ? 'who had spoken' : 'silent'}`
  if (f?.type === 'pair-meets') return f.others.length ? null : 'pair alone'
  if (f?.type === 'psychic-vats') return 'psychic two vats'
  if (f?.type === 'psychic-player') return `psychic saw ${crew(f.saw) ? 'crew' : f.saw}`
  if (f?.type === 'guard-checks') return `guard ${f.saw === 'guard' ? 'still' : 'changed'}`
  return role
}

const mixesOf = (N, card) => MIXES[N].filter((m) => canPlay(m.cards) && (!card || m.cards.includes(card)))
const MODES = { bots: null, honest: 'honest', silent: 'silent', fish: 'fish' }
function shard(N, mode, from, to, card) {
  const t = {}, add = (k, x = 1) => { t[k] = (t[k] ?? 0) + Number(x) }
  const mixes = mixesOf(N, card)
  for (let k = from; k < to; k++) {
    const m = k % mixes.length, mix = mixes[m].cards
    const r = play(N, mix, Object.keys(MODES).indexOf(mode) * 1e13 + k * 1e9 + N, MODES[mode])
    const q = mix.includes('leaver') ? 'Q' : '-', out = r.verdict.out
    const crewWon = r.verdict.winner === 'crew', monstersWon = ['monster', 'superfan'].includes(r.verdict.winner)
    add('n'); add('crew', crewWon)
    if (mode === 'honest' || mode === 'silent') {
      // Like with like: a crew person beside crew machines.
      if (!crew(r.dealt[0])) continue
      add('an'); add('a', out.includes(0))
      r.dealt.forEach((c, i) => { if (i && crew(c)) { add('bn'); add('b', out.includes(i)) } })
      continue
    }
    if (mode === 'fish') { if (r.victim !== null) { add('fn'); add('f', r.lines.some((l) => l.claim.by === r.victim && l.claim.says.some((s) => s.is === 'taken'))) } continue }
    add('mon', monstersWon); add(`m${m}n`); add(`m${m}c`, crewWon); add(`m${m}m`, monstersWon)
    const seen = new Set(), openers = []
    for (const { claim, talk } of r.lines) {
      const { by, says } = claim, card = r.dealt[by], now = r.final[by]
      if (!seen.has(by)) {
        seen.add(by)
        const kind = kindOf(says, talk), copy = says.find((s) => s.is === 'copied')
        openers.push([by, says.find((s) => s.is === 'dealt')?.role, kind === 'pair alone'])
        // A copy of somebody silent: with a card another player has claimed already, or a free one.
        if (copy && !lastCard(talk.claims, copy.seat)) {
          const taken = talk.names.filter((_, i) => lastCard(talk.claims, i) === copy.role).length >= mix.filter((c) => c === copy.role).length
          for (const z of ['silent|*', ...(taken ? ['silent|taken'] : [])]) { add(`${z}|n`); add(`${z}|B`, !crew(card)) }
        }
        const swap = says.find((s) => s.fact?.type === 'tech-swaps')?.fact.targets
        if (swap) { add('swap|n'); const z = swap[0] > swap[1] ? 'swap|down' : 'swap|up'; add(`${z}n`); add(z, !crew(card)) }
        if (kind) for (const z of [`o|${m}|${kind}`, `o|${m}|*`, ...(copy ? [`o|${m}|copied ${copy.role}`] : [])]) { add(`${z}|n`); add(`${z}|M`, card === 'monster'); add(`${z}|F`, card === 'superfan'); add(`${z}|Q`, card === 'leaver') }
        continue
      }
      if (says.some((s) => s.is === 'taken')) { add('own'); add('ownTrue', now !== 'monster'); continue }
      const sus = says.find((s) => s.is === 'suspect')
      if (!sus && !says.some((s) => s.is === 'nobody')) continue
      const loot = sus && stories(talk.claims, by).at(-1)?.facts.find((f) => f.type === 'thief-steals')
      if (loot) for (const z of ['thief|*', ...(loot.target === sus.seat ? ['thief|robbed'] : [])]) { add(`${z}|n`); add(`${z}|B`, !crew(now)) }
      // The Copycat and the one it says it copied agree, and nobody says that card has moved. Then whom does it accuse?
      const told = talk.names.map((_, i) => stories(talk.claims, i).at(-1)), copy = told[by]?.copied
      const moved = copy && told.some((s, i) => s?.facts.some((f) => (f.type === 'thief-steals' ? [i, f.target] : f.type === 'tech-swaps' ? f.targets : f.type === 'chief-swaps' ? [i] : []).includes(copy.seat)))
      if (sus && copy && told[copy.seat]?.role === copy.role && !moved) for (const z of ['vouch|*', ...(copy.seat === sus.seat ? ['vouch|named'] : [])]) { add(`${z}|n`); add(`${z}|B`, !crew(now)) }
      const some = talk.names.some((_, i) => i !== by && reasonAgainst(talk, i))
      const how = !sus ? 'nobody' : sus.why && sus.why.type !== 'unbacked' ? 'reason' : some ? 'bare though' : 'bare'
      for (const z of [how, '*']) { add(`a|${z}|n`); add(`a|${z}|B`, SIDE[now] === 'monster'); if (q === 'Q') { add(`a|${z}|qn`); add(`a|${z}|Q`, now === 'leaver') } }
    }
    // Two who each say the other Clone is in a vat: only one of them can be honest, like two on one card.
    const lone = openers.filter(([, c, alone]) => c === 'pair' && alone)
    if (lone.length === 2) for (const z of ['two', 'lone']) { add(`${z}|n`); add(`${z}|1`, !crew(r.dealt[lone[0][0]])); add(`${z}|2`, !crew(r.dealt[lone[1][0]])) }
    for (const card of new Set(openers.map(([, c]) => c))) {
      const who = openers.filter(([, c]) => c === card)
      if (card && who.length === 2 && mix.filter((c) => c === card).length === 1) { add('two|n'); add('two|1', !crew(r.dealt[who[0][0]])); add('two|2', !crew(r.dealt[who[1][0]])) }
    }
    const tally = Array(N).fill(0)
    let voters = 0
    r.votes.forEach((v, i) => { if (v === null || !crew(r.final[i])) return; tally[v]++; voters++; if (r.final.includes('monster')) { add('votes'); add('hit', r.final[v] === 'monster'); add('blind', r.final.filter((c, j) => j !== i && c === 'monster').length / (N - 1)) } })
    if (voters > 2) { add('big'); add('alike', Math.max(...tally) >= voters - 1) }
  }
  return t
}

if (process.argv[2] === 'shard') {
  const [, , , N, mode, from, to, card] = process.argv
  process.send(shard(+N, mode, +from, +to, card), () => process.disconnect())
} else {
  const sizes = process.argv[2] ? [+process.argv[2]] : [3, 4, 5, 6, 7, 8, 9, 10].filter((N) => mixesOf(N, process.argv[4]).length), G = +(process.argv[3] ?? 3600), card = process.argv[4] ?? ''
  const jobs = [], size = Math.max(25, Math.min(300, Math.ceil(G / 24)))
  for (const N of [...sizes].reverse()) for (const [mode, n] of [['bots', G], ['honest', G / 2], ['silent', G / 2], ['fish', G / 6]]) for (let f = 0; f < n; f += size) jobs.push([N, mode, f, Math.min(n, f + size)])
  const box = {}
  // Somebody may be using this laptop. The helpers started below take it over.
  setPriority(constants.priority.PRIORITY_LOW)
  await Promise.all(Array.from({ length: Math.max(2, Math.min(12, availableParallelism() - 2)) }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const t = await new Promise((ok, no) => { let got; const p = fork(fileURLToPath(import.meta.url), ['shard', ...job.map(String), card]); p.on('message', (m) => { got = m }); p.on('close', () => (got ? ok(got) : no(new Error(`shard ${job} died`)))) })
      const b = ((box[job[0]] ??= {})[job[1]] ??= {})
      for (const [k, v] of Object.entries(t)) b[k] = (b[k] ?? 0) + v
    }
  }))
  const pc = (x, n) => (n ? `${(100 * (x ?? 0) / n).toFixed(0)}%` : '-')
  const misses = [], rare = {}
  /** Outside half to one and a half times the usual share, by more than three standard errors. */
  const off = (x = 0, n, all = 0, total) => { const base = all / total, v = x / n / base, se = Math.sqrt(base * (1 - base) / n) / base; return base && n >= 100 && (v - 3 * se > 1.5 || v + 3 * se < 0.5) ? v.toFixed(2) : null }
  for (const N of sizes) {
    const { bots: b, honest, silent, fish } = box[N], miss = (what) => misses.push(`${N} seats: ${what}`)
    const rate = (z) => (z.a / z.an) / (z.b / z.bn), se = (z) => rate(z) * Math.sqrt(1 / Math.max(1, z.a) + 1 / Math.max(1, z.b))
    const mixes = mixesOf(N, card).map((_, m) => [b[`m${m}c`] / b[`m${m}n`], b[`m${m}m`] / b[`m${m}n`]]).filter(([c]) => !Number.isNaN(c))
    console.log(`${N} seats | crew win ${pc(b.crew, b.n)}, Monster side ${pc(b.mon, b.n)} | by mix ${mixes.map(([c, m]) => `${(100 * c).toFixed(0)}/${(100 * m).toFixed(0)}`).join(' ')} | with a silent person ${pc(silent.crew, silent.n)}, an honest one ${pc(honest.crew, honest.n)}
    votes x${(b.hit / b.blind).toFixed(2)}, alike ${pc(b.alike, b.big)} | goes out against a machine: honest x${rate(honest).toFixed(2)}, silent x${rate(silent).toFixed(2)} | two on one card, bad: first ${pc(b['two|1'], b['two|n'])}, second ${pc(b['two|2'], b['two|n'])} (${b['two|n'] ?? 0})
    owned up ${((b.own ?? 0) / b.n).toFixed(2)} a round, rightly ${pc(b.ownTrue, b.own)}; to one false story ${pc(fish.f, fish.fn)} (${fish.fn ?? 0}) | accusers, bad side / Quitter: ${['*', 'reason', 'bare', 'bare though', 'nobody'].map((z) => `${z} ${pc(b[`a|${z}|B`], b[`a|${z}|n`])}/${pc(b[`a|${z}|Q`], b[`a|${z}|qn`])} (${b[`a|${z}|n`] ?? 0})`).join(', ')}`)
    if (b.crew / b.n < 0.42 || b.crew / b.n > 0.64) miss(`CREW WIN ${pc(b.crew, b.n)}, wanted 42% to 64%`)
    mixes.forEach(([c, m], i) => { if (c < 0.3 || m < 0.18) miss(`MIX ${i} crew ${(100 * c).toFixed(0)}%, Monster side ${(100 * m).toFixed(0)}%`) })
    // Each kind against the same card lists, and not against those without that card: some have no Superfan or no Quitter.
    for (const kind of new Set(Object.keys(b).flatMap((key) => key.match(/^o\|\d+\|([^|]+)\|n$/)?.[1] ?? []))) {
      const isRare = /saw (superfan|leaver)|^copied /.test(kind)
      for (const w of kind === '*' ? [] : ['M', 'F', 'Q']) {
        let n = 0, got = 0, want = 0, spread = 0
        mixesOf(N, card).forEach((_, m) => {
          const said = b[`o|${m}|${kind}|n`] ?? 0, p = said && (b[`o|${m}|*|${w}`] ?? 0) / b[`o|${m}|*|n`]
          n += said; got += b[`o|${m}|${kind}|${w}`] ?? 0; want += said * p; spread += said * p * (1 - p)
        })
        if (isRare) { const z = (rare[kind] ??= { n: 0, bad: 0, want: 0 }); if (w === 'M') z.n += n; z.bad += got; z.want += want; continue }
        const v = got / want, se = Math.sqrt(spread) / want
        if (want && n >= 100 && (v - 3 * se > 1.5 || v + 3 * se < 0.5)) miss(`opening "${kind}" comes from ${{ M: 'a Monster', F: 'the Superfan', Q: 'the Quitter' }[w]} x${v.toFixed(2)}`)
      }
    }
    if (b['two|n'] >= 100) for (const i of [1, 2]) { const p = b[`two|${i}`] / b['two|n'], e = 3 * Math.sqrt(p * (1 - p) / b['two|n']); if (p + e < 0.4 || p - e > 0.65) miss(`of two on one card, number ${i} is bad ${pc(p, 1)}`) }
    { const v = off(b['thief|robbed|B'], b['thief|robbed|n'] ?? 0, b['thief|*|B'], b['thief|*|n'] ?? 1); if (v) miss(`a Brain Thief who accuses the one they robbed holds a bad card x${v}`) }
    for (const z of ['up', 'down']) { const v = off(b[`swap|${z}`], b[`swap|${z}n`], (b['swap|up'] ?? 0) + (b['swap|down'] ?? 0), b['swap|n'] ?? 1); if (v) miss(`a Swap Tech who names the two ${z === 'up' ? 'in' : 'against'} the order of the table comes from a liar x${v}`) }
    for (const z of ['reason', 'bare though']) for (const [w, n] of [['B', 'n'], ['Q', 'qn']]) { const v = off(b[`a|${z}|${w}`], b[`a|${z}|${n}`] ?? 0, b[`a|*|${w}`], b[`a|*|${n}`] ?? 1); if (v) miss(`accusing with "${z}" comes from ${w === 'B' ? 'the Monster side' : 'the Quitter'} x${v}`) }
    for (const [who, z] of [['honest', honest], ['silent', silent]]) if (rate(z) - 3 * se(z) > (N === 3 ? 1.5 : 1.3)) miss(`a person who is ${who} goes out x${rate(z).toFixed(2)}`)
  }
  // Too rare for one size: two Clones who each say the other one is in a vat.
  const lone = [1, 2, 'n'].map((z) => sizes.reduce((sum, N) => sum + (box[N].bots[`lone|${z}`] ?? 0), 0))
  console.log(`all sizes, two lone Clones: ${lone[2]} times, bad: first ${pc(lone[0], lone[2])}, second ${pc(lone[1], lone[2])}`)
  if (lone[2] >= 100) for (const i of [0, 1]) { const p = lone[i] / lone[2], e = 3 * Math.sqrt(p * (1 - p) / lone[2]); if (p + e < 0.4 || p - e > 0.65) misses.push(`of two lone Clones, number ${i + 1} is bad ${pc(p, 1)}`) }
  // Two habits of a lying Copycat, also over all sizes together.
  const sum = (z) => sizes.reduce((all, N) => all + (box[N].bots[z] ?? 0), 0)
  for (const [z, all, what] of [['silent|taken', 'silent|*', 'a copy of somebody silent, with a card another player has claimed'], ['vouch|named', 'vouch|*', 'a Copycat that accuses the one it copied, though they agree']]) {
    const n = sum(`${z}|n`), v = off(sum(`${z}|B`), n, sum(`${all}|B`), sum(`${all}|n`))
    if (sum(`${all}|n`)) console.log(`all sizes, ${what}: ${n} of ${sum(`${all}|n`)} times, from the bad side ${pc(sum(`${z}|B`), n)} against ${pc(sum(`${all}|B`), sum(`${all}|n`))}`)
    if (v) misses.push(`${what} is on the bad side x${v}`)
  }
  // One copied card against all copies: with Clones about, a copy of any other card is a lie more often, whoever says it, because a copied Clone isn't counted.
  const copies = { bad: 0, want: 0 }
  for (const [kind, z] of Object.entries(rare)) if (kind.startsWith('copied ')) { copies.bad += z.bad; copies.want += z.want }
  for (const [kind, z] of Object.entries(rare)) {
    const v = z.bad / z.want / (kind.startsWith('copied ') ? copies.bad / copies.want : 1)
    console.log(`all sizes, "${kind}": ${z.n} times, from a liar x${v.toFixed(2)}`)
    if (z.n >= 100 && (v < 0.5 || v > 1.5)) misses.push(`opening "${kind}" comes from a liar x${v.toFixed(2)}`)
  }
  console.log(misses.length ? `MISSED:\n  ${misses.join('\n  ')}` : 'Every mark is met.')
}
