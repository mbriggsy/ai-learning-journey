// What each phone is asked in the night, and what counts as an answer.
//
// Every card gets a question, so every phone taps. Cards with nothing to choose get a harmless one, and the
// server never lets that pick near the rules. It must look like a question some card in THIS round could be
// asking: with no Swap Tech in the round, a phone that taps two players would be telling the table it sleeps.
import { bare, VATS, type Role } from './roles'
import { choiceNeeded, type ChoiceNeeded, type Deal, type NightChoice, type Rng } from './engine'

/** What a player taps: one or two players, or one or two vats. */
export type Pick = { kind: 'seats'; seats: number[] } | { kind: 'vats'; vats: number[] }
export type Shape = 'one-player' | 'two-players' | 'one-vat' | 'two-vats'
export interface Question { text: string; takes: Shape[] }

/** What the whole table is asked first in a round with the Copycat, just for fun. After "who", and after a name. */
export const JOKES = {
  money: 'still owes Gary money', vats: 'talks to the vats', coffee: 'never refills the coffee', cake: 'ate the emergency cake',
} as const
export type Joke = keyof typeof JOKES
export const randomJoke = (rng: Rng): Joke => (Object.keys(JOKES) as Joke[])[Math.floor(rng() * Object.keys(JOKES).length)]!

/**
 * Question 1, in a round with the Copycat on its card list. The same tap for everybody, so nobody can tell whose answer
 * matters. The Copycat is told what the others are asked, or it couldn't play along.
 */
export const firstQuestion = (copycat: boolean, joke: Joke): Question => ({
  text: copycat
    ? `Pick a player to copy. You see their card next: keep a straight face. The others are asked who ${JOKES[joke]}.`
    : `Just for fun: who ${JOKES[joke]}? Pick one player. The main board tells at the end.`,
  takes: ['one-player'],
})

/** Each one says what you do, then whether you get to see the card, and when: a phone only shows it once the night is over. */
const REAL: Record<Exclude<ChoiceNeeded, 'none'>, Question> = {
  'psychic': { text: 'Pick one player, or two vats. At dawn, you see what they have.', takes: ['one-player', 'two-vats'] },
  'steal': { text: 'Pick a player to swap cards with. At dawn, you see the card you got.', takes: ['one-player'] },
  'swap-two': { text: 'Pick two players to swap cards with each other. You don’t get to see the cards.', takes: ['two-players'] },
  'look-vat': { text: 'You are the only Monster here. Pick a vat to look in. At dawn, you see its card.', takes: ['one-vat'] },
  'swap-vat': { text: 'Pick a vat to swap your card with. You don’t get to see the card you got.', takes: ['one-vat'] },
}

export const both = (names: string[]): string =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/**
 * Who else was dealt a Monster or a Clone, for the three cards that are told: in the night before the harmless question,
 * and again from dawn on, in the same words. They say how somebody started out, because the card may move after that.
 *
 * `cat`: the Copycat is on the round's public list. Then somebody may have copied the card without being dealt it.
 */
export function metText(card: 'monster' | 'superfan' | 'pair', seats: readonly number[], name: (seat: number) => string, cat: boolean): string {
  const one = bare(card === 'pair' ? 'pair' : 'monster'), too = card === 'superfan' ? '' : ' too'
  if (seats.length === 0) {
    return card === 'superfan' ? `No player was dealt a ${one}.` : cat ? `No other player was dealt a ${one}.` : `The other ${one} was dealt to a vat.`
  }
  const names = both(seats.map(name))
  if (cat) return `${names} started out as ${seats.length === 1 ? `a ${one}` : `${one}s`}${too}.`
  if (card === 'pair') return `${names} was dealt the other ${one}.`
  return `${names} ${seats.length === 1 ? `was dealt a ${one}` : `were dealt ${one}s`}${too}.`
}

/** What everybody at the table can see, for the sentence before a harmless question: who sits where, and whether the Copycat is on the list. */
export interface Table { names: readonly string[]; cat: boolean }

/** What the card says before a harmless question. Who holds a Monster or a Clone is settled by now; the Night Guard's own card can still move. */
function before(dealt: Deal, seat: number, { names, cat }: Table): string {
  const card = dealt.seats[seat]!
  if (card === 'guard') return 'You see your card again at dawn. Fake question:'
  if (card !== 'monster' && card !== 'superfan' && card !== 'pair') return 'You sleep tonight. Play along, so nobody can tell:'
  const met = dealt.seats.flatMap((r, i) => (i !== seat && r === (card === 'pair' ? 'pair' : 'monster') ? [i] : []))
  return `${metText(card, met, (i) => names[i]!, cat)} Fake question:`
}

/** Harmless questions that tap just like a real one. */
const HARMLESS: Record<Exclude<ChoiceNeeded, 'none'>, string[]> = {
  'psychic': ['what is the creepiest? Pick one player, or two vats.', 'what needs a wash? Pick one player, or two vats.'],
  'steal': ['who snores the loudest? Pick one player.', 'who would eat the last sandwich? Pick one player.', 'who never read the safety manual? Pick one player.'],
  'swap-two': ['which two should never share a bunk? Pick two players.', 'which two are bad at secrets? Pick two players.'],
  'look-vat': ['which vat looks the least cursed? Pick one vat.', 'which vat smells of soup? Pick one vat.'],
  'swap-vat': ['which vat is humming? Pick one vat.', 'which vat would you name Kevin? Pick one vat.'],
}

/** Which card asks each question. A Monster only asks when it is the only one dealt, which any round allows. */
const ASKED_BY: Record<Exclude<ChoiceNeeded, 'none'>, Role> = {
  'psychic': 'psychic', 'steal': 'thief', 'swap-two': 'tech', 'look-vat': 'monster', 'swap-vat': 'chief',
}

/**
 * In a round with the Copycat this is question 2, and wants the acting deal: a copied Monster is never the only one. That
 * deal doesn't show the Copycat any more, so `table` says whether it is on the list.
 */
export function questionFor(dealt: Deal, seat: number, table: Table, rng: Rng): Question {
  const needed = choiceNeeded(dealt, seat)
  if (needed !== 'none') return REAL[needed]
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!
  // One turn per card in the round, so one vat comes up twice as often when a Monster and the Chief could both ask it.
  const mix = [...dealt.seats, ...dealt.vats]
  const possible = (Object.keys(REAL) as (keyof typeof REAL)[]).filter((q) => mix.includes(ASKED_BY[q]))
  const like = possible.length ? pick(possible) : 'look-vat'
  return { text: `${before(dealt, seat, table)} ${pick(HARMLESS[like])}`, takes: REAL[like].takes }
}

/** How many of a kind this question can need. Past that, a new tap replaces the oldest. */
export const mostOf = (q: Question, kind: Pick['kind']): 1 | 2 =>
  q.takes.includes(kind === 'seats' ? 'two-players' : 'two-vats') ? 2 : 1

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
