// What each screen may know. Every message is built here, one field at a time.
// Nothing copies the state and takes things away: a new secret stays secret until someone adds it here.
import type { Claim } from '../game/claims'
import type { NightEvent, Verdict } from '../game/engine'
import type { Joke, Pick, Question } from '../game/questions'
import { ROLES, type Counted, type Role } from '../game/roles'
import { isConnected, seatOf, type Phase, type Room, type TalkMinutes } from '../game/round'

export interface PublicPlayer {
  id: string
  name: string
  badge: number
  connected: boolean
  /** Place in this round, or null for someone waiting for the next one. */
  seat: number | null
  /** Which machine this is. Left out for a person. */
  bot?: string
}

/** What happened to the card a player was dealt: a swap for another Monster is still a swap. */
export type Moved = 'stayed' | 'swapped' | 'came-back'

export interface RoundResult {
  seats: { id: string; name: string; badge: number; dealt: Role; final: Role; moved: Moved; vote: number | null; out: boolean; won: boolean
    /** Went out only because this seat, a `dragger`, had voted for them. Compare with null: seat 0 is a real answer. */
    takenBy: number | null
    /** Which machine this is, also when it has been removed since. Left out for a person. */
    bot?: string }[]
  vats: { dealt: Role[]; final: Role[]; moved: Moved[] }
  events: NightEvent[]
  winner: Verdict['winner']
  why: Verdict['why']
  /** What the Copycat counts as. Null when it was dealt to a vat. Missing, like `joke`, in a round without it. */
  copied?: Counted | null
  /** What the table said to question 1: how many named the player most of them named. Null when they can't agree. */
  joke?: { about: Joke; most: { seat: number; votes: number } | null }
}

export interface PublicView {
  code: string
  phase: Phase
  phaseNo: number
  startedAt: number
  endsAt: number | null
  /** When somebody stopped the clock, or null while it runs. */
  pausedAt: number | null
  talkMinutes: TalkMinutes
  players: PublicPlayer[]
  captain: string | null
  /** The cards in this round, as counts. Never who holds them. */
  mix: { role: Role; count: number }[] | null
  /** Only once the round is over. */
  result: RoundResult | null
  /** What was said for all to hear, oldest first. Empty at a table without a machine. */
  claims: Claim[]
}

/** What one player found out in the night. Names what they may know; anything else is left out. */
export type Fact =
  | { type: 'monsters-meet'; others: number[] }
  | { type: 'monster-looks'; vat: number; saw: Role }
  | { type: 'superfan-sees'; monsters: number[] }
  | { type: 'pair-meets'; others: number[] }
  | { type: 'psychic-player'; target: number; saw: Role }
  | { type: 'psychic-vats'; vats: [number, number]; saw: [Role, Role] }
  | { type: 'thief-steals'; target: number; got: Role }
  | { type: 'tech-swaps'; targets: [number, number] }
  | { type: 'chief-swaps'; vat: number }
  | { type: 'guard-checks'; saw: Role }

export interface You {
  id: string
  /** Null while waiting for the next round. */
  seat: number | null
  dealt: Role | null
  question: Question | null
  /** Your own locked answer. */
  pick: Pick | null
  /** From the talk on. Empty for a card that slept. */
  learned: Fact[] | null
  /** Your own vote, once locked. */
  vote: number | null
  /** You finished this phase. Nobody else is told. */
  done: boolean
  /** Only on the phone of whoever was dealt the Copycat, from question 2 on. Whoever holds that card later isn't told. */
  copied?: { seat: number; card: Counted; byStation: boolean }
}

export interface PhoneView extends PublicView { you: You }

export function publicView(room: Room): PublicView {
  return {
    code: room.code,
    phase: room.phase,
    phaseNo: room.phaseNo,
    startedAt: room.startedAt,
    endsAt: room.endsAt,
    pausedAt: room.pausedAt ?? null,
    talkMinutes: room.talkMinutes,
    players: room.players.map((p) => ({
      id: p.id, name: p.name, badge: p.badge, connected: isConnected(p), seat: seatOf(room, p.id), ...(p.bot ? { bot: p.bot } : {}),
    })),
    captain: room.captain,
    mix: room.round && ROLES.flatMap((role) => {
      const count = room.round!.mix.filter((r) => r === role).length
      return count ? [{ role, count }] : []
    }),
    result: resultOf(room),
    claims: room.round?.claims ?? [],
  }
}

function resultOf(room: Room): RoundResult | null {
  const round = room.round
  if (room.phase !== 'result' || !round?.night || !round.verdict) return null
  const { night, verdict } = round
  const moved = whatMoved(night.events, round.seats.length, night.dealt.vats.length)
  return {
    seats: round.seats.map((s, i) => ({
      id: s.id, name: s.name, badge: s.badge,
      dealt: night.dealt.seats[i]!, final: night.final.seats[i]!, moved: moved.seats[i]!,
      vote: round.votes[i]!, out: verdict.out.includes(i), won: verdict.winners.includes(i),
      takenBy: verdict.taken?.find((t) => t.seat === i)?.by ?? null,
      ...(s.bot ? { bot: s.bot } : {}),
    })),
    vats: { dealt: night.dealt.vats, final: night.final.vats, moved: moved.vats },
    events: night.events,
    winner: verdict.winner,
    why: verdict.why,
    ...(round.first ? { copied: round.first.copied?.card ?? null, joke: { about: round.first.joke, most: mostNamed(round.first.answers ?? [], round.dealt.seats.indexOf('copycat')) } } : {}),
  }
}

/** The one player most people named, if two or more did. Never who said what, and the Copycat's own pick isn't counted. */
function mostNamed(answers: readonly (Pick | null)[], copycat: number): { seat: number; votes: number } | null {
  const votes = answers.map(() => 0)
  answers.forEach((pick, i) => { if (i !== copycat && pick?.kind === 'seats') votes[pick.seats[0]!]!++ })
  const most = Math.max(...votes)
  return most > 1 && votes.filter((v) => v === most).length === 1 ? { seat: votes.indexOf(most), votes: most } : null
}

/** Follow the cards themselves, not their names. */
export function whatMoved(events: readonly NightEvent[], players: number, vatCount: number): { seats: Moved[]; vats: Moved[] } {
  const cards = Array.from({ length: players + vatCount }, (_, i) => i)
  const touched = new Set<number>()
  const swap = (a: number, b: number) => {
    ;[cards[a], cards[b]] = [cards[b]!, cards[a]!]
    touched.add(a).add(b)
  }
  for (const e of events) {
    if (e.type === 'thief-steals') swap(e.seat, e.target)
    if (e.type === 'tech-swaps') swap(...e.targets)
    if (e.type === 'chief-swaps') swap(e.seat, players + e.vat)
  }
  const moved = cards.map((card, i): Moved => (card !== i ? 'swapped' : touched.has(i) ? 'came-back' : 'stayed'))
  return { seats: moved.slice(0, players), vats: moved.slice(players) }
}

const AFTER_NIGHT: readonly Phase[] = ['talk', 'vote', 'result']

export function phoneView(room: Room, id: string): PhoneView {
  const seat = seatOf(room, id)
  const round = room.round
  const you: You = { id, seat, dealt: null, question: null, pick: null, learned: null, vote: null, done: false }
  if (round && seat !== null) {
    you.dealt = round.dealt.seats[seat]!
    you.done = round.done[seat] ?? false
    if (room.phase !== 'deal') {
      // In `copy` this is question 1. What came of it reaches this phone only once that is over.
      you.question = { text: round.questions[seat]!.text, takes: round.questions[seat]!.takes }
      you.pick = round.picks[seat]!
    }
    const copied = you.dealt === 'copycat' && round.first?.copied
    if (copied) you.copied = { seat: copied.seat, card: copied.card, byStation: copied.byStation }
    if (AFTER_NIGHT.includes(room.phase)) you.learned = learned(round.night?.events ?? [], seat)
    if (room.phase === 'vote' || room.phase === 'result') you.vote = round.votes[seat]!
  }
  return { ...publicView(room), you }
}

/** The plan's event table, in code. An event not listed here is dropped, like `copycat-looks`: what was copied has a field of its own. */
export function learned(events: readonly NightEvent[], seat: number): Fact[] {
  return events.flatMap((e): Fact[] => {
    if (e.type === 'monsters-meet' || e.type === 'pair-meets') {
      return e.seats.includes(seat) ? [{ type: e.type, others: e.seats.filter((s) => s !== seat) }] : []
    }
    if (e.seat !== seat) return []
    switch (e.type) {
      case 'monster-looks': return [{ type: e.type, vat: e.vat, saw: e.saw }]
      case 'superfan-sees': return [{ type: e.type, monsters: e.monsters }]
      case 'psychic-player': return [{ type: e.type, target: e.target, saw: e.saw }]
      case 'psychic-vats': return [{ type: e.type, vats: e.vats, saw: e.saw }]
      case 'thief-steals': return [{ type: e.type, target: e.target, got: e.got }]
      case 'tech-swaps': return [{ type: e.type, targets: e.targets }] // never the cards
      case 'chief-swaps': return [{ type: e.type, vat: e.vat }] // never the card
      case 'guard-checks': return [{ type: e.type, saw: e.saw }]
      default: return []
    }
  })
}
