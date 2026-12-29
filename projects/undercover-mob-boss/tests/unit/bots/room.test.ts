/** AI seats, the one door, table talk from people, and the table without any AI players. */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  FakeClient, FakeTable, ScriptedHuman, noisyBrain, plainVoice, seat,
} from '../../helpers/fake-room';
import type { Brain } from '../../../src/server/bots/types';
import type { HostState, LobbyState, PlayerState } from '../../../src/shared/protocol';
import { possibleClaims } from '../../../src/shared/table-talk';

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { errors.mockRestore(); });

const setAI = (from: FakeClient, count: unknown) => from.send({ type: 'set-ai-players', payload: { count } });
const startGame = (table: FakeTable) => table.tv.send({ type: 'start-game', payload: {} });
const reset = (table: FakeTable) => table.tv.send({ type: 'reset-to-lobby', payload: {} });
const names = (table: FakeTable) => (table.tv.lobby as LobbyState).players.map((p) => p.name);

/** Step until the TV shows something. */
function until(table: FakeTable, seen: (s: HostState) => boolean): void {
  for (let i = 0; i < 5000; i++) {
    if (seen(table.tv.game)) return;
    if (!table.clock.step()) throw new Error('nothing left to happen');
  }
  throw new Error('never happened');
}

/** A brain that always approves and enacts, so policies come quickly. */
const agreeable = (seed = 1): Brain => {
  const base = noisyBrain(seed);
  return {
    ...base,
    decideAction: (view) =>
      view.state.subPhase === 'election-voting'
        ? { type: 'vote', playerId: view.meId, vote: 'approve' }
        : base.decideAction(view, null as never),
  };
};

describe('dealing in AI players', () => {
  it('makes the count exact, with names, taglines and a connected look', () => {
    const { table } = seat(2, 4);
    expect(table.ai).toHaveLength(4);
    for (const p of (table.tv.lobby as LobbyState).players.filter((x) => x.isAI)) {
      expect(p.isConnected).toBe(true);
      expect(p.tagline).toMatch(/^Tagline/);
    }
    const four = table.ai.map((p) => p.id);
    setAI(table.tv, 2);
    expect(table.ai.map((p) => p.id)).toEqual(four.slice(0, 2)); // last in, first out
    setAI(table.tv, 0);
    expect(names(table)).toEqual(['Hum0', 'Hum1']);
  });

  it('stops at ten seats, and shrugs off nonsense', () => {
    const { table } = seat(3, 50);
    expect(table.ai).toHaveLength(7);
    setAI(table.tv, -3);
    expect(table.ai).toHaveLength(0);
    for (const junk of ['4', 2.5, null, undefined, {}, NaN]) setAI(table.tv, junk);
    expect(table.ai).toHaveLength(0);
  });

  it('is for the host, in the lobby', () => {
    const { table, people } = seat(1, 5);
    setAI(people[0], 2);
    expect(table.ai).toHaveLength(5);
    expect(people[0].errors).toEqual(['INVALID_ACTION']);
    startGame(table);
    setAI(table.tv, 2);
    expect(table.tv.errors).toEqual(['WRONG_PHASE']);
    expect(table.tv.game.players).toHaveLength(6);
  });

  it('never reuses a name at the table, and brings a different crowd to each room', () => {
    const table = new FakeTable({ voice: plainVoice(10) });
    table.join('bot3');
    setAI(table.tv, 9);
    expect(names(table).filter((n) => n.toLowerCase() === 'bot3')).toEqual(['bot3']);
    expect(new Set(names(table)).size).toBe(10);
    const crowds = [1, 2, 3, 4, 5].map((seed) => names(seat(1, 4, { seed }).table).slice(1).join());
    expect(new Set(crowds).size).toBeGreaterThan(1);
  });

  it('kick removes one', () => {
    const { table } = seat(1, 5);
    const [first, ...rest] = table.ai;
    table.tv.send({ type: 'kick', payload: { targetPlayerId: first.id } });
    expect(table.ai).toEqual(rest);
  });

  it('a person joining a full table gets the chair of the last one dealt in', () => {
    const { table } = seat(2, 8);
    const before = table.ai.map((p) => p.id);
    const late = table.join('Late');
    expect(late.errors).toEqual([]);
    expect(late.playerId).not.toBe('');
    expect(table.ai.map((p) => p.id)).toEqual(before.slice(0, 7));
    expect((table.tv.lobby as LobbyState).players).toHaveLength(10);
  });

  it('a full table of people is still full', () => {
    const { table } = seat(10, 0);
    expect(table.join('Late').errors).toEqual(['ROOM_FULL']);
  });

  it('needs five seats and one person', () => {
    const few = seat(1, 3).table;
    startGame(few);
    expect(few.tv.errors).toEqual(['INVALID_ACTION']);
    const nobody = seat(0, 6).table;
    startGame(nobody);
    expect(nobody.tv.errors).toEqual(['INVALID_ACTION']);
    const enough = seat(1, 4).table;
    startGame(enough);
    expect(enough.tv.game.phase).toBe('role-reveal');
  });
});

describe('an AI seat', () => {
  it("can't be taken by typing its name, in the lobby or mid-game", () => {
    const { table } = seat(1, 5);
    const name = table.ai[0].name;
    expect(table.join(name).errors).toEqual(['NAME_TAKEN']);
    startGame(table);
    const thief = table.join(name.toUpperCase());
    expect(thief.errors).toEqual(['NAME_TAKEN']);
    expect(thief.state).toBeNull();
  });

  it('is marked for everyone, and nobody else is', () => {
    const { table, people } = seat(2, 4);
    startGame(table);
    for (const state of [table.tv.game, people[0].game]) {
      expect(state.players.map((p) => p.isAI)).toEqual([undefined, undefined, true, true, true, true]);
      expect(state.players.every((p) => p.isConnected)).toBe(true);
      expect('isAI' in state.players[0]).toBe(false);
    }
  });

  it('plays again with the same faces and no memory of the last game', () => {
    const seen: number[] = [];
    const brain = agreeable();
    const { table, people } = seat(1, 5, {
      brain: { ...brain, decideTalk: (view, moment, persona) => {
        if (moment.kind === 'nominated') seen.push(view.record.rounds.length + view.record.claims.length + view.own.hands.length);
        return brain.decideTalk(view, moment, persona);
      } },
    });
    new ScriptedHuman(table, people[0]);
    const crowd = table.ai;
    startGame(table);
    table.playToEnd();
    const firstKey = table.tv.talk!.gameKey;
    expect(Math.max(...seen)).toBeGreaterThan(3);
    reset(table);
    expect(table.ai).toEqual(crowd);
    expect(table.tv.talk).toEqual({ gameKey: '', lines: [], asks: [], canSpeak: false });
    expect(table.clock.pending).toBe(0);

    seen.length = 0;
    startGame(table);
    expect(table.tv.talk!.gameKey).not.toBe(firstKey);
    expect(table.tv.talk!.lines).toEqual([]);
    until(table, (s) => s.subPhase === 'election-result');
    if (seen.length > 0) expect(Math.max(...seen)).toBeLessThanOrEqual(1);
    table.playToEnd();
  });
});

describe('the one door', () => {
  it('ignores a move whose turn has passed, even if its timer still fires', () => {
    const moves: string[] = [];
    const brain = agreeable();
    const { table, people } = seat(1, 5, {
      brain: { ...brain, decideAction: (view, p) => { moves.push(view.state.subPhase!); return brain.decideAction(view, p); } },
    });
    // A clock that can't cancel: every stale timer comes back to haunt the room.
    table.clock.clearTimeout = () => {};
    new ScriptedHuman(table, people[0]);
    startGame(table);
    until(table, (s) => s.subPhase === 'nomination-pending');
    reset(table);
    const lobby = table.tv.inbox.length;
    moves.length = 0;
    table.clock.advance(10 * 60_000);
    expect(moves).toEqual([]);
    expect(table.tv.inbox.length).toBe(lobby);
    startGame(table);
    expect(table.playToEnd().winner).not.toBeNull();
    expect(errors).not.toHaveBeenCalled();
  });

  it('falls back to a legal move and logs it when the brain asks for a wrong one', () => {
    const { table, people } = seat(1, 5, {
      brain: { decideTalk: () => [], decideAction: () => ({ type: 'advance-display' }) },
    });
    new ScriptedHuman(table, people[0]);
    startGame(table);
    until(table, (s) => s.subPhase === 'election-result');
    expect(errors.mock.calls.some(([m]) => String(m).includes('illegal move'))).toBe(true);
    // The person playing never hears about it.
    expect(people[0].errors).toEqual([]);
  });

  it("doesn't let bots keep an abandoned game alive", () => {
    const { table, people } = seat(1, 6);
    startGame(table);
    const human = people[0];
    human.send({ type: 'action', payload: { type: 'acknowledge-role' } });
    const due = table.alarms.at(-1)!;
    const alarms = table.alarms.length;
    // Bots play on until the table needs the person, who has wandered off.
    until(table, (s) => s.waitingOnPlayerIds.join() === human.playerId && s.round > 0 && s.phase !== 'role-reveal');
    expect(table.alarms).toHaveLength(alarms);
    table.clock.advance(due - table.clock.now());
    table.room.onAlarm();
    expect(table.tv.game.winReason).toBe('Game abandoned due to inactivity');
    expect(table.clock.pending).toBe(0);
    expect(human.talk).toMatchObject({ asks: [], canSpeak: false });
  });

  it('keeps human pace: roles 1-4 s, votes 1.5-5 s and never two at once', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { table, people } = seat(1, 7, { seed });
      startGame(table);
      const t0 = table.clock.now();
      const acks: number[] = [];
      const votes: number[] = [];
      let voteStart = 0;
      table.tv.onmessage = (msg) => {
        if (msg.type !== 'state-update' || !('waitingOnPlayerIds' in msg.payload)) return;
        const s = msg.payload;
        if (s.phase === 'role-reveal') acks.push(table.clock.now() - t0);
        if (s.subPhase === 'election-voting') {
          if (s.waitingOnPlayerIds.length === 8) voteStart = table.clock.now();
          else votes.push(table.clock.now() - voteStart);
        }
      };
      until(table, (s) => s.waitingOnPlayerIds.join() === people[0].playerId);
      expect(acks).toHaveLength(7);
      expect(acks[0]).toBeGreaterThanOrEqual(1000);
      expect(acks[6]).toBeLessThanOrEqual(4000);
      people[0].send({ type: 'action', payload: { type: 'acknowledge-role' } });
      const mayor = table.tv.game.players.find((p) => p.isMayor)!;
      if (!mayor.isAI) people[0].send({ type: 'action', payload: { type: 'nominate', targetId: table.ai[0]?.id ?? table.tv.game.players[1].id } });
      until(table, (s) => s.subPhase === 'election-voting' && s.waitingOnPlayerIds.join() === people[0].playerId);
      expect(votes).toHaveLength(7);
      expect(votes[0]).toBeGreaterThanOrEqual(1500);
      expect(votes[6]).toBeLessThanOrEqual(5000);
      expect(new Set(votes).size).toBe(7);
    }
  });

  it('holds the game while nobody is connected, and picks it up again', () => {
    const { table, people } = seat(1, 6);
    startGame(table);
    people[0].send({ type: 'action', payload: { type: 'acknowledge-role' } });
    until(table, (s) => s.phase === 'nomination');
    people[0].drop();
    table.tv.drop();
    expect(table.clock.pending).toBe(0);
    table.clock.advance(60 * 60_000);
    const back = people[0].reconnect();
    const tv = table.tv.reconnect();
    expect(back.game.subPhase).toBe('nomination-pending');
    expect(tv.talk).not.toBeNull();
    expect(table.clock.pending).toBeGreaterThan(0);
    new ScriptedHuman(table, back);
    back.send({ type: 'join', payload: { name: 'Hum0', sessionToken: back.state!.sessionToken } });
    for (let i = 0; i < 20_000 && tv.game.phase !== 'game-over'; i++) table.clock.step();
    expect(tv.game.phase).toBe('game-over');
  });

  it("only plays for a missing person after two minutes, and not once they're back", () => {
    const { table, people } = seat(2, 4);
    startGame(table);
    people[0].send({ type: 'action', payload: { type: 'acknowledge-role' } });
    people[1].drop();
    table.clock.advance(119_000);
    expect(table.tv.game.phase).toBe('role-reveal');
    const back = people[1].reconnect();
    table.clock.advance(10 * 60_000);
    expect(table.tv.game.phase).toBe('role-reveal');
    back.drop();
    table.clock.advance(121_000);
    expect(table.tv.game.phase).not.toBe('role-reveal');
  });

  it('waits for a lone person for as long as it takes', () => {
    const { table, people } = seat(1, 5);
    startGame(table);
    people[0].drop();
    table.clock.advance(60 * 60_000);
    expect(table.tv.game.phase).toBe('role-reveal');
  });
});

describe('people at the table', () => {
  /** Two people, everyone approves, and we stop when a person is asked about a policy. */
  function asked(kind: 'drew' | 'handed', seed = 1) {
    for (let s = seed; s < seed + 40; s++) {
      const { table, people } = seat(3, 4, { seed: s, brain: agreeable(s) });
      people.forEach((p) => new ScriptedHuman(table, p, { answers: 0, speaksUp: 0 }));
      startGame(table);
      for (let i = 0; i < 600 && table.tv.game.phase !== 'game-over'; i++) {
        table.clock.step();
        const who = people.find((p) => p.talk?.asks.some((a) => a.kind === kind));
        if (who) return { table, people, who, ask: who.talk!.asks.find((a) => a.kind === kind)! };
      }
    }
    throw new Error('nobody was ever asked');
  }

  for (const kind of ['drew', 'handed'] as const) {
    it(`asked '${kind}': told every possible story, heard once, then argued about`, () => {
      const { table, people, who, ask } = asked(kind);
      const enacted = table.tv.game.policyHistory.find((p) => p.round === ask.round)!.card.type;
      expect(ask.options).toEqual(possibleClaims(kind, enacted));
      for (const other of [...people, table.tv].filter((p) => p !== who)) {
        expect(other.talk!.asks.some((a) => a.id === ask.id)).toBe(false);
      }

      const lines = () => table.tv.talk!.lines.filter((l) => l.speakerId === who.playerId && l.round === ask.round);
      // A story the facts rule out is refused.
      who.send({ type: 'say', payload: { claim: { kind, corrupt: 3, gave: 0 }, askId: ask.id } });
      expect(who.errors).toEqual(['INVALID_ACTION']);
      who.send({ type: 'say', payload: { claim: ask.options[1], askId: ask.id } });
      who.send({ type: 'say', payload: { claim: ask.options[0], askId: ask.id } });
      expect(who.talk!.asks.some((a) => a.id === ask.id)).toBe(false);
      table.clock.advance(12_000);
      expect(lines().map((l) => l.claim)).toEqual([ask.options[1]]);
      expect(lines()[0].isAI).toBe(false);
    });
  }

  it('silence counts, after about 20 seconds', () => {
    const { table, who, ask } = asked('drew');
    const t0 = table.clock.now();
    while (who.talk!.asks.some((a) => a.id === ask.id)) table.clock.step();
    expect(table.clock.now() - t0).toBe(20_000);
    table.clock.advance(7000);
    expect(table.tv.talk!.lines.filter((l) => l.speakerId === who.playerId).at(-1)!.claim).toEqual({ kind: 'silent' });
  });

  it('a bot Mayor hears the argument out before nominating; a person never has to', () => {
    let botWaits = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const { table, people } = seat(1, 6, { seed, brain: agreeable(seed) });
      new ScriptedHuman(table, people[0], { answers: 1 });
      startGame(table);
      let shown = 0;
      let quietAt = 0;
      let before: string | null = null;
      table.tv.onmessage = (msg) => {
        if (msg.type === 'table-talk') {
          for (const l of msg.payload.lines.slice(shown)) quietAt = table.clock.now() + l.holdMs;
          shown = msg.payload.lines.length;
        }
        if (msg.type !== 'state-update') return;
        const s = msg.payload as HostState;
        if (before === 'nomination-pending' && s.subPhase === 'election-voting' && s.players.find((p) => p.isMayor)!.isAI) {
          expect(table.clock.now()).toBeGreaterThanOrEqual(quietAt);
          botWaits++;
        }
        before = s.subPhase;
      };
      table.playToEnd();
    }
    expect(botWaits).toBeGreaterThan(10);
  });

  it('a person who nominates mid-argument is obeyed at once, and the talk winds down', () => {
    let tried = 0;
    for (let seed = 1; seed <= 60 && tried < 5; seed++) {
      const { table, people } = seat(1, 5, { seed, brain: agreeable(seed) });
      const me = people[0];
      new ScriptedHuman(table, me, { answers: 1, thinks: [500, 600] });
      startGame(table);
      let steps = 0;
      const myChance = () => {
        const s = me.game as PlayerState;
        const last = me.talk?.lines.at(-1);
        return s.subPhase === 'nomination-pending' && s.isMyTurn && last?.isAI === true && last.round === s.round - 1;
      };
      while (table.tv.game.phase !== 'game-over' && !myChance() && steps++ < 3000) table.clock.step();
      if (!myChance()) continue;
      tried++;
      const linesBefore = table.tv.talk!.lines.length;
      const pick = me.game.players.find((p) => p.isAI && p.isAlive && !p.wasLastCommissioner && !p.wasLastMayor)!;
      me.onmessage = null;
      me.send({ type: 'action', payload: { type: 'nominate', targetId: pick.id } });
      expect(table.tv.game.subPhase).toBe('election-voting');
      table.clock.advance(12_000);
      expect(table.tv.talk!.lines.length - linesBefore).toBeLessThanOrEqual(3);
    }
    expect(tried).toBeGreaterThan(0);
  });

  function midGame() {
    const { table, people } = seat(2, 5);
    startGame(table);
    const [me, friend] = people;
    const point = (claim: unknown, from = me) => from.send({ type: 'say', payload: { claim } });
    return { table, me, friend, point, bot: table.tv.game.players.find((p) => p.isAI)! };
  }

  it('pointing at a bot gets an answer from it within about two seconds of the words going up', () => {
    const { table, me, friend, point, bot } = midGame();
    for (const p of [me, friend]) p.send({ type: 'action', payload: { type: 'acknowledge-role' } });
    until(table, (s) => s.phase === 'nomination');
    const t0 = table.clock.now();
    point({ kind: 'accuse', targetId: bot.id });
    while (table.tv.talk!.lines.length < 2) table.clock.step();
    const [mine, theirs] = table.tv.talk!.lines;
    expect(mine).toMatchObject({ speakerId: me.playerId, claim: { kind: 'accuse', targetId: bot.id }, aboutId: bot.id, isAI: false });
    expect(theirs.speakerId).toBe(bot.id);
    expect(table.clock.now() - t0).toBeLessThan(2300);
  });

  it('a bot answers a finger once, not twice in a row', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const { table, people } = seat(1, 5, { seed });
      new ScriptedHuman(table, people[0], { speaksUp: 0.3 });
      startGame(table);
      table.playToEnd();
      const { lines } = table.tv.talk!;
      lines.forEach((l, i) => {
        const next = lines[i + 1];
        if (l.text.includes('defend-self') && next?.speakerId === l.speakerId) expect(next.text).not.toContain('defend-self');
      });
    }
  });

  it('refuses everything that is not a finger or a vouch at a living player', () => {
    const { table, me, friend, point, bot } = midGame();
    point({ kind: 'accuse', targetId: bot.id }); // still looking at roles
    expect(me.talk!.canSpeak).toBe(false);
    for (const p of [me, friend]) p.send({ type: 'action', payload: { type: 'acknowledge-role' } });
    until(table, (s) => s.phase === 'nomination');
    expect(me.talk!.canSpeak).toBe(true);
    for (const bad of [
      null, 'accuse', {}, { kind: 'accuse' }, { kind: 'accuse', targetId: 'nobody' }, { kind: 'accuse', targetId: me.playerId },
      { kind: 'drew', corrupt: 1, gave: 1 }, { kind: 'checked', targetId: bot.id, says: 'mob' }, { kind: 'silent' },
      { kind: 'accuse', targetId: { toString: 1 } },
    ]) point(bad);
    expect(me.errors).toHaveLength(11);
    table.tv.send({ type: 'say', payload: { claim: { kind: 'accuse', targetId: bot.id } } });
    expect(table.tv.errors).toEqual(['INVALID_ACTION']);
    table.clock.advance(1000);
    expect(table.tv.talk!.lines).toEqual([]);
  });

  it('two lines a round, eight seconds apart, and the phone is told when it may speak again', () => {
    const { table, me, friend, point, bot } = midGame();
    // Everyone but one person is ready, then the round waits on that person's vote or pick.
    for (const p of [me, friend]) p.send({ type: 'action', payload: { type: 'acknowledge-role' } });
    until(table, (s) => s.phase === 'nomination');
    point({ kind: 'accuse', targetId: bot.id });
    expect(me.talk!.canSpeak).toBe(false);
    expect(friend.talk!.canSpeak).toBe(true);
    point({ kind: 'accuse', targetId: bot.id });
    expect(me.errors).toHaveLength(1);
    table.clock.advance(8000);
    expect(table.tv.game.round).toBe(1);
    expect(me.talk!.canSpeak).toBe(true);
    point({ kind: 'vouch', targetId: friend.playerId });
    table.clock.advance(20_000);
    expect(table.tv.game.round).toBe(1);
    expect(me.talk!.canSpeak).toBe(false);
    expect(me.errors).toHaveLength(1);
  });

  it('a bot shot while waiting to answer gets last words, not the answer', () => {
    const base = noisyBrain(3);
    let shot = 0;
    for (let seed = 1; seed <= 80 && shot < 3; seed++) {
      const { table, people } = seat(2, 4, {
        seed,
        // Everyone approves and buries virtue, so an execution comes soon.
        brain: { decideTalk: (v, m, p) => (m.kind === 'heard' ? [] : base.decideTalk(v, m, p)), decideAction: (view, p) => {
          if (view.state.subPhase === 'election-voting') return { type: 'vote', playerId: view.meId, vote: 'approve' };
          const cards = view.priv.mayorCards ?? view.priv.commissionerCards;
          if (!cards) return base.decideAction(view, p);
          return {
            type: view.priv.mayorCards ? 'mayor-discard' : 'commissioner-discard',
            cardIndex: Math.max(0, cards.findIndex((c) => c.type === 'good')),
          };
        } },
      });
      const players = people.map((c) => new ScriptedHuman(table, c, { answers: 0, thinks: [100, 200] }));
      startGame(table);
      const scene = () => {
        const s = table.tv.game;
        return s.subPhase === 'policy-enact' && s.badPoliciesEnacted === 4 && s.players.find((p) => p.isCommissioner)!.isAI
          && people.find((c) => s.players.find((p) => p.id === c.playerId)!.isMayor);
      };
      while (table.tv.game.phase !== 'game-over' && !scene()) table.clock.step();
      const mayor = scene();
      if (!mayor) continue;
      players.forEach((h) => { h.client.onmessage = null; });
      const friend = people.find((c) => c !== mayor)!;
      const victim = table.tv.game.players.find((p) => p.isCommissioner)!.id;
      if (!table.tv.game.players.find((p) => p.id === friend.playerId)!.isAlive) continue;
      while (!mayor.talk!.asks.some((a) => a.round === table.tv.game.round)) table.clock.step();
      const ask = mayor.talk!.asks.at(-1)!;
      const said = table.tv.talk!.lines.length;
      mayor.send({ type: 'say', payload: { claim: ask.options[0], askId: ask.id } });
      while (table.tv.talk!.lines.length === said) table.clock.step();
      table.clock.advance(table.tv.talk!.lines.at(-1)!.holdMs + 900);
      // The friend takes the floor, the Commissioner's answer queues behind, and the Mayor shoots.
      friend.send({ type: 'say', payload: { claim: { kind: 'vouch', targetId: mayor.playerId } } });
      table.clock.advance(1300);
      mayor.send({ type: 'action', payload: { type: 'execute', targetId: victim } });
      if ((table.tv.game.phase as string) === 'game-over') continue;
      shot++;
      table.clock.advance(15_000);
      const after = table.tv.talk!.lines.slice(said).filter((l) => l.speakerId === victim).map((l) => l.text);
      expect(after).toHaveLength(1);
      expect(after[0]).toContain('last-words');
    }
    expect(shot).toBe(3);
  });

  it('coming back brings the whole conversation', () => {
    const { table, people } = seat(2, 5, { brain: agreeable() });
    people.forEach((p) => new ScriptedHuman(table, p));
    startGame(table);
    until(table, () => (table.tv.talk?.lines.length ?? 0) > 6);
    people[0].drop();
    table.clock.advance(5000);
    const back = people[0].reconnect();
    expect(back.talk!.lines).toEqual(table.tv.talk!.lines);
  });
});

describe('a table without AI players', () => {
  const everything = (table: FakeTable, clients: FakeClient[]) =>
    [table.tv, ...clients].flatMap((c) => c.inbox).map((m) => JSON.stringify(m));

  it('never hears of them, whatever happens', () => {
    for (let size = 5; size <= 10; size++) {
      const { table, people } = seat(size, 0, { seed: size });
      people.forEach((p, i) => new ScriptedHuman(table, p, i === 0 ? { drops: 0.03, awayFor: 3000 } : {}));
      startGame(table);
      people[1].send({ type: 'say', payload: { claim: { kind: 'accuse', targetId: people[2].playerId } } });
      table.playToEnd();
      reset(table);
      const sent = everything(table, people);
      expect(sent.length).toBeGreaterThan(100);
      for (const msg of sent) {
        expect(msg).not.toContain('table-talk');
        expect(msg).not.toContain('isAI');
        expect(msg).not.toContain('tagline');
      }
      expect(table.clock.pending).toBe(0);
    }
  });

  it('forgets them completely once they are sent home', () => {
    const { table, people } = seat(5, 3);
    setAI(table.tv, 0);
    const mark = [table.tv, ...people].map((c) => c.inbox.length);
    people.forEach((p) => new ScriptedHuman(table, p));
    startGame(table);
    table.playToEnd();
    [table.tv, ...people].forEach((c, i) => {
      for (const msg of c.inbox.slice(mark[i])) expect(JSON.stringify(msg)).not.toMatch(/table-talk|isAI|tagline/);
    });
  });
});
