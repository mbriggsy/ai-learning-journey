// Paints one picture with a paid image model, and writes down what it cost. Raw tries stay outside the repo.
//   node scripts/paint.mjs NAME --model google|openai --prompt FILE [--ref FILE]... [--shape 3:4|16:9|tall|wide|1:1] [--clear] [--n 2]
//   Google only: --layers 5 cuts the one --ref picture into that many full-size layers, each saved as its own file
// Needs GEMINI_API_KEY or OPENAI_API_KEY. Refuses to start a try that could take the total past the cap.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

/** Briggsy, 2026-12-31: up to $30 on pictures. Raising it is his call. */
const CAP = 30
const HOME = process.env.GARY_ART ?? 'C:/wt/gary-art'
const LEDGER = join(HOME, 'ledger.jsonl')
/** The most one try has a right to cost. Held against the cap until the real cost is known. */
let HOLD = 0.2

const args = process.argv.slice(2)
const name = args.shift()
const opt = { ref: [], shape: '3:4', n: 1, clear: false }
while (args.length) {
  const a = args.shift()
  if (a === '--clear') opt.clear = true
  else if (a === '--ref') opt.ref.push(args.shift())
  else if (['--model', '--prompt', '--shape', '--n', '--layers'].includes(a)) opt[a.slice(2)] = args.shift()
  else throw new Error(`Unknown option ${a}`)
}
if (!name || !/^[a-z0-9-]+$/.test(name) || !['google', 'openai'].includes(opt.model) || !opt.prompt) throw new Error('See the top of this file for how to call it.')
if (opt.layers) HOLD = 0.1 + 0.06 * Number(opt.layers)
const prompt = readFileSync(opt.prompt, 'utf8').trim()
const mime = (f) => (/\.png$/i.test(f) ? 'image/png' : /\.webp$/i.test(f) ? 'image/webp' : 'image/jpeg')

const lines = () => (existsSync(LEDGER) ? readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [])
/** Every try counts at its real cost, or at the full hold while it is running or if it never came back. */
const spent = () => {
  const tries = new Map()
  for (const l of lines()) tries.set(l.id, l.cost ?? HOLD)
  return [...tries.values()].reduce((a, b) => a + b, 0)
}
const write = (row) => appendFileSync(LEDGER, `${JSON.stringify(row)}\n`)

async function google() {
  const body = {
    model: 'gemini-nano-banana-3',
    input: [{ type: 'text', text: prompt }, ...opt.ref.map((f) => ({ type: 'image', mime_type: mime(f), data: readFileSync(f).toString('base64') }))],
    response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: { tall: '9:16', wide: '21:9' }[opt.shape] ?? opt.shape, image_size: '2K', background: opt.layers ? 'auto' : opt.clear ? 'transparent' : 'opaque' },
  }
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST', signal: AbortSignal.timeout(240_000), body: JSON.stringify(body),
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json', 'Api-Revision': '2026-05-20' },
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 600)}`)
  const all = []
  const walk = (o) => {
    if (!o || typeof o !== 'object') return
    if (o.type === 'image' && typeof o.data === 'string') all.push(o.data)
    Object.values(o).forEach(walk)
  }
  walk(j.steps ?? j.outputs ?? j)
  const u = j.usage ?? {}
  // $0.0504 a 2K picture, $1.50 per million in, $7.50 per million for text and thinking.
  const thought = (u.total_thought_tokens ?? 0)
  return { data: opt.layers ? all : all.at(-1), usage: u, cost: 0.0504 * (opt.layers ? all.length : 1) + ((u.total_input_tokens ?? 3000) * 1.5 + thought * 7.5) / 1e6 }
}

async function openai() {
  const size = { '3:4': '1152x1536', '16:9': '1920x1088', tall: '1088x2384', wide: '1920x640', '1:1': '1024x1024' }[opt.shape]
  const form = new FormData()
  for (const [k, v] of Object.entries({ model: 'gpt-image-2.6-sunburst', prompt, size, quality: 'high', output_format: 'png', background: opt.clear ? 'transparent' : 'opaque' })) form.append(k, v)
  for (const f of opt.ref) form.append('image[]', new Blob([readFileSync(f)], { type: mime(f) }), basename(f))
  const r = await fetch(`https://api.openai.com/v1/images/${opt.ref.length ? 'edits' : 'generations'}`, {
    method: 'POST', signal: AbortSignal.timeout(240_000), body: form, headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
  })
  const j = await r.json()
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 600)}`)
  const u = j.usage ?? {}
  const d = u.input_tokens_details ?? {}
  return { data: j.data?.[0]?.b64_json, usage: u, cost: ((u.output_tokens ?? 1372) * 30 + (d.image_tokens ?? 0) * 8 + (d.text_tokens ?? 0) * 5) / 1e6 }
}

const folder = join(HOME, name)
mkdirSync(folder, { recursive: true })
const n = Number(opt.n)
if (spent() + n * HOLD > CAP) { console.error(`STOP: $${spent().toFixed(2)} spent, and the cap is $${CAP}. Ask Briggsy.`); process.exit(2) }
let bad = 0
// All the tries go out at once: they don't depend on each other, and each takes about a minute.
await Promise.all(Array.from({ length: n }, async (_, i) => {
  const id = `${name}-${opt.model}-${Date.now().toString(36)}${i}`
  write({ id, name, model: opt.model, at: new Date().toISOString(), shape: opt.shape, clear: opt.clear, refs: opt.ref.map((f) => basename(f)), prompt })
  try {
    const { data, cost, usage } = await (opt.model === 'google' ? google() : openai())
    if (!data) throw new Error(`no picture came back: ${JSON.stringify(usage)}`)
    const files = [data].flat().map((d, k, list) => {
      const file = join(folder, `${id}${list.length > 1 ? `-layer${k}` : ''}.png`)
      writeFileSync(file, Buffer.from(d, 'base64'))
      return file
    })
    write({ id, cost, usage, files })
    console.log(`${files.join(' ')}  $${cost.toFixed(4)}`)
  } catch (e) {
    bad++
    // A refused request costs nothing. One that timed out may have been charged, so it keeps its hold.
    if (/^\d{3} /.test(e.message)) write({ id, cost: 0, error: e.message })
    console.error(`${id}: ${e.message}`)
  }
}))
console.log(`Spent so far: $${spent().toFixed(2)} of $${CAP}`)
process.exit(bad ? 1 : 0)
