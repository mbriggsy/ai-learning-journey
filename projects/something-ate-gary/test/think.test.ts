// What the machines think and say. The one thing no measurement would notice is a machine that peeks, so that comes first.
import { describe, expect, it } from 'vitest'
import { vote, speak } from '../src/bots/play'
import { believe, talesOf } from '../src/bots/think'
import { opinion, talkIn, type Claim, type Said } from '../src/game/claims'
import type { Role } from '../src/game/roles'
import { phoneView } from '../src/server/views'
import { mixes, Table } from './helpers'
import { mulberry } from './rng'
import { dealt, judges, machinesOn, many, MIX, night, seen, took } from './thinking'

machinesOn(mixes)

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
