// The machines at the table, for the server: when the next one is due, and what the due ones do. Worked out from the saved
// room each time, so a restart loses nothing. A line has been said when it is in the record.
import { JOKES } from '../bots/jokes'
import { choose, speak, vote } from '../bots/play'
import { isSilent, momentOf, nextLine, type Turn } from '../bots/turns'
import type { Said } from '../game/claims'
import type { Rng } from '../game/engine'
import type { Pick } from '../game/questions'
import { isPaused, type Move, type MoveEvent, type Room } from '../game/round'
import { phoneView, publicView } from './views'

interface Due { at: number; seat: number; turn: Turn | null }

/** Every machine with something to do, and the real time it does it. */
function due(room: Room): Due[] {
  const { round, phase, startedAt } = room
  if (!round || isPaused(room) || !round.seats.some((s) => s.bot)) return []
  if (isSilent(phase)) {
    return round.seats.flatMap((s, seat) => (s.bot && !round.done[seat] ? [{ at: startedAt + momentOf(room, phase, seat), seat, turn: null }] : []))
  }
  const next = nextLine(publicView(room))
  return next && next !== 'done' ? [{ at: startedAt + next.at, seat: next.turn.seat, turn: next.turn }] : []
}

/** When the next machine does something, or null. */
export function nextMove(room: Room): number | null {
  const all = due(room).map((d) => d.at)
  return all.length ? Math.min(...all) : null
}

/** What every machine that is due by now does. Each move has a plain one to go with it, for when the first can't be made. */
export function movesDue(room: Room, now: number, rng: Rng): Move[] {
  return due(room).filter((d) => d.at <= now).map(({ seat, turn }) => {
    const plain = withoutThinking(room, seat, turn, rng)
    try { return { event: thought(room, seat, turn, rng), fallback: plain } }
    catch (err) {
      console.error('a machine could not think:', err)
      return { event: plain, fallback: plain }
    }
  })
}

const by = (room: Room, seat: number) => ({ by: room.round!.seats[seat]!.id, phaseNo: room.phaseNo })

/** The thinking gets what a phone in that seat is sent, and dice. */
function thought(room: Room, seat: number, turn: Turn | null, rng: Rng): MoveEvent {
  const view = phoneView(room, room.round!.seats[seat]!.id)
  if (turn) return { type: 'say', ...by(room, seat), ...speak(view, turn, rng, room.told) }
  if (room.phase === 'vote') return { type: 'vote', ...by(room, seat), seat: vote(view, rng) }
  return room.phase === 'deal' ? { type: 'ready', ...by(room, seat) } : { type: 'choose', ...by(room, seat), pick: choose(view, rng) }
}

function withoutThinking(room: Room, seat: number, turn: Turn | null, rng: Rng): MoveEvent {
  const round = room.round!, from = Math.floor(rng() * (round.seats.length - 1))
  const other = (k: number): number => (seat + 1 + ((from + k) % (round.seats.length - 1))) % round.seats.length
  if (turn) {
    // It still answers and still asks, or the same person would stay next for ever. Otherwise it only jokes.
    const says: Said[] = turn.does === 'reply' ? [{ is: 'reply', seat: turn.to, about: turn.about, fits: turn.about !== 'suspect', why: null }]
      : turn.does === 'ask' ? [{ is: 'ask', seat: turn.to, about: turn.about }] : []
    return { type: 'say', ...by(room, seat), says, joke: JOKES[round.seats[seat]!.bot!]?.open[0] ?? null, plain: true }
  }
  if (room.phase === 'vote') return { type: 'vote', ...by(room, seat), seat: other(0) }
  if (room.phase === 'deal') return { type: 'ready', ...by(room, seat) }
  const shape = round.questions[seat]!.takes[0]!, vat = Math.floor(rng() * 3)
  const pick: Pick = shape === 'one-player' ? { kind: 'seats', seats: [other(0)] } : shape === 'two-players' ? { kind: 'seats', seats: [other(0), other(1)] }
    : shape === 'one-vat' ? { kind: 'vats', vats: [vat] } : { kind: 'vats', vats: [vat, (vat + 1) % 3] }
  return { type: 'choose', ...by(room, seat), pick }
}
