import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTalkPlayer } from '../../../src/client/host/talk/talk-player';
import type { TalkLine } from '../../../src/shared/table-talk';

const line = (id: number, holdMs = 4000): TalkLine => ({
  id, round: 1, speakerId: 'a', text: `line ${id}`, claim: null, aboutId: null, isAI: true, holdMs,
});
const talk = (gameKey: string, ids: number[]) => ({ gameKey, lines: ids.map((id) => line(id)), asks: [], canSpeak: false });

describe('TV talk player', () => {
  let shown: (number | null)[];
  let player: ReturnType<typeof createTalkPlayer>;

  beforeEach(() => {
    vi.useFakeTimers();
    shown = [];
    player = createTalkPlayer((l) => shown.push(l?.id ?? null));
  });
  afterEach(() => vi.useRealTimers());

  it('holds a line for holdMs, then clears the stage', () => {
    player.receive(talk('g', [1]));
    expect(shown).toEqual([1]);
    vi.advanceTimersByTime(3999);
    expect(shown).toEqual([1]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([1, null]);
  });

  it('shows each line once, though every message repeats the whole game', () => {
    player.receive(talk('g', [1]));
    player.receive(talk('g', [1]));
    vi.advanceTimersByTime(4000);
    player.receive(talk('g', [1, 2]));
    vi.advanceTimersByTime(4000);
    expect(shown).toEqual([1, null, 2, null]);
  });

  it('a TV that opens mid-game shows only the latest line', () => {
    player.receive(talk('g', [1, 2, 3]));
    vi.advanceTimersByTime(60_000);
    expect(shown).toEqual([3, null]);
  });

  it('plays several new lines in order', () => {
    player.receive(talk('g', []));
    player.receive(talk('g', [1, 2, 3]));
    vi.advanceTimersByTime(60_000);
    expect(shown).toEqual([1, 2, 3, null]);
  });

  it('gives a line less time while others wait, but still time to read', () => {
    player.receive(talk('g', []));
    player.receive(talk('g', [1, 2]));
    vi.advanceTimersByTime(2799);
    expect(shown).toEqual([1]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([1, 2]);
  });

  it('jumps to the newest when more than 3 behind', () => {
    player.receive(talk('g', []));
    player.receive(talk('g', [1]));
    player.receive(talk('g', [1, 2, 3, 4]));
    player.receive(talk('g', [1, 2, 3, 4, 5]));
    vi.advanceTimersByTime(60_000);
    expect(shown).toEqual([1, 5, null]);
  });

  it('starts over with a new game, whose ids start again', () => {
    player.receive(talk('g', []));
    player.receive(talk('g', [1, 2]));
    player.receive(talk('h', [1]));
    expect(shown).toEqual([1, null, 1]);
    vi.advanceTimersByTime(60_000);
    expect(shown).toEqual([1, null, 1, null]);
  });

  it('stop clears the stage and what was waiting', () => {
    player.receive(talk('g', []));
    player.receive(talk('g', [1, 2]));
    player.stop();
    vi.advanceTimersByTime(60_000);
    expect(shown).toEqual([1, null]);
  });
});
