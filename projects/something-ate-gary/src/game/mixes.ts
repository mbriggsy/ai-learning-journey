// Stand-in until sim/ has measured the real ones (plan 001, unit 2).
import type { Role } from './roles'

export interface Mix {
  cards: readonly Role[]
  /** Share of practice games the crew won, 0 to 1. */
  crew: number
  /** True when nothing at this size passed and this is only the closest. */
  exception?: boolean
}

const POWERS: Role[] = ['superfan', 'psychic', 'thief', 'chief', 'guard', 'tech']
const standIn = (players: number): Mix => {
  const cards: Role[] = ['monster', 'monster', ...POWERS].slice(0, players + 3) as Role[]
  while (cards.length < players + 3) cards.push('crew')
  return { cards, crew: 0.5, exception: true }
}

export const MIXES: Readonly<Record<number, readonly Mix[]>> =
  Object.fromEntries([3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, [standIn(n)]]))
