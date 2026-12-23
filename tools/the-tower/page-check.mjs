// Checks where the page puts the lamps: no lamp or label on another session's, none off the board, and the same
// answer when the same facts arrive again. check.mjs reads the server's feed and never opens the page; this opens
// index.html in a headless browser (Playwright, borrowed from projects/the-back-nine) and hands it made-up crews.
//
//   node tools/the-tower/page-check.mjs            exit 0 and "all passed", or a line for each failure and exit 1
//   node tools/the-tower/page-check.mjs --shots <folder>   also saves a picture of each case
//
// It serves the page itself on a free port and uses ?demo, so the live board is not touched and no real session shows.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(path.join(here, '../../projects/the-back-nine/package.json'))('@playwright/test')
const shotsAt = process.argv.indexOf('--shots')
const SHOTS = shotsAt > -1 ? path.resolve(process.argv[shotsAt + 1]) : null
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })

// A made-up crew of n sessions round one coordinator. "long": every label at its longest (all three plates on some
// lamps and on the coordinator). "plain": an ordinary busy day, a plate on one lamp in seven.
const crew = ([n, kind]) => {
  const now = Date.now(), min = 60000
  const names = ['b9-sitdown-12', 'b9-154', 'b9-155', 'b9-157', 'b9-158', 'b9-159', 'b9-161', 'b9-163', 'b9-165', 'b9-sitdown-7', 'b9-sitdown-10', 'tower-2', 'tower-3', 'tower-4']
  const sessions = []
  for (let i = 0; i <= n; i++) {
    const s = { id: 'x' + i, name: i === 0 ? 'b9-sitdown-11' : names[(i - 1) % names.length] + (i > names.length ? '-' + i : ''), status: i % 3 ? 'busy' : 'idle', since: now - 5 * min, started: now - 60 * min, folder: 'p', said: 3, talked: true, pct: 30 + i }
    if (kind === 'plain') {
      if (i % 7 === 3) s.pct = 64 // "Time to wrap"
      if (i % 9 === 4) s.status = 'waiting' // "Needs you"
    } else {
      if (i % 5 === 1) s.status = 'waiting'
      if (i % 4 === 2) s.pct = 64
      if (i % 6 === 3) s.asking = [{ at: now - 9 * min, of: 'b9-sitdown-11' }] // "Waiting on ..."
      if (i === 7 || i === 0) { s.status = 'waiting'; s.pct = 71; s.asking = [{ at: now - 9 * min, of: 'b9-sitdown-12' }] }
    }
    if (i % 2 === 0) s.crew = { helpers: [{ name: 'reader', since: now }], flows: [] }
    sessions.push(s)
  }
  apply({ sessions, hub: 'x0', pairs: sessions.slice(1).map((s) => ({ a: 'x0', b: s.id, n: 3, last: now })), total: 9, feed: [], cloud: [], ties: [] })
}

// What the page drew: pairs of boxes from different sessions that sit on each other, and boxes off the board.
const look = () => {
  const box = (e) => e.getBoundingClientRect()
  const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
  const parts = []
  for (const n of document.querySelectorAll('#nodes .node:not([data-leaving])')) {
    const who = n.querySelector('.name').textContent
    parts.push({ who, what: 'lamp', r: box(n.querySelector('.lamp')) }, { who, what: 'label', r: box(n.querySelector('.tag')) })
  }
  const on = []
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    if (parts[i].who !== parts[j].who && hit(parts[i].r, parts[j].r)) on.push(parts[i].who + ' ' + parts[i].what + ' on ' + parts[j].who + ' ' + parts[j].what)
  }
  const b = box(document.getElementById('board'))
  const off = parts.filter((p) => p.r.width && (p.r.left < -0.5 || p.r.right > innerWidth + 0.5 || p.r.top < b.top - 0.5 || p.r.bottom > b.bottom + 0.5)).map((p) => p.who + ' ' + p.what)
  // the same facts again must not move anything
  const before = document.body.style.getPropertyValue('--need') + JSON.stringify(stand.way)
  apply(snap); apply(snap)
  const steady = before === document.body.style.getPropertyValue('--need') + JSON.stringify(stand.way)
  return { on, off, steady, board: Math.round(b.height), scroll: document.documentElement.scrollHeight - innerHeight }
}

// A laptop oval runs out of rim: past these sizes, with every label at its longest, height cannot clear it (measured
// 2026-12-23: 28 sessions at 1440 wide, 21 at 1024), and the lamps stand as they did before this check existed.
const CASES = [
  { w: 320, h: 640, kind: 'long', sizes: [4, 14] },
  { w: 360, h: 740, kind: 'long', sizes: [3, 4, 14, 27] },
  { w: 390, h: 844, kind: 'long', sizes: [0, 1, 2, 3, 4, 5, 8, 13, 14, 20, 27] },
  { w: 412, h: 915, kind: 'long', sizes: [4, 14, 27] },
  { w: 700, h: 900, kind: 'long', sizes: [4, 14, 27] },
  { w: 1440, h: 731, kind: 'long', sizes: [0, 1, 2, 3, 4, 5, 8, 12, 13, 14] },
  { w: 1440, h: 731, kind: 'plain', sizes: [12, 14, 16, 18, 20] },
  { w: 1920, h: 1080, kind: 'long', sizes: [8, 13, 20] },
]

const server = http.createServer((req, res) => {
  if (req.url.split('?')[0] !== '/') { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(fs.readFileSync(path.join(here, 'index.html')))
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const url = `http://127.0.0.1:${server.address().port}/?demo`
const browser = await chromium.launch()
const failures = []
let checks = 0
try {
  for (const c of CASES) {
    const phone = c.w < 700
    const page = await (await browser.newContext({ viewport: { width: c.w, height: c.h }, hasTouch: phone, isMobile: phone })).newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto(url, { waitUntil: 'load' })
    await page.waitForTimeout(1200)
    await page.evaluate(() => { for (let i = 1; i < 100000; i++) { clearInterval(i); clearTimeout(i) } }) // the demo's own clock would put its crew back
    for (const n of c.sizes) {
      await page.evaluate(crew, [n, c.kind])
      await page.waitForTimeout(800) // the lamps glide to their spots
      const got = await page.evaluate(look)
      const what = `${c.w} x ${c.h}, ${n + 1} sessions, ${c.kind} labels`
      checks++
      if (got.on.length) failures.push(`${what}: ${got.on.length} on another session's, first: ${got.on[0]}`)
      if (got.off.length) failures.push(`${what}: ${got.off.length} off the board, first: ${got.off[0]}`)
      if (!got.steady) failures.push(`${what}: the same facts again moved the lamps`)
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${c.w}-${c.kind}-${n + 1}.png`), fullPage: true })
    }
    if (errors.length) failures.push(`${c.w} x ${c.h}: page errors: ${errors.join(' | ')}`)
    await page.context().close()
  }
} finally {
  await browser.close()
  server.close()
}
for (const f of failures) console.log('FAILED  ' + f)
console.log(failures.length ? `${failures.length} failed of ${checks} cases` : `all passed (${checks} cases)`)
process.exit(failures.length ? 1 : 0)
