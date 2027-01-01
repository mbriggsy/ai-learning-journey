// One room, on Cloudflare's runner. Thin on purpose: take a message, step the round, save, send, set the alarm.
// Export only the class and the default handler: anything else crashes the runner at boot (BURNED insight 022).
import { routePartykitRequest, Server, type Connection } from 'partyserver'
import { MIXES } from '../game/mixes'
import { canPlay } from '../bots/deck'
import { MAX_PLAYERS } from '../game/roles'
import { isConnected, mixesWith, newRoom, readSaved, nextDeadline, step, type Event, type Move, type Room } from '../game/round'
import { movesDue, nextMove } from './bots'
import { parseMessage, ROOM_CODE, type FromScreen, type ToScreen } from './messages'
import { phoneView, publicView } from './views'

interface Env extends Cloudflare.Env {
  GaryRoom: DurableObjectNamespace<GaryRoom>
  /** The laptop's address on the home Wi-Fi, for the QR code. Set by scripts/start.mjs. */
  GARY_IP?: string
  /** Deals only rounds with this card on the list, where a table size has any. Set by scripts/start.mjs. */
  GARY_CARD?: string
}

/** What we know about one open socket. */
interface Screen {
  kind: 'new' | 'tv' | 'phone'
  token: string | null
  player: string | null
  heardAt: number
}

const PING_EVERY = 10_000
/** A machine whose moment has passed did nothing that counts. It may try again, but the alarm never rings faster than this. */
const RING_EVERY = 1_000
const TRY_AGAIN = 5_000
const SILENT_FOR = 25_000

const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('')
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32

export class GaryRoom extends Server<Env> {
  // Off: a room that sleeps wakes up with its phones still connected, which looks like everyone left.
  static override options = { hibernate: false }

  private room: Room | null = null
  private screens = new Map<Connection, Screen>()
  private pings: ReturnType<typeof setInterval> | null = null
  /** When we last knew we were running. A long gap means the laptop slept. */
  private beat = Date.now()
  /** When the alarm last rang. */
  private rang = 0
  /** One thing at a time, so a save can't land out of order. */
  private queue: Promise<void> = Promise.resolve()

  override async onStart(): Promise<void> {
    const saved = await this.ctx.storage.get<Room>('room')
    // Fresh start, so no socket is open. Everyone counts as gone from now; their phones come back by themselves.
    if (!saved) return
    this.room = readSaved(saved, Date.now())
    // The time the server was off doesn't count against anyone.
    this.room = step(this.room, { type: 'was-away' }, this.outside()).room
    const gone = this.room.players.filter(isConnected)
    for (const p of gone) this.room = step(this.room, { type: 'disconnect', id: p.id }, this.outside()).room
    await this.save(this.room)
  }

  override onConnect(connection: Connection): void {
    this.screens.set(connection, { kind: 'new', token: null, player: null, heardAt: Date.now() })
    if (this.pings) return
    this.beat = Date.now()
    this.pings = setInterval(() => this.enqueue(() => this.ping()), PING_EVERY)
  }

  override onMessage(connection: Connection, raw: unknown): void {
    const screen = this.screens.get(connection)
    if (!screen) return
    screen.heardAt = Date.now()
    const message = parseMessage(raw)
    if (!message || message.type === 'pong') return
    this.enqueue(() => this.handle(connection, screen, message))
  }

  override onClose(connection: Connection): void { this.drop(connection) }
  override onError(connection: Connection): void { this.drop(connection) }

  override onAlarm(): Promise<void> {
    return this.enqueue(async () => {
      this.rang = Date.now()
      try { await this.ring() } catch (err) {
        console.error('the alarm failed:', err)
        // An alarm that failed is used up, and nobody may ever tap again.
        await this.ctx.storage.setAlarm(Date.now() + TRY_AGAIN)
      }
    })
  }

  // ---

  private outside(now = Date.now()) {
    // Machines may not know that card. Then their table gets its usual mixes, or no round could start.
    const plays = this.room?.players.some((p) => p.bot) ? canPlay : undefined
    return { now, rng: dice, mixes: this.env.GARY_CARD ? mixesWith(this.env.GARY_CARD, MIXES, plays) : MIXES }
  }

  /** The clock is read once, before the machines think: that is when they moved, however long it took them. */
  private async ring(): Promise<void> {
    await this.noticeNap()
    const now = Date.now()
    let moves: Move[] = []
    // Whatever goes wrong with the machines, the round's own clock goes on.
    try { if (this.room) moves = movesDue(this.room, now, dice) } catch (err) { console.error('the machines are stuck:', err) }
    await this.run({ type: 'tick', moves }, undefined, now)
  }

  private enqueue(work: () => Promise<void>): Promise<void> {
    this.queue = this.queue.then(work).catch((err) => console.error('room failed:', err))
    return this.queue
  }

  private async handle(connection: Connection, screen: Screen, m: FromScreen): Promise<void> {
    if (!this.screens.has(connection)) return
    if (m.type === 'tv') {
      if (screen.kind === 'phone') return
      if (!this.room) {
        const room = newRoom(this.name, Date.now())
        await this.save(room)
        this.room = room
      }
      screen.kind = 'tv'
      return this.sendView(connection, screen)
    }
    if (m.type === 'phone') {
      if (screen.kind !== 'new') return
      if (!this.room) return this.send(connection, { type: 'no-room' })
      screen.kind = 'phone'
      screen.token = m.token
      const player = this.room.players.find((p) => p.token === m.token)
      if (!player) return this.send(connection, { type: 'not-joined', removed: false })
      return this.seat(connection, screen, player.id, { type: 'connect', id: player.id })
    }
    // The main board has one button for the round: the clock's. It belongs to nobody, like the clocks on the phones.
    if (screen.kind === 'tv' && (m.type === 'pause' || m.type === 'resume')) return void await this.apply({ type: m.type, phaseNo: m.phaseNo }, connection)
    if (screen.kind !== 'phone' || !this.room || !screen.token) return
    if (m.type === 'join') {
      if (screen.player) return
      const id = newId()
      return this.seat(connection, screen, id, { type: 'join', id, token: screen.token, name: m.name })
    }
    if (!screen.player || m.type === 'pong') return
    if (m.type === 'fill') {
      // No phone can have such a token, so nobody can sit down as a machine.
      const seats = Array.from({ length: MAX_PLAYERS }, () => ({ id: newId(), token: `machine ${newId()}` }))
      await this.apply({ ...m, by: screen.player, seats }, connection)
      return
    }
    await this.apply({ ...m, by: screen.player }, connection)
  }

  /** Give this socket a player's seat. An older tab with the same token is told, and let go. */
  private async seat(connection: Connection, screen: Screen, id: string, event: Event): Promise<void> {
    for (const [other, s] of this.screens) {
      if (other === connection || s.token !== screen.token) continue
      this.screens.delete(other)
      this.send(other, { type: 'replaced' })
      close(other)
    }
    screen.player = id
    let seated = false
    try { seated = await this.apply(event, connection) } finally { if (!seated) screen.player = null }
  }

  /** Step the round, save it, then tell the screens. Returns false if the round said no. */
  private async apply(event: Event, from?: Connection): Promise<boolean> {
    await this.noticeNap()
    return this.run(event, from)
  }

  private async run(event: Event, from?: Connection, now?: number): Promise<boolean> {
    const before = this.room
    if (!before) return false
    const { room, problem } = step(before, event, this.outside(now))
    if (problem) {
      if (from) this.send(from, { type: 'problem', text: problem })
      return false
    }
    // Save first: a restart must never forget something a screen has shown.
    await this.save(room)
    this.room = room

    for (const [connection, screen] of [...this.screens]) {
      if (!screen.player || room.players.some((p) => p.id === screen.player)) continue
      screen.player = null
      this.send(connection, { type: 'not-joined', removed: true })
    }
    // A secret tap changes nothing that everyone may see, so only the phone that tapped hears back.
    // Sending to all would tell the table that somebody just finished.
    const forAll = JSON.stringify(publicView(before)) !== JSON.stringify(publicView(room))
    for (const [connection, screen] of [...this.screens]) {
      if (forAll || connection === from) this.sendView(connection, screen)
    }
    return true
  }

  /** The room and its one alarm, always together. Nothing else sets the alarm. */
  private async save(room: Room): Promise<void> {
    await this.ctx.storage.put('room', room)
    const due = Math.min(nextDeadline(room) ?? Infinity, this.nextMachine(room) ?? Infinity)
    if (due === Infinity) await this.ctx.storage.deleteAlarm()
    else await this.ctx.storage.setAlarm(due)
  }

  /** When a machine wants the alarm. Whatever goes wrong here, the round keeps its own clock. */
  private nextMachine(room: Room): number | null {
    try {
      const at = nextMove(room), now = Date.now()
      return at === null || at > now ? at : Math.max(now, this.rang + RING_EVERY)
    } catch (err) {
      console.error('no next moment for the machines:', err)
      return null
    }
  }

  private sendView(connection: Connection, screen: Screen): void {
    if (!this.room) return
    const now = Date.now()
    if (screen.kind === 'tv') this.send(connection, { type: 'tv-view', now, view: publicView(this.room), laptop: this.env.GARY_IP ?? null })
    else if (screen.player) this.send(connection, { type: 'phone-view', now, view: phoneView(this.room, screen.player) })
  }

  private send(connection: Connection, message: ToScreen): void {
    try { connection.send(JSON.stringify(message)) } catch { /* closing */ }
  }

  /** The laptop slept: nobody could tap, and nobody's silence means anything. Start fair again. */
  private async noticeNap(): Promise<void> {
    const now = Date.now()
    const due = this.room && nextDeadline(this.room)
    const slept = (this.pings !== null && now - this.beat > SILENT_FOR) || (due !== null && now - due > PING_EVERY)
    this.beat = now
    if (!slept) return
    for (const screen of this.screens.values()) screen.heardAt = now
    await this.run({ type: 'was-away' })
  }

  /** A sleeping iPhone goes quiet without saying so, so silence counts as gone. */
  private async ping(): Promise<void> {
    await this.noticeNap()
    for (const [connection, screen] of [...this.screens]) {
      if (Date.now() - screen.heardAt > SILENT_FOR) {
        close(connection)
        this.drop(connection)
      } else this.send(connection, { type: 'ping' })
    }
  }

  private drop(connection: Connection): void {
    const screen = this.screens.get(connection)
    if (!screen) return
    this.screens.delete(connection)
    if (this.screens.size === 0 && this.pings) {
      clearInterval(this.pings)
      this.pings = null
    }
    const id = screen.player
    if (id) this.enqueue(async () => {
      if (![...this.screens.values()].some((s) => s.player === id)) await this.apply({ type: 'disconnect', id })
    })
  }
}

function close(connection: Connection): void {
  try { connection.close(1000, 'bye') } catch { /* already gone */ }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const [, parties, , code] = new URL(request.url).pathname.split('/')
    if (parties === 'parties' && ROOM_CODE.test(code ?? '')) {
      return (await routePartykitRequest(request, env)) ?? new Response('Not found', { status: 404 })
    }
    return new Response('Nothing here. The TV page is /tv and phones start at /.', { status: 404 })
  },
}
