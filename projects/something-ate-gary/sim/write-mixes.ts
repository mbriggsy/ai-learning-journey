// Turns the measurements in sim/results/ into src/game/mixes.ts, and prints the tables for RESULTS.md.
// Usage: node --experimental-strip-types sim/write-mixes.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { CARD, ROLES } from '../src/game/roles.ts'
import { NEWEST, outnumbered as outnumberedIn, passes } from './gary.mjs'

interface Share { crew: number; monster: number; nobody: number; noMonster: number; games: number; quitterWins?: number; takenAlong?: number }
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

const outnumbered = (r: Row): number => outnumberedIn(r.players, r.cards)
// Mixes where that happens more often than this are left out. Without it, 3 and 5 players get only three-Monster mixes.
const MOST_OUTNUMBERED = 0.2

/** Only the Brain Thief and the Swap Tech can move someone else's card. Without either, the Night Guard checks for nothing. */
const idleGuard = (r: Row) => count(r, 'guard') > 0 && count(r, 'thief') + count(r, 'tech') === 0

/**
 * Chance that a player seen tapping one vat was dealt a Monster. A Monster on its own always taps one; so does the Chief,
 * and a sleeper now and then. With no Chief and few sleepers, that tap would tell the neighbors. Exact, from the counts.
 */
function vatTell(cards: readonly string[]): number {
  const has = (c: string) => cards.filter((x) => x === c).length
  const asking = ['monster', 'psychic', 'thief', 'tech', 'chief'].filter(has), monsters = has('monster')
  const oneVat = asking.filter((c) => c === 'monster' || c === 'chief').length / asking.length // of the harmless questions
  let alone = 1
  for (let i = 0; i < cards.length - 4; i++) alone *= (cards.length - monsters - i) / (cards.length - 1 - i)
  const sleepers = cards.length - asking.reduce((n, c) => n + has(c), 0)
  const fromMonsters = monsters * (alone + (1 - alone) * oneVat)
  return fromMonsters / (fromMonsters + has('chief') + sleepers * oneVat)
}
/** The most any mix reached before the newest cards. */
const MOST_TOLD = 0.55
const isNew = (r: Row) => r.cards.some((c) => NEWEST.includes(c))
const pct = (x: number) => `${Math.round(x * 100)}%`
const range = (xs: number[]) => { const a = pct(Math.min(...xs)), b = pct(Math.max(...xs)); return a === b ? a : `${a} to ${b}` }
const NAMES: Record<string, string> = Object.fromEntries(ROLES.map((r) => [r, CARD[r].name.replace(/^The /, '')]))
const inWords = (cards: string[]) => [...new Set(cards)].map((c) => { const n = cards.filter((x) => x === c).length; return n > 1 ? `${n} ${NAMES[c]}${c === 'monster' || c === 'pair' ? 's' : ''}` : NAMES[c] }).join(', ')

/** The best mix for each of the newest characters. One that is best for two counts for both. */
const oneEach = (usable: Done[]): Done[] => {
  const picked: Done[] = []
  for (const who of NEWEST) if (!picked.some((r) => r.cards.includes(who))) picked.push(...usable.filter((r) => r.cards.includes(who)).slice(0, 1))
  return picked
}
const OLD_KEPT = 3
const missing: string[] = []

const top: string[] = [], detail: string[] = [], blocks: string[] = []
for (let n = 3; n <= 10; n++) {
  const rows = JSON.parse(readFileSync(new URL(`results/${n}.json`, here), 'utf8')) as Row[]
  const done = rows.filter((r): r is Done => r.trained !== undefined)
  const passed = done.filter((r) => fair(r.trained.crew) && fair(r.sloppy.crew))
  const usable = passed.filter((r) => outnumbered(r) <= MOST_OUTNUMBERED && !idleGuard(r)).sort(better)
  const exception = usable.length === 0
  // The files with the newest characters hold only mixes inside the table limits. Up to three old mixes, one for each new
  // character, then the next best new ones, then old ones again.
  const looked = JSON.parse(readFileSync(new URL(`results/${n}-new.json`, here), 'utf8')) as Row[]
  const fresh = looked.filter((r): r is Done => r.trained !== undefined && passes(r.trained, r.sloppy) && vatTell(r.cards) <= MOST_TOLD).sort(better)
  for (const who of NEWEST) if (!fresh.some((r) => r.cards.includes(who))) missing.push(`${n} players: no mix with the ${NAMES[who]} passes.`)
  const kept = exception ? [...done].sort((a, b) => off(a) - off(b)).slice(0, 1)
    : [...new Set([...usable.slice(0, OLD_KEPT), ...oneEach(fresh), ...fresh, ...usable])].slice(0, KEEP).sort((a, b) => Number(isNew(a)) - Number(isNew(b)) || better(a, b))
  blocks.push(`  ${n}: [\n${kept.map((r) => `    { cards: [${r.cards.map((c) => `'${c}'`).join(', ')}], crew: ${r.trained.crew.toFixed(3)}${exception ? ', exception: true' : ''} },\n`).join('')}  ],`)
  top.push(`| ${n} | ${rows.length} | ${passed.length} | ${looked.length} | ${fresh.length} | ${exception ? '1, **an exception**' : kept.length} | ${range(kept.map((r) => r.trained.crew))} | ${range(kept.map((r) => r.sloppy.crew))} | ${range(kept.map((r) => r.trained.monster))} | ${range(kept.map((r) => r.verySloppy.crew))} | ${range(kept.map((r) => r.trained.noMonster))} | ${range(kept.map(outnumbered))} |`)
  for (const r of kept) detail.push(`| ${n} | ${inWords(r.cards)}${exception ? ' (**exception**)' : ''} | ${pct(r.trained.crew)} | ${pct(r.sloppy.crew)} | ${pct(r.verySloppy.crew)} | ${pct(r.trained.monster)} | ${r.trained.quitterWins === undefined ? '' : pct(r.trained.quitterWins)} | ${r.trained.takenAlong === undefined ? '' : pct(r.trained.takenAlong)} | ${pct(r.trained.nobody)} | ${pct(r.trained.noMonster)} | ${pct(outnumbered(r))} |`)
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
console.log(`| Players | Old mixes possible | Passed | New mixes looked at | Passed | Kept | Crew win, trained bots | Crew win, sloppy | Monster side win | Crew win, very sloppy | Rounds with no Monster at the table | Crew dealt fewer seats |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n${top.join('\n')}\n`)
console.log(`| Players | Mix | Crew win | Sloppy | Very sloppy | Monster side win | Quitter wins, holding it | Taken along | Nobody wins | No Monster at the table | Crew dealt fewer seats |\n|---|---|---|---|---|---|---|---|---|---|---|\n${detail.join('\n')}\n\n${missing.join('\n') || 'Every new character has a mix at every size.'}`)
