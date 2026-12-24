// The stage: it puts the drawings on the page, one group for each thing, and draws a group again only when its key
// changed. It is the only file besides doors.mjs that writes a session's words, and it writes them with textContent.
//
//   mount(svg)                            makes the layers; returns the three that motion.mjs draws in
//   paint(facts, plan, { walking, coming })
//   flinch note machine lift ring lightsOut   one-off effects
//
// lift(y, rider, ms): the car's floor is at y, and it takes ms to get there. rider is markup, '' for an empty car, null
// for a parked one (which the phone hides), and undefined for whoever is in it now.
import * as pen from './pen.mjs'
import * as people from './people.mjs'
import * as rooms from './rooms.mjs'
import * as stand from './stand.mjs'
import * as clouds from './clouds.mjs'
import * as building from './building.mjs'
import { adopt, carOf, drop, restX } from './motion.mjs'

const { CHALK, DUSK, INK, at, f, fill, fit, line, measure, seed, slip, wonk } = pen
const NS = 'http://www.w3.org/2000/svg'
const LAYERS = ['sky', 'tubes', 'walls', 'pipes', 'canisters', 'lift', 'rooms', 'figures', 'landing', 'clouds', 'walkers', 'notes', 'words', 'roof', 'dark'] // back to front

const layer = {}
const drawn = new Map() // key -> { g, sig, place, marks }
let last = null // { facts, plan, walking, coming } of the last paint
let mood = 'still', ride = null
const leavers = new Map() // room -> whose it was: it is for rent when he is out of the building
const jolted = new Map() // id -> the timer that ends the face of somebody who was just startled
let away = new Set() // who was walking at the last paint
const still = matchMedia('(prefers-reduced-motion: reduce)')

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
  return { walkers: layer.walkers, canisters: layer.canisters, lift: layer.lift }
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
  const a = [...s] // whole characters: half an emoji is a broken one
  while (a.length > 1 && measure(a.join('') + '…', px, lite) > w) a.pop()
  return a.join('').trimEnd() + '…'
}
// held poses, one after another: [ms, transform]. They come on top of the transform the thing already has.
function poses(e, list) {
  if (!e || still.matches) return
  const all = list.reduce((sum, [ms]) => sum + ms, 0)
  let t = 0
  const frames = list.map(([ms, transform]) => ({ offset: (t += ms) && (t - ms) / all, transform, easing: 'steps(1)' }))
  e.animate([...frames, { offset: 1, transform: 'none' }], { duration: all, composite: 'add' })
}
// the same for somebody at a desk or on a cloud, all of him together
const jump = (g, list) => g?.querySelectorAll('[data-jump]').forEach((e) => poses(e, list))

const SEP = ' · '
// The two rows on a room's slab. Row one is the name and the state; row two is the extras, and the state if it did not
// fit beside the name. In row two everything starts at its shortest, extras are dropped from the end until it fits, and
// then each gets longer again, in order, while there is room. `last` is one more extra, which is never dropped.
function slab(p, w, last) {
  const inside = w - 8, beside = (px) => fit(p.slab.state, inside - measure(p.name, px) - 5, 12, true)
  const px = beside(13) ? 13 : 12, state = beside(px), end = last ? [last] : []
  const parts = [...(state ? [] : [p.slab.state]), ...p.slab.extras.filter((e) => !last?.startsWith('busiest') || e.at(-1) !== 'busiest')]
  const fits = (list) => measure([...list, ...end].join(SEP), 12, true) <= inside, kept = parts.map((e) => e.at(-1))
  while (kept.length > (state ? 0 : 1) && !fits(kept)) kept.pop()
  const whole = fits(kept)
  kept.forEach((_, i) => {
    const longer = parts[i].find((s) => fits(kept.with(i, s)))
    if (longer) kept[i] = longer
  })
  return { name: cut(p.name, inside, state ? px : 13), px: state ? px : 13, state, row: cut([...kept, ...end].join(SEP), inside, 12, true), whole }
}

export function paint(facts, plan, { walking, coming }) {
  if (last && last.plan.shape !== plan.shape) for (const end of [...notes.values()]) end() // their rooms are somewhere else now
  const by = new Map(facts.people.map((p) => [p.id, p])), L = (id) => people.face(plan.faces[id])
  for (const r of last?.plan.rooms ?? []) if (walking.has(r.id) && !by.has(r.id)) leavers.set(r.key, r.id)
  last = { facts, plan, walking, coming }
  seen = new Set()
  const back = new Set([...away].filter((id) => !walking.has(id))) // has just arrived
  away = walking
  const { w, h, scale, levels } = plan, svg = layer.svg
  if (svg.getAttribute('viewBox') !== `0 0 ${w} ${h}`) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', w); svg.setAttribute('height', h)
  }
  const box = (b) => ({ transform: `translate(${f(b.x)} ${f(b.y)})` })

  // the building
  let cloth
  const shape = plan.shape + (facts.need.n > 0), fabric = () => (cloth ??= building.fabric(plan, facts))
  for (const [where, part] of [['sky', 'sky'], ['walls', 'walls'], ['pipes', 'pipes'], ['roof', 'front']]) put(where, 'fabric:' + part, shape, {}, () => fabric()[part])
  const man = plan.roof.at.man, k = facts.look
  put('roof', 'man', JSON.stringify([k.show, k.any, k.busy, k.failed]), { transform: `translate(${f(man.x)} ${f(man.y)}) scale(${man.scale})` }, () => building.drawRoofMan(k))
  put('landing', 'machine', JSON.stringify([mood, facts.log.total]), box(plan.machine), () => building.drawMachine(mood, facts.log.total, plan.machine.w, plan.machine.h))
  const wk = facts.week // the share of the week gone moves with every millisecond: whole percents are enough
  put('landing', 'urn', JSON.stringify([wk && [wk.lines, wk.mood, Math.round(wk.used), Math.round(wk.gone)], plan.urn.w, plan.urn.h]), box(plan.urn), () => building.drawUrn(facts.week, plan.urn.w, plan.urn.h))
  put('landing', 'rest', `${plan.rest.w}x${plan.rest.h}`, box(plan.rest), () => building.drawRest(plan.rest.w, plan.rest.h))

  // the rooms. In the narrow ones somebody's slab has to say what the figure is: the busiest one's, or the first that can.
  const narrow = plan.rooms[0].w < 200, told = new Map(), full = (p) => Math.round(p.pct) + '% full'
  if (narrow) {
    const figured = plan.rooms.map((r) => [r, r.id && by.get(r.id)]).filter(([, p]) => p && p.pct !== null && p.look !== 'ready')
    const top = figured.find(([r, p]) => p.busiest && slab(p, r.w, 'busiest, ' + full(p)).whole), other = top ?? figured.find(([r, p]) => slab(p, r.w, full(p)).whole)
    if (other) told.set(other[0], (top ? 'busiest, ' : '') + full(other[1]))
  }
  for (const r of plan.rooms) {
    const p = r.id && by.get(r.id), who = leavers.get(r.key), packs = !p && walking.has(who) && !by.has(who) // he may have come back, to another room
    if (who && !packs) leavers.delete(r.key)
    const pic = p ? rooms.picture(p, r, { out: walking.has(p.id), coming: coming.get(p.id) ?? 0, jolt: jolted.has(p.id) }) : packs ? rooms.picture(NOBODY, r) : null
    const sig = JSON.stringify([pic, p ? plan.faces[p.id] : 0, f(r.w), f(r.h), scale])
    let wall = drawn.get('room:' + r.key)?.wall
    const it = put('rooms', 'room:' + r.key, sig, { x: f(r.x), y: f(r.y), width: f(r.w), height: f(r.h) }, () => {
      const made = pic ? rooms.drawRoom(pic, people.face(p ? plan.faces[p.id] : 0), r.w, r.h, scale) : rooms.drawForRent(r.w, r.h)
      wall = made.wall
      return pic ? { ...made, svg: `<g transform="translate(${r.s ? f(r.w) : 0} ${f(r.h)}) scale(${r.s ? -scale : scale} ${scale})">${made.svg}</g>` } : made
    }, 'svg')
    it.wall = wall
    if (p && back.has(p.id)) jump(it.g, [[80, 'translate(0,5px)'], [90, 'translate(0,-3px)']]) // drops into the chair
    if (who && !pic) poses(it.g.firstElementChild, [[90, 'translate(0,-16px)'], [80, 'translate(0,3px)'], [80, 'translate(0,-1px)']]) // up goes the sign
    put('walls', 'wall:' + r.key, `${wall} ${f(r.w)} ${f(r.h)}`, { transform: `translate(${f(r.x)} ${f(r.y)})` }, () => `<rect x="3.4" y="6" width="${f(r.w - 4)}" height="${f(r.h - 4.4)}" fill="${wall}"/>` + fill(`M3.4,${f(r.h - 9)}L${f(r.w - 0.6)},${f(r.h - 14)}V${f(r.h + 1)}H3.4Z`, INK, 0.13))
    if (!p) continue
    const s = slab(p, r.w, told.get(r)), plate = it.marks.plate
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
  const land = levels.landing.y, stop = (id, it) => { if (back.has(id)) poses(it.g, [[80, 'scale(1.09,.88)'], [90, 'scale(.96,1.04)']]) }
  for (const place of plan.line.places) {
    const p = by.get(place.id), x = place.x + place.w / 2, pose = stand.poseFor(p, 'line')
    under('up:' + p.id, x, place.w, land, p.name, p.up)
    if (!walking.has(p.id)) stop(p.id, put('landing', 'line:' + p.id, pose + plan.faces[p.id], { transform: `translate(${f(x)} ${f(land)}) scale(${-f3(plan.line.scale)} ${f3(plan.line.scale)})` }, () => `<g data-s="--p:${-((plan.faces[p.id] * 5) % 12) / 8}s">${stand.standing(pose, L(p.id))}</g>`)) // each with a beat of his own, by his face
  }
  const more = plan.line.more
  if (more) {
    const x = more.x + more.w / 2, there = more.ids.filter((id) => !walking.has(id)).slice(0, 4)
    under('up:more', x, more.w, land, `${more.ids.length} more`, [])
    if (there.length) put('landing', 'line:more', JSON.stringify(there.map((id) => plan.faces[id])), { transform: `translate(${f(x)} ${f(land)}) scale(-.9 .9)` }, () => stand.bunch(there.map(L)))
  }

  // the break room
  const ground = levels.ground
  plan.chairs.forEach((c) => {
    const p = c.id && by.get(c.id)
    if (!p) return
    const pose = stand.poseFor(p, 'rest'), x = c.x + c.w / 2
    under('sit:' + p.id, x, c.w, ground.y, p.name, p.slab.state)
    if (!walking.has(p.id)) stop(p.id, put('landing', 'rest:' + p.id, pose + plan.faces[p.id], { transform: `translate(${f(pose === 'couch' ? x + 4 : restX(x))} ${f(ground.y)}) scale(${ground.scale})` }, () => stand.standing(pose, L(p.id))))
  })

  // the sky
  plan.clouds.forEach((c, i) => {
    const p = facts.sky[i], key = 'cloud:' + c.key
    if (c.tube) put('tubes', 'tube:' + c.key, JSON.stringify(c.tube.map((q) => q.map(f))), {}, () => hose(c.tube))
    const it = put('clouds', key, JSON.stringify([p.kind, p.count, p.clockAt, plan.faces[c.key], c.right, f(c.w), f(c.h)]), box(c), () => clouds.drawCloud(p, L(c.key), c.w, c.h, c.right))
    const b = it.marks.belly, mid = c.x + b.x + b.w / 2, [a, s, t] = p.lines.map((list, j) => [list, j ? b.w : b.w - 14, [14, 13, 12][j], j === 2]).map(([list, wide, px, lite]) => fit(list, wide, px, lite) || cut(list.at(-1) ?? '', wide, px, lite)) // the first line stands where the cloud is narrower
    const words = [{ x: mid, y: c.y + b.y + 12, s: a, px: 14, c: INK, a: 'middle' }, { x: mid, y: c.y + b.y + 26.5, s, px: 13, c: INK, a: 'middle' }, { x: mid, y: c.y + b.y + 40.5, s: t, px: 12, c: INK, a: 'middle', lite: true }]
    if (p.count === 1 && a.startsWith(p.name) && a !== p.name) { // "cloud-1 from build-1": the name is the strong word
      const x = mid - (measure(p.name, 14) + 5 + measure(a.slice(p.name.length + 1), 12, true)) / 2
      words.splice(0, 1, { x, y: words[0].y, s: p.name, px: 14, c: INK }, { x: x + measure(p.name, 14) + 5, y: words[0].y, s: a.slice(p.name.length + 1), px: 12, c: INK, lite: true })
    }
    write('words:' + c.key, words)
  })

  // the count, and the urn's own line
  const count = plan.roof.at.count, u = plan.urn
  write('count', [{ x: count.x, y: count.y, s: facts.need.big, px: count.px }, ...(facts.need.small ? [{ ...count.small, s: facts.need.small, px: 13, lite: true }] : [])])
  const uy = plan.phone ? u.y + 24 : u.y + u.h + 21, uc = plan.phone ? INK : CHALK
  write('week', [{ x: u.x + 12, y: uy, s: 'Weekly limit', px: 14, c: uc }, ...(wk ? [{ x: u.x + 12 + measure('Weekly limit', 14) + 6, y: uy, s: wk.pace, px: 13, c: uc, lite: true }] : [])])

  placeLift()
  for (const [key, it] of drawn) {
    if (seen.has(key)) continue
    drop(it.g)
    it.g.remove()
    drawn.delete(key)
  }
}
// The desk that somebody is leaving, as rooms.picture() reads a person: he is up, his coffee is cold, nothing else is his.
const NOBODY = { look: 'waiting', mins: 10, pct: null, wrap: false, unread: 0, agents: 0, helpers: 0, waits: null, busiest: false }
const f3 = (n) => +n.toFixed(3)
const hose = (tube) => {
  const d = 'M' + tube.map(([x, y]) => `${f(x)},${f(y)}`).join('L')
  return line(d, 11.6) + line(d, 9, CHALK) + `<g transform="translate(-1.6 -1.8)">${line(d, 1, DUSK)}</g>`
}

// The lift's car, with its floor at ride.y. On the phone it is there only while it has something to do.
function placeLift(ms = 0) {
  const { plan } = last, { w, h } = carOf(plan), y = ride?.y ?? plan.levels.f0.y, x = plan.cx - w / 2, was = drawn.get('lift')
  const from = ms && was ? new DOMMatrix(getComputedStyle(was.g).transform).f : null // where it is now, also half way
  const rider = ride?.svg ? `<svg width="${w}" height="${h}">${at(w / 2 + 9, h - 2, ride.svg, 0, Math.min(0.6, (h - 6) / 98))}</svg>` : ''
  const it = put('lift', 'lift', JSON.stringify([w, h, rider]), { transform: `translate(${f(x)} ${f(y - h)})` }, () => building.drawLift(w, h, Boolean(rider)) + rider)
  const shown = plan.phone && typeof ride?.svg !== 'string' ? 'hidden' : 'visible'
  if (it.g.getAttribute('visibility') !== shown) it.g.setAttribute('visibility', shown)
  if (from === null) return
  it.run?.cancel()
  it.run = it.g.animate([from, y - h].map((v) => ({ transform: `translate(${f(x)}px,${f(v)}px)` })), { duration: ms, easing: 'cubic-bezier(.45,0,.55,1)' })
}

// ---- one-off effects ----
const spotGroup = (id) => {
  const s = last?.plan.spots[id]
  if (!s) return null
  return drawn.get(s.kind === 'room' ? 'room:' + s.key : s.kind === 'cloud' ? 'cloud:' + s.key : s.kind === 'rest' ? 'rest:' + id : s.key === 'more' ? 'line:more' : 'line:' + id)?.g ?? null
}
// Somebody gets a message, and jumps; or sends one, and only bends to the basket. Nothing for somebody on the way.
export function flinch(id, sends) {
  if (!last || still.matches || away.has(id)) return
  if (sends) return jump(spotGroup(id), [[120, 'translate(0,2px)'], [140, 'translate(0,-3px)']])
  const kind = last.plan.spots[id]?.kind, list = [[80, 'translate(0,3px)'], [120, 'translate(0,-8px)'], [90, 'translate(0,-4px)'], [70, 'translate(0,1px)']]
  if (kind === 'line') return poses(spotGroup(id), list)
  if (kind === 'room') { // the face with it, as long as the jump
    const again = () => paint(last.facts, last.plan, last)
    clearTimeout(jolted.get(id))
    jolted.set(id, setTimeout(() => { jolted.delete(id); again() }, 360))
    again()
  }
  jump(spotGroup(id), list)
}
// the note that comes out of the basket, or out of a cloud's tube: who it is from, and the sender's own summary.
// It lies over the desk, below the face of whoever reads it; in a low room it is one line, and no wider than the room.
const notes = new Map() // id -> how to take its note away
export function note(id, from, text) {
  if (!last) return
  const { plan } = last, room = plan.rooms.find((r) => r.id === id), cloud = !room && plan.clouds.find((c) => c.key === plan.spots[id]?.key)
  if (!room && !cloud) return
  notes.get(id)?.()
  const low = room && room.h < 80, tall = low ? 19 : 36, sender = cut('from ' + from, low ? room.w - 26 : 242, 12, true), after = low ? measure(sender, 12, true) + 8 : 0
  const says = text && (!low || room.w - 26 - after > 24) ? text : '' // beside a long name one line has no room for the summary: the log has it
  const wide = Math.min(low ? room.w - 8 : 260, Math.max(says ? after + measure(says, 13) : 0, measure(sender, 12, true)) + 18), out = room ? room.s : cloud.right // out: it rolls out to the right
  const mouth = room ? room.pipeX + (out ? 14 : -14) : cloud.right ? cloud.x + 6 : cloud.x + cloud.w - 6, [from0, to0] = low ? [room.x + 4, room.x + room.w - 4] : [6, plan.w - 6]
  const x = Math.max(from0, Math.min(to0 - wide, out ? mouth : mouth - wide)), y = room ? room.floor - (low ? 21 : 33) : cloud.y + (drawn.get('cloud:' + cloud.key)?.marks.belly.y ?? 60) - 50
  const g = node('g', layer.notes, { transform: `translate(${f(x)} ${f(y)})` }), sheet = node('g', g)
  seed('note')
  sheet.innerHTML = slip(wonk(0, 0, wide, tall, 1.6), CHALK, 2, 1.4, 1.5)
  const words = [[9, low ? 14 : says ? 15 : 22, sender, 12, 1], ...(says ? [[9 + after, low ? 14 : 29, cut(says, wide - 18 - after, 13), 13, 0]] : [])]
  for (const [tx, ty, s, px, lite] of words) node('text', sheet, { x: tx, y: ty, 'font-size': px, fill: INK, class: lite ? 'lite' : '' }).textContent = s
  const shut = out ? 'inset(-4px 100% -4px -4px)' : 'inset(-4px -4px -4px 100%)', open = 'inset(-4px -6px -4px -4px)'
  if (!still.matches) { // the roll runs ahead of the sheet and is gone when it is flat
    const roll = node('g', g)
    roll.innerHTML = slip(`M-5,-3L4,-4L5,${tall + 3}L-4,${tall + 4}Z`, CHALK, 1, 0.6, 1.5) + line('M1,0V' + tall, 0.9)
    sheet.animate([{ clipPath: shut }, { clipPath: open }], { duration: 260, easing: 'steps(5)' })
    roll.animate([out ? 0 : wide, out ? wide : 0].map((v) => ({ transform: `translate(${v}px,0px)` })), { duration: 260, easing: 'steps(5)' }).onfinish = () => roll.remove()
  }
  const end = () => {
    clearTimeout(timer)
    g.remove()
    if (notes.get(id) === end) notes.delete(id)
  }
  const timer = setTimeout(() => {
    if (still.matches) return end()
    sheet.animate([{ clipPath: open }, { clipPath: shut }], { duration: 160, easing: 'steps(3)', fill: 'forwards' }).onfinish = end
  }, 3850)
  notes.set(id, end)
}
export function machine(next) {
  mood = next
  if (last) put('landing', 'machine', JSON.stringify([mood, last.facts.log.total]), JSON.parse(drawn.get('machine').place), () => building.drawMachine(mood, last.facts.log.total, last.plan.machine.w, last.plan.machine.h))
}
export function lift(y, svg = ride?.svg ?? '', ms = 0) {
  ride = { y, svg }
  if (!ms) drawn.get('lift')?.run?.cancel()
  if (last) placeLift(ms)
}
export function ring(id) {
  spotGroup(id)?.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' })
}
export function lightsOut(on, time) {
  for (const end of [...notes.values()]) end()
  const live = on && time && !layer.dark.firstChild && !still.matches // not when the dark page is drawn again, and not over a building nobody has told us about yet
  drop(layer.dark)
  layer.dark.innerHTML = on ? building.drawLightsOut(last.plan, headsOf(last), time) : ''
  if (on) adopt(layer.dark)
  if (!live) return
  const part = (name) => layer.dark.querySelector(`[data-${name}]`), held = (e, list) => { // [ms, what it looks like], one after another
    const all = list.reduce((sum, [ms]) => sum + ms, 0)
    let t = 0
    e?.animate([...list.map(([ms, k]) => ({ ...k, offset: (t += ms) && (t - ms) / all, easing: 'steps(1)' })), { ...list.at(-1)[1], offset: 1 }], { duration: all })
  }
  const yes = { opacity: 1 }, no = { opacity: 0 }, up = (y) => ({ opacity: 1, transform: `translate(0,${y}px)` })
  held(part('dark'), [[80, yes], [60, no], [90, yes], [50, no]]) // the light goes in two goes
  ;[...part('eyes')?.children ?? []].forEach((e, i) => held(e, [[600 + 40 * i, no]])) // then pair by pair
  held(part('sign'), [[1000, no], [80, up(-40)], [70, up(-14)], [80, up(0)], [90, up(-4)]])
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
