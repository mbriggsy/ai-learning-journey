import { describe, expect, it } from 'vitest';
import { addClaim, newOwnMemory, newRecord, observeOwn, observeTable, reasonHolds } from '../../../src/server/bots/record';
import type { OwnMemory, TableRecord } from '../../../src/server/bots/types';
import { createGame, dispatch, DISPLAY_SUB_PHASES } from '../../../src/server/game/phases';
import { mulberry32 } from '../../../src/server/game/rng';
import { getPrivateData, projectStateForHost, projectStateForPlayer } from '../../../src/server/projection';
import type { GameAction, GameState } from '../../../src/shared/types';

const on = { get: () => true } as unknown as Map<string, boolean>;

/** Plays random legal games, folding every dispatch into a record and everyone's own memory. */
function play(seats: number, seed: number) {
  const rng = mulberry32(seed);
  let state = createGame(Array.from({ length: seats }, (_, i) => `P${i}`), rng);
  let record = newRecord(state.players);
  const own: OwnMemory[] = state.players.map(() => newOwnMemory());
  const truth = { mayor: [] as { round: number; saw: string[]; dropped: string }[], commissioner: [] as { round: number; saw: string[]; dropped: string }[], vetoed: [] as number[], reshuffled: [] as number[], cleared: [] as string[], powers: [] as [number, string, string][] };
  const pick = <T,>(xs: T[]) => xs[Math.floor(rng() * xs.length)];
  while (state.phase !== 'game-over') {
    let action: GameAction;
    let actor = -1;
    if (state.subPhase && DISPLAY_SUB_PHASES.has(state.subPhase)) action = { type: 'advance-display' };
    else {
      actor = state.players.findIndex((p) => projectStateForPlayer(state, p.id, on).isMyTurn);
      action = move(state, state.players[actor].id, rng, pick);
    }
    const before: GameState = state;
    const prev = projectStateForHost(state, on);
    if (action.type === 'mayor-discard') truth.mayor.push({ round: state.round, saw: state.mayorCards!.map((c) => c.type), dropped: state.mayorCards![action.cardIndex].type });
    if (action.type === 'commissioner-discard') truth.commissioner.push({ round: state.round, saw: state.commissionerCards!.map((c) => c.type), dropped: state.commissionerCards![action.cardIndex].type });
    if ('targetId' in action && action.type !== 'nominate') truth.powers.push([state.round, action.type, action.targetId]);
    state = dispatch(state, action);
    if (state.events.some((e) => e.type === 'veto-enacted')) truth.vetoed.push(before.round);
    if (state.events.some((e) => e.type === 'deck-reshuffled')) truth.reshuffled.push(before.round);
    for (const e of state.events) if (e.type === 'commissioner-cleared' && !truth.cleared.includes(e.commissionerId)) truth.cleared.push(e.commissionerId);
    record = observeTable(record, prev, projectStateForHost(state, on));
    state.players.forEach((p, i) => {
      const view = projectStateForPlayer(state, p.id, on);
      const priv = getPrivateData(state, p.id);
      own[i] = observeOwn(own[i], p.id, view, priv, i === actor ? action : undefined);
      own[i] = observeOwn(own[i], p.id, view, priv);
    });
  }
  return { state, record, own, truth };
}

function move(state: GameState, id: string, rng: () => number, pick: <T>(xs: T[]) => T): GameAction {
  const others = state.players.filter((p) => p.isAlive && p.id !== id).map((p) => p.id);
  switch (state.subPhase) {
    case 'role-reveal-waiting': return { type: 'acknowledge-role', playerId: id };
    case 'nomination-pending': {
      const legal = others.filter((targetId) => { try { dispatch(state, { type: 'nominate', targetId }); return true; } catch { return false; } });
      return { type: 'nominate', targetId: pick(legal) };
    }
    case 'election-voting': return { type: 'vote', playerId: id, vote: rng() < 0.65 ? 'approve' : 'block' };
    case 'policy-mayor-discard': return { type: 'mayor-discard', cardIndex: Math.floor(rng() * 3) };
    case 'policy-commissioner-discard':
      if (state.badPoliciesEnacted >= 5 && !state.vetoProposed && rng() < 0.7) return { type: 'propose-veto' };
      return { type: 'commissioner-discard', cardIndex: Math.floor(rng() * 2) };
    case 'policy-veto-response': return { type: 'veto-response', approved: rng() < 0.6 };
    case 'policy-peek-viewing': return { type: 'acknowledge-peek' };
    default: {
      const type = state.executivePower === 'investigate' ? 'investigate' as const : state.executivePower === 'execution' ? 'execute' as const : 'special-nominate' as const;
      const fresh = type === 'investigate' ? others.filter((x) => !state.investigationHistory.some((h) => h.targetId === x)) : others;
      return { type, targetId: pick(fresh) };
    }
  }
}

describe('the table record', () => {
  const games = Array.from({ length: 180 }, (_, i) => play(5 + (i % 6), 100 + i));

  it('agrees with the engine about every vote, government and policy', () => {
    for (const { state, record } of games) {
      for (const g of state.voteHistory) {
        const r = record.rounds.find((x) => x.round === g.round)!;
        expect(r).toMatchObject({ mayorId: g.mayorId, nomineeId: g.nomineeId, passed: g.passed, votes: g.votes });
      }
      const seen = record.rounds.flatMap((r) => [
        ...(r.enacted ? [{ round: r.round, type: r.enacted, auto: false }] : []),
        ...(r.autoEnacted ? [{ round: r.round, type: r.autoEnacted, auto: true }] : []),
      ]);
      expect(seen).toEqual(state.policyHistory.map((p) => ({ round: p.round, type: p.card.type, auto: p.autoEnacted })));
    }
  });

  it('records powers, clearings, executions, vetoes and reshuffles in the round they happened', () => {
    let vetoes = 0;
    const actionFor = { investigate: 'investigate', execution: 'execute', 'special-nomination': 'special-nominate', 'policy-peek': '' };
    for (const { state, record, truth } of games) {
      expect(record.rounds.filter((r) => r.powerTargetId).map((r) => [r.round, actionFor[r.power!], r.powerTargetId])).toEqual(truth.powers);
      expect(record.clearedIds).toEqual(truth.cleared);
      expect([...record.executedIds].sort()).toEqual(state.players.filter((p) => !p.isAlive).map((p) => p.id).sort());
      expect(record.rounds.filter((r) => r.vetoed).map((r) => r.round)).toEqual(truth.vetoed);
      expect(record.rounds.filter((r) => r.reshuffled).map((r) => r.round)).toEqual(truth.reshuffled);
      vetoes += truth.vetoed.length;
    }
    expect(vetoes).toBeGreaterThan(5);
  });

  it('remembers each player\'s own cards and checks, and nobody else\'s', () => {
    for (const { state, record, own, truth } of games) {
      own.forEach((mine, i) => {
        const id = state.players[i].id;
        const held = (as: 'mayor' | 'commissioner') => mine.hands.filter((h) => h.as === as && h.discarded).map((h) => ({ round: h.round, saw: h.saw, dropped: h.discarded }));
        const mayorRounds = record.rounds.filter((r) => r.mayorId === id).map((r) => r.round);
        const commissionerRounds = record.rounds.filter((r) => r.nomineeId === id).map((r) => r.round);
        expect(held('mayor')).toEqual(truth.mayor.filter((t) => mayorRounds.includes(t.round)));
        expect(held('commissioner')).toEqual(truth.commissioner.filter((t) => commissionerRounds.includes(t.round)));
        const checks = state.investigationHistory.filter((h) => h.investigatorId === id);
        expect(mine.checks.map((c) => [c.targetId, c.result])).toEqual(checks.map((c) => [c.targetId, c.result]));
        for (const c of mine.checks) expect(record.rounds.find((r) => r.round === c.round)?.powerTargetId).toBe(c.targetId);
      });
    }
  });

  it('never changes what it was given', () => {
    const { record } = games[0];
    const copy = structuredClone(record);
    addClaim(record, { round: 1, speakerId: 'player-0', claim: { kind: 'silent' } });
    expect(record).toEqual(copy);
  });

  it('takes the discard whether it is told before or after the dispatch', () => {
    const { state } = play(5, 1);
    const cards = [{ type: 'bad', cardId: 'a', name: 'A' }, { type: 'good', cardId: 'b', name: 'B' }, { type: 'bad', cardId: 'c', name: 'C' }] as const;
    const view = { ...projectStateForPlayer(state, 'player-0', on), round: 4 };
    const action: GameAction = { type: 'mayor-discard', cardIndex: 1 };
    const early = observeOwn(newOwnMemory(), 'player-0', view, { mayorCards: [...cards] }, action);
    const late = observeOwn(observeOwn(newOwnMemory(), 'player-0', view, { mayorCards: [...cards] }), 'player-0', view, {}, action);
    expect(early).toEqual(late);
    expect(late.hands).toEqual([{ round: 4, as: 'mayor', saw: ['bad', 'good', 'bad'], discarded: 'good' }]);
    expect(observeOwn(late, 'player-0', view, {}, action)).toEqual(late);
  });
});

describe('reasonHolds', () => {
  const blank = { votes: null, passed: true, autoEnacted: null, vetoProposed: false, vetoed: false, power: null, powerTargetId: null, reshuffled: false } as const;
  const record: TableRecord = {
    seats: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id })),
    rounds: [
      { ...blank, round: 1, mayorId: 'a', nomineeId: 'b', enacted: 'bad', votes: { a: 'approve', b: 'approve', c: 'approve', d: 'block', e: 'block' } },
      { ...blank, round: 2, mayorId: 'c', nomineeId: 'b', enacted: 'good', votes: null },
    ],
    claims: [
      { round: 1, speakerId: 'a', claim: { kind: 'drew', corrupt: 2, gave: 1 } },
      { round: 1, speakerId: 'b', claim: { kind: 'handed', corrupt: 2 } },
      { round: 2, speakerId: 'c', claim: { kind: 'silent' } },
      { round: 2, speakerId: 'd', claim: { kind: 'accuse', targetId: 'a' } },
      { round: 2, speakerId: 'e', claim: { kind: 'checked', targetId: 'a', says: 'mob' } },
    ],
    clearedIds: [],
    executedIds: [],
  };

  it('accepts what the table saw', () => {
    expect(reasonHolds({ kind: 'enacted-corrupt', round: 1 }, record)).toBe(true);
    expect(reasonHolds({ kind: 'enacted-virtuous', round: 2 }, record)).toBe(true);
    expect(reasonHolds({ kind: 'claims-clash', round: 1 }, record)).toBe(true);
    expect(reasonHolds({ kind: 'approved-corrupt', round: 1, playerId: 'c' }, record)).toBe(true);
    expect(reasonHolds({ kind: 'nominated-dirty', round: 2, playerId: 'c', nomineeId: 'b' }, record)).toBe(true);
    expect(reasonHolds({ kind: 'checked-by', round: 2, byId: 'e', targetId: 'a', says: 'mob' }, record)).toBe(true);
    expect(reasonHolds({ kind: 'stayed-silent', round: 2, playerId: 'c' }, record)).toBe(true);
    expect(reasonHolds({ kind: 'accused-by', round: 2, playerId: 'd', targetId: 'a' }, record)).toBe(true);
  });

  it('refuses what it did not', () => {
    expect(reasonHolds({ kind: 'enacted-corrupt', round: 2 }, record)).toBe(false);
    expect(reasonHolds({ kind: 'enacted-corrupt', round: 9 }, record)).toBe(false);
    expect(reasonHolds({ kind: 'claims-clash', round: 2 }, record)).toBe(false);
    expect(reasonHolds({ kind: 'approved-corrupt', round: 1, playerId: 'd' }, record)).toBe(false);
    expect(reasonHolds({ kind: 'nominated-dirty', round: 1, playerId: 'a', nomineeId: 'b' }, record)).toBe(false);
    expect(reasonHolds({ kind: 'checked-by', round: 2, byId: 'e', targetId: 'a', says: 'citizen' }, record)).toBe(false);
    expect(reasonHolds({ kind: 'stayed-silent', round: 1, playerId: 'a' }, record)).toBe(false);
    expect(reasonHolds({ kind: 'accused-by', round: 1, playerId: 'd', targetId: 'a' }, record)).toBe(false);
  });
});
