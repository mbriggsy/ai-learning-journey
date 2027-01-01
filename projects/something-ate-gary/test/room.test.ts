// The real room on a clock of our own: no Cloudflare, one alarm, and everything that can go wrong with machines in it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Claim } from '../src/game/claims'
import type { Room } from '../src/game/round'
import type { PhoneView } from '../src/server/views'
import { mulberry } from './rng'

vi.mock('partyserver', () => ({ routePartykitRequest: async () => null, Server: class { name = 'BCDF'; constructor(public ctx: unknown, public env: unknown) {} } }))
/** Ways to break the machines, one test at a time. */
const broken = vi.hoisted(() => ({ think: null as null | ((seat: number | null, does: string) => unknown), next: false, moves: false }))
vi.mock('../src/bots/play', async (original) => {
  const real = await original<typeof import('../src/bots/play')>()
  const or = <T,>(seat: number | null, does: string, then: () => T): T => { const out = broken.think?.(seat, does); return out === undefined ? then() : (out === 'undefined' ? undefined : out) as T }
  return {
    choose: (v: PhoneView, r: () => number) => or(v.you.seat, 'choose', () => real.choose(v, r)),
    vote: (v: PhoneView, r: () => number) => or(v.you.seat, 'vote', () => real.vote(v, r)),
    speak: (v: PhoneView, t: Parameters<typeof real.speak>[1], r: () => number, told: Record<string, number>) => or(v.you.seat, t.does, () => real.speak(v, t, r, told)),
  }
})
// These rounds are about the clock, so the thinking is short. What the machines think is in think.test.ts.
vi.mock('../src/bots/think', async (original) => {
  const real = await original<typeof import('../src/bots/think')>()
  return { ...real, believe: (...[cards, tales, you, rng]: Parameters<typeof real.believe>) => real.believe(cards, tales, you, rng, 60) }
})
vi.mock('../src/server/bots', async (original) => {
  const real = await original<typeof import('../src/server/bots')>()
  return { ...real, nextMove: (room: Room) => { if (broken.next) throw new Error('no next moment'); return real.nextMove(room) },
    movesDue: (...a: Parameters<typeof real.movesDue>) => { if (broken.moves) throw new Error('no moves'); return real.movesDue(...a) } }
})
const { GaryRoom } = await import('../src/server/room')

const settle = async () => { for (let i = 0; i < 40; i++) await Promise.resolve() }
interface Wire { view: PhoneView | null; views: string[]; send(m: string): void; close(): void }

class World {
  now = 1_000_000
  alarm: number | null = null
  rings: number[] = []
  saved: string | null = null
  ping: (() => void) | null = null
  pingAt = Infinity
  phones: Wire[] = []
  server!: InstanceType<typeof GaryRoom>
  readonly rng: () => number
  constructor(seed = 1, private readonly env: object = {}) {
    this.rng = mulberry(seed)
    vi.spyOn(Date, 'now').mockImplementation(() => this.now)
    vi.spyOn(crypto, 'getRandomValues').mockImplementation((a) => { const list = a as unknown as Uint32Array; for (let i = 0; i < list.length; i++) list[i] = Math.floor(this.rng() * 2 ** 32); return a })
    vi.stubGlobal('setInterval', (f: () => void) => { this.ping = f; this.pingAt = this.now + 10_000; return 1 })
    vi.stubGlobal('clearInterval', () => { this.ping = null; this.pingAt = Infinity })
  }
  get room(): Room { return JSON.parse(this.saved!) as Room }
  get claims(): Claim[] { return this.room.round!.claims }
  get since(): number { return this.now - this.room.startedAt }
  async boot(): Promise<void> {
    this.ping = null
    this.pingAt = Infinity
    const storage = {
      get: async () => (this.saved ? this.room : undefined), put: async (_: string, room: Room) => { this.saved = JSON.stringify(room) },
      setAlarm: async (t: number) => { this.alarm = t }, deleteAlarm: async () => { this.alarm = null },
    }
    this.server = new GaryRoom({ storage } as never, this.env as never)
    await this.server.onStart()
    await settle()
  }
  async phone(i: number): Promise<void> {
    const wire: Wire = {
      view: null, views: [], close() {},
      send: (raw) => {
        const m = JSON.parse(raw) as { type: string; view?: PhoneView }
        if (m.type === 'ping') this.server.onMessage(wire as never, '{"type":"pong"}')
        if (m.view) { wire.view = m.view; wire.views.push(JSON.stringify(m.view)) }
      },
    }
    this.phones[i] = wire
    this.server.onConnect(wire as never)
    await this.say(i, { type: 'phone', token: String(i).repeat(32) })
  }
  async say(i: number, m: object): Promise<void> { this.server.onMessage(this.phones[i] as never, JSON.stringify(m)); await settle() }
  tap(i: number, type: string, more: object = {}): Promise<void> { return this.say(i, { type, phaseNo: this.room.phaseNo, ...more }) }
  /** A room with this many people, filled up with machines. */
  async sit(people: number, players: number): Promise<this> {
    await this.boot()
    const tv: Wire = { view: null, views: [], close() {}, send: () => {} }
    this.server.onConnect(tv as never)
    this.server.onMessage(tv as never, '{"type":"tv"}')
    await settle()
    for (let i = 0; i < people; i++) { await this.phone(i); await this.say(i, { type: 'join', name: `Person ${i}` }) }
    await this.tap(0, 'fill', { to: players })
    return this
  }
  /** The next thing that happens by itself: the alarm, or the ping. False when that is later than `until`. */
  async next(until = Infinity): Promise<boolean> {
    const at = Math.min(this.alarm ?? Infinity, this.pingAt)
    if (at > until) { this.now = Math.max(this.now, until); return false }
    this.now = Math.max(this.now, at)
    if (this.alarm !== null && this.alarm <= this.now) { this.alarm = null; this.rings.push(this.now); await this.server.onAlarm() } else { this.pingAt = this.now + 10_000; this.ping!() }
    await settle()
    return true
  }
  async to(phase: Room['phase'], minutes = 20): Promise<this> {
    const end = this.now + minutes * 60_000
    while (this.room.phase !== phase) if (!(await this.next(end))) throw new Error(`never came to ${phase}: still ${this.room.phase}`)
    return this
  }
  async run(ms: number): Promise<void> { const end = this.now + ms; while (await this.next(end)); }
}

let errors: string[] = []
beforeEach(() => { errors = []; broken.think = null; broken.next = false; broken.moves = false; vi.spyOn(console, 'error').mockImplementation((...a) => { errors.push(a.join(' ')) }) })
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

const machines = (w: World) => w.room.round!.seats.flatMap((s, i) => (s.bot ? [i] : []))
const opened = (w: World) => machines(w).filter((m) => w.claims.some((c) => c.by === m))

describe('a round with machines', () => {
  it('reaches its result with nobody touching a phone, at every size, for one person and for two, and never starts another', async () => {
    for (const people of [1, 2]) for (let n = 3; n <= 10; n++) {
      const w = await new World(n * 10 + people).sit(people, n)
      await w.tap(0, 'start')
      await w.to('result')
      const { round } = w.room
      expect(round!.seats).toHaveLength(n)
      for (const m of machines(w)) expect(round!.votes[m], 'every machine voted').not.toBeNull()
      expect(opened(w), 'every machine told its story').toEqual(machines(w))
      await w.run(600_000)
      expect(w.room.phase).toBe('result')
      expect(w.alarm).toBeNull()
      expect(errors).toEqual([])
    }
  })
  it('has every machine done within the shortest time of each phase, also while people tap', async () => {
    const w = await new World(5).sit(1, 10)
    await w.tap(0, 'start')
    for (const [phase, shortest] of [['deal', 6_000], ...(w.room.round!.first ? [['copy', 20_000] as const] : []), ['night', 12_000], ['vote', 5_000]] as const) {
      await w.to(phase)
      for (let t = 250; t < shortest; t += 250) { await w.run(250 - (w.now % 250)); if (w.room.phase === phase) { await w.tap(0, 'pause'); await w.tap(0, 'resume') } }
      if (w.room.phase === phase) for (const m of machines(w)) expect(w.room.round!.done[m], `${phase}, seat ${m}`).toBe(true)
    }
  })
  it('sends no screen the same view twice, and a silent move to nobody', async () => {
    const w = await new World(6).sit(2, 7)
    await w.tap(0, 'start')
    await w.to('night')
    const before = w.phones.map((p) => p.views.length)
    await w.run(11_500)
    expect(machines(w).every((m) => w.room.round!.done[m])).toBe(true)
    expect(w.phones.map((p) => p.views.length), 'five machines answered, and no phone heard').toEqual(before)
    await w.to('result')
    for (const p of w.phones) p.views.forEach((v, i) => expect(v === p.views[i - 1]).toBe(false))
  })
  it('goes on where it was when the plug is pulled in the middle of the talk', async () => {
    const w = await new World(7).sit(1, 6)
    await w.tap(0, 'start')
    await w.to('talk')
    await w.run(45_000)
    const said = w.claims.length
    expect(said).toBeGreaterThan(1)
    w.now += 3_000
    await w.boot()
    await w.phone(0)
    expect(w.claims.slice(0, said)).toHaveLength(said)
    await w.to('result')
    expect(opened(w)).toHaveLength(5)
    expect(errors).toEqual([])
  })
})

describe('when something breaks', () => {
  it('a machine that can’t think still plays, and so does a whole table of them', async () => {
    for (const who of [1, null]) {
      const w = await new World(8).sit(1, 5)
      broken.think = (seat) => { if (who === null || seat === who) throw new Error('no idea') }
      await w.tap(0, 'start')
      await w.to('result')
      for (const m of machines(w)) expect(w.room.round!.votes[m]).not.toBeNull()
      expect(opened(w)).toHaveLength(4)
      for (const c of w.claims) if (who === null) expect(c.joke ?? c.says.length, 'a plain line is no empty bubble').toBeTruthy()
      expect(errors.length).toBeGreaterThan(0)
    }
  })
  it('a machine whose every line is refused silences nobody', async () => {
    const w = await new World(9).sit(1, 5)
    broken.think = (seat, does) => (seat === 2 && !['choose', 'vote'].includes(does) ? { says: [{ is: 'suspect', seat: 99, why: null }], joke: null } : undefined)
    await w.tap(0, 'start')
    await w.to('talk')
    await w.run(200_000)
    expect(opened(w)).toHaveLength(4)
    const lines = machines(w).map((m) => w.claims.filter((c) => c.by === m).length)
    expect(Math.max(...lines) - Math.min(...lines)).toBeLessThan(4)
    expect(w.claims.filter((c) => c.by === 2).every((c) => c.says.every((s) => s.is !== 'suspect'))).toBe(true)
    // The person who never spoke was asked each thing once, whoever had to ask.
    expect(w.claims.flatMap((c) => c.says).filter((s) => s.is === 'ask').map((s) => s.about).sort()).toEqual(['card', 'suspect'])
  })
  it('an answer in the night that is nothing costs neither the night nor the other answers', async () => {
    const w = await new World(10).sit(1, 5)
    broken.think = (seat, does) => (seat === 1 && does === 'choose' ? 'undefined' : undefined)
    await w.tap(0, 'start')
    await w.to('night')
    const start = w.room.startedAt
    await w.run(11_500)
    expect(w.room.phase).toBe('night')
    expect(machines(w).every((m) => w.room.round!.picks[m] !== null)).toBe(true)
    await w.to('talk')
    expect(w.room.startedAt - start, 'nobody tapped, so the whole night').toBe(45_000)
  })
  it('a room that can’t work out the next moment still opens, and keeps its clock', async () => {
    const w = await new World(11).sit(1, 5)
    await w.tap(0, 'start')
    broken.next = true
    await w.boot()
    await w.to('result')
    expect(errors.some((e) => e.includes('no next moment'))).toBe(true)
  })
  it('a round whose machines are stuck still ends every phase on time', async () => {
    const w = await new World(3).sit(1, 5)
    await w.tap(0, 'start')
    await w.to('talk')
    const end = w.room.endsAt!
    broken.moves = true
    await w.to('vote')
    expect(w.room.startedAt).toBe(end)
  })
  it('an evening with the Copycat starts a round with machines too, at every size', async () => {
    for (let n = 3; n <= 10; n++) {
      const w = await new World(n, { GARY_CARD: 'copycat' }).sit(1, n)
      await w.tap(0, 'start')
      expect(w.room.phase, `${n} players`).toBe('deal')
    }
  })
  it('an alarm that fails rings again', async () => {
    const w = await new World(12).sit(1, 4)
    await w.tap(0, 'start')
    vi.spyOn(w.server as unknown as { save: () => Promise<void> }, 'save').mockRejectedValueOnce(new Error('disk'))
    while (errors.length === 0) await w.next()
    expect(errors[0]).toContain('the alarm failed')
    expect(w.alarm, 'without waiting for a ping or a tap').toBe(w.now + 5_000)
    await w.to('result')
  })
  it('a move that changes nothing rings at most once a second', async () => {
    const w = await new World(13).sit(1, 4)
    await w.tap(0, 'start')
    await w.to('talk')
    // No line ever gets in, not even the plain one.
    const room = w.server as unknown as { room: Room }
    const real = w.server as unknown as { ring: () => Promise<void> }
    vi.spyOn(real, 'ring').mockImplementation(async () => { await (w.server as unknown as { save: (r: Room) => Promise<void> }).save(room.room) })
    w.rings = []
    await w.run(60_000)
    expect(w.rings.length).toBeGreaterThan(20)
    w.rings.forEach((t, i) => { if (i) expect(t - w.rings[i - 1]!).toBeGreaterThanOrEqual(1_000) })
  })
})

describe('a nap in the middle of the talk', () => {
  it('lets one machine speak when everybody is back, and the next only after that line has had its time', async () => {
    for (const how of ['sleep', 'pause']) {
      const w = await new World(14).sit(1, 8)
      await w.tap(0, 'start')
      await w.to('talk')
      await w.run(24_000)
      const before = w.claims.length
      if (how === 'pause') { await w.tap(0, 'pause'); await w.run(600_000); expect(w.claims, 'nobody speaks in a pause').toHaveLength(before); await w.tap(0, 'resume') } else w.now += 600_000
      await w.run(1_500)
      expect(w.claims.length - before).toBeLessThanOrEqual(1)
      await w.run(50_000)
      const at = w.claims.slice(before).map((c) => c.at)
      expect(at.length).toBeGreaterThan(2)
      at.forEach((t, i) => { if (i) expect(t - at[i - 1]!).toBeGreaterThan(2_500) })
    }
  })
  it('counts three votes that come after the end of the vote', async () => {
    const w = await new World(15).sit(1, 4)
    await w.tap(0, 'start')
    await w.to('vote')
    // The alarm comes late, past the end, but not by enough to be a nap.
    const end = w.room.endsAt!
    w.alarm = null
    w.pingAt = Infinity
    w.now = end + 2_000
    Object.assign(w.server, { beat: w.now - 4_000 })
    await w.server.onAlarm()
    await settle()
    expect(w.room.phase).toBe('result')
    for (const m of machines(w)) expect(w.room.round!.votes[m]).not.toBeNull()
  })
})
