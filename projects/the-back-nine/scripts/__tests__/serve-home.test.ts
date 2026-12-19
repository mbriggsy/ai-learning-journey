/**
 * The permanent address (`serve-dist-with-headers.ts --home`), run as Windows runs it: plain `node`, from a folder outside
 * the repo. One address only, because the browser keeps his entries by address; and nothing a request sends may stop it.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const home = mkdtempSync(join(tmpdir(), 'b9-serve-home-'))
const script = join(home, 'scripts', 'serve-dist-with-headers.ts')
let port = 0
let server: ChildProcess

const start = (): ChildProcess => spawn(process.execPath, [script, '--home', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] })
const ask = (path: string, host: string, method = 'GET') =>
  new Promise<{ status: number; headers: Record<string, unknown>; body: string }>((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers: { host } }, (res) => {
      let body = ''
      res.on('data', (c: Buffer) => (body += c.toString()))
      res.on('end', () => resolve({ status: res.statusCode!, headers: res.headers, body }))
    })
    req.on('error', reject)
    req.end()
  })

beforeAll(async () => {
  mkdirSync(join(home, 'scripts'))
  mkdirSync(join(home, 'dist'))
  copyFileSync('scripts/serve-dist-with-headers.ts', script)
  copyFileSync('vercel.json', join(home, 'vercel.json'))
  writeFileSync(join(home, 'package.json'), '{ "type": "module" }')
  writeFileSync(join(home, 'dist', 'index.html'), 'first build')
  port = await new Promise<number>((resolve) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const p = (s.address() as AddressInfo).port
      s.close(() => resolve(p))
    })
  })
  server = start()
  await new Promise<void>((resolve, reject) => {
    server.stdout!.once('data', () => resolve())
    server.once('exit', (code) => reject(new Error(`the server left with ${code}`)))
  })
})
afterAll(async () => {
  // Gone before its folder is deleted: Windows keeps a folder a running program came from.
  const left = new Promise((r) => server.once('exit', r))
  server.kill()
  await left
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

describe('the permanent address', () => {
  it('serves the app at localhost with the shipped policy, and sends any other name for it there', async () => {
    const page = await ask('/', `localhost:${port}`)
    expect([page.status, page.body]).toEqual([200, 'first build'])
    expect(page.headers['content-security-policy']).toContain("default-src 'self'")
    for (const host of [`127.0.0.1:${port}`, 'evil.example']) {
      const moved = await ask('/?a=1', host)
      expect([moved.status, moved.headers.location]).toEqual([302, `http://localhost:${port}/?a=1`])
    }
  })

  it('a new build shows on the next load, with no restart', async () => {
    writeFileSync(join(home, 'dist', 'index.html'), 'second build')
    expect((await ask('/', `localhost:${port}`)).body).toBe('second build')
  })

  it('a bad request gets an error and the server stays up; a second copy leaves quietly', async () => {
    expect((await ask('/%E0%A4%A', `localhost:${port}`)).status).toBe(500)
    expect((await ask('/', `localhost:${port}`, 'POST')).status).toBe(405)
    const second = start()
    expect(await new Promise((r) => second.once('exit', r))).toBe(0)
    expect((await ask('/', `localhost:${port}`)).status).toBe(200)
  })
})
