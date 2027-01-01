// No machine can cheat: the one thing no measurement would notice is a machine that peeks. And what every story of theirs
// must be, by the cards they were really dealt. Whole rounds, with the usual cards and with the Copycat.
import { describe, expect, it, vi } from 'vitest'
import { speak, vote, type Words } from '../src/bots/play'
import { nextLine, type Turn } from '../src/bots/turns'
import { lastCard, type Said } from '../src/game/claims'
import type { NightEvent } from '../src/game/engine'
import { ROLES, SIDE, type Role } from '../src/game/roles'
import type { Room } from '../src/game/round'
import { movesDue, nextMove } from '../src/server/bots'
import { phoneView, publicView, type PhoneView } from '../src/server/views'
import { copycatMixes, mixes, Table } from './helpers'
import { mulberry } from './rng'

// How long a machine thinks says nothing about where it looks, so here it thinks for a moment only.
vi.mock('../src/bots/think', async (original) => {
  const real = await original<typeof import('../src/bots/think')>()
  return { ...real, believe: (...[cards, tales, you, rng]: Parameters<typeof real.believe>) => real.believe(cards, tales, you, rng, 200) }
})

const DECKS = [['the usual cards', mixes], ['the Copycat', copycatMixes]] as const
type Decks = typeof mixes
/** Somebody's talk so far: a table of machines that has told some of its stories, or just all of them. */
function midTalk(seed: number, lines: number | 'every story', decks: Decks): Table {
  const t = new Table(1, seed, decks).fill(3 + (seed % 8)).to('talk')
  const more = (i: number) => (lines === 'every story' ? t.seats.some((s, by) => s.bot && !t.room.round!.claims.some((c) => c.by === by)) : i < lines)
  for (let i = 0; more(i); i++) { const at = nextMove(t.room); if (at === null) break; t.now = Math.max(t.now, at); t.do({ type: 'tick', moves: movesDue(t.room, t.now, t.rng) }) }
  return t
}
/** Everything this seat can't know, changed: who was dealt what, where it is now, what the others did and voted. */
function change(room: Room, seat: number, rng: () => number): Room {
  const other = structuredClone(room), r = other.round!, n = r.seats.length
  const role = (): Role => ROLES[Math.floor(rng() * ROLES.length)]!
  r.seats.forEach((_, i) => { if (i !== seat) { r.dealt.seats[i] = role(); r.picks[i] = null; r.votes[i] = (i + 1) % n } })
  r.dealt.vats = [role(), role(), role()]
  if (r.first) {
    r.first.answers = r.seats.map((_, i) => ({ kind: 'seats', seats: [(i + 1) % n] }))
    // Also for whoever holds the Copycat by now: only the one it was dealt to knows what it copied.
    if (r.dealt.seats[seat] !== 'copycat') r.first.copied = rng() < 0.2 ? null : { seat: Math.floor(rng() * n), card: one(COUNTED, rng), byStation: rng() < 0.5 }
  }
  r.night!.dealt = r.dealt
  r.night!.final = { seats: r.seats.map(role), vats: [role(), role(), role()] }
  r.night!.events = r.night!.events.flatMap((e): NightEvent[] => {
    if (!('seats' in e ? e.seats.includes(seat) : e.seat === seat)) return []
    // Its own swaps, but with other cards in them: those it never saw.
    return [e.type === 'tech-swaps' ? { ...e, cards: [role(), role()] } : e.type === 'chief-swaps' ? { ...e, got: role(), gave: role() } : e.type === 'thief-steals' ? { ...e, gave: role() } : e]
  })
  return other
}
const COUNTED = ROLES.filter((r) => r !== 'copycat')
const one = <T,>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)]!
const act = (room: Room, seat: number, turn: Turn, seed: number): { line: Words; vote: number } => {
  const view = phoneView(room, room.round!.seats[seat]!.id)
  return { line: speak(view, turn, mulberry(seed)), vote: vote(view, mulberry(seed)) }
}

describe.each(DECKS)('no machine can cheat: %s', (_, decks) => {
  it('its story, its accusation, its own-up and its vote stay the same when everything it can’t know changes', () => {
    let changed = 0, lines = 0, copies = 0
    for (let seed = 1; seed <= 24; seed++) {
      const t = midTalk(seed, seed % 9, decks), rng = mulberry(seed * 7919)
      for (const [seat, s] of t.seats.entries()) {
        if (!s.bot) continue
        const other = change(t.room, seat, rng)
        if (JSON.stringify(other.round!.night!.final) !== JSON.stringify(t.room.round!.night!.final)) changed++
        if (JSON.stringify(other.round!.first?.copied) !== JSON.stringify(t.room.round!.first?.copied)) copies++
        for (const does of ['open', 'judge'] as const) {
          const turn: Turn = { seat, does, joke: true } // and the joke is the same too
          expect(act(other, seat, turn, seed)).toEqual(act(t.room, seat, turn, seed))
          lines++
        }
      }
    }
    expect(changed, 'and the changes were real').toBeGreaterThan(90)
    expect(lines).toBeGreaterThan(180)
    if (decks === copycatMixes) expect(copies, 'what was copied too').toBeGreaterThan(60)
  }, 30_000)
  it('nor through the server: what moves, when, and what it does, with all it can’t know changed in the room', () => {
    let lines = 0, votes = 0
    for (let seed = 1; seed <= 16; seed++) {
      const rng = mulberry(seed * 104_729)
      const same = (room: Room, what: string) => {
        const at = nextMove(room)!, moves = movesDue(room, at, mulberry(seed)), who = moves[0]!.event.by
        const other = change(room, room.round!.seats.findIndex((s) => s.id === who), rng)
        expect(nextMove(other), `${what}, seed ${seed}: when`).toBe(at)
        expect(movesDue(other, at, mulberry(seed)), `${what}, seed ${seed}`).toEqual(moves)
      }
      const t = midTalk(seed, seed % 11, decks)
      if (nextMove(t.room) !== null) { same(t.room, 'a line'); lines++ }
      const v = new Table(1, seed, decks).fill(3 + (seed % 8)).to('vote')
      // One machine at a time: what the others can't know is a secret of its own.
      v.seats.forEach((s, i) => { if (s.bot) { const one = structuredClone(v.room); one.round!.done = v.seats.map((_, k) => k !== i); same(one, 'a vote'); votes++ } })
    }
    expect([lines > 10, votes > 60]).toEqual([true, true])
  })
  it('but it isn’t blind: another card or another night changes most of its lines', () => {
    let same = 0, all = 0
    for (let seed = 1; seed <= 24; seed++) {
      const t = midTalk(seed, 2, decks)
      const seat = t.seats.findIndex((s) => s.bot), view = phoneView(t.room, t.seats[seat]!.id)
      const now: PhoneView = { ...view, you: { ...view.you, dealt: view.you.dealt === 'chief' ? 'tech' : 'chief', learned: [view.you.dealt === 'chief' ? { type: 'tech-swaps', targets: [1, 2].map((x) => (seat + x) % t.seats.length) as [number, number] } : { type: 'chief-swaps', vat: 1 }] } }
      all++
      if (JSON.stringify(speak(now, { seat, does: 'open', joke: false }, mulberry(seed))) === JSON.stringify(speak(view, { seat, does: 'open', joke: false }, mulberry(seed)))) same++
    }
    expect(same / all).toBeLessThan(0.25)
  })
  it('and the same talk gives the same turns, whoever holds what', () => {
    for (let seed = 1; seed <= 12; seed++) { const t = midTalk(seed, 6, decks); expect(nextLine(publicView(change(t.room, -1, mulberry(seed))))).toEqual(nextLine(publicView(t.room))) }
  })
})

describe.each(DECKS)('the stories: %s', (_, decks) => {
  /** Every machine's first line, over many rounds, what its teller was dealt, and whether that plays for the crew. */
  const first = Array.from({ length: 60 }, (_, seed) => {
    const t = midTalk(seed + 1, 'every story', decks), r = t.room.round!
    return r.seats.flatMap((s, i) => {
      const at = r.claims.findIndex((x) => x.by === i), c = s.bot && r.claims[at], card = r.dealt.seats[i]!, copied = card === 'copycat' ? r.first!.copied! : null
      return c ? [{ says: c.says, before: r.claims.slice(0, at), card, copied, honest: SIDE[copied?.card ?? card] === 'crew', names: r.seats.length }] : []
    })
  }).flat()
  const isBad = (r: Role): boolean => r !== 'copycat' && SIDE[r] !== 'crew'
  it('never open with a card of the other side, taken or found', () => {
    expect(first.length).toBeGreaterThan(200)
    for (const { says } of first) for (const s of says) {
      if (s.is === 'dealt' || s.is === 'copied') expect(isBad(s.role)).toBe(false)
      if (s.is === 'night' && s.fact.type === 'thief-steals') expect(isBad(s.fact.got)).toBe(false)
      if (s.is === 'night' && s.fact.type === 'guard-checks') expect(isBad(s.fact.saw)).toBe(false)
    }
  })
  it('are the Copycat’s when it was dealt that card: true when it copied a crew card, and only the copy a lie when it didn’t', () => {
    const cats = first.filter((l) => l.card === 'copycat')
    for (const { says, copied, honest } of cats) {
      expect(says[0]).toEqual({ is: 'dealt', role: 'copycat' })
      if (honest) expect(says[1]).toEqual({ is: 'copied', seat: copied!.seat, role: copied!.card })
      else expect(says[1]).toMatchObject({ is: 'copied' })
    }
    // True or made up, it is the card that player said they were dealt, if they have said so. Any other would give a liar away at once.
    let spoken = 0
    for (const { says, before } of first) for (const s of says) {
      const said = s.is === 'copied' ? lastCard(before, s.seat) : null
      if (s.is === 'copied' && said && !isBad(said)) { expect(s.role).toBe(said); spoken++ }
    }
    if (decks === copycatMixes) expect(spoken).toBeGreaterThan(10)
    if (decks === copycatMixes) expect([cats.filter((l) => l.honest).length > 10, cats.filter((l) => !l.honest).length > 3, first.some((l) => l.card !== 'copycat' && l.says.some((s) => s.is === 'copied'))]).toEqual([true, true, true])
  })
  it('name the two of a swap in any order, true or made up', () => {
    const order = (honest: boolean) => new Set(first.filter((l) => l.honest === honest).flatMap((l) => l.says.flatMap((s) => (s.is === 'night' && s.fact.type === 'tech-swaps' ? [s.fact.targets[0] < s.fact.targets[1]] : []))))
    expect([order(true).size, order(false).size]).toEqual([2, 2])
  })
})
