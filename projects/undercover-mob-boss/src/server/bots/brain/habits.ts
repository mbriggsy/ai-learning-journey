/**
 * How the brain expects people to behave, by role. These are the likelihoods
 * behind every suspicion, and they are what a person could work out from
 * playing a few evenings, not anything about the players at this table.
 */

import { BOSS, CITIZEN, type RoleCode } from './worlds';

export interface Habits {
  /** Honest slips: a citizen who misclicks, misremembers, or jokes. */
  slip: number;
  /** An honest player tells the wrong story about their cards. */
  misspeak: number;
  /** Mob Mayor holding 2 corrupt of 3 hands over both. [soldier, boss] by corrupt policies so far. */
  forceBoth: [number[], number[]];
  /** Mob Commissioner handed one of each enacts the corrupt one. */
  pickCorrupt: [number[], number[]];
  /** Mob Mayor holding 1 corrupt passes it along to see what happens. */
  passSingle: number;
  /** Mob Mayor blames an honest-looking Commissioner after forcing corrupt. */
  frame: number;
  /** Mob Mayor covers for a Commissioner who chose corrupt. */
  cover: number;
  silentCitizen: number;
  silentMob: number;
  /** Yes votes: a citizen's [when a government looks average, per point it looks worse, when a third failed vote looms]. */
  yes: [number, number, number];
  /** How far mob votes lean when the government is really [clean, theirs, about to elect the Boss and win]. */
  lean: [number, number, number];
  /** Mob checker calls a citizen "mob". */
  falseCharge: number;
  /** Mob checker gives up a fellow mob member. */
  sellOut: number;
}

export const HABITS: Habits = {
  slip: 0.01,
  misspeak: 0.004,
  forceBoth: [
    [0.749, 0.822, 0.78, 0.951, 0.96, 1],
    [0.389, 0.598, 0.598, 0.877, 0.872, 1],
  ],
  pickCorrupt: [
    [0.763, 0.797, 0.66, 0.704, 0.604, 1],
    [0.158, 0.366, 0.394, 0.6, 0.8, 1],
  ],
  passSingle: 0.485,
  frame: 0.37,
  cover: 0.761,
  // Equal on purpose: plenty of people just don't like talking. When silence
  // counted as mob, quiet people were shot three times as often as anyone else.
  silentCitizen: 0.1,
  silentMob: 0.1,
  yes: [0.611, 0.467, -0.347],
  lean: [-0.043, 0.055, 0.218],
  falseCharge: 0.59,
  sellOut: 0.182,
};

/** Chance the Mayor hands over `h` corrupt, having drawn `k`. */
export function handOver(x: Habits, k: number, h: number, role: RoleCode, corruptSoFar: number): number {
  if (h < k - 1 || h > k || h > 2 || h < 0) return 0;
  if (k === 0 || k === 3) return 1;
  let keep: number;
  if (role === CITIZEN) keep = x.slip;
  else if (k === 1) keep = x.passSingle;
  else keep = x.forceBoth[role === BOSS ? 1 : 0][Math.min(corruptSoFar, 5)];
  return h === k ? keep : 1 - keep;
}

/** Chance the Commissioner enacts corrupt, having been handed `h`. */
export function enactCorrupt(x: Habits, h: number, role: RoleCode, corruptSoFar: number): number {
  if (h === 0) return 0;
  if (h === 2) return 1;
  if (role === CITIZEN) return x.slip;
  return x.pickCorrupt[role === BOSS ? 1 : 0][Math.min(corruptSoFar, 5)];
}

/** Chance of the Mayor's story, given what really happened. */
export function mayorStory(
  x: Habits,
  said: { corrupt: number; gave: number },
  k: number,
  h: number,
  corrupt: boolean,
  role: RoleCode,
): number {
  const exact = said.corrupt === k && said.gave === h ? 1 : 0;
  if (role === CITIZEN) return (1 - 4 * x.misspeak) * exact + x.misspeak;
  const at = (c: number, g: number) => (said.corrupt === c && said.gave === g ? 1 : 0);
  const mix = corrupt
    ? h === 2
      ? (1 - x.frame) * at(3, 2) + x.frame * at(2, 1)
      : x.cover * at(3, 2) + (1 - x.cover) * at(2, 1)
    : h === 1
      ? 0.85 * at(2, 1) + 0.15 * at(1, 0)
      : 0.7 * exact + 0.15 * at(1, 0) + 0.15 * at(2, 1);
  return 0.94 * mix + 0.015;
}

/** Chance of the Commissioner's story, given what really happened. */
export function commissionerStory(
  x: Habits,
  said: number,
  h: number,
  corrupt: boolean,
  role: RoleCode,
): number {
  if (role === CITIZEN) return said === h ? 1 - x.misspeak : x.misspeak;
  if (corrupt) return said === 2 ? 0.97 : 0.03;
  return said === h ? 0.85 : 0.15;
}
