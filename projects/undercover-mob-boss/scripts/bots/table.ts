/**
 * A full game on the real engine, with any brain in any chair.
 *
 * It uses only the public contract: views are built from the same projections
 * the room sends, and the brains never see the game state.
 */

import { createGame, dispatch, DISPLAY_SUB_PHASES } from '../../src/server/game/phases';
import { mulberry32 } from '../../src/server/game/rng';
import { getPrivateData, projectStateForHost, projectStateForPlayer } from '../../src/server/projection';
import { addClaim, newOwnMemory, newRecord, observeOwn, observeTable } from '../../src/server/bots/record';
import type {
  BotView, Brain, OwnMemory, Persona, SaidClaim, SpeechIntent, TableRecord, TalkMoment,
} from '../../src/server/bots/types';
import type { GameAction, GameState } from '../../src/shared/types';

export interface Setup {
  seats: number;
  seed: number;
  /** Who thinks for a chair, given its hidden role. Called once per chair. */
  brainFor: (role: 'citizen' | 'mob', seat: number) => Brain;
  /** 'full': claims and arguments. 'claims': only answers. 'none': a silent table. */
  talk?: 'full' | 'claims' | 'none';
  /** Chance that a chair answers "no comment" when asked, whatever its brain says. */
  hush?: number;
  personaFor?: (seat: number) => Persona;
  onAction?: (view: BotView, action: GameAction, state: GameState) => void;
  onTalk?: (view: BotView, moment: TalkMoment, intents: SpeechIntent[], state: GameState) => void;
  onEnd?: (record: TableRecord, state: GameState) => void;
}

export interface Result {
  winner: 'citizens' | 'mob';
  reason: string;
  rounds: number;
  decisions: number;
}

export function personaOf(seat: number, seed: number): Persona {
  const rng = mulberry32(seed * 31 + seat);
  return { id: `p${seat}`, name: `P${seat}`, tagline: '', chatty: rng(), hotHeaded: rng(), nerve: rng() };
}

export const viewOf = (state: GameState, meId: string, seed: number, record: TableRecord, own: OwnMemory): BotView => ({
  meId,
  seed,
  state: projectStateForPlayer(state, meId, ALL_CONNECTED),
  priv: getPrivateData(state, meId) ?? {},
  record,
  own,
});

const ALL_CONNECTED = { get: () => true } as unknown as Map<string, boolean>;

export function playGame(setup: Setup): Result {
  const rng = mulberry32(setup.seed);
  let state = createGame(Array.from({ length: setup.seats }, (_, i) => `P${i}`), rng);
  const ids = state.players.map((p) => p.id);
  const brains = state.players.map((p, i) => setup.brainFor(p.role === 'citizen' ? 'citizen' : 'mob', i));
  const personas = ids.map((_, i) => setup.personaFor?.(i) ?? personaOf(i, setup.seed));
  const seeds = ids.map((_, i) => Math.floor(mulberry32(setup.seed * 7919 + i * 104729)() * 0xffffffff));
  const own = ids.map(() => newOwnMemory());
  let record = newRecord(state.players.map(({ id, name }) => ({ id, name })));
  let decisions = 0;
  const hush = mulberry32(setup.seed + 99);
  const ended = () => state.phase === 'game-over';

  const see = (i: number): BotView => viewOf(state, ids[i], seeds[i], record, own[i]);

  const step = (action: GameAction, actor: number): void => {
    const prev = projectStateForHost(state, ALL_CONNECTED);
    state = dispatch(state, action);
    record = observeTable(record, prev, projectStateForHost(state, ALL_CONNECTED));
    ids.forEach((id, i) => {
      own[i] = observeOwn(
        own[i], id, projectStateForPlayer(state, id, ALL_CONNECTED), getPrivateData(state, id),
        i === actor ? action : undefined,
      );
    });
  };

  const hear = (moment: TalkMoment, limit: number): void => {
    if ((setup.talk ?? 'full') !== 'full') return;
    const wants = ids.flatMap((_, i) => {
      const alive = state.players[i].isAlive || (moment.kind === 'executed' && moment.targetId === ids[i]);
      if (!alive) return [];
      const view = see(i);
      const out = brains[i].decideTalk(view, moment, personas[i]);
      setup.onTalk?.(view, moment, out, state);
      return out;
    });
    wants.sort((a, b) => b.urgency - a.urgency);
    const spoke = new Set<string>();
    for (const w of wants) {
      if (spoke.size >= limit) break;
      if (spoke.has(w.speakerId)) continue;
      spoke.add(w.speakerId);
      // A confession takes a claim back; nobody hears it as a new one.
      if (!w.claim || w.act === 'claim' || w.act === 'confess') continue;
      const said: SaidClaim = { round: state.round, speakerId: w.speakerId, claim: w.claim };
      record = addClaim(record, said);
      if (moment.kind !== 'heard') hear({ kind: 'heard', said }, 1);
    }
  };

  const ask = (id: string, kind: 'drew' | 'handed' | 'checked' | 'peeked', round: number): void => {
    if (setup.talk === 'none') return;
    const i = ids.indexOf(id);
    if (!state.players[i].isAlive) return;
    const view = see(i);
    const moment: TalkMoment = { kind: 'asked', ask: kind, round };
    const out = brains[i].decideTalk(view, moment, personas[i]);
    setup.onTalk?.(view, moment, out, state);
    let claim = out[0]?.claim ?? { kind: 'silent' as const };
    if (setup.hush && hush() < setup.hush) claim = { kind: 'silent' };
    record = addClaim(record, { round, speakerId: id, claim });
    if (claim.kind === 'checked') hear({ kind: 'heard', said: { round, speakerId: id, claim } }, 2);
  };

  for (let guard = 0; guard < 5000; guard++) {
    const before = state;
    const round = state.round;
    let actor = -1;
    if (state.subPhase && DISPLAY_SUB_PHASES.has(state.subPhase)) {
      step({ type: 'advance-display' }, -1);
    } else {
      actor = ids.findIndex((id) => projectStateForPlayer(state, id, ALL_CONNECTED).isMyTurn);
      const view = see(actor);
      const action = brains[actor].decideAction(view, personas[actor]);
      decisions++;
      setup.onAction?.(view, action, state);
      step(action, actor);
    }

    if (ended()) break;
    if (state.subPhase === 'election-voting' && before.subPhase === 'nomination-pending') hear({ kind: 'nominated', round }, 1);
    else if (state.subPhase === 'policy-enact' && before.subPhase !== 'policy-enact') {
      const r = record.rounds.find((x) => x.round === round)!;
      hear({ kind: 'policy-enacted', round }, 1);
      ask(r.mayorId, 'drew', round);
      ask(r.nomineeId!, 'handed', round);
      hear({ kind: 'claims-in', round }, 3);
    } else if (before.subPhase === 'election-result' && state.electionTracker > before.electionTracker) {
      hear({ kind: 'election-failed', round }, 1);
    } else if (before.phase === 'executive-power' && state.phase !== 'executive-power') {
      const r = record.rounds.find((x) => x.round === round)!;
      if (r.power === 'investigate') ask(r.mayorId, 'checked', round);
      if (r.power === 'policy-peek') ask(r.mayorId, 'peeked', round);
      if (r.power === 'execution') hear({ kind: 'executed', targetId: r.powerTargetId! }, 2);
      hear({ kind: 'power-used', round }, 1);
    }
  }
  if (!state.winner) throw new Error(`Game ${setup.seed} at ${setup.seats} never ended`);
  hear({ kind: 'game-over' }, 3);
  setup.onEnd?.(record, state);
  return { winner: state.winner, reason: state.winReason ?? '', rounds: state.round, decisions };
}
