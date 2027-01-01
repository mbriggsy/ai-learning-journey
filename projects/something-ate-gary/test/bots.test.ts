// Whose turn it is, and when. Everything here must follow from what everybody can see.
import { describe, expect, it, vi } from 'vitest'
import { PACE, momentOf, nextLine, nothingToAdd } from '../src/bots/turns'
import { talkIn, type Said } from '../src/game/claims'
import { nextDeadline, step, type Room } from '../src/game/round'
import { ROLES } from '../src/game/roles'
import { goesUp, READING } from '../src/game/said'
import { movesDue, nextMove } from '../src/server/bots'
import { publicView } from '../src/server/views'
import { copycatMixes, mixes, Table } from './helpers'
import { mulberry } from './rng'

// These rounds are about turns, so the thinking is short. What the machines think is in think.test.ts.
vi.mock('../src/bots/think', async (original) => {
  const real = await original<typeof import('../src/bots/think')>()
  return { ...real, believe: (...[cards, tales, you, rng]: Parameters<typeof real.believe>) => real.believe(cards, tales, you, rng, 60) }
})

interface Tap { at: number; by: string; says: Said[] }
/** Play the talk out on its own clock: the machines on time, and these taps. */
function playTalk(t: Table, taps: Tap[] = [], minutes: 3 | 5 | 7 = 5): Table {
  t.room.talkMinutes = minutes
  t.to('talk')
  const list = [...taps].sort((a, b) => a.at - b.at), start = t.room.startedAt
  while (t.room.phase === 'talk') {
    const machine = nextMove(t.room) ?? Infinity, tap = list[0] ? start + list[0].at : Infinity
    t.now = Math.max(t.now, Math.min(machine, tap, nextDeadline(t.room)!))
    if (tap <= t.now) { const { by, says } = list.shift()!; t.do({ type: 'say', by, phaseNo: t.room.phaseNo, says }); continue }
    t.do({ type: 'tick', moves: movesDue(t.room, t.now, t.rng) })
  }
  return t
}
const table = (people: number, players: number, seed: number) => new Table(people, seed).fill(players)
const claims = (t: Table) => t.room.round!.claims
const bots = (t: Table) => t.seats.flatMap((s, i) => (s.bot ? [i] : []))
const nobody: Said[] = [{ is: 'nobody' }]

describe('the talk of the machines', () => {
  it('keeps its hours and lets every machine tell its story, in every length of talk at every size', () => {
    for (const minutes of [3, 5, 7] as const) for (const people of [1, 2, 3]) for (let n = Math.max(3, people + 1); n <= 10; n++) {
      const t = playTalk(table(people, n, n * 31 + people), [], minutes)
      const end = minutes * 60_000, lines = claims(t), up = goesUp({ claims: lines, names: t.seats.map((s) => s.name), cards: t.room.round!.mix })
      for (const [i, c] of lines.entries()) {
        expect(c.at).toBeGreaterThanOrEqual(READING.from)
        expect(c.at).toBeLessThanOrEqual(end - PACE.hush)
        if (i) expect(c.at, 'never over a line that is still being read').toBeGreaterThanOrEqual(up[i - 1]!.until)
      }
      expect(new Set(lines.map((c) => c.by)).size).toBe(n - people)
      // Nobody is asked the same twice, and three or more are asked together.
      const asks = lines.flatMap((c) => c.says).filter((s) => s.is === 'ask').map((s) => `${s.seat} ${s.about}`)
      expect(new Set(asks).size).toBe(asks.length)
      expect(asks.every((a) => a.startsWith('null') === people > 2)).toBe(true)
      expect(asks.length).toBeGreaterThan(0)
    }
  })
  it('says no more than ten opinions once all have told their story, and two each', () => {
    for (let n = 3; n <= 10; n++) {
      const t = playTalk(table(1, n, n), [], 7), lines = claims(t)
      const told = Math.max(...bots(t).map((b) => lines.findIndex((c) => c.by === b)))
      const opinions = lines.slice(told + 1).filter((c) => !c.says.some((s) => s.is === 'ask' || s.is === 'reply'))
      const most = Math.min(PACE.opinions, PACE.each * (n - 1))
      expect(opinions.length).toBeLessThanOrEqual(most)
      expect(opinions.length, 'the last one may not be said, or somebody would speak twice running').toBeGreaterThanOrEqual(most - 1)
      for (const [i, c] of lines.entries()) if (i && n > 3) expect(c.by === lines[i - 1]!.by && opinions.includes(c)).toBe(false)
      for (const b of bots(t)) expect(opinions.filter((c) => c.by === b).length).toBeLessThanOrEqual(PACE.each)
    }
  })
  it('answers everybody, four seconds after the tap at the earliest, from the machine they named', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const t = table(2, 3 + (seed % 8), seed).to('deal')
      if (bots(t).length < 2) continue
      const named = bots(t)[seed % bots(t).length]!
      playTalk(t, [{ at: 60_000, by: 'p0', says: [{ is: 'suspect', seat: named, why: null }] }, { at: 62_000 + seed * 50, by: 'p1', says: nobody }])
      const lines = claims(t)
      for (const [seat, tap] of [[0, 60_000], [1, 62_000 + seed * 50]] as const) {
        const replies = lines.filter((c) => c.says.some((s) => s.is === 'reply' && s.seat === seat))
        expect(replies).toHaveLength(1)
        expect(replies[0]!.at - tap).toBeGreaterThanOrEqual(PACE.answer)
        if (seat === 0 && lines.findIndex((c) => c.by === named) < lines.findIndex((c) => c.by === 0)) expect(replies[0]!.by).toBe(named)
      }
    }
  })
  it('lets a short claim stand for four seconds too, when the board is free', () => {
    const t = playTalk(table(1, 3, 5), [{ at: 250_000, by: 'p0', says: [{ is: 'suspect', seat: 1, why: null }] }])
    const reply = claims(t).find((c) => c.says.some((s) => s.is === 'reply'))!
    expect(reply.at).toBe(250_000 + PACE.answer)
  })
  it('hears every story also when somebody claims early in a short talk with nine machines', () => {
    const t = playTalk(table(1, 10, 4), [{ at: 9_000, by: 'p0', says: [{ is: 'dealt', role: 'monster' }] }], 3)
    const lines = claims(t), up = goesUp({ claims: lines, names: t.seats.map((s) => s.name), cards: t.room.round!.mix })
    expect([lines[0]!.by, up[0]!.from]).toEqual([0, READING.from])
    expect(lines[1]!.at, 'and the first machine waits until it has been read').toBeGreaterThanOrEqual(up[0]!.until)
    expect(new Set(lines.map((c) => c.by)).size).toBe(10)
  })
  it('puts one story before the first answer, and one between two answers until all are told', () => {
    const t = playTalk(table(2, 9, 12), [0, 1, 2, 3].map((i) => ({ at: 15_000 + i * 9_000, by: `p${i % 2}`, says: nobody })))
    const lines = claims(t).filter((c) => bots(t).includes(c.by)), isReply = (i: number) => lines[i]!.says.some((s) => s.is === 'reply')
    expect(isReply(0)).toBe(false)
    const told = Math.max(...bots(t).map((b) => lines.findIndex((c) => c.by === b)))
    for (let i = 1; i < told; i++) expect(isReply(i) && isReply(i - 1)).toBe(false)
  })
  it('says when it has nothing to add, not while a line is being read, and takes it back when somebody speaks', () => {
    const t = table(1, 4, 2).to('talk')
    while (nextLine(publicView(t.room)) !== 'done') { t.now = nextMove(t.room)!; t.do({ type: 'tick', moves: movesDue(t.room, t.now, t.rng) }) }
    const last = goesUp(talkIn(publicView(t.room))).at(-1)!.until
    expect([nothingToAdd(publicView(t.room), t.room.startedAt + last - 1), nothingToAdd(publicView(t.room), t.room.startedAt + last)]).toEqual([false, true])
    expect(nextMove(t.room)).toBeNull()
    t.now = t.room.startedAt + last + 1_000
    t.do({ type: 'say', by: 'p0', phaseNo: t.room.phaseNo, says: nobody })
    expect(nothingToAdd(publicView(t.room), t.now + 20_000)).toBe(false)
    expect(nextMove(t.room)).toBeGreaterThan(t.now)
  })
  it('has nothing to say at a table of people, in a pause, or in any other phase', () => {
    expect(nextMove(new Table(5).to('talk').room)).toBeNull()
    const t = table(1, 5, 1).to('talk')
    t.now += 1_000
    t.do({ type: 'pause', by: 'p0', phaseNo: t.room.phaseNo })
    expect(nextMove(t.room)).toBeNull()
    expect(nextMove(t.to('result').room)).toBeNull()
  })
})

describe('who moves and when gives nothing away', () => {
  /** Everything that isn't for everybody, changed: cards, picks, votes, who is done, what was learned. */
  function scramble(room: Room, rng: () => number): Room {
    const other = structuredClone(room), r = other.round!
    const role = () => ROLES[Math.floor(rng() * ROLES.length)]!
    r.dealt = { seats: r.seats.map(role), vats: [role(), role(), role()] }
    r.picks = r.seats.map(() => null)
    r.votes = r.seats.map(() => null)
    if (r.first) { r.first.answers = r.seats.map(() => null); r.first.copied = rng() < 0.2 ? null : { seat: Math.floor(rng() * r.seats.length), card: 'crew', byStation: false } }
    if (r.night) r.night = { dealt: r.dealt, final: { seats: r.seats.map(role), vats: [role(), role(), role()] }, events: [] }
    return other
  }
  it('the same order and the same moments, whatever anybody holds', () => {
    let lines = 0
    for (let seed = 1; seed <= 60; seed++) {
      // Every second round has the Copycat on its card list.
      const t = new Table(1 + (seed % 2), seed, seed % 4 < 2 ? mixes : copycatMixes).fill(4 + (seed % 7)).to('talk'), rng = mulberry(seed * 977)
      for (let i = 0; i < 25; i++) {
        const next = nextLine(publicView(t.room))
        expect(nextLine(publicView(scramble(t.room, rng)))).toEqual(next)
        if (!next || next === 'done') break
        lines++
        t.now = t.room.startedAt + next.at
        t.do({ type: 'tick', moves: movesDue(t.room, t.now, t.rng) })
      }
    }
    expect(lines).toBeGreaterThan(600)
  })
  it('a moment inside each phase that is no machine’s own: it changes from round to round', () => {
    for (const [phase, from, to] of [['deal', 1_500, 5_000], ['copy', 3_000, 11_000], ['night', 3_000, 11_000], ['vote', 2_000, 4_500]] as const) {
      const all = Array.from({ length: 400 }, (_, i) => momentOf({ code: 'BCDF', phaseNo: i }, phase, 3))
      expect(Math.min(...all)).toBeGreaterThanOrEqual(from)
      expect(Math.max(...all)).toBeLessThanOrEqual(to)
      expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan((to - from) * 0.9)
    }
  })
  it('every machine answers both questions of a night with the Copycat, each at a time of its own, whoever it is', () => {
    let cats = 0
    for (let seed = 1; seed <= 20; seed++) {
      const t = new Table(1, seed, copycatMixes).fill(4 + (seed % 7)).to('copy'), other = scramble(t.room, mulberry(seed))
      const moments = (room: Room) => bots(t).map((b) => momentOf(room, 'copy', b))
      expect(moments(other)).toEqual(moments(t.room))
      const answered = () => bots(t).every((b) => t.room.round!.picks[b] !== null)
      for (const phase of ['copy', 'night'] as const) {
        t.to(phase)
        expect(answered()).toBe(false)
        // The plug is pulled between the two: the room comes back from what was saved.
        t.room = structuredClone(t.room)
        while (nextMove(t.room) !== null && t.room.phase === phase) {
          t.now = nextMove(t.room)!
          const moves = movesDue(t.room, t.now, mulberry(seed)), seats = moves.map((m) => t.seats.findIndex((s) => s.id === m.event.by))
          // Nobody else's card changes an answer. And it is the answer it chose, not the plain one for when that is refused.
          const room = structuredClone(t.room), r = room.round!
          r.dealt = { seats: r.dealt.seats.map((card, i) => (seats.includes(i) ? card : 'monster')), vats: ['monster', 'superfan', 'crew'] }
          if (phase === 'night') r.first!.copied = seats.some((i) => r.dealt.seats[i] === 'copycat') ? r.first!.copied! : { seat: 0, card: 'monster', byStation: false }
          expect(movesDue(room, t.now, mulberry(seed))).toEqual(moves)
          t.do({ type: 'tick', moves })
          for (const [k, m] of moves.entries()) expect(t.room.round!.picks[seats[k]!]).toEqual(m.event.type === 'choose' && m.event.pick)
        }
        expect([t.room.phase, answered()]).toEqual([phase, true])
      }
      const { dealt, first } = t.room.round!
      if (dealt.seats.indexOf('copycat') > 0) { expect(first!.copied!.byStation).toBe(false); cats++ }
    }
    expect(cats, 'a machine was the Copycat, and chose for itself').toBeGreaterThan(5)
  })
  it('a late move never ends a phase before the other late ones are in', () => {
    const t = table(1, 6, 3).to('vote')
    t.now = t.room.endsAt! + 500
    const { room } = step(t.room, { type: 'tick', moves: movesDue(t.room, t.now, t.rng) }, { now: t.now, rng: t.rng, mixes })
    expect(room.phase).toBe('result')
    for (const b of bots(t)) expect(room.round!.votes[b]).not.toBeNull()
  })
})
