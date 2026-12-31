// "Your card now": you only see your card if you're allowed.
import { describe, expect, it } from 'vitest'
import { nowText } from '../src/client/words'
import { deal, randomChoice, resolveNight } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { CARD, ROLES } from '../src/game/roles'
import { learned } from '../src/server/views'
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
        const now = nowText(role, learned(night.events, seat))
        expect(now.role).toBe(role === 'guard' ? night.final.seats[seat] : null)
        if (now.role) told++
      })
    }
    expect(told).toBeGreaterThan(1_000)
  })

  it('never says who could have moved it, or that nobody could', () => {
    for (const role of ROLES.filter((r) => r !== 'guard')) {
      const { headline, detail } = nowText(role, [])
      for (const mover of ['thief', 'tech', 'chief'] as const) expect(`${headline} ${detail}`).not.toContain(CARD[mover].name.replace('The ', ''))
      expect(`${headline} ${detail}`).not.toMatch(/nobody|no one/i)
    }
  })
})
