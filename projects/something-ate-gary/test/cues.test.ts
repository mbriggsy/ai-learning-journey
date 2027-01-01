// What the main board may be heard to do. Every sound reaches the whole room, so a wrong one is a leak.
import { describe, expect, it } from 'vitest'
import { MACHINES } from '../src/bots/crew'
import type { Claim } from '../src/game/claims'
import type { NightEvent } from '../src/game/engine'
import { beatsFor, sceneStarts, voteLands } from '../src/client/beats'
import { cues, once, type Seen } from '../src/client/cues'
import { LINES } from '../src/client/lines'
import { clipOf, humOf, lineNo } from '../src/client/sound'
import type { PublicView } from '../src/server/views'

const heard = (list: ReturnType<typeof cues>) => list.map((c) => c.effect)
/** Looks at the board every quarter of a second, the way the page does, and gives everything heard. */
function listen(view: PublicView, from: number, to: number) {
  const out: string[] = []
  let last: Seen = { view, now: view.startedAt + from }
  for (let t = from + 250; t <= to; t += 250) { const next = { view, now: view.startedAt + t }; out.push(...heard(cues(last, next))); last = next }
  return out
}
function look(phase: PublicView['phase'], more: Partial<PublicView> = {}): PublicView {
  const players = ['Ann', 'Bo', 'Cy', 'Di'].map((name, i) => ({ id: `p${i}`, name, badge: i + 1, connected: true, seat: i }))
  return { code: 'WKDM', phase, phaseNo: 7, startedAt: 1_000_000, endsAt: phase === 'lobby' || phase === 'result' ? null : 1_300_000, pausedAt: null, talkMinutes: 5, players, captain: 'p0', mix: null, result: null, claims: [], ...more }
}
const result = (votes: (number | null)[], out: number[], events: NightEvent[] = []): NonNullable<PublicView['result']> => ({
  seats: votes.map((vote, i) => ({ id: `p${i}`, name: `P${i}`, badge: i + 1, dealt: 'crew', final: 'crew', moved: 'stayed', vote, out: out.includes(i), won: false, takenBy: null })),
  vats: { dealt: ['monster', 'crew', 'crew'], final: ['monster', 'crew', 'crew'], moved: ['stayed', 'stayed', 'stayed'] }, events, winner: 'nobody', why: 'no-monster-crew-out',
})

describe('the main board stays quiet', () => {
  it('when a phone falls asleep, wakes up, or the captain changes, in every phase', () => {
    for (const phase of ['lobby', 'deal', 'copy', 'night', 'talk', 'vote'] as const) {
      const a = look(phase)
      const b = look(phase, { captain: 'p2', players: a.players.map((p) => ({ ...p, connected: p.id !== 'p1' })) })
      for (const [x, y] of [[a, b], [b, a]] as const) expect(cues({ view: x, now: 1_020_000 }, { view: y, now: 1_020_250 })).toEqual([])
    }
  })
  it('after a load or a reconnect, whatever is on the board', () => {
    for (const phase of ['lobby', 'deal', 'copy', 'night', 'talk', 'vote'] as const) expect(cues(null, { view: look(phase), now: 1_000_000 })).toEqual([])
    expect(cues(null, { view: look('result', { result: result([1, 0, 1, 1], [1]) }), now: 1_000_100 })).toEqual([])
  })
  it('about anything it missed while the page was held up', () => {
    const view = look('result', { result: result([1, 0, 1, 1], [1]) })
    expect(cues({ view, now: view.startedAt }, { view, now: view.startedAt + 60_000 })).toEqual([])
  })
  it('when somebody joins in the middle of a round', () => {
    const a = look('night')
    const b = look('night', { players: [...a.players, { id: 'p9', name: 'Ed', badge: 5, connected: true, seat: null }] })
    expect(cues({ view: a, now: 1_020_000 }, { view: b, now: 1_020_250 })).toEqual([])
  })
})

describe('a machine’s bubble is heard', () => {
  const machines = look('talk').players.map((p, i) => (i < 1 ? p : { ...p, bot: 'decaf' }))
  const line = (by: number, at: number) => ({ by, at, says: [{ is: 'nobody' as const }], joke: null })
  const at = (ms: number, ...claims: ReturnType<typeof line>[]): Seen => ({ view: look('talk', { players: machines, claims, mix: [{ role: 'crew', count: 7 }] }), now: 1_000_000 + ms })
  it('once when it opens, also when the line reaches the board a moment late, and never again', () => {
    expect(heard(cues(at(30_000), at(30_250, line(1, 29_990))))).toEqual(['bot-decaf'])
    expect(heard(cues(at(30_250, line(1, 29_990)), at(30_500, line(1, 29_990))))).toEqual([])
    expect(cues(null, at(30_250, line(1, 29_990))), 'and not after a load').toEqual([])
  })
  it('never for a person, and for a machine behind a person only when its own line goes up', () => {
    expect(heard(cues(at(30_000), at(30_250, line(0, 29_990))))).toEqual([])
    const both = [line(0, 30_000), line(2, 31_000)] as const // the second waits until the first has been read
    expect(heard(cues(at(31_000, ...both), at(31_250, ...both)))).toEqual([])
    expect(heard(cues(at(34_000, ...both), at(36_000, ...both)))).toEqual(['bot-decaf'])
  })
  it('with the noise of the machine that talks, whatever it says, and the pop for one we don’t know', () => {
    const says = (bot: string, what: Claim['says'], joke: string | null = null) => {
      const view = look('talk', { players: machines.map((p, i) => (i === 2 ? { ...p, bot } : p)), claims: [{ by: 2, at: 29_990, says: what, joke }], mix: [{ role: 'crew', count: 7 }] })
      return heard(cues(at(30_000), { view, now: 1_030_250 }))
    }
    for (const { key } of MACHINES) {
      expect(says(key, [{ is: 'nobody' }])).toEqual([`bot-${key}`])
      expect(says(key, [{ is: 'dealt', role: 'monster' }], 'A joke.')).toEqual([`bot-${key}`])
    }
    expect(says('toaster', [{ is: 'nobody' }])).toEqual(['bubble'])
  })
  it('once for a filled table in the lobby: one join for each player, as for people', () => {
    const before = look('lobby', { players: machines.slice(0, 1) }), after = look('lobby', { players: machines })
    expect(heard(cues({ view: before, now: 1_000_100 }, { view: after, now: 1_000_200 }))).toEqual(['join', 'join', 'join'])
  })
})

describe('the main board is heard', () => {
  it('once for each new player in the lobby', () => {
    const a = look('lobby')
    const b = look('lobby', { players: [...a.players, { id: 'p8', name: 'Ed', badge: 5, connected: true, seat: null }, { id: 'p9', name: 'Flo', badge: 6, connected: true, seat: null }] })
    expect(heard(cues({ view: a, now: 1_000_100 }, { view: b, now: 1_000_200 }))).toEqual(['join', 'join'])
  })
  it('at the start of each phase, and ten seconds before the talk ends', () => {
    const before = { view: look('lobby', { phaseNo: 6 }), now: 999_900 }
    for (const [phase, effect] of [['deal', 'deal'], ['night', 'night'], ['talk', 'morning'], ['vote', 'vote']] as const) expect(heard(cues(before, { view: look(phase), now: 1_000_050 }))).toEqual([effect])
    expect(listen(look('talk'), 0, 300_000)).toEqual(['ten-left'])
    expect(listen(look('talk'), 0, 289_750)).toEqual([])
  })
  it('with one lights-out and one short sound in a night with two questions, and as before in any other', () => {
    const night = (mix: PublicView['mix']) => {
      const said: (string | undefined)[][] = []
      let last: Seen = { view: look('deal', { mix, phaseNo: 6 }), now: 999_900 }
      const phases = mix!.some((c) => c.role === 'copycat') ? (['copy', 'night'] as const) : (['night'] as const)
      phases.forEach((phase, i) => {
        const startedAt = 1_000_000 + i * 20_000
        const view = look(phase, { mix, phaseNo: 7 + i, startedAt, endsAt: startedAt + (phase === 'copy' ? 20_000 : 45_000) })
        for (let t = 0; t < 20_000; t += 250) { const next = { view, now: startedAt + t }; for (const c of cues(last, next)) said.push([c.effect, c.line]); last = next }
      })
      return said
    }
    expect(night([{ role: 'copycat', count: 1 }, { role: 'crew', count: 6 }])).toEqual([['night', 'copy'], ['deal', undefined]])
    expect(night([{ role: 'monster', count: 1 }, { role: 'crew', count: 6 }])).toEqual([['night', 'night']])
  })
  it('with another line when somebody does the same a second time in one film', () => {
    const view = { code: 'WKDM', phaseNo: 13, pausedAt: null }
    for (const line of ['film-thief', 'film-tech', 'film-chief'] as const) {
      expect(clipOf(line, view)).toMatch(/^film-(thief|tech|chief)-[1-9]$/)
      expect(clipOf(line, view, 1)).not.toBe(clipOf(line, view))
    }
  })
  it('with the same music under both questions of a night, and none while the clock stands still', () => {
    expect((['lobby', 'deal', 'copy', 'night', 'talk', 'vote', 'result'] as const).map((phase) => humOf({ phase, pausedAt: null }))).toEqual(['lobby', null, 'night', 'night', null, null, null])
    for (const phase of ['copy', 'night'] as const) expect(humOf({ phase, pausedAt: 1 })).toBeNull()
  })
  it('when the clock stops and starts, and the ten seconds still come once', () => {
    const run = look('talk')
    const stopped = look('talk', { pausedAt: 1_289_000 })
    // Stopped for a minute: the server moves both ends of the phase on by as much.
    const again = look('talk', { startedAt: 1_060_000, endsAt: 1_360_000 })
    expect(heard(cues({ view: run, now: 1_288_900 }, { view: stopped, now: 1_289_000 }))).toEqual(['pause'])
    expect(heard(cues({ view: stopped, now: 1_289_000 }, { view: stopped, now: 1_289_000 }))).toEqual([])
    expect(heard(cues({ view: stopped, now: 1_289_000 }, { view: again, now: 1_349_050 }))).toEqual(['resume'])
    expect(heard(cues({ view: again, now: 1_349_050 }, { view: again, now: 1_350_050 }))).toEqual(['ten-left'])
  })
  it('and the ten seconds come again when a pause in the last of them gave the talk more time', () => {
    const rang = cues({ view: look('talk'), now: 1_289_900 }, { view: look('talk'), now: 1_290_050 })
    // Started again after three minutes: everyone gets twenty seconds, so the talk is longer than it was.
    const longer = look('talk', { startedAt: 1_180_000, endsAt: 1_495_000 })
    const again = cues({ view: longer, now: 1_484_900 }, { view: longer, now: 1_485_050 })
    expect([heard(rang), heard(again)]).toEqual([['ten-left'], ['ten-left']])
    expect(again[0]!.id).not.toBe(rang[0]!.id)
  })
  it('for the result one beat at a time, never before the board shows it', () => {
    const night: NightEvent[] = [{ type: 'monster-looks', seat: 0, vat: 1, saw: 'crew' }, { type: 'tech-swaps', seat: 1, targets: [0, 2], cards: ['monster', 'crew'] }]
    for (const [votes, out, opens, airlock] of [[[1, 0, 1, 1], [1], 'film', ['somebody-out']], [[1, 2, 3, null], [], 'nobody-out', []]] as const) {
      const view = look('result', { result: result([...votes], [...out], night) })
      const beats = beatsFor(view.result!)
      const { starts, closing } = sceneStarts(night, votes.length)
      const cast = votes.filter((v) => v !== null).length
      expect(cues({ view: look('vote', { phaseNo: 6 }), now: 999_900 }, { view, now: 1_000_100 })).toEqual([]) // the phase itself says nothing
      expect(listen(view, 0, voteLands(cast - 1) + 250)).toEqual(Array(cast).fill('thud'))
      expect(listen(view, voteLands(cast - 1) + 250, beats.film - 250)).toEqual([])
      // Each sound is held to its own moment: the look at its cut, the swap as the cards cross, the winner last.
      const due = [[beats.film, opens], [beats.film + starts[0]!, 'look'], [beats.film + starts[1]! + 3_000, 'swap'], [beats.film + closing.at, 'morning'],
        ...airlock.map((effect) => [beats.out, effect] as const), [beats.ending, 'win-nobody']] as const
      let from = beats.film - 250
      for (const [at, effect] of due) {
        expect(listen(view, from, at - 250)).toEqual([])
        expect(listen(view, at - 250, at)).toEqual([effect])
        from = at
      }
      expect(listen(view, from, from + 60_000)).toEqual([])
    }
  })
  it('for what the Copycat copies, and with another line when somebody does the same later in the night', () => {
    const swap = (seat: number): NightEvent => ({ type: 'tech-swaps', seat, targets: [2, 3], cards: ['crew', 'crew'] })
    const view = look('result', { result: result([1, 0, 1, 1], [1], [{ type: 'copycat-looks', seat: 0, target: 1, saw: 'tech' }, swap(0), { type: 'guard-checks', seat: 2, saw: 'crew' }, swap(1)]) })
    const { film } = beatsFor(view.result!)
    const said: (string | number | undefined)[][] = []
    for (let t = film; t < film + 32_000; t += 250) for (const c of cues({ view, now: view.startedAt + t }, { view, now: view.startedAt + t + 250 })) said.push([(t + 250 - film) / 1000, c.effect, c.line, c.again])
    expect(said).toEqual([[5, 'look', undefined, undefined], [12, 'swap', 'film-tech', undefined], [16, 'look', undefined, undefined], [23, 'swap', 'film-tech', 1], [27, 'morning', 'film-end', undefined]])
  })
  it('for a meeting once the light is on', () => {
    const view = look('result', { result: result([1, 0, 1, 1], [1], [{ type: 'monsters-meet', seats: [0, 1] }]) })
    const cut = beatsFor(view.result!).film + sceneStarts(view.result!.events, 4).starts[0]!
    expect(listen(view, cut - 250, cut + 750)).toEqual([])
    expect(listen(view, cut + 750, cut + 1_000)).toEqual(['meet'])
  })
})

it('no line comes back before the others of its kind were heard', () => {
  for (const moment of Object.keys(LINES) as (keyof typeof LINES)[]) {
    const n = LINES[moment].length
    for (const code of ['WKDM', 'BCDF']) expect(new Set(Array.from({ length: n }, (_, round) => lineNo(moment, code, round))).size).toBe(n)
  }
})

it('four who sit down in one tap are heard once', () => {
  const full = look('lobby'), one = { ...full, players: full.players.slice(0, 1) }
  const list = cues({ view: one, now: 1_000_000 }, { view: full, now: 1_000_250 })
  expect([heard(list), heard(once(list))]).toEqual([['join', 'join', 'join'], ['join']])
})
