// Written by sim/write-mixes.ts from sim/results/. Don't edit by hand. What the numbers mean: sim/RESULTS.md.
import type { Role } from './roles'

export interface Mix {
  cards: readonly Role[]
  /** Share of practice games the crew won, 0 to 1. */
  crew: number
  /** True when nothing at this size passed and this is only the closest. */
  exception?: boolean
}

export const MIXES: Readonly<Record<number, readonly Mix[]>> = {
  3: [
    { cards: ['monster', 'monster', 'psychic', 'thief', 'chief', 'guard'], crew: 0.589 },
    { cards: ['monster', 'monster', 'thief', 'chief', 'guard', 'crew'], crew: 0.495 },
    { cards: ['monster', 'monster', 'psychic', 'chief', 'guard', 'crew'], crew: 0.474 },
    { cards: ['monster', 'monster', 'tech', 'chief', 'guard', 'crew'], crew: 0.563 },
    { cards: ['monster', 'monster', 'psychic', 'thief', 'chief', 'crew'], crew: 0.585 },
    { cards: ['monster', 'monster', 'thief', 'tech', 'chief', 'crew'], crew: 0.586 },
  ],
  4: [
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'chief', 'guard', 'crew'], crew: 0.526 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'chief', 'guard', 'crew'], crew: 0.543 },
    { cards: ['monster', 'monster', 'monster', 'thief', 'chief', 'crew', 'crew'], crew: 0.570 },
    { cards: ['monster', 'monster', 'psychic', 'chief', 'guard', 'crew', 'crew'], crew: 0.585 },
    { cards: ['monster', 'monster', 'monster', 'psychic', 'guard', 'crew', 'crew'], crew: 0.591 },
    { cards: ['monster', 'monster', 'monster', 'psychic', 'chief', 'crew', 'crew'], crew: 0.564 },
  ],
  5: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew'], crew: 0.578 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'crew', 'crew'], crew: 0.541 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'chief', 'crew', 'crew'], crew: 0.565 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'crew', 'crew'], crew: 0.572 },
    { cards: ['monster', 'monster', 'monster', 'psychic', 'chief', 'guard', 'crew', 'crew'], crew: 0.576 },
    { cards: ['monster', 'monster', 'monster', 'tech', 'chief', 'guard', 'crew', 'crew'], crew: 0.597 },
  ],
  6: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew'], crew: 0.568 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'thief', 'chief', 'crew', 'crew'], crew: 0.592 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'tech', 'guard', 'crew', 'crew'], crew: 0.595 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew'], crew: 0.541 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'guard', 'crew', 'crew', 'crew'], crew: 0.533 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'crew', 'crew', 'crew'], crew: 0.549 },
  ],
  7: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.520 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.553 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.565 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'tech', 'guard', 'crew', 'crew', 'crew'], crew: 0.585 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew'], crew: 0.592 },
    { cards: ['monster', 'monster', 'psychic', 'thief', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.529 },
  ],
  8: [
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.526 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.492 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.578 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'crew', 'crew', 'crew', 'crew'], crew: 0.572 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'crew', 'crew', 'crew', 'crew'], crew: 0.591 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.592 },
  ],
  9: [
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.586 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.589 },
  ],
  10: [
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.548 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.564 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.578 },
  ],
}
