// The machines again, with the Copycat on the card list.
import { describe, expect, it } from 'vitest'
import { speak } from '../src/bots/play'
import { believe, talesOf } from '../src/bots/think'
import { talkIn, type Said } from '../src/game/claims'
import type { Role } from '../src/game/roles'
import { wordsOf } from '../src/game/said'
import type { Fact, PhoneView } from '../src/server/views'
import { copycatMixes } from './helpers'
import { mulberry } from './rng'
import { dealt, judges, machinesOn, many, night, seen, took } from './thinking'

machinesOn(copycatMixes)

describe('the Copycat among machines', () => {
  const CATS: Role[] = ['monster', 'monster', 'copycat', 'chief', 'tech', 'psychic', 'crew', 'crew']
  const copied = (seat: number, role: Role): Said => ({ is: 'copied', seat, role })
  const mindOf = (v: PhoneView, seed = 3) => { const t = talkIn(v); return believe(t.cards, talesOf(t), v.you, mulberry(seed)) }
  /** How likely one of these two should go, over several walks: in a clash, one walk alone may lean either way. */
  const either = (v: PhoneView, a: number, b: number) => { const all = Array.from({ length: 12 }, (_, i) => mindOf(v, i * 31 + 1).win); return all.reduce((sum, win) => sum + win[a]! + win[b]!, 0) / all.length }
  it('owns up to the Monster it copied when somebody took its card, and says whose that was', () => {
    const v = seen(['monster', 'monster', 'copycat', 'thief', 'chief', 'crew', 'crew', 'crew'], 2, 'copycat', [{ type: 'monsters-meet', others: [3] }],
      [[2, dealt('copycat'), copied(3, 'crew')], [3, dealt('crew')], [4, dealt('chief'), night({ type: 'chief-swaps', vat: 1 })], [0, dealt('thief'), took(2, 'copycat')]], { seat: 3, card: 'monster', byStation: false })
    const own = judges(v).find((s) => s.some((x) => x.is === 'taken'))
    expect(own).toEqual([dealt('copycat'), copied(3, 'monster'), { is: 'taken', seat: 0, how: 'stole' }])
    expect(wordsOf(talkIn(v), 2, own!)).toBe('I lied before. I was dealt the Copycat. I copied Chirp’s card: the Monster. Ann took my card.')
  })
  it('says the card that a Copycat says it copied from it, when it lies', () => {
    const v = seen(CATS, 2, 'monster', [{ type: 'monsters-meet', others: [3] }], [[3, dealt('copycat'), copied(2, 'chief'), night({ type: 'chief-swaps', vat: 1 })]])
    for (const says of many(20, (rng) => speak(v, { seat: 2, does: 'open', joke: false }, rng).says)) expect(says[0]).toEqual(dealt('chief'))
  })
  it('but not when it is a person who never was at the meeting: naming any card would tell them who lies', () => {
    for (const card of ['monster', 'superfan'] as const) {
      const cards: Role[] = ['monster', 'superfan', 'copycat', 'chief', 'tech', 'psychic', 'crew', 'crew']
      const v = seen(cards, 2, card, [], [[0, dealt('copycat'), copied(2, 'chief'), night({ type: 'chief-swaps', vat: 1 })]])
      const same = many(60, (rng) => speak(v, { seat: 2, does: 'open', joke: false }, rng).says).filter((says) => says[0]!.is === 'dealt' && says[0]!.role === 'chief').length
      expect(same / 60, `as often as anybody, dealt the ${card}`).toBeLessThan(0.45)
    }
  })
  it('counts as what it copied, wherever it is now', () => {
    const mind = mindOf(seen(CATS, 2, 'copycat', [{ type: 'monsters-meet', others: [3] }], [], { seat: 3, card: 'monster', byStation: false }))
    expect([mind.selfMonster > 0.6, mind.monster[2]! > 0.6, mind.monster[3]! > 0.6]).toEqual([true, true, true])
    const crew = mindOf(seen(CATS, 2, 'copycat', [], [], { seat: 3, card: 'crew', byStation: false }))
    expect(crew.selfMonster).toBeLessThan(0.3)
  })
  it('may be one of the Monsters somebody met, and is believed to be when it says it is the Copycat', () => {
    // Three at the meeting and two cards: one of them is the Copycat, whoever that is.
    const mind = mindOf(seen(CATS, 2, 'monster', [{ type: 'monsters-meet', others: [3, 4] }], []))
    for (const s of [3, 4]) expect(mind.monster[s]).toBeGreaterThan(0.6)
  })
  it('swapped before anybody looked: what a Psychic saw there makes nobody a liar', () => {
    // I saw the Night Guard at Vic. Vic says he was Regular Crew, and Chirp says he was the Night Guard.
    const cards: Role[] = ['monster', 'monster', 'copycat', 'guard', 'tech', 'psychic', 'crew', 'crew']
    const said: [number, ...Said[]][] = [[1, dealt('crew')], [3, dealt('guard')]]
    const look: Fact[] = [{ type: 'psychic-player', target: 1, saw: 'guard' }]
    const before = either(seen(cards, 2, 'psychic', look, said), 1, 3), cat: [number, ...Said[]] = [4, dealt('copycat'), copied(0, 'tech'), night({ type: 'tech-swaps', targets: [1, 3] })]
    expect(before).toBeGreaterThan(0.4)
    expect(either(seen(cards, 2, 'psychic', look, [...said, cat]), 1, 3)).toBeLessThan(0.25)
  })
})
