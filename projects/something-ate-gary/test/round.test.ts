import { describe, expect, it } from 'vitest'
import { captainOf, EXCUSE_AFTER, LIMITS, nextDeadline } from '../src/game/round'
import { Table } from './helpers'

describe('a whole round', () => {
  it('goes from lobby to result and round again, at every table size', () => {
    for (let n = 3; n <= 10; n++) {
      const t = new Table(n, n).to('result')
      expect(t.room.round!.verdict).not.toBeNull()
      expect(t.room.round!.mix).toHaveLength(n + 3)
      const first = t.room.lastMix!.index
      t.tap('next')
      expect(t.room.phase).toBe('deal')
      expect(t.room.lastMix!.index).not.toBe(first) // never the same mix twice running when there is a choice
      expect(t.room.round!.night).toBeNull()
      t.to('result').tap('back-to-lobby')
      expect(t.room.phase).toBe('lobby')
      expect(t.room.round).toBeNull()
    }
  })

  it('ends no phase before its shortest time, even when everyone is done', () => {
    const t = new Table(4).tap('start')
    for (const phase of ['deal', 'night', 'dawn', 'vote'] as const) {
      if (t.room.phase === 'talk') t.tap('call-vote')
      expect(t.room.phase).toBe(phase)
      const { startedAt } = t.room
      t.allDo()
      expect(t.room.phase).toBe(phase)
      expect(nextDeadline(t.room)).toBe(startedAt + LIMITS[phase].min)
      t.wait()
      expect(t.room.phase).not.toBe(phase)
    }
  })

  it('ends every phase at its time limit when nobody does anything', () => {
    const t = new Table(5).tap('start')
    for (const phase of ['deal', 'night', 'dawn', 'talk', 'vote'] as const) {
      expect(t.room.phase).toBe(phase)
      expect(nextDeadline(t.room)! - t.room.startedAt).toBe(phase === 'talk' ? 300_000 : LIMITS[phase].max)
      t.wait()
    }
    expect(t.room.phase).toBe('result')
    expect(t.room.round!.night!.events.length).toBeGreaterThan(0) // the station picked for them
    expect(t.room.round!.verdict!.out).toEqual([])
    expect(nextDeadline(t.room)).toBeNull()
  })

  it('waits for one slow player up to the limit, and random picks fill only that seat', () => {
    const t = new Table(4).to('night')
    const picks = [0, 1, 2].map((i) => t.goodPick(i))
    picks.forEach((pick, i) => t.do({ type: 'choose', by: `p${i}`, phaseNo: t.room.phaseNo, pick }))
    expect(nextDeadline(t.room)).toBe(t.room.endsAt)
    t.wait()
    expect(t.room.phase).toBe('dawn')
    expect(t.room.round!.picks).toEqual([...picks, null])
  })
})

describe('taps that must not count', () => {
  it('ignores a tap meant for an earlier phase', () => {
    const t = new Table(4).to('deal')
    const old = t.room.phaseNo
    t.to('dawn')
    t.do({ type: 'got-it', by: 'p1', phaseNo: old })
    expect(t.room.round!.done).toEqual([false, false, false, false])
    t.to('result')
    t.do({ type: 'next', by: 'p0', phaseNo: old })
    expect(t.room.phase).toBe('result')
  })
  it('keeps the first answer and the first vote', () => {
    const t = new Table(4).to('night')
    const pick = t.goodPick(1)
    const phaseNo = t.room.phaseNo
    t.do({ type: 'choose', by: 'p1', phaseNo, pick }).do({ type: 'choose', by: 'p1', phaseNo, pick: t.goodPick(1) })
    expect(t.room.round!.picks[1]).toEqual(pick)
    t.to('vote')
    const vote = (seat: number) => t.do({ type: 'vote', by: 'p1', phaseNo: t.room.phaseNo, seat })
    vote(1)
    expect(t.room.round!.votes[1]).toBeNull() // not for yourself
    vote(9)
    expect(t.room.round!.votes[1]).toBeNull()
    vote(2)
    vote(3)
    expect(t.room.round!.votes[1]).toBe(2)
  })
  it('says so when an answer does not fit the question, and does not lock it', () => {
    const t = new Table(4).to('night')
    const takes = t.room.round!.questions[0]!.takes
    const pick = takes.includes('two-players') ? { kind: 'vats' as const, vats: [0] } : { kind: 'seats' as const, seats: [1, 2] }
    t.do({ type: 'choose', by: 'p0', phaseNo: t.room.phaseNo, pick })
    expect(t.problem).toMatch(/Hold to read it again/)
    expect(t.room.round!.done[0]).toBe(false)
  })
  it('lets only the captain run things', () => {
    const t = new Table(4)
    t.tap('start', 'p1')
    expect(t.room.phase).toBe('lobby')
    t.do({ type: 'talk-length', by: 'p1', minutes: 7 })
    expect(t.room.talkMinutes).toBe(5)
    t.do({ type: 'talk-length', by: 'p0', minutes: 3 }).to('talk')
    expect(t.room.endsAt! - t.room.startedAt).toBe(180_000)
    t.tap('call-vote', 'p2')
    expect(t.room.phase).toBe('talk')
    t.do({ type: 'remove', by: 'p0', phaseNo: t.room.phaseNo, id: 'p1' })
    expect(t.room.players).toHaveLength(4) // not in the middle of a round
  })
})

describe('phones that go away', () => {
  it('holds the night for a dropped phone for 20 seconds, then carries on', () => {
    const t = new Table(4).to('night')
    t.do({ type: 'disconnect', id: 'p3' }, 5_000)
    const dropped = t.now
    for (const i of [0, 1, 2]) t.do({ type: 'choose', by: `p${i}`, phaseNo: t.room.phaseNo, pick: t.goodPick(i) })
    expect(nextDeadline(t.room)).toBe(dropped + EXCUSE_AFTER)
    t.do({ type: 'connect', id: 'p3' }, 1_000)
    expect(nextDeadline(t.room)).toBe(t.room.endsAt) // it's back: wait for it
    expect(t.wait().room.phase).toBe('dawn')
  })
  it('gives phones that dozed off in the talk 20 seconds from the start of the vote', () => {
    const t = new Table(5).to('talk')
    for (const i of [0, 1, 2, 3, 4]) t.do({ type: 'disconnect', id: `p${i}` }, 10_000)
    t.wait()
    expect(t.room.phase).toBe('vote')
    expect(nextDeadline(t.room)).toBe(t.room.endsAt) // all asleep: the vote stays open to the limit
    t.do({ type: 'connect', id: 'p2' }, 3_000)
    t.do({ type: 'vote', by: 'p2', phaseNo: t.room.phaseNo, seat: 1 })
    expect(nextDeadline(t.room)).toBe(t.room.startedAt + EXCUSE_AFTER)
    t.wait()
    expect(t.room.round!.votes).toEqual([null, null, 1, null, null])
  })
  it('does not skip ahead when a restart drops everybody at once', () => {
    for (const phase of ['deal', 'dawn'] as const) {
      const t = new Table(3).to(phase)
      t.tap(phase === 'deal' ? 'ready' : 'got-it', 'p0')
      for (const i of [0, 1, 2]) t.do({ type: 'disconnect', id: `p${i}` }, 3_000)
      t.do({ type: 'connect', id: 'p0' }, 2_000)
      expect(t.room.phase).toBe(phase)
      t.do({ type: 'connect', id: 'p1' }, 500).do({ type: 'connect', id: 'p2' })
      expect(nextDeadline(t.room)).toBe(t.room.endsAt)
    }
  })
  it('keeps a dropped player’s seat and card, and leaves them out of the next deal', () => {
    const t = new Table(4).to('talk')
    t.do({ type: 'disconnect', id: 'p1' }).to('result')
    expect(t.room.round!.seats.map((s) => s.id)).toEqual(['p0', 'p1', 'p2', 'p3'])
    t.tap('next')
    expect(t.room.round!.seats.map((s) => s.id)).toEqual(['p0', 'p2', 'p3'])
  })
  it('passes the captain to the next connected player, and back', () => {
    const t = new Table(4)
    t.do({ type: 'disconnect', id: 'p0' })
    expect(captainOf(t.room)).toBe('p1')
    t.tap('start', 'p1')
    expect(t.room.phase).toBe('deal')
    t.do({ type: 'connect', id: 'p0' })
    expect(captainOf(t.room)).toBe('p0')
    for (const i of [0, 1, 2, 3]) t.do({ type: 'disconnect', id: `p${i}` })
    expect(captainOf(t.room)).toBeNull()
  })
})

describe('coming and going', () => {
  it('seats a late joiner only next round', () => {
    const t = new Table(3).to('night').do({ type: 'join', id: 'late', token: 'tl', name: 'Late' })
    expect(t.seats).toHaveLength(3)
    t.do({ type: 'choose', by: 'late', phaseNo: t.room.phaseNo, pick: { kind: 'vats', vats: [0] } })
    t.to('result').tap('next')
    expect(t.seats).toHaveLength(4)
  })
  it('refuses in words: a full station, a used name, a silly name', () => {
    const t = new Table(10).do({ type: 'join', id: 'x', token: 'tx', name: 'Eleven' })
    expect(t.problem).toMatch(/full/)
    const u = new Table(2)
    const join = (name: string) => u.do({ type: 'join', id: 'x', token: 'tx', name }).problem
    expect(join('  player   1 ')).toMatch(/already/)
    expect(join(' \u200b ')).toMatch(/required/)
    expect(join('Thirteen char')).toMatch(/Too long/)
    expect(join('  Aunt   Pat ')).toBeUndefined()
    expect(u.room.players[2]).toMatchObject({ name: 'Aunt Pat', badge: 3 })
  })
  it('will not start with two, and removing someone after a round leaves the result whole', () => {
    const two = new Table(2).tap('start')
    expect(two.problem).toMatch(/3 people/)
    expect(two.room.phase).toBe('lobby')
    const t = new Table(3).to('result')
    t.do({ type: 'remove', by: 'p0', phaseNo: t.room.phaseNo, id: 'p1' })
    expect(t.room.players.map((p) => p.id)).toEqual(['p0', 'p2'])
    expect(t.seats).toHaveLength(3)
    t.tap('next')
    expect(t.problem).toMatch(/3 people/)
    expect(t.room.phase).toBe('result')
  })
})
