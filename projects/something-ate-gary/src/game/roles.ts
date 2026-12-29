export const ROLES = ['monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew'] as const
export type Role = (typeof ROLES)[number]
export type Side = 'monster' | 'crew'

export const SIDE: Record<Role, Side> = {
  monster: 'monster', superfan: 'monster',
  psychic: 'crew', thief: 'crew', tech: 'crew', chief: 'crew', guard: 'crew', crew: 'crew',
}

/** Words shown on screen. `goal` is one line on how this card wins; `power` is one line for the TV's list. */
export const CARD: Record<Role, { name: string; power: string; goal: string }> = {
  monster: { name: 'The Monster', power: 'Ate Gary. Knows the other Monsters.', goal: 'Don’t let a Monster go out of the airlock.' },
  superfan: { name: 'The Superfan', power: 'Knows who the Monsters are. Adores them.', goal: 'Protect the Monsters. Get thrown out for them if you must.' },
  psychic: { name: 'The Psychic', power: 'Looks at one player’s card, or two vats.', goal: 'Get a Monster thrown out.' },
  thief: { name: 'The Brain Thief', power: 'Swaps cards with a player and looks at the new one.', goal: 'Get a Monster thrown out, unless you just became one.' },
  tech: { name: 'The Swap Tech', power: 'Swaps two other players’ cards, blind.', goal: 'Get a Monster thrown out.' },
  chief: { name: 'The Chief', power: 'Swaps their own card with a vat, blind.', goal: 'Get a Monster thrown out. Probably. You don’t know what you are.' },
  guard: { name: 'The Night Guard', power: 'Checks their own card just before dawn.', goal: 'Get a Monster thrown out.' },
  crew: { name: 'Regular Crew', power: 'Sleeps through everything.', goal: 'Get a Monster thrown out.' },
}

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 10
export const VATS = 3
