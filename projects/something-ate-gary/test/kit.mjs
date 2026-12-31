// Practice phones, a practice TV, and a way to start and stop the real server. Used by play.mjs and photos.mjs.
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, "..")
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export const pickOne = (list) => list[Math.floor(Math.random() * list.length)]
export const roomCode = () => Array.from({ length: 4 }, () => pickOne([...'BCDFGHJKLMNPQRSTVWXZ'])).join('')
export const chrome = () => ({ executablePath: process.env.GARY_CHROME ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) })

export class GameServer {
  constructor(port) {
    this.port = port
    this.state = mkdtempSync(join(tmpdir(), 'gary-'))
    this.url = `http://127.0.0.1:${port}`
  }
  async start() {
    this.child = spawn(process.execPath, ['scripts/start.mjs', String(this.port)], {
      cwd: root, detached: true, env: { ...process.env, GARY_STATE: this.state }, stdio: ['ignore', 'pipe', 'inherit'],
    })
    await new Promise((ok, no) => {
      let said = ''
      this.child.stdout.on('data', (d) => { said += d; if (said.includes('On phones:')) ok() })
      this.child.once('exit', (code) => no(new Error(`the server stopped (${code}): ${said}`)))
    })
  }
  /** Pull the plug: no goodbyes. */
  async kill() {
    const gone = new Promise((r) => this.child.once('exit', r))
    this.child.removeAllListeners('exit')
    this.child.once('exit', () => {})
    // Windows has no process groups, so ask it to end the whole tree.
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(this.child.pid), '/T', '/F'])
    else process.kill(-this.child.pid, 'SIGKILL')
    await Promise.race([gone, sleep(500)])
  }
}

/** One socket that comes back by itself, and remembers every word it was sent. */
class Screen {
  log = []
  view = null
  watchers = new Set()
  constructor(url, code) {
    this.address = `${url.replace('http', 'ws')}/parties/gary-room/${code}`
    this.code = code
  }
  open() {
    this.wanted = true
    const ws = new WebSocket(this.address)
    // Give up on a connection that hangs, as the real page does (src/client/link.ts).
    const slow = setTimeout(() => { if (ws.readyState === WebSocket.CONNECTING) ws.close() }, 6000)
    slow.unref?.()
    this.ws = ws
    ws.onopen = () => { this.log.push({ type: '(opened)' }); ws.send(JSON.stringify(this.hello())) }
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data)
      if (m.type === 'ping') return ws.send('{"type":"pong"}')
      this.log.push(m)
      if (m.view) this.view = m.view
      this.onmessage?.(m)
      for (const w of [...this.watchers]) w()
    }
    ws.onclose = () => { if (this.wanted && this.ws === ws) setTimeout(() => this.wanted && this.open(), 400) }
    ws.onerror = () => {}
    return this
  }
  close() { this.wanted = false; this.ws?.close() }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)) }
  tap(type, more = {}) { this.send({ type, phaseNo: this.view.phaseNo, ...more }) }
  /** Wait until something is true of what this screen has been told. */
  until(what, test, ms = 90_000) {
    return new Promise((ok, no) => {
      const timer = setTimeout(() => { this.watchers.delete(look); no(new Error(`${this.code} ${this.name ?? 'TV'}: gave up waiting for ${what}; phase is ${this.view?.phase}`)) }, ms)
      const look = () => { if (!test(this)) return; clearTimeout(timer); this.watchers.delete(look); ok(this) }
      this.watchers.add(look)
      look()
    })
  }
  untilPhase(phase, ms) { return this.until(phase, (s) => s.view?.phase === phase, ms) }
}

export class Tv extends Screen {
  hello() { return { type: 'tv' } }
}

export class Phone extends Screen {
  token = randomBytes(16).toString('hex')
  /** Taps by itself, like a person would, unless told to hold still. */
  auto = true
  acted = 0
  constructor(url, code, name) { super(url, code); this.name = name }
  hello() { return { type: 'phone', token: this.token } }
  onmessage(m) {
    if (m.type === 'not-joined' && !m.removed) this.send({ type: 'join', name: this.name })
    if (m.type !== 'phone-view') return
    const { phaseNo, you } = m.view
    if (!this.auto || you.seat === null || you.done || this.acted === phaseNo) return
    this.acted = phaseNo
    setTimeout(() => { if (this.auto && this.view?.phaseNo === phaseNo) this.act() }, 200 + Math.random() * 3000)
  }
  act() {
    const { phase, you } = this.view
    if (phase === 'deal') this.tap('ready')
    if (phase === 'dawn') this.tap('got-it')
    if (phase === 'night') this.tap('choose', { pick: this.goodPick() })
    if (phase === 'vote') this.tap('vote', { seat: pickOne(this.others()) })
  }
  others() { return this.view.players.filter((p) => p.seat !== null && p.seat !== this.view.you.seat).map((p) => p.seat) }
  goodPick(shape = pickOne(this.view.you.question.takes)) {
    const mixed = (list) => list.sort(() => Math.random() - 0.5)
    const many = shape.startsWith('two') ? 2 : 1
    return shape.includes('player')
      ? { kind: 'seats', seats: mixed(this.others()).slice(0, many) }
      : { kind: 'vats', vats: mixed([0, 1, 2]).slice(0, many) }
  }
}
