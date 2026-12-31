import { describe, expect, it } from 'vitest'
import { acting, choiceNeeded, counted, deal, isLegalChoice, judge, resolveNight, type Deal, type NightChoice, type NightEvent, type Verdict } from '../src/game/engine'
import type { Counted, Role } from '../src/game/roles'

const sleep: NightChoice = { kind: 'none' }
const table = (seats: Role[], vats: Role[] = ['crew', 'crew', 'crew']): Deal => ({ seats, vats })

describe('the night', () => {
  it('follows a card through a steal, a swap on that swap, and a trade with a vat', () => {
    // Seats: 0 Thief, 1 Monster, 2 Tech, 3 Chief, 4 Guard. Vats: Superfan, Regular Crew, Psychic.
    const night = resolveNight(table(['thief', 'monster', 'tech', 'chief', 'guard'], ['superfan', 'crew', 'psychic']), [
      { kind: 'player', seat: 1 },    // Thief takes the Monster; seat 1 now holds the Thief card
      { kind: 'vat', vat: 1 },        // the lone Monster looks in vat 1
      { kind: 'pair', seats: [0, 4] },// Tech swaps the stolen Monster to the Guard
      { kind: 'vat', vat: 0 },        // Chief trades for the Superfan
      sleep,
    ])
    expect(night.final).toEqual({ seats: ['guard', 'thief', 'tech', 'superfan', 'monster'], vats: ['chief', 'crew', 'psychic'] })
    expect(night.events).toEqual([
      { type: 'monster-looks', seat: 1, vat: 1, saw: 'crew' },
      { type: 'thief-steals', seat: 0, target: 1, got: 'monster', gave: 'thief' },
      { type: 'tech-swaps', seat: 2, targets: [0, 4], cards: ['monster', 'guard'] },
      { type: 'chief-swaps', seat: 3, vat: 0, got: 'superfan', gave: 'chief' },
      { type: 'guard-checks', seat: 4, saw: 'monster' },
    ])
    expect(night.dealt.seats).toEqual(['thief', 'monster', 'tech', 'chief', 'guard'])
  })

  it('shows the Psychic and the Superfan the table as it was dealt, before any swap', () => {
    const night = resolveNight(table(['psychic', 'monster', 'thief', 'superfan', 'monster']), [
      { kind: 'player', seat: 1 }, sleep, { kind: 'player', seat: 1 }, sleep, sleep,
    ])
    expect(night.events.slice(0, 3)).toEqual([
      { type: 'monsters-meet', seats: [1, 4] },
      { type: 'superfan-sees', seat: 3, monsters: [1, 4] },
      { type: 'psychic-player', seat: 0, target: 1, saw: 'monster' },
    ])
    expect(night.final.seats).toEqual(['psychic', 'thief', 'monster', 'superfan', 'monster'])
  })

  it('lets a robbed player still act on the card they were dealt', () => {
    const night = resolveNight(table(['tech', 'thief', 'crew', 'guard']), [
      { kind: 'pair', seats: [1, 3] }, { kind: 'player', seat: 0 }, sleep, sleep,
    ])
    // Thief takes the Tech card, then the Tech (now holding the Thief card) moves it on to the Guard.
    expect(night.final.seats).toEqual(['thief', 'guard', 'crew', 'tech'])
    expect(night.events.at(-1)).toEqual({ type: 'guard-checks', seat: 3, saw: 'tech' })
  })

  it('shows the Psychic both vats, and tells a lonely Superfan there is no Monster', () => {
    const night = resolveNight(table(['psychic', 'superfan', 'crew'], ['monster', 'chief', 'crew']), [{ kind: 'vats', vats: [2, 0] }, sleep, sleep])
    expect(night.events).toEqual([
      { type: 'superfan-sees', seat: 1, monsters: [] },
      { type: 'psychic-vats', seat: 0, vats: [2, 0], saw: ['crew', 'monster'] },
    ])
  })
})

describe('the pair in the night', () => {
  it('meets before any swap, and learns nothing about a card that moved in', () => {
    const night = resolveNight(table(['thief', 'pair', 'crew', 'pair']), [{ kind: 'player', seat: 1 }, sleep, sleep, sleep])
    expect(night.events).toEqual([
      { type: 'pair-meets', seats: [1, 3] },
      { type: 'thief-steals', seat: 0, target: 1, got: 'pair', gave: 'thief' },
    ])
  })
  it('hears after the Superfan and before the Psychic, also when the other card is in a vat', () => {
    const night = resolveNight(table(['psychic', 'pair', 'superfan'], ['pair', 'monster', 'crew']), [{ kind: 'player', seat: 1 }, sleep, sleep])
    expect(night.events.map((e) => e.type)).toEqual(['superfan-sees', 'pair-meets', 'psychic-player'])
    expect(night.events[1]).toEqual({ type: 'pair-meets', seats: [1] })
  })
})

describe('what counts as a choice', () => {
  const t = table(['monster', 'tech', 'psychic', 'chief'])
  it('only a lone Monster chooses', () => {
    expect(choiceNeeded(t, 0)).toBe('look-vat')
    expect(choiceNeeded(table(['monster', 'monster', 'crew']), 0)).toBe('none')
  })
  it('refuses yourself, the same player twice, and places that do not exist', () => {
    expect(isLegalChoice(t, 1, { kind: 'pair', seats: [0, 2] })).toBe(true)
    expect(isLegalChoice(t, 1, { kind: 'pair', seats: [0, 1] })).toBe(false)
    expect(isLegalChoice(t, 1, { kind: 'pair', seats: [2, 2] })).toBe(false)
    expect(isLegalChoice(t, 2, { kind: 'player', seat: 4 })).toBe(false)
    expect(isLegalChoice(t, 2, { kind: 'vats', vats: [1, 1] })).toBe(false)
    expect(isLegalChoice(t, 3, { kind: 'vat', vat: 3 })).toBe(false)
  })
  it('refuses a deal of the wrong size', () => {
    expect(() => deal(['monster', 'crew', 'crew'], 3, () => 0)).toThrow()
  })
})

describe('who wins', () => {
  const after = (seats: Counted[], votes: (number | null)[]) => judge({ seats }, votes)

  it('crew win when a Monster goes out, even if crew went too', () => {
    expect(after(['monster', 'crew', 'superfan', 'guard'], [1, 0, 1, 0])).toEqual({ out: [0, 1], taken: [], winner: 'crew', winners: [1, 3], why: 'monster-out' })
  })
  it('monster side wins when a Monster is here and safe, Superfan thrown out or not', () => {
    expect(after(['monster', 'crew', 'superfan'], [2, 2, 1])).toEqual({ out: [2], taken: [], winner: 'monster', winners: [0, 2], why: 'monster-safe' })
  })
  it('one vote each throws nobody out', () => {
    expect(after(['monster', 'crew', 'crew'], [1, 2, 0]).out).toEqual([])
    expect(after(['crew', 'crew', 'superfan'], [1, 2, 0])).toEqual({ out: [], taken: [], winner: 'crew', winners: [0, 1], why: 'no-monster-nobody-out' })
  })
  it('no Monster here and crew thrown out: the Superfan wins, or nobody does', () => {
    expect(after(['crew', 'crew', 'superfan'], [1, null, 1])).toMatchObject({ out: [1], winner: 'superfan', winners: [2] })
    expect(after(['crew', 'crew', 'guard'], [1, null, 1])).toMatchObject({ out: [1], winner: 'nobody', winners: [] })
  })
  it('no Monster here and the Superfan tied with crew still counts as crew thrown out', () => {
    expect(after(['crew', 'crew', 'superfan', 'crew'], [2, 0, 0, 2])).toMatchObject({ out: [0, 2], winner: 'superfan', winners: [2] })
  })
  it('no Monster here and only the Superfan out: the crew win', () => {
    expect(after(['crew', 'crew', 'superfan'], [2, 2, 0])).toEqual({ out: [2], taken: [], winner: 'crew', winners: [0, 1], why: 'no-monster-only-superfan-out' })
  })
  it('ignores missing votes and votes for yourself', () => {
    expect(after(['crew', 'monster', 'crew'], [0, 0, null]).out).toEqual([])
  })
})

describe('the Quitter', () => {
  const after = (seats: Counted[], votes: (number | null)[]) => judge({ seats }, votes)

  it('goes out while a Monster is safe: only the Quitter wins', () => {
    expect(after(['monster', 'leaver', 'crew', 'crew'], [1, 0, 1, 1])).toEqual({ out: [1], taken: [], winner: 'leaver', winners: [1], why: 'leaver-out' })
  })
  it('goes out with a Monster: the crew win, and the Quitter too', () => {
    expect(after(['monster', 'leaver', 'crew', 'crew'], [1, 0, 0, 1])).toEqual({ out: [0, 1], taken: [], winner: 'crew', winners: [1, 2, 3], why: 'monster-out' })
  })
  it('stays aboard: loses, whoever wins', () => {
    expect(after(['monster', 'leaver', 'crew', 'crew'], [2, 0, 1, 2])).toMatchObject({ out: [2], winner: 'monster', winners: [0] })
    expect(after(['monster', 'leaver', 'crew', 'crew'], [2, 0, 0, 0])).toMatchObject({ out: [0], winner: 'crew', winners: [2, 3] })
    expect(after(['guard', 'leaver', 'crew'], [1, 2, 0])).toMatchObject({ out: [], winner: 'crew', winners: [0, 2] })
    expect(after(['guard', 'leaver', 'crew'], [2, 2, 0])).toMatchObject({ out: [2], winner: 'nobody', winners: [] })
  })
  it('goes out with no Monster at the table: the crew lose, and a Superfan wins beside the Quitter', () => {
    expect(after(['guard', 'leaver', 'crew'], [1, 2, 1])).toMatchObject({ out: [1], winner: 'leaver', winners: [1], why: 'leaver-out' })
    expect(after(['superfan', 'leaver', 'crew'], [1, 2, 1])).toMatchObject({ out: [1], winner: 'superfan', winners: [0, 1], why: 'no-monster-crew-out' })
    expect(after(['superfan', 'leaver', 'crew', 'crew'], [1, 0, 0, 1])).toMatchObject({ out: [0, 1], winner: 'superfan', winners: [0, 1] })
  })
  it('goes out with the Superfan while a Monster is safe: only the Quitter wins', () => {
    expect(after(['superfan', 'leaver', 'monster', 'crew'], [1, 0, 0, 1])).toMatchObject({ out: [0, 1], winner: 'leaver', winners: [1] })
  })
})

describe('the Safety Officer', () => {
  const after = (seats: Counted[], votes: (number | null)[]) => judge({ seats }, votes)

  it('takes a Monster along: the crew win', () => {
    expect(after(['dragger', 'monster', 'crew', 'crew'], [1, 0, 0, 2])).toEqual({ out: [0, 1], taken: [{ seat: 1, by: 0 }], winner: 'crew', winners: [0, 2, 3], why: 'monster-out' })
  })
  it('takes the Quitter along: the Quitter wins', () => {
    expect(after(['dragger', 'monster', 'crew', 'leaver'], [3, 0, 0, 2])).toMatchObject({ out: [0, 3], taken: [{ seat: 3, by: 0 }], winner: 'leaver', winners: [3] })
  })
  it('takes crew along with no Monster at the table: the crew lose, a Superfan wins', () => {
    expect(after(['dragger', 'guard', 'crew', 'crew'], [1, 0, 0, 2])).toMatchObject({ out: [0, 1], winner: 'nobody', winners: [] })
    expect(after(['dragger', 'superfan', 'crew', 'crew'], [1, 0, 0, 2])).toMatchObject({ out: [0, 1], winner: 'superfan', winners: [1] })
  })
  it('takes nobody without a vote that counts, and nobody who was going already', () => {
    for (const none of [null, 0]) expect(after(['dragger', 'monster', 'crew', 'crew'], [none, 0, 0, 2])).toMatchObject({ out: [0], taken: [], winner: 'monster' })
    expect(after(['dragger', 'monster', 'crew', 'crew'], [1, 0, 0, 1])).toMatchObject({ out: [0, 1], taken: [], winner: 'crew' })
  })
  it('takes nobody while staying aboard', () => {
    expect(after(['dragger', 'monster', 'crew', 'crew'], [1, 2, 3, 2])).toMatchObject({ out: [2], taken: [], winner: 'monster' })
    expect(after(['dragger', 'monster', 'crew', 'crew'], [1, 2, 3, 0]).out).toEqual([])
  })
  it('is whoever holds the card at the end, not whoever was dealt it', () => {
    const night = resolveNight(table(['dragger', 'thief', 'monster', 'crew']), [sleep, { kind: 'player', seat: 0 }, { kind: 'vat', vat: 0 }, sleep])
    expect(judge(counted(night.final, null), [2, 2, 1, 1])).toMatchObject({ out: [1, 2], taken: [] })
    expect(judge(counted(night.final, null), [1, 2, 1, 0])).toMatchObject({ out: [1, 2], taken: [{ seat: 2, by: 1 }], winner: 'crew' })
    expect(judge(counted(night.final, null), [2, 0, 0, 1])).toMatchObject({ out: [0], taken: [], winner: 'monster' })
  })
  it('can take another Safety Officer, who takes theirs; the first to go gets the credit', () => {
    // 0 goes with two votes and takes 1, who takes 2.
    expect(after(['dragger', 'dragger', 'crew', 'crew', 'crew'], [1, 2, 0, 0, 3])).toMatchObject({ out: [0, 1, 2], taken: [{ seat: 1, by: 0 }, { seat: 2, by: 1 }] })
    // 0 and 1 tie with two votes each, and both voted for 2.
    expect(after(['dragger', 'dragger', 'crew', 'crew', 'crew', 'crew'], [2, 2, 0, 0, 1, 1]).taken).toEqual([])
    expect(after(['dragger', 'dragger', 'crew', 'crew', 'crew', 'crew', 'crew', 'crew'], [2, 2, 0, 0, 0, 1, 1, 1])).toMatchObject({ out: [0, 1, 2], taken: [{ seat: 2, by: 0 }] })
  })
})

// The ten worked nights of plan 007, checked against the publisher's rulebook. Seat 0 is P1.
describe('the Copycat', () => {
  const player = (seat: number): NightChoice => ({ kind: 'player', seat })
  const inVat = (n: number): NightChoice => ({ kind: 'vat', vat: n })
  const two = (a: number, b: number): NightChoice => ({ kind: 'pair', seats: [a, b] })
  type End = [votes: (number | null)[], verdict: Partial<Verdict>]
  const nights: [name: string, dealt: Deal, copied: number | null, choices: NightChoice[], events: NightEvent[], final: Deal, countsAs: Counted, ends: End[]][] = [
    ['AE1: copies the Brain Thief, and takes the only Monster before anybody else moves',
      table(['copycat', 'thief', 'monster', 'psychic', 'superfan'], ['crew', 'guard', 'crew']), 1,
      [player(2), player(0), inVat(1), player(2), sleep],
      [
        { type: 'copycat-looks', seat: 0, target: 1, saw: 'thief' },
        { type: 'thief-steals', seat: 0, target: 2, got: 'monster', gave: 'copycat' },
        { type: 'monster-looks', seat: 2, vat: 1, saw: 'guard' },
        { type: 'superfan-sees', seat: 4, monsters: [2] },
        { type: 'psychic-player', seat: 3, target: 2, saw: 'copycat' },
        { type: 'thief-steals', seat: 1, target: 0, got: 'monster', gave: 'thief' },
      ],
      table(['thief', 'monster', 'copycat', 'psychic', 'superfan'], ['crew', 'guard', 'crew']), 'thief',
      [[[2, 2, 0, 2, 2], { out: [2], winner: 'monster', winners: [1, 4] }]]],
    ['AE2: copies the Chief, and brings up a Monster that nobody knows about',
      table(['copycat', 'chief', 'crew', 'crew', 'superfan'], ['monster', 'monster', 'crew']), 1,
      [inVat(0), inVat(2), sleep, sleep, sleep],
      [
        { type: 'copycat-looks', seat: 0, target: 1, saw: 'chief' },
        { type: 'chief-swaps', seat: 0, vat: 0, got: 'monster', gave: 'copycat' },
        { type: 'superfan-sees', seat: 4, monsters: [] },
        { type: 'chief-swaps', seat: 1, vat: 2, got: 'crew', gave: 'chief' },
      ],
      table(['monster', 'crew', 'crew', 'crew', 'superfan'], ['copycat', 'monster', 'chief']), 'chief',
      [[[1, 0, 0, 0, 1], { out: [0], winner: 'crew', winners: [1, 2, 3] }]]],
    ['AE3: copies the Swap Tech, swaps first, and is swapped after',
      table(['copycat', 'tech', 'monster', 'crew', 'pair'], ['pair', 'superfan', 'crew']), 1,
      [two(2, 3), two(0, 2), inVat(1), sleep, sleep],
      [
        { type: 'copycat-looks', seat: 0, target: 1, saw: 'tech' },
        { type: 'tech-swaps', seat: 0, targets: [2, 3], cards: ['monster', 'crew'] },
        { type: 'monster-looks', seat: 2, vat: 1, saw: 'superfan' },
        { type: 'pair-meets', seats: [4] },
        { type: 'tech-swaps', seat: 1, targets: [0, 2], cards: ['copycat', 'crew'] },
      ],
      table(['crew', 'tech', 'copycat', 'monster', 'pair'], ['pair', 'superfan', 'crew']), 'tech',
      [[[3, 3, 3, 0, 0], { out: [3], winner: 'crew', winners: [0, 1, 2, 4] }]]],
    ['AE4: copies the only Monster, and somebody else ends up as it',
      table(['copycat', 'tech', 'monster', 'guard', 'crew'], ['crew', 'superfan', 'thief']), 2,
      [sleep, two(0, 4), sleep, sleep, sleep],
      [
        { type: 'copycat-looks', seat: 0, target: 2, saw: 'monster' },
        { type: 'monsters-meet', seats: [0, 2] },
        { type: 'tech-swaps', seat: 1, targets: [0, 4], cards: ['copycat', 'crew'] },
        { type: 'guard-checks', seat: 3, saw: 'guard' },
      ],
      table(['crew', 'tech', 'monster', 'guard', 'copycat'], ['crew', 'superfan', 'thief']), 'monster',
      [[[4, 4, 0, 4, 0], { out: [4], winner: 'crew', winners: [0, 1, 3] }]]],
    ['AE5: copies the only Monster, whose own card ends in a vat',
      table(['copycat', 'tech', 'monster', 'chief', 'leaver'], ['crew', 'crew', 'superfan']), 2,
      [sleep, two(2, 3), sleep, inVat(0), sleep],
      [
        { type: 'copycat-looks', seat: 0, target: 2, saw: 'monster' },
        { type: 'monsters-meet', seats: [0, 2] },
        { type: 'tech-swaps', seat: 1, targets: [2, 3], cards: ['monster', 'chief'] },
        { type: 'chief-swaps', seat: 3, vat: 0, got: 'crew', gave: 'monster' },
      ],
      table(['copycat', 'tech', 'chief', 'crew', 'leaver'], ['monster', 'crew', 'superfan']), 'monster',
      [
        [[4, 4, 4, 4, 0], { out: [4], winner: 'leaver', winners: [4], why: 'leaver-out' }],
        [[1, 2, 3, 4, 0], { out: [], winner: 'monster', winners: [0], why: 'monster-safe' }],
      ]],
    ['AE6: copies the Quitter',
      table(['copycat', 'leaver', 'monster', 'crew', 'crew']), 1,
      [sleep, sleep, inVat(0), sleep, sleep],
      [{ type: 'copycat-looks', seat: 0, target: 1, saw: 'leaver' }, { type: 'monster-looks', seat: 2, vat: 0, saw: 'crew' }],
      table(['copycat', 'leaver', 'monster', 'crew', 'crew']), 'leaver',
      [[[1, 0, 1, 1, 1], { out: [1], winner: 'leaver', winners: [1] }], [[1, 0, 0, 1, null], { out: [0, 1], winner: 'leaver', winners: [0, 1] }]]],
    ['AE7: copies the Safety Officer, and takes one along who takes one along',
      table(['copycat', 'dragger', 'monster', 'crew', 'crew']), 1,
      [sleep, sleep, inVat(0), sleep, sleep],
      [{ type: 'copycat-looks', seat: 0, target: 1, saw: 'dragger' }, { type: 'monster-looks', seat: 2, vat: 0, saw: 'crew' }],
      table(['copycat', 'dragger', 'monster', 'crew', 'crew']), 'dragger',
      [[[1, 2, 0, 0, 0], { out: [0, 1, 2], taken: [{ seat: 1, by: 0 }, { seat: 2, by: 1 }], winner: 'crew', winners: [0, 1, 3, 4] }]]],
    ['AE8: copies the Superfan, with every Monster in a vat',
      table(['copycat', 'superfan', 'crew', 'crew'], ['monster', 'crew', 'monster']), 1,
      [sleep, sleep, sleep, sleep],
      [{ type: 'copycat-looks', seat: 0, target: 1, saw: 'superfan' }, { type: 'superfan-sees', seat: 0, monsters: [] }, { type: 'superfan-sees', seat: 1, monsters: [] }],
      table(['copycat', 'superfan', 'crew', 'crew'], ['monster', 'crew', 'monster']), 'superfan',
      [
        [[1, 0, 0, 1], { out: [0, 1], winner: 'crew', winners: [2, 3], why: 'no-monster-only-superfan-out' }],
        [[2, 2, 0, null], { out: [2], winner: 'superfan', winners: [0, 1], why: 'no-monster-crew-out' }],
      ]],
    ['AE9: copies the Night Guard, and looks last of all',
      table(['copycat', 'guard', 'thief', 'monster', 'crew']), 1,
      [sleep, sleep, player(0), inVat(2), sleep],
      [
        { type: 'copycat-looks', seat: 0, target: 1, saw: 'guard' },
        { type: 'monster-looks', seat: 3, vat: 2, saw: 'crew' },
        { type: 'thief-steals', seat: 2, target: 0, got: 'copycat', gave: 'thief' },
        { type: 'guard-checks', seat: 1, saw: 'guard' },
        { type: 'guard-checks', seat: 0, saw: 'thief' },
      ],
      table(['thief', 'guard', 'copycat', 'monster', 'crew']), 'guard',
      [[[3, 3, 3, 0, 0], { out: [3], winner: 'crew', winners: [0, 1, 2, 4] }]]],
    ['AE10: lies in a vat, copies nobody, and counts as Regular Crew for the Chief who takes it',
      table(['chief', 'monster', 'crew'], ['crew', 'copycat', 'crew']), null,
      [inVat(1), inVat(1), sleep],
      [{ type: 'monster-looks', seat: 1, vat: 1, saw: 'copycat' }, { type: 'chief-swaps', seat: 0, vat: 1, got: 'copycat', gave: 'chief' }],
      table(['copycat', 'monster', 'crew'], ['crew', 'chief', 'crew']), 'crew',
      [[[1, 0, 1], { out: [1], winner: 'crew', winners: [0, 2] }]]],
  ]
  it.each(nights)('%s', (_, dealt, copied, choices, events, final, countsAs, ends) => {
    const night = resolveNight(dealt, choices, copied)
    expect(night.events).toEqual(events)
    expect(night.final).toEqual(final)
    const card = copied === null ? null : (dealt.seats[copied] as Counted)
    const cards = counted(night.final, card)
    const lies = [...final.seats, ...final.vats].indexOf('copycat')
    expect([...cards.seats, ...cards.vats][lies]).toBe(countsAs)
    for (const [votes, verdict] of ends) expect(judge(cards, votes)).toMatchObject(verdict)
  })

  it('makes a copied Monster not alone, so neither has a choice', () => {
    const roles = acting(table(['copycat', 'monster', 'crew']), 1)
    expect([0, 1, 2].map((s) => choiceNeeded(roles, s))).toEqual(['none', 'none', 'none'])
  })
  it('can’t copy itself, a vat, a player who isn’t there, or nobody', () => {
    const dealt = table(['copycat', 'crew', 'crew'])
    for (const copied of [0, 3, -1, 1.5, null, undefined]) expect(() => resolveNight(dealt, [sleep, sleep, sleep], copied)).toThrow('no other player to copy')
  })
  it('refuses a choice the copied card doesn’t ask for', () => {
    expect(() => resolveNight(table(['copycat', 'thief', 'crew']), [sleep, player(0), sleep], 1)).toThrow('no legal night choice')
  })
})
