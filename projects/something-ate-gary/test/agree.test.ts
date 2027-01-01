// Plays random games through the real engine and through second-engine.ts, and compares every answer.
// second-engine.ts was written from docs/rules.md alone. If this fails, docs/rules.md decides which one is
// wrong; never bend one engine to match the other.
//   AGREE_GAMES=100000   games per table size (default 2000)
//   AGREE_SEED=7         a different set of games (default 1)
import { describe, expect, it } from 'vitest'
import { acting, choiceNeeded, counted, deal, isLegalChoice, judge, resolveNight, shuffle, type NightChoice, type NightEvent } from '../src/game/engine'
import { MAX_PLAYERS, MIN_PLAYERS, ROLES, VATS, type Counted, type Role } from '../src/game/roles'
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

/** Half the time any cards at all, repeats included, now and then most of them Safety Officers, or two in a row are too rare to test. Otherwise 0 to 3 Monsters, some powers once each, the pair as two, and Regular Crew. */
function anyMix(size: number, rng: () => number): Role[] {
  const kind = rng()
  if (kind < 0.5) return Array.from({ length: size }, () => (kind < 0.1 && rng() < 0.6 ? 'dragger' : ROLES[below(rng, ROLES.length)]!))
  const mix: Role[] = Array.from({ length: below(rng, 4) }, () => 'monster')
  // In another order each time, or a small table never gets to the last ones.
  for (const role of shuffle(ROLES, rng)) {
    if (role === 'monster' || role === 'crew' || rng() < 0.25) continue
    if (role === 'pair' ? mix.length + 2 <= size : mix.length < size) mix.push(...(role === 'pair' ? [role, role] : [role]))
  }
  while (mix.length < size) mix.push('crew')
  return mix
}

/** There is never more than one Copycat: the first one stays, and any other is Regular Crew. */
const randomMix = (size: number, rng: () => number): Role[] =>
  anyMix(size, rng).map((r, i, mix) => (r === 'copycat' && mix.indexOf('copycat') !== i ? 'crew' : r))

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
      case 'copycat-looks': return [{ seat: e.seat, what: `copied ${e.target} = ${e.saw}` }]
      case 'monsters-meet':
        return e.seats.map((seat) => ({ seat, what: `sees monsters ${e.seats.filter((s) => s !== seat).join(',')}` }))
      case 'monster-looks': return [{ seat: e.seat, what: `sees vat ${e.vat} = ${e.saw}` }]
      case 'superfan-sees':
        return [{ seat: e.seat, what: e.monsters.length > 0 ? `sees monsters ${e.monsters.join(',')}` : 'sees no monsters' }]
      case 'pair-meets':
        return e.seats.map((seat) => ({ seat, what: e.seats.length > 1 ? `sees pair ${e.seats.filter((s) => s !== seat).join(',')}` : 'sees no pair' }))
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
  'monsters-meet', 'monster-looks', 'superfan-sees', 'one of the pair finds the other', 'one of the pair is alone', 'psychic-player', 'psychic-vats', 'thief-steals', 'tech-swaps', 'chief-swaps', 'guard-checks',
  'monster-out', 'monster-safe', 'no-monster-nobody-out', 'no-monster-crew-out', 'no-monster-only-superfan-out', 'leaver-out',
  'superfan wins', 'leaver wins', 'nobody wins', 'a leaver wins beside others', 'a tie goes out', 'a vote is missing',
  'someone is taken along', 'someone taken along takes another',
  ...ROLES.flatMap((r) => (r === 'copycat' ? [] : [`copied: ${r}`])),
  'the only Monster is copied', 'the Copycat changes hands', 'the Copycat comes up from a vat',
  'a copied Night Guard sees the Copycat', 'a copied Night Guard sees another card',
  'a Copycat that counts as the Quitter goes out', 'a Copycat that counts as the Safety Officer goes out',
]

/** Did two or more tie for the most votes, and more than one each? From the votes alone. */
function isTie(votes: readonly (number | null)[]): boolean {
  const got = votes.map((_, seat) => votes.filter((v) => v === seat).length)
  const most = Math.max(...got)
  return most > 1 && got.filter((g) => g === most).length > 1
}

describe('the engine agrees with one written from docs/rules.md alone', () => {
  for (let players = MIN_PLAYERS; players <= MAX_PLAYERS; players++) {
    it(`${players} players, ${GAMES} games`, () => {
      const rng = random(SEED * 1000 + players)
      const happened = new Set<string>()

      for (let game = 0; game < GAMES; game++) {
        const mix = randomMix(players + VATS, rng)
        const dealt = deal(mix, players, rng)
        const cat = dealt.seats.indexOf('copycat')
        const copied = cat < 0 ? null : otherSeat(players, [cat], rng)
        const needs = dealt.seats.map((_, seat) => secondNeeds(dealt.seats, seat, copied))
        const choices = dealt.seats.map((role, seat) => legalChoice(seat === cat ? dealt.seats[copied!]! : role, needs[seat] === 'look-vat', seat, players, rng))
        const votes = randomVotes(players, rng)
        const about = () => `game ${game}, seed ${SEED}: ${JSON.stringify({ dealt, copied, choices, votes })}`
        const same = (what: string, real: unknown, second: unknown) => {
          // Comparing text first keeps 100,000 games quick; expect() then gives the readable failure.
          if (JSON.stringify(real) !== JSON.stringify(second)) expect(real, `${what} differs in ${about()}`).toEqual(second)
        }

        same('cards dealt', [...dealt.seats, ...dealt.vats].sort(), [...mix].sort())
        same('choice needed', dealt.seats.map((_, seat) => choiceNeeded(acting(dealt, copied), seat)), needs)
        same('legal choice', choices.map((c, seat) => isLegalChoice(acting(dealt, copied), seat, c)), choices.map(() => true))

        const night = resolveNight(dealt, choices, copied)
        const second = secondNight(dealt.seats, dealt.vats, choices, copied)
        same('final cards', [night.final.seats, night.final.vats], [second.seats, second.vats])
        same('what players learned', learnedFrom(night.events), second.learned)

        // Each engine judges by its own idea of what the cards count as.
        const cards = counted(night.final, copied === null ? null : dealt.seats[copied] as Counted)
        same('what the cards count as', [cards.seats, cards.vats], [second.countsAs.seats, second.countsAs.vats])
        const verdict = judge(cards, votes)
        const secondSays = secondVerdict(second.countsAs.seats, votes)
        same('who goes out', verdict.out, secondSays.out)
        same('who is taken along', verdict.taken, secondSays.taken)
        same('who wins', [verdict.winner, verdict.winners], [secondSays.winner, secondSays.winners])

        for (const e of night.events) happened.add(e.type !== 'pair-meets' ? e.type : e.seats.length > 1 ? 'one of the pair finds the other' : 'one of the pair is alone')
        if (secondSays.taken.length > 0) happened.add('someone is taken along')
        if (secondSays.taken.some((t) => secondSays.taken.some((u) => u.by === t.seat))) happened.add('someone taken along takes another')
        if (secondSays.winner !== 'leaver' && secondSays.winners.some((s) => second.countsAs.seats[s] === 'leaver')) happened.add('a leaver wins beside others')
        happened.add(verdict.why).add(`${secondSays.winner} wins`)
        if (isTie(votes)) happened.add('a tie goes out')
        if (copied !== null) {
          const as = dealt.seats[copied]!
          happened.add(`copied: ${as}`)
          if (as === 'monster' && dealt.seats.filter((r) => r === 'monster').length === 1) happened.add('the only Monster is copied')
          if (second.seats.some((r, s) => r === 'copycat' && s !== cat)) happened.add('the Copycat changes hands')
          if (as === 'guard') happened.add(second.seats[cat] === 'copycat' ? 'a copied Night Guard sees the Copycat' : 'a copied Night Guard sees another card')
          if (as === 'leaver' && secondSays.out.some((s) => second.seats[s] === 'copycat')) happened.add('a Copycat that counts as the Quitter goes out')
          if (as === 'dragger' && secondSays.out.some((s) => second.seats[s] === 'copycat')) happened.add('a Copycat that counts as the Safety Officer goes out')
        } else if (second.seats.includes('copycat')) happened.add('the Copycat comes up from a vat')
        if (votes.includes(null)) happened.add('a vote is missing')
      }

      // A handful of games can't be expected to hit everything. Three votes can't make a tie for the most, and whoever goes
      // out with three players has both other votes, so anyone they take along voted for them.
      const never = players === 3 ? ['a tie goes out', 'someone taken along takes another'] : []
      const missed = MUST_HAPPEN.filter((x) => !happened.has(x) && !never.includes(x))
      if (GAMES >= 2000) expect(missed, 'never came up').toEqual([])
    }, 600_000)
  }
})
