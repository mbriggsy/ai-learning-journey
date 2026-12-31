// "Your card now": you only see your card if you're allowed.
import { describe, expect, it } from 'vitest'
import { eventText, goalText, learnedText, movedText, nowText, whyText, WINNER } from '../src/client/words'
import { deal, randomChoice, resolveNight } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { CARD, ROLES, type Role } from '../src/game/roles'
import { learned, type Fact, type RoundResult, type You } from '../src/server/views'
import { mulberry } from './rng'

describe('what a phone says about the card you hold now', () => {
  it('tells only the Night Guard, who looked last, and is right', () => {
    const rng = mulberry(2026)
    let told = 0
    for (let round = 0; round < 8_000; round++) {
      const n = 3 + (round % 8)
      const { cards } = MIXES[n]![Math.floor(rng() * MIXES[n]!.length)]!
      const dealt = deal(cards, n, rng)
      const night = resolveNight(dealt, dealt.seats.map((_, s) => randomChoice(dealt, s, rng)))
      dealt.seats.forEach((role, seat) => {
        const now = nowText(role, learned(night.events, seat), ROLES.map((r) => ({ role: r, count: cards.filter((c) => c === r).length })).filter((c) => c.count))
        expect(now.role).toBe(role === 'guard' ? night.final.seats[seat] : null)
        if (now.role) { told++; expect(now.headline).toBe(`You are ${CARD[now.role].name}`) }
      })
    }
    expect(told).toBeGreaterThan(1_000)
  })

  it('never says who could have moved it, or that nobody could', () => {
    for (const role of ROLES.filter((r) => r !== 'guard')) {
      const { headline, detail } = nowText(role, [], [{ role: 'monster', count: 2 }, { role: 'crew', count: 4 }])
      const { goal: _, ...busy } = nowText(role, [], [{ role: 'thief', count: 1 }, { role: 'tech', count: 1 }, { role: 'chief', count: 1 }])
      expect({ role: null, headline, detail }, 'the same doubt, whatever cards are in the round').toEqual(busy)
      for (const mover of ['thief', 'tech', 'chief'] as const) expect(`${headline} ${detail}`).not.toContain(CARD[mover].name.replace('The ', ''))
      expect(`${headline} ${detail}`).not.toMatch(/nobody|no one/i)
    }
  })
})

describe('how a card wins', () => {
  const quitter = [{ role: 'leaver' as const, count: 1 }], none = [{ role: 'crew' as const, count: 6 }]
  it('puts the Quitter on nobody’s side, dealt or stolen, and warns that the card may be gone', () => {
    for (const { goal } of [nowText('leaver', [], quitter), nowText('thief', [{ type: 'thief-steals', target: 1, got: 'leaver' }], quitter)]) {
      expect(goal).toContain('nobody’s side')
      expect(goal).toContain('If it was swapped away')
    }
    expect(nowText('monster', [], none).goal).toContain('the Monster side')
    expect(nowText('pair', [], none).goal).toContain('the Crew side')
  })
  it('tells the Monster side about the Quitter only when that card is in the round', () => {
    for (const role of ['monster', 'superfan'] as const) {
      expect(goalText(role, quitter)).toContain(CARD.leaver.name.replace('The ', ''))
      expect(goalText(role, none)).toBe(CARD[role].goal)
      expect(nowText(role, [], quitter).goal).toContain(goalText(role, quitter))
    }
    expect(goalText('crew', quitter)).toBe(CARD.crew.goal)
  })
})

describe('what a phone says about the night', () => {
  const facts: [Fact, boolean][] = [
    [{ type: 'monsters-meet', others: [1] }, false], [{ type: 'superfan-sees', monsters: [] }, false], [{ type: 'guard-checks', saw: 'crew' }, false],
    [{ type: 'pair-meets', others: [1] }, false], [{ type: 'pair-meets', others: [] }, false],
    [{ type: 'monster-looks', vat: 0, saw: 'crew' }, true], [{ type: 'psychic-player', target: 1, saw: 'crew' }, true], [{ type: 'psychic-vats', vats: [0, 1], saw: ['crew', 'crew'] }, true],
    [{ type: 'thief-steals', target: 1, got: 'crew' }, true], [{ type: 'tech-swaps', targets: [1, 2] }, true], [{ type: 'chief-swaps', vat: 0 }, true],
  ]
  it.each(facts)('says the station chose for a player who never tapped, only if there was a choice: %o', (fact, choice) => {
    const you: You = { id: 'p0', seat: 0, dealt: null, question: null, pick: null, learned: [fact], vote: null, done: false }
    expect(learnedText(you, (seat) => `P${seat + 1}`).includes('station chose')).toBe(choice)
  })
})

describe('the facts in the sentences', () => {
  const P = (seat: number) => `P${seat + 1}`
  const told = (fact: Fact) => learnedText({ id: '', seat: 0, dealt: null, question: null, pick: { kind: 'vats', vats: [0] }, learned: [fact], vote: null, done: true }, P)
  it.each<[Fact, RegExp]>([
    [{ type: 'monsters-meet', others: [1] }, /^P2 was dealt a Monster/], [{ type: 'monster-looks', vat: 2, saw: 'chief' }, /Vat 3: The Chief/],
    [{ type: 'superfan-sees', monsters: [] }, /^No player was dealt a Monster/], [{ type: 'superfan-sees', monsters: [1, 3] }, /^P2 and P4 were dealt Monsters/],
    [{ type: 'psychic-player', target: 1, saw: 'chief' }, /P2 had The Chief/], [{ type: 'psychic-vats', vats: [0, 2], saw: ['chief', 'guard'] }, /Vat 1 held The Chief and Vat 3 held The Night Guard/],
    [{ type: 'thief-steals', target: 1, got: 'chief' }, /with P2. You got The Chief/], [{ type: 'tech-swaps', targets: [1, 3] }, /P2’s card with P4’s/],
    [{ type: 'chief-swaps', vat: 2 }, /with Vat 3/], [{ type: 'guard-checks', saw: 'chief' }, /The Chief/],
  ])('on the phone: %o', (fact, words) => { expect(told(fact)).toMatch(words) })
  it('on the main board, and which way each card went', () => {
    expect(eventText({ type: 'thief-steals', seat: 0, target: 1, got: 'chief', gave: 'thief' }, P)).toMatch(/^P1 swapped their Brain Thief card with P2’s Chief card/)
    expect(eventText({ type: 'tech-swaps', seat: 0, targets: [1, 3], cards: ['chief', 'guard'] }, P)).toMatch(/P2’s Chief card with P4’s Night Guard card/)
    expect(eventText({ type: 'chief-swaps', seat: 0, vat: 2, got: 'guard', gave: 'chief' }, P)).toMatch(/^P1 swapped their Chief card with the Night Guard card in Vat 3/)
    expect([WINNER.crew, WINNER.monster]).toEqual(['The crew win', 'The Monster side wins'])
    expect(movedText('came-back', 'crew', 'crew')).toContain('swapped back')
    expect(nowText('chief', [{ type: 'chief-swaps', vat: 2 }], null).detail).toContain('Vat 3')
  })
})

describe('what the main board says at the end', () => {
  const P = (seat: number) => `P${seat + 1}`
  /** P1 is a Safety Officer who went out by the votes, and took P2 along. */
  const ended = (final: Role[], winner: RoundResult['winner'], why: RoundResult['why'], along = true) => whyText({
    seats: final.map((f, i) => ({ id: P(i), name: P(i), badge: i + 1, dealt: f, final: f, moved: 'stayed', vote: null, out: i < 2, won: false, takenBy: along && i === 1 ? 0 : null })),
    vats: { dealt: [], final: [], moved: [] }, events: [], winner, why,
  })
  const quitter = CARD.leaver.name
  it('says who went along with whom, also when the first seat took them', () => {
    expect(ended(['dragger', 'monster', 'crew'], 'crew', 'monster-out')).toContain('P2 went along with P1.')
    expect(ended(['crew', 'monster', 'crew'], 'crew', 'monster-out', false)).not.toContain('went along')
  })
  it('says that a Quitter who went out wins too, and only then', () => {
    expect(ended(['superfan', 'leaver', 'crew'], 'superfan', 'no-monster-crew-out')).toContain(`${quitter} went out, and wins too.`)
    expect(ended(['monster', 'crew', 'leaver'], 'crew', 'monster-out')).not.toContain(quitter)
    expect(ended(['crew', 'leaver', 'crew'], 'leaver', 'leaver-out')).not.toContain('wins too')
  })
  it('says whether a Monster was aboard when only the Quitter wins', () => {
    expect(WINNER.leaver).toBe(`${quitter} wins`)
    expect(ended(['crew', 'leaver', 'monster'], 'leaver', 'leaver-out')).toContain('No Monster went out')
    expect(ended(['crew', 'leaver', 'crew'], 'leaver', 'leaver-out')).toContain('no Monster among you')
  })
  it('says what the pair found, on the board and on the phone', () => {
    const phone = (others: number[]) => learnedText({ id: '', seat: 0, dealt: 'pair', question: null, pick: null, learned: [{ type: 'pair-meets', others }], vote: null, done: false }, P)
    expect(phone([2])).toContain('P3 was dealt')
    expect(phone([])).toContain('in a vat')
    expect(eventText({ type: 'pair-meets', seats: [0, 2] }, P)).toMatch(/^P1 and P3 saw/)
    expect(eventText({ type: 'pair-meets', seats: [0] }, P)).toContain('in a vat')
  })
  it('tells the Safety Officer about both the vats and the vote', () => {
    expect(nowText('dragger', [], null).goal).toMatch(/nobody if all are in the vats.*whoever you vote for/)
  })
})
