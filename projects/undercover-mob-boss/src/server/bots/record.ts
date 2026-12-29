/**
 * The table's shared memory (`TableRecord`) and one bot's own memory (`OwnMemory`).
 *
 * Everything here works from projected states, the same ones a TV or a phone
 * gets. Every function returns a new value and changes none of its inputs.
 */

import type { GameAction, PolicyCard } from '../../shared/types';
import type { HostState, PlayerState, PrivateData } from '../../shared/protocol';
import type { OwnMemory, Reason, RoundRecord, SaidClaim, TableRecord } from './types';

export function newRecord(seats: { id: string; name: string }[]): TableRecord {
  return {
    seats: seats.map(({ id, name }) => ({ id, name })),
    rounds: [],
    claims: [],
    clearedIds: [],
    executedIds: [],
  };
}

function blankRound(round: number, mayorId: string): RoundRecord {
  return {
    round,
    mayorId,
    nomineeId: null,
    votes: null,
    passed: null,
    enacted: null,
    autoEnacted: null,
    vetoProposed: false,
    vetoed: false,
    power: null,
    powerTargetId: null,
    reshuffled: false,
  };
}

/**
 * Fold one dispatch into the record. Call after EVERY dispatch.
 * `prev` is the projected state before it (null for the first call of a game).
 */
export function observeTable(record: TableRecord, prev: HostState | null, next: HostState): TableRecord {
  if (next.phase === 'lobby' || next.phase === 'role-reveal') return record;

  const rounds = record.rounds.slice();
  let clearedIds = record.clearedIds;
  let executedIds = record.executedIds;

  const update = (round: number, change: Partial<RoundRecord>, mayorId?: string): void => {
    const i = rounds.findIndex((r) => r.round === round);
    if (i >= 0) rounds[i] = { ...rounds[i], ...change };
    else if (mayorId) rounds.push({ ...blankRound(round, mayorId), ...change });
  };

  // Using a power (or a veto) moves the game to the next round in the same
  // dispatch, so events belong to the round the table was in before it.
  const prevInGame = prev !== null && prev.phase !== 'role-reveal' && prev.phase !== 'lobby';
  const eventRound = prevInGame ? prev.round : next.round;

  const mayor = next.players.find((p) => p.isMayor);
  if (mayor) update(next.round, {}, mayor.id);

  if (next.nominatedCommissionerId) update(next.round, { nomineeId: next.nominatedCommissionerId });

  if (next.subPhase === 'election-result' && next.votes) {
    const all = Object.values(next.votes);
    const yes = all.filter((v) => v === 'approve').length;
    update(next.round, { votes: { ...next.votes }, passed: yes > all.length - yes });
  }

  if (next.subPhase === 'policy-veto-propose' || next.subPhase === 'policy-veto-response') {
    update(next.round, { vetoProposed: true });
  }
  if (next.phase === 'executive-power' && next.executivePower) {
    update(next.round, { power: next.executivePower });
  }

  for (const e of next.events) {
    switch (e.type) {
      case 'deck-reshuffled':
        update(eventRound, { reshuffled: true });
        break;
      case 'policy-enacted':
        update(eventRound, e.autoEnacted ? { autoEnacted: e.policy } : { enacted: e.policy });
        break;
      case 'veto-enacted':
        update(eventRound, { vetoProposed: true, vetoed: true });
        break;
      case 'investigation-result':
        update(eventRound, { power: 'investigate', powerTargetId: e.targetId });
        break;
      case 'special-mayor-chosen':
        update(eventRound, { power: 'special-nomination', powerTargetId: e.playerId });
        break;
      case 'player-executed':
        update(eventRound, { power: 'execution', powerTargetId: e.playerId });
        if (!executedIds.includes(e.playerId)) executedIds = [...executedIds, e.playerId];
        break;
      case 'commissioner-cleared':
        if (!clearedIds.includes(e.commissionerId)) clearedIds = [...clearedIds, e.commissionerId];
        break;
      default:
        break;
    }
  }

  return { ...record, rounds, clearedIds, executedIds };
}

export function addClaim(record: TableRecord, said: SaidClaim): TableRecord {
  return { ...record, claims: [...record.claims, said] };
}

export function newOwnMemory(): OwnMemory {
  return { hands: [], checks: [], peeks: [] };
}

const typesOf = (cards: PolicyCard[]) => cards.map((c) => c.type);

/**
 * Remember what this bot was privately shown. Safe to call with the same state
 * any number of times, and with `actionJustTaken` before or after its dispatch.
 */
export function observeOwn(
  own: OwnMemory,
  meId: string,
  state: PlayerState,
  priv: PrivateData | null,
  actionJustTaken?: GameAction,
): OwnMemory {
  const hands = own.hands.slice();
  const checks = own.checks.slice();
  const peeks = own.peeks.slice();

  const remember = (as: 'mayor' | 'commissioner', cards: PolicyCard[]): void => {
    if (hands.some((h) => h.round === state.round && h.as === as)) return;
    hands.push({ round: state.round, as, saw: typesOf(cards), discarded: null });
  };
  if (priv?.mayorCards) remember('mayor', priv.mayorCards);
  if (priv?.commissionerCards) remember('commissioner', priv.commissionerCards);

  if (priv?.peekCards && !peeks.some((p) => p.round === state.round)) {
    peeks.push({ round: state.round, cards: typesOf(priv.peekCards) });
  }

  // The result stays in the private data for the rest of the game, and nobody
  // can be checked twice, so one entry per target is enough. The dispatch that
  // reveals it has already moved the table on to the next round.
  const check = priv?.investigationResult;
  if (check && check.targetId !== meId && !checks.some((c) => c.targetId === check.targetId)) {
    checks.push({ round: Math.max(1, state.round - 1), targetId: check.targetId, result: check.result });
  }

  if (actionJustTaken?.type === 'mayor-discard' || actionJustTaken?.type === 'commissioner-discard') {
    const as = actionJustTaken.type === 'mayor-discard' ? 'mayor' : 'commissioner';
    // A discard never moves the round on, so it always belongs to this one.
    const i = hands.findIndex((h) => h.round === state.round && h.as === as && h.discarded === null);
    const card = i >= 0 ? hands[i].saw[actionJustTaken.cardIndex] : undefined;
    if (card) hands[i] = { ...hands[i], discarded: card };
  }

  return { hands, checks, peeks };
}

/** Whether the table really saw (or heard) what this reason says. */
export function reasonHolds(reason: Reason, record: TableRecord): boolean {
  const round = record.rounds.find((r) => r.round === reason.round);
  switch (reason.kind) {
    case 'enacted-corrupt':
      return round?.enacted === 'bad';
    case 'enacted-virtuous':
      return round?.enacted === 'good';
    case 'claims-clash': {
      if (!round) return false;
      const said = governmentClaims(record, round);
      return said.drew !== null && said.handed !== null && said.drew.gave !== said.handed.corrupt;
    }
    case 'approved-corrupt':
      return round?.enacted === 'bad' && round.votes?.[reason.playerId] === 'approve';
    case 'nominated-dirty':
      return (
        round?.mayorId === reason.playerId &&
        round.nomineeId === reason.nomineeId &&
        record.rounds.some(
          (r) =>
            r.round < reason.round &&
            r.enacted === 'bad' &&
            (r.mayorId === reason.nomineeId || r.nomineeId === reason.nomineeId),
        )
      );
    case 'checked-by':
      return record.claims.some(
        (c) =>
          c.round === reason.round &&
          c.speakerId === reason.byId &&
          c.claim.kind === 'checked' &&
          c.claim.targetId === reason.targetId &&
          c.claim.says === reason.says,
      );
    case 'stayed-silent':
      return record.claims.some(
        (c) => c.round === reason.round && c.speakerId === reason.playerId && c.claim.kind === 'silent',
      );
    case 'accused-by':
      return record.claims.some(
        (c) =>
          c.round === reason.round &&
          c.speakerId === reason.playerId &&
          c.claim.kind === 'accuse' &&
          c.claim.targetId === reason.targetId,
      );
  }
}

/** The last story each half of that round's government told, if any. */
export function governmentClaims(
  record: TableRecord,
  round: RoundRecord,
): {
  drew: { corrupt: number; gave: number } | null;
  handed: { corrupt: number } | null;
} {
  let drew: { corrupt: number; gave: number } | null = null;
  let handed: { corrupt: number } | null = null;
  for (const c of record.claims) {
    if (c.round !== round.round) continue;
    if (c.claim.kind === 'drew' && c.speakerId === round.mayorId) drew = c.claim;
    if (c.claim.kind === 'handed' && c.speakerId === round.nomineeId) handed = c.claim;
  }
  return { drew, handed };
}
