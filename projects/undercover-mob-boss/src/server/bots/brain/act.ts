/** The move this bot makes now. */

import type { GameAction, PolicyCard } from '../../../shared/types';
import type { Persona } from '../types';
import { enactCorrupt } from './habits';
import { roll, softPick } from './random';
import { mobCommissionerStory, mobMayorStory } from './stories';
import { boardOdds, eligible, failedOdds, familyOdds, governmentOdds, lastElected, nextMayor, tableAfter, type Table } from './table';
import { BOSS, CITIZEN } from './worlds';

export function decide(t: Table, persona: Persona): GameAction {
  const { state, meId } = t.view;
  switch (state.subPhase) {
    case 'role-reveal-waiting':
      return { type: 'acknowledge-role', playerId: meId };
    case 'nomination-pending':
      return { type: 'nominate', targetId: t.ids[nominate(t)] };
    case 'election-voting':
      return { type: 'vote', playerId: meId, vote: vote(t, persona) ? 'approve' : 'block' };
    case 'policy-mayor-discard':
      return { type: 'mayor-discard', cardIndex: mayorDiscard(t) };
    case 'policy-commissioner-discard':
      return commissionerMove(t);
    case 'policy-veto-response':
      return { type: 'veto-response', approved: agreeToVeto(t) };
    case 'policy-peek-viewing':
      return { type: 'acknowledge-peek' };
    case 'executive-power-pending':
      switch (state.executivePower) {
        case 'investigate':
          return { type: 'investigate', targetId: t.ids[investigate(t)] };
        case 'special-nomination':
          return { type: 'special-nominate', targetId: t.ids[handTheChair(t)] };
        case 'execution':
          return { type: 'execute', targetId: t.ids[execute(t)] };
        default:
          return { type: 'acknowledge-peek' };
      }
    default:
      throw new Error(`No move to make in ${state.subPhase}`);
  }
}

const others = (t: Table): number[] => t.ids.map((_, i) => i).filter((i) => t.alive[i] && i !== t.me);

function pickSeat(t: Table, seats: number[], scores: number[], why: string, loose = t.tuning.loose): number {
  return seats[softPick(scores, loose, roll(t.view.seed, why, t.view.state.round))];
}

// ── Elections ──────────────────────────────────────────────────────

const chance = (x: number): number => 1 / (1 + Math.exp(-x));

function nominate(t: Table): number {
  const last = lastElected(t);
  const seats = eligible(t, t.me, last.mayor, last.commissioner);
  const failTable = failedOdds(t, t.table, t.me);
  const failMine = failedOdds(t, t.mine, t.me);
  const cover = seats.map((x) => governmentOdds(t, t.cover, t.me, x));
  const bestCover = Math.max(...cover);
  const scores = seats.map((x, i) => {
    const passes = chance(12 * (governmentOdds(t, t.table, t.me, x) - failTable) + 0.8);
    const mine = t.role === CITIZEN ? cover[i] : governmentOdds(t, t.mine, t.me, x);
    const citizens = passes * mine + (1 - passes) * failMine;
    if (t.role === CITIZEN) return citizens;
    return 1 - citizens - t.size.looks * (bestCover - cover[i]);
  });
  return pickSeat(t, seats, scores, 'nominate', t.role === CITIZEN ? t.size.wander : t.tuning.loose);
}

/** How much better (for the citizens, as an honest player here would see it) this government looks than none. */
function voteMargin(t: Table, mayor: number, nominee: number): number {
  const margin = governmentOdds(t, t.cover, mayor, nominee) - failedOdds(t, t.cover, mayor);
  if (t.corrupt < 3) return margin;
  // The whole family votes the Boss in, so a citizen's yes counts for more than
  // one: at an odd table a single one is enough to lose the game.
  const living = t.alive.filter(Boolean).length;
  const family = t.alive.reduce((sum, alive, i) => sum + (alive ? t.cover.mob[i] : 0), 0);
  const needed = Math.max(1, Math.floor(living / 2) + 1 - family);
  return margin - (t.size.bossFear / needed) * t.cover.boss[nominee] * boardOdds(t, t.good, t.corrupt);
}

function vote(t: Table, persona: Persona): boolean {
  const mayor = t.ids.indexOf(t.round?.mayorId ?? '');
  const nominee = t.ids.indexOf(t.view.state.nominatedCommissionerId ?? '');
  if (mayor < 0 || nominee < 0) return true;
  // Nobody picks a Commissioner out loud and then votes them down.
  if (mayor === t.me) return true;
  const mood = (roll(t.view.seed, 'vote', t.view.state.round) - 0.5) * 2 * t.tuning.loose + (persona.nerve - 0.5) * 0.01;
  const cover = voteMargin(t, mayor, nominee) + t.size.goodFaith + mood;
  if (t.role === CITIZEN) return cover > 0;
  const family = failedOdds(t, t.mine, mayor) - governmentOdds(t, t.mine, mayor, nominee);
  // A vote is public and easily read, so mostly vote as the cover story would.
  // When this very government could win it for the family, that matters more.
  const winning = t.corrupt >= 5 ? 1 : t.corrupt >= 3 ? t.mine.boss[nominee] : 0;
  const pull = t.size.voteFamily + (t.size.voteWin - t.size.voteFamily) * winning;
  return cover + pull * family > 0;
}

// ── Cards ──────────────────────────────────────────────────────────

const corruptIn = (cards: PolicyCard[]) => cards.filter((c) => c.type === 'bad').length;
const indexOf = (cards: PolicyCard[], type: 'good' | 'bad') => Math.max(0, cards.findIndex((c) => c.type === type));

function mayorDiscard(t: Table): number {
  const cards = t.view.priv.mayorCards ?? [];
  const k = corruptIn(cards);
  if (k === 0 || k === 3) return 0;
  if (t.role === CITIZEN) return indexOf(cards, 'bad');

  const nominee = t.ids.indexOf(t.view.state.nominatedCommissionerId ?? '');
  const r = t.round;
  if (!r || nominee < 0) return indexOf(cards, 'good');
  // Weigh both hands I could pass, through what the other one does with it
  // and what I'd have to say afterwards.
  const worth = [k - 1, k].map((h) => {
    const ours = t.mine.mob[nominee];
    const bad = h === 0 ? 0 : h === 2 ? 1
      : ours * enactCorrupt(t.tuning.habits, 1, t.mine.boss[nominee] > 0.5 ? BOSS : 1, t.corrupt);
    let total = 0;
    if (bad > 0) total += bad * mobMayorStory(t, r, h, 'bad', nominee).worth;
    if (bad < 1) total += (1 - bad) * mobMayorStory(t, r, h, 'good', nominee).worth;
    return total;
  });
  const keep = softPick(worth, t.tuning.loose, roll(t.view.seed, 'mayor-cards', r.round)) === 1;
  return indexOf(cards, keep ? 'good' : 'bad');
}

function commissionerMove(t: Table): GameAction {
  const cards = t.view.priv.commissionerCards ?? [];
  const h = corruptIn(cards);
  const mayor = t.ids.indexOf(t.round?.mayorId ?? '');
  const mayVeto = t.corrupt >= 5 && !(t.round?.vetoProposed ?? false);
  const discard = (type: 'good' | 'bad'): GameAction => ({ type: 'commissioner-discard', cardIndex: indexOf(cards, type) });

  if (t.role === CITIZEN) {
    if (h === 2 && mayVeto) return { type: 'propose-veto' };
    return discard(h === 0 ? 'good' : 'bad');
  }
  if (h === 2) return discard('bad');
  // The sixth corrupt policy wins on the spot.
  if (h === 1 && t.corrupt >= 5) return discard('good');
  if (h === 0) {
    if (mayVeto && mayor >= 0 && t.mine.mob[mayor] > 0.7) return { type: 'propose-veto' };
    return discard('good');
  }
  const r = t.round;
  if (!r) return discard('good');
  const worth = [mobCommissionerStory(t, r, 1, 'good').worth, mobCommissionerStory(t, r, 1, 'bad').worth];
  return discard(softPick(worth, t.tuning.loose, roll(t.view.seed, 'commissioner-cards', r.round)) === 1 ? 'good' : 'bad');
}

function agreeToVeto(t: Table): boolean {
  const hand = t.view.own.hands.find((x) => x.round === t.view.state.round && x.as === 'mayor');
  const saw = hand ? hand.saw.filter((c) => c === 'bad').length : 3;
  const gave = saw - (hand?.discarded === 'bad' ? 1 : 0);
  const partner = t.mine.mob[t.ids.indexOf(t.view.state.nominatedCommissionerId ?? '')] ?? 0;
  if (t.role === CITIZEN) return gave === 2 || (gave === 1 && partner > 0.5);
  // Forcing two corrupt cards through ends the game our way.
  if (gave === 2) return false;
  return gave === 0 || partner < 0.5;
}

// ── Powers ─────────────────────────────────────────────────────────

function investigate(t: Table): number {
  const { record } = t.view;
  const done = new Set(record.rounds.filter((r) => r.power === 'investigate' && r.powerTargetId).map((r) => r.powerTargetId));
  const seats = others(t).filter((i) => !done.has(t.ids[i]));
  // The most useful name is the one the table can least call either way.
  const doubt = (i: number) => t.cover.mob[i] * (1 - t.cover.mob[i]);
  if (t.role === CITIZEN) return pickSeat(t, seats, seats.map(doubt), 'investigate');
  const best = Math.max(...seats.map(doubt));
  const round = t.view.state.round;
  const scores = seats.map((i) => {
    const says = (['citizen', 'mob'] as const).map((s) =>
      familyOdds(t, tableAfter(t, null, round, [
        { round, speakerId: t.view.meId, claim: { kind: 'checked', targetId: t.ids[i], says: s } },
      ]), t.good, t.corrupt));
    return Math.max(...says) - t.size.looks * 0.5 * (best - doubt(i));
  });
  return pickSeat(t, seats, scores, 'investigate');
}

function handTheChair(t: Table): number {
  const seats = others(t);
  const next = nextMayor(t, t.me);
  // Picking whoever was next anyway wastes the turn.
  const looks = (i: number) => -t.cover.mob[i] - (i === next ? 0.05 : 0);
  if (t.role === CITIZEN) return pickSeat(t, seats, seats.map(looks), 'chair', 0.03);
  const best = Math.max(...seats.map(looks));
  const scores = seats.map((i) => t.mine.mob[i] * 0.5 - t.size.looks * (best - looks(i)));
  return pickSeat(t, seats, scores, 'chair', 0.03);
}

function execute(t: Table): number {
  const seats = others(t);
  const guilt = (i: number) => t.cover.boss[i] + 0.25 * t.cover.mob[i];
  if (t.role === CITIZEN) return pickSeat(t, seats, seats.map(guilt), 'execute', 0.02);
  const worst = Math.max(...seats.map(guilt));
  const scores = seats.map((i) =>
    // Removing someone the table trusts hurts them most, if it can be explained.
    -t.size.looks * (worst - guilt(i)) - 3 * t.mine.boss[i] - 0.4 * t.mine.mob[i] + 0.15 * (1 - t.table.mob[i]));
  return pickSeat(t, seats, scores, 'execute', 0.03);
}

