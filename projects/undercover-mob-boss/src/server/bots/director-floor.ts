/**
 * The floor: one speaker at a time. Whoever is next waits until the line on the
 * TV has been up long enough to read.
 */

import { PACE } from './director-pace';
import type { Timers } from './director-timers';

export interface Turn {
  /** Quiet before this line. */
  beat?: number;
  /** Idle chatter, dropped when the game moves on. Answers and humans never are. */
  idle?: boolean;
  /** A person's line. People don't wait behind bots, only behind each other. */
  first?: boolean;
  /**
   * Say it now and return how long it holds the floor. Null: nothing to say after
   * all (they died, or the moment passed).
   */
  say(): number | null;
  /** The line has been up long enough, or was never said. */
  done?(): void;
}

export class Floor {
  private queue: Turn[] = [];
  /** The turn waiting for its beat. It can still be dropped or overtaken. */
  private next: { turn: Turn; timer: number } | null = null;
  private speaking = false;

  constructor(
    private readonly timers: Timers,
    /** Nobody is speaking and nobody is waiting to. */
    private readonly onQuiet: () => void,
  ) {}

  get busy(): boolean {
    return this.speaking || this.next !== null || this.queue.length > 0;
  }

  add(turn: Turn): void {
    if (turn.first) {
      if (this.next && !this.next.turn.first) {
        this.timers.cancel(this.next.timer);
        this.queue.unshift(this.next.turn);
        this.next = null;
      }
      const behind = this.queue.findIndex((t) => !t.first);
      this.queue.splice(behind < 0 ? this.queue.length : behind, 0, turn);
    } else {
      this.queue.push(turn);
    }
    this.advance();
  }

  /** Forget chatter that hasn't started. The current line finishes. */
  dropIdle(): void {
    this.queue = this.queue.filter((t) => !t.idle);
    if (this.next?.turn.idle) {
      this.timers.cancel(this.next.timer);
      this.next = null;
      this.advance();
    }
  }

  private advance(): void {
    if (this.speaking || this.next) return;
    const turn = this.queue.shift();
    if (!turn) return;
    this.next = {
      turn,
      timer: this.timers.after(turn.beat ?? PACE.betweenLines, () => this.speak(turn)),
    };
  }

  private speak(turn: Turn): void {
    this.next = null;
    this.speaking = true;
    let hold: number | null = null;
    try {
      hold = turn.say();
    } catch (err) {
      console.error('[bots] a line failed:', err);
    }
    if (hold === null) this.finish(turn);
    else this.timers.after(hold, () => this.finish(turn));
  }

  private finish(turn: Turn): void {
    this.speaking = false;
    try {
      turn.done?.();
    } catch (err) {
      console.error('[bots] after a line failed:', err);
    }
    this.advance();
    if (!this.busy) this.onQuiet();
  }
}
