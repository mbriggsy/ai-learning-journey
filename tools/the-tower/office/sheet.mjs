// Every drawing in every state, on one page: http://localhost:9021/office?demo=sheet
//
//   &size=146x61   the rooms at another size (219x146, 219x93, 146x93, 146x61, 165x84 and 438x146 are the real ones)
//   &right         the rooms and clouds of the right side
//   &grey          with the color taken out: every state must still be told apart
//   &only=cloud    only the parts whose heading has this word
//
// One cell for each row of "Every state a drawing must cover" in the plan. A new state gets a cell here with its drawing.
import * as pen from './pen.mjs'
import * as people from './people.mjs'
import * as rooms from './rooms.mjs'
import * as stand from './stand.mjs'
import * as clouds from './clouds.mjs'
import * as building from './building.mjs'

const { CHALK, INK, NIGHT, TAXI, DUSK, at, line } = pen
const NS = 'http://www.w3.org/2000/svg'
const LOOK = `
body{background:${CHALK};color:${INK};padding:12px 16px;font:12px var(--face)}
h2{font-size:15px;font-weight:normal;margin:18px 0 6px}
.cells{display:flex;flex-wrap:wrap;gap:12px 10px}
figure{margin:0}figcaption{max-width:230px;padding-top:3px}
svg{display:block;overflow:hidden}
`

const PERSON = { id: 'x', name: '', look: 'busy', status: 'busy', mins: 4, ask: null, pct: 48, wrap: false, unread: 0, agents: 0, helpers: 0, waits: null, talked: true, busiest: false }
const p = (more) => ({ ...PERSON, ...more })
const waits = (mins) => ({ of: '', mins })
const SEATED = [
  ['waiting: nobody there', p({ look: 'waiting' })],
  ['still on the way to this room', p({}), { out: true }],
  ['ready, first day', p({ look: 'ready', pct: null })],
  ['unknown state', p({ look: 'unknown' })],
  ['busy, time to wrap', p({ pct: 64, wrap: true })],
  ['busy, waits 7 min', p({ waits: waits(7) })],
  ['busy, under 3 min', p({ mins: 1 })],
  ['busy, 3 to 9 min', p({ mins: 5 })],
  ['busy, 10 to 19 min', p({ mins: 14 })],
  ['busy, 20 min and up', p({ mins: 25 })],
  ['idle, waits 5 to 9 min', p({ look: 'idle', waits: waits(7) })],
  ['idle, waits 10 min', p({ look: 'idle', mins: 12, waits: waits(12) })],
  ['idle, waits 15 min', p({ look: 'idle', mins: 20, waits: waits(18) })],
  ['idle, waits 25 min', p({ look: 'idle', mins: 30, waits: waits(28) })],
  ['idle, 30 min and up, time to wrap', p({ look: 'idle', mins: 48, pct: 72, wrap: true })],
  ['idle, 30 min and up', p({ look: 'idle', mins: 48 })],
  ['idle, 10 to 29 min', p({ look: 'idle', mins: 12 })],
  ['idle, under 10 min', p({ look: 'idle', mins: 2 })],
]
const ON_TOP = [
  ['no window figure', p({ pct: null })], ['window 0%', p({ pct: 0 })], ['window 100%', p({ pct: 100, wrap: true })], ['59.6: prints 60%, no wrap', p({ pct: 59.6 })],
  ['1 not read', p({ unread: 1 })], ['5 not read', p({ unread: 5 })], ['9 not read', p({ unread: 9 })], ['3 not read, 2 still on the way', p({ unread: 3 }), { coming: 2 }],
  ['1 agent', p({ agents: 1 })], ['3 agents', p({ agents: 3 })], ['6 agents', p({ agents: 6 })], ['8 agents', p({ agents: 8 })], ['9 agents and up: a crowd', p({ agents: 9 })], ['idle, 3 agents', p({ look: 'idle', mins: 2, agents: 3 })],
  ['idle, waits 7 min, 8 agents', p({ look: 'idle', waits: waits(7), agents: 8 })], ['idle, waits 12 min, 8 agents', p({ look: 'idle', waits: waits(12), agents: 8 })],
  ['1 helper', p({ helpers: 1 })], ['2 helpers', p({ helpers: 2 })], ['busiest', p({ busiest: true })], ['busiest, feet up', p({ busiest: true, look: 'idle', mins: 2 })],
  ['waiting, 2 agents', p({ look: 'waiting', agents: 2 })], ['waiting 10 min and up: cold coffee', p({ look: 'waiting', mins: 300 })], ['a message has just landed', p({}), { jolt: true }], ['the same, asleep', p({ look: 'idle', mins: 48 }), { jolt: true }], ['everything at once', p({ pct: 88, wrap: true, agents: 6, helpers: 1, unread: 5, waits: waits(9), busiest: true })],
]
const CLOUDS = ['working', 'due', 'late', 'done', 'asksYou', 'asked', 'paused', 'stuck', 'stopped', 'unknown']
const FOLDS = [['done', 2], ['done', 13], ['done', 40], ['working', 6], ['due', 2], ['asked', 2], ['paused', 4], ['stuck', 2], ['stopped', 6], ['unknown', 3], ['asksYou', 2]]
export { SEATED, ON_TOP, CLOUDS } // office-check.mjs draws the same states
const WEEKS = [[0, 10], [12, 4], [38, 34], [60, 80], [66, 55], [92, 97], [95, 80]]

export function mount(body, query) {
  const [w, h] = (query.get('size') ?? '219x93').split('x').map(Number), scale = Math.min(w / 200, h / 101, 1.45), right = query.has('right'), only = query.get('only')
  const made = []
  body.replaceChildren()
  const style = document.createElement('style')
  style.textContent = [pen, people, rooms, stand, clouds, building].map((m) => m.css).join('') + LOOK
  document.head.append(style)
  if (query.has('grey')) document.documentElement.style.filter = 'grayscale(1)'

  let row = null
  const part = (title) => {
    row = null
    if (only && !title.toLowerCase().includes(only.toLowerCase())) return
    const h2 = document.createElement('h2')
    h2.textContent = title
    row = document.createElement('div')
    row.className = 'cells'
    body.append(h2, row)
  }
  const cell = (label, cw, ch, svg, wall = DUSK) => {
    if (!row) return
    const fig = document.createElement('figure'), cap = document.createElement('figcaption'), box = document.createElementNS(NS, 'svg')
    cap.textContent = label
    box.setAttribute('width', cw); box.setAttribute('height', ch)
    box.innerHTML = `<rect width="${cw}" height="${ch}" fill="${wall}"/>${svg}`
    made.push(box)
    fig.append(box, cap)
    row.append(fig)
  }
  const ceiling = line(`M0,10H${w}`, 14.4) + line(`M0,10H${w}`, 11.6, CHALK)
  const room = (label, person, how = {}, n = 0) => {
    const it = rooms.drawRoom(rooms.picture(person, { key: 'r:0:0:0' }, how), people.face(n), w, h, scale), plate = it.marks.plate
    const x = (q) => (right ? w - q * scale : q * scale)
    const figure = plate ? `<text x="${pen.f(x(plate.x + plate.w / 2))}" y="${pen.f(h + plate.y * scale + 12)}" font-size="13" fill="${INK}" text-anchor="middle">${Math.round(person.pct)}%${w >= 200 ? ' full' : ''}</text>` : ''
    cell(label, w, h, ceiling + at(right ? w : 0, h, it.svg, 0, right ? -scale : scale, scale) + figure, it.wall)
  }

  part('Seated')
  SEATED.forEach(([label, person, how], i) => room(label, person, how, i))
  part('On top of any of those')
  ON_TOP.forEach(([label, person, how], i) => room(label, person, how, i + 3))
  const let_ = rooms.drawForRent(w, h)
  cell('For Rent', w, h, let_.svg, let_.wall)

  part('The twenty-four faces, seated')
  for (let n = 0; n < 24; n++) room(`face ${n}`, p({ look: 'idle', mins: 2 }), {}, n)
  part('The twenty-four faces, at work')
  for (let n = 0; n < 24; n++) room(`face ${n}`, p({ mins: 1 }), {}, n)
  part('The twenty-four faces, standing')
  for (let n = 0; n < 24; n++) cell(`face ${n}`, 84, 110, at(36, 104, stand.standing('hire', people.face(n)), 0, 0.8), rooms.WALL.idle)

  part('On their feet: in line, turned to the door')
  const up = (label, person, n) => cell(label, 150, 110, at(75, 110, stand.standing(stand.poseFor(person, 'line'), people.face(n)), 0, -0.96, 0.96), TAXI)
  up('it asked a question', p({ look: 'waiting', ask: 'question' }), 1)
  up('permission prompt', p({ look: 'waiting', ask: 'permission' }), 4)
  up('any other words, or none', p({ look: 'waiting', ask: 'other' }), 7)
  for (const n of [2, 3, 4]) cell(`a bunch of ${n}`, 90, 110, at(45, 110, stand.bunch(Array.from({ length: n }, (_, i) => people.face(i + 5))), 0, -0.96, 0.96), TAXI)
  part('On their feet: in the break room')
  const sit = (label, person, n) => cell(label, 94, 108, at(stand.poseFor(person, 'rest') === 'couch' ? 51 : 35, 108, stand.standing(stand.poseFor(person, 'rest'), people.face(n)), 0, 0.84), rooms.WALL.idle) // as the stage places them
  sit('ready', p({ look: 'ready' }), 9)
  sit('idle under 30 min', p({ look: 'idle', mins: 12 }), 10)
  sit('idle 30 min and up', p({ look: 'idle', mins: 180 }), 11)
  part('On their feet: walking')
  for (const prop of ['new', 'leaving', 'form', 'ask', 'told', 'hat', '']) cell(`four steps and a wait, ${prop || 'nothing in hand'}`, 600, 110, [0, 1, 2, 3, 'still'].map((step, i) => at((right ? 70 : 50) + i * 120, 108, stand.walking(people.face(6), step, prop, right), 0, right ? -0.92 : 0.92, 0.92)).join(''), NIGHT)

  const picture = (kind, count) => ({ kind, count, clockAt: kind === 'due' ? [17, 45] : kind === 'late' ? [10, 35] : null })
  for (const ch of [196, 147]) {
    part(`On a cloud, ${ch} high`)
    CLOUDS.forEach((kind, i) => cell(kind, 222, ch, clouds.drawCloud(picture(kind, 1), people.face(i + 2), 222, ch, right).svg))
    FOLDS.forEach(([kind, n], i) => cell(`${n} ${kind}`, 222, ch, clouds.drawCloud(picture(kind, n), people.face(i + 5), 222, ch, right).svg))
  }

  part('The rest of the building')
  for (const [mood, n] of [['still', 0], ['still', 45], ['mad', 46], ['still', 1024]]) cell(`machine ${mood}, ${n}`, 172, 156, at(6, 18, building.drawMachine(mood, n, 160, 136)))
  for (const [uw, uh] of [[289, 108], [374, 170]]) {
    for (const [used, gone] of WEEKS) cell(`${used}% used, ${gone}% gone`, uw, uh, building.drawUrn({ used, gone, mood: used <= gone ? 'calm' : used >= 90 ? 'panic' : 'nervous', lines: [`${used}% used`, `${gone}% of the week gone`, 'Up 3 points in 42 min', 'Resets Mon, Dec 28'] }, uw, uh), pen.PIST)
    cell('no reading', uw, uh, building.drawUrn(null, uw, uh), pen.PIST)
  }
  const man = (label, look) => cell(label, 130, 120, at(52, 116, building.drawRoofMan({ any: true, busy: false, failed: null, show: true, ...look })))
  man('at rest', {}); man('looking', { busy: true }); man('nothing to ask', { any: false, show: false }); man('the last look failed', { failed: 'cloud' }); man('the guard failed', { failed: 'guard' })
  for (const [label, rider] of [['the lift', ''], ['the lift, with a rider', at(31, 86, stand.standing('ride', people.face(6)), 0, 0.6)]]) cell(label, 60, 100, at(8, 6, building.drawLift(44, 88, Boolean(rider)) + rider))
  cell('lights out', 620, 230, building.drawLightsOut({ w: 620, h: 230, phone: false }, [[80, 160], [200, 170], [400, 150], [540, 190]], 'Wed at 5:36 PM'))
  return made
}
