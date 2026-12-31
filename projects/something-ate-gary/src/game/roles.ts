export const ROLES = ['monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'] as const
export type Role = (typeof ROLES)[number]
export type Side = 'monster' | 'crew'

export const SIDE: Record<Role, Side> = {
  monster: 'monster', superfan: 'monster',
  psychic: 'crew', thief: 'crew', tech: 'crew', chief: 'crew', guard: 'crew', crew: 'crew',
}

const CREW_GOAL = 'Get a Monster thrown out. If every Monster is in the vats, throw out nobody.'

/** Words shown on screen. `goal` is one line on how this card wins; `power` is one line for the TV's list. */
export const CARD: Record<Role, { name: string; power: string; goal: string }> = {
  monster: { name: 'The Monster', power: 'Ate Gary. Knows the other Monsters.', goal: 'Don’t let a Monster go out of the airlock.' },
  superfan: { name: 'The Superfan', power: 'Knows who the Monsters are. Adores them.', goal: 'Protect the Monsters. Get thrown out for them if you must.' },
  psychic: { name: 'The Psychic', power: 'Looks at one player’s card, or two vats.', goal: CREW_GOAL },
  thief: { name: 'The Brain Thief', power: 'Swaps with a player, then sees the new card.', goal: CREW_GOAL },
  tech: { name: 'The Swap Tech', power: 'Swaps two other players’ cards, blind.', goal: CREW_GOAL },
  chief: { name: 'The Chief', power: 'Swaps their own card with a vat, blind.', goal: CREW_GOAL },
  guard: { name: 'The Night Guard', power: 'Checks their own card just before dawn.', goal: CREW_GOAL },
  crew: { name: 'Regular Crew', power: 'Sleeps through everything.', goal: CREW_GOAL },
}

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 10
export const VATS = 3
