// The jokes: short enough to read, about nothing in the round, and never the same one too soon.
import { describe, expect, it } from 'vitest'
import { MACHINES } from '../src/bots/crew'
import { JOKES, jokeKind } from '../src/bots/jokes'
import { lineText, READING, readingTime } from '../src/game/said'
import { CARD } from '../src/game/roles'
import { movesDue, nextMove } from '../src/server/bots'
import { Table } from './helpers'

const all = Object.entries(JOKES).flatMap(([bot, lists]) => Object.entries(lists).flatMap(([kind, list]) => list.map((joke) => ({ bot, kind, joke }))))

describe('every joke', () => {
  it('belongs to one of the nine, and each has all its lists', () => {
    expect(Object.keys(JOKES)).toEqual(MACHINES.map((m) => m.key))
    for (const lists of Object.values(JOKES)) expect(Object.entries(lists).map(([kind, l]) => `${kind} ${l.length}`)).toEqual(['open 8', 'accuse 8', 'reply 4', 'ask 2', 'nobody 1', 'last 2'])
    expect(new Set(all.map((j) => j.joke)).size, 'and none is there twice').toBe(all.length)
  })
  it('is at most 45 letters with a name of twelve, and holds a name only where one was said', () => {
    for (const { kind, joke } of all) {
      expect(joke.replaceAll('{n}', 'W'.repeat(12)).length, joke).toBeLessThanOrEqual(45)
      if (kind !== 'accuse') expect(joke).not.toContain('{n}')
    }
  })
  it('names no card, no side and no vat, and is no claim', () => {
    const cards = Object.values(CARD).map((c) => c.name.replace(/^The /, ''))
    for (const { joke } of all) expect(joke).not.toMatch(new RegExp(`\\b(${cards.join('|')}|crew|vats?|dealt|swapped|my card)\\b`, 'i'))
  })
})

describe('over an evening', () => {
  it('no machine tells the same story-joke twice in eight rounds, and no line is longer than it can be read', () => {
    const t = new Table(1, 5).fill(5), heard: Record<string, string[]> = {}
    for (let round = 0; round < 8; round++) {
      t.to('talk')
      for (let at = nextMove(t.room); at !== null && t.room.phase === 'talk'; at = nextMove(t.room)) { t.now = Math.max(t.now, at); t.do({ type: 'tick', moves: movesDue(t.room, t.now, t.rng) }) }
      const { claims, seats, mix } = t.room.round!, talk = { claims, names: seats.map((s) => s.name), cards: mix }
      const seen = new Set<number>()
      claims.forEach((c, i) => {
        const { text, joke } = lineText(talk, i)
        expect(text.length + joke.length).toBeLessThanOrEqual(READING.most / 1000 * 17)
        expect(readingTime(text.length + joke.length)).toBeLessThanOrEqual(READING.most)
        if (!seen.has(c.by) && c.joke) (heard[seats[c.by]!.bot!] ??= []).push(c.joke)
        seen.add(c.by)
      })
      t.to('result')
    }
    expect(Object.keys(heard)).toHaveLength(4)
    for (const list of Object.values(heard)) expect([list.length, new Set(list).size]).toEqual([8, 8])
  }, 20_000)
  it('there is none for owning up', () => {
    expect(jokeKind([{ is: 'dealt', role: 'monster' }, { is: 'taken', seat: 1, how: 'stole' }], false)).toBeNull()
  })
})
