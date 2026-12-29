/**
 * Table talk: what players say out loud at a table with AI players.
 *
 * Shared by the server, the TV and the phones. It travels in its own message
 * (`table-talk`), never in `GameState.events`: the engine clears events on
 * every dispatch, so speech stored there would vanish on the next vote.
 */

import type { PolicyType } from './types';

export type Count2 = 0 | 1 | 2;
export type Count3 = 0 | 1 | 2 | 3;

/** Something a player asserts. It may be a lie. */
export type Claim =
  /** Mayor: "I drew `corrupt` corrupt cards of 3, and handed over `gave` corrupt of 2." */
  | { kind: 'drew'; corrupt: Count3; gave: Count2 }
  /** Commissioner: "I was handed `corrupt` corrupt cards of 2." */
  | { kind: 'handed'; corrupt: Count2 }
  /** Mayor after an investigation: "I checked them, and they're ..." */
  | { kind: 'checked'; targetId: string; says: 'citizen' | 'mob' }
  /** Mayor after a policy peek: "The next three hold `corrupt` corrupt cards." */
  | { kind: 'peeked'; corrupt: Count3 }
  | { kind: 'accuse'; targetId: string }
  | { kind: 'vouch'; targetId: string }
  /** Asked, and chose not to answer. */
  | { kind: 'silent' };

export type AskKind = 'drew' | 'handed' | 'checked' | 'peeked';

/** One line at the table, in the order it was said. */
export interface TalkLine {
  /** Rises by 1 within a game. Clients use it to show each line once. */
  id: number;
  round: number;
  speakerId: string;
  /** What the TV shows. For a human it is written from the claim they tapped. */
  text: string;
  claim: Claim | null;
  /** The player this line is about, if any. */
  aboutId: string | null;
  isAI: boolean;
  /** How long the TV holds this line, in ms. */
  holdMs: number;
}

/** A question put to one human, answered from their phone. */
export interface TalkAsk {
  id: string;
  kind: AskKind;
  round: number;
  /** Every answer the public facts allow, truth and lies alike. */
  options: Claim[];
}

/** Payload of the `table-talk` message. Sent only at tables with AI players. */
export interface TableTalkState {
  /** Changes with every new game, so clients drop the last game's lines. */
  gameKey: string;
  /** The whole game so far (cumulative, not a delta). */
  lines: TalkLine[];
  /** Questions waiting for THIS player. Always empty for the TV. */
  asks: TalkAsk[];
  /** May THIS player point a finger or vouch right now? Always false for the TV. */
  canSpeak: boolean;
  /** People the table is waiting to hear from. Only the TV gets this. */
  asking?: { playerId: string; kind: AskKind; round: number }[];
}

/** What a government may claim, given only the policy everyone saw enacted. */
export function possibleClaims(kind: 'drew' | 'handed', enacted: PolicyType): Claim[] {
  const out: Claim[] = [];
  const counts: Count2[] = enacted === 'bad' ? [2, 1] : [1, 0];
  if (kind === 'handed') {
    for (const corrupt of counts) out.push({ kind, corrupt });
    return out;
  }
  for (const gave of counts) {
    // The Mayor discarded one card: corrupt drawn is what was handed over, or one more.
    out.push({ kind, corrupt: (gave + 1) as Count3, gave });
    out.push({ kind, corrupt: gave, gave });
  }
  return out;
}

export function sameClaim(a: Claim, b: Claim): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case 'drew': return a.corrupt === (b as typeof a).corrupt && a.gave === (b as typeof a).gave;
    case 'handed':
    case 'peeked': return a.corrupt === (b as typeof a).corrupt;
    case 'checked': return a.targetId === (b as typeof a).targetId && a.says === (b as typeof a).says;
    case 'accuse':
    case 'vouch': return a.targetId === (b as typeof a).targetId;
    case 'silent': return true;
  }
}
