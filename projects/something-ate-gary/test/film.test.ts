// The film must tell what really happened. Random nights go through the real engine, and the film gets only what it may
// read: the cards as dealt, the events, and who went out. Then its last scene is held against the engine's final cards.
import { describe, expect, it } from 'vitest'
import { filmOf, type Film, type Night } from '../src/client/film'
import { deal, judge, randomChoice, resolveNight, type Night as Played, type NightChoice } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { ROLES, VATS, type Role } from '../src/game/roles'
import { whatMoved } from '../src/server/views'
import { mulberry } from './rng'

interface Round { night: Night; played: Played; film: Film; votes: (number | null)[] }

/** Half the game's own mixes, half any cards at all. Votes pile up on two players, so somebody often goes out. */
function* randomRounds(count: number): Generator<Round> {
  for (const n of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const rng = mulberry(n)
    const below = (k: number) => Math.floor(rng() * k)
    for (let i = 0; i < count; i++) {
      const ours = i % 2 === 0
      const mix: readonly Role[] = ours ? MIXES[n]![below(MIXES[n]!.length)]!.cards : Array.from({ length: n + VATS }, () => ROLES[below(ROLES.length)]!)
      const dealt = deal(mix, n, rng)
      const played = resolveNight(dealt, dealt.seats.map((role, seat): NightChoice => {
        const first = below(VATS)
        // The station never picks vats for the Psychic, but people do.
        return role === 'psychic' && rng() < 0.5 ? { kind: 'vats', vats: [first, (first + 1 + below(VATS - 1)) % VATS] } : randomChoice(dealt, seat, rng)
      }))
      const targets = [below(n), below(n)]
      const votes = dealt.seats.map((_, seat) => { const v = rng() < 0.6 ? targets[below(2)]! : below(n); return v === seat ? null : v })
      yield roundOf(played, votes)
    }
  }
}

function roundOf(played: Played, votes: (number | null)[]): Round {
  const verdict = judge(played.final, votes)
  const night: Night = {
    seats: played.dealt.seats.map((dealt, i) => ({ dealt, out: verdict.out.includes(i), takenBy: verdict.taken?.find((t) => t.seat === i)?.by ?? null })),
    vats: { dealt: played.dealt.vats },
    events: played.events,
  }
  return { night, played, film: filmOf(night), votes }
}

const deals = (seats: Role[], vats: [Role, Role, Role]) => ({ seats, vats })
const none: NightChoice = { kind: 'none' }

describe('on random nights', () => {
  const rounds = [...randomRounds(2000)]

  it('every card ends where the engine says, exactly once', () => {
    for (const { played, film } of rounds) {
      const { cards } = film.scenes.at(-1)!.after
      expect(cards.map((c) => film.dealt[c])).toEqual([...played.final.seats, ...played.final.vats])
      expect(new Set(cards).size).toBe(cards.length)
    }
  })

  it('agrees with the server about which cards were swapped, and which came home', () => {
    for (const { night, film } of rounds) {
      const { seats, vats } = whatMoved(night.events, night.seats.length, VATS)
      expect(film.moved).toEqual([...seats, ...vats])
    }
  })

  it('has one scene for each event, in order, with no gap between them', () => {
    for (const { night, film } of rounds) {
      expect(film.scenes.slice(1, -1).map((s) => s.event)).toEqual(night.events)
      film.scenes.forEach((s, i) => {
        expect(s.no).toBe(i)
        expect(s.at).toBe(i === 0 ? 0 : film.scenes[i - 1]!.at + film.scenes[i - 1]!.ms)
        if (i > 0) expect(s.before).toBe(film.scenes[i - 1]!.after)
      })
    }
  })

  it('turns no card up before a scene uses it, and at the end only hides cards of people the votes threw out', () => {
    for (const { film } of rounds) {
      const used = new Set<number>()
      for (const s of film.scenes.slice(0, -1)) {
        const e = s.event
        if (e) {
          for (const seat of 'seats' in e ? e.seats : [e.seat]) used.add(seat)
          if (e.type === 'superfan-sees') for (const seat of e.monsters) used.add(seat)
          for (const place of s.raised) used.add(s.before.cards[place]!)
        }
        expect(s.after.up.flatMap((up, card) => (up ? [card] : []))).toEqual([...used].sort((a, b) => a - b))
      }
      const { cards, up } = film.scenes.at(-1)!.after
      const down = cards.flatMap((card, place) => (up[card] ? [] : [place]))
      expect(down).toEqual(film.stamped.filter((seat) => !used.has(cards[seat]!)))
    }
  })
})

describe('one night, worked out by hand', () => {
  // Ann, Bo, Cy, Di, Ed. The votes throw out Di (plan 006, AE1).
  const played = resolveNight(deals(['monster', 'thief', 'tech', 'chief', 'guard'], ['superfan', 'crew', 'monster']), [
    { kind: 'vat', vat: 0 }, { kind: 'player', seat: 0 }, { kind: 'pair', seats: [1, 3] }, { kind: 'vat', vat: 1 }, none,
  ])
  const { film } = roundOf(played, [3, 3, 3, 1, 3])

  it('has these scenes and lasts 40 seconds', () => {
    const upIn = film.scenes.map((s) => s.after.up.flatMap((up, card) => (up && !s.before.up[card] ? [card] : [])))
    expect(film.scenes.map((s) => [s.event?.type ?? s.shape, s.at / 1000])).toEqual([
      ['title', 0], ['monster-looks', 5], ['thief-steals', 9], ['tech-swaps', 16], ['chief-swaps', 23], ['guard-checks', 30], ['closing', 34],
    ])
    expect(upIn).toEqual([[], [0, 5], [1], [2, 3], [6], [4], [7]])
    expect(film.scenes.at(-1)!.at + film.scenes.at(-1)!.ms).toBe(40_000)
  })

  it('carries Ann’s Monster to Bo, to Di, and into Vat 2', () => {
    expect(film.scenes.map((s) => s.after.cards.indexOf(0))).toEqual([0, 0, 1, 3, 6, 6, 6])
    expect(film.stamped).toEqual([3])
  })
})

describe('who goes out', () => {
  // Seat 0 holds the Safety Officer and voted for Bo. The votes throw out seat 0.
  const played = resolveNight(deals(['dragger', 'crew', 'crew'], ['monster', 'monster', 'thief']), [none, none, none])
  const { film, night } = roundOf(played, [1, 0, 0])

  it('stamps the one voted out, and not the one taken along by seat 0', () => {
    expect(night.seats.map((s) => [s.out, s.takenBy])).toEqual([[true, null], [true, 0], [false, null]])
    expect(film.stamped).toEqual([0])
  })

  it('keeps down only the card of the one voted out, when no scene used it', () => {
    expect(film.scenes.at(-1)!.after.up).toEqual([false, true, true, true, true, true])
  })
})
