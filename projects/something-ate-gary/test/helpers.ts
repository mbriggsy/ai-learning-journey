import { mulberry } from './rng'
import type { Mix } from '../src/game/mixes'
import type { Pick, Shape } from '../src/game/questions'
import type { Role } from '../src/game/roles'
import { newRoom, nextDeadline, step, type Event, type Room } from '../src/game/round'

/** Test mixes of our own, so these tests don't move when the measured ones do. */
const BAG: Role[] = ['monster', 'thief', 'tech', 'chief', 'psychic', 'superfan', 'guard', 'monster', 'crew', 'crew', 'crew', 'crew', 'monster']
/** At the front, or a small table never deals them. */
const NEWEST: Role[] = ['pair', 'pair', 'leaver', 'dragger']
export const mixes: Record<number, Mix[]> = Object.fromEntries([3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, [
  { cards: BAG.slice(0, n + 3), crew: 0.5 },
  { cards: [...BAG.slice(1), BAG[0]!].slice(0, n + 3), crew: 0.5 },
  { cards: [...NEWEST, ...BAG].slice(0, n + 3), crew: 0.5 },
]]))

/** The same with the Copycat, apart, so that no seeded test above deals differently. */
export const copycatMixes: Record<number, Mix[]> = Object.fromEntries(Object.entries(mixes).map(([n, list]) => [n, list.map(({ cards, crew }) => (
  { cards: ['copycat' as const, ...cards].slice(0, Number(n) + 3), crew }))]))

export class Table {
  room: Room
  now = 1_000_000
  problem: string | undefined
  readonly rng: () => number
  constructor(players: number, seed = 1, private readonly decks: Record<number, readonly Mix[]> = mixes) {
    this.rng = mulberry(seed)
    this.room = newRoom('BCDF', this.now)
    for (let i = 0; i < players; i++) this.do({ type: 'join', id: `p${i}`, token: `t${i}`, name: `Player ${i}` })
  }
  do(event: Event, after = 0): this {
    this.now += after
    const { room, problem } = step(this.room, event, { now: this.now, rng: this.rng, mixes: this.decks })
    this.room = room
    this.problem = problem
    return this
  }
  /** Let the clock run to the next thing the room is waiting for. */
  wait(): this {
    const due = nextDeadline(this.room)
    if (due === null) throw new Error('the room waits for a person')
    this.now = Math.max(this.now, due)
    return this.do({ type: 'tick' })
  }
  tap(type: 'start' | 'next' | 'back-to-lobby' | 'call-vote' | 'ready', by = 'p0'): this {
    return this.do({ type, by, phaseNo: this.room.phaseNo })
  }
  /** Machines sit down until there are this many players. */
  fill(to: number, by = 'p0'): this {
    const seats = Array.from({ length: 10 }, (_, i) => ({ id: `m${this.room.phaseNo}-${this.room.players.length}-${i}`, token: `machine ${i}` }))
    return this.do({ type: 'fill', by, phaseNo: this.room.phaseNo, to, seats })
  }
  get seats() { return this.room.round!.seats }
  /** Every seat finishes the phase it is in. */
  allDo(): this {
    const { phase, phaseNo } = this.room
    for (const [i, seat] of this.seats.entries()) {
      if (this.room.phaseNo !== phaseNo) break
      if (phase === 'deal') this.tap('ready', seat.id)
      if (phase === 'copy' || phase === 'night') this.do({ type: 'choose', by: seat.id, phaseNo, pick: this.goodPick(i) })
      if (phase === 'vote') this.do({ type: 'vote', by: seat.id, phaseNo, seat: (i + 1 + Math.floor(this.rng() * (this.seats.length - 1))) % this.seats.length })
    }
    return this
  }
  goodPick(seat: number): Pick {
    const takes = this.room.round!.questions[seat]!.takes
    return pickOf(takes[Math.floor(this.rng() * takes.length)]!, seat, this.seats.length, this.rng)
  }
  /** Play on until this phase opens. */
  to(phase: Room['phase']): this {
    if (this.room.phase === 'lobby') this.tap('start')
    while (this.room.phase !== phase) {
      if (this.room.phase === 'result') this.tap('next')
      else if (this.room.phase === 'talk') this.tap('call-vote')
      else this.allDo().wait()
    }
    return this
  }
}

export function pickOf(shape: Shape, seat: number, players: number, rng: () => number): Pick {
  const from = (list: number[], n: number) => {
    const a = [...list]
    return Array.from({ length: n }, () => a.splice(Math.floor(rng() * a.length), 1)[0]!)
  }
  const others = Array.from({ length: players }, (_, i) => i).filter((i) => i !== seat)
  switch (shape) {
    case 'one-player': return { kind: 'seats', seats: from(others, 1) }
    case 'two-players': return { kind: 'seats', seats: from(others, 2) }
    case 'one-vat': return { kind: 'vats', vats: from([0, 1, 2], 1) }
    case 'two-vats': return { kind: 'vats', vats: from([0, 1, 2], 2) }
  }
}
