import { describe, expect, it } from 'vitest';
import { getWaitingLabel } from '../../../src/client/host/components/waiting-label';
import { offerFor } from '../../../src/client/host/components/gangster-offer';
import { CAST_FACES, faceFor, glowFor, portraitSvg } from '../../../src/client/host/components/portraits';
import { noteGovernment, onRecord, type Governments } from '../../../src/client/host/talk/on-record';
import { cast } from '../../../src/server/bots/voice/cast';
import type { HostState, PublicPlayer } from '../../../src/shared/protocol';
import type { Claim, TalkLine } from '../../../src/shared/table-talk';

const seat = (name: string, isAI = false, more: Partial<PublicPlayer> = {}): PublicPlayer => ({
  id: name, name, isAlive: true, isMayor: false, isCommissioner: false, wasLastMayor: false,
  wasLastCommissioner: false, isConnected: true, ...(isAI ? { isAI: true as const } : {}), ...more,
});

describe('waiting label', () => {
  const people = ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo'].map((n) => seat(n));
  const gangsters = ['Velvet', 'Hearse'].map((n) => seat(n, true));
  const label = (players: PublicPlayer[], ids: string[]) => getWaitingLabel({ players, waitingOnPlayerIds: ids });

  it('is what it always was without gangsters', () => {
    expect(label(people, [])).toBe('');
    expect(label(people, ['gone'])).toBe('');
    expect(label(people, ['Ann', 'Bo'])).toBe('Waiting on Ann, Bo');
    expect(label(people, ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo'])).toBe('Waiting on Ann, Bo, Cy, Di +2 more');
  });

  it('names the people, not the crowd', () => {
    const all = [...gangsters, ...people];
    expect(label(all, ['Velvet', 'Hearse', 'Bo'])).toBe('Waiting on Bo');
    expect(label(all, ['Velvet'])).toBe('Waiting on Velvet');
    expect(label(all, ['Velvet', 'Hearse'])).toBe('Waiting on the gangsters');
  });
});

describe('lobby offer', () => {
  it('is the next step below 5 people, an aside from 5, and gone when full or empty', () => {
    expect([0, 1, 2, 3, 4, 5, 9, 10].map((n) => offerFor(n, 0).mode)).toEqual(
      ['none', 'main', 'main', 'main', 'main', 'quiet', 'quiet', 'none'],
    );
    expect(offerFor(2, 0).headline).toBe('Two of you? Deal in the gangsters.');
  });

  it('one press seats 7, or one more than are here', () => {
    expect([1, 2, 4, 6, 7, 9].map((n) => offerFor(n, 0).seats)).toEqual([7, 7, 7, 7, 8, 10]);
  });

  it('keeps the table between 5 and 10 with at least one gangster', () => {
    for (let people = 1; people < 10; people++) {
      const { minSeats, maxSeats, seats } = offerFor(people, 0);
      expect(minSeats).toBe(Math.max(5, people + 1));
      expect(maxSeats).toBe(10);
      expect(seats).toBeGreaterThanOrEqual(minSeats);
      expect(seats).toBeLessThanOrEqual(maxSeats);
    }
    expect(offerFor(2, 5)).toMatchObject({ mode: 'dealt', seats: 7 });
  });
});

describe('faces', () => {
  it('every cast member has a face and a colour of their own', () => {
    const faces = cast.map((p) => faceFor(p.name));
    expect(faces).not.toContain('stranger');
    expect(new Set(faces).size).toBe(cast.length);
    expect(new Set(cast.map((p) => glowFor(p.name))).size).toBe(cast.length);
  });

  it('a name with no face gets the stranger, even one every object has', () => {
    expect(faceFor('Nobody')).toBe('stranger');
    expect(faceFor('constructor')).toBe('stranger');
  });

  it('drawings on one page never share an id', () => {
    const ids = [...CAST_FACES, ...CAST_FACES].flatMap((f) => [...portraitSvg(f, 'face').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('on the record', () => {
  let id = 0;
  const said = (round: number, speakerId: string, claim: Claim | null): TalkLine =>
    ({ id: id++, round, speakerId, text: '', claim, aboutId: null, isAI: true, holdMs: 1 });
  const state = (round: number, players: PublicPlayer[]) => ({ round, players }) as HostState;

  it('sets the two stories side by side, Mayor first', () => {
    const record = onRecord([
      said(3, 'com', { kind: 'handed', corrupt: 2 }),
      said(3, 'may', { kind: 'drew', corrupt: 2, gave: 1 }),
      said(3, 'x', { kind: 'accuse', targetId: 'may' }),
    ], new Map());
    expect(record).toEqual({
      round: 3,
      statements: [
        { speakerId: 'may', office: 'mayor', claims: [{ kind: 'drew', corrupt: 2, gave: 1 }] },
        { speakerId: 'com', office: 'commissioner', claims: [{ kind: 'handed', corrupt: 2 }] },
      ],
    });
  });

  it('keeps the last government until the next one speaks', () => {
    const lines = [said(3, 'may', { kind: 'drew', corrupt: 1, gave: 1 }), said(4, 'x', { kind: 'vouch', targetId: 'may' })];
    expect(onRecord(lines, new Map())?.round).toBe(3);
    lines.push(said(4, 'y', { kind: 'handed', corrupt: 0 }));
    expect(onRecord(lines, new Map())).toMatchObject({ round: 4, statements: [{ speakerId: 'y' }] });
  });

  it('files silence under the chair they sat in', () => {
    const governments: Governments = new Map();
    noteGovernment(governments, state(3, [seat('may', true, { isMayor: true }), seat('com', true, { isCommissioner: true })]));
    noteGovernment(governments, state(4, [seat('may', true), seat('com', true, { isMayor: true })]));
    const record = onRecord([said(3, 'com', { kind: 'silent' }), said(3, 'may', { kind: 'silent' })], governments);
    expect(record?.statements.map((s) => s.office)).toEqual(['mayor', 'commissioner']);
  });

  it('is empty until someone answers for their cards', () => {
    expect(onRecord([said(1, 'a', null), said(1, 'a', { kind: 'accuse', targetId: 'b' })], new Map())).toBeNull();
  });
});
