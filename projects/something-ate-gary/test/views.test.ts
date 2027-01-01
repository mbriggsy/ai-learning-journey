import { describe, expect, it } from 'vitest'
import { acting, choiceNeeded, deal, type Deal, type NightEvent } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { questionFor } from '../src/game/questions'
import { ROLES, type Counted, type Role } from '../src/game/roles'
import type { Room } from '../src/game/round'
import { parseMessage } from '../src/server/messages'
import { learned, phoneView, publicView, whatMoved } from '../src/server/views'
import { copycatMixes, Table } from './helpers'
import { mulberry } from './rng'

const SECRET_PHASES = ['deal', 'night', 'talk', 'vote'] as const
const COPYCAT_PHASES = ['deal', 'copy', 'night', 'talk', 'vote'] as const

/** Which fields of an event its own player may know. Written from the plan's table, apart from the code. */
const MAY_KNOW: Record<NightEvent['type'], string[]> = {
  'copycat-looks': [], // the Copycat's phone hears it another way: `copied`
  'monsters-meet': ['seats'],
  'monster-looks': ['seat', 'vat', 'saw'],
  'superfan-sees': ['seat', 'monsters'],
  'pair-meets': ['seats'],
  'psychic-player': ['seat', 'target', 'saw'],
  'psychic-vats': ['seat', 'vats', 'saw'],
  'thief-steals': ['seat', 'target', 'got'],
  'tech-swaps': ['seat', 'targets'],
  'chief-swaps': ['seat', 'vat'],
  'guard-checks': ['seat', 'saw'],
}

const isMine = (e: NightEvent, seat: number): boolean => ('seats' in e ? e.seats.includes(seat) : e.seat === seat)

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
  if (r.first) {
    r.first.answers = r.first.answers?.map((pick, i) => (i === seat ? pick : rng() < 0.5 ? null : { kind: 'seats', seats: [(i + 1) % n] }))
    const mine = seat !== null && r.dealt.seats[seat] === 'copycat'
    if ('copied' in r.first && !mine) r.first.copied = rng() < 0.2 ? null : { seat: Math.floor(rng() * n), card: 'crew', byStation: rng() < 0.5 }
  }
  if (r.night) {
    r.night.dealt = r.dealt
    r.night.final = { seats: r.seats.map(role), vats: [role(), role(), role()] }
    r.night.events = r.night.events.flatMap((e): NightEvent[] => {
      const mine = seat !== null && isMine(e, seat)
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
    const dealt = new Set<Role>()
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
          dealt.add(t.room.round!.dealt.seats[seat]!)
          expect(JSON.stringify(phoneView(scramble(t.room, seat, rng), id))).toBe(JSON.stringify(phoneView(t.room, id)))
          compared++
        }
      }
    }
    expect(compared).toBeGreaterThan(10_000)
    expect([...dealt].sort(), 'every card was in somebody’s hand').toEqual(ROLES.filter((r) => r !== 'copycat').sort()) // the Copycat has a loop of its own
  })

  it('keeps it all in a round with the Copycat too, for whoever was dealt it, holds it now, or saw it', () => {
    const copied = new Set<Counted>()
    let holdsIt = 0, sawIt = 0, inVat = 0
    for (let seed = 1; seed <= 600; seed++) {
      const n = 3 + (seed % 8)
      const t = new Table(n, seed, copycatMixes)
      const rng = mulberry(seed * 104_729)
      for (const phase of COPYCAT_PHASES) {
        t.to(phase)
        if (rng() < 0.5 && phase !== 'talk') t.allDo()
        expect(t.room.phase).toBe(phase)
        expect(JSON.stringify(publicView(scramble(t.room, null, rng)))).toBe(JSON.stringify(publicView(t.room)))
        const round = t.room.round!
        for (let seat = 0; seat < n; seat++) {
          const { id } = t.seats[seat]!
          const view = phoneView(t.room, id)
          expect(JSON.stringify(phoneView(scramble(t.room, seat, rng), id))).toBe(JSON.stringify(view))
          // What was copied reaches one phone, and not before question 1 is over.
          const dealtIt = round.dealt.seats[seat] === 'copycat'
          expect('copied' in view.you, `${phase}, seat ${seat}`).toBe(dealtIt && phase !== 'deal' && phase !== 'copy')
          if (view.you.copied) copied.add(view.you.copied.card)
          if (phase === 'talk' && !dealtIt && round.night!.final.seats[seat] === 'copycat') holdsIt++
          if (phase === 'talk' && !dealtIt && view.you.learned!.some((f) => f.type === 'guard-checks' && f.saw === 'copycat')) sawIt++
        }
        if (!round.dealt.seats.includes('copycat')) inVat++
      }
    }
    expect([...copied].sort(), 'every card was copied').toEqual(ROLES.filter((r) => r !== 'copycat').sort())
    expect(holdsIt).toBeGreaterThan(0)
    expect(sawIt).toBeGreaterThan(0)
    expect(inVat).toBeGreaterThan(0)
  })

  it.each([['one question', undefined, SECRET_PHASES], ['two questions', copycatMixes, COPYCAT_PHASES]] as const)('never puts a card, a token or a finished count in what everyone gets: %s', (_, decks, phases) => {
    for (let seed = 1; seed <= 50; seed++) {
      const t = new Table(3 + (seed % 8), seed, decks)
      for (const phase of phases) {
        t.to(phase)
        const { mix, claims, ...rest } = publicView(t.room)
        expect(claims, 'nothing is claimed at a table of people').toEqual([])
        expect(mix!.reduce((sum, c) => sum + c.count, 0)).toBe(t.seats.length + 3)
        const roles = new Set<unknown>(ROLES)
        JSON.stringify(rest, (key, value: unknown) => {
          expect(roles.has(value)).toBe(false)
          expect(['done', 'token', 'dealt', 'night', 'picks', 'votes', 'first', 'copied', 'joke', 'answers']).not.toContain(key)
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
      t.to('talk')
      t.seats.forEach((s, i) => {
        const { you } = phoneView(t.room, s.id)
        const mine = t.room.round!.night!.events.filter((e) => isMine(e, i))
        expect(you.learned!.map((f) => f.type)).toEqual(mine.map((e) => e.type))
        for (const f of you.learned!) seen.add(f.type)
      })
      t.to('vote').allDo()
      t.seats.forEach((s, i) => expect(phoneView(t.room, s.id).you.vote).toBe(t.room.round!.votes[i]))
      t.to('result')
      const { result } = publicView(t.room)
      expect(result!.seats.map((s) => s.final)).toEqual(t.room.round!.night!.final.seats)
      expect(result!.events).toEqual(t.room.round!.night!.events)
    }
    expect([...seen].sort()).toEqual(Object.keys(MAY_KNOW).filter((type) => type !== 'copycat-looks').sort())
  })
})

describe('what the Copycat copied', () => {
  it('is on its own phone as it was stored, and on the result for everybody', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const t = new Table(3 + (seed % 8), seed, copycatMixes).to('copy')
      // Now and then nobody answers, and the station picks.
      if (seed % 3 === 0) t.wait()
      t.to('talk')
      const { first, dealt } = t.room.round!
      const cat = dealt.seats.indexOf('copycat')
      if (cat >= 0) expect(first!.copied!.byStation).toBe(seed % 3 === 0)
      if (cat >= 0) expect(phoneView(t.room, t.seats[cat]!.id).you.copied).toStrictEqual(first!.copied)
      const { result } = publicView(t.to('result').room)
      expect(result!.copied).toBe(first!.copied?.card ?? null)
      if (cat >= 0) expect(first!.copied!.card).toBe(dealt.seats[first!.copied!.seat])
      // The joke leaves out whoever was dealt the Copycat, and not whoever holds it by now.
      const named = first!.answers!.flatMap((a, i) => (i !== cat && a?.kind === 'seats' ? a.seats : []))
      const count = t.seats.map((_, i) => named.filter((s) => s === i).length), most = Math.max(...count)
      expect(result!.joke).toEqual({ about: first!.joke, most: most > 1 && count.filter((c) => c === most).length === 1 ? { seat: count.indexOf(most), votes: most } : null })
    }
  })
})

describe('the event table, row by row', () => {
  const rows: [NightEvent, number, object][] = [
    [{ type: 'monsters-meet', seats: [0, 2, 3] }, 2, { type: 'monsters-meet', others: [0, 3] }],
    [{ type: 'monster-looks', seat: 1, vat: 2, saw: 'chief' }, 1, { type: 'monster-looks', vat: 2, saw: 'chief' }],
    [{ type: 'superfan-sees', seat: 1, monsters: [] }, 1, { type: 'superfan-sees', monsters: [] }],
    [{ type: 'pair-meets', seats: [1, 3] }, 3, { type: 'pair-meets', others: [1] }],
    [{ type: 'pair-meets', seats: [1] }, 1, { type: 'pair-meets', others: [] }],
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
    for (let s = 0; s < 5; s++) if (!isMine(event, s)) expect(learned([event], s)).toEqual([])
  })
  it('drops an event nobody has listed', () => {
    expect(learned([{ type: 'new-power', seat: 1, saw: 'monster' } as unknown as NightEvent], 1)).toEqual([])
  })
})

describe('questions', () => {
  // Written apart from the code: which card can make a phone tap each shape.
  const cause: Record<string, Role[]> = { 'one-player,two-vats': ['psychic'], 'one-player': ['thief'], 'two-players': ['tech'], 'one-vat': ['monster', 'chief'] }
  // Question 2 of a round with the Copycat goes by what it copied, so these play the acting deal.
  it.each([['any mix we deal', MIXES], ['the Copycat’s own test mixes', copycatMixes]])('never tap in a shape that no card in this round could cause: %s', (_, decks) => {
    for (const options of Object.values(decks)) for (const { cards } of options) {
      const n = cards.length - 3
      const real = new Set<string>(), harmless = new Set<string>()
      const rng = mulberry(n * 31 + cards.join().length)
      for (let i = 0; i < 400; i++) {
        const printed = deal(cards, n, rng)
        const cat = printed.seats.indexOf('copycat')
        const dealt = acting(printed, cat < 0 ? null : (cat + 1 + Math.floor(rng() * (n - 1))) % n)
        for (let seat = 0; seat < n; seat++) {
          const shape = questionFor(dealt, seat, { names: dealt.seats.map((_, i) => `P${i}`), cat: cat >= 0 }, rng).takes.join()
          ;(choiceNeeded(dealt, seat) === 'none' ? harmless : real).add(shape)
          expect(cause[shape]!.some((role) => cards.includes(role)), `${shape} in ${cards.join()}`).toBe(true)
        }
      }
      // And nobody who really acts stands out: every shape a real question has, a sleeper can have too.
      expect([...harmless].sort()).toEqual([...real].sort())
    }
  })
})

describe('what a card says before the harmless question', () => {
  const names = ['Me', 'Toner', 'Bo', 'Di', 'Vic']
  const vats: Role[] = ['chief', 'crew', 'crew']
  const ask = (seats: Role[], cat: boolean) => questionFor({ seats, vats }, 0, { names, cat }, () => 0).text
  // Typed from plan 009, not taken from the code. The Copycat's own seat holds the card it copied by then.
  it.each<[string, Role[], string, string]>([
    ['a Monster with one other', ['monster', 'monster', 'crew'], 'Toner was dealt a Monster too.', 'Toner started out as a Monster too.'],
    ['a Monster with two others', ['monster', 'monster', 'monster', 'crew'], 'Toner and Bo were dealt Monsters too.', 'Toner and Bo started out as Monsters too.'],
    ['a Superfan with one Monster', ['superfan', 'crew', 'monster'], 'Bo was dealt a Monster.', 'Bo started out as a Monster.'],
    ['a Superfan with three', ['superfan', 'monster', 'monster', 'monster'], 'Toner, Bo and Di were dealt Monsters.', 'Toner, Bo and Di started out as Monsters.'],
    ['a Superfan with none', ['superfan', 'crew', 'pair'], 'No player was dealt a Monster.', 'No player was dealt a Monster.'],
    ['a Clone with the other', ['pair', 'crew', 'crew', 'crew', 'pair'], 'Vic was dealt the other Clone.', 'Vic started out as a Clone too.'],
    ['a Clone alone', ['pair', 'monster', 'crew'], 'The other Clone was dealt to a vat.', 'No other player was dealt a Clone.'],
    ['the Night Guard', ['guard', 'monster', 'crew'], 'You see your card again at dawn.', 'You see your card again at dawn.'],
  ])('%s', (_, seats, plain, cat) => {
    expect(ask(seats, false).split('which')[0]).toBe(`${plain} Fake question: `)
    expect(ask(seats, true).split('which')[0]).toBe(`${cat} Fake question: `)
  })
  it('sleepers and the only Monster are told nothing about anybody', () => {
    expect(ask(['crew', 'monster', 'monster'], false)).toBe('You sleep tonight. Play along, so nobody can tell: which vat looks the least cursed? Pick one vat.')
    expect(ask(['monster', 'superfan', 'pair'], false)).toBe('You are the only Monster here. Pick a vat to look in. At dawn, you see its card.')
  })

  // `scramble` above can't see this: it leaves a player's own stored question alone.
  const told: Partial<Record<Role, Role>> = { monster: 'monster', superfan: 'monster', pair: 'pair' }
  it.each([['any mix we deal', MIXES], ['the Copycat’s own test mixes', copycatMixes]])('the whole question changes when somebody they may know of moves, and never otherwise: %s', (_, decks) => {
    let same = 0, other = 0
    for (const options of Object.values(decks)) for (const { cards } of options) {
      const n = cards.length - 3, rng = mulberry(n * 17 + cards.join().length)
      const table = { names: cards.slice(3).map((_, i) => `P${i}.`), cat: cards.includes('copycat') }
      for (let i = 0; i < 300; i++) {
        const [a, b] = [deal(cards, n, rng), deal(cards, n, rng)].map((d) => {
          const cat = d.seats.indexOf('copycat')
          return acting(d, cat < 0 ? null : (cat + 1 + Math.floor(rng() * (n - 1))) % n)
        }) as [Deal, Deal]
        // The same list of cards, as on the main board. What the Copycat copied can change it, so those rounds don't compare.
        if ([...a.seats, ...a.vats].sort().join() !== [...b.seats, ...b.vats].sort().join()) continue
        for (let seat = 0; seat < n; seat++) {
          if (a.seats[seat] !== b.seats[seat]) continue
          const met = (d: Deal) => d.seats.flatMap((r, s) => (s !== seat && r === told[d.seats[seat]!] ? [s] : [])).join()
          const [qa, qb] = [a, b].map((d) => questionFor(d, seat, table, mulberry(i)))
          if (met(a) === met(b)) { same++; expect(qa).toEqual(qb) } else { other++; expect(qa!.text).not.toBe(qb!.text) }
        }
      }
    }
    expect(Math.min(same, other)).toBeGreaterThan(200)
  })
})

describe('what the result says moved', () => {
  it('follows the cards, not their names', () => {
    const steal: NightEvent = { type: 'thief-steals', seat: 0, target: 1, got: 'monster', gave: 'thief' }
    const swap = (a: number, b: number): NightEvent => ({ type: 'tech-swaps', seat: 2, targets: [a, b], cards: ['monster', 'monster'] })
    expect(whatMoved([swap(0, 1)], 4, 3)).toEqual({ seats: ['swapped', 'swapped', 'stayed', 'stayed'], vats: ['stayed', 'stayed', 'stayed'] })
    expect(whatMoved([steal, swap(0, 1)], 4, 3).seats).toEqual(['came-back', 'came-back', 'stayed', 'stayed'])
    expect(whatMoved([{ type: 'chief-swaps', seat: 3, vat: 1, got: 'crew', gave: 'chief' }], 4, 3)).toEqual({ seats: ['stayed', 'stayed', 'stayed', 'swapped'], vats: ['stayed', 'swapped', 'stayed'] })
  })
})

describe('who went along with whom', () => {
  /** A finished round with these cards, all still where they were dealt, and these votes. */
  const after = (cards: Role[], votes: number[]): Room => {
    const t = new Table(cards.length).to('vote')
    const round = t.room.round!
    round.night!.final.seats = cards
    t.seats.forEach((s, i) => t.do({ type: 'vote', by: s.id, phaseNo: t.room.phaseNo, seat: votes[i]! }))
    while (t.room.phase !== 'result') t.wait()
    return t.room
  }
  it('says so for the one taken along, and names the first seat when it was the first seat', () => {
    const seats = publicView(after(['dragger', 'crew', 'monster', 'crew'], [2, 0, 1, 0])).result!.seats
    expect(seats.map((s) => [s.out, s.takenBy])).toEqual([[true, null], [false, null], [true, 0], [false, null]])
    expect(seats.map((s) => s.won)).toEqual([true, true, false, true])
  })
  it('still draws a round that an older build finished, on the main board and on a phone', () => {
    const room = after(['crew', 'crew', 'monster', 'crew'], [2, 2, 1, 2])
    delete room.round!.verdict!.taken
    for (const view of [publicView(room), phoneView(room, 'p1')]) {
      expect(view.result!.seats.map((s) => [s.out, s.takenBy])).toEqual([[false, null], [false, null], [true, null], [false, null]])
    }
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
