import type { NightEvent } from '../game/engine'

/**
 * The result comes in three beats, counted in ms from the start of the phase, so a refreshed TV lands on the right one.
 * The votes land one at a time, so a full table needs longer. Count the seats of that round, never the people in the
 * room: somebody can join while the votes are read, and the beats would jump.
 */
export const voteLands = (i: number): number => 1_000 + i * 700
export function beatsFor(seats: number): { out: number; ending: number } {
  const out = Math.max(7_000, 3_000 + seats * 700)
  return { out, ending: out + 8_000 }
}

// --- The film -----------------------------------------------------------------------------------
// How long each scene lasts, and what kind of scene it is. The board, the phones, the sounds and the browser scripts all
// read this table. Types only in this file, so that plain Node can load it.

/** Meet: people face each other. Look: a card rises and turns over. Swap: two cards rise and change places. */
export type Shape = 'meet' | 'look' | 'swap'
const SCENE: Record<NightEvent['type'], { ms: number; shape: Shape }> = {
  'monsters-meet': { ms: 5_000, shape: 'meet' },
  'pair-meets': { ms: 4_000, shape: 'meet' },
  'superfan-sees': { ms: 4_000, shape: 'look' },
  'monster-looks': { ms: 4_000, shape: 'look' },
  'psychic-player': { ms: 4_000, shape: 'look' },
  'psychic-vats': { ms: 4_000, shape: 'look' },
  'guard-checks': { ms: 4_000, shape: 'look' },
  'thief-steals': { ms: 7_000, shape: 'swap' },
  'tech-swaps': { ms: 7_000, shape: 'swap' },
  'chief-swaps': { ms: 7_000, shape: 'swap' },
}
const TITLE = 5_000
/** Every card is up at once, so a bigger table gets longer to read them. */
const closingFor = (seats: number): number => 5_000 + Math.max(0, seats - 3) * 500

/** One Clone alone meets nobody: that is a search. */
export const shapeOf = (e: NightEvent): Shape => (e.type === 'pair-meets' && e.seats.length < 2 ? 'look' : SCENE[e.type].shape)

/** When each event's scene starts, in ms from the start of the film, and then the closing. The title comes first. */
export function sceneStarts(events: readonly NightEvent[], seats: number): { starts: number[]; closing: { at: number; ms: number } } {
  let at = TITLE
  const starts = events.map((e) => { const start = at; at += SCENE[e.type].ms; return start })
  return { starts, closing: { at, ms: closingFor(seats) } }
}
