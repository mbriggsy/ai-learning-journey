// The html layer over the picture: a spot for each person, the message log, the buttons, the card. It writes names,
// states and summaries with textContent and nothing else. The picture is hidden from screen readers; the spots carry
// the board's own labels.
//
//   mount(html, { demo, sound, ring })   ring(id) shows on the picture that a press has landed
//   paint(facts, plan, cardOf)           cardOf(ids) gives a card's lines
//   say(text)  lightRow(id)  off(on)     a note to him; the log row that is lit, or null; no layer while the lights are out
//
// STAND-IN (U8): spots with their labels, the log, Check now's look, the way back to the board. No card, no /go, no
// /look, no sound button, and say() only fills a status line for screen readers.
let root, ring, demo, sound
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
  parts.sign = el('a', { id: 'sign', href: '/', 'aria-label': 'The Tower, the board of lamps' })
  parts.look = el('button', { class: 'do', type: 'button' })
  parts.said = el('p', { id: 'said', role: 'status' })
  parts.log = el('ol', { id: 'log', 'aria-label': 'The latest messages', tabindex: '0' })
  parts.today = el('p', { id: 'today' })
  parts.note = el('p', { role: 'status' })
}

export function paint(facts, plan, cardOf) {
  const { sign, count, said, button } = plan.roof.at
  put(parts.sign, { x: sign.x - 8, y: sign.y - sign.px - 6, w: Math.min(190, count.x - sign.x), h: sign.px + 14 })
  put(parts.look, button)
  parts.look.hidden = !facts.look.show
  parts.look.disabled = facts.look.busy
  text(parts.look, facts.look.button)
  put(parts.said, said)
  text(parts.said, facts.look.words)

  // a spot for each person: the line first, then the rooms, the break room, the clouds, the urn
  const want = []
  for (const p of plan.line.places) want.push([p.id, { x: p.x, y: plan.landing.y, w: p.w, h: plan.landing.h + 34 }])
  for (const r of plan.rooms) if (r.id && plan.spots[r.id]?.kind === 'room') want.push([r.id, { x: r.x, y: r.y, w: r.w, h: r.h + 34 }])
  for (const c of plan.chairs) if (c.id) want.push([c.id, { x: c.x, y: plan.rest.y, w: c.w, h: plan.rest.h + 34 }])
  const label = new Map(facts.people.map((p) => [p.id, p.label]))
  plan.clouds.forEach((c, i) => { want.push([c.key, c]); label.set(c.key, facts.sky[i].label) })
  if (facts.week) { want.push(['week', plan.urn]); label.set('week', facts.week.label) }
  for (const [id, e] of spots) if (!want.some(([w]) => w === id)) { e.remove(); spots.delete(id) }
  for (const [id, box] of want) {
    let e = spots.get(id)
    if (!e) { spots.set(id, (e = el('button', { class: 'spot', type: 'button' }))); e.dataset.id = id }
    put(e, box)
    if (e.getAttribute('aria-label') !== label.get(id)) e.setAttribute('aria-label', label.get(id))
  }

  // the log
  const { total, rows: list } = facts.log
  put(parts.log, plan.log)
  parts.log.classList.toggle('tall', plan.phone)
  for (const [id, li] of rows) if (!list.some((m) => m.id === id)) { li.remove(); rows.delete(id) }
  let before = parts.log.firstChild
  for (const m of list) {
    let li = rows.get(m.id)
    if (!li) {
      li = el('li', {}, parts.log)
      for (const tag of ['b', 'span', 'i', 'time']) el(tag, tag === 'span' ? { class: 'lite' } : {}, li)
      rows.set(m.id, li)
      parts.log.insertBefore(li, before)
    } else before = li.nextSibling
    const [names, words, tag, time] = li.children
    text(names, `${m.from} to ${m.to}`); text(words, m.text); text(tag, m.tag); text(time, m.time)
    tag.hidden = !m.tag
    li.toggleAttribute('data-lit', m.id === lit)
  }
  put(parts.today, plan.phone ? { x: plan.log.x, y: plan.log.y - 25, w: plan.log.w, h: 20 } : { x: plan.log.x, y: plan.mail.y + plan.mail.h + 8, w: plan.log.w, h: 20 })
  parts.today.classList.toggle('ink', plan.phone)
  text(parts.today, total === 1 ? '1 message today' : `${total} messages today`)
}

export function say(words) { text(parts.note, words) }
export function lightRow(id) {
  lit = id
  for (const [key, li] of rows) li.toggleAttribute('data-lit', key === lit)
}
export function off(on) { root.hidden = on }
