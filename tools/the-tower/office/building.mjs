// The building: sky, roof, his office, the landing, the shaft, the mail machine, the coffee urn, the staff, lights out.
//
//   fabric(plan, facts)                     { sky, walls, pipes, front } in page pixels, drawn again only when
//                                           plan.shape or the landing's light changes
//   drawMachine drawUrn drawLift drawRest   pixels, from the top left corner of a box w x h
//   drawRoofMan(look)                       (0,0) is where his feet stand
//   drawLightsOut(plan, heads, time)        page pixels; heads are the points [x, y] where eyes blink
//
// The staff are not sessions: they all wear the same cap and carry no name.
import { CHALK, DUSK, HAM, INK, PIST, TAXI, TOB, at, box, cels, dot, f, fill, line, seed, sign, slip, todo, wonk } from './pen.mjs'
import { arm, head, leg, shoe, torso } from './people.mjs'

export const css = `
.scan{animation:scan 7s steps(1) infinite}
@keyframes scan{0%,100%{transform:none}30%{transform:rotate(-5deg)}55%{transform:rotate(4deg)}80%{transform:none}}
.look .scan{animation-duration:.8s}
.rattle{animation:rattle .36s steps(1) infinite}
@keyframes rattle{0%,100%{transform:none}25%{transform:translate(2px,-1px) rotate(1deg)}50%{transform:translate(-1px,1px)}75%{transform:translate(-2px,0) rotate(-1deg)}}
`

const rect = (x, y, w, h, c, o = 1) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`
const say = (x, y, words, px, c = INK, more = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${px}" fill="${c}"${more}>${words}</text>`
const wall = (b, c) => rect(b.x + 3, b.y + 2, b.w - 4, b.h - 2, c) // the ink body shows round every wall

// ---- the staff ----
const CAP = slip('M-19,-24L-16,-43L10,-45L15,-29C6,-33-8,-32-19,-24Z', HAM, 1.4, 0.8, 1.5) + line('M-18,-29C-8,-36 4,-37 14,-33', 2.4)
const STAFF = {
  lookout: { skull: 'egg', hair: 'bald', nose: 'droop', skin: CHALK, coat: DUSK, tie: INK },
  clerk: { skull: 'bean', hair: 'bald', nose: 'beak', skin: CHALK, coat: INK, tie: HAM },
  coffee: { skull: 'turnip', hair: 'bald', nose: 'bulb', skin: HAM, coat: CHALK, tie: INK },
  lift: { skull: 'wedge', hair: 'bald', nose: 'up', skin: TOB, coat: DUSK, tie: CHALK },
}
const legs = () => leg(-4, -20, -6, -10, -7, 0) + leg(5, -20, 6, -10, 7, 0)
const body = (L) => torso(L, 0, -18, 0, -43, 0, 10)

export function drawRoofMan(look) {
  const L = STAFF.lookout
  const man = legs() + body(L) + at(0, -44, `<g class="scan">${at(0, 44, head(L, 0, -44, 2, 'shut', 'o', { front: CAP }) + at(13, -64, slip('M-6,-7L12,-9L14,9L-6,7Z', INK, 0, 0) + slip('M12,-11L25,-13L27,12L13,11Z', INK, 0, 0) + `<ellipse cx="26" cy="-.5" rx="4" ry="11.6" fill="${CHALK}" stroke="${INK}" stroke-width="1.4"/>` + line('M-6,0L25,0', 1, CHALK), 2) + arm(L, 5, -36, 30, -34, 23, -52))}</g>`)
  if (look.busy) return `<g class="look">${man}</g>`
  return look.failed ? todo(look.failed === 'guard' ? 'the guard failed' : 'the last look failed', man) : look.any ? man : todo('nothing to ask, reads a paper', man) // STAND-INS (U6)
}

// ---- his office, and the way in ----
const throne = () => slip('M-33,-31C-31,-44-40,-66-36,-84C-34,-104-22,-98-16,-106C-6,-112 8,-112 17,-106C24,-98 35,-104 37,-84C40,-66 31,-44 33,-31Z', DUSK, 2.4, 1.4, 1.8) + line('M-24,-40C-25,-60-30,-74-25,-86C-20,-94-10,-98 0,-98C12,-98 21,-94 26,-86C31,-74 25,-60 25,-40M-16,-84L16,-52M0,-90L22,-66M16,-84L-16,-52M0,-90L-22,-66', 1.1) + dot(0, -68, 2.2) + dot(-13, -81, 2) + dot(13, -81, 2) + dot(-14, -55, 2) + dot(14, -55, 2)
const stamp = () => slip('M-28,0L28,0L26,-9L-26,-9Z', INK, 0, 0) + slip('M-25,-9L25,-9L23,-25L-23,-25Z', CHALK, 1, 0.6, 1.6) + at(-8, -12, sign('OK', 10, 2.2).svg) + slip('M-5,-25C-7,-34-14,-38-14,-47C-14,-61 14,-61 14,-47C14,-38 7,-34 5,-25Z', TOB, 1.4, 0.8, 1.6)
const desk = (w, drawers) => line(`M6,-28L3,0M${w - 6},-28L${w - 3},0`, 2.4) + (drawers ? slip('M8,-28L60,-28L58,-2L10,-2Z', TOB, 2, 1) + slip(`M${w - 60},-28L${w - 8},-28L${w - 10},-2L${w - 58},-2Z`, TOB, 2, 1) + line(`M14,-20h38M14,-11h38M${w - 54},-20h38M${w - 54},-11h38`) : '') + slip(`M0,-32L${w},-32.6L${w - 1},-27L1,-27Z`, TOB, 1.6, 1)
function officeOf({ office, phone }) {
  const y = office.y + office.h, x = office.x
  if (phone) return at(x + 26, y, throne(), 0, 0.62) + at(x + 5, y, desk(53, false)) + at(x + 44, y - 32, stamp(), 0, 0.5)
  return at(x + 40, y, slip('M-26,-92L26,-94L25,-34L-25,-33Z', DUSK, 1.8, 1.2, 1.6) + line('M0,-93L0,-34M-26,-64L25,-65', 1.3) + line('M-31,-32L31,-33', 3)) +
    at(x + 122, y, throne(), 0, 0.92) + at(x + 78, y, desk(180, true)) + at(x + 214, y - 32, stamp())
}
function doorOf({ door, landing }) {
  const w = door.w, h = landing.h - 20, name = sign('BRIGGSY', 11, 1.7), k = (w - 20) / name.w
  return at(door.x, landing.y + landing.h, rect(-3, -h - 3, w + 6, h + 3, INK) + rect(1.6, -h + 1.4, w - 1, h - 1, TOB) + slip(box(6, -h + 8, w - 12, h * 0.5), CHALK, 1, 0.8, 1.5) + at(10, -h + 13 + h * 0.25, name.svg, 0, k) + dot(w - 7, -h * 0.34, 3.4) + slip(box(6, -h * 0.3, w - 12, h * 0.22), TOB, 1, 0.8, 1.2))
}
const liftDoors = ({ cx, landing }) => at(cx, landing.y + landing.h, fill('M-24,0V-84H24V0Z', INK, 0.12) + line('M-24,0V-84H24V0M0,-84V0', 1.4) + line('M-4,-46v8M4,-46v8', 1.8))

// ---- the fabric ----
const stroke = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>` // flat ends: a pipe stops at the wall
const pipe = (d) => stroke(d, 14.4, INK) + stroke(d, 11.6, CHALK) + `<g transform="translate(-2 -2.4)">${stroke(d, 1, DUSK)}</g>`

export function fabric(plan, facts) {
  const { w, h, phone, cx, roof, landing, office, shaft, rest, mail, log, urn, risers, levels } = plan
  const lit = facts.need.n > 0, floors = Object.values(levels).filter((l) => l.pipeY !== null)
  const floorsY = landing.y + landing.h + 34, foot = phone ? rest.y + rest.h + 34 : rest.y // where the tower ends
  const sky = rect(0, 0, w, h, DUSK) + `<path d="M-20,${f(h * 0.46)}L${w + 20},${f(h * 0.1)}V${h}H-20Z" fill="${CHALK}" opacity=".09"/>`

  let walls = rect(roof.x - 5, landing.y - 4, roof.w + 10, foot - landing.y + 4, INK) + wall(office, PIST) + wall(landing, lit ? TAXI : DUSK)
  walls += liftDoors(plan) + doorOf(plan) + officeOf(plan)
  if (!lit) walls += say(cx + 36, landing.y + 66, 'Nobody needs you', 16, CHALK)
  if (phone) {
    walls += rect(0, mail.y, w, h - mail.y, INK) + wall({ ...mail, h: 150 }, PIST) + wall({ ...mail, y: mail.y + 150, h: 502 }, PIST) + wall({ ...urn, h: urn.h - 6 }, PIST)
    for (const x of [rest.x, shaft.x + shaft.w]) walls += wall({ x, y: rest.y, w: shaft.x - rest.x, h: rest.h }, HAM)
  } else walls += rect(0, mail.y - 6, w, h - mail.y + 6, INK) + wall(mail, PIST) + wall(rest, HAM) + wall(urn, PIST)
  walls += rect(shaft.x + 3, floorsY + 2, shaft.w - 6, (phone ? foot : h - 4) - floorsY - 2, DUSK)
  seed('log')
  walls += slip(wonk(log.x, log.y, log.w, log.h, 2), CHALK, 3, 2, 1.6)

  // one pipe under every ceiling, let or not, so that no route depends on who is in; then the risers into the machine
  const outer = [roof.x, roof.x + roof.w], R = 12
  let runs = '', hatch = ''
  floors.forEach(({ y, pipeY }, i) => {
    if (i) runs += outer.map((x, s) => `M${f(x)},${f(pipeY)}H${f(risers[s])}`).join('')
    else runs += outer.map((x, s) => { // the top one turns down into its riser
      const down = plan.trunks[s].filter(([, py]) => py > pipeY + R).map(([px, py]) => `L${f(px)},${f(py)}`).join('')
      return `M${f(x)},${f(pipeY)}H${f(risers[s] + (s ? R : -R))}Q${f(risers[s])},${f(pipeY)} ${f(risers[s])},${f(pipeY + R)}${down}`
    }).join('')
    if (!phone) hatch += `M${cx - 26},${f(y + 17)}h52`
  })
  const cables = phone ? '' : line(`M${cx - 6},${floorsY}V${h - 30}M${cx + 6},${floorsY}V${h - 30}${hatch}`, 1.1, CHALK)
  const pipes = cables + pipe(runs)

  const s = roof.at.sign, name = sign('THE OFFICE', s.px, s.px > 14 ? 2.8 : 2.2, CHALK, 1.3), r = landing.y - 4, d = r - s.y - 3
  const front = at(s.x, r, line(`M0,0V${-d}M${f(name.w / 3)},0V${-d}M${f((name.w * 2) / 3)},0V${-d}M${f(name.w)},0V${-d}M-10,${-d}h${f(name.w + 20)}`, 1.6)) + at(s.x, s.y, name.svg)
  return { sky, walls, pipes, front }
}

// ---- the mail machine. STAND-IN (U6): a plain box with the clerk in its window. ----
export function drawMachine(mood, total, w, h) {
  const L = STAFF.clerk, mad = mood === 'mad', m = w / 2, plate = sign('MAIL ROOM', 9, 1.6)
  seed('machine')
  const window_ = `<clipPath id="porthole"><circle cx="0" cy="0" r="36"/></clipPath><circle r="39" fill="${INK}"/><circle r="36" fill="${PIST}"/><g clip-path="url(#porthole)">${at(-3, 26, body(L) + head(L, 0, 4, mad ? 8 : 0, mad ? 'manic' : 'front', mad ? 'shout' : 'flat', { front: CAP }), 0, 1.15)}</g>` + line('M-24,-20q6,-9 14,-11', 2, CHALK)
  const all = slip(wonk(6, 8, w - 14, h - 10, 2), DUSK, 2, 1.4, 1.8) + at(m, 74, window_) + slip(box(m - 24, 14, 48, 19), CHALK, 0.8, 0.5, 1.5) + say(m, 28.4, String(total).padStart(3, '0'), 15, INK, ' text-anchor="middle" letter-spacing="3"') +
    slip(box(m - plate.w / 2 - 8, h - 21, plate.w + 16, 17), CHALK, 0.8, 0.5, 1.4) + at(m - plate.w / 2, h - 8, plate.svg) + (mad ? at(m, 0, cels(0.36, line('M-40,8l-9,-8M42,8l8,-7', 2, CHALK), line('M-50,16l-10,-3M52,16l9,-4', 2, CHALK))) : '')
  return todo('the machine of look C', mad ? `<g class="rattle">${all}</g>` : all)
}

// ---- the coffee urn is the weekly limit: its level is the share used, the bar across it the share of the week gone ----
function coffeeMan(mood) {
  const L = STAFF.coffee
  if (mood === 'calm') return legs() + body(L) + head(L, 0, -44, 0, 'calm', 'smile', { front: CAP }) + arm(L, 6, -36, 22, -26, 24, -40)
  const man = line('M-4,-20Q6,-12-6,0M5,-20Q-4,-12 8,0', 3.4) + shoe(-6, 0) + shoe(8, 0) + `<g class="shake">${body(L)}${head(L, 0, -44, 0, 'worry', 'grit', { front: CAP })}${arm(L, -5, -36, -10, -20, 6, -44)}${arm(L, 6, -36, 22, -22, 15, -44)}${line('M-26,-60l-5,-3M-25,-52l-6,1M-20,-70l-4,-5', 1.6)}</g>`
  return mood === 'panic' ? todo('panic', man) : man // STAND-IN (U6)
}
export function drawUrn(week, w, h) {
  const tall = h > 130, k = tall ? 1.12 : 0.96, y = h - (tall ? 10 : 1), x = tall ? 96 : 92, glass = 66, level = (share) => -16 - glass * Math.min(1, share / 100)
  const coffee = week ? level(week.used) : 0
  const urn = slip('M-34,-10L34,-10L30,0L-30,0Z', INK, 0, 0) + slip(`M-26,-16L26,-16L26,${-16 - glass}L-26,${-16 - glass}Z`, CHALK, 1.6, 1, 0) +
    (week ? fill(`M-25,-15L27,-15L27,${f(coffee)}L10,${f(coffee - 1.6)}L-6,${f(coffee + 1)}L-25,${f(coffee)}Z`, TOB) : '') + line(`M-26,-16L26,-16L26,${-16 - glass}L-26,${-16 - glass}Z`, 1.8) +
    slip(`M-30,${-16 - glass}C-26,${-30 - glass} 26,${-30 - glass} 30,${-16 - glass}Z`, DUSK, 1.6, 1, 1.6) + dot(0, -29 - glass, 3.4) + slip('M-29,-17L29,-17L31,-9L-31,-9Z', DUSK, 1, 0.6, 1.5) + line('M-26,-20L-38,-20L-38,-13M-40,-24L-30,-24', 2.6) + slip('M-44,-9L-33,-9L-34,0L-43,0Z', CHALK, 0.6, 0.4, 1.2) +
    (week ? line(`M-28,${f(level(week.gone))}L36,${f(level(week.gone))}`, 2.6) : '')
  const tx = x + 48 * k, ty = tall ? 68 : 30, words = week ? week.lines.filter(Boolean) : ['not known yet']
  return at(34, y, coffeeMan(week?.mood ?? 'calm'), 0, 0.9) + at(x, y, urn, 0, k) + words.map((s, i) => say(tx, ty + (i && 2 + i * 18), s, i || !week ? 13 : 22, INK, i > 1 ? ' class="lite"' : '')).join('')
}

// ---- the lift, with its operator; whoever rides is drawn over it by the stage ----
export function drawLift(w, h) {
  const L = STAFF.lift
  return slip(`M0,0L${w},-1L${w},${h}L0,${h}Z`, HAM, 1.4, 1, 2) + line(`M0,12L${w},11`, 1.4) + at(w / 2 - 2, h - 2, legs() + body(L) + head(L, 0, -44, 0, 'calm', 'flat', { front: CAP }) + arm(L, 6, -36, 14, -26, 8, -20), 0, Math.min(0.8, (h - 18) / 94))
}
// on the phone there is no air over the heads for a word
export const drawRest = (w, h) => (h < 100 ? '' : say(12, 20, 'Break room', 14))

// ---- the feed is lost ----
export function drawLightsOut(plan, heads, time) {
  const { w, h, phone } = plan, a = sign('THE TUBES ARE DOWN', phone ? 14 : 26, phone ? 2.2 : 3)
  const eyes = heads.map(([x, y], i) => {
    const e = (r) => `<ellipse cx="${f(x - 5)}" cy="${f(y)}" rx="4.6" ry="${r}" fill="${CHALK}"/><ellipse cx="${f(x + 6)}" cy="${f(y)}" rx="4.2" ry="${f(r * 0.94)}" fill="${CHALK}"/>`
    return `<g data-s="--p:${f(-i * 0.7)}s">${cels(3.2, e(6) + dot(x - 4 + (i % 3), y + 1, 1.8) + dot(x + 6 + (i % 3), y + 1, 1.8), e(6) + dot(x - 6, y + 1, 1.8) + dot(x + 4, y + 1, 1.8), e(6) + dot(x - 4, y, 1.8) + dot(x + 7, y, 1.8), e(1))}</g>`
  }).join('')
  seed('down')
  return rect(0, 0, w, h, INK, 0.9) + eyes + at(w / 2, Math.min(h, 800) * 0.3, slip(wonk(-a.w / 2 - (phone ? 14 : 26), phone ? -32 : -48, a.w + (phone ? 28 : 52), phone ? 62 : 82, 3), CHALK, 4, 3, 2) + at(-a.w / 2, 0, a.svg) + (time ? say(0, phone ? 19 : 22, 'Last heard from at ' + time, 15, INK, ' text-anchor="middle"') : ''))
}
