import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import basicSsl from '@vitejs/plugin-basic-ssl'
import tailwindcss from '@tailwindcss/vite'
import { entryChunkGuard } from './scripts/entryChunkGuard'
import { fitEngineCacheServer } from './scripts/fitEngineCacheServer'
import { join } from 'node:path'

/** The test files that run after the rest of the suite, on their own (the `projects` block under `test` says why). */
const LATE_FILES = ['src/ui/__tests__/solvePayloadIdentity*.test.ts', 'src/ui/__tests__/devSeeds.test.ts', 'src/ui/__tests__/devSeedsStates.test.ts']

// Vite 8 / Rolldown convention (mirrors projects/burned): `rolldownOptions`, not
// `rollupOptions`; `resolve.tsconfigPaths` (native, no vite-tsconfig-paths plugin);
// `import.meta.dirname`. One HTML entry, the app (Act 6's stack probe, kit-probe.html, was a second entry from RC1
// until RC19 deleted it: every probe part now renders in a real screen). The engine worker emits as its own hashed chunk via `new URL(...)`
// in src/store/engineClient.ts and is precached through the globPatterns below.
export default defineConfig(({ mode }) => ({
  plugins: [
    // `pnpm dev:phone` only (mode 'phone'): self-signed HTTPS so a PHONE on the LAN
    // gets a SECURE CONTEXT. WebCrypto (`crypto.subtle`) does not exist on a plain-HTTP
    // LAN-IP origin — the `?vault=` plant/unlock (PBKDF2 importKey) dies before the
    // unlock screen mounts and the app silently renders footer-only (caught live on
    // Briggsy's phone, 2026-07-10; localhost is exempt, which is why laptop dev never
    // hit it). NEVER default: the fit/caddie/CSP harnesses probe http://127.0.0.1
    // webServer URLs, and mode 'phone' keeps DEV true (seeds stay live) while leaving
    // every other mode byte-identical.
    ...(mode === 'phone' ? [basicSsl()] : []),
    // The fit gate's date-search answer store (scripts/fitEngineCacheServer.ts): only when playwright.fit.config.ts's
    // dev server sets VITE_FIT_ENGINE_CACHE, never in `pnpm dev`, the Caddie harness or a build.
    ...(process.env.VITE_FIT_ENGINE_CACHE === '1' ? [fitEngineCacheServer()] : []),
    react(),
    // Tailwind v4 (Act 6): compiles src/ui/styles/theme.css to static CSS at build time (CSP clean). theme.css imports
    // Tailwind's theme, its preflight (globally, into the `base` layer, since RC21a) and its utilities, and names its own
    // sources (plan 6, section 2.1).
    tailwindcss(),
    // `vite build` only: refuses a module that must never ship in the first-load JS (the copy catalog — the
    // entry graph reads `src/ui/entryCopy.ts` instead). Names the module and the fix; scripts/entryChunkGuard.ts.
    entryChunkGuard(),
    VitePWA({
      // 'prompt', NOT 'autoUpdate': autoUpdate's skipWaiting+clientsClaim can reload
      // a tab mid-encrypt-write and tear an IndexedDB write (U4). The update is
      // surfaced as a toast and only applied once the store signals no write is in
      // flight (the deferred-skipWaiting contract — interface defined in src/ui,
      // integration test lands in P2 with the real save flow).
      registerType: 'prompt',
      // The useRegisterSW React hook performs registration. The default
      // injectRegister:'auto' injects an INLINE <script> that the strict CSP
      // (script-src 'self', no inline) would block — so registration is owned by
      // the hook and nothing is injected.
      injectRegister: false,
      // Hand-authored manifest at public/manifest.webmanifest (linked from index.html).
      manifest: false,
      workbox: {
        // Precache the shell INCLUDING the hashed engine-worker .js chunk so the
        // offline shell can spin the engine on a second visit.
        //
        // png/svg/ico carry the APP MARK (public/icon.svg + the rasters cut from it, listed in
        // public/manifest.webmanifest's `icons` and linked from index.html). They are here because
        // `manifest: false` above is deliberate — a hand-authored manifest means vite-plugin-pwa
        // never sees an icon list, so it precaches none of them, and an installed PWA that opens
        // offline would show a blank tile. ONE mechanism, named: do NOT also add `includeAssets`,
        // which would enumerate the same files a second time. `globIgnores` below stays untouched —
        // it is for dead font subsets only, and no image belongs in it.
        //
        // No CSP or harness change is needed for this, and neither should be re-opened: vercel.json
        // already ships `img-src 'self' data:` (and `manifest-src 'self'`), and the CSP harness
        // scripts/serve-dist-with-headers.ts already maps .svg / .png / .ico in its MIME table.
        globPatterns: ['**/*.{js,css,html,webmanifest,woff2,png,svg,ico}'],
        // The fontsource CSS registers every language subset behind unicode-range —
        // the browser lazily fetches only what it renders (English UI: latin, plus
        // latin-ext for diacritic names), but the precache would eagerly fetch ALL
        // of them. Keep the dead subsets out of the offline cache; if one is ever
        // genuinely rendered online it still loads + HTTP-caches normally.
        globIgnores: ['**/*-greek*', '**/*-cyrillic*', '**/*-vietnamese*'],
        // One static route, so the white-page net arrives when the worker is stuck (public/late-page.js).
        importScripts: ['sw-routes.js'],
        // Offline SPA navigations fall back to the precached shell.
        navigateFallback: 'index.html',
        // Explicit (agent F): the 2 MiB default silently drops larger precache
        // entries — leave headroom for the worker chunk and a future wasm engine.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Explicit, not inherited: activation is user-driven via the toast, gated
        // on the no-write-in-flight signal. Never auto-claim / auto-skip.
        skipWaiting: false,
        clientsClaim: false,
      },
      // Don't run the service worker in dev (avoids dev-time cache confusion).
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    tsconfigPaths: true,
  },
  // Dev only: Highcharts' ES modules are served as they are, never pre-bundled. Pre-bundled, the accessibility module
  // and the Highcharts master landed in separate dependency chunks that import each other, and the probe died in
  // `pnpm dev` with "Class extends value undefined" while the production build ran clean (measured 2026-11-24, RC1).
  optimizeDeps: {
    exclude: ['highcharts', '@highcharts/react'],
  },
  // A server started past Vite 8.4's one-server lock (`--bypass-lock`: the harnesses) keeps its own dependency cache. The
  // lock is a plugin, plugin names are in the cache's key, and a server that finds another key deletes the cache, under
  // the open `pnpm dev` that is using it.
  cacheDir: process.argv.includes('--bypass-lock') ? 'node_modules/.vite-bypass' : 'node_modules/.vite',
  // The dev server and `pnpm preview` listen on this machine alone, except in mode 'phone' (`pnpm dev:phone`), the one
  // command that opens the port to the network: a dev server anyone on the network can reach hands them this project's
  // files, and before the fix (Vite 8.1.7, 8.2.5, 8.3.7) it ran their code (GHSA-p4f5-76q4-ffq7). '127.0.0.1'
  // and not Vite's default 'localhost', which can resolve to ::1 alone: the test harnesses probe http://127.0.0.1.
  server: {
    host: mode === 'phone' ? true : '127.0.0.1',
    // `temp/` (gitignored) holds the screenshot walks, tens of thousands of files: watching them holds up a fresh server's
    // first page.
    watch: { ignored: ['**/temp/**'] },
  },
  preview: { host: mode === 'phone' ? true : '127.0.0.1' },
  build: {
    // Native modulepreload is universal on our target (modern browsers; 2026
    // personal tool). Disabling Vite's polyfill removes the INLINE polyfill
    // <script> it would otherwise inject — which a strict CSP (script-src 'self',
    // no inline) would block, breaking the app on Vercel as well as locally.
    // This is what makes the CSP achievable without 'unsafe-inline'.
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: {
        main: join(import.meta.dirname, 'index.html'),
      },
      output: {
        // Modules run in the order they are imported, whatever chunk each lands in (Act 6 · RC19). Highcharts' master
        // and the modules that compose onto it (highcharts-more, the accessibility module; src/viz/charts/Chart.tsx)
        // must evaluate in import order, and @highcharts/react names every series module as a lazy `import()`: once
        // the kit probe (a second entry) was deleted, Rolldown's chunking split them into chunks that import each
        // other and the built page died with "Class extends value undefined" (a pinned Highcharts chunk only moved the
        // fault: "Cannot read properties of undefined (reading 'prototype')"). The price is a few bytes of runtime
        // helpers; download size is not a concern here (Briggsy, 2026-11-22). docs/landmines.md, UI and product.
        strictExecutionOrder: true,
      },
    },
  },
  test: {
    // Vitest owns the co-located unit/integration suite (`*.test.ts`). The browser
    // CSP-enforcement e2e (`e2e/*.spec.ts`) is Playwright's — exclude it so Vitest does
    // not try to run a Playwright spec (it has no page fixture → it would fail). Run it
    // via `pnpm verify:csp`.
    exclude: [...configDefaults.exclude, 'e2e/**'],
    // A HANG GUARD, NOT A PERFORMANCE BUDGET — and deliberately not the "blanket bump" the queue
    // warns against. That warning was CONDITIONED on the culprit being the Monte-Carlo battery, in
    // which case a per-file timeout is right (and those files already carry explicit 120s-900s
    // timeouts declaring their real cost). It is not that. Vitest's 5000ms default governed every
    // arm that did not opt out, and across FOUR sightings it took down a DIFFERENT file each time —
    // heavy engine tests that pass in isolation, two different MC goldens, and finally
    // `App.test.tsx`'s survivor-door arm (CI run 30285582342), a jsdom test whose only crime is
    // driving PBKDF2-600k twice through a real recovery flow. Nothing links them but CPU contention
    // in a 3164-test parallel run on a shared runner.
    //
    // ⚠️ CORRECTED 2026-07-31 — THE `App.test.tsx` HALF OF THAT STORY IS FALSE, and the sentence above
    // was accidentally describing the BUG rather than the test. That arm mocks `../vaultSession`,
    // `../RecoveryFlow`, `../IntakeApp` and the PWA hook: on the healthy path it drives NO crypto at
    // all and finishes in milliseconds. It only "drove PBKDF2-600k through a real recovery flow" on
    // the runs where a mock-bypass mounted the REAL RecoveryFlow — which was the defect itself (see
    // insight 106's 2026-07-31 update and the loader block in src/ui/App.tsx). Fixed at the source;
    // that arm is no longer evidence for anything here.
    //
    // `testTimeout` STAYS at 20s on the strength of the OTHER three sightings — heavy engine tests
    // and two MC goldens, where contention on a shared runner is real and 5s is genuinely the wrong
    // ceiling. It remains a HANG GUARD. A test slow for a real reason still owes its own explicit
    // `{ timeout }`, and an INNER wait must stay strictly below this value or the outer clock
    // pre-empts it and swallows its diagnostic — the trap that hid the bug above for three cycles.
    //
    // 5s is simply the wrong ceiling for that: it is short enough that scheduling noise reads as
    // failure, which is how this cost three sessions of "capture it next time" without ever being
    // named. 20s still fails a genuinely STUCK test — it just stops calling a starved one broken.
    // A test that is slow for a REAL reason must still say so with its own explicit `{ timeout }`;
    // this changes nothing about that contract, and `slowTestThreshold` keeps the signal visible in
    // the reporter rather than hiding it behind a pass.
    testTimeout: 20_000,
    slowTestThreshold: 3_000,
    // THE LATE GROUP (the register's *The solve-payload identity gates time out under the laptop's full-suite load…*,
    // its Prescription): the solve-payload identity witnesses and `devSeeds.test.ts` run AFTER the rest of the suite, on
    // their own, because the parallel pool starves them past their declared caps. CI's unit job failed the same two arms
    // three runs in a row on 2026-12-03 (F2 `healthnc` past its 180 s, `datesplit`'s FINAL tier past its 300 s; runs
    // 47169527355, 47184018063, 47190080977) while each passes alone. The caps stay (they declare the real cost; the
    // entry's NEGATIVE bars raising them, skipping or retrying). Vitest 4: an inline project inherits this root config
    // only with `extends: true`, its arrays merge with the root's (so the root `exclude` still applies), and projects run
    // by `sequence.groupOrder`, lowest first. Every test file sits in exactly one project, so `vitest list` (the doc
    // gate's count) still counts each once.
    // The late files also run ONE AT A TIME (`fileParallelism: false`, the Prescription's next step, built 2026-12-06):
    // F2 still timed out inside the late group on 0c6d5883 (run 47376141897, 185 s against its 180 s), sharing the
    // 4-vCPU runner with `devSeeds.test.ts` (847 s once). Alone in the group, each file gets the runner to itself.
    projects: [
      { extends: true, test: { name: 'suite', exclude: [...LATE_FILES], sequence: { groupOrder: 0 } } },
      { extends: true, test: { name: 'late', include: [...LATE_FILES], sequence: { groupOrder: 1 }, fileParallelism: false } },
    ],
  },
}))
