// A cloud: a worker who is not on this laptop. The figure sits in its top, the words go in its belly.
//
//   drawCloud(picture, L, w, h, right)   { svg, marks: { head, belly } }
//
// Pixels, from the top left corner of its place. It turns only its own figure to face the building, so the stage never
// turns a cloud round and no sign or clock reads backwards. belly is { x, y, w, h }, room for three lines of words.
import { CHALK, DUSK, HAM, INK, TAXI, TOB, at, cels, cobweb, dot, f, fill, line, sign, slip, todo, typewriter } from './pen.mjs'
import { arm, chair, head, leg, torso } from './people.mjs'
import { standing } from './stand.mjs'

export const css = `
.rain{animation:rain .48s steps(4) infinite}
@keyframes rain{to{transform:translate(-4px,24px)}}
.splash{animation:splash 2.4s steps(1) infinite}
@keyframes splash{0%{transform:translate(-20px,-22px) rotate(-40deg);opacity:1}10%{transform:translate(-14px,-30px) rotate(20deg)}20%{transform:translate(-6px,-32px) rotate(100deg)}30%{transform:translate(0,-20px) rotate(160deg)}38%{transform:translate(2px,-4px) rotate(180deg);opacity:1}42%,100%{transform:translate(2px,0) rotate(180deg);opacity:0}}
.drops{animation:drops 2.4s steps(1) infinite}
@keyframes drops{0%,40%{opacity:0;transform:scale(.7)}42%{opacity:1;transform:scale(.8)}52%{opacity:1;transform:scale(1.1)}62%,100%{opacity:0}}
.sway{animation:sway 2.6s steps(1) infinite}
@keyframes sway{0%,100%{transform:rotate(1.6deg)}25%{transform:none}50%{transform:rotate(-1.6deg)}75%{transform:none}}
`

const CLOUD = [18, 80, -4, 78, -6, 50, 14, 46, 8, 26, 36, 16, 50, 28, 60, 8, 92, 8, 102, 24, 118, 6, 152, 8, 160, 28, 178, 14, 208, 26, 203, 46, 224, 50, 222, 80, 200, 80, 180, 88, 150, 82, 120, 84, 90, 88, 50, 82, 18, 80]
function shape(w, h) {
  const p = CLOUD.map((v, i) => f(i % 2 ? (v * h) / 88 : (v * w) / 220))
  let d = `M${p[0]},${p[1]}`
  for (let i = 2; i < p.length; i += 6) d += `C${p.slice(i, i + 6).join(' ')}`
  return d + 'Z'
}

const typist = (L) => {
  const pair = (nx, ny, nex, ney, fx, fy, fex, fey) => [arm(L, 14, -37, fex, fey, fx, fy), arm(L, 6, -35, nex, ney, nx, ny)]
  const c = [pair(42, -41, 22, -20, 36, -66, 34, -40), pair(34, -62, 26, -34, 47, -44, 32, -30), pair(44, -44, 26, -24, 43, -56, 34, -44)]
  return at(-22, 0, chair() + leg(2, -20, 22, -26, 15, -2, 8) + leg(-2, -20, 16, -28, 6, -1, -4) + torso(L, -2, -20, 9, -41, -3) + cels(0.36, ...c.map((x) => x[0])) +
    slip('M30,-32L78,-32L78,-27L30,-27Z', TOB, 1.4, 0.8) + line('M34,-27L32,0M74,-27L76,0', 2.2) + typewriter(38) + `<g class="shake">${head(L, 13, -42, 9, 'manic', 'grit')}</g>` + cels(0.36, ...c.map((x) => x[1])))
}
const deckChair = () => at(0, -5, line('M-36,5L16,-52M12,6L-38,-26', 3.2) + slip('M14,-53C10,-32-2,-15-14,-14C-24,-13-32,-20-36,-29L-42,-25C-36,-12-26,-5-13,-6C4,-7 18,-28 22,-50Z', HAM, 1.6, 0.9, 1.6) + line('M10,-39L17,-35M3,-26L10,-21M-6,-17L-2,-9M-16,-14L-17,-6M-26,-17L-31,-10', 1.6))
function hands([h, m]) {
  const a = (m / 60) * 2 * Math.PI, b = (((h % 12) + m / 60) / 12) * 2 * Math.PI
  return line(`M0,0L${f(Math.sin(b) * 7)},${f(-Math.cos(b) * 7)}`, 2.6) + line(`M0,0L${f(Math.sin(a) * 11)},${f(-Math.cos(a) * 11)}`, 1.7) + dot(0, 0, 1.8)
}
const clockOnAPole = (at_) => at(46, 0, line('M0,2L0,-34', 2.6) + `<circle cx="1.4" cy="-49" r="16" fill="${CHALK}"/><circle cx="0" cy="-50" r="16" fill="none" stroke="${INK}" stroke-width="1.6"/>` + at(0, -50, at_ ? hands(at_) : ''))
const backSoon = () => {
  const a = sign('BACK', 12, 1.8), b = sign('SOON', 12, 1.8)
  return at(-4, 0, line('M-26,2L-22,-60M26,2L22,-60M-26,-58L28,-58', 2.8) + at(0, -58, `<g class="sway">${line('M-12,0L-14,11M12,0L14,11', 1.2)}${slip('M-34,10L33,8L35,44L-35,45Z', CHALK, 1.8, 1.2, 1.6)}${at(-a.w / 2, 25, a.svg)}${at(-b.w / 2, 40.6, b.svg)}</g>`) + at(-26, -60, slip('M-14,0L14,-2C12,-5 8,-4 7,-5C7,-14-5,-14-7,-4C-9,-3-13,-3-14,0Z', INK, 0, 0), -10))
}
const rainCloud = () => `<g class="still">${[0, 1, 2, 3, 4, 5, 6].map((i) => at(-44 + i * 15, -68 + (i % 3) * 7, `<g class="rain" data-s="animation-delay:${-i * 0.13}s">${line('M0,0l-2,9', 1.8, CHALK)}</g>`)).join('')}</g>` + slip('M-44,-70C-60,-72-58,-90-42,-88C-40,-102-18,-104-12,-94C-4,-106 20,-104 24,-92C40,-98 56,-88 48,-78C50,-68 36,-66 26,-69C6,-65-24,-66-44,-70Z', INK, 0, 0, 1.6) + line('M-38,-80q4,-8 12,-6M-6,-88q8,-8 16,-3', 1.4, CHALK) +
  at(46, 0, line('M0,2C-2,-10 4,-14 2,-26', 2) + line('M2,-26L-14,-40M2,-26L-3,-45M2,-26L11,-44M2,-26L20,-35', 1.6) + slip('M-14,-40L-7,-36L-3,-45L4,-38L11,-44L12,-35L20,-35L2,-26Z', HAM, 1, 0.6), 8)

// done, and more than three of them: one swimming pool, as many heads as there are, and the last one always in the air
function pool(n, w) {
  const cap = (i) => [fill('M-6,-6C-7,-14 6,-15 7,-8Z'), slip('M-5,-8L1,-20L6,-9Z', i % 2 ? TOB : DUSK, 0.6, 0.3, 1.1), line('M-4,-10l-2,-4M0,-11l0,-4M4,-10l2,-4', 1.3), fill('M-7,-2C-10,-13 7,-16 7,-8C2,-10-2,-9-4,-2Z', TOB)][i % 4]
  const mug = (i) => slip('M-6,1C-9,-12 8,-13 7,-3C7,2-4,4-6,1Z', [CHALK, HAM, TOB][(i * 2) % 3], 0.7, 0.4, 1.2) + (i % 3 === 1 ? fill('M-3,-6h4v3h-4ZM2.4,-6h4v3h-4ZM0,-6h4v1h-4Z') : dot(1, -4.4, 1) + dot(4.6, -4.6, 1)) + line('M0,-.6q2.6,1.8 4.6,-.6', 1.1) + cap(i)
  const swim = (i) => (i % 2 ? line('M-6,2L-11,-9M7,2L12,-8', 2) : line('M-6,3L-11,-2M7,3L12,-1', 2)) + mug(i) + (i % 2 ? '' : `<ellipse cx="0" cy="4" rx="10" ry="3.6" fill="${HAM}" stroke="${INK}" stroke-width="1.2"/>` + line('M-6,2.4v3.4M0,1.4v5.4M6,2.4v3.4', 1.2, CHALK)) + line('M-13,6q3,-2.4 6,0t6,0t6,0t6,0', 1, CHALK)
  const sit = (i) => line('M-2,8L6,10L7,18M2,8L10,10L12,17', 2) + slip('M-5,10L5,10L3,1L-3,1Z', [INK, TOB, DUSK][i % 3], 0.6, 0.3, 1.1) + mug(i) + line('M4,4L13,-2', 1.8) + slip('M11,-9L17,-9L15,-2L13,-2Z', CHALK, 0.4, 0.3, 1)
  const back = Math.min(4, Math.max(0, n - 1)), wet = Math.max(0, Math.min(n - 1 - back, 16)), front = Math.ceil(wet / 2), spots = []
  for (let i = 0; i < back; i++) spots.push([-w * 0.3 + i * w * 0.2, -25 - (i % 2) * 2, sit])
  for (let i = 0; i < front; i++) spots.push([-w * 0.39 + ((i + 0.5) * w * 0.78) / front, -4 + (i % 2) * 1.5, swim])
  for (let i = 0; i < wet - front; i++) spots.push([-w * 0.3 + ((i + 0.5) * w * 0.6) / (wet - front), 9 - (i % 2) * 1.5, swim])
  return fill(`M${-w / 2},0C${-w / 2},-19 ${w / 2},-19 ${w / 2},0C${w / 2},21 ${-w / 2},21 ${-w / 2},0Z`, DUSK) + line(`M${-w / 2 - 2},-1C${-w / 2},-20 ${w / 2 + 2},-20 ${w / 2},0C${w / 2},20 ${-w / 2},22 ${-w / 2 - 2},-1Z`, 1.6) +
    spots.map(([x, y, who], i) => at(x, y, i % 3 === 1 && who === swim ? cels(1.1, swim(i), at(0, 1.6, swim(i))) : who(i))).join('') +
    at(w / 2 - 2, 0, line('M12,4L12,-22M16,4L16,-22M-14,-23L18,-22', 2.4) + at(-28, -8, `<g class="splash still">${at(0, -8, mug(9) + line('M-4,3C-9,8 4,10 6,4M-5,3L-9,8M6,3L10,8', 2))}</g><g class="drops still">${line('M-8,4L-13,-5M-2,2L-4,-9M4,2L6,-8M10,4L15,-4', 1.8, CHALK)}</g>`))
}

const fog = () => slip('M-52,-4C-60,-22-40,-30-28,-24C-20,-42 14,-42 20,-26C36,-34 58,-20 50,-4Z', CHALK, 2, 1.4, 1.6) + line('M-38,-12h26M-4,-18h22M6,-9h30', 1.4, DUSK) + at(-4, -36, slip('M-16,0L16,-2C13,-6 9,-4 8,-6C8,-17-6,-17-8,-5C-10,-3-15,-3-16,0Z', INK, 0, 0), -6)

// what sits on the cloud, whether it has eyes (and where), and whether it may be turned round
const SCENE = {
  working: (p, L) => ({ svg: typist(L), eyes: [0, -64], turn: true }),
  due: (p) => ({ svg: deckChair() + clockOnAPole(p.clockAt) }),
  late: (p) => ({ svg: deckChair() + clockOnAPole(p.clockAt) + at(12, -56, cobweb(0, 0)) }),
  done: (p, L) => ({ svg: standing('hammock', L), turn: true }),
  asked: (p, L) => ({ svg: at(-8, 0, standing('phone', L)), turn: true }),
  asksYou: (p, L) => ({ svg: standing('wave', L), eyes: [6, -68], turn: true }),
  paused: () => ({ svg: backSoon() }),
  stuck: (p, L) => ({ svg: at(-4, 0, standing('soaked', L)) + rainCloud(), eyes: [4, -58], turn: true }),
  stopped: () => ({ svg: todo('an empty chair with a sealed letter', at(4, 0, chair()) + at(-2, -26, slip('M-11,-7L11,-8L12,6L-10,7Z', CHALK, 0.8, 0.5) + line('M-11,-7L1,1L11,-8', 1.2) + dot(1, 1, 2.4, TOB))) }), // STAND-IN (U5)
  unknown: () => ({ svg: todo('fog with a hat sticking out', fog()) }), // STAND-IN (U5)
}

export function drawCloud(p, L, w, h, right) {
  const body = 84, y = h - body - 4, k = Math.min(w / 218, h / 186, 1.1) * 0.96, party = p.kind === 'done' && p.count > 1
  const known = SCENE[p.kind] ?? SCENE.unknown
  // nobody dark against the evening sky
  const M = L.coat === INK || L.coat === DUSK ? { ...L, coat: L.skin === HAM ? CHALK : HAM, tie: L.tie && INK } : L
  const it = party ? { svg: pool(p.count, 176) } : known(p, M), turned = right && it.turn
  if (p.count > 1 && !party) it.svg = todo('up to three small copies', it.svg) // STAND-IN (U5)
  const figure = party ? at(w / 2 - 7, y - 6, it.svg, 0, Math.min(1.12, w / 206)) : at(w / 2, y + 20 * k, it.svg, 0, turned ? -k : k, k)
  const d = shape(w - 6, body)
  return {
    svg: figure + at(3, y, `<path d="${d}" fill="${p.kind === 'asksYou' ? TAXI : CHALK}" transform="translate(2.4 1.8)"/>` + line(d, 1.6)),
    marks: { head: it.eyes ? [w / 2 + it.eyes[0] * (turned ? -k : k), y + 20 * k + it.eyes[1] * k] : null, belly: { x: w * 0.08, y: y + 33, w: w * 0.84, h: 44 } },
  }
}
