#!/usr/bin/env node
// The door: a read-only way in to The Tower for its owner, from a private network (Tailscale Serve).
//
// The board itself answers on this laptop only, and only at its own name (board.mjs, "The server: this laptop only").
// A private network hands a visitor's request to a program on this laptop under ANOTHER name, so something has to
// stand between the two. That is this file, and it is deliberately not the board: nothing that comes through here can
// reach the board's two actions (POST /go raises a terminal window, POST /look spends tokens).
//
//   - It listens on 127.0.0.1 only. Nothing on the home network or the internet can connect to it; only a program on
//     this laptop can, and the private network's own program is the one that is meant to.
//   - It passes on GET / (the board page), the files of the office page by the same fixed list the board has
//     (office-files.mjs), and GET /events (the live feed), and nothing else. Every other method and every other path is
//     refused here and never reaches the board.
//   - It builds its own request to the board. Nothing the visitor sent is passed on: no header, no query, no body.
//   - A visitor who comes by name must be the owner: the private network puts the signed-in person's login in the
//     Tailscale-User-Login header (and strips any copy a visitor sends), and the door compares it with the one login in
//     its settings. A request that came in from the public internet (Tailscale-Funnel-Request) is refused whatever
//     else it carries, so a mistaken "funnel" command cannot publish the board.
//   - "This laptop" is never taken from what a request says about itself. A visitor through Tailscale Serve over
//     HTTPS chooses the Host that reaches the door (serve.go: the route is picked by the TLS name, and the visitor's
//     own Host is passed on), so a door that let "Host: localhost" in without a login would let in anyone on the
//     private network. So the door answers at its given names only, and always asks for the owner. --local, for the
//     check and for a look from this laptop's own browser, adds the laptop's names, and even then refuses a request
//     that carries any header a proxy adds. It is never part of the command that starts the door for real.
//   - With no settings file it answers at no name at all.
//   - What it does not defend against: a program on this laptop. That program can already read the board directly.
//
// Settings: ~/.claude/the-tower-door.json  { "hosts": ["laptop.example.ts.net", "laptop"], "owner": "me@example.com" }
// The file is outside the repo on purpose: the repo is public, and the login and the device name are not.
//
//   node tools/the-tower/door.mjs [--port 9012] [--board 9010] [--config <file>] [--local]
//   node tools/the-tower/door-check.mjs      proves each refusal above against a stand-in board

import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { OFFICE_FILES } from './office-files.mjs'

const arg = (name, fallback) => {
  const at = process.argv.indexOf(name)
  return at > -1 && process.argv[at + 1] ? process.argv[at + 1] : fallback
}
const PORT = Number(arg('--port', 9012))
const BOARD = Number(arg('--board', 9010))
const CONFIG = path.resolve(arg('--config', path.join(os.homedir(), '.claude', 'the-tower-door.json')))
for (const [what, p] of [['--port', PORT], ['--board', BOARD]]) {
  if (!Number.isInteger(p) || p < 1024 || p > 65535) {
    console.error(`${what} must be a port number from 1024 to 65535.`)
    process.exit(1)
  }
}
if (PORT === BOARD) {
  console.error('The door needs its own port, not the board’s.')
  process.exit(1)
}

// The names the door answers at, and the one login it opens for. Read once: start the door again after a change.
// Anything missing or malformed means "no name, no owner", and then no visitor who comes by name gets in.
function readSettings() {
  try {
    const c = JSON.parse(fs.readFileSync(CONFIG, 'utf8'))
    const hosts = Array.isArray(c.hosts) ? c.hosts.filter((h) => typeof h === 'string' && h.trim()).map((h) => h.trim().toLowerCase()) : []
    const owner = typeof c.owner === 'string' ? c.owner.trim().toLowerCase() : ''
    return { hosts: new Set(owner ? hosts : []), owner } // names without an owner would be names anyone could use
  } catch {
    return { hosts: new Set(), owner: '' }
  }
}
const settings = readSettings()

// --local only: this laptop's own names. Serve always adds X-Forwarded-* to what it passes on (serve.go,
// addProxyForwardedHeaders), so a request with any such header did not come from this laptop's own browser.
const LOCAL = new Set(process.argv.includes('--local') ? [`localhost:${PORT}`, `127.0.0.1:${PORT}`] : [])
const viaProxy = (headers) => Object.keys(headers).some((k) => k.startsWith('tailscale-') || k.startsWith('x-forwarded-') || k === 'forwarded' || k === 'via')
const MAX_STREAMS = 6 // one owner, a phone and a spare tab or two; more than that is not the owner
const KEEP = ['content-type', 'content-length', 'cache-control', 'x-content-type-options', 'referrer-policy', 'content-security-policy']
const SAFE = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" }
let streams = 0

// A refusal also ends the connection: the door has not read what the visitor sent, so the line is not reused.
const refuse = (res, code, text) => res.writeHead(code, { ...SAFE, 'Content-Type': 'text/plain; charset=utf-8', Connection: 'close' }).end(text)

// Ask the board for one of the things it may ask for, with a request made here from nothing but the path.
function pass(req, res, pathTo, live) {
  let counted = live
  if (live) streams++
  const up = http.request({
    host: '127.0.0.1', port: BOARD, path: pathTo, method: live ? 'GET' : req.method,
    headers: { Host: `localhost:${BOARD}`, Accept: live ? 'text/event-stream' : '*/*' },
  }, (from) => {
    const headers = {}
    for (const k of KEEP) if (from.headers[k] !== undefined) headers[k] = from.headers[k]
    res.writeHead(from.statusCode ?? 502, headers)
    from.pipe(res)
  })
  const done = () => {
    if (counted) { counted = false; streams-- }
    up.destroy()
  }
  if (!live) up.setTimeout(10000, () => up.destroy(new Error('the board took too long')))
  up.on('error', () => {
    done()
    if (!res.headersSent) refuse(res, 502, 'The board is not answering.')
    else res.destroy()
  })
  up.on('close', done)
  res.on('close', done) // the visitor went away: let go of the board's end too
  up.end()
}

function handle(req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') return refuse(res, 405, 'Read only.')
    if ('tailscale-funnel-request' in req.headers) return refuse(res, 403, 'This door is not open to the internet.')
    const host = String(req.headers.host ?? '').toLowerCase()
    const byName = settings.hosts.has(host.replace(/:\d+$/, ''))
    if (!LOCAL.has(host) && !byName) return refuse(res, 421, 'This door does not answer at that name.')
    if (!byName && viaProxy(req.headers)) return refuse(res, 403, 'That name is for this laptop only.')
    if (byName) {
      const who = String(req.headers['tailscale-user-login'] ?? '').trim().toLowerCase()
      if (!settings.owner || who !== settings.owner) return refuse(res, 403, 'This door opens for its owner only.')
    }
    const origin = req.headers.origin
    if (origin && String(origin).replace(/^https?:\/\//, '').toLowerCase() !== host) return refuse(res, 403, 'This page is not for other sites.')
    const url = (req.url ?? '/').split('?')[0]
    if (url === '/' || url === '/index.html') return pass(req, res, '/', false)
    if (OFFICE_FILES.has(url)) return pass(req, res, url, false)
    if (url === '/events' && req.method === 'GET') {
      if (streams >= MAX_STREAMS) return refuse(res, 503, 'Too many pages are open on the board. Close one and try again.')
      return pass(req, res, '/events', true)
    }
    refuse(res, 404, 'Nothing here.')
  } catch (e) {
    console.error('request failed:', e.message)
    if (!res.headersSent) refuse(res, 500, 'The door could not answer.')
    else res.destroy()
  }
}

const server = http.createServer(handle)
server.maxConnections = 32
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already taken. Is the door already running? Otherwise pass --port.` : 'The door could not start: ' + e.message)
  process.exit(1)
})
server.listen(PORT, '127.0.0.1', () => {
  const names = settings.hosts.size ? settings.hosts.size + ' name(s) from ' + CONFIG : 'no name yet (no settings in ' + CONFIG + ')'
  console.log(`The door is at http://127.0.0.1:${PORT}/ and passes to the board on ${BOARD}. It answers by: ${names}${LOCAL.size ? ', and to this laptop (--local)' : ''}.`)
})
