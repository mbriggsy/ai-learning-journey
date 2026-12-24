// The five sounds, made in the browser with no files. Off until he turns it on; the choice is kept.
//
//   play(name)              canister drop lift throat switch
//   on()                    whether sound is on
//   toggle()                turns it over and gives the new state
//   make(ctx, out, name)    puts one sound on any audio context, from its time now; gives its length in seconds. play()
//                           uses it, and so can an offline context, to draw or measure a sound without a loudspeaker
//
// A browser stays silent until the first click or key on a page, so a remembered "on" starts there. The audio engine
// sleeps whenever nothing sounds: left awake it costs power all day.
const KEY = 'office-sound', LEVEL = 0.4
let loud = false, ctx = null, busy = 0, last = {}
try { loud = localStorage.getItem(KEY) === 'on' } catch { /* private mode: it just will not be remembered */ }

export const on = () => loud
export function toggle() {
  loud = !loud
  try { localStorage.setItem(KEY, loud ? 'on' : 'off') } catch { /* as above */ }
  if (loud) wake()
  return loud
}

function wake() {
  if (ctx || !loud || globalThis.navigator?.userActivation?.hasBeenActive === false) return
  ctx = new AudioContext()
}
for (const what of ['pointerup', 'keydown']) globalThis.addEventListener?.(what, wake, { capture: true, passive: true })

export async function play(name) {
  if (!loud) return
  wake()
  const now = performance.now()
  if (!ctx || now - (last[name] ?? -1e9) < 90) return // two at one moment are one sound
  last[name] = now
  busy++
  try {
    await ctx.resume()
    const out = new GainNode(ctx, { gain: LEVEL })
    out.connect(ctx.destination)
    const seconds = make(ctx, out, name)
    await new Promise((done) => setTimeout(done, seconds * 1000 + 250))
    out.disconnect()
  } catch { /* no loudspeaker, or not allowed: the picture says it all anyway */ }
  if (!--busy) ctx.suspend()
}

// ---- the parts of a sound ----
const hiss = new WeakMap() // one second of noise for each context
function noise(ctx) {
  if (!hiss.has(ctx)) {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0)
    for (let i = 0, n = 1; i < d.length; i++) d[i] = ((n = (n * 16807) % 2147483647) / 2147483647) * 2 - 1
    hiss.set(ctx, b)
  }
  return hiss.get(ctx)
}
// a level over time: [seconds from t, level], ... with curves that die away as real things do
function shape(param, t, points) {
  param.setValueAtTime(Math.max(1e-4, points[0][1]), t + points[0][0])
  for (const [at, v] of points.slice(1)) param.exponentialRampToValueAtTime(Math.max(1e-4, v), t + at)
}
// a tone whose pitch and level move
function tone(ctx, out, t, { type = 'sine', hz, level }) {
  const o = new OscillatorNode(ctx, { type }), g = new GainNode(ctx, { gain: 0 })
  shape(o.frequency, t, hz)
  shape(g.gain, t, level)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + level.at(-1)[0] + 0.01)
  return o
}
// noise through a filter that moves
function air(ctx, out, t, { kind = 'bandpass', hz, q = 1, level }) {
  const s = new AudioBufferSourceNode(ctx, { buffer: noise(ctx), loop: true }), b = new BiquadFilterNode(ctx, { type: kind, Q: q }), g = new GainNode(ctx, { gain: 0 })
  shape(b.frequency, t, hz)
  shape(g.gain, t, level)
  s.connect(b).connect(g).connect(out)
  s.start(t, (hz[0][1] % 97) / 100) // another piece of the noise for each part
  s.stop(t + level.at(-1)[0] + 0.01)
}
// a brass tube: it rings with whatever is put in, a little duller each time round
function tube(ctx, out, seconds, back) {
  const into = new GainNode(ctx), wait = new DelayNode(ctx, { delayTime: seconds, maxDelayTime: 0.1 }), dull = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1300 }), again = new GainNode(ctx, { gain: back })
  into.connect(out)
  into.connect(wait).connect(dull).connect(again).connect(wait)
  again.connect(out)
  return into
}
// something small and hard knocks on brass or wicker
const knock = (ctx, out, t, hz, level) => {
  tone(ctx, out, t, { type: 'triangle', hz: [[0, hz], [0.03, hz * 0.8]], level: [[0, level], [0.035, 0]] })
  air(ctx, out, t, { hz: [[0, hz * 3.6], [0.02, hz * 3]], q: 3, level: [[0, level * 1.3], [0.018, 0]] })
}

const SOUNDS = {
  // THOONK: a sip of air, the hollow pop as the tube swallows it, then the canister rattles off round the first bend
  canister(ctx, out, t, off) {
    const brass = tube(ctx, out, 0.0074 / off, 0.66)
    air(ctx, out, t, { hz: [[0, 420], [0.055, 2300]], q: 1.4, level: [[0, 0.01], [0.045, 0.34], [0.062, 0]] })
    tone(ctx, brass, t + 0.055, { hz: [[0, 860 * off], [0.016, 330 * off]], level: [[0, 0.3], [0.03, 0]] })
    tone(ctx, brass, t + 0.055, { hz: [[0, 265 * off], [0.05, 150 * off], [0.2, 96 * off]], level: [[0, 0.01], [0.006, 0.3], [0.09, 0.2], [0.2, 0.03], [0.32, 0]] })
    tone(ctx, brass, t + 0.055, { type: 'triangle', hz: [[0, 530 * off], [0.05, 300 * off], [0.2, 205 * off]], level: [[0, 0.01], [0.006, 0.13], [0.09, 0.07], [0.22, 0]] }) // what a laptop's small loudspeaker can play of it
    air(ctx, out, t + 0.1, { kind: 'lowpass', hz: [[0, 1500], [0.62, 320]], level: [[0, 0.01], [0.08, 0.09], [0.4, 0.04], [0.68, 0]] })
    ;[0.17, 0.215, 0.25, 0.305, 0.345, 0.42, 0.52].forEach((at, i) => knock(ctx, brass, t + at, [610, 540, 660, 500, 580, 470, 430][i] * off, 0.42 * 0.84 ** i))
    return 0.8
  },
  // it falls out into the wire basket: a soft thud, and two small bounces
  drop(ctx, out, t, off) {
    air(ctx, out, t, { hz: [[0, 1500], [0.05, 500]], level: [[0, 0.01], [0.03, 0.12], [0.055, 0]] })
    tone(ctx, out, t + 0.045, { hz: [[0, 190 * off], [0.12, 78 * off]], level: [[0, 0.01], [0.005, 0.36], [0.06, 0.16], [0.2, 0]] })
    ;[[0.05, 900, 0.14], [0.155, 760, 0.17], [0.225, 820, 0.11], [0.268, 700, 0.06]].forEach(([at, hz, v]) => knock(ctx, out, t + at, hz * off, v))
    return 0.34
  },
  // the lift: its doors roll, and a small brass bell
  lift(ctx, out, t) {
    air(ctx, out, t, { kind: 'lowpass', hz: [[0, 260], [0.3, 420]], level: [[0, 0.01], [0.08, 0.16], [0.24, 0.1], [0.34, 0]] })
    for (const [hz, v, long] of [[1175, 0.13, 0.95], [3243, 0.045, 0.4], [6350, 0.014, 0.16]]) tone(ctx, out, t + 0.16, { hz: [[0, hz], [long, hz * 0.998]], level: [[0, 0.01 * v], [0.003, v], [long, 0]] })
    return 1.15
  },
  // "a-HEM": somebody at his door. A voice made of a buzz and some breath, through the shape of a mouth that shuts
  throat(ctx, out, t, off) {
    const mouth = new GainNode(ctx), lips = new BiquadFilterNode(ctx, { type: 'lowpass', Q: 0.7 })
    shape(lips.frequency, t, [[0, 1900], [0.2, 900], [0.28, 2900], [0.42, 1700], [0.52, 420], [0.7, 260]])
    for (const [hz, q, v] of [[560, 5, 1], [1250, 7, 0.55], [2500, 8, 0.28]]) {
      const b = new BiquadFilterNode(ctx, { type: 'bandpass', frequency: hz * off, Q: q }), g = new GainNode(ctx, { gain: v })
      mouth.connect(b).connect(g).connect(lips)
    }
    lips.connect(out)
    for (const [at, hz, long, v] of [[0, [[0, 128], [0.15, 98]], 0.16, 1.1], [0.27, [[0, 150], [0.1, 138], [0.42, 92]], 0.44, 1.7]]) {
      const rough = new GainNode(ctx, { gain: 0.62 }), wob = new OscillatorNode(ctx, { type: 'square', frequency: 31 }), deep = new GainNode(ctx, { gain: 0.38 }) // the gravel
      wob.connect(deep).connect(rough.gain)
      wob.start(t + at)
      wob.stop(t + at + long + 0.02)
      rough.connect(mouth)
      tone(ctx, rough, t + at, { type: 'sawtooth', hz: hz.map(([x, f]) => [x, f * off]), level: [[0, 0.01], [0.03, v], [long * 0.5, v * 0.7], [long, 0]] })
      air(ctx, mouth, t + at, { hz: [[0, 900], [long, 700]], q: 0.5, level: [[0, 0.01], [0.02, v * 0.55], [0.09, v * 0.16], [long, 0]] })
    }
    return 0.76
  },
  // a light switch: two dry ticks, the second lower
  switch(ctx, out, t) {
    for (const [at, hz, v] of [[0, 2600, 0.3], [0.034, 1500, 0.45]]) {
      air(ctx, out, t + at, { hz: [[0, hz], [0.01, hz * 0.8]], q: 2, level: [[0, v], [0.012, 0]] })
      tone(ctx, out, t + at, { hz: [[0, hz / 7], [0.02, hz / 10]], level: [[0, v * 0.5], [0.028, 0]] })
    }
    return 0.08
  },
}
export function make(ctx, out, name, off = 1 + (Math.random() - 0.5) * 0.1) { // no two canisters weigh the same
  const t = ctx.currentTime + 0.01
  return SOUNDS[name](ctx, out, t, off) + 0.01
}
