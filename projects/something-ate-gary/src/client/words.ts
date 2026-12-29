// Every sentence that depends on the game. The voice: the station's computer. Polite. Unimpressed.
import type { NightEvent } from '../game/engine'
import { CARD, type Role } from '../game/roles'
import type { Fact, PublicView, RoundResult, You } from '../server/views'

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
    case 'monster-looks': return `You were the only Monster. You looked in ${vat(f.vat)}: ${cardName(f.saw)}.`
    case 'superfan-sees': return f.monsters.length === 0 ? 'No player was dealt a Monster. They are all in the vats.'
      : f.monsters.length === 1 ? `${name(f.monsters[0]!)} was dealt a Monster.`
        : `${both(f.monsters.map(name))} were dealt Monsters.`
    case 'psychic-player': return `Before any swaps, ${name(f.target)} had ${cardName(f.saw)}.`
    case 'psychic-vats': return `Before any swaps, ${vat(f.vats[0])} held ${cardName(f.saw[0])} and ${vat(f.vats[1])} held ${cardName(f.saw[1])}.`
    case 'thief-steals': return `You took ${name(f.target)}’s card: ${cardName(f.got)}. They got yours.`
    case 'tech-swaps': return `You swapped ${name(f.targets[0])}’s card with ${name(f.targets[1])}’s. You didn’t see them.`
    case 'chief-swaps': return `You swapped your card with ${vat(f.vat)}. You didn’t see it.`
    case 'guard-checks': return `You checked your card just before dawn: ${cardName(f.saw)}.`
  }
}

export interface Now { headline: string; detail: string }

/**
 * What a player can say about the card they hold now, from what they know themselves.
 * Only the Brain Thief and the Swap Tech can move someone else's card, in that order.
 */
export function cardNow(mix: PublicView['mix'], you: You): Now {
  const inRound = (r: Role) => mix?.some((c) => c.role === r) ?? false
  const fact = you.learned?.[0]
  if (fact?.type === 'guard-checks') return { headline: `You are ${cardName(fact.saw)}`, detail: 'You looked last. Nothing moved after that.' }
  if (fact?.type === 'chief-swaps') return { headline: 'Nobody knows', detail: `You hold what was in ${vat(fact.vat)}. It could be anything. Even a Monster.` }
  if (fact?.type === 'thief-steals') {
    return inRound('tech')
      ? { headline: `${cardName(fact.got)}, maybe`, detail: `You took ${cardName(fact.got)}. The Swap Tech may have moved it since.` }
      : { headline: `You are ${cardName(fact.got)}`, detail: 'Nothing in this round could move it after you took it.' }
  }
  const movers = (['thief', 'tech'] as const).filter((r) => r !== you.dealt && inRound(r))
  if (movers.length === 0) return { headline: `You are ${cardName(you.dealt!)}`, detail: 'Nothing in this round could move your card.' }
  return {
    headline: 'It may have moved',
    detail: `${both(movers.map(cardName)).replace(' and ', ' or ')} may have swapped it while you slept.`,
  }
}

/** The night as it really was, one line per event. Only shown once the round is over. */
export function eventText(e: NightEvent, name: (seat: number) => string): string {
  switch (e.type) {
    case 'monsters-meet': return `${both(e.seats.map(name))} saw that they were ${e.seats.length === 2 ? 'both' : 'all'} Monsters.`
    case 'monster-looks': return `${name(e.seat)}, the only Monster, looked in ${vat(e.vat)}: ${bare(e.saw)}.`
    case 'superfan-sees': return e.monsters.length === 0
      ? `${name(e.seat)}, the Superfan, looked for Monsters. There were none. Sad.`
      : `${name(e.seat)}, the Superfan, saw that ${both(e.monsters.map(name))} ${e.monsters.length === 1 ? 'was a Monster' : 'were Monsters'}.`
    case 'psychic-player': return `${name(e.seat)}, the Psychic, looked at ${name(e.target)}’s card: ${bare(e.saw)}.`
    case 'psychic-vats': return `${name(e.seat)}, the Psychic, looked in ${vat(e.vats[0])}: ${bare(e.saw[0])}, and ${vat(e.vats[1])}: ${bare(e.saw[1])}.`
    case 'thief-steals': return `${name(e.seat)}, the Brain Thief, took ${name(e.target)}’s ${bare(e.got)} card and left ${bare(e.gave)}.`
    case 'tech-swaps': return `${name(e.seat)}, the Swap Tech, swapped ${name(e.targets[0])}’s ${bare(e.cards[0])} with ${name(e.targets[1])}’s ${bare(e.cards[1])}.`
    case 'chief-swaps': return `${name(e.seat)}, the Chief, put ${bare(e.gave)} in ${vat(e.vat)} and took out ${bare(e.got)}.`
    case 'guard-checks': return `${name(e.seat)}, the Night Guard, checked their own card: ${bare(e.saw)}.`
  }
}

export const WINNER: Record<RoundResult['winner'], string> = {
  crew: 'The crew win', monster: 'The Monsters win', superfan: 'The Superfan wins', nobody: 'Nobody wins',
}

export function whyText(r: RoundResult): string {
  switch (r.why) {
    case 'monster-out': return 'A Monster went out of the airlock. Gary would have liked that.'
    case 'monster-safe': return r.seats.some((s) => s.out)
      ? 'The wrong person went out. The Monster is still aboard, and hungry.'
      : 'Nobody went out. The Monster is still aboard, and hungry.'
    case 'no-monster-nobody-out': return 'There was no Monster among you, and you threw nobody out. Remarkable.'
    case 'no-monster-only-superfan-out': return 'There was no Monster among you. You only lost the Superfan. Acceptable.'
    case 'no-monster-crew-out': return 'There was no Monster among you. You threw out an innocent person. It is on record.'
  }
}
