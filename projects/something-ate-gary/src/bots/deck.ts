// Which card lists are dealt at a table with a machine. A table of people gets every one, whatever stands here.
import type { Role } from '../game/roles'

/** The cards machines can play. A new card must say so here, or the typecheck stops: no is a fine answer. */
export const KNOWN: Record<Role, boolean> = {
  monster: true, superfan: true, leaver: true, pair: true, psychic: true, thief: true, tech: true, chief: true, guard: true, dragger: true, crew: true,
  copycat: false,
}

/** Card lists that came out lopsided when machines played them (sim/crew.mjs). In any order. */
export const BANNED: readonly (readonly Role[])[] = []

const sorted = (cards: readonly Role[]): string => [...cards].sort().join()

export const canPlay = (cards: readonly Role[]): boolean =>
  cards.every((c) => KNOWN[c]) && !BANNED.some((b) => sorted(b) === sorted(cards))
