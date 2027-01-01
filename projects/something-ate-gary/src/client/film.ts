// The film: a round's night as a list of scenes. Who acts, which cards turn up, which two change places, and what lies
// where. No screen and no clock, and only the dealt cards, the events and who went out: the tests hold its last scene
// against the engine's final cards. The browser scripts load this file in plain Node, so it may load nothing but
// `./beats.ts`, written with its ending, and types with `import type`.
import type { NightEvent } from '../game/engine'
import type { Role } from '../game/roles'
import type { Moved, RoundResult } from '../server/views'
import { sceneStarts, shapeOf, type Shape } from './beats.ts'

type Seat = RoundResult['seats'][number]
/** What the film needs of a result. */
export interface Night {
  seats: Pick<Seat, 'dealt' | 'out' | 'takenBy'>[]
  vats: Pick<RoundResult['vats'], 'dealt'>
  events: readonly NightEvent[]
  /** What the Copycat copied, as the result has it. */
  copied?: RoundResult['copied']
}

/**
 * A place is a seat, or a vat after the last seat. A card is known by the place it was dealt to, never by what it is:
 * two Regular Crew cards are two cards.
 */
export interface Board {
  /** The card lying at each place. */
  cards: number[]
  /** Which cards are face up, by card. */
  up: boolean[]
}

/** The painting a scene plays in. */
export type Room = 'bunk' | 'corridor' | 'vats' | 'machine' | 'talk'

export interface Scene {
  /** Its place in the film: 0 is the title. */
  no: number
  /** From the start of the film, in ms. */
  at: number
  ms: number
  shape: Shape | 'title' | 'closing'
  room: Room
  event: NightEvent | null
  /** Seats on their feet, played by the card they were dealt. The Copycat stands last. */
  actors: number[]
  /** Places whose cards rise off the shelf, left to right. */
  raised: number[]
  /** The two raised cards change places. */
  swap: boolean
  before: Board
  after: Board
}

export interface Film {
  scenes: Scene[]
  /** What each card is, by card. */
  dealt: Role[]
  players: number
  /** Seats the votes threw out. Whoever was only taken along isn't here: it would tell who held the Safety Officer. */
  stamped: number[]
  /** What became of the card dealt to each place. */
  moved: Moved[]
  /** What the Copycat counts as is worked out from this, by `countsAs`. Not in here: this file loads no rules. */
  copied: RoundResult['copied']
}

/** Not somebody who was only taken along: they didn't lose the vote. The airlock says so. */
export const votedOut = (s: Pick<Seat, 'out' | 'takenBy'>): boolean => s.out && s.takenBy === null

/** The Copycat plays itself among people who were dealt the real card, so it stands at the end of their line. */
export const catLast = (dealt: readonly Role[], seats: readonly number[]): number[] =>
  [...seats.filter((seat) => dealt[seat] !== 'copycat'), ...seats.filter((seat) => dealt[seat] === 'copycat')]

/** Places whose cards the event shows, left to right, and whether it swaps them. */
function handled(e: NightEvent, vat: (i: number) => number): { raised: number[]; swap: boolean } {
  switch (e.type) {
    case 'monsters-meet': case 'pair-meets': case 'superfan-sees': return { raised: [], swap: false }
    case 'monster-looks': return { raised: [vat(e.vat)], swap: false }
    case 'copycat-looks': case 'psychic-player': return { raised: [e.target], swap: false }
    case 'psychic-vats': return { raised: e.vats.map(vat), swap: false }
    case 'guard-checks': return { raised: [e.seat], swap: false }
    case 'thief-steals': return { raised: [e.seat, e.target], swap: true }
    case 'tech-swaps': return { raised: [...e.targets], swap: true }
    case 'chief-swaps': return { raised: [e.seat, vat(e.vat)], swap: true }
  }
}

function roomFor(e: NightEvent): Room {
  switch (e.type) {
    case 'monsters-meet': return 'corridor'
    // The corridor's mirror has the Monster in it, so nobody may find nobody there.
    case 'superfan-sees': return e.monsters.length > 0 ? 'corridor' : 'bunk'
    case 'pair-meets': return e.seats.length > 1 ? 'bunk' : 'vats'
    case 'copycat-looks': case 'psychic-player': case 'thief-steals': case 'guard-checks': return 'bunk'
    case 'monster-looks': case 'psychic-vats': case 'chief-swaps': return 'vats'
    case 'tech-swaps': return 'machine'
  }
}

export function filmOf(night: Night): Film {
  const players = night.seats.length
  const dealt = [...night.seats.map((s) => s.dealt), ...night.vats.dealt]
  const stamped = night.seats.flatMap((s, i) => (votedOut(s) ? [i] : []))
  const { starts, closing } = sceneStarts(night.events, players)
  const touched = new Set<number>()
  let board: Board = { cards: dealt.map((_, i) => i), up: dealt.map(() => false) }

  const scenes: Scene[] = [{ no: 0, at: 0, ms: starts[0] ?? closing.at, shape: 'title', room: 'bunk', event: null, actors: [], raised: [], swap: false, before: board, after: board }]
  night.events.forEach((event, i) => {
    const actors = 'seats' in event ? catLast(dealt, event.seats) : [event.seat]
    const { raised, swap } = handled(event, (v) => players + v)
    const seen = new Set([...actors, ...(event.type === 'superfan-sees' ? event.monsters : []), ...raised.map((p) => board.cards[p]!)])
    const cards = [...board.cards]
    if (swap) {
      const [a, b] = raised as [number, number]
      ;[cards[a], cards[b]] = [cards[b]!, cards[a]!]
      touched.add(a).add(b)
    }
    const after: Board = { cards, up: board.up.map((up, card) => up || seen.has(card)) }
    const at = starts[i]!
    scenes.push({ no: i + 1, at, ms: (starts[i + 1] ?? closing.at) - at, shape: shapeOf(event), room: roomFor(event), event, actors, raised, swap, before: board, after })
    board = after
  })
  // Whoever the votes threw out keeps a card nobody has seen: the airlock turns it over.
  const kept = new Set(stamped.map((seat) => board.cards[seat]!).filter((card) => !board.up[card]))
  scenes.push({ no: scenes.length, at: closing.at, ms: closing.ms, shape: 'closing', room: 'talk', event: null, actors: [], raised: [], swap: false, before: board, after: { cards: board.cards, up: board.up.map((_, card) => !kept.has(card)) } })
  return { scenes, dealt, players, stamped, copied: night.copied, moved: board.cards.map((card, p) => (card !== p ? 'swapped' : touched.has(p) ? 'came-back' : 'stayed')) }
}
