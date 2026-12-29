import { describe, expect, it } from 'vitest';
import { personaOf, playGame, viewOf } from '../../../scripts/bots/table';
import { brain } from '../../../src/server/bots/brain/index';
import type { BotView, SpeechIntent, TalkMoment } from '../../../src/server/bots/types';
import { mulberry32 } from '../../../src/server/game/rng';
import { populateKnownAllies } from '../../../src/server/game/roles';
import type { GameAction, GameState } from '../../../src/shared/types';

interface Seen {
  view: BotView;
  state: GameState;
  seat: number;
  action?: GameAction;
  moment?: TalkMoment;
  said?: SpeechIntent[];
}

/** A few thousand real decisions, with the hidden state behind each. */
function collect(games: number, sizes: number[], first: number): Seen[] {
  const out: Seen[] = [];
  for (const seats of sizes) {
    for (let g = 0; g < games; g++) {
      let tick = 0;
      playGame({
        seats, seed: first + g, talk: 'full', brainFor: () => brain,
        onAction: (view, action, state) => {
          if (action.type !== 'acknowledge-role' && (action.type !== 'vote' || tick++ % 4 === 0)) {
            out.push({ view, state, seat: state.players.findIndex((p) => p.id === view.meId), action });
          }
        },
        onTalk: (view, moment, said, state) => {
          if (moment.kind !== 'game-over' && (moment.kind === 'asked' || tick++ % 6 === 0)) {
            out.push({ view, state, seat: state.players.findIndex((p) => p.id === view.meId), moment, said });
          }
        },
      });
    }
  }
  return out;
}

/** Deal the hidden things again in a way this seat has no means of noticing. Null if there is none. */
function redeal(s: Seen, rng: () => number): GameState | null {
  const { state, view, seat } = s;
  const { record, own } = view;
  const me = state.players[seat];
  const roles = state.players.map((p) => p.role);
  let changed = false;

  // Mob who were shown the family know every role. Citizens, and the Boss at 7 or more, don't.
  if (me.knownAllies.length === 0) {
    const checked = new Map(own.checks.map((c) => [c.targetId, c.result]));
    const notBoss = new Set([...record.clearedIds, ...record.executedIds]);
    const free = state.players.map((_, i) => i).filter((i) => i !== seat);
    for (let tries = 0; tries < 60 && !changed; tries++) {
      const a = free[Math.floor(rng() * free.length)];
      const b = free[Math.floor(rng() * free.length)];
      const next = roles.slice();
      [next[a], next[b]] = [next[b], next[a]];
      const fits = [a, b].every((i) => {
        const { id } = state.players[i];
        const said = checked.get(id);
        return !(notBoss.has(id) && next[i] === 'mob-boss') && !(said && (said === 'citizen') !== (next[i] === 'citizen'));
      });
      if (fits && roles[a] !== roles[b]) {
        next.forEach((r, i) => { roles[i] = r; });
        changed = true;
      }
    }
  }

  // Cards nobody in this chair has seen.
  let { policyDeck, policyDiscard } = state;
  if (own.peeks.length === 0) {
    policyDeck = [...policyDeck].reverse();
    if (own.hands.length === 0 && policyDiscard.length > 0) {
      const d = policyDeck.findIndex((c) => c.type !== policyDiscard[0].type);
      if (d >= 0) {
        const swapped = policyDeck[d];
        policyDeck = policyDeck.map((c, i) => (i === d ? policyDiscard[0] : c));
        policyDiscard = [swapped, ...policyDiscard.slice(1)];
      }
    }
    changed ||= policyDeck.some((c, i) => c.type !== state.policyDeck[i].type);
  }
  if (!changed) return null;

  const players = populateKnownAllies(state.players.map((p, i) => ({ ...p, role: roles[i], knownAllies: [] })));
  return {
    ...state,
    players,
    policyDeck,
    policyDiscard,
    rngSeed: state.rngSeed + 1,
    reshuffleThreshold: 3 + (state.reshuffleThreshold % 5),
    investigationHistory: state.investigationHistory.map((h) => ({
      ...h, result: roles[players.findIndex((p) => p.id === h.targetId)] === 'citizen' ? 'citizen' as const : 'mob' as const,
    })),
  };
}

const seen = collect(3, [5, 6, 7, 8, 9, 10], 40);

describe('no peeking', () => {
  it('does and says exactly the same when only hidden things change', () => {
    const rng = mulberry32(7);
    let rolesMoved = 0;
    let cardsMoved = 0;
    for (const s of seen) {
      const other = redeal(s, rng);
      if (!other) continue;
      const { view } = s;
      const again = viewOf(other, view.meId, view.seed, structuredClone(view.record), structuredClone(view.own));
      expect(again).toEqual(view);
      const persona = personaOf(s.seat, 1);
      if (s.action) expect(brain.decideAction(again, persona)).toEqual(brain.decideAction(view, persona));
      else expect(brain.decideTalk(again, s.moment!, persona)).toEqual(brain.decideTalk(view, s.moment!, persona));
      if (other.players.some((p, i) => p.role !== s.state.players[i].role)) rolesMoved++;
      else cardsMoved++;
    }
    expect(rolesMoved).toBeGreaterThan(300);
    expect(cardsMoved).toBeGreaterThan(100);
  });

  it('answers the same view the same way, whatever it was asked in between', () => {
    const sample = seen.filter((_, i) => i % 5 === 0);
    const ask = (s: Seen) => (s.action
      ? brain.decideAction(s.view, personaOf(s.seat, 2))
      : brain.decideTalk(s.view, s.moment!, personaOf(s.seat, 2)));
    const forwards = sample.map(ask);
    const backwards = [...sample].reverse().map(ask).reverse();
    expect(backwards).toEqual(forwards);
  });

  it('changes nothing it is given', () => {
    for (const s of seen.filter((_, i) => i % 9 === 0)) {
      const copy = structuredClone(s.view);
      if (s.action) brain.decideAction(s.view, personaOf(s.seat, 1));
      else brain.decideTalk(s.view, s.moment!, personaOf(s.seat, 1));
      expect(s.view).toEqual(copy);
    }
  });
});

describe('and not blind', () => {
  const steady = { ...personaOf(0, 1), nerve: 0.5 };

  it('votes on what a check really said', () => {
    let changed = 0;
    let total = 0;
    const blocks = { citizen: 0, mob: 0 };
    for (const s of seen) {
      if (s.action?.type !== 'vote' || s.view.state.myRole !== 'citizen') continue;
      const target = s.view.state.nominatedCommissionerId!;
      if (target === s.view.meId || s.view.own.checks.length > 0) continue;
      const knowing = (result: 'citizen' | 'mob'): BotView => ({
        ...s.view, own: { ...s.view.own, checks: [{ round: 1, targetId: target, result }] },
      });
      const clean = brain.decideAction(knowing('citizen'), steady);
      const dirty = brain.decideAction(knowing('mob'), steady);
      total++;
      if (JSON.stringify(clean) !== JSON.stringify(dirty)) changed++;
      if (clean.type === 'vote' && clean.vote === 'block') blocks.citizen++;
      if (dirty.type === 'vote' && dirty.vote === 'block') blocks.mob++;
    }
    expect(blocks.mob).toBeGreaterThan(blocks.citizen * 2);
    expect(total).toBeGreaterThan(50);
    expect(changed / total).toBeGreaterThan(0.4);
  });

  it('plays its hand by its side', () => {
    let kept = 0;
    let total = 0;
    for (const s of seen) {
      const cards = s.view.priv.commissionerCards;
      if (!cards || cards[0].type === cards[1].type || s.view.state.myRole !== 'citizen') continue;
      const { view } = s;
      const honest = brain.decideAction(view, steady);
      expect(honest).toEqual({ type: 'commissioner-discard', cardIndex: cards.findIndex((c) => c.type === 'bad') });
      const mate = view.record.seats.find((p) => p.id !== view.meId && !view.record.clearedIds.includes(p.id) && !view.record.executedIds.includes(p.id))!.id;
      const crooked: BotView = {
        ...view,
        priv: { ...view.priv, role: 'mob-soldier', knownAllies: [mate], mobBossId: mate },
        state: { ...view.state, myRole: 'mob-soldier', myKnownAllies: [mate] },
      };
      total++;
      if (JSON.stringify(brain.decideAction(crooked, steady)) !== JSON.stringify(honest)) kept++;
    }
    expect(total).toBeGreaterThan(10);
    expect(kept / total).toBeGreaterThan(0.3);
  });

  it('calls out a Mayor who lies about the cards', () => {
    // I was Commissioner, held two corrupt, and the Mayor says one of them was virtuous.
    let checked = 0;
    for (const s of seen) {
      if (s.moment?.kind !== 'claims-in') continue;
      const { round } = s.moment;
      const r = s.view.record.rounds.find((x) => x.round === round)!;
      if (r.nomineeId !== s.view.meId || r.enacted !== 'bad') continue;
      const others = s.view.record.claims.filter((c) => c.round !== round || (c.claim.kind !== 'drew' && c.claim.kind !== 'handed'));
      const view: BotView = {
        ...s.view,
        record: {
          ...s.view.record,
          claims: [
            ...others,
            { round, speakerId: r.mayorId, claim: { kind: 'drew', corrupt: 2, gave: 1 } },
            { round, speakerId: s.view.meId, claim: { kind: 'handed', corrupt: 2 } },
          ],
        },
      };
      const [line] = brain.decideTalk(view, s.moment, steady);
      expect(line).toMatchObject({ act: 'accuse', targetId: r.mayorId, reason: { kind: 'claims-clash', round } });
      expect(line.urgency).toBeGreaterThan(0.9);
      checked++;
    }
    expect(checked).toBeGreaterThan(3);
  });
});
