import { expect, type CDPSession, type Locator, type Page } from '@playwright/test'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { test, pinPlantDay, REAL, REAL_DPR, PHONE, PHONE_DPR, FINAL_TIER_MS, SETTLED_RESULT, answerLivingHold, gotoSeedFinal, openLivingDrawer, pickLivingGuardrails, saveLivingDrawer, settleLayout, typeLivingStart, unfoldLine, unfoldStyle } from './reviewSurface'
// Every word the walk presses or waits on is the CATALOG's, never re-typed here: a literal is a second copy of the
// product's words, and a re-word would silently break the walk that reads it.
import { copy, slots } from '../src/ui/copy'
import { DEV_SEEDS, SEED_BUILD_YEAR } from '../src/ui/devSeeds'
import type { ScenarioDraft } from '../src/store/memoryModel'
import { isDateRoute } from '../src/intake/intakeMap'
import { formatMoney } from '../src/intake/moneyFormat'
import { essentialsStepDown, levelBudgetOf } from '../src/ui/spendStyleFigures'
import { ROUTE_ROWS, routeHash, routeOf } from '../src/ui/shell/routes'
import { conversionLineChoice } from '../src/ui/rothLinePlan'
import { claimStrategies } from '../src/ui/screens/retirement/socialSecurityView'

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
 *    Probability on both routes and the style-only pair on Comparisons and Retirement Details, `walkSpendingRule`;
 *    `date`, `dateguardrails` and `dip`, the last with its stop year moved two years later: the rough market's caption
 *    on every Analysis chart, Cash Flows and Maps, `walkRoughMarket`);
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
 *  - `lower:<key>`, `lower:<key>-<share>` or `lower:<key>-seeded` — a household read with its spending style (the headline build's U11 cold
 *    read, 2026-12-17; first built for the lower-count council, 2026-12-16): a seed that holds no style is saved on
 *    Guardrails at its defaults, or at the typed starting share the key names (`LOWER_START` holds the measured lower-count
 *    shares, whose lead's own words are proved); a styled seed with no share, or `-seeded`, opens as it is. Every surface that gives the
 *    headline or points past it (`lower-…`), on either route, and `lead.json`, the lead's words and the lines it takes. A
 *    still-working household adds the odds chart, Goals' stop tile, Health Care, the other style tried in the tray (the
 *    RIVAL STYLE line) and then its stop year moved a year later (the STOP LEVER pair, with Cash Flows' paired file).
 *
 * Every target also writes `spoken.json`: each text a live region received, in order (the headline's spoken string is
 * the one a screen reader hears when the answer lands). `CADDIE_VIEWPORTS=real` (or `phone`) walks one size alone.
 */

interface Target {
  readonly kind: 'seed' | 'vault' | 'intake' | 'solve' | 'calibration' | 'lower'
  readonly key: string
}

/** The old walks RC21 retired, each with where its law lives now (a stale target fails loud, never silently). */
const RETIRED_INTAKE: Readonly<Record<string, string>> = {
  fork: 'the old walk is gone (RC14); the stepper is `intake:new`',
  paycheck: 'the W step and money picture live in the working-years drawer (`seed:datecoststale` opens it)',
  leftover: 'the left-over question lives in the W drawer (`seed:datesavedmoved` opens it)',
  kept: 'the kept figure lives in the W drawer (`seed:datecoststale` opens it)',
  typedbelow: 'the typed-below line rides the StaleBanner (`seed:datesavedtypedpension`)',
  typedmoved: 'the moved line rides the StaleBanner (`seed:datesavedtypedmoved`)',
}

function parseTargets(): Target[] {
  const raw = process.env.CADDIE_TARGETS ?? (process.env.CADDIE_SEED !== undefined ? `seed:${process.env.CADDIE_SEED}` : 'seed:retired')
  return raw.split(',').map((entry) => {
    const [kind, key] = entry.trim().split(':')
    if ((kind !== 'seed' && kind !== 'vault' && kind !== 'intake' && kind !== 'solve' && kind !== 'calibration' && kind !== 'lower') || key === undefined || key === '') {
      throw new Error(`bad CADDIE_TARGETS entry "${entry}" — expected seed:<key>, vault:<key>, intake:new, solve:<key>, calibration:<key> or lower:<key>`)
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
  // Gap 9's U8 and U9 (U10's walk): R23's line on Snapshot's ring card, Retirement Details' rule charts (the Guardrails
  // pair's lead and its two charts, Floor and Ceiling's one), the Living drawer's spending style section, and Settings →
  // Methodology's three spending-style seats (each its own crop: they are three rows with no shared box).
  { name: 'rule-scope', selector: 'main.result [data-rule-scope]' },
  // What the style costs, wherever the main answer reads it: under Snapshot's ring, over the Analysis tabs (the copy its
  // width draws), and under the answer pinned over Cash Flows; and under a what-if's own ring where its caption names no cut.
  { name: 'ring-price', selector: 'main.result [data-ring-price]' },
  { name: 'intro-price', selector: 'main.result [data-intro-price]:visible' },
  { name: 'pinned-price', selector: 'main.result [data-pinned-price]' },
  { name: 'half-price', selector: 'main.result [data-half-price]' },
  { name: 'rd-rule-lead', selector: 'main.result [data-rd-rule-lead]' },
  { name: 'rd-rule-check', selector: 'main.result [data-chart="rd-rule-check"]' },
  { name: 'rd-rule-spend', selector: 'main.result [data-chart="rd-rule-spend"]' },
  { name: 'rd-rule-limits', selector: 'main.result [data-chart="rd-rule-limits"]' },
  { name: 'spend-style', selector: '[role="dialog"] [data-spend-style]' },
  { name: 'seat-spending-rule', selector: 'main.result [data-assumption-seat="spending-rule"]' },
  { name: 'seat-spending-rule-guardrails', selector: 'main.result [data-assumption-seat="spending-rule-guardrails"]' },
  { name: 'seat-spending-rule-floor-ceiling', selector: 'main.result [data-assumption-seat="spending-rule-floor-ceiling"]' },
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

/**
 * A state's proof (insight 196): the words a walker proved on the page before its capture, written as `proof.json` beside
 * the capture, so a presence check reads the bundle against them (each word must sit in the state's `copy.txt` or
 * `dialog.txt`). `asserted: false` marks words a page walk is owed but never waited on (the page walk captures each page
 * as it settles; only the presence check reads those). `csv`: a file saved beside the capture that must hold `csvWords`.
 */
interface Proof {
  readonly what: string
  readonly words: readonly string[]
  readonly asserted: boolean
  readonly csv?: string
  readonly csvWords?: readonly string[]
  readonly observed?: Readonly<Record<string, unknown>>
  /** Words the product owes this state that never showed (a soft proof's finding: the state is captured as it stands). */
  readonly missing?: readonly string[]
}

function writeProof(dir: string, proof: Proof): void {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'proof.json'), JSON.stringify(proof, null, 2))
}

/** Each word on the page as rendered text (innerText, the channel `copy.txt` captures), waited on. */
async function proveWords(scope: Locator, words: readonly string[], who: string, timeout = 60_000): Promise<void> {
  for (const w of words) await expect(scope, `${who}: “${w.slice(0, 90)}” never showed`).toContainText(w, { timeout, useInnerText: true })
}

/**
 * Prove a state's own words, write the proof, then capture (whose first step moves the pointer off every chart and waits
 * out any tooltip, `pointerOffCharts`). `soft`: a word the product
 * owes but may not draw (a state whose words are themselves under read) is waited on briefly and, where it never shows,
 * recorded as `missing` in the proof and the state captured as it stands, never routed around: the walk's report reads
 * every `missing` as a finding.
 */
async function captureProved(page: Page, dir: string, what: string, words: readonly string[], scope?: Locator, observed?: Proof['observed'], soft = false): Promise<void> {
  const at = scope ?? page.locator('body')
  const missing: string[] = []
  if (!soft) await proveWords(at, words, path.basename(dir))
  else {
    for (const w of words) {
      try {
        await proveWords(at, [w], path.basename(dir), 20_000)
      } catch {
        missing.push(w)
        console.log(`[caddie] FINDING ${dir}: the owed words never showed: “${w}”`)
      }
    }
  }
  const present = words.filter((w) => !missing.includes(w))
  writeProof(dir, { what, words: present, asserted: true, ...(observed !== undefined ? { observed } : {}), ...(missing.length > 0 ? { missing } : {}) })
  await captureState(page, dir)
}

/**
 * How a crop is shot. On the page, the element whole (Playwright scrolls the page to it). Inside a drawer (U10's walk,
 * A-HARNESS: `crop-spend-style.png` came out with ~700 px of blank page, the page's header mid-crop and its left edge cut),
 * only what the drawer SHOWS of it at the walk's scroll: its box cut by every ancestor that hides or scrolls its overflow
 * and by the window, shot as a clip, because the drawer is fixed and its body scrolls itself, so the parts of a section
 * taller than that body are never drawn where a full capture looks for them. Null: nothing of it shows.
 */
async function cropShooter(page: Page, target: Locator): Promise<((file: string) => Promise<unknown>) | null> {
  const clip = await target.evaluate((el) => {
    if (el.closest('[role="dialog"]') === null) return 'whole' as const
    const r = el.getBoundingClientRect()
    let left = r.left
    let top = r.top
    let right = r.right
    let bottom = r.bottom
    for (let up = el.parentElement; up !== null; up = up.parentElement) {
      const cs = getComputedStyle(up)
      if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue
      const c = up.getBoundingClientRect()
      left = Math.max(left, c.left)
      top = Math.max(top, c.top)
      right = Math.min(right, c.right)
      bottom = Math.min(bottom, c.bottom)
    }
    left = Math.max(left, 0)
    top = Math.max(top, 0)
    right = Math.min(right, window.innerWidth)
    bottom = Math.min(bottom, window.innerHeight)
    return right - left > 1 && bottom - top > 1 ? { x: left, y: top, width: right - left, height: bottom - top } : null
  })
  if (clip === null) return null
  if (clip === 'whole') return (file) => target.screenshot({ path: file, scale: 'device' })
  return (file) => page.screenshot({ path: file, clip, scale: 'device' })
}

/** A page target an open dialog covers (U10's second read, C-X1: on the phone the tray's sheet covers the rings and the
 *  bars, and their crops came out blank, 1.5 to 4.4 KB against 17 to 21 KB at his window). Scrolled to the window's
 *  middle, its centre hits something outside it. A target inside the dialog, or with no dialog open, is never covered. */
async function coveredByDialog(target: Locator): Promise<boolean> {
  return target.evaluate((el) => {
    const dialog = document.querySelector('[role="dialog"]')
    if (dialog === null || dialog.contains(el)) return false
    el.scrollIntoView({ block: 'center', inline: 'center' })
    const r = el.getBoundingClientRect()
    const hit = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1), Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1))
    return hit !== null && !el.contains(hit)
  })
}

/**
 * The pointer off every chart, and no hover tooltip left in the picture, before a capture (U10's small read, R-X1: "Alex’s
 * age 87 Spending: ~$65,000" over "Money ran out this year" on Retirement Details' spending chart, b9-102's walk,
 * small-rough-market real/06). A walker's last press can leave the pointer over a chart (a chart menu's item sits over the
 * plot), so a tooltip draws. Moving the pointer off is not enough under the harness's pinned clock: Highcharts hides a
 * tooltip 500 ms after the pointer leaves (its default `tooltip.hideDelay`, a real timer) and then fades it for 150 ms, and
 * the fade reads `Date`, which the pin holds still, so the label stays drawn at full opacity for good (measured b9-103 on
 * `retired`'s fan: still drawn 2 s after the pointer left; `docs/landmines.md`, the pinned page clock freezes Highcharts'
 * animations). So, where one is still drawn once its hide delay and fade are past, this sets what the fade's own end sets
 * (the label's `visibility`, `Tooltip.hide`'s `label.hide()`), and says so in the log. No page global reaches the charts.
 */
async function pointerOffCharts(page: Page): Promise<void> {
  await page.mouse.move(1, 1)
  const drawn = () =>
    page.evaluate(
      () =>
        [...document.querySelectorAll('.highcharts-tooltip')].filter((el) => {
          const cs = getComputedStyle(el)
          return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0
        }).length,
    )
  if ((await drawn()) === 0) return
  await page.waitForTimeout(800)
  const ended = await page.evaluate(() => {
    let n = 0
    for (const el of document.querySelectorAll('.highcharts-tooltip')) {
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue
      el.setAttribute('visibility', 'hidden')
      n++
    }
    return n
  })
  if (ended > 0) console.log(`[caddie] ${ended} chart tooltip(s) still drawn after the pointer left (the pinned clock froze the fade): hidden as the fade ends`)
  expect(await drawn(), 'a chart’s hover tooltip is still drawn after the pointer left').toBe(0)
}

async function captureStateOnce(page: Page, dir: string, cdp: CDPSession): Promise<void> {
  fs.mkdirSync(dir, { recursive: true })
  await pointerOffCharts(page)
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
  //    A sticky bar is drawn where the window's foot sat, so a full-page capture stitched the open tray's footer over the
  //    rows above its own place (U10's walk, D-X1: it covered the stress rows' titles). For these shots alone it is laid
  //    in its own place, at the tray's end (a CSSOM write, then put back); the window's frames above show it as it sits.
  const unstuck = await page.evaluate(() => {
    let n = 0
    for (const el of document.querySelectorAll<HTMLElement>('[data-tray-foot]')) {
      if (getComputedStyle(el).position !== 'sticky') continue
      el.style.position = 'static'
      el.setAttribute('data-caddie-unstuck', '')
      n++
    }
    return n
  })
  await page.screenshot({ path: path.join(dir, 'fullpage.png'), fullPage: true, scale: 'css' })
  if ((await dialog.count()) === 0) {
    for (const [name, type] of CVD_ARMS) {
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
      await page.screenshot({ path: path.join(dir, `cvd-${name}-fullpage.png`), fullPage: true, scale: 'css' })
    }
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
  }
  if (unstuck > 0) {
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>('[data-caddie-unstuck]')) {
        el.style.position = ''
        el.removeAttribute('data-caddie-unstuck')
      }
    })
  }
  // Crops an open dialog covers are left out and named here, never shot blank (C-X1).
  const covered: string[] = []
  for (const crop of CROP_TARGETS) {
    const target = page.locator(crop.selector).first()
    // A crop needs a real BOX, not just presence (a display:contents group passes isVisible but cannot be shot).
    if ((await target.count()) === 0 || !(await target.isVisible()) || (await target.boundingBox()) === null) continue
    if (await coveredByDialog(target)) {
      covered.push(`crop-${crop.name}`)
      continue
    }
    const shoot = await cropShooter(page, target)
    if (shoot === null) continue
    await shoot(path.join(dir, `crop-${crop.name}.png`))
    if ('cvd' in crop && crop.cvd) {
      for (const [armName, type] of CVD_ARMS) {
        await cdp.send('Emulation.setEmulatedVisionDeficiency', { type })
        await shoot(path.join(dir, `cvd-${armName}-${crop.name}.png`))
      }
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' })
    }
  }

  // 4) Every visible chart on the state under each arm, at device scale, named by its `data-chart` id.
  const charts = page.locator(CHART_SELECTOR)
  const ids: string[] = []
  for (let i = 0; i < (await charts.count()); i++) ids.push((await charts.nth(i).getAttribute('data-chart')) ?? `chart-${i + 1}`)
  const chartCovered = new Set<number>()
  for (let i = 0; i < ids.length; i++) {
    const chart = charts.nth(i)
    if ((await chart.isVisible()) && (await chart.boundingBox()) !== null && (await coveredByDialog(chart))) {
      chartCovered.add(i)
      covered.push(`chart ${ids[i]}`)
    }
  }
  if (covered.length > 0) {
    fs.writeFileSync(path.join(dir, 'crops-covered.txt'), ['# Left out: an open dialog covers these on this state (their crops would be blank).', ...covered].join('\n'))
  }
  for (const [armName, type] of CVD_ARMS) {
    let emulating = false
    for (let i = 0; i < ids.length; i++) {
      const chart = charts.nth(i)
      if (chartCovered.has(i) || !(await chart.isVisible()) || (await chart.boundingBox()) === null) continue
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
  // Social Security's strategy runs show their waiting words with no busy flag (b9-99: on a still-working styled plan the
  // page walk shot "Working out each strategy year by year…" before its notes, R23's line among them, had drawn).
  if (screen === 'social-security') {
    await expect(page.locator('main.result').getByText(copy.claimsRunsWaiting, { exact: true }), `${screen}: never got past its waiting words`).toHaveCount(0, { timeout: PAGE_RUNS_MS })
  }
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
  await expect(page.getByRole('dialog').getByRole('group', { name: copy.workInvestmentQuestion }), 'the investment card opened no drawer').toBeVisible({ timeout: 30_000 })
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

/** A rule's name by its style, the catalog's words. */
const RULE_NAME = { guardrails: copy.spendStyleGuardrails, 'floor-and-ceiling': copy.spendStyleFloorCeiling } as const
type RuleStyle = keyof typeof RULE_NAME
const OTHER_RULE: Readonly<Record<RuleStyle, RuleStyle>> = { guardrails: 'floor-and-ceiling', 'floor-and-ceiling': 'guardrails' }

/** The rule a dev seed's plan holds, from the seed itself (a `?vault=` plant names its base seed). */
function seedRule(key: string): RuleStyle | undefined {
  const s = (DEV_SEEDS as unknown as Record<string, { spendingStyle?: { style: string } } | undefined>)[key]?.spendingStyle?.style
  return s === 'guardrails' || s === 'floor-and-ceiling' ? s : undefined
}

/** Nobody on the plan still works: the main answer is a count, else a date. Either reads the plan's style. */
const isRetired = (key: string): boolean => !isDateRoute(DEV_SEEDS[key as keyof typeof DEV_SEEDS] as ScenarioDraft)
/** A still-working lead's fixed words, between its date and what it reads without the style. */
const dateReads = (rule: string): string => slots.styledDateLead({ kind: 'ahead', claim: '\u0000' }, rule, null, { kind: 'same' }).split('\u0000')[1]!.replace(' or without it.', '').replace(/^, /, '')
/** The Analysis lead's fixed words where it reads the style, between its grade and its count. */
const leadReads = (rule: string): string => slots.styledLead('', rule, 'NaN', { kind: 'same' }).split('NaN')[0]!.trim()
/** How a price opens, whatever its figures: in full (Snapshot's ring, the pinned answer), and beside the folder tabs. */
const priceOpens = (seat: 'full' | 'row'): string => slots.styledPrice({ form: 'below', below: { kind: 'every' } }, seat).split(':')[0]!
const [COSTS_SPENDING, LESS_SPENDING] = [priceOpens('full'), priceOpens('row')]
/** R23's whole line on a page that draws your plan's own run, where your plan's style builds a rule, with R23's reason and
 *  its one pointer carrying the rule's costs (U10's small read, O-W5). Every styled dev seed reads those costs on
 *  Retirement → Analysis: the two retired ones build a rule, and `dateguardrails` and `datencguardrails` find a rule date
 *  (measured b9-103). */
const scopePlanLine = (rule: string): string => slots.ruleScopePlan(rule, slots.ruleScopeCostsWhere(rule, { kind: 'reading', details: true, costs: true }), true)
/** The same on Cash Flows' year table and Maps, which give the plan's own reason for a table (U10's walk, D-W3: R23's
 *  reason for counts is not the plan's reason for a table; U10's second read, C-W7 fork (b)). The answer pinned over the page
 *  reads the rule, so the line leaves it out; the downloaded file, which has none pinned, keeps the plain opening. */
const scopeReadTableLine = (rule: string, file = false): string => slots.ruleScopePlan(rule, slots.ruleScopeSpendingWhere(rule), 'table', !file)
/** A slot's words up to the first argument (the part no figure changes). */
const slotHead = (render: (marker: string) => string): string => render('\u0000').split('\u0000')[0]!

/** The Guardrails lead's warning (the council of 2026-12-13, wf_94381d87-c55): its words after the level, the same in every
 *  form (a calculated start's 100%, a typed start's resting level, a restart's scoped form). */
const BAR_DOESNT_SHOW = slots.rdRuleBarDoesntShow('\u0000', null).split('\u0000')[1]!.replace(/^%\s*/, '')

/**
 * Gap 9's U7: a styled plan's Probability on either route, and KTD16's style-only line on Probability, Comparisons and
 * Retirement Details. States are numbered in user order, so a panel bundle copies them as they stand. The style-only
 * pair is driven through the tray (the Retirement spending select, then Refresh) and proved present before any capture:
 * the rule's own row landed on the left (retired), or the difference cell's date-route line (working), and on each
 * comparing tab the metric opening with the line's own first sentence.
 */
async function walkSpendingRule(page: Page, outDir: string, key: string, w: SpendingRuleWalk): Promise<void> {
  const phone = (page.viewportSize()?.width ?? 0) < 768
  // The plan's own rule (a styled seed), whose words each state proves; an unstyled seed proves the what-if's alone.
  const planRule = seedRule(key)
  const ruleName = planRule === undefined ? '' : RULE_NAME[planRule]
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
        facts: doc('[data-rule-facts]'),
        handle: doc('[aria-controls="b9-action-items"]'),
        words: document.querySelector('[data-rule-date]')?.textContent ?? '',
      }
    })

  if (w.provisional === true) {
    // A fresh load, read before its final answer lands: the line beside the page's title says it is provisional, and the block carries the mark the final answer clears.
    await page.goto(`/?seed=${key}`)
    await expect(page.locator('main.result'), `?seed=${key}: no first answer`).toBeAttached({ timeout: SEED_FINAL_MS })
    await page.evaluate((h) => {
      window.location.hash = h
    }, hashOf('probability'))
    await expect(page.locator('main.result[data-shell-screen="probability"]'), 'Probability never drew').toBeAttached({ timeout: 30_000 })
    await expect(block, `${key}: the rule’s date block never drew`).toHaveCount(1, { timeout: 60_000 })
    if ((await provisional.count()) > 0) {
      const before = await seat()
      writeProof(path.join(outDir, '05-probability-provisional'), { what: 'Probability before the final answer: the provisional line over the rule’s block', words: [copy.answerProvisionalTag], asserted: true })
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
    await captureProved(
      page,
      path.join(outDir, '10-probability'),
      w.route === 'retired' ? 'Probability as the plan opens: your plan’s ring read with its rule, the count without it under it' : 'Probability as the plan opens: the lead and the price with the rule, the rule’s block in the column',
      [slots.styledRow(ruleName, '')],
    )
  }

  if (w.odds === true) {
    // Every walk that opens this chart is still working with its style read, so the style's own curve is drawn beside the
    // plan without it (U10), and a plan with a budget draws the essentials' odds too: the legend names each series, and
    // the key line says the essentials are without the style and what a paler bar means.
    const oddsNote = slots.styledOddsNote(ruleName, (DEV_SEEDS as unknown as Record<string, { budget?: unknown } | undefined>)[key]?.budget !== undefined)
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
    await captureProved(page, path.join(outDir, '11-probability-odds'), 'Odds by stop year: the style’s own curve solid, the plan without it hatched, the essentials dotted, each named in the legend, the key line beside it (U10)', [oddsNote])
    if (w.seam === true && !phone) {
      await page.setViewportSize(SEAM_1088)
      await page.waitForTimeout(800)
      await captureProved(page, path.join(outDir, '13-probability-odds-1088'), 'Odds by stop year at the 1088 px seam', [oddsNote])
      await pickChart(copy.probabilityChartOdds, copy.probabilityChartRings)
      await captureProved(page, path.join(outDir, '12-probability-1088'), 'Probability’s rings at the 1088 px seam', [slots.styledRow(ruleName, '')])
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
    // The what-if's own rule landed: its row reads (never the pending form, which opens with the same words) and names the
    // picked rule, whose count its ring gives, and the half has stopped fading.
    await page.waitForFunction(
      (start) => {
        const r = document.getElementById('probability-rule-alternative')
        const shown = r?.querySelector(':scope > p > span:first-child')?.textContent ?? ''
        return r?.getAttribute('data-rule-row') === 'read' && shown.startsWith(start) && document.querySelector('[data-half="alternative"] .opacity-40') === null
      },
      slots.styledRow(pick, ''),
      { timeout: 180_000 },
    )
  } else {
    // A what-if that drops the style draws no row: the difference cell's opening sentence on a style-only pair is the landing.
    await expect(page.locator('[data-difference] > span').first(), `${key}: the style-only what-if never landed`).toContainText(copy.probabilityStyleOnlyOpens, { timeout: 180_000 })
  }
  await expect(busy, `${key}: the what-if left a part of the page busy`).toHaveCount(0, { timeout: 180_000 })
  await page.waitForTimeout(600)
  if (phone) {
    await handle.click()
    await expect(tray, 'the tray never reopened').toBeVisible({ timeout: 30_000 })
  }
  await row.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '20-tray-style-only'), `The tray after Refresh, the Retirement spending row on ${pick}`, [pick], tray)
  if (phone) await page.keyboard.press('Escape')
  else await handle.click()
  await expect(tray, 'the tray never shut').toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await captureProved(
    page,
    path.join(outDir, '21-probability-style-only'),
    'Probability with the tray shut, a style-only what-if beside your plan',
    [w.route === 'retired' ? slots.styledRow(pick, '') : copy.probabilityStyleOnlyOpens],
  )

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
    writeProof(path.join(outDir, state), { what: `${label}: the style-only pair’s line opening the metric`, words: [lineOpens], asserted: true })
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

// ── Gap 9's U10 pre-walk (b9-99): the states U8 and U9 put behind a click, in user order, each proved before capture ──
// U8's rule charts in both futures, U9's R23 lines on the pages a page walk never reaches in that state (each Tax
// Strategies tab, Cash Flows with its CSV, a what-if or the recommendation drawn), the Living drawer's spending style
// section, Settings → Methodology's three seats, and the branches no shipped seed carries (a typed starting rate, the skip
// off). Numbered so a seed's states sort in user order after U7's (`05` to `41`, `walkSpendingRule`).

const isPhone = (page: Page): boolean => (page.viewportSize()?.width ?? 0) < 768
const trayOf = (page: Page): Locator => page.locator('#b9-action-items')
const handleOf = (page: Page): Locator => page.getByRole('button', { name: copy.trayHandle, exact: true })

async function openTray(page: Page): Promise<void> {
  if (await trayOf(page).isVisible()) return
  await handleOf(page).click()
  await expect(trayOf(page), 'the tray never opened').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(400)
}

async function shutTray(page: Page): Promise<void> {
  if ((await trayOf(page).count()) === 0) return
  if (isPhone(page)) await page.keyboard.press('Escape')
  else await handleOf(page).click()
  await expect(trayOf(page), 'the tray never shut').toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/** Refresh, the what-if's own landing (`landed`), nothing busy, then the tray open again on its landed words (on the
 *  phone a Refresh that ran shuts the sheet onto the page) with Apply's state read from a landed reading. */
async function refreshTray(page: Page, who: string, landed: () => Promise<void>): Promise<void> {
  const tray = trayOf(page)
  await tray.locator('[data-tray-refresh]').click()
  if (isPhone(page)) await expect(tray, `${who}: Refresh never shut the sheet`).toHaveCount(0, { timeout: 10_000 })
  await landed()
  await expect(page.locator('main.result [aria-busy="true"]'), `${who}: the what-if left a part of the page busy`).toHaveCount(0, { timeout: 180_000 })
  await page.waitForTimeout(600)
  await openTray(page)
  await expect(tray.locator('[data-tray-words]'), `${who}: the edit still waits for Refresh`).not.toHaveText(copy.trayPending, { timeout: 10_000 })
}

/** The first named discretionary line of a seed's budget: the cheapest other lever a budget plan's tray offers (one box,
 *  no new run kind; the U7 fit arm's "an extra line lowered"). */
function trayLineOf(key: string): string {
  const budget = (DEV_SEEDS as unknown as Record<string, { budget?: readonly { label: string; tier: string }[] }>)[key]?.budget ?? []
  const line = budget.find((l) => l.tier === 'discretionary' && l.label !== '')
  if (line === undefined) throw new Error(`[walk setup] seed:${key} has no named discretionary budget line`)
  return line.label
}

/** That line lowered by `by` dollars a year, through its own box. */
async function lowerTrayLine(page: Page, name: string, by: number): Promise<void> {
  const box = trayOf(page).getByLabel(slots.workbenchRailLineAmount(name), { exact: true })
  await box.scrollIntoViewIfNeeded()
  const was = Number((await box.inputValue()).replace(/[^0-9]/g, ''))
  expect(was, `[walk setup] the "${name}" line reads`).toBeGreaterThan(by)
  await box.fill(String(was - by))
  await box.press('Enter')
}

/** The tray's Retirement spending row set to a style, by its name. */
async function pickTrayStyle(page: Page, name: string): Promise<void> {
  const row = trayOf(page).locator('[data-tray-row="spending-style"]')
  await row.scrollIntoViewIfNeeded()
  await row.getByRole('combobox', { name: copy.trayStyleTitle }).click()
  await page.getByRole('option', { name, exact: true }).click({ timeout: 15_000 })
  await expect(page.getByRole('listbox')).toHaveCount(0)
}

/** All retired: the what-if's own rule row read, naming `rule`, the half no longer fading (never the pending form, which
 *  opens with the same words). */
async function leftRuleLanded(page: Page, rule: string): Promise<void> {
  await page.waitForFunction(
    (start) => {
      const r = document.getElementById('probability-rule-alternative')
      const shown = r?.querySelector(':scope > p > span:first-child')?.textContent ?? ''
      return r?.getAttribute('data-rule-row') === 'read' && shown.startsWith(start) && document.querySelector('[data-half="alternative"] .opacity-40') === null
    },
    slots.styledRow(rule, ''),
    { timeout: 180_000 },
  )
}

/** The comparing tabs' runs settled: a chart or its words, nothing busy, past "still working out the plans". */
async function analysisSettled(page: Page, who: string): Promise<void> {
  await expect(page.locator('[data-analysis-body] .highcharts-series-group, [data-analysis-words]').first(), `${who}: neither a chart nor its words`).toBeAttached({ timeout: 90_000 })
  await expect(page.locator('[data-analysis-panel] [aria-busy="true"]'), `${who}: the runs never settled`).toHaveCount(0, { timeout: 90_000 })
  await expect(page.locator('[data-analysis-words]', { hasText: copy.analysisRunsWaiting }), `${who}: still working out the plans`).toHaveCount(0, { timeout: 90_000 })
  await page.waitForTimeout(500)
}

/** A comparing tab's chart, picked from the panel's title menu by its words where it is not the one shown. */
async function showAnalysisChart(page: Page, screen: 'comparisons' | 'retirement-details', label: string): Promise<void> {
  await showPage(page, hashOf(screen), screen)
  const menu = page.locator('[data-analysis-panel] h2 button')
  if ((await menu.innerText()).trim() !== label) {
    await menu.click()
    await page.getByRole('menuitemradio', { name: label, exact: true }).click({ timeout: 15_000 })
  }
  await analysisSettled(page, label)
}

/** The rule chart menu items Retirement Details offers (every "Guardrails on …" and "Floor and Ceiling on …"). */
async function ruleChartItems(page: Page): Promise<string[]> {
  await showPage(page, hashOf('retirement-details'), 'retirement-details')
  await page.locator('[data-analysis-panel] h2 button').click()
  await expect(page.getByRole('menuitemradio').first(), 'the chart menu never opened').toBeVisible({ timeout: 10_000 })
  const items = (await page.getByRole('menuitemradio').allInnerTexts()).map((t) => t.trim())
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menuitemradio')).toHaveCount(0)
  const heads = [slots.rdGuardrailsOf(''), slots.rdFloorCeilingOf('')]
  return items.filter((t) => heads.some((h) => t.startsWith(h)))
}

/** The future select at the panel's top right, set to `label` where it is not already. */
async function pickFuture(page: Page, label: string): Promise<void> {
  const select = page.locator('[data-analysis-panel]').getByRole('combobox', { name: copy.taxStratMarketLabel })
  if ((await select.innerText()).trim() === label) return
  await select.click()
  await page.getByRole('option', { name: label, exact: true }).click()
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await analysisSettled(page, label)
}

const FUTURES = [
  { name: 'steady', label: copy.workbenchViewSteady },
  { name: 'rough', label: copy.workbenchViewRough },
] as const

/**
 * Retirement Details' rule chart (U8) picked by its menu words, in the steady future and then the rough one: two states,
 * each proved by its title, its future and (the Guardrails pair) the lead's warning, with every chart's series drawn.
 * `extra` is proved in both futures, `roughExtra` and `steadyExtra` each in its own future alone.
 */
async function captureRuleCharts(page: Page, outDir: string, first: number, slug: string, label: string, style: RuleStyle, extra: readonly string[] = [], roughExtra: readonly string[] = [], steadyExtra: readonly string[] = []): Promise<void> {
  await showAnalysisChart(page, 'retirement-details', label)
  const ids = style === 'guardrails' ? ['rd-rule-check', 'rd-rule-spend'] : ['rd-rule-limits']
  for (const [i, f] of FUTURES.entries()) {
    await pickFuture(page, f.label)
    for (const id of ids) await expect(page.locator(`[data-chart="${id}"] .highcharts-series-group`), `${label} ${f.name}: ${id} never drew`).toBeAttached({ timeout: 90_000 })
    await settleLayout(page)
    await captureProved(
      page,
      path.join(outDir, `${first + i}-details-${slug}-${f.name}`),
      `Retirement Details, “${label}”, the ${f.name} future (${ids.join(' and ')})`,
      [label, f.label, ...(style === 'guardrails' ? [BAR_DOESNT_SHOW] : []), ...extra, ...(f.name === 'rough' ? roughExtra : steadyExtra)],
      page.locator('main.result'),
    )
  }
}

/** Cash Flows' Summary showing one run, by the plan select's words, its table landed. */
async function showCashFlows(page: Page, pick: string): Promise<void> {
  await showPage(page, hashOf('cash-flows'), 'cash-flows')
  await pickTab(page, copy.cashFlowsTabSummary)
  const select = page.locator('[data-cash-flows-controls]').getByRole('combobox', { name: copy.cashFlowsPlanLabel })
  if ((await select.innerText()).trim() !== pick) {
    await select.click()
    await page.getByRole('option', { name: pick, exact: true }).click({ timeout: 15_000 })
    await expect(page.getByRole('listbox')).toHaveCount(0)
  }
  await expect(page.locator('[data-table-frame]'), `Cash Flows (${pick}): the table never landed`).toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame][data-busy]')).toHaveCount(0, { timeout: FINAL_TIER_MS })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/** The Download button's file, saved beside the state as `cash-flows.csv` (the byte-order mark dropped). */
async function saveCashFlowsCsv(page: Page, dir: string): Promise<string> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: copy.cashFlowsDownloadLabel }).click()])
  const text = fs.readFileSync((await download.path())!, 'utf8').replace(/^\uFEFF/, '')
  fs.writeFileSync(path.join(dir, 'cash-flows.csv'), text)
  await page.evaluate(() => window.scrollTo(0, 0))
  return text
}

/**
 * Tax → Tax Strategies, each tab the page offers, one state a tab (`<first>-tax-<n>-<tab>`). Calibration proves R23's
 * line; on the other tabs the strategies form of the line is proved where `strategiesLine` says it is owed (a plan with a
 * saved strategy) and the tab draws more than its waiting words (`copy.taxStratWaiting`, or `copy.taxStratWaitingSaved` on a
 * plan holding a saved strategy: Summary, Comparison and Details fill in only once a Find has run in this session), and
 * otherwise only recorded (`observed.r23`).
 */
async function walkTaxTabs(page: Page, outDir: string, first: number, rule: string, strategiesLine: boolean): Promise<void> {
  await showPage(page, hashOf('tax-strategies'), 'tax-strategies')
  const tabs = (await page.locator('main.result').getByRole('tab').allInnerTexts()).map((t) => t.trim()).filter((t) => t !== '')
  const strategies = slots.ruleScopeStrategies(rule, slots.ruleScopePlanWhere(rule, true))
  for (const [i, tab] of tabs.entries()) {
    await pickTab(page, tab)
    if (tab === copy.taxStratTabCalibration) await calibrationSettled(page)
    else {
      await expect(page.locator('main.result [aria-busy="true"]'), `${tab}: stayed busy`).toHaveCount(0, { timeout: PAGE_RUNS_MS })
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(600)
    }
    const dir = path.join(outDir, `${first}-tax-${i + 1}-${slugify(tab)}`)
    const calibration = tab === copy.taxStratTabCalibration
    const waitingWords = [copy.taxStratWaiting, copy.taxStratWaitingSaved]
    const shown = await Promise.all(waitingWords.map(async (w) => (await page.locator('main.result').getByText(w, { exact: true }).count()) > 0))
    const waitingWord = waitingWords.find((_, i) => shown[i])
    const waiting = waitingWord !== undefined
    const owed = calibration ? [scopePlanLine(rule)] : waitingWord !== undefined ? [waitingWord] : strategiesLine ? [strategies] : []
    const r23 = (await page.locator('main.result').innerText()).replace(/[\s\u200b]+/g, ' ').includes(strategies.replace(/[\s\u200b]+/g, ' '))
    await captureProved(page, dir, `Tax Strategies → ${tab}${calibration ? ', R23’s line' : ''}`, [tab, ...owed], page.locator('main.result'), calibration ? undefined : { r23, waiting })
  }
}

/**
 * Profile → Expenses → the Retirement expenses drawer on a styled plan (`54`–`58`): as it opens; scrolled to its spending style
 * section; scrolled to the rule's own settings (Guardrails' cut and raise groups with U8's trigger labels, or Floor and
 * Ceiling's two limits and its hold question); then, never saved, the other rule chosen and "keeps pace with inflation"
 * chosen. The section draws no disclosure of its own (its help is plain paragraphs), so there is none to open. Closed by
 * Cancel, the changes dropped.
 */
async function walkLivingDrawer(page: Page, outDir: string, key: string, rule: RuleStyle, budget: boolean): Promise<void> {
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  const dialog = page.getByRole('dialog', { name: copy.profileKindLiving })
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  await expect(dialog.getByRole('radio', { name: RULE_NAME[rule] }), `the drawer opens on the plan’s ${RULE_NAME[rule]}`).toBeChecked()
  // What a cut never goes below, as the drawer composes it: a couple's form adds the year one of them is on their own.
  const seed = (DEV_SEEDS as unknown as Record<string, ScenarioDraft | undefined>)[key]
  const couple = (seed?.people.length ?? 0) > 1
  // A level budget's essential lines in dollars and whether any steps down (U10's second read, A-W1 and A-W6), as the
  // drawer composes them from its staged lines (the seed's own, unedited here).
  const level = budget ? levelBudgetOf(seed?.budget) : null
  // A one-figure couple whose medical card is blank says that medical folded into the figure steps down too (U10's small
  // read, L-H1), as the drawer composes it from the seed's own card.
  const essentials = slots.spendStyleEssentials(
    budget,
    couple,
    level === null ? null : formatMoney(Math.round(level.essentials)),
    essentialsStepDown(seed?.budget, seed?.survivorSpendingRatio),
    seed?.health.oopMedicalAnnual === undefined,
  )
  const legend = (s: RuleStyle) => (s === 'guardrails' ? copy.spendStyleGuardrailsLegend : copy.spendStyleFloorCeilingLegend)
  const section = dialog.locator('[data-spend-style]')
  const toTop = async (el: Locator) => {
    await el.evaluate((n) => n.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(300)
  }
  await captureProved(page, path.join(outDir, '54-drawer-living-open'), 'The Retirement expenses drawer as it opens', [copy.spendStyleLegend, legend(rule), essentials], dialog)
  await toTop(section)
  await captureProved(page, path.join(outDir, '55-drawer-living-style'), 'The drawer scrolled to its spending style section', [copy.spendStyleLegend, legend(rule), essentials], dialog)
  if (rule === 'guardrails') {
    await toTop(dialog.locator('[data-spend-style-group="cut"]'))
    await captureProved(page, path.join(outDir, '56-drawer-living-settings'), 'The drawer at Guardrails’ cut and raise settings (U8’s trigger labels)', [copy.spendStyleCutTriggerLabel, copy.spendStyleRaiseTriggerLabel, slotHead((m) => slots.spendStyleRaiseTriggerHelp(m, null)), copy.spendStyleSkipLabel], dialog)
  } else {
    await toTop(dialog.locator('[data-spend-style-settings="floor-and-ceiling"]'))
    await captureProved(page, path.join(outDir, '56-drawer-living-settings'), 'The drawer at Floor and Ceiling’s limits and its hold question', [copy.spendStyleLowerLabel, copy.spendStyleUpperLabel, essentials], dialog)
  }
  const other = OTHER_RULE[rule]
  await dialog.locator(`[data-choice-group="living-style"] label[data-choice="${other}"]`).click()
  await expect(dialog.locator(`[data-spend-style-settings="${other}"]`), `${RULE_NAME[other]} chosen drew no settings`).toBeVisible()
  await toTop(section)
  await captureProved(page, path.join(outDir, `57-drawer-living-${slugify(RULE_NAME[other])}-chosen`), `${RULE_NAME[other]} chosen in the drawer, not saved`, [legend(other), essentials], dialog)
  await dialog.locator('[data-choice-group="living-style"] label[data-choice="none"]').click()
  await expect(dialog.getByRole('radio', { name: copy.spendStyleNone })).toBeChecked()
  await expect(dialog.locator('[data-spend-style-settings]'), 'keeps pace chosen still draws a rule’s settings').toHaveCount(0)
  await toTop(section)
  await captureProved(page, path.join(outDir, '58-drawer-living-keeps-pace-chosen'), '“Keeps pace with inflation” chosen in the drawer, not saved', [copy.spendStyleLegend, copy.spendStyleNone], dialog)
  await dialog.getByRole('button', { name: copy.profileDrawerCancel, exact: true }).click()
  const drop = page.getByRole('button', { name: copy.profileUnsavedDrop, exact: true })
  await page.waitForTimeout(400)
  if (await drop.isVisible()) await drop.click()
  await expect(page.getByRole('dialog'), 'the drawer never closed').toHaveCount(0, { timeout: 10_000 })
}

/**
 * Settings → Methodology's three spending-style seats (U9 part B, `59`–`60`): as it opens (since U10's walk, b9-100, both
 * reading rows closed under their names, the other rule's with its one sentence), then the plan's own rule's reading row
 * opened by its summary (the other's sentence still beside it, its own row carrying none).
 */
async function walkMethodology(page: Page, outDir: string, rule: RuleStyle, first = 59, slug = 'methodology', extra: readonly string[] = []): Promise<void> {
  await showPage(page, hashOf('settings'), 'settings')
  await pickTab(page, copy.settingsTabMethodology)
  const seat = (s: RuleStyle) => `[data-assumption-seat="${s === 'guardrails' ? 'spending-rule-guardrails' : 'spending-rule-floor-ceiling'}"]`
  const other = OTHER_RULE[rule]
  const inside = (s: RuleStyle) => (s === 'guardrails' ? copy.settingsSpendRuleGuardrailsIntro : copy.settingsSpendRuleBetweenLimits)
  await expect(page.locator(`${seat(rule)} details`), 'the plan’s own rule’s row is not closed').not.toHaveAttribute('open', '', { timeout: 30_000 })
  await expect(page.locator(`${seat(other)} details`), 'the other rule’s row is not closed').not.toHaveAttribute('open')
  await captureProved(
    page,
    path.join(outDir, `${first}-${slug}-open`),
    `Settings → Methodology as it opens: both reading rows closed`,
    [copy.settingsSpendRuleName, copy.settingsSpendRuleDoor, slots.settingsSpendRuleOtherNote(RULE_NAME[other]), ...extra],
    page.locator('main.result'),
  )
  await page.locator(`${seat(rule)} summary`).click()
  await expect(page.locator(`${seat(rule)} details`), 'the plan’s own reading row never opened').toHaveAttribute('open', '')
  await settleLayout(page)
  await captureProved(page, path.join(outDir, `${first + 1}-${slug}-own-opened`), `Settings → Methodology with ${RULE_NAME[rule]}’s reading row opened`, [inside(rule)], page.locator('main.result'))
}

/** The five places a what-if is read (`<first>`–`<first + 5>`): the tray after Refresh, Probability with the tray shut,
 *  Comparisons' assets chart, Retirement Details' income comparison, and Cash Flows beside your plan and alone. */
interface WhatIfPlaces {
  readonly tray: readonly string[]
  readonly probability: readonly string[]
  readonly tabs: readonly string[]
  readonly paired: readonly string[]
  readonly alone?: readonly string[]
}

async function captureWhatIfPlaces(page: Page, outDir: string, first: number, slug: string, what: string, words: WhatIfPlaces, details = true, soft = false): Promise<void> {
  const main = page.locator('main.result')
  await captureProved(page, path.join(outDir, `${first}-${slug}-tray`), `${what}: the tray after Refresh`, words.tray, trayOf(page))
  await shutTray(page)
  await captureProved(page, path.join(outDir, `${first + 1}-${slug}-probability`), `${what}: Probability with the tray shut`, words.probability, main, undefined, soft)
  await showAnalysisChart(page, 'comparisons', copy.cmpChartAssets)
  await captureProved(page, path.join(outDir, `${first + 2}-${slug}-comparisons-assets`), `${what}: Comparisons, ${copy.cmpChartAssets}`, words.tabs, main, undefined, soft)
  if (details) {
    await showAnalysisChart(page, 'retirement-details', copy.rdChartIncomeComparison)
    await captureProved(page, path.join(outDir, `${first + 3}-${slug}-details-income`), `${what}: Retirement Details, ${copy.rdChartIncomeComparison}`, words.tabs, main, undefined, soft)
  }
  await showCashFlows(page, copy.cashFlowsPickPaired)
  await captureProved(page, path.join(outDir, `${first + 4}-${slug}-cash-flows-paired`), `${what}: Cash Flows, ${copy.cashFlowsPickPaired}`, words.paired, main, undefined, soft)
  if (words.alone !== undefined) {
    await showCashFlows(page, copy.probabilityPickNew)
    await captureProved(page, path.join(outDir, `${first + 5}-${slug}-cash-flows-alone`), `${what}: Cash Flows on the what-if alone`, words.alone, main, undefined, soft)
  }
}

/** The pair line's opening on Cash Flows' "Your plan beside the what-if" (the sentence before its "where"). */
const pairedOpens = (rule: string | null): string => slots.ruleScopePaired(copy.probabilityPickNew, rule, false, '').trim()
/** The comparing tabs' line for a pair that differs in a style and another lever: what follows its two names. */
const stylePairHead = (): string => slots.analysisStylePair('\u0000', '\u0001', { kind: 'none' }).split('\u0001')[1]!.trim()

/** Probability's rule rows all read (retired), the page settled. */
async function ruleRowsRead(page: Page, who: string): Promise<void> {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const rows = [...document.querySelectorAll('[data-rule-row]')]
          return rows.length > 0 && rows.every((r) => r.getAttribute('data-rule-row') === 'read')
        }),
      { message: `${who}: a rule row never read`, timeout: PAGE_RUNS_MS },
    )
    .toBe(true)
  await page.waitForTimeout(400)
}

/**
 * `?seed=budgetguardrails` past U7's `10-probability` (A3 to A10 of the U10 brief): every Tax Strategies tab, Cash Flows with
 * its CSV, the Guardrails pair in both futures, the Living drawer, the methodology seat; a what-if that keeps Guardrails
 * and lowers one line (`61`–`66`), then the same what-if moved to Floor and Ceiling (`71`–`76`); LAST, on a fresh load, a
 * typed starting rate and the skip off saved through the drawer (`80`–`84`, branches no shipped seed carries).
 */
async function walkBudgetGuardrails(page: Page, outDir: string): Promise<void> {
  const key = 'budgetguardrails'
  const G = copy.spendStyleGuardrails
  const FC = copy.spendStyleFloorCeiling
  const plan = copy.probabilityPlanTitle.toLowerCase()
  await walkTaxTabs(page, outDir, 50, G, false)
  await showCashFlows(page, copy.workbenchRailPlanLabel)
  const cf = path.join(outDir, '51-cash-flows')
  await captureProved(page, cf, 'Cash Flows on your plan, the pinned answer with its price and R23’s line (its CSV saved beside it)', [leadReads(G), COSTS_SPENDING, scopeReadTableLine(G)], page.locator('main.result'))
  const csv = await saveCashFlowsCsv(page, cf)
  writeProof(cf, { what: 'Cash Flows on your plan, the pinned answer with its price and R23’s line (its CSV saved beside it)', words: [leadReads(G), COSTS_SPENDING, scopeReadTableLine(G)], asserted: true, csv: 'cash-flows.csv', csvWords: [scopeReadTableLine(G, true)] })
  expect(csv, 'the CSV never closes on R23’s line').toContain(scopeReadTableLine(G, true))
  // U10's fix round 2 (C-W7): Maps gives the same line on your plan.
  await showMaps(page)
  await captureProved(page, path.join(outDir, '51a-cash-flows-maps'), 'Cash Flows → Maps on your plan, R23’s line (U10’s fix round 2, C-W7)', [scopeReadTableLine(G)], page.locator('main.result'))
  await captureRuleCharts(page, outDir, 52, 'guardrails', slots.rdGuardrailsOf(plan), 'guardrails')
  await walkLivingDrawer(page, outDir, 'budgetguardrails', 'guardrails', true)
  await walkLivingDrawerUnsaved(page, outDir)
  await walkMethodology(page, outDir, 'guardrails')

  // A8: a what-if that keeps Guardrails and lowers one discretionary line.
  const line = trayLineOf(key)
  await showPage(page, hashOf('probability'), 'probability')
  await openTray(page)
  await lowerTrayLine(page, line, 4_000)
  await refreshTray(page, 'a line lowered', () => leftRuleLanded(page, G))
  // Your plan and the what-if hold the same rule: the tabs name both sides' basis (U10's second read, C-W4).
  const ringSide = slots.analysisStyleBoth(G, 'ring')
  await captureWhatIfPlaces(page, outDir, 61, 'whatif', `A what-if that keeps ${G} and lowers “${line}” by $4,000`, {
    tray: [line, copy.workbenchRailApply],
    probability: [slots.styledRow(G, ''), copy.probabilityPickNew],
    tabs: [ringSide],
    paired: [pairedOpens(G), slots.ruleScopePairedWhere(null)],
    alone: [slots.ruleScopeWhatIf(G, true)],
  })

  // A9: the same what-if, its Retirement spending row moved to Floor and Ceiling (a style AND another lever).
  await showPage(page, hashOf('probability'), 'probability')
  await openTray(page)
  await pickTrayStyle(page, FC)
  await refreshTray(page, 'Floor and Ceiling on the what-if', () => leftRuleLanded(page, FC))
  await captureWhatIfPlaces(page, outDir, 71, 'mixed', `The same what-if moved to ${FC}, the line still lowered`, {
    tray: [line, FC],
    probability: [slots.styledRow(FC, ''), slots.styledRow(G, '')],
    tabs: [stylePairHead()],
    paired: [pairedOpens(null), slots.ruleScopePairedWhere(null)],
    alone: [slots.ruleScopeWhatIf(FC, true)],
  })

  // A10, LAST (it changes the plan): a fresh load, a typed starting rate and the skip off, saved through the drawer.
  await gotoSeedFinal(page, key)
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  const dialog = page.getByRole('dialog', { name: copy.profileKindLiving })
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  const own = dialog.locator('[data-choice-group="guardrails-start"] label[data-choice="typed"]')
  await own.scrollIntoViewIfNeeded()
  await own.click()
  const typed = dialog.getByRole('textbox', { name: copy.spendStyleStartOwnLabel })
  await expect(typed, 'the own rate never took focus').toBeFocused()
  await typed.fill(TYPED_START)
  await typed.press('Tab')
  const skip = dialog.getByRole('checkbox', { name: copy.spendStyleSkipLabel })
  await skip.scrollIntoViewIfNeeded()
  await skip.click()
  await expect(skip, 'the skip never turned off').not.toBeChecked()
  await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  await expect(dialog.getByRole('textbox', { name: copy.spendStyleStartOwnLabel }), 'the typed rate was not kept').toHaveValue(new RegExp(`^${TYPED_START}`))
  await expect(dialog.getByRole('checkbox', { name: copy.spendStyleSkipLabel }), 'the skip came back on').not.toBeChecked()
  await dialog.locator('[data-choice-group="guardrails-start"]').evaluate((n) => n.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '80-saved-drawer'), `The drawer reopened after Save: a typed starting share of ${TYPED_START}% and the skip off`, [copy.spendStyleStartOwnLabel, copy.spendStyleSkipLabel], dialog)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })
  await showPage(page, hashOf('probability'), 'probability')
  await ruleRowsRead(page, 'the saved plan')
  await captureProved(page, path.join(outDir, '81-saved-probability'), 'Probability on the saved plan (typed rate, skip off)', [slots.styledRow(G, '')], page.locator('main.result'))
  const typedLead = slotHead((m) => slots.rdRuleTypedStart(m, 0, '', '', '', 'between'))
  await captureRuleCharts(page, outDir, 82, 'guardrails-saved', slots.rdGuardrailsOf(plan), 'guardrails', [typedLead])
  await walkMethodology(page, outDir, 'guardrails', 84, 'saved-methodology', [copy.settingsSpendRuleSkipOff, slotHead((m) => slots.settingsSpendRuleStartTyped(m, null))])
}

/** The starting share A10 types (a percent): far enough from the seed's own worked-out share to show the typed lead. */
const TYPED_START = '5'

/**
 * `?seed=floorceiling` past U7's states (B2 and B3): while U7's Guardrails what-if stands, Retirement Details' Floor and
 * Ceiling chart on your plan and Guardrails on the what-if, each in both futures (`42`–`45`), and Cash Flows beside the
 * what-if (`46`, a style-only pair's two identical tables said so); then, on a fresh load, the Living drawer and the
 * methodology seat, Floor and Ceiling's row the open one.
 */
async function walkFloorCeilingExtras(page: Page, outDir: string): Promise<void> {
  const plan = copy.probabilityPlanTitle.toLowerCase()
  await captureRuleCharts(page, outDir, 42, 'floorceiling', slots.rdFloorCeilingOf(plan), 'floor-and-ceiling')
  const whatIfRule = (await ruleChartItems(page)).find((t) => t.startsWith(slots.rdGuardrailsOf('')) && !t.endsWith(plan))
  expect(whatIfRule, 'Retirement Details offers no Guardrails chart on the what-if').toBeDefined()
  await captureRuleCharts(page, outDir, 44, 'guardrails-whatif', whatIfRule!, 'guardrails')
  await showCashFlows(page, copy.cashFlowsPickPaired)
  // The style-only form's second sentence (its first names the what-if as the page words it).
  const identical = `${slots.ruleScopePaired(copy.probabilityPickNew, null, true, '').split('. ')[1]!}.`
  await captureProved(page, path.join(outDir, '46-cash-flows-paired'), 'Cash Flows, your plan beside the style-only what-if', [identical], page.locator('main.result'))
  await gotoSeedFinal(page, 'floorceiling')
  await walkLivingDrawer(page, outDir, 'floorceiling', 'floor-and-ceiling', false)
  await walkMethodology(page, outDir, 'floor-and-ceiling')
}

/** `?seed=budget` past U7's states (C2): while its Guardrails what-if stands, Guardrails on the what-if beside an unstyled
 *  plan in both futures (`44`–`45`), and Cash Flows on the what-if alone (`47`). */
async function walkBudgetExtras(page: Page, outDir: string): Promise<void> {
  const G = copy.spendStyleGuardrails
  const items = await ruleChartItems(page)
  expect(items, 'an unstyled plan beside a Guardrails what-if: one rule item, the what-if’s').toHaveLength(1)
  await captureRuleCharts(page, outDir, 44, 'guardrails-whatif', items[0]!, 'guardrails')
  await showCashFlows(page, copy.probabilityPickNew)
  await captureProved(page, path.join(outDir, '47-cash-flows-whatif'), 'Cash Flows on the Guardrails what-if alone', [slots.ruleScopeWhatIf(G, true)], page.locator('main.result'))
  // U10's fix round 2 (C-W7): your plan beside it, a style-only pair, its line's words after the colon.
  await showCashFlows(page, copy.cashFlowsPickPaired)
  const drawnAsEntered = slots.ruleScopePaired(copy.probabilityPickNew, null, true, '').split('. ')[1]!.split(':')[0]!
  await captureProved(page, path.join(outDir, '48-cash-flows-paired'), 'Cash Flows, your plan beside the style-only Guardrails what-if', [drawnAsEntered], page.locator('main.result'))
}

/**
 * `?seed=dateguardrails` past U7's states (D2 to D4): Blueprint → Goals (its stop tile: the style's date with its odds and
 * its price), the Guardrails pair on your plan in both futures, then U7's style-only what-if replaced by one that keeps Guardrails and lowers one line
 * (`61`–`65`): the still-working what-if's ring reads its own Guardrails, over the count without it and what it costs.
 */
async function walkDateGuardrailsExtras(page: Page, outDir: string): Promise<void> {
  const key = 'dateguardrails'
  const G = copy.spendStyleGuardrails
  const plan = copy.probabilityPlanTitle.toLowerCase()
  await showPage(page, hashOf('profile-blueprint'), 'profile-blueprint')
  await pickTab(page, copy.shellPageGoals)
  await captureProved(page, path.join(outDir, '50-blueprint-goals'), 'Profile → Blueprint → Goals, the stop tile’s date with its odds and its price', [`with your ${G} (`, 'The cost is less spending: '], page.locator('main.result'))
  // U10's fix round 2, section B: in the rough market the lead says where history's drop falls, then the stop year's
  // savings pair, Guardrails' check clause and the stopgap under the tally (the charts start in the style's 2033, k = 7).
  await captureRuleCharts(page, outDir, 52, 'guardrails', slots.rdGuardrailsOf(plan), 'guardrails', [], ruleRoughWorking(G))
  const line = trayLineOf(key)
  await showPage(page, hashOf('probability'), 'probability')
  await openTray(page)
  await pickTrayStyle(page, G)
  await lowerTrayLine(page, line, 4_000)
  // The landing: the left half went busy (or faded) for the new run and came back. Its rule row is proved in the capture
  // below.
  await refreshTray(page, 'a line lowered', async () => {
    const half = page.locator('[data-half="alternative"]')
    await half.locator('[aria-busy="true"], .opacity-40').first().waitFor({ state: 'attached', timeout: 15_000 }).catch(() => {})
    await expect(half.locator('[aria-busy="true"]'), 'the what-if never landed').toHaveCount(0, { timeout: 180_000 })
    await expect(half.locator('.opacity-40'), 'the what-if half still fades').toHaveCount(0, { timeout: 180_000 })
    await expect(half, 'the what-if half drew no reading').not.toContainText(copy.probabilityLoading, { timeout: 180_000 })
  })
  await captureWhatIfPlaces(
    page,
    outDir,
    61,
    'whatif',
    `A what-if that keeps ${G} and lowers “${line}” by $4,000 (still working)`,
    {
      tray: [line, copy.workbenchRailApply],
      probability: [copy.probabilityPickNew, slots.styledRow(G, ''), COSTS_SPENDING],
      // Your plan and the what-if hold the same rule: both sides' basis, and each reading is its ring (C-W4, S21).
      tabs: [slots.analysisStyleBoth(G, 'ring')],
      paired: [pairedOpens(G), slots.ruleScopePairedWhere(null)],
    },
    false,
    true,
  )
}

/** `?seed=datencguardrails` past U7's states (E): the Guardrails pair on your plan in both futures. */
async function walkDateNcExtras(page: Page, outDir: string): Promise<void> {
  await captureRuleCharts(page, outDir, 52, 'guardrails', slots.rdGuardrailsOf(copy.probabilityPlanTitle.toLowerCase()), 'guardrails')
}

/**
 * B4 of the brief, reached on `budgetguardrails`' budget (the one rule seed whose essentials are lines that can end;
 * `floorceiling` holds one hold figure, which never moves): a fresh load, the Living drawer moved to Floor and Ceiling and
 * its first essential line ("Mortgage & taxes") ended after its 8th year, saved; then Probability and Retirement Details'
 * Floor and Ceiling chart in both futures (`90`–`92`). Whether the range form ("… to … a year …, depending on the year")
 * printed is recorded, never asserted: no shipped seed is known to reach it, so its absence is a finding, not a red.
 */
async function walkRangeForm(page: Page, outDir: string): Promise<void> {
  const FC = copy.spendStyleFloorCeiling
  await gotoSeedFinal(page, 'budgetguardrails')
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  const dialog = page.getByRole('dialog', { name: copy.profileKindLiving })
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  await dialog.locator('[data-choice-group="living-style"] label[data-choice="floor-and-ceiling"]').click()
  await expect(dialog.locator('[data-spend-style-settings="floor-and-ceiling"]')).toBeVisible()
  await unfoldLine(dialog.locator('[data-budget-line]').first())
  const through = dialog.getByRole('textbox', { name: copy.budgetWindowThroughLabel }).first()
  await through.scrollIntoViewIfNeeded()
  await through.click()
  await through.fill(String(RANGE_END_OFFSET))
  await through.press('Tab')
  await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  const ranged = async () => (await page.locator('main.result').innerText()).includes(', depending on the year')
  await showPage(page, hashOf('probability'), 'probability')
  await ruleRowsRead(page, 'the range plan')
  await captureProved(page, path.join(outDir, '90-range-probability'), `Probability with ${FC} on a budget whose first essential line ends after year ${RANGE_END_OFFSET}`, [slots.styledRow(FC, '')], page.locator('main.result'), { rangeForm: await ranged() })
  await captureRuleCharts(page, outDir, 91, 'floorceiling-range', slots.rdFloorCeilingOf(copy.probabilityPlanTitle.toLowerCase()), 'floor-and-ceiling')
}

/** B4's essential line ends after this year of the plan (the drawer's "Through year" counts years from the first). */
const RANGE_END_OFFSET = 8

/**
 * The read of U10's fix round (b9-101), LAST on `floorceiling` because it changes the plan: a fresh load, the Living
 * drawer's lower limit typed as 0 (`94`, not yet saved), saved, then Probability (`95`). With a lower limit of 0 the
 * rule never asks for less than the plan, so fact 2 has no low year to print: it prints the never-below sentence, or,
 * where 1 in 10 futures or more run out, it ends at its count. Which one printed is recorded, never asserted: no
 * shipped seed reaches either form.
 */
async function walkLowerZero(page: Page, outDir: string): Promise<void> {
  const FC = copy.spendStyleFloorCeiling
  await gotoSeedFinal(page, 'floorceiling')
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  const dialog = page.getByRole('dialog', { name: copy.profileKindLiving })
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  const lower = dialog.getByRole('textbox', { name: copy.spendStyleLowerLabel })
  await lower.scrollIntoViewIfNeeded()
  await lower.click()
  await lower.fill('0')
  await lower.press('Tab')
  await page.waitForTimeout(400)
  // U10's second read (chair row 2): what a lower limit of 0 does, under the box (proved since b9-101's section A).
  await captureProved(page, path.join(outDir, '94-lower-zero-drawer'), `The Living drawer with ${FC}’s lower limit typed as 0, not yet saved`, [copy.spendStyleLowerLabel, copy.spendStyleLowerZero], dialog)
  await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  await showPage(page, hashOf('probability'), 'probability')
  await ruleRowsRead(page, 'the lower-limit-0 plan')
  const words = await page.locator('main.result').innerText()
  const self = copy.probabilityPlanTitle.toLowerCase()
  // The lower limit composed from the draft where the reading has no pinned form (U10's second read, chair row 2).
  const lowerAbove = slotHead((m) => slots.probabilityRuleLowerAbove(m, self, '', null, false))
  await captureProved(page, path.join(outDir, '95-lower-zero-probability'), `Probability with ${FC} saved at a lower limit of 0`, [slots.styledRow(FC, ''), lowerAbove], page.locator('main.result'), {
    neverBelow: words.includes(slots.probabilityRuleNeverBelow(FC, self, false)),
    neverBelowWithRunOuts: words.includes(slots.probabilityRuleNeverBelow(FC, self, true)),
  })
  // Settings → Methodology on the same plan (`95a`): the limits line at 0, then the same zero line.
  await showPage(page, hashOf('settings'), 'settings')
  await pickTab(page, copy.settingsTabMethodology)
  await captureProved(page, path.join(outDir, '95a-lower-zero-methodology'), `Settings → Methodology with ${FC} saved at a lower limit of 0`, [copy.settingsSpendRuleName, slots.settingsSpendRuleLowerZero(FC)], page.locator('main.result'))
  // The same plan with its one spending figure lowered (`96`): fewer futures run out, so the worst 1 in 10 is a funded
  // future that never went below the plan, and fact 2 prints the never-below sentence (recorded, never asserted).
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  const spendBox = dialog.getByRole('textbox', { name: copy.spendLabel })
  const was = await spendBox.inputValue()
  await spendBox.click()
  await spendBox.fill(LOWER_ZERO_SPEND)
  await spendBox.press('Tab')
  await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  await showPage(page, hashOf('probability'), 'probability')
  await ruleRowsRead(page, 'the lower-limit-0 plan with lower spending')
  const lowered = await page.locator('main.result').innerText()
  await captureProved(page, path.join(outDir, '96-lower-zero-less-spending-probability'), `Probability with ${FC} at a lower limit of 0 and the spending figure lowered from ${was} to ${LOWER_ZERO_SPEND}`, [slots.styledRow(FC, '')], page.locator('main.result'), {
    neverBelow: lowered.includes(slots.probabilityRuleNeverBelow(FC, self, false)),
    neverBelowWithRunOuts: lowered.includes(slots.probabilityRuleNeverBelow(FC, self, true)),
  })
}

/** The spending figure `walkLowerZero`'s last state saves, in the drawer's own period (the seed's is $6,500 a month). */
const LOWER_ZERO_SPEND = '6,000'

/**
 * `?vault=recbudgetguardrails` (F): the same household as `budgetguardrails` with a saved recommendation. Probability lands
 * on the Recommended half, its own reading with the rule and its ranking's line under it; each Tax Strategies tab; Cash Flows on the
 * recommendation; Comparisons' assets chart and Retirement Details' income comparison with the Recommended side.
 */
async function walkRecommendedRule(page: Page, outDir: string): Promise<void> {
  const G = copy.spendStyleGuardrails
  await showPage(page, hashOf('probability'), 'probability')
  const row = page.locator('[data-half="alternative"] [data-row-kind="rule-scope"]')
  await expect(row, 'the Recommended half carries no line on its ranking').toHaveCount(1, { timeout: 60_000 })
  await ruleRowsRead(page, 'the Recommended half')
  await captureProved(page, path.join(outDir, '10-probability-recommended'), 'Probability on the Recommended half beside your plan', [slots.savedPickRankedWithout(G), slots.styledRow(G, '')], page.locator('main.result'))
  await walkTaxTabs(page, outDir, 50, G, true)
  await showCashFlows(page, copy.probabilityPickRecommended)
  await captureProved(page, path.join(outDir, '51-cash-flows-recommended'), 'Cash Flows on the recommendation', [slots.ruleScopeRecommended(G)], page.locator('main.result'))
  // Your plan holds the same rule, so the line names both sides (U11 round 1, D1; `analysisRuns.ts`).
  const side = slots.analysisStyleBoth(G, 'recommended')
  await showAnalysisChart(page, 'comparisons', copy.cmpChartAssets)
  await captureProved(page, path.join(outDir, '63-comparisons-assets'), `Comparisons, ${copy.cmpChartAssets}, the Recommended side`, [side], page.locator('main.result'))
  await showAnalysisChart(page, 'retirement-details', copy.rdChartIncomeComparison)
  await captureProved(page, path.join(outDir, '64-details-income'), `Retirement Details, ${copy.rdChartIncomeComparison}, the Recommended side`, [side], page.locator('main.result'))
}

/** U10's fix round 2 (D-H4) on `?vault=recbudgetguardrails`, after `walkRecommendedRule`: the record ranked on "Leave more
 *  behind", so every balance beside Recommended says it is counted before the heirs' tax. Comparisons' chart of what each
 *  side holds today (`63a`), and Cash Flows on the recommendation's Accounts, its ending balances (`51a`). */
async function walkRecommendedHeirs(page: Page, outDir: string): Promise<void> {
  const main = page.locator('main.result')
  await showAnalysisChart(page, 'comparisons', copy.cmpChartToday)
  await captureProved(page, path.join(outDir, '63a-comparisons-today'), `Comparisons, ${copy.cmpChartToday}, the Recommended side: the heirs’ note`, [copy.recommendedBeforeHeirsTax], main)
  await showCashFlows(page, copy.probabilityPickRecommended)
  await pickTab(page, copy.cashFlowsTabAccounts)
  await expect(page.locator('[data-table-frame]'), 'Accounts: the table never landed').toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame][data-busy]')).toHaveCount(0, { timeout: FINAL_TIER_MS })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await captureProved(page, path.join(outDir, '51a-cash-flows-recommended-accounts'), 'Cash Flows on the recommendation, Accounts’ ending balances: the heirs’ note', [copy.cashFlowsAccountsEnd, copy.recommendedBeforeHeirsTax], main)
}

/**
 * `?seed=datesavedstale` (G2: build 2's review rounds 2 and 3, `26d4ae7c4`, `197f9bbfa`): the plan's figure for a working
 * year is out of date, so it keeps no left over; a what-if puts spending back to the $84,000 the figure was confirmed at.
 * The tray after Refresh with Apply's note ("Applying this puts your spending figures back at the $84,000…", `20`), then Cash Flows on
 * the what-if, whose year notes give the row's reason: a what-if keeps a left over only where your plan keeps one (`21`).
 */
async function walkLeftOverNotes(page: Page, outDir: string): Promise<void> {
  await showPage(page, hashOf('probability'), 'probability')
  await openTray(page)
  const box = trayOf(page).getByLabel(copy.workbenchRailSpendTotalLabel, { exact: true })
  await box.scrollIntoViewIfNeeded()
  await box.fill(String(LEFT_OVER_SPEND))
  await box.press('Enter')
  await refreshTray(page, 'spending back to $84,000', async () => {
    await expect(page.locator('[data-half="alternative"] [aria-busy="true"]'), 'the what-if never landed').toHaveCount(0, { timeout: 180_000 })
  })
  await expect(trayOf(page).getByRole('button', { name: copy.workbenchRailApply, exact: true }), 'Apply never opened on a landed reading').toHaveAttribute('aria-disabled', 'false', { timeout: 180_000 })
  // At his window the state's own frames pin the page at its top, above the tray (U10's walk, D§8): Refresh's landing is
  // shot where the press left the page (`landed.png`), then the tray's footer brought into view as a reader reaches Apply
  // (`footer.png`, Apply's note in it).
  if (!isPhone(page)) {
    const dir = path.join(outDir, '20-tray-apply-note')
    await captureLanded(page, dir)
    await trayOf(page).locator('[data-tray-foot]').scrollIntoViewIfNeeded()
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(dir, 'footer.png'), scale: 'css' })
  }
  await captureProved(
    page,
    path.join(outDir, '20-tray-apply-note'),
    'The tray after Refresh, spending at $84,000: Apply’s left-over note, naming the figure said yes to (U10’s walk, D-W1)',
    [slots.workbenchRailApplyLeftOverStartsCurrent(LEFT_OVER_SPEND.toLocaleString('en-US'), false, LEFT_OVER_FIGURE)],
    trayOf(page),
  )
  await shutTray(page)
  await showCashFlows(page, copy.probabilityPickNew)
  await captureProved(page, path.join(outDir, '21-cash-flows-whatif-reason'), 'Cash Flows on the what-if: the year notes’ “your plan keeps none” reason', [slots.workbenchRowNotKeptPlanKeepsNone(LEFT_OVER_FIGURE)], page.locator('main.result'))
}

/** G2's what-if: spending back to the figure the working-year cost was confirmed at, and the left over that figure quotes
 *  (the seed's own, `datesavedstale` in `src/ui/devSeeds.ts`). */
const LEFT_OVER_SPEND = 84_000
const LEFT_OVER_FIGURE = '16,985'

// ── Gap 9's U10 fix round 2 (b9-102's walk): the states round 2 changed that no walker pressed, each proved by words cut
// from its own catalog slot (a slot rendered twice, with and without one part, or with marker years), never retyped ──────

/** What `longer` adds to `shorter`: a slot rendered with and without one of its parts, their common start and end cut. */
function addedPart(shorter: string, longer: string): string {
  let head = 0
  while (head < shorter.length && shorter[head] === longer[head]) head++
  let tail = 0
  while (tail < shorter.length - head && shorter[shorter.length - 1 - tail] === longer[longer.length - 1 - tail]) tail++
  return longer.slice(head, longer.length - tail)
}

/** A run's name in a marker render (a control character no catalog word holds). */
const NAME_MARK = String.fromCharCode(1)

/** Section R: the rough market's caption where history's first year lands on a working year (`workbenchRoughWhatWorking`),
 *  rendered with marker years (NaN) and `stops` runs, each stopping after the drop. */
const roughWorking = (working: boolean, stops: number, where: 'tab' | 'page'): string =>
  slots.workbenchRoughWhatWorking({
    startYear: NaN,
    endYear: NaN,
    years: NaN,
    landsOn: NaN,
    working,
    dropYear: NaN,
    dropLandsOn: NaN,
    where,
    stops: Array.from({ length: stops }, () => ({ name: stops > 1 ? NAME_MARK : null, stop: { kind: 'meets' as const, stopYear: NaN, lastOfTwo: false, history: NaN, drop: 'after' as const } })),
  })
/** Its clause where every run shown still works when history's first year lands. */
const ROUGH_STILL_WORKING = addedPart(roughWorking(false, 1, 'tab'), roughWorking(true, 1, 'tab')).replace(/^[\s,]+|[\s,]+$/g, '')
/** One run's stop sentence up to its year (the single form: every run shown stops in one year). */
const ROUGH_STOP_ONE = addedPart(roughWorking(true, 0, 'tab'), roughWorking(true, 1, 'tab')).split('NaN')[0]!.trim()
/** Two stop years' gap line, pointing at the Probability tab (`tab`, Analysis) or along the whole path (`page`). */
const roughGap = (where: 'tab' | 'page'): string => {
  const one = roughWorking(true, 1, where)
  const gap = roughWorking(true, 2, where)
    .split(/(?<=\.) /)
    .find((s) => !s.includes('NaN') && !s.includes(NAME_MARK) && !one.includes(s))
  if (gap === undefined) throw new Error('[walk setup] the rough caption’s two-stop form carries no gap line')
  return gap
}
/** The retiree's caption (every run retired when history's first year lands, today's words): its longest run of words the
 *  working form does not hold. */
const ROUGH_RETIREE = slots
  .workbenchRoughWhat(NaN, NaN, NaN)
  .split('NaN')
  .filter((s) => !roughWorking(true, 1, 'tab').includes(s))
  .map((s) => s.replace(/^[-\s,]+|\s+$/g, ''))
  .sort((a, b) => b.length - a.length)[0]!

/** Section B: a still-working plan's rule charts in the rough market (where history's first year is a working year): the
 *  lead's placement sentence up to its years, the stop year's savings pair, Guardrails' check clause (a starting share
 *  worked out, as every rule seed holds) and the stopgap. */
const ruleRoughWorking = (rule: string): string[] => [
  addedPart(slots.rdRuleStartYear({ year: NaN }, rule, true, { kind: 'style' }), slots.rdRuleStartYear({ year: NaN }, rule, true, { kind: 'style' }, { kind: 'first', dropYear: NaN, meets: NaN })).split('NaN')[0]!.trim(),
  slots.rdRuleStopSavings({ year: NaN }, 'NaN', 'NaN').split('NaN')[1]!.replace(/^[\s,]+/, ''),
  slots.rdRuleStopSavingsCheck(rule, 'NaN', NaN).split('NaN')[0]!.trim(),
  // Stress Test's bars stay at the date without the style, 2035, so the stopgap names that year.
  slots.rdRuleStressStopgap(rule, 'full', { year: 2035 }),
]

/** Section A (A-W4): beside a typed start, this year's own share against the raise's level line, up to its figure. */
const RAISE_NOW = addedPart(
  slots.spendStyleRaiseTriggerHelp('NaN', { percent: 'NaN', line: 'NaN', lineAbout: false, startAbout: false }),
  slots.spendStyleRaiseTriggerHelp('NaN', { percent: 'NaN', line: 'NaN', lineAbout: false, startAbout: false }, { percent: 'NaN', above: true }),
)
  .split('NaN')[0]!
  .trim()

/** A slot's fixed runs between its marker figures (NaN) and its marker name (`NAME_MARK`), trimmed, each 12 characters or
 *  more (a run that short names nothing on its own). */
const fixedRuns = (s: string): string[] =>
  s
    .split('NaN')
    .flatMap((p) => p.split(NAME_MARK))
    .map((p) => p.trim())
    .filter((p) => p.length >= 12)

/** U10's small read, L-H4: under a trigger box beside a typed start on a plan already retired, its own share known, the
 *  scaled multiple "not" the box's. Its first three fixed runs (the lead, the multiple's clause, "not"), the gap's side
 *  left out. */
const typedTrigger = (kind: 'cut' | 'raise'): string[] =>
  fixedRuns(
    slots.spendStyleTriggerTimes(kind, 'NaN', {
      kind: 'typed',
      start: TYPED_START,
      now: 'NaN',
      times: 'NaN',
      about: true,
      same: false,
      gap: { percent: 'NaN', about: true, more: true, side: kind === 'cut' ? 'behind' : 'ahead' },
    }),
  ).slice(0, 3)

/** The same on a still-working plan: the typed share's move in words, in each future (no figure). */
const typedMovesWorking = (kind: 'cut' | 'raise'): string => slots.spendStyleTriggerTimes(kind, 'NaN', { kind: 'moves', start: TYPED_START, working: true })

/** Profile → Expenses → the Living drawer opened, "A share you enter" picked and `share` typed (`TYPED_START` by default),
 *  left unsaved: a caller saves it or cancels. */
async function openDrawerTypedStart(page: Page, share: string = TYPED_START): Promise<Locator> {
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  const dialog = await openLivingDrawer(page)
  await typeLivingStart(dialog, share)
  return dialog
}

/** The starting share `walkLostFuture` types (a percent): high enough that the rule spends its savings in the steady future
 *  while the plan as entered lasts (the held look's and `ruleChartView.test.ts`' planted household). */
const LOST_START = '8'

/**
 * The year after a run-out (b9-110, U8's walk), LAST on `budgetguardrails`: the lost future no shipped seed reaches. A fresh
 * load, the Living drawer's starting share typed at `LOST_START`, the skip left on, saved. Probability's facts (`86`), then
 * the Guardrails pair in the steady future (`87`), where the rule's money runs out while the plan as entered lasts: the
 * key figure carries what each side's later years add up to and the plan's last year on each side, and the line after it
 * both totals "in all" with each side's savings. Then the rough one (`88`), where both run out: the one line of what each
 * side paid, closing on the last year "either way" (the key figure's council, 2026-12-16, and U8's review).
 */
async function walkLostFuture(page: Page, outDir: string): Promise<void> {
  const G = copy.spendStyleGuardrails
  const self = copy.probabilityPlanTitle.toLowerCase()
  await gotoSeedFinal(page, 'budgetguardrails')
  const dialog = await openDrawerTypedStart(page, LOST_START)
  await expect(dialog.getByRole('checkbox', { name: copy.spendStyleSkipLabel }), 'the skip is not on as seeded').toBeChecked()
  await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  await showPage(page, hashOf('probability'), 'probability')
  await ruleRowsRead(page, 'the lost-future plan')
  // Half or more of the futures read at fact 1's age have run out here, so fact 1 gives no share and points at fact 3 (the
  // form no shipped seed prints): its words after the last count.
  const noShare = slots.probabilityRuleFactDriftRanOut('', '', true, 'NaN', self, true, true).split('NaN')[1]!.replace(/^[,\s]+/, '')
  await captureProved(
    page,
    path.join(outDir, '86-lost-probability'),
    `Probability on the plan saved with a typed starting share of ${LOST_START}%, the skip on: its rule facts`,
    [slots.styledRow(G, ''), noShare, copy.probabilityRuleAfterRunOutHead],
    page.locator('main.result'),
  )
  const lead = fixedRuns(slots.rdRuleTypedStart(LOST_START, NaN, self, 'NaN', 'NaN', 'between')).slice(0, 3)
  const about = { kind: 'about', fig: 'NaN' } as const
  // In 2049, the plan's last year, one of the two is living: the figure is the plan's for one person. No year from a
  // run-out on prints under that one or leaves nothing on this household, so the close gives no lowest figure and no reason;
  // its plan has living spending in every year, and its medical card is filled.
  const entered = { fig: 'NaN', self, alone: true }
  const quiet = { low: null, none: false, noneFrom: null }
  const later = [
    ...fixedRuns(slots.rdRuleTotal(G, 'NaN', NaN, NaN, 'NaN', { from: NaN, through: NaN, fig: 'NaN', ruleFig: about, outNothing: false, planNothing: null, medicalBlank: false, facts: quiet, last: { rule: about, entered } })),
    ...fixedRuns(slots.rdRuleInAll(G, NaN, NaN, 'NaN', 'NaN', NaN, about)),
  ]
  const bothOut = fixedRuns(slots.rdRuleTotalBothOut(G, NaN, NaN, 'NaN', 'NaN', NaN, about, about, { rule: about, enteredPaid: about, entered }, true, { medicalBlank: false, planNothing: null, rule: quiet, entered: quiet }))
  await captureRuleCharts(page, outDir, 87, 'guardrails-lost', slots.rdGuardrailsOf(self), 'guardrails', lead, bothOut, later)
}

/** `lower:<key>`'s typed starting shares (a percent), each measured to lower the printed count (b9-111, 2,000 futures): the
 *  walked household (7 of 10 to 4, the typical future far under the plan), one whose plan is more than covered (better than
 *  9 in 10 to 9 of 10, the typical future about three and a half times the plan), and one whose count drops one step while most of
 *  the futures that last spend under the plan (6 of 10 to 5). */
const LOWER_START: Readonly<Record<string, string>> = { budgetguardrails: '8', healthss: '8', healthgap: '7' }
/** A `lower:` key and its share: `healthss` (its own in `LOWER_START`), `healthss-6` (another share typed), or a key with
 *  no share at all (`dateshort`: Guardrails at its defaults; `dateguardrails`: the seed's own style as it opens;
 *  `budgetguardrails-seeded`: a `LOWER_START` seed as it ships, no share typed). */
const lowerOf = (key: string): { seed: string; share: string | undefined } => {
  const seeded = /^(.+)-seeded$/.exec(key)
  if (seeded !== null) return { seed: seeded[1]!, share: undefined }
  const typed = /^(.+)-(\d+)$/.exec(key)
  return typed === null ? { seed: key, share: LOWER_START[key] } : { seed: typed[1]!, share: typed[2]! }
}

/** A seed loaded to its final answer at the walk's own budget (a styled date seed's final search runs past
 *  `FINAL_TIER_MS`, which `gotoSeedFinal` waits). */
async function gotoSeedSettled(page: Page, key: string): Promise<void> {
  await page.goto(`/?seed=${key}`)
  await expect(page.locator(SETTLED_RESULT), `?seed=${key}: the final answer never landed`).toBeAttached({ timeout: SEED_FINAL_MS })
  await settleLayout(page)
}

/** A still-working what-if's half landed: busy and fading gone, a reading drawn. */
async function workingHalfLanded(page: Page): Promise<void> {
  const half = page.locator('[data-half="alternative"]')
  await half.locator('[aria-busy="true"], .opacity-40').first().waitFor({ state: 'attached', timeout: 15_000 }).catch(() => {})
  await expect(half.locator('[aria-busy="true"]'), 'the what-if never landed').toHaveCount(0, { timeout: 300_000 })
  await expect(half.locator('.opacity-40'), 'the what-if half still fades').toHaveCount(0, { timeout: 300_000 })
  // Rendered words only: a ring's held rows keep every form the row can take, "Loading…" among them, hidden for height.
  await expect(half, 'the what-if half drew no reading').not.toContainText(copy.probabilityLoading, { timeout: 300_000, useInnerText: true })
}

/**
 * `lower:<key>`: the plan read with its style (saved on Guardrails where the seed holds none, or at a typed share), then
 * Snapshot, Probability, Confidence, Comparisons, Savings, Retirement Details on its first chart and on the rule's own, and
 * Cash Flows. A measured lower count (`LOWER_START`'s own share, retired) proves the lower lead's words; any other reading
 * proves the style's name on each page and records what the lead says (`lead.json`), since the state it lands in is
 * what the read is for. A still-working plan adds Odds by stop year, Goals' stop tile and Health Care, then two what-ifs
 * through the tray: the other style (the RIVAL STYLE line), then its own style back with the stop year a year later
 * (STOP LEVER's pair, on Probability and Cash Flows, the paired file saved beside it).
 */
async function walkLowerCount(page: Page, target: string, outDir: string): Promise<void> {
  const self = copy.probabilityPlanTitle.toLowerCase()
  const { seed: key, share } = lowerOf(target)
  const own = seedRule(key)
  const style: RuleStyle = own ?? 'guardrails'
  const G = RULE_NAME[style]
  const retired = isRetired(key)
  const measuredLower = retired && share !== undefined && LOWER_START[key] === share
  if (own !== undefined && own !== 'guardrails' && share !== undefined) throw new Error(`lower:${target}: a typed share is a Guardrails setting, and ${key} holds ${G}`)
  if (own === undefined || share !== undefined) {
    await gotoSeedSettled(page, key)
    await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
    const dialog = await openLivingDrawer(page)
    if (own === undefined) {
      await pickLivingGuardrails(dialog)
      // A plan with no budget is asked what can’t be cut: six tenths of its spending, as the measurement held.
      const draft = DEV_SEEDS[key as keyof typeof DEV_SEEDS] as { annualSpendingReal?: number; budget?: unknown }
      if (draft.budget === undefined) await answerLivingHold(dialog, 0.6 * draft.annualSpendingReal!)
    }
    if (share !== undefined) await typeLivingStart(dialog, share)
    await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  } else await gotoSeedSettled(page, key)
  // A still-working answer's rule date lands with the final tier; the block's provisional mark is the last to clear.
  if (!retired) await expect(page.locator('[data-rule-date-provisional]'), `lower:${target}: the rule’s date is still provisional`).toHaveCount(0, { timeout: SEED_FINAL_MS })

  if (!measuredLower) {
    await walkStyledReading(page, target, outDir, style, retired)
    return
  }

  const main = page.locator('main.result')
  const leads: Record<string, unknown> = {}
  /** The lead as drawn, and how many lines it and its held form take. */
  const readLead = async (at: string): Promise<string> => {
    const read = await page.locator('[data-intro-lead]').evaluate((p) => {
      const lines = (el: Element): number => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))
      const [shown, held] = [...p.children]
      return { words: (shown as HTMLElement).innerText, lines: lines(shown!), heldLines: held === undefined ? null : lines(held), where: document.querySelector('[data-intro-where]')?.textContent ?? '' }
    })
    leads[at] = read
    return read.words
  }
  // The grade and the counts are the engine's: the walk proves the lead's fixed words, then that its counts are there.
  const reads = leadReads(G)
  const elsewhere = slots.probabilityRuleSpendingWhere(G, 'elsewhere')
  await showPage(page, hashOf('snapshot'), 'snapshot')
  await captureProved(page, path.join(outDir, 'lower-1-snapshot'), `Snapshot on a plan whose count ${G} lowers`, [`With your ${G}, the money lasts in`, slots.ruleScopeSnapshot(G, 'unpriced')], main)
  await showPage(page, hashOf('probability'), 'probability')
  await ruleRowsRead(page, 'the lower-count plan')
  await captureProved(page, path.join(outDir, 'lower-2-probability'), 'Probability on the same plan: the lead’s two counts over the ring and its first row', [reads, slots.styledSpendingUnderRing(G, 'right'), slots.styledRow(G, '')], main)
  expect(await readLead('probability'), 'the lead gives the count with the style, then the one without it or how many more run out').toMatch(
    /^[A-Z][a-z ]+ with your Guardrails: the money lasts in \d of 10 futures\. (?:Without it, in (?:\d of 10|better than 9 in 10)|About \d+ in 100 more run out of money than without it|A few more run out of money than without it, fewer than 1 in 100)\.$/,
  )
  await pickTab(page, copy.analysisSavingsTab)
  await expect(page.locator('main.result [aria-busy="true"]')).toHaveCount(0, { timeout: PAGE_RUNS_MS })
  await captureProved(page, path.join(outDir, 'lower-3-savings'), 'Analysis → Savings: the lead and its pointer', [reads, elsewhere], main)
  await readLead('savings')
  await pickTab(page, copy.retirementDetailsTab)
  await expect(page.locator('main.result [aria-busy="true"]')).toHaveCount(0, { timeout: PAGE_RUNS_MS })
  await captureProved(page, path.join(outDir, 'lower-4-details'), 'Analysis → Retirement Details on its first chart: the lead and its pointer', [reads, elsewhere], main)
  await readLead('retirement-details')
  await showAnalysisChart(page, 'retirement-details', slots.rdGuardrailsOf(self))
  await settleLayout(page)
  await captureProved(page, path.join(outDir, 'lower-5-details-rule'), 'Analysis → Retirement Details on the rule’s own charts', [reads, elsewhere], main)
  await readLead('rule-chart')
  await showCashFlows(page, copy.probabilityPlanTitle)
  await captureProved(page, path.join(outDir, 'lower-6-cash-flows'), 'Cash Flows: the pinned lead with the rule’s count over a table drawn without it', [reads, scopeReadTableLine(G)], page.locator('body'))
  fs.writeFileSync(path.join(outDir, 'lead.json'), JSON.stringify(leads, null, 2))
  console.log(`[caddie] lower:${key} ${JSON.stringify(leads)}`)
}

/** The lead as drawn on the page (its shown form), with the "where" line beside the tabs; '' where a page draws none. */
async function leadOf(page: Page): Promise<{ words: string; where: string }> {
  const lead = page.locator('[data-intro-lead]')
  if ((await lead.count()) === 0) return { words: '', where: '' }
  return lead.first().evaluate((p) => ({ words: ((p.children[0] ?? p) as HTMLElement).innerText, where: document.querySelector('[data-intro-where]')?.textContent ?? '' }))
}

/**
 * The general half of `lower:`, for any reading with a style (the headline build's U11): each page that gives the headline,
 * its price or a figure beside it, proved by the style's name and captured as it lands; the words each lead printed go to
 * `lead.json`. Numbered in user order (`lower-1` to `lower-9`), so a panel bundle copies them as they stand. All retired, the
 * style turned off through the tray (`lower-8`, where a what-if can read "More than covered" beside "Well on track").
 */
async function walkStyledReading(page: Page, target: string, outDir: string, style: RuleStyle, retired: boolean): Promise<void> {
  const G = RULE_NAME[style]
  const self = copy.probabilityPlanTitle.toLowerCase()
  const main = page.locator('main.result')
  const leads: Record<string, { words: string; where: string }> = {}
  const shot = async (state: string, what: string, at: string) => {
    leads[at] = await leadOf(page)
    await captureProved(page, path.join(outDir, state), `${target}: ${what}`, [G], main)
  }
  const busyGone = () => expect(page.locator('main.result [aria-busy="true"]'), `${target}: a part of the page stayed busy`).toHaveCount(0, { timeout: PAGE_RUNS_MS })

  await showPage(page, hashOf('snapshot'), 'snapshot')
  await shot('lower-1-snapshot', 'Snapshot, the ring card read with the style', 'snapshot')
  await showPage(page, hashOf('probability'), 'probability')
  if (retired) await ruleRowsRead(page, target)
  await shot('lower-2-probability', 'Probability: the lead, the rings and their rows', 'probability')
  if (!retired) {
    await page.locator('main.result').getByRole('button', { name: copy.probabilityChartRings }).click()
    await page.getByRole('menuitemradio', { name: copy.probabilityChartOdds }).click({ timeout: 15_000 })
    await expect(page.locator('[data-chart="odds"] .highcharts-series-group'), `${target}: the odds chart never drew`).toBeAttached({ timeout: 30_000 })
    await page.mouse.move(1, 1)
    await page.waitForTimeout(800)
    await captureProved(page, path.join(outDir, 'lower-2a-probability-odds'), `${target}: Odds by stop year`, [copy.probabilityChartOdds], main)
    await page.locator('main.result').getByRole('button', { name: copy.probabilityChartOdds }).click()
    await page.getByRole('menuitemradio', { name: copy.probabilityChartRings }).click({ timeout: 15_000 })
    await expect(page.locator('[data-ring-half="compared"]'), 'the rings never drew').toBeVisible({ timeout: 30_000 })
  }
  for (const [n, screen] of [['3', 'confidence'], ['4', 'comparisons'], ['5', 'analysis-savings']] as const) {
    await showPage(page, hashOf(screen), screen)
    await busyGone()
    await shot(`lower-${n}-${screen}`, `Analysis → ${screen}, the lead over its first chart`, screen)
  }
  // Stress Test's Baseline, the count without the style (U3's "keeps your plan without Guardrails at 7 of 10").
  await showPage(page, hashOf('stress-test'), 'stress-test')
  await busyGone()
  await captureProved(page, path.join(outDir, 'lower-5a-stress-test'), `${target}: Stress Test, Baseline read without the style`, [G], main, undefined, true)
  await showPage(page, hashOf('retirement-details'), 'retirement-details')
  await busyGone()
  await shot('lower-6-details', 'Retirement Details on its first chart', 'retirement-details')
  const ruleChart = (await ruleChartItems(page)).find((t) => t.endsWith(self))
  if (ruleChart !== undefined) {
    await showAnalysisChart(page, 'retirement-details', ruleChart)
    await settleLayout(page)
    await shot('lower-6a-details-rule', `Retirement Details on “${ruleChart}”, the steady future`, 'rule-chart')
  } else console.log(`[caddie] ${target}: Retirement Details offers no rule chart on your plan`)
  await showCashFlows(page, copy.workbenchRailPlanLabel)
  leads['cash-flows'] = await leadOf(page)
  await captureProved(page, path.join(outDir, 'lower-7-cash-flows'), `${target}: Cash Flows, the pinned answer over the year table`, [G], page.locator('body'))
  if (retired) {
    // The ruling's last question: a what-if with the style off reads its own top word ("More than covered" where it is
    // over-funded) beside your plan's "Well on track". Your plan with the style off, through the tray (`lower-8`).
    await showPage(page, hashOf('probability'), 'probability')
    await openTray(page)
    if ((await trayOf(page).locator('[data-tray-row="spending-style"]').count()) > 0) {
      await pickTrayStyle(page, copy.spendStyleNone)
      await refreshTray(page, `${target}: the style off`, () => workingHalfLanded(page))
      await captureProved(page, path.join(outDir, 'lower-8-tray-style-off'), `${target}: the tray after Refresh, the style off`, [copy.spendStyleNone], trayOf(page))
      await shutTray(page)
      leads['style-off'] = await leadOf(page)
      await captureProved(page, path.join(outDir, 'lower-8a-probability-style-off'), `${target}: Probability, your plan with ${G} beside the same plan without it`, [G], main)
    } else console.log(`[caddie] ${target}: the tray offers no Retirement spending row`)
  } else {
    await showPage(page, hashOf('profile-blueprint'), 'profile-blueprint')
    await pickTab(page, copy.shellPageGoals)
    await captureProved(page, path.join(outDir, 'lower-7a-goals'), `${target}: Blueprint → Goals, the stop tile`, [G], main)
    await showPage(page, hashOf('health-care'), 'health-care')
    await busyGone()
    await captureProved(page, path.join(outDir, 'lower-7b-health-care'), `${target}: Health Care, its still-working view`, [G], main)
    await walkWorkingLevers(page, target, outDir, style, leads)
  }
  fs.writeFileSync(path.join(outDir, 'lead.json'), JSON.stringify(leads, null, 2))
  console.log(`[caddie] lower:${target} ${JSON.stringify(leads)}`)
}

/**
 * A still-working styled plan's two what-ifs through the tray (U11): the other style tried (`lower-8`, the RIVAL STYLE line
 * in the difference cell), then the plan's own style back with the stop year a year later, or a year earlier where the plan
 * already stops in the window's last year (`lower-9`, STOP LEVER's pair: the
 * tray, Probability, and Cash Flows' "Your plan beside the what-if" with its file). A plan the tray offers no other
 * style is walked to the stop year alone.
 */
async function walkWorkingLevers(page: Page, target: string, outDir: string, style: RuleStyle, leads: Record<string, { words: string; where: string }>): Promise<void> {
  const G = RULE_NAME[style]
  const other = RULE_NAME[OTHER_RULE[style]]
  const main = page.locator('main.result')
  await showPage(page, hashOf('probability'), 'probability')
  await openTray(page)
  const styleRow = trayOf(page).locator('[data-tray-row="spending-style"]')
  if ((await styleRow.count()) > 0) {
    await pickTrayStyle(page, other)
    await refreshTray(page, `${target}: ${other} tried`, () => workingHalfLanded(page))
    await captureProved(page, path.join(outDir, 'lower-8-tray-rival'), `${target}: the tray after Refresh, ${other} tried`, [other], trayOf(page))
    await shutTray(page)
    leads['rival'] = await leadOf(page)
    await captureProved(page, path.join(outDir, 'lower-8a-probability-rival'), `${target}: Probability, your plan on ${G} beside a what-if on ${other}`, [other], main)
    await openTray(page)
    await pickTrayStyle(page, G)
  } else console.log(`[caddie] ${target}: the tray offers no Retirement spending row`)
  // The row's window is its slider's own range (the tray refuses a year outside it, `workbenchRailRefusedStopWindow`, and
  // holds Refresh on the refusal). A plan whose date is this year sits on the window's first year (`dateloan-4`,
  // `datencguardrails`: 2026); one with no date inside the window sits on its last (`dateshort`, `dateborder-6`: 2036,
  // "the window's last year"), where a year later is refused, so that plan's what-if stops a year earlier.
  const stopRow = trayOf(page).locator('[data-tray-row="stop-year"]')
  const stop = stopRow.locator('input[inputmode="numeric"]')
  const range = stopRow.locator('input[type="range"]')
  await stop.scrollIntoViewIfNeeded()
  const was = Number(await stop.inputValue())
  const first = Number(await range.getAttribute('min'))
  const last = Number(await range.getAttribute('max'))
  expect(first, '[walk setup] the stop year window opens this year or later').toBeGreaterThanOrEqual(SEED_BUILD_YEAR)
  expect(last, '[walk setup] the stop year window holds more than one year').toBeGreaterThan(first)
  expect(was, '[walk setup] the stop year reads a year inside its window').toBeGreaterThanOrEqual(first)
  expect(was, '[walk setup] the stop year reads a year inside its window').toBeLessThanOrEqual(last)
  const to = was < last ? was + 1 : was - 1
  const moved = to > was ? 'a year later' : 'a year earlier (your plan stops in the window’s last year)'
  await stop.fill(String(to))
  await stop.press('Enter')
  await refreshTray(page, `${target}: the stop year ${moved}`, () => workingHalfLanded(page))
  await stopRow.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, 'lower-9-tray-stop-year'), `${target}: the tray after Refresh, the stop year moved from ${was} to ${to}`, [copy.workbenchRailApply], trayOf(page), { stopYear: { plan: was, whatIf: to } })
  await shutTray(page)
  leads['stop-lever'] = await leadOf(page)
  await captureProved(page, path.join(outDir, 'lower-9a-probability-stop-year'), `${target}: Probability, the stop year ${moved} beside your plan`, [G], main)
  await showCashFlows(page, copy.cashFlowsPickPaired)
  const paired = path.join(outDir, 'lower-9b-cash-flows-paired')
  await captureProved(page, paired, `${target}: Cash Flows, your plan beside the stop-year what-if (its file saved beside it)`, [copy.cashFlowsPickPaired], page.locator('body'))
  await saveCashFlowsCsv(page, paired)
}

/** The open drawer shut by Cancel, its changes dropped. */
async function cancelDrawer(page: Page, dialog: Locator): Promise<void> {
  await dialog.getByRole('button', { name: copy.profileDrawerCancel, exact: true }).click()
  const drop = page.getByRole('button', { name: copy.profileUnsavedDrop, exact: true })
  await page.waitForTimeout(400)
  if (await drop.isVisible()) await drop.click()
  await expect(page.getByRole('dialog'), 'the drawer never closed').toHaveCount(0, { timeout: 10_000 })
}

/**
 * U10's small read (L-H4) on a still-working plan (`datencguardrails`), never saved (`58a`): a typed starting share, its
 * cut and raise lines in words ("The 5% you chose moves this line in each future: …"), the cut group at the drawer's top.
 */
async function walkWorkingTypedStart(page: Page, outDir: string): Promise<void> {
  const dialog = await openDrawerTypedStart(page)
  await dialog.locator('[data-spend-style-group="cut"]').evaluate((n) => n.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '58a-drawer-living-typed-start-unsaved'), `A starting share of ${TYPED_START}% typed in the drawer on a still-working plan, not saved: the cut and raise lines in words`, [copy.spendStyleStartOwnLabel, typedMovesWorking('cut'), typedMovesWorking('raise')], dialog)
  await cancelDrawer(page, dialog)
}

/**
 * U10's small read (P-H2) on a plan with no style (`budget`), LAST because it changes the plan: a fresh load, the Living
 * drawer's first line ("Through year") ended after year `RANGE_END_OFFSET`, saved; then Probability (`90`), whose room line
 * names the line that ends inside the first year's spend. The line it names is recorded (`observed`).
 */
async function walkLineEndsNoStyle(page: Page, outDir: string): Promise<void> {
  await gotoSeedFinal(page, 'budget')
  await showPage(page, hashOf('profile-expenses'), 'profile-expenses')
  await page.locator('main.result [data-profile-card="living"]').click()
  const dialog = page.getByRole('dialog', { name: copy.profileKindLiving })
  await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
  await unfoldLine(dialog.locator('[data-budget-line]').first())
  const through = dialog.getByRole('textbox', { name: copy.budgetWindowThroughLabel }).first()
  await through.scrollIntoViewIfNeeded()
  await through.click()
  await through.fill(String(RANGE_END_OFFSET))
  await through.press('Tab')
  await saveLivingDrawer(page, dialog, SEED_FINAL_MS)
  await showPage(page, hashOf('probability'), 'probability')
  const main = page.locator('main.result')
  const ends = fixedRuns(slots.verdictFirstYearEnds(NAME_MARK, 'NaN', NaN, 0))
  await proveWords(main, ends, '90-line-ends-probability')
  const roomLine = (await main.innerText()).split('\n').find((l) => l.includes(ends[ends.length - 1]!)) ?? null
  await captureProved(page, path.join(outDir, '90-line-ends-probability'), `Probability with no style on a budget whose first line ends after year ${RANGE_END_OFFSET}: the room line names it`, ends, main, { roomLine })
}

/**
 * Section A's drawer states no walker pressed, on `budgetguardrails`' level budget, never saved (`58a`–`58c`): a typed
 * starting share (the raise's level line with this year's own share beside it; the trigger gaps gone), the skip turned off
 * (its off help), then Floor and Ceiling chosen with its lower limit typed as 0 (the zero line). Closed by Cancel, the
 * changes dropped.
 */
async function walkLivingDrawerUnsaved(page: Page, outDir: string): Promise<void> {
  const dialog = await openDrawerTypedStart(page)
  await dialog.locator('[data-choice-group="guardrails-start"]').evaluate((n) => n.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '58a-drawer-living-typed-start-unsaved'), `A starting share of ${TYPED_START}% typed in the drawer, not saved`, [copy.spendStyleStartOwnLabel, RAISE_NOW], dialog)
  // U10's small read (L-H4): the typed start's own cut and raise lines under the trigger boxes, which sit above the start
  // group, so `58a`'s frame never shows them: the same sitting, the cut group at the drawer's top.
  await dialog.locator('[data-spend-style-group="cut"]').evaluate((n) => n.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '58a1-drawer-living-typed-start-triggers-unsaved'), `A starting share of ${TYPED_START}% typed in the drawer, not saved: the cut and raise lines it moves`, [...typedTrigger('cut'), ...typedTrigger('raise')], dialog)
  const skip = dialog.getByRole('checkbox', { name: copy.spendStyleSkipLabel })
  await skip.scrollIntoViewIfNeeded()
  await skip.click()
  await expect(skip, 'the skip never turned off').not.toBeChecked()
  await skip.evaluate((n) => n.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '58b-drawer-living-skip-off-unsaved'), 'The skip for inflation turned off in the drawer, not saved', [copy.spendStyleSkipLabel, copy.spendStyleSkipOffHelp], dialog)
  await dialog.locator('[data-choice-group="living-style"] label[data-choice="floor-and-ceiling"]').click()
  await expect(dialog.locator('[data-spend-style-settings="floor-and-ceiling"]'), 'Floor and Ceiling chosen drew no settings').toBeVisible()
  const lower = dialog.getByRole('textbox', { name: copy.spendStyleLowerLabel })
  await lower.scrollIntoViewIfNeeded()
  await lower.click()
  await lower.fill('0')
  await lower.press('Tab')
  await dialog.locator('[data-spend-style-settings="floor-and-ceiling"]').evaluate((n) => n.scrollIntoView({ block: 'start' }))
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '58c-drawer-living-floor-and-ceiling-zero-unsaved'), `${copy.spendStyleFloorCeiling} chosen on the level budget, its lower limit typed as 0, not saved`, [copy.spendStyleLowerLabel, copy.spendStyleLowerZero], dialog)
  await dialog.getByRole('button', { name: copy.profileDrawerCancel, exact: true }).click()
  const drop = page.getByRole('button', { name: copy.profileUnsavedDrop, exact: true })
  await page.waitForTimeout(400)
  if (await drop.isVisible()) await drop.click()
  await expect(page.getByRole('dialog'), 'the drawer never closed').toHaveCount(0, { timeout: 10_000 })
}

/** Cash Flows' Maps tab, its year drawn (the flow, its tiles or its words). */
async function showMaps(page: Page): Promise<void> {
  await pickTab(page, copy.cashFlowsTabMaps)
  await expect(page.locator('[data-chart="maps-flow"] .highcharts-node, [data-maps-tiles], [data-maps-words]').first(), 'Maps never drew its year').toBeAttached({ timeout: 90_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await settleLayout(page)
}

/** Cash Flows' own market select set to `label` where it is not already, its table landed again. */
async function pickCashFlowsMarket(page: Page, label: string): Promise<void> {
  const select = page.locator('[data-cash-flows-controls]').getByRole('combobox', { name: copy.workbenchViewLegend })
  if ((await select.innerText()).trim() !== label) {
    await select.click()
    await page.getByRole('option', { name: label, exact: true }).click({ timeout: 15_000 })
    await expect(page.getByRole('listbox')).toHaveCount(0)
  }
  await expect(page.locator('[data-table-frame]'), `Cash Flows (${label}): the table never landed`).toBeVisible({ timeout: FINAL_TIER_MS })
  await expect(page.locator('[data-table-frame][data-busy]')).toHaveCount(0, { timeout: FINAL_TIER_MS })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/** A comparing tab's charts in its title menu's order, each by its place there (a pair's two sides can share a chart's
 *  words), the rule charts left out (`captureRuleCharts` reads them); the title alone where the tab offers no menu. */
async function analysisCharts(page: Page): Promise<Array<{ readonly at: number; readonly label: string }>> {
  const menu = page.locator('[data-analysis-panel] h2 button')
  if ((await menu.count()) === 0) return [{ at: -1, label: (await page.locator('[data-analysis-panel] h2').first().innerText()).trim() }]
  await menu.click()
  await expect(page.getByRole('menuitemradio').first(), 'the chart menu never opened').toBeVisible({ timeout: 10_000 })
  const items = (await page.getByRole('menuitemradio').allInnerTexts()).map((t) => t.trim())
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menuitemradio')).toHaveCount(0)
  const rules = [slots.rdGuardrailsOf(''), slots.rdFloorCeilingOf('')]
  return items.map((label, at) => ({ at, label })).filter((c) => !rules.some((h) => c.label.startsWith(h)))
}

/** That chart picked by its place in the menu (where it is not the one shown), its runs settled. */
async function pickChartAt(page: Page, chart: { readonly at: number; readonly label: string }): Promise<void> {
  if (chart.at >= 0) {
    await page.locator('[data-analysis-panel] h2 button').click()
    const item = page.getByRole('menuitemradio').nth(chart.at)
    await expect(item, 'the chart menu never opened').toBeVisible({ timeout: 10_000 })
    if ((await item.getAttribute('aria-checked')) === 'true') await page.keyboard.press('Escape')
    else await item.click()
    await expect(page.getByRole('menuitemradio')).toHaveCount(0)
  }
  await analysisSettled(page, chart.label)
}

/** The rough market's caption owed on each page of a rough walk: the Analysis tabs, Cash Flows' Summary and Maps on your
 *  plan, and, on a pair, Cash Flows' "Your plan beside the what-if". */
interface RoughWalk {
  readonly comparisons: readonly string[]
  readonly savings: readonly string[]
  readonly details: readonly string[]
  readonly plan: readonly string[]
  readonly paired?: readonly string[]
}

/** The tabs a rough walk reads, in the tab strip's order (`70`–`72`). */
const ROUGH_TABS = [
  { screen: 'comparisons', slug: 'comparisons' },
  { screen: 'analysis-savings', slug: 'savings' },
  { screen: 'retirement-details', slug: 'details' },
] as const

/**
 * Section R (b9-102's walk): the rough market on a still-working plan, where history's first year lands on a working
 * year. Each chart of Comparisons, Savings and Retirement Details in the rough market (`70`–`72`, numbered by the chart's
 * place in its menu), then Cash Flows' Summary on your plan with its CSV (`73`), Maps (`74`) and, on a pair, "Your plan
 * beside the what-if" (`75`) and the what-if alone (`76`), each with its CSV. A chart whose body draws words alone (no
 * chart) proves only its market and records which caption words it shows (`observed`). The market pick lives in the shell, not the plan, so a walker that
 * runs after this one reloads the seed first (`walkSpendingRule`'s provisional load does).
 */
async function walkRoughMarket(page: Page, outDir: string, w: RoughWalk): Promise<void> {
  const main = page.locator('main.result')
  const flat = (s: string) => s.replace(/\s+/g, ' ')
  for (const [n, tab] of ROUGH_TABS.entries()) {
    await showPage(page, hashOf(tab.screen), tab.screen)
    await pickFuture(page, copy.workbenchViewRough)
    const owed = w[tab.slug]
    for (const [i, chart] of (await analysisCharts(page)).entries()) {
      await pickChartAt(page, chart)
      await page.evaluate(() => window.scrollTo(0, 0))
      await settleLayout(page)
      const wordsOnly = (await page.locator('[data-analysis-body] [data-chart]').count()) === 0
      const text = flat(await main.innerText())
      const observed = { chart: chart.label, wordsOnly, captionWordsShown: owed.filter((x) => text.includes(flat(x))) }
      if (wordsOnly && observed.captionWordsShown.length < owed.length) console.log(`[caddie] ${tab.slug} “${chart.label}” draws words alone and shows ${observed.captionWordsShown.length} of ${owed.length} caption words`)
      await captureProved(
        page,
        path.join(outDir, `${70 + n}-rough-${tab.slug}-${i + 1}-${slugify(chart.label)}`),
        `Retirement → Analysis, “${chart.label}”, in the rough market (section R’s caption)`,
        [copy.workbenchViewRough, ...(wordsOnly ? [] : owed)],
        main,
        observed,
      )
    }
  }
  const withCsv = async (state: string, what: string, words: readonly string[]) => {
    const dir = path.join(outDir, state)
    await captureProved(page, dir, what, [copy.workbenchViewRough, ...words], main)
    const csv = await saveCashFlowsCsv(page, dir)
    writeProof(dir, { what, words: [copy.workbenchViewRough, ...words], asserted: true, csv: 'cash-flows.csv', csvWords: words })
    for (const x of words) expect(flat(csv), `${state}: the CSV never carries “${x}”`).toContain(flat(x))
  }
  await showCashFlows(page, copy.workbenchRailPlanLabel)
  await pickCashFlowsMarket(page, copy.workbenchViewRough)
  await withCsv('73-rough-cash-flows', 'Cash Flows’ Summary on your plan in the rough market, its CSV saved beside it', w.plan)
  await showMaps(page)
  await captureProved(page, path.join(outDir, '74-rough-maps'), 'Cash Flows → Maps on your plan in the rough market', [copy.workbenchViewRough, ...w.plan], main)
  if (w.paired === undefined) return
  await showCashFlows(page, copy.cashFlowsPickPaired)
  await pickCashFlowsMarket(page, copy.workbenchViewRough)
  await withCsv('75-rough-cash-flows-paired', 'Cash Flows, your plan beside the what-if, in the rough market, its CSV saved beside it', w.paired)
  // The what-if picked alone: the single form at its own stop year (section R's item 5).
  await showCashFlows(page, copy.probabilityPickNew)
  await pickCashFlowsMarket(page, copy.workbenchViewRough)
  await withCsv('76-rough-cash-flows-whatif', 'Cash Flows on the what-if alone, in the rough market, its CSV saved beside it', w.plan)
}

/** A still-working plan with one stop year (no what-if, or one at the same stop): the single form everywhere. */
const ROUGH_SINGLE: RoughWalk = {
  comparisons: [ROUGH_STILL_WORKING, ROUGH_STOP_ONE],
  savings: [ROUGH_STILL_WORKING, ROUGH_STOP_ONE],
  details: [ROUGH_STILL_WORKING, ROUGH_STOP_ONE],
  plan: [ROUGH_STILL_WORKING, ROUGH_STOP_ONE],
}

/** `?seed=date` (D-W11, then section R): Maps in the steady market, where the unanswered left over names its question's
 *  place on the year shown (`69`), then the rough walk. */
async function walkDateMarkets(page: Page, outDir: string): Promise<void> {
  await showCashFlows(page, copy.workbenchRailPlanLabel)
  await showMaps(page)
  await captureProved(page, path.join(outDir, '69-maps-steady'), 'Cash Flows → Maps in the steady market: the left over’s note names where its question is (D-W11)', [slots.workbenchRowNotKeptAskedWhere()], page.locator('main.result'))
  await walkRoughMarket(page, outDir, ROUGH_SINGLE)
}

/**
 * `?seed=dip` (section R's two stop years): the tray's stop year moved two years later and Refresh (`68`, the tray after
 * it), so your plan and the what-if stop in different years, then the rough walk: the pair form on Comparisons and
 * Retirement Details, each side's own single form on Savings, the single form on Cash Flows on your plan, and the pair
 * form, your plan first, on "Your plan beside the what-if".
 */
async function walkStopYearPair(page: Page, outDir: string): Promise<void> {
  await showPage(page, hashOf('probability'), 'probability')
  await openTray(page)
  const stop = trayOf(page).locator('[data-tray-row="stop-year"] input[inputmode="numeric"]')
  await stop.scrollIntoViewIfNeeded()
  const was = Number(await stop.inputValue())
  expect(was, '[walk setup] the stop year reads').toBeGreaterThan(SEED_BUILD_YEAR)
  await stop.fill(String(was + 2))
  await stop.press('Enter')
  await refreshTray(page, 'the stop year two years later', async () => {
    await expect(page.locator('[data-half="alternative"] [aria-busy="true"]'), 'the what-if never landed').toHaveCount(0, { timeout: 180_000 })
  })
  await trayOf(page).locator('[data-tray-row="stop-year"]').scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  await captureProved(page, path.join(outDir, '68-tray-stop-year-later'), `The tray after Refresh, the stop year moved from ${was} to ${was + 2}`, [copy.workbenchRailApply], trayOf(page), { stopYear: { plan: was, whatIf: Number(await stop.inputValue()) } })
  await shutTray(page)
  const pair = [ROUGH_STILL_WORKING, roughGap('tab')]
  await walkRoughMarket(page, outDir, {
    comparisons: pair,
    savings: [ROUGH_STILL_WORKING, ROUGH_STOP_ONE],
    details: pair,
    plan: [ROUGH_STILL_WORKING, ROUGH_STOP_ONE],
    paired: [ROUGH_STILL_WORKING, roughGap('page')],
  })
}

/** `solve:surplus` past its Winner card (section R, R-7): Tax Strategies → Comparison in the rough market, its pair chart
 *  (`comparison-rough`) and its withdrawal stacks (`comparison-rough-withdrawals`), each with the caption among its notes:
 *  Tax Strategies runs on the all-retired route alone, so its words are today's. */
async function walkTaxComparisonRough(page: Page, outDir: string): Promise<void> {
  const main = page.locator('main.result')
  await pickTab(page, copy.taxStratTabComparison)
  await expect(page.locator('[data-chart="tax-pair"] .highcharts-series-group'), 'the Comparison chart never drew').toBeAttached({ timeout: 120_000 })
  const market = page.locator('[data-comparison]').getByRole('combobox', { name: copy.taxStratMarketLabel })
  await market.click()
  await page.getByRole('option', { name: copy.workbenchViewRough, exact: true }).click({ timeout: 15_000 })
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(page.locator('[data-chart="tax-pair"] .highcharts-series-group'), 'the rough Comparison chart never drew').toBeAttached({ timeout: 120_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await captureProved(page, path.join(outDir, 'comparison-rough'), 'Tax Strategies → Comparison in the rough market, the caption among its notes', [copy.workbenchViewRough, ROUGH_RETIREE], main)
  await page.getByRole('button', { name: copy.taxStratChartAssets }).click()
  await page.getByRole('menuitemradio', { name: copy.taxStratChartWithdrawals, exact: true }).click({ timeout: 15_000 })
  await expect(page.locator('[data-chart="tax-stack-plan"] .highcharts-series-group'), 'the withdrawal stacks never drew').toBeAttached({ timeout: 60_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
  await captureProved(page, path.join(outDir, 'comparison-rough-withdrawals'), 'Tax Strategies → Comparison’s withdrawal stacks in the rough market', [copy.workbenchViewRough, ROUGH_RETIREE], main)
}

/** A seed's own extra states, walked after its pages (drawers, drills and tabs a page walk never opens). */
const SEED_EXTRAS: Readonly<Record<string, (page: Page, outDir: string) => Promise<void>>> = {
  // Gap 9's U7: the styled plans' Probability on both routes, and the style-only pair on the comparing tabs. The retired
  // route: Floor and Ceiling beside a Guardrails what-if (both sides hold a rule), a budget on Guardrails as it opens,
  // and a plan with no style beside a Guardrails what-if (the one-row form). The date route: a Guardrails plan beside a
  // what-if that keeps pace with inflation, and the household whose Medicare notes move under the halves. Then U10's
  // pre-walk of U8 and U9 on each (`walkBudgetGuardrails` and the four `…Extras` walkers above).
  floorceiling: async (page, outDir) => {
    await walkSpendingRule(page, outDir, 'floorceiling', { route: 'retired', styled: true, pick: copy.spendStyleGuardrails, tabs: 'all' })
    await walkFloorCeilingExtras(page, outDir)
    await walkLowerZero(page, outDir)
  },
  budgetguardrails: async (page, outDir) => {
    await walkSpendingRule(page, outDir, 'budgetguardrails', { route: 'retired', styled: true })
    await walkBudgetGuardrails(page, outDir)
    await walkRangeForm(page, outDir)
    // The year after a run-out (b9-110), LAST: a typed start high enough that the rule loses the steady future.
    await walkLostFuture(page, outDir)
  },
  budget: async (page, outDir) => {
    await walkSpendingRule(page, outDir, 'budget', { route: 'retired', styled: false, pick: copy.spendStyleGuardrails, tabs: 'brief' })
    await walkBudgetExtras(page, outDir)
    // U10's small read (b9-103, P-H2), LAST: the room line naming a line that ends, on a plan with no style.
    await walkLineEndsNoStyle(page, outDir)
  },
  // U10's fix round 2 (b9-102) FIRST, on the walk's own load: the rough market's caption (`70`–`74`), then the Living drawer
  // (`54`–`58`) and Settings → Methodology (`59`–`60`) on a still-working budget plan. `walkSpendingRule`'s provisional
  // load then starts U7's states afresh, the market back on steady.
  dateguardrails: async (page, outDir) => {
    await walkRoughMarket(page, outDir, ROUGH_SINGLE)
    await walkLivingDrawer(page, outDir, 'dateguardrails', 'guardrails', true)
    await walkMethodology(page, outDir, 'guardrails')
    await walkSpendingRule(page, outDir, 'dateguardrails', { route: 'date', styled: true, provisional: true, odds: true, pick: copy.spendStyleNone, tabs: 'all' })
    await walkDateGuardrailsExtras(page, outDir)
  },
  datencguardrails: async (page, outDir) => {
    await walkSpendingRule(page, outDir, 'datencguardrails', { route: 'date', styled: true, odds: true, seam: true })
    await walkDateNcExtras(page, outDir)
    // U10's fix round 2 (b9-102): the drawer and Settings on a still-working plan with one spending figure.
    await walkLivingDrawer(page, outDir, 'datencguardrails', 'guardrails', false)
    // U10's small read (b9-103, L-H4): a typed start on a still-working plan, in words.
    await walkWorkingTypedStart(page, outDir)
    await walkMethodology(page, outDir, 'guardrails')
  },
  // U10's fix round 2 (b9-102), section R: the rough market's caption with two stop years.
  dip: walkStopYearPair,
  // Build 2's review rounds 2 and 3 (`26d4ae7c4`, `197f9bbfa`): Apply's left-over note and the "your plan keeps none" reason.
  datesavedstale: walkLeftOverNotes,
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
  // The yearly yield build's U6: the narrowed working-year question, and Cash Flows' yield line. Then U10's fix round 2
  // (b9-102): Maps' left-over note (D-W11) and the rough market's caption (section R).
  date: async (page, outDir) => {
    await walkWorkInvest(page, outDir)
    await walkDateMarkets(page, outDir)
  },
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

/** `CADDIE_NO_EXTRAS=1`: a seed walk captures its home, pages and standing line's drawer and skips its `SEED_EXTRAS` (the
 *  other half of a full walk split in two, for a styled date seed whose whole walk runs past one sitting: run this, then
 *  `CADDIE_EXTRAS_ONLY=1`, into the same `CADDIE_RUN`). */
const NO_EXTRAS = process.env.CADDIE_NO_EXTRAS === '1'

/** `CADDIE_PAGES=stress-test,…` (a comma list of shell screens): a seed walk captures only those pages, each settled
 *  (`page-<screen>`) and then with its Action Items tray open where it has one (`page-<screen>-tray`), skipping the home,
 *  every other page, the extras and the standing line's drawer (a pre-walk of one page; the engine-stresses plan's U7). */
const PAGES_ONLY = process.env.CADDIE_PAGES?.split(',').map((s) => s.trim()).filter((s) => s !== '')

/**
 * The page's Action Items tray opened and captured (the sheet on the phone), then shut; a page with no tray is skipped.
 * At his window (U10's walk, D§8: the bundle read neither the tray's footer nor Refresh's landing, since `captureState`
 * pins the page at its top and the opened tray sits below the fold there): the window where the handle's press left the
 * page is shot first (`landed.png`, the tray brought into view with its footer at the window's foot), and then Refresh is
 * pressed and its landing captured as a state of its own (`<dir>-refresh`: its `landed.png` where the press left the
 * page, then the state), the run left to land before the tray shuts.
 */
async function captureTrayOpen(page: Page, dir: string): Promise<void> {
  const handle = page.getByRole('button', { name: copy.trayHandle, exact: true })
  if ((await handle.count()) === 0) return
  const phone = (page.viewportSize()?.width ?? 0) < 768
  const id = await handle.getAttribute('aria-controls')
  await handle.click()
  const tray = phone ? page.getByRole('dialog', { name: copy.trayHandle }) : page.locator(`#${id}`)
  await expect(tray, 'the tray never opened').toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  if (!phone) await captureLanded(page, dir)
  await captureState(page, dir)
  const refresh = tray.locator('[data-tray-refresh]')
  if (!phone && (await refresh.count()) > 0) {
    await refresh.scrollIntoViewIfNeeded()
    await refresh.click()
    await page.waitForTimeout(600)
    await captureLanded(page, `${dir}-refresh`)
    await captureState(page, `${dir}-refresh`)
    await expect(page.locator('main.result [aria-busy="true"]'), 'the Refresh’s run never landed').toHaveCount(0, { timeout: 600_000 })
  }
  if (phone) await page.keyboard.press('Escape')
  else if ((await tray.count()) > 0) await handle.click()
  await expect(tray, 'the tray never shut').toHaveCount(0, { timeout: 10_000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)
}

/**
 * On a styled seed, the words each page of the page walk is owed (R23's line where the page draws your plan's own run
 * without the style; on the five Analysis tabs the lead's count or date with the style, and its price), written as an
 * unasserted proof: the page walk captures each
 * page as it settles, and the presence check reads the bundle against these words. Null on a seed with no style.
 */
function pageWords(key: string): ((screen: string, dir: string) => void) | null {
  const style = seedRule(key)
  if (style === undefined) return null
  const rule = RULE_NAME[style]
  const retired = isRetired(key)
  const lead = retired ? leadReads(rule) : dateReads(rule)
  const tab = [lead, retired ? LESS_SPENDING : COSTS_SPENDING]
  const owed: Readonly<Record<string, readonly string[]>> = {
    snapshot: [retired ? `With your ${rule}, the money lasts in` : lead, COSTS_SPENDING, slots.ruleScopeSnapshot(rule, 'priced')],
    probability: tab,
    confidence: tab,
    comparisons: tab,
    'analysis-savings': tab,
    'retirement-details': tab,
    // Still working where the style puts the answer's date elsewhere, the page's own line says no bar tests your date with
    // your style, so R23's line is its scope alone; elsewhere its reason too. The words both forms open on.
    'stress-test': [retired ? scopePlanLine(rule) : slots.ruleScopePlanAlone(rule, 'full').slice(0, -1)],
    // A household that already claims sees the settled view, whose figures are benefits no rule moves: no line there
    // (U10's walk, D-W5), its first line instead.
    'social-security': claimStrategies(DEV_SEEDS[key as keyof typeof DEV_SEEDS]).kind === 'all-claimed' ? [copy.claimsNoChoiceLeft] : [scopePlanLine(rule)],
    'health-care': [scopePlanLine(rule)],
    'cash-flows': [lead, COSTS_SPENDING, scopeReadTableLine(rule)],
  }
  return (screen, dir) => writeProof(dir, { what: `The page walk: ${screen}`, words: owed[screen] ?? [], asserted: false })
}

/** `seed:<key>`: the home, every shell page in the route table's order, the seed's own extras, then the standing line's drawer. */
async function walkSeed(page: Page, key: string, outDir: string): Promise<void> {
  if (EXTRAS_ONLY && SEED_EXTRAS[key] === undefined) throw new Error(`CADDIE_EXTRAS_ONLY=1, but seed:${key} has no SEED_EXTRAS row`)
  if (EXTRAS_ONLY && NO_EXTRAS) throw new Error('CADDIE_EXTRAS_ONLY=1 and CADDIE_NO_EXTRAS=1 walk nothing between them')
  const unknown = (PAGES_ONLY ?? []).filter((s) => !ROUTE_ROWS.some((r) => r.screen === s))
  if (unknown.length > 0) throw new Error(`CADDIE_PAGES names no shell screen: ${unknown.join(', ')}`)
  await page.goto(`/?seed=${key}`)
  await expect(page.locator(SETTLED_RESULT), `?seed=${key}: the final answer never landed`).toBeAttached({ timeout: SEED_FINAL_MS })
  await settleLayout(page)
  await expect(page.locator('main.result[data-shell-screen="snapshot"]'), `?seed=${key}: the answer never landed on the home`).toBeAttached()
  // Cash Flows' page saves its Download file beside it (U10's fix round 2, D-W2: every seed's file closes on the page's
  // own lines).
  const csvBeside = async (screen: string, dir: string) => {
    if (screen === 'cash-flows') await saveCashFlowsCsv(page, dir)
  }
  if (PAGES_ONLY !== undefined) {
    for (const row of ROUTE_ROWS) {
      if (!PAGES_ONLY.includes(row.screen)) continue
      await showPage(page, routeHash(routeOf(row)), row.screen)
      await captureState(page, path.join(outDir, `page-${row.screen}`))
      await csvBeside(row.screen, path.join(outDir, `page-${row.screen}`))
      await captureTrayOpen(page, path.join(outDir, `page-${row.screen}-tray`))
    }
    return
  }
  if (!EXTRAS_ONLY) {
    const owed = pageWords(key)
    await showPage(page, '#/dashboard/snapshot', 'snapshot')
    owed?.('snapshot', path.join(outDir, 'landing'))
    await captureState(page, path.join(outDir, 'landing'))
    for (const row of ROUTE_ROWS) {
      if (row.screen === 'snapshot') continue
      await showPage(page, routeHash(routeOf(row)), row.screen)
      owed?.(row.screen, path.join(outDir, `page-${row.screen}`))
      await captureState(page, path.join(outDir, `page-${row.screen}`))
      await csvBeside(row.screen, path.join(outDir, `page-${row.screen}`))
    }
  }
  if (!NO_EXTRAS) await SEED_EXTRAS[key]?.(page, outDir)
  if (EXTRAS_ONLY) return
  await showPage(page, '#/dashboard/snapshot', 'snapshot')
  await walkStandingDoor(page, outDir)
}

/** A vault plant's own extra states, walked after its home and door (keyed like `SEED_EXTRAS`). */
const VAULT_EXTRAS: Readonly<Record<string, (page: Page, outDir: string) => Promise<void>>> = {
  // Gap 9's U9 (U10's pre-walk): `budgetguardrails` with a saved recommendation, the Recommended side on every reader; then
  // U10's fix round 2 (D-H4): the heirs' note beside its balances.
  recbudgetguardrails: async (page, outDir) => {
    await walkRecommendedRule(page, outDir)
    await walkRecommendedHeirs(page, outDir)
  },
}

/** How much longer than its default a target's test may run for its extras: about three times each one's measured time
 *  on the b9-99 walk (Dell XPS; extras alone, the slower size): `budgetguardrails` 2.0 min, `floorceiling` 1.0,
 *  `budget` 0.6, `dateguardrails` 6.8, `datencguardrails` 1.5, `datesavedstale` 0.9, the vault's arc and extras 0.7. */
const EXTRAS_MS: Readonly<Record<string, number>> = {
  'seed:budgetguardrails': 6 * 60_000,
  'seed:floorceiling': 3 * 60_000,
  'seed:budget': 2 * 60_000,
  'seed:dateguardrails': 20 * 60_000,
  'seed:datencguardrails': 5 * 60_000,
  'seed:datesavedstale': 3 * 60_000,
  'vault:recbudgetguardrails': 3 * 60_000,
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
  await VAULT_EXTRAS[key]?.(page, outDir)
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
  await expect(goal, `solve:${key}: Tax Strategies offers no goal to pick`).toBeVisible({ timeout: 30_000 })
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
  const committed = await winner.isVisible()
  await captureState(page, path.join(outDir, committed ? 'committed' : 'after-find'))
  if (committed) await SOLVE_EXTRAS[key]?.(page, outDir)
}

/** A solve household's own states past its Winner card (keyed like `SEED_EXTRAS`): the tabs that fill in only once a Find
 *  has run. */
const SOLVE_EXTRAS: Readonly<Record<string, (page: Page, outDir: string) => Promise<void>>> = {
  // U10's fix round 2 (b9-102), section R: Comparison in the rough market, its caption among the notes.
  surplus: walkTaxComparisonRough,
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
    // U10's fix round 2 (A-H4): the Expenses step's Living card opens the same drawer, keeps pace with inflation chosen,
    // with the run-out line under the three choices; shut unchanged.
    if (step === 'expenses') {
      await page.locator('[data-profile-card="living"]').click()
      const dialog = page.getByRole('dialog', { name: copy.profileKindLiving })
      await expect(dialog, 'the Living card opened no drawer').toBeVisible({ timeout: 30_000 })
      await page.waitForTimeout(600)
      await unfoldStyle(dialog)
      await dialog.locator('[data-spend-style]').evaluate((n) => n.scrollIntoView({ block: 'start' }))
      await page.waitForTimeout(300)
      await captureProved(page, path.join(outDir, 'setup-expenses-drawer-living'), 'The Expenses step’s Retirement expenses drawer at its spending style, keeps pace chosen', [copy.spendStyleLegend, copy.spendStyleNone, copy.spendStyleNoneRunOut], dialog)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog'), 'the drawer never closed').toHaveCount(0, { timeout: 10_000 })
    }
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
  await expect(dialog.getByRole('group', { name: copy.workInvestmentQuestion }), 'the investment card opened no drawer').toBeVisible({ timeout: 30_000 })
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

/** `CADDIE_VIEWPORTS=real` (or `phone`, or both comma-listed): the sizes walked; default both. */
const VIEWPORTS_ON = (process.env.CADDIE_VIEWPORTS ?? 'real,phone').split(',').map((s) => s.trim())
const unknownSize = VIEWPORTS_ON.filter((n) => !VIEWPORTS.some((v) => v.name === n))
if (unknownSize.length > 0) throw new Error(`CADDIE_VIEWPORTS names no size: ${unknownSize.join(', ')} (real, phone)`)

/** Every text a live region receives, in order, kept in the tab's sessionStorage so a fresh load mid-walk keeps what came
 *  before (`spoken.json`): what a screen reader hears, the headline's spoken string among it. */
async function recordSpoken(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const KEY = '__caddieSpoken'
    const seen = new WeakMap<Element, string>()
    const read = () => {
      for (const el of document.querySelectorAll('[aria-live]')) {
        const text = (el.textContent ?? '').trim()
        if (text === '' || seen.get(el) === text) continue
        seen.set(el, text)
        const heard = JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as Array<{ at: string; text: string }>
        heard.push({ at: location.hash, text })
        sessionStorage.setItem(KEY, JSON.stringify(heard))
      }
    }
    new MutationObserver(read).observe(document, { subtree: true, childList: true, characterData: true })
  })
}

for (const target of TARGETS) {
  const targetSlug = `${target.kind}-${target.key}`
  for (const v of VIEWPORTS.filter((vp) => VIEWPORTS_ON.includes(vp.name))) {
    test.describe(`caddie walk — ${target.kind}:${target.key} at ${v.name.toUpperCase()} (${v.viewport.width}×${v.viewport.height} @ ${v.dpr}dpr)`, () => {
      test.use({ viewport: v.viewport, deviceScaleFactor: v.dpr, hasTouch: v.touch, isMobile: v.touch })
      test('walk', async ({ page }) => {
        // A seed walk visits every page (each waits out its own runs); a solve adds the full-precision pooled solve; a
        // `lower:` walk may wait out two final answers (the seed's, then the saved style's) and two what-ifs.
        // A seed or vault with heavy extras (gap 9's U10 walk) adds its measured room (`EXTRAS_MS`); `CADDIE_TEST_MS` overrides.
        const base = target.kind === 'solve' ? SOLVE_TEST_MS : target.kind === 'seed' ? SEED_FINAL_MS + 20 * 60_000 : target.kind === 'lower' ? 2 * SEED_FINAL_MS + 25 * 60_000 : FINAL_TIER_MS + 180_000
        test.setTimeout(Number(process.env.CADDIE_TEST_MS ?? base + (EXTRAS_MS[`${target.kind}:${target.key}`] ?? 0)))
        const consoleLog = hookConsole(page)
        // The harness's pinned clock freezes every Highcharts redraw at its first frame, so a chart redrawn after new data
        // keeps its old shape under its new labels (the tray walk's what-if bar drew ~$635k as tall as ~$1.2mm, while a
        // live browser drew 57 px against 111 px). Reduced motion, set before the first page builds a chart, draws each
        // redraw at once; the final frame is the same with motion on or off (`docs/landmines.md`, the pinned page clock).
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await recordSpoken(page)
        const outDir = path.join(OUT_ROOT, targetSlug, v.name)
        if (target.kind === 'vault') await walkVaultReturn(page, target.key, outDir)
        else if (target.kind === 'intake') await (target.key === 'working' ? walkIntakeWorking(page, outDir) : walkIntakeNew(page, outDir))
        else if (target.kind === 'solve') await walkSolve(page, target.key, outDir)
        else if (target.kind === 'calibration') await walkCalibration(page, target.key, outDir)
        else if (target.kind === 'lower') await walkLowerCount(page, target.key, outDir)
        else await walkSeed(page, target.key, outDir)
        // A walk split in two (`CADDIE_NO_EXTRAS`, then `CADDIE_EXTRAS_ONLY`) keeps each half's console apart.
        const consoleFile = target.kind !== 'seed' ? 'console.json' : EXTRAS_ONLY ? 'console-extras.json' : NO_EXTRAS ? 'console-pages.json' : 'console.json'
        fs.writeFileSync(path.join(outDir, consoleFile), JSON.stringify(consoleLog, null, 2))
        const spoken = await page.evaluate(() => sessionStorage.getItem('__caddieSpoken')).catch(() => null)
        fs.writeFileSync(path.join(outDir, consoleFile.replace('console', 'spoken')), JSON.stringify(spoken === null ? [] : JSON.parse(spoken), null, 2))
        console.log(`caddie bundle → ${outDir}`)
      })
    })
  }
}
