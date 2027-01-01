// The film must tell what really happened. Random nights go through the real engine, and the film gets only what it may
// read: the cards as dealt, the events, and who went out. Then its last scene is held against the engine's final cards.
import { describe, expect, it } from 'vitest'
import { filmOf, type Film, type Night } from '../src/client/film'
import { bubblesOf, captionOf, chooser, closingOf, falseClaim } from '../src/client/film-words'
import { cardName } from '../src/client/words'
import type { Said } from '../src/game/claims'
import { acting, counted, deal, judge, randomChoice, resolveNight, type Night as Played, type NightChoice } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { ROLES, VATS, type Counted, type Role } from '../src/game/roles'
import { whatMoved } from '../src/server/views'
import { mulberry } from './rng'

/** `ours` is one of the game's own mixes. `means` is the rule of docs/rules.md, written again: the Copycat counts as the card it copied, or as Regular Crew. */
interface Round { night: Night; played: Played; film: Film; votes: (number | null)[]; ours: boolean; means: (card: Role) => Role }

const PLAIN = ROLES.filter((role): role is Counted => role !== 'copycat')

/**
 * Half the game's own mixes, half any cards at all. With `cat`, one of them is the Copycat, wherever it lands. Votes pile
 * up on two players, so somebody often goes out.
 */
function* randomRounds(count: number, cat = false): Generator<Round> {
  for (const n of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const rng = mulberry(n)
    const mixes = MIXES[n]!.filter((m) => m.cards.includes('copycat') === cat)
    const below = (k: number) => Math.floor(rng() * k)
    for (let i = 0; i < count; i++) {
      const ours = i % 2 === 0 && mixes.length > 0 // no mix for three has the Copycat
      const mix: Role[] = ours ? [...mixes[below(mixes.length)]!.cards] : Array.from({ length: n + VATS }, () => PLAIN[below(PLAIN.length)]!)
      if (cat && !ours) mix[0] = 'copycat'
      const dealt = deal(mix, n, rng)
      const seat = dealt.seats.indexOf('copycat'), target = seat < 0 ? null : (seat + 1 + below(n - 1)) % n
      const roles = acting(dealt, target)
      const played = resolveNight(dealt, roles.seats.map((role, seat): NightChoice => {
        const first = below(VATS)
        // The station never picks vats for the Psychic, but people do.
        return role === 'psychic' && rng() < 0.5 ? { kind: 'vats', vats: [first, (first + 1 + below(VATS - 1)) % VATS] } : randomChoice(roles, seat, rng)
      }), target)
      const targets = [below(n), below(n)]
      const votes = dealt.seats.map((_, seat) => { const v = rng() < 0.6 ? targets[below(2)]! : below(n); return v === seat ? null : v })
      yield roundOf(played, votes, target, ours)
    }
  }
}

/** `target` is the seat the Copycat copied. */
function roundOf(played: Played, votes: (number | null)[], target: number | null = null, ours = false): Round {
  const { seats, vats } = played.dealt
  const copied = target === null ? null : seats[target] as Counted
  const verdict = judge(counted(played.final, copied), votes)
  const night: Night = {
    seats: played.dealt.seats.map((dealt, i) => ({ dealt, out: verdict.out.includes(i), takenBy: verdict.taken?.find((t) => t.seat === i)?.by ?? null })),
    vats: { dealt: played.dealt.vats },
    events: played.events,
    ...([...seats, ...vats].includes('copycat') && { copied }), // missing in a round without it, as in the server's result
  }
  return { night, played, film: filmOf(night), votes, ours, means: (card) => (card === 'copycat' ? copied ?? 'crew' : card) }
}

const deals = (seats: Role[], vats: [Role, Role, Role]) => ({ seats, vats })
const none: NightChoice = { kind: 'none' }

const KINDS = [['', [...randomRounds(2000)]], [' with the Copycat', [...randomRounds(2000, true)]]] as const

it('the nights with the Copycat have it copy each of the eleven cards, in the first, a middle and the last seat, and lie in a vat', () => {
  const met = new Map<string, number>()
  const count = (what: string) => met.set(what, (met.get(what) ?? 0) + 1)
  for (const { night, film } of KINDS[1][1]) {
    const e = night.events[0]
    count(e?.type === 'copycat-looks' ? e.saw : 'vat')
    if (e?.type === 'copycat-looks') count(e.seat === 0 ? 'first' : e.seat === film.players - 1 ? 'last' : 'middle')
  }
  for (const what of [...PLAIN, 'vat', 'first', 'middle', 'last']) expect([what, met.get(what)! > 300]).toEqual([what, true])
  for (const { night } of KINDS[0][1]) expect([...night.seats.map((s) => s.dealt), ...night.vats.dealt]).not.toContain('copycat')
})

describe.each(KINDS)('on random nights%s', (_, rounds) => {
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

  it('puts the Copycat at the end of every line of people', () => {
    for (const { film, night } of rounds) film.scenes.slice(1, -1).forEach((s, i) => {
      const e = night.events[i]!, all = 'seats' in e ? e.seats : [e.seat]
      const cats = all.filter((seat) => film.dealt[seat] === 'copycat')
      expect(s.actors).toEqual([...all.filter((seat) => !cats.includes(seat)), ...cats])
    })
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

/** How plan 006 says what the Copycat counts as. */
const COUNTS: Record<Counted, string> = {
  monster: 'a Monster', superfan: 'the Superfan', leaver: 'the Quitter', pair: 'a Clone', psychic: 'the Psychic', thief: 'the Brain Thief',
  tech: 'the Swap Tech', chief: 'the Chief', guard: 'the Night Guard', dragger: 'the Safety Officer', crew: 'Regular Crew',
}

describe.each(KINDS)('the words, on random nights%s', (_, rounds) => {
  const withCat = rounds === KINDS[1][1]

  it('call nobody by a card they were not dealt, or did not copy', () => {
    let many = 0
    for (const { film, night } of rounds) {
      const [first] = night.events
      film.scenes.slice(1, -1).forEach((s) => {
        const [line] = captionOf(film, s, name)
        for (const [, who, role] of line.matchAll(/(\w+)(?:, | (?:was|were) dealt )(?:the|a) ([A-Z][a-z]+(?: [A-Z][a-z]+)*)/g)) {
          expect(cardName(film.dealt[NAMES.indexOf(who!)]!)).toBe(`The ${role}`)
        }
        for (const [, who, role] of line.matchAll(/(\w+) copied (the [A-Z][a-z]+(?: [A-Z][a-z]+)*)/g)) {
          expect([film.dealt[NAMES.indexOf(who!)], first!.type === 'copycat-looks' && COUNTS[first!.saw]]).toEqual(['copycat', role])
        }
        for (const [, list, role] of line.matchAll(/((?:\w+, )*\w+ and \w+) were dealt (Monster|Clone)s/g)) {
          many++
          const e = s.event!, seats = list!.split(/, | and /).map((n) => NAMES.indexOf(n))
          expect(seats.map((seat) => cardName(film.dealt[seat]!))).toEqual(seats.map(() => `The ${role}`))
          expect(seats).toEqual(e.type === 'superfan-sees' ? e.monsters : 'seats' in e ? e.seats : [])
        }
      })
    }
    expect(many > 100).toBe(withCat) // nothing moves before a meeting but what the Copycat moved
  })

  it('say "still" exactly when the card at an actor’s place has changed, and "finds out" when a Monster’s has', () => {
    let out = 0
    for (const round of rounds) {
      const lines = told(round)
      round.film.scenes.forEach((s, i) => {
        if (!s.event) return
        const gone = (seats: readonly number[]) => seats.some((seat) => s.before.cards[seat] !== seat)
        expect(lines[i]![0].includes(' still ')).toBe(gone(s.actors))
        // One of them may have lost the card that line 2 would call them by.
        if (s.shape === 'meet') expect(lines[i]![1] === null).toBe(gone(s.actors))
        if (s.event.type !== 'superfan-sees' || !s.event.monsters.length) return
        expect(lines[i]![0].includes('finds out that ')).toBe(gone(s.event.monsters))
        if (gone(s.event.monsters)) out++
      })
    }
    expect(out > 100).toBe(withCat)
  })

  it('say what the Copycat copied, and that it then does the same', () => {
    let so = 0, later = 0
    for (const round of rounds) {
      const lines = told(round), { scenes, dealt } = round.film
      scenes.forEach((s, i) => {
        const e = s.event, [line, two] = lines[i]!
        if (e?.type === 'copycat-looks') expect([line, two]).toEqual([`${name(e.seat)}, the Copycat, copies ${name(e.target)}’s card.`, `The Copycat counts as ${COUNTS[e.saw]} now.`])
        const alone = e && e.type !== 'copycat-looks' && s.actors.length === 1 && dealt[s.actors[0]!] === 'copycat'
        const next = scenes[i - 1]?.event?.type === 'copycat-looks'
        expect(line.startsWith('So ')).toBe(!!alone && next)
        expect(line.includes(' copied ')).toBe(!!alone && !next)
        if (!alone) return
        if (next) so++; else later++
        expect(line.startsWith(next ? `So ${name(s.actors[0]!)} ` : `${name(s.actors[0]!)} copied `)).toBe(true)
      })
    }
    expect([so > 1000, later > 1000]).toEqual([withCat, withCat])
  })

  it('tell news that is true: who has the card now, and who looked', () => {
    for (const round of rounds) {
      const lines = told(round)
      round.film.scenes.forEach((s, i) => {
        const [, who, card, when, looker] = lines[i]![1]?.match(/^(\w+) has (?:a |the )(.+?)(?: card)? (now|again)\.(?: (\w+) looked\.)?/) ?? []
        if (!who) return
        // "Again" is for that very kind of card, and for somebody it happened to.
        expect(when).toBe(cardName(round.film.dealt[NAMES.indexOf(who)]!) === `The ${card}` && s.event!.type !== 'guard-checks' && !s.actors.includes(NAMES.indexOf(who)) ? 'again' : 'now')
        const seat = NAMES.indexOf(who)
        expect(cardName(round.film.dealt[s.after.cards[seat]!]!).replace('The ', '')).toBe(card)
        const e = s.event!
        // Whoever takes the Copycat sees a Copycat. That they looked would say that they know what it counts as.
        expect(looker).toBe((e.type === 'thief-steals' && card !== 'Copycat' || e.type === 'guard-checks') && e.seat === seat ? who : undefined)
      })
    }
  })

  it('leave out no news: a Monster, the Quitter, the Superfan or the Safety Officer that changed places, by what it counts as', () => {
    let cats = 0
    for (const round of rounds) {
      const lines = told(round), { film, means } = round
      film.scenes.forEach((s, i) => {
        if (!s.swap) return
        const two = lines[i]![1], cards = s.raised.map((p) => film.dealt[s.after.cards[p]!]!)
        const big = cards.filter((card) => ['monster', 'leaver', 'superfan', 'dragger'].includes(means(card)))
        if (cards[0] === cards[1]) expect(two).toBe(`Two ${cardName(cards[0]!).replace('The ', '')} cards. Nobody will ever know.`)
        else expect(two !== null).toBe(big.length > 0)
        // Said of the Copycat, and of no other card.
        const said = two?.match(/the Copycat (?:now|in Vat \d)\. It counts as (.+)\.$/)
        expect(two?.includes('counts as') ?? false).toBe(!!said)
        if (!said) return
        cats++
        expect([cards.includes('copycat'), said[1]]).toEqual([true, COUNTS[means('copycat') as Counted]])
      })
    }
    expect(cats > 500).toBe(withCat)
  })

  it('never close on a Monster in every vat after a player held one, nor on anything that gives away a card still face down', () => {
    let vats = 0
    for (const round of rounds) {
      const [line] = told(round).at(-1)!
      const down = round.film.scenes.at(-1)!.after.up.includes(false)
      if (line.startsWith('Every Monster')) {
        vats++
        expect(round.film.scenes.some((s) => s.after.cards.slice(0, round.film.players).some((c) => round.means(round.film.dealt[c]!) === 'monster'))).toBe(false)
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
      const { film, played, votes, night, means } = round
      const line = told(round, chooser('LPFD', i)).at(-1)!.join(' '), seat = NAMES.findIndex((n) => new RegExp(`\\b${n}\\b`).test(line))
      const moved = whatMoved(played.events, film.players, VATS)
      const dealt = played.dealt.seats[seat]!, final = played.final.seats[seat]!, monsterAt = (v: number | null) => v !== null && means(played.final.seats[v]!) === 'monster'
      const rule = line.includes('for a while') ? 'visited' : line.startsWith('Not one of') ? 'all' : line.startsWith('Not one card') ? 'none' : line.startsWith('Only') ? 'only' : seat >= 0 && !line.startsWith('Every') ? 'woke' : 'other'
      met.add(rule)
      if (rule === 'visited') {
        expect([means(dealt), means(final)]).not.toContain('monster')
        expect(film.scenes.some((s) => means(film.dealt[s.after.cards[seat]!]!) === 'monster')).toBe(true)
        expect(played.events.some((e) => e.type === 'thief-steals' && e.seat === seat && means(e.got) === 'monster')).toBe(false) // they looked
      }
      if (rule === 'all') expect(moved.seats.every((m) => m === 'swapped')).toBe(true)
      if (rule === 'none') expect([...moved.seats, ...moved.vats].every((m) => m === 'stayed')).toBe(true)
      if (rule === 'only') { expect(votes.flatMap((v, s) => (monsterAt(v) ? [s] : []))).toEqual([seat]); expect(night.seats.some((s, k) => s.out && monsterAt(k))).toBe(false) }
      if (rule === 'woke') {
        const card = (r: Role) => cardName(r).replace('The ', '')
        expect(line).toContain(card(dealt)); expect(means(dealt)).not.toBe(means(final))
        expect(['monster', 'leaver', 'superfan']).toContain(means(final))
        if (line.includes('went to bed')) expect(line.indexOf(card(dealt))).toBeLessThan(line.lastIndexOf(card(means(final))))
      }
    })
    expect(met.size).toBe(6)
  })

  it('have one bubble in every scene of the night, two in a meeting, from the right mouth', () => {
    const heard = new Set<string>()
    for (const [i, { film }] of rounds.entries()) for (const s of film.scenes) {
      const said = bubblesOf(film, s, chooser('LPFD', i)), e = s.event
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
    expect(heard.size).toBe(withCat ? 94 : 88) // every line there is
  })

  it('tell no joke twice in one film', () => {
    const films = rounds.filter((round) => round.ours)
    expect(films.length).toBeGreaterThan(5000)
    for (const [i, { film }] of films.entries()) {
      const jokes = film.scenes.map((s) => bubblesOf(film, s, chooser('LPFD', i)).map((b) => b.text).join()).filter(Boolean)
      expect(new Set(jokes).size).toBe(jokes.length)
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

describe('with the Copycat', () => {
  /** Ann is the first seat. `target` is whom the Copycat copies. */
  const play = (seats: Role[], vats: [Role, Role, Role], choices: NightChoice[], target: number | null, votes: (number | null)[] = seats.map(() => null)) =>
    roundOf(resolveNight(deals(seats, vats), choices, target), votes, target)
  const at = (seat: number): NightChoice => ({ kind: 'player', seat })

  it('copies, acts at once, and the Monsters still meet with a card less', () => {
    // Cy copies Di, the Swap Tech, and swaps Ann's Monster with Ed's card before anybody else wakes up.
    const round = play(['monster', 'monster', 'copycat', 'tech', 'crew', 'superfan'], ['crew', 'crew', 'chief'], [none, none, { kind: 'pair', seats: [0, 4] }, { kind: 'pair', seats: [0, 1] }, none, none], 3)
    expect(round.film.scenes.map((s) => s.event?.type ?? s.shape)).toEqual(['title', 'copycat-looks', 'tech-swaps', 'monsters-meet', 'superfan-sees', 'tech-swaps', 'closing'])
    expect(round.film.scenes.map((s) => s.at / 1000)).toEqual([0, 5, 9, 16, 21, 25, 32])
    expect(told(round).slice(1, 6)).toEqual([
      ['Cy, the Copycat, copies Di’s card.', 'The Copycat counts as the Swap Tech now.'],
      ['So Cy swaps Ann’s card with Ed’s.', 'Ed has a Monster now. Nobody told Ed.'],
      ['Ann and Bo were dealt Monsters, so they still meet in the dark.', null],
      ['Fay, the Superfan, finds out that Ann and Bo were dealt Monsters.', 'They never noticed.'],
      ['Di, the Swap Tech, swaps Ann’s card with Bo’s.', 'Ann has a Monster again. Ann never knew it was gone.'],
    ])
  })

  it('turns up both cards when it copies, and moves none', () => {
    const { film } = play(['crew', 'copycat', 'chief'], ['monster', 'crew', 'crew'], [none, { kind: 'vat', vat: 0 }, { kind: 'vat', vat: 1 }], 2)
    const copies = film.scenes[1]!
    expect([copies.before.up, copies.after.up].map((up) => up.flatMap((is, card) => (is ? [card] : [])))).toEqual([[], [1, 2]])
    expect([copies.actors, copies.raised, copies.swap, copies.after.cards]).toEqual([[1], [2], false, [0, 1, 2, 3, 4, 5]])
  })

  it('does what each card does, in the words of that card', () => {
    const line = (card: Role, choice: NightChoice, no = 2) => told(play(['copycat', card, 'crew', 'crew'], ['crew', 'monster', 'crew'], [choice, card === 'thief' || card === 'psychic' ? at(2) : card === 'tech' ? { kind: 'pair', seats: [2, 3] } : card === 'chief' ? { kind: 'vat', vat: 0 } : none, none, none], 1))[no]![0]
    expect(line('psychic', at(3))).toBe('So Ann looks at Di’s card.')
    expect(line('psychic', { kind: 'vats', vats: [0, 2] })).toBe('So Ann looks in Vat 1 and Vat 3.')
    expect(line('thief', at(3))).toBe('So Ann swaps cards with Di.')
    expect(line('tech', { kind: 'pair', seats: [1, 2] })).toBe('So Ann swaps Bo’s card with Cy’s.')
    expect(line('chief', { kind: 'vat', vat: 1 })).toBe('So Ann swaps cards with Vat 2.')
    expect(line('superfan', none)).toBe('So Ann looks for the Monsters.')
    expect(line('superfan', none, 3)).toBe('Bo, the Superfan, looks for the Monsters.')
    expect(line('guard', none, 3)).toBe('Ann copied the Night Guard, so Ann checks too.')
  })

  it('looks last as a Night Guard, and still does when somebody took its card', () => {
    const lines = told(play(['copycat', 'guard', 'thief', 'crew'], ['monster', 'monster', 'crew'], [none, none, at(0), none], 1))
    expect(lines.slice(2, 5)).toEqual([
      ['Cy, the Brain Thief, swaps cards with Ann.', null], // it counts as the Night Guard, and that is no news
      ['Bo, the Night Guard, checks their own card.', null],
      ['Ann copied the Night Guard, so Ann still checks.', 'Ann has the Brain Thief now. Ann looked.'],
    ])
  })

  it('meets the Monsters and the Clones as one of them, and is found among them', () => {
    const met = play(['copycat', 'monster', 'superfan', 'crew'], ['monster', 'crew', 'crew'], [none, none, none, none], 1)
    expect(told(met).slice(1, 4)).toEqual([
      ['Ann, the Copycat, copies Bo’s card.', 'The Copycat counts as a Monster now.'],
      ['Bo and Ann meet in the dark.', 'Monsters. Both of them.'],
      ['Cy, the Superfan, finds the Monsters: Bo and Ann.', 'They never noticed.'],
    ])
    expect(told(play(['pair', 'copycat', 'pair', 'crew'], ['monster', 'monster', 'crew'], [none, none, none, none], 0))[2]).toEqual(['Ann, Cy and Bo bump into each other.', 'Clones. All three of them.'])
  })

  it('is news by what it counts as, for whoever gets it, and in a vat', () => {
    // Ann copied Bo's Monster. Cy takes the Copycat, Di gives it to Ed, and Ed's Chief puts it in Vat 1.
    const lines = told(play(['copycat', 'monster', 'thief', 'tech', 'chief'], ['crew', 'monster', 'crew'], [none, none, at(0), { kind: 'pair', seats: [2, 4] }, { kind: 'vat', vat: 0 }], 1))
    expect(lines.slice(3, 6)).toEqual([
      ['Cy, the Brain Thief, swaps cards with Ann.', 'Cy has the Copycat now. It counts as a Monster.'],
      ['Di, the Swap Tech, swaps Cy’s card with Ed’s.', 'Ed has the Copycat now. It counts as a Monster.'],
      ['Ed was dealt the Chief, so Ed still swaps with Vat 1.', 'Ed put the Copycat in Vat 1. It counts as a Monster.'],
    ])
    // Cy saw what he took, so he isn't the one who never knew.
    expect(lines.at(-1)).toEqual(['Ed had a Monster for a while.', 'Ed never knew.'])
  })

  it('doesn’t call somebody the only Monster awake beside one the Copycat has just brought up', () => {
    // Bo copies Ann's Chief and brings a Monster up out of Vat 1. Then Di, dealt the only one, opens Vat 2.
    const round = play(['chief', 'copycat', 'crew', 'monster'], ['monster', 'thief', 'crew'], [{ kind: 'vat', vat: 0 }, { kind: 'vat', vat: 0 }, none, { kind: 'vat', vat: 1 }], 0)
    const lines = told(round).map(([line]) => line)
    expect(lines).toContain('Di, the only one of you dealt a Monster, opens Vat 2.')
    expect(lines.join(' ')).not.toContain('the only Monster awake')
  })

  it('closes on who woke up with it, by what it counts as', () => {
    const closing = (target: number, round = 0) => {
      // Cy takes Ann's card. Everybody else keeps their own.
      const { film, night } = play(['copycat', 'monster', 'thief', 'leaver', 'chief'], ['crew', 'crew', 'chief'], [target === 4 ? { kind: 'vat', vat: 0 } : none, target === 1 ? none : { kind: 'vat', vat: 0 }, at(0), none, { kind: 'vat', vat: 2 }], target)
      return closingOf(film, night.seats.map((s) => ({ out: s.out, vote: null })), name, (_, list) => list[round]!)
    }
    expect(closing(1)).toEqual(['Cy went to bed as the Brain Thief.', 'Cy woke up with a Monster.'])
    expect(closing(3)).toEqual(['Cy went to bed as the Brain Thief.', 'Cy woke up with a Quitter.'])
    expect(closing(1, 2)).toEqual(['Cy’s card said Brain Thief at bedtime.', 'Read it again, Cy.'])
    // A Copycat that copied a Monster and ends with a real one never changed sides.
    const same = play(['copycat', 'monster', 'tech', 'crew', 'crew'], ['crew', 'crew', 'chief'], [none, none, { kind: 'pair', seats: [0, 1] }, none, none], 1)
    expect(told(same).at(-1)!.join(' ')).not.toMatch(/bed|Last night|card said/)
  })

  it('counts for the vote, and as a Monster among the players', () => {
    // Cy alone voted for Ann, whose Copycat copied Bo's Monster. Nobody got two votes, so nobody goes out.
    const closing = (seats: Role[], chief: NightChoice) => told(play(seats, ['crew', 'crew', 'crew'], [none, none, none, chief, none], 1, [2, 3, 0, null, null])).at(-1)
    expect(closing(['copycat', 'monster', 'crew', 'crew', 'crew'], none)).toEqual(['Not one card moved.', 'The rest was all you.'])
    expect(closing(['copycat', 'monster', 'crew', 'chief', 'crew'], { kind: 'vat', vat: 0 })).toEqual(['Only Cy voted for a Monster.', 'Nobody listened.'])
  })

  it('has no scene when it lies in a vat, and is Regular Crew for whoever takes it out', () => {
    const { film } = play(['crew', 'crew', 'chief'], ['copycat', 'crew', 'monster'], [none, none, { kind: 'vat', vat: 0 }], null)
    expect(film.scenes.map((s) => s.event?.type ?? s.shape)).toEqual(['title', 'chief-swaps', 'closing'])
    expect(film.copied).toBe(null)
    expect(captionOf(film, film.scenes[1]!, name)).toEqual(['Cy, the Chief, swaps cards with Vat 1.', null])
  })

  it('never makes more than three Monsters or three Clones meet: the board has no room for more', () => {
    for (const { cards } of Object.values(MIXES).flat()) for (const card of ['monster', 'pair']) expect(cards.filter((c) => c === card || c === 'copycat').length).toBeLessThanOrEqual(3)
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
  it('is the copy, when the Copycat owned up to its card and lied about that', () => {
    const cat = roundOf(resolveNight(deals(['dragger', 'copycat', 'monster', 'crew'], ['monster', 'chief', 'thief']), [none, none, none, none], 2), [1, 0, 0, 0], 2).film
    const says = (...more: Said[]) => falseClaim(cat, cat.scenes.at(-1)!, [{ by: 1, at: 0, says: [{ is: 'dealt', role: 'copycat' }, ...more], joke: null }], 1)
    expect([says(), says({ is: 'copied', seat: 2, role: 'chief' }), says({ is: 'copied', seat: 2, role: 'monster' })]).toEqual([null, 'chief', null])
  })
  it('is never shown beside a card that is still face down', () => {
    expect(falseClaim(film, closing, said(0, 'chief'), 0)).toBeNull()
    for (const scene of film.scenes.slice(0, -1)) expect(falseClaim(film, scene, said(1, 'chief'), 1)).toBeNull()
  })
})
