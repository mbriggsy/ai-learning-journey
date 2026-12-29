/**
 * What the phone knows about table talk: the words for every claim, and a
 * private memory of the cards this player really saw.
 *
 * No DOM here, and nothing here reads a role. An ask must look the same on a
 * citizen's phone and a mobster's.
 */

import type { PlayerState, PrivateData } from '../../shared/protocol';
import type { PolicyCard, PolicyType } from '../../shared/types';
import { sameClaim } from '../../shared/table-talk';
import type { Claim, Count2, Count3, TableTalkState, TalkAsk } from '../../shared/table-talk';

// ── Memory of what this player really saw ──────────────────────────

/**
 * The server stops sending cards the moment they're played, but the question
 * about them comes afterwards. So the phone keeps its own note.
 */
export interface TalkMemory {
  /** Null until the first `table-talk` message names the game. */
  gameKey: string | null;
  /** By round. `gave` is null if we never saw which card was discarded. */
  mayor: Record<number, { corrupt: Count3; gave: Count2 | null }>;
  /** By round: corrupt cards of 2. */
  commissioner: Record<number, Count2>;
  /** By round: corrupt cards of 3. */
  peeks: Record<number, Count3>;
  /** By player id. */
  checks: Record<string, 'citizen' | 'mob'>;
}

export function emptyMemory(gameKey: string | null = null): TalkMemory {
  return { gameKey, mayor: {}, commissioner: {}, peeks: {}, checks: {} };
}

/** Survives a reload; anything unreadable starts a fresh note. */
export function parseMemory(raw: string | null): TalkMemory {
  if (!raw) return emptyMemory();
  try {
    return { ...emptyMemory(), ...(JSON.parse(raw) as Partial<TalkMemory>) };
  } catch {
    return emptyMemory();
  }
}

const countCorrupt = (cards: PolicyCard[]): number => cards.filter((c) => c.type === 'bad').length;

export function hasAIPlayers(players: { isAI?: true }[]): boolean {
  return players.some((p) => p.isAI);
}

/** Note down whatever private data is on the phone right now. */
export function remember(memory: TalkMemory, round: number, priv: PrivateData): TalkMemory {
  const next: TalkMemory = {
    ...memory,
    mayor: { ...memory.mayor },
    commissioner: { ...memory.commissioner },
    peeks: { ...memory.peeks },
    checks: { ...memory.checks },
  };
  if (priv.mayorCards?.length === 3) {
    // The same hand can arrive twice (a reconnect); don't lose a noted discard.
    const corrupt = countCorrupt(priv.mayorCards) as Count3;
    const known = memory.mayor[round];
    next.mayor[round] = { corrupt, gave: known?.corrupt === corrupt ? known.gave : null };
  }
  if (priv.commissionerCards?.length === 2) {
    next.commissioner[round] = countCorrupt(priv.commissionerCards) as Count2;
  }
  if (priv.peekCards?.length === 3) {
    next.peeks[round] = countCorrupt(priv.peekCards) as Count3;
  }
  if (priv.investigationResult) {
    next.checks[priv.investigationResult.targetId] = priv.investigationResult.result;
  }
  return next;
}

/** The Mayor's discard is only ever known on this phone, at the tap. */
export function rememberDiscard(memory: TalkMemory, round: number, discarded: PolicyType): TalkMemory {
  const hand = memory.mayor[round];
  if (!hand) return memory;
  const gave = (discarded === 'bad' ? hand.corrupt - 1 : hand.corrupt) as Count2;
  return { ...memory, mayor: { ...memory.mayor, [round]: { ...hand, gave } } };
}

// ── The truth, for this player's eyes ──────────────────────────────

/** The option that matches what really happened, or null if we can't be sure. */
export function trueOption(ask: TalkAsk, memory: TalkMemory): Claim | null {
  const fits = ask.options.filter((option) => {
    switch (option.kind) {
      case 'drew': {
        const hand = memory.mayor[ask.round];
        return hand !== undefined && option.corrupt === hand.corrupt
          && (hand.gave === null || option.gave === hand.gave);
      }
      case 'handed': return option.corrupt === memory.commissioner[ask.round];
      case 'peeked': return option.corrupt === memory.peeks[ask.round];
      case 'checked': return option.says === memory.checks[option.targetId];
      default: return false;
    }
  });
  return fits.length === 1 ? fits[0] : null;
}

/** One plain line saying what this player really saw. Null if the phone has no note of it. */
export function whatYouSaw(ask: TalkAsk, memory: TalkMemory, nameOf: (id: string) => string): string | null {
  switch (ask.kind) {
    case 'drew': {
      const hand = memory.mayor[ask.round];
      if (!hand) return null;
      const drew = `You drew ${ofThree(hand.corrupt)}`;
      // Three of a kind left no choice, so there's nothing to add.
      const chose = hand.gave !== null && hand.corrupt !== 0 && hand.corrupt !== 3;
      return chose ? `${drew}, and handed over ${ofTwo(hand.gave!)}.` : `${drew}.`;
    }
    case 'handed': {
      const corrupt = memory.commissioner[ask.round];
      return corrupt === undefined ? null : `You were handed ${ofTwo(corrupt)}.`;
    }
    case 'peeked': {
      const corrupt = memory.peeks[ask.round];
      return corrupt === undefined ? null : `You saw ${ofThree(corrupt)}.`;
    }
    case 'checked': {
      const targetId = checkedTarget(ask);
      const result = targetId ? memory.checks[targetId] : undefined;
      if (!targetId || !result) return null;
      return result === 'citizen'
        ? `${nameOf(targetId)} is a citizen.`
        : `${nameOf(targetId)} is with the mob.`;
    }
  }
}

// ── Words ──────────────────────────────────────────────────────────

function ofThree(corrupt: Count3): string {
  return ['3 virtuous', '1 corrupt and 2 virtuous', '2 corrupt and 1 virtuous', '3 corrupt'][corrupt];
}

function ofTwo(corrupt: Count2): string {
  return ['2 virtuous', 'one of each', '2 corrupt'][corrupt];
}

export interface ClaimWords {
  /** The claim itself. */
  say: string;
  /** What they did about it, in smaller type. */
  then: string | null;
}

/** An option as a sentence. `ask` tells us which policy the table saw enacted. */
export function claimWords(claim: Claim, ask: TalkAsk, nameOf: (id: string) => string): ClaimWords {
  switch (claim.kind) {
    case 'drew':
      return { say: `I drew ${ofThree(claim.corrupt)}.`, then: whatTheMayorDid(claim.corrupt, claim.gave) };
    case 'handed':
      return { say: `I was handed ${ofTwo(claim.corrupt)}.`, then: whatTheCommissionerDid(claim.corrupt, ask) };
    case 'checked':
      return claim.says === 'citizen'
        ? { say: `${nameOf(claim.targetId)} is a citizen.`, then: 'I checked. They\u2019re clean.' }
        : { say: `${nameOf(claim.targetId)} is with the mob.`, then: 'I checked. Don\u2019t trust them.' };
    case 'peeked':
      return { say: `The next three: ${ofThree(claim.corrupt)}.`, then: null };
    case 'accuse':
      return { say: `I don\u2019t trust ${nameOf(claim.targetId)}.`, then: null };
    case 'vouch':
      return { say: `${nameOf(claim.targetId)} is clean.`, then: null };
    case 'silent':
      return { say: 'Say nothing', then: null };
  }
}

function whatTheMayorDid(corrupt: Count3, gave: Count2): string {
  if (corrupt === 3) return 'Had no choice.';
  if (corrupt === 0) return 'Couldn\u2019t go wrong.';
  if (corrupt === 2) {
    return gave === 2 ? 'I held back the virtuous one.' : 'I handed over one of each.';
  }
  return gave === 1 ? 'I handed over one of each.' : 'I handed over 2 virtuous.';
}

function whatTheCommissionerDid(corrupt: Count2, ask: TalkAsk): string | null {
  if (corrupt === 2) return 'Had no choice.';
  if (corrupt === 0) return 'Couldn\u2019t go wrong.';
  // One of each: which one they enacted is public, and the other options give it away.
  const handed = (n: Count2): boolean => ask.options.some((o) => o.kind === 'handed' && o.corrupt === n);
  if (handed(2) === handed(0)) return null;
  return handed(2) ? 'I enacted the corrupt one.' : 'I enacted the virtuous one.';
}

/** The public reason this question is being asked. Safe for a neighbour to read. */
export function askReason(ask: TalkAsk, nameOf: (id: string) => string): string {
  switch (ask.kind) {
    case 'drew': return `Round ${ask.round} \u00B7 You were Mayor`;
    case 'handed': return `Round ${ask.round} \u00B7 You were Commissioner`;
    case 'peeked': return `Round ${ask.round} \u00B7 You saw the next three`;
    case 'checked': {
      const targetId = checkedTarget(ask);
      return targetId ? `Round ${ask.round} \u00B7 You checked ${nameOf(targetId)}` : `Round ${ask.round} \u00B7 You checked someone`;
    }
  }
}

function checkedTarget(ask: TalkAsk): string | null {
  const option = ask.options.find((o) => o.kind === 'checked');
  return option?.kind === 'checked' ? option.targetId : null;
}

// ── The whole panel, as data ───────────────────────────────────────

export interface AskOption extends ClaimWords {
  claim: Claim;
  isTruth: boolean;
}

export interface AskPanel {
  askId: string;
  reason: string;
  saw: string | null;
  options: AskOption[];
}

export function askPanel(ask: TalkAsk, memory: TalkMemory, players: PlayerState['players']): AskPanel {
  const nameOf = (id: string): string => players.find((p) => p.id === id)?.name ?? 'Someone';
  const truth = trueOption(ask, memory);
  const claims: Claim[] = [...ask.options.filter((o) => o.kind !== 'silent'), { kind: 'silent' }];
  return {
    askId: ask.id,
    reason: askReason(ask, nameOf),
    saw: whatYouSaw(ask, memory, nameOf),
    options: claims.map((claim) => ({
      claim,
      ...claimWords(claim, ask, nameOf),
      isTruth: truth !== null && sameClaim(claim, truth),
    })),
  };
}

/** The last thing anyone said, for a player who missed it on the TV. */
export function latestLine(
  talk: TableTalkState | null,
  players: PlayerState['players'],
): { id: number; who: string; text: string } | null {
  const line = talk?.lines.at(-1);
  if (!line) return null;
  return { id: line.id, who: players.find((p) => p.id === line.speakerId)?.name ?? '', text: line.text };
}
