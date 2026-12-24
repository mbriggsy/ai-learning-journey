// The pen: the palette, the ink line that misses its color by a hair, measuring, held drawings, and the few things that
// more than one drawing file needs. Look A's own code.
//
// Every function here returns markup. A drawing's timing goes in data-s, never in style: motion.adopt sets it on the
// element right after the drawing is put in the page.

// Eight colors. TAXI is the loud one: it only ever means "somebody needs you". NIGHT is the wall of a dark room: light
// enough that an ink line and a dusk coat still show on it.
export const INK = '#221A2E', DUSK = '#595C96', CHALK = '#F6F1E7', HAM = '#F0A79F', PIST = '#C3D29A', TOB = '#A35838', TAXI = '#FFCE1B', NIGHT = '#8285B5'

const FACE = '"Franklin Gothic Medium","ITC Franklin Gothic","Avenir Next Condensed","Gill Sans",Futura,"Trebuchet MS",sans-serif'
const LITE = '"Franklin Gothic Book","ITC Franklin Gothic","Avenir Next Condensed","Gill Sans",Futura,"Trebuchet MS",sans-serif'

// Every move is a held drawing: poses that snap and hold. The clock in motion.mjs sets the time of all of them.
export const css = `
:root{--ink:${INK};--dusk:${DUSK};--chalk:${CHALK};--ham:${HAM};--pist:${PIST};--tob:${TOB};--taxi:${TAXI};--night:${NIGHT};--face:${FACE};--lite:${LITE}}
svg *{transform-origin:0 0}
svg text{font-family:var(--face)}
svg .lite{font-family:var(--lite)}
.cel{opacity:0}.cel:first-child{opacity:1}
.n2>.cel{animation:n2 var(--d) steps(1) infinite}
.n3>.cel{animation:n3 var(--d) steps(1) infinite}
.n4>.cel{animation:n4 var(--d) steps(1) infinite}
@keyframes n2{0%{opacity:1}50%,100%{opacity:0}}
@keyframes n3{0%{opacity:1}33.33%,100%{opacity:0}}
@keyframes n4{0%{opacity:1}25%,100%{opacity:0}}
.shake{animation:shake .5s steps(1) infinite}
@keyframes shake{0%,100%{transform:none}25%{transform:translate(1px,0)}75%{transform:translate(-1px,.6px)}}
.rock{animation:rock 2.6s steps(1) infinite}
@keyframes rock{0%,100%{transform:none}25%{transform:rotate(-1.6deg)}50%{transform:rotate(-3deg)}75%{transform:rotate(-1.6deg)}}
.snore{animation:snore 2.8s steps(1) infinite}
@keyframes snore{0%,100%{transform:none}20%{transform:translate(0,-1px)}35%{transform:translate(0,-2.2px)}65%{transform:translate(0,-1px)}}
.zed{animation:zed 2.8s steps(1) infinite}
@keyframes zed{0%{transform:translate(0,0) scale(.6);opacity:0}10%{transform:translate(0,0) scale(.6);opacity:1}30%{transform:translate(3px,-6px) scale(.8);opacity:1}50%{transform:translate(1px,-12px);opacity:1}75%,100%{transform:translate(4px,-17px) scale(1.1);opacity:0}}
@media (prefers-reduced-motion:reduce){svg *{animation:none!important}svg .still{display:none}}
`

export const f = (n) => +n.toFixed(1)

// Chance that comes out the same every time: seed() first, then rnd().
let seedN = 1
export const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647
export const seed = (s) => {
  let h = 7
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483647
  seedN = h || 1
  return h
}

export const at = (x, y, inner, rot = 0, sx = 1, sy = sx) => `<g transform="translate(${f(x)} ${f(y)})${rot ? ` rotate(${f(rot)})` : ''}${sx !== 1 || sy !== 1 ? ` scale(${+sx.toFixed(3)} ${+sy.toFixed(3)})` : ''}">${inner}</g>`
// a flat shape of color, and its wiry ink line, that do not quite meet
export const slip = (d, fill, dx = 1.6, dy = 1.1, w = 1.3, ink = INK) => `<path d="${d}" fill="${fill}" transform="translate(${dx} ${dy})"/><path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
export const line = (d, w = 1.3, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
export const fill = (d, c = INK, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`
export const dot = (x, y, r, c = INK) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${c}"/>`
export const box = (x, y, w, h) => `M${f(x)},${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`
// a rectangle ruled by a tired draughtsman: corners miss by a hair
export const wonk = (x, y, w, h, j = 1.5) => {
  const r = () => (rnd() - 0.5) * 2 * j
  return `M${f(x + r())},${f(y + r())}L${f(x + w + r())},${f(y + r())}L${f(x + w + r())},${f(y + h + r())}L${f(x + r())},${f(y + h + r())}Z`
}
// two, three or four drawings that take turns, once round in d seconds. A --p on a group around it shifts its beat.
export const cels = (d, ...frames) => `<g class="n${frames.length}" data-s="--d:${d}s">${frames.map((x, i) => `<g class="cel" data-s="animation-delay:calc(${f((-(frames.length - i) * d) / frames.length * 100) / 100}s + var(--p,0s))">${x}</g>`).join('')}</g>`
// a state that still borrows another state's drawing. The sheet shows it as an empty cell; take the mark away with the real drawing.
export const todo = (what, svg) => `<g data-todo="${what}">${svg}</g>`

// the sign painter: one wiry stroke alphabet for the few big signs. sign() gives { w, svg }, standing on y 0.
const AB = {
  A: [9, 'M0,0L4.5,-14L9,0M2,-4.5L7.4,-5'], B: [9, 'M1,0L1.5,-14C10,-15 9,-8 1.4,-7.4C11,-8 10,1 1,0'], C: [9, 'M9,-12C4,-17-1,-10 1,-4C3,2 8,0 9.5,-3'], D: [10, 'M1,0L1,-14C12,-13 12,0 1,0'],
  E: [8, 'M8.5,-14L1,-13.4L1,0L9,-.6M1,-7L7,-7.6'], F: [8, 'M8.5,-14L1,-13.4L1,0M1,-7L7,-7.6'], G: [10, 'M9,-12C4,-17-1,-10 1,-4C3,2 10,1 9.4,-6L5,-5.6'], H: [9, 'M1,0L1.4,-14M9,0L8.6,-14M1,-7L9,-7.6'],
  I: [3, 'M1.5,0L1.5,-14'], K: [9, 'M1,0L1,-14M9,-14L1.4,-6L9,0'], L: [8, 'M1,-14L1,0L8,-.6'], M: [11, 'M0,0L1.6,-14L5.6,-4L9.6,-14L11,0'], N: [9, 'M1,0L1,-14L9,0L9,-14'], O: [11, 'M5,-14C-2,-14-1,0 5,0C12,0 12,-14 5,-14'],
  P: [9, 'M1,0L1.4,-14C10,-15 10,-6 1.4,-6'], R: [9, 'M1,0L1.4,-14C10,-15 10,-7 1.4,-6.6L9,0'], S: [9, 'M8.4,-12C5,-16 0,-13 2,-9C4,-6 10,-7 8.6,-2C6,2 1,0 .4,-3'], T: [9, 'M0,-13.4L10,-14M5,-13.6L4.6,0'],
  U: [10, 'M1,-14C0,-2 2,0 5,0C9,0 10,-4 9.4,-14'], W: [13, 'M0,-14L3.4,0L6.6,-10L9.6,0L13,-14'], Y: [9, 'M0,-14L4.6,-6.6L9.4,-14M4.6,-6.6L4.4,0'], ' ': [5, ''],
}
export const sign = (s, h, w = 1.6, c = INK, j = 1) => {
  const k = h / 14
  let x = 0, svg = ''
  ;[...s].forEach((ch, i) => {
    const [cw, d] = AB[ch] || AB[' ']
    if (d) svg += at(x, (i % 2 ? -1 : 1) * j * k * 0.6, line(d, w / k, c), (((i * 37) % 7) - 3) * j, k)
    x += (cw + 3.4) * k
  })
  return { w: x - 3.4 * k, svg }
}

// ---- measuring ----
let ruler = null
// how wide these words are at this size. lite: in the lighter face, which state words use.
export function measure(text, px, lite) {
  ruler ??= document.createElement('canvas').getContext('2d')
  ruler.font = `${px}px ${lite ? LITE : FACE}`
  return ruler.measureText(text).width
}
// the longest wording that fits, or ''
export const fit = (wordings, width, px, lite) => wordings.find((s) => measure(s, px, lite) <= width) ?? ''

// ---- things more than one file draws, with look A's arguments ----
export const canister = (x = 0, y = 0, r = 0, s = 1) => at(x, y, slip('M-9,-4.4L9,-4.4L9,4.4L-9,4.4Z', TOB, 0.4, 0.4, 1.4) + fill('M-12,-5L-7,-5L-7,5L-12,5ZM7,-5L12,-5L12,5L7,5Z') + line('M-4,-1.4L4,-1.4', 1.2, CHALK), r, s)
// on a desk: a desk top is at y -32
export const typewriter = (x = 0, y = -32) => at(x, y, line('M14,-18L14,-38L27,-39L27,-18', 1.2) + fill('M15,-18L15,-37L27,-38L27,-18Z', CHALK) + slip('M0,0L2,-6L12,-13L12,-20L32,-20L34,0Z', INK, 0, 0) + line('M8,-20L36,-20', 4) + dot(38, -20, 2.6) + line('M4,-5L11,-10M9,-4L16,-9M15,-4L20,-8', 1.2, CHALK))
export const cactus = () => slip('M-6,0L6,0L5,-8L-5,-8Z', CHALK, 0.6, 0.4) + slip('M-3.6,-8C-5,-24 5,-24 4,-8Z', PIST, 0.8, 0.4) + line('M-3.6,-13C-9,-13-9,-17-8.6,-19M4,-12C9,-12 9,-15 8.6,-18M-1,-12v-5M1.6,-11v-5', 1.4)
export const lampy = () => line('M0,0L-4,-13L4,-22', 1.8) + slip('M0,-26L11,-20L6,-13L-1,-20Z', DUSK, 0.8, 0.4)
// a cardboard box, its left foot at x,y; `what` sticks out of the top
export const carton = (x, y, w = 30, h = 22, what = '') => at(x, y, what + slip(`M0,0L1,${-h}L${w - 1},${-h - 0.6}L${w},0Z`, TOB, 1.6, 0.8, 1.5) + line(`M1,${-h}L-7,${-h - 5}M${w - 1},${-h - 0.6}L${w + 6},${-h - 6}`, 1.5) + line(`M${w * 0.34},${-h * 0.5}h${w * 0.32}`, 2, CHALK))
export const zeds = (x, y) => ['0', '-1.4'].map((d, i) => at(x + i * 7, y, `<g class="zed still" data-s="animation-delay:${d}s">${line('M0,-7L7,-7.6L0,0L8,-.6', 1.7)}</g>`)).join('')
// hangs from its top right corner
export const cobweb = (x, y, s = 1) => at(x, y, line('M0,0L-22,-4M0,0L-19,9M0,0L-12,18M0,0L-2,22M-14,-2.6Q-11,2-12.4,5.8Q-8,7-8,12Q-3,11-1.4,14M-19,-3.4Q-15,3-16,7.6Q-10,9-10,15.4Q-4,14-1.8,19', 0.8), 0, s)
