// "Your card now" must be true, and must not doubt what the player can be sure of.
import { describe, expect, it } from 'vitest'
import { choiceNeeded, deal, resolveNight, type Deal, type NightChoice } from '../src/game/engine'
import { cardNow } from '../src/game/know'
import { MIXES } from '../src/game/mixes'
import type { Role } from '../src/game/roles'
import { learned, whatMoved } from '../src/server/views'
import { mulberry } from './rng'

const count = (cards: readonly Role[]) => [...new Set(cards)].map((role) => ({ role, count: cards.filter((c) => c === role).length }))

/** Every different way to lay these cards out. */
function* layouts(cards: readonly Role[], done: Role[] = []): Generator<Role[]> {
  if (cards.length === 0) { yield done; return }
  for (const role of new Set(cards)) {
    const rest = [...cards]
    rest.splice(rest.indexOf(role), 1)
    yield* layouts(rest, [...done, role])
  }
}

function options(dealt: Deal, seat: number): NightChoice[] {
  const others = dealt.seats.map((_, i) => i).filter((i) => i !== seat)
  const vats: NightChoice[] = [0, 1, 2].map((vat) => ({ kind: 'vat', vat }))
  const players: NightChoice[] = others.map((s) => ({ kind: 'player', seat: s }))
  switch (choiceNeeded(dealt, seat)) {
    case 'none': return [{ kind: 'none' }]
    case 'steal': return players
    case 'swap-two': return others.flatMap((a, i) => others.slice(i + 1).map((b): NightChoice => ({ kind: 'pair', seats: [a, b] })))
    case 'look-vat': case 'swap-vat': return vats
    case 'psychic': return [...players, { kind: 'vats', vats: [0, 1] }, { kind: 'vats', vats: [0, 2] }, { kind: 'vats', vats: [1, 2] }]
  }
}

function* nights(dealt: Deal, seat = 0, so: NightChoice[] = []): Generator<NightChoice[]> {
  if (seat === dealt.seats.length) { yield so; return }
  for (const c of options(dealt, seat)) yield* nights(dealt, seat + 1, [...so, c])
}

/** Who really touched this seat's card after the player last knew it. */
function touchedBy(events: ReturnType<typeof resolveNight>['events'], seat: number): string[] {
  return events.flatMap((e) =>
    e.type === 'thief-steals' && e.target === seat ? ['thief'] : e.type === 'tech-swaps' && e.targets.includes(seat) ? ['tech'] : [])
}

describe('your card now', () => {
  it('names exactly the cards that could have moved it, over every possible night of three players', () => {
    for (const { cards } of MIXES[3]!) {
      const mix = count(cards)
      const possible = new Map<string, { movers: Set<string>; said: ReturnType<typeof cardNow>; roles: Set<Role> }>()
      for (const lay of layouts(cards)) {
        const dealt = { seats: lay.slice(0, 3), vats: lay.slice(3) }
        for (const choices of nights(dealt)) {
          const night = resolveNight(dealt, choices)
          for (let seat = 0; seat < 3; seat++) {
            const facts = learned(night.events, seat)
            const key = JSON.stringify([seat, dealt.seats[seat], facts])
            let p = possible.get(key)
            if (!p) possible.set(key, p = { movers: new Set(), roles: new Set(), said: cardNow(mix, { dealt: dealt.seats[seat]!, learned: facts, players: 3 }) })
            p.roles.add(night.final.seats[seat]!)
            if (dealt.seats[seat] !== 'guard') for (const m of touchedBy(night.events, seat)) p.movers.add(m)
          }
        }
      }
      expect(possible.size).toBeGreaterThan(20)
      for (const [key, { movers, roles, said }] of possible) {
        if (key.includes('chief-swaps')) { expect(said).toEqual({ role: null, movers: [] }); continue }
        expect([...said.movers].sort(), `${cards.join()} ${key}`).toEqual([...movers].filter((m) => m !== 'thief' || !key.includes('thief-steals')).sort())
        if (said.role) expect([...roles], key).toEqual([said.role])
      }
    }
  })

  it('is never wrong when it is sure, at any size', () => {
    const rng = mulberry(2026)
    let sure = 0
    for (let round = 0; round < 12_000; round++) {
      const n = 3 + (round % 8)
      const { cards } = MIXES[n]![Math.floor(rng() * MIXES[n]!.length)]!
      const dealt = deal(cards, n, rng)
      const night = resolveNight(dealt, dealt.seats.map((_, s) => { const o = options(dealt, s); return o[Math.floor(rng() * o.length)]! }))
      const { seats } = whatMoved(night.events, n, 3)
      for (let seat = 0; seat < n; seat++) {
        const facts = learned(night.events, seat)
        const said = cardNow(count(cards), { dealt: dealt.seats[seat]!, learned: facts, players: n })
        if (said.role) {
          sure++
          expect(said.role).toBe(night.final.seats[seat])
          if (!facts.some((f) => f.type === 'thief-steals' || f.type === 'guard-checks')) expect(seats[seat]).toBe('stayed')
        }
        // The Guard looks last, and the Chief's swap is the last to touch the Chief's own card.
        if (!['guard', 'chief'].includes(dealt.seats[seat]!)) for (const m of touchedBy(night.events, seat)) expect(said.movers).toContain(m)
      }
    }
    expect(sure).toBeGreaterThan(5_000)
  })
})
