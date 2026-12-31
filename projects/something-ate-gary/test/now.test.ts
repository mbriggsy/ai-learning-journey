// "Your card now": you only see your card if you're allowed.
import { describe, expect, it } from 'vitest'
import { goalText, learnedText, nowText } from '../src/client/words'
import { deal, randomChoice, resolveNight } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { CARD, ROLES } from '../src/game/roles'
import { learned, type Fact, type You } from '../src/server/views'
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
        const now = nowText(role, learned(night.events, seat), null)
        expect(now.role).toBe(role === 'guard' ? night.final.seats[seat] : null)
        if (now.role) told++
      })
    }
    expect(told).toBeGreaterThan(1_000)
  })

  it('never says who could have moved it, or that nobody could', () => {
    for (const role of ROLES.filter((r) => r !== 'guard')) {
      const { headline, detail } = nowText(role, [], null)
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
