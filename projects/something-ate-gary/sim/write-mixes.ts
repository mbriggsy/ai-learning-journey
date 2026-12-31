// Turns the measurements in sim/results/ into src/game/mixes.ts, and prints the tables for RESULTS.md.
// Usage: node --experimental-strip-types sim/write-mixes.ts
import { readFileSync, writeFileSync } from 'node:fs'

interface Share { crew: number; monster: number; nobody: number; noMonster: number; games: number }
interface Row { players: number; cards: string[]; quick: Share; quickSloppy: Share; trained?: Share; sloppy?: Share; verySloppy?: Share }
type Done = Row & Required<Pick<Row, 'trained' | 'sloppy' | 'verySloppy'>>

const here = new URL('./', import.meta.url)
const KEEP = 6
const fair = (x: number) => x >= 0.4 && x <= 0.6
const off = (r: Done) => Math.max(Math.abs(r.trained.crew - 0.5), Math.abs(r.sloppy.crew - 0.5))
const count = (r: Row, card: string) => r.cards.filter((c) => c === card).length
// Rarer missing Monster first (in steps of 10 points: 1% or 6% makes no odds at the table), then fewer Regular Crew, then closest to even.
const step = (r: Done) => Math.floor(r.trained.noMonster * 10)
const better = (a: Done, b: Done) => step(a) - step(b) || count(a, 'crew') - count(b, 'crew') || off(a) - off(b)

// Share of deals where Monsters and the Superfan start with more seats than the crew. Exact, from the counts.
const choose = (n: number, k: number): number => (k < 0 || k > n ? 0 : k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k)
const outnumbered = (r: Row) => {
  const bad = count(r, 'monster') + count(r, 'superfan'), n = r.players
  let p = 0
  for (let b = 0; b <= bad; b++) if (b > n - b) p += (choose(bad, b) * choose(n + 3 - bad, n - b)) / choose(n + 3, n)
  return p
}
// Mixes where that happens more often than this are left out. Without it, 3 and 5 players get only three-Monster mixes.
const MOST_OUTNUMBERED = 0.2

/** Only the Brain Thief and the Swap Tech can move someone else's card. Without either, the Night Guard checks for nothing. */
const idleGuard = (r: Row) => count(r, 'guard') > 0 && count(r, 'thief') + count(r, 'tech') === 0

const pct = (x: number) => `${Math.round(x * 100)}%`
const range = (xs: number[]) => { const a = pct(Math.min(...xs)), b = pct(Math.max(...xs)); return a === b ? a : `${a} to ${b}` }
const NAMES: Record<string, string> = { monster: 'Monster', superfan: 'Superfan', psychic: 'Psychic', thief: 'Brain Thief', tech: 'Swap Tech', chief: 'Chief', guard: 'Night Guard', crew: 'Regular Crew' }
const inWords = (cards: string[]) => [...new Set(cards)].map((c) => { const n = cards.filter((x) => x === c).length; return n > 1 ? `${n} ${NAMES[c]}${c === 'monster' ? 's' : ''}` : NAMES[c] }).join(', ')

const top: string[] = [], detail: string[] = [], blocks: string[] = []
for (let n = 3; n <= 10; n++) {
  const rows = JSON.parse(readFileSync(new URL(`results/${n}.json`, here), 'utf8')) as Row[]
  const done = rows.filter((r): r is Done => r.trained !== undefined)
  const first = rows.filter((r) => fair(r.quick.crew) && fair(r.quickSloppy.crew)).length
  const passed = done.filter((r) => fair(r.trained.crew) && fair(r.sloppy.crew))
  const usable = passed.filter((r) => outnumbered(r) <= MOST_OUTNUMBERED && !idleGuard(r)).sort(better)
  const exception = usable.length === 0
  const kept = exception ? [...done].sort((a, b) => off(a) - off(b)).slice(0, 1) : usable.slice(0, KEEP)
  blocks.push(`  ${n}: [\n${kept.map((r) => `    { cards: [${r.cards.map((c) => `'${c}'`).join(', ')}], crew: ${r.trained.crew.toFixed(3)}${exception ? ', exception: true' : ''} },\n`).join('')}  ],`)
  top.push(`| ${n} | ${rows.length} | ${first} | ${passed.length} | ${exception ? '1, **an exception**' : kept.length} | ${range(kept.map((r) => r.trained.crew))} | ${range(kept.map((r) => r.sloppy.crew))} | ${range(kept.map((r) => r.verySloppy.crew))} | ${range(kept.map((r) => r.trained.noMonster))} | ${range(kept.map(outnumbered))} |`)
  for (const r of kept) detail.push(`| ${n} | ${inWords(r.cards)}${exception ? ' (**exception**)' : ''} | ${pct(r.trained.crew)} | ${pct(r.sloppy.crew)} | ${pct(r.verySloppy.crew)} | ${pct(r.trained.nobody)} | ${pct(r.trained.noMonster)} | ${pct(outnumbered(r))} |`)
}

writeFileSync(new URL('../src/game/mixes.ts', here), `// Written by sim/write-mixes.ts from sim/results/. Don't edit by hand. What the numbers mean: sim/RESULTS.md.
import type { Role } from './roles'

export interface Mix {
  cards: readonly Role[]
  /** Share of practice games the crew won, 0 to 1. */
  crew: number
  /** True when nothing at this size passed and this is only the closest. */
  exception?: boolean
}

export const MIXES: Readonly<Record<number, readonly Mix[]>> = {
${blocks.join('\n')}
}
`)
console.log(`| Players | Mixes possible | Passed the quick look | Passed again | Kept | Crew win, trained bots | Crew win, sloppy | Crew win, very sloppy | Rounds with no Monster at the table | Crew dealt fewer seats |\n|---|---|---|---|---|---|---|---|---|---|\n${top.join('\n')}\n`)
console.log(`| Players | Mix | Crew win | Sloppy | Very sloppy | Nobody wins | No Monster at the table | Crew dealt fewer seats |\n|---|---|---|---|---|---|---|---|\n${detail.join('\n')}`)
