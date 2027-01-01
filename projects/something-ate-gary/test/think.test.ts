// What the machines think and say. The one thing no measurement would notice is a machine that peeks, so that comes first.
import { describe, expect, it } from 'vitest'
import { speak, vote, type Words } from '../src/bots/play'
import { believe, talesOf } from '../src/bots/think'
import { nextLine, type Turn } from '../src/bots/turns'
import { opinion, talkIn, type Claim, type Said } from '../src/game/claims'
import type { NightEvent } from '../src/game/engine'
import { ROLES, SIDE, type Role } from '../src/game/roles'
import type { Room } from '../src/game/round'
import { movesDue, nextMove } from '../src/server/bots'
import { phoneView, publicView, type Fact, type PhoneView, type You } from '../src/server/views'
import { Table } from './helpers'
import { mulberry } from './rng'

/** Somebody's talk so far: a table of machines that has told some of its stories. */
function midTalk(seed: number, lines: number): Table {
  const t = new Table(1, seed).fill(3 + (seed % 8)).to('talk')
  for (let i = 0; i < lines; i++) { const at = nextMove(t.room); if (at === null) break; t.now = Math.max(t.now, at); t.do({ type: 'tick', moves: movesDue(t.room, t.now, t.rng) }) }
  return t
}
/** Everything this seat can't know, changed: who was dealt what, where it is now, what the others did and voted. */
function change(room: Room, seat: number, rng: () => number): Room {
  const other = structuredClone(room), r = other.round!, n = r.seats.length
  const role = (): Role => ROLES[Math.floor(rng() * ROLES.length)]!
  r.seats.forEach((_, i) => { if (i !== seat) { r.dealt.seats[i] = role(); r.picks[i] = null; r.votes[i] = (i + 1) % n } })
  r.dealt.vats = [role(), role(), role()]
  r.night!.dealt = r.dealt
  r.night!.final = { seats: r.seats.map(role), vats: [role(), role(), role()] }
  r.night!.events = r.night!.events.flatMap((e): NightEvent[] => {
    if (!('seats' in e ? e.seats.includes(seat) : e.seat === seat)) return []
    // Its own swaps, but with other cards in them: those it never saw.
    return [e.type === 'tech-swaps' ? { ...e, cards: [role(), role()] } : e.type === 'chief-swaps' ? { ...e, got: role(), gave: role() } : e.type === 'thief-steals' ? { ...e, gave: role() } : e]
  })
  return other
}
const act = (room: Room, seat: number, turn: Turn, seed: number): { line: Words; vote: number } => {
  const view = phoneView(room, room.round!.seats[seat]!.id)
  return { line: speak(view, turn, mulberry(seed)), vote: vote(view, mulberry(seed)) }
}

describe('no machine can cheat', () => {
  it('its story, its accusation, its own-up and its vote stay the same when everything it can’t know changes', () => {
    let changed = 0, lines = 0
    for (let seed = 1; seed <= 24; seed++) {
      const t = midTalk(seed, seed % 9), rng = mulberry(seed * 7919)
      for (const [seat, s] of t.seats.entries()) {
        if (!s.bot) continue
        const other = change(t.room, seat, rng)
        if (JSON.stringify(other.round!.night!.final) !== JSON.stringify(t.room.round!.night!.final)) changed++
        for (const does of ['open', 'judge'] as const) {
          const turn: Turn = { seat, does, joke: true } // and the joke is the same too
          expect(act(other, seat, turn, seed)).toEqual(act(t.room, seat, turn, seed))
          lines++
        }
      }
    }
    expect(changed, 'and the changes were real').toBeGreaterThan(90)
    expect(lines).toBeGreaterThan(180)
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
      const t = midTalk(seed, seed % 11)
      if (nextMove(t.room) !== null) { same(t.room, 'a line'); lines++ }
      const v = new Table(1, seed).fill(3 + (seed % 8)).to('vote')
      // One machine at a time: what the others can't know is a secret of its own.
      v.seats.forEach((s, i) => { if (s.bot) { const one = structuredClone(v.room); one.round!.done = v.seats.map((_, k) => k !== i); same(one, 'a vote'); votes++ } })
    }
    expect([lines > 10, votes > 60]).toEqual([true, true])
  })
  it('but it isn’t blind: another card or another night changes most of its lines', () => {
    let same = 0, all = 0
    for (let seed = 1; seed <= 24; seed++) {
      const t = midTalk(seed, 2)
      const seat = t.seats.findIndex((s) => s.bot), view = phoneView(t.room, t.seats[seat]!.id)
      const now: PhoneView = { ...view, you: { ...view.you, dealt: view.you.dealt === 'chief' ? 'tech' : 'chief', learned: [view.you.dealt === 'chief' ? { type: 'tech-swaps', targets: [1, 2].map((x) => (seat + x) % t.seats.length) as [number, number] } : { type: 'chief-swaps', vat: 1 }] } }
      all++
      if (JSON.stringify(speak(now, { seat, does: 'open', joke: false }, mulberry(seed))) === JSON.stringify(speak(view, { seat, does: 'open', joke: false }, mulberry(seed)))) same++
    }
    expect(same / all).toBeLessThan(0.25)
  })
  it('and the same talk gives the same turns, whoever holds what', () => {
    for (let seed = 1; seed <= 12; seed++) { const t = midTalk(seed, 6); expect(nextLine(publicView(change(t.room, -1, mulberry(seed))))).toEqual(nextLine(publicView(t.room))) }
  })
})

// --- Tables laid out by hand --------------------------------------------------------------------

const NAMES = ['Ann', 'Vic', 'Decaf', 'Chirp', 'Toner']
/** What the phone of `me` shows in the talk. Seats 2 and up are machines. */
function seen(cards: Role[], me: number, dealt: Role, learned: Fact[], claims: [by: number, ...says: Said[]][]): PhoneView {
  const you: You = { id: `p${me}`, seat: me, dealt, question: null, pick: null, learned, vote: null, done: false }
  const count = (role: Role) => cards.filter((c) => c === role).length
  return {
    code: 'BCDF', phase: 'talk', phaseNo: 4, startedAt: 0, endsAt: 300_000, pausedAt: null, talkMinutes: 5, captain: 'p0', result: null, you,
    players: NAMES.slice(0, cards.length - 3).map((name, seat) => ({ id: `p${seat}`, name, badge: seat + 1, connected: true, seat, ...(seat > 1 ? { bot: name.toLowerCase() } : {}) })),
    mix: ROLES.flatMap((role) => (count(role) ? [{ role, count: count(role) }] : [])),
    claims: claims.map(([by, ...says], i): Claim => ({ by, at: 20_000 + i * 10_000, says, joke: null })),
  }
}
const dealt = (role: Role): Said => ({ is: 'dealt', role }), night = (fact: Fact): Said => ({ is: 'night', fact })
const took = (target: number, got: Role): Said => night({ type: 'thief-steals', target, got })
const many = <T,>(n: number, f: (rng: () => number) => T): T[] => Array.from({ length: n }, (_, i) => f(mulberry(i * 101 + 7)))
const judges = (v: PhoneView) => many(40, (rng) => speak(v, { seat: v.you.seat!, does: 'judge', joke: false }, rng).says)
const MIX: Role[] = ['monster', 'monster', 'psychic', 'thief', 'tech', 'crew', 'crew', 'crew']

describe('the stories', () => {
  /** Every machine's first line, over many rounds, and whether its teller was dealt a crew card. */
  const first = Array.from({ length: 60 }, (_, seed) => {
    const t = midTalk(seed + 1, 30), r = t.room.round!
    return r.seats.flatMap((s, i) => { const c = s.bot && r.claims.find((x) => x.by === i); return c ? [{ says: c.says, honest: SIDE[r.dealt.seats[i]!] === 'crew', names: r.seats.length }] : [] })
  }).flat()
  it('never open with a card of the other side, taken or found', () => {
    expect(first.length).toBeGreaterThan(200)
    for (const { says } of first) for (const s of says) {
      if (s.is === 'dealt') expect(SIDE[s.role]).toBe('crew')
      if (s.is === 'night' && s.fact.type === 'thief-steals') expect(SIDE[s.fact.got]).toBe('crew')
      if (s.is === 'night' && s.fact.type === 'guard-checks') expect(SIDE[s.fact.saw]).toBe('crew')
    }
  })
  it('name the two of a swap in any order, true or made up', () => {
    const order = (honest: boolean) => new Set(first.filter((l) => l.honest === honest).flatMap((l) => l.says.flatMap((s) => (s.is === 'night' && s.fact.type === 'tech-swaps' ? [s.fact.targets[0] < s.fact.targets[1]] : []))))
    expect([order(true).size, order(false).size]).toEqual([2, 2])
  })
})

describe('owning up', () => {
  const stole: [number, ...Said[]] = [0, dealt('thief'), took(2, 'crew')]
  const view = (...more: [number, ...Said[]][]) => seen(MIX, 2, 'monster', [{ type: 'monsters-meet', others: [3] }], [[2, dealt('crew')], [3, dealt('crew')], [4, dealt('tech'), night({ type: 'tech-swaps', targets: [0, 1] })], ...more])
  it('happens when somebody says, once, that they took its card', () => {
    const all = judges(view(stole))
    expect(all.filter((s) => s.some((x) => x.is === 'taken')).length).toBeGreaterThan(10)
    expect(all.find((s) => s.some((x) => x.is === 'taken'))).toEqual([dealt('monster'), { is: 'taken', seat: 0, how: 'stole' }])
  })
  it('never to somebody who told another machine something else first', () => {
    for (const s of judges(view([0, dealt('thief'), took(3, 'crew')], stole))) expect(s.some((x) => x.is === 'taken')).toBe(false)
  })
  it('never while more players claim that card than there are, never twice, and never without a name', () => {
    for (const v of [view(stole, [1, dealt('thief')]), view(), view(stole, [2, dealt('monster'), { is: 'taken', seat: 0, how: 'stole' }])]) for (const s of judges(v)) expect(s.some((x) => x.is === 'taken')).toBe(false)
  })
})

describe('whom it goes for', () => {
  it('a Superfan with no Monster about never says "nobody", and never votes for the next seat', () => {
    const v = seen(['monster', 'superfan', 'psychic', 'chief', 'crew', 'crew', 'crew', 'crew'], 2, 'superfan', [{ type: 'superfan-sees', monsters: [] }], [[3, dealt('crew')], [2, dealt('crew')], [4, dealt('chief'), night({ type: 'chief-swaps', vat: 1 })]])
    for (const says of judges(v)) expect(says[0]!.is).toBe('suspect')
    for (const whom of many(40, (rng) => vote(v, rng))) expect(whom).not.toBe(3)
  })
  it('a Monster with a friend aboard doesn’t name the friend, or a likely Quitter', () => {
    const cards: Role[] = ['monster', 'monster', 'leaver', 'psychic', 'thief', 'crew', 'crew', 'crew']
    const v = seen(cards, 2, 'monster', [{ type: 'monsters-meet', others: [3] }], [[2, dealt('crew')], [3, dealt('crew')], [4, dealt('psychic'), night({ type: 'psychic-player', target: 0, saw: 'leaver' })]])
    const named = judges(v).flatMap((says) => says.flatMap((s) => (s.is === 'suspect' ? [s.seat] : [])))
    expect(named.length).toBeGreaterThan(20)
    expect(named.filter((s) => s === 3 || s === 0).length / named.length).toBeLessThan(0.1)
  })
  it('votes as it last spoke, also when it changed its mind, unless somebody has claimed a card since', () => {
    const base: [number, ...Said[]][] = [[2, dealt('crew')], [3, dealt('crew')], [4, dealt('thief'), took(3, 'crew')]]
    const accuse = (seat: number): [number, ...Said[]] => [2, { is: 'suspect', seat, why: null }]
    const v = (...more: [number, ...Said[]][]) => seen(MIX, 2, 'crew', [], [...base, ...more])
    expect(new Set(many(20, (rng) => vote(v(accuse(4)), rng)))).toEqual(new Set([4]))
    expect(new Set(many(20, (rng) => vote(v(accuse(4), [2, { is: 'nobody' }]), rng))), 'nobody: the next seat').toEqual(new Set([3]))
    expect(new Set(many(40, (rng) => vote(v(accuse(4), [0, dealt('psychic'), night({ type: 'psychic-player', target: 1, saw: 'monster' })]), rng))).has(1)).toBe(true)
  })
  it('when everybody wants nobody out, nobody has two votes, at every size', () => {
    for (let n = 3; n <= 10; n++) {
      const t = new Table(1, n).fill(n).to('talk')
      t.room.round!.claims = t.seats.map((_, by) => ({ by, at: 20_000 + by, says: [{ is: 'nobody' }], joke: null }))
      const votes = t.seats.map((s, i) => (s.bot ? vote(phoneView(t.room, s.id), mulberry(n)) : (i + 1) % n))
      expect(new Set(votes).size).toBe(n)
    }
  })
})

describe('what it believes', () => {
  it('keeps what it knows for certain, and never runs out of deals when somebody slips', () => {
    // Two Psychics, and both can't be right. One of them may simply be wrong.
    const v = seen(MIX, 2, 'monster', [{ type: 'monsters-meet', others: [3] }], [[0, dealt('psychic'), night({ type: 'psychic-player', target: 3, saw: 'crew' })], [1, dealt('psychic')], [4, dealt('thief'), took(0, 'tech')]])
    const talk = talkIn(v), mind = believe(talk.cards, talesOf(talk), v.you, mulberry(3))
    expect(mind.selfMonster, 'nobody claims to have moved its card, but there is a Swap Tech').toBeGreaterThan(0.6)
    for (const x of [...mind.monster, ...mind.win, mind.nobody]) expect(Number.isFinite(x)).toBe(true)
    expect(mind.monster.reduce((a, b) => a + b, 0)).toBeCloseTo(2, 5)
  })
  it('takes nobody for the later one because they said the same again', () => {
    const say = (by: number, role: Role): Claim => ({ by, at: 20_000, says: [{ is: 'dealt', role }], joke: null }), names = ['Ann', 'Bo', 'Cy']
    const order = (...claims: Claim[]) => talesOf({ claims, names, cards: ['chief', 'crew', 'monster', 'crew', 'crew', 'monster'] }).map((t) => t?.order ?? null)
    expect(order(say(0, 'chief'), say(1, 'chief'))).toEqual(order(say(0, 'chief'), say(1, 'chief'), say(0, 'chief')))
    expect(order(say(0, 'chief'), say(1, 'chief'), say(0, 'crew'), say(0, 'chief'))).toEqual([3, 1, null])
  })
  it('thinks little of whoever told two stories', () => {
    const at = (claims: [number, ...Said[]][]) => { const v = seen(MIX, 2, 'crew', [], claims), t = talkIn(v); return believe(t.cards, talesOf(t), v.you, mulberry(5)).monster[1]! }
    const look = night({ type: 'psychic-player', target: 1, saw: 'monster' })
    const silent = at([]), told = at([[0, dealt('psychic'), look]]), again = at([[0, dealt('crew')], [0, dealt('psychic'), look]])
    expect(told).toBeGreaterThan(silent + 0.15)
    expect(Math.abs(again - silent), 'a second story moves nobody').toBeLessThan(0.1)
    expect(opinion([], 0)).toBeNull()
  })
})
