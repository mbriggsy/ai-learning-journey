/** Faults found by playing whole games through the real TV and phones, with the real brain and voice. */
import { describe, it, expect } from 'vitest';
import { FakeTable, ScriptedHuman, seat } from '../../helpers/fake-room';
import { onRecord } from '../../../src/client/host/talk/on-record';
import { brain } from '../../../src/server/bots/brain/index';
import { voice } from '../../../src/server/bots/voice/index';
import type { SpeechIntent } from '../../../src/server/bots/types';

function sitDown(people: number, ai: number, seed: number) {
  const said: SpeechIntent[] = [];
  const listening = { ...voice, speak: ((...a) => { said.push(a[0]); return voice.speak(...a); }) as typeof voice.speak };
  return { ...seat(people, ai, { seed, brain, voice: listening }), said };
}
const start = (table: FakeTable) => table.tv.send({ type: 'start-game', payload: {} });

function toNomination(seed: number) {
  const at = sitDown(2, 5, seed);
  start(at.table);
  for (const p of at.people) p.send({ type: 'action', payload: { type: 'acknowledge-role' } });
  while (at.table.tv.game.phase !== 'nomination') at.table.clock.step();
  return at;
}

describe('what people say gets an answer', () => {
  it('two people pointing at two gangsters at once: both of them reply', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { table, people } = toNomination(seed);
      const [one, two] = table.tv.game.players.filter((p) => p.isAI);
      people[0].send({ type: 'say', payload: { claim: { kind: 'accuse', targetId: one.id } } });
      people[1].send({ type: 'say', payload: { claim: { kind: 'accuse', targetId: two.id } } });
      table.clock.advance(25_000);
      const speakers = table.tv.talk!.lines.map((l) => l.speakerId);
      expect(speakers, `seed ${seed}`).toContain(one.id);
      expect(speakers, `seed ${seed}`).toContain(two.id);
    }
  });

  it('every finger a person points is answered to their face, whatever else is going on', () => {
    let pointed = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { table, people, said } = sitDown(2, 5, seed);
      people.forEach((p) => new ScriptedHuman(table, p, { speaksUp: 0.6 }));
      start(table);
      table.playToEnd();
      const { lines } = table.tv.talk!;
      const ai = new Set(table.tv.game.players.filter((p) => p.isAI).map((p) => p.id));
      const replies = said.filter((w) => w.act === 'defend-self').map((w) => w.speakerId);
      for (const id of ai) {
        const at = lines.filter((l) => !l.isAI && l.claim?.kind === 'accuse' && l.aboutId === id && l.round < table.tv.game.round - 1);
        const dead = table.tv.game.players.find((p) => p.id === id && !p.isAlive);
        if (at.length === 0 || dead) continue;
        pointed++;
        expect(replies, `seed ${seed}`).toContain(id);
      }
    }
    expect(pointed).toBeGreaterThan(10);
  }, 60_000);

  it('a gangster someone stuck up for says so', () => {
    const { table, people } = toNomination(3);
    const friend = table.tv.game.players.find((p) => p.isAI)!;
    people[0].send({ type: 'say', payload: { claim: { kind: 'vouch', targetId: friend.id } } });
    table.clock.advance(6000);
    expect(table.tv.talk!.lines[1]).toMatchObject({ speakerId: friend.id, aboutId: people[0].playerId });
  });
});

describe('the table waiting on a person', () => {
  it('the TV is told who has been asked, until they answer; phones are not', () => {
    let seen = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { table, people } = sitDown(3, 4, seed);
      people.forEach((p) => new ScriptedHuman(table, p, { answers: 0.5, speaksUp: 0 }));
      start(table);
      while (table.tv.game.phase !== 'game-over' && table.clock.step()) {
        const open = people.filter((p) => p.talk?.asks.length).map((p) => p.playerId).sort();
        const told = [...new Set(table.tv.talk?.asking?.map((a) => a.playerId))].sort();
        expect(told).toEqual(open);
        for (const p of people) expect(p.talk?.asking).toBeUndefined();
        seen += open.length;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('shows them in their chair, with no story yet', () => {
    const record = onRecord([], new Map(), [{ playerId: 'x', kind: 'handed', round: 2 }]);
    expect(record).toEqual({ round: 2, statements: [{ speakerId: 'x', office: 'commissioner', claims: [], thinking: true }] });
  });
});

describe('owning up', () => {
  it('confesses only real lies, and nobody hears a confession as a new accusation', () => {
    let lies = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const { table, people, said } = sitDown(1, 6, seed);
      new ScriptedHuman(table, people[0], {});
      start(table);
      table.playToEnd();
      table.clock.advance(40_000);
      const { lines } = table.tv.talk!;
      const mob = new Set(table.tv.game.players.filter((p) => 'role' in p && p.role !== 'citizen').map((p) => p.id));
      for (const { act, claim, speakerId } of said) {
        if (act !== 'confess') continue;
        if (!claim) continue;
        expect(mob.has(speakerId)).toBe(true);
        lies++;
        if (claim.kind === 'accuse') expect(mob.has(claim.targetId)).toBe(false);
        if (claim.kind === 'vouch') expect(mob.has(claim.targetId)).toBe(true);
        if (claim.kind === 'checked') expect(claim.says === 'mob').toBe(!mob.has(claim.targetId));
        expect(lines.some((l) => l.speakerId === speakerId && l.claim?.kind === claim.kind)).toBe(true);
      }
      const endedAt = said.findIndex((w) => w.act === 'confess');
      if (endedAt >= 0) expect(said.slice(endedAt).every((w) => w.act !== 'defend-self' && w.act !== 'accuse')).toBe(true);
    }
    expect(lies).toBeGreaterThan(5);
  }, 60_000);
});

describe('play again', () => {
  it("keeps the gangsters, but not last game's jokes", () => {
    for (let seed = 1; seed <= 4; seed++) {
      const { table, people } = sitDown(2, 5, seed);
      people.forEach((p) => new ScriptedHuman(table, p, {}));
      const evening: string[][] = [];
      for (let game = 0; game < 2; game++) {
        start(table);
        table.playToEnd();
        evening.push(table.tv.talk!.lines.filter((l) => l.isAI).map((l) => l.text));
        table.tv.send({ type: 'reset-to-lobby', payload: {} });
      }
      expect(evening[1].length).toBeGreaterThan(0);
      expect(evening[1].filter((text) => evening[0].includes(text))).toEqual([]);
    }
  }, 30_000);
});

describe('one reaction is enough', () => {
  it('nobody groans twice over the same policy', () => {
    let groans = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const { table, people, said } = sitDown(2, 6, seed);
      people.forEach((p) => new ScriptedHuman(table, p, {}));
      start(table);
      table.playToEnd();
      const over = said.filter((w) => w.act.startsWith('react') && w.reason).map((w) => w.reason!.round);
      groans += over.length;
      expect(new Set(over).size, `seed ${seed}: ${over}`).toBe(over.length);
    }
    expect(groans).toBeGreaterThan(10);
  }, 30_000);
});

describe('somebody gets shot', () => {
  it('a person gets a send-off, and it is about them and not about a policy', () => {
    let shot = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { table, people, said } = sitDown(4, 2, seed);
      people.forEach((p) => new ScriptedHuman(table, p, { speaksUp: 0 }));
      start(table);
      let heard = 0;
      const dead = new Set<string>();
      while (table.tv.game.phase !== 'game-over' && table.clock.step()) {
        for (const p of table.tv.game.players) {
          if (p.isAlive || dead.has(p.id)) continue;
          dead.add(p.id);
          // The gun going off when both gangsters are gone, or holding it, gets no comment.
          const free = table.tv.game.players.filter((x) => x.isAI && x.isAlive && !x.wasLastMayor);
          if (p.isAI || free.length === 0) continue;
          shot++;
          heard = said.length;
          table.clock.advance(9000); // whoever was already talking finishes first
          if (table.tv.game.phase === 'game-over') continue;
          const sentOff = said.slice(heard).some((w) => w.act.startsWith('react') && w.targetId === p.id);
          expect(sentOff, `seed ${seed}`).toBe(true);
        }
      }
      for (const w of said.filter((x) => x.act.startsWith('react') && x.targetId)) expect(dead.has(w.targetId!)).toBe(true);
    }
    expect(shot).toBeGreaterThan(3);
  }, 60_000);

  it('nobody shouts about cards over a body', () => {
    const record = { seats: [{ id: 'me', name: 'Me' }, { id: 'x', name: 'Dana' }], rounds: [], claims: [], clearedIds: [], executedIds: ['x'] };
    for (const persona of voice.cast) {
      for (const act of ['react-good', 'react-bad'] as const) {
        for (let seed = 0; seed < 20; seed++) {
          const line = voice.speak({ act, speakerId: 'me', targetId: 'x', claim: null, reason: null, urgency: 1 }, persona, record, new Set(), seed);
          expect(line).toContain('Dana');
          expect(line).not.toMatch(/corrupt|virtuous/i);
        }
      }
    }
  });
});
