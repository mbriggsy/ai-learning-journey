// The office page's check, a small server for building it, and a measure of what it costs to leave open.
//
//   node tools/the-tower/office-check.mjs                    exit 0 and "all passed", or a line for each failure and exit 1
//   node tools/the-tower/office-check.mjs --shots <folder>   also saves pictures of the page
//   node tools/the-tower/office-check.mjs --serve 9021
//   node tools/the-tower/office-check.mjs --cost [seconds]
//
// The six checks run side by side in one headless browser (Playwright, borrowed from projects/the-back-nine), on made-up
// sessions only: the words of the two pages, rooms and faces, words that sit on each other, every state's drawing,
// canisters and walkers, and the real board.mjs on a spare port with a made-up home folder.
//
// --serve serves the board page at /, the office at /office with its real header, and a feed at /events that is always the
// made-up crowded day of office/demo.mjs. So http://localhost:9021/office is the page as it runs live, and
// http://localhost:9021/office?demo is its demo. No real session is read, and /go and /look are not there.
//
// --cost opens the crowded day in Chrome with the laptop's own graphics, at 1440 x 731 and double pixels, and prints the
// processor time of the page and of the graphics process as a share of one core: with no message, with one every 30
// seconds, and with the demo's scenes running. It is not a check, since the figure depends on what else the laptop does. Under 15% is the target.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { crowd } from './office/demo.mjs'
import { read } from './office/facts.mjs'
import { bookText, layout, mailRoute, newBook, readBook, settle } from './office/plan.mjs'
import { OFFICE_FILES, OFFICE_POLICY } from './office-files.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const playwright = () => createRequire(path.join(here, '../../projects/the-back-nine/package.json'))('@playwright/test')
const HEADERS = { 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': OFFICE_POLICY }

function serve(port, ready) {
  const answer = (res, code, headers, body) => res.writeHead(code, headers).end(body)
  const server = http.createServer((req, res) => {
    const url = req.url.split('?')[0], file = OFFICE_FILES.get(url)
    if (req.method !== 'GET') return answer(res, 405, { 'Content-Type': 'text/plain' }, 'Read only.')
    if (url === '/') return answer(res, 200, { 'Content-Type': 'text/html; charset=utf-8' }, fs.readFileSync(path.join(here, 'index.html')))
    if (file) return answer(res, 200, { ...HEADERS, 'Content-Type': file.type }, fs.readFileSync(path.join(here, 'office', file.file)))
    if (url !== '/events') return answer(res, 404, { 'Content-Type': 'text/plain' }, 'Nothing here.')
    res.writeHead(200, { ...HEADERS, 'Content-Type': 'text/event-stream; charset=utf-8', Connection: 'keep-alive' })
    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    res.write('retry: 2000\n\n')
    send('snapshot', crowd(Date.now()))
    const beat = setInterval(() => send('here', 1), 20000)
    req.on('close', () => clearInterval(beat))
  })
  server.on('error', (e) => { console.error(e.message); process.exit(1) })
  server.listen(port, '127.0.0.1', () => ready(server.address().port))
  return server
}

async function cost(seconds) {
  const { chromium } = playwright()
  const port = await new Promise((done) => serve(0, done))
  for (const [what, query] of [['no message', '?demo=still'], ['a message every 30 seconds', '?demo=still&mail=30'], ['the demo, with somebody nearly always on the way', '?demo']]) {
    const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--enable-gpu-rasterization'] })
    const cdp = await browser.newBrowserCDPSession()
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 731 }, deviceScaleFactor: 2 })).newPage()
    await page.goto(`http://localhost:${port}/office${query}`)
    await page.waitForTimeout(3000)
    const used = async () => {
      const sum = {}
      for (const p of (await cdp.send('SystemInfo.getProcessInfo')).processInfo) sum[p.type] = (sum[p.type] ?? 0) + p.cpuTime
      return sum
    }
    const a = await used(), from = performance.now()
    await page.waitForTimeout(seconds * 1000)
    const z = await used(), share = (type) => (100000 * (z[type] - a[type])) / (performance.now() - from)
    console.log(`${what}: ${(share('renderer') + share('GPU')).toFixed(1)}% of one core (page ${share('renderer').toFixed(1)}, graphics ${share('GPU').toFixed(1)})`)
    await browser.close()
  }
  process.exit(0)
}

// ---- the check ----
const LAPTOP = { width: 1440, height: 731 }, PHONE = { width: 390, height: 844 }
const MIN = 60000, NOW = new Date(2026, 11, 23, 17, 36, 20).getTime() // the frozen clock: half past five on a Wednesday
const failures = new Map() // what failed -> how often
const fail = (what) => failures.set(what, (failures.get(what) ?? 0) + 1)
const same = (what, board, office) => { if (JSON.stringify(board) !== JSON.stringify(office)) fail(`words: ${what}: the board says ${JSON.stringify(board)}, the office ${JSON.stringify(office)}`) }
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

// A page of its own, with the clock stopped at NOW unless `live`. Anything it writes to the console as an error counts.
async function visit(browser, url, { size = LAPTOP, live, font, still } = {}) {
  const phone = size === PHONE, context = await browser.newContext({ viewport: size, hasTouch: phone, isMobile: phone, reducedMotion: still ? 'reduce' : 'no-preference' }), page = await context.newPage()
  const where = url.replace(/^https?:\/\/[^/]*/, '')
  page.on('pageerror', (e) => fail(`${where}: page error: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') fail(`${where}: console: ${m.text()}`) })
  if (!live) await page.clock.setFixedTime(NOW)
  if (font) await page.route('**/office/pen.mjs', async (route) => {
    const answer = await route.fetch(), text = await answer.text()
    await route.fulfill({ response: answer, body: text.replace(/const (FACE|LITE) = .*/g, (_, name) => `const ${name} = '${font}'`) })
  })
  await page.goto(url)
  if (url.includes('demo') && !url.includes('sheet')) await page.waitForFunction(() => window.office?.plan)
  return page
}

// 1. The two pages say the same about the same facts.
function everyState() {
  const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), at = (min, sec = 0) => NOW - min * MIN - sec * 1000
  let n = 0
  const s = (name, status, since, more) => ({ id: id(++n), name, status, since, started: at(200), ready: false, talked: true, said: 3, folder: 'the-project', wrote: at(1), ...more })
  const flow = (name, count, done) => ({ name, working: Array.from({ length: count }, (_, i) => `${name}:${i}`), done })
  const ask = (...mins) => mins.map((m, i) => ({ of: 'lead-' + (i + 1), at: at(m) })), owes = (...mins) => mins.map((m) => ({ by: 'build-1', at: at(m) }))
  const sessions = [
    s('lead-1', 'idle', at(2), { pct: 48, owes: owes(2, 9, 30, 70) }), s('lead-2', 'idle', at(0, 59), { pct: 0 }),
    s('build-1', 'busy', at(0), { pct: 59.6 }), s('build-2', 'busy', at(1), { pct: 60, unread: 2 }), s('build-3', 'busy', at(59, 59), { pct: 100, crew: { helpers: ['Map the files'], flows: [] } }),
    s('build-4', 'busy', at(60), { crew: { helpers: ['One', 'Two', 'Three'], flows: [flow('review', 7, 2), flow('verify', 0, 4), flow('map', 6, 0)] }, asking: ask(4.99) }),
    s('build-5', 'idle', at(130), { pct: 61.2, asking: ask(5), said: undefined, talked: false }), s('build-6', 'idle', at(1500), { asking: ask(6, 40, 90, 3), wrote: undefined }),
    s('build-7', 'waiting', at(6), { waitingFor: 'it asked a question', asked: true, pct: 31 }), s('build-8', 'waiting', at(1), { waitingFor: 'permission prompt', crew: { helpers: ['One', 'Two'], flows: [] } }),
    s('build-9', 'waiting', at(70), { waitingFor: 'dialog open' }), s('build-10', 'waiting', at(0)), s('build-11', 'resting', at(3)), s('build-12', 'unknown', at(3), { pct: 12.5 }),
    s('build-13', 'idle', at(1), { ready: true, talked: false, said: undefined, started: at(1), wrote: undefined, folder: undefined }),
  ]
  let k = 0
  const c = (state, more) => ({ id: 'c:trig_' + ++k, name: 'cloud-' + k, state, at: at(4), link: 'https://claude.ai/code/session_' + k, ...more })
  const over = (verdict, more) => c('idle', { verdict, stopped: at(12), gist: 'It pushed its branch.', read: at(4), ...more })
  const cloud = [
    c('running'), c('running', { at: undefined }), c('running', { id: 'c:n:cloud-3', link: undefined }), c('due', { at: undefined, due: NOW + 9 * MIN }), c('due', { due: NOW - 9 * MIN }), c('due'),
    over('done'), over('done', { stopped: undefined }), over('done'), over('asked', { whom: 'you' }), over('asked'), over('asked', { whom: 'tower', by: 'lead-1' }), over('asked', { whom: 'tower' }),
    over('paused'), over('stuck'), over('stuck', { stopped: undefined }), c('idle', { stopped: at(80) }), c('idle'), c('idle', { verdict: 'finished' }), c('unknown'), c('sleeping'),
  ]
  const ties = cloud.slice(0, 12).map((x, i) => ({ a: id(i < 10 ? 1 : 2), b: x.id, n: i % 3, last: at(20), ...(i % 2 ? {} : { made: true }) }))
  const pairs = sessions.slice(1, 8).map((x, i) => ({ a: id(1), b: x.id, n: 9 - i, last: at(9) }))
  const m = (i, more) => ({ id: 'w-' + i, at: at(i * 7), from: 'lead-1', to: 'build-2', summary: 'Take the next one', read: true, ...more })
  const feed = [m(1, { read: false }), m(2, { asks: 'open' }), m(3, { read: false, asks: 'open' }), m(4, { asks: 'answered' }), m(5, { summary: undefined }), m(6, { to: 'cloud-1' })]
  const day = 24 * 60 * MIN, week = (used, days, more) => ({ used, resets: NOW + days * day, at: at(1), up: 0, over: 60, ...more })
  const full = { sessions, hub: id(1), pairs, total: 45, feed, cloud, ties, week: week(38, 4.6, { up: 3, over: 42 }), look: { any: true, at: at(3), every: 600000 } }
  const few = { ...full, sessions: sessions.slice(0, 3), cloud: cloud.slice(0, 7), ties: ties.slice(0, 6), pairs: [], total: 1 }
  const nobody = { sessions: [], hub: null, pairs: [], total: 0, feed: [], cloud: [], ties: [] }
  return [
    full,
    { ...few, week: week(92, 0.2, { up: 1, over: 20 }), look: { any: true, busy: true } }, { ...few, week: week(60, 1.1, { over: 4 }), look: { any: true, at: at(70), failed: true } },
    { ...few, week: week(99.6, 0.01, { up: 9 }), look: { any: true, failed: 'guard' } }, { ...few, week: week(3, 6.9, { at: undefined }), look: { any: true } }, { ...few, hub: null, week: undefined, look: { every: 600000 } },
    { ...few, cloud: [...cloud.slice(6, 9), over('done')], ties: [] }, { ...few, cloud: [c('idle', { stopped: at(80) }), c('idle'), ...Array.from({ length: 7 }, () => c('running'))], ties: [] }, { ...few, cloud: [over('asked')], sessions: sessions.slice(2, 4) }, { ...few, sessions: [], cloud: cloud.slice(9, 11), hub: null, ties: [] },
    nobody, { ...nobody, cloud: undefined, ties: undefined }, { ...nobody, sessions: [sessions[8]], total: 2 },
  ]
}
const boardSays = (snap) => { // runs in the board page
  /* global apply, nodes, folded, sessionCard, cloudCard, weekCard, feedEl */
  apply(snap)
  const lines = (box) => [...box.children].flatMap((e) => {
    if (e.tagName === 'DL') return [...e.children].filter((x) => x.tagName === 'DT').map((dt) => [dt.textContent, ...[...dt.nextSibling.children].map((v) => v.textContent)]).filter((row) => row.length > 1)
    if (e.tagName === 'UL') return [...e.querySelectorAll('li > span')].map((w) => [...w.childNodes].map((x) => x.textContent))
    return [[e.className === 'meter' ? e.querySelector('p').textContent : e.textContent]]
  })
  const card = (draw, x) => { const box = document.createElement('div'); draw(box, x); return lines(box) }, words = (q) => document.querySelector(q).textContent
  const cloud = snap.cloud ?? [], label = (x) => nodes.get(x.id).root.getAttribute('aria-label'), state = (x) => nodes.get(x.id).root.dataset.state
  return {
    count: /^\((\d+)\)/.exec(document.title)?.[1] ?? '0', total: words('#feedHead'),
    labels: [...snap.sessions, ...cloud].map(label), looks: snap.sessions.map(state), asks: cloud.filter((c) => state(c) === 'waiting').map((c) => c.id), done: folded.size,
    look: [document.querySelector('#look').hidden, document.querySelector('#look').disabled, words('#look'), words('#lookSaid')],
    week: snap.week ? [document.querySelector('#week').getAttribute('aria-label'), words('#weekUsed'), words('#weekUp'), words('#weekReset')] : null,
    cards: Object.fromEntries([...snap.sessions.map((s) => [s.name, card(sessionCard, s)]), ...cloud.map((c) => [c.name, card(cloudCard, c)]), ...(snap.week ? [['the week', card(weekCard, snap.week)]] : [])]),
    log: [...feedEl.children].map((li) => [li.firstChild.firstChild.textContent, li.querySelector('time').textContent, li.lastChild.textContent]),
  }
}
const officeSays = async (snap) => { // runs in the office
  const { read, card } = await import('/office/facts.mjs'), away = !['localhost', '127.0.0.1'].includes(location.hostname), how = { now: Date.now(), away }
  office.apply(snap)
  const facts = read(snap, how), cloud = snap.cloud ?? [], alone = (c) => read({ ...snap, cloud: [c] }, how).sky[0]
  const lines = (id) => card(facts, [id], how).map((l) => (l.t === 'row' ? [l.label, ...l.values] : l.t === 'item' ? [l.text, ...(l.small ? [l.small] : [])] : [(l.t === 'gauge' ? l.label : '') + l.text]))
  const words = (q) => document.querySelector(q)?.textContent, spots = new Set([...document.querySelectorAll('.spot')].map((e) => e.getAttribute('aria-label')))
  return {
    unsaid: [...facts.people, ...facts.sky].filter((x) => !spots.has(x.label) && !office.plan.line.more?.ids.includes(x.id)).map((x) => x.label),
    count: /^\((\d+)\)/.exec(document.title)?.[1] ?? '0', total: words('#today span'),
    labels: [...facts.people.map((p) => p.label), ...cloud.map((c) => alone(c).label)], looks: facts.people.map((p) => p.look), asks: cloud.filter((c) => alone(c).kind === 'asksYou').map((c) => c.id), done: facts.sky.find((p) => p.key === 'fold:done')?.count ?? 0,
    folds: facts.sky.filter((p) => p.count > 1).map((p) => [p.name, p.ids]),
    look: [document.querySelector('button.do').hidden, document.querySelector('button.do').disabled, words('button.do'), words('#said')],
    week: facts.week && [facts.week.label, facts.week.lines[0], facts.week.lines[2], facts.week.lines[3]],
    cards: Object.fromEntries([...snap.sessions, ...cloud].map((x) => [x.name, lines(x.id)]).concat(snap.week ? [['the week', lines('week')]] : [])),
    log: facts.log.rows.map((m) => [`${m.from} to ${m.to}`, m.time, (/not read yet/.test(m.tag) ? 'Not read yet. ' : '') + (/not answered yet/.test(m.tag) ? 'A question, not answered yet. ' : '') + m.text]),
  }
}
// what the board has to say of every one in a folded cloud, for the cloud's own word to be true
const MEMBERS = { done: /Done/, stopped: /Stopped/, idle: /Stopped|Idle/, 'state not known': /State not known/, 'not started yet': /Starts|Was due/, paused: /Paused/, working: /Working/, 'asked another session': /Asked/, stuck: /Stuck/, 'asked you': /Needs you/, 'we cannot tell': /Stopped|Idle|State not known/ }
// where the office says person, picture or roof and the board says lamp
const OURS = [['Double-click the lamp to go', 'Double-click the person to go'], ['Double-click the lamp to open', 'Double-click the cloud to open'], ['The lamp shows', 'The picture shows'], ['so this lamp', 'so this picture'], ['above the cloud lamps', 'on the roof']]
async function sameWords(browser, port) {
  await Promise.all(['localhost', 'away.localhost'].map(async (host) => { // the second one is opened from another device
    const [board, office] = await Promise.all([visit(browser, `http://${host}:${port}/`), visit(browser, `http://${host}:${port}/office?demo=still`, { still: true })])
    await board.waitForFunction('nodes.size > 0') // the feed's own snapshot has come, and will not come again
    for (const [i, snap] of everyState().entries()) {
      const [a, b] = [await board.evaluate(boardSays, snap), await office.evaluate(officeSays, snap)], what = (part) => `${part}, snapshot ${i + 1}${host === 'localhost' ? '' : ', away'}`
      if (b.unsaid.length) fail(`words: ${what('no spot carries the label')}: ${b.unsaid[0]}`)
      for (const part of ['count', 'total', 'looks', 'asks', 'look', 'week']) same(what(part), a[part], b[part])
      if (a.done) same(what('done and folded'), a.done, b.done)
      a.labels.forEach((label, j) => same(what('label'), label, b.labels[j]))
      a.log.forEach((row, j) => same(what('log'), row, b.log[j]))
      for (const [name, ids] of b.folds) for (const id of ids) {
        const said = a.labels[snap.sessions.length + snap.cloud.findIndex((c) => c.id === id)].split(', in the cloud, ')[1], word = Object.keys(MEMBERS).find((w) => name.replace(/^\d+ /, '').startsWith(w))
        if (!MEMBERS[word]?.test(said)) fail(`words: ${what('folded cloud')}: it says "${name}", and the board says "${said}" of one of them`)
      }
      for (const name in a.cards) {
        const ours = a.cards[name].map((row) => row.map((v) => OURS.reduce((text, [x, y]) => text.replace(x, y), v))), skip = (row) => name === 'the week' && ['Week gone', 'Pace'].includes(row[0])
        const [x, y] = [ours, b.cards[name]].map((rows) => rows.filter((row) => !skip(row)))
        for (let j = 0; j < Math.max(x.length, y.length); j++) same(what(`card of ${name}`), x[j], y[j])
      }
    }
    await Promise.all([board, office].map((p) => p.context().close()))
  }))
}

// 2. A day in Node: nobody loses a room or a face.
function staysPut() {
  const size = { w: 1440, h: 731 }, measure = (text, px) => text.length * px * 0.5
  let now = NOW, book = newBook(), was = null
  const snap = crowd(now, { clouds: 5 }), byName = (name) => snap.sessions.find((s) => s.name === name)
  const said = (what) => fail('rooms: ' + what)
  const look = (what, { may = [] } = {}) => { // settle, and compare with the last time. `may`: who may get another room
    snap.sessions.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
    const facts = read(snap, { now, away: false })
    book = settle(book, facts, size, now)
    const plan = layout(book, facts, size, measure), rooms = Object.fromEntries(plan.rooms.filter((r) => r.id).map((r) => [r.id, r.key])), faces = Object.fromEntries(facts.people.map((p) => [p.id, plan.faces[p.id]])), name = (id) => snap.sessions.find((s) => s.id === id).name
    const homes = [...plan.rooms, ...plan.chairs].map((r) => r.id).filter(Boolean)
    if (new Set(homes).size !== homes.length || homes.length !== facts.people.length) said(`${what}: ${facts.people.length} people, ${homes.length} places`)
    if (facts.people.length <= 24 && new Set(Object.values(faces)).size !== facts.people.length) said(`${what}: two people with one face`)
    const lost = facts.people.find((p) => !plan.spots[p.id])
    if (lost) said(`${what}: ${lost.name} has no spot`)
    if (plan.h !== size.h) said(`${what}: the laptop page is ${plan.h} px high`)
    for (const id in was?.rooms) if (faces[id] !== undefined) {
      if (rooms[id] !== was.rooms[id] && !may.includes(was.rooms[id])) said(`${what}: ${name(id)} went from ${was.rooms[id]} to ${rooms[id] ?? 'no room'}`)
    }
    for (const id in was?.faces) if (faces[id] !== undefined && faces[id] !== was.faces[id]) said(`${what}: ${name(id)} has another face`)
    for (const [a, b] of [[0, 1], [3, 0], [1, 9]]) for (const line of Object.values(mailRoute(plan, facts.people[a % facts.people.length].id, facts.people[b % facts.people.length].id))) {
      if (line.some((p, i) => i && Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 6.01)) said(`${what}: a gap in a canister's line`)
    }
    return (was = { rooms, faces, shape: plan.shape.split('@')[0], sky: { ...book.sky }, plan })
  }
  const want = (what, got, wanted) => { if (got !== wanted) said(`${what}: ${got}, not ${wanted}`) }
  const open = (n) => { snap.sessions.push({ id: `0000000${n}-0000-4000-8000-00000000abcd`, name: 'new-' + n, status: 'busy', since: now, started: now, ready: false, talked: true, said: 1 }) }
  const close = (name) => { const s = byName(name); snap.sessions.splice(snap.sessions.indexOf(s), 1); return was.rooms[s.id] }

  want('the crowded day', look('the first deal').shape, '2x3')
  want('the busiest on a fresh deal', was.rooms[byName('lead-1').id], 'r:1:1:0')
  look('an hour later', now += 60 * MIN)
  const free = close('build-1')
  look('one closes')
  open(1)
  want('the room of the next to arrive', look('one opens').rooms[byName('new-1').id], free)
  Object.assign(byName('build-6'), { status: 'waiting', waitingFor: 'permission prompt', since: now }); look('one asks')
  Object.assign(byName('build-6'), { status: 'busy', waitingFor: undefined, since: now }); look('and is answered')
  snap.hub = byName('build-7').id; look('another is the busiest')
  for (const s of snap.sessions) Object.assign(s, { talked: false, said: undefined })
  look('midnight')
  book = readBook(bookText(book)); look('the page is loaded again')
  open(2); open(3)
  want('thirteen rooms', look('two more open').shape, '3x3')
  const third = Object.values(was.rooms).filter((key) => key.endsWith(':2'))
  close('build-2')
  want('twelve rooms, at once', look('one of thirteen closes').shape, '3x3')
  now += 4 * MIN; want('twelve rooms for four minutes', look('four minutes on').shape, '3x3')
  open(4); look('back to thirteen'); close('new-4'); now += 2 * MIN
  want('twelve again, for less than five minutes', look('and down again').shape, '3x3')
  now += 3 * MIN; look('three minutes on'); now += 2.1 * MIN
  want('twelve rooms for five minutes', look('five minutes on', { may: third }).shape, '2x3')
  const all = snap.sessions
  snap.sessions = []
  const empty = read(snap, { now, away: false })
  book = settle(book, empty, size, now)
  if (layout(book, empty, size, measure).rooms.some((r) => r.id)) said('nobody is open, and a room is taken')
  snap.sessions = all
  look('the board starts again and says for a moment that nobody is open')
  for (let n = 5; snap.sessions.length < 24; n++) { open(n); look(`${snap.sessions.length} sessions`) }

  // nobody is open, and the rooms are held for a while: each new cloud still has a place of its own
  const night = read({ ...snap, sessions: [], cloud: ['running', 'due', 'unknown'].map((state, i) => ({ id: 'c:trig_night' + i, name: 'cloud-' + i, state, at: now })), ties: [] }, { now, away: false }), kept = settle(book, night, size, now)
  if (!Object.keys(kept.rooms).length || new Set(layout(kept, night, size, measure).clouds.map((c) => c.x + ' ' + c.y)).size !== 3) said('nobody is open, and three new clouds are on one spot')

  // the clouds: a place is kept, the fourth row is left, and the one that asks him goes to the top
  const c = (i, state, more) => ({ id: 'c:trig_' + i, name: 'cloud-' + i, state, at: now, ...more })
  snap.cloud = Array.from({ length: 8 }, (_, i) => c(i, 'running')); snap.ties = []
  const eight = look('eight clouds').sky
  snap.cloud.splice(1, 2)
  const six = look('six clouds').sky
  for (const key in six) if (six[key] > 5) said('six clouds, and one is in the fourth row'); else if (eight[key] < 6 && six[key] !== eight[key]) said('a cloud lost its place')
  Object.assign(snap.cloud.at(-1), { state: 'idle', verdict: 'asked' })
  if (look('a cloud asks him').sky[snap.cloud.at(-1).id] > 1) said('the cloud that asks him is not at the top')
}

// 3. Nothing sits on a name, and no word is small, cut off or out of its place.
const crowdedWords = async ({ snaps, laptop }) => { // runs in the office
  const problems = []
  for (const { what, snap } of snaps) {
    office.apply(snap)
    const { plan, facts } = office, say = (s) => problems.push(`${what}: ${s}`), SLAB = 34, texts = []
    const regions = [
      ...plan.rooms.flatMap((r) => [{ who: r.id, x: r.x, y: r.floor, w: r.w, h: SLAB }, { x: r.x, y: r.y, w: r.w, h: r.h }]), ...plan.line.places.map((p) => ({ who: p.id, x: p.x, y: plan.levels.landing.y, w: p.w, h: SLAB })),
      ...(plan.line.more ? [{ ...plan.line.more, y: plan.levels.landing.y, h: SLAB }] : []), ...plan.chairs.map((c) => ({ who: c.id, x: c.x, y: plan.levels.ground.y, w: c.w, h: SLAB })), ...plan.clouds,
    ]
    for (const e of document.querySelectorAll('#picture text')) {
      const s = e.textContent, r = e.getBoundingClientRect()
      if (!s.trim() || !r.width || getComputedStyle(e).visibility === 'hidden') continue
      const m = e.getCTM(), px = Number(e.getAttribute('font-size')) * Math.abs(m.d), y = m.b * Number(e.getAttribute('x')) + m.d * Number(e.getAttribute('y')) + m.f
      texts.push({ s, px, left: r.left + scrollX, right: r.right + scrollX, top: y - 0.72 * px, foot: y + 0.2 * px, group: e.parentNode })
    }
    for (const e of document.querySelectorAll('#said, button.do')) if (!e.hidden && e.textContent) {
      const range = document.createRange()
      range.selectNodeContents(e)
      for (const r of range.getClientRects()) texts.push({ s: e.textContent, px: parseFloat(getComputedStyle(e).fontSize), left: r.left, right: r.right, top: r.top + scrollY + 2, foot: r.bottom + scrollY - 2, group: e })
    }
    for (const t of texts) {
      const x = (t.left + t.right) / 2, y = (t.top + t.foot) / 2, home = regions.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) ?? { x: 0, w: plan.w }
      if (t.px < 11.95) say(`"${t.s}" is ${t.px.toFixed(1)} px`)
      if (t.left < home.x - 1 || t.right > home.x + home.w + 1) say(`"${t.s}" is wider than its place`)
      home.words = [...(home.words ?? []), t.s]
    }
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j]
      if (a.group !== b.group && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.foot - 0.5 && b.top < a.foot - 0.5) say(`"${a.s}" is on "${b.s}"`)
    }
    const names = new Map(facts.people.map((p) => [p.id, p.name]))
    for (const r of regions) if (r.who && !r.words?.some((s) => s === names.get(r.who) || (s.endsWith('…') && s.length > 5 && names.get(r.who).startsWith(s.slice(0, -1))))) say(`${names.get(r.who)} has no name under it`)
    for (const id of names.keys()) if (!regions.some((r) => r.who === id)) say(`${names.get(id)} is nowhere`)
    // a window figure's plate is the box of its words and a little more
    const heads = [...document.querySelectorAll('#picture svg [data-head]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width)
    for (const t of texts) if (/^\d+%/.test(t.s) && regions.some((r) => !r.who && t.left >= r.x && t.right <= r.x + r.w && t.foot >= r.y && t.foot <= r.y + r.h)) {
      if (heads.some((h) => h.left + scrollX + h.width * 0.2 < t.right + 2 && h.right + scrollX - h.width * 0.2 > t.left - 2 && h.top + scrollY + h.height * 0.2 < t.foot && h.bottom + scrollY - h.height * 0.2 > t.top)) say(`the figure ${t.s} is on a head`)
    }
    if (document.documentElement.scrollWidth > innerWidth) say('the page scrolls sideways')
    if (laptop && document.documentElement.scrollHeight > innerHeight) say('the laptop page scrolls')
  }
  return problems
}
async function nothingOnAName(browser, port) {
  const pages = []
  for (const size of [LAPTOP, PHONE]) for (const font of [null, 'Verdana, DejaVu Sans, sans-serif']) pages.push((async () => {
    const page = await visit(browser, `http://localhost:${port}/office?demo=still&n=1`, { size, font, still: true })
    for (const line of [0, 3, 8]) for (const long of [false, true]) {
      const snaps = []
      for (let n = 1; n <= 20; n++) {
        const snap = crowd(NOW, { n, line, clouds: [0, 5, 18, 40][n % 4] })
        snap.sessions.forEach((s, i) => { s.name = (long ? 'long-name-' : 'b-') + String(i + 1).padStart(long ? 3 : 1, '0') }) // 13 letters, or 3 and 4
        if (n % 2 === 0) for (const s of snap.sessions.slice(-3)) if (s.status !== 'waiting') Object.assign(s, { status: 'idle', talked: false, crew: undefined, asking: undefined, unread: undefined, pct: 8, ready: s !== snap.sessions.at(-1) }) // the break room
        snaps.push({ what: `${size.width} px, ${n} sessions, ${line} in line, ${long ? 'long' : 'short'} names${font ? ', plain letters' : ''}`, snap })
      }
      await page.reload()
      await page.waitForFunction(() => window.office?.plan)
      for (const p of await page.evaluate(crowdedWords, { snaps, laptop: size === LAPTOP })) fail('crowded: ' + p)
    }
    await page.context().close()
  })())
  pages.push((async () => { // the card of a big party goes on downward, and not into a third column that nobody can see
    const page = await visit(browser, `http://localhost:${port}/office?demo=still&clouds=55`)
    await page.locator('.spot[aria-label*=" done in the cloud"]').click()
    const [wide, long] = await page.evaluate(() => { const box = document.querySelector('#card .in'); return [box.scrollWidth - box.clientWidth, document.getElementById('card').hasAttribute('data-long')] })
    if (wide > 0 || !long) fail(`crowded: the card of the party ${wide > 0 ? `goes on for ${wide} px at its side` : 'does not say that it is long'}`)
    await page.context().close()
  })())
  await Promise.all(pages)
}

// 4. Every state has a drawing, and no two have the same one.
const drawings = async () => { // runs in the page of the sheet
  const [sheet, pen, people, rooms, stand, clouds, building] = await Promise.all(['sheet', 'pen', 'people', 'rooms', 'stand', 'clouds', 'building'].map((name) => import(`/office/${name}.mjs`)))
  const problems = [], L = people.face(3)
  // all their moves share one <style>: two files with one name for a move would play each other's
  const from = new Map()
  for (const [file, { css }] of Object.entries({ pen, people, rooms, stand, clouds, building })) for (const [, move] of css.matchAll(/@keyframes ([\w-]+)/g)) from.set(move, [...(from.get(move) ?? []), file])
  for (const [move, files] of from) if (files.length > 1) problems.push(`the move "${move}" is written twice: ${files.join(' and ')}`)
  const each = (part, list) => { // [label, draw]
    const seen = new Map()
    for (const [label, draw] of list) {
      let svg = ''
      try { svg = draw() } catch (e) { problems.push(`${part}, ${label}: ${e.message}`); continue }
      if (!svg || /NaN|undefined|\[object/.test(svg)) problems.push(`${part}, ${label}: ${svg ? 'NaN or undefined in the drawing' : 'nothing is drawn'}`)
      if (seen.has(svg)) problems.push(`${part}: "${label}" and "${seen.get(svg)}" are the same drawing`)
      seen.set(svg, label)
    }
  }
  const room = (person, how, w, h) => () => { const scale = Math.min(w / 200, h / 101, 1.45); return rooms.drawRoom(rooms.picture(person, { key: 'r:0:0:0' }, how), L, w, h, scale).svg }
  // a pose that is gone falls back to the newspaper of an unknown state: does this one hold all of that drawing?
  const pieces = (svg) => new Set(svg.match(/ d="[^"]+"/g)), state = (word) => room(sheet.SEATED.find(([label]) => label.startsWith(word))[1], {}, 219, 93)()
  const chair = pieces(state('waiting')), paper = [...pieces(state('unknown'))].filter((x) => !chair.has(x))
  for (const [label, person] of sheet.SEATED) if (!label.startsWith('unknown')) {
    const has = pieces(room(person, {}, 219, 93)())
    if (paper.every((x) => has.has(x))) problems.push(`seated: "${label}" has no drawing of its own`)
  }
  for (const [w, h] of [[219, 146], [219, 93], [146, 93], [146, 61], [165, 84], [438, 146]]) {
    each(`seated at ${w} x ${h}`, sheet.SEATED.filter(([, , how]) => !how?.out).map(([label, person, how]) => [label, room(person, how ?? {}, w, h)])) // "on the way" is the empty chair of "waiting"
    for (const [label, person, how] of sheet.ON_TOP) each(`at the desk at ${w} x ${h}`, [[label, room(person, how ?? {}, w, h)]])
  }
  const p = (more) => ({ look: 'waiting', ask: 'other', mins: 4, ...more }), pose = (kind, person) => () => stand.standing(stand.poseFor(person, kind), L)
  each('in line', [['a question', pose('line', p({ ask: 'question' }))], ['a permission', pose('line', p({ ask: 'permission' }))], ['other words', pose('line', p())]])
  each('in the break room', [['ready', pose('rest', p({ look: 'ready' }))], ['idle 12 min', pose('rest', p({ look: 'idle', mins: 12 }))], ['idle 40 min', pose('rest', p({ look: 'idle', mins: 40 }))]])
  for (const step of [0, 1, 'still']) each('walking', ['new', 'leaving', 'form', 'ask', 'told', 'hat', ''].map((prop) => [prop || 'nothing in hand', () => stand.walking(L, step, prop)]))
  each('the lift', [['empty', () => building.drawLift(44, 88)], ['with a rider', () => building.drawLift(44, 88, true) + stand.standing('ride', L)]])
  const cloud = (kind, count, h) => () => clouds.drawCloud({ kind, count, clockAt: count === 1 && ['due', 'late'].includes(kind) ? [17, 45] : null }, L, 222, h, false).svg
  for (const h of [196, 147]) for (const count of [1, 3, 6]) each(`${count} on a cloud`, sheet.CLOUDS.map((kind) => [kind, cloud(kind, count, h)]))
  each('the man on the roof', [['at rest', { any: true }], ['looking', { any: true, busy: true }], ['nothing to ask', {}], ['no answer', { any: true, failed: 'cloud' }], ['the guard failed', { any: true, failed: 'guard' }]].map(([label, look]) => [label, () => building.drawRoofMan({ any: false, busy: false, failed: null, show: Boolean(look.any), ...look })]))
  each('the machine', ['still', 'mad'].map((mood) => [mood, () => building.drawMachine(mood, 45, 160, 136)]))
  const week = (used, gone, mood) => ({ used, gone, mood, lines: [used + '% used', gone + '% of the week gone', '', 'Resets Mon, Dec 28'] })
  each('the urn', [['no reading', null], ['calm', week(38, 60, 'calm')], ['nervous', week(38, 60, 'nervous')], ['panic', week(38, 60, 'panic')]].map(([label, w]) => [label, () => building.drawUrn(w, 289, 108)]))
  return problems
}
async function everyStateDraws(browser, port) {
  const sheet = await visit(browser, `http://localhost:${port}/office?demo=sheet`)
  await sheet.waitForSelector('figure')
  for (const p of new Set(await sheet.evaluate(drawings))) fail('drawings: ' + p)
  const page = await visit(browser, `http://localhost:${port}/office?demo=still`), snap = crowd(NOW, { clouds: 5 })
  Object.assign(snap.sessions[0], { status: 'resting' })
  Object.assign(snap.cloud[0], { state: 'sleeping' })
  const words = await page.evaluate((s) => { office.apply(s); return [...document.querySelectorAll('#picture text')].map((e) => e.textContent) }, snap)
  for (const word of ['resting', 'state not known']) if (!words.some((s) => s.includes(word))) fail(`drawings: a new state does not print "${word}"`)
  await Promise.all([sheet, page].map((p) => p.context().close()))
}

// 5. One message is one canister, the same facts change nothing, and nobody is drawn twice or lost.
const once = async (snap) => { // runs in the office
  const problems = [], wait = (ms) => new Promise((done) => setTimeout(done, ms)), flying = () => Object.values(office.coming()).reduce((a, b) => a + b, 0), picture = document.getElementById('picture'), heads = () => [...picture.querySelectorAll('[data-head]')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length
  if (flying()) problems.push(`a fresh load with ${snap.feed.length} messages sent ${flying()} canisters`)

  office.apply(snap)
  let changed = 0
  const watch = new MutationObserver((list) => { changed += list.length })
  watch.observe(picture, { childList: true, subtree: true })
  for (let i = 0; i < 10; i++) { office.apply(structuredClone(snap)); await wait(60) }
  watch.disconnect()
  if (changed) problems.push(`the same snapshot ten times changed the picture ${changed} times`)

  const find = (name) => snap.sessions.find((s) => s.name === name), a = find('lead-1'), b = find('build-1'), m = { id: 'm-once', at: Date.now(), from: a.name, to: b.name, summary: 'Take the next one', read: true }
  snap.feed = [m, ...snap.feed].slice(0, 12)
  office.apply(structuredClone(snap)); office.sent({ id: m.id, from: a.id, to: b.id })
  let most = 0, trips = 0, last = 0
  const until = async (ms, act) => { for (const end = performance.now() + ms; performance.now() < end; await wait(30)) { const n = flying(); most = Math.max(most, n); if (n > last) trips += n - last; last = n; act?.() } }
  let sent = 0
  await until(3600, () => { if (sent++ < 10) office.apply(structuredClone(snap)) })
  office.sent({ id: m.id, from: a.id, to: b.id })
  await until(400)
  if (most !== 1 || trips !== 1) problems.push(`one message and ten repeated snapshots: ${trips} canisters, ${most} at once`)
  if (flying()) problems.push('a canister never landed')

  const before = heads(), asker = find('build-6'), busy = { ...asker }
  let twice = 0, walked = false
  const watchWalk = async (ms) => { for (const end = performance.now() + ms; performance.now() < end; await wait(30)) { twice = Math.max(twice, heads()); if (office.walking().length) walked = true; else if (walked && performance.now() > end - ms + 600) break } }
  Object.assign(asker, { status: 'waiting', waitingFor: 'it asked a question', asked: true, since: Date.now() })
  office.apply(structuredClone(snap))
  await watchWalk(9000)
  if (!walked) problems.push('somebody asked, and nobody walked')
  if (office.plan.spots[asker.id].kind !== 'line') problems.push('somebody asked, and is not in line')
  if (heads() !== before) problems.push(`one stands in line: ${heads()} heads, and there were ${before}`)
  snap.sessions[snap.sessions.indexOf(asker)] = busy
  office.apply(structuredClone(snap))
  await wait(700); office.apply(structuredClone(snap))
  await watchWalk(9000)
  await wait(300)
  if (office.walking().length) problems.push(`answered, and still walking: ${office.walking().length}`)
  if (office.plan.spots[busy.id].kind !== 'room') problems.push('answered, and not back in the room')
  if (heads() !== before) problems.push(`everybody is seated again: ${heads()} heads, and there were ${before}`)
  if (twice > before) problems.push(`on the way: ${twice} heads for ${before}: somebody is drawn twice`)
  return problems
}
async function onlyOnce(browser, port) {
  const page = await visit(browser, `http://localhost:${port}/office?demo=still`)
  for (const p of await page.evaluate(once, crowd(NOW))) fail('once: ' + p)
  await page.context().close()
}

// 6. The real server, with a made-up home folder that holds no cloud task: its timer has nothing to ask.
async function realServer(browser) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'office-check-')), port = await new Promise((done) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)) }) })
  fs.mkdirSync(path.join(home, 'projects'))
  fs.mkdirSync(path.join(home, 'sessions'))
  fs.writeFileSync(path.join(home, 'sessions', '1.json'), JSON.stringify({ pid: process.pid, sessionId: 'aaaaaaaa-0000-4000-8000-000000000001', cwd: 'C:\\sim', name: 'sim-a', status: 'busy', startedAt: Date.now() - 6e5, statusUpdatedAt: Date.now() - 6e4, updatedAt: Date.now() }))
  const board = spawn(process.execPath, [path.join(here, 'board.mjs'), '--home', home, '--port', String(port), '--claude', 'no-such-program'], { stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    await new Promise((done, stop) => { board.stdout.once('data', done); board.once('exit', () => stop(new Error('board.mjs did not start'))); setTimeout(() => stop(new Error('board.mjs did not start in 15 seconds')), 15000).unref() })
    const at = `http://localhost:${port}`, page = await visit(browser, at + '/office', { live: true })
    await page.waitForFunction(() => [...document.querySelectorAll('#picture text')].some((e) => e.textContent === 'sim-a'), null, { timeout: 8000 }).catch(() => fail('server: /office does not show the session of the made-up folder'))
    const front = await fetch(at + '/')
    if (!Buffer.from(await front.arrayBuffer()).equals(fs.readFileSync(path.join(here, 'index.html')))) fail('server: / is not index.html byte for byte')
    for (const [url, { type }] of OFFICE_FILES) {
      const answer = await fetch(at + url)
      if (answer.status !== 200 || answer.headers.get('content-type') !== type || answer.headers.get('content-security-policy') !== OFFICE_POLICY) fail(`server: ${url} answers ${answer.status}, ${answer.headers.get('content-type')}`)
    }
    await page.context().close()
  } finally {
    board.kill()
    await new Promise((done) => { if (board.exitCode !== null || board.signalCode) done(); else board.once('exit', done) })
    fs.rmSync(home, { recursive: true, force: true })
  }
}

async function pictures(browser, port, folder) {
  fs.mkdirSync(folder, { recursive: true })
  await Promise.all(['demo=still', 'demo=still&n=1&clouds=0', 'demo=still&n=6&clouds=5', 'demo=still&n=20&clouds=40&line=8'].map(async (query, i) => {
    for (const [name, size] of [['laptop', LAPTOP], ['phone', PHONE]]) {
      const page = await visit(browser, `http://localhost:${port}/office?${query}`, { size })
      await page.screenshot({ path: path.join(folder, `${['crowded', 'one', 'six', 'full'][i]}-${name}.png`), fullPage: true })
      await page.context().close()
    }
  }))
}

async function checkAll(shots) {
  const from = Date.now(), port = await new Promise((done) => serve(0, done)), browser = await playwright().chromium.launch()
  const run = async (name, work) => { try { await work() } catch (e) { fail(`${name} stopped: ${e.message.split('\n')[0]}`) } }
  await run('rooms', staysPut)
  await Promise.all([
    run('words', () => sameWords(browser, port)), run('crowded', () => nothingOnAName(browser, port)), run('drawings', () => everyStateDraws(browser, port)),
    run('once', () => onlyOnce(browser, port)), run('server', () => realServer(browser)),
  ])
  if (shots) await pictures(browser, port, path.resolve(shots))
  await browser.close()
  const shown = {} // one thing that breaks can fail in a hundred cases: twelve lines for each check are enough
  for (const [what, n] of failures) {
    const check = what.split(':')[0]
    if ((shown[check] = (shown[check] ?? 0) + 1) <= 12) console.log('FAILED  ' + what + (n > 1 ? ` (${n} times)` : ''))
  }
  for (const check in shown) if (shown[check] > 12) console.log(`FAILED  ${check}: and ${shown[check] - 12} more`)
  console.log(failures.size ? `${failures.size} failures` : `all passed (6 checks, ${Math.round((Date.now() - from) / 1000)} s)`)
  process.exit(failures.size ? 1 : 0)
}

const flag = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1] ?? '' }
if (flag('--cost') !== null) await cost(Number(flag('--cost')) || 60)
else if (flag('--serve') === null) await checkAll(flag('--shots'))
else {
  const port = Number(flag('--serve'))
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === 9009 || port === 9010) {
    console.error('--serve takes a spare port, and never 9009 or 9010')
    process.exit(1)
  }
  serve(port, () => console.log(`http://localhost:${port}/office   process ${process.pid}`))
}
