import type { Connection as PartyConnection, ConnectionContext as PartyConnectionContext } from 'partyserver';

/**
 * What the room needs from whatever hosts it. `worker.ts` supplies the real one
 * (partyserver on Cloudflare); tests pass a plain object. Types only: partyserver
 * itself can't be imported in Node, so room.ts must never import it for real.
 */
export type Connection<TState = unknown> = PartyConnection<TState>;
export type ConnectionContext = PartyConnectionContext;
export type Request = globalThis.Request;

export interface Room {
  readonly id: string;
  readonly env?: Record<string, unknown>;
  readonly storage: { setAlarm(scheduledTime: number): Promise<void> | void };
  getConnections<TState = unknown>(): Iterable<Connection<TState>>;
}
