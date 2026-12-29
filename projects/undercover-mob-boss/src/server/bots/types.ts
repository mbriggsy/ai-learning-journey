/**
 * AI players: the contract between the brain, the voice and the room.
 *
 * THE RULE: nothing in this folder may read `GameState`. A bot sees only what a
 * person in that chair could see: `projectStateForPlayer`, `getPrivateData`, the
 * public record and its own memory. The room builds those and hands them over.
 *
 * No module-level state either. Several bots and several rooms share a process.
 */

import type { ExecutivePower, GameAction, PolicyType } from '../../shared/types';
import type { PlayerState, PrivateData } from '../../shared/protocol';
import type { Claim } from '../../shared/table-talk';

// ── What the whole table saw ───────────────────────────────────────

export interface RoundRecord {
  round: number;
  mayorId: string;
  nomineeId: string | null;
  votes: Record<string, 'approve' | 'block'> | null;
  passed: boolean | null;
  /** Enacted by the government (not by a chaos auto-enact). */
  enacted: PolicyType | null;
  /** Enacted automatically after three failed votes. */
  autoEnacted: PolicyType | null;
  vetoProposed: boolean;
  vetoed: boolean;
  power: ExecutivePower | null;
  powerTargetId: string | null;
  /** The deck was reshuffled before this round's draw. */
  reshuffled: boolean;
}

export interface SaidClaim {
  round: number;
  speakerId: string;
  claim: Claim;
}

export interface TableRecord {
  /** Every seat, in turn order. */
  seats: { id: string; name: string }[];
  rounds: RoundRecord[];
  claims: SaidClaim[];
  /** Elected Commissioner after 3 corrupt policies and the game went on: not the Boss. */
  clearedIds: string[];
  /** In order. If the game went on, none of them was the Boss. */
  executedIds: string[];
}

// ── What one bot knows privately ───────────────────────────────────

export interface OwnMemory {
  /** Hands this bot held: as Mayor it saw 3 cards, as Commissioner 2. */
  hands: { round: number; as: 'mayor' | 'commissioner'; saw: PolicyType[]; discarded: PolicyType | null }[];
  checks: { round: number; targetId: string; result: 'citizen' | 'mob' }[];
  peeks: { round: number; cards: PolicyType[] }[];
}

export interface BotView {
  meId: string;
  /** Per bot, per game. All of a bot's randomness derives from this and the situation. */
  seed: number;
  state: PlayerState;
  priv: PrivateData;
  record: TableRecord;
  own: OwnMemory;
}

// ── What a bot wants to say ────────────────────────────────────────

/** Why. Every reason must be checkable against the public record (`reasonHolds`). */
export type Reason =
  /** That government enacted a corrupt policy. */
  | { kind: 'enacted-corrupt'; round: number }
  | { kind: 'enacted-virtuous'; round: number }
  /** Mayor and Commissioner told stories that can't both be true. */
  | { kind: 'claims-clash'; round: number }
  /** `playerId` voted for the government of `round`, which then enacted corrupt. */
  | { kind: 'approved-corrupt'; round: number; playerId: string }
  /** `playerId` nominated `nomineeId`, who already had a corrupt policy on their hands. */
  | { kind: 'nominated-dirty'; round: number; playerId: string; nomineeId: string }
  /** `byId` said out loud that they checked `targetId`. */
  | { kind: 'checked-by'; round: number; byId: string; targetId: string; says: 'citizen' | 'mob' }
  /** `playerId` was asked about their cards and wouldn't answer. */
  | { kind: 'stayed-silent'; round: number; playerId: string }
  /** `playerId` accused `targetId` earlier. */
  | { kind: 'accused-by'; round: number; playerId: string; targetId: string };

export type SpeechAct =
  /** Answer the question about my cards, my check or my peek. Carries a claim. */
  | 'claim'
  | 'accuse'
  | 'vouch'
  /** Answer someone who accused me. */
  | 'defend-self'
  /** Side with `targetId` in an argument. */
  | 'back'
  | 'needle'
  | 'react-good'
  | 'react-bad'
  /** Say who I'm nominating, and why. */
  | 'nominate'
  /** Last words when executed. */
  | 'last-words'
  /** After the game is over and roles are up: own up to it, or gloat. */
  | 'confess';

export interface SpeechIntent {
  act: SpeechAct;
  speakerId: string;
  targetId: string | null;
  claim: Claim | null;
  reason: Reason | null;
  /** 0 to 1. The room lets the most urgent speak and drops the rest. */
  urgency: number;
}

export type TalkMoment =
  /** This bot was asked about its hand, check or peek. Return one 'claim'. */
  | { kind: 'asked'; ask: 'drew' | 'handed' | 'checked' | 'peeked'; round: number }
  | { kind: 'policy-enacted'; round: number }
  /** The government has said its piece (or wouldn't). Time to argue. */
  | { kind: 'claims-in'; round: number }
  | { kind: 'nominated'; round: number }
  | { kind: 'election-failed'; round: number }
  /** Someone just accused, vouched for, or cleared someone. */
  | { kind: 'heard'; said: SaidClaim }
  | { kind: 'power-used'; round: number }
  | { kind: 'executed'; targetId: string }
  | { kind: 'game-over' };

// ── Personalities ──────────────────────────────────────────────────

/** Style only. It must never depend on role, and never tell the table anything. */
export interface Persona {
  id: string;
  /** At most 7 characters: the game's name limit. */
  name: string;
  /** Shown in the lobby, e.g. "Never lost a bet he told you about". */
  tagline: string;
  /** 0 to 1: how readily this one speaks up. */
  chatty: number;
  /** 0 to 1: how readily this one accuses. */
  hotHeaded: number;
  /** 0 to 1: how much they like risky votes. */
  nerve: number;
}

// ── Function signatures each part provides ─────────────────────────

/** brain/index.ts */
export interface Brain {
  /** The action this bot takes now. Only called when `view.state.isMyTurn`. */
  decideAction(view: BotView, persona: Persona): GameAction;
  /** What this bot would like to say now. Empty = nothing. Must not assume it gets said. */
  decideTalk(view: BotView, moment: TalkMoment, persona: Persona): SpeechIntent[];
}

/** voice/index.ts */
export interface Voice {
  cast: readonly Persona[];
  /** Put an intent into this persona's words. `used` holds every line already said this game. */
  speak(intent: SpeechIntent, persona: Persona, record: TableRecord, used: ReadonlySet<string>, seed: number): string;
  /** The line shown on the TV when a human taps a claim. */
  humanLine(claim: Claim, speakerName: string, record: TableRecord): string;
}
