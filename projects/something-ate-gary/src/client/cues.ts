// When the main board makes a sound, worked out from what it already shows. A sound tells the whole room at once, so it
// may only follow what the whole room can see: somebody joining, a new phase, the public clock, a pause, and the
// result's beats. It never looks at who is asleep or who is captain: a phone that drops off in the night has a reason.
import { MACHINES, machineOf } from '../bots/crew'
import type { NightEvent } from '../game/engine'
import { talkIn } from '../game/claims'
import { onBoard } from '../game/said'
import type { PublicView, RoundResult } from '../server/views'
import { beatsFor, sceneStarts, shapeOf, voteLands, type Shape } from './beats'
import type { Moment } from './lines'
import { copycatOn } from './words'

/** Each is a file, `sound/effect/<name>.mp3`. */
export const EFFECTS = ['join', 'deal', 'night', 'morning', 'ten-left', 'vote', 'thud', 'film', 'meet', 'look', 'swap',
  'somebody-out', 'nobody-out', 'win-crew', 'win-monster', 'win-superfan', 'win-leaver', 'win-nobody', 'pause', 'resume', 'bubble', ...MACHINES.map((m) => `bot-${m.key}` as const)] as const
export type Effect = (typeof EFFECTS)[number]
/** `id` is the same every time the same moment is worked out, so nothing is played twice. */
export interface Cue {
  id: string
  effect: Effect
  line?: Moment
  /** How often the film had this line's moment before: a Copycat does what somebody else does later, and he never repeats himself. */
  again?: number
}
/** What was on the board, and the round's time, which stands still in a pause. */
export interface Seen { view: PublicView; now: number }

/** A page that was held up, or lost the station for a while, plays nothing it missed by more than this. */
const TOO_LATE = 2_000
const TEN = 10_000
const PHASE = { deal: 'deal', night: 'night', talk: 'morning', vote: 'vote' } as const

interface Due { at: number; cue: Omit<Cue, 'id'>; name: string }
const both = (effect: Effect & Moment) => ({ effect, line: effect })

/** When a scene is heard, from its start: as the light comes on, at the cut, as the cards cross. */
const HEARD: Record<Shape, number> = { meet: 1_000, look: 0, swap: 3_000 }
const SAID: Partial<Record<NightEvent['type'], Moment>> = { 'thief-steals': 'film-thief', 'tech-swaps': 'film-tech', 'chief-swaps': 'film-chief' }

/** The film, from its title to its closing. With nobody out, it opens with the board saying so. */
function filmMoments(r: RoundResult, from: number): Due[] {
  const { starts, closing } = sceneStarts(r.events, r.seats.length)
  return [
    { at: from, cue: both(r.seats.some((s) => s.out) ? 'film' : 'nobody-out'), name: 'film' },
    ...r.events.map((e, i) => {
      const shape = shapeOf(e), line = SAID[e.type], again = r.events.slice(0, i).filter((o) => o.type === e.type).length
      return { at: from + starts[i]! + HEARD[shape], cue: { effect: shape, ...(line && { line }), ...(line && again && { again }) }, name: `scene-${i + 1}` }
    }),
    { at: from + closing.at, cue: { effect: 'morning', line: 'film-end' }, name: 'closing' },
  ]
}

/** The moments of a phase, in ms from its start. */
function moments(view: PublicView): Due[] {
  if (view.phase === 'lobby') return []
  if (view.phase === 'result') {
    const r = view.result!
    const beats = beatsFor(r)
    return [
      ...r.seats.filter((s) => s.vote !== null).map((_, i) => ({ at: voteLands(i), cue: { effect: 'thud' as const }, name: `thud-${i}` })),
      ...filmMoments(r, beats.film),
      // With nobody out there is no airlock, and its moment is the winner's: two lines would queue.
      ...(beats.out < beats.ending ? [{ at: beats.out, cue: both('somebody-out'), name: 'out' }] : []),
      { at: beats.ending, cue: both(`win-${r.winner}`), name: 'win' },
    ]
  }
  const start = { at: 0, name: 'start', cue: view.phase === 'copy' ? { effect: 'night' as const, line: 'copy' as const }
    // The lights are out already. Something short, so that whoever put their phone down looks up. No line: this isn't a deal.
    : view.phase === 'night' && copycatOn(view.mix) ? { effect: 'deal' as const } : both(PHASE[view.phase]) }
  // A pause in the last seconds gives the talk more time, and then the alarm is due again: so its length is in the name.
  const long = view.endsAt! - view.startedAt
  return view.phase === 'talk' ? [start, { at: long - TEN, cue: both('ten-left'), name: `ten-left-${long}` }] : [start]
}

/** Each effect at most once at a time: four players who sit down in one tap would be four times as loud. */
export const once = (list: readonly Cue[]): Cue[] => list.filter((cue, i) => list.findIndex((o) => o.effect === cue.effect) === i)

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
  // A machine's line goes up, with the noise of that machine, whatever it says. Not by the time: the line reaches the board a moment after it was said.
  if (view.phase === 'talk' && same && view.claims.length > 0) {
    const at = onBoard(talkIn(view), next.now - view.startedAt), before = onBoard(talkIn(last.view), last.now - last.view.startedAt)
    const bot = at > before && view.players.find((p) => p.seat === view.claims[at]!.by)?.bot
    if (bot) { const machine = machineOf(bot); out.push({ id: `${view.phaseNo}-line-${at}`, effect: machine ? `bot-${machine.key}` : 'bubble' }) }
  }
  const from = same ? last.now - last.view.startedAt : -1
  const to = next.now - view.startedAt
  for (const { at, cue, name } of moments(view)) if (at > from && at <= to && to - at < TOO_LATE) out.push({ id: `${view.phaseNo}-${name}`, ...cue })
  if (same && last.view.pausedAt === null && view.pausedAt !== null) out.push({ id: `${view.phaseNo}-pause-${view.pausedAt}`, effect: 'pause', line: 'pause' })
  if (same && last.view.pausedAt !== null && view.pausedAt === null) out.push({ id: `${view.phaseNo}-resume-${last.view.pausedAt}`, effect: 'resume' })
  return out
}
