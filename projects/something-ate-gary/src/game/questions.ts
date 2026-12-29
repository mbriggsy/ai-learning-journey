// What each phone is asked in the night, and what counts as an answer.
//
// Every card gets a question, so every phone taps. Cards with no power get a harmless one of the
// same shapes, and the server never lets that pick near the rules. Someone watching the taps learns nothing.
import { VATS } from './roles'
import type { ChoiceNeeded, NightChoice, Rng } from './engine'

/** What a player taps: one or two players, or one or two vats. */
export type Pick = { kind: 'seats'; seats: number[] } | { kind: 'vats'; vats: number[] }
export type Shape = 'one-player' | 'two-players' | 'one-vat' | 'two-vats'
export interface Question { text: string; takes: Shape[] }

const REAL: Record<Exclude<ChoiceNeeded, 'none'>, Question> = {
  'psychic': { text: 'Whose card will you look at? Pick one player, or two vats.', takes: ['one-player', 'two-vats'] },
  'steal': { text: 'Whose card will you take? They get yours. Pick one player.', takes: ['one-player'] },
  'swap-two': { text: 'Whose cards will you swap with each other? Pick two players.', takes: ['two-players'] },
  'look-vat': { text: 'You are the only Monster here. Pick one vat to look inside.', takes: ['one-vat'] },
  'swap-vat': { text: 'Which vat will you swap your card with? Pick one vat.', takes: ['one-vat'] },
}

const HARMLESS: Question[] = [
  { text: 'Nothing for you to do. Who snores the loudest? Pick one player.', takes: ['one-player'] },
  { text: 'Nothing for you to do. Who would eat the last sandwich? Pick one player.', takes: ['one-player'] },
  { text: 'Nothing for you to do. Who has never read the safety manual? Pick one player.', takes: ['one-player'] },
  { text: 'Nothing for you to do. Which two should never share a bunk? Pick two players.', takes: ['two-players'] },
  { text: 'Nothing for you to do. Which two are bad at secrets? Pick two players.', takes: ['two-players'] },
  { text: 'Nothing for you to do. Which vat looks the least cursed? Pick one vat.', takes: ['one-vat'] },
  { text: 'Nothing for you to do. Which vat smells of soup? Pick one vat.', takes: ['one-vat'] },
  { text: 'Nothing for you to do. Which two vats need a wash? Pick two vats.', takes: ['two-vats'] },
  { text: 'Nothing for you to do. What is the creepiest? Pick one player, or two vats.', takes: ['one-player', 'two-vats'] },
]

export function questionFor(needed: ChoiceNeeded, rng: Rng): Question {
  if (needed !== 'none') return REAL[needed]
  // Shape first, then the words, so no shape is rarer than another.
  const shapes = [...new Set(HARMLESS.map((q) => q.takes.join()))]
  const shape = shapes[Math.floor(rng() * shapes.length)]!
  const fits = HARMLESS.filter((q) => q.takes.join() === shape)
  return fits[Math.floor(rng() * fits.length)]!
}

export function shapeOf(pick: Pick): Shape | null {
  const n = pick.kind === 'seats' ? pick.seats.length : pick.vats.length
  if (n === 1) return pick.kind === 'seats' ? 'one-player' : 'one-vat'
  if (n === 2) return pick.kind === 'seats' ? 'two-players' : 'two-vats'
  return null
}

/** Does this pick answer this question, for this seat, at a table of this size? */
export function answers(q: Question, pick: Pick, seat: number, players: number): boolean {
  const shape = shapeOf(pick)
  if (!shape || !q.takes.includes(shape)) return false
  const list = pick.kind === 'seats' ? pick.seats : pick.vats
  const below = pick.kind === 'seats' ? players : VATS
  return new Set(list).size === list.length &&
    list.every((n) => Number.isInteger(n) && n >= 0 && n < below && !(pick.kind === 'seats' && n === seat))
}

/** Turn a legal pick into what the rules engine wants. */
export function toChoice(needed: ChoiceNeeded, pick: Pick): NightChoice {
  if (needed === 'none') return { kind: 'none' }
  if (pick.kind === 'seats') {
    return pick.seats.length === 2
      ? { kind: 'pair', seats: [pick.seats[0]!, pick.seats[1]!] }
      : { kind: 'player', seat: pick.seats[0]! }
  }
  return pick.vats.length === 2
    ? { kind: 'vats', vats: [pick.vats[0]!, pick.vats[1]!] }
    : { kind: 'vat', vat: pick.vats[0]! }
}
