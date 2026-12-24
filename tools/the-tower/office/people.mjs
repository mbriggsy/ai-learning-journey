// The people: twenty-four faces, and one set of parts to pose them with. A person faces right.
//
//   head   (0,0) is where the chin meets the neck
//   torso  from the hip (hx,hy) to the neck (nx,ny)
//   arm    from the shoulder (sx,sy) by way of the elbow (ex,ey) to the hand (hx,hy)
//   leg    from the hip by way of the knee to the foot
//   rise   how far a head reaches above its chin, so that a pose can keep it under a ceiling
//   gaze   where the middle between the eyes is, with head()'s own arguments
import { CHALK, DUSK, HAM, INK, PIST, TOB, at, dot, f, fill, line, slip } from './pen.mjs'

export const css = ''

const SKULL = {
  egg: { d: 'M-6,1C-18,-2-22,-16-18,-26C-15,-39 8,-42 15,-29C19,-21 18,-12 14,-7C10,1 2,2-6,1Z', e: [6, -21], n: [16, -18], m: [8, -7] },
  block: { d: 'M-13,-35C-4,-38 6,-37 11,-35L17,-9C18,1 10,3 0,2C-10,2-17,0-16,-9Z', e: [5, -25], n: [13.5, -22], m: [7, -7] },
  bean: { d: 'M-7,1C-14,-4-13,-20-13,-30C-13,-45 8,-47 12,-34C14,-26 9,-20 12,-12C14,-2 3,3-7,1Z', e: [4, -29], n: [11, -25], m: [5, -8] },
  turnip: { d: 'M-4,1C-20,2-26,-9-20,-19C-15,-27-12,-33 0,-34C12,-35 17,-27 20,-18C24,-7 14,2-4,1Z', e: [8, -21], n: [19, -18], m: [9, -7] },
  wedge: { d: 'M-17,-33C-8,-40 12,-39 17,-31C19,-22 10,-2 4,1C-2,3-6,1-9,-6C-13,-14-19,-24-17,-33Z', e: [6, -24], n: [14.5, -20], m: [3, -7] },
}
const NOSE = { beak: 'M-1,-4L12,3L-2,5', bulb: 'M-2,-4C6,-8 13,-3 11,3C8,8 1,6-2,4', up: 'M-2,0C2,2 6,-2 8,-6C10,0 6,6-2,5', droop: 'M-2,-6C6,-4 11,6 8,11C4,12 2,6-2,5' }
const HAIR = {
  quiff: (c) => slip('M-19,-16C-25,-38-10,-47 4,-42C15,-50 25,-40 15,-31C5,-36-6,-34-12,-20C-14,-15-18,-12-19,-16Z', c),
  hive: (c) => slip('M-17,-8C-28,-20-26,-46-6,-52C12,-54 20,-38 17,-28C8,-34-4,-32-9,-20C-10,-12-13,-6-17,-8Z', c) + line('M-20,-30C-10,-38 4,-42 14,-40M-22,-20C-16,-26-12,-28-9,-29M-13,-46C-6,-48 2,-48 8,-46', 1, CHALK),
  strands: () => line('M-11,-36C-6,-46 6,-46 13,-36M-10,-33C-4,-44 8,-42 14,-33M-13,-30L-17,-34M-13,-27L-18,-28M-13,-24L-18,-22', 1.3),
  flat: (c) => slip('M-14,-18L-19,-46L-2,-44L16,-47L12,-32C4,-35-6,-33-9,-20Z', c),
  bob: (c) => slip('M-10,-1C-27,2-28,-22-22,-32C-14,-46 12,-46 18,-28C8,-33-2,-31-6,-24C-8,-14-5,-6-10,-1Z', c),
  ring: (c) => slip('M-14,-14C-21,-12-25,-20-20,-26C-18,-29-13,-27-13,-22C-12,-18-11,-15-14,-14Z', c) + line('M0,-37C2,-42 6,-42 8,-40'),
  curls: (c) => slip('M-14,-10C-22,-10-25,-18-20,-22C-27,-28-20,-36-15,-34C-16,-44-4,-47 0,-42C5,-49 16,-45 14,-38C22,-37 21,-28 15,-28C8,-34-2,-34-8,-24C-6,-18-8,-10-14,-10Z', c),
  bun: (c) => slip('M-26,-44C-24,-53-11,-52-10,-44C-10,-36-24,-35-26,-44Z', c) + slip('M-12,-10C-18,-24-16,-46 2,-45C12,-45 14,-38 12,-33C2,-38-6,-32-8,-20C-8,-14-10,-8-12,-10Z', c),
  flop: (c) => slip('M-16,-10C-20,-30-20,-46-2,-46C14,-47 22,-34 17,-24C14,-30 11,-31 8,-24C5,-32 2,-32-1,-25C-6,-30-10,-20-16,-10Z', c),
  pony: (c) => slip('M-18,-26C-30,-36-42,-22-36,-6C-33,-14-26,-16-20,-15Z', c) + slip('M-20,-14C-26,-28-12,-41 2,-40C14,-40 19,-32 18,-24C8,-31-4,-30-10,-22C-14,-16-17,-10-20,-14Z', c),
  slick: (c) => slip('M-13,-16C-18,-36-10,-50 6,-46C14,-43 14,-36 12,-32C8,-39 2,-37 3,-32C-4,-34-9,-28-9,-18Z', c),
  puff: (c) => slip('M-12,-6C-24,-4-31,-16-26,-26C-32,-40-16,-54-2,-49C12,-54 26,-42 18,-28C10,-34-4,-34-8,-24C-6,-16-6,-8-12,-6Z', c),
  bald: () => line('M-8,-37C-10,-42-5,-44-3,-40', 1.2),
  // the second dozen: hats and louder hair, each with an outline of its own
  bowler: (c) => slip('M-15,-12C-20,-18-19,-26-16,-31L-7,-31C-9,-22-10,-14-15,-12Z', INK) + slip('M-15,-32C-16,-54 13,-54 12,-32Z', c) + fill('M-25,-34C-14,-31 8,-31 22,-34C20,-26-20,-26-25,-34Z') + line('M-14,-35C-6,-33 4,-33 11,-35', 2.2, CHALK),
  beret: (c) => slip('M-14,-12C-20,-18-19,-28-14,-33L-6,-32C-8,-24-9,-14-14,-12Z', INK) + slip('M-14,-30C-38,-26-34,-46-12,-47C6,-49 20,-42 14,-31C6,-35-6,-35-14,-30Z', c) + line('M-13,-47C-14,-50-12,-52-10,-53', 2),
  fez: (c) => slip('M-9,-34L-5,-52L10,-51L12,-34C5,-31-3,-31-9,-34Z', c) + line('M2,-52C-8,-55-15,-50-15,-40', 1.4) + fill('M-18,-41L-12,-41L-11,-32L-19,-32Z'),
  cap: (c) => slip('M-13,-12C-20,-16-20,-24-17,-30L-8,-30C-9,-22-9,-14-13,-12Z', INK) + slip('M-18,-29C-28,-42-8,-51 4,-48C17,-46 19,-37 13,-33L26,-30C25,-24 14,-27 7,-29C-2,-32-10,-32-18,-29Z', c) + line('M-14,-32C-6,-37 4,-37 13,-33M-2,-48C-6,-44-8,-40-8,-36', 1),
  visor: (c) => slip('M-13,-13C-20,-14-22,-24-17,-28L-9,-27C-10,-20-9,-14-13,-13Z', c) + line('M-4,-37L-9,-46M0,-38L-1,-48M4,-38L8,-47', 1.6) + slip('M-17,-31C-6,-35 4,-34 12,-32L31,-25C30,-20 18,-23 8,-26C-2,-29-10,-29-17,-27Z', PIST, 0.8, 0.6),
  flip: (c) => slip('M-11,-6C-14,4-32,6-37,-7C-32,-3-26,-6-25,-14C-28,-34-14,-47 3,-45C15,-44 20,-35 17,-26C10,-33-4,-33-8,-22C-9,-16-9,-10-11,-6Z', c),
  plaits: (c) => slip('M-16,-22C-26,-28-30,-20-34,-24C-40,-28-46,-20-41,-16C-36,-12-32,-18-28,-14C-24,-11-18,-14-16,-22Z', c) + fill('M-41,-23L-50,-29L-48,-14Z') + slip('M-14,-12C-24,-26-14,-43 1,-42C14,-42 19,-33 17,-25C8,-32-4,-31-9,-21C-11,-16-11,-13-14,-12Z', c) + line('M1,-42C-2,-38-6,-34-8,-28', 1, CHALK),
  scarf: (c) => slip('M-4,3C-20,2-26,-18-20,-31C-14,-45 10,-46 15,-33C4,-36-6,-28-5,-14C-4,-6 0,-1 6,1Z', c) + slip('M2,1L15,4L10,9L3,5L-3,11L-7,6Z', c) + dot(-14, -26, 1.6, INK) + dot(-9, -36, 1.6, INK) + dot(1, -39.5, 1.6, INK) + dot(-13, -14, 1.6, INK) + dot(-9, -4, 1.6, INK),
  spikes: (c) => slip('M-12,-10L-24,-9L-18,-17L-31,-21L-20,-27L-30,-37L-15,-36L-17,-49L-5,-40L2,-53L6,-40L18,-48L14,-35L21,-30C10,-35-4,-33-8,-23Z', c),
  sprout: (c) => slip('M-15,-14C-21,-24-18,-36-8,-38C-6,-46-1,-53 8,-51C15,-49 14,-41 8,-42C5,-42 6,-39 10,-37C2,-36-6,-32-9,-23C-11,-18-13,-15-15,-14Z', c),
  comb: (c) => slip('M-13,-12C-19,-13-21,-22-17,-26L-9,-25C-10,-19-9,-13-13,-12Z', c) + line('M-16,-27C-12,-43 4,-46 15,-34M-14,-27C-10,-39 4,-42 14,-32M-12,-27C-8,-36 4,-38 12,-31M-15,-28C-13,-46 0,-50 8,-45', 1.5),
  mop: (c) => slip('M-10,-4C-18,2-30,-6-26,-16C-34,-26-28,-38-20,-38C-18,-50-2,-50 2,-46C12,-51 22,-42 18,-34C24,-28 20,-20 14,-22C10,-26 6,-18 1,-22C-3,-25-6,-18-6,-12C-6,-8-6,-6-10,-4Z', c),
}
const SPECS = {
  round: ([x, y]) => `<g fill="none" stroke="${INK}" stroke-width="1.5"><circle cx="${x - 4}" cy="${y}" r="5.6"/><circle cx="${x + 8}" cy="${y}" r="5.6"/><path d="M${x + 1.6},${y}h.8M${x - 9.6},${y}l-9,-2"/></g>`,
  cat: ([x, y]) => line(`M${x - 11},${y - 6}L${x + 1},${y - 3}C${x},${y + 6} ${x - 8},${y + 6} ${x - 8},${y - 2}M${x + 3},${y - 3}L${x + 16},${y - 7}C${x + 14},${y + 6} ${x + 4},${y + 6} ${x + 3},${y - 3}M${x - 9},${y - 4}l-8,0`, 1.7),
  horn: ([x, y]) => line(`M${x - 9},${y - 5}h10v9h-10ZM${x + 4},${y - 5}h10v9h-10ZM${x + 1},${y - 2}h3M${x - 9},${y - 3}l-8,-1`, 2),
}

// Any two differ in at least two of skull, hair and coat. pat is the coat's cloth: stripe, dots or pin. No coat is PIST
// or HAM: those are the walls of whoever works and whoever is idle.
const FACES = [
  { skull: 'egg', hair: 'quiff', hc: INK, nose: 'bulb', skin: HAM, coat: DUSK, tie: TOB },
  { skull: 'block', hair: 'flat', hc: INK, nose: 'beak', skin: TOB, coat: CHALK, tie: INK },
  { skull: 'turnip', hair: 'hive', hc: TOB, nose: 'up', skin: CHALK, coat: INK, specs: 'cat', skirt: 1 },
  { skull: 'bean', hair: 'strands', nose: 'droop', skin: HAM, coat: TOB, tash: 1, tie: CHALK },
  { skull: 'egg', hair: 'bob', hc: INK, nose: 'up', skin: CHALK, coat: TOB, skirt: 1 },
  { skull: 'wedge', hair: 'ring', hc: TOB, nose: 'beak', skin: HAM, coat: INK, specs: 'round', tie: CHALK },
  { skull: 'egg', hair: 'puff', hc: INK, nose: 'up', skin: TOB, coat: DUSK, pat: 'stripe', skirt: 1 },
  { skull: 'bean', hair: 'bun', hc: CHALK, nose: 'droop', skin: HAM, coat: DUSK, skirt: 1 },
  { skull: 'block', hair: 'flop', hc: TOB, nose: 'bulb', skin: CHALK, coat: INK },
  { skull: 'turnip', hair: 'pony', hc: INK, nose: 'beak', skin: HAM, coat: CHALK, skirt: 1 },
  { skull: 'bean', hair: 'slick', hc: INK, nose: 'beak', skin: CHALK, coat: DUSK, pat: 'pin', tash: 1, tie: INK },
  { skull: 'wedge', hair: 'curls', hc: INK, nose: 'droop', skin: TOB, coat: CHALK, specs: 'horn', tie: DUSK },
  { skull: 'block', hair: 'bowler', hc: INK, nose: 'bulb', skin: HAM, coat: INK, pat: 'pin', tash: 1, tie: TOB },
  { skull: 'turnip', hair: 'beret', hc: TOB, nose: 'droop', skin: CHALK, coat: CHALK, pat: 'stripe' },
  { skull: 'bean', hair: 'fez', hc: DUSK, nose: 'bulb', skin: TOB, coat: CHALK, tie: INK },
  { skull: 'egg', hair: 'visor', hc: TOB, nose: 'beak', skin: HAM, coat: CHALK, specs: 'round', tie: INK },
  { skull: 'wedge', hair: 'cap', hc: DUSK, nose: 'up', skin: CHALK, coat: TOB, pat: 'dots' },
  { skull: 'turnip', hair: 'flip', hc: INK, nose: 'up', skin: TOB, coat: DUSK, pat: 'dots', skirt: 1 },
  { skull: 'egg', hair: 'plaits', hc: INK, nose: 'bulb', skin: CHALK, coat: INK, pat: 'dots', specs: 'round', skirt: 1 },
  { skull: 'block', hair: 'scarf', hc: CHALK, nose: 'droop', skin: HAM, coat: DUSK, pat: 'dots', skirt: 1 },
  { skull: 'wedge', hair: 'spikes', hc: INK, nose: 'bulb', skin: TOB, coat: CHALK, pat: 'stripe' },
  { skull: 'block', hair: 'sprout', hc: TOB, nose: 'up', skin: HAM, coat: TOB, pat: 'stripe' },
  { skull: 'bean', hair: 'comb', hc: INK, nose: 'beak', skin: CHALK, coat: INK, pat: 'pin', specs: 'horn', tie: HAM },
  { skull: 'turnip', hair: 'mop', hc: CHALK, nose: 'droop', skin: TOB, coat: INK, pat: 'stripe', skirt: 1 },
]
export const face = (n) => FACES[n % 24]

// The outline of a skull, its nose and what is on it, as points: enough to know how high a turned head reaches.
const edges = new Map()
function edge(L) {
  if (edges.has(L)) return edges.get(L)
  const pts = [], K = SKULL[L.skull]
  for (const [d, ox, oy] of [[K.d, 0, 0], [NOSE[L.nose], ...K.n], ...[...HAIR[L.hair](L.hc).matchAll(/d="([^"]+)"/g)].map((m) => [m[1], 0, 0])]) {
    const t = d.match(/[A-Z]|-?[\d.]+/g)
    let how = 'M', i = 0, x = 0, y = 0
    while (i < t.length) {
      if (/[A-Z]/.test(t[i])) { how = t[i++]; continue }
      const n = t.slice(i, i + (how === 'C' ? 6 : 2)).map(Number)
      if (how === 'C') {
        for (const k of [0.2, 0.35, 0.5, 0.65, 0.8]) {
          const m = 1 - k
          pts.push([0, 1].map((j) => [ox, oy][j] + m ** 3 * [x, y][j] + 3 * m * m * k * n[j] + 3 * m * k * k * n[2 + j] + k ** 3 * n[4 + j]))
        }
      }
      ;[x, y] = n.slice(-2)
      pts.push([x + ox, y + oy])
      i += n.length
    }
  }
  edges.set(L, pts)
  return pts
}
const turn = (x, y, rot) => { const a = (rot * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] }
export const rise = (L, rot = 0, flip = 0) => 0.8 - Math.min(...edge(L).map(([x, y]) => turn(flip ? -x : x, y, rot)[1]))
export function gaze(L, x, y, rot = 0, o = {}) {
  const e = SKULL[L.skull].e, [dx, dy] = turn(o.flip ? -e[0] - 2 : e[0] + 2, e[1], rot), s = o.s ?? 1
  return [x + dx * s, y + dy * s]
}

function eyes(L, kind) {
  const [x, y] = SKULL[L.skull].e, s = L.skin === CHALK ? '#fff' : CHALK
  const eye = (cx, cy, rx, ry, px, py, r = 1.7) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${s}" stroke="${INK}" stroke-width="1.2"/>` + dot(px, py, r)
  const a = x - 4, b = x + 8
  const lid = (cx, cy, rx, ry, cut = 0.6) => `<path d="M${f(cx - rx)},${f(cy + cut)}C${f(cx - rx)},${f(cy - ry * 1.32)} ${f(cx + rx)},${f(cy - ry * 1.32)} ${f(cx + rx)},${f(cy + cut)}Z" fill="${L.skin}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`
  switch (kind) {
    case 'manic': return eye(a, y - 1, 5, 6, a + 1, y, 1.3) + eye(b, y, 4.2, 5, b, y + 1, 1.3) + line(`M${a - 5},${y - 11}l8,3M${b - 2},${y - 7}l7,-4`, 1.8)
    case 'calm': return line(`M${a - 4},${y + 1}q4,-5 8,0M${b - 4},${y + 1}q4,-5 8,0`, 1.6)
    case 'shut': return line(`M${a - 4},${y - 1}q4,4 8,0M${b - 4},${y - 1}q4,4 8,0`, 1.6)
    case 'up': return eye(a, y, 4.8, 6, a + 1.6, y - 3, 1.8) + eye(b, y, 4.2, 5.6, b + 1.6, y - 2.8, 1.8)
    case 'wide': return eye(a, y, 5.4, 6.6, a + 0.6, y, 1.5) + eye(b, y, 5, 6.2, b + 0.6, y, 1.5)
    case 'worry': return eye(a, y, 4.6, 5.8, a + 2, y - 1.4, 1.9) + eye(b, y, 4.2, 5.4, b + 1.8, y - 1.4, 1.9) + line(`M${a - 5},${y - 7}l8,-4M${b - 2},${y - 11}l6,5`, 1.7)
    case 'back': return eye(a, y, 4.8, 5.8, a - 2, y + 1, 1.8) + eye(b, y, 4.2, 5.4, b - 2, y + 1, 1.8) + line(`M${a - 4},${y - 8}l7,-2M${b - 3},${y - 9}l6,3`, 1.6)
    case 'grump': return eye(a, y, 4.4, 5, a + 1, y + 1.6, 1.7) + eye(b, y, 4, 4.8, b + 0.6, y + 1.6, 1.7) + line(`M${a - 5},${y - 6}l9,3M${b - 3},${y - 3}l8,-3`, 2.2)
    case 'half': return eye(a, y, 4.6, 5.4, a + 1.8, y + 2.6, 1.8) + eye(b, y, 4.2, 5, b + 1.6, y + 2.6, 1.8) + lid(a, y, 4.6, 5.4) + lid(b, y, 4.2, 5)
    case 'pop': return eye(b, y + 1, 3.4, 4, b + 0.6, y + 1.6, 1.2) + eye(a, y - 1.6, 6.6, 7.8, a + 1, y - 1, 1.2) + line(`M${b - 2},${y - 7}l6,-2`, 1.8)
    case 'spin': return [[a, y - 1, 1.15], [b, y, 1]].map(([cx, cy, k]) => `<ellipse cx="${cx}" cy="${cy}" rx="${5.4 * k}" ry="${6 * k}" fill="${s}" stroke="${INK}" stroke-width="1.2"/>` + at(cx, cy, line('M0,0C1,-2 3,0 1.6,1.8C-1,4-4,1-2.6,-1.6C-1,-4.4 3,-4.2 4,-1.4', 1.1), 0, k)).join('')
    case 'wink': return eye(a, y - 0.5, 5, 6, a + 1.2, y + 0.4, 1.5) + line(`M${b + 4},${y - 4}l-8,3.4l8,2.6M${a - 5},${y - 11}l8,3`, 1.8)
    case 'squeeze': return line(`M${a - 4},${y - 4}l7,3.6l-7,3M${b + 4},${y - 4}l-7,3.6l7,3`, 1.8)
    case 'sly': return eye(a, y, 4.6, 5.4, a - 2.4, y + 0.6, 1.9) + eye(b, y, 4.2, 5, b - 2.2, y + 0.6, 1.9) + lid(a, y, 4.6, 5.4, -0.6) + lid(b, y, 4.2, 5, -0.6) + line(`M${a - 5},${y - 9}q5,-4 9,-1`, 1.6)
    default: return eye(a, y, 4.4, 5.6, a + 2, y + 0.6, 1.8) + eye(b, y, 4, 5.2, b + 1.8, y + 0.6, 1.8)
  }
}
function mouth(L, kind) {
  const [x, y] = SKULL[L.skull].m
  switch (kind) {
    case 'grit': return slip(`M${x - 6},${y - 3}l13,-1.5l-1,6l-11,0Z`, CHALK, 0.5, 0.5, 1.2) + line(`M${x - 5},${y}l11,-.6M${x - 2},${y - 3}v5M${x + 2.4},${y - 3.6}v5`, 0.9)
    case 'smile': return line(`M${x - 6},${y - 2}q7,6 12,-2`, 1.6)
    case 'grin': return slip(`M${x - 7},${y - 4}C${x - 2},${y - 2} ${x + 4},${y - 3} ${x + 9},${y - 6}C${x + 8},${y + 5} ${x - 5},${y + 6} ${x - 7},${y - 4}Z`, CHALK, 0.4, 0.4, 1.3) + line(`M${x - 5},${y}q6,2 12,-2`, 0.9)
    case 'o': return `<ellipse cx="${x + 2}" cy="${y - 1}" rx="3" ry="3.8" fill="${INK}"/>`
    case 'shout': return fill(`M${x - 5},${y - 4}C${x},${y - 8} ${x + 8},${y - 7} ${x + 8},${y - 1}C${x + 6},${y + 5} ${x - 5},${y + 4} ${x - 5},${y - 4}Z`) + fill(`M${x - 2},${y + 1}q4,-3 7,0q-3,3 -7,0`, HAM)
    case 'wavy': return line(`M${x - 6},${y}q2,-4 4,0t4,0t4,-1`, 1.5)
    case 'gape': return fill(`M${x - 6},${y - 3}C${x - 2},${y - 7} ${x + 6},${y - 6} ${x + 7},${y - 2}C${x + 4},${y + 4} ${x - 5},${y + 4} ${x - 6},${y - 3}Z`)
    case 'frown': return line(`M${x - 6},${y + 1}q6,-6 12,-1`, 1.7)
    case 'snarl': return slip(`M${x - 6},${y + 1}C${x - 2},${y - 2} ${x + 2},${y - 7} ${x + 9},${y - 7}L${x + 9},${y - 1}C${x + 3},${y} ${x},${y + 3} ${x - 5},${y + 4}Z`, CHALK, 0.4, 0.4, 1.3) + line(`M${x - 1},${y - 2.6}l1.4,5M${x + 3},${y - 5.4}l.6,5.6`, 0.9)
    case 'bite': return line(`M${x - 6},${y - 3}q6,3 13,-2`, 1.6) + slip(`M${x - 1},${y - 1.8}l8,-1.6l-.4,5l-6.6,.8Z`, CHALK, 0.3, 0.3, 1.1) + line(`M${x + 3},${y - 2.4}v5`, 0.9)
    case 'tongue': return line(`M${x - 6},${y - 2}q5,3 12,-1`, 1.6) + slip(`M${x + 1},${y - 0.6}C${x + 1},${y + 7} ${x + 8},${y + 6} ${x + 6.6},${y - 1.6}Z`, L.skin === HAM ? TOB : HAM, 0.3, 0.3, 1.2)
    case 'whistle': return `<ellipse cx="${x + 4}" cy="${y - 1}" rx="2" ry="2.3" fill="${INK}"/>` + line(`M${x + 8},${y - 5}q2.4,3.6 .4,7`, 1)
    case 'sing': return `<ellipse cx="${x + 1}" cy="${y - 0.6}" rx="5" ry="5.6" fill="${INK}"/>` + fill(`M${x - 2.6},${y + 2.4}q3.6,-3.4 7.2,0q-3.6,4 -7.2,0`, HAM)
    case 'howl': return fill(`M${x - 7},${y - 5}C${x},${y - 9} ${x + 9},${y - 8} ${x + 9},${y - 2}C${x + 7},${y + 6} ${x - 5},${y + 6} ${x - 7},${y - 5}Z`) + fill(`M${x - 4.6},${y - 5}q6,-3 11.6,-.6l-.6,3q-5,-1.6 -10,.4Z`, CHALK) + slip(`M${x + 1},${y + 1}C${x + 4},${y - 1} ${x + 8},${y - 1} ${x + 13},${y + 5}C${x + 11},${y + 9} ${x + 4},${y + 7} ${x + 1},${y + 1}Z`, L.skin === HAM ? TOB : HAM, 0.3, 0.3, 1.2)
    default: return line(`M${x - 5},${y - 1}l10,-1`, 1.6)
  }
}
const nose = (L) => {
  const [x, y] = SKULL[L.skull].n
  return at(x, y, slip(NOSE[L.nose], L.skin === TOB ? TOB : HAM, 0.8, 0.6, 1.4))
}
// eye: manic calm shut up wide worry back grump front half pop spin wink squeeze sly.
// mth: grit smile grin o shout wavy gape frown flat snarl bite tongue whistle sing howl.
// o: { flip, front, behind, s }: turned to look left; markup over the face (a cap); markup behind the head; its size.
// The outer group marks a face: office-check.mjs counts them.
export function head(L, x, y, rot, eye, mth, o = {}) {
  const K = SKULL[L.skull], [mx, my] = K.m, s = o.s ?? 1
  const tash = L.tash ? fill(`M${mx - 8},${my - 4}C${mx - 2},${my - 10} ${mx + 4},${my - 8} ${mx + 11},${my - 5}C${mx + 6},${my - 1} ${mx},${my - 5} ${mx - 8},${my - 4}Z`) : ''
  const specs = !L.specs ? '' : eye !== 'manic' ? SPECS[L.specs](K.e) : SPECS[L.specs]([K.e[0], K.e[1] + 7]) // slid down the nose
  return `<g data-head="">${at(x, y, (o.behind || '') + slip(K.d, L.skin, 1.4, 0.8, 1.5) + HAIR[L.hair](L.hc) + mouth(L, mth) + eyes(L, eye) + specs + nose(L) + tash + (o.front || ''), rot, o.flip ? -s : s, s)}</g>`
}

// a fat ink stroke with a thinner colored one slipping about inside it
export const limb = (d, c, w = 5.6) => line(d, w + 2.4) + `<g transform="translate(.7 .5)">${line(d, w, c)}</g>`
// k: 'fist', 'open', 'point' (one finger, up until turned) or 'limp' (hangs from the wrist)
export const hand = (x, y, c, k = 'fist', r = 0) => k === 'open'
  ? at(x, y, line('M0,0L-5,-9M0,-1L-1,-12M1,-1L3.4,-11.4M2,0L7.6,-7.6M2,2L8,0', 4.4) + line('M0,0L-5,-9M0,-1L-1,-12M1,-1L3.4,-11.4M2,0L7.6,-7.6M2,2L8,0', 2.4, c) + `<circle cx=".6" cy="1" r="4.4" fill="${c}"/>` + line('M-3.4,2.6C-1,6.4 4,6 5,1.6', 1.2), r)
  : k === 'point' ? at(x, y, line('M0,-1L0,-10', 4.6) + line('M0,-1L0,-10', 2.4, c) + `<circle cx=".5" cy=".4" r="3.7" fill="${c}"/><circle r="3.9" fill="none" stroke="${INK}" stroke-width="1.3"/>` + line('M0,-3L0,-9.6', 2.4, c), r)
  : k === 'limp' ? at(x, y, line('M0,0L-3,9M1,0L1.4,11M3,0L6,9', 4.4) + line('M0,0L-3,9M1,0L1.4,11M3,0L6,9', 2.4, c) + `<circle cx="1" cy="0" r="3.8" fill="${c}"/>` + line('M-3,-1C-2,-5 4,-5 5,-1', 1.3), r)
  : `<circle cx="${f(x + 0.6)}" cy="${f(y + 0.4)}" r="3.7" fill="${c}"/><circle cx="${f(x)}" cy="${f(y)}" r="3.9" fill="none" stroke="${INK}" stroke-width="1.3"/>`
export const arm = (L, sx, sy, ex, ey, hx, hy, k, r) => limb(`M${sx},${sy}Q${ex},${ey} ${hx},${hy}`, L.coat) + hand(hx, hy, L.skin, k, r)
export const shoe = (x, y, r = 0) => at(x, y, fill('M-3,-5L3,-5C5,-3 11,-3 12,1L-4,1Z'), r)
export const leg = (hx, hy, kx, ky, fx, fy, r = 0) => line(`M${hx},${hy}Q${kx},${ky} ${fx},${fy}`, 3.4) + shoe(fx, fy, r)
// bow: how far the back bends; wh and wn: half the width at the hip and at the neck
export function torso(L, hx, hy, nx, ny, bow = 0, wh = 10, wn = 6) {
  const a = Math.atan2(ny - hy, nx - hx), px = -Math.sin(a), py = Math.cos(a), mx = (hx + nx) / 2 + px * bow, my = (hy + ny) / 2 + py * bow
  const p = (x, y, k) => `${f(x + px * k)},${f(y + py * k)}`
  const w = L.skirt ? wh + 2 : wh
  const d = `M${p(hx, hy, w)}Q${p(mx, my, wh * 0.8)} ${p(nx, ny, wn)}Q${p(nx + (nx - hx) * 0.12, ny + (ny - hy) * 0.12, 0)} ${p(nx, ny, -wn)}Q${p(mx, my, -wh * 1.1)} ${p(hx, hy, -w)}Z`
  const tie = L.tie
    ? fill(`M${p(nx, ny + 2, 4)}L${p(mx, my, 6)}L${p(mx + (hx - nx) * 0.2, my + (hy - ny) * 0.2, 3)}L${p(mx, my, 1.5)}Z`, L.tie)
    : fill(`M${p(nx, ny + 1, 5)}L${p(mx + (nx - hx) * 0.1, my + (ny - hy) * 0.1, 5)}L${p(nx, ny + 1, -1)}Z`, L.coat === CHALK ? HAM : CHALK)
  // the cloth: across the back at so much of its length, as wide as the coat is there
  const across = (t) => { const [x, y] = [0, 1].map((j) => (1 - t) ** 2 * [hx, hy][j] + 2 * (1 - t) * t * [mx, my][j] + t * t * [nx, ny][j]); return [x, y, w + (wn - w) * t - 1.4] }
  const cloth = !L.pat ? '' : L.pat === 'stripe' ? line([0.12, 0.36, 0.6, 0.84].map((t) => { const [x, y, k] = across(t); return `M${p(x, y, k)}L${p(x, y, -k)}` }).join(''), 2.2, L.coat === CHALK ? INK : CHALK)
    : L.pat === 'dots' ? [0.15, 0.4, 0.65].map((t, i) => { const [x, y, k] = across(t); return (i % 2 ? [-0.2] : [-0.6, 0.25]).map((q) => `<circle cx="${f(x + px * k * q)}" cy="${f(y + py * k * q)}" r="1.5" fill="${L.coat === CHALK ? INK : CHALK}"/>`).join('') }).join('')
    : line([-0.6, -0.1, 0.4].map((q) => { const a = across(0.1), b = across(0.85); return `M${p(a[0], a[1], a[2] * q)}L${p(b[0], b[1], b[2] * q)}` }).join(''), 0.8, CHALK)
  return slip(d, L.coat, 1.8, 1, 1.5) + cloth + tie
}
export const chair = (r = 0) => at(-10, 0, slip('M-4,-22L20,-21L19,-17L-3,-18Z', TOB, 1, 0.8) + line('M-3,-20C-6,-32-8,-40-7,-50', 2.6) + slip('M-12,-52L-3,-52L-2,-38L-10,-37Z', TOB, 1, 0.8) + line('M7,-18L6,-7M6,-7L-5,-1M6,-7L17,-1M6,-7L7,0', 2) + dot(-5, 0, 2) + dot(17, 0, 2) + dot(7, 0, 2), r)
