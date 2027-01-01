// The rules. Pure functions: no clock, no network, no screen. See docs/rules.md.
import { countsAs, SIDE, VATS, type Counted, type Role, type Side } from './roles'

export type Rng = () => number

/** What a player taps in the night. `none` is for cards with no choice to make. */
export type NightChoice =
  | { kind: 'none' }
  | { kind: 'player'; seat: number }          // Psychic looks at a player; Brain Thief steals from one
  | { kind: 'vats'; vats: [number, number] }  // Psychic looks at two vats
  | { kind: 'vat'; vat: number }              // lone Monster looks; Chief swaps
  | { kind: 'pair'; seats: [number, number] } // Swap Tech

/** What the choice screen must offer this seat. */
export type ChoiceNeeded = 'none' | 'psychic' | 'steal' | 'swap-two' | 'look-vat' | 'swap-vat'

export type NightEvent =
  /** Always the first. `saw` is the card that player was dealt, and what the Copycat counts as from now on. */
  | { type: 'copycat-looks'; seat: number; target: number; saw: Counted }
  | { type: 'monsters-meet'; seats: number[] }
  | { type: 'monster-looks'; seat: number; vat: number; saw: Role }
  | { type: 'superfan-sees'; seat: number; monsters: number[] }
  /** Everyone who was dealt or copied a card of the pair. One seat means that no other player was. */
  | { type: 'pair-meets'; seats: number[] }
  | { type: 'psychic-player'; seat: number; target: number; saw: Role }
  | { type: 'psychic-vats'; seat: number; vats: [number, number]; saw: [Role, Role] }
  | { type: 'thief-steals'; seat: number; target: number; got: Role; gave: Role }
  | { type: 'tech-swaps'; seat: number; targets: [number, number]; cards: [Role, Role] }
  | { type: 'chief-swaps'; seat: number; vat: number; got: Role; gave: Role }
  | { type: 'guard-checks'; seat: number; saw: Role }

export interface Deal { seats: Role[]; vats: Role[] }
/** Its own type, so that judging the printed cards by mistake doesn't compile. */
export interface CountedCards { seats: Counted[]; vats: Counted[] }
export interface Night { dealt: Deal; final: Deal; events: NightEvent[] }

/** Who the round is named after. `leaver` only when that card wins alone; beside another winner it is just in `winners`. */
export type Winner = 'crew' | 'monster' | 'superfan' | 'leaver' | 'nobody'
export interface Verdict {
  /** Everyone who went out, by the votes or taken along. */
  out: number[]
  /** Who went out only because a `dragger` who went out had voted for them. Missing in rooms saved before that card. */
  taken?: { seat: number; by: number }[]
  winner: Winner
  /** Seats that won, judged by the card held at the end. */
  winners: number[]
  why: 'monster-out' | 'monster-safe' | 'leaver-out' | 'no-monster-nobody-out' | 'no-monster-crew-out' | 'no-monster-only-superfan-out'
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

export function deal(mix: readonly Role[], players: number, rng: Rng): Deal {
  if (mix.length !== players + VATS) throw new Error(`a ${players}-player round needs ${players + VATS} cards, got ${mix.length}`)
  const cards = shuffle(mix, rng)
  return { seats: cards.slice(0, players), vats: cards.slice(players) }
}

const seatsWith = (cards: readonly Role[], role: Role): number[] =>
  cards.flatMap((c, i) => (c === role ? [i] : []))

/**
 * The deal as the night plays it: the copied card in the Copycat's seat. Without a Copycat in a seat it is the deal itself.
 * Only for who does what in the night. The cards that move are the printed ones.
 */
export function acting(dealt: Deal, copied: number | null | undefined): Deal {
  const cat = dealt.seats.indexOf('copycat')
  if (cat < 0) return dealt
  if (!isInt(copied, dealt.seats.length) || copied === cat) throw new Error(`the Copycat at seat ${cat} has no other player to copy: ${copied}`)
  return { seats: dealt.seats.with(cat, copiedCard(dealt, copied)), vats: dealt.vats }
}
/** The card this player was dealt, for the Copycat that copies it. */
export function copiedCard(dealt: Deal, seat: number): Counted {
  const card = dealt.seats[seat]!
  if (card === 'copycat') throw new Error('two Copycats in one round')
  return card
}

/** The cards as they count, for the vote and the end. `copied` is the card the Copycat copied, if it copied one. */
export const counted = (cards: Deal, copied: Counted | null | undefined): CountedCards =>
  ({ seats: cards.seats.map((c) => countsAs(c, copied)), vats: cards.vats.map((c) => countsAs(c, copied)) })

/** What this seat must choose. In a round with the Copycat, ask it about the acting deal. */
export function choiceNeeded(dealt: Deal, seat: number): ChoiceNeeded {
  switch (dealt.seats[seat]) {
    case 'monster': return seatsWith(dealt.seats, 'monster').length === 1 ? 'look-vat' : 'none'
    case 'psychic': return 'psychic'
    case 'thief': return 'steal'
    case 'tech': return 'swap-two'
    case 'chief': return 'swap-vat'
    default: return 'none'
  }
}

const isInt = (n: unknown, below: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < below

export function isLegalChoice(dealt: Deal, seat: number, c: NightChoice): boolean {
  const n = dealt.seats.length
  const other = (s: number) => isInt(s, n) && s !== seat
  switch (choiceNeeded(dealt, seat)) {
    case 'none': return c.kind === 'none'
    case 'psychic':
      return (c.kind === 'player' && other(c.seat)) ||
        (c.kind === 'vats' && isInt(c.vats[0], VATS) && isInt(c.vats[1], VATS) && c.vats[0] !== c.vats[1])
    case 'steal': return c.kind === 'player' && other(c.seat)
    case 'swap-two': return c.kind === 'pair' && other(c.seats[0]) && other(c.seats[1]) && c.seats[0] !== c.seats[1]
    case 'look-vat':
    case 'swap-vat': return c.kind === 'vat' && isInt(c.vat, VATS)
  }
}

export function randomChoice(dealt: Deal, seat: number, rng: Rng): NightChoice {
  const others = shuffle(dealt.seats.map((_, i) => i).filter((i) => i !== seat), rng)
  const vat = () => Math.floor(rng() * VATS)
  switch (choiceNeeded(dealt, seat)) {
    case 'none': return { kind: 'none' }
    case 'psychic': case 'steal': return { kind: 'player', seat: others[0]! }
    case 'swap-two': return { kind: 'pair', seats: [others[0]!, others[1]!] }
    case 'look-vat': case 'swap-vat': return { kind: 'vat', vat: vat() }
  }
}

/** What the Copycat uses the moment it has copied it. Any other card waits for its turn. */
const AT_ONCE: readonly Role[] = ['psychic', 'thief', 'tech', 'chief']

/**
 * Resolve everyone's choices in the fixed order. Illegal or missing choices throw: fill them in first.
 * `copied` is the seat the Copycat copies, when a player was dealt it. Its choice is then the one the copied card asks for.
 */
export function resolveNight(dealt: Deal, choices: readonly NightChoice[], copied?: number | null): Night {
  const cat = dealt.seats.indexOf('copycat')
  const roles = acting(dealt, copied).seats
  const seats = [...dealt.seats]
  const vats = [...dealt.vats]
  const events: NightEvent[] = []
  roles.forEach((_, s) => {
    const c = choices[s]
    if (!c || !isLegalChoice({ seats: roles, vats: dealt.vats }, s, c)) throw new Error(`seat ${s} has no legal night choice`)
  })

  /** One player's power, on the cards as they lie by now. */
  const use = (s: number): void => {
    const c = choices[s]!
    switch (roles[s]) {
      case 'psychic':
        if (c.kind === 'player') events.push({ type: 'psychic-player', seat: s, target: c.seat, saw: seats[c.seat]! })
        else if (c.kind === 'vats') events.push({ type: 'psychic-vats', seat: s, vats: c.vats, saw: [vats[c.vats[0]]!, vats[c.vats[1]]!] })
        return
      case 'thief': {
        if (c.kind !== 'player') return
        const got = seats[c.seat]!, gave = seats[s]!
        seats[s] = got
        seats[c.seat] = gave
        events.push({ type: 'thief-steals', seat: s, target: c.seat, got, gave })
        return
      }
      case 'tech': {
        if (c.kind !== 'pair') return
        const [a, b] = c.seats
        const cards: [Role, Role] = [seats[a]!, seats[b]!]
        ;[seats[a], seats[b]] = [cards[1], cards[0]]
        events.push({ type: 'tech-swaps', seat: s, targets: [a, b], cards })
        return
      }
      case 'chief': {
        if (c.kind !== 'vat') return
        const got = vats[c.vat]!, gave = seats[s]!
        seats[s] = got
        vats[c.vat] = gave
        events.push({ type: 'chief-swaps', seat: s, vat: c.vat, got, gave })
        return
      }
      case 'guard': events.push({ type: 'guard-checks', seat: s, saw: seats[s]! })
    }
  }

  if (cat >= 0) {
    events.push({ type: 'copycat-looks', seat: cat, target: copied!, saw: copiedCard(dealt, copied!) })
    if (AT_ONCE.includes(roles[cat]!)) use(cat)
  }
  const monsters = seatsWith(roles, 'monster')
  if (monsters.length > 1) events.push({ type: 'monsters-meet', seats: monsters })
  for (const s of monsters) {
    const c = choices[s]!
    if (c.kind === 'vat') events.push({ type: 'monster-looks', seat: s, vat: c.vat, saw: vats[c.vat]! })
  }
  for (const s of seatsWith(roles, 'superfan')) events.push({ type: 'superfan-sees', seat: s, monsters })
  const pair = seatsWith(roles, 'pair')
  if (pair.length > 0) events.push({ type: 'pair-meets', seats: pair })
  // By the card they were dealt: the Copycat has used its power already, or looks after every Night Guard.
  for (const role of ['psychic', 'thief', 'tech', 'chief', 'guard'] as const) for (const s of seatsWith(dealt.seats, role)) use(s)
  if (cat >= 0 && roles[cat] === 'guard') use(cat)

  return { dealt, final: { seats, vats }, events }
}

/** Who goes out: whoever has the most votes, then anyone a `dragger` among them voted for, until nobody new goes. */
function whoGoes(final: Pick<CountedCards, 'seats'>, votes: readonly (number | null)[]): Required<Pick<Verdict, 'out' | 'taken'>> {
  const n = final.seats.length
  /** The vote of this seat, if it counts. */
  const voteOf = (i: number): number | null => { const v = votes[i]; return isInt(v, n) && v !== i ? v : null }
  const tally = new Array<number>(n).fill(0)
  for (let i = 0; i < n; i++) { const v = voteOf(i); if (v !== null) tally[v]!++ }
  const most = Math.max(...tally)
  const out = most > 1 ? tally.flatMap((t, i) => (t === most ? [i] : [])) : []
  const taken: { seat: number; by: number }[] = []
  for (const by of out) { // the list grows while it is read, so someone taken along takes their own along too
    const seat = final.seats[by] === 'dragger' ? voteOf(by) : null
    if (seat === null || out.includes(seat)) continue
    out.push(seat)
    taken.push({ seat, by })
  }
  return { out: out.sort((a, b) => a - b), taken }
}

/** `final` is what the cards count as: see `counted`. votes[i] is the seat player i voted for, or null for no vote. */
export function judge(final: Pick<CountedCards, 'seats'>, votes: readonly (number | null)[]): Verdict {
  const { out, taken } = whoGoes(final, votes)
  const monsters = seatsWith(final.seats, 'monster')
  const fans = seatsWith(final.seats, 'superfan')
  const leaversOut = seatsWith(final.seats, 'leaver').filter((s) => out.includes(s))
  const on = (side: Side) => final.seats.flatMap((r, i) => (SIDE[r] === side ? [i] : []))
  /** A `leaver` who went out wins, whoever else does. */
  const end = (winner: Winner, winners: number[], why: Verdict['why']): Verdict =>
    ({ out, taken, winner, winners: [...winners, ...leaversOut].sort((a, b) => a - b), why })

  if (monsters.some((s) => out.includes(s))) return end('crew', on('crew'), 'monster-out')
  if (monsters.length > 0) return leaversOut.length > 0 ? end('leaver', [], 'leaver-out') : end('monster', on('monster'), 'monster-safe')
  if (out.length === 0) return end('crew', on('crew'), 'no-monster-nobody-out')
  if (out.every((s) => fans.includes(s))) return end('crew', on('crew'), 'no-monster-only-superfan-out')
  if (fans.length > 0) return end('superfan', fans, 'no-monster-crew-out')
  return leaversOut.length > 0 ? end('leaver', [], 'leaver-out') : end('nobody', [], 'no-monster-crew-out')
}
