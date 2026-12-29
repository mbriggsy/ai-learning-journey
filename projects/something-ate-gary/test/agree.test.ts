// Plays random games through the real engine and through second-engine.ts, and compares every answer.
// second-engine.ts was written from docs/rules.md alone. If this fails, docs/rules.md decides which one is
// wrong; never bend one engine to match the other.
//   AGREE_GAMES=100000   games per table size (default 2000)
//   AGREE_SEED=7         a different set of games (default 1)
import { describe, expect, it } from 'vitest'
import { choiceNeeded, deal, isLegalChoice, judge, resolveNight, type NightChoice, type NightEvent } from '../src/game/engine'
import { MAX_PLAYERS, MIN_PLAYERS, ROLES, VATS, type Role } from '../src/game/roles'
import { secondNeeds, secondNight, secondVerdict } from './second-engine'

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}
const GAMES = Number(env.AGREE_GAMES || 2000)
const SEED = Number(env.AGREE_SEED || 1)
if (!Number.isInteger(GAMES) || GAMES < 1) throw new Error(`AGREE_GAMES must be a whole number above 0, got ${env.AGREE_GAMES}`)
if (!Number.isInteger(SEED)) throw new Error(`AGREE_SEED must be a whole number, got ${env.AGREE_SEED}`)

/** mulberry32: a small seeded random source, so a failing game can be played again. */
function random(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const below = (rng: () => number, n: number) => Math.floor(rng() * n)

/** Half the time any cards at all, repeats included. Otherwise 0 to 3 Monsters, some powers once each, and Regular Crew. */
function randomMix(size: number, rng: () => number): Role[] {
  if (rng() < 0.5) return Array.from({ length: size }, () => ROLES[below(rng, ROLES.length)]!)
  const mix: Role[] = Array.from({ length: below(rng, 4) }, () => 'monster')
  for (const role of ROLES) if (role !== 'monster' && role !== 'crew' && mix.length < size && rng() < 0.75) mix.push(role)
  while (mix.length < size) mix.push('crew')
  return mix
}

function otherSeat(players: number, not: number[], rng: () => number): number {
  for (;;) {
    const seat = below(rng, players)
    if (!not.includes(seat)) return seat
  }
}

/** Any choice docs/rules.md allows the card, each one possible. */
function legalChoice(role: Role, needsVat: boolean, seat: number, players: number, rng: () => number): NightChoice {
  const vat = below(rng, VATS)
  const first = otherSeat(players, [seat], rng)
  if (role === 'psychic' && rng() < 0.5) return { kind: 'vats', vats: [vat, (vat + 1 + below(rng, VATS - 1)) % VATS] }
  if (role === 'psychic' || role === 'thief') return { kind: 'player', seat: first }
  if (role === 'tech') return { kind: 'pair', seats: [first, otherSeat(players, [seat, first], rng)] }
  if (role === 'chief' || (role === 'monster' && needsVat)) return { kind: 'vat', vat }
  return { kind: 'none' }
}

/** Votes for other players, some missing. Three shapes, so quiet votes, ties and pile-ons all happen at every size. */
function randomVotes(players: number, rng: () => number): (number | null)[] {
  const shape = below(rng, 3)
  const missing = rng() * 0.4
  const targets = [below(rng, players), below(rng, players)]
  const step = 1 + below(rng, players - 1)
  return Array.from({ length: players }, (_, voter) => {
    if (rng() < missing) return null
    if (shape === 0) return (voter + step) % players // nobody gets more than one
    const target = targets[below(rng, 2)]!
    if (shape === 1 && target !== voter) return target
    return otherSeat(players, [voter], rng)
  })
}

/** The real engine's events, said the way second-engine.ts says them: one line per thing a player learned. */
function learnedFrom(events: readonly NightEvent[]): { seat: number; what: string }[] {
  return events.flatMap((e) => {
    switch (e.type) {
      case 'monsters-meet':
        return e.seats.map((seat) => ({ seat, what: `sees monsters ${e.seats.filter((s) => s !== seat).join(',')}` }))
      case 'monster-looks': return [{ seat: e.seat, what: `sees vat ${e.vat} = ${e.saw}` }]
      case 'superfan-sees':
        return [{ seat: e.seat, what: e.monsters.length > 0 ? `sees monsters ${e.monsters.join(',')}` : 'sees no monsters' }]
      case 'psychic-player': return [{ seat: e.seat, what: `sees player ${e.target} = ${e.saw}` }]
      case 'psychic-vats':
        return [0, 1].map((i) => ({ seat: e.seat, what: `sees vat ${e.vats[i]} = ${e.saw[i]}` }))
      case 'thief-steals': return [{ seat: e.seat, what: `took from ${e.target} = ${e.got}` }]
      case 'guard-checks': return [{ seat: e.seat, what: `is ${e.saw}` }]
      case 'tech-swaps':
      case 'chief-swaps': return [] // done without looking
    }
  })
}

/** Everything that must turn up at every size, or the comparison isn't testing it. */
const MUST_HAPPEN = [
  'monsters-meet', 'monster-looks', 'superfan-sees', 'psychic-player', 'psychic-vats', 'thief-steals', 'tech-swaps', 'chief-swaps', 'guard-checks',
  'monster-out', 'monster-safe', 'no-monster-nobody-out', 'no-monster-crew-out', 'no-monster-only-superfan-out',
  'superfan wins', 'nobody wins', 'a tie goes out', 'a vote is missing',
]

describe('the engine agrees with one written from docs/rules.md alone', () => {
  for (let players = MIN_PLAYERS; players <= MAX_PLAYERS; players++) {
    it(`${players} players, ${GAMES} games`, () => {
      const rng = random(SEED * 1000 + players)
      const happened = new Set<string>()

      for (let game = 0; game < GAMES; game++) {
        const mix = randomMix(players + VATS, rng)
        const dealt = deal(mix, players, rng)
        const needs = dealt.seats.map((_, seat) => secondNeeds(dealt.seats, seat))
        const choices = dealt.seats.map((role, seat) => legalChoice(role, needs[seat] === 'look-vat', seat, players, rng))
        const votes = randomVotes(players, rng)
        const about = () => `game ${game}, seed ${SEED}: ${JSON.stringify({ dealt, choices, votes })}`
        const same = (what: string, real: unknown, second: unknown) => {
          // Comparing text first keeps 100,000 games quick; expect() then gives the readable failure.
          if (JSON.stringify(real) !== JSON.stringify(second)) expect(real, `${what} differs in ${about()}`).toEqual(second)
        }

        same('cards dealt', [...dealt.seats, ...dealt.vats].sort(), [...mix].sort())
        same('choice needed', dealt.seats.map((_, seat) => choiceNeeded(dealt, seat)), needs)
        same('legal choice', choices.map((c, seat) => isLegalChoice(dealt, seat, c)), choices.map(() => true))

        const night = resolveNight(dealt, choices)
        const second = secondNight(dealt.seats, dealt.vats, choices)
        same('final cards', [night.final.seats, night.final.vats], [second.seats, second.vats])
        same('what players learned', learnedFrom(night.events), second.learned)

        const verdict = judge(night.final, votes)
        const secondSays = secondVerdict(second.seats, votes)
        same('who goes out', verdict.out, secondSays.out)
        same('who wins', [verdict.winner, verdict.winners], [secondSays.winner, secondSays.winners])

        for (const e of night.events) happened.add(e.type)
        happened.add(verdict.why).add(`${secondSays.winner} wins`)
        if (secondSays.out.length > 1) happened.add('a tie goes out')
        if (votes.includes(null)) happened.add('a vote is missing')
      }

      // A handful of games can't be expected to hit everything, and three votes can't make a tie for the most.
      const missed = MUST_HAPPEN.filter((x) => !happened.has(x) && !(players === 3 && x === 'a tie goes out'))
      if (GAMES >= 2000) expect(missed, 'never came up').toEqual([])
    }, 600_000)
  }
})
