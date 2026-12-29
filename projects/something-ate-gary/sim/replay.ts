// Plays the practice program's games again through the real rules and stops at the first difference.
// Usage: run replay 20000 | node --experimental-strip-types sim/replay.ts
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { registerHooks } from 'node:module'

// engine.ts imports './roles' without an ending, the way the bundler likes it. Plain node needs the ending.
registerHooks({
  resolve: (spec, ctx, next) => next(spec.startsWith('.') && !/\.\w+$/.test(spec) ? `${spec}.ts` : spec, ctx),
})
const { ROLES } = await import('../src/game/roles.ts')
const { choiceNeeded, judge, resolveNight } = await import('../src/game/engine.ts')
type Choice = import('../src/game/engine.ts').NightChoice

interface Row {
  dealt: number[]; vats: number[]; a: number[]; b: number[]; x: number[]; y: number[]
  votes: number[]; final: number[]; finalVats: number[]; out: number[]; winner: string; scrambled: number
}
const cards = (ids: number[]) => ids.map((i) => ROLES[i]!)
const seen: Record<string, number> = {}
const sizes: Record<number, number> = {}
let games = 0, looks = 0

for await (const line of createInterface({ input: process.stdin })) {
  const g = JSON.parse(line) as Row
  const deal = { seats: cards(g.dealt), vats: cards(g.vats) }
  const choices = g.dealt.map((_, i): Choice => {
    const a = g.a[i]!, b = g.b[i]!
    switch (choiceNeeded(deal, i)) {
      case 'none': return { kind: 'none' }
      case 'psychic': return b < 0 ? { kind: 'player', seat: a } : { kind: 'vats', vats: [a, b] }
      case 'steal': return { kind: 'player', seat: a }
      case 'swap-two': return { kind: 'pair', seats: [a, b] }
      case 'look-vat': case 'swap-vat': return { kind: 'vat', vat: a }
    }
  })
  const fail = (what: string, theirs: unknown, ours: unknown): never => {
    console.error(`game ${games + 1}: ${what} differs. practice: ${JSON.stringify(theirs)} engine: ${JSON.stringify(ours)}\n${line}`)
    process.exit(1)
  }
  const same = (what: string, theirs: unknown, ours: unknown) => { if (JSON.stringify(theirs) !== JSON.stringify(ours)) fail(what, theirs, ours) }

  const night = resolveNight(deal, choices)
  same('final cards', cards(g.final), night.final.seats)
  same('final vats', cards(g.finalVats), night.final.vats)
  for (const e of night.events) {
    const saw = 'saw' in e ? e.saw : e.type === 'thief-steals' ? e.got : null
    if (saw === null || !('seat' in e)) continue
    looks++
    same(`what seat ${e.seat} saw (${e.type})`, Array.isArray(saw) ? cards([g.x[e.seat]!, g.y[e.seat]!]) : cards([g.x[e.seat]!])[0], saw)
  }
  const v = judge(night.final, g.votes.map((x) => (x < 0 ? null : x)))
  same('who went out', g.out.flatMap((o, i) => (o ? [i] : [])), v.out)
  // The practice program calls a Superfan's lone win a win for the monster side.
  same('winner', g.winner, v.winner === 'superfan' ? 'monster' : v.winner)
  seen[v.why + ' → ' + v.winner] = (seen[v.why + ' → ' + v.winner] ?? 0) + 1
  sizes[deal.seats.length] = (sizes[deal.seats.length] ?? 0) + 1
  games++
}
console.log(`${fileURLToPath(import.meta.url).split('/').pop()}: ${games} games agree: same final cards, same looks (${looks}), same players out, same winner.`)
console.log('by players', sizes)
console.log('by ending', seen)
if (games < 20000 || Object.keys(seen).length < 6) { console.error('Too few games, or an ending never came up.'); process.exit(1) }
