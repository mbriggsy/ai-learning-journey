# The Back Nine

> **The fuck-off date — computed.**

A **personal** retirement and tax-strategy co-pilot for a married couple. It answers one question — *"Can we walk away, and how do we do it best?"* — as a calm, plain-language confidence statement, then recommends a confidence-graded strategy to get there.

The name is the metaphor: the **back nine** is the second half of the round. Every shot counts more, the scorecard is mostly written, and you're playing for the finish. This is the tool for those holes.

**It is never sold.** It is built for Briggsy, on his laptop, betting his own retirement money; a friend using it is a remote outside chance. Not a commercial product — and that *raises* the bar rather than lowering it. There is no regulatory net, no terms-of-service disclaimer to hide behind, no "consult a professional" escape hatch. He acts on this answer with *less* protection than a commercial tool would give him, and he trusts it *more*. So the entire load transfers onto two things: **honesty** and **engine validation**. Both get stricter.

**The cardinal rule: calm-but-wrong is the sin.** A confidently-stated wrong recommendation is worse than no tool at all. *"It's just for me" never excuses it.*

---

## The thesis, in three beats

Built in order — this is the whole arc, beat by beat:

1. **Tell me where I stand.** *"Your full plan holds in 7 of 10 futures; just the essentials, in 9 of 10."* A distribution of futures, rendered as a number a human can feel — not a single false-precision dollar amount.
2. **Then: here's what we'd do about it.** A recommended, confidence-graded strategy over two coupled tax controls — withdrawal **sequencing** and Roth **conversion** — that funds your budget the tax-smartest way. The full reasoning is always one tap down, never forced on you.
3. **You stay the pilot.** Safety comes first and is never traded away. Above it, *you* pick the goal — leave more or pay less tax (a third, *live bigger now*, is specified but [not yet built](docs/backlog.md#the-third-goal--live-bigger-now-doesnt-exist)) — and every recommendation wears its own hedge on the headline.

*A v1 limit, named rather than hidden: the third goal is unbuilt. It is an open entry in [the register](docs/backlog.md): "The third goal — 'live bigger now' doesn't exist". A household where someone still works gets its date first, then a strategy worked out at that date.*

### What it tells you first depends on where you are

- **Not yet retired?** The headline is **the fuck-off date**: two confidence-graded, work-optional dates (one that protects essentials, one that funds your full lifestyle), found by running the same engine against every possible quit date and seeing which ones hold. It models the home stretch into retirement — a bounded on-ramp, *not* a FIRE calculator. v1 projects your stated savings plan honestly; it doesn't pretend to optimize it. Setup asks what a year costs while either of you still works, and once you've answered, every working year is checked against that figure: your pay, the Social Security actually paid, and any other income, less Social Security and Medicare tax on pay, the income tax your pay, other income and the investment income you entered add on top of what Social Security alone owes (Social Security's own tax is still paid from savings), what you put into savings, and your working-year figure. "Actually paid" means after the earnings test: while someone under full retirement age earns above its yearly limit, it holds back some or all of the Social Security paid to them or on their record, a spouse's benefit included. Until that question is answered no date is shown: the pages name it as still needed. A short year comes out of savings like any other withdrawal. Where the first working year has money left over, setup asks whether all of it goes into savings or investments. Answer that it does, and each working year adds that year's left over to your taxable savings at the year's end, never more than the first year's figure. Answer that it's spent or kept as cash, or that you're not sure, and none of it is added. Still open, each in [the register](docs/backlog.md): a later year's left over above the first year's, a left over after a death, and saving only part of it. In a year nobody works, income pays that year's spending, health premiums and income tax first; what is left is added to your taxable savings if you say so on Profile's Income page. Setup shows the first working year line by line, in your own numbers, and names any later working year that changes or runs short.
- **Already retired?** The headline is the calm **confidence statement** — the plain-language reading of where the math says you stand.

One product, one engine, two voices.

---

## How it works

The Back Nine is a **local-first PWA**. No backend, no account, no cloud. Your financial picture is entered by hand, encrypted at rest in your browser (AES-GCM under a PBKDF2-hardened key), and never leaves the device. The survivor's backstop is **live**: the guided first-Save ceremony sets a daily passphrase plus a second, memorable **recovery passphrase** (either spouse's door back in) and walks you through a mandatory encrypted export — and the full return arc (unlock, forgot-passphrase recovery, restore-from-backup, view-only second tab, edit-and-re-save) ships with it.

The engine is the heart, and it is held to a deliberately severe standard.

```mermaid
flowchart TD
    subgraph Engine["src/engine — PURE · deterministic · no clock, no entropy"]
      DRAW["ONE shared market draw per year<br/>(pure fn of path × horizon)"]
      SPINE["Monte Carlo spine + drawdown policy<br/>(validated vs Trinity / Bengen)"]
      TAX["Tax overlay — zero-draw transform<br/>brackets · RMD · SS provisional income"]
      HEALTH["Healthcare overlay — zero-draw<br/>ACA fixed-point · IRMAA lag · HSA"]
      DRAW --> SPINE --> TAX --> HEALTH --> DIST["distribution → confidence"]
    end
    DIST --> ANS["The headline<br/>(date, or confidence statement)"]
    DIST --> SOLVER["Solver (Act 4)<br/>ranks strategies on IDENTICAL draws (CRN)"]
    SOLVER --> REC["The recommendation (Act 4)<br/>confidence-graded · hedge on the headline"]
```

A few of the contracts that make the answer trustworthy:

- **One shared market draw per year, common across every account bucket** (pre-tax / Roth / taxable / HSA) — buckets differ only in *tax treatment*, never in luck. That's a variance-reduction trick called Common Random Numbers (CRN), and it's what lets the solver rank candidate strategies on *identical* futures: the winner won because it was better, not because it drew a kinder market.
- **Every overlay reduces byte-identically to the validated *spine* when it's off** — the spine being the plain Monte-Carlo decumulation engine underneath. Turn off the four overlays (tax, healthcare, the earned-income bridge — salary netting the withdrawal down, in a run that leaves the accumulation phase out — and the accumulation phase, which counts as off only when it is absent, never merely zeroed, and carries the working-year pay check with it) and it reproduces its reference cases from the classic withdrawal studies — Bengen's 4% rule, the Trinity Study — bit-for-bit on the same seed. The trustworthy core is never silently perturbed.
- **Golden numbers are derived independently, never by the engine's own formula.** A fixture the engine computes against itself proves the code *runs*, not that it's *right*. Trinity, Bengen, the tax math, and the ACA/IRMAA expected values are each derived by a separate path (hand / spreadsheet / published calculation).
- **No in-range default fallbacks.** A missing input is a loud sentinel that throws — never a plausible-looking `?? 0.04` that makes "we don't know" indistinguishable from "we measured." Inside a tax or ACA fixed-point, that ambiguity inverts answers.
- **Every dated tax/health figure lives in one canonical, year-keyed table** that the engine, the plan, and the tests all read. A number is never re-typed — a shape test (`src/engine/constants/__tests__/constants.shape.test.ts`) fails if a distinctive figure appears anywhere in `src/` outside that table. The ACA legislative entry re-verifies on every build — it can flip the entire pre-65 model, and a stale figure there is a quiet catastrophe.
- **A strict CSP ships via HTTP response headers** (`script-src 'self'`, no inline, no eval, `connect-src 'self'`), enforcement-tested in real Chromium — the in-session decrypted model is guarded against injected page scripts.

The recommendation layer is gated *structurally*: the solver cannot speak until a validation harness — an independent oracle that checks it ranks the candidates in eight hand-worked fixture worlds exactly as the hand derivation does, stability checks that the ranking doesn't flip run-to-run, and grade calibration on seeds it never trained against — mints a pass-token the solver literally cannot run without. `solve(token, input)` takes that token as a required parameter, so a recommendation without it is a compile error, not a matter of discipline. The token certifies the machinery, not each household's answer: the solver ranks a finite roster of candidate amounts, and a 2026-10-04 probe found a better conversion amount outside it on 8 of the 10 dev seeds it probed (measured while pay-less-tax ranked income tax alone; unmeasured on today's all-in ranking) — widening the roster broke the solve-time cap, so that fix closed unshipped (the register's closed *The solver's rail anchors stand under their line on COMMITTED income only…*).

---

## Where the build is

The MVP is four acts. Each is a real milestone with its own plan, gates, and verification.

| Act | What it is | State |
|---|---|---|
| **1 — The Engine** | The deterministic engine + tax & healthcare overlays + accumulation projection + the date-search + the encrypted store | ✅ **Complete, reviewed, pinned** |
| **2 — Where You Stand** | The guided account-level intake → the headline that adapts to where you stand (the date, or the confidence statement) → confidence viz → first Save | ✅ **Complete** (2026-07-02) |
| **3 — The Levers You Hold** | The budget builder + manual sequencing & Roth controls + healthcare-cost screens + returning-user re-entry (your saved plan, re-derived not replayed) | ✅ **Complete** — U9–U13 shipped |
| **4 — The Recommended Route** | The validation harness → the solver → the recommendation surface | ✅ **Complete** (2026-07-27, U17 closed at S6) — per-unit status lives in [the roadmap's You-Are-Here table](docs/roadmap.md#the-you-are-here-table), which is the authority |

> ⚠️ **Do not re-type per-unit build status in this table.** Three of these four rows were false on 2026-08-01 — Act 2 read "In progress" and Act 3 "Planned" long after both completed, and Act 4 claimed only U14 had shipped — while a prose paragraph in *this same file* correctly described U15/U16/U17 work as shipped (that paragraph was itself a hand-typed copy of the roadmap's per-unit detail, and on 2026-09-06 it was folded into the pointer below for the same reason). Nothing gates this table (`verify:doc-stats` gates the test count, the register's open count, the insights index, every code citation and every insight's four required sections — not build status), so every hand-typed status here is a copy that rots silently. Point at the roadmap instead.

Act 1's engine is pinned against primary sources: every dated tax and healthcare figure carries an IRS / CMS / HHS / SSA / eCFR citation (and a directional-until-pinned flag where one isn't yet locked), and cohort mortality is re-derived 1:1 from the SSA 2024 Trustees-Report cohort life tables (Alternative 2) for the primary household's birth cohorts (male 1969, female 1972). Every household reads that one pair of curves today. Per-person birth-year keying is not built, so an older household's longevity is slightly overstated (conservative) and a younger one's slightly understated (optimistic). Setup shows no answer while it runs; Complete runs the first one, provisional then final, proven end-to-end in real Chromium under the enforced CSP.

The engine and intake carry **12627 tests across 486 files** (the count is retyped each Monday), all green, alongside lint, ACA-freshness, state-tax-freshness, browser-CSP, and real-browser vertical-fit gates. Per-unit feature detail lives once in [the roadmap's You-Are-Here table](docs/roadmap.md#the-you-are-here-table) — this file never enumerates it.

---

## Stack

React 19 · TypeScript 5.9 (strict-plus) · Vite 8 · Vitest 4 · `fast-check` property tests · Tailwind v4, Base UI, Highcharts (styled mode), TanStack Table and lucide icons for the RightCapital-clone UI · `comlink` to run the Monte Carlo engine in a Web Worker, off the main thread · `idb` for the encrypted IndexedDB vault (WebCrypto is called from the main thread — the U4 KDF-location spike in `e2e/vault.spec.ts` measures the 600k-iteration derive not blocking it in Chromium, so no crypto worker was built) · `zxcvbn-ts` for the passphrase-strength floor. One self-hosted font (Figtree). pnpm. No Prettier; ESLint enforces the layer boundaries and engine purity.

The codebase is layered with hard, lint-enforced import boundaries:

```text
engine · crypto · store · intake · budget · viz · ui · shared
```

`src/engine/` is **pure** — a deterministic function of `(params, seed)`. It reads no clock, no entropy, no environment; `Math.random`, `Date`, `crypto.getRandomValues`, `performance`, and `process` are all lint-banned inside it. The seed is injected by the caller.

---

## Running it

```bash
pnpm install
pnpm dev            # Vite dev server: the whole app (the start card, the first-run setup, then the home, Dashboard → Snapshot)
pnpm home:promote   # put a commit's build at Briggsy's own address, http://localhost:9009/
```

Quality gates (all run in CI):

```bash
pnpm typecheck      # tsc --noEmit
pnpm test           # vitest run
pnpm lint           # ESLint — layer boundaries + engine purity
pnpm build          # typecheck + production build
pnpm verify:aca     # fails if the ACA enhanced-subsidy status is stale/unconfirmed
pnpm verify:state-tax  # fails if a priced state's {NC, PA, FL} tax record is stale/unconfirmed
pnpm verify:csp     # real-browser CSP enforcement walk in Chromium + the three @cross-browser vault arms again under WebKit (Playwright)
pnpm verify:fit     # real-Chromium fit + chart-text gates on every clone screen (e2e/rc-screens.spec.ts, e2e/chart-text.spec.ts) — the one-frame fit law at his window, order and reach elsewhere, every chart word legible and every mark inside its frame, the stepper's step laws, on the dev server
pnpm verify:fit:rv  # real-Chromium Tax Strategies chart-text gate after a full solve, on its own serialized harness (PHONE and REAL, a full-precision solve per arm)
pnpm verify:doc-stats  # the doc numbers with a single home (test count, register count, insights index) + every code citation resolves + every insight carries its four sections
```

---

## Keeping B9 current

Some of the numbers B9 carries go out of date on a schedule. **You don't have to remember any of them.** Each one below has a due date, and all but the last three have an automatic check. A B9 session reads the dates in [`TODO.md`](TODO.md) when it starts work, and does the update. If a checked one is missed, the check fails on GitHub until it's done.

| What B9 carries | When it changes |
|---|---|
| Marketplace health plan prices, by county and by state | Each November, for the next year |
| Tax brackets, contribution limits, Medicare premiums and surcharges, Social Security's limits on pay | Each fall, for January 1 |
| The law behind the marketplace discount | Whenever Congress acts, so it is checked every 30 days |
| The poverty guidelines, which set the marketplace discount's income limit | Each January |
| Medicare's cost forecast, from its yearly Trustees Report | Each June |
| State income tax for North Carolina, Pennsylvania and Florida | Checked each summer |
| Social Security's share for a husband or wife | Set by law, checked each August |
| The price index behind Medicare's surcharge lines | Each September |
| What stock, bond and cash funds pay out | Checked each December |
| What long-term care costs (no automatic check) | Each March, from CareScout's survey |
| How fast long-term care costs grow (no automatic check) | Each June, from the Medicare Trustees Report |
| What cash earns after inflation (no automatic check) | With each federal budget |

**What you do:** nothing. To have it done sooner, tell a session "bring B9's numbers up to date".

**What the app shows today:** if the marketplace discount law hasn't been checked for 30 days, B9 holds back its recommendation for a plan that buys marketplace cover. If a plan uses B9's marketplace prices and the next year's should be out, its answer and its health care card say so. For the rest, the check on GitHub is the only alarm, and the last three have none but their row in `TODO.md`.

---

## Privacy & license

Your data is entered manually, encrypted locally, and never transmitted — there is no server to transmit it to. This is a personal tool, **not for sale and not licensed for use**. It is published here as part of an AI-assisted engineering portfolio, not as a product or as financial advice.

---

## Documentation

The full index and reading map is [`docs/README.md`](docs/README.md). The three essentials:

- **[`docs/product.md`](docs/product.md)** — the *why* + *what*: the thesis, the cardinal rule, the requirements ledger.
- **[`docs/roadmap.md`](docs/roadmap.md)** — *where we are* + *what's next*: the four acts and the You-Are-Here status table.
- **[`docs/architecture.md`](docs/architecture.md)** — *what you must never break*: the load-bearing engine invariants.

Build conventions + landmines live in [`CLAUDE.md`](CLAUDE.md); the live work queue is [`TODO.md`](TODO.md).
