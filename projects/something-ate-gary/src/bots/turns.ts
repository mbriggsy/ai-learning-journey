// Which machine is next, when, and what for. The only input is what everybody can see, so nobody learns anything from who
// speaks or from when: the same talk gives the same turns, whatever anybody holds. See docs/plans/008, "How it runs".
import { lastCard, opinion, talkIn, unanswered, type About, type Claim } from '../game/claims'
import { goesUp, READING } from '../game/said'
import type { Phase } from '../game/round'
import type { PublicView } from '../server/views'

const S = 1000
/** How the talk moves. All in one place, because playing it is what sets these. Reading time is in said.ts. */
export const PACE = {
  /** Between two lines while stories are told, and before an answer. */
  quick: 1.2 * S,
  /** Afterwards, so people can talk. */
  slow: 5 * S,
  /** An answer comes no sooner after the tap than this. */
  answer: 4 * S,
  /** Nobody starts a line this close to the end of the talk. */
  hush: 12 * S,
  /** After this many stories in a row comes another kind of line. After as many opinions, a question. */
  every: 3,
  /** Opinions after the stories: in all, and for each machine. */
  opinions: 10, each: 2,
  /** With this many machines, every second story goes without a joke. */
  many: 6,
} as const

export type Silent = Exclude<Phase, 'lobby' | 'talk' | 'result'>
/**
 * When a machine has looked at its card, answered its question or questions and voted: from and to, inside each phase's
 * shortest time. A phase that is missing here would count as the talk, so a new one has to say what it is.
 */
const MOMENTS: Readonly<Record<Silent, readonly [number, number]>> = { deal: [1.5 * S, 5 * S], copy: [3 * S, 11 * S], night: [3 * S, 11 * S], vote: [2 * S, 4.5 * S] }
export const isSilent = (phase: PublicView['phase']): phase is Silent => phase in MOMENTS

/** Dice everybody could throw: always the same for the same words. */
function dice(...words: (string | number)[]): number {
  let h = 2166136261
  for (const c of words.join('|')) h = Math.imul(h ^ c.codePointAt(0)!, 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32
}

/** How far into a silent phase this machine is done. */
export function momentOf(view: Pick<PublicView, 'code' | 'phaseNo'>, phase: Silent, seat: number): number {
  const [from, to] = MOMENTS[phase]
  return Math.round(from + dice(view.code, view.phaseNo, 'moment', seat) * (to - from))
}

export type Turn = { seat: number; joke: boolean } & (
  | { does: 'open' }
  /** Answer everything this person has said since their last answer. */
  | { does: 'reply'; to: number; about: About }
  /** `to` is null when it asks everybody. */
  | { does: 'ask'; to: number | null; about: 'card' | 'suspect' }
  /** Accuse somebody, or say that it was nobody. */
  | { does: 'judge' }
)
/** `at` counts from the start of the talk. */
export interface Line { at: number; turn: Turn }

const isAnswer = (c: Claim): boolean => c.says.some((s) => s.is === 'reply')
const isQuestion = (c: Claim): boolean => c.says.some((s) => s.is === 'ask')
const isAsked = (claims: readonly Claim[], about: 'card' | 'suspect', seat: number): boolean =>
  claims.some((c) => c.says.some((s) => s.is === 'ask' && s.about === about && (s.seat === null || s.seat === seat)))
/** The machine a claim is about, or null. */
function namedIn(c: Claim, machines: readonly number[]): number | null {
  for (const s of c.says) {
    const seats = s.is === 'suspect' || s.is === 'copied' ? [s.seat] : s.is !== 'night' ? []
      : s.fact.type === 'psychic-player' || s.fact.type === 'thief-steals' ? [s.fact.target] : s.fact.type === 'tech-swaps' ? s.fact.targets : s.fact.type === 'pair-meets' ? s.fact.others : []
    const one = seats.find((seat) => machines.includes(seat))
    if (one !== undefined) return one
  }
  return null
}

/** The next line of the talk. Null when it is too late for one, and 'done' when no machine has anything to add. */
export function nextLine(view: PublicView): Line | 'done' | null {
  const seated = view.players.filter((p) => p.seat !== null)
  const machines = seated.filter((p) => p.bot).map((p) => p.seat!)
  const people = seated.filter((p) => !p.bot).map((p) => p.seat!).sort((a, b) => a - b)
  if (view.phase !== 'talk' || machines.length === 0) return null
  const { claims } = view
  const lastLine = (seat: number): number => claims.findLastIndex((c) => c.by === seat)
  const lines = claims.filter((c) => machines.includes(c.by))
  const order = [...machines].sort((a, b) => dice(view.code, view.phaseNo, 'order', a) - dice(view.code, view.phaseNo, 'order', b))
  const opened = order.filter((seat) => lastLine(seat) >= 0)
  const all = opened.length === machines.length
  const longestSilent = [...opened].sort((a, b) => lastLine(a) - lastLine(b))

  // A person's line that waits goes before any machine, so nobody is due before the whole list has had its time.
  const free = goesUp(talkIn(view)).at(-1)?.until ?? READING.from - PACE.quick
  const soon = free + PACE.quick
  const late = (view.endsAt ?? Infinity) - view.startedAt - PACE.hush
  const line = (at: number, turn: Turn): Line | null => (at > late ? null : { at, turn })

  // Whoever has waited longest for an answer.
  const waiting = people.flatMap((seat) => { const list = unanswered(claims, seat); return list.length ? [{ seat, list }] : [] }).sort((a, b) => a.list[0]! - b.list[0]!)[0]
  const answer = (): Line | null => {
    const { seat: to, list } = waiting!
    const newest = claims[list.at(-1)!]!, named = namedIn(newest, opened)
    const about: About = newest.says.some((s) => s.is === 'dealt') ? 'card' : newest.says.some((s) => s.is === 'suspect') ? 'suspect' : 'nobody'
    return line(Math.max(soon, claims[list[0]!]!.at + PACE.answer), { seat: named ?? longestSilent[0]!, does: 'reply', to, about, joke: true })
  }
  /** Ask somebody who hasn't said. Three people or more are asked together. */
  const question = (about: 'card' | 'suspect', at: number, seat: number): Line | null | undefined => {
    const silent = people.find((p) => !isAsked(claims, about, p) && (about === 'card' ? lastCard(claims, p) : opinion(claims, p)) === null)
    return silent === undefined ? undefined : line(at, { seat, does: 'ask', to: people.length > 2 ? null : silent, about, joke: about === 'suspect' })
  }

  if (!all) {
    const story = (): Line | null => line(soon, { seat: order.find((seat) => lastLine(seat) < 0)!, does: 'open', joke: machines.length < PACE.many || opened.length % 2 === 0 })
    if (opened.length === 0) return story()
    if (waiting && !isAnswer(lines.at(-1)!)) {
      const reply = answer()
      // Nobody waits with the next story for an answer that isn't due yet.
      if (reply && reply.at <= soon) return reply
    }
    // How many stories in a row: a machine's first line is its story.
    let stories = 0
    for (const l of [...lines].reverse()) { if (claims.findIndex((c) => c.by === l.by) !== claims.indexOf(l)) break; stories++ }
    if (stories < PACE.every) return story()
    // Nobody says "I can't hear you" to somebody who has just spoken.
    if (waiting) return answer()
    const ask = question('card', soon, longestSilent[0]!)
    return ask !== undefined ? ask : line(soon, { seat: longestSilent[0]!, does: 'judge', joke: true })
  }

  if (waiting) return answer()
  const accused = (seat: number): boolean => claims.some((c, i) => i > lastLine(seat) && c.says.some((s) => s.is === 'suspect' && s.seat === seat))
  const speakers = [...longestSilent].sort((a, b) => Number(accused(b)) - Number(accused(a)))
  const calm = free + PACE.slow
  const ask = question('card', calm, speakers[0]!)
  if (ask !== undefined) return ask
  // Opinions since every machine has told its story.
  const told = Math.max(...machines.map((seat) => claims.findIndex((c) => c.by === seat)))
  const after = claims.filter((c, i) => i > told && machines.includes(c.by))
  const opinions = after.filter((c) => !isAnswer(c) && !isQuestion(c))
  const sinceAsked = after.slice(after.findLastIndex(isQuestion) + 1).filter((c) => !isAnswer(c)).length
  if (sinceAsked >= PACE.every) {
    const whom = question('suspect', calm, speakers[0]!)
    if (whom !== undefined) return whom
  }
  // Nobody speaks twice running, unless there is only one machine.
  const spoke = machines.length > 1 ? lines.at(-1)!.by : null
  const next = opinions.length < PACE.opinions && speakers.find((seat) => seat !== spoke && opinions.filter((c) => c.by === seat).length < PACE.each)
  return next === false || next === undefined ? 'done' : line(calm, { seat: next, does: 'judge', joke: true })
}

/** The machines have said it all, and the last line has had its time. Then the board says so, and suggests the vote. */
export function nothingToAdd(view: PublicView, now: number): boolean {
  if (nextLine(view) !== 'done') return false
  return (view.pausedAt ?? now) - view.startedAt >= (goesUp(talkIn(view)).at(-1)?.until ?? 0)
}
