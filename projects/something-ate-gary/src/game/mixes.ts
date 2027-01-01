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
    { cards: ['monster', 'monster', 'tech', 'chief', 'guard', 'crew'], crew: 0.563 },
    { cards: ['monster', 'monster', 'pair', 'pair', 'psychic', 'chief'], crew: 0.541 },
    { cards: ['monster', 'monster', 'pair', 'pair', 'chief', 'dragger'], crew: 0.558 },
    { cards: ['monster', 'monster', 'leaver', 'thief', 'chief', 'dragger'], crew: 0.467 },
  ],
  4: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'chief', 'guard', 'crew'], crew: 0.543 },
    { cards: ['monster', 'monster', 'monster', 'thief', 'chief', 'crew', 'crew'], crew: 0.570 },
    { cards: ['monster', 'monster', 'monster', 'psychic', 'chief', 'crew', 'crew'], crew: 0.564 },
    { cards: ['monster', 'monster', 'superfan', 'pair', 'pair', 'psychic', 'chief'], crew: 0.581 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'chief', 'guard', 'dragger'], crew: 0.582 },
    { cards: ['monster', 'monster', 'leaver', 'tech', 'chief', 'crew', 'crew'], crew: 0.547 },
    { cards: ['monster', 'monster', 'copycat', 'pair', 'pair', 'chief', 'crew'], crew: 0.559 },
    { cards: ['monster', 'monster', 'copycat', 'thief', 'chief', 'crew', 'crew'], crew: 0.532 },
  ],
  5: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew'], crew: 0.578 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'crew', 'crew'], crew: 0.541 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'chief', 'crew', 'crew'], crew: 0.565 },
    { cards: ['monster', 'monster', 'superfan', 'pair', 'pair', 'tech', 'chief', 'guard'], crew: 0.532 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'thief', 'tech', 'chief', 'dragger'], crew: 0.549 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'psychic', 'thief', 'chief', 'dragger'], crew: 0.553 },
    { cards: ['monster', 'monster', 'copycat', 'pair', 'pair', 'chief', 'dragger', 'crew'], crew: 0.578 },
    { cards: ['monster', 'monster', 'copycat', 'tech', 'chief', 'guard', 'crew', 'crew'], crew: 0.494 },
  ],
  6: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew'], crew: 0.568 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'thief', 'chief', 'crew', 'crew'], crew: 0.592 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'tech', 'guard', 'crew', 'crew'], crew: 0.595 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'thief', 'tech', 'chief'], crew: 0.540 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'psychic', 'tech', 'chief'], crew: 0.551 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'thief', 'tech', 'chief', 'guard', 'dragger'], crew: 0.552 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'pair', 'pair', 'thief', 'tech', 'chief'], crew: 0.571 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'psychic', 'thief', 'chief', 'crew', 'crew'], crew: 0.541 },
  ],
  7: [
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.520 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.553 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.565 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'thief', 'tech', 'chief', 'guard'], crew: 0.543 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'psychic', 'tech', 'chief', 'guard'], crew: 0.580 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'leaver', 'thief', 'tech', 'chief', 'guard', 'dragger'], crew: 0.591 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'pair', 'pair', 'thief', 'tech', 'chief', 'guard'], crew: 0.571 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew'], crew: 0.502 },
  ],
  8: [
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.526 },
    { cards: ['monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.492 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.578 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'thief', 'tech', 'chief', 'guard'], crew: 0.589 },
    { cards: ['monster', 'monster', 'superfan', 'pair', 'pair', 'thief', 'chief', 'guard', 'dragger', 'crew', 'crew'], crew: 0.538 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'psychic', 'thief', 'guard', 'crew', 'crew'], crew: 0.531 },
    { cards: ['monster', 'monster', 'leaver', 'copycat', 'pair', 'pair', 'psychic', 'thief', 'guard', 'crew', 'crew'], crew: 0.554 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'psychic', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew'], crew: 0.566 },
  ],
  9: [
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.586 },
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.589 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'thief', 'tech', 'guard', 'crew', 'crew'], crew: 0.585 },
    { cards: ['monster', 'monster', 'leaver', 'pair', 'pair', 'psychic', 'thief', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.526 },
    { cards: ['monster', 'monster', 'superfan', 'pair', 'pair', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew'], crew: 0.537 },
    { cards: ['monster', 'monster', 'superfan', 'pair', 'pair', 'psychic', 'thief', 'chief', 'dragger', 'crew', 'crew', 'crew'], crew: 0.534 },
    { cards: ['monster', 'monster', 'leaver', 'copycat', 'pair', 'pair', 'psychic', 'thief', 'chief', 'crew', 'crew', 'crew'], crew: 0.530 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'psychic', 'thief', 'tech', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.540 },
  ],
  10: [
    { cards: ['monster', 'monster', 'superfan', 'psychic', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.548 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.564 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.578 },
    { cards: ['monster', 'monster', 'leaver', 'pair', 'pair', 'thief', 'tech', 'chief', 'guard', 'crew', 'crew', 'crew', 'crew'], crew: 0.508 },
    { cards: ['monster', 'monster', 'superfan', 'leaver', 'pair', 'pair', 'psychic', 'thief', 'tech', 'crew', 'crew', 'crew', 'crew'], crew: 0.511 },
    { cards: ['monster', 'monster', 'monster', 'superfan', 'psychic', 'tech', 'chief', 'dragger', 'crew', 'crew', 'crew', 'crew', 'crew'], crew: 0.590 },
    { cards: ['monster', 'monster', 'superfan', 'copycat', 'pair', 'pair', 'psychic', 'thief', 'tech', 'crew', 'crew', 'crew', 'crew'], crew: 0.535 },
  ],
}
