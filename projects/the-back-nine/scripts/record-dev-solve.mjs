/* global process, console, fetch, location, setTimeout */
// Records the real solve behind `?vault=recbudgetguardrails` and rewrites `src/ui/devSeedsRecordedSolve.ts` whole.
//
// HOW: the app's own solve path, as a person takes it. A dev server, `?seed=budgetguardrails` at his laptop window, its
// final answer, Tax → Tax Strategies, "Leave more behind" (the goal the record plants rank on), "Find the best strategy",
// then the Winner card: the engine worker pool's full-precision solve (16,000 futures), the very run a Keep would mint.
// The committed payload is read off the app's store in the page and kept to the fields the saved record keeps (the
// winner's levers, the grade, the two verdict flags, the goal, the solver version), the ranking's ids (so a test can show
// the winner is the solver's first), the gesture's no-dollar register, and the run's fingerprint as a SHA-256 digest (the
// fingerprint itself is about 12,700 characters of the household's inputs; the digest lets a test prove the plant's
// household is still the one that was solved). No figure the run computed is kept: no dollars, odds or scores (the number
// in a candidate's id is its yearly Roth conversion, a lever), and not the named driver.
//
// Usage, from the project folder, alone (a second heavy process halves the cores the pool sees):
//     node scripts/record-dev-solve.mjs [probe.json]
// The optional argument writes everything read (the Winner card's words, the named driver, the real mint's record) to
// that file, for a report. About a minute on a 20-thread laptop; it gives up after 20 minutes.
import { spawn, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const SEED = 'budgetguardrails'
const GOAL = 'leave-more'
const PORT = 5219
const FIXTURE = join(ROOT, 'src/ui/devSeedsRecordedSolve.ts')
const probeOut = process.argv[2]
const { chromium } = createRequire(join(ROOT, 'package.json'))('@playwright/test')

// --bypass-lock: Vite 8.4 refuses a second dev server on one project, and this one runs beside an open `pnpm dev`.
const server = spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort', '--bypass-lock', '--host', '127.0.0.1'], {
  cwd: ROOT,
  stdio: ['ignore', 'ignore', 'inherit'],
})
const stopServer = () => {
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
    else server.kill('SIGTERM')
  } catch {
    // already gone
  }
}

let failed = false
let browser
try {
  let up = false
  for (let i = 0; i < 120 && !up; i++) {
    try {
      up = (await fetch(`http://127.0.0.1:${PORT}/`)).ok
    } catch {
      // not yet listening
    }
    if (!up) await new Promise((r) => setTimeout(r, 500))
  }
  if (!up) throw new Error(`the dev server never answered on port ${PORT}`)
  browser = await chromium.launch()
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 731 }, reducedMotion: 'reduce', serviceWorkers: 'block' })).newPage()
  page.on('pageerror', (e) => console.error(`page error: ${e.message}`))
  page.setDefaultTimeout(120_000)
  await page.goto(`http://127.0.0.1:${PORT}/?seed=${SEED}`)
  await page.locator('main.result[data-answer-tier="final"]:not([data-answer-refiguring])').waitFor({ state: 'attached', timeout: 600_000 })
  await page.evaluate(() => {
    location.hash = '#/tax/strategies'
  })
  await page.locator('main.result[data-shell-screen="tax-strategies"]').waitFor({ state: 'attached' })
  const words = await page.evaluate(async () => {
    const { copy } = await import('/src/ui/copy.ts')
    return { goal: copy.goalLeaveMoreLabel, find: copy.taxStratFind }
  })
  // The radio's name carries its gloss after the label, so it is matched by the label alone.
  await page.getByRole('radio', { name: words.goal }).check()
  const started = Date.now()
  await page.getByRole('button', { name: words.find, exact: true }).click()
  await page.locator('[data-winner], [data-notice]').first().waitFor({ state: 'visible', timeout: 20 * 60_000 })
  const solveSeconds = Math.round((Date.now() - started) / 1000)
  const card = (await page.locator('[data-winner], [data-notice]').first().innerText()).split('\n').map((l) => l.trim()).filter(Boolean)
  const read = await page.evaluate(async (goal) => {
    const { appModel } = await import('/src/ui/appModel.ts')
    const { recommendationView } = await import('/src/ui/recommendationView.ts')
    const { mintSavedRecommendation } = await import('/src/store/savedRecommendationMint.ts')
    const s = appModel.getSnapshot()
    const solve = s.solve
    if (solve.kind !== 'committed' || solve.payload.kind !== 'recommended') {
      return { refused: `the solve did not commit a recommendation: ${solve.kind}${solve.kind === 'committed' ? `/${solve.payload.kind}` : ''}` }
    }
    const p = solve.payload
    if (p.goal !== goal) return { refused: `the solve ranked for ${p.goal}, not ${goal}` }
    const view = recommendationView(solve)
    if (view.kind !== 'recommended') return { refused: `the view is ${view.kind}, not recommended` }
    // The register the Keep gesture copies onto the record (strategiesView's `keep`, `view.mode === 'no-change'`).
    const noDollarRegister = view.mode === 'no-change'
    const minted = mintSavedRecommendation(p, solve.fingerprint, noDollarRegister, Math.floor(Date.now() / 86_400_000))
    if (!minted.ok) return { refused: `the real mint refused the run: ${minted.detail}` }
    const w = p.winner
    return {
      fingerprint: solve.fingerprint,
      buildYear: s.draft.startCalendarYear,
      fixture: {
        goal: p.goal,
        solverCodeVersion: p.solverCodeVersion,
        rankedIds: p.rankedIds,
        winner: { id: w.id, policy: w.policy, ...(w.drawdownOrder !== undefined ? { drawdownOrder: w.drawdownOrder } : {}), conversion: w.conversion },
        ...(p.grade !== undefined ? { grade: { grade: p.grade.grade, subTenthCollapse: p.grade.subTenthCollapse } } : {}),
        noChange: p.noChange,
        surplusRegime: p.surplusRegime,
        noDollarRegister,
      },
      notKept: {
        namedDriver: p.namedDriver,
        gradeUnavailable: p.gradeUnavailable ?? null,
        runnerUp: p.runnerUp === undefined ? null : { id: p.runnerUp.id, policy: p.runnerUp.policy },
        noActionBaseline: { id: p.noActionBaseline.id, policy: p.noActionBaseline.policy },
        heirBracket: p.heirBracket ?? null,
        seedA: p.seedA,
        draftHeirBracket: s.draft.heirBracket ?? null,
        mode: view.mode,
        grade: view.grade ?? null,
      },
      realMint: { goal: minted.record.goal, solverCodeVersion: minted.record.solverCodeVersion, action: minted.record.action, verdict: minted.record.verdict },
    }
  }, GOAL)
  if ('refused' in read) throw new Error(read.refused)
  const fingerprintSha256 = createHash('sha256').update(read.fingerprint).digest('hex')
  const fixture = { household: SEED, buildYear: read.buildYear, ...read.fixture, fingerprintSha256 }
  const today = new Date().toISOString().slice(0, 10)
  const body = [
    '/**',
    ' * THE RECORDED SOLVE behind `?vault=recbudgetguardrails` (`doctorRecordedSolveHolds`, `src/ui/devSeeds.ts`). GENERATED:',
    ' * never edit it by hand; re-record it.',
    ' *',
    ` * HOW IT WAS MADE (${today}, solver version ${fixture.solverCodeVersion}): \`node scripts/record-dev-solve.mjs\` ran one real full-precision`,
    ' * solve of the `budgetguardrails` household on "Leave more behind" through the app\'s own solve path: the dev server\'s',
    ' * `?seed=budgetguardrails`, Tax → Tax Strategies, the goal, Find, the engine worker pool, the Winner card. It kept the',
    ' * fields the saved record keeps (the winner\'s levers, the grade, the two verdict flags, the goal, the solver version),',
    ' * the ranking\'s ids best first, the no-dollar register the Keep gesture copies, and a SHA-256 digest of the run\'s',
    ' * fingerprint. No figure the run computed is kept (no dollars, odds or scores; the number in a candidate\'s id is its',
    ' * yearly Roth conversion, a lever), and neither is its named driver: a saved record keeps none of them.',
    ' *',
    ' * RE-RECORD when `src/ui/__tests__/devSeedsRecordedSolve.test.ts` says the solver version, the household\'s run or the',
    ' * gate\'s year moved (a solver version bump, any change to what `budgetguardrails` asks the solver, or the first pricing',
    ' * row of a new year: `buildYear` is the year the browser\'s seeds were built in). From the project folder, alone,',
    ' * nothing heavy beside it (about a minute on a 20-thread laptop):',
    ' *     node scripts/record-dev-solve.mjs',
    ' * It rewrites this file whole.',
    ' */',
    `export const BUDGET_GUARDRAILS_SOLVE = ${JSON.stringify(fixture, null, 2)} as const`,
    '',
  ].join('\n')
  writeFileSync(FIXTURE, body)
  const report = { solveSeconds, card, fingerprintLength: read.fingerprint.length, fixture, notKept: read.notKept, realMint: read.realMint }
  if (probeOut !== undefined) writeFileSync(resolve(probeOut), JSON.stringify(report, null, 1))
  console.log(`recorded ${SEED} on ${GOAL} in ${solveSeconds} s: winner ${fixture.winner.id}, grade ${fixture.grade?.grade ?? 'withheld'}, solver version ${fixture.solverCodeVersion}`)
  console.log(`wrote ${FIXTURE}`)
} catch (e) {
  failed = true
  console.error(`record-dev-solve failed: ${e instanceof Error ? e.message : String(e)}`)
} finally {
  await browser?.close()
  stopServer()
}
process.exit(failed ? 1 : 0)
