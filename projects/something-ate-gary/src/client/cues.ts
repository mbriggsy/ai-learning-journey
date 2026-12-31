// When the main board makes a sound, worked out from what it already shows. A sound tells the whole room at once, so it
// may only follow what the whole room can see: somebody joining, a new phase, the public clock, a pause, and the
// result's beats. It never looks at who is asleep or who is captain: a phone that drops off in the night has a reason.
import type { PublicView } from '../server/views'
import { beatsFor, voteLands } from './beats'
import type { Moment } from './lines'
import { copycatOn } from './words'

/** Each is a file, `sound/effect/<name>.mp3`. */
export const EFFECTS = ['join', 'deal', 'night', 'morning', 'ten-left', 'vote', 'thud', 'somebody-out', 'nobody-out',
  'win-crew', 'win-monster', 'win-superfan', 'win-leaver', 'win-nobody', 'pause', 'resume'] as const
export type Effect = (typeof EFFECTS)[number]
/** `id` is the same every time the same moment is worked out, so nothing is played twice. */
export interface Cue { id: string; effect: Effect; line?: Moment }
/** What was on the board, and the round's time, which stands still in a pause. */
export interface Seen { view: PublicView; now: number }

/** A page that was held up, or lost the station for a while, plays nothing it missed by more than this. */
const TOO_LATE = 2_000
const TEN = 10_000
const PHASE = { deal: 'deal', night: 'night', talk: 'morning', vote: 'vote' } as const

/** The moments of a phase, in ms from its start. */
function moments(view: PublicView): { at: number; cue: Omit<Cue, 'id'>; name: string }[] {
  const both = (effect: Effect & Moment) => ({ effect, line: effect })
  if (view.phase === 'lobby') return []
  if (view.phase === 'result') {
    const seats = view.result!.seats
    const beats = beatsFor(seats.length)
    return [
      ...seats.filter((s) => s.vote !== null).map((_, i) => ({ at: voteLands(i), cue: { effect: 'thud' as const }, name: `thud-${i}` })),
      { at: beats.out, cue: both(seats.some((s) => s.out) ? 'somebody-out' : 'nobody-out'), name: 'out' },
      { at: beats.ending, cue: both(`win-${view.result!.winner}`), name: 'win' },
    ]
  }
  const start = { at: 0, name: 'start', cue: view.phase === 'copy' ? { effect: 'night' as const, line: 'copy' as const }
    // The lights are out already. Something short, so that whoever put their phone down looks up. No line: this isn't a deal.
    : view.phase === 'night' && copycatOn(view.mix) ? { effect: 'deal' as const } : both(PHASE[view.phase]) }
  // A pause in the last seconds gives the talk more time, and then the alarm is due again: so its length is in the name.
  const long = view.endsAt! - view.startedAt
  return view.phase === 'talk' ? [start, { at: long - TEN, cue: both('ten-left'), name: `ten-left-${long}` }] : [start]
}

/** Everything the room should hear between two looks at the board. After a load there is no `last`, and nothing to hear. */
export function cues(last: Seen | null, next: Seen): Cue[] {
  if (!last) return []
  const { view } = next
  const same = last.view.phaseNo === view.phaseNo
  const out: Cue[] = []
  if (view.phase === 'lobby' && same) {
    const before = new Set(last.view.players.map((p) => p.id))
    for (const p of view.players) if (!before.has(p.id)) out.push({ id: `join-${p.id}`, effect: 'join' })
  }
  const from = same ? last.now - last.view.startedAt : -1
  const to = next.now - view.startedAt
  for (const { at, cue, name } of moments(view)) if (at > from && at <= to && to - at < TOO_LATE) out.push({ id: `${view.phaseNo}-${name}`, ...cue })
  if (same && last.view.pausedAt === null && view.pausedAt !== null) out.push({ id: `${view.phaseNo}-pause-${view.pausedAt}`, effect: 'pause', line: 'pause' })
  if (same && last.view.pausedAt !== null && view.pausedAt === null) out.push({ id: `${view.phaseNo}-resume-${last.view.pausedAt}`, effect: 'resume' })
  return out
}
