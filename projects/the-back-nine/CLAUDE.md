# The Back Nine — Project Conventions

## What this is

A **personal** (never-sold) retirement / tax-strategy co-pilot for a married couple. The first magic moment is **state-adaptive** (R26–R39, the 2026-06-08 full-projection expansion): for a **not-yet-retired** household, **the fuck-off date** — two confidence-graded work-optional dates from sweeping the household date-offset over the same engine (accumulation is a bounded near-retirement on-ramp, never a FIRE calculator); for an **already-retired** household, the calm plain-language **confidence statement**. Then — both states — a **recommend-second**, confidence-graded strategy over two coupled tax controls (withdrawal **sequencing** + Roth **conversion**) that funds a user-built budget toward a user-chosen goal.

**The mandate since 2026-11-22 (Briggsy): replicate RightCapital, all its features and its flow, for him alone.** He ruled the flow the same day: B9's guided setup stays as the profile entry, then the home is a RightCapital-style workspace, with the calm answer and the recommendation as its analysis tab's headline. His 2026-11-24 clone ruling took that further, and as built (Act 6) setup is RightCapital's first-run stepper, the home is Dashboard → Snapshot, the calm answer leads Retirement → Analysis, and the recommendation sits on Tax → Tax Strategies ([`docs/product.md` §3, *The flow as built*](docs/product.md)). Since 2026-12-18 [the finish plan](docs/plans/finish-plan.md) comes first; after version 1 the gaps left get built in the order of [`docs/plans/rightcapital-map.md`](docs/plans/rightcapital-map.md). Yardstick for every build: does RightCapital do it, and does his plan need it.

**The cardinal rule: calm-but-wrong is the sin.** Briggsy bets his own retirement money on this answer with *less* protection than a commercial tool — so the honesty + engine-validation bar **rises**, it never softens. The tool is built for him; a friend using it is a remote outside chance, never a design driver (his correction, 2026-10-21). *"It's just for me" never excuses a confidently-wrong recommendation.*

**Use it, ask for it, or say nobody can know it (D7, Briggsy's ruling 2026-10-21 — [`docs/product.md §4`](docs/product.md)).** If the household gave us a number, the engine uses it. If the engine needs a number it doesn't have, intake asks. Only the truly unknowable (markets, lifespans, future law) gets a plain "can't be known" line. A gap is a **build item, never a note around it**; a note survives only as a stopgap while its build is open. Go as deep as the math needs, in words Briggsy reads without a PhD (app copy AND every question put to him), and show the household how we got to the answer, in their own numbers.

## The map (where truth lives)

Start at [`docs/README.md`](docs/README.md). The documentation is story-first:

1. **Product — the *why* + *what*** (thesis, cardinal rule, locked decisions, the R1–R40 requirements ledger): [`docs/product.md`](docs/product.md).
2. **Roadmap — *where we are* + *what's next*** (the four acts, the maintained **You-Are-Here** per-unit status table, the requirement→unit trace, the validation gates): [`docs/roadmap.md`](docs/roadmap.md).
3. **Architecture — *what you must never break*** (the load-bearing engine invariants, one canonical home): [`docs/architecture.md`](docs/architecture.md).
4. **Act plans** [`docs/plans/`](docs/plans/) (`1-engine` … `4-recommendation` + `features/`) · **decision records** [`docs/decisions/`](docs/decisions/) · **research** [`docs/research/`](docs/research/) · **glossary** [`docs/glossary.md`](docs/glossary.md) · **insights** [`docs/insights/`](docs/insights/).

5. **Backlog — *everything still open*** (the full tiered register — the open COUNT lives only in that file's own header, never re-typed here (it rotted twice); consolidated 2026-08-02 from a source audit + an archive salvage and re-anchored the same day against the shipped code; each traced to its raw obligations): [`docs/backlog.md`](docs/backlog.md).

Precedence on conflict: the **roadmap's You-Are-Here table** wins on build status; **`docs/architecture.md`** wins on an invariant; **`docs/product.md`** wins on the *why*/*what*.

**The work queue, and what a session reads at its start.** `TODO.md` holds what is next and nothing else, capped at 25,000 characters by `verify:doc-stats`; a session reads that one file, then sends a helper to read the code (the global `CLAUDE.md`, *Session Protocol*). [`docs/backlog.md`](docs/backlog.md) is the full open REGISTER, and **searching it comes before filing anything as new**: its entries carry the title, tier, size, owner and every NEGATIVE finding (what was refuted, what must NOT be built or re-derived), and a ⚑ do-not-execute block belongs there. [`docs/after-version-1.md`](docs/after-version-1.md) is the old ranked queue, moved out of `TODO.md` 2026-12-18; its numbers were re-ranked every session, so **never cite "TODO item N"**: cite the register entry's title.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Vite dev server, on this machine only (`http://127.0.0.1:5173`; PWA disabled in dev). Vite 8.4 refuses a second one on the same project: pass `--bypass-lock`, as the fit and caddie harnesses do |
| `pnpm dev:phone` | Vite dev (mode `phone`, port 5174) over self-signed HTTPS — use this for a LAN phone (`https://<LAN-IP>:5174`, accept the certificate warning). The only command that opens the dev server to the network, so stop it when you are done: anyone on the network can reach it (GHSA-p4f5-76q4-ffq7 ran code through one, on Vite 8.3.6 and older). HTTPS because a phone on plain HTTP has no secure context: WebCrypto is absent and the `?vault=` plant/unlock renders footer-only. Never the default (the fit/caddie/CSP harnesses probe `http://127.0.0.1`) |
| `pnpm build` | Typecheck + production build |
| `pnpm preview` | `vite preview` of `dist/`, on this machine only (`http://127.0.0.1:4173`) — does NOT apply `vercel.json`'s CSP headers (use `verify:csp` for enforcement) |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest (`vitest run`) |
| `pnpm test:watch` | Vitest watch mode |
| `pnpm lint` | ESLint (layer boundaries + engine purity) |
| `pnpm verify:aca` | ACA enhanced-subsidy **re-verify** gate (fails if `aca-last-verified.json` is stale/unconfirmed) |
| `pnpm verify:state-tax` | State-income-tax **re-verify** gate for the priced roster {NC, PA, FL} (mirrors `verify:aca`; all three sit on the same **annual** drift cadence but each on its **own** `nextDue` — the gate judges every record separately, so it reds in two waves and the roster's real deadline is the earliest of the three; NC's ~Aug-2026 rate-certification checkpoint was retired 2026-08-02 by S.L. 2026-41 § 44.1(a)) |
| `pnpm verify:csp` | Real-Chromium **CSP enforcement** gate (`e2e/csp.spec.ts` serves `dist/` through `vercel.json`'s headers — a blocked inline script, a blocked cross-origin fetch and a blocked cross-origin image beacon, each with a no-CSP control arm; the engine worker's round trip through the real intake (since Act 6 · RC14 the first-run stepper: "Start a new plan", each step's cards and drawers, Complete); and, since 2026-10-03 (`225d8da4`), a pooled solve's coordinator + eval workers constructing violation-free under `worker-src 'self'`; and, since Act 6 · RC2 (2026-11-24, in place of the workbench room's arm), the shell reached by the real intake landing on the home (since RC4, no answer page and no door), then, right after the home's fan (since gap 9's U8, 2026-12-13), Guardrails saved through the Living expenses drawer and Retirement Details' rule pair drawn from the rule's two futures, a style the plan keeps for the rest of the arm, its Probability page with its rings and balance bars, its Confidence tab with a legend item toggled (since RC7), its Cash Flows page with the future select, a drill, the CSV download and Accounts (since RC6, in place of the interim Cash Flows tab) and its Maps tab (since RC20: the Sankey module drawn, the year scrubber moved by the keyboard, the Breakdown tiles), its Profile pages with one account drawer and, since RC13b, Expenses' Living expenses drawer opened and closed (since gap 9, on the plan's saved Guardrails, with the rule's settings drawn), one what-if through the Action Items tray (since RC4b, in place of the What if tab; since gap 9's U6 its spending style picker is opened and closed too), the Display drawer from "Today's dollars" and Settings with each folder tab and a drawer over it (since RC18, in place of the assumption panel), the plan list drawer opened and closed (since RC5), its lock menu and its phone menu, left by the wordmark, with no violation of any directive and no request off the build's origin; and, since Act 6 · RC19 (2026-11-26, in place of the kit probe page `kit-probe.html` and its arm, deleted), the vault screens in the same shell arm: the Save drawer from the lock menu, a reload, a refused and a right unlock and the re-entry gate, the chart cascade read on Tax Allocation and Asset Allocation, and a planted-`<style>` control pair on the cold start; and `e2e/design-tokens.spec.ts`'s four arms: Figtree loading on the cold start, Figtree in the shell, Figtree's tabular digits and the CSSOM custom-property arm (the two old fonts' arms left with Fraunces and Source Sans 3 at RC21); the whole harness, the WebKit project below included, reads 24 passed + 1 skip; its newest arm, 2026-12-23, is `e2e/vault-screens.spec.ts`: a plan saved with a downloaded backup comes back by the passphrase, by the recovery word, and by the backup file over a damaged plan and on a wiped device, each pressed on the built app's own screens; and, since 2026-12-24, `e2e/refresh-now.spec.ts`: "Refresh now" behind the home server with a real service worker, a whole build and four broken ones, where the white-page net (`public/late-page.js`) must show and bring B9 back with every stored byte the same) — plus, since 2026-09-08, a second `webkit` Playwright project that greps `@cross-browser` and re-runs the three `@cross-browser` `e2e/vault.spec.ts` arms under WebKit (the third, Act 6 · RC5's kept what-ifs round trip) (`scripts/__tests__/playwright-projects.test.ts` pins the project to the tag so it can never collect zero tests and stay green). This harness collects `e2e/**` by a `testIgnore` DENYLIST, so an unlisted spec lands here by default — since 2026-09-11 `scripts/__tests__/playwright-harness-partition.test.ts` runs every config's real collector and proves each `e2e/**` spec is claimed by exactly ONE harness and nothing under `e2e/held/` by a CI gate |
| `pnpm verify:fit` | Real-Chromium **vertical-fit** + **chart-text** gates — the one-frame fit law, every Highcharts chart's required words present, visible, unclipped and legible at the leaf and its marks inside the frame (`e2e/hcTextAudit.ts`), and (since Act 6 · RC14, on the first-run stepper; `e2e/intake-fold.spec.ts` retired with the walk) each step's scroll-reset / drawer-heading / nav-yield laws (`e2e/chart-text.spec.ts` · `e2e/rc-screens.spec.ts`, Act 6's screens since RC2, where every arm of the deleted `e2e/vertical-fit.spec.ts` lives since RC21; own harness `playwright.fit.config.ts`, against `pnpm dev`). What each arm asserts lives once in the roadmap's [Validation-gates](docs/roadmap.md#validation-gates) table's "Vertical fit + chart text" row; the chart-text CONTRACT is [`docs/architecture.md §12`](docs/architecture.md) |
| `pnpm verify:fit:rv` | Real-Chromium **recommendation chart-text** gate on its own **serialized** harness (`e2e/chart-text-rv.spec.ts` · `playwright.fit-rv.config.ts`, `workers: 1`, port 4192, its own CI job): since Act 6 · RC8 it drives `?seed=surplus` to Tax Strategies' Winner card and audits the hero and the Summary bars at PHONE and REAL, and (since 2026-12-03) drives `?seed=health` at REAL for the no-conversion hinge line and the Winner card’s one-frame fit, and (since 2026-12-19) `?seed=tablewidest` at REAL for a couple still working, the gate's longest arm (866 s of search on CI), all of which exist only after a full-precision solve (the old RecommendationViz gate's timings, PHONE/FLOOR/REAL: ~6–8 min per arm on the single worker, measured 2026-09-07 on a 20-thread laptop; since the 2026-10-03 worker pool the whole three-arm gate ran 5.4 min on CI at `53f1ae71`, run 37166135388; 4.9–9.1 min across the green pooled runs 2026-10-04 → 2026-10-16, runs 38693180201 / 37221659495), so beside `verify:fit`'s arms it would starve them of cores. Same roadmap row as `verify:fit`; the shared audit core is `e2e/hcTextAudit.ts` since Act 6 (a spec never imports another spec; the old HTML-layer core, `chartTextAudit.ts`, left with RC10) |
| `pnpm verify:doc-stats` | Doc-number **drift** gate — six arms: the test count (README and the roadmap must agree with each other; a count the live suite has moved past prints a NOTE, since it is retyped Mondays), the register's open count, the insights index, every line-numbered code citation in the live docs, every numbered insight's four required sections, and `TODO.md`'s shape (one START HERE with no chain of earlier sessions, one close block, one distill list, no standing landmines section, a capped start-of-file section). What each arm checks lives once in the roadmap's [Validation-gates](docs/roadmap.md#validation-gates) table's "Doc-number drift" row |
| `pnpm caddie:walk` | The Caddie capture harness (`playwright.caddie.config.ts` → `e2e/caddie-walk.spec.ts`, port 4195) — driven by the `caddie` skill, not a CI gate |
| `pnpm doc:reanchor` | Re-anchors line-numbered doc citations from a git diff (`scripts/reanchor-citations.mjs`) — a MUTATION tool that rewrites docs, not a check and not a CI gate; `verify:doc-stats` arm 4 is the gate it serves |
| `pnpm home:promote [commit]` | Puts a commit's build at Briggsy's own address, `http://localhost:9009/` (`scripts/promote-home.ts`; HEAD by default). It builds from the commit, never the tree, updates without stopping the server, and refuses a commit behind the one there. **Run it after every commit that changes the app, and give him only that address:** a browser keeps what he typed by address. Never stop port 9009 |
| `pnpm engine:identity` | The per-seed identity check, run **once a week**, not per commit (Test cadence below; `scripts/engine-sweep/`): freezes `--base` (default HEAD) by `git archive` outside the repo, records every dev seed and aged plant through the app's own calls in the copy and in the tree, and compares key by key; the first printed line goes in the commit message. `--strip=<arm prefix>` for a move made on purpose, `--plant=<key>` for the $1 vacuity witness, `--clean` to remove the frozen copies. About 25 minutes for both sides at 91 keys on the replacement Lenovo (measured 2026-12-13; the first Lenovo took about 80 for the tree side alone, the date seeds dominate; `docs/landmines.md`, the identity tool's entry); run it alone, never beside the suite or a fit run. A laptop proof, not a CI gate |

## Test cadence (Briggsy, 2026-11-22: "approved")

**CI is the one full check; the laptop never repeats it as a routine.** All ten gates run on ubuntu in six parallel jobs
across two workflows: `verify` (the quick checks, build, CSP; `.github/workflows/verify-the-back-nine.yml`) on every
push to main, and `verify-unit`, `verify-fit-1`/`-2`/`-3` (the fit gate in thirds since 2026-12-04, `verify:fit:Kof3`)
and `verify-rv-chart-text` (`.github/workflows/verify-the-back-nine-suite.yml`) on every push that changes more than
Markdown. A cheap red no longer stops the fit readings. Why: on
2026-11-22 the local whole-list run cost about 16 minutes per commit, CI then repeated it exactly, and in three months
of CI reds no whole-list rerun caught a product bug the targeted runs missed (the facts: the commit that added this section).
- **Once, right before each commit:** `pnpm typecheck`, `pnpm lint`, `pnpm verify:doc-stats` when a doc or a citation
  moved, and the unit test files the change reaches (`pnpm vitest run <files>`). Never the whole CI list as a habit.
  Not typecheck after every edit (Briggsy, 2026-12-09: 213 runs in 25 sessions): the TypeScript language server flags
  type errors as you edit, and CI typechecks every push. A test count never needs retyping in a commit: that is Mondays.
- **`verify:fit` locally only for Windows readings** (planting or measuring a frame: CI gives only ubuntu's), and then
  only the arms being measured (`-g`), alone on a quiet tree. A change that moves a slot's text runs the arms that read
  that slot (`docs/landmines.md`, the fit gate's slot bullet), never the whole harness.
- **`engine:identity` once a week, not per commit** (Briggsy, 2026-12-09: "yep go"). Why: from 11-27 to 12-09 about 30
  per-commit runs, each an hour or more with nothing beside it, all came back as their commits predicted; none caught a
  move nobody expected. This replaces any plan's or register prescription's per-commit identity step.
  - **Every commit that changes `src/engine` or `intakeMap` code** (tests and comments don't count) writes one line in
    its message: `engine identity: predicts none`, or `engine identity: predicts <the keys or arms it means to move>`.
  - **The weekly run is due each Monday.** The first B9 session on or after the due date runs it before any other work,
    alone, with free memory checked first (`docs/landmines.md`, the identity tool's entries):
    `pnpm engine:identity --base=<the checkpoint>`. Every moved key must match a prediction line from the commits since
    the checkpoint. A move no line predicts is traced with `--keys=<those keys>` against the suspect commits' parents,
    then fixed or filed before other work.
  - **TODO's *Dated* table carries the checkpoint sha and the next due date**, and START HERE's ON THE CLOCK names it.
    The commit that moves them carries the run's first printed line.
  - **The same Monday session retypes the test count** in `README.md` and `docs/roadmap.md` from `verify:doc-stats`'
    NOTE line (Briggsy, 2026-12-09: in place of a retype in every commit that adds a test). Between Mondays the gate
    prints the live count and passes; it still reds when the two files disagree with each other or lose the claim.
    This replaces any plan's per-commit "test count updated" step.
- **The fit harness computes each date-search answer once per run** (preflight, 2026-12-07: `src/store/fitEngineCache.ts`,
  switched on by `playwright.fit.config.ts` alone; the first third went 31.7 → 16.0 min, all 248 tests green). The engine
  is pure, so a later page with the identical request reads the stored answer. A test that watches the engine WORK (the
  computing window, a loading veil, a provisional state) calls `liveEngine(page)` (`e2e/reviewSurface.ts`) before its
  first `goto`.
- **Planted faults (mutants) only when building a NEW kind of check** (a new assertion family or gate), not every unit.
- **A CI red is fixed in the next commit.** Nothing deploys from main, so a red main harms no one; read the run by
  full sha at each start, as before.
- **A docs-only push runs the quick job alone** (Briggsy, 2026-11-22: "1 - totally"), so it has no suite or fit run:
  read those on the session's last code commit. The 300 KiB bundle limit is gone (his ruling the same night: "it's me.
  I'm the customer of this app that runs locally").

## Layers & import boundaries (ESLint-enforced)

`engine · crypto · store · intake · budget · viz · ui · shared` (path aliases `@engine/*` … `@shared/*`).

- **`src/engine/` is PURE.** A deterministic function of `(params, seed)`. It imports only `@shared`; it must not import ui/store/intake/budget/viz/crypto. It reads **no clock, entropy, or environment** — `Math.random`, `crypto.getRandomValues`, `Date`, `performance`, and `process` are all lint-banned inside `src/engine/**` (the seed is **injected** by the caller). Only files inside a `__tests__/` directory are exempt; a `*.test.ts` placed directly beside an engine module is linted as engine code.
- **`src/crypto/`** — primitive layer; CSPRNG **required** (`crypto.getRandomValues` for every salt, IV, and the raw data key), `Math.random` banned. The recovery credential is a **second user-chosen passphrase** (PBKDF2-600k, same floor — the v1 BIP-39 phrase was reworked away in U8), never a system-minted wordlist phrase.
- **`src/shared/`** — leaf (the plaintext model + outcome-state enum); imports nothing from feature layers.

## Load-bearing engine contracts (do not break)

*Canonical home — with the per-overlay contracts and the full reasoning — is [`docs/architecture.md`](docs/architecture.md). Below is the always-in-context summary.*

- **Single shared market draw / CRN.** All buckets (pre-tax/Roth/taxable/HSA) share **one** market-return draw per year — buckets differ only in tax treatment. Per-bucket draws are **forbidden** (they break CRN and would re-enable asset-location). The draw schedule is a pure function of path/horizon **dimensions only**.
- **Stateless Box-Muller.** No cached spare across calls (a cached spare desyncs two CRN candidates that draw normals in different interleavings).
- **Reduce-to-spine invariant.** Every overlay (tax, healthcare, earned-income bridge, accumulation) reduces **byte-identically (same seed)** to the Trinity/Bengen-validated decumulation when OFF — accumulation's OFF is **PRESENCE-keyed** (the construct ABSENT from params; a zero-valued-but-constructed run is deliberately NOT byte-identical). The golden cases are never perturbed.
- **Externally-derived fixtures (DND 012).** A golden value computed via the engine's own formula proves typing, not correctness. Derive Trinity/Bengen/tax/ACA expected numbers by an independent path.
- **Cross-engine headline robustness.** Plain-TS transcendentals are not bit-identical across JS engines, so `confidence.ts` quantizes the headline statistic to a coarse grid **before** the band-edge decision (the screenshot-reproduction guard).

## Constants discipline (`src/engine/constants/`)

*Full detail: [`docs/architecture.md §8`](docs/architecture.md). Summary:*

- **ONE canonical, year-keyed table** (burned/057,061,063). Plan, overlays, and tests all **read** it — a dated figure is never re-typed elsewhere (a shape test greps for inlined values).
- Every figure carries `{ value, citation, directionalUntilPinned }`. **No in-range default fallbacks** (burned/062): a figure the research names but doesn't value is an `Unsourced` sentinel whose `.value` **throws** — never a plausible default.
- The ACA legislative entry carries `reVerifyEveryBuild` and is gated in CI by `verify:aca` — it can flip the whole pre-65 model.
- Persisted "never-depleted" sentinels must be a numeric value (e.g. `-1` / max-horizon year), **never `Infinity`/`NaN`** — `JSON.stringify`/IndexedDB silently null them (DND 009).

## Security / CSP boundary

- Strict CSP ships via **HTTP response headers** (`vercel.json`), not a meta tag: `default-src 'self'`, `script-src 'self'` (no inline/eval — Vite's modulepreload polyfill is disabled, `injectRegister:false`, so this holds), `style-src 'self'` (a `<style>` element or style ATTRIBUTE string is blocked; React's CSSOM style writes are not), `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`, `worker-src 'self'`, `manifest-src 'self'`, `form-action 'self'`, `object-src/frame-src/child-src/media-src 'none'`, `base-uri/frame-ancestors 'none'`. A vitest regression guard asserts the directives (`scripts/__tests__/csp-headers.test.ts`); real browser ENFORCEMENT is CI-gated by `pnpm verify:csp` — `e2e/csp.spec.ts` serves `dist/` through `scripts/serve-dist-with-headers.ts` with `vercel.json`'s exact headers (`vite preview` does NOT apply them) and asserts a real Chromium blocks an injected inline `<script>` AND a cross-origin `fetch` exfil (`connect-src`) AND a cross-origin image beacon (`img-src`) — each with a no-CSP control arm proving the assertions aren't vacuous — while the engine worker and, since 2026-10-03, a pooled solve's coordinator + eval workers (the same script through the one `new URL` literal) still construct violation-free under `worker-src 'self'`, and the shell (a lazy chunk; since Act 6 · RC2, 2026-11-24, in place of the workbench room; since RC4 the real intake lands on its home, with no answer page and no door) loads with every screen, drawer and menu the `verify:csp` row above names visited, no violation and no request off the build's own origin. Since Act 6 · RC1 (2026-11-24) the clone's stack runs under the same header with no change to it: Base UI under `<CSPProvider disableStyleElements>`, Highcharts in styled mode from one shared default, series colours set through the CSSOM, no runtime `<style>` from any library; the shell arm proves it (the kit probe page's arm folded into it at Act 6 · RC19, 2026-11-26; `docs/architecture.md §10`, "The Act 6 stack under the header").
- **The full boundary is canonical in [`docs/architecture.md §10`](docs/architecture.md):** what `connect-src 'self'` does and does not buy (it blocks programmatic exfil — fetch/XHR/WS/beacon — but **not** top-level `location.href`/`window.open` navigation), the extensions + self-hosting caveats (Same-Origin-Policy / Host-header validation / the Private-Network-Access preflight), and the **forward landmines**: Trusted Types breaks `new Worker(new URL())` (needs a `TrustedScriptURL` policy, roll out Report-Only first); WASM will need `'wasm-unsafe-eval'`.

## Conventions

- **Toolchain:** mirrors `projects/burned` — `pnpm@10.30.3`, TS `~5.9.3` (tilde — a TS minor can't silently change type-checking under a correctness-critical engine), Vite 8 (`rolldownOptions`, `resolve.tsconfigPaths`), Vitest 4 (`globals:false`), flat ESLint 10, **no Prettier**. Co-locate `*.test.ts` in the module's sibling `__tests__/` directory (the only lint-exempt test location); property tests `*.pbt.test.ts` via `fast-check`.
- **Clean-clone discipline (AJS 008):** no cross-project value/type imports; no fixtures generated into gitignored dirs. Vendor (`rng.ts`) and **commit** fixtures. Prove by hiding the artifact + fresh typecheck, not local green.
- **Cross-repo insight citations** carry the **full relative path + title slug**, not a bare number.
- **Stale-HMR (burned/072):** a frozen `?t=<ms>` 500 in the Vite dev overlay while `pnpm build` passes is a stale HMR cache — **restart the dev server, don't hunt a phantom bug.** Make multi-edit refactors atomic.
- **CI assumes Linux case-sensitivity (burned/055):** a green local Windows run is not proof; normalize env keys to UPPER_SNAKE.

## UI design skills (P2+ — load before ANY UI surface is touched)

Four skills, each with a distinct job (evaluated 2026-06-11; the market re-checked 2026-11-25 and nothing new earns a place). **Both rejects stay rejected — don't re-research them:** ui-ux-pro-max fixed its packaging (permission writes, Windows crashes) but is still a greenfield style picker whose finance defaults are dark mode with red/green alerts, and it ships a bundled `design` skill that sends work to Gemini and stops to ask; impeccable still runs a downloaded binary on every edit and turn end, and stops new screens for a pick of three directions.

1. **`frontend-design:frontend-design`** (the official plugin skill) — aesthetic direction + lifecycle. (The Every variant `compound-engineering:frontend-design` left the CE skill list 2026-06-29; a bare `/frontend-design` in an older plan doc means this skill.) **Its old "pick an EXTREME / maximalist" push is gone** (v1.1.1, read 2026-11-25: it now says spend boldness in one place and keep the rest quiet). **Its live friction here:** it names a big number with a small label, identical rounded cards, all-caps labels and cream-with-a-serif as generated-page "defaults" to avoid, and B9 uses some of them on purpose (the clone's summary cards). Its own rule settles that: the brief's words always win, and here the brief is `back-nine-design` plus, for Act 6, the reference screenshots.
2. **`emil-design-eng`** (global user skill, refreshed from upstream 2026-11-25) — motion/micro-interaction craft: timing, easing, reduced-motion (its motion-library traps are moot here: B9 carries no animation library since Act 6 · RC21 removed `motion`; the drawers and the tray ride Base UI's CSS transitions).
3. **`back-nine-design`** (project skill, `.claude/skills/`) — project law the market doesn't cover: color-blind-safe encoding (color is NEVER the only signal — WCAG AA contrast does NOT satisfy this), confidence-band/fan-chart honesty, intake-form UX, the CSP rules for UI work (no runtime `<style>` from any library), PWA/offline UX.
4. **`web-design-guidelines`** (project skill, vendored from `vercel-labs/web-interface-guidelines`; rules re-synced to upstream `4ecfb9f` on 2026-11-25, only the wrapper is ours) — the post-build REVIEW lens (a11y, `tabular-nums`, reduced-motion checklist, sticky headers never covering the focused element).

Precedence on conflict: back-nine-design (project law) > emil-design-eng (motion) > frontend-design (direction) > web-design-guidelines (review).

**Act 6, the RightCapital clone (Briggsy's 2026-11-24 ruling):** the reference screenshots (`docs/research/rightcapital-ui-reference.md` names them) and the act's plan (`docs/plans/6-rightcapital-ui-plan.md`) outrank `frontend-design`: the direction is RightCapital's screens, so a clone unit does not load it. Every chart unit loads the **`dataviz`** skill (it sits under back-nine-design's colour-blind law, never over it).

## The finish plan (Briggsy, 2026-12-18: "kill the councils", "go")

The work is [`docs/plans/finish-plan.md`](docs/plans/finish-plan.md): nine steps to version 1, in order. He wants a tool he can use, not an experiment: "Our current strategy had us spinning forever." These rules outrank the map's order, the D7 queue, the `ultramode-code-review` and `caddie` skills' cadence, and every build plan's own review, cold-read and council steps.

- **The list is closed.** A new idea or find waits until after version 1, unless it makes his answer wrong or he says it goes in.
- **A step that reaches double its size stops.** Bring him a cut, never another round.
- **No councils and no reader panels.** The session decides. When a math call is close, measure once, take the more cautious answer and move on. A ruling never sets a condition that reopens it. An older line that says a council or a Caddie read is owed means the session decides now. Rulings already in `docs/council-log.md` still hold.
- **One review per feature, by one fresh reader.** Fix what it confirms. No second round.
- **The register is frozen.** File an entry only if it can change his own answer or a screen he uses. Closing entries goes on as before.
- **App words follow five rules.** (1) One idea per sentence, 20 words at most. (2) One name for each thing, everywhere. (3) Say who does what. (4) Check every number and claim against the engine once. (5) If two versions are clear and true, the shorter one wins. The full rules and the one name for each thing are in [`docs/app-words.md`](docs/app-words.md) (his 2026-12-21 ask: all content in Simplified Technical English style): read it before writing or changing any sentence the app shows.
- **What stays:** the engine's math tests, CI on every push, and the Monday `engine:identity`.
- **Every session ends by telling him which step we're on and what's left.**

## The bar

Briggsy good (his ruling, 2026-11-22, in the global CLAUDE.md, which retired the old "NASA standard — quality is the deliverable, not completion"): no slop, no pointless tests, gates or process, and finishing is part of good. Calm-but-wrong stays the sin. Verify in the real environment before claiming done. The automated optimality oracle judges *correctness*; the N=1 cold-read judges *tone* — never the reverse.

**Words never wait on Briggsy** (his rulings, 2026-11-24 and 2026-12-09: "stop waiting on me for minor verbiage. Don't we have a council or something for this shit?"). The pilot writes the app's words by the finish plan's five rules and ships them. No status, close block, TODO section or register entry lists strings for him to read, and no entry's words are tagged his: a register owner tag that still says "briggsy (the words)", "(the question's words)" or "⚑ His to read" means the pilot's. He reads the app when he uses it. **No app wording is his ruling** (his correction, 2026-12-18: "I haven't ruled on any content. I know notes read that way but I haven't. So everything should be up for consideration on content simplification."). A comment, test, council row or register entry that says he ruled, wrote or kept a sentence is wrong about that: keep the fact it protects (a direction, a hedge, whose figure it is) and simplify the words. Still his: money, anything public, anything irreversible, policy, and his own dated rulings on what gets built.
