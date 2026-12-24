// A room: a desk with its person, in every state the board knows.
//
//   picture(person, room, { out, coming, jolt })  what the drawing depends on, and nothing else. Its text is the
//                                                 redraw key. jolt: a message has just landed, and it shows in the face
//   drawRoom(picture, L, w, h, scale)             { wall, svg, marks: { head, plate } }
//   drawForRent(w, h)                               the same, for an empty room
//   WALL                                          the color of a wall says how somebody is
//
// drawRoom draws in units: (0,0) is the floor at the end away from the shaft, x runs to w / scale at the shaft, up is
// minus. The stage scales it and turns it round for the right side of the building; marks are in the same units.
// drawForRent draws in pixels from the room's top left corner and is never turned round.
import { CHALK, DUSK, HAM, INK, NIGHT, PIST, TOB, at, box, cactus, canister, carton, cels, cobweb, dot, f, fill, lampy, line, measure, rnd, seed, sign, slip, typewriter, zeds } from './pen.mjs'
import { arm, chair, gaze, hand, head, leg, limb, rise, shoe, torso } from './people.mjs'

export const css = `
.fly{animation:fly .96s steps(1) infinite}
@keyframes fly{0%{transform:translate(0,0) rotate(0)}13%{transform:translate(-9px,-8px) rotate(-30deg)}26%{transform:translate(-22px,-13px) rotate(-75deg)}39%{transform:translate(-42px,-14px) rotate(-120deg)}52%{transform:translate(-62px,-8px) rotate(-170deg)}65%{transform:translate(-76px,8px) rotate(-200deg)}78%{transform:translate(-84px,30px) rotate(-240deg);opacity:1}91%,100%{transform:translate(-84px,30px) rotate(-240deg);opacity:0}}
.nod{animation:nod 1.92s steps(1) infinite}
@keyframes nod{0%{transform:translate(0,1.4px)}25%{transform:none}50%{transform:translate(0,1.4px)}75%,100%{transform:none}}
.rattle{animation:rattle .5s steps(1) infinite}
@keyframes rattle{0%{transform:rotate(-1.5deg)}25%{transform:rotate(3deg) translate(0,1px)}50%{transform:rotate(-.5deg)}75%,100%{transform:rotate(4deg) translate(0,1.4px)}}
.swoon{animation:swoon 3s steps(1) infinite}
@keyframes swoon{0%,100%{transform:rotate(-3deg)}12.5%{transform:rotate(-1deg)}25%{transform:rotate(2.5deg)}50%{transform:rotate(4deg) translate(0,1px)}62.5%{transform:rotate(1.5deg)}75%{transform:rotate(-1.5deg)}}
.tune{animation:tune 3s steps(1) infinite}
@keyframes tune{0%{transform:translate(6px,12px) scale(.6);opacity:1}16%{transform:translate(1px,7px) scale(.8) rotate(8deg)}33%{transform:translate(3px,2px) rotate(-8deg)}50%{transform:translate(-2px,-3px) rotate(8deg)}66%{transform:translate(1px,-8px) rotate(-8deg);opacity:1}83%,100%{transform:translate(1px,-8px);opacity:0}}
.sweat{animation:sweat 1s steps(1) infinite}
@keyframes sweat{0%{transform:none;opacity:1}25%{transform:translate(-4px,-3px)}50%{transform:translate(-9px,-3px);opacity:1}75%,100%{transform:translate(-9px,-3px);opacity:0}}
.wind{animation:wind 2.8s steps(1) infinite}
@keyframes wind{0%,100%{transform:rotate(0)}20%{transform:rotate(-14deg)}35%{transform:rotate(-26deg)}65%{transform:rotate(-10deg)}}
.teeter{animation:teeter 1.3s steps(1) infinite}
@keyframes teeter{0%{transform:rotate(3deg)}18%{transform:rotate(7deg)}36%{transform:rotate(9deg)}50%{transform:rotate(4deg)}68%{transform:rotate(-2deg)}86%{transform:rotate(-4deg)}}
.run{animation:run 3.6s steps(1) infinite}
@keyframes run{0%{transform:translate(0,0)}6%{transform:translate(calc(var(--sp)*.12),-1.5px)}12%{transform:translate(calc(var(--sp)*.24),0)}18%{transform:translate(calc(var(--sp)*.36),-1.5px)}24%{transform:translate(calc(var(--sp)*.5),0)}30%{transform:translate(calc(var(--sp)*.64),-1.5px)}36%{transform:translate(calc(var(--sp)*.76),0)}42%{transform:translate(calc(var(--sp)*.88),-1.5px)}50%{transform:translate(var(--sp),0) scaleX(-1)}56%{transform:translate(calc(var(--sp)*.88),-1.5px) scaleX(-1)}62%{transform:translate(calc(var(--sp)*.76),0) scaleX(-1)}68%{transform:translate(calc(var(--sp)*.64),-1.5px) scaleX(-1)}74%{transform:translate(calc(var(--sp)*.5),0) scaleX(-1)}80%{transform:translate(calc(var(--sp)*.36),-1.5px) scaleX(-1)}86%{transform:translate(calc(var(--sp)*.24),0) scaleX(-1)}93%{transform:translate(calc(var(--sp)*.12),-1.5px) scaleX(-1)}}
.plane{animation:plane 3.6s steps(1) infinite}
@keyframes plane{0%,30%{transform:none;opacity:0}34%{transform:translate(3px,-5px) rotate(-20deg);opacity:1}40%{transform:translate(9px,-11px) rotate(-30deg)}46%{transform:translate(16px,-14px) rotate(-8deg)}52%{transform:translate(20px,-9px) rotate(40deg)}58%{transform:translate(17px,-1px) rotate(110deg)}64%{transform:translate(8px,-3px) rotate(190deg)}70%{transform:translate(7px,4px) rotate(120deg)}76%{transform:translate(12px,13px) rotate(80deg);opacity:1}94%,100%{transform:translate(12px,13px) rotate(80deg);opacity:0}}
.n2>.cel.t1{animation:t1 3.6s steps(1) infinite}.n2>.cel.t2{animation:t2 3.6s steps(1) infinite}
@keyframes t1{0%{opacity:1}30%{opacity:0}78%{opacity:1}}@keyframes t2{0%{opacity:0}30%{opacity:1}78%{opacity:0}}
.drip{animation:drip 2.8s steps(1) infinite}
@keyframes drip{0%,55%{transform:none;opacity:0}60%{transform:none;opacity:1}68%{transform:translate(0,6px);opacity:1}76%{transform:translate(0,13px);opacity:1}84%,100%{opacity:0}}
.swing{animation:swing 1.5s steps(1) infinite}
@keyframes swing{0%,100%{transform:rotate(-9deg)}25%{transform:rotate(-5deg)}50%{transform:rotate(-2deg)}75%{transform:rotate(-6deg)}}
@media (prefers-reduced-motion:reduce){svg .run{transform:translate(calc(var(--sp)*.5),0)}svg .swing{transform:rotate(-9deg)}}
`

const DESK = -32 // the desk's top
const PLATE = 15 // the figure's plate, in pixels: its words are 13 px whatever the room's size
// At work, idle, gone or asleep in the dark, or in a state the page does not know. The idle wall is deeper than HAM, so
// that a ham face stands out from it; the break room, where the idle sit, has it too.
export const WALL = { busy: PIST, idle: '#D9958F', dark: NIGHT, unknown: '#DAD4CC' }

// ---- things on and around a desk ----
const desk = (x, w, busiest) => line(`M${x + 6},${DESK + 4}L${x + 3},0M${x + w - 6},${DESK + 4}L${x + w - 3},0`, 2.4) +
  (busiest ? slip(`M${x + w - 48},${DESK + 4}L${x + w - 8},${DESK + 4}L${x + w - 10},-2L${x + w - 46},-2Z`, TOB, 2, 1) + line(`M${x + w - 42},-20h28M${x + w - 42},-11h28M${x + w - 31},-24h6M${x + w - 31},-15.6h6M${x + w - 31},-6.6h6`) : '') +
  slip(`M${x},${DESK}L${x + w},${DESK - 0.6}L${x + w - 1},${DESK + 5}L${x + 1},${DESK + 5}Z`, TOB, 1.6, 1)
// the context window: a pile of paper, `tall` units at 100%
function stack(x, pct, wrap, tall) {
  const h = Math.max(3, pct * tall), n = Math.max(1, Math.round(h / 3.4)), t = h / n
  let s = '', y = 0
  for (let i = 0; i < n; i++) {
    const j = (rnd() - 0.5) * (wrap ? 7 : 3.4)
    s += slip(`M${f(-13 + j)},${f(y)}L${f(13 + j)},${f(y - (rnd() - 0.5))}L${f(13 + j + rnd() * 2)},${f(y - t)}L${f(-13 + j)},${f(y - t)}Z`, CHALK, 1, 0.4, 1.1)
    y -= t
  }
  return at(x, DESK, wrap ? `<g class="teeter">${s}</g>` : s)
}
function basket(x, n) {
  let c = ''
  for (let i = 0; i < Math.min(n, 5); i++) c += canister(-6 + (i % 3) * 7, -15 - Math.floor(i / 3) * 8 - (i % 2) * 3, -62 + i * 34)
  if (n > 5) c += canister(-10, -27, 12) + canister(9, -28, -20) + canister(0, -33, 80)
  return at(x, DESK, c + slip('M-16,-13L16,-13L12,0L-12,0Z', DUSK, 1.2, 0.8) + line('M-14,-9L14,-9M-13,-5L13,-5M-7,-13L-6,0M0,-13L0,0M7,-13L6,0', 0.9))
}
// the pipe's mouth, 70 units above the floor
const mouthOf = (x, top) => at(x, 0, line(`M-6,${top}L-6,-78C-6,-74-9,-72-12,-70L12,-70C9,-72 6,-74 6,-78L6,${top}`, 1.5) + fill(`M-5.2,${top}L-5.2,-78C-5.2,-74-8,-72-10,-71L10,-71C8,-72 5.2,-74 5.2,-78L5.2,${top}Z`, CHALK) + `<ellipse cx="0" cy="-70" rx="12" ry="2.6" fill="${INK}"/>`)
const spider = (x, y, l) => line(`M${x},${y}v${l}`, 0.7) + at(x, y + l, dot(0, 3, 3) + line('M-2,2L-6,-1M-2,3L-7,3M-2,4L-6,7M2,2L6,-1M2,3L7,3M2,4L6,7', 0.9) + dot(-1, 2.4, 0.8, CHALK) + dot(1.2, 2.4, 0.8, CHALK))
const paper = () => slip('M-6,-7L5,-8L7,6L-5,8Z', CHALK, 0.8, 0.5, 1.1) + line('M-3,-3l6,-.6M-2.6,0l6,-.6M-2.2,3l5,-.6', 0.8)
const crumple = (x, y, r = 4) => at(x, y, slip(`M${-r},0L${-r * 0.8},${-r}L0,${-r * 1.5}L${r},${-r}L${r * 1.1},0L0,${r * 0.2}Z`, CHALK, 0.6, 0.3, 1) + line(`M${-r * 0.4},${-r * 0.4}L${r * 0.2},${-r}L${r * 0.5},${-r * 0.3}`, 0.8))
const dart = () => slip('M12,0L-10,-7L-5,0L-9,4Z', CHALK, 0.6, 0.4, 1.1) + line('M12,0L-5,0', 0.9)

// ---- helpers: an intern is an agent of a workflow, the coat is a plain helper ----
// An edge of the wall's color round an intern keeps him apart from the desk and the legs he runs past.
function intern(i, wall, runs = true) {
  const c = [INK, DUSK, TOB][i % 3], legs = (a, b) => line(`M-1,-9L${a},0M1,-9L${b},0`, 2) + line(`M${a},0h3M${b},0h3`, 2.2)
  return line('M-4,-8L3,-8L4,-17M-6,-17C-9,-29 8,-31 8,-21C8,-17 0,-15-6,-17M5,-17L12,-18L12.6,-9L6,-8.6Z', 5, wall) + (runs ? cels(0.5, legs(-7, 6), legs(1, -1)) : legs(-7, 6)) + slip('M-4,-8L3,-8L4,-17L-2,-17Z', c, 0.8, 0.4, 1.1) + slip('M-6,-17C-9,-29 8,-31 8,-21C8,-17 0,-15-6,-17Z', i % 2 ? HAM : CHALK, 0.8, 0.4, 1.2) + dot(3.4, -23, 1) + line('M8,-22l3,1.4', 1.3) + (i % 3 ? fill('M-7,-22C-8,-31 4,-32 7,-26Z') : line('M-2,-28l-3,-4M0,-29l0,-4', 1.2)) + slip('M5,-17L12,-18L12.6,-9L6,-8.6Z', CHALK, 0.6, 0.4, 1.1) + line('M1,-14L7,-12', 1.6)
}
// As many as the words say, so that they can be counted: they run up and down in single file, and each turns a beat
// after the one before him. More than eight are a crowd: small, and two rows deep from wall to wall. `floors` are the
// free pieces of floor, [from, to]; --sp is how far they run.
const MOST = 8, WIDE = 22 // an intern with his paper
function crew(n, floors, wall) {
  const front = Math.min(n, MOST), long = floors.map(([a, b]) => b - a), last = floors.length > 1 ? Math.round((front * long[1]) / (long[0] + long[1])) : 0, share = [front - last, last]
  const k = Math.min(1, ...floors.map((_, i) => long[i] / (share[i] * WIDE + 6))), run = (x, sp, late, who) => at(x, 0, `<g class="run" data-s="animation-delay:${f2(late)}s;--sp:${f(sp / k)}px">${who}</g>`, 0, k)
  if (n > MOST) return floors.map(([a, b]) => {
    const m = Math.floor((b - a - 12) / 17), rank = (y, late, first) => at((a + b) / 2 - 3, y, `<g class="run" data-s="animation-delay:${late}s;--sp:6px">${Array.from({ length: m }, (_, j) => at(17 * (j - (m - 1) / 2), j % 2, intern(j * 5 + first, wall, false), 0, 0.72)).join('')}</g>`)
    return rank(-9, 0, 1) + rank(0, -1.8, 3)
  }).join('')
  let row = '', who = 0
  floors.forEach(([a], i) => {
    const m = share[i], free = long[i] - (WIDE + 5) * k, gap = m > 1 ? Math.max(WIDE * k, Math.min(40, (free - 24) / (m - 1))) : 0, sp = Math.min(140, free - gap * (m - 1)), x = a + (WIDE / 2 + 2.5) * k
    for (let j = 0; j < m; j++) row += run(x + gap * j, sp, -0.125 * j, intern(who++, wall))
  })
  return row
}
const f2 = (n) => +n.toFixed(3)
// Two small helpers in one trench coat. All line and no color, as the hollow lamp on the board: `wall` is what is behind.
const coat = (wall) => line('M-7,-6L-8,0h5M6,-6L7,0h5M-2,-5L-2,0h4', 1.8) + slip('M-13,-7C-12,-22-11,-32-5,-38L6,-38C11,-31 12,-21 14,-7Z', wall, 0, 0, 1.6) +
  line('M-5,-38L0,-29L6,-38M1,-29L1,-25M1,-13L1,-7M-9,-33C-15,-28-17,-20-16,-12M10,-33C16,-29 18,-22 17,-14M-16,-12l-2,3M-16,-12l1,3M17,-14l2,3M17,-14l-1,3', 1.3) +
  slip('M-6,-25C0,-28 8,-27 11,-24C9,-14-4,-13-6,-25Z', INK, 0, 0) + [0, 6].map((x) => `<circle cx="${x}" cy="-21" r="2.5" fill="${CHALK}"/>` + dot(x + 0.9, -20.6, 1)).join('') +
  slip('M-7,-39C-9,-51 8,-52 8,-41C6,-37-4,-36-7,-39Z', wall, 0, 0, 1.5) + slip('M-15,-46L15,-48C12,-51 8,-50 7,-51C7,-60-5,-60-7,-50C-9,-49-13,-49-15,-46Z', wall, 0, 0, 1.6) + line('M-6,-51L7,-52', 2) + line('M8,-44l5,2l-5,1M2,-44h3', 1.4)

// The busiest one has a picture of itself on the wall, where the pose leaves the wall free. Not a head that flinches.
const portrait = (L, x, y, air) => at(x, -Math.min(-y, air - 17), line('M-9,-13L0,-19L9,-14', 1) + slip('M-13,-14L13,-13L12,15L-13,14Z', TOB, 1.4, 1, 1.4) + fill('M-9.5,-10.5L9.6,-10L9,11.400L-9.5,11Z', CHALK) +
  at(-2, 7, slip('M-7,4C-7,-2 9,-2 10,4Z', L.coat, 0, 0, 1) + head(L, 0, -1, 0, 'calm', 'smile', { s: 0.34 }).replace(' data-head=""', '')), -4)

// ---- what only one pose needs ----
const seat = (r = 0) => at(0, 0, chair(), r, 1, 0.88) // a little lower than the chair as drawn: every head has to clear the pipe
const under = () => leg(2, -18, 22, -24, 15, -2, 8) + leg(-2, -18, 16, -25, 6, -1, -4)
const pushed = (p) => (p.wrap || p.coats ? 6 : -12) // where an empty chair is left: clear of what stands beside it
const flying = (n, air) => Array.from({ length: n }, (_, i) => at(56, -Math.min(58, air - 23), `<g class="fly still" data-s="animation-delay:${f((-0.96 * i) / n * 100) / 100}s">${paper()}</g>`)).join('')
const drops = (x, y) => [0, -0.4].map((d, i) => at(x - i * 5, y + i * 8, `<g class="sweat still" data-s="animation-delay:${d}s">${slip('M3,0C-1,-3-5,-1-5,2C-4,5-1,4 3,0Z', CHALK, 0, 0, 1)}</g>`)).join('')
const steam = (x, y) => at(x, y, cels(1, line('M0,0c-4,-4 4,-6 0,-11M5,0c-4,-4 4,-6 0,-11', 1.1), line('M0,0c4,-4 -4,-6 0,-11M5,0c4,-4 -4,-6 0,-11', 1.1)))
const mug = () => slip('M-5,-10L5,-10L4,0L-4,0Z', CHALK, 0.6, 0.4) + line('M5,-8c5,-1 5,5 0,5', 1.3)
// The typewriter is on fire: three tongues out of the carriage, and one fat white cloud of smoke behind them.
const blaze = (k) => at(0, 0, slip('M-13,3C-20,-5-13,-9-14,-17C-8,-14-7,-9-6,-8C-6,-15-1,-17-1,-25C6,-19 6,-12 7,-9C10,-10 11,-13 10,-17C16,-12 17,-3 12,3Z', TOB, 0.8, 0.5, 1.4) + fill('M-6,3C-10,-3-5,-5-5,-9C-2,-7-2,-4-1,-4C1,-6 1,-9 1,-12C5,-8 4,-5 5,-4C7,-5 7,-6 7,-7C10,-3 9,1 6,3Z', CHALK), 0, k, 1)
const smoke = (k) => at(0, 0, slip('M-9,0C-20,2-22,-10-14,-12C-18,-22-4,-27 0,-19C5,-28 20,-23 15,-12C23,-9 20,3 9,0Z', CHALK, 0.8, 0.5, 1.6) + line('M-15,-5C-14,-9-9,-9-9,-5M4,-17C5,-22 12,-20 10,-16M12,-4C13,-8 17,-7 17,-4M-10,-17C-10,-20-6,-21-5,-18', 1.2), 0, k, 1)
const pennant = () => line('M0,0L3,-25', 1.8) + slip('M3,-25L20,-19L4,-13Z', TOB, 0.6, 0.4)
const note = (two) => (two ? fill('M-4,3a3.4,2.6 0 1 0 0.1,0ZM7,1a3.4,2.6 0 1 0 0.1,0Z') + line('M-1,5L0,-8L10,-10L10,3M0,-5L10,-7', 1.6) : fill('M-2,3a3.6,2.8 0 1 0 0.1,0Z') + line('M1.4,5L2,-9C4,-4 9,-5 7,1', 1.6))
// a sheet of a big heap
const leaf = (x, y, r) => at(x, y, slip('M-9,-6L9,-7L10,6L-8,7Z', CHALK, 0.8, 0.5, 1.1) + (rnd() > 0.4 ? line('M-5,-3l9,-.6M-5,.4l8,-.6', 0.7) : ''), r)

// ---- the poses ----
// A pose gets the face, the picture and the room it is in: { air, top, bx, free, v, H }. air is how far it is from the
// floor to the ceiling pipe and top the middle of that pipe; bx is where the pipe hangs, free how far the wall behind the
// typewriter is free of the plate; v is one of three ways to act the same pose, so that neighbors never match; H is head()
// at the largest size that clears the pipe.
// It hands back what is drawn behind the desk (a), in front of it (b), at its far end (far), its own typewriter
// (machine) or pipe (pipe), and where a portrait fits on the wall. (0,0) is the floor under the seat; the desk starts
// at x 30.
const POSE = {
  away: (L, p) => ({ a: at(pushed(p), 0, `<g class="swing">${seat()}</g>` + line('M-20,-52q-6,6-4,14M-27,-47q-4,5-3,10', 1.2, CHALK)), b: at(56, DESK, mug() + (p.cold ? line('M-3.6,-7.6h7.2', 2) : '')) + (p.cold ? '' : steam(54, DESK - 13)), wall: [22, -62] }),

  // working, under 3 min: upright, two fingers, one at a time
  calmwork: (L, p, g) => {
    const d = [1.92, 1.44, 2.4][g.v], near = (x, y, r) => arm(L, 2, -31, 20, -14, x, y, 'point', r), far = (x, y, r) => arm(L, 8, -32, 26, -24, x, y, 'point', r)
    const up = near(33, -57, 40), rest = far(40, -54, 100)
    return {
      a: seat() + leg(2, -18, 22, -23, 18, 0) + leg(-2, -18, 18, -23, 11, 0) + torso(L, -4, -17, -1, -37, 1) + cels(d, far(44, -48, 135), rest, rest, rest),
      b: `<g class="nod" data-s="animation-duration:${d}s">${g.H(-1, -38, 3, ['half', 'half', 'front'][g.v], ['tongue', 'whistle', 'smile'][g.v])}</g>` + cels(d, up, up, near(38, -45, 128), near(35, -50, 95)),
    }
  },
  // 3 to 9 min: bent over it, gritted teeth
  work: (L, p, g) => {
    const near = (x, y, ex, ey) => arm(L, 3, -28, ex, ey, x, y), far = (x, y, ex, ey) => arm(L, 13, -31, ex, ey, x, y)
    return {
      a: flying(2, g.air) + seat() + under() + torso(L, -7, -17, 5, -34, -6, 11, 7) + cels(0.36, far(45, -53, 32, -46), far(49, -43, 34, -30), far(43, -47, 34, -34)),
      b: `<g class="shake">${g.H(6, -34, [11, 14, 9][g.v], ['manic', 'grump', 'wink'][g.v], ['grit', 'snarl', 'bite'][g.v])}</g>` + cels(0.36, near(43, -40, 18, -10), near(40, -47, 22, -12), near(47, -43, 24, -10)) + drops(-6, -Math.min(66, g.air - 12)),
    }
  },
  // 10 to 19 min: too many hands to count, and the machine jumps
  wild: (L, p, g) => {
    const whirl = (x, y) => line(`M${x - 9},${y - 5}q4,-6 9,-5M${x - 11},${y - 1}q3,-9 11,-9`, 1), near = (x, y) => arm(L, 0, -30, 22, -10, x, y), far = (x, y) => arm(L, 8, -32, 30, -34, x, y) + whirl(x, y)
    const eye = ['spin', 'pop', 'manic'][g.v], mth = ['howl', 'grit', 'howl'][g.v], kick = (a, b) => leg(2, -18, 26, -28, a[0], a[1], a[2]) + leg(-2, -18, 20, -26, b[0], b[1], b[2])
    return {
      a: flying(4, g.air) + seat(-5) + cels(0.25, kick([24, -9, -20], [4, -1, 0]), kick([14, -1, 0], [18, -10, -24])) + `<g class="rattle">${torso(L, -5, -18, 0, -37, -2, 11, 7)}</g>` + cels(0.25, far(38, -63) + far(50, -56) + far(45, -46), far(46, -66) + far(41, -54) + far(52, -48)),
      machine: cels(0.25, at(55, DESK, typewriter(-17, 0), -5), at(56, DESK - 4, typewriter(-17, 0), 6)),
      b: `<g class="rattle">${g.H(0, -37, 5, eye, mth)}</g>` + cels(0.25, near(42, -40) + near(50, -46), near(38, -46) + near(47, -39)) + line('M74,-60l4,-5M78,-54l6,-2M72,-66l1,-6', 1.3),
    }
  },
  // 20 min and up: he plays it like a concert grand, and it smokes
  maestro: (L, p, g) => {
    const top = Math.min(72, g.air - 9), near = (x, y) => arm(L, -5, -31, 22, -26, x, y, 'limp', -20), far = (x, y) => arm(L, 2, -32, 30, -34, x, y, 'limp', -20)
    return {
      a: slip('M-2,-22C-14,-21-22,-14-28,-2L-20,-5L-16,-1C-11,-10-4,-13 4,-15Z', L.coat, 1.4, 0.8) + seat() + under() + `<g class="swoon">${torso(L, -1, -17, -9, -36, 4, 11, 6)}</g>` + cels(1.5, far(39, -top), far(42, -56), far(45, -50), far(42, -60)),
      machine: typewriter(38) + at(Math.min(60, g.free - 18), 0, at(0, -54, cels(1, smoke(1), smoke(-1)), 0, 1, Math.min(1.15, (g.over - 54) / 27)) + at(0, -52, cels(0.5, blaze(1), blaze(-1)), 0, 0.8, Math.min(0.9, (g.over - 54) / 28))),
      b: `<g class="swoon">${g.H(-10, -37, -20, 'shut', ['sing', 'smile', 'whistle'][g.v])}</g>` + cels(1.5, near(40, -50), near(35, -58), near(27, 2 - top), near(34, -60)) +
        [[p.busiest ? 31 : -46, 0, 0], [p.busiest ? 27 : -43, -1.5, 1], [17, -2.2, 0]].map(([x, d, two]) => at(x, -Math.min(64, g.air - 18), `<g class="tune" data-s="animation-delay:${d}s">${note(two)}</g>`)).join(''),
    }
  },
  // working with the window nearly full: one hand types, the other packs
  pack: (L, p, g) => {
    const drop = (x, y, r) => at(x - 2, y + 6, cactus(), r) + arm(L, -6, -31, -22, -34, x + 3, y), key = (x, y) => arm(L, 7, -31, 24, -14, x, y)
    const high = drop(-29, -39, -8), low = drop(-30, -24, 2)
    return {
      a: seat() + under() + torso(L, -2, -17, 0, -37, 1) + at(-41, -17, lampy(), -10) + cels(2, high, drop(-29, -32, -4), low, high) + carton(-50, 0, 32, 20),
      b: g.H(1, -37, -6, 'worry', ['wavy', 'tongue', 'bite'][g.v], { flip: 1 }) + cels(0.5, key(42, -42), key(38, -50)) + drops(22, -Math.min(68, g.air - 10)),
      packed: 1, wall: null,
    }
  },
  // working, and waiting for an answer: one hand types, the other holds the pipe to an ear
  listen: (L, p, g) => {
    const key = (x, y) => arm(L, 5, -31, 22, -12, x, y), y = -Math.min(58, g.air - 20), hose = `M30,${y}C44,${y - 12} 56,${y + 16} ${g.bx - 44},${y + 2}C${g.bx - 26},${y - 10} ${g.bx - 20},${y - 20} ${g.bx - 5},${y - 18}`
    return {
      a: seat() + under() + torso(L, -4, -17, -2, -37, 1) + line(hose, 7) + line(hose, 4.4, CHALK) + `<path d="${hose}" fill="none" stroke="${INK}" stroke-width="4.4" stroke-dasharray=".8 4"/>`,
      b: g.H(-1, -37, 6, 'sly', ['flat', 'o', 'smile'][g.v], { flip: 1 }) + at(20, y - 1, slip('M-6,-10L8,-3.4L8,3.4L-6,10C-9,5-9,-5-6,-10Z', TOB, 0.8, 0.5, 1.5), -6) + arm(L, 0, -31, 26, -26, 30, y + 3) + cels(0.75, key(42, -42), key(42, -42), key(38, -49)),
      wall: null,
    }
  },

  // idle, under 10 min
  feet: (L, p, g) => {
    const sole = 'M-4,1L4,1C5,-6 6,-10 3,-15C-1,-16-4,-12-4,-6Z'
    const toe = (r) => line('M-4,-20Q18,-54 42,-36', 3.6) + at(42, -34, fill(sole), 8 + r) + line('M0,-20Q22,-46 52,-36', 3.6) + at(52, -34, fill(sole), 14 - r)
    return {
      a: `<g class="rock">${at(-4, 0, seat(), -14)}${arm(L, -20, -32, -46, -30, -40, -50)}${torso(L, -6, -19, -20, -37, 2)}</g>`,
      b: `<g class="rock">${g.H(-21, -38, -16, ['calm', 'half', 'calm'][g.v], ['smile', 'smile', 'whistle'][g.v])}${arm(L, -17, -32, -36, -22, -44, -45)}</g>` + cels([0.9, 1.4, 0.7][g.v], toe(0), toe(9)),
      wall: [20, -70],
    }
  },
  // 10 to 29 min: paper planes, one of which came back
  planes: (L, p, g) => ({
    a: seat() + leg(2, -18, 24, -24, 18, -1) + leg(-2, -18, 18, -28, 24, -4, -20) + torso(L, -2, -17, 0, -37, 2) + arm(L, 6, -32, 20, -18, 40, -36),
    b: g.H(1, -38, -5, ['front', 'half', 'wink'][g.v], ['smile', 'grin', 'tongue'][g.v], { front: at(-13, -33, dart(), 20) }) + `<g class="n2" data-s="--d:3.6s"><g class="cel t1">${arm(L, -2, -32, 10, -26, 26, -44)}${at(32, -49, dart(), -18)}</g><g class="cel t2">${arm(L, -2, -32, 22, -26, 43, -48, 'open', 60)}</g></g>` + at(46, -Math.min(56, g.air - 25), `<g class="plane still">${dart()}</g>`),
  }),
  // 30 min and up
  sleep: (L, p, g) => ({
    a: seat() + leg(2, -18, 18, -22, 22, -1, 0) + leg(-2, -18, 14, -24, 10, -1, 0),
    b: arm(L, 18, -33, 40, -48, 66, DESK - 3) + `<g class="snore">${torso(L, -4, -17, 20, -36, -7, 11, 7)}${g.H(25, DESK - 6, 74, 'shut', 'gape', { flip: 1 })}</g>` + arm(L, 13, -32, 14, -18, 19, -5) + drool(0) + zeds(-3, -Math.min(51, g.air - 25)),
    eyes: null,
  }),
  // the same, with the window nearly full: buried to the neck, asleep on the box
  buried: (L, p, g) => {
    let heap = fill('M-46,0C-48,-26-30,-46-6,-50C12,-52 26,-46 34,-34L40,0Z', CHALK)
    for (let i = 0; i < 30; i++) {
      const k = rnd(), x = -46 + k * 80, y = -Math.sin(Math.PI * Math.min(0.94, Math.max(0.1, k * 0.86 + 0.02))) * 47 * (0.06 + 0.94 * Math.sqrt((i + 1) / 30))
      heap += leaf(x, Math.min(-6, y), (rnd() - 0.5) * 80)
      if (i === 17) heap += at(-41, -20, shoe(0, 0), -64) // a foot sticks out of it
    }
    return {
      a: seat(-8),
      b: carton(30, DESK, 50, 15) + `<g class="snore">${g.H(30, DESK - 20, 74, 'shut', 'gape', { flip: 1 })}</g>` + heap + limb('M4,-36Q12,-26 9,-13', L.coat) + hand(9, -10, L.skin, 'limp') +
        [-24, 24].map((x, i) => at(x, -40 - i, `<g class="wind" data-s="animation-delay:${-i * 0.5}s">${leaf(0, 0, i * 30 - 20)}</g>`)).join('') + drool(19) + zeds(6, -Math.min(57, g.air - 25)),
      eyes: null,
    }
  },
  // idle, and waiting 5 to 9 min: has gone over and pulls the pipe down to one eye
  peer: (L, p, g) => {
    const x = g.bx - 35, y = -Math.min(58, g.air - 22), px = g.bx - 13, bend = `L${g.bx},${y - 20}C${g.bx + 1},${y - 12} ${g.bx + 2},${y - 6} ${px + 3},${y - 1}`, tube = (from, w, c, more = '') => `<path d="M${g.bx},${f(from)}${bend}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`
    return {
      a: at(pushed(p), 0, `<g class="swing">${seat()}</g>`) + leg(x - 3, -20, x - 14, -12, x - 8, 0) + leg(x + 5, -20, x + 14, -12, x + 6, 0) + torso(L, x, -18, x - 1, -34, -3, 10, 6),
      far: arm(L, x + 4, -29, x + 22, -34, px + 6, y - 9) + `<g class="snore">${g.H(x - 2, -34, -14, 'squeeze', ['o', 'wavy', 'tongue'][g.v])}</g>`,
      pipe: tube(g.top, 13.4, INK) + tube(g.top, 10.4, CHALK) + tube(-g.air + 3, 10.4, INK, 'stroke-dasharray=".9 4.4"') + `<g class="snore">${at(px, y, slip('M4,-5L-6,-11L-6,11L4,5Z', CHALK, 0, 0, 1.5) + `<ellipse cx="-6" cy="0" rx="2.8" ry="11" fill="${INK}"/>`, -30)}</g>`,
      grip: `<g class="snore">${arm(L, x + 2, -28, x + 26, -20, px + 3, y + 8)}</g>`,
    }
  },
  // idle, and waiting longer: one very long neck, longer at 15 and at 25 min
  neck: (L, p, g) => {
    const k = (g.bx - 41 - 6) / 103, m = Math.min(1, (g.air - 45) / 36), P = (d) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${f(6 + (x - 6) * k)},${f(-38 + (Number(y) + 38) * m)}`)
    const [n, hx, hy, rot, eye, mth] = [
      ['M6,-38C2,-62 26,-74 42,-62C54,-52 58,-46 70,-46', 72, -46, -28, 'up', 'o'],
      ['M6,-38C10,-74 46,-70 60,-56C74,-44 88,-40 104,-42', 109, -41, -46, 'up', 'wavy'],
      ['M6,-38C2,-60 14,-74 32,-73C58,-72 62,-42 46,-41C30,-40 34,-72 62,-72C84,-72 84,-46 104,-44', 109, -44, -52, 'half', 'gape'],
    ][p.reach - 1].map((q, i) => (i ? q : P(q)))
    return {
      a: seat() + leg(2, -18, 20, -24, 14, -1) + leg(-2, -18, 14, -26, 5, -1) + arm(L, 4, -30, 10, -16, 24, -8) + torso(L, -4, -17, 5, -36, -5, 11),
      b: line(n, 9.4) + `<g transform="translate(.6 .4)">${line(n, 6.8, L.skin)}</g>` + arm(L, 0, -30, 4, -14, 12, -6),
      far: `<g class="snore">${g.H(6 + (hx - 6) * k, hy, rot, eye, mth)}</g>`,
    }
  },

  // ready, when the break room is full: at a bare desk, still hugging the box
  hire: (L, p, g) => ({
    a: seat() + leg(2, -18, 20, -23, 15, 0) + leg(-2, -18, 16, -23, 9, 0) + torso(L, -7, -17, -8, -37, 0) + arm(L, 0, -32, 20, -24, 44, -24),
    b: g.H(-8, -38, 0, 'wide', 'grin') + carton(11, -14, 32, 21, at(25, -20, `<g class="shake">${cactus()}</g>`) + at(12, -19, pennant(), -12)) + arm(L, -11, -31, -8, -10, 16, -20),
  }),
  // a state the page does not know: behind a newspaper with two holes in it
  paper: (L, p, g) => {
    const y = -Math.min(62, g.air - 17), look = (d) => [[-3, 0], [9, 0]].map(([x]) => dot(x + d, y + 12.4, 1.9)).join('')
    return {
      a: seat() + leg(2, -18, 24, -22, 16, 0) + leg(-2, -18, 26, -28, 28, -10, 8) + torso(L, -4, -17, -3, -37, 1),
      b: g.H(-3, -38, 0, 'front', 'flat') + at(0, 0, slip(`M-21,${y + 3}L10,${y}L41,${y + 3}L40,-25L10,-22L-20,-25Z`, CHALK, 1.6, 1, 1.5) + line(`M10,${y}L10,-22`, 1.2) + fill(`M15,${y + 7}l21,1.4l0,4.4l-21,-1Z`) +
        line(`M-16,-35l22,1.4M-16,-31l22,1.4M-16,-27.500l22,1.4M15,-30l21,-1.200M15,-26l21,-1.200M27,${y + 18}l9,0M27,${y + 22}l9,0M27,${y + 26}l9,0`, 0.9) + slip(box(15, y + 17, 9, 11), DUSK, 0.5, 0.3, 1)) +
        [-3, 9].map((x) => `<ellipse cx="${x}" cy="${y + 12}" rx="4.600" ry="5.400" fill="#fff" stroke="${INK}" stroke-width="1.600"/>`).join('') + cels(2.4, look(-1.8), look(1.8)) +
        limb('M-9,-28Q-26,-24 -20,-38', L.coat) + hand(-20, -41, L.skin) + limb('M4,-27Q30,-14 40,-36', L.coat) + hand(41, -39, L.skin),
      wall: null,
    }
  },
}
const drool = (up) => line(`M31,${DESK - 5 - up}C33,${DESK} 28,${DESK + 4} 29,${DESK + 12}`, 2.2, CHALK) + at(29, DESK + 14, `<g class="drip still">${fill('M0,-4C3,1 2,4 0,4C-2,4-3,1 0,-4Z', CHALK)}</g>`) + fill('M22,-1C24,-4 36,-4 38,-1C36,1 24,1 22,-1Z', CHALK)
const TYPES = new Set(['work', 'maestro', 'pack', 'calmwork', 'wild', 'listen'])

// The table "Seated" of the plan, the first row that fits.
function poseOf(p) {
  if (p.look === 'ready') return 'hire'
  if (p.look === 'busy') return p.wrap ? 'pack' : p.waits ? 'listen' : p.mins < 3 ? 'calmwork' : p.mins < 10 ? 'work' : p.mins < 20 ? 'wild' : 'maestro'
  if (p.look !== 'idle') return 'paper'
  if (p.waits) return p.waits.mins < 10 ? 'peer' : 'neck'
  return p.mins >= 30 ? (p.wrap ? 'buried' : 'sleep') : p.mins >= 10 ? 'planes' : 'feet'
}
const reachOf = (mins) => (mins < 15 ? 1 : mins < 25 ? 2 : 3)

export function picture(p, room, { out = false, coming = 0, jolt = false } = {}) {
  const pose = out || p.look === 'waiting' ? 'away' : poseOf(p)
  return {
    pose, seed: room.key, // the same room always has the same jitter, so a redraw changes only what changed
    wall: ['away', 'sleep', 'buried'].includes(pose) ? 'dark' : p.look === 'busy' ? 'busy' : p.look === 'unknown' ? 'unknown' : 'idle',
    cold: p.look === 'waiting' && p.mins >= 10, // his coffee
    jolt: jolt && pose !== 'away',
    pct: typeof p.pct === 'number' && p.look !== 'ready' ? Math.round(p.pct) : null,
    wrap: p.wrap,
    basket: Math.min(6, Math.max(0, p.unread - coming)),
    agents: Math.min(MOST + 1, p.agents), coats: Math.min(2, p.helpers),
    web: Boolean(p.waits), reach: pose === 'neck' ? reachOf(p.waits.mins) : 0,
    crumples: p.look === 'busy' ? Math.min(9, Math.floor(p.mins / 2.6)) : 0,
    busiest: p.busiest,
  }
}
// rooms are numbered f, s, c in their key: next door and the floor below always get another way
const wayOf = (key) => {
  const [f, s, c] = String(key).split(':').slice(1).map(Number)
  return Number.isFinite(f + s + c) ? ((s ? c : -1 - c) + f + 30) % 3 : 0
}

// The person and all that moves with him. The stage lifts every one of these for a jump, so it has no transform of its own.
const jumps = (svg) => (svg ? `<g data-jump="">${svg}</g>` : '')

export function drawRoom(p, L, w, h, scale) {
  const u = w / scale, air = (h - 17.6) / scale, ph = PLATE / scale
  const tall = Math.max(0.2, Math.min(0.44, (air - 32 - ph) / 84)) // how high a full window's paper is
  const side = p.pose === 'feet' ? -13 : 0, x0 = Math.max(53, 52 + (u - 200) * 0.3) - side // where the seat is, and how much further the things beside it are
  const end = u - 10 - x0, bx = end - 15, sx = p.pose === 'neck' || p.pose === 'peer' ? 48 : bx - 33, wall = WALL[p.wall]
  // the plate's place across. While somebody types it never hangs lower than the flying hands and the sheet of paper.
  const pw = Math.max(w >= 200 ? 50 : 28, measure(`${p.pct}%${w >= 200 ? ' full' : ''}`, 13) + 4) / scale, left = p.pose === 'peer' ? 34 : bx - 14 - pw
  const over = TYPES.has(p.pose) ? (left < 67 ? 73 : left < 86 ? 56 : 0) : p.pose === 'sleep' && left < 80 ? 69 : 0
  let eyes = null
  const H = (x, y, rot, eye, mth, o = {}) => {
    const s = Math.min(1, (air + y - 1.5) / rise(L, rot, o.flip))
    eyes = gaze(L, x, y, rot, { ...o, s })
    return head(L, x, y, rot, p.jolt ? (p.wall === 'dark' ? 'half' : 'pop') : eye, p.jolt ? 'o' : mth, { ...o, s })
  }
  seed(p.seed)
  const it = (POSE[p.pose] ?? POSE.paper)(L, p, { air, top: (11 - h) / scale, bx, free: p.pct === null || over === 73 ? 99 : left, over: p.pct !== null && over === 73 ? 75 : air, v: wayOf(p.seed), H })
  seed(p.seed)
  // on the wall and behind the chair. The unknown state has a wallpaper of its own, for whoever does not see the color.
  let o = p.wall === 'unknown' ? fill(Array.from({ length: Math.ceil(u / 18) }, (_, i) => box(i * 18 - x0, -air, 8, air)).join(''), INK, 0.09) : ''
  o += p.busiest && !p.coats && it.wall !== null ? portrait(L, ...(it.wall ?? [-37, -64]), air) : ''
  if (p.coats > 1 && !p.wrap) o += at(side - 20, 0, coat(wall))
  if (p.coats) o += at(side - (p.wrap ? 31 : 37), 0, coat(wall))
  o += jumps(it.a) + desk(30, end - 30, p.busiest)
  if (TYPES.has(p.pose)) o += it.machine ?? typewriter(38)
  if (p.pct !== null) o += stack(sx, p.pct, p.wrap, tall)
  if (p.wrap && !it.packed) o += carton(side - 48, 0, 32, 20, at(9, -19, lampy()) + at(22, -19, slip('M-6,0L-7,-12L5,-13L6,0Z', CHALK, 0.8, 0.4)))
  o += jumps(it.far) + basket(bx, p.basket) + jumps(it.b)
  for (let i = 0; i < p.crumples; i++) o += crumple((p.coats ? 74 : -18) - (i % 5) * 7 + rnd() * 3, -Math.floor(i / 5) * 5, 3.6 + rnd() * 1.4)
  if (p.pose === 'planes') o += at(80, -1, dart(), 14) + at(-24, -2, dart(), 160) + at(56, -2, dart(), 24)
  if (p.web) o += p.pose === 'neck' ? cobweb(bx - 11, -70, 0.9) + line(`M${bx - 8},-70L${bx - 17},-63M${bx - 2},-69L${bx - 14},-62`, 0.8) + spider(bx + 12, -70, 14) : at(bx + 10, -70, cobweb(0, 0), 0, -0.82, 0.82) + spider(bx - 3, -69, 9)

  // The figure's plate stands on the stack, its right edge 14 units short of the pipe. It never reaches the ceiling pipe,
  // and it goes under the desk where a head is on top. Its size is the words' own, in pixels.
  let plate = null
  if (p.pct !== null) {
    const low = ['buried', 'neck', 'peer'].includes(p.pose)
    const foot = low ? Math.max(0.5, 17.5 - ph) : Math.min(Math.max(32 + p.pct * tall, over) + 3, air - ph - 1.5)
    plate = { x: x0 + left, y: -foot - ph, w: pw, h: ph }
    o += at(left, -foot - ph, slip(`M0,.6L${f(pw)},0L${f(pw - 0.5)},${f(ph)}L.4,${f(ph - 0.4)}Z`, CHALK, 1 / scale, 0.7 / scale, 1.1 / scale))
  }
  // a plate that stands on the floor has the floor to itself
  const from = 5 - x0, to = u - 5 - x0
  if (p.agents) o += crew(p.agents, plate && plate.y > DESK ? [[from, left - 3], [left + pw + 3, to]] : [[from, to]], wall)
  return {
    wall,
    svg: at(x0, 0, `<g data-s="--p:${-(seed(p.seed) % 29) / 41}s">${o}${it.pipe ?? ''}${jumps(it.grip)}</g>`) + (it.pipe ? '' : mouthOf(x0 + bx, (11 - h) / scale)),
    marks: { head: it.eyes === null || !eyes ? null : [x0 + eyes[0], eyes[1]], plate },
  }
}

export function drawForRent(w, h) {
  const t = sign('FOR RENT', 13, 1.8), s = Math.max(0.8, Math.min(1.5, (h - 20) / 62)) // under the ceiling pipe in every room
  return { wall: DUSK, svg: at(w / 2, h / 2 + 9 + 10 * s, line('M-42,-13L0,-34L44,-14', 1.2) + dot(0, -34, 1.6) + slip('M-52,-14L53,-16L51,14L-51,13Z', CHALK, 1.6, 1, 1.5) + at(-t.w / 2, 6, t.svg), 0, s), marks: { head: null, plate: null } }
}
