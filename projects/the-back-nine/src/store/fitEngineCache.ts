/**
 * The fit harness's date-search answer cache (preflight, 2026-12-07). DEV ONLY, and only when the dev server was
 * started with `VITE_FIT_ENGINE_CACHE=1` (playwright.fit.config.ts's webServer sets it; nothing else does, so the app,
 * the Caddie harness and the built `dist/` never see it).
 *
 * Why: the fit gate is a LAYOUT gate, and each of its tests opened a fresh page that re-ran its household's date
 * search from scratch. Measured on 6a1daaa9's first third (83 tests, CI settings): the tests spent at least 82% of
 * their time waiting on the engine, and 72% of that engine time re-derived an answer the same run had already
 * computed (dip's 16k-path final, 17 times at ~104 s). The engine is a pure function of its inputs (CLAUDE.md, the
 * layer rules), so the same input always gives the same answer: the first page to ask computes it live and every later
 * page with the identical input reads it from the dev server's memory.
 *
 * What keeps it from ever showing a page a wrong answer:
 *  - the key is the WHOLE request (input, seed, tier), not a hash of it; the store lives in one dev-server process,
 *    so no answer outlives the code that computed it (each CI job starts its own server);
 *  - only a finished answer is kept (a `cancelled` sweep or a calm error never is);
 *  - an answer is kept only if it comes back IDENTICAL after the save-and-load round trip (`same` below: NaN, -0,
 *    an undefined-valued key, key order, plain objects only); anything else is refused and the page stays live;
 *  - a lookup that fails for any reason falls through to the live engine.
 * A test that watches the engine WORK (the computing window, a refresh's loading veil) opts out with
 * `liveEngine(page)` (e2e/reviewSurface.ts), which sets `__fitEngineCacheOff` before the app loads.
 */
import type { EngineHandle } from './engineClient'

const TAG = '\u0000fit\u0000'
const ENDPOINT = '/__fit-engine-cache'

/** A JSON-safe copy that keeps what JSON drops or bends (NaN, ±Infinity, -0, undefined). Anything that is not a
 *  plain object, an array, a string, a finite-or-special number, a boolean or null throws: it is never cached. */
export function toJsonSafe(v: unknown): unknown {
  if (v === undefined) return `${TAG}u`
  if (v === null || typeof v === 'boolean') return v
  if (typeof v === 'number') {
    if (Number.isNaN(v)) return `${TAG}NaN`
    if (v === Infinity) return `${TAG}+Inf`
    if (v === -Infinity) return `${TAG}-Inf`
    if (Object.is(v, -0)) return `${TAG}-0`
    return v
  }
  if (typeof v === 'string') {
    if (v.startsWith(TAG)) throw new Error('fit engine cache: a string collides with the tag')
    return v
  }
  if (Array.isArray(v)) {
    const out: unknown[] = []
    for (let i = 0; i < v.length; i++) {
      if (!(i in v)) throw new Error('fit engine cache: a sparse array')
      out.push(toJsonSafe(v[i]))
    }
    return out
  }
  if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v)) out[k] = toJsonSafe((v as Record<string, unknown>)[k])
    return out
  }
  throw new Error(`fit engine cache: unsupported value (${Object.prototype.toString.call(v)})`)
}

/** The inverse of {@link toJsonSafe}. */
export function fromJsonSafe(v: unknown): unknown {
  if (typeof v === 'string' && v.startsWith(TAG)) {
    const t = v.slice(TAG.length)
    if (t === 'u') return undefined
    if (t === 'NaN') return NaN
    if (t === '+Inf') return Infinity
    if (t === '-Inf') return -Infinity
    if (t === '-0') return -0
    throw new Error(`fit engine cache: unknown tag ${t}`)
  }
  if (Array.isArray(v)) return v.map(fromJsonSafe)
  if (v !== null && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v)) out[k] = fromJsonSafe((v as Record<string, unknown>)[k])
    return out
  }
  return v
}

/** Strict structural identity: Object.is on every leaf (NaN equals NaN, -0 differs from 0), the same keys in the
 *  same order, an undefined-valued key differs from an absent one, plain objects and dense arrays only. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      if (!(i in a) || !(i in b) || !same(a[i], b[i])) return false
    }
    return true
  }
  if (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype) return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  for (let i = 0; i < ka.length; i++) {
    const k = ka[i] as string
    if (k !== kb[i] || !same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) return false
  }
  return true
}

/** The saved form of an answer, or null when it would not come back identical (then it is never cached). */
export function encodeIfFaithful(value: unknown, decode: (s: string) => unknown = (s) => fromJsonSafe(JSON.parse(s))): string | null {
  try {
    const s = JSON.stringify(toJsonSafe(value))
    return same(decode(s), value) ? s : null
  } catch {
    return null
  }
}

const cacheOff = (): boolean => (globalThis as { __fitEngineCacheOff?: boolean }).__fitEngineCacheOff === true

async function post(path: string, body: string): Promise<Response | null> {
  try {
    return await fetch(`${ENDPOINT}/${path}`, { method: 'POST', body })
  } catch {
    return null
  }
}

/** The engine handle with its date search read through the dev server's answer store. */
export function withFitEngineCache(h: EngineHandle): EngineHandle {
  return {
    ...h,
    runDateSearch: async (input, seed, tier, requestEpoch) => {
      if (cacheOff()) return h.runDateSearch(input, seed, tier, requestEpoch)
      let key: string | null
      try {
        key = JSON.stringify(toJsonSafe([input, seed, tier]))
      } catch {
        key = null // an input the codec refuses: this search runs live and is never kept
      }
      if (key !== null) {
        const hit = await post('get', key)
        if (hit !== null && hit.status === 200) {
          try {
            return fromJsonSafe(JSON.parse(await hit.text())) as Awaited<ReturnType<EngineHandle['runDateSearch']>>
          } catch {
            // an unreadable entry: fall through to the live engine
          }
        }
      }
      const wire = await h.runDateSearch(input, seed, tier, requestEpoch)
      if (key !== null && wire.kind === 'date-search' && wire.outcome.kind !== 'cancelled') {
        const saved = encodeIfFaithful(wire)
        void post(saved === null ? 'refused' : 'put', saved === null ? key : JSON.stringify({ key, value: saved }))
      }
      return wire
    },
  }
}
