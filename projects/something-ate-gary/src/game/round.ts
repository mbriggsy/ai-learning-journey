// The round: one room's whole state, and the one function that changes it.
// Pure: the time, the dice and every id come in from outside. See docs/plans/001.
import {
  choiceNeeded, deal, judge, randomChoice, resolveNight,
  type Deal, type Night, type Rng, type Verdict,
} from './engine'
import { answers, questionFor, toChoice, type Pick, type Question } from './questions'
import { MAX_PLAYERS, MIN_PLAYERS, type Role } from './roles'
import type { Mix } from './mixes'

export type Phase = 'lobby' | 'deal' | 'night' | 'dawn' | 'talk' | 'vote' | 'result'
export const TALK_MINUTES = [3, 5, 7] as const
export type TalkMinutes = (typeof TALK_MINUTES)[number]

const S = 1000
/** Shortest and longest each phase can last. Talk is set by the captain. */
export const LIMITS = {
  deal: { min: 6 * S, max: 40 * S },
  night: { min: 12 * S, max: 45 * S },
  dawn: { min: 8 * S, max: 45 * S },
  vote: { min: 5 * S, max: 60 * S },
} as const
/** How long we hold the game for a phone that went to sleep. */
export const EXCUSE_AFTER = 20 * S

export interface Player {
  id: string
  token: string
  name: string
  /** 1 to 10. Shown beside the name, so nobody is told apart by color alone. */
  badge: number
  /** When the last socket went away, or null while connected. */
  droppedAt: number | null
}

/** Players in a round are fixed when it starts, and copied, so removing someone can't break the result. */
export interface Seat { id: string; name: string; badge: number }

export interface Round {
  seats: Seat[]
  mix: Role[]
  dealt: Deal
  questions: Question[]
  picks: (Pick | null)[]
  night: Night | null
  votes: (number | null)[]
  verdict: Verdict | null
  /** Who has finished this phase. Secret: the order people finish in is a clue. */
  done: boolean[]
}

export interface Room {
  code: string
  phase: Phase
  /** Goes up at every phase change. A tap meant for an older phase is ignored. */
  phaseNo: number
  startedAt: number
  endsAt: number | null
  talkMinutes: TalkMinutes
  players: Player[]
  round: Round | null
  lastMix: { players: number; index: number } | null
}

export type Event =
  | { type: 'join'; id: string; token: string; name: string }
  | { type: 'connect'; id: string }
  | { type: 'disconnect'; id: string }
  | { type: 'talk-length'; by: string; minutes: TalkMinutes }
  | { type: 'remove'; by: string; phaseNo: number; id: string }
  | { type: 'start' | 'next' | 'back-to-lobby' | 'call-vote' | 'ready' | 'got-it'; by: string; phaseNo: number }
  | { type: 'choose'; by: string; phaseNo: number; pick: Pick }
  | { type: 'vote'; by: string; phaseNo: number; seat: number }
  | { type: 'tick' }

export interface Outside { now: number; rng: Rng; mixes: Readonly<Record<number, readonly Mix[]>> }
/** `problem` is a sentence for the one phone that asked. Late taps have none: they are just ignored. */
export interface Result { room: Room; problem?: string }

export function newRoom(code: string, now: number): Room {
  return {
    code, phase: 'lobby', phaseNo: 1, startedAt: now, endsAt: null, talkMinutes: 5,
    players: [], round: null, lastMix: null,
  }
}

export const isConnected = (p: Player): boolean => p.droppedAt === null
export const captainOf = (room: Room): string | null => room.players.find(isConnected)?.id ?? null
export const seatOf = (room: Room, id: string): number | null => {
  const i = room.round?.seats.findIndex((s) => s.id === id) ?? -1
  return i < 0 ? null : i
}

/** Trim, squeeze spaces, drop invisible characters. */
export const cleanName = (raw: string): string =>
  raw.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()

export function nameProblem(room: Room, name: string): string | null {
  const length = [...name].length
  if (length < 1) return 'A name is required. Any name.'
  if (length > 12) return 'Too long. 12 letters at most.'
  const key = name.toLocaleLowerCase('en')
  if (room.players.some((p) => p.name.toLocaleLowerCase('en') === key)) return 'Someone here already has that name.'
  return null
}

/** The next moment the room must wake up by itself, or null when it is waiting for a person. */
export function nextDeadline(room: Room): number | null {
  if (room.endsAt === null) return null
  const { round, phase } = room
  if (!round || phase === 'talk' || phase === 'lobby' || phase === 'result') return room.endsAt
  // Nobody has done anything yet: the phones may all be asleep, or the server just restarted. Wait it out.
  if (!round.done.some(Boolean)) return room.endsAt
  let all = room.startedAt + LIMITS[phase].min
  round.seats.forEach((seat, i) => {
    if (round.done[i]) return
    const player = room.players.find((p) => p.id === seat.id)
    if (!player) return
    if (player.droppedAt === null) { all = Infinity; return }
    // Night and vote also give a phone that dozed off earlier its 20 seconds to wake up.
    const from = phase === 'night' || phase === 'vote' ? Math.max(player.droppedAt, room.startedAt) : player.droppedAt
    all = Math.max(all, from + EXCUSE_AFTER)
  })
  return Math.min(room.endsAt, all)
}

export function step(before: Room, event: Event, out: Outside): Result {
  const room = structuredClone(before)
  const problem = apply(room, event, out)
  if (problem) return { room: before, problem }
  // Move on as far as the clock says. Each new phase starts now, so this ends.
  for (let due = nextDeadline(room); due !== null && out.now >= due; due = nextDeadline(room)) advance(room, out)
  return { room }
}

function apply(room: Room, e: Event, out: Outside): string | void {
  if ('phaseNo' in e && e.phaseNo !== room.phaseNo) return
  if ('by' in e && !room.players.some((p) => p.id === e.by)) return
  const captain = 'by' in e && captainOf(room) === e.by
  const between = room.phase === 'lobby' || room.phase === 'result'

  switch (e.type) {
    case 'join': {
      if (room.players.some((p) => p.id === e.id || p.token === e.token)) return
      if (room.players.length >= MAX_PLAYERS) return 'The station is full. Ten people is the limit.'
      const name = cleanName(e.name)
      const problem = nameProblem(room, name)
      if (problem) return problem
      let badge = 1
      while (room.players.some((p) => p.badge === badge)) badge++
      room.players.push({ id: e.id, token: e.token, name, badge, droppedAt: null })
      return
    }
    case 'connect': {
      const p = room.players.find((x) => x.id === e.id)
      if (p) p.droppedAt = null
      return
    }
    case 'disconnect': {
      const p = room.players.find((x) => x.id === e.id)
      if (p && p.droppedAt === null) p.droppedAt = out.now
      return
    }
    case 'talk-length':
      if (captain && between) room.talkMinutes = e.minutes
      return
    case 'remove':
      if (captain && between && e.id !== e.by) room.players = room.players.filter((p) => p.id !== e.id)
      return
    case 'start':
    case 'next': {
      if (!captain || room.phase !== (e.type === 'start' ? 'lobby' : 'result')) return
      return startRound(room, out)
    }
    case 'back-to-lobby':
      if (!captain || room.phase !== 'result') return
      room.round = null
      enter(room, 'lobby', out.now)
      return
    case 'call-vote':
      if (captain && room.phase === 'talk') enter(room, 'vote', out.now)
      return
    case 'ready':
    case 'got-it': {
      const seat = seatOf(room, e.by)
      if (seat !== null && room.phase === (e.type === 'ready' ? 'deal' : 'dawn')) room.round!.done[seat] = true
      return
    }
    case 'choose': {
      const seat = seatOf(room, e.by)
      if (seat === null || room.phase !== 'night') return
      const round = room.round!
      if (round.done[seat]) return
      if (!answers(round.questions[seat]!, e.pick, seat, round.seats.length)) {
        return 'That doesn’t answer the question. Hold to read it again.'
      }
      round.picks[seat] = e.pick
      round.done[seat] = true
      return
    }
    case 'vote': {
      const seat = seatOf(room, e.by)
      if (seat === null || room.phase !== 'vote') return
      const round = room.round!
      if (round.done[seat] || e.seat === seat || !round.seats[e.seat]) return
      round.votes[seat] = e.seat
      round.done[seat] = true
      return
    }
    case 'tick':
      return
  }
}

function enter(room: Room, phase: Phase, now: number): void {
  room.phase = phase
  room.phaseNo++
  room.startedAt = now
  room.endsAt = phase === 'lobby' || phase === 'result' ? null
    : now + (phase === 'talk' ? room.talkMinutes * 60 * S : LIMITS[phase].max)
  if (room.round) room.round.done = room.round.seats.map(() => false)
}

function startRound(room: Room, { now, rng, mixes }: Outside): string | void {
  const here = room.players.filter(isConnected)
  const n = here.length
  if (n < MIN_PLAYERS) return `It takes ${MIN_PLAYERS} people. The station counts ${n}.`
  const options = mixes[n] ?? []
  const last = room.lastMix?.players === n ? room.lastMix.index : -1
  const choices = options.map((_, i) => i).filter((i) => i !== last || options.length === 1)
  const index = choices[Math.floor(rng() * choices.length)]
  if (index === undefined) return `The station has no cards for ${n} people.`
  room.lastMix = { players: n, index }

  const mix = [...options[index]!.cards]
  const dealt = deal(mix, n, rng)
  room.round = {
    seats: here.map(({ id, name, badge }) => ({ id, name, badge })),
    mix, dealt,
    questions: here.map((_, i) => questionFor(choiceNeeded(dealt, i), rng)),
    picks: here.map(() => null),
    night: null,
    votes: here.map(() => null),
    verdict: null,
    done: [],
  }
  enter(room, 'deal', now)
}

/** The phase is over: work out what it decided and open the next one. */
function advance(room: Room, { now, rng }: Outside): void {
  const round = room.round!
  switch (room.phase) {
    case 'deal': return enter(room, 'night', now)
    case 'night': {
      round.night = resolveNight(round.dealt, round.seats.map((_, i) => {
        const pick = round.picks[i]
        return pick ? toChoice(choiceNeeded(round.dealt, i), pick) : randomChoice(round.dealt, i, rng)
      }))
      return enter(room, 'dawn', now)
    }
    case 'dawn': return enter(room, 'talk', now)
    case 'talk': return enter(room, 'vote', now)
    case 'vote':
      round.verdict = judge(round.night!.final, round.votes)
      return enter(room, 'result', now)
  }
}
