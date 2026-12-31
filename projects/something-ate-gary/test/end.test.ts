import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { endArt, endOf } from '../src/client/art'

const winners = ['crew', 'monster', 'superfan', 'nobody'] as const

describe('the picture on a phone at the end', () => {
  it('is never the same for a winner and a loser of one round', () => {
    for (const winner of winners) {
      if (winner === 'nobody') continue // nobody won, so everybody sees the same sad breakfast
      const won = new Set((['crew', 'monster', 'superfan'] as const).map((final) => endOf(winner, { final, won: true })))
      for (const final of ['crew', 'monster', 'superfan'] as const) expect(won).not.toContain(endOf(winner, { final, won: false }))
    }
  })
  it('tells the two sides apart, winning and losing', () => {
    expect(endOf('crew', { final: 'chief', won: true })).toBe('crew-won')
    expect(endOf('crew', { final: 'monster', won: false })).toBe('monster-lost')
    expect(endOf('monster', { final: 'superfan', won: true })).toBe('monster-won')
    expect(endOf('monster', { final: 'crew', won: false })).toBe('crew-lost')
  })
  it('puts no Monster in the picture of a round that had none', () => {
    expect(endOf('superfan', { final: 'superfan', won: true })).toBe('superfan-won')
    expect(endOf('superfan', { final: 'guard', won: false })).toBe('nobody')
  })
  it('exists as a file, for every winner', () => {
    for (const end of ['crew-won', 'crew-lost', 'monster-won', 'monster-lost', 'superfan-won', 'nobody'] as const) expect(existsSync(join('public', endArt(end))), end).toBe(true)
  })
})
