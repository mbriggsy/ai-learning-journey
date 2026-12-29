// The wire to the room. Comes back by itself after a drop, and gives up out loud, never silently.
import PartySocket from 'partysocket'
import type { FromScreen, ToScreen } from '../server/messages'

export type LinkState = 'connecting' | 'open' | 'lost' | 'stopped'

/** The server pings every 10 s. Quiet for longer than this means the socket is dead, whatever it claims. */
const TOO_QUIET = 15_000
/** Every tap gets an answer, so silence after one says so much sooner. */
const NO_ANSWER = 3_000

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
      minReconnectionDelay: 400, maxReconnectionDelay: 10_000, connectionTimeout: 6_000,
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
      if (m.type === 'replaced') return this.stop()
      this.set('open')
      this.onMessage(m)
    })
    this.socket.addEventListener('close', () => {
      if (this.state === 'stopped') return
      // "Lost" is said out loud, with a button, but we keep trying every ten seconds behind it.
      this.set(++this.failures > this.tries ? 'lost' : 'connecting')
    })
    this.watchdog = setInterval(() => {
      if (this.state === 'open' && Date.now() - this.heardAt > TOO_QUIET) this.again()
    }, 3_000)
    document.addEventListener('visibilitychange', this.wake)
    window.addEventListener('pageshow', this.wake)
    window.addEventListener('online', this.wake)
  }

  /** False if the tap could not be sent. The screen only ever shows what the server confirmed. */
  send(m: FromScreen): boolean {
    if (this.state !== 'open') return false
    const at = Date.now()
    this.socket.send(JSON.stringify(m))
    setTimeout(() => { if (this.state === 'open' && this.heardAt < at) this.again() }, NO_ANSWER)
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
    if (this.state === 'lost' || this.socket.readyState !== WebSocket.OPEN || Date.now() - this.heardAt > TOO_QUIET) this.again()
  }

  private stop(): void {
    this.set('stopped')
    this.socket.close()
  }

  private set(state: LinkState): void {
    if (state === this.state) return
    this.state = state
    this.onState(state)
  }
}
