import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ENDS, endArt, endOf } from '../src/client/art'

const winners = ['crew', 'monster', 'superfan', 'leaver', 'nobody'] as const
const whys = ['monster-out', 'monster-safe', 'leaver-out', 'no-monster-nobody-out', 'no-monster-only-superfan-out', 'no-monster-crew-out'] as const

describe('the picture on a phone at the end', () => {
  it('is never the same for a winner and a loser of one round', () => {
    for (const winner of winners) for (const why of whys) {
      if (winner === 'nobody') continue // nobody won, so everybody sees the same sad breakfast
      const won = new Set((['crew', 'monster', 'superfan'] as const).map((final) => endOf(winner, why, { final, won: true })))
      for (const final of ['crew', 'monster', 'superfan'] as const) expect(won).not.toContain(endOf(winner, why, { final, won: false }))
    }
  })
  it('tells the two sides apart, winning and losing', () => {
    expect(endOf('crew', 'monster-out', { final: 'chief', won: true })).toBe('crew-won')
    expect(endOf('crew', 'monster-out', { final: 'monster', won: false })).toBe('monster-lost')
    expect(endOf('monster', 'monster-safe', { final: 'superfan', won: true })).toBe('monster-won')
    expect(endOf('monster', 'monster-safe', { final: 'crew', won: false })).toBe('crew-lost')
  })
  it('shows a Monster out in space only when one went out', () => {
    expect(endOf('superfan', 'no-monster-crew-out', { final: 'superfan', won: true })).toBe('superfan-won')
    expect(endOf('superfan', 'no-monster-crew-out', { final: 'guard', won: false })).toBe('nobody')
    for (const why of ['no-monster-nobody-out', 'no-monster-only-superfan-out'] as const) {
      expect(endOf('crew', why, { final: 'chief', won: true })).toBe('crew-safe')
      expect(endOf('crew', why)).toBe('crew-safe')
      expect(endOf('crew', why, { final: 'superfan', won: false })).toBe('nobody')
    }
    // Only the Quitter went out: the Monster is still aboard, whoever holds it.
    expect(endOf('leaver', 'leaver-out', { final: 'monster', won: false })).toBe('nobody')
    expect(endOf('leaver', 'leaver-out', { final: 'superfan', won: false })).toBe('nobody')
  })
  it('follows the Quitter alone, whoever else won', () => {
    for (const winner of winners) {
      expect(endOf(winner, 'monster-out', { final: 'leaver', won: true })).toBe('leaver-won')
      expect(endOf(winner, 'monster-out', { final: 'leaver', won: false })).toBe('leaver-lost')
    }
    expect(endOf('leaver', 'leaver-out', { final: 'crew', won: false })).toBe('nobody')
    expect(endOf('leaver', 'leaver-out')).toBe('leaver-won')
  })
  it('is the one of what a Copycat counts as, won and lost', () => {
    for (const [as, why, won, end] of [
      ['monster', 'monster-safe', true, 'monster-won'], ['monster', 'monster-out', false, 'monster-lost'],
      ['chief', 'monster-out', true, 'crew-won'], ['crew', 'monster-safe', false, 'crew-lost'], [null, 'monster-out', true, 'crew-won'],
      ['leaver', 'leaver-out', true, 'leaver-won'], ['leaver', 'monster-out', false, 'leaver-lost'],
    ] as const) {
      const winner = why === 'monster-safe' ? 'monster' : why === 'leaver-out' ? 'leaver' : 'crew'
      expect(endOf(winner, why, { final: 'copycat', won }, as), `${as}, ${why}`).toBe(end)
      if (as) expect(endOf(winner, why, { final: as, won })).toBe(end)
    }
  })
  it('exists as a file, for every winner', () => {
    for (const end of ENDS) expect(existsSync(join('public', endArt(end))), end).toBe(true)
  })
})
