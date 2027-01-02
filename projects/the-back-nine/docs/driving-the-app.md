# Driving the app

> Moved out of [`TODO.md`](../TODO.md) on 2026-12-18. The traps are in [`landmines.md`](landmines.md), *Driving the app*.

`pnpm dev`, then a `?seed=` or `?vault=` param. DEV-only, DCE'd from prod. Source of truth:
`src/ui/devSeeds.ts` — `DEV_SEEDS` at `devSeeds.ts:2422`, `AGED_PLANTS` at `devSeeds.ts:3373`.

**Scenario seeds** — jump straight to a worded result + band:

| Seed | Face |
|---|---|
| `retired` | all-retired, on-track spine band — the U12 core |
| `date` | still-working — the fuck-off-date band |
| `borderline` · `dateborder` | borderline verdicts whose band descends to $0 — the honesty cold-read |
| `failing` | the bad-news verdict |
| `budget` | the budget builder's own face |
| `datesplit` · `datemixed` | split floor/lifestyle dates · the three-doors rhythm face |
| `dip` | **the hard-gate seed** — non-monotone ladder (dips 0-2, crown 5) + an applied conversion |
| `order` | custom drawdown order, round-tripped through the codec |
| `health` | the healthcare door/sheet |
| `date65` | all-65+ still working — Medicare priced, no false "unpriced" note |
| `surplus` | the over-funded ACTIVE recommendation — delta-as-hero + the median qualifier |
| `buckets` | **the ordering witness** — 3 real buckets (pre-tax + taxable-with-gain + Roth) on the `proportional` default, so `taxable-first` and the household's own order finally DIVERGE. The only seed on which "your plan today" is observably their plan. Live solve: NOT re-timed on the worker pool (8.9 min single-thread on the 2026-10-01 production build, v8, before the roster grew 57 → 77 at v9); on the pool at P = 12 the app reads `retired` 36.5 s · `nc` 39.8 s · `healthnc` 150.9 s (2026-10-03). Time `buckets` with `e2e/held/solve-timing.spec.ts` before quoting it |
| `steer` | the `no-pretax` typed refusal — invite → GoalPicker → calm refusal, no solve |
| `nc` · `pa` · `fl` · `elsewhere` | the state faces — NC bites, PA is small, FL is $0, elsewhere unpriced |
| `datenc` | the date-route NC witness (all-65+ — its clause rides the residual) |
| `healthnc` | **the priced PRE-65 witness** (Card 4, 2026-09-11) — `health`'s couple in NC: the residual is withheld (the Healthcare door), so the verdict's state clause is the STANDALONE note with the ruled tail (`copy.ts` `verdictStatePricedDoorTail`, ruled 2026-09-12) |
| `healthgap` | **the wide-gap Medicare witness** (61/40 — council wf_9921d7e3-55b, 2026-09-13 late) — `healthnc` with Sam at 40: the enrolled median is non-monotonic, so the both-enrolled window is a one-year blip and the premium card's era arm fires on it; pinned through the real engine in `healthSheetSeedGate.test.ts` |
| `healthss` | **the early-claim + same-age Medicare witness** (62/62, both claiming at 62 — 2026-10-15) — the conversion tile's 28¢ (the benefit taxation a converted dollar triggers, priced) and the one door-bearing seed whose premium card takes the ONE-FIGURE arm (the era IS the anchor), its drug-and-supplement carve-out spoken; pinned through the real engine in `healthSheetSeedGate.test.ts` |
| `datesolo` | **cover of their own while the other works** — `?seed=date`'s couple with the plan at work covering Alex alone: Sam buys marketplace cover now, could not join that plan, and has $4,000 a year of interest. It answers since 2026-12-24 (it was the refusal witness before) |
| `datehsas` | **the refusal witness** — `?seed=date`'s couple with an HSA each, which B9 can't count. The only live drive of the `unrepresentable` block; it renders the cannot-price frame and builds NO date, by design. Its exemption from the all-seeds-build law is asserted, never skipped (`REFUSAL_SEEDS`, `devSeeds.test.ts`) |
| `healthcobra` | **another plan than the marketplace** — `health`'s retired couple: Alex just stopped, on COBRA and then the marketplace; Sam on a former employer's plan until 65. The two marketplace prices are Alex's alone |
| `moved65` | **a first year split at a 65th birthday** — `health`'s couple moved to 2027, the year Alex turns 65 in October: marketplace months, then Medicare |
| `birthmonth` · `birthmonthhealth` | **birth months in** — `date`'s couple (June and December) and `health`'s (June and October), figures unchanged. Every older seed leaves the month blank |
| `ncloss` | **the North Carolina loss witness** — a couple of 76 and 75 with a $60,000 loss from past years, giving straight from an IRA, property tax and a home sale |
| `passed` | **the plan for the one who is left** — `retired`'s couple after Sam passed, before starting Social Security: every results page for one person. `retired` is its unmarked control |
| `atceiling` | **the CEILING crown** — `date`'s couple over-funded until the crown sits at rung 10; the arm that proves the odds ladder's FLOW seat. A DATE seed (~45 s/arm), walked by every chart-text arm |

**Vault plants** — `?vault=<key>` plants an encrypted vault and lands on Unlock with the passphrase
pre-filled. **The param strips itself** (`history.replaceState`), so a plain refresh probes the REAL vault
like prod; re-planting is an explicit re-entry of the URL, never a refresh side effect.

| Plant | Base | What it drives |
|---|---|---|
| `stale` | `retired` | the aged vault — the only live drive of re-entry staleness |
| `datestale` | `datesplit` | the floor's ARRIVED arm |
| `statestale` | `nc` | the `stalenessStateTax` gate note, in isolation |
| `rec` · `recold` | `retired` | the saved record card — holds / superseded |
| `datearrived` | `dip` | the hero's arrived arm ("that year has already come and gone") |
| `yearwork` | `date` | a working couple's plan opened the year after it was saved: the gate's new-year line, and the balances drawer that moves the plan (one box an account) |
| `yearworkstyled` | `dateguardrails` | Social Security's tallest page: the working couple with Guardrails, under both later-year banners |
| `yeartwostops` | `datetwostops` | a couple who stop in different years, under both later-year banners: Every age's table with a third pair of ages |
| `yearlines` | `buckets` | the same for a retired couple, with a brokerage account by lines and a bank account: a box for each line and one for cash |
| `passedworking` | `date65` | the one left still works; Sam passed in the plan's first year, already paid by Social Security |

`yearwork`, `yearworkstyled`, `yeartwostops` and `yearlines` show the new year only with the page's clock pinned to their view day BEFORE the page loads: UTC noon
of `RETURN_DAY` (`devSeeds.ts`; it moves with `GATE_DAY`, so read it, never type it). In a harness, `gotoVaultFinal`, or
`pinPlantDay(page, key)` and then `goto` (`e2e/reviewSurface.ts`). On the build year's own clock each plan reads as this year's.

### A state no dev household has

Change the served file on its way to the browser, never the tree. Playwright's `page.route` on `/src/ui/devSeeds.ts` fetches the
file, replaces one line and fulfills with the result: a passed stop, a spending style or a December stop takes about a minute
each. Count the replacements and print the count: a line that no longer matches changes nothing and the page reads as it always
did. A worked copy is `tools/states.mjs` in the session records of `b9-sitdown-40`; it also prints every page's words.

### The no-solve drive recipe (recovery + restore, minutes not hours)

⚑ **NO-SOLVE DRIVE RECIPE, so the next walk costs minutes not hours.** `?vault=rec` → Unlock
(passphrase pre-filled) → *"Use your recovery word"* → RecoveryFlow. Recovery word for every plant
is **`lattice harbor cinder vellum 48 thicket`** (`devSeeds.ts:2571`). For RestoreFlow you need a
real backup FILE and no full intake is required: unlock any plant → the lock menu in the top bar → **"Save a backup
file"** → *Download backup* (an `<a>` with a blob URL, **not** a button — a `button:has-text()`
selector misses it) → then delete the DB and reload. **`indexedDB.deleteDatabase` is BLOCKED while
the app holds the connection** — fire it, navigate to `about:blank`, then back; deleting and
reloading in one step silently leaves the vault in place and you land on Unlock wondering why.
⚠️ **AND ANY OTHER TAB with the app open blocks it the same way** (bit again 2026-08-20: the
deleting tab did the about:blank dance correctly while a second tab held the connection — the
vault silently survived a "successful" deletion). Close every other app tab first.

**The tier sweep's tools, durable** (moved here from the start-of-file section, b9-6): `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-tier-sweep\` — its `README.md` indexes the slice extractor,
the reader and refuter briefs, `retier.mjs` (move + stamp, with the content-preservation check) and `tierrefs.mjs` (the stale
"Tier N *Title*" scan); re-point the briefs' scratchpad paths before reuse.

**The durable probe and mutation tools** (moved here from the close block, b9-5; the steps above name them):
⚑ **Gone with the Dell (found 2026-11-28, b9-3):** the three tool folders below do not exist on the Lenovo. A seed probe needs none of them: a `.mts` in the scratchpad importing `DEV_SEEDS`, `buildSpineParams`, `runEngine` and `solveSpend` (await it), run from the project as `pnpm exec tsx --tsconfig tsconfig.json <file>`, reads any seed through the app's own calls (the U11 pre-walk's surtax probe). `scripts/engine-sweep/` is the committed per-seed recorder.
**THE A6 TOOLS (durable, b9-14):** `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-a6-tools\`
— `seeds.mts` (`b9-seed-probe`'s, rooted at the CWD's `src`: run it once from `b9-a6-head\` — a `git archive` of HEAD's
`src` + tsconfig with a `node_modules` junction; refresh it with `git archive HEAD:projects/the-back-nine src tsconfig.json
package.json` — and once from the project, then `cmp` the two outputs for a byte-identity proof that never touches the live
tree), `timing.mts` (final-tier wall time, W-absent vs W-present, alternating), `unreanchor.mjs` (its landmine is in `docs/landmines.md`) and
the A6 mutant specs. The A6 review's repros: `b9-a6-review\` (`wf_fdc509f6-84c`).
**THE SEED PROBES (durable, b9-11):** `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-seed-probe\`
— `seeds.mts` (every dev seed's FULL engine output through the app's own calls: the spine run with band fan + survivor
reading + health readout, both date tiers; typed arrays digested), `diff.mjs` (every moved field per seed — it stops at 80
lines per seed, so recount from the JSON), `solve.mts` (`buildSolveRequest` → `solveWithMint`; pass `seed:goal`),
`extras.mts` (`healthss`'s spend solve + the step-down distribution path by path) and `reach.mts` (HEAD's function against
the tree's, per seed). Re-point each script's output DIR off this session's scratchpad; run from the project dir with
`pnpm exec tsx`. For a "before" run, snapshot the HEAD module with an absolute constants import (as `reach.mts`'s comment
says) or swap the HEAD file in with snapshot + restore + `cmp`, never `git checkout`.
**THE MUTATION HARNESS (durable, rebuilt by b9-4 after the Dell's died):** `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-tools\mutants.cjs`,
run from the project dir as `node <b9-tools>\mutants.cjs <spec.json>` (each entry `{id, file, find, replace, tests}`);
`make_spec.py` beside it built U12 slice 2's 27-mutant spec (re-point its output path). Each plant must land exactly once,
the named tests must go red, and every file is restored and byte-compared.

## Standing cadences

**The review's gates** (each fix commit, as its plan's Verification Contract scopes them; each heavy run alone, in sequence, UNPINNED on the Lenovo; `<B>` is `C:\Users\brigg\.claude\projects\C--Users-brigg-ai-learning-journey-projects-the-back-nine\b9-build2-surplus`, which since the Dell died holds only `tools\run-pinned.cmd`):
1. Before the first edit: `git rev-parse HEAD`, the re-anchor base.
2. After the last edit: `pnpm typecheck`, `pnpm lint`, and every edited e2e spec through a scratch tsconfig (landmine below).
3. The re-anchor procedure (`docs/landmines.md`, *Citations and the doc gates*, its b9-1 bullet), then the reached test files (CI runs the full suite), then `pnpm verify:doc-stats` (a test count it NOTEs waits for Monday's retype), its exit code read from a file, never through a pipe.
4. `verify:fit` only for Windows readings, and only the arms the commit measures or whose slot it moved (`-g`); never the whole harness or CI's whole list as a routine: CI runs every gate on every push (the project CLAUDE.md's *Test cadence*, ruled 2026-11-22).
5. A commit that changes `src/engine` or `intakeMap` code writes its `engine identity: predicts …` line; `pnpm engine:identity` itself runs once a week (the project CLAUDE.md's *Test cadence*; the *Dated* table carries the next date and checkpoint), never per commit, whatever a plan's Verification Contract says.

- `/ultramode-code-review` at every unit boundary; the **four-skill UI loadout** before ANY user-facing
  surface (CLAUDE.md "UI design skills").
- `/brief` (read `docs/insights/`) before a unit; `/distill` after.
- **Delegated build:** native Agent Teams for live-steer **eye-oracle** units; the Workflow tool for
  fire-and-forget **test-oracle** fan-out. Durable laws in memory `feedback-delegated-build-laws`.
- ⚠️ **CI EXISTS AND EVERY GATE IS ENFORCED — this file asserted the opposite until 2026-08-14.**
  `.github/workflows/verify-the-back-nine.yml` lives at the **monorepo root** (`ai-learning-journey`),
  NOT inside `projects/the-back-nine/`, which is why grepping the project dir "proves" there is no CI
  and has now produced a false claim twice. It triggers on push to `main` + PR on paths
  `projects/the-back-nine/**` (plus the workflow file itself), and by hand via `workflow_dispatch`, whose
  `runner` choice (added `2766a852`) dry-runs a candidate image before the pin moves. Since 2026-11-22 it runs
  parallel jobs across two workflows, six since 2026-12-04 (the project CLAUDE.md's Test cadence names them; the suite workflow skips a
  Markdown-only push), all PINNED to `ubuntu-26.04`, never `ubuntu-latest` (`d878e4c3`); `verify-rv-chart-text` runs `verify:fit:rv` alone
  (four serialized arms, each a full-precision solve; 31 to 58 minutes on CI by the machine it gets, read over 14 green runs on 2026-12-24, its job stopped at 100). **All ten** (the byte budget `verify:bundle` retired 2026-11-22). `vercel.json` carries no
  `buildCommand`, so a deploy still runs the default build with no gate — CI is the gate, Vercel is not.
