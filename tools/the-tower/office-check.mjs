// The office page's check, a small server for building it, and a measure of what it costs to leave open.
//
//   node tools/the-tower/office-check.mjs --serve 9021
//   node tools/the-tower/office-check.mjs --cost [seconds]
//
// --serve serves the board page at /, the office at /office with its real header, and a feed at /events that is always the
// made-up crowded day of office/demo.mjs. So http://localhost:9021/office is the page as it runs live, and
// http://localhost:9021/office?demo is its demo. No real session is read, and /go and /look are not there.
//
// --cost opens the crowded day in Chrome with the laptop's own graphics, at 1440 x 731 and double pixels, and prints the
// processor time of the page and of the graphics process as a share of one core: once with no message, once with one
// every 30 seconds. It is not a check, since the figure depends on what else the laptop does. Under 15% is the target.
//
// STAND-IN (U10): the six checks are not written yet.
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { crowd } from './office/demo.mjs'
import { OFFICE_FILES, OFFICE_POLICY } from './office-files.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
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
  const { chromium } = createRequire(path.join(here, '../../projects/the-back-nine/package.json'))('@playwright/test')
  const port = await new Promise((done) => serve(0, done))
  for (const [what, query] of [['no message', '?demo=still'], ['a message every 30 seconds', '?demo=still&mail=30']]) {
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

const flag = (name) => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1] ?? '' }
if (flag('--cost') !== null) await cost(Number(flag('--cost')) || 60)
else if (flag('--serve') === null) {
  console.log('The checks are not written yet. To look at the page: node tools/the-tower/office-check.mjs --serve 9021')
  process.exit(1)
} else {
  const port = Number(flag('--serve'))
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === 9009 || port === 9010) {
    console.error('--serve takes a spare port, and never 9009 or 9010')
    process.exit(1)
  }
  serve(port, () => console.log(`http://localhost:${port}/office   process ${process.pid}`))
}
