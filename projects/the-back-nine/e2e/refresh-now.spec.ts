/**
 * "Refresh now" over his entries, on the built app behind the home server (`serve-dist-with-headers.ts --home`), with
 * the strict CSP and a real service worker.
 *
 * Why it exists: once, after that press, the page stayed white for 30 seconds with no error (2026-12-23). The cause was
 * never found, so `public/late-page.js` is the net, and each arm here breaks the new build a different way. In every one
 * the page must say so and offer its button, nothing may reload by itself, the button must bring B9 back, and what the
 * browser holds must be the same to the byte.
 */
import { test, expect, type Page } from '@playwright/test'
import { spawn } from 'node:child_process'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { VAULT_DB_NAME, VAULT_KEYS, VAULT_STORE_NAME } from '../src/shared/model'
import { copy } from '../src/ui/copy'

test.use({ serviceWorkers: 'allow' })

const freePort = () =>
  new Promise<number>((resolve) => {
    const s = createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address() as AddressInfo
      s.close(() => resolve(port))
    })
  })

/** The home folder as `promote-home.ts` lays it out, served at its own address. */
async function serveHome() {
  const home = mkdtempSync(join(tmpdir(), 'b9-refresh-'))
  mkdirSync(join(home, 'scripts'))
  cpSync('scripts/serve-dist-with-headers.ts', join(home, 'scripts/serve-dist-with-headers.ts'))
  cpSync('vercel.json', join(home, 'vercel.json'))
  writeFileSync(join(home, 'package.json'), '{ "type": "module" }')
  const putBuild = () => cpSync('dist', join(home, 'dist'), { recursive: true })
  putBuild()
  const port = await freePort()
  const server = spawn(process.execPath, ['--import', 'tsx', join(home, 'scripts/serve-dist-with-headers.ts'), '--home', String(port)], { stdio: 'ignore' })
  const address = `http://localhost:${port}/`
  await expect.poll(() => fetch(address).then((r) => r.status, () => 0), { timeout: 20_000 }).toBe(200)
  return {
    address,
    dist: join(home, 'dist'),
    putBuild,
    stop: () => {
      server.kill()
      rmSync(home, { recursive: true, force: true, maxRetries: 5 })
    },
  }
}
type Home = Awaited<ReturnType<typeof serveHome>>

/** Everything the browser holds for B9, bytes and all. */
const held = (page: Page) =>
  page.evaluate(
    ([db, store]) =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open(db!)
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction(store!)
          const keys = tx.objectStore(store!).getAllKeys()
          const values = tx.objectStore(store!).getAll()
          tx.oncomplete = () => {
            open.result.close()
            resolve(JSON.stringify([keys.result, values.result], (_, v: unknown) => (v instanceof Uint8Array ? [...v] : v)))
          }
        }
      }),
    [VAULT_DB_NAME, VAULT_STORE_NAME],
  )

/** Three records of a saved plan's shape: enough for the unlock card, which reads no further before the passphrase. */
const plantSavedPlan = (page: Page) =>
  page.evaluate(
    ([db, store, ...keys]) =>
      new Promise<void>((resolve, reject) => {
        const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n))
        const open = indexedDB.open(db!)
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction(store!, 'readwrite')
          for (const key of keys) {
            tx.objectStore(store!).put(key === 'model' ? { iv: bytes(12), ciphertext: bytes(900) } : { salt: bytes(16), iv: bytes(12), wrappedDataKey: bytes(48) }, key)
          }
          tx.oncomplete = () => {
            open.result.close()
            resolve()
          }
        }
      }),
    [VAULT_DB_NAME, VAULT_STORE_NAME, ...VAULT_KEYS],
  )

const unlockCard = (page: Page) => page.getByRole('heading', { name: copy.unlockHeading })
const net = (page: Page) => page.locator('#late-page')

/** A page the old build's worker runs, over a saved plan. */
async function openSavedPlan(page: Page, home: Home): Promise<void> {
  await page.goto(home.address)
  await expect(page.getByRole('button', { name: copy.coldStartBegin })).toBeVisible({ timeout: 30_000 })
  await plantSavedPlan(page)
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await expect(unlockCard(page)).toBeVisible({ timeout: 30_000 })
}

/** The newer build lands (`change` edits its folder; its `sw.js` always differs), and "Refresh now" is pressed. Gives
 *  what the browser held just before, and a count of the page loads since. */
async function refreshNow(page: Page, home: Home, change: () => void = () => {}) {
  change()
  appendFileSync(join(home.dist, 'sw.js'), '\n// the newer build\n')
  await page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration())!.update()))
  const button = page.getByRole('button', { name: copy.updateReload })
  await expect(button, 'the newer build was never offered').toBeVisible({ timeout: 60_000 })
  const before = await held(page)
  let loads = 0
  page.on('domcontentloaded', () => loads++)
  await button.click()
  return { before, loads: () => loads }
}

/** The net's words are up over an empty page; they stay up, and nothing reloads by itself. */
async function expectTheNet(page: Page, loads: () => number): Promise<void> {
  await expect(net(page).getByRole('alert'), 'the page stayed white and said nothing').toContainText('B9 has not opened yet.', { timeout: 20_000 })
  await expect(net(page).getByRole('button', { name: copy.restoreRetry })).toBeVisible()
  const now = loads()
  expect(now, 'the press loads the page once').toBeLessThanOrEqual(1)
  await page.waitForTimeout(3_000)
  expect(loads(), 'the page reloaded by itself').toBe(now)
}

test.describe('"Refresh now" never ends on a white page', () => {
  test.describe.configure({ timeout: 120_000 })
  let home: Home
  test.beforeEach(async () => {
    home = await serveHome()
  })
  test.afterEach(() => home.stop())

  test('a whole build opens, and the net never shows', async ({ page }) => {
    await openSavedPlan(page, home)
    const { before, loads } = await refreshNow(page, home)
    await expect.poll(loads).toBe(1)
    await expect(unlockCard(page)).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(7_000) // past the net's own wait
    await expect(net(page)).toHaveCount(0)
    expect(loads()).toBe(1)
    expect(await held(page)).toBe(before)
  })

  test('a build whose first script is gone: the net, then B9, with a half-typed setup kept', async ({ page }) => {
    await page.goto(home.address)
    await page.getByRole('button', { name: copy.coldStartBegin }).click()
    const names = page.getByRole('dialog')
    await names.getByLabel(copy.setupNameYou, { exact: true }).fill('Pat')
    await names.getByLabel(copy.setupNameSpouse, { exact: true }).fill('Sam')
    await names.getByRole('button', { name: copy.setupNewPlanStart, exact: true }).click()
    await expect(names).toHaveCount(0)
    await expect.poll(() => held(page), 'the setup was never kept').toContain('Pat')
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))

    const { before, loads } = await refreshNow(page, home, () => {
      const at = join(home.dist, 'index.html')
      const whole = readFileSync(at, 'utf8')
      const torn = whole.replace(/\/assets\/main-[^"]+\.js/, '/assets/main-gone.js')
      expect(torn, '[non-vacuity] the page names no first script to lose').not.toBe(whole)
      writeFileSync(at, torn)
      // The worker keeps `index.html` by its revision, so the torn page needs a new one.
      const sw = join(home.dist, 'sw.js')
      writeFileSync(sw, readFileSync(sw, 'utf8').replace(/(url:"index\.html",revision:")[^"]+/, '$1torn'))
    })
    await expectTheNet(page, loads)
    expect(await held(page)).toBe(before)

    home.putBuild() // the server is whole again; the worker still holds the torn page
    await net(page).getByRole('button').click()
    await expect(page.getByRole('button', { name: copy.coldStartResume })).toBeVisible({ timeout: 30_000 })
    await expect(net(page)).toHaveCount(0)
    expect(await held(page)).toBe(before)

    // The next visit has a worker again, and the bad copy is not in it.
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    await page.reload()
    await expect(page.getByRole('button', { name: copy.coldStartResume }), 'the bad copy came back').toBeVisible({ timeout: 5_000 })
    expect(await held(page)).toBe(before)
  })

  test('a service worker that gets stuck once the page is out: the net, then B9 from the server', async ({ page }) => {
    await openSavedPlan(page, home)
    const { before, loads } = await refreshNow(page, home, () => {
      const at = join(home.dist, 'sw.js')
      writeFileSync(at, `self.addEventListener('fetch', (e) => { if (e.request.mode !== 'navigate') for (;;); });\n${readFileSync(at, 'utf8')}`)
    })
    await expectTheNet(page, loads)
    await net(page).getByRole('button').click()
    await expect(unlockCard(page)).toBeVisible({ timeout: 30_000 })
    await expect(net(page)).toHaveCount(0)
    expect(await held(page)).toBe(before)
  })

  test('a stylesheet that never comes: the net stays over the unstyled app, and leaves when the styles land', async ({ page }) => {
    // The home server's own page, with no worker in between: a stylesheet held back also stops the browser's painting.
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/assets/*.css', async (route) => {
      await held
      await route.continue()
    })
    void page.goto(home.address).catch(() => {})
    await expect(net(page).getByRole('alert')).toBeVisible({ timeout: 20_000 })
    await page.waitForTimeout(2_000)
    await expect(net(page), 'the net left an unstyled page behind').toBeVisible()
    release()
    await expect(net(page)).toHaveCount(0, { timeout: 10_000 })
    await expect(page.getByRole('button', { name: copy.coldStartBegin })).toBeVisible()
  })

  test('an app that opens while the button works: no reload over what he types', async ({ page }) => {
    let letTheAppIn = () => {}
    const app = new Promise<void>((resolve) => (letTheAppIn = resolve))
    let answer = () => {}
    const server = new Promise<void>((resolve) => (answer = resolve))
    await page.route('**/assets/main-*.js', async (route) => (await app, route.continue()))
    await page.route('**/late-page.js?server', async (route) => (await server, route.continue()))
    let loads = 0
    page.on('domcontentloaded', () => loads++)
    void page.goto(home.address).catch(() => {})
    await net(page).getByRole('button').click({ timeout: 20_000 })
    letTheAppIn()
    await page.getByRole('button', { name: copy.coldStartBegin }).click()
    const name = page.getByRole('dialog').getByLabel(copy.setupNameYou, { exact: true })
    await name.fill('Pat')
    const before = loads
    answer()
    await page.waitForTimeout(3_000)
    await expect(name, 'the page reloaded over a typed name').toHaveValue('Pat')
    expect(loads).toBe(before)
  })

  test('a screen that never arrives after B9 has opened: the net, and its button works again after Cancel', async ({ page }) => {
    await page.route('**/assets/IntakeApp-*.js', () => {})
    await page.goto(home.address, { waitUntil: 'commit' })
    await expect(page.getByRole('button', { name: copy.coldStartBegin })).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(1_000) // the net looks four times a second: let it see B9 open
    await page.getByRole('button', { name: copy.coldStartBegin }).click()
    const words = net(page).getByRole('alert')
    await expect(words, 'the page stayed white and said nothing').toContainText('This page has not opened yet.', { timeout: 20_000 })
    await expect(words).toContainText('If you changed a saved plan, you can lose the changes you haven’t saved.')

    // The app's own guard over unsaved work (`useUnloadGuard`), stood in for: the browser asks before it reloads.
    await page.evaluate(() => window.addEventListener('beforeunload', (e) => e.preventDefault()))
    const button = net(page).getByRole('button')
    const press = async () => {
      const question = page.waitForEvent('dialog', { timeout: 20_000 })
      await button.click()
      const asked = await question
      expect(asked.type()).toBe('beforeunload')
      return asked
    }
    await (await press()).dismiss()
    await expect(words, 'the title still says it is loading').toContainText('This page has not opened yet.')
    await expect(button, 'the button stayed dead').not.toHaveAttribute('aria-disabled', 'true')
    await (await press()).accept()
    await expect(page.getByRole('button', { name: copy.coldStartBegin })).toBeVisible({ timeout: 30_000 })
    await expect(net(page)).toHaveCount(0)
  })

  test('a browser that never answers for the saved plan: the net, then B9', async ({ page }) => {
    await openSavedPlan(page, home)
    // The next load only: its own first read of the saved plan never comes back.
    await page.addInitScript(() => {
      if (sessionStorage.getItem('stuck-once') !== null) return
      sessionStorage.setItem('stuck-once', '1')
      const silent = Object.defineProperties(Object.create(IDBOpenDBRequest.prototype), {
        addEventListener: { value: () => {} },
        removeEventListener: { value: () => {} },
      }) as IDBOpenDBRequest
      IDBFactory.prototype.open = () => silent
    })
    const { before, loads } = await refreshNow(page, home)
    await expectTheNet(page, loads)
    await net(page).getByRole('button').click()
    await expect(unlockCard(page)).toBeVisible({ timeout: 30_000 })
    expect(await held(page)).toBe(before)
  })
})
