/**
 * Simple players to measure the brain against. They follow a few plain rules
 * and nothing more, the way a first bot would.
 */

import type { Brain, BotView, SpeechIntent, TalkMoment } from '../../src/server/bots/types';
import { roll } from '../../src/server/bots/brain/random';
import type { Claim } from '../../src/shared/table-talk';
import type { GameAction } from '../../src/shared/types';

const bad = (cards: { type: string }[] | undefined) => (cards ?? []).findIndex((c) => c.type === 'bad');
const good = (cards: { type: string }[] | undefined) => (cards ?? []).findIndex((c) => c.type === 'good');

/** Corrupt policies each player had a hand in, minus half a point for virtuous ones. */
function dirt(view: BotView): Map<string, number> {
  const out = new Map(view.record.seats.map((s) => [s.id, 0]));
  const add = (id: string | null, x: number) => { if (id) out.set(id, (out.get(id) ?? 0) + x); };
  for (const r of view.record.rounds) {
    if (!r.enacted) continue;
    add(r.mayorId, r.enacted === 'bad' ? 1 : -0.5);
    add(r.nomineeId, r.enacted === 'bad' ? 1 : -0.5);
  }
  for (const c of view.own.checks) add(c.targetId, c.result === 'mob' ? 50 : -50);
  return out;
}

const living = (view: BotView) => view.state.players.filter((p) => p.isAlive && p.id !== view.meId);

function nominees(view: BotView): string[] {
  const count = view.state.players.filter((p) => p.isAlive).length;
  const open = living(view).filter((p) => !p.wasLastCommissioner && !(p.wasLastMayor && count > 5));
  return (open.length ? open : living(view)).map((p) => p.id);
}

function best(view: BotView, ids: string[], score: (id: string) => number, why: string): string {
  const tie = (id: string) => roll(view.seed, why, view.state.round, id) * 0.01;
  return ids.reduce((a, b) => (score(b) + tie(b) > score(a) + tie(a) ? b : a));
}

function targets(view: BotView): string[] {
  const done = new Set(view.record.rounds.filter((r) => r.power === 'investigate').map((r) => r.powerTargetId));
  return living(view).map((p) => p.id).filter((id) => view.state.executivePower !== 'investigate' || !done.has(id));
}

/** Says what really happened. */
function truth(view: BotView, moment: TalkMoment): SpeechIntent[] {
  if (moment.kind !== 'asked') return [];
  const n = (cards: string[]) => cards.filter((c) => c === 'bad').length;
  const hand = view.own.hands.find((h) => h.round === moment.round && h.as === (moment.ask === 'drew' ? 'mayor' : 'commissioner'));
  let claim: Claim = { kind: 'silent' };
  if (moment.ask === 'drew' && hand) {
    claim = { kind: 'drew', corrupt: n(hand.saw) as 0, gave: (n(hand.saw) - (hand.discarded === 'bad' ? 1 : 0)) as 0 };
  } else if (moment.ask === 'handed' && hand) claim = { kind: 'handed', corrupt: n(hand.saw) as 0 };
  else if (moment.ask === 'checked' && view.own.checks.length) {
    const c = view.own.checks[view.own.checks.length - 1];
    claim = { kind: 'checked', targetId: c.targetId, says: c.result };
  } else if (moment.ask === 'peeked' && view.own.peeks.length) {
    claim = { kind: 'peeked', corrupt: n(view.own.peeks[view.own.peeks.length - 1].cards) as 0 };
  }
  return [{ act: 'claim', speakerId: view.meId, targetId: null, claim, reason: null, urgency: 1 }];
}

/** Always claims to have had no choice. */
function alibi(view: BotView, moment: TalkMoment): SpeechIntent[] {
  if (moment.kind !== 'asked') return [];
  const r = view.record.rounds.find((x) => x.round === moment.round);
  let claim: Claim | null = null;
  if (moment.ask === 'drew' && r?.enacted === 'bad') claim = { kind: 'drew', corrupt: 3, gave: 2 };
  if (moment.ask === 'handed' && r?.enacted === 'bad') claim = { kind: 'handed', corrupt: 2 };
  if (moment.ask === 'checked') {
    const c = view.own.checks[view.own.checks.length - 1];
    if (c) claim = { kind: 'checked', targetId: c.targetId, says: c.result === 'mob' ? 'citizen' : 'mob' };
  }
  if (!claim) return truth(view, moment);
  return [{ act: 'claim', speakerId: view.meId, targetId: null, claim, reason: null, urgency: 1 }];
}

function citizenMove(view: BotView): GameAction {
  const { state, priv, meId } = view;
  const d = dirt(view);
  const clean = (id: string) => -(d.get(id) ?? 0);
  switch (state.subPhase) {
    case 'role-reveal-waiting': return { type: 'acknowledge-role', playerId: meId };
    case 'nomination-pending': return { type: 'nominate', targetId: best(view, nominees(view), clean, 'nominate') };
    case 'election-voting': {
      const r = view.record.rounds.find((x) => x.round === state.round);
      const heat = [r?.mayorId, r?.nomineeId].filter((id) => id && id !== meId).map((id) => d.get(id!) ?? 0);
      const block = Math.max(0, ...heat) >= 1 && state.electionTracker < 2;
      return { type: 'vote', playerId: meId, vote: block ? 'block' : 'approve' };
    }
    case 'policy-mayor-discard': return { type: 'mayor-discard', cardIndex: Math.max(0, bad(priv.mayorCards)) };
    case 'policy-commissioner-discard': return { type: 'commissioner-discard', cardIndex: Math.max(0, bad(priv.commissionerCards)) };
    case 'policy-veto-response': return { type: 'veto-response', approved: true };
    case 'policy-peek-viewing': return { type: 'acknowledge-peek' };
    default: {
      if (state.executivePower === 'investigate') return { type: 'investigate', targetId: best(view, targets(view), (id) => d.get(id) ?? 0, 'check') };
      if (state.executivePower === 'special-nomination') return { type: 'special-nominate', targetId: best(view, targets(view), clean, 'chair') };
      return { type: 'execute', targetId: best(view, targets(view), (id) => d.get(id) ?? 0, 'execute') };
    }
  }
}

function mobMove(view: BotView): GameAction {
  const { state, priv, meId } = view;
  const allies = new Set(priv.knownAllies ?? []);
  const ours = (id: string) => (allies.has(id) ? 1 : 0) + (id === priv.mobBossId && state.badPoliciesEnacted >= 3 ? 2 : 0);
  switch (state.subPhase) {
    case 'nomination-pending': return { type: 'nominate', targetId: best(view, nominees(view), ours, 'nominate') };
    case 'election-voting': {
      const r = view.record.rounds.find((x) => x.round === state.round);
      const mine = [r?.mayorId, r?.nomineeId].some((id) => id === meId || (id && allies.has(id)));
      const yes = mine || roll(view.seed, 'vote', state.round) < 0.4;
      return { type: 'vote', playerId: meId, vote: yes ? 'approve' : 'block' };
    }
    case 'policy-mayor-discard': return { type: 'mayor-discard', cardIndex: Math.max(0, good(priv.mayorCards)) };
    case 'policy-commissioner-discard': return { type: 'commissioner-discard', cardIndex: Math.max(0, good(priv.commissionerCards)) };
    case 'policy-veto-response': return { type: 'veto-response', approved: false };
    case 'executive-power-pending': {
      if (state.executivePower === 'special-nomination') return { type: 'special-nominate', targetId: best(view, targets(view), ours, 'chair') };
      if (state.executivePower === 'investigate') return { type: 'investigate', targetId: best(view, targets(view), (id) => -ours(id), 'check') };
      return { type: 'execute', targetId: best(view, targets(view), (id) => -ours(id), 'execute') };
    }
    default: return citizenMove(view);
  }
}

const isMob = (view: BotView) => (view.priv.role ?? view.state.myRole) !== 'citizen';

/** Tracks who touched corrupt policies. As mob: corrupt whenever it can, and never bluffs. */
export const plain: Brain = {
  decideAction: (view) => (isMob(view) ? mobMove(view) : citizenMove(view)),
  decideTalk: truth,
};

/** The same moves, but its mob always has an alibi. */
export const bluffer: Brain = {
  decideAction: plain.decideAction,
  decideTalk: (view, moment) => (isMob(view) ? alibi(view, moment) : truth(view, moment)),
};

/** Mostly random. */
export const wild: Brain = {
  decideAction: (view) => {
    const { state, meId } = view;
    const u = roll(view.seed, 'wild', state.round, state.subPhase ?? '');
    const any = (ids: string[]) => ids[Math.floor(u * ids.length)];
    switch (state.subPhase) {
      case 'nomination-pending': return { type: 'nominate', targetId: any(nominees(view)) };
      case 'election-voting': return { type: 'vote', playerId: meId, vote: u < 0.6 ? 'approve' : 'block' };
      case 'policy-mayor-discard': return { type: 'mayor-discard', cardIndex: Math.floor(u * 3) };
      case 'policy-commissioner-discard': return { type: 'commissioner-discard', cardIndex: Math.floor(u * 2) };
      case 'policy-veto-response': return { type: 'veto-response', approved: u < 0.5 };
      case 'executive-power-pending': {
        const targetId = any(targets(view));
        if (state.executivePower === 'investigate') return { type: 'investigate', targetId };
        if (state.executivePower === 'special-nomination') return { type: 'special-nominate', targetId };
        return { type: 'execute', targetId };
      }
      default: return citizenMove(view);
    }
  },
  decideTalk: (view, moment) => (roll(view.seed, 'say', view.state.round) < 0.5 ? truth(view, moment) : alibi(view, moment)),
};
