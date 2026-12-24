import { defineConfig } from '@playwright/test'

/**
 * The real-browser VERTICAL-FIT gate (`verify:fit`) — council-mandated (2026-07-08,
 * wf_a2d93977-960): the one-frame fit law (`--laptop-fit-height`, theme.css since RC21) is enforced by a
 * REAL-BROWSER height assertion, never a token-sum (vertical fit is reflow-dominated — line wraps,
 * door wrap-count, the survivor face — which no layout-less arithmetic can see).
 *
 * A SEPARATE harness from playwright.config.ts (the CSP gate), deliberately:
 *  - the fit spec drives the DEV-only `?seed=` routes (src/ui/devSeeds.ts), which are DCE'd out of
 *    dist/ — the dist harness structurally cannot reach them, so this config boots `pnpm dev`;
 *  - the CSP gate must keep reading the BUILT artifact with the real vercel.json headers — mixing
 *    the two harnesses would couple "is the layout right" to "is dist fresh" (insight 057's
 *    stale-artifact trap) and boot both servers for either gate.
 * playwright.config.ts carries the mirror `testIgnore` so neither harness runs the other's specs.
 *
 * Port 4190: dedicated — never 5173 (Briggsy's own dev server may hold it) and never 4180/4181 (the
 * CSP harness's enforced/control pair). A server already answering on it stops the run
 * (`reuseExistingServer: false`), whichever copy it belongs to.
 *
 * Not in tsconfig.json's `include`, so `tsc --noEmit` skips it; Playwright compiles it itself.
 */
export default defineConfig({
  testDir: './e2e',
  // The chart TEXT gate (e2e/chart-text.spec.ts, 2026-09-05) rides this harness: like the fit law it
  // needs the dev-only `?seed=` routes and a real browser's layout — and riding `verify:fit` is what
  // makes it CI-enforced (a gate wired into no workflow is not a gate).
  // The phone intake FOLD gate (e2e/intake-fold.spec.ts, 2026-09-08) rode it until Act 6 · RC14 deleted the walk: its laws
  // (each step at its own top, an editor naming itself and taking focus, the step nav yielding) are the first-run
  // stepper's arms in e2e/rc-screens.spec.ts.
  // Act 6's screens (e2e/rc-screens.spec.ts, from RC2): each clone unit's fit arms, on the dev-only `?seed=` routes.
  // `e2e/vertical-fit.spec.ts` left at Act 6 · RC21: its last arms (the pay check's standing line and its unlock gate)
  // moved whole to rc-screens.spec.ts.
  testMatch: ['**/chart-text.spec.ts', '**/rc-screens.spec.ts'],
  fullyParallel: true,
  // The date seeds are CPU-BOUND: a 16k-path final across two arms takes ~60 s alone, and the two
  // MEASURING specs render one's final 57 times (re-counted 2026-11-05 against the current specs:
  // chart-text 25 — datemixed + datesplit + atceiling on each of its six arms, four standalone date
  // renders, the two ?vault=datestale arms and the reduced-motion reload — and vertical-fit 32: dip ·
  // date65 · datenc, dip on the phone and at both 24 px widths, the ?vault=datestale and
  // ?vault=datearrived returns, the pay check's datecoststale ×4 and dateshort ×2, its two unlock
  // lines (?vault=wyclock and ?vault=datecoststale, which the 2026-10-30 count missed), the h2
  // cure's six datecoststale gesture arms, and build 2's ten: datesaved's walk step, its panel seat,
  // datesavedmoved's Result and the coordinate tap on "All of it" over `date`, each at both sizes,
  // and the ?vault=datesavedmoved and ?vault=datesavedstale unlock lines; its computing-frame probe
  // loads dip but never waits for the final; the walk's pay-check arms in that count left with the walk at RC14).
  // Playwright's default (50% of logical cores) is 10 workers on a 20-thread
  // laptop — ten concurrent solves saturate the cores and stretch a 60 s final past the tier wait
  // (measured 2026-09-05: the datesplit arms timed out only once the chart-text spec grew to 18 date
  // renders). Locally, cap to the solve's real cost; CI (the pinned ubuntu-26.04, 4 vCPU → 2 workers)
  // is left at the default, where contention never arose.
  workers: process.env.CI ? undefined : '30%',
  forbidOnly: !!process.env.CI, // a stray test.only fails CI rather than silently narrowing the gate
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  // Each spec waits for the FINAL engine tier (provisional tags gone) before measuring — the
  // 16k-path final across two-arm seeds is slow on CI hardware, and one test here renders a date
  // seed TWICE (the reduced-motion reload of `datemixed`; the two reader's-font comparisons also reload,
  // but the cheaper `retired` spine seed — re-counted 2026-09-08), so the per-test budget holds two
  // finals (reviewSurface FINAL_TIER_MS) plus the measurement.
  timeout: 180_000,
  use: {
    baseURL: 'http://127.0.0.1:4190', // 127.0.0.1, NOT localhost (dodges the IPv4/IPv6 readiness flake)
    serviceWorkers: 'block', // PWA is disabled in dev (devOptions.enabled:false) — blocked anyway so a
    // stray registration from a past session can never serve a stale shell into a layout measurement.
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    // --bypass-lock: Vite 8.4 refuses a second dev server on one project, and this one runs beside an open `pnpm dev`.
    command: 'pnpm dev --port 4190 --strictPort --bypass-lock',
    // The date-search answer cache (src/store/fitEngineCache.ts, preflight 2026-12-07): this server alone switches it on.
    // Each household's answer is computed once per run, live, and every later page with the identical request reads it
    // (the tests spent >=82% of their time on the engine and 72% of that re-derived answers already computed). A test
    // that watches the engine WORK calls `liveEngine(page)` (e2e/reviewSurface.ts) and always runs live.
    env: { VITE_FIT_ENGINE_CACHE: '1' },
    url: 'http://127.0.0.1:4190',
    reuseExistingServer: false, // a server already on the port may be another copy's: stop ("is already used"), never measure it
    timeout: 120_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 500 }, // clean Node exit on Linux CI (ignored on Windows)
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
