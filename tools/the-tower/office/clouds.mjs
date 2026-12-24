// A cloud: a worker who is not on this laptop. The figure sits in its top, the words go in its belly.
//
//   drawCloud(picture, L, w, h, right)   { svg, marks: { head, belly } }
//
// Pixels, from the top left corner of its place. It turns only its own figure to face the building, so the stage never
// turns a cloud round and no sign or clock reads backwards. belly is { x, y, w, h }, room for three lines of words.
import { CHALK, DUSK, HAM, INK, NIGHT, PIST, TAXI, TOB, at, cels, dot, f, fill, line, sign, slip, typewriter } from './pen.mjs'
import { arm, chair, face, hand, leg, torso } from './people.mjs'
import { hungCap, pilot, pilotEyes, standing, tail } from './stand.mjs'

export const css = `
.rain{animation:rain .5s steps(4) infinite}
@keyframes rain{to{transform:translate(-5px,24px)}}
.sway{animation:sway 2.6s steps(1) infinite}
@keyframes sway{0%,100%{transform:rotate(1.6deg)}25%{transform:none}50%{transform:rotate(-1.6deg)}75%{transform:none}}
.drift{animation:drift 6s steps(1) infinite}
@keyframes drift{0%,100%{transform:none}17%{transform:translate(2px,0)}33%{transform:translate(4px,0)}50%{transform:translate(5px,0)}67%{transform:translate(3px,0)}83%{transform:translate(1px,0)}}
.dive{animation:dive 3.4s steps(1) infinite}
@keyframes dive{0%{transform:translate(25px,11px) rotate(46deg)}8%{transform:translate(17px,1px) rotate(24deg)}15%{transform:translate(6px,-2px) rotate(8deg)}25%{transform:none}48%{transform:translate(-2px,2px) rotate(-6deg)}60%{transform:translate(-6px,10px) rotate(-22deg)}66%{transform:translate(-9px,25px) rotate(-44deg);opacity:1}71%,100%{transform:translate(-11px,34px) rotate(-60deg);opacity:0}}
.drops{animation:drops 3.4s steps(1) infinite}
@keyframes drops{0%,70%{opacity:0;transform:scale(.7)}71%{opacity:1;transform:scale(.8)}76%{opacity:1;transform:scale(1.15)}82%{opacity:1;transform:translate(0,2px) scale(1.25,.8)}88%,100%{opacity:0}}
.ball{animation:ball 2.5s steps(1) infinite}
@keyframes ball{0%,100%{transform:none}5%{transform:translate(9px,-9px) rotate(40deg)}10%{transform:translate(19px,-15px) rotate(80deg)}20%{transform:translate(29px,-17px) rotate(120deg)}30%{transform:translate(39px,-13px) rotate(160deg)}35%{transform:translate(49px,-6px) rotate(200deg)}40%{transform:translate(56px,3px) rotate(240deg)}50%{transform:translate(56px,3px) rotate(240deg)}55%{transform:translate(47px,-8px) rotate(200deg)}60%{transform:translate(38px,-15px) rotate(160deg)}70%{transform:translate(28px,-18px) rotate(120deg)}80%{transform:translate(18px,-14px) rotate(80deg)}85%{transform:translate(8px,-6px) rotate(40deg)}90%{transform:none}}
.bob{animation:bob 1.8s steps(1) infinite}
@keyframes bob{0%,100%{transform:none}25%{transform:translate(0,.8px)}50%{transform:translate(0,1.8px) rotate(2deg)}75%{transform:translate(0,.8px)}}
`

const CLOUD = [18, 80, -4, 78, -6, 50, 14, 46, 8, 26, 36, 16, 50, 28, 60, 8, 92, 8, 102, 24, 118, 6, 152, 8, 160, 28, 178, 14, 208, 26, 203, 46, 224, 50, 222, 80, 200, 80, 180, 88, 150, 82, 120, 84, 90, 88, 50, 82, 18, 80]
function shape(w, h) {
  const p = CLOUD.map((v, i) => f(i % 2 ? (v * h) / 88 : (v * w) / 220))
  let d = `M${p[0]},${p[1]}`
  for (let i = 2; i < p.length; i += 6) d += `C${p.slice(i, i + 6).join(' ')}`
  return d + 'Z'
}

// ---- one worker, or what is left of him ----
const typist = (L) => {
  const pair = (nx, ny, nex, ney, fx, fy, fex, fey) => [arm(L, 14, -37, fex, fey, fx, fy), arm(L, 6, -35, nex, ney, nx, ny)]
  const c = [pair(42, -41, 22, -20, 36, -66, 34, -40), pair(34, -62, 26, -34, 47, -44, 32, -30), pair(44, -44, 26, -24, 43, -56, 34, -44)]
  return at(-22, 0, chair() + leg(2, -20, 22, -26, 15, -2, 8) + leg(-2, -20, 16, -28, 6, -1, -4) + at(12, 3, cels(0.5, tail(0), tail(1))) + torso(L, -2, -20, 9, -41, -3) + cels(0.36, ...c.map((x) => x[0])) +
    slip('M30,-32L78,-32L78,-27L30,-27Z', TOB, 1.4, 0.8) + line('M34,-27L32,0M74,-27L76,0', 2.2) + typewriter(38) + `<g class="shake">${pilot(L, 13, -42, 9, 'manic', 'grit')}</g>` + cels(0.36, ...c.map((x) => x[1])))
}
// Three quarters on: two crossed frames, the far one 16 to the right and 11 up, and between their bars the cloth.
const deckChair = () => {
  const hang = [[-28, -48], [-24, -26], [-12, -10], [4, -12], [14, -13], [22, -17], [28, -20]], side = (t) => hang.map(([x, y]) => `${f(x + 16 * t)},${f(y - 11 * t)}`)
  const strip = (from, to) => { const a = side(from), b = side(to).reverse(); return `M${a[0]}C${a.slice(1, 4).join(' ')} ${a.slice(4).join(' ')}L${b[0]}C${b.slice(1, 4).join(' ')} ${b.slice(4).join(' ')}Z` }
  const wood = (d) => line(d, 5) + line(d, 2.4, TOB)
  return at(-18, -10, wood('M40,-11L-12,-59M-10,-11L44,-31') + slip(strip(0, 1), HAM, 1.4, 0.8, 1.6) + fill(strip(0.2, 0.4), CHALK) + fill(strip(0.6, 0.8), CHALK) + line(strip(0, 1), 1.6) + wood('M24,0L-28,-48M-26,0L28,-20') + wood('M-28,-48L-12,-59M28,-20L44,-31'))
}
function hands([h, m]) {
  const a = (m / 60) * 2 * Math.PI, b = (((h % 12) + m / 60) / 12) * 2 * Math.PI
  return line(`M0,0L${f(Math.sin(b) * 7)},${f(-Math.cos(b) * 7)}`, 2.8) + line(`M0,0L${f(Math.sin(a) * 12)},${f(-Math.cos(a) * 12)}`, 1.7) + dot(0, 0, 1.8)
}
const clockOnAPole = (time) => at(46, 0, line('M0,2L0,-34', 2.6) + `<circle cx="1.4" cy="-49" r="17" fill="${CHALK}"/><circle cx="0" cy="-50" r="17" fill="none" stroke="${INK}" stroke-width="1.6"/>` + line('M0,-65v3.4M0,-38v3.4M-15,-50h3.4M15,-50h-3.4', 1.4) + at(0, -50, time ? hands(time) : dot(0, 0, 1.8)))
// The start time has gone by. A spider has the chair now, and has hung its web on the clock.
const spider = () => at(-19, -39, line('M-5,2L-13,-5L-17,3M-5,4L-13,2L-15,10M5,2L13,-6L17,1M5,4L13,1L16,9', 1.5) + fill('M-7,3C-8,-6 8,-6 7,3C6,10-6,10-7,3Z') + `<circle cx="-2.6" cy="0" r="2.5" fill="${CHALK}"/><circle cx="3.2" cy="0" r="2.5" fill="${CHALK}"/>` + dot(-2, 0.4, 1) + dot(3.8, 0.4, 1) + line('M-2,5q2.6,2 5,-.4', 1, CHALK), 0, 1.15)
const web = () => line('M45,-31L16,-57M45,-24L18,-46M45,-14L17,-30M45,-4L8,-13M45,-31L45,-4M38,-37.4Q34,-28 37,-7M30,-44.4Q24,-30 27,-9M22,-51.6Q14,-34 17,-11', 1.2, CHALK)
const backSoon = () => {
  const a = sign('BACK', 12, 1.8), b = sign('SOON', 12, 1.8)
  return at(4, 0, line('M-26,2L-22,-60M26,2L22,-60M-28,-58L28,-58', 2.8) + at(0, -58, `<g class="sway">${line('M-12,0L-14,11M12,0L14,11', 1.2)}${slip('M-34,10L33,8L35,44L-35,45Z', CHALK, 1.8, 1.2, 1.6)}${at(-a.w / 2, 25, a.svg)}${at(-b.w / 2, 40.6, b.svg)}</g>`) + at(-27, -46, hungCap(), -12, 0.74))
}
const rainCloud = () => slip('M-44,-68C-60,-70-58,-88-42,-86C-40,-99-18,-101-12,-91C-4,-102 20,-100 24,-89C40,-95 56,-86 48,-76C50,-66 36,-64 26,-67C6,-63-24,-64-44,-68Z', INK, 0, 0, 1.6) + line('M-38,-78q4,-8 12,-6M-6,-86q8,-8 16,-3', 1.4, CHALK)
// All of it is one drawing that moves down by the gap between two drops, so it costs one move and never seems to start over.
const rain = () => `<g class="rain still">${line([0, 1, 2, 3, 4, 5, 6].flatMap((i) => [0, 1].map((k) => `M${-44 + i * 15 - k * 5},${-66 + ((i * 2) % 5) * 5 + k * 24}l-2,9`)).join(''), 1.8, CHALK)}</g>`
// his umbrella: one panel is gone down to the bare ribs, and one hangs from its last thread
const umbrella = () => at(56, -49, line('M0,-24V-31', 2.4) + line('M0,-22V22L6,27L1,42', 2.6) + line('M1,42C-1,51-13,50-11,41', 3.4) +
  slip('M0,-24C-16,-24-28,-14-29,2Q-21,-5-14,1C-13,-10-8,-19 0,-24Z', HAM, 1, 0.6, 1.6) + slip('M0,-24C-8,-19-13,-10-14,1Q-7,-6 1,1C2,-8 2,-16 0,-24Z', CHALK, 1, 0.6, 1.6) + line('M0,-24C8,-20 13,-11 14,0', 1.6) + fill('M1,-10L5,-8L3,-4L7,-1L1,1Z', HAM) +
  slip('M0,-24C16,-24 26,-16 29,-6L33,8L27,5L24,14L19,4L14,0C13,-11 8,-20 0,-24Z', HAM, 1, 0.6, 1.6), 12, 0.94)
// gone, and nobody has read what he left: a letter with the seal still on it, on his chair, and his cap on the back
const letter = () => at(-2, 0, at(0, 0, chair(), 0, 1.3) + at(-33, -45, hungCap(), -16, 0.6) + at(6, -39, slip('M-19,-13L20,-15L21,11L-18,13Z', CHALK, 1.4, 1, 1.5) + line('M-19,-13L2,3L20,-15M-18,13L-5,-2M21,11L8,-3', 1.2) + fill('M-4,0C-6,-5-1,-7 1,-5C4,-8 8,-5 7,-1C10,2 6,7 3,6C-1,8-5,4-4,0Z', TOB) + line('M0,1L2.4,3.4L4.6,-1.4', 1.3, CHALK), -7), 0, 1.18)
// somebody is in there
const fog = (L) => {
  const wisp = (x, y, k, d = 'M-62,1C-46,0-54,-13-36,-14C-18,-18-8,-9 8,-13C22,-17 30,-16 34,-10C38,-3 48,-4 62,-2C40,5-34,6-62,1Z') => at(x, y, slip(d, CHALK, 1.6, 1, 1.5) + line('M-34,-6C-30,-10-24,-9-25,-6C-26,-4-29,-5-28,-7M2,-6C10,-9 18,-10 24,-6', 1.2, DUSK), 0, k, Math.abs(k))
  return pilot(L, -8, -34, -5, 'wide', 'flat') + `<g class="drift">${wisp(-10, -30, 0.92)}</g>` + at(38, -31, line('M4,14Q6,4 1,-1', 8) + line('M4,14Q6,4 1,-1', 5.6, L.coat) + hand(0, -4, L.skin, 'open', -8)) + `<g class="drift" data-s="animation-delay:-2.6s">${wisp(14, -16, -1.05)}</g><g class="drift" data-s="animation-delay:-4s">${wisp(-6, 0, 1.12)}</g>`
}

// ---- done, and more than three of them: the pool party ----
// One head for each of them, as many as the pool holds, and no two of them do the same thing. (0,0) is the middle of
// the water. Somebody is always in the air.
const SKIN = [CHALK, HAM, TOB], FELT = [TOB, PIST, TOB, INK], PALE = [PIST, CHALK]
const MUG = ['M-6.6,1C-10,-12 8,-14 7.4,-4C7.4,2-4,4-6.6,1Z', 'M-7,-10C-2,-12 4,-12 7,-10L7.6,0C5,3-5,3-7,1Z', 'M-5.6,1C-9,-4-7,-16 1,-15C8,-15 7,-7 7,-3C7,3-3,3-5.6,1Z']
// eye: '' open, 'shut', 'gog' (goggles on). top: 0 the flying cap, 1 a party hat over it.
const mug = (i, eye = '', top = 0) => {
  const k = SKIN[i % 3], c = k === TOB ? PALE[i % 2] : FELT[i % 4], tall = i % 3 === 2 ? -2.4 : 0
  const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CHALK}" stroke="${INK}" stroke-width="1.4"/>`
  return slip(MUG[i % 3], k, 0.7, 0.4, 1.2) + slip('M6,-7C11,-9 13,-3 7,-2.6Z', k === TOB ? TOB : HAM, 0.3, 0.2, 1.1) + (eye === 'shut' ? line('M-1,-5q1.6,1.6 3,0M3.6,-5.4q1.4,1.4 2.6,-.2', 1.2) : eye ? '' : dot(1, -5, 1.1) + dot(5, -5.2, 1.1)) + line(i % 2 ? 'M0,-1.4q2.8,2.6 5.6,-.4' : 'M0,-.8q3,1.4 5,-.6', 1.1) +
    slip(`M7,${-9 + tall}C5,${-16 + tall}-9,${-16 + tall}-9,-7C-10,-3-8,2-6,3C-4,2-4,-3-3.6,-6C-1,${-9 + tall} 4,${-10 + tall} 7,${-9 + tall}Z`, c, 0.5, 0.3, 1.2) + (eye === 'gog' ? line('M-8,-6L-1,-6', 1.6) + ring(1, -5.4, 2.7) + ring(6, -5.6, 2.5) : ring(0, -11 + tall, 2) + ring(4.8, -11 + tall, 2)) +
    (top ? slip(`M-6,${-13 + tall}L0,${-26 + tall}L5,${-14 + tall}Z`, [HAM, CHALK, DUSK][i % 3], 0.5, 0.3, 1.1) + dot(0, -26 + tall, 1.7, CHALK) : '')
}
const wet = (w = 13) => line(`M${-w},6q3,-2.4 ${f(w / 2)},0t${f(w / 2)},0t${f(w / 2)},0t${f(w / 2)},0`, 1.1, CHALK)
const thin = (d, c) => line(d, 4.2) + line(d, 2, c)
const glass = (x, y, r = 0) => at(x, y, slip('M-3.4,-5L3.4,-5L2.2,3L-2.2,3Z', CHALK, 0.4, 0.3, 1) + line('M1,-5L4,-11', 1), r)
const trunk = (i) => slip('M-5.6,11L5.6,11L4,1L-4,1Z', [CHALK, HAM, PIST][(i + 1) % 3], 0.6, 0.3, 1.1) + line('M-5,4h10M-5.4,7.6h10.8', 1.2)
const rest = (i, more = '') => thin('M-2,10L6,11L7,19M2,10L11,11L12,18', SKIN[i % 3]) + trunk(i) + mug(i, i % 4 === 1 ? 'shut' : '', i % 3 === 0) + more

const PARTY = {
  // the one with the good shoes: a swan dive that will not end as one
  diver: (i) => thin('M-12,-3L-25,-9M-12,-1L-26,-1', SKIN[i % 3]) + fill('M-24,-12L-27,-13L-31,-6L-28,-5Z') + fill('M-25,-4L-28,-4L-31,3L-27,3Z') + slip('M1,-5C-4,-8-12,-7-14,-3C-13,1-5,4 1,3Z', CHALK, 0.6, 0.3, 1.2) + line('M-4,-6L-3,3M-9,-6L-8,1.6', 1.6) + thin('M-1,-4L4,-17M0,2L7,14', SKIN[i % 3]) + at(4, 1, mug(i, 'gog'), 22),
  // the next one, who has just looked down
  next: (i) => thin('M-2,11L1,17L-3,23M3,11L0,17L4,23', SKIN[i % 3]) + fill('M-6,22h6v2h-6ZM1,22h7v2h-7Z') + trunk(i) + at(0, 0, mug(i)) + thin('M-4,3L-8,7L-2,10M4,3L8,7L2,10', SKIN[i % 3]),
  lilo: (i) => slip('M-27,-1L20,-8C27,-9 30,-3 24,-1L-21,8C-30,9-33,1-27,-1Z', HAM, 0.8, 0.5, 1.3) + line('M-14,-3L-8,5.4M-3,-4.6L3,3.2M8,-6.2L14,1', 1.2) + thin('M4,-6L15,-13L20,-5M3,-4L21,-6', SKIN[i % 3]) + slip('M-13,-9L5,-8L4,-1L-12,1Z', CHALK, 0.4, 0.3, 1.1) + line('M-7,-9v9M-1,-8.6v8.4', 1.3) + at(-17, -5, mug(i, 'gog'), -52) + thin('M-8,-6L-2,-15', SKIN[i % 3]) + glass(-1, -19) + wet(26),
  // upside down, in his office shoes
  legs: (i) => thin('M-2,5L-5,-8L-2,-19M3,5L5,-7L13,-15', SKIN[i % 3]) + fill('M-5,-18L0,-19L1,-22L9,-25L8,-28L-2,-26Z') + fill('M11,-13L15,-17L13,-19L16,-27L13,-29L8,-19Z') + wet(10),
  duck: (i) => mug(i, '', i % 2) + thin('M-5,3L-9,-6M6,3L11,-3', SKIN[i % 3]) + slip('M-13,4C-13,-1 13,-1 13,4C13,9-13,9-13,4Z', CHALK, 0.5, 0.4, 1.2) + slip('M10,4C8,-4 9,-10 14,-10C19,-10 19,-4 16,-2C17,2 16,5 13,6Z', CHALK, 0.5, 0.3, 1.2) + fill('M18,-7L24,-5.4L18,-3.6Z', TOB) + line('M18,-7L24,-5.4L18,-3.6Z', 1) + dot(14.4, -7, 1.1) + at(0, 4, wet(15)),
  banjo: (i) => rest(i) + at(1, 6, slip('M-7,0C-7,-6 5,-6 5,0C5,6-7,6-7,0Z', CHALK, 0.5, 0.3, 1.2) + line('M4,-2L20,-9', 2.6) + dot(-1, 0, 1.6)) + thin('M4,2L13,3L15,-1', SKIN[i % 3]) + cels(0.5, thin('M-4,3L-8,8L-1,8', SKIN[i % 3]), thin('M-4,3L-9,6L-2,3', SKIN[i % 3])),
  toast: (i) => rest(i, thin('M4,3L11,-3', SKIN[i % 3]) + glass(12, -7, 8)),
  snorkel: () => fill('M-6,4C-7,-4 7,-4 6,4Z', TOB) + line('M-6,4C-7,-4 7,-4 6,4', 1.2) + line('M-8,4L-8,-9L-5,-12', 2.6) + `<circle cx="1" cy="1" r="2.4" fill="${CHALK}" stroke="${INK}" stroke-width="1.2"/>` + cels(1.6, line('M-5,-15q3,-5 6,-1M-6,-16q-2,-5-5,-2', 1.2, CHALK), dot(-3, -17, 1.2, CHALK)) + wet(10),
  tall: (i) => thin('M-4,0L-8,-8M5,0L9,-7', SKIN[(i + 1) % 3]) + at(1, -15, thin('M-3,10L-7,17M4,10L9,16', SKIN[i % 3]) + trunk(i) + mug(i, '', 1) + thin('M-4,3L-13,-5M4,3L13,-7', SKIN[i % 3])) + mug(i + 1) + wet(),
  // up to the neck, arms up, for the ball
  catch: (i) => thin('M-5,4L-10,-9M6,4L10,-10', SKIN[i % 3]) + mug(i, i % 2 ? 'gog' : '') + wet(),
  swim: (i) => (i % 2 ? thin('M-5,4L-12,-3', SKIN[i % 3]) : thin('M6,4L13,-2', SKIN[i % 3])) + mug(i, ['', 'gog', 'shut', ''][i % 4], i % 5 === 0) + wet(),
  back: (i) => at(0, 2, mug(i, 'shut'), -64) + thin('M4,3L16,1', SKIN[i % 3]) + fill('M15,2L16,-5L19,-5L19,2Z') + wet(17),
}
// who comes first: [what, x, y, turned to the left, held still (0), bobbing (1)]
const GUESTS = [
  ['diver', 45, -43, 1], ['lilo', -50, 5], ['duck', -3, -5, 0, 1], ['legs', 57, -1], ['banjo', -66, -26], ['next', 87, -50, 1], ['catch', -17, 12], ['catch', 39, 13, 1], ['toast', -9, -33], ['toast', 17, -32, 1],
  ['snorkel', 71, 9, 0, 1], ['tall', -36, -10], ['swim', -80, 1, 0, 1], ['swim', 64, -13, 1], ['swim', 22, -14], ['back', -4, 15, 0, 1], ['swim', -62, -13, 1, 1], ['swim', -48, 15], ['swim', 84, 0, 1], ['swim', 20, 14, 0, 1], ['swim', 42, -13, 1],
]
function pool(n) {
  let left = n
  const who = GUESTS.filter(([what]) => { const k = what === 'tall' ? 2 : 1; return k <= left && ((left -= k), true) }), big = n <= 4 ? 1.3 : n <= 8 ? 1.14 : 1, players = who.filter(([what]) => what === 'catch').length
  const put = ([what, x, y, back, bob], i) => {
    const it = what === 'diver' ? `<g class="dive">${at(0, 0, PARTY.diver(i + 1), -14, -1, 1)}</g>` : at(0, 0, PARTY[what](i + 1), 0, back ? -1 : 1, 1)
    return at(x, y, bob ? `<g class="bob" data-s="animation-delay:${f(-i * 0.45)}s">${it}</g>` : it, 0, big)
  }
  const order = who.map((g, i) => ({ g, i })).sort((a, b) => a.g[2] - b.g[2]), dry = ({ g }) => g[0] === 'diver' || g[0] === 'next'
  const board = line('M78,6L80,-24M92,4L90,-24M79,-4h12M79,-13h12', 2.2) + slip('M52,-28L97,-27L97,-23L52,-25Z', CHALK, 0.6, 0.6, 1.4)
  return slip('M-96,0C-97,-34 97,-34 96,0C97,34-97,34-96,0Z', CHALK, 1.4, 1.4, 1.6) + fill('M-88,1C-88,-26 88,-26 88,1C88,27-88,27-88,1Z', NIGHT) + line('M-88,1C-88,-26 88,-26 88,1C88,27-88,27-88,1Z', 1.3) + line('M-60,-10q5,-3 10,0t10,0M20,-16q4,-3 8,0t8,0M-14,2q4,-3 8,0t8,0M50,2q4,-3 8,0', 1.1, CHALK) +
    order.filter((o) => o.g[2] < -20 && !dry(o)).map(({ g, i }) => put(g, i)).join('') + board + order.filter((o) => o.g[2] >= -20).map(({ g, i }) => put(g, i)).join('') +
    (players > 1 ? at(-17, -8, `<g class="ball">${`<circle r="5.4" fill="${HAM}" stroke="${INK}" stroke-width="1.3"/>` + line('M-5,-1Q0,-4 5,-1M0,-5Q3,0 0,5', 1.1)}</g>`) : '') +
    at(30, 0, `<g class="drops still">${line('M-10,2L-17,-8M-4,0L-7,-13M3,0L5,-13M9,2L16,-7', 2, CHALK)}</g>`) + order.filter(dry).map(({ g, i }) => put(g, i)).join('')
}

// what sits on the cloud, where its eyes are when they are open, and whether it may be turned round
const SCENE = {
  working: (p, L) => ({ svg: typist(L), eyes: pilotEyes(L, -9, -42), turn: true }),
  due: (p) => ({ svg: deckChair() + clockOnAPole(p.clockAt) }),
  late: (p) => ({ svg: web() + deckChair() + spider() + clockOnAPole(p.clockAt) }),
  done: (p, L) => ({ svg: standing('hammock', L), turn: true }),
  asked: (p, L) => ({ svg: at(-10, -7, standing('phone', L)), turn: true }),
  asksYou: (p, L) => ({ svg: standing('wave', L), eyes: pilotEyes(L, 0, -46), turn: true }),
  paused: () => ({ svg: backSoon() }),
  stuck: (p, L) => ({ svg: at(0, 0, rainCloud() + at(-4, 4, standing('soaked', L)) + rain() + umbrella(), 0, 0.95), eyes: pilotEyes(L, -1, -31), turn: true }), // a little smaller: his rain has to fit under the window's edge
  stopped: () => ({ svg: letter() }),
  unknown: (p, L) => ({ svg: fog(L), eyes: pilotEyes(L, -8, -36), turn: true }),
}
// nobody dark against the evening sky
const lit = (L) => (L.coat === INK || L.coat === DUSK ? { ...L, coat: L.skin === HAM ? CHALK : HAM, tie: L.tie && INK } : L)
const FACES = Array.from({ length: 24 }, (_, n) => face(n))
// a folded cloud: two or three of them, small, each with a face and a beat of its own
const FEW = { 2: [[-46, 0], [48, 2]], 3: [[2, -4], [-64, 0], [66, 2]] }
function few(scene, p, L) {
  const n = Math.min(3, p.count), first = Math.max(0, FACES.indexOf(L))
  return FEW[n].map(([x, y], i) => at(x, y, `<g data-s="--p:${f(i * -0.17)}s">${scene(p, lit(FACES[(first + i * 7) % 24])).svg}</g>`, 0, n === 2 ? 0.74 : 0.64)).join('')
}

export function drawCloud(p, L, w, h, right) {
  // k: a figure is up to 100 units tall and stands 20 deep in the cloud; it has to stay inside its own place
  const body = 84, y = h - body - 4, k = Math.min(w / 227, h / 194, 1.05, y / 80), party = p.kind === 'done' && p.count > 1
  const scene = SCENE[p.kind] ?? SCENE.unknown, many = p.count > 1
  const it = party ? { svg: pool(p.count) } : many ? { svg: few(scene, p, L), turn: scene(p, L).turn } : scene(p, lit(L)), turned = right && it.turn
  const figure = party ? at(w / 2, y - 5, it.svg, 0, Math.min(1.1, w / 208, (y - 1) / (p.count <= 4 ? 76 : 70))) : at(w / 2, y + 20 * k, it.svg, 0, turned ? -k : k, k)
  const d = shape(w - 6, body)
  return {
    svg: `<g data-jump="">${figure}</g>` + at(3, y, `<path d="${d}" fill="${p.kind === 'asksYou' ? TAXI : CHALK}" transform="translate(2.4 1.8)"/>` + line(d, 1.6)),
    marks: { head: it.eyes ? [w / 2 + it.eyes[0] * (turned ? -k : k), y + 20 * k + it.eyes[1] * k] : null, belly: { x: w * 0.08, y: y + 33, w: w * 0.84, h: 44 } },
  }
}
