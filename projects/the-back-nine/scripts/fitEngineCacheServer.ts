/**
 * The fit harness's answer store: the dev-server half of `src/store/fitEngineCache.ts` (preflight, 2026-12-07). Wired
 * into `vite.config.ts` only when the dev server starts with `VITE_FIT_ENGINE_CACHE=1`, which only
 * `playwright.fit.config.ts`'s webServer sets. It holds each finished date-search answer in this process's memory, keyed
 * by the whole request, so it dies with the server: one CI job, one store, never an answer from older code.
 *
 *   POST /__fit-engine-cache/get      body = key             → 200 + the saved answer, or 204 (not held)
 *   POST /__fit-engine-cache/put      body = {key, value}    → 204
 *   POST /__fit-engine-cache/refused  body = key             → 204 (an answer that would not round-trip identically)
 *   GET  /__fit-engine-cache/stats                           → {held, hits, misses, puts, refused}
 */
import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'

const readBody = (req: IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    const parts: Buffer[] = []
    req.on('data', (c: Buffer) => parts.push(c))
    req.on('end', () => resolve(Buffer.concat(parts).toString('utf8')))
    req.on('error', reject)
  })

export function fitEngineCacheServer(): Plugin {
  const store = new Map<string, string>()
  const stats = { hits: 0, misses: 0, puts: 0, refused: 0 }
  return {
    name: 'fit-engine-cache',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__fit-engine-cache', (req: IncomingMessage, res: ServerResponse) => {
        const op = (req.url ?? '').replace(/^\//, '')
        const done = (status: number, body?: string) => {
          res.statusCode = status
          if (body !== undefined) res.setHeader('content-type', 'application/json')
          res.end(body)
        }
        if (req.method === 'GET' && op === 'stats') return done(200, JSON.stringify({ held: store.size, ...stats }))
        if (req.method !== 'POST') return done(405)
        readBody(req).then(
          (body) => {
            if (op === 'get') {
              const v = store.get(body)
              if (v === undefined) {
                stats.misses++
                return done(204)
              }
              stats.hits++
              return done(200, v)
            }
            if (op === 'put') {
              let entry: { key: string; value: string }
              try {
                entry = JSON.parse(body) as { key: string; value: string }
              } catch {
                return done(400)
              }
              store.set(entry.key, entry.value)
              stats.puts++
              return done(204)
            }
            if (op === 'refused') {
              stats.refused++
              return done(204)
            }
            return done(404)
          },
          () => done(400),
        )
      })
    },
  }
}
