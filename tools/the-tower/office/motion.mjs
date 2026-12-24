// The clock, and everything that travels.
//
// The clock is the reason the page is cheap. The drawings are plain CSS animations; adopt() pauses every one of them,
// and one timer sets their time STEPS times a second, from the page's own clock. So a part that is drawn again lands
// on the frame it was on, and an animation is touched only when its next held pose is due. Never move a held pose by
// writing `transform`: that paints the big drawing again.
//
// What travels is an animate() call for each leg of a trip, which the browser runs by itself on the thing's own layer.
//
//   take(plan, facts, 'live' | 'cut')   who changed place walks there; a cut puts everybody where they belong
//   post(msg)                           one message, one canister, once
//   walking()  coming()                 who is on the way, and how many canisters are, by receiver
//
// A person is drawn by the stage in a place or by this file on the way, never by both and never by neither: whatever
// ends a walk calls forget(), and then the stage draws. A plain cut is always a right answer.
import { CHALK, DUSK, canister, line, slip } from './pen.mjs'
import { face } from './people.mjs'
import { STEP, standing, walking as gait } from './stand.mjs'
import { mailRoute, walkRoute } from './plan.mjs'

const STEPS = 8 // a second
const NS = 'http://www.w3.org/2000/svg'
const groups = new Map() // group -> its paused animations, each { a, duration, delay, cuts, at }

let calm = { matches: false }, on = {}, layers = {}, timer = 0

// ---- the clock ----
// one millisecond past the beat, so that a pose due on the beat is never missed by a rounding error
const pageTime = () => Math.floor((performance.now() / 1000) * STEPS) * (1000 / STEPS) + 1

// When the pose changes: the keyframes' own offsets. steps(n) between two keyframes changes n times.
function cutsOf(a) {
  const { duration, delay } = a.effect.getTiming(), frames = a.effect.getKeyframes(), cuts = [0]
  frames.forEach((k, i) => {
    const n = Number(/steps\((\d+)/.exec(k.easing)?.[1] ?? 1), next = frames[i + 1]?.computedOffset
    for (let j = 0; j < n; j++) cuts.push(k.computedOffset + (next === undefined ? 0 : ((next - k.computedOffset) * j) / n))
  })
  return { a, duration, delay, cuts: [...new Set(cuts)].sort((x, y) => x - y), at: -1 }
}
function step(list, now) {
  for (const x of list) {
    const share = ((((now - x.delay) % x.duration) + x.duration) % x.duration) / x.duration
    let i = x.cuts.length - 1
    while (i > 0 && x.cuts[i] > share) i--
    if (i === x.at) continue
    x.at = i
    x.a.currentTime = now
  }
}
// Reduced motion switched on or off: the browser throws the old animations away and makes new ones. Setting the time of
// one that was thrown away would bring it back, so the lists are made again before anything is stepped.
let quiet = false
function refit() {
  if (quiet === calm.matches) return
  quiet = calm.matches
  if (quiet && plan) {
    settle()
    land()
    on.repaint()
  }
  for (const g of [...groups.keys()]) adopt(g)
}
// A drawing that is scrolled out of the window is not stepped. It is measured once, and again when the page has scrolled.
let scrolled = ''
const tick = () => {
  refit()
  const now = pageTime(), here = scrollY + ' ' + innerHeight, moved = here !== scrolled
  scrolled = here
  for (const [g, list] of groups) {
    if (!list.length) continue
    if (moved || list.seen === undefined) {
      const b = g.getBoundingClientRect()
      list.seen = b.bottom > -100 && b.top < innerHeight + 100
    }
    if (list.seen) step(list, now)
  }
}
// Call it at once after every redraw of a group. It also sets the drawing's own timing, which travels in data-s.
export function adopt(group) {
  for (const e of group.querySelectorAll('[data-s]')) e.style.cssText = e.dataset.s
  const list = group.getAnimations({ subtree: true }).filter((a) => a.animationName).map(cutsOf)
  for (const x of list) x.a.pause()
  groups.set(group, list)
  step(list, pageTime())
}
export function drop(group) {
  groups.delete(group)
}
// A hidden tab: nobody sees a walk, and the next snapshot is a cut. So nothing is left half way.
export function pause() {
  clearInterval(timer)
  timer = 0
  if (!plan) return
  settle()
  land()
}
export function resume() {
  if (timer) return
  for (const list of groups.values()) for (const x of list) x.at = -1
  tick()
  timer = setInterval(tick, 1000 / STEPS)
}

export function start(o) {
  ;({ calm, layers, on } = o)
  quiet = calm.matches
  calm.addEventListener('change', refit)
  if (!document.hidden) resume()
}

// ---- walkers ----
const SPEED = 260 // pixels a second
const SLOWEST = 112 // ms a drawing of the walk may be held: big people take the same time for a step, and get further
const DOOR = 125 // ms for the doors to shut, and again to open
const TRIP = 5000 // no trip takes longer, waiting for the lift apart
const LOST = 30000 // nobody walks this long: a walk that does is ended by the next snapshot

let plan = null, facts = null // as last taken
const walkers = new Map() // id -> { id, face, prop, g, cels, level, x, dir, n, goal, phase, pre, runs, poses }
export const walking = () => new Set(walkers.keys())

// The two sizes that the stage needs as well: the lift's car, and where somebody stands on a place in the break room.
export const carOf = (p) => ({ w: p.phone ? 40 : 44, h: Math.min(110, p.rooms[0].h - 6) })
export const restX = (x) => x - 12
const feet = (spot) => (spot.kind === 'rest' ? restX(spot.x) : spot.x)
const scaleAt = (level) => plan.levels[level].scale
const floors = () => Object.keys(plan.levels) // landing, f0, f1, ..., ground: from the top down
const OUT = () => ({ kind: 'out', level: 'ground', x: plan.cx, key: 'out' })
const byLift = (w) => w.phase === 'unseen' || w.goal.kind === 'out' || w.goal.level !== w.level // unseen: a newcomer, still in the lift

const STAND = { ms: 0, kx: 1, ky: 1, dy: 0, r: 0, still: true }
const RISE = [{ ms: 90, kx: 1.12, ky: 0.8 }, { ms: 110, kx: 0.9, ky: 1.12, dy: -7 }, { ms: 80, kx: 1.06, ky: 0.93 }, { ms: 220 }] // out of the chair, and there he stands with it
const PACK = [{ ms: 110, kx: 1.08, ky: 0.88 }, { ms: 130, kx: 0.96, ky: 1.05 }, { ms: 110, kx: 1.07, ky: 0.9 }, { ms: 150 }] // two things dropped in the box
const GLAD = [{ ms: 90, kx: 1.12, ky: 0.82 }, { ms: 170, kx: 0.94, ky: 1.04, dy: -9 }, { ms: 90, kx: 1.09, ky: 0.88 }] // an answer

const svg = (tag, parent) => parent.appendChild(document.createElementNS(NS, tag))

// Five drawings, all there, one of them seen: the four of the walk, and both feet on the ground.
const cel = (p) => (p.still ? 4 : p.n % 4)
function draw(w) {
  const L = face(w.face)
  w.left = w.dir < 0
  w.g.innerHTML = [0, 1, 2, 3, 'still'].map((step, i) => `<g opacity="${+(i === 4)}">${gait(L, step, w.prop, w.left)}</g>`).join('')
  w.cels = [...w.g.children]
  adopt(w.g)
  groups.get(w.g).seen = true // it goes where it likes
}
// Taken out of the page and put back, the drawing's own moves start again: the clock has to take them once more.
function into(w, layer) {
  layer.append(w.g)
  adopt(w.g)
  groups.get(w.g).seen = true
}
function add(id, spot, faceN, prop, pre) {
  const w = { id, face: faceN, prop, g: svg('g', layers.walkers), level: spot.level, x: feet(spot), dir: 1, n: 0, goal: spot, phase: 'new', pre, runs: [], poses: [], born: performance.now(), fast: 1 }
  walkers.set(id, w)
  draw(w)
  return w
}
// Held poses one after another, { ms, x, kx, ky, dy, r, n, still, dir }: one animate() for the travel and one for each drawing.
function play(w, poses, then, again = false) {
  halt(w)
  const k = scaleAt(w.level), y = plan.levels[w.level].y, timing = { duration: poses.reduce((s, p) => s + p.ms, 0), iterations: again ? Infinity : 1 }
  let t = 0
  w.poses = poses.map((p) => ({ ...STAND, x: w.x, n: w.n, dir: w.dir, ...p }))
  const held = w.poses.map((p) => ({ offset: (t += p.ms) && (t - p.ms) / timing.duration, easing: 'steps(1)', p })), end = held.at(-1).p
  const track = (of) => [...held.map(({ offset, easing, p }) => ({ offset, easing, ...of(p) })), { offset: 1, ...of(end) }]
  const place = (p, px = '', deg = '') => `translate(${p.x.toFixed(1)}${px},${(y + p.dy * k).toFixed(1)}${px}) rotate(${p.r}${deg}) scale(${(p.dir * k * p.kx).toFixed(3)},${(k * p.ky).toFixed(3)})`
  w.g.setAttribute('transform', place(end))
  w.runs = [w.g.animate(track((p) => ({ transform: place(p, 'px', 'deg') })), timing)]
  w.cels.forEach((c, i) => {
    c.setAttribute('opacity', +(cel(end) === i))
    if (new Set(w.poses.map((p) => cel(p) === i)).size > 1) w.runs.push(c.animate(track((p) => ({ opacity: +(cel(p) === i) })), timing))
  })
  if (then) w.runs[0].onfinish = () => {
    halt(w)
    then()
  }
}
// stands still where it is now; w.x, w.n and w.dir are then the pose it was in
function halt(w) {
  if (!w.runs.length) return
  const run = w.runs[0], all = w.poses.reduce((s, p) => s + p.ms, 0)
  let t = run.playState === 'finished' ? all : (run.currentTime ?? 0) % (run.effect.getTiming().iterations === Infinity ? all : Infinity)
  const p = w.poses.find((p) => (t -= p.ms) < 0) ?? w.poses.at(-1)
  ;({ x: w.x, n: w.n, dir: w.dir } = p)
  for (const r of w.runs) {
    r.onfinish = null
    r.cancel()
  }
  w.runs = []
}

function walk(w, x, then, tail = []) {
  const k = scaleAt(w.level), d = x - w.x, dir = w.shuffle ? -1 : Math.sign(d) || w.dir
  const n = w.shuffle ? 3 : Math.max(1, Math.round(Math.abs(d) / (STEP * k))), ms = w.shuffle ? 105 : Math.min(SLOWEST, (STEP * k * 1000) / SPEED) / w.fast
  const poses = w.pre.map((p) => ({ dir: w.phase === 'new' ? dir : w.dir, ...p }))
  if (w.phase === 'walk' && dir !== w.dir) poses.push({ ms: 110, r: -13 * w.dir, ky: 0.95 }, { ms: 80, dir, kx: 0.7, ky: 1.07 }) // skids, and turns round
  for (let i = 1; i <= n; i++) poses.push({ ms, x: w.x + (d * i) / n, n: w.n + i, still: false, dir })
  for (const p of tail) poses.push({ x, dir, ...p })
  w.pre = []
  w.phase = 'walk'
  if (w.prop === 'ask' && w.left !== dir < 0) { // his question reads right whichever way he goes
    w.dir = dir
    draw(w)
  }
  play(w, poses, then)
}
// thin enough for the car, and no taller: how wide and how high somebody at this scale gets in
function squeezed(level) {
  const c = carOf(plan), k = scaleAt(level)
  return { kx: Math.min(0.62, (c.w - 4) / (88 * k)), ky: Math.min(1, (c.h - 5) / (99 * k)) }
}

// What to do now. Every leg ends here, so a goal that changed on the way needs nothing special.
function next(w) {
  if (byLift(w)) return toLift(w)
  const x = feet(w.goal)
  if (Math.abs(x - w.x) < 1) return arrive(w)
  walk(w, x, () => next(w))
}
function toLift(w) {
  if (car.client !== w && !car.queue.includes(w)) {
    w.eta = performance.now() + (Math.abs(w.x - plan.cx) / SPEED) * 1000
    car.queue.push(w)
    call()
  }
  if (car.client === w && car.ready) {
    if (w.phase === 'unseen') return doors(w)
    if (Math.abs(w.x - plan.cx) < 1) return play(w, [{ ms: 80, ...squeezed(w.level) }], () => doors(w))
    return walk(w, plan.cx, () => doors(w), [{ ms: 70, ...squeezed(w.level) }])
  }
  if (w.phase === 'unseen') return
  // its place at the lift's door, behind whoever got there first
  const k = scaleAt(w.level), side = w.x < plan.cx ? -1 : 1, near = carOf(plan).w / 2 + 6 + 20 * k
  const first = [car.client, ...car.queue].filter((o) => o && o !== w && o.phase !== 'unseen' && o.phase !== 'ride' && o.level === w.level && (o.x < plan.cx ? -1 : 1) === side && o.eta <= w.eta).length
  const x = plan.cx + side * Math.min(near + first * 32 * k, Math.max(near, Math.abs(w.x - plan.cx)))
  if (Math.abs(w.x - plan.cx) > near + 1 && Math.abs(x - w.x) > 2) return walk(w, x, () => next(w))
  if (w.phase === 'wait') return
  const { pre } = w, held = (poses) => poses.map((p) => ({ dir: -side, ...p }))
  w.pre = []
  if (pre.length) {
    w.phase = 'walk'
    return play(w, held(pre), () => next(w))
  }
  w.phase = 'wait'
  play(w, held([{ ms: 380 }, { ms: 200, kx: 1.03, ky: 0.95 }]), null, true) // taps its foot
}
function arrive(w) {
  const sits = w.goal.kind === 'room'
  forget(w)
  if (sits) on.play('switch')
  if (!taking) on.repaint()
}
function forget(w) {
  halt(w)
  drop(w.g)
  w.g.remove()
  walkers.delete(w.id)
}

// ---- the lift: one person a trip, first come, first served ----
const car = { level: 'f0', client: null, ready: false, queue: [], trip: null, timer: 0, doors: null }
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))
const FULL = () => car.queue.length >= 3 // so many wait already: the next change is a cut

// where the car is now, as a number of floors from the top
function height() {
  if (!car.trip) return floors().indexOf(car.level)
  const { from, to, at, ms } = car.trip
  return from + (to - from) * ease(Math.min(1, (performance.now() - at) / ms))
}
function send(level, rider, then) {
  const from = height(), to = floors().indexOf(level), ms = from === to ? 0 : 130 + 120 * Math.abs(to - from)
  clearTimeout(car.timer)
  car.trip = ms ? { from, to, at: performance.now(), ms } : null
  on.lift(plan.levels[level].y, rider, ms)
  const done = () => {
    car.trip = null
    car.level = level
    then()
  }
  if (ms) car.timer = setTimeout(done, ms + 16)
  else done()
}
function call() {
  if (car.client || !car.queue.length) return
  car.queue.sort((a, b) => a.eta - b.eta)
  const w = (car.client = car.queue.shift())
  car.ready = false
  send(w.level, '', () => {
    if (car.client !== w) return park()
    car.ready = true
    if (w.phase === 'wait' || (w.phase === 'unseen' && !w.asking)) next(w)
  })
  for (const q of [...car.queue]) if (q.phase === 'wait') next(q) // everybody moves up
}
function leaveLift(w) { // it does not want the lift any more
  car.queue = car.queue.filter((q) => q !== w)
  if (car.client !== w) return
  car.client = null
  call()
  if (!car.client) park()
}
// Nobody rides. It does not stay on the landing, where it would stand behind the line.
function park() {
  if (car.trip) return
  on.lift(plan.levels[car.level].y, null, 0)
  if (car.level !== 'landing') return
  clearTimeout(car.timer)
  car.timer = setTimeout(() => { if (!car.client && !car.trip) send('f0', null, () => {}) }, 900)
}

// The doors shut in front of whoever is there, everything is changed behind them, and they open again.
function doors(w) {
  w.phase = 'doors'
  halt(w)
  into(w, layers.lift) // whoever stands in line at the lift is in front of its doors
  const c = carOf(plan), g = svg('g', layers.lift), half = c.w / 2
  g.setAttribute('transform', `translate(${plan.cx - half} ${plan.levels[car.level].y - c.h})`)
  const leaf = (x) => slip(`M0,0L${half},0L${half},${c.h}L0,${c.h}Z`, DUSK, 0, 0, 2) + line(`M${half * 0.24},6V${c.h * 0.42}H${half * 0.76}V6ZM${half * 0.24},${c.h * 0.52}V${c.h - 8}H${half * 0.76}V${c.h * 0.52}Z`, 1.1) + line(`M${x},${c.h * 0.44}v8`, 2.2, CHALK)
  g.innerHTML = `<svg x="0" y="0" width="${c.w}" height="${c.h}"><g>${leaf(half - 4)}</g><g><g transform="translate(${half} 0)">${leaf(4)}</g></g></svg>`
  const run = (from, to, easing, then) => {
    const leaves = [...g.firstChild.children].map((e, i) => e.animate([from, to].map((k) => ({ transform: `translate(${(i ? 1 : -1) * k * half}px,0px)` })), { duration: DOOR, easing, fill: 'both' }))
    leaves[0].onfinish = () => { if (car.doors === g) then() } // not after a cut
  }
  car.doors = g
  run(1, 0, 'cubic-bezier(.3,0,.2,1)', () => {
    const then = behind(w)
    run(0, 1, 'cubic-bezier(.4,0,.2,1)', () => {
      g.remove()
      car.doors = null
      then()
    })
  })
}
function behind(w) {
  halt(w)
  const y = plan.levels[car.level].y, out = w.goal.kind === 'out'
  if (out && car.level === 'ground') { // gone for good
    forget(w)
    on.lift(y, '', 0)
    on.repaint() // his room is for rent now
    return free
  }
  if (!out && w.goal.level === car.level) { // comes out
    on.lift(y, '', 0)
    Object.assign(w, { level: car.level, x: plan.cx, n: 0, phase: 'new', dir: Math.sign(feet(w.goal) - plan.cx) || 1, pre: [{ ms: 60, ...squeezed(car.level) }, { ms: 80, kx: 1.1, ky: 0.94 }] })
    w.g.removeAttribute('visibility')
    play(w, [{ ms: DOOR * 2, ...squeezed(car.level) }], null)
    return () => {
      halt(w)
      into(w, layers.walkers)
      next(w) // it may want to ride again at once, and then it keeps the car
      if (!byLift(w)) free()
    }
  }
  w.g.setAttribute('visibility', 'hidden')
  on.lift(y, standing('ride', face(w.face)), 0)
  return () => ride(w)
}
function ride(w) {
  w.phase = 'ride'
  const level = w.goal.level
  if (level === car.level) return doors(w)
  on.play('lift')
  send(level, undefined, () => ride(w))
}
function free() {
  car.client = null
  call()
  if (!car.client) park()
}

// ---- a new set of facts ----
// What somebody has in his hands at a place, or on the way to it. had: what he had until now. A box is carried as far
// as the desk, and whoever stood in line comes home with an answer.
const needOf = (p, spot, had = '') => {
  if (spot.kind === 'out') return 'leaving'
  if (spot.kind === 'line') return p.ask === 'question' ? 'ask' : p.ask === 'permission' ? 'form' : 'hat'
  return p.look === 'ready' ? 'new' : had === '' || had === 'new' || had === 'leaving' ? had : 'told'
}
// how much faster than SPEED a trip must go to be over in TRIP
function hurry(w) {
  let onFoot = 0, inLift = 0
  for (const leg of walkRoute(plan, { level: w.level, x: w.x }, { level: w.goal.level, x: feet(w.goal) })) {
    if (leg.how === 'walk') onFoot += Math.abs(leg.x1 - leg.x0)
    else inLift = 4 * DOOR + 260 + 240 * Math.abs(floors().indexOf(leg.from) - floors().indexOf(leg.to))
  }
  w.fast = Math.max(1, ((onFoot / SPEED) * 1000) / (TRIP - inLift - 600))
}
function aim(w, goal, p) {
  const was = w.goal, prop = needOf(p, goal, w.prop), faceN = plan.faces[w.id] ?? w.face, afoot = w.phase === 'walk' || w.phase === 'wait'
  const same = was.kind === goal.kind && was.level === goal.level && was.key === goal.key && Math.abs(was.x - goal.x) < 1, other = prop !== w.prop || faceN !== w.face
  w.goal = goal
  if (same && !other) return
  if (goal.kind !== 'line') w.shuffle = false
  if (w.phase === 'unseen') {
    Object.assign(w, { prop, face: faceN })
    if (goal.kind === 'out') { // it was never seen
      forget(w)
      leaveLift(w)
    } else if (other) draw(w)
    return
  }
  const stillLift = byLift(w) && (car.client === w || car.queue.includes(w))
  if (afoot && (other || !stillLift)) halt(w)
  if (other) {
    Object.assign(w, { prop, face: faceN })
    draw(w)
  }
  hurry(w)
  if (w.phase === 'ride' && car.trip) { // on to the next floor at least, and from there where it now wants to go
    const now = height(), down = car.trip.to > now, want = floors().indexOf(goal.level), stop = (down ? want >= now : want <= now) ? want : down ? Math.ceil(now) : Math.floor(now)
    if (stop !== car.trip.to) send(floors()[stop], undefined, () => ride(w))
    return
  }
  if (!afoot || (stillLift && !other)) return
  if (!byLift(w)) leaveLift(w)
  else if (!stillLift && FULL()) return forget(w)
  if (w.phase === 'wait') w.phase = 'turn'
  next(w)
}
// everybody is where they belong, and the lift stands still
function settle() {
  for (const w of [...walkers.values()]) forget(w)
  clearTimeout(car.timer)
  car.doors?.remove()
  Object.assign(car, { level: plan.levels[car.level] ? car.level : 'f0', client: null, ready: false, queue: [], trip: null, doors: null })
  park()
}
// a place of the last plan, in this one: the building may have grown
function placed(spot) {
  if (spot.kind === 'line') return { ...spot, x: Math.min(spot.x, plan.landing.x + plan.landing.w - 40) }
  if (spot.kind === 'rest') {
    const c = plan.chairs[Number(spot.key.slice(5))]
    return { ...spot, x: c.x + c.w / 2 }
  }
  const r = plan.rooms.find((r) => r.key === spot.key)
  if (!r) return null
  const seat = Math.max(53, 52 + (r.w / plan.scale - 200) * 0.3) * plan.scale // as in plan.mjs
  return { ...spot, level: 'f' + r.f, x: r.s ? r.x + r.w - seat : r.x + seat }
}

let taking = false
export function take(newPlan, newFacts, how) {
  const before = plan, was = facts, grown = before && before.shape !== newPlan.shape
  plan = newPlan
  facts = newFacts
  if (how === 'cut' || !before || grown) {
    settle()
    land()
    for (const list of groups.values()) list.seen = undefined // everything is somewhere else now
  }
  if (how === 'cut' || !before) return
  taking = true
  const now = performance.now(), here = new Set(facts.people.map((p) => p.id)), then = new Map(was.people.map((p) => [p.id, p])), fresh = []
  const go = (id, from, goal, p, pre, more) => {
    const w = add(id, from, plan.faces[id] ?? before.faces[id], needOf(p, goal, then.has(id) ? needOf(then.get(id), from) : ''), pre)
    fresh.push(Object.assign(w, { goal, dir: w.x > plan.cx ? -1 : 1 }, more))
  }
  if ([...walkers.values()].some((w) => now - w.born > LOST)) settle()
  for (const p of facts.people) {
    const goal = plan.spots[p.id], w = walkers.get(p.id), old = before.spots[p.id]
    if (w) { aim(w, goal, p); continue }
    if (!old) { go(p.id, OUT(), goal, p, [], { phase: 'unseen' }); continue }
    const from = grown ? placed(old) : old
    if (!from) continue
    if (old.kind !== goal.kind) go(p.id, from, goal, p, old.kind === 'line' ? GLAD : RISE)
    else if (goal.kind === 'line' && Math.abs(from.x - goal.x) > 3 && !grown) go(p.id, from, goal, p, [{ ms: 90, dir: -1 }], { shuffle: true })
  }
  for (const p of was.people) {
    if (here.has(p.id)) continue
    const w = walkers.get(p.id), from = grown ? placed(before.spots[p.id]) : before.spots[p.id]
    if (w) aim(w, OUT(), p)
    else if (from) go(p.id, from, OUT(), p, PACK)
  }
  // whoever is nearest the lift gets it first; those who only move up in line go one after another
  let nth = 0
  for (const w of fresh.sort((a, b) => (a.shuffle ? a.x - b.x : Math.abs(a.x - plan.cx) - Math.abs(b.x - plan.cx)))) {
    if (byLift(w) && FULL()) { forget(w); continue }
    if (w.shuffle) w.pre = [{ ms: 90 + 60 * nth++, dir: -1 }]
    if (before.spots[w.id]?.kind === 'room') on.play('switch')
    hurry(w)
    if (w.phase === 'unseen') w.g.setAttribute('visibility', 'hidden')
    w.asking = true
    next(w)
    w.asking = false
  }
  taking = false
}

// ---- canisters ----
const MOST = 6, APART = 180, STALE = 8000, NOTE = 4000 // in the tubes at once; ms from one to the next; ms one waits for its turn; ms a note is up
const SQUASH = 300, MACHINE = 700, DROP = 250, JUMP = 360 // the last: how long whoever gets it jumps, before the note comes out
const known = new Set(), waiting = [], flying = new Map() // ids already sent; { msg, at }; id -> { to, end }
let sentAt = 0, gate = 0, inside = 0, lit = []

export function coming() {
  const n = new Map()
  for (const { to } of [...flying.values(), ...waiting.map((q) => q.msg)]) n.set(to, (n.get(to) ?? 0) + 1)
  return n
}
// all of them are where they were going, at once
function land() {
  clearTimeout(gate)
  gate = 0
  waiting.length = 0
  for (const c of [...flying.values()]) c.end()
  if (lit.length) on.lightRow(null)
  lit = []
}
const row = (id, yes) => {
  lit = lit.filter((x) => x !== id)
  if (yes) lit.push(id)
  on.lightRow(lit.at(-1) ?? null)
}
const FILM = 40 // ms a drawing of a flight is held, as in a film: a picture of the whole page is made each time it changes
const longOf = (pts) => (pts.length ? Math.min(900, Math.max(350, pts.length * 6)) : 0)

// The whole trip as the frames of one animation, which the browser runs by itself on the canister's own layer: a trip
// moved from here, frame by frame, costs more than twice as much (measured). frame(ms, point, turn, long, wide, seen)
function trip(up, down, scale) {
  const frames = [], t1 = longOf(up), t2 = longOf(down), start = up.length ? SQUASH : 0, enter = start + t1, leave = enter + MACHINE, all = leave + t2 + (down.length ? DROP : 0)
  let last = null
  const frame = (ms, [x, y], turn, long = 1, wide = 1, seen = 1) => {
    while (last !== null && turn - last > 180) turn -= 360 // never the long way round
    while (last !== null && turn - last < -180) turn += 360
    last = turn
    frames.push({ offset: Math.min(1, ms / all), transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${(scale * long).toFixed(3)},${(scale * wide).toFixed(3)})`, opacity: seen, easing: 'steps(1)' })
  }
  const along = (pts, from, ms) => {
    const n = Math.round(ms / FILM)
    for (let i = 0; i <= n; i++) {
      const x = ease(i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(x)), [a, b] = [pts[k], pts[k + 1]], v = Math.sin((Math.PI * i) / n) // stretched where it is fast
      frame(from + (ms * i) / n, [a[0] + (b[0] - a[0]) * (x - k), a[1] + (b[1] - a[1]) * (x - k)], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, 1 + v * 0.5, 1 - v * 0.12)
    }
  }
  const hidden = (ms, p) => frame(ms, p, last ?? 0, 1, 1, 0)
  const [px, py] = up[0] ?? [0, 0]
  if (up.length) { // it lies in the basket, stands up, ducks, and is gone
    frame(0, [px, py - 3], -62)
    frame(90, [px, py - 6], -90, 1.12, 0.94)
    frame(170, [px, py + 1], -90, 0.62, 1.35)
    along(up, SQUASH, t1)
  }
  hidden(enter, up.at(-1) ?? down[0] ?? [0, 0])
  if (down.length) { // out of the pipe's mouth, flat against the bottom, one bounce
    const [x, y] = down.at(-1)
    along(down, leave, t2)
    frame(leave + t2, [x, y + 3], 90, 0.6, 1.4)
    frame(leave + t2 + 70, [x, y - 9], 82, 1.12, 0.94)
    frame(leave + t2 + 160, [x, y - 2], 66, 0.9, 1.1)
    frame(all, [x, y - 2], 66)
  } else hidden(all, up.at(-1) ?? [0, 0])
  return { frames, all, enter, leave, drop: down.length ? leave + t2 : null }
}

export function post(msg) {
  if (known.has(msg.id)) return
  known.add(msg.id)
  if (calm.matches || document.hidden) return arrived(msg)
  waiting.push({ msg, at: performance.now() })
  pump()
  on.repaint()
}
function arrived(msg) {
  const words = facts.log.rows.find((r) => r.id === msg.id)
  row(msg.id, true)
  on.flinch(msg.to)
  if (words) setTimeout(() => on.note(msg.to, words.from, words.text), calm.matches ? 0 : JUMP)
  setTimeout(() => row(msg.id, false), JUMP + NOTE)
}
function pump() {
  clearTimeout(gate)
  gate = 0
  const now = performance.now()
  while (waiting.length && now - waiting[0].at > STALE) waiting.shift() // let go: its row is in the log
  if (!waiting.length || flying.size >= MOST) return // the next one that lands calls again
  const wait = sentAt + APART - now
  if (wait <= 0) {
    sentAt = now
    fly(waiting.shift().msg)
  }
  if (waiting.length) gate = setTimeout(pump, wait > 0 ? wait : APART)
}
function mad(n) {
  inside += n
  on.machine(inside ? 'mad' : 'still')
}
function fly(msg) {
  const { up, down } = mailRoute(plan, msg.from, msg.to), t = trip(up, down, plan.scale * 0.86), g = svg('g', layers.canisters)
  g.innerHTML = canister()
  row(msg.id, true)
  const run = g.animate(t.frames, { duration: t.all, fill: 'both' })
  let within = false
  const timers = [
    setTimeout(() => { within = true; mad(1) }, t.enter),
    setTimeout(() => { within = false; mad(-1) }, t.leave),
    ...(t.drop ? [setTimeout(() => on.play('drop'), t.drop)] : []),
  ]
  const end = () => {
    timers.forEach(clearTimeout)
    if (within) mad(-1)
    within = false
    run.onfinish = null
    run.cancel()
    g.remove()
    flying.delete(msg.id)
  }
  run.onfinish = () => {
    end()
    pump()
    on.repaint()
    arrived(msg)
  }
  flying.set(msg.id, { to: msg.to, end })
  on.flinch(msg.from, true)
  on.play('canister')
}
