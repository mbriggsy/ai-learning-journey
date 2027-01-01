// What the machines think and say with the Copycat on the card list. Whether they peek is in cheat.test.ts.
import { describe, expect, it } from 'vitest'
import { speak } from '../src/bots/play'
import { believe, talesOf } from '../src/bots/think'
import { talkIn, type Said } from '../src/game/claims'
import type { Role } from '../src/game/roles'
import { wordsOf } from '../src/game/said'
import type { Fact, PhoneView } from '../src/server/views'
import { mulberry } from './rng'
import { dealt, judges, many, night, seen, took } from './thinking'

/** How likely each seat should go, over several walks: in a clash, one walk alone may lean either way. */
const wins = (v: PhoneView): number[] => {
  const talk = talkIn(v), all = Array.from({ length: 12 }, (_, i) => believe(talk.cards, talesOf(talk), v.you, mulberry(i * 31 + 1)).win)
  return v.players.map((_, seat) => all.reduce((sum, win) => sum + win[seat]!, 0) / all.length)
}
describe('the Copycat among machines', () => {
  const CATS: Role[] = ['monster', 'monster', 'copycat', 'chief', 'tech', 'psychic', 'crew', 'crew']
  const copied = (seat: number, role: Role): Said => ({ is: 'copied', seat, role })
  const mindOf = (v: PhoneView, seed = 3) => { const t = talkIn(v); return believe(t.cards, talesOf(t), v.you, mulberry(seed)) }
  const either = (v: PhoneView, a: number, b: number) => { const win = wins(v); return win[a]! + win[b]! }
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
    // The Superfan saw that person, and wasn't there either: a Monster with a phone must not learn who it is.
    for (const [card, learned] of [['monster', []], ['superfan', []], ['superfan', [{ type: 'superfan-sees', monsters: [0] }]]] as [Role, Fact[]][]) {
      const cards: Role[] = ['monster', 'superfan', 'copycat', 'chief', 'tech', 'psychic', 'crew', 'crew']
      const v = seen(cards, 2, card, learned, [[0, dealt('copycat'), copied(2, 'chief'), night({ type: 'chief-swaps', vat: 1 })]])
      const same = many(60, (rng) => speak(v, { seat: 2, does: 'open', joke: false }, rng).says).filter((says) => says[0]!.is === 'dealt' && says[0]!.role === 'chief').length
      expect(same / 60, `as often as anybody, dealt the ${card}`).toBeLessThan(0.45)
    }
  })
  it('nor is a person named as the other Clone by a machine they never met', () => {
    const cards: Role[] = ['monster', 'superfan', 'copycat', 'pair', 'pair', 'psychic', 'crew', 'chief']
    const cat: [number, ...Said[]] = [0, dealt('copycat'), copied(2, 'pair')]
    const clones = (card: Role, learned: Fact[]) => many(80, (rng) => speak(seen(cards, 2, card, learned, [cat]), { seat: 2, does: 'open', joke: false }, rng).says).filter((says) => says[0]!.is === 'dealt' && says[0]!.role === 'pair')
    for (const says of [...clones('monster', []), ...clones('superfan', [{ type: 'superfan-sees', monsters: [0] }])]) expect(says[1]).toEqual(night({ type: 'pair-meets', others: [] }))
    const friend = clones('monster', [{ type: 'monsters-meet', others: [0] }])
    expect(friend.length).toBeGreaterThan(40)
    for (const says of friend) expect(says[1]).toEqual(night({ type: 'pair-meets', others: [0] }))
  })
  it('took a card first: whoever owns up says so, and not that the Brain Thief did', () => {
    const cards: Role[] = ['monster', 'monster', 'copycat', 'thief', 'tech', 'crew', 'crew', 'crew']
    const v = seen(cards, 2, 'monster', [{ type: 'monsters-meet', others: [3] }], [[2, dealt('crew')], [3, dealt('crew')], [0, dealt('thief'), took(2, 'copycat')], [4, dealt('copycat'), copied(0, 'thief'), took(2, 'crew')]])
    const own = judges(v).filter((says) => says.some((s) => s.is === 'taken'))
    expect(own.length).toBeGreaterThan(5)
    for (const says of own) expect(says).toEqual([dealt('monster'), { is: 'taken', seat: 4, how: 'stole' }])
  })
  it('hardly ever turns on the one it says it copied, when they agree', () => {
    const v = (...more: [number, ...Said[]][]) => seen(CATS, 2, 'copycat', [{ type: 'monsters-meet', others: [3] }], [[0, dealt('crew')], [2, dealt('copycat'), copied(0, 'crew')], [3, dealt('crew')], [4, dealt('psychic'), night({ type: 'psychic-vats', vats: [0, 1], saw: ['crew', 'tech'] })], ...more], { seat: 3, card: 'monster', byStation: false })
    const names = judges(v()).flatMap((says) => says.flatMap((s) => (s.is === 'suspect' ? [s.seat] : [])))
    expect(names.length).toBeGreaterThan(25)
    expect(names.filter((s) => s === 0).length / names.length).toBeLessThan(0.2)
  })
  it('made up, seldom names a card for a silent player that somebody has claimed already', () => {
    const v = seen(CATS, 2, 'copycat', [{ type: 'monsters-meet', others: [3] }], [[4, dealt('psychic')]], { seat: 3, card: 'monster', byStation: false })
    const silent = many(150, (rng) => speak(v, { seat: 2, does: 'open', joke: false }, rng).says).filter((says) => says[1]!.is === 'copied' && says[1]!.seat !== 4)
    const taken = silent.filter((says) => says[1]!.is === 'copied' && says[1]!.role === 'psychic').length / silent.length
    expect(taken).toBeLessThan(0.15)
  })
  it('made up, never found the Swap Tech’s card at dawn: nobody else could have moved that one', () => {
    const cards: Role[] = ['monster', 'monster', 'copycat', 'guard', 'tech', 'chief', 'crew', 'crew']
    const v = seen(cards, 2, 'copycat', [{ type: 'monsters-meet', others: [3] }], [[0, dealt('guard')], [1, dealt('guard')], [4, dealt('guard')]], { seat: 3, card: 'monster', byStation: false })
    const found = many(50, (rng) => speak(v, { seat: 2, does: 'open', joke: false }, rng).says).flatMap((says) => says.flatMap((s) => (s.is === 'night' && s.fact.type === 'guard-checks' ? [s.fact.saw] : [])))
    expect(found.length).toBeGreaterThan(20)
    expect(found.filter((saw) => saw !== 'copycat').length, 'it does say that its card had changed').toBeGreaterThan(0)
    expect(found).not.toContain('tech')
  })
  it('is believed no less for telling more, when the one it copied says the same', () => {
    const cards: Role[] = ['monster', 'monster', 'copycat', 'guard', 'tech', 'psychic', 'crew', 'crew']
    for (const card of ['guard', 'psychic'] as const) {
      const at = (...more: Said[]) => wins(seen(cards, 4, 'crew', [], [[0, dealt(card)], [2, dealt('copycat'), ...more]]))[2]!
      expect(at(copied(0, card)), card).toBeLessThan(at() + 0.05)
    }
  })
  it('is believed by what it did: five tables', () => {
    const cards: Role[] = ['monster', 'monster', 'copycat', 'thief', 'chief', 'crew', 'crew', 'crew']
    // An honest Brain Thief of a Copycat saw the card before it took it, and everybody agrees.
    const thief = wins(seen(cards, 3, 'crew', [], [[0, dealt('thief')], [1, dealt('chief')], [4, dealt('copycat'), copied(0, 'thief'), took(1, 'chief')]]))
    expect(thief[4]).toBeLessThan(0.5)
    // It says it swapped my friend Chirp with Vic, so Vic has the Monster now.
    const swap = wins(seen(CATS, 2, 'monster', [{ type: 'monsters-meet', others: [3] }], [[0, dealt('tech')], [1, dealt('crew')], [3, dealt('crew')], [4, dealt('copycat'), copied(0, 'tech'), night({ type: 'tech-swaps', targets: [1, 3] })]]))
    expect(swap[1]).toBeGreaterThan(swap[3]!)
    // A Clone met it, and it says it copied that Clone.
    const clones: Role[] = ['monster', 'monster', 'copycat', 'pair', 'pair', 'chief', 'crew', 'crew']
    const clone = wins(seen(clones, 2, 'chief', [], [[0, dealt('pair'), night({ type: 'pair-meets', others: [4] })], [4, dealt('copycat'), copied(0, 'pair')]]))
    expect(clone[4]).toBeLessThan(0.15)
    // I hold the one Chief, and it says it copied Ann's.
    const mine = wins(seen(cards, 2, 'chief', [{ type: 'chief-swaps', vat: 1 }], [[4, dealt('copycat'), copied(0, 'chief')]]))
    expect(mine[4]).toBeGreaterThan(0.4)
    // It says Ann was the Chief, and then Ann says another card. A liar would have said the Chief too.
    const other = wins(seen(cards, 2, 'crew', [], [[4, dealt('copycat'), copied(0, 'chief')], [0, dealt('crew')]]))
    expect(other[0]).toBeLessThan(other[4]!)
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
