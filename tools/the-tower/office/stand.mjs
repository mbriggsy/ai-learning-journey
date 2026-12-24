// People on their feet: in line at the door, in the break room, walking, in the lift, and the ones that sit on a cloud.
//
//   standing(pose, L)        one pose, 95 to 100 units tall. A pose it does not know gets the hat in hand. 'ride' is for
//                            whoever is in the lift.
//   walking(L, step, prop, left)
//                            step counts up; four drawings take turns, and 'still' has both feet on the ground, for a
//                            wait. prop: new, leaving, form, ask, told, hat or ''. left: the caller turns it to the left, so
//                            the question mark is drawn the other way round and still reads right.
//   STEP                     the ground covered from one drawing of the walk to the next, in the drawing's own units
//   bunch(Ls)                up to four heads, for the end of a long line
//   poseFor(person, kind)    the pose's name for 'line' or 'rest', so that no other file has to know the names
//
// (0,0) is where the feet stand. Everybody faces right; the caller turns them round. In line they are turned to the
// door on the left, so a sign in a hand (the question mark) is drawn backwards here and reads right there.
import { CHALK, DUSK, HAM, INK, PIST, TOB, at, carton, cels, dot, fill, lampy, line, slip, zeds } from './pen.mjs'
import { arm, hand, head, limb, rise, shoe, torso } from './people.mjs'

// A --p on a group around somebody shifts his beat, so that a whole line does not hop as one.
export const css = `
.hop{animation:hop 1.5s steps(1) infinite;animation-delay:var(--p,0s)}
@keyframes hop{0%,100%{transform:none}8%{transform:scale(1.06,.93)}16%{transform:translate(0,-4px) scale(.97,1.02)}26%{transform:translate(0,-7px)}36%{transform:translate(0,-3px)}44%{transform:scale(1.05,.95)}52%{transform:none}}
.beg{animation:beg 1.1s steps(1) infinite;animation-delay:var(--p,0s)}
@keyframes beg{0%,100%{transform:none}20%{transform:translate(3px,-3px)}40%{transform:translate(4px,-5px)}60%{transform:translate(2px,-2px)}80%{transform:translate(-1px,1px)}}
`

// The walk: from one drawing to the next the planted foot stays where it is and the body moves on by STEP units. So a
// walker at scale k jumps STEP * k pixels at each change of drawing, and stands still while a drawing is held.
export const STEP = 28

// ---- what they hold ----
const form = (curl = 0) => slip(`M-9,-6L9,-8L10,30C11,42 4,46${-3 - curl},42C-10,38-8,34-9,-6Z`, CHALK, 1.4, 0.8, 1.5) + line('M-5,-1L5,-2M-5,3L5,2M-5,7L3,6', 1.1) + `<circle cx="0" cy="20" r="6.4" fill="none" stroke="${INK}" stroke-width="1.4" stroke-dasharray="2.6 2"/>` + line('M-3,42C2,40 6,38 3,34', 1.2)
// the dot hangs loose: `loose` is how far it has dropped
const qmark = (loose = 0) => {
  const d = 'M-9,-24C-10,-40 14,-40 12,-25C11,-16 1,-16 1,-7'
  return line(d, 9) + line(d, 5.4, CHALK) + `<circle cx="1" cy="${2 + loose}" r="4.6" fill="${INK}"/><circle cx="1.6" cy="${2 + loose}" r="2.8" fill="${CHALK}"/>`
}
// and the answer
const bang = () => slip('M-7,-37C-8,-44 8,-44 7,-37L3.4,-10L-3.4,-10Z', CHALK, 0.8, 0.5, 2) + `<circle cx=".6" cy="1.3" r="4.6" fill="${CHALK}"/><circle cx="0" cy="1" r="4.8" fill="none" stroke="${INK}" stroke-width="2"/>`
// a panama, held by the brim. It never has the color of the coat behind it.
const WEARS = new Set(['bowler', 'beret', 'fez', 'cap', 'visor', 'scarf'])
const bare = (L) => (WEARS.has(L.hair) ? { ...L, hair: 'ring', hc: INK } : L)
const hat = (L) => {
  const c = L.coat === CHALK ? TOB : CHALK
  return slip('M-21,-1C-14,-6 12,-7 20,-3C24,1 10,5 1,5C-9,5-25,4-21,-1Z', c, 1, 0.8, 1.4) + slip('M-12,-2C-13,-12-12,-21-7,-22C-3,-23-1,-19 2,-20C6,-23 11,-21 11,-14L12,-3C5,0-5,1-12,-2Z', c, 1, 0.8, 1.4) + fill('M-12.6,-8C-5,-5 5,-6 11.6,-9L12,-3C5,0-5,1-12,-2Z')
}
const pennant = (up) => line('M0,0L6,-34', 1.8) + (up ? slip('M6,-34L-17,-33L4,-21Z', DUSK, 0.8, 0.5) : slip('M6,-34C-2,-31-8,-27-16,-29L4,-21Z', DUSK, 0.8, 0.5)) + line(up ? 'M-3,-30L1,-29' : 'M-2,-28L1,-27', 1.6, CHALK)
// what a first day needs: a pass on a string round the neck, a pennant, and the bear that came along
const pass = (sw = 0) => line(`M-6,-45L${1 + sw},-36M6,-45L${4 + sw},-36`, 1.1) + at(2 + sw, -36, slip('M-8,0L7,-0.8L8,16L-7,17Z', CHALK, 0.8, 0.5, 1.4) + dot(0, 5.4, 3.2) + line('M-4,12.6L4,12.2', 2), sw * -3)
const bear = () => slip('M-7,-10C-11,-15-5,-18-3,-14L3,-14C5,-18 11,-15 7,-10C9,-3 7,2 0,2C-7,2-9,-3-7,-10Z', CHALK, 0.7, 0.4, 1.4) + dot(-6, -13.2, 1.3, HAM) + dot(6, -13.2, 1.3, HAM) + dot(-3, -8, 1.1) + dot(3, -8, 1.1) + fill('M-2,-5.4h4l-2,2.4Z')
const droopy = () => slip('M-6,0L6,0L5,-8L-5,-8Z', CHALK, 0.6, 0.4) + slip('M-3.6,-8C-5,-20-2,-27 5,-24C11,-21 12,-14 9,-11C6,-11 6,-16 4,-17C2,-17 3,-12 4,-8Z', PIST, 0.8, 0.4) + line('M-3.4,-13C-8,-13-9,-10-9,-7M0,-13v-5M6,-20l3,2', 1.4)
const newBox = (k = 0) => carton(17, -17, 32, 22, at(26, -20, pennant(k)) + at(9, -22, bear(), k ? -6 : 3))
const oldBox = (k = 0) => at(22, -17, line(k ? 'M2,-4C-12,-2-14,8-34,12' : 'M2,-4C-10,0-12,10-34,10.6', 1.3) + at(-36, k ? 12 : 10.6, fill('M-1,-2.6h6v5.2h-6Z') + line('M-1,-1.3h-3.4M-1,1.3h-3.4', 1.2), k ? -16 : 0)) + carton(22, -17, 32, 21, at(25, -19, lampy(), 22) + at(12, -19, droopy()))

// ---- the flying cap ----
// Everybody on a cloud wears one, so that nobody takes them for somebody in the building. One cut for each skull, with
// the goggles pushed up on the brow. pilot() is head() with the cap on: same arguments.
const CAP = {
  egg: ['M18,-27C18,-45-14,-47-21,-28C-24,-18-20,-8-15,1C-12,5-7,4-6,0C-4,-8-6,-16-3,-25C3,-31 11,-30 18,-27Z', 7, -35],
  block: ['M15,-31C14,-47-14,-49-17,-33C-20,-22-19,-8-15,1C-12,5-7,4-6,0C-5,-10-7,-20-5,-30C1,-35 8,-35 15,-31Z', 4.6, -39],
  bean: ['M14,-36C12,-53-16,-52-17,-33C-18,-20-17,-8-13,1C-10,5-5,4-4,0C-3,-10-6,-22-5,-33C1,-39 8,-39 14,-36Z', 4.6, -43],
  turnip: ['M19,-26C16,-43-10,-43-18,-27C-25,-18-25,-7-18,1C-15,5-9,4-8,0C-6,-9-6,-18-1,-26C5,-31 12,-30 19,-26Z', 8, -33.6],
  wedge: ['M19,-30C17,-47-17,-47-20,-32C-21,-22-16,-10-11,0C-8,5-3,3-3,-1C-6,-10-6,-20-3,-29C4,-34 12,-33 19,-30Z', 7, -37.6],
}
const goggles = (x, y, r = 5) => line(`M${x - 11},${y + 1}L${x - 25},${y + 9}`, 2.6) + [-r - 1, r + 1].map((q) => `<circle cx="${x + q}" cy="${y}" r="${r}" fill="${CHALK}" stroke="${INK}" stroke-width="2.4"/>` + line(`M${x + q - 2},${y + 1}l3,-3`, 1.1)).join('')
export const pilot = (L, x, y, rot, eye, mth) => {
  const [d, gx, gy] = CAP[L.skull] ?? CAP.egg, c = L.skin === TOB ? PIST : TOB
  return head({ ...L, hair: 'bald', specs: 0 }, x, y, rot, eye, mth, { front: slip(d, c, 1.2, 0.8, 1.5) + line('M-12,1q-1,5-5,7', 1.6) + `<circle cx="-11.6" cy="-7" r="2.6" fill="none" stroke="${INK}" stroke-width="1.2"/>` + goggles(gx, gy) })
}
// between the eyes of a head that pilot() drew at x, y
export const pilotEyes = (L, x, y) => { const [, gx, gy] = CAP[L.skull] ?? CAP.egg; return [x + gx + 1, y + gy + 14] }
// the cap with nobody in it, hung up by its crown
export const hungCap = () => fill('M18,-27C11,-31 2,-31-4,-25C-7,-16-5,-8-7,1C4,-2 15,-10 18,-27Z') + slip(CAP.egg[0], TOB, 1.2, 0.8, 1.5) + line('M-12,1q-1,5-5,7', 1.6) + goggles(7, -35)
// and a long scarf in the wind, for the ones that have to be seen from afar
const collar = () => slip('M-9,-47C-3,-43 5,-43 11,-47L11,-41C5,-37-3,-37-9,-41Z', CHALK, 0.6, 0.4)
export const tail = (k) => slip(k ? 'M-6,-46C-18,-52-26,-38-42,-47L-45,-38C-30,-29-18,-42-6,-39Z' : 'M-6,-46C-18,-40-28,-52-43,-43L-44,-34C-28,-42-18,-31-6,-39Z', CHALK, 0.8, 0.5) + line(k ? 'M-34,-44L-36,-35M-29,-43L-31,-34' : 'M-35,-46L-35,-37M-30,-46L-30,-37', 1.4)

// ---- the telephone ----
const receiver = () => slip('M-9,-13C-2,-15 6,-13 5,-7L2,-5C3,3 6,8 11,10C16,12 12,20 5,19C-6,17-13,2-12,-8C-12,-11-11,-12-9,-13Z', CHALK, 0.9, 0.6, 1.6)
const dialer = () => slip('M-13,14C-13,4-10,-3-7,-4L7,-4C11,-2 13,5 13,14Z', CHALK, 1, 0.8, 1.5) + line('M-9,-4L-10,-9M9,-4L10,-9M-6,-4v-4M6,-4v-4', 2) + `<circle cx="0" cy="5" r="5.6" fill="none" stroke="${INK}" stroke-width="1.3"/>` + dot(0, 5, 1.6)

// hair that would hang from the couch into the words below
const HANGS = new Set(['pony', 'flip', 'plaits'])

// ---- how they stand ----
// Everybody here wears shoes a size too big.
const boot = (x, y, r = 0) => at(x, y, shoe(0, 0), r, 1.25)
const shank = (hx, hy, kx, ky, fx, fy, r = 0) => line(`M${hx},${hy}Q${kx},${ky} ${fx},${fy}`, 3.6) + boot(fx, fy, r)
const feet = () => shank(-4, -20, -6, -10, -7, -0.4) + shank(5, -20, 6, -10, 7, -0.4)
const upright = (L) => torso(L, 0, -18, 0, -45, 0, 10)

const POSE = {
  // ---- in line ----
  // Each of the three is drawn round the middle of its place, so that in a tight line nobody's sign is in a neighbor's face.
  // The landing's ceiling is low: at the top of the hop neither the sign nor the tallest hat may reach over its frame.
  ask: (L) => at(9, 0, `<g class="hop">${shank(-4, -24, -7, -12, -6, -5, 34)}${shank(5, -24, 7, -12, 7, -5, 34)}${at(-33, -48.6, qmark(), 0, -1.2, 1.2)}${arm(L, -4, -43, -26, -34, -32, -54)}${torso(L, 0, -22, 1, -49, 0, 9)}${head(L, 1, Math.max(-50, rise(L, -7) - 98), -7, 'up', 'shout')}${arm(L, 6, -42, 22, -30, 0, -34)}</g>`),
  beg: (L) => at(-10, 0, shank(-6, -21, -14, -10, -12, -0.4) + shank(2, -21, 6, -12, 4, -0.4) + `<g class="beg">${arm(L, 14, -39, 28, -35, 40, -46)}${at(46, -46, form())}${torso(L, -5, -19, 12, -42, -4, 10)}${head(L, 15, -43, 3, 'worry', 'smile')}${arm(L, 6, -37, 20, -18, 38, -36)}</g>`),
  // toes in, shoulders up, and the brim goes round and round
  hat: (L) => at(-4, 0, shank(-5, -20, -3, -10, -10, -0.4) + line('M5,-20Q3,-10 9,-0.4', 3.6) + at(9, -0.4, shoe(0, 0), 0, -1.25, 1.25) + limb('M7,-37Q36,-41 40,-24', L.coat) + torso(L, -2, -18, 3, -43, -3, 10) + head(bare(L), 5, -41, 9, 'worry', 'wavy') +
    limb('M-5,-37Q-13,-22 3,-20', L.coat) + cels(1.8, ...[-13, 3, 15, 3].map((r) => at(22, -20, hat(L) + hand(20, -1, L.skin) + hand(-20, 0, L.skin), r, 0.94)))),
  // in the lift there is one thing to do: watch the numbers
  ride: (L) => shank(-4, -20, -5, -10, -7, -0.4) + shank(4, -20, 5, -10, 5, -0.4) + arm(L, 5, -38, 12, -28, 6, -20) + upright(L) + head(L, -1, -45, -16, 'up', 'flat') + arm(L, -5, -38, -14, -28, -3, -20),
  // ---- in the break room ----
  hire: (L) => feet() + upright(L) + head(L, 0, -46, 0, 'wide', 'grin') + arm(L, 5, -38, 22, -30, 47, -20) + cels(1.6, newBox(0), newBox(1)) + arm(L, -5, -38, -12, -14, 19, -18) + pass(),
  // one leg over the end, one leg and one arm on the floor
  couch: (L) => at(-5, 0, slip('M-46,-18C-48,-40-40,-42-20,-40L22,-40C42,-42 48,-40 46,-18Z', DUSK, 2, 1.2, 1.5) + line('M0,-39L0,-22', 1.1) + line('M20,-22Q32,-42 47,-34', 3.8) + at(47, -34, shoe(0, 0), -58, 1.25) +
    slip('M-50,-24C-52,-33-39,-33-39,-24L-38,-17L38,-17L39,-24C39,-33 51,-33 50,-24L48,-5L-48,-5Z', DUSK, 2, 1.2, 1.5) + line('M-44,-5L-46,0M44,-5L46,0M-38,-17L-38,-10L38,-10L38,-17', 1.8) +
    shank(20, -20, 36, -26, 28, -0.4) + `<g class="snore">${torso(L, 21, -21, 1, -23, 3, 9, 7)}</g><g class="snore">${head(HANGS.has(L.hair) ? { ...L, hair: 'bob' } : L, -1, -23, -78, 'shut', 'gape')}</g>` + arm(L, 6, -22, 11, -10, 8, -3) + zeds(-10, -54)),
  // a cup, a stool, and one foot that keeps the time
  stool: (L) => {
    const cup = (x, y, r, steam) => at(x, y, slip('M-6,-6L6,-6L4.4,5L-4.4,5Z', CHALK, 0.6, 0.4) + line('M6,-4C11,-5 11,2 5,2', 1.5) + (steam ? line(steam, 1.2) : ''), r)
    const hold = (steam) => arm(L, -5, -38, -4, -20, 24, -30) + cup(30, -33, 0, steam), sip = arm(L, -5, -38, 2, -24, 17, -44) + cup(22, -49, -38)
    return line('M-8,-20L-12,0M8,-20L12,0M-10,-8L10,-8', 2) + slip('M-12,-22L12,-22L11,-18L-11,-18Z', TOB, 0.8, 0.5) + shank(4, -23, 20, -25, 17, -0.4) + cels(0.75, shank(-2, -24, 28, -33, 29, -12, 26), shank(-2, -24, 28, -33, 31, -13, 4)) +
      arm(L, 5, -38, 17, -32, 14, -24) + torso(L, 0, -21, 0, -46, 0, 10) + head(L, 0, -47, 0, 'front', 'smile') + cels(4.8, hold('M-2,-10q-3,-4 0,-7t0,-7M3,-11q-2,-3 0,-6'), hold('M-1,-11q3,-4 0,-7t0,-6M4,-10q2,-3 0,-6'), sip, hold('M-2,-10q-3,-4 0,-7t0,-7M3,-11q-2,-3 0,-6'))
  },
  // ---- on a cloud ----
  phone: (L) => shank(2, -12, 26, -24, 21, -1) + shank(-2, -12, 24, -12, 34, -2, -8) + torso(L, -2, -8, 0, -36, 2, 11) + at(37, -14, dialer()) + line('M33,-26q-6,-4-9,0t-9,1t-9,-2t-7,-6', 1.6) + pilot(L, 1, -37, -7, 'calm', 'o') + at(-11, -52, receiver(), 4) + arm(L, 6, -29, 18, -10, 28, -16) + arm(L, -4, -30, -34, -32, -18, -50),
  hammock: (L) => line('M-46,2L-40,-46M48,2L42,-44', 3) + line('M-41,-42Q0,14 43,-40', 1.4) + `<g class="rock">${line('M10,-12Q26,-28 36,-34', 3.4)}${at(38, -33, shoe(0, 0), -50, 1.25)}${torso(L, 10, -12, -14, -19, -4, 9, 7)}${pilot(L, -17, -20, -48, 'calm', 'smile')}${slip('M-34,-28Q0,4 36,-32Q24,2 0,4Q-26,4-34,-28Z', HAM, 1.6, 1)}${arm(L, -8, -20, 4, -34, 14, -38)}${at(17, -42, slip('M-5,-9L6,-9L3,3L-2,3Z', CHALK, 0.6, 0.4) + line('M2,-9L6,-17M-1,-16Q6,-24 12,-14Z', 1.3))}</g>`,
  soaked: (L) => torso(L, -2, -6, 2, -34, -3, 13) + shank(2, -8, 24, -22, 18, 0) + `<g class="shake">${pilot(L, 3, -35, 8, 'grump', 'frown')}</g>` + arm(L, -4, -28, 4, -10, 18, -16) + arm(L, 6, -28, 26, -20, 6, -14),
  wave: (L) => {
    const w = (r) => arm(L, 7, -42, 32, -50, 34, -74, 'open', r)
    return cels(0.5, tail(0), tail(1)) + feet() + upright(L) + collar() + pilot(L, 0, -46, -4, 'up', 'shout') + arm(L, -5, -38, 0, -18, 17, -38) + cels(0.5, w(-26), w(26))
  },
}

export const standing = (pose, L) => (POSE[pose] ?? POSE.hat)(L)

export function poseFor(p, kind) {
  if (kind === 'line') return p.ask === 'question' ? 'ask' : p.ask === 'permission' ? 'beg' : 'hat'
  return p.look === 'ready' ? 'hire' : p.look === 'idle' && p.mins >= 30 ? 'couch' : 'stool'
}

// ---- the walk ----
// Four drawings: down on one heel, up over that foot, down on the other heel, up over the other foot. The planted foot
// is at 25, then 28 less, then 28 less again on its toe. The far foot is drawn first.
const GAIT = {
  still: { far: [3, -21, 5, -10, 5, -0.4, 0], near: [-3, -21, -5, -10, -7, -0.4, 0] },
  0: { far: [-1, -18, -13, -7, -26.7, -9.4, 40], near: [1, -18, 17, -17, 25, -0.6, -24] },
  1: { far: [2, -23, 24, -28, 9, -12, 16], near: [-1, -23, 2, -12, -3, -0.4, 0] },
  2: { far: [1, -18, 17, -17, 25, -0.6, -24], near: [-1, -18, -13, -7, -26.7, -9.4, 40] },
  3: { far: [2, -23, 3, -12, -3, -0.4, 0], near: [-1, -23, 22, -29, 7, -13, 16] },
}
const puff = () => at(-44, -2, line('M0,2C-6,2-7,-4-2,-5C-2,-10 6,-10 6,-5M-12,1q-3,-1-2,-4', 1.3))
// far arm, near arm, for hands with nothing in them
const SWING = {
  still: [[5, -38, 13, -28, 8, -19], [-5, -38, -13, -28, -8, -19]],
  0: [[5, -38, 20, -24, 27, -38], [-5, -38, -22, -36, -25, -20]],
  1: [[5, -38, 14, -28, 10, -20], [-5, -38, -13, -28, -4, -19]],
  2: [[5, -38, -2, -24, -17, -23], [-5, -38, 4, -18, 23, -33]],
  3: [[5, -38, 14, -28, 12, -20], [-5, -38, -11, -26, -1, -19]],
}
const CARRY = {
  '': (L, s, down) => {
    const [far, near] = SWING[s]
    return arm(L, ...far) + torso(L, -1, -17, 3, -44, -2, 10) + head(L, down ? 6 : 3, down ? -43 : -46, down ? 7 : -3, 'front', 'smile') + arm(L, ...near)
  },
  // the thing is as big as he is
  ask: (L, s, down, left) => torso(L, 1, -17, -5, -44, 3, 10) + head(L, -5, down ? -44 : -46, down ? -3 : -9, 'worry', 'o') + arm(L, 3, -38, 20, -46, 36, -34) + at(25, down ? -13 : -15, qmark(down ? 3 : -1), down ? 7 : -3, left ? -1.25 : 1.25, 1.25) + arm(L, -8, -37, -8, -14, 23, -22),
  // the answer he got: held up as he jumps, then hugged all the way home
  told: (L, s, down) => s === 'still'
    ? at(36, -45, bang(), 6, 1.16) + arm(L, 5, -39, 20, -58, 38, -72) + torso(L, 0, -17, 0, -45, 0, 10) + head(L, -1, -46, -8, 'wide', 'grin') + arm(L, -5, -38, -26, -40, -25, -64)
    : torso(L, 1, -17, -4, -44, 3, 10) + head(L, -5, down ? -44 : -46, down ? -2 : -8, 'wide', 'grin') + arm(L, 3, -38, 20, -48, 31, -52) + at(29, down ? -14 : -17, bang(), down ? 8 : 0, 1.3) + arm(L, -8, -37, -4, -20, 25, down ? -36 : -38),
  form: (L, s, down) => arm(L, 8, -38, 22, -34, 37, -50) + torso(L, -2, -17, 6, -43, -4, 10) + head(L, down ? 9 : 6, down ? -42 : -45, down ? 8 : -2, 'worry', 'flat') + at(43, -51, form(down ? 8 : 0), down ? 13 : 3) + arm(L, -2, -37, 8, -18, 36, -40),
  hat: (L, s, down) => limb(`M7,-36Q34,-42 43,${down ? -22 : -28}`, L.coat) + torso(L, -2, -17, 3, -43, -3, 10) + head(bare(L), down ? 5 : 3, down ? -40 : -43, down ? 12 : 5, 'worry', 'frown') + at(25, down ? -19 : -23, hat(L) + hand(20, -1, L.skin), down ? 9 : -9, 0.94) + arm(L, -5, -37, -12, -20, 6, down ? -21 : -20),
  new: (L, s, down) => torso(L, 1, -17, -2, -45, 1, 10) + head(L, -2, down ? -45 : -47, down ? 2 : -6, 'wide', 'grin') + arm(L, 5, -38, 22, -30, 47, -20) + at(0, down ? 1 : -2, newBox(down ? 0 : 1)) + arm(L, -6, -38, -12, -14, 19, -18) + pass(down ? 2 : -2),
  leaving: (L, s, down) => torso(L, -4, -16, 4, -42, -6, 10) + head(L, down ? 5 : 3, down ? -39 : -42, down ? 13 : 7, 'worry', 'frown') + arm(L, 8, -35, 28, -30, 52, -14) + at(0, down ? 5 : 3, oldBox(down ? 0 : 1)) + arm(L, -2, -35, -8, -8, 24, -12),
}
export function walking(L, step, prop, left) {
  const s = step === 'still' ? step : ((step % 4) + 4) % 4, down = s === 0 || s === 2, g = GAIT[s]
  return (down && prop !== 'leaving' ? puff() : '') + shank(...g.far) + shank(...g.near) + at(0, down ? 1 : s === 'still' ? -2 : -4, (CARRY[prop] ?? CARRY[''])(L, s, down, left))
}

// The end of a long line. The first of them stands on the right, next to the last one who has a place of his own.
const CROWD = [
  (L) => feet() + arm(L, 5, -37, 18, -26, 0, -27) + upright(L) + head(L, 0, -45, 3, 'grump', 'frown') + arm(L, -5, -37, -12, -20, 12, -26),
  (L) => feet() + upright(L) + limb('M0,-46Q-4,-54 4,-62', L.skin, 7) + head(L, 5, -62, 6, 'wide', 'o'),
  (L) => feet() + upright(L) + head(L, 0, -45, -4, 'back', 'flat'),
  (L) => feet() + upright(L) + head(L, 0, -46, -8, 'up', 'shout') + arm(L, -5, -40, -26, -50, -22, -74, 'open', -10),
]
export const bunch = (Ls) => {
  const who = Ls.slice(0, 4), n = who.length
  return [1, 3, 0, 2].filter((i) => i < n).map((i) => at(((n - 1) / 2 - i) * 13 + 2, i % 2 ? -10 : 0, CROWD[i](who[i]), 0, 0.66)).join('')
}
