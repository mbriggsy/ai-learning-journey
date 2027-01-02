---
title: "Measure a change BEFORE making it, on a frozen `git archive` HEAD copy that mints the change at run time through the shipped producer — then require the edited tree to reproduce that run byte for byte; the same frozen copy lets parallel fix lanes edit without coupling through the live tree"
date: 2026-10-31
phase: the pay check's Phase C — U10's seed measurement (b9-6), the whole-file review's fix lanes (b9-9); the A6 byte-identity proof (b9-14)
modules: [src/ui/devSeeds.ts, src/intake/workingYearQuote.ts]
tags: [measurement, method, frozen-copy, git-archive, byte-identity, before-after, fix-lanes, parallel-agents, merge-file, junction, pure-refactor, verbatim-copy-in-test, seeded-sweep, engine-identity, live-side, tree-side, mtime, self-check, one-hook-probe, static-predicate, may-move, mid-run-state, predicted-identical, cached-base, tree-record, strip-field, additive-proof, digest, healthReadout, surtax, cpu-contention, run-alone, probe-record, recorder-digest, re-stamp, per-key-timing, observe-only, shared-recorder, recorder-hash, whole-arm-strip, every-key, timeout, slow-side, taxPaidP50, conversionP50, recorder-call, call-argument, tsx-strips-types, base-side, prediction-line, tableRequestsOn, leftOverState, strip-arm-path, weekly-identity, checkpoint, own-parent, wrong-tree, head-reading, page-baseline, noise-floor, unsettled-capture, waiting-words, read-twice, build-between, middle-build, mixed-release, priced-and-plain, tolerance-to-equality, saved-plan, release-walk, landing-order, merge-base]
---

## Problem

U10 gave every date seed its own W. The plan predicted where crowns would move, and the measurement had to show what
the change does to every seed's full engine output at both tiers. Measured the usual way — edit the seeds, run,
compare to an earlier run — "what the change does" and "did I make the change I meant" collapse into one diff: an
edit slip reads as an effect. And the whole-file review's fix needed three lanes editing at once, which insight 083
showed couple through a shared working tree (a teammate's probe collected, a file's EOL flipped, a sibling test
pinning an edit not yet landed).

## Root Cause

The live tree is shared mutable state. A measurement or a lane that reads it measures whatever is in it at that
instant — including half-made edits and other agents' scratch — and an AFTER taken from the edited tree cannot tell
the change from the edit.

## Fix

b9-6 (`b9-u10-tools\probe.mts --w`): `head\` is a `git archive` of HEAD's `src` + tsconfig + package.json with a
`node_modules` junction. BEFORE = HEAD as-is; AFTER = HEAD with W minted at run time by the shipped function
(`confirmedWorkingYearCost`), never typed; TREE = the edited tree. TREE ≡ AFTER byte for byte on all 13 keys proved
the edit; BEFORE vs AFTER is the change. The edit landed while the measurement ran. b9-14's A6 tools ran the same
probe from the archive and from the project and `cmp`'d the outputs: a byte-identity proof that never touches the
live tree. b9-9's three fix lanes each worked in a copied tree pointed at one frozen HEAD; the coordinator alone
edited the live tree, and the one file two lanes shared merged with `git merge-file -p <lane A> <frozen HEAD> <lane B>`.
083's coupling never reached them.

## Key Insight

**Split "what the change does" from "did I make the change I measured": take the AFTER on a frozen HEAD copy with the
change minted at run time by the SHIPPED producer, then demand the edited tree reproduce it byte for byte.** A frozen
copy turns BEFORE into a file you can diff forever, the runtime mint keeps the prediction honest (no hand-typed
figure), and the byte demand turns AFTER into a test of the edit itself. For parallel work: freeze HEAD first, point
every lane and verifier at the frozen copy, and let only one hand touch the live tree.

Landmines: remove a `node_modules` junction ALONE before deleting its folder; make junctions from PowerShell
(`New-Item -ItemType Junction`), since Git Bash's `cmd //c mklink /J` fails with "Invalid switch"; a runner that
writes beside its spec but runs with the copy as `cwd` needs the spec path ABSOLUTE.

## Also Applies To

- (moved from TODO's distill list, b9-2, 11-23) A HEAD-vs-tree differential through `git stash push -- src` leaves
  UNTRACKED files in place, so it is sound only while HEAD's code imports none of them; the roster-measurement recipe
  and the solve-time identity anchor both relied on it. The `git archive` frozen HEAD copy above has no such gap.

- (moved from TODO's distill list, b9-3, 11-23) **A pure refactor proves itself with a frozen copy INSIDE the test.** The
  pay check's A2 extracted engine code with no change in behavior meant. Its arm keeps a verbatim copy of the replaced
  code in the test file and sweeps it against the new code over a seeded population of households. Order matters:
  green on the untouched engine first (the copy really is the old code), then green after the extraction (the new code
  matches it), then planted mutants on the new code must fail (the sweep can see a difference). It is this insight's
  frozen copy at function size, kept in the repo, so later edits keep being checked against it.

- Every seed re-measure (the next build's crowns), every "byte-identical when OFF" claim, every mutant run.
- [[083]] — the coupling this avoids; [[095]] — a probe must run the shipped decision path, which the runtime mint is.
- [[135]] — write the prediction down before measuring; the frozen BEFORE is where it gets checked.

## Extended (2026-11-27, b9-1's first full `pnpm engine:identity` run): the frozen copy has a live twin, since the tree side reads the working tree when it starts

`pnpm engine:identity` freezes its base by `git archive` and records the tree side from the working tree. Each side's
recorder reads its files when its own process starts, and the sides run one after the other, about 16 minutes each. On
the tool's first full run, meant to prove that two records of one tree agree, U11's engine edits landed between the
base's start (00:04) and the tree's (00:20). The run came back IDENTICAL 82 of 82, which was in fact U11's identity
proof against pre-U11, not the tool's self-check. Nothing in the output said so. It was caught by comparing the edited
files' mtimes against the tree record's start, and the tool's own claim needed a second tree record, made with the
tree held still, that compared byte-equal (`cmp`) to the first.

Lesson: a frozen-copy method is only as frozen as its least frozen side. Freeze the tree side too, or finish every edit
before it starts, and check the edited files' mtimes against the record's start before saying what a run proved.

## Extended (2026-11-29, the surtax build's U1 and U4): a static "may move" predicate sees nothing where the engine builds state mid-run, and "only added" is proved by stripping

- **A one-hook probe bounds what a static predicate cannot** (U1, b9-6, `400288e2`). The surtax build had to predict
  which `engine:identity` keys the new charge could move. A static "can this key move?" predicate failed: a forced
  required withdrawal's excess builds a taxable bucket from none in the middle of a run, so every one of 88 keys read
  "may move" and the identity check could have caught nothing. A probe on a scratch copy of the frozen base, with one
  hook at the gross-up's converged pass and driven by `engine:identity`'s own recorder, bounded each key's would-be
  surtax over every run the check makes (68 min). It predicted 11 keys IDENTICAL, and all 11 held through U3. And a
  unit's tree record, taken with no edit during its run, is the next unit's cached base: copying it saved about an
  hour a unit.
- **"Only added" is proved by stripping** (U4, b9-7, `b1c27fe4`). `engine:identity` digests each arm whole, so an added
  field and a changed field move it the same way. U4 moved 76 of 88 keys, every move in the `healthReadout` arm. A
  recorder copy that strips the new field (`investmentIncomeP50`) before digesting, run on three keys (health,
  homesale, tablewidest; 0.7 min), read the base bit for bit, which proved every move purely additive.

What they add: where the engine makes state its inputs do not show, measure on the engine's own runs, never by a
predicate over the inputs. And to prove a change only adds, take the addition out and demand the old bytes; reading the
list of moved keys cannot tell an addition from a change.

## Extended (2026-12-03, the yearly yield build's U2 and b9-6's Health Care fix unit): a probe or a strip edits the recorder, so it runs alone, its record never stands in as the base, and a strip takes out exactly the new field over every key

**What the recorder stamp guards.** A record's `meta.recorder` stamp is a digest of `scripts/engine-sweep/record.ts`'s
own text and nothing else (`scripts/engine-sweep/record.ts:335-348`); it never sees the engine. It does two jobs:
`compare.mjs` refuses two records whose stamps differ (`scripts/engine-sweep/compare.mjs:20`), and `run.mjs` names the
cached base file by it, `base-<sha7>-<recorder hash>.json` (`scripts/engine-sweep/run.mjs:105`). So an edit to
`record.ts` forces a fresh base record, and an edit only to `src/engine` leaves the stamp unchanged.

- **U2's probe (b9-1, `ff89aba1`).** U2 (the taxable cost basis follows prices) predicted its identity moves with a
  two-hook probe. It used a scratch frozen copy of `dea53b6a` with two hooks in `src/engine/taxOverlay.ts` that only
  read values (one at each year's draw, one at the year's end) and the probe's own bookkeeping added to `record.ts`,
  driven by the identity recorder. It ran 88 keys in 59.9 min and predicted 10 keys IDENTICAL and 78 that might move.
  Identity then MOVED 76 of 88, and all 10 stayed IDENTICAL. Two things happened around it.
  - *Heavy test runs beside the probe tripled the key they overlapped, and the run's total hid it.* While the probe ran
    in the background, the builder ran the change's tests: the whole engine suite (about 3 minutes), then the files it
    turned red, a few at a time, then the oracle suites, then typecheck and lint. U2's identity run later recorded the
    same keys on its tree side with nothing else running, so each key can be compared with itself. `daterepeat` ran
    while the oracle suites and then typecheck and lint were running. It took 200.8 s, against 60.7 s alone. The three
    date keys before it ran beside a few test files at most and took 2 to 7% longer (74.9 s against 73.1, 151.5
    against 145.9, 89.1 against 83.1). The totals showed none of this. The probe's 59.9 min was shorter than U2's quiet
    base side (68 min), and U2's tree side took 51 min, because the laptop's own swing between runs is bigger than the
    slowdown.
  - *The probe's record was nearly made the base, to skip that 68-minute side.* The probe had recorded the same commit
    the identity run froze, and its hooks only read values, so its record looked like a base record. Its patched
    `record.ts` carries a different stamp, so the shortcut needed `meta.recorder` rewritten. It was not rewritten:
    "the hooks only read" is a claim, and the clean base record is what checks it. And because the stamp never sees
    the engine, a probe with hooks only in `src/engine` would carry the right stamp, and `run.mjs` would take its
    record as the cached base if it sat under the base's file name. The safe reuse is the 11-29 one above: a tree
    record of a tree with no hooks, taken with no edit during its run.
- **b9-6's strip (the Health Care fix unit, `3ec204d1`).** It added two fields to each year of the engine's health
  readout: `taxPaidP50` and `conversionP50` (`src/shared/model.ts`, filled in `src/engine/simulate.ts`). They are
  observe-only: the engine reports them and nothing in a run reads them back, so every other byte of every run had to
  hold. Two easier proofs would have shown less than that.
  - *The tool's own `--strip=<arm prefix>` drops a whole arm*, and the recorder digests each arm per top-level field.
    The whole readout, every year and every figure in it, is one arm: `spine.healthReadout`. Stripping it would have
    hidden a change to any of the readout's other figures (the marketplace premium, the Medicare costs, the incomes the
    discount is judged on, the share of futures past the line).
  - *A stripped re-record of a few keys proves those keys.* U4's (the 11-29 section above) ran 3 keys against 76 that
    moved, and its commit's line still read MOVED 76 of 88 (`b1c27fe4`).

  What b9-6 did: a local edit to `digest` in `record.ts` skipped just those two keys wherever the walk met them.
  `pnpm engine:identity` copies the tree's recorder over the frozen base's, so both sides ran the edited recorder, as
  they had to: the edit changed the stamp, so the base was recorded again under a new name (`base-43eeb17-aee8b4da.json`,
  not the usual `-0ae4ecff`). Over all 88 keys the commit's own line read IDENTICAL 88 of 88 vs `43eeb17`, and the two
  record files compare byte-equal with `cmp`. The edit was reverted before the commit, so the committed recorder still
  sees the two fields and the next engine commit's check will catch them if they move.

  The cost is a landmine, from a different run than U2's above: on the Lenovo, b9-6's base side took 26.2 min and its
  tree side 75.5 min (the commit's "75.5 min a side" is the tree's; the record files' times give the base's 26.2), the
  date keys 100 to 210 s each against the tool's "about a minute". b9-6's close put it down to the laptop's scheduler,
  not the code. That cause is unproven; U2's test above is what would settle it: each key's time against the same key's
  time in a quiet run. The first run sat under a 58-min `timeout`, sized to the tool's "about half an hour" a
  side, and was killed at 15 of 88 tree keys; the base record was already cached, so the re-run recorded the tree
  alone. `docs/landmines.md` (the identity tool's bullets) holds the rule: never a `timeout` under about three hours.

What they add: a probe or a strip is an identity side with an edited recorder, so the identity tool's rules apply to
it. Start a probe first and use its hour for light work: write the red-first tests and run them one file at a time; run
the whole suites, typecheck and lint after it ends. Judge a slowdown by the same key's time in a quiet run, never by a
run's total, and never name its cause until that per-key test has been run. A probe's record is never the base, whether
by a rewritten stamp or by its file name: only an unpatched recorder over an unpatched engine makes a base. To prove a
field observe-only, take out exactly that field, at the finest grain the digest walks, in the one recorder both sides
share, over every key; then the commit's identity line is itself the proof, not a sample written beside a MOVED line.
Revert the strip before committing, or every later check is blind to the field. And a tool's quoted run time is its
fast side on a good day: size any cap to the slow side, or set none.

## Extended (2026-12-10, b9-72, `95d45f726`'s prediction line, corrected in `26d4ae7c4`): a commit that changes a recorder call's argument moves the base side too, so its prediction line covers the recorder

The weekly identity run copies the tree's `record.ts` over the frozen base (the section above), and tsx strips types,
so a base function handed a new argument stores whatever it is given. Only a missing function fails loudly.
`95d45f726` changed the recorder's own call: it passed the left-over draft as `tableRequestsOn`'s third argument, where
the base's `tableRequestsOn` took the shown state. Against the checkpoint (`5a78ba67`) the base side would digest a
whole draft there, and the arm `table.meta.leftOverState` would move on every key that records a table, against a
prediction line that named 14 keys. A reviewer found it by reading `run.mjs` four days before the Monday run would have
shown about 90 unexplained moves. `26d4ae7c4`'s message corrects the prediction, and the Monday row of TODO's *Dated*
table strips exactly that arm path for one run (`--strip=table.meta.leftOverState`), never all of `table.meta`
(`docs/landmines.md`, the identity tool's entries).

What it adds: both sides of the identity run share the tree's recorder, so a recorder edit lands on the base as well,
and a changed call can move the base in a way no engine change predicts. A commit that changes a call in `record.ts`
names in its prediction line the arm the recorder itself moves, and the next run strips exactly that path. A prediction
line covers the recorder as well as the engine.

## Extended (2026-12-19, the headline build, b9-118 and b9-128): a "before" must be the right tree, read when it is at rest, with its own noise known

Three checks of "nothing else moved", each with a fault in its before side.

- **The wrong commit** (b9-118, `77fb77f05`). U1's done line asked the identity recorder to print IDENTICAL on one date
  seed against Monday's checkpoint. Engine commits since Monday had moved most date seeds on purpose, so right code would
  have failed. The line now reads `--base=HEAD`, run before the commit. Compare a unit with its own parent; the checkpoint
  belongs to the weekly run.
- **The wrong tree** (b9-128, council E2). Its pass said Snapshot must have "no more lines than at HEAD". The dossier took
  `datemixed`'s reading, 673.7, from builder F1's report, as if it were HEAD's. It was F1's built tree; HEAD reads 653.4,
  one line where the build draws two. So the bound failed a sentence an earlier council had already approved. Builder F1b
  found it by reading HEAD fresh, and the pilot ruled on the frame the bound was there to protect. A figure labelled HEAD
  names the commit it was read at, or it is read again.
- **A baseline with faults of its own** (b9-118, `b9-118-u1\README.md`). The build's promise was "a plan with no style
  reads as today", checked by saving every page's words and picture from a frozen copy. Two reads of one tree differed by
  11 pixels on one page, each by one step of 255: the browser's rounding. And one saved Snapshot still held a waiting
  phrase the reader's wait did not know, so it had been caught before it settled. Either would have been hunted later as a
  unit's own change. Read the same tree twice before the first edit, write down how big the noise is, and search the saved
  words for anything that ends in "…".

What it adds: the frozen copy makes the before side repeatable, not right. Check which tree it is, that it was finished,
and how far it differs from itself.

## Extended (2027-01-02): a release that mixes priced and plain changes is proved through the version between them

Two releases of 2026-12-24 each held a few changes that move answers on purpose (the marketplace price by age, the spousal benefit,
cash's own return, tax and Medicare rules) and many that must move nothing. Old against new could only say "it moved a little,
and that looks right", which would also hide a small fault in a plain change.

So one extra build was made, from the commit on main that held all the priced changes and none of the new screens or saved fields
(`5d6da741e`, then `264f078ba`). From the old build to it, each move was checked by hand. From it to the new build, every saved
plan had to match to the cent and to the future, and every one did. A plan no priced change reaches was held from old to new
directly. The extra build took about a minute.

What it adds: when a release mixes the two kinds, split the comparison, and a tolerance becomes an equality. It needs a commit where
the priced changes are all in and the plain ones are not, so land the priced ones together, first. Check that the new build stands
on that commit (`git merge-base --is-ancestor`) before reading anything from it.
