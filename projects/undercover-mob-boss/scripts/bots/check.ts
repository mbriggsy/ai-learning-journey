/**
 * Every rule a bot must never break, over many full games with full table talk:
 * legal moves only, claims the public facts allow, reasons the table really saw.
 *
 *   npx tsx scripts/bots/check.ts [games per size] [first seed] [sizes]
 */

import { brain } from '../../src/server/bots/brain/index';
import { auditTalk } from './audit';
import { bluffer, plain, wild } from './rivals';
import { playGame } from './table';

const [games = '200', first = '50000', sizes = '5,6,7,8,9,10'] = process.argv.slice(2);
let bad = 0;
for (const seats of sizes.split(',').map(Number)) {
  const wrong = new Map<string, number>();
  let moves = 0;
  let lines = 0;
  let reasons = 0;
  for (let g = 0; g < Number(games); g++) {
    const guest = [null, null, wild, plain, bluffer][g % 5];
    try {
      const result = playGame({
        seats, seed: Number(first) + g, talk: 'full', hush: g % 4 === 3 ? 0.4 : 0,
        brainFor: (_, seat) => (guest && seat % 3 === 0 ? guest : brain),
        onTalk: (view, moment, said) => {
          lines += said.length;
          reasons += said.filter((s) => s.reason).length;
          for (const w of auditTalk(view, moment, said)) wrong.set(w, (wrong.get(w) ?? 0) + 1);
        },
      });
      moves += result.decisions;
    } catch (e) {
      const why = `game ${Number(first) + g}: ${e instanceof Error ? e.message : String(e)}`;
      wrong.set(why, 1);
    }
  }
  bad += wrong.size;
  console.log(`${seats} players: ${games} games, ${moves} legal moves, ${lines} lines offered, ${reasons} reasons checked, ${wrong.size} kinds of mistake`);
  for (const [why, n] of wrong) console.log(`   ${why} (${n})`);
}
process.exitCode = bad > 0 ? 1 : 0;
