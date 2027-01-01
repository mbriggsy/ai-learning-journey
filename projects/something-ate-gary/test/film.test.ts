// The film must tell what really happened. Random nights go through the real engine, and the film gets only what it may
// read: the cards as dealt, the events, and who went out. Then its last scene is held against the engine's final cards.
import { describe, expect, it } from 'vitest'
import { filmOf, type Film, type Night } from '../src/client/film'
import { bubblesOf, captionOf, chooser, closingOf, falseClaim } from '../src/client/film-words'
import { cardName } from '../src/client/words'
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

  it('raises the very cards the event is about', () => {
    for (const { film } of rounds) for (const s of film.scenes) {
      const e = s.event
      // The mirror in the corridor has a Monster in it.
      if (e?.type === 'superfan-sees') expect(s.room === 'corridor').toBe(e.monsters.length > 0)
      if (!e || !s.raised.length) continue
      const about = 'saw' in e ? [e.saw].flat() : e.type === 'tech-swaps' ? e.cards : e.type === 'thief-steals' || e.type === 'chief-swaps' ? [e.gave, e.got] : []
      expect(s.raised.map((p) => film.dealt[s.before.cards[p]!])).toEqual(about)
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

const NAMES = ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Fay', 'Gus', 'Hal', 'Ida', 'Jo']
const name = (seat: number) => NAMES[seat]!
/** Everything the board says in the film, scene by scene. */
const told = ({ film, night, votes }: Round, choose = chooser('LPFD', 1)) => film.scenes.map((s) => (s.shape === 'closing'
  ? closingOf(film, night.seats.map((seat, i) => ({ out: seat.out, vote: votes[i]! })), name, choose) : captionOf(film, s, name)))

describe('the words, on random nights', () => {
  const rounds = [...randomRounds(2000)]

  it('call nobody by a card they were not dealt', () => {
    for (const round of rounds) {
      for (const line of told(round).flat()) {
        for (const [, who, role] of line?.matchAll(/(\w+)(?:, | was dealt )the ([A-Z][a-z]+(?: [A-Z][a-z]+)*),/g) ?? []) {
          expect(cardName(round.film.dealt[NAMES.indexOf(who!)]!)).toBe(`The ${role}`)
        }
      }
    }
  })

  it('say "still" exactly when the card at the actor’s place has changed', () => {
    for (const round of rounds) {
      const lines = told(round)
      round.film.scenes.forEach((s, i) => {
        if (s.event && s.actors.length === 1) expect(lines[i]![0].includes(' still ')).toBe(s.before.cards[s.actors[0]!] !== s.actors[0])
      })
    }
  })

  it('tell news that is true: who has the card now, and who looked', () => {
    for (const round of rounds) {
      const lines = told(round)
      round.film.scenes.forEach((s, i) => {
        const [, who, card, looker] = lines[i]![1]?.match(/^(\w+) has (?:a |the )(.+?)(?: card)? now\.(?: (\w+) looked\.)?/) ?? []
        if (!who) return
        const seat = NAMES.indexOf(who)
        expect(cardName(round.film.dealt[s.after.cards[seat]!]!).replace('The ', '')).toBe(card)
        const e = s.event!
        expect(looker).toBe((e.type === 'thief-steals' || e.type === 'guard-checks') && e.seat === seat ? who : undefined)
      })
    }
  })

  it('never close on a Monster in every vat after a player held one, nor on anything that gives away a card still face down', () => {
    let vats = 0
    for (const round of rounds) {
      const [line] = told(round).at(-1)!
      const down = round.film.scenes.at(-1)!.after.up.includes(false)
      if (line.startsWith('Every Monster')) {
        vats++
        expect(round.film.scenes.some((s) => s.after.cards.slice(0, round.film.players).some((c) => round.film.dealt[c] === 'monster'))).toBe(false)
      }
      if (down) expect(line).not.toMatch(/^Every Monster|^Only /)
    }
    expect(vats).toBeGreaterThan(20)
  })

  it('say who was looked at, which vat was opened, and who was voted out', () => {
    for (const round of rounds) {
      const lines = told(round), { film, night } = round
      film.scenes.forEach((s, i) => {
        const [line] = lines[i]!, e = s.event
        if (s.shape === 'title') { if (film.stamped.length < 4) for (const seat of film.stamped) expect(line).toContain(name(seat)) }
        if (e?.type === 'psychic-player') expect(line).toMatch(new RegExp(`${name(e.target)}’s card.$`))
        if (e?.type === 'psychic-vats') expect(line).toMatch(new RegExp(`Vat ${e.vats[0] + 1} and Vat ${e.vats[1] + 1}.$`))
        if (e?.type === 'monster-looks') expect(line).toMatch(new RegExp(`Vat ${e.vat + 1}.$`))
        if (e?.type === 'pair-meets' && e.seats.length < 2) expect(lines[i]![1]).toBe(night.vats.dealt.includes('pair') ? 'The other one was dealt to a vat.' : 'And finds nobody.')
      })
    }
  })

  it('close on something that happened', () => {
    const met = new Set<string>()
    rounds.forEach((round, i) => {
      const { film, played, votes, night } = round
      const line = told(round, chooser('LPFD', i)).at(-1)!.join(' '), seat = NAMES.findIndex((n) => new RegExp(`\\b${n}\\b`).test(line))
      const moved = whatMoved(played.events, film.players, VATS)
      const dealt = played.dealt.seats[seat]!, final = played.final.seats[seat]!, monsterAt = (v: number | null) => v !== null && played.final.seats[v] === 'monster'
      const rule = line.includes('for a while') ? 'visited' : line.startsWith('Not one of') ? 'all' : line.startsWith('Not one card') ? 'none' : line.startsWith('Only') ? 'only' : seat >= 0 && !line.startsWith('Every') ? 'woke' : 'other'
      met.add(rule)
      if (rule === 'visited') { expect([dealt, final]).not.toContain('monster'); expect(film.scenes.some((s) => film.dealt[s.after.cards[seat]!] === 'monster')).toBe(true) }
      if (rule === 'all') expect(moved.seats.every((m) => m === 'swapped')).toBe(true)
      if (rule === 'none') expect([...moved.seats, ...moved.vats].every((m) => m === 'stayed')).toBe(true)
      if (rule === 'only') { expect(votes.flatMap((v, s) => (monsterAt(v) ? [s] : []))).toEqual([seat]); expect(night.seats.some((s, k) => s.out && monsterAt(k))).toBe(false) }
      if (rule === 'woke') {
        const card = (r: Role) => cardName(r).replace('The ', '')
        expect(line).toContain(card(dealt)); expect(dealt).not.toBe(final)
        if (line.includes('went to bed')) expect(line.indexOf(card(dealt))).toBeLessThan(line.lastIndexOf(card(final)))
      }
    })
    expect(met.size).toBe(6)
  })

  it('have one bubble in every scene of the night, two in a meeting, from the right mouth', () => {
    const heard = new Set<string>()
    for (const [i, { film }] of rounds.entries()) for (const s of film.scenes) {
      const said = bubblesOf(s, chooser('LPFD', i)), e = s.event
      for (const b of said) heard.add(b.text)
      expect(said.map((b) => b.text).every(Boolean)).toBe(true)
      expect(said.length).toBe(!e ? 0 : s.shape === 'meet' ? 2 : 1)
      // Six lines belong to whoever it happens to: the sleeper, and the helmet in the chair.
      if (s.shape === 'meet') expect(said.map((b) => b.place)).toEqual(s.actors.slice(0, 2))
      else for (const { place, text } of said) {
        if (/five more minutes|good brain|tuesday|turned me around|taller|tickles/i.test(text)) expect([s.raised.includes(place), s.actors.includes(place), place < film.players]).toEqual([true, false, true])
        else expect(place).toBe(s.actors[0])
      }
      if (e?.type === 'thief-steals') expect(/bites|growled|return this/.test(said[0]!.text)).toBe(e.got === 'monster')
      if (e?.type === 'guard-checks') expect(/not my card|Who is this|not me\./.test(said[0]!.text)).toBe(s.before.cards[e.seat] !== e.seat)
      if (e?.type === 'monster-looks') expect(/There you are|handsome|one more/.test(said[0]!.text)).toBe(e.saw === 'monster')
    }
    expect(heard.size).toBe(88) // every line there is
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

  it('is told in these words', () => {
    expect(told(roundOf(played, [3, 3, 3, 1, 3]))).toEqual([
      ['You voted Di out. But who is Di now?', null],
      ['Ann, the only Monster awake, opens Vat 1.', null],
      ['Bo, the Brain Thief, swaps cards with Ann.', 'Bo has a Monster now. Bo looked.'],
      ['Cy, the Swap Tech, swaps Bo’s card with Di’s.', 'Di has a Monster now. Nobody told Di.'],
      ['Di was dealt the Chief, so Di still swaps with Vat 2.', 'Di put a Monster in Vat 2. Di didn’t look.'],
      ['Ed, the Night Guard, checks their own card.', null],
      ['Di had a Monster for a while.', 'Di never knew.'],
    ])
  })

  it('carries Ann’s Monster to Bo, to Di, and into Vat 2', () => {
    expect(film.scenes.map((s) => s.after.cards.indexOf(0))).toEqual([0, 0, 1, 3, 6, 6, 6])
    expect(film.stamped).toEqual([3])
  })
})

describe('single lines', () => {
  const tell = (seats: Role[], vats: [Role, Role, Role], choices: NightChoice[], votes: (number | null)[] = seats.map(() => null)) => told(roundOf(resolveNight(deals(seats, vats), choices), votes))

  it('the Superfan finds nobody, one, or several', () => {
    const line = (seats: Role[], choices: NightChoice[]) => tell(seats, ['monster', 'crew', 'crew'], choices).find(([l]) => l.includes('Superfan'))
    expect(line(['superfan', 'crew', 'crew'], [none, none, none])).toEqual(['Ann, the Superfan, looks for the Monsters.', 'None of you was dealt one. Sad.'])
    expect(line(['superfan', 'monster', 'crew'], [none, { kind: 'vat', vat: 0 }, none])).toEqual(['Ann, the Superfan, finds a Monster: Bo.', 'Bo never noticed.'])
    expect(line(['superfan', 'monster', 'monster'], [none, none, none])).toEqual(['Ann, the Superfan, finds the Monsters: Bo and Cy.', 'They never noticed.'])
  })

  it('a Monster that comes home to somebody who slept through all of it', () => {
    const lines = tell(['tech', 'thief', 'crew', 'monster', 'crew'], ['chief', 'superfan', 'monster'], [{ kind: 'pair', seats: [1, 3] }, { kind: 'player', seat: 3 }, none, { kind: 'vat', vat: 0 }, none])
    expect(lines.map(([, two]) => two)).toContain('Di has a Monster again. Di never knew it was gone.')
  })

  it('two cards that look the same', () => {
    expect(tell(['tech', 'crew', 'crew'], ['monster', 'monster', 'chief'], [{ kind: 'pair', seats: [1, 2] }, none, none])[1]![1]).toBe('Two Regular Crew cards. Nobody will ever know.')
  })

  it('the Night Guard finds a card that isn’t theirs', () => {
    expect(tell(['guard', 'tech', 'crew'], ['monster', 'monster', 'chief'], [none, { kind: 'pair', seats: [0, 2] }, none])[2]).toEqual(['Ann was dealt the Night Guard, so Ann still checks.', 'Ann has a Regular Crew card now. Ann looked.'])
  })

  it('the Chief takes a Monster out of a vat, and the closing says who has it', () => {
    expect(tell(['chief', 'crew', 'crew'], ['monster', 'monster', 'thief'], [{ kind: 'vat', vat: 0 }, none, none]).at(-1)!.join(' ')).toContain('Ann')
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

describe('what somebody said they were', () => {
  const said = (by: number, ...roles: Role[]) => roles.map((role, i) => ({ by, at: i * 1000, says: [{ is: 'dealt' as const, role }], joke: null }))
  // Seat 0 is voted out with the Safety Officer, which no scene used. Seats 1 and 2 are Regular Crew.
  const { film } = roundOf(resolveNight(deals(['dragger', 'crew', 'crew'], ['monster', 'monster', 'thief']), [none, none, none]), [1, 0, 0])
  const closing = film.scenes.at(-1)!

  it('is shown when it was false, and the last word counts', () => {
    const strip = (...roles: Role[]) => falseClaim(film, closing, said(1, ...roles), 1)
    expect([strip(), strip('crew'), strip('chief'), strip('crew', 'chief'), strip('chief', 'crew')]).toEqual([null, null, 'chief', 'chief', null])
    expect(falseClaim(film, closing, said(1, 'chief'), 2)).toBeNull()
  })
  it('is never shown beside a card that is still face down', () => {
    expect(falseClaim(film, closing, said(0, 'chief'), 0)).toBeNull()
    for (const scene of film.scenes.slice(0, -1)) expect(falseClaim(film, scene, said(1, 'chief'), 1)).toBeNull()
  })
})
