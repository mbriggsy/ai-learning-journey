// Every sentence that depends on the game. The voice: the station's computer. Polite. Unimpressed.
import type { NightEvent } from '../game/engine'
import { CARD, SIDE, type Role } from '../game/roles'
import type { Fact, Moved, PublicPlayer, PublicView, RoundResult, You } from '../server/views'

export const cardName = (r: Role): string => CARD[r].name
/** "Monster", for use in the middle of a sentence. */
export const bare = (r: Role): string => CARD[r].name.replace(/^The /, '')
export const vat = (i: number): string => `Vat ${i + 1}`
export const both = (names: string[]): string =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** Name of whoever sits at a seat, from the player list everyone has. */
export const namer = (view: PublicView) => (seat: number): string =>
  view.players.find((p) => p.seat === seat)?.name ?? view.result?.seats[seat]?.name ?? 'Someone'

/** What one player found out, told to that player. */
export function learnedText(you: You, name: (seat: number) => string): string {
  const lines = (you.learned ?? []).map((f) => factText(f, name))
  if (lines.length === 0) return 'You slept through it. You learned nothing.'
  // An answer that mattered, and never came.
  const chose = you.learned!.some((f) => !['monsters-meet', 'superfan-sees', 'guard-checks'].includes(f.type))
  if (chose && !you.pick) lines.push('You ran out of time, so the station chose for you.')
  return lines.join(' ')
}

function factText(f: Fact, name: (seat: number) => string): string {
  switch (f.type) {
    case 'monsters-meet': return f.others.length === 1
      ? `${name(f.others[0]!)} was dealt a Monster too.`
      : `${both(f.others.map(name))} were dealt Monsters too.`
    case 'monster-looks': return `No other player was dealt a Monster. You looked in ${vat(f.vat)}: ${cardName(f.saw)}.`
    case 'superfan-sees': return f.monsters.length === 0 ? 'No player was dealt a Monster. They were all in the vats when you looked.'
      : f.monsters.length === 1 ? `${name(f.monsters[0]!)} was dealt a Monster.`
        : `${both(f.monsters.map(name))} were dealt Monsters.`
    case 'psychic-player': return `Before any swaps, ${name(f.target)} had ${cardName(f.saw)}.`
    case 'psychic-vats': return `Before any swaps, ${vat(f.vats[0])} held ${cardName(f.saw[0])} and ${vat(f.vats[1])} held ${cardName(f.saw[1])}.`
    case 'thief-steals': return `You swapped cards with ${name(f.target)}. You got ${cardName(f.got)}.`
    case 'tech-swaps': return `You swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s. You didn’t see them.`
    case 'chief-swaps': return `You swapped your card with ${vat(f.vat)}. You didn’t see it.`
    case 'guard-checks': return `You checked your card just before dawn: ${cardName(f.saw)}.`
  }
}

/** `detail` is empty when the headline says it all. */
export interface Now { role: Role | null; headline: string; detail: string; goal: string }

/**
 * What a phone says about the card its player holds now. You only see your card if you're allowed: the Night Guard looked
 * last, so the Guard is told. Everyone else gets the same doubt in every round, even when this round's cards rule a swap
 * out. Working that out is the game, so nothing here may look at the round's cards.
 */
export function nowText(dealt: Role, learned: readonly Fact[]): Now {
  const fact = learned[0]
  const goal = (r: Role) => (fact?.type === 'superfan-sees' && fact.monsters.length === 0 ? 'If no Monster turns up, get someone else thrown out. Not you.' : CARD[r].goal)
  if (fact?.type === 'guard-checks') {
    return { role: fact.saw, headline: `You are ${cardName(fact.saw)}`, detail: 'You looked last. Nothing moved after that.', goal: goal(fact.saw) }
  }
  if (fact?.type === 'chief-swaps') {
    return { role: null, headline: 'You don’t know', detail: `You hold what was in ${vat(fact.vat)}. Someone may have looked in there.`, goal: 'Could be crew. Could be the thing that ate Gary. Good luck.' }
  }
  const last = fact?.type === 'thief-steals' ? fact.got : dealt
  return {
    role: null,
    headline: fact?.type === 'thief-steals' ? `${cardName(last)}, maybe` : 'It may have been swapped',
    detail: fact?.type === 'thief-steals' ? 'It may have been swapped again after you got it.' : '',
    goal: `If it is still ${cardName(last)}, you are on the ${SIDE[last] === 'crew' ? 'Crew' : 'Monster'} side. ${goal(last)}`,
  }
}

/** What became of the card a player was dealt. */
export function movedText(moved: Moved, dealt: Role, final: Role): string {
  if (moved === 'stayed') return 'Your card never moved'
  if (moved === 'came-back') return 'Your card was swapped, then swapped back'
  return dealt === final ? `Your card was swapped for another ${bare(final)}` : 'Your card was swapped'
}

export const asleepText = (players: PublicPlayer[]): string | null => {
  const names = players.filter((p) => !p.connected).map((p) => p.name)
  return names.length ? `Asleep: ${both(names)}. Wake ${names.length === 1 ? 'that phone' : 'those phones'} first.` : null
}

/** The night as it really was, one line per event. Only shown once the round is over. */
export function eventText(e: NightEvent, name: (seat: number) => string): string {
  /** "P2" when the card they give away says who they were. "P2, the Chief," when somebody had swapped it before them. */
  const swapper = (by: { seat: number; gave: Role }, dealt: Role) => (by.gave === dealt ? name(by.seat) : `${name(by.seat)}, ${cardName(dealt).replace('The', 'the')},`)
  switch (e.type) {
    case 'monsters-meet': return `${both(e.seats.map(name))} saw that they were ${e.seats.length === 2 ? 'both' : 'all'} Monsters.`
    case 'monster-looks': return e.saw === 'monster'
      ? `${name(e.seat)}, the only player dealt a Monster, found another one in ${vat(e.vat)}.`
      : `${name(e.seat)}, the only player dealt a Monster, looked in ${vat(e.vat)}: ${bare(e.saw)}.`
    case 'superfan-sees': return e.monsters.length === 0
      ? `${name(e.seat)}, the Superfan, looked for Monsters. There were none. Sad.`
      : `${name(e.seat)}, the Superfan, saw that ${both(e.monsters.map(name))} ${e.monsters.length === 1 ? 'was a Monster' : 'were Monsters'}.`
    case 'psychic-player': return `${name(e.seat)}, the Psychic, looked at ${name(e.target)}’s card: ${bare(e.saw)}.`
    case 'psychic-vats': return `${name(e.seat)}, the Psychic, looked in ${vat(e.vats[0])}: ${bare(e.saw[0])}, and ${vat(e.vats[1])}: ${bare(e.saw[1])}.`
    case 'thief-steals': return `${swapper(e, 'thief')} swapped their ${bare(e.gave)} card with ${name(e.target)}’s ${bare(e.got)} card.`
    case 'tech-swaps': return `${name(e.seat)}, the Swap Tech, swapped ${name(e.targets[0])}’s ${bare(e.cards[0])} card with ${name(e.targets[1])}’s ${bare(e.cards[1])} card.`
    case 'chief-swaps': return `${swapper(e, 'chief')} swapped their ${bare(e.gave)} card with the ${bare(e.got)} card in ${vat(e.vat)}.`
    case 'guard-checks': return `${name(e.seat)}, the Night Guard, checked their own card: ${bare(e.saw)}.`
  }
}

export const WINNER: Record<RoundResult['winner'], string> = {
  crew: 'The crew win', monster: 'The Monster side wins', superfan: 'The Superfan wins', nobody: 'Nobody wins',
}

export function whyText(r: RoundResult): string {
  // The Chief may have put the last Monster in a vat. Then somebody here remembers being one.
  const none = r.seats.some((s) => s.dealt === 'monster') ? 'By morning, no Monster was left among you' : 'There was no Monster among you'
  switch (r.why) {
    case 'monster-out': return 'A Monster went out of the airlock. Gary would have liked that.'
    case 'monster-safe': return r.seats.some((s) => s.out)
      ? 'No Monster went out. One is still aboard, and hungry.'
      : 'Nobody went out. A Monster is still aboard, and hungry.'
    case 'no-monster-nobody-out': return `${none}, and you threw nobody out. Remarkable.`
    case 'no-monster-only-superfan-out': return `${none}. You only lost the Superfan. Acceptable.`
    case 'no-monster-crew-out': return `${none}. You threw out an innocent person. It is on record.`
  }
}
