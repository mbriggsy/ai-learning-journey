import { describe, expect, it } from 'vitest'
import { MACHINES } from '../src/bots/crew'
import { canPlay } from '../src/bots/deck'
import { firstQuestion, JOKES, type Joke } from '../src/game/questions'
import type { Role } from '../src/game/roles'
import { EXCUSE_AFTER, GONE_AFTER, LIMITS, mixesWith, nextDeadline, NIGHT_AFTER_COPY, readSaved, step } from '../src/game/round'
import { phoneView, publicView } from '../src/server/views'
import { copycatMixes, mixes, Table } from './helpers'

/** Every phase with a clock, in order, for a round without the Copycat and one with it. */
const NIGHTS = [
  { name: 'one question', decks: mixes, phases: ['deal', 'night', 'talk', 'vote'], shortestNight: LIMITS.night.min },
  { name: 'two questions', decks: copycatMixes, phases: ['deal', 'copy', 'night', 'talk', 'vote'], shortestNight: NIGHT_AFTER_COPY },
] as const

describe.each(NIGHTS)('a whole round: $name', ({ decks, phases, shortestNight }) => {
  it('goes from lobby to result and round again, at every table size', () => {
    for (let n = 3; n <= 10; n++) {
      const t = new Table(n, n, decks).to('result')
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
    const t = new Table(4, 1, decks).tap('start')
    for (const phase of phases) {
      if (phase === 'talk') { t.tap('call-vote'); continue }
      expect(t.room.phase).toBe(phase)
      const { startedAt } = t.room
      t.allDo()
      expect(t.room.phase).toBe(phase)
      expect(nextDeadline(t.room)).toBe(startedAt + (phase === 'night' ? shortestNight : LIMITS[phase].min))
      t.wait()
      expect(t.room.phase).not.toBe(phase)
    }
  })

  it('ends every phase at its time limit when nobody does anything', () => {
    const t = new Table(5, 1, decks).tap('start')
    for (const phase of phases) {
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
    const t = new Table(4, 1, decks).to('night')
    const picks = [0, 1, 2].map((i) => t.goodPick(i))
    picks.forEach((pick, i) => t.do({ type: 'choose', by: `p${i}`, phaseNo: t.room.phaseNo, pick }))
    expect(nextDeadline(t.room)).toBe(t.room.endsAt)
    t.wait()
    expect(t.room.phase).toBe('talk')
    expect(t.room.round!.picks).toEqual([...picks, null])
  })
})

describe('taps that must not count', () => {
  it('ignores a tap meant for an earlier phase', () => {
    const t = new Table(4).to('deal')
    const old = t.room.phaseNo
    t.to('vote')
    t.do({ type: 'vote', by: 'p1', phaseNo: old, seat: 0 })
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
    expect(t.problem).toMatch(/Tap the bar to read it again/)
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
  it('gives a phone that was here in the deal the whole night, and one that was not 20 seconds', () => {
    const t = new Table(4).to('night')
    t.do({ type: 'disconnect', id: 'p3' }, 5_000)
    for (const i of [0, 1, 2]) t.do({ type: 'choose', by: `p${i}`, phaseNo: t.room.phaseNo, pick: t.goodPick(i) })
    t.now = t.room.startedAt + EXCUSE_AFTER + 5_000
    t.do({ type: 'tick' })
    expect(t.room.phase).toBe('night') // the clock still shows time, and it is the truth
    t.to('vote')
    for (const i of [0, 1, 2]) t.do({ type: 'vote', by: `p${i}`, phaseNo: t.room.phaseNo, seat: 3 })
    expect(nextDeadline(t.room)).toBe(t.room.startedAt + EXCUSE_AFTER) // gone since before the talk
  })
  it('keeps the vote open to the end for phones that dozed off in the talk', () => {
    const t = new Table(5).to('talk')
    for (const i of [0, 1, 2, 3, 4]) t.do({ type: 'disconnect', id: `p${i}` }, 10_000)
    t.now = t.room.endsAt!
    t.do({ type: 'tick' })
    expect(t.room.phase).toBe('vote')
    t.do({ type: 'connect', id: 'p2' }, 3_000)
    t.do({ type: 'vote', by: 'p2', phaseNo: t.room.phaseNo, seat: 1 })
    expect(nextDeadline(t.room)).toBe(t.room.endsAt)
    t.wait()
    expect(t.room.round!.votes).toEqual([null, null, 1, null, null])
  })
  it('does not skip ahead when a restart drops everybody at once', () => {
    const t = new Table(3).to('deal').tap('ready', 'p0')
    for (const i of [0, 1, 2]) t.do({ type: 'disconnect', id: `p${i}` }, 3_000)
    t.do({ type: 'connect', id: 'p0' }, 2_000)
    expect(t.room.phase).toBe('deal')
    t.do({ type: 'connect', id: 'p1' }, 500).do({ type: 'connect', id: 'p2' })
    expect(nextDeadline(t.room)).toBe(t.room.endsAt)
  })
  it('deals in a phone that dozed off after playing, for five minutes, and never someone removed', () => {
    const t = new Table(6).to('result')
    t.do({ type: 'disconnect', id: 'p1' }).do({ type: 'disconnect', id: 'p2' }, GONE_AFTER - 30_000).do({ type: 'disconnect', id: 'p5' })
    t.do({ type: 'remove', by: 'p0', phaseNo: t.room.phaseNo, id: 'p5' })
    t.now += 40_000 // p1 has now been gone too long, p2 has not
    t.tap('next')
    expect(t.seats.map((s) => s.id)).toEqual(['p0', 'p2', 'p3', 'p4'])
    expect(t.room.phase).toBe('deal')
    for (const i of [0, 3, 4]) t.tap('ready', `p${i}`)
    expect(nextDeadline(t.room)).toBe(t.room.startedAt + EXCUSE_AFTER) // time to wake up
    // The same after a stop in the lobby.
    const u = new Table(4).to('result').tap('back-to-lobby').do({ type: 'disconnect', id: 'p3' }).tap('start')
    expect(u.seats).toHaveLength(4)
  })
  it('gives everyone their time back, once, when the laptop slept through the end of the clock', () => {
    const t = new Table(4).to('vote')
    t.do({ type: 'vote', by: 'p0', phaseNo: t.room.phaseNo, seat: 1 })
    t.do({ type: 'was-away' }, 65_000)
    expect(t.room.phase).toBe('vote')
    expect(t.room.endsAt).toBe(t.now + LIMITS.vote.max)
    t.do({ type: 'was-away' }, 65_000)
    expect(t.room.phase).toBe('result')
    const u = new Table(4).to('talk')
    const ends = u.room.endsAt
    expect(u.do({ type: 'was-away' }, 100_000).room.endsAt).toBe(ends) // plenty left: nothing to give back
  })
  it('lets the captain’s phone sleep for 20 seconds before the job passes on, and gives it back', () => {
    const t = new Table(4).to('talk')
    t.do({ type: 'disconnect', id: 'p0' })
    expect(t.room.captain).toBe('p0')
    expect(nextDeadline(t.room)).toBe(t.now + EXCUSE_AFTER)
    t.tap('call-vote', 'p1')
    expect(t.room.phase).toBe('talk')
    t.wait()
    expect(t.room.captain).toBe('p1')
    t.do({ type: 'connect', id: 'p0' })
    expect(t.room.captain).toBe('p0')
    for (const i of [0, 1, 2, 3]) t.do({ type: 'disconnect', id: `p${i}` })
    t.wait()
    expect(t.room.captain).toBeNull()
    expect(nextDeadline(t.room)).toBe(t.room.endsAt) // and nothing keeps waking the room up
  })
  it('never makes someone without a seat the captain during a round', () => {
    const t = new Table(4).do({ type: 'disconnect', id: 'p0' }).do({ type: 'tick' }, EXCUSE_AFTER).tap('start', 'p1')
    expect(t.seats).toHaveLength(3)
    t.do({ type: 'connect', id: 'p0' })
    expect(t.room.captain).toBe('p1')
    t.to('talk').tap('call-vote', 'p1')
    expect(t.room.phase).toBe('vote')
    t.to('result')
    expect(t.room.captain).toBe('p1')
    // Everyone who played has left: the next round still needs somebody to start it.
    for (const i of [1, 2, 3]) t.do({ type: 'disconnect', id: `p${i}` })
    t.do({ type: 'tick' }, EXCUSE_AFTER)
    expect(t.room.captain).toBe('p0')
  })
})

describe('somebody stops the clock', () => {
  const pause = (t: Table, by = 'p0', after = 0) => t.do({ type: 'pause', by, phaseNo: t.room.phaseNo }, after)
  const resume = (t: Table, by = 'p0', after = 0) => t.do({ type: 'resume', by, phaseNo: t.room.phaseNo }, after)
  const HOUR = 3_600_000

  it.each(NIGHTS)('stands still through every time limit, then gives back the same time: $name', ({ decks, phases }) => {
    for (const phase of phases) {
      const t = new Table(4, 1, decks).to(phase)
      pause(t, 'p0', 7_000)
      // Question 1 is only 20 seconds long, and nobody comes back to less than that.
      const left = phase === 'copy' ? EXCUSE_AFTER : t.room.endsAt! - t.now
      expect(nextDeadline(t.room)).toBeNull()
      t.do({ type: 'tick' }, HOUR)
      expect(t.room.phase).toBe(phase)
      resume(t)
      expect(t.room.pausedAt).toBeNull()
      expect(t.room.endsAt! - t.now).toBe(left)
      t.do({ type: 'tick' }, left - 1)
      expect(t.room.phase).toBe(phase)
      t.do({ type: 'tick' }, 1)
      expect(t.room.phase).not.toBe(phase)
    }
  })
  it('lets everyone answer meanwhile, and moves on only when the clock runs again', () => {
    const t = new Table(4).to('night')
    pause(t, 'p0', LIMITS.night.min).allDo()
    expect(t.room.round!.picks.every(Boolean)).toBe(true)
    t.do({ type: 'tick' }, HOUR)
    expect(t.room.phase).toBe('night')
    resume(t)
    expect(t.room.phase).toBe('talk')
  })
  it('counts only running time toward the shortest a phase may be', () => {
    const t = new Table(4).to('night')
    pause(t, 'p0', 2_000).allDo()
    resume(t, 'p0', HOUR)
    expect(t.room.phase).toBe('night')
    t.wait()
    expect(t.room.phase).toBe('talk')
  })
  it('works twice in one phase, and a second tap of the same kind changes nothing', () => {
    const t = new Table(4).to('talk')
    const left = t.room.endsAt! - t.now
    pause(t, 'p0', 1_000)
    const at = t.room.pausedAt
    pause(t, 'p0', 5_000)
    expect(t.room.pausedAt).toBe(at)
    resume(t, 'p0', HOUR)
    resume(t)
    pause(t, 'p0', 1_000)
    resume(t, 'p0', HOUR)
    expect(t.room.endsAt! - t.now).toBe(left - 2_000)
  })
  it('can be started and ended by the main board, which is nobody in the room', () => {
    const t = new Table(4).to('talk')
    t.do({ type: 'pause', phaseNo: t.room.phaseNo }, 5_000)
    expect(t.room.pausedAt).toBe(t.now)
    t.do({ type: 'resume', phaseNo: t.room.phaseNo - 1 }, 5_000) // a tap meant for the phase before
    expect(t.room.pausedAt).not.toBeNull()
    t.do({ type: 'resume', phaseNo: t.room.phaseNo })
    expect(t.room.pausedAt).toBeNull()
  })
  it('never eats the 20 seconds of a phone that dropped before or during the pause', () => {
    // p3 was asleep before the deal, so the night waits only 20 seconds for it.
    const t = new Table(4).to('result').do({ type: 'disconnect', id: 'p3' }).do({ type: 'tick' }, 1_000).tap('next').to('night')
    const nightAt = t.now
    pause(t, 'p0', 5_000).allDo()
    t.room.round!.done[3] = false // allDo answers for sleepers too
    resume(t, 'p0', HOUR)
    expect(nextDeadline(t.room)).toBe(nightAt + HOUR + EXCUSE_AFTER)
    // Over the cards, one drops while the clock stands still. Its 20 seconds start with the clock.
    const u = new Table(4).to('deal')
    pause(u, 'p0', 5_000).do({ type: 'disconnect', id: 'p3' }, 1_000)
    for (const id of ['p0', 'p1', 'p2']) u.tap('ready', id)
    resume(u, 'p0', HOUR)
    expect(nextDeadline(u.room)).toBe(u.now + EXCUSE_AFTER)
  })
  it('keeps the whole clock for someone who was here the phase before', () => {
    const t = new Table(4).to('deal')
    pause(t)
    resume(t, 'p0', HOUR).allDo().wait()
    t.do({ type: 'disconnect', id: 'p3' }, 1_000)
    pause(t, 'p0', 1_000)
    resume(t, 'p0', HOUR).allDo()
    // allDo answered for p3 too, so take that back: only p3 is missing now.
    t.room.round!.done[3] = false
    expect(nextDeadline(t.room)).toBe(t.room.endsAt)
  })
  it('is for anyone in the room, in a phase with a clock', () => {
    const t = new Table(4).to('night').do({ type: 'join', id: 'late', token: 'tl', name: 'Late' })
    for (const [stops, starts] of [['p1', 'p2'], ['p3', 'p0'], ['late', 'p1'], ['p2', 'late']] as const) {
      expect(pause(t, stops).room.pausedAt).toBe(t.now)
      expect(resume(t, starts, 1_000).room.pausedAt).toBeNull()
    }
    expect(pause(t, 'nobody').room.pausedAt).toBeNull()
    expect(pause(new Table(4)).room.pausedAt).toBeNull()
    expect(pause(new Table(4).to('result')).room.pausedAt).toBeNull()
  })
  it('never waits for the phone that stopped it', () => {
    const t = new Table(4).to('talk')
    pause(t, 'p2').do({ type: 'disconnect', id: 'p2' }, 1_000)
    expect(resume(t, 'p3').room.pausedAt).toBeNull()
    // And if every phone goes dark, the first one back can start it.
    pause(t, 'p1')
    for (const i of [0, 1, 3]) t.do({ type: 'disconnect', id: `p${i}` })
    t.do({ type: 'tick' }, HOUR).do({ type: 'connect', id: 'p3' })
    expect(resume(t, 'p3').room.pausedAt).toBeNull()
  })
  it('leaves at least 20 seconds to wake a phone, however late it came', () => {
    const t = new Table(4).to('vote')
    pause(t, 'p0', 55_000).do({ type: 'disconnect', id: 'p3' }, 1_000)
    resume(t, 'p0', HOUR)
    expect(nextDeadline(t.room)).toBe(t.now + EXCUSE_AFTER)
    t.do({ type: 'connect', id: 'p3' }, 15_000).do({ type: 'vote', by: 'p3', phaseNo: t.room.phaseNo, seat: 0 })
    expect(t.room.round!.votes[3]).toBe(0)
  })
  it('holds when two people tap at the same moment', () => {
    const t = new Table(4).to('talk')
    pause(t, 'p1')
    pause(t, 'p2', 50) // this phone had not heard yet, and still said "stop"
    expect(t.room.pausedAt).not.toBeNull()
    resume(t, 'p1', 5_000)
    resume(t, 'p2', 50)
    expect(t.room.pausedAt).toBeNull()
  })
  it('comes too late once the time is up', () => {
    const t = new Table(4).to('vote')
    pause(t, 'p0', LIMITS.vote.max)
    expect(t.room.phase).toBe('result')
    expect(t.room.pausedAt).toBeNull()
  })
  it('ends when the captain calls the vote', () => {
    const t = new Table(4).to('talk').do({ type: 'disconnect', id: 'p3' })
    pause(t, 'p0', 60_000).do({ type: 'tick' }, HOUR).tap('call-vote')
    expect(t.room.phase).toBe('vote')
    expect(t.now - t.room.players[3]!.droppedAt!).toBe(60_000)
    expect(t.room.pausedAt).toBeNull()
    expect(t.room.endsAt).toBe(t.now + LIMITS.vote.max)
  })
  it('holds through a laptop nap, and in a room saved before there was a pause', () => {
    const t = new Table(4).to('night')
    pause(t, 'p0', 40_000)
    t.do({ type: 'was-away' }, HOUR)
    expect(t.room.pausedAt).not.toBeNull()
    resume(t)
    expect(t.room.endsAt! - t.now).toBe(EXCUSE_AFTER)
    const old = new Table(4).to('night')
    delete (old.room as { pausedAt?: unknown }).pausedAt
    expect(nextDeadline(old.room)).toBe(old.room.endsAt)
    pause(old)
    expect(old.room.pausedAt).toBe(old.now)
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
  it('keeps the promise of the next round for a phone that locks while it waits', () => {
    // One comes in late. One slept through the first deal, and woke up to the same promise.
    const t = new Table(5).do({ type: 'disconnect', id: 'p4' }).to('talk')
    expect(t.seats).toHaveLength(4)
    t.do({ type: 'join', id: 'late', token: 'tl', name: 'Late' }).do({ type: 'connect', id: 'p4' })
    t.do({ type: 'disconnect', id: 'late' }, 30_000).do({ type: 'disconnect', id: 'p4' })
    // A long talk is not their fault: the five minutes count from the result.
    t.now += GONE_AFTER
    t.to('result').tap('next')
    expect(t.seats.map((s) => s.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'late'])
    // Dealt in once and still not back, they are gone like anyone else.
    t.now += GONE_AFTER
    t.to('result').tap('next')
    expect(t.seats).toHaveLength(4)
  })
  it('leaves out someone who fell asleep before the round and never came back', () => {
    const t = new Table(4).do({ type: 'disconnect', id: 'p3' }).to('result').tap('next')
    expect(t.seats).toHaveLength(3)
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
  it('tells apart names that only look different, and refuses names nobody can see', () => {
    const t = new Table(2).do({ type: 'join', id: 'g', token: 'tg', name: 'Grandma' })
    const join = (name: string) => t.do({ type: 'join', id: 'x', token: 'tx', name }).problem
    expect(join('Grandma\ufe0f')).toMatch(/already/)
    for (const blank of ['\u3164', '\u2800', '\ufe0f', '\u115f \u1160']) expect(join(blank)).toMatch(/required/)
    expect(join('Pat \u2764\ufe0f')).toBeUndefined()
    expect(t.room.players.at(-1)!.name).toBe('Pat \u2764\ufe0f')
  })
  it('makes room in an old room for people who are really here, but not during a round', () => {
    const t = new Table(10)
    for (let i = 0; i < 10; i++) t.do({ type: 'disconnect', id: `p${i}` }, 1000)
    const join = (id: string, name: string) => t.do({ type: 'join', id, token: `t${id}`, name }).problem
    expect(join('a', 'Player 4')).toMatch(/already/)
    t.now += GONE_AFTER
    expect(join('a', 'Player 4')).toBeUndefined()
    expect(join('b', 'New')).toBeUndefined()
    expect(t.room.players.map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p5', 'p6', 'p7', 'p8', 'p9', 'a', 'b'])
    expect(t.room.captain).toBe('a')
    const u = new Table(10).to('talk').do({ type: 'disconnect', id: 'p9' })
    u.do({ type: 'join', id: 'z', token: 'tz', name: 'Late' }, 299_000)
    expect(u.problem).toMatch(/full/)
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

describe('a room saved by an older version', () => {
  it('goes back to its lobby from a phase that is gone, and can play again', () => {
    for (const [pausedAt, away] of [[null, 0], [null, 3_600_000], [0, 3_600_000]] as const) {
      const t = new Table(4).to('talk')
      const old = { ...t.room, phase: 'dawn' as never, pausedAt: pausedAt === null ? null : t.now, endsAt: t.now + 45_000 }
      t.now += away
      t.room = readSaved(old, t.now)
      expect(t.room).toMatchObject({ phase: 'lobby', phaseNo: old.phaseNo + 1, round: null, endsAt: null, pausedAt: null, players: old.players, captain: old.captain })
      t.do({ type: 'was-away' }).tap('start')
      expect(t.room.phase).toBe('deal')
      t.to('result')
    }
  })
  it.each(NIGHTS)('keeps every phase it still knows, and fills in what was missing: $name', ({ decks, phases }) => {
    for (const phase of ['lobby', ...phases, 'result'] as const) {
      const { room, now } = phase === 'lobby' ? new Table(4, 1, decks) : new Table(4, 1, decks).to(phase)
      const { pausedAt: _, ...older } = room
      expect(readSaved(older, now + 5_000)).toEqual(room)
    }
  })
})

describe('machines in the empty chairs', () => {
  const bots = (t: Table) => t.room.players.filter((p) => p.bot)
  const join = (t: Table, id: string, name: string) => t.do({ type: 'join', id, token: `t${id}`, name }).problem

  it('sit down when the captain asks, each at most once, in an order that changes', () => {
    const t = new Table(1).fill(5)
    expect(t.room.players).toHaveLength(5)
    expect(new Set(bots(t).map((p) => p.bot)).size).toBe(4)
    expect(t.room.players.map((p) => p.badge)).toEqual([1, 2, 3, 4, 5])
    const same = t.room
    expect(t.fill(5).room.players, 'a second tap of the same button').toEqual(same.players)
    expect(t.fill(6).room.players).toHaveLength(6)
    expect(bots(t.fill(10)).map((p) => p.bot).sort()).toEqual(MACHINES.map((m) => m.key).sort())
    expect(t.fill(10).room.players).toHaveLength(10)
    const first = new Set(Array.from({ length: 30 }, (_, seed) => bots(new Table(1, seed).fill(2))[0]!.bot))
    expect(first.size).toBeGreaterThan(4)
  })
  it('sit down for nobody else, and never during a round', () => {
    expect(new Table(3).fill(5, 'p1').room.players).toHaveLength(3)
    expect(new Table(3).to('talk').fill(5).room.players).toHaveLength(3)
    expect(new Table(3).to('result').fill(5).room.players).toHaveLength(5)
  })
  it('never take a name somebody has', () => {
    for (let seed = 0; seed < 20; seed++) {
      const t = new Table(0, seed)
      join(t, 'p0', 'CHIRP')
      expect(bots(t.fill(10)).map((p) => p.bot)).not.toContain('chirp')
      expect(t.room.players).toHaveLength(9)
    }
  })
  it('are never the captain, and a restart drops the people and not them', () => {
    const t = new Table(2).fill(5)
    for (const p of t.room.players) t.do({ type: 'disconnect', id: p.id })
    expect(t.room.players.map((p) => p.droppedAt === null)).toEqual([false, false, true, true, true])
    t.do({ type: 'tick' }, 60_000)
    expect(t.room.captain).toBeNull()
    expect(t.do({ type: 'connect', id: 'p1' }).room.captain).toBe('p1')
  })
  it('end no phase by being finished: only a person does that', () => {
    const t = new Table(1).fill(4).to('night'), start = t.room.startedAt
    const pick = (i: number) => t.do({ type: 'choose', by: t.seats[i]!.id, phaseNo: t.room.phaseNo, pick: t.goodPick(i) }, 500)
    for (const i of [1, 2, 3]) pick(i)
    expect(nextDeadline(t.room)).toBe(start + 45_000)
    pick(0)
    expect(nextDeadline(t.room)).toBe(start + 12_000)
    // The other way round: the person first. Then the night ends when the last machine is in, and not before its shortest time.
    const u = new Table(1).fill(4).to('night')
    u.do({ type: 'choose', by: 'p0', phaseNo: u.room.phaseNo, pick: u.goodPick(0) })
    expect(nextDeadline(u.room)).toBe(u.room.startedAt + 45_000)
    for (const i of [1, 2, 3]) u.do({ type: 'choose', by: u.seats[i]!.id, phaseNo: u.room.phaseNo, pick: u.goodPick(i) })
    expect(nextDeadline(u.room)).toBe(u.room.startedAt + 12_000)
  })
  it('get up for a person, the newest first, and only between rounds', () => {
    const t = new Table(2).fill(10).to('result')
    t.do({ type: 'disconnect', id: 'p1' }, 1_000)
    t.now += GONE_AFTER + 60_000
    const newest = t.room.players.at(-1)!
    expect(join(t, 'g', 'Guest')).toBeUndefined()
    expect(t.room.players.map((p) => p.id)).toContain('p1')
    expect(t.room.players).not.toContainEqual(newest)
    expect(join(t.to('talk'), 'h', 'Hal')).toBe('Every chair is taken until this round ends. Try again then.')
    for (const p of bots(t.to('result'))) t.do({ type: 'remove', by: 'p0', phaseNo: t.room.phaseNo, id: p.id })
    expect(t.room.players).toHaveLength(3)
    expect(t.room.round!.seats.filter((s) => s.bot), 'the result still knows who was a machine').toHaveLength(7)
    expect(publicView(t.room).result!.seats.filter((s) => s.bot)).toHaveLength(7)
  })
  it('say "players" where not everyone is a person', () => {
    expect(new Table(1).fill(2).tap('start').problem).toBe('It takes 3 players. The station counts 2.')
  })
  it('are dealt only the card lists they can play, and then the last one may come again', () => {
    const noQuitter = (cards: readonly Role[]) => !cards.includes('leaver')
    const starts = (t: Table, canPlay: (cards: readonly Role[]) => boolean) => Array.from({ length: 12 }, () => {
      t.room = step(t.to('result').room, { type: 'next', by: 'p0', phaseNo: t.room.phaseNo }, { now: t.now, rng: t.rng, mixes, canPlay }).room
      return t.room.round!.mix.includes('leaver')
    })
    expect(starts(new Table(1).fill(5), noQuitter)).not.toContain(true)
    expect(starts(new Table(5), noQuitter)).toContain(true)
    const only = mixes[5]![0]!.cards
    const t = new Table(1).fill(5)
    expect(starts(t, (cards) => cards === only)).toHaveLength(12)
    expect(t.room.lastMix!.index, 'one left: two rounds running').toBe(0)
    const none = step(t.to('result').room, { type: 'next', by: 'p0', phaseNo: t.room.phaseNo }, { now: t.now, rng: t.rng, mixes, canPlay: () => false })
    expect(none.problem).toBe('The station has no cards for 5 players.')
    expect(canPlay(only)).toBe(true)
  })
  it('join a room that an older build saved, in any phase', () => {
    for (const phase of ['lobby', 'deal', 'night', 'talk', 'vote', 'result'] as const) {
      const t = phase === 'lobby' ? new Table(3) : new Table(3).to(phase)
      const old = structuredClone(t.room)
      if (old.round) delete (old.round as Partial<typeof old.round>).claims
      t.room = readSaved(old, t.now)
      if (phase !== 'lobby') t.to('result')
      t.fill(6).to('talk')
      expect(t.seats).toHaveLength(6)
      t.to('result')
    }
  })
  it('leave no trace of themselves at a table of people', () => {
    const t = new Table(4).to('result')
    expect(JSON.stringify(publicView(t.room))).not.toContain('bot')
    expect(JSON.stringify(t.room)).not.toContain('bot')
  })
})

describe('a night with two questions', () => {
  /** A round dealt just so, over the cards. */
  const dealt = (seats: Role[], vats: Role[] = ['crew', 'crew', 'crew'], seed = 1): Table => {
    const t = new Table(seats.length, seed, { [seats.length]: [{ cards: [...seats, ...vats], crew: 0.5 }] }).to('deal')
    const round = t.room.round!
    round.dealt = { seats, vats }
    round.questions = seats.map((r) => firstQuestion(r === 'copycat', round.first!.joke))
    return t
  }
  const name = (t: Table, seat: number, whom: number) => t.do({ type: 'choose', by: `p${seat}`, phaseNo: t.room.phaseNo, pick: { kind: 'seats', seats: [whom] } })
  const end = (t: Table) => { while (t.room.phase === 'copy') t.wait(); return t }
  const TABLE: [Role[], Role[]] = [['thief', 'copycat', 'monster', 'crew'], ['crew', 'crew', 'psychic']]

  it('is only for rounds with the Copycat on the list, also when it lies in a vat', () => {
    expect(new Table(4).to('deal').allDo().wait().room).toMatchObject({ phase: 'night', round: expect.not.objectContaining({ first: expect.anything() }) })
    const t = dealt(['crew', 'monster', 'thief'], ['copycat', 'crew', 'crew']).to('copy')
    expect(end(t).room.round!.first).toMatchObject({ copied: null })
    expect(t.to('result').room.round!.verdict).not.toBeNull()
  })
  it('gives question 1 its whole 20 seconds, with nobody, some and everybody done', () => {
    for (const done of [0, 2, 4]) {
      const t = dealt(...TABLE).to('copy')
      for (let i = 0; i < done; i++) name(t, i, (i + 1) % 4)
      expect(t.room.round!.done.filter(Boolean)).toHaveLength(done)
      t.do({ type: 'tick' }, 19_999)
      expect(t.room.phase).toBe('copy')
      expect(t.do({ type: 'tick' }, 1).room.phase).toBe('night')
    }
  })
  it('gives it 20 seconds again after a pause, a nap and a restart, also when everybody is done', () => {
    for (const away of ['pause', 'was-away', 'restart'] as const) {
      const t = dealt(...TABLE).to('copy').allDo()
      t.now += 15_000
      if (away === 'pause') t.do({ type: 'pause', by: 'p1', phaseNo: t.room.phaseNo }).do({ type: 'resume', by: 'p2', phaseNo: t.room.phaseNo }, 600_000)
      else {
        t.do({ type: 'was-away' }, 600_000)
        if (away === 'restart') for (const s of t.seats) t.do({ type: 'disconnect', id: s.id })
      }
      expect(t.room.phase).toBe('copy')
      t.do({ type: 'tick' }, 19_999)
      expect(t.room.phase, away).toBe('copy')
      expect(t.do({ type: 'tick' }, 1).room.phase).toBe('night')
    }
  })
  it('asks two different things in question 1 and nothing else, until it is over', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const t = new Table(3 + (seed % 8), seed, copycatMixes).to('deal')
      const { first, dealt: cards, questions } = t.room.round!
      const own = cards.seats.map((r) => firstQuestion(r === 'copycat', first!.joke))
      expect(questions).toEqual(own)
      // Against the plan's own words, not the function that makes them. The Copycat can only play along when it knows the joke.
      const about = JOKES[first!.joke]
      cards.seats.forEach((card, i) => expect(questions[i]!.text).toBe(card === 'copycat'
        ? `Pick a player to copy. You see their card next: keep a straight face. The others are asked who ${about}.`
        : `Just for fun: who ${about}? Pick one player. The main board tells at the end.`))
      expect(t.to('copy').allDo().room.round).toMatchObject({ questions: own, first: { joke: first!.joke } })
      expect(Object.keys(t.room.round!.first!)).toEqual(['joke'])
      expect(end(t).room.round!.picks).toEqual(t.seats.map(() => null))
      const texts = (Object.keys(JOKES) as Joke[]).flatMap((joke) => [firstQuestion(true, joke).text, firstQuestion(false, joke).text])
      for (const q of t.room.round!.questions) expect(texts).not.toContain(q.text)
    }
  })
  it.each([0, 1, 3])('picks for the Copycat in seat %i what is missing: whom to copy, what to do with it, or both', (cat) => {
    for (const [one, two] of [[true, true], [true, false], [false, true], [false, false]]) {
      const t = dealt([0, 1, 2, 3].map((i) => (i === cat ? 'copycat' : 'chief'))).to('copy')
      if (one) name(t, cat, 2)
      end(t)
      const { copied } = t.room.round!.first!
      expect(copied).toMatchObject({ card: 'chief', byStation: !one })
      expect(copied!.seat).not.toBe(cat)
      if (one) expect(copied!.seat).toBe(2)
      expect(t.room.round!.questions[cat]!.takes).toEqual(['one-vat'])
      if (two) t.do({ type: 'choose', by: `p${cat}`, phaseNo: t.room.phaseNo, pick: { kind: 'vats', vats: [2] } })
      while (t.room.phase === 'night') t.wait()
      const events = t.room.round!.night!.events
      expect(events[0]).toEqual({ type: 'copycat-looks', seat: cat, target: copied!.seat, saw: 'chief' })
      expect(events[1]).toMatchObject({ type: 'chief-swaps', seat: cat, gave: 'copycat', ...(two ? { vat: 2 } : {}) })
    }
  })
  it('picks any of the others, and never the same one each time', () => {
    const seen = new Set<number>()
    for (let seed = 1; seed <= 40; seed++) seen.add(end(dealt(...TABLE, seed).to('copy')).room.round!.first!.copied!.seat)
    expect([...seen].sort()).toEqual([0, 2, 3])
  })
  it('counts an answer that comes in the step that ends question 1, for question 1 only', () => {
    const t = dealt(...TABLE).to('copy')
    t.now += 25_000
    name(t, 1, 0)
    expect(t.room.phase).toBe('night')
    expect(t.room.round!.first).toMatchObject({ answers: [null, { kind: 'seats', seats: [0] }, null, null], copied: { seat: 0, card: 'thief', byStation: false } })
    expect(t.room.round!.picks).toEqual([null, null, null, null])
    expect(t.room.round!.done).toEqual([false, false, false, false])
  })
  it('ignores a second tap for question 1 that arrives in question 2', () => {
    const t = dealt(...TABLE).to('copy')
    const { phaseNo } = t.room
    end(name(t, 1, 0)).do({ type: 'choose', by: 'p1', phaseNo, pick: { kind: 'seats', seats: [3] } })
    expect(t.room.round!.picks[1]).toBeNull()
  })
  it('asks a copied Monster, and the Copycat, something harmless', () => {
    const t = end(name(dealt(...TABLE).to('copy'), 1, 2))
    const names = t.room.round!.seats.map((s) => s.name)
    for (const [seat, other] of [[1, 2], [2, 1]] as const) expect(t.room.round!.questions[seat]!.text).toMatch(new RegExp(`^${names[other]} started out as a Monster too\\. Fake question: `))
    // Not copied, it is alone, and has a vat to pick.
    const u = end(name(dealt(...TABLE).to('copy'), 1, 0))
    expect(u.room.round!.questions[2]!.text).toMatch(/^You are the only Monster here/)
  })
  it('lets the crew win when a Copycat that counts as a Monster goes out', () => {
    const t = end(name(dealt(...TABLE).to('copy'), 1, 2))
    t.do({ type: 'choose', by: 'p0', phaseNo: t.room.phaseNo, pick: { kind: 'seats', seats: [3] } }).to('vote')
    for (const [i, seat] of [1, 0, 1, 1].entries()) t.do({ type: 'vote', by: `p${i}`, phaseNo: t.room.phaseNo, seat })
    while (t.room.phase === 'vote') t.wait()
    expect(t.room.round!.verdict).toMatchObject({ out: [1], winner: 'crew', winners: [0, 3], why: 'monster-out' })
  })
  it('tells the table at the end what it said to question 1, without the Copycat’s pick', () => {
    const ask = (said: (number | null)[]) => {
      const t = dealt(...TABLE).to('copy')
      said.forEach((whom, i) => { if (whom !== null) name(t, i, whom) })
      return publicView(end(t).to('result').room).result!.joke!
    }
    const about = ask([3, 3, 3, 0]).about
    expect(Object.keys(JOKES)).toContain(about)
    expect(ask([3, 3, 3, 0])).toEqual({ about, most: { seat: 3, votes: 2 } })
    expect(ask([3, 3, 0, null])).toEqual({ about, most: null }) // two, but one is the Copycat's
    expect(ask([null, 0, null, null])).toEqual({ about, most: null })
    expect(ask([3, null, null, null])).toEqual({ about, most: null }) // one voice isn't the table
    // Two at the top are a tie.
    const t = dealt(['copycat', 'monster', 'crew', 'crew', 'crew']).to('copy')
    for (const [i, whom] of [[0, 1], [1, 2], [2, 1], [3, 2], [4, 1]] as const) name(t, i, whom)
    expect(publicView(end(t).to('result').room).result!.joke!.most).toBeNull()
  })
  it('stays a little longer in question 2, for the one who only now knows what to do', () => {
    const t = end(dealt(...TABLE).to('copy'))
    expect(nextDeadline(t.allDo().room)).toBe(t.room.startedAt + 20_000)
  })
  it('draws a mix with the Copycat twice as often, and any other mix as before', () => {
    const [plain, cat] = [{ cards: mixes[5]![0]!.cards, crew: 0.5 }, { cards: copycatMixes[5]![0]!.cards, crew: 0.5 }]
    const count = (decks: typeof mixes) => {
      const drawn = [0, 0, 0, 0]
      for (let seed = 1; seed <= 3000; seed++) drawn[new Table(5, seed, decks).to('deal').room.lastMix!.index]!++
      return drawn
    }
    const [a, b, c] = count({ 5: [plain, plain, cat] })
    for (const [n, share] of [[a, 0.25], [b, 0.25], [c, 0.5]] as const) expect(n! / 3000).toBeCloseTo(share, 1)
    for (const n of count({ 5: [plain, plain, plain] }).slice(0, 3)) expect(n / 3000).toBeCloseTo(1 / 3, 1)
  })
  it('can deal only rounds with the Copycat, and the usual ones where there are none', () => {
    const [plain, cat] = [mixes[4]![0]!, copycatMixes[4]![0]!]
    expect(mixesWith('copycat', { 3: [plain], 4: [plain, cat, plain] })).toEqual({ 3: [plain], 4: [cat] })
    expect(mixesWith('copycat', { 4: [plain, cat] }, (cards) => !cards.includes('copycat')), 'a table that can’t play it').toEqual({ 4: [plain, cat] })
    expect(mixesWith('copycat', { 4: [plain, cat] }, canPlay), 'machines can').toEqual({ 4: [cat] })
  })
  it('opens a room saved by a build that knew no Copycat, in every phase', () => {
    for (const phase of ['lobby', 'deal', 'night', 'talk', 'vote', 'result'] as const) {
      const t = phase === 'lobby' ? new Table(4) : new Table(4).to(phase)
      expect(JSON.stringify(t.room)).not.toMatch(/"first"|copied/)
      t.room = readSaved(JSON.parse(JSON.stringify(t.room)), t.now)
      expect(JSON.stringify([publicView(t.room), phoneView(t.room, 'p1')])).not.toMatch(/copied|joke/)
      expect(t.do({ type: 'was-away' }).to('result').room.round!.verdict).not.toBeNull()
    }
  })
})
