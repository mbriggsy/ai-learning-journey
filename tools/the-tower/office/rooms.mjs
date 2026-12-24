// A room: a desk with its person, in every state the board knows.
//
//   picture(person, room, { out, coming })  what the drawing depends on, and nothing else. Its text is the redraw key.
//   drawRoom(picture, L, w, h, scale)       { wall, svg, marks: { head, plate } }
//   drawToLet(w, h)                         the same, for an empty room
//
// drawRoom draws in units: (0,0) is the floor at the end away from the shaft, x runs to w / scale at the shaft, up is
// minus. The stage scales it and turns it round for the right side of the building; marks are in the same units.
// drawToLet draws in pixels from the room's top left corner and is never turned round.
import { CHALK, DUSK, HAM, INK, NIGHT, PIST, TOB, at, cactus, canister, carton, cels, cobweb, dot, f, fill, lampy, line, rnd, seed, sign, slip, todo, typewriter, zeds } from './pen.mjs'
import { arm, chair, head, leg, torso } from './people.mjs'

export const css = `
.fly{animation:fly .96s steps(1) infinite}
@keyframes fly{0%{transform:translate(0,0) rotate(0)}13%{transform:translate(-9px,-9px) rotate(-30deg)}26%{transform:translate(-24px,-16px) rotate(-75deg)}39%{transform:translate(-44px,-15px) rotate(-120deg)}52%{transform:translate(-64px,-4px) rotate(-170deg)}65%{transform:translate(-78px,16px) rotate(-200deg)}78%{transform:translate(-84px,38px) rotate(-240deg);opacity:1}91%,100%{transform:translate(-84px,38px) rotate(-240deg);opacity:0}}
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
@media (prefers-reduced-motion:reduce){svg .run{transform:translate(calc(var(--sp)*var(--k)),0)}svg .swing{transform:rotate(-9deg)}}
`

const DESK = -32 // the desk's top
const PLATE = 15 // the figure's plate, in pixels: its words are 13 px whatever the room's size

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
function intern(i, d = 0.32) {
  const c = [INK, DUSK, TOB][i % 3], legs = (a, b) => line(`M-1,-9L${a},0M1,-9L${b},0`, 2) + line(`M${a},0h3M${b},0h3`, 2.2)
  return cels(d, legs(-7, 6), legs(1, -1)) + slip('M-4,-8L3,-8L4,-17L-2,-17Z', c, 0.8, 0.4, 1.1) + slip('M-6,-17C-9,-29 8,-31 8,-21C8,-17 0,-15-6,-17Z', i % 2 ? HAM : CHALK, 0.8, 0.4, 1.2) + dot(3.4, -23, 1) + line('M8,-22l3,1.4', 1.3) + (i % 3 ? fill('M-7,-22C-8,-31 4,-32 7,-26Z') : line('M-2,-28l-3,-4M0,-29l0,-4', 1.2)) + slip('M5,-17L12,-18L12.6,-9L6,-8.6Z', CHALK, 0.6, 0.4, 1.1) + line('M1,-14L7,-12', 1.6)
}
// round and round the desk: half going, half coming. --sp is how far, --k where one stands when nothing moves.
const crew = (n, span) => Array.from({ length: n }, (_, i) => at(-24, 0, `<g class="run" data-s="animation-delay:${f((-3.6 * i) / n * 100) / 100}s;--sp:${f(span)}px;--k:${(i / Math.max(1, n - 1)).toFixed(2)}">${intern(i)}</g>`)).join('')
// all line and no color, as the hollow lamp on the board
const coat = () => line('M-3,-14L-4,0h5M4,-14L5,0h5', 1.8) + slip('M-10,-12C-9,-24-8,-32-4,-37L5,-37C9,-30 10,-22 11,-12Z', 'none', 0, 0, 1.6) + line('M-3,-37L0,-28L5,-37M0,-28L0,-12M-10,-21L10,-22M3,-21v4M-7,-34L-13,-22M7,-34L13,-24', 1.3) + slip('M-7,-39C-9,-52 8,-53 8,-41C6,-37-4,-36-7,-39Z', 'none', 0, 0, 1.5) + slip('M-14,-46L14,-48C12,-51 8,-50 7,-51C7,-60-5,-60-7,-50C-9,-49-13,-49-14,-46Z', 'none', 0, 0, 1.6) + line('M8,-44l5,2l-5,1M1,-44h4M-13,-22L-15,-14', 1.4)

// ---- the poses ----
// Each hands back what is drawn behind the desk (a), in front of it (b), at its far end (far), and where the eyes are
// (eyes, null when they are shut or not there). (0,0) is the floor under the seat; the desk starts at x 30.
const work = (L) => {
  const A = (nx, ny, nex, ney, fx, fy, fex, fey) => [arm(L, 14, -37, fex, fey, fx, fy), arm(L, 6, -35, nex, ney, nx, ny)]
  const c1 = A(42, -41, 22, -20, 36, -66, 34, -40), c2 = A(34, -62, 26, -34, 47, -44, 32, -30), c3 = A(44, -44, 26, -24, 43, -56, 34, -44)
  return {
    a: chair() + leg(2, -20, 22, -26, 15, -2, 8) + leg(-2, -20, 16, -28, 6, -1, -4) + torso(L, -2, -20, 9, -41, -3) + cels(0.36, c1[0], c2[0], c3[0]),
    b: `<g class="shake">${head(L, 13, -42, 9, 'manic', 'grit')}</g>` + cels(0.36, c1[1], c2[1], c3[1]) + line('M30,-70l-4,-5M44,-68l1,-6M52,-62l6,-4', 1.3) +
      [0, -0.32, -0.64].map((d) => at(58, -66, `<g class="fly still" data-s="animation-delay:${d}s">${paper()}</g>`)).join(''),
    eyes: [22, -64],
  }
}
const POSE = {
  away: () => ({ a: `<g class="swing">${at(-12, 0, chair())}</g>` + line('M-30,-60q-6,6-4,14M-36,-54q-4,5-3,10', 1.2, CHALK), b: '', eyes: null }),
  work,
  maestro: (L) => { // 20 min and up
    const p = work(L)
    return { ...p, b: p.b + at(-6, -72, cels(0.7, line('M0,0l-6,-4M-3,8l-7,0M4,-8l-4,-6', 1.8), line('M-5,-3l-5,-4M-8,8l-6,1M1,-12l-3,-5', 1.8))) }
  },
  pack: (L) => {
    const back = (hx, hy, r) => at(hx, hy + 3, cactus(), r) + arm(L, -1, -38, -22, -50, hx, hy)
    return {
      a: chair() + leg(2, -20, 20, -26, 14, -2, 8) + leg(-2, -20, 14, -28, 5, -1, -4) + torso(L, -2, -20, 3, -43, 1) + cels(0.36, arm(L, 8, -38, 28, -26, 42, -42), arm(L, 8, -38, 30, -40, 37, -58)),
      b: head(L, 5, -44, -4, 'back', 'wavy') + cels(1.2, back(-27, -40, -14), back(-26, -54, -8), back(-27, -62, 6), back(-26, -54, -8)),
      eyes: [10, -70],
    }
  },
  feet: (L) => {
    const sole = 'M-4,1L4,1C5,-6 6,-10 3,-15C-1,-16-4,-12-4,-6Z'
    const toe = (r) => line('M-4,-22Q18,-56 42,-36', 3.6) + at(42, -34, fill(sole), 8 + r) + line('M0,-22Q22,-48 52,-36', 3.6) + at(52, -34, fill(sole), 14 - r)
    return {
      a: `<g class="rock">${at(-4, 0, chair(), -14)}${arm(L, -20, -36, -46, -34, -40, -56)}${torso(L, -6, -21, -20, -41, 2)}</g>`,
      b: `<g class="rock">${head(L, -21, -42, -16, 'calm', 'smile')}${arm(L, -17, -36, -36, -26, -44, -50)}</g>` + cels(0.9, toe(0), toe(9)),
      eyes: [-10, -66],
    }
  },
  planes: (L) => ({
    a: chair() + leg(2, -20, 24, -26, 18, -1) + leg(-2, -20, 18, -30, 24, -4, -20) + torso(L, -2, -20, 0, -43, 2) + arm(L, 6, -37, 20, -22, 40, -36),
    b: head(L, 1, -44, -5, 'front', 'smile') + `<g class="n2" data-s="--d:3.6s"><g class="cel t1">${arm(L, -2, -37, 10, -30, 25, -48)}${at(31, -53, dart(), -18)}</g><g class="cel t2">${arm(L, -2, -37, 22, -30, 43, -52, 'open', 60)}</g></g>` + at(46, -58, `<g class="plane still">${dart()}</g>`),
    eyes: [6, -68],
  }),
  sleep: (L, p) => {
    const up = p.wrap ? 24 : 0
    return {
      a: chair() + leg(2, -20, 18, -24, 22, -1, 0) + leg(-2, -20, 14, -26, 10, -1, 0),
      b: (up ? carton(31, DESK, 42, 19, at(37, -18, lampy())) : arm(L, 18, -35, 40, -50, 66, DESK - 3)) + `<g class="snore">${torso(L, -4, -20, 20, -37 - up * 0.6, -7, 11, 7)}${head(L, 25, DESK - 6 - up, 74, 'shut', 'gape', { flip: 1 })}</g>` +
        arm(L, 13, -34 - up * 0.3, 14, -20, 19, -5) + line(`M31,${DESK - 5 - up}C33,${DESK} 28,${DESK + 4} 29,${DESK + 12}`, 2.2, CHALK) + at(29, DESK + 14, `<g class="drip still">${fill('M0,-4C3,1 2,4 0,4C-2,4-3,1 0,-4Z', CHALK)}</g>`) + fill('M22,-1C24,-4 36,-4 38,-1C36,1 24,1 22,-1Z', CHALK) + zeds(34, DESK - 34 - up),
      eyes: null,
    }
  },
  neck: (L) => { // one very long neck; the chin is in the empty basket
    const n = 'M6,-42C10,-78 46,-72 60,-58C74,-44 88,-38 104,-40'
    return {
      a: chair() + leg(2, -20, 20, -26, 14, -1) + leg(-2, -20, 14, -28, 5, -1) + arm(L, 4, -34, 10, -18, 24, -10) + torso(L, -4, -20, 5, -40, -5, 11),
      b: line(n, 9.4) + `<g transform="translate(.6 .4)">${line(n, 6.8, L.skin)}</g>` + arm(L, 0, -34, 4, -16, 12, -8),
      far: `<g class="snore">${head(L, 109, -39, -46, 'up', 'wavy')}</g>`,
      eyes: [100, -58],
    }
  },
  hire: (L) => ({
    a: '', b: leg(-4, -20, -6, -10, -6, 0) + leg(5, -20, 6, -10, 7, 0) + torso(L, 0, -18, 0, -45, 0, 10) + head(L, 0, -46, 0, 'wide', 'grin') +
      arm(L, 5, -38, 22, -30, 47, -20) + carton(17, -17, 32, 22, at(25, -21, `<g class="shake">${cactus()}</g>`) + at(9, -21, slip('M-6,0L-7,-15L5,-16L6,0Z', CHALK, 0.8, 0.4) + dot(-1, -9, 2.6))) + arm(L, -4, -38, -8, -16, 19, -18),
    eyes: [6, -70],
  }),
  // STAND-INS (U4): these borrow a drawing until they have their own. The name in todo() is what the sheet prints.
  calmwork: (L) => borrow('upright, two fingers', work(L)),
  wild: (L) => borrow('wild, arms blurred', work(L)),
  listen: (L) => borrow('one hand types, the pipe to an ear', work(L)),
  peer: (L) => borrow('the pipe pulled down to one eye', POSE.neck(L)),
  buried: (L, p) => borrow('buried to the neck in paper', POSE.sleep(L, p)),
  paper: (L) => borrow('behind an open newspaper', POSE.planes(L)),
}
const borrow = (what, p) => ({ ...p, b: todo(what, p.b) })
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

export function picture(p, room, { out = false, coming = 0 } = {}) {
  const pose = out || p.look === 'waiting' ? 'away' : poseOf(p)
  return {
    pose, seed: room.key, // the same room always has the same jitter, so a redraw changes only what changed
    light: ['away', 'sleep', 'buried'].includes(pose) ? 'dark' : p.look === 'idle' || p.look === 'unknown' ? 'dim' : 'lit',
    pct: typeof p.pct === 'number' && p.look !== 'ready' ? Math.round(p.pct) : null,
    wrap: p.wrap,
    basket: Math.min(6, Math.max(0, p.unread - coming)),
    agents: Math.min(6, p.agents), coats: Math.min(2, p.helpers),
    web: Boolean(p.waits), reach: p.waits ? reachOf(p.waits.mins) : 0,
    crumples: p.look === 'busy' ? Math.min(9, Math.floor(p.mins / 2.6)) : 0,
    busiest: p.busiest,
  }
}

const DIM = { [PIST]: '#AEBB8B', [HAM]: '#D9958F', [CHALK]: '#DAD4CC' } // the same wall with the lamp off
const wallOf = (p, L) => {
  const lit = L.skin === HAM ? PIST : p.busiest ? CHALK : HAM
  return p.light === 'dark' ? NIGHT : p.light === 'dim' ? DIM[lit] : lit
}

export function drawRoom(p, L, w, h, scale) {
  seed(p.seed)
  const u = w / scale, tall = scale < 0.75 ? 0.3 : 0.44
  const x0 = Math.max(53, 52 + (u - 200) * 0.3) + (p.pose === 'feet' ? 13 : 0) // where the seat is
  const end = u - 10 - x0, bx = end - 15, sx = p.pose === 'neck' || p.pose === 'peer' ? 48 : bx - 33
  const it = (POSE[p.pose] ?? POSE.paper)(L, p)
  let o = it.a + desk(30, end - 30, p.busiest)
  if (TYPES.has(p.pose)) o += typewriter(38)
  if (p.pct !== null) o += stack(sx, p.pct, p.wrap, tall)
  if (p.wrap && p.pose !== 'buried') o += carton(-48, 0, 32, 20, at(9, -19, lampy()) + at(22, -19, slip('M-6,0L-7,-12L5,-13L6,0Z', CHALK, 0.8, 0.4)))
  o += (it.far ?? '') + basket(bx, p.basket) + it.b
  for (let i = 0; i < p.crumples; i++) o += crumple((p.coats ? 74 : -18) - (i % 5) * 7 + rnd() * 3, -Math.floor(i / 5) * 5, 3.6 + rnd() * 1.4)
  if (p.pose === 'planes') o += at(80, -1, dart(), 14) + at(-24, -2, dart(), 160) + at(56, -2, dart(), 24)
  if (p.web) o += sx === 48 ? cobweb(bx - 11, -70, 0.9) + line(`M${bx - 8},-70L${bx - 17},-63M${bx - 2},-69L${bx - 14},-62`, 0.8) + spider(bx + 12, -70, 14) : at(bx + 10, -70, cobweb(0, 0), 0, -0.82, 0.82) + spider(bx - 3, -69, 9)
  if (p.agents) o += crew(p.agents, u - x0 - 14)
  for (let i = 0; i < p.coats; i++) o += at(-30 - i * 15, 0, coat())

  // The figure's plate stands on the stack, its right edge 14 units short of the pipe. It never hangs lower than the
  // flying hands, and it goes under the desk where a head lies on top. Its size is the words' own, in pixels.
  let plate = null
  if (p.pct !== null) {
    const full = w >= 200, pw = ((full ? 50 : 28) + (p.pct === 100 ? 7 : 0)) / scale, ph = PLATE / scale, right = bx - 14
    const foot = p.pose === 'buried' || sx === 48 ? 24 - ph : Math.max(32 + p.pct * tall, TYPES.has(p.pose) ? (full && u < 215 ? 73 : 56) : 0) + 3
    plate = { x: x0 + right - pw, y: -foot - ph, w: pw, h: ph }
    o += at(right - pw, -foot - ph, slip(`M0,.6L${f(pw)},0L${f(pw - 0.5)},${f(ph)}L.4,${f(ph - 0.4)}Z`, CHALK, 1 / scale, 0.7 / scale, 1.1 / scale))
  }
  return {
    wall: wallOf(p, L),
    svg: at(x0, 0, `<g data-s="--p:${-(seed(p.seed) % 29) / 41}s">${o}</g>`) + mouthOf(x0 + bx, (11 - h) / scale),
    marks: { head: it.eyes && [x0 + it.eyes[0], it.eyes[1]], plate },
  }
}

export function drawToLet(w, h) {
  const t = sign('TO LET', 13, 1.8)
  return { wall: DUSK, svg: at(w / 2, h / 2 + 8, line('M-34,-13L0,-34L36,-14', 1.2) + slip('M-42,-14L43,-16L41,14L-41,13Z', CHALK, 1.6, 1, 1.5) + at(-t.w / 2, 6, t.svg)), marks: { head: null, plate: null } }
}
