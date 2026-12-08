---
title: A run that nothing pressed asks must ride the worker gate — a what-if slot asked a many-futures run a rows-only reader never read, then the copay count asked 16,000 futures with nothing pressed; on jsdom's main-thread fallback each froze the test's thread, and the CI red's test passed alone in 0.4 s and timed out in its file
date: 2026-12-08
phase: The copay clause (b9-35 `e2df38db`; b9-40 `4cf6247`, its CI red fixed b9-41 `8a4c11b`)
modules: [src/ui/shell/Shell.tsx, src/store/engineClient.ts, src/store/memoryModel.ts, src/store/runLanes.ts]
tags: [worker, main-thread-fallback, runningInWorker, jsdom, timeout, unit-suite, passes-alone, test-thread, many-futures, what-if-slot, useSlotRun, useBundleRows, useCopayShare, spend-lane, dispatchSpend, engineRunLane, comlink, fifo, one-worker, nothing-pressed, frozen-page, ActionItemsTray, dip, date-route, ci-red]
---

## Problem

Two cases on the same Roth row, three sessions apart.

1. **A slot asked a run its reader never read (b9-35, `e2df38db`).** The copay clause's gate needed only the two named
   futures' rows of the plan without its conversion. Built first on a what-if slot (`useSlotRun`), it also asked the
   slot's many-futures run. In the unit suite, on `dip`, that was a full date-route run on the main-thread fallback, and
   two `ActionItemsTray.test.tsx` tests timed out at 20 s (one more ran about 79 s, as recorded at the time).
2. **A count asked with nothing pressed (b9-40 `4cf6247`, red on CI).** The copay count (`useCopayShare` in
   `src/ui/shell/Shell.tsx`) asks the plan's own many-futures run without its conversion as soon as the gate reads
   "above". On `dip` that is 16,000 futures. CI's unit job (run 48094696885) timed out `ActionItemsTray.test.tsx`'s last
   test at 21.9 s against its 20 s limit; locally the run took 10.5 s. Run alone, the same test passed in 0.4 s.

## Root Cause

jsdom has no `Worker`, so `construct()` in `src/store/engineClient.ts` catches the failed spawn and returns
`mainThreadHandle()` with `runningInWorker: false`. Every engine run then executes synchronously on the thread that runs
the test. A run nobody pressed for starts on mount and blocks whichever test happens to be rendering when it lands.

Alone, the test passed because the engine module's first dynamic import delayed the run until after the test had
finished. Later in the file the module was already loaded, so the run started at once and landed inside the last test.
The cause was found by logging each run's `params.paths` in `engineRunLane` (`src/store/runLanes.ts`) and running the
whole file, not the failing test alone.

In the app the same runs are a cost too. The worker is one Comlink port and serves calls first in, first out, so a run
the reader never reads holds it ahead of the household's own runs. On a phone or any browser with no worker, a
many-futures run with nothing pressed is about 10 seconds of a frozen page.

## Fix

- Case 1: the gate asks the rows alone through `useBundleRows` (two one-path runs on lanes of their own), never a slot.
  Calibration's `{ roth: none }` slot had the same waste and moved to `useBundleRows` in `959bbff`.
- Case 2 (`8a4c11b`): the count is asked only where `snapshot.runningInWorker`. That is the rule `memoryModel` already
  applied to the spend lane (`src/store/memoryModel.ts`: `deps.client.runningInWorker &&` before `dispatchSpend`). The
  sentence stands without its count on the fallback, since the count only ever joins it. The tests that read the count
  open the tray with `openTray(…, { inWorker: true })`. A fallback test pins the gate, and a planted `|| true` on it reds
  that test. The `dip` test went from 11.75 s to 0.25 s in a whole-file run.

## Key Insight

**A run that takes seconds and that nothing the household pressed asks for must ride the worker gate**
(`runningInWorker`), and a reader that needs one run's rows asks for those rows alone, never a slot that brings a
many-futures run with it. On the fallback such a run freezes the page; on the worker it queues ahead of the runs the
household did ask for.

The test-side signature: **a jsdom test that passes alone and times out inside its file is a run landing on the test's
thread.** Don't raise its timeout. Run the whole file, log each engine run's size at the lane, and find which mount asked
for it.

## Also Applies To

- Every Shell reader built on a slot or a lane: before adding one, ask whether it fires on mount with nothing pressed,
  how many futures it asks, and whether the page reads all of what it asks.
- [[113]]: a synchronous worker call has one cancel. On the main-thread fallback there is no cancel at all, so the only
  defense is never starting the run.
- [[120]]: a timeout is never an expected failure. Here it was a symptom of where a run landed, not of a slow machine.
- `docs/landmines.md` carries the operational landmines (the unit test suite's b9-40 tray entry, and UI and product's
  b9-35 `useBundleRows` entry); this is the general rule behind them.
