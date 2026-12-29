import { describe, expect, it } from 'vitest'
import type { NightEvent } from '../src/game/engine'
import { ROLES, type Role } from '../src/game/roles'
import type { Room } from '../src/game/round'
import { parseMessage } from '../src/server/messages'
import { learned, phoneView, publicView } from '../src/server/views'
import { Table } from './helpers'
import { mulberry } from './rng'

const SECRET_PHASES = ['deal', 'night', 'dawn', 'talk', 'vote'] as const

/** Which fields of an event its own player may know. Written from the plan's table, apart from the code. */
const MAY_KNOW: Record<NightEvent['type'], string[]> = {
  'monsters-meet': ['seats'],
  'monster-looks': ['seat', 'vat', 'saw'],
  'superfan-sees': ['seat', 'monsters'],
  'psychic-player': ['seat', 'target', 'saw'],
  'psychic-vats': ['seat', 'vats', 'saw'],
  'thief-steals': ['seat', 'target', 'got'],
  'tech-swaps': ['seat', 'targets'],
  'chief-swaps': ['seat', 'vat'],
  'guard-checks': ['seat', 'saw'],
}

/** Change everything `seat` may not know (or, with null, everything a TV may not know). */
function scramble(room: Room, seat: number | null, rng: () => number): Room {
  const other = structuredClone(room)
  const r = other.round!
  const role = (): Role => ROLES[Math.floor(rng() * ROLES.length)]!
  const n = r.seats.length
  for (let i = 0; i < n; i++) {
    if (i === seat) continue
    r.dealt.seats[i] = role()
    r.done[i] = rng() < 0.5
    r.questions[i] = { text: 'other', takes: ['one-vat'] }
    r.picks[i] = rng() < 0.5 ? null : { kind: 'vats', vats: [1] }
    r.votes[i] = rng() < 0.5 ? null : (i + 1) % n
  }
  r.dealt.vats = [role(), role(), role()]
  for (const p of other.players) p.token = 'other'
  if (r.night) {
    r.night.dealt = r.dealt
    r.night.final = { seats: r.seats.map(role), vats: [role(), role(), role()] }
    r.night.events = r.night.events.flatMap((e): NightEvent[] => {
      const mine = seat !== null && (e.type === 'monsters-meet' ? e.seats.includes(seat) : e.seat === seat)
      if (!mine) return rng() < 0.5 ? [] : [{ type: 'guard-checks', seat: seat === 0 ? 1 : 0, saw: role() }]
      const copy = structuredClone(e) as unknown as Record<string, unknown>
      for (const key of Object.keys(copy)) if (key !== 'type' && !MAY_KNOW[e.type].includes(key)) copy[key] = role()
      return [copy as unknown as NightEvent]
    })
  }
  return other
}

describe('no screen learns what it may not know', () => {
  it('sends the same bytes when only secrets differ, for every seat and the TV, in every phase', () => {
    let compared = 0
    for (let seed = 1; seed <= 400; seed++) {
      const n = 3 + (seed % 8)
      const t = new Table(n, seed)
      const rng = mulberry(seed * 7919)
      for (const phase of SECRET_PHASES) {
        t.to(phase)
        // Half the time some seats have already finished.
        if (rng() < 0.5 && phase !== 'talk') t.allDo()
        expect(t.room.phase).toBe(phase)
        expect(JSON.stringify(publicView(scramble(t.room, null, rng)))).toBe(JSON.stringify(publicView(t.room)))
        for (let seat = 0; seat < n; seat++) {
          const id = t.seats[seat]!.id
          expect(JSON.stringify(phoneView(scramble(t.room, seat, rng), id))).toBe(JSON.stringify(phoneView(t.room, id)))
          compared++
        }
      }
    }
    expect(compared).toBeGreaterThan(10_000)
  })

  it('never puts a card, a token or a finished count in what everyone gets', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const t = new Table(3 + (seed % 8), seed)
      for (const phase of SECRET_PHASES) {
        t.to(phase)
        const { mix, ...rest } = publicView(t.room)
        expect(mix!.reduce((sum, c) => sum + c.count, 0)).toBe(t.seats.length + 3)
        const roles = new Set<unknown>(ROLES)
        JSON.stringify(rest, (key, value: unknown) => {
          expect(roles.has(value)).toBe(false)
          expect(['done', 'token', 'dealt', 'night', 'picks', 'votes']).not.toContain(key)
          return value
        })
      }
    }
  })

  it('leaves someone waiting for the next round with nothing', () => {
    const t = new Table(4).to('night').do({ type: 'join', id: 'late', token: 'x', name: 'Late' }).to('talk')
    expect(phoneView(t.room, 'late').you).toEqual({ id: 'late', seat: null, dealt: null, question: null, pick: null, learned: null, vote: null, done: false })
  })
})

describe('each phone does get its own secret', () => {
  it('holds the card, the question, the answer, what was learned and the vote', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 200; seed++) {
      const t = new Table(3 + (seed % 8), seed).to('deal')
      t.seats.forEach((s, i) => expect(phoneView(t.room, s.id).you).toMatchObject({ seat: i, dealt: t.room.round!.dealt.seats[i], question: null, learned: null }))
      t.to('night').allDo()
      t.seats.forEach((s, i) => expect(phoneView(t.room, s.id).you).toMatchObject({ question: t.room.round!.questions[i], pick: t.room.round!.picks[i], done: true, learned: null }))
      t.to('vote').allDo()
      t.seats.forEach((s, i) => {
        const { you } = phoneView(t.room, s.id)
        expect(you.vote).toBe(t.room.round!.votes[i])
        const mine = t.room.round!.night!.events.filter((e) => (e.type === 'monsters-meet' ? e.seats.includes(i) : e.seat === i))
        expect(you.learned!.map((f) => f.type)).toEqual(mine.map((e) => e.type))
        for (const f of you.learned!) seen.add(f.type)
      })
      t.to('result')
      const { result } = publicView(t.room)
      expect(result!.seats.map((s) => s.final)).toEqual(t.room.round!.night!.final.seats)
      expect(result!.events).toEqual(t.room.round!.night!.events)
    }
    expect([...seen].sort()).toEqual(Object.keys(MAY_KNOW).sort())
  })
})

describe('the event table, row by row', () => {
  const rows: [NightEvent, number, object][] = [
    [{ type: 'monsters-meet', seats: [0, 2, 3] }, 2, { type: 'monsters-meet', others: [0, 3] }],
    [{ type: 'monster-looks', seat: 1, vat: 2, saw: 'chief' }, 1, { type: 'monster-looks', vat: 2, saw: 'chief' }],
    [{ type: 'superfan-sees', seat: 1, monsters: [] }, 1, { type: 'superfan-sees', monsters: [] }],
    [{ type: 'psychic-player', seat: 1, target: 0, saw: 'monster' }, 1, { type: 'psychic-player', target: 0, saw: 'monster' }],
    [{ type: 'psychic-vats', seat: 1, vats: [0, 2], saw: ['crew', 'monster'] }, 1, { type: 'psychic-vats', vats: [0, 2], saw: ['crew', 'monster'] }],
    [{ type: 'thief-steals', seat: 1, target: 0, got: 'monster', gave: 'thief' }, 1, { type: 'thief-steals', target: 0, got: 'monster' }],
    [{ type: 'tech-swaps', seat: 1, targets: [0, 2], cards: ['monster', 'crew'] }, 1, { type: 'tech-swaps', targets: [0, 2] }],
    [{ type: 'chief-swaps', seat: 1, vat: 0, got: 'monster', gave: 'chief' }, 1, { type: 'chief-swaps', vat: 0 }],
    [{ type: 'guard-checks', seat: 1, saw: 'monster' }, 1, { type: 'guard-checks', saw: 'monster' }],
  ]
  it.each(rows)('$type', (event, seat, fact) => {
    expect(learned([event], seat)).toStrictEqual([fact])
    // The robbed, the swapped and everyone else are told nothing.
    for (let s = 0; s < 5; s++) if (s !== seat && !(event.type === 'monsters-meet' && event.seats.includes(s))) expect(learned([event], s)).toEqual([])
  })
  it('drops an event nobody has listed', () => {
    expect(learned([{ type: 'new-power', seat: 1, saw: 'monster' } as unknown as NightEvent], 1)).toEqual([])
  })
})

describe('questions', () => {
  it('come in the same shapes whether they matter or not', () => {
    const real = new Set<string>(), harmless = new Set<string>()
    for (let seed = 1; seed <= 600; seed++) {
      const { round } = new Table(3 + (seed % 8), seed).to('night').room
      const lone = round!.dealt.seats.filter((r) => r === 'monster').length === 1
      round!.dealt.seats.forEach((role, i) => {
        const power = ['psychic', 'thief', 'tech', 'chief'].includes(role) || (role === 'monster' && lone)
        ;(power ? real : harmless).add(round!.questions[i]!.takes.join())
      })
    }
    for (const shape of real) expect(harmless).toContain(shape)
    expect(harmless).toContain('two-vats')
  })
})

describe('messages from phones', () => {
  it('keeps known fields only and refuses the rest', () => {
    expect(parseMessage('{"type":"vote","phaseNo":3,"seat":1,"by":"p9","admin":true}')).toEqual({ type: 'vote', phaseNo: 3, seat: 1 })
    expect(parseMessage('{"type":"choose","phaseNo":3,"pick":{"kind":"vats","vats":[0,2]}}')).toEqual({ type: 'choose', phaseNo: 3, pick: { kind: 'vats', vats: [0, 2] } })
    for (const bad of ['', 'null', '[]', '{}', '{"type":"tick"}', '{"type":"disconnect","id":"p1"}', '{"type":"vote","seat":1}',
      '{"type":"vote","phaseNo":3,"seat":-1}', '{"type":"phone","token":"short"}', '{"type":"talk-length","minutes":600}',
      '{"type":"choose","phaseNo":3,"pick":{"kind":"vats","vats":[0,1,2]}}', '{"type":"choose","phaseNo":3,"pick":{"kind":"vats","vats":[3]}}',
      `{"type":"join","name":"${'x'.repeat(2000)}"}`]) expect(parseMessage(bad)).toBeNull()
    expect(parseMessage(new ArrayBuffer(4))).toBeNull()
  })
})
