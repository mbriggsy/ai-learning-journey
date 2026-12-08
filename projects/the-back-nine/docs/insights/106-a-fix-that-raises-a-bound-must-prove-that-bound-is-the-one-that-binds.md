---
title: A fix that raises a bound must prove that bound is the one that BINDS — an outer timeout cannot rescue an inner wait that already gave up
date: 2026-07-27
phase: U17 §S6 (the arrived plant) — found by a CI red on the stage's own commit
modules: [vite.config.ts, src/ui/__tests__/App.test.tsx, TODO.md]
tags: [flake, timeout, nested-bounds, prescription, react-lazy, ci, event-loop-starvation, register, backlog, grep-the-register, negative, declared-cost, cap-raise, time-budget, solvePayloadIdentity, solve-identity, ci-timeout, runner-swing, doc-reanchor, hand-review, found-by-chance, re-declare, growth-vs-contention, frozen-copies, alternated-pairs, F2, solver-growth, git-archive]
---

## Problem

CI run **30310885497** went red on `src/ui/__tests__/App.test.tsx` — the wiped-device survivor's
re-entry arm. That is the *same arm* `TODO.md` had recorded, earlier the same day, as **"THE
INTERMITTENT FULL-SUITE FAILURE IS CAPTURED AND CLOSED"**, complete with a filed fix and the
instruction: *"If a red returns after this, it is a genuine hang — treat it as one."*

It was not a hang. And the failure **mode had changed**, which was the only visible tell: the filed
sighting was `Error: Test timed out in 5000ms`; this was
`TestingLibraryElementError: Unable to find an element by: [data-testid="recovery-flow"]` at
**5033ms**.

## Root Cause

The filed fix raised **vitest's per-test `testTimeout` from 5s to 20s** (`vite.config.ts:158`).
That change was real and was genuinely applied — verified in source, not assumed.

But the failing arm carries **its own inner budget**:

```ts
await screen.findByTestId('recovery-flow', undefined, { timeout: 5_000 })
```

**An outer per-test budget can never rescue an inner wait that has already given up.** The inner
`findBy` expires at ~5000ms and throws; vitest's 20s outer budget is still nine-tenths unspent and
never gets the chance to matter. The prescription raised a bound that *cannot fire first*, so it was
a no-op against this failure — while reading, to every future reader, like a closed ticket.

> ## ⚠️ UPDATE 2026-07-31 — THE DIAGNOSIS BELOW WAS ALSO WRONG. THE HEADLINE LESSON SURVIVES INTACT.
>
> This page said *"The diagnosis underneath it had been **right**: CPU contention starving a wait in a
> parallel run."* **It was not.** The arm was never slow and was never starved. `vi.mock('../RecoveryFlow')`
> was being **BYPASSED**, and App mounted the **REAL** `RecoveryFlow` — which carries no
> `data-testid="recovery-flow"`, so the wait could never succeed and burned whatever budget it was
> given. Every "timeout" reading was the symptom of a component-identity bug.
>
> **Chain:** `App.tsx` imported each lazy chunk from TWO sites (the `lazy()` initializer and the warm
> effect). Vite gives a module ONE mutable callstack array for its lifetime
> (`vite/dist/node/module-runner.js:1214-1218`); Vitest push/splices the mocked id around an await
> (`startVitestModuleRunner…js:393-403`, carrying its own warning *"this will not work if user does
> `Promise.all(import(), import())`"*); a second arrival inside that window trips `isSelfImport` and is
> served `_vitest_original` (`:560-563`); and `React.lazy` caches that resolution permanently, so one
> lost race pins the real component for the whole file.
>
> **Proof, deterministic and public-API-only:** two `import()` call sites in one module, module
> `vi.mock`'d, fired concurrently → `['STUB','REAL']`. The memoized-loader shape → `['STUB','STUB']`.
> Corroborating evidence was sitting in CI all along: run **30310885497**, the ONLY red whose inner
> budget was smaller than the outer, printed a DOM containing "Use your recovery word" and "Open with
> my recovery word" (`RecoveryFlow.tsx:178`/`:205`) — the real component, never the stub.
>
> **THE BITTER RIDE-ALONG, and it is this page's own lesson eating itself:** raising the inner budget
> to 20s made it EQUAL to `testTimeout`, so the outer clock always fired first and the DOM dump was
> suppressed. The fix-that-raised-a-bound didn't just fail to bind — **it destroyed the only
> diagnostic that had ever named the bug.**
>
> **FIX:** one memoized loader per chunk in `App.tsx` (single-flight ⇒ the overlap is
> unrepresentable), with a `.catch` that clears the slot so a failed warm still leaves the click a
> retry — `ErrorBoundary.tsx:2-8`'s offline-survivor case. The redundant pre-import was removed and
> the inner budget returned below `testTimeout` so it can print its DOM again.
>
> **What survives, and why this page still earns its place:** the title lesson is unchanged and was
> vindicated twice over — *a fix that raises a bound must prove that bound is the one that BINDS.*
> Add its corollary: **when three prescriptions in a row all adjust clocks, stop adjusting clocks.**
> A budget that keeps expiring on work that should take milliseconds is evidence the wait is
> impossible, not slow.

~~The diagnosis underneath it had been **right**: CPU contention starving a wait in a parallel run.
Only the prescription was wrong, and it was wrong in the most expensive way — it named a real
mechanism, changed real code, and left the defect untouched.~~

~~The mechanism the inner budget actually governs: `RecoveryFlow` is reached through `React.lazy`, so
the click starts a **dynamic import**, and the wait races module resolution plus a Suspense flush
against a wall clock. Under a contended parallel run the **event loop is starved** — the import is
not slow. That same budget had already been raised once for exactly this reason (1s → 5s,
2026-07-18) and blew through the raise, which is precisely what [insight 104](104-a-starved-timing-budget-fails-only-the-control-arm-so-the-sweep-it-validates-goes-silently-vacuous.md)
predicts about raising a racy constant: *a bigger number relocates the failure to the next unlucky
runner.*~~ *(refuted 2026-07-31: the wait was impossible, not starved — the real `RecoveryFlow` had
been mounted; see the box)*

## Fix

> ⚠️ SUPERSEDED 2026-07-31 (`707b75ae`; see the UPDATE box above) — this section is the 2026-07-27
> prescription, kept as the record. The pre-import below changed nothing and was REMOVED: `App.tsx`
> already warms this chunk the moment `entry.kind === 'unlock'`, and `driveToUnlockScreen()` awaits
> that screen. The contention the not-re-closed paragraph relies on was refuted (the update box
> above). The fix that holds is one memoized single-flight loader per lazy chunk in `src/ui/App.tsx`;
> the comment on the survivor-door arm in `src/ui/__tests__/App.test.tsx` carries the chain.
> `testTimeout` 20s stays, and the inner `findByTestId` budget stays a hang guard at 5 s, strictly
> below it, so a red prints its DOM.

~~**Determinism, not a third number.** `await import('../RecoveryFlow')` before the click. The module
is `vi.mock`'d already, so resolving it up front removes module resolution from the timed path
entirely; what remains is a render flush, and the surviving budget is an explicit **hang guard** —
the same philosophy the `testTimeout` bump was reaching for, applied to the clock that actually
governs.~~ The `testTimeout` change stays: it is correct, it simply governs a different clock.

The `TODO.md` header was rewritten from **CLOSED** to a recurrence record carrying the wrong-clock
analysis, and — deliberately — is **not** marked closed again: the contention is not reproducible
locally (the arm passes on Windows every time, including before the change). What is *proven* is
that the previous prescription targeted a bound that cannot bind. That is a different claim from
"the flake is dead", and conflating the two is what produced the false closure in the first place.

## Key Insight

**When a fix adjusts a limit, enumerate every limit on the path and prove which one fires first.**
Waits nest — an inner poll inside an outer test budget inside a CI step budget inside a job budget —
and only the tightest one is ever observed. Raising any of the others changes nothing while
producing all the outward signs of a fix: a real diff, a plausible rationale, a closed ticket.

The diagnostic signature is cheap and reliable: **if the observed failure mode is not the one the
raised bound produces when it expires, the raised bound is not the one that fired.** A `testTimeout`
expiry says `Test timed out in Nms`; an element-not-found at ~N ms says an inner poll expired. The
two messages are different because the two clocks are different, and the message was sitting in the
log the whole time.

This is [insight 105](105-a-filed-prescription-does-not-inherit-the-trust-of-its-diagnosis.md)
sharpened to a specific failure shape: 105 says a prescription does not inherit its diagnosis's
credibility; this says **verify the prescription's named mechanism can actually produce the observed
symptom** — a correct diagnosis attached to a mechanism that cannot fire is worse than no fix,
because it closes the investigation.

## Also Applies To

Any nested-bound system: HTTP client vs server vs reverse-proxy timeouts (raising the server's while
the client gives up first); DB statement vs transaction vs connection timeouts; retry budgets inside
overall deadlines; CI step-level vs job-level timeouts; debounce inside throttle; a `waitFor`
inside an `act()` inside a test budget. Also any "we raised the limit" fix that shipped without a
reproduction — if the limit was never observed to be the binding one, the fix is a hypothesis
wearing a diff.

## Extended (2026-12-03): a raised bound that does bind can still be the wrong fix, and the gate's register entry had already ruled it out

CI's unit job on `31f20815` (run 47129569898) failed the solve-payload identity gate's F2 arm
(`src/ui/__tests__/solvePayloadIdentity.health.test.ts`) with "Test timed out in 180000ms", at 187.1 s. On nearly the
same code the arm had read 98 s (`8abba14b`, run 47061364159) and 141 s (`bb717433`, run 47111131980): CI's runner
swings about 2× in speed (`docs/landmines.md`, the fit gate's first bullet). This page's own check passes: the message
is the cap's own, so the cap is the bound that fired. The b9-6 session raised it to 300 s.

The raise was barred, and none of the session's own steps would have said so. The register (`docs/backlog.md`) has
carried an entry on exactly these caps since 2026-10-15. It holds the diagnosis (the parallel test pool starves the
arm; alone, the two identity files pass in 101.8 s), a ⚑ NEGATIVE ("never raise the 180 s / 120 s caps (they declare
the real cost; `vite.config.ts`'s hang-guard comment owns that law); never `.skip` or `retry` them — they are the
solve's bit-identity witnesses") and a Prescription (run the two files after the rest of the suite, on their own,
through Vitest's `sequence.groupOrder`). The entry turned up by chance. It cites the cap's line (`}, 180_000)` at
`:31`), and the raise edited that line, so `pnpm doc:reanchor` listed the entry's citation for hand review
(`scripts/reanchor-citations.mjs` sends every citation whose cited line was edited to that list). The raise was
reverted before the commit (`3ec204d1`). The entry gained the CI readings and a line saying its Prescription is the fix.

The next session's run (47169527355, on `5394c346`) timed F2 out at 180 s again. In the same job,
`devSeeds.test.ts`'s `datesplit` final-tier arm timed out at its own 300 s, so the number the raise reached for would
not have held either.

**Rule:** a test's time cap is a decision with a history, and that history is filed under the test's name. Before
changing a test's or gate's timeout, `skip`, `retry` or budget, grep `docs/backlog.md` and `docs/landmines.md` for the
file's name and the gate's name, and read each hit's ⚑ NEGATIVE. The same move can be right for one gate and barred for
the next. One session earlier, `bb717433` rightly gave the RV gate's `health` arm its own budget (a new seed sharing a
360 s budget set from another seed's solve), while F2's entry rules a raise out. Only the gate's own entry tells the
two apart.

## Extended (2026-12-08, b9-cloud-27, F2's cap): a cap that declares the real cost goes stale as the code under it grows, and one measurement tells growth from contention

The extension above kept F2's 180 s cap: the starved test pool, not the arm, was the cost, and the register's NEGATIVE
barred a raise. Four days later `78d461a`'s CI unit job (run 47903888741) timed F2 out at 182 s, while the four green runs
before it read 141–155 s. The NEGATIVE's own premise is that a cap declares the real cost, so the step owed was a
measurement, not a raise: the arm alone, on frozen `git archive` copies of the old and the new code, on one quiet 4-CPU
machine, in two alternated pairs. U4's `54d9e87e` (2026-12-04) ran F2 in 97.4 s and 101.1 s; the tree at `29c495a`
(2026-12-07) in 125.2 s and 128.4 s. That is +27 % in three days, the solver's own growth, with no solve-path file
changed between the last green run and the red one. `556cbf2` re-declared the cap at 300 s, the same ~1.65× margin over
the worst CI reading that 180 s held when it was set (CI 98–122 s), and the NEGATIVE now says when a cap may be
re-declared.

**What it adds.** "Never raise the cap" is right against contention and wrong against growth, and the two look the same
in a CI log. One measurement tells them apart: the arm alone on frozen copies of the old and the new code, alternated on
one quiet machine. If the arm itself got slower, the cap no longer declares the cost and is re-declared at its old
margin; if not, the fix is the pool. Write that condition into the cap's NEGATIVE, so the next red finds it there.
