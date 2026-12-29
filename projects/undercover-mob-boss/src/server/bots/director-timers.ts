/**
 * Every wait at an AI table goes through here, so a game can be paused,
 * resumed or thrown away in one call, and tests can run on a fake clock.
 */

export interface Clock {
  now(): number;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

// Looked up on each call, so a test's fake timers still apply.
export const realClock: Clock = {
  now: () => Date.now(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

interface Wait {
  fn: () => void;
  due: number;
  left: number;
  handle: unknown;
}

export class Timers {
  private waits = new Map<number, Wait>();
  private nextId = 1;
  private paused = false;
  private stopped = false;

  constructor(private readonly clock: Clock) {}

  after(ms: number, fn: () => void): number {
    const id = this.nextId++;
    if (this.stopped) return id;
    const wait: Wait = { fn, due: 0, left: Math.max(0, ms), handle: null };
    this.waits.set(id, wait);
    if (!this.paused) this.arm(id, wait);
    return id;
  }

  cancel(id: number | null): void {
    if (id === null) return;
    const wait = this.waits.get(id);
    if (!wait) return;
    if (wait.handle !== null) this.clock.clearTimeout(wait.handle);
    this.waits.delete(id);
  }

  /** Hold every wait where it is. */
  pause(): void {
    if (this.paused) return;
    this.paused = true;
    for (const wait of this.waits.values()) {
      this.clock.clearTimeout(wait.handle);
      wait.handle = null;
      wait.left = Math.max(0, wait.due - this.clock.now());
    }
  }

  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    for (const [id, wait] of this.waits) this.arm(id, wait);
  }

  /** Drop everything, for good. */
  stop(): void {
    this.stopped = true;
    for (const id of [...this.waits.keys()]) this.cancel(id);
  }

  private arm(id: number, wait: Wait): void {
    wait.due = this.clock.now() + wait.left;
    wait.handle = this.clock.setTimeout(() => {
      this.waits.delete(id);
      try {
        wait.fn();
      } catch (err) {
        // One bad moment must not take the rest of the evening with it.
        console.error('[bots] a timed step failed:', err);
      }
    }, wait.left);
  }
}
