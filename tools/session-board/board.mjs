#!/usr/bin/env node
// The Tower: a live picture of the Claude Code sessions open on this laptop, and of the messages they send each other.
//
//   node tools/session-board/board.mjs [--port 9010]      then open http://localhost:9010/
//
// It only READS. Two sources, both written by Claude Code itself:
//   ~/.claude/sessions/<pid>.json          one small file per open session: name, status (busy / idle / waiting), times
//   ~/.claude/projects/<folder>/<id>.jsonl each session's transcript: a sent message and its arrival share one msg_id
// The `<pid>.<hash>.key` files beside the status files are never opened. Message BODIES are never read into memory past
// the line they sit on, and never sent to the page: the page gets names, states, times and each message's short summary.
// The server answers on this laptop only (loopback, Host checked), GET only.

import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { liveTotal, pctOf, readLatest } from '../../projects/skills/window/core.mjs'

// --home points the board at another folder laid out like ~/.claude (used to test it against made-up sessions).
const homeAt = process.argv.indexOf('--home')
const HOME = homeAt > -1 && process.argv[homeAt + 1] ? path.resolve(process.argv[homeAt + 1]) : path.join(os.homedir(), '.claude')
const SESSIONS = path.join(HOME, 'sessions')
const PROJECTS = path.join(HOME, 'projects')
const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html')

const portAt = process.argv.indexOf('--port')
const PORT = portAt > -1 ? Number(process.argv[portAt + 1]) : 9010
if (!Number.isInteger(PORT) || PORT < 1024 || PORT > 65535) {
  console.error('--port takes a number from 1024 to 65535')
  process.exit(1)
}

const TICK_MS = 1000
const CHUNK = 4 << 20
const RECENT_MS = 3 * 60 * 60 * 1000 // the coordinator is whoever talked most in the last three hours
const FEED = 12
const UUID_FILE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/
// A cheap test before the JSON parse. The same words also sit inside huge housekeeping lines, so every hit is still
// judged by its own `type` and keys after parsing.
const WORTH_PARSING = /"msg_id"|"name":"SendMessage"|"customTitle"|"aiTitle"/

// "Today" starts at midnight, but never less than three hours back: someone working past midnight keeps the
// coordinator in the middle and the unread counts on the lamps.
const midnight = () => Math.min(new Date().setHours(0, 0, 0, 0), Date.now() - RECENT_MS)
const str = (v) => (typeof v === 'string' && v ? v : undefined)
const pipeKey = (v) => (typeof v === 'string' ? (v.match(/cc-msg-[0-9a-f]+/i)?.[0] ?? null) : null)
const natural = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

// ---------------------------------------------------------------------------------------------------------------------
// Open sessions: the status files

let registry = new Map() // sessionId -> the parsed status file
const lastGood = new Map() // file name -> last parse that worked (a file can be caught half-written)
const pipes = new Map() // a session's message address -> sessionId, remembered after the session closes

function alive(pid) {
  if (!Number.isInteger(pid)) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return e.code === 'EPERM'
  }
}

function readRegistry() {
  let names
  try {
    names = fs.readdirSync(SESSIONS).filter((f) => /^\d+\.json$/.test(f))
  } catch {
    return new Map()
  }
  for (const f of lastGood.keys()) if (!names.includes(f)) lastGood.delete(f)
  const out = new Map()
  for (const f of names) {
    let j
    try {
      j = JSON.parse(fs.readFileSync(path.join(SESSIONS, f), 'utf8'))
      if (j && typeof j === 'object') lastGood.set(f, j)
    } catch {
      // half-written: keep what we last read
    }
    j = lastGood.get(f)
    if (!j || typeof j.sessionId !== 'string' || !alive(j.pid)) continue
    const seen = out.get(j.sessionId)
    if (seen && (seen.updatedAt ?? 0) >= (j.updatedAt ?? 0)) continue
    out.set(j.sessionId, j)
    const key = pipeKey(j.messagingSocketPath)
    if (key) pipes.set(key, j.sessionId)
  }
  return out
}

// ---------------------------------------------------------------------------------------------------------------------
// Transcripts: who sent what to whom

const files = new Map() // sessionId -> { path, sid, offset, rest, title, aiTitle, pending, mtime, pct, hasTurn, usageSize, usageAt }
const where = new Map() // sessionId -> transcript path, for every transcript on disk
const msgs = new Map() // msg_id -> { fromSid, toSid, toRaw, fromName, fromPipe, summary, sentAt, deliveredAt }
const toAnnounce = [] // msg_ids first seen after start-up, waiting for both ends to be known
let booted = false
let indexedAt = 0

function indexTranscripts() {
  indexedAt = Date.now()
  let dirs
  try {
    dirs = fs.readdirSync(PROJECTS, { withFileTypes: true })
  } catch {
    return
  }
  for (const d of dirs) {
    if (!d.isDirectory()) continue
    let names
    try {
      names = fs.readdirSync(path.join(PROJECTS, d.name))
    } catch {
      continue
    }
    for (const n of names) {
      const m = UUID_FILE.exec(n)
      if (m) where.set(m[1], path.join(PROJECTS, d.name, n))
    }
  }
}

// Follow a transcript. One touched today is read from its start, for today's messages; an older one from its end.
function follow(sid) {
  if (files.has(sid)) return files.get(sid)
  const p = where.get(sid)
  if (!p) return null
  let st
  try {
    st = fs.statSync(p)
  } catch {
    return null
  }
  const f = { path: p, sid, offset: st.mtimeMs >= midnight() ? 0 : st.size, rest: null, pending: new Map(), mtime: st.mtimeMs }
  files.set(sid, f)
  return f
}

function note(id, patch) {
  let m = msgs.get(id)
  if (!m) {
    m = {}
    msgs.set(id, m)
    if (booted) toAnnounce.push(id)
  }
  for (const [k, v] of Object.entries(patch)) if (v !== undefined && !(Number.isNaN(v))) m[k] ??= v
}

function arrived(f, origin, timestamp) {
  if (typeof origin.msg_id !== 'string') return // a helper's report has no msg_id: not a message between sessions
  note(origin.msg_id, { toSid: f.sid, fromName: str(origin.name), fromPipe: str(origin.from), deliveredAt: Date.parse(timestamp) })
}

function ingest(f, line) {
  if (!WORTH_PARSING.test(line)) return
  let j
  try {
    j = JSON.parse(line)
  } catch {
    return
  }
  if (!j || typeof j !== 'object') return
  if (j.type === 'custom-title' && typeof j.customTitle === 'string') f.title = j.customTitle
  else if (typeof j.aiTitle === 'string') f.aiTitle = j.aiTitle
  else if (j.type === 'assistant') {
    const parts = j.message?.content
    if (!Array.isArray(parts)) return
    for (const b of parts) {
      if (b?.type !== 'tool_use' || b.name !== 'SendMessage' || !b.input || typeof b.id !== 'string') continue
      if (f.pending.size > 200) f.pending.clear()
      f.pending.set(b.id, { to: str(b.input.to) ?? str(b.input.recipient), summary: str(b.input.summary) })
    }
  } else if (j.type === 'user') {
    const id = j.toolUseResult?.msg_id
    if (typeof id === 'string') {
      const parts = j.message?.content
      const call = Array.isArray(parts) ? parts.find((x) => x?.type === 'tool_result')?.tool_use_id : undefined
      const sent = f.pending.get(call)
      f.pending.delete(call)
      if (j.toolUseResult.success === false) return
      note(id, { fromSid: f.sid, toRaw: sent?.to, summary: sent?.summary, sentAt: Date.parse(j.timestamp) })
    } else if (j.origin?.kind === 'peer') arrived(f, j.origin, j.timestamp)
  } else if (j.type === 'attachment') {
    const a = j.attachment
    if (a?.type === 'queued_command' && a.origin?.kind === 'peer') arrived(f, a.origin, j.timestamp)
  }
}

// Read what was added to a transcript since last time. Lines are cut on the newline BYTE, which never falls inside a
// multi-byte character; the unfinished last line waits in `rest` for its ending.
function drain(f) {
  let st
  try {
    st = fs.statSync(f.path)
  } catch {
    // The transcript moved (a session that changes folder takes its transcript along). Forget the path: the next
    // tick finds the new one and reads it from the top, and a message already noted is not counted twice.
    files.delete(f.sid)
    where.delete(f.sid)
    return
  }
  f.mtime = st.mtimeMs
  if (st.size < f.offset) {
    f.offset = 0
    f.rest = null
  }
  if (st.size === f.offset) return
  let fd
  try {
    fd = fs.openSync(f.path, 'r')
  } catch {
    return
  }
  try {
    while (f.offset < st.size) {
      const buf = Buffer.alloc(Math.min(CHUNK, st.size - f.offset))
      const got = fs.readSync(fd, buf, 0, buf.length, f.offset)
      if (got <= 0) break
      f.offset += got
      const data = f.rest ? Buffer.concat([f.rest, buf.subarray(0, got)]) : buf.subarray(0, got)
      const end = data.lastIndexOf(0x0a)
      if (end === -1) {
        f.rest = data.length > 64 << 20 ? null : data
        continue
      }
      f.rest = end + 1 < data.length ? Buffer.from(data.subarray(end + 1)) : null
      for (const line of data.subarray(0, end).toString('utf8').split('\n')) ingest(f, line)
    }
  } finally {
    fs.closeSync(fd)
  }
}

// How full a session's context window is, from the newest reading in its transcript. Re-read only when the file grew.
function readWindow(f) {
  const now = Date.now()
  if (f.usageSize === f.offset || now - (f.usageAt ?? 0) < 5000) return
  f.usageSize = f.offset
  f.usageAt = now
  try {
    const { usage, compacted } = readLatest(f.path)
    f.pct = usage ? pctOf(liveTotal(usage)) : null
    f.hasTurn = Boolean(usage || compacted)
  } catch {
    // keep the last reading
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The picture

function sidByName(name) {
  if (!name || name.startsWith('uds:')) return null
  const open = [...registry.values()].filter((j) => j.name === name)
  if (open.length === 1) return open[0].sessionId
  if (open.length > 1) return null
  let best = null
  for (const f of files.values()) if ((f.title ?? f.aiTitle) === name && (!best || f.mtime > best.mtime)) best = f
  return best?.sid ?? null
}

const ends = (m) => ({
  from: m.fromSid ?? pipes.get(pipeKey(m.fromPipe)) ?? sidByName(m.fromName),
  // Until its arrival is seen, a message's receiver is only a name. The first session found under that name keeps
  // it, so a later session that reuses the name does not inherit someone else's unread message.
  to: m.toSid ?? (m.toGuess ??= pipes.get(pipeKey(m.toRaw)) ?? sidByName(m.toRaw)),
})

function build() {
  const now = Date.now()
  const since = midnight()
  const nameOf = (sid) => registry.get(sid)?.name ?? files.get(sid)?.title ?? files.get(sid)?.aiTitle ?? sid.slice(0, 8)
  const count = new Map() // sessionId -> { today, recent, unread }
  const tally = (sid) => count.get(sid) ?? count.set(sid, { today: 0, recent: 0, unread: 0 }).get(sid)
  const pairs = new Map()
  const today = []
  for (const [id, m] of msgs) {
    const at = m.sentAt ?? m.deliveredAt
    if (!(at >= since)) {
      if (at < since - 86400000) msgs.delete(id)
      continue
    }
    const { from, to } = ends(m)
    if (!from || !to || from === to) continue
    today.push({ id, at, from, to, m })
    for (const sid of [from, to]) {
      tally(sid).today++
      if (now - at < RECENT_MS) tally(sid).recent++
    }
    if (!m.deliveredAt) tally(to).unread++
    if (registry.has(from) && registry.has(to)) {
      const key = from < to ? `${from}|${to}` : `${to}|${from}`
      const p = pairs.get(key) ?? pairs.set(key, { a: key.slice(0, 36), b: key.slice(37), n: 0, last: 0 }).get(key)
      p.n++
      p.last = Math.max(p.last, at)
    }
  }
  today.sort((x, y) => y.at - x.at)

  let hub = null
  for (const by of ['recent', 'today']) {
    for (const sid of registry.keys()) {
      const n = count.get(sid)?.[by] ?? 0
      // Two sessions that only talk to each other always tie: the one that has talked more all day wins.
      const all = count.get(sid)?.today ?? 0
      if (n > 0 && (!hub || n > hub.n || (n === hub.n && all > hub.all))) hub = { sid, n, all }
    }
    if (hub) break
  }

  const sessions = [...registry.values()]
    .map((j) => {
      const f = files.get(j.sessionId)
      const c = count.get(j.sessionId)
      return {
        id: j.sessionId,
        name: str(j.name) ?? j.sessionId.slice(0, 8),
        status: str(j.status) ?? 'unknown',
        waitingFor: str(j.waitingFor),
        since: j.statusUpdatedAt ?? j.updatedAt ?? j.startedAt,
        folder: j.cwd ? path.basename(j.cwd) : undefined,
        pct: f?.pct ?? undefined,
        ready: j.status === 'idle' && !f?.hasTurn && !c,
        talked: Boolean(c),
        unread: c?.unread || undefined,
      }
    })
    .sort((x, y) => natural.compare(x.name, y.name))

  return {
    sessions,
    hub: hub?.sid ?? null,
    pairs: [...pairs.values()],
    total: today.length,
    feed: today.slice(0, FEED).map(({ id, at, from, to, m }) => ({ id, at, from: nameOf(from), to: nameOf(to), summary: m.summary, read: Boolean(m.deliveredAt) })),
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The loop

const clients = new Set()
let latest = '{"sessions":[],"hub":null,"pairs":[],"total":0,"feed":[]}'
const send = (res, event, data) => res.write(`event: ${event}\ndata: ${data}\n\n`)

function tick() {
  registry = readRegistry()
  for (const sid of registry.keys()) {
    if (!where.has(sid) && Date.now() - indexedAt > 5000) indexTranscripts()
    follow(sid)
  }
  for (const f of files.values()) if (registry.has(f.sid) || !booted) drain(f)
  for (const [sid, j] of registry) {
    const f = files.get(sid)
    if (!f) continue
    f.title = str(j.name) ?? f.title // so a session keeps the name it went by after it closes
    readWindow(f)
  }

  const next = JSON.stringify(build())
  if (next !== latest) {
    latest = next
    for (const res of clients) send(res, 'snapshot', latest)
  }
  // A pulse on the page for each message first seen since start-up, once both of its ends are open sessions.
  for (let i = toAnnounce.length - 1; i >= 0; i--) {
    const id = toAnnounce[i]
    const m = msgs.get(id)
    const at = m?.sentAt ?? m?.deliveredAt
    const { from, to } = m ? ends(m) : {}
    const stale = !m || Date.now() - at > 60000
    if (!stale && !(from && to)) continue
    toAnnounce.splice(i, 1)
    if (stale || from === to || !registry.has(from) || !registry.has(to)) continue
    for (const res of clients) send(res, 'sent', JSON.stringify({ id, from, to }))
  }
}

indexTranscripts()
const startOfDay = midnight()
for (const [sid, p] of where) {
  try {
    if (fs.statSync(p).mtimeMs >= startOfDay) follow(sid)
  } catch {
    // gone since the listing
  }
}
try {
  tick()
} catch (e) {
  console.error('first read failed:', e.message)
}
booted = true
setInterval(() => {
  try {
    tick()
  } catch (e) {
    console.error('read failed:', e.message)
  }
}, TICK_MS)
setInterval(() => {
  for (const res of clients) res.write(': still here\n\n')
}, 20000)

// ---------------------------------------------------------------------------------------------------------------------
// The server: this laptop only

const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`, `[::1]:${PORT}`])
const SAFE = {
  'Cache-Control': 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
}
const plain = (res, code, text) => res.writeHead(code, { ...SAFE, 'Content-Type': 'text/plain; charset=utf-8' }).end(text)

function handle(req, res) {
  try {
    // The Host check stops another site from reaching this page through a name it points at 127.0.0.1.
    if (!HOSTS.has(req.headers.host ?? '')) return plain(res, 421, 'This page answers only at http://localhost:' + PORT + '/')
    if (req.method !== 'GET' && req.method !== 'HEAD') return plain(res, 405, 'Read only.')
    const origin = req.headers.origin
    if (origin && !HOSTS.has(origin.replace(/^https?:\/\//, ''))) return plain(res, 403, 'This page is not for other sites.')
    const url = (req.url ?? '/').split('?')[0]
    if (url === '/' || url === '/index.html') {
      const page = fs.readFileSync(PAGE)
      res.writeHead(200, { ...SAFE, 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': page.length })
      return res.end(req.method === 'HEAD' ? undefined : page)
    }
    if (url === '/events' && req.method === 'GET') {
      res.writeHead(200, { ...SAFE, 'Content-Type': 'text/event-stream; charset=utf-8', Connection: 'keep-alive' })
      res.write('retry: 2000\n\n')
      send(res, 'snapshot', latest)
      clients.add(res)
      req.on('close', () => clients.delete(res))
      return
    }
    plain(res, 404, 'Nothing here. The board is at http://localhost:' + PORT + '/')
  } catch (e) {
    console.error('request failed:', e.message)
    if (!res.headersSent) plain(res, 500, 'The board could not answer.')
    else res.end()
  }
}

let listening = 0
for (const host of ['127.0.0.1', '::1']) {
  const server = http.createServer(handle)
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already taken. If the board is already running, open http://localhost:${PORT}/ ; otherwise pass --port.`)
      process.exit(1)
    }
    if (host === '::1') return // no IPv6 on this machine: 127.0.0.1 is enough
    throw e
  })
  server.listen(PORT, host, () => {
    if (++listening === 1) console.log(`The Tower is at http://localhost:${PORT}/`)
  })
}
