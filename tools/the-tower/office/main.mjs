// The Office: the same facts as the board of lamps, as a cartoon. This file starts the page, listens to the feed and
// keeps the order of work on each snapshot; every other file does one job (tools/the-tower/README.md, "The office").
import { card, read } from './facts.mjs'
import { bookText, layout, newBook, readBook, settle } from './plan.mjs'
import { measure } from './pen.mjs'
import * as stage from './stage.mjs'
import * as motion from './motion.mjs'
import * as doors from './doors.mjs'
import * as sound from './sound.mjs'

const query = new URLSearchParams(location.search), DEMO = query.has('demo')
// Opened from another device, through the door (../door.mjs): this page can look, and nothing else.
const AWAY = !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const NOBODY = { sessions: [], hub: null, pairs: [], total: 0, feed: [], cloud: [], ties: [] }

let snap = null, facts = null, plan = null
let book = newBook()
try { if (!DEMO) book = readBook(localStorage.getItem('office-book')) } catch { /* private mode: a fresh deal each time */ }
let cut = true // the next snapshot is shown without motion
let asking = null // who needed him in the last snapshot; null when there is nothing to compare with
let dark = false // the feed is lost
let heard = 0 // when the last event came

// ---- the order of work ----
function work() {
  const now = Date.now()
  facts = read(snap ?? NOBODY, { now, away: AWAY })
  document.title = facts.title
  const ask = new Set([...facts.people.filter((p) => p.look === 'waiting').map((p) => p.id), ...facts.sky.filter((c) => c.kind === 'asksYou').flatMap((c) => c.ids)])
  if (asking) [...ask].filter((id) => !asking.has(id)).forEach((id, i) => setTimeout(() => sound.play('throat'), i * 950)) // one after another, as people do
  asking = ask
  if (document.hidden) return void (cut = true)

  const size = { w: document.documentElement.clientWidth, h: window.innerHeight }
  const next = settle(book, facts, size, now, DEMO ? 5000 : undefined), text = bookText(next)
  if (!DEMO && snap && text !== bookText(book)) try { localStorage.setItem('office-book', text) } catch { /* as above */ }
  book = next
  plan = layout(book, facts, size, measure)
  motion.take(plan, facts, cut || calm.matches ? 'cut' : 'live')
  cut = false
  paint()
}
function paint() {
  stage.paint(facts, plan, { walking: motion.walking(), coming: motion.coming() })
  doors.paint(facts, plan, (ids) => card(facts, ids, { now: Date.now(), away: AWAY }), (id) => snap?.cloud?.find((c) => c.id === id)?.link)
}
const redo = () => { // a new window, or back from a hidden tab
  if (!snap && !dark) return
  cut = true
  work()
  if (dark && !document.hidden) stage.lightsOut(true, lastHeard())
}

function apply(next) {
  const closed = dark || !snap // the html layer is away in the dark, and until the first snapshot
  snap = next
  if (dark) {
    dark = false
    cut = true
    asking = null
    work()
    stage.lightsOut(false)
  } else work()
  if (closed) doors.off(false)
}
function sent(msg) {
  if (!plan || dark || document.hidden) return
  motion.post(msg)
}
// "Wed at 5:36 PM": with the day, since the sign is drawn once and the page can stay dark past midnight
function lastHeard() {
  const t = new Date(heard)
  return heard ? t.toLocaleDateString([], { weekday: 'short' }) + ' at ' + t.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
}
function lost(yes) {
  if (yes === dark) return
  if (!yes) return snap ? apply(snap) : undefined
  dark = true
  redo()
  doors.off(true)
}

// ---- the feed ----
// The browser tries again by itself after most losses. It gives up for good when the server answers with an error
// (readyState 2), and it does not notice a link that died without a word: the server says "here" every 20 seconds, so
// 50 without any event is a dead link. Then this page closes the stream and opens a new one.
let stream = null, wait = 0, hereSeen = false
function listen() {
  stream?.close()
  stream = new EventSource('/events')
  const on = (name, act) => stream.addEventListener(name, (e) => {
    heard = Date.now()
    clearTimeout(wait)
    wait = 0
    act(e.data)
  })
  on('snapshot', (data) => apply(JSON.parse(data)))
  on('sent', (data) => sent(JSON.parse(data)))
  on('here', () => { hereSeen = true })
  stream.onerror = () => { wait ||= setTimeout(() => lost(true), 3000) }
}
function watch() {
  const silent = hereSeen && Date.now() - heard > 50000
  if (silent) lost(true)
  if (silent || stream.readyState === 2) listen()
}

// ---- start ----
if (query.get('demo') === 'sheet') import('./sheet.mjs').then((sheet) => {
  for (const g of sheet.mount(document.body, query)) motion.adopt(g)
  motion.resume()
})
else {
  const layers = stage.mount(document.getElementById('picture'))
  doors.mount(document.getElementById('touch'), { demo: DEMO, sound, ring: stage.ring })
  doors.off(true)
  motion.start({ calm, layers, on: { flinch: stage.flinch, note: stage.note, machine: stage.machine, lift: stage.lift, lightRow: doors.lightRow, play: sound.play, repaint: paint } })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return motion.pause()
    motion.resume()
    redo()
  })
  window.addEventListener('resize', redo)
  document.fonts?.ready.then(redo) // measured again once the fonts are there
  setInterval(() => { if (snap && !dark) work() }, 15000) // minutes move on, also when the feed is quiet
  if (DEMO) {
    window.office = { apply: (s) => { heard = Date.now(); apply(s) }, sent, lost, get facts() { return facts }, get plan() { return plan }, walking: () => [...motion.walking()], coming: () => Object.fromEntries(motion.coming()) }
    import('./demo.mjs').then((demo) => demo.start(window.office, query))
  } else {
    listen()
    setInterval(watch, 5000)
  }
}
