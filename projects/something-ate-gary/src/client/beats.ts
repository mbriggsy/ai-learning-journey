import type { NightEvent } from '../game/engine'

/** The votes land one at a time, so a full table needs longer. */
export const voteLands = (i: number): number => 1_000 + i * 700
const AIRLOCK = 6_000

/**
 * The result comes in four beats: the votes, last night's film, the airlock, the winner. This is when the last three
 * start, in ms from the start of the phase, so a refreshed board lands on the right one. With nobody out, the airlock has
 * no length. Count the seats of that round, never the people in the room: somebody can join while the votes are read, and
 * the beats would jump.
 */
export function beatsFor(r: { seats: readonly { out: boolean }[]; events: readonly NightEvent[] }): { film: number; out: number; ending: number } {
  const film = Math.max(7_000, 3_000 + r.seats.length * 700)
  const { closing } = sceneStarts(r.events, r.seats.length)
  const out = film + closing.at + closing.ms
  return { film, out, ending: out + (r.seats.some((s) => s.out) ? AIRLOCK : 0) }
}

/**
 * Which round it is, for picking a joke or a narrator's line: the next round has the next one. A round has five phases,
 * and one with the Copycat six, so now and then one is skipped. The film and the sounds both count with this.
 */
export const roundNo = (phaseNo: number): number => Math.floor(phaseNo / 5)

// --- The film -----------------------------------------------------------------------------------
// How long each scene lasts, and what kind of scene it is. The board, its style sheet, the phones, the sounds and the
// browser scripts all go by this table. Types only in this file, so that plain Node can load it.

/** Meet: people face each other. Look: a card rises and turns over. Swap: two cards rise and change places. */
export type Shape = 'meet' | 'look' | 'swap'
const SCENE: Record<NightEvent['type'], { ms: number; shape: Shape }> = {
  'copycat-looks': { ms: 4_000, shape: 'look' },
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
