/** In the order the main board lists them. The keys say what a card does; its name is in CARD, and may change. */
export const ROLES = ['monster', 'superfan', 'leaver', 'copycat', 'pair', 'psychic', 'thief', 'tech', 'chief', 'guard', 'dragger', 'crew'] as const
export type Role = (typeof ROLES)[number]
/** What a card counts as in the end. Never the Copycat: that one always counts as something else. */
export type Counted = Exclude<Role, 'copycat'>
/** `nobody` is on nobody's side: that card wins or loses alone. `any` is only the Copycat as printed. */
export type Side = 'monster' | 'crew' | 'nobody' | 'any'

/** Ask it about what a card counts as, and the answer is never `any`. */
export const SIDE: { [R in Role]: R extends Counted ? Exclude<Side, 'any'> : 'any' } = {
  monster: 'monster', superfan: 'monster',
  leaver: 'nobody',
  copycat: 'any',
  pair: 'crew', psychic: 'crew', thief: 'crew', tech: 'crew', chief: 'crew', guard: 'crew', dragger: 'crew', crew: 'crew',
}

/**
 * What a card counts as, for its side, how it wins and the Safety Officer's rule: itself, but for the Copycat. That one
 * counts as the card it copied, whoever holds it by now, or as Regular Crew when it was dealt to a vat and copied nobody.
 */
export const countsAs = (card: Role, copied: Counted | null | undefined): Counted => (card === 'copycat' ? copied ?? 'crew' : card)

const CREW_GOAL = 'Get a Monster thrown out. If every Monster is in the vats, throw out nobody.'

/** Words shown on screen. `goal` is one line on how this card wins; `power` is one line for the TV's list. */
export const CARD: Record<Role, { name: string; power: string; goal: string }> = {
  monster: { name: 'The Monster', power: 'Knows the other Monsters. Alone? Sees a vat.', goal: 'Don’t let a Monster go out of the airlock.' },
  superfan: { name: 'The Superfan', power: 'Knows who the Monsters are. Adores them.', goal: 'Protect the Monsters. Get thrown out for them if you must.' },
  leaver: { name: 'The Quitter', power: 'Wins by going out. Crew still need a Monster.', goal: 'Go out of the airlock. Nothing else counts.' },
  copycat: { name: 'The Copycat', power: 'Copies a player’s card, and counts as it.', goal: 'Win the way the card you copy wins.' },
  pair: { name: 'The Clone', power: 'Told who the other one is, if anyone is.', goal: CREW_GOAL },
  psychic: { name: 'The Psychic', power: 'Looks at one player’s card, or two vats.', goal: CREW_GOAL },
  thief: { name: 'The Brain Thief', power: 'Swaps with a player, then sees the new card.', goal: CREW_GOAL },
  tech: { name: 'The Swap Tech', power: 'Swaps two other players’ cards, blind.', goal: CREW_GOAL },
  chief: { name: 'The Chief', power: 'Swaps their own card with a vat, blind.', goal: CREW_GOAL },
  guard: { name: 'The Night Guard', power: 'Checks their own card just before dawn.', goal: CREW_GOAL },
  dragger: { name: 'The Safety Officer', power: 'Goes out? So does whoever they voted for.', goal: `${CREW_GOAL} If this card goes out, so does whoever you voted for.` },
  crew: { name: 'Regular Crew', power: 'Sleeps through everything.', goal: CREW_GOAL },
}
/** "Monster", for use in the middle of a sentence. */
export const bare = (r: Role): string => CARD[r].name.replace(/^The /, '')

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 10
export const VATS = 3
