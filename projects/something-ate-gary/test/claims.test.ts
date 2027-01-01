// What was said, what speaks against whom, and the sentences made from it. Nothing here may depend on a card.
import { describe, expect, it } from 'vitest'
import { claimProblem, lastCard, reasonAgainst, reasons, replyTo, stories, type Claim, type Said, type Talk } from '../src/game/claims'
import { readSaved, type Room } from '../src/game/round'
import { goesUp, lineText, onBoard, READING, wordsOf } from '../src/game/said'
import type { Role } from '../src/game/roles'
import { parseMessage } from '../src/server/messages'
import { phoneView, publicView, type Fact } from '../src/server/views'
import { Table } from './helpers'

const NAMES = ['Ann', 'Bo', 'Di', 'Vic', 'Decaf']
const [ANN, BO, DI, VIC, DECAF] = [0, 1, 2, 3, 4] as const
const CARDS: Role[] = ['monster', 'monster', 'pair', 'pair', 'psychic', 'thief', 'tech', 'chief', 'crew']
type Line = [by: number, ...says: (Said | Fact | Role)[]]
/** `[BO, 'psychic', { type: 'psychic-player', ... }]` reads: Bo says he was the Psychic, and what he saw. */
const talk = (...lines: Line[]): Talk => ({
  names: NAMES, cards: CARDS,
  claims: lines.map(([by, ...says], i): Claim => ({ by, at: 20_000 + i * 10_000, joke: null,
    says: says.map((s): Said => (typeof s === 'string' ? { is: 'dealt', role: s } : 'is' in s ? s : { is: 'night', fact: s })) })),
})
const looked = (target: number, saw: Role): Fact => ({ type: 'psychic-player', target, saw })
const took = (target: number, got: Role): Fact => ({ type: 'thief-steals', target, got })
const swapped = (a: number, b: number): Fact => ({ type: 'tech-swaps', targets: [a, b] })
const types = (t: Talk, seat: number) => reasons(t, seat).map((w) => w.type)
/** What a machine in this seat would answer to this person now. */
const answer = (t: Talk, me: number, person: number) => wordsOf(t, me, [replyTo(t, person)!])
/** What a machine in this seat would accuse this player with. */
const accuse = (t: Talk, me: number, seat: number) => wordsOf(t, me, [{ is: 'suspect', seat, why: reasons(t, seat)[0] ?? null }])

describe('the newest card somebody claims', () => {
  it('is null, then the one, then the newest', () => {
    expect(lastCard([], VIC)).toBeNull()
    const t = talk([VIC, 'chief'], [BO, 'crew'], [VIC, 'psychic'], [VIC, { is: 'nobody' }])
    expect([lastCard(t.claims.slice(0, 1), VIC), lastCard(t.claims, VIC), lastCard(t.claims, BO)]).toEqual(['chief', 'psychic', 'crew'])
  })
})

describe('what speaks against a seat', () => {
  it('follows a Monster through a claimed swap, and says who moved it', () => {
    const saw = talk([BO, 'psychic', looked(VIC, 'monster')])
    expect(reasonAgainst(saw, VIC)).toMatchObject({ type: 'saw-monster', by: [BO] })
    const moved = talk([BO, 'psychic', looked(VIC, 'monster')], [DI, 'tech', swapped(VIC, ANN)])
    expect(reasonAgainst(moved, VIC)).toBeNull()
    expect(reasonAgainst(moved, ANN)).toMatchObject({ type: 'monster-moved', by: [BO, DI], at: VIC })
    expect(accuse(moved, DECAF, ANN)).toBe('Ann, I think it’s you. Bo saw the Monster at Vic, and Di swapped it to you.')
  })
  it('never calls an honest story false because its card was swapped since', () => {
    const t = talk([BO, 'psychic', looked(VIC, 'monster')], [DI, 'tech', swapped(VIC, ANN)], [ANN, 'crew'])
    expect(replyTo(t, ANN)).toMatchObject({ fits: true })
    expect(answer(t, DECAF, ANN)).toBe('Ann, that fits. But Bo saw the Monster at Vic, and Di swapped it to you.')
  })
  it('finds the Monster at a Brain Thief who says he took it, and at a Chief who swapped with its vat', () => {
    const thief = talk([BO, 'thief', took(VIC, 'monster')])
    expect([types(thief, BO), types(thief, VIC)]).toEqual([['monster-moved'], []])
    expect(answer(thief, DECAF, BO)).toBe('Bo, that fits. Then the Monster is you.')
    const chief = talk([BO, 'psychic', { type: 'psychic-vats', vats: [0, 1], saw: ['crew', 'monster'] }], [VIC, 'chief', { type: 'chief-swaps', vat: 1 }])
    expect(accuse(chief, DECAF, VIC)).toBe('Vic, I think it’s you. Bo saw the Monster in Vat 2, and you took it.')
  })
  it('uses an own-up: whoever the swap sent the Monster to has it now', () => {
    const t = talk([DI, 'tech', swapped(DECAF, ANN)], [DECAF, 'crew'], [DECAF, 'monster', { is: 'taken', seat: DI, how: 'swapped' }])
    expect(lineText(t, 2).text).toBe('I lied before. I was dealt the Monster. Di swapped my card away.')
    expect(types(t, ANN)).toEqual(['monster-moved'])
    expect(accuse(t, BO, ANN)).toBe('Ann, I think it’s you. Decaf was dealt the Monster, and Di swapped it to you.')
    expect(reasonAgainst(t, DECAF)).toBeNull()
  })
  it('sees too many of one card, also when one of them was seen in a vat', () => {
    const two = talk([DECAF, 'chief'], [VIC, 'chief'])
    expect([types(two, DECAF), types(two, VIC)]).toEqual([['two-claims'], ['two-claims']])
    expect(accuse(two, BO, VIC)).toBe('Vic, I think it’s you. Decaf says Chief too, and there is one.')
    expect(accuse(two, DECAF, VIC)).toBe('Vic, I think it’s you. We both say Chief, and there is one.')
    const vat = talk([BO, 'psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['crew', 'chief'] }], [VIC, 'chief'])
    expect(answer(vat, DECAF, VIC)).toBe('Vic, that can’t be true if Bo is right. Bo says the Chief was in Vat 3, and there is one.')
    expect(types(talk([DECAF, 'pair'], [VIC, 'pair']), VIC)).toEqual(['unbacked'])
  })
  it('puts a clash on both, each in words that are true of them', () => {
    const t = talk([BO, 'psychic', looked(DECAF, 'chief')], [DECAF, 'crew'])
    expect([types(t, BO), types(t, DECAF)]).toEqual([['stories-clash'], ['stories-clash']])
    expect(accuse(t, ANN, DECAF)).toBe('Decaf, I think it’s you. Bo says you were the Chief.')
    expect(accuse(t, ANN, BO)).toBe('Bo, I think it’s you. Decaf says Regular Crew, and you say Decaf was the Chief.')
    expect(accuse(t, DECAF, BO)).toBe('Bo, I think it’s you. I was dealt Regular Crew, and you say I was the Chief.')
  })
  it('never says that nobody backs up a story somebody backs up', () => {
    expect(types(talk([VIC, 'chief']), VIC)).toEqual(['unbacked'])
    expect(types(talk([VIC, 'chief'], [BO, 'psychic', looked(VIC, 'chief')]), VIC)).toEqual([])
    expect(types(talk([VIC, 'chief'], [BO, 'thief', took(VIC, 'chief')]), VIC)).toEqual([])
    const clones = talk([VIC, 'pair', { type: 'pair-meets', others: [BO] }], [BO, 'pair', { type: 'pair-meets', others: [VIC] }])
    expect([types(clones, VIC), types(clones, BO)]).toEqual([[], []])
    const vat = talk([VIC, 'pair', { type: 'pair-meets', others: [] }], [BO, 'psychic', { type: 'psychic-vats', vats: [0, 1], saw: ['pair', 'crew'] }])
    expect([types(vat, VIC), types(vat, BO)]).toEqual([[], []])
    expect(types(talk([VIC, 'chief'], [BO, 'psychic', looked(VIC, 'chief')]), BO), 'whom somebody saw speaks for whoever saw them').toEqual([])
    expect(types(talk([BO, 'crew']), VIC), 'and nothing against a seat that has said nothing').toEqual([])
  })
  it('knows that a Clone who is alone leaves no other Clone at the table', () => {
    const t = talk([VIC, 'pair', { type: 'pair-meets', others: [] }], [DECAF, 'pair'])
    expect([types(t, VIC), types(t, DECAF)]).toEqual([['two-claims'], ['two-claims']])
    expect(answer(t, BO, VIC)).toBe('Vic, somebody is lying. You say the other Clone was in a vat. That makes three, and there are two.')
  })
  it('drops what somebody took back, and is no clash with themselves', () => {
    const t = talk([BO, 'psychic', looked(VIC, 'monster')], [BO, 'chief'])
    expect([types(t, VIC), types(t, BO)]).toEqual([[], ['unbacked']])
    const again = talk([BO, 'psychic', looked(VIC, 'monster')], [BO, 'psychic'])
    expect(types(again, VIC), 'a bare card again takes nothing back').toEqual(['saw-monster'])
  })
  it('says the first reason there is, whoever speaks', () => {
    const t = talk([DECAF, 'chief'], [BO, 'psychic', looked(VIC, 'monster')], [VIC, 'chief'])
    expect(types(t, VIC)).toEqual(['two-claims', 'stories-clash', 'saw-monster'])
  })
})

describe('too many of a card the round has two of', () => {
  it('counts heads only when more players say it than there are, and then only theirs', () => {
    const t = talk([VIC, 'pair'], [DECAF, 'pair'], [ANN, 'pair'])
    expect(accuse(t, BO, ANN)).toBe('Ann, I think it’s you. Three of you say Clone, and there are two.')
    expect(accuse(t, VIC, ANN)).toBe('Ann, I think it’s you. Three of us say Clone, and there are two.')
    // Bo saw one of the three: that speaks for Vic, and not against Bo.
    const seen = talk([VIC, 'pair'], [DECAF, 'pair'], [ANN, 'pair'], [BO, 'psychic', looked(VIC, 'pair')])
    expect(types(seen, BO)).toEqual([])
  })
  it('otherwise says whose look makes it one too many', () => {
    const t = talk([VIC, 'pair'], [DECAF, 'pair'], [BO, 'psychic', looked(ANN, 'pair')])
    expect(accuse(t, DECAF, VIC)).toBe('Vic, I think it’s you. Bo says Ann was the Clone. That makes three, and there are two.')
    expect(accuse(t, BO, VIC)).toBe('Vic, I think it’s you. I know Ann was the Clone. That makes three, and there are two.')
    expect(accuse(t, DECAF, BO)).toBe('Bo, I think it’s you. You say Ann was the Clone. That makes three, and there are two.')
  })
})

describe('a Night Guard who still had that card at dawn', () => {
  it('clashes with whoever says they swapped it away, and the words are true of both', () => {
    const t = talk([BO, 'thief', took(VIC, 'guard')], [VIC, 'guard', { type: 'guard-checks', saw: 'guard' }])
    expect([types(t, BO), types(t, VIC)]).toEqual([['guard-kept'], ['guard-kept']])
    expect(answer(t, DECAF, VIC)).toBe('Vic, that doesn’t add up. Bo swapped your card, and you say it was still there at dawn.')
    expect(accuse(t, BO, VIC)).toBe('Vic, I think it’s you. I swapped your card, and you say it was still there at dawn.')
    expect(accuse(t, VIC, BO)).toBe('Bo, I think it’s you. I still had the Night Guard at dawn, and you say you swapped it.')
  })
  it('stands against the one who took it from the Guard, and not against whoever moved it on', () => {
    const t = talk([BO, 'thief', took(VIC, 'guard')], [DI, 'tech', swapped(BO, ANN)], [VIC, 'guard', { type: 'guard-checks', saw: 'guard' }])
    expect([BO, DI, VIC].map((s) => types(t, s).includes('guard-kept'))).toEqual([true, false, true])
  })
  it('doesn’t when the card came back, or when they say it was gone', () => {
    const back = talk([BO, 'thief', took(VIC, 'guard')], [DI, 'tech', swapped(BO, VIC)], [VIC, 'guard', { type: 'guard-checks', saw: 'guard' }])
    expect([types(back, VIC), types(back, DI)]).toEqual([[], ['unbacked']])
    expect(types(talk([BO, 'thief', took(VIC, 'guard')], [VIC, 'guard', { type: 'guard-checks', saw: 'crew' }]), VIC)).toEqual([])
  })
})

describe('three swaps in one night', () => {
  // Told in the wrong order on purpose. Ann saw the Monster at Bo, Vic took it, Di swapped Vic and Decaf, and then Decaf swapped with Vat 1.
  const seen: Line[] = [[DI, 'tech', swapped(VIC, DECAF)], [VIC, 'thief', took(BO, 'crew')], [ANN, 'psychic', looked(BO, 'monster')]]
  it('are followed in the order of the night, whoever told theirs first', () => {
    const two = talk(...seen)
    expect([VIC, DECAF].map((s) => types(two, s).includes('monster-moved'))).toEqual([false, true])
    expect(accuse(two, BO, DECAF)).toBe('Decaf, I think it’s you. Ann saw the Monster at me, and it was swapped to you.')
    const three = talk([DECAF, 'chief', { type: 'chief-swaps', vat: 0 }], ...seen)
    for (const seat of [VIC, BO, ANN, DI, DECAF]) expect(types(three, seat)).not.toContain('monster-moved')
  })
  it('the same swap with the names the other way round is no second story', () => {
    const t = talk([DI, 'tech', swapped(VIC, ANN)], [DI, 'tech', swapped(ANN, VIC)], [BO, 'psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['crew', 'chief'] }], [BO, 'psychic', { type: 'psychic-vats', vats: [2, 0], saw: ['chief', 'crew'] }])
    expect([stories(t.claims, DI).length, stories(t.claims, BO).length]).toEqual([1, 1])
    expect(stories(talk([BO, 'psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['crew', 'chief'] }], [BO, 'psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['chief', 'crew'] }]).claims, BO)).toHaveLength(2)
  })
})

describe('a round with the Copycat', () => {
  const CATS: Role[] = ['monster', 'monster', 'copycat', 'pair', 'pair', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew']
  const cats = (...lines: Line[]): Talk => ({ ...talk(...lines), cards: CATS })
  const copied = (seat: number, role: Role): Said => ({ is: 'copied', seat, role })
  const all = (t: Talk) => [ANN, BO, DI, VIC, DECAF].map((s) => types(t, s).filter((x) => x !== 'unbacked'))
  const none = [[], [], [], [], []]

  it('puts the card it copied where it copied it', () => {
    const clash = cats([BO, 'copycat', copied(VIC, 'chief')], [VIC, 'tech', swapped(ANN, DI)])
    expect([types(clash, BO), types(clash, VIC)]).toEqual([['stories-clash'], ['stories-clash']])
    expect(accuse(clash, DECAF, VIC)).toBe('Vic, I think it’s you. Bo says you were the Chief.')
    expect(accuse(clash, VIC, BO)).toBe('Bo, I think it’s you. I was dealt the Swap Tech, and you say I was the Chief.')
    const fits = cats([BO, 'copycat', copied(VIC, 'chief'), { type: 'chief-swaps', vat: 1 }], [VIC, 'chief'])
    expect([all(fits), types(fits, BO), types(fits, VIC)]).toEqual([none, [], []])
  })
  it('swaps before anybody looks, so a look there is no lie, and a Monster seen there is still there', () => {
    // The Copycat swapped Vic and Ann first. Then Di looked at Vic, and saw the card Ann was dealt.
    const cat: Line = [BO, 'copycat', copied(DECAF, 'tech'), swapped(VIC, ANN)]
    const truth = cats([DI, 'psychic', looked(VIC, 'crew')], [VIC, 'chief'], [ANN, 'crew'], cat)
    expect(all(truth)).toEqual(none)
    expect(all(cats([DI, 'psychic', looked(VIC, 'crew')], [VIC, 'chief'], [ANN, 'crew'])), 'until it has spoken, it looks like one').not.toEqual(none)
    const monster = cats([DI, 'psychic', looked(VIC, 'monster')], cat)
    expect([types(monster, VIC), types(monster, ANN)]).toEqual([['saw-monster'], []])
    // Its own look comes before its swap, and an own-up starts at the deal.
    const own = cats([DECAF, 'crew'], [VIC, 'monster'], cat)
    expect([types(own, VIC), types(own, ANN)]).toEqual([['unbacked'], ['monster-moved']])
    const thief = cats([BO, 'copycat', copied(DECAF, 'thief'), took(VIC, 'chief')], [VIC, 'chief'], [DECAF, 'thief', took(ANN, 'crew')], [ANN, 'crew'])
    expect(all(thief)).toEqual(none)
  })
  it('has not always said that it swapped: then a look is told as a look, and nobody is called a liar', () => {
    // Bo copied Di’s Brain Thief and took Vic’s Regular Crew. Then Di took that card from Bo. Everybody tells the truth.
    const two = (...lines: Line[]): Talk => ({ ...cats(...lines), cards: [...CATS, 'crew'] })
    const crew: Line[] = [[ANN, 'crew'], [VIC, 'crew'], [DI, 'thief', took(BO, 'crew')]]
    expect(answer(two(...crew), DI, ANN)).toBe('Ann, that doesn’t add up. I saw Regular Crew at Bo. That makes three, or the Copycat moved one. There are two.')
    for (const bo of [[BO, 'copycat'], [BO, 'copycat', copied(DI, 'thief')]] as Line[]) {
      expect(answer(two(crew[2]!, bo), DI, BO)).toBe('Bo, that doesn’t add up. I saw Regular Crew at you.')
      expect(accuse(two(crew[2]!, bo), VIC, BO)).toBe('Bo, I think it’s you. Di saw Regular Crew at you.')
      expect(accuse(two(crew[2]!, bo), BO, DI)).toBe('Di, I think it’s you. I was dealt the Copycat, and you saw Regular Crew at me.')
    }
    expect(all(two(...crew, [BO, 'copycat', copied(DI, 'thief'), took(VIC, 'crew')]))).toEqual(none)
    // Two who say the same card, and two who were both at the same deal: one of them lies, Copycat or not.
    expect(answer(cats([DI, 'chief'], [BO, 'chief']), DI, BO)).toMatch(/^Bo, that can’t be true\. We both say Chief/)
    expect(answer(cats([DI, 'chief'], [BO, 'copycat', copied(DI, 'tech')]), DI, BO)).toBe('Bo, that can’t be true. I was dealt the Chief, and you say I was the Swap Tech.')
    // Ann saw the Copycat's card where Bo had swapped it. Di lies and says Copycat too, but that makes Ann no liar.
    expect(answer(cats([BO, 'copycat'], [DI, 'copycat'], [ANN, 'thief', took(VIC, 'copycat')]), DECAF, ANN)).toBe('Ann, that doesn’t add up. Bo says Copycat, and there is one.')
    // A Clone only knows whom they met.
    const met = cats([VIC, 'pair', { type: 'pair-meets', others: [BO] }], [BO, 'chief'])
    expect(accuse(met, VIC, BO)).toBe('Bo, I think it’s you. I met you.')
  })
  it('is backed up by whoever saw what it swapped', () => {
    const vats = (...saw: [Role, Role]): Fact => ({ type: 'psychic-vats', vats: [0, 1], saw })
    for (const [cat, look] of [
      [[copied(VIC, 'chief'), { type: 'chief-swaps', vat: 1 }], vats('crew', 'copycat')],
      [[copied(VIC, 'thief'), took(ANN, 'crew')], looked(ANN, 'copycat')],
      [[copied(VIC, 'thief'), took(ANN, 'crew')], looked(BO, 'crew')],
    ] as [(Said | Fact)[], Fact][]) {
      const t = cats([BO, 'copycat', ...cat], [DI, 'psychic', look])
      expect([types(t, BO), types(t, DI)]).toEqual([[], []])
    }
    const no = cats([BO, 'copycat', copied(VIC, 'chief'), { type: 'chief-swaps', vat: 1 }], [DI, 'psychic', vats('crew', 'tech')])
    expect([types(no, BO), types(no, DI)]).toEqual([['unbacked'], ['unbacked']])
  })
  it('may have taken somebody’s own card to where they look for it', () => {
    // Bo copied Vic’s Brain Thief and took that very card. Then Vic took a card from Bo: their own.
    const says: Said[] = [{ is: 'dealt', role: 'thief' }, { is: 'night', fact: took(BO, 'thief') }], cat: Line = [BO, 'copycat', copied(VIC, 'thief'), took(VIC, 'thief')]
    expect(claimProblem(cats(), VIC, says)).toBeNull()
    expect(claimProblem(talk(), VIC, says), 'without a Copycat, nobody can').toMatch(/aren’t that many/)
    for (const t of [cats([VIC, ...says]), cats([VIC, ...says], cat), cats(cat, [VIC, ...says]), cats([VIC, ...says], [BO, 'copycat', copied(VIC, 'thief')])]) expect(all(t)).toEqual(none)
  })
  it('makes no liar of a Clone that met it, whoever speaks first', () => {
    const met = (...others: number[]): Fact => ({ type: 'pair-meets', others })
    const three: Line[] = [[VIC, 'pair', met(BO, ANN)], [ANN, 'pair', met(BO, VIC)], [BO, 'copycat', copied(VIC, 'pair'), met(ANN, VIC)]]
    for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0], [0, 2, 1]]) for (let n = 1; n <= 3; n++) expect(all(cats(...order.slice(0, n).map((i) => three[i]!))), `${order} ${n}`).toEqual(none)
    expect(all(cats([VIC, 'pair', met(BO)], [BO, 'copycat'])), 'a bare card').toEqual(none)
    expect(all(cats([VIC, 'pair', met(BO)], [DI, 'psychic', looked(BO, 'copycat')])), 'seen by somebody else').toEqual(none)
    expect(types(cats([VIC, 'pair', met(BO)], [BO, 'copycat', copied(DI, 'chief')]), VIC), 'it says it was no Clone').toEqual(['stories-clash'])
    expect(types(cats([VIC, 'pair', met(ANN)], [ANN, 'pair', met(VIC)], [DI, 'pair']), DI)).toEqual(['two-claims'])
    expect(lineText(cats(three[2]!), 0).text).toBe('I was dealt the Copycat. I copied Vic’s card: the Clone. The other ones are Ann and Vic.')
  })
  it('that copied a Monster counts as one, and the sentences say how it came by it', () => {
    const cat: Line = [BO, 'copycat', copied(VIC, 'monster')]
    expect([types(cats(cat), BO), types(cats(cat), VIC)]).toEqual([['saw-monster'], ['saw-monster']])
    expect(answer(cats(cat), DECAF, BO)).toBe('Bo, that fits. Then the Monster is you.')
    const moved = cats(cat, [DI, 'tech', swapped(BO, ANN)])
    expect(accuse(moved, DECAF, ANN)).toBe('Ann, I think it’s you. Bo copied the Monster, and Di swapped it to you.')
    expect(answer(cats([BO, 'copycat', copied(VIC, 'monster')], [DI, { is: 'nobody' }]), DECAF, DI)).toBe('Di, Bo saw one at Vic.')
  })
  it('that checked its card like the Night Guard says it was still the Copycat', () => {
    const still: Line = [BO, 'copycat', copied(VIC, 'guard'), { type: 'guard-checks', saw: 'copycat' }]
    expect(lineText(cats(still), 0).text).toBe('I was dealt the Copycat. I copied Vic’s card: the Night Guard. At dawn I was still the Copycat.')
    const t = cats(still, [DI, 'thief', took(BO, 'copycat')])
    expect([types(t, BO), types(t, DI)]).toEqual([['guard-kept'], ['guard-kept']])
    expect(accuse(t, BO, DI)).toBe('Di, I think it’s you. I still had the Copycat at dawn, and you say you swapped it.')
    expect(lineText(cats([BO, 'guard', { type: 'guard-checks', saw: 'copycat' }]), 0).text).toBe('I was dealt the Night Guard. At dawn my card was the Copycat.')
  })
  it('tells a second story when it changes the copy, and none when it adds to it', () => {
    const t = cats([BO, 'copycat'], [BO, 'copycat', copied(VIC, 'chief')], [BO, 'copycat', copied(VIC, 'chief'), { type: 'chief-swaps', vat: 1 }], [BO, 'copycat'])
    expect(stories(t.claims, BO)).toEqual([{ role: 'copycat', copied: { seat: VIC, role: 'chief' }, facts: [{ type: 'chief-swaps', vat: 1 }] }])
    const other: Said[] = [{ is: 'dealt', role: 'copycat' }, copied(VIC, 'crew')]
    expect(wordsOf(t, BO, other)).toBe('I lied before. I was dealt the Copycat. I copied Vic’s card: Regular Crew.')
    expect(wordsOf(cats([BO, 'copycat']), BO, other)).toBe('I was dealt the Copycat. I copied Vic’s card: Regular Crew.')
    expect(stories(cats([BO, 'copycat', copied(VIC, 'chief')], [BO, ...other]).claims, BO)).toHaveLength(2)
  })
  it('nobody is told that every Monster is in a vat: the Copycat may count as one', () => {
    expect([wordsOf(cats(), DI, [{ is: 'nobody' }]), wordsOf(talk(), DI, [{ is: 'nobody' }])]).toEqual(['I think nobody here is a Monster. Nobody should go.', 'I think every Monster is in the vats. Nobody should go.'])
  })
  it('may be claimed from a phone, with the night of the card it copied', () => {
    const t = cats(), cat: Said = { is: 'dealt', role: 'copycat' }, night = (fact: Fact): Said => ({ is: 'night', fact })
    const ok: Said[][] = [[cat], [cat, copied(BO, 'chief')], [cat, copied(BO, 'monster')], [cat, copied(BO, 'pair')], [cat, copied(BO, 'chief'), night({ type: 'chief-swaps', vat: 2 })],
      [cat, copied(BO, 'psychic'), night(looked(BO, 'psychic'))], [cat, copied(BO, 'guard'), night({ type: 'guard-checks', saw: 'copycat' })], [{ is: 'dealt', role: 'pair' }, night({ type: 'pair-meets', others: [BO, DI] })]]
    for (const says of ok) {
      expect(parseMessage(JSON.stringify({ type: 'say', phaseNo: 3, says }))).toEqual({ type: 'say', phaseNo: 3, says })
      expect(claimProblem(t, VIC, says), JSON.stringify(says)).toBeNull()
    }
    const no: [Said[], RegExp][] = [
      [[cat, copied(VIC, 'chief')], /pick yourself/], [[cat, copied(BO, 'copycat')], /can’t follow/], [[cat, copied(BO, 'superfan')], /isn’t in this round/], [[{ is: 'dealt', role: 'chief' }, copied(BO, 'crew')], /can’t follow/],
      [[cat, night(looked(BO, 'chief'))], /can’t follow/], [[cat, copied(BO, 'crew'), night(looked(BO, 'chief'))], /can’t follow/], [[cat, copied(BO, 'psychic'), night(looked(BO, 'chief'))], /Bo was dealt one card, not two/],
      [[{ is: 'nobody' }, copied(BO, 'chief')], /can’t follow/], [[{ is: 'suspect', seat: BO, why: null }, copied(BO, 'chief')], /can’t follow/], [[copied(BO, 'chief')], /can’t follow/], [[cat, copied(BO, 'chief'), copied(DI, 'crew')], /can’t follow/],
      [[cat, copied(BO, 'psychic'), night(looked(DI, 'psychic'))], /aren’t that many/], [[cat, copied(9, 'chief')], /can’t follow/],
    ]
    for (const [says, problem] of no) expect(claimProblem(t, VIC, says), JSON.stringify(says)).toMatch(problem)
  })
})

describe('saying the same again', () => {
  it('is shorter, and gives a reason only when there is a new one', () => {
    const t = talk([BO, 'psychic', looked(VIC, 'monster')]), why = reasonAgainst(t, VIC)
    const again = talk([BO, 'psychic', looked(VIC, 'monster')], [DECAF, { is: 'suspect', seat: VIC, why }])
    expect(accuse(again, DECAF, VIC)).toBe('Vic, I still think it’s you.')
    const more = talk([BO, 'psychic', looked(VIC, 'monster')], [DECAF, { is: 'suspect', seat: VIC, why }], [ANN, 'chief'], [VIC, 'chief'])
    expect(accuse(more, DECAF, VIC)).toBe('Vic, I still think it’s you. Ann says Chief too, and there is one.')
    expect(accuse(talk([DECAF, { is: 'suspect', seat: VIC, why }], [DECAF, { is: 'nobody' }]), DECAF, VIC)).toBe('I think it’s Vic.')
  })
})

describe('an answer to a person', () => {
  const thinks = (seat: number): Said => ({ is: 'suspect', seat, why: null })
  it('about whom they suspect, from that one and from another', () => {
    const t = talk([BO, 'psychic', looked(DECAF, 'monster')], [VIC, thinks(DECAF)])
    expect(answer(t, DECAF, VIC)).toBe('Vic, I know. Bo saw the Monster there.')
    expect(answer(t, ANN, VIC)).toBe('Vic, could be. Bo saw the Monster there.')
    const none = talk([VIC, thinks(DECAF)])
    expect([answer(none, DECAF, VIC), answer(none, ANN, VIC)]).toEqual(['Vic, no story puts a Monster on me now.', 'Vic, no story puts a Monster on Decaf now.'])
  })
  it('about "it was nobody": one at the table, one that went into a vat, and none seen', () => {
    const bo: Line = [BO, 'psychic', looked(DECAF, 'monster')], nobody: Line = [VIC, { is: 'nobody' }]
    expect(answer(talk(nobody), ANN, VIC)).toBe('Vic, could be. Nobody has seen one.')
    expect(answer(talk(bo, nobody), ANN, VIC)).toBe('Vic, Bo saw one at Decaf.')
    expect(answer(talk(bo, [DECAF, 'chief', { type: 'chief-swaps', vat: 0 }], nobody), ANN, VIC)).toBe('Vic, could be. Bo saw one at Decaf, but it is in a vat now.')
    expect(answer(talk(bo, [DI, 'tech', swapped(DECAF, ANN)], nobody), BO, VIC)).toBe('Vic, I saw one at Decaf, and it is still at this table.')
  })
  it('about "it was nobody", when a Night Guard found one: nobody says that the Guard was dealt it', () => {
    const t = talk([BO, 'guard', { type: 'guard-checks', saw: 'monster' }], [VIC, { is: 'nobody' }])
    expect(answer(t, ANN, VIC)).toBe('Vic, Bo had one at dawn.')
    expect(answer(talk([BO, 'guard', { type: 'guard-checks', saw: 'monster' }], [BO, { is: 'nobody' }]), ANN, BO)).toBe('Bo, you had one at dawn.')
    const vat = talk([BO, 'psychic', { type: 'psychic-vats', vats: [0, 1], saw: ['crew', 'monster'] }], [ANN, 'chief', { type: 'chief-swaps', vat: 1 }], [VIC, { is: 'nobody' }])
    expect(answer(vat, DECAF, VIC)).toBe('Vic, Bo saw one in Vat 2, and it is at this table now.')
  })
  it('says "and I" about somebody who isn’t the one it speaks to', () => {
    const t = talk([DECAF, 'chief'], [ANN, 'chief'], [VIC, thinks(ANN)])
    expect(answer(t, DECAF, VIC)).toBe('Vic, could be. Ann and I both say Chief, and there is one.')
  })
  it('knows a Monster that came back, and one that somebody else saw too', () => {
    const t = talk([BO, 'psychic', looked(VIC, 'monster')], [DI, 'thief', took(VIC, 'crew')], [ANN, 'tech', swapped(DI, VIC)])
    expect(wordsOf(t, DECAF, [{ is: 'suspect', seat: VIC, why: reasons(t, VIC).find((w) => w.type === 'monster-moved')! }])).toBe('Vic, I think it’s you. Bo saw the Monster at you, and it came back to you.')
    expect(answer(talk([BO, 'psychic', looked(VIC, 'monster')], [VIC, 'monster']), DECAF, VIC)).toBe('Vic, that fits. Then the Monster is you.')
  })
  it('stands by what it said itself', () => {
    const t = talk([DECAF, thinks(ANN)], [VIC, thinks(ANN)])
    expect(answer(t, DECAF, VIC)).toBe('Vic, I think so too.')
  })
  it('asks in words that fit whoever has had an answer already', () => {
    const ask = (t: Talk, seat: number | null) => wordsOf(t, DECAF, [{ is: 'ask', seat, about: 'card' }]).split(' Tap')[0]
    const quiet = talk(), heard = talk([VIC, thinks(DECAF)], [DECAF, { is: 'reply', seat: VIC, about: 'suspect', fits: false, why: null }])
    expect([ask(quiet, null), ask(quiet, VIC)]).toEqual(['I can’t hear any of you.', 'Vic, I can’t hear you.'])
    expect([ask(heard, null), ask(heard, VIC), ask(heard, BO)]).toEqual(['I can’t hear all of you.', 'Vic, you haven’t said what you were.', 'Bo, I can’t hear you.'])
  })
  it('goes to the newest thing they said since the last answer', () => {
    const t = talk([VIC, 'chief'], [VIC, thinks(BO)])
    expect(replyTo(t, VIC)!.about).toBe('suspect')
    const done = talk([VIC, 'chief'], [DECAF, replyTo(talk([VIC, 'chief']), VIC)!])
    expect(replyTo(done, VIC)).toBeNull()
  })
})

// ---

/** Four in their talk, where the last seat is a machine. Claims go by the cards on the list, never by who holds them. */
function inTalk(): Table {
  const t = new Table(4, 3)
  t.room.players.at(-1)!.bot = 'decaf'
  t.to('talk').room.round!.mix = ['monster', 'monster', 'psychic', 'thief', 'tech', 'chief', 'crew']
  return t
}
const say = (t: Table, by: string, says: Said[], at: number): Table => {
  t.now = t.room.startedAt + at
  return t.do({ type: 'say', by, phaseNo: t.room.phaseNo, says })
}
const dealt = (role: Role): Said[] => [{ is: 'dealt', role }]

describe('saying it in the round', () => {
  it('is written down with who and when, goes to everyone, lasts to the result, and is gone in the next round', () => {
    const t = say(inTalk(), 'p1', dealt('crew'), 30_000)
    const claim = { by: 1, at: 30_000, says: dealt('crew'), joke: null }
    expect(publicView(t.room).claims).toEqual([claim])
    expect(phoneView(t.room, 'p2').claims).toEqual([claim])
    expect(t.to('vote').room.round!.claims).toEqual([claim])
    expect(publicView(t.to('result').room).claims).toEqual([claim])
    expect(publicView(t.to('deal').room).claims).toEqual([])
    expect(publicView(new Table(3).room).claims).toEqual([])
  })
  it('is refused, with a sentence only when the phone can do better', () => {
    const t = inTalk()
    expect(say(t, 'p1', dealt('leaver'), 30_000).problem).toBe('The Quitter isn’t in this round.')
    expect(say(t, 'p1', [{ is: 'suspect', seat: 1, why: null }], 31_000).problem).toBe('You can’t pick yourself.')
    expect(t.room.round!.claims).toEqual([])
    for (let i = 0; i < 10; i++) expect(say(t, 'p1', [{ is: 'nobody' }], 40_000 + i * 10_000).problem).toBeUndefined()
    expect(say(t, 'p1', [{ is: 'nobody' }], 200_000).problem).toMatch(/ten things/)
    expect(say(t, 'p2', [{ is: 'nobody' }], 201_000).problem).toBeUndefined()
    const before = t.to('vote').room.round!.claims.length
    expect(say(t, 'p2', [{ is: 'nobody' }], 1_000).problem).toBeUndefined()
    expect(t.room.round!.claims).toHaveLength(before)
    const people = new Table(4, 3).to('talk')
    expect(say(people, 'p1', dealt('crew'), 30_000).problem).toBeUndefined()
    expect(people.room.round!.claims, 'a table of people is as it was').toEqual([])
  })
  it('lets a newer claim take the place of one nobody has read yet', () => {
    const t = inTalk()
    say(t, 'p0', dealt('crew'), 30_000)
    say(t, 'p1', dealt('crew'), 30_100)
    say(t, 'p1', [{ is: 'nobody' }], 30_200) // the other button
    say(t, 'p1', dealt('monster'), 31_000)
    const talk = { claims: t.room.round!.claims, names: t.seats.map((s) => s.name), cards: t.room.round!.mix }
    expect(talk.claims.map((c) => [c.by, c.says[0]!.is])).toEqual([[0, 'dealt'], [1, 'nobody'], [1, 'dealt']])
    expect(lineText(talk, 2).text).toBe('I was dealt the Monster.')
    const up = goesUp(talk)
    expect(up[1]!.from).toBe(up[0]!.until)
    // Once it has been on the board, changing your mind is a second story.
    say(t, 'p1', dealt('crew'), 60_000)
    const later = { ...talk, claims: t.room.round!.claims }
    expect(lineText(later, 3).text).toBe('I lied before. I was dealt Regular Crew.')
  })
  it('shows one said in the morning from 0:20, for all of its time', () => {
    const t = say(inTalk(), 'p1', dealt('crew'), 8_000)
    const talk = { claims: t.room.round!.claims, names: t.seats.map((s) => s.name), cards: t.room.round!.mix }
    expect(goesUp(talk)[0]).toEqual({ from: 20_000, until: 20_000 + READING.base + READING.letter * 'I was dealt Regular Crew.'.length })
    expect([onBoard(talk, 19_999), onBoard(talk, 20_000), onBoard(talk, 200_000)]).toEqual([-1, 0, 0])
  })
  it('counts a claim made in a pause from the moment the clock stopped', () => {
    const t = inTalk()
    t.now = t.room.startedAt + 50_000
    t.do({ type: 'pause', by: 'p0', phaseNo: t.room.phaseNo })
    t.now += 600_000
    t.do({ type: 'say', by: 'p1', phaseNo: t.room.phaseNo, says: dealt('crew') })
    expect(t.room.round!.claims[0]!.at).toBe(50_000)
  })
  it('opens a round saved before there was a record', () => {
    const old = structuredClone(inTalk().room) as Room
    delete (old.round as Partial<NonNullable<Room['round']>>).claims
    const room = readSaved(old, 5_000_000)
    expect(publicView(room).claims).toEqual([])
  })
})

describe('a claim from a phone', () => {
  const send = (says: unknown, more: object = {}) => parseMessage(JSON.stringify({ type: 'say', phaseNo: 3, says, ...more }))
  it('may hold everything a crew card’s player can be told, and comes through as it was', () => {
    const facts: [Role, Fact][] = [
      ['pair', { type: 'pair-meets', others: [] }], ['pair', { type: 'pair-meets', others: [BO] }],
      ['psychic', looked(BO, 'monster')], ['psychic', { type: 'psychic-vats', vats: [0, 2], saw: ['crew', 'monster'] }],
      ['thief', took(BO, 'monster')], ['tech', swapped(ANN, BO)], ['chief', { type: 'chief-swaps', vat: 2 }], ['guard', { type: 'guard-checks', saw: 'guard' }],
    ]
    const t: Talk = { claims: [], names: NAMES, cards: [...CARDS, 'guard'] }
    for (const [role, fact] of facts) {
      const says: Said[] = [{ is: 'dealt', role }, { is: 'night', fact }]
      expect(send(says)).toEqual({ type: 'say', phaseNo: 3, says })
      expect(claimProblem(t, VIC, says), fact.type).toBeNull()
    }
    for (const role of t.cards) expect(claimProblem(t, VIC, dealt(role))).toBeNull()
  })
  it('is nothing at all when it holds what only a machine says', () => {
    const why = { type: 'saw-monster', by: [1], role: 'monster', at: 2 }
    for (const bad of [[{ is: 'suspect', seat: 1, why }], [{ is: 'reply', seat: 1, about: 'card', fits: true, why: null }], [{ is: 'ask', seat: null, about: 'card' }],
      [{ is: 'taken', seat: 1, how: 'stole' }], [], [null], 'crew', [{ is: 'dealt', role: 'boss' }], [{ is: 'night', fact: { type: 'superfan-sees', monsters: [1] } }],
      [{ is: 'dealt', role: 'chief' }, { is: 'night', fact: { type: 'chief-swaps', vat: 3 } }]]) expect(send(bad), JSON.stringify(bad)).toBeNull()
    expect(send(dealt('crew'), { joke: 'ha' })).toBeNull()
  })
  it('must be a night that card could have, with cards this round has', () => {
    const t: Talk = { claims: [], names: NAMES, cards: CARDS }
    const night = (role: Role, fact: Fact) => claimProblem(t, VIC, [{ is: 'dealt', role }, { is: 'night', fact }])
    expect(night('crew', looked(BO, 'chief'))).toMatch(/can’t follow/)
    expect(night('psychic', looked(VIC, 'chief'))).toBe('You can’t pick yourself.')
    expect(night('psychic', looked(9, 'chief'))).toMatch(/can’t follow/)
    expect(night('psychic', looked(BO, 'psychic')), 'there is one, and it is theirs').toMatch(/aren’t that many/)
    expect(night('psychic', looked(BO, 'guard'))).toMatch(/isn’t in this round/)
    expect(night('tech', swapped(BO, BO))).toMatch(/can’t follow/)
  })
})
