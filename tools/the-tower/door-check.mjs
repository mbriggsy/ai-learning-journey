#!/usr/bin/env node
// Proves what door.mjs promises, against a stand-in board that writes down every request that reaches it.
// It uses free ports of its own and a settings file in the temp folder; it never touches the real board or its door.
//
//   node tools/the-tower/door-check.mjs        exit 0 and "all passed", or exit 1 and the list of what failed

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { OFFICE_FILES } from './office-files.mjs'

const DOOR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'door.mjs')
const NAME = 'laptop.example.ts.net', SHORT = 'laptop', OWNER = 'owner@example.com'
const failed = []
let count = 0
const check = (what, ok, got) => {
  count++
  if (!ok) failed.push(what + (got === undefined ? '' : ' (got ' + JSON.stringify(got) + ')'))
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)) })
})

// ---- the stand-in board ----
const seen = [] // every request that got past the door
let openFeeds = 0
const board = http.createServer((req, res) => {
  seen.push({ method: req.method, url: req.url, headers: req.headers })
  if (req.url === '/events') {
    openFeeds++
    req.on('close', () => openFeeds--)
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Content-Security-Policy': "default-src 'none'" })
    return res.write('event: snapshot\ndata: {"ok":true}\n\n')
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'", 'Set-Cookie': 'never=passed-on' }).end('STAND-IN PAGE')
})
const boardPort = await freePort()
await new Promise((r) => board.listen(boardPort, '127.0.0.1', r))

// ---- two doors: one with settings, one with none ----
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tower-door-check-'))
const config = path.join(dir, 'door.json')
fs.writeFileSync(config, JSON.stringify({ hosts: [NAME, SHORT], owner: OWNER }))
const kids = []
async function startDoor(configPath, ...more) {
  const port = await freePort()
  const kid = spawn(process.execPath, [DOOR, '--port', String(port), '--board', String(boardPort), '--config', configPath, ...more], { stdio: ['ignore', 'pipe', 'pipe'] })
  kids.push(kid)
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('the door did not start in 10 seconds')), 10000)
    kid.stdout.on('data', (d) => { if (String(d).includes('The door is at')) { clearTimeout(timer); resolve() } })
    kid.on('exit', (code) => { clearTimeout(timer); reject(new Error('the door exited with code ' + code)) })
  })
  return port
}

const ask = (port, { method = 'GET', path: p = '/', headers = {}, body } = {}) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port, method, path: p, headers }, (res) => {
    let text = ''
    res.on('data', (d) => { text += d })
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }))
  })
  req.on('error', (e) => resolve({ status: 0, text: e.message, headers: {} }))
  req.setTimeout(5000, () => req.destroy(new Error('no answer in 5 seconds')))
  req.end(body)
})
// Open the live feed and hand back the first words that arrive, with the request so the caller can hang up.
const openFeed = (port, headers) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port, path: '/events', headers }, (res) => {
    if (res.statusCode !== 200) { res.resume(); return resolve({ status: res.statusCode, req, text: '' }) }
    res.once('data', (d) => resolve({ status: 200, type: res.headers['content-type'], text: String(d), req }))
  })
  req.on('error', () => resolve({ status: 0, req, text: '' }))
  req.end()
})

let exit = 1
try {
  const door = await startDoor(config)
  const bare = await startDoor(path.join(dir, 'no-such-file.json'))
  const testDoor = await startDoor(config, '--local') // the check's own mode; the real door is never started with it
  const me = { Host: NAME, 'Tailscale-User-Login': OWNER }
  const here = { Host: `localhost:${testDoor}` }

  // 1. The board page and the files of the office. (The third thing, the live feed, is part 4.)
  let before = seen.length
  let r = await ask(testDoor, { headers: here })
  check('--local: this laptop gets the page', r.status === 200 && r.text === 'STAND-IN PAGE', r.status)
  check('the board’s safety header comes through', r.headers['content-security-policy'] === "default-src 'none'", r.headers['content-security-policy'])
  check('a cookie the board set is not passed on', r.headers['set-cookie'] === undefined, r.headers['set-cookie'])
  r = await ask(door, { headers: { ...me, Cookie: 'a=b', Authorization: 'Bearer x', 'X-Forwarded-For': '1.2.3.4', Referer: 'https://elsewhere.example/' }, path: '/?demo=full&x=<script>' })
  check('the owner by name gets the page', r.status === 200 && r.text === 'STAND-IN PAGE', r.status)
  const got = seen[seen.length - 1]
  check('the board is asked under its own name', got.headers.host === `localhost:${boardPort}`, got.headers.host)
  check('the board is asked for / with no query', got.url === '/', got.url)
  check('nothing the visitor sent reaches the board', !['cookie', 'authorization', 'x-forwarded-for', 'referer', 'origin', 'tailscale-user-login'].some((h) => h in got.headers), Object.keys(got.headers))
  check('the owner by short name gets the page', (await ask(door, { headers: { Host: SHORT + ':80', 'Tailscale-User-Login': OWNER } })).status === 200)
  check('the owner’s login in another case is still the owner', (await ask(door, { headers: { Host: NAME.toUpperCase(), 'Tailscale-User-Login': 'Owner@Example.COM' } })).status === 200)
  r = await ask(door, { method: 'HEAD', headers: me })
  check('HEAD / answers with no body', r.status === 200 && r.text === '', r.status)
  check('the owner’s own page may name itself as origin', (await ask(door, { headers: { ...me, Origin: 'https://' + NAME } })).status === 200)
  check('those requests reached the board, and only as GET or HEAD', seen.length === before + 6 && seen.slice(before).every((s) => s.method === 'GET' || s.method === 'HEAD'), seen.length - before)
  for (const p of OFFICE_FILES.keys()) {
    before = seen.length
    r = await ask(door, { path: p + '?demo=still', headers: me })
    check('the owner gets ' + p, r.status === 200, r.status)
    check('the board is asked for exactly ' + p, seen.length === before + 1 && seen[before].url === p, seen.slice(before).map((s) => s.url))
  }

  // 2. Who is refused. None of these may reach the board.
  before = seen.length
  const refusals = [
    ['a name it was not given', { Host: 'elsewhere.example', 'Tailscale-User-Login': OWNER }, 421],
    ['the board’s own name', { Host: `localhost:${boardPort}` }, 421],
    ['the right name with no login', { Host: NAME }, 403],
    ['the right name with an empty login', { Host: NAME, 'Tailscale-User-Login': '' }, 403],
    ['the right name with someone else’s login', { Host: NAME, 'Tailscale-User-Login': 'stranger@example.com' }, 403],
    ['a login that only starts like the owner’s', { Host: NAME, 'Tailscale-User-Login': OWNER + '.evil.example' }, 403],
    ['two logins in one header', { Host: NAME, 'Tailscale-User-Login': OWNER + ', stranger@example.com' }, 403],
    ['the owner, but from the public internet', { ...me, 'Tailscale-Funnel-Request': '?1' }, 403],
    // the bypass a sibling session's review found on 2026-12-23: over HTTPS a visitor through Serve picks the Host
    ['this laptop’s name, with no login', { Host: `localhost:${door}` }, 421],
    ['this laptop’s name, as Serve would pass it on', { Host: `localhost:${door}`, 'X-Forwarded-For': '100.64.0.9', 'X-Forwarded-Host': `localhost:${door}`, 'Tailscale-User-Login': 'stranger@example.com' }, 421],
    ['this laptop’s name, even with the owner’s login', { Host: `127.0.0.1:${door}`, 'Tailscale-User-Login': OWNER }, 421],
    ['the owner’s page asked for by another site', { ...me, Origin: 'https://elsewhere.example' }, 403],
  ]
  for (const [what, headers, want] of refusals) {
    r = await ask(door, { headers })
    check('refused: ' + what, r.status === want, r.status)
  }
  // --local does not reopen it: a request that carries what a proxy adds is not this laptop's own browser
  for (const [what, extra] of [['a login', { 'Tailscale-User-Login': 'stranger@example.com' }], ['the owner’s login', { 'Tailscale-User-Login': OWNER }], ['X-Forwarded-For', { 'X-Forwarded-For': '100.64.0.9' }], ['X-Forwarded-Host', { 'X-Forwarded-Host': 'x' }], ['Forwarded', { Forwarded: 'for=100.64.0.9' }], ['the public-internet mark', { 'Tailscale-Funnel-Request': '?1' }]]) {
    r = await ask(testDoor, { headers: { ...here, ...extra } })
    check('refused: --local, this laptop’s name with ' + what, r.status === 403, r.status)
  }
  check('no refused visitor reached the board', seen.length === before, seen.length - before)

  // 3. What is refused, even for the owner. None of these may reach the board either.
  before = seen.length
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    for (const p of ['/', '/office', '/go?id=anything', '/look', '/events']) {
      r = await ask(door, { method, path: p, headers: { ...me, Origin: 'https://' + NAME, 'Content-Type': 'application/json' }, body: method === 'OPTIONS' ? undefined : '{}' })
      check(`refused: ${method} ${p}`, r.status === 405, r.status || r.text)
    }
  }
  for (const p of ['/go', '/go?id=anything', '/look', '/events/', '/events/more', '//events', '/index.html/', '/%2e%2e/look', '/..%2flook', '/board.mjs', '/favicon.ico', '/office/', '/office/board.mjs', '/office/../board.mjs', '/office/index.html', '/office-files.mjs', `http://localhost:${boardPort}/look`]) {
    r = await ask(door, { path: p, headers: me })
    check('refused: GET ' + p, r.status === 404, r.status)
  }
  check('refused: HEAD /events', (await ask(door, { method: 'HEAD', path: '/events', headers: me })).status === 404)
  check('nothing refused reached the board', seen.length === before, seen.length - before)

  // 4. The live feed: it flows, it lets go of the board when the visitor leaves, and it has a ceiling.
  const feed = await openFeed(door, me)
  check('the owner gets the live feed', feed.status === 200 && /event-stream/.test(feed.type ?? '') && feed.text.includes('event: snapshot'), feed.status)
  check('the board holds one feed open', openFeeds === 1, openFeeds)
  feed.req.destroy()
  await wait(400)
  check('when the visitor leaves, the board’s feed is let go', openFeeds === 0, openFeeds)
  const many = []
  for (let i = 0; i < 6; i++) many.push(await openFeed(door, me))
  check('six feeds may be open at once', many.every((f) => f.status === 200), many.map((f) => f.status))
  const extra = await openFeed(door, me)
  check('a seventh feed is refused', extra.status === 503, extra.status)
  for (const f of [...many, extra]) f.req.destroy()
  await wait(400)
  check('all feeds let go', openFeeds === 0, openFeeds)
  const again = await openFeed(door, me)
  check('after they close, a feed opens again', again.status === 200, again.status)
  again.req.destroy()

  // 5. With no settings file the door answers at no name at all.
  before = seen.length
  check('no settings: the owner’s name is not known', (await ask(bare, { headers: me })).status === 421)
  check('no settings: this laptop’s name is not answered either', (await ask(bare, { headers: { Host: `127.0.0.1:${bare}` } })).status === 421)
  fs.writeFileSync(path.join(dir, 'no-owner.json'), JSON.stringify({ hosts: [NAME] }))
  const ownerless = await startDoor(path.join(dir, 'no-owner.json'))
  check('names with no owner: the name is not answered', (await ask(ownerless, { headers: { Host: NAME } })).status === 421)
  check('names with no owner: a visitor cannot name themselves in', (await ask(ownerless, { headers: { Host: NAME, 'Tailscale-User-Login': '' } })).status === 421)

  // 6. Only this laptop can connect: the door is not on any network address.
  const mine = Object.values(os.networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal).map((a) => a.address)
  for (const address of mine) {
    const reached = await new Promise((resolve) => {
      const s = net.connect({ host: address, port: door })
      s.setTimeout(1500, () => { s.destroy(); resolve(false) })
      s.on('connect', () => { s.destroy(); resolve(true) })
      s.on('error', () => resolve(false))
    })
    check('the door cannot be reached at this laptop’s network address', !reached)
  }
  check('this laptop has a network address to try', mine.length > 0, mine.length)

  // 7. Across the whole run, the board saw nothing but the page, the files of the office and the feed.
  check('the board only ever saw GET or HEAD', seen.every((s) => s.method === 'GET' || s.method === 'HEAD'), [...new Set(seen.map((s) => s.method))])
  check('the board only ever saw /, /events and the files of the office', seen.every((s) => s.url === '/' || s.url === '/events' || OFFICE_FILES.has(s.url)), [...new Set(seen.map((s) => s.url))])
  check('the board was always asked under its own name', seen.every((s) => s.headers.host === `localhost:${boardPort}`))

  if (failed.length) {
    console.log(failed.length + ' of ' + count + ' checks FAILED:')
    for (const f of failed) console.log('  - ' + f)
  } else {
    console.log('all passed (' + count + ' checks)')
    exit = 0
  }
} catch (e) {
  console.log('The check could not run: ' + e.message)
} finally {
  for (const kid of kids) kid.kill()
  board.closeAllConnections?.()
  board.close()
  fs.rmSync(dir, { recursive: true, force: true })
}
process.exit(exit)
