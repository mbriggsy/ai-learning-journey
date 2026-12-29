// What one player can work out about the card they hold now, from what their own phone told them and nothing else.
import type { Fact } from '../server/views'
import type { Role } from './roles'

export interface Knowledge { dealt: Role; learned: readonly Fact[]; players: number }

/** `role` is set when there is no doubt. `movers` are the cards that could have moved it. Both empty: the Chief's blind swap. */
export interface CardNow { role: Role | null; movers: ('thief' | 'tech')[] }

export function cardNow(mix: readonly { role: Role; count: number }[], me: Knowledge): CardNow {
  const fact = me.learned[0]
  if (fact?.type === 'guard-checks') return { role: fact.saw, movers: [] }
  if (fact?.type === 'chief-swaps') return { role: null, movers: [] }

  // Cards this player has placed: their own, and the ones they saw at other seats or in vats.
  const atSeats: Role[] = []
  const inVats: Role[] = []
  if (fact?.type === 'monsters-meet') atSeats.push(...fact.others.map((): Role => 'monster'))
  if (fact?.type === 'superfan-sees') atSeats.push(...fact.monsters.map((): Role => 'monster'))
  if (fact?.type === 'psychic-player') atSeats.push(fact.saw)
  if (fact?.type === 'thief-steals') atSeats.push(fact.got)
  if (fact?.type === 'psychic-vats') inVats.push(...fact.saw)
  if (fact?.type === 'monster-looks') inVats.push(fact.saw)
  const seatsUnseen = me.players - 1 - atSeats.length

  /** Could someone else have been dealt this card? Only a dealt card acts. */
  const dealtToOther = (role: Role): boolean => {
    if (atSeats.includes(role)) return true
    const unplaced = (mix.find((c) => c.role === role)?.count ?? 0) - [me.dealt, ...inVats].filter((r) => r === role).length
    return unplaced > 0 && seatsUnseen > 0
  }
  // The Brain Thief goes first, then the Swap Tech, who never swaps their own. Nobody else touches another player's card.
  const movers = (['thief', 'tech'] as const).filter((r) => r !== me.dealt && dealtToOther(r))
  const holding = fact?.type === 'thief-steals' ? fact.got : me.dealt
  return movers.length ? { role: null, movers } : { role: holding, movers }
}
