// The clock, and everything that travels.
//
// The clock is the reason the page is cheap. The drawings are plain CSS animations; adopt() pauses every one of them,
// and one timer sets their time STEPS times a second, from the page's own clock. So a part that is drawn again lands
// on the frame it was on, and an animation is touched only when its next held pose is due. Never move a held pose by
// writing `transform`: that paints the big drawing again.
//
// STAND-IN (U7): every change of place is a cut, so walking() is always empty, and post() sends one canister with no
// queue behind it.
import { canister } from './pen.mjs'
import { mailRoute } from './plan.mjs'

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
  for (const g of [...groups.keys()]) adopt(g)
}
const tick = () => {
  refit()
  const now = pageTime()
  for (const list of groups.values()) step(list, now)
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
export function pause() {
  clearInterval(timer)
  timer = 0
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
export function take(plan, facts, how) {
  if (how === 'cut') land()
}
export const walking = () => new Set()

// ---- canisters ----
const flying = new Map() // message id -> { to, end }
export function coming() {
  const n = new Map()
  for (const { to } of flying.values()) n.set(to, (n.get(to) ?? 0) + 1)
  return n
}
function land() {
  for (const c of flying.values()) c.end()
}
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t))
const longOf = (pts) => (pts.length ? Math.min(900, Math.max(350, pts.length * 6)) : 0)
const SQUASH = 300, MACHINE = 700, DROP = 250

// The whole trip as the frames of one animation, which the browser runs by itself on the canister's own layer: a trip
// moved from here, frame by frame, costs more than twice as much (measured). frame(ms, point, turn, long, wide, seen, easing)
function trip(up, down, scale) {
  const frames = [], t1 = longOf(up), t2 = longOf(down), start = up.length ? SQUASH : 0, enter = start + t1, leave = enter + MACHINE, all = leave + t2 + (down.length ? DROP : 0)
  let last = null
  const frame = (ms, [x, y], turn, long = 1, wide = 1, seen = 1, easing = 'linear') => {
    while (last !== null && turn - last > 180) turn -= 360 // never the long way round
    while (last !== null && turn - last < -180) turn += 360
    last = turn
    frames.push({ offset: Math.min(1, ms / all), transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${(scale * long).toFixed(3)},${(scale * wide).toFixed(3)})`, opacity: seen, easing })
  }
  const along = (pts, from, ms) => {
    const n = Math.min(60, pts.length)
    for (let i = 0; i <= n; i++) {
      const x = ease(i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(x)), [a, b] = [pts[k], pts[k + 1]], v = Math.sin((Math.PI * i) / n) // stretched where it is fast
      frame(from + (ms * i) / n, [a[0] + (b[0] - a[0]) * (x - k), a[1] + (b[1] - a[1]) * (x - k)], (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, 1 + v * 0.5, 1 - v * 0.12)
    }
  }
  const hidden = (ms, p) => frame(ms, p, last ?? 0, 1, 1, 0, 'steps(1)')
  if (up.length) {
    frame(0, up[0], -70, 1, 1, 1, 'steps(1)')
    frame(140, up[0], -90, 0.74, 1.2, 1, 'steps(1)')
    along(up, SQUASH, t1)
  }
  hidden(enter, up.at(-1) ?? down[0] ?? [0, 0])
  if (down.length) {
    along(down, leave, t2)
    frame(leave + t2, down.at(-1), 90, 0.7, 1.25, 1, 'steps(1)')
    frame(leave + t2 + 110, down.at(-1), 74, 1, 1, 1, 'steps(1)')
    frame(all, down.at(-1), 74)
  } else hidden(all, up.at(-1) ?? [0, 0])
  return { frames, all, enter, leave }
}

export function post(msg, plan, facts) {
  if (flying.has(msg.id)) return
  const row = facts.log.rows.find((r) => r.id === msg.id)
  on.lightRow(msg.id)
  const arrive = () => {
    on.flinch(msg.to)
    if (row) on.note(msg.to, row.from, row.text)
    setTimeout(() => on.lightRow(null), 4000)
  }
  if (calm.matches || document.hidden) return arrive()

  const { up, down } = mailRoute(plan, msg.from, msg.to), t = trip(up, down, plan.scale * 0.86), g = document.createElementNS(NS, 'g')
  g.innerHTML = canister()
  layers.canisters.append(g)
  const run = g.animate(t.frames, { duration: t.all, fill: 'both' })
  const timers = [setTimeout(() => on.machine('mad'), t.enter), setTimeout(() => on.machine('still'), t.leave)]
  const end = () => {
    timers.forEach(clearTimeout)
    on.machine('still')
    run.cancel()
    g.remove()
    flying.delete(msg.id)
  }
  run.onfinish = () => { end(); on.repaint(); arrive() }
  flying.set(msg.id, { to: msg.to, end })
  on.play('canister')
  on.repaint()
}
