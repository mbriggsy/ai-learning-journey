import { expect, type CDPSession, type Page } from '@playwright/test'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { test, pinPlantDay, REAL, REAL_DPR, PHONE, PHONE_DPR, FINAL_TIER_MS, SETTLED_RESULT, gotoSeedFinal, settleLayout } from './reviewSurface'
// Every word the walk presses or waits on is the CATALOG's, never re-typed here: a literal is a second copy of the
// product's words, and a re-word would silently break the walk that reads it.
import { copy, slots } from '../src/ui/copy'
import { SEED_BUILD_YEAR } from '../src/ui/devSeeds'
import { ROUTE_ROWS, routeHash, routeOf } from '../src/ui/shell/routes'
import { conversionLineChoice } from '../src/ui/rothLinePlan'

/**
 * The Caddie's WALK (own harness: playwright.caddie.config.ts, `pnpm caddie:walk`) — captures the cold-read bundle the
 * reader panel consumes (.claude/skills/caddie/SKILL.md). NOT a gate: the few assertions here are presence companions,
 * so a broken surface fails the walk RED instead of bundling a blank page (the insight-029 vacuity discipline).
 *
 * Act 6 · RC21 re-pointed the walk at the RightCapital clone's screens. The old walk drove the answer page's quiet doors,
 * the assumptions panel, the lever sheets, the GoalPicker and the old intake's steps, all gone (RC4 to RC19); its
 * witness walks (`intake:fork`, `paycheck`, `leftover`, `kept`, `typedbelow`, `typedmoved`) and their per-witness word
 * assertions left with those surfaces. Their laws live in the gates now: the pay check's standing line and its gate in
 * e2e/rc-screens.spec.ts (the "pay check" arms), the W drawer's faces in its RC13b and RC14 arms, the stepper in its
 * RC14 arms. The git history (this file before RC21) holds the old walks.
 *
 * Bundle law (from the verified research, 2026-07-09), unchanged:
 *  - Words are captured VERBATIM from the DOM (`copy.txt`/`dialog.txt`) — a reader never OCRs the product's sentences.
 *  - The above-fold frame ships at CSS scale (REAL's 1440px long edge, under the ~2576px model ingestion cap); text-
 *    critical regions additionally ship as DEVICE-scale crops (small text survives).
 *  - Colour-vision arms use Chrome's own emulation (CDP setEmulatedVisionDeficiency) — a screening flag for the
 *    readers, never a colour verdict; every chart on a state is cropped under each arm (`cvd-<arm>-<chart>.png`).
 *  - Capture order matters: fold/aria/copy first (no visual side effects), then the above-fold + CVD shots (same pinned
 *    scroll), then fullpage (and the full scroll under each CVD arm) + element crops LAST (they may scroll).
 *  - Run-stamped bundle dirs: temp/caddie/<run>/<target>/<viewport>/<state>/, so a re-walk never overwrites a bundle a
 *    reader panel is mid-read on.
 *
 * TARGETS (`CADDIE_TARGETS="seed:retired,vault:datesavedrisen,solve:surplus,intake:new"`, a comma list; back-compat
 * `CADDIE_SEED=budget` is one seed target; default `seed:retired`):
 *  - `seed:<key>` — the seed's settled answer lands on the home: `landing` (Dashboard → Snapshot), then every page the
 *    shell draws, in the route table's order (`page-<screen>`: Balance Sheet, Investment, Analysis's five tabs, Stress
 *    Test, Social Security, Health Care, Cash Flows, Tax Strategies, Profile's pages, Settings), each reached by its
 *    address and settled; then the seed's own extras where `SEED_EXTRAS` has a row (`homesale`: the sale's drawer three
 *    ways, Add income → Home sale, Blueprint's Goals, Cash Flows' Income drill, Maps on the sale year, Settings'
 *    Methodology and Tax Assumptions, then the tray's "One-time money" row on the sale; `dateinherit`: that row on a
 *    gift; `nc` and `health`: the tray's Roth row holding a set amount, with its notes; `healthline`: the line plan's
 *    Health Care card, Settings' echo, and the tray's line states, KTD12's refusal among them; `healthnc`, `healthss` and
 *    `retired`: Health Care's Medicare step card, and on `healthnc` the card again once the tray's bigger marketplace
 *    discount is applied, then on `healthnc` and `healthss` the tray's Roth row with its notes and the discount line;
 *    `floorceiling`, `budgetguardrails`, `budget`, `dateguardrails` and `datencguardrails`: a spending style on
 *    Probability on both routes and the style-only pair on Comparisons and Retirement Details, `walkSpendingRule`);
 *    then, where the home's StaleBanner carries a standing line with a door, that door's drawer
 *    (`door-<slug>`), the shell's one home for a "this answer may be out of date" fix. `CADDIE_EXTRAS_ONLY=1` walks a
 *    seed's extras alone (a pre-walk of one new surface); `CADDIE_PAGES=<screen>,…` walks only those pages, each shut
 *    and then with its Action Items tray open (a pre-walk of one page).
 *  - `vault:<key>` — the decrypt-on-return arc: the unlock card (`unlock`), the re-entry gate where the return raises
 *    one (`gate`), the affirmed home (`landing`) and its standing line's drawer where it has one.
 *  - `solve:<key>` — the recommend-second arc on Tax Strategies: its first frame (`landing`), the goal picked by its
 *    label and Find pressed (`pending`, the Calculating frame), then the Winner card and its list at full worker
 *    precision (`committed`); a household the solve refuses ends on its own words (`after-find`).
 *  - `intake:new` — a fresh plan: the cold start (`cold-start`), "Start a new plan" (`new-plan`, the names dialog),
 *    then each of the first-run stepper's six steps, empty (`setup-<step>`).
 *  - `intake:working` — a fresh plan whose first person still works (the yearly yield build's U6): the Income step
 *    (`setup-income-working`), where the stepper asks the working-year investment question BEFORE Savings and Net Worth,
 *    and that card's drawer (`setup-drawer-work-invest`).
 *  - `calibration:<key>` — Tax → Tax Strategies → Calibration (the fill-to-a-line plan's U8, walked by its U9): the chart
 *    it opens on and each other chart its switcher offers (`calibration-<chart>`), then the Medicare chart three years on
 *    (`calibration-medicare-later`); `charts.json` lists what was offered.
 */

interface Target {
  readonly kind: 'seed' | 'vault' | 'intake' | 'solve' | 'calibration'
  readonly key: string
}

/** The old walks RC21 retired, each with where its law lives now (a stale target fails loud, never silently). */
const RETIRED_INTAKE: Readonly<Record<string, string>> = {
  fork: 'the old walk is gone (RC14); the stepper is `intake:new`',
  paycheck: 'the W step and money picture live in the Pre-retirement living expenses drawer (`seed:datecoststale` opens it)',
  leftover: 'the left-over question lives in the W drawer (`seed:datesavedmoved` opens it)',
  kept: 'the kept figure lives in the W drawer (`seed:datecoststale` opens it)',
  typedbelow: 'the typed-below line rides the StaleBanner (`seed:datesavedtypedpension`)',
  typedmoved: 'the moved line rides the StaleBanner (`seed:datesavedtypedmoved`)',
}

function parseTargets(): Target[] {
  const raw = process.env.CADDIE_TARGETS ?? (process.env.CADDIE_SEED !== undefined ? `seed:${process.env.CADDIE_SEED}` : 'seed:retired')
  return raw.split(',').map((entry) => {
    const [kind, key] = entry.trim().split(':')
    if ((kind !== 'seed' && kind !== 'vault' && kind !== 'intake' && kind !== 'solve' && kind !== 'calibration') || key === undefined || key === '') {
      throw new Error(`bad CADDIE_TARGETS entry "${entry}" — expected seed:<key>, vault:<key>, intake:new, solve:<key> or calibration:<key>`)
    }
    if (kind === 'intake' && key !== 'new' && key !== 'working') {
      const why = RETIRED_INTAKE[key]
      throw new Error(why !== undefined ? `intake:${key} retired at Act 6 · RC21: ${why}` : `unknown intake walk "${key}" — intake:new and intake:working are the intake walks`)
    }
    return { kind, key }
  })
}

const TARGETS = parseTargets()
// The run stamp is minted once in playwright.caddie.config.ts (the runner process; workers inherit it) — 'adhoc' only
// if the spec somehow runs outside its own harness.
const OUT_ROOT = process.env.CADDIE_OUT ?? path.join('temp', 'caddie', process.env.CADDIE_RUN ?? 'adhoc')

/** Text-critical / meaning-critical regions cropped at device scale when present (`cvd`: also under every CVD arm). */
const CROP_TARGETS = [
  // The page's heading and the ring card's reading (Snapshot), Probability's rings, the Winner card (Tax Strategies).
  { name: 'heading', selector: 'main.result h1' },
  { name: 'ring', selector: '[data-ring-half="compared"]', cvd: true },
  { name: 'winner', selector: '[data-winner]' },
  // The StaleBanner (every "this answer may be out of date" line) and the pay check's standing line inside it.
  { name: 'stale-banner', selector: '[data-stale-banner]' },
  { name: 'paycheck-note', selector: '[data-stale-banner] .cs-paycheck-note' },
  // The re-entry gate's notes and its door under the buttons (W stale: heading, scope, route).
  { name: 'reentry-notes', selector: '.reentry-notes' },
  { name: 'reentry-door', selector: '.reentry-door' },
  // An open drawer (the kit's dialog) and the W drawer's left-over seat (its radios are a read the colour lane owes).
  { name: 'drawer', selector: '[role="dialog"]' },
  { name: 'left-over-seat', selector: '[role="dialog"] [data-left-over-seat]', cvd: true },
  // R13's caveat: the page's own in its frame, else App's trailing mount (exactly one is visible).
  { name: 'caveat', selector: '[data-caveat]:visible' },
  // The Action Items tray while open: at his window it opens below Probability's card, under the pinned above-fold frame.
  { name: 'tray', selector: '#b9-action-items' },
  // Gap 6's Calibration (U8): its readout beside the chart; the tray's line picker while open (a portaled listbox).
  { name: 'calibration-readout', selector: '[data-calibration-readout]' },
  { name: 'listbox', selector: '[role="listbox"]' },
  // The yearly yield build (U6): a readout's estimate line with its "Add them", and a brokerage drawer's 1099 section.
  { name: 'yield-estimate', selector: 'main.result [data-yield-estimate]' },
  // The U6 fix round (M10): a typed account's source line in the estimate line's place, with its "Change them".
  { name: 'yield-typed', selector: 'main.result [data-yield-typed]' },
  { name: 'yield-form', selector: '[role="dialog"] [data-profile-section="yield-form"]' },
  // Health Care's Medicare step card (council wf_5bb94d33-81d's Caddie gate), alone and in its note group (the premium
  // card above it sets the frame its years are read in).
  { name: 'step-card', selector: 'main.result [data-health-fact-card="step"]' },
  { name: 'step-group', selector: 'main.result [data-health-note-group]:has([data-health-fact-card="step"])' },
  // Gap 9's U7: the spending rule on Probability (the key-metric column with the rule's date block and the caveat, the
  // what-if's half with its rule row, the shared notes, the difference cell, the facts) and the comparing tabs' metric.
  { name: 'metrics', selector: 'main.result [data-metrics]' },
  { name: 'rule-date', selector: 'main.result [data-rule-date]' },
  { name: 'half-alternative', selector: 'main.result [data-half="alternative"]' },
  { name: 'half-compared', selector: 'main.result [data-half="compared"]' },
  { name: 'shared-notes', selector: 'main.result [data-shared-notes]' },
  { name: 'difference', selector: 'main.result [data-difference]' },
  { name: 'rule-facts', selector: 'main.result [data-rule-facts]' },
  { name: 'analysis-metric', selector: 'main.result [data-analysis-metric]' },
] as const

/** The Chrome-native colour-vision arms (CDP emulation — the same transform DevTools applies). */
const CVD_ARMS = [
  ['deuteranopia', 'deuteranopia'],
  ['protanopia', 'protanopia'],
  ['grayscale', 'achromatopsia'],
] as const

/** Every chart on a state (each kit chart carries `data-chart="<id>"`), cropped under each CVD arm. */
const CHART_SELECTOR = '[data-chart]'

/** Regions whose boxes land in fold.json so readers know what sits above/below the fold. */
const FOLD_TARGETS = [
  'header.rc-root',
  'main.result',
  'main.result h1',
  '[data-stale-banner]',
  '[data-ring-half="compared"]',
  '[data-calculating]',
  '[data-winner]',
  '[data-caveat]',
  '[role="dialog"]',
  '.reentry-notes',
  '.reentry-actions',
  '.reentry-door',
  '[data-setup-nav]',
  '[data-calibration-seat]',
  '[data-calibration-readout]',
] as const

/**
 * One state's bundle, re-captured whole ONCE when a late re-run replaces a captured element mid-capture (walk 8, b9-1,
 * 2026-11-16: a commit landed after the settled frame and re-mounted a chart). Retrying only the failed crop would mix
 * two frames in one bundle, so the files this call wrote are removed, the page is waited back to its settled final
 * frame, and the whole state is captured again; `recaptured.txt` and a console line say it happened, and a second
 * detach fails the walk (the config's retries-0 law: a flaky capture is seen, never retried into a different frame).
 */
async function captureState(page: Page, dir: string): Promise<void> {
  const before = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  // ONE colour-vision session for the whole state, owned here, so a throw mid-arm never leaves the page under an arm.
  const cdp = await page.context().newCDPSession(page)
  try {
    await captureStateOnce(page, dir, cdp)
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    if (!/not attached to the DOM|detached from the DOM/i.test(message)) throw e
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
    for (const f of fs.readdirSync(dir)) if (!before.has(f)) fs.rmSync(path.join(dir, f), { recursive: true, force: true })
    if ((await page.locator('main.result').count()) > 0) {
      await expect(page.locator(SETTLED_RESULT), 'after a late re-run, the page never settled again').toBeAttached({ timeout: FINAL_TIER_MS })
    }
    console.log(`[caddie] re-captured ${dir} whole: a late re-run replaced an element mid-capture (${message.split('\n')[0]})`)
    await captureStateOnce(page, dir, cdp)
    fs.writeFileSync(
      path.join(dir, 'recaptured.txt'),
      [
        'This state was captured twice. The first capture failed because an element was replaced mid-capture (a late',
        're-run after the settled frame), so its files were removed and every file here is from the second capture.',
        '',
        `First failure: ${message.split('\n')[0]}`,
      ].join('\n'),
    )
  } finally {
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' }).catch(() => {})
    await cdp.detach().catch(() => {})
  }
}

/** A door's landing as the reader sees it: the window where the press left it, shot BEFORE `captureState`, whose settle
 *  pins the scroll at the top (a door that lands by focus and scroll is hidden by that pin; `docs/landmines.md`, the rules
 *  line's door). `landed.png` beside the state's own frames. */
async function captureLanded(page: Page, dir: string): Promise<void> {
  fs.mkdirSync(dir, { recursive: true })
  await page.screenshot({ path: path.join(dir, 'landed.png'), scale: 'css' })
}

async function captureStateOnce(page: Page, dir: string, cdp: CDPSession): Promise<void> {
  fs.mkdirSync(dir, { recursive: true })
  await settleLayout(page)

  // 1) The non-visual channels first (no scroll side effects).
  const fold = await page.evaluate((targets) => {
    const region = (sel: string) => {
      const el = document.querySelector(sel)
      if (el === null) return null
      const b = el.getBoundingClientRect()
      if (b.width === 0 && b.height === 0) return null
      return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }
    }
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio },
      scrollHeight: document.documentElement.scrollHeight,
      regions: Object.fromEntries(targets.map((t) => [t, region(t)])),
    }
  }, FOLD_TARGETS as unknown as string[])
  fs.writeFileSync(path.join(dir, 'fold.json'), JSON.stringify(fold, null, 2))

  fs.writeFileSync(path.join(dir, 'aria.yaml'), await page.locator('body').ariaSnapshot())
  fs.writeFileSync(path.join(dir, 'copy.txt'), await page.evaluate(() => document.body.innerText))
  // The SR-ONLY channel annotation: innerText does NOT exclude clipped nodes, so copy.txt contains every .sr-only string
  // mixed into the visible flow (the "doubled wordmark" false-flag was exactly this). Readers diff an apparent
  // duplication against this list before flagging it as rendered.
  const srOnly = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.sr-only'))
      .map((el) => (el as HTMLElement).innerText.trim())
      .filter((t) => t.length > 0),
  )
  fs.writeFileSync(
    path.join(dir, 'sr-only.txt'),
    [
      '# Screen-reader-only text on this state (these strings ALSO appear inside copy.txt —',
      '# innerText includes clipped .sr-only nodes). Text that looks doubled in copy.txt but',
      '# appears here is a CHANNEL artifact, not a rendered duplication.',
      '',
      ...srOnly,
    ].join('\n'),
  )
  const dialog = page.locator('[role="dialog"]')
  if (await dialog.count()) fs.writeFileSync(path.join(dir, 'dialog.txt'), await dialog.first().innerText())

  // 2) The above-fold frame + its colour-vision arms, all at the SAME pinned scroll origin.
  await page.screenshot({ path: path.join(dir, 'viewport.png'), scale: 'css' })
  for (const [name, type] of CVD_ARMS) {
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
    await page.screenshot({ path: path.join(dir, `cvd-${name}.png`), scale: 'css' })
  }
  await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })

  // 3) Full page (and the full scroll under each arm, a page only: on a drawer state the full scroll is the page behind
  //    the fixed drawer), then element crops LAST — locator screenshots may scroll to their target.
  await page.screenshot({ path: path.join(dir, 'fullpage.png'), fullPage: true, scale: 'css' })
  if ((await dialog.count()) === 0) {
    for (const [name, type] of CVD_ARMS) {
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
      await page.screenshot({ path: path.join(dir, `cvd-${name}-fullpage.png`), fullPage: true, scale: 'css' })
    }
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
  }
  for (const crop of CROP_TARGETS) {
    const target = page.locator(crop.selector).first()
    // A crop needs a real BOX, not just presence (a display:contents group passes isVisible but cannot be shot).
    if ((await target.count()) === 0 || !(await target.isVisible()) || (await target.boundingBox()) === null) continue
    await target.screenshot({ path: path.join(dir, `crop-${crop.name}.png`), scale: 'device' })
    if ('cvd' in crop && crop.cvd) {
      for (const [armName, type] of CVD_ARMS) {
        await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
        await target.screenshot({ path: path.join(dir, `cvd-${armName}-${crop.name}.png`), scale: 'device' })
      }
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
    }
  }

  // 4) Every visible chart on the state under each arm, at device scale, named by its `data-chart` id.
  const charts = page.locator(CHART_SELECTOR)
  const ids: string[] = []
  for (let i = 0; i < (await charts.count()); i++) ids.push((await charts.nth(i).getAttribute('data-chart')) ?? `chart-${i + 1}`)
  for (const [armName, type] of CVD_ARMS) {
    let emulating = false
    for (let i = 0; i < ids.length; i++) {
      const chart = charts.nth(i)
      if (!(await chart.isVisible()) || (await chart.boundingBox()) === null) continue
      if (!emulating) {
        await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
        emulating = true
      }
      const twin = ids.filter((id) => id === ids[i]).length > 1 ? `-${i + 1}` : ''
      await chart.screenshot({ path: path.join(dir, `cvd-${armName}-${slugify(ids[i]!)}${twin}.png`), scale: 'device' })
    }
    if (emulating) await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
  }
  await page.evaluate(() => window.scrollTo(0, 0))
}

const slugify = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)

/** How long a page's own runs may take to land after its address is set (a working plan's Stress Test and Social
 *  Security runs are the slowest, measured by the look instrument's waits). */
const PAGE_RUNS_MS = 240_000

/**
 * Show a shell page by its address and wait it out: the page's `main.result`, the settled answer, no part of the page
 * still busy (`aria-busy`), and every chart's series drawn. A page that never settles fails the walk red.
 */
async function showPage(page: Page, hash: string, screen: string): Promise<void> {
  await page.evaluate((h) => {
    window.location.hash = h
  }, hash)
  await expect(page.locator(`main.result[data-shell-screen="${screen}"]`), `${screen}: the page never drew`).toBeAttached({ timeout: 30_000 })
  await expect(page.locator(SETTLED_RESULT), `${screen}: the answer never settled`).toBeAttached({ timeout: FINAL_TIER_MS })
  await expect(page.locator('main.result [aria-busy="true"]'), `${screen}: a part of the page stayed busy`).toHaveCount(0, { timeout: PAGE_RUNS_MS })
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          [...document.querySelectorAll('main.result [data-chart]')]
            .filter((c) => c.getClientRects().length > 0)
            .every((c) => c.querySelector('.highcharts-series-group') !== null),
        ),
      { message: `${screen}: a chart never drew its series`, timeout: PAGE_RUNS_MS },
    )
    .toBe(true)
  await page.waitForTimeout(600) // the charts' ~250 ms morph and the drawers' settle
}

/** The standing line's door, where the home's StaleBanner carries one: opens its drawer, captures it, closes it. */
async function walkStandingDoor(page: Page, outDir: string): Promise<void> {
  const door = page.locator('[data-stale-banner] .cs-paycheck-note button').first()
  if ((await door.count()) === 0 || !(await door.isVisible())) return
  const label = (await door.innerText()).trim()
  await door.click()
  const drawer = page.getByRole('dialog')
  await expect(drawer, `the standing line's door ("${label}") opened no drawer`).toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, `door-${slugify(label)}`))
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })
}

/** A shell page's address by its screen, from the route table (never a typed hash). */
function hashOf(screen: string): string {
  const row = ROUTE_ROWS.find((r) => r.screen === screen)
  if (row === undefined) throw new Error(`no route row draws the screen "${screen}"`)
  return routeHash(routeOf(row))
}

/** Picks a page's folder tab by its words, where it is not already the one shown, and lets the page settle. */
async function pickTab(page: Page, name: string): Promise<boolean> {
  const tab = page.locator('main.result').getByRole('tab', { name, exact: true })
  await expect(tab, `no "${name}" tab on the page`).toBeVisible({ timeout: 30_000 })
  if ((await tab.getAttribute('aria-selected')) === 'true') return false
  await tab.click()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  await page.waitForTimeout(600)
  return true
}

/**
 * `?seed=homesale` (gap 5's U11): the states a page walk never opens. The sale's own drawer from its Income card, at
 * open, scrolled to its read-back, and moved to the plan's first year and answered closed; Add income → Home sale, empty;
 * Blueprint's Goals tab; Cash Flows' Income drill (the sale's taxed gain); Maps on the sale's year (four years in);
 * Settings' Methodology tab where it is not the one the page opens on.
 */
async function walkHomeSale(page: Page, outDir: string): Promise<void> {
  await showPage(page, hashOf('profile-income'), 'profile-income')
  await page.locator('main.result [data-profile-card="one-time-0"]').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('textbox', { name: copy.homeSaleSoldForLabel }), 'the sale card opened no sale drawer').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'drawer-home-sale'))
  await dialog.locator('[data-one-time-estimate]').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'drawer-home-sale-readback'))
  const year = dialog.getByRole('textbox', { name: copy.homeSaleYearFieldLabel })
  await year.fill(String(SEED_BUILD_YEAR))
  await year.press('Tab')
  const closed = dialog.getByRole('group', { name: copy.homeSaleClosedLegendNow })
  await expect(closed, 'moved to the first year, the drawer never asked whether the sale has closed').toBeVisible()
  await closed.getByText(copy.homeSaleClosedYesNow, { exact: true }).click()
  await expect(dialog.getByRole('textbox', { name: copy.homeSaleKeptLabel })).toHaveCount(0)
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'drawer-home-sale-closed'))
  await dialog.getByRole('button', { name: copy.profileDrawerCancel }).click()
  await dialog.getByRole('button', { name: copy.profileUnsavedDrop }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })

  await page.locator('main.result').getByRole('button', { name: copy.profileAddIncome, exact: true }).click()
  await page.getByRole('menuitem', { name: copy.homeSaleKind, exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('textbox', { name: copy.homeSaleSoldForLabel }), 'Add income → Home sale opened no sale drawer').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'drawer-home-sale-new'))
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })

  await showPage(page, hashOf('profile-blueprint'), 'profile-blueprint')
  await pickTab(page, copy.shellPageGoals)
  await captureState(page, path.join(outDir, 'blueprint-goals'))

  await showPage(page, hashOf('cash-flows'), 'cash-flows')
  const frame = page.locator('[data-table-frame]')
  await expect(frame, 'Cash Flows: the table never landed').toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame][data-busy]')).toHaveCount(0, { timeout: FINAL_TIER_MS })
  await frame.locator('th[data-group="income"]').getByRole('button', { name: copy.cashFlowsGroupIncome, exact: true }).click()
  await expect(frame.locator('thead th[data-col="home-sale-taxed"]'), 'the Income drill names no taxed gain').toHaveText(copy.cashFlowsHomeSaleTaxed)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'cash-flows-income-drill'))
  await page.locator('[data-cash-flows-title]').getByRole('button', { name: copy.cashFlowsTabSummary }).click()
  await expect(page.locator('[data-cash-flows-title]')).toHaveText(copy.cashFlowsTabSummary)

  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('tab', { name: copy.cashFlowsTabMaps }).click()
  await expect(page.locator('[data-maps]')).toBeAttached({ timeout: FINAL_TIER_MS })
  const thumb = page.locator('[data-maps-thumb] input')
  await thumb.focus()
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight')
  await expect(thumb, 'Maps: the scrubber never reached the sale year').toHaveAttribute('aria-valuetext', new RegExp(`^${SEED_BUILD_YEAR + 4}: `))
  await thumb.blur()
  await page.waitForTimeout(900) // the map's morph to the new year
  await page.evaluate(() => window.scrollTo(0, 0))
  await captureState(page, path.join(outDir, 'maps-sale-year'))

  await showPage(page, hashOf('settings'), 'settings')
  if (await pickTab(page, copy.settingsTabMethodology)) await captureState(page, path.join(outDir, 'settings-methodology'))
  // The surtax build's U6: Tax Assumptions, where the surtax row and the trimmed working-year row live.
  if (await pickTab(page, copy.settingsTabTax)) await captureState(page, path.join(outDir, 'settings-tax'))
}

/**
 * The Action Items tray's Roth row holding "A set amount each year" (the surtax build's U6): its funding and omissions
 * notes render only while the row holds a plan (`ActionItemsTray.test.tsx`'s port arm), so no page walk reaches them.
 * Probability's tray handle, the Roth row's picker, $20,000 typed whole, the row captured with its notes.
 */
async function walkRothNote(page: Page, outDir: string, settledWords?: string | readonly string[]): Promise<void> {
  await showPage(page, hashOf('probability'), 'probability')
  await page.getByRole('button', { name: copy.trayHandle, exact: true }).click()
  const tray = page.locator('#b9-action-items')
  await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
  const row = tray.locator('[data-tray-row="roth"]')
  await expect(row, 'the tray draws no Roth row').toBeVisible({ timeout: 30_000 })
  await row.getByRole('combobox').click()
  await page.getByRole('option', { name: copy.workbenchRailRothAmount, exact: true }).click()
  const amount = tray.getByLabel(copy.leverRothAmountLabel)
  await amount.fill('20,000')
  await amount.press('Tab')
  await expect(row.getByText(copy.rothFundingNote), 'the set amount drew no Roth notes').toBeVisible({ timeout: 30_000 })
  // The copay clause's gate reads runs without the conversion that land after the row draws, with no busy flag (0.4–1 s
  // behind Probability's own work, b9-36), so a seed whose notes gain the gate's sentence waits on it; the discount line
  // (b9-38) reads the same runs.
  for (const words of settledWords === undefined ? [] : typeof settledWords === 'string' ? [settledWords] : settledWords) {
    await expect(row.getByText(words, { exact: false }), 'the Roth notes never reached their settled words').toBeVisible({ timeout: 60_000 })
  }
  await row.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureState(page, path.join(outDir, 'tray-roth-amount'))
}

/** The one-time item a seed's tray walk changes: its id (the row's `data-tray-row` key), its name as the seed stores it,
 *  and the move year its rules refuse (the one-time what-if plan's U1 "As measured": on `homesale` a year before the sale's
 *  own, the sale's words; on `dateinherit` the balances' own year, the counts-twice words). */
interface OneTimeWalk {
  readonly id: string
  readonly name: string
  readonly refusedYear: number
}

/**
 * The Action Items tray's "One-time money" row (the one-time what-if plan's U5): Probability's tray, "Leave it out"
 * refreshed (`tray-left-out`) and the page's two halves with the tray shut (`reading-left-out`); "A different year" with a
 * refused year typed (`tray-refused-year`); the move year typed and refreshed (`tray-moved`, `reading-moved`); then
 * Cash Flows' "Your plan beside the what-if" on that move (`cash-flows-paired`). A refresh has landed when the footer no
 * longer says the edits wait for Refresh, no part of the what-if's half is busy, and Apply is open (a landed reading).
 */
async function walkOneTimeTray(page: Page, outDir: string, item: OneTimeWalk): Promise<void> {
  const phone = (page.viewportSize()?.width ?? 0) < 768
  const handle = page.getByRole('button', { name: copy.trayHandle, exact: true })
  const tray = page.locator('#b9-action-items')
  const row = tray.locator(`[data-tray-row="one-time-inflow:${item.id}"]`)
  const yearRow = tray.locator(`[data-tray-row="one-time-inflow:${item.id}:year"]`)
  const open = async () => {
    await handle.click()
    await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
    await expect(row, `the tray draws no one-time row for "${item.name}"`).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(400)
  }
  const shut = async () => {
    if (phone) await page.keyboard.press('Escape')
    else await handle.click()
    await expect(tray).toHaveCount(0, { timeout: 10_000 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(600)
  }
  const choose = async (name: string) => {
    await row.getByRole('combobox').click()
    await page.getByRole('option', { name, exact: true }).click()
    await expect(page.getByRole('listbox')).toHaveCount(0)
  }
  const refresh = async (what: string) => {
    await tray.locator('[data-tray-refresh]').click()
    // On the phone a Refresh that ran shuts the sheet onto the page (the kit's `TrayRefresh`): the tray's own state after
    // it is read with the sheet opened again.
    if (phone) {
      await expect(tray, `${what}: Refresh never shut the sheet`).toHaveCount(0, { timeout: 10_000 })
      await handle.click()
      await expect(tray, `${what}: the tray never reopened`).toBeVisible({ timeout: 30_000 })
    }
    await expect(tray.locator('[data-tray-words]'), `${what}: the edit still waits for Refresh`).not.toHaveText(copy.trayPending, { timeout: 10_000 })
    await expect(page.locator('[data-half="alternative"] [aria-busy="true"]'), `${what}: the reading never landed`).toHaveCount(0, { timeout: 180_000 })
    await expect(tray.getByRole('button', { name: copy.workbenchRailApply, exact: true }), `${what}: Apply never opened on a landed reading`).toHaveAttribute('aria-disabled', 'false', { timeout: 180_000 })
    await row.scrollIntoViewIfNeeded()
    await page.waitForTimeout(600)
  }

  await showPage(page, hashOf('probability'), 'probability')
  await open()
  await choose(copy.trayOneTimeOut)
  await refresh('left out')
  await captureState(page, path.join(outDir, 'tray-left-out'))
  await shut()
  await captureState(page, path.join(outDir, 'reading-left-out'))

  await open()
  await choose(copy.trayOneTimeOther)
  const box = tray.getByLabel(slots.trayOneTimeYearOf(item.name), { exact: true })
  await expect(box, 'the year row never opened').toBeVisible()
  await box.fill(String(item.refusedYear))
  await box.press('Enter')
  await expect(yearRow.getByRole('alert'), `${item.refusedYear}: the refused year drew no words`).toBeVisible()
  await yearRow.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureState(page, path.join(outDir, 'tray-refused-year'))
  await box.fill(String(SEED_BUILD_YEAR + 8))
  await box.press('Enter')
  await expect(yearRow.getByRole('alert'), `${SEED_BUILD_YEAR + 8}: the move year was refused`).toHaveCount(0)
  await refresh('moved')
  await yearRow.scrollIntoViewIfNeeded()
  await captureState(page, path.join(outDir, 'tray-moved'))
  await shut()
  await captureState(page, path.join(outDir, 'reading-moved'))

  await showPage(page, hashOf('cash-flows'), 'cash-flows')
  // The page keeps its last tab, and Maps draws one run, so it offers no paired view (`homesale`'s extras leave it there).
  await pickTab(page, copy.cashFlowsTabSummary)
  await page.locator('[data-cash-flows-controls]').getByRole('combobox', { name: copy.cashFlowsPlanLabel }).click()
  await page.getByRole('option', { name: copy.cashFlowsPickPaired, exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(page.locator('[data-table-frame]'), 'Cash Flows: the paired table never landed').toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame][data-busy]')).toHaveCount(0, { timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame] thead th[data-col="other-inflows"]'), 'the paired view has no Other inflows column').toBeAttached()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'cash-flows-paired'))
}

/** A choice in a page's select (the kit's Base UI select: a combobox and a portaled listbox), by the catalog's words. */
async function chooseIn(page: Page, scope: ReturnType<Page['locator']>, label: string, option: string): Promise<void> {
  await scope.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
}

/**
 * Tax → Tax Strategies → Details on its Medicare table for the plan today (the table the estimate line sits under).
 * Details fills in only once the Strategies tab has found a strategy, so where no Winner card stands (none yet, or the
 * plan changed since), the seed's goal is picked and Find pressed first, as `walkSolve` does, at full worker precision.
 */
async function showDetailsMedicare(page: Page, key: string): Promise<void> {
  await showPage(page, hashOf('tax-strategies'), 'tax-strategies')
  await pickTab(page, copy.taxStratTabStrategies)
  const winner = page.locator('[data-winner]')
  if (!(await winner.isVisible())) {
    await page.getByRole('radio', { name: new RegExp(SOLVE_GOAL[key] ?? copy.goalPayLessTaxLabel) }).check()
    await page.getByRole('button', { name: copy.taxStratFind, exact: true }).click()
    await expect(winner, `${key}: the Winner card never committed, so Details has nothing to show`).toBeVisible({ timeout: SOLVE_LOCKUP_MS })
  }
  await pickTab(page, copy.taxStratTabDetails)
  const panel = page.locator('main.result')
  await chooseIn(page, panel, copy.taxStratTableLabel, copy.taxStratTableMedicare)
  await chooseIn(page, panel, copy.taxStratPlanLabel, copy.recVizWithoutLabel)
  await expect(page.locator('[data-details-group]'), 'Details: the Medicare table never drew').toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('main.result [aria-busy="true"]')).toHaveCount(0, { timeout: PAGE_RUNS_MS })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/** One 1099 box, typed as a person types it (focus, the figure, then Tab commits it), by its label. */
async function typeBox(page: Page, label: string, text: string): Promise<void> {
  // A no-break space in a label ("box 1a") reads as a space in the accessible name.
  const box = page.getByRole('dialog').getByRole('textbox', { name: label.replace(/\u00a0/g, ' '), exact: true })
  await box.click()
  await box.fill(text)
  await box.press('Tab')
}

/**
 * The yearly yield build's U6 on `?seed=health` (R14, R15, R17; KTD11): the states the yield put behind a click, in the
 * order a household meets them. Health Care with the estimate line under its marketplace fact; Tax → Details' Medicare
 * table with the line; Net Worth's brokerage drawer at open and at its 1099 section (the estimate's dollar sentence);
 * "Add them" from Health Care (the drawer opened at the form); the form typed with box 3 left blank and boxes 1a and 1b
 * swapped, then Save (both refusals at once since the U6 fix round, M41, the estimate's figure kept on screen, M12), box 3
 * filled and Save again (the swap's alone); the form fixed and saved; the drawer reopened at the form (the typed dollar
 * sentence); then Health Care and Details again, the forms' source line in the estimate line's place (M10); Settings'
 * Tax Assumptions (the new row). The figures typed
 * are a 1099 a $900,000 60/35/5 brokerage account could carry (bond and money-market funds pay ordinary dividends).
 */
/** Health Care's conversion card past the line waits on a second run (the Tier 0 26¢ entry's 2026-12-03 bullet): capture it
 *  once the block, or the tax-alone reading, has landed, never its working line. A household under the line has no such
 *  wait (its card never shows the working line). */
async function conversionSettled(page: Page): Promise<void> {
  await expect(page.locator('main.result [data-health-fact-card="conversion"]'), 'Health Care: the conversion card never settled').not.toContainText('Working out what your plan', { timeout: 60_000 })
}

async function walkYieldHealth(page: Page, outDir: string): Promise<void> {
  const dialog = page.getByRole('dialog')
  const line = page.locator('main.result [data-yield-estimate]')

  await showPage(page, hashOf('health-care'), 'health-care')
  await expect(line.first(), 'Health Care: no estimate line on an untyped brokerage account').toBeVisible()
  await conversionSettled(page)
  await captureState(page, path.join(outDir, 'health-care-estimate'))

  await showDetailsMedicare(page, 'health')
  await expect(line.first(), 'Details: no estimate line under the Medicare table').toBeVisible()
  await captureState(page, path.join(outDir, 'details-medicare-estimate'))

  await showPage(page, hashOf('profile-net-worth'), 'profile-net-worth')
  await page.locator('main.result [data-profile-card="account-0"]').click()
  const form = dialog.locator('[data-profile-section="yield-form"]')
  await expect(form, 'the brokerage drawer has no 1099 section').toBeAttached({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'drawer-brokerage'))
  await form.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'drawer-brokerage-form'))
  await dialog.getByRole('button', { name: copy.profileDrawerCancel, exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })

  await showPage(page, hashOf('health-care'), 'health-care')
  await page.locator('main.result [data-yield-estimate-add]').first().click()
  await expect(dialog.locator('[data-yield-form-heading]'), '"Add them" never put focus on the form').toBeFocused({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'drawer-add-them'))

  // The form as a hurried household types it: 1a and 1b swapped, box 3 left blank, then Save.
  await typeBox(page, copy.yieldFormOrdinaryLabel, '6,500')
  await typeBox(page, copy.yieldFormQualifiedLabel, '22,000')
  await typeBox(page, copy.yieldFormCapitalGainsLabel, '1,500')
  await typeBox(page, copy.yieldFormInterestLabel, '500')
  await typeBox(page, copy.yieldFormTaxFreeLabel, '0')
  const balance = dialog.getByRole('textbox', { name: /^This account’s balance on December 31, \d{4}$/ })
  await balance.click()
  await balance.fill('860,000')
  await balance.press('Tab')
  // One Save reports every refusal at once (the U6 fix round, M41): the blank box 3 and the swap, each under its box.
  const save = dialog.getByRole('button', { name: copy.profileDrawerSave, exact: true })
  await save.click()
  const blank = dialog.getByText(copy.errYieldFormBoxBlank, { exact: true }).first()
  await expect(blank, 'box 3 left blank drew no refusal').toBeVisible({ timeout: 10_000 })
  await expect(dialog.getByText(copy.errYieldFormQualifiedOverTotal, { exact: true }).first(), 'the swap drew no refusal on the same Save').toBeVisible()
  await blank.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'drawer-form-refused-blank'))
  await typeBox(page, copy.yieldFormTreasuryLabel, '0')
  await save.click()
  const swapped = dialog.getByText(copy.errYieldFormQualifiedOverTotal, { exact: true }).first()
  await expect(swapped, 'box 1b above 1a drew no refusal').toBeVisible({ timeout: 10_000 })
  await swapped.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'drawer-form-refused-swap'))

  await typeBox(page, copy.yieldFormOrdinaryLabel, '22,000')
  await typeBox(page, copy.yieldFormQualifiedLabel, '6,500')
  await save.click()
  await expect(page.getByRole('dialog'), 'the fixed form never saved').toHaveCount(0, { timeout: 10_000 })

  await showPage(page, hashOf('profile-net-worth'), 'profile-net-worth')
  await page.locator('main.result [data-profile-card="account-0"]').click()
  await expect(form).toBeAttached({ timeout: 30_000 })
  await form.scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'drawer-form-saved'))
  await dialog.getByRole('button', { name: copy.profileDrawerCancel, exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })

  // After the save the estimate line gives its place to the forms' source line (M10), on both pages.
  const typedLine = page.locator('main.result [data-yield-typed]')
  await showPage(page, hashOf('health-care'), 'health-care')
  await expect(line, 'Health Care: the estimate line stayed after the form was saved').toHaveCount(0)
  await expect(typedLine.first(), 'Health Care: no source line for the saved forms').toBeVisible()
  await conversionSettled(page)
  await captureState(page, path.join(outDir, 'health-care-typed'))
  await showDetailsMedicare(page, 'health')
  await expect(line, 'Details: the estimate line stayed after the form was saved').toHaveCount(0)
  await expect(typedLine.first(), 'Details: no source line for the saved forms').toBeVisible()
  await captureState(page, path.join(outDir, 'details-medicare-typed'))

  await showPage(page, hashOf('settings'), 'settings')
  await pickTab(page, copy.settingsTabTax)
  await captureState(page, path.join(outDir, 'settings-tax'))
}

/** The yearly yield build's U6 on `?seed=date` (R16): the narrowed working-year question, its Income card and drawer. */
async function walkWorkInvest(page: Page, outDir: string): Promise<void> {
  await showPage(page, hashOf('profile-income'), 'profile-income')
  await captureState(page, path.join(outDir, 'income-page'))
  await page.locator('main.result [data-profile-card="invest-0"]').click()
  await expect(page.getByRole('dialog').getByRole('textbox', { name: copy.workInvestmentLabel }), 'the investment card opened no drawer').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'drawer-work-invest'))
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })
}

/** The yearly yield build's U6 on `?seed=surplus` (R23): Cash Flows' Summary (its Income tax column and notes) and the
 *  Income drill's "Interest and dividends counted for tax" with its note. */
async function walkYieldCashFlows(page: Page, outDir: string): Promise<void> {
  await showPage(page, hashOf('cash-flows'), 'cash-flows')
  await pickTab(page, copy.cashFlowsTabSummary)
  const frame = page.locator('[data-table-frame]')
  await expect(frame, 'Cash Flows: the table never landed').toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame][data-busy]')).toHaveCount(0, { timeout: FINAL_TIER_MS })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'cash-flows-summary'))
  await frame.locator('th[data-group="income"]').getByRole('button', { name: copy.cashFlowsGroupIncome, exact: true }).click()
  await expect(frame.locator('thead th[data-col="yield-taxed"]'), 'the Income drill names no yield').toHaveText(copy.cashFlowsYieldTaxed)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await captureState(page, path.join(outDir, 'cash-flows-income-drill'))
}

/** Tax → Tax Strategies → Calibration (gap 6's U8), its chart drawn and the page settled. */
async function showCalibration(page: Page): Promise<void> {
  await showPage(page, hashOf('tax-strategies'), 'tax-strategies')
  await pickTab(page, copy.taxStratTabCalibration)
  await calibrationSettled(page)
}

/** Calibration settled: past its "Working out your plan year by year…" words (no busy flag of its own), its veil down
 *  (the without-conversions run, `aria-busy`), and its chart's series drawn where it draws one. */
async function calibrationSettled(page: Page): Promise<void> {
  await expect(page.locator('[data-calibration]'), 'Calibration never drew').toBeAttached({ timeout: 60_000 })
  await expect(page.locator('[data-calibration-words]', { hasText: copy.calibrationWaiting }), 'Calibration never got past its waiting words').toHaveCount(0, { timeout: PAGE_RUNS_MS })
  await expect(page.locator('main.result [aria-busy="true"]'), 'Calibration stayed busy').toHaveCount(0, { timeout: PAGE_RUNS_MS })
  if ((await page.locator('[data-calibration="chart"]').count()) > 0) {
    await expect(page.locator('[data-calibration-seat] [data-chart] .highcharts-series-group'), 'Calibration’s chart never drew its series').toBeAttached({ timeout: 60_000 })
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/**
 * `calibration:<key>` (the fill-to-a-line plan's U9): Tax → Tax Strategies → Calibration, on either route (the working
 * route shows Strategies and Calibration). The chart it opens on, then each other chart its switcher offers, picked by its
 * words (`calibration-<chart>`); on the Medicare chart, three years on by the keyboard (`calibration-medicare-later`: the
 * readout names the bill a later year's income sets). A chart the run does not draw is absent from the switcher (KTD10),
 * so the states captured are the ones offered, listed in `charts.json`.
 */
async function walkCalibration(page: Page, key: string, outDir: string): Promise<void> {
  await gotoSeedFinal(page, key)
  await showCalibration(page)
  const panel = page.locator('[data-calibration]')
  const shownChart = async () => (await panel.getAttribute('data-calibration-chart')) ?? 'none'
  const first = await shownChart()
  await captureState(page, path.join(outDir, `calibration-${first}`))
  const trigger = page.locator('[data-calibration] h2').getByRole('button')
  const offered: string[] = []
  if ((await trigger.count()) > 0) {
    await trigger.click()
    await expect(page.getByRole('menuitemradio').first(), 'the chart switcher never opened').toBeVisible({ timeout: 10_000 })
    offered.push(...(await page.getByRole('menuitemradio').allInnerTexts()).map((t) => t.trim()))
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menuitemradio')).toHaveCount(0)
  }
  const captured = [first]
  for (const words of offered) {
    await trigger.click()
    await page.getByRole('menuitemradio', { name: words, exact: true }).click()
    await expect(page.getByRole('menuitemradio')).toHaveCount(0)
    await expect(trigger, `the switcher never showed "${words}"`).toContainText(words)
    const chart = await shownChart()
    if (captured.includes(chart)) continue
    await calibrationSettled(page)
    await captureState(page, path.join(outDir, `calibration-${chart}`))
    captured.push(chart)
  }
  if (captured.includes('medicare')) {
    if ((await shownChart()) !== 'medicare') {
      await trigger.click()
      await page.getByRole('menuitemradio', { name: copy.calibrationChartMedicare, exact: true }).click()
      await expect(page.getByRole('menuitemradio')).toHaveCount(0)
    }
    const thumb = page.locator('[data-maps-thumb] input')
    const before = await page.locator('[data-calibration-income]').textContent()
    await thumb.focus()
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    await thumb.blur()
    await expect(page.locator('[data-calibration-income]'), 'the readout never followed the scrubber').not.toHaveText(before ?? '')
    await page.waitForTimeout(600)
    await page.evaluate(() => window.scrollTo(0, 0))
    await captureState(page, path.join(outDir, 'calibration-medicare-later'))
  }
  fs.writeFileSync(path.join(outDir, 'charts.json'), JSON.stringify({ openedOn: first, offered, captured }, null, 2))
}

/**
 * `?seed=healthline` (the fill-to-a-line plan's U9; the seed is `health` filling to the marketplace limit): the line
 * plan's surfaces a page walk does not settle or open. Health Care with its conversion card settled (KTD13's
 * marketplace-line arm), Settings' Methodology (the Roth row's echo of the line and its years), then the Action Items
 * tray from Probability: the Roth row on the plan's line (`tray-roth-line`), its line picker open (`tray-roth-line-picker`),
 * the first Medicare line picked (`tray-roth-medicare-line`, the published-line note), Calibration while that change sits
 * unapplied (`calibration-tray-unapplied`), and back on the tray the plan's line with the bigger marketplace discount
 * turned on, which leaves the line no year (KTD12's refusal, `tray-roth-line-refused`).
 */
async function walkLinePlan(page: Page, outDir: string): Promise<void> {
  await showPage(page, hashOf('health-care'), 'health-care')
  await conversionSettled(page)
  // The card speaks its figure-free price until the plan's year-by-year rows land (no busy flag of its own): wait them out.
  await expect(page.locator('main.result [data-health-fact-card="conversion"]'), 'Health Care: the line plan’s card never priced its years').not.toContainText(copy.healthConversionLineDiscountAny, { timeout: PAGE_RUNS_MS })
  await captureState(page, path.join(outDir, 'health-care-line'))

  await showPage(page, hashOf('settings'), 'settings')
  await pickTab(page, copy.settingsTabMethodology)
  await expect(page.locator('main.result'), 'Settings: the Roth row never names the line').toContainText(copy.conversionLineMarketplaceLimit)
  await captureState(page, path.join(outDir, 'settings-methodology'))

  const phone = (page.viewportSize()?.width ?? 0) < 768
  const handle = page.getByRole('button', { name: copy.trayHandle, exact: true })
  const tray = page.locator('#b9-action-items')
  const row = tray.locator('[data-tray-row="roth"]')
  const picker = tray.locator('[data-tray-row="roth:line"]').getByRole('combobox')
  const open = async () => {
    await handle.click()
    await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
    await expect(row, 'the tray draws no Roth row').toBeVisible({ timeout: 30_000 })
    await row.scrollIntoViewIfNeeded()
    await page.waitForTimeout(400)
  }
  const shut = async () => {
    if (phone) await page.keyboard.press('Escape')
    else await handle.click()
    await expect(tray).toHaveCount(0, { timeout: 10_000 })
  }

  await showPage(page, hashOf('probability'), 'probability')
  await open()
  await expect(picker, 'the Roth row does not open on the plan’s line').toContainText(conversionLineChoice('marketplace-limit'))
  await captureState(page, path.join(outDir, 'tray-roth-line'))
  await picker.scrollIntoViewIfNeeded()
  await picker.click()
  await expect(page.getByRole('listbox'), 'the line picker never opened').toBeVisible()
  await page.waitForTimeout(400)
  await captureState(page, path.join(outDir, 'tray-roth-line-picker'))
  // The full-page shot can scroll the list shut at his window: open it again for the pick.
  if (!(await page.getByRole('listbox').isVisible())) await picker.click()
  await page.getByRole('option', { name: conversionLineChoice('medicare-1'), exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(row.getByText(copy.trayRothMedicareLineNote), 'the Medicare line drew no published-line note').toBeVisible({ timeout: 30_000 })
  await row.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureState(page, path.join(outDir, 'tray-roth-medicare-line'))
  await shut()

  await showCalibration(page)
  await expect(page.getByText(copy.calibrationTrayRoth), 'Calibration never said the tray holds a Roth change').toBeVisible()
  await captureState(page, path.join(outDir, 'calibration-tray-unapplied'))

  await showPage(page, hashOf('probability'), 'probability')
  await open()
  await picker.click()
  await page.getByRole('option', { name: conversionLineChoice('marketplace-limit'), exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  const aca = tray.locator('[data-tray-row="aca-subsidy"]')
  await aca.scrollIntoViewIfNeeded()
  await aca.getByRole('combobox').click()
  await page.getByRole('option', { name: copy.leverHealthRegimeEnhanced, exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  const refusal = row.locator('[data-tray-row-refusal]')
  await expect(refusal, 'the bigger discount beside the marketplace-limit line drew no refusal').toBeVisible({ timeout: 30_000 })
  await row.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureState(page, path.join(outDir, 'tray-roth-line-refused'))
}

/** Health Care with the Medicare step card settled: its own words past the figure-free face, then captured with its
 *  `step-card` and `step-group` crops. `billSentence`: the card must carry the bill's dated sentence (a pre-65 card), or
 *  must not (an all-65+ one), so the bundle is proved to hold the frame `6f20fda` changed (insight 196). */
async function captureStepCard(page: Page, outDir: string, state: string, billSentence: boolean, room?: boolean): Promise<void> {
  await showPage(page, hashOf('health-care'), 'health-care')
  // The conversion card beside it waits on a second run with no busy flag (b9-cloud-28's first walk shot `healthnc` while it
  // still said "Working out…"): wait it out wherever the page draws one.
  if ((await page.locator('main.result [data-health-fact-card="conversion"]').count()) > 0) await conversionSettled(page)
  const card = page.locator('main.result [data-health-fact-card="step"]')
  await expect(card, 'Health Care: no step card').toBeVisible({ timeout: PAGE_RUNS_MS })
  await expect(card, 'Health Care: the step card never named its line').toContainText('The next', { timeout: PAGE_RUNS_MS })
  if (billSentence) await expect(card, 'Health Care: a pre-65 step card without its bill sentence').toContainText('looks back to')
  else await expect(card, 'Health Care: an all-65+ step card grew a bill sentence').not.toContainText('looks back to')
  // `room`: whether the card prints the income-and-room clause (and its guard), or withholds it over a marketplace year.
  if (room === true) await expect(card, 'Health Care: the step card printed no room').toContainText(copy.calibrationGapGuard)
  if (room === false) await expect(card, 'Health Care: the step card printed a room over a marketplace year').not.toContainText('under it')
  await captureState(page, path.join(outDir, state))
}

/**
 * The Medicare step card's new frame (`6f20fda`, council wf_5bb94d33-81d's Caddie gate): Health Care's step card as the
 * seed has it; with `enhanced`, then the bigger marketplace discount tried and applied through Probability's Action
 * Items tray (the subsidy row's picker, Refresh, "Apply to my plan"), and Health Care again (`health-care-step-enhanced`):
 * under those rules 2028 is a marketplace year with no limit, where the card printed a room five of six seats took as room
 * to convert (the council's dissent's watched reading); since b9-cloud-28 it withholds the room and leads with the
 * shrinking discount.
 */
async function walkStepCard(page: Page, outDir: string, billSentence: boolean, enhanced: boolean): Promise<void> {
  await captureStepCard(page, outDir, 'health-care-step', billSentence)
  if (!enhanced) return

  const phone = (page.viewportSize()?.width ?? 0) < 768
  const handle = page.getByRole('button', { name: copy.trayHandle, exact: true })
  const tray = page.locator('#b9-action-items')
  const aca = tray.locator('[data-tray-row="aca-subsidy"]')
  await showPage(page, hashOf('probability'), 'probability')
  await handle.click()
  await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
  await expect(aca, 'the tray draws no subsidy row').toBeVisible({ timeout: 30_000 })
  await aca.scrollIntoViewIfNeeded()
  await aca.getByRole('combobox').click()
  await page.getByRole('option', { name: copy.leverHealthRegimeEnhanced, exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await tray.locator('[data-tray-refresh]').click()
  // On the phone the Refresh shuts the sheet itself (the kit's `TrayRefresh`), so its words are read on a wide window only.
  if (!phone) await expect(tray.locator('[data-tray-words]'), 'the subsidy rules still wait for Refresh').not.toHaveText(copy.trayPending, { timeout: 10_000 })
  await expect(page.locator('[data-half="alternative"] [aria-busy="true"]'), 'the what-if never landed').toHaveCount(0, { timeout: 180_000 })
  // The what-if landed beside the plan, the tray shut: Probability's two halves as the household first reads them (the two
  // bars' grain and the lifetime health premiums line in its what-if form, b9-33's (g) and (i)); then the tray again for Apply.
  if (!phone) await handle.click()
  await expect(tray).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator('main.result').getByText('if the bigger discount returns, versus', { exact: false }).filter({ hasNotText: '9,999,000' }), 'the what-if’s health line never landed').toBeVisible({ timeout: 180_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'whatif-landed'))
  await handle.click()
  await expect(tray, 'the tray never reopened').toBeVisible({ timeout: 30_000 })
  const apply = tray.getByRole('button', { name: copy.workbenchRailApply, exact: true })
  await expect(apply, 'Apply never opened on the landed what-if').toHaveAttribute('aria-disabled', 'false', { timeout: 180_000 })
  await apply.click()
  await expect(page.locator(SETTLED_RESULT), 'the applied rules never settled').toBeAttached({ timeout: FINAL_TIER_MS })
  if (await tray.isVisible()) {
    if (phone) await page.keyboard.press('Escape')
    else await handle.click()
    await expect(tray).toHaveCount(0, { timeout: 10_000 })
  }
  // A marketplace year under rules with no limit: the room withheld, the shrinking discount first (the step-card card, b9-cloud-28).
  await captureStepCard(page, outDir, 'health-care-step-enhanced', billSentence, false)

  // The what-if rules line (b9-cloud-29): under the applied rules every figured page opens on the StaleBanner's line naming
  // them a what-if. Its first frames on four pages (Comparisons and Health Care hold the caveat closest to the fold), then
  // its door's landing, the tray at the subsidy row.
  for (const screen of ['snapshot', 'probability', 'comparisons', 'health-care'] as const) {
    await showPage(page, hashOf(screen), screen)
    if (screen === 'health-care' && (await page.locator('main.result [data-health-fact-card="conversion"]').count()) > 0) await conversionSettled(page)
    await expect(page.locator('.cs-rules-note'), `${screen}: no what-if rules line under the applied rules`).toBeVisible()
    await captureState(page, path.join(outDir, `rules-${screen}`))
  }
  // The door: Probability's comparison with current law on the left, its run asked at once, the tray as it was (the
  // register's *The rules line's pre-walk found five things…* (a)). The press's first frame, the landing once the run
  // lands, then the tray opened at its subsidy row (current law held for Apply).
  await page.getByRole('button', { name: copy.staleRulesWhatIfDoor, exact: true }).click()
  await expect(page.locator('main.result[data-shell-screen="probability"]'), 'the rules line’s door never reached Probability').toBeAttached({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureLanded(page, path.join(outDir, 'rules-door'))
  await captureState(page, path.join(outDir, 'rules-door'))
  await expect(page.locator('[data-half="alternative"] [aria-busy="true"]'), 'current law’s run never landed').toHaveCount(0, { timeout: 180_000 })
  await expect(page.locator('main.result').getByText('under current law, versus', { exact: false }).filter({ hasNotText: '9,999,000' }), 'the landing never named each side’s rules').toBeVisible({ timeout: 180_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'rules-door-landed'))
  await handle.click()
  await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
  await aca.scrollIntoViewIfNeeded()
  await expect(aca.getByRole('combobox'), 'the tray’s subsidy row holds no current law').toHaveText(copy.leverHealthRegimeReverted)
  await page.waitForTimeout(600)
  await captureLanded(page, path.join(outDir, 'rules-door-tray'))
  await captureState(page, path.join(outDir, 'rules-door-tray'))

  // Over unkept work the door asks first, on the page it was pressed on (current law is a new what-if, so it replaces the
  // left side's): the row put back to the plan's rules and not run, then the door pressed from Health Care
  // (`rules-door-ask`); Stay moves nothing and keeps the work.
  await aca.getByRole('combobox').click()
  await page.getByRole('option', { name: copy.leverHealthRegimeEnhanced, exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  if (phone) await page.keyboard.press('Escape')
  else await handle.click()
  await expect(tray).toHaveCount(0, { timeout: 10_000 })
  await showPage(page, hashOf('health-care'), 'health-care')
  await page.getByRole('button', { name: copy.staleRulesWhatIfDoor, exact: true }).click()
  const ask = page.getByRole('alert').filter({ hasText: copy.staleRulesWhatIfDoorAsk })
  await expect(ask, 'the rules line’s door never asked over unkept work').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureLanded(page, path.join(outDir, 'rules-door-ask'))
  await captureState(page, path.join(outDir, 'rules-door-ask'))
  await ask.getByRole('button', { name: copy.workbenchLeaveStay, exact: true }).click()
  await expect(ask).toHaveCount(0)
}

/** How long a seed's first FINAL answer may take. A styled date seed's final search runs past `FINAL_TIER_MS` on a slow
 *  day (`datencguardrails`: 222 s in node, b9-93), and this harness reads no answer cache, so `CADDIE_FINAL_MS` widens it. */
const SEED_FINAL_MS = Number(process.env.CADDIE_FINAL_MS ?? FINAL_TIER_MS)

/** Gap 9's U7 (the reacting-spending plan): what a spending-rule walk captures past a seed's pages. */
interface SpendingRuleWalk {
  readonly route: 'retired' | 'date'
  /** The plan itself holds a style: Probability is captured first, as the plan opens (`10-probability`). */
  readonly styled: boolean
  /** The tray's Retirement spending choice that makes a style-only pair (a state behind a choice: it exists only on a
   *  plan with a budget or a hold figure, `docs/landmines.md`, the fit gate's b9-93 entry). Absent: no what-if is run. */
  readonly pick?: string
  /** The comparing tabs the pair is walked through: every chart KTD16's line stands on, or the assets chart and the
   *  chart of what each side begins with alone. */
  readonly tabs?: 'all' | 'brief'
  /** Date route: the provisional tier's block first (`05-probability-provisional`), with what the final landing moves
   *  written to `final-landing.json`. */
  readonly provisional?: boolean
  /** Date route: Odds by stop year (`11-probability-odds`), where the block sits under the chart. */
  readonly odds?: boolean
  /** His laptop only: both Probability charts again at the 1088 px seam (`12-…-1088`, `13-…-1088`). */
  readonly seam?: boolean
}

/** The laptop seam where the tray's column groups and Probability's two columns first sit side by side (insight 180). */
const SEAM_1088 = { width: 1088, height: REAL.height } as const

/**
 * Gap 9's U7: a styled plan's Probability on either route, and KTD16's style-only line on Probability, Comparisons and
 * Retirement Details. States are numbered in user order, so a panel bundle copies them as they stand. The style-only
 * pair is driven through the tray (the Retirement spending select, then Refresh) and proved present before any capture:
 * the rule's own row landed on the left (retired), or the difference cell's date-route line (working), and on each
 * comparing tab the metric opening with the line's own first sentence.
 */
async function walkSpendingRule(page: Page, outDir: string, key: string, w: SpendingRuleWalk): Promise<void> {
  const phone = (page.viewportSize()?.width ?? 0) < 768
  const handle = page.getByRole('button', { name: copy.trayHandle, exact: true })
  const tray = page.locator('#b9-action-items')
  const busy = page.locator('main.result [aria-busy="true"]')
  const block = page.locator('[data-rule-date]')
  const provisional = page.locator('[data-rule-date-provisional]')
  /** Where the block, the caveat, the facts and the handle stand in the DOCUMENT, with the block's words. */
  const seat = () =>
    page.evaluate(() => {
      const doc = (sel: string) => {
        const el = document.querySelector(sel)
        if (el === null) return null
        const r = el.getBoundingClientRect()
        return { top: Math.round((r.top + window.scrollY) * 10) / 10, bottom: Math.round((r.bottom + window.scrollY) * 10) / 10 }
      }
      return {
        block: doc('[data-rule-date]'),
        caveat: doc('main.result [data-caveat]'),
        facts: doc('[data-rule-facts]'),
        handle: doc('[aria-controls="b9-action-items"]'),
        words: document.querySelector('[data-rule-date]')?.textContent ?? '',
      }
    })

  if (w.provisional === true) {
    // A fresh load, read before its final answer lands: the block says "Not final yet." and holds room for that tag alone.
    await page.goto(`/?seed=${key}`)
    await expect(page.locator('main.result'), `?seed=${key}: no first answer`).toBeAttached({ timeout: SEED_FINAL_MS })
    await page.evaluate((h) => {
      window.location.hash = h
    }, hashOf('probability'))
    await expect(page.locator('main.result[data-shell-screen="probability"]'), 'Probability never drew').toBeAttached({ timeout: 30_000 })
    await expect(block, `${key}: the rule’s date block never drew`).toHaveCount(1, { timeout: 60_000 })
    if ((await provisional.count()) > 0) {
      const before = await seat()
      await captureState(page, path.join(outDir, '05-probability-provisional'))
      const heldThroughCapture = (await provisional.count()) > 0
      await expect(page.locator(SETTLED_RESULT), `${key}: the final answer never landed`).toBeAttached({ timeout: SEED_FINAL_MS })
      await expect(provisional, `${key}: the rule’s date is still provisional`).toHaveCount(0, { timeout: SEED_FINAL_MS })
      await expect(busy).toHaveCount(0, { timeout: PAGE_RUNS_MS })
      await page.waitForTimeout(600)
      await settleLayout(page)
      fs.writeFileSync(path.join(outDir, 'final-landing.json'), JSON.stringify({ heldThroughCapture, before, after: await seat() }, null, 2))
    } else console.log(`[caddie] ${key}: the final answer landed before Probability drew; no provisional state captured`)
  }

  await showPage(page, hashOf('probability'), 'probability')
  if (w.styled) {
    if (w.route === 'date') {
      await expect(block, `${key}: the rule’s date block never drew`).toHaveCount(1)
      await expect(provisional, `${key}: the rule’s date is still provisional`).toHaveCount(0, { timeout: SEED_FINAL_MS })
    } else {
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const rows = [...document.querySelectorAll('[data-rule-row]')]
              return rows.length > 0 && rows.every((r) => r.getAttribute('data-rule-row') === 'read')
            }),
          { message: `${key}: a rule row never read`, timeout: PAGE_RUNS_MS },
        )
        .toBe(true)
    }
    await page.waitForTimeout(400)
    await captureState(page, path.join(outDir, '10-probability'))
  }

  if (w.odds === true) {
    const pickChart = async (from: string, to: string) => {
      await page.locator('main.result').getByRole('button', { name: from }).click()
      await page.getByRole('menuitemradio', { name: to }).click({ timeout: 15_000 })
      if (to === copy.probabilityChartOdds) await expect(page.locator('[data-chart="odds"] .highcharts-series-group'), 'the odds chart never drew').toBeAttached({ timeout: 30_000 })
      else await expect(page.locator('[data-ring-half="compared"]'), 'the rings never drew').toBeVisible({ timeout: 30_000 })
      // Off the chart before the capture: the pointer left over a bar after the menu pick drew its tooltip over another
      // row (the U7 walk's 1088 and odds states).
      await page.mouse.move(1, 1)
      await page.waitForTimeout(800)
    }
    await pickChart(copy.probabilityChartRings, copy.probabilityChartOdds)
    await captureState(page, path.join(outDir, '11-probability-odds'))
    if (w.seam === true && !phone) {
      await page.setViewportSize(SEAM_1088)
      await page.waitForTimeout(800)
      await captureState(page, path.join(outDir, '13-probability-odds-1088'))
      await pickChart(copy.probabilityChartOdds, copy.probabilityChartRings)
      await captureState(page, path.join(outDir, '12-probability-1088'))
      await page.setViewportSize(REAL)
      await page.waitForTimeout(800)
    } else await pickChart(copy.probabilityChartOdds, copy.probabilityChartRings)
  }

  if (w.pick === undefined) return
  const pick = w.pick
  await handle.click()
  await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
  const row = tray.locator('[data-tray-row="spending-style"]')
  await expect(row, `${key}: the tray draws no Retirement spending row`).toBeVisible({ timeout: 30_000 })
  await row.scrollIntoViewIfNeeded()
  await row.getByRole('combobox', { name: copy.trayStyleTitle }).click()
  // A plan with neither a budget nor a hold figure is offered no rule: fail here, never at the walk's whole timeout.
  await page.getByRole('option', { name: pick, exact: true }).click({ timeout: 15_000 })
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await tray.locator('[data-tray-refresh]').click()
  // On the phone a Refresh that ran shuts the sheet onto the page.
  if (phone) await expect(tray, 'Refresh never shut the sheet').toHaveCount(0, { timeout: 10_000 })
  if (w.route === 'retired') {
    // The what-if's own rule row landed: it reads (never the pending form, which opens with the same words), its shown
    // words name the picked rule, and the half has stopped fading.
    await page.waitForFunction(
      (start) => {
        const r = document.getElementById('probability-rule-alternative')
        const shown = r?.querySelector(':scope > p > span:first-child')?.textContent ?? ''
        return r?.getAttribute('data-rule-row') === 'read' && shown.startsWith(start) && document.querySelector('[data-half="alternative"] .opacity-40') === null
      },
      slots.probabilityRuleRow(pick, ''),
      { timeout: 180_000 },
    )
  } else {
    // No what-if is read with a rule while work continues: the difference cell's date-route line is the landing.
    // Its opening sentence, the same whether or not a what-if side holds a rule.
    const opens = slots.probabilityRuleDateStyleOnlyPlan(false, '\u0000').split('\u0000')[0]!.trim()
    await expect(page.locator('[data-difference] > span').first(), `${key}: the style-only what-if never landed`).toContainText(opens, { timeout: 180_000 })
  }
  await expect(busy, `${key}: the what-if left a part of the page busy`).toHaveCount(0, { timeout: 180_000 })
  await page.waitForTimeout(600)
  if (phone) {
    await handle.click()
    await expect(tray, 'the tray never reopened').toBeVisible({ timeout: 30_000 })
  }
  await row.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureState(page, path.join(outDir, '20-tray-style-only'))
  if (phone) await page.keyboard.press('Escape')
  else await handle.click()
  await expect(tray, 'the tray never shut').toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, '21-probability-style-only'))

  // The comparing tabs. The line's first sentence opens the metric on each chart, or the walk is not on a style-only pair.
  const lineOpens = slots.analysisStyleOnly(copy.probabilityPickNew, copy.probabilityPlanTitle.toLowerCase(), { kind: 'unshown' }).split('. ')[0]!
  const chart = async (label: string, state: string) => {
    const menu = page.locator('[data-analysis-panel] h2 button')
    if (!(await menu.innerText()).includes(label)) {
      await menu.click()
      await page.getByRole('menuitemradio', { name: label, exact: true }).click({ timeout: 15_000 })
    }
    await expect(page.locator('[data-analysis-body] .highcharts-series-group, [data-analysis-words]').first(), `${label}: neither a chart nor its words`).toBeAttached({ timeout: 90_000 })
    await expect(page.locator('[data-analysis-panel] [aria-busy="true"]'), `${label}: the runs never settled`).toHaveCount(0, { timeout: 90_000 })
    await expect(page.locator('[data-analysis-words]', { hasText: copy.analysisRunsWaiting }), `${label}: still working out the plans`).toHaveCount(0, { timeout: 90_000 })
    await expect(page.locator('[data-analysis-metric]').first(), `${key} ${label}: the metric never opened with the style-only line`).toContainText(lineOpens, { timeout: 30_000 })
    // Off the chart before the capture (a hovered series draws its tooltip over the rows).
    await page.mouse.move(1, 1)
    await page.waitForTimeout(500)
    await captureState(page, path.join(outDir, state))
  }
  await showPage(page, hashOf('comparisons'), 'comparisons')
  await chart(copy.cmpChartAssets, '30-comparisons-assets')
  if (w.tabs === 'all') await chart(copy.cmpChartTax, '31-comparisons-tax')
  await chart(w.route === 'retired' ? copy.cmpChartToday : copy.cmpChartAtRetirement, '32-comparisons-begins')
  if (w.tabs !== 'all') return
  await showPage(page, hashOf('retirement-details'), 'retirement-details')
  await chart(copy.rdChartIncomeComparison, '40-details-income')
  await chart(copy.rdChartSpendingComparison, '41-details-spending')
}

/** A seed's own extra states, walked after its pages (drawers, drills and tabs a page walk never opens). */
const SEED_EXTRAS: Readonly<Record<string, (page: Page, outDir: string) => Promise<void>>> = {
  // Gap 9's U7: the styled plans' Probability on both routes, and the style-only pair on the comparing tabs. The retired
  // route: Floor and Ceiling beside a Guardrails what-if (both sides hold a rule), a budget on Guardrails as it opens,
  // and a plan with no style beside a Guardrails what-if (the one-row form). The date route: a Guardrails plan beside a
  // what-if that keeps pace with inflation, and the household whose Medicare notes move under the halves.
  floorceiling: (page, outDir) => walkSpendingRule(page, outDir, 'floorceiling', { route: 'retired', styled: true, pick: copy.spendStyleGuardrails, tabs: 'all' }),
  budgetguardrails: (page, outDir) => walkSpendingRule(page, outDir, 'budgetguardrails', { route: 'retired', styled: true }),
  budget: (page, outDir) => walkSpendingRule(page, outDir, 'budget', { route: 'retired', styled: false, pick: copy.spendStyleGuardrails, tabs: 'brief' }),
  dateguardrails: (page, outDir) =>
    walkSpendingRule(page, outDir, 'dateguardrails', { route: 'date', styled: true, provisional: true, odds: true, pick: copy.spendStyleNone, tabs: 'all' }),
  datencguardrails: (page, outDir) => walkSpendingRule(page, outDir, 'datencguardrails', { route: 'date', styled: true, odds: true, seam: true }),
  homesale: async (page, outDir) => {
    await walkHomeSale(page, outDir)
    // The one-time what-if plan's U5: the tray's "One-time money" row on the sale.
    await walkOneTimeTray(page, outDir, { id: 'sale-home', name: 'Selling the house', refusedYear: SEED_BUILD_YEAR + 2 })
  },
  // The one-time what-if plan's U5: the same row on a gift, on the date route.
  dateinherit: (page, outDir) => walkOneTimeTray(page, outDir, { id: 'gift-estate', name: 'Aunt Jo’s estate', refusedYear: SEED_BUILD_YEAR }),
  // The surtax build's U6: the Roth row's omissions note on a state-priced all-65+ household (it now composes none)
  // and on a pre-65 household on marketplace cover (its narrowed list).
  nc: walkRothNote,
  health: async (page, outDir) => {
    // The yearly yield build's U6 first (its form is saved, so the Roth row then reads the typed account's figures).
    await walkYieldHealth(page, outDir)
    await walkRothNote(page, outDir)
  },
  // The yearly yield build's U6: the narrowed working-year question, and Cash Flows' yield line.
  date: walkWorkInvest,
  surplus: walkYieldCashFlows,
  // The fill-to-a-line plan's U9: the line plan's tile, echo and tray states.
  healthline: walkLinePlan,
  // The Medicare step card's new frame (council wf_5bb94d33-81d's Caddie gate): `healthnc` as seeded and under the bigger
  // marketplace discount, `healthss` (a couple who reach 65 the same year) and `retired` (all 65+, no bill sentence).
  // Then the Roth row's notes, whose two health clauses (copays and deductibles, the discount a conversion's income can
  // shrink) a marketplace household alone composes.
  healthnc: async (page, outDir) => {
    await walkStepCard(page, outDir, true, true)
    // The Roth row on a fresh load, the household as seeded: the step card's walk ends with the bigger discount applied
    // and the subsidy row edited and kept unrun, so on the same page the row read beside an unrun "If the bigger
    // discount returns" under the applied rules, never the plan a household opens.
    await gotoSeedFinal(page, 'healthnc')
    // The discount line (b9-38): the plan's own conversions end the discount, in both markets here.
    await walkRothNote(page, outDir, [copy.rothCopayHelpTooHigh, 'stops entirely past its own income limit'])
  },
  healthss: async (page, outDir) => {
    await walkStepCard(page, outDir, true, false)
    // The discount line's arm where one market has no crossing year (b9-38).
    await gotoSeedFinal(page, 'healthss')
    await walkRothNote(page, outDir, 'they take no year’s income past it')
  },
  retired: async (page, outDir) => captureStepCard(page, outDir, 'health-care-step', false, true),
}

/** `CADDIE_EXTRAS_ONLY=1`: a seed walk captures only its `SEED_EXTRAS` states (a pre-walk of one new surface, whose
 *  panel reads those states alone), skipping the home, the page walk and the standing line's drawer. */
const EXTRAS_ONLY = process.env.CADDIE_EXTRAS_ONLY === '1'

/** `CADDIE_PAGES=stress-test,…` (a comma list of shell screens): a seed walk captures only those pages, each settled
 *  (`page-<screen>`) and then with its Action Items tray open where it has one (`page-<screen>-tray`), skipping the home,
 *  every other page, the extras and the standing line's drawer (a pre-walk of one page; the engine-stresses plan's U7). */
const PAGES_ONLY = process.env.CADDIE_PAGES?.split(',').map((s) => s.trim()).filter((s) => s !== '')

/** The page's Action Items tray opened and captured (the sheet on the phone), then shut; a page with no tray is skipped. */
async function captureTrayOpen(page: Page, dir: string): Promise<void> {
  const handle = page.getByRole('button', { name: copy.trayHandle, exact: true })
  if ((await handle.count()) === 0) return
  const phone = (page.viewportSize()?.width ?? 0) < 768
  const id = await handle.getAttribute('aria-controls')
  await handle.click()
  const tray = phone ? page.getByRole('dialog', { name: copy.trayHandle }) : page.locator(`#${id}`)
  await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, dir)
  if (phone) await page.keyboard.press('Escape')
  else await handle.click()
  await expect(tray, 'the tray never shut').toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/** `seed:<key>`: the home, every shell page in the route table's order, the seed's own extras, then the standing line's drawer. */
async function walkSeed(page: Page, key: string, outDir: string): Promise<void> {
  if (EXTRAS_ONLY && SEED_EXTRAS[key] === undefined) throw new Error(`CADDIE_EXTRAS_ONLY=1, but seed:${key} has no SEED_EXTRAS row`)
  const unknown = (PAGES_ONLY ?? []).filter((s) => !ROUTE_ROWS.some((r) => r.screen === s))
  if (unknown.length > 0) throw new Error(`CADDIE_PAGES names no shell screen: ${unknown.join(', ')}`)
  await page.goto(`/?seed=${key}`)
  await expect(page.locator(SETTLED_RESULT), `?seed=${key}: the final answer never landed`).toBeAttached({ timeout: SEED_FINAL_MS })
  await settleLayout(page)
  await expect(page.locator('main.result[data-shell-screen="snapshot"]'), `?seed=${key}: the answer never landed on the home`).toBeAttached()
  if (PAGES_ONLY !== undefined) {
    for (const row of ROUTE_ROWS) {
      if (!PAGES_ONLY.includes(row.screen)) continue
      await showPage(page, routeHash(routeOf(row)), row.screen)
      await captureState(page, path.join(outDir, `page-${row.screen}`))
      await captureTrayOpen(page, path.join(outDir, `page-${row.screen}-tray`))
    }
    return
  }
  if (!EXTRAS_ONLY) {
    await showPage(page, '#/dashboard/snapshot', 'snapshot')
    await captureState(page, path.join(outDir, 'landing'))
    for (const row of ROUTE_ROWS) {
      if (row.screen === 'snapshot') continue
      await showPage(page, routeHash(routeOf(row)), row.screen)
      await captureState(page, path.join(outDir, `page-${row.screen}`))
    }
  }
  await SEED_EXTRAS[key]?.(page, outDir)
  if (EXTRAS_ONLY) return
  await showPage(page, '#/dashboard/snapshot', 'snapshot')
  await walkStandingDoor(page, outDir)
}

/** `vault:<key>`: the unlock card, the re-entry gate where the return raises one, the affirmed home and its door. */
async function walkVaultReturn(page: Page, key: string, outDir: string): Promise<void> {
  await pinPlantDay(page, key)
  await page.goto(`/?vault=${key}`)
  const unlock = page.getByRole('button', { name: 'Open my plan' })
  await expect(unlock, `?vault=${key}: the plant did not land on the unlock screen`).toBeVisible({ timeout: 30_000 })
  await captureState(page, path.join(outDir, 'unlock'))
  await unlock.click()
  const affirm = page.getByRole('button', { name: /still about right/i })
  const settled = page.locator(SETTLED_RESULT)
  await expect(affirm.or(settled), `?vault=${key}: the return reached neither the gate nor the home`).toBeAttached({ timeout: FINAL_TIER_MS })
  if (await affirm.isVisible()) {
    await captureState(page, path.join(outDir, 'gate'))
    await affirm.click()
  }
  await expect(settled, `?vault=${key}: the home never settled`).toBeAttached({ timeout: FINAL_TIER_MS })
  await showPage(page, '#/dashboard/snapshot', 'snapshot')
  await captureState(page, path.join(outDir, 'landing'))
  await walkStandingDoor(page, outDir)
}

// Short of a single-thread solve on purpose, so a `solve:` red on the laptop reads as a pool regression
// (`docs/landmines.md`). A 4-core cloud box runs a full-precision solve past it (b9-cloud-18: `health` itself never
// committed in 300 s there; CI budgets the same solve 1,500 s, e2e/chart-text-rv.spec.ts), so `CADDIE_SOLVE_MS` widens it.
const SOLVE_LOCKUP_MS = Number(process.env.CADDIE_SOLVE_MS ?? 300_000)
const SOLVE_TEST_MS = SOLVE_LOCKUP_MS + 180_000

/** The goal each solve household's world is read under, by its rendered label (never an index); default: Pay less tax.
 *  `health` reads at "Leave more behind", the goal its crown is read at (the yield plan's KTD16) and where solver 18's
 *  no-conversion demotion and its hinge line fire. */
const SOLVE_GOAL: Readonly<Record<string, string>> = {
  surplus: copy.goalLeaveMoreLabel,
  steer: copy.goalLeaveMoreLabel,
  health: copy.goalLeaveMoreLabel,
  // `health` filling to the marketplace limit (the fill-to-a-line plan's U9): read at its couple's goal.
  healthline: copy.goalLeaveMoreLabel,
}

/** `solve:<key>`: Tax Strategies' first frame, the goal and Find, Calculating, then the Winner card (or the refusal). */
async function walkSolve(page: Page, key: string, outDir: string): Promise<void> {
  await gotoSeedFinal(page, key)
  await showPage(page, '#/tax/strategies', 'tax-strategies')
  await captureState(page, path.join(outDir, 'landing'))
  const goal = page.getByRole('radio', { name: new RegExp(SOLVE_GOAL[key] ?? copy.goalPayLessTaxLabel) })
  await expect(goal, `solve:${key}: Tax Strategies offers no goal to pick (a working plan shows its one line)`).toBeVisible({ timeout: 30_000 })
  await goal.check()
  await page.getByRole('button', { name: copy.taxStratFind, exact: true }).click()
  const calculating = page.locator('[data-calculating]')
  const winner = page.locator('[data-winner]')
  // A refused Find (a household the solve cannot rank) shows its own words and no Calculating frame: give the frame a
  // moment to appear, then read whichever face stands.
  await calculating.or(winner).first().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {})
  if (await calculating.isVisible()) {
    await captureState(page, path.join(outDir, 'pending'))
    await expect(winner, `solve:${key}: the Winner card never committed`).toBeVisible({ timeout: SOLVE_LOCKUP_MS })
  }
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, (await winner.isVisible()) ? 'committed' : 'after-find'))
}

/** The first-run stepper's steps, in order. */
const SETUP_STEPS = ['family', 'income', 'savings', 'net-worth', 'expenses', 'goals'] as const

/** `intake:new`: the cold start, "Start a new plan", then each of the stepper's six steps, empty. */
async function walkIntakeNew(page: Page, outDir: string): Promise<void> {
  await page.goto('/')
  await expect(page.locator('main.rc-root[data-vault-page]'), 'the cold start never drew').toBeVisible({ timeout: 30_000 })
  await captureState(page, path.join(outDir, 'cold-start'))
  await page.getByRole('button', { name: copy.coldStartBegin }).click()
  const names = page.getByRole('dialog', { name: copy.setupNewPlanTitle })
  await expect(names, '"Start a new plan" opened no names dialog').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(450)
  await captureState(page, path.join(outDir, 'new-plan'))
  await names.getByLabel(copy.setupNameYou).fill('Alex')
  await names.getByLabel(copy.setupNameSpouse).fill('Sam')
  await names.getByRole('button', { name: copy.setupNewPlanStart }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  for (const step of SETUP_STEPS) {
    await expect(page.locator(`main[data-setup-step="${step}"]`), `the stepper never reached ${step}`).toBeAttached({ timeout: 30_000 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await captureState(page, path.join(outDir, `setup-${step}`))
    // The stepper's Next (or Complete), its nav's last button.
    if (step !== 'goals') await page.locator('[data-setup-nav] button').last().click()
  }
}

/**
 * `intake:working`: a fresh plan, its first person still working (birth year, sex, "Still working"), then the Income
 * step, where the working-year investment question sits before the accounts are entered, and that question's drawer.
 */
async function walkIntakeWorking(page: Page, outDir: string): Promise<void> {
  await page.goto('/')
  await page.getByRole('button', { name: copy.coldStartBegin }).click()
  const names = page.getByRole('dialog', { name: copy.setupNewPlanTitle })
  await expect(names, '"Start a new plan" opened no names dialog').toBeVisible({ timeout: 30_000 })
  await names.getByLabel(copy.setupNameYou).fill('Alex')
  await names.getByLabel(copy.setupNameSpouse).fill('Sam')
  await names.getByRole('button', { name: copy.setupNewPlanStart }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('main[data-setup-step="family"]')).toBeAttached({ timeout: 30_000 })
  await page.locator('[data-profile-card="person-0"]').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const born = dialog.getByLabel(copy.birthYearLabel, { exact: true })
  await born.click()
  await born.fill('1968')
  await chooseIn(page, dialog, copy.sexLegend, copy.sexMale)
  await chooseIn(page, dialog, copy.workStatusLegend, copy.workStatusWorking)
  await dialog.getByRole('button', { name: copy.profileDrawerSave, exact: true }).click()
  await expect(page.getByRole('dialog'), 'the person drawer refused its Save').toHaveCount(0, { timeout: 10_000 })
  await page.getByRole('button', { name: copy.setupNext, exact: true }).click()
  await expect(page.locator('main[data-setup-step="income"]'), 'the stepper never reached Income').toBeAttached({ timeout: 30_000 })
  const card = page.locator('[data-profile-card="invest-0"]')
  await expect(card, 'the Income step asks no working-year investment question').toBeVisible({ timeout: 30_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await captureState(page, path.join(outDir, 'setup-income-working'))
  await card.click()
  await expect(dialog.getByRole('textbox', { name: copy.workInvestmentLabel }), 'the investment card opened no drawer').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await captureState(page, path.join(outDir, 'setup-drawer-work-invest'))
}

function hookConsole(page: Page): Array<{ type: string; text: string }> {
  const log: Array<{ type: string; text: string }> = []
  page.on('console', (m) => log.push({ type: m.type(), text: m.text() }))
  page.on('pageerror', (e) => log.push({ type: 'pageerror', text: e.message }))
  return log
}

// The phone arm carries hasTouch + isMobile so `(pointer: coarse)` matches like a REAL phone: pointer-adaptive chrome
// otherwise captures a desktop DOM into the "phone" bundle and the readers judge a frame no phone user sees.
const VIEWPORTS = [
  { name: 'real', viewport: REAL, dpr: REAL_DPR, touch: false },
  { name: 'phone', viewport: PHONE, dpr: PHONE_DPR, touch: true },
] as const

for (const target of TARGETS) {
  const targetSlug = `${target.kind}-${target.key}`
  for (const v of VIEWPORTS) {
    test.describe(`caddie walk — ${target.kind}:${target.key} at ${v.name.toUpperCase()} (${v.viewport.width}×${v.viewport.height} @ ${v.dpr}dpr)`, () => {
      test.use({ viewport: v.viewport, deviceScaleFactor: v.dpr, hasTouch: v.touch, isMobile: v.touch })
      test('walk', async ({ page }) => {
        // A seed walk visits every page (each waits out its own runs); a solve adds the full-precision pooled solve.
        test.setTimeout(target.kind === 'solve' ? SOLVE_TEST_MS : target.kind === 'seed' ? FINAL_TIER_MS + 20 * 60_000 : FINAL_TIER_MS + 180_000)
        const consoleLog = hookConsole(page)
        // The harness's pinned clock freezes every Highcharts redraw at its first frame, so a chart redrawn after new data
        // keeps its old shape under its new labels (the tray walk's what-if bar drew ~$635k as tall as ~$1.2mm, while a
        // live browser drew 57 px against 111 px). Reduced motion, set before the first page builds a chart, draws each
        // redraw at once; the final frame is the same with motion on or off (`docs/landmines.md`, the pinned page clock).
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const outDir = path.join(OUT_ROOT, targetSlug, v.name)
        if (target.kind === 'vault') await walkVaultReturn(page, target.key, outDir)
        else if (target.kind === 'intake') await (target.key === 'working' ? walkIntakeWorking(page, outDir) : walkIntakeNew(page, outDir))
        else if (target.kind === 'solve') await walkSolve(page, target.key, outDir)
        else if (target.kind === 'calibration') await walkCalibration(page, target.key, outDir)
        else await walkSeed(page, target.key, outDir)
        fs.writeFileSync(path.join(outDir, 'console.json'), JSON.stringify(consoleLog, null, 2))
        console.log(`caddie bundle → ${outDir}`)
      })
    })
  }
}
