import { describe, expect, it } from 'vitest'
import { acting, deal } from '../src/game/engine'
import { MIXES } from '../src/game/mixes'
import { questionFor } from '../src/game/questions'
import { MAX_PLAYERS, MIN_PLAYERS, ROLES, VATS, type Role } from '../src/game/roles'
import { mulberry } from './rng'

/** How often a player who is asked to pick one vat was dealt a Monster. Counted through the real questions. */
function oneVatMeansMonster(cards: readonly Role[]): number {
  const rng = mulberry(cards.length)
  let monster = 0, all = 0
  for (let i = 0; i < 6_000; i++) {
    const printed = deal(cards, cards.length - VATS, rng), n = printed.seats.length
    // In a round with the Copycat this is question 2, and goes by the acting deal.
    const cat = printed.seats.indexOf('copycat')
    const dealt = acting(printed, cat < 0 ? null : (cat + 1 + Math.floor(rng() * (n - 1))) % n)
    dealt.seats.forEach((role, seat) => {
      if (questionFor(dealt, seat, { names: dealt.seats.map((_, i) => `P${i + 1}`), cat: cards.includes('copycat') }, rng).takes.join() !== 'one-vat') return
      all++
      if (role === 'monster') monster++
    })
  }
  return monster / all
}

const sizes = Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i)

describe('the mixes the game deals', () => {
  it('has one to six mixes for every table size and up to two with the Copycat, and no other sizes', () => {
    expect(Object.keys(MIXES).map(Number).sort((a, b) => a - b)).toEqual(sizes)
    for (const n of sizes) {
      const withCopycat = MIXES[n]!.map((m) => m.cards.includes('copycat')), cats = withCopycat.filter(Boolean).length
      expect(withCopycat.length - cats).toBeGreaterThanOrEqual(1)
      expect(withCopycat.length - cats).toBeLessThanOrEqual(6)
      expect(cats).toBeLessThanOrEqual(n === MIN_PLAYERS ? 0 : 2)
      // Last in the list: a saved room remembers its last mix by its place.
      expect(withCopycat.slice(withCopycat.length - cats).every(Boolean)).toBe(true)
    }
  })

  it.each(sizes)('%i players: right number of cards, within the allowed counts, no mix twice', (n) => {
    for (const { cards } of MIXES[n]!) {
      expect(cards).toHaveLength(n + VATS)
      const count = (role: string) => cards.filter((c) => c === role).length
      for (const c of cards) expect(ROLES).toContain(c)
      for (const role of ROLES) {
        const [least, most] = role === 'monster' ? [1, 3] : role === 'crew' ? [0, n === 10 ? 5 : 4] : [0, role === 'pair' ? 2 : 1]
        expect(count(role), role).toBeGreaterThanOrEqual(least!)
        expect(count(role), role).toBeLessThanOrEqual(most!)
      }
      expect(count('pair'), 'both cards of the pair, or neither').not.toBe(1)
      expect((['leaver', 'dragger', 'pair'] as const).filter(count).length, 'one or two of the newest at a time').toBeLessThan(3)
      expect(new Set(cards).size, 'the main board’s list has been photographed with eight kinds').toBeLessThanOrEqual(8)
      expect(deal(cards, n, () => 0.5).seats).toHaveLength(n)
      expect(oneVatMeansMonster(cards), cards.join()).toBeLessThan(0.56)
    }
    // Nobody else can move the Night Guard's card, so without one of these two there is nothing to check.
    for (const { cards } of MIXES[n]!) if (cards.includes('guard')) expect(cards.includes('thief') || cards.includes('tech'), cards.join()).toBe(true)
    expect(new Set(MIXES[n]!.map((m) => [...m.cards].sort().join())).size).toBe(MIXES[n]!.length)
  })

  it.each(sizes)('%i players: crew win 40%% to 60%%, or it is the single closest mix and says so', (n) => {
    const mixes = MIXES[n]!
    if (mixes.some((m) => m.exception)) expect(mixes).toHaveLength(1)
    else for (const m of mixes) {
      expect(m.crew).toBeGreaterThanOrEqual(0.4)
      expect(m.crew).toBeLessThanOrEqual(0.6)
    }
  })
})
