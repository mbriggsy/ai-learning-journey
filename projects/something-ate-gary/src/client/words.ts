// Every sentence that depends on the game. The voice: the station's computer. Polite. Unimpressed.
import type { NightEvent } from '../game/engine'
import { CARD, SIDE, type Role, type Side } from '../game/roles'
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

/** In the middle of a sentence: "the Quitter". */
const the = (r: Role): string => CARD[r].name.replace(/^The /, 'the ')

/** How a card wins. In a round with the Quitter the Monster side has one more thing to prevent; the list of cards is public. */
export function goalText(role: Role, cards: PublicView['mix']): string {
  const quitter = cards?.some((c) => c.role === 'leaver')
  if (quitter && role === 'monster') return `Don’t let a Monster go out of the airlock, or ${the('leaver')}.`
  if (quitter && role === 'superfan') return `${CARD.superfan.goal} Don’t let ${the('leaver')} go out.`
  return CARD[role].goal
}

/** Which of these a player tapped for. The others come with the card. */
const CHOSEN: Record<Fact['type'], boolean> = {
  'monsters-meet': false, 'superfan-sees': false, 'pair-meets': false, 'guard-checks': false,
  'monster-looks': true, 'psychic-player': true, 'psychic-vats': true, 'thief-steals': true, 'tech-swaps': true, 'chief-swaps': true,
}

/** What one player found out, told to that player. */
export function learnedText(you: You, name: (seat: number) => string): string {
  const lines = (you.learned ?? []).map((f) => factText(f, name))
  if (lines.length === 0) return 'You slept through it. You learned nothing.'
  // An answer that mattered, and never came.
  const chose = you.learned!.some((f) => CHOSEN[f.type])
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
    case 'pair-meets': return f.others.length === 0 ? `The other ${bare('pair')} was in a vat.` : `${both(f.others.map(name))} was dealt the other ${bare('pair')}.`
    case 'psychic-player': return `Before any swaps, ${name(f.target)} had ${cardName(f.saw)}.`
    case 'psychic-vats': return `Before any swaps, ${vat(f.vats[0])} held ${cardName(f.saw[0])} and ${vat(f.vats[1])} held ${cardName(f.saw[1])}.`
    case 'thief-steals': return `You swapped cards with ${name(f.target)}. You got ${cardName(f.got)}.`
    case 'tech-swaps': return `You swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s. You didn’t see them.`
    case 'chief-swaps': return `You swapped your card with ${vat(f.vat)}. You didn’t see it.`
    case 'guard-checks': return `You checked your card just before dawn: ${cardName(f.saw)}.`
  }
}

const ON_SIDE: Record<Side, string> = { crew: 'the Crew side', monster: 'the Monster side', nobody: 'nobody’s side', any: 'any side' }

/** `detail` is empty when the headline says it all. */
export interface Now { role: Role | null; headline: string; detail: string; goal: string }

/**
 * What a phone says about the card its player holds now. You only see your card if you're allowed: the Night Guard looked
 * last, so the Guard is told. Everyone else gets the same doubt in every round, even when this round's cards rule a swap
 * out. Working that out is the game, so nothing here may look at the round's cards, but for how the card wins.
 */
export function nowText(dealt: Role, learned: readonly Fact[], cards: PublicView['mix']): Now {
  const fact = learned[0]
  const goal = (r: Role): string => {
    if (fact?.type === 'superfan-sees' && fact.monsters.length === 0) return 'If no Monster turns up, get someone else thrown out. Not you.'
    // Picked up in the night, so nobody told them whether there is a Monster to protect.
    if (r === 'superfan' && (fact?.type === 'guard-checks' || fact?.type === 'thief-steals')) {
      return cards?.some((c) => c.role === 'leaver')
        ? `Keep the Monsters and ${the('leaver')} in. If every Monster is in the vats, get someone else out. Not you.`
        : 'Protect the Monsters. If they are all in the vats, get someone else thrown out. Not you.'
    }
    // Shorter than on the card: this panel is the fullest there is on a small phone.
    if (r === 'dragger') return 'Get a Monster thrown out, or nobody if all are in the vats. If you go out, so does whoever you vote for.'
    return goalText(r, cards)
  }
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
    detail: fact?.type === 'thief-steals' ? 'It may have been swapped since.' : '',
    // The one card whose goal is the worst thing to do once it has moved.
    goal: last === 'leaver'
      ? `If it is still ${cardName(last)}, you are on ${ON_SIDE.nobody} and win only by going out of the airlock. If it was swapped away, going out may lose you the round.`
      : `If it is still ${cardName(last)}, you are on ${ON_SIDE[SIDE[last]]}. ${goal(last)}`,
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
  // Ten long names would push the line up over the cards.
  const said = names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names
  return names.length ? `Asleep: ${both(said)}. Wake ${names.length === 1 ? 'that phone' : 'those phones'} first.` : null
}

/** The night as it really was, one line per event. Only shown once the round is over. */
export function eventText(e: NightEvent, name: (seat: number) => string): string {
  /** "P2" when the card they give away says who they were. "P2, the Chief," when somebody had swapped it before them. */
  const swapper = (by: { seat: number; gave: Role }, dealt: Role) => (by.gave === dealt ? name(by.seat) : `${name(by.seat)}, ${cardName(dealt).replace('The', 'the')},`)
  switch (e.type) {
    case 'copycat-looks': return `${name(e.seat)}, ${the('copycat')}, copied ${name(e.target)}’s card: ${the(e.saw)}.`
    case 'monsters-meet': return `${both(e.seats.map(name))} saw that they were ${e.seats.length === 2 ? 'both' : 'all'} Monsters.`
    case 'monster-looks': return e.saw === 'monster'
      ? `${name(e.seat)}, the only player dealt a Monster, found another one in ${vat(e.vat)}.`
      : `${name(e.seat)}, the only player dealt a Monster, looked in ${vat(e.vat)}: ${bare(e.saw)}.`
    case 'superfan-sees': return e.monsters.length === 0
      ? `${name(e.seat)}, ${the('superfan')}, looked for Monsters. There were none. Sad.`
      : `${name(e.seat)}, ${the('superfan')}, saw that ${both(e.monsters.map(name))} ${e.monsters.length === 1 ? 'was a Monster' : 'were Monsters'}.`
    case 'pair-meets': return e.seats.length === 1
      ? `${name(e.seats[0]!)}, ${the('pair')}, looked for the other one. It was still in a vat.`
      : `${both(e.seats.map(name))} saw that they were ${e.seats.length === 2 ? 'both' : 'all'} dealt ${the('pair')}.`
    case 'psychic-player': return `${name(e.seat)}, ${the('psychic')}, looked at ${name(e.target)}’s card: ${bare(e.saw)}.`
    case 'psychic-vats': return `${name(e.seat)}, ${the('psychic')}, looked in ${vat(e.vats[0])}: ${bare(e.saw[0])}, and ${vat(e.vats[1])}: ${bare(e.saw[1])}.`
    case 'thief-steals': return `${swapper(e, 'thief')} swapped their ${bare(e.gave)} card with ${name(e.target)}’s ${bare(e.got)} card.`
    case 'tech-swaps': return `${name(e.seat)}, ${the('tech')}, swapped ${name(e.targets[0])}’s ${bare(e.cards[0])} card with ${name(e.targets[1])}’s ${bare(e.cards[1])} card.`
    case 'chief-swaps': return `${swapper(e, 'chief')} swapped their ${bare(e.gave)} card with the ${bare(e.got)} card in ${vat(e.vat)}.`
    case 'guard-checks': return `${name(e.seat)}, ${the('guard')}, checked their own card: ${bare(e.saw)}.`
  }
}

export const WINNER: Record<RoundResult['winner'], string> = {
  crew: 'The crew win', monster: 'The Monster side wins', superfan: `${CARD.superfan.name} wins`, leaver: `${CARD.leaver.name} wins`, nobody: 'Nobody wins',
}

/** Why it ended this way, then anything about who went out that the board's headline leaves open. */
export function whyText(r: RoundResult): string {
  const lines = [endingText(r)]
  if (r.winner !== 'leaver' && r.seats.some((s) => s.final === 'leaver' && s.out)) lines.push(`${CARD.leaver.name} went out, and wins too.`)
  for (const s of r.seats) if (s.takenBy !== null) lines.push(`${s.name} ${alongText(r.seats[s.takenBy]!.name)}.`)
  return lines.join(' ')
}
export const alongText = (by: string): string => `went along with ${by}`

function endingText(r: RoundResult): string {
  // The Chief may have put the last Monster in a vat. Then somebody here remembers being one.
  const none = r.seats.some((s) => s.dealt === 'monster') ? 'By morning, no Monster was left among you' : 'There was no Monster among you'
  switch (r.why) {
    case 'monster-out': return 'A Monster went out of the airlock. Gary would have liked that.'
    case 'monster-safe': return r.seats.some((s) => s.out)
      ? `No Monster went out. ${r.seats.filter((s) => s.final === 'monster').length > 1 ? 'They are' : 'One is'} still aboard, and hungry.`
      : 'Nobody went out. A Monster is still aboard, and hungry.'
    case 'leaver-out': return `${CARD.leaver.name} got out, meaning to or not. ${r.seats.some((s) => s.final === 'monster') ? 'No Monster went out, but that doesn’t count now.' : `${none}.`}`
    case 'no-monster-nobody-out': return `${none}, and you threw nobody out. Remarkable.`
    case 'no-monster-only-superfan-out': return `${none}. You only lost ${the('superfan')}. Acceptable.`
    case 'no-monster-crew-out': return `${none}. You threw out ${r.seats.filter((s) => s.out && s.final !== 'superfan').length > 1 ? 'innocent people' : 'an innocent person'}. It is on record.`
  }
}
