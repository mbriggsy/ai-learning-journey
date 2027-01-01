// The round: one room's whole state, and the one function that changes it.
// Pure: the time, the dice and every id come in from outside. See docs/plans/001, and 003 for the phases.
import {
  acting, choiceNeeded, copiedCard, counted, deal, judge, randomChoice, resolveNight, shuffle,
  type Deal, type Night, type Rng, type Verdict,
} from './engine'
import { MACHINES } from '../bots/crew'
import { canPlay } from '../bots/deck'
import { jokeKind } from '../bots/jokes'
import { claimProblem, MOST_CLAIMS, type Claim, type Said, type Talk } from './claims'
import { answers, firstQuestion, questionFor, randomJoke, toChoice, type Joke, type Pick, type Question } from './questions'
import { MAX_PLAYERS, MIN_PLAYERS, type Counted, type Role } from './roles'
import { lineText, makeRoom } from './said'
import type { Mix } from './mixes'

const PHASES = ['lobby', 'deal', 'copy', 'night', 'talk', 'vote', 'result'] as const
/** `copy` is question 1 of a night with two, and only in a round with the Copycat on its card list. */
export type Phase = (typeof PHASES)[number]
export const TALK_MINUTES = [3, 5, 7] as const
export type TalkMinutes = (typeof TALK_MINUTES)[number]

const S = 1000
/** Shortest and longest each phase can last. Talk is set by the captain. */
export const LIMITS = {
  deal: { min: 6 * S, max: 40 * S },
  /** Always the whole of it, whoever has answered: see phaseDeadline. */
  copy: { min: 20 * S, max: 20 * S },
  night: { min: 12 * S, max: 45 * S },
  vote: { min: 5 * S, max: 60 * S },
} as const
/**
 * The shortest night after question 1. Everybody else knew their question since the deal. The Copycat only now learns
 * what it can do, so with a shorter night the morning would often come on its tap.
 */
export const NIGHT_AFTER_COPY = 20 * S
/** How long we hold the game, and the captain's job, for a phone that went to sleep. */
export const EXCUSE_AFTER = 20 * S
/** Gone longer than this, a player is left out of the next deal, and gives up a full station's place or a wanted name. */
export const GONE_AFTER = 5 * 60 * S
/** Time everyone gets back when the laptop itself was away and the clock ran out behind their backs. */
const TALK_AGAIN = 60 * S

export interface Player {
  id: string
  token: string
  name: string
  /** 1 to 10. Shown beside the name, so nobody is told apart by color alone. */
  badge: number
  /** When the last socket went away, or null while connected. */
  droppedAt: number | null
  /** Which of the station's machines this is. Left out for a person. */
  bot?: string
}

/** Players in a round are fixed when it starts, and copied, so removing someone can't break the result. */
export interface Seat { id: string; name: string; badge: number; bot?: string }

/** What came of question 1, in a round with the Copycat on its card list. */
export interface First {
  joke: Joke
  /** Everybody's answers as they came, the Copycat's pick too. Missing until question 1 is over. */
  answers?: (Pick | null)[]
  /** What the Copycat copied: the card itself, which that player may not hold any more. Null when the Copycat was dealt to a vat. Missing until question 1 is over. */
  copied?: { seat: number; card: Counted; byStation: boolean } | null
}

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
  /** When the phase before this one began. Whoever was still here then gets this phase's whole clock. */
  lastPhaseAt: number
  /** What was said for all to hear. Public, and only at a table with a machine. */
  claims: Claim[]
  /** Only in a round with the Copycat on its card list. */
  first?: First
}

export interface Room {
  code: string
  phase: Phase
  /** Goes up at every phase change. A tap meant for an older phase is ignored. */
  phaseNo: number
  startedAt: number
  endsAt: number | null
  /** When somebody stopped the clock, or null while it runs. Missing in rooms saved before there was a pause. */
  pausedAt?: number | null
  talkMinutes: TalkMinutes
  players: Player[]
  captain: string | null
  round: Round | null
  /** Who gets a card next time even if their phone is asleep by then: whoever played, and whoever was here waiting. */
  lastPlayed: string[]
  /** The phase whose clock was started again after the laptop was away. Once each, or an empty room would never end. */
  restarted: number
  lastMix: { players: number; index: number } | null
  /** How many jokes each machine has told from each of its lists, over all rounds, so none comes back too soon. */
  told: Record<string, number>
}

export type Event =
  | { type: 'join'; id: string; token: string; name: string }
  | { type: 'connect'; id: string }
  | { type: 'disconnect'; id: string }
  | { type: 'talk-length'; by: string; minutes: TalkMinutes }
  | { type: 'remove'; by: string; phaseNo: number; id: string }
  /** Machines take chairs until there are `to` players in all, so a second tap of the same button adds nobody. */
  | { type: 'fill'; by: string; phaseNo: number; to: number; seats: { id: string; token: string }[] }
  | { type: 'start' | 'next' | 'back-to-lobby' | 'call-vote' | 'ready'; by: string; phaseNo: number }
  | { type: 'pause' | 'resume'; by?: string; phaseNo: number } // without `by` it was the main board
  | { type: 'choose'; by: string; phaseNo: number; pick: Pick }
  | { type: 'vote'; by: string; phaseNo: number; seat: number }
  /** Only at a table with a machine: machines can't hear the room. */
  | SayEvent
  /** The clock. The machines that are due come with it, so one late move can't end a phase before the others are in. */
  | { type: 'tick'; moves?: Move[] }
  /** The laptop slept, or the server was down, so nobody could play while the clock ran. */
  | { type: 'was-away' }

/** `joke` and `plain` come from a machine only. A plain line is its way out when the one it thought of was refused. */
export interface SayEvent { type: 'say'; by: string; phaseNo: number; says: Said[]; joke?: string | null; plain?: boolean }
export type MoveEvent = { type: 'ready'; by: string; phaseNo: number } | Extract<Event, { type: 'choose' | 'vote' | 'say' }>
/** What a machine does. `fallback` is played when `event` changed nothing. */
export interface Move { event: MoveEvent; fallback: MoveEvent }

export interface Outside {
  now: number
  rng: Rng
  mixes: Readonly<Record<number, readonly Mix[]>>
  /** Which of them are dealt at a table with a machine. */
  canPlay?: (cards: readonly Role[]) => boolean
}

/** Only the mixes with this card, for tests and for an evening with the cat. A size that has none keeps its usual ones. */
export const mixesWith = (card: string, mixes: Outside['mixes'], plays: (cards: readonly Role[]) => boolean = () => true): Outside['mixes'] =>
  Object.fromEntries(Object.entries(mixes).map(([n, list]) => {
    const some = list.filter((m) => m.cards.some((c) => c === card) && plays(m.cards))
    return [n, some.length ? some : list]
  }))
/** `problem` is a sentence for the one phone that asked. Late taps have none: they are just ignored. */
export interface Result { room: Room; problem?: string }

export function newRoom(code: string, now: number): Room {
  return {
    code, phase: 'lobby', phaseNo: 1, startedAt: now, endsAt: null, pausedAt: null, talkMinutes: 5,
    players: [], captain: null, round: null, lastPlayed: [], restarted: 0, lastMix: null, told: {},
  }
}

/**
 * A room as it was saved, maybe by an older version. That one may lack a field, or stand in a phase that is gone, like the
 * old `dawn`: then it starts again in its lobby. A phase nobody knows would hang the server as soon as its clock ran.
 */
export function readSaved(saved: Room, now: number): Room {
  const room = { ...newRoom(saved.code, now), ...saved }
  if (room.round) room.round = { ...room.round, claims: room.round.claims ?? [] }
  if (PHASES.includes(room.phase)) return room
  return { ...room, phase: 'lobby', phaseNo: room.phaseNo + 1, startedAt: now, endsAt: null, pausedAt: null, round: null }
}

export const isPaused = (room: Room): boolean => room.pausedAt != null
export const isConnected = (p: Player): boolean => p.droppedAt === null
/** With a machine at the table, not everyone is a person. */
const folk = (room: Room): string => (room.players.some((p) => p.bot) ? 'players' : 'people')
const goneFor = (p: Player, now: number): number => (p.droppedAt === null ? 0 : now - p.droppedAt)
export const seatOf = (room: Room, id: string): number | null => {
  const i = room.round?.seats.findIndex((s) => s.id === id) ?? -1
  return i < 0 ? null : i
}

/** The talk so far, for whoever has to make sense of it. */
export const talkOf = (round: Round): Talk => ({ claims: round.claims, names: round.seats.map((s) => s.name), cards: round.mix })
/** How far into the phase we are, by the clock that stands still in a pause. */
export const since = (room: Room, now: number): number => (room.pausedAt ?? now) - room.startedAt

/**
 * The captain is the first connected player in join order, and during a round someone who is in it. A captain whose
 * phone drops keeps the job for a while, so it doesn't jump to whoever is awake each time a screen goes dark. Never a
 * machine: a round waits for a person to start it.
 */
function chooseCaptain(room: Room, now: number): string | null {
  const people = room.players.filter((p) => !p.bot)
  const seated = room.round ? people.filter((p) => seatOf(room, p.id) !== null) : people
  const choose = (from: Player[]): string | null => {
    const first = from.findIndex(isConnected)
    const holder = from.findIndex((p) => p.id === room.captain)
    if (holder >= 0 && (first < 0 || holder < first) && goneFor(from[holder]!, now) < EXCUSE_AFTER) return room.captain
    return from[first]?.id ?? null
  }
  // Between rounds, with nobody from the last one here, anyone may take over.
  return choose(seated) ?? (room.phase === 'result' ? choose(people) : null)
}

/** Their phone now says "You are in next round". Keep that true if it locks while they wait: they have nothing to tap. */
function promiseNextRound(room: Room, id: string): void {
  if (room.round && seatOf(room, id) === null && !room.lastPlayed.includes(id)) room.lastPlayed.push(id)
}

/** Trim, squeeze spaces, drop invisible characters and letters that show as a blank. */
export const cleanName = (raw: string): string =>
  raw.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}\u115f\u1160\u2800\u3164\uffa0]/gu, '').replace(/\s+/g, ' ').trim()

/** Names that look the same are the same: capitals and invisible marks don't count. */
const sameName = (a: string, b: string): boolean => {
  const key = (s: string) => s.replace(/\p{Default_Ignorable_Code_Point}/gu, '').toLocaleLowerCase('en')
  return key(a) === key(b)
}

function nameProblem(name: string): string | null {
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(name)) return 'A name is required. Any name.'
  if ([...name].length > 12) return 'Too long. 12 letters at most.'
  return null
}

/** The next moment the room must wake up by itself, or null when it is waiting for a person. */
export function nextDeadline(room: Room): number | null {
  const captain = room.players.find((p) => p.id === room.captain)
  const handOver = captain?.droppedAt != null ? captain.droppedAt + EXCUSE_AFTER : Infinity
  const due = Math.min(phaseDeadline(room), handOver)
  return due === Infinity ? null : due
}

function phaseDeadline(room: Room): number {
  if (room.endsAt === null || isPaused(room)) return Infinity
  const { round, phase } = room
  // Question 1 never ends early, not even after a pause: that would tell the table that everybody has answered.
  if (!round || phase === 'copy' || phase === 'talk' || phase === 'lobby' || phase === 'result') return room.endsAt
  // Nobody has done anything yet: the phones may all be asleep, or the server just restarted. Wait it out.
  // Machines never sleep, so they don't count here.
  if (!round.seats.some((s, i) => !s.bot && round.done[i])) return room.endsAt
  let all = room.startedAt + (phase === 'night' && round.first ? NIGHT_AFTER_COPY : LIMITS[phase].min)
  round.seats.forEach((seat, i) => {
    if (round.done[i]) return
    const player = room.players.find((p) => p.id === seat.id)
    if (!player) return
    if (player.droppedAt === null) { all = Infinity; return }
    // A pick or a vote is worth waiting for: the clock on the TV is the truth for anyone who was here the phase before.
    const choosing = phase === 'night' || phase === 'vote'
    if (choosing && player.droppedAt >= round.lastPhaseAt) { all = Infinity; return }
    all = Math.max(all, Math.max(player.droppedAt, room.startedAt) + EXCUSE_AFTER)
  })
  return Math.min(room.endsAt, all)
}

export function step(before: Room, event: Event, out: Outside): Result {
  const room = structuredClone(before)
  const problem = apply(room, event, out)
  if (problem) return { room: before, problem }
  // Move on as far as the clock says. Each new phase starts now, so this ends.
  while (out.now >= phaseDeadline(room)) advance(room, out)
  room.captain = chooseCaptain(room, out.now)
  return { room }
}

function apply(room: Room, e: Event, out: Outside): string | void {
  if ('phaseNo' in e && e.phaseNo !== room.phaseNo) return
  if ('by' in e && !room.players.some((p) => p.id === e.by)) return
  const captain = 'by' in e && room.captain === e.by
  const between = room.phase === 'lobby' || room.phase === 'result'

  switch (e.type) {
    case 'join': {
      if (room.players.some((p) => p.id === e.id || p.token === e.token)) return
      const name = cleanName(e.name)
      const problem = nameProblem(name)
      if (problem) return problem
      // Between rounds no card is at stake, so someone long gone makes way for a person who is here.
      const longGone = room.players.filter((p) => between && goneFor(p, out.now) > GONE_AFTER)
      const leave = (gone: Player) => { room.players = room.players.filter((p) => p !== gone) }
      const same = room.players.find((p) => sameName(p.name, name))
      if (same && !longGone.includes(same)) return 'Someone here already has that name.'
      if (same) leave(same)
      if (room.players.length >= MAX_PLAYERS) {
        const machine = room.players.findLast((p) => p.bot)
        if (machine && !between) return 'Every chair is taken until this round ends. Try again then.'
        const makesWay = machine ?? longGone.sort((a, b) => a.droppedAt! - b.droppedAt!)[0]
        if (!makesWay) return 'The station is full. Ten people is the limit.'
        leave(makesWay)
      }
      room.players.push({ id: e.id, token: e.token, name, badge: freeBadge(room), droppedAt: null })
      promiseNextRound(room, e.id)
      return
    }
    case 'connect': {
      const p = room.players.find((x) => x.id === e.id)
      if (!p) return
      p.droppedAt = null
      promiseNextRound(room, p.id)
      return
    }
    case 'disconnect': {
      const p = room.players.find((x) => x.id === e.id)
      if (p && p.droppedAt === null && !p.bot) p.droppedAt = out.now
      return
    }
    case 'talk-length':
      if (captain && between) room.talkMinutes = e.minutes
      return
    case 'remove':
      if (captain && between && e.id !== e.by) room.players = room.players.filter((p) => p.id !== e.id)
      return
    case 'fill': {
      if (!captain || !between) return
      const free = shuffle(MACHINES.filter((m) => !room.players.some((p) => p.bot === m.key || sameName(p.name, m.name))), out.rng)
      for (const { id, token } of e.seats) {
        if (room.players.length >= Math.min(e.to, MAX_PLAYERS)) return
        const machine = free.pop()
        if (!machine) return
        room.players.push({ id, token, name: machine.name, badge: freeBadge(room), droppedAt: null, bot: machine.key })
      }
      return
    }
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
      if (!captain || room.phase !== 'talk') return
      if (isPaused(room)) startClock(room, out.now) // so the pause doesn't count against sleeping phones
      enter(room, 'vote', out.now)
      return
    // Anyone's to stop and to start, the main board's too, so a pause never waits for one phone to wake up.
    case 'pause':
      // Too late once the time is up: the phase is over, even if nobody has said so yet.
      if (room.endsAt !== null && !isPaused(room) && out.now < phaseDeadline(room)) room.pausedAt = out.now
      return
    case 'resume':
      if (isPaused(room)) startClock(room, out.now)
      return
    case 'ready': {
      const seat = seatOf(room, e.by)
      if (seat !== null && room.phase === 'deal') room.round!.done[seat] = true
      return
    }
    case 'choose': {
      const seat = seatOf(room, e.by)
      if (seat === null || (room.phase !== 'copy' && room.phase !== 'night')) return
      const round = room.round!
      if (round.done[seat]) return
      if (!answers(round.questions[seat]!, e.pick, seat, round.seats.length)) {
        return 'That doesn’t answer the question. Tap the bar to read it again.'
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
    case 'say': {
      const seat = seatOf(room, e.by)
      if (seat === null || room.phase !== 'talk' || !room.round!.seats.some((s) => s.bot)) return
      return room.round!.seats[seat]!.bot ? sayMachine(room, seat, e, out.now) : say(room, seat, e.says, out.now)
    }
    case 'was-away':
      if (isPaused(room)) return
      if (room.endsAt !== null && room.endsAt - out.now < EXCUSE_AFTER && room.restarted !== room.phaseNo) {
        room.restarted = room.phaseNo
        room.endsAt = out.now + (room.phase === 'talk' ? TALK_AGAIN : phaseLength(room))
      }
      return
    case 'tick':
      for (const { event, fallback } of e.moves ?? []) if (!made(room, event, out)) made(room, fallback, out)
      return
  }
}

function freeBadge(room: Room): number {
  let badge = 1
  while (room.players.some((p) => p.badge === badge)) badge++
  return badge
}

/** Make one machine's move. True when it counts: the machine has finished, or its line is in the record. */
function made(room: Room, event: MoveEvent, out: Outside): boolean {
  const count = () => room.round!.done.filter(Boolean).length + room.round!.claims.length
  const before = count()
  try { apply(room, event, out) } catch (err) { console.error('a machine’s move failed:', err) }
  return count() > before
}

/** Write down what a machine says. A plain line always gets through, or the same machine would be next for ever. */
function sayMachine(room: Room, seat: number, { says, joke = null, plain }: SayEvent, now: number): string | void {
  const round = room.round!
  const claim: Claim = { by: seat, at: since(room, now), says, joke }
  if (!plain) {
    const talk = talkOf(round), { text } = lineText({ ...talk, claims: [...talk.claims, claim] }, talk.claims.length)
    if (!text || text.includes('undefined')) return 'That is no sentence.'
  }
  const kind = !plain && joke ? jokeKind(says, !round.claims.some((c) => c.by === seat)) : null
  if (kind) { const list = `${round.seats[seat]!.bot} ${kind}`; room.told[list] = (room.told[list] ?? 0) + 1 }
  round.claims = [...round.claims, claim]
}

/** Write down what a person says. */
function say(room: Room, seat: number, says: Said[], now: number): string | void {
  const round = room.round!
  const problem = claimProblem(talkOf(round), seat, says)
  if (problem) return problem
  const at = since(room, now)
  const claims = makeRoom(talkOf(round), seat, says, at)
  if (claims.filter((c) => c.by === seat).length >= MOST_CLAIMS) return 'The station has written down ten things from you. That will do.'
  round.claims = [...claims, { by: seat, at, says, joke: null }]
}

/** The pause never happened, as far as any clock can tell: every time it is measured from moves on by its length. */
function startClock(room: Room, now: number): void {
  const length = now - room.pausedAt!
  room.pausedAt = null
  room.startedAt += length
  // Phones lock in any real pause, so nobody comes back to less than it takes to wake one. The same for everyone,
  // whoever has answered, so it tells nobody anything.
  if (room.endsAt !== null) room.endsAt = Math.max(room.endsAt + length, now + EXCUSE_AFTER)
  if (room.round) room.round.lastPhaseAt += length
  // A phone that dropped before the pause has used what it used. One that dropped during it starts from now.
  for (const p of room.players) if (p.droppedAt !== null) p.droppedAt = Math.min(now, p.droppedAt + length)
}

const phaseLength = (room: Room): number =>
  room.phase === 'talk' ? room.talkMinutes * 60 * S : room.phase === 'lobby' || room.phase === 'result' ? 0 : LIMITS[room.phase].max

function enter(room: Room, phase: Phase, now: number): void {
  if (room.round) {
    room.round.done = room.round.seats.map(() => false)
    room.round.lastPhaseAt = room.startedAt
  }
  room.phase = phase
  room.phaseNo++
  room.startedAt = now
  room.pausedAt = null
  room.endsAt = phase === 'lobby' || phase === 'result' ? null : now + phaseLength(room)
}

function startRound(room: Room, { now, rng, mixes, canPlay: plays = canPlay }: Outside): string | void {
  const awake = room.players.filter(isConnected).length
  if (awake < MIN_PLAYERS) return `It takes ${MIN_PLAYERS} ${folk(room)}. The station counts ${awake}.`
  // Phones doze off while people laugh at the result. Whoever just played gets a card, asleep or not.
  // So does whoever waited for this round. The talk was long and not theirs, so their time counts from its result.
  const asleepFor = (p: Player) => (room.round && seatOf(room, p.id) === null ? Math.min(goneFor(p, now), now - room.startedAt) : goneFor(p, now))
  const here = room.players.filter((p) => isConnected(p) || (room.lastPlayed.includes(p.id) && asleepFor(p) <= GONE_AFTER))
  const n = here.length
  room.lastPlayed = here.map((p) => p.id)
  const options = mixes[n] ?? []
  const last = room.lastMix?.players === n ? room.lastMix.index : -1
  // First what this table can play, then never the same twice running, unless it is all there is. A mix with the Copycat
  // counts twice, or at most sizes two evenings in five would go by without anybody holding it.
  const usable = options.map((_, i) => i).filter((i) => !here.some((p) => p.bot) || plays(options[i]!.cards))
  const choices = usable.flatMap((i) => (options[i]!.cards.includes('copycat') ? [i, i] : [i])).filter((i) => i !== last || usable.length === 1)
  const index = choices[Math.floor(rng() * choices.length)]
  if (index === undefined) return `The station has no cards for ${n} ${folk(room)}.`
  room.lastMix = { players: n, index }

  const mix = [...options[index]!.cards]
  const dealt = deal(mix, n, rng)
  // On the list is enough, also when it lies in a vat: the table can't know that.
  const joke = mix.includes('copycat') ? randomJoke(rng) : null
  room.round = {
    seats: here.map(({ id, name, badge, bot }) => ({ id, name, badge, ...(bot ? { bot } : {}) })),
    mix, dealt,
    questions: here.map((_, i) => (joke ? firstQuestion(dealt.seats[i] === 'copycat', joke) : questionFor(dealt, i, { names: here.map((p) => p.name), cat: false }, rng))),
    picks: here.map(() => null),
    night: null,
    votes: here.map(() => null),
    verdict: null,
    done: [],
    lastPhaseAt: now,
    claims: [],
    ...(joke ? { first: { joke } } : {}),
  }
  enter(room, 'deal', now)
}

/** The phase is over: work out what it decided and open the next one. */
function advance(room: Room, { now, rng }: Outside): void {
  const round = room.round!
  switch (room.phase) {
    case 'deal': return enter(room, round.first ? 'copy' : 'night', now)
    case 'copy': {
      const first = round.first!
      const cat = round.dealt.seats.indexOf('copycat')
      const pick = cat < 0 ? null : round.picks[cat]
      const others = round.seats.map((_, i) => i).filter((i) => i !== cat)
      const copied = cat < 0 ? null : pick?.kind === 'seats' ? pick.seats[0]! : others[Math.floor(rng() * others.length)]!
      first.answers = round.picks
      first.copied = copied === null ? null : { seat: copied, card: copiedCard(round.dealt, copied), byStation: !pick }
      // An old answer must never count for the next question, and the next question goes by what was copied.
      const roles = acting(round.dealt, copied)
      round.picks = round.seats.map(() => null)
      round.questions = round.seats.map((_, i) => questionFor(roles, i, { names: round.seats.map((s) => s.name), cat: true }, rng))
      return enter(room, 'night', now)
    }
    case 'night': {
      const copied = round.first?.copied?.seat
      const roles = acting(round.dealt, copied)
      round.night = resolveNight(round.dealt, round.seats.map((_, i) => {
        const pick = round.picks[i]
        return pick ? toChoice(choiceNeeded(roles, i), pick) : randomChoice(roles, i, rng)
      }), copied)
      return enter(room, 'talk', now)
    }
    case 'talk': return enter(room, 'vote', now)
    case 'vote':
      round.verdict = judge(counted(round.night!.final, round.first?.copied?.card), round.votes)
      return enter(room, 'result', now)
  }
}
