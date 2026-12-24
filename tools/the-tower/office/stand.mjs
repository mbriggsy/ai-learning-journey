// People on their feet: in line at the door, in the break room, walking, and the ones that sit on a cloud.
//
//   standing(pose, L)        one pose, 95 to 100 units tall. A pose it does not know gets the hat in hand.
//   walking(L, step, prop)   step counts up; four drawings take turns. prop: new, leaving, form, ask, hat or ''.
//   bunch(Ls)                up to four heads, for the end of a long line
//   poseFor(person, kind)    the pose's name for 'line' or 'rest', so that no other file has to know the names
//
// (0,0) is where the feet stand. Everybody faces right; the caller turns them round. In line they are turned to the
// door on the left, so a sign in a hand (the question mark) is drawn backwards here and reads right there.
import { CHALK, DUSK, HAM, INK, at, cactus, carton, cels, dot, fill, lampy, line, slip, todo, zeds } from './pen.mjs'
import { arm, head, leg, shoe, torso } from './people.mjs'

export const css = `
.hop{animation:hop 1.5s steps(1) infinite}
@keyframes hop{0%,100%{transform:none}8%{transform:scale(1.06,.93)}16%{transform:translate(0,-7px) scale(.96,1.05)}26%{transform:translate(0,-9px)}36%{transform:translate(0,-3px)}44%{transform:scale(1.05,.95)}52%{transform:none}}
.beg{animation:beg 1.1s steps(1) infinite}
@keyframes beg{0%,100%{transform:none}20%{transform:translate(3px,-3px)}40%{transform:translate(4px,-5px)}60%{transform:translate(2px,-2px)}80%{transform:translate(-1px,1px)}}
`

// ---- what they hold ----
const form = () => slip('M-9,-6L9,-8L10,30C11,42 4,46-3,42C-10,38-8,34-9,-6Z', CHALK, 1.4, 0.8, 1.5) + line('M-5,-1L5,-2M-5,3L5,2M-5,7L3,6', 1.1) + `<circle cx="0" cy="20" r="6.4" fill="none" stroke="${INK}" stroke-width="1.4" stroke-dasharray="2.6 2"/>` + line('M-3,42C2,40 6,38 3,34', 1.2)
const qmark = () => {
  const d = 'M-9,-24C-10,-40 14,-40 12,-25C11,-16 1,-16 1,-7'
  return line(d, 9) + line(d, 5.4, CHALK) + `<circle cx="1" cy="2" r="4.6" fill="${INK}"/><circle cx="1.6" cy="2" r="2.8" fill="${CHALK}"/>`
}
const badge = () => slip('M-6,0L-7,-15L5,-16L6,0Z', CHALK, 0.8, 0.4) + dot(-1, -9, 2.6)
const newBox = () => carton(17, -17, 32, 22, at(25, -21, `<g class="shake">${cactus()}</g>`) + at(9, -21, badge()))
const oldBox = () => carton(17, -17, 32, 22, at(9, -21, cactus()) + at(23, -21, lampy()))

const feet = () => leg(-4, -20, -6, -10, -6, 0) + leg(5, -20, 6, -10, 7, 0)
const upright = (L) => torso(L, 0, -18, 0, -45, 0, 10)
const carrying = (L, box) => upright(L) + head(L, 0, -46, 0, 'wide', 'grin') + arm(L, 5, -38, 22, -30, 47, -20) + box + arm(L, -4, -38, -8, -16, 19, -18)

const POSE = {
  // ---- in line ----
  ask: (L) => `<g class="hop">${leg(-4, -24, -7, -12, -6, -5, 34)}${leg(5, -24, 7, -12, 7, -5, 34)}${at(-33, -52, qmark(), 0, -1.2, 1.2)}${arm(L, -4, -43, -26, -34, -32, -58)}${torso(L, 0, -22, 1, -49, 0, 9)}${head(L, 1, -50, -7, 'up', 'shout')}${arm(L, 6, -42, 22, -30, 0, -34)}</g>`,
  beg: (L) => leg(-6, -21, -14, -10, -12, 0) + leg(2, -21, 6, -12, 4, 0) + `<g class="beg">${arm(L, 14, -39, 28, -34, 48, -46)}${at(54, -46, form())}${torso(L, -5, -19, 12, -42, -4, 10)}${head(L, 15, -43, 3, 'worry', 'smile')}${arm(L, 6, -37, 22, -18, 46, -36)}</g>`,
  hat: (L) => todo('hat in hand', feet() + arm(L, -5, -38, -20, -26, 4, -20) + upright(L) + head(L, 0, -46, 4, 'worry', 'flat') + arm(L, 6, -38, 22, -28, 10, -20)), // STAND-IN (U5)
  // ---- in the break room ----
  hire: (L) => feet() + carrying(L, newBox()),
  couch: (L) => {
    const sole = 'M-3,3L3,4C5,-2 8,-6 5,-9C1,-10-2,-6-3,3Z'
    return slip('M-50,-34C-52,-42-38,-42-38,-34L-37,-20L36,-20L37,-32C38,-40 50,-40 50,-32L48,-5L-48,-5Z', DUSK, 2, 1.2, 1.5) + line('M-44,-5L-46,0M44,-5L46,0M-37,-20L-38,-12L37,-12L36,-20', 1.8) +
      line('M8,-24Q28,-44 47,-38M8,-22Q26,-36 48,-32', 3.6) + at(49, -36, fill(sole), 14) + at(51, -29, fill(sole), 26) + `<g class="snore">${torso(L, 10, -23, -16, -25, 4, 9, 7)}</g><g class="snore">${head(L, -19, -25, -70, 'shut', 'gape')}</g>` + arm(L, -10, -24, -8, -10, -4, -3) + zeds(-24, -52)
  },
  stool: (L) => todo('on a stool with a cup, awake', feet() + arm(L, -5, -38, -20, -26, -10, -18) + upright(L) + head(L, 0, -46, 0, 'front', 'smile') + arm(L, 6, -38, 22, -28, 20, -44)), // STAND-IN (U5)
  // ---- on a cloud ----
  phone: (L) => leg(2, -12, 26, -22, 20, -1) + leg(-2, -12, 22, -10, 30, 0) + torso(L, -2, -8, 0, -36, 2, 11) + at(34, -20, fill('M-9,6L9,6L7,1L2,0L1.6,-17L-1.6,-17L-2,0L-7,1Z') + fill('M4,-22L-2,-20L-11,-26L-13,-13L-2,-15L4,-15Z') + `<ellipse cx="-12" cy="-19.4" rx="2.4" ry="6.6" fill="${CHALK}" stroke="${INK}" stroke-width="1.3" transform="rotate(9 -12 -19.4)"/>`) + head(L, 1, -37, -4, 'calm', 'flat') + arm(L, 6, -29, 20, -12, 33, -26) + line('M30,-20C22,-12 14,-20 8,-14C2,-8-8,-14-12,-22C-16,-30-22,-36-17,-46', 1.2) + arm(L, -4, -30, -26, -28, -14, -52) + at(-13, -54, slip('M-5,-5L5,-5L4,6L-4,6Z', INK, 0, 0), 14),
  hammock: (L) => line('M-46,2L-40,-46M48,2L42,-44', 3) + line('M-41,-42Q0,14 43,-40', 1.4) + `<g class="rock">${line('M10,-12Q26,-28 36,-34', 3.4)}${shoe(38, -33, -50)}${torso(L, 10, -12, -14, -19, -4, 9, 7)}${head(L, -17, -20, -48, 'calm', 'smile')}${slip('M-34,-28Q0,4 36,-32Q24,2 0,4Q-26,4-34,-28Z', HAM, 1.6, 1)}${arm(L, -8, -20, 4, -34, 14, -38)}${at(17, -42, slip('M-5,-9L6,-9L3,3L-2,3Z', CHALK, 0.6, 0.4) + line('M2,-9L6,-17M-1,-16Q6,-24 12,-14Z', 1.3))}</g>`,
  soaked: (L) => torso(L, -2, -6, 2, -34, -3, 13) + leg(2, -8, 24, -22, 18, 0) + head(L, 3, -35, 8, 'grump', 'frown') + arm(L, -4, -28, 4, -10, 18, -16) + arm(L, 6, -28, 26, -20, 6, -14),
  wave: (L) => {
    const w = (r) => arm(L, 6, -42, 30, -52, 30, -72, 'open', r)
    return feet() + upright(L) + arm(L, -5, -38, -20, -26, -10, -18) + head(L, 0, -46, -4, 'up', 'shout') + cels(0.5, w(-20), w(24))
  },
}

export const standing = (pose, L) => (POSE[pose] ?? POSE.hat)(L)

export function poseFor(p, kind) {
  if (kind === 'line') return p.ask === 'question' ? 'ask' : p.ask === 'permission' ? 'beg' : 'hat'
  return p.look === 'ready' ? 'hire' : p.look === 'idle' && p.mins >= 30 ? 'couch' : 'stool'
}

// STAND-IN (U5): two of the four steps, and only the boxes and the form are held
export function walking(L, step, prop) {
  const legs = [leg(-2, -20, -10, -12, -16, -1, 20) + leg(3, -20, 12, -14, 16, 0), leg(1, -20, 5, -10, 2, 0) + leg(1, -20, 8, -12, -2, -5, 30)][step % 2]
  if (prop === 'new' || prop === 'leaving') return todo('four steps', legs + carrying(L, prop === 'new' ? newBox() : oldBox()))
  return todo('four steps', legs + (prop === 'form' ? at(30, -44, form()) : '') + upright(L) + head(L, 0, -46, 4, 'front', 'flat') + arm(L, 6, -38, 20, -26, prop === 'form' ? 26 : 16, prop === 'form' ? -40 : -18))
}

// STAND-IN (U5): the heads are there, their shoulders are one coat each
export const bunch = (Ls) => todo('a bunch of heads', Ls.slice(0, 4).map((L, i) => at((i - (Ls.slice(0, 4).length - 1) / 2) * 15, i % 2 ? 0 : -7, feet() + upright(L) + head(L, 0, -44, 0, 'front', 'flat'), 0, 0.72)).join(''))
