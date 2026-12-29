/**
 * The voice: turns what an AI player wants to say into how that character says it.
 *
 * It is never told the speaker's role, so the wording can't give one away.
 */

import type { Claim } from '../../../shared/table-talk';
import type { SpeechAct, TableRecord, Voice } from '../types';
import { cast, scripts } from './cast';
import type { PoolKey, Script } from './lines';
import { shared } from './shared';
import { numberWord, readSituation, type Slots } from './situation';

const SLOT = /\{(\w+)\}/g;

interface Candidate { template: string; text: string; weight: number }

/** These single someone out, so if there is a someone, the line has to say who. */
const NAMES_THE_TARGET: readonly SpeechAct[] = ['accuse', 'vouch', 'back', 'needle', 'nominate'];

/** Every line in these pools whose blanks can all be filled. */
function candidates(script: Script, keys: PoolKey[], slots: Slots, mustName: boolean): Candidate[] {
  return keys.flatMap((key, i) => script[key].flatMap((template) => {
    if (mustName && !template.includes('{T}')) return [];
    const text = fill(template, slots);
    // Pools after the first fit this exact moment, so they come up twice as often.
    return text === null ? [] : [{ template, text, weight: i === 0 ? 1 : 2 }];
  }));
}

function fill(template: string, slots: Slots): string | null {
  let whole = true;
  const text = template.replace(SLOT, (_, name: string) => {
    if (slots[name] === undefined) whole = false;
    return slots[name] ?? '';
  });
  if (!whole) return null;
  // Only a number word can need this: "four of us voted for it."
  return /^\{[AK]\}/.test(template) ? text[0].toUpperCase() + text.slice(1) : text;
}

/** The same joke with a different name in it is still the same joke. */
function alreadyTold(template: string, used: readonly string[]): boolean {
  const pattern = template.split(/\{\w+\}/)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('.+?');
  const told = new RegExp(`^${pattern}$`, 'i');
  return used.some((line) => told.test(line));
}

/** FNV-1a, then a mixing step, so neighbouring seeds don't pick neighbouring lines. */
function roll(seed: number, salt: string): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < salt.length; i++) h = Math.imul(h ^ salt.charCodeAt(i), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
}

function pick(from: Candidate[], at: number): string {
  let left = at * from.reduce((sum, c) => sum + c.weight, 0);
  for (const c of from) {
    left -= c.weight;
    if (left < 0) return c.text;
  }
  return from[from.length - 1].text;
}

const speak: Voice['speak'] = (intent, persona, record, used, seed) => {
  const { tiers, slots } = readSituation(intent, record);
  const own = scripts[persona.id] ?? shared;
  const mustName = slots.T !== undefined && NAMES_THE_TARGET.includes(intent.act);
  // A plain line with the fact in it beats a colourful one without, so the
  // shared pool for this exact situation comes before the persona's general one.
  const pools = tiers.flatMap((keys) => [own, shared].map((script) => candidates(script, keys, slots, mustName)))
    .filter((pool) => pool.length > 0);

  const told = [...used];
  const at = roll(seed, `${persona.id}|${intent.act}|${intent.reason?.kind}|${slots.r}|${used.size}`);
  for (const fresh of [
    (c: Candidate) => !alreadyTold(c.template, told),
    (c: Candidate) => !used.has(c.text),
    () => true,
  ]) {
    for (const pool of pools) {
      const open = pool.filter(fresh);
      if (open.length > 0) return pick(open, at);
    }
  }
  // Unreachable while the shared pools keep a line with no blanks for every act.
  return intent.claim ? humanLine(intent.claim, persona.name, record) : 'No comment.';
};

const humanLine: Voice['humanLine'] = (claim: Claim, _speakerName: string, record: TableRecord) => {
  const name = 'targetId' in claim
    ? record.seats.find((s) => s.id === claim.targetId)?.name ?? 'that player'
    : '';
  switch (claim.kind) {
    case 'drew': {
      // The confession worth hearing: there was a virtuous card, and it never left their hand.
      if (claim.corrupt === 2 && claim.gave === 2) return 'I drew two corrupt and one virtuous, and I held back the virtuous one.';
      const drew = claim.corrupt === 0 ? 'no corrupt cards' : `${numberWord(claim.corrupt)} corrupt`;
      const gave = ['two virtuous', 'one of each', 'two corrupt'][claim.gave];
      return `I drew ${drew} and handed over ${gave}.`;
    }
    case 'handed':
      return `I was handed ${['two virtuous cards', 'one corrupt and one virtuous', 'two corrupt cards'][claim.corrupt]}.`;
    case 'checked':
      return `I checked ${name}. ${claim.says === 'mob' ? 'Mob' : 'Citizen'}.`;
    case 'peeked':
      if (claim.corrupt === 0) return 'The next three cards are all virtuous.';
      if (claim.corrupt === 3) return 'The next three cards are all corrupt.';
      return `The next three cards: ${numberWord(claim.corrupt)} corrupt, ${numberWord(3 - claim.corrupt)} virtuous.`;
    case 'accuse': return `I think ${name} is mob.`;
    case 'vouch': return `I trust ${name}.`;
    case 'silent': return "I'd rather not say.";
  }
};

export const voice: Voice = { cast, speak, humanLine };
