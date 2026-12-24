// The stage: it puts the drawings on the page, one group for each thing, and draws a group again only when its key
// changed. It is the only file besides doors.mjs that writes a session's words, and it writes them with textContent.
//
//   mount(svg)                            makes the layers; returns the two that motion.mjs draws in
//   paint(facts, plan, { walking, coming })
//   flinch note machine lift ring lightsOut   one-off effects
//
// STAND-IN (U7): the one-off effects are plain, and the roof man, the urn and the machine stand still.
import * as pen from './pen.mjs'
import * as people from './people.mjs'
import * as rooms from './rooms.mjs'
import * as stand from './stand.mjs'
import * as clouds from './clouds.mjs'
import * as building from './building.mjs'
import { adopt, drop } from './motion.mjs'

const { CHALK, DUSK, INK, at, f, fill, fit, line, measure, seed, slip, wonk } = pen
const NS = 'http://www.w3.org/2000/svg'
const LAYERS = ['sky', 'tubes', 'walls', 'pipes', 'canisters', 'lift', 'rooms', 'figures', 'landing', 'clouds', 'walkers', 'notes', 'words', 'roof', 'dark'] // back to front

const layer = {}
const drawn = new Map() // key -> { g, sig, place, marks }
let last = null // { facts, plan } of the last paint
let mood = 'still', ride = null

function node(tag, parent, attrs = {}) {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) e.setAttribute(k, attrs[k])
  parent?.appendChild(e)
  return e
}

export function mount(svg) {
  const style = document.createElement('style')
  style.textContent = [pen, people, rooms, stand, clouds, building].map((m) => m.css).join('')
  document.head.append(style)
  for (const name of LAYERS) layer[name] = node('g', svg)
  layer.svg = svg
  return { walkers: layer.walkers, canisters: layer.canisters }
}

// One thing on the page. `sig` is everything its drawing depends on; `place` are attributes that only move it.
let seen = new Set()
function put(where, key, sig, place, draw, tag = 'g') {
  seen.add(key)
  let it = drawn.get(key)
  if (!it) drawn.set(key, (it = { g: node(tag, layer[where]), sig: null, place: '' }))
  const now = JSON.stringify(place)
  if (it.place !== now) {
    it.place = now
    for (const k in place) it.g.setAttribute(k, place[k])
  }
  if (it.sig !== sig) {
    it.sig = sig
    drop(it.g)
    const made = draw()
    it.g.innerHTML = typeof made === 'string' ? made : made.svg
    it.marks = made.marks
    adopt(it.g)
  }
  return it
}
// Words. Each piece is { x, y, s, px, c, a, lite }; they are written with textContent and nothing else.
function write(key, pieces, where = 'words') {
  seen.add(key)
  const sig = JSON.stringify(pieces)
  let it = drawn.get(key)
  if (!it) drawn.set(key, (it = { g: node('g', layer[where]), sig: null, place: '' }))
  if (it.sig === sig) return
  it.sig = sig
  while (it.g.childNodes.length > pieces.length) it.g.lastChild.remove()
  pieces.forEach(({ x, y, s, px, c = CHALK, a, lite }, i) => {
    const t = it.g.childNodes[i] ?? node('text', it.g)
    t.setAttribute('x', f(x)); t.setAttribute('y', f(y)); t.setAttribute('font-size', px); t.setAttribute('fill', c)
    t.setAttribute('text-anchor', a ?? 'start'); t.setAttribute('class', lite ? 'lite' : '')
    if (t.textContent !== s) t.textContent = s
  })
}
const cut = (s, w, px, lite) => {
  if (measure(s, px, lite) <= w) return s
  while (s.length > 1 && measure(s + '…', px, lite) > w) s = s.slice(0, -1)
  return s + '…'
}

const SEP = ' · '
// The two rows on a room's slab: "Words on a slab" of the plan. `always` is one more extra that is never dropped.
function slab(p, w, always) {
  const inside = w - 8, [first] = p.slab.state, short = p.slab.state.at(-1)
  const beside = (px) => fit(p.slab.state, inside - measure(p.name, px) - 5, 12, true)
  const px = beside(13) ? 13 : 12, state = beside(px), row = state ? [] : [fit(p.slab.state, inside, 12, true) || short || first]
  let extras = p.slab.extras.map((e) => [...e])
  if (always) extras = extras.filter((e) => e[0] !== 'busiest lately')
  const wide = (list) => measure([...row, ...list].join(SEP), 12, true)
  const kept = extras.map((e) => e.at(-1)), end = always ? [always] : []
  while (kept.length && wide([...kept, ...end]) > inside) kept.pop()
  kept.forEach((_, i) => {
    for (const s of extras[i]) {
      const q = [...kept.slice(0, i), s, ...kept.slice(i + 1)]
      if (wide([...q, ...end]) <= inside) { kept[i] = s; break }
    }
  })
  return { name: cut(p.name, inside, state ? px : 13), px: state ? px : 13, state, row: [...row, ...kept, ...end].join(SEP) }
}

export function paint(facts, plan, { walking, coming }) {
  last = { facts, plan }
  seen = new Set()
  const { w, h, scale, shaft, levels } = plan, svg = layer.svg
  if (svg.getAttribute('viewBox') !== `0 0 ${w} ${h}`) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w); svg.setAttribute('height', h)
  }
  const by = new Map(facts.people.map((p) => [p.id, p])), L = (id) => people.face(plan.faces[id])
  const box = (b) => ({ transform: `translate(${f(b.x)} ${f(b.y)})` })

  // the building
  let cloth
  const shape = plan.shape + (facts.need.n > 0), fabric = () => (cloth ??= building.fabric(plan, facts))
  for (const [where, part] of [['sky', 'sky'], ['walls', 'walls'], ['pipes', 'pipes'], ['roof', 'front']]) put(where, 'fabric:' + part, shape, {}, () => fabric()[part])
  const man = plan.roof.at.man, k = facts.look
  put('roof', 'man', JSON.stringify([k.any, k.busy, k.failed]), { transform: `translate(${f(man.x)} ${f(man.y)}) scale(${man.scale})` }, () => building.drawRoofMan(k))
  put('landing', 'machine', JSON.stringify([mood, facts.log.total]), box(plan.machine), () => building.drawMachine(mood, facts.log.total, plan.machine.w, plan.machine.h))
  const wk = facts.week // the share of the week gone moves with every millisecond: whole percents are enough
  put('landing', 'urn', JSON.stringify([wk && [wk.lines, wk.mood, Math.round(wk.used), Math.round(wk.gone)], plan.urn.w, plan.urn.h]), box(plan.urn), () => building.drawUrn(facts.week, plan.urn.w, plan.urn.h))
  put('landing', 'rest', `${plan.rest.w}x${plan.rest.h}`, box(plan.rest), () => building.drawRest(plan.rest.w, plan.rest.h))

  // the rooms. In the narrow ones the busiest session's slab says what the figure is; with none, the first that can.
  const narrow = plan.rooms[0].w < 200, figured = plan.rooms.filter((r) => r.id && by.get(r.id)?.pct != null)
  const teller = narrow ? figured.find((r) => by.get(r.id).busiest) ?? figured.find((r) => { const p = by.get(r.id); return slab(p, r.w, `${Math.round(p.pct)}% full`).row.length && measure(`${Math.round(p.pct)}% full`, 12, true) < r.w - 8 }) : null
  for (const r of plan.rooms) {
    const p = r.id && by.get(r.id)
    const pic = p ? rooms.picture(p, r, { out: walking.has(p.id), coming: coming.get(p.id) ?? 0 }) : null
    const sig = JSON.stringify([pic, p ? plan.faces[p.id] : 0, f(r.w), f(r.h), scale])
    let wall = drawn.get('room:' + r.key)?.wall
    const it = put('rooms', 'room:' + r.key, sig, { x: f(r.x), y: f(r.y), width: f(r.w), height: f(r.h) }, () => {
      const made = p ? rooms.drawRoom(pic, L(p.id), r.w, r.h, scale) : rooms.drawToLet(r.w, r.h)
      wall = made.wall
      return p ? { ...made, svg: `<g transform="translate(${r.s ? f(r.w) : 0} ${f(r.h)}) scale(${r.s ? -scale : scale} ${scale})">${made.svg}</g>` } : made
    }, 'svg')
    it.wall = wall
    put('walls', 'wall:' + r.key, `${wall} ${f(r.w)} ${f(r.h)}`, { transform: `translate(${f(r.x)} ${f(r.y)})` }, () => `<rect x="3.4" y="6" width="${f(r.w - 4)}" height="${f(r.h - 4.4)}" fill="${wall}"/>` + fill(`M3.4,${f(r.h - 9)}L${f(r.w - 0.6)},${f(r.h - 14)}V${f(r.h + 1)}H3.4Z`, INK, 0.13))
    if (!p) continue
    const always = r === teller ? (p.busiest ? 'busiest, ' : '') + `${Math.round(p.pct)}% full` : '', s = slab(p, r.w, always), plate = it.marks.plate
    const words = [{ x: r.x + 5, y: r.floor + 15, s: s.name, px: s.px }]
    if (s.state) words.push({ x: r.x + 5 + measure(s.name, s.px) + 5, y: r.floor + 15, s: s.state, px: 12, lite: true })
    if (s.row) words.push({ x: r.x + 5, y: r.floor + 28.5, s: s.row, px: 12, lite: true })
    if (plate) { // never turned round with the room, and under the notes, which may lie on it
      const x = r.s ? r.x + r.w - (plate.x + plate.w / 2) * scale : r.x + (plate.x + plate.w / 2) * scale
      write('figure:' + r.key, [{ x, y: r.floor + plate.y * scale + 12, s: `${Math.round(p.pct)}%${narrow ? '' : ' full'}`, px: 13, c: INK, a: 'middle' }], 'figures')
    }
    write('words:' + r.key, words)
  }

  // the line at his door, turned to the door
  const under = (key, x, wide, y, name, wordings) => write(key, [{ x, y: y + 15, s: cut(name, wide - 4, 13), px: 13, a: 'middle' }, { x, y: y + 28.5, s: fit(wordings, wide - 5, 12, true) || cut(wordings.at(-1) ?? '', wide - 5, 12, true), px: 12, a: 'middle', lite: true }])
  const land = levels.landing.y
  for (const place of plan.line.places) {
    const p = by.get(place.id), x = place.x + place.w / 2, pose = stand.poseFor(p, 'line')
    under('up:' + p.id, x, place.w, land, p.name, p.up)
    if (!walking.has(p.id)) put('landing', 'line:' + p.id, pose + plan.faces[p.id], { transform: `translate(${f(x)} ${f(land)}) scale(${-f3(plan.line.scale)} ${f3(plan.line.scale)})` }, () => stand.standing(pose, L(p.id)))
  }
  const more = plan.line.more
  if (more) {
    const x = more.x + more.w / 2
    under('up:more', x, more.w, land, `${more.ids.length} more`, [])
    put('landing', 'line:more', JSON.stringify(more.ids.slice(0, 4).map((id) => plan.faces[id])), { transform: `translate(${f(x)} ${f(land)}) scale(-.9 .9)` }, () => stand.bunch(more.ids.slice(0, 4).map(L)))
  }

  // the break room
  const ground = levels.ground
  plan.chairs.forEach((c) => {
    const p = c.id && by.get(c.id)
    if (!p) return
    const pose = stand.poseFor(p, 'rest'), x = c.x + c.w / 2
    under('sit:' + p.id, x, c.w, ground.y, p.name, p.slab.state)
    if (!walking.has(p.id)) put('landing', 'rest:' + p.id, pose + plan.faces[p.id], { transform: `translate(${f(x + (pose === 'couch' ? 4 : -12))} ${f(ground.y)}) scale(${ground.scale})` }, () => stand.standing(pose, L(p.id)))
  })

  // the sky
  plan.clouds.forEach((c, i) => {
    const p = facts.sky[i], key = 'cloud:' + c.key
    if (c.tube) put('tubes', 'tube:' + c.key, JSON.stringify(c.tube.map((q) => q.map(f))), {}, () => hose(c.tube))
    const it = put('clouds', key, JSON.stringify([p.kind, p.count, p.clockAt, plan.faces[c.key], c.right, f(c.w), f(c.h)]), box(c), () => clouds.drawCloud(p, L(c.key), c.w, c.h, c.right))
    const b = it.marks.belly, mid = c.x + b.x + b.w / 2, [a, s, t] = p.lines.map((list, j) => fit(list, b.w, [14, 13, 12][j], j === 2) || cut(list.at(-1) ?? '', b.w, [14, 13, 12][j], j === 2))
    const words = [{ x: mid, y: c.y + b.y + 12, s: a, px: 14, c: INK, a: 'middle' }, { x: mid, y: c.y + b.y + 26.5, s, px: 13, c: INK, a: 'middle' }, { x: mid, y: c.y + b.y + 40.5, s: t, px: 12, c: INK, a: 'middle', lite: true }]
    if (p.count === 1 && a.startsWith(p.name) && a !== p.name) { // "cloud-1 from build-1": the name is the strong word
      const x = mid - (measure(p.name, 14) + 5 + measure(a.slice(p.name.length + 1), 12, true)) / 2
      words.splice(0, 1, { x, y: words[0].y, s: p.name, px: 14, c: INK }, { x: x + measure(p.name, 14) + 5, y: words[0].y, s: a.slice(p.name.length + 1), px: 12, c: INK, lite: true })
    }
    write('words:' + c.key, words)
  })

  // the count, and the urn's own line
  const count = plan.roof.at.count, u = plan.urn
  write('count', [{ x: count.x, y: count.y, s: facts.need.big, px: count.px }, ...(facts.need.small ? [{ x: count.x + 1, y: count.y + 16, s: facts.need.small, px: 13, lite: true }] : [])])
  const uy = plan.phone ? u.y + 24 : u.y + u.h + 21, uc = plan.phone ? INK : CHALK
  write('week', [{ x: u.x + 12, y: uy, s: 'Weekly limit', px: 14, c: uc }, ...(wk ? [{ x: u.x + 12 + measure('Weekly limit', 14) + 6, y: uy, s: wk.pace, px: 13, c: uc, lite: true }] : [])])

  placeLift(shaft, levels)
  for (const [key, it] of drawn) {
    if (seen.has(key)) continue
    drop(it.g)
    it.g.remove()
    drawn.delete(key)
  }
}
const f3 = (n) => +n.toFixed(3)
const hose = (tube) => {
  const d = 'M' + tube.map(([x, y]) => `${f(x)},${f(y)}`).join('L')
  return line(d, 11.6) + line(d, 9, CHALK) + `<g transform="translate(-1.6 -1.8)">${line(d, 1, DUSK)}</g>`
}

// The lift's car hangs with its floor at y. On the phone it is there only while somebody rides.
function placeLift(shaft, levels) {
  const { plan } = last, cw = plan.phone ? 40 : 44, ch = Math.min(110, plan.rooms[0].h - 6), y = ride?.y ?? levels.f0.y
  const it = put('lift', 'lift', JSON.stringify([cw, ch, ride?.svg ?? '']), { transform: `translate(${f(plan.cx - cw / 2)} ${f(y - ch)})` }, () => building.drawLift(cw, ch) + (ride?.svg ? at(cw / 2, ch - 2, ride.svg, 0, 0.6) : ''))
  const shown = plan.phone && !ride?.svg ? 'hidden' : 'visible'
  if (it.g.getAttribute('visibility') !== shown) it.g.setAttribute('visibility', shown)
}

// ---- one-off effects ----
const spotGroup = (id) => {
  const s = last?.plan.spots[id]
  if (!s) return null
  return drawn.get(s.kind === 'room' ? 'room:' + s.key : s.kind === 'cloud' ? 'cloud:' + s.key : s.kind === 'rest' ? 'rest:' + id : s.key === 'more' ? 'line:more' : 'line:' + id)?.g ?? null
}
export function flinch(id) {
  spotGroup(id)?.querySelector('[data-head]')?.animate([{ transform: 'none', easing: 'steps(1)' }, { transform: 'translate(0,-7px)', easing: 'steps(1)', offset: 0.15 }, { transform: 'translate(0,-3px)', easing: 'steps(1)', offset: 0.6 }, { transform: 'none' }], 400)
}
// the note that comes out of the basket: who it is from, and the sender's own summary
export function note(id, from, text) {
  const room = last?.plan.rooms.find((r) => r.id === id)
  if (!room) return
  const { w } = last.plan, wide = Math.min(260, Math.max(measure(text, 13), measure('from ' + from, 12, true)) + 18), x = Math.max(6, Math.min(w - wide - 6, room.s ? room.pipeX + 14 : room.pipeX - 14 - wide)), y = room.y + 20
  const g = node('g', layer.notes, { transform: `translate(${f(x)} ${f(y)})` })
  seed('note')
  g.innerHTML = slip(wonk(0, 0, wide, 36, 1.6), CHALK, 2, 1.4, 1.5)
  for (const [ty, s, px, lite] of [[15, 'from ' + from, 12, 1], [29, cut(text, wide - 18, 13), 13, 0]]) node('text', g, { x: 9, y: ty, 'font-size': px, fill: INK, class: lite ? 'lite' : '' }).textContent = s
  setTimeout(() => g.remove(), 4000)
}
export function machine(next) {
  mood = next
  if (last) put('landing', 'machine', JSON.stringify([mood, last.facts.log.total]), JSON.parse(drawn.get('machine').place), () => building.drawMachine(mood, last.facts.log.total, last.plan.machine.w, last.plan.machine.h))
}
// where the lift is, and who rides in it: markup, or '' for nobody
export function lift(y, svg) {
  ride = { y, svg }
  if (last) placeLift(last.plan.shaft, last.plan.levels)
}
export function ring(id) {
  spotGroup(id)?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' })
}
export function lightsOut(on, time) {
  drop(layer.dark)
  layer.dark.innerHTML = on ? building.drawLightsOut(last.plan, headsOf(last), time) : ''
  if (on) adopt(layer.dark)
}
function headsOf({ facts, plan }) {
  const out = []
  for (const r of plan.rooms) {
    const m = r.id && drawn.get('room:' + r.key)?.marks?.head
    if (m) out.push([r.s ? r.x + r.w - m[0] * plan.scale : r.x + m[0] * plan.scale, r.floor + m[1] * plan.scale])
  }
  for (const p of plan.line.places) out.push([p.x + p.w / 2 - 6, plan.levels.landing.y - 70 * plan.line.scale])
  const awake = (id) => stand.poseFor(facts.people.find((p) => p.id === id), 'rest') !== 'couch'
  for (const c of plan.chairs) if (c.id && awake(c.id)) out.push([c.x + c.w / 2, plan.levels.ground.y - 68 * plan.levels.ground.scale])
  for (const c of plan.clouds) {
    const m = drawn.get('cloud:' + c.key)?.marks.head
    if (m) out.push([c.x + m[0], c.y + m[1]])
  }
  return out
}
