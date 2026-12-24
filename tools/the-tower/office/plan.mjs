// Where everybody and everything is. Pure: it imports nothing and touches no page.
//
//   settle(book, facts, size, now, wait)   who has which room, face and cloud place: what is remembered
//   layout(book, facts, size, measure)     the same in pixels: every position on the page
//   mailRoute, walkRoute                   the lines a canister runs on and a person walks
//
// Everything with a w gives its left edge as x. A spot's x, and a room's pipeX, are where feet stand and pipes hang.
// A room is f (floor from the top), s (0 left of the shaft, 1 right) and c (place counted outward from the shaft).

const PHONE = 1150 // under this width the phone's layout is used
const LADDER = [[1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4]] // rooms a side x floors; each keeps every room of the one before
const SLAB = 34
const FIXED = 64 + 110 + SLAB + 108 + SLAB // a laptop page less its floors
const NARROWEST = 126 // a room
const THINNEST = 280 // a window: a browser can say 0 for a moment while it is resized
const CLOUD_PLACES = 8
const PHONE_REST = 104 // the break room on the phone: the words over it, then the heads
const PHONE_LOG = 492 // the phone's list: all twelve messages, and a second line for two of them

const clamp = (lo, x, hi) => Math.min(hi, Math.max(lo, x))
const sum = (list) => list.reduce((a, b) => a + b, 0)
const hash = (s) => {
  let h = 7
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483647
  return h
}

// The parts of the building that depend on the window's width alone.
function frame(size) {
  const w = Math.max(THINNEST, size.w), phone = w < PHONE, cx = w / 2
  if (phone) {
    const room = Math.min(219, (w - 16 - 44) / 2)
    return { phone, cx, shaftW: 44, side: room, most: 1 }
  }
  const sky = Math.round(clamp(170, 0.164 * w, 300)), side = (w - 2 * sky - 92) / 2
  return { phone, cx, shaftW: 92, side, sky, most: clamp(1, Math.floor(side / NARROWEST), 3) }
}
// the lowest rung with at least n rooms, never lower than `from`. The phone's ladder and the laptop's do not mix.
function rungFor(n, size, from = null) {
  const { phone, most } = frame(size)
  if (from && (phone ? from[0] > 1 : from[0] === 1 && from[1] > 2)) from = null
  if (phone) return [1, Math.max(1, Math.ceil(n / 2), from?.[1] ?? 0)]
  const rungs = LADDER.filter(([c]) => c <= most)
  let [c, F] = rungs.find(([c, F]) => 2 * c * F >= n && (!from || (c >= Math.min(from[0], most) && F >= from[1]))) ?? rungs.at(-1)
  while (2 * c * F < n || F < (from?.[1] ?? 0)) F++
  return [c, F]
}
// every room of a rung in the order they are dealt: top floor first, next to the shaft first, left before right
const roomsOf = ([C, F]) => {
  const out = []
  for (let f = 0; f < F; f++) for (let c = 0; c < C; c++) for (const s of [0, 1]) out.push({ key: `r:${f}:${s}:${c}`, f, s, c })
  return out
}

// ---- the book ----
export const newBook = () => ({ v: 1, rung: null, rooms: {}, rest: [null, null, null, null], faces: {}, sky: {} })
export const bookText = (book) => JSON.stringify(book)
export function readBook(text) {
  try {
    const b = JSON.parse(text)
    if (b?.v === 1 && b.rooms && b.faces && b.sky && Array.isArray(b.rest)) return b
  } catch { /* never saved, or not ours: a fresh deal */ }
  return newBook()
}

const needsRoom = (p) => p.look === 'busy' || p.look === 'waiting' || p.look === 'unknown' || p.talked || p.wrap || p.waits || p.agents + p.helpers > 0

const sizeOf = ([C, F]) => 2 * C * F

// The book after these facts. Everybody and every cloud keeps what it has; only the new ones are given something.
//
//   rooms  a room is kept until its session closes. A free one is taken in the order of roomsOf. A lower rung has to be
//          enough for `wait` ms before the building shrinks, and then only people whose room is gone move.
//   low    since when a lower rung is enough, and the most rooms needed since then
//   bare   since when nobody is open. The board says that too while it starts, so the rooms are held for a while.
export function settle(book, facts, size, now, wait = 300000) {
  const open = new Set(facts.people.map((p) => p.id)), next = newBook()
  const bare = open.size ? null : book.bare ?? now
  if (bare && Object.keys(book.rooms).length && now - bare < wait) return { ...book, bare, sky: facts.sky.length ? placeSky(book, facts) : book.sky }

  const fresh = !Object.keys(book.rooms).length
  for (const [key, id] of Object.entries(book.rooms)) if (open.has(id)) next.rooms[key] = id
  next.rest = book.rest.map((id) => (open.has(id) ? id : null))
  const homeless = []
  for (const p of facts.people) {
    if (Object.values(next.rooms).includes(p.id)) continue
    const seat = next.rest.indexOf(p.id)
    if (!needsRoom(p)) {
      if (seat > -1) continue
      const free = next.rest.indexOf(null)
      if (free > -1) { next.rest[free] = p.id; continue }
    }
    if (seat > -1) next.rest[seat] = null
    homeless.push(p.id)
  }

  const need = Object.keys(next.rooms).length + homeless.length, enough = rungFor(need, size)
  next.rung = rungFor(need, size, book.rung)
  if (sizeOf(enough) < sizeOf(next.rung)) {
    next.low = { at: book.low?.at ?? now, most: Math.max(need, book.low?.most ?? 0) }
    if (now - next.low.at >= wait) {
      next.rung = rungFor(next.low.most, size)
      if (sizeOf(enough) < sizeOf(next.rung)) next.low = { at: now, most: need }
      else delete next.low
    }
  }
  const rooms = roomsOf(next.rung), there = new Set(rooms.map((r) => r.key)), first = () => rooms.find((r) => !next.rooms[r.key]).key
  const gone = Object.keys(next.rooms).filter((key) => !there.has(key))
  homeless.unshift(...gone.map((key) => next.rooms[key])) // they were here before the new ones
  for (const key of gone) delete next.rooms[key]
  const star = fresh && facts.people.find((p) => p.busiest && homeless.includes(p.id))
  if (star) { // a fresh deal: the busiest gets the middle floor, next to the shaft
    next.rooms[`r:${(next.rung[1] - 1) >> 1}:1:0`] = star.id
    homeless.splice(homeless.indexOf(star.id), 1)
  }
  for (const id of homeless) next.rooms[first()] = id

  const taken = new Set()
  for (const p of facts.people) if (p.id in book.faces) taken.add((next.faces[p.id] = book.faces[p.id]))
  for (const p of facts.people) {
    if (p.id in next.faces) continue
    let n = hash(p.id) % 24
    for (let k = 0; k < 24 && taken.has(n); k++) n = (n + 1) % 24
    taken.add((next.faces[p.id] = n))
  }

  next.sky = placeSky(book, facts)
  return next
}
// the clouds' part of it: picture -> place
function placeSky(book, facts) {
  const sky = {}, high = facts.sky.length > 6 ? CLOUD_PLACES : CLOUD_PLACES - 2
  for (const c of facts.sky) if (book.sky[c.key] < high) sky[c.key] = book.sky[c.key]
  const at = (place) => Object.keys(sky).find((key) => sky[key] === place)
  for (const c of facts.sky) {
    if (c.key in sky) continue
    let place = 0
    while (at(place)) place++
    sky[c.key] = place
  }
  // the ones that ask him change places with whoever is at the top, beside his window
  const ask = new Set(facts.sky.filter((c) => c.kind === 'asksYou').map((c) => c.key))
  for (const key of ask) {
    if (sky[key] < Math.max(2, ask.size)) continue
    let place = 0
    while (ask.has(at(place))) place++
    const other = at(place)
    if (other) sky[other] = sky[key]
    sky[key] = place
  }
  return sky
}

// ---- the line at his door: "The queue rule" ----
const BUNCH = 72
function queue(people, x, w, measure) {
  const need = people.map((p) => Math.max(64, measure(p.name, 13) + 10))
  let k = need.length, room = w
  if (sum(need) > w) {
    room = w - BUNCH
    k = 0
    while (sum(need.slice(0, k + 1)) <= room) k++
    k = Math.max(1, k) // a name wider than the line itself is cut short by the stage
  }
  const spare = k ? (room - sum(need.slice(0, k))) / k : 0
  const wide = need.slice(0, k).map((n) => Math.min(150, n + spare))
  const places = wide.map((pw, i) => ({ id: people[i].id, x: x + sum(wide.slice(0, i)), w: pw }))
  const rest = people.slice(k)
  return { places, scale: Math.min(0.96, ...wide.map((pw) => pw / 92)), more: rest.length ? { ids: rest.map((p) => p.id), x: x + sum(wide), w: BUNCH } : null }
}

// ---- lines made of points ----
// Through these corners, each one rounded, as points at most 6 px apart.
function curve(corners, r = 12) {
  const out = [corners[0]]
  const go = (x, y) => {
    const [px, py] = out.at(-1), n = Math.ceil(Math.hypot(x - px, y - py) / 6)
    for (let i = 1; i <= n; i++) out.push([px + ((x - px) * i) / n, py + ((y - py) * i) / n])
  }
  for (let i = 1; i < corners.length; i++) {
    const [ax, ay] = corners[i - 1], [bx, by] = corners[i], c = corners[i + 1]
    if (!c) { go(bx, by); break }
    const la = Math.hypot(bx - ax, by - ay), lc = Math.hypot(c[0] - bx, c[1] - by), k = Math.min(r, la / 2, lc / 2)
    if (!k) continue
    const p = [bx - ((bx - ax) / la) * k, by - ((by - ay) / la) * k], q = [bx + ((c[0] - bx) / lc) * k, by + ((c[1] - by) / lc) * k]
    go(...p)
    bend([p, [bx, by], q], out)
  }
  return out
}
// a curve with one or two handles, as points at most 6 px apart, added to `out`
function bend(pts, out = [pts[0]]) {
  const long = sum(pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))), n = Math.max(2, Math.ceil(long / 5))
  for (let i = 1; i <= n; i++) {
    let q = pts
    while (q.length > 1) q = q.slice(1).map((p, j) => [q[j][0] + ((p[0] - q[j][0]) * i) / n, q[j][1] + ((p[1] - q[j][1]) * i) / n])
    out.push(q[0])
  }
  return out
}

// ---- the plan ----
export function layout(book, facts, size, measure) {
  const { phone, cx, shaftW, side, sky } = frame(size), [C, F] = book.rung, w = Math.max(THINNEST, size.w)
  const rw = side / C, tw = side * 2 + shaftW, tx = cx - tw / 2
  const fh = phone ? 118 : clamp(95, (size.h - FIXED) / F, 180), ih = fh - SLAB
  const scale = Math.min(rw / 200, ih / 101, 1.45)
  const cloudRows = [...new Set(facts.sky.map((c) => book.sky[c.key] >> 1))].sort(), rowsOfClouds = cloudRows.length // the phone leaves out an empty row
  const cloudsH = phone && rowsOfClouds ? 24 + 150 * rowsOfClouds : 0
  const h = phone ? 104 + 144 + 118 * F + PHONE_REST + SLAB + cloudsH + 194 + PHONE_LOG + 170 : Math.max(size.h, FIXED + F * fh)
  const top = phone ? 0 : h - FIXED - F * fh // sky above a low building
  const roofH = phone ? 104 : 64, floorsY = top + roofH + 110 + SLAB, groundY = floorsY + F * fh
  const shaft = { x: cx - shaftW / 2, w: shaftW }
  const box = (x, y, bw, bh) => ({ x, y, w: bw, h: bh })

  // his floor
  const landY = top + roofH, officeW = phone ? 64 : 270, doorW = phone ? 50 : 74, gap = phone ? 8 : 14
  const office = box(tx, landY, officeW, 110), landing = box(tx + officeW, landY, tw - officeW, 110)
  const door = { x: tx + officeW + gap, w: doorW }, lineX = phone ? tx + officeW + doorW + 16 : door.x + doorW + gap
  const waiting = facts.people.filter((p) => p.look === 'waiting').sort((a, b) => a.since - b.since || a.name.localeCompare(b.name))
  const line = queue(waiting, lineX, tx + tw - 10 - lineX, measure) // up to the thin line inside the frame

  // the rooms. The book may hold a room for somebody who is not in these facts (settle, `bare`).
  const open = new Set(facts.people.map((p) => p.id)), here = (id) => (open.has(id) ? id : null)
  const levels = { landing: { y: landY + 110, scale: line.scale, pipeY: null } }
  for (let i = 0; i < F; i++) levels['f' + i] = { y: floorsY + i * fh + ih, scale, pipeY: floorsY + i * fh + 10 }
  const rooms = roomsOf([C, F]).map((r) => {
    const x = r.s ? shaft.x + shaft.w + r.c * rw : shaft.x - (r.c + 1) * rw, y = floorsY + r.f * fh
    return { ...r, x, y, w: rw, h: ih, floor: y + ih, pipeX: r.s ? x + 25 * scale : x + rw - 25 * scale, id: here(book.rooms[r.key]) }
  })

  // the ground floor; on the phone the break room is one more floor, and the clouds come between it and the mail room
  const deskY = phone ? groundY + PHONE_REST + SLAB + cloudsH : groundY
  levels.ground = { y: groundY + (phone ? PHONE_REST : 108), scale: phone ? 0.78 : 0.84, pipeY: null }
  const urn = phone ? box(tx, deskY + 194 + PHONE_LOG, tw, 170) : box(w - 4 - 289, groundY, 289, 108)
  const rest = phone ? box(tx, groundY, tw, PHONE_REST) : box(shaft.x + shaft.w, groundY, urn.x - 4 - shaft.x - shaft.w, 108)
  const machine = phone ? box(cx - 80, deskY + 8, 160, 136) : box(shaft.x - 2 - 160, h - 3 - 136, 160, 136)
  const mail = phone ? box(tx, deskY, tw, 194 + PHONE_LOG) : box(4, groundY, shaft.x - 4, 108)
  const log = phone ? box(tx + 8, deskY + 182, tw - 16, PHONE_LOG) : box(18, groundY + 6, machine.x - 12 - 18, 96)
  const seatW = phone ? side / 2 : rest.w / 4
  const chairs = book.rest.map((id, i) => ({ id: here(id), x: phone && i > 1 ? shaft.x + shaft.w + (i - 2) * seatW : rest.x + i * seatW, w: seatW }))

  // the tubes: both risers run from the top ceiling pipe down into the machine
  const risers = phone ? [cx - 13, cx + 13] : [shaft.x + 11, shaft.x + shaft.w - 11]
  const crossY = phone ? machine.y + 20 : groundY + 126
  const plan = {
    shape: `${C}x${F}${phone ? '+' + rowsOfClouds : ''}@${size.w}x${size.h}`, w, h, phone, scale, cx,
    shaft, risers, crossY, levels, roof: null, office, landing, rest, mail, log, machine, urn, door, rooms, line, chairs,
    clouds: [], spots: {}, faces: { ...book.faces },
  }
  plan.trunks = [0, 1].map((s) => curve(trunk(plan, s, levels.f0.pipeY)))

  // the sky: two columns beside the building, or on the phone two a row under it
  const high = facts.sky.length > 6 ? 4 : 3, rowH = phone ? 150 : groundY / high, ch = Math.min(196, rowH), cw = phone ? rw - 5 : sky - 14
  plan.clouds = facts.sky.map((c) => {
    const place = book.sky[c.key], right = place % 2 === 1, row = phone ? cloudRows.indexOf(place >> 1) : place >> 1
    const x = phone ? (right ? tx + tw + 4 - cw : tx - 4) : right ? w - 4 - cw : 4
    const y = phone ? groundY + PHONE_REST + SLAB + 14 + row * 150 : row * rowH + (rowH - ch) / 2
    const from = [right ? x + 8 : x + cw - 8, y + ch - 42], out = right ? -1 : 1 // out: towards the building
    let tube = null
    if (c.owners.length) {
      if (phone) {
        const rx = risers[+right]
        tube = bend([from, [from[0] + out * 8, from[1] + 2], [rx, from[1] + 4], [rx, from[1] + 28]])
      } else {
        const f = clamp(0, Math.round((from[1] - floorsY - 40) / fh), F - 1), wall = right ? tx + tw : tx, py = levels['f' + f].pipeY
        tube = bend([from, [from[0] + out * 30, from[1] + 6], [wall - out * 26, py], [wall + out * 14, py]])
      }
    }
    return { key: c.key, place, right, x, y, w: cw, h: ch, tube }
  })

  plan.roof = roofOf({ phone, tx, tw, top, roofH, away: facts.away, big: facts.need.big }, measure)

  // where everybody is. The seat is where drawRoom puts the chair, counted in from the end away from the shaft.
  const seat = Math.max(53, 52 + (rw / scale - 200) * 0.3) * scale
  for (const r of rooms) if (r.id) plan.spots[r.id] = { kind: 'room', level: 'f' + r.f, x: r.s ? r.x + r.w - seat : r.x + seat, key: r.key }
  chairs.forEach((c, i) => { if (c.id) plan.spots[c.id] = { kind: 'rest', level: 'ground', x: c.x + c.w / 2, key: 'rest:' + i } })
  for (const p of line.places) plan.spots[p.id] = { kind: 'line', level: 'landing', x: p.x + p.w / 2, key: 'line' }
  for (const id of line.more?.ids ?? []) plan.spots[id] = { kind: 'line', level: 'landing', x: line.more.x + line.more.w / 2, key: 'more' }
  plan.clouds.forEach((c, i) => {
    plan.faces[c.key] = hash(c.key) % 24
    for (const id of facts.sky[i].ids) plan.spots[id] = { kind: 'cloud', level: 'sky', x: c.x + c.w / 2, key: c.key }
  })
  return plan
}

// What stands on the roof. count.px is the size its words are printed at.
function roofOf({ phone, tx, tw, top, roofH, away, big }, measure) {
  const roof = { x: tx, y: top, w: tw, h: roofH }, right = tx + tw, B = 124 // the button: as wide as its longest words, "Asking the cloud"
  if (phone) {
    const x = tx + 138, room = right - 48 - x, px = Math.max(20, Math.min(28, Math.floor((28 * room) / measure(big, 28)))) // the longest words are smaller, so that they stop short of the man
    return { ...roof, at: {
      button: { x: tx + 8, y: 8, w: B, h: 28 }, said: away ? { x: tx + 8, y: 6, w: tw - 16, h: 34 } : { x: tx + 8 + B + 14, y: 6, w: tw - B - 30, h: 34 },
      sign: { x: tx + 12, y: 88, px: 14 }, count: { x, y: 74, w: room, px, small: { x: x + 1, y: 90 } }, man: { x: right - 22, y: 100, scale: 0.55 },
    } }
  }
  const man = { x: right - 34, y: top + 60, scale: 0.6 }, button = { x: man.x - 36 - B, y: top + 18, w: B, h: 28 }
  const saidX = button.x - 14 - 215, countX = tx + 26 + 178, sign = { x: tx + 26, y: top + 48, px: 20 }
  const fits = saidX - 14 - countX >= measure(big, 34) // a narrow window: the count goes over the words
  if (fits) return { ...roof, at: { sign, count: { x: countX, y: top + 40, w: saidX - 14 - countX, px: 34, small: { x: countX + 1, y: top + 56 } }, said: { x: saidX, y: top + 15, w: 215, h: 34 }, button, man } }
  const x = tx + 26 + 126
  return { ...roof, at: { sign: { ...sign, px: 14 }, count: { x, y: top + 26, w: button.x - 14 - x, px: 24, small: { x: x + measure(big, 24) + 10, y: top + 26 } }, said: { x, y: top + 30, w: button.x - 14 - x, h: 34 }, button, man } }
}

// ---- the lines ----
// one riser, from a height on it down into the machine
function trunk(plan, s, from) {
  const x = plan.risers[s], inside = [plan.cx - 80, plan.crossY]
  if (plan.phone) return [[x, from], [x, plan.crossY]]
  return s ? [[x, from], [x, plan.crossY], inside] : [[x, from], [x, plan.crossY - 55], [plan.cx - 80, plan.crossY - 55]]
}
// from somebody's basket, or cloud, to the machine
function pipeOf(plan, id) {
  const room = plan.rooms.find((r) => r.id === id)
  if (room) {
    const { scale, pipeY } = plan.levels['f' + room.f]
    return curve([[room.pipeX, room.floor - 44 * scale], [room.pipeX, pipeY], ...trunk(plan, room.s, pipeY)])
  }
  const spot = plan.spots[id], cloud = spot?.kind === 'cloud' && plan.clouds.find((c) => c.key === spot.key)
  if (!cloud?.tube) return []
  const end = cloud.tube.at(-1)
  return [...cloud.tube, ...curve([end, ...trunk(plan, +cloud.right, end[1])]).slice(1)]
}
// `up` runs from the sender's basket into the machine, `down` from the machine to the receiver's basket
export const mailRoute = (plan, from, to) => ({ up: pipeOf(plan, from), down: pipeOf(plan, to).reverse() })

export function walkRoute(plan, a, b) {
  if (a.level === b.level) return a.x === b.x ? [] : [{ how: 'walk', level: a.level, x0: a.x, x1: b.x }]
  return [
    { how: 'walk', level: a.level, x0: a.x, x1: plan.cx },
    { how: 'lift', from: a.level, to: b.level },
    { how: 'walk', level: b.level, x0: plan.cx, x1: b.x },
  ].filter((leg) => leg.how === 'lift' || leg.x0 !== leg.x1)
}
