import { readFileSync } from 'node:fs';
import { brain } from '../../src/server/bots/brain/index';
import { makeBrain } from '../../src/server/bots/brain/make';
import { TUNING, type SizeTuning, type Tuning } from '../../src/server/bots/brain/tuning';
import type { Brain } from '../../src/server/bots/types';
import { bluffer, plain, wild } from './rivals';

const PLAYERS: Record<string, Brain> = { brain, plain, bluffer, wild };

type Change = Partial<Omit<Tuning, 'size'>> & { size?: Record<number, Partial<SizeTuning>> };

export function retuned(change: Change): Tuning {
  const size = Object.fromEntries(
    Object.entries(TUNING.size).map(([n, s]) => [n, { ...s, ...change.size?.[Number(n)] }]),
  );
  return { ...TUNING, ...change, habits: { ...TUNING.habits, ...change.habits }, size };
}

/** A player by name, or the brain with some of its numbers changed: a path to a JSON file. */
export function playerNamed(name: string): Brain {
  if (!name.endsWith('.json')) {
    if (!PLAYERS[name]) throw new Error(`No player called ${name}`);
    return PLAYERS[name];
  }
  return makeBrain(retuned(JSON.parse(readFileSync(name, 'utf8')) as Change));
}
