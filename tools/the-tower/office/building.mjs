// The building: sky, roof, his office, the landing, the shaft, the mail machine, the coffee urn, the staff, lights out.
//
//   fabric(plan, facts)                     { sky, walls, pipes, front } in page pixels, drawn again only when
//                                           plan.shape or the landing's light changes
//   drawMachine drawUrn drawLift drawRest   pixels, from the top left corner of a box w x h
//   drawRoofMan(look)                       (0,0) is where his feet stand
//   drawLightsOut(plan, heads, time)        page pixels; heads are the points [x, y] where eyes blink. Three groups, the
//                                           dark, the eyes and the signs, so that the stage can bring them in one by one
//
// The staff are not sessions: they all wear the same cap and carry no name.
import { CHALK, DUSK, HAM, INK, NIGHT, PIST, TAXI, TOB, at, box, canister, cels, cobweb, dot, f, fill, line, measure, rnd, seed, sign, slip, wonk } from './pen.mjs'
import { arm, hand, head, leg, shoe, torso } from './people.mjs'
import { WALL } from './rooms.mjs'

export const css = `
.hopping{animation:hopping .5s steps(1) infinite}
@keyframes hopping{0%,100%{transform:scale(1.05,.92)}25%{transform:rotate(-1.4deg) scale(.96,.99)}50%{transform:scale(1.04,.93)}75%{transform:rotate(1.5deg) scale(.97,.985)}}
.knock{animation:knock .25s steps(1) infinite}
@keyframes knock{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(4deg)}}
.tumble{animation:tumble 11s steps(1) infinite}
@keyframes tumble{0%{transform:translate(calc(var(--go)*0),0px) rotate(0deg);opacity:1}2.5%{transform:translate(calc(var(--go)*0.036),-9px) rotate(-42deg)}4.5%{transform:translate(calc(var(--go)*0.071),-13px) rotate(-84deg)}6.5%{transform:translate(calc(var(--go)*0.107),-7px) rotate(-126deg)}8.5%{transform:translate(calc(var(--go)*0.143),0px) rotate(-168deg)}11%{transform:translate(calc(var(--go)*0.179),-6.3px) rotate(-210deg)}13%{transform:translate(calc(var(--go)*0.214),-9.1px) rotate(-252deg)}15%{transform:translate(calc(var(--go)*0.25),-4.9px) rotate(-294deg)}17%{transform:translate(calc(var(--go)*0.286),0px) rotate(-336deg)}19.5%{transform:translate(calc(var(--go)*0.321),-9px) rotate(-378deg)}21.5%{transform:translate(calc(var(--go)*0.357),-13px) rotate(-420deg)}23.5%{transform:translate(calc(var(--go)*0.393),-7px) rotate(-462deg)}25.5%{transform:translate(calc(var(--go)*0.429),0px) rotate(-504deg)}28%{transform:translate(calc(var(--go)*0.464),-6.3px) rotate(-546deg)}30%{transform:translate(calc(var(--go)*0.5),-9.1px) rotate(-588deg)}32%{transform:translate(calc(var(--go)*0.536),-4.9px) rotate(-630deg)}34%{transform:translate(calc(var(--go)*0.571),0px) rotate(-672deg)}36.5%{transform:translate(calc(var(--go)*0.607),-9px) rotate(-714deg)}38.5%{transform:translate(calc(var(--go)*0.643),-13px) rotate(-756deg)}40.5%{transform:translate(calc(var(--go)*0.679),-7px) rotate(-798deg)}42.5%{transform:translate(calc(var(--go)*0.714),0px) rotate(-840deg)}45%{transform:translate(calc(var(--go)*0.75),-6.3px) rotate(-882deg)}47%{transform:translate(calc(var(--go)*0.786),-9.1px) rotate(-924deg)}49%{transform:translate(calc(var(--go)*0.821),-4.9px) rotate(-966deg)}51%{transform:translate(calc(var(--go)*0.857),0px) rotate(-1008deg)}53.5%{transform:translate(calc(var(--go)*0.893),-9px) rotate(-1050deg)}55.5%{transform:translate(calc(var(--go)*0.929),-13px) rotate(-1092deg)}57.5%{transform:translate(calc(var(--go)*0.964),-7px) rotate(-1134deg)}59.5%{transform:translate(var(--go),0) rotate(-1176deg);opacity:1}65.5%,100%{transform:translate(var(--go),0) rotate(-1176deg);opacity:0}}
`

const rect = (x, y, w, h, c, o = 1) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`
const say = (x, y, words, px, c = INK, more = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${px}" fill="${c}"${more}>${words}</text>`
const wall = (b, c) => rect(b.x + 3, b.y + 2, b.w - 4, b.h - 2, c) // the ink body shows round every wall

// ---- the staff; the mail clerk is drawn with his machine ----
const CAP = slip('M-19,-24L-16,-43L10,-45L15,-29C6,-33-8,-32-19,-24Z', HAM, 1.4, 0.8, 1.5) + line('M-18,-29C-8,-36 4,-37 14,-33', 2.4)
const STAFF = {
  lookout: { skull: 'egg', hair: 'bald', nose: 'droop', skin: CHALK, coat: PIST, tie: INK },
  coffee: { skull: 'turnip', hair: 'bald', nose: 'bulb', skin: HAM, coat: CHALK, tie: INK },
  lift: { skull: 'wedge', hair: 'bald', nose: 'up', skin: TOB, coat: DUSK, tie: CHALK },
}
const legs = () => leg(-4, -20, -6, -10, -7, 0) + leg(5, -20, 6, -10, 7, 0)
const body = (L) => torso(L, 0, -18, 0, -43, 0, 10)

// The lookout. His binoculars tell it: on his chest, at his eyes, on the floor beside his paper, broken, locked up.
const glasses = (r = 0, k = 1) => at(0, 0, slip('M-7,-7L10,-9L12,9L-7,7Z', INK, 0, 0) + slip('M10,-11L22,-13L24,12L11,11Z', INK, 0, 0) + `<ellipse cx="23" cy="-.5" rx="4" ry="11.6" fill="${CHALK}" stroke="${INK}" stroke-width="1.6"/>` + line('M-6,0L22,0', 1, CHALK), r, k)
const strap = (x, y) => line(`M-5,-42L${x},${y}M6,-42L${x + 3},${y}`, 1.5)
export function drawRoofMan(look) {
  const L = STAFF.lookout, cap = { front: CAP }
  if (look.busy) { // on one leg, as far out over the edge as he can get
    const far = (r, x) => line('M-6,-22Q-20,-24 -30,-32', 3.6) + shoe(-31, -33, 118) + leg(-2, -22, 1, -11, x, 0) + torso(L, -4, -20, 10, -43, -3, 10) + at(11, -44, head(L, 0, 0, r, 'shut', 'o', cap) + at(15, -21, glasses(r))) + arm(L, 14, -37, 34, -34, 35, -58) + arm(L, 7, -36, 20, -26, 27, -56)
    return cels(1.5, far(4, 0), far(-10, 0), at(12, 0, far(4, 0), 0, -1, 1))
  }
  if (look.failed === 'guard') // a padlock as big as his chest, and nobody gets past it
    return legs() + arm(L, -5, -37, -24, -34, -27, -58, 'open', -12) + body(L) + strap(-3, -28) + at(-15, -25, glasses(0, 0.94)) +
      line('M-3,-16V-30C-3,-41 13,-41 13,-30V-16', 5) + line('M-3,-16V-30C-3,-41 13,-41 13,-30V-16', 2, CHALK) + slip('M-10,-20L19,-21L20,-2L-10,-1Z', HAM, 1, 0.8, 1.8) + dot(4.6, -13, 3) + line('M4.6,-12V-6', 2.6) + head(L, 0, -44, 0, 'grump', 'frown', cap) + arm(L, 6, -37, 27, -32, 21, -10)
  if (look.failed) // both hands up: nothing there, and a spring out of the left eye
    return legs() + body(L) + strap(0, -26) + at(-7, -24, glasses(20, 0.86)) + line('M14,-16l7,1l-3,5l7,-1l-3,5l7,-1l-3,5', 1.7, CHALK) + arm(L, -5, -37, -20, -20, -31, -38, 'open', -24) + arm(L, 6, -37, 22, -22, 34, -40, 'open', 24) + head(L, 0, -46, 8, 'worry', 'frown', cap)
  if (!look.any) // nothing out there to ask about: he sits on a crate behind his paper
    return slip('M-17,0L-16,-19L9,-20L10,0Z', TOB, 1.4, 0.8, 1.5) + line('M-16,-10L9,-10.6', 1.2) + leg(-4, -20, 16, -26, 15, 0) + torso(L, -5, -18, -4, -43, 2, 10) + at(-30, -7, glasses(-90, 0.66)) + leg(-2, -20, 22, -22, 27, 0) + head(L, -3, -44, 6, 'back', 'flat', cap) +
      slip('M-2,-46L17,-40L17,-11L-1,-16Z', CHALK, 0, 0, 1.6) + slip('M17,-40L37,-47L38,-17L17,-11Z', CHALK, 0, 0, 1.6) + line('M2,-39L13,-35.6M2,-33L13,-30M2,-28L13,-25M2,-23L13,-20M21,-24L34,-28M21,-19L34,-23', 1.2) + fill('M21,-36L33,-40L33,-32L21,-28Z', DUSK) + hand(-2, -27, L.skin) + hand(38, -29, L.skin)
  return legs() + body(L) + strap(-1, -26) + at(-7, -21, glasses(8, 0.86)) + arm(L, -5, -36, -17, -24, -5, -17) + head(L, 0, -44, 0, 'front', 'flat', cap) + arm(L, 6, -37, 24, -26, 29, -41) + at(30, -46, slip('M-5,-5L5,-5L4,6L-4,6Z', CHALK, 0.6, 0.4, 1.4) + line('M-2,-9q-3,-3 0,-6M3,-9q-3,-3 0,-6', 1.2, CHALK))
}

// ---- his office, and the way in ----
const throne = () => slip('M-33,-31C-31,-44-40,-66-36,-84C-34,-104-22,-98-16,-106C-6,-112 8,-112 17,-106C24,-98 35,-104 37,-84C40,-66 31,-44 33,-31Z', HAM, 2.4, 1.4, 1.8) + line('M-24,-40C-25,-60-30,-74-25,-86C-20,-94-10,-98 0,-98C12,-98 21,-94 26,-86C31,-74 25,-60 25,-40M-16,-84L16,-52M0,-90L22,-66M16,-84L-16,-52M0,-90L-22,-66', 1.1) + dot(0, -68, 2.2) + dot(-13, -81, 2) + dot(13, -81, 2) + dot(-14, -55, 2) + dot(14, -55, 2)
const stamp = () => slip('M-28,0L28,0L26,-9L-26,-9Z', INK, 0, 0) + slip('M-25,-9L25,-9L23,-25L-23,-25Z', CHALK, 1, 0.6, 1.6) + at(-8, -12, sign('OK', 10, 2.2).svg) + slip('M-5,-25C-7,-34-14,-38-14,-47C-14,-61 14,-61 14,-47C14,-38 7,-34 5,-25Z', TOB, 1.4, 0.8, 1.6)
const desk = (w, drawers) => line(`M6,-28L3,0M${w - 6},-28L${w - 3},0`, 2.4) + (drawers ? slip('M8,-28L60,-28L58,-2L10,-2Z', TOB, 2, 1) + slip(`M${w - 60},-28L${w - 8},-28L${w - 10},-2L${w - 58},-2Z`, TOB, 2, 1) + line(`M14,-20h38M14,-11h38M${w - 54},-20h38M${w - 54},-11h38`) : '') + slip(`M0,-32L${w},-32.6L${w - 1},-27L1,-27Z`, TOB, 1.6, 1)
function officeOf({ office, phone }) {
  const y = office.y + office.h, x = office.x
  if (phone) return at(x + 26, y, throne(), 0, 0.62) + at(x + 5, y, desk(53, false)) + at(x + 44, y - 32, stamp(), 0, 0.5)
  return at(x + 40, y, slip('M-26,-92L26,-94L25,-34L-25,-33Z', NIGHT, 1.8, 1.2, 1.6) + line('M0,-93L0,-34M-26,-64L25,-65', 1.3) + line('M-31,-32L31,-33', 3)) +
    at(x + 122, y, throne(), 0, 0.92) + at(x + 78, y, desk(180, true)) + at(x + 214, y - 32, stamp())
}
function doorOf({ door, landing }) {
  const w = door.w, h = landing.h - 20, name = sign('BRIGGSY', 11, 1.7), k = (w - 20) / name.w
  return at(door.x, landing.y + landing.h, rect(-3, -h - 3, w + 6, h + 3, INK) + rect(1.6, -h + 1.4, w - 1, h - 1, TOB) + slip(box(6, -h + 8, w - 12, h * 0.5), CHALK, 1, 0.8, 1.5) + at(10, -h + 13 + h * 0.25, name.svg, 0, k) + dot(w - 7, -h * 0.34, 3.4) + slip(box(6, -h * 0.3, w - 12, h * 0.22), TOB, 1, 0.8, 1.2))
}
// the line stands in front of these, so they are only a shade of the wall
const liftDoors = ({ cx, landing }) => at(cx, landing.y + landing.h, fill('M-24,0V-84H24V0Z', INK, 0.1) + fill('M-1,0V-81H1V0Z', INK, 0.14))
// Nobody needs him, and the count on the roof says so. Here the ropes for the line are up all the same, and a tumbleweed
// goes by.
const weed = () => { // dry twigs in a tangle
  seed('weed')
  const on = (a, r) => `${f(Math.cos(a) * r)},${f(Math.sin(a) * r)}`
  let light = '', dark = '', ends = ''
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + rnd(), b = a + 1.5 + rnd() * 1.4, twig = `M${on(a, 13.6)}Q${on((a + b) / 2, 5 + rnd() * 9)} ${on(b, 12 + rnd() * 3)}`
    if (i % 3) dark += twig
    else light += twig
    if (i % 2) ends += `M${on(a, 13)}L${on(a + 0.2, 17 + rnd() * 2.4)}l${f(rnd() * 4 - 2)},${f(rnd() * 4 - 2)}`
  }
  return fill('M-13,-4C-10,-15 8,-15 13,-6C16,4 7,14 -3,13C-12,12 -16,4 -13,-4Z', TOB) + line(ends, 1.5) + line(light, 1.7, HAM) + line(dark, 1.3)
}
function nobody({ door, landing, phone }) {
  const y = landing.y + landing.h, x0 = door.x + door.w + (phone ? 26 : 64), x1 = landing.x + landing.w - (phone ? 26 : 64), n = phone ? 3 : 5, gap = (x1 - x0) / (n - 1), all = [...Array(n).keys()]
  const sag = all.slice(1).map((i) => `M${f(x0 + (i - 1) * gap)},${y - 38}Q${f(x0 + (i - 0.5) * gap)},${y - 10} ${f(x0 + i * gap)},${y - 38}`).join('')
  const post = slip('M-10,0L-7,-5L7,-5L10,0Z', HAM, 0.8, 0.5, 1.4) + line('M0,-5V-42', 5.4) + line('M0,-5V-42', 2.6, CHALK) + `<circle cx="0" cy="-45" r="4.6" fill="${CHALK}" stroke="${INK}" stroke-width="1.5"/>`
  return line(sag, 6.4) + line(sag, 3.6, HAM) + all.map((i) => at(x0 + i * gap, y, post)).join('') + at(x1 + (phone ? 4 : 30), y - 14, `<g class="tumble" data-s="--go:${f(x0 - x1 - (phone ? 8 : 60))}px">${weed()}</g>`)
}
// beside the machine on the phone, where its wall is wide: pigeonholes with a few letters, and two sacks
const rack = () => {
  let holes = ''
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) holes += rect(5 + c * 18, 5 + r * 17, 15, 14, INK, 0.5) + ((r * 5 + c * 3) % 4 < 2 ? rect(7 + c * 18, 9 + r * 17 + (c % 2) * 2, 11, 10 - (c % 2) * 2, CHALK) : '')
  return slip(box(0, 0, 77, 73), TOB, 1.6, 1, 1.5) + holes + line('M6,73V96M71,73V96', 2.4)
}
const sack = (letters) => (letters ? fill('M-10,-34L-13,-48L1,-50L3,-34ZM0,-34L4,-47L16,-43L11,-32Z', CHALK) + line('M-10,-34L-13,-48L1,-50L3,-34M0,-34L4,-47L16,-43L11,-32', 1.3) : '') + slip('M-13,-33C-24,-20 -25,-4 -18,0L18,0C26,-5 23,-20 13,-34Q0,-29 -13,-33Z', HAM, 1.8, 1.2, 1.6) + line('M-15,-28Q0,-23 15,-29', 1.3)
// the shadow along the foot of a wall, as in the rooms
const skirt = (b) => fill(`M${b.x + 3},${b.y + b.h - 9}L${b.x + b.w - 1},${b.y + b.h - 13}V${b.y + b.h}H${b.x + 3}Z`, INK, 0.13)

// ---- the fabric ----
const stroke = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>` // flat ends: a pipe stops at the wall
const pipe = (d) => stroke(d, 14.4, INK) + stroke(d, 11.6, CHALK) + `<g transform="translate(-2 -2.4)">${stroke(d, 1, DUSK)}</g>`

export function fabric(plan, facts) {
  const { w, h, phone, cx, roof, landing, office, shaft, rest, mail, log, machine, urn, risers, levels } = plan
  const lit = facts.need.n > 0, floors = Object.values(levels).filter((l) => l.pipeY !== null)
  const floorsY = landing.y + landing.h + 34, foot = phone ? rest.y + rest.h + 34 : rest.y // where the tower ends
  const sky = rect(0, 0, w, h, DUSK) + `<path d="M-20,${f(h * 0.46)}L${w + 20},${f(h * 0.1)}V${h}H-20Z" fill="${CHALK}" opacity=".09"/>`

  let walls = rect(roof.x - 5, landing.y - 4, roof.w + 10, foot - landing.y + 4, INK) + wall(office, DUSK) + rect(office.x + 3, office.y + 2, office.w - 4, office.h - 2, INK, 0.45)
  // the landing is the one loud wall in the building: a heavy frame, and a second line inside it
  const L = { x: landing.x + 6, y: landing.y + 4, w: landing.w - 8, h: landing.h - 4 }
  walls += rect(L.x, L.y, L.w, L.h, lit ? TAXI : DUSK) + (lit ? line(`M${L.x + 4},${L.y + L.h}V${L.y + 4}H${L.x + L.w - 4}V${L.y + L.h}`, 1.6) : '') + liftDoors(plan) + doorOf(plan) + officeOf(plan)
  if (!lit) walls += nobody(plan)
  if (phone) {
    walls += rect(0, mail.y, w, h - mail.y, INK) + wall({ ...mail, h: 150 }, PIST) + wall({ ...mail, y: mail.y + 150, h: mail.h - 150 }, PIST) + wall({ ...urn, h: urn.h - 6 }, PIST)
    for (const x of [rest.x, shaft.x + shaft.w]) walls += wall({ x, y: rest.y, w: shaft.x - rest.x, h: rest.h }, WALL.idle) + skirt({ x, y: rest.y, w: shaft.x - rest.x, h: rest.h })
    walls += at(machine.x - 95, machine.y + 38, rack()) + at(machine.x + machine.w + 30, machine.y + 134, sack(true)) + at(machine.x + machine.w + 72, machine.y + 134, sack(false), 0, 0.84)
  } else walls += rect(0, mail.y - 6, w, h - mail.y + 6, INK) + wall(mail, PIST) + wall(rest, WALL.idle) + skirt(rest) + wall(urn, PIST) + skirt(urn)
  walls += rect(shaft.x + 3, floorsY + 2, shaft.w - 6, (phone ? foot : h - 4) - floorsY - 2, DUSK)
  seed('log')
  walls += slip(wonk(log.x, log.y, log.w, log.h, 2), CHALK, 3, 2, 1.6)

  // one pipe under every ceiling, let or not, so that no route depends on who is in; then the risers into the machine
  const outer = [roof.x, roof.x + roof.w], R = 12
  let runs = '', hatch = ''
  floors.forEach(({ y, pipeY }, i) => {
    if (i) runs += outer.map((x, s) => `M${f(x)},${f(pipeY)}H${f(risers[s])}`).join('')
    else runs += outer.map((x, s) => { // the top one turns down into its riser
      const inside = phone ? 'v16' : 'h-16' // a little further, so that the machine can hop without showing the end of its pipe
      const down = plan.trunks[s].filter(([, py]) => py > pipeY + R).map(([px, py]) => `L${f(px)},${f(py)}`).join('')
      return `M${f(x)},${f(pipeY)}H${f(risers[s] + (s ? R : -R))}Q${f(risers[s])},${f(pipeY)} ${f(risers[s])},${f(pipeY + R)}${down}${inside}`
    }).join('')
    if (!phone) hatch += `M${cx - 26},${f(y + 17)}h52`
  })
  const cables = phone ? '' : line(`M${cx - 6},${floorsY}V${h - 30}M${cx + 6},${floorsY}V${h - 30}${hatch}`, 1.1, CHALK)
  // a collar where each riser meets the machine
  const collar = slip(box(-3, -10.5, 6, 21), TOB, 0.8, 0.6, 1.6), ends = phone ? risers.map((x) => at(x, machine.y - 3, collar, 90)) : [at(machine.x + 159, plan.crossY - 55, collar), at(machine.x + 152, plan.crossY, collar)]
  const pipes = cables + pipe(runs) + ends.join('')

  const s = roof.at.sign, name = sign('THE OFFICE', s.px, s.px > 14 ? 2.8 : 2.2, CHALK, 1.3), r = landing.y - 4, d = r - s.y - 3
  const front = at(s.x, r, line(`M0,0V${-d}M${f(name.w / 3)},0V${-d}M${f((name.w * 2) / 3)},0V${-d}M${f(name.w)},0V${-d}M-10,${-d}h${f(name.w + 20)}`, 1.6)) + at(s.x, s.y, name.svg)
  return { sky, walls, pipes, front }
}

// ---- the mail machine: a copper pot with its clerk stuck in the round window ----
// Between messages nothing in it moves. When one goes through (mood 'mad', well under a second) four drawings of the
// clerk take turns, one a beat of the clock, and the whole pot swells and hops about its foot.
// In the window (0,0) is the middle of the glass and its radius is 38.
const POT = 'M27,9C42,1 118,0 133,9C149,20 157,44 157,70C157,96 154,118 147,130L13,131C6,118 3,96 3,70C3,44 11,20 27,9Z'
const eye = (x, y, rx, ry, px, py, r = 2) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + dot(px, py, r)
const lid = (x, y, rx, ry) => fill(`M${x - rx},${y}C${x - rx},${y - ry * 1.5} ${x + rx},${y - ry * 1.5} ${x + rx},${y}Z`, HAM) + line(`M${x - rx},${y}C${x - rx},${y - ry * 1.36} ${x + rx},${y - ry * 1.36} ${x + rx},${y}Z`, 1.5)
const honk = (x, y, r = 0, k = 1) => at(x, y, slip('M-3,-6C8,-10 22,-2 19,8C15,14 6,7 -3,6Z', HAM, 1, 0.8, 1.6), r, k)
const sleeve = (d, x, y, r = 0, k = 1) => line(d, 9.4) + line(d, 6, DUSK) + at(x, y, hand(0, 0, CHALK, 'open', r), 0, k)
const EGG = 'M-9,2C-19,-3 -17,-20 -16,-32C-15,-46 11,-47 15,-34C17,-26 12,-19 15,-11C17,1 4,5 -9,2Z' // the clerk's head: the chin is at 0,0
const TOPPER = slip('M-20,-31L-17,-47L11,-49L17,-34C6,-39 -8,-38 -20,-31Z', HAM, 1.4, 0.8, 1.7) + line('M-19,-35C-8,-42 6,-43 15,-38', 2.6)

const teeth = (d, bars) => slip(d, CHALK, 0, 0, 1.4) + line(bars, 1)
// one arm of several, thrown out from the middle of his coat to the rim of the glass, that many degrees round
const reach = (deg, long, r = 0) => {
  const a = (deg * Math.PI) / 180, x = Math.cos(a) * long, y = Math.sin(a) * long, b = a - 0.5, m = long * 0.6
  return sleeve(`M${f(Math.cos(a) * 8)},${f(10 + Math.sin(a) * 6)}Q${f(Math.cos(b) * m)},${f(6 + Math.sin(b) * m)} ${f(x)},${f(y)}`, x, y, deg + 90 + r)
}
const CLERK = {
  still: () => slip('M-42,44C-38,25 -16,18 0,19C18,18 38,26 42,44Z', DUSK, 0, 0, 1.6) + fill('M-7,20L2,33L11,19Z', CHALK) + fill('M0,23L5,23L4,40L-1,40Z') +
    at(1, 23, slip(EGG, CHALK, 1.4, 0.8, 1.6) + TOPPER + at(-19, -26, canister(0, 0, -64, 0.9)) + eye(-2, -26, 6, 6.4, 1, -23) + eye(11, -26, 5.4, 6, 13.6, -23) + lid(-2, -26, 6, 6.4) + lid(11, -26, 5.4, 6) + line('M-4,-6L9,-8', 1.8) + honk(10, -17), -10, 1.12) +
    line('M-40,46Q-34,32 -20,21', 9.4) + line('M-40,46Q-34,32 -20,21', 6, DUSK) + at(-18, 16, `<circle r="7" fill="${CHALK}" stroke="${INK}" stroke-width="1.6"/>` + line('M-3,-6.4q3,4 0,8M2,-6.8q3,4 .6,8', 1.2)),
  // flat against the glass, screaming, his cap in the air
  flat: () => at(3, -1, TOPPER, 9, 0.84) +
    slip('M-22,6C-29,-12 -19,-27 0,-27C19,-27 29,-12 23,6C22,30 13,37 0,37C-13,37 -21,30 -22,6Z', CHALK, 1, 0.6, 1.8) +
    fill('M-15,9C-10,3 11,3 16,8C18,24 11,33 0,33C-11,33 -17,24 -15,9Z') + fill('M-9,27C-6,19 7,19 10,27C6,33 -5,33 -9,27Z', HAM) + teeth('M-13.6,8.6C-8,4.6 9,4.6 14.6,7.8L14,13L-13.6,13.6Z', 'M-7,6V13M0,5.4V13M7,5.8V13') +
    eye(-10, -11, 10, 11.4, -12, -8, 2.2) + eye(11, -12, 8.4, 9.6, 14, -15, 2) + `<ellipse cx="1.6" cy="0" rx="8" ry="6" fill="${HAM}" stroke="${INK}" stroke-width="1.6"/>` +
    at(-29, 8, hand(0, 0, CHALK, 'open', -14), 0, 1.75) + at(30, 6, hand(0, 0, CHALK, 'open', 16), 0, 1.75),
  // six arms, and one canister in his teeth
  arms: () => [-152, -118, -62, -26, 14, 166].map((d, i) => reach(d, 29, i % 2 ? 24 : -24)).join('') + slip('M-14,44L-10,14L12,14L16,44Z', DUSK, 0, 0, 1.6) +
    at(0, 22, slip(EGG, CHALK, 1, 0.6, 1.8) + eye(-3, -26, 7.4, 8.6, 1.4, -24, 2) + eye(12, -26, 6.6, 7.6, 8.6, -24, 2) + line('M-12,-38l9,4M9,-35l9,-4', 2.4) + honk(9, -16, -14) + at(4, -5, canister(0, 0, -6, 1.15)) + teeth('M-3,-9.6h13v3.6h-13Z', 'M1.4,-9v3M5.6,-9v3'), 4, 0.86) + at(27, -19, canister(0, 0, 40, 0.8)) + at(-27, -15, canister(0, 0, -40, 0.8)),
  // so fast that there are three of him
  blur: () => line('M-34,-14A37,37 0 0 1 14,-34M34,16A38,38 0 0 1 -12,36M-28,-4A29,29 0 0 1 -8,-28M29,4A30,30 0 0 1 8,29', 2.2, CHALK) +
    slip('M-31,4C-34,-15 -16,-24 0,-22C18,-25 34,-13 31,5C31,20 15,25 0,23C-16,26 -29,20 -31,4Z', CHALK, 0, 0, 1.8) +
    [-20, 0, 19].map((x, i) => eye(x - 4, -7 - (i % 2) * 2, 4.6, 6.6, x - 4 + [-1, 1, 2][i], -7, 1.6) + eye(x + 5, -7 - (i % 2) * 2, 4.2, 6, x + 5 + [-1, 1, 2][i], -7, 1.6)).join('') + honk(-19, 5, 178, 0.8) + honk(18, 4, -4, 0.9) + `<ellipse cx="0" cy="4" rx="6.4" ry="5" fill="${HAM}" stroke="${INK}" stroke-width="1.6"/>` + line('M-14,16q5,-5 9,0t9,0t9,0', 1.8) +
    slip('M-26,-15C-25,-33 24,-34 27,-16C12,-23 -10,-23 -26,-15Z', HAM, 0.6, 0.4, 1.7) + line('M-26,-20C-10,-28 12,-28 27,-21', 2.4) + at(8, 32, canister(0, 0, -14, 0.95)),
  // head over heels
  over: () => line('M-9,-12L-15,-26M9,-12L20,-24', 5) + at(-17, -29, fill('M-7,5L-6,-3C-1,-9 6,-9 11,-3L8,4Z')) + at(22, -27, fill('M-7,5L-8,-3C-4,-9 6,-9 9,-4L8,4Z')) + slip('M-12,-14C-13,-2 -9,5 0,6C9,5 13,-2 12,-14Z', DUSK, 0, 0, 1.6) +
    sleeve('M-9,-6Q-26,-8 -30,8', -30, 9, 200) + sleeve('M9,-6Q27,-10 31,4', 31, 5, 160) +
    at(0, -2, slip(EGG, CHALK, 1, 0.6, 1.8) + eye(-3, -23, 7, 8, -5, -28, 2) + eye(11, -23, 6.2, 7.4, 11, -28, 2) + fill('M-7,-11C-2,-15 9,-14 10,-8C8,-1 -5,0 -7,-11Z') + fill('M-3,-4q4,-3 8,-1q-3,4 -8,1Z', HAM) + honk(12, -14, -30, 0.95), 172, 0.92) + at(-22, -10, TOPPER, -16, 0.66),
}
const clerk = (mad) => (mad ? cels(0.5, CLERK.flat(), CLERK.blur(), CLERK.over(), CLERK.arms()) : CLERK.still())

export function drawMachine(mood, total, w, h) {
  const mad = mood === 'mad', plate = sign('MAIL ROOM', 9, 1.7), digits = String(Math.min(9999, total)).padStart(3, '0'), wide = digits.length > 3 ? 13.8 : 18.4 // a day of a thousand messages gets a fourth flap in the same box
  seed('machine')
  const flap = (c, i) => rect(-27 + i * wide, -9, wide - 1.6, 19, CHALK) + say(-27.8 + (i + 0.5) * wide, 6.4, c, 16, INK, ' text-anchor="middle"') + line(`M${f(-27 + i * wide)},.6h${f(wide - 1.6)}`, 0.8)
  const counter = slip(box(-31, -12.5, 62, 26), INK, 0, 0) + [...digits].map(flap).join('')
  const dial = `<circle r="12.4" fill="${INK}"/><circle r="10" fill="${CHALK}"/>` + line('M-6.4,2.4A6.8,6.8 0 0 1 6.4,2.4', 1.2) + (mad ? cels(0.5, line('M0,1L6,6', 2.2), line('M0,1L-6,-4', 2.2), line('M0,1L7,-2', 2.2), line('M0,1L-1,-7', 2.2)) : line('M0,1L-6,-3', 2.2)) + dot(0, 1, 2)
  const wheel = (r) => at(0, 0, line('M-10,0H10M0,-10V10', 2.6), r)
  const tap = `<circle r="11" fill="${HAM}" stroke="${INK}" stroke-width="1.6"/><circle r="6" fill="${TOB}"/><circle r="11" fill="none" stroke="${INK}" stroke-width="3"/>` + (mad ? cels(0.5, wheel(10), wheel(32), wheel(55), wheel(78)) : wheel(12)) + dot(0, 0, 3)
  const whistle = slip('M-5,2L-4,-8L4,-8L5,2Z', CHALK, 0.6, 0.4, 1.5) + line('M-7,-8.4H7', 2.8)
  const window_ = `<clipPath id="porthole"><circle r="38"/></clipPath><circle r="45.4" fill="${INK}"/><circle r="43.4" fill="${CHALK}"/><circle r="39.6" fill="${INK}"/><circle r="38" fill="${NIGHT}"/><g clip-path="url(#porthole)">${clerk(mad)}</g>` + (mad ? '' : line('M16,-30C23,-26 28,-20 31,-13', 3, CHALK) + line('M33,-6l.4,2', 3, CHALK))
  const name = slip(wonk(-6, -13.6, plate.w + 16, 18, 1), CHALK, 1, 0.8, 1.6) + at(2, 0, plate.svg)
  const puff = (k) => slip('M0,2C-8,4 -13,-3 -8,-7C-10,-14 0,-17 4,-12C10,-16 17,-10 13,-5C17,1 9,6 0,2Z', CHALK, 0, 0, 1.5 / k)
  const steam = (side) => at(80 + side * 48, 0, cels(0.25, at(13, 17, puff(0.62), 0, 0.62), at(20, 22, puff(0.9), 0, 0.9)), 0, side, 1)
  const all = (mad ? steam(-1) + steam(1) : '') + at(38, 7, whistle, -8) + at(122, 7, whistle, 8) + fill('M22,130h22l3,6h-28ZM116,130h22l3,6h-28Z') +
    slip(POT, TOB, 2, 1.4, 2) + fill('M147,130C154,118 157,96 157,70C157,48 151,28 140,15C146,44 146,96 118,130Z', INK, 0.22) + line('M12,60C13,46 17,32 25,22', 3, CHALK) + line('M11.6,70v-3', 3, CHALK) +
    line('M17,97h11M18,103h12M20,109h13', 2) + at(29, 36, dial) + at(131, 36, tap) + at(80, 15, counter) + at(80, 73, window_) +
    at(78 - plate.w / 2, 127.6, mad ? `<g class="knock">${name}</g>` : name)
  return at(w / 2 - 80, h - 136, mad ? at(80, 133, `<g class="hopping">${at(-80, -133, all)}</g>`) : all)
}

// ---- the coffee urn is the weekly limit: its level is the share used, the bar across it the share of the week gone ----
// Both are written on the glass, each in a column of its own, so that they never meet: the coffee is what is used.
const cup = (x, y, r = 0) => at(x, y, slip('M-5,-6L5,-6L4,5L-4,5Z', CHALK, 0.6, 0.4, 1.4) + line('M5,-4q5,1 0,6', 1.5), r)
const drops = (x, y) => fill(`M${x},${y}q-3.4,5 0,7q3.4,-2 0,-7Z`, TOB)
function coffeeMan(mood) {
  const L = STAFF.coffee, cap = { front: CAP }
  if (mood === 'dry') return legs() + body(L) + arm(L, -5, -36, -20, -22, -8, -16) + head(L, 0, -44, 5, 'back', 'frown', cap) + arm(L, 6, -36, 20, -22, 29, -34) + cup(31, -39, 160) + drops(29, -30) // not a drop more
  if (mood === 'calm') return legs() + body(L) + head(L, 0, -44, 0, 'calm', 'smile', cap) + arm(L, 6, -36, 22, -26, 24, -40) + cup(26, -45, 10)
  if (mood === 'panic') { // on his toes, holding the lid down with both hands
    const push = (y, r, top) => line('M-2,-24Q-12,-14 -8,-4M5,-24Q10,-14 4,-4', 3.6) + shoe(-8, -1, 28) + shoe(4, -1, 28) + at(0, y, torso(L, 1, -22, 9, -47, -3, 10) + arm(L, 6, -43, 22, -62, 40, top) + arm(L, 12, -42, 40, -56, 53, top - 8) + head(L, 8, -48, r, 'manic', 'shout') + at(0, -66, CAP, -24))
    return cels(0.5, push(0, -8, -88) + line('M-24,-70l-7,-4M-26,-58l-8,0', 1.8), push(3, 2, -88) + line('M-22,-74l-6,-6M-27,-64l-8,-2', 1.8))
  }
  return line('M-4,-20Q6,-12-6,0M5,-20Q-4,-12 8,0', 3.4) + shoe(-6, 0) + shoe(8, 0) + `<g class="shake">${body(L)}${head(L, 0, -44, 0, 'worry', 'grit', cap)}${arm(L, -5, -36, -10, -20, 6, -44)}${arm(L, 6, -36, 22, -22, 15, -44)}${line('M-26,-60l-5,-3M-25,-52l-6,1M-20,-70l-4,-5', 1.6)}</g>`
}
export function drawUrn(week, w, h) {
  const tall = h > 130, k = tall ? 1.12 : 0.96, y = h - (tall ? 10 : 1), x = tall ? 96 : 92, glass = 66, top = -16 - glass, level = (share) => -16 - glass * Math.min(1, share / 100)
  const mood = week?.mood ?? 'dry', coffee = week ? level(week.used) : 0
  const lid = slip(`M-30,0C-26,-14 26,-14 30,0Z`, DUSK, 1.6, 1, 1.6) + dot(0, -13, 3.4)
  const cover = mood === 'panic' ? cels(0.5, at(2, top - 5, lid, 7) + drops(-34, top + 2) + drops(33, top + 14) + line(`M-30,${top - 14}q-4,-5 0,-9M34,${top - 12}q4,-5 0,-9`, 1.6), at(-1, top - 1, lid, -4) + drops(-37, top + 16) + drops(36, top - 4) + line(`M-33,${top - 20}q4,-4 0,-8M37,${top - 18}q-4,-4 0,-8`, 1.6))
    : mood === 'dry' ? at(6, top - 8, lid, 14) + cobweb(25, top + 1, 1) + line(`M-8,${top + 1}V-46`, 0.9) + dot(-8, -44, 3) + line('M-13,-47l3,3M-13,-41l3,-2M-3,-47l-3,3M-3,-41l-3,-2', 0.9) : at(0, top, lid)
  const urn = slip('M-34,-10L34,-10L30,0L-30,0Z', INK, 0, 0) + slip(`M-26,-16L26,-16L26,${top}L-26,${top}Z`, CHALK, 1.6, 1, 0) +
    (week ? fill(`M-25,-15L27,-15L27,${f(coffee)}L10,${f(coffee - 1.6)}L-6,${f(coffee + 1)}L-25,${f(coffee)}Z`, TOB) : '') + line(`M-26,-16L26,-16L26,${top}L-26,${top}Z`, 1.8) + cover +
    slip('M-29,-17L29,-17L31,-9L-31,-9Z', DUSK, 1, 0.6, 1.5) + line('M-26,-20L-38,-20L-38,-13M-40,-24L-30,-24', 2.6) + slip('M-44,-9L-33,-9L-34,0L-43,0Z', CHALK, 0.6, 0.4, 1.2) +
    (week ? line(`M-28,${f(level(week.gone))}L36,${f(level(week.gone))}`, 2.6) : '')
  const tx = x + 48 * k, ty = tall ? 68 : 30, words = week ? week.lines.filter(Boolean) : ['not known yet']
  const tag = measure('week', 12) + 7, end = x + 40 * k + 3, bar = week && y + level(week.gone) * k, inside = week && y + coffee * k, crossed = (line) => bar > line - 11 && bar < line + 3
  let foot = inside + (mood === 'panic' ? 44 : 13) // under the surface, and lower when his arms are in the way
  if (crossed(foot)) foot = bar + 13
  const deep = foot < y - 16 * k - 2
  if (!deep) foot = crossed(inside - 4) ? bar - 4 : inside - 4 // too little coffee to write on
  const marks = week ? say(x - 23 * k, foot, 'used', 12, deep ? CHALK : INK) + slip(box(end - tag, bar - 7.5, tag, 15), CHALK, 0.8, 0.5, 1.3) + say(end - tag + 3.5, bar + 4.4, 'week', 12) : ''
  const man = at(34, y, coffeeMan(mood), 0, 0.9), pot = at(x, y, urn, 0, k) + marks
  return (mood === 'panic' ? pot + man : man + pot) + words.map((s, i) => say(tx, ty + (i && 2 + i * 18), s, i || !week ? 13 : 22, INK, i > 1 ? ' class="lite"' : '')).join('')
}

// ---- the lift, with its operator; whoever rides is drawn over it by the stage ----
// taken: somebody rides. Then he turns to the wall and makes himself small, so that there are two faces and not one.
export function drawLift(w, h, taken) {
  const L = STAFF.lift, low = h < 70, top = low ? 5 : 12, k = Math.min(taken ? 0.64 : 0.8, (h - top - 6) / 94)
  return slip(`M0,0L${w},-1L${w},${h}L0,${h}Z`, PIST, 1.4, 1, 2) + line(`M0,${top}L${w},${top - 1}`, 1.4) + (low ? '' : line(`M${w / 2 - 5},${top}q5,7 10,0`, 1.4)) +
    at(w / 2 - (taken ? 6 : 4), h - 2, legs() + body(L) + head(L, 0, -44, 0, 'calm', 'flat', { front: CAP }) + line('M20,1V-32', 2.4) + dot(20, -33, 3) + arm(L, 6, -36, 12, -24, 20, -29), 0, taken ? -k : k, k)
}

// ---- the break room ----
// Its furniture is drawn in thin lines and shades of the wall, low, and in the gaps between the four places.
const cooler = () => fill('M-10,0L-9,-32H9L10,0Z', INK, 0.16) + line('M-10,0L-9,-32H9L10,0M-9.6,-14H9.6M-2,-32v4h6v3', 1.2) + fill('M-4,-32V-35L-9,-39V-57Q-9,-60 -6,-60H6Q9,-60 9,-57V-39L4,-35V-32Z', CHALK, 0.8) + line('M-4,-32V-35L-9,-39V-57Q-9,-60 -6,-60H6Q9,-60 9,-57V-39L4,-35V-32M-9,-52q9,3 18,0', 1.2) + [[4, -40, 1.1], [5.4, -44, 1.4], [3.6, -48, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width=".9"/>`).join('') + line('M12,-32V-22M16,-32V-22M12,-22h4M11.4,-32h5.2', 1.1)
const table = () => line('M0,-27V-2M-9,0Q0,-5 9,0', 1.4) + fill('M-19,-30L19,-30L17,-26.4L-17,-26.4Z', TOB, 0.8) + line('M-19,-30L19,-30L17,-26.4L-17,-26.4Z', 1.1) + at(-8, -34, slip('M-3.6,-4L3.6,-4L3,4L-3,4Z', CHALK, 0.4, 0.3, 1.1) + line('M3.6,-3q4,1 0,4', 1.1)) + line('M3,-31C6,-35 13,-35 16,-31Z', 1.1)
const plant = () => fill('M-7,0L-9,-13L9,-13L7,0Z', TOB, 0.8) + line('M-7,0L-9,-13L9,-13L7,0Z', 1.1) + line('M-1,-13C-2,-24 -6,-33 -13,-32C-17,-31 -18,-24 -17,-19M1,-13C1,-26 6,-36 13,-33C17,-31 17,-24 16,-20M0,-13C0,-24 1,-32 -1,-40', 1.3) + fill('M-17,-20q-5,5 -1,11q5,-5 1,-11ZM16,-21q-4,6 1,11q4,-6 -1,-11ZM-1,-39q-9,-1 -11,5q8,2 11,-5Z', PIST) + line('M-17,-20q-5,5 -1,11q5,-5 1,-11ZM16,-21q-4,6 1,11q4,-6 -1,-11ZM-1,-39q-9,-1 -11,5q8,2 11,-5Z', 1.1)
// on the phone the shaft runs through the middle
export function drawRest(w, h) {
  const phone = h < 106, side = phone ? (w - 44) / 2 : w / 2, k = phone ? 0.9 : 1.1
  return `<g opacity=".62">${at(side / 2, h, cooler(), 0, k)}${at(phone ? w - side / 2 : side, h, table(), 0, k)}${at(phone ? w - 21 : side * 1.5, h, plant(), 0, k)}</g>` + say(phone ? 9 : 12, phone ? 18 : 20, 'Break room', 14)
}

// ---- the feed is lost ----
export function drawLightsOut(plan, heads, time) {
  const { w, h, phone, machine, urn, roof } = plan, man = roof?.at.man, a = sign('THE TUBES ARE DOWN', phone ? 14 : 26, phone ? 2.2 : 3)
  // the staff sit in the dark too, the clerk still in his machine
  const staff = machine ? [[machine.x + 80, machine.y + 67], [urn.x + 42, urn.y + urn.h - (phone ? 68 : 59)], [man.x + 7 * man.scale, man.y - 66 * man.scale]] : []
  const eyes = [...heads, ...staff].map(([x, y], i) => {
    const e = (r) => `<ellipse cx="${f(x - 5)}" cy="${f(y)}" rx="4.6" ry="${r}" fill="${CHALK}"/><ellipse cx="${f(x + 6)}" cy="${f(y)}" rx="4.2" ry="${f(r * 0.94)}" fill="${CHALK}"/>`
    return `<g data-s="--p:${f(-i * 0.7)}s">${cels(3.2, e(6) + dot(x - 4 + (i % 3), y + 1, 1.8) + dot(x + 6 + (i % 3), y + 1, 1.8), e(6) + dot(x - 6, y + 1, 1.8) + dot(x + 4, y + 1, 1.8), e(6) + dot(x - 4, y, 1.8) + dot(x + 7, y, 1.8), e(1))}</g>`
  }).join('')
  seed('down')
  const words = time && 'Last heard from ' + time, half = Math.max(a.w / 2 + (phone ? 14 : 26), measure(words, 15) / 2 + 14) // the paper is as wide as what stands on it
  let signs = '' // on the phone the page is several screens long: one on each
  for (let y = Math.min(h, 800) * 0.3; !signs || y < h - 300; y += 800) signs += at(w / 2, y, slip(wonk(-half, phone ? -32 : -48, half * 2, phone ? 62 : 82, 3), CHALK, 4, 3, 2) + at(-a.w / 2, 0, a.svg) + (words && say(0, phone ? 19 : 22, words, 15, INK, ' text-anchor="middle"')))
  return `<g data-dark="">${rect(0, 0, w, h, INK, time ? 0.93 : 1)}</g><g data-eyes="">${eyes}</g><g data-sign="">${signs}</g>`
}
