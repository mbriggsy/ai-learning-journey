import { describe, expect, it } from 'vitest';
import { auditTalk } from '../../../scripts/bots/audit';
import { bluffer, plain, wild } from '../../../scripts/bots/rivals';
import { playGame } from '../../../scripts/bots/table';
import { brain } from '../../../src/server/bots/brain/index';
import type { TalkMoment } from '../../../src/server/bots/types';

// The engine throws on any illegal move, so finishing is the legality test.
// `npx tsx scripts/bots/check.ts` runs the same thing over 200 games a size.
// 200 games in all, fewer at the big tables, where each one takes longer.
describe.each([[5, 50], [6, 50], [7, 40], [8, 30], [9, 15], [10, 15]])('full games at %i players', (seats, games) => {
  it('finishes, legally, with every claim possible and every reason true', () => {
    const wrong: string[] = [];
    const moments = new Set<TalkMoment['kind']>();
    const acts = new Map<string, number>();
    let finished = 0;
    for (let g = 0; g < games; g++) {
      // Most tables are all ours. Some seat strangers who say and do odd things.
      const guest = [null, null, wild, plain, bluffer][g % 5];
      playGame({
        seats, seed: 9000 + seats * 100 + g, talk: 'full', hush: g % 4 === 3 ? 0.4 : 0,
        brainFor: (_, seat) => (guest && seat % 3 === 0 ? guest : brain),
        onTalk: (view, moment, said) => {
          moments.add(moment.kind);
          for (const s of said) acts.set(s.act, (acts.get(s.act) ?? 0) + 1);
          wrong.push(...auditTalk(view, moment, said).map((w) => `${moment.kind}: ${w}`));
        },
        onEnd: () => { finished++; },
      });
    }
    expect(wrong).toEqual([]);
    expect(finished).toBe(games);
    for (const act of ['claim', 'accuse', 'vouch', 'back', 'needle', 'defend-self', 'nominate', 'react-good', 'react-bad', 'confess']) {
      expect(acts.get(act) ?? 0, act).toBeGreaterThan(0);
    }
    expect(moments.size).toBe(9);
  }, 30_000);
});
