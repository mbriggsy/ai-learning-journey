/** Whole games through the real room: every size, one to four people, some of them trouble. */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  FakeTable, ScriptedHuman, noisyBrain, plainVoice, seat, type HumanHabits,
} from '../../helpers/fake-room';
import { brain } from '../../../src/server/bots/brain';
import { voice } from '../../../src/server/bots/voice';

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => { errors = vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { errors.mockRestore(); });

const CHATTY: HumanHabits = { answers: 1, speaksUp: 0.15 };
const SILENT: HumanHabits = { answers: 0 };
const SLOW: HumanHabits = { answers: 0.5, thinks: [15_000, 60_000] };
const FLAKY: HumanHabits = { answers: 0.5, drops: 0.04, awayFor: 25_000 };
const PEOPLE = [CHATTY, SILENT, SLOW, FLAKY];

function start(size: number, people: number, seed: number, habits: HumanHabits[]) {
  const { table, people: clients } = seat(people, size - people, { seed });
  const humans = clients.map((c, i) => new ScriptedHuman(table, c, habits[i % habits.length]));
  table.tv.send({ type: 'start-game', payload: {} });
  return { table, humans };
}

describe('a full game always finishes', () => {
  for (let size = 5; size <= 10; size++) {
    for (let people = 1; people <= 4; people++) {
      it(`${size} seats, ${people} of them people`, () => {
        for (let seed = 1; seed <= 4; seed++) {
          const habits = Array.from({ length: people }, (_, i) => PEOPLE[(seed + i) % PEOPLE.length]);
          const { table } = start(size, people, seed * 100 + size * 10 + people, habits);
          const end = table.playToEnd();
          expect(end.winner).not.toBeNull();
          expect(end.players).toHaveLength(size);
        }
        expect(errors).not.toHaveBeenCalled();
      });
    }
  }

  it('even when someone walks out and never returns, if another person is still playing', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { table } = start(6, 2, seed, [{ leavesInRound: 2 }, {}]);
      expect(table.playToEnd().winner).not.toBeNull();
    }
  });

  it('even when the brain throws on every call', () => {
    const no = () => { throw new Error('no'); };
    const { table, people } = seat(1, 7, { brain: { decideAction: no, decideTalk: no } });
    new ScriptedHuman(table, people[0]);
    table.tv.send({ type: 'start-game', payload: {} });
    expect(table.playToEnd().winner).not.toBeNull();
    expect(errors).toHaveBeenCalled();
  });

  it('even when the brain only picks illegal moves, and the voice breaks', () => {
    const no = () => { throw new Error('no'); };
    const { table, people } = seat(1, 9, {
      brain: { ...noisyBrain(), decideAction: (view) => ({ type: 'nominate', targetId: view.meId }) },
      voice: { ...plainVoice(), speak: no, humanLine: no },
    });
    new ScriptedHuman(table, people[0]);
    table.tv.send({ type: 'start-game', payload: {} });
    expect(table.playToEnd().winner).not.toBeNull();
  });
});

describe('with the real brain and voice', () => {
  for (let size = 5; size <= 10; size++) {
    it(`${size} seats: finishes in good time, with no illegal move and no missing words`, () => {
      for (let seed = 1; seed <= 3; seed++) {
        const { table, people } = seat(2, size - 2, { seed: seed + size * 10, brain, voice });
        expect(table.ai).toHaveLength(size - 2);
        people.forEach((p, i) => new ScriptedHuman(table, p, [CHATTY, SILENT][i]));
        table.tv.send({ type: 'start-game', payload: {} });
        const began = table.clock.now();
        table.playToEnd();
        expect(table.clock.now() - began).toBeLessThan(20 * 60_000);
      }
      expect(errors).not.toHaveBeenCalled();
    });
  }
});

describe('the talk during a game', () => {
  it('is one speaker at a time, each line up long enough to read', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const { table, humans } = start(7, 2, seed, [CHATTY]);
      const shown: { id: number; at: number; holdMs: number; text: string; isAI: boolean }[] = [];
      table.tv.onmessage = (msg) => {
        if (msg.type !== 'table-talk') return;
        for (const line of msg.payload.lines.slice(shown.length)) shown.push({ ...line, at: table.clock.now() });
      };
      table.playToEnd();
      table.clock.advance(60_000);
      expect(shown.length).toBeGreaterThan(5);
      shown.forEach((line, i) => {
        expect(line.id).toBe(i + 1);
        if (line.isAI) expect(line.holdMs).toBe(Math.min(6500, 1800 + 55 * line.text.length));
        if (i > 0) expect(line.at - shown[i - 1].at).toBeGreaterThanOrEqual(shown[i - 1].holdMs);
      });
      // Phones get the same lines. The TV is never asked anything.
      expect(humans[0].client.talk!.lines).toEqual(table.tv.talk!.lines);
      for (const msg of table.tv.inbox) {
        if (msg.type !== 'table-talk') continue;
        expect(msg.payload.asks).toEqual([]);
        expect(msg.payload.canSpeak).toBe(false);
      }
    }
  });

  it('only comes from the living, apart from last words and after the end', () => {
    let lastWords = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { table } = start(9, 1, seed, [CHATTY]);
      let seen = 0;
      table.tv.onmessage = (msg) => {
        if (msg.type !== 'table-talk' || table.tv.game.phase === 'game-over') return;
        for (const line of msg.payload.lines.slice(seen)) {
          const speaker = table.tv.game.players.find((p) => p.id === line.speakerId)!;
          if (!line.isAI || speaker.isAlive) continue;
          expect(line.text).toContain('last-words');
          lastWords++;
        }
        seen = msg.payload.lines.length;
      };
      table.playToEnd();
      const before = table.tv.talk!.lines.length;
      table.clock.advance(60_000);
      const after = table.tv.talk!.lines.slice(before).filter((l) => l.isAI);
      expect(after.length).toBeLessThanOrEqual(3);
      expect(after.length).toBeGreaterThan(0);
      after.forEach((l) => expect(l.text).toContain('confess'));
    }
    expect(lastWords).toBeGreaterThan(0);
  });

  it('is shared around', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { table } = start(8, 1, seed, [SILENT]);
      table.playToEnd();
      const counts = new Map<string, number>();
      const volunteered = table.tv.talk!.lines.filter((l) => l.isAI && !(l.claim && 'corrupt' in l.claim));
      for (const l of volunteered) counts.set(l.speakerId, (counts.get(l.speakerId) ?? 0) + 1);
      if (volunteered.length >= 14) {
        expect(Math.max(...counts.values())).toBeLessThanOrEqual(Math.ceil(volunteered.length * 0.35));
      }
    }
  });
});
