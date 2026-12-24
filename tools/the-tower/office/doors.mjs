// The html layer over the picture: a spot for each person, the message log, the buttons, the card. It writes names,
// states and summaries with textContent and nothing else. The picture is hidden from screen readers; the spots carry
// the board's own labels.
//
//   mount(html, { demo, sound, ring })        ring(id) shows on the picture that a press has landed
//   paint(facts, plan, cardOf, linkOf)        cardOf(ids) gives a card's lines; linkOf(id) a cloud's page, if it has one
//   say(text)  lightRow(id)  off(on)          a note to him; the log row that is lit, or null; no layer while the lights are out
//
// What he can do. Rest the pointer on somebody: their card, gone again when the pointer leaves. Click, tap or Tab: the
// card stays, and can be pressed, until Escape or a press elsewhere; for a finger, also a tap on the card's plain part.
// Double-click or Enter: go there. On a folded cloud or the bunch at the end of the line, Enter goes to the first name
// in the card.
let root, ring, demo, sound
let facts = null, plan = null, cardOf = () => [], linkOf = () => null
let lit = null
const parts = {}, spots = new Map(), rows = new Map()

function el(tag, attrs = {}, parent = root) {
  const e = document.createElement(tag)
  for (const k in attrs) e.setAttribute(k, attrs[k])
  parent.append(e)
  return e
}
const put = (e, { x, y, w, h }) => Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' })
const text = (e, s) => { if (e.textContent !== s) e.textContent = s }

export function mount(html, o) {
  root = html
  ;({ demo, sound, ring } = o)
  parts.people = el('div', { id: 'people' }) // first, so that Tab from the top reaches whoever is at the door
  parts.sign = el('a', { id: 'sign', href: '/', 'aria-label': 'To The Tower, the board of lamps' })
  parts.sign.textContent = 'To The Tower' // in the sky over the sign, whose own words are drawn
  parts.look = el('button', { class: 'do', type: 'button' })
  parts.said = el('p', { id: 'said', role: 'status' })
  parts.log = el('ol', { id: 'log', 'aria-label': 'The latest messages', tabindex: '0' })
  parts.none = el('p', { id: 'none' })
  parts.none.textContent = 'None yet.'
  parts.slab = el('div', { id: 'today' })
  parts.today = el('span', {}, parts.slab)
  parts.more = el('button', { class: 'small', type: 'button' }, parts.slab)
  parts.sound = el('button', { class: 'small', id: 'sound', type: 'button' }, parts.slab)
  parts.card = el('div', { id: 'card' })
  parts.paper = parts.card.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'svg'))
  parts.paper.setAttribute('aria-hidden', 'true')
  parts.in = el('div', { class: 'in' }, parts.card)
  parts.note = el('p', { id: 'note', role: 'status' })

  parts.look.addEventListener('click', lookNow)
  parts.log.addEventListener('scroll', moreRows, { passive: true })
  parts.more.addEventListener('click', () => {
    const { log } = parts, next = rowsBelow().find((li) => li.offsetTop > log.scrollTop + 5)
    log.scrollTo({ top: next ? next.offsetTop - 4 : 0 })
  })
  parts.sound.addEventListener('click', () => {
    if (sound.toggle()) sound.play('canister') // so that he hears what he turned on
    soundWords()
  })
  parts.note.addEventListener('click', () => say(''))
  soundWords()
  listen()
}

// ---- the picture has changed ----
export function paint(nextFacts, nextPlan, nextCard, nextLink = linkOf) {
  facts = nextFacts; plan = nextPlan; cardOf = nextCard; linkOf = nextLink
  const { sign, count, said, button } = plan.roof.at
  put(parts.sign, { x: sign.x - 8, y: sign.y - sign.px - 22, w: Math.min(190, count.x - sign.x), h: sign.px + 30 })
  put(parts.look, button)
  parts.look.hidden = !facts.look.show
  parts.look.disabled = facts.look.busy || asking
  text(parts.look, facts.look.button)
  put(parts.said, said)
  text(parts.said, facts.look.words)
  paintSpots()
  paintLog()
  // a note to him lands on his own desk; the phone has no room there, and shows it at the foot of the window
  parts.note.classList.toggle('foot', plan.phone)
  Object.assign(parts.note.style, plan.phone ? { left: '', top: '', width: '' } : { left: plan.office.x + 14 + 'px', top: plan.office.y + 12 + 'px', width: plan.office.w - 34 + 'px' })
  refresh()
}

// A spot for each person: the line first, then the rooms, the break room, the clouds, the urn. A key is a session's id,
// a picture's key, `more` (the bunch) or `week`. `room:<id>` is the dark room of somebody in line: for the pointer only.
function paintSpots() {
  const { landing, line, rest } = plan, SLAB = 34, want = []
  const add = (key, ids, box, label) => want.push({ key, ids, box, label })
  const by = new Map(facts.people.map((p) => [p.id, p])), name = (id) => by.get(id)?.name
  for (const p of line.places) add(p.id, [p.id], { x: p.x, y: landing.y, w: p.w, h: landing.h + SLAB }, by.get(p.id)?.label)
  if (line.more) add('more', line.more.ids, { x: line.more.x, y: landing.y, w: line.more.w, h: landing.h + SLAB }, `${line.more.ids.length} more in line: ${line.more.ids.map(name).join(', ')}`)
  const places = new Set(want.flatMap((s) => s.ids))
  for (const r of plan.rooms) if (r.id) add(places.has(r.id) ? 'room:' + r.id : r.id, [r.id], { x: r.x, y: r.y, w: r.w, h: r.h + SLAB }, by.get(r.id)?.label)
  for (const c of plan.chairs) if (c.id && !places.has(c.id)) add(c.id, [c.id], { x: c.x, y: rest.y, w: c.w, h: rest.h + SLAB }, by.get(c.id)?.label)
  plan.clouds.forEach((c, i) => add(c.key, facts.sky[i].ids, c, facts.sky[i].label))
  if (facts.week) add('week', ['week'], plan.urn, facts.week.label)

  const keys = new Set(want.map((s) => s.key)), had = document.activeElement
  for (const [key, s] of spots) if (!keys.has(key)) { s.e.remove(); spots.delete(key) }
  let next = parts.people.firstElementChild
  for (const { key, ids, box, label } of want) {
    let s = spots.get(key)
    if (!s) {
      const e = key.startsWith('room:') ? el('div', { class: 'spot' }, parts.people) : el('button', { class: 'spot', type: 'button' }, parts.people)
      e.dataset.key = key
      spots.set(key, (s = { e }))
    }
    if (s.e === next) next = next.nextElementSibling
    else parts.people.insertBefore(s.e, next) // the order of Tab is the order in the page
    s.ids = ids
    const place = [box.x, box.y, box.w, box.h].map((n) => n.toFixed(1)).join()
    if (s.place !== place) { s.place = place; s.box = { x: box.x, y: box.y, w: box.w, h: box.h }; put(s.e, box) }
    if (s.e.tagName === 'BUTTON' && s.e.getAttribute('aria-label') !== label) s.e.setAttribute('aria-label', label ?? '')
  }
  if (had !== document.activeElement && had?.isConnected) had.focus({ preventScroll: true }) // it was moved, and moving lets go of the keyboard
}

// ---- the log ----
// the rows that are not wholly on the paper: a long message takes a second line, so they are not all of one height
const rowsBelow = () => [...parts.log.children].filter((li) => li.offsetTop + li.offsetHeight - 4 > parts.log.scrollTop + parts.log.clientHeight)
function moreRows() {
  const { log, more } = parts, n = rowsBelow().length
  more.hidden = log.scrollHeight <= log.clientHeight
  text(more, n ? n + ' more' : 'back to the top')
}
function paintLog() {
  const { total, rows: list } = facts.log, { log, slab } = parts, { phone } = plan, atTop = log.scrollTop < 11, first = log.firstChild
  put(log, plan.log)
  log.classList.toggle('tall', phone || plan.log.w < 470) // where one line has no room for names, message, tag and time
  for (const [id, li] of rows) if (!list.some((m) => m.id === id)) { li.remove(); rows.delete(id) }
  let next = log.firstChild
  for (const m of list) {
    let li = rows.get(m.id)
    if (!li) {
      li = el('li', {}, log)
      for (const tag of ['b', 'span', 'i', 'time']) el(tag, tag === 'span' ? { class: 'lite' } : {}, li)
      rows.set(m.id, li)
    }
    if (li === next) next = next.nextSibling
    else log.insertBefore(li, next)
    const [names, words, tag, time] = li.children
    text(names, `${m.from} to ${m.to}`); text(words, m.text); text(tag, m.tag); text(time, m.time)
    tag.hidden = !m.tag
    li.toggleAttribute('data-lit', m.id === lit)
  }
  if (atTop && log.firstChild !== first) log.scrollTop = 0 // a new message shows itself; the browser would hold on to the row it was at. Where he has scrolled to, it stays
  parts.none.hidden = list.length > 0
  put(parts.none, { x: plan.log.x + 12, y: plan.log.y + 6, w: plan.log.w - 24, h: 20 })
  put(slab, { x: plan.log.x, y: phone ? plan.log.y - 28 : plan.mail.y + plan.mail.h + 5, w: plan.log.w, h: 24 })
  slab.classList.toggle('ink', phone)
  text(parts.today, total === 1 ? '1 message today' : `${total} messages today`)
  moreRows()
}
export function lightRow(id) {
  lit = id
  for (const [key, li] of rows) li.toggleAttribute('data-lit', key === lit)
}

function soundWords() {
  const on = sound.on()
  text(parts.sound, on ? 'Sound on' : 'Sound off')
  parts.sound.toggleAttribute('data-on', on)
}

// ---- the card ----
let held = null // the key of the spot whose card is open
let stays = false // it was opened by a click, a tap or a key: it takes the pointer and does not leave with it
let under = null // the spot under the pointer
let openTimer = 0, closeTimer = 0
const idsOf = (key) => (spots.get(key)?.ids ?? [])
const asksHim = (key) => facts.sky.some((c) => c.key === key && c.kind === 'asksYou') || facts.people.some((p) => p.look === 'waiting' && idsOf(key).includes(p.id))

function fillCard() {
  const ids = idsOf(held)
  if (!ids.length) return false
  let lines = cardOf(ids)
  if (!lines.length) return false
  const page = ids.length === 1 && stays ? linkOf(ids[0]) : null, names = ids.length > 1 && !stays, wide = window.innerWidth
  if (lines[0].t !== 'h3') lines = [{ t: 'h3', text: held === 'more' ? ids.length + ' more in line' : facts.sky.find((c) => c.key === held)?.name ?? '' }, ...lines]
  const key = JSON.stringify([held, lines, page, names, wide, window.innerHeight])
  if (fillCard.key === key) return true // the feed resends every second; the card is written again only when its words change
  const same = fillCard.key?.startsWith(JSON.stringify([held]).slice(0, -1)), had = parts.in.contains(document.activeElement) ? document.activeElement.dataset.id : null, top = parts.in.scrollTop
  fillCard.key = key
  parts.in.replaceChildren()
  parts.card.style.left = '0px' // where a wide card fits, while it is measured: over the edge a phone reports a larger window
  el('h3', {}, parts.in).textContent = lines[0].text
  if (names) el('p', { class: 'cap' }, parts.in).textContent = 'Click to keep this card open. Then press a name.'
  const body = el('div', { class: 'body' }, parts.in) // what goes into two columns when it is long
  let list = null
  const group = (tag) => (list?.localName === tag ? list : (list = el(tag, {}, body)))
  const press = (id, words, parent) => {
    const b = el('button', { type: 'button' }, parent)
    b.dataset.id = id
    b.textContent = words
    return b
  }
  for (const l of lines.slice(1)) {
    if (l.t === 'row') {
      const dl = group('dl')
      el('dt', {}, dl).textContent = l.label
      const dd = el('dd', {}, dl)
      for (const v of [].concat(l.values ?? l.text ?? [])) el('span', {}, dd).textContent = v
    } else if (l.t === 'item') {
      const li = el('li', {}, group('ul'))
      if (l.id) press(l.id, l.text, li)
      else el('span', {}, li).textContent = l.text
      if (l.small) el('small', {}, li).textContent = l.small
    } else {
      list = null
      if (l.t === 'gauge') {
        const g = el('div', { class: 'gauge' }, body), top_ = el('p', {}, g), bar = el('div', { class: 'bar' }, g)
        if (l.label) el('span', {}, top_).textContent = l.label
        top_.append(l.text ?? '')
        bar.toggleAttribute('data-over', l.pct >= 60)
        el('i', {}, bar).style.width = Math.min(100, Math.max(0, l.pct)).toFixed(1) + '%'
        el('b', {}, bar)
      } else {
        const e = l.t === 'h4' ? el('h4', {}, body) : el('p', { class: l.t }, body)
        if (l.id) press(l.id, l.text, e)
        else e.textContent = l.text
      }
    }
  }
  if (page && !parts.in.querySelector(`button[data-id="${CSS.escape(ids[0])}"]`)) press(ids[0], 'Open its page', el('p', { class: 'page' }, body))
  const { card } = parts
  card.toggleAttribute('data-taxi', asksHim(held))
  card.removeAttribute('data-wide')
  const tall = () => parts.in.scrollHeight > parts.in.clientHeight + 1
  if (tall() && window.innerWidth >= 760) card.setAttribute('data-wide', '')
  card.toggleAttribute('data-long', tall())
  if (same) parts.in.scrollTop = top
  if (had) (parts.in.querySelector(`button[data-id="${CSS.escape(had)}"]`) ?? spots.get(held)?.e)?.focus({ preventScroll: true })
  seat.last = null
  return true
}

// Beside a spot, or under or over it where there is no room beside. Always inside the window as it was scrolled when the
// card was opened (seat.from), and with a tail that points at the person. It is part of the page, so it scrolls along
// with whoever it is about, and new words do not bring it back.
function seat() {
  const { box } = spots.get(held), { card } = parts, w = card.offsetWidth, h = card.offsetHeight, GAP = 18
  const now = [held, w, h, spots.get(held).place, seat.from].join()
  if (seat.last === now) return
  seat.last = now
  const left = 8, right = document.documentElement.clientWidth - 10, top = seat.from + 8, foot = seat.from + window.innerHeight - 10
  const clamp = (lo, x, hi) => Math.max(lo, Math.min(x, hi)), at = plan.spots[idsOf(held)[0]]
  const px = held !== 'week' && at && at.x > box.x && at.x < box.x + box.w ? at.x : box.x + box.w / 2, py = box.y + Math.min(box.h * 0.45, 70)
  let x, y, side
  if (at?.kind === 'line' && box.y < plan.landing.y + 1 && box.y + box.h + GAP + h <= foot) side = 'top' // under the line, so that it hides nobody who waits
  else if (box.x + box.w + GAP + w <= right) side = 'left'
  else if (box.x - GAP - w >= left) side = 'right'
  else side = box.y + box.h + GAP + h <= foot ? 'top' : box.y - GAP - h >= top ? 'bottom' : ''
  if (side === 'left' || side === 'right') { x = side === 'left' ? box.x + box.w + GAP - 4 : box.x - GAP + 4 - w; y = clamp(top, py - Math.min(h * 0.35, 90), foot - h) }
  else { x = clamp(left, px - w / 2, right - w); y = side === 'bottom' ? box.y - GAP + 6 - h : side ? box.y + box.h + 15 : clamp(top, box.y + box.h + 8, foot - h) }
  Object.assign(card.style, { left: x.toFixed(1) + 'px', top: y.toFixed(1) + 'px', transformOrigin: `${(side === 'left' ? -14 : side === 'right' ? w + 14 : px - x).toFixed(1)}px ${(side === 'top' || !side ? -14 : side === 'bottom' ? h + 14 : py - y).toFixed(1)}px` })
  paperOf(w, h, side, side === 'left' || side === 'right' ? clamp(26, py - y, h - 26) : clamp(26, px - x, w - 26))
}
// The sheet the card is written on: a flat shape and an ink line that do not quite meet, ruled by the same tired
// draughtsman as everything else here, with its head in one color and its tail towards the person.
function paperOf(w, h, side, at) {
  const { paper } = parts, head = parts.in.querySelector('h3')?.offsetHeight ?? 0, T = 15
  const tail = {
    top: [[at - 9, 0], [at - 3, -T], [at + 10, 0]], right: [[w, at - 9], [w + T, at + 2], [w, at + 10]],
    bottom: [[at + 10, h], [at - 3, h + T], [at - 9, h]], left: [[0, at + 10], [-T, at + 2], [0, at - 9]],
  }
  const p = [[-1, 1], ...(side === 'top' ? tail.top : []), [w + 1.5, -1.5], ...(side === 'right' ? tail.right : []), [w - 1, h + 1], ...(side === 'bottom' ? tail.bottom : []), [1.5, h - 1], ...(side === 'left' ? tail.left : [])]
  const d = 'M' + p.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join('L') + 'Z'
  paper.replaceChildren()
  const draw = (attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); for (const k in attrs) e.setAttribute(k, attrs[k]); paper.append(e) }
  draw({ class: 'drop', d, transform: 'translate(4 5)' })
  draw({ class: 'sheet', d, transform: 'translate(1.4 1)' })
  draw({ class: 'head', d: `M1,2.4${side === 'top' ? tail.top.map((q) => 'L' + q).join('') : ''}L${w + 1.6},0L${w + 1},${head - 1.4}L.6,${head + 0.8}Z` })
  draw({ class: 'rule', d: `M0,${head + 1}L${w + 0.6},${head - 1.2}` })
  draw({ class: 'line', d })
}

function refresh() {
  if (!held) return
  if (!spots.has(held)) { // the same person, in another place now
    const other = held.startsWith('room:') ? held.slice(5) : 'room:' + held
    if (!spots.has(other)) return shut(true)
    held = other
  }
  if (!fillCard()) return shut(true)
  seat()
}
// A pointer that rests on somebody opens the card after a moment. Straight from one to the next, by a click, a tap or a
// key, it is there at once.
function hold(key, how) {
  clearTimeout(openTimer); clearTimeout(closeTimer)
  const { card } = parts, wasOpen = card.hasAttribute('data-open')
  const show = () => {
    if (!spots.has(key)) return
    if (held !== key) parts.in.scrollTop = 0
    held = key
    stays = how !== 'mouse'
    card.toggleAttribute('data-stays', stays)
    if (!fillCard()) return shut(true)
    card.toggleAttribute('data-instant', wasOpen || how === 'key')
    seat.from = window.scrollY
    seat()
    card.setAttribute('data-open', '')
  }
  if (wasOpen || how !== 'mouse') show()
  else openTimer = setTimeout(show, 140)
}
function shut(now) {
  clearTimeout(openTimer); clearTimeout(closeTimer)
  const close = () => {
    const { card } = parts, back = card.contains(document.activeElement) ? spots.get(held)?.e : null
    held = null
    stays = false
    card.toggleAttribute('data-instant', Boolean(now))
    card.removeAttribute('data-open')
    card.removeAttribute('data-stays')
    back?.focus({ preventScroll: true })
  }
  if (now) close()
  else closeTimer = setTimeout(close, 90)
}
let tabbed = false // the last key was Tab. Only that opens a card: the keyboard also comes back to a spot by itself, when a card is shut, a person moves or the window is his again

const keyAt = (target) => target?.closest?.('.spot')?.dataset.key ?? null
function listen() {
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return
    const key = keyAt(e.target)
    if (key === under) return
    under = key
    if (stays) return
    if (key) hold(key, 'mouse')
    else shut()
  })
  document.documentElement.addEventListener('pointerleave', () => { under = null; if (!stays) shut() })
  document.addEventListener('focusin', (e) => { const key = keyAt(e.target); if (key && tabbed && e.target.matches(':focus-visible')) hold(key, 'key') })
  document.addEventListener('focusout', (e) => {
    if (!stays || !e.relatedTarget) return // to nowhere: a press on the picture, or another window. The press shuts it by itself
    if (!keyAt(e.relatedTarget) && !parts.card.contains(e.relatedTarget)) shut(true)
  })
  document.addEventListener('click', (e) => {
    const { target } = e, key = keyAt(target)
    if (parts.card.contains(target)) {
      const name = target.closest('button')
      if (name) go(name.dataset.id)
      else if (e.pointerType === 'touch' && !target.closest('li')) shut(true) // on a phone the card covers most of what is left to press. Beside a name is a near miss
      return
    }
    if (!key) return void (held && shut(true))
    if (stays && held === key && e.pointerType === 'touch') return shut(true) // a second tap
    hold(key, 'press')
  })
  document.addEventListener('dblclick', (e) => {
    const ids = idsOf(keyAt(e.target))
    if (ids.length !== 1) return
    go(ids[0])
    shut(true) // the first click opened it to stay, and he is on his way
  })
  document.addEventListener('keydown', (e) => {
    tabbed = e.key === 'Tab'
    if (e.key === 'Escape') return void (held && shut(true))
    const here = document.activeElement, key = keyAt(here), names = [...parts.in.querySelectorAll('button')]
    if (e.key === 'Enter' && key) {
      e.preventDefault() // Enter on a button is also a click
      if (e.repeat) return
      const ids = idsOf(key)
      if (ids.length === 1) return go(ids[0])
      if (held !== key || !stays) hold(key, 'key')
      parts.in.querySelector('button')?.focus()
    } else if (e.key === 'Tab' && parts.card.contains(here)) { // out of the card is back to its person, and on from there
      const out = e.shiftKey ? here === names[0] : here === names.at(-1)
      if (!out) return
      const spot = spots.get(held)?.e
      if (!spot || spot.tagName !== 'BUTTON') return
      if (e.shiftKey) e.preventDefault()
      spot.focus({ preventScroll: true })
    }
  })
}

// ---- what he can have done ----
// A note from the building, for seven seconds. A press puts it away.
export function say(words) {
  clearTimeout(say.timer)
  text(parts.note, words)
  parts.note.toggleAttribute('data-open', Boolean(words))
  if (words) say.timer = setTimeout(() => say(''), 7000)
}
async function post(url) {
  try {
    return await (await fetch(url, { method: 'POST' })).json()
  } catch {
    return { why: 'The board did not answer.' }
  }
}
// To a session's terminal tab, which the board's server brings to the front, or to a cloud session's page.
async function go(id) {
  if (!id || id === 'week') return
  ring(id) // at once, so that the press is seen to have landed while the terminal comes forward
  const person = facts.people.find((p) => p.id === id)
  if (demo) return say(person ? 'This is the demo. No tab was brought forward.' : 'This is the demo. No page was opened.')
  if (!person) {
    const page = linkOf(id)
    if (page) window.open(page, '_blank', 'noopener')
    else say(`The board knows no page for ${facts.sky.find((c) => c.key === id)?.name ?? 'this one'} yet.`)
    return
  }
  if (facts.away) return say('A session’s terminal tab comes forward at the laptop only.')
  const r = await post('/go?id=' + encodeURIComponent(id))
  if (r.ok) return
  if (r.open) window.open(r.open, '_blank', 'noopener')
  say(r.why + (r.open ? ' Its page in Claude opened in its place.' : ''))
}
let asking = false
async function lookNow() {
  if (demo) return say('This is the demo. Nothing was asked.')
  asking = parts.look.disabled = true
  const r = await post('/look')
  asking = false
  if (r.ok) return // the next snapshot says "Asking the cloud"
  if (r.why) say(r.why)
  parts.look.disabled = facts.look.busy // nothing started: the button is his again
}

export function off(on) {
  if (on) { shut(true); say('') }
  under = null
  root.hidden = on
  if (!on && facts) moreRows() // while it was hidden the list had no height to count by
}
