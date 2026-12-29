import type { TableTalkState, TalkLine } from '../../../shared/table-talk';

/** Further behind than this, old lines are dropped: the table has moved on. */
const MAX_BEHIND = 3;
/** While others wait, each line gets this share of its time, but never under the minimum. */
const HURRY = 0.7;
const MIN_HOLD_MS = 1800;

export interface TalkPlayer {
  /** Take a `table-talk` message. It holds the whole game, so repeats are ignored. */
  receive(talk: TableTalkState): void;
  /** Clear the stage. Lines already received won't be shown again. */
  stop(): void;
}

/**
 * Plays table talk one line at a time. `show` gets the line to put on stage, or
 * null to clear it.
 */
export function createTalkPlayer(show: (line: TalkLine | null) => void): TalkPlayer {
  let gameKey: string | null = null;
  let lastId = -1;
  let waiting: TalkLine[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  function next(): void {
    timer = null;
    const line = waiting.shift();
    show(line ?? null);
    if (!line) return;
    const hold = waiting.length > 0 ? Math.max(MIN_HOLD_MS, line.holdMs * HURRY) : line.holdMs;
    timer = setTimeout(next, hold);
  }

  function stop(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    waiting = [];
    show(null);
  }

  return {
    receive(talk) {
      const firstEver = gameKey === null;
      if (talk.gameKey !== gameKey) {
        if (!firstEver) stop();
        gameKey = talk.gameKey;
        lastId = -1;
      }
      const fresh = talk.lines.filter((line) => line.id > lastId);
      if (fresh.length === 0) return;
      lastId = fresh[fresh.length - 1].id;
      waiting.push(...fresh);
      // The TV just opened: don't replay the game. Or it fell behind: catch up.
      if (firstEver || waiting.length > MAX_BEHIND) waiting = waiting.slice(-1);
      if (timer === null) next();
    },
    stop,
  };
}
