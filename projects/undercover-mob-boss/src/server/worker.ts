import { routePartykitRequest, Server } from 'partyserver';
import type { Connection, ConnectionContext, WSMessage } from 'partyserver';
import UMBRoom from './room';

interface Env {
  Main: DurableObjectNamespace;
  UMB_PRODUCTION?: string;
}

/**
 * Hosts one game room on Cloudflare. All the game logic is in room.ts; this only
 * passes events along. The class and its binding are called Main because that is
 * the name PartySocket asks for by default (/parties/main/<ROOM>).
 *
 * Sleep mode stays off (partyserver's default): the game lives in memory, so a room
 * that slept would forget it.
 */
export class Main extends Server<Env> {
  private umb!: UMBRoom;

  override onStart(): void {
    this.umb = new UMBRoom({
      id: this.name,
      env: { UMB_PRODUCTION: this.env.UMB_PRODUCTION },
      storage: this.ctx.storage,
      getConnections: <T>() => this.getConnections<T>(),
    });
  }

  override onConnect(conn: Connection, ctx: ConnectionContext): void {
    this.umb.onConnect(conn as Parameters<UMBRoom['onConnect']>[0], ctx);
  }

  override onMessage(conn: Connection, message: WSMessage): void {
    this.umb.onMessage(message, conn as Parameters<UMBRoom['onMessage']>[1]);
  }

  override onClose(conn: Connection): void {
    this.umb.onClose(conn as Parameters<UMBRoom['onClose']>[0]);
  }

  override onAlarm(): void {
    this.umb.onAlarm();
  }

  override onRequest(request: Request): Promise<Response> {
    return this.umb.onRequest(request);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return (
      (await routePartykitRequest(request, env as unknown as Record<string, unknown>)) ??
      new Response('Not found', { status: 404 })
    );
  },
};
