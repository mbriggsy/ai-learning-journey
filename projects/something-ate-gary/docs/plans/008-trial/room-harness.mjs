import { registerHooks } from 'node:module'
const stub = 'data:text/javascript,' + encodeURIComponent('export class Server{constructor(ctx,env){this.ctx=ctx;this.env=env;this.name="BCDF"}}; export const routePartykitRequest=async()=>null')
registerHooks({ resolve: (s, c, n) => (s === 'partyserver' ? { url: stub, shortCircuit: true } : n(s.startsWith('.') && !/\.\w+$/.test(s) ? `${s}.ts` : s, c)) })
const { GaryRoom } = await import('../../../src/server/room.ts')
const settle = async () => { for (let i = 0; i < 60; i++) await Promise.resolve() }
const realErr = console.error
export class World {
  constructor(seed) {
    let s = seed; this.rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
    this.now = 1e6; Date.now = () => Math.floor(this.now)
    this.data = new Map(); this.alarm = null; this.rings = []; this.pingAt = null; this.errors = []
    console.error = (...a) => this.errors.push(a.map(String).join(' '))
    const w = this
    globalThis.setInterval = (f) => { w.pingFn = f; w.pingAt = w.now + 10_000; return 7 }
    globalThis.clearInterval = () => { w.pingFn = null; w.pingAt = null }
    this.storage = { get: async (k) => structuredClone(w.data.get(k)), put: async (k, v) => { w.data.set(k, structuredClone(v)) }, setAlarm: async (t) => { w.alarm = +t }, deleteAlarm: async () => { w.alarm = null } }
    this.phones = []
  }
  async boot() { this.pingFn = null; this.pingAt = null; this.srv = new GaryRoom({ storage: this.storage }, {}); await this.srv.onStart(); await settle() }
  conn(token) { const c = { token, view: null, last: null, twice: 0, send: (m) => { const x = JSON.parse(m); if (x.type === 'ping') { this.srv.onMessage(c, '{"type":"pong"}'); return } if (x.view) { const j = JSON.stringify(x.view); if (j === c.last) c.twice++; c.last = j; c.view = x.view } if (x.type === 'problem') c.problem = x.text }, close() {} }; this.srv.onConnect(c); return c }
  async say(c, m) { this.srv.onMessage(c, JSON.stringify(m)); await settle() }
  get room() { return this.data.get('room') }
  /** the next thing by the clock */
  async next(limit = Infinity) {
    const t = Math.min(this.alarm ?? Infinity, this.pingAt ?? Infinity)
    if (t > limit) { this.now = Math.max(this.now, limit); return false }
    this.now = Math.max(this.now, t)
    // overdue both: either first
    const both = (this.alarm ?? Infinity) <= this.now && (this.pingAt ?? Infinity) <= this.now
    if ((this.alarm ?? Infinity) <= this.now && !(both && this.rnd() < 0.5)) { this.alarm = null; this.rings.push(this.now); await this.srv.onAlarm() }
    else { this.pingAt = this.now + 10_000; this.pingFn() }
    await settle(); return true
  }
}
export { settle, realErr }
