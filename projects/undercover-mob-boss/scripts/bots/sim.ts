/**
 * Bots against bots, many games, on the real rules.
 *
 *   npx tsx scripts/bots/sim.ts [games per size] [first seed] [citizens] [mob] [sizes] [talk]
 *
 * Citizens and mob are each one of: brain, plain, bluffer, wild, or a .json
 * file of changed tuning numbers.
 * Example: npx tsx scripts/bots/sim.ts 500 1 brain plain 5,6,7
 */

import { playerNamed } from './player';
import { playGame, type Setup } from './table';

/** 95% Wilson interval, in percent. */
export function interval(wins: number, games: number): [number, number] {
  const z = 1.96;
  const p = wins / games;
  const mid = (p + (z * z) / (2 * games)) / (1 + (z * z) / games);
  const half = (z * Math.sqrt((p * (1 - p)) / games + (z * z) / (4 * games * games))) / (1 + (z * z) / games);
  return [100 * (mid - half), 100 * (mid + half)];
}

const [games = '300', first = '1', citizens = 'brain', mob = 'brain', sizes = '5,6,7,8,9,10', talk = 'claims'] = process.argv.slice(2);

const chairs = { citizen: playerNamed(citizens), mob: playerNamed(mob) };

let allWins = 0;
let all = 0;
for (const seats of sizes.split(',').map(Number)) {
  let wins = 0;
  let rounds = 0;
  let decisions = 0;
  const reasons = new Map<string, number>();
  const started = performance.now();
  for (let i = 0; i < Number(games); i++) {
    const result = playGame({
      seats,
      seed: Number(first) + i,
      talk: talk as Setup['talk'],
      brainFor: (side) => chairs[side],
    });
    if (result.winner === 'citizens') wins++;
    rounds += result.rounds;
    decisions += result.decisions;
    reasons.set(result.reason, (reasons.get(result.reason) ?? 0) + 1);
  }
  const n = Number(games);
  const [lo, hi] = interval(wins, n);
  const how = [...reasons].sort().map(([r, c]) => `${r.split(' ').slice(0, 3).join(' ')} ${Math.round((100 * c) / n)}%`).join(', ');
  console.log(
    `${seats} players: citizens win ${((100 * wins) / n).toFixed(1)}% [${lo.toFixed(1)}, ${hi.toFixed(1)}]  ` +
    `rounds ${(rounds / n).toFixed(1)}  (${how})  ${((performance.now() - started) / decisions).toFixed(2)} ms/move`,
  );
  allWins += wins;
  all += n;
}
const [lo, hi] = interval(allWins, all);
console.log(`All: ${((100 * allWins) / all).toFixed(1)}% [${lo.toFixed(1)}, ${hi.toFixed(1)}] over ${all} games, ${citizens} citizens against ${mob} mob`);
