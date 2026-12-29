// The wire to the room. Comes back by itself after a drop, and gives up out loud, never silently.
import PartySocket from 'partysocket'
import type { FromScreen, ToScreen } from '../server/messages'

export type LinkState = 'connecting' | 'open' | 'lost' | 'stopped'

/** The server pings every 10 s. Quiet for longer than this means the socket is dead, whatever it claims. */
const QUIET_IS_STALE = 13_000
const QUIET_IS_DEAD = 25_000

export class Link {
  state: LinkState = 'connecting'
  private socket: PartySocket
  private heardAt = Date.now()
  private failures = 0
  private watchdog: ReturnType<typeof setInterval>

  constructor(
    code: string,
    private readonly hello: FromScreen,
    private readonly tries: number,
    private readonly onMessage: (m: ToScreen) => void,
    private readonly onState: (s: LinkState) => void,
  ) {
    this.socket = new PartySocket({
      host: location.host, party: 'gary-room', room: code,
      protocol: location.protocol === 'https:' ? 'wss' : 'ws',
      minReconnectionDelay: 400, maxReconnectionDelay: 5_000, connectionTimeout: 6_000,
    })
    this.socket.addEventListener('open', () => {
      this.heardAt = Date.now()
      this.socket.send(JSON.stringify(this.hello))
    })
    this.socket.addEventListener('message', (e) => {
      this.heardAt = Date.now()
      this.failures = 0
      const m = JSON.parse(e.data as string) as ToScreen
      if (m.type === 'ping') return this.socket.send('{"type":"pong"}')
      if (m.type === 'replaced') return this.stop('stopped')
      this.set('open')
      this.onMessage(m)
    })
    this.socket.addEventListener('close', () => {
      if (this.state === 'lost' || this.state === 'stopped') return
      if (++this.failures > this.tries) return this.stop('lost')
      this.set('connecting')
    })
    this.watchdog = setInterval(() => {
      if (this.state === 'open' && Date.now() - this.heardAt > QUIET_IS_DEAD) this.again()
    }, 5_000)
    document.addEventListener('visibilitychange', this.wake)
    window.addEventListener('pageshow', this.wake)
    window.addEventListener('online', this.wake)
  }

  /** False if the tap could not be sent. The screen only ever shows what the server confirmed. */
  send(m: FromScreen): boolean {
    if (this.state !== 'open') return false
    this.socket.send(JSON.stringify(m))
    return true
  }

  again = (): void => {
    this.failures = 0
    this.heardAt = Date.now()
    this.set('connecting')
    this.socket.reconnect()
  }

  close(): void {
    this.socket.close()
    clearInterval(this.watchdog)
    document.removeEventListener('visibilitychange', this.wake)
    window.removeEventListener('pageshow', this.wake)
    window.removeEventListener('online', this.wake)
  }

  /** iPhones drop the socket while asleep and never say so. */
  private wake = (): void => {
    if (document.visibilityState !== 'visible' || this.state === 'stopped') return
    if (this.state === 'lost' || this.socket.readyState !== WebSocket.OPEN || Date.now() - this.heardAt > QUIET_IS_STALE) this.again()
  }

  private stop(state: 'lost' | 'stopped'): void {
    this.set(state)
    this.socket.close()
  }

  private set(state: LinkState): void {
    if (state === this.state) return
    this.state = state
    this.onState(state)
  }
}
