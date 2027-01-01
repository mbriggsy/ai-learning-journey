// What a machine does when its turn comes. It is given what a phone in its seat would show, and dice. Nothing else.
import { claimProblem, reasons, replyTo, talkIn, type Said } from '../game/claims'
import { shuffle, type Rng } from '../game/engine'
import type { Pick } from '../game/questions'
import { SIDE, VATS, type Role } from '../game/roles'
import type { Fact, PhoneView } from '../server/views'
import { JOKE } from './crew'
import type { Turn } from './turns'

export interface Words { says: Said[]; joke: string | null }

const others = (view: PhoneView): number[] => view.players.flatMap((p) => (p.seat !== null && p.seat !== view.you.seat ? [p.seat] : []))
const one = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!

/** The answer to tonight's question: any legal one. A Psychic looks in two vats one time in three. */
export function choose(view: PhoneView, rng: Rng): Pick {
  const { takes } = view.you.question!
  const seats = takes.filter((t) => t.endsWith('player') || t.endsWith('players')), vats = takes.filter((t) => t.includes('vat'))
  const shape = one(seats.length && vats.length ? (rng() < 2 / 3 ? seats : vats) : takes, rng)
  const many = shape.startsWith('two') ? 2 : 1
  return shape.includes('player')
    ? { kind: 'seats', seats: shuffle(others(view), rng).slice(0, many) }
    : { kind: 'vats', vats: shuffle(Array.from({ length: VATS }, (_, i) => i), rng).slice(0, many) }
}

export const vote = (view: PhoneView, rng: Rng): number => one(others(view), rng)

export function speak(view: PhoneView, turn: Turn, rng: Rng): Words {
  const talk = talkIn(view), me = turn.seat
  const bot = view.players.find((p) => p.seat === me)?.bot
  const joke = turn.joke && bot ? JOKE[bot] ?? null : null
  switch (turn.does) {
    case 'open': return { says: story(view, rng), joke }
    case 'reply': return { says: [replyTo(talk, turn.to)!], joke }
    case 'ask': return { says: [{ is: 'ask', seat: turn.to, about: turn.about }], joke }
    case 'judge': {
      const seat = one(others(view), rng)
      return { says: [{ is: 'suspect', seat, why: reasons(talk, seat)[0] ?? null }], joke }
    }
  }
}

/** Crew say what they were dealt and did. The others say what a crew card could have done. */
function story(view: PhoneView, rng: Rng): Said[] {
  const talk = talkIn(view), me = view.you.seat!, dealt = view.you.dealt!
  if (SIDE[dealt] === 'crew') return [{ is: 'dealt', role: dealt }, ...(view.you.learned ?? []).map((fact): Said => ({ is: 'night', fact }))]
  for (let tries = 0; tries < 200; tries++) {
    const role = one(talk.cards.filter((c) => SIDE[c] === 'crew'), rng)
    const fact = anyNight(role, others(view), talk.cards, rng)
    const says: Said[] = [{ is: 'dealt', role }, ...(fact ? [{ is: 'night', fact } as const] : [])]
    if (!claimProblem(talk, me, says)) return says
  }
  return []
}

function anyNight(role: Role, seats: readonly number[], cards: readonly Role[], rng: Rng): Fact | null {
  const [a, b] = shuffle(seats, rng) as [number, number]
  const card = () => one(cards, rng), vat = () => Math.floor(rng() * VATS)
  switch (role) {
    case 'pair': return { type: 'pair-meets', others: [] }
    case 'psychic': return { type: 'psychic-player', target: a, saw: card() }
    case 'thief': return { type: 'thief-steals', target: a, got: card() }
    case 'tech': return { type: 'tech-swaps', targets: [a, b] }
    case 'chief': return { type: 'chief-swaps', vat: vat() }
    case 'guard': return { type: 'guard-checks', saw: 'guard' }
    default: return null
  }
}
